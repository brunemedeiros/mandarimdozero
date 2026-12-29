// Movimento e resposta do Banco de Revisão e da Revisão (Brune, 2026-12-16; prévia aprovada em docs/movimento-banco-revisao-previa.html).
// Confere com os CSS e o JS de produção (shared/): cartões em cascata (40 ms, só os 6 primeiros esperam, 240 ms, sobe 8 px, ease-out),
// botões que encolhem a 96% (120 ms) e voltam em 150 ms sem mola, menus que crescem de 95% em 200 ms e fecham em 150 ms (ease-in),
// "reduzir movimento" sem nada disso, e o giro do cartão do Modo aula como estava (190 + 260 ms).
// Rodar: NODE_PATH=$(npm root -g) node tests/animacoes/test_movimento_banco_revisao.js
const { chromium } = require(require.resolve('playwright', { paths: [process.env.NODE_PATH || '/opt/node22/lib/node_modules'] }));
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const PAGINA = `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="/shared/review-bank.css"><link rel="stylesheet" href="/shared/revisao-cartao-notas.css"><link rel="stylesheet" href="/shared/movimento.css">
</head><body>
<div id="lista"><div class="rb-item">1</div><div class="rb-item">2</div><div class="rb-item">3</div><div class="rb-item">4</div><div class="rb-item">5</div><div class="rb-item">6</div><div class="rb-item">7</div><div class="rb-item">8</div><div class="rb-item">9</div></div>
<div class="grade-buttons"><button class="grade-btn" id="nota" style="width:120px;height:60px">Errei</button></div>
<button class="rb-btn rb-btn-ok" id="rbok" style="width:120px;height:60px">Acertei</button>
<details class="deck-more-menu" id="menu"><summary>⋯</summary><div class="deck-more-menu-list">item</div></details>
<div class="user-dropdown open mov-fantasma" id="fantasma">x</div>
<div class="rb-slide mov-giro-sai" id="sai">a</div><div class="rb-slide mov-giro-chega" id="chega">b</div>
<script src="/shared/movimento.js"></script><script src="/shared/menus.js"></script></body></html>`;
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/t.html'){ res.writeHead(200, { 'content-type': 'text/html' }); return res.end(PAGINA); }
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
let passed = 0, failed = 0;
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x).slice(0, 400) : ''); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const EASE_OUT = 'cubic-bezier(0.32, 0.72, 0, 1)', EASE_IN = 'cubic-bezier(0.55, 0, 1, 0.45)';

(async () => {
  // --- Texto dos arquivos (o que não depende de navegador) ---
  const css = fs.readFileSync(path.join(ROOT, 'shared/movimento.css'), 'utf8');
  const tok = n => { const m = css.match(new RegExp('--' + n + ':\\s*([^;]+);')); return m && m[1].trim(); };
  check('ease-out = cubic-bezier(.32,.72,0,1)', tok('mov-ease-out') === 'cubic-bezier(.32, .72, 0, 1)', tok('mov-ease-out'));
  check('ease-in = cubic-bezier(.55,0,1,.45)', tok('mov-ease-in') === 'cubic-bezier(.55, 0, 1, .45)', tok('mov-ease-in'));
  check('cartão 240 ms, passo 40 ms', tok('mov-cartao') === '240ms' && tok('mov-cartao-passo') === '40ms');
  check('botão: aperta 120 ms, solta 150 ms', tok('mov-aperto') === '120ms' && tok('mov-solta') === '150ms');
  check('menu: abre 200 ms, fecha 150 ms', tok('mov-menu-abre') === '200ms' && tok('mov-menu-fecha') === '150ms');
  check('keyframe do cartão sobe 8 px', /@keyframes mov-cartao\{ from\{ opacity:0; translate:0 8px; \} \}/.test(css));
  check('menu começa em 95% (sem deslocar)', /@keyframes mov-menu-in\{ from\{ opacity:0; scale:\.95; \} \}/.test(css));
  check('giro do cartão do Modo aula ficou como estava (190 + 260 ms)', /\.rb-slide\.mov-giro-sai\{ animation: mov-giro-sai 190ms/.test(css) && /\.rb-slide\.mov-giro-chega\{ animation: mov-giro-chega 260ms/.test(css));
  const js = fs.readFileSync(path.join(ROOT, 'shared/movimento.js'), 'utf8');
  check('Decks da Revisão usam a cascata de cartões', /movCascataPrimeiraVez\('decks', .*movCascataCartoes\)/.test(js));
  const rb = fs.readFileSync(path.join(ROOT, 'shared/review-bank.js'), 'utf8');
  check('Banco: itens do aluno entram em cascata só na 1ª abertura', /movCascataPrimeiraVez\('banco:' \+ RB\.cur, document\.getElementById\('rb-list'\), movCascataCartoes\)/.test(rb));

  await new Promise(r => server.listen(0, r));
  const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch();
  for (const calmo of [false, true]){
    const ctx = await browser.newContext({ viewport: { width: 1000, height: 800 }, reducedMotion: calmo ? 'reduce' : 'no-preference' });
    const page = await ctx.newPage(); const erros = []; page.on('pageerror', e => erros.push(e.message));
    await page.goto(base + '/t.html');
    const tag = calmo ? 'reduzir movimento' : 'normal';

    // Cartões
    const antes = await page.evaluate(() => { document.body.setAttribute('data-x','1'); return movCascataCartoes(document.getElementById('lista')); });
    const info = await page.evaluate(() => [...document.querySelectorAll('#lista .rb-item')].map(e => { const c = getComputedStyle(e); return { cls: e.classList.contains('mov-cartao'), delay: c.animationDelay, dur: c.animationDuration, fn: c.animationTimingFunction, name: c.animationName }; }));
    if (!calmo){
      check(`${tag}: cascata devolve verdadeiro`, antes === true);
      check(`${tag}: os 9 cartões ganham a marca`, info.every(i => i.cls), info.map(i => i.cls));
      check(`${tag}: espera 0, 40, 80, 120, 160 e 200 ms; do 6º em diante 200 ms`, JSON.stringify(info.map(i => i.delay)) === JSON.stringify(['0s', '0.04s', '0.08s', '0.12s', '0.16s', '0.2s', '0.2s', '0.2s', '0.2s']), info.map(i => i.delay));
      check(`${tag}: cada um dura 240 ms com ease-out`, info.every(i => i.dur === '0.24s' && i.fn === EASE_OUT && i.name === 'mov-cartao'), info[0]);
      await sleep(900);
      check(`${tag}: a marca sai depois da entrada`, await page.evaluate(() => !document.querySelector('.mov-cartao')));
    } else {
      check(`${tag}: nada anima (cartões já no estado final)`, info.every(i => i.name === 'none'), info[0]);
    }

    // Botões
    const box = async id => (await page.$('#' + id)).boundingBox();
    for (const id of ['nota', 'rbok']){
      const b = await box(id); const cx = b.x + b.width / 2, cy = b.y + b.height / 2;
      const lido = () => page.evaluate(i => { const c = getComputedStyle(document.getElementById(i)); return { scale: c.scale, tr: c.transitionDuration.split(',')[0].trim(), fn: c.transitionTimingFunction.match(/cubic-bezier\([^)]*\)|ease|linear/)[0] }; }, id);
      await page.mouse.move(cx, cy); await page.mouse.down(); await sleep(400);
      const apertado = await lido();
      if (!calmo){
        check(`${tag}: ${id} encolhe a 96%`, parseFloat(apertado.scale) === .96, apertado);
        check(`${tag}: ${id} aperta em 120 ms com ease-out`, apertado.tr === '0.12s' && apertado.fn === EASE_OUT, apertado);
      } else check(`${tag}: ${id} não encolhe`, apertado.scale === 'none', apertado);
      await page.mouse.up(); await sleep(60);
      const solto = await lido();
      if (!calmo) check(`${tag}: ${id} solta em 150 ms com ease-out`, solto.tr === '0.15s' && solto.fn === EASE_OUT, solto);
      await sleep(400);
      check(`${tag}: ${id} volta a 100%`, (await lido()).scale === 'none' || parseFloat((await lido()).scale) === 1);
    }
    // soltar no meio (amostra sem mola)
    if (!calmo){
      await page.mouse.up(); await sleep(300);
      const b = await box('nota'); await page.mouse.move(b.x + 10, b.y + 10); await page.mouse.down(); await sleep(50);
      const amostras = page.evaluate(() => new Promise(ok => { const v = []; const t0 = performance.now(); const el = document.getElementById('nota');
        const passo = () => { const s = getComputedStyle(el).scale; v.push(s === 'none' ? 1 : parseFloat(s)); if (performance.now() - t0 < 500) requestAnimationFrame(passo); else ok(v); }; requestAnimationFrame(passo); }));
      await sleep(30); await page.mouse.up();
      const v = await amostras;
      check('normal: soltar no meio nunca passa de 100% nem fica abaixo de 96% (sem mola)', v.every(x => x <= 1 && x >= .959), [Math.min(...v), Math.max(...v)]);
      check('normal: soltar no meio acaba em 100%', v[v.length - 1] === 1, v[v.length - 1]);
    }

    // Menu
    await page.evaluate(() => document.getElementById('menu').setAttribute('open', ''));
    // Trava dupla (2026-12-28, igual à de tests/menus-suspensos/): a regra do ⋯ dos Decks usa o TOKEN (texto da regra CSS, não só o número
    // calculado, que já vem resolvido) e o token vale 200/150 ms (conferido acima, no texto de shared/movimento.css).
    const LER = sel => { const el = document.querySelector(sel), c = getComputedStyle(el), anim = c.animationName; let regra = null;
      const tok = n => { const v = getComputedStyle(document.documentElement).getPropertyValue(n).trim(); return v.endsWith('ms') ? parseFloat(v) / 1000 + 's' : v; };
      for (const sh of document.styleSheets) { let rs; try { rs = sh.cssRules; } catch (e) { continue; }
        for (const r of rs) if (r.selectorText && r.style && r.style.animation && r.style.animation.includes(anim)) { try { if (el.matches(r.selectorText)) regra = r.style.animation; } catch (e) {} } }
      return { name: anim, dur: c.animationDuration, fn: c.animationTimingFunction, origem: c.transformOrigin, regra, abre: tok('--mov-menu-abre'), fecha: tok('--mov-menu-fecha') }; };
    const m = await page.evaluate(LER, '#menu .deck-more-menu-list');
    if (!calmo) check(`${tag}: menu abre em 200 ms, de 95%, com ease-out`, m.name === 'mov-menu-in' && m.dur === '0.2s' && m.fn === EASE_OUT, m);
    if (!calmo) check(`${tag}: ⋯ dos Decks abre pelo token --mov-menu-abre`, m.dur === m.abre && /var\(--mov-menu-abre\)/.test(m.regra || ''), m);
    else check(`${tag}: menu sem animação longa`, m.dur === '0.001s' || m.name === 'none', m);
    const f = await page.evaluate(LER, '#fantasma');
    if (!calmo) check(`${tag}: menu fecha em 150 ms com ease-in`, f.name === 'mov-menu-out' && f.dur === '0.15s' && f.fn === EASE_IN, f);
    if (!calmo) check(`${tag}: cópia de saída do menu fecha pelo token --mov-menu-fecha`, f.dur === f.fecha && /var\(--mov-menu-fecha\)/.test(f.regra || ''), f);

    // O ⋯ fecha animado, voltando ao botão (MenusSuspensos.fechar)
    const fe = await page.evaluate(() => new Promise(ok => {
      const m = document.getElementById('menu'); m.open = true; const lista = m.querySelector('.deck-more-menu-list');
      MenusSuspensos.fechar(m);
      const c0 = getComputedStyle(lista);
      const r = { fechando: m.classList.contains('mov-fechando'), abertoLogo: m.open, name: c0.animationName, dur: c0.animationDuration, fn: c0.animationTimingFunction, origem: c0.transformOrigin };
      setTimeout(() => { r.aos60 = m.open; }, 60);
      setTimeout(() => { r.aoFim = m.open; r.limpou = !m.classList.contains('mov-fechando'); ok(r); }, 330);
    }));
    if (!calmo){
      check(`${tag}: ⋯ continua aberto durante a saída e a animação é a de fechar`, fe.fechando && fe.abertoLogo && fe.aos60 === true && fe.name === 'mov-menu-out', fe);
      check(`${tag}: ⋯ fecha em 150 ms com ease-in, voltando ao botão (origem no canto de cima, à direita)`, fe.dur === '0.15s' && fe.fn === EASE_IN && /^\d+(\.\d+)?px 0px$/.test(fe.origem), fe);
      check(`${tag}: ⋯ acaba fechado e sem a marca`, fe.aoFim === false && fe.limpou === true, fe);
    } else check(`${tag}: ⋯ fecha na hora (sem animação)`, fe.abertoLogo === false && fe.fechando === false, fe);

    // Giro do cartão (Modo aula): como estava
    if (!calmo){
      const g = await page.evaluate(() => [getComputedStyle(document.getElementById('sai')).animationDuration, getComputedStyle(document.getElementById('chega')).animationDuration]);
      check('normal: giro do cartão 190 ms para sair e 260 ms para chegar', g[0] === '0.19s' && g[1] === '0.26s', g);
    }
    check(`${tag}: sem erro na página`, erros.length === 0, erros);
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(`Movimento e resposta do Banco e da Revisão: ${passed} passaram, ${failed} falharam`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); server.close(); process.exit(1); });
