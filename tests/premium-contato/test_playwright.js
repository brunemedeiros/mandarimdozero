// "Fale com a Prof. Brune" com linha de reserva (avaliação de Nielsen, 2026-12-09): o mailto só abre com programa de e-mail no
// aparelho; embaixo do botão fica o e-mail escrito e "Copiar e-mail". Vale para todos os sites (shared/permissions.js +
// shared/avisos-acao.css). Rodar: node tests/premium-contato/test_playwright.js   (SHOTS=dir para salvar prints)
const { chromium, devices } = require(require.resolve('playwright', { paths: [process.env.NODE_PATH || '/opt/node22/lib/node_modules'] }));
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const STUB = /const STUB = `([\s\S]*?)`;/.exec(fs.readFileSync(path.join(ROOT, 'tests/fase-i/test_playwright.js'), 'utf8'))[1];
const SHOTS = process.env.SHOTS || '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
let passed = 0, failed = 0;
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x) : ''); } };

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const telas = [['iPhone SE', devices['iPhone SE']], ['iPhone 16 Pro Max', devices['iPhone 16 Pro Max']], ['computador', { viewport: { width: 1280, height: 860 } }]];
  for (const site of ['fr', 'zh', 'pt']){
    for (const [nome, dev] of telas){
      const ctx = await browser.newContext(Object.assign({}, dev, { serviceWorkers: 'block', locale: 'pt-BR', permissions: ['clipboard-read', 'clipboard-write'] }));
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
      await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase|\/shared\/vendor\/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
      await page.addInitScript(() => { try { sessionStorage.setItem('guest_mode', '1'); } catch (e) {} });
      await page.goto(`http://127.0.0.1:${port}/${site}/index.html`);
      await page.waitForFunction(() => typeof premiumContactButtonHTML === 'function' && typeof showToast === 'function' && document.readyState === 'complete', null, { timeout: 15000 });
      const L = (n, c, x) => check(`${site} ${nome}: ${n}`, c, x);
      // a janela dos Jogos só existe no fr; nos outros sites o botão vai numa caixa de teste (mesma função comum)
      const temJanela = await page.evaluate(() => typeof openPremiumGamesModal === 'function' && !!document.getElementById('premium-games-modal'));
      if (temJanela) await page.evaluate(() => openPremiumGamesModal());
      else await page.evaluate(() => { const d = document.createElement('div'); d.id = 'teste-premium'; d.className = 'premium-contact-wrap'; d.style.cssText = 'position:fixed;left:16px;right:16px;top:120px;z-index:5000;background:var(--paper,#fff);padding:16px;border-radius:16px'; d.innerHTML = premiumContactButtonHTML(); document.body.appendChild(d); });
      await page.waitForFunction(() => [...document.querySelectorAll('.premium-contact-alt')].some(e => e.offsetParent), null, { timeout: 5000 });
      const info = await page.evaluate(() => { const a = [...document.querySelectorAll('.premium-contact-alt')].find(e => e.offsetParent); const b = a.querySelector('[data-premium-copy]'); return { txt: a.textContent.replace(/\s+/g, ' ').trim(), email: a.querySelector('.premium-contact-email').textContent, h: b.offsetHeight, fs: parseFloat(getComputedStyle(a).fontSize), scroll: document.documentElement.scrollWidth <= window.innerWidth + 1, mailto: !!a.previousElementSibling && a.previousElementSibling.matches('a[href^="mailto:"]') }; });
      L('linha de reserva com o e-mail escrito, logo abaixo do botão de e-mail', info.email === 'contato@profbrune.com.br' && info.mailto && /contato@profbrune\.com\.br/.test(info.txt), info);
      L('texto no idioma do site', site === 'pt' ? /Email didn't open\? Write to/.test(info.txt) && /Copy email/.test(info.txt) : /O e-mail não abriu\? Escreva para/.test(info.txt) && /Copiar e-mail/.test(info.txt), info.txt);
      if (nome !== 'computador') L('celular: "Copiar e-mail" com alvo de toque >= 44 px', info.h >= 44, info.h);
      L('sem rolagem horizontal', info.scroll);
      if (SHOTS){ await page.waitForTimeout(900); } if (SHOTS) await page.screenshot({ path: `${SHOTS}/premium-${site}-${nome.replace(/ /g, '-')}.png` });
      await page.evaluate(() => { const b = [...document.querySelectorAll('[data-premium-copy]')].find(e => e.offsetParent); b.click(); });
      await page.waitForFunction(() => [...document.querySelectorAll('#toast-layer .toast')].some(e => /copiado|copied|copiar|copy/i.test(e.textContent)), null, { timeout: 3000 });
      const clip = await page.evaluate(() => navigator.clipboard.readText().catch(() => ''));
      L('"Copiar e-mail" copia o endereço e avisa', clip === 'contato@profbrune.com.br', clip);
      // sem a área de transferência, o aviso diz o e-mail
      await page.evaluate(() => { document.getElementById('toast-layer').innerHTML = ''; Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('negado')) }, configurable: true }); [...document.querySelectorAll('[data-premium-copy]')].find(e => e.offsetParent).click(); });
      await page.waitForFunction(() => /contato@profbrune\.com\.br/.test(document.getElementById('toast-layer').textContent), null, { timeout: 3000 });
      L('sem permissão de copiar: o aviso mostra o e-mail', true);
      L('sem erros de página', errors.length === 0, errors);
      await ctx.close();
    }
  }
  await browser.close(); server.close();
  console.log(`Premium, e-mail de reserva: ${passed}/${passed + failed} verificações — ${failed ? failed + ' FALHAS' : 'OK'}`);
  process.exit(failed ? 1 : 0);
})();
