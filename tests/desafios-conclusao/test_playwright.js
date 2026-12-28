// Desafios do Módulo (Premium) -- Playwright (Chromium real), só fr (o zh não
// tem Desafios). Supabase do CDN trocado por um stub em memória; a tabela
// `challenges` devolve o lote real (fr/scripts/challenges_import/lote-a1-m1.json)
// + 3 desafios "antigos" sem moduleId. Free = convidado; Premium = PROFILE_CACHE.
// Rodar: node tests/desafios-modulo/test_playwright.js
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

const lote = JSON.parse(fs.readFileSync(path.join(ROOT, 'fr/scripts/challenges_import/lote-a1-m1.json'), 'utf8'));
const expr80 = JSON.parse(fs.readFileSync(path.join(ROOT, 'fr/scripts/challenges_import/lote-expressoes-80.json'), 'utf8'));
const toRow = (it, status = 'published') => { const { id, type, level, ...data } = it; return { id, type, level, status, data: { ...data, status } }; };
const legacy = [
  toRow({ ...expr80[0], id: 'expr-old-001', level: 'A1' }),
  toRow({ id: 'lt-old-001', type: 'listen_translate', level: 'A1', sentenceFr: 'Je mange une pomme.', audioFile: 'x.mp3', hintText: 'Je ______ une pomme.', referenceTranslations: ['Eu como uma maçã.'], explanation: '' }),
  toRow({ id: 'accent-old-001', type: 'accent', level: 'A1', targetText: 'école', audioFile: 'y.mp3', explanation: '' }),
];
const ROWS = [...legacy, ...lote.map(i => toRow(i))];

const STUB = `
(function(){
  const ROWS = ${JSON.stringify(ROWS)};
  function builder(table){
    const b = new Proxy({}, { get(_, prop){
      if (prop === 'then') return (ok) => Promise.resolve({ data: table === 'challenges' ? ROWS : [], error: null }).then(ok);
      if (prop === 'single' || prop === 'maybeSingle') return () => Promise.resolve({ data: null, error: null });
      return () => b;
    }});
    return b;
  }
  const client = {
    auth: { getSession: async () => ({ data: { session: null } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe(){} } } }), signOut: async () => ({}) },
    from: builder, rpc: async () => ({ data: null, error: null }),
    channel: () => ({ on(){ return this; }, subscribe(){ return this; } }),
    storage: { from: () => ({ upload: async () => ({}), getPublicUrl: () => ({ data: { publicUrl: '' } }), remove: async () => ({}) }) },
    functions: { invoke: async () => ({ data: null, error: null }) },
  };
  window.supabase = { createClient: () => client };
})();`;

let passed = 0, failed = 0;
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x) : ''); } };

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1200, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase|\/shared\/vendor\/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await page.addInitScript(() => { try { sessionStorage.setItem('guest_mode', '1'); } catch (e) {} });
  await page.goto(`http://127.0.0.1:${port}/fr/index.html`);
  await page.waitForFunction(() => typeof STATE !== 'undefined' && STATE.cards && STATE.cards.length > 0 && CURRENT_USER === false, null, { timeout: 15000 });
  // Desafios contam para a sequência desde 2026-12-26 (decisão da autora) e a janela do 🔥 abre ao sair do resultado; este teste não é sobre ela: começa com o dia já contado. Guarda: tests/janela-sequencia/.
  await page.evaluate(() => { STATE.lastStudyDay = todayStr(); STATE.pendingStreakCelebration = false; });
  const ev = (fn, a) => page.evaluate(fn, a);
  await ev(async () => { await loadChallengesFromDB(true); });

  const done = id => ev(i => !!STATE.completedChallenges[i], id);

  // ---- Acentuação ----
  await ev(() => { switchTab && switchTab('challenges'); openChallengePlayer('accent-old-001'); });
  await page.fill('#accent-answer-input', 'professeur');
  await page.click('#accent-verify-btn');
  check('acento: erro total mostra Tentar de novo', await page.isVisible('#challenge-retry-btn'));
  check('acento: erro total mostra Tentar mais tarde', await page.isVisible('#challenge-later-btn'));
  check('acento: erro total NÃO tem Concluir', !(await page.isVisible('#challenge-complete-btn')));
  check('acento: erro total não conclui', !(await done('accent-old-001')));
  await page.click('#challenge-retry-btn');
  check('acento: Tentar de novo reabre a pergunta', await page.isVisible('#accent-answer-input'));
  await page.fill('#accent-answer-input', 'ecole');
  await page.click('#accent-verify-btn');
  check('acento: erro leve tem Concluir', await page.isVisible('#challenge-complete-btn'));
  check('acento: erro leve sem Tentar de novo', !(await page.isVisible('#challenge-retry-btn')));
  check('acento: erro leve marcado como parcial', await page.isVisible('.accent-feedback.partial'));
  const xp0 = await ev(() => STATE.xp);
  await page.click('#challenge-complete-btn');
  check('acento: erro leve conclui', await done('accent-old-001'));
  check('acento: "quase" na primeira conclusão paga EXERCISE_XP_ALMOST (1)', (await ev(() => STATE.xp)) - xp0 === 1, (await ev(() => STATE.xp)) - xp0);
  // XP da Acentuação (decisão da autora, 2026-11-10): certo = 2, só na primeira conclusão; refazer concluído = 0.
  await ev(() => { STATE.completedChallenges['accent-old-001'] = false; openChallengePlayer('accent-old-001'); });
  await page.fill('#accent-answer-input', 'école');
  await page.click('#accent-verify-btn');
  const xp1 = await ev(() => STATE.xp);
  await page.click('#challenge-complete-btn');
  check('acento: certo na primeira conclusão paga EXERCISE_XP_PRODUCE (2)', (await ev(() => STATE.xp)) - xp1 === 2, (await ev(() => STATE.xp)) - xp1);
  await ev(() => openChallengePlayer('accent-old-001'));
  await page.fill('#accent-answer-input', 'école');
  await page.click('#accent-verify-btn');
  const xp2 = await ev(() => STATE.xp);
  await page.click('#challenge-complete-btn');
  check('acento: refazer desafio concluído não paga XP', (await ev(() => STATE.xp)) === xp2);

  // ---- Ouça e traduza ----
  await ev(() => openChallengePlayer('lt-old-001'));
  await page.fill('#lt-answer-input', 'Gosto de gatos azuis');
  await page.click('#lt-verify-btn');
  check('traduzir: erro total mostra os 2 botões', (await page.isVisible('#challenge-retry-btn')) && (await page.isVisible('#challenge-later-btn')));
  await page.click('#challenge-later-btn');
  check('traduzir: Tentar mais tarde sai sem concluir', !(await done('lt-old-001')));
  check('traduzir: volta para a lista', await page.isVisible('#challenges-list-wrap'));
  await ev(() => openChallengePlayer('lt-old-001'));
  await page.fill('#lt-answer-input', 'Eu como uma maçã');
  await page.click('#lt-verify-btn');
  check('traduzir: acerto tem Concluir', await page.isVisible('#challenge-complete-btn'));
  const xpLt0 = await ev(() => STATE.xp);
  await page.click('#challenge-complete-btn');
  check('traduzir: acerto conclui', await done('lt-old-001'));
  // XP do Ouça e traduza (decisão da autora, 2026-11-10): digitar certo = EXERCISE_XP_PRODUCE (2), só na primeira conclusão.
  check('traduzir: acerto na primeira conclusão paga EXERCISE_XP_PRODUCE (2)', (await ev(() => STATE.xp)) - xpLt0 === 2, (await ev(() => STATE.xp)) - xpLt0);
  await ev(() => openChallengePlayer('lt-old-001'));
  await page.fill('#lt-answer-input', 'Eu como uma maçã');
  await page.click('#lt-verify-btn');
  const xpLt1 = await ev(() => STATE.xp);
  await page.click('#challenge-complete-btn');
  check('traduzir: refazer desafio concluído não paga XP', (await ev(() => STATE.xp)) === xpLt1);

  // ---- Expressões (binário) ----
  // Expressões em passos (2026-10-26): palpite -> opções -> resposta -> exemplos -> "Sua vez" ("Não sei") -> tela final.
  const exprToFinal = async () => {
    for (let i = 0; i < 8; i++){
      if (await page.isVisible('#challenge-complete-btn') || await page.isVisible('#challenge-retry-btn')) return;
      if (await page.isVisible('#expr-turn-dontknow-btn')) await page.click('#expr-turn-dontknow-btn');
      else if (await page.isVisible('#expr-order-dontknow-btn')) await page.click('#expr-order-dontknow-btn');
      else await page.click('#expr-continue-btn');
      await page.waitForTimeout(60);
    }
  };
  await ev(() => openChallengePlayer('expr-old-001'));
  await page.click('#expr-see-options-btn');
  const wrong = await ev(() => { const c = CHALLENGES.find(x => x.id === 'expr-old-001'); return c.options.findIndex(o => o !== c.correctAnswer); });
  await page.click(`.exercise-option[data-orig-idx="${wrong}"]`);
  await exprToFinal();
  check('expressão: errar mostra Tentar de novo', await page.isVisible('#challenge-retry-btn'));
  check('expressão: errar não conclui', !(await done('expr-old-001')));
  await page.click('#challenge-retry-btn');
  check('expressão: Tentar de novo reabre a pergunta', await page.isVisible('#expr-see-options-btn'));
  await page.click('#expr-see-options-btn');
  const right = await ev(() => { const c = CHALLENGES.find(x => x.id === 'expr-old-001'); return c.options.findIndex(o => o === c.correctAnswer); });
  await page.click(`.exercise-option[data-orig-idx="${right}"]`);
  await exprToFinal();
  await page.click('#challenge-complete-btn');
  check('expressão: acertar conclui', await done('expr-old-001'));

  // ---- Telas de RESUMO somam o XP da sessão (decisão da autora, 2026-11-24) ----
  const resumo = await ev(() => {
    const c = CHALLENGES.find(x => x.type === 'accent');
    const content = () => document.getElementById('challenge-player-content');
    const stat = () => { const e = content().querySelector('.conclusao .lc-stat-value'); return e ? e.textContent.trim() : null; };
    const out = {};
    openChallengeReviewQueue(); // sem erros devidos: só zera o contexto
    challengeSessionXpStart = STATE.xp; addXP(2); addXP(4);
    renderChallengeQueueLevelDoneScreen(c); out.nivel = stat();
    challengeSessionXpStart = STATE.xp; renderChallengeReviewDoneScreen(); out.revisaoSem = stat();
    challengeSessionXpStart = STATE.xp; addXP(1); addXP(2); renderChallengeReviewDoneScreen(); out.revisao = stat();
    challengeLastXP = 2; const b = CHALLENGES.find(x => x.type === 'accent' && x.id !== c.id) || c;
    renderChallengeQueueContinueScreen(c, b); out.exercicio = stat();
    return out;
  });
  check('resumo "Nível concluído" soma o XP da sessão (2 + 4 = +6)', /\+6/.test(resumo.nivel || ''), resumo);
  check('resumo sem XP na sessão não mostra o cartão', resumo.revisaoSem === null, resumo);
  check('resumo "Revisão do dia concluída" soma o XP da sessão (1 + 2 = +3)', /\+3/.test(resumo.revisao || ''), resumo);
  check('"Exercício concluído" mostra o XP do exercício (+2)', /\+2/.test(resumo.exercicio || ''), resumo);

  // Revisão concluída soma o XP da sessão (STATE.reviewSessionXpStart é marcado quando a sessão começa)
  const rev = await ev(() => {
    switchTab('review');
    STATE.reviewQueue = [STATE.cards[0], STATE.cards[1]]; STATE.reviewIndex = 2; STATE.reviewSessionClassReview = false;
    STATE.reviewSessionXpStart = STATE.xp; addXP(3); addXP(4);
    renderReviewViewInner();
    const e = document.querySelector('#review-content .conclusao .lc-stat-value');
    const com = e ? e.textContent.trim() : null;
    STATE.reviewSessionXpStart = STATE.xp; renderReviewViewInner();
    const e2 = document.querySelector('#review-content .conclusao .lc-stat-value');
    return { com, sem: e2 ? e2.textContent.trim() : null };
  });
  check('Revisão concluída soma o XP da sessão (3 + 4 = +7) e sem XP não mostra o cartão', /\+7/.test(rev.com || '') && rev.sem === null, rev);

  check('sem erros de JS', errors.length === 0, errors);
  await browser.close(); server.close();
  console.log(`Conclusão dos Desafios playwright: ${passed}/${passed + failed} verificações — ${failed ? 'FALHOU' : 'OK'}`);
  process.exit(failed ? 1 : 0);
})();
