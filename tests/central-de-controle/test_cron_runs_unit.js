// Registro da rodada do notification-cron (migration 161): cronRunStart/cronRunFinish do código REAL de
// supabase/functions/notification-cron/index.ts (recorte entre as marcas ">>> REGISTRO DA RODADA" e "<<<"), com um Supabase de mentira.
// Confere também que o handler chama o registro no começo, nos dois erros de leitura e no fim. Uso: node tests/central-de-controle/test_cron_runs_unit.js
const fs = require('fs'), vm = require('vm'), path = require('path'), mod = require('module');
const src = fs.readFileSync(path.join(__dirname, '../../supabase/functions/notification-cron/index.ts'), 'utf8');
const body = src.slice(src.indexOf('// >>> REGISTRO DA RODADA'), src.indexOf('// <<< REGISTRO DA RODADA'));
const js = mod.stripTypeScriptTypes(body);
let pass = 0, fail = 0;
const t = (n, ok, x) => { if (ok) pass++; else { fail++; console.log('FALHA', n, x !== undefined ? JSON.stringify(x) : ''); } };
const ctx = { console: { warn() {}, log() {} }, Date }; vm.createContext(ctx);
vm.runInContext(js + '\nthis.start=cronRunStart;this.finish=cronRunFinish;', ctx);

function fake({ insertError = null, throwOnFrom = false } = {}){
  const log = [];
  return { log, from(tbl){
    if (throwOnFrom) throw new Error('boom');
    const q = { tbl, op: null, payload: null, eq: null };
    const api = {
      insert(p){ q.op = 'insert'; q.payload = p; return api; },
      update(p){ q.op = 'update'; q.payload = p; return api; },
      select(){ return api; },
      single(){ log.push(q); return Promise.resolve(insertError ? { data: null, error: insertError } : { data: { id: 7 }, error: null }); },
      eq(c, v){ q.eq = [c, v]; log.push(q); return Promise.resolve({ error: null }); },
    };
    return api;
  } };
}

(async () => {
  const sb = fake();
  const id = await ctx.start(sb);
  t('começo grava "running" e devolve o id', id === 7 && sb.log[0].tbl === 'notification_cron_runs' && sb.log[0].op === 'insert' && sb.log[0].payload.status === 'running', sb.log);
  await ctx.finish(sb, id, 'ok', { usersScanned: 40, notificationsCreated: 12, errorCount: 0, errors: ['nada pessoal aqui?'] });
  const up = sb.log[1];
  t('fim grava "ok", a hora e só as contagens', up.op === 'update' && up.payload.status === 'ok' && !!up.payload.finished_at && up.payload.users_scanned === 40 && up.payload.notifications_created === 12 && up.payload.error_count === 0 && JSON.stringify(up.eq) === '["id",7]', up);
  t('fim nunca grava a lista de erros (pode citar contas)', !('errors' in up.payload) && !JSON.stringify(up.payload).includes('nada pessoal'));
  const sb2 = fake();
  await ctx.finish(sb2, 9, 'error', null);
  t('erro de leitura grava "error" sem contagens', sb2.log[0].payload.status === 'error' && sb2.log[0].payload.users_scanned === null);
  const sb3 = fake({ insertError: { message: 'relation "notification_cron_runs" does not exist' } });
  t('sem a tabela (migration não aplicada): devolve null, sem quebrar', (await ctx.start(sb3)) === null);
  const sb4 = fake();
  await ctx.finish(sb4, null, 'ok', {});
  t('sem id: o fim não grava nada', sb4.log.length === 0);
  t('Supabase que lança erro: começo devolve null', (await ctx.start(fake({ throwOnFrom: true }))) === null);
  let threw = false; try { await ctx.finish(fake({ throwOnFrom: true }), 3, 'ok', {}); } catch (e) { threw = true; }
  t('Supabase que lança erro: fim não derruba a rotina', !threw);

  // ---- ligações no handler ----
  const h = src.slice(src.indexOf('Deno.serve(async'));
  const iStart = h.indexOf('const runId = await cronRunStart(supabase);');
  t('handler: registro começa logo depois de criar o cliente (depois da senha do cron)', iStart > h.indexOf('createClient(supabaseUrl, serviceRoleKey)') && iStart > h.indexOf("'unauthorized'"));
  t('handler: os 2 erros de leitura fecham a rodada como "error"', (h.match(/await cronRunFinish\(supabase, runId, 'error', null\);\n\s*return new Response/g) || []).length === 2);
  t('handler: fim fecha a rodada como "ok" com o resumo, antes de responder', h.indexOf("await cronRunFinish(supabase, runId, 'ok', summary);") > h.indexOf('const summary = {') && h.indexOf("await cronRunFinish(supabase, runId, 'ok', summary);") < h.lastIndexOf('return new Response(JSON.stringify(summary)'));
  console.log(`notification-cron (registro da rodada): ${pass}/${pass + fail}`);
  process.exit(fail ? 1 : 0);
})();
