// pt/index.html é gerado do fr/index.html (scripts/gerar-pt-index.py): falha se alguém mudou o fr e esqueceu de gerar o pt de novo.
// Rodar: node tests/pt-sem-trilha/test_gerador.js
const { execFileSync } = require('child_process'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
try {
  const out = execFileSync('python3', [path.join(ROOT, 'scripts/gerar-pt-index.py'), '--check'], { encoding: 'utf8' });
  console.log('gerador do /pt: 1/1 verificações — OK (' + out.trim() + ')');
} catch (e) {
  console.log('  FALHOU: ' + String(e.stdout || e.message).trim());
  console.log('gerador do /pt: 0/1 verificações — 1 FALHAS');
  process.exit(1);
}
