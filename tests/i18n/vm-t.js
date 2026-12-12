// Injeta t()/tp()/fmtDate() (pt-BR, a partir do catálogo REAL) em contextos `vm`
// dos testes unitários que carregam arquivos de shared/ que já usam i18n.
const fs = require('fs'), path = require('path'), vm = require('vm');
function installT(ctx){
  const sb = { window: {} }; sb.window = sb;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', '..', 'shared', 'i18n', 'pt-BR.js'), 'utf8'), sb);
  // textos dos painéis (Professora e Admin) moram em pt-BR-painel.js desde 2026-12-12: o teste enxerga os dois
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', '..', 'shared', 'i18n', 'pt-BR-painel.js'), 'utf8'), sb);
  const cat = Object.assign({}, sb.I18N_CATALOG['pt-BR'], sb.I18N_CATALOG_PAINEL['pt-BR']);
  const interp = (s, p) => String(s).replace(/\{(\w+)\}/g, (m, k) => (p && p[k] !== undefined) ? String(p[k]) : m);
  ctx.t = (k, p) => (k in cat) ? interp(typeof cat[k] === 'object' ? cat[k].other : cat[k], p) : k;
  ctx.tp = (k, n, p) => {
    const v = cat[k]; if (v === undefined) return k;
    const s = typeof v === 'object' ? (n === 1 ? v.one : v.other) : v;
    return interp(s, Object.assign({ n }, p));
  };
  // registro de idiomas real (languages/registry.js), para peças que usam LanguageRegistry/AVAILABLE_LANGUAGES
  const R = require('../../languages/registry.js');
  if (!ctx.LanguageRegistry) ctx.LanguageRegistry = R.LanguageRegistry;
  if (!ctx.AVAILABLE_LANGUAGES) ctx.AVAILABLE_LANGUAGES = R.AVAILABLE_LANGUAGES;
  ctx.fmtDate = (d) => new Intl.DateTimeFormat('pt-BR').format(d instanceof Date ? d : new Date(d));
  return ctx;
}
module.exports = { installT };
