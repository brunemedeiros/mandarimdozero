// Balão com formulário (p-balao-form, painel-ui.js), no guia de estilo: abrir, fechar, foco, borda da tela, cliques rápidos,
// câmera do movimento e "reduzir movimento".
// Rodar: node tests/painel-ds/test_balao.js
const pw = require(require.resolve('playwright', { paths: [process.env.NODE_PATH, '/opt/node22/lib/node_modules', '/opt/node-tools/node_modules'].filter(Boolean) }));
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..'); const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
let ok = 0, ruim = 0; const check = (n, c, x) => { if (c) ok++; else { ruim++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x).slice(0, 400) : ''); } };
async function rodar(motor, nome, curso, tema, viewport, reduzir){
  const rot = `${nome} ${curso} ${viewport.width}${reduzir ? ' menos movimento' : ''}`;
  const browser = await pw[motor].launch(motor === 'chromium' && process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const ctx = await browser.newContext({ viewport, colorScheme: tema, serviceWorkers: 'block', reducedMotion: reduzir ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage(); const erros = []; page.on('pageerror', e => erros.push(e.message));
  await page.addInitScript(([c, t]) => { try { localStorage.setItem('guia-painel', JSON.stringify({ curso: c, tema: t })); } catch (e) {} }, [curso, tema]);
  await page.goto(`http://127.0.0.1:${server.address().port}/shared/painel/guia-de-estilo.html`, { waitUntil: 'networkidle' }); await page.waitForTimeout(600);
  const bt = page.locator('[data-abrir-balao="balao-exemplo"]'), bal = page.locator('#balao-exemplo');
  const aberto = () => page.evaluate(() => { const b = document.getElementById('balao-exemplo'); return !b.hidden && b.classList.contains('p-balao-form--aberto'); });
  const exp = () => bt.getAttribute('aria-expanded');
  const pos = lado => page.evaluate(l => { const b = document.querySelector('[data-abrir-balao="balao-exemplo"]'); scrollTo(0, scrollY + b.getBoundingClientRect().top - (l === 'fim' ? innerHeight - 60 : 300)); }, lado);
  const geo = () => page.evaluate(() => { const b = document.querySelector('[data-abrir-balao="balao-exemplo"]').getBoundingClientRect(), r = document.getElementById('balao-exemplo').getBoundingClientRect(); return { baixo: r.top - b.bottom, cima: b.top - r.bottom, esq: r.left, dir: document.documentElement.clientWidth - r.right }; });
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; });

  await pos('topo'); const altura = await page.evaluate(() => document.documentElement.scrollHeight);
  await bt.click(); await page.waitForTimeout(550);
  check(`[${rot}] abre pelo botão e marca aria-expanded`, await aberto() && await exp() === 'true');
  let g = await geo(); check(`[${rot}] embaixo do botão, a 8 px, dentro da tela`, Math.abs(g.baixo - 8) < 2 && g.esq >= 15 && g.dir >= 15, g);
  check(`[${rot}] não estica a página`, await page.evaluate(() => document.documentElement.scrollHeight) === altura);
  check(`[${rot}] o foco vai para o 1º campo`, await page.evaluate(() => document.activeElement === document.querySelector('#balao-exemplo select')));
  await bal.locator('select').nth(1).selectOption({ index: 1 });
  await page.evaluate(() => scrollBy(0, 30)); await page.waitForTimeout(80);
  check(`[${rot}] rolar a tela não fecha e o balão continua preso ao botão`, await aberto() && Math.abs((await geo()).baixo - 8) < 2);
  await page.keyboard.press('Escape'); await page.waitForTimeout(550);
  check(`[${rot}] Esc fecha, esconde e devolve o foco ao botão`, await bal.isHidden() && await exp() === 'false' && await page.evaluate(() => document.activeElement.dataset.abrirBalao === 'balao-exemplo'));
  await bt.click(); await page.waitForTimeout(550);
  check(`[${rot}] reabre com o que já estava escolhido`, await bal.locator('select').nth(1).evaluate(s => s.selectedIndex) === 1);
  await bal.locator('[data-fechar-balao]').click(); await page.waitForTimeout(550); check(`[${rot}] Cancelar fecha`, await bal.isHidden());
  await bt.click(); await page.waitForTimeout(550); await bt.click(); await page.waitForTimeout(550); check(`[${rot}] o próprio botão fecha`, await bal.isHidden());
  await bt.click(); await page.waitForTimeout(550); await page.mouse.click(4, 40); await page.waitForTimeout(550); check(`[${rot}] toque fora fecha`, await bal.isHidden());
  await bt.click(); await page.waitForTimeout(550); const r = await bal.boundingBox();
  await page.mouse.move(r.x + 40, r.y + 25); await page.mouse.down(); await page.mouse.move(4, 40); await page.mouse.up(); await page.waitForTimeout(100);
  check(`[${rot}] arrastar de dentro para fora não fecha`, await aberto()); await page.keyboard.press('Escape'); await page.waitForTimeout(550);

  // Perto do fim da tela: abre para cima
  await pos('fim'); await bt.click(); await page.waitForTimeout(550); g = await geo();
  check(`[${rot}] sem espaço embaixo, abre para cima`, Math.abs(g.cima - 8) < 2, g);
  await page.evaluate(() => { document.querySelector('#balao-exemplo [role=alert]').textContent = 'Escolha uma conta.'; }); await page.waitForTimeout(200); g = await geo();
  check(`[${rot}] aviso que aparece dentro não empurra o balão por cima do botão`, Math.abs(g.cima - 8) < 2, g);
  await page.evaluate(() => { document.querySelector('#balao-exemplo [role=alert]').textContent = ''; });
  await page.keyboard.press('Escape'); await page.waitForTimeout(550);

  // Movimento, medido quadro a quadro
  await pos('topo');
  // (relógio da animação parado e posto em cada instante: não depende de quantos quadros o navegador de teste desenha)
  const esc = await page.evaluate(() => { const b = document.getElementById('balao-exemplo'); document.querySelector('[data-abrir-balao="balao-exemplo"]').click(); const an = b.getAnimations(), out = []; an.forEach(a => a.pause()); for (let t = 0; t <= 440; t += 10){ an.forEach(a => { a.currentTime = t; }); const m = getComputedStyle(b).transform; out.push(m === 'none' ? 1 : new DOMMatrix(m).a); } an.forEach(a => a.finish()); return out; });
  if (reduzir) check(`[${rot}] abre na hora, sem crescer`, esc.slice(1).every(v => v === 1), esc.slice(0, 6));
  else check(`[${rot}] cresce de 80% a 100% com a mola (passa um fio de 100% e assenta)`, Math.min(...esc) < .9 && Math.max(...esc) > 1.001 && Math.max(...esc) < 1.03 && esc[esc.length - 1] === 1, [Math.min(...esc), Math.max(...esc)]);
  // Cliques rápidos: fecha, reabre no meio, fecha de novo
  await page.evaluate(() => new Promise(r => { const b = document.querySelector('[data-abrir-balao="balao-exemplo"]'); b.click(); setTimeout(() => { b.click(); setTimeout(r, 700); }, 90); }));
  check(`[${rot}] reaberto no meio da saída continua aberto`, await aberto() && !(await bal.evaluate(b => b.inert)));
  await page.evaluate(() => { const b = document.querySelector('[data-abrir-balao="balao-exemplo"]'); for (let i = 0; i < 5; i++) b.click(); }); await page.waitForTimeout(700);
  check(`[${rot}] 5 cliques seguidos terminam fechado e escondido`, await bal.isHidden() && await exp() === 'false');
  check(`[${rot}] PainelUI.fecharBalao espera o balão sair`, await page.evaluate(async () => { document.querySelector('[data-abrir-balao="balao-exemplo"]').click(); await PainelUI.fecharBalao(false); return document.getElementById('balao-exemplo').hidden; }));
  check(`[${rot}] sem erro de JavaScript`, !erros.length, erros);
  await browser.close();
}
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  // Para o WebKit: PLAYWRIGHT_BROWSERS_PATH=<pasta do instalar-webkit.sh> node tests/painel-ds/test_balao.js
  const motor = fs.existsSync(pw.webkit.executablePath()) ? 'webkit' : 'chromium', pc = { width: 1200, height: 900 }, cel = { width: 390, height: 844 };
  const casos = [['fr', 'light', pc], ['zh', 'dark', cel], ['fr', 'light', cel, true]].map(c => [motor, motor, ...c]);
  await Promise.all(casos.map(c => rodar(...c)));
  server.close(); console.log(`balão (${motor}): ${ok} ok, ${ruim} falha(s)`); process.exit(ruim ? 1 : 0);
})();
