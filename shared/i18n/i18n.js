// Núcleo de internacionalização da INTERFACE (i18n, Etapa 2 -- piloto).
//
// Script global (sem build, sem módulo), carregado antes de pt-BR.js e de
// qualquer script que use t(). Ver docs/i18n/auditoria-textos.md (seção 3) e
// docs/i18n/etapa2-notas.md.
//
// Idioma de INTERFACE é um eixo SEPARADO do idioma ESTUDADO: nunca derivar
// de APP_KEY, Field.lang, language_app_key nem currentLearningLanguage.
// Neste piloto o idioma vem de:
//   (1) query ?ui=en|es|pt-BR (salva em localStorage 'ui-language');
//   (2) localStorage 'ui-language';
//   (3) padrão 'pt-BR'.
// Fase 5: com conta, o idioma também fica em progress.data._meta.uiLanguage
// (shared/language-pref.js + shared/auth.js). Ordem final: conta >
// navegador (localStorage) > pt-BR. A conta é aplicada por auth.js, via
// setUiLang(), depois de o progresso carregar; este arquivo nunca toca em
// Supabase. Troca explícita no seletor chama persistUiLanguageToAccount()
// (auth.js) quando existe.
//
// Regras:
//   - t() nunca lança e nunca devolve vazio: en/es -> pt-BR -> a própria chave.
//   - pt-BR é a fonte da verdade e é IDÊNTICO ao texto que já está no HTML;
//     por isso applyDomI18n() não mexe no DOM enquanto o idioma for pt-BR
//     (o HTML continua com o português escrito, sem flash, funcionando mesmo
//     se este script falhar).
//   - en.js/es.js só são carregados sob demanda (injeção de <script>).
//   - Textos dos PAINÉIS (Professora e Admin) moram em pt-BR-painel.js/en-painel.js (window.I18N_CATALOG_PAINEL),
//     baixados só por quem é professora/admin: loadPanel() (window.ensurePanelI18n). Quem decide onde mora cada
//     chave é scripts/i18n-painel.js (Etapa 5 da abertura mais leve, 2026-12-12).

(function(){
  var UI_LANGS = ['pt-BR', 'en', 'es'];
  var DEFAULT_UI_LANG = 'pt-BR';
  var STORAGE_KEY = 'ui-language';

  window.I18N_CATALOG = window.I18N_CATALOG || {};
  window.I18N_CATALOG_PAINEL = window.I18N_CATALOG_PAINEL || {};
  var PANEL_LANGS = ['pt-BR', 'en']; // idiomas com arquivo <lang>-painel.js (es cai no pt-BR, como no resto)
  var PANEL_FLAG = 'i18n-painel';    // este aparelho já abriu um painel: baixa os textos do painel logo ao abrir

  function normalizeLang(v){
    if (!v) return null;
    var s = String(v).trim();
    for (var i = 0; i < UI_LANGS.length; i++){
      if (UI_LANGS[i].toLowerCase() === s.toLowerCase()) return UI_LANGS[i];
    }
    if (s.toLowerCase() === 'pt' || s.toLowerCase() === 'pt-br') return 'pt-BR';
    return null;
  }

  function storageGet(){ try { return window.localStorage.getItem(STORAGE_KEY); } catch (e) { return null; } }
  function storageSet(v){ try { window.localStorage.setItem(STORAGE_KEY, v); } catch (e) {} }

  function debugWarn(msg){
    try { if (window.I18N_DEBUG && window.console) console.warn('[i18n] ' + msg); } catch (e) {}
  }

  // Base de URL dos catálogos: mesma pasta deste arquivo.
  var BASE_URL = (function(){
    try {
      var cs = document.currentScript;
      if (cs && cs.src) return cs.src.replace(/[^\/]*$/, '');
    } catch (e) {}
    return '../shared/i18n/';
  })();

  // Idiomas de site que ESTA página aceita (decisão da dona, 2026-11-29: "site em inglês não tem NADA em português").
  // A página declara em <html data-site-langs="en"> (o /pt só tem site em inglês); sem o atributo, vale qualquer um.
  // Fora da lista, a página usa o 1º da lista e NÃO grava em localStorage['ui-language'] (é o mesmo endereço para todos os
  // sites: gravar mudaria o idioma do /fr de quem só passou pelo /pt).
  function pageSiteLangs(){
    try {
      var raw = document.documentElement.getAttribute('data-site-langs');
      if (!raw) return null;
      var out = [];
      raw.split(/[\s,]+/).forEach(function(x){ var n = normalizeLang(x); if (n && out.indexOf(n) < 0) out.push(n); });
      return out.length ? out : null;
    } catch (e) { return null; }
  }
  function clampToPage(lang){
    var allowed = pageSiteLangs();
    if (!allowed || allowed.indexOf(lang) >= 0) return lang;
    return allowed[0];
  }

  function detectInitialLang(){
    var allowed = pageSiteLangs();
    var fromQuery = null;
    try {
      var q = new URLSearchParams(window.location.search).get('ui');
      fromQuery = normalizeLang(q);
    } catch (e) {}
    if (fromQuery && clampToPage(fromQuery) === fromQuery){ storageSet(fromQuery); return fromQuery; }
    var stored = normalizeLang(storageGet());
    if (stored) return clampToPage(stored);
    return allowed ? allowed[0] : DEFAULT_UI_LANG;
  }

  var currentLang = detectInitialLang();

  function setHtmlLang(lang){
    try { document.documentElement.setAttribute('lang', lang); } catch (e) {}
  }

  function getUiLang(){ return currentLang; }

  function lookup(lang, key){
    var cat = window.I18N_CATALOG[lang];
    if (cat && Object.prototype.hasOwnProperty.call(cat, key)) return cat[key];
    var pcat = window.I18N_CATALOG_PAINEL[lang];
    if (pcat && Object.prototype.hasOwnProperty.call(pcat, key)) return pcat[key];
    return undefined;
  }

  // Resolve a chave no idioma ativo com fallback -> pt-BR -> undefined.
  function resolve(key){
    var v = lookup(currentLang, key);
    if (v !== undefined && v !== null && v !== '') return { value: v, lang: currentLang };
    if (currentLang !== DEFAULT_UI_LANG){
      debugWarn('chave sem tradução em ' + currentLang + ': ' + key);
      v = lookup(DEFAULT_UI_LANG, key);
      if (v !== undefined && v !== null && v !== '') return { value: v, lang: DEFAULT_UI_LANG };
    }
    debugWarn('chave inexistente: ' + key);
    return null;
  }

  // Nunca devolve vazio: chave vazia/nula vira um marcador visível.
  function keyFallback(key){
    var s = (key === undefined || key === null) ? '' : String(key);
    return s || '[i18n]';
  }

  function interpolate(str, params){
    if (!params) return str;
    return String(str).replace(/\{(\w+)\}/g, function(m, name){
      return Object.prototype.hasOwnProperty.call(params, name) && params[name] !== undefined && params[name] !== null
        ? String(params[name]) : m;
    });
  }

  function t(key, params){
    try {
      var r = resolve(key);
      if (!r) return keyFallback(key);
      var v = r.value;
      if (typeof v === 'object') v = (v.other !== undefined ? v.other : v.one);
      if (v === undefined || v === null || v === '') return keyFallback(key);
      var out = interpolate(String(v), params);
      return out === '' ? keyFallback(key) : out;
    } catch (e) {
      return keyFallback(key);
    }
  }

  function pluralCategory(lang, n){
    try { return new Intl.PluralRules(lang).select(Number(n)); }
    catch (e) { return Number(n) === 1 ? 'one' : 'other'; }
  }

  // Plural: valor no catálogo é { one: '...', other: '...' } (ou outras
  // categorias de Intl.PluralRules). {n} é interpolado automaticamente.
  function tp(key, n, params){
    try {
      var r = resolve(key);
      if (!r) return keyFallback(key);
      var v = r.value;
      var p = Object.assign({ n: fmtNumber(n) }, params || {});
      if (typeof v !== 'object') return interpolate(String(v), p) || keyFallback(key);
      var cat = pluralCategory(r.lang, n);
      var chosen = v[cat] !== undefined ? v[cat] : (v.other !== undefined ? v.other : v.one);
      if (chosen === undefined || chosen === null || chosen === '') return keyFallback(key);
      return interpolate(String(chosen), p);
    } catch (e) {
      return keyFallback(key);
    }
  }

  function fmtNumber(n, opts){
    try { return new Intl.NumberFormat(currentLang, opts).format(n); }
    catch (e) { return String(n); }
  }

  function fmtDate(d, opts){
    try { return new Intl.DateTimeFormat(currentLang, opts).format(d instanceof Date ? d : new Date(d)); }
    catch (e) { return String(d); }
  }

  // Substitui só o primeiro nó de texto não-vazio direto do elemento,
  // preservando espaços nas pontas e elementos filhos (ex.:
  // "Quanto isso atrapalhou? <span>(opcional)</span>").
  function setElementText(el, text){
    // Ícones (shared/emoji-icons.js): o emoji do texto vira <span class="emo">. Antes de trocar o texto, volta a ser
    // texto simples; senão o emoji velho fica ao lado do novo ("⚑ ⚑ Reportar"). O ícone é refeito logo depois.
    if (el.querySelector && el.querySelector(':scope > .emo')){
      var spans = el.querySelectorAll(':scope > .emo');
      for (var k = 0; k < spans.length; k++) spans[k].parentNode.replaceChild(document.createTextNode(spans[k].textContent), spans[k]);
      el.normalize();
    }
    var hasElementChild = false;
    for (var i = 0; i < el.childNodes.length; i++){
      if (el.childNodes[i].nodeType === 1){ hasElementChild = true; break; }
    }
    if (!hasElementChild){ el.textContent = text; return; }
    for (var j = 0; j < el.childNodes.length; j++){
      var node = el.childNodes[j];
      if (node.nodeType === 3 && node.nodeValue.trim() !== ''){
        var m = node.nodeValue.match(/^(\s*)[\s\S]*?(\s*)$/);
        node.nodeValue = (m ? m[1] : '') + text + (m ? m[2] : '');
        return;
      }
    }
    el.insertBefore(document.createTextNode(text + ' '), el.firstChild);
  }

  // Marcação mínima permitida em data-i18n-html: o texto é escapado e só
  // <strong>/<b>/<em> (sem atributos) voltam a ser tags. O catálogo é
  // código estático do próprio app, mas a lista curta evita que uma
  // tradução futura injete HTML arbitrário.
  var ALLOWED_INLINE_TAGS = /&lt;(\/?)(strong|b|em)&gt;/g;
  function safeInlineHtml(str){
    var esc = String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    return esc.replace(ALLOWED_INLINE_TAGS, '<$1$2>');
  }

  // data-i18n="chave", data-i18n-html="chave" (texto com <strong>/<b>/<em>)
  // e data-i18n-attr="placeholder:chave;aria-label:chave2".
  // Enquanto o idioma for pt-BR, só toca em elementos que já foram
  // traduzidos antes (para voltar ao português depois de um setUiLang).
  function applyDomI18n(root){
    try {
      root = root || document;
      var nodes = [];
      if (root.nodeType === 1 && (root.hasAttribute('data-i18n') || root.hasAttribute('data-i18n-attr') || root.hasAttribute('data-i18n-html'))) nodes.push(root);
      var found = root.querySelectorAll ? root.querySelectorAll('[data-i18n],[data-i18n-attr],[data-i18n-html]') : [];
      for (var i = 0; i < found.length; i++) nodes.push(found[i]);
      var isDefault = currentLang === DEFAULT_UI_LANG;
      nodes.forEach(function(el){
        if (isDefault && !el.hasAttribute('data-i18n-applied')) return;
        var key = el.getAttribute('data-i18n');
        if (key) setElementText(el, t(key));
        var htmlKey = el.getAttribute('data-i18n-html');
        if (htmlKey) el.innerHTML = safeInlineHtml(t(htmlKey));
        var attrSpec = el.getAttribute('data-i18n-attr');
        if (attrSpec){
          attrSpec.split(';').forEach(function(pair){
            var idx = pair.indexOf(':');
            if (idx < 0) return;
            var attr = pair.slice(0, idx).trim(), k = pair.slice(idx + 1).trim();
            if (attr && k) el.setAttribute(attr, t(k));
          });
        }
        if (!isDefault) el.setAttribute('data-i18n-applied', '1');
      });
    } catch (e) {
      debugWarn('applyDomI18n falhou: ' + (e && e.message));
    }
  }

  var loading = {};
  function injectScript(name, done){
    try {
      var s = document.createElement('script');
      s.src = BASE_URL + name + '.js';
      s.async = true;
      s.onload = function(){ done(true); };
      s.onerror = function(){ debugWarn('falha ao carregar catálogo ' + name); done(false); };
      (document.head || document.documentElement).appendChild(s);
    } catch (e) { done(false); }
  }
  function loadCatalog(lang){
    if (lang === DEFAULT_UI_LANG || window.I18N_CATALOG[lang]) return Promise.resolve(true);
    if (loading[lang]) return loading[lang];
    loading[lang] = new Promise(function(resolveP){
      injectScript(lang, function(ok){ if (!ok) delete loading[lang]; resolveP(ok); });
    });
    return loading[lang];
  }

  // ---- Textos dos painéis (Professora e Admin) ----
  // Pedido = alguém chamou loadPanel() nesta página (professora/admin). Daí em diante, trocar o idioma do site também
  // baixa o arquivo do painel do idioma novo. pt-BR-painel.js sempre vem junto (é o reserva de toda chave, como pt-BR.js).
  var panelWanted = false;
  var panelBypass = false; // o arquivo não veio (sem internet): a tela pedida abre assim mesmo, UMA vez; o próximo pedido tenta de novo
  var panelLoading = {};
  function loadPanelLang(lang){
    if (PANEL_LANGS.indexOf(lang) < 0 || window.I18N_CATALOG_PAINEL[lang]) return Promise.resolve(true);
    if (panelLoading[lang]) return panelLoading[lang];
    panelLoading[lang] = new Promise(function(resolveP){
      injectScript(lang + '-painel', function(ok){ if (!ok) delete panelLoading[lang]; resolveP(ok); });
    });
    return panelLoading[lang];
  }
  function panelReady(){
    if (panelBypass) return true;
    return !!window.I18N_CATALOG_PAINEL[DEFAULT_UI_LANG]
      && (PANEL_LANGS.indexOf(currentLang) < 0 || !!window.I18N_CATALOG_PAINEL[currentLang]);
  }
  function loadPanel(){
    panelWanted = true;
    try { window.localStorage.setItem(PANEL_FLAG, '1'); } catch (e) {}
    if (panelReady()) return Promise.resolve(true);
    var langs = [DEFAULT_UI_LANG];
    if (currentLang !== DEFAULT_UI_LANG) langs.push(currentLang);
    return Promise.all(langs.map(loadPanelLang)).then(function(r){
      var ok = r.every(Boolean);
      try { window.dispatchEvent(new CustomEvent('i18n:painel', { detail: { ok: ok } })); } catch (e) {}
      return ok;
    });
  }
  // Chamada pelos painéis antes de montar a tela: se os textos ainda não chegaram, espera e chama fn de novo. Se o
  // arquivo falhar (sem internet), fn roda assim mesmo uma vez (a professora nunca fica presa numa tela vazia) e o
  // próximo pedido (outra seção, outra aba) tenta baixar de novo.
  function whenPanelReady(fn){
    if (panelReady()) return false;
    loadPanel().then(function(ok){
      if (!ok) panelBypass = true;
      try { fn(); }
      catch (e) { setTimeout(function(){ throw e; }, 0); } // erro de tela continua aparecendo no console, como antes
      finally { panelBypass = false; }
    });
    return true;
  }

  function announce(){
    applyDomI18n(document);
    try { window.dispatchEvent(new CustomEvent('i18n:change', { detail: { lang: currentLang } })); } catch (e) {}
  }

  function setUiLang(lang){
    var asked = normalizeLang(lang) || DEFAULT_UI_LANG;
    var norm = clampToPage(asked);
    currentLang = norm;
    if (norm === asked) storageSet(norm);
    setHtmlLang(norm);
    return Promise.all([loadCatalog(norm), panelWanted ? loadPanelLang(norm) : true]).then(function(){
      if (currentLang === norm) announce();
      return norm;
    });
  }

  // Promise que resolve quando o catálogo do idioma inicial está pronto.
  var ready = (function(){
    setHtmlLang(currentLang);
    if (currentLang === DEFAULT_UI_LANG) return Promise.resolve(currentLang);
    return loadCatalog(currentLang).then(function(){
      var run = function(){ announce(); };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
      else run();
      return currentLang;
    });
  })();

  // Seletor "Idioma da interface" (Configurações, fr/zh index.html,
  // #ui-language-select). setUiLang() grava em localStorage['ui-language'];
  // com conta, persistUiLanguageToAccount() (auth.js) grava também em
  // progress.data._meta.uiLanguage. NUNCA toca em APP_KEY nem no idioma
  // estudado.
  // Espanhol está congelado: o núcleo ainda entende ?ui=es, mas o seletor
  // só oferece pt-BR e en.
  var SELECTABLE_UI_LANGS = ['pt-BR', 'en'];
  function syncUiLanguageSelect(){
    try {
      var sel = document.getElementById('ui-language-select');
      if (!sel) return;
      if (SELECTABLE_UI_LANGS.indexOf(currentLang) >= 0) sel.value = currentLang;
    } catch (e) {}
  }
  // Modal #ui-language-confirm-modal (fr/zh index.html). O texto fala do idioma
  // de DESTINO, na língua em que o site está agora.
  function confirmUiLanguageChange(target, onYes, onNo){
    var modal = null;
    try { modal = document.getElementById('ui-language-confirm-modal'); } catch (e) {}
    if (!modal){ onYes(); return; }
    var body = document.getElementById('ui-language-confirm-body');
    var yes = document.getElementById('ui-language-confirm-yes');
    var no = document.getElementById('ui-language-confirm-no');
    var close = document.getElementById('ui-language-confirm-close');
    if (!body || !yes || !no){ onYes(); return; }
    body.textContent = t(target === 'en' ? 'settings.uiLanguage.confirm.toEn' : 'settings.uiLanguage.confirm.toPt');
    function finish(accepted){
      modal.style.display = 'none';
      yes.removeEventListener('click', onYesClick);
      no.removeEventListener('click', onNoClick);
      if (close) close.removeEventListener('click', onNoClick);
      modal.removeEventListener('click', onBackdrop);
      if (accepted) onYes(); else onNo();
    }
    function onYesClick(){ finish(true); }
    function onNoClick(){ finish(false); }
    function onBackdrop(e){ if (e.target === modal) finish(false); }
    yes.addEventListener('click', onYesClick);
    no.addEventListener('click', onNoClick);
    if (close) close.addEventListener('click', onNoClick);
    modal.addEventListener('click', onBackdrop);
    modal.style.display = 'flex';
  }
  function wireUiLanguageSelect(){
    try {
      var sel = document.getElementById('ui-language-select');
      if (!sel || sel.getAttribute('data-i18n-wired')) return;
      sel.setAttribute('data-i18n-wired', '1');
      syncUiLanguageSelect();
      sel.addEventListener('change', function(){
        if (SELECTABLE_UI_LANGS.indexOf(sel.value) < 0) return;
        var chosen = sel.value;
        if (chosen === currentLang) return;
        // C5: com cursos por idioma do site ligados, trocar o idioma do site é trocar de curso (progresso próprio, recarrega a página).
        if (window.CourseStorage && window.CourseStorage.isPerSiteLanguage() && typeof window.confirmSwitchCourse === 'function' && typeof APP_KEY !== 'undefined'){
          syncUiLanguageSelect();
          window.confirmSwitchCourse(APP_KEY, chosen);
          return;
        }
        // Antes de trocar, um aviso curto (progresso continua salvo). Sem o
        // modal na página (ou se ele falhar), troca direto como antes.
        confirmUiLanguageChange(chosen, function(){
          setUiLang(chosen);
          try {
            if (typeof window.persistUiLanguageToAccount === 'function') window.persistUiLanguageToAccount(chosen);
          } catch (e) {}
        }, function(){ syncUiLanguageSelect(); });
      });
    } catch (e) {}
  }
  try {
    window.addEventListener('i18n:change', syncUiLanguageSelect);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wireUiLanguageSelect);
    else wireUiLanguageSelect();
  } catch (e) {}

  window.I18N_UI_LANGS = UI_LANGS.slice();
  window.I18N_SELECTABLE_UI_LANGS = SELECTABLE_UI_LANGS.slice();
  window.getUiLang = getUiLang;
  // Idiomas de site aceitos por esta página (null = todos) e o idioma que a página usa no lugar de um pedido.
  window.pageSiteLanguages = pageSiteLangs;
  window.clampUiLangToPage = function(lang){ var n = normalizeLang(lang); return n ? clampToPage(n) : null; };
  window.setUiLang = setUiLang;
  window.t = t;
  window.tp = tp;
  window.fmtDate = fmtDate;
  window.fmtNumber = fmtNumber;
  window.applyDomI18n = applyDomI18n;
  window.i18nReady = ready;
  window.ensurePanelI18n = loadPanel;
  window.panelI18nReady = panelReady;
  window.whenPanelI18nReady = whenPanelReady;
  // Aparelho de professora/admin: baixa os textos do painel já na abertura, em paralelo (não segura o site).
  try { if (window.localStorage.getItem(PANEL_FLAG) === '1') loadPanel(); } catch (e) {}
})();
