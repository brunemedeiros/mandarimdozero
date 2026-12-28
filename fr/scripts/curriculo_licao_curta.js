// Lição curta (regra 17 do docs/i18n/curriculo/15-regras-do-curriculo.md; decisões 338 a 360): conferência das `telas` de um rascunho
// de unidade (piloto-m1/<unidade>/<unidade>.json) e lista dos textos dos exercícios para o validador "só palavras vistas".
// Um lugar só para as regras das telas: os validar.js de cada unidade chamam estas funções (puras, sem ler arquivo).
'use strict';
const T = require('./curriculo_tamanho_textos.js');

// Ordem das telas de uma lição de diálogo (decisão 355): uma lição por diálogo.
const ETAPAS_DIALOGO = ['dialogo_cena', 'dialogo_ouvir', 'dialogo_ler', 'dialogo_vf', 'dialogo_montar', 'dialogo_lacuna', 'dialogo_ordenar',
  'dialogo_entendeu', 'dialogo_papel', 'dialogo_fim'];

const licoesComTelas = R => R.licoes.filter(l => l.id !== 'checkpoint');
// Embaralhar peças e falas (decisão 363, a dona): nunca mostrar as peças certas já na ordem da resposta. Determinístico (a mesma
// tela sempre com a mesma ordem, para teste e revisão): sorteio com semente tirada do próprio texto. Funções puras.
function sementeDe(texto){ let h = 7; for (const c of texto) h = (h * 31 + c.charCodeAt(0)) % 2147483647; return h || 1; }
function permutacao(n, semente){
  let x = semente; const idx = [...Array(n).keys()];
  for (let k = n - 1; k > 0; k--){ x = (x * 48271) % 2147483647; const j = x % (k + 1); [idx[k], idx[j]] = [idx[j], idx[k]]; }
  return idx;
}
// Índices de 0 a n-1 numa ordem diferente da original (n >= 2).
function embaralharIndices(n, chave){
  for (let t = 0; t < 20; t++){ const p = permutacao(n, sementeDe(chave + '#' + t)); if (p.some((v, k) => v !== k)) return p; }
  return [...Array(n).keys()].map(k => (k + 1) % n);
}
// Coluna da direita do "Relacione os pares" (decisão 369, a dona): nenhuma tradução na mesma linha da sua frase, para a aluna
// procurar em cima e embaixo, não só ao lado. Índices dos pares na ordem em que aparecem à direita; com 1 par não há como.
function ordemDaDireita(pares){
  const n = pares.length;
  if (n < 2) return [...Array(n).keys()];
  const chave = pares.map(p => p.join('=')).join('|');
  for (let t = 0; t < 50; t++){ const p = permutacao(n, sementeDe(chave + '#' + t)); if (p.every((v, k) => v !== k)) return p; }
  return [...Array(n).keys()].map(k => (k + 1) % n);
}
// Peças do "Monte a frase" embaralhadas: lidas da esquerda para a direita, as peças da resposta não formam a resposta.
function embaralharPecas(pecas, resposta){
  const naOrdem = lista => { const resto = [...lista]; const lidas = []; for (const p of resto) if (lidas.length < resposta.length && p === resposta[lidas.length]) lidas.push(p); return lidas.length === resposta.length; };
  for (let t = 0; t < 20; t++){
    const p = permutacao(pecas.length, sementeDe(pecas.join('|') + '#' + t)).map(k => pecas[k]);
    if (!naOrdem(p)) return p;
  }
  return [...pecas].reverse();
}

// Painel de erro do "Monte a frase" (decisão 366, a dona): na frase certa, destacar as peças que faltaram ou ficaram fora do lugar
// (ex.: o "?" esquecido), para a aluna não precisar reler procurando o erro. Peça marcada = fora da maior sequência em comum
// (LCS) entre a resposta certa e a montada. Função pura e sem referência externa: a maquete embute o próprio código dela.
function diferencasDaResposta(certa, montada){
  const n = certa.length, m = montada.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
    dp[i][j] = certa[i] === montada[j] ? 1 + dp[i + 1][j + 1] : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const marcada = new Array(n).fill(true);
  for (let i = 0, j = 0; i < n && j < m;){
    if (certa[i] === montada[j]){ marcada[i] = false; i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) i++; else j++;
  }
  return marcada;
}

const EXERCICIOS = new Set(['complete', 'vf', 'funcao', 'montar', 'ouvir_escolher', 'digitar', 'relacionar', 'classificar']);
// Lição de gramática (decisão 365): sem cartões, sem diálogo e sem Revisão da unidade; as explicações são notas sem gatilho de cartão,
// cada uma seguida de exercícios antes da próxima. "classificar" = frase em francês e opções em português (ex.: qual estrutura).
const ehGramatica = l => l.tipo === 'gramatica';

// Par informal / formal em duas telas (decisão 360): o registro vai junto da tradução, não numa etiqueta nem num quadro
// (decisão 361, a dona: tira o foco da palavra). A forma formal com vous pode trazer o sentido de "vocês" em `traducao_plural`.
// Ex.: "Qual é a sua nacionalidade? (formal) ou Qual é a nacionalidade de vocês?". Função pura; null se faltar a tradução no idioma.
const REGISTROS = ['informal', 'formal'];
const OU = { 'pt-BR': 'ou', en: 'or' };
function traducaoNaTela(t, idioma = 'pt-BR'){
  const tr = t.traducao && t.traducao[idioma];
  if (!tr) return null;
  const plural = t.traducao_plural && t.traducao_plural[idioma];
  return `${tr} (${t.registro})` + (plural ? ` ${OU[idioma]} ${plural}` : '');
}

// ---------------------------------------------------------------- o primeiro exercício cobra o item novo
// Revisão da unidade 1 com o Pierre (aprovada pela dona, 2026-12-28): não basta haver um exercício depois de cada cartão ou frase
// nova (decisão 362); o primeiro exercício que vem depois precisa cobrar aquele item. "Cobrar" = a forma do cartão (ou uma das
// formas do par, ou a frase) aparece na resposta, nas opções, no `fr`, na frase completa, nas peças ou na coluna em francês do
// "Relacione". Cartão de uma palavra vale com artigo ou sem e com as formas geradas (plural, feminino, verbo regular conjugado:
// formasGeradas, a mesma regra do validador de palavras vistas). Não contam como esse primeiro exercício: a nota e o V ou F logo
// depois dela (cobra a nota, não o cartão) nem a tela de uma frase que usa o cartão (é o cartão em uso; o exercício seguinte cobra
// os dois). Achado em que só o V ou F da nota vem antes do próximo item também é acusado.
// Exceção nomeada no dado, na tela do exercício: `cobra_de_outro_jeito: "motivo"` (ex.: cobra o significado em português).
const PV = require('./curriculo_palavras_vistas.js');
const ARTIGO = /^(le|la|les|l'|un|une)$/;
const tokensDoTexto = s => PV.tokenizar(s).flatMap(t => PV.partesDoToken(t.forma));
const formasDoItem = t => (t.tipo === 'cartao' ? t.cartao : t.frase).split(' / ');
// `forma` aparece no exercício `ex`? Reticências separam partes que vêm em ordem com algo no meio ("ne… pas", "moi, c'est…").
function exercicioCobraForma(forma, ex){
  const textos = [ex.resposta, ...(ex.opcoes || []), ex.fr, ex.frase_completa, ...(ex.pares || []).map(p => p[0])].filter(x => typeof x === 'string');
  const partes = forma.split(/…|\.\.\./).map(tokensDoTexto).filter(p => p.length);
  const plenas = partes.flat().filter(x => !ARTIGO.test(x));
  if (partes.length === 1 && plenas.length === 1){
    const formas = PV.formasGeradas(plenas[0]);
    return textos.concat(ex.pecas || []).some(x => tokensDoTexto(x).some(tok => formas.has(tok)));
  }
  const emOrdem = seq => {
    let i = 0;
    for (const p of partes){
      let achou = -1;
      for (let k = i; k + p.length <= seq.length; k++) if (p.every((x, m) => seq[k + m] === x)){ achou = k; break; }
      if (achou < 0) return false;
      i = achou + p.length;
    }
    return true;
  };
  const pecas = (ex.pecas || []).flatMap(tokensDoTexto);
  return textos.some(x => emOrdem(tokensDoTexto(x))) || (pecas.length > 0 && partes.flat().every(x => pecas.includes(x)));
}
// Frase "Na frase" do cartão (texto em francês), para reconhecer a tela da frase do próprio cartão.
function fraseDoCartao(R, fr){
  const c = (R.cartoes || []).find(x => x.fr === fr);
  const f = c && c.frase_do_cartao && (R.frases_na_frase || []).find(x => (x.chave === 'nova' ? x.id_rascunho : x.chave) === c.frase_do_cartao);
  return f ? f.fr : null;
}
const ehFraseDoProprioCartao = (R, item, t) => item.tipo === 'cartao' && t.tipo === 'frase' && t.frase === fraseDoCartao(R, item.cartao);
// Tela de frase que usa o cartão (ex.: "Bonjour, madame !" depois de monsieur / madame): mostra o cartão em uso, não o cobra.
const fraseUsaOCartao = (item, t) => item.tipo === 'cartao' && t.tipo === 'frase' && formasDoItem(item).some(f => exercicioCobraForma(f, { fr: t.frase }));
// Itens cujo primeiro exercício não os cobra: [{ unidade, licao, tela, item, exercicio }]. Função pura.
function primeiroExercicioSemOItem(R){
  const achados = [];
  for (const l of licoesComTelas(R).filter(l => l.tipo !== 'dialogos' && !ehGramatica(l))){
    const telas = l.telas || [];
    telas.forEach((t, k) => {
      if (t.tipo !== 'cartao' && t.tipo !== 'frase') return;
      let ex = null, vfDaNota = null;
      for (let j = k + 1; j < telas.length; j++){
        const x = telas[j];
        if (x.tipo === 'cartao' || x.tipo === 'fim') break; // inclui a outra forma do par, que tem a sua conferência
        if (x.tipo === 'frase'){ if (fraseUsaOCartao(t, x)) continue; break; }
        if (x.tipo === 'vf' && telas[j - 1].tipo === 'nota'){ vfDaNota = vfDaNota || x; continue; }
        if (EXERCICIOS.has(x.tipo)){ ex = x; break; }
      }
      const achado = exercicio => achados.push({ unidade: (R.unidade || {}).id || null, licao: l.id, tela: t.id, item: t.tipo === 'cartao' ? t.cartao : t.frase, exercicio });
      // Só o V ou F da nota antes do próximo item: nenhum exercício cobrou o cartão (sem exercício nenhum, a decisão 362 já acusa).
      if (!ex){ if (vfDaNota && !vfDaNota.cobra_de_outro_jeito) achado(`só o V ou F da nota, ${vfDaNota.id}`); return; }
      if (!ex.cobra_de_outro_jeito && !formasDoItem(t).some(f => exercicioCobraForma(f, ex))) achado(ex.id);
    });
  }
  return achados;
}
// PROVISÓRIO (nomeado): unidades aprovadas antes da regra, à espera da revisão de cada uma com o Pierre. Nelas a regra só avisa
// (avisosDasTelas); nas outras, e em toda unidade nova, falha. A lista das telas está em tests/curriculo/test_licao_curta.js
// (pendentes_revisao_pierre); ao revisar a unidade, corrigir as telas e tirar a unidade daqui.
const PRIMEIRO_EXERCICIO_PENDENTES = new Set(['A1-2', 'A1-9', 'A1-3', 'A1-4']);
const pendenteDeRevisao = R => PRIMEIRO_EXERCICIO_PENDENTES.has((R.unidade || {}).id);
const textoDoAchado = a => `tela ${a.tela}: o primeiro exercício depois de "${a.item}" (${a.exercicio}) não cobra esse item (ou marque cobra_de_outro_jeito com o motivo)`;
// Avisos que não falham: hoje, só a regra do primeiro exercício nas unidades pendentes de revisão.
function avisosDasTelas(R){ return pendenteDeRevisao(R) ? primeiroExercicioSemOItem(R).map(textoDoAchado) : []; }

// Devolve a lista de problemas (texto) das telas do rascunho R. Vazia = tudo certo.
function conferirTelas(R){
  const problemas = [];
  const confere = (ok, msg) => { if (!ok) problemas.push(msg); };
  const comTelas = licoesComTelas(R);

  // Cada diálogo na lição dele, com a tela que o mostra (decisões 320, 338 e 355).
  for (const l of comTelas){
    const seus = R.dialogos.filter(d => d.licao === l.id).map(d => d.titulo['pt-BR']);
    const nasTelas = R.dialogos.filter(d => (l.telas || []).some(t => t.tipo.startsWith('dialogo') && t.dialogo === d.titulo['pt-BR'])).map(d => d.titulo['pt-BR']);
    confere(l.inclui_dialogo === (seus.length > 0), `lição ${l.id}: inclui_dialogo não bate com os diálogos dela`);
    confere(JSON.stringify(nasTelas) === JSON.stringify(seus), `lição ${l.id}: as telas não trazem exatamente os diálogos dela`);
  }

  // Pergunta não leva rótulo "Pergunta": o "?" já diz (decisão 361, a dona). Continuam Resposta, Pedido, Fala e o "Pergunta e
  // resposta" do ça va (a mesma forma serve para as duas, e não tem "?").
  const soPergunta = x => ((x || {})['pt-BR'] || '') === 'Pergunta';
  for (const c of R.cartoes) confere(!soPergunta(c.papel_na_funcao), `cartão "${c.fr}": rótulo de pergunta (o "?" já diz)`);
  for (const l of comTelas) for (const t of l.telas || []) confere(!soPergunta(t.papel), `tela ${t.id}: rótulo de pergunta (o "?" já diz)`);

  // O título do painel já diz "Isso mesmo!" / "Quase lá!" / "Quase certo!" (painel de resposta único, docs/painel-resposta-unico.md):
  // o texto da professora no erro não repete o título.
  const titulos = /^\s*(Isso mesmo|Quase lá|Quase certo)!/;
  const comErro = [];
  (function anda(o){ if (Array.isArray(o)) o.forEach(anda); else if (o && typeof o === 'object'){ if (o.explicacao_erro) comErro.push(o); Object.values(o).forEach(anda); } })(R);
  for (const t of comErro) for (const [op, v] of Object.entries(t.explicacao_erro))
    confere(!titulos.test((v || {})['pt-BR'] || ''), `tela ${t.id || '?'}: o texto do erro "${op}" repete o título do painel`);

  // "Monte a frase" com peças de tu e de vous: a tradução diz qual registro (senão as duas montagens servem; a dona,
  // 2026-11-24, no "O que você faz da vida?" da unidade 7). Vale "(informal)", "(formal)", "senhor(a)" ou "vocês".
  const palavrasDe = t => (t.pecas || []).map(x => String(x).toLowerCase().replace(/[?!.,]/g, ''));
  const TU = /^(tu|toi|te|ta|ton|tes|t')$|^t'/, VOUS = /^(vous|votre|vos)$/;
  for (const l of comTelas) for (const t of l.telas || []){
    if (t.tipo !== 'montar') continue;
    const ps = palavrasDe(t);
    if (!(ps.some(x => TU.test(x)) && ps.some(x => VOUS.test(x)))) continue;
    const tr = ((t.traducao || {})['pt-BR'] || '') + ' ' + ((t.pedido || {})['pt-BR'] || '');
    confere(/\((in)?formal\)|senhor|senhora|vocês/i.test(tr), `tela ${t.id}: "Monte a frase" com tu e vous sem dizer o registro na tradução`);
  }

  // Nota com rótulos nos exemplos: todo exemplo ganha o seu (a dona, 2026-12-07: na recapitulação da unidade 8,
  // "infirmier, infirmière" ficou sem o "-ière" que as linhas de cima tinham).
  for (const l of comTelas) for (const t of l.telas || []){
    if (t.tipo !== 'nota' || !t.rotulos) continue;
    const n = R.notas.find(x => x.id === t.nota);
    const frs = ((n && n.exemplos) || []).map(e => e.fr);
    for (const k of Object.keys(t.rotulos)) confere(frs.includes(k), `tela ${t.id}: rótulo "${k}" não é de nenhum exemplo da nota`);
    // Exceção nomeada: rotulos_parciais traz o motivo (ex.: só o par formal / informal leva rótulo).
    if (!t.rotulos_parciais) for (const fr of frs) confere(t.rotulos[fr] != null, `tela ${t.id}: o exemplo "${fr}" ficou sem rótulo`);
  }

  // Voz da professora: "em francês", nunca "nós dizemos / usamos" (decisões 350 a 352; achado na conferência dos casos do revisor,
  // decisão 383). Varre todo texto em pt-BR do rascunho, menos o registro do que está publicado (chave "publicado").
  const NOS = /\b(dizemos|usamos|falamos|respondemos|perguntamos|escrevemos|cumprimentamos)\b/i;
  (function anda(o, onde){
    if (Array.isArray(o)) o.forEach(x => anda(x, onde));
    else if (o && typeof o === 'object'){
      for (const [k, v] of Object.entries(o)){
        if (k === 'publicado') continue;
        if (k === 'pt-BR' && typeof v === 'string'){
          const m = v.match(NOS);
          if (m) problemas.push(`${onde}: "nós" na fala da professora ("${m[0]}"): use "você" ou "em francês"`);
        }
        else anda(v, o.id || onde);
      }
    }
  })(R, 'rascunho');

  // Lições de cartões: cada cartão uma vez, na ordem; nota depois do gatilho; exercícios coerentes; "Complete" alternando (decisão 342).
  for (const l of comTelas.filter(l => l.tipo !== 'dialogos')){
    const telas = l.telas || [];
    confere(telas.length > 0, `lição ${l.id} sem telas`);
    if (!telas.length) continue;
    const ids = telas.map(t => t.id);
    // Cartão em par (informal / formal) pode vir em duas telas, uma por forma (decisão 360): forma 0 e depois forma 1.
    const telasCartao = telas.filter(t => t.tipo === 'cartao');
    const cartoesNasTelas = [...new Set(telasCartao.map(t => t.cartao))];
    confere(JSON.stringify(cartoesNasTelas) === JSON.stringify(R.cartoes.filter(c => c.licao === l.id).map(c => c.fr)), `lição ${l.id}: telas de cartão fora da ordem ou da lista do mapa`);
    for (const fr of cartoesNasTelas){
      const ts = telasCartao.filter(t => t.cartao === fr);
      const partida = ts.length === 2 && ts[0].forma === 0 && ts[1].forma === 1 && fr.split(' / ').length === 2 && ts.every(t => t.traducao && t.registro);
      confere((ts.length === 1 && ts[0].forma === undefined) || partida, `lição ${l.id}: cartão "${fr}" deve vir numa tela só ou em duas (forma 0 e forma 1, com tradução e registro)`);
    }
    confere(telas[0].tipo === 'abertura' && telas[telas.length - 1].tipo === 'fim', `lição ${l.id}: começa sem abertura ou termina sem a tela final`);
    confere(!telas.some(t => 'tamanho' in t), `lição ${l.id}: a abertura não mostra o tamanho da lição (decisão 370)`);
    // Depois de cada palavra ou frase nova, um exercício antes do próximo item novo, ainda que fácil; nota não conta (decisão 362).
    // A frase do próprio cartão logo depois dele não é outro item novo: é o cartão em uso (revisão do Pierre, unidade 1, 2026-12-28).
    let semExercicio = null;
    for (const t of telas){
      if (t.tipo === 'cartao' || t.tipo === 'frase'){
        if (semExercicio && ehFraseDoProprioCartao(R, semExercicio, t)) continue;
        confere(!semExercicio, `lição ${l.id}: "${semExercicio && (semExercicio.cartao || semExercicio.frase)}" seguido de outro item novo sem exercício entre eles`);
        semExercicio = t;
      } else if (EXERCICIOS.has(t.tipo)) semExercicio = null;
    }
    for (const t of telas){
      if (t.tipo === 'frase'){
        confere(R.frases_na_frase.some(f => f.fr === t.frase), `tela ${t.id}: frase fora do frases_na_frase`);
        if (t.forma !== undefined) confere([0, 1].includes(t.forma) && t.frase.split(' / ').length === 2 && t.traducao && t.registro, `tela ${t.id}: frase em par mostrada por forma sem forma 0/1, tradução ou registro`);
      }
      if (t.forma !== undefined && (t.tipo === 'cartao' || t.tipo === 'frase')){
        confere(REGISTROS.includes(t.registro), `tela ${t.id}: registro deve ser informal ou formal`);
        confere(!t.traducao_plural || t.forma === 1, `tela ${t.id}: o "vocês" (traducao_plural) só vai na forma formal`);
      }
      if (t.tipo === 'vf') confere(t.frase_do_painel && t.traducao_do_painel, `tela ${t.id}: V/F sem a frase e a tradução do painel`);
      if (t.tipo === 'relacionar'){
        const esq = t.pares.map(x => x[0]), dir = t.pares.map(x => x[1]);
        confere(t.pares.length >= 3 && new Set(esq).size === esq.length && new Set(dir).size === dir.length, `tela ${t.id}: "Relacione" com menos de 3 pares ou com item repetido`);
      }
      if (t.tipo === 'nota'){
        const n = R.notas.find(x => x.id === t.nota);
        confere(n && n.destino === 'nota' && n.momento.licao === l.id, `tela ${t.id}: nota inexistente, de outra lição ou marcada como painel`);
        const temGatilho = n && (n.momento.depois_do_cartao || n.momento.depois_da_frase);
        if (temGatilho){
          const alvo = telas.find(x => (x.tipo === 'cartao' && x.cartao === n.momento.depois_do_cartao) || (x.tipo === 'frase' && x.frase === n.momento.depois_da_frase));
          // Gatilho numa lição anterior também vale (decisão 369: a lição de 21 a 29 não tem cartão novo; o gatilho é o dix).
          const ordemDe = id => comTelas.findIndex(x => x.id === id);
          const cartaoAntes = R.cartoes.find(c => c.fr === n.momento.depois_do_cartao);
          const deLicaoAnterior = !alvo && cartaoAntes && ordemDe(cartaoAntes.licao) >= 0 && ordemDe(cartaoAntes.licao) < ordemDe(l.id);
          confere(deLicaoAnterior || (alvo && ids.indexOf(alvo.id) < ids.indexOf(t.id)), `tela ${t.id}: nota antes do gatilho (regra 4)`);
        } else confere(ehGramatica(l), `tela ${t.id}: nota sem gatilho fora de uma lição de gramática`);
      }
      if (t.tipo === 'classificar') confere(t.fr && t.traducao_do_painel && t.opcoes.length >= 2 && t.opcoes.includes(t.resposta), `tela ${t.id}: "classificar" sem frase, sem tradução do painel ou com resposta fora das opções`);
      if (t.tipo === 'fim' && ehGramatica(l)) confere((t.resumo || []).length > 0, `tela ${t.id}: fim da gramática sem o resumo do que foi visto`);
      if (['complete', 'funcao', 'ouvir_escolher'].includes(t.tipo)) confere(t.opcoes.includes(t.resposta), `tela ${t.id}: resposta fora das opções`);
      if (t.tipo === 'vf') confere(typeof t.resposta === 'boolean', `tela ${t.id}: V/F sem resposta verdadeiro/falso`);
      if (t.tipo === 'complete') confere(t.opcoes.length === 2 && t.antes + t.resposta + t.depois === t.frase_completa, `tela ${t.id}: "Complete" sem 2 opções ou com frase completa diferente das partes`);
      if (t.tipo === 'montar') confere(t.resposta.join(' ') === t.frase_completa && t.resposta.every(p => t.pecas.includes(p)) && t.pecas.length > t.resposta.length, `tela ${t.id}: peças, resposta e frase não batem (ou não sobra peça)`);
      if (t.tipo === 'digitar') confere(typeof t.audio === 'string' && typeof t.resposta === 'string' && t.resposta.length > 0, `tela ${t.id}: "digitar" sem áudio ou sem resposta`);
    }
    // Gramática: cada explicação seguida de exercício antes da próxima explicação ou do fim (decisão 365).
    if (ehGramatica(l)){
      confere(!telas.some(t => t.tipo === 'cartao' || t.tipo === 'frase'), `lição ${l.id}: gramática não tem cartão nem frase nova`);
      telas.forEach((t, k) => { if (t.tipo === 'nota') confere(EXERCICIOS.has((telas[k + 1] || {}).tipo), `lição ${l.id}: a explicação ${t.id} precisa de um exercício logo depois`); });
    }
    // A resposta certa não fica sempre na mesma posição (decisão 368: dava para acertar tudo marcando a primeira opção).
    const posicoes = telas.flatMap(t => ['complete', 'funcao', 'classificar'].includes(t.tipo) ? [t.opcoes.indexOf(t.resposta)]
      : t.tipo === 'dialogo_papel' ? t.turnos.filter(x => x.opcoes).map(x => x.certa) : []);
    if (posicoes.length >= 3) confere(new Set(posicoes).size > 1, `lição ${l.id}: a resposta certa está sempre na posição ${posicoes[0] + 1}`);
    const completes = telas.filter(t => t.tipo === 'complete').map(t => t.distrator === 'grafia' ? 'grafia' : 'palavra');
    if (completes.length >= 2) confere(new Set(completes).size === 2, `lição ${l.id}: os "Complete" não alternam grafia e outra palavra (decisão 342)`);
  }

  // Lições de diálogo (decisões 353 a 355).
  for (const l of comTelas.filter(l => l.tipo === 'dialogos')){
    const seus = R.dialogos.filter(d => d.licao === l.id);
    confere(seus.length === 1, `lição ${l.id}: precisa de exatamente um diálogo`);
    for (const d of seus){
      const nome = d.titulo['pt-BR'];
      confere(!l.telas.some(t => 'tamanho' in t), `lição ${l.id}: a cena não mostra o tamanho da lição (decisão 370)`);
      confere(JSON.stringify(l.telas.map(t => t.tipo)) === JSON.stringify(ETAPAS_DIALOGO) && l.telas.every(t => t.dialogo === nome),
        `lição ${l.id}: telas fora da ordem ${ETAPAS_DIALOGO.join(' > ')} (${l.telas.map(t => t.tipo).join(' > ')})`);
      const falaOk = i => Number.isInteger(i) && i >= 0 && i < d.falas.length;
      for (const t of l.telas){
        if (['dialogo_ouvir', 'dialogo_entendeu'].includes(t.tipo)) confere(Number.isInteger(t.resposta) && t.resposta >= 0 && t.resposta < t.opcoes.length, `tela ${t.id}: resposta fora das opções`);
        if (t.tipo === 'dialogo_vf') confere(falaOk(t.fala) && typeof t.resposta === 'boolean', `tela ${t.id}: V/F sem fala válida ou sem resposta verdadeiro/falso`);
        if (t.tipo === 'dialogo_montar') confere(JSON.stringify(Object.keys(t.distratores).map(Number)) === JSON.stringify(d.falas.map((_, i) => i))
          && d.falas.every((f, i) => t.distratores[i].texto !== f.fr && ['grafia', 'registro'].includes(t.distratores[i].tipo)), `tela ${t.id}: falta um distrator de grafia ou de registro por fala (ou distrator igual à fala)`);
        if (t.tipo === 'dialogo_lacuna') confere(falaOk(t.fala) && t.antes + t.resposta + t.depois === d.falas[t.fala].fr && t.opcoes.length === 2 && t.opcoes.includes(t.resposta),
          `tela ${t.id}: lacuna não reconstrói a fala, ou sem 2 opções com a certa`);
        if (t.tipo === 'dialogo_papel'){
          confere(['A', 'B'].includes(t.outro_falante) && t.turnos.some(x => x.outro) && t.turnos.some(x => x.opcoes), `tela ${t.id}: "sua vez" sem falas do outro ou sem escolhas`);
          for (const x of t.turnos.filter(x => x.opcoes)){
            const erradas = x.opcoes.filter((_, k) => k !== x.certa);
            confere(Number.isInteger(x.certa) && x.certa >= 0 && x.certa < x.opcoes.length && x.opcoes.length === 3, `tela ${t.id}: escolha sem 3 opções ou com resposta fora delas`);
            confere(JSON.stringify(Object.keys(x.dicas).sort()) === JSON.stringify(erradas.slice().sort()), `tela ${t.id}: cada opção errada precisa de uma dica (e só elas)`);
          }
        }
        if (t.tipo === 'dialogo_fim') confere(t.frases.length > 0 && t.frases.every(falaOk), `tela ${t.id}: frase da tela final fora do diálogo`);
      }
    }
  }

  // Nota que ensina formas (ex.: uma conjugação) declara `formas` (decisão 374, a dona): cada forma tem uma frase de exemplo e cada
  // exemplo usa uma das formas da nota (nada de exemplo de outro verbo, como "Ils sont de Paris" na nota de avoir).
  const minusculo = x => String(x).toLowerCase().replace(/’/g, "'");
  for (const n of R.notas.filter(n => Array.isArray(n.formas))){
    const exemplos = (n.exemplos || []).map(e => minusculo(e.fr));
    for (const f of n.formas) confere(exemplos.some(e => e.includes(minusculo(f))), `nota "${n.id}": a forma "${f}" não tem frase de exemplo`);
    for (const e of n.exemplos || []) confere(n.formas.some(f => minusculo(e.fr).includes(minusculo(f))), `nota "${n.id}": o exemplo "${e.fr}" não usa nenhuma forma da nota`);
  }

  // Nota em tela própria ou como painel de exercício (decisão 339).
  const telaComId = id => comTelas.some(l => (l.telas || []).some(t => t.id === id && t.explicacao));
  for (const n of R.notas){
    if (n.destino === 'nota') confere(comTelas.some(l => (l.telas || []).some(t => t.tipo === 'nota' && t.nota === n.id)), `nota "${n.id}" sem tela`);
    else confere(n.destino === 'painel' && (n.paineis || []).length > 0 && n.paineis.every(telaComId), `nota "${n.id}": painel sem tela de exercício com explicação`);
  }

  // O primeiro exercício depois de um item novo cobra aquele item (revisão do Pierre, unidade 1); nas unidades pendentes, só aviso.
  if (!pendenteDeRevisao(R)) for (const a of primeiroExercicioSemOItem(R)) problemas.push(textoDoAchado(a));

  // Voz da professora calorosa, mas curta (decisão 352).
  for (const a of T.textosLongos(R)) problemas.push(`texto longo demais em ${a.onde} (${a.tipo}): ${a.tamanho} caracteres, limite ${a.limite}`);
  return problemas;
}

// Posição do fim de uma lição (decisões 253 e 320): os cartões das lições 1 a n e só as notas dessas lições. Na última lição é o fim
// da unidade. Devolve {mapa, posicao} sem mexer no mapa real.
function posicaoNoFimDaLicao(M, mapaReal, unidadeId, n){
  const un = M.indicePorId(mapaReal)[unidadeId].unidade;
  if (n >= Math.max(...un.licoes.map(l => l.licao))) return { mapa: mapaReal, posicao: 'fim' };
  const copia = JSON.parse(JSON.stringify(mapaReal));
  const uc = M.indicePorId(copia)[unidadeId].unidade;
  uc.notas = (uc.notas || []).filter(x => x.momento && x.momento.licao <= n);
  return { mapa: copia, posicao: un.cartoes.filter(c => c.licao <= n).length };
}

// Textos em francês das telas para o validador "só palavras vistas": [{grupo, obrigatorio, onde, fr, contexto, mapa}].
// - lições de cartões: na posição da tela (cartões das lições anteriores + os desta lição já mostrados), contexto exercicio_licao;
//   o distrator de grafia é errado de propósito e não entra; o V/F logo depois de uma nota mostra uma forma da nota (informativo).
// - lições de diálogo: as falas e os textos dos exercícios, no contexto dialogo (notas contam, decisão 253).
function textosDasTelas(R, M, mapa, unidadeId){
  const u = M.indicePorId(mapa)[unidadeId].unidade;
  const numLicao = Object.fromEntries((u.licoes || []).map(l => [l.id, l.licao]));
  const casos = [];
  const add = (grupo, obrigatorio, onde, fr, contexto, mapaDoCaso) => casos.push({ grupo, obrigatorio, onde, fr, contexto, mapa: mapaDoCaso });
  for (const l of licoesComTelas(R)){
    const n = numLicao[l.id];
    if (l.tipo === 'dialogos'){
      const p = posicaoNoFimDaLicao(M, mapa, unidadeId, n);
      const ctx = { tipo: 'dialogo', posicao: p.posicao };
      for (const d of R.dialogos.filter(d => d.licao === l.id)){
        const nome = d.titulo['pt-BR'];
        for (const f of d.falas) add(`Diálogo "${nome}" (lição ${n})`, true, f.chave === 'nova' ? `nova (${f.falante})` : f.chave, f.fr, ctx, p.mapa);
        for (const t of l.telas){
          const textos = t.tipo === 'dialogo_montar' ? Object.values(t.distratores).filter(x => x.tipo === 'registro').map(x => x.texto)
            : t.tipo === 'dialogo_papel' ? t.turnos.flatMap(x => x.outro ? [x.outro.fr] : x.opcoes) : [];
          for (const o of textos) add('Exercícios do diálogo', true, `${nome} ${t.id}`, o, ctx, p.mapa);
        }
      }
      continue;
    }
    // Gramática: não tem cartões; vale tudo o que veio antes da unidade (decisão 365).
    const base = ehGramatica(l) ? { mapa, posicao: 'fim' } : posicaoNoFimDaLicao(M, mapa, unidadeId, n - 1);
    let vistos = ehGramatica(l) ? 'fim' : u.cartoes.filter(c => c.licao < n).length;
    l.telas.forEach((t, i) => {
      if (t.tipo === 'cartao'){ if (!t.forma) vistos++; return; } // cartão em duas telas conta uma vez (decisão 360)
      const ctx = { tipo: 'exercicio_licao', posicao: vistos };
      const onde = `${l.id} ${t.id}`;
      const textos = [];
      if (t.tipo === 'complete'){ textos.push(t.frase_completa); if (t.distrator !== 'grafia') textos.push(...t.opcoes); }
      if (t.tipo === 'funcao') textos.push(...t.opcoes);
      if (t.tipo === 'montar') textos.push(t.frase_completa, ...t.pecas, ...(t.fr ? [t.fr] : []));
      if (t.tipo === 'classificar') textos.push(t.fr);
      if (t.tipo === 'relacionar') textos.push(...t.pares.map(x => x[0]));
      if (t.tipo === 'vf'){
        const depoisDeNota = !ehGramatica(l) && l.telas[i - 1] && l.telas[i - 1].tipo === 'nota';
        add(depoisDeNota ? 'Exercícios das telas: V/F de nota (informativo)' : 'Exercícios das telas', !depoisDeNota, onde, t.fr, ctx, base.mapa);
      }
      for (const x of textos) add('Exercícios das telas', true, onde, x, ctx, base.mapa);
    });
  }
  return casos;
}

module.exports = { ETAPAS_DIALOGO, PRIMEIRO_EXERCICIO_PENDENTES, avisosDasTelas, conferirTelas, primeiroExercicioSemOItem, exercicioCobraForma, diferencasDaResposta, embaralharIndices, embaralharPecas, ordemDaDireita, traducaoNaTela, posicaoNoFimDaLicao, textosDasTelas };
