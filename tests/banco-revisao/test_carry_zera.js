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

// P-148: corrigir a nota para Errei num cartão de OUTRA categoria (fila anterior) não o coloca no fim da fila atual
{
  const vm = require('vm'), src = fs.readFileSync(__dirname + '/../../shared/core/revisao-decks.js', 'utf8');
  const fn = /function regradeReviewEntry\(idx, newGrade\)\{[\s\S]*?\n\}\n/.exec(src)[0];
  const mk = () => {
    const cardIn = { id: 'in', cat: 'a' }, cardOut = { id: 'out', cat: 'b' }, filler = [1, 2, 3, 4].map(i => ({ id: 'f' + i, cat: 'a' }));
    const STATE = { reviewQueue: [cardIn, ...filler], reviewIndex: 0, reviewRequeued: {}, reviewHistory: [{ card: cardOut, snap: {}, grade: 3, xp: 1, requeued: false }, { card: cardIn, snap: {}, grade: 3, xp: 1, requeued: false }] };
    const ctx = vm.createContext({ STATE, reviewEntryLocked: () => false, applyMemoryGrade() {}, reviewXP: () => 0, addXP() {}, subtractReviewXP() {}, saveState() {}, renderTopbarStats() {}, showToast() {}, t: k => k, renderReviewView() {}, matchesReviewOriginFilter: c => c.cat === 'a', Object });
    vm.runInContext(fn, ctx); return { ctx, STATE, cardIn, cardOut };
  };
  let m = mk(); m.ctx.regradeReviewEntry(0, 0);
  const outOk = m.STATE.reviewQueue.length === 5 && !m.STATE.reviewRequeued.out && m.STATE.reviewHistory[0].requeued === false;
  m = mk(); m.ctx.regradeReviewEntry(1, 0);
  const inOk = m.STATE.reviewQueue.length === 6 && m.STATE.reviewQueue[5] === m.cardIn && m.STATE.reviewRequeued.in === true;
  console.log(outOk && inOk ? 'P-148 reposição por categoria: OK' : 'P-148 reposição por categoria: FALHOU ' + JSON.stringify({ outOk, inOk })); if (!(outOk && inOk)) process.exitCode = 1;
}

process.exit(bad || process.exitCode ? 1 : 0);
