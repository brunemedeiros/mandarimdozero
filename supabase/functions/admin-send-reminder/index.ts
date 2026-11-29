// Edge Function `admin-send-reminder`: "Escrever lembrete" da Visão Geral (Painel de Admin). Migration 162; plano em
// docs/central-de-controle-plano.md, seção 9.3. Deploy com verify_jwt:false porque o "Parar de receber" do e-mail vem sem login;
// cada rota confere quem chama:
//   - POST com JSON e Authorization (a admin logada): envia UM lembrete. Quem decide se pode é a RPC admin_reminder_claim, chamada COM o
//     token de quem clicou (is_admin(), vínculo ativo, trava por aluna, 1 a cada 7 dias, teto de 15 por dia, e-mail ligado); ela grava
//     "pending" e devolve idioma do site, texto A/B/C e nome. O e-mail da aluna é lido aqui (service role) e NUNCA volta para a tela.
//   - POST com ?u=<conta>&t=<assinatura> (página sair-lembretes/ do site ou o "cancelar inscrição" de 1 clique do Gmail): desliga o
//     e-mail de lembretes (channels.reengajamento) pela _teacher_reminder_unsubscribe. Responde JSON.
//   - GET com ?u&t: redireciona para a página do site (o Supabase entrega HTML de função como texto cru).
// Resend: Idempotency-Key por registro (nunca duplica), reply_to contato@, versão em texto puro. Erro claro = 'error' (pode tentar de
// novo); sem resposta = 'unknown' (conta no limite). Respostas de erro só com código, sem detalhe técnico. Núcleo: core.mjs.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { APP_URL, REPLY_TO, idempotencyKey, langOf, outcomeOf, renderReminder, signUnsubscribe, validateInput, verifyUnsubscribe } from './core.mjs';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' };
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const resendApiKey = Deno.env.get('RESEND_API_KEY');
const resendFrom = Deno.env.get('RESEND_FROM_EMAIL');
const RESEND_TIMEOUT_MS = 15000;

let signingKeyCache: string | null = null;
async function signingKey(sb: any): Promise<string> {
  if (signingKeyCache) return signingKeyCache;
  const { data, error } = await sb.rpc('teacher_reminder_signing_key');
  if (error || typeof data !== 'string' || data.length < 32) throw new Error('sem_chave_de_assinatura');
  signingKeyCache = data;
  return data;
}

async function unsubscribe(req: Request, url: URL): Promise<Response> {
  const sb = createClient(supabaseUrl, serviceRoleKey);
  const u = url.searchParams.get('u') || '', t = url.searchParams.get('t') || '';
  let key = '';
  try { key = await signingKey(sb); } catch (_) { return json(500, { ok: false, error: 'server' }); }
  const valid = await verifyUnsubscribe(key, u, t);
  if (req.method === 'GET') {
    // GET nunca desliga nada (antivírus abrem links). Link quebrado também vai para a página, que mostra "link não é válido".
    const l = url.searchParams.get('l') === 'en' ? 'en' : 'pt';
    const q = valid ? `u=${encodeURIComponent(u)}&t=${encodeURIComponent(t)}&l=${l}` : `l=${l}`;
    return new Response(null, { status: 302, headers: { ...CORS, Location: `${APP_URL}sair-lembretes/?${q}` } });
  }
  if (!valid) return json(400, { ok: false, error: 'invalid_link' });
  const { data, error } = await sb.rpc('_teacher_reminder_unsubscribe', { p_user: u });
  if (error) { console.error('admin-send-reminder: falha ao desligar o e-mail de lembretes'); return json(500, { ok: false, error: 'server' }); }
  // sem linha de preferências = e-mail já desligado (é opt-in): "pronto" continua verdade; changed diz se mudou algo
  return json(200, { ok: true, changed: data === true });
}

async function callResend(id: number, to: string, mail: { subject: string; html: string; text: string }, unsub: string) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), RESEND_TIMEOUT_MS);
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST', signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${resendApiKey}`, 'Idempotency-Key': idempotencyKey(supabaseUrl, id) },
      body: JSON.stringify({ from: resendFrom, to, reply_to: REPLY_TO, subject: mail.subject, html: mail.html, text: mail.text,
        headers: { 'List-Unsubscribe': `<${unsub}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } }),
    });
    let resendId: string | null = null;
    if (res.ok) { try { resendId = (await res.json())?.id || null; } catch (_) { /* sem id */ } }
    else console.error('admin-send-reminder: Resend recusou', id, res.status);
    return { status: outcomeOf({ httpStatus: res.status, threw: false }), resendId };
  } catch (_) {
    console.error('admin-send-reminder: Resend sem resposta', id);
    return { status: outcomeOf({ httpStatus: 0, threw: true }), resendId: null };
  } finally { clearTimeout(timer); }
}

async function send(req: Request): Promise<Response> {
  const auth = req.headers.get('Authorization') || '';
  if (!auth.startsWith('Bearer ')) return json(401, { ok: false, error: 'missing_authorization' });
  let payload: unknown;
  try { payload = await req.json(); } catch (_) { return json(400, { ok: false, error: 'invalid_json' }); }
  const v = validateInput(payload);
  if (!v.ok) return json(400, { ok: false, error: v.error });
  const { student, language, subject, body } = v.value!;
  if (!resendApiKey || !resendFrom) return json(500, { ok: false, error: 'email_not_configured' });

  const asCaller = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: auth } } });
  const { data: who, error: whoErr } = await asCaller.auth.getUser();
  if (whoErr || !who?.user) return json(401, { ok: false, error: 'not_logged_in' });

  // A RPC confere tudo e grava "pending" numa transação só (trava por aluna).
  const { data: claim, error: claimErr } = await asCaller.rpc('admin_reminder_claim', { p_student: student, p_language: language, p_subject: subject });
  if (claimErr) {
    if (/not_authorized/.test(claimErr.message || '')) return json(403, { ok: false, error: 'forbidden' });
    if (/invalid_subject/.test(claimErr.message || '')) return json(400, { ok: false, error: 'invalid_subject' });
    console.error('admin-send-reminder: falha na reserva do envio');
    return json(500, { ok: false, error: 'server' });
  }
  if (!claim?.ok) return json(409, { ok: false, error: claim?.reason || 'not_allowed', next_allowed_at: claim?.next_allowed_at || null });
  const id = Number(claim.id);

  const sb = createClient(supabaseUrl, serviceRoleKey);
  const mark = async (status: string, resendId: string | null) => {
    const patch: Record<string, unknown> = { status, resend_id: resendId };
    if (status === 'sent') patch.sent_at = new Date().toISOString();
    // Se não gravar, a linha fica "pending" e conta no limite da semana mesmo assim (migration 163): tenta mais uma vez.
    for (let i = 0; i < 2; i++) {
      const { error } = await sb.from('teacher_reminders').update(patch).eq('id', id);
      if (!error) return;
    }
    console.error('admin-send-reminder: falha ao registrar o resultado', id);
  };

  const { data: u, error: uErr } = await sb.auth.admin.getUserById(student);
  if (uErr) { await mark('error', null); console.error('admin-send-reminder: falha ao ler a conta'); return json(500, { ok: false, error: 'server' }); }
  const to = u?.user?.email || '';
  if (!to) { await mark('error', null); return json(422, { ok: false, error: 'no_email' }); }

  let unsub = '';
  try {
    const key = await signingKey(sb);
    const tok = await signUnsubscribe(key, student);
    unsub = `${supabaseUrl}/functions/v1/admin-send-reminder?u=${encodeURIComponent(student)}&t=${tok}&l=${langOf(claim.ui_lang)}`;
  } catch (_) { await mark('error', null); return json(500, { ok: false, error: 'server' }); }
  const unsubPage = unsub.replace(`${supabaseUrl}/functions/v1/admin-send-reminder?`, `${APP_URL}sair-lembretes/?`);

  const mail = renderReminder({ uiLang: claim.ui_lang, language, variant: claim.variant, subject: claim.subject || subject, body, unsubscribeUrl: unsubPage });
  const r = await callResend(id, to, mail, unsub);
  await mark(r.status, r.resendId);
  if (r.status === 'sent') return json(200, { ok: true, status: 'sent', sent_at: new Date().toISOString() });
  if (r.status === 'unknown') return json(202, { ok: false, status: 'unknown', error: 'unconfirmed' });
  return json(502, { ok: false, status: 'error', error: 'resend_failed' });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const url = new URL(req.url);
  try {
    if (url.searchParams.has('u') && url.searchParams.has('t') && (req.method === 'GET' || req.method === 'POST')) return await unsubscribe(req, url);
    if (req.method === 'POST') return await send(req);
    return json(405, { ok: false, error: 'method_not_allowed' });
  } catch (_) {
    console.error('admin-send-reminder: erro inesperado');
    return json(500, { ok: false, error: 'server' });
  }
});
