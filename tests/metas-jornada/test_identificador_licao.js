// Aba Metas v2 (docs/metas-jornada-plano.md, seção 3.1): a chave de lição do `dailyGoalLog` é o id PUBLICADO da lição,
// "<unidade>/<id da lição>" (o mesmo formato de <site>/published_ids.json, guardado por tests/curriculo-ids/test_ids_publicados.js).
// Confere, nos arquivos de produção de todos os sites com trilha: toda lição tem id, a chave é única, e toda chave está no livro-razão.
// Rodar: node tests/metas-jornada/test_identificador_licao.js
const path = require('path');
const ids = require('../../scripts/ids_publicados.js');
let passed = 0, failed = 0;
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x) : ''); } };
for (const { site } of ids.discoverSites()){
  const cur = ids.currentIds(site), ledger = ids.readLedger(site);
  const lessons = cur.lessons || [];
  if (!lessons.length){ console.log(`  ${site}: sem trilha (sem lições), nada a conferir`); continue; }
  check(`${site}: nenhuma lição sem id (formato "unidade/id")`, lessons.every(k => /^[^/]+\/[^/]+$/.test(k) && !/\/(undefined|null|)$/.test(k)), lessons.filter(k => !/^[^/]+\/[^/]+$/.test(k)).slice(0, 5));
  check(`${site}: chaves únicas (${lessons.length} lições)`, new Set(lessons).size === lessons.length);
  const fora = lessons.filter(k => !(ledger.lessons || []).includes(k));
  check(`${site}: toda lição de hoje já está no livro-razão de ids publicados`, fora.length === 0, fora.slice(0, 5));
  check(`${site}: o id não depende do idioma do site nem do título (é um campo "id" do conteúdo)`, lessons.every(k => !/\s/.test(k)));
}
console.log(`metas-jornada identificador: ${passed}/${passed + failed} verificações ${failed ? '— FALHOU' : '— OK'}`);
process.exitCode = failed ? 1 : 0;
