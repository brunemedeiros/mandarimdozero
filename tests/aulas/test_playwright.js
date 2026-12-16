// Página /aulas/ (Fase 6 do projeto GA4, docs/historico/35-google-analytics-consentimento.md; refeita pelo P-007 da revisão
// diária, decisão da dona em 2026-12-03): cartão com o botão que abre o formulário de aulas de francês no Google Forms.
// Confere: NADA do Google (Forms ou GA4) carrega antes da escolha, nem depois de recusar; o botão leva ao formulário com
// "Como conheceu a Prof. Brune?" marcada pelo utm_source (textos IGUAIS aos do formulário, copiados dele em 2026-11-24);
// sem utm ou valor desconhecido = nada marcado; nada mais do link vai ao Google; página e aviso sempre em português (até com
// o navegador em inglês); aceitar mede a página (/aulas/ + utm_*) e não a moldura de nada.
// Rodar: node tests/aulas/test_playwright.js
const { chromium, devices } = require(require.resolve('playwright', { paths: [process.env.NODE_PATH || '/opt/node22/lib/node_modules'] }));
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});

let ok = 0, fail = 0;
function check(name, cond, info){ if (cond) ok++; else { fail++; console.log('FALHOU:', name, info !== undefined ? JSON.stringify(info) : ''); } }

const FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSfpHPNfRp_r6tyuSXuXFGHvVvsunvVjhyTprmNWU3zBepaAEA/viewform';
// Opções da pergunta "Como conheceu a Prof. Brune?" (entry.1856921042) no formulário publicado, 2026-11-24.
const FORM_OPTIONS = ['Instagram @prof.brune', 'Perfil pessoal da Brune (Instagram ou outra rede)', 'Indicação de amigo, familiar ou aluno', 'TikTok', 'Pesquisa no Google', 'Site app.profbrune.com.br', 'Mundo Lingo'];
const EXPECTED = {
  instagram: 'Instagram @prof.brune',
  pessoal: 'Perfil pessoal da Brune (Instagram ou outra rede)',
  tiktok: 'TikTok',
  indicacao: 'Indicação de amigo, familiar ou aluno',
  mundolingo: 'Mundo Lingo',
  site: 'Site app.profbrune.com.br'
};
const GOOGLE = /google|gstatic|gtag|doubleclick|forms\.gle/;

async function open(browser, port, query, { locale = 'pt-BR', viewport = { width: 390, height: 844 } } = {}){
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport, locale });
  const page = await ctx.newPage();
  const errors = [], google = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => { if (GOOGLE.test(r.url())) google.push(r.url()); });
  await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
  await page.addInitScript(() => { window.__CONSENT_TEST__ = true; });
  await page.goto(`http://127.0.0.1:${port}/aulas/${query || ''}`);
  await page.waitForSelector('#cc-banner', { timeout: 8000 });
  return { ctx, page, errors, google };
}
const href = (page) => page.$eval('#form-link', a => a.href);
function parse(u){ const x = new URL(u); return { base: x.origin + x.pathname, q: Object.fromEntries(x.searchParams), hash: x.hash }; }

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const browser = await chromium.launch();
  try {
    for (const v of Object.values(EXPECTED)) check(`opção existe no formulário: ${v}`, FORM_OPTIONS.includes(v));

    // cada utm_source marca a opção certa no link do botão
    for (const [utm, answer] of Object.entries(EXPECTED)){
      const { ctx, page, errors, google } = await open(browser, port, `?utm_source=${utm}&utm_medium=bio`);
      const p = parse(await href(page));
      check(`${utm}: o botão leva ao formulário de aulas (sem moldura)`, p.base === FORM && !('embedded' in p.q), p);
      check(`${utm}: marca "${answer}"`, p.q['entry.1856921042'] === answer && p.q.usp === 'pp_url', p.q);
      check(`${utm}: nada do Google carregou antes da escolha`, google.length === 0, google);
      check(`${utm}: sem erro de página`, errors.length === 0, errors);
      await ctx.close();
    }
    {
      const { ctx, page } = await open(browser, port, '?utm_source=%20Instagram%20');
      check('utm_source " Instagram ": marca o Instagram', parse(await href(page)).q['entry.1856921042'] === 'Instagram @prof.brune');
      await ctx.close();
    }
    // sem utm, valor desconhecido ou truque com nome de propriedade: nada marcado
    for (const q of ['', '?utm_source=facebook', '?origem=instagram', '?utm_source=constructor', '?utm_source=__proto__', '?utm_source=']){
      const { ctx, page, errors } = await open(browser, port, q);
      const p = parse(await href(page));
      check(`"${q || '(sem nada)'}": formulário sem opção marcada`, p.base === FORM && Object.keys(p.q).length === 0, p.q);
      check(`"${q || '(sem nada)'}": sem erro de página`, errors.length === 0, errors);
      await ctx.close();
    }
    // nada além da resposta vai do link para o Google
    {
      const { ctx, page } = await open(browser, port, '?utm_source=tiktok&utm_campaign=x&email=a%40b.com&nome=Ana#segredo');
      const s = await href(page); const p = parse(s);
      check('link com outros parâmetros: só usp e a resposta vão ao formulário', Object.keys(p.q).sort().join(',') === 'entry.1856921042,usp' && !p.hash && !/a%40b|a@b|Ana|segredo|campaign/.test(s), s);
      await ctx.close();
    }
    // sem moldura: nenhum iframe; página e aviso em português, até com o navegador em inglês
    for (const locale of ['pt-BR', 'en-US']){
      const { ctx, page, google } = await open(browser, port, '?utm_source=instagram', { locale });
      check(`${locale}: nenhuma moldura na página`, (await page.$$('iframe')).length === 0);
      const banner = await page.$eval('#cc-banner', e => e.innerText);
      check(`${locale}: aviso em português`, /Aceitar todos/.test(banner) && /Recusar opcionais/.test(banner) && !/Accept/.test(banner), banner);
      const body = await page.$eval('main', e => e.innerText);
      check(`${locale}: cartão em português`, /Aulas de francês com a Prof\. Brune/.test(body) && /Preencher o formulário/.test(body), body);
      check(`${locale}: título da aba`, (await page.title()) === 'Aulas de francês · Prof. Brune');
      await page.waitForTimeout(300);
      check(`${locale}: nada do Google antes da escolha`, google.length === 0, google);
      await ctx.close();
    }
    // recusar: continua sem nada do Google; o botão continua funcionando
    {
      const { ctx, page, google } = await open(browser, port, '?utm_source=indicacao');
      await page.click('#cc-banner [data-cc="reject"]');
      await page.waitForTimeout(400);
      check('recusar: aviso some', !(await page.$('#cc-banner')));
      check('recusar: nada do Google', google.length === 0, google);
      check('recusar: o botão continua levando ao formulário marcado', parse(await href(page)).q['entry.1856921042'] === 'Indicação de amigo, familiar ou aluno');
      // o clique abre o formulário (a resposta do Google é simulada aqui)
      await page.route(/docs\.google\.com\/forms/, r => r.fulfill({ contentType: 'text/html', body: '<title>form</title>ok' }));
      await Promise.all([page.waitForURL(/docs\.google\.com\/forms/), page.click('#form-link')]);
      check('recusar: o clique abre o formulário no Google, com a resposta marcada', /entry\.1856921042=Indica/.test(page.url()), page.url());
      await ctx.close();
    }
    // rodapé abre as Preferências
    {
      const { ctx, page } = await open(browser, port, '');
      await page.click('#cc-banner [data-cc="reject"]');
      await page.click('footer [data-consent-open]');
      check('rodapé: abre as Preferências de cookies', !!(await page.$('#cc-prefs [role="dialog"]')));
      await ctx.close();
    }
    // aceitar: mede a página com o caminho /aulas/ e o utm_*, sem o resto do link; o Forms não carrega sozinho
    {
      const { ctx, page, google } = await open(browser, port, '?utm_source=mundolingo&utm_medium=parceria&email=a%40b.com#x');
      await page.click('#cc-banner [data-cc="accept"]');
      await page.waitForFunction(() => (window.dataLayer || []).some(a => a[0] === 'event' && a[1] === 'page_view'), null, { timeout: 5000 });
      const pv = await page.evaluate(() => (window.dataLayer || []).map(a => Array.from(a)).filter(a => a[0] === 'event' && a[1] === 'page_view').map(a => a[2]));
      const loc = pv[0] && pv[0].page_location;
      check('aceitar: pede o gtag.js', google.some(u => /gtag\/js\?id=G-CE3282C1FB/.test(u)), google);
      check('aceitar: nada do Google Forms carregou', !google.some(u => /docs\.google\.com\/forms|forms\.gle/.test(u)), google);
      check('aceitar: 1 page_view', pv.length === 1, pv);
      check('aceitar: caminho /aulas/ com utm_source e utm_medium', /\/aulas\/\?/.test(loc) && /utm_source=mundolingo/.test(loc) && /utm_medium=parceria/.test(loc), loc);
      check('aceitar: sem e-mail nem # no endereço medido', !/email|a%40b|a@b|#/.test(loc), loc);
      await ctx.close();
    }
    // celular: botão com alvo de toque grande e sem rolagem para o lado
    {
      const { ctx, page } = await open(browser, port, '?utm_source=site');
      const box = await page.$eval('#form-link', a => { const r = a.getBoundingClientRect(); return { h: Math.round(r.height), w: Math.round(r.width) }; });
      check('celular: botão com 44 px ou mais de altura', box.h >= 44, box);
      check('celular: sem rolagem para o lado', await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
      await ctx.close();
    }
    // cartão-postal (decisão da dona, 2026-12-14): cores da logo, foto no selo, aviso de cookies sem cobrir o botão
    {
      const { ctx, page, errors } = await open(browser, port, '');
      const html = await page.content();
      check('postal: nada do roxo antigo (#3D167B)', !/3D167B/i.test(html));
      check('postal: endereço canônico mantido', /<link rel="canonical" href="https:\/\/app\.profbrune\.com\.br\/aulas\/">/.test(html));
      const cores = await page.evaluate(() => ({
        cta: getComputedStyle(document.querySelector('#form-link')).backgroundColor,
        fill: getComputedStyle(document.documentElement).getPropertyValue('--brand-fill').trim()
      }));
      check('postal: botão no azul da marca', cores.cta === 'rgb(40, 121, 179)', cores);
      check('postal: aviso de cookies lê o azul da marca (--brand-fill)', cores.fill.toUpperCase() === '#2879B3', cores);
      await page.waitForFunction(() => { const i = document.querySelector('.selo img'); return i && i.complete && i.naturalWidth > 0; }, null, { timeout: 5000 });
      check('postal: foto do selo carregou e tem descrição', await page.$eval('.selo img', i => i.naturalWidth > 0 && i.alt.length > 20));
      const texto = await page.$eval('main', e => e.innerText);
      check('postal: diz que as aulas são online', /Online, individual ou em turma/.test(texto), texto);
      check('postal: aviso por WhatsApp e por e-mail', /por WhatsApp e por e-mail/.test(texto), texto);
      check('postal: sem a promessa antiga de "2 minutos"', !/2 minutos/.test(texto), texto);
      check('postal: sem erro de página', errors.length === 0, errors);
      await ctx.close();
    }
    // iPhone SE: o aviso de cookies não cobre o botão (era o defeito da versão anterior)
    for (const nome of ['iPhone SE (3rd gen)', 'iPhone 16 Pro Max']){
      const ctx = await browser.newContext({ ...devices[nome], serviceWorkers: 'block', locale: 'pt-BR' });
      const page = await ctx.newPage();
      await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
      await page.addInitScript(() => { window.__CONSENT_TEST__ = true; });
      await page.goto(`http://127.0.0.1:${port}/aulas/`);
      await page.waitForSelector('#cc-banner', { timeout: 8000 });
      await page.waitForTimeout(300);
      const m = await page.evaluate(() => ({ botao: document.querySelector('#form-link').getBoundingClientRect().bottom,
        aviso: document.querySelector('#cc-banner').getBoundingClientRect().top }));
      check(`${nome}: o aviso de cookies não cobre o botão`, m.botao <= m.aviso, m);
      check(`${nome}: sem rolagem para o lado`, await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
      await ctx.close();
    }
    // Link aberto dentro do Instagram/WhatsApp (as barras do app comem a altura da tela): o botão continua acima do aviso,
    // nos dois temas, e o "Aceitar todos" do aviso fica legível no escuro (prévia aprovada pela dona, 2026-12-15).
    for (const [nome, w, h] of [['iPhone SE no Instagram', 375, 560], ['Android comum no Instagram', 360, 640], ['iPhone 13 no Instagram', 390, 700]]){
      for (const tema of ['light', 'dark']){
        const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, colorScheme: tema, serviceWorkers: 'block', locale: 'pt-BR' });
        const page = await ctx.newPage();
        await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
        await page.addInitScript(() => { window.__CONSENT_TEST__ = true; });
        await page.goto(`http://127.0.0.1:${port}/aulas/`);
        await page.waitForSelector('#cc-banner', { timeout: 8000 });
        await page.waitForTimeout(300);
        const m = await page.evaluate(() => {
          const lum = c => { const [r, g, b] = c.match(/[\d.]+/g).slice(0, 3).map(Number).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
          const a = document.querySelector('#cc-banner .cc-main'); let e = a, bg = 'rgb(255, 255, 255)';
          while (e){ const c = getComputedStyle(e).backgroundColor; if (c !== 'rgba(0, 0, 0, 0)'){ bg = c; break; } e = e.parentElement; }
          const A = lum(getComputedStyle(a).color), B = lum(bg);
          return { botao: document.querySelector('#form-link').getBoundingClientRect().bottom,
            aviso: document.querySelector('#cc-banner').getBoundingClientRect().top,
            contraste: (Math.max(A, B) + .05) / (Math.min(A, B) + .05) };
        });
        check(`${nome} (${tema}): o aviso de cookies não cobre o botão`, m.botao <= m.aviso, m);
        check(`${nome} (${tema}): "Aceitar todos" com contraste de pelo menos 4,5`, m.contraste >= 4.5, m);
        check(`${nome} (${tema}): sem rolagem para o lado`, await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
        await ctx.close();
      }
    }
    // computador: selo dentro do cartão, botão e título centralizados na coluna da mensagem
    {
      const { ctx, page } = await open(browser, port, '', { viewport: { width: 1366, height: 860 } });
      const r = await page.evaluate(() => {
        const b = e => document.querySelector(e).getBoundingClientRect();
        const p = b('.postal'), s = b('.selo-area'), m = b('.mensagem'), c = b('#form-link'), h = b('h1');
        return { dentro: s.left >= p.left && s.right <= p.right && s.top >= p.top,
          cta: (() => { const cs = getComputedStyle(document.querySelector('.mensagem'));
            const l = m.left + parseFloat(cs.paddingLeft), d = m.right - parseFloat(cs.paddingRight);
            return Math.abs((c.left + c.right) / 2 - (l + d) / 2); })(), h1: getComputedStyle(document.querySelector('h1')).textAlign };
      });
      check('computador: selo dentro do cartão', r.dentro, r);
      check('computador: botão centralizado na coluna', r.cta <= 2, r);
      check('computador: título centralizado', r.h1 === 'center', r);
      check('computador: botão livre do aviso de cookies', await page.evaluate(() =>
        document.querySelector('#form-link').getBoundingClientRect().bottom <= document.querySelector('#cc-banner').getBoundingClientRect().top));
      await ctx.close();
    }
  } finally {
    await browser.close(); server.close();
  }
  console.log(`aulas: ${ok}/${ok + fail} ok`);
  process.exit(fail ? 1 : 0);
})();
