// Navegador de Decks (shared/deck-browser.js): barra do topo (Decks |
// Adicionar | Painel), tabela da Revisão, tela do Deck no formato do Anki,
// Painel em janela (filtros, lista, editor), Criar/Importar/Exportar,
// exclusão de Deck pessoal e o fim de "Meus Cartões". Playwright (Chromium
// real), FR + ZH.
// Harness da Fase H: convidado + Supabase stubado em memória; "autenticado"
// = CURRENT_USER setado depois do boot. O stub grava as escritas em
// own_flashcards/decks para conferir o que foi enviado ao banco.
// Rodar: node tests/deck-browser/test_playwright.js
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

async function bootPage(browser, lang, port, theme, viewport, semTrilha){
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: viewport || { width: 1200, height: 900 }, colorScheme: theme || 'light' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('dialog', d => d.accept());
  await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase|\/shared\/vendor\/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await page.addInitScript(() => { try { sessionStorage.setItem('guest_mode', '1'); } catch (e) {} });
  await page.goto(`http://127.0.0.1:${port}/${lang}/index.html`);
  // O /pt não tem trilha (STATE.cards fica vazio): só espera o estado e o modo visitante.
  await page.waitForFunction(ok => typeof STATE !== 'undefined' && STATE.cards && (ok || STATE.cards.length > 0) && CURRENT_USER === false, !!semTrilha, { timeout: 15000 });
  return { page, errors, ctx };
}

// Árvore: root(9000) > Meus Decks(9001) > Verbos(9002) > Irregulares(9003); Comida(9004)
//         root > Cartões da professora(9100)
//         Curso (9200, sem parent) > unidade (9201, ligada à 1ª unidade de UNITS)
async function setup(page){
  return page.evaluate(() => {
    const A = APP_KEY, U = 'u-db';
    CURRENT_USER = { id: U };
    const unit = UNITS.find(u => (u.vocab || []).length);
    STATE.unitProgress = STATE.unitProgress || {};
    STATE.unitProgress[unit.id] = { started: true, completed: true, lessonIdx: 99, lessonMisses: {} };
    STATE.decks = [
      { id: 9000, kind: 'root', name: A === 'frances' ? 'Francês' : 'Mandarim', owner_id: U, language_app_key: A, parent_deck_id: null },
      { id: 9001, kind: 'personal_root', name: 'Meus Decks', owner_id: U, language_app_key: A, parent_deck_id: 9000 },
      { id: 9002, kind: 'personal', name: 'Verbos', owner_id: U, language_app_key: A, parent_deck_id: 9001 },
      { id: 9003, kind: 'personal', name: 'Irregulares', owner_id: U, language_app_key: A, parent_deck_id: 9002 },
      { id: 9004, kind: 'personal', name: 'Comida', owner_id: U, language_app_key: A, parent_deck_id: 9001 },
      { id: 9100, kind: 'teacher_root', name: 'Cartões da professora', owner_id: U, teacher_id: 't', language_app_key: A, parent_deck_id: 9000 },
      { id: 9200, kind: 'course', name: 'Curso', owner_id: null, language_app_key: A, parent_deck_id: null, course_unit_id: null },
      { id: 9201, kind: 'course', name: unit.title, owner_id: null, language_app_key: A, parent_deck_id: 9200, course_unit_id: String(unit.id) },
      // Unidade que o aluno nunca abriu: não pode aparecer como Deck.
      { id: 9202, kind: 'course', name: 'Unidade bloqueada', owner_id: null, language_app_key: A, parent_deck_id: 9200, course_unit_id: String((UNITS.find(u => u.id !== unit.id && (u.vocab || []).length) || {}).id) },
    ];
    STATE.courseDecksLoaded = true;
    assignCourseDeckIds(STATE.cards, buildCourseDeckIndex(STATE.decks, A));
    const rows = [
      { id: 501, deck_id: 9002, front: 'aller', back_trans: 'ir', tags: ['verbo'] },
      { id: 502, deck_id: 9003, front: 'être', back_trans: 'ser', tags: ['verbo', 'irregular'] },
      { id: 503, deck_id: 9004, front: 'pain', back_trans: 'pão', tags: ['comida'] },
      { id: 504, deck_id: 9004, front: 'eau', back_trans: 'água', tags: [] },
    ].map(r => Object.assign({ owner_id: U, language_app_key: A, status: 'active', revision: 0, front_is_target_language: true }, r));
    window.__DB.own_flashcards = rows.map(r => Object.assign({}, r));
    window.__DB.decks = STATE.decks.map(d => Object.assign({}, d));
    // Aluno vinculado à professora neste idioma (senão "Cartões da professora" some).
    window.__DB.teacher_students = [{ id: 1, teacher_id: 't', student_id: U, language_app_key: A, status: 'active' }];
    DECK_BROWSER.teacherLink = {};
    rows.forEach(r => buildCardFromSelfFlashcard(r).forEach(c => STATE.cards.push(c)));
    // 1 cartão da professora no teacher_root
    buildCardFromTeacherFlashcard({ id: 601, teacher_id: 't', student_id: U, language_app_key: A, status: 'active', revision: 0, front: 'prof', back_trans: 'p', front_is_target_language: true, tags: ['aula'], deck_id: 9100 }).forEach(c => STATE.cards.push(c));
    try { localStorage.removeItem('deckBrowserCollapsed:' + A); } catch (e) {}
    const kidsIds = deckBrowserChildren(STATE.decks, 9200).map(d => d.id);
    return { lockedHidden: !kidsIds.includes(9202) && kidsIds.includes(9201), unitTitle: unit.title, courseCards: STATE.cards.filter(c => c.deckId === 9201).length };
  });
}


const SHOTS = process.env.SHOT_DIR || require('os').tmpdir();
const shot = (page, name) => page.screenshot({ path: path.join(SHOTS, name + '.png') });

// Funções de rede dos cartões próprios trocadas por versões em memória.
async function stubOwn(page){
  await page.evaluate(() => {
    fetchMyOwnFlashcards = async () => window.__DB.own_flashcards.map(r => Object.assign({}, r));
    fetchDecksForLanguage = async () => STATE.decks.map(d => Object.assign({}, d));
    ensureDecksForCurrentUser = async () => ({ ok: true, rootDeckId: 9000, personalRootDeckId: 9001 });
    hasActiveTeacherLink = async () => false;
    fetchMyPlanTier = async () => 'premium';
    window.__created = []; window.__updated = [];
    createOwnFlashcard = async ({ nativeState, deckId }) => {
      const row = Object.assign({ id: 700 + window.__created.length, owner_id: CURRENT_USER.id, language_app_key: APP_KEY, status: 'active', revision: 0, deck_id: deckId },
        nativeContentColumnsFromEditorState(nativeState));
      window.__created.push(row); window.__DB.own_flashcards.push(Object.assign({}, row));
      return { ok: true, card: row };
    };
    updateOwnFlashcardContent = async (id, payload) => {
      window.__updated.push({ id, payload });
      const r = window.__DB.own_flashcards.find(x => x.id === id);
      if (r && payload.nativeState) Object.assign(r, nativeContentColumnsFromEditorState(payload.nativeState), { revision: payload.revision });
      return { ok: true };
    };
    createPersonalDeck = async ({ name, parentDeckId }) => {
      const deck = { id: 9500 + STATE.decks.length, kind: 'personal', name: name.trim(), owner_id: CURRENT_USER.id, language_app_key: APP_KEY, parent_deck_id: parentDeckId };
      window.__DB.decks.push(Object.assign({}, deck));
      return { ok: true, deck };
    };
  });
}

// ⋯ dos Decks DE VERDADE no celular, perto do fim da tela (regras 1 e 2 de .claude/rules/menus-suspensos.md; 2026-12-29):
// empurra a barra de Decks para logo acima da barra fixa de baixo, toca no ⋯ e confere que a lista abre para cima, cabe inteira
// acima da barra de baixo (nada escondido atrás dela) e que cada item tem 44 px. Antes só havia o teste com uma cópia do ⋯.
// Duas alturas: 12 px e 90 px da barra (a 70-110 px a lista abria para baixo e o último item ficava atrás da barra; 2026-12-29).
async function confereMaisDecksCelular(page, lang, folga){
  const pos = await page.evaluate(gap => {
    const barra = document.querySelector('#review-deck-topbar-home');
    const sum = barra.querySelector('.deck-more-menu > summary');
    const nav = document.getElementById('app-bottom-nav');
    const navTop = nav && nav.getClientRects().length ? nav.getBoundingClientRect().top : innerHeight;
    const esp = document.createElement('div'); esp.id = 'teste-espaco-mais'; esp.style.height = '2000px';
    barra.parentNode.insertBefore(esp, barra);
    window.scrollBy(0, sum.getBoundingClientRect().bottom - (navTop - gap));
    return { navTop, sumBottom: sum.getBoundingClientRect().bottom };
  }, folga);
  const q = ` (${folga} px acima da barra de baixo)`;
  check(lang + ' celular: ⋯ dos Decks posto' + q + ' (preparação)', Math.abs(pos.sumBottom - (pos.navTop - folga)) <= 2, pos);
  await page.click('#review-deck-topbar-home .deck-more-menu > summary');
  await page.waitForTimeout(320);   // a lista cresce em --mov-menu-abre (200 ms)
  const r = await page.evaluate(() => {
    const m = document.querySelector('#review-deck-topbar-home .deck-more-menu'), l = m.querySelector('.deck-more-menu-list');
    const nav = document.getElementById('app-bottom-nav');
    const navTop = nav && nav.getClientRects().length ? nav.getBoundingClientRect().top : innerHeight;
    const lr = l.getBoundingClientRect();
    return { open: m.open, abre: m.getAttribute('data-abre'), top: Math.round(lr.top), bottom: Math.round(lr.bottom), navTop: Math.round(navTop),
      alt: [...l.querySelectorAll('[role="menuitem"]')].map(b => b.offsetHeight) };
  });
  check(lang + ' celular: ⋯ dos Decks de verdade abre para cima' + q, r.open && r.abre === 'acima', r);
  check(lang + ' celular: lista do ⋯ inteira na tela e acima da barra de baixo' + q, r.top >= 0 && r.bottom <= r.navTop, r);
  check(lang + ' celular: itens do ⋯ dos Decks com 44 px' + q, r.alt.length >= 2 && r.alt.every(x => x >= 44), r.alt);
  await page.keyboard.press('Escape'); await page.waitForTimeout(260);
  await page.evaluate(() => { document.getElementById('teste-espaco-mais')?.remove(); window.scrollTo(0, 0); });
}

const listRows = page => page.evaluate(() => Array.from(document.querySelectorAll('#deck-panel-modal [data-panel-open-note]')).map(r => r.dataset.panelOpenNote));

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  for (const lang of ['fr', 'zh']){
    console.log('== ' + lang);
    const { page, errors, ctx } = await bootPage(browser, lang, port);
    const s = await setup(page);
    check('unidade bloqueada/não vista fica oculta, a em andamento aparece (' + lang + ')', s.lockedHidden, s);
    await stubOwn(page);
    check(lang + ' setup: cartões da trilha no Course Deck da unidade', s.courseCards > 0, s);

    // ---- 0) Meus Cartões não existe mais ----
    const gone = await page.evaluate(() => ({ btn: !!document.getElementById('review-my-flashcards-btn'), route: hashToRoute('#/my-flashcards'), imp: hashToRoute('#import=abc') }));
    check(lang + ' sem botão Meus Cartões; endereço antigo abre a Revisão', !gone.btn && gone.route.tab === 'review' && gone.imp.tab === 'review', gone);

    // ---- 0b) Link de cartões espremido (#importz=, pedido da autora, 2026-12-26) e o antigo (#import=) continuando a abrir ----
    const zip = await page.evaluate(async () => {
      const cards = Array.from({ length: 10 }, (_, i) => ({ front: 'la boulangère ' + i + ' 你好', frontPinyin: i % 2 ? 'nǐ hǎo' : null, backTrans: 'a padeira ' + i + ' ção',
        note: i % 3 ? null : 'Usado no dia a dia.', frontIsTargetLanguage: true, tags: ['unidade-3'] }));
      const payload = { languageAppKey: APP_KEY, cards };
      const h = await myFlashcardsShareHash(payload);
      const volta = await myFlashcardsDecodeShare(myFlashcardsShareParam('#' + h));
      const antigoH = 'import=' + btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
      const antigo = await myFlashcardsDecodeShare(myFlashcardsShareParam('#' + antigoH));
      let quebrado = false;
      try { await myFlashcardsDecodeShare(myFlashcardsShareParam('#importz=nao-e-um-link-de-verdade')); } catch (e) { quebrado = true; }
      return { espremido: h.startsWith('importz='), seguro: /^importz=[A-Za-z0-9_-]+$/.test(h), curto: h.length, longo: antigoH.length,
        igual: JSON.stringify(volta) === JSON.stringify(payload), antigoIgual: JSON.stringify(antigo) === JSON.stringify(payload),
        quebrado, rota: hashToRoute('#importz=abc').tab, nada: myFlashcardsShareParam('#/review') };
    });
    check(lang + ' link de cartões sai espremido (#importz=, só letras seguras para endereço)', zip.espremido && zip.seguro, zip);
    check(lang + ' link espremido bem menor que o antigo (10 cartões)', zip.curto < zip.longo / 2, zip);
    check(lang + ' link espremido volta exatamente aos mesmos cartões (acento, hanzi, pinyin)', zip.igual, zip);
    check(lang + ' link antigo (#import=) continua abrindo', zip.antigoIgual, zip);
    check(lang + ' link espremido quebrado dá erro (vira o aviso de link corrompido)', zip.quebrado, zip);
    check(lang + ' #importz= abre a Revisão; endereço sem link não é link', zip.rota === 'review' && zip.nada === null, zip);
    const abre = await page.evaluate(async () => {
      const orig = window.confirmAndImportMyFlashcards, hashAntes = location.hash;
      let recebido = null;
      window.confirmAndImportMyFlashcards = (p) => { recebido = p; };
      const h = await myFlashcardsShareHash({ languageAppKey: APP_KEY, cards: [{ front: 'bonjour', frontPinyin: null, backTrans: 'bom dia', note: null, frontIsTargetLanguage: true, tags: [] }] });
      history.replaceState(null, '', location.pathname + '#' + h);
      await maybeAutoImportFromUrl();
      const limpo = !/import/.test(location.hash);
      window.confirmAndImportMyFlashcards = orig;
      history.replaceState(null, '', location.pathname + hashAntes);
      return { frente: recebido && recebido.cards[0].front, limpo, formato: h.split('=')[0] };
    });
    check(lang + ' abrir o site com o link espremido entrega os cartões para importar e limpa o endereço', abre.frente === 'bonjour' && abre.limpo, abre);

    // ---- 1) Tabela + barra do topo ----
    await page.evaluate(() => switchTab('review'));
    await page.waitForSelector('#review-decks-table table.deck-table', { timeout: 8000 });
    const table = await page.evaluate(() => {
      const rows = Array.from(document.querySelectorAll('#review-decks-table tbody tr[data-deck-row]')).map(tr => ({
        id: tr.dataset.deckRow, name: tr.querySelector('.deck-table-link').textContent,
        nums: Array.from(tr.querySelectorAll('.deck-table-num')).map(td => Number(td.textContent)),
      }));
      const head = Array.from(document.querySelectorAll('#review-decks-table th')).map(th => th.textContent);
      const num = document.querySelector('#review-decks-table .deck-table-num'), th = document.querySelectorAll('#review-decks-table th')[1];
      const bar = document.querySelector('#review-deck-topbar-home .deck-topbar');
      const wrap = document.getElementById('review-mode-select-wrap').getBoundingClientRect();
      const b = bar.getBoundingClientRect();
      return { rows, head, studyBtns: document.querySelectorAll('#review-decks-table [data-study-deck], #review-decks-table .btn-primary').length,
        align: [getComputedStyle(num).textAlign, getComputedStyle(th).textAlign],
        bar: Array.from(bar.querySelectorAll(':scope > button, :scope > details > summary')).map(x => x.textContent.trim()), barCenter: Math.abs((b.left + b.right) / 2 - (wrap.left + wrap.right) / 2),
        homeBtns: document.querySelectorAll('#review-decks-table .deck-home-actions, #review-decks-table .deck-more-menu').length,
        createRow: (() => { const r = document.querySelector('#review-decks-table .deck-table-create-row'); const prev = r && r.previousElementSibling; return { text: r ? r.textContent.trim() : null, afterPersonal: !!(prev && ['9001','9002','9003','9004'].includes(prev.dataset.deckRow)) }; })(),
        modesLabel: Array.from(document.querySelectorAll('#view-review .section-label')).some(x => x.textContent.trim() === 'Outros modos'),
        spacer: !!document.querySelector('#view-review .review-modes-spacer'),
        tagFilter: !!document.getElementById('review-tag-filter-wrap'),
        moreItems: Array.from(document.querySelectorAll('#review-deck-topbar-home .deck-more-menu-list button')).map(x => x.textContent.trim()),
        decksLabel: Array.from(document.querySelectorAll('#view-review .section-label')).some(x => x.textContent.trim() === 'Decks') };
    });
    check(lang + ' cabeçalho Deck|Novo|Aprendendo|Revisar', table.head.join('|') === 'Deck|Novo|Aprendendo|Revisar', table.head);
    const ids = table.rows.map(r => r.id);
    check(lang + ' sem linha da raiz do idioma; começa pela Trilha de Estudo', !ids.includes('lang') && ids[0] === '9200' && table.rows[0].name === 'Trilha de Estudo', table.rows[0]);
    // 2026-10-14: "Cartões da professora" saiu da Revisão (fica em Aluno > Revisão).
    check(lang + ' mostra Meus Decks e subdecks pessoais, sem Cartões da professora', ['9001', '9002', '9003', '9004'].every(i => ids.includes(i)) && !ids.includes('9100'), ids);
    check(lang + ' Trilha começa fechada', !ids.includes('9201'), ids);
    check(lang + ' sem botão Estudar na tabela', table.studyBtns === 0, table.studyBtns);
    check(lang + ' números centralizados embaixo das colunas', table.align.join() === 'center,center', table.align);
    check(lang + ' barra do topo: Decks | Adicionar | Painel | Configurar, centralizada', table.bar.join('|') === 'Decks|Adicionar|Painel|Configurar|⋯' && table.barCenter < 3, table);

    // ---- 1b) Outros modos numa fileira só; sem bloco Flashcard ----
    const modes = await page.evaluate(() => {
      const row = document.getElementById('review-mode-cards-praticar');
      const cards = Array.from(row.querySelectorAll('.review-mode-card'));
      const tops = cards.map(c => Math.round(c.getBoundingClientRect().top));
      return { ids: cards.map(c => c.id), sameRow: new Set(tops).size === 1, flash: !!document.getElementById('mode-card-flashcard'),
        revisar: !!document.getElementById('review-mode-cards-revisar'), studyAll: !!document.getElementById('review-study-all-btn'),
        widget: document.getElementById('review-today-widget').textContent };
    });
    check(lang + ' Speed Review, Palavras difíceis e Combinar na mesma fileira', modes.ids.join() === 'mode-card-speed,mode-card-hard,mode-card-match' && modes.sameRow, modes);
    // 2026-12-04 (decisão da autora): um número só = o que o JOGO mostra (fila de speedReviewTodayCount), não a divisão da tabela.
    const speed = await page.evaluate(() => {
      const el = document.getElementById('mode-card-speed');
      const n = Number(el.querySelector('.count').textContent);
      const exp = getStudyQueue(speedReviewPool(), { scope: 'due', newCardsLimit: STATE.studySettings.newCardsPerDay }).length;
      return { n, exp, split: !!el.querySelector('.speed-split'), disabled: el.disabled };
    });
    check(lang + ' Revisão rápida mostra um número só, o da fila do jogo, e desativa com 0', speed.n === speed.exp && !speed.split && speed.disabled === (speed.exp === 0), speed);
    check(lang + ' sem bloco Flashcard nem seção Revisar', !modes.flash && !modes.revisar, modes);
    const queueLen = await page.evaluate(() => getStudyQueue(eligibleReviewPool(), { scope: 'due', newCardsLimit: STATE.studySettings.newCardsPerDay }).length);
    check(lang + ' "Estudar todos os Decks" só quando há o que estudar', modes.studyAll === queueLen > 0, { modes, queueLen });

    // ---- 1c) Sem vínculo ativo com professora: "Cartões da professora" some ----
    const noLink = await page.evaluate(async () => {
      window.__DB.teacher_students[0].status = 'removed';
      DECK_BROWSER.teacherLink = {};
      await renderReviewDeckTable();
      const ids = Array.from(document.querySelectorAll('#review-decks-table tbody tr[data-deck-row]')).map(tr => tr.dataset.deckRow);
      window.__DB.teacher_students[0].status = 'active';
      DECK_BROWSER.teacherLink = {};
      await renderReviewDeckTable();
      const back = Array.from(document.querySelectorAll('#review-decks-table tbody tr[data-deck-row]')).map(tr => tr.dataset.deckRow);
      return { ids, back };
    });
    check(lang + ' sem vínculo ativo: Cartões da professora não aparece', !noLink.ids.includes('9100') && noLink.ids.includes('9001'), noLink);
    check(lang + ' com vínculo ativo: continua fora da Revisão (aba Aluno > Revisão)', !noLink.back.includes('9100') && noLink.back.includes('9001'), noLink);

    check(lang + ' sem linha de botões embaixo da tabela', table.homeBtns === 0, table.homeBtns);
    check(lang + ' "+ Criar Deck" é um link discreto logo abaixo de Meus Decks', table.createRow.text === '+ Criar Deck' && table.createRow.afterPersonal, table.createRow);
    check(lang + ' sem título "Outros modos", com espaço acima dos modos', !table.modesLabel && table.spacer, table);
    check(lang + ' Configurar sem filtro de tags', !table.tagFilter, table.tagFilter);
    check(lang + ' menu ⋯ (ao lado de Configurar) tem Importar e Exportar', table.moreItems.length === 2 && /^Importar arquivo/.test(table.moreItems[0]) && table.moreItems[1] === 'Exportar', table.moreItems);
    check(lang + ' sem o título DECKS', !table.decksLabel);
    const meus = await page.evaluate(() => getDeckCounts(STATE.decks, 9001, eligibleDeckReviewPool()).new);
    check(lang + ' Novo de Meus Decks = 4', table.rows.find(r => r.id === '9001').nums[0] === 4 && meus === 4, table.rows.find(r => r.id === '9001'));
    await page.click('[data-deck-toggle="9200"]');
    check(lang + ' abrir a Trilha mostra a unidade', (await page.evaluate(() => Array.from(document.querySelectorAll('#review-decks-table tbody tr[data-deck-row]')).map(tr => tr.dataset.deckRow))).includes('9201'));
    if (lang === 'fr') await shot(page, 'deck-home-fr');

    // ---- 1b) Criar Deck ----
    await page.click('[data-deck-create]');
    await page.fill('#deck-create-name', 'Viagem');
    await page.click('[data-deck-create-save]');
    await page.waitForFunction(() => STATE.decks.some(d => d.name === 'Viagem'));
    const created = await page.evaluate(() => Array.from(document.querySelectorAll('#review-decks-table .deck-table-link')).map(b => b.textContent));
    check(lang + ' Criar Deck: aparece na tabela', created.includes('Viagem'), created);

    // ---- 2) Tela do Deck ----
    await page.click('[data-deck-open="9002"]');
    const detail = await page.evaluate(() => {
      const w = document.getElementById('review-deck-wrap');
      return { visible: w.style.display !== 'none', modesHidden: document.getElementById('review-mode-select-wrap').style.display === 'none',
        title: w.querySelector('.deck-overview-title').textContent,
        labels: Array.from(w.querySelectorAll('.deck-overview-counts dt')).map(n => n.textContent),
        nums: Array.from(w.querySelectorAll('.deck-overview-counts dd')).map(n => Number(n.textContent)),
        study: !!w.querySelector('[data-deck-study]'), bar: Array.from(w.querySelectorAll('.deck-topbar > button, .deck-topbar > details > summary')).map(b => b.textContent.trim()),
        footer: Array.from(w.querySelectorAll('.deck-overview-footer button')).map(b => b.textContent.trim()), hash: location.hash };
    });
    check(lang + ' tela do Deck no lugar da tela de modos', detail.visible && detail.modesHidden, detail);
    check(lang + ' tela do Deck: nome com caminho', detail.title === 'Meus Decks › Verbos', detail.title);
    check(lang + ' tela do Deck: Novo/Aprendendo/Revisar + Estudar agora', detail.labels.join('|') === 'Novo|Aprendendo|Revisar' && detail.nums[0] === 2 && detail.study, detail);
    check(lang + ' tela do Deck: mesma barra do topo', detail.bar.join('|') === 'Decks|Adicionar|Painel|Configurar|⋯', detail.bar);
    check(lang + ' tela do Deck pessoal: Criar subdeck, Renomear, Publicar, Apagar', ['Criar subdeck', 'Renomear', 'Apagar'] /* Etapa 7 (2026-10-31): Excluir -> Apagar */.every(b => detail.footer.includes(b)) && detail.footer.some(b => /Publicar|Público|Privado/.test(b)), detail.footer);
    check(lang + ' tela do Deck tem endereço próprio', detail.hash === '#/review/decks/9002', detail.hash);
    if (lang === 'fr'){ await shot(page, 'deck-detail-fr'); await page.evaluate(() => openReviewSettingsModal()); await shot(page, 'deck-settings-fr'); await page.evaluate(() => closeReviewSettingsModal()); }
    await page.click('[data-deck-study]');
    const sess = await page.evaluate(() => ({ deck: STATE.reviewSessionDeckId, n: STATE.reviewQueue.length, ids: STATE.reviewQueue.map(c => c.rowId).sort() }));
    check(lang + ' Estudar agora: Deck + subdecks', sess.deck === 9002 && sess.n === 2 && sess.ids.join() === '501,502', sess);
    await page.click('#flashcard');
    const reveal = await page.evaluate(() => ({ grades: document.querySelectorAll('#review-content .grade-btn').length, more: !!document.getElementById('review-more-btn'), txt: document.getElementById('review-content').textContent.includes('Rever mais') }));
    check(lang + ' cartão revelado: 4 notas e sem "Rever mais"', reveal.grades === 4 && !reveal.more && !reveal.txt, reveal);
    await page.evaluate(() => backToReviewModeSelect());
    // 2026-12-04 (decisão da autora): Deck com cartões mas nada para hoje = "Estudar agora" desativado + "Nada para hoje neste Deck".
    const nothing = await page.evaluate(() => {
      const cards = getStudyScopeForDeck(STATE.decks, 9002, eligibleDeckReviewPool());
      const saved = cards.map(c => ({ c, state: c.state, reps: c.reps, due: c.due }));
      cards.forEach(c => Object.assign(c, { state: 'review', reps: 3, due: Date.now() + 5 * 86400000 }));
      openDeckDetail(9002);
      const w = document.getElementById('review-deck-wrap');
      const btn = w.querySelector('.deck-overview-study');
      const out = { disabled: !!(btn && btn.disabled), clickable: !!w.querySelector('[data-deck-study]'), msg: (w.querySelector('.deck-overview-empty-msg') || {}).textContent };
      saved.forEach(x => Object.assign(x.c, { state: x.state, reps: x.reps, due: x.due }));
      backToDeckTable();
      return out;
    });
    check(lang + ' Deck sem nada para hoje: Estudar agora desativado com o motivo', nothing.disabled && !nothing.clickable && nothing.msg === 'Nada para hoje neste Deck', nothing);

    // Renomear
    await page.evaluate(() => openDeckDetail(9002));
    await page.evaluate(() => { renamePersonalDeck = async () => ({ ok: true }); });
    await page.click('[data-deck-rename]');
    await page.fill('#deck-rename-name', 'Verbos 2');
    await page.click('[data-deck-rename-save]');
    await page.waitForFunction(() => document.querySelector('.deck-overview-title').textContent.includes('Verbos 2'));
    check(lang + ' Renomear muda o nome na tela', true);
    await page.evaluate(() => { STATE.decks.find(d => d.id === 9002).name = 'Verbos'; });

    // Trilha: sem rodapé de Deck pessoal, com aviso; Adicionar vai para Meus Decks
    await page.evaluate(() => openDeckDetail(9201));
    const course = await page.evaluate(() => { const w = document.getElementById('review-deck-wrap'); return { footer: !!w.querySelector('.deck-overview-footer'), hint: w.textContent.includes('vêm das lições'), title: w.querySelector('.deck-overview-title').textContent }; });
    check(lang + ' tela da unidade da Trilha: sem botões de Deck pessoal, com aviso', !course.footer && course.hint && course.title.startsWith('Trilha de Estudo › '), course);
    await page.click('#review-deck-wrap [data-topbar-add]');
    await page.waitForSelector('#add-card-modal #my-flashcard-deck');
    check(lang + ' Adicionar na Trilha usa Meus Decks', await page.evaluate(() => document.querySelector('#add-card-modal #my-flashcard-deck').value) === '9001');
    await page.keyboard.press('Escape');

    // ---- 3) Adicionar: janela com o Deck da tela, campos já com idioma ----
    await page.evaluate(() => openDeckDetail(9004));
    await page.click('#review-deck-wrap [data-topbar-add]');
    await page.waitForFunction(() => { const s = document.querySelector('#add-card-modal #my-flashcard-deck'); return s && s.value === '9004'; });
    const add = await page.evaluate(() => ({ tab: document.getElementById('app').dataset.activeTab, langs: Array.from(document.querySelectorAll('#add-card-modal [data-field-lang]')).map(s => s.value), study: STUDY_LANG_FOR_APP_KEY[APP_KEY] }));
    check(lang + ' Adicionar: janela por cima, com o Deck da tela', add.tab === 'review', add);
    check(lang + ' Adicionar: 2 campos, 1º no idioma estudado e 2º em português', add.langs.join() === add.study + ',pt-BR', add);
    const inputs = await page.$$('#add-card-modal [data-field-content]');
    await inputs[0].fill('fromage'); await inputs[1].fill('queijo');
    if (lang === 'fr') await shot(page, 'deck-add-fr');
    await page.click('#add-card-modal #my-create-flashcard-btn');
    await page.waitForFunction(() => window.__created.length === 1 && document.querySelector('#add-card-modal .add-card-done'), null, { timeout: 8000 });
    const made = await page.evaluate(() => ({ row: window.__created[0], inState: STATE.cards.some(c => c.origin === 'self' && c.rowId === window.__created[0].id && c.deckId === 9004),
      stillOpen: !!document.getElementById('add-card-modal'), empty: Array.from(document.querySelectorAll('#add-card-modal [data-field-content]')).every(i => !i.value), deck: document.querySelector('#add-card-modal #my-flashcard-deck').value }));
    check(lang + ' Adicionar: cria no Deck e entra no STATE', made.row.deck_id === 9004 && made.inState, made);
    check(lang + ' Adicionar: continua aberta, limpa, no mesmo Deck', made.stillOpen && made.empty && made.deck === '9004', made);
    await page.click('#add-card-modal [data-add-card-close]');
    const afterClose = await page.evaluate(() => ({ modal: !!document.getElementById('add-card-modal'), novo: Number(document.querySelector('#review-deck-wrap .deck-overview-counts dd').textContent) }));
    check(lang + ' fechar atualiza a contagem (Comida: 2 -> 3)', !afterClose.modal && afterClose.novo === 3, afterClose);
    await page.evaluate(() => { STATE.cards = STATE.cards.filter(c => !(c.origin === 'self' && c.rowId === 700)); window.__DB.own_flashcards = window.__DB.own_flashcards.filter(r => r.id !== 700); });

    // ---- 4) Painel em janela ----
    await page.evaluate(() => openDeckDetail(9001));
    await page.click('#review-deck-wrap [data-topbar-panel]');
    await page.waitForSelector('#deck-panel-modal [data-panel-open-note]');
    await page.waitForFunction(() => DECK_BROWSER.panel && DECK_BROWSER.panel.ctx);
    await page.click('#deck-panel-modal [data-tagmenu-trigger]');
    const panel = await page.evaluate(() => ({
      overlay: !!document.querySelector('#deck-panel-modal.app-modal-overlay'), under: document.getElementById('review-deck-wrap').style.display === 'block',
      hash: location.hash, side: Array.from(document.querySelectorAll('#deck-panel-modal [data-panel-scope]')).map(b => b.textContent),
      active: document.querySelector('#deck-panel-modal [data-panel-scope].is-active').dataset.panelScope,
      tags: Array.from(document.querySelectorAll('#deck-panel-modal [data-tagmenu-tag]')).map(b => b.dataset.tagmenuTag).sort(),
      cols: getComputedStyle(document.querySelector('#deck-panel-modal [data-panel-grid]')).gridTemplateColumns.split(' ').length }));
    await page.keyboard.press('Escape');
    check(lang + ' Painel abre em janela por cima da tela do Deck', panel.overlay && panel.under && panel.hash === '#/review/decks/9001/panel', panel);
    check(lang + ' Painel: 3 colunas (filtros, lista, editor)', panel.cols === 3, panel.cols);
    check(lang + ' Painel: lateral com os Decks, começando no Deck aberto', panel.side.includes('Todos os Decks') && panel.side.includes('Meus Decks') && panel.side.includes('Trilha de Estudo') && panel.active === '9001', panel);
    check(lang + ' Painel: unidades da Trilha só aparecem com a Trilha selecionada', !panel.side.some(t => t === s.unitTitle), panel.side);
    check(lang + ' Painel: tags do escopo na lateral', panel.tags.join() === 'comida,irregular,verbo', panel.tags);
    check(lang + ' Painel: 4 Notes de Meus Decks', (await listRows(page)).length === 4);
    await page.fill('[data-panel-search]', 'pão');
    check(lang + ' busca pelo verso (pão -> 1)', (await listRows(page)).length === 1);
    await page.fill('[data-panel-search]', '');
    await page.click('#deck-panel-modal [data-tagmenu-trigger]');
    const tm0 = await page.evaluate(() => ({ open: !!document.querySelector('[data-tagmenu-pop]'), exp: document.querySelector('[data-tagmenu-trigger]').getAttribute('aria-expanded'), search: !!document.querySelector('[data-tagmenu-search]'),
      counts: Object.fromEntries(Array.from(document.querySelectorAll('[data-tagmenu-tag]')).map(b => [b.dataset.tagmenuTag, b.querySelector('.deck-tagmenu-n').textContent])),
      fixed: getComputedStyle(document.querySelector('[data-tagmenu-pop]')).position }));
    check(lang + ' menu de tags abre (aria-expanded, fixo por cima, sem busca com menos de 10 tags)', tm0.open && tm0.exp === 'true' && tm0.fixed === 'fixed' && !tm0.search, tm0);
    check(lang + ' menu de tags mostra quantos cartões cada tag tem', tm0.counts.verbo === '2', tm0.counts);
    await page.click('#deck-panel-modal [data-tagmenu-tag="verbo"]');
    check(lang + ' filtro #verbo -> 2 (menu continua aberto)', (await listRows(page)).length === 2 && await page.evaluate(() => !!document.querySelector('[data-tagmenu-pop]') && document.querySelector('[data-tagmenu-tag="verbo"]').getAttribute('aria-selected') === 'true'));
    await page.click('#deck-panel-modal [data-tagmenu-tag="comida"]');
    check(lang + ' 2 tags = OU -> 3', (await listRows(page)).length === 3);
    await page.keyboard.press('ArrowDown');
    check(lang + ' setas andam entre as tags do menu', await page.evaluate(() => document.activeElement && document.activeElement.classList.contains('deck-tagmenu-row')));
    await page.keyboard.press('Escape');
    const tm1 = await page.evaluate(() => ({ closed: !document.querySelector('[data-tagmenu-pop]'), panel: !!document.getElementById('deck-panel-modal'), focus: document.activeElement && document.activeElement.hasAttribute('data-tagmenu-trigger'),
      count: document.querySelector('.deck-tagmenu-count')?.textContent, pills: Array.from(document.querySelectorAll('[data-tagmenu-rm]')).map(b => b.dataset.tagmenuRm).sort().join() }));
    check(lang + ' Esc fecha só o menu e devolve o foco; botão com 2 e pílulas das tags escolhidas', tm1.closed && tm1.panel && tm1.focus && tm1.count === '2' && tm1.pills === 'comida,verbo', tm1);
    await page.click('#deck-panel-modal [data-tagmenu-rm="comida"]');
    check(lang + ' × da pílula tira a tag (verbo -> 2)', (await listRows(page)).length === 2);
    await page.click('#deck-panel-modal [data-tagmenu-clear]');
    check(lang + ' Limpar tira todas as tags (4)', (await listRows(page)).length === 4 && await page.evaluate(() => !document.querySelector('[data-tagmenu-rm]') && !document.querySelector('.deck-tagmenu-count')));
    await page.click('#deck-panel-modal [data-panel-state="Aprendendo"]');
    check(lang + ' filtro de estado Aprendendo -> 0', (await listRows(page)).length === 0);
    // P-156: o número de cada tag segue os outros filtros (aqui o Estado), como a lista
    await page.click('#deck-panel-modal [data-tagmenu-trigger]');
    const tmE = await page.evaluate(() => Object.values(Object.fromEntries(Array.from(document.querySelectorAll('[data-tagmenu-tag]')).map(b => [b.dataset.tagmenuTag, b.querySelector('.deck-tagmenu-n').textContent]))));
    check(lang + ' número das tags segue o filtro de Estado (Aprendendo: todas 0)', tmE.length > 0 && tmE.every(n => n === '0'), tmE);
    await page.keyboard.press('Escape');
    await page.fill('[data-panel-search]', 'pão');
    await page.click('#deck-panel-modal [data-panel-state="all"]');
    await page.click('#deck-panel-modal [data-tagmenu-trigger]');
    const tmQ = await page.evaluate(() => Array.from(document.querySelectorAll('[data-tagmenu-tag]')).reduce((a, b) => a + Number(b.querySelector('.deck-tagmenu-n').textContent), 0));
    check(lang + ' número das tags segue a busca (pão: soma bate com 1 cartão)', tmQ >= 1 && tmQ <= 3, tmQ);
    await page.keyboard.press('Escape');
    await page.fill('[data-panel-search]', '');
    await page.click('#deck-panel-modal [data-panel-state="all"]');
    await page.click('#deck-panel-modal [data-panel-scope="9002"]');
    check(lang + ' clicar num Deck da lateral muda o escopo (Verbos -> 2)', (await listRows(page)).length === 2);
    await page.click('#deck-panel-modal [data-panel-scope="9001"]');

    // Editor: clicar num cartão abre o editor à direita; salvar grava
    await page.click('#deck-panel-modal [data-panel-open-note="self:501"]');
    await page.waitForSelector('#deck-panel-modal #edit-my-native-flashcard-save');
    if (lang === 'fr') await shot(page, 'deck-panel-fr');
    const ed = await page.evaluate(() => ({ active: document.querySelector('#deck-panel-modal .deck-panel-item.is-active').dataset.panelOpenNote,
      vals: Array.from(document.querySelectorAll('#deck-panel-modal [data-panel-editor] [data-field-content]')).map(i => i.value) }));
    check(lang + ' editor mostra o cartão escolhido', ed.active === 'self:501' && ed.vals.includes('aller') && ed.vals.includes('ir'), ed);
    const fields = await page.$$('#deck-panel-modal [data-panel-editor] [data-field-content]');
    await fields[1].fill('ir (verbo)');
    await page.click('#deck-panel-modal #edit-my-native-flashcard-save');
    // Cartão antigo convertido ao editar: pede para confirmar o reinício do progresso.
    await page.click('#flashcard-reset-confirm-yes');
    await page.waitForFunction(() => window.__updated.length === 1);
    await page.waitForFunction(() => document.querySelector('#deck-panel-modal [data-panel-open-note="self:501"] .deck-panel-back') && document.querySelector('#deck-panel-modal [data-panel-open-note="self:501"] .deck-panel-back').textContent === 'ir (verbo)', null, { timeout: 8000 });
    const saved = await page.evaluate(() => ({ u: window.__updated[0], open: !!document.getElementById('deck-panel-modal'), still: !!document.querySelector('#deck-panel-modal #edit-my-native-flashcard-save') }));
    check(lang + ' salvar no Painel grava a Note, atualiza a lista e mantém a janela', saved.u.id === 501 && saved.open && saved.still, saved);

    // Cartões da professora saíram da Revisão (2026-10-14): o Painel não lista o Deck dela.
    check(lang + ' Painel sem o Deck Cartões da professora', await page.evaluate(() => !document.querySelector('#deck-panel-modal [data-panel-scope="9100"]')));

    // Gerenciar tags abre no lado direito
    await page.click('#deck-panel-modal [data-panel-manage-tags]');
    check(lang + ' Gerenciar tags abre no Painel', await page.evaluate(() => !!document.querySelector('#deck-panel-modal [data-panel-tag-manager]')));

    // Mover vários
    await page.click('#deck-panel-modal [data-panel-scope="9001"]');
    await page.check('#deck-panel-modal [data-panel-select="self:501"]');
    await page.check('#deck-panel-modal [data-panel-select="self:503"]');
    await page.selectOption('#deck-panel-modal [data-panel-move-target]', '9004');
    await page.evaluate(() => { window.__writes = []; });
    await page.click('#deck-panel-modal [data-panel-move]');
    await page.waitForFunction(() => window.__writes.length >= 2);
    const moved = await page.evaluate(() => ({ writes: window.__writes, state: STATE.cards.filter(c => c.origin === 'self' && [501, 503].includes(c.rowId)).map(c => c.deckId) }));
    check(lang + ' mover: 1 UPDATE de deck_id por Note', moved.writes.length === 2 && moved.writes.every(w => w.table === 'own_flashcards' && Object.keys(w.patch).join() === 'deck_id' && w.patch.deck_id === 9004), moved.writes);
    check(lang + ' mover: STATE.cards atualizado', moved.state.every(d => d === 9004), moved.state);
    // Excluir vários
    await page.check('#deck-panel-modal [data-panel-select="self:504"]');
    await page.evaluate(() => { window.__writes = []; });
    await page.click('#deck-panel-modal [data-panel-delete]');
    await page.waitForFunction(() => window.__writes.some(w => w.op === 'delete'));
    check(lang + ' excluir vários: apaga e tira da fila', await page.evaluate(() => !STATE.cards.some(c => c.origin === 'self' && c.rowId === 504)));

    // Fechar volta à tela do Deck
    await page.click('#deck-panel-modal [data-panel-close]');
    const closed = await page.evaluate(() => ({ modal: !!document.getElementById('deck-panel-modal'), hash: location.hash, view: DECK_BROWSER.view }));
    check(lang + ' fechar o Painel volta à tela do Deck', !closed.modal && closed.hash === '#/review/decks/9001' && closed.view === 'detail', closed);
    // Esc também fecha
    await page.click('#review-deck-wrap [data-topbar-panel]');
    await page.waitForSelector('#deck-panel-modal');
    await page.keyboard.press('Escape');
    check(lang + ' Esc fecha o Painel', await page.evaluate(() => !document.getElementById('deck-panel-modal')));

    // Painel da tela inicial: todos os Decks; tags finas da Trilha não viram botão
    await page.evaluate(() => backToDeckTable());
    await page.click('#review-deck-topbar-home [data-topbar-panel]');
    await page.waitForSelector('#deck-panel-modal [data-panel-open-note]');
    await page.click('#deck-panel-modal [data-tagmenu-trigger]');
    const root = await page.evaluate(() => ({ scope: DECK_BROWSER.panel.scopeId, hash: location.hash, chips: Array.from(document.querySelectorAll('#deck-panel-modal [data-tagmenu-tag]')).map(b => b.dataset.tagmenuTag) }));
    await page.keyboard.press('Escape');
    check(lang + ' Painel da tela inicial: todos os Decks', root.scope === 'lang' && root.hash === '#/review/decks/lang/panel', root);
    check(lang + ' sem botões unidade-*/licao-*', !root.chips.some(t => /^(unidade|licao)-/.test(t)), root.chips.slice(0, 30));
    await page.fill('[data-panel-search]', 'licao-1');
    check(lang + ' busca por licao-1 encontra a Trilha', (await listRows(page)).length > 0);
    await page.click('#deck-panel-modal [data-panel-open-note^="study:"]');
    check(lang + ' cartão da Trilha: só leitura', await page.evaluate(() => document.querySelector('#deck-panel-modal [data-panel-editor]').textContent.includes('vêm das lições')));
    await page.click('#deck-panel-modal [data-panel-close]');
    check(lang + ' fechar o Painel da tela inicial volta à tabela', await page.evaluate(() => DECK_BROWSER.view === 'home' && location.hash === '#/review'));

    // ---- 4b) Menu ⋯ pelo teclado (2026-11-29, .claude/rules/menus-suspensos.md) ----
    await page.focus('#review-deck-topbar-home .deck-more-menu summary'); await page.keyboard.press('ArrowDown');
    const kb1 = await page.evaluate(() => ({ open: document.querySelector('#review-deck-topbar-home .deck-more-menu').open, foco: document.activeElement.hasAttribute('data-deck-import') }));
    await page.keyboard.press('ArrowDown');
    const kb2 = await page.evaluate(() => document.activeElement.hasAttribute('data-deck-export'));
    await page.keyboard.press('Escape');
    await page.waitForTimeout(260); // o ⋯ fecha animado, voltando ao botão (150 ms; 2026-12-17)
    const kb3 = await page.evaluate(() => ({ open: document.querySelector('#review-deck-topbar-home .deck-more-menu').open, foco: document.activeElement.classList.contains('deck-topbar-more') }));
    check(lang + ' menu ⋯: seta abre e vai a Importar, seta anda a Exportar, Esc fecha e devolve o foco', kb1.open && kb1.foco && kb2 && !kb3.open && kb3.foco, [kb1, kb2, kb3]);

    // ---- 5) Exportar e Importar ----
    await page.click('#review-deck-topbar-home .deck-more-menu summary');
    await page.click('#review-deck-topbar-home [data-deck-export]');
    await page.waitForFunction(() => { const m = document.getElementById('my-flashcards-export-modal'); return m && getComputedStyle(m).display !== 'none'; });
    check(lang + ' Exportar abre a janela de exportação', true);
    await page.evaluate(() => { document.getElementById('my-flashcards-export-modal').style.display = 'none'; });
    const payload = JSON.stringify({ languageAppKey: await page.evaluate(() => APP_KEY), cards: [{ front: 'chat', backTrans: 'gato', frontIsTargetLanguage: true }] });
    await page.evaluate(() => { window.__created = []; resolveOwnCreationDeck = async () => ({ ok: true, deckId: 9001, decks: STATE.decks }); });
    await page.setInputFiles('#review-deck-topbar-home [data-deck-import-file]', { name: 'cartoes.json', mimeType: 'application/json', buffer: Buffer.from(payload) });
    await page.waitForFunction(() => window.__created.length === 1, null, { timeout: 8000 });
    check(lang + ' Importar arquivo (.json) cria o cartão', await page.evaluate(() => window.__created[0].deck_id === 9001 && STATE.cards.some(c => c.origin === 'self' && c.rowId === window.__created[0].id)));

    // ---- 6) Endereços ----
    await page.evaluate(() => renderRoute(hashToRoute('#/review/decks/9002/panel')));
    await page.waitForFunction(() => DECK_BROWSER.panelOpen && document.querySelector('#deck-panel-modal [data-panel-open-note]'), null, { timeout: 8000 });
    check(lang + ' #/review/decks/9002/panel abre o Deck com o Painel por cima', await page.evaluate(() => DECK_BROWSER.view === 'detail' && DECK_BROWSER.nodeId === 9002 && DECK_BROWSER.panel.scopeId === 9002));
    await page.evaluate(() => renderRoute(hashToRoute('#/review/decks/99999')));
    await page.waitForTimeout(300);
    check(lang + ' Deck inexistente volta para a tabela (e fecha o Painel)', await page.evaluate(() => DECK_BROWSER.view === 'home' && !document.getElementById('deck-panel-modal')));

    // ---- 7) Excluir Deck pessoal ----
    // Estado: Verbos(9002) tem 502 (em Irregulares); 501/503 foram para Comida.
    await page.evaluate(() => openDeckDetail(9002));
    await page.click('[data-deck-delete]');
    const dlg = await page.evaluate(() => {
      const w = document.getElementById('review-deck-wrap');
      return { text: w.querySelector('.deck-delete-dialog').textContent, opts: Array.from(w.querySelectorAll('#deck-delete-target option')).map(o => o.value) };
    });
    check(lang + ' diálogo: mensagem da seção 5.4', dlg.text.includes('Apagar este deck irá apagar todos os cartões dentro dele') && dlg.text.includes('Mover para outro deck') && dlg.text.includes('Apagar permanentemente'), dlg.text);
    check(lang + ' diálogo: subárvore fora dos destinos', !dlg.opts.includes('9002') && !dlg.opts.includes('9003') && dlg.opts.includes('9001') && dlg.opts.includes('9004'), dlg.opts);
    await page.selectOption('#deck-delete-target', '9001');
    await page.evaluate(() => { window.__writes = []; });
    await page.click('[data-deck-delete-move]');
    await page.waitForFunction(() => document.getElementById('review-mode-select-wrap').style.display === 'block');
    const mv = await page.evaluate(() => ({ w: window.__writes, decks: STATE.decks.map(d => d.id), card502: STATE.cards.filter(c => c.origin === 'self' && c.rowId === 502).map(c => c.deckId) }));
    check(lang + ' mover: UPDATE de deck_id na subárvore, depois DELETE do Deck', mv.w[0].op === 'update' && mv.w[0].patch.deck_id === 9001 && mv.w[0].ids.join() === '502' && mv.w[1].table === 'decks' && mv.w[1].op === 'delete' && mv.w[1].ids.join() === '9002', mv.w);
    check(lang + ' mover: Deck e subdeck saem; cartão vai para Meus Decks', !mv.decks.includes(9002) && !mv.decks.includes(9003) && mv.card502.every(d => d === 9001), mv);
    await page.evaluate(() => openDeckDetail(9004));
    await page.click('[data-deck-delete]');
    await page.evaluate(() => { window.__writes = []; });
    await page.click('[data-deck-delete-perm]');
    await page.waitForFunction(() => document.getElementById('review-mode-select-wrap').style.display === 'block');
    const pd = await page.evaluate(() => ({ w: window.__writes, left: STATE.cards.filter(c => c.origin === 'self').map(c => c.rowId) }));
    check(lang + ' excluir permanentemente: DELETE das Notes + DELETE do Deck', pd.w[0].table === 'own_flashcards' && pd.w[0].op === 'delete' && pd.w[0].ids.sort().join() === '501,503' && pd.w[1].table === 'decks', pd.w);
    check(lang + ' excluir permanentemente: cartões saem do estado', !pd.left.includes(501) && !pd.left.includes(503), pd.left);
    const guard = await page.evaluate(async () => {
      const r1 = await deletePersonalDeckTree({ deck: STATE.decks.find(d => d.id === 9001), decks: STATE.decks, mode: 'delete' });
      STATE.decks.push({ id: 9300, kind: 'personal', name: 'X', owner_id: 'u-db', language_app_key: APP_KEY, parent_deck_id: 9001 });
      STATE.decks.push({ id: 9301, kind: 'personal', name: 'Y', owner_id: 'u-db', language_app_key: APP_KEY, parent_deck_id: 9300 });
      const r2 = await deletePersonalDeckTree({ deck: STATE.decks.find(d => d.id === 9300), decks: STATE.decks, mode: 'move', destination: STATE.decks.find(d => d.id === 9301) });
      return { r1: r1.ok, r2: r2.ok };
    });
    check(lang + ' guarda: Meus Decks não é excluível; destino dentro da subárvore recusado', guard.r1 === false && guard.r2 === false, guard);

    // XSS: aspas no nome do Deck e na frente do cartão não viram atributo
    const xss = await page.evaluate(async () => {
      STATE.decks.push({ id: 9400, kind: 'personal', name: 'x" onmouseover="window.__xss=1" y="', owner_id: 'u-db', language_app_key: APP_KEY, parent_deck_id: 9001 });
      STATE.decks.push({ id: 9401, kind: 'personal', name: 'filho', owner_id: 'u-db', language_app_key: APP_KEY, parent_deck_id: 9400 });
      buildCardFromSelfFlashcard({ id: 777, owner_id: 'u-db', language_app_key: APP_KEY, status: 'active', revision: 0, front: 'a" onfocus="window.__xss=2" b="', back_trans: 'z', front_is_target_language: true, tags: [], deck_id: 9400 }).forEach(c => STATE.cards.push(c));
      document.getElementById('review-decks-table').innerHTML = deckBrowserTableHTML();
      const t = document.querySelector('[data-deck-toggle="9400"]');
      openDeckPanel(9400);
      const cb = document.querySelector('[data-panel-select="self:777"]');
      const res = { tAttrs: t ? t.getAttributeNames() : [], cbAttrs: cb ? cb.getAttributeNames() : [] };
      closeDeckPanel({ silent: true });
      return res;
    });
    check(lang + ' XSS: aspas não criam atributo', !xss.tAttrs.includes('onmouseover') && !xss.cbAttrs.includes('onfocus') && xss.tAttrs.length > 0 && xss.cbAttrs.length > 0, xss);
    const mism = await page.evaluate(async () => {
      window.__writes = [];
      const r = await deletePersonalDeckTree({ deck: STATE.decks.find(d => d.id === 9400), decks: STATE.decks, mode: 'delete', expectedNotes: 1 });
      return { ok: r.ok, writes: window.__writes.length };
    });
    check(lang + ' excluir: banco diverge da tela -> nada é alterado', mism.ok === false && mism.writes === 0, mism);

    // Campos novos: idioma padrão
    const defaults = await page.evaluate(() => {
      const st = createNativeNoteEditorState({ cardGenerationMode: 'normal', languageAppKey: APP_KEY });
      const a = addFieldToEditorState(st, {}), b = addFieldToEditorState(st, {}), p = addFieldToEditorState(st, { role: 'prompt' }), d = addFieldToEditorState(st, { role: 'distractor' });
      const none = addFieldToEditorState(createNativeNoteEditorState({ cardGenerationMode: 'normal' }), {});
      return [a.lang, b.lang, p.lang, d.lang, none.lang, STUDY_LANG_FOR_APP_KEY[APP_KEY]];
    });
    check(lang + ' idioma padrão: 1º estudado, 2º pt-BR, pergunta estudado, opção pt-BR, sem site = vazio', defaults[0] === defaults[5] && defaults[1] === 'pt-BR' && defaults[2] === defaults[5] && defaults[3] === 'pt-BR' && defaults[4] == null, defaults);

    // ---- Sem contador no topo; "Configurar" na barra; filtro de sessão avisado ----
    await page.evaluate(() => { closeDeckPanel && closeDeckPanel(); switchTab('review'); });
    const w1 = await page.evaluate(() => {
      const w = document.getElementById('review-today-widget');
      const table = document.getElementById('review-decks-table');
      return { nums: w.querySelectorAll('.review-today-count').length, text: w.textContent,
        beforeTable: !!(table.compareDocumentPosition(w) & Node.DOCUMENT_POSITION_PRECEDING),
        btn: (document.getElementById('review-study-all-btn') || {}).textContent || '', short: !!document.getElementById('review-short-btn'),
        oldBtn: !!document.getElementById('review-header-settings-btn'), oldLabel: /Configurar sessão|Revisões pendentes|Para estudar agora/.test(document.getElementById('review-mode-select-wrap').textContent) };
    });
    check(lang + ' total de hoje no topo (Novo/Aprendendo/Revisar), acima da tabela, com Estudar tudo (N) e 5 minutos', w1.nums === 3 && w1.beforeTable && /^Estudar tudo \(\d+\)$/.test(w1.btn.trim()) && w1.short && !w1.oldBtn && !w1.oldLabel && !/Filtro da sessão/.test(w1.text), w1);
    const head = await page.evaluate(() => {
      const wrap = document.getElementById('review-mode-select-wrap');
      const h2 = wrap.querySelector('.path-header h2'), bar = document.getElementById('review-deck-topbar-home');
      return { below: !!(h2.compareDocumentPosition(bar) & Node.DOCUMENT_POSITION_FOLLOWING), sub: /O que você deve fazer agora/.test(wrap.textContent) };
    });
    check(lang + ' barra abaixo do título, sem subtítulo', head.below && !head.sub, head);
    await page.click('#review-deck-topbar-home [data-topbar-settings]');
    const cfg = await page.evaluate(() => {
      const m = document.getElementById('review-settings-modal'); const p = document.getElementById('review-settings-panel');
      return { modal: !!m, inside: !!(m && m.contains(p)), visible: !p.hasAttribute('hidden') };
    });
    check(lang + ' "Configurar" abre os ajustes numa janela', cfg.modal && cfg.inside && cfg.visible, cfg);
    await page.click('#review-settings-modal [data-review-settings-close]');
    const cfgClosed = await page.evaluate(() => ({ modal: !!document.getElementById('review-settings-modal'), back: !!document.getElementById('review-mode-select-wrap').contains(document.getElementById('review-settings-panel')) }));
    check(lang + ' fechar a janela devolve o painel ao lugar', !cfgClosed.modal && cfgClosed.back, cfgClosed);
    // Dentro de um Deck: abre por cima, sem voltar à tela inicial.
    const someDeck = await page.evaluate(() => { const d = (STATE.decks||[]).find(x => x.kind === 'personal_root'); return d ? d.id : null; });
    if (someDeck != null){
      await page.evaluate((id) => openDeckDetail(id), someDeck);
      await page.click('#review-deck-wrap [data-topbar-settings]');
      const inDeck = await page.evaluate(() => ({ modal: !!document.getElementById('review-settings-modal'), deckShown: document.getElementById('review-deck-wrap').style.display !== 'none', title: /Revisão/.test(document.querySelector('#review-deck-wrap .path-header').textContent) }));
      check(lang + ' "Configurar" dentro de um Deck abre janela sem sair do Deck', inDeck.modal && inDeck.deckShown && inDeck.title, inDeck);
      await page.keyboard.press('Escape');
      const esc = await page.evaluate(() => !!document.getElementById('review-settings-modal'));
      check(lang + ' Esc fecha a janela de ajustes', !esc, esc);
      await page.evaluate(() => backToDeckTable());
    }
    await page.evaluate(() => { updateStudySetting({ reviewOriginFilter: 'self' }); renderReviewModeSelect(); });
    const w2 = await page.evaluate(() => document.getElementById('review-today-widget').textContent);
    check(lang + ' filtro da sessão é avisado', /Filtro da sessão: Meus cartões/.test(w2), w2);
    await page.click('#review-today-filter-clear');
    const w3 = await page.evaluate(() => ({ origin: STATE.studySettings.reviewOriginFilter, text: document.getElementById('review-today-widget').textContent }));
    check(lang + ' "Limpar filtro" volta para todos', w3.origin === 'all' && !/Filtro da sessão/.test(w3.text), w3);

    // ---- Painel: lições não estudadas nunca aparecem; lista sem corte em 200 ----
    await page.evaluate(() => openDeckPanel('lang'));
    await page.waitForSelector('#deck-panel-modal [data-panel-open-note]');
    const pn = await page.evaluate(() => {
      const lockedKeys = new Set(deckBrowserNotes(STATE.cards).filter(n => n.locked).map(n => n.key));
      const rowEls = Array.from(document.querySelectorAll('#deck-panel-modal [data-panel-open-note]'));
      return { lockedTotal: lockedKeys.size, rows: rowEls.length, shown: deckBrowserFilterNotes(deckBrowserPanelNotes()).length,
        listedLocked: rowEls.some(r => lockedKeys.has(r.dataset.panelOpenNote)),
        panelHasLocked: deckBrowserPanelNotes().some(n => n.locked),
        count: document.querySelector('#deck-panel-modal [data-panel-count]').textContent,
        side: document.querySelector('#deck-panel-modal [data-panel-side-body]').textContent };
    });
    check(lang + ' Painel: lições não estudadas nunca aparecem, nem em filtro', pn.lockedTotal > 0 && !pn.listedLocked && !pn.panelHasLocked && !/não liberados/.test(pn.side), pn);
    check(lang + ' Painel: lista inteira, sem "mostrando os primeiros"', pn.rows === pn.shown && !/primeiros/.test(pn.count), pn);
    await page.evaluate(() => closeDeckPanel());

    // ---- Conquista: guardada durante a revisão, mostrada no fim ----
    const badge = await page.evaluate(async () => {
      document.querySelectorAll('.badge-unlock-toast').forEach(e => e.remove());
      badgeCelebrationShowing = false; badgeCelebrationQueue.length = 0;
      holdBadgeCelebrations();
      badgeCelebrationQueue.push({ icon: '🏅', name: 'Teste', desc: 'desc' });
      processBadgeCelebrationQueue();
      const during = document.querySelectorAll('.badge-unlock-toast').length;
      releaseBadgeCelebrations();
      const after = document.querySelectorAll('.badge-unlock-toast').length;
      const layer = getComputedStyle(document.getElementById('badge-unlock-layer'));
      document.querySelectorAll('.badge-unlock-toast').forEach(e => e.remove());
      badgeCelebrationShowing = false;
      return { during, after, top: layer.top, bottom: layer.bottom };
    });
    check(lang + ' conquista guardada durante a sessão e mostrada ao terminar', badge.during === 0 && badge.after === 1, badge);
    check(lang + ' conquista aparece embaixo (não no topo)', badge.bottom !== 'auto' && parseFloat(badge.bottom) > 0, badge);
    check(lang + ' sem erros de página', errors.length === 0, errors);
    // F5 com o Painel aberto (da tela inicial: depois do F5 a sessão de teste
    // volta a ser convidada, sem os Decks pessoais montados no setup)
    await page.evaluate(() => { openDeckPanel('lang'); });
    await page.reload();
    await page.waitForFunction(() => typeof STATE !== 'undefined' && STATE.cards && STATE.cards.length > 0, null, { timeout: 15000 });
    await page.waitForFunction(() => typeof DECK_BROWSER !== 'undefined' && DECK_BROWSER.panelOpen, null, { timeout: 8000 }).catch(() => {});
    const reloaded = await page.evaluate(() => ({ open: DECK_BROWSER.panelOpen, node: DECK_BROWSER.panel && DECK_BROWSER.panel.nodeId, hash: location.hash, tab: document.getElementById('app').dataset.activeTab, modal: !!document.getElementById('deck-panel-modal') }));
    check(lang + ' F5 com o Painel: reabre o Painel', reloaded.open && reloaded.node === 'lang' && reloaded.hash === '#/review/decks/lang/panel' && reloaded.tab === 'review' && reloaded.modal, reloaded);
    await ctx.close();
  }

  // /pt (só Revisão e cartões da professora, sem trilha): o ⋯ dos Decks é o mesmo de shared/deck-browser.js; aqui só a trava
  // do teclado (2026-12-28), porque o resto deste teste depende das unidades da trilha. Com conta (o ⋯ só aparece logado).
  {
    const lang = 'pt';
    console.log('== ' + lang + ' (só o ⋯ pelo teclado)');
    const { page, errors, ctx } = await bootPage(browser, lang, port, 'light', null, true);
    await page.evaluate(() => {
      CURRENT_USER = { id: 'u-db' };
      STATE.decks = [
        { id: 9000, kind: 'root', name: 'Português', owner_id: 'u-db', language_app_key: APP_KEY, parent_deck_id: null },
        { id: 9001, kind: 'personal_root', name: 'My Decks', owner_id: 'u-db', language_app_key: APP_KEY, parent_deck_id: 9000 },
      ];
    });
    await stubOwn(page);
    await page.evaluate(() => switchTab('review'));
    await page.waitForSelector('#review-deck-topbar-home .deck-more-menu summary', { timeout: 8000 });
    await page.focus('#review-deck-topbar-home .deck-more-menu summary'); await page.keyboard.press('ArrowDown');
    const kb1 = await page.evaluate(() => ({ open: document.querySelector('#review-deck-topbar-home .deck-more-menu').open, foco: document.activeElement.hasAttribute('data-deck-import') }));
    await page.keyboard.press('ArrowDown');
    const kb2 = await page.evaluate(() => document.activeElement.hasAttribute('data-deck-export'));
    await page.keyboard.press('Escape');
    await page.waitForTimeout(260); // o ⋯ fecha animado, voltando ao botão (150 ms; 2026-12-17)
    const kb3 = await page.evaluate(() => ({ open: document.querySelector('#review-deck-topbar-home .deck-more-menu').open, foco: document.activeElement.classList.contains('deck-topbar-more') }));
    check(lang + ' menu ⋯: seta abre e vai a Importar, seta anda a Exportar, Esc fecha e devolve o foco', kb1.open && kb1.foco && kb2 && !kb3.open && kb3.foco, [kb1, kb2, kb3]);
    check(lang + ' sem erro de página no ⋯', errors.length === 0, errors);
    await ctx.close();
  }
  {
    const lang = 'pt';
    const { page, errors, ctx } = await bootPage(browser, lang, port, 'light', { width: 390, height: 844 }, true);
    await page.evaluate(() => {
      CURRENT_USER = { id: 'u-db' };
      STATE.decks = [
        { id: 9000, kind: 'root', name: 'Português', owner_id: 'u-db', language_app_key: APP_KEY, parent_deck_id: null },
        { id: 9001, kind: 'personal_root', name: 'My Decks', owner_id: 'u-db', language_app_key: APP_KEY, parent_deck_id: 9000 },
      ];
    });
    await stubOwn(page);
    await page.evaluate(() => switchTab('review'));
    await page.waitForSelector('#review-deck-topbar-home .deck-more-menu summary', { timeout: 8000 });
    for (const folga of [12, 90]) await confereMaisDecksCelular(page, lang, folga);
    check(lang + ' celular: sem erro de página no ⋯', errors.length === 0, errors);
    await ctx.close();
  }

  // Tema escuro
  for (const lang of ['fr', 'zh']){
    const { page, ctx } = await bootPage(browser, lang, port, 'dark');
    await setup(page); await stubOwn(page);
    await page.evaluate(() => switchTab('review'));
    await page.waitForSelector('#review-decks-table table.deck-table');
    const css = await page.evaluate(() => {
      const t = document.querySelector('.deck-table'); const td = document.querySelector('.deck-table-num');
      return { bg: getComputedStyle(t).backgroundColor, fg: getComputedStyle(td).color };
    });
    check(lang + ' escuro: tabela com fundo e texto diferentes', css.bg !== 'rgba(0, 0, 0, 0)' && css.bg !== css.fg, css);
    await shot(page, `deck-home-${lang}-dark`);
    await page.evaluate(() => openDeckDetail(9002));
    await shot(page, `deck-detail-${lang}-dark`);
    await page.evaluate(() => openReviewSettingsModal());
    await shot(page, `deck-settings-${lang}-dark`);
    await page.evaluate(() => closeReviewSettingsModal());
    await page.evaluate(() => openDeckPanel(9001));
    await page.waitForSelector('#deck-panel-modal [data-panel-open-note]');
    await page.click('#deck-panel-modal [data-panel-open-note="self:502"]');
    await page.waitForSelector('#deck-panel-modal #edit-my-native-flashcard-save');
    await shot(page, `deck-panel-${lang}-dark`);
    await ctx.close();
  }

  // Celular (390px)
  for (const lang of ['fr', 'zh']){
    const { page, ctx } = await bootPage(browser, lang, port, 'light', { width: 390, height: 844 });
    await setup(page); await stubOwn(page);
    await page.evaluate(() => switchTab('review'));
    await page.waitForSelector('#review-decks-table table.deck-table');
    for (const folga of [12, 90]) await confereMaisDecksCelular(page, lang, folga);
    const ov = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, win: window.innerWidth }));
    check(lang + ' celular: tela inicial sem rolagem horizontal', ov.doc <= ov.win + 1, ov);
    await shot(page, `deck-home-${lang}-mobile`);
    const mr = await page.evaluate(() => { const row = document.getElementById('review-mode-cards-praticar'); row.scrollIntoView(); const cs = Array.from(row.querySelectorAll('.review-mode-card')).map(c => c.getBoundingClientRect()); return { n: cs.length, sameRow: new Set(cs.map(r => Math.round(r.top))).size === 1, fits: cs.every(r => r.right <= window.innerWidth) }; });
    check(lang + ' celular: os 3 modos cabem numa fileira', mr.n === 3 && mr.sameRow && mr.fits, mr);
    await shot(page, `review-modes-${lang}-mobile`);
    await page.evaluate(() => openDeckDetail(9002));
    const ov2 = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, win: window.innerWidth }));
    check(lang + ' celular: tela do Deck sem rolagem horizontal', ov2.doc <= ov2.win + 1, ov2);
    await shot(page, `deck-detail-${lang}-mobile`);
    await page.evaluate(() => openDeckPanel(9001));
    await page.waitForSelector('#deck-panel-modal [data-panel-open-note]');
    // offsetWidth = largura de verdade; o getBoundingClientRect pega a animação de entrada (a janela cresce de 96% a 100%, histórico 38) (2026-11-27)
    const m1 = await page.evaluate(() => { const r = { width: document.querySelector('#deck-panel-modal .app-modal').offsetWidth }; return { w: r.width, side: document.querySelector('#deck-panel-modal [data-panel-side]').open, editor: getComputedStyle(document.querySelector('#deck-panel-modal [data-panel-editor]')).display }; });
    check(lang + ' celular: Painel em tela cheia, filtros fechados, editor escondido', m1.w >= 389 && m1.side === false && m1.editor === 'none', m1);
    await shot(page, `deck-panel-${lang}-mobile-list`);
    await page.click('#deck-panel-modal [data-panel-open-note="self:501"]');
    await page.waitForSelector('#deck-panel-modal #edit-my-native-flashcard-save');
    const m2 = await page.evaluate(() => ({ list: getComputedStyle(document.querySelector('#deck-panel-modal .deck-panel-listpane')).display, back: getComputedStyle(document.querySelector('#deck-panel-modal [data-panel-back]')).display, doc: document.documentElement.scrollWidth, win: window.innerWidth,
      modalOverflow: document.querySelector('#deck-panel-modal .deck-panel-editor').scrollWidth - document.querySelector('#deck-panel-modal .deck-panel-editor').clientWidth }));
    check(lang + ' celular: ao escolher um cartão, editor no lugar da lista, com "← Lista"', m2.list === 'none' && m2.back !== 'none' && m2.modalOverflow <= 1, m2);
    await shot(page, `deck-panel-${lang}-mobile-editor`);
    await page.click('#deck-panel-modal [data-panel-back]');
    check(lang + ' celular: "← Lista" volta para a lista', await page.evaluate(() => getComputedStyle(document.querySelector('#deck-panel-modal .deck-panel-listpane')).display !== 'none'));
    // Conquista no celular: logo acima da barra de abas, sem cobrir o título.
    const mb = await page.evaluate(() => {
      const layer = document.getElementById('badge-unlock-layer');
      const el = document.createElement('div'); el.className = 'badge-unlock-toast'; el.textContent = 'x'; layer.appendChild(el);
      const r = el.getBoundingClientRect(); const nav = document.querySelector('.bottom-nav').getBoundingClientRect();
      el.remove(); return { bottom: r.bottom, navTop: nav.top, top: r.top, h: window.innerHeight };
    });
    check(lang + ' celular: conquista logo acima da barra de abas', mb.bottom <= mb.navTop + 1 && mb.top > mb.h / 2, mb);
    const tb = await page.evaluate(() => { closeDeckPanel({ silent: true }); backToDeckTable && backToDeckTable(); const b = document.querySelector('#review-deck-topbar-home .deck-topbar'); if (!b) return null; const tops = Array.from(b.querySelectorAll(':scope > button, :scope > details > summary')).map(x => Math.round(x.getBoundingClientRect().top)); return { right: b.getBoundingClientRect().right, w: window.innerWidth, oneLine: new Set(tops).size === 1 }; });
    check(lang + ' celular: barra do topo (com ⋯) cabe numa linha só', tb && tb.right <= tb.w + 1 && tb.oneLine, tb);
    await page.click('#review-deck-topbar-home .deck-more-menu summary');
    await page.waitForTimeout(500);
    const mm = await page.evaluate(() => { const l = document.querySelector('#review-deck-topbar-home .deck-more-menu-list').getBoundingClientRect(); return { left: l.left, right: l.right, w: window.innerWidth }; });
    check(lang + ' celular: menu ⋯ abre dentro da tela', mm.left >= 0 && mm.right <= mm.w + 1, mm);
    await shot(page, `deck-menu-${lang}-mobile`);
    await page.keyboard.press('Escape');
    await ctx.close();
  }

  await browser.close(); server.close();
  console.log(`\n${passed} passaram, ${failed} falharam`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
