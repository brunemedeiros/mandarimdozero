// Guarda dos testes "antes x depois" (pedido da autora, 2026-12-12; regra em .claude/rules/testes.md): falha quando o progresso
// salvo da aluna (serializeState do fr) ganha ou perde um campo que os testes de paridade ainda não conhecem.
// Por quê: em 2026-12-10 o campo studyGoal.blocker entrou na main e deixou test_desafios, test_ditados, test_conjugacao e
// test_modulos_niveis vermelhos (centenas de falhas) por dois dias sem ninguém ver. Este teste diz o NOME do campo em ~10 s.
//
// Como funciona: abre o fr (visitante, mesma página dos testes de paridade, desafios-harness.js) no commit de referência de cada
// um dos quatro testes (lido do próprio arquivo do teste, num worktree temporário) e no código de agora; compara os caminhos dos
// campos do serializeState() (2 níveis, ex.: studyGoal.blocker; mapas por id/data como unitProgress e activityLog contam só pelo
// nome). Toda diferença precisa estar em campos-novos-do-estado.js, e cada teste precisa ter a marca da neutralização.
// Limite: só vê campos que já existem logo ao abrir o site (os que nascem depois de uma ação continuam cobertos pelos 4 testes).
// Rodar: node tests/paridade-sites/test_campos_estado.js   (precisa do histórico: git fetch --unshallow origin)
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const H = require('./desafios-harness.js');
const { CAMPOS_NOVOS, CAMPOS_REMOVIDOS } = require('./campos-novos-do-estado.js');
const ROOT = H.ROOT;
const TESTES = ['test_desafios', 'test_ditados', 'test_conjugacao', 'test_modulos_niveis'];

let passed = 0, failed = 0;
function check(name, cond, info){
  if (cond) { passed++; return; }
  failed++; console.log('  FALHOU: ' + name + (info !== undefined ? ' ' + JSON.stringify(info) : ''));
}

// Caminhos dos campos: entra em objetos cujas chaves são só letras (studyGoal, studySettings...), até 2 níveis; mapas com chave
// de id ou data (u1, 2026-10-14, expr-a1m1-001) e listas param no nome do campo.
function caminhos(obj, pre, nivel, out){
  for (const k of Object.keys(obj)){
    const p = pre ? pre + '.' + k : k; out.add(p);
    const v = obj[k];
    if (v && typeof v === 'object' && !Array.isArray(v) && nivel < 2 && Object.keys(v).every(x => /^[A-Za-z_]+$/.test(x))) caminhos(v, p, nivel + 1, out);
  }
  return out;
}

async function camposSalvos(browser, root, extra){
  const { page, ctx, server, errors } = await H.boot(browser, root, { lang: 'pt-BR' });
  try {
    const s = await page.evaluate((ex) => { if (ex) Object.assign(STATE.studyGoal, ex); return JSON.stringify(serializeState()); }, extra || null);
    return { campos: caminhos(JSON.parse(s), '', 0, new Set()), errors };
  } finally { await ctx.close(); server.close(); }
}

function refDoTeste(t){
  const src = fs.readFileSync(path.join(__dirname, t + '.js'), 'utf8');
  const m = src.match(/^const REF = process\.env\.\w+ \|\| '([0-9a-f]{7,40})'/m);
  return m && m[1];
}

(async () => {
  const browser = await H.chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const worktrees = [];
  try {
    const agora = await camposSalvos(browser, ROOT);
    check('fr de agora abre sem erro de página', agora.errors.length === 0, agora.errors);
    check('progresso salvo tem os campos de sempre', agora.campos.has('studyGoal.dailyLessonsGoal') && agora.campos.has('studySettings.reviewFrequency'), agora.campos.size);

    // autoteste: um campo inventado tem de ser pego (o guarda não pode passar por não enxergar nada)
    const inventado = await camposSalvos(browser, ROOT, { campoInventadoDoGuarda: 1 });
    check('autoteste: campo inventado aparece na comparação', inventado.campos.has('studyGoal.campoInventadoDoGuarda'));

    const conhecidosNovos = new Map(CAMPOS_NOVOS.map(c => [c.campo, c]));
    const conhecidosRemovidos = new Map(CAMPOS_REMOVIDOS.map(c => [c.campo, c]));
    for (const c of CAMPOS_NOVOS.concat(CAMPOS_REMOVIDOS)) check('lista: ' + c.campo + ' tem data e motivo', /^\d{4}-\d\d-\d\d$/.test(c.data || '') && (c.motivo || '').length > 10, c);

    const porRef = new Map();
    const usados = new Set();
    for (const t of TESTES){
      const ref = refDoTeste(t);
      check(t + ': commit de referência encontrado no arquivo do teste', !!ref);
      if (!ref) continue;
      let temCommit = true;
      try { execFileSync('git', ['cat-file', '-e', ref + '^{commit}'], { cwd: ROOT, stdio: 'ignore' }); } catch (e) { temCommit = false; }
      if (!temCommit){ check(t + ': commit ' + ref + ' existe no clone (rode git fetch --unshallow origin)', false); continue; }
      if (!porRef.has(ref)){
        const wt = fs.mkdtempSync(path.join(os.tmpdir(), 'campos-estado-'));
        execFileSync('git', ['worktree', 'add', '--detach', '-f', wt, ref], { cwd: ROOT, stdio: 'ignore' });
        worktrees.push(wt);
        porRef.set(ref, await camposSalvos(browser, wt));
      }
      const antes = porRef.get(ref).campos;
      const novos = [...agora.campos].filter(c => !antes.has(c));
      const sairam = [...antes].filter(c => !agora.campos.has(c));
      const src = fs.readFileSync(path.join(__dirname, t + '.js'), 'utf8');
      for (const c of novos){
        usados.add(c);
        const reg = conhecidosNovos.get(c);
        check(t + ': campo novo "' + c + '" no progresso salvo (desde ' + ref + ') está em campos-novos-do-estado.js, com data e motivo', !!reg,
          'campo novo: neutralize nos 4 testes de paridade e registre-o (ver .claude/rules/testes.md)');
        if (reg) check(t + ': o teste neutraliza "' + c + '" (marca: ' + (reg.marcas || {})[t] + ')', !!(reg.marcas || {})[t] && src.includes(reg.marcas[t]));
      }
      for (const c of sairam){
        usados.add(c);
        const reg = conhecidosRemovidos.get(c);
        check(t + ': campo que saiu "' + c + '" do progresso salvo (existia em ' + ref + ') está em CAMPOS_REMOVIDOS, com data e motivo', !!reg,
          'campo removido: neutralize nos 4 testes de paridade e registre-o (ver .claude/rules/testes.md)');
        if (reg) check(t + ': o teste neutraliza a saída de "' + c + '" (marca: ' + (reg.marcas || {})[t] + ')', !!(reg.marcas || {})[t] && src.includes(reg.marcas[t]));
      }
    }
    for (const [ref, r] of porRef) check('fr de ' + ref + ' abre sem erro de página', r.errors.length === 0, r.errors);
    // aviso (não falha): campo da lista que já não difere de nenhum commit de referência
    for (const c of CAMPOS_NOVOS.concat(CAMPOS_REMOVIDOS)) if (!usados.has(c.campo)) console.log('  aviso: "' + c.campo + '" está na lista mas não difere mais de nenhum commit de referência');
  } finally {
    await browser.close();
    for (const wt of worktrees){ try { execFileSync('git', ['worktree', 'remove', '--force', wt], { cwd: ROOT, stdio: 'ignore' }); } catch (e) {} }
  }
  console.log(`Campos do progresso salvo x testes de paridade: ${passed} passaram, ${failed} falharam`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
