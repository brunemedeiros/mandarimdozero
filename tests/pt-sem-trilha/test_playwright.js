// Site /pt sem trilha (dona, 2026-11-29/30; docs/i18n/pt-sem-trilha-plano.md): abre sem erro, só em inglês, trilha com "Coming soon"
// (sem "Continue de onde parou"), faixa dos cartões da professora no Estudo e na Revisão, sessão só com os cartões dela,
// teclado de acentos do português, português de Portugal = Quase, sem Conjugação/Desafios/Metas e sem português na tela.
// Claro e escuro, 1200 e 390 de largura. Rodar: node tests/pt-sem-trilha/test_playwright.js   (SHOTS=dir para salvar capturas)
const { chromium } = require(require.resolve('playwright', { paths: [process.env.NODE_PATH || '/opt/node22/lib/node_modules'] }));
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..'), SHOTS = process.env.SHOTS || '';
const STUB = /const STUB = `([\s\S]*?)`;/.exec(fs.readFileSync(path.join(ROOT, 'tests/fase-i/test_playwright.js'), 'utf8'))[1];
// Mesmo detector de português do teste da regra "site em inglês não tem nada em português".
const SEM_PT = fs.readFileSync(path.join(ROOT, 'tests/i18n/test_sem_portugues_en.js'), 'utf8');
const PT_WORDS = eval(/const PT_WORDS = (\[[\s\S]*?\]);/.exec(SEM_PT)[1]);
const PT_RE = new RegExp('(?<![\\p{L}\\p{N}_.@/-])(' + PT_WORDS.join('|') + ')(?![\\p{L}\\p{N}_])', 'iu');
const PT_SUFFIX = /\p{L}(ção|ções|ão|ões|ã|õe)(?!\p{L})/iu;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
let passed = 0, failed = 0;
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x).slice(0, 400) : ''); } };

// Cartões da professora como o Banco os gera para um aluno de português (rbBuildCard: pergunta en, resposta pt).
const TEACHER_ROWS = [
  { id: 901, mode: 'normal', fields: [['en', 'to be down in the dumps'], ['pt', 'estar na fossa']] },
  { id: 902, mode: 'normal', fields: [['en', 'grandfather'], ['pt', 'avô']] },
  { id: 903, mode: 'type_answer', fields: [['en', 'Fix it: Eu vai na praia.\n(I go to the beach.)'], ['pt', 'Eu vou à praia.']] },
  { id: 904, mode: 'type_answer', fields: [['en', 'bus'], ['pt', 'ônibus']] },
  { id: 905, mode: 'cloze', fields: [['pt', 'Eu {{c1::moro}} no Brasil.'], ['en', 'I live in Brazil.']] },
];

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const port = server.address().port;
  const browser = await chromium.launch(); const errors = [];
  const combos = [['light', 1200], ['dark', 1200], ['light', 390], ['dark', 390]];
  for (const [theme, width] of combos) {
    const tag = `${theme}-${width}`;
    const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width, height: 900 }, colorScheme: theme });
    const page = await ctx.newPage(); page.on('pageerror', e => errors.push(`${tag}: ${e.message}`));
    await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
    await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase|\/shared\/vendor\/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    // Quem usa o /fr em português e passa pelo /pt: o /pt fica em inglês e NÃO muda a preferência do navegador.
    await page.addInitScript(() => { try { sessionStorage.setItem('guest_mode', '1'); localStorage.setItem('ui-language', 'pt-BR'); } catch (e) {} });
    await page.goto(`http://127.0.0.1:${port}/pt/index.html`);
    await page.waitForFunction(() => typeof STATE !== 'undefined' && document.querySelector('#units-grid .level-empty'), null, { timeout: 15000 });
    const L = (n, c, x) => check(`${tag} ${n}`, c, x);
    const ev = (fn, a) => page.evaluate(fn, a);
    const shot = async (name) => { if (SHOTS){ await page.waitForTimeout(350); await page.screenshot({ path: `${SHOTS}/pt-${tag}-${name}.png` }); } };
    await ev((theme) => { document.documentElement.setAttribute('data-theme', theme); saveState = async () => {}; CLASS_ACTIVE_TEACHER_ID = 'A'; }, theme);

    const base = await ev(() => ({ lang: getUiLang(), html: document.documentElement.lang, stored: localStorage.getItem('ui-language'),
      key: typeof progressBlockKey === 'function' ? progressBlockKey({}) : null, app: APP_KEY,
      tabs: [...document.querySelectorAll('[data-tab]')].map(b => b.dataset.tab),
      hasViews: ['view-conjugaison', 'view-challenges', 'view-dictation', 'view-goals'].filter(id => document.getElementById(id)),
      uiSelect: !!document.getElementById('ui-language-select'), continueCard: !!document.querySelector('.trail-continue'),
      empty: (document.querySelector('#units-grid .level-empty') || {}).innerText || '' }));
    L('site em inglês mesmo com o navegador em português', base.lang === 'en' && base.html === 'en', base);
    L('a preferência do navegador (do /fr) não muda', base.stored === 'pt-BR', base.stored);
    L('o progresso vai para portugues@en', base.app === 'portugues' && base.key === 'portugues@en', base.key);
    L('sem Conjugação, Desafios, Ditados e Metas', !base.tabs.some(t => ['conjugaison', 'challenges', 'dictation', 'goals'].includes(t)) && !base.hasViews.length, base);
    L('sem seletor de idioma da interface', !base.uiSelect);
    L('trilha: "Coming soon", sem "Continue de onde parou"', /Coming soon/i.test(base.empty) && !base.continueCard, base.empty);
    L('trilha sem cartões da professora: nenhuma faixa', await ev(() => !document.querySelector('#units-grid .class-review-banner')));

    // cartões da professora para hoje
    const n = await ev((rows) => {
      rows.forEach(r => {
        const row = { id: r.id, teacher_id: 'A', student_id: 'S1', language_app_key: APP_KEY, status: 'active', revision: 0, note: '', tags: [], front: 'x', back_trans: 'y',
          card_generation_mode: r.mode, deck_id: null, bank_item_id: r.id,
          fields: r.fields.map(([lang, value], i) => ({ id: 'f' + i, lang, role: null, content: { value }, audio: null, image: null, pinyinFieldId: null })) };
        buildEngineCardsFromRow(row, { origin: 'teacher', appKey: APP_KEY, idPrefix: 't' }).forEach(c => STATE.cards.push(c));
      });
      switchTab('path'); return classReviewTodayCount();
    }, TEACHER_ROWS);
    await page.waitForTimeout(350);
    L('há cartões da professora para hoje', n === TEACHER_ROWS.length, n);
    const tr = await ev(() => { const g = document.getElementById('units-grid'); const b = g.querySelector('.class-review-banner'); const g2 = document.getElementById('units-grid');
      return { has: !!b, first: !!b && g.firstElementChild === b, txt: b ? b.innerText : '', btn: b ? b.querySelector('.crb-cta').offsetHeight : 0,
        cont: !!document.querySelector('.trail-continue'), soon: !!g.querySelector('.level-empty'), ov: document.documentElement.scrollWidth <= window.innerWidth + 1 }; });
    L('trilha: faixa da professora no alto, "Coming soon" embaixo, sem "Continue"', tr.has && tr.first && tr.soon && !tr.cont && tr.txt.includes(String(n)), tr);
    L('trilha: botão de 44px e sem rolagem lateral', tr.btn >= 44 && tr.ov, tr);
    await shot('estudo');
    await ev(() => switchTab('review'));
    await page.waitForTimeout(350);
    L('Revisão: bloco dos cartões da professora (opção A)', await ev(() => !!document.querySelector('#class-review-banner.class-review-block')));
    L('Revisão: só cartões da professora, o resumo geral zerado some (não repete o bloco)', await ev(() => getComputedStyle(document.getElementById('review-today-widget')).display === 'none'));
    // 2026-12-21: o /pt não tem trilha; com a faixa e um cartão próprio para hoje, o botão geral diz "Study my decks"
    // (antes dizia "Study the path").
    const geral = await ev(() => {
      buildCardFromSelfFlashcard({ id: 7001, owner_id: 'S1', language_app_key: APP_KEY, status: 'active', revision: 0, front: 'casa', back_trans: 'house', front_is_target_language: true, tags: [], deck_id: null })
        .forEach(c => STATE.cards.push(c));
      renderReviewModeSelect();
      const b = document.getElementById('review-study-all-btn');
      return { txt: b ? b.textContent.trim() : null, want: t('review.today.studyMyDecks', { n: 0 }).replace(/\s*\(0\)$/, ''), path: t('review.today.studyPath', { n: 0 }).replace(/\s*\(0\)$/, '') };
    });
    L('Revisão: com um cartão próprio, o resumo geral volta', await ev(() => getComputedStyle(document.getElementById('review-today-widget')).display !== 'none'));
    L('Revisão: sem trilha, o botão geral diz "Study my decks" (nunca "Study the path")', !!geral.txt && geral.txt.startsWith(geral.want) && !geral.txt.startsWith(geral.path), geral);
    await shot('revisao');
    await page.click('#class-review-banner .crb-cta');
    await page.waitForFunction(() => STATE.reviewSessionClassReview === true, null, { timeout: 5000 });
    L('a sessão tem só cartões da professora', await ev(() => STATE.reviewQueue.length > 0 && STATE.reviewQueue.every(c => c.origin === 'teacher')));
    // Cartão de digitar: teclado do português e regra de Portugal
    const typed = await ev(() => {
      const q = STATE.reviewQueue; const i = q.findIndex(c => c.cardInstance && c.cardInstance.cardTypeId === 'type_answer' && /ônibus/.test(JSON.stringify(c)));
      if (i < 0) return null; const [c] = q.splice(i, 1); q.unshift(c); STATE.reviewIndex = 0; STATE.reviewCardState = null; renderReviewView();
      const keys = [...document.querySelectorAll('.fr-accent-picker button, .fr-accent-picker [data-char]')].map(b => b.textContent.trim());
      return { keys };
    });
    L('teclado de acentos do português (ã, õ, ç, â, ê, ô, á, é, í, ó, ú, à)', typed && ['ã', 'õ', 'ç', 'â', 'ê', 'ô', 'á', 'é', 'í', 'ó', 'ú', 'à'].every(k => typed.keys.includes(k)), typed);
    await shot('digitar');
    await page.fill('#review-card-mount input[type="text"], .review-type-input, input.type-answer-input', 'autocarro').catch(() => {});
    const filled = await ev(() => { const inp = document.querySelector('#view-review input[type="text"]'); return inp ? inp.value : null; });
    if (filled !== 'autocarro') await ev(() => { const inp = document.querySelector('#view-review input[type="text"]'); inp.value = 'autocarro'; inp.dispatchEvent(new Event('input', { bubbles: true })); });
    await page.keyboard.press('Enter').catch(() => {});
    await page.waitForTimeout(400);
    const ptpt = await ev(() => ({ st: STATE.reviewCardState, txt: (document.getElementById('view-review') || {}).innerText || '' }));
    L('português de Portugal ("autocarro" por "ônibus") = Quase, com a forma do Brasil', ptpt.st && ptpt.st.almost === true && /ônibus/.test(ptpt.txt), { st: ptpt.st, txt: ptpt.txt.slice(0, 300) });
    await shot('quase');
    // Nada de português na tela (Estudo, Revisão, Perfil, Configurações, Ranking)
    const found = [];
    for (const tab of ['path', 'review', 'profile', 'progress', 'friends', 'settings', 'leaderboard']) {
      await ev((t) => { STATE.reviewSessionClassReview = false; switchTab(t); }, tab);
      await page.waitForTimeout(350);
      const lines = await ev(() => {
        const vis = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
        const out = document.body.innerText.split('\n').map(s => s.trim()).filter(Boolean);
        document.querySelectorAll('[placeholder],[aria-label],[title],img[alt]').forEach(el => { if (!vis(el)) return; ['placeholder', 'aria-label', 'title', 'alt'].forEach(a => { const v = el.getAttribute(a); if (v && v.trim()) out.push(v.trim()); }); });
        return out;
      });
      lines.filter(s => (PT_RE.test(s) || PT_SUFFIX.test(s)) && !/estar na fossa|avô|ônibus|Eu vou à praia|Eu vai na praia|moro no Brasil|Português|Portugal/.test(s)).forEach(s => found.push(`${tab}: ${s.slice(0, 120)}`));
      if (tab === 'settings') await shot('configuracoes');
    }
    L('nenhum texto em português na tela', found.length === 0, [...new Set(found)].slice(0, 12));
    await ctx.close();
  }
  await browser.close(); server.close();
  if (errors.length) console.log('pageerrors:', errors.slice(0, 5));
  check('sem erros de página', errors.length === 0, errors);
  console.log(`site /pt sem trilha (navegador): ${passed}/${passed + failed} verificações${failed ? ' — ' + failed + ' FALHAS' : ' — OK'}`);
  process.exit(failed ? 1 : 0);
})();
