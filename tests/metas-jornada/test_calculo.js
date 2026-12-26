// Aba Metas (meta diária por curso): regra + fila de envio, sem navegador. Carrega o arquivo REAL shared/core/meta-diaria.js.
// Casos 1 a 25: tabela da seção 12.1 do plano (docs/metas-jornada-plano.md). F1 a F12: fila local e sincronização.
// U1 a U3: união igual à do banco (500 casos aleatórios). Uso: node tests/metas-jornada/test_calculo.js
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.join(__dirname, '..', '..');
const SRC = fs.readFileSync(path.join(ROOT, 'shared/core/meta-diaria.js'), 'utf8');
const M = require(path.join(ROOT, 'shared/core/meta-diaria.js'));
const AP_SRC = fs.readFileSync(path.join(ROOT, 'shared/account-progress.js'), 'utf8');

let ok = 0, falhou = 0;
const falhas = [];
function caso(nome, cond, extra) { if (cond) ok++; else { falhou++; falhas.push(nome + (extra !== undefined ? ' -> ' + JSON.stringify(extra) : '')); } }
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const HOJE = '2026-12-23'; // quarta; semana 21 (seg) a 27 (dom)
const L = (keys, review, goal) => ({ lesson_keys: keys, review_done: review, goal });

// ---------- 1 a 9: estado do dia ----------
caso('1 meta 2: 2 lições + revisão = completo', M.estadoDoDia({ licoes: 2, revisao: true, meta: 2 }) === 'completo');
caso('2 meta 2: 2 lições sem revisão = parcial', M.estadoDoDia({ licoes: 2, revisao: false, meta: 2 }) === 'parcial');
caso('3 meta 2: 1 lição sem revisão = parcial', M.estadoDoDia({ licoes: 1, revisao: false, meta: 2 }) === 'parcial');
caso('4 meta 2: 0 lições com revisão = parcial', M.estadoDoDia({ licoes: 0, revisao: true, meta: 2 }) === 'parcial');
caso('5 nada = não iniciado', M.estadoDoDia({ licoes: 0, revisao: false, atividade: false, meta: 2 }) === 'vazio');
caso('6 sem meta: com estudo = estudo, sem estudo = vazio, nunca parcial',
  M.estadoDoDia({ licoes: 1, revisao: false, meta: 0 }) === 'estudo' && M.estadoDoDia({ licoes: 0, atividade: false, meta: 0 }) === 'vazio'
  && M.estadoDoDia({ licoes: 0, revisao: true, meta: 0 }) === 'estudo');
{
  const ctx = { hoje: HOJE, metaAtual: 1, espelho: {}, hojeLocal: {}, primeiroRegistro: '2026-12-21',
    linhas: { '2026-12-21': L(['A1-1/a'], false, 2), '2026-12-22': L(['A1-1/b'], true, 1) } };
  const s = M.montarSemana(ctx);
  caso('7 dia passado com meta 2 e 1 lição, meta atual 1 = continua parcial', s.dias[0].estado === 'parcial' && s.dias[0].meta === 2, s.dias[0]);
  const ctx8 = Object.assign({}, ctx, { metaAtual: 3 });
  caso('8 dia passado com meta 1 e 1 lição + revisão, meta atual 3 = continua completo', M.montarSemana(ctx8).dias[1].estado === 'completo');
  const ctx9 = { hoje: HOJE, metaAtual: 1, espelho: {}, primeiroRegistro: HOJE, hojeLocal: { licoes: 1, chaves: ['A1-1/c'], revisao: true },
    linhas: { [HOJE]: L(['A1-1/c'], false, 2) } };
  // Caminho 1 da dona (2026-12-24; antes a tabela dizia "hoje completo"): a meta de hoje é a MAIOR do dia, igual à do histórico.
  caso('9 meta trocada hoje de 2 para 1, 1 lição + revisão = hoje parcial (a meta do dia continua 2)', M.montarSemana(ctx9).dias[2].estado === 'parcial' && M.montarSemana(ctx9).dias[2].meta === 2);
}
// ---------- 10: semana seg -> dom ----------
{
  const dom = M.semanaSegDom('2026-12-27'), seg = M.semanaSegDom('2026-12-21');
  const mes = M.semanaSegDom('2026-12-01'), ano = M.semanaSegDom('2027-01-01');
  const s = M.montarSemana({ hoje: '2026-12-27', metaAtual: 1, espelho: {}, linhas: {}, hojeLocal: {} });
  caso('10 semana seg->dom num domingo, numa segunda, na virada de mês e de ano; hoje marcado',
    dom[0] === '2026-12-21' && dom[6] === '2026-12-27' && igual(seg, dom)
    && mes[0] === '2026-11-30' && mes[6] === '2026-12-06' && ano[0] === '2026-12-28' && ano[6] === '2027-01-03'
    && s.dias[6].hoje && s.dias.filter(d => d.hoje).length === 1
    && M.montarSemana({ hoje: '2026-12-21', metaAtual: 1, espelho: {}, linhas: {}, hojeLocal: {} }).dias.slice(1).every(d => d.estado === 'futuro'),
    { dom, mes, ano });
}
// ---------- 11 a 15: dias antigos pelo espelho do curso ----------
{
  const base = { hoje: HOJE, metaAtual: 2, linhas: {}, hojeLocal: {}, primeiroRegistro: null };
  // 11: o espelho é só do curso; o do francês não tem nada no dia 21 (as 3 lições foram de chinês).
  caso('11 dia antigo: 3 lições de chinês, 0 no francês, aba do francês = não iniciado',
    M.montarSemana(Object.assign({}, base, { espelho: { dailyLessonsLog: {}, activityLog: {} } })).dias[0].estado === 'vazio');
  caso('12 dia antigo: 2 lições no espelho do francês, meta 2 = completo (regra P-138)',
    M.montarSemana(Object.assign({}, base, { espelho: { dailyLessonsLog: { '2026-12-21': 2 }, activityLog: { '2026-12-21': 9 } } })).dias[0].estado === 'completo');
  caso('13 dia antigo: atividade no espelho, 0 lições = parcial',
    M.montarSemana(Object.assign({}, base, { espelho: { dailyLessonsLog: {}, activityLog: { '2026-12-21': 4 } } })).dias[0].estado === 'parcial');
  caso('14 dia antigo sem espelho do curso = não iniciado', M.montarSemana(Object.assign({}, base, { espelho: {} })).dias[0].estado === 'vazio');
  const s15 = M.montarSemana({ hoje: '2026-12-30', metaAtual: 2, hojeLocal: {}, primeiroRegistro: '2026-12-21',
    espelho: { dailyLessonsLog: { '2026-12-28': 5, '2026-12-29': 5 }, activityLog: {} }, linhas: { '2026-12-21': L(['A1-1/a'], true, 2) } });
  caso('15 semana seguinte ao 1º registro: nenhum dia usa a regra antiga', s15.dias.every(d => d.futuro || d.antigo === false) && s15.dias[0].estado === 'vazio', s15.dias.map(d => d.estado));
}
// ---------- 16, 17: botão e etapas ----------
caso('16 botão: falta lição e revisão / só revisão / nada / sem meta',
  M.etapasDeHoje(2, 0, false).proximaAcao === 'licao' && M.etapasDeHoje(2, 1, true).proximaAcao === 'licao'
  && M.etapasDeHoje(2, 2, false).proximaAcao === 'revisao' && M.etapasDeHoje(2, 3, true).proximaAcao === null
  && M.etapasDeHoje(0, 0, false).proximaAcao === 'definir-meta');
{
  const e = M.etapasDeHoje(2, 1, false), z = M.etapasDeHoje(2, 0, false), c = M.etapasDeHoje(2, 2, true), sm = M.etapasDeHoje(0, 3, true);
  caso('17 etapas: meta 2 e 1 lição = 1 de 3, em andamento; 0 = não iniciada; tudo = concluída; sem meta = sem-meta',
    e.feitas === 1 && e.total === 3 && e.status === 'em-andamento' && z.status === 'nao-iniciada' && c.feitas === 3 && c.status === 'concluida'
    && sm.status === 'sem-meta' && sm.total === 0, { e, z, c, sm });
}
// ---------- 18 a 22: estimativa ----------
function linhasDe(dias, porDia) { const o = {}; dias.forEach(i => { o[M.somaDias(HOJE, -i)] = L(Array.from({ length: porDia }, (_, k) => `A1-${i}/l${k}`), false, 1); }); return o; }
caso('18 estimativa com 4 dias de estudo nos 14 = nada', M.previsaoRitmo({ hoje: HOJE, linhas: linhasDe([0, 1, 2, 3], 3), licoesFaltando: 30, prazo: '2027-03-01' }) === null);
caso('19 estimativa com média 0 ou nenhuma lição faltando = nada',
  M.previsaoRitmo({ hoje: HOJE, linhas: {}, licoesFaltando: 30 }) === null
  && M.previsaoRitmo({ hoje: HOJE, linhas: linhasDe([0, 1, 2, 3, 4, 5], 2), licoesFaltando: 0 }) === null
  && M.previsaoRitmo({ hoje: HOJE, linhas: { [HOJE]: L([], true, 1), [M.somaDias(HOJE, -1)]: L([], true, 1), [M.somaDias(HOJE, -2)]: L([], true, 1), [M.somaDias(HOJE, -3)]: L([], true, 1), [M.somaDias(HOJE, -4)]: L([], true, 1) }, licoesFaltando: 9 }) === null);
{
  // 7 dias x 2 lições = 14 em 14 dias -> média 1/dia; 28 lições faltando -> 28 dias -> 2027-01-20.
  const lin = linhasDe([0, 1, 2, 3, 4, 5, 6], 2);
  const p20 = M.previsaoRitmo({ hoje: HOJE, linhas: lin, licoesFaltando: 28, prazo: '2027-01-15' });
  caso('20 estimativa a 5 dias do prazo = "no prazo do plano"', p20 && p20.data === '2027-01-20' && p20.noPrazo === true, p20);
  const p21 = M.previsaoRitmo({ hoje: HOJE, linhas: lin, licoesFaltando: 28, prazo: '2026-12-21' });
  caso('21 estimativa 30 dias mais lenta = data real, mais tarde', p21 && p21.data === '2027-01-20' && p21.noPrazo === false && p21.data > '2026-12-21', p21);
}
// 22: estimativa só com o registro do curso: o espelho/conta não entra (via resumo, abaixo, com espelho cheio e sem linhas).

// ---------- ambiente de navegador para resumo(), fila e leitura ----------
function servidorFalso() {
  const linhas = {}; // `${uid}|${curso}|${dia}` -> linha
  const semanas = {}; // `${uid}|${curso}` -> segunda
  return {
    linhas, semanas, chamadas: [], falhar: null,
    rpc(uid, nome, a) {
      this.chamadas.push({ uid, nome, a: JSON.parse(JSON.stringify(a)) });
      if (this.falhar) { const f = this.falhar; if (f.vezes !== undefined && --f.vezes <= 0) this.falhar = null; if (f.jogar) throw new Error('rede'); return { data: null, error: f.erro }; }
      if (nome === 'record_daily_goal') {
        const k = `${uid}|${a.p_course_key}|${a.p_day}`;
        const atual = linhas[k] || { day: a.p_day, lesson_keys: [], review_done: false, goal: 0 };
        const j = M.juntarLinha(atual, { lesson_keys: a.p_lesson_keys, review_done: a.p_review, goal: a.p_goal });
        linhas[k] = Object.assign({ day: a.p_day, user_id: uid, course_key: a.p_course_key }, j);
        return { data: linhas[k], error: null };
      }
      if (nome === 'claim_goal_week') {
        const k = `${uid}|${a.p_course_key}`;
        if (!semanas[k] || semanas[k] < a.p_week_start) { semanas[k] = a.p_week_start; return { data: true, error: null }; }
        return { data: false, error: null };
      }
      return { data: null, error: { code: 'PGRST202', message: 'Could not find the function' } };
    }
  };
}
function navegador(opts) {
  opts = opts || {};
  const storage = opts.storage || {};
  const srv = opts.srv || servidorFalso();
  const user = opts.user === undefined ? { id: 'u-a' } : opts.user;
  const consultas = [];
  const cliente = {
    rpc: async (nome, a) => srv.rpc(user && user.id, nome, a),
    from: (tab) => {
      const f = { tab, filtros: [] };
      const b = {
        select() { return b; }, eq(c, v) { f.filtros.push([c, '=', v]); return b; }, gte(c, v) { f.filtros.push([c, '>=', v]); return b; },
        maybeSingle() { f.um = true; return b; },
        then(res, rej) {
          consultas.push(f);
          if (opts.leituraFalha) return Promise.resolve({ data: null, error: { message: 'rede' } }).then(res, rej);
          const curso = (f.filtros.find(x => x[0] === 'course_key') || [])[2];
          const desde = (f.filtros.find(x => x[0] === 'day') || [])[2];
          let data;
          if (tab === 'daily_goal_days') data = Object.values(srv.linhas).filter(l => l.user_id === user.id && l.course_key === curso && (!desde || l.day >= desde));
          else { const s = srv.semanas[`${user.id}|${curso}`]; data = s ? { week_start: s } : null; }
          return Promise.resolve({ data, error: null }).then(res, rej);
        }
      };
      return b;
    }
  };
  const ctx = {
    console, Promise, JSON, Date, Math, Object, Array, String, Number, setTimeout,
    localStorage: opts.semStorage ? { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); }, removeItem() { throw new Error('x'); } } : {
      getItem: k => (k in storage ? storage[k] : null), setItem: (k, v) => { storage[k] = String(v); }, removeItem: k => { delete storage[k]; }
    },
    document: { addEventListener() {}, visibilityState: 'visible' },
    addEventListener() {}
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(AP_SRC.replace(/LanguageRegistry\.isKnownAppKey\(base\)/, 'true'), ctx);
  vm.runInContext(`
    var CURRENT_USER = ${JSON.stringify(user)};
    var supabaseClient = ${opts.semCliente ? 'undefined' : '__cliente'};
    var STATE = ${JSON.stringify(opts.state || { studyGoal: { dailyLessonsGoal: 2 }, daily: { lessonsForGoal: 0, goalCountedLessonKeys: [] }, activityLog: {}, dailyLessonsLog: {} })};
    var progressAccountBase = ${JSON.stringify(opts.base || null)};
    var RecomecarCurso = { _state: { blockKey: ${JSON.stringify(opts.curso || 'frances')}, restartedAt: ${JSON.stringify(opts.restartedAt || null)} } };
    function todayStr(){ return ${JSON.stringify(opts.hoje || HOJE)}; }
  `, Object.assign(ctx, { __cliente: cliente }));
  vm.runInContext(SRC, ctx);
  return { ctx, MD: ctx.MetaDiaria, srv, storage, consultas, cliente };
}

(async function () {
  // 22: espelho/conta cheios, sem registro novo -> estimativa nada; com 6 dias de registro -> só o registro conta
  {
    const log = {}; for (let i = 0; i < 14; i++) log[M.somaDias(HOJE, -i)] = 5;
    const b = navegador({ state: { studyGoal: { dailyLessonsGoal: 2 }, daily: { lessonsForGoal: 0, goalCountedLessonKeys: [] }, activityLog: log, dailyLessonsLog: log } });
    await b.MD.carregar();
    const r1 = b.MD.resumo({ licoesFaltando: 40, prazo: '2027-06-01' });
    const srv = servidorFalso();
    for (let i = 0; i < 6; i++) srv.rpc('u-a', 'record_daily_goal', { p_course_key: 'frances', p_day: M.somaDias(HOJE, -i), p_lesson_keys: ['A1-1/x'], p_review: false, p_goal: 1 });
    for (let i = 0; i < 6; i++) srv.rpc('u-a', 'record_daily_goal', { p_course_key: 'mandarim', p_day: M.somaDias(HOJE, -i), p_lesson_keys: ['1/a', '1/b', '1/c'], p_review: false, p_goal: 1 });
    const b2 = navegador({ srv, state: { studyGoal: { dailyLessonsGoal: 2 }, daily: { lessonsForGoal: 0, goalCountedLessonKeys: [] }, activityLog: log, dailyLessonsLog: log } });
    await b2.MD.carregar();
    const r2 = b2.MD.resumo({ licoesFaltando: 14, prazo: '2027-06-01' });
    // 6 lições em 14 dias (só o francês) -> média 6/14 -> 14 lições = 33 dias
    caso('22 estimativa ignora dias de antes do registro e lições de outro curso', r1.previsao === null && r2.previsao && r2.previsao.data === M.somaDias(HOJE, 33), { r1: r1.previsao, r2: r2.previsao });
  }
  // 23: a leitura pede só os últimos 60 dias do curso
  {
    const b = navegador();
    await b.MD.carregar();
    const q = b.consultas.find(c => c.tab === 'daily_goal_days');
    caso('23 leitura dos últimos 60 dias (do curso certo)', q && igual(q.filtros, [['course_key', '=', 'frances'], ['day', '>=', M.somaDias(HOJE, -59)]]), q);
  }
  // 24, 25: 7/7
  {
    const dias = M.semanaSegDom('2026-12-27');
    const srv = servidorFalso();
    dias.forEach(d => srv.rpc('u-a', 'record_daily_goal', { p_course_key: 'frances', p_day: d, p_lesson_keys: ['A1-1/a'], p_review: true, p_goal: 1 }));
    srv.semanas['u-a|frances'] = '2026-12-21';
    const st = { studyGoal: { dailyLessonsGoal: 1 }, daily: { lessonsForGoal: 1, goalCountedLessonKeys: ['A1-1/a'] }, activityLog: {}, dailyLessonsLog: {} };
    const b = navegador({ srv, hoje: '2026-12-27', state: st });
    await b.MD.carregar();
    const r = b.MD.resumo({ revisaoHoje: true });
    caso('24 7/7 na semana já comemorada = não comemora', r.semana.completos === 7 && r.precisaReservar === false && (await b.MD.reservarSemana('2026-12-21')) === false, r.semana.completos);
    srv.semanas['u-a|frances'] = '2026-12-14';
    const b2 = navegador({ srv, hoje: '2026-12-27', state: st });
    const b3 = navegador({ srv, hoje: '2026-12-27', state: st, storage: {} }); // outro aparelho
    await b2.MD.carregar(); await b3.MD.carregar();
    const r2 = b2.MD.resumo({ revisaoHoje: true });
    const [x, y] = await Promise.all([b2.MD.reservarSemana(r2.semana.segunda), b3.MD.reservarSemana(r2.semana.segunda)]);
    const depois = b2.MD.resumo({ revisaoHoje: true }).precisaReservar;
    caso('25 7/7 com semana anterior guardada = comemora uma vez (um aparelho só) e grava a semana',
      r2.precisaReservar === true && [x, y].filter(Boolean).length === 1 && srv.semanas['u-a|frances'] === '2026-12-21' && depois === false, { x, y });
  }

  // ---------- F: fila local e sincronização ----------
  {
    // F1: rede cai: o pedido fica guardado (por conta e curso) e nada joga erro
    const storage = {};
    const srv = servidorFalso(); srv.falhar = { jogar: true };
    const b = navegador({ srv, storage });
    b.MD.enviar({ licoes: ['A1-1/ola-e-tchau'] });
    await new Promise(r => setTimeout(r, 5));
    const k = 'meta-diaria-fila:u-a:frances';
    caso('F1 rede falha: pedido fica na fila do aparelho (conta + curso)', storage[k] && JSON.parse(storage[k])[0].licoes[0] === 'A1-1/ola-e-tchau' && Object.keys(srv.linhas).length === 0, storage);
    // F2: a rede volta (ou o site reabre): a fila é reenviada e esvazia
    srv.falhar = null;
    const b2 = navegador({ srv, storage }); // site reaberto
    await b2.MD.carregar(); await b2.MD.esvaziarFila();
    caso('F2 reabrir o site reenvia a fila e ela esvazia', !storage[k] && igual(srv.linhas['u-a|frances|' + HOJE].lesson_keys, ['A1-1/ola-e-tchau']));
    // F3: reenvio repetido não duplica (resposta perdida: o mesmo pedido chega 2x)
    srv.rpc('u-a', 'record_daily_goal', { p_course_key: 'frances', p_day: HOJE, p_lesson_keys: ['A1-1/ola-e-tchau'], p_review: false, p_goal: 2 });
    caso('F3 reenvio não duplica', srv.linhas['u-a|frances|' + HOJE].lesson_keys.length === 1);
  }
  {
    // F4: fila isolada por conta e por curso
    const storage = {};
    const srv = servidorFalso(); srv.falhar = { jogar: true };
    const a = navegador({ srv, storage, user: { id: 'u-a' }, curso: 'frances' });
    const z = navegador({ srv, storage, user: { id: 'u-a' }, curso: 'mandarim' });
    const c = navegador({ srv, storage, user: { id: 'u-c' }, curso: 'frances' });
    a.MD.enviar({ licoes: ['A1-1/a'] }); z.MD.enviar({ licoes: ['1/cumprimentar'] }); c.MD.enviar({ revisao: true });
    await new Promise(r => setTimeout(r, 5));
    const fa = JSON.parse(storage['meta-diaria-fila:u-a:frances']), fz = JSON.parse(storage['meta-diaria-fila:u-a:mandarim']), fc = JSON.parse(storage['meta-diaria-fila:u-c:frances']);
    caso('F4 fila isolada por conta e curso', igual(fa[0].licoes, ['A1-1/a']) && igual(fz[0].licoes, ['1/cumprimentar']) && fc[0].revisao === true && fc[0].licoes.length === 0);
    srv.falhar = null;
    await a.MD.esvaziarFila(); await z.MD.esvaziarFila(); await c.MD.esvaziarFila();
    caso('F4b cada fila vai para o próprio curso e conta', igual(srv.linhas['u-a|frances|' + HOJE].lesson_keys, ['A1-1/a']) && igual(srv.linhas['u-a|mandarim|' + HOJE].lesson_keys, ['1/cumprimentar'])
      && srv.linhas['u-c|frances|' + HOJE].review_done === true && !srv.linhas['u-a|frances|' + HOJE].review_done);
  }
  {
    // F5: banco sem a função (rollback): para de chamar, guarda a fila, resumo continua funcionando
    const storage = {};
    const srv = servidorFalso(); srv.falhar = { erro: { code: 'PGRST202', message: 'Could not find the function public.record_daily_goal' } };
    const b = navegador({ srv, storage, state: { studyGoal: { dailyLessonsGoal: 2 }, daily: { lessonsForGoal: 1, goalCountedLessonKeys: ['A1-1/a'] }, activityLog: {}, dailyLessonsLog: {} } });
    b.MD.enviar({ licoes: ['A1-1/a'] });
    await new Promise(r => setTimeout(r, 5));
    const n = srv.chamadas.length;
    b.MD.enviar({ licoes: ['A1-1/b'] }); await b.MD.esvaziarFila();
    let r; try { r = b.MD.resumo({}); } catch (e) { r = null; }
    caso('F5 função ausente: para de chamar, guarda a fila, tela continua', b.MD._teste.rpcAusente() && srv.chamadas.length === n && JSON.parse(storage['meta-diaria-fila:u-a:frances'])[0].licoes.length === 2 && r && r.hoje.licoes === 2, { n, c: srv.chamadas.length, r: r && r.hoje });
  }
  {
    // F6: recusa definitiva (dia velho demais): sai da fila, não trava as próximas
    const storage = { 'meta-diaria-fila:u-a:frances': JSON.stringify([{ dia: '2026-12-01', licoes: ['A1-1/velha'], revisao: false, meta: 2 }]) };
    const srv = servidorFalso();
    const orig = srv.rpc.bind(srv);
    srv.rpc = (uid, nome, a) => a.p_day === '2026-12-01' ? { data: null, error: { code: '22023', message: 'invalid_day' } } : orig(uid, nome, a);
    const b = navegador({ srv, storage });
    b.MD.enviar({ licoes: ['A1-1/nova'] }); await b.MD.esvaziarFila();
    caso('F6 recusa definitiva sai da fila e a seguinte vai', !storage['meta-diaria-fila:u-a:frances'] && igual(srv.linhas['u-a|frances|' + HOJE].lesson_keys, ['A1-1/nova']));
  }
  {
    // F7: sem cliente, sem login ou localStorage quebrado: nada joga erro
    let erro = null;
    try {
      const a = navegador({ semCliente: true }); a.MD.enviar({ licoes: ['A1-1/a'] }); await a.MD.esvaziarFila(); a.MD.resumo({});
      const b = navegador({ user: false }); b.MD.enviar({ licoes: ['A1-1/a'] }); b.MD.resumo({}); await b.MD.carregar();
      const c = navegador({ semStorage: true }); c.MD.enviar({ licoes: ['A1-1/a'] }); await c.MD.esvaziarFila(); c.MD.resumo({});
      const d = navegador({ leituraFalha: true }); await d.MD.carregar(); d.MD.resumo({});
    } catch (e) { erro = e.message; }
    caso('F7 sem cliente / sem login / localStorage quebrado / leitura falha: nada quebra', erro === null, erro);
  }
  {
    // F8: revisão já registrada no dia: não chama o banco de novo
    const srv = servidorFalso();
    const b = navegador({ srv });
    b.MD.enviar({ revisao: true }); await b.MD.esvaziarFila();
    const n = srv.chamadas.length;
    b.MD.enviar({ revisao: true }); b.MD.enviar({ revisao: true }); await b.MD.esvaziarFila();
    caso('F8 revisão repetida não chama o banco de novo', n === 1 && srv.chamadas.length === 1, { n, c: srv.chamadas.length });
  }
  {
    // F9: lição nova que chega DURANTE um envio fica na fila e vai em seguida
    const storage = {}; const srv = servidorFalso();
    const b = navegador({ srv, storage });
    let solta; const espera = new Promise(r => { solta = r; });
    const orig = b.cliente.rpc; let primeira = true;
    b.cliente.rpc = async (n, a) => { if (primeira) { primeira = false; await espera; } return orig(n, a); };
    b.MD.enviar({ licoes: ['A1-1/a'] });
    b.MD.enviar({ licoes: ['A1-1/b'] }); // entra na fila enquanto a 1ª chamada está "na rede"
    solta(); await new Promise(r => setTimeout(r, 10)); await b.MD.esvaziarFila();
    caso('F9 pedido que chega durante o envio não se perde', igual(srv.linhas['u-a|frances|' + HOJE].lesson_keys, ['A1-1/a', 'A1-1/b']) && !storage['meta-diaria-fila:u-a:frances']);
  }
  {
    // F10: mais de 10 lições num dia na fila: vão em pedaços de 10
    const storage = { 'meta-diaria-fila:u-a:frances': JSON.stringify([{ dia: HOJE, licoes: Array.from({ length: 23 }, (_, i) => 'A1-1/l' + String(i).padStart(2, '0')), revisao: true, meta: 2 }]) };
    const srv = servidorFalso(); const b = navegador({ srv, storage });
    await b.MD.esvaziarFila();
    caso('F10 fila grande vai em pedaços de até 10 e chega inteira', srv.linhas['u-a|frances|' + HOJE].lesson_keys.length === 23 && srv.linhas['u-a|frances|' + HOJE].review_done && srv.chamadas.every(c => c.a.p_lesson_keys.length <= 10) && !storage['meta-diaria-fila:u-a:frances'], srv.chamadas.map(c => c.a.p_lesson_keys.length));
  }
  {
    // F11: recomeço do curso: linhas de antes do recomeço não aparecem; desfazer (sem restartedAt) traz de volta
    const srv = servidorFalso();
    srv.rpc('u-a', 'record_daily_goal', { p_course_key: 'frances', p_day: '2026-12-21', p_lesson_keys: ['A1-1/a', 'A1-1/b'], p_review: true, p_goal: 2 });
    const b = navegador({ srv, restartedAt: '2026-12-22T10:00:00Z' }); await b.MD.carregar();
    const b2 = navegador({ srv }); await b2.MD.carregar();
    caso('F11 recomeço esconde dias de antes; desfazer mostra de novo', b.MD.resumo({}).semana.dias[0].estado !== 'completo' && b2.MD.resumo({}).semana.dias[0].estado === 'completo');
  }
  {
    // F12: dois aparelhos: hoje = união do aparelho e do banco (o outro aparelho fez 1, este fez 1)
    const srv = servidorFalso();
    const cel = navegador({ srv, storage: {}, state: { studyGoal: { dailyLessonsGoal: 2 }, daily: { lessonsForGoal: 1, goalCountedLessonKeys: ['A1-1/a'] }, activityLog: {}, dailyLessonsLog: {} } });
    const pc = navegador({ srv, storage: {}, state: { studyGoal: { dailyLessonsGoal: 2 }, daily: { lessonsForGoal: 1, goalCountedLessonKeys: ['A1-1/b'] }, activityLog: {}, dailyLessonsLog: {} } });
    cel.MD.enviar({ licoes: ['A1-1/a'] }); pc.MD.enviar({ licoes: ['A1-1/b'] });
    await cel.MD.esvaziarFila(); await pc.MD.esvaziarFila(); await cel.MD.carregar();
    const r = cel.MD.resumo({ revisaoHoje: false });
    caso('F12 hoje junta o que o outro aparelho fez (sem repetir)', r.hoje.licoes === 2 && r.hoje.etapas.feitas === 2 && r.hoje.etapas.proximaAcao === 'revisao', r.hoje);
  }

  {
    // F13 (defeito achado no teste de integração, 2026-12-23): esvaziar a fila VAZIA não pode deixar o envio "preso" (a próxima
    // lição precisa ir ao banco). Antes, a marca "enviando" ficava gravada para sempre e nada mais saía naquela página.
    const srv = servidorFalso(); const b = navegador({ srv });
    await b.MD.esvaziarFila(); await b.MD.esvaziarFila();
    b.MD.enviar({ licoes: ['A1-1/a'] }); await new Promise(r => setTimeout(r, 5)); await b.MD.esvaziarFila();
    caso('F13 fila vazia não trava os envios seguintes', srv.linhas['u-a|frances|' + HOJE] && igual(srv.linhas['u-a|frances|' + HOJE].lesson_keys, ['A1-1/a']));
  }

  // ---------- MI: meta individual (1, 2 ou 3 lições) e revisão automática (opção A da dona, 2026-12-24) ----------
  // Revisão automática = fila de hoje vazia e nenhum cartão revisado: completa a meta, mas sozinha não é estudo.
  {
    caso('MI0 revisaoDoDia: efetiva conta; fila vazia só conta com lição; nada = não conta',
      M.revisaoDoDia({ efetiva: true, nadaParaRevisar: false, licoes: 0 }).conta === true
      && M.revisaoDoDia({ efetiva: false, nadaParaRevisar: true, licoes: 0 }).conta === false
      && M.revisaoDoDia({ efetiva: false, nadaParaRevisar: true, licoes: 1 }).conta === true
      && M.revisaoDoDia({ efetiva: false, nadaParaRevisar: false, licoes: 3 }).conta === false
      && M.revisaoDoDia({ efetiva: true, nadaParaRevisar: true, licoes: 0 }).automatica === false
      && M.revisaoDoDia({ efetiva: false, nadaParaRevisar: true, licoes: 0 }).automatica === true);
    const hojeCom = (meta, licoes, o) => {
      const chaves = Array.from({ length: licoes }, (_, i) => 'A1-1/l' + i);
      const b = navegador({ state: { studyGoal: { dailyLessonsGoal: meta }, daily: { lessonsForGoal: licoes, goalCountedLessonKeys: chaves }, activityLog: licoes ? { [HOJE]: 5 } : {}, dailyLessonsLog: {} } });
      return b.MD.resumo(o);
    };
    const dHoje = (r) => r.semana.dias.find(d => d.hoje);
    for (const meta of [1, 2, 3]) {
      const T = meta + 1;
      // ausência total de atividade, fila vazia: nada pinta, 0 etapas, "nada para revisar hoje"
      let r = hojeCom(meta, 0, { revisaoHoje: false, nadaParaRevisar: true });
      caso(`MI meta ${meta}: só abriu o site (fila vazia) = não iniciado, 0 de ${T}, nada para revisar`,
        r.meta === meta && dHoje(r).estado === 'vazio' && r.hoje.revisao === false && r.hoje.nadaParaRevisar === true
        && r.hoje.etapas.feitas === 0 && r.hoje.etapas.total === T && r.hoje.etapas.status === 'nao-iniciada' && r.semana.comEstudo === 0, { e: r.hoje.etapas, d: dHoje(r).estado });
      // ausência total de atividade, com cartões para revisar: não iniciado, "a fazer"
      r = hojeCom(meta, 0, { revisaoHoje: false, nadaParaRevisar: false });
      caso(`MI meta ${meta}: nada feito com cartões para revisar = não iniciado, revisão a fazer`,
        dHoje(r).estado === 'vazio' && r.hoje.revisao === false && r.hoje.nadaParaRevisar === false && r.hoje.etapas.feitas === 0);
      // revisão efetiva sem lição: parcial, 1 de T
      r = hojeCom(meta, 0, { revisaoHoje: true, nadaParaRevisar: true });
      caso(`MI meta ${meta}: revisão efetiva sem lição = parcial, 1 de ${T}`,
        dHoje(r).estado === 'parcial' && r.hoje.revisao === true && r.hoje.nadaParaRevisar === false && r.hoje.etapas.feitas === 1 && r.hoje.etapas.status === 'em-andamento');
      // revisão efetiva + lições da meta: completo
      r = hojeCom(meta, meta, { revisaoHoje: true, nadaParaRevisar: false });
      caso(`MI meta ${meta}: ${meta} lição(ões) + revisão efetiva = completo, ${T} de ${T}`,
        dHoje(r).estado === 'completo' && r.hoje.etapas.feitas === T && r.hoje.etapas.status === 'concluida');
      for (let k = 1; k <= meta; k++) {
        // k lições, fila vazia (revisão automática conta porque há lição)
        r = hojeCom(meta, k, { revisaoHoje: false, nadaParaRevisar: true });
        const esperado = k >= meta ? 'completo' : 'parcial';
        caso(`MI meta ${meta}: ${k} lição(ões) + fila vazia = ${esperado}, ${k + 1} de ${T}`,
          dHoje(r).estado === esperado && r.hoje.revisao === true && r.hoje.nadaParaRevisar === true && r.hoje.etapas.feitas === k + 1
          && r.hoje.etapas.status === (k >= meta ? 'concluida' : 'em-andamento'), { e: r.hoje.etapas, d: dHoje(r).estado });
        // k lições, com cartões e sem revisar: parcial (nunca completo), k de T
        r = hojeCom(meta, k, { revisaoHoje: false, nadaParaRevisar: false });
        caso(`MI meta ${meta}: ${k} lição(ões) sem revisar (com cartões) = parcial, ${k} de ${T}`,
          dHoje(r).estado === 'parcial' && r.hoje.revisao === false && r.hoje.etapas.feitas === k && r.hoje.etapas.proximaAcao === (k < meta ? 'licao' : 'revisao'));
      }
      // mais lições que a meta: conta só até a meta nas etapas
      r = hojeCom(meta, meta + 2, { revisaoHoje: false, nadaParaRevisar: true });
      caso(`MI meta ${meta}: lições além da meta não passam de ${T} de ${T}`, r.hoje.etapas.feitas === T && dHoje(r).estado === 'completo');
    }
    caso('MI sem meta: só abriu o site (fila vazia) não vira "estudo" hoje', (() => {
      const r = hojeCom(0, 0, { revisaoHoje: false, nadaParaRevisar: true }); return r.semMeta && dHoje(r).estado === 'vazio' && r.semana.comEstudo === 0;
    })());
    caso('MI sem meta: revisão efetiva vira "estudo" hoje', (() => {
      const r = hojeCom(0, 0, { revisaoHoje: true, nadaParaRevisar: false }); return r.semMeta && dHoje(r).estado === 'estudo';
    })());
  }
  // MI-goal: o campo goal do dia guarda a meta que valia NAQUELE dia; trocar a meta depois não repinta os dias passados.
  {
    const srv = servidorFalso();
    const ontem = M.somaDias(HOJE, -1), anteontem = M.somaDias(HOJE, -2);  // terça e segunda
    srv.rpc('u-a', 'record_daily_goal', { p_course_key: 'frances', p_day: anteontem, p_lesson_keys: ['A1-1/a'], p_review: true, p_goal: 1 }); // meta 1 cumprida
    srv.rpc('u-a', 'record_daily_goal', { p_course_key: 'frances', p_day: ontem, p_lesson_keys: ['A1-1/a', 'A1-1/b'], p_review: true, p_goal: 3 }); // meta 3: 2 de 3
    for (const atual of [1, 2, 3]) {
      const b = navegador({ srv, state: { studyGoal: { dailyLessonsGoal: atual }, daily: { lessonsForGoal: 0, goalCountedLessonKeys: [] }, activityLog: {}, dailyLessonsLog: {} } });
      await b.MD.carregar();
      const r = b.MD.resumo({ revisaoHoje: false, nadaParaRevisar: true });
      const seg = r.semana.dias.find(d => d.dia === anteontem), ter = r.semana.dias.find(d => d.dia === ontem);
      caso(`MI-goal meta atual ${atual}: segunda (meta 1 gravada) completo e terça (meta 3 gravada, 2 lições) parcial`,
        seg.meta === 1 && seg.estado === 'completo' && ter.meta === 3 && ter.estado === 'parcial' && r.meta === atual, { seg, ter });
    }
  }

  // ---------- MT: meta trocada no mesmo dia (caminho 1 da dona, 2026-12-24) ----------
  // A meta do dia é a MAIOR escolhida naquele dia; a troca vai já ao banco (só a meta: não é estudo); hoje e amanhã mostram o mesmo.
  {
    const ST = (meta, n) => ({ studyGoal: { dailyLessonsGoal: meta }, daily: { lessonsForGoal: n, goalCountedLessonKeys: Array.from({ length: n }, (_, i) => 'A1-1/l' + i) }, activityLog: n ? { [HOJE]: 5 } : {}, dailyLessonsLog: {} });
    const AMANHA = M.somaDias(HOJE, 1);
    // troca a meta na página como o site faz (saveStudyWizard): grava a maior e só depois passa a valer a nova
    const trocar = async (b, depois) => { const antes = b.ctx.STATE.studyGoal.dailyLessonsGoal; b.ctx.STATE.studyGoal.dailyLessonsGoal = depois; b.MD.registrarMeta(antes, depois); await b.MD.esvaziarFila(); };
    const dia = (r, d) => r.semana.dias.find(x => x.dia === d);
    // amanhã, outra página da mesma conta, lendo o mesmo banco
    const amanha = async (srv, meta) => { const b = navegador({ srv, hoje: AMANHA, state: ST(meta, 0) }); await b.MD.carregar(); return dia(b.MD.resumo({ revisaoHoje: false, nadaParaRevisar: true }), HOJE); };

    // 1) 2 -> 1 com 1 lição e a revisão feita
    { const srv = servidorFalso(); const b = navegador({ srv, state: ST(2, 1) });
      b.MD.enviar({ licoes: ['A1-1/l0'] }); await b.MD.esvaziarFila();
      await trocar(b, 1);
      const r = b.MD.resumo({ revisaoHoje: true }); const h = dia(r, HOJE); const ama = await amanha(srv, 1);
      caso('MT1 meta 2 -> 1 no mesmo dia: o dia continua exigindo 2 (parcial, 2 de 3) e amanhã igual',
        (srv.linhas['u-a|frances|' + HOJE] || {}).goal === 2 && r.meta === 2 && r.metaAtual === 1 && h.estado === 'parcial' && r.hoje.etapas.feitas === 2 && r.hoje.etapas.total === 3
        && b.MD.metaDeHoje() === 2 && ama.meta === 2 && ama.estado === h.estado, { r: r.hoje.etapas, ama }); }
    // 2) 1 -> 2 com 1 lição e a revisão feita
    { const srv = servidorFalso(); const b = navegador({ srv, state: ST(1, 1) });
      b.MD.enviar({ licoes: ['A1-1/l0'] }); b.MD.enviar({ revisao: true }); await b.MD.esvaziarFila();
      const antes = dia(b.MD.resumo({ revisaoHoje: true }), HOJE).estado;
      await trocar(b, 2);
      const r = b.MD.resumo({ revisaoHoje: true }); const h = dia(r, HOJE); const ama = await amanha(srv, 2);
      caso('MT2 meta 1 -> 2 no mesmo dia: passa a exigir 2 (completo vira parcial) e amanhã igual',
        antes === 'completo' && (srv.linhas['u-a|frances|' + HOJE] || {}).goal === 2 && r.meta === 2 && h.estado === 'parcial' && ama.meta === 2 && ama.estado === 'parcial', { antes, h: h.estado, ama }); }
    // 3) 1 -> 2 -> 3, e depois volta para 1: o dia fica com 3
    { const srv = servidorFalso(); const b = navegador({ srv, state: ST(1, 0) });
      await trocar(b, 2); await trocar(b, 3); await trocar(b, 1);
      const r = b.MD.resumo({ revisaoHoje: false, nadaParaRevisar: true }); const ama = await amanha(srv, 1);
      const metas = srv.chamadas.filter(c => c.nome === 'record_daily_goal').map(c => c.a.p_goal);
      caso('MT3 meta 1 -> 2 -> 3 (e volta a 1) no mesmo dia: o dia fica com 3 (0 de 4) e amanhã igual',
        (srv.linhas['u-a|frances|' + HOJE] || {}).goal === 3 && r.meta === 3 && r.hoje.etapas.total === 4 && ama.meta === 3 && igual(metas, [2, 3]), { metas, meta: r.meta, ama }); }
    // 4) troca sem nenhuma atividade: grava só a meta, o dia continua sem estudo (hoje e amanhã), nada de "estudou"
    { const srv = servidorFalso(); const b = navegador({ srv, state: ST(2, 0) });
      await trocar(b, 1);
      const l = srv.linhas['u-a|frances|' + HOJE]; const r = b.MD.resumo({ revisaoHoje: false, nadaParaRevisar: true }); const h = dia(r, HOJE); const ama = await amanha(srv, 1);
      caso('MT4 troca sem atividade: linha só com a meta (sem lição nem revisão), dia sem estudo hoje e amanhã, 0 dias com estudo',
        l && l.goal === 2 && l.lesson_keys.length === 0 && l.review_done === false && h.estado === 'vazio' && r.semana.comEstudo === 0 && r.hoje.etapas.feitas === 0
        && ama.estado === 'vazio' && ama.meta === 2, { l, h: h.estado, ama }); }
    // 4b) estimativa: dia só com a meta não entra nos 5 dias de estudo
    { const srv = servidorFalso();
      for (let i = 1; i <= 4; i++) srv.rpc('u-a', 'record_daily_goal', { p_course_key: 'frances', p_day: M.somaDias(HOJE, -i), p_lesson_keys: ['A1-1/x'], p_review: false, p_goal: 1 });
      srv.rpc('u-a', 'record_daily_goal', { p_course_key: 'frances', p_day: HOJE, p_lesson_keys: [], p_review: false, p_goal: 2 });
      const b = navegador({ srv, state: ST(2, 0) }); await b.MD.carregar();
      caso('MT4b dia só com a meta gravada não conta como dia de estudo na estimativa', b.MD.resumo({ revisaoHoje: false, nadaParaRevisar: true, licoesFaltando: 10 }).previsao === null); }
    // 5) troca com atividade já registrada: lições e revisão ficam, só a meta sobe
    { const srv = servidorFalso(); const b = navegador({ srv, state: ST(1, 1) });
      b.MD.enviar({ licoes: ['A1-1/l0'] }); b.MD.enviar({ revisao: true }); await b.MD.esvaziarFila();
      await trocar(b, 3);
      const l = srv.linhas['u-a|frances|' + HOJE] || { lesson_keys: [] };
      caso('MT5 troca com atividade registrada: lição e revisão continuam, só a meta sobe para 3', igual(l.lesson_keys, ['A1-1/l0']) && l.review_done === true && l.goal === 3, l); }
    // 6) troca sem internet e sincronização depois (sem repetir)
    { const srv = servidorFalso(); const b = navegador({ srv, state: ST(1, 0) });
      srv.falhar = { jogar: true };
      b.ctx.STATE.studyGoal.dailyLessonsGoal = 2; b.MD.registrarMeta(1, 2); await b.MD.esvaziarFila();
      const fila = b.MD._teste.filaAtual('u-a', 'frances');
      const offline = b.MD.resumo({ revisaoHoje: false, nadaParaRevisar: true });
      const semLinha = !srv.linhas['u-a|frances|' + HOJE];
      srv.falhar = null; await b.MD.esvaziarFila(); await b.MD.esvaziarFila();
      b.MD.registrarMeta(1, 2); await b.MD.esvaziarFila(); // repetir: nada novo
      const envios = srv.chamadas.filter(c => c.nome === 'record_daily_goal' && !c.a.p_lesson_keys.length && !c.a.p_review).length;
      const ama = await amanha(srv, 2);
      caso('MT6 troca sem internet: fica na fila (a tela já usa 2), reenvia ao voltar, a fila esvazia e repetir não chama de novo',
        semLinha && fila.length === 1 && fila[0].meta === 2 && fila[0].licoes.length === 0 && !fila[0].revisao && offline.meta === 2
        && (srv.linhas['u-a|frances|' + HOJE] || {}).goal === 2 && b.MD._teste.filaAtual('u-a', 'frances').length === 0 && envios === 2 && ama.meta === 2,
        { fila, envios, meta: offline.meta }); }
    // 7) consistência hoje x amanhã em todas as combinações de meta antes/depois e lições feitas (com e sem revisão)
    { let todas = true; const ruins = [];
      for (const antes of [1, 2, 3]) for (const depois of [1, 2, 3]) for (let n = 0; n <= 3; n++) for (const rev of [false, true]) {
        const srv = servidorFalso(); const b = navegador({ srv, state: ST(antes, n) });
        if (n) b.MD.enviar({ licoes: Array.from({ length: n }, (_, i) => 'A1-1/l' + i) });
        if (rev) b.MD.enviar({ revisao: true });
        await b.MD.esvaziarFila();
        await trocar(b, depois);
        const h = dia(b.MD.resumo({ revisaoHoje: rev, nadaParaRevisar: false }), HOJE);
        const ama = await amanha(srv, depois);
        const esperada = Math.max(antes, depois);
        if (!(h.meta === esperada && ama.meta === esperada && h.estado === ama.estado)) { todas = false; ruins.push({ antes, depois, n, rev, hoje: [h.meta, h.estado], amanha: [ama.meta, ama.estado] }); }
      }
      caso('MT7 hoje e amanhã com a mesma meta (a maior) e a mesma cor em 72 combinações (meta antes x depois x lições x revisão)', todas, ruins.slice(0, 3)); }
  }

  // ---------- U: união igual à do banco ----------
  {
    let semPerda = true, ordem = true, repete = true;
    const rnd = (n) => Math.floor(Math.random() * n);
    const linha = () => L(Array.from({ length: rnd(6) }, () => `U${rnd(3)}/l${rnd(8)}`), Math.random() < 0.3, rnd(5));
    for (let i = 0; i < 500; i++) {
      const a = linha(), b = linha(), c = linha();
      const ab = M.juntarLinha(a, b), ba = M.juntarLinha(b, a);
      const todas = new Set([...a.lesson_keys, ...b.lesson_keys]);
      if (ab.lesson_keys.length !== todas.size || ![...todas].every(k => ab.lesson_keys.includes(k)) || ab.review_done !== (a.review_done || b.review_done) || ab.goal !== Math.max(a.goal, b.goal)) semPerda = false;
      if (!igual(ab, ba) || !igual(M.juntarLinha(M.juntarLinha(a, b), c), M.juntarLinha(a, M.juntarLinha(b, c)))) ordem = false;
      if (!igual(M.juntarLinha(ab, b), ab) || !igual(M.juntarLinha(ab, ab), ab)) repete = false;
    }
    caso('U1 união nunca perde (500 casos)', semPerda);
    caso('U2 ordem não importa (500 casos)', ordem);
    caso('U3 repetir dá o mesmo (500 casos)', repete);
  }

  console.log(falhas.map(f => 'FALHA ' + f).join('\n'));
  console.log(`RESULTADO metas-calculo passou=${ok} falhou=${falhou} (de ${ok + falhou})`);
  process.exit(falhou ? 1 : 0);
})();
