// Lição, Desafios, Conjugação e Metas (autora, 2026-12-29; prévia "animações da lição, Desafios, Conjugação e Metas",
// escolhidas 1B, 1D, 2A, 2B, 3A, 3C, 4A, 4B e 4C).
// 1B. "Próxima palavra": o cartão sai como na pilha da Revisão (cópia sem id por cima, some sozinha), a frase sobe depois e a
//     bolinha nova carimba; a 1ª palavra chega parada. 1D. "Já sei?" carimba só ao virar "✓ Já sei" (desmarcar não) e não troca a palavra.
// 2A. Categorias dos Desafios em cascata só na 1ª vez da visita. 2B. Abrir uma categoria desliza a lista da direita; "Voltar às
//     categorias" desliza as categorias da esquerda (sem cascata de novo), com o quadro recortado (sem rolagem de lado).
// 3A. A lista da busca de verbos abre a partir do campo só quando estava fechada. 3C. Marcar um tempo: a caixinha carimba e o total
//     conta do número antigo até o novo (o texto já tem o valor final) e acende; desmarcar conta para baixo sem carimbo.
// 4A a 4C. Abrir Metas: o anel enche com o número contando (texto continua o valor), os dias estudados carimbam um de cada vez,
//     a barra de hoje enche e o ícone da etapa feita carimba; tocar num dia logo depois redesenha parado.
// "Menos movimento" desliga tudo. Larguras: iPhone SE (375), iPhone 16 Pro Max (430) e computador (1280); lição e Metas no fr e no zh.
// Motor: Chromium; com MOTOR=webkit (e PLAYWRIGHT_BROWSERS_PATH da skill teste-navegador), o Safari.
// Registro: docs/historico/38-animacoes.md. Rodar: node tests/animacoes/test_licao_desafios_conj_metas.js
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
// Desafios de verdade (lotes do repositório) para as categorias terem cartões.
const toRow = (it) => { const { id, type, level, ...data } = it; return { id, type, level: level || 'A1', status: 'published', data: { ...data, status: 'published' } }; };
const L = n => JSON.parse(fs.readFileSync(path.join(ROOT, 'fr/scripts/challenges_import/' + n + '.json'), 'utf8'));
const ROWS = [...L('lote-a1-m1'), ...L('lote-expressoes-80').slice(0, 12), ...L('lote-a1-m6-cloze')].map(toRow);
const STUB = `(function(){ const ROWS = ${JSON.stringify(ROWS)};
  function builder(table){ const b = new Proxy({}, { get(_, prop){
      if (prop === 'then') return (ok) => Promise.resolve({ data: table === 'challenges' ? ROWS : [], error: null }).then(ok);
      if (prop === 'single' || prop === 'maybeSingle') return () => Promise.resolve({ data: null, error: null });
      return () => b; } }); return b; }
  const client = { auth: { getSession: async () => ({ data: { session: null } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe(){} } } }), signOut: async () => ({}) },
    from: builder, rpc: async () => ({ data: null, error: null }), channel: () => ({ on(){ return this; }, subscribe(){ return this; } }), removeChannel(){},
    storage: { from: () => ({ upload: async () => ({}), getPublicUrl: () => ({ data: { publicUrl: '' } }), remove: async () => ({}) }) },
    functions: { invoke: async () => ({ data: null, error: null }) } };
  window.supabase = { createClient: () => client }; })();`;
let passed = 0, failed = 0;
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x).slice(0, 500) : ''); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function abrir(browser, port, site, { reduce = false, largura = 375, relogio } = {}){
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: largura, height: 900 }, reducedMotion: reduce ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', e => errors.push(e.message)); page.on('dialog', d => d.accept());
  if (relogio) await page.clock.setFixedTime(new Date(relogio));
  await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase|\/shared\/vendor\/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await page.route(/\.mp3(\?|$)/, r => r.abort());
  await page.addInitScript(() => { try { sessionStorage.setItem('guest_mode', '1'); localStorage.setItem('ui-language', 'pt-BR'); } catch (e) {} });
  await page.goto(`http://127.0.0.1:${port}/${site}/index.html`);
  await page.waitForFunction(() => typeof STATE !== 'undefined' && STATE.cards && STATE.cards.length > 0 && typeof movMetasDesenhou === 'function', null, { timeout: 20000 });
  await page.evaluate(() => { STATE.lastStudyDay = todayStr(); STATE.pendingStreakCelebration = false; STATE.welcome = Object.assign({}, STATE.welcome, { a: true, b: true });
    window.showStreakCelebration = () => {}; window.maybeShowStreakCelebration = () => {};
    HTMLMediaElement.prototype.play = function(){ return Promise.resolve(); }; if (window.speechSynthesis) speechSynthesis.speak = () => {}; });
  await sleep(200);
  return { ctx, page, errors };
}
const larguraSobra = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

async function licao(browser, port, site, largura, reduce){
  const tag = `[lição ${site} ${largura}${reduce ? ' calmo' : ''}]`;
  const { ctx, page, errors } = await abrir(browser, port, site, { largura, reduce });
  await page.evaluate(() => openUnitDetail(UNITS[0].id)); await sleep(900);
  for (let i = 0; i < 6 && !(await page.$('#step-content .vocab-card')); i++){ await page.evaluate(() => document.getElementById('step-next-btn').click()); await sleep(500); }
  await page.evaluate(() => { STEP_STATE.acq.introIdx = 0; renderStep(); }); await sleep(500);
  const primeira = await page.evaluate(() => ({ chega: document.querySelector('#step-content .vocab-card').classList.contains('mov-pilha-chega'),
    fantasma: !!document.querySelector('#step-content .mov-pilha-fantasma') }));
  check(`${tag} 1B: a 1ª palavra chega parada`, !primeira.chega && !primeira.fantasma, primeira);

  // 1D antes de passar: "Já sei?" carimba e o cartão continua na mesma palavra.
  const sei = await page.evaluate(() => {
    const idx = STEP_STATE.acq.introIdx, btn = document.querySelector('#step-content .know-btn');
    const antes = btn.classList.contains('known'); btn.click();
    return { antes, known: btn.classList.contains('known'), carimba: btn.classList.contains('mov-ja-sei'), anim: getComputedStyle(btn).animationName,
      mesma: STEP_STATE.acq.introIdx === idx, cartao: !!document.querySelector('#step-content .vocab-card .know-btn') };
  });
  check(`${tag} 1D: "Já sei?" marca a palavra e ela continua na tela`, !sei.antes && sei.known && sei.mesma && sei.cartao, sei);
  if (reduce) check(`${tag} 1D: menos movimento, sem carimbo`, !sei.carimba, sei);
  else check(`${tag} 1D: o botão carimba`, sei.carimba && sei.anim === 'mov-carimbo-suave', sei);
  await sleep(600);
  const desmarca = await page.evaluate(() => { const btn = document.querySelector('#step-content .know-btn'); btn.click();
    return { known: btn.classList.contains('known'), carimba: btn.classList.contains('mov-ja-sei') }; });
  check(`${tag} 1D: desmarcar não carimba`, !desmarca.known && !desmarca.carimba, desmarca);

  // 1B: Próxima palavra.
  const passa = await page.evaluate(() => {
    const velho = document.querySelector('#step-content .vocab-card .vocab-card-trans').textContent;
    document.getElementById('step-next-btn').click();
    const c = document.querySelector('#step-content > .vocab-card'), f = document.querySelector('#step-content > .vocab-phrase-example');
    const fan = document.querySelector('#step-content .mov-pilha-fantasma');
    const acesas = document.querySelectorAll('.vocab-card-counter .vc-dot.on');
    return { velho, novo: c.querySelector('.vocab-card-trans').textContent, chega: c.classList.contains('mov-pilha-chega'),
      fantasma: !!fan, fanSemId: fan ? !fan.querySelector('[id]') && fan.getAttribute('aria-hidden') === 'true' && fan.hasAttribute('inert') : null,
      fanTexto: fan ? fan.querySelector('.vocab-card-trans').textContent : null,
      frase: f ? f.classList.contains('mov-frase-sobe') : 'sem frase', ponto: acesas.length ? acesas[acesas.length - 1].classList.contains('mov-ponto-carimba') : null,
      pontoAnim: acesas.length ? getComputedStyle(acesas[acesas.length - 1]).animationName : null };
  });
  check(`${tag} 1B: a próxima palavra aparece na hora`, passa.novo !== passa.velho, passa);
  if (reduce){
    check(`${tag} 1B: menos movimento, sem pilha, frase ou carimbo`, !passa.chega && !passa.fantasma && passa.frase !== true && !passa.ponto, passa);
  } else {
    check(`${tag} 1B: o cartão novo cresce no lugar e o velho sai por cima`, passa.chega && passa.fantasma && passa.fanTexto === passa.velho, passa);
    check(`${tag} 1B: a cópia que sai não tem id, não é lida nem tocada`, passa.fanSemId === true, passa);
    check(`${tag} 1B: a frase sobe depois`, passa.frase === true || passa.frase === 'sem frase', passa);
    check(`${tag} 1B: a bolinha da palavra nova carimba`, passa.ponto === true && passa.pontoAnim === 'mov-carimbo-suave', passa);
  }
  check(`${tag} 1B: sem rolagem de lado`, await larguraSobra(page) <= 0);
  await sleep(900);
  const depois = await page.evaluate(() => ({ fantasma: document.querySelectorAll('#step-content .mov-pilha-fantasma').length,
    classes: document.querySelectorAll('#step-content .mov-pilha-chega, #step-content .mov-frase-sobe, #step-content .mov-ponto-carimba').length }));
  check(`${tag} 1B: nada sobra depois`, depois.fantasma === 0 && depois.classes === 0, depois);
  check(`${tag} sem erro na página`, errors.length === 0, errors);
  await ctx.close();
}

async function desafios(browser, port, largura, reduce){
  const tag = `[desafios ${largura}${reduce ? ' calmo' : ''}]`;
  const { ctx, page, errors } = await abrir(browser, port, 'fr', { largura, reduce });
  await page.evaluate(() => { CURRENT_USER = { id: 'u-t' }; progressLoadedOk = true; ensureProfileLoaded = async () => ({ plan_tier: 'premium' }); switchTab('challenges'); });
  await page.waitForSelector('#challenges-categories .challenge-category-card', { timeout: 8000 });
  const cascata = await page.evaluate(() => [...document.querySelectorAll('#challenges-categories > .challenge-category-card')].map(c => ({ c: c.classList.contains('mov-cartao'), i: c.style.getPropertyValue('--mov-i') })));
  if (reduce) check(`${tag} 2A: menos movimento, sem cascata`, cascata.every(x => !x.c), cascata);
  else check(`${tag} 2A: as categorias chegam uma depois da outra`, cascata.length >= 3 && cascata.slice(0, 3).every(x => x.c) && cascata[0].i === '0' && cascata[1].i === '1', cascata);
  await sleep(700);
  await page.evaluate(() => document.querySelector('#challenges-categories .challenge-category-card[data-category]').click());
  const abre = await page.evaluate(() => { const w = document.getElementById('challenges-list-wrap'), v = document.getElementById('view-challenges');
    return { visivel: getComputedStyle(w).display !== 'none', desliza: w.classList.contains('mov-vem-dir'), recorte: v.style.overflowX }; });
  check(`${tag} 2B: abrir a categoria mostra a lista na hora`, abre.visivel, abre);
  if (reduce) check(`${tag} 2B: menos movimento, sem deslize`, !abre.desliza, abre);
  else check(`${tag} 2B: a lista desliza da direita dentro do quadro`, abre.desliza && abre.recorte === 'clip', abre);
  check(`${tag} 2B: sem rolagem de lado ao abrir`, await larguraSobra(page) <= 0);
  await sleep(600);
  await page.evaluate(() => document.getElementById('challenges-list-back-btn').click()); await sleep(30);
  const volta = await page.evaluate(() => { const w = document.getElementById('challenges-categories-wrap');
    return { visivel: getComputedStyle(w).display !== 'none', desliza: w.classList.contains('mov-vem-esq') }; });
  check(`${tag} 2B: voltar mostra as categorias na hora`, volta.visivel, volta);
  if (!reduce) check(`${tag} 2B: as categorias deslizam da esquerda`, volta.desliza, volta);
  await page.waitForSelector('#challenges-categories .challenge-category-card'); await sleep(50);
  const deNovo = await page.evaluate(() => document.querySelectorAll('#challenges-categories .mov-cartao').length);
  check(`${tag} 2A: ao voltar, sem cascata de novo`, deNovo === 0, deNovo);
  check(`${tag} 2B: sem rolagem de lado ao voltar`, await larguraSobra(page) <= 0);
  check(`${tag} sem erro na página`, errors.length === 0, errors);
  await ctx.close();
}

async function conj(browser, port, largura, reduce){
  const tag = `[conjugação ${largura}${reduce ? ' calmo' : ''}]`;
  const { ctx, page, errors } = await abrir(browser, port, 'fr', { largura, reduce });
  await page.evaluate(() => switchTab('conjugaison')); await sleep(1000);
  const digita = (v) => page.evaluate((v) => { const i = document.getElementById('conj-search-input'); i.focus(); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true }));
    const l = document.getElementById('conj-search-list'); return { aberta: !l.hidden, abre: l.classList.contains('mov-lista-abre'), anim: getComputedStyle(l).animationName, origem: getComputedStyle(l).transformOrigin }; }, v);
  const a1 = await digita('al');
  check(`${tag} 3A: a lista abre na hora`, a1.aberta, a1);
  if (reduce) check(`${tag} 3A: menos movimento, sem crescer`, !a1.abre || a1.anim === 'none', a1);
  else check(`${tag} 3A: a lista cresce a partir do campo`, a1.abre && a1.anim === 'mov-menu-in' && /^\S+ 0px/.test(a1.origem), a1);
  await sleep(400);
  const a2 = await digita('all');
  check(`${tag} 3A: digitar com a lista aberta não abre de novo`, a2.aberta && !a2.abre, a2);
  await page.evaluate(() => { const i = document.getElementById('conj-search-input'); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); i.blur(); }); await sleep(200);

  const marca = await page.evaluate(() => {
    const cbs = [...document.querySelectorAll('#conj-tense-list input[data-tense]')]; const cb = cbs.find(c => !c.checked);
    const h = document.getElementById('conj-size-hint'); const antes = parseInt(h.textContent.match(/\d+/)[0], 10);
    cb.click();
    const n = h.querySelector('.mov-num');
    return { tense: cb.dataset.tense, antes, texto: h.textContent, depois: parseInt(h.textContent.match(/\d+/)[0], 10), carimba: cb.classList.contains('mov-caixa-marca'),
      anim: getComputedStyle(cb).animationName, conta: n ? n.dataset.movVer : null, acende: h.classList.contains('mov-numero-acende') };
  });
  check(`${tag} 3C: o total já é o número novo no texto`, marca.depois > marca.antes, marca);
  if (reduce){
    check(`${tag} 3C: menos movimento, sem carimbo nem contagem`, !marca.carimba && marca.conta === null && !marca.acende, marca);
  } else {
    check(`${tag} 3C: a caixinha carimba`, marca.carimba && marca.anim === 'mov-carimbo-suave', marca);
    check(`${tag} 3C: o desenho do total começa no número antigo e acende`, marca.conta === String(marca.antes) && marca.acende, marca);
    await sleep(900);
    const fim = await page.evaluate(() => { const h = document.getElementById('conj-size-hint'), n = h.querySelector('.mov-num'); return { ver: n ? n.dataset.movVer : null, texto: h.textContent }; });
    check(`${tag} 3C: a contagem termina no número novo`, fim.ver === String(marca.depois), { fim, marca });
    const desmarca = await page.evaluate((k) => { const cb = document.querySelector(`#conj-tense-list input[data-tense="${k}"]`); cb.click();
      const h = document.getElementById('conj-size-hint'), n = h.querySelector('.mov-num'); return { carimba: cb.classList.contains('mov-caixa-marca'), conta: n ? n.dataset.movVer : null }; }, marca.tense);
    check(`${tag} 3C: desmarcar conta para baixo, sem carimbo`, !desmarca.carimba && desmarca.conta === String(marca.depois), desmarca);
  }
  check(`${tag} sem rolagem de lado`, await larguraSobra(page) <= 0);
  check(`${tag} sem erro na página`, errors.length === 0, errors);
  await ctx.close();
}

async function metas(browser, port, site, largura, reduce){
  const tag = `[metas ${site} ${largura}${reduce ? ' calmo' : ''}]`;
  const { ctx, page, errors } = await abrir(browser, port, site, { largura, reduce, relogio: '2026-12-31T15:00:00-03:00' });
  await page.evaluate(() => {
    STATE.studyGoal = { dailyLessonsGoal: 2, objective: 'travel', levels: ['A1'], days: { mon: true, tue: true, wed: true, thu: true, fri: true, sat: true, sun: true }, notifications: false };
    dailyReviewEffective = () => false; dailyNothingToReview = () => false; METAS_UI.ouvindo = true; MetaDiaria.carregar = () => Promise.resolve(); MetaDiaria.aoMudar = () => {};
    const real = MetaDiaria.resumo.bind(MetaDiaria);
    // Uma semana de exemplo (segunda e terça completas, quarta parcial, hoje com 2 lições): sem estudo nada se mexe.
    MetaDiaria.resumo = (o) => { const r = real(o); const est = ['completo', 'completo', 'parcial'];
      r.semana.dias.forEach((d, i) => { if (i < 3){ d.estado = est[i]; d.licoes = est[i] === 'completo' ? 2 : 1; d.revisao = est[i] === 'completo'; d.antigo = false; d.futuro = false; } });
      r.semana.completos = 2; r.hoje.licoes = 2; r.hoje.etapas = Object.assign(r.hoje.etapas, { feitas: 2, total: 3, status: 'em-andamento', proximaAcao: 'revisao' });
      const hoje = r.semana.dias.find(d => d.hoje); if (hoje){ hoje.estado = 'parcial'; hoje.licoes = 2; }
      return r; };
    switchTab('goals'); });
  await sleep(60);
  const abre = await page.evaluate(() => {
    const corpo = document.getElementById('study-plan-body'), anel = corpo.querySelector('.mj-anel'), num = corpo.querySelector('.mj-anel-num');
    const dots = [...corpo.querySelectorAll('.mj-semana .mj-dia:not(.is-futuro):not(.is-vazio) .mj-dot')];
    const barra = corpo.querySelector('.mj-hoje .mj-barra-fill'), ok = corpo.querySelector('.mj-hoje .mj-etapa.ok > span:first-child');
    return { classe: corpo.classList.contains('mov-metas-abre'), anel: anel && getComputedStyle(anel).animationName, num: num && num.textContent.trim(), conta: !!(num && num.querySelector('.mov-num')),
      dots: dots.map(d => [getComputedStyle(d).animationName, d.style.getPropertyValue('--mov-i')]), barra: barra && getComputedStyle(barra).animationName,
      ok: ok && getComputedStyle(ok).animationName };
  });
  check(`${tag} o número do anel continua o valor (leitor de tela e testes)`, abre.num === '2', abre);
  if (reduce){
    check(`${tag} 4A a 4C: menos movimento, tudo parado`, !abre.classe && abre.anel === 'none' && !abre.conta && abre.dots.every(d => d[0] === 'none') && abre.barra === 'none', abre);
  } else {
    check(`${tag} 4A: o anel enche e o número conta`, abre.classe && abre.anel === 'mov-anel-enche' && abre.conta, abre);
    check(`${tag} 4B: os dias estudados carimbam um de cada vez`, abre.dots.length >= 3 && abre.dots.every(d => d[0] === 'mov-dia-carimba') && abre.dots[0][1] === '0' && abre.dots[2][1] === '2', abre);
    check(`${tag} 4C: a barra de hoje enche e a etapa feita carimba`, abre.barra === 'mov-meta-encher' && abre.ok === 'mov-carimbo-suave', abre);
    await page.evaluate(() => { const b = document.querySelector('#study-plan-body [data-mj-dia]'); if (b) b.click(); }); await sleep(30);
    const redesenho = await page.evaluate(() => { const corpo = document.getElementById('study-plan-body'); const anel = corpo.querySelector('.mj-anel');
      return { classe: corpo.classList.contains('mov-metas-abre'), anel: anel && getComputedStyle(anel).animationName }; });
    check(`${tag} tocar num dia logo depois redesenha parado`, !redesenho.classe && redesenho.anel === 'none', redesenho);
  }
  check(`${tag} sem rolagem de lado`, await larguraSobra(page) <= 0);
  check(`${tag} sem erro na página`, errors.length === 0, errors);
  await ctx.close();
}

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const browser = await motor.launch();
  try {
    for (const largura of [375, 430, 1280]){
      for (const site of ['fr', 'zh']) await licao(browser, port, site, largura, false);
      await desafios(browser, port, largura, false);
      await conj(browser, port, largura, false);
      for (const site of ['fr', 'zh']) await metas(browser, port, site, largura, false);
    }
    await licao(browser, port, 'fr', 375, true);
    await desafios(browser, port, 375, true);
    await conj(browser, port, 375, true);
    await metas(browser, port, 'fr', 375, true);
  } catch (e) { failed++; console.log('  ERRO:', e.message); }
  await browser.close(); server.close();
  console.log(`\nLição, Desafios, Conjugação e Metas (${process.env.MOTOR === 'webkit' ? 'WebKit' : 'Chromium'}): ${passed} passaram, ${failed} falharam`);
  process.exit(failed ? 1 : 0);
})();
