// P-148 no navegador: corrigir a nota para Errei (pelo "‹ Voltar") num cartão de OUTRA categoria não o põe no fim da fila da categoria atual;
// o controle confirma que, na mesma categoria, o cartão continua voltando ao fim da fila. fr, claro 1200 e escuro 390.
// Rodar: node tests/banco-revisao/test_p148_categoria.js   (SHOTS=dir para salvar prints)
const { chromium } = require(require.resolve('playwright', { paths: [process.env.NODE_PATH || '/opt/node22/lib/node_modules'] }));
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..'), SHOTS = process.env.SHOTS || '';
const STUB = /const STUB = `([\s\S]*?)`;/.exec(fs.readFileSync(path.join(ROOT, 'tests/fase-i/test_playwright.js'), 'utf8'))[1];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
let passed = 0, failed = 0;
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x) : ''); } };
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const port = server.address().port;
  const browser = await chromium.launch(); const errors = [];
  for (const [lang, theme, width] of [['fr', 'light', 1200], ['fr', 'dark', 390]]) {
    const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width, height: 900 }, colorScheme: theme });
    const page = await ctx.newPage(); page.on('pageerror', e => errors.push(`${lang}-${theme}-${width}: ${e.message + ' @ ' + (e.stack||'').split('\n').slice(1,3).join('|')}`));
    await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
    await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase|\/shared\/vendor\/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    await page.addInitScript(() => { try { sessionStorage.setItem('guest_mode', '1'); } catch (e) {} });
    await page.goto(`http://127.0.0.1:${port}/${lang}/index.html`);
    await page.waitForFunction(() => typeof STATE !== 'undefined' && STATE.cards && STATE.cards.length > 0, null, { timeout: 15000 });
    const L = (n, c, x) => check(`${lang}-${theme}-${width} ${n}`, c, x);
    const ev = (fn, a) => page.evaluate(fn, a);
    const shot = async (name) => { if (SHOTS){ await page.waitForTimeout(300); await page.screenshot({ path: `${SHOTS}/${lang}-${theme}-${width}-${name}.png` }); } };
    await ev(([lang, theme]) => {
      document.documentElement.setAttribute('data-theme', theme);
      saveState = async () => {}; CLASS_ACTIVE_TEACHER_ID = 'A';
      // P-074/P-075: o fluxo lê o progresso e confere no servidor; aqui o servidor é simulado (cartões montados na mão)
      bankProgressReload = async () => new Set(); bankProgressVerifySaved = async () => true;
    }, [lang, theme]);
    // sem cartões da professora: nenhuma faixa
    await ev(() => { switchTab('review'); });
    await page.waitForTimeout(300);
    L('Revisão sem cartões da professora: nenhuma faixa', await ev(() => !document.getElementById('class-review-banner')));
    await ev(() => { switchTab('path'); });
    await page.waitForTimeout(300);
    L('Estudo sem cartões da professora: sem linha dupla e sem caixa extra', await ev(() => !document.querySelector('.trail-continue-row') && !document.querySelector('.tc-teacher')));
    // com 12 cartões da professora
    const n = await ev(([lang]) => {
      const target = lang === 'fr' ? 'fr' : 'zh', words = lang === 'fr' ? ['carte','pain','fromage','marché','maison','livre','chat','chien','eau','ville','rue','ami'] : ['卡片','面包','奶酪','市场','房子','书','猫','狗','水','城市','街','朋友'];
      isCardLessonCompleted = () => true;
      words.forEach((w, i) => { const row = { id: 900 + i, teacher_id: 'A', student_id: 'S1', language_app_key: APP_KEY, status: 'active', revision: 0, note: '', tags: ['tipo-' + ['vocabulario', 'estrutura', 'erro', 'vocabulario'][i % 4]], front: 'x', back_trans: 'y', card_generation_mode: 'normal', deck_id: null, fields: [
        { id: 'a', lang: 'pt', role: null, content: { value: 'palavra ' + (i + 1) }, audio: null, image: null, pinyinFieldId: null }, { id: 'b', lang: target, role: null, content: { value: w }, audio: null, image: null, pinyinFieldId: null }] };
        buildEngineCardsFromRow(row, { origin: 'teacher', appKey: APP_KEY, idPrefix: 't' }).forEach(c => STATE.cards.push(c)); });
      const past = Date.now() - 86400000;
      STATE.cards.filter(c => c.origin === 'study').slice(0, 12).forEach(c => Object.assign(c, { state: 'review', reps: 3, fsrsReps: 3, stability: 6, difficulty: 5, lastReview: past - 6 * 86400000, due: past, interval: 6 }));
      switchTab('review'); return classReviewTodayCount();
    }, [lang]);
    await page.waitForTimeout(300);
    L('há cartões da professora para hoje', n >= 1, n);
    const rv = await ev(() => { const b = document.getElementById('class-review-banner'), w = document.getElementById('review-today-widget'); return { has: !!b, txt: b ? b.textContent : '', before: !!b && !!(b.compareDocumentPosition(w) & Node.DOCUMENT_POSITION_FOLLOWING), btn: b ? b.querySelector('.crb-cta').offsetHeight : 0, ov: document.documentElement.scrollWidth <= window.innerWidth + 1 }; });
    L('Revisão: faixa com o número certo, acima do resumo, botão de 44px, sem rolagem lateral', rv.has && rv.txt.includes(String(n)) && rv.before && rv.btn >= 44 && rv.ov, rv);
    await shot('revisao');
    L('Revisão: com a faixa, o botão geral vira "Estudar a trilha"', await ev(() => { const b = document.getElementById('review-study-all-btn'); return !!b && b.textContent.trim().startsWith(t('review.today.studyPath', { n: 0 }).replace(/\s*\(0\)$/, '')); }));
    // categorias (2026-12-01, v2): a faixa fica só com o total; os chips ficam DENTRO da sessão
    L('Revisão: a faixa não tem chips de categoria (só o total e o botão)', await ev(() => !document.querySelector('#class-review-banner .crb-cat')));
    await page.click('#class-review-banner .crb-cta');
    await page.waitForFunction(() => STATE.reviewSessionClassReview === true, null, { timeout: 5000 });
    // 1) responde um cartão de PALAVRAS (categoria A) com Bom
    const X = await ev(() => { const c = STATE.reviewQueue[0]; return { id: c.id, cat: classCardCategory(c) }; });
    L('começa em Tudo e o 1º cartão é de palavras', X.cat === 'palavras', X);
    await ev(() => { gradeCurrentCard(2); });
    await shot('1-respondeu-palavras-com-Bom');
    // 2) troca para a categoria GRAMÁTICA (B)
    await page.click('#class-review-cats .crb-cat[data-k="gramatica"]');
    const q0 = await ev(() => ({ n: STATE.reviewQueue.length, all: STATE.reviewQueue.every(c => classCardCategory(c) === 'gramatica'), hist: STATE.reviewHistory.length }));
    L('fila de Gramática montada e o histórico da sessão foi mantido', q0.all && q0.n >= 3 && q0.hist === 1, q0);
    await shot('2-categoria-gramatica');
    // 3) "‹ Voltar" até o cartão de palavras e muda a nota para Errei (como o botão da tela faz)
    await page.click('#review-prev-btn');
    await shot('3-voltou-ao-cartao-anterior');
    const peek = await ev(() => ({ peek: STATE.reviewPeek, same: STATE.reviewHistory[STATE.reviewPeek].card.id }));
    L('o "Voltar" mostra o cartão de palavras', peek.same === X.id, peek);
    const lenBefore = await ev(() => STATE.reviewQueue.length);
    await ev((i) => { regradeReviewEntry(i, 0); }, peek.peek);
    const r = await ev((id) => ({ n: STATE.reviewQueue.length, inQueue: STATE.reviewQueue.some(c => c.id === id), flag: !!(STATE.reviewRequeued && STATE.reviewRequeued[id]), allGram: STATE.reviewQueue.every(c => classCardCategory(c) === 'gramatica'), grade: STATE.reviewHistory[0].grade, histRequeued: STATE.reviewHistory[0].requeued }), X.id);
    L('P-148: o cartão de palavras NÃO entra no fim da fila de Gramática (fila igual e só com Gramática)', r.n === lenBefore && !r.inQueue && r.allGram && !r.flag && !r.histRequeued && r.grade === 0, { lenBefore, r });
    await shot('4-depois-do-Errei');
    // 4) controle: um cartão da MESMA categoria (gramática) respondido e corrigido para Errei volta ao fim da fila
    await page.click('#class-review-cats .crb-cat[data-k="tudo"]');
    await ev(() => { STATE.reviewPeek = null; renderReviewView(); });
    const Y = await ev(() => { const c = STATE.reviewQueue[STATE.reviewIndex]; return { id: c.id }; });
    await ev(() => { gradeCurrentCard(2); });
    const idxY = await ev((id) => STATE.reviewHistory.findIndex(e => e.card.id === id), Y.id);
    const before = await ev(() => STATE.reviewQueue.length);
    await ev((i) => { regradeReviewEntry(i, 0); }, idxY);
    const c2 = await ev((id) => ({ n: STATE.reviewQueue.length, last: STATE.reviewQueue[STATE.reviewQueue.length - 1].id === id }), Y.id);
    L('controle: cartão da mesma categoria corrigido para Errei volta ao fim da fila', c2.n === before + 1 && c2.last, { before, c2 });
    await ctx.close();
  }
  await browser.close(); server.close();
  if (errors.length) console.log('pageerrors:', errors.slice(0, 5));
  check('sem erros de página', errors.length === 0, errors);
  console.log(`P-148 no navegador: ${passed}/${passed + failed} verificações${failed ? ' — ' + failed + ' FALHAS' : ' — OK'}`);
  process.exit(failed ? 1 : 0);
})();
