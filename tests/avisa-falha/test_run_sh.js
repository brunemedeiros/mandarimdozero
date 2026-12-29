// Guarda da bateria semanal de 2026-12-27: run.sh de banco imprimia "FALHA|..." ou "RESULTADO 47/48" e terminava com 0
// (a bateria contava "passou"). (A) todo tests/<tema>/run.sh liga tests/avisa-falha.sh logo no começo;
// (B) o avisa-falha.sh transforma os sinais de falha em código 1 e deixa o resto como estava.
// Uso: node tests/avisa-falha/test_run_sh.js
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
let pass = 0, fail = 0;
const check = (name, ok, extra) => { if (ok) { pass++; console.log('ok   ' + name); } else { fail++; console.log('FALHOU ' + name + (extra ? ' ' + extra : '')); } };

// (A) todo run.sh tem a linha nas 3 primeiras linhas
const dirs = fs.readdirSync(path.join(ROOT, 'tests')).filter(d => fs.existsSync(path.join(ROOT, 'tests', d, 'run.sh')));
const sem = dirs.filter(d => !fs.readFileSync(path.join(ROOT, 'tests', d, 'run.sh'), 'utf8').split('\n').slice(0, 3)
  .some(l => /^source "\$\(dirname "\$0"\)\/\.\.\/avisa-falha\.sh"/.test(l)));
check(`todo run.sh (${dirs.length}) liga o avisa-falha.sh nas 3 primeiras linhas`, sem.length === 0,
  sem.length ? `faltam: ${sem.map(d => 'tests/' + d + '/run.sh').join(', ')} (pôr na 2ª linha: source "$(dirname "$0")/../avisa-falha.sh")` : '');

// (B) comportamento
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'avisa-falha-'));
fs.mkdirSync(path.join(tmp, 'x'));
fs.copyFileSync(path.join(ROOT, 'tests', 'avisa-falha.sh'), path.join(tmp, 'avisa-falha.sh'));
function rodar(corpo){
  const f = path.join(tmp, 'x', 'run.sh');
  fs.writeFileSync(f, '#!/bin/bash\nsource "$(dirname "$0")/../avisa-falha.sh"\n' + corpo + '\n');
  const r = spawnSync('bash', [f], { encoding: 'utf8' });
  return { code: r.status, out: (r.stdout || '') + (r.stderr || '') };
}
const casos = [
  [0, 'tudo certo, com "0 FALHAS", "falhas=0" e "SEM_FALHA"', 'echo "ok|a"; echo "RESULTADO 9/9"; echo "0 FALHAS"; echo "total=51 falhas=0"; echo SEM_FALHA'],
  [0, 'RESULTADO com número antes da conta (071 9/9)', 'echo "NOTICE:  RESULTADO 071 9/9"'],
  [1, 'linha FALHA|... no meio', 'echo a; echo "FALHA|C12 contagens"; echo b'],
  [1, 'FALHOU: com espaço antes', 'echo "  FALHOU: fr-dark-1200 nomes ligados"'],
  [1, 'RESULTADO 47/48', 'echo "RESULTADO 47/48"'],
  [1, 'RESULTADO 071 8/9', 'echo "NOTICE:  RESULTADO 071 8/9"'],
  [1, 'falhou=1', 'echo "RESULTADO 186 passou=3 falhou=1"'],
  [1, 'FALHA escrita no stderr', 'echo "FALHA ao aplicar 069" >&2'],
  [1, 'com set -e e FALHA impressa', 'set -e; echo "FALHA|x"; true'],
  [3, 'código de erro do próprio run.sh é mantido', 'echo oi; exit 3'],
];
for (const [esperado, nome, corpo] of casos) {
  const r = rodar(corpo);
  check(`${nome}: termina com ${esperado}`, r.code === esperado, `(deu ${r.code})`);
}
const r = rodar('echo "linha normal"; echo "FALHA|C12"');
check('a saída continua aparecendo e o aviso diz a linha', /linha normal/.test(r.out) && /avisa-falha:.*\n.*FALHA\|C12/.test(r.out));
fs.rmSync(tmp, { recursive: true, force: true });

console.log(`\nRESULTADO avisa-falha: ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
