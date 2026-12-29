// Abertura primeiro (pedido da dona, 2026-12-29): a tela de abertura (logo animado) tem que ser a PRIMEIRA coisa desenhada
// em fr, zh e pt, sem esperar os ~56 arquivos de CSS da página. Este teste lê os index.html e confere a ordem:
//   1. shared/abertura.css é o primeiro CSS (nenhum <style> nem outro CSS antes, fora da lista curta PERMITIDOS_ANTES);
//   2. a marcação de #login-screen vem logo depois do <body>, ANTES de qualquer outro CSS e de qualquer <script src>
//      (o anti-moldura e o tema salvo ficam no <head>, antes dela, de propósito);
//   3. a marcação não tem <style> por dentro (o CSS da abertura mora só em shared/abertura.css) e tem a imagem-sinal do Safari;
//   4. a lista "busque já" (scripts/csp-atualizar.js) busca o CSS com as="style", o da abertura primeiro;
//   5. as cores de shared/abertura.css são as mesmas do :root de cada site (claro e escuro), para não "pular" quando o
//      CSS do site chega. Mudou --paper/--paper-line/--shadow-lift de um site: mude também shared/abertura.css.
// Rodar: node tests/abertura/test_ordem.js
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const SITES = { fr: 'latina', zh: 'zh', pt: 'latina' };
// CSS pequeno que pode vir antes da abertura no <head> (precisa estar pronto no primeiro quadro). Só com motivo:
//   troca-curso.css: tela colorida da troca de curso (animações, 2026-12-28/29), também do primeiro quadro.
const PERMITIDOS_ANTES = ['../shared/abertura.css', '../shared/troca-curso.css'];
let ok = 0, ruim = 0;
const check = (n, c, x) => { if (c) ok++; else { ruim++; console.log('  FALHOU:', n, x === undefined ? '' : JSON.stringify(x).slice(0, 300)); } };

if (!fs.existsSync(path.join(ROOT, 'shared/abertura.css'))){ console.log('  FALHOU: falta shared/abertura.css\nabertura (ordem e cores): 0/1 verificações — 1 FALHAS'); process.exit(1); }
const css = fs.readFileSync(path.join(ROOT, 'shared/abertura.css'), 'utf8');
// Valores de shared/abertura.css por paleta e tema.
function bloco(sel){
  const i = css.indexOf(sel + '{'); if (i < 0) return '';
  return css.slice(i, css.indexOf('}', i));
}
const val = (txt, nome) => ((new RegExp('--' + nome + ':\\s*([^;]+);')).exec(txt) || [])[1];
function abertura(paleta, tema){
  const base = tema === 'claro' ? bloco('#login-screen') : bloco(':root[data-theme="dark"] #login-screen');
  const zh = tema === 'claro' ? bloco('#login-screen[data-paleta="zh"]') : bloco(':root[data-theme="dark"] #login-screen[data-paleta="zh"]');
  const de = (n) => (paleta === 'zh' && val(zh, n)) || val(base, n);
  return { papel: de('ab-papel'), linha: de('ab-linha'), sombra: de('ab-sombra') };
}
// O bloco escuro de dentro do @media tem que ser igual ao de :root[data-theme="dark"].
{
  const m = /@media \(prefers-color-scheme: dark\)\{([\s\S]*?)\n\}/.exec(css);
  const dentro = m ? m[1] : '';
  for (const n of ['ab-papel', 'ab-linha', 'ab-sombra']){
    const a = val((/:root:not\(\[data-theme="light"\]\) #login-screen\{[^}]*/.exec(dentro) || [''])[0], n);
    const b = val(bloco(':root[data-theme="dark"] #login-screen'), n);
    check(`abertura.css: escuro do aparelho e escuro escolhido iguais (--${n})`, a && a === b, { a, b });
  }
  const a = val((/:root:not\(\[data-theme="light"\]\) #login-screen\[data-paleta="zh"\]\{[^}]*/.exec(dentro) || [''])[0], 'ab-papel');
  check('abertura.css: escuro do aparelho e escuro escolhido iguais (zh)', a && a === val(bloco(':root[data-theme="dark"] #login-screen[data-paleta="zh"]'), 'ab-papel'));
}
check('abertura.css: para de mexer com "reduzir movimento"', /@media \(prefers-reduced-motion: reduce\)\{ \.login-anim \.la-azul, \.login-anim \.la-rosa, \.login-anim \.la-tudo\{ animation:none; \} \}/.test(css));

for (const [site, paleta] of Object.entries(SITES)){
  const html = fs.readFileSync(path.join(ROOT, site, 'index.html'), 'utf8');
  const iBody = html.indexOf('\n<body>\n') + 1, iHeadFim = html.indexOf('\n</head>\n');
  const iLogin = html.indexOf('<div id="login-screen"');
  check(`[${site}] tem <body> e #login-screen`, iBody > 0 && iLogin > 0);
  check(`[${site}] um só <body> e um só </head>`, (html.match(/^<body[\s>]/gm) || []).length === 1 && (html.match(/^<\/head>/gm) || []).length === 1);
  // 1 e 2: o que vem antes da marcação da abertura
  const antes = html.slice(0, iLogin);
  const cssAntes = [...antes.matchAll(/<link\b[^>]*\brel="stylesheet"[^>]*\bhref="([^"]+)"/g)].map(m => m[1]);
  check(`[${site}] shared/abertura.css é o primeiro CSS da página`, cssAntes[0] === '../shared/abertura.css' || (cssAntes.indexOf('../shared/abertura.css') >= 0 && cssAntes.every(h => PERMITIDOS_ANTES.includes(h))), cssAntes);
  check(`[${site}] nenhum outro CSS antes da abertura (só ${PERMITIDOS_ANTES.join(', ')})`, cssAntes.every(h => PERMITIDOS_ANTES.includes(h)), cssAntes);
  check(`[${site}] nenhum <style> antes da abertura`, !/<style[\s>]/.test(antes));
  const scriptsAntes = [...antes.matchAll(/<script\s[^>]*\bsrc="([^"]+)"/g)].map(m => m[1]);
  check(`[${site}] só o anti-moldura (e a troca de curso) rodam antes da abertura`, scriptsAntes.every(s => s === '../shared/anti-moldura.js' || s === '../shared/troca-curso.js'), scriptsAntes);
  check(`[${site}] o anti-moldura continua no começo do <head>`, html.indexOf('<script src="../shared/anti-moldura.js"></script>') > 0 && html.indexOf('<script src="../shared/anti-moldura.js"></script>') < iHeadFim);
  check(`[${site}] o tema salvo (claro/escuro) é aplicado antes da abertura`, antes.includes("localStorage.getItem('app_theme')"));
  check(`[${site}] a abertura é a 1ª coisa do <body>`, /^\s*(<!--[\s\S]*?-->\s*)*<div id="login-screen"/.test(html.slice(iBody + 6)), html.slice(iBody, iBody + 120));
  // 3: marcação
  const fimLogin = html.indexOf('\n</div>\n', iLogin);
  const login = html.slice(iLogin, fimLogin);
  check(`[${site}] a abertura não tem <style> por dentro (fica em shared/abertura.css)`, !/<style[\s>]/.test(login));
  check(`[${site}] a abertura tem o logo, o texto do leitor de tela e a imagem-sinal do Safari`, /class="login-anim"/.test(login) && /data-i18n="loading\.opening"/.test(login) && /<img class="ab-sinal" src="data:image\/svg\+xml,[^"]+" alt="" aria-hidden="true">/.test(login));
  check(`[${site}] paleta da abertura certa (${paleta})`, paleta === 'zh' ? /<div id="login-screen" data-paleta="zh">/.test(html) : /<div id="login-screen">/.test(html));
  // supabase-js e o CSS da página continuam depois da abertura
  check(`[${site}] supabase-js e o CSS da página vêm depois da abertura`, html.indexOf('supabase-js-2.119.2/supabase.js"></script>') > iLogin && html.indexOf('<link rel="stylesheet" href="../shared/fonts/nunito.css">') > iLogin);
  // estilo que script põe no <head> (emoji, menu de cursos) vai para depois do CSS da página
  const iEstilos = html.indexOf('<script src="../shared/abertura-estilos.js"></script>');
  const ultimoCss = Math.max(html.lastIndexOf('<link rel="stylesheet"'), html.lastIndexOf('</style>'));
  check(`[${site}] shared/abertura-estilos.js logo depois de todo o CSS da página`, iEstilos > iLogin && iEstilos > ultimoCss && html.indexOf('<!-- /CSS da página -->') < iEstilos && html.indexOf('<!-- /CSS da página -->') > ultimoCss);
  // 4: lista "busque já"
  const pre = (/<!-- preload:scripts\/csp-atualizar\.js -->\n([\s\S]*?)<!-- \/preload -->/.exec(html) || [])[1] || '';
  const preCss = [...pre.matchAll(/<link rel="preload" as="style" href="([^"]+)">/g)].map(m => m[1]);
  const todosCss = [...new Set([...html.matchAll(/<link\b[^>]*\brel="stylesheet"[^>]*\bhref="([^"]+)"/g)].map(m => m[1]).filter(h => !/^(https?:)?\/\//.test(h)))];
  check(`[${site}] a lista "busque já" tem todo o CSS da página com as="style"`, todosCss.every(h => preCss.includes(h)), todosCss.filter(h => !preCss.includes(h)));
  check(`[${site}] o CSS da abertura é o primeiro da lista "busque já"`, preCss[0] === '../shared/abertura.css' || (preCss.slice(0, preCss.indexOf('../shared/abertura.css') + 1).every(h => PERMITIDOS_ANTES.includes(h))), preCss.slice(0, 3));
  // 5: cores iguais às do site (o pt usa o :root do fr)
  const raiz = (/<style>\s*\n?:root\{([\s\S]*?)\n\}/.exec(html) || [])[1] || '';
  const escuro = (/:root\[data-theme="dark"\]\{([\s\S]*?)\n\}/.exec(html) || [])[1] || '';
  const doSite = (txt, n) => ((new RegExp('--' + n + ':\\s*([^;]+);')).exec(txt) || [])[1];
  for (const [tema, txt] of [['claro', raiz], ['escuro', escuro]]){
    const a = abertura(paleta, tema);
    check(`[${site}] ${tema}: fundo da abertura = --paper do site`, a.papel && a.papel.toLowerCase() === String(doSite(txt, 'paper')).toLowerCase(), { abertura: a.papel, site: doSite(txt, 'paper') });
    check(`[${site}] ${tema}: borda do cartão = --paper-line do site`, a.linha && a.linha.toLowerCase() === String(doSite(txt, 'paper-line')).toLowerCase(), { abertura: a.linha, site: doSite(txt, 'paper-line') });
    check(`[${site}] ${tema}: sombra do cartão = --shadow-lift do site`, a.sombra && a.sombra.replace(/\s+/g, '') === String(doSite(txt, 'shadow-lift')).replace(/\s+/g, ''), { abertura: a.sombra, site: doSite(txt, 'shadow-lift') });
  }
}

const total = ok + ruim;
console.log(`abertura (ordem e cores): ${ok}/${total} verificações` + (ruim ? ` — ${ruim} FALHAS` : ' — OK'));
process.exit(ruim ? 1 : 0);
