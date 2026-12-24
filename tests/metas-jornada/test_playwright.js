// Aba Metas, fase 2: cartão "Minha jornada de aprendizado" no site REAL (fr e zh; pt-BR e en), Chromium, arquivos de produção.
// Só o Supabase é trocado por um stub (tabelas daily_goal_days / goal_week_celebrations e funções record_daily_goal / claim_goal_week,
// com a mesma união e a mesma reserva única do banco). Plano: docs/metas-jornada-plano.md (aprovado pela autora em 2026-12-23).
// Cobre: meta não iniciada / em andamento / lições feitas (botão da revisão) / concluída; sem meta (nada de "incompleta"); estimativa
// que aparece e que some sem deixar espaço; semana de segunda a domingo com os 3 estados; toque no dia; botão leva à próxima etapa;
// 7/7 comemora uma vez só (e sem confete com movimento reduzido); janela de novidades uma vez; fr e zh iguais; inglês sem português;
// sem rolagem lateral nem texto cortado em 320 a 1280 px; todo dia sem estudo tracejado e etiqueta "Em andamento" com 4,5:1 (2026-12-24). Com SHOTS=<pasta> grava as capturas da prévia (claro e escuro,
// iPhone SE 375, iPhone 16 Pro Max 440 e computador 1280).
// Stub de lógica (o único): dailyReviewDoneForGoal e dailyReviewEffective são trocadas por window.__revisao (e a fila nunca está
// vazia), para o teste escolher se a revisão de hoje está feita. A regra da fila vazia (opção A, 2026-12-24) tem teste próprio em
// tests/metas-jornada/test_revisao_automatica_playwright.js.
// Rodar: node tests/metas-jornada/test_playwright.js   (ou SHOTS=/caminho node ...)
const { chromium } = require(require.resolve('playwright', { paths: [process.env.NODE_PATH || '/opt/node22/lib/node_modules'] }));
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});

const QUARTA = '2026-12-23T11:00:00-03:00';   // semana 21 a 27/12
const DOMINGO = '2026-12-27T20:00:00-03:00';
const BLOCK = { fr: 'frances', zh: 'mandarim' };
const DIAS_TODOS = { mon: true, tue: true, wed: true, thu: true, fri: true, sat: true, sun: true };

// Linhas do banco por cenário: { 'AAAA-MM-DD': [nLicoes, revisao] }
function linhas(map, curso){
  const o = {};
  Object.keys(map).forEach(d => { const [n, rev] = map[d]; o[curso + '|' + d] = { lesson_keys: Array.from({ length: n }, (_, i) => `A1-1/l${d.slice(-2)}-${i}`), review_done: !!rev, goal: 2 }; });
  return o;
}
const SEMANA_BASE = { '2026-12-21': [2, true], '2026-12-22': [1, false] };      // seg completo, ter parcial
const RITMO = { '2026-12-14': [2, true], '2026-12-15': [2, true], '2026-12-16': [1, true], '2026-12-18': [2, true], '2026-12-21': [2, true], '2026-12-22': [1, false] };
const SETE = {}; ['21', '22', '23', '24', '25', '26', '27'].forEach(d => { SETE['2026-12-' + d] = [2, true]; });

const STUB = (spec) => `(function(){
  window.__SPEC = ${JSON.stringify(spec)};
  window.__rpc = []; window.__revisao = false;
  const banco = JSON.parse(localStorage.getItem('__banco_teste') || 'null') || window.__SPEC.banco || {};
  const semanas = JSON.parse(localStorage.getItem('__semanas_teste') || '{}');
  window.__BANCO = banco;
  function grava(){ localStorage.setItem('__banco_teste', JSON.stringify(banco)); localStorage.setItem('__semanas_teste', JSON.stringify(semanas)); }
  function junta(a, b){ const k = Array.from(new Set([].concat(a.lesson_keys||[], b.lesson_keys||[]))).sort();
    return { lesson_keys: k, review_done: !!(a.review_done||b.review_done), goal: Math.max(a.goal||0, b.goal||0) }; }
  function row(){ const S = window.__SPEC; const first = (typeof UNITS !== 'undefined' && UNITS[0]) ? UNITS[0].id : 1;
    const log = {}; Object.keys(S.banco || {}).forEach(k => { log[k.split('|')[1]] = 3; });
    const b = { unitProgress: { [first]: { unlocked: true, started: true, completed: false, lessonIdx: 0, lessonMisses: {} } }, xp: 100,
      streak: 3, bestStreak: 6, lastStudyDay: S.hoje, activityLog: log, welcome: { a: '2026-10-01', b: '2026-10-01' }, studyGoal: S.goal };
    return { _meta: { uiLanguage: S.lang }, [S.blockKey]: b }; }
  const mk = (table) => { let single = false, op = 'select'; const f = []; const b = new Proxy({}, { get(_, p){
      if (p === 'then') return (ok, ko) => {
        let data = single ? null : [];
        if (table === 'progress' && op === 'upsert') return Promise.resolve({ data: null, error: null }).then(ok, ko);
        if (table === 'progress' && single) data = { data: row() };
        const c = (f.find(x => x[0] === 'course_key')||[])[1];
        if (table === 'daily_goal_days') data = Object.keys(banco).filter(k => k.startsWith(c + '|')).map(k => Object.assign({ day: k.split('|')[1] }, banco[k]));
        if (table === 'goal_week_celebrations') data = semanas[c] ? { week_start: semanas[c] } : null;
        return Promise.resolve({ data, error: null }).then(ok, ko);
      };
      if (p === 'maybeSingle' || p === 'single') return () => { single = true; return b; };
      if (p === 'upsert') return () => { op = 'upsert'; return b; };
      if (p === 'eq' || p === 'gte') return (c, v) => { f.push([c, v]); return b; };
      return () => b; } }); return b; };
  const user = { id: 'u-mj', email: 'teste@exemplo.invalid', user_metadata: { full_name: 'Teste' }, created_at: window.__SPEC.criada };
  const client = { auth: { getSession: async () => ({ data: { session: { user, access_token: 'x' } } }), getUser: async () => ({ data: { user } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe(){} } } }), signOut: async () => ({}), updateUser: async () => ({ data: {}, error: null }) },
    from: (t) => mk(t), channel: () => ({ on(){ return this; }, subscribe(){ return this; } }), removeChannel(){},
    storage: { from: () => ({ getPublicUrl: () => ({ data: { publicUrl: '' } }) }) }, functions: { invoke: async () => ({ data: null, error: null }) },
    rpc: async (name, a) => {
      if (name === 'record_daily_goal'){ window.__rpc.push(name); const k = a.p_course_key + '|' + a.p_day;
        banco[k] = junta(banco[k] || {}, { lesson_keys: a.p_lesson_keys, review_done: a.p_review, goal: a.p_goal }); grava();
        return { data: Object.assign({ day: a.p_day, course_key: a.p_course_key }, banco[k]), error: null }; }
      if (name === 'claim_goal_week'){ window.__rpc.push(name); const c = a.p_course_key;
        if (semanas[c] && semanas[c] >= a.p_week_start) return { data: false, error: null };
        semanas[c] = a.p_week_start; grava(); return { data: true, error: null }; }
      return { data: null, error: null }; } };
  window.supabase = { createClient: () => client };
})();`;

let pass = 0, fail = 0;
function check(label, cond, extra) { if (cond) pass++; else { fail++; console.log('  FALHOU:', label, extra !== undefined ? JSON.stringify(extra) : ''); } }

const GOAL = { dailyLessonsGoal: 2, objective: 'travel', levels: ['A1'], days: DIAS_TODOS, notifications: false };
const SEM_META = { dailyLessonsGoal: 0, objective: null, levels: [], days: {}, notifications: false };

async function abrir(browser, base, app, o){
  o = Object.assign({ lang: 'pt-BR', width: 1280, theme: 'light', now: QUARTA, mapa: SEMANA_BASE, goal: GOAL, novidadeVista: true, reduced: false, criada: '2026-12-01T10:00:00Z' }, o);
  const mobile = o.width < 600;
  const ctx = await browser.newContext({ viewport: { width: o.width, height: mobile ? 900 : 900 }, serviceWorkers: 'block', locale: o.lang, timezoneId: 'America/Sao_Paulo',
    reducedMotion: o.reduced ? 'reduce' : 'no-preference', colorScheme: o.theme === 'dark' ? 'dark' : 'light', deviceScaleFactor: SHOTS ? 2 : 1, hasTouch: mobile, isMobile: mobile });
  await ctx.addInitScript(({ lang, theme, vista }) => { try {
    localStorage.setItem('ui-language', lang); localStorage.setItem('ui-language-gate', lang); sessionStorage.setItem('age-ack-later', '1');
    localStorage.setItem('theme', theme); localStorage.setItem('app-theme', theme);
    if (vista) localStorage.setItem('novidades-vistas:u-mj', JSON.stringify(['minha-jornada-2026-12', 'meta-licao-revisao-2026-12']));
  } catch (e) {} }, { lang: o.lang, theme: o.theme, vista: o.novidadeVista });
  const page = await ctx.newPage();
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await page.clock.setFixedTime(new Date(o.now));
  await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
  const blockKey = o.lang === 'en' ? BLOCK[app] + '@en' : BLOCK[app];
  const goal = o.goal.levels && o.goal.levels.length ? Object.assign({}, o.goal, { levels: [app === 'zh' ? 'HSK1' : 'A1'] }) : o.goal; // nível do curso
  const spec = { blockKey, lang: o.lang, hoje: o.now.slice(0, 10), goal, banco: linhas(o.mapa, blockKey), criada: o.criada };
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase|\/shared\/vendor\/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: STUB(spec) }));
  await page.goto(`${base}/${app}/index.html`);
  await page.waitForFunction(() => typeof CURRENT_USER !== 'undefined' && CURRENT_USER && CURRENT_USER.id && progressLoadedOk, null, { timeout: 25000 });
  // Sem cartões para revisar, o site já conta (e grava) a revisão de hoje como feita ao abrir (regra de 2026-12-04, correta). Para o teste
  // escolher o estado de hoje, troca a regra e apaga só o registro de HOJE (banco imitado, memória e fila do aparelho).
  await page.evaluate(({ theme, hojeDia }) => {
    document.documentElement.setAttribute('data-theme', theme); dailyReviewDoneForGoal = () => !!window.__revisao;
    // Opção A (2026-12-24): a tela lê a revisão efetiva e a fila vazia separadas; o teste escolhe a revisão por __revisao e a fila nunca está vazia aqui.
    dailyReviewEffective = () => !!window.__revisao; dailyNothingToReview = () => false;
    const T = MetaDiaria._teste, c = T.cursoAtual();
    delete window.__BANCO[c + '|' + hojeDia]; localStorage.setItem('__banco_teste', JSON.stringify(window.__BANCO));
    localStorage.removeItem(T.chaveFila(CURRENT_USER.id, c));
    T.zerar();
    return MetaDiaria.carregar();
  }, { theme: o.theme, hojeDia: o.now.slice(0, 10) });
  await page.waitForTimeout(500);
  return { ctx, page, errs, o, blockKey };
}

// Hoje: n lições contadas para a meta (chaves publicadas) e a revisão feita ou não.
async function hoje(page, n, revisao){
  await page.evaluate(({ n, revisao }) => {
    ensureDailyBucket();
    STATE.daily.lessonsForGoal = n;
    STATE.daily.goalCountedLessonKeys = Array.from({ length: n }, (_, i) => 'A1-1/hoje-' + i);
    window.__revisao = revisao;
  }, { n, revisao });
}
async function abrirMetas(page){
  await page.evaluate(() => { switchTab('goals'); renderGoalsView(); });
  await page.waitForTimeout(350);
}
const info = (page) => page.evaluate(() => {
  const q = (s) => document.querySelector('#study-plan-card ' + s);
  const txt = (s) => q(s) ? q(s).innerText.replace(/\s+/g, ' ').trim() : null;
  const card = document.getElementById('study-plan-card');
  const dias = [...document.querySelectorAll('#study-plan-card .mj-dia')].map(li => ({
    estado: (li.className.match(/is-(completo|parcial|vazio|estudo|futuro)/) || [])[1], hoje: li.classList.contains('is-today'),
    btn: !!li.querySelector('button[data-mj-dia]'), dia: li.querySelector('[data-mj-dia]') ? li.querySelector('[data-mj-dia]').dataset.mjDia : null,
    label: li.querySelector('.mj-dlabel').innerText, aria: li.querySelector('button') ? li.querySelector('button').getAttribute('aria-label') : '' }));
  const est = q('[data-mj-estimativa]');
  // texto cortado: qualquer peça do cartão mais larga que a caixa onde está
  const cortes = [...card.querySelectorAll('.mj-bloco *, .mj-estimativa, .study-plan-sub, .study-plan-title')].filter(e => !e.classList.contains('sr-only') && e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible').map(e => e.className);
  const fora = [...card.querySelectorAll('*')].filter(e => { const r = e.getBoundingClientRect(), c = card.getBoundingClientRect(); return r.width > 0 && (r.right > c.right + 1 || r.left < c.left - 1); }).map(e => e.className).slice(0, 5);
  const cta = q('[data-mj-acao]') || q('#study-plan-cta-btn');
  return {
    titulo: txt('.study-plan-title'), sub: txt('.study-plan-sub'),
    status: q('.mj-status') ? { cls: q('.mj-status').className, text: txt('.mj-status') } : null,
    etapas: txt('.mj-etapas-num'), barra: q('.mj-barra') ? q('.mj-barra').getAttribute('aria-valuenow') + '/' + q('.mj-barra').getAttribute('aria-valuemax') : null,
    cta: cta ? { acao: cta.dataset.mjAcao || cta.id, text: cta.innerText.trim(), h: Math.round(cta.getBoundingClientRect().height) } : null,
    feito: txt('.mj-feito'), dias, legenda: [...document.querySelectorAll('#study-plan-card .mj-legenda li')].map(l => l.className),
    anel: txt('.mj-anel-num'), anelRotulo: txt('.mj-anel-rotulo'), frase: txt('.mj-frase'), perfeita: !!q('[data-mj-perfeita]'), perfeitaAgora: !!q('.mj-perfeita-agora'),
    estimativa: est ? { text: est.innerText.replace(/\s+/g, ' ').trim(), h: est.getBoundingClientRect().height } : null,
    temHoje: !!q('.mj-hoje'), parcialEmAlgumLugar: !!q('.is-parcial'), resumoDia: txt('.mj-dia-resumo'),
    texto: card.innerText.replace(/\s+/g, ' '), cortes, fora,
    overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    confete: document.querySelectorAll('#confetti-layer .confetti-piece').length,
    estrutura: [...card.querySelectorAll('[class*="mj-"]')].map(e => e.tagName + '.' + [...e.classList].filter(c => c.startsWith('mj-')).sort().join('.')).join('|'),
  };
});
async function shot(page, nome){
  if (!SHOTS) return;
  // Cartão inteiro (página toda), sem as peças fixas da tela por cima: a barra de baixo e a marca @prof.brune. Esconder só a barra
  // deixava a marca, que no celular fica ATRÁS da barra, aparecendo em cima do calendário na foto (não na tela real; ver marcaNaoCobre).
  const r = await page.evaluate(() => {
    document.querySelectorAll('.bottom-nav, footer.app-footer').forEach(e => { e.dataset.mjOculto = e.style.visibility; e.style.visibility = 'hidden'; });
    const c = document.getElementById('study-plan-card'); const b = c.getBoundingClientRect();
    return { x: 0, y: Math.max(0, b.top + window.scrollY - 16), h: b.height + 32 };
  });
  const vp = page.viewportSize();
  await page.screenshot({ path: path.join(SHOTS, nome + '.png'), fullPage: true, clip: { x: 0, y: r.y, width: vp.width, height: r.h } });
  await page.evaluate(() => document.querySelectorAll('[data-mj-oculto]').forEach(e => { e.style.visibility = e.dataset.mjOculto; delete e.dataset.mjOculto; }));
}

const T = {
  'pt-BR': { titulo: 'Minha jornada de aprendizado', dias: 'seg,ter,qua,qui,sex,sáb,dom', etapas13: '1 de 3 etapas', etapas23: '2 de 3 etapas', etapas03: '0 de 3 etapas',
    ctaLicao: 'Continuar a lição →', ctaRevisao: 'Fazer minha revisão →', feito: 'Meta de hoje completa', prazo: 'Prazo do plano', est: 'Estimativa', semMetaCta: 'Defina sua meta diária →',
    resumoSeg: '2 lições · revisão ✓', perfeita: 'Semana perfeita!' },
  en: { titulo: 'My learning journey', dias: 'Mon,Tue,Wed,Thu,Fri,Sat,Sun', etapas13: '1 of 3 steps', etapas23: '2 of 3 steps', etapas03: '0 of 3 steps',
    ctaLicao: null, ctaRevisao: null, feito: null, prazo: 'Plan deadline', est: 'Estimate', semMetaCta: null, resumoSeg: null, perfeita: null },
};
const PT_WORDS = /\b(lição|lições|revisão|etapas|semana|hoje|Prazo|Estimativa|dias de estudo|completa|Toque)\b/;

async function estados(browser, base, app, lang){
  const tag = `${app}/${lang}`, E = T[lang];
  const { ctx, page, errs } = await abrir(browser, base, app, { lang });
  await hoje(page, 1, false); await abrirMetas(page);
  let s = await info(page);
  check(`${tag}: título "${E.titulo}"`, s.titulo === E.titulo, s.titulo);
  check(`${tag}: prazo do plano com o rótulo junto da data`, s.sub && s.sub.startsWith(E.prazo), s.sub);
  check(`${tag}: data no formato natural (${lang === 'en' ? '"February 7, 2027"' : '"7 de fevereiro de 2027"'})`, lang === 'en' ? /[A-Z][a-z]+ \d{1,2}, \d{4}/.test(s.sub) : /\d{1,2} de [a-zç]+ de \d{4}/.test(s.sub), s.sub);
  check(`${tag}: semana de segunda a domingo`, s.dias.map(d => d.label).join() === E.dias && s.dias[0].dia === '2026-12-21', s.dias.map(d => d.label));
  check(`${tag}: seg completo, ter parcial, qua = hoje parcial, qui a dom futuros sem botão`, s.dias.map(d => d.estado).join() === 'completo,parcial,parcial,futuro,futuro,futuro,futuro'
    && s.dias[2].hoje && s.dias.slice(3).every(d => !d.btn) && s.dias.slice(0, 3).every(d => d.btn), s.dias);
  check(`${tag}: em andamento: "${E.etapas13}", barra 1/3`, s.etapas === E.etapas13 && s.barra === '1/3' && /is-em-andamento/.test(s.status.cls), [s.etapas, s.barra, s.status]);
  check(`${tag}: botão leva à próxima etapa (lição antes da revisão)`, s.cta && s.cta.acao === 'licao' && (!E.ctaLicao || s.cta.text === E.ctaLicao), s.cta);
  check(`${tag}: semana: 1 dia completo de 7`, s.anel === '1', s.anel);
  check(`${tag}: estimativa ausente (só 3 dias de estudo) e sem espaço vazio`, s.estimativa === null && !/Estimativa|Estimate/.test(s.texto), s.estimativa);
  check(`${tag}: legenda com os 3 estados`, s.legenda.join() === 'is-completo,is-parcial,is-vazio', s.legenda);
  if (lang === 'en') check(`${tag}: nada em português`, !PT_WORDS.test(s.texto), s.texto.match(PT_WORDS));
  // toque no dia
  await page.click('#study-plan-card [data-mj-dia="2026-12-21"]'); await page.waitForTimeout(150);
  s = await info(page);
  check(`${tag}: toque na segunda mostra o resumo do dia`, (!E.resumoSeg || (s.resumoDia || '').includes(E.resumoSeg)) && await page.getAttribute('#study-plan-card [data-mj-dia="2026-12-21"]', 'aria-pressed') === 'true', s.resumoDia);
  await page.click('#study-plan-card [data-mj-dia="2026-12-21"]'); await page.waitForTimeout(150);
  check(`${tag}: segundo toque fecha o resumo`, await page.getAttribute('#study-plan-card [data-mj-dia="2026-12-21"]', 'aria-pressed') === 'false');
  if (lang === 'pt-BR') await shot(page, `${app}-em-andamento`);

  // lições feitas, revisão não: botão da revisão
  await hoje(page, 2, false); await abrirMetas(page); s = await info(page);
  check(`${tag}: lições feitas: "${E.etapas23}" e botão da revisão`, s.etapas === E.etapas23 && s.cta && s.cta.acao === 'revisao' && (!E.ctaRevisao || s.cta.text === E.ctaRevisao), [s.etapas, s.cta]);
  await page.click('#study-plan-card [data-mj-acao="revisao"]'); await page.waitForTimeout(300);
  check(`${tag}: botão da revisão abre a Revisão`, await page.evaluate(() => document.getElementById('app').dataset.activeTab) === 'review');

  // concluída
  await hoje(page, 2, true); await abrirMetas(page); s = await info(page);
  check(`${tag}: concluída: sem botão, "${E.feito || 'done'}", hoje verde`, !s.cta && s.feito && (!E.feito || s.feito.includes(E.feito)) && s.dias[2].estado === 'completo' && /is-concluida/.test(s.status.cls), [s.feito, s.cta, s.dias[2]]);
  check(`${tag}: semana: 2 dias completos`, s.anel === '2', s.anel);
  if (lang === 'pt-BR') await shot(page, `${app}-concluida`);

  // não iniciada
  await hoje(page, 0, false); await abrirMetas(page); s = await info(page);
  check(`${tag}: não iniciada: "${E.etapas03}" e botão da lição`, s.etapas === E.etapas03 && s.cta && s.cta.acao === 'licao' && !/is-em-andamento|is-concluida/.test(s.status.cls) && s.dias[2].estado === 'vazio', [s.etapas, s.status, s.dias[2]]);
  if (lang === 'pt-BR') await shot(page, `${app}-nao-iniciada`);
  await page.click('#study-plan-card [data-mj-acao="licao"]'); await page.waitForTimeout(400);
  check(`${tag}: botão da lição leva à trilha`, await page.evaluate(() => document.getElementById('app').dataset.activeTab) === 'path');
  check(`${tag}: sem erro de página`, errs.length === 0, errs);
  const estrutura = s.estrutura;
  await ctx.close();
  return estrutura;
}

async function estimativa(browser, base, app){
  const { ctx, page } = await abrir(browser, base, app, { mapa: RITMO });
  await hoje(page, 1, false); await abrirMetas(page);
  const s = await info(page);
  check(`${app}: estimativa aparece com 7 dias de estudo nos últimos 14, com o rótulo junto`, s.estimativa && /^estimativa/i.test(s.estimativa.text) && /\d{4}|dezembro|janeiro|prazo/.test(s.estimativa.text), s.estimativa);
  await shot(page, `${app}-com-estimativa`);
  await ctx.close();
}

async function semMeta(browser, base, app){
  const { ctx, page, errs } = await abrir(browser, base, app, { goal: SEM_META });
  await hoje(page, 1, false); await abrirMetas(page);
  const s = await info(page);
  check(`${app}: sem meta: nada de meta de hoje, nada amarelo, nada de "incompleta"`, !s.temHoje && !s.parcialEmAlgumLugar && !/incomplet|parcial|não iniciada/i.test(s.texto), s.texto.slice(0, 200));
  check(`${app}: sem meta: dias com estudo em verde (seg, ter e hoje) e legenda de 2 estados`, s.dias.slice(0, 3).every(d => d.estado === 'estudo') && s.legenda.join() === 'is-estudo,is-vazio', [s.dias.map(d => d.estado), s.legenda]);
  check(`${app}: sem meta: sem estimativa e sem frase de meta`, s.estimativa === null && s.frase === null);
  check(`${app}: sem meta: botão "${T['pt-BR'].semMetaCta}" abre o plano`, s.cta && s.cta.text === T['pt-BR'].semMetaCta, s.cta);
  await shot(page, `${app}-sem-meta`);
  await page.click('#study-plan-cta-btn'); await page.waitForTimeout(300);
  check(`${app}: sem meta: o botão abre a janela do plano`, await page.evaluate(() => getComputedStyle(document.getElementById('study-plan-modal')).display !== 'none'));
  check(`${app}: sem meta: sem erro de página`, errs.length === 0, errs);
  await ctx.close();
}

async function seteDias(browser, base, app){
  for (const reduced of [false, true]){
    const tag = `${app}/7-7${reduced ? '/movimento-reduzido' : ''}`;
    const { ctx, page } = await abrir(browser, base, app, { now: DOMINGO, mapa: SETE, reduced });
    await hoje(page, 2, true);
    await page.evaluate(() => { window.__confetes = 0; const o = spawnConfetti; spawnConfetti = function(){ window.__confetes++; return o.apply(this, arguments); }; });
    await abrirMetas(page); await page.waitForTimeout(400);
    let s = await info(page);
    const conf = await page.evaluate(() => window.__confetes);
    check(`${tag}: 7 de 7: faixa "Semana perfeita!" uma vez só, comemoração na hora`, s.anel === '7' && s.perfeita && s.perfeitaAgora && s.frase === null && (s.texto.match(/Semana perfeita/g) || []).length === 1, [s.anel, s.frase, s.perfeitaAgora]);
    check(`${tag}: pediu a reserva da semana 1 vez`, (await page.evaluate(() => window.__rpc.filter(n => n === 'claim_goal_week').length)) === 1);
    check(`${tag}: confete ${reduced ? 'NÃO desenhado (movimento reduzido)' : 'desenhado'}`, conf === 1 && (reduced ? s.confete === 0 : s.confete > 0), [conf, s.confete]);
    if (!reduced) await shot(page, `${app}-semana-perfeita`);
    // abrir de novo a aba: não comemora de novo
    await page.evaluate(() => switchTab('path')); await abrirMetas(page); await page.waitForTimeout(300);
    s = await info(page);
    check(`${tag}: voltar para a aba não comemora de novo`, (await page.evaluate(() => window.__confetes)) === 1 && !s.perfeitaAgora && s.perfeita);
    // recarregar (outro aparelho / outro dia): o banco já tem a reserva, não comemora
    await page.reload(); await page.waitForFunction(() => typeof CURRENT_USER !== 'undefined' && CURRENT_USER && progressLoadedOk, null, { timeout: 25000 });
    await page.evaluate(() => { dailyReviewDoneForGoal = () => true; window.__confetes = 0; const o = spawnConfetti; spawnConfetti = function(){ window.__confetes++; return o.apply(this, arguments); }; });
    await hoje(page, 2, true); await page.waitForTimeout(400); await abrirMetas(page); await page.waitForTimeout(400);
    s = await info(page);
    check(`${tag}: depois de recarregar, a semana já comemorada não comemora`, (await page.evaluate(() => window.__confetes)) === 0 && s.perfeita && !s.perfeitaAgora, [s.perfeitaAgora]);
    await ctx.close();
  }
}

async function novidade(browser, base, app){
  const { ctx, page } = await abrir(browser, base, app, { novidadeVista: false });
  await page.evaluate(() => localStorage.setItem('novidades-vistas:u-mj', JSON.stringify(['meta-licao-revisao-2026-12'])));
  await hoje(page, 1, false); await abrirMetas(page);
  await page.waitForSelector('#novidades-overlay', { timeout: 4000 }).catch(() => {});
  const aberta = await page.evaluate(() => { const o = document.getElementById('novidades-overlay'); return o ? o.innerText.replace(/\s+/g, ' ') : ''; });
  check(`${app}: janela de novidades abre na aba Metas`, /Sua aba Metas ficou nova/.test(aberta), aberta.slice(0, 120));
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${app}-novidade.png`) }); // a janela inteira, por cima da tela
  await page.evaluate(() => { const b = [...document.querySelectorAll('#novidades-overlay button')].find(x => /Entendi|Got it/.test(x.innerText)); if (b) b.click(); });
  await page.waitForTimeout(400);
  await page.evaluate(() => switchTab('path')); await abrirMetas(page); await page.waitForTimeout(1500);
  check(`${app}: janela de novidades não volta`, !(await page.$('#novidades-overlay')));
  await ctx.close();
  // conta criada depois da mudança: não vê
  const nova = await abrir(browser, base, app, { novidadeVista: false, criada: '2026-12-24T10:00:00Z', now: '2026-12-24T11:00:00-03:00' });
  await abrirMetas(nova.page); await nova.page.waitForTimeout(1500);
  check(`${app}: conta nova não vê a janela de novidades`, !(await nova.page.$('#novidades-overlay')));
  await nova.ctx.close();
}

async function telaBaixa(browser, base, app){
  const { ctx, page } = await abrir(browser, base, app, { width: 375 });
  await page.setViewportSize({ width: 375, height: 600 });
  await page.tap('#streak-btn'); await page.waitForTimeout(450);
  const r = await page.evaluate(() => { const p = document.getElementById('streak-pop'), c = p.querySelector('.tpop-clip'); const b = p.getBoundingClientRect();
    c.scrollTop = c.scrollHeight; const a = p.querySelector('[data-tpop-action]'); const ar = a ? a.getBoundingClientRect() : null;
    return { bottom: b.bottom, vh: innerHeight, rola: c.scrollHeight > c.clientHeight, acao: ar ? ar.bottom <= innerHeight && ar.top >= 0 : false }; });
  check(`${app}/375x600: janela do 🔥 não passa do fim da tela e rola por dentro até "Chamar amigos"`, r.bottom <= r.vh && r.rola && r.acao, r);
  await ctx.close();
}

// Marca @prof.brune (rodapé fixo, canto de baixo à direita): onde ela APARECE (é a peça de cima no seu ponto), não pode cobrir nada do
// cartão. No celular fica atrás da barra de baixo; em tablet e computador fica livre. Rola a página inteira em cada tamanho.
async function marcaNaoCobre(browser, base, app){
  for (const [w, h] of [[375, 667], [440, 956], [768, 1024], [1024, 768], [1280, 800]]){
    const { ctx, page } = await abrir(browser, base, app, { width: w });
    await page.setViewportSize({ width: w, height: h });
    await hoje(page, 1, false); await abrirMetas(page);
    const r = await page.evaluate(async () => {
      const img = document.querySelector('footer.app-footer img'); const cobre = new Set(); let vezesVisivel = 0;
      // A marca deixa o toque passar (pointer-events:none) e o elementFromPoint ignora peças assim: só durante a conferência ela fica "tocável".
      const rodape = document.querySelector('footer.app-footer'); rodape.style.pointerEvents = 'auto'; img.style.pointerEvents = 'auto';
      const alvos = [...document.querySelectorAll('#study-plan-card .mj-dia, #study-plan-card button, #study-plan-card .mj-legenda, #study-plan-card .mj-dia-resumo, #study-plan-card .mj-etapa, #study-plan-card .mj-anel-texto, #study-plan-card .mj-estimativa, #study-plan-card .mj-status')];
      for (let y = 0; y <= document.documentElement.scrollHeight - innerHeight; y += 16){
        window.scrollTo(0, y); await new Promise(res => requestAnimationFrame(res));
        const f = img.getBoundingClientRect(); if (!f.width) continue;
        const pontos = [[f.left + 4, f.top + 4], [f.right - 4, f.top + 4], [f.left + f.width / 2, f.top + f.height / 2], [f.left + 4, f.bottom - 4], [f.right - 4, f.bottom - 4]];
        if (!pontos.some(([x, yy]) => { const e = document.elementFromPoint(x, yy); return e && e.closest('footer.app-footer'); })) continue; // escondida atrás de outra peça
        vezesVisivel++;
        alvos.forEach(a => { const b = a.getBoundingClientRect(); if (b.width && !(b.right <= f.left || b.left >= f.right || b.bottom <= f.top || b.top >= f.bottom)) cobre.add(a.className.split(' ')[0] || a.tagName); });
      }
      rodape.style.pointerEvents = ''; img.style.pointerEvents = '';
      const nav = document.querySelector('.bottom-nav');
      return { cobre: [...cobre], vezesVisivel, comBarra: !!(nav && nav.getBoundingClientRect().height && getComputedStyle(nav).display !== 'none') };
    });
    check(`${app}/${w}x${h}: a marca @prof.brune nunca cobre nada do cartão`, r.cobre.length === 0, r);
    if (!r.comBarra) check(`${app}/${w}x${h}: a conferência enxergou a marca (sem barra de baixo ela aparece)`, r.vezesVisivel > 0, r);
    await ctx.close();
  }
}

async function telas(browser, base, app){
  for (const width of [320, 375, 390, 440, 1280]) for (const theme of ['light', 'dark']){
    const tag = `${app}/${width}/${theme}`;
    const { ctx, page } = await abrir(browser, base, app, { width, theme, mapa: RITMO });
    await hoje(page, 1, false); await abrirMetas(page);
    const s = await info(page);
    check(`${tag}: sem rolagem lateral`, !s.overflow);
    check(`${tag}: nada sai do cartão nem fica cortado`, s.fora.length === 0 && s.cortes.length === 0, [s.fora, s.cortes]);
    if (width < 600) check(`${tag}: botão com 44px ou mais`, s.cta && s.cta.h >= 44, s.cta);
    // cores por token: botão = marca, verde do completo = sucesso
    const cores = await page.evaluate(() => {
      const tok = (v) => { const d = document.createElement('div'); d.style.background = 'var(' + v + ')'; d.style.color = 'var(' + v + ')'; document.body.appendChild(d); const c = getComputedStyle(d).backgroundColor; d.remove(); return c; };
      const cta = document.querySelector('#study-plan-card [data-mj-acao]'); const dot = document.querySelector('#study-plan-card .mj-dia.is-completo .mj-dot');
      return { cta: cta && getComputedStyle(cta).backgroundColor, ctaTxt: cta && getComputedStyle(cta).color, marca: tok('--brand-fill'), naMarca: tok('--on-brand-fill'), dot: dot && getComputedStyle(dot).backgroundColor, ok: tok('--success-fill') };
    });
    check(`${tag}: botão na cor da marca com o texto da marca; verde do completo = --success-fill`, cores.cta === cores.marca && cores.ctaTxt === cores.naMarca && cores.dot === cores.ok, cores);
    const nome = { 375: 'iphone-se', 440: 'iphone-16-pro-max', 1280: 'computador' }[width];
    if (nome) await shot(page, `${app}-${nome}-${theme === 'dark' ? 'escuro' : 'claro'}`);
    if (nome && SHOTS){
      // janela do 🔥 na mesma tela
      if (width < 600) await page.tap('#streak-btn'); else await page.click('#streak-btn');
      await page.waitForTimeout(450);
      const r = await page.evaluate(() => { const p = document.getElementById('streak-pop'); return p && !p.hidden ? p.getBoundingClientRect().toJSON() : null; });
      const vp = page.viewportSize();
      if (r) await page.screenshot({ path: path.join(SHOTS, `${app}-${nome}-${theme === 'dark' ? 'escuro' : 'claro'}-sequencia.png`), clip: { x: 0, y: 0, width: vp.width, height: Math.min(Math.ceil(r.bottom) + 24, vp.height) } });
    }
    await ctx.close();
  }
}

// ---------- dias sem estudo e contraste da etiqueta "Em andamento" (pedido da dona, 2026-12-24; achados G1 e M1 da auditoria final) ----------
// Sábado 26/12: seg completo, ter parcial, qua/qui/sex PASSADOS sem estudo, sáb = hoje sem estudo, dom futuro. Todo dia sem estudo é
// tracejado (passado, hoje e futuro); hoje mantém o anel extra. Etiqueta "Em andamento" com texto >= 4,5:1 nos dois temas.
const SABADO = '2026-12-26T11:00:00-03:00';
async function semEstudoEContraste(browser, base, app){
  for (const theme of ['light', 'dark']){
    const tag = `${app}/${theme}/sem-estudo`, tema = theme === 'dark' ? 'escuro' : 'claro';
    const { ctx, page, errs } = await abrir(browser, base, app, { theme, now: SABADO });
    await hoje(page, 0, false); await abrirMetas(page);
    const s = await info(page);
    check(`${tag}: seg completo, ter parcial, qua/qui/sex sem estudo, sáb (hoje) sem estudo, dom futuro`, s.dias.map(d => d.estado).join() === 'completo,parcial,vazio,vazio,vazio,vazio,futuro' && s.dias[5].hoje, s.dias.map(d => d.estado));
    const v = await page.evaluate(() => {
      const lum = (c) => { const v = c.match(/[\d.]+/g).slice(0, 3).map(Number).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
      const contraste = (a, b) => { const x = lum(a), y = lum(b); return +((Math.max(x, y) + .05) / (Math.min(x, y) + .05)).toFixed(2); };
      const fundoDe = (el) => { el = el.parentElement; while (el){ const b = getComputedStyle(el).backgroundColor; if (b && !/rgba\(0, 0, 0, 0\)|transparent/.test(b)) return b; el = el.parentElement; } return 'rgb(255, 255, 255)'; };
      const px = (c, fundo) => { const cv = document.createElement('canvas').getContext('2d'); cv.fillStyle = fundo; cv.fillRect(0, 0, 1, 1); cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const x = cv.getImageData(0, 0, 1, 1).data; return `rgb(${x[0]}, ${x[1]}, ${x[2]})`; };
      const dots = [...document.querySelectorAll('#study-plan-card .mj-semana .mj-dot')];
      const info = dots.map(d => { const f = px(fundoDe(d), 'rgb(255, 255, 255)'); return { estilo: getComputedStyle(d).borderTopStyle, contraste: contraste(px(getComputedStyle(d).borderTopColor, f), f), anel: getComputedStyle(d).boxShadow !== 'none' }; });
      const leg = document.querySelector('#study-plan-card .mj-legenda li.is-vazio .mj-dot');
      return { info, legenda: leg ? getComputedStyle(leg).borderTopStyle : null };
    });
    const semEstudo = v.info.filter((_, i) => i >= 2);
    check(`${tag}: todo dia sem estudo é tracejado (passados, hoje e futuro)`, semEstudo.every(d => d.estilo === 'dashed'), v.info.map(d => d.estilo));
    check(`${tag}: completo e parcial continuam com borda contínua`, v.info[0].estilo === 'solid' && v.info[1].estilo === 'solid', v.info.slice(0, 2));
    check(`${tag}: tracejado se destaca do fundo (>= 3:1) nos dias passados e no futuro`, semEstudo.every(d => d.contraste >= 3), semEstudo.map(d => d.contraste));
    check(`${tag}: hoje mantém o anel extra (e só hoje)`, v.info[5].anel && v.info.filter(d => d.anel).length === 1, v.info.map(d => d.anel));
    check(`${tag}: legenda "Não iniciado" tracejada`, v.legenda === 'dashed', v.legenda);
    await shot(page, `${app}-dias-sem-estudo-${tema}`);
    // M1: etiqueta "Em andamento" (1 lição de 2) com texto >= 4,5:1
    await hoje(page, 1, false); await abrirMetas(page);
    const et = await page.evaluate(() => {
      const lum = (c) => { const v = c.match(/[\d.]+/g).slice(0, 3).map(Number).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
      const e = document.querySelector('#study-plan-card .mj-status.is-em-andamento'); if (!e) return null;
      const cs = getComputedStyle(e), a = lum(cs.color), b = lum(cs.backgroundColor);
      return { cor: cs.color, fundo: cs.backgroundColor, tamanho: cs.fontSize, contraste: +((Math.max(a, b) + .05) / (Math.min(a, b) + .05)).toFixed(2) };
    });
    check(`${tag}: etiqueta "Em andamento" com contraste >= 4,5:1 (texto de 12 px)`, et && et.contraste >= 4.5, et);
    check(`${tag}: etiqueta mantém o amarelo do parcial (#C9973A)`, et && et.fundo === 'rgb(201, 151, 58)', et);
    console.log(`  ${tag}: etiqueta ${et && et.cor} sobre ${et && et.fundo} = ${et && et.contraste}:1; tracejado ${semEstudo.map(d => d.contraste).join('/')}:1`);
    await shot(page, `${app}-em-andamento-${tema}`);
    check(`${tag}: sem erro de página`, errs.length === 0, errs);
    await ctx.close();
  }
}

(async () => {
  await new Promise(r => server.listen(0, r));
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch();
  try {
    const estr = {};
    for (const app of ['fr', 'zh']){
      estr[app] = await estados(browser, base, app, 'pt-BR');
      console.log(`${app}/pt-BR: ok até aqui (${pass} ok, ${fail} falhas)`);
      await estados(browser, base, app, 'en');
      await estimativa(browser, base, app);
      await semMeta(browser, base, app);
      await seteDias(browser, base, app);
      await novidade(browser, base, app);
      await telaBaixa(browser, base, app);
      await marcaNaoCobre(browser, base, app);
      await telas(browser, base, app);
      await semEstudoEContraste(browser, base, app);
      console.log(`${app}: ok até aqui (${pass} ok, ${fail} falhas)`);
    }
    check('fr e zh com a mesma estrutura no cartão', estr.fr === estr.zh, [estr.fr.length, estr.zh.length]);
  } catch (e) { fail++; console.log('  ERRO:', e && e.stack || e); }
  await browser.close(); server.close();
  console.log(`metas-jornada (navegador): ${pass}/${pass + fail} ${fail ? 'COM FALHAS' : 'ok'}`);
  process.exit(fail ? 1 : 0);
})();
