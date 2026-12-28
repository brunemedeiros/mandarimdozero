// Conjugação (só fr): disposição da tabela de prática como num livro de
// conjugação (singular à esquerda, plural à direita, pronome na linha do
// campo), tempo único em largura cheia, listas da escolha agrupadas e
// celular sem rolagem horizontal. Playwright (Chromium real), claro/escuro.
// Harness do navegador de Decks (convidado + Supabase stubado).
// Rodar: node tests/conjugacao/test_playwright.js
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

const STUB = `
(function(){
  window.__DB = { decks: [], own_flashcards: [] };
  window.__writes = [];
  function builder(table){
    const st = { table, filters: [], ins: [], op: 'select', patch: null };
    const match = (row) => st.filters.every(([k, v]) => d(row, k, v)) && st.ins.every(([k, vs]) => vs.includes(row[k]));
    function d(row, k, v){ return row[k] === v; }
    const exec = () => {
      const rows = (window.__DB[table] || []);
      if (st.op === 'update'){
        const hit = rows.filter(match); hit.forEach(r => Object.assign(r, st.patch));
        window.__writes.push({ table, op: 'update', patch: st.patch, ids: hit.map(r => r.id) });
        return hit.map(r => ({ id: r.id }));
      }
      if (st.op === 'delete'){
        const hit = rows.filter(match);
        window.__DB[table] = rows.filter(r => !hit.includes(r));
        window.__writes.push({ table, op: 'delete', ids: hit.map(r => r.id) });
        return hit.map(r => ({ id: r.id }));
      }
      if (table === 'decks') return rows.filter(match);
      return rows.filter(match);
    };
    const b = new Proxy({}, { get(_, prop){
      if (prop === 'then') return (ok, ko) => Promise.resolve({ data: exec(), error: null }).then(ok, ko);
      if (prop === 'eq') return (k, v) => { st.filters.push([k, v]); return b; };
      if (prop === 'in') return (k, vs) => { st.ins.push([k, vs]); return b; };
      if (prop === 'update') return (p) => { st.op = 'update'; st.patch = p; return b; };
      if (prop === 'delete') return () => { st.op = 'delete'; return b; };
      if (prop === 'single' || prop === 'maybeSingle') return () => Promise.resolve({ data: null, error: null });
      return () => b;
    }});
    return b;
  }
  const client = {
    auth: { getSession: async () => ({ data: { session: null } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe(){} } } }), signOut: async () => ({}) },
    from: builder,
    rpc: async () => ({ data: null, error: null }),
    channel: () => ({ on(){ return this; }, subscribe(){ return this; } }),
    storage: { from: () => ({ upload: async () => ({}), getPublicUrl: () => ({ data: { publicUrl: '' } }), remove: async () => ({}) }) },
    functions: { invoke: async () => ({ data: null, error: null }) },
  };
  window.supabase = { createClient: () => client };
})();`;

let passed = 0, failed = 0;
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x) : ''); } };

async function bootPage(browser, lang, port, theme, viewport){
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: viewport || { width: 1200, height: 900 }, colorScheme: theme || 'light' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('dialog', d => d.accept());
  await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase|\/shared\/vendor\/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await page.addInitScript(() => { try { sessionStorage.setItem('guest_mode', '1'); } catch (e) {} });
  await page.goto(`http://127.0.0.1:${port}/${lang}/index.html`);
  await page.waitForFunction(() => typeof STATE !== 'undefined' && STATE.cards && STATE.cards.length > 0 && CURRENT_USER === false, null, { timeout: 15000 });
  await page.evaluate(() => { try { CONJ_GAMES_TYPED_HALF = false; } catch (e) {} }); // etapa 6 (2026-11-10): este teste cobre só a escolha; a metade escrita é testada em tests/jogos-progresso
  // A janela da sequência abre 500 ms depois do fim da 1ª sessão ou partida (maybeShowStreakCelebration) e cobria o botão do
  // próximo jogo quando o teste demorava mais que isso: 30 s de espera e falha (2026-12-26). Ela tem teste próprio (sequência).
  await page.evaluate(() => { showStreakCelebration = () => {}; });
  return { page, errors, ctx };
}

// "Começar prática" pelos filtros com sorteio FIXO (os primeiros da lista: être, avoir, aller...): com o sorteio de
// verdade, um verbo impessoal (falloir) de vez em quando mudava os campos e o teste falhava (2026-12-26).
async function startFixed(page){
  await page.evaluate(() => { window.__shuffle = shuffle; shuffle = a => a.slice(); });
  await page.click('#conj-start-btn');
  await page.evaluate(() => { shuffle = window.__shuffle; });
}

async function fill(page, wrongIdx){
  await page.evaluate((w) => {
    const verb = CONJ_STATE.verbQueue[CONJ_STATE.verbIndex];
    document.querySelectorAll('.conj-field').forEach((f) => {
      const inp = f.querySelector('input'); if (!inp || inp.disabled) return;
      const exp = (getConjForms(verb, f.dataset.tense) || [])[Number(f.dataset.idx)] || '';
      inp.value = Number(f.dataset.idx) === w ? 'xxx' : exp;
    });
  }, wrongIdx);
}

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  for (const theme of ['light', 'dark']){
    const { page, errors, ctx } = await bootPage(browser, 'fr', port, theme);
    const L = (n, c, x) => check(theme + ' ' + n, c, x);
    await page.evaluate(() => switchTab('conjugaison'));
    await page.waitForSelector('#conj-tense-list .conj-check-item');
    const sel = await page.evaluate(() => {
      const list = document.getElementById('conj-tense-list');
      const items = Array.from(list.querySelectorAll('.conj-tense-card'));
      const h3 = document.querySelector('.conj-sel-block h3');
      const verbsTop = document.getElementById('conj-search-input').getBoundingClientRect().top < list.getBoundingClientRect().top;
      return { n: items.length, ex: items.filter(i => i.querySelector('.conj-ex .conj-ex-verb') && i.querySelector('.conj-ex-tr')).length, verbsTop,
        caps: getComputedStyle(h3).textTransform, itemH: Math.round(Math.min(...items.map(i => i.getBoundingClientRect().height))) };
    });
    L('escolha: 8 cartões de tempo, cada um com frase de exemplo (verbo em destaque) e tradução', sel.n === 8 && sel.ex === 8, sel);
    L('escolha: verbos em cima, tempos embaixo', sel.verbsTop, sel);
    L('escolha: títulos sem caixa alta', sel.caps === 'none', sel.caps);
    L('escolha: itens com 44px de toque', sel.itemH >= 44, sel.itemH);

    await startFixed(page);
    await page.waitForSelector('.conj-tense-box .conj-field input');
    if (process.env.SHOTS) await page.locator('.conj-accents').screenshot({ path: process.env.SHOTS + `/conj-acentos-${theme}.png` });
    const lay = await page.evaluate(() => {
      const box = document.querySelector('.conj-tense-box').getBoundingClientRect();
      const grid = document.querySelector('.conj-tense-grid').getBoundingClientRect();
      const r = i => document.querySelector('.conj-field[data-idx="' + i + '"] input').getBoundingClientRect();
      const lab = i => document.querySelector('.conj-field[data-idx="' + i + '"] label').getBoundingClientRect();
      const p = [0, 1, 2, 3, 4, 5].map(r);
      return { single: document.querySelectorAll('.conj-tense-box').length === 1, full: Math.abs(box.width - grid.width) < 2,
        oneCol: p.every(x => x.left === p[0].left), down: p.every((x, i) => i === 0 || x.top > p[i - 1].top),
        labelLeft: lab(0).right <= p[0].left && Math.abs((lab(0).top + lab(0).bottom) / 2 - (p[0].top + p[0].bottom) / 2) < 6 };
    });
    L('prática: um tempo só ocupa a largura toda', lay.single && lay.full, lay);
    L('prática: as 6 pessoas na vertical (je ... ils)', lay.oneCol && lay.down, lay);
    L('prática: pronome à esquerda do campo, na mesma linha', lay.labelLeft, lay);
    const keyW = await page.evaluate(() => document.querySelector('.conj-accents .fr-accent-key').getBoundingClientRect().width);
    L('teclas de acento com largura de toque (como na lição), não apertadas', keyW >= 40, keyW);
    const keys = await page.evaluate(() => { const ks = [...document.querySelectorAll('.conj-accents .fr-accent-key')];
      return { letters: ks.map(k => k.textContent).join(''), rows: new Set(ks.map(k => Math.round(k.getBoundingClientRect().top))).size }; });
    L('teclado da Conjugação: só as letras que os verbos usam (2026-10-16), numa fileira só', keys.letters === 'âçéèêîû' && keys.rows === 1, keys);

    await fill(page, 3);
    await page.click('#conj-verify-btn');
    await page.waitForSelector('.conj-field.wrong');
    const chk = await page.evaluate(() => ({ wrong: document.querySelector('.conj-field.wrong').dataset.idx, exp: document.querySelector('.conj-field.wrong .expected').textContent,
      ok: document.querySelectorAll('.conj-field.ok').length,
      okIc: document.querySelector('.conj-field.ok .conj-ic').textContent, wrongIc: document.querySelector('.conj-field.wrong .conj-ic').textContent,
      okColor: getComputedStyle(document.querySelector('.conj-field.ok .conj-answer-view')).borderTopColor,
      okAudio: !!document.querySelector('.conj-field.ok .conj-side .audio-btn') }));
    L('corrigir: erro mostra a forma certa e acertos ficam verdes', chk.wrong === '3' && chk.exp.includes('→') && chk.ok === 5, chk);
    L('corrigir: caixa certa com ✓ e áudio ao lado; errada com ✕', chk.okIc === '✓' && chk.wrongIc === '✕' && chk.okAudio, chk);
    L('zero pageerror', errors.length === 0, errors);
    await ctx.close();
  }

  // ---- Fase 1 (pedagógica) ----
  {
    const { page, errors, ctx } = await bootPage(browser, 'fr', port, 'light');
    await page.evaluate(() => switchTab('conjugaison'));
    await page.waitForSelector('#conj-tense-list .conj-check-item');
    const sel = await page.evaluate(() => ({
      tenses: Array.from(document.querySelectorAll('#conj-tense-list .conj-tense-name')).map(s => s.textContent.trim()),
      sizes: Array.from(document.querySelectorAll('#conj-size-select option')).map(o => o.value).join(),
      size: document.getElementById('conj-size-select').value, hint: document.getElementById('conj-size-hint').textContent }));
    check('ordem dos tempos da autora, sem futur proche', sel.tenses.join('|') === 'Présent|Passé composé|Imparfait|Plus-que-parfait|Futur simple|Conditionnel présent|Subjonctif présent|Impératif', sel.tenses);
    check('tamanho da sessão: 3, 5, 8, 12 (8 marcado) e conta de formas', sel.sizes === '3,5,8,12' && sel.size === '8' && /48/.test(sel.hint), sel);
    await page.selectOption('#conj-size-select', '3');
    check('conta de formas acompanha o tamanho', /18/.test(await page.textContent('#conj-size-hint')));
    await startFixed(page);
    await page.waitForSelector('.conj-tense-box');
    const s1 = await page.evaluate(() => ({ n: CONJ_STATE.verbQueue.length, next: !!document.querySelector('.conj-verb-header.next'),
      bar: document.querySelector('#conj-practice-wrap .lesson-progress-fill').style.width, acc: document.querySelectorAll('.conj-accents .fr-accent-key').length }));
    check('sessão com 3 verbos, sem "Próximo verbo", barra em 0%, teclas de acento', s1.n === 3 && !s1.next && s1.bar === '0%' && s1.acc === 7 /* 2026-10-16: só as letras dos verbos */, s1);

    // Acento entra no campo com o cursor; Enter passa para o próximo campo.
    await page.click('.conj-field[data-idx="1"] input');
    await page.click('.conj-accents .fr-accent-key:has-text("é")');
    const acc = await page.evaluate(() => document.querySelector('.conj-field[data-idx="1"] input').value);
    check('tecla de acento escreve no campo com o cursor', acc === 'é', acc);
    await page.keyboard.press('Enter');
    check('Enter passa para o próximo campo', await page.evaluate(() => document.activeElement === document.querySelector('.conj-field[data-idx="2"] input')));

    // parler no présent: nous "parlez" marca só "ez"; acertos ganham áudio.
    await page.evaluate(() => startConjSession(['parler', 'aller'], ['presente']));
    await page.waitForSelector('.conj-field input[data-idx]');
    await page.evaluate(() => {
      const v = ['parle', 'parles', 'parle', 'parlez', 'parlez', 'parlent'];
      document.querySelectorAll('.conj-field input[data-idx]').forEach((inp, k) => { inp.value = v[k]; });
    });
    await page.click('#conj-verify-btn');
    await page.waitForSelector('.conj-field.wrong');
    const d = await page.evaluate(() => ({ x: Array.from(document.querySelectorAll('.conj-field.wrong .conj-x')).map(e => e.textContent).join(''),
      view: document.querySelector('.conj-field.wrong .conj-answer-text').textContent, exp: document.querySelector('.conj-field.wrong .expected').textContent.trim(),
      audio: document.querySelectorAll('.conj-field .audio-btn').length, speak: document.querySelector('.conj-field[data-idx="3"] .audio-btn').dataset.speak,
      bar: document.querySelector('#conj-practice-wrap .lesson-progress-fill').style.width, focus: document.activeElement && document.activeElement.id }));
    check('letras erradas em vermelho só onde erra (parlez -> "ez")', d.x === 'ez' && d.view === 'parlez' && d.exp.includes('parlons'), d);
    check('áudio em cada forma depois de corrigir, com o pronome', d.audio === 6 && d.speak === 'nous parlons', d);
    check('barra avança e o foco vai para "Próximo verbo"', d.bar === '50%' && d.focus === 'conj-next-verb-btn', d);

    // aller no passé composé, feminino: tudo certo; correção mostra allé(e).
    await page.evaluate(() => startConjSession(['aller'], ['passeCompose']));
    await page.waitForSelector('.conj-field input[data-idx]');
    await page.evaluate(() => {
      const v = ['suis allée', 'es allée', 'est allée', 'sommes allées', 'êtes allée', 'sont allées'];
      document.querySelectorAll('.conj-field input[data-idx]').forEach((inp, k) => { inp.value = v[k]; });
    });
    await page.click('#conj-verify-btn');
    const fem = await page.evaluate(() => ({ ok: document.querySelectorAll('.conj-field.ok').length, info: conjExpectedInfo('aller', 'passeCompose', 0).display,
      pl: conjExpectedInfo('aller', 'passeCompose', 3).display, assis: conjExpectedInfo("s'asseoir", 'passeCompose', 5).accepted }));
    check('passé composé com être aceita o feminino (6/6)', fem.ok === 6, fem);
    check('correção mostra allé(e) e allé(e)s; s\'asseoir sem "assiss"', fem.info === 'suis allé(e)' && fem.pl === 'sommes allé(e)s' && fem.assis.every(f => !/assiss/.test(f)), fem);

    // "Quase" amarelo (só acento) x acento que muda de tempo (erro).
    await page.evaluate(() => startConjSession(['parler'], ['passeCompose']));
    await page.waitForSelector('.conj-field input[data-idx]');
    await page.evaluate(() => {
      const v = ['ai parlé', 'as parlé', 'a parle', 'avons parlé', 'avez parle', 'ont parlé'];
      document.querySelectorAll('.conj-field input[data-idx]').forEach((inp, k) => { inp.value = v[k]; });
    });
    await page.click('#conj-verify-btn');
    const q = await page.evaluate(() => {
      const f2 = document.querySelector('.conj-field[data-idx="2"]'), f4 = document.querySelector('.conj-field[data-idx="4"]');
      return { s2: f2.className, note: (f2.querySelector('.conj-other-form') || {}).textContent, s4: f4.className,
        tag: (f4.querySelector('.conj-tag') || {}).textContent, ic: f4.querySelector('.conj-ic').textContent,
        border: getComputedStyle(f4.querySelector('.conj-answer-view')).borderTopColor, quase: getComputedStyle(document.getElementById('view-conjugaison')).getPropertyValue('--conj-quase').trim(),
        pink: getComputedStyle(document.documentElement).getPropertyValue('--imperial-gold').trim() };
    });
    check('"a parle" no lugar de "a parlé" é erro (parle é do présent), com aviso', /wrong/.test(q.s2) && q.note === '"parle" é do Présent.', q);
    check('"avez parle": também conta como erro (parle é forma do présent)', /wrong/.test(q.s4), q);
    await page.evaluate(() => startConjSession(['prendre'], ['presente']));
    await page.waitForSelector('.conj-field input[data-idx]');
    await page.evaluate(() => { const v = ['prends', 'prends', 'prend', 'prenons', 'prenéz', 'prennent']; document.querySelectorAll('.conj-field input[data-idx]').forEach((inp, k) => { inp.value = v[k]; }); });
    await page.click('#conj-verify-btn');
    const q2 = await page.evaluate(() => { const f4 = document.querySelector('.conj-field[data-idx="4"]'); return { s4: f4.className, tag: (f4.querySelector('.conj-tag') || {}).textContent, ic: f4.querySelector('.conj-ic').textContent,
      border: getComputedStyle(f4.querySelector('.conj-answer-view')).borderTopColor }; });
    check('"prenéz": Quase, amarelo-escuro (#B7791F), com ~ e a etiqueta', /almost/.test(q2.s4) && q2.tag === 'Quase' && q2.ic === '~' && q2.border === 'rgb(183, 121, 31)', q2);

    // Subjonctif com "que".
    await page.evaluate(() => startConjSession(['parler', 'avoir'], ['subjPresente']));
    await page.waitForSelector('.conj-field label');
    const subj = await page.evaluate(() => Array.from(document.querySelectorAll('.conj-field label')).map(l => l.textContent));
    check('subjonctif com "que": que je ... qu\'ils / qu\'elles', subj.join('|') === "que je|que tu|qu'il / qu'elle / qu'on|que nous|que vous|qu'ils / qu'elles", subj);

    // Revisão no fim e "Praticar só os que errei".
    await page.evaluate(() => {
      document.querySelectorAll('.conj-field input[data-idx]').forEach((inp, k) => { inp.value = k === 1 ? 'parle' : getConjForms('parler', 'subjPresente')[k]; });
    });
    await page.click('#conj-verify-btn');
    await page.click('#conj-next-verb-btn');
    await page.waitForSelector('.conj-field input[data-idx]');
    await page.click('#conj-verify-btn');
    await page.click('#conj-next-verb-btn');
    await page.waitForSelector('.conj-session-result');
    const res = await page.evaluate(() => ({ items: document.querySelectorAll('.conj-review-list li').length, btn: !!document.getElementById('conj-practice-mistakes-btn'),
      first: document.querySelector('.conj-review-list li').textContent.replace(/\s+/g, ' ').trim() }));
    check('fim da sessão lista as formas para revisar (1 de parler + 6 vazias de avoir)', res.items === 7 && res.btn && res.first.includes('parler') && res.first.includes('parles'), res);
    // Resumo mostra o XP SOMADO da sessão (decisão da autora, 2026-11-24): parler é regular, 5 formas certas = 5 XP.
    const xpRes = await page.evaluate(() => ({ xp: CONJ_STATE.xp, vals: [...document.querySelectorAll('.conj-session-result .lc-stat-value')].map(e => e.textContent.trim()) }));
    check('resumo da Conjugação soma o XP da sessão (+5) ao lado do placar', xpRes.xp === 5 && xpRes.vals.length === 2 && /\+5/.test(xpRes.vals[1]), xpRes);
    await page.click('#conj-practice-mistakes-btn');
    await page.waitForSelector('.conj-tense-box');
    const again = await page.evaluate(() => ({ q: CONJ_STATE.verbQueue.join(), t: CONJ_STATE.sessionTenses.join() }));
    check('"Praticar só os que errei": só esses verbos e tempos', again.q === 'parler,avoir' && again.t === 'subjPresente', again);
    check('fase 1: zero pageerror', errors.length === 0, errors);
    await ctx.close();
  }

  // ---- Fase 2: busca de verbos com bandeira, chips, filtros de lado ----
  {
    const { page, errors, ctx } = await bootPage(browser, 'fr', port, 'light');
    await page.evaluate(() => switchTab('conjugaison'));
    await page.waitForSelector('#conj-search-input');
    const ex = await page.evaluate(() => ({ pc: document.querySelector('.conj-tense-card input[data-tense="passeCompose"]').closest('label').querySelector('.conj-ex-verb').textContent,
      tr: document.querySelector('.conj-tense-card input[data-tense="condPresente"]').closest('label').querySelector('.conj-ex-tr').textContent }));
    check('exemplo do passé composé destaca "ai mangé"; tradução da camada pt-BR', ex.pc === 'ai mangé' && ex.tr === 'Eu gostaria de um café, por favor.', ex);
    const enTr = await page.evaluate(() => { const orig = window.getUiLang; window.getUiLang = () => 'en'; renderConjSelectScreen();
      const n = document.querySelectorAll('.conj-ex-tr').length; window.getUiLang = orig; renderConjSelectScreen(); return n; });
    check('site em inglês: frase sem a tradução em português', enTr === 0, enTr);
    await page.click('#conj-search-input');
    await page.keyboard.type('comer');
    if (process.env.SHOTS){ const bb = await page.locator('.conj-search').boundingBox(); await page.screenshot({ path: process.env.SHOTS + '/conj-busca-comer.png', clip: { x: bb.x, y: bb.y, width: bb.width, height: bb.height + 130 } }); }
    const s1 = await page.evaluate(() => { const o = document.querySelector('#conj-search-list .conj-search-opt');
      return { open: !document.getElementById('conj-search-list').hidden, exp: document.getElementById('conj-search-input').getAttribute('aria-expanded'),
        verb: o && o.dataset.verb, word: o && o.querySelector('.conj-opt-word').textContent, flag: o && o.querySelector('.conj-flag').getAttribute('aria-label'),
        green: !!(o && o.querySelector('.conj-flag rect[fill="#009739"]')) }; });
    check('"comer" acha manger, com a bandeira do Brasil', s1.open && s1.exp === 'true' && s1.verb === 'manger' && s1.word === 'comer (manger)' /* 2026-10-16: tradução logo depois do verbo */ && s1.flag === 'português' && s1.green, s1);
    await page.keyboard.press('Enter');
    await page.keyboard.type('etre');
    const s2 = await page.evaluate(() => { const o = document.querySelector('#conj-search-list .conj-search-opt');
      return { verb: o && o.dataset.verb, flag: o && o.querySelector('.conj-flag').getAttribute('aria-label'), blue: !!(o && o.querySelector('.conj-flag rect[fill="#0055A4"]')) }; });
    check('"etre" (sem acento) acha être, com a bandeira da França', s2.verb === 'être' && s2.flag === 'francês' && s2.blue, s2);
    await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowUp'); await page.keyboard.press('Enter');
    await page.keyboard.type('xyzw');
    const s3 = await page.evaluate(() => ({ chips: Array.from(document.querySelectorAll('.conj-chip > span')).map(x => x.textContent),
      empty: (document.querySelector('.conj-search-empty') || {}).textContent, off: document.getElementById('conj-filters').classList.contains('is-off'),
      dis: document.getElementById('conj-topn-select').disabled && document.querySelector('#conj-verb-list input').disabled,
      hint: document.getElementById('conj-size-hint').textContent }));
    check('Enter vira chip; sem resultado avisa', s3.chips.join() === 'manger,être' && s3.empty === 'Esse verbo ainda não está na lista.', s3);
    check('com chips, filtros ficam de lado e a conta usa os 2 verbos', s3.off && s3.dis && /12/.test(s3.hint), s3);
    await page.keyboard.press('Escape');
    check('1º Esc fecha a lista e guarda o texto', await page.evaluate(() => document.getElementById('conj-search-list').hidden && document.getElementById('conj-search-input').value === 'xyzw' && document.getElementById('conj-search-input').getAttribute('aria-expanded') === 'false'));
    await page.keyboard.press('Escape');
    check('2º Esc apaga o texto', await page.evaluate(() => document.getElementById('conj-search-list').hidden && !document.getElementById('conj-search-input').value));
    await page.click('#conj-search-input'); await page.keyboard.type('fin');
    await page.click('#conj-search-list .conj-search-opt[data-verb="finir"]');
    await page.click('.conj-chip-x[data-verb="manger"]');
    check('clique escolhe; × tira o chip', (await page.evaluate(() => CONJ_STATE.pickedVerbs.join())) === 'être,finir');
    await page.click('#conj-start-btn');
    await page.waitForSelector('.conj-tense-box');
    check('sessão usa só os verbos escolhidos, na ordem', (await page.evaluate(() => CONJ_STATE.verbQueue.join())) === 'être,finir');
    check('fase 2: zero pageerror', errors.length === 0, errors);
    await ctx.close();
  }

  // ---- Verbo impessoal e tempo que não existe (2026-12-26): só as pessoas que o verbo tem entram na prática ----
  for (const theme of ['light', 'dark']){
    const { page, errors, ctx } = await bootPage(browser, 'fr', port, theme);
    const L = (n, c, x) => check(theme + ' impessoal: ' + n, c, x);
    await page.evaluate(() => switchTab('conjugaison'));
    await page.waitForSelector('#conj-search-input');
    const TODOS = ['presente', 'passeCompose', 'imparfait', 'plusQueParfait', 'futurSimple', 'condPresente', 'subjPresente', 'imperatif'];
    const campos = () => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.conj-tense-box')].map(b => [b.dataset.tense,
      [...b.querySelectorAll('.conj-field input:not(:disabled)')].map(i => i.dataset.idx).join('')])));
    const casos = {
      falloir:  { on: '2',  imp: '', formas: { presente: 'faut', passeCompose: 'a fallu', plusQueParfait: 'avait fallu' }, n: 7 },
      pleuvoir: { on: '25', imp: '', formas: { presente: 'pleut', passeCompose: 'a plu', plusQueParfait: 'avait plu' }, n: 12 },
    };
    for (const [verb, c] of Object.entries(casos)){
      // pela tela: busca, chip, todos os tempos, Começar
      await page.evaluate(() => { CONJ_STATE.pickedVerbs = []; CONJ_STATE.selectedTenses = conjTenses().map(x => x.key); document.getElementById('conj-select-wrap').style.display = 'block'; document.getElementById('conj-practice-wrap').style.display = 'none'; renderConjSelectScreen(); });
      await page.fill('#conj-search-input', verb); await page.press('#conj-search-input', 'Enter');
      const hint = await page.textContent('#conj-size-hint');
      L(verb + ': a conta de formas da escolha é a exata', hint.includes(' ' + c.n + ' '), hint);
      await page.click('#conj-start-btn');
      await page.waitForSelector('.conj-tense-box');
      const f = await campos();
      L(verb + ': só as pessoas que existem têm campo', TODOS.every(k => f[k] === (k === 'imperatif' ? c.imp : /passe|plusQue/.test(k) ? '2' : c.on)), f);
      await page.click('#conj-hint-btn');
      const dica = await page.evaluate(() => [...document.querySelectorAll('.conj-field input')].filter(i => i.disabled ? i.placeholder !== '—' : !/_/.test(i.placeholder)).length);
      L(verb + ': dica só nos campos ativos', dica === 0, dica);
      if (process.env.SHOTS) await page.locator('#conj-practice-content').screenshot({ path: process.env.SHOTS + `/conj-${verb}-${theme}-antes.png` });
      const xp0 = await page.evaluate(() => STATE.xp);
      await fill(page, null);
      await page.click('#conj-verify-btn');
      await page.waitForSelector('.conj-field.ok');
      const v = await page.evaluate(() => ({ ok: document.querySelectorAll('.conj-field.ok').length, ruim: document.querySelectorAll('.conj-field.wrong, .conj-field.almost, .conj-field .expected').length,
        falas: [...document.querySelectorAll('.conj-field .audio-btn')].map(b => b.dataset.speak), score: CONJ_STATE.score, total: CONJ_STATE.totalFields, erros: CONJ_STATE.mistakes.length,
        tempos: STATE.daily.conjugationTenses.includes('imperatif'), txt: document.getElementById('conj-practice-content').textContent }));
      L(verb + ': tudo certo = placar cheio, sem correção vazia', v.ok === c.n && v.ruim === 0 && v.score === c.n && v.total === c.n && v.erros === 0 && !/undefined|→\s*$/m.test(v.txt.replace(/→\s*(Ver resultado)?\s*$/, '')), v);
      L(verb + ': áudio só das formas que existem, com o pronome', v.falas.length === c.n && Object.values(c.formas).every(x => v.falas.includes('il ' + x)) && v.falas.every(x => /^(il|ils|qu'il|qu'ils) \S/.test(x)), v.falas);
      L(verb + ': impératif que não existe não conta como tempo praticado', v.tempos === false);
      L(verb + ': XP em dobro (irregular) só pelas formas que existem', (await page.evaluate(() => STATE.xp)) - xp0 === c.n * 2);
      if (process.env.SHOTS) await page.locator('#conj-practice-content').screenshot({ path: process.env.SHOTS + `/conj-${verb}-${theme}-depois.png` });
    }
    // só "il" no impessoal (decisão da autora, 2026-12-26); os outros verbos seguem com il / elle / on
    const rot = await page.evaluate(() => { const r = (v, k) => { startConjSession([v], [k]); return document.querySelectorAll('.conj-field label')[2].textContent; };
      return [r('falloir', 'presente'), r('pleuvoir', 'passeCompose'), r('falloir', 'subjPresente'), r('parler', 'presente')]; });
    L('rótulo: só "il" em falloir e pleuvoir', rot.join('|') === "il|il|qu'il|il / elle / on", rot);
    // tudo em branco: erros só das formas que existem, na revisão do fim também
    await page.evaluate(() => startConjSession(['falloir'], ['presente', 'passeCompose']));
    await page.click('#conj-verify-btn'); await page.click('#conj-next-verb-btn');
    await page.waitForSelector('.conj-session-result');
    const fim = await page.evaluate(() => ({ li: [...document.querySelectorAll('.conj-review-list li')].map(x => x.querySelector('b').textContent), placar: document.querySelector('.conj-session-result .lc-stat-value').textContent.trim() }));
    L('em branco: a revisão do fim lista só "faut" e "a fallu", placar 0/2', fim.li.join() === 'faut,a fallu' && fim.placar === '0/2', fim);
    // battre: "il bat" existe e é corrigido
    await page.evaluate(() => startConjSession(['battre'], ['presente']));
    L('battre: 6 campos no présent', (await campos()).presente === '012345');
    await fill(page, 2); await page.click('#conj-verify-btn');
    L('battre: errar "il" mostra "→ bat"', /→ bat$/.test((await page.textContent('.conj-field.wrong .expected > span')).trim()));
    // être como principal; avoir vale em sortir, descendre e retourner (com complemento direto), nunca em tomber
    const responde = async (verb, tense, v) => {
      await page.evaluate(([verb, tense, v]) => { startConjSession([verb], [tense]); document.querySelectorAll('.conj-field input:not(:disabled)').forEach((inp, k) => { inp.value = v[k]; }); }, [verb, tense, v]);
      const antes = await page.locator('.conj-tense-note').count();
      await page.click('#conj-verify-btn');
      return page.evaluate((antes) => ({ antes, st: [...document.querySelectorAll('.conj-field')].map(f => f.classList.contains('ok') ? 'o' : f.classList.contains('almost') ? 'q' : f.classList.contains('wrong') ? 'x' : '-').join(''),
        nota: (document.querySelector('.conj-tense-note') || {}).textContent || '', exp: [...document.querySelectorAll('.conj-field .expected > span:first-child')].map(e => e.textContent), fala: [...document.querySelectorAll('.conj-field .audio-btn')].map(b => b.dataset.speak) }), antes);
    };
    const PP = { rentrer: ['rentré', 'il a rentré la voiture'], passer: ['passé', 'il est passé à la boulangerie'], sortir: ['sorti', 'il a sorti le chien'], descendre: ['descendu', 'il a descendu les valises'], retourner: ['retourné', 'il a retourné la crêpe'] };
    for (const [verb, [pp, ex]] of Object.entries(PP)){
      const e = await responde(verb, 'passeCompose', ['suis ' + pp, 'es ' + pp + 'e', 'est ' + pp, 'sommes ' + pp + 's', 'êtes ' + pp + 'es', 'sont ' + pp + 's']);
      const pr = await page.evaluate((v) => { startConjSession([v], ['passeCompose']); return document.querySelector('.conj-field label').textContent; }, verb);
      L(verb + ': o campo mostra "je / j\'" (as duas construções)', pr === "je / j'", pr);
      L(verb + ': com être tudo certo, nota só depois de corrigir, áudio com être', e.st === 'oooooo' && e.antes === 0 && e.nota.includes(ex) && /être/.test(e.nota) && e.fala[2] === 'il est ' + pp, e);
      const a = await responde(verb, 'plusQueParfait', ['avais ' + pp, 'avais ' + pp, 'avait ' + pp, 'avions ' + pp, 'aviez ' + pp, 'avaient ' + pp + 's']);
      L(verb + ': avoir também vale, sem concordar com o sujeito', a.st === 'ooooox' && a.nota.includes(ex), a);
    }
    if (process.env.SHOTS) await page.locator('#conj-practice-content').screenshot({ path: process.env.SHOTS + `/conj-aux-${theme}.png` });
    const tb = await responde('tomber', 'passeCompose', ['suis tombé', 'es tombée', 'a tombé', 'sommes tombés', 'êtes tombés', 'sont tombées']);
    L('tomber: être certo, "a tombé" é erro, sem nota', tb.st === 'ooxooo' && tb.nota === '' && /est tombé\(e\)/.test(tb.exp[0]), tb);
    // a devolutiva segue a construção que a aluna usou; em branco, a principal; nunca mistura as duas
    const dev = await page.evaluate(() => { const e = (v, k, i, g) => { const r = conjEvaluate(v, k, i, g); return [r.status, r.display, r.spoken].join('|'); };
      return { avoirErrado: e('rentrer', 'passeCompose', 2, 'a rentrée'), etreErrado: e('passer', 'passeCompose', 5, 'sont passé'), avoirCerto: e('sortir', 'passeCompose', 0, 'ai sorti'),
        brancoPasser: e('passer', 'passeCompose', 2, ''), brancoRentrer: e('rentrer', 'passeCompose', 2, ''), troca: e('passer', 'plusQueParfait', 2, 'était passés'), tempo: e('passer', 'passeCompose', 2, 'était passé'),
        sing: e('passer', 'passeCompose', 0, 'suis passés'), trocado: e('passer', 'passeCompose', 0, 'est passé') }; });
    L('passer e rentrer: devolutiva e áudio na construção usada', dev.avoirErrado === 'wrong|a rentré|a rentré' && dev.etreErrado === 'wrong|sont passé(e)s|sont passés' && dev.avoirCerto === 'ok|ai sorti|ai sorti'
      && dev.brancoPasser === 'wrong|a passé|a passé' && dev.brancoRentrer === 'wrong|est rentré(e)|est rentré' && /^ok/.test(dev.troca) && dev.tempo === 'wrong|est passé(e)|est passé' && dev.sing === 'wrong|suis passé(e)|suis passé' && dev.trocado === 'wrong|suis passé(e)|suis passé', dev);
    await responde('passer', 'passeCompose', ['suis passée', 'as passé', '', 'x', 'x', 'x']);
    const lb = await page.evaluate(() => ({ je: document.querySelector('.conj-field label').textContent, fala: document.querySelector('.conj-field .audio-btn').dataset.speak }));
    L('passer: depois de corrigir "suis passée", o pronome é "je"', lb.je === 'je' && lb.fala === 'je suis passé', lb);
    // s'asseoir: as duas conjugações em cada tempo, só com o pronome
    const sa = await page.evaluate(() => {
      const A = { presente: ["m'assieds", "t'assieds", "s'assied", 'nous asseyons', 'vous asseyez', "s'asseyent"], imparfait: ["m'asseyais", "t'asseyais", "s'asseyait", 'nous asseyions', 'vous asseyiez', "s'asseyaient"],
        futurSimple: ["m'assiérai", "t'assiéras", "s'assiéra", 'nous assiérons', 'vous assiérez', "s'assiéront"], condPresente: ["m'assiérais", "t'assiérais", "s'assiérait", 'nous assiérions', 'vous assiériez', "s'assiéraient"],
        subjPresente: ["m'asseye", "t'asseyes", "s'asseye", 'nous asseyions', 'vous asseyiez', "s'asseyent"], imperatif: [null, 'assieds-toi', null, 'asseyons-nous', 'asseyez-vous', null] };
      const B = { presente: ["m'assois", "t'assois", "s'assoit", 'nous assoyons', 'vous assoyez', "s'assoient"], imparfait: ["m'assoyais", "t'assoyais", "s'assoyait", 'nous assoyions', 'vous assoyiez', "s'assoyaient"],
        futurSimple: ["m'assoirai", "t'assoiras", "s'assoira", 'nous assoirons', 'vous assoirez', "s'assoiront"], condPresente: ["m'assoirais", "t'assoirais", "s'assoirait", 'nous assoirions', 'vous assoiriez', "s'assoiraient"],
        subjPresente: ["m'assoie", "t'assoies", "s'assoie", 'nous assoyions', 'vous assoyiez', "s'assoient"], imperatif: [null, 'assois-toi', null, 'assoyons-nous', 'assoyez-vous', null] };
      const ruim = []; let n = 0; const st = (k, i, g) => conjEvaluate("s'asseoir", k, i, g).status;
      for (const T of [A, B]) for (const k in T) T[k].forEach((f, i) => { if (!f) return; n++;
        if (st(k, i, f) !== 'ok' || conjEvaluate("s'asseoir", k, i, f).spoken !== f) ruim.push('devia valer: ' + k + ' ' + f);
        if (st(k, i, f.replace(/'/g, '’')) !== 'ok') ruim.push('apóstrofo curvo: ' + f);
        const sem = f.replace(/^([mts]'|nous |vous )|-(toi|nous|vous)$/g, ''); if (st(k, i, sem) !== 'wrong') ruim.push('sem pronome passou: ' + k + ' ' + sem);
        const outro = f.replace(/^m'/, "s'").replace(/^t'/, "m'").replace(/^nous /, 'vous ').replace(/^vous (?=.*ez$)/, 'nous ').replace(/-toi$/, '-vous').replace(/-nous$/, '-toi');
        if (outro !== f && st(k, i, outro) !== 'wrong') ruim.push('pronome de outra pessoa passou: ' + k + ' ' + outro); });
      ['passeCompose', 'plusQueParfait'].forEach(k => { const h = k === 'passeCompose' ? ['me suis', "t'es", "s'est", 'nous sommes', 'vous êtes', 'se sont'] : ["m'étais", "t'étais", "s'était", 'nous étions', 'vous étiez', "s'étaient"];
        h.forEach((x, i) => { ['assis', 'assise', 'assises'].forEach(p => { const deve = p === 'assis' || (p === 'assise' ? [0, 1, 2, 4] : [2, 3, 4, 5]).includes(i); n++; if ((st(k, i, x + ' ' + p) === 'ok') !== deve) ruim.push(k + ' ' + x + ' ' + p); });
          const sem = x.replace(/^([mts]'|nous |vous |me |se )/, '') + ' assis'; if (st(k, i, sem) !== 'wrong') ruim.push('sem pronome passou: ' + sem); }); });
      return { n, ruim, branco: conjEvaluate("s'asseoir", 'presente', 0, '').display, quase: conjEvaluate("s'asseoir", 'presente', 0, "m'assoi").display };
    });
    L("s'asseoir: duas conjugações em todos os tempos, só com o pronome certo", sa.n === 102 && sa.ruim.length === 0 && sa.branco === "m'assieds / m'assois" && sa.quase === "m'assois", sa);
    await page.evaluate(() => startConjSession(["s'asseoir"], ['presente']));
    await page.click('#conj-hint-btn');
    const dica = await page.locator('.conj-field input').first().getAttribute('placeholder');
    L("s'asseoir: a dica mostra uma forma só", dica === '_______ds', dica);
    const as = await responde("s'asseoir", 'imperatif', ['assieds-toi', 'asseyons-nous', 'vous asseyez']);
    L("s'asseoir: assieds-toi, asseyons-nous; \"vous asseyez\" é erro e mostra asseyez-vous", as.st === '-o-ox-' && /asseyez-vous/.test(as.exp[0]) && as.fala[0] === 'assieds-toi', as);
    // verbo sem nenhuma forma no tempo escolhido não vira página vazia
    const semPagina = await page.evaluate(() => { const r = {}, aviso0 = showToast; showToast = (m) => { r.aviso = m; }; CONJ_STATE.selectedTenses = ['imperatif'];
      CONJ_STATE.pickedVerbs = ['pouvoir', 'parler']; startConjFromSelection(); r.dois = CONJ_STATE.verbQueue.join();
      CONJ_STATE.verbQueue = []; CONJ_STATE.pickedVerbs = ['pouvoir']; startConjFromSelection(); r.um = CONJ_STATE.verbQueue.join();
      showToast = aviso0; return r; });
    L('pouvoir só no impératif: fica fora da sessão; sozinho, avisa', semPagina.dois === 'parler' && semPagina.um === '' && semPagina.aviso === 'Nenhum verbo nessa seleção', semPagina);
    L('zero pageerror', errors.length === 0, errors);
    await ctx.close();
  }

  // ---- Jogos: Passé composé ou Imparfait? ----
  {
    const data = await (async () => { const { page, errors, ctx } = await bootPage(browser, 'fr', port, 'light');
      await page.evaluate(() => switchTab('conjugaison'));
      const d = await page.evaluate(() => { const g = CONJ_GAMES.find(x => x.id === 'pc-imparfait'); return {
        n: g.items.length, per: g.perRound, a: g.items.filter(i => i.ans === 'a').length,
        bad: g.items.filter(i => !['a', 'b'].includes(i.ans) || !i.text['pt-BR'] || !i.text.en || !i.text.en.tr || !i.text.en.why || !i.text['pt-BR'].why
          || !(i.before + i[i.ans] + i.after).includes(i.clue)).map(i => i.id) }; });
      check('jogo: 22 frases aprovadas (11 de cada), 10 por partida, pt e en completos, pista dentro da frase', d.n === 22 && d.a === 11 && d.per === 10 && d.bad.length === 0, d);
      await page.click('#conj-mode-games');
      const l = await page.evaluate(() => ({ practiceHidden: document.getElementById('conj-practice-pane').hidden, cards: document.querySelectorAll('#conj-games-list .cg-game-card.cg-play').length, // só os que abrem (os "em breve" ficam de fora)
        sel: document.getElementById('conj-mode-games').getAttribute('aria-selected'), sub: document.querySelector('#conj-select-wrap .path-header p').hidden }));
      check('aba Jogos: lista de jogos no lugar da escolha', l.practiceHidden && l.cards === 4 && l.sel === 'true' && l.sub, l);
      // Etapa 5, regra 7 da dona: bloqueio DESLIGADO = só o selo "⭐ Premium" (sem cadeado) e o jogo abre para todos.
      // 2026-11-06: 1 jogo grátis por nível (etre-avoir, pc-imparfait) sem selo; os outros com "⭐ Premium".
      const lock = await page.evaluate(() => ({ badge: (document.querySelector('.cg-game-card[data-game="pc-auxiliaire"] .cg-premium') || {}).textContent, tab: (document.querySelector('#conj-mode-games [data-conj-games-seal]') || {}).textContent,
        seal: (document.querySelector('.cg-game-card[data-game="pc-auxiliaire"] .cg-premium') || {}).dataset?.cgSeal, flag: CONJ_GAMES_PAYWALL_ENABLED,
        freeSeal: ['etre-avoir', 'pc-imparfait'].map(id => !!document.querySelector('.cg-game-card[data-game="' + id + '"] .cg-premium')) }));
      check('jogos grátis (être ou avoir, PC ou imparfait) sem selo Premium', lock.freeSeal.join() === 'false,false', lock);
      check('Jogos são Premium: selo ⭐ Premium sem cadeado no cartão e na aba (bloqueio desligado)', lock.flag === false && /⭐/.test(lock.badge || '') && /Premium/.test(lock.badge || '') && !/🔒/.test(lock.badge || '') && lock.seal === 'open' && lock.tab === '⭐', lock);
      // Bloqueio LIGADO para uma conta grátis: selo + cadeado e a janela Premium PRÓPRIA dos Jogos (não a dos Desafios).
      await page.evaluate(p => { MY_PERMISSIONS = p; CONJ_GAMES_PAYWALL_ENABLED = true; isChallengesAdmin = () => false; PROFILE_CACHE = Object.assign({}, PROFILE_CACHE || {}, { username: 'aluna.teste' }); setConjMode('games'); }, require('../planos-permissoes/fixtures').permsFor('free'));
      const lk = await page.evaluate(() => ({ badge: (document.querySelector('.cg-game-card[data-game="pc-auxiliaire"] .cg-premium') || {}).textContent, tab: (document.querySelector('#conj-mode-games [data-conj-games-seal]') || {}).textContent }));
      check('bloqueio ligado, conta grátis: ⭐ Premium + cadeado no cartão e na aba', /⭐/.test(lk.badge || '') && /🔒/.test(lk.badge || '') && lk.tab === '⭐🔒', lk);
      // jogo grátis abre mesmo com o bloqueio ligado
      await page.click('.cg-play[data-game="pc-imparfait"]'); await page.evaluate(() => { const b = document.querySelector('[data-cg-start="short"]') || document.querySelector('[data-cg-start]'); if (b) b.click(); });
      const fr0 = await page.evaluate(() => ({ modal: getComputedStyle(document.getElementById('premium-games-modal')).display, playing: document.getElementById('conj-game-wrap').style.display }));
      check('bloqueio ligado: jogo grátis abre (sem janela Premium)', fr0.modal === 'none' && fr0.playing === 'block', fr0);
      await page.click('#conj-game-wrap .activity-exit-btn');
      await page.click('.cg-play[data-game="pc-auxiliaire"]'); await page.evaluate(() => { const b = document.querySelector('[data-cg-start="short"]') || document.querySelector('[data-cg-start]'); if (b) b.click(); });
      const pw = await page.evaluate(() => ({ modal: getComputedStyle(document.getElementById('premium-games-modal')).display, ch: getComputedStyle(document.getElementById('premium-challenges-modal')).display,
        text: document.getElementById('premium-games-modal').innerText, mail: (document.querySelector('#premium-games-modal a[data-premium-contact]') || {}).href || '', playing: document.getElementById('conj-game-wrap').style.display }));
      check('bloqueio ligado: abre a janela Premium dos Jogos (não a dos Desafios) em vez do jogo', pw.modal === 'flex' && pw.ch === 'none' && pw.playing !== 'block' && /Jogos da Conjugação/.test(pw.text) && !/Desafios do Módulo/.test(pw.text), pw);
      check('janela dos Jogos: botão Fale com a Prof. Brune com e-mail, @ e curso', pw.mail.startsWith('mailto:contato@profbrune.com.br') && decodeURIComponent(pw.mail).includes('@aluna.teste') && decodeURIComponent(pw.mail).includes('Francês') && /Fale com a Prof\. Brune/.test(pw.text), pw.mail);
      // Bloqueio ligado, aluno (tabela: Jogos ligados para Aluno): sem cadeado, joga.
      await page.evaluate(p => { document.getElementById('premium-games-modal').style.display = 'none'; MY_PERMISSIONS = p; setConjMode('games'); }, require('../planos-permissoes/fixtures').permsFor('student'));
      const st = await page.evaluate(() => ({ badge: (document.querySelector('.cg-game-card[data-game="pc-auxiliaire"] .cg-premium') || {}).textContent, tab: (document.querySelector('#conj-mode-games [data-conj-games-seal]') || {}).textContent }));
      check('bloqueio ligado, aluno: ⭐ Premium sem cadeado (a tabela libera)', !/🔒/.test(st.badge || '') && st.tab === '⭐', st);
      await page.evaluate(() => { CONJ_GAMES_PAYWALL_ENABLED = false; MY_PERMISSIONS = null; setConjMode('games'); });
      await page.click('.cg-play[data-game="pc-imparfait"]'); await page.evaluate(() => { const b = document.querySelector('[data-cg-start="short"]') || document.querySelector('[data-cg-start]'); if (b) b.click(); });
      await page.waitForSelector('.cg-choice');
      const q = await page.evaluate(() => ({ n: CONJ_GAMES_UI.state.order.length, focus: document.body.dataset.activityFocus, blank: !!document.querySelector('.cg-blank'),
        choices: document.querySelectorAll('.cg-choice').length,
        noSpoil: !document.querySelector('.cg-listen') && document.querySelector('.cg-panel .cg-tr').hidden }));
      check('partida com 10 frases, em modo foco, lacuna e 2 opções; sem 🔊 nem tradução antes de responder', q.n === 10 && q.focus === 'conjugaison' && q.blank && q.choices === 2 && q.noSpoil, q);
      const right = await page.evaluate(() => CONJ_GAMES_UI.state.order[0].ans);
      await page.waitForTimeout(350); // os atalhos ignoram de propósito os 0,3 s iniciais de cada pergunta (tecla segurada); 2026-11-28
      await page.keyboard.press(right === 'a' ? '2' : '1'); // tecla escolhe (errada, de propósito)
      await page.waitForTimeout(60);
      const f = await page.evaluate(() => ({ verdict: (document.querySelector('.painel-resposta.is-ok') ? 'ok' : 'no'), fill: document.querySelector('.cg-sentence .cg-fill').textContent,
        clue: !!document.querySelector('.cg-sentence .cg-clue'), why: document.querySelector('.painel-resposta .pr-explicacao').textContent.length, tr: document.querySelector('.painel-resposta .pr-trad').textContent,
        right: document.querySelector('.cg-choice.is-right').dataset.k, wrong: !!document.querySelector('.cg-choice.is-wrong'), svg: !!document.querySelector('.cg-timeline svg'),
        nextFocus: document.activeElement && document.activeElement.id }));
      const it0 = await page.evaluate(() => CONJ_GAMES_UI.state.order[0]);
      check('resposta: forma certa na lacuna, pista marcada, desenho, explicação e tradução pt', /no/.test(f.verdict) && f.fill === it0[it0.ans] && f.clue && f.svg && f.why > 20
        && f.tr === it0.text['pt-BR'].tr && f.right === it0.ans && f.wrong, f);
      check('foco vai para "Próxima frase"', f.nextFocus === 'cg-next', f.nextFocus);
      for (let i = 1; i <= 9; i++){
        await page.waitForTimeout(370);
        await page.click('#cg-next');
        await page.evaluate(() => { const it = CONJ_GAMES_UI.state.order[CONJ_GAMES_UI.state.idx]; document.querySelector('.cg-choice[data-k="' + it.ans + '"]').click(); });
      }
      await page.waitForTimeout(370);
      await page.click('#cg-next');
      const r = await page.evaluate(() => ({ score: document.querySelector('.cg-score').textContent.replace(/\s/g, ''), review: document.querySelectorAll('.cg-review li').length }));
      check('resultado 9/10 com 1 frase para revisar', r.score === '9/10' && r.review === 1, r);
      // Janela da sequência (🔥) só ao SAIR do resultado (decisão da autora, 2026-12-26; antes abria 500 ms depois, por cima da nota):
      // a 1ª partida do dia conta para a sequência, mas o resultado fica visível até a aluna sair dele. Guarda geral: tests/janela-sequencia/.
      await page.waitForTimeout(1200);
      const overResult = await page.evaluate(() => ({ modal: document.getElementById('streak-modal-overlay').style.display, pending: STATE.pendingStreakCelebration, result: !!document.querySelector('.cg-result') }));
      check('janela da sequência NÃO cobre o resultado da 1ª partida do dia (fica pendente)', overResult.modal !== 'flex' && overResult.pending === true && overResult.result, overResult);
      await page.click('#cg-mistakes');
      const streakOpen = await page.waitForFunction(() => getComputedStyle(document.getElementById('streak-modal-overlay')).display !== 'none', null, { timeout: 3000 }).then(() => true, () => false);
      check('ao sair do resultado ("Revisar erros") a janela da sequência aparece', streakOpen);
      if (streakOpen){
        await page.click('#streak-modal-continue-btn');
        await page.waitForTimeout(150);
        check('Continuar fecha a janela da sequência', await page.evaluate(() => getComputedStyle(document.getElementById('streak-modal-overlay')).display === 'none'));
      }
      const m = await page.evaluate(() => CONJ_GAMES_UI.state.order.map(x => x.id));
      check('"Praticar só os que errei" repete só a frase errada', m.length === 1 && m[0] === it0.id, m);
      await page.click('#conj-game-wrap .activity-exit-btn');
      check('sair pelo X sai do foco e volta à lista de jogos', await page.evaluate(() => !document.body.dataset.activityFocus && document.getElementById('conj-select-wrap').style.display === 'block'));
      // Site em inglês: nada em português no jogo.
      await page.evaluate(() => { window.getUiLang = () => 'en'; });
      await page.click('.cg-play[data-game="pc-imparfait"]'); await page.evaluate(() => { const b = document.querySelector('[data-cg-start="short"]') || document.querySelector('[data-cg-start]'); if (b) b.click(); });
      await page.waitForTimeout(350); // 0,3 s iniciais em que o atalho é ignorado (ver acima)
      await page.keyboard.press('1');
      const en = await page.evaluate(() => { const it = CONJ_GAMES_UI.state.order[0];
        return { tr: document.querySelector('.painel-resposta .pr-trad').textContent === it.text.en.tr, why: document.querySelector('.painel-resposta .pr-explicacao').textContent === it.text.en.why.replace(/[{}]/g, ''),
          tl: document.querySelector('.cg-timeline figcaption').textContent }; });
      check('site em inglês: tradução, explicação e legenda em inglês', en.tr && en.why && /^(passé composé|imparfait): a (point|line)/.test(en.tl), en);
      check('jogos: zero pageerror', errors.length === 0, errors);
      await ctx.close(); })();
  }

  // ---- Jogos A1 (2026-10-19): être x avoir, auxiliar do passé composé, tu x vous ----
  {
    const { page, errors, ctx } = await bootPage(browser, 'fr', port, 'light');
    await page.evaluate(() => switchTab('conjugaison'));
    const d = await page.evaluate(() => ['etre-avoir', 'pc-auxiliaire', 'tu-vous'].map(id => { const g = CONJ_GAMES.find(x => x.id === id);
      const ids = g.items.map(i => i.id);
      return { id, level: g.level, n: g.items.length, a: g.items.filter(i => i.ans === 'a').length, per: g.perRound, noSketch: !g.opts.a.sketch && !g.opts.b.sketch,
        dupIds: ids.length !== new Set(ids).size,
        bad: g.items.filter(i => !['a', 'b'].includes(i.ans) || i.a === i.b || !(i.before + i.after).includes(i.clue)
          || !['pt-BR', 'en'].every(l => i.text[l] && i.text[l].tr && i.text[l].why && i.text[l].why.length > 20)).map(i => i.id),
        // site em inglês sem português; pt-BR sem "pra" nem "--"
        enPt: g.items.filter(i => /[ãõ]|\b(você|não)\b/i.test(i.text.en.tr + ' ' + i.text.en.why)).map(i => i.id),
        // francês em azul (2026-10-19): toda explicação tem trecho entre {chaves}, balanceadas e sem aninhar
        unmarked: g.items.filter(i => ['pt-BR', 'en'].some(l => !/\{[^{}]+\}/.test(i.text[l].why) || /\{[^}]*\{|\}[^{]*\}/.test(i.text[l].why.replace(/\{[^{}]*\}/g, '')))).map(i => i.id),
        ptBad: g.items.filter(i => /\bpra\b|--/.test(i.text['pt-BR'].tr + ' ' + i.text['pt-BR'].why)).map(i => i.id),
        // só o auxiliar: com être, sujeito masculino e singular (concordância do particípio é A2)
        agree: id === 'pc-auxiliaire' ? g.items.filter(i => i.ans === 'b' && (/(ée|ées|és)$/.test(i.after.trim().split(' ')[0]) || /^(Elle|Elles|Ils|Nous|Vous) /.test(i.before))).map(i => i.id) : [] }; }));
    for (const g of d) check(`jogo ${g.id}: A1, 10 por partida, sem desenho, pt e en completos, pista na frase`,
      g.level === 'A1' && g.per === 10 && g.n >= 16 && g.a >= 6 && g.n - g.a >= 6 && g.noSketch && !g.dupIds && !g.bad.length && !g.unmarked.length && !g.enPt.length && !g.ptBad.length && !g.agree.length, g);
    await page.click('#conj-mode-games');
    // 2026-11-06 (etapa 2): o nível virou o grupo ("Nível A1"), não mais etiqueta dentro do cartão.
    const cards = await page.evaluate(() => [...document.querySelectorAll('#conj-games-list .cg-game-card.cg-play')].map(c => ({ level: c.closest('.challenges-level-section').dataset.level, game: c.dataset.game })));
    check('lista: 3 jogos A1 primeiro (grupo Nível A1), depois o A2', cards.map(c => c.level).join() === 'A1,A1,A1,A2' && cards[3].game === 'pc-imparfait', cards);
    if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/jogos-lista.png', fullPage: true });
    for (const id of ['etre-avoir', 'pc-auxiliaire', 'tu-vous']){
      await page.click(`.cg-play[data-game="${id}"]`); await page.evaluate(() => { const b = document.querySelector('[data-cg-start="short"]') || document.querySelector('[data-cg-start]'); if (b) b.click(); });
      await page.waitForSelector('.cg-choice');
      const it = await page.evaluate(() => CONJ_GAMES_UI.state.order[0]);
      const verb = await page.evaluate(() => (document.querySelector('.cg-verb') || {}).textContent || '');
      await page.keyboard.press(it.ans === 'a' ? '1' : '2');
      await page.waitForTimeout(60);
      const f = await page.evaluate(() => ({ verdict: (document.querySelector('.painel-resposta.is-ok') ? 'ok' : 'no'), svg: !!document.querySelector('.cg-timeline svg'),
        rule: (document.querySelector('.cg-timeline.cg-rule figcaption') || {}).textContent || '', clue: !!document.querySelector('.cg-sentence .cg-clue'),
        // 🔊 colado na frase e tradução logo abaixo dela, dentro do painel (2026-10-20)
        // 2026-11-11 (painel de resposta único): a frase com a tradução e o 🔊 ficam no painel, não mais no quadro de cima
        audioNear: !!document.querySelector('.painel-resposta .pr-frase [data-pr-ouvir]') && !document.querySelector('.cg-panel .cg-listen')
          && !!(document.querySelector('.painel-resposta .pr-trad') || {}).textContent && document.querySelector('.cg-panel .cg-tr').hidden,
        eyebrow: (document.querySelector('.cg-eyebrow') || {}).textContent || '',
        fr: document.querySelectorAll('.painel-resposta .cg-fr[lang="fr"]').length, braces: /[{}]/.test(document.getElementById('conj-game-content').textContent) }));
      check(`${id}: acerto, sem desenho, regra em quadro, pista marcada, francês em azul na explicação, verbo ${it.verb ? 'mostrado' : 'escondido'}`,
        /ok/.test(f.verdict) && !f.svg && f.rule.length > 10 && f.clue && f.fr >= 2 && !f.braces && f.audioNear && /A1/.test(f.eyebrow) && (it.verb ? verb === '(' + it.verb + ')' : verb === ''), { f, verb, it: it.id });
      if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + `/jogo-${id}.png`, fullPage: true });
      await page.click('#conj-game-wrap .activity-exit-btn');
    }
    await page.evaluate(() => { window.getUiLang = () => 'en'; });
    await page.click('.cg-play[data-game="tu-vous"]'); await page.evaluate(() => { const b = document.querySelector('[data-cg-start="short"]') || document.querySelector('[data-cg-start]'); if (b) b.click(); });
    await page.keyboard.press('1');
    const en = await page.evaluate(() => { const it = CONJ_GAMES_UI.state.order[0];
      return { title: document.querySelector('.cg-title').textContent, why: document.querySelector('.painel-resposta .pr-explicacao').textContent === it.text.en.why.replace(/[{}]/g, ''),
        rule: document.querySelector('.cg-rule figcaption').textContent }; });
    check('site em inglês: título, explicação e regra em inglês', en.title === 'Tu or vous?' && en.why && /^(tu|vous): /.test(en.rule) && !/[ãõ]|você/.test(en.rule), en);
    check('jogos A1: zero pageerror', errors.length === 0, errors);
    await ctx.close();
  }

  // Celular (390px): sem rolagem horizontal; tabela numa coluna só.
  const { page, errors, ctx } = await bootPage(browser, 'fr', port, 'light', { width: 390, height: 844 });
  await page.evaluate(() => switchTab('conjugaison'));
  await page.waitForSelector('#conj-tense-list .conj-check-item');
  const ov1 = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  check('celular: escolha sem rolagem horizontal', ov1);
  await startFixed(page);
  await page.waitForSelector('.conj-tense-box .conj-field input');
  const m = await page.evaluate(() => {
    const p = [0, 3].map(i => document.querySelector('.conj-field[data-idx="' + i + '"] input').getBoundingClientRect());
    return { oneCol: p[0].left === p[1].left && p[1].top > p[0].top, noOverflow: document.documentElement.scrollWidth <= window.innerWidth + 1 };
  });
  check('celular: tabela numa coluna (je ... ils, de cima para baixo)', m.oneCol, m);
  check('celular: prática sem rolagem horizontal', m.noOverflow, m);
  check('celular: zero pageerror', errors.length === 0, errors);
  await ctx.close();

  await browser.close(); server.close();
  console.log('Conjugação playwright: ' + passed + '/' + (passed + failed) + ' verificações' + (failed ? '' : ' — OK'));
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
