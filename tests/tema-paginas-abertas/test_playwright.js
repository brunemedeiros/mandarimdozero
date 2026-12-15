// Páginas abertas do site (sem login) obedecem à escolha de claro/escuro feita no app (Configurações, chave
// localStorage 'app_theme', shared/theme.js); quem nunca escolheu continua seguindo o aparelho.
// Pedido da dona (2026-12-15): o /aulas/ abria escuro para ela, que usa o app no claro com o celular no escuro.
// Rodar: node tests/tema-paginas-abertas/test_playwright.js
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
let ok = 0, fail = 0;
function check(name, cond, info){ if (cond) ok++; else { fail++; console.log('FALHOU:', name, info !== undefined ? JSON.stringify(info) : ''); } }

const PAGINAS = ['aulas/', 'sobre.html', 'ajuda/', 'privacidade-cookies.html', 'privacidade-google-agenda.html',
  'privacidade-login.html', 'privacidade-notion.html', 'sair-cartoes/', 'sair-lembretes/'];

// Guarda estática: toda página publicada com modo escuro do aparelho também lê a escolha do app.
// (O guia do Design System é interno e tem a própria chave de tema.)
const FORA = new Set(['shared/painel/guia-de-estilo.html']);
const INTERNAS = /^(docs|tests|scripts|\.claude)\//;
function htmls(dir){ return fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap(d => {
  const rel = path.posix.join(dir, d.name);
  if (d.isDirectory()) return (d.name.startsWith('.') || d.name === 'node_modules' || INTERNAS.test(rel + '/')) ? [] : htmls(rel);
  return d.name.endsWith('.html') ? [rel] : []; }); }
for (const f of htmls('.').map(f => f.replace(/^\.\//, ''))){
  if (FORA.has(f)) continue;
  const s = fs.readFileSync(path.join(ROOT, f), 'utf8');
  if (!/prefers-color-scheme:\s*dark/.test(s)) continue;
  check(`${f}: lê a escolha do app (app_theme)`, s.includes("'app_theme'"));
}

const lum = (rgb) => { const [r, g, b] = rgb.match(/\d+/g).map(Number); return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; };
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const browser = await chromium.launch();
  const casos = [
    ['aparelho escuro, app no claro', 'dark', 'light', 'claro'],
    ['aparelho claro, app no escuro', 'light', 'dark', 'escuro'],
    ['aparelho escuro, nunca escolheu', 'dark', null, 'escuro'],
    ['aparelho claro, nunca escolheu', 'light', null, 'claro'],
  ];
  for (const [nome, sistema, escolha, esperado] of casos){
    const ctx = await browser.newContext({ colorScheme: sistema, serviceWorkers: 'block' });
    if (escolha) await ctx.addInitScript((v) => { try { localStorage.setItem('app_theme', v); } catch (e) {} }, escolha);
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    const page = await ctx.newPage();
    const erros = []; page.on('pageerror', e => erros.push(e.message));
    for (const p of PAGINAS){
      await page.goto(`http://127.0.0.1:${port}/${p}`);
      const fundo = await page.evaluate(() => { const b = getComputedStyle(document.body).backgroundColor;
        return (b === 'rgba(0, 0, 0, 0)' || b === 'transparent') ? getComputedStyle(document.documentElement).backgroundColor : b; });
      const l = lum(fundo);
      check(`${p} (${nome}): fundo ${esperado}`, esperado === 'claro' ? l > 0.6 : l < 0.25, fundo);
    }
    check(`${nome}: sem erro de script`, erros.length === 0, erros);
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(`tema das páginas abertas: ${ok}/${ok + fail} ok`);
  process.exit(fail ? 1 : 0);
})();
