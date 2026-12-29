// Guarda (pedido da autora, 2026-12-29): barra que fica FIXA na rolagem (position:sticky) nunca pode ter fundo transparente,
// senão o conteúdo da janela passa por baixo e aparece misturado com o título. Já aconteceu 2 vezes no cabeçalho das janelas
// (.app-modal-header): Editar perfil (2026-11-11) e "Adicionar cartão" (2026-12-29). Lê o CSS inteiro do site e falha se:
//   A) uma regra dá fundo transparente (ou meio transparente) a uma peça que é sticky em qualquer outra regra;
//   B) uma regra cria uma peça sticky sem dizer o fundo (exceções abaixo, com o motivo).
// Conserto: usar uma cor cheia, a mesma da janela (var(--p-elevado) no painel, var(--paper) fora dele).
// Rodar: node tests/css-comum/test_fixo_sem_fundo.js
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');

// Sticky que não cobre conteúdo rolando por baixo, ou que não precisa de fundo próprio.
const SEM_FUNDO_DE_PROPOSITO = {
  '.dlg-float': 'só segura um botão redondo flutuante, que tem cor própria',
  '.sidebar': 'coluna ao lado do conteúdo (menu), nada rola por baixo',
  '.right-cards': 'coluna ao lado do conteúdo (cartões da direita), nada rola por baixo',
  '.painel .p-lateral': 'coluna ao lado do conteúdo (menu do painel), nada rola por baixo',
  '.g-menu': 'coluna do guia de estilo, nada rola por baixo',
  '.trail-continue-row.tc-sticky': 'só a linha que segura as caixas; o fundo é de cada caixa (.trail-continue)',
  '.trail-continue.tc-sticky': 'o fundo cheio vem da regra base .trail-continue',
};

const semComentario = (css) => css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
// Regras "seletor { declarações }", entrando em @media/@supports/@container.
function regras(css, arquivo, linhaBase){
  const out = []; let ini = 0;
  for (let i = 0; i < css.length; i++){
    if (css[i] === '{'){
      const sel = css.slice(ini, i).trim();
      if (sel.startsWith('@') && !/^@(font-face|page)/.test(sel)){ ini = i + 1; continue; }
      const fim = css.indexOf('}', i);
      out.push({ sel, corpo: css.slice(i + 1, fim), arquivo, linha: linhaBase + css.slice(0, i).split('\n').length - 1 });
      i = fim; ini = fim + 1;
    } else if (css[i] === '}' || css[i] === ';') ini = i + 1;
  }
  return out;
}
// Separa por vírgula ou combinador só fora de parênteses/colchetes.
function separar(s, ehSeparador){
  const out = []; let n = 0, atual = '';
  for (const c of s){
    if (c === '(' || c === '[') n++; else if (c === ')' || c === ']') n--;
    if (n === 0 && ehSeparador(c)){ if (atual.trim()) out.push(atual.trim()); atual = ''; } else atual += c;
  }
  if (atual.trim()) out.push(atual.trim());
  return out;
}
// Classes da peça que a regra pinta (a última parte do seletor; abre :is() e :where()).
function classesAlvo(sel){
  const alvo = separar(sel, (c) => /[\s>+~]/.test(c)).pop() || '';
  if (/::|:(before|after)\b/.test(alvo)) return [];
  const limpo = alvo.replace(/:(not|has)\((?:[^()]|\([^()]*\))*\)/g, '');
  const out = [];
  const semIs = limpo.replace(/:(?:is|where)\(((?:[^()]|\([^()]*\))*)\)/g, (_, dentro) => { separar(dentro, (c) => c === ',').forEach((s) => out.push(...classesAlvo(s))); return ''; });
  return out.concat((semIs.match(/\.[\w-]+/g) || []));
}
const fundo = (corpo) => { const m = [...corpo.matchAll(/(?:^|[;\s])background(?:-color)?\s*:\s*([^;]+)/g)]; return m.length ? m[m.length - 1][1].trim() : null; };
function transparente(v){
  if (/^(transparent|none|unset|initial|inherit|revert)\b/.test(v) || /^0(\s|$)/.test(v)) return true;
  if (/color-mix\([^;]*\btransparent\b/.test(v)) return true;
  if (/^#([0-9a-f]{3}[0-9a-e]|[0-9a-f]{6}(?!ff)[0-9a-f]{2})\b/i.test(v)) return true;
  const a = v.match(/^(?:rgba?|hsla?)\([^)]*[,/]\s*([\d.]+%?)\s*\)/);
  return !!a && (/[/]/.test(v) || v.split(',').length === 4) && parseFloat(a[1]) < (a[1].endsWith('%') ? 100 : 1);
}
function conferir(todas){
  const problemas = [], fixas = new Map(), sticky = [];
  for (const r of todas) if (/position\s*:\s*sticky/.test(r.corpo)) sticky.push(r);
  for (const r of sticky){
    if (SEM_FUNDO_DE_PROPOSITO[r.sel.replace(/\s+/g, ' ')]) continue;
    const f = fundo(r.corpo);
    if (!f) problemas.push(`${r.arquivo}:${r.linha} "${r.sel}" é sticky e não diz o fundo`);
    separar(r.sel, (c) => c === ',').forEach((s) => classesAlvo(s).forEach((c) => fixas.set(c, r)));
  }
  for (const r of todas){
    const f = fundo(r.corpo);
    if (!f || !transparente(f)) continue;
    const alvos = separar(r.sel, (c) => c === ',').flatMap(classesAlvo).filter((c) => fixas.has(c));
    if (alvos.length) problemas.push(`${r.arquivo}:${r.linha} "${r.sel}" deixa ${[...new Set(alvos)].join(', ')} com fundo "${f}", mas a peça fica fixa na rolagem (${fixas.get(alvos[0]).arquivo}:${fixas.get(alvos[0]).linha})`);
  }
  return { problemas, sticky: sticky.length };
}
function arquivos(dir, ext, out = []){
  for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })){
    if (['node_modules', 'vendor', '.git', '.claude', 'docs', 'tests', 'scripts'].includes(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) arquivos(p, ext, out); else if (ext.test(e.name)) out.push(p);
  }
  return out;
}

let ok = 0, falhas = 0;
const check = (n, c, x) => { if (c) ok++; else { falhas++; console.log('  FALHOU:', n, x || ''); } };

// A guarda pega os dois erros reais e não acusa o que está certo.
const base = '.app-modal-header{ position:sticky; top:0; background:var(--paper); }\n';
const prova = (css) => conferir(regras(semComentario(base + css), 'prova', 1)).problemas.length;
check('pega o erro de 29/12 (dentro de :is)', prova('.deck-window.painel :is(.app-modal-header, .deck-panel-head){ background:transparent; }') === 1);
check('pega dentro de @media', prova('@media (max-width:720px){ .x .app-modal-header{ background:none; } }') === 1);
check('pega meio transparente', prova('.x .app-modal-header{ background:rgba(255,255,255,.8); }') === 1);
check('pega sticky sem fundo', prova('.barra{ position:sticky; top:0; }') === 1);
check('não acusa cor cheia', prova('.x .app-modal-header{ background:var(--p-elevado); }') === 0);
check('não acusa o que está dentro da barra', prova('.app-modal-header h3{ background:transparent; } .app-modal-header::after{ background:none; }') === 0);

const todas = [];
for (const f of arquivos('.', /\.css$/)) todas.push(...regras(semComentario(fs.readFileSync(path.join(ROOT, f), 'utf8')), f, 1));
for (const f of arquivos('.', /\.html$/)){
  const html = fs.readFileSync(path.join(ROOT, f), 'utf8');
  for (const m of html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) todas.push(...regras(semComentario(m[1]), f, html.slice(0, m.index).split('\n').length));
}
const r = conferir(todas);
check('achou as peças sticky do site', r.sticky >= 15, String(r.sticky));
check(`${r.problemas.length} barra(s) fixa(s) sem fundo cheio`, r.problemas.length === 0, '\n    ' + r.problemas.join('\n    '));
console.log(`Barras fixas com fundo cheio (${r.sticky} regras sticky): ${ok}/${ok + falhas}${falhas ? '' : ' — OK'}`);
process.exit(falhas ? 1 : 0);
