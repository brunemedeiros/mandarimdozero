// Decks, Conjugação e Ditados (autora, 2026-12-28; prévia "animação em Decks, Conjugação e Ditados", as 9 aprovadas).
// D1. Abrir um Deck: o Deck entra deslizando da direita (64 px); Voltar: a tabela entra pela esquerda. Sem rolagem de lado.
// D2. + / − de um grupo (exceção aprovada à regra "acordeões sem animação"): o sinal gira, os subdecks descem em cascata
//     (.mov-cartao) e, ao fechar, as linhas de baixo sobem deslizando do lugar antigo.
// D3. Deck novo: a linha dele desce no lugar e acende a luz da marca (.mov-item-novo-luz), pelo formulário de verdade.
// C1. Verbo escolhido: o chip cai com um carimbo. C2. Verificar: correções uma de cada vez (--mov-i), ✓ carimba, forma
//     certa desce; sem tremidinha. C3. Verbo seguinte/anterior desliza da direita/esquerda; no último, o resultado abre normal.
// T1. Lista de ditados em cascata só na 1ª visita. T2. Tocando: 3 barrinhas no botão e barra de progresso lisa; pausar tira.
// T3. Velocidade: só o destaque desliza (peça dos menus de abas, sem mexer no resto da tela) e nada sobra depois.
// "Menos movimento" desliga tudo. Larguras: iPhone SE (375), iPhone 16 Pro Max (430) e computador (1280); Decks no fr e no zh.
// Registro: docs/historico/38-animacoes.md. Rodar: node tests/animacoes/test_decks_conj_ditados.js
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
const DB = fs.readFileSync(path.join(ROOT, 'tests', 'deck-browser', 'test_playwright.js'), 'utf8');
const STUB = /const STUB = `([\s\S]*?)`;/.exec(DB)[1];
const setup = eval('(' + /async function setup\(page\)\{[\s\S]*?\n\}\n/.exec(DB)[0] + ')');
const stubOwn = eval('(' + /async function stubOwn\(page\)\{[\s\S]*?\n\}\n/.exec(DB)[0] + ')');
let passed = 0, failed = 0;
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x).slice(0, 500) : ''); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function abrir(browser, port, site, { reduce = false, largura = 375 } = {}){
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: largura, height: 800 }, reducedMotion: reduce ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', e => errors.push(e.message)); page.on('dialog', d => d.accept());
  await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase|\/shared\/vendor\/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await page.route(/\.mp3(\?|$)/, r => r.abort());
  await page.addInitScript(() => { try { sessionStorage.setItem('guest_mode', '1'); localStorage.setItem('ui-language', 'pt-BR'); } catch (e) {} });
  await page.goto(`http://127.0.0.1:${port}/${site}/index.html`);
  await page.waitForFunction(() => typeof STATE !== 'undefined' && STATE.cards && STATE.cards.length > 0 && typeof movDecksGrupo === 'function', null, { timeout: 20000 });
  await page.evaluate(() => { window.showStreakCelebration = () => {}; window.maybeShowStreakCelebration = () => {};
    HTMLMediaElement.prototype.play = function(){ return Promise.resolve(); }; });
  await sleep(200);
  return { ctx, page, errors };
}
const larguraSobra = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const classes = (page, sel) => page.evaluate((sel) => [...document.querySelectorAll(sel)].map(e => e.className), sel);

async function decks(browser, port, site, largura, reduce){
  const tag = `[decks ${site} ${largura}${reduce ? ' calmo' : ''}]`;
  const { ctx, page, errors } = await abrir(browser, port, site, { largura, reduce });
  await setup(page); await stubOwn(page);
  await page.evaluate(() => switchTab('review')); await sleep(1200);
  await page.evaluate(async () => { await renderReviewDeckTable(); }); await sleep(600);

  // D2: Meus Decks começa aberto: fecha (sem conferir), depois abre conferindo.
  const estado = () => page.evaluate(() => document.querySelector('[data-deck-toggle="9001"]').getAttribute('aria-expanded'));
  if (await estado() === 'true'){ await page.click('[data-deck-toggle="9001"]'); await sleep(500); }
  await page.click('[data-deck-toggle="9001"]');
  const abre = await page.evaluate(() => {
    const sinal = document.querySelector('[data-deck-toggle="9001"]');
    const novos = ['9002', '9004'].map(id => document.querySelector(`[data-deck-row="${id}"]`));
    return { aberto: sinal.getAttribute('aria-expanded'), gira: sinal.classList.contains('mov-gira-abre'), anim: getComputedStyle(sinal).animationName,
      cascata: novos.map(r => r && r.classList.contains('mov-cartao')), i: novos.map(r => r && r.style.getPropertyValue('--mov-i')) };
  });
  check(`${tag} D2: abrir o grupo funciona na hora`, abre.aberto === 'true', abre);
  if (reduce){
    check(`${tag} D2: menos movimento, sem giro nem cascata`, !abre.gira && abre.cascata.every(c => !c), abre);
  } else {
    check(`${tag} D2: o + gira`, abre.gira && abre.anim === 'mov-gira-abre', abre);
    check(`${tag} D2: subdecks descem em cascata, um depois do outro`, abre.cascata.every(Boolean) && abre.i[0] === '0' && abre.i[1] !== '0', abre);
  }
  check(`${tag} D2: sem rolagem de lado`, await larguraSobra(page) <= 0);
  await sleep(700);
  check(`${tag} D2: a cascata sai depois`, (await classes(page, '.deck-table .mov-cartao')).length === 0);
  await page.click('[data-deck-toggle="9001"]');
  const fecha = await page.evaluate(() => {
    const sinal = document.querySelector('[data-deck-toggle="9001"]');
    const criar = document.querySelector('.deck-table-create-row');
    const sobe = [...document.querySelectorAll('.deck-table tbody > tr')].some(tr => tr.getAnimations().some(a => /translateY/.test(JSON.stringify(a.effect.getKeyframes()))));
    return { aberto: sinal.getAttribute('aria-expanded'), gira: sinal.classList.contains('mov-gira-fecha'), sobe, criar: !!criar };
  });
  check(`${tag} D2: fechar funciona na hora`, fecha.aberto === 'false', fecha);
  if (reduce) check(`${tag} D2: fechar sem animação`, !fecha.gira && !fecha.sobe, fecha);
  else check(`${tag} D2: fechar gira o sinal e as linhas de baixo sobem deslizando`, fecha.gira && fecha.sobe, fecha);
  await sleep(500);
  await page.click('[data-deck-toggle="9001"]'); await sleep(700);

  // D3: criar um Deck pelo formulário de verdade.
  await page.click('[data-deck-create]'); await sleep(150);
  await page.fill('#deck-create-name', 'Viagem');
  await page.selectOption('#deck-create-parent', '9001');
  await page.click('[data-deck-create-save]');
  await page.waitForFunction(() => [...document.querySelectorAll('.deck-table-link')].some(b => b.textContent.trim() === 'Viagem'), null, { timeout: 5000 }).catch(() => {});
  const novo = await page.evaluate(() => {
    const b = [...document.querySelectorAll('.deck-table-link')].find(x => x.textContent.trim() === 'Viagem');
    const tr = b && b.closest('tr');
    return { existe: !!tr, luz: !!(tr && tr.classList.contains('mov-item-novo-luz')), anim: tr ? getComputedStyle(tr).animationName : '',
      outros: document.querySelectorAll('.deck-table .mov-item-novo-luz').length };
  });
  check(`${tag} D3: o Deck novo aparece`, novo.existe, novo);
  if (reduce) check(`${tag} D3: menos movimento, sem luz`, !novo.luz && novo.outros === 0, novo);
  else check(`${tag} D3: só a linha nova desce e acende a luz`, novo.luz && /mov-desce-novo/.test(novo.anim) && novo.outros === 1, novo);
  await sleep(1500);
  check(`${tag} D3: a luz sai depois`, (await classes(page, '.mov-item-novo-luz')).length === 0);

  // D1: abrir um Deck e voltar.
  await page.click('[data-deck-open="9002"]');
  const dentro = await page.evaluate(() => {
    const ov = document.querySelector('#review-deck-wrap .deck-overview'), wrap = document.getElementById('review-deck-wrap');
    return { aberto: DECK_BROWSER.view, classe: ov && ov.classList.contains('mov-vem-dir'), dx: ov && ov.style.getPropertyValue('--mov-dx'),
      anim: ov ? getComputedStyle(ov).animationName : '', recorte: wrap.style.overflowX, nome: ov && ov.textContent.includes('Verbos') };
  });
  check(`${tag} D1: abrir o Deck funciona na hora`, dentro.aberto === 'detail' && dentro.nome, dentro);
  if (reduce) check(`${tag} D1: menos movimento, sem deslize`, !dentro.classe && !dentro.recorte, dentro);
  else check(`${tag} D1: o Deck entra da direita, 64 px, recortado no quadro`, dentro.classe && dentro.anim === 'mov-vem-dir' && /aba/.test(dentro.dx) && dentro.recorte === 'clip', dentro);
  check(`${tag} D1: sem rolagem de lado ao abrir`, await larguraSobra(page) <= 0);
  await sleep(500);
  check(`${tag} D1: o recorte sai depois`, await page.evaluate(() => document.getElementById('review-deck-wrap').style.overflowX === ''));
  await page.evaluate(() => backToDeckTable()); await sleep(30);
  const volta = await page.evaluate(() => {
    const t = document.getElementById('review-decks-table');
    return { casa: DECK_BROWSER.view, classe: t.classList.contains('mov-vem-esq'), anim: getComputedStyle(t).animationName,
      topoParado: !document.getElementById('review-deck-topbar-home').classList.contains('mov-vem-esq') };
  });
  check(`${tag} D1: voltar funciona na hora`, volta.casa === 'home', volta);
  if (reduce) check(`${tag} D1: voltar sem deslize`, !volta.classe, volta);
  else check(`${tag} D1: a tabela entra pela esquerda e a barra de cima fica parada`, volta.classe && volta.anim === 'mov-vem-esq' && volta.topoParado, volta);
  check(`${tag} D1: sem rolagem de lado ao voltar`, await larguraSobra(page) <= 0);
  check(`${tag} sem erro na página`, errors.length === 0, errors);
  await ctx.close();
}

async function conj(browser, port, largura, reduce){
  const tag = `[conjugação ${largura}${reduce ? ' calmo' : ''}]`;
  const { ctx, page, errors } = await abrir(browser, port, 'fr', { largura, reduce });
  await page.evaluate(() => switchTab('conjugaison')); await sleep(800);
  // C1
  await page.evaluate(() => { pickConjVerb('aller'); });
  const chip = await page.evaluate(() => { const c = [...document.querySelectorAll('#conj-picked .conj-chip')]; const u = c[c.length - 1];
    return { n: c.length, novo: u && u.classList.contains('mov-chip-novo'), anim: u ? getComputedStyle(u).animationName : '', texto: u && u.textContent.includes('aller') }; });
  check(`${tag} C1: o chip do verbo aparece`, chip.n >= 1 && chip.texto, chip);
  if (reduce) check(`${tag} C1: menos movimento, sem carimbo`, !chip.novo, chip);
  else check(`${tag} C1: o chip cai com um carimbo`, chip.novo && chip.anim === 'mov-check-carimbo', chip);
  // C2
  await page.evaluate(() => startConjSession(['aller', 'parler'], ['presente'])); await sleep(500);
  await page.evaluate(() => { const v = ['vais', 'va', 'va', 'allons', 'allez', 'vant'];
    document.querySelectorAll('.conj-field input[data-idx]:not(:disabled)').forEach((inp, k) => { inp.value = v[k] || ''; }); });
  await page.click('#conj-verify-btn');
  const corr = await page.evaluate(() => {
    const g = document.querySelector('.conj-tense-grid'), campos = [...g.querySelectorAll('.conj-field')].filter(f => f.querySelector('.conj-answer-view'));
    const ic = campos.map(f => f.querySelector('.conj-ic')).filter(Boolean);
    const exp = g.querySelector('.expected');
    const treme = [...g.querySelectorAll('*')].some(e => /shake/i.test(getComputedStyle(e).animationName));
    return { classe: g.classList.contains('mov-corrigindo'), i: campos.map(f => f.style.getPropertyValue('--mov-i')),
      icAnim: ic[0] ? getComputedStyle(ic[0]).animationName : '', atrasos: ic.map(e => parseFloat(getComputedStyle(e).animationDelay)),
      expAnim: exp ? getComputedStyle(exp).animationName : '', treme, ok: g.querySelectorAll('.conj-field.ok').length, erros: g.querySelectorAll('.conj-field.wrong, .conj-field.almost').length };
  });
  check(`${tag} C2: a correção sai na hora`, corr.ok >= 4 && corr.erros >= 1, corr);
  check(`${tag} C2: sem tremidinha`, !corr.treme, corr);
  if (reduce) check(`${tag} C2: menos movimento, sem cascata`, !corr.classe || (corr.icAnim === 'none' && corr.expAnim === 'none'), corr);
  else {
    check(`${tag} C2: uma correção depois da outra (70 ms)`, corr.classe && corr.i.join(',') === '0,1,2,3,4,5', corr);
    check(`${tag} C2: o ✓/✕ carimba, cada um mais tarde`, corr.icAnim === 'mov-check-carimbo' && corr.atrasos.every((d, k) => !k || d > corr.atrasos[k - 1]), corr);
    check(`${tag} C2: a forma certa desce`, corr.expAnim === 'mov-desce', corr);
  }
  await sleep(1200);
  check(`${tag} C2: a classe sai depois`, await page.evaluate(() => !document.querySelector('.mov-corrigindo')));
  // C3
  await page.click('#conj-next-verb-btn');
  const prox = await page.evaluate(() => { const n = document.querySelector('.conj-verb-nav'), g = document.querySelector('.conj-tense-grid');
    return { verbo: n.textContent.includes('parler'), nav: n.classList.contains('mov-vem-dir'), grade: g.classList.contains('mov-vem-dir'), anim: getComputedStyle(n).animationName }; });
  check(`${tag} C3: próximo verbo na hora`, prox.verbo, prox);
  if (reduce) check(`${tag} C3: menos movimento, sem deslize`, !prox.nav && !prox.grade, prox);
  else check(`${tag} C3: o verbo novo entra da direita`, prox.nav && prox.grade && prox.anim === 'mov-vem-dir', prox);
  check(`${tag} C3: sem rolagem de lado`, await larguraSobra(page) <= 0);
  await sleep(400);
  await page.click('#conj-prev-verb-btn');
  const ant = await page.evaluate(() => { const n = document.querySelector('.conj-verb-nav'); return { verbo: n.textContent.includes('aller'), esq: n.classList.contains('mov-vem-esq') }; });
  check(`${tag} C3: verbo anterior ${reduce ? 'sem deslize' : 'entra da esquerda'}`, ant.verbo && ant.esq === !reduce, ant);
  await sleep(400);
  await page.click('#conj-next-verb-btn'); await sleep(400);
  await page.click('#conj-next-verb-btn'); await sleep(300);
  check(`${tag} C3: no último verbo, o resultado abre normal`, await page.evaluate(() => !document.querySelector('.conj-verb-nav') && !!document.querySelector('#conj-practice-content').textContent.trim()));
  check(`${tag} sem erro na página`, errors.length === 0, errors);
  await ctx.close();
}

async function ditados(browser, port, largura, reduce){
  const tag = `[ditados ${largura}${reduce ? ' calmo' : ''}]`;
  const { ctx, page, errors } = await abrir(browser, port, 'fr', { largura, reduce });
  await page.evaluate(() => switchTab('dictation')); await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); // a cascata começa no quadro seguinte
  const lista = await page.evaluate(() => { const c = [...document.querySelectorAll('#dictation-cards .dictation-card')];
    return { n: c.length, cascata: c.slice(0, 3).map(x => x.classList.contains('mov-cartao')), i: c.slice(0, 3).map(x => x.style.getPropertyValue('--mov-i')) }; });
  check(`${tag} T1: a lista aparece`, lista.n >= 3, lista);
  if (reduce) check(`${tag} T1: menos movimento, sem cascata`, lista.cascata.every(c => !c), lista);
  else check(`${tag} T1: os cartões chegam em cascata`, lista.cascata.every(Boolean) && lista.i.join(',') === '0,1,2', lista);
  await sleep(800);
  await page.evaluate(() => { renderDictationList(); }); await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  check(`${tag} T1: na 2ª vez, sem cascata`, (await classes(page, '#dictation-cards .mov-cartao')).length === 0);
  // T2
  await page.evaluate(() => document.querySelector('#dictation-cards .dictation-card:not(.locked)').click()); await sleep(300);
  await page.evaluate(() => { dictationAudioEl.dispatchEvent(new Event('play')); });
  const toca = await page.evaluate(() => { const b = document.getElementById('dictation-play-btn'), eq = b.querySelector('.mov-eq');
    const p = document.querySelector('.dictation-audio-player'), f = document.getElementById('dictation-progress-fill');
    return { barras: eq ? eq.children.length : 0, escondida: eq && eq.getAttribute('aria-hidden'), visivel: eq ? getComputedStyle(eq).display : '',
      anim: eq && eq.children[0] ? getComputedStyle(eq.children[0]).animationName : '', tocando: p.classList.contains('mov-tocando'),
      liso: getComputedStyle(f).transitionProperty, texto: b.textContent.trim() }; });
  check(`${tag} T2: tocando, o botão vira Pausar com 3 barrinhas escondidas do leitor de tela`, toca.barras === 3 && toca.escondida === 'true' && /Pausar/.test(toca.texto), toca);
  if (reduce) check(`${tag} T2: menos movimento, barrinhas escondidas e barra sem deslizar`, toca.visivel === 'none' && !/width/.test(toca.liso), toca);
  else check(`${tag} T2: barrinhas dançam e a barra de progresso anda lisa`, toca.visivel !== 'none' && toca.anim === 'mov-eq' && toca.tocando && /width/.test(toca.liso), toca);
  await page.evaluate(() => { dictationAudioEl.dispatchEvent(new Event('pause')); });
  const pausa = await page.evaluate(() => ({ barras: document.querySelectorAll('#dictation-play-btn .mov-eq').length, tocando: document.querySelector('.dictation-audio-player').classList.contains('mov-tocando') }));
  check(`${tag} T2: pausar tira as barrinhas`, pausa.barras === 0 && !pausa.tocando, pausa);
  // T3
  await page.click('.dictation-speed-btn[data-speed="1.5"]');
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); // a peça confere a troca no quadro seguinte
  const vel = await page.evaluate(() => { const c = document.querySelector('.dictation-speed-controls'), d = c.querySelector(':scope > .mov-destaque');
    return { destaque: !!(d && d.getAnimations().length), ativa: document.querySelector('.dictation-speed-btn.active').dataset.speed, taxa: dictationAudioEl.playbackRate,
      copias: document.querySelectorAll('.mov-aba-copia').length, input: document.getElementById('dictation-input').getAnimations().length }; });
  check(`${tag} T3: a velocidade troca na hora`, vel.ativa === '1.5' && vel.taxa === 1.5, vel);
  if (reduce) check(`${tag} T3: menos movimento, sem destaque deslizando`, !vel.destaque, vel);
  else check(`${tag} T3: só o destaque desliza; o resto da tela fica parado`, vel.destaque && vel.copias === 0 && vel.input === 0, vel);
  await sleep(600);
  const sobra = await page.evaluate(() => ({ pecas: document.querySelectorAll('.mov-destaque, .mov-destaque-menu').length, pos: document.querySelector('.dictation-speed-controls').style.position }));
  check(`${tag} T3: nada sobra depois`, sobra.pecas === 0 && !sobra.pos, sobra);
  check(`${tag} sem rolagem de lado`, await larguraSobra(page) <= 0);
  check(`${tag} sem erro na página`, errors.length === 0, errors);
  await ctx.close();
}

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const browser = await chromium.launch();
  try {
    for (const largura of [375, 430, 1280]){
      await decks(browser, port, 'fr', largura, false);
      await conj(browser, port, largura, false);
      await ditados(browser, port, largura, false);
    }
    await decks(browser, port, 'zh', 375, false);
    await decks(browser, port, 'zh', 1280, false);
    await decks(browser, port, 'fr', 375, true);
    await conj(browser, port, 375, true);
    await ditados(browser, port, 375, true);
  } catch (e) { failed++; console.log('  ERRO:', e.message); }
  await browser.close(); server.close();
  console.log(`\nDecks, Conjugação e Ditados: ${passed}/${passed + failed} passaram`);
  process.exit(failed ? 1 : 0);
})();
