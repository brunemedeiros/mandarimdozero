// P-150 (revisão diária, 2026-12-14): removeStudentLink (shared/roles.js) só devolve ok quando 1 linha mudou de verdade.
// A regra de acesso pode filtrar a linha sem erro (0 linhas): antes voltava ok e a ficha era arquivada com o vínculo ativo.
// Rodar: node tests/painel-alunos/test_remover_vinculo_unit.js
const fs = require('fs'), vm = require('vm'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../../shared/roles.js'), 'utf8');
let ok = 0, ruim = 0;
const L = (n, c) => { if (c) ok++; else { ruim++; console.log('  FALHOU:', n); } };
function ctx(resp, admin){
  const calls = [];
  const q = (tb) => { const b = { op: null,
    update(){ b.op = 'update'; calls.push('update'); return b; }, delete(){ b.op = 'delete'; calls.push('delete'); return b; },
    eq(){ return b; }, select(){ return b; },
    then(res, rej){ return Promise.resolve(b.op === 'delete' ? { error: null } : resp).then(res, rej); } }; return b; };
  const c = { supabaseClient: { from: q }, isAdminUser: () => !!admin, console, window: {} };
  vm.createContext(c); vm.runInContext(src, c); return { c, calls };
}
(async () => {
  let x = ctx({ data: [{ id: 1 }], error: null });
  L('1 linha alterada: ok', (await x.c.removeStudentLink(1)).ok === true);
  x = ctx({ data: [], error: null });
  L('0 linhas (regra de acesso filtrou): não ok', (await x.c.removeStudentLink(1)).ok === false);
  x = ctx({ data: [], error: null }, true);
  const r = await x.c.removeStudentLink(1);
  L('0 linhas sendo admin: não ok e NÃO apaga o vínculo', r.ok === false && !x.calls.includes('delete'));
  x = ctx({ data: null, error: { message: 'x' } }, true);
  L('erro sendo admin: tenta apagar (como antes)', (await x.c.removeStudentLink(1)).ok === true && x.calls.includes('delete'));
  x = ctx({ data: null, error: { message: 'x' } }, false);
  L('erro sem ser admin: não ok', (await x.c.removeStudentLink(1)).ok === false);
  console.log(`remover vínculo (P-150): ${ok}/${ok + ruim} verificações${ruim ? ' (' + ruim + ' FALHARAM)' : ' — OK'}`);
  process.exit(ruim ? 1 : 0);
})();
