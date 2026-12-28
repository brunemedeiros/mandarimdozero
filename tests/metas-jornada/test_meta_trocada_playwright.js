// Aba Metas, caminho 1 da dona (2026-12-24): a meta de um dia é a MAIOR escolhida naquele dia. Site REAL (fr, zh, fr em inglês),
// Chromium, arquivos de produção; só o Supabase é imitado (mesma união do banco). A troca passa pelo saveStudyWizard de verdade.
//  T1 meta 2 -> 1 depois de 1 lição: o dia já tem 2 (gravado com a lição), então não chama de novo; chip e aba Metas continuam "1/2", 2 de 3, parcial
//  T2 meta 1 -> 2 -> 3 sem nenhuma atividade: grava 2 e 3; hoje tracejado (troca não é estudo), 0 de 4
//  T3 troca sem internet: fica na fila (a tela já usa a maior); a internet volta e a fila esvazia, sem repetir
//  T4 amanhã (outra página, mesmo banco): o dia de ontem tem a mesma cor e a mesma meta que a tela mostrava ontem
// Rodar: node tests/metas-jornada/test_meta_trocada_playwright.js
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

async function abrir(ctx, base, app, lang, meta, agora) {
  const page = await ctx.newPage();
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await page.clock.setFixedTime(new Date(agora || NOW));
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


const AMANHA_NOW = '2026-12-24T11:00:00-03:00';
const TROCAR = (m) => { openStudyPlanModal(); STUDY_WIZARD.dailyLessonsGoal = m; saveStudyWizard(); };
const LER = () => {
  renderDailyGoalChip();
  const chipLic = document.querySelector('#daily-goal-chip [data-part="lesson"] .daily-goal-chip-part-value');
  switchTab('goals'); renderGoalsView();
  const hoje = document.querySelector('.mj-semana .mj-dia.is-today');
  const r = MetaDiaria.resumo({ revisaoHoje: dailyReviewEffective(), nadaParaRevisar: dailyNothingToReview() });
  const out = {
    chipLic: chipLic ? chipLic.textContent.trim() : null,
    linhaLic: ((document.querySelectorAll('.mj-etapas .mj-etapa .mj-etapa-valor')[0]) || {}).textContent,
    estadoHoje: hoje ? (hoje.className.match(/is-(completo|parcial|vazio|estudo)/) || [])[1] : null,
    num: (document.querySelector('.mj-etapas-num') || {}).textContent,
    meta: r.meta, metaAtual: r.metaAtual, feitas: r.hoje.etapas.feitas, total: r.hoje.etapas.total, comEstudo: r.semana.comEstudo,
    soMeta: window.__rpc.filter(x => x.name === 'record_daily_goal' && !x.a.p_lesson_keys.length && !x.a.p_review).map(x => x.a.p_goal)
  };
  switchTab('path');
  return out;
};
const DIA_ONTEM = () => { switchTab('goals'); renderGoalsView(); const d = MetaDiaria.resumo({ revisaoHoje: false, nadaParaRevisar: true }).semana.dias.find(x => x.dia === '2026-12-23');
  const li = document.querySelector('.mj-semana .mj-dia-btn[data-mj-dia="2026-12-23"]'); const cls = li ? li.parentElement.className : '';
  switchTab('path'); return { meta: d.meta, estado: d.estado, cls: (cls.match(/is-(completo|parcial|vazio|estudo)/) || [])[1] }; };

(async () => {
  await new Promise(r => server.listen(0, r));
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch();
  try {
    for (const [app, lang] of [['fr', 'pt-BR'], ['zh', 'pt-BR'], ['fr', 'en']]) {
      const nome = `${app}/${lang}`;
      // T1 + T4
      let ctx = await novoContexto(browser, lang);
      let { page, errs, curso } = await abrir(ctx, base, app, lang, 2);
      await page.evaluate(() => { window.getStudyQueue = () => []; });
      await page.evaluate(CONCLUIR); await page.waitForTimeout(300);
      await page.evaluate(TROCAR, 1); await page.waitForTimeout(400);
      let v = await page.evaluate(LER);
      const banco = await page.evaluate((c) => window.__BANCO[c + '|2026-12-23'], curso);
      check(`${nome} T1 meta 2 -> 1 depois de 1 lição: o dia já tinha 2 gravado com a lição (nenhuma chamada a mais); chip "1/2", Metas 2 de 3, parcial`,
        JSON.stringify(v.soMeta) === '[]' && banco && banco.goal === 2 && banco.lesson_keys.length === 1 && v.metaAtual === 1 && v.meta === 2
        && /^1\/2/.test(v.chipLic) && /^1\/2/.test(v.linhaLic) && v.feitas === 2 && v.total === 3 && v.estadoHoje === 'parcial', { v, banco });
      const hojeViu = { meta: v.meta, estado: v.estadoHoje };
      check(`${nome} T1 0 erros de página`, errs.length === 0, errs);
      // T4: amanhã, mesma conta e mesmo aparelho (o banco imitado fica no localStorage), meta 1 no progresso
      const p2 = await abrir(ctx, base, app, lang, 1, AMANHA_NOW);
      await p2.page.evaluate(() => MetaDiaria.carregar()); await p2.page.waitForTimeout(300);
      const ontem = await p2.page.evaluate(DIA_ONTEM);
      check(`${nome} T4 amanhã: ontem com a mesma meta (2) e a mesma cor (${hojeViu.estado}) da tela de ontem`,
        ontem.meta === hojeViu.meta && ontem.estado === hojeViu.estado && ontem.cls === hojeViu.estado, { ontem, hojeViu });
      check(`${nome} T4 0 erros de página`, p2.errs.length === 0, p2.errs);
      await ctx.close();
      // T2: 1 -> 2 -> 3 sem atividade
      ctx = await novoContexto(browser, lang);
      ({ page, errs, curso } = await abrir(ctx, base, app, lang, 1));
      await page.evaluate(() => { window.getStudyQueue = () => []; });
      await page.evaluate(TROCAR, 2); await page.waitForTimeout(250); await page.evaluate(TROCAR, 3); await page.waitForTimeout(400);
      v = await page.evaluate(LER);
      const b2 = await page.evaluate((c) => window.__BANCO[c + '|2026-12-23'], curso);
      check(`${nome} T2 meta 1 -> 2 -> 3 sem atividade: grava 2 e 3, linha sem lição nem revisão; hoje tracejado, 0 de 4, 0 dias com estudo`,
        JSON.stringify(v.soMeta) === '[2,3]' && b2 && b2.goal === 3 && b2.lesson_keys.length === 0 && !b2.review_done
        && v.meta === 3 && v.estadoHoje === 'vazio' && v.feitas === 0 && v.total === 4 && v.comEstudo === 0 && /^0\/3/.test(v.chipLic), { v, b2 });
      await ctx.close();
      // T3: troca sem internet
      ctx = await novoContexto(browser, lang);
      ({ page, errs, curso } = await abrir(ctx, base, app, lang, 1));
      await page.evaluate(() => { window.__falhar = true; });
      await page.evaluate(TROCAR, 2); await page.waitForTimeout(400);
      const fila = await page.evaluate((c) => localStorage.getItem('meta-diaria-fila:u-it:' + c), curso);
      v = await page.evaluate(LER);
      await page.evaluate(() => { window.__falhar = false; window.dispatchEvent(new Event('online')); }); await page.waitForTimeout(500);
      const depois = await page.evaluate((c) => ({ fila: localStorage.getItem('meta-diaria-fila:u-it:' + c), banco: window.__BANCO[c + '|2026-12-23'] }), curso);
      await page.evaluate(() => window.dispatchEvent(new Event('online'))); await page.waitForTimeout(300);
      const chamadas = await page.evaluate(() => window.__rpc.filter(x => x.name === 'record_daily_goal').length);
      check(`${nome} T3 troca sem internet: fica na fila, a tela já usa 2; volta a internet, fila vazia, banco com 2, sem repetir`,
        fila && JSON.parse(fila)[0].meta === 2 && v.meta === 2 && !depois.fila && depois.banco && depois.banco.goal === 2 && chamadas === 2 && errs.length === 0, { fila, v: v.meta, depois, chamadas, errs });
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(`RESULTADO metas-meta-trocada passou=${pass} falhou=${fail} (de ${pass + fail})`);
  process.exit(fail ? 1 : 0);
})();
