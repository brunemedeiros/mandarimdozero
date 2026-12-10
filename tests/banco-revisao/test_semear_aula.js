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
    const acked = []; let graded = 0; const tracked = [];
    ctx.trackReviewAnswer = (mode, cd, g) => tracked.push([mode, cd.id, g]);
    ctx.applyMemoryGrade = (cd, g, when) => { graded++; cd.reps = (cd.reps || 0) + 1; cd.lastReview = when; cd.state = 'learning'; cd.stability = 1; };
    ctx.supabaseClient = { rpc: async (fn, args) => {
      if (fn === 'get_my_bank_card_class_state') return { data: [item, { teacher_flashcard_id: 32, fsrs: { ...item.fsrs } }] };
      // a nota 1 é a que gerou o estado do item (gravada junto, 20 s de diferença entre os relógios); a 2 é de depois
      if (fn === 'get_my_pending_bank_grades') return { data: [{ id: 1, teacher_flashcard_id: 31, grade: 2, created_at: new Date(yday + 20000).toISOString() }, { id: 2, teacher_flashcard_id: 32, grade: 2, created_at: new Date(tomorrow).toISOString() }] };
      if (fn === 'ack_my_bank_reviews') { acked.push(...args.p_ids); return { data: null }; }
      return { error: { code: 'x' } };
    } };
    await R('seedBankCardsFromClass()'); await R('applyPendingBankReviews()');
    check('P-084: nota da aula do mesmo dia não apaga o intervalo longo do item (confirmada sem aplicar de novo)', c31.stability === 60 && c31.reps === 7 && c31.bankSeed && acked.includes(1), { st: c31.stability, reps: c31.reps, acked });
    check('P-084: nota da aula DEPOIS do estado do item é aplicada por cima', graded === 1 && c32.reps === 8 && acked.includes(2), { graded, reps: c32.reps });
  }
  { // P-090 (revisão diária, 2026-12-10): nota do MESMO dia, mas depois da cópia (ou depois da última revisão do item), é aplicada
    const seedAt = NOW, itemLast = NOW - 3600000;
    const fs = { state: 'review', stability: 60, difficulty: 4, lastReview: itemLast, due: NOW + 59 * DAY, reps: 7, lapses: 0, fsrsReps: 7, fsrsLapses: 0, interval: 60 };
    const a = card('t41', 41), b = card('t42', 42), l = card('t43', 43), d = card('t44', 44);
    ctx.STATE.cards = [a, b, l, d];
    const acked = []; let graded = 0; const tracked = [];
    ctx.trackReviewAnswer = (mode, cd, g) => tracked.push([mode, cd.id, g]);
    ctx.applyMemoryGrade = (cd, g, when) => { graded++; cd.reps = (cd.reps || 0) + 1; cd.lastReview = when; cd.state = 'learning'; cd.stability = 1; };
    ctx.supabaseClient = { rpc: async (fn, args) => {
      if (fn === 'get_my_bank_card_class_state') return { data: [
        { teacher_flashcard_id: 41, fsrs: { ...fs } }, { teacher_flashcard_id: 42, fsrs: { ...fs } },
        { teacher_flashcard_id: 43, level: 3, last_review_date: '2026-12-03', last_result: 'acertou' }, { teacher_flashcard_id: 44, fsrs: { ...fs } }] };
      if (fn === 'get_my_pending_bank_grades') return { data: [
        { id: 41, teacher_flashcard_id: 41, grade: 2, created_at: new Date(seedAt + 2 * 3600000).toISOString() },   // mesmo dia, 2 h depois da cópia
        { id: 42, teacher_flashcard_id: 42, grade: 0, created_at: new Date(itemLast + 30 * 60000).toISOString() },  // antes da cópia, mas depois da última revisão do item
        { id: 43, teacher_flashcard_id: 43, grade: 2, created_at: new Date(Date.parse('2026-12-03T09:00:00')).toISOString() }, // escada antiga: mesmo dia, antes da cópia
        { id: 44, teacher_flashcard_id: 44, grade: 2, created_at: new Date(itemLast - 45000).toISOString() }] };   // a própria nota do item (relógios diferentes)
      if (fn === 'ack_my_bank_reviews') { acked.push(...args.p_ids); return { data: null }; }
      return { error: { code: 'x' } };
    } };
    const realNow = Date.now; Date.now = () => seedAt;
    try { await R('seedBankCardsFromClass()'); } finally { Date.now = realNow; }
    await R('applyPendingBankReviews()');
    check('P-090: marca da cópia diz se veio do FSRS exato ou da escada antiga', a.bankSeed && a.bankSeed.ladder === false && l.bankSeed && l.bankSeed.ladder === true, [a.bankSeed, l.bankSeed]);
    check('P-090: nota do mesmo dia DEPOIS da cópia é aplicada (antes era perdida)', a.reps === 8 && a.stability === 1 && acked.includes(41), a);
    check('P-090: nota depois da última revisão do item é aplicada', b.reps === 8 && acked.includes(42), b);
    check('P-090: escada antiga, mesmo dia e antes da cópia: só confirmada', l.reps === 3 && acked.includes(43), l);
    check('P-090: a própria nota do item (relógios com 45 s de diferença): só confirmada', d.reps === 7 && d.stability === 60 && acked.includes(44), d);
    check('P-090: só as 2 notas novas mexem no cartão', graded === 2, graded);
    check('P-092: toda nota da aula conta uma vez no Analytics (aplicada ou só confirmada)', tracked.length === 4 && tracked.every(t => t[0] === 'class_mode'), tracked);
    // marca antiga (sem `ladder`): decide pelo meio-dia da escada
    const old = card('t45', 45); old.state = 'review'; old.reps = 3; old.lastReview = Date.parse('2026-12-03T12:00:00');
    old.bankSeed = { from: 'aula', at: seedAt, lastReview: old.lastReview, reps: 3 };
    check('P-090: marca antiga sem `ladder` (escada): mesmo dia confirma', R('bankSeedCoversEvent(__c, __e)', { c: old, e: new Date(Date.parse('2026-12-03T08:00:00')).toISOString() }) === true);
  }
  { // P-117, P-118 e P-119 (revisão diária, 2026-12-10)
    const t1 = NOW - 3600000;
    const fs = { state: 'review', stability: 60, difficulty: 4, lastReview: t1, due: NOW + 59 * DAY, reps: 7, lapses: 0, fsrsReps: 7, fsrsLapses: 0, interval: 60 };
    let pending = [], ackErr = false;
    const acked = []; let graded = 0; const tracked = [];
    ctx.trackReviewAnswer = (mode, cd, g) => tracked.push([mode, cd.id, g]);
    ctx.applyMemoryGrade = (cd, g, when) => { graded++; cd.reps = (cd.reps || 0) + 1; cd.lastReview = when; cd.state = 'learning'; cd.stability = 1; };
    let classState = [];
    ctx.supabaseClient = { rpc: async (fn, args) => {
      if (fn === 'get_my_bank_card_class_state') return { data: classState };
      if (fn === 'get_my_pending_bank_grades') return { data: pending.filter(e => !acked.includes(e.id)) };
      if (fn === 'ack_my_bank_reviews') { if (ackErr) return { error: { message: 'sem rede' } }; acked.push(...args.p_ids); return { data: null }; }
      return { error: { code: 'x' } };
    } };
    const ev = (id, cardId, ms, grade) => ({ id, teacher_flashcard_id: cardId, grade: grade == null ? 2 : grade, created_at: new Date(ms).toISOString() });
    const realNow = Date.now;
    const seed = async (cards, at) => { ctx.STATE.cards = cards; Date.now = () => at; try { await R('seedBankCardsFromClass()'); } finally { Date.now = realNow; } };

    // P-119: "Refazer" do Modo aula 30 s depois, as duas notas pendentes juntas: a 1ª (a do item) é confirmada, a 2ª é aplicada
    const r1 = card('t51', 51);
    classState = [{ teacher_flashcard_id: 51, fsrs: { ...fs } }];
    pending = [ev('a1', 51, t1 + 5000, 0), ev('a2', 51, t1 + 30000, 2)];
    await seed([r1], NOW); await R('applyPendingBankReviews()');
    check('P-119: Refazer 30 s depois, na mesma leitura: a 2ª nota é aplicada', graded === 1 && r1.reps === 8 && acked.includes('a1') && acked.includes('a2'), { graded, reps: r1.reps, acked });

    // P-119: a cópia acontece entre as duas notas; a 2ª só chega na leitura seguinte e não pode ser engolida
    graded = 0;
    const r2 = card('t52', 52);
    classState = [{ teacher_flashcard_id: 52, fsrs: { ...fs } }];
    pending = [ev('b1', 52, t1 + 5000, 0)];
    await seed([r2], NOW); await R('applyPendingBankReviews()');
    check('P-119: 1ª leitura só com a nota do item: confirmada e guardada como limite', graded === 0 && r2.reps === 7 && acked.includes('b1') && r2.bankSeed.coveredUpTo === t1 + 5000, r2.bankSeed);
    pending.push(ev('b2', 52, t1 + 30000, 2));
    await R('applyPendingBankReviews()');
    check('P-119: 2ª leitura com o Refazer 30 s depois: aplicado (antes ficava dentro da folga de 1 minuto e se perdia)', graded === 1 && r2.reps === 8 && acked.includes('b2'), { graded, reps: r2.reps });

    // relógio da professora adiantado: as duas notas antes da última revisão do item estão dentro
    graded = 0;
    const r3 = card('t53', 53);
    classState = [{ teacher_flashcard_id: 53, fsrs: { ...fs } }];
    pending = [ev('c1', 53, t1 - 40000, 0), ev('c2', 53, t1 - 20000, 2)];
    await seed([r3], NOW); await R('applyPendingBankReviews()');
    check('P-119: relógio da professora adiantado (as 2 notas antes da última revisão): só confirmadas', graded === 0 && r3.reps === 7 && acked.includes('c1') && acked.includes('c2'), { graded, acked });

    // P-118: FSRS com o relógio da aluna ATRASADO (cópia marcada 2 h antes da nota do item): a nota continua dentro
    const late = card('t54', 54, { state: 'review', reps: 7, lastReview: t1 });
    late.bankSeed = { from: 'aula', at: t1 - 2 * 3600000, lastReview: t1, reps: 7, ladder: false };
    check('P-118: no FSRS o horário da cópia não conta (relógio da aluna atrasado)', R('bankSeedCoversEvent(__c, __e)', { c: late, e: new Date(t1 + 10000).toISOString() }) === true);
    const lateL = card('t55', 55, { state: 'review', reps: 3, lastReview: Date.parse('2026-12-03T12:00:00') });
    lateL.bankSeed = { from: 'aula', at: Date.parse('2026-12-03T08:00:00'), lastReview: lateL.lastReview, reps: 3, ladder: true };
    check('P-118: na escada antiga o horário da cópia continua contando', R('bankSeedCoversEvent(__c, __e)', { c: lateL, e: new Date(Date.parse('2026-12-03T10:00:00')).toISOString() }) === false);

    // P-117: o ack falha; na leitura seguinte a mesma nota não é aplicada de novo nem contada de novo no Analytics
    graded = 0; tracked.length = 0;
    const k = card('t56', 56, { state: 'review', reps: 2, lastReview: NOW - 5 * DAY, due: NOW, stability: 5 });
    ctx.STATE.cards = [k];
    classState = [];
    pending = [ev('d1', 56, NOW - 1000, 2)];
    ackErr = true;
    saves.length = 0;
    await R('applyPendingBankReviews()');
    check('P-117: ack falhou: a nota foi aplicada uma vez, marcada no cartão e salva', graded === 1 && k.reps === 3 && (k.bankEvIds || []).includes('d1') && saves.length === 1, { graded, ids: k.bankEvIds });
    await R('applyPendingBankReviews()');
    check('P-117: leitura seguinte (ack ainda falhando): não aplica de novo nem conta de novo', graded === 1 && k.reps === 3 && tracked.length === 1, { graded, tracked });
    ackErr = false;
    await R('applyPendingBankReviews()');
    check('P-117: com a rede de volta, só confirma', graded === 1 && acked.includes('d1'), acked);

    // P-117: a marca viaja na memória por idioma; no empate as marcas se somam
    const M = require(path.join(ROOT, 'shared/lang-card-memory.js'));
    const back = M.blockForLoad({ _lang: { portugues: { cards: [{ id: 't8', origin: 'teacher', reps: 4, lastReview: 1, bankEvIds: ['x1'] }] } },
      'portugues@en': { cards: [{ id: 't8', origin: 'teacher', reps: 4, lastReview: 1, bankEvIds: ['x2'] }] } }, 'portugues', 'portugues@en');
    check('P-117: bankEvIds na memória por idioma e somados no empate', M.PROGRESS_FIELDS.includes('bankEvIds') && ['x1', 'x2'].every(x => (back.cards[0].bankEvIds || []).includes(x)), back.cards[0]);
  }
  { // P-085: a marca da aula sobrevive à memória por idioma (_lang) ao carregar
    const M = require(path.join(ROOT, 'shared/lang-card-memory.js'));
    const back = M.blockForLoad({ _lang: { portugues: { cards: [{ id: 't5', origin: 'teacher', reps: 4, lastReview: 1, bankSeed: { from: 'aula', lastReview: 1, reps: 4 } }] } },
      'portugues@en': { cards: [{ id: 't5', origin: 'teacher', reps: 4, lastReview: 1 }] } }, 'portugues', 'portugues@en');
    check('P-085: bankSeed volta da memória por idioma', M.PROGRESS_FIELDS.includes('bankSeed') && back.cards[0].bankSeed && back.cards[0].bankSeed.from === 'aula', back);
    // P-091 (revisão diária, 2026-12-10): _lang SEM a marca (gravado entre a 168 e o P-085) e o bloco COM ela: o empate não apaga a marca
    const seed = { from: 'aula', at: 5, lastReview: 1, reps: 4, ladder: false };
    const tie = M.blockForLoad({ _lang: { portugues: { cards: [{ id: 't6', origin: 'teacher', reps: 4, lastReview: 1, stability: 9 }] } },
      'portugues@en': { cards: [{ id: 't6', origin: 'teacher', reps: 4, lastReview: 1, stability: 9, bankSeed: seed }] } }, 'portugues', 'portugues@en');
    check('P-091: no empate, _lang sem a marca não apaga bankSeed do bloco (carregar)', JSON.stringify(tie.cards[0].bankSeed) === JSON.stringify(seed), tie.cards[0]);
    const sv = M.prepareSave({ _lang: { portugues: { cards: [{ id: 't6', origin: 'teacher', reps: 4, lastReview: 1, stability: 9 }] } } }, 'portugues', 'portugues@en',
      { cards: [{ id: 't6', origin: 'teacher', reps: 4, lastReview: 1, stability: 9, bankSeed: seed }] });
    const svLang = sv.lang && sv.lang.portugues && sv.lang.portugues.cards.find(e => e.id === 't6');
    check('P-091: ao salvar, a marca entra em _lang e fica no bloco', svLang && svLang.bankSeed && sv.payload.cards[0].bankSeed, { svLang, p: sv.payload.cards[0] });
    const more = M.blockForLoad({ _lang: { portugues: { cards: [{ id: 't7', origin: 'teacher', reps: 5, lastReview: 9, stability: 3 }] } },
      'portugues@en': { cards: [{ id: 't7', origin: 'teacher', reps: 4, lastReview: 1, stability: 9, bankSeed: seed }] } }, 'portugues', 'portugues@en');
    check('P-091: quem tem MAIS histórico (estudou no site) continua vencendo, sem a marca', more.cards[0].reps === 5 && !more.cards[0].bankSeed, more.cards[0]);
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
