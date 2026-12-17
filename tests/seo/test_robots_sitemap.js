// Guarda do SEO do app (plano em docs/seo/plano-app.md, etapa A).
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
