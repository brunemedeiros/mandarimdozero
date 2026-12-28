// Conjugação (fr): confere os DADOS de todos os verbos (fr/conjugation-data.js).
// Nasceu em 2026-12-28: o teste da prática falhava de vez em quando porque o sorteio pegava um verbo com forma
// faltando ("il bat" de battre), no lugar errado (pleuvoir com "pleut" na casa do "je") ou quebrada
// ("ai faundefined", "ai plundefined"). A aluna veria o mesmo: campo sem resposta e "→" vazio na correção.
// Regra: toda pessoa que o tempo tem (o impératif só tem tu / nous / vous) precisa de uma forma, menos nos verbos
// que de propósito não têm todas as pessoas (lista DEFECTIVOS abaixo, com o motivo). Verbo novo assim entra na lista.
// Rodar: node tests/conjugacao/test_dados_verbos.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..');
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'fr/conjugation-data.js'), 'utf8') + ';this.V = CONJUGATION_VERBS;', ctx);
const V = ctx.V;

// Tempos oferecidos na prática (os mesmos de fr/conj-config.js) e as pessoas de cada um.
const TENSES = ['presente', 'passeCompose', 'imparfait', 'plusQueParfait', 'futurSimple', 'condPresente', 'subjPresente', 'imperatif'];
const PESSOAS = t => t === 'imperatif' ? [1, 3, 4] : [0, 1, 2, 3, 4, 5];
// Verbos que não têm todas as pessoas: quais posições existem (0 je ... 5 ils) e tempos que não existem.
const DEFECTIVOS = {
  falloir:  { pessoas: [2], semTempos: ['imperatif'], motivo: 'impessoal: só "il faut"' },
  pleuvoir: { pessoas: [2, 5], semTempos: ['imperatif'], motivo: 'impessoal: "il pleut"; "ils pleuvent" no sentido figurado' },
  pouvoir:  { semTempos: ['imperatif'], motivo: 'pouvoir não tem impératif' },
};

let passed = 0, failed = 0;
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x) : ''); } };

const problemas = [];
for (const [verbo, info] of Object.entries(V)){
  const def = DEFECTIVOS[verbo] || {};
  for (const t of TENSES){
    const f = (info.f || {})[t];
    if (!Array.isArray(f) || f.length !== 6){ problemas.push(`${verbo} ${t}: sem a lista de 6 posições`); continue; }
    const semTempo = (def.semTempos || []).includes(t);
    const esperadas = semTempo ? [] : PESSOAS(t).filter(i => !def.pessoas || def.pessoas.includes(i));
    f.forEach((forma, i) => {
      const tem = typeof forma === 'string' && forma.trim() !== '';
      if (tem && /undefined|null|NaN/.test(forma)) problemas.push(`${verbo} ${t}[${i}]: forma quebrada "${forma}"`);
      if (esperadas.includes(i) && !tem) problemas.push(`${verbo} ${t}[${i}]: falta a forma`);
      if (!esperadas.includes(i) && forma != null) problemas.push(`${verbo} ${t}[${i}]: forma numa pessoa que não existe ("${forma}")`);
    });
  }
}
check(`todo verbo (${Object.keys(V).length}) tem as formas de todas as pessoas de cada tempo, sem forma quebrada`, problemas.length === 0, problemas.slice(0, 20));
check('verbos da lista DEFECTIVOS existem nos dados', Object.keys(DEFECTIVOS).every(v => V[v]), Object.keys(DEFECTIVOS).filter(v => !V[v]));
// Formas conferidas uma a uma (as que estavam erradas em 2026-12-28).
const f = (v, t, i) => V[v].f[t][i];
check('battre: il bat', f('battre', 'presente', 2) === 'bat');
check('pleuvoir: il pleut / ils pleuvent / il a plu', f('pleuvoir', 'presente', 2) === 'pleut' && f('pleuvoir', 'presente', 5) === 'pleuvent' && f('pleuvoir', 'passeCompose', 2) === 'a plu');
check('falloir: il faut / il a fallu / il avait fallu', f('falloir', 'presente', 2) === 'faut' && f('falloir', 'passeCompose', 2) === 'a fallu' && f('falloir', 'plusQueParfait', 2) === 'avait fallu');

console.log(`\nDados da Conjugação: ${passed} ok, ${failed} falha(s)`);
process.exit(failed ? 1 : 0);
