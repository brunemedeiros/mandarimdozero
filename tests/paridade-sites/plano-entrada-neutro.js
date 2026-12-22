// Plano de estudo na entrada (decisões da autora em 2026-11-28 e 2026-12-04; docs/onboarding-plano-entrada.md; commit 3a001404,
// na main desde 2026-12-10): o estado da aluna ganhou o campo novo studyGoal.blocker ("o que mais te trava", null para quem
// pulou ou já tinha conta). Mudança DE PROPÓSITO: os testes "antes x depois" desta pasta tiram esse campo dos dois lados, para a
// comparação continuar provando que o resto do estado não mudou. Neutralizado em 2026-12-12 (as falhas apareceram na main 20b1ce0).
// Funciona no JSON cru e no JSON dentro de JSON.stringify (aspas com qualquer número de barras de escape).
// Meta do dia com lições + revisão em todo lugar (P-138, decisão da autora 2026-12-22): campo novo dailyReviewLog ('AAAA-MM-DD' -> 1),
// também tirado dos dois lados aqui (mesma função, para não mexer nos quatro testes de novo).
function semBlocker(v){
  return String(v).replace(/,(\\*)"blocker\1":(?:null|\1"[a-z]+\1")/g, '').replace(/,(\\*)"dailyReviewLog\1":\{[^{}]*\}/g, '');
}
module.exports = { semBlocker };
