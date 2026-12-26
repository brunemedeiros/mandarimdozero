// Acessibilidade da aba Metas e das janelas da sequência (L1, L2, L3, L6 e L9 da auditoria; pedido da dona, 2026-12-24).
// Site REAL (fr, zh, fr em inglês), Chromium; só o Supabase é imitado.
//  L1 foco do teclado continua no mesmo botão (dia ou ação) quando o cartão é redesenhado (o banco respondeu)
//  L2 uma região de aviso só (#mj-anuncio), fora do corpo redesenhado; tocar num dia escreve o resumo nela
//  L3 leitor de tela: dia que ainda não chegou e dia sem estudo dizem isso (aba Metas, janela 🔥 e janela depois da lição)
//  L6 320 px com o texto dobrado: rótulos dos dias não se sobrepõem e nada passa da caixa da semana
//  L9 janela depois da lição a 1280 px: a última linha do título não fica com uma palavra sozinha
// Rodar: node tests/metas-jornada/test_acessibilidade_playwright.js
const { chromium } = require(require.resolve('playwright', { paths: [process.env.NODE_PATH || '/opt/node22/lib/node_modules'] }));
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
const NOW = '2026-12-23T11:00:00-03:00';
const HOJE = '2026-12-23';

// Banco imitado, compartilhado entre as abas do mesmo teste (window.__BANCO vive no contexto do Node e é injetado a cada página).
const STUB = (spec) => `(function(){
  window.__SPEC = ${JSON.stringify(spec)};
  window.__upserts = []; window.__rpc = []; window.__selects = []; window.__falhar = false;
  const banco = window.__BANCO = JSON.parse(localStorage.getItem('__banco_teste') || '{}');
  function gravaBanco(){ localStorage.setItem('__banco_teste', JSON.stringify(banco)); }
  function junta(a, b){ const k = Array.from(new Set([].concat(a.lesson_keys||[], b.lesson_keys||[]))).sort();
    return { lesson_keys: k, review_done: !!(a.review_done||b.review_done), goal: Math.max(a.goal||0, b.goal||0) }; }
  function row(){ const S = window.__SPEC; const first = (typeof UNITS !== 'undefined' && UNITS[0]) ? UNITS[0].id : 1;
    const b = { unitProgress: { [first]: { unlocked: true, started: true, completed: false, lessonIdx: 0, lessonMisses: {} } }, xp: 100,
      streak: 1, lastStudyDay: '${HOJE}', activityLog: {}, welcome: { a: '2026-10-01', b: '2026-10-01' }, studyGoal: { dailyLessonsGoal: S.meta, objective: 'travel', levels: ['A1'], days: {}, notifications: false } };
    return { _meta: { uiLanguage: S.lang }, [S.blockKey]: b }; }
  const mk = (table) => { let single = false, op = 'select', payload = null; const f = []; const b = new Proxy({}, { get(_, p){
      if (p === 'then') return (ok, ko) => {
        let data = single ? null : [];
        if (table === 'progress' && op === 'upsert'){ window.__upserts.push(JSON.parse(JSON.stringify(payload))); return Promise.resolve({ data: null, error: null }).then(ok, ko); }
        if (table === 'progress' && single) data = { data: row() };
        if (table === 'daily_goal_days'){ window.__selects.push(f.slice()); const c = (f.find(x => x[0] === 'course_key')||[])[1];
          data = Object.keys(banco).filter(k => k.startsWith(c + '|')).map(k => Object.assign({ day: k.split('|')[1] }, banco[k])); }
        return Promise.resolve({ data, error: null }).then(ok, ko);
      };
      if (p === 'maybeSingle' || p === 'single') return () => { single = true; return b; };
      if (p === 'upsert') return (v) => { op = 'upsert'; payload = v; return b; };
      if (p === 'eq' || p === 'gte') return (c, v) => { f.push([c, v]); return b; };
      return () => b; } }); return b; };
  const user = { id: 'u-it', email: 'teste@exemplo.invalid', user_metadata: { full_name: 'Teste' }, created_at: '2026-12-20T10:00:00Z' };
  const client = { auth: { getSession: async () => ({ data: { session: { user, access_token: 'x' } } }), getUser: async () => ({ data: { user } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe(){} } } }), signOut: async () => ({}), updateUser: async () => ({ data: {}, error: null }) },
    from: (t) => mk(t), channel: () => ({ on(){ return this; }, subscribe(){ return this; } }), removeChannel(){},
    storage: { from: () => ({ getPublicUrl: () => ({ data: { publicUrl: '' } }) }) }, functions: { invoke: async () => ({ data: null, error: null }) },
    rpc: async (name, a) => {
      if (name === 'record_daily_goal' || name === 'claim_goal_week'){
        window.__rpc.push({ name, a: JSON.parse(JSON.stringify(a)) });
        if (window.__falhar) throw new TypeError('Failed to fetch');
        if (name === 'record_daily_goal'){ const k = a.p_course_key + '|' + a.p_day;
          banco[k] = junta(banco[k] || {}, { lesson_keys: a.p_lesson_keys, review_done: a.p_review, goal: a.p_goal }); gravaBanco();
          return { data: Object.assign({ day: a.p_day, course_key: a.p_course_key }, banco[k]), error: null }; }
      }
      return { data: null, error: null }; } };
  window.supabase = { createClient: () => client };
})();`;

let pass = 0, fail = 0;
function check(label, cond, extra) { if (cond) pass++; else { fail++; console.log('  FALHOU:', label, extra !== undefined ? JSON.stringify(extra) : ''); } }
const BLOCK = { fr: 'frances', zh: 'mandarim' };

async function abrir(ctx, base, app, lang, meta) {
  const page = await ctx.newPage();
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await page.clock.setFixedTime(new Date(NOW));
  await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
  const spec = { blockKey: lang === 'en' ? BLOCK[app] + '@en' : BLOCK[app], lang, meta };
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase|\/shared\/vendor\/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: STUB(spec) }));
  await page.goto(`${base}/${app}/index.html`);
  await page.waitForFunction(() => typeof CURRENT_USER !== 'undefined' && CURRENT_USER && CURRENT_USER.id && progressLoadedOk, null, { timeout: 25000 });
  await page.waitForTimeout(700);
  return { page, errs, curso: spec.blockKey };
}
async function novoContexto(browser, lang) {
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 860 }, serviceWorkers: 'block', locale: lang, timezoneId: 'America/Sao_Paulo' });
  await ctx.addInitScript(({ lang }) => { try { localStorage.setItem('ui-language', lang); localStorage.setItem('ui-language-gate', lang); sessionStorage.setItem('age-ack-later', '1'); } catch (e) {} }, { lang });
  return ctx;
}
// Conclui a 1ª lição da 1ª unidade pelo fluxo real (finishCurrentLesson), como se as fases tivessem terminado.
const CONCLUIR = () => {
  const u = UNITS.find(x => Array.isArray(x.lessons) && x.lessons.length > 1);
  STATE.currentUnitId = u.id;
  STATE.unitProgress[u.id] = Object.assign({ unlocked: true, started: true, completed: false, lessonMisses: {} }, STATE.unitProgress[u.id] || {}, { lessonIdx: 0 });
  const l = u.lessons[0];
  STEP_STATE.lessonReview = null;
  STEP_STATE.acq = Object.assign({}, STEP_STATE.acq || {}, { lessonScore: { correct: 3, total: 3 } });
  const chave = u.id + '/' + l.id;
  const qualifica = (l.vocabIdx?.length || 0) >= 3 || !!l.includesDialogue;
  finishCurrentLesson(u);
  return { chave, qualifica, unidade: u.id };
};


const TXTS = { 'pt-BR': { futuro: /ainda não chegou/, vazio: /sem estudo/ }, en: { futuro: /not here yet/, vazio: /no study/ } };
const DOBRAR = (sel) => { const els = [...document.querySelectorAll(sel + ', ' + sel + ' *')]; const s = els.map(e => parseFloat(getComputedStyle(e).fontSize)); els.forEach((e, i) => e.style.fontSize = (s[i] * 2) + 'px'); };
const SOBREPOE = (sel) => { const r = [...document.querySelectorAll(sel)].map(e => e.getBoundingClientRect()).filter(b => b.width);
  for (let i = 1; i < r.length; i++) if (r[i].left < r[i - 1].right - 0.5) return true; return false; };
const VAZA = ([cont, filhos]) => { const c = document.querySelector(cont); if (!c) return 'sem caixa'; const b = c.getBoundingClientRect();
  const fora = [...c.querySelectorAll(filhos)].map(e => e.getBoundingClientRect()).filter(x => x.width && (x.right > b.right + 0.5 || x.left < b.left - 0.5)).length;
  return fora + (document.documentElement.scrollWidth > window.innerWidth + 1 ? ' + rolagem lateral' : ''); };

(async () => {
  await new Promise(r => server.listen(0, r));
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch();
  try {
    for (const [app, lang] of [['fr', 'pt-BR'], ['zh', 'pt-BR'], ['fr', 'en']]) {
      const nome = `${app}/${lang}`, T = TXTS[lang];
      const ctx = await novoContexto(browser, lang);
      const { page, errs } = await abrir(ctx, base, app, lang, 2);
      await page.evaluate(CONCLUIR); await page.waitForTimeout(300);
      await page.evaluate(() => { switchTab('goals'); renderGoalsView(); });
      await page.waitForTimeout(1600);
      await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /^(Entendi|Got it)$/.test(x.textContent.trim()) && x.offsetParent); if (b) b.click(); });
      await page.waitForTimeout(300);
      // L1
      const l1 = await page.evaluate(async () => {
        const out = {};
        const dia = document.querySelector('#study-plan-body [data-mj-dia]'); const v = dia.getAttribute('data-mj-dia'); dia.focus();
        renderStudyPlanCard(); await new Promise(r => setTimeout(r, 30));
        out.dia = document.activeElement && document.activeElement.getAttribute('data-mj-dia') === v && !document.querySelector('#study-plan-body').contains(dia);
        const acao = document.querySelector('#study-plan-body [data-mj-acao]');
        if (acao){ const a = acao.getAttribute('data-mj-acao'); acao.focus(); renderStudyPlanCard(); await new Promise(r => setTimeout(r, 30));
          out.acao = !!document.activeElement && document.activeElement.getAttribute('data-mj-acao') === a; } else out.acao = 'sem botão';
        // a pessoa tirou o foco de propósito (foi para o lápis): não é puxada de volta
        dia.focus(); const lapis = document.getElementById('study-plan-edit-btn'); renderStudyPlanCard(); if (lapis) lapis.focus(); await new Promise(r => setTimeout(r, 30));
        out.naoPuxa = !lapis || document.activeElement === lapis;
        return out;
      });
      check(`${nome} L1 redesenho do cartão: foco continua no dia e no botão de ação; não puxa o foco de quem saiu`, l1.dia === true && l1.acao !== false && l1.naoPuxa, l1);
      // L2
      const l2 = await page.evaluate(async () => {
        const btn = [...document.querySelectorAll('#study-plan-body [data-mj-dia]')].pop(); btn.click(); await new Promise(r => setTimeout(r, 150));
        const a1 = document.getElementById('mj-anuncio'); const txt = a1 && a1.textContent; const resumo = document.querySelector('#study-plan-body .mj-dia-resumo').textContent.trim();
        renderStudyPlanCard(); await new Promise(r => setTimeout(r, 30));
        return { uma: document.querySelectorAll('#mj-anuncio').length === 1, mesmo: document.getElementById('mj-anuncio') === a1, live: a1 && a1.getAttribute('aria-live'),
          fora: a1 && !document.getElementById('study-plan-body').contains(a1), txt, resumo, dentro: document.querySelectorAll('#study-plan-body [aria-live]').length };
      });
      check(`${nome} L2 uma região de aviso só, fora do corpo, a mesma depois do redesenho; o toque escreve o resumo do dia`,
        l2.uma && l2.mesmo && l2.live === 'polite' && l2.fora && l2.txt === l2.resumo && l2.txt.length > 3 && l2.dentro === 0, l2);
      // L3 Metas
      const l3m = await page.evaluate(() => [...document.querySelectorAll('#study-plan-body .mj-dia.is-futuro .sr-only')].map(e => e.textContent));
      check(`${nome} L3 aba Metas: os dias que ainda não chegaram dizem isso (${l3m.length})`, l3m.length === 4 && l3m.every(x => T.futuro.test(x)), l3m);
      // L3 janela 🔥
      // O relógio do teste fica parado (clock.setFixedTime), e o atalho de 60 ms das conquistas (evaluateBadgeTracks) só vence com o
      // relógio andando: sem limpar, a janela mostraria o "0 dias de estudo" de antes da lição. No site o relógio anda (2026-12-24).
      await page.evaluate(() => { switchTab('path'); if (typeof invalidateBadgeTracks === 'function') invalidateBadgeTracks(); });
      await page.click('#streak-btn'); await page.waitForTimeout(400);
      const tot = await page.evaluate(() => ({ tela: Number((document.querySelector('#streak-pop .tpop-num') || {}).textContent),
        registro: Object.keys(STATE.activityLog || {}).filter(k => STATE.activityLog[k] > 0).length }));
      check(`${nome} janela 🔥: o total de dias de estudo é o mesmo do registro (${tot.tela})`, tot.tela === tot.registro && tot.tela >= 1, tot);
      const l3p = await page.evaluate(() => [...document.querySelectorAll('#streak-pop .tpop-day')].map(d => ({ k: d.getAttribute('data-kind'), f: d.classList.contains('is-future'), s: d.querySelector('.sr-only').textContent })));
      const futP = l3p.filter(d => d.f), vazP = l3p.filter(d => !d.f && d.k === 'vazio');
      check(`${nome} L3 janela 🔥: futuros "${T.futuro}" (${futP.length}) e vazios "${T.vazio}" (${vazP.length})`,
        futP.length === 4 && futP.every(d => T.futuro.test(d.s)) && vazP.length >= 1 && vazP.every(d => T.vazio.test(d.s)), l3p);
      await page.keyboard.press('Escape'); await page.waitForTimeout(200);
      // L3 janela depois da lição
      await page.evaluate(() => showStreakCelebration()); await page.waitForTimeout(300);
      const l3j = await page.evaluate(() => [...document.querySelectorAll('#streak-week-row .streak-day-item')].map(d => ({ k: d.getAttribute('data-kind'), f: d.classList.contains('future'), s: d.querySelector('.sr-only').textContent })));
      const futJ = l3j.filter(d => d.f), vazJ = l3j.filter(d => !d.f && d.k === 'vazio');
      check(`${nome} L3 janela depois da lição: futuros e vazios dizem o estado`, futJ.length === 4 && futJ.every(d => T.futuro.test(d.s)) && vazJ.every(d => T.vazio.test(d.s)) && vazJ.length >= 1, l3j);
      // L9 a 1280
      await page.setViewportSize({ width: 1280, height: 860 }); await page.waitForTimeout(200);
      const l9 = await page.evaluate(() => { const h = document.querySelector('.streak-headline'); const r = document.createRange(); r.selectNodeContents(h);
        const linhas = {}; for (const rc of r.getClientRects()) { const y = Math.round(rc.top); linhas[y] = (linhas[y] || 0) + rc.width; }
        const ws = Object.values(linhas); const words = h.innerText.trim().split(/\s+/);
        return { n: ws.length, ws, txt: h.innerText, ultimaCurta: ws.length > 1 && ws[ws.length - 1] < 0.35 * Math.max(...ws), words: words.length, wrap: getComputedStyle(h).textWrap || getComputedStyle(h).textWrapStyle }; });
      check(`${nome} L9 a 1280 px o título não deixa uma palavra sozinha na última linha`, !l9.ultimaCurta && /balance/.test(l9.wrap), l9);
      // L6 a 320 com o texto dobrado: janela depois da lição
      await page.setViewportSize({ width: 320, height: 700 }); await page.waitForTimeout(200);
      await page.evaluate(DOBRAR, '#streak-modal-overlay'); await page.waitForTimeout(100);
      const l6j = await page.evaluate(VAZA, ['#streak-week-row', '.streak-day-item, .streak-day-label']);
      const l6jo = await page.evaluate(SOBREPOE, '#streak-week-row .streak-day-label');
      check(`${nome} L6 janela depois da lição, 320 px, texto 2x: nada fora da caixa, rótulos sem sobrepor`, String(l6j) === '0' && !l6jo, { l6j, l6jo });
      if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${app}-${lang}-l6-pos-licao.png` });
      await page.evaluate(() => { document.getElementById('streak-modal-overlay').style.display = 'none'; });
      await ctx.close();
      // L6 aba Metas e janela 🔥 (página nova, sem os tamanhos dobrados de antes)
      const ctx2 = await novoContexto(browser, lang);
      const p2 = await abrir(ctx2, base, app, lang, 2);
      await p2.page.setViewportSize({ width: 320, height: 700 });
      await p2.page.evaluate(CONCLUIR); await p2.page.waitForTimeout(300);
      await p2.page.evaluate(() => { switchTab('goals'); renderGoalsView(); }); await p2.page.waitForTimeout(1600);
      await p2.page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /^(Entendi|Got it)$/.test(x.textContent.trim()) && x.offsetParent); if (b) b.click(); });
      await p2.page.evaluate(DOBRAR, '#study-plan-card'); await p2.page.waitForTimeout(100);
      const l6m = await p2.page.evaluate(SOBREPOE, '#study-plan-body .mj-dlabel');
      const l6mv = await p2.page.evaluate(VAZA, ['#study-plan-body .mj-semana', '.mj-dlabel']);
      const med = await p2.page.evaluate(() => [...document.querySelectorAll('#study-plan-body .mj-dia')].map(li => { const b = li.getBoundingClientRect(), bt = li.querySelector('.mj-dia-btn').getBoundingClientRect(), l = li.querySelector('.mj-dlabel').getBoundingClientRect(); return [Math.round(b.left), Math.round(b.width), Math.round(bt.left), Math.round(bt.width), Math.round(l.left), Math.round(l.width)]; }));
      check(`${nome} L6 aba Metas, 320 px, texto 2x: rótulos dos dias sem sobrepor e dentro da semana`, !l6m && String(l6mv) === '0', { l6m, l6mv, med });
      if (process.env.SHOTS) await p2.page.locator('#study-plan-card').screenshot({ path: `${process.env.SHOTS}/${app}-${lang}-l6-metas.png` });
      await p2.page.evaluate(() => { switchTab('path'); if (typeof invalidateBadgeTracks === 'function') invalidateBadgeTracks(); });
      await p2.page.tap('#streak-btn').catch(() => p2.page.click('#streak-btn')); await p2.page.waitForTimeout(400);
      await p2.page.evaluate(DOBRAR, '#streak-pop'); await p2.page.waitForTimeout(100);
      const l6p = await p2.page.evaluate(VAZA, ['#streak-pop .tpop-week', '.tpop-day, .tpop-dlabel']);
      const l6po = await p2.page.evaluate(SOBREPOE, '#streak-pop .tpop-dlabel');
      check(`${nome} L6 janela 🔥, 320 px, texto 2x: nada fora da semana, rótulos sem sobrepor`, String(l6p) === '0' && !l6po, { l6p, l6po });
      if (process.env.SHOTS) await p2.page.screenshot({ path: `${process.env.SHOTS}/${app}-${lang}-l6-janela.png` });
      check(`${nome} 0 erros de página`, errs.length === 0 && p2.errs.length === 0, errs.concat(p2.errs));
      await ctx2.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(`RESULTADO metas-acessibilidade passou=${pass} falhou=${fail} (de ${pass + fail})`);
  process.exit(fail ? 1 : 0);
})();
