// Cinco lugares novos de animação (autora, 2026-12-16; prévia "6 lugares novos para animação", sem o Painel e sem a tremidinha):
// 1. Ranking: você subiu de posição (a linha desliza passando pelos outros e o número acompanha; dura uma cena).
// 2. "Você escreveu" aparece num varrido rápido (revelar), e a palavra errada NÃO treme.
// 3. Ponto de verificação aprovado: os ✓ da lista "Agora você já sabe" carimbam um por um.
// 4. Cutucar: o botão afunda, vira "Cutucado" com um pulinho e a mãozinha acena.
// 5. Sino: aviso novo faz o número pular e o sino balançar; ao abrir, os avisos entram em cascata.
// Nos 3 sites, com os arquivos de produção e a rede stubada; "menos movimento" desliga tudo. Registro: docs/historico/38-animacoes.md.
// Rodar: node tests/animacoes/test_cinco_lugares.js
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

async function abrir(browser, port, site, { reduce = false } = {}){
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 }, reducedMotion: reduce ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase|\/shared\/vendor\/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await page.addInitScript(() => { try { sessionStorage.setItem('guest_mode', '1'); localStorage.setItem('ui-language', 'pt-BR'); } catch (e) {} });
  await page.goto(`http://127.0.0.1:${port}/${site}/index.html`);
  await page.waitForFunction(() => typeof STATE !== 'undefined' && typeof movRankingSubiu === 'function' && typeof friendsNudge === 'function', null, { timeout: 20000 });
  await sleep(300);
  return { ctx, page, errors };
}

// Lista do Ranking com 8 pessoas; você (u4) está em 4º agora e estava em 7º. Usa o caminho de verdade (animateOwnRowRankChange).
const RANKING = ({ antes }) => {
  CURRENT_USER = { id: 'u4' };
  const rows = Array.from({ length: 8 }, (_, i) => ({ user_id: 'u' + (i + 1), rank: i + 1, amount: 1000 - i * 100, profile: { display_name: 'Pessoa ' + (i + 1) } }));
  const lista = document.createElement('div');
  lista.className = 'leaderboard-list'; lista.id = 'teste-ranking';
  lista.innerHTML = rows.map(r => `<div class="leaderboard-row ${r.user_id === 'u4' ? 'me' : ''}" data-user-id="${r.user_id}"><div class="leaderboard-rank">${leaderboardRankBadge(r.rank)}</div><div class="leaderboard-info">${r.profile.display_name}</div></div>`).join('');
  document.body.prepend(lista);
  const semana = leaderboardCurrentWeekStart();
  localStorage.setItem('leaderboard_last_rank', JSON.stringify({ scope: 'all', weekStart: semana, rank: antes }));
  window.fireNotificationEvent = () => {};
  animateOwnRowRankChange(lista.querySelector('.me'), 'all', semana, rows);
  return true;
};
const numeros = () => [...document.querySelectorAll('#teste-ranking .leaderboard-rank')].map(e => e.textContent.trim());
const animando = () => [...document.querySelectorAll('#teste-ranking .leaderboard-row')].map(r => r.getAnimations().length > 0);

async function site(browser, port, s){
  const { ctx, page, errors } = await abrir(browser, port, s);

  // ---------- 1. Ranking ----------
  await page.evaluate(RANKING, { antes: 7 });
  const r0 = await page.evaluate(() => ({ n: [...document.querySelectorAll('#teste-ranking .leaderboard-rank')].map(e => e.textContent.trim()),
    a: [...document.querySelectorAll('#teste-ranking .leaderboard-row')].map(r => r.getAnimations().length > 0),
    tempo: (() => { const a = document.querySelector('#teste-ranking .me').getAnimations()[0]; const t = a && a.effect.getTiming(); return t && (t.delay + t.duration); })() }));
  check(`${s}: ranking, subiu: a sua linha e as 3 pessoas que você passou se mexem (as outras não)`, r0.a.join() === 'false,false,false,true,true,true,true,false', r0.a);
  check(`${s}: ranking, subiu: dura uma cena (espera + deslize = 1200 ms)`, r0.tempo === 1200, r0.tempo);
  check(`${s}: ranking, subiu: começa mostrando você em 7º e quem foi passado uma posição acima`, r0.n.slice(3, 7).join() === '7,4,5,6', r0.n);
  await sleep(1500);
  const r1 = await page.evaluate(() => ({ n: [...document.querySelectorAll('#teste-ranking .leaderboard-rank')].map(e => e.textContent.trim()),
    a: [...document.querySelectorAll('#teste-ranking .leaderboard-row')].some(r => r.getAnimations().length > 0) }));
  check(`${s}: ranking, subiu: no fim os números são os de verdade e nada se mexe mais`, r1.n.slice(3).join() === '4,5,6,7,8' && !r1.a, r1);
  await page.evaluate(() => document.getElementById('teste-ranking').remove());
  // Desceu: fica o deslize simples de antes (só a sua linha, por transição)
  await page.evaluate(RANKING, { antes: 2 });
  const d = await page.evaluate(() => ({ t: document.querySelector('#teste-ranking .me').style.transform, outros: [...document.querySelectorAll('#teste-ranking .leaderboard-row:not(.me)')].some(r => r.getAnimations().length > 0) }));
  check(`${s}: ranking, desceu: continua o deslize simples de antes, sem mexer nos outros`, /translateY/.test(d.t) && !d.outros, d);
  await page.evaluate(() => document.getElementById('teste-ranking').remove());

  // ---------- 2. "Você escreveu" ----------
  const v = await page.evaluate(() => {
    const box = document.createElement('div');
    box.innerHTML = '<div class="painel-resposta is-err"><div class="pr-sua"><span class="pr-sua-rot">Você escreveu</span><div class="typed-attempt">Je <span class="conj-x">veux</span> un café</div></div></div>'
      + '<div class="wrong-feedback"><div class="feedback-inner-box"><div class="typed-attempt">xx</div></div></div>'
      + '<ul class="rb-typed-list"><li><div class="typed-attempt">yy</div></li></ul>';
    document.body.append(box);
    const cs = el => { const c = getComputedStyle(el); return c.animationName + ' ' + c.animationDuration + ' ' + c.animationDelay; };
    const out = { painel: cs(box.querySelector('.pr-sua .typed-attempt')), licao: cs(box.querySelector('.wrong-feedback .typed-attempt')),
      banco: getComputedStyle(box.querySelector('.rb-typed-list .typed-attempt')).animationName, x: getComputedStyle(box.querySelector('.conj-x')).animationName };
    box.remove(); return out;
  });
  check(`${s}: "Você escreveu" no painel de resposta entra num varrido de 0,25 s depois de 0,16 s`, v.painel === 'mov-varrer 0.25s 0.16s', v.painel);
  check(`${s}: "Sua resposta" do erro da lição também`, v.licao === 'mov-varrer 0.25s 0.16s', v.licao);
  check(`${s}: a lista do Banco ("O que foi digitado ao errar") fica parada`, v.banco === 'none', v.banco);
  check(`${s}: a palavra errada não treme (decisão da autora)`, v.x === 'none', v.x);

  // ---------- 3. Ponto de verificação aprovado ----------
  const fonte = fs.readFileSync(path.join(ROOT, 'shared/core/modulos-niveis.js'), 'utf8');
  check(`${s}: a tela de módulo concluído numera as linhas da lista (--mov-i)`, /class="module-skill-item" style="--mov-i:\$\{i\}"/.test(fonte));
  const c = await page.evaluate(() => {
    const box = document.createElement('div');
    box.innerHTML = '<div class="module-complete"><div class="module-skills">' + [0, 1, 2, 9].map(i => `<div class="module-skill-item" style="--mov-i:${i}"><span class="module-skill-check">✓</span><span>x</span></div>`).join('') + '</div></div>';
    document.body.append(box);
    const r = [...box.querySelectorAll('.module-skill-check')].map(e => { const c = getComputedStyle(e); return c.animationName + ' ' + c.animationDuration + ' ' + c.animationDelay; });
    const linha = getComputedStyle(box.querySelector('.module-skill-item')).animationName;
    box.remove(); return { r, linha };
  });
  check(`${s}: ponto de verificação: cada ✓ carimba 0,08 s depois do anterior (0,3 s cada)`,
    c.r.slice(0, 3).join('|') === 'mov-check-carimbo 0.3s 0.53s|mov-check-carimbo 0.3s 0.61s|mov-check-carimbo 0.3s 0.69s' && c.linha === 'mov-entrar', c);
  check(`${s}: ponto de verificação: lista longa não espera demais (a 10ª linha chega com a 8ª)`, c.r[3].endsWith('1.09s'), c.r[3]);

  // ---------- 4. Cutucar ----------
  const n = await page.evaluate(async () => {
    let wrap = document.getElementById('friends-content');
    if (!wrap){ wrap = document.createElement('div'); wrap.id = 'friends-content'; document.body.append(wrap); }
    wrap.insertAdjacentHTML('beforeend', '<div data-friend-duo="amiga-1" data-friend-name="Ana"></div>');
    FRIENDS_STATE.duo = { 'amiga-1': { can_nudge: true, nudged_today: false, studied_today: false, joint_streak: 0 } };
    friendsDecorateDuo();
    let solta; window.friendsRpc = () => new Promise(r => { solta = () => r({ ok: true }); });
    const btn = wrap.querySelector('[data-friend-nudge]');
    const p = friendsNudge('amiga-1', btn);
    const aperto = btn.getAnimations().length > 0;
    await new Promise(r => setTimeout(r, 200)); solta(); await p;
    const span = wrap.querySelector('[data-friend-duo="amiga-1"] .friend-nudged');
    const mao = span && span.querySelector('.friend-nudged-mao');
    return { aperto, classe: !!span && span.classList.contains('mov-cutucou'), pulo: span && getComputedStyle(span).animationName,
      aceno: mao && (getComputedStyle(mao).animationName + ' ' + getComputedStyle(mao).animationDuration), texto: span && span.textContent.replace(/\s+/g, ' ').trim() };
  });
  check(`${s}: cutucar: o botão afunda no toque`, n.aperto, n);
  check(`${s}: cutucar: "Cutucado" entra com um pulinho e a mãozinha acena por 0,5 s`, n.classe && n.pulo === 'mov-pulinho' && n.aceno === 'mov-aceno 0.5s', n);
  check(`${s}: cutucar: o texto continua "👋 Cutucado"`, /^👋 \S+/.test(n.texto || ''), n.texto);

  // ---------- 5. Sino ----------
  const b = await page.evaluate(async () => {
    const btn = document.getElementById('notifications-topbar-btn');
    NOTIFICATION_UNREAD_COUNT = 2; renderNotificationBellBadge();
    const primeira = btn.classList.contains('mov-sino-novo');
    NOTIFICATION_UNREAD_COUNT = 3; renderNotificationBellBadge();
    const subiu = btn.classList.contains('mov-sino-novo');
    const badge = getComputedStyle(document.getElementById('notifications-badge')).animationName;
    const emo = btn.querySelector(':scope > .emo');
    const balanco = emo ? getComputedStyle(emo).animationName + ' ' + getComputedStyle(emo).animationDuration : 'sem .emo';
    await new Promise(r => setTimeout(r, 900));
    const saiu = !btn.classList.contains('mov-sino-novo');
    NOTIFICATION_UNREAD_COUNT = 1; renderNotificationBellBadge();
    const desceu = btn.classList.contains('mov-sino-novo');
    // Lista: os grupos e avisos entram em cascata (peça dos cartões)
    const agora = new Date().toISOString();
    window.fetchRecentNotifications = async () => [1, 2, 3].map(i => ({ id: i, created_at: agora, read_at: null, category: 'sistema', title: 'Aviso ' + i, body: 'Texto ' + i }));
    await renderNotificationDropdown();
    const itens = [...document.querySelectorAll('#notifications-list .notification-group, #notifications-list .notification-row')];
    const cascata = itens.map(e => e.classList.contains('mov-cartao') ? e.style.getPropertyValue('--mov-i') : '-').join(',');
    // P-179 (2026-12-17): "Marcar todos como lidos" redesenha a lista sem a cascata de novo.
    await new Promise(r => setTimeout(r, 700));
    const antes = CURRENT_USER;
    CURRENT_USER = { id: 'conta-sino' };
    const cadeia = { update(){ return this; }, select(){ return this; }, eq(){ return this; }, neq(){ return this; }, is(){ return this; }, then(r){ r({ error: null, count: 0 }); } };
    const fromOriginal = supabaseClient.from;
    supabaseClient.from = () => cadeia;
    await markAllNotificationsRead();
    await new Promise(r => setTimeout(r, 80));
    const marcarTodos = [...document.querySelectorAll('#notifications-list .notification-row')];
    const marcarTodosCascata = marcarTodos.some(e => e.classList.contains('mov-cartao'));
    supabaseClient.from = fromOriginal;
    // P-178 (2026-12-17): sem conta o sino zera, e a 1ª contagem depois do login não balança o sino.
    CURRENT_USER = null;
    await refreshNotificationUnreadCount();
    NOTIFICATION_UNREAD_COUNT = 3; renderNotificationBellBadge();
    const login = btn.classList.contains('mov-sino-novo');
    CURRENT_USER = antes;
    return { primeira, subiu, badge, balanco, saiu, desceu, cascata, marcarTodos: marcarTodos.length, marcarTodosCascata, login };
  });
  check(`${s}: sino: a primeira contagem (ao entrar) não anima`, !b.primeira, b);
  check(`${s}: sino: aviso novo faz o número pular e o sino balançar por 0,6 s`, b.subiu && b.badge === 'mov-pulo-numero' && b.balanco === 'mov-balanco 0.6s', b);
  check(`${s}: sino: a marca sai sozinha e o número que desce não anima`, b.saiu && !b.desceu, b);
  check(`${s}: sino: ao abrir, o grupo e os 3 avisos entram um depois do outro`, b.cascata === '0,1,2,3', b.cascata);
  check(`${s}: sino: "Marcar todos como lidos" redesenha a lista sem a cascata de novo`, b.marcarTodos === 3 && !b.marcarTodosCascata, b);
  check(`${s}: sino: a 1ª contagem depois de entrar na conta não balança o sino`, !b.login, b);

  check(`${s}: sem erro na página`, errors.length === 0, errors);
  await ctx.close();

  // ---------- Menos movimento: nada se mexe ----------
  {
    const { ctx, page } = await abrir(browser, port, s, { reduce: true });
    await page.evaluate(RANKING, { antes: 7 });
    const r = await page.evaluate(() => ({ anim: [...document.querySelectorAll('#teste-ranking .leaderboard-row')].some(r => r.getAnimations().length > 0),
      n: [...document.querySelectorAll('#teste-ranking .leaderboard-rank')].map(e => e.textContent.trim()).slice(3).join() }));
    check(`${s}: menos movimento: o ranking já aparece no lugar certo, sem deslize`, !r.anim && r.n === '4,5,6,7,8', r);
    const z = await page.evaluate(() => {
      const box = document.createElement('div');
      box.innerHTML = '<div class="painel-resposta"><div class="pr-sua"><div class="typed-attempt">a</div></div></div><div class="module-complete"><div class="module-skill-item" style="--mov-i:1"><span class="module-skill-check">✓</span></div></div>';
      document.body.append(box);
      const t = box.querySelector('.typed-attempt');
      const out = [getComputedStyle(t).animationName, getComputedStyle(t).maskImage || getComputedStyle(t).webkitMaskImage, getComputedStyle(box.querySelector('.module-skill-check')).animationName];
      NOTIFICATION_UNREAD_COUNT = 1; renderNotificationBellBadge(); NOTIFICATION_UNREAD_COUNT = 4; renderNotificationBellBadge();
      out.push(document.getElementById('notifications-topbar-btn').classList.contains('mov-sino-novo'));
      return out;
    });
    check(`${s}: menos movimento: "Você escreveu" aparece inteiro, ✓ parados e o sino não balança`, z.join() === 'none,none,none,false', z);
    await ctx.close();
  }
}

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const browser = await chromium.launch();
  try {
    for (const s of ['fr', 'zh', 'pt']) await site(browser, port, s);
  } finally { await browser.close(); server.close(); }
  console.log(`Cinco lugares novos de animação: ${passed}/${passed + failed}`);
  process.exit(failed ? 1 : 0);
})();
