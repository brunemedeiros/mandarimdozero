// "Trazer meu progresso" (artifact -> site): código, casamento e semente. Rodar: node tests/banco-revisao/test_trazer_progresso.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..');
let passed = 0, failed = 0;
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x) : ''); } };
const ctx = vm.createContext({ console, TextDecoder, TextEncoder, atob: s => Buffer.from(s, 'base64').toString('binary'), btoa: s => Buffer.from(s, 'binary').toString('base64'), Uint8Array, Math, Date, JSON, localStorage: { getItem: () => null, setItem: () => {} } });
vm.runInContext(fs.readFileSync(path.join(ROOT, 'shared/progresso-trazer.js'), 'utf8'), ctx, { filename: 'progresso-trazer.js' });
const R = (src, vars) => { Object.entries(vars || {}).forEach(([k, v]) => { ctx['__' + k] = v; }); return vm.runInContext(src, ctx); };
const J = v => JSON.parse(JSON.stringify(v));
const enc = obj => 'PBP1.' + Buffer.from(JSON.stringify(obj), 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const NOW = Date.parse('2026-12-02T12:00:00Z');

// carimbo: ignora acento, caixa e pontuação
check('hash ignora acento, caixa e pontuação', R('bankProgressHash("Estar na fossa!", "Être déprimé")') === R('bankProgressHash("estar na FOSSA", "etre deprime.")'));
check('hash diferencia textos diferentes', R('bankProgressHash("a", "b")') !== R('bankProgressHash("a", "c")'));

// decodificação
const good = enc({ v: 1, t: NOW, e: [['k1', 3, '2026-12-09', 4, 'abcd1234'], ['k2', 0, '2026-12-02', 1], ['k3', 9, '', 2]] });
const dec = J(R('bankProgressDecode(__c, __n)', { c: good, n: NOW }));
check('código válido: 3 itens, caixa limitada a 5, data inválida vira vazia', dec.ok && dec.entries.length === 3 && dec.entries[2].box === 5 && dec.entries[2].due === '' && dec.entries[0].h === 'abcd1234', dec);
check('código com espaços e quebras de linha ainda vale', J(R('bankProgressDecode(__c, __n)', { c: good.replace(/(.{20})/g, '$1\n  '), n: NOW })).ok === true);
check('lixo e prefixo errado = invalid', J(R('bankProgressDecode("oi")')).error === 'invalid' && J(R('bankProgressDecode("PBP1.@@@")')).error === 'invalid' && J(R('bankProgressDecode(__c)', { c: enc({ v: 2, e: [] }) })).error === 'invalid');
check('código com mais de 60 dias = expired', J(R('bankProgressDecode(__c, __n)', { c: enc({ v: 1, t: NOW - 61 * 86400000, e: [['k', 1, '', 1]] }), n: NOW })).error === 'expired');
check('código sem carimbo de data não expira', J(R('bankProgressDecode(__c, __n)', { c: enc({ v: 1, e: [['k', 1, '', 1]] }), n: NOW })).ok === true);

// casamento e classificação
const card = (id, rowId, extra) => Object.assign({ id, rowId, origin: 'teacher', state: 'new', reps: 0, lapses: 0, due: 0 }, extra || {});
const cards = [card('t1', 11), card('t1-b', 11), card('t2', 12), card('t3', 13, { state: 'review', reps: 2, lastReview: 5, due: 99 }), card('t4', 14), card('t5', 15)];
const bank = [
  { teacher_flashcard_id: 11, import_key: 'k1', question: 'estar na fossa', answer: 'avoir le cafard' },
  { teacher_flashcard_id: 12, import_key: 'xx', question: 'pechinchar', answer: 'marchander' },
  { teacher_flashcard_id: 13, import_key: 'k3', question: 'a', answer: 'b' },
  { teacher_flashcard_id: 14, import_key: 'k4', question: 'c', answer: 'd' },
];
const entries = [
  { k: 'k1', box: 3, due: '2026-12-09', seen: 4, h: '' },                                              // casa por chave
  { k: 'zz', box: 2, due: '2026-12-05', seen: 2, h: R('bankProgressHash("Pechinchar", "marchander")') }, // casa pelo texto
  { k: 'k3', box: 4, due: '2026-12-20', seen: 5, h: '' },                                              // já tem histórico
  { k: 'k4', box: 0, due: '2026-12-02', seen: 1, h: '' },                                              // errou por último
  { k: 'nada', box: 1, due: '', seen: 1, h: 'ffffffff' },                                              // não existe
];
const plan = R('bankProgressPlan(__e, __b, __c)', { e: entries, b: bank, c: cards });
check('plano: 2 entram (chave e texto), 1 com histórico, 1 aprendendo, 1 não encontrado', plan.enter.length === 2 && plan.has === 1 && plan.learning === 1 && plan.missing === 1 && plan.total === 5, { enter: plan.enter.length, has: plan.has, learning: plan.learning, missing: plan.missing });
check('plano usa o cartão principal (nunca o reverso "-b")', plan.enter.every(x => !String(x.card.id).endsWith('-b')) && plan.enter[0].card.id === 't1');
const plan2 = R('bankProgressPlan([{ k: "k1", box: 1, due: "", seen: 1, h: "" }, { k: "k1", box: 2, due: "", seen: 1, h: "" }], __b, __c)', { b: bank, c: cards });
check('o mesmo cartão duas vezes no código entra uma vez só', plan2.enter.length === 1 && plan2.missing === 1);

// semente
const c1 = cards[0];
R('bankProgressSeed(__c, __e, __n)', { c: c1, e: entries[0], n: NOW });
const noon = new Date(2026, 11, 9, 12, 0, 0).getTime();
check('semente: caixa 3 = intervalo de 7 dias, próxima data do artifact, estado review', c1.state === 'review' && c1.interval === 7 && c1.stability === 7 && c1.due === noon && c1.lastReview === noon - 7 * 86400000 && c1.reps === 3 && c1.lapses === 0, c1);
const c2 = card('x', 99);
R('bankProgressSeed(__c, __e, __n)', { c: c2, e: { k: 'a', box: 1, due: '', seen: 1, h: '' }, n: NOW });
check('semente sem data: vence em 1 dia a partir de agora', c2.due === NOW + 86400000 && c2.interval === 1);
// idempotência: depois de semeado o cartão já tem histórico e não entra de novo
plan.enter.forEach(x => R('bankProgressSeed(__c, __e, __n)', { c: x.card, e: x.entry, n: NOW }));
const again = R('bankProgressPlan(__e, __b, __c)', { e: entries, b: bank, c: cards });
check('colar de novo não duplica: os que entraram agora contam como "já têm histórico"', again.enter.length === 0 && again.has === 3, { enter: again.enter.length, has: again.has });
check('P-080: a semente grava fsrsMigrated', c1.fsrsMigrated === true && c2.fsrsMigrated === true);
const srcTrazer = require('fs').readFileSync(require('path').join(__dirname, '../../shared/progresso-trazer.js'), 'utf8');
check('P-075/P-137: lê o progresso antes de montar o plano e de gravar', (srcTrazer.match(/await bankProgressReload\(\)/g) || []).length === 2 && srcTrazer.indexOf('bankProgressReload()') < srcTrazer.indexOf('bankProgressPlan(dec.entries'));
check('P-074: só marca "trazido" depois de conferir a gravação no servidor', srcTrazer.indexOf('bankProgressVerifySaved(finalPlan)') < srcTrazer.indexOf('bankProgressMarkImported();\n    if (typeof renderReviewModeSelect'));
console.log(`trazer progresso: ${passed}/${passed + failed} verificações${failed ? ' — ' + failed + ' FALHAS' : ' — OK'}`);
process.exit(failed ? 1 : 0);
