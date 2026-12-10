// Sites de idioma do repositório, descobertos sozinhos: toda pasta da raiz com index.html E app.js (hoje fr e zh;
// o pt entra sem mexer aqui). appKey vem do registro de idiomas (languages/registry.js), pelo `path` da pasta.
// Usado pelos scripts de currículo (congelar_chaves, ids_publicados, gerar_mapa_cron) e pelos testes de paridade.
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');

function discoverSites(root){
  const r = root || ROOT;
  const { LanguageRegistry } = require(path.join(r, 'languages/registry.js'));
  return fs.readdirSync(r, { withFileTypes: true })
    .filter(d => d.isDirectory() && !d.name.startsWith('.') && d.name !== 'node_modules')
    .filter(d => fs.existsSync(path.join(r, d.name, 'index.html')) && fs.existsSync(path.join(r, d.name, 'app.js')))
    .map(d => {
      const lang = LanguageRegistry.all().find(l => l.path.replace(/\/$/, '') === d.name);
      if (!lang) throw new Error(`site ${d.name}/ sem idioma em languages/registry.json (path "${d.name}/")`);
      return { site: d.name, appKey: lang.appKey };
    })
    .sort((a, b) => (a.site < b.site ? -1 : a.site > b.site ? 1 : 0));
}

// Site SEM trilha (lista de aulas vazia em <site>/content.js): hoje o /pt, que nasce só com a Revisão e os cartões da professora
// (decisão da dona, 2026-11-29; docs/i18n/pt-sem-trilha-plano.md). As ferramentas do currículo (chaves congeladas, ids publicados,
// mapa do robô de avisos) só valem para site COM aulas; quando o /pt ganhar aulas, ele entra sozinho (2026-12-09).
function siteHasTrail(site, root){
  const r = root || ROOT;
  const f = path.join(r, site, 'content.js');
  if (!fs.existsSync(f)) return false;
  const ctx = require('vm').createContext({});
  try { require('vm').runInContext(fs.readFileSync(f, 'utf8') + '\n;this.__n = (typeof UNITS !== "undefined" && UNITS) ? UNITS.length : 0;', ctx); }
  catch (e) { return true; } // conteúdo que só roda com a camada do curso: trata como site com aulas (como antes)
  return ctx.__n > 0;
}
function discoverTrailSites(root){ return discoverSites(root).filter(s => siteHasTrail(s.site, root)); }

module.exports = { discoverSites, discoverTrailSites, siteHasTrail, ROOT };
