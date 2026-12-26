// Mural, Meus cartões, barra da lição e menus de abas (autora, 2026-12-24; prévias "Mural, Meus cartões, barra da lição e
// Aulas da professora" (Mural na opção A) e "destaque que desliza nos menus de abas" (opção B, nas seis famílias)).
// 1. Mural (professora e aluna): o recado publicado desce no topo e os que já estavam deslizam para dar lugar; nada de
//    "Carregando" no meio. Abrir o Mural (1ª vez) não anima.
// 2. Meus cartões: o cartão criado desce no topo com o fundo colorido por um instante e o número de "Ativos" pula.
// 3. Barra da lição: ao chegar a 100% (de menos), brilho e pulinho uma vez; voltar a 100% já cheia não repete.
// 4. Menus de abas (peça comum de movimento.js, por delegação): o destaque desliza da aba antiga até a nova; o conteúdo antigo
//    sai para o outro lado (0,15 s) e o novo entra do lado da aba escolhida (64 px, 0,3 s). Casos: abas que trocam por
//    `hidden` (Aulas da professora), menu redesenhado na hora (Banco), menu que some e volta depois da rede (Ranking), aba
//    sublinhada com <a> (Analytics), Perfil (cada tela com o seu menu), Conjugação (fr), barra da Revisão (ações: nada anda).
//    Ao terminar, nada fica para trás (peça, cópias, estilos).
// Nos 3 sites, com os arquivos de produção e a rede stubada; "menos movimento" desliga tudo; sem rolagem de lado no
// iPhone SE (375 px), no iPhone 16 Pro Max (430 px) e no computador (1280 px). Registro: docs/historico/38-animacoes.md.
// Rodar: node tests/animacoes/test_mural_cartoes_abas.js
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
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x).slice(0, 500) : ''); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));

// Palco por cima de tudo, no topo da tela.
const PALCO = (html) => {
  let p = document.getElementById('teste-palco');
  if (!p){ p = document.createElement('div'); p.id = 'teste-palco'; p.style.cssText = 'position:fixed;inset:0;z-index:99999;background:var(--paper);padding:12px;overflow:auto;'; document.body.append(p); }
  p.innerHTML = html; return p;
};
// O que a troca de aba pôs para andar num menu (procura o menu pelo seletor): peça do destaque, cópias e conteúdo novo.
const TROCA = (sel) => {
  const menu = [...document.querySelectorAll(sel)].find(m => m.getClientRects().length); if (!menu) return null;
  const pai = menu.parentElement;
  const anda = (el) => el.getAnimations().find(a => !a.animationName && /translate/.test(JSON.stringify(a.effect.getKeyframes())));
  const d = menu.querySelector(':scope > .mov-destaque'), ad = d && d.getAnimations()[0];
  const kd = ad ? ad.effect.getKeyframes() : null;
  const x = (k) => k ? Number((/translate\(([-\d.]+)px/.exec(k.transform) || [])[1]) : null;
  const copias = pai.querySelectorAll(':scope > .mov-aba-copia');
  const ac = copias[0] && anda(copias[0]);
  const kids = [...pai.children], i = kids.indexOf(menu);
  const novo = kids.find((c, k) => k > i && !c.classList.contains('mov-aba-copia') && c.getClientRects().length);
  const ae = novo && anda(novo);
  const ativa = [...menu.children].find(b => b.matches('.is-active, .active, [aria-selected="true"], [aria-current="page"], [aria-pressed="true"]'));
  const cd = d ? getComputedStyle(d) : null;
  return { destaque: !!ad, de: kd && x(kd[0]), ate: kd && x(kd[kd.length - 1]), dur: ad ? ad.effect.getTiming().duration : 0,
    fundoDestaque: cd && cd.backgroundColor, bordaBaixo: cd && cd.borderBottomWidth, fundoAtiva: ativa && getComputedStyle(ativa).backgroundColor,
    copias: copias.length, sai: ac ? ac.effect.getKeyframes().slice(-1)[0].transform : null,
    entra: ae ? ae.effect.getKeyframes()[0].transform : null, durEntra: ae ? ae.effect.getTiming().duration : 0, atraso: ae ? ae.effect.getTiming().delay : 0,
    abasAndam: [...menu.children].some(b => !b.classList.contains('mov-destaque') && anda(b)),
    // a cópia é só desenho: nenhum elemento dela tem classe (fora a marca da própria cópia), id, data-* ou aria-*
    copiaLimpa: [...copias].every(c => [...c.querySelectorAll('*')].every(e => !e.attributes.length || [...e.attributes].every(a => a.name === 'style' || !/^(id|class|data-|aria-|role|tabindex|href)/.test(a.name)))
      && [...c.attributes].every(a => !/^(id|data-|role)/.test(a.name))),
    largura: document.documentElement.scrollWidth - document.documentElement.clientWidth };
};
// Depois que tudo terminou: nada sobrou.
const SOBROU = () => ({ pecas: document.querySelectorAll('.mov-destaque, .mov-aba-copia').length, menus: document.querySelectorAll('.mov-destaque-menu').length,
  recorte: document.querySelectorAll('[style*="overflow-x: clip"]').length, posicao: [...document.querySelectorAll('.deck-topbar, .leaderboard-tabs, .conj-modes, .p-abas, .rb-tabs')].filter(m => m.style.position).length });

async function abrir(browser, port, site, { reduce = false, largura = 375 } = {}){
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: largura, height: 800 }, reducedMotion: reduce ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase|\/shared\/vendor\/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await page.addInitScript(() => { try { sessionStorage.setItem('guest_mode', '1'); localStorage.setItem('ui-language', 'pt-BR'); } catch (e) {} });
  await page.addInitScript(`window.PALCO = ${PALCO}; window.TROCA = ${TROCA}; window.SOBROU = ${SOBROU};`);
  await page.goto(`http://127.0.0.1:${port}/${site}/index.html`);
  await page.waitForFunction(() => typeof STATE !== 'undefined' && typeof movListaDepois === 'function' && typeof mountMuralBoard === 'function' && typeof renderMyFlashcardsView === 'function', null, { timeout: 20000 });
  await sleep(300);
  return { ctx, page, errors };
}

async function mural(page, tag, reduce, papel){
  await page.evaluate((papel) => {
    CURRENT_USER = { id: papel === 'teacher' ? 'prof-1' : 'aluna-1' };
    const autor = (id, name) => ({ id, name, avatar: null });
    const post = (id, txt, prof, min) => ({ id, kind: 'post', by_teacher: prof, author: prof ? autor('prof-1', 'Prof. Teste') : autor('aluna-2', 'Duda Teste'),
      body: txt, created_at: new Date(Date.now() - min * 60000).toISOString(), comments: [], attachments: [], can_edit: true, can_delete: true });
    window.__posts = [post(2, 'Tarefa da semana: ler o diálogo.', true, 60), post(1, 'Alguém quer praticar no sábado?', false, 300)];
    window.__rpc = [];
    window.muralRpc = async (name, args) => {
      window.__rpc.push(name);
      if (name === 'mural_feed') return { posts: window.__posts.slice(), is_teacher: papel === 'teacher', classroom: { id: 7, name: 'Turma Teste', cover_color: null } };
      if (name === 'mural_create_post'){ window.__posts.unshift(post(3, args.p_body, papel === 'teacher', 0)); return { id: 3 }; }
      return {};
    };
    window.muralSideHTML = async () => '';
    const host = PALCO('<div id="teste-mural"></div>').firstElementChild;
    mountMuralBoard(host, { role: papel, classroomId: 7 }, 'prof-1');
  }, papel);
  await page.waitForFunction(() => document.querySelectorAll('#teste-mural .mural-post').length === 2, null, { timeout: 5000 });
  await sleep(50);
  const abriu = await page.evaluate(() => [...document.querySelectorAll('#teste-mural .mural-post')].some(p => p.getAnimations().length));
  check(`${tag}: abrir o Mural não anima os recados`, !abriu);
  await page.click('#teste-mural .mc-composer-open');
  await page.fill('#teste-mural .mural-composer-text', 'Recado novo de teste');
  await page.evaluate(() => { window.__carregando = false; const feed = document.querySelector('#teste-mural .mural-feed');
    new MutationObserver(() => { if (feed.querySelector('.loading, [class*="loading"]')) window.__carregando = true; }).observe(feed, { childList: true, subtree: true }); });
  await page.click('#teste-mural .mural-publish');
  await page.waitForFunction(() => document.querySelectorAll('#teste-mural .mural-post').length === 3, null, { timeout: 5000 });
  await sleep(30);
  const r = await page.evaluate(() => {
    const posts = [...document.querySelectorAll('#teste-mural .mural-post')];
    const novo = posts.find(p => p.dataset.postId === '3');
    return { primeiro: posts[0].dataset.postId, novo: novo.getAnimations().map(a => a.animationName).filter(Boolean),
      outrosDeslizam: posts.filter(p => p !== novo).every(p => p.getAnimations().some(a => !a.animationName && /translateY/.test(JSON.stringify(a.effect.getKeyframes())))),
      carregando: window.__carregando };
  });
  check(`${tag}: o recado novo fica no topo`, r.primeiro === '3', r);
  check(`${tag}: a lista antiga fica à vista até chegar a nova (sem "Carregando" no meio)`, reduce || !r.carregando, r);
  if (reduce) check(`${tag}: menos movimento: nada anima`, !r.novo.length && !r.outrosDeslizam, r);
  else {
    check(`${tag}: o recado novo desce no topo`, r.novo.includes('mov-desce-novo'), r);
    check(`${tag}: os recados que já estavam deslizam para dar lugar`, r.outrosDeslizam, r);
  }
}

async function cartoes(page, tag, reduce){
  await page.evaluate(() => {
    CURRENT_USER = { id: 'aluna-1' };
    const c = (id, front, dias) => ({ id, front, back: 'verso ' + id, note: '', status: 'active', tags: [], created_at: new Date(Date.now() - dias * 864e5).toISOString(), language_app_key: APP_KEY });
    window.__cards = [c(2, 'le marché', 2), c(1, 'la gare', 5)];
    window.loadMyFlashcardsContext = async () => ({ cards: window.__cards.slice(), hasLink: false, premium: false, decks: [], activeCards: window.__cards.slice(),
      archivedCards: [], atLimit: false, tierBadgeHTML: '' });
    const v = document.getElementById('my-flashcards-content');
    PALCO('').append(v); v.style.display = 'block';
  });
  await page.evaluate(() => renderMyFlashcardsView());
  await page.waitForFunction(() => document.querySelectorAll('#my-flashcards-active-box [data-own-id]').length === 2, null, { timeout: 5000 });
  await sleep(40);
  check(`${tag}: abrir Meus cartões não anima a lista`, !(await page.evaluate(() => [...document.querySelectorAll('#my-flashcards-active-box [data-own-id]')].some(r => r.getAnimations().length))));
  // O mesmo caminho do "Criar" (submit em my-flashcards.js): guarda as posições e desenha de novo com o cartão novo.
  await page.evaluate(() => {
    window.__cards.unshift({ id: 3, front: 'la boulangerie', back: 'a padaria', note: '', status: 'active', tags: [], created_at: new Date().toISOString(), language_app_key: APP_KEY });
    renderMyFlashcardsView({ movAntes: movListaAntes(document.getElementById('my-flashcards-active-box'), '[data-own-id]', 'data-own-id') });
  });
  await page.waitForFunction(() => document.querySelectorAll('#my-flashcards-active-box [data-own-id]').length === 3, null, { timeout: 5000 });
  await sleep(30);
  const r = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('#my-flashcards-active-box [data-own-id]')];
    const novo = rows.find(x => x.dataset.ownId === '3'), num = document.querySelector('[data-my-active-count] .mov-num-pula');
    return { primeiro: rows[0].dataset.ownId, novo: novo.getAnimations().map(a => a.animationName).filter(Boolean),
      outros: rows.filter(x => x !== novo).every(x => x.getAnimations().some(a => !a.animationName)),
      rotulo: document.querySelector('[data-my-active-count]').textContent, num: num ? num.getAnimations().map(a => a.animationName) : [] };
  });
  check(`${tag}: o cartão novo fica no topo e o rótulo continua dizendo o número certo`, r.primeiro === '3' && /\b3\b/.test(r.rotulo), r);
  if (reduce) check(`${tag}: menos movimento: nada anima`, !r.novo.length && !r.outros && !r.num.length, r);
  else {
    check(`${tag}: o cartão novo desce e o fundo desbota`, r.novo.includes('mov-desce-novo') && r.novo.includes('mov-fundo-desbota'), r);
    check(`${tag}: os outros cartões deslizam para dar lugar`, r.outros, r);
    check(`${tag}: o número de "Ativos" pula`, r.num.includes('mov-pulo-numero'), r);
  }
}

async function barra(page, tag, reduce){
  await page.evaluate(() => { PALCO(''); const w = document.getElementById('unit-detail-wrap'); w.style.display = 'block';
    document.getElementById('teste-palco').append(w); document.getElementById('step-progress-fill').style.width = '60%'; });
  await sleep(50);
  await page.evaluate(() => { document.getElementById('step-progress-fill').style.width = '100%'; });
  await sleep(380);
  const r = await page.evaluate(() => ({ cls: document.getElementById('step-progress-wrap').className,
    nomes: document.getAnimations().filter(a => a.effect && (a.effect.target === document.getElementById('step-progress-wrap'))).map(a => a.animationName) }));
  if (reduce) check(`${tag}: menos movimento: a barra não pula`, !r.nomes.length, r);
  else check(`${tag}: ao chegar a 100%, a barra pula e o brilho passa`, r.cls.includes('mov-barra-cheia') && r.nomes.includes('mov-barra-pula') && r.nomes.includes('mov-barra-brilho'), r);
  await sleep(1000);
  await page.evaluate(() => { document.getElementById('step-progress-fill').style.width = '100%'; });
  await sleep(380);
  check(`${tag}: já cheia, 100% de novo não repete`, !(await page.evaluate(() => document.getElementById('step-progress-wrap').className.includes('mov-barra-cheia'))));
  await page.evaluate(() => { document.getElementById('unit-detail-wrap').style.display = 'none'; });
}

// Aulas da professora: três abas que trocam por `hidden` (mesma marcação de admin-class-logs.js; o manipulador do teste faz o
// mesmo que switchClassLogsView, sem buscar o calendário na rede).
const AULAS = `<div id="teste-aulas"><div class="deck-topbar panel-nav class-log-views" role="tablist" aria-label="Aulas">
  <button type="button" class="deck-topbar-btn is-active" role="tab" aria-selected="true" data-v="register">Aulas</button>
  <button type="button" class="deck-topbar-btn" role="tab" aria-selected="false" data-v="calendar">Calendário</button>
  <button type="button" class="deck-topbar-btn" role="tab" aria-selected="false" data-v="check">Para conferir</button></div>
  <div id="v-check" hidden><p>Notion: 1 aula para aprovar</p></div><div id="v-calendar" hidden><p>Calendário</p></div>
  <div id="v-register"><p>Aulas registradas</p><p>Os números</p></div></div>`;
async function abas(page, tag, reduce, site){
  // a) Aulas da professora: Aulas -> Para conferir (pula uma aba, vai para a direita) e Para conferir -> Calendário (esquerda)
  await page.evaluate((h) => { PALCO(h); document.querySelectorAll('#teste-aulas [data-v]').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('#teste-aulas [data-v]').forEach(x => { const on = x === b; x.classList.toggle('is-active', on); x.setAttribute('aria-selected', String(on)); });
    ['register', 'calendar', 'check'].forEach(k => { document.getElementById('v-' + k).hidden = k !== b.dataset.v; }); })); }, AULAS);
  await page.click('#teste-aulas [data-v="check"]'); await sleep(40);
  const a1 = await page.evaluate(() => TROCA('#teste-aulas .deck-topbar'));
  if (reduce) check(`${tag}: Aulas da professora, menos movimento: nada anda`, !a1.destaque && !a1.copias && !a1.entra, a1);
  else {
    check(`${tag}: Aulas da professora: o destaque desliza para a direita em 0,3 s`, a1.destaque && a1.de < a1.ate && a1.dur === 300, a1);
    check(`${tag}: Aulas da professora: o destaque tem o fundo da aba escolhida e a aba nova fica sem fundo enquanto ele anda`,
      a1.fundoDestaque && a1.fundoDestaque !== 'rgba(0, 0, 0, 0)' && a1.fundoAtiva === 'rgba(0, 0, 0, 0)', a1);
    check(`${tag}: Aulas da professora: as aulas saem pela esquerda e "Para conferir" entra pela direita depois`,
      a1.copias > 0 && a1.sai === 'translateX(-24px)' && a1.entra === 'translateX(64px)' && a1.durEntra === 300 && a1.atraso === 150, a1);
    check(`${tag}: Aulas da professora: as abas em si não deslizam`, !a1.abasAndam, a1);
    check(`${tag}: Aulas da professora: a cópia que sai é só desenho (sem classe, id, data-*: nenhuma busca acha item repetido)`, a1.copiaLimpa, a1);
    check(`${tag}: Aulas da professora: durante a troca a página não fica mais larga que a tela`, a1.largura <= 0, a1);
  }
  await sleep(600);
  check(`${tag}: depois da troca não sobra nada (peça, cópias, posição, recorte)`, JSON.stringify(await page.evaluate(SOBROU)) === JSON.stringify({ pecas: 0, menus: 0, recorte: 0, posicao: 0 }), await page.evaluate(SOBROU));
  const fundoDepois = await page.evaluate(() => getComputedStyle(document.querySelector('#teste-aulas .is-active')).backgroundColor);
  check(`${tag}: a aba escolhida volta a ter o próprio fundo`, fundoDepois !== 'rgba(0, 0, 0, 0)', fundoDepois);
  await page.click('#teste-aulas [data-v="calendar"]'); await sleep(40);
  const a2 = await page.evaluate(() => TROCA('#teste-aulas .deck-topbar'));
  if (!reduce) check(`${tag}: Aulas da professora: voltar uma aba desliza para a esquerda (conteúdo entra pela esquerda)`, a2.de > a2.ate && a2.entra === 'translateX(-64px)' && a2.sai === 'translateX(24px)', a2);
  await sleep(600);
  await page.click('#teste-aulas [data-v="calendar"]'); await sleep(40);
  const a3 = await page.evaluate(() => TROCA('#teste-aulas .deck-topbar'));
  check(`${tag}: tocar na aba já escolhida não anda`, !a3.destaque && !a3.copias && !a3.entra, a3);

  // b) Banco de Revisão: o menu é redesenhado na hora (innerHTML), com as fichas marcadas por aria-pressed
  await page.evaluate(() => {
    const p = PALCO('<div id="teste-rb" class="rb"></div>');
    let atual = 'perf';
    const desenha = () => { p.firstElementChild.innerHTML = `<div style="display:flex;flex-direction:column;gap:8px"><div class="rb-tabs" role="tablist" aria-label="Banco">${['perf', 'aulas', 'itens'].map(k =>
      `<button class="rb-fchip" role="tab" data-k="${k}" aria-selected="${k === atual}" aria-pressed="${k === atual}">${k}</button>`).join('')}</div><section class="rb-conteudo"><p class="rb-item" data-rb="item">Conteúdo ${atual}</p></section></div>`;
      p.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => { atual = b.dataset.k; desenha(); })); };
    desenha();
  });
  await page.click('#teste-rb [data-k="itens"]'); await sleep(40);
  const b1 = await page.evaluate(() => TROCA('#teste-rb .rb-tabs'));
  if (reduce) check(`${tag}: Banco, menos movimento: nada anda`, !b1.destaque && !b1.entra, b1);
  else check(`${tag}: Banco (menu redesenhado): o destaque desliza e o conteúdo novo entra pela direita depois da saída`,
    b1.destaque && b1.de < b1.ate && b1.copias > 0 && b1.entra === 'translateX(64px)', b1);
  check(`${tag}: Banco: durante a troca só existe um conteúdo de verdade (a cópia não repete a seção)`, await page.evaluate(() => document.querySelectorAll('#teste-rb .rb-conteudo').length === 1 && document.querySelectorAll('#teste-rb .rb-item, #teste-rb [data-rb="item"]').length === 1));
  await sleep(600);

  // c) Ranking: o menu some (Carregando) e volta depois da rede (~0,5 s): o destaque desliza ao voltar; sem cópia velha por cima
  await page.evaluate(() => {
    const p = PALCO('<div id="teste-rk"></div>');
    let atual = 'semana';
    const desenha = () => { p.firstElementChild.innerHTML = `<div class="leaderboard-tabs" role="tablist" aria-label="Ranking">${['semana', 'mes', 'sempre'].map(k =>
      `<button class="leaderboard-tab${k === atual ? ' active' : ''}" role="tab" data-k="${k}" aria-selected="${k === atual}">${k}</button>`).join('')}</div><div class="leaderboard-list"><p>Lista ${atual}</p></div>`;
      p.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => { atual = b.dataset.k; p.firstElementChild.innerHTML = '<p>Carregando…</p>'; setTimeout(desenha, 500); })); };
    desenha();
  });
  await page.click('#teste-rk [data-k="sempre"]'); await sleep(560);
  const c1 = await page.evaluate(() => TROCA('#teste-rk .leaderboard-tabs'));
  if (reduce) check(`${tag}: Ranking, menos movimento: nada anda`, !c1.destaque && !c1.entra, c1);
  else check(`${tag}: Ranking (menu volta depois da rede): o destaque desliza e a lista entra, sem cópia da lista velha`,
    c1.destaque && c1.de < c1.ate && !c1.copias && c1.entra === 'translateX(64px)' && c1.atraso === 0, c1);
  await sleep(600);

  // d) Analytics: abas sublinhadas, com <a> e aria-current: a peça é o sublinhado (borda de baixo), sem fundo
  await page.evaluate(() => {
    const p = PALCO(`<div class="painel" id="teste-an"><nav class="p-abas" role="tablist" aria-label="Analytics">${['Resumo', 'Retenção', 'Idioma'].map((n, i) =>
      `<a href="#" role="tab" data-i="${i}" aria-selected="${i === 0}"${i === 0 ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav><div data-p="0"><p>Resumo</p></div><div data-p="1" style="display:none"><p>Retenção</p></div><div data-p="2" style="display:none"><p>Idioma</p></div></div>`);
    p.querySelectorAll('[data-i]').forEach(a => a.addEventListener('click', (e) => { e.preventDefault();
      p.querySelectorAll('[data-i]').forEach(x => { const on = x === a; x.setAttribute('aria-selected', String(on)); if (on) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); });
      p.querySelectorAll('[data-p]').forEach(d => { d.style.display = d.dataset.p === a.dataset.i ? '' : 'none'; }); }));
  });
  await page.click('#teste-an [data-i="2"]'); await sleep(40);
  const d1 = await page.evaluate(() => TROCA('#teste-an .p-abas'));
  if (!reduce) check(`${tag}: Analytics (sublinhado): o sublinhado desliza (peça com borda de baixo de 3 px)`, d1.destaque && d1.de < d1.ate && d1.bordaBaixo === '3px', d1);
  await sleep(600);

  // e) Barra da Revisão (Decks): botões de ação, nada anda
  await page.evaluate(() => { const p = PALCO('<nav class="deck-topbar" id="teste-dk"><button class="deck-topbar-btn is-active" data-topbar-decks>Decks</button><button class="deck-topbar-btn" data-topbar-add>Adicionar</button></nav><div><p>Decks</p></div>');
    p.querySelector('[data-topbar-add]').addEventListener('click', () => { p.querySelector('[data-topbar-decks]').classList.remove('is-active'); p.querySelector('[data-topbar-add]').classList.add('is-active'); }); });
  await page.click('#teste-dk [data-topbar-add]'); await sleep(40);
  const e1 = await page.evaluate(() => TROCA('#teste-dk'));
  check(`${tag}: barra da Revisão (botões de ação) não anda`, !e1.destaque && !e1.copias && !e1.entra, e1);
  await page.evaluate(() => PALCO(''));

  // f) Perfil: cada tela tem o seu menu (switchTab troca a tela inteira); o destaque desliza no menu da tela nova
  if (site !== 'pt'){
    await page.evaluate(() => { document.getElementById('teste-palco').remove(); switchTab('progress'); window.scrollTo(0, 0); });
    await sleep(500);
    await page.evaluate(() => document.querySelector('#view-progress .profile-subnav [data-tab="goals"]').click()); await sleep(40);
    const f1 = await page.evaluate(() => TROCA('#view-goals .profile-subnav'));
    if (reduce) check(`${tag}: Perfil, menos movimento: nada anda`, !f1 || (!f1.destaque && !f1.entra), f1);
    else check(`${tag}: Perfil: Progresso -> Metas: o destaque desliza no menu de Metas (para a esquerda) e a tela nova entra sem cópia`,
      f1 && f1.destaque && f1.de > f1.ate && !f1.copias && f1.entra === 'translateX(-64px)', f1);
    await sleep(600);
  }
  // g) Conjugação (só fr): Praticar -> Jogos
  if (site === 'fr'){
    await page.evaluate(() => { switchTab('conjugaison'); window.scrollTo(0, 0); });
    await sleep(500);
    await page.evaluate(() => document.getElementById('conj-mode-games').click()); await sleep(40);
    const g1 = await page.evaluate(() => TROCA('#view-conjugaison .conj-modes'));
    if (reduce) check(`${tag}: Conjugação, menos movimento: nada anda`, !g1.destaque && !g1.entra, g1);
    else check(`${tag}: Conjugação: Praticar -> Jogos: o destaque desliza e Jogos entra pela direita`, g1.destaque && g1.de < g1.ate && g1.entra === 'translateX(64px)', g1);
    await sleep(600);
    await page.evaluate(() => document.getElementById('conj-mode-practice').click()); await sleep(600);
  }
}

async function rodada(browser, port, site, { reduce = false, largura = 375 } = {}){
  const { ctx, page, errors } = await abrir(browser, port, site, { reduce, largura });
  const tag = `${site}${reduce ? ' (menos movimento)' : ''}${largura !== 375 ? ' ' + largura + 'px' : ''}`;
  const sobra = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  await mural(page, `${tag} Mural da professora`, reduce, 'teacher');
  await mural(page, `${tag} Mural da aluna`, reduce, 'student');
  await cartoes(page, `${tag} Meus cartões`, reduce);
  await barra(page, `${tag} barra da lição`, reduce);
  await abas(page, `${tag} abas`, reduce, site);
  check(`${tag}: sem rolagem de lado`, (await sobra()) <= 0);
  const reais = errors.filter(e => !/ERR_TUNNEL|Failed to fetch|supabase/i.test(e));
  check(`${tag}: sem erros na página`, reais.length === 0, reais);
  await ctx.close();
}

(async () => {
  await new Promise(r => server.listen(0, r)); const port = server.address().port;
  const browser = await chromium.launch();
  try {
    for (const s of ['fr', 'zh', 'pt']) await rodada(browser, port, s);
    await rodada(browser, port, 'fr', { reduce: true });
    await rodada(browser, port, 'fr', { largura: 430 });
    await rodada(browser, port, 'fr', { largura: 1280 });
  } catch (e){ failed++; console.log('  ERRO:', e.message); }
  await browser.close(); server.close();
  console.log(`${passed} passaram, ${failed} falharam`);
  process.exit(failed ? 1 : 0);
})();
