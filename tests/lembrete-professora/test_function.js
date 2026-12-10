// Edge Function admin-send-reminder (index.ts) em Node, com Supabase e Resend de mentira. Confere: sem login, não-admin, pedido inválido,
// recusa da RPC (limite, e-mail desligado), envio ok (e-mail no idioma da aluna, Idempotency-Key, reply_to, List-Unsubscribe), resposta sem
// e-mail da aluna, Resend com erro (error) e sem resposta (unknown), conta sem e-mail, link de sair (POST desliga; GET redireciona; assinatura errada).
// Rodar: node tests/lembrete-professora/test_function.js
const fs = require('fs'), path = require('path'), os = require('os');
const ts = require('typescript');
const ROOT = path.join(__dirname, '../..');
let passed = 0, failed = 0;
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x).slice(0, 300) : ''); } };

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'asr-'));
  const coreSrc = path.join(ROOT, 'supabase/functions/admin-send-reminder/core.mjs');
  const code = ts.transpileModule(fs.readFileSync(path.join(ROOT, 'supabase/functions/admin-send-reminder/index.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText
    .replace("'npm:@supabase/supabase-js@2'", `'${path.join(tmp, 'fake.mjs')}'`).replace("'./core.mjs'", `'${coreSrc}'`);
  fs.writeFileSync(path.join(tmp, 'index.mjs'), code);
  fs.writeFileSync(path.join(tmp, 'fake.mjs'), `export const createClient = (url, key, opts) => globalThis.__mk(key, opts);`);

  const ADMIN = 'Bearer token-da-admin', ALUNA = 'Bearer token-da-aluna';
  const SID = '11111111-2222-3333-4444-555555555555';
  const SIGKEY = 'chave-propria-do-lembrete-com-mais-de-32-caracteres';
  const S = { claim: null, claimArgs: null, rows: [], unsub: [], emails: { [SID]: 'ana@x.invalid' }, resend: { mode: 'ok' }, sent: [] };
  const reset = () => { S.claim = { ok: true, id: 7, ui_lang: 'pt-BR', variant: 'B', subject: 'Ana, sinto falta de você no francês' }; S.claimArgs = null; S.rows = [{ id: 7, status: 'pending' }]; S.unsub = []; S.sent = []; S.resend = { mode: 'ok' }; };
  globalThis.__mk = (key, opts) => {
    const auth = opts && opts.global && opts.global.headers && opts.global.headers.Authorization;
    if (key === 'anon') return {
      auth: { getUser: async () => (auth === ADMIN || auth === ALUNA ? { data: { user: { id: auth === ADMIN ? 'admin' : 'aluna' } }, error: null } : { data: null, error: { message: 'bad jwt' } }) },
      rpc: async (name, args) => {
        if (name !== 'admin_reminder_claim') return { data: null, error: { message: 'rpc?' } };
        if (auth !== ADMIN) return { data: null, error: { message: 'not_authorized' } };
        S.claimArgs = args; return { data: S.claim, error: null };
      },
    };
    return {
      rpc: async (name, args) => {
        if (name === 'teacher_reminder_signing_key') return { data: SIGKEY, error: null };
        if (name === '_teacher_reminder_unsubscribe') { S.unsub.push(args.p_user); return { data: true, error: null }; }
        return { data: null, error: { message: 'rpc?' } };
      },
      from: (table) => ({ update: (patch) => ({ eq: async (k, v) => { S.rows.filter(r => r[k] === v).forEach(r => Object.assign(r, patch, { _table: table })); return { error: null }; } }) }),
      auth: { admin: { getUserById: async (id) => (S.userErr ? { data: null, error: { message: 'auth fora' } } : { data: { user: S.emails[id] ? { email: S.emails[id] } : null }, error: null }) } },
    };
  };
  globalThis.fetch = async (url, init) => {
    S.sent.push({ url, headers: init.headers, body: JSON.parse(init.body) });
    if (S.resend.mode === 'throw') throw new Error('timeout');
    if (S.resend.mode === '503') return { ok: false, status: 503, json: async () => ({}), text: async () => 'x' };
    if (S.resend.mode === 'fail') return { ok: false, status: 422, json: async () => ({}), text: async () => 'x' };
    return { ok: true, status: 200, json: async () => ({ id: 're_123' }), text: async () => '' };
  };
  let handler;
  const ENV = { SUPABASE_URL: 'https://p.supabase.co', SUPABASE_ANON_KEY: 'anon', SUPABASE_SERVICE_ROLE_KEY: 'srv', RESEND_API_KEY: 're_x', RESEND_FROM_EMAIL: 'Prof Brune <nao-responda@profbrune.com.br>' };
  globalThis.Deno = { env: { get: (k) => ENV[k] }, serve: (h) => { handler = h; } };
  const origErr = console.error; const logs = []; console.error = (...a) => logs.push(a.join(' '));
  await import(path.join(tmp, 'index.mjs'));

  const FN = 'https://p.supabase.co/functions/v1/admin-send-reminder';
  const body = (o) => JSON.stringify(Object.assign({ student_id: SID, language: 'frances', subject: 'Ana, sinto falta de você no francês', body: 'Oi, Ana!\n\nSeparei uns cartões.' }, o || {}));
  const post = (auth, b) => handler(new Request(FN, { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, auth ? { Authorization: auth } : {}), body: b === undefined ? body() : b }));
  const J = async (r) => ({ s: r.status, j: await r.json() });

  reset();
  let r = await J(await post(null)); check('sem login: 401', r.s === 401 && r.j.error === 'missing_authorization', r);
  r = await J(await post('Bearer qualquer')); check('token inválido: 401', r.s === 401, r);
  r = await J(await post(ALUNA)); check('aluna: 403', r.s === 403 && r.j.error === 'forbidden', r);
  check('aluna: nada enviado', S.sent.length === 0);
  r = await J(await post(ADMIN, '{')); check('json quebrado: 400', r.s === 400, r);
  r = await J(await post(ADMIN, body({ language: 'xx' }))); check('idioma desconhecido: 400', r.s === 400 && r.j.error === 'invalid_language', r);
  r = await J(await post(ADMIN, body({ body: '' }))); check('mensagem vazia: 400', r.s === 400 && r.j.error === 'invalid_body', r);

  reset(); S.claim = { ok: false, reason: 'weekly_limit', next_allowed_at: '2026-12-05T10:00:00Z' };
  r = await J(await post(ADMIN)); check('limite semanal: 409 com data', r.s === 409 && r.j.error === 'weekly_limit' && r.j.next_allowed_at, r);
  check('limite: nada enviado', S.sent.length === 0);
  reset(); S.claim = { ok: false, reason: 'email_off' };
  r = await J(await post(ADMIN)); check('e-mail desligado: 409', r.s === 409 && r.j.error === 'email_off', r);

  // envio ok
  reset();
  r = await J(await post(ADMIN));
  check('envio ok: 200', r.s === 200 && r.j.ok && r.j.status === 'sent' && r.j.sent_at, r);
  check('resposta nunca leva o e-mail', !JSON.stringify(r.j).includes('@'), r.j);
  check('claim com o assunto e idioma', S.claimArgs && S.claimArgs.p_student === SID && S.claimArgs.p_language === 'frances' && S.claimArgs.p_subject.startsWith('Ana'), S.claimArgs);
  const m = S.sent[0];
  check('Resend chamado 1 vez', S.sent.length === 1);
  check('para a aluna', m && m.body.to === 'ana@x.invalid');
  check('reply_to contato@', m && m.body.reply_to === 'contato@profbrune.com.br');
  check('remetente do secret', m && m.body.from === ENV.RESEND_FROM_EMAIL);
  check('Idempotency-Key pelo registro', m && m.headers['Idempotency-Key'] === 'teacher-reminder-p-7');
  check('List-Unsubscribe de 1 clique', m && /^<https:\/\/p\.supabase\.co\/functions\/v1\/admin-send-reminder\?u=/.test(m.body.headers['List-Unsubscribe']) && m.body.headers['List-Unsubscribe-Post'] === 'List-Unsubscribe=One-Click');
  check('link de sair no e-mail vai para a página do site', m && m.body.html.includes('https://app.profbrune.com.br/sair-lembretes/?u=' + SID));
  check('e-mail em pt com botão B', m && m.body.html.includes('Revisar meus cartões') && m.body.html.includes('Recado da professora'));
  check('texto puro junto', m && m.body.text && m.body.text.includes('Separei uns cartões.'));
  check('registro marcado sent com id do Resend', S.rows[0].status === 'sent' && S.rows[0].resend_id === 're_123' && S.rows[0].sent_at && S.rows[0]._table === 'teacher_reminders', S.rows[0]);

  // idioma da aluna vem do servidor
  reset(); S.claim.ui_lang = 'en'; S.claim.variant = 'A';
  await post(ADMIN, body({ subject: 'Ana, just saying hi', body: 'Hi, Ana!' }));
  check('site em inglês: moldura em inglês', S.sent[0] && S.sent[0].body.html.includes('A note from your teacher') && S.sent[0].body.html.includes('Get back to studying') && !S.sent[0].body.html.includes('Recado'));
  check('site em inglês: link de sair com l=en', S.sent[0] && S.sent[0].body.html.includes('l=en'));

  // Resend com erro / sem resposta
  reset(); S.resend.mode = 'fail';
  r = await J(await post(ADMIN)); check('Resend recusou: 502 error', r.s === 502 && r.j.status === 'error', r);
  check('registro error (libera de novo)', S.rows[0].status === 'error' && !S.rows[0].sent_at, S.rows[0]);
  reset(); S.resend.mode = 'throw';
  r = await J(await post(ADMIN)); check('sem resposta: 202 unknown', r.s === 202 && r.j.status === 'unknown', r);
  check('registro unknown (conta no limite)', S.rows[0].status === 'unknown', S.rows[0]);

  reset(); S.resend.mode = '503';
  r = await J(await post(ADMIN)); check('Resend 503: unknown (não libera de novo)', r.s === 202 && r.j.status === 'unknown' && S.rows[0].status === 'unknown', r);

  // falha passageira ao ler a conta não vira "sem e-mail"
  reset(); S.userErr = true;
  r = await J(await post(ADMIN)); check('falha ao ler a conta: 500 server', r.s === 500 && r.j.error === 'server' && S.sent.length === 0, r);
  S.userErr = false;

  // conta sem e-mail
  reset(); delete S.emails[SID];
  r = await J(await post(ADMIN)); check('sem e-mail: 422', r.s === 422 && r.j.error === 'no_email', r);
  check('sem e-mail: registro error e nada enviado', S.rows[0].status === 'error' && S.sent.length === 0);
  S.emails[SID] = 'ana@x.invalid';

  // link de sair
  const C = await import(coreSrc);
  const tok = await C.signUnsubscribe(SIGKEY, SID);
  reset();
  r = await J(await handler(new Request(`${FN}?u=${SID}&t=${tok}&l=pt`, { method: 'POST', body: 'List-Unsubscribe=One-Click' })));
  check('sair (POST): ok e mudou', r.s === 200 && r.j.ok && r.j.changed === true, r);
  check('sair: desligou a conta certa', S.unsub.length === 1 && S.unsub[0] === SID, S.unsub);
  r = await J(await handler(new Request(`${FN}?u=${SID}&t=errado&l=pt`, { method: 'POST', body: '' })));
  check('sair com assinatura errada: 400', r.s === 400 && r.j.error === 'invalid_link', r);
  check('assinatura errada não desliga', S.unsub.length === 1);
  const g = await handler(new Request(`${FN}?u=${SID}&t=${tok}&l=en`, { method: 'GET' }));
  check('GET redireciona para a página do site', g.status === 302 && g.headers.get('Location') === `https://app.profbrune.com.br/sair-lembretes/?u=${SID}&t=${tok}&l=en`, g.headers.get('Location'));
  check('GET não desliga sozinho', S.unsub.length === 1);
  const g2 = await handler(new Request(`${FN}?u=${SID}&t=quebrado&l=pt`, { method: 'GET' }));
  check('GET com link quebrado vai para a página (sem u e t)', g2.status === 302 && g2.headers.get('Location') === 'https://app.profbrune.com.br/sair-lembretes/?l=pt', g2.headers.get('Location'));
  check('GET quebrado não desliga', S.unsub.length === 1);
  const o = await handler(new Request(FN, { method: 'OPTIONS' }));
  check('OPTIONS com CORS', o.status === 200 && o.headers.get('Access-Control-Allow-Origin') === '*');

  check('logs nunca levam e-mail', !logs.some(l => l.includes('@')), logs);
  console.error = origErr;
  console.log(`Lembrete da professora (função): ${passed}/${passed + failed} verificações — ${failed ? 'FALHOU' : 'OK'}`);
  process.exit(failed ? 1 : 0);
})();
