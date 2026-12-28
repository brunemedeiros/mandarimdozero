// Clique na notificação push (evento `notificationclick` do service worker de fr, zh e pt).
//
// Achado por leitura de código em 2026-12-19 e confirmado por este teste em 2026-12-24: o service worker procurava uma aba
// aberta cujo endereço tivesse "/fr/index.html". O app instalado abre em "/fr/" (start_url "./" do manifest.json) e os
// links do site também levam a "/fr/", então essa aba nunca era achada: o clique abria uma aba NOVA em vez de focar a que
// já estava aberta, e a troca de aba por postMessage (actionTab) nunca chegava à aba existente. Detalhe medido aqui: no
// Chromium o client.url é o endereço com que a aba NASCEU (o history.replaceState de shared/router.js, que tira o
// "index.html" da barra, não muda o client.url); por isso a aba aberta por "/fr/index.html" (favorito antigo) era achada e
// a aberta por "/fr/" não. Outros navegadores podem seguir o endereço atual; o conserto casa pela pasta do site
// (self.registration.scope), aceitando "/fr/" e "/fr/index.html", com ou sem ? e #.
//
// O teste liga o service worker de verdade (Chromium, sem page.route(), ver .claude/rules/frontend-fr-zh.md) e, como não
// existe jeito de "clicar" numa notificação do sistema no navegador sem tela, dispara o mesmo evento dentro do service
// worker com os campos que o navegador entrega (notification.data.actionTab, notification.close, waitUntil). focus() e
// openWindow() são trocados por gravadores: no navegador de verdade eles só funcionam dentro de um clique real.
// Prova, em cada site:
//   1. aba aberta em /<site>/ (como o app instalado abre): o clique FOCA essa aba e ela recebe o postMessage com a aba pedida;
//   2. aba aberta por /<site>/index.html?x=1#/review (favorito antigo, com ? e #): também é achada;
//   3. só existe aba de OUTRA parte do site (/ajuda/, que o service worker enxerga por includeUncontrolled): o clique
//      abre aba nova do site certo, com ?notif_tab=, e não foca a aba errada.
// Rodar: node tests/pwa-cache/test_clique_notificacao_playwright.js   (REPO_ROOT=<worktree> roda contra outra árvore)
const { chromium } = require(require.resolve('playwright', { paths: [process.env.NODE_PATH || '/opt/node22/lib/node_modules'] }));
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.REPO_ROOT || path.resolve(__dirname, '..', '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
let passed = 0, failed = 0;
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x).slice(0, 600) : ''); } };

function servidor(){
  return http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache' });
    res.end(fs.readFileSync(f));
  });
}

// Dispara o clique dentro do service worker e devolve o que ele fez (focus / openWindow / postMessage).
async function clicar(sw, actionTab){
  return sw.evaluate(async (actionTab) => {
    const log = [];
    if (!self.__gravadorPronto){
      self.__gravadorPronto = true;
      Clients.prototype.openWindow = function(url){ self.__log.push({ open: new URL(url, self.registration.scope).href }); return Promise.resolve(null); };
      WindowClient.prototype.focus = function(){ self.__log.push({ focus: this.url }); return Promise.resolve(this); };
    }
    self.__log = log;
    let espera = null;
    const ev = new Event('notificationclick');
    Object.defineProperty(ev, 'notification', { value: { data: { actionTab }, close(){} } });
    Object.defineProperty(ev, 'waitUntil', { value: (p) => { espera = p; } });
    self.dispatchEvent(ev);
    if (espera) await espera;
    return log;
  }, actionTab);
}

async function rodar(browser, base, site){
  const ctx = await browser.newContext({ serviceWorkers: 'allow' });
  await ctx.addInitScript(() => {
    try { sessionStorage.setItem('guest_mode', '1'); } catch (e) {}
    window.__msgs = [];
    if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', (e) => window.__msgs.push(e.data));
  });
  const page = await ctx.newPage();
  const pronto = (pg) => pg.waitForFunction(() => typeof LANG_HOOKS === 'object' && document.readyState === 'complete', null, { timeout: 30000 });
  await page.goto(base + `${site}/`); await pronto(page);
  await page.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 30000 });
  const sw = ctx.serviceWorkers().find((w) => w.url().endsWith(`/${site}/service-worker.js`));
  check(`${site}: service worker do site ativo`, !!sw);
  if (!sw){ await ctx.close(); return; }

  // 1. aba em /<site>/ (o router já tirou o index.html)
  const endereco = await page.evaluate(() => location.pathname);
  check(`${site}: a aba aberta fica em /${site}/ (sem index.html)`, endereco === `/${site}/`, endereco);
  let log = await clicar(sw, 'friends');
  check(`${site}: clique foca a aba já aberta`, log.length === 1 && log[0].focus && new URL(log[0].focus).pathname === `/${site}/`, log);
  check(`${site}: clique não abre aba nova quando já existe uma`, !log.some((x) => x.open), log);
  await page.waitForFunction(() => window.__msgs.some((m) => m && m.type === 'notification-click'), null, { timeout: 3000 }).catch(() => {});
  const msgs = await page.evaluate(() => window.__msgs);
  check(`${site}: aba aberta recebe a aba pedida (postMessage)`, msgs.some((m) => m && m.type === 'notification-click' && m.actionTab === 'friends'), msgs);

  // 2. aba aberta por /<site>/index.html?x=1#/review (favorito antigo)
  await page.goto(base + `${site}/index.html?x=1#/review`); await pronto(page);
  log = await clicar(sw, null);
  check(`${site}: aba aberta por index.html?x=1#/review também é achada`, log.length === 1 && !!log[0].focus, log);

  // 3. só aba de outra parte do site aberta
  const outra = await ctx.newPage();
  await outra.goto(base + 'ajuda/');
  await page.close();
  log = await clicar(sw, 'review');
  check(`${site}: sem aba do site, não foca a aba de /ajuda/`, !log.some((x) => x.focus), log);
  check(`${site}: sem aba do site, abre aba nova em /${site}/ com ?notif_tab=review`,
    log.some((x) => x.open && new URL(x.open).pathname.startsWith(`/${site}/`) && new URL(x.open).searchParams.get('notif_tab') === 'review'), log);
  await ctx.close();
}

(async () => {
  const server = servidor();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'] });
  try {
    for (const site of ['fr', 'zh', 'pt']){
      try { await rodar(browser, base, site); } catch (e) { check(`${site}: rodou sem erro`, false, String(e && e.stack || e)); }
    }
  } finally { await browser.close(); server.close(); }
  console.log(`clique na notificação: ${passed} ok, ${failed} falhas`);
  process.exit(failed ? 1 : 0);
})();
