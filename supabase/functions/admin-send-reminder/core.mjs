// Núcleo puro da Edge Function `admin-send-reminder` (lembrete escolhido pela professora; migration 162; plano em
// docs/central-de-controle-plano.md, seção 9.3). Sem rede e sem banco: testado em Node (tests/lembrete-professora/).
// O que é da moldura (etiqueta, botão, despedida, assinatura, rodapé, nome do idioma) sai SEMPRE no idioma do site da aluna (`_ui_lang`
// lido no servidor), nunca pelo que a tela manda. O assunto e a mensagem são os que a professora escreveu (já no idioma da aluna).
// Visual Prof Brune: a mesma moldura do e-mail de cartões novos (brandEmailHtml), com parágrafos.
import { brandEmailHtml, esc } from '../teacher-cards-digest/core.mjs';
import { splitTitle } from '../notification-cron/email-brand.mjs';

export const APP_URL = 'https://app.profbrune.com.br/';
export const SITE_OF = { frances: 'fr', mandarim: 'zh' }; // Português fica sem lembrete até o site pt abrir (decisão da autora, 2026-11-29)
export const MAX_SUBJECT = 120;
export const MAX_BODY = 2000;
export const REPLY_TO = 'contato@profbrune.com.br';

const T = {
  pt: {
    code: 'pt-BR', brand: 'IDIOMAS COM PROF BRUNE', label: 'Recado da professora', tag: 'aulas de idiomas online',
    bye: 'Te espero lá!', sig: 'Brune, sua professora de idiomas',
    button: { A: 'Voltar a estudar', B: 'Revisar meus cartões', C: 'Começar a estudar' },
    footer: 'Você recebeu este recado porque estuda comigo. Se quiser falar comigo, é só responder este e-mail.',
    stop: 'Parar de receber lembretes por e-mail',
  },
  en: {
    code: 'en', brand: 'LANGUAGES WITH PROF BRUNE', label: 'A note from your teacher', tag: 'online language classes',
    bye: 'See you there!', sig: 'Brune, your language teacher',
    button: { A: 'Get back to studying', B: 'Review my cards', C: 'Start studying' },
    footer: 'You\'re getting this because you study with me. Want to write back? Just reply to this email.',
    stop: 'Stop reminder emails',
  },
};
export const langOf = (uiLang) => (uiLang === 'en' ? 'en' : 'pt');

// Botão: página inicial do curso (decisão da autora, 2026-11-29), com UTM.
export function buttonUrl(language) {
  const site = SITE_OF[language] || 'fr';
  return `${APP_URL}${site}/?utm_source=email&utm_medium=email&utm_campaign=lembrete_professora`;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Confere o pedido da tela. Devolve { ok, error } ou { ok, value: { student, language, subject, body } }.
export function validateInput(p) {
  const x = p && typeof p === 'object' ? p : {};
  const student = String(x.student_id || '').trim();
  const language = String(x.language || '').trim();
  // eslint-disable-next-line no-control-regex
  const subject = String(x.subject == null ? '' : x.subject).replace(/[\u0000-\u001f\u007f\u0085\u2028\u2029]+/g, ' ').replace(/\s{2,}/g, ' ').trim();
  const body = String(x.body == null ? '' : x.body).replace(/\r\n?/g, '\n').trim();
  if (!UUID.test(student)) return { ok: false, error: 'invalid_student' };
  if (!SITE_OF[language]) return { ok: false, error: 'invalid_language' };
  if (!subject || subject.length > MAX_SUBJECT) return { ok: false, error: 'invalid_subject' };
  if (!body || body.length > MAX_BODY) return { ok: false, error: 'invalid_body' };
  return { ok: true, value: { student, language, subject, body } };
}

// Parágrafos: linha em branco separa; espaços sobrando saem.
export function toParagraphs(body) {
  return String(body || '').split(/\n\s*\n/).map(s => s.split('\n').map(l => l.trim()).join('\n').trim()).filter(Boolean);
}

export function renderReminder({ uiLang, language, variant, subject, body, unsubscribeUrl }) {
  const L = T[langOf(uiLang)];
  const paragraphs = toParagraphs(body);
  const [titleA, titleB] = splitTitle(subject);
  const url = buttonUrl(language);
  const button = L.button[variant] || L.button.A;
  const pre = paragraphs.join(' ').replace(/\s+/g, ' ').slice(0, 110);
  const stop = unsubscribeUrl ? `<a href="${esc(unsubscribeUrl)}" style="color:#5d4f72">${esc(L.stop)}</a>` : '';
  const html = brandEmailHtml({ langCode: L.code, brand: L.brand, subject, pre, label: L.label, titleA, titleB, paragraphs, box: [],
    button, buttonUrl: url, bye: L.bye, sig: L.sig, tag: L.tag, footerHtml: `${esc(L.footer)}${stop ? '<br>' + stop : ''}` });
  const text = [...paragraphs.flatMap(x => [x, '']), `${button}: ${url}`, '', `${L.bye} ${L.sig}`, '',
    L.footer + (unsubscribeUrl ? `\n${L.stop}: ${unsubscribeUrl}` : '')].join('\n');
  return { subject, html, text };
}

// Link de sair assinado (HMAC com a chave própria do Vault, migration 162). Sem prazo: sair deve funcionar sempre.
async function hmacHex(secret, message) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(message)));
  return Array.from(sig).map(b => b.toString(16).padStart(2, '0')).join('');
}
function safeEq(a, b) {
  const ea = new TextEncoder().encode(a), eb = new TextEncoder().encode(b);
  let d = ea.length ^ eb.length;
  for (let i = 0; i < Math.max(ea.length, eb.length); i++) d |= (ea[i] || 0) ^ (eb[i] || 0);
  return d === 0;
}
export async function signUnsubscribe(secret, userId) { return hmacHex(secret, 'lembrete-prof-sair:' + userId); }
export async function verifyUnsubscribe(secret, userId, token) {
  if (!secret || secret.length < 32 || !UUID.test(String(userId || '')) || !token) return false;
  return safeEq(await signUnsubscribe(secret, userId), String(token));
}

// Resultado da chamada ao Resend -> situação gravada. Só recusa clara (4xx) = 'error' (libera novo envio). Sem resposta, erro do lado do
// Resend (5xx), 408 e 409 (pedido igual ainda em andamento) = 'unknown': o e-mail pode ter saído, então conta no limite e não duplica.
export function outcomeOf({ httpStatus, threw }) {
  if (threw) return 'unknown';
  if (httpStatus >= 200 && httpStatus < 300) return 'sent';
  if (httpStatus >= 500 || httpStatus === 408 || httpStatus === 409) return 'unknown';
  return 'error';
}

// Chave contra envio duplicado: projeto + registro (Staging e produção começam os dois no id 1).
export function idempotencyKey(supabaseUrl, id) {
  let ref = 'projeto';
  try { ref = new URL(supabaseUrl).hostname.split('.')[0] || ref; } catch (_) { /* fica o padrão */ }
  return `teacher-reminder-${ref}-${id}`;
}
