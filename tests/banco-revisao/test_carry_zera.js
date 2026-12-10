// P-089: STATE.reviewSessionCarry (respostas de filas anteriores no resumo) zera em TODO início de sessão de revisão.
const fs = require('fs'), path = require('path');
let ok = 0, bad = 0;
const check = (n, c) => { if (c) ok++; else { bad++; console.log('FALHA:', n); } };
const read = f => fs.readFileSync(path.join(__dirname, '../../shared/core', f), 'utf8');
const rd = read('revisao-decks.js'), qi = read('quase-iguais-simples.js');
check('startReviewSession zera o carry', /function startReviewSession\([^)]*\)\{[\s\S]*?STATE\.reviewSessionCarry = 0;/.test(rd));
check('sessão de deck zera o carry', /STATE\.reviewSessionXpStart = STATE\.xp;\n\s*STATE\.reviewSessionCarry = 0;/.test(qi));
check('Palavras difíceis zera o carry', /nunca herda o início de uma sessão anterior abandonada\n\s*STATE\.reviewSessionCarry = 0;/.test(qi));
console.log(`carry zera: ${ok}/${ok + bad}${bad ? ' — ' + bad + ' FALHAS' : ' — OK'}`);

// P-070: trocar de categoria mantém histórico, refilas e não dispara lesson_start de novo
{
  const fs = require('fs'), src = fs.readFileSync(__dirname + '/../../shared/core/revisao-decks.js', 'utf8');
  const ok = /startReviewSession\(\{ keepState: true \}\)/.test(src) && /opts && opts\.keepState\)\) trackEvent\('lesson_start'/.test(src) && /if \(!\(opts && opts\.keepState\)\)\{\s*STATE\.reviewHistory = \[\]/.test(src);
  console.log(ok ? 'P-070 keepState: OK' : 'P-070 keepState: FALHOU'); if (!ok) process.exitCode = 1;
}

process.exit(bad || process.exitCode ? 1 : 0);
