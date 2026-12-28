// Aba Metas, fase 1: integração do registro do dia com o site REAL (fr, zh e fr pelo site em inglês), Chromium, arquivos de
// produção; só o Supabase é trocado por um stub que imita a função record_daily_goal (mesma união do banco: shared/core/meta-diaria.js).
// Cobre (docs/metas-jornada-plano.md, seções 3.2, 4 e 13.6):
//  I1 leitura do registro do curso certo depois de carregar o progresso
//  I2 lição concluída pelo fluxo real (finishCurrentLesson): chave = id publicado "<unidade>/<lição>", curso certo
//  I3 a mesma lição 2x no dia: conta 1 vez e o banco recebe 1 chamada
//  I4 o progresso salvo (upsert da linha progress) não ganha campo novo
//  I5 banco fora do ar: lição e salvamento seguem, sem erro de página, pedido guardado na fila do aparelho (conta + curso)
//  I6 internet volta: a fila é reenviada e esvazia; reenvio não duplica
//  I7 1ª revisão do dia vai ao banco uma vez; as seguintes não chamam
//  I8 francês e chinês com registros separados (mesma conta)
// Rodar: node tests/metas-jornada/test_integracao_playwright.js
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
      streak: 1, lastStudyDay: '${HOJE}', activityLog: {}, welcome: { a: '2026-10-01', b: '2026-10-01' }, studyGoal: { dailyLessonsGoal: 2, objective: 'travel', levels: ['A1'], days: {}, notifications: false } };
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

async function abrir(ctx, base, app, lang) {
  const page = await ctx.newPage();
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await page.clock.setFixedTime(new Date(NOW));
  await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
  const spec = { blockKey: lang === 'en' ? BLOCK[app] + '@en' : BLOCK[app], lang };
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

(async () => {
  await new Promise(r => server.listen(0, r));
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch();
  try {
    for (const [app, lang] of [['fr', 'pt-BR'], ['zh', 'pt-BR'], ['fr', 'en']]) {
      const nome = `${app}/${lang}`;
      const ctx = await novoContexto(browser, lang);
      const { page, errs, curso } = await abrir(ctx, base, app, lang);
      // I1
      const sel = await page.evaluate(() => window.__selects);
      check(`${nome} I1 lê o registro do curso certo (${curso}) dos últimos 60 dias`, sel.length >= 1 && sel[0][0][0] === 'course_key' && sel[0][0][1] === curso && sel[0][1][0] === 'day', sel);
      // I2 + I3
      const r = await page.evaluate(CONCLUIR);
      await page.waitForTimeout(300);
      let rpc = await page.evaluate(() => window.__rpc.filter(x => x.name === 'record_daily_goal' && x.a.p_lesson_keys.length));
      check(`${nome} I2 lição real: chave publicada ${r.chave} no curso ${curso}`, r.qualifica && rpc.length === 1 && rpc[0].a.p_course_key === curso && rpc[0].a.p_day === HOJE
        && JSON.stringify(rpc[0].a.p_lesson_keys) === JSON.stringify([r.chave]) && rpc[0].a.p_goal === 2, { r, rpc });
      const de2 = await page.evaluate((k) => { registerDailyLessonForGoal(k, true); return { n: STATE.daily.lessonsForGoal, keys: STATE.daily.goalCountedLessonKeys.slice() }; }, r.chave);
      await page.waitForTimeout(200);
      rpc = await page.evaluate(() => window.__rpc.filter(x => x.name === 'record_daily_goal' && x.a.p_lesson_keys.length));
      check(`${nome} I3 mesma lição 2x: conta 1 e 1 chamada`, de2.n === 1 && de2.keys.length === 1 && rpc.length === 1, { de2, n: rpc.length });
      // I4: progresso salvo sem campo novo
      await page.evaluate(() => saveState()); await page.waitForTimeout(300);
      const up = await page.evaluate(() => window.__upserts);
      const json = JSON.stringify(up);
      check(`${nome} I4 progresso salvo sem campo novo`, up.length > 0 && !/dailyReviewLog|daily_goal|goalWeek|lesson_keys|meta-diaria/.test(json), json.slice(0, 200));
      // I5: banco fora do ar
      await page.evaluate(() => { window.__falhar = true; });
      const u2 = await page.evaluate(() => { const u = UNITS.find(x => Array.isArray(x.lessons) && x.lessons.length > 1); const k = u.id + '/' + u.lessons[1].id;
        const antes = window.__upserts.length; registerDailyLessonForGoal(k, true); saveState(); return { k, antes, n: STATE.daily.lessonsForGoal }; });
      await page.waitForTimeout(400);
      const fila = await page.evaluate((c) => localStorage.getItem('meta-diaria-fila:u-it:' + c), curso);
      const ups2 = await page.evaluate(() => window.__upserts.length);
      check(`${nome} I5 banco fora: lição conta, salva, sem erro, pedido na fila (conta + curso)`, u2.n === 2 && ups2 > u2.antes && errs.length === 0 && fila && JSON.parse(fila)[0].licoes.includes(u2.k), { u2, fila, errs });
      // I6: internet volta
      await page.evaluate(() => { window.__falhar = false; window.dispatchEvent(new Event('online')); });
      await page.waitForTimeout(500);
      const depois = await page.evaluate((c) => ({ fila: localStorage.getItem('meta-diaria-fila:u-it:' + c), banco: window.__BANCO[c + '|2026-12-23'] }), curso);
      check(`${nome} I6 internet volta: fila reenviada e vazia, sem repetir`, !depois.fila && depois.banco && depois.banco.lesson_keys.length === 2 && new Set(depois.banco.lesson_keys).size === 2, depois);
      // I7: revisão. Sem cartão para revisar hoje, a revisão do dia já conta como feita (regra de dailyReviewDoneForGoal) e vai ao
      // banco ao desenhar a "Meta de hoje"; revisar cartões depois não chama o banco de novo. No total: 1 envio de revisão no dia.
      await page.evaluate(() => { registerDailyReviewCard(); registerDailyReviewCard(); registerDailyReviewCard(); renderDailyGoalChip(); });
      await page.waitForTimeout(300);
      const revs = await page.evaluate(() => window.__rpc.filter(x => x.name === 'record_daily_goal' && x.a.p_review));
      const bancoRev = await page.evaluate((c) => window.__BANCO[c + '|2026-12-23'].review_done, curso);
      check(`${nome} I7 revisão do dia vai 1 vez ao banco`, revs.length === 1 && bancoRev === true, { revs: revs.length, bancoRev });
      // contrato da tela funciona
      const res = await page.evaluate(() => { const r = MetaDiaria.resumo({ revisaoHoje: dailyReviewDoneForGoal(), licoesFaltando: 10, prazo: null }); return { c: r.curso, h: r.hoje, d: r.semana.dias.length, seg: r.semana.segunda }; });
      check(`${nome} contrato resumo(): hoje 2 lições + revisão, semana seg 21/12`, res.c === curso && res.h.licoes === 2 && res.h.revisao && res.h.etapas.status === 'concluida' && res.d === 7 && res.seg === '2026-12-21', res);
      check(`${nome} 0 erros de página`, errs.length === 0, errs);
      await ctx.close();
    }
    // I8: francês e chinês na mesma conta e no mesmo aparelho (mesmo localStorage): registros separados
    const ctx = await novoContexto(browser, 'pt-BR');
    const a = await abrir(ctx, base, 'fr', 'pt-BR');
    await a.page.evaluate(CONCLUIR); await a.page.waitForTimeout(300);
    const z = await abrir(ctx, base, 'zh', 'pt-BR');
    await z.page.evaluate(CONCLUIR); await z.page.waitForTimeout(300);
    const banco = await z.page.evaluate(() => window.__BANCO);
    const fr = banco['frances|2026-12-23'], zh = banco['mandarim|2026-12-23'];
    const resZh = await z.page.evaluate(() => MetaDiaria.resumo({}).hoje.licoes);
    check('I8 francês e chinês separados (cada curso com a própria lição; o chinês não conta a do francês)',
      fr && zh && fr.lesson_keys.length === 1 && zh.lesson_keys.length === 1 && fr.lesson_keys[0] !== zh.lesson_keys[0] && !/^1\//.test(fr.lesson_keys[0]) && /^1\//.test(zh.lesson_keys[0]) && resZh === 1, { fr, zh, resZh });
    check('I8 0 erros de página', a.errs.length === 0 && z.errs.length === 0, a.errs.concat(z.errs));
    await ctx.close();
  } finally { await browser.close(); server.close(); }
  console.log(`RESULTADO metas-integracao passou=${pass} falhou=${fail} (de ${pass + fail})`);
  process.exit(fail ? 1 : 0);
})();
