// Animação de filtro que derruba a página no WebKit (o motor do Safari do iPhone), achado em 2026-12-29.
// O coração perdido da Revisão rápida animava `filter: none` -> `grayscale(1)`: no WebKit a aba inteira caía ("Target crashed")
// logo depois de uma resposta errada (já acontecia na main desde 2026-12-17). Conserto: o filtro anima de grayscale(0),
// que tem a mesma aparência que none.
// Parte 1 (sempre): nenhum @keyframes dos CSS do site usa `filter: none`; quem anima filtro dá o filtro em todos os quadros,
//   inclusive no primeiro e no último (quadro sem filtro = o do elemento, que pode ser none).
// Parte 2 (com MOTOR=webkit e PLAYWRIGHT_BROWSERS_PATH da skill teste-navegador): no WebKit, errar duas vezes na Revisão
//   rápida do fr e do zh não derruba a página e a pergunta seguinte chega.
// Rodar: node tests/animacoes/test_filtro_webkit.js
//        MOTOR=webkit PLAYWRIGHT_BROWSERS_PATH=... NODE_PATH=... node tests/animacoes/test_filtro_webkit.js
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
let passed = 0, failed = 0;
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x).slice(0, 400) : ''); } };

// ---------- Parte 1: os CSS ----------
function arquivosCss(){
  const lista = fs.readdirSync(path.join(ROOT, 'shared')).filter(f => f.endsWith('.css')).map(f => path.join(ROOT, 'shared', f));
  for (const s of ['fr', 'zh', 'pt']){
    const p = path.join(ROOT, s, 'index.html'); if (fs.existsSync(p)) lista.push(p);
    const t = path.join(ROOT, s, 'tema.css'); if (fs.existsSync(t)) lista.push(t);
  }
  return lista;
}
// Corpo de cada @keyframes (com as chaves certas, mesmo em várias linhas).
function keyframes(txt){
  const out = []; const re = /@keyframes\s+([\w-]+)\s*\{/g; let m;
  while ((m = re.exec(txt))){
    let i = re.lastIndex, nivel = 1;
    while (i < txt.length && nivel){ if (txt[i] === '{') nivel++; else if (txt[i] === '}') nivel--; i++; }
    out.push({ nome: m[1], corpo: txt.slice(re.lastIndex, i - 1) });
  }
  return out;
}
function quadros(corpo){
  const out = []; const re = /([^{}]+)\{([^{}]*)\}/g; let m;
  while ((m = re.exec(corpo))) out.push({ sel: m[1].trim(), decl: m[2] });
  return out;
}
let comFiltro = 0;
for (const arq of arquivosCss()){
  const txt = fs.readFileSync(arq, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const k of keyframes(txt)){
    const qs = quadros(k.corpo);
    if (!qs.some(q => /(^|;)\s*filter\s*:/.test(q.decl))) continue;
    comFiltro++;
    const rel = path.relative(ROOT, arq);
    check(`${rel} @keyframes ${k.nome}: nenhum quadro com filter:none`, !qs.some(q => /(^|;)\s*filter\s*:\s*none/.test(q.decl)), qs.map(q => q.sel + '{' + q.decl.trim() + '}'));
    const pontas = qs.map(q => q.sel.split(',').map(s => s.trim())).flat();
    const tem = (p) => pontas.includes(p) || (p === '0%' && pontas.includes('from')) || (p === '100%' && pontas.includes('to'));
    check(`${rel} @keyframes ${k.nome}: tem o primeiro e o último quadro`, tem('0%') && tem('100%'), pontas);
    check(`${rel} @keyframes ${k.nome}: todo quadro dá o filtro`, qs.every(q => /(^|;)\s*filter\s*:/.test(q.decl)), qs.map(q => q.sel + '{' + q.decl.trim() + '}'));
  }
}
check('acha as animações de filtro do site (coração perdido e dias de Metas, pelo menos)', comFiltro >= 2, comFiltro);

// ---------- Parte 2: no WebKit ----------
async function noWebkit(){
  const pw = require(require.resolve('playwright', { paths: [process.env.NODE_PATH || '/opt/node22/lib/node_modules'] }));
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
  const STUB = /const STUB = `([\s\S]*?)`;/.exec(fs.readFileSync(path.join(__dirname, 'test_playwright.js'), 'utf8'))[1];
  await new Promise(r => server.listen(0, r)); const port = server.address().port;
  const browser = await pw.webkit.launch();
  try {
    for (const site of ['fr', 'zh']){
      const tag = `[WebKit Revisão rápida ${site}]`;
      const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 375, height: 800 } });
      const page = await ctx.newPage(); let caiu = false; const errors = [];
      page.on('crash', () => { caiu = true; }); page.on('pageerror', e => errors.push(e.message));
      await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
      await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase|\/shared\/vendor\/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
      await page.route(/\.mp3(\?|$)/, r => r.abort());
      await page.addInitScript(() => { try { sessionStorage.setItem('guest_mode', '1'); localStorage.setItem('ui-language', 'pt-BR'); } catch (e) {} });
      await page.goto(`http://127.0.0.1:${port}/${site}/index.html`);
      await page.waitForFunction(() => typeof STATE !== 'undefined' && STATE.cards && STATE.cards.length > 0, null, { timeout: 30000 });
      await page.evaluate(() => {
        window.maybeShowStreakCelebration = () => {}; HTMLMediaElement.prototype.play = function(){ return Promise.resolve(); };
        if (window.speechSynthesis) speechSynthesis.speak = () => {};
        const rs = window.renderSpeedReview; window.renderSpeedReview = function(){ window.__desenhos = (window.__desenhos || 0) + 1; return rs.apply(this, arguments); };
        window.speedReviewPool = () => projectStudyWordsToA(Object.values(STATE.cards)).slice(0, 12);
        const bo = window.buildSpeedOptions; window.buildSpeedOptions = function(card){ const o = bo.apply(this, arguments); window.__certo = o.indexOf(card); return o; };
        switchTab('review'); openReviewSession('speed'); });
      await page.waitForTimeout(400);
      let desenhos = [];
      for (let k = 0; k < 2 && !caiu; k++){
        try {
          await page.evaluate(() => { const bs = [...document.querySelectorAll('#speed-review-content .speed-option')]; bs[window.__certo === 0 ? 1 : 0].click(); });
          await page.waitForTimeout(1700);
          desenhos.push(await page.evaluate(() => [window.__desenhos, document.querySelectorAll('.speed-hearts .heart-lost').length]));
        } catch (e) { caiu = true; }
      }
      check(`${tag} errar duas vezes não derruba a página`, !caiu, desenhos);
      check(`${tag} a pergunta seguinte chega depois de cada erro e os corações apagam`, desenhos.length === 2 && desenhos[0][0] === 2 && desenhos[1][0] === 3 && desenhos[1][1] === 2, desenhos);
      check(`${tag} sem erro na página`, errors.length === 0, errors);
      await ctx.close().catch(() => {});
    }
  } finally { await browser.close(); server.close(); }
}

(async () => {
  if (process.env.MOTOR === 'webkit') await noWebkit();
  else console.log('  (parte do WebKit não rodou: use MOTOR=webkit e o PLAYWRIGHT_BROWSERS_PATH da skill teste-navegador)');
  console.log(`\nFiltro nas animações (${process.env.MOTOR === 'webkit' ? 'CSS + WebKit' : 'CSS'}): ${passed} passaram, ${failed} falharam`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
