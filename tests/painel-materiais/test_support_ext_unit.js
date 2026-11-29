// Extensão do arquivo do Material de apoio (shared/teacher-support-materials.js, supportMaterialExt).
// Nome sem extensão ou com acento nunca pode virar parte do caminho no Storage (revisão diária, 2026-11-28).
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..', '..');
const ctx = { console, String, RegExp };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'shared/teacher-support-materials.js'), 'utf8'), ctx);
const ext = n => vm.runInContext(`supportMaterialExt(${JSON.stringify(n)})`, ctx);
const path_ = u => vm.runInContext(`supportMaterialPath(${JSON.stringify(u)})`, ctx);
let ok = 0, fail = 0;
function eq(a, b, msg){ if (a === b) { ok++; } else { fail++; console.log('  FALHOU:', msg, JSON.stringify(a), '!=', JSON.stringify(b)); } }
eq(ext('aula.pdf'), 'pdf', 'pdf');
eq(ext('Slides.PPTX'), 'pptx', 'maiúscula vira minúscula');
eq(ext('Lição 3'), 'bin', 'sem extensão e com acento');
eq(ext('Apostila sem ponto'), 'bin', 'sem extensão com espaço');
eq(ext('exercício.revisão'), 'bin', 'extensão com acento');
eq(ext('foto.jpeg '), 'jpeg', 'espaço no fim');
eq(ext('.bashrc'), 'bashrc', 'só extensão');
eq(ext('arquivo.'), 'bin', 'ponto no fim');
eq(ext('a.tar.gz'), 'gz', 'duas extensões');
eq(ext('x.abcdefghijk'), 'bin', 'extensão longa demais');
eq(ext(''), 'bin', 'vazio');
eq(ext(null), 'bin', 'nulo');
// O caminho gerado só tem caracteres que não mudam ao codificar, então file_url e o nome no Storage batem.
const p = `uid/1700000000000-abc123.${ext('Lição 3')}`;
eq(encodeURI(p), p, 'caminho sem nada para codificar');
eq(path_('https://x.supabase.co/storage/v1/object/public/support-materials/uid/1-a.pdf'), 'uid/1-a.pdf', 'caminho tirado do endereço');
console.log(`${ok}/${ok + fail} ok`);
process.exit(fail ? 1 : 0);
