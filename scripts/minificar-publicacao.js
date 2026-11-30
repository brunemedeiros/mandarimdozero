#!/usr/bin/env node
// "Limpa" a cópia que vai ao ar (Etapa 2 do plano de abertura mais leve, aprovada pela dona em 2026-11-28;
// docs/historico/41-abertura-mais-leve.md). Tira só comentários e espaços dos .js e .css que o site carrega,
// SEM trocar nomes (os erros no ar continuam legíveis e as funções globais continuam com o mesmo nome).
// Mede-se ~37% a menos no peso dos scripts.
//
// RODA SÓ NA PUBLICAÇÃO (.github/workflows/deploy-pages.yml), numa cópia de trabalho que é descartada depois.
// Nunca rodar na pasta do repositório para fazer commit: o repositório continua com os comentários.
//
//   node scripts/minificar-publicacao.js [pasta]       limpa a pasta (padrão: a raiz do repositório)
//   node scripts/minificar-publicacao.js [pasta] --check  só confere se todos os arquivos passam, sem gravar
//
// Precisa do esbuild, com versão e impressão digital travadas (scripts/publicacao/package-lock.json;
// npm ci --prefix scripts/publicacao). Ficam de fora: bibliotecas de terceiros
// (shared/vendor, já vêm prontas), service-worker.js (o SW compara bytes para saber se mudou de versão), testes,
// documentação, scripts e funções do Supabase. Se algum arquivo não puder ser lido, o script PARA com erro e a
// publicação não acontece (o site no ar continua o anterior).
const fs = require('fs'), path = require('path');
const esbuild = require('esbuild');

const ROOT = path.resolve(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : path.join(__dirname, '..'));
const CHECK = process.argv.includes('--check');
const FORA = new Set(['.git', '.github', 'node_modules', 'tests', 'docs', 'scripts', 'supabase', 'vendor']);
const FORA_ARQ = /(^|\/)service-worker\.js$|\.min\.(js|css)$/;

function arquivos(dir, out = []){
  for (const e of fs.readdirSync(dir, { withFileTypes: true })){
    if (e.name.startsWith('.') && e.name !== '.') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()){ if (!FORA.has(e.name)) arquivos(p, out); continue; }
    if (!/\.(js|css)$/.test(e.name)) continue;
    const rel = path.relative(ROOT, p).split(path.sep).join('/');
    if (FORA_ARQ.test(rel)) continue;
    out.push(rel);
  }
  return out;
}

let antes = 0, depois = 0, n = 0;
const erros = [];
for (const rel of arquivos(ROOT)){
  const file = path.join(ROOT, rel);
  const src = fs.readFileSync(file, 'utf8');
  try {
    const r = esbuild.transformSync(src, {
      loader: rel.endsWith('.css') ? 'css' : 'js',
      minifyWhitespace: true, minifySyntax: false, minifyIdentifiers: false,
      legalComments: 'none', charset: 'utf8', target: 'esnext',
    });
    antes += Buffer.byteLength(src); depois += Buffer.byteLength(r.code); n++;
    if (!CHECK) fs.writeFileSync(file, r.code);
  } catch (e){
    erros.push(rel + ': ' + String(e.message || e).split('\n')[0]);
  }
}
if (erros.length){ console.error('Não deu para limpar ' + erros.length + ' arquivo(s):\n  ' + erros.join('\n  ')); process.exit(1); }
console.log(`${CHECK ? 'conferidos' : 'limpos'}: ${n} arquivos, ${(antes / 1024).toFixed(0)} KB -> ${(depois / 1024).toFixed(0)} KB (${Math.round((1 - depois / antes) * 100)}% a menos, sem compressão)`);
