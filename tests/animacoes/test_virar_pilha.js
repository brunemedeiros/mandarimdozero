// Animações de 2026-12-12, 4ª leva (autora: "Aprovo tudo"; docs/historico/38-animacoes.md), nos 3 sites, com os arquivos de produção e a rede stubada:
// - cartão de virar da Revisão da aluna: o verso entra na página NA HORA (teclado, testes e leitor de tela não esperam); uma cópia da frente
//   (mov-vira-fantasma, inert, sem id) gira para fora por cima e some; o verso ganha mov-vira-chega e a classe virado (resposta em destaque);
// - depois da nota, o cartão sai da pilha: cópia do cartão avaliado (mov-pilha-fantasma) por cima do novo, que ganha mov-pilha-chega;
// - com "menos movimento" nenhuma cópia aparece;
// - números do Progresso contam ao abrir a página.
// Rodar: node tests/animacoes/test_virar_pilha.js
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
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function abrir(browser, port, site, { width = 390, reduce = false } = {}){
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width, height: 844 }, reducedMotion: reduce ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase|\/shared\/vendor\/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await page.addInitScript(() => { try { sessionStorage.setItem('guest_mode', '1'); localStorage.setItem('ui-language', 'pt-BR'); } catch (e) {} });
  await page.goto(`http://127.0.0.1:${port}/${site}/index.html`);
  await page.waitForFunction(() => typeof STATE !== 'undefined' && typeof switchTab === 'function' && typeof buildEngineCardsFromRow === 'function' && typeof movPilhaGuardar === 'function', null, { timeout: 20000 });
  await sleep(300);
  return { ctx, page, errors };
}

// Dois cartões "Meus cartões" do tipo de virar (mesmo caminho da Revisão: buildEngineCardsFromRow), sessão aberta no 1º.
function abrirRevisao(){
  const zh = APP_KEY === 'mandarim';
  const fld = (id, l, v, extra) => Object.assign({ id, lang: l, role: null, content: { value: v }, audio: null, image: null, pinyinFieldId: null }, extra || {});
  const L = (typeof LANG_HOOKS !== 'undefined' && LANG_HOOKS.studyLang) || (zh ? 'zh' : APP_KEY === 'portugues' ? 'pt' : 'fr');
  const mk = (n, st, tr) => buildEngineCardsFromRow({ id: n, language_app_key: APP_KEY,
    fields: zh ? [fld('h', 'zh', st, { pinyinFieldId: 'p' }), fld('p', 'zh-pinyin', 'nǐ hǎo'), fld('t', 'pt-BR', tr)] : [fld('s', L, st), fld('t', 'pt-BR', tr)],
    card_generation_mode: 'normal', status: 'active', revision: 0 }, { origin: 'self', appKey: APP_KEY, idPrefix: 's' })[0];
  const a = mk(901, zh ? '你好' : 'marchander', 'pechinchar'), b = mk(902, zh ? '谢谢' : 'flâner', 'passear sem pressa');
  switchTab('review');
  document.getElementById('review-mode-select-wrap').style.display = 'none';
  document.getElementById('review-session-wrap').style.display = 'block';
  document.getElementById('review-content').style.display = 'block';
  STATE.reviewActiveMode = 'flashcard'; STATE.reviewQueue = [a, b]; STATE.reviewIndex = 0; STATE.reviewCardState = null;
  renderReviewViewInner();
}

async function site(browser, port, s){
  {
    const { ctx, page, errors } = await abrir(browser, port, s);
    await page.evaluate(abrirRevisao);
    await sleep(500);
    // Toque no cartão: o verso já está na página no mesmo instante.
    const r = await page.evaluate(() => {
      document.getElementById('flashcard').click();
      const f = document.getElementById('flashcard'), g = document.querySelector('#review-content .mov-vira-fantasma');
      return { botoes: document.querySelectorAll('.grade-btn').length, virado: f.classList.contains('virado'), chega: f.classList.contains('mov-vira-chega'),
        fantasma: !!g, inerte: !!g && g.hasAttribute('inert') && g.getAttribute('aria-hidden') === 'true', semId: !!g && !g.id && !g.querySelector('[id]'),
        frente: !!g && !g.querySelector('.divider-line'), umFlashcard: document.querySelectorAll('#flashcard').length === 1 };
    });
    check(`${s}: tocar mostra o verso na hora (4 botões de nota, classe virado)`, r.botoes === 4 && r.virado, r);
    check(`${s}: a frente gira por cima numa cópia inerte, sem id e sem o verso`, r.fantasma && r.inerte && r.semId && r.frente && r.umFlashcard, r);
    check(`${s}: o verso chega com a outra meia volta (mov-vira-chega)`, r.chega, r);
    await sleep(700);
    check(`${s}: a cópia da frente some sozinha`, await page.evaluate(() => !document.querySelector('.mov-vira-fantasma') && !document.getElementById('flashcard').classList.contains('mov-vira-chega')));
    const tam = await page.evaluate(() => { const f = document.querySelector('#flashcard.virado'), tr = f.querySelector('.divider-line ~ .flashcard-trans'); return tr ? parseFloat(getComputedStyle(tr).fontSize) : null; });
    check(`${s}: no verso a resposta fica em destaque (tradução maior que 16 px)`, tam === null || tam > 16, tam);
    // Nota: o cartão avaliado sai da pilha por cima do próximo.
    const p = await page.evaluate(() => {
      document.querySelector('.grade-btn[data-grade="2"]').click();
      const f = document.getElementById('flashcard'), g = document.querySelector('#review-content .mov-pilha-fantasma');
      return { indice: STATE.reviewIndex, chega: !!f && f.classList.contains('mov-pilha-chega'), entrar: !!f && f.classList.contains('mov-entrar'), fantasma: !!g,
        inerte: !!g && g.hasAttribute('inert'), semId: !!g && !g.id && !g.querySelector('[id]'), copiaDoAvaliado: !!g && g.classList.contains('virado'),
        anim: g ? getComputedStyle(g).animationName : '', pos: g ? getComputedStyle(g).position : '' };
    });
    check(`${s}: depois da nota o próximo cartão chega com a troca da pilha (e não com a entrada comum)`, p.indice === 1 && p.chega && !p.entrar, p);
    check(`${s}: a cópia do cartão avaliado desliza por cima (inerte, sem id, absoluta)`, p.fantasma && p.inerte && p.semId && p.copiaDoAvaliado && p.anim === 'mov-pilha-sai' && p.pos === 'absolute', p);
    await sleep(700);
    check(`${s}: a cópia some sozinha e o cartão novo fica sem a classe`, await page.evaluate(() => !document.querySelector('.mov-pilha-fantasma') && !document.getElementById('flashcard').classList.contains('mov-pilha-chega')));
    check(`${s}: sem rolagem horizontal em 390 px`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    // Progresso: os números contam ao abrir a página.
    await page.evaluate(() => switchTab('progress'));
    await sleep(50);
    const prog = await page.evaluate(() => [...document.querySelectorAll('#view-progress .stat-card .num')].map(e => ({ t: e.textContent, num: !!e.querySelector('.mov-num') })));
    // O /pt ainda não tem trilha nem Progresso (docs/i18n/pt-sem-trilha-plano.md): sem números, nada a conferir.
    if (s !== 'pt' || prog.length) check(`${s}: números do Progresso contam ao abrir (texto continua o valor)`, prog.length > 3 && prog.some(x => x.num) && prog.every(x => /\d/.test(x.t)), prog);
    check(`${s}: sem erro na página`, errors.length === 0, errors);
    await ctx.close();
  }
  {
    const { ctx, page, errors } = await abrir(browser, port, s, { reduce: true });
    await page.evaluate(abrirRevisao);
    await sleep(400);
    const r = await page.evaluate(() => {
      document.getElementById('flashcard').click();
      const vira = !!document.querySelector('.mov-vira-fantasma');
      document.querySelector('.grade-btn[data-grade="2"]').click();
      return { vira, pilha: !!document.querySelector('.mov-pilha-fantasma'), indice: STATE.reviewIndex };
    });
    check(`${s}: com menos movimento, nenhuma cópia gira nem desliza (e a Revisão anda igual)`, !r.vira && !r.pilha && r.indice === 1, r);
    check(`${s}: sem erro na página (menos movimento)`, errors.length === 0, errors);
    await ctx.close();
  }
}

(async () => {
  await new Promise(r => server.listen(0, r));
  const port = server.address().port;
  const browser = await chromium.launch();
  try { for (const s of ['fr', 'zh', 'pt']) await site(browser, port, s); }
  catch (e) { failed++; console.log('  ERRO:', e.message); }
  await browser.close(); server.close();
  console.log(`\nAnimações (virar e pilha): ${passed} passaram, ${failed} falharam`);
  process.exit(failed ? 1 : 0);
})();
