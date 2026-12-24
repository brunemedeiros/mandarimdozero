// Guarda do SEO do app (plano em docs/seo/plano-app.md, etapas A, C, D e G).
// Prova, sem navegador e sem internet:
//   1. robots.txt libera o site e aponta o sitemap do domínio certo;
//   2. robots.txt não bloqueia nenhuma página do sitemap nem as páginas com noindex (o Google precisa ler o noindex);
//   3. sitemap.xml é XML de sitemap, sem endereços repetidos, todos em https://app.profbrune.com.br/;
//   4. cada endereço do sitemap tem um arquivo no repositório e esse arquivo NÃO tem noindex.
// Rodar: node tests/seo/test_robots_sitemap.js
const fs = require('fs'), path = require('path');
const ROOT = process.env.REPO_ROOT || path.resolve(__dirname, '..', '..');
const BASE = 'https://app.profbrune.com.br/';
let passed = 0, failed = 0;
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x) : ''); } };
const ler = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const temNoindex = (html) => /<meta[^>]+name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(html);

// ---------- robots.txt ----------
check('robots.txt existe na raiz', fs.existsSync(path.join(ROOT, 'robots.txt')));
const robots = fs.existsSync(path.join(ROOT, 'robots.txt')) ? ler('robots.txt') : '';
const linhas = robots.split('\n').map(l => l.replace(/#.*/, '').trim()).filter(Boolean);
check('robots.txt tem "User-agent: *"', linhas.some(l => /^user-agent:\s*\*$/i.test(l)));
check('robots.txt aponta o sitemap do app', linhas.includes('Sitemap: ' + BASE + 'sitemap.xml'), linhas);
const bloqueios = linhas.filter(l => /^disallow:/i.test(l)).map(l => l.replace(/^disallow:\s*/i, '')).filter(Boolean);
const bloqueado = (urlPath) => bloqueios.some(b => urlPath.startsWith(b));

// ---------- sitemap.xml ----------
check('sitemap.xml existe na raiz', fs.existsSync(path.join(ROOT, 'sitemap.xml')));
const sm = fs.existsSync(path.join(ROOT, 'sitemap.xml')) ? ler('sitemap.xml') : '';
check('sitemap.xml começa com a declaração XML', sm.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
check('sitemap.xml usa o formato de sitemap', /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/.test(sm));
check('sitemap.xml fecha o urlset', /<\/urlset>\s*$/.test(sm));
const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
check('sitemap.xml tem endereços', locs.length >= 1, locs.length);
check('cada <url> tem um <loc>', (sm.match(/<url>/g) || []).length === locs.length);
check('sem endereço repetido', new Set(locs).size === locs.length, locs);
check('a página inicial está no sitemap', locs.includes(BASE));
// O app de cada curso pede login: sem conta, o Google é mandado para a página inicial e só vê o login. No Search Console
// as três apareciam como "Rastreada, mas não indexada" (2026-12-24); por decisão da dona saíram do sitemap. Os idiomas
// voltam ao Google pelas páginas de venda.
for (const app of ['fr/', 'zh/', 'pt/']) check(`o app /${app} não está no sitemap`, !locs.includes(BASE + app), locs);

for (const loc of locs) {
  check(`${loc}: no domínio do app, com https`, loc.startsWith(BASE));
  check(`${loc}: sem parâmetros (?utm...)`, !/[?#]/.test(loc));
  const rel = loc.slice(BASE.length);
  const arq = rel === '' || rel.endsWith('/') ? rel + 'index.html' : rel;
  const existe = fs.existsSync(path.join(ROOT, arq));
  check(`${loc}: o arquivo ${arq} existe no repositório`, existe);
  if (existe) check(`${loc}: a página não tem noindex`, !temNoindex(ler(arq)));
  check(`${loc}: não está bloqueado no robots.txt`, !bloqueado('/' + rel), bloqueios);
}

// ---------- etapas C e D: canonical apontando para a própria página e títulos ----------
// Cada página do sitemap diz ao Google qual é o seu endereço oficial (sem ?utm, sem index.html).
for (const loc of locs) {
  const rel = loc.slice(BASE.length);
  const arq = rel === '' || rel.endsWith('/') ? rel + 'index.html' : rel;
  if (!fs.existsSync(path.join(ROOT, arq))) continue;
  const html = ler(arq);
  const can = [...html.matchAll(/<link\s+rel="canonical"\s+href="([^"]+)"/gi)].map(m => m[1]);
  check(`${loc}: tem 1 canonical`, can.length === 1, can);
  check(`${loc}: o canonical aponta para ela mesma`, can[0] === loc, can[0]);
  const titulo = (html.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
  check(`${loc}: tem título`, titulo.trim().length > 0);
}
// As 4 páginas principais: título entre 30 e 65 letras (o Google corta os longos e os curtos dizem pouco).
for (const arq of ['index.html', 'fr/index.html', 'zh/index.html', 'pt/index.html']) {
  const titulo = ((ler(arq).match(/<title>([^<]*)<\/title>/) || [])[1] || '').replace(/&[a-z]+;/g, ' ');
  check(`${arq}: título com 30 a 65 letras ("${titulo}")`, titulo.length >= 30 && titulo.length <= 65, titulo.length);
}
// A página inicial não fala só de francês e chinês no título (decisão da dona, D3).
check('index.html: título neutro, sem citar só francês e chinês', !/franc|chin|mandarim/i.test((ler('index.html').match(/<title>([^<]*)<\/title>/) || [])[1] || ''));

// ---------- etapa G (2026-12-17): favicon e prévia de link (WhatsApp, Instagram, LinkedIn...) ----------
// Escolhas da dona: favicon B (o "B" no creme com faixa na cor do site embaixo; trocou a C em 2026-12-22) em fr, zh e pt; "B" no creme no resto;
// imagem de prévia A (foto da Prof. Brune) 1200x630 em todas; nada de roxo (#3D167B, cor antiga).
const meta = (html, attr, nome) => {
  const m = html.match(new RegExp(`<meta ${attr}="${nome.replace(/[.:]/g, '\\$&')}" content="([^"]*)">`));
  return m ? m[1] : null;
};
const tamanhoJpeg = (buf) => { // lê largura x altura do cabeçalho SOF do JPEG
  for (let i = 2; i < buf.length - 9;) {
    if (buf[i] !== 0xFF) return null;
    const tipo = buf[i + 1], len = buf.readUInt16BE(i + 2);
    if (tipo >= 0xC0 && tipo <= 0xCF && ![0xC4, 0xC8, 0xCC].includes(tipo)) return [buf.readUInt16BE(i + 7), buf.readUInt16BE(i + 5)];
    i += 2 + len;
  }
  return null;
};
const tamanhoPng = (buf) => [buf.readUInt32BE(16), buf.readUInt32BE(20)];
check('favicon.ico existe na raiz (o navegador pede /favicon.ico sozinho)', fs.existsSync(path.join(ROOT, 'favicon.ico')));
for (const loc of locs) {
  const rel = loc.slice(BASE.length);
  const arq = rel === '' || rel.endsWith('/') ? rel + 'index.html' : rel;
  if (!fs.existsSync(path.join(ROOT, arq))) continue;
  const html = ler(arq), dir = path.dirname(arq);
  // favicon 16, 32 e 48, todos existindo e do tamanho dito; nenhum ícone grande sem tamanho (o navegador poderia preferi-lo)
  const icones = [...html.matchAll(/<link rel="icon" href="([^"]+)"(?: sizes="(\d+)x\d+")?>/g)].map(m => ({ href: m[1], tam: m[2] }));
  check(`${loc}: favicon 16, 32 e 48`, ['16', '32', '48'].every(t => icones.some(i => i.tam === t)), icones);
  check(`${loc}: todo favicon tem tamanho`, icones.every(i => i.tam), icones);
  for (const i of icones) {
    const p = path.join(ROOT, dir, i.href);
    const ok = fs.existsSync(p);
    check(`${loc}: ${i.href} existe`, ok);
    if (ok) check(`${loc}: ${i.href} mede ${i.tam}px`, tamanhoPng(fs.readFileSync(p))[0] === Number(i.tam), tamanhoPng(fs.readFileSync(p)));
  }
  // prévia de link
  const desc = meta(html, 'name', 'description');
  check(`${loc}: og:description igual à description`, desc && meta(html, 'property', 'og:description') === desc);
  check(`${loc}: twitter:description igual à description`, desc && meta(html, 'name', 'twitter:description') === desc);
  const titulo = (html.match(/<title>([^<]*)<\/title>/) || [])[1];
  check(`${loc}: og:title e twitter:title iguais ao título`, meta(html, 'property', 'og:title') === titulo && meta(html, 'name', 'twitter:title') === titulo);
  check(`${loc}: og:url = canonical`, meta(html, 'property', 'og:url') === loc);
  check(`${loc}: twitter:card com imagem grande`, meta(html, 'name', 'twitter:card') === 'summary_large_image');
  const img = meta(html, 'property', 'og:image') || '';
  check(`${loc}: og:image no domínio do app`, img.startsWith(BASE), img);
  check(`${loc}: twitter:image igual ao og:image`, meta(html, 'name', 'twitter:image') === img);
  check(`${loc}: og:image:width/height = 1200x630`, meta(html, 'property', 'og:image:width') === '1200' && meta(html, 'property', 'og:image:height') === '630');
  check(`${loc}: og:image:alt preenchido`, (meta(html, 'property', 'og:image:alt') || '').length > 10);
  const imgArq = path.join(ROOT, img.slice(BASE.length));
  if (img.startsWith(BASE) && fs.existsSync(imgArq)) {
    const buf = fs.readFileSync(imgArq);
    check(`${loc}: a imagem de prévia mede 1200x630`, String(tamanhoJpeg(buf)) === '1200,630', tamanhoJpeg(buf));
    check(`${loc}: a imagem de prévia tem menos de 300 KB (o WhatsApp ignora as pesadas)`, buf.length < 300 * 1024, buf.length);
  } else check(`${loc}: a imagem de prévia existe no repositório`, false, img);
  // só as etiquetas <meta> (cor da barra do celular e o que a prévia lê); o CSS interno do app tem o seu próprio plano de cores
  check(`${loc}: etiquetas <meta> sem o roxo antigo #3D167B`, !/#3D167B/i.test((html.match(/<meta [^>]*>/g) || []).join('')));
}
// Favicon C: o dos sites de idioma é colorido (cor do themeColor), o da raiz é o "B" no creme.
{
  const ident = JSON.parse(ler('shared/app-identity.json'));
  const conteudo = (arq) => fs.readFileSync(path.join(ROOT, arq)).toString('base64');
  const raiz = conteudo('icons/favicon-48.png');
  const sites = Object.keys(ident.apps).map(id => conteudo(`${id}/icons/favicon-48.png`));
  check('favicon de cada site de idioma é diferente do da raiz e dos outros sites', new Set([raiz, ...sites]).size === sites.length + 1);
}

// ---------- páginas com noindex continuam legíveis pelo Google ----------
for (const arq of ['ajuda/index.html', 'contrato/index.html', 'sair-cartoes/index.html', 'sair-lembretes/index.html']) {
  if (!fs.existsSync(path.join(ROOT, arq))) continue;
  const urlPath = '/' + arq.replace(/index\.html$/, '');
  check(`${urlPath}: tem noindex`, temNoindex(ler(arq)));
  check(`${urlPath}: fora do sitemap`, !locs.includes(BASE + urlPath.slice(1)));
  check(`${urlPath}: não bloqueado no robots.txt (o Google precisa ler o noindex)`, !bloqueado(urlPath));
}

// ---------- P-171: chamadas do rodapé da entrada nascem escondidas (o JavaScript mostra só as do idioma do site) ----------
{
  const ctas = [...ler('index.html').matchAll(/<a\b[^>]*\bdata-cta-lang="[^"]*"[^>]*>/g)].map(m => m[0]);
  check('index.html: há chamadas no rodapé da entrada', ctas.length >= 2, ctas.length);
  for (const tag of ctas) check(`index.html: chamada nasce escondida (${(tag.match(/href="([^"]*)"/) || [])[1]})`, /\shidden(\s|>|=)/.test(tag), tag);
}

console.log(`tests/seo/test_robots_sitemap.js: ${passed} ok, ${failed} falharam`);
process.exit(failed ? 1 : 0);
