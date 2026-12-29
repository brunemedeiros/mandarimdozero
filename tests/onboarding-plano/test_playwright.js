// Plano de estudo na entrada (decisões da autora, 2026-12-04; docs/onboarding-plano-entrada.md):
//  - conta nova de curso com trilha (fr, zh) passa por "O que mais te trava...", "Quanto tempo por dia..." e "Seu plano está pronto!"
//    depois de "Você já sabe algo..."; o curso sem trilha (pt) pula; "Pular" segue sem plano; Voltar funciona; inglês sem português;
//  - o app grava a meta (lições + revisão) e a trava no curso certo, uma vez, sem sobrescrever meta já escolhida, e abre a 1ª lição;
//  - a "Meta de hoje" da aba Estudo mostra lições e revisão (revisão feita = 1 cartão revisado hoje ou nada para hoje);
//  - a 1ª lição citada no plano (registro, firstLesson) é a 1ª unidade do conteúdo de cada site.
// Rodar: node tests/onboarding-plano/test_playwright.js   (SHOTS=dir salva capturas)
const { chromium } = require(require.resolve('playwright', { paths: [process.env.NODE_PATH || '/opt/node22/lib/node_modules'] }));
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.jpg': 'image/jpeg' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
const GATE_STUB = /const GATE_STUB = `([\s\S]*?)`;/.exec(fs.readFileSync(path.join(ROOT, 'tests/login-obrigatorio/test_playwright.js'), 'utf8'))[1];
const APP_STUB = eval(/const STUB = (\(spec\) => `[\s\S]*?`);\n/.exec(fs.readFileSync(path.join(ROOT, 'tests/boas-vindas/test_playwright.js'), 'utf8'))[1]);
const PT_WORDS = /\b(você|Você|lição|lições|Revisão|revisão|Pular|Voltar|minutos|plano|Começar|trava|Meta)\b/;

let passed = 0, failed = 0;
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x) : ''); } };
const shown = (page, id) => page.evaluate((id) => getComputedStyle(document.getElementById(id)).display !== 'none', id);

async function openGate(browser, base, site, theme){
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 }, deviceScaleFactor: SHOTS ? 2 : 1, colorScheme: theme || 'light', locale: site, isMobile: true, hasTouch: true });
  await ctx.addInitScript((s) => { try { localStorage.setItem('ui-language', s); } catch (e) {} }, site);
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase|\/shared\/vendor\/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: GATE_STUB }));
  await page.goto(`${base}/index.html`);
  await page.waitForSelector('#gate-login', { state: 'visible' });
  await page.waitForFunction((s) => getUiLang() === s && document.title.length > 0, site).catch(() => {});
  await page.waitForTimeout(300);
  await page.evaluate(() => { window.__went = null; goToLanguageApp = (id, knows) => { window.__went = [id, !!knows]; }; setCurrentLearningLanguage = async () => {}; });
  return { ctx, page, errors };
}
async function shot(page, name, viewportOnly){
  if (!SHOTS) return;
  // A janela de confirmação de idade (conta nova do stub) cobriria a Meta de hoje: só some na foto.
  if (viewportOnly) await page.evaluate(() => document.querySelectorAll('#age-ack-modal, .mov-fantasma').forEach(e => e.remove()));
  if (viewportOnly) await page.waitForTimeout(300); // confirmação de idade (não é desta mudança) fora da foto, sem o fantasma da saída
  await page.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: !viewportOnly });
}

async function openApp(browser, base, app, site, init, theme){
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: SHOTS ? 2 : 1, serviceWorkers: 'block', colorScheme: theme || 'light', locale: site, hasTouch: true, isMobile: true });
  await ctx.addInitScript(({ site, init }) => { try { localStorage.setItem('ui-language', site); localStorage.setItem('ui-language-gate', site); if (init && !sessionStorage.getItem('__init')){ sessionStorage.setItem('__init', '1'); Object.keys(init).forEach(k => localStorage.setItem(k, init[k])); } } catch (e) {} }, { site, init: init || null });
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase|\/shared\/vendor\/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: APP_STUB({ blocks: {} }) }));
  await page.goto(`${base}/${app}/index.html`);
  await page.waitForFunction(() => CURRENT_USER && CURRENT_USER.id && progressLoadedOk, null, { timeout: 25000 });
  await page.waitForTimeout(1500);
  if (theme === 'dark') await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
  return { ctx, page, errors };
}

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });

  // 1) Entrada: fluxo completo em fr/zh x pt-BR/en
  for (const [lang, site] of [['fr', 'pt-BR'], ['fr', 'en'], ['zh', 'pt-BR'], ['zh', 'en']]){
    const E = site === 'en'; const tag = `${lang}-${site}`;
    for (const theme of SHOTS ? ['light', 'dark'] : ['light']){
      const { ctx, page, errors } = await openGate(browser, base, site, theme);
      await page.evaluate(([l, s]) => finishCoursePick({ id: 'u1' }, l, s), [lang, site]);
      if (lang === 'fr'){
        await page.waitForSelector('#gate-choose-experience', { state: 'visible' });
        await page.click('#gate-exp-beginner-btn');
      }
      await page.waitForSelector('#gate-plan-blocker', { state: 'visible' });
      const s1 = await page.evaluate(() => ({ h: document.getElementById('gate-plan-blocker-title').textContent, step: document.querySelector('#gate-plan-blocker .cad-passo').textContent,
        opts: [...document.querySelectorAll('#gate-plan-blocker [data-blocker] b')].map(b => b.textContent), txt: document.getElementById('gate-plan-blocker').innerText }));
      const langName = lang === 'fr' ? (E ? 'French' : 'francês') : (E ? 'Chinese' : 'chinês');
      check(`${tag}: tela 1 pergunta a trava com o nome do idioma`, s1.h === (E ? `What's holding you back with ${langName}?` : `O que mais te trava no ${langName}?`) && s1.step === (E ? 'Your plan · 1 of 3' : 'Seu plano · 1 de 3') && s1.opts.length === 4, s1);
      if (E) check(`${tag}: tela 1 sem português`, !PT_WORDS.test(s1.txt), (s1.txt.match(PT_WORDS) || [])[0]);
      check(`${tag}: nenhuma ida ao curso ainda`, await page.evaluate(() => window.__went === null));
      if (theme === 'light' || SHOTS) await shot(page, `entrada-${tag}-${theme}-1-trava`);
      await page.click('#gate-plan-blocker [data-blocker="forget"]');
      await page.waitForSelector('#gate-plan-time', { state: 'visible' });
      const s2 = await page.evaluate(() => ({ txt: document.getElementById('gate-plan-time').innerText, opts: [...document.querySelectorAll('#gate-plan-time [data-goal]')].map(b => b.innerText.replace(/\s+/g, ' ').replace(/›/g, '').trim()) }));
      check(`${tag}: tela 2 em lições + revisão`, s2.opts.length === 3 && (E ? /About 5 minutes 1 lesson \+ review per day/.test(s2.opts[0]) : /Uns 5 minutos 1 lição \+ revisão por dia/.test(s2.opts[0])), s2.opts);
      // Pedido da autora (2026-12-09): "Pode mudar depois" não pode parecer mais uma opção: linha solta, sem caixa nem borda.
      const dica = await page.evaluate(() => { const d = document.querySelector('#gate-plan-time .jp-dica'); if (!d) return null; const cs = getComputedStyle(d); return { txt: d.innerText.trim(), borda: cs.borderTopWidth, fundo: cs.backgroundColor, caixas: document.querySelectorAll('#gate-plan-time .jp-bloco').length }; });
      check(`${tag}: tela 2 com a dica solta, sem caixa`, dica && dica.borda === '0px' && dica.fundo === 'rgba(0, 0, 0, 0)' && dica.caixas === 0 && (E ? /You can change this later in Profile > My goals/.test(dica.txt) : /Dá para mudar depois em Perfil > Minhas metas/.test(dica.txt)), dica);
      if (E) check(`${tag}: tela 2 sem português`, !PT_WORDS.test(s2.txt), (s2.txt.match(PT_WORDS) || [])[0]);
      await shot(page, `entrada-${tag}-${theme}-2-tempo`);
      // Voltar da tela 2 volta para a 1, e a 1 continua funcionando
      await page.click('#gate-plan-time [data-plan-back]');
      check(`${tag}: Voltar da tela 2 volta à 1`, await shown(page, 'gate-plan-blocker'));
      await page.click('#gate-plan-blocker [data-blocker="forget"]');
      await page.click('#gate-plan-time [data-goal="2"]');
      await page.waitForSelector('#gate-plan-ready', { state: 'visible' });
      const s3 = await page.evaluate(() => ({ goal: document.getElementById('gate-plan-goal-text').textContent, why: document.getElementById('gate-plan-why-text').textContent,
        first: document.getElementById('gate-plan-first-text').textContent, txt: document.getElementById('gate-plan-ready').innerText,
        scroll: document.documentElement.scrollWidth <= window.innerWidth }));
      check(`${tag}: tela 3 com a meta, a resposta à trava e a 1ª lição`, s3.goal === (E ? '2 lessons + review (about 10 minutes)' : '2 lições + revisão (uns 10 minutos)')
        && s3.why === (E ? 'Review brings each word back on the right day, before you forget it.' : 'A Revisão traz cada palavra de volta no dia certo, antes de você esquecer.')
        && s3.first === (E ? 'Greeting and saying goodbye' : 'Cumprimentar e se despedir') && s3.scroll, s3);
      if (E) check(`${tag}: tela 3 sem português`, !PT_WORDS.test(s3.txt), (s3.txt.match(PT_WORDS) || [])[0]);
      check(`${tag}: sem travessão nem "pra"`, !/—|--|\bpra\b/.test(s1.txt + s2.txt + s3.txt));
      await shot(page, `entrada-${tag}-${theme}-3-plano`);
      await page.click('#gate-plan-start');
      await page.waitForFunction(() => window.__went);
      const out = await page.evaluate(() => ({ went: window.__went, plan: JSON.parse(localStorage.getItem('onboarding-plan') || 'null') }));
      check(`${tag}: "Começar" vai ao curso e guarda o plano para o app`, out.went[0] === lang && out.went[1] === false && out.plan && out.plan.appKey === (lang === 'fr' ? 'frances' : 'mandarim')
        && out.plan.goal === 2 && out.plan.blocker === 'forget' && out.plan.startLesson === true && Math.abs(Date.now() - out.plan.at) < 60000, out);
      check(`${tag}: sem erros de página`, errors.length === 0, errors);
      await ctx.close();
    }
  }

  // 2) Pular: segue sem plano; trocar o idioma do site no meio repinta as telas
  {
    const { ctx, page, errors } = await openGate(browser, base, 'pt-BR');
    await page.evaluate(() => finishCoursePick({ id: 'u1' }, 'zh', 'pt-BR'));
    await page.waitForSelector('#gate-plan-blocker', { state: 'visible' });
    await page.click('#gate-plan-skip');
    await page.waitForFunction(() => window.__went);
    const sk = await page.evaluate(() => ({ went: window.__went[0], p: JSON.parse(localStorage.getItem('onboarding-plan') || 'null') }));
    check('Pular: vai ao curso só com a marca de que pulou (sem meta nem trava)', sk.went === 'zh' && sk.p && sk.p.appKey === 'mandarim'
      && sk.p.skipped === true && sk.p.startLesson === false && sk.p.goal === undefined && sk.p.blocker === undefined, sk);
    check('Pular: sem erros', errors.length === 0, errors);
    await ctx.close();
  }
  // 3) Curso sem trilha (pt, só inglês): pula as telas
  {
    const { ctx, page, errors } = await openGate(browser, base, 'en');
    await page.evaluate(() => finishCoursePick({ id: 'u1' }, 'pt', 'en'));
    await page.waitForFunction(() => window.__went, null, { timeout: 5000 }).catch(() => {});
    const r = await page.evaluate(() => ({ went: window.__went, plan: localStorage.getItem('onboarding-plan'), shown: getComputedStyle(document.getElementById('gate-plan-blocker')).display !== 'none' }));
    check('pt (sem trilha): vai direto ao curso, sem as telas do plano', r.went && r.went[0] === 'pt' && !r.shown && r.plan === null, r);
    check('pt: sem erros', errors.length === 0, errors);
    await ctx.close();
  }

  // 4) App: o plano vira a meta do curso, abre a 1ª lição; Meta de hoje com lição e revisão; 1ª lição do registro = conteúdo
  for (const [app, appKey] of [['fr', 'frances'], ['zh', 'mandarim']]){
    for (const site of ['pt-BR', 'en']){
      const tag = `${app}-${site}`;
      const plan = JSON.stringify({ appKey, goal: 2, blocker: 'forget', startLesson: true, at: Date.now() });
      const { ctx, page, errors } = await openApp(browser, base, app, site, { 'onboarding-plan': plan });
      const r = await page.evaluate(() => ({ goal: STATE.studyGoal.dailyLessonsGoal, blocker: STATE.studyGoal.blocker, left: localStorage.getItem('onboarding-plan'),
        lesson: !!document.querySelector('#step-content') && getComputedStyle(document.getElementById('step-content')).display !== 'none' && document.getElementById('step-content').innerText.trim().length > 0,
        first: UNITS[0].title, reg: LanguageRegistry.courseStatus(APP_KEY, getUiLang()).firstLesson }));
      check(`${tag}: o plano vira a meta (2 lições) com a trava e sai do aparelho`, r.goal === 2 && r.blocker === 'forget' && r.left === null, r);
      check(`${tag}: "Começar a primeira lição" abre a lição`, r.lesson, r);
      check(`${tag}: a 1ª lição do plano é a 1ª unidade do conteúdo`, r.first === r.reg, r);
      check(`${tag}: sem erros de página`, errors.length === 0, errors);
      await ctx.close();
    }
  }
  for (const theme of ['light', 'dark']){
    for (const [app, site] of [['fr', 'pt-BR'], ['fr', 'en'], ['zh', 'pt-BR'], ['zh', 'en']]){
      const tag = `${app}-${site}-${theme}`; const E = site === 'en';
      const { ctx, page, errors } = await openApp(browser, base, app, site, null, theme);
      // meta 1 lição; conta nova sem cartões: "nada para revisar hoje". Opção A da dona (2026-12-24): sem lição, a fila vazia ainda
      // não conta (só abrir o site não é estudo); depois de 1 lição ela conta (caso logo abaixo do de cartões).
      await page.evaluate(() => { STATE.studyGoal.dailyLessonsGoal = 1; switchTab('path'); renderDailyGoalChip(); document.getElementById('daily-goal-chip').scrollIntoView({ block: 'center' }); });
      const chip = () => page.evaluate(() => { const c = document.getElementById('daily-goal-chip'); return { vis: getComputedStyle(c).display !== 'none', done: c.classList.contains('done'), txt: c.innerText.replace(/\s+/g, ' ').trim(), aria: c.getAttribute('aria-label'),
        parts: [...c.querySelectorAll('.daily-goal-chip-part')].map(p => p.dataset.part + ':' + p.classList.contains('ok')) }; });
      let c = await chip();
      check(`${tag}: Meta de hoje com Lição 0/1 e Revisão "nada para revisar hoje" (sem lição ainda não conta)`, c.vis && c.parts.join() === 'lesson:false,review:false' && !c.done
        && (E ? /Today's goal 📘 Lesson 0\/1 🔁 Review none today/.test(c.txt) && /review nothing to review today/.test(c.aria) : /Meta de hoje 📘 Lição 0\/1 🔁 Revisão nada hoje/.test(c.txt) && /revisão nada para revisar hoje/.test(c.aria)), c);
      check(`${tag}: "nada hoje" cabe no chip sem cortar`, await page.evaluate(() => { const v = document.querySelector('#daily-goal-chip [data-part="review"] .daily-goal-chip-part-label'); return v.scrollWidth <= v.clientWidth + 1; }));
      await page.waitForTimeout(400); await shot(page, `estudo-${tag}-nada-para-revisar`, true);
      // com 1 lição e a fila vazia: a revisão conta e a meta de 1 lição fica completa
      await page.evaluate(() => { ensureDailyBucket(); window.__lic0 = STATE.daily.lessonsForGoal; STATE.daily.lessonsForGoal = 1; renderDailyGoalChip(); });
      c = await chip();
      check(`${tag}: 1 lição + nada para revisar = meta de 1 lição completa`, c.parts.join() === 'lesson:true,review:true' && c.done, c);
      await page.evaluate(() => { STATE.daily.lessonsForGoal = window.__lic0; renderDailyGoalChip(); });
      // com cartão novo para hoje: revisão a fazer
      await page.evaluate(() => { window.__qOrig = getStudyQueue; getStudyQueue = () => [{ id: 'x' }]; renderDailyGoalChip(); });
      c = await chip();
      check(`${tag}: com cartão para hoje, Revisão a fazer`, c.parts.join() === 'lesson:false,review:false' && (E ? /Review to do/.test(c.txt) : /Revisão a fazer/.test(c.txt)) && (E ? /review to do/.test(c.aria) : /revisão a fazer/.test(c.aria)), c);
      await page.waitForTimeout(400); await shot(page, `estudo-${tag}-a-fazer`, true);
      // lição feita, revisão a fazer
      await page.evaluate(() => { ensureDailyBucket(); STATE.daily.lessonsForGoal = 1; renderDailyGoalChip(); });
      c = await chip();
      check(`${tag}: lição feita, revisão a fazer: ainda não está completa`, c.parts.join() === 'lesson:true,review:false' && !c.done && /1\/1 ✓/.test(c.txt), c);
      await page.waitForTimeout(400); await shot(page, `estudo-${tag}-licao-feita`, true);
      // 1 cartão revisado hoje: completa
      await page.evaluate(() => { STATE.daily.reviewsDone = 1; renderDailyGoalChip(); });
      c = await chip();
      check(`${tag}: com 1 cartão revisado hoje, meta completa`, c.parts.join() === 'lesson:true,review:true' && c.done, c);
      await page.waitForTimeout(400); await shot(page, `estudo-${tag}-completa`, true);
      check(`${tag}: Meta de hoje sem rolagem horizontal`, await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
      if (E) check(`${tag}: Meta de hoje sem português`, !PT_WORDS.test(c.txt + ' ' + c.aria), c);
      await page.evaluate(() => { getStudyQueue = window.__qOrig; });
      check(`${tag}: sem erros`, errors.length === 0, errors);
      await ctx.close();
    }
  }
  // 5) Não sobrescreve meta já escolhida; plano de outro curso fica para ele; plano velho é jogado fora
  {
    const plan = (o) => JSON.stringify(Object.assign({ appKey: 'frances', goal: 3, blocker: 'time', startLesson: true, at: Date.now() }, o));
    let { ctx, page } = await openApp(browser, base, 'zh', 'pt-BR', { 'onboarding-plan': plan({}) });
    check('plano de outro curso (fr) fica no aparelho quando o zh abre', await page.evaluate(() => STATE.studyGoal.dailyLessonsGoal === 0 && JSON.parse(localStorage.getItem('onboarding-plan')).appKey === 'frances'));
    await ctx.close();
    ({ ctx, page } = await openApp(browser, base, 'fr', 'pt-BR', { 'onboarding-plan': plan({ at: Date.now() - 4 * 86400000 }) }));
    check('plano com mais de 3 dias é jogado fora sem gravar', await page.evaluate(() => STATE.studyGoal.dailyLessonsGoal === 0 && localStorage.getItem('onboarding-plan') === null));
    await ctx.close();
    ({ ctx, page } = await openApp(browser, base, 'fr', 'pt-BR', { 'onboarding-plan': plan({}) }));
    await page.evaluate(() => { STATE.studyGoal.dailyLessonsGoal = 1; localStorage.setItem('onboarding-plan', JSON.stringify({ appKey: 'frances', goal: 3, blocker: 'time', at: Date.now() })); applyOnboardingPlan(); });
    check('meta já escolhida não é trocada pelo plano', await page.evaluate(() => STATE.studyGoal.dailyLessonsGoal === 1 && localStorage.getItem('onboarding-plan') === null));
    await ctx.close();
  }
  // 5b) Pular (2026-12-12): o app grava só blocker:'skip', sem meta, sem abrir lição; não mexe em quem já tem meta ou resposta
  for (const [app, appKey] of [['fr', 'frances'], ['zh', 'mandarim']]){
    const skip = JSON.stringify({ appKey, skipped: true, startLesson: false, at: Date.now() });
    let { ctx, page, errors } = await openApp(browser, base, app, 'pt-BR', { 'onboarding-plan': skip });
    const r = await page.evaluate(() => ({ goal: STATE.studyGoal.dailyLessonsGoal, blocker: STATE.studyGoal.blocker, left: localStorage.getItem('onboarding-plan'),
      lesson: !!document.querySelector('#step-content') && getComputedStyle(document.getElementById('step-content')).display !== 'none' && document.getElementById('step-content').innerText.trim().length > 0 }));
    check(`${app}: Pular grava blocker 'skip', sem meta, sem abrir lição e sai do aparelho`, r.goal === 0 && r.blocker === 'skip' && r.left === null && !r.lesson, r);
    check(`${app}: Pular sem erros`, errors.length === 0, errors);
    await page.evaluate(k => { STATE.studyGoal.blocker = 'speak'; localStorage.setItem('onboarding-plan', JSON.stringify({ appKey: k, skipped: true, at: Date.now() })); applyOnboardingPlan(); }, appKey);
    check(`${app}: Pular não apaga uma resposta já gravada`, await page.evaluate(() => STATE.studyGoal.blocker === 'speak'));
    await page.evaluate(k => { STATE.studyGoal.blocker = ''; STATE.studyGoal.dailyLessonsGoal = 2; localStorage.setItem('onboarding-plan', JSON.stringify({ appKey: k, skipped: true, at: Date.now() })); applyOnboardingPlan(); }, appKey);
    check(`${app}: Pular não marca quem já tem meta`, await page.evaluate(() => STATE.studyGoal.blocker === '' && STATE.studyGoal.dailyLessonsGoal === 2));
    await ctx.close();
  }
  // 6) Minhas metas: as faixas falam em lição + revisão
  {
    const { ctx, page } = await openApp(browser, base, 'fr', 'pt-BR');
    const tiers = await page.evaluate(() => dailyLessonTiers().map(x => x.desc));
    check('Minhas metas: "1 lição + revisão por dia"...', tiers.join('|') === '1 lição + revisão por dia|2 lições + revisão por dia|3+ lições + revisão por dia', tiers);
    await ctx.close();
  }

  await browser.close(); server.close();
  console.log(`onboarding-plano: ${passed}/${passed + failed} ok`);
  process.exit(failed ? 1 : 0);
})();
