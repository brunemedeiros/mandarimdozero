// Endereços em inglês (decisão da dona, 2026-12-24): trilha em #/timeline e Conjugação em #/conjugation, com os nomes
// antigos (nada depois do #, #/conjugaison) ainda abrindo a mesma tela. Rodar: node tests/rotas-ingles/test_rotas_playwright.js
const { chromium } = require(require.resolve('playwright', { paths: [process.env.NODE_PATH || '/opt/node22/lib/node_modules'] }));
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const STUB = /const STUB = `([\s\S]*?)`;/.exec(fs.readFileSync(path.join(ROOT, 'tests/fase-i/test_playwright.js'), 'utf8'))[1];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
let passed = 0, failed = 0;
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x).slice(0, 300) : ''); } };

async function abrir(browser, port, site, hash){
  const ctx = await browser.newContext({ serviceWorkers: 'block' });
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
  await page.route(/\/shared\/vendor\/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await page.addInitScript(() => { try { sessionStorage.setItem('guest_mode', '1'); } catch (e) {} });
  await page.goto(`http://127.0.0.1:${port}/${site}/${hash || ''}`);
  await page.waitForFunction(() => typeof STATE !== 'undefined' && STATE && typeof CURRENT_USER !== 'undefined' && CURRENT_USER === false, null, { timeout: 20000 });
  await page.waitForTimeout(400);
  return { ctx, page, errors };
}
const telaAtiva = (page) => page.evaluate(() => { const v = [...document.querySelectorAll('[id^="view-"]')].find(el => el.classList.contains('active') && el.offsetParent !== null); return v ? v.id.replace('view-', '') : null; });

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const port = server.address().port;
  const browser = await chromium.launch();
  for (const site of ['fr', 'zh', 'pt']){
    const L = (n, c, x) => check(`${site}: ${n}`, c, x);
    const { ctx, page, errors } = await abrir(browser, port, site, '');
    // Tradução de ida e volta (sem depender da tela)
    const m = await page.evaluate(() => ({
      trilha: routeToHash({ type: 'tab', tab: 'path' }), conj: routeToHash({ type: 'tab', tab: 'conjugaison' }),
      rev: routeToHash({ type: 'tab', tab: 'review' }), revUnit: routeToHash({ type: 'tab', tab: 'review', unitFilter: 'A1-1' }),
      timeline: hashToRoute('#/timeline'), vazio: hashToRoute(''), conjNovo: hashToRoute('#/conjugation'), conjAntigo: hashToRoute('#/conjugaison'),
      review: hashToRoute('#/review'), friends: hashToRoute('#/friends'),
      // Nenhuma aba do site sai com nome que não seja inglês (só letras e hífen; "hanzi" é nome próprio)
      abas: [...new Set([...document.querySelectorAll('[data-tab]')].map(el => el.dataset.tab))].map(t => [t, routeToHash({ type: 'tab', tab: t })]),
    }));
    L('trilha vira #/timeline', m.trilha === '#/timeline', m.trilha);
    L('Conjugação vira #/conjugation', m.conj === '#/conjugation', m.conj);
    L('Revisão continua #/review (e o filtro da unidade)', m.rev === '#/review' && m.revUnit === '#/review/unit/A1-1', [m.rev, m.revUnit]);
    L('#/timeline e o endereço sem nada abrem a trilha', m.timeline.tab === 'path' && m.vazio.tab === 'path', [m.timeline, m.vazio]);
    L('#/conjugation e o antigo #/conjugaison abrem a Conjugação', m.conjNovo.tab === 'conjugaison' && m.conjAntigo.tab === 'conjugaison', [m.conjNovo, m.conjAntigo]);
    L('outras rotas não mudam', m.review.tab === 'review' && m.friends.tab === 'friends', [m.review, m.friends]);
    const naoIngles = m.abas.filter(([, h]) => /conjugaison|#\/path$/.test(h));
    L('nenhuma aba sai com o nome antigo no endereço', naoIngles.length === 0, naoIngles);
    // Navegação de verdade: o endereço muda para o nome em inglês e Voltar devolve a tela certa
    await page.evaluate(() => switchTab('review')); await page.waitForTimeout(200);
    await page.evaluate(() => switchTab('path')); await page.waitForTimeout(200);
    L('clicar na trilha escreve #/timeline', await page.evaluate(() => location.hash) === '#/timeline', await page.evaluate(() => location.hash));
    await page.goBack(); await page.waitForTimeout(400);
    L('Voltar da trilha volta para a Revisão', await page.evaluate(() => location.hash) === '#/review' && await telaAtiva(page) === 'review', [await page.evaluate(() => location.hash), await telaAtiva(page)]);
    await page.goForward(); await page.waitForTimeout(400);
    L('Avançar volta para a trilha', await telaAtiva(page) === 'path', await telaAtiva(page));
    if (site === 'fr'){
      await page.evaluate(() => switchTab('conjugaison')); await page.waitForTimeout(300);
      L('clicar na Conjugação escreve #/conjugation', await page.evaluate(() => location.hash) === '#/conjugation', await page.evaluate(() => location.hash));
    }
    L('sem erros', errors.length === 0, errors);
    await ctx.close();
    // Entrar direto por um endereço (link salvo, F5)
    const diretos = site === 'fr' ? [['#/timeline', 'path'], ['#/conjugation', 'conjugaison'], ['#/conjugaison', 'conjugaison']] : [['#/timeline', 'path']];
    for (const [hash, esperado] of diretos){
      const d = await abrir(browser, port, site, hash);
      L(`entrar por ${hash} abre a tela certa`, await telaAtiva(d.page) === esperado, await telaAtiva(d.page));
      L(`entrar por ${hash}: sem erros`, d.errors.length === 0, d.errors);
      await d.ctx.close();
    }
  }
  await browser.close(); server.close();
  console.log(`rotas em inglês: ${passed} ok, ${failed} falhas`);
  process.exit(failed ? 1 : 0);
})();
