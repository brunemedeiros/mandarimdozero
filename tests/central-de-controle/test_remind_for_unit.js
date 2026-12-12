// P-125 (revisão diária, 2026-12-10): no "Todos os idiomas", o lembrete usa o vínculo que não é de português quando a aluna tem mais de um.
// Rodar: node tests/central-de-controle/test_remind_for_unit.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..');
let ok = 0, bad = 0;
const check = (n, c, x) => { if (c) ok++; else { bad++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x) : ''); } };
const ctx = vm.createContext({ console, window: {}, document: { getElementById: () => null, addEventListener(){} }, localStorage: { getItem: () => null, setItem(){} } });
ctx.window = ctx;
vm.runInContext(fs.readFileSync(path.join(ROOT, 'languages/registry.js'), 'utf8'), ctx, { filename: 'registry.js' });
const src = fs.readFileSync(path.join(ROOT, 'shared/admin-overview.js'), 'utf8');
const m = src.match(/function adminOverviewRemindFor\(p, lang\)\{[\s\S]*?\n\}/);
check('função encontrada', !!m);
vm.runInContext('var ADMIN_OVERVIEW = { scope: "mine", links: [], reminders: {} };\n' + m[0], ctx);
const R = (src2, vars) => { Object.assign(ctx, vars || {}); return vm.runInContext(src2, ctx); };
const L = (sid, key) => ({ student_id: sid, language_app_key: key });
R('ADMIN_OVERVIEW.links = L', { L: [L('u1', 'portugues'), L('u1', 'frances'), L('u2', 'portugues'), L('u3', 'mandarim')] });
check('Todos os idiomas, português primeiro na lista: usa o francês', R('adminOverviewRemindFor({ user_id: "u1" }, null)').lang === 'frances');
check('Todos os idiomas, só português: usa o português', R('adminOverviewRemindFor({ user_id: "u2" }, null)').lang === 'portugues');
check('filtro Português: usa o português', R('adminOverviewRemindFor({ user_id: "u1" }, "portugues")').lang === 'portugues');
check('filtro Francês: usa o francês', R('adminOverviewRemindFor({ user_id: "u1" }, "frances")').lang === 'frances');
check('mandarim continua', R('adminOverviewRemindFor({ user_id: "u3" }, null)').lang === 'mandarim');
check('sem vínculo: nada', R('adminOverviewRemindFor({ user_id: "u9" }, null)') === null);
R('ADMIN_OVERVIEW.scope = "all"');
check('fora de Meus alunos: nada', R('adminOverviewRemindFor({ user_id: "u1" }, null)') === null);
console.log(`lembrete pelo vínculo certo (P-125): ${ok}/${ok + bad} verificações — ${bad ? bad + ' FALHAS' : 'OK'}`);
process.exit(bad ? 1 : 0);
