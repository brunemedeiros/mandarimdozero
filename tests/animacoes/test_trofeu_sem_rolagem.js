// Troféu do Ponto de verificação / Teste de Nível aprovado (autora, 2026-12-16, prévia "Troféu do Ponto de verificação: hoje x consertado"):
// o carimbo do 🏆 (iconStampIn, começa em scale 2.4) aumentava uma faixa da largura da tela inteira, e no computador a página ficava
// 256 px mais larga que a janela por um instante (rolagem de lado). Conserto: .module-complete-icon só da largura do troféu
// (shared/modulos-niveis.css). Esta guarda anda a animação quadro a quadro e confere que a página nunca fica mais larga que a tela,
// nos 3 sites, no computador e no celular, e que o troféu continua centralizado. Registro: docs/historico/38-animacoes.md.
// Rodar: node tests/animacoes/test_trofeu_sem_rolagem.js
const { chromium } = require(require.resolve('playwright', { paths: [process.env.NODE_PATH || '/opt/node22/lib/node_modules'] }));
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
const STUB = /const STUB = `([\s\S]*?)`;/.exec(fs.readFileSync(path.join(__dirname, 'test_playwright.js'), 'utf8'))[1];
let passed = 0, failed = 0;
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x).slice(0, 400) : ''); } };

const TELAS = [['computador', { viewport: { width: 1280, height: 800 } }], ['iPhone SE', { viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true }]];

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const port = server.address().port;
  const browser = await chromium.launch();
  for (const site of ['fr', 'zh', 'pt']){
    for (const [tela, opt] of TELAS){
      const ctx = await browser.newContext({ ...opt, serviceWorkers: 'block' }); const page = await ctx.newPage(); const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
      await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase|\/shared\/vendor\/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
      await page.addInitScript(() => { try { sessionStorage.setItem('guest_mode', '1'); localStorage.setItem('ui-language', 'pt-BR'); } catch (e) {} });
      await page.goto(`http://127.0.0.1:${port}/${site}/index.html`);
      await page.waitForFunction(() => typeof renderModuleCompleteScreen === 'function', null, { timeout: 20000 });
      await page.waitForTimeout(300);
      const caminho = await page.evaluate(() => {
        window.spawnConfetti = () => {};
        // fr: o caminho de verdade (abre o Ponto de verificação e chega ao fim aprovado). zh e pt: a mesma tela da lição, montada como o openCheckpoint monta.
        const ms = typeof trailModules === 'function' ? trailModules() : [];
        if (ms.length){
          openCheckpoint(ms[0].id);
          CHECKPOINT_STATE.index = CHECKPOINT_STATE.queue.length; CHECKPOINT_STATE.score = CHECKPOINT_STATE.queue.length; renderCheckpointQuizStep();
          return 'checkpoint';
        }
        setLessonFocusMode(true);
        document.getElementById('path-list-wrap').style.display = 'none';
        document.getElementById('unit-detail-wrap').style.display = 'block';
        renderModuleCompleteScreen(document.getElementById('step-content'), document.getElementById('step-next-btn'), { passed: true, title: 'Módulo concluído!', subtitle: 'Primeiros contatos', scorePct: 90, passThreshold: 70, units: [{ goal: 'Cumprimentar alguém.' }, { goal: 'Dizer o nome.' }] });
        return 'tela da lição';
      });
      const r = await page.evaluate(async () => {
        const ic = document.querySelector('.module-complete-icon.tier-stamp');
        if (!ic) return null;
        const anims = ic.getAnimations(); anims.forEach(a => a.pause());
        let maxOv = 0, quadros = 0;
        for (let t = 0; t <= 560; t += 10){
          anims.forEach(a => { a.currentTime = t; }); quadros++;
          maxOv = Math.max(maxOv, document.documentElement.scrollWidth - innerWidth);
        }
        anims.forEach(a => a.finish());
        const caixa = ic.getBoundingClientRect(), pai = ic.parentElement.getBoundingClientRect();
        return { anim: anims.map(a => a.animationName), maxOv, quadros, larg: ic.offsetWidth, paiLarg: ic.parentElement.clientWidth,
          centro: Math.abs((caixa.left + caixa.right) / 2 - (pai.left + pai.right) / 2) };
      });
      const nome = `${site} ${tela} (${caminho})`;
      check(`${nome}: a tela de aprovado tem o troféu que carimba`, r && r.anim.includes('iconStampIn'), r);
      if (r){
        check(`${nome}: a página nunca fica mais larga que a tela durante o carimbo (${r.quadros} quadros)`, r.maxOv <= 0, r);
        check(`${nome}: a caixa do troféu tem só a largura do troféu`, r.larg < 120 && r.larg < r.paiLarg / 2, r);
        check(`${nome}: o troféu continua no centro`, r.centro <= 2, r);
      }
      check(`${nome}: sem erro na página`, errors.length === 0, errors);
      await ctx.close();
    }
  }
  await browser.close(); server.close();
  console.log(`Troféu sem rolagem de lado: ${passed}/${passed + failed}`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
