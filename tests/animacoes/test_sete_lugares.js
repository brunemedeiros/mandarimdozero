// Mais sete lugares de animação (autora, 2026-12-17; prévia "mais 7 lugares para animação", aprovada inteira):
// 1. Meta do dia batida: a barra de lições enche de onde estava, o 🎯 pula, o ✓ carimba e uma luz verde passa (1 vez por dia).
// 2. Missão em dupla cumprida: a bolinha de hoje acende, o "4/4" pula, luz dourada e "Missão cumprida!" sobe (1 vez por missão).
// 3. Figurinha nova no álbum de Expressões: só a que acabou de ser concluída pula, o selo carimba e o sentido aparece.
// 4. Resultado do Ditado: as palavras aparecem num varrido rápido e a nota carimba depois.
// 5. Lição: a alternativa certa pula e solta luz verde SÓ na hora do clique que acertou (errou, pediu a resposta, reabriu: fica só verde).
// 6. Revisão rápida: o placar pula ao somar e o coração perdido incha e apaga.
// 7. "Quase lá!" do Ponto de verificação entra com o quique das outras telas de fim.
// Nos 3 sites (Ditado e Expressões só no fr), com os arquivos de produção e a rede stubada; "menos movimento" desliga tudo;
// sem rolagem de lado no iPhone SE (375 px), no iPhone 16 Pro Max (430 px) e no computador (1280 px). Registro: docs/historico/38-animacoes.md.
// Rodar: node tests/animacoes/test_sete_lugares.js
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
const STUB = /const STUB = `([\s\S]*?)`;/.exec(fs.readFileSync(path.join(__dirname, 'test_playwright.js'), 'utf8'))[1];
let passed = 0, failed = 0;
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x).slice(0, 400) : ''); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));

// Nomes das animações que estão rodando dentro de um elemento (ele e os de dentro).
const NOMES = (sel) => {
  const raiz = document.querySelector(sel); if (!raiz) return null;
  return [...new Set([raiz, ...raiz.querySelectorAll('*')].flatMap(e => e.getAnimations().map(a => a.animationName).filter(Boolean)))].sort();
};
// Palco por cima de tudo, no topo da tela (para o vigia de visibilidade ver o elemento).
const PALCO = (html) => {
  let p = document.getElementById('teste-palco');
  if (!p){ p = document.createElement('div'); p.id = 'teste-palco'; p.style.cssText = 'position:fixed;inset:0 0 auto 0;z-index:99999;background:var(--paper);padding:12px;'; document.body.append(p); }
  p.innerHTML = html; return true;
};

async function abrir(browser, port, site, { reduce = false, largura = 375 } = {}){
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: largura, height: 800 }, reducedMotion: reduce ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase|\/shared\/vendor\/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await page.addInitScript(() => { try { sessionStorage.setItem('guest_mode', '1'); localStorage.setItem('ui-language', 'pt-BR'); } catch (e) {} });
  await page.addInitScript(`window.PALCO = ${PALCO}; window.NOMES = ${NOMES};`);
  await page.goto(`http://127.0.0.1:${port}/${site}/index.html`);
  await page.waitForFunction(() => typeof STATE !== 'undefined' && typeof movMetaDoDia === 'function' && typeof renderDailyGoalChip === 'function', null, { timeout: 20000 });
  await sleep(300);
  return { ctx, page, errors };
}

async function site(browser, port, s, { reduce = false, largura = 375 } = {}){
  const { ctx, page, errors } = await abrir(browser, port, s, { reduce, largura });
  const tag = `${s}${reduce ? ' (menos movimento)' : ''}${largura !== 375 ? ' ' + largura + 'px' : ''}`;
  const sobra = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

  // ---------- 1. Meta do dia ----------
  await page.evaluate(() => {
    localStorage.removeItem('mov-meta-batida');
    switchTab('path');
    const chip = document.getElementById('daily-goal-chip');
    document.getElementById('teste-palco')?.remove();
    const p = document.createElement('div'); p.id = 'teste-palco'; p.style.cssText = 'position:fixed;inset:0 0 auto 0;z-index:99999;background:var(--paper);padding:12px;';
    document.body.append(p); p.append(chip); // o quadro de verdade, posto no topo da tela
    window.dailyReviewDoneForGoal = () => true;
    STATE.studyGoal.dailyLessonsGoal = 2; ensureDailyBucket(); STATE.daily.lessonsForGoal = 1;
    renderDailyGoalChip();
    STATE.daily.lessonsForGoal = 2;
    renderDailyGoalChip();
  });
  await sleep(120);
  const m0 = await page.evaluate(() => ({ c: document.getElementById('daily-goal-chip').classList.contains('mov-meta-batida'),
    de: document.getElementById('daily-goal-chip').style.getPropertyValue('--mov-de'), n: NOMES('#daily-goal-chip'),
    dia: localStorage.getItem('mov-meta-batida') }));
  if (reduce){
    check(`${tag}: meta, menos movimento: nada anima`, !m0.c && !m0.n.length, m0);
  } else {
    check(`${tag}: meta batida: barra enche a partir de 50%`, m0.c && m0.de === '50%' && m0.n.includes('mov-meta-encher'), m0);
    check(`${tag}: meta batida: luz verde, 🎯 pula e ✓ carimba`, ['mov-luz-verde', 'mov-pula', 'mov-check-carimbo'].every(x => m0.n.includes(x)), m0.n);
    check(`${tag}: meta batida: guarda o dia (uma vez por dia)`, /^\d{4}-\d\d-\d\d$/.test(m0.dia || ''), m0.dia);
    check(`${tag}: meta batida: sem rolagem de lado`, await sobra() <= 0);
    await sleep(1800);
    await page.evaluate(() => renderDailyGoalChip());
    await sleep(80);
    const m1 = await page.evaluate(() => NOMES('#daily-goal-chip'));
    check(`${tag}: meta batida: desenhar de novo no mesmo dia não repete`, m1.length === 0, m1);
  }

  // ---------- 2. Missão em dupla ----------
  await page.evaluate(() => {
    localStorage.removeItem('mov-dupla-cumprida');
    PALCO('<div id="friends-duo"></div>');
    const hoje = todayStr();
    const ini = new Date(); ini.setDate(ini.getDate() - ((ini.getDay() + 6) % 7));
    const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const dias = []; for (let i = 0; i < 7 && dias.length < 4; i++){ const d = new Date(ini); d.setDate(ini.getDate() + i); dias.push(iso(d)); }
    if (!dias.includes(hoje)) dias[3] = hoje;
    FRIENDS_STATE.mission = { id: 'm-teste', kind: 'days', goal_days: 4, week_start: iso(ini), start_day: iso(ini), today: hoje,
      my_days: dias, partner_days: dias, completed_at: hoje, partner: { user_id: 'p1', display_name: 'Carla Dias' } };
    friendsRefreshDuoMissionCard();
  });
  await sleep(120);
  const d0 = await page.evaluate(() => ({ c: !!document.querySelector('.friends-duo-card.mov-dupla-ok'), n: NOMES('#friends-duo'),
    k: localStorage.getItem('mov-dupla-cumprida') }));
  if (reduce) check(`${tag}: dupla, menos movimento: nada anima`, !d0.c && !d0.n.length, d0);
  else {
    check(`${tag}: dupla cumprida: luz dourada, bolinha acende, 4/4 pula e "Missão cumprida!" sobe`,
      d0.c && ['mov-luz-ouro', 'mov-estalo', 'mov-pula', 'mov-entrar'].every(x => d0.n.includes(x)), d0);
    check(`${tag}: dupla cumprida: guarda a missão (uma vez por missão)`, d0.k === 'm-teste', d0.k);
    await sleep(1800);
    await page.evaluate(() => friendsRefreshDuoMissionCard());
    await sleep(80);
    const d1 = await page.evaluate(() => NOMES('#friends-duo'));
    check(`${tag}: dupla cumprida: desenhar de novo não repete`, d1.length === 0, d1);
    // Missão ainda não cumprida: nada
    await page.evaluate(() => { localStorage.removeItem('mov-dupla-cumprida'); FRIENDS_STATE.mission.completed_at = null; FRIENDS_STATE.mission.my_days = FRIENDS_STATE.mission.my_days.slice(0, 2); friendsRefreshDuoMissionCard(); });
    await sleep(80);
    check(`${tag}: dupla em andamento: nada anima`, (await page.evaluate(() => NOMES('#friends-duo'))).length === 0);
  }

  // ---------- 3. Figurinha nova (só fr: as Expressões existem só lá) ----------
  if (s === 'fr'){
    await page.evaluate(() => {
      PALCO(`<div class="challenges-cards" id="teste-album">${[1, 2].map(i => `<div class="expr-card-wrap"><button class="challenge-card expr-card completed" data-challenge-id="e${i}">
        <span class="expr-card-seal">Concluído</span><span class="challenge-card-expr">avoir le cafard</span><span class="expr-card-meaning">Estar na fossa.</span></button></div>`).join('')}</div>`);
      movFigurinhaNova(document.getElementById('teste-album'), 'e2');
    });
    await sleep(120);
    const a0 = await page.evaluate(() => ({ n1: NOMES('#teste-album .expr-card-wrap:nth-child(1)'), n2: NOMES('#teste-album .expr-card-wrap:nth-child(2)') }));
    if (reduce) check(`${tag}: figurinha, menos movimento: nada anima`, !a0.n2.length, a0);
    else {
      check(`${tag}: figurinha nova: só a que acabou de ser concluída se mexe`, !a0.n1.length && ['mov-figurinha', 'mov-check-carimbo', 'mov-entrar', 'mov-luz-ouro'].every(x => a0.n2.includes(x)), a0);
      check(`${tag}: figurinha nova: sem rolagem de lado`, await sobra() <= 0);
    }
    const fonte = fs.readFileSync(path.join(ROOT, 'shared/desafios-telas.js'), 'utf8');
    check(`${tag}: figurinha nova: o "Concluir" do álbum chama movFigurinhaNova só na 1ª conclusão de uma Expressão`,
      /const figurinhaNova = c\.type === 'expression' && !isChallengeCompleted\(c\.id\)/.test(fonte) && /renderChallengesList\(currentChallengesCategory\);\s*\n\s*if \(figurinhaNova && typeof movFigurinhaNova === 'function'\) movFigurinhaNova\(/.test(fonte));

    // ---------- 4. Ditado ----------
    await page.evaluate(() => PALCO(`<div class="dictation-result"><div class="dictation-result-text">${Array.from({ length: 40 }, (_, i) => `<span class="dictation-word">mot${i}</span>`).join(' ')}</div>
      <div class="dictation-result-summary"><div class="dictation-score-badge">81</div></div></div>`));
    await sleep(60);
    const t0 = await page.evaluate(() => ({ i: [...document.querySelectorAll('.dictation-result-text > span')].map(e => e.style.getPropertyValue('--mov-i')),
      n: NOMES('#teste-palco'), badge: document.querySelector('.dictation-score-badge').getAnimations().map(a => a.animationName + ':' + a.effect.getTiming().delay) }));
    if (reduce) check(`${tag}: ditado, menos movimento: nada anima`, !t0.n.length, t0.n);
    else {
      check(`${tag}: ditado: cada palavra ganha a sua vez (as 30 primeiras esperam)`, t0.i[0] === '0' && t0.i[5] === '5' && t0.i[39] === '30', t0.i);
      check(`${tag}: ditado: palavras surgem e a nota carimba depois de uma cena`, t0.n.includes('mov-surgir') && t0.badge.join() === 'mov-check-carimbo:1200', t0);
    }
  }

  // ---------- 5. Alternativa certa (só na hora do clique que acertou; P-182, 2026-12-17) ----------
  // As opções respondem como na lição (revealCorrectVisual de shared/core/licao-exercicios.js): a certa é a 2ª.
  const opcoes = (extra, jaRespondida) => `<div class="exercise-wrap">${extra || ''}<div class="exercise-options">
    ${['a', 'b', 'c'].map((x, i) => `<button class="exercise-option${jaRespondida ? ' disabled' + (i === 1 ? ' correct' : '') : ''}" data-idx="${i}">${x}</button>`).join('')}</div></div>`;
  const montar = (extra, jaRespondida) => page.evaluate(([h]) => {
    PALCO(h);
    const w = document.querySelector('#teste-palco .exercise-wrap');
    w.addEventListener('click', (e) => { const b = e.target.closest('.exercise-option'); if (!b || b.classList.contains('disabled')) return;
      w.querySelectorAll('.exercise-option').forEach((o, i) => { o.classList.add('disabled'); if (i === 1) o.classList.add('correct'); else if (o === b) o.classList.add('incorrect'); }); });
  }, [opcoes(extra, jaRespondida)]);
  const anim = () => page.evaluate(() => document.querySelector('#teste-palco .exercise-option[data-idx="1"]').getAnimations().map(a => a.animationName).filter(Boolean)); // sem as transições de cor
  const clica = async (i) => { await page.evaluate((i) => document.querySelectorAll('#teste-palco .exercise-option')[i].click(), i); await sleep(40); };
  await montar(''); await clica(1); const c1 = await anim();
  if (reduce) check(`${tag}: acertou, menos movimento: nada anima`, !c1.length, c1);
  else {
    check(`${tag}: acertou: a certa pula e solta luz verde`, c1.join() === 'mov-acertou,mov-luz-verde', c1);
    await clica(1); check(`${tag}: acertou: tocar de novo na certa não repete`, await page.evaluate(() => document.querySelector('#teste-palco .exercise-option[data-idx="1"]').dataset.movAcertou === '1'));
    await sleep(1350);
    const fim = await page.evaluate(() => document.querySelector('#teste-palco .exercise-option[data-idx="1"]').className);
    check(`${tag}: acertou: a marca sai no fim da cena`, !/mov-acertou/.test(fim) && /correct/.test(fim), fim);
    await page.evaluate(() => { const w = document.querySelector('#teste-palco .exercise-wrap'); w.style.display = 'none'; void w.offsetWidth; w.style.display = ''; });
    await sleep(40); const c4 = await anim(); check(`${tag}: tela já respondida que some e volta não anima de novo`, !c4.length, c4);
    await montar('errou'); await clica(0); const c2 = await anim(); check(`${tag}: errou: a certa só fica verde (sem pulo)`, !c2.length, c2);
    await montar('<div class="inline-hint-block"></div>'); await clica(1); const c3 = await anim(); check(`${tag}: pediu a resposta ("Não sei"): a certa só fica verde`, !c3.length, c3);
    await montar('', true); await sleep(40); const c5 = await anim(); check(`${tag}: reabrir uma questão já respondida não anima`, !c5.length, c5);
    // P-188 (revisão diária, 2026-12-21): na questão reaberta as opções estão desativadas; tocar nelas (na certa ou numa errada) não acende a luz
    await clica(0); const c6 = await anim(); check(`${tag}: reaberta: tocar numa opção desativada não anima`, !c6.length, c6);
    await clica(1); const c7 = await anim(); check(`${tag}: reaberta: tocar na certa desativada não anima`, !c7.length, c7);
  }

  // ---------- 6. Revisão rápida ----------
  const rapida = (estado) => page.evaluate((st) => {
    const el = document.getElementById('teste-palco');
    el.innerHTML = `<div class="speed-header"><div class="speed-hearts">${[0, 1, 2].map(i => `<span class="${i < st.hearts ? '' : 'heart-lost'}">❤️</span>`).join('')}</div><div class="speed-score">${st.score} pts</div></div>`;
    movPlacarRapido(el, st);
    return { placar: el.querySelector('.speed-score').getAnimations().map(a => a.animationName), coracoes: [...el.querySelectorAll('.speed-hearts > span')].map(c => c.getAnimations().map(a => a.animationName).join('')) };
  }, estado);
  await page.evaluate(() => PALCO(''));
  const r0 = await rapida({ session: 7, score: 40, hearts: 3 });
  check(`${tag}: revisão rápida: 1ª questão da sessão fica parada`, !r0.placar.length && r0.coracoes.every(c => !c), r0);
  const r1 = await rapida({ session: 7, score: 50, hearts: 3 });
  if (reduce) check(`${tag}: revisão rápida, menos movimento: nada anima`, !r1.placar.length, r1);
  else {
    check(`${tag}: revisão rápida: somou pontos, o placar pula`, r1.placar.join() === 'mov-pula' && r1.coracoes.every(c => !c), r1);
    const r2 = await rapida({ session: 7, score: 50, hearts: 2 });
    check(`${tag}: revisão rápida: errou, só o coração que acabou de se perder incha e apaga`, !r2.placar.length && r2.coracoes.join('|') === '||mov-coracao-perdido', r2);
    const r3 = await rapida({ session: 8, score: 0, hearts: 3 });
    check(`${tag}: revisão rápida: sessão nova recomeça sem animar`, !r3.placar.length && r3.coracoes.every(c => !c), r3);
  }

  // ---------- 7. "Quase lá!" ----------
  const q = await page.evaluate(() => {
    PALCO('<div id="teste-quase"></div><button id="teste-next"></button>');
    renderModuleCompleteScreen(document.getElementById('teste-quase'), document.getElementById('teste-next'),
      { passed: false, title: 'x', subtitle: 'Primeiros contatos', units: [], scorePct: 50, passThreshold: 70 });
    const lc = document.querySelector('#teste-quase .lesson-complete'), ic = lc.querySelector('.lesson-complete-icon');
    return { cls: lc.className + ' / ' + ic.className, a: lc.getAnimations().map(a => a.animationName).concat(ic.getAnimations().map(a => a.animationName)) };
  });
  check(`${tag}: "Quase lá!": tem o quique e o estouro das outras telas de fim`, /tier-bounce/.test(q.cls) && /tier-pop/.test(q.cls), q.cls);
  if (reduce) check(`${tag}: "Quase lá!", menos movimento: nada anima`, !q.a.length, q.a);
  else check(`${tag}: "Quase lá!": quica e o 💪 estoura`, q.a.includes('lessonCompleteBounce') && q.a.includes('iconPopIn'), q.a);

  check(`${tag}: sem erros na página`, errors.length === 0, errors);
  await ctx.close();
}

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const browser = await chromium.launch();
  try {
    for (const s of ['fr', 'zh', 'pt']) await site(browser, port, s);
    await site(browser, port, 'fr', { largura: 430 });  // iPhone 16 Pro Max
    await site(browser, port, 'fr', { largura: 1280 }); // computador
    await site(browser, port, 'fr', { reduce: true });
  } finally { await browser.close(); server.close(); }
  console.log(`\nRESULTADO: ${passed}/${passed + failed}`);
  process.exit(failed ? 1 : 0);
})();
