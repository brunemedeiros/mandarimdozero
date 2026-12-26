// Aba Metas, opção A da dona (2026-12-24): a revisão "automática" (fila de hoje vazia, nenhum cartão revisado) completa a meta,
// mas sozinha NÃO é estudo. Site REAL (fr, zh, fr em inglês), Chromium, arquivos de produção; só o Supabase é imitado.
// Para cada meta individual (1, 2 e 3 lições), em contas novas:
//  R1 só abrir o site (fila vazia): nada vai ao banco; "nada para revisar hoje"; hoje não iniciado, 0 de N+1
//  R2 1 lição com a fila vazia: a revisão passa a contar e vai ao banco 1 vez; meta 1 = completo, meta 2 e 3 = parcial (2 de N+1)
//  R3 as N lições da meta com a fila vazia: completo, N+1 de N+1; a revisão continua com 1 envio só
//  R4 revisão efetiva sem lição: vai ao banco; parcial, 1 de N+1, revisão ✓
//  R2b 1 lição real SEM esvaziar a fila: os cartões novos entram na fila e a revisão fica "a fazer" (nada de revisão automática)
//  R5 com cartões para revisar e nada feito: nada vai ao banco; "a fazer"; não iniciado
// Rodar: node tests/metas-jornada/test_revisao_automatica_playwright.js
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


const TXT = { 'pt-BR': { chipNada: 'nada hoje', nada: 'nada para revisar hoje', fazer: 'a fazer', naoIni: 'Não iniciada' }, en: { chipNada: 'none today', nada: 'nothing to review today', fazer: 'to do', naoIni: 'Not started' } };
// Lê a Meta de hoje do chip (Estudo) e da aba Metas, mais os envios de revisão ao banco.
const LER = () => {
  renderDailyGoalChip();
  const chipRev = document.querySelector('#daily-goal-chip [data-part="review"] .daily-goal-chip-part-value');
  switchTab('goals'); renderGoalsView();
  const hoje = document.querySelector('.mj-semana .mj-dia.is-today');
  const etapas = [...document.querySelectorAll('.mj-etapas .mj-etapa')];
  const r = MetaDiaria.resumo({ revisaoHoje: dailyReviewEffective(), nadaParaRevisar: dailyNothingToReview() });
  const out = {
    chip: chipRev ? chipRev.textContent.trim() : null,
    estadoHoje: hoje ? (hoje.className.match(/is-(completo|parcial|vazio|estudo)/) || [])[1] : null,
    tracejado: hoje ? getComputedStyle(hoje.querySelector('.mj-dot')).borderTopStyle : null,
    status: (document.querySelector('.mj-status') || {}).textContent,
    num: (document.querySelector('.mj-etapas-num') || {}).textContent,
    linhaRev: etapas[1] ? etapas[1].querySelector('.mj-etapa-valor').textContent.trim() : null,
    revOk: etapas[1] ? etapas[1].classList.contains('ok') : null,
    feitas: r.hoje.etapas.feitas, total: r.hoje.etapas.total, meta: r.meta,
    envRev: window.__rpc.filter(x => x.name === 'record_daily_goal' && x.a.p_review).length,
    envTotal: window.__rpc.filter(x => x.name === 'record_daily_goal').length
  };
  switchTab('path');
  return out;
};
const OUTRAS_LICOES = (n) => {
  const u = UNITS.find(x => Array.isArray(x.lessons) && x.lessons.length > 3);
  for (let i = 1; i <= n; i++) registerDailyLessonForGoal(u.id + '/' + u.lessons[i].id, true);
};

(async () => {
  await new Promise(r => server.listen(0, r));
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch();
  try {
    for (const [app, lang] of [['fr', 'pt-BR'], ['zh', 'pt-BR'], ['fr', 'en']]) {
      const tx = TXT[lang];
      for (const meta of [1, 2, 3]) {
        const T = meta + 1, nome = `${app}/${lang}/meta ${meta}`;
        // R1 a R3: a mesma conta ao longo do dia
        let ctx = await novoContexto(browser, lang);
        let { page, errs } = await abrir(ctx, base, app, lang, meta);
        const filaVazia = await page.evaluate(() => dailyNothingToReview() && !dailyReviewEffective());
        let v = await page.evaluate(LER);
        check(`${nome} R1 só abriu (fila vazia): nada ao banco, "${tx.nada}", hoje tracejado, ${tx.naoIni} 0 de ${T}`,
          filaVazia && v.envTotal === 0 && v.chip === tx.chipNada && v.linhaRev === tx.nada && !v.revOk && v.estadoHoje === 'vazio' && v.tracejado === 'dashed'
          && v.status === tx.naoIni && v.feitas === 0 && v.total === T && v.meta === meta, v);
        // A lição põe cartões novos na fila de hoje (aí a revisão fica "a fazer", certo). Para o caso "lição + fila vazia" (cartões
        // novos que só vencem outro dia), a fila é esvaziada de propósito daqui em diante.
        if (process.env.SHOTS && meta === 2) {
          // Capturas: Metas e Meta de hoje (Estudo) com "nada para revisar hoje", claro e escuro, tela de celular.
          await page.setViewportSize({ width: 390, height: 844 });
          // A janela de novidades da aba Metas aparece uns 0,9 s depois de abrir a aba: espera e fecha pelo "Entendi".
          await page.evaluate(() => { switchTab('goals'); renderGoalsView(); }); await page.waitForTimeout(1500);
          await page.evaluate(() => document.querySelectorAll('[aria-modal="true"] button').forEach(b => { if (/Entendi|Got it/.test(b.textContent)) b.click(); }));
          await page.waitForTimeout(700);
          for (const tema of ['light', 'dark']) {
            await page.evaluate((t) => { document.documentElement.setAttribute('data-theme', t); switchTab('goals'); renderGoalsView(); }, tema);
            await page.waitForTimeout(400);
            const el = await page.$('#view-goals'); await el.screenshot({ path: path.join(process.env.SHOTS, `${app}-${lang}-metas-nada-para-revisar-${tema === 'dark' ? 'escuro' : 'claro'}.png`) });
          }
          await page.evaluate(() => { document.documentElement.removeAttribute('data-theme'); switchTab('path'); });
          await page.setViewportSize({ width: 1200, height: 860 });
        }
        await page.evaluate(() => { window.getStudyQueue = () => []; });
        await page.evaluate(CONCLUIR); await page.waitForTimeout(300);
        v = await page.evaluate(LER); await page.waitForTimeout(200); v.envRev = await page.evaluate(() => window.__rpc.filter(x => x.name === 'record_daily_goal' && x.a.p_review).length);
        const e2 = meta === 1 ? 'completo' : 'parcial';
        check(`${nome} R2 1 lição + fila vazia: revisão conta (1 envio), ${e2}, 2 de ${T}`,
          v.envRev === 1 && v.estadoHoje === e2 && v.feitas === 2 && v.revOk && v.linhaRev === tx.nada, v);
        if (meta > 1) {
          await page.evaluate(OUTRAS_LICOES, meta - 1); await page.waitForTimeout(300);
          v = await page.evaluate(LER); await page.waitForTimeout(200); v.envRev = await page.evaluate(() => window.__rpc.filter(x => x.name === 'record_daily_goal' && x.a.p_review).length);
          check(`${nome} R3 ${meta} lições + fila vazia: completo, ${T} de ${T}, revisão com 1 envio só`, v.estadoHoje === 'completo' && v.feitas === T && v.envRev === 1, v);
        }
        check(`${nome} R1-R3 0 erros de página`, errs.length === 0, errs);
        await ctx.close();
        // R2b: 1 lição real sem mexer na fila
        ctx = await novoContexto(browser, lang);
        ({ page, errs } = await abrir(ctx, base, app, lang, meta));
        await page.evaluate(CONCLUIR); await page.waitForTimeout(300);
        v = await page.evaluate(LER);
        check(`${nome} R2b 1 lição real: cartões novos na fila, revisão "${tx.fazer}", sem envio de revisão, parcial, 1 de ${T}`,
          v.envRev === 0 && v.linhaRev === tx.fazer && v.chip === tx.fazer && v.estadoHoje === 'parcial' && v.feitas === 1, v);
        await ctx.close();
        // R4: revisão efetiva sem lição
        ctx = await novoContexto(browser, lang);
        ({ page, errs } = await abrir(ctx, base, app, lang, meta));
        await page.evaluate(() => registerDailyReviewCard()); await page.waitForTimeout(300);
        v = await page.evaluate(LER);
        check(`${nome} R4 revisão efetiva sem lição: 1 envio, parcial, 1 de ${T}, revisão ✓`,
          v.envRev === 1 && v.estadoHoje === 'parcial' && v.feitas === 1 && v.linhaRev === '✓' && v.revOk && v.chip === '✓', v);
        await ctx.close();
        // R5: com cartões para revisar e nada feito
        ctx = await novoContexto(browser, lang);
        ({ page, errs } = await abrir(ctx, base, app, lang, meta));
        await page.evaluate(() => { window.getStudyQueue = () => [{ id: 'x' }]; });
        v = await page.evaluate(LER);
        check(`${nome} R5 com cartões e nada feito: nada ao banco, "${tx.fazer}", não iniciado`,
          v.envTotal === 0 && v.chip === tx.fazer && v.linhaRev === tx.fazer && v.estadoHoje === 'vazio' && v.feitas === 0, v);
        check(`${nome} R4-R5 0 erros de página`, errs.length === 0, errs);
        await ctx.close();
      }
    }
  } finally { await browser.close(); server.close(); }
  console.log(`RESULTADO metas-revisao-automatica passou=${pass} falhou=${fail} (de ${pass + fail})`);
  process.exit(fail ? 1 : 0);
})();
