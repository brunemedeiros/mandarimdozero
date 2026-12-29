// Animações aprovadas pela autora em 2026-12-29 (prévia 2 e respostas):
// S. "Some e sobe" ao passar de pergunta na lição, no Ponto de verificação, no Hanzi e na Revisão rápida: a pergunta respondida
//    some (cópia de desenho, sem id nem name) e as partes da nova sobem em cascata; repintar a mesma pergunta não anima.
// R. Revisão rápida: pausa de 0,7 s depois do acerto e 1,2 s depois do erro.
// B. Barra de baixo (celular) e abas do topo (computador): o destaque e a tela deslizam (opção B); sem rolagem de lado.
// A. Menus de abas: famílias novas no padrão completo (Configurações, data-abas) e filtros só com o destaque.
// T. Troca de curso pela bandeira: tela na cor do curso com a frase curta no idioma do destino, mesma medida nas duas páginas.
// P. Perfil de uma colega: a mesma montagem do seu Perfil (2A). M. Recado da Prof. Brune: a foto carimba e o resto sobe (4A).
// "Menos movimento" desliga tudo. Larguras: 375 (iPhone SE), 430 (16 Pro Max) e 1280. Registro: docs/historico/38-animacoes.md.
// Motor: Chromium; com MOTOR=webkit (e PLAYWRIGHT_BROWSERS_PATH da skill teste-navegador), o Safari.
// Rodar: node tests/animacoes/test_some_sobe_tela_troca.js
const pw = require(require.resolve('playwright', { paths: [process.env.NODE_PATH || '/opt/node22/lib/node_modules'] }));
const motor = process.env.MOTOR === 'webkit' ? pw.webkit : pw.chromium;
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
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x).slice(0, 500) : ''); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function abrir(browser, port, site, { reduce = false, largura = 375, lang = 'pt-BR' } = {}){
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: largura, height: 800 }, reducedMotion: reduce ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', e => errors.push(e.message)); page.on('dialog', d => d.accept());
  await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase|\/shared\/vendor\/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await page.route(/\.mp3(\?|$)/, r => r.abort());
  await page.addInitScript((lg) => { try { sessionStorage.setItem('guest_mode', '1');
    if (!sessionStorage.getItem('teste-lang')){ localStorage.setItem('ui-language', lg); sessionStorage.setItem('teste-lang', '1'); } } catch (e) {} }, lang);
  await page.goto(`http://127.0.0.1:${port}/${site}/index.html`);
  await page.waitForFunction(() => typeof STATE !== 'undefined' && STATE.cards && STATE.cards.length > 0 && typeof movSomeChegar === 'function', null, { timeout: 20000 });
  await page.evaluate(() => { window.showStreakCelebration = () => {}; window.maybeShowStreakCelebration = () => {};
    HTMLMediaElement.prototype.play = function(){ return Promise.resolve(); }; if (window.speechSynthesis) speechSynthesis.speak = () => {}; });
  await sleep(200);
  return { ctx, page, errors };
}
const sobra = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
// Estado do "some e sobe" no lugar indicado: cópias, se a cópia está limpa, a marca no novo e as partes subindo (atraso de cada uma).
const SOME = (sel) => {
  const raiz = document.querySelector(sel);
  const copias = [...document.querySelectorAll('.mov-some-copia')];
  const sobem = raiz ? [...raiz.querySelectorAll('*')].map(e => e.getAnimations().find(a => a.constructor.name === 'Animation' && /translate/.test(JSON.stringify(a.effect.getKeyframes()))))
    .filter(Boolean).map(a => a.effect.getTiming().delay) : [];
  return { copias: copias.length, limpa: copias.every(c => !c.querySelector('[id]:not(svg *), [name]') && !c.id && c.hasAttribute('inert') && c.getAttribute('aria-hidden') === 'true'),
    chega: !!(raiz && (raiz.classList.contains('mov-some-chega') || raiz.querySelector('.mov-some-chega'))), sobem };
};

// ---------- S. Lição ----------
async function licao(browser, port, site, reduce){
  const tag = `[lição ${site}${reduce ? ' calmo' : ''}]`;
  const { ctx, page, errors } = await abrir(browser, port, site, { reduce });
  await page.evaluate(() => { const u = UNITS[0]; openUnitDetail(u.id); const all = buildExerciseSet(u);
    const tf = all.find(e => e.format === 'trueFalse');
    STEP_STATE.exerciseList = [tf, ...all.filter(e => e !== tf)]; STEP_STATE.exerciseUnitId = u.id; STEP_STATE.exerciseIndex = 0; renderExerciseStep(); });
  await sleep(400);
  // Repintar a MESMA pergunta não anima.
  await page.evaluate(() => renderExerciseStep());
  check(`${tag} repintar a mesma pergunta não cria cópia`, (await page.evaluate(SOME, '#step-content')).copias === 0);
  const certo = await page.evaluate(() => String(STEP_STATE.exerciseList[0].answer));
  await page.click(`.tf-option[data-val="${certo}"]`); await sleep(700);
  await page.click('#correct-continue-btn');
  const s1 = await page.evaluate(SOME, '#step-content');
  if (reduce) check(`${tag} menos movimento: a pergunta troca na hora, sem cópia nem cascata`, s1.copias === 0 && !s1.chega && !s1.sobem.some(d => d >= 120), s1);
  else {
    check(`${tag} Continuar: a pergunta respondida vira uma cópia de desenho (sem id, sem name, inerte)`, s1.copias === 1 && s1.limpa, s1);
    check(`${tag} as partes da pergunta nova sobem em cascata (atraso crescendo de 60 em 60 ms a partir de 120)`,
      s1.chega && s1.sobem.length >= 2 && s1.sobem[0] === 120 && s1.sobem[1] === 180, s1);
    check(`${tag} sem rolagem de lado durante a troca`, await sobra(page) <= 0);
    await sleep(900);
    const s2 = await page.evaluate(SOME, '#step-content');
    check(`${tag} depois de ~1 s não sobra cópia nem marca`, s2.copias === 0 && !s2.chega, s2);
  }
  check(`${tag} sem erro na página`, errors.length === 0, errors);
  await ctx.close();
}

// ---------- S. Ponto de verificação (fr: o zh ainda não tem módulos) ----------
async function ponto(browser, port){
  const tag = '[Ponto fr]';
  const { ctx, page, errors } = await abrir(browser, port, 'fr');
  await page.evaluate(() => { const m = trailModules()[0]; switchTab('path'); STEP_STATE.onCheckpoint = m.id; setLessonFocusMode(true);
    document.getElementById('path-list-wrap').style.display = 'none'; document.getElementById('unit-detail-wrap').style.display = 'block';
    CHECKPOINT_STATE.moduleId = m.id; CHECKPOINT_STATE.queue = buildCheckpointQueue(m); CHECKPOINT_STATE.index = 0; CHECKPOINT_STATE.score = 0; renderCheckpointQuizStep(); });
  await sleep(300);
  const resp = await page.evaluate(() => CHECKPOINT_STATE.queue[0].answer);
  await page.fill('#checkpoint-input', String(resp)); await page.click('#checkpoint-verify-btn'); await sleep(500);
  await page.click('#typed-next-btn');
  const s = await page.evaluate(SOME, '#step-content');
  check(`${tag} Continuar: a pergunta respondida some e a nova sobe`, s.copias === 1 && s.limpa && s.chega && s.sobem.length >= 1, s);
  check(`${tag} sem erro na página`, errors.length === 0, errors);
  await ctx.close();
}

// ---------- S. Hanzi (zh) ----------
async function hanzi(browser, port){
  const tag = '[Hanzi zh]';
  const { ctx, page, errors } = await abrir(browser, port, 'zh');
  await page.evaluate(() => { switchTab('hanzi'); openHanziLesson(0); });
  await sleep(500);
  await page.click('#hanzi-next-btn');
  const s = await page.evaluate(SOME, '#hanzi-study-content');
  check(`${tag} próximo passo: o cartão some e o novo sobe`, s.copias === 1 && s.limpa && s.chega, s);
  check(`${tag} sem erro na página`, errors.length === 0, errors);
  await ctx.close();
}

// ---------- S + R. Revisão rápida ----------
async function rapida(browser, port, site){
  const tag = `[Revisão rápida ${site}]`;
  const { ctx, page, errors } = await abrir(browser, port, site);
  await page.evaluate(() => { const rs = window.renderSpeedReview; window.renderSpeedReview = function(){ window.__desenhos = (window.__desenhos || 0) + 1; return rs.apply(this, arguments); };
    window.speedReviewPool = () => projectStudyWordsToA(Object.values(STATE.cards)).slice(0, 12);
    const bo = window.buildSpeedOptions; window.buildSpeedOptions = function(card){ const o = bo.apply(this, arguments); window.__certo = o.indexOf(card); return o; };
    switchTab('review'); openReviewSession('speed'); });
  await sleep(400);
  const opcao = (certo) => page.evaluate((certo) => { const bs = [...document.querySelectorAll('#speed-review-content .speed-option')];
    const i = certo ? window.__certo : (window.__certo === 0 ? 1 : 0); bs[i].click(); return window.__desenhos; }, certo);
  const idx = () => page.evaluate(() => window.__desenhos);
  const i0 = await opcao(true);
  await sleep(550); const a1 = await idx();
  await sleep(400); const a2 = await idx();
  check(`${tag} acerto: a próxima pergunta vem depois de 0,7 s (ainda na mesma aos 0,55 s, na seguinte aos 0,95 s)`, a1 === i0 && a2 === i0 + 1, { i0, a1, a2 });
  const s = await page.evaluate(SOME, '#speed-review-content');
  check(`${tag} a pergunta respondida some e a nova sobe`, s.limpa && s.chega && s.sobem.length >= 2, s);
  await sleep(700);
  const i1 = await opcao(false);
  await sleep(1000); const b1 = await idx();
  await sleep(450); const b2 = await idx();
  check(`${tag} erro: a próxima pergunta vem depois de 1,2 s (ainda na mesma aos 1 s, na seguinte aos 1,45 s)`, b1 === i1 && b2 === i1 + 1, { i1, b1, b2 });
  check(`${tag} sem erro na página`, errors.length === 0, errors);
  await ctx.close();
}

// ---------- B. Barra de baixo e abas do topo ----------
const TELA = () => {
  const copias = [...document.querySelectorAll('.mov-tela-copia')];
  const nova = document.querySelector('.view.active');
  const a = nova && nova.getAnimations().find(x => x.constructor.name === 'Animation');
  const k = a ? a.effect.getKeyframes() : null;
  return { copias: copias.length, limpa: copias.every(c => !c.querySelector('[id], [name]') && !c.id && c.hasAttribute('inert')),
    entra: k ? k[0].transform : null, atraso: a ? a.effect.getTiming().delay : null,
    sai: copias[0] && copias[0].getAnimations()[0] ? copias[0].getAnimations()[0].effect.getKeyframes().slice(-1)[0].transform : null,
    menu: [...document.querySelectorAll('.bottom-nav, .tabs')].filter(m => m.getClientRects().length).map(m => m.className)[0] || '' };
};
async function barra(browser, port, site, largura, reduce){
  const tag = `[barra ${site} ${largura}${reduce ? ' calmo' : ''}]`;
  const { ctx, page, errors } = await abrir(browser, port, site, { largura, reduce });
  await page.evaluate(() => switchTab('path')); await sleep(400);
  // Espera dois quadros depois do toque: a peça monta a troca no quadro seguinte (no WebKit esse quadro demora mais).
  const aba = (t) => page.evaluate((t) => { const b = [...document.querySelectorAll(`.bottom-nav .tab-btn[data-tab="${t}"], .tabs .tab-btn[data-tab="${t}"]`)].find(x => x.getClientRects().length); if (b) b.click();
    return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(!!b)))); }, t);
  if (largura >= 900){
    // Computador: a navegação é o menu lateral, que fica de fora (outra conversa decide); as abas do topo (.tabs) estão escondidas.
    const lateral = await page.evaluate(() => { const b = [...document.querySelectorAll('.sidebar [data-tab="review"], .sidebar-nav [data-tab="review"]')].find(x => x.getClientRects().length); if (b) b.click(); return !!b; });
    const t0 = await page.evaluate(TELA);
    check(`${tag} computador: sem barra de baixo; o menu lateral troca a tela sem o deslize novo`, !(await aba('review')) && t0.copias === 0, { lateral, t0 });
    check(`${tag} sem erro na página`, errors.length === 0, errors);
    return ctx.close();
  }
  await aba('review');
  const t1 = await page.evaluate(TELA);
  const larg1 = await sobra(page);
  if (reduce) check(`${tag} menos movimento: a tela troca na hora`, t1.copias === 0 && !t1.entra, t1);
  else {
    check(`${tag} Estudo -> Revisão: a tela de antes sai para a esquerda (cópia limpa) e a nova entra pela direita`,
      t1.copias === 1 && t1.limpa && t1.sai === 'translateX(-64px)' && t1.entra === 'translateX(64px)' && t1.atraso === 60, t1);
    check(`${tag} sem rolagem de lado durante a troca`, larg1 <= 0, larg1);
    await sleep(700);
    const fim = await page.evaluate(() => ({ copias: document.querySelectorAll('.mov-tela-copia').length, marca: document.querySelectorAll('.mov-tela-chega').length, clip: document.querySelector('.view.active').parentElement.style.overflowX }));
    check(`${tag} depois de 0,5 s não sobra cópia, marca nem recorte`, fim.copias === 0 && fim.marca === 0 && !fim.clip, fim);
    await aba('path');
    const t2 = await page.evaluate(TELA);
    check(`${tag} Revisão -> Estudo: a nova entra pela esquerda`, t2.entra === 'translateX(-64px)' && t2.sai === 'translateX(64px)', t2);
    await sleep(500);
    await page.evaluate(() => { const b = [...document.querySelectorAll('.bottom-nav .tab-btn.active, .tabs .tab-btn.active')].find(x => x.getClientRects().length); b.click(); });
    check(`${tag} tocar na aba já escolhida não anda`, (await page.evaluate(TELA)).copias === 0);
  }
  check(`${tag} sem erro na página`, errors.length === 0, errors);
  await ctx.close();
}

// ---------- A. Menus de abas: Configurações (padrão completo) e filtros (só o destaque) ----------
async function abas(browser, port, site){
  const tag = `[abas ${site}]`;
  const { ctx, page, errors } = await abrir(browser, port, site);
  await page.evaluate(() => { CURRENT_USER = { id: 'u-eu', email: 'aluna@exemplo.com', app_metadata: { provider: 'email' } }; switchTab('settings'); });
  await sleep(700);
  const temCfg = await page.evaluate(() => !!document.querySelector('.cfg-abas [data-settings-section="notifications"]'));
  if (temCfg){
    await page.click('.cfg-abas [data-settings-section="notifications"]');
    const c = await page.evaluate(() => { const m = document.querySelector('.cfg-abas'); return { destaque: !!m.querySelector(':scope > .mov-destaque'), copias: m.parentElement.querySelectorAll(':scope > .mov-aba-copia').length }; });
    check(`${tag} Configurações: o destaque desliza e a seção antiga sai (padrão completo)`, c.destaque && c.copias >= 1, c);
  } else check(`${tag} Configurações tem as abas`, false);
  // Palco: um seletor que só filtra (.p-seg) e um que troca conteúdo (.p-seg[data-abas]), com o mesmo manipulador.
  const r = await page.evaluate(async () => {
    const p = document.createElement('div'); p.id = 'teste-palco'; p.className = 'painel';
    p.style.cssText = 'position:fixed;inset:0;z-index:99999;background:var(--paper);padding:12px;';
    const seg = (extra) => `<div class="p-seg" ${extra} role="group">${['Todos', 'Francês', 'Chinês'].map((n, i) => `<button type="button" aria-pressed="${i === 0}">${n}</button>`).join('')}</div><div class="conteudo">lista ${extra}</div>`;
    p.innerHTML = `<div id="filtro">${seg('')}</div><div id="troca">${seg('data-abas')}</div>`;
    document.body.append(p);
    p.addEventListener('click', e => { const b = e.target.closest('.p-seg > button'); if (!b) return; [...b.parentElement.children].forEach(x => x.setAttribute('aria-pressed', String(x === b))); b.parentElement.nextElementSibling.textContent = b.textContent; });
    const olhar = (id) => { const m = document.querySelector(`#${id} .p-seg`); return { destaque: !!m.querySelector(':scope > .mov-destaque'), copias: m.parentElement.querySelectorAll(':scope > .mov-aba-copia').length }; };
    const quadro = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    document.querySelector('#filtro .p-seg > button:nth-child(3)').click(); await quadro(); const f = olhar('filtro');
    document.querySelector('#troca .p-seg > button:nth-child(3)').click(); await quadro(); const t = olhar('troca');
    return { f, t };
  });
  check(`${tag} filtro (.p-seg): só o destaque desliza, a lista não sai`, r.f.destaque && r.f.copias === 0, r.f);
  check(`${tag} seletor que troca conteúdo (data-abas): destaque e conteúdo`, r.t.destaque && r.t.copias === 1, r.t);
  check(`${tag} sem erro na página`, errors.length === 0, errors);
  await ctx.close();
}

// ---------- T. Troca de curso ----------
// Medidas da tela (frase, barra, cor). A página de origem navega logo: as medidas dela são guardadas no sessionStorage no
// momento em que a frase aparece e lidas depois, na página nova.
const MEDIR = () => { const t = document.querySelector('.troca-curso'); if (!t) return null;
  const f = t.querySelector('.troca-curso-frase'), b = t.querySelector('.troca-curso-barra');
  return { cor: getComputedStyle(t).backgroundColor, frase: f.textContent, lang: f.getAttribute('lang'), alturaFrase: f.getBoundingClientRect().height,
    barra: b.getBoundingClientRect().height, topoBarra: Math.round(b.getBoundingClientRect().top), role: t.getAttribute('role'),
    corre: b.firstElementChild.getAnimations().length > 0, bandeira: !!t.querySelector('.troca-curso-bandeira svg') }; };
async function troca(browser, port, de, para, lang, siteLang, frase, cor, reduce){
  const tag = `[troca ${de}->${para} ${siteLang}${reduce ? ' calmo' : ''}]`;
  const { ctx, page, errors } = await abrir(browser, port, de, { lang, reduce });
  const destino = ({ frances: 'fr', mandarim: 'zh', portugues: 'pt' })[para];
  await page.evaluate(([a, sl, medir]) => { const m = new Function('return (' + medir + ')()');
    const f = TrocaCurso.frase; TrocaCurso.frase = function(){ f.apply(this, arguments); sessionStorage.setItem('teste-velha', JSON.stringify(m())); };
    const t0 = !!document.querySelector('.troca-curso'); switchCourse(a, sl); sessionStorage.setItem('teste-na-hora', JSON.stringify({ antes: t0, depois: !!document.querySelector('.troca-curso') })); },
    [para, siteLang, MEDIR.toString()]);
  // 'commit': olha a página nova desde o começo (com o load inteiro, no WebKit o curso já abriu e a tela já saiu, como deve).
  await page.waitForURL(new RegExp('/' + destino + '/'), { timeout: 15000, waitUntil: 'commit' });
  let n = null;
  for (let i = 0; i < 120 && !n; i++){ try { n = await page.evaluate(MEDIR); if (n && !n.frase) n = null; } catch (e) {} if (!n) await sleep(25); }
  const guardado = await page.evaluate(() => ({ v: JSON.parse(sessionStorage.getItem('teste-velha') || 'null'), h: JSON.parse(sessionStorage.getItem('teste-na-hora') || 'null') }));
  const v = guardado.v;
  check(`${tag} a tela aparece já no toque (antes de salvar e trocar o idioma)`, guardado.h && !guardado.h.antes && guardado.h.depois, guardado.h);
  check(`${tag} na página de origem: tela na cor do curso, frase curta no idioma de destino, bandeira`, v && v.cor === cor && v.frase === frase && v.lang === siteLang && v.bandeira && v.role === 'status', v);
  check(`${tag} na página nova: a mesma tela, mesma frase e mesma medida (frase numa linha, barra no mesmo lugar)`,
    n && v && n.cor === v.cor && n.frase === v.frase && n.alturaFrase === v.alturaFrase && n.barra === v.barra && n.topoBarra === v.topoBarra, { v, n });
  if (reduce) check(`${tag} menos movimento: a barrinha fica parada`, n && !n.corre, n);
  else check(`${tag} a barrinha corre`, n && n.corre, n);
  await page.waitForFunction(() => !document.querySelector('.troca-curso'), null, { timeout: 15000 }).catch(() => {});
  const fim = await page.evaluate(() => ({ tela: !!document.querySelector('.troca-curso'), view: !!document.querySelector('.view.active'), guardado: sessionStorage.getItem('troca-curso') }));
  check(`${tag} sai quando o curso abriu, sem deixar nada guardado`, !fim.tela && fim.view && !fim.guardado, fim);
  check(`${tag} sem erro na página`, errors.length === 0, errors);
  await ctx.close();
}

// ---------- P. Perfil de uma colega e M. Recado da Prof. Brune ----------
async function perfilRecado(browser, port, site, largura, reduce){
  const tag = `[perfil e recado ${site} ${largura}${reduce ? ' calmo' : ''}]`;
  const { ctx, page, errors } = await abrir(browser, port, site, { largura, reduce });
  await page.evaluate(() => {
    const views = badgeTrackViews(STATE).slice(0, 4).map((v, i) => Object.assign({}, v, { level: Math.min((v.total || 3), i + 1), maxed: false, classic: false }));
    window.fetchPublicProfileByUsername = async () => ({ profile: { user_id: 'u-colega', username: 'marina.estuda', display_name: 'Marina Souza', bio: 'Oi', avatar_url: null },
      badges: [], earnedBadges: views, isPublic: true, languages: [{ languageAppKey: 'frances', levelLabel: 'A1', pct: 64, streak: 12, lastStudyDay: todayStr(), xp: 1240 }] });
    window.renderFriendProfileAction = () => {}; window.renderPublicProfileTeacherAction = async () => {}; window.renderPublicDecksSection = () => {};
    CURRENT_USER = { id: 'u-eu' };
    document.getElementById('public-profile-modal').style.display = 'flex';
    renderPublicProfileInto(document.getElementById('public-profile-modal-body'), 'marina.estuda');
  });
  await sleep(150);
  const p = await page.evaluate(() => { const b = document.getElementById('public-profile-modal-body');
    return { carimbo: !!b.querySelector('.profile-lang-flag.mov-carimbo-cai'), enche: !!b.querySelector('.profile-lang-bar > .mov-encher'),
      sobem: b.querySelectorAll('.selo.mov-selo-sobe').length, contam: b.querySelectorAll('.public-profile-lang-stat .mov-num').length,
      texto: [...b.querySelectorAll('.public-profile-lang-stat .v')].map(v => v.textContent.replace(/\s+/g, ' ').trim()),
      sobra: Math.max(document.documentElement.scrollWidth - document.documentElement.clientWidth, b.scrollWidth - b.clientWidth) }; });
  if (reduce) check(`${tag} menos movimento: o perfil da colega abre parado`, !p.carimbo && !p.enche && !p.sobem && !p.contam, p);
  else check(`${tag} perfil da colega: bandeira carimba, barra enche, números contam e conquistas sobem (como o seu Perfil)`,
    p.carimbo && p.enche && p.sobem === 4 && p.contam === 2, p);
  check(`${tag} os números continuam certos no texto ("12" e "1240")`, /12$/.test(p.texto[0]) && p.texto[1] === '1240', p.texto);
  check(`${tag} sem rolagem de lado no perfil`, p.sobra <= 0, p.sobra);
  await sleep(2800);
  check(`${tag} as marcas saem no fim`, await page.evaluate(() => !document.querySelector('#public-profile-modal-body .mov-carimbo-cai, #public-profile-modal-body .mov-encher, #public-profile-modal-body .mov-selo-sobe')));
  // Recado A
  await page.evaluate(() => { document.getElementById('public-profile-modal').style.display = 'none'; welcomeFirstName = () => 'Ana'; openUnitDetail(UNITS[0].id); });
  await sleep(600);
  const recado = () => page.evaluate(() => { const s = document.querySelector('#step-content .bv-a'); if (!s) return null;
    const an = (el) => el ? el.getAnimations().filter(a => a.constructor.name === 'Animation') : [];
    const partes = [s.querySelector('.bv-titulo'), s.querySelector('.bv-texto'), ...s.querySelectorAll('.bv-lista > li'), s.querySelector('.bv-tempo')];
    return { foto: an(s.querySelector('.bv-foto')).length, atrasos: partes.map(e => (an(e)[0] || { effect: { getTiming: () => ({ delay: -1 }) } }).effect.getTiming().delay) }; });
  await page.evaluate(() => { STEP_STATE.acq.welcomeAShowing = false; renderWelcomeCardA(UNITS[0], document.getElementById('step-content'), document.getElementById('step-next-btn')); });
  const r1 = await recado();
  if (reduce) check(`${tag} menos movimento: o recado aparece parado`, r1 && r1.foto === 0 && r1.atrasos.every(d => d === -1), r1);
  else check(`${tag} recado: a foto carimba e título, texto, itens e tempo sobem um depois do outro`,
    r1 && r1.foto === 1 && r1.atrasos.every((d, i) => d >= 200 && (i === 0 || d > r1.atrasos[i - 1])), r1);
  await page.evaluate(() => renderWelcomeCardA(UNITS[0], document.getElementById('step-content'), document.getElementById('step-next-btn')));
  const r2 = await recado();
  check(`${tag} recado repintado na mesma visita não anima de novo`, r2 && r2.foto === 0, r2);
  check(`${tag} sem erro na página`, errors.length === 0, errors);
  await ctx.close();
}

// ---------- Fontes: o que o navegador não alcança fácil ----------
function fontes(){
  const mov = fs.readFileSync(path.join(ROOT, 'shared/movimento.js'), 'utf8');
  const lista = (nome) => ((new RegExp(`const ${nome} = '([^']*)'`).exec(mov) || [])[1] || '').split(',').map(s => s.trim());
  const comp = lista('MOV_ABAS_MENUS'), so = lista('MOV_DESTAQUE_SO');
  for (const f of ['.cfg-abas', '.trail-view-toggle', '.gcal-tabs', '.aov-janela', '.rb-modes', '[data-abas]']) check(`padrão completo inclui ${f}`, comp.includes(f), comp);
  for (const f of ['.p-seg', '.challenges-filter-chips', '.rb-toolbar', '.rb-seg', '.gate-speak', '.dictation-speed-controls']) check(`só destaque inclui ${f}`, so.includes(f), so);
  check('o menu lateral fica de fora (outra conversa decide)', !comp.concat(so).some(s => /sidebar-nav|side-nav/.test(s)));
  for (const [arq, txt] of [['shared/teacher-roster.js', 'data-abas'], ['shared/notion-sync.js', 'data-abas'], ['shared/teacher-students-ui.js', 'data-abas']])
    check(`${arq}: o seletor que troca conteúdo leva ${txt}`, fs.readFileSync(path.join(ROOT, arq), 'utf8').includes(txt));
  const ck = fs.readFileSync(path.join(ROOT, 'shared/core/modulos-niveis.js'), 'utf8');
  check('Ponto de verificação (prova do módulo) chama o some e sobe', /movSomeGuardar\(/.test(ck) && /movSomeChegar\(contentEl, CHECKPOINT_STATE\.index\)/.test(ck));
  const qi = fs.readFileSync(path.join(ROOT, 'shared/core/quase-iguais-textos.js'), 'utf8');
  check('Revisão rápida: pausas com nome (0,7 s no acerto, 1,2 s no erro)', /SPEED_PAUSA_ACERTO = 700, SPEED_PAUSA_ERRO = 1200/.test(qi));
  check('Recado B (Lição concluída!) usa a mesma peça', /movRecado\(contentEl\.querySelector\('\.bv-b'\)\)/.test(qi));
  for (const s of ['fr', 'zh', 'pt']){
    const h = fs.readFileSync(path.join(ROOT, s, 'index.html'), 'utf8');
    const a = h.indexOf('<script src="../shared/anti-moldura.js"></script>'), c = h.indexOf('<link rel="stylesheet" href="../shared/troca-curso.css">'), j = h.indexOf('<script src="../shared/troca-curso.js"></script>');
    check(`${s}: troca-curso logo depois do anti-moldura, antes do resto`, a > 0 && c > a && c - a < 80 && j > c && j < h.indexOf('<script src="../shared/vendor/supabase-js'), { a, c, j });
  }
  const css = fs.readFileSync(path.join(ROOT, 'shared/troca-curso.css'), 'utf8');
  check('troca de curso: cores do fr, zh e pt', /#2879B3/.test(css) && /#C0231F/.test(css) && /#008A34/.test(css));
  const pt = fs.readFileSync(path.join(ROOT, 'shared/i18n/pt-BR.js'), 'utf8'), en = fs.readFileSync(path.join(ROOT, 'shared/i18n/en.js'), 'utf8');
  check('frase curta em pt-BR e en', pt.includes("'courses.switching': 'Indo para o {lang}…'") && en.includes("'courses.switching': 'Switching to {lang}…'"));
}

(async () => {
  fontes();
  await new Promise(r => server.listen(0, r)); const port = server.address().port;
  const browser = await motor.launch();
  try {
    for (const s of ['fr', 'zh']) for (const reduce of [false, true]) await licao(browser, port, s, reduce);
    await ponto(browser, port);
    await hanzi(browser, port);
    for (const s of ['fr', 'zh']) await rapida(browser, port, s);
    for (const s of ['fr', 'zh']) for (const l of [375, 430, 1280]) await barra(browser, port, s, l, false);
    await barra(browser, port, 'fr', 375, true);
    for (const s of ['fr', 'zh']) await abas(browser, port, s);
    await troca(browser, port, 'fr', 'mandarim', 'pt-BR', 'pt-BR', 'Indo para o chinês…', 'rgb(192, 35, 31)', false);
    await troca(browser, port, 'zh', 'frances', 'en', 'en', 'Switching to French…', 'rgb(40, 121, 179)', false);
    await troca(browser, port, 'fr', 'portugues', 'pt-BR', 'en', 'Switching to Portuguese…', 'rgb(0, 138, 52)', true);
    for (const [s, l] of [['fr', 375], ['zh', 430], ['fr', 1280]]) await perfilRecado(browser, port, s, l, false);
    await perfilRecado(browser, port, 'zh', 375, true);
  } finally { await browser.close(); server.close(); }
  console.log(`\nSome e sobe, barra, abas, troca de curso, perfil e recado (${process.env.MOTOR === 'webkit' ? 'WebKit' : 'Chromium'}): ${passed} passaram, ${failed} falharam`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
