// Etapa 1 da abertura mais leve (2026-11-28): jszip e sql.js (importar/exportar do Anki) saíram do <head> de fr e zh e são
// baixados só na primeira importação/exportação (carregarBibliotecasAnki, shared/anki-parser.js). Confere, em fr e zh: a abertura
// NÃO pede os dois arquivos; ao chamar carregarBibliotecasAnki() eles chegam (JSZip e initSqlJs existem), uma vez só (chamar de
// novo não baixa outra vez); sem internet a promessa falha (quem chama mostra o erro) e a próxima tentativa tenta de novo.
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const types = { '.js':'application/javascript', '.css':'text/css', '.html':'text/html', '.svg':'image/svg+xml', '.png':'image/png', '.woff2':'font/woff2', '.json':'application/json', '.wasm':'application/wasm' };
const STUB = `(function(){ const pend = () => new Promise(()=>{}); const mk = () => new Proxy(function(){}, { get: (t,k) => k==='then' ? undefined : mk(), apply: () => pend() }); window.supabase = { createClient: () => mk() }; })();`;
let n = 0, fails = 0; const ok = (c, m, x) => { n++; if (!c) { fails++; console.log('  FALHOU:', m, x !== undefined ? JSON.stringify(x) : ''); } };
(async () => {
  const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html';
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
  const port = srv.address().port; const b = await chromium.launch();
  for (const site of ['fr', 'zh']) {
    const ctx = await b.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block' }); const p = await ctx.newPage();
    const pedidos = []; const errs = [];
    p.on('request', r => { if (/jszip|sql-wasm/.test(r.url())) pedidos.push(r.url().split('/').pop()); });
    p.on('pageerror', e => errs.push(e.message));
    await p.route(/supabase\.co|googletagmanager|jsdelivr/, r => r.abort());
    await p.route(/vendor\/supabase-js[^/]*\/supabase\.js/, r => r.fulfill({ contentType: 'application/javascript', body: STUB }));
    await p.goto(`http://localhost:${port}/${site}/index.html`, { waitUntil: 'load' });
    await p.waitForFunction(() => typeof carregarBibliotecasAnki === 'function');
    ok(pedidos.length === 0, `${site}: a abertura não baixa jszip nem sql.js`, pedidos);
    ok(await p.evaluate(() => typeof JSZip === 'undefined' && typeof initSqlJs === 'undefined'), `${site}: antes de usar, as bibliotecas não existem`);
    // sem internet na hora: falha e deixa tentar de novo
    await p.route(/jszip|sql-wasm\.js/, r => r.abort());
    const falhou = await p.evaluate(() => carregarBibliotecasAnki().then(() => false, () => true));
    ok(falhou, `${site}: sem internet a promessa falha (quem chama mostra o erro)`);
    await p.unroute(/jszip|sql-wasm\.js/);
    pedidos.length = 0;
    await p.evaluate(() => carregarBibliotecasAnki());
    ok(await p.evaluate(() => typeof JSZip === 'function' && typeof initSqlJs === 'function'), `${site}: depois da 1ª importação, JSZip e initSqlJs existem`);
    ok(pedidos.filter(x => /jszip/.test(x)).length === 1 && pedidos.filter(x => /sql-wasm\.js/.test(x)).length === 1, `${site}: cada arquivo baixado uma vez`, pedidos);
    await p.evaluate(() => Promise.all([carregarBibliotecasAnki(), carregarBibliotecasAnki()]));
    ok(pedidos.filter(x => /jszip/.test(x)).length === 1, `${site}: chamar de novo não baixa outra vez`, pedidos);
    ok(errs.length === 0, `${site}: sem erro de página`, errs);
    await ctx.close();
  }
  await b.close(); srv.close();
  console.log(`anki-sob-demanda: ${n - fails}/${n} ok`); process.exit(fails ? 1 : 0);
})();
