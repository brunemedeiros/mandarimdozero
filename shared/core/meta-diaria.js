// Meta diária por curso (aba Metas, "Minha jornada de aprendizado"). Plano: docs/metas-jornada-plano.md (v3, 2026-12-23).
//
// Duas partes:
// 1) REGRA (funções puras, sem tela nem rede; testadas em tests/metas-jornada/test_calculo.js): estado de cada dia, semana
//    de segunda a domingo, etapas de hoje, próxima ação, estimativa pelo ritmo real, união de registros.
// 2) ENVIO E LEITURA (só no navegador): cada lição que conta para a meta e a 1ª revisão do dia vão para a tabela
//    daily_goal_days pela função record_daily_goal do banco (migration 186). Quem junta é o banco, numa instrução só;
//    o aparelho só guarda uma FILA do que ainda não foi aceito (localStorage, por conta e curso) e reenvia: reenviar
//    nunca duplica (união de conjunto). O saveState/loadState e a linha `progress` NÃO mudam.
//
// Três números que nunca se misturam (seção 2 do plano): dias de estudo e sequência (conta, activityLog/streak, janela do
// 🔥) x dias com a meta completa (por curso, aqui). Nada aqui lê ou muda a sequência, XP, conquistas ou missões.
(function (root) {
  'use strict';

  var CHAVE_LICAO = /^[A-Za-z0-9_-]{1,40}\/[A-Za-z0-9_-]{1,60}$/;
  var CHAVE_CURSO = /^[a-z]{2,20}(@[A-Za-z-]{2,10})?$/;
  var DIA = /^\d{4}-\d{2}-\d{2}$/;
  var DIAS_LIDOS = 60;            // a tela lê só os últimos 60 dias (o banco guarda tudo; seção 3.1a)
  var JANELA_RITMO = 14;          // estimativa: lições dos últimos 14 dias ÷ 14 (Q8)
  var MIN_DIAS_RITMO = 5;         // ...e só com pelo menos 5 dias com estudo nesses 14
  var TOLERANCIA_PRAZO = 7;       // até 7 dias de diferença do prazo do plano = "no prazo do plano" (Q10)
  var MAX_POR_ENVIO = 10;         // o banco aceita até 10 lições por chamada

  // ---------- datas (dia local 'AAAA-MM-DD', como todayStr()) ----------
  function diaDe(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function dataDe(dia) { var p = dia.split('-'); return new Date(+p[0], +p[1] - 1, +p[2], 12); } // meio-dia: imune a horário de verão
  function somaDias(dia, n) { var d = dataDe(dia); d.setDate(d.getDate() + n); return diaDe(d); }
  function diferencaDias(a, b) { return Math.round((dataDe(a) - dataDe(b)) / 86400000); } // a - b
  function segundaDe(dia) { var dow = dataDe(dia).getDay(); return somaDias(dia, dow === 0 ? -6 : 1 - dow); }
  function semanaSegDom(hoje) { var s = segundaDe(hoje), out = []; for (var i = 0; i < 7; i++) out.push(somaDias(s, i)); return out; }

  // ---------- registros ----------
  function chavesValidas(lista) {
    var vistas = {}, out = [];
    (Array.isArray(lista) ? lista : []).forEach(function (k) { if (typeof k === 'string' && CHAVE_LICAO.test(k) && !vistas[k]) { vistas[k] = 1; out.push(k); } });
    return out.sort();
  }
  function linhaVazia() { return { lesson_keys: [], review_done: false, goal: 0 }; }
  // Mesma regra do banco (186): lições = união sem repetir (em ordem), revisão = OU, meta = a maior.
  function juntarLinha(a, b) {
    a = a || linhaVazia(); b = b || linhaVazia();
    return {
      lesson_keys: chavesValidas([].concat(a.lesson_keys || [], b.lesson_keys || [])),
      review_done: !!(a.review_done || b.review_done),
      goal: Math.max(Number(a.goal) || 0, Number(b.goal) || 0)
    };
  }
  // Pedido da fila -> linha (mesma forma): { dia, licoes:[...], revisao, meta }.
  function linhaDoPedido(p) { return { lesson_keys: chavesValidas(p.licoes), review_done: !!p.revisao, goal: Number(p.meta) || 0 }; }
  // Linhas do banco (array com .day) + fila -> { dia: linha }, ignorando dias antes de `desde` (recomeço do curso).
  function mapaDeLinhas(linhas, fila, desde) {
    var m = {};
    function poe(dia, l) { if (!DIA.test(dia) || (desde && dia < desde)) return; m[dia] = juntarLinha(m[dia], l); }
    (linhas || []).forEach(function (r) { if (r && r.day) poe(String(r.day).slice(0, 10), r); });
    (fila || []).forEach(function (p) { if (p && p.dia) poe(p.dia, linhaDoPedido(p)); });
    return m;
  }
  // Junta um pedido novo na fila: um pedido por dia (união), para a fila nunca crescer à toa.
  function filaComPedido(fila, pedido) {
    var out = (fila || []).map(function (p) { return { dia: p.dia, licoes: chavesValidas(p.licoes), revisao: !!p.revisao, meta: Number(p.meta) || 0 }; });
    var achou = out.filter(function (p) { return p.dia === pedido.dia; })[0];
    var novo = linhaDoPedido(pedido);
    if (achou) { var j = juntarLinha(linhaDoPedido(achou), novo); achou.licoes = j.lesson_keys; achou.revisao = j.review_done; achou.meta = j.goal; }
    else out.push({ dia: pedido.dia, licoes: novo.lesson_keys, revisao: novo.review_done, meta: novo.goal });
    return out.sort(function (a, b) { return a.dia < b.dia ? -1 : a.dia > b.dia ? 1 : 0; });
  }
  // Depois que o banco aceitou `enviado`, tira da fila só o que já foi (o que entrou durante o envio fica).
  function filaSemEnviado(fila, enviado) {
    var out = [];
    (fila || []).forEach(function (p) {
      if (p.dia !== enviado.dia) { out.push(p); return; }
      var foi = {}; (enviado.licoes || []).forEach(function (k) { foi[k] = 1; });
      var resta = chavesValidas(p.licoes).filter(function (k) { return !foi[k]; });
      var revisaoResta = !!p.revisao && !enviado.revisao;
      var metaResta = (Number(p.meta) || 0) > (Number(enviado.meta) || 0);
      if (resta.length || revisaoResta || metaResta) out.push({ dia: p.dia, licoes: resta, revisao: revisaoResta, meta: Number(p.meta) || 0 });
    });
    return out;
  }

  // ---------- estado de um dia ----------
  // dia: { licoes, revisao, atividade, meta }. meta 0 = sem meta naquele dia.
  // 'completo' | 'parcial' | 'vazio' (com meta) | 'estudo' | 'vazio' (sem meta: nunca "parcial", Q13).
  function estadoDoDia(d) {
    var licoes = Number(d.licoes) || 0, revisao = !!d.revisao, atividade = !!d.atividade || licoes > 0 || revisao;
    if (!(Number(d.meta) > 0)) return atividade ? 'estudo' : 'vazio';
    if (licoes >= d.meta && revisao) return 'completo';
    return atividade ? 'parcial' : 'vazio';
  }

  // Semana seg -> dom.
  // ctx: { hoje, linhas: {dia: linha} (banco + fila, já sem dias do recomeço), espelho: { dailyLessonsLog, activityLog } (SÓ deste
  //        curso), metaAtual, hojeLocal: { licoes, revisao, chaves } (o que o aparelho sabe de hoje), primeiroRegistro: dia ou null }
  // Dia com linha no banco: lições, revisão e meta da linha. Dia sem linha e ANTES do 1º registro do curso (ou sem registro
  // nenhum): espelho do curso, sem revisão (regra da P-138: dia antigo conta só as lições), meta atual (seção 3.3). Dia sem
  // linha DEPOIS do 1º registro: só a atividade do espelho (nada de lição sem registro). Hoje: aparelho + banco, meta atual.
  function infoDoDia(dia, ctx) {
    var esp = ctx.espelho || {}, linhas = ctx.linhas || {}, l = linhas[dia];
    var atividade = (Number((esp.activityLog || {})[dia]) || 0) > 0;
    if (dia === ctx.hoje) {
      var h = ctx.hojeLocal || {};
      var chaves = chavesValidas([].concat(h.chaves || [], l ? l.lesson_keys : []));
      var licoesHoje = Math.max(chaves.length, Number(h.licoes) || 0);
      // Meta de hoje = a MAIOR escolhida no dia (caminho 1 da dona, 2026-12-24): a atual ou a que já foi gravada hoje (banco ou fila).
      // É a mesma que o histórico vai mostrar amanhã (a linha do dia guarda a maior), então a cor de hoje não muda depois.
      return { dia: dia, licoes: licoesHoje, revisao: !!h.revisao || !!(l && l.review_done), atividade: atividade, meta: metaEfetiva(ctx.metaAtual, l), antigo: false, hoje: true };
    }
    if (l) return { dia: dia, licoes: l.lesson_keys.length, revisao: l.review_done, atividade: atividade, meta: l.goal, antigo: false, hoje: false };
    var antigo = !ctx.primeiroRegistro || dia < ctx.primeiroRegistro;
    if (antigo) {
      var lic = Number((esp.dailyLessonsLog || {})[dia]) || 0;
      var metaAtual = Number(ctx.metaAtual) || 0;
      // Regra antiga: sem registro de revisão, a revisão não é exigida (lições >= meta = completo).
      return { dia: dia, licoes: lic, revisao: metaAtual > 0 && lic >= metaAtual, atividade: atividade, meta: metaAtual, antigo: true, hoje: false };
    }
    return { dia: dia, licoes: 0, revisao: false, atividade: atividade, meta: Number(ctx.metaAtual) || 0, antigo: false, hoje: false };
  }
  // Meta efetiva de um dia: a maior entre a meta atual e a gravada na linha do dia (banco + fila). Sem meta atual = sem meta.
  function metaEfetiva(metaAtual, linha) {
    var m = Number(metaAtual) || 0;
    if (!(m > 0)) return 0;
    return Math.max(m, linha ? Number(linha.goal) || 0 : 0);
  }
  function montarSemana(ctx) {
    var semMeta = !(Number(ctx.metaAtual) > 0);
    var dias = semanaSegDom(ctx.hoje).map(function (dia) {
      if (dia > ctx.hoje) return { dia: dia, estado: 'futuro', futuro: true, hoje: false, licoes: 0, revisao: false, meta: Number(ctx.metaAtual) || 0 };
      var info = infoDoDia(dia, ctx);
      info.estado = semMeta ? (estadoDoDia({ licoes: info.licoes, revisao: info.revisao, atividade: info.atividade, meta: 0 })) : estadoDoDia(info);
      info.futuro = false;
      return info;
    });
    return {
      semMeta: semMeta,
      dias: dias,
      completos: dias.filter(function (d) { return d.estado === 'completo'; }).length,
      comEstudo: dias.filter(function (d) { return d.estado === 'completo' || d.estado === 'parcial' || d.estado === 'estudo'; }).length,
      segunda: dias[0].dia
    };
  }
  // Frase da semana (tabela aprovada pela autora): 7 perfeita, 4 a 6 boa, 1 a 3 cada dia conta, 0 começar hoje.
  function fraseDaSemana(completos) { return completos >= 7 ? 'perfeita' : completos >= 4 ? 'boa' : completos >= 1 ? 'cadaDia' : 'comecar'; }

  // Revisão do dia para a meta (opção A da dona, 2026-12-24). efetiva = revisou pelo menos um cartão hoje; nadaParaRevisar = a fila
  // de hoje está vazia. A revisão vazia ("automática") completa a meta, mas sozinha NÃO é estudo: só conta quando há pelo menos
  // uma lição no dia. Assim abrir o site sem fazer nada não pinta o dia nem vai para o banco. Vale para meta de 1, 2 ou 3 lições.
  function revisaoDoDia(o) {
    o = o || {};
    var efetiva = !!o.efetiva, automatica = !efetiva && !!o.nadaParaRevisar;
    return { conta: efetiva || (automatica && (Number(o.licoes) || 0) > 0), automatica: automatica, efetiva: efetiva };
  }

  // Etapas de hoje: meta N lições + 1 revisão = N+1 etapas (Q7). Próxima ação: lição antes da revisão (Q6).
  function etapasDeHoje(meta, licoes, revisao) {
    meta = Number(meta) || 0; licoes = Number(licoes) || 0;
    if (!(meta > 0)) return { semMeta: true, feitas: 0, total: 0, status: 'sem-meta', proximaAcao: 'definir-meta' };
    var total = meta + 1, feitas = Math.min(licoes, meta) + (revisao ? 1 : 0);
    return {
      semMeta: false, feitas: feitas, total: total,
      status: feitas === 0 ? 'nao-iniciada' : feitas >= total ? 'concluida' : 'em-andamento',
      proximaAcao: licoes < meta ? 'licao' : !revisao ? 'revisao' : null
    };
  }

  // Estimativa pelo ritmo real (seção 6): SÓ registros novos do curso (linhas do banco/fila), hoje incluso.
  // Devolve null (a linha não é criada) sem dados suficientes. prazo: 'AAAA-MM-DD' do plano ou null.
  function previsaoRitmo(ctx) {
    var faltando = Number(ctx.licoesFaltando) || 0;
    if (!(faltando > 0)) return null;
    var linhas = ctx.linhas || {}, soma = 0, diasComEstudo = 0;
    for (var i = 0; i < JANELA_RITMO; i++) {
      var dia = somaDias(ctx.hoje, -i), l = linhas[dia];
      var n = l ? l.lesson_keys.length : 0;
      if (dia === ctx.hoje && ctx.hojeLocal) n = Math.max(n, chavesValidas([].concat(ctx.hojeLocal.chaves || [], l ? l.lesson_keys : [])).length);
      if (n > 0 || (l && l.review_done)) diasComEstudo++;
      soma += n;
    }
    var media = soma / JANELA_RITMO;
    if (diasComEstudo < MIN_DIAS_RITMO || !(media > 0)) return null;
    var data = somaDias(ctx.hoje, Math.ceil(faltando / media));
    var noPrazo = !!ctx.prazo && DIA.test(ctx.prazo) && Math.abs(diferencaDias(data, ctx.prazo)) <= TOLERANCIA_PRAZO;
    return { data: data, noPrazo: noPrazo, media: media, diasComEstudo: diasComEstudo };
  }

  // 7/7: pede a reserva da semana ao banco só se a semana estiver completa e ainda não foi reservada (seção 7).
  function precisaReservar(semana, semanaReservada) { return !semana.semMeta && semana.completos === 7 && (!semanaReservada || semanaReservada < semana.segunda); }

  var regra = {
    CHAVE_LICAO: CHAVE_LICAO, CHAVE_CURSO: CHAVE_CURSO, DIAS_LIDOS: DIAS_LIDOS, MAX_POR_ENVIO: MAX_POR_ENVIO,
    diaDe: diaDe, somaDias: somaDias, diferencaDias: diferencaDias, segundaDe: segundaDe, semanaSegDom: semanaSegDom,
    chavesValidas: chavesValidas, juntarLinha: juntarLinha, mapaDeLinhas: mapaDeLinhas, filaComPedido: filaComPedido, filaSemEnviado: filaSemEnviado,
    estadoDoDia: estadoDoDia, infoDoDia: infoDoDia, revisaoDoDia: revisaoDoDia, metaEfetiva: metaEfetiva, montarSemana: montarSemana, fraseDaSemana: fraseDaSemana,
    etapasDeHoje: etapasDeHoje, previsaoRitmo: previsaoRitmo, precisaReservar: precisaReservar
  };

  // ======================================================================================================================
  // ENVIO E LEITURA (navegador). Nada aqui joga erro para fora: falha de rede ou de banco nunca impede lição ou revisão.
  // ======================================================================================================================
  // Por curso: { linhas: [linhas do banco], semana: 'AAAA-MM-DD' | null, carregado: bool }
  var cache = {};
  var rpcAusente = false;      // banco sem a 186 (rollback): para de chamar nesta página, guarda a fila, mostra o que tem
  var enviando = {};           // por chave da fila: evita dois envios da mesma fila ao mesmo tempo
  var ouvintes = [];

  // Globais do site (scripts clássicos: `let`/`const` de topo não ficam em window, então o acesso é pelo nome, com typeof).
  function g(nome) {
    switch (nome) {
      case 'CURRENT_USER': return typeof CURRENT_USER !== 'undefined' ? CURRENT_USER : undefined;
      case 'supabaseClient': return typeof supabaseClient !== 'undefined' ? supabaseClient : undefined;
      case 'todayStr': return typeof todayStr !== 'undefined' ? todayStr : undefined;
      case 'RecomecarCurso': return typeof RecomecarCurso !== 'undefined' ? RecomecarCurso : undefined;
      case 'progressBlockKey': return typeof progressBlockKey !== 'undefined' ? progressBlockKey : undefined;
      case 'progressAccountBase': return typeof progressAccountBase !== 'undefined' ? progressAccountBase : undefined;
      case 'AccountProgress': return typeof AccountProgress !== 'undefined' ? AccountProgress : undefined;
      case 'STATE': return typeof STATE !== 'undefined' ? STATE : undefined;
      default: return root ? root[nome] : undefined;
    }
  }
  function usuario() { var u = g('CURRENT_USER'); return u && u.id ? u : null; }
  function cliente() { return g('supabaseClient') || null; }
  function hojeStr() { var f = g('todayStr'); return typeof f === 'function' ? f() : diaDe(new Date()); }
  function cursoAtual() {
    var rc = g('RecomecarCurso'), s = rc && rc._state;
    var k = s && s.blockKey;
    if (!k) { var f = g('progressBlockKey'); try { k = typeof f === 'function' ? f(null) : null; } catch (e) { k = null; } }
    return typeof k === 'string' && CHAVE_CURSO.test(k) ? k : null;
  }
  // Dia do recomeço do curso (ignora linhas de antes; desfazer o recomeço devolve o bloco sem isso e elas voltam).
  function desdeRecomeco() { var rc = g('RecomecarCurso'), s = rc && rc._state; return s && typeof s.restartedAt === 'string' ? diaDe(new Date(s.restartedAt)) : null; }
  function chaveFila(uid, curso) { return 'meta-diaria-fila:' + uid + ':' + curso; }
  function lerFila(uid, curso) { try { var v = JSON.parse(localStorage.getItem(chaveFila(uid, curso)) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function gravarFila(uid, curso, fila) {
    try { if (fila.length) localStorage.setItem(chaveFila(uid, curso), JSON.stringify(fila)); else localStorage.removeItem(chaveFila(uid, curso)); } catch (e) { /* navegação privada cheia: segue só na memória */ }
    memoriaFila[chaveFila(uid, curso)] = fila;
  }
  var memoriaFila = {};
  function filaAtual(uid, curso) { var k = chaveFila(uid, curso); var disco = lerFila(uid, curso); var mem = memoriaFila[k] || []; var f = disco; mem.forEach(function (p) { f = filaComPedido(f, p); }); return f; }
  function avisar() { ouvintes.slice().forEach(function (fn) { try { fn(); } catch (e) { /* tela */ } }); }
  function ehFuncaoAusente(err) { var c = err && (err.code || ''), m = String(err && (err.message || '')); return c === 'PGRST202' || c === '42883' || /could not find the function|does not exist/i.test(m); }
  function ehRecusaDefinitiva(err) { return !!err && (err.code === '22023' || /^invalid_|too_many_lessons/.test(String(err.message || ''))); }

  // Guarda o pedido na fila e tenta enviar. pedido: { licoes: [...], revisao: bool, meta?: n } (dia = hoje; meta = a maior entre a
  // atual e pedido.meta). Pedido só com a meta (registrarMeta) grava a meta do dia sem lição nem revisão: não é estudo.
  function enviar(pedido) {
    var u = usuario(), curso = cursoAtual();
    if (!u || !curso) return;
    var meta = 0; try { meta = Number(g('STATE').studyGoal.dailyLessonsGoal) || 0; } catch (e) { meta = 0; }
    if (Number(pedido.meta) > meta) meta = Number(pedido.meta);
    var p = { dia: pedido.dia || hojeStr(), licoes: chavesValidas(pedido.licoes), revisao: !!pedido.revisao, meta: Math.max(0, Math.min(10, meta)) };
    // Já registrado (no banco ou na fila) para esse dia: não chama o banco de novo.
    var ja = mapaDeLinhas((cache[curso] || {}).linhas, filaAtual(u.id, curso))[p.dia];
    if (ja) { p.licoes = p.licoes.filter(function (k) { return ja.lesson_keys.indexOf(k) < 0; }); if (ja.review_done) p.revisao = false; if (ja.goal >= p.meta && !p.licoes.length && !p.revisao) return; }
    if (!p.licoes.length && !p.revisao && !(p.meta > (ja ? ja.goal : 0))) return;
    gravarFila(u.id, curso, filaComPedido(filaAtual(u.id, curso), p));
    avisar();
    esvaziarFila();
  }

  // A aluna trocou a meta (Minhas metas ou plano da entrada): grava JÁ a maior entre a de antes e a nova no dia de hoje, mesmo sem
  // lição ou revisão (caminho 1 da dona, 2026-12-24). Passa pela mesma fila: sem internet fica guardada e reenvia; repetir não duplica.
  function registrarMeta(antes, depois) {
    var m = Math.max(Number(antes) || 0, Number(depois) || 0);
    if (!(m > 0) || Number(antes) === Number(depois)) return;
    enviar({ licoes: [], revisao: false, meta: Math.min(10, m) });
  }
  // Meta de hoje para a tela (chip e aba Metas): a maior do dia, igual à que o histórico vai mostrar.
  function metaDeHoje() {
    var S = g('STATE') || {}, meta = 0; try { meta = Number(S.studyGoal.dailyLessonsGoal) || 0; } catch (e) { meta = 0; }
    var u = usuario(), curso = cursoAtual();
    if (!u || !curso) return meta;
    var linha = mapaDeLinhas((cache[curso] || {}).linhas, filaAtual(u.id, curso), desdeRecomeco())[hojeStr()];
    return metaEfetiva(meta, linha);
  }

  // Manda a fila do curso atual, dia por dia. Erro de rede: fica para depois. Recusa definitiva (dia velho demais...): sai.
  function esvaziarFila() {
    var u = usuario(), curso = cursoAtual(), sb = cliente();
    if (!u || !curso || !sb || typeof sb.rpc !== 'function' || rpcAusente) return Promise.resolve(false);
    var k = chaveFila(u.id, curso);
    if (enviando[k]) return enviando[k];
    // A marca "enviando" é limpa DEPOIS de gravada (com a fila vazia a função termina na hora, antes da atribuição).
    var envio = (async function () {
      {
        for (var guarda = 0; guarda < 40; guarda++) {
          var fila = filaAtual(u.id, curso);
          if (!fila.length) return true;
          var p = fila[0];
          var pedaco = { dia: p.dia, licoes: p.licoes.slice(0, MAX_POR_ENVIO), revisao: p.revisao, meta: p.meta };
          var res;
          try { res = await sb.rpc('record_daily_goal', { p_course_key: curso, p_day: p.dia, p_lesson_keys: pedaco.licoes, p_review: pedaco.revisao, p_goal: pedaco.meta }); }
          catch (e) { return false; }
          if (res && res.error) {
            if (ehFuncaoAusente(res.error)) { rpcAusente = true; return false; }
            if (ehRecusaDefinitiva(res.error)) { gravarFila(u.id, curso, filaSemEnviado(filaAtual(u.id, curso), p)); continue; }
            return false; // rede, banco fora, sessão vencida: tenta de novo depois
          }
          gravarFila(u.id, curso, filaSemEnviado(filaAtual(u.id, curso), pedaco));
          if (res && res.data && res.data.day) guardarLinha(curso, res.data);
          avisar();
        }
        return true;
      }
    })();
    enviando[k] = envio;
    envio.then(function () { if (enviando[k] === envio) delete enviando[k]; }, function () { if (enviando[k] === envio) delete enviando[k]; });
    return envio;
  }
  function guardarLinha(curso, linha) {
    var c = cache[curso] || (cache[curso] = { linhas: [], semana: null, carregado: false });
    var dia = String(linha.day).slice(0, 10);
    c.linhas = c.linhas.filter(function (r) { return String(r.day).slice(0, 10) !== dia; }).concat([{ day: dia, lesson_keys: linha.lesson_keys || [], review_done: !!linha.review_done, goal: Number(linha.goal) || 0 }]);
  }

  // Lê do banco os últimos 60 dias do curso e a última semana comemorada; depois tenta esvaziar a fila.
  function carregar() {
    var u = usuario(), curso = cursoAtual(), sb = cliente();
    if (!u || !curso || !sb || typeof sb.from !== 'function') return Promise.resolve(false);
    var desde = somaDias(hojeStr(), -(DIAS_LIDOS - 1));
    return (async function () {
      try {
        var r1 = await sb.from('daily_goal_days').select('day,lesson_keys,review_done,goal').eq('course_key', curso).gte('day', desde);
        if (r1 && r1.error) { if (ehFuncaoAusente(r1.error) || /relation .* does not exist|Could not find the table/i.test(String(r1.error.message || ''))) rpcAusente = true; return false; }
        var r2 = await sb.from('goal_week_celebrations').select('week_start').eq('course_key', curso).maybeSingle();
        cache[curso] = { linhas: (r1 && r1.data) || [], semana: r2 && !r2.error && r2.data ? String(r2.data.week_start).slice(0, 10) : null, carregado: true };
        avisar();
        esvaziarFila();
        return true;
      } catch (e) { return false; }
    })();
  }

  // 7/7: pede ao banco a reserva da semana; true só para o aparelho que reservou (só ele comemora).
  function reservarSemana(segunda) {
    var u = usuario(), curso = cursoAtual(), sb = cliente();
    if (!u || !curso || !sb || typeof sb.rpc !== 'function' || rpcAusente) return Promise.resolve(false);
    var c = cache[curso];
    if (!c || !c.carregado || (c.semana && c.semana >= segunda)) return Promise.resolve(false);
    return (async function () {
      try {
        var res = await sb.rpc('claim_goal_week', { p_course_key: curso, p_week_start: segunda });
        if (!res || res.error) return false;
        c.semana = c.semana && c.semana > segunda ? c.semana : segunda; // reservada por mim ou por outro aparelho: não pede mais
        return res.data === true;
      } catch (e) { return false; }
    })();
  }

  // Espelho SÓ deste curso (dias de lição e de atividade), nunca o da conta (seção 3.3).
  function espelhoDoCurso() {
    var S = g('STATE') || {}, base = g('progressAccountBase'), AP = g('AccountProgress');
    var atual = { activityLog: S.activityLog || {}, dailyLessonsLog: S.dailyLessonsLog || {}, lastStudyDay: S.lastStudyDay };
    if (base && AP && typeof AP.mirrorForBlock === 'function') { try { return AP.mirrorForBlock(atual, base); } catch (e) { return {}; } }
    return usuario() ? atual : {}; // conta sem bloco carregado (nova): o STATE só tem o que foi estudado neste curso nesta página
  }

  // CONTRATO DA TELA (fase 2 lê só isto; documentado em docs/metas-jornada-plano.md, seção 4.4).
  // opts: { revisaoHoje: bool (revisou cartão hoje, ou revisão já contada), nadaParaRevisar: bool (fila de hoje vazia),
  //         licoesFaltando, prazo: 'AAAA-MM-DD'|null }. A fila vazia só conta como revisão com lição no dia (revisaoDoDia).
  function resumo(opts) {
    opts = opts || {};
    var S = g('STATE') || {}, hoje = hojeStr(), curso = cursoAtual(), u = usuario();
    var meta = 0; try { meta = Number(S.studyGoal.dailyLessonsGoal) || 0; } catch (e) { meta = 0; }
    var daily = S.daily || {};
    var chavesHoje = chavesValidas(daily.goalCountedLessonKeys);
    var c = (curso && cache[curso]) || { linhas: [], semana: null, carregado: false };
    var fila = u && curso ? filaAtual(u.id, curso) : [];
    var desde = desdeRecomeco();
    var linhas = mapaDeLinhas(c.linhas, fila, desde);
    var registrados = (c.linhas || []).map(function (r) { return String(r.day).slice(0, 10); }).filter(function (d) { return !desde || d >= desde; }).sort();
    var hojeLocal = { licoes: Number(daily.lessonsForGoal) || 0, chaves: chavesHoje, revisao: !!opts.revisaoHoje };
    var ctx = { hoje: hoje, linhas: linhas, espelho: espelhoDoCurso(), metaAtual: meta, hojeLocal: hojeLocal, primeiroRegistro: registrados[0] || (fila.length ? fila[0].dia : null) };
    // Lições de hoje (aparelho + banco) decidem se a fila vazia conta como revisão (opção A).
    var revHoje = revisaoDoDia({ efetiva: !!opts.revisaoHoje, nadaParaRevisar: !!opts.nadaParaRevisar, licoes: infoDoDia(hoje, ctx).licoes });
    hojeLocal.revisao = revHoje.conta;
    var semana = montarSemana(ctx);
    var hojeInfo = semana.dias.filter(function (d) { return d.hoje; })[0];
    return {
      curso: curso,
      carregado: !!c.carregado,
      semMeta: semana.semMeta,
      meta: hojeInfo.meta,
      metaAtual: meta,
      hoje: { dia: hoje, licoes: hojeInfo.licoes, revisao: hojeInfo.revisao, nadaParaRevisar: revHoje.automatica, etapas: etapasDeHoje(hojeInfo.meta, hojeInfo.licoes, hojeInfo.revisao) },
      semana: semana,
      frase: fraseDaSemana(semana.completos),
      previsao: semana.semMeta ? null : previsaoRitmo({ hoje: hoje, linhas: linhas, hojeLocal: hojeLocal, licoesFaltando: opts.licoesFaltando, prazo: opts.prazo || null }),
      precisaReservar: precisaReservar(semana, c.semana),
      pendentes: fila.length
    };
  }

  function aoMudar(fn) { if (typeof fn === 'function') ouvintes.push(fn); }

  var api = Object.assign({}, regra, {
    regra: regra, enviar: enviar, registrarMeta: registrarMeta, metaDeHoje: metaDeHoje, esvaziarFila: esvaziarFila, carregar: carregar, reservarSemana: reservarSemana, resumo: resumo, aoMudar: aoMudar,
    _teste: { cache: cache, filaAtual: filaAtual, chaveFila: chaveFila, cursoAtual: cursoAtual, zerar: function () { Object.keys(cache).forEach(function (k) { delete cache[k]; }); Object.keys(memoriaFila).forEach(function (k) { delete memoriaFila[k]; }); rpcAusente = false; }, rpcAusente: function () { return rpcAusente; } }
  });

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') {
    window.MetaDiaria = api;
    // Reenvio: ao voltar para a aba e quando a internet volta. A leitura ao abrir vem de loadStateAndRender.
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') esvaziarFila(); });
    window.addEventListener('online', function () { esvaziarFila(); });
  }
})(typeof window !== 'undefined' ? window : this);
