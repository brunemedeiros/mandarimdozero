// Modo aula: a nota nunca se perde quando a gravação falha (decisão da autora, 2026-12-28; docs/banco-revisao-modo-aula-falha-plano.md).
// Antes do conserto, sem internet o cartão passava como salvo e a nota sumia (auditoria: 9/9 casos de perda).
// Supabase de mentira com "servidor": histórico por id (upsert ignoreDuplicates) e itens por id.
// Rodar: node tests/banco-revisao-modo-aula-falha/test_fila.js
const vm = require('vm'), fs = require('fs'), path = require('path');
const { check, summary } = require('../fase-g/harness');
const root = path.join(__dirname, '../..');
const tick = (ms) => new Promise(r => setTimeout(r, ms || 20));

function boot(opts){
  opts = opts || {};
  const net = opts.net || { down: false, failTable: null, failCode: null, loseResponse: false, colErr: false };
  const server = opts.server || { reviews: new Map(), items: new Map(), log: [] };
  const store = opts.store || {};
  const toasts = [], dom = { inserted: [], removed: 0 };
  const ctx = vm.createContext({ console: { error(){}, log: console.log, warn(){} }, Date, Math, JSON, Map, Set, Promise, Object, Array, String, Number, setTimeout, clearTimeout, setInterval: () => 0, crypto: require('crypto').webcrypto });
  ctx.window = ctx; ctx.CURRENT_USER = { id: opts.user || 'prof' };
  ctx.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  const rbClass = { querySelector: () => null, querySelectorAll: () => [], insertAdjacentHTML: (w, h) => dom.inserted.push(h), remove: () => { dom.removed++; } };
  ctx.document = { getElementById: (id) => (id === 'rb-class' && opts.open ? rbClass : null), querySelector: () => null, addEventListener(){}, removeEventListener(){}, body: { style: {} }, visibilityState: 'visible' };
  ctx.showToast = (m) => toasts.push(m);
  ctx.t = (k, p) => k + (p && p.n !== undefined ? ':' + p.n : ''); ctx.rbt = (k, p) => ctx.t('rb.' + k, p);
  ctx.rbH = (x) => String(x); ctx.rbErrMsg = (e) => e.message; ctx.rbcRender = () => {};
  const answer = (table, kind, row, err) => { server.log.push({ table, kind, id: row && row.id, full: !!(row && ('grade' in row || 'fsrs' in row)) }); return err ? { data: null, error: err } : { data: null, error: null }; };
  const failFor = (table) => {
    if (net.down) return { message: 'TypeError: Failed to fetch' };
    if (net.failTable === table) return { message: 'falhou', code: net.failCode || '' };
    return null;
  };
  ctx.supabaseClient = { from: (table) => ({
    upsert: async (row, o) => {
      if (net.colErr && 'grade' in row) return answer(table, 'upsert', row, { message: 'column "grade" does not exist', code: '42703' });
      const err = failFor(table);
      if (err && !net.loseResponse) return answer(table, 'upsert', row, err);
      if (o && o.ignoreDuplicates && server.reviews.has(row.id)) { /* nada */ } else server.reviews.set(row.id, row);
      return answer(table, 'upsert', row, net.loseResponse ? { message: 'TypeError: Failed to fetch' } : null);
    },
    update: (cols) => ({ eq: async (k, id) => {
      if (net.colErr && 'fsrs' in cols) return answer(table, 'update', { id }, { message: 'column "fsrs" does not exist', code: '42703' });
      const err = failFor(table); if (err) return answer(table, 'update', { id }, err);
      server.items.set(id, Object.assign({}, server.items.get(id), cols)); return answer(table, 'update', { id: cols.due_date }, null);
    } }),
  }) };
  ['shared/srs.js', 'shared/fsrs.js', 'shared/review-bank-model.js', 'shared/review-bank-class.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f }));
  vm.runInContext('rbcRender = function(){}; rbcGiroSai = function(){ return Promise.resolve(); };', ctx); // sem desenhar a tela
  const s = { id: 's1', name: 'Aluna Teste', language_app_key: 'frances', linked_student_id: 'S1' };
  const items = [{ id: 'i1', bank_student_id: 's1', status: 'aprovado', question: 'oi', answer: 'salut', level: 0 }, { id: 'i2', bank_student_id: 's1', status: 'aprovado', question: 'tchau', answer: 'au revoir', level: 0 }];
  ctx.RB = { itemsBy: { s1: items }, reviewsBy: {}, recapBy: {}, students: [s] };
  ctx.rbStudentById = (id) => id === 's1' ? s : null;
  vm.runInContext('Object.assign(RBC, { open: true, sid: "s1", mode: "ultima", slides: RB.itemsBy.s1.slice(), idx: 0, shown: true })', ctx);
  const run = (code) => vm.runInContext(code, ctx);
  return { ctx, net, server, store, toasts, items, dom, run };
}

(async () => {
  // 1) Com internet: grava as duas partes uma vez, nada fica na fila e o selo não aparece.
  let b = boot();
  await b.ctx.rbcRecord(2);
  check('com internet: histórico (com id do aparelho) e item gravados uma vez', b.server.reviews.size === 1 && b.server.items.get('i1').last_result === 'acertou' && b.server.log.length === 2, b.server.log);
  check('com internet: fila vazia e selo escondido', b.run('rbcPendCount()') === 0 && /hidden/.test(b.run('rbcPendHTML()')));

  // 2) Sem internet: a aula segue, a nota vale na tela e fica guardada no aparelho.
  b = boot({ net: { down: true } });
  await b.ctx.rbcRecord(2);
  check('sem internet: o cartão passa (a aula segue)', b.run('RBC.idx') === 1);
  check('sem internet: a nota fica na fila do aparelho (localStorage)', b.run('rbcPendCount()') === 1 && Object.keys(b.store).some(k => k.startsWith('rbc-notas-pendentes:prof')));
  check('sem internet: o item já mostra a data nova na tela', !!b.items[0].due_date && b.items[0].last_result === 'acertou');
  check('sem internet: o histórico da tela já tem a linha', (b.ctx.RB.reviewsBy.s1 || []).length === 1);
  check('sem internet: o selo mostra "1 nota esperando a internet"', b.run('rbcPendWaiting()') === 1 && /rb\.pendOne/.test(b.run('rbcPendHTML()')));
  check('sem internet: sem aviso de erro que some (o selo substitui)', b.toasts.length === 0, b.toasts);
  await b.ctx.rbcRecord(3);
  check('sem internet: duas notas, "2 notas esperando"', b.run('rbcPendWaiting()') === 2 && /rb\.pendMany:2/.test(b.run('rbcPendHTML()')) && /rb\.pendEndMany:2/.test(b.run('rbcPendEndHTML()')));

  // 3) A internet volta: reenvia tudo, na ordem, e a fila esvazia.
  b.net.down = false; b.server.log.length = 0;
  await b.run('rbcFlush()');
  check('internet de volta: as 2 notas chegam (2 linhas no histórico, 2 itens)', b.server.reviews.size === 2 && b.server.items.size === 2, b.server.log);
  check('internet de volta: fila vazia', b.run('rbcPendCount()') === 0);
  check('internet de volta: ordem mantida (nota 1 antes da nota 2)', b.server.log.map(l => l.table === 'review_bank_reviews' ? 'h' : 'i').join('') === 'hihi' && b.server.log[0].id !== b.server.log[2].id, b.server.log.map(l => l.table));

  // 4) O servidor gravou mas a resposta se perdeu: reenviar não repete a linha.
  b = boot({ net: { loseResponse: true } });
  await b.ctx.rbcRecord(2); await tick();
  b.net.loseResponse = false; await b.run('rbcFlush()');
  check('resposta perdida: o reenvio usa o mesmo id e o histórico fica com 1 linha só', b.server.reviews.size === 1 && b.server.log.filter(l => l.table === 'review_bank_reviews').length >= 2 && new Set(b.server.log.filter(l => l.table === 'review_bank_reviews').map(l => l.id)).size === 1, b.server.log);

  // 5) Histórico ok e item falha: só o item é reenviado.
  b = boot({ net: { failTable: 'review_bank_items' } });
  await b.ctx.rbcRecord(0, null);
  check('histórico ok e item falha: a nota continua na fila', b.run('rbcPendCount()') === 1 && b.server.reviews.size === 1);
  b.net.failTable = null; b.server.log.length = 0; await b.run('rbcFlush()');
  check('...ao reenviar, só o item vai (o histórico não repete)', b.server.log.length === 1 && b.server.log[0].table === 'review_bank_items' && b.server.reviews.size === 1 && b.server.items.get('i1').last_result === 'errou', b.server.log);

  // 6) Item ok e histórico falha: o histórico vai depois, o item não é regravado à toa... mas pode (valores absolutos).
  b = boot({ net: { failTable: 'review_bank_reviews' } });
  await b.ctx.rbcRecord(3);
  check('histórico falha: a nota fica na fila e o item ainda não foi enviado (ordem: histórico primeiro)', b.run('rbcPendCount()') === 1 && b.server.reviews.size === 0);
  b.net.failTable = null; await b.run('rbcFlush()');
  check('...ao reenviar, histórico e item chegam', b.server.reviews.size === 1 && b.server.items.get('i1').last_result === 'acertou' && b.run('rbcPendCount()') === 0);

  // 7) A fila sobrevive a fechar e reabrir o site (mesmo aparelho, mesma professora).
  b = boot({ net: { down: true } });
  await b.ctx.rbcRecord(1);
  const b2 = boot({ store: b.store, server: b.server });
  await b2.run('rbcFlush()');
  check('fechar e reabrir: a nota guardada é enviada ao abrir de novo', b2.server.reviews.size === 1 && b2.run('rbcPendCount()') === 0);
  const b3 = boot({ store: Object.assign({}, b.store), user: 'outra' });
  check('outra professora no mesmo aparelho não vê a fila da primeira', b3.run('rbcPendCount()') === 0);

  // 8) Fechar o Modo aula com nota na fila: pergunta antes; "Fechar mesmo assim" fecha e a nota continua guardada.
  b = boot({ net: { down: true }, open: true });
  await b.ctx.rbcRecord(2);
  b.run('rbcClose()');
  check('fechar com nota na fila: a janela aparece e o Modo aula continua aberto', b.run('RBC.open') === true && b.dom.inserted.some(h => /rbc-pend-dlg/.test(h) && /rb\.pendCloseTitleOne/.test(h) && /rb\.pendCloseRetry/.test(h) && /rb\.pendCloseAnyway/.test(h)), b.dom.inserted);
  b.run('rbcClose(true)');
  check('"Fechar mesmo assim": fecha e a nota continua na fila', b.run('RBC.open') === false && b.run('rbcPendCount()') === 1);
  b = boot({ open: true });
  b.run('rbcClose()');
  check('fechar sem nota na fila: fecha direto, sem janela', b.run('RBC.open') === false && !b.dom.inserted.length);

  // 9) Trocar de aluno com nota na fila: a nota fica e vai depois.
  b = boot({ net: { down: true } });
  await b.ctx.rbcRecord(2);
  b.run('RBC.sid = "outro"; RBC.slides = []');
  b.net.down = false; await b.run('rbcFlush()');
  check('trocar de aluno: a nota da aluna anterior é enviada mesmo assim', b.server.reviews.size === 1 && b.run('rbcPendCount()') === 0);

  // 10) Item apagado no meio (chave estrangeira): a nota sai da fila sem aviso e não trava as próximas.
  b = boot({ net: { failTable: 'review_bank_reviews', failCode: '23503' } });
  await b.ctx.rbcRecord(2); await tick(); await b.run('rbcFlush()');
  check('item apagado: a nota sai da fila, sem aviso', b.run('rbcPendCount()') === 0 && b.toasts.length === 0, b.toasts);

  // 11) Erro que repetir não resolve (permissão): 3 tentativas e desiste com aviso (não trava a fila para sempre).
  b = boot({ net: { failTable: 'review_bank_reviews', failCode: '42501' } });
  await b.ctx.rbcRecord(2); await b.run('rbcFlush()'); await b.run('rbcFlush()');
  check('permissão negada: desiste depois de 3 tentativas e avisa', b.run('rbcPendCount()') === 0 && b.toasts.some(t => /pendDropped/.test(t)), b.toasts);

  // 12) Banco sem a 112 (erro de coluna): grava no formato antigo, com o mesmo id.
  b = boot({ net: { colErr: true } });
  await b.ctx.rbcRecord(2);
  check('banco sem a 112: grava no formato antigo e a fila esvazia', b.server.reviews.size === 1 && b.run('rbcPendCount()') === 0 && !('grade' in [...b.server.reviews.values()][0]));

  // 13) Duas notas do mesmo item (Refazer os errados), a 1ª falha: a 2ª nunca passa na frente.
  b = boot({ net: { failTable: 'review_bank_items' } });
  await b.ctx.rbcRecord(0, null);
  b.run('RBC.idx = 0; RBC.done = false; RBC.slides = [RB.itemsBy.s1[0]]');
  await b.ctx.rbcRecord(3);
  check('mesmo item, 1ª falhou: a 2ª espera (o item no servidor não recebeu a 2ª antes da 1ª)', b.run('rbcPendCount()') === 2 && !b.server.items.get('i1'));
  b.net.failTable = null; await b.run('rbcFlush()');
  check('...ao voltar, o item termina com a ÚLTIMA nota (Fácil)', b.server.items.get('i1').last_result === 'acertou' && b.run('rbcPendCount()') === 0);

  summary('Modo aula: nota não se perde');
})();
