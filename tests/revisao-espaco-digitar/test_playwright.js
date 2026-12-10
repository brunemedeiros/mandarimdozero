// Revisão, cartão de digitar: a caixa de responder não pode colar na borda do cartão nem passar por cima dela (pedido da autora,
// 2026-12-10; regra `.flashcard + .cloze-type-wrap` em shared/revisao-decks.css). fr, zh e pt, celular e computador.
// Rodar: node tests/revisao-espaco-digitar/test_playwright.js   (SHOTS=dir para salvar capturas do celular)
const { chromium } = require(require.resolve('playwright', { paths: [process.env.NODE_PATH || '/opt/node22/lib/node_modules'] }));
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..'), OUT = process.env.SHOTS || '';
let passed = 0, failed = 0;
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x) : ''); } };
const STUB = /const STUB = `([\s\S]*?)`;/.exec(fs.readFileSync(path.join(ROOT, 'tests/fase-i/test_playwright.js'), 'utf8'))[1];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const port = server.address().port;
  const browser = await chromium.launch();
  for (const lang of ['fr', 'zh', 'pt']) for (const w of [390, 1200]) {
    const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: w, height: 900 }, colorScheme: 'dark' });
    const page = await ctx.newPage();
    await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
    await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase|\/shared\/vendor\/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    await page.addInitScript((ui) => { try { sessionStorage.setItem('guest_mode', '1'); localStorage.setItem('ui-language', ui); } catch (e) {} }, lang === 'pt' ? 'en' : 'pt-BR');
    await page.goto(`http://127.0.0.1:${port}/${lang}/index.html`);
    await page.waitForFunction(() => typeof STATE !== 'undefined' && STATE.cards && typeof buildEngineCardsFromRow === 'function', null, { timeout: 20000 });
    await page.waitForTimeout(800);
    const r = await page.evaluate((lang) => {
      saveState = async () => {}; CLASS_ACTIVE_TEACHER_ID = 'A';
      const t = lang === 'zh' ? 'zh' : lang;
      const f = (id, l, role, v) => ({ id, lang: l, role, content: { value: v }, audio: null, image: null, pinyinFieldId: null });
      const row = { id: 990, teacher_id: 'A', student_id: 'S1', language_app_key: APP_KEY, status: 'active', revision: 0, note: '', tags: [], deck_id: null, card_generation_mode: 'type_answer',
        fields: [f('p', lang === 'pt' ? 'en' : 'pt', 'prompt', 'bus'), f('a', t, 'answer', lang === 'zh' ? '公共汽车' : 'ônibus')] };
      buildEngineCardsFromRow(row, { origin: 'teacher', appKey: APP_KEY, idPrefix: 't' }).forEach(c => STATE.cards.push(c));
      const past = Date.now() - 86400000;
      STATE.cards.filter(c => c.origin === 'teacher').forEach(c => Object.assign(c, { state: 'review', reps: 3, stability: 6, difficulty: 5, lastReview: past - 6 * 864e5, due: past, interval: 6 }));
      switchTab('review'); startClassReviewSession();
      return true;
    }, lang);
    await page.waitForSelector('#cloze-review-input', { timeout: 5000 }).catch(() => {}); await page.waitForTimeout(2000);
    const m = await page.evaluate(() => { const c = document.getElementById('flashcard'), w = document.querySelector('.cloze-type-wrap');
      if (!c || !w) return null; const cs=getComputedStyle(c), ws=getComputedStyle(w), inp=w.querySelector('input'), is=getComputedStyle(inp), par=getComputedStyle(c.parentElement); return { gap: Math.round(w.getBoundingClientRect().top - c.getBoundingClientRect().bottom), cardMB: cs.marginBottom, cardTransform: cs.transform, wrapMT: ws.marginTop, inpMT: is.marginTop, parent: c.parentElement.id+'.'+c.parentElement.className, parGap: par.gap, parDisplay: par.display, inpTop: Math.round(inp.getBoundingClientRect().top - c.getBoundingClientRect().bottom) }; });
    check(`${lang} ${w}: espaço de pelo menos 12 px entre o cartão e a caixa de digitar`, m && m.gap >= 12, m);
    if (OUT && w === 390) await page.screenshot({ path: `${OUT}/${lang}-${w}.png` });
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(`espaço cartão x caixa de digitar: ${passed}/${passed + failed} checks`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
