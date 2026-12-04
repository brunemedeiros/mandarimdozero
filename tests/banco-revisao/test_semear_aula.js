// O cartão da professora nasce com o progresso da AULA (migration 168; Etapa 4 de docs/i18n/pt-sem-trilha-plano.md).
// Funções puras + a chamada com o banco simulado + a convivência com o "Trazer meu progresso".
// Rodar: node tests/banco-revisao/test_semear_aula.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..');
let passed = 0, failed = 0;
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x) : ''); } };
const saves = [];
const ctx = vm.createContext({ console, Math, Date, JSON, Number, localStorage: { getItem: () => null, setItem: () => {} }, document: { addEventListener(){} },
  STATE: { cards: [] }, CURRENT_USER: { id: 'u1' }, APP_KEY: 'portugues', progressLoadedOk: true, saveState: async () => { saves.push(1); },
  TextDecoder, TextEncoder, atob: s => Buffer.from(s, 'base64').toString('binary'), Uint8Array });
for (const f of ['shared/review-bank-model.js', 'shared/review-bank-student.js', 'shared/progresso-trazer.js'])
  vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
const R = (src, vars) => { Object.entries(vars || {}).forEach(([k, v]) => { ctx['__' + k] = v; }); return vm.runInContext(src, ctx); };
const DAY = 86400000, NOW = Date.parse('2026-12-03T12:00:00Z');
const card = (id, rowId, extra) => Object.assign({ id, rowId, origin: 'teacher', flashcardStatus: 'active', state: 'new', reps: 0, lapses: 0, due: 0, lastReview: null }, extra || {});

// 1) conversão e regras (função pura)
const fsrsItem = { fsrs: { state: 'review', stability: 20, difficulty: 4.5, lastReview: NOW - 5 * DAY, due: NOW + 15 * DAY, reps: 4, lapses: 0, fsrsReps: 4, fsrsLapses: 0, interval: 20 } };
let c = card('t1', 1);
check('item com FSRS da aula: o cartão novo recebe o estado', R('bankSeedCardFromItem(__c, __i, __n)', { c, i: fsrsItem, n: NOW }) === true && c.state === 'review' && c.stability === 20 && c.due === NOW + 15 * DAY && c.reps === 4, c);
check('marca bankSeed (de onde veio e quando)', c.bankSeed && c.bankSeed.from === 'aula' && c.bankSeed.lastReview === NOW - 5 * DAY && c.bankSeed.reps === 4, c.bankSeed);
check('não aplica duas vezes', R('bankSeedCardFromItem(__c, __i, __n)', { c, i: fsrsItem, n: NOW }) === false);
c = card('t2', 2);
check('item da escada antiga (nível 3, última revisão): vira revisão com a estabilidade do degrau (nível 3 = 7 dias)', R('bankSeedCardFromItem(__c, __i, __n)', { c, i: { level: 3, last_review_date: '2026-11-20', last_result: 'acertou', due_date: '2026-11-27' }, n: NOW }) === true && c.state === 'review' && c.stability === 7 && c.reps === 3, c);
c = card('t3', 3);
check('item errado na última aula: reaprendendo, volta no dia seguinte', R('bankSeedCardFromItem(__c, __i, __n)', { c, i: { level: 0, last_review_date: '2026-12-01', last_result: 'errou' }, n: NOW }) === true && c.state === 'relearning' && c.due === Date.parse('2026-12-01T12:00:00') + DAY, c);
c = card('t4', 4);
check('item sem progresso (nunca revisado): o cartão continua novo', R('bankSeedCardFromItem(__c, __i, __n)', { c, i: { level: 0, due_date: '2026-11-07' }, n: NOW }) === false && c.state === 'new' && !c.bankSeed, c);
c = card('t5', 5, { state: 'review', reps: 2, lastReview: NOW - DAY, due: NOW + 2 * DAY, stability: 2 });
const before5 = JSON.stringify(c);
check('cartão JÁ estudado no site nunca muda (nada de FSRS apagado)', R('bankSeedCardFromItem(__c, __i, __n)', { c, i: fsrsItem, n: NOW }) === false && JSON.stringify(c) === before5);
c = card('t6', 6, { flashcardStatus: 'archived' });
check('cartão não ativo: nada muda', R('bankSeedCardFromItem(__c, __i, __n)', { c, i: fsrsItem, n: NOW }) === false && c.state === 'new');
c = card('t7', 7, { state: 'learning', reps: 0, lastReview: NOW - 600000 });
check('cartão em aprendizado hoje (sem reps, com lastReview) conta como estudado', R('bankSeedCardFromItem(__c, __i, __n)', { c, i: fsrsItem, n: NOW }) === false && c.state === 'learning');

// 2) chamada com o banco simulado: só cartões nunca estudados, um salvamento, reverso fica como está
(async () => {
  const cards = [card('t11', 11), card('t11-b', 11), card('t12', 12, { state: 'review', reps: 3, lastReview: NOW - DAY, due: NOW + DAY }), card('t13', 13)];
  ctx.STATE.cards = cards;
  ctx.supabaseClient = { rpc: async (fn, args) => {
    if (fn !== 'get_my_bank_card_class_state' || args.p_language_app_key !== 'portugues') return { error: { code: 'x' } };
    return { data: [{ teacher_flashcard_id: 11, ...fsrsItem }, { teacher_flashcard_id: 12, ...fsrsItem }, { teacher_flashcard_id: 13, level: 0 }, { teacher_flashcard_id: 99, ...fsrsItem }] };
  } };
  saves.length = 0;
  const n = await R('seedBankCardsFromClass()');
  check('banco simulado: só o cartão novo com item estudado muda (1), salva uma vez', n === 1 && saves.length === 1 && cards[0].state === 'review' && cards[2].reps === 3 && cards[3].state === 'new', { n, saves: saves.length });
  check('a metade reversa (-b) não muda', cards[1].state === 'new' && !cards[1].bankSeed);
  ctx.supabaseClient = { rpc: async () => ({ error: { code: 'PGRST202' } }) };
  saves.length = 0;
  check('banco sem a 168: nada muda e nada é salvo', (await R('seedBankCardsFromClass()')) === 0 && saves.length === 0);
  // P-084 (revisão diária, 2026-12-04): semear ANTES das notas pendentes; a nota da aula do mesmo dia (já dentro do item) só é confirmada.
  {
    const yday = NOW - DAY, tomorrow = NOW + DAY;
    const item = { teacher_flashcard_id: 31, fsrs: { state: 'review', stability: 60, difficulty: 4, lastReview: yday, due: NOW + 59 * DAY, reps: 7, lapses: 0, fsrsReps: 7, fsrsLapses: 0, interval: 60 } };
    const c31 = card('t31', 31), c32 = card('t32', 32);
    ctx.STATE.cards = [c31, c32];
    const acked = []; let graded = 0;
    ctx.applyMemoryGrade = (cd, g, when) => { graded++; cd.reps = (cd.reps || 0) + 1; cd.lastReview = when; cd.state = 'learning'; cd.stability = 1; };
    ctx.supabaseClient = { rpc: async (fn, args) => {
      if (fn === 'get_my_bank_card_class_state') return { data: [item, { teacher_flashcard_id: 32, fsrs: { ...item.fsrs } }] };
      if (fn === 'get_my_pending_bank_grades') return { data: [{ id: 1, teacher_flashcard_id: 31, grade: 2, created_at: new Date(yday + 3600000).toISOString() }, { id: 2, teacher_flashcard_id: 32, grade: 2, created_at: new Date(tomorrow).toISOString() }] };
      if (fn === 'ack_my_bank_reviews') { acked.push(...args.p_ids); return { data: null }; }
      return { error: { code: 'x' } };
    } };
    await R('seedBankCardsFromClass()'); await R('applyPendingBankReviews()');
    check('P-084: nota da aula do mesmo dia não apaga o intervalo longo do item (confirmada sem aplicar de novo)', c31.stability === 60 && c31.reps === 7 && c31.bankSeed && acked.includes(1), { st: c31.stability, reps: c31.reps, acked });
    check('P-084: nota da aula DEPOIS do estado do item é aplicada por cima', graded === 1 && c32.reps === 8 && acked.includes(2), { graded, reps: c32.reps });
  }
  { // P-085: a marca da aula sobrevive à memória por idioma (_lang) ao carregar
    const M = require(path.join(ROOT, 'shared/lang-card-memory.js'));
    const back = M.blockForLoad({ _lang: { portugues: { cards: [{ id: 't5', origin: 'teacher', reps: 4, lastReview: 1, bankSeed: { from: 'aula', lastReview: 1, reps: 4 } }] } },
      'portugues@en': { cards: [{ id: 't5', origin: 'teacher', reps: 4, lastReview: 1 }] } }, 'portugues', 'portugues@en');
    check('P-085: bankSeed volta da memória por idioma', M.PROGRESS_FIELDS.includes('bankSeed') && back.cards[0].bankSeed && back.cards[0].bankSeed.from === 'aula', back);
  }
  ctx.progressLoadedOk = false;
  check('progresso não carregado: não faz nada', (await R('seedBankCardsFromClass()')) === 0);
  ctx.progressLoadedOk = true;

  // 3) convivência com o "Trazer meu progresso" (shared/progresso-trazer.js): o mais recente vence
  const seeded = card('t21', 21); R('bankSeedCardFromItem(__c, __i, __n)', { c: seeded, i: { fsrs: { state: 'review', stability: 7, difficulty: 5, lastReview: Date.parse('2026-11-20T12:00:00'), due: Date.parse('2026-11-27T12:00:00'), reps: 2, lapses: 0 } }, n: NOW });
  const seededOld = card('t22', 22); R('bankSeedCardFromItem(__c, __i, __n)', { c: seededOld, i: { fsrs: { state: 'review', stability: 7, difficulty: 5, lastReview: Date.parse('2026-10-01T12:00:00'), due: Date.parse('2026-10-08T12:00:00'), reps: 2, lapses: 0 } }, n: NOW });
  const studied = card('t23', 23); R('bankSeedCardFromItem(__c, __i, __n)', { c: studied, i: fsrsItem, n: NOW }); studied.reps += 1; studied.lastReview = NOW; // estudou no site depois
  const bank = [{ teacher_flashcard_id: 21, import_key: 'a' }, { teacher_flashcard_id: 22, import_key: 'b' }, { teacher_flashcard_id: 23, import_key: 'c' }];
  // casa: a 1ª revista em 2026-11-10 (mais antiga que a aula), a 2ª em 2026-11-25 (mais nova), a 3ª já estudada no site
  const entries = [{ k: 'a', box: 3, due: '2026-11-17' }, { k: 'b', box: 3, due: '2026-12-02' }, { k: 'c', box: 4, due: '2026-12-10' }];
  const plan = R('bankProgressPlan(__e, __b, __c)', { e: entries, b: bank, c: [seeded, seededOld, studied] });
  const enteredIds = plan.enter.map(x => x.card.id);
  check('aula mais recente que casa: fica o da aula', !enteredIds.includes('t21'), enteredIds);
  check('casa mais recente que a aula: entra o de casa', enteredIds.includes('t22'), enteredIds);
  check('estudado no site depois da aula: nunca muda', !enteredIds.includes('t23') && plan.has === 2, plan);
  R('bankProgressSeed(__c, __e, __n)', { c: seededOld, e: entries[1], n: NOW });
  check('ao entrar o de casa, a marca da aula sai', seededOld.bankSeed === null && seededOld.state === 'review');

  console.log(`cartão nasce com o progresso da aula: ${passed}/${passed + failed} verificações${failed ? ' — ' + failed + ' FALHAS' : ' — OK'}`);
  process.exit(failed ? 1 : 0);
})();
