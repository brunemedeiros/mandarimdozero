// Quadro de escrever o hanzi (zh): o desenho do Hanzi Writer tem de caber no quadro em qualquer tela.
// Erro de 2026-12-19: o desenho era criado com 220px fixos e, no celular, o quadro tem 180px (`.hanzi-write-target`
// em zh/index.html), então o guia passava da borda. Agora o tamanho vem do próprio quadro (renderHanziWriteCard, zh/app.js).
// P-209 (2026-12-22): girar o celular com o exercício aberto também ajusta o desenho (updateDimensions, sem recriar).
// O Hanzi Writer de verdade vem de um CDN (sem rede no teste): um substituto registra o tamanho pedido e desenha um <svg> dele.
// Rodar: node tests/hanzi-escrever/test_quadro_playwright.js
const { chromium } = require(require.resolve('playwright', { paths: [process.env.NODE_PATH || '/opt/node22/lib/node_modules'] }));
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
const STUB = `(function(){const b=()=>new Proxy({}, {get(_,p){if(p==='then')return (ok)=>Promise.resolve({data:[],error:null}).then(ok);return ()=>b();}});
const c={auth:{getSession:async()=>({data:{session:null}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),signOut:async()=>({})},from:()=>b(),rpc:async()=>({data:null,error:null}),channel:()=>({on(){return this;},subscribe(){return this;}}),storage:{from:()=>({upload:async()=>({}),getPublicUrl:()=>({data:{publicUrl:''}}),remove:async()=>({})})},functions:{invoke:async()=>({data:null,error:null})}};
window.supabase={createClient:()=>c};})();`;
let passed = 0, failed = 0;
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x).slice(0, 300) : ''); } };
const TELAS = [
  { nome: 'iPhone SE', width: 375, height: 667 },
  { nome: 'iPhone 16 Pro Max', width: 440, height: 956 },
  { nome: 'computador', width: 1280, height: 800 },
];
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const port = server.address().port;
  const browser = await chromium.launch();
  for (const tela of TELAS){
    const ctx = await browser.newContext({ viewport: { width: tela.width, height: tela.height }, serviceWorkers: 'block' });
    const page = await ctx.newPage(); const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
    await page.route(/\/shared\/vendor\/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    await page.addInitScript(() => {
      try { sessionStorage.setItem('guest_mode', '1'); } catch (e) {}
      const noop = () => new Proxy(function(){}, { get: (_, p) => p === 'then' ? undefined : noop(), apply: () => Promise.resolve() });
      window.HanziWriter = { create(id, ch, opts){
        window.__hwOpts = opts;
        const el = document.getElementById(id);
        el.insertAdjacentHTML('beforeend', `<svg width="${opts.width}" height="${opts.height}"></svg>`);
        window.__hwCriados = (window.__hwCriados || 0) + 1;
        const svg = el.querySelector('svg');
        const w = noop();
        // Mesma assinatura do Hanzi Writer 3.5: redesenha no tamanho novo sem recriar (o quiz continua).
        return new Proxy(w, { get: (alvo, p) => p === 'updateDimensions'
          ? (o) => { window.__hwOpts = Object.assign({}, window.__hwOpts, o); svg.setAttribute('width', o.width); svg.setAttribute('height', o.height); window.__hwRedim = (window.__hwRedim || 0) + 1; }
          : alvo[p] });
      } };
    });
    await page.goto(`http://127.0.0.1:${port}/zh/index.html`);
    await page.waitForFunction(() => typeof STATE !== 'undefined' && STATE.cards && STATE.cards.length > 0 && CURRENT_USER === false, null, { timeout: 20000 });
    await page.evaluate(() => { switchTab('hanzi'); openHanziLesson(0); HANZI_STUDY_STATE.charSubPhase = 'write'; renderHanziStudyStep(); });
    await page.waitForSelector('#hanzi-write-target svg', { timeout: 10000 });
    const m = await page.evaluate(() => {
      const box = document.getElementById('hanzi-write-target');
      const svg = box.querySelector('svg');
      const b = box.getBoundingClientRect(), s = svg.getBoundingClientRect();
      return { quadro: box.offsetWidth, interno: box.clientWidth, desenho: window.__hwOpts.width, alto: window.__hwOpts.height, padding: window.__hwOpts.padding,
        cabe: s.left >= b.left - 0.5 && s.top >= b.top - 0.5 && s.right <= b.right + 0.5 && s.bottom <= b.bottom + 0.5 };
    });
    check(`${tela.nome}: desenho do tamanho do quadro (${m.desenho} x ${m.interno})`, m.desenho === m.interno && m.alto === m.interno, m);
    check(`${tela.nome}: desenho dentro do quadro`, m.cabe, m);
    check(`${tela.nome}: margem do guia proporcional`, m.padding >= 10 && m.padding <= 14, m);
    if (tela.width <= 560) check(`${tela.nome}: quadro menor no celular`, m.quadro === 180, m);
    else check(`${tela.nome}: quadro de 220px no computador`, m.quadro === 220, m);
    // Girar o celular / mudar a largura da janela com o exercício aberto (P-209): o desenho acompanha o quadro, sem recriar.
    const outra = tela.width <= 560 ? { width: 900, height: 600 } : { width: 375, height: 667 };
    await page.setViewportSize(outra);
    await page.waitForFunction(() => (window.__hwRedim || 0) > 0, null, { timeout: 3000 }).catch(() => {});
    const g = await page.evaluate(() => {
      const box = document.getElementById('hanzi-write-target'), svg = box.querySelector('svg');
      const b = box.getBoundingClientRect(), s = svg.getBoundingClientRect();
      return { interno: box.clientWidth, desenho: window.__hwOpts.width, criados: window.__hwCriados, redim: window.__hwRedim || 0,
        cabe: s.left >= b.left - 0.5 && s.top >= b.top - 0.5 && s.right <= b.right + 0.5 && s.bottom <= b.bottom + 0.5 };
    });
    check(`${tela.nome}: ao mudar a largura, o desenho acompanha o quadro (${g.desenho} x ${g.interno})`, g.desenho === g.interno && g.cabe && g.redim >= 1, g);
    check(`${tela.nome}: ao mudar a largura, o exercício não é recriado (traços feitos ficam)`, g.criados === 1, g);
    check(`${tela.nome}: sem erros`, errors.length === 0, errors);
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(`${passed} ok, ${failed} falhas`); process.exit(failed ? 1 : 0);
})();
