// Abertura primeiro (pedido da dona, 2026-12-29): no navegador, a tela de abertura aparece ANTES de o resto do CSS chegar.
// O servidor de teste SEGURA todo o CSS da página (menos shared/abertura.css) e confere, em fr, zh e pt:
//   - Chromium: o logo já está desenhado (houve quadro), cobrindo a tela, com o fundo certo no claro, no escuro do aparelho e
//     no tema salvo (data-theme); o texto "Abrindo o site..." fica só para o leitor de tela; com "reduzir movimento" o logo
//     fica parado; e o primeiro quadro é IGUAL (pixel a pixel) à abertura depois que todo o CSS chegou (nada "pula").
//   - WebKit (Safari), se instalado: com o supabase-js ainda chegando, a página já desenha (a imagem-sinal faz o Safari
//     mostrar a página nova sem esperar o site abrir).
// Rodar: node tests/abertura/test_primeiro_desenho_playwright.js   (WebKit: PLAYWRIGHT_BROWSERS_PATH apontando para onde ele está)
const fs = require('fs'), path = require('path');
const pw = require(require.resolve('playwright', { paths: [process.env.NODE_PATH || '/opt/node22/lib/node_modules', '/opt/node-tools/node_modules'] }));
const ROOT = path.resolve(__dirname, '..', '..');
let ok = 0, ruim = 0;
const check = (n, c, x) => { if (c) ok++; else { ruim++; console.log('  FALHOU:', n, x === undefined ? '' : JSON.stringify(x).slice(0, 300)); } };
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg' };
const SOLTOS = /\/shared\/(abertura|troca-curso)\.css$/; // CSS do primeiro quadro: nunca segurado
const CORES = { fr: { claro: 'rgb(250, 245, 234)', escuro: 'rgb(23, 18, 31)' }, pt: { claro: 'rgb(250, 245, 234)', escuro: 'rgb(23, 18, 31)' }, zh: { claro: 'rgb(251, 244, 232)', escuro: 'rgb(27, 21, 18)' } };

// Os arquivos são entregues pelo próprio Playwright (route), sem servidor: assim o CSS segurado não ocupa as 6 conexões do
// HTTP/1.1 (no site publicado, com HTTP/2, não há esse limite) e os scripts do começo chegam normalmente.
const BASE = 'http://abertura.teste';
let segurar = () => false, presos = [];
const soltar = () => { const l = presos; presos = []; segurar = () => false; l.forEach(f => f()); };
async function servir(route){
  const u = new URL(route.request().url());
  if (u.origin !== BASE) return route.abort();
  let p = decodeURIComponent(u.pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  const responder = () => {
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: '' }).catch(() => {});
    return route.fulfill({ status: 200, headers: { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }, body: fs.readFileSync(f) }).catch(() => {});
  };
  if (segurar(p)) presos.push(responder); else return responder();
}

const INIT = () => {
  window.__quadros = 0; const f = () => { window.__quadros++; requestAnimationFrame(f); }; requestAnimationFrame(f);
  window.__t1 = null; requestAnimationFrame(() => { window.__t1 = performance.now(); });
};
const ESTADO = () => {
  const el = document.getElementById('login-screen'); if (!el) return null;
  const cs = getComputedStyle(el), r = el.getBoundingClientRect();
  const sr = el.querySelector('.sr-only'), anim = el.querySelector('.login-anim'), azul = el.querySelector('.la-azul'), sinal = el.querySelector('.ab-sinal');
  return { quadros: window.__quadros, folhas: document.styleSheets.length, pos: cs.position, w: r.width, h: r.height, vw: innerWidth, vh: innerHeight,
    fundo: cs.backgroundColor, z: cs.zIndex, srW: sr && sr.getBoundingClientRect().width, animW: anim && anim.getBoundingClientRect().width,
    animNome: azul && getComputedStyle(azul).animationName, sinalW: sinal && sinal.getBoundingClientRect().width, tema: document.documentElement.getAttribute('data-theme') };
};

async function abrirSegurando(browser, site, opts){
  segurar = (p) => /\.css$/.test(p) && !SOLTOS.test(p);
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: opts.viewport || { width: 375, height: 667 }, colorScheme: opts.colorScheme || 'light', reducedMotion: opts.reducedMotion || 'no-preference' });
  await ctx.route('**/*', servir); // arquivos do repositório; rede de fora (Supabase, Google) fora do teste
  const page = await ctx.newPage();
  await page.addInitScript((tema) => { sessionStorage.setItem('guest_mode', '1'); try { if (tema) localStorage.setItem('app_theme', tema); } catch (e) {} }, opts.temaSalvo || null);
  await page.addInitScript(INIT);
  await page.goto(`${BASE}/${site}/index.html`, { waitUntil: 'commit' });
  await page.waitForFunction(() => document.getElementById('login-screen') && window.__quadros > 2, null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(300);
  return { ctx, page };
}

(async () => {
  const chromium = await pw.chromium.launch();
  for (const site of ['fr', 'zh', 'pt']){
    // claro, 375 px
    {
      const { ctx, page } = await abrirSegurando(chromium, site, {});
      const e = await page.evaluate(ESTADO);
      check(`[${site}] com o CSS da página ainda chegando, a abertura já foi desenhada`, e && e.quadros > 2, e);
      check(`[${site}] só o CSS da abertura carregou até aqui (o teste segurou o resto)`, e && e.folhas <= 2, e && e.folhas);
      check(`[${site}] a abertura cobre a tela inteira, por cima`, e && e.pos === 'fixed' && e.w === e.vw && e.h === e.vh && e.z === '500', e);
      check(`[${site}] fundo claro certo no primeiro quadro`, e && e.fundo === CORES[site].claro, e && e.fundo);
      check(`[${site}] logo com 132 px e "Abrindo o site..." só para o leitor de tela`, e && e.animW === 132 && e.srW <= 1, e);
      check(`[${site}] imagem-sinal do Safari invisível e sem ocupar lugar`, e && e.sinalW <= 1, e && e.sinalW);
      check(`[${site}] logo animado (sem "reduzir movimento")`, e && e.animNome === 'la-azul', e && e.animNome);
      const shot = await page.screenshot();
      check(`[${site}] primeiro quadro não é uma tela vazia (tem o logo)`, shot.length > 3000, shot.length);
      soltar(); await page.close(); await ctx.close();
    }
    // escuro do aparelho, tema salvo escuro com aparelho claro, tema salvo claro com aparelho escuro
    for (const [rot, o, cor] of [['escuro do aparelho', { colorScheme: 'dark' }, 'escuro'], ['tema salvo escuro (aparelho claro)', { temaSalvo: 'dark' }, 'escuro'], ['tema salvo claro (aparelho escuro)', { colorScheme: 'dark', temaSalvo: 'light' }, 'claro']]){
      const { ctx, page } = await abrirSegurando(chromium, site, o);
      const e = await page.evaluate(ESTADO);
      check(`[${site}] ${rot}: o primeiro quadro já sai na cor certa (sem piscar)`, e && e.quadros > 2 && e.fundo === CORES[site][cor], e && { fundo: e.fundo, tema: e.tema });
      soltar(); await page.close(); await ctx.close();
    }
    // "reduzir movimento" + nada pula: 1º quadro x abertura com todo o CSS da página (375 px e computador, claro e escuro)
    for (const [vp, cs] of [[{ width: 375, height: 667 }, 'light'], [{ width: 1280, height: 800 }, 'light'], [{ width: 375, height: 667 }, 'dark'], [{ width: 1280, height: 800 }, 'dark']]){
      const { ctx, page } = await abrirSegurando(chromium, site, { viewport: vp, colorScheme: cs, reducedMotion: 'reduce' });
      const e = await page.evaluate(ESTADO);
      if (vp.width === 375 && cs === 'light') check(`[${site}] com "reduzir movimento" o logo fica parado`, e && e.animNome === 'none', e && e.animNome);
      const antes = await page.screenshot();
      soltar();
      await page.waitForFunction(() => document.readyState === 'complete', null, { timeout: 30000 }).catch(() => {});
      await page.waitForTimeout(400);
      await page.evaluate(() => { // a abertura de volta por cima de tudo, como no começo
        const st = document.createElement('style'); st.textContent = 'body > *:not(#login-screen){ visibility:hidden !important; } #login-screen{ display:flex !important; }';
        document.head.appendChild(st);
      });
      await page.waitForTimeout(200);
      const depois = await page.screenshot();
      if (vp.width === 375 && cs === 'light'){
        const lugar = await page.evaluate(() => { // o estilo dos emojis (posto no <head> pelo emoji-icons.js) ficou depois do CSS da página?
          const emo = document.querySelector('style[data-emoji-icons]'), links = document.querySelectorAll('link[rel="stylesheet"]');
          const ultimo = links[links.length - 1];
          return { tem: !!emo, depois: !!(emo && ultimo && (ultimo.compareDocumentPosition(emo) & Node.DOCUMENT_POSITION_FOLLOWING)), noHead: !!(emo && emo.parentNode === document.head) };
        });
        check(`[${site}] estilo posto por script no <head> foi para depois do CSS da página (cascata de antes)`, lugar.tem && lugar.depois && !lugar.noHead, lugar);
      }
      const folhas = await page.evaluate(() => document.styleSheets.length);
      check(`[${site}] ${vp.width}px ${cs}: o primeiro quadro é igual à abertura com todo o CSS do site (${folhas} folhas)`, folhas > 20 && antes.equals(depois), { folhas, iguais: antes.equals(depois) });
      if (!antes.equals(depois) && process.env.ABERTURA_SALVAR){ fs.writeFileSync(`/tmp/ab-${site}-${vp.width}-${cs}-antes.png`, antes); fs.writeFileSync(`/tmp/ab-${site}-${vp.width}-${cs}-depois.png`, depois); }
      await page.close(); await ctx.close();
    }
  }
  await chromium.close();

  // WebKit (Safari): com o supabase-js segurado (o leitor da página parado antes do CSS), a página já desenha.
  let webkit = null;
  try { webkit = await pw.webkit.launch(); } catch (e) { console.log('  (WebKit não instalado aqui: parte do Safari pulada)'); }
  if (webkit){
    for (const site of ['fr', 'zh', 'pt']){
      segurar = (p) => /supabase-js/.test(p);
      const ctx = await webkit.newContext({ serviceWorkers: 'block', viewport: { width: 375, height: 667 } });
      await ctx.route('**/*', servir);
      const page = await ctx.newPage(); await page.addInitScript(INIT);
      await page.goto(`${BASE}/${site}/index.html`, { waitUntil: 'commit' });
      await page.waitForTimeout(1500);
      const e = await page.evaluate(ESTADO);
      check(`[${site}] Safari (WebKit): a abertura aparece sem esperar o site abrir`, e && e.quadros > 2 && e.pos === 'fixed' && e.fundo === CORES[site].claro, e);
      soltar(); await page.close(); await ctx.close();
    }
    await webkit.close();
  }
  const total = ok + ruim;
  console.log(`abertura (primeiro desenho): ${ok}/${total} verificações` + (ruim ? ` — ${ruim} FALHAS` : ' — OK'));
  process.exit(ruim ? 1 : 0);
})().catch(e => { console.log('  FALHOU: erro no teste', e && e.message); process.exit(1); });
