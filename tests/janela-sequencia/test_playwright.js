// Janela da sequência (🔥) só ao SAIR da tela de resultado (decisão da autora, 2026-12-26; regra em shared/core/gamificacao.js).
// Antes ela abria 500 ms depois, POR CIMA do resultado, e a aluna mal via a nota. Este teste confere, em cada lugar aprovado:
//   1. a 1ª atividade do dia deixa a comemoração pendente e o resultado continua visível (sem janela por cima);
//   2. ao sair do resultado (botão da tela, ✕ ou menu) a janela aparece e o Continuar fecha.
// Lugares: Revisão (Flashcard), Revisão rápida, Combinar, prática e Jogos da Conjugação (Jogos: tests/conjugacao), Desafios (fila e avulso),
// Ditados, "Já sei?" no meio da lição (espera sair da lição), Revisão de hanzi (zh), Revisão no /pt; também: Desafios e Ditados contam
// para a sequência (prévia da admin não), e a comemoração não vista volta ao abrir o site no mesmo dia (só no mesmo dia).
// Rodar: node tests/janela-sequencia/test_playwright.js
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
const toRow = (it) => { const { id, type, level, ...data } = it; return { id, type, level, status: 'published', data: { ...data, status: 'published' } }; };
const ROWS = [
  toRow({ id: 'lt-1', type: 'listen_translate', level: 'A1', sentenceFr: 'Je mange une pomme.', audioFile: 'x.mp3', hintText: 'Je ______ une pomme.', referenceTranslations: ['Eu como uma maçã.'], explanation: '' }),
  toRow({ id: 'ac-1', type: 'accent', level: 'A1', targetText: 'école', audioFile: 'y.mp3', explanation: '' }),
];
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

async function boot(browser, port, site, viewport){
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: viewport || { width: 1200, height: 850 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('dialog', d => d.accept());
  await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase|\/shared\/vendor\/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await page.addInitScript(() => { try { sessionStorage.setItem('guest_mode', '1'); localStorage.setItem('ui-language', 'pt-BR'); } catch (e) {} });
  await page.goto(`http://127.0.0.1:${port}/${site}/index.html`);
  // O /pt nasce sem trilha (sem cartões próprios): espera a trilha "Em breve".
  if (site === 'pt') await page.waitForFunction(() => typeof STATE !== 'undefined' && document.querySelector('#units-grid .level-empty'), null, { timeout: 15000 });
  else await page.waitForFunction(() => typeof STATE !== 'undefined' && STATE.cards && STATE.cards.length > 0 && CURRENT_USER === false, null, { timeout: 15000 });
  await page.evaluate(() => { playPregeneratedAudio = () => {}; if (typeof playFeedbackSound === 'function') playFeedbackSound = () => {}; try { CONJ_GAMES_TYPED_HALF = false; } catch (e) {} });
  return { page, ctx, errors };
}

// Ontem foi dia de estudo (sequência de 3): a próxima atividade é a 1ª de hoje e conta.
const novoDia = page => page.evaluate(() => {
  STATE.streak = 3; STATE.lastStudyDay = dateStrDaysAgo(1); STATE.pendingStreakCelebration = false;
  STREAK_LEAVE_WATCH = null; streakPendingForget();
  document.getElementById('streak-modal-overlay').style.display = 'none';
});
const janela = page => page.evaluate(() => getComputedStyle(document.getElementById('streak-modal-overlay')).display !== 'none');
const estado = page => page.evaluate(() => ({ janela: getComputedStyle(document.getElementById('streak-modal-overlay')).display !== 'none',
  pendente: STATE.pendingStreakCelebration, resultado: completionScreenVisible(), hoje: STATE.lastStudyDay === todayStr(), streak: STATE.streak }));
const esperaJanela = page => page.waitForFunction(() => getComputedStyle(document.getElementById('streak-modal-overlay')).display !== 'none', null, { timeout: 3000 }).then(() => true, () => false);

// Passo comum: resultado na tela sem janela por cima; sair (acao) abre a janela; Continuar fecha.
async function confereSaida(page, nome, sair, opts){
  const semResultado = !!(opts && opts.semResultado);
  if (semResultado) await sair(); // a própria ação de sair conclui (ex.: Continuar do Desafio avulso volta direto à lista)
  else await page.waitForTimeout(1300); // bem mais que os 500 ms de antes
  const e = await estado(page);
  check(`${nome}: conta para a sequência (dia de hoje, sequência 4)`, e.hoje && e.streak === 4, e);
  if (!semResultado){
    check(`${nome}: resultado visível SEM a janela por cima (comemoração pendente)`, e.resultado && !e.janela && e.pendente, e);
    await sair();
  }
  const abriu = await esperaJanela(page);
  check(`${nome}: ao sair a janela da sequência aparece`, abriu, await estado(page));
  if (abriu){
    check(`${nome}: janela mostra a sequência de 4 dias`, (await page.textContent('#streak-days-num')).trim() === '4');
    await page.click('#streak-modal-continue-btn'); await page.waitForTimeout(150);
    check(`${nome}: Continuar fecha a janela`, !(await janela(page)));
  }
  check(`${nome}: nada pendente nem guardado no aparelho depois de ver`, await page.evaluate(() => !STATE.pendingStreakCelebration && !localStorage.getItem(streakPendingKey())));
}

const cartoesParaRevisar = page => page.evaluate(() => { const now = Date.now(); STATE.cards.slice(0, 4).forEach(c => { c.status = 'review'; c.due = now - 86400000; c.interval = 2; c.reps = 2; }); window.isCardLessonCompleted = () => true; });

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });

  // ================= francês =================
  {
    const { page, ctx, errors } = await boot(browser, port, 'fr');

    // ---- Revisão (Flashcard): "Revisão concluída" -> Voltar ----
    await novoDia(page); await cartoesParaRevisar(page);
    await page.evaluate(() => { switchTab('review'); openReviewSession('flashcard'); });
    await page.waitForTimeout(200);
    await page.evaluate(() => { STATE.reviewIndex = STATE.reviewQueue.length; renderReviewView(); });
    await confereSaida(page, 'Revisão', () => page.click('#review-again'));

    // ---- Revisão rápida: fim da fila -> "Voltar" ----
    await novoDia(page); await cartoesParaRevisar(page);
    await page.evaluate(() => { switchTab('review'); openReviewSession('speed'); });
    await page.waitForTimeout(200);
    await page.evaluate(() => { stopSpeedTimer(); SPEED_STATE.index = SPEED_STATE.queue.length; renderSpeedReview(); });
    await confereSaida(page, 'Revisão rápida', () => page.click('#speed-back-btn'));

    // ---- Combinar: todos os pares -> sair pelo ✕ ----
    await novoDia(page); await cartoesParaRevisar(page);
    await page.evaluate(() => { switchTab('review'); openReviewSession('match'); });
    await page.waitForTimeout(200);
    await page.evaluate(() => { if (!document.querySelector('#match-review-content .match-tile')) startMatchGame(); });
    await page.waitForSelector('#match-review-content .match-tile');
    const ids = await page.evaluate(() => [...new Set([...document.querySelectorAll('#match-review-content [data-card-id]')].map(b => b.dataset.cardId))]);
    for (const id of ids){
      await page.evaluate(i => { const [a, b] = document.querySelectorAll(`#match-review-content [data-card-id="${i}"]`); onMatchTileClick(a); onMatchTileClick(b); }, id);
      await page.waitForTimeout(700);
    }
    await page.waitForSelector('.match-complete', { timeout: 5000 });
    await confereSaida(page, 'Combinar', () => page.click('#review-session-wrap .activity-exit-btn'));

    // ---- Prática da Conjugação: resultado -> "Praticar só os que errei"/recomeçar ----
    await novoDia(page);
    await page.evaluate(() => switchTab('conjugaison'));
    await page.waitForSelector('#conj-start-btn');
    await page.click('#conj-start-btn');
    await page.waitForSelector('.conj-tense-box');
    await page.evaluate(() => { CONJ_STATE.verbIndex = CONJ_STATE.verbQueue.length; renderConjPracticeStep(); });
    await confereSaida(page, 'Prática da Conjugação', () => page.click('#conj-restart-btn'));
    await page.evaluate(() => { if (typeof exitConjPractice === 'function') exitConjPractice(); switchTab('path'); });

    // ---- Desafios ----
    await page.evaluate(() => { CURRENT_USER = { id: 'u-t' }; progressLoadedOk = true; ensureProfileLoaded = async () => ({ plan_tier: 'premium' }); switchTab('challenges'); });
    await page.waitForSelector('#challenges-categories .challenge-category-card', { timeout: 8000 });
    // Na fila do nível: "Nível concluído" é tela de resultado -> espera o "Voltar".
    await novoDia(page);
    await page.evaluate(() => { challengeQueueContext = { type: 'listen_translate', level: 'A1' }; challengeSessionXpStart = STATE.xp; openChallengePlayer('lt-1'); });
    await page.waitForSelector('#lt-answer-input');
    await page.fill('#lt-answer-input', 'Eu como uma maçã.'); await page.press('#lt-answer-input', 'Enter');
    await page.waitForSelector('#challenge-complete-btn'); await page.waitForTimeout(350);
    await page.click('#challenge-complete-btn');
    await page.waitForSelector('#queue-back-btn');
    await confereSaida(page, 'Desafio na fila (Nível concluído)', () => page.click('#queue-back-btn'));
    // Avulso: o Continuar já volta para a lista (não há tela de resultado), então a janela aparece logo. Refazer também conta.
    await novoDia(page);
    await page.evaluate(() => { challengeQueueContext = null; openChallengePlayer('lt-1'); });
    await page.waitForSelector('#lt-answer-input');
    await page.fill('#lt-answer-input', 'Eu como uma maçã.'); await page.press('#lt-answer-input', 'Enter');
    await page.waitForSelector('#challenge-complete-btn'); await page.waitForTimeout(350);
    await confereSaida(page, 'Desafio avulso refeito (volta à lista)', () => page.click('#challenge-complete-btn'), { semResultado: true });
    // Prévia da admin não conta.
    await novoDia(page);
    const previa = await page.evaluate(() => { challengePreviewMode = true; markChallengeCompleted('ac-1'); challengePreviewMode = false; return { hoje: STATE.lastStudyDay === todayStr(), pendente: STATE.pendingStreakCelebration }; });
    check('Desafio: prévia da admin não conta para a sequência', !previa.hoje && !previa.pendente, previa);

    // ---- Ditados: resultado -> "Tentar de novo" ----
    await novoDia(page);
    const did = await page.evaluate(() => { const d = (typeof dictCfg === 'function' ? dictCfg().dictations() : [])[0]; return d && d.id; });
    await page.evaluate(i => { switchTab('dictation'); openDictationPlayer(i); }, did); await page.waitForSelector('#dictation-input');
    await page.fill('#dictation-input', 'bonjour'); await page.click('#dictation-check-btn');
    await page.waitForSelector('.dictation-result');
    await confereSaida(page, 'Ditado', () => page.click('#dictation-retry-btn'));
    await page.click('#dictation-player-wrap .activity-exit-btn'); await page.waitForTimeout(200);

    // ---- "Já sei?" que conclui a unidade no MEIO da lição: espera sair da lição ----
    await novoDia(page);
    await page.evaluate(() => { switchTab('path'); openUnitDetail(UNITS[0].id); });
    for (let i = 0; i < 8 && !(await page.$('.know-btn')); i++){
      await page.evaluate(() => { const b = document.getElementById('step-next-btn'); if (b && b.offsetParent) b.click(); });
      await page.waitForTimeout(400);
    }
    const jaSei = await page.evaluate(() => {
      const card = STATE.cards.find(c => c.id === document.querySelector('.know-btn').dataset.cardId);
      STATE.cards.filter(c => c.unitId === card.unitId && c.vocabIdx !== card.vocabIdx).forEach(c => { c.reps = 1; });
      document.querySelector('.know-btn').click();
      return { unit: card.unitId };
    });
    await page.waitForTimeout(1300);
    const meio = await page.evaluate(u => ({ concluida: !!(STATE.unitProgress[u] || {}).completed, janela: getComputedStyle(document.getElementById('streak-modal-overlay')).display !== 'none',
      pendente: STATE.pendingStreakCelebration, licao: document.getElementById('app').classList.contains('lesson-focus') }), jaSei.unit);
    check('"Já sei?": conclui a unidade e conta o dia, sem janela no meio da lição', meio.concluida && meio.pendente && !meio.janela && meio.licao, meio);
    await page.click('#back-to-path');
    const abriuLicao = await esperaJanela(page);
    check('"Já sei?": ao sair da lição pelo ✕ a janela aparece', abriuLicao);
    if (abriuLicao){ await page.click('#streak-modal-continue-btn'); await page.waitForTimeout(150); }

    // ---- Volta ao site no mesmo dia (comemoração não vista fica no aparelho) ----
    await novoDia(page); await cartoesParaRevisar(page);
    await page.evaluate(() => { switchTab('review'); openReviewSession('flashcard'); });
    await page.waitForTimeout(200);
    await page.evaluate(() => { STATE.reviewIndex = STATE.reviewQueue.length; renderReviewView(); });
    await page.waitForTimeout(300);
    check('guardada no aparelho com a data de hoje enquanto não é vista', await page.evaluate(() => localStorage.getItem(streakPendingKey()) === todayStr()));
    // "Fecha o site": a memória da página some; ao abrir de novo, streakPendingRestore (chamada depois de carregar o progresso) mostra a janela.
        await page.evaluate(() => { if (STREAK_LEAVE_WATCH && STREAK_LEAVE_WATCH.observer) STREAK_LEAVE_WATCH.observer.disconnect(); STREAK_LEAVE_WATCH = null; STATE.pendingStreakCelebration = false;
      document.getElementById('streak-modal-overlay').style.display = 'none'; switchTab('path'); streakPendingRestore(); });
    check('ao abrir de novo no mesmo dia: a janela aparece (sem atividade aberta)', await esperaJanela(page));
    await page.evaluate(() => { document.getElementById('streak-modal-overlay').style.display = 'none'; });
    check('depois de vista, sai do aparelho', await page.evaluate(() => !localStorage.getItem(streakPendingKey())));
    // De outro dia: não aparece e é apagada.
    await page.evaluate(() => { localStorage.setItem(streakPendingKey(), dateStrDaysAgo(1)); STATE.pendingStreakCelebration = false; streakPendingRestore(); });
    await page.waitForTimeout(1600);
    check('guardada de ONTEM: não aparece e é apagada', await page.evaluate(() => getComputedStyle(document.getElementById('streak-modal-overlay')).display === 'none' && !localStorage.getItem(streakPendingKey()) && !STATE.pendingStreakCelebration));
    // No meio de uma atividade: espera.
    await page.evaluate(() => { localStorage.setItem(streakPendingKey(), todayStr()); STATE.lastStudyDay = todayStr(); document.body.dataset.activityFocus = 'review'; streakPendingRestore(); });
    await page.waitForTimeout(1800);
    check('ao abrir de novo e já estar numa atividade: não abre no meio', !(await janela(page)));
    await page.evaluate(() => { delete document.body.dataset.activityFocus; });
    check('...e abre quando a atividade termina', await page.waitForFunction(() => getComputedStyle(document.getElementById('streak-modal-overlay')).display !== 'none', null, { timeout: 3000 }).then(() => true, () => false));
    await page.evaluate(() => { document.getElementById('streak-modal-overlay').style.display = 'none'; });

    check('fr: zero pageerror', errors.length === 0, errors);
    await ctx.close();
  }

  // ================= celular (iPhone SE): a janela sai ao tocar em Voltar da Revisão =================
  {
    const { page, ctx, errors } = await boot(browser, port, 'fr', { width: 375, height: 667 });
    await novoDia(page); await cartoesParaRevisar(page);
    await page.evaluate(() => { switchTab('review'); openReviewSession('flashcard'); });
    await page.waitForTimeout(200);
    await page.evaluate(() => { STATE.reviewIndex = STATE.reviewQueue.length; renderReviewView(); });
    await confereSaida(page, 'celular: Revisão', () => page.click('#review-again'));
    check('celular: zero pageerror', errors.length === 0, errors);
    await ctx.close();
  }

  // ================= chinês: Revisão de hanzi =================
  {
    const { page, ctx, errors } = await boot(browser, port, 'zh');
    await novoDia(page);
    await page.evaluate(() => { switchTab('hanzi'); document.getElementById('hanzi-lessons-wrap').style.display = 'none'; document.getElementById('hanzi-review-wrap').style.display = 'block';
      STATE.hanziReviewQueue = ['x']; STATE.hanziReviewIndex = 1; renderHanziReviewView(); });
    await confereSaida(page, 'zh: Revisão de hanzi', () => page.click('#hanzi-review-again'));
    check('zh: zero pageerror', errors.length === 0, errors);
    await ctx.close();
  }

  // ================= português (/pt): fim da Revisão (o /pt só tem os cartões da professora; fila mínima, mesma tela de "Revisão concluída") =================
  {
    const { page, ctx, errors } = await boot(browser, port, 'pt');
    await novoDia(page);
    await page.evaluate(() => { switchTab('review'); openReviewSession('flashcard'); STATE.reviewQueue = [{ id: 'x' }]; STATE.reviewIndex = 1; renderReviewView(); });
    await confereSaida(page, 'pt: Revisão', () => page.click('#review-again'));
    check('pt: zero pageerror', errors.length === 0, errors);
    await ctx.close();
  }

  await browser.close(); server.close();
  console.log(`Janela da sequência ao sair do resultado: ${passed}/${passed + failed} verificações${failed ? ' — COM FALHAS' : ' — OK'}`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
