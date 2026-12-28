// Auditoria (2026-12-28): reproduz a perda da nota no Modo aula quando a gravação falha.
// Hoje (antes do conserto) estes "checks" descrevem o comportamento ATUAL; depois do conserto o teste passa a exigir o contrário.
// Rodar: node tests/banco-revisao-modo-aula-falha/test_reproduz_perda.js
const vm = require('vm'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../..');
function boot(fail){
  const writes = [], toasts = [];
  const ctx = vm.createContext({ console, Date, Math, JSON, Map, Set, Promise, Object, Array, String, Number, setTimeout });
  ctx.window = ctx; ctx.CURRENT_USER = { id: 'prof' };
  ctx.document = { getElementById: () => null, querySelector: () => null, addEventListener(){}, removeEventListener(){}, body: { style: {} } };
  ctx.showToast = (m) => toasts.push(m);
  ctx.rbt = (k) => k; ctx.rbErrMsg = (e) => e.message; ctx.rbcRender = () => {};
  const q = (table, kind) => {
    const res = () => { writes.push({ table, kind }); return fail(table) ? { data: null, error: { message: 'Failed to fetch' } } : { data: { id: 'r' + writes.length }, error: null }; };
    const o = { select: () => o, maybeSingle: async () => res(), eq: async () => res() };
    return o;
  };
  ctx.supabaseClient = { from: (t) => ({ insert: () => q(t, 'insert'), update: () => q(t, 'update') }) };
  ['shared/srs.js', 'shared/fsrs.js', 'shared/review-bank-model.js', 'shared/review-bank-class.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f }));
  const s = { id: 's1', name: 'Aluna Teste', language_app_key: 'frances', linked_student_id: null };
  const items = [{ id: 'i1', bank_student_id: 's1', status: 'aprovado', question: 'oi', answer: 'salut', level: 0 }, { id: 'i2', bank_student_id: 's1', status: 'aprovado', question: 'tchau', answer: 'au revoir', level: 0 }];
  ctx.RB = { itemsBy: { s1: items }, reviewsBy: {}, recapBy: {}, students: [s] };
  ctx.rbStudentById = (id) => id === 's1' ? s : null;
  vm.runInContext('Object.assign(RBC, { open: true, sid: "s1", mode: "ultima", slides: RB.itemsBy.s1.slice(), idx: 0, shown: true });', ctx);
  return { ctx, writes, toasts, items };
}
const out = [];
const log = (name, cond, extra) => { out.push(cond); console.log((cond ? 'CONFIRMADO ' : 'NÃO REPRODUZ ') + name + (extra ? '  ' + JSON.stringify(extra) : '')); };
(async () => {
  // 1) Sem internet: as duas gravações falham.
  let b = boot(() => true);
  await b.ctx.rbcRecord(2);
  const idx = vm.runInContext('RBC.idx', b.ctx), res = vm.runInContext('RBC.results', b.ctx);
  log('sem internet: avança para o próximo cartão mesmo com erro', idx === 1, { idx });
  log('sem internet: a tela conta como acerto (bolinha verde e placar)', res.i1 && res.i1.outcome === 'acertou');
  log('sem internet: item continua sem data nova (nota perdida)', !b.items[0].due_date && !b.items[0].last_result);
  log('sem internet: nada guardado no aparelho para reenviar', !/localStorage/.test(require('fs').readFileSync(path.join(root,'shared/review-bank-class.js'),'utf8')));
  log('sem internet: só um aviso que some', b.toasts.length === 1, b.toasts);

  // 2) Histórico grava, item não: as duas tabelas ficam diferentes.
  b = boot(t => t === 'review_bank_items');
  await b.ctx.rbcRecord(0, null);
  log('histórico ok e item falha: histórico tem a linha, item fica sem a nota', b.writes.some(w => w.table === 'review_bank_reviews') && !b.items[0].last_result, b.writes);
  log('...e a tela local também não guarda a linha no histórico (RB.reviewsBy vazio)', !(b.ctx.RB.reviewsBy.s1 || []).length);

  // 3) Item grava, histórico não.
  b = boot(t => t === 'review_bank_reviews');
  await b.ctx.rbcRecord(3);
  log('item ok e histórico falha: data nova no servidor, sem linha no histórico (Erros e Desempenho não veem)', b.writes.some(w => w.table === 'review_bank_items'), b.writes);
  log('...e a tela local não atualiza o item (fica com a data antiga até recarregar)', !b.items[0].due_date);

  console.log('\n' + out.filter(Boolean).length + '/' + out.length + ' comportamentos de perda confirmados');
})();
