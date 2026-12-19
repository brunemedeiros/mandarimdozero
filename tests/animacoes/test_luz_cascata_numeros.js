// Animações de 2026-12-12 (pedido da autora; docs/historico/38-animacoes.md), nos 3 sites, com os arquivos de produção e a rede stubada:
// luz que dá uma volta na borda do botão da faixa da professora, uma vez por dia (nada com "menos movimento");
// (o giro do cartão de virar e a troca da pilha: test_virar_pilha.js)
// cascata só na 1ª abertura da página na visita; números das telas de fim contam subindo sem mudar o texto da página.
// O giro do cartão no Modo aula é conferido em tests/banco-revisao/test_playwright.js.
// Rodar: node tests/animacoes/test_luz_cascata_numeros.js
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
  await page.waitForFunction(() => typeof STATE !== 'undefined' && typeof switchTab === 'function' && typeof movLuzDoDia === 'function', null, { timeout: 20000 });
  await sleep(300);
  return { ctx, page, errors };
}

// Faixa da professora no topo da Revisão, com 3 cartões para hoje (o número vem de classReviewTodayCount).
const FAIXA = (lugar) => {
  window.classReviewTodayCount = () => 3;
  const el = buildClassReviewBanner(lugar === 'estudo' ? 'trail' : 'review');
  const view = document.querySelector('.view.active') || document.body;
  view.prepend(el);
  return !!el;
};

async function site(browser, port, s){
  // 1. Luz na borda: uma volta, uma vez por dia (Estudo e Revisão somados)
  {
    const { ctx, page, errors } = await abrir(browser, port, s);
    await page.evaluate(() => localStorage.removeItem('mov-luz-professora'));
    await page.evaluate(FAIXA, 'revisao');
    await sleep(150);
    const r = await page.evaluate(() => {
      const b = document.querySelector('.crb-cta'), d = new Date();
      const hoje = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      const a = getComputedStyle(b, '::after'); return { luz: b.classList.contains('mov-luz'), anim: a.animationName, tempo: a.animationDelay + ' + ' + a.animationDuration, chave: localStorage.getItem('mov-luz-professora') === hoje };
    });
    check(`${s}: a luz acende no botão da faixa quando ele aparece e grava o dia`, r.luz && r.anim === 'mov-luz-volta' && r.chave, r);
    check(`${s}: a luz dura uma cena (0,15 s de espera + 1,05 s de volta = 1,2 s)`, r.tempo === '0.15s + 1.05s', r.tempo);
    await sleep(2000);
    check(`${s}: a luz some sozinha depois da volta`, await page.evaluate(() => !document.querySelector('.mov-luz')));
    await page.evaluate(() => document.querySelector('.class-review-banner').remove());
    await page.evaluate(FAIXA, 'estudo');
    await sleep(150);
    check(`${s}: no mesmo dia, a faixa do Estudo não acende de novo`, await page.evaluate(() => !document.querySelector('.tc-cta').classList.contains('mov-luz')));
    await page.evaluate(() => { document.querySelector('.tc-teacher').remove(); localStorage.setItem('mov-luz-professora', '2000-01-01'); });
    await page.evaluate(FAIXA, 'estudo');
    await sleep(150);
    check(`${s}: no dia seguinte acende de novo`, await page.evaluate(() => document.querySelector('.tc-cta').classList.contains('mov-luz')));
    check(`${s}: sem erro na página (luz)`, errors.length === 0, errors);
    await ctx.close();
  }
  // 1b. Menos movimento: nem luz, nem dia gasto
  {
    const { ctx, page } = await abrir(browser, port, s, { reduce: true });
    await page.evaluate(() => localStorage.removeItem('mov-luz-professora'));
    await page.evaluate(FAIXA, 'revisao');
    await sleep(150);
    check(`${s}: com menos movimento, nada de luz e o dia não é gasto`, await page.evaluate(() => !document.querySelector('.mov-luz') && !localStorage.getItem('mov-luz-professora')));
    await ctx.close();
  }

  // 2. Cascata: 1ª abertura da página na visita; na volta, só o esmaecer de sempre
  {
    const { ctx, page, errors } = await abrir(browser, port, s);
    const destino = s === 'pt' ? 'review' : 'progress';
    const r1 = await page.evaluate((aba) => new Promise(ok => { switchTab(aba); requestAnimationFrame(() => requestAnimationFrame(() => ok(document.querySelectorAll(`#view-${aba} .mov-cascata`).length))); }), destino);
    check(`${s}: 1ª abertura de "${destino}": os blocos entram em cascata`, r1 >= 2, r1);
    const atrasos = await page.evaluate((aba) => [...document.querySelectorAll(`#view-${aba} .mov-cascata`)].map(e => getComputedStyle(e).animationDelay), destino);
    check(`${s}: cada bloco espera um pouco mais que o anterior (45 ms)`, atrasos[0] === '0s' && atrasos[1] === '0.045s', atrasos);
    await sleep(900);
    check(`${s}: a marca da cascata sai depois da entrada`, await page.evaluate(() => !document.querySelector('.mov-cascata')));
    await page.evaluate(() => switchTab('settings'));
    const r2 = await page.evaluate((aba) => new Promise(ok => { switchTab(aba); requestAnimationFrame(() => requestAnimationFrame(() => ok(document.querySelectorAll(`#view-${aba} .mov-cascata`).length))); }), destino);
    check(`${s}: voltar à mesma página não repete a cascata`, r2 === 0, r2);
    check(`${s}: sem erro na página (cascata)`, errors.length === 0, errors);
    await ctx.close();
  }
  {
    const { ctx, page } = await abrir(browser, port, s, { reduce: true });
    const n = await page.evaluate(() => new Promise(ok => { switchTab('review'); requestAnimationFrame(() => requestAnimationFrame(() => ok(document.querySelectorAll('.mov-cascata').length))); }));
    check(`${s}: com menos movimento, nada de cascata`, n === 0, n);
    await ctx.close();
  }

  // 3. Números que contam subindo
  {
    const { ctx, page, errors } = await abrir(browser, port, s);
    await page.evaluate(() => {
      const d = document.createElement('div');
      d.className = 'lesson-complete-stats'; d.id = 'teste-numeros';
      d.innerHTML = ['24', '+35 XP', '92%', '1.234', '3,5', 'Sem número'].map(v => `<div class="lc-stat"><div class="lc-stat-value">${v}</div></div>`).join('');
      document.querySelector('.view.active').prepend(d);
    });
    await sleep(50);
    const r = await page.evaluate(() => [...document.querySelectorAll('#teste-numeros .lc-stat-value')].map(e => ({ t: e.textContent, it: e.innerText, num: !!e.querySelector('.mov-num'), alvo: (e.querySelector('.mov-num') || { style: { getPropertyValue: () => '' } }).style.getPropertyValue('--mov-alvo') })));
    check(`${s}: o texto da página continua o valor final (leitor de tela e testes)`, r.map(x => x.t).join('|') === '24|+35 XP|92%|1.234|3,5|Sem número' && r[1].it.replace(/\s/g, '') === '+35XP', r);
    check(`${s}: inteiros simples contam (24, +35 XP, 92%)`, r[0].num && r[1].num && r[2].num && r[0].alvo === '24' && r[1].alvo === '35' && r[2].alvo === '92', r);
    // Desde a 4ª leva (2026-12-12, "Aprovo tudo" da autora) o número com milhar também conta (o desenho anda pelo JavaScript, com o ponto).
    check(`${s}: milhar conta (1.234), decimal e texto ficam parados`, r[3].num && r[3].alvo === '1234' && !r[4].num && !r[5].num, r);
    await sleep(350);
    const meio = await page.evaluate(() => Number(getComputedStyle(document.querySelector('#teste-numeros .mov-num'), '::before').getPropertyValue('--mov-n')));
    check(`${s}: no meio da animação o número desenhado está entre 0 e o valor`, meio > 0 && meio < 24, meio);
    await sleep(1200);
    const fim = await page.evaluate(() => [...document.querySelectorAll('#teste-numeros .mov-num')].map(e => Number(getComputedStyle(e, '::before').getPropertyValue('--mov-n'))));
    check(`${s}: no fim o número desenhado é o valor`, fim.slice(0, 3).join() === '24,35,92', fim);
    const milhar = await page.evaluate(() => { const e = document.querySelectorAll('#teste-numeros .mov-num')[3]; return { ver: e.dataset.movVer, js: e.classList.contains('mov-num-js'), texto: e.closest('.lc-stat-value').textContent }; });
    check(`${s}: milhar termina desenhado com o ponto (1.234) e o texto não muda`, milhar.ver === '1.234' && milhar.js && milhar.texto === '1.234', milhar);
    check(`${s}: sem erro na página (números)`, errors.length === 0, errors);
    await ctx.close();
  }
  {
    const { ctx, page } = await abrir(browser, port, s, { reduce: true });
    await page.evaluate(() => { const d = document.createElement('div'); d.className = 'lesson-complete-stats'; d.innerHTML = '<div class="lc-stat"><div class="lc-stat-value">24</div></div>'; document.body.append(d); });
    await sleep(50);
    check(`${s}: com menos movimento, o número fica parado (sem contador)`, await page.evaluate(() => !document.querySelector('.mov-num')));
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
  console.log(`\nAnimações (luz, cascata, números): ${passed} passaram, ${failed} falharam`);
  process.exit(failed ? 1 : 0);
})();
