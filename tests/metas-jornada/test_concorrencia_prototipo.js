// Aba Metas v2 (docs/metas-jornada-plano.md, seções 4.2 e 12.2): CONCORRÊNCIA ENTRE APARELHOS, antes de implementar.
//
// O que este teste é: o saveState() REAL de shared/auth.js, carregado duas vezes (celular e computador, mesmo curso),
// salvando numa linha `progress` de MENTIRA na memória, com a ordem das leituras e gravações controlada por nós.
// O que ele NÃO é: prova de concorrência no Supabase de verdade (rede, latência, duas conexões reais).
//
// Dois modos, rodados lado a lado:
//   ATUAL     = o código de produção como está hoje (nenhum arquivo do site foi alterado).
//   PROTOTIPO = o mesmo código com um passo de união do `dailyGoalLog` INJETADO SÓ AQUI, na cópia em memória do
//               auth.js (substituição de texto dentro do teste). É o desenho proposto no plano, não código de produção.
//
// Rodar: node tests/metas-jornada/test_concorrencia_prototipo.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..');
const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const clone = o => JSON.parse(JSON.stringify(o));
const P = require('./prototipo-meta-diaria.js');

let passed = 0, failed = 0;
const results = [];
function record(id, modo, nome, esperado, obtido, ok){
  results.push({ id, modo, nome, esperado, obtido, ok });
  if (ok) passed++; else failed++;
}

global.LanguageRegistry = require(path.join(ROOT, 'languages/registry.js')).LanguageRegistry;
const HOJE = '2026-12-23', ONTEM = '2026-12-22';
const L_A = 'A1-2/presentes-de-mesa', L_B = 'A1-2/pedir-a-conta';

// --- auth.js do modo PROTOTIPO: a união entra logo depois de montar o objeto que vai para o servidor ---
const AUTH_SRC = read('shared/auth.js');
const ANCORA = 'const merged = Object.assign({}, existing && existing.data, { [blockKey]: blockPayload });';
if (AUTH_SRC.split(ANCORA).length !== 2) { console.log('ÂNCORA do auth.js não encontrada uma única vez: o teste precisa ser revisto'); process.exit(1); }
const AUTH_PROTO = AUTH_SRC.replace(ANCORA, ANCORA + `
    if (typeof __juntarMeta === 'function') merged[blockKey] = __juntarMeta(existing && existing.data && existing.data[blockKey], merged[blockKey]);`);

function fakeEl(){ return { addEventListener(){}, setAttribute(){}, removeAttribute(){}, getAttribute(){ return null; }, style: { removeProperty(){} }, classList: { add(){}, remove(){}, toggle(){} }, textContent: '' }; }

// Servidor de mentira com "portão": quando gate está ligado, cada leitura espera o teste liberar (para forçar as duas
// leituras antes das duas gravações, que é o pior caso).
function makeDb(row){
  const db = { row: clone(row), reads: 0, writes: 0, gate: null };
  return db;
}
function makeSession({ db, modo, nome }){
  const STATE = { xp: 0, totalReviews: 0, totalAudioPlays: 0, streak: 0, lastStudyDay: null, activityLog: {}, hadStreakComeback: false,
    dailyLessonsLog: {}, lastReviewReminderDay: null, periodXp: { weekStart: '2026-12-21', amount: 0 }, dailyGoalLog: {} };
  const supabaseClient = { from(table){
    const q = { select(){ return q; }, eq(){ return q; },
      async maybeSingle(){
        db.reads++;
        const snap = db.row ? { data: clone(db.row) } : null;     // a leitura "fotografa" o servidor neste instante
        if (db.gate) await db.gate(nome);
        return { data: snap, error: null };
      },
      async upsert(payload){ if (table === 'progress'){ db.writes++; db.row = clone(payload.data); } return { error: null }; } };
    return q; } };
  const sb = { console: { error(){}, log(){}, warn(){} }, supabaseClient, URLSearchParams, Promise, Object, JSON, Number, String, setTimeout, Date,
    location: { search: '' }, document: { getElementById: () => fakeEl(), addEventListener(){}, querySelectorAll: () => [] },
    APP_KEY: 'frances', STATE, ensurePeriodXp(){}, showToast(){}, t: k => k, getUiLang: () => 'pt-BR', setUiLang: async l => l,
    serializeState: () => clone(STATE),
    applySerializedState(d){
      ['xp', 'totalReviews', 'totalAudioPlays', 'streak', 'lastStudyDay', 'lastReviewReminderDay'].forEach(k => { if (d[k] !== undefined && d[k] !== null) STATE[k] = d[k]; });
      if (d.activityLog) Object.assign(STATE.activityLog, d.activityLog);
      if (d.dailyLessonsLog) Object.assign(STATE.dailyLessonsLog, d.dailyLessonsLog);
      // Carregamento: ATUAL troca pelo do servidor (é o que o Object.assign raso faria); PROTOTIPO junta.
      if (d.dailyGoalLog) STATE.dailyGoalLog = modo === 'PROTOTIPO' ? P.juntarRegistro(STATE.dailyGoalLog, d.dailyGoalLog, HOJE) : clone(d.dailyGoalLog);
    } };
  sb.window = sb; vm.createContext(sb);
  ['languages/registry.js', 'shared/course-storage.js', 'shared/account-progress.js', 'shared/language-pref.js'].forEach(f => vm.runInContext(read(f), sb));
  vm.runInContext(modo === 'PROTOTIPO' ? AUTH_PROTO : AUTH_SRC, sb, { filename: 'shared/auth.js' });
  if (modo === 'PROTOTIPO') sb.__juntarMeta = (servidor, local) => P.juntarBloco(servidor, local, HOJE);
  vm.runInContext("CURRENT_USER = { id: 'u1' };", sb);
  sb.S = STATE;
  return sb;
}
// Uma lição feita no aparelho (o que exercicios-licao.js faria: chave da lição, meta do dia, XP).
function fazLicao(s, chave, meta){ P.registrarLicao(s.S.dailyGoalLog, HOJE, chave, meta); s.S.xp += 10; }
function fazRevisao(s, meta){ P.registrarRevisao(s.S.dailyGoalLog, HOJE, meta); s.S.xp += 2; s.S.totalReviews += 1; }

const ticks = async () => { for (let i = 0; i < 20; i++) await new Promise(r => setImmediate(r)); };
// Pior caso: os dois leem antes de qualquer um gravar.
function portaoDuasLeituras(db){
  let waiting = [];
  db.gate = () => new Promise(res => { waiting.push(res); if (waiting.length === 2){ waiting.forEach(r => r()); waiting = []; db.gate = null; } });
}
const base = () => ({ frances: { xp: 100, totalReviews: 10, totalAudioPlays: 0, streak: 1, lastStudyDay: ONTEM, activityLog: { [ONTEM]: 3 }, dailyLessonsLog: { [ONTEM]: 2 },
  dailyGoalLog: { [ONTEM]: { k: ['A1-1/ola-e-tchau', 'A1-1/informal-agradecer'], r: 1, m: 2 } } }, _meta: {} });
const dia = (db, d) => (((db.row || {}).frances || {}).dailyGoalLog || {})[d];
const fmt = e => e ? `k=[${e.k.join(', ')}] r=${e.r} m=${e.m}` : '(dia ausente)';

async function cenario(modo){
  // T1 + T2 + T3 + T4: mesmo estado inicial, lição diferente em cada aparelho, salvamentos quase simultâneos.
  {
    const db = makeDb(base());
    const cel = makeSession({ db, modo, nome: 'cel' }), pc = makeSession({ db, modo, nome: 'pc' });
    await Promise.all([cel.loadState(), pc.loadState()]);
    const mesmoInicio = JSON.stringify(cel.S.dailyGoalLog) === JSON.stringify(pc.S.dailyGoalLog) && cel.S.xp === pc.S.xp;
    record('T1', modo, 'Dois aparelhos leem o mesmo estado inicial', 'os dois com o mesmo registro e o mesmo XP', mesmoInicio ? 'iguais' : 'diferentes', mesmoInicio);
    fazLicao(cel, L_A, 2); fazLicao(pc, L_B, 2);
    const t2 = dia({ row: { frances: cel.S } }, HOJE).k.join() === L_A && dia({ row: { frances: pc.S } }, HOJE).k.join() === L_B;
    record('T2', modo, 'Cada aparelho registra uma lição diferente', `celular k=[${L_A}], computador k=[${L_B}]`, t2 ? 'cada um com a sua' : 'errado', t2);
    portaoDuasLeituras(db);
    await Promise.all([cel.saveState(), pc.saveState()]);
    const leituras = db.reads, gravacoes = db.writes;
    record('T3', modo, 'Os dois salvam quase ao mesmo tempo (as duas leituras antes das duas gravações)', 'as 2 gravações acontecem', `leituras=${leituras} gravações=${gravacoes}`, gravacoes >= 2);
    const e = dia(db, HOJE);
    const ok4 = !!e && e.k.includes(L_A) && e.k.includes(L_B);
    record('T4', modo, 'O servidor termina com as duas lições (salvamento simultâneo, sem novo salvamento)', `k com ${L_A} e ${L_B}`, fmt(e), ok4);
    // T4b: o celular salva de novo depois (próxima lição ou revisão): o dado volta?
    fazRevisao(cel, 2); await cel.saveState();
    const e2 = dia(db, HOJE);
    const ok4b = !!e2 && e2.k.includes(L_A) && e2.k.includes(L_B);
    record('T4b', modo, 'Depois de mais um salvamento de qualquer aparelho, as duas lições estão no servidor', `k com ${L_A} e ${L_B}`, fmt(e2), ok4b);
  }
  // T4c: salvamentos próximos, mas um depois do outro (o caso comum: segundos de diferença).
  {
    const db = makeDb(base());
    const cel = makeSession({ db, modo, nome: 'cel' }), pc = makeSession({ db, modo, nome: 'pc' });
    await Promise.all([cel.loadState(), pc.loadState()]);
    fazLicao(cel, L_A, 2); fazLicao(pc, L_B, 2);
    await cel.saveState(); await pc.saveState();
    const e = dia(db, HOJE);
    record('T4c', modo, 'Salvamentos em sequência (segundos de diferença): servidor com as duas lições', `k com ${L_A} e ${L_B}`, fmt(e), !!e && e.k.includes(L_A) && e.k.includes(L_B));
  }
  // T5: a mesma lição nos dois aparelhos conta uma vez.
  {
    const db = makeDb(base());
    const cel = makeSession({ db, modo, nome: 'cel' }), pc = makeSession({ db, modo, nome: 'pc' });
    await Promise.all([cel.loadState(), pc.loadState()]);
    fazLicao(cel, L_A, 2); fazLicao(pc, L_A, 2);
    await cel.saveState(); await pc.saveState();
    const e = dia(db, HOJE);
    record('T5', modo, 'A mesma lição feita nos dois aparelhos conta uma vez', `k=[${L_A}] (1 lição)`, fmt(e), !!e && e.k.length === 1 && e.k[0] === L_A);
  }
  // T6: revisão num aparelho não some quando o outro salva.
  {
    const db = makeDb(base());
    const cel = makeSession({ db, modo, nome: 'cel' }), pc = makeSession({ db, modo, nome: 'pc' });
    await Promise.all([cel.loadState(), pc.loadState()]);
    fazRevisao(cel, 2); await cel.saveState();
    fazLicao(pc, L_B, 2); await pc.saveState();
    const e = dia(db, HOJE);
    record('T6', modo, 'Revisão do celular continua no servidor depois do salvamento do computador', 'r=1', `${fmt(e)}${e && !e.k.includes(L_B) ? ' (lição do computador ainda não chegou: ver T6b)' : ''}`, !!e && e.r === 1);
    // T6b: o computador foi recusado pelo guarda que já existe (totalReviews dele é menor) e recarregou; salva de novo.
    const recusado = db.writes === 1;
    await ticks(); await pc.saveState();
    const e2 = dia(db, HOJE);
    record('T6b', modo, 'Computador recusado pelo guarda de hoje, recarrega e salva de novo: revisão e lição no servidor', `r=1 e k=[${L_B}]`, `${recusado ? '1º salvamento do computador recusado; ' : ''}${fmt(e2)}`, !!e2 && e2.r === 1 && e2.k.includes(L_B));
  }
  // T7: meta histórica de ontem (m=2, gravada pelo celular) não é trocada pela meta do computador.
  //     O computador tem ontem com m=1 (meta antiga dele) e hoje a meta passou a 3.
  {
    const row = base();
    const db = makeDb(row);
    const cel = makeSession({ db, modo, nome: 'cel' }), pc = makeSession({ db, modo, nome: 'pc' });
    await cel.loadState();
    // computador abriu antes, com a versão velha de ontem
    pc.S.dailyGoalLog = { [ONTEM]: { k: ['A1-1/ola-e-tchau'], r: 0, m: 1 } }; pc.S.xp = 100; pc.S.totalReviews = 10;
    vm.runInContext('progressLoadedOk = true;', pc);
    fazLicao(pc, L_B, 3);                 // hoje, meta nova 3
    await pc.saveState();
    const ontem = dia(db, ONTEM), hoje = dia(db, HOJE);
    const ok = !!ontem && ontem.m === 2 && ontem.r === 1 && ontem.k.length === 2 && !!hoje && hoje.m === 3;
    record('T7', modo, 'Meta de ontem (m=2) não é trocada pela do outro aparelho (m=1); meta nova vale só para hoje', 'ontem k=2 lições r=1 m=2; hoje m=3', `ontem ${fmt(ontem)} | hoje ${fmt(hoje)}`, ok);
  }
  // T8: aparelho desatualizado não apaga registros mais novos.
  //     Celular faz 2 lições e 1 revisão hoje em 3 salvamentos; o computador ficou aberto desde ontem e faz 1 lição.
  {
    const db = makeDb(base());
    const pc = makeSession({ db, modo, nome: 'pc' }); await pc.loadState();          // carregado "ontem"
    const cel = makeSession({ db, modo, nome: 'cel' }); await cel.loadState();
    fazLicao(cel, L_A, 2); await cel.saveState();
    fazLicao(cel, 'A1-2/checkpoint', 2); await cel.saveState();
    fazRevisao(cel, 2); await cel.saveState();
    pc.S.xp = 200;                                                                    // fez mais coisas: passa no guarda do XP
    fazLicao(pc, L_B, 2); await pc.saveState();
    const e = dia(db, HOJE);
    const ok = !!e && [L_A, 'A1-2/checkpoint'].every(k => e.k.includes(k)) && e.r === 1 && !!dia(db, ONTEM);
    record('T8', modo, 'Computador desatualizado salva por último e não apaga o que o celular gravou', `k com as 2 lições do celular, r=1, ontem preservado`, `${fmt(e)}${e && !e.k.includes(L_B) ? ' (lição do computador ainda não chegou: ver T8b)' : ''}`, ok);
    await ticks(); await pc.saveState();
    const e2 = dia(db, HOJE);
    const ok2 = !!e2 && [L_A, 'A1-2/checkpoint', L_B].every(k => e2.k.includes(k)) && e2.r === 1 && !!dia(db, ONTEM);
    record('T8b', modo, 'Computador desatualizado: depois de recarregar e salvar de novo, as 3 lições e a revisão estão no servidor', `k com 3 lições, r=1, ontem preservado`, fmt(e2), ok2);
  }
}

(async () => {
  await cenario('ATUAL');
  await cenario('PROTOTIPO');
  // Unidade do protótipo: propriedades da união (aleatório com semente fixa)
  {
    let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    const keys = ['a', 'b', 'c', 'd', 'e'];
    const gen = () => { const r = {}; for (let i = 0; i < 4; i++){ const d = `2026-12-${String(15 + Math.floor(rnd() * 9)).padStart(2, '0')}`; r[d] = { k: keys.filter(() => rnd() > 0.6), r: rnd() > 0.5 ? 1 : 0, m: 1 + Math.floor(rnd() * 3) }; } return r; };
    let perde = 0, ordem = 0, idem = 0;
    for (let i = 0; i < 500; i++){
      const a = gen(), b = gen(), ab = P.juntarRegistro(a, b, HOJE), ba = P.juntarRegistro(b, a, HOJE);
      [a, b].forEach(x => Object.keys(x).forEach(d => { const u = ab[d]; if (!u || x[d].k.some(k => !u.k.includes(k)) || u.r < x[d].r || u.m < x[d].m) perde++; }));
      if (JSON.stringify(ab) !== JSON.stringify(ba)) ordem++;
      if (JSON.stringify(P.juntarRegistro(ab, ab, HOJE)) !== JSON.stringify(ab)) idem++;
    }
    record('U1', 'PROTOTIPO', 'União (500 casos): nunca perde lição, revisão nem meta', '0 perdas', `${perde} perdas`, perde === 0);
    record('U2', 'PROTOTIPO', 'União: a ordem não muda o resultado', '0 diferenças', `${ordem}`, ordem === 0);
    record('U3', 'PROTOTIPO', 'União: juntar duas vezes dá o mesmo', '0 diferenças', `${idem}`, idem === 0);
  }
  for (const r of results) console.log(`${r.ok ? 'OK    ' : 'FALHOU'} ${r.id.padEnd(4)} ${r.modo.padEnd(9)} ${r.nome}\n        esperado: ${r.esperado}\n        obtido:   ${r.obtido}`);
  // O modo ATUAL serve de "antes": as falhas dele são esperadas e mostram o problema que o plano resolve.
  const proto = results.filter(r => r.modo === 'PROTOTIPO');
  const protoFail = proto.filter(r => !r.ok).map(r => r.id);
  const atualFail = results.filter(r => r.modo === 'ATUAL' && !r.ok).map(r => r.id);
  console.log(`\nATUAL (código de hoje): ${results.filter(r => r.modo === 'ATUAL' && r.ok).length}/${results.filter(r => r.modo === 'ATUAL').length} ok; falham: ${atualFail.join(', ') || 'nenhum'}`);
  console.log(`PROTOTIPO: ${proto.length - protoFail.length}/${proto.length} ok; falham: ${protoFail.join(', ') || 'nenhum'}`);
  process.exitCode = 0;
})();
