// Etapa 4 da abertura mais leve (2026-12-09, docs/historico/41-abertura-mais-leve.md): o Hanzi Writer (ordem dos traços do zh) saiu do
// <head> e é baixado só na hora do uso (carregarHanziWriter, zh/app.js), com o mesmo lacre SRI. Confere: a abertura não pede a
// biblioteca; sem internet a janela ✍️ mostra o aviso de sempre e o passo "Escrever" deixa seguir em frente; com internet a janela
// desenha os caracteres e o passo "Escrever" mostra o quadro; baixa uma vez só; fechar a janela enquanto chega não desenha nada.
// Precisa de acesso ao cdn.jsdelivr.net (a biblioteca de verdade, conferida pelo lacre). Rodar: node tests/abertura-hanzi/test_playwright.js
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const types = { '.js':'application/javascript', '.css':'text/css', '.html':'text/html', '.svg':'image/svg+xml', '.png':'image/png', '.woff2':'font/woff2', '.json':'application/json' };
const STUB = `(function(){ const pend = () => new Promise(()=>{}); const mk = () => new Proxy(function(){}, { get: (t,k) => k==='then' ? undefined : mk(), apply: () => pend() }); window.supabase = { createClient: () => mk() }; })();`;
let n = 0, fails = 0; const ok = (c, m, x) => { n++; if (!c) { fails++; console.log('  FALHOU:', m, x !== undefined ? JSON.stringify(x) : ''); } };
const LIB = /hanzi-writer@3\.5\.0\/dist\/hanzi-writer\.min\.js/;
(async () => {
  const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html';
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
  const port = srv.address().port; const b = await chromium.launch();
  async function abrir(){
    const ctx = await b.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block' }); const p = await ctx.newPage();
    const st = { rede: 'ok', atraso: 0, pedidos: [], errs: [] };
    p.on('request', r => { if (LIB.test(r.url())) st.pedidos.push(r.url()); });
    p.on('pageerror', e => st.errs.push(e.message));
    await p.route(/supabase\.co|googletagmanager/, r => r.abort());
    await p.route(/cdn\.jsdelivr\.net/, async r => { if (st.rede !== 'ok') return r.abort(); if (st.atraso) await new Promise(z => setTimeout(z, st.atraso)); return r.continue(); });
    await p.route(/vendor\/supabase-js[^/]*\/supabase\.js/, r => r.fulfill({ contentType: 'application/javascript', body: STUB }));
    await p.goto(`http://localhost:${port}/zh/index.html`, { waitUntil: 'load' });
    await p.waitForFunction(() => typeof carregarHanziWriter === 'function' && typeof openStrokeModal === 'function');
    return { ctx, p, st };
  }
  const corpo = p => p.evaluate(() => document.getElementById('stroke-modal-body').innerHTML);

  // 1) abertura, sem internet, com internet, uma vez só
  { const { ctx, p, st } = await abrir();
    ok(st.pedidos.length === 0, 'a abertura não baixa o Hanzi Writer', st.pedidos);
    ok(await p.evaluate(() => typeof HanziWriter === 'undefined'), 'antes de usar, HanziWriter não existe');
    ok(await p.evaluate(() => !document.querySelector('script[src*="hanzi-writer"]')), 'o <head> não tem mais o <script> do Hanzi Writer');
    st.rede = 'off';
    await p.evaluate(() => openStrokeModal('你好'));
    ok(/stroke-unavailable/.test(await corpo(p)) && (await corpo(p)).includes(await p.evaluate(() => t('zh.stroke.loadFailed'))), 'sem internet: a janela mostra o aviso de sempre', await corpo(p));
    ok(await p.evaluate(() => document.getElementById('stroke-modal').style.display === 'flex'), 'sem internet: a janela fica aberta');
    st.rede = 'ok'; st.atraso = 600;
    const abrindo = p.evaluate(() => openStrokeModal('你好'));
    await p.waitForTimeout(200);
    ok((await corpo(p)).includes(await p.evaluate(() => t('loading.strokes'))), 'enquanto chega: "Carregando a ordem dos traços..."', await corpo(p));
    await abrindo;
    ok(await p.evaluate(() => typeof HanziWriter === 'function'), 'com internet: HanziWriter existe (lacre aceito)');
    ok(await p.evaluate(() => document.querySelectorAll('#stroke-modal-body .stroke-char-target').length === 2), 'com internet: um quadro por caractere (你好 = 2)');
    await p.waitForFunction(() => document.querySelectorAll('#stroke-modal-body .stroke-char-target svg').length === 2, null, { timeout: 15000 }).then(() => ok(true), () => ok(false, 'os dois caracteres ganham desenho (svg)'));
    const antes = st.pedidos.length;
    await p.evaluate(() => { document.getElementById('stroke-modal-close').click(); return openStrokeModal('好'); });
    ok(st.pedidos.length === antes, 'abrir de novo não baixa outra vez', st.pedidos);
    ok(st.pedidos.filter(u => LIB.test(u)).length === 2, 'pedidos: 1 que falhou sem internet + 1 que chegou', st.pedidos);
    ok(st.errs.length === 0, 'sem erro de página', st.errs);
    await ctx.close(); }

  // 2) fechar a janela enquanto a biblioteca chega: não desenha nada por cima
  { const { ctx, p, st } = await abrir();
    st.atraso = 800;
    const abrindo = p.evaluate(() => openStrokeModal('你'));
    await p.waitForTimeout(200);
    await p.evaluate(() => document.getElementById('stroke-modal-close').click());
    await abrindo;
    ok(await p.evaluate(() => !document.querySelector('#stroke-modal-body .stroke-char-target')), 'fechou antes de chegar: nada é desenhado');
    st.atraso = 0;
    await p.evaluate(() => openStrokeModal('你'));
    ok(await p.evaluate(() => document.querySelectorAll('#stroke-modal-body .stroke-char-target').length === 1), 'reabrir depois desenha normalmente');
    ok(st.errs.length === 0, 'sem erro de página (fechar no meio)', st.errs);
    await ctx.close(); }

  // 3) passo "Escrever" da lição de hanzi
  const montar = p => p.evaluate(() => {
    const box = document.createElement('div'); box.id = 'teste-escrever'; const btn = document.createElement('button'); btn.id = 'teste-next';
    document.body.append(box, btn);
    renderHanziWriteCard({ char: '你', pinyin: 'nǐ', meaning: 'você', radicals: [] }, box, btn);
  });
  { const { ctx, p, st } = await abrir();
    st.rede = 'off';
    await montar(p);
    await p.waitForFunction(() => /stroke-unavailable/.test(document.getElementById('hanzi-write-target').innerHTML));
    ok(await p.evaluate(() => document.getElementById('hanzi-write-target').textContent.includes(t('zh.hanzi.writerNotLoaded'))), 'Escrever sem internet: aviso de sempre');
    ok(await p.evaluate(() => { const b = document.getElementById('teste-next'); return b.style.display === 'flex' && b.textContent === t('common.continueArrow'); }), 'Escrever sem internet: botão Continuar aparece (não trava a lição)');
    await p.evaluate(() => { document.getElementById('teste-escrever').remove(); document.getElementById('teste-next').remove(); });
    st.rede = 'ok';
    await montar(p);
    await p.waitForFunction(() => !!document.querySelector('#hanzi-write-target svg'), null, { timeout: 15000 }).then(() => ok(true), () => ok(false, 'Escrever com internet: quadro de desenho aparece'));
    ok(await p.evaluate(() => document.getElementById('teste-next').style.display === 'none'), 'Escrever com internet: avança sozinho ao completar (sem botão)');
    ok(await p.evaluate(() => !!HANZI_STUDY_STATE.writerInstance), 'Escrever com internet: o desenho fica ligado à lição');
    ok(st.errs.length === 0, 'sem erro de página (Escrever)', st.errs);
    await ctx.close(); }

  // 4) passo "Ver" já pede a biblioteca (o "Escrever" abre pronto)
  { const { ctx, p, st } = await abrir();
    await p.evaluate(() => { const box = document.createElement('div'); const btn = document.createElement('button'); document.body.append(box, btn);
      renderHanziViewCard({ char: '你', pinyin: 'nǐ', meaning: 'você', radicals: [] }, box, btn); });
    await p.waitForFunction(() => typeof HanziWriter === 'function', null, { timeout: 15000 }).then(() => ok(true), () => ok(false, 'passo Ver já baixa a biblioteca'));
    ok(st.pedidos.length === 1, 'passo Ver: um pedido só', st.pedidos);
    ok(st.errs.length === 0, 'sem erro de página (Ver)', st.errs);
    await ctx.close(); }

  await b.close(); srv.close();
  console.log(`abertura-hanzi: ${n - fails}/${n} ok`); process.exit(fails ? 1 : 0);
})();
