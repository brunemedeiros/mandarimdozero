// Perfil que se monta ao abrir (autora, 2026-12-12: "Carimbo nas conquistas novas, sem segunda luz"; docs/historico/38-animacoes.md),
// nos 3 sites, com os arquivos de produção e a rede stubada:
// - 1ª abertura do Perfil na visita: "Dias seguidos" e "XP acumulado" contam (o texto continua o valor final), a barra "Rumo ao
//   próximo nível" enche, os carimbos dos idiomas caem e as conquistas sobem em cascata (anel enchendo);
// - 1ª vez de todas no aparelho: nenhuma conquista conta como nova (só grava a lista);
// - conquista que sobe de nível depois: cai como carimbo com a etiqueta "Nova!" (idioma do site), só ela;
// - trocar o idioma do site não faz as conquistas parecerem novas;
// - "menos movimento": nada anima, mas a lista de vistas é gravada; as marcas saem sozinhas no fim.
// Rodar: node tests/animacoes/test_perfil.js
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

async function abrir(browser, port, site, { width = 390, reduce = false, lang = 'pt-BR' } = {}){
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width, height: 844 }, reducedMotion: reduce ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase|\/shared\/vendor\/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await page.addInitScript((l) => { try { sessionStorage.setItem('guest_mode', '1'); localStorage.setItem('ui-language', l); } catch (e) {} }, lang);
  await page.goto(`http://127.0.0.1:${port}/${site}/index.html`);
  await page.waitForFunction(() => typeof STATE !== 'undefined' && typeof switchTab === 'function' && typeof renderProfileView === 'function' && typeof movPerfilAbrir === 'function', null, { timeout: 20000 });
  await sleep(300);
  // 4 conquistas ganhas (nível 1), XP com milhar e sequência: o Perfil do convidado usa o mesmo desenho do da aluna.
  await page.evaluate(() => {
    window.__niveis = [1, 1, 1, 1];
    window.ownBadgeShowcase = () => badgeTrackViews(STATE).slice(0, 4).map((v, i) => Object.assign({}, v, { level: Math.min(window.__niveis[i], v.total), maxed: false, classic: false }));
    STATE.xp = 1776;
  });
  return { ctx, page, errors };
}
async function abrirPerfil(page){
  await page.evaluate(async () => { switchTab('path'); switchTab('profile'); });
  await page.waitForFunction(() => document.querySelector('#profile-content .pp-campos'), null, { timeout: 10000 });
  await sleep(60);
}
const estado = () => {
  const w = document.getElementById('profile-content');
  const xp = w.querySelector('.pp-campo.is-xp .pp-campo-v');
  return {
    xpTexto: xp.textContent.replace(/\s+/g, ''), xpConta: !!xp.querySelector('.mov-num'),
    barra: !!w.querySelector('.pp-rumo .profile-lang-bar > .mov-encher'), temBarra: !!w.querySelector('.pp-rumo .profile-lang-bar'),
    carimbos: w.querySelectorAll('.pp-carimbo').length, carimbosCaem: w.querySelectorAll('.pp-carimbo.mov-carimbo-cai').length,
    selos: w.querySelectorAll('.selos-pagina > .selo').length, sobem: w.querySelectorAll('.selo.mov-selo-sobe').length,
    novos: [...w.querySelectorAll('.selo.mov-selo-novo')].map(s => s.dataset.trackChip), tags: [...w.querySelectorAll('.mov-selo-tag')].map(x => x.textContent),
    anel: (() => { const p = w.querySelector('.selo.mov-selo-sobe .selo-borda path[pathLength]'); return p ? getComputedStyle(p).animationName : null; })(),
    larg: document.documentElement.scrollWidth <= innerWidth
  };
};

async function site(browser, port, s){
  {
    const { ctx, page, errors } = await abrir(browser, port, s);
    await abrirPerfil(page);
    let e = await page.evaluate(estado);
    check(`${s}: XP conta subindo e o texto continua o valor final`, e.xpConta && e.xpTexto.endsWith('1776'), e);
    check(`${s}: a barra "Rumo ao próximo nível" enche`, !e.temBarra || e.barra, e);
    check(`${s}: os carimbos dos idiomas caem no passaporte`, e.carimbos > 0 && e.carimbosCaem === e.carimbos, e);
    check(`${s}: as conquistas sobem em cascata com o anel enchendo`, e.selos === 4 && e.sobem === 4 && e.anel === 'mov-anel', e);
    check(`${s}: 1ª vez no aparelho: nenhuma conta como nova`, e.novos.length === 0 && e.tags.length === 0, e);
    check(`${s}: sem rolagem para o lado`, e.larg, e);
    await sleep(3000);
    e = await page.evaluate(estado);
    check(`${s}: as marcas saem sozinhas no fim`, !e.barra && !e.carimbosCaem && !e.sobem && e.xpTexto.endsWith('1776'), e);
    // Segunda abertura sem mudança: nada anima de novo.
    await abrirPerfil(page);
    e = await page.evaluate(estado);
    check(`${s}: 2ª abertura sem conquista nova fica parada`, !e.xpConta && !e.barra && !e.carimbosCaem && !e.sobem && !e.novos.length, e);
    // A 2ª conquista sobe de nível: só ela cai como carimbo, com "Nova!".
    await page.evaluate(() => { window.__niveis = [1, 2, 1, 1]; });
    await abrirPerfil(page);
    e = await page.evaluate(estado);
    const id2 = await page.evaluate(() => document.querySelectorAll('.selos-pagina > .selo')[1].dataset.trackChip);
    // Etiqueta no idioma do site: "Nova!" em pt-BR (fr e zh); o /pt só abre em inglês: "New!".
    const tag = s === 'pt' ? 'New!' : 'Nova!';
    check(`${s}: nível novo cai como carimbo com a etiqueta "${tag}"`, e.novos.length === 1 && e.novos[0] === id2 && e.tags.join() === tag, e);
    // Trocar o idioma do site não faz parecer nova.
    const outra = s === 'pt' ? 'pt-BR' : 'en';
    await page.evaluate((l) => window.setUiLang(l), outra);
    await sleep(400);
    if (s !== 'pt') check(`${s}: o idioma do site trocou (en)`, await page.evaluate(() => getUiLang()) === 'en');
    await abrirPerfil(page);
    e = await page.evaluate(estado);
    check(`${s}: trocar o idioma do site não faz as conquistas parecerem novas`, e.novos.length === 0, e);
    // P-164 e P-165 (revisão diária, 2026-12-17): a marca leva o número da conta, nunca o e-mail; o Perfil aberto antes de o
    // progresso chegar (nenhuma conquista) não grava a lista vazia, senão todas pareceriam novas depois.
    const v = await page.evaluate(() => {
      const antes = CURRENT_USER;
      CURRENT_USER = { id: 'conta-vazia', email: 'aluna@exemplo.com' };
      const chave = movSelosChave();
      const r1 = movSelosNovos([]);
      const gravouVazia = localStorage.getItem(chave);
      const selos = [...document.querySelectorAll('#profile-content .selos-pagina:not(.is-locked-preview) > .selo')];
      const r2 = movSelosNovos(selos);
      const gravou = JSON.parse(localStorage.getItem(chave) || 'null');
      CURRENT_USER = antes;
      return { chave, r1: r1.length, gravouVazia, r2: r2.length, n: selos.length, gravou: gravou && gravou.length };
    });
    check(`${s}: a marca das conquistas vistas leva o número da conta, sem e-mail`, v.chave === `mov-selos-vistos:${s}:conta-vazia`, v);
    check(`${s}: Perfil sem conquista (progresso ainda chegando) não grava a lista vazia`, v.r1 === 0 && v.gravouVazia === null, v);
    check(`${s}: quando o progresso chega, nenhuma conquista parece nova e a lista é gravada`, v.n > 0 && v.r2 === 0 && v.gravou === v.n, v);
    // Marca antiga com e-mail no nome (até 2026-12-17) é apagada ao abrir o site; a de número fica.
    await page.evaluate((s) => { localStorage.setItem(`mov-selos-vistos:${s}:aluna@exemplo.com`, '[]'); localStorage.setItem(`mov-selos-vistos:${s}:conta-2`, '[]'); }, s);
    await page.reload();
    await page.waitForFunction(() => typeof movSelosChave === 'function', null, { timeout: 20000 });
    const marcas = await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('mov-selos-vistos:')));
    check(`${s}: a marca antiga com e-mail é apagada ao abrir o site`, !marcas.some(k => k.includes('@')) && marcas.includes(`mov-selos-vistos:${s}:conta-2`), marcas);
    check(`${s}: sem erro na página`, errors.length === 0, errors);
    await ctx.close();
  }
  {
    const { ctx, page, errors } = await abrir(browser, port, s, { reduce: true });
    await abrirPerfil(page);
    const e = await page.evaluate(estado);
    const k = await page.evaluate(() => localStorage.getItem(movSelosChave()));
    check(`${s}: menos movimento: nada anima`, !e.xpConta && !e.barra && !e.carimbosCaem && !e.sobem, e);
    check(`${s}: menos movimento: a lista de vistas é gravada`, !!k && JSON.parse(k).length === 4, k);
    check(`${s}: menos movimento: sem erro`, errors.length === 0, errors);
    await ctx.close();
  }
}

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const browser = await chromium.launch();
  try { for (const s of ['fr', 'zh', 'pt']) await site(browser, port, s); }
  catch (err) { failed++; console.log('  ERRO:', err.message); }
  await browser.close(); server.close();
  console.log(`Perfil que se monta ao abrir: ${passed} passaram, ${failed} falharam`);
  process.exit(failed ? 1 : 0);
})();
