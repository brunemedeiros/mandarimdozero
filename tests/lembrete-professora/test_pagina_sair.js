// Página do site `sair-lembretes/` (link "Parar de receber lembretes por e-mail" do recado da professora) no navegador real.
// A função do Supabase é trocada por uma de mentira; confere: pergunta, POST certo, pronto, "continuar recebendo", link inválido, erro,
// idioma (nada de português no inglês), celular sem rolagem lateral, claro e escuro.
// Rodar: NODE_PATH=/opt/node22/lib/node_modules node tests/lembrete-professora/test_pagina_sair.js (SHOTS=pasta salva capturas).
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '../..');
let passed = 0, failed = 0;
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x) : ''); } };
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.js': 'text/javascript' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
});
const UID = '11111111-2222-3333-4444-555555555555';
(async () => {
  await new Promise(r => server.listen(0, r));
  const base = `http://127.0.0.1:${server.address().port}/sair-lembretes/`;
  const browser = await chromium.launch();
  const SHOTS = process.env.SHOTS; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  async function open(query, answer, { scheme = 'light', width = 390 } = {}) {
    const ctx = await browser.newContext({ viewport: { width, height: 800 }, colorScheme: scheme, serviceWorkers: 'block' });
    const page = await ctx.newPage(); const errs = [], posts = [], outside = [];
    page.on('pageerror', e => errs.push(String(e)));
    page.on('request', rq => { const u = rq.url(); if (!u.startsWith('http://127.0.0.1') && !u.includes('/functions/v1/admin-send-reminder') && !u.startsWith('data:')) outside.push(u); });
    await page.route('**/functions/v1/admin-send-reminder**', route => {
      const rq = route.request(); posts.push({ m: rq.method(), url: rq.url(), raw: rq.postData(), ct: rq.headers()['content-type'], auth: rq.headers()['authorization'] });
      const a = answer ? answer() : { s: 200, j: { ok: true } };
      if (!a) return route.abort();
      return route.fulfill({ status: a.s, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(a.j) });
    });
    await page.goto(base + query);
    return { ctx, page, errs, posts, outside };
  }
  const H = (p) => p.locator('#h').innerText();
  const B = (p) => p.locator('#b').innerText();

  // pt: pergunta e confirma
  let x = await open(`?u=${UID}&t=abc&l=pt`);
  check('pt: pergunta', /PARAR DE RECEBER LEMBRETES/i.test(await H(x.page)), await H(x.page));
  check('pt: avisa que desliga o automático', /sentimos sua falta/.test(await B(x.page)));
  check('pt: etiqueta', (await x.page.locator('#pill').innerText()).toLowerCase().includes('recado da professora'));
  check('pt: sem rolagem lateral (390)', await x.page.evaluate(() => document.documentElement.scrollWidth <= 390));
  check('pt: botão grande', (await x.page.locator('[data-a="sair"]').evaluate(el => el.offsetHeight)) >= 44);
  if (SHOTS) await x.page.screenshot({ path: path.join(SHOTS, 'sair-lembretes-pt-pergunta.png'), fullPage: true });
  await x.page.click('[data-a="sair"]');
  await x.page.waitForFunction(() => /COMBINADO/i.test(document.getElementById('h').innerText));
  check('pt: pronto', /Você não vai mais receber lembretes/.test(await B(x.page)));
  check('pt: 1 POST', x.posts.length === 1 && x.posts[0].m === 'POST', x.posts);
  check('pt: POST leva u, t e l', x.posts[0] && x.posts[0].url.includes(`u=${UID}`) && x.posts[0].url.includes('t=abc') && x.posts[0].url.includes('l=pt'));
  check('pt: POST simples (sem pré-voo, sem login)', x.posts[0] && /x-www-form-urlencoded/.test(x.posts[0].ct || '') && !x.posts[0].auth, x.posts[0]);
  if (SHOTS) await x.page.screenshot({ path: path.join(SHOTS, 'sair-lembretes-pt-pronto.png'), fullPage: true });
  check('pt: sem erro de página', x.errs.length === 0, x.errs);
  check('pt: nada de fora (sem GA)', x.outside.length === 0, x.outside);
  await x.ctx.close();

  // continuar recebendo
  x = await open(`?u=${UID}&t=abc`);
  await x.page.click('[data-a="keep"]');
  check('continuar: nada muda', /NADA MUDA/i.test(await H(x.page)) && x.posts.length === 0);
  await x.ctx.close();

  // link incompleto / assinatura errada / rede caiu
  x = await open(`?u=${UID}`);
  check('sem assinatura: link inválido sem chamar a função', /NÃO É VÁLIDO/i.test(await H(x.page)) && x.posts.length === 0);
  await x.ctx.close();
  x = await open(`?u=${UID}&t=x`, () => ({ s: 400, j: { ok: false, error: 'invalid_link' } }));
  await x.page.click('[data-a="sair"]');
  await x.page.waitForFunction(() => /VÁLIDO/i.test(document.getElementById('h').innerText));
  check('assinatura errada: link inválido', true);
  await x.ctx.close();
  x = await open(`?u=${UID}&t=abc`, () => null);
  await x.page.click('[data-a="sair"]');
  await x.page.waitForFunction(() => /DEU ERRADO/i.test(document.getElementById('h').innerText));
  check('rede caiu: erro com tentar de novo', (await x.page.locator('[data-a="sair"]').count()) === 1);
  await x.ctx.close();

  // en, escuro
  x = await open(`?u=${UID}&t=abc&l=en`, null, { scheme: 'dark' });
  check('en: html lang', (await x.page.evaluate(() => document.documentElement.lang)) === 'en');
  const PT = /\b(você|professora|lembretes|receber|Parar|Recado|sua|idiomas|Configurações|site\b.*dentro)\b/i;
  let all = await x.page.locator('body').innerText();
  check('en: pergunta sem português', !PT.test(all), (all.match(PT) || [])[0]);
  if (SHOTS) await x.page.screenshot({ path: path.join(SHOTS, 'sair-lembretes-en-escuro.png'), fullPage: true });
  await x.page.click('[data-a="sair"]');
  await x.page.waitForFunction(() => /ALL SET/i.test(document.getElementById('h').innerText));
  all = await x.page.locator('body').innerText();
  check('en: pronto sem português', !PT.test(all), (all.match(PT) || [])[0]);
  check('en: POST com l=en', x.posts[0] && x.posts[0].url.includes('l=en'));
  check('en: fundo escuro', (await x.page.evaluate(() => getComputedStyle(document.body).backgroundColor)) !== 'rgb(250, 245, 234)');
  await x.ctx.close();

  await browser.close(); server.close();
  console.log(`Página sair-lembretes: ${passed}/${passed + failed} verificações — ${failed ? 'FALHOU' : 'OK'}`);
  process.exit(failed ? 1 : 0);
})();
