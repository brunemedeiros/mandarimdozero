// Guarda do plano do CSS comum (etapa 7, 2026-12-22; docs/css-comum/plano.md): depois que os trechos grandes de CSS
// iguais no fr e no zh foram para shared/, nenhum trecho IGUAL de 30 linhas ou mais pode voltar a existir nos dois
// index.html. Se falhar: levar o trecho para um arquivo em shared/ ligado no mesmo ponto (ver a etapa 6b-2 no plano),
// em vez de manter duas cópias. Trechos curtos (menos de 30 linhas) são aceitos (decisão da autora, etapa 7).
// Rodar: node tests/css-comum/test_sem_repeticao.js
const path = require('path');
const { calcular } = require(path.join(__dirname, '..', '..', 'scripts', 'css-comum-mapa.js'));
const LIMITE = 30;
const r = calcular(LIMITE);
let ok = 0, falhas = 0;
if (r.grandes.length === 0) ok++;
else {
  falhas++;
  console.log(`  FALHOU: ${r.grandes.length} trecho(s) de CSS igual(is) com ${LIMITE}+ linhas no fr e no zh:`);
  for (const t of r.grandes) console.log(`    fr linhas ${r.F[t.fi].ini}-${r.F[t.fi + t.n - 1].fim}, zh linhas ${r.Z[t.zj].ini}-${r.Z[t.zj + t.n - 1].fim} (${r.linhas(t)} linhas): ${r.titulos(t)}`);
}
const maior = r.trechos.reduce((m, t) => Math.max(m, r.linhas(t)), 0);
console.log(`CSS sem repetição grande (fr x zh, limite ${LIMITE} linhas): ${ok}/${ok + falhas} verificações${falhas ? '' : ' — OK'} (maior trecho igual hoje: ${maior} linhas)`);
process.exit(falhas ? 1 : 0);
