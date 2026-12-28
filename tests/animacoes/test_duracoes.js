// Três durações com nome do Design System (decisão da autora, 2026-12-15; docs/historico/38-animacoes.md):
// toque 160 ms, revelar 250 ms (item pequeno) / 300 ms (janela) / até 700 ms (tela inteira), cena 1,2 s.
// Confere os valores em shared/movimento.css e que nenhuma transição de "toque" (120 a 200 ms) voltou a ser número solto
// nos index.html e nos CSS de shared/. Rodar: node tests/animacoes/test_duracoes.js
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
let passed = 0, failed = 0;
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x) : ''); } };

const mov = fs.readFileSync(path.join(ROOT, 'shared/movimento.css'), 'utf8');
const root = mov.slice(mov.indexOf(':root{'), mov.indexOf('}', mov.indexOf(':root{')));
const tok = n => { const m = root.match(new RegExp('--' + n + ':\\s*([^;]+);')); return m && m[1].trim(); };
check('toque = 160ms', tok('mov-toque') === '160ms', tok('mov-toque'));
check('revelar = 250ms', tok('mov-revelar') === '250ms', tok('mov-revelar'));
check('revelar janela = 300ms', tok('mov-revelar-janela') === '300ms', tok('mov-revelar-janela'));
check('revelar tela = 700ms', tok('mov-revelar-tela') === '700ms', tok('mov-revelar-tela'));
check('cena = 1200ms', tok('mov-cena') === '1200ms', tok('mov-cena'));
check('janela e gaveta fecham em 200ms (autora, 2026-12-28)', tok('mov-janela-fecha') === '200ms', tok('mov-janela-fecha'));
check('a cópia que fecha a janela usa o token, sem número solto', /\.mov-fantasma\{[^}]*var\(--mov-janela-fecha\)/.test(mov) && !/mov-(fundo|janela|gaveta)-out \d+ms/.test(mov));
check('nomes antigos apontam para os novos', tok('mov-surgir') === 'var(--mov-revelar)' && tok('mov-entrar') === 'var(--mov-revelar)' && tok('mov-janela') === 'var(--mov-revelar-janela)');

// Luz na borda = uma CENA (autora, 2026-12-15: encurtada de 1,85 s para 1,2 s; o Perfil ficou como estava).
const luz = (mov.match(/\.btn\.mov-luz::after\{[^}]*\}/) || [''])[0];
check('luz na borda termina junto com a cena (espera + volta = var(--mov-cena))', /animation:\s*mov-luz-volta calc\(var\(--mov-cena, 1200ms\) - 150ms\) [^;]* 150ms both;/.test(luz), luz);
const luzMs = Number((fs.readFileSync(path.join(ROOT, 'shared/movimento.js'), 'utf8').match(/const MOV_LUZ_MS = (\d+);/) || [])[1]);
check('a marca da luz sai logo depois da cena (MOV_LUZ_MS entre 1200 e 1500)', luzMs >= 1200 && luzMs <= 1500, luzMs);

// Número solto de toque: transição de cor/fundo/borda/sombra/opacidade/transform entre 120 e 200 ms.
// Ficam de fora de propósito: largura/altura (barras de progresso), aperto de botão abaixo de 120 ms e a janelinha de novidades saindo.
const files = ['fr/index.html', 'zh/index.html', 'pt/index.html'];
for (const d of ['shared', 'shared/painel']) for (const f of fs.readdirSync(path.join(ROOT, d))) if (f.endsWith('.css') && f !== 'movimento.css') files.push(d + '/' + f);
const SKIP = new Set(['width', 'height', 'max-height', 'min-height', 'visibility', 'left', 'right', 'top', 'bottom']);
const soltos = [];
for (const f of files){
  const s = fs.readFileSync(path.join(ROOT, f), 'utf8');
  const re = /transition\s*:\s*([^;{}]*)/g; let m;
  while ((m = re.exec(s))){
    if (/nvd-saindo/.test(s.slice(Math.max(0, m.index - 60), m.index))) continue;
    for (const parte of m[1].split(/,(?![^(]*\))/)){
      const prop = parte.trim().split(/\s+/)[0];
      const d = parte.replace(/var\([^)]*\)/g, '').match(/(?<![\w.-])(\d*\.?\d+)(ms|s)\b/);
      if (!d || SKIP.has(prop)) continue;
      const ms = parseFloat(d[1]) * (d[2] === 's' ? 1000 : 1);
      if (ms >= 120 && ms <= 200) soltos.push(f + ':' + (s.slice(0, m.index).split('\n').length) + ' ' + parte.trim());
    }
  }
}
check('nenhuma transição de toque com número solto (usar var(--mov-toque, 160ms))', soltos.length === 0, soltos.slice(0, 10));

console.log(`durações com nome: ${passed}/${passed + failed}`);
process.exit(failed ? 1 : 0);
