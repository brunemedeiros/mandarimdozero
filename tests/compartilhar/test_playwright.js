// Gaveta de compartilhar (shared/compartilhar.js + .css; decisão da autora, 2026-12-17/19).
// Confere: as 4 opções (Mais opções só com navigator.share), WhatsApp com a mensagem e o link, Copiar (área de transferência + aviso),
// QR code (abre e fecha; some com link comprido), Esc e tocar fora fecham e devolvem o foco, setas entre as opções, por cima de outra
// janela <dialog> (convite da ficha), visual aprovado (só o WhatsApp com fundo cheio; os outros com fundo claro e ícone na cor do site,
// sem rosa no escuro), alvos de 44 px, gaveta no rodapé no celular e janelinha no meio no computador, sem rolagem para o lado,
// "menos movimento", fr/zh/pt claro/escuro e zero erros de página. Também os botões ligados: Amigos e o convite da professora.
// Rodar: node tests/compartilhar/test_playwright.js   (SHOTS_DIR=/pasta salva capturas)
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(require.resolve('playwright', { paths: [process.env.NODE_PATH, '/opt/node22/lib/node_modules', '/opt/node-tools/node_modules'].filter(Boolean) }));
const ROOT = path.resolve(__dirname, '..', '..');
const SHOTS = process.env.SHOTS_DIR || '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
let ok = 0; const falhas = [];
const L = (nome, cond, extra) => { if (process.env.DEBUG) console.log((cond ? 'ok  ' : 'XX  ') + nome); if (cond) ok++; else falhas.push(nome + (extra !== undefined ? ' -> ' + JSON.stringify(extra) : '')); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const STUB = `(function(){
  const b = new Proxy({}, { get(_, p){ if (p === 'then') return (ok) => Promise.resolve({ data: [], error: null }).then(ok); return () => b; } });
  const client = { auth: { getSession: async () => ({ data: { session: null } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe(){} } } }), signOut: async () => ({}) },
    from: () => b, channel: () => ({ on(){ return this; }, subscribe(){ return this; } }),
    storage: { from: () => ({}) }, functions: { invoke: async () => ({ data: null, error: null }) }, rpc: async () => ({ data: null, error: null }) };
  window.supabase = { createClient: () => client };
})();`;

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});

async function abrirSite(browser, base, { lang = 'fr', scheme = 'light', width = 390, height = 844, ui = 'pt-BR', reduzir = false, share = false, toque = false } = {}) {
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width, height }, isMobile: toque, hasTouch: toque, colorScheme: scheme, reducedMotion: reduzir ? 'reduce' : 'no-preference' });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base });
  const page = await ctx.newPage(); const erros = [];
  page.on('pageerror', e => erros.push(e.message));
  await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase|\/shared\/vendor\/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await page.addInitScript(([ui, share]) => {
    try { sessionStorage.setItem('guest_mode', '1'); localStorage.setItem('ui-language', ui); } catch (e) {}
    // Celular: o navegador tem o compartilhar do aparelho (o Chromium de teste não tem); grava o que foi pedido.
    if (share) navigator.share = async (d) => { window.__share = d; };
  }, [ui, share]);
  await page.goto(`${base}/${lang}/index.html`);
  await page.waitForFunction(() => typeof STATE !== 'undefined' && !!window.Compartilhar && typeof t === 'function' && t('share.copy') !== 'share.copy', null, { timeout: 25000 });
  await sleep(300);
  return { ctx, page, erros };
}
const URL_T = 'https://app.profbrune.com.br/fr/?amigo=abc123';
// Copiar falha (o navegador não deixa): confere o campo com o link selecionado, a frase e que a caixinha do navegador não abre.
async function naoCopia(page, onde, frase) {
  await page.evaluate(() => {
    window.__wtOrig = navigator.clipboard.writeText.bind(navigator.clipboard);
    navigator.clipboard.writeText = () => Promise.reject(new Error('bloqueado'));
    window.__prompt = 0; window.prompt = () => { window.__prompt++; return null; };
  });
  await abrirGaveta(page, { url: URL_T, texto: '', titulo: 'X' });
  await page.click('[data-cmp="copiar"]');
  await sleep(300);
  const r = await page.evaluate(() => {
    const c = document.getElementById('cmp-copiar-campo'), av = document.getElementById('cmp-copiar-aviso'), g = document.querySelector('dialog.cmp-gaveta');
    return { aberta: !!(g && g.open), valor: c && c.value, foco: document.activeElement === c, ini: c && c.selectionStart, fim: c && c.selectionEnd,
      aviso: av && av.textContent, linhaEscondida: !!(document.querySelector('.cmp-link') && document.querySelector('.cmp-link').offsetHeight === 0), // some da tela de verdade (o display:flex vencia o hidden)
      prompt: window.__prompt, letra: c && parseFloat(getComputedStyle(c).fontSize), alto: c && c.offsetHeight, cabe: g && g.scrollWidth <= g.clientWidth };
  });
  L(`não copia (${onde}): a gaveta continua aberta`, r.aberta, r);
  L(`não copia (${onde}): o link inteiro aparece num campo`, r.valor === URL_T, r.valor);
  L(`não copia (${onde}): o link já vem selecionado e com o foco`, r.foco && r.ini === 0 && r.fim === URL_T.length, r);
  L(`não copia (${onde}): frase certa`, r.aviso === frase, r.aviso);
  L(`não copia (${onde}): a linha do link dá lugar ao campo`, r.linhaEscondida);
  L(`não copia (${onde}): nunca a caixinha do navegador`, r.prompt === 0, r.prompt);
  L(`não copia (${onde}): letra de 16 px (o iPhone não dá zoom) e alvo de 44 px`, r.letra >= 16 && r.alto >= 44, r);
  L(`não copia (${onde}): cabe sem rolar para o lado`, r.cabe);
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `nao-copia-${onde}.png`) });
  await page.click('[data-cmp="copiar"]');
  await sleep(200);
  L(`não copia (${onde}): tocar de novo não repete o campo`, await page.evaluate(() => document.querySelectorAll('#cmp-copiar').length) === 1);
  await page.keyboard.press('Escape');
  await sleep(250);
  await page.evaluate(() => { navigator.clipboard.writeText = window.__wtOrig; });
}
// Abre a gaveta a partir de um botão de verdade (para conferir a volta do foco).
async function abrirGaveta(page, op) {
  await page.evaluate((op) => {
    let b = document.getElementById('__abridor');
    if (!b){ b = document.createElement('button'); b.id = '__abridor'; b.textContent = 'abrir'; b.style.cssText = 'position:fixed;top:4px;left:4px;z-index:1'; document.body.appendChild(b); }
    if (op.urlAsync){ const u = op.urlAsync; op.url = async () => u; delete op.urlAsync; }
    b.onclick = () => { window.__fechou = false; window.Compartilhar.abrir(op).then(() => { window.__fechou = true; }); };
    b.focus(); b.click();
  }, op);
  await page.waitForSelector('dialog.cmp-gaveta[open]');
  await sleep(380);
}
const gavetaAberta = page => page.evaluate(() => !!document.querySelector('dialog.cmp-gaveta[open]'));
const cor = (page, sel, prop) => page.evaluate(([s, p]) => getComputedStyle(document.querySelector(s))[p], [sel, prop]);
// Cor calculada pode vir como rgb(40, 121, 179) ou, com color-mix, como color(srgb 0.28 0.55 0.75): sempre devolve 0 a 255.
const rgb = s => { const v = (s.match(/[\d.]+/g) || []).slice(0, 3).map(Number); return /^color\(/.test(s) ? v.map(x => Math.round(x * 255)) : v; };

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });

  // ===== 1. Celular (iPhone SE, 375x667), fr claro, com o compartilhar do aparelho =====
  {
    const { ctx, page, erros } = await abrirSite(browser, base, { width: 375, height: 667, share: true });
    L('API existe', await page.evaluate(() => typeof window.Compartilhar.abrir === 'function'));
    await abrirGaveta(page, { url: URL_T, texto: 'Quer estudar comigo? Entre aqui:', titulo: 'Estudar comigo' });
    const info = await page.evaluate(() => {
      const d = document.querySelector('dialog.cmp-gaveta'), r = d.getBoundingClientRect();
      const ops = [...d.querySelectorAll('.cmp-op')];
      return { modal: d.matches(':modal'), ops: ops.map(o => o.dataset.cmp), alturas: ops.map(o => o.getBoundingClientRect().height),
        whats: d.querySelector('[data-cmp="whats"]').href, alvo: d.querySelector('[data-cmp="whats"]').target,
        baixo: Math.round(r.bottom), w: Math.round(r.width), innerH: innerHeight, innerW: innerWidth, scrollW: document.documentElement.scrollWidth,
        foco: document.activeElement.dataset.cmp, titulo: d.querySelector('.cmp-titulo').textContent, link: d.querySelector('.cmp-link b').textContent,
        endereco: d.querySelector('.cmp-link span').textContent, img: !!d.querySelector('.cmp-link img'), alca: getComputedStyle(d.querySelector('.cmp-alca')).display,
        cancelarH: d.querySelector('.cmp-cancelar').getBoundingClientRect().height, rotulo: d.getAttribute('aria-labelledby'), anim: getComputedStyle(d).animationName };
    });
    L('é uma janela modal de verdade (<dialog> com showModal)', info.modal);
    L('4 opções na ordem WhatsApp, Copiar, QR code, Mais opções', info.ops.join() === 'whats,copiar,qr,mais', info.ops);
    L('opções com 44 px ou mais', info.alturas.every(h => h >= 44), info.alturas);
    L('Cancelar com 44 px ou mais', info.cancelarH >= 44, info.cancelarH);
    L('WhatsApp leva a mensagem e o link', info.whats.startsWith('https://wa.me/?text=') && decodeURIComponent(info.whats.split('text=')[1]) === 'Quer estudar comigo? Entre aqui: ' + 'https://app.profbrune.com.br/fr/?amigo=abc123', info.whats);
    L('WhatsApp abre em outra aba', info.alvo === '_blank');
    L('celular: gaveta colada no rodapé e na largura toda', info.baixo === info.innerH && info.w === info.innerW, info);
    L('celular: alça visível', info.alca !== 'none');
    L('celular: sobe do rodapé (animação cmp-subir, não a regra geral dialog[open])', info.anim === 'cmp-subir', info.anim);
    L('computador e celular: a saída também anima (cmp-descer)', /cmp-descer/.test(require('fs').readFileSync(require('path').join(ROOT, 'shared/compartilhar.css'), 'utf8')));
    L('sem rolagem para o lado', info.scrollW <= info.innerW, info.scrollW);
    L('foco vai para a 1ª opção', info.foco === 'whats', info.foco);
    L('título "Compartilhar" e nome do link', info.titulo === 'Compartilhar' && info.link === 'Estudar comigo' && info.rotulo === 'cmp-titulo');
    L('endereço curto sem https', info.endereco === 'app.profbrune.com.br/fr', info.endereco);
    L('ícone do site no cartão do link', info.img);

    // Visual aprovado: só o WhatsApp com fundo cheio.
    const wBg = rgb(await cor(page, '.cmp-op-whats .cmp-bola', 'backgroundColor'));
    const cBg = rgb(await cor(page, '[data-cmp="copiar"] .cmp-bola', 'backgroundColor'));
    const cIc = rgb(await cor(page, '[data-cmp="copiar"] .cmp-bola', 'color'));
    const qIc = rgb(await cor(page, '[data-cmp="qr"] .cmp-bola', 'color'));
    const paperWarm = rgb(await page.evaluate(() => { const x = document.createElement('i'); x.style.color = 'var(--paper-warm)'; document.body.appendChild(x); const c = getComputedStyle(x).color; x.remove(); return c; }));
    L('WhatsApp: fundo verde', wBg.join() === '31,168,85', wBg);
    L('Copiar link: fundo claro (paper-warm), não colorido', cBg.join() === paperWarm.join(), [cBg, paperWarm]);
    L('Copiar link e QR: ícone azul do fr (#2879B3)', cIc.join() === '40,121,179' && qIc.join() === '40,121,179', [cIc, qIc]);

    // Setas entre as opções.
    await page.keyboard.press('ArrowRight');
    L('seta → vai para Copiar', await page.evaluate(() => document.activeElement.dataset.cmp) === 'copiar');
    await page.keyboard.press('End');
    L('End vai para a última (Mais opções)', await page.evaluate(() => document.activeElement.dataset.cmp) === 'mais');
    await page.keyboard.press('ArrowLeft');
    L('seta ← volta para QR code', await page.evaluate(() => document.activeElement.dataset.cmp) === 'qr');

    // QR code.
    await page.click('[data-cmp="qr"]');
    await page.waitForSelector('#cmp-qr:not([hidden]) svg', { timeout: 5000 }).catch(() => {});
    const qr = await page.evaluate(() => { const b = document.getElementById('cmp-qr'); return { svg: !!b.querySelector('svg'), dica: (b.querySelector('small') || {}).textContent, exp: document.querySelector('[data-cmp="qr"]').getAttribute('aria-expanded'),
      fundo: getComputedStyle(b).backgroundColor, cabe: document.querySelector('dialog.cmp-gaveta').scrollWidth <= document.querySelector('dialog.cmp-gaveta').clientWidth }; });
    L('QR code aparece na gaveta', qr.svg && qr.exp === 'true', qr);
    L('QR: dica "Aponte a câmera para o código"', qr.dica === 'Aponte a câmera para o código', qr.dica);
    L('QR: fundo branco', qr.fundo === 'rgb(255, 255, 255)', qr.fundo);
    L('QR: cabe na gaveta sem rolar para o lado', qr.cabe);
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'se-fr-claro-qr.png') });
    await page.click('[data-cmp="qr"]');
    L('QR: tocar de novo esconde', await page.evaluate(() => document.getElementById('cmp-qr').hidden && document.querySelector('[data-cmp="qr"]').getAttribute('aria-expanded') === 'false'));

    // Mais opções: compartilhar do aparelho com o texto sem o link repetido.
    await page.click('[data-cmp="mais"]');
    await sleep(250);
    const sh = await page.evaluate(() => window.__share);
    L('Mais opções chama o compartilhar do aparelho', !!sh && sh.url === 'https://app.profbrune.com.br/fr/?amigo=abc123' && sh.text === 'Quer estudar comigo? Entre aqui:' && sh.title === 'Estudar comigo', sh);
    L('depois de compartilhar a gaveta fecha', !(await gavetaAberta(page)));

    // Copiar.
    await abrirGaveta(page, { url: URL_T, texto: '', titulo: 'X' });
    await page.click('[data-cmp="copiar"]');
    await sleep(300);
    L('Copiar põe o link na área de transferência', await page.evaluate(() => navigator.clipboard.readText()) === URL_T);
    L('Copiar mostra "Link copiado!"', await page.evaluate(() => [...document.querySelectorAll('.toast, #toast, [class*="toast"]')].some(e => /Link copiado!/.test(e.textContent))));
    L('Copiar fecha a gaveta', !(await gavetaAberta(page)));

    // Não deu para copiar sozinho (opção B da autora, 2026-12-24): a gaveta fica aberta com o link inteiro selecionado e uma frase;
    // nunca a caixinha do navegador (window.prompt).
    await naoCopia(page, 'computador', 'Não deu para copiar sozinho. O link já está selecionado: aperte Ctrl+C (no Mac, ⌘+C).');

    // Esc fecha e devolve o foco.
    await abrirGaveta(page, { url: URL_T, texto: 'oi', titulo: 'X' });
    await page.keyboard.press('Escape');
    await sleep(250);
    L('Esc fecha', !(await gavetaAberta(page)) && await page.evaluate(() => window.__fechou === true));
    L('Esc devolve o foco ao botão que abriu', await page.evaluate(() => document.activeElement && document.activeElement.id) === '__abridor');
    L('gaveta sai da página ao fechar', await page.evaluate(() => !document.getElementById('cmp-gaveta')));

    // Tocar fora fecha.
    await abrirGaveta(page, { url: URL_T, texto: 'oi', titulo: 'X' });
    await page.mouse.click(180, 30);
    await sleep(250);
    L('tocar fora (no fundo escuro) fecha', !(await gavetaAberta(page)));

    // Cancelar fecha.
    await abrirGaveta(page, { url: URL_T, texto: 'oi', titulo: 'X' });
    await page.click('.cmp-cancelar');
    await sleep(250);
    L('Cancelar fecha', !(await gavetaAberta(page)));

    // Arrastar a alça para baixo fecha.
    await abrirGaveta(page, { url: URL_T, texto: 'oi', titulo: 'X' });
    const al = await page.evaluate(() => { const r = document.querySelector('.cmp-alca').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    await page.mouse.move(al.x, al.y); await page.mouse.down(); await page.mouse.move(al.x, al.y + 50, { steps: 4 }); await page.mouse.move(al.x, al.y + 120, { steps: 4 }); await page.mouse.up();
    await sleep(250);
    L('arrastar a alça para baixo fecha', !(await gavetaAberta(page)));

    // Link comprido (Exportar cartões): sem QR code.
    await abrirGaveta(page, { url: 'https://app.profbrune.com.br/fr/#import=' + 'A'.repeat(3000), texto: '', titulo: 'Exportar' });
    L('link comprido: sem o botão de QR code', await page.evaluate(() => !document.querySelector('[data-cmp="qr"]') && document.querySelectorAll('.cmp-op').length === 3));
    await page.keyboard.press('Escape'); await sleep(200);

    // Link que vem de uma função (convite de amigos busca o link) e link que falha.
    await abrirGaveta(page, { urlAsync: 'https://app.profbrune.com.br/fr/?amigo=zz', texto: 't', titulo: 'X' });
    L('url como função: usa o link devolvido', await page.evaluate(() => document.querySelector('.cmp-link span').textContent) === 'app.profbrune.com.br/fr');
    await page.keyboard.press('Escape'); await sleep(200);
    await page.evaluate(() => window.Compartilhar.abrir({ url: async () => null }));
    await sleep(200);
    L('sem link: não abre e avisa', !(await gavetaAberta(page)) && await page.evaluate(() => [...document.querySelectorAll('.toast, #toast, [class*="toast"]')].some(e => /gerar o link/.test(e.textContent))));

    // Botão "Convidar amigos" (Amigos) abre a gaveta.
    await page.evaluate(() => { window.friendsMyInviteLink = async () => 'https://app.profbrune.com.br/fr/?amigo=meu'; });
    await page.evaluate(() => { friendsInviteAction('share'); });
    await page.waitForSelector('dialog.cmp-gaveta[open]', { timeout: 3000 }).catch(() => {});
    const conv = await page.evaluate(() => { const d = document.querySelector('dialog.cmp-gaveta'); return d && { link: d.querySelector('.cmp-link b').textContent, whats: decodeURIComponent(d.querySelector('[data-cmp="whats"]').href) }; });
    L('Amigos: "Convidar amigos" abre a gaveta com o convite', !!conv && conv.link === 'Estudar comigo' && conv.whats.endsWith('Quer estudar comigo? Entre aqui e me adicione como amigo: https://app.profbrune.com.br/fr/?amigo=meu'), conv);
    await page.keyboard.press('Escape'); await sleep(200);

    // Por cima de outra janela <dialog> (convite da ficha, Painel).
    await page.evaluate(() => {
      const d = document.createElement('dialog'); d.id = '__outra'; d.innerHTML = '<p>janela do painel</p><button id="__b2">Compartilhar</button>';
      document.body.appendChild(d); d.showModal();
      document.getElementById('__b2').onclick = () => window.Compartilhar.abrir({ url: 'https://app.profbrune.com.br/fr/?convite=1', texto: 'oi', titulo: 'Convite' });
      document.getElementById('__b2').click();
    });
    await page.waitForSelector('dialog.cmp-gaveta[open]');
    await sleep(380);
    const topo = await page.evaluate(() => { const b = document.querySelector('[data-cmp="copiar"]').getBoundingClientRect(); const el = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return !!el && !!el.closest('.cmp-gaveta'); });
    L('por cima de outra janela <dialog>: a gaveta recebe o toque', topo);
    await page.keyboard.press('Escape'); await sleep(250);
    L('Esc fecha só a gaveta; a janela de baixo continua aberta', await page.evaluate(() => document.getElementById('__outra').open && !document.querySelector('dialog.cmp-gaveta')));
    L('foco volta ao botão da janela de baixo', await page.evaluate(() => document.activeElement && document.activeElement.id) === '__b2');
    await page.evaluate(() => document.getElementById('__outra').close());

    L('celular fr: zero erros de página', erros.length === 0, erros);
    if (SHOTS) { await abrirGaveta(page, { url: URL_T, texto: 'oi', titulo: 'Estudar comigo' }); await page.screenshot({ path: path.join(SHOTS, 'se-fr-claro.png') }); }
    await ctx.close();
  }

  // ===== 2. Computador: janelinha no meio, sem alça; sem navigator.share = 3 opções =====
  {
    const { ctx, page, erros } = await abrirSite(browser, base, { width: 1280, height: 800 });
    await abrirGaveta(page, { url: URL_T, texto: 'oi', titulo: 'Estudar comigo' });
    const pc = await page.evaluate(() => { const d = document.querySelector('dialog.cmp-gaveta'), r = d.getBoundingClientRect();
      return { w: d.offsetWidth, cx: Math.round(r.left + r.width / 2), cy: Math.round(r.top + r.height / 2), alca: getComputedStyle(d.querySelector('.cmp-alca')).display,
        ops: [...d.querySelectorAll('.cmp-op')].map(o => o.dataset.cmp).join(), raio: getComputedStyle(d).borderBottomLeftRadius }; });
    L('computador: janelinha de 400 px', pc.w === 400, pc.w);
    L('computador: no meio da tela', Math.abs(pc.cx - 640) <= 2 && Math.abs(pc.cy - 400) <= 2, pc);
    L('computador: sem alça', pc.alca === 'none');
    L('computador: cantos arredondados embaixo também', pc.raio === '22px', pc.raio);
    L('sem compartilhar do aparelho: Mais opções some', pc.ops === 'whats,copiar,qr', pc.ops);
    L('computador: zero erros', erros.length === 0, erros);
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'pc-fr-claro.png') });
    await ctx.close();
  }

  // ===== 2b. Exportar cartões: link espremido (#importz=, pedido da autora, 2026-12-26), QR code de volta até uns 25 cartões =====
  {
    const { ctx, page, erros } = await abrirSite(browser, base, { width: 390, height: 844 });
    const PAL = ['la boulangerie','le marché','avoir faim','une baguette','la gare','à gauche','tout droit','le quartier','les courses','en retard','se promener','il fait beau','la pluie','un parapluie','le frigo','la cuisine','mettre la table','faire la vaisselle','un rendez-vous','le médecin','la pharmacie','le boulot','un collègue','être crevé','ça marche','bon appétit','la monnaie','un ticket','le week-end','la plage','un billet','la valise','le train','une chambre','le petit-déjeuner','un croissant','le fromage','une bouteille','le dessert','l’addition'];
    for (const n of [10, 40]) {
      await page.evaluate((args) => {
        const [n, pal] = args;
        document.getElementById('my-flashcards-export-modal')?.remove();
        openMyFlashcardsExportModal(pal.slice(0, n).map((f, i) => ({ id: i + 1, front: f, back_trans: 'tradução ' + i, note: null, tags: ['unidade-3'], front_is_target_language: true })));
      }, [n, PAL]);
      await page.click('#my-flashcards-export-share');
      await page.waitForSelector('dialog.cmp-gaveta[open]');
      await sleep(350);
      const r = await page.evaluate(() => {
        const href = document.querySelector('.cmp-op-whats')?.getAttribute('href') || '';
        const msg = decodeURIComponent(href.split('text=')[1] || '');
        const link = msg.slice(msg.search(/https?:\/\//));
        return { espremido: /#importz=[A-Za-z0-9_-]+$/.test(link), tam: link.length, qr: !!document.querySelector('[data-cmp="qr"]'),
          frase: msg.startsWith('Cartões para importar no site da Prof. Brune. É só tocar no link: ') };
      });
      L(`exportar ${n} cartões: o link vai espremido (#importz=)`, r.espremido, r);
      L(`exportar ${n} cartões: frase antes do link na mensagem do WhatsApp`, r.frase, r);
      if (n === 10) L('exportar 10 cartões: link curto (menos de mil letras) e o QR code aparece', r.tam < 1000 && r.qr, r);
      else L('exportar 40 cartões: o QR code aparece só se o link couber (até mil letras)', r.qr === (r.tam <= 1000), r);
      if (SHOTS && n === 10) await page.screenshot({ path: path.join(SHOTS, 'exportar-10-espremido.png') });
      await page.keyboard.press('Escape');
      await sleep(250);
    }
    L('exportar cartões: zero erros de página', erros.length === 0, erros);
    await ctx.close();
  }

  // ===== 3. Menos movimento: fecha na hora =====
  {
    const { ctx, page } = await abrirSite(browser, base, { reduzir: true });
    await abrirGaveta(page, { url: URL_T, texto: 'oi', titulo: 'X' });
    await page.keyboard.press('Escape');
    L('menos movimento: fecha na hora (sem esperar a animação)', await page.evaluate(() => !document.querySelector('dialog.cmp-gaveta')));
    await ctx.close();
  }

  // ===== 3b. Não copia no celular (frase de segurar o dedo) e no site em inglês =====
  {
    const { ctx, page, erros } = await abrirSite(browser, base, { toque: true });
    await naoCopia(page, 'celular', 'Não deu para copiar sozinho. Segure o dedo no link e escolha “Copiar”.');
    L('não copia (celular): zero erros de página', erros.length === 0, erros);
    await ctx.close();
  }
  {
    const { ctx, page } = await abrirSite(browser, base, { lang: 'pt', ui: 'en', scheme: 'dark', toque: true });
    await naoCopia(page, 'pt-en-escuro', 'Couldn’t copy it automatically. Press and hold the link, then choose “Copy”.');
    await ctx.close();
  }

  // ===== 4. Cores por site e tema (iPhone 16 Pro Max, 440x956) =====
  const ESPERADO = { fr: [40, 121, 179], zh: [192, 35, 31], pt: [0, 138, 52] };
  for (const lang of ['fr', 'zh', 'pt']) {
    for (const scheme of ['light', 'dark']) {
      const ui = lang === 'pt' ? 'en' : 'pt-BR';
      const { ctx, page, erros } = await abrirSite(browser, base, { lang, scheme, width: 440, height: 956, ui });
      await abrirGaveta(page, { url: 'https://app.profbrune.com.br/' + lang + '/', texto: 'oi', titulo: 'Prof. Brune' });
      const ic = rgb(await cor(page, '[data-cmp="copiar"] .cmp-bola', 'color'));
      const bg = rgb(await cor(page, '[data-cmp="copiar"] .cmp-bola', 'backgroundColor'));
      const wb = rgb(await cor(page, '.cmp-op-whats .cmp-bola', 'backgroundColor'));
      const nome = `${lang} ${scheme === 'light' ? 'claro' : 'escuro'}`;
      const e = ESPERADO[lang];
      if (scheme === 'light') L(`${nome}: ícone na cor do site`, ic.join() === e.join(), ic);
      else {
        // Escuro: a cor do site clareada 15% (85% cor + 15% branco), mesma família de cor, nunca rosa.
        const mist = e.map(v => Math.round(v * 0.85 + 255 * 0.15));
        L(`${nome}: ícone na cor do site, um pouco mais clara`, ic.every((v, i) => Math.abs(v - mist[i]) <= 2), [ic, mist]);
      }
      const maior = ic.indexOf(Math.max(...ic)), esperadoMaior = e.indexOf(Math.max(...e));
      L(`${nome}: o ícone continua da cor do site (não vira rosa)`, maior === esperadoMaior && !(ic[0] > 180 && ic[2] > 150), ic);
      L(`${nome}: Copiar com fundo claro, não colorido`, Math.max(...bg) - Math.min(...bg) < 40, bg);
      L(`${nome}: WhatsApp verde`, wb.join() === '31,168,85', wb);
      const txt = await page.evaluate(() => [...document.querySelectorAll('.cmp-op')].map(o => o.textContent.trim()).join('|'));
      L(`${nome}: textos no idioma do site`, ui === 'en' ? txt.startsWith('WhatsApp|Copy link|QR code') : txt.startsWith('WhatsApp|Copiar link|QR code'), txt);
      L(`${nome}: sem rolagem para o lado`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      L(`${nome}: zero erros`, erros.length === 0, erros);
      if (SHOTS) { await page.click('[data-cmp="qr"]'); await page.waitForSelector('#cmp-qr svg').catch(() => {}); await page.screenshot({ path: path.join(SHOTS, `max-${lang}-${scheme}.png`) }); }
      await ctx.close();
    }
  }

  // ===== 5. Convite da professora (teacher-invites): botão "Compartilhar" no lugar de "Mandar no WhatsApp" =====
  {
    const src = fs.readFileSync(path.join(ROOT, 'shared/teacher-invites.js'), 'utf8');
    L('convite da professora: botão Compartilhar abre a gaveta com a mensagem', /id="tinv-share-btn"/.test(src) && /Compartilhar\?\.abrir\(\{ url, texto: msg/.test(src));
    const roster = fs.readFileSync(path.join(ROOT, 'shared/teacher-roster.js'), 'utf8');
    L('convite da ficha: botão Compartilhar', /data-roster-compartilhar/.test(roster) && !/wa\.me/.test(roster));
    const mural = fs.readFileSync(path.join(ROOT, 'shared/mural.js'), 'utf8');
    L('link da turma (Mural): botão Compartilhar', /data-mural-link-share/.test(mural) && !/wa\.me/.test(mural));
    const deck = fs.readFileSync(path.join(ROOT, 'shared/public-deck.js'), 'utf8');
    L('deck público: botão Compartilhar', /data-publish-share/.test(deck));
    const exp = fs.readFileSync(path.join(ROOT, 'shared/my-flashcards.js'), 'utf8');
    L('exportar cartões: botão Compartilhar', /my-flashcards-export-share/.test(exp));
    L('exportar cartões: frase antes do link no WhatsApp (pedido da autora, 2026-12-24)', /texto:\s*t\('myFlashcards\.export\.shareText'\)/.test(exp));
    const ptBR = fs.readFileSync(path.join(ROOT, 'shared/i18n/pt-BR.js'), 'utf8'), en = fs.readFileSync(path.join(ROOT, 'shared/i18n/en.js'), 'utf8');
    L('exportar cartões: a frase existe em pt-BR e em inglês', /'myFlashcards\.export\.shareText': 'Cartões para importar no site da Prof\. Brune\. É só tocar no link:'/.test(ptBR) && /'myFlashcards\.export\.shareText': 'Flashcards to import/.test(en));
    const agenda = fs.readFileSync(path.join(ROOT, 'shared/teacher-class-logs.js'), 'utf8');
    L('link da agenda (pessoal) NÃO usa a gaveta', !/Compartilhar/.test(agenda));
    for (const f of ['fr/index.html', 'zh/index.html', 'pt/index.html']) {
      const h = fs.readFileSync(path.join(ROOT, f), 'utf8');
      L(`${f}: liga compartilhar.js e compartilhar.css`, h.includes('<script src="../shared/compartilhar.js"></script>') && h.includes('<link rel="stylesheet" href="../shared/compartilhar.css">'));
    }
  }

  await browser.close(); server.close();
  console.log(`\n${ok}/${ok + falhas.length} ok`);
  if (falhas.length) { falhas.forEach(f => console.log('  FALHOU: ' + f)); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
