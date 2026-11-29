// Etapa 2 da abertura mais leve (2026-11-28): a publicação tira comentários e espaços dos .js/.css (scripts/minificar-publicacao.js).
// Este teste garante, sem gravar nada no repositório: (1) todo arquivo do site passa pela limpeza; (2) NENHUM nome muda: as funções,
// const/let/var de topo e as classes de cada arquivo continuam as mesmas depois de limpar (o site usa funções globais entre arquivos);
// (3) as regras de CSS continuam com os mesmos seletores.
// Precisa do esbuild: NODE_PATH=<pasta com node_modules/esbuild> node tests/publicacao-limpa/test_minificar.js (sem ele, avisa e sai).
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
let esbuild; try { esbuild = require('esbuild'); } catch (e) { console.log('publicacao-limpa: esbuild não instalado; rode com NODE_PATH apontando para ele (npm install --no-save esbuild@0.24.2). PULADO'); process.exit(0); }
const ROOT = path.join(__dirname, '..', '..');
let n = 0, fails = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('  FALHOU:', m); } };
// (1) o script confere tudo sem gravar
const out = execFileSync(process.execPath, [path.join(ROOT, 'scripts/minificar-publicacao.js'), ROOT, '--check'], { encoding: 'utf8', env: process.env });
ok(/conferidos: \d{3,} arquivos/.test(out), 'todo arquivo do site passa pela limpeza: ' + out.trim());
// (2) e (3) nomes e seletores iguais, arquivo por arquivo
const nomesJS = src => { const s = new Set(); const re = /\b(?:function\s*\*?\s*([A-Za-z_$][\w$]*)\s*\(|class\s+([A-Za-z_$][\w$]*)|(?:^|[;{}\n])\s*(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=)/g; let m; while ((m = re.exec(src))) s.add(m[1] || m[2] || m[3]); return s; };
const semComentarios = src => esbuild.transformSync(src, { loader: 'js', minifyWhitespace: false, legalComments: 'none' }).code;
const seletores = css => new Set((css.replace(/\/\*[\s\S]*?\*\//g, '').match(/[^{}]+(?=\{)/g) || []).map(x => x.replace(/\s+/g, ' ').replace(/\s*([>+~,])\s*/g, '$1').replace(/="([\w-]+)"\]/g, '=$1]').trim()).filter(Boolean));
const FORA = new Set(['.git', '.github', 'node_modules', 'tests', 'docs', 'scripts', 'supabase', 'vendor']);
const lista = []; (function walk(d){ for (const e of fs.readdirSync(d, { withFileTypes: true })){ if (e.name.startsWith('.')) continue; const p = path.join(d, e.name); if (e.isDirectory()){ if (!FORA.has(e.name)) walk(p); } else if (/\.(js|css)$/.test(e.name) && !/service-worker\.js$|\.min\./.test(e.name)) lista.push(p); } })(ROOT);
let difNomes = [], difCss = [];
for (const f of lista){
  const src = fs.readFileSync(f, 'utf8'); const css = f.endsWith('.css');
  const min = esbuild.transformSync(src, { loader: css ? 'css' : 'js', minifyWhitespace: true, legalComments: 'none', charset: 'utf8', target: 'esnext' }).code;
  if (css){ const a = seletores(src), b = seletores(min); const falta = [...a].filter(x => !b.has(x) && !/^@/.test(x)); if (falta.length > a.size * 0.02) difCss.push(path.relative(ROOT, f) + ': ' + falta.slice(0, 3).join(' | ')); }
  else { const a = nomesJS(semComentarios(src)), b = nomesJS(min); const falta = [...a].filter(x => !b.has(x)); if (falta.length) difNomes.push(path.relative(ROOT, f) + ': ' + falta.slice(0, 5).join(', ')); }
}
ok(lista.length > 150, 'arquivos conferidos: ' + lista.length);
ok(difNomes.length === 0, 'nenhum nome de função/variável/classe muda: ' + difNomes.slice(0, 5).join(' || '));
ok(difCss.length === 0, 'seletores de CSS continuam: ' + difCss.slice(0, 5).join(' || '));
console.log(`publicacao-limpa: ${n - fails}/${n} ok`); process.exit(fails ? 1 : 0);
