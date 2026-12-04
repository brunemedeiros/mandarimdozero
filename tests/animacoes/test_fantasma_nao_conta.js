// P-021 da revisão diária (2026-11-26): a cópia "fantasma" que shared/janelas-movimento.js deixa por 0,17 s no lugar de uma
// janela que FECHOU tem as mesmas classes da janela (.app-modal-overlay, .tpop, .user-dropdown...). Todo código que pergunta
// "tem janela aberta?" pela classe precisa ignorá-la (`:not(.mov-fantasma)` no seletor, ou um filtro por `mov-fantasma` logo
// abaixo), senão os atalhos do teclado travam e o aviso de idade/escolha do @ atrasam. Este teste varre o código e barra quem esquecer.
// Rodar: node tests/animacoes/test_fantasma_nao_conta.js
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const fonteFantasma = fs.readFileSync(path.join(ROOT, 'shared/janelas-movimento.js'), 'utf8');
const alvos = (fonteFantasma.match(/var ALVOS = '([^']+)'/) || [])[1];
let ok = 0, bad = 0;
const check = (n, c, x) => { if (c) ok++; else { bad++; console.log('  FALHOU:', n, x === undefined ? '' : x); } };
check('achou a lista de janelas de shared/janelas-movimento.js', !!alvos);
const classes = (alvos || '').split(',').map(s => s.trim().replace(/^\./, ''));

function arquivos(dir){
  const out = [];
  for (const nome of fs.readdirSync(path.join(ROOT, dir))){
    const rel = path.join(dir, nome), abs = path.join(ROOT, rel);
    if (fs.statSync(abs).isDirectory()){ if (!/vendor|node_modules|i18n/.test(nome)) out.push(...arquivos(rel)); }
    else if (nome.endsWith('.js')) out.push(rel);
  }
  return out;
}
const lista = [...arquivos('shared'), ...['fr', 'zh', 'pt'].filter(d => fs.existsSync(path.join(ROOT, d))).flatMap(d => fs.readdirSync(path.join(ROOT, d)).filter(n => n.endsWith('.js')).map(n => path.join(d, n)))];
const problemas = [];
for (const f of lista){
  if (f.endsWith('janelas-movimento.js')) continue;
  const linhas = fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n');
  linhas.forEach((linha, i) => {
    // Só perguntas ao documento inteiro: dentro de um elemento já conhecido a cópia não aparece. Seletor com #id também não
    // (a cópia não tem id).
    for (const m of linha.matchAll(/document\.querySelector(?:All)?\(\s*(['"`])([^'"`]+)\1/g)){
      const sel = m[2];
      if (sel.includes('#')) continue;
      const pega = classes.some(c => new RegExp('\\.' + c.replace(/[-]/g, '\\-') + '(?![\\w-])').test(sel));
      if (!pega) continue;
      const perto = linhas.slice(i, i + 3).join('\n');
      if (/mov-fantasma/.test(sel) || /mov-fantasma/.test(perto)) continue;
      problemas.push(`${f}:${i + 1}  ${sel}`);
    }
  });
}
check(`toda pergunta "tem janela aberta?" ignora a cópia (${lista.length} arquivos)`, problemas.length === 0, '\n    ' + problemas.join('\n    '));
console.log(`Cópia das janelas não conta como aberta: ${ok}/${ok + bad} verificações${bad ? ' — FALHOU' : ' — OK'}`);
process.exit(bad ? 1 : 0);
