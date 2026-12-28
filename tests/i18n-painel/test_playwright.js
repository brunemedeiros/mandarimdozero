// Guarda da separação dos textos dos PAINÉIS (Etapa 5, parte B, da "abertura mais leve"; pedido da dona em 2026-12-12;
// docs/historico/41-abertura-mais-leve.md). Os textos que só a professora e a admin veem moram em
// shared/i18n/pt-BR-painel.js / en-painel.js e só são baixados por elas. Este teste confere:
//   1. cada chave está no arquivo certo (scripts/i18n-painel.js; se falhar: node scripts/i18n-painel.js --gravar);
//   2. a ALUNA (fr, zh e pt) passa por todas as abas sem baixar o arquivo do painel e sem nenhum texto do painel pedido
//      à t() (senão ela veria a chave crua, ex.: "rb.struggle.title");
//   3. a PROFESSORA e a ADMIN recebem o arquivo e veem o painel sem chave crua (pt-BR e, no /pt, en).
// Rodar: node tests/i18n-painel/test_playwright.js
const { chromium } = require(require.resolve('playwright', { paths: [process.env.NODE_PATH || '/opt/node22/lib/node_modules'] }));
const http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..');
const { planejar } = require(path.join(ROOT, 'scripts', 'i18n-painel.js'));
const STUB = /const STUB = `([\s\S]*?)`;/.exec(fs.readFileSync(path.join(ROOT, 'tests/fase-i/test_playwright.js'), 'utf8'))[1];
// Rede do painel (papéis, permissões, RPCs) do teste do Painel da professora: mesmo stub, sem cópia.
const PANEL_STUB = /const PANEL_STUB = (\(who\) => \{[\s\S]*?\n\});\n/.exec(fs.readFileSync(path.join(ROOT, 'tests/painel-professora/test_playwright.js'), 'utf8'))[1];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
let passed = 0, failed = 0;
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x).slice(0, 600) : ''); } };

// ---- 1. cada chave no arquivo certo ----
const plano = planejar();
check('scripts/i18n-painel.js: nenhuma chave no arquivo errado (se falhar: node scripts/i18n-painel.js --gravar)', plano.erros.length === 0,
  plano.erros.slice(0, 10).map(e => `${e.lang} ${e.k} -> ${e.para}`));
const cat = (f, glob) => { const s = { window: {} }; s.window = s; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'shared/i18n', f), 'utf8'), s); return s[glob]; };
const PAINEL_PT = cat('pt-BR-painel.js', 'I18N_CATALOG_PAINEL')['pt-BR'];
const PAINEL_EN = cat('en-painel.js', 'I18N_CATALOG_PAINEL').en;
const ALUNA_PT = cat('pt-BR.js', 'I18N_CATALOG')['pt-BR'];
const PANEL_KEYS = Object.keys(PAINEL_PT);
check('painel tem chaves (separação feita)', PANEL_KEYS.length > 1000, PANEL_KEYS.length);
check('en-painel tem as mesmas chaves do pt-BR-painel', JSON.stringify(Object.keys(PAINEL_EN).sort()) === JSON.stringify([...PANEL_KEYS].sort()));
check('nenhuma chave do painel repetida no catálogo da aluna', PANEL_KEYS.every(k => !(k in ALUNA_PT)));
for (const site of ['fr', 'zh', 'pt']){
  const html = fs.readFileSync(path.join(ROOT, site, 'index.html'), 'utf8');
  check(`${site}/index.html não carrega o arquivo do painel na abertura`, !/i18n\/(pt-BR|en)-painel\.js/.test(html));
}

const ABAS = { fr: ['path', 'review', 'conjugaison', 'profile', 'leaderboard', 'friends', 'progress', 'goals', 'settings', 'student-panel', 'my-flashcards', 'dictation', 'challenges', 'my-class-logs'],
  zh: ['path', 'review', 'profile', 'leaderboard', 'friends', 'progress', 'goals', 'settings', 'student-panel', 'my-flashcards', 'hanzi', 'my-class-logs'],
  pt: ['path', 'review', 'profile', 'leaderboard', 'friends', 'progress', 'settings', 'student-panel', 'my-flashcards', 'my-class-logs'] };
const LISTAS = (() => { const ctx = {}; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'shared/painel-arquivos.js'), 'utf8'), ctx); return ctx; })();
const ARQ_PAINEL = LISTAS.ARQUIVOS_PAINEL, ARQ_AVULSO = LISTAS.ARQUIVOS_SOB_DEMANDA || [];
check('lista sob demanda tem o arquivo dos Desafios da admin', ARQ_AVULSO.includes('desafios-admin'), ARQ_AVULSO);
check('carregador tem a lista de arquivos do painel', Array.isArray(ARQ_PAINEL) && ARQ_PAINEL.length >= 30, ARQ_PAINEL && ARQ_PAINEL.length);
for (const site of ['fr', 'zh', 'pt']){
  const html = fs.readFileSync(path.join(ROOT, site, 'index.html'), 'utf8');
  const noHtml = ARQ_PAINEL.concat(ARQ_AVULSO).filter(n => html.includes(`../shared/${n}.js`));
  check(`${site}/index.html não carrega nenhum arquivo de código do painel na abertura`, noHtml.length === 0, noHtml);
  check(`${site}/index.html carrega o carregador e as peças de cartão da aluna`, html.includes('../shared/painel-arquivos.js') && html.includes('../shared/painel-carregador.js') && html.includes('../shared/cartao-tipos.js')
    && html.indexOf('../shared/painel-arquivos.js') < html.indexOf('../shared/painel-carregador.js'));
  const sw = fs.readFileSync(path.join(ROOT, site, 'service-worker.js'), 'utf8');
  check(`${site}/service-worker.js não busca de novo os arquivos do painel numa publicação`, /importScripts\('\.\.\/shared\/painel-arquivos\.js'\)/.test(sw) && /!ePainel\(u\)/.test(sw));
}
for (const n of ARQ_PAINEL) check(`arquivo do painel existe: shared/${n}.js`, fs.existsSync(path.join(ROOT, 'shared', n + '.js')));
const BASE = (process.env.BASE || '').replace(/\/$/, '');
const APP_KEY = { fr: 'frances', zh: 'mandarim', pt: 'portugues' };

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const abrir = async (site, initFlag) => {
    const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1200, height: 900 } });
    const page = await ctx.newPage();
    const errors = [], painelReqs = [], codigoReqs = [], avulsoReqs = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('dialog', d => d.accept());
    page.on('request', r => { if (/i18n\/[\w-]+-painel\.js/.test(r.url())) painelReqs.push(r.url().replace(/^.*\//, ''));
      const m = /\/shared\/(.+)\.js(?:\?|$)/.exec(r.url()); if (m && ARQ_PAINEL.includes(m[1])) codigoReqs.push(m[1]); if (m && ARQ_AVULSO.includes(m[1])) avulsoReqs.push(m[1]); });
    // BASE=https://app.profbrune.com.br roda as mesmas visitas no site publicado (cópia limpa), só com a rede do Supabase falsa.
    await page.route(r => !/^https?:\/\/(localhost|127\.0\.0\.1)/.test(r.href) && !(BASE && r.href.startsWith(BASE)), r => r.abort());
    await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase|\/shared\/vendor\/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    await page.addInitScript((flag) => { try { sessionStorage.setItem('guest_mode', '1'); if (flag) localStorage.setItem('i18n-painel', '1'); } catch (e) {} }, !!initFlag);
    // Toda chamada de t()/tp() com chave do painel fica registrada (é a chave que apareceria crua para quem não tem o arquivo).
    await page.addInitScript((keys) => {
      const set = new Set(keys); window.__panelAsked = [];
      const wrap = () => {
        if (typeof window.t !== 'function' || window.t.__wrapped) return;
        const t0 = window.t, tp0 = window.tp;
        window.t = function(k){ if (set.has(k)) window.__panelAsked.push(k); return t0.apply(this, arguments); }; window.t.__wrapped = true;
        window.tp = function(k){ if (set.has(k)) window.__panelAsked.push(k); return tp0.apply(this, arguments); };
      };
      document.addEventListener('readystatechange', wrap); const iv = setInterval(() => { wrap(); if (window.t && window.t.__wrapped) clearInterval(iv); }, 1);
    }, PANEL_KEYS);
    await page.goto(`${BASE || `http://127.0.0.1:${port}`}/${site}/index.html`);
    await page.waitForFunction(() => typeof STATE !== 'undefined' && STATE.cards && CURRENT_USER === false && typeof applyRoleNavUI === 'function', null, { timeout: 20000 });
    const ev = (fn, arg) => page.evaluate(fn, arg);
    const login = async (who) => {
      await ev(([who, appKey, stub]) => {
        window.__appKey = appKey;
        CURRENT_USER = { id: who, email: who + '@x.invalid' }; window.__uid = who;
        if (window.Novidades) window.Novidades.mostrar = async () => false;
        isAdminUser = () => who === 'A';
        PROFILE_CACHE = { user_id: who, plan_tier: who === 'A' ? 'premium' : 'free', admin_mode: who === 'A' };
        clearMyPermissions();
        eval(`(${stub})`)(who);
      }, [who, APP_KEY[site], PANEL_STUB]);
      await ev(async () => { await applyAdminModeUI(); await applyRoleNavUI(); });
    };
    // Texto que a pessoa vê (texto e atributos) com cara de chave do painel.
    const rawKeys = () => ev((keys) => {
      const set = new Set(keys), out = new Set();
      const look = (s) => { for (const m of String(s || '').matchAll(/[a-zA-Z][\w-]*(?:\.[\w-]+)+/g)) if (set.has(m[0])) out.add(m[0]); };
      look(document.body.innerText);
      document.querySelectorAll('[placeholder],[aria-label],[title]').forEach(el => { look(el.getAttribute('placeholder')); look(el.getAttribute('aria-label')); look(el.getAttribute('title')); });
      return [...out];
    }, PANEL_KEYS);
    return { ctx, page, ev, login, rawKeys, errors, painelReqs, codigoReqs, avulsoReqs };
  };

  // ---- 2. aluna: nunca baixa o painel nem pede texto dele ----
  for (const site of ['fr', 'zh', 'pt']){
    const A = await abrir(site, false);
    await A.login('S');
    await A.page.waitForTimeout(400);
    for (const aba of ABAS[site]){
      await A.ev((a) => { try { switchTab(a); } catch (e) { window.__tabErr = (window.__tabErr || []).concat(a + ': ' + e.message); } }, aba);
      await A.page.waitForTimeout(350);
      const raw = await A.rawKeys();
      check(`${site} aluna: aba ${aba} sem chave crua do painel`, raw.length === 0, raw);
    }
    const asked = await A.ev(() => [...new Set(window.__panelAsked)]);
    check(`${site} aluna: nenhum texto do painel pedido à t() em ${ABAS[site].length} abas`, asked.length === 0, asked);
    check(`${site} aluna: arquivo do painel NÃO baixado`, A.painelReqs.length === 0, A.painelReqs);
    check(`${site} aluna: nenhum arquivo de código do painel baixado (Etapa 3)`, A.codigoReqs.length === 0, A.codigoReqs);
    check(`${site} aluna: arquivo dos Desafios da admin não baixado (nem abrindo os Desafios)`, A.avulsoReqs.length === 0, A.avulsoReqs);
    check(`${site} aluna: troca de abas sem erro`, !(await A.ev(() => window.__tabErr)), await A.ev(() => window.__tabErr));
    check(`${site} aluna: 0 erros de página`, A.errors.length === 0, A.errors);
    await A.ctx.close();
  }

  // ---- 2b. aluna num aparelho onde uma professora entrou antes: a marca sai e nada do painel é baixado depois do login ----
  for (const site of ['fr']){
    const A = await abrir(site, true);
    await A.login('S');
    const flag = await A.ev(() => localStorage.getItem('i18n-painel'));
    check(`${site} aluna em aparelho marcado: a marca sai ao entrar`, flag === null, flag);
    const antes = A.codigoReqs.length;
    await A.ev(() => { try { switchTab('admin-badges'); } catch (e) {} });
    await A.page.waitForTimeout(800);
    check(`${site} aluna: abrir a aba do Admin pela rota não baixa o painel`, A.codigoReqs.length === antes, A.codigoReqs.slice(antes));
    check(`${site} aluna em aparelho marcado: 0 erros de página`, A.errors.length === 0, A.errors);
    await A.ctx.close();
  }

  // ---- 2c. P-168: falha passageira ao ler as permissões não apaga a marca do aparelho; leitura que deu certo apaga ----
  {
    const A = await abrir('fr', true);
    await A.login('S');
    await A.ev(async () => { localStorage.setItem('i18n-painel', '1'); MY_PERMISSIONS = { roles: ['user'], admin: false, permissions: {}, provisorio: true }; await applyRoleNavUI(); });
    check('P-168: leitura das permissões falhou -> a marca do aparelho fica', (await A.ev(() => localStorage.getItem('i18n-painel'))) === '1');
    await A.ev(async () => { MY_PERMISSIONS = { roles: ['user'], admin: false, permissions: {} }; await applyRoleNavUI(); });
    check('P-168: leitura deu certo e a conta não é professora -> a marca sai', (await A.ev(() => localStorage.getItem('i18n-painel'))) === null);
    await A.ctx.close();
  }

  // ---- 2d. P-167 e P-166: "Carregando..." enquanto o código chega; atalho do Mural espera o painel; código que chega depois dos 20 s abre o painel ----
  {
    const lento = ARQ_PAINEL[ARQ_PAINEL.length - 1]; // o último da lista: o painel só fica pronto quando ele chega
    const P = await abrir('fr', false);
    let atraso = 1500;
    await P.page.route(new RegExp(`/shared/${lento}\\.js`), async (r) => { await new Promise(res => setTimeout(res, atraso)); r.continue(); });
    await P.login('P');
    await P.ev(() => { window.__muralFez = 0; muralComPainel(() => { window.__muralFez = painelPronto() ? 1 : -1; }); });
    await P.ev(() => switchTab('teacher-panel'));
    await P.page.waitForTimeout(300);
    const aviso = await P.ev(() => { const el = document.getElementById('painel-carregando-aviso'); return el && el.closest('#view-teacher-panel') ? el.innerText.trim() : null; });
    check('P-167: professora vê "Carregando..." enquanto o painel baixa', aviso === 'Carregando...', aviso);
    check('P-166: atalho do Mural ainda não rodou (painel a caminho)', (await P.ev(() => window.__muralFez)) === 0);
    await P.page.waitForFunction(() => painelPronto() && document.querySelector('#admin-students-content') && document.querySelector('#admin-students-content').innerText.trim().length > 20, null, { timeout: 15000 });
    await P.page.waitForTimeout(200);
    check('P-167: o aviso some quando o painel aparece', !(await P.ev(() => document.getElementById('painel-carregando-aviso'))));
    check('P-166: atalho do Mural rodou depois do painel pronto', (await P.ev(() => window.__muralFez)) === 1);
    check('P-166/167: 0 erros de página', P.errors.length === 0, P.errors);
    await P.ctx.close();

    // Admin com rede muito lenta: passa dos 20 s, vê a frase de falha e o painel abre sozinho quando o código chega.
    const Ad = await abrir('fr', false);
    atraso = 23000;
    await Ad.page.route(new RegExp(`/shared/${lento}\\.js`), async (r) => { await new Promise(res => setTimeout(res, atraso)); r.continue(); });
    await Ad.login('A');
    await Ad.ev(() => switchTab('admin-badges'));
    await Ad.page.waitForTimeout(300);
    const a1 = await Ad.ev(() => { const el = document.getElementById('painel-carregando-aviso'); return el && el.closest('#view-admin-badges') ? el.innerText.trim() : null; });
    check('P-167: admin vê "Carregando..." no lugar do painel', a1 === 'Carregando...', a1);
    await Ad.page.waitForTimeout(20500);
    const a2 = await Ad.ev(() => { const el = document.getElementById('painel-carregando-aviso'); return el ? el.innerText.trim() : null; });
    const falha = await Ad.ev(() => t('painel.loadFailed'));
    check('P-167: depois de 20 s o aviso troca para a frase de falha', a2 === falha, a2);
    await Ad.page.waitForFunction(() => painelPronto() && !document.getElementById('painel-carregando-aviso') && document.getElementById('view-admin-badges').innerText.trim().length > 40, null, { timeout: 15000 }).catch(() => {});
    check('P-167: código que chega depois dos 20 s abre o painel sozinho', await Ad.ev(() => painelPronto() && !document.getElementById('painel-carregando-aviso')));
    check('P-167 (lento): 0 erros de página', Ad.errors.length === 0, Ad.errors);
    await Ad.ctx.close();
  }

  // ---- 3. professora e admin: recebem o arquivo e veem o painel sem chave crua ----
  for (const site of ['fr', 'zh', 'pt']){
    const lang = site === 'pt' ? 'en' : 'pt-BR'; // o /pt só tem site em inglês
    const P = await abrir(site, false);
    await P.login('P');
    await P.ev(() => switchTab('teacher-panel'));
    await P.page.waitForFunction(() => panelI18nReady() && document.querySelector('#admin-students-content') && document.querySelector('#admin-students-content').innerText.trim().length > 20, null, { timeout: 15000 });
    await P.page.waitForTimeout(600);
    check(`${site} professora: arquivo do painel baixado (${lang})`, P.painelReqs.includes('pt-BR-painel.js') && (lang === 'pt-BR' || P.painelReqs.includes('en-painel.js')), P.painelReqs);
    for (const sec of ['students', 'flashcards', 'bank', 'classlogs', 'materials', 'mural']){
      await P.ev((s) => { if (s === 'bank'){ const h0 = hasPermission; hasPermission = (k) => k === 'review_bank' || h0(k); TEACHER_PANEL_STATE.cardsSub = 'bank'; s = 'flashcards'; } else TEACHER_PANEL_STATE.cardsSub = 'cards'; switchTeacherPanelSection(s); }, sec);
      await P.page.waitForTimeout(700);
      const raw = await P.rawKeys();
      check(`${site} professora: seção ${sec} sem chave crua`, raw.length === 0, raw);
      if (sec === 'bank'){
        const shown = await P.ev(() => { const el = document.getElementById('admin-reviewbank-content'); return !!el && el.style.display !== 'none' && el.innerText.trim().length > 20; });
        check(`${site} professora: Banco de Revisão aberto de verdade`, shown);
      }
    }
    const flag = await P.ev(() => localStorage.getItem('i18n-painel'));
    check(`${site} professora: aparelho marcado para baixar o painel já na abertura`, flag === '1', flag);
    check(`${site} professora: 0 erros de página`, P.errors.length === 0, P.errors);
    check(`${site} professora: cada arquivo do painel baixado uma vez só (${P.codigoReqs.length})`, P.codigoReqs.length === ARQ_PAINEL.length && new Set(P.codigoReqs).size === ARQ_PAINEL.length, P.codigoReqs);
    await P.ctx.close();

    const Ad = await abrir(site, false);
    await Ad.login('A');
    await Ad.ev(() => switchTab('admin-badges'));
    await Ad.page.waitForFunction(() => painelPronto(), null, { timeout: 15000 });
    for (const sec of ['overview', 'analytics', 'notifications', 'reports', 'premium', 'privacy']){
      await Ad.ev((s) => switchAdminPanelSection(s), sec);
      await Ad.page.waitForTimeout(700);
      const raw = await Ad.rawKeys();
      check(`${site} admin: seção ${sec} sem chave crua`, raw.length === 0, raw);
    }
    if (site === 'fr'){ // só o fr tem Desafios
      await Ad.ev(() => { isChallengesAdmin = () => true; switchTab('challenges'); });
      await Ad.page.waitForFunction(() => document.getElementById('challenges-admin-bar').style.display === 'flex', null, { timeout: 15000 }).catch(() => {});
      check('fr admin: barra dos Desafios aparece depois que o arquivo chega', await Ad.ev(() => document.getElementById('challenges-admin-bar').style.display === 'flex'));
      await Ad.ev(() => { renderChallengeCategories(); renderChallengeCategories(); });
      await Ad.page.waitForTimeout(400);
      check('fr admin: arquivo dos Desafios da admin baixado uma vez só', Ad.avulsoReqs.length === 1, Ad.avulsoReqs);
      await Ad.ev(() => document.getElementById('challenges-admin-import-btn').click());
      check('fr admin: "Importar JSON" abre a janela de importação', await Ad.ev(() => document.getElementById('challenges-import-modal').style.display === 'flex'));
      await Ad.ev(() => document.getElementById('challenges-import-modal-close').click());
      const raw = await Ad.rawKeys();
      check('fr admin: Desafios sem chave crua', raw.length === 0, raw);
    }
    check(`${site} admin: 0 erros de página`, Ad.errors.length === 0, Ad.errors);
    await Ad.ctx.close();

    // Aparelho que já abriu o painel: o arquivo vem na abertura, antes do login.
    const B = await abrir(site, true);
    await B.page.waitForFunction(() => panelI18nReady(), null, { timeout: 10000 });
    check(`${site} aparelho marcado: painel baixado já na abertura`, B.painelReqs.includes('pt-BR-painel.js'), B.painelReqs);
    await B.page.waitForFunction((n) => document.querySelectorAll('script[src*="/shared/"]').length > 0 && typeof renderAdminPanelView === 'function', ARQ_PAINEL.length, { timeout: 15000 }).catch(() => {});
    check(`${site} aparelho marcado: código do painel baixado já na abertura (${B.codigoReqs.length}/${ARQ_PAINEL.length})`, B.codigoReqs.length === ARQ_PAINEL.length, B.codigoReqs);
    check(`${site} aparelho marcado: 0 erros de página`, B.errors.length === 0, B.errors);
    await B.ctx.close();
  }

  await browser.close(); server.close();
  console.log(`\nSeparação dos textos do painel: ${passed}/${passed + failed} verificações` + (failed ? ` (${failed} FALHARAM)` : ' — OK'));
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
