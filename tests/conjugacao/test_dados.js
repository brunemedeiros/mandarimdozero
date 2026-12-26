// Guarda dos DADOS da Conjugação (fr/conjugation-data.js), criada em 2026-12-26 depois de "ai faundefined" (falloir),
// "ai plundefined" (pleuvoir), "pleut" na posição de je e battre sem "bat". A tela desativa a pessoa sem forma
// (conjActiveMask), então uma forma que FALTA por engano some sem ninguém ver: é este teste que acusa.
//  1. nenhuma forma com "undefined", "null", "NaN", espaço sobrando ou texto vazio;
//  2. forma vazia só onde o verbo não tem mesmo: impératif (je, il, ils) e a lista SEM_FORMA abaixo;
//  3. verbo da lista tem EXATAMENTE as pessoas que o francês tem, nem mais nem menos;
//  4. a terminação combina com a pessoa nos tempos regulares (pega forma na posição errada);
//  5. nenhum áudio gravado com texto quebrado.
// Verbo novo impessoal (neiger...): pôr as pessoas dele em SEM_FORMA. Rodar: node tests/conjugacao/test_dados.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const { V, A } = vm.runInNewContext(read('fr/conjugation-data.js') + '\n' + read('fr/audio-manifest.js') + '\n;({ V: CONJUGATION_VERBS, A: AUDIO_MANIFEST })', { window: {} });
let passed = 0, failed = 0;
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x).slice(0, 900) : ''); } };

const TENSES = ['presente', 'imparfait', 'passeCompose', 'plusQueParfait', 'futurSimple', 'condPresente', 'subjPresente', 'imperatif'];
const IMPERATIF = [1, 3, 4], TODAS = [0, 1, 2, 3, 4, 5];
const simples = p => Object.fromEntries(['presente', 'imparfait', 'futurSimple', 'condPresente', 'subjPresente'].map(t => [t, p]));
// Pessoas que existem (0 je, 1 tu, 2 il, 3 nous, 4 vous, 5 ils), só nos tempos que fogem da regra geral.
const SEM_FORMA = {
  falloir:  { ...simples([2]), passeCompose: [2], plusQueParfait: [2], imperatif: [] },
  pleuvoir: { ...simples([2, 5]), passeCompose: [2], plusQueParfait: [2], imperatif: [] }, // "ils pleuvent": sentido figurado (les critiques pleuvent)
  pouvoir:  { imperatif: [] },
};
const FINAIS = { imparfait: ['ais', 'ais', 'ait', 'ions', 'iez', 'aient'], condPresente: ['ais', 'ais', 'ait', 'ions', 'iez', 'aient'], futurSimple: ['ai', 'as', 'a', 'ons', 'ez', 'ont'] };

const quebradas = [], pessoas = [], finais = [], tempos = [];
for (const verb of Object.keys(V)){
  if (Object.keys(V[verb].f).sort().join() !== [...TENSES].sort().join()) tempos.push(verb);
  for (const t of TENSES){
    const forms = V[verb].f[t] || [];
    if (forms.length !== 6) tempos.push(`${verb} ${t}: ${forms.length} posições`);
    forms.forEach((x, i) => {
      if (x === null) return;
      if (typeof x !== 'string' || !x.trim() || x !== x.trim() || /undefined|null|NaN|\s{2}/.test(x)) quebradas.push(`${verb} ${t}[${i}]: ${x}`);
      else if (FINAIS[t] && !x.split('/').every(f => f.endsWith(FINAIS[t][i]))) finais.push(`${verb} ${t}[${i}]: ${x}`);
    });
    const tem = TODAS.filter(i => forms[i] !== null && forms[i] !== undefined);
    const devia = (SEM_FORMA[verb] || {})[t] || (t === 'imperatif' ? IMPERATIF : TODAS);
    if (tem.join() !== devia.join()) pessoas.push(`${verb} ${t}: tem [${tem}], devia ter [${devia}]`);
  }
}
check('todo verbo tem os 8 tempos com 6 posições', tempos.length === 0, tempos);
check('nenhuma forma com "undefined", vazia ou com espaço sobrando', quebradas.length === 0, quebradas);
check('pessoa sem forma só no impératif e nos verbos de SEM_FORMA', pessoas.length === 0, pessoas);
check('terminação combina com a pessoa (imparfait, futur, conditionnel)', finais.length === 0, finais);
check('SEM_FORMA só cita verbos que existem', Object.keys(SEM_FORMA).every(v => V[v]));
const f = (v, t, i) => V[v].f[t][i];
check('formas corrigidas em 2026-12-26', f('battre', 'presente', 2) === 'bat' && f('falloir', 'passeCompose', 2) === 'a fallu' && f('falloir', 'plusQueParfait', 2) === 'avait fallu'
  && f('pleuvoir', 'passeCompose', 2) === 'a plu' && f('pleuvoir', 'plusQueParfait', 2) === 'avait plu' && f('pleuvoir', 'presente', 2) === 'pleut' && f('pleuvoir', 'presente', 5) === 'pleuvent');
const audioRuim = Object.keys(A).filter(k => /undefined|\bnull\b|\bNaN\b/.test(k));
check('nenhum áudio gravado com texto quebrado', Object.keys(A).length > 100 && audioRuim.length === 0, audioRuim);
console.log(`Conjugação, dados (${Object.keys(V).length} verbos): ${passed} passaram, ${failed} falharam`);
process.exit(failed ? 1 : 0);
