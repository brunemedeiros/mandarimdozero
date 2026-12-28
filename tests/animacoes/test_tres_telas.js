// Cadastro, Aulas da aluna e sugestões de amigos (autora, 2026-12-19; prévia "animação no cadastro, nas Aulas e nas
// sugestões de amigos", aprovada com a troca Lista | Calendário em deslize lateral). Com os arquivos de produção e a rede stubada:
// A1. Cadastro: ao seguir, a barra anda do passo de antes (33,4% -> 66,7%) e o conteúdo entra pela direita; no Voltar, pela esquerda.
// A2. O @: resultado novo (livre ou ocupado) carimba o ✅/❌, a frase desce e as sugestões sobem; mesmo resultado repintado não anima.
// A3. Caixinha da idade sem marcar: luz vermelha na caixinha e o aviso desce.
// B.  Aulas: cascata na chegada (1ª vez), Lista -> Calendário pela peça comum das abas (2026-12-24: destaque desliza, lista sai e
//     o calendário entra pela DIREITA com 64 px; a volta pela esquerda), mês na
//     direção da seta, dia tocado pula e as aulas dele descem.
// C.  Sugestões: cascata na chegada; "Adicionar" vira "✓ Pedido enviado!" verde (o aviso de cima continua) e o cartão sai da
//     fileira fechando o vão; o ✕ faz o cartão sair do mesmo jeito.
// "Menos movimento" desliga tudo; sem rolagem de lado no iPhone SE (375), iPhone 16 Pro Max (430) e no computador (1280).
// Rodar: node tests/animacoes/test_tres_telas.js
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
const GATE_STUB = /const GATE_STUB = `([\s\S]*?)`;/.exec(fs.readFileSync(path.join(ROOT, 'tests/login-obrigatorio/test_playwright.js'), 'utf8'))[1];
let passed = 0, failed = 0;
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x).slice(0, 400) : ''); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
// Troca de aba pela peça comum (movimento.js): a peça do destaque, as cópias do conteúdo antigo e o conteúdo novo que entra.
const TROCA_DE_ABA = (sel) => {
  const menu = document.querySelector(sel), pai = menu.parentElement;
  const anda = (el) => el.getAnimations().find(a => !a.animationName && /translate/.test(JSON.stringify(a.effect.getKeyframes())));
  const d = menu.querySelector(':scope > .mov-destaque'), ad = d && d.getAnimations()[0];
  const kd = ad ? ad.effect.getKeyframes() : null;
  const xDe = (k) => k ? Number((/translate\(([-\d.]+)px/.exec(k.transform) || [])[1]) : null;
  const copias = pai.querySelectorAll(':scope > .mov-aba-copia');
  const ac = copias[0] && anda(copias[0]);
  const novo = [...pai.children].find(c => c !== menu && !c.classList.contains('mov-aba-copia') && [...pai.children].indexOf(c) > [...pai.children].indexOf(menu) && c.getClientRects().length);
  const ae = novo && anda(novo);
  return { destaque: !!ad, destaqueDe: kd && xDe(kd[0]), destaqueAte: kd && xDe(kd[kd.length - 1]), copias: copias.length,
    sai: ac ? ac.effect.getKeyframes().slice(-1)[0].transform : null, entra: ae ? ae.effect.getKeyframes()[0].transform : null,
    dur: ae ? ae.effect.getTiming().duration : 0, atraso: ae ? ae.effect.getTiming().delay : 0,
    abasAndam: [...menu.querySelectorAll(':scope > button')].some(b => anda(b)), prox: NOMES('.my-upcoming') };
};
const NOMES = (sel) => {
  const raiz = typeof sel === 'string' ? document.querySelector(sel) : sel; if (!raiz) return null;
  return [...new Set([raiz, ...raiz.querySelectorAll('*')].flatMap(e => e.getAnimations().map(a => a.animationName).filter(Boolean)))].sort();
};

async function contexto(browser, { reduce, largura }){
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: largura, height: 800 }, reducedMotion: reduce ? 'reduce' : 'no-preference', locale: 'pt-BR' });
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(`window.NOMES = ${NOMES};`);
  return { ctx, page, errors };
}
const sobra = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

async function cadastro(browser, port, { reduce = false, largura = 375 } = {}){
  const tag = `cadastro${reduce ? ' (menos movimento)' : ''} ${largura}px`;
  const { ctx, page, errors } = await contexto(browser, { reduce, largura });
  await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase|\/shared\/vendor\/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: GATE_STUB }));
  await page.goto(`http://127.0.0.1:${port}/index.html`);
  await page.waitForSelector('#gate-login', { state: 'visible' });
  await page.click('#gate-signup-link');
  await page.waitForSelector('#gate-signup-course', { state: 'visible' });
  check(`${tag}: login -> passo 1 não anima (não é troca de passo)`, !(await page.evaluate(() => document.querySelector('#gate-signup-course > .gate-card').className.includes('mov-passo'))));
  // A1: seguir
  await page.click('#signup-grid .lang-card[data-lang="fr"]');
  await page.waitForSelector('#gate-signup-method', { state: 'visible' });
  await sleep(40);
  const a1 = await page.evaluate(() => { const c = document.querySelector('#gate-signup-method > .gate-card');
    return { cls: c.className, de: c.querySelector('.cad-progress > span').style.getPropertyValue('--mov-de'), n: NOMES(c),
      topo: NOMES(c.querySelector('.cad-topo')) }; });
  if (reduce) check(`${tag}: passo, menos movimento: nada anima`, !a1.cls.includes('mov-passo') && !a1.n.length, a1);
  else {
    check(`${tag}: seguir: barra anda de 33,4%`, a1.cls.includes('mov-passo-ida') && a1.de === '33.4%' && a1.n.includes('mov-meta-encher'), a1);
    check(`${tag}: seguir: conteúdo entra pela direita, topo parado`, a1.n.includes('mov-vem-dir') && !a1.n.includes('mov-vem-esq') && !a1.topo.length, a1);
  }
  check(`${tag}: passo 2 sem rolagem de lado`, (await sobra(page)) <= 0);
  await sleep(500);
  // A3: caixinha da idade
  await page.click('#signup-email-btn');
  await sleep(40);
  const a3 = await page.evaluate(() => ({ cx: NOMES('.cad-idade'), nota: NOMES('#signup-method-note'), inv: document.querySelector('.cad-idade').classList.contains('is-invalid') }));
  check(`${tag}: idade sem marcar continua marcada em vermelho`, a3.inv, a3);
  if (reduce) check(`${tag}: idade, menos movimento: nada anima`, !a3.cx.length && !a3.nota.length, a3);
  else check(`${tag}: idade: luz vermelha e o aviso desce`, a3.cx.includes('mov-luz-vermelha') && a3.nota.includes('mov-desce'), a3);
  await sleep(1300);
  await page.check('#signup-age-ack'); await page.click('#signup-email-btn');
  await page.waitForSelector('#gate-signup-data', { state: 'visible' });
  await sleep(500);
  // A2: o @
  await page.fill('#signup-arroba', 'julia.souza');
  await page.waitForFunction(() => document.getElementById('signup-arroba-sugg').children.length === 3, null, { timeout: 5000 });
  await sleep(40);
  const a2 = await page.evaluate(() => ({ n: NOMES('#signup-arroba-box').concat(NOMES('#signup-arroba-msg'), NOMES('#signup-arroba-sugg')),
    i: [...document.querySelectorAll('#signup-arroba-sugg button')].map(b => b.style.getPropertyValue('--mov-i')) }));
  if (reduce) check(`${tag}: @ ocupado, menos movimento: nada anima`, !a2.n.length, a2);
  else check(`${tag}: @ ocupado: ❌ carimba, frase desce, sugestões sobem em fila`, ['mov-check-carimbo', 'mov-desce', 'mov-sobe-curto'].every(x => a2.n.includes(x)) && a2.i.join() === '0,1,2', a2);
  await sleep(1500);
  await page.evaluate(() => { const b = document.querySelector('#signup-arroba-box').parentElement; b.classList.remove('mov-arroba-novo'); });
  // repintar o mesmo resultado (troca de idioma, por exemplo) não anima de novo
  const rep = await page.evaluate(() => { document.dispatchEvent(new Event('i18n:changed')); return NOMES('#signup-arroba-box').concat(NOMES('#signup-arroba-msg')); });
  check(`${tag}: @ repintado com o mesmo resultado não anima`, !rep.length, rep);
  await page.click('#signup-arroba-sugg button');
  await sleep(40);
  const livre = await page.evaluate(() => NOMES('#signup-arroba-box').concat(NOMES('#signup-arroba-msg')));
  if (reduce) check(`${tag}: @ livre, menos movimento: nada anima`, !livre.length, livre);
  else check(`${tag}: @ livre: ✅ carimba e a luz verde passa no campo`, livre.includes('mov-check-carimbo') && livre.includes('mov-luz-campo'), livre);
  check(`${tag}: passo 3 sem rolagem de lado`, (await sobra(page)) <= 0);
  // A1: Voltar
  await sleep(400);
  await page.click('#gate-signup-data .cad-voltar');
  await page.waitForSelector('#gate-signup-method', { state: 'visible' });
  await sleep(40);
  const volta = await page.evaluate(() => { const c = document.querySelector('#gate-signup-method > .gate-card');
    return { cls: c.className, de: c.querySelector('.cad-progress > span').style.getPropertyValue('--mov-de'), n: NOMES(c) }; });
  if (!reduce) check(`${tag}: Voltar: conteúdo entra pela esquerda e a barra volta de 100%`, volta.cls.includes('mov-passo-volta') && volta.de === '100%' && volta.n.includes('mov-vem-esq') && !volta.n.includes('mov-vem-dir'), volta);
  await sleep(600);
  check(`${tag}: a marca da troca de passo sai sozinha`, !(await page.evaluate(() => document.querySelector('#gate-signup-method > .gate-card').className.includes('mov-passo'))));
  check(`${tag}: sem erros na página`, errors.length === 0, errors);
  await ctx.close();
}

async function abrirSite(browser, port, s, { reduce, largura }){
  const { ctx, page, errors } = await contexto(browser, { reduce, largura });
  await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase|\/shared\/vendor\/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await page.addInitScript(() => { try { sessionStorage.setItem('guest_mode', '1'); localStorage.setItem('ui-language', 'pt-BR'); } catch (e) {} });
  await page.goto(`http://127.0.0.1:${port}/${s}/index.html`);
  await page.waitForFunction(() => typeof STATE !== 'undefined' && typeof renderMyClassLogsView === 'function' && typeof loadFriendsSuggestions === 'function', null, { timeout: 20000 });
  await sleep(300);
  return { ctx, page, errors };
}
// Palco por cima de tudo, com o elemento de verdade dentro (a tela de verdade pode estar escondida).
const PALCO = (id) => {
  document.getElementById('teste-palco')?.remove();
  const p = document.createElement('div'); p.id = 'teste-palco';
  p.style.cssText = 'position:fixed;inset:0;z-index:99999;background:var(--paper);padding:12px;overflow:auto;';
  document.body.append(p);
  let el = document.getElementById(id); if (!el){ el = document.createElement('div'); el.id = id; }
  el.hidden = false; el.style.display = 'block'; p.append(el); return true;
};

async function aulas(browser, port, s, { reduce = false, largura = 375 } = {}){
  const tag = `${s} Aulas${reduce ? ' (menos movimento)' : ''} ${largura}px`;
  const { ctx, page, errors } = await abrirSite(browser, port, s, { reduce, largura });
  await page.evaluate(`(${PALCO})('my-class-logs-content')`);
  await page.evaluate(async () => {
    CURRENT_USER = { id: 'aluna-1' };
    const d = (n) => { const x = new Date(); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
    window.fetchMyClassLogs = async () => [
      { id: 1, class_date: d(-2), topic: 'Os números', homework: 'Página 3' },
      { id: 2, class_date: d(-9), topic: 'Apresentações' },
      { id: 3, class_date: d(-16), topic: 'Saudações' },
      { id: 4, class_date: d(5), topic: 'Na padaria' }];
    MY_CLASS_LOGS_STATE.view = 'list'; MY_CLASS_LOGS_STATE.cal = null; MY_CLASS_LOGS_STATE.selected = null;
    await renderMyClassLogsView();
  });
  await sleep(60);
  const b0 = await page.evaluate(() => ({ n: NOMES('#my-class-logs-content'), itens: document.querySelectorAll('#my-class-logs-content .mov-cartao').length }));
  if (reduce) check(`${tag}: chegada, menos movimento: nada anima`, !b0.n.length, b0);
  else check(`${tag}: chegada: aulas sobem em cascata`, b0.n.includes('mov-cartao') && b0.itens >= 4, b0);
  await sleep(700);
  // Lista -> Calendário (peça comum dos menus de abas desde 2026-12-24, opção B): o destaque desliza da aba Lista até a
  // Calendário, a cópia da lista sai para a esquerda (0,15 s) e o calendário entra pela DIREITA (64 px, 0,3 s, depois da saída).
  await page.click('[data-my-classlog-view="calendar"]');
  await sleep(40);
  const b1 = await page.evaluate(TROCA_DE_ABA, '.class-log-views');
  if (reduce) check(`${tag}: Lista -> Calendário, menos movimento: nada anima`, !b1.destaque && !b1.copias && !b1.entra, b1);
  else {
    check(`${tag}: Lista -> Calendário: o destaque desliza da Lista até o Calendário`, b1.destaque && b1.destaqueDe < b1.destaqueAte, b1);
    check(`${tag}: Lista -> Calendário: a lista antiga sai para a esquerda e esmaece`, b1.copias > 0 && b1.sai === 'translateX(-24px)', b1);
    check(`${tag}: Lista -> Calendário: o calendário entra pela direita, 64 px em 0,3 s depois da saída`, b1.entra === 'translateX(64px)' && b1.dur === 300 && b1.atraso === 150, b1);
    check(`${tag}: abas e próximas aulas não deslizam`, !b1.abasAndam && !(b1.prox || []).length, b1);
  }
  check(`${tag}: calendário sem rolagem de lado`, (await sobra(page)) <= 0);
  await sleep(450);
  // mês seguinte: entra pela direita; anterior: pela esquerda; "Hoje" no mesmo mês: nada
  await page.click('[data-cal-nav="1"]'); await sleep(30);
  const m1 = await page.evaluate(() => NOMES('.cal-grid').concat(NOMES('.cal-title')));
  await sleep(350);
  await page.click('[data-cal-nav="-1"]'); await sleep(30);
  const m2 = await page.evaluate(() => NOMES('.cal-grid'));
  await sleep(350);
  const hoje = await page.$('[data-cal-nav="0"]');
  let m3 = [];
  if (hoje){ await hoje.click(); await sleep(30); m3 = await page.evaluate(() => NOMES('.cal-grid')); }
  if (reduce) check(`${tag}: mês, menos movimento: nada anima`, !m1.length && !m2.length, { m1, m2 });
  else check(`${tag}: mês: seguinte pela direita, anterior pela esquerda, "Hoje" no mesmo mês parado`, m1.includes('mov-vem-dir') && m2.includes('mov-vem-esq') && !m3.length, { m1, m2, m3 });
  // dia tocado
  await page.click('.cal-cell.has-items'); await sleep(30);
  const dia = await page.evaluate(() => ({ cel: NOMES('.cal-cell.is-selected'), lista: NOMES('.class-log-list') }));
  if (reduce) check(`${tag}: dia, menos movimento: nada anima`, !dia.cel.length && !(dia.lista || []).length, dia);
  else check(`${tag}: dia tocado pula e as aulas dele descem`, dia.cel.includes('mov-pula') && (dia.lista || []).includes('mov-desce'), dia);
  await sleep(400);
  // Calendário -> Lista: pela esquerda
  await page.click('[data-my-classlog-view="list"]'); await sleep(40);
  const b2 = await page.evaluate(TROCA_DE_ABA, '.class-log-views');
  if (!reduce) check(`${tag}: Calendário -> Lista: a lista entra pela esquerda e o calendário sai pela direita`, b2.entra === 'translateX(-64px)' && b2.sai === 'translateX(24px)', b2);
  // clicar na aba que já está aberta não desliza
  await sleep(500);
  await page.click('[data-my-classlog-view="list"]'); await sleep(40);
  const b3 = await page.evaluate(TROCA_DE_ABA, '.class-log-views');
  check(`${tag}: tocar na aba já aberta não desliza`, !b3.destaque && !b3.copias && !b3.entra, b3);
  check(`${tag}: sem rolagem de lado`, (await sobra(page)) <= 0);
  check(`${tag}: sem erros na página`, errors.length === 0, errors);
  await ctx.close();
}

async function amigos(browser, port, s, { reduce = false, largura = 375 } = {}){
  const tag = `${s} amigos${reduce ? ' (menos movimento)' : ''} ${largura}px`;
  const { ctx, page, errors } = await abrirSite(browser, port, s, { reduce, largura });
  await page.evaluate(`(${PALCO})('friends-suggest')`);
  await page.evaluate(async () => {
    // a delegação de cliques da tela de Amigos, ligada num quadro em volta das sugestões (como o #friends-content de verdade)
    const caixa = document.createElement('div'); const sug = document.getElementById('friends-suggest');
    sug.before(caixa); caixa.append(sug); wireFriendsView(caixa);
    window.__redesenhos = 0; window.__avisos = [];
    window.showToast = (m) => window.__avisos.push(m);
    window.renderFriendsView = async () => { window.__redesenhos++; };
    window.refreshFriendRequestCount = () => {}; window.refreshFriendsRankingViews = () => {};
    window.sendFriendRequest = async () => ({ ok: true, data: { status: 'pending' } });
    window.friendsRpc = async () => ({ ok: true });
    const gente = ['Ana Teste', 'Bia Teste', 'Caio Teste', 'Duda Teste'].map((n, i) => ({ user_id: 'u' + i, display_name: n, username: 'teste' + i, reason: 'ranking' }));
    supabaseClient.rpc = async (nome) => nome === 'friend_suggestions' ? { data: gente, error: null } : { data: null, error: null };
    await loadFriendsSuggestions();
  });
  await sleep(60);
  const c0 = await page.evaluate(() => ({ n: NOMES('#friends-suggest'), itens: document.querySelectorAll('.friend-suggest-card.mov-cartao').length }));
  if (reduce) check(`${tag}: chegada, menos movimento: nada anima`, !c0.n.length, c0);
  else check(`${tag}: chegada: sugestões sobem em cascata`, c0.n.includes('mov-cartao') && c0.itens === 4, c0);
  await sleep(700);
  // Adicionar
  await page.click('.friend-suggest-card[data-suggest-row="u1"] .friend-suggest-add');
  await sleep(120);
  const c1 = await page.evaluate(() => { const b = document.querySelector('[data-suggest-row="u1"] .friend-suggest-add');
    return b ? { txt: b.textContent.trim(), cls: b.className, n: NOMES(b), bg: getComputedStyle(b).backgroundColor,
      ok: getComputedStyle(document.documentElement).getPropertyValue('--success-fill').trim(), linhas: Math.round(b.getBoundingClientRect().height),
      cabe: b.scrollWidth <= b.clientWidth + 1, avisos: window.__avisos, redes: window.__redesenhos } : { avisos: window.__avisos, redes: window.__redesenhos, sumiu: true }; });
  check(`${tag}: o aviso "Pedido enviado!" de cima continua (o /pt é em inglês)`, c1.avisos.length === 1 && /enviado|sent/i.test(c1.avisos[0]), c1);
  if (reduce) check(`${tag}: Adicionar, menos movimento: redesenha na hora, como antes`, c1.redes === 1, c1);
  else {
    check(`${tag}: Adicionar vira "✓ Pedido enviado!" verde e o ✓ carimba`, /✓\s*(Pedido enviado!|Request sent!)/.test(c1.txt) && c1.cls.includes('mov-enviado') && c1.n.includes('mov-check-carimbo'), c1);
    check(`${tag}: "✓ Pedido enviado!" cabe numa linha`, c1.cabe, c1);
    check(`${tag}: ainda não redesenhou (o botão fica à vista)`, c1.redes === 0, c1);
    await sleep(800);
    const sai = await page.evaluate(() => { const c = document.querySelector('[data-suggest-row="u1"]'); return c ? { cls: c.className, n: NOMES(c) } : null; });
    check(`${tag}: depois, o cartão sai da fileira`, sai && sai.cls.includes('mov-sai-da-fila') && sai.n.includes('mov-some') && sai.n.includes('mov-fecha-vao'), sai);
    await sleep(600);
    const fim = await page.evaluate(() => ({ some: !document.querySelector('[data-suggest-row="u1"]'), redes: window.__redesenhos }));
    check(`${tag}: o cartão sai e só então a tela é redesenhada`, fim.some && fim.redes === 1, fim);
  }
  // ✕
  await page.click('.friend-suggest-card[data-suggest-row="u2"] .friend-suggest-x');
  await sleep(60);
  const x0 = await page.evaluate(() => { const c = document.querySelector('[data-suggest-row="u2"]'); return c ? NOMES(c) : 'sumiu'; });
  if (reduce) check(`${tag}: ✕, menos movimento: some na hora`, x0 === 'sumiu', x0);
  else {
    check(`${tag}: ✕: o cartão some e o vão fecha`, Array.isArray(x0) && x0.includes('mov-some'), x0);
    await sleep(600);
    check(`${tag}: ✕: o cartão sai de vez`, await page.evaluate(() => !document.querySelector('[data-suggest-row="u2"]')));
  }
  check(`${tag}: sem rolagem de lado`, (await sobra(page)) <= 0);
  // ✕ no último cartão esconde a seção, como antes
  await page.evaluate(() => document.querySelectorAll('[data-suggest-row]').forEach((c, i, l) => { if (i < l.length - 1) c.remove(); }));
  await page.click('.friend-suggest-x'); await sleep(reduce ? 60 : 600);
  check(`${tag}: ✕ no último cartão esconde as sugestões`, await page.evaluate(() => document.getElementById('friends-suggest').hidden));
  check(`${tag}: sem erros na página`, errors.length === 0, errors);
  await ctx.close();
}

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const browser = await chromium.launch();
  try {
    for (const largura of [375, 430, 1280]) await cadastro(browser, port, { largura });
    await cadastro(browser, port, { reduce: true });
    for (const s of ['fr', 'zh', 'pt']){
      await aulas(browser, port, s); await amigos(browser, port, s);
    }
    for (const largura of [430, 1280]){ await aulas(browser, port, 'fr', { largura }); await amigos(browser, port, 'fr', { largura }); }
    await aulas(browser, port, 'fr', { reduce: true }); await amigos(browser, port, 'fr', { reduce: true });
  } finally { await browser.close(); server.close(); }
  console.log(`\n${passed} passaram, ${failed} falharam`);
  process.exit(failed ? 1 : 0);
})();
