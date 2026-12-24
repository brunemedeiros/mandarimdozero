// E-mail diário "cartões novos da professora" (proposta de 2026-11-23, prévia em docs/email/previas/cartoes-professora.html).
// Núcleo PURO (sem rede, sem banco): textos e HTML no padrão Prof Brune, regra de quem recebe qual e-mail, preferência e link de sair.
// Testes: node tests/email-cartoes-professora/test_core.js. A Edge Function (index.ts) só liga isto ao banco e ao Resend.

export const CATEGORY = 'cartoes_professora';
// Resumo semanal (P-025): fica na MESMA matriz de preferências (notification_preferences.channels), ao lado do aviso do dia, para as
// Configurações mostrarem a escolha certa e qualquer "desligar e-mails" desligar os dois. ['email'] = ligado.
export const WEEKLY_CATEGORY = 'cartoes_professora_semanal';
export const APP_URL = 'https://app.profbrune.com.br/';
// Link do botão com UTM (padrão do site; o GA4 só guarda depois do "Aceitar").
export const BUTTON_URL = APP_URL + '?utm_source=email&utm_medium=email&utm_campaign=cartoes_novos';
export const BUTTON_URL_WEEKLY = APP_URL + '?utm_source=email&utm_medium=email&utm_campaign=cartoes_semanal';
// Versão 2 do aviso do dia (2026-12-24): utm_content separa os cliques da versão nova no GA4.
export const BUTTON_URL_V2 = BUTTON_URL + '&utm_content=v2';

// Resumo semanal (escolha de quem sai do aviso diário): sempre aos domingos, no mesmo agendamento das 11h UTC (8h de Brasília).
export const isSunday = ymd => new Date(String(ymd) + 'T12:00:00Z').getUTCDay() === 0;

// Motivos de saída aceitos (a mesma lista da tela e do check da migration 149).
export const EXIT_REASONS = ['muitos_emails', 'sem_tempo', 'cartoes_nao_servem', 'sem_interesse', 'prefiro_site', 'outro'];
// Lê o que a página do site (ou o "cancelar inscrição" do Gmail) manda no POST: a = sair | semanal | voltar; r = motivo; o = texto do "outro".
// Sem nada (POST de 1 clique do Gmail: `List-Unsubscribe=One-Click`) = sair, sem motivo.
export function parseExitForm(...sources) {
  const g = k => { for (const sp of sources) { const v = sp && sp.get && sp.get(k); if (v != null && v !== '') return v; } return ''; };
  const a = g('a'), action = a === 'semanal' || a === 'voltar' ? a : 'sair';
  const r = g('r'), reason = action !== 'voltar' && EXIT_REASONS.includes(r) ? r : null;
  const other = reason === 'outro' ? g('o').replace(/\s+/g, ' ').trim().slice(0, 200) : '';
  return { action, reason, other: other || null };
}

const T = {
  pt: {
    lang: 'pt-BR', brand: 'IDIOMAS COM PROF BRUNE',
    novos: {
      // Versão 2 (Pedro do Marketing, escolhas da dona em 2026-12-24): pergunta com um cartão de verdade no assunto e no meio do e-mail.
      subject: (n, nome, tz) => (tz ? `Você lembra como se diz “${tz.word}” em ${tz.langName}?` : (n === 1 ? 'Você ainda lembra do que viu na aula?' : `Quantos desses ${n} você ainda lembra?`)),
      pre: 'Antes que você esqueça!',
      label: 'Cartões novos',
      titleA: n => (n === 1 ? 'Será que você' : 'Quantos você'), titleB: 'ainda lembra?',
      paragraphs: (n, nome) => [`${nome ? `Oi, ${nome}!` : 'Oi!'} Separei ${n === 1 ? '1 cartão' : `${n} cartões`} com o que a gente viu nas últimas aulas.`,
        'Sem revisão, a memória vai apagando a aula aos pouquinhos. Revisa agora e ela fica com você.'],
      card: (n, tz) => (tz ? { top: n === 1 ? 'Seu cartão novo' : `Um dos seus ${n} cartões`, big: `“${tz.word}”`, bottom: `Como se diz em ${tz.langName}?` }
        : { top: n === 1 ? 'Seu cartão novo' : `Cartão 1 de ${n}`, big: '?', bottom: 'Será que você acerta?' }),
      ps: n => (n === 1 ? '' : 'se hoje só der tempo de um, faz só o primeiro. Já conta!'),
      button: n => (n === 1 ? 'Ver o cartão' : 'Ver o primeiro cartão'), bye: 'Até já!',
    },
    semanal: {
      subject: n => (n === 1 ? 'Seu resumo da semana: 1 cartão novo' : `Seu resumo da semana: ${n} cartões novos`),
      pre: 'Os cartões novos da semana, num só e-mail.',
      label: 'Resumo da semana',
      titleA: n => (n === 1 ? '1 cartão novo' : `${n} cartões novos`), titleB: 'nesta semana!',
      body: (n, nome) => `${nome ? `Oi, ${nome}!` : 'Oi!'} Este é o seu resumo de domingo: ${n === 1 ? '1 cartão novo' : `${n} cartões novos`} para você revisar, com o que a gente viu nas aulas da semana.`,
      box: n => [n === 1 ? '1 cartão novo na sua Revisão' : `${n} cartões novos na sua Revisão`, 'Leva poucos minutos por dia', 'Um e-mail por semana, sempre aos domingos'],
      button: 'Revisar meus cartões', bye: 'Boa semana!',
    },
    footer: 'Você recebe este aviso porque é aluno(a) da professora Brune.', stop: 'Parar de receber estes e-mails', sig: 'Brune, sua professora de idiomas', tag: 'aulas de idiomas online',
    test: 'TESTE: ',
  },
  en: {
    lang: 'en', brand: 'LANGUAGES WITH PROF BRUNE',
    novos: {
      subject: (n, nome, tz) => (tz ? `Do you remember how to say “${tz.word}” in ${tz.langName}?` : (n === 1 ? 'Do you still remember what we saw in class?' : `How many of these ${n} do you still remember?`)),
      pre: 'Before you forget!',
      label: 'New cards',
      titleA: n => (n === 1 ? 'Do you' : 'How many do you'), titleB: 'still remember?',
      paragraphs: (n, nome) => [`${nome ? `Hi, ${nome}!` : 'Hi!'} I made ${n === 1 ? '1 card' : `${n} cards`} with what we covered in our latest classes.`,
        'Without review, your memory slowly lets the class slip away. Review now and it stays with you.'],
      card: (n, tz) => (tz ? { top: n === 1 ? 'Your new card' : `One of your ${n} cards`, big: `“${tz.word}”`, bottom: `How do you say it in ${tz.langName}?` }
        : { top: n === 1 ? 'Your new card' : `Card 1 of ${n}`, big: '?', bottom: 'Can you get it right?' }),
      ps: n => (n === 1 ? '' : 'if you only have time for one today, just do the first one. It still counts!'),
      button: n => (n === 1 ? 'See the card' : 'See the first card'), bye: 'See you soon!',
    },
    semanal: {
      subject: n => (n === 1 ? 'Your weekly summary: 1 new card' : `Your weekly summary: ${n} new cards`),
      pre: 'This week\'s new cards, in a single email.',
      label: 'Weekly summary',
      titleA: n => (n === 1 ? '1 new card' : `${n} new cards`), titleB: 'this week!',
      body: (n, nome) => `${nome ? `Hi, ${nome}!` : 'Hi!'} This is your Sunday summary: ${n === 1 ? '1 new card' : `${n} new cards`} to review, based on what we covered in this week's classes.`,
      box: n => [n === 1 ? '1 new card in your Review' : `${n} new cards in your Review`, 'Only a few minutes a day', 'One email a week, always on Sundays'],
      button: 'Review my cards', bye: 'Have a great week!',
    },
    footer: 'You get this notice because you are a student of Prof Brune.', stop: 'Stop receiving these emails', sig: 'Brune, your language teacher', tag: 'online language classes',
    test: 'TEST: ',
  },
};

export const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Primeiro nome para o cumprimento ('' se não houver nome de verdade).
export function firstName(displayName) {
  const s = String(displayName == null ? '' : displayName).trim();
  if (!s) return '';
  return s.split(/\s+/)[0];
}

// Quem recebe e-mail: só quando entraram cartões novos do Banco desde o último e-mail "novos" (ou nos últimos 3 dias, na 1ª vez).
// Máximo 1 por dia por aluno (garantido também pelo banco). O lembrete para quem está parado foi retirado em 2026-11-25 (decisão da dona):
// quem some continua recebendo o aviso "sentimos sua falta" do notification-cron (dias 9, 15, 20 e 30 sem estudar).
export function decideKind({ newCount }) {
  return newCount >= 1 ? 'novos' : null;
}

// Preferência da conta (notification_preferences.channels): sem nada salvo = ligado (decisão da dona, 2026-11-23);
// desligado quando a categoria foi salva sem 'email' (Configurações > Notificações ou o link "Parar de receber").
export function allowsDigest(channels) {
  const c = channels && channels[CATEGORY];
  if (!Array.isArray(c)) return true;
  return c.includes('email');
}

// Quem escolheu o resumo semanal (e não está no aviso do dia: o diário vence se os dois estiverem ligados).
export function allowsWeekly(channels) {
  const c = channels && channels[WEEKLY_CATEGORY];
  return Array.isArray(c) && c.includes('email');
}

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
// Link de sair assinado: HMAC(segredo do agendamento, contexto + id da conta). Sem expiração (sair deve funcionar sempre).
export async function signUnsubscribe(secret, userId) { return hmacHex(secret, 'cartoes-prof-sair:' + userId); }
export async function verifyUnsubscribe(secret, userId, token) {
  if (!secret || secret.length < 24 || !userId || !token) return false;
  return safeEq(await signUnsubscribe(secret, userId), String(token));
}

// Esqueleto do padrão Prof Brune (cabeçalho cartão-postal com selo, caixa de destaque, botão azul, assinatura, rodapé; 2026-12-17). Usado pelo e-mail de cartões novos e
// pela prévia do aviso "sentimos sua falta" (mesmo visual). `footerHtml` já vem montado (pode ter link).
// `paragraphs` (opcional, lembrete da professora): lista de parágrafos no lugar de `body`; cada um escapado, quebra simples vira <br>.
// Pergunta com um cartão de verdade (assunto e cartão do meio; versão 2, 2026-12-24).
// O cartão mostra só o lado da tradução (a resposta fica no site). Só entra se essa tradução estiver no idioma do e-mail:
// cartão de português tem a tradução em inglês (e-mail en); francês e mandarim, em português (e-mail pt). Senão, o e-mail sai sem pergunta.
const NATIVE_OF = { portugues: 'en', frances: 'pt', mandarim: 'pt' };
const LANG_NAME = { pt: { frances: 'francês', mandarim: 'mandarim', portugues: 'português' }, en: { frances: 'French', mandarim: 'Mandarin', portugues: 'Portuguese' } };
export function cleanTranslation(s) {
  let t = String(s == null ? '' : s);
  if (/[\n\r{}<>]/.test(t)) return '';
  t = t.split(/[;/|]/)[0].replace(/\s*\([^)]*\)\s*/g, ' ').replace(/[“”"«»]/g, '').replace(/\s+/g, ' ').trim().replace(/[.!?:,]+$/, '').trim();
  return t.length >= 2 && t.length <= 40 ? t : '';
}
export function pickTeaser(cards, lang) {
  const L = lang === 'en' ? 'en' : 'pt';
  const ok = (cards || []).filter(c => c && NATIVE_OF[c.language_app_key] === L && String(c.front || '').trim() && !String(c.cloze_sentence || '').trim() && cleanTranslation(c.back_trans))
    .sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
  if (!ok.length) return null;
  return { word: cleanTranslation(ok[0].back_trans), langName: LANG_NAME[L][ok[0].language_app_key] };
}
// Logo P/B (marca) para o cabeçalho; só depois do merge na main o arquivo existe no site.
export const LOGO_URL = 'https://app.profbrune.com.br/icons/logo-email.png';

export function brandEmailHtml({ langCode, brand, subject, pre, label, titleA, titleB, body, paragraphs, box, card, ps, button, buttonUrl, bye, sig, tag, footerHtml, logoUrl }) {
  // Texto alternativo do selo (aparece quando o e-mail bloqueia imagens), no idioma do e-mail.
  const stampAlt = String(langCode || '').startsWith('en') ? 'Stamp with a photo of Prof. Brune in Paris' : 'Selo com a foto da Prof. Brune em Paris';
  const li = (box || []).map(x => `<tr><td width="28" valign="top" style="padding:5px 0;color:#3498D6;font-weight:900;font-size:17px">&#10003;</td><td valign="top" style="padding:5px 0;font-size:15px;line-height:1.55">${esc(x)}</td></tr>`).join('');
  const cardHtml = card ? `<a href="${esc(buttonUrl)}" style="text-decoration:none;color:#211B2B;display:block"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 22px"><tr><td align="center">
<table role="presentation" width="280" cellpadding="0" cellspacing="0" style="width:280px;max-width:100%;background:#FFFFFF;border:2px solid #E4DDD2;border-bottom:5px solid #E4DDD2;border-radius:18px"><tr><td align="center" style="padding:16px 18px 18px">
<div style="font-size:11px;font-weight:800;letter-spacing:.14em;color:#5E5868;text-transform:uppercase">${esc(card.top)}</div>
<div style="font-size:${card.big === '?' ? 54 : 28}px;line-height:1.2;font-weight:900;color:#2879B3;margin:8px 0 4px">${esc(card.big)}</div>
<div style="font-size:15px;line-height:1.45;color:#5E5868">${esc(card.bottom)}</div>
</td></tr></table></td></tr></table></a>` : '';
  const psHtml = ps ? `<p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#211B2B"><b>P.S.:</b> ${esc(ps)}</p>` : '';
  const boxHtml = li ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FAF5EA;border-radius:16px;margin:0 0 24px"><tr><td style="padding:14px 20px"><table role="presentation" cellpadding="0" cellspacing="0">${li}</table></td></tr></table>` : '';
  return `<!doctype html>
<html lang="${langCode}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;700;800;900&display=swap">
<style>@media (max-width:520px){.px{padding-left:18px!important;padding-right:18px!important}.h1{font-size:24px!important}.selo-cel{width:104px!important}.selo-img{width:104px!important;height:110px!important}.marca{font-size:11px!important;letter-spacing:.03em!important;white-space:nowrap}.etiqueta{font-size:10px!important;letter-spacing:.06em!important;padding:3px 9px!important;white-space:nowrap}}</style></head>
<body style="margin:0;padding:0;background:#FAF5EA">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(pre)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FAF5EA"><tr><td align="center" style="padding:24px 10px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border:1px solid #E4DDD2;border-radius:12px;overflow:hidden;font-family:'Nunito','Helvetica Neue',Arial,sans-serif;color:#211B2B">
<tr><td class="px" style="background:#FFFFFF;padding:28px 28px 22px 36px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td valign="middle" style="padding-right:12px">
<div class="marca" style="font-weight:900;font-size:13px;letter-spacing:.08em;color:#2879B3">${logoUrl ? `<img src="${esc(logoUrl)}" width="21" height="24" alt="" style="display:inline-block;vertical-align:middle;border:0;width:21px;height:24px;margin:0 8px 2px 0">` : ''}${esc(brand)}</div>
<div style="margin-top:14px"><span class="etiqueta" style="display:inline-block;border:1px solid #E36BCA;color:#A8328C;border-radius:999px;padding:3px 12px;font-size:11px;font-weight:800;letter-spacing:.14em;text-transform:uppercase">${esc(label)}</span></div>
<div class="h1" style="font-family:'Nunito','Helvetica Neue',Arial,sans-serif;font-weight:800;font-size:31px;line-height:1.15;margin:12px 0 0;letter-spacing:-.01em;color:#211B2B">${esc(titleA)} <span style="color:#C23FA3">${esc(titleB)}</span></div>
</td>
<td class="selo-cel" width="150" valign="middle" style="width:150px"><img class="selo-img" src="https://app.profbrune.com.br/icons/selo-email.png" width="150" height="158" alt="${esc(stampAlt)}" style="display:block;border:0;width:150px;height:158px"></td>
</tr></table>
</td></tr>
<tr><td style="padding:0 36px;font-size:0;line-height:0"><div style="border-top:1px solid #E4DDD2;height:0;font-size:0;line-height:0">&nbsp;</div></td></tr>
<tr><td class="px" style="padding:28px 28px 8px">
${Array.isArray(paragraphs) && paragraphs.length ? paragraphs.map(x => `<p style="margin:0 0 18px;font-size:16px;line-height:1.65">${esc(x).replace(/\n/g, '<br>')}</p>`).join('\n') : `<p style="margin:0 0 18px;font-size:16px;line-height:1.65">${esc(body)}</p>`}
${boxHtml}${cardHtml}<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:6px auto 24px"><tr><td align="center" bgcolor="#2879B3" style="border-radius:12px;background:#2879B3;border-bottom:3px solid #17496B">
<a href="${esc(buttonUrl)}" style="display:inline-block;padding:15px 34px;font-family:'Nunito','Helvetica Neue',Arial,sans-serif;font-size:16px;font-weight:800;color:#ffffff;text-decoration:none">${esc(button)}</a></td></tr></table>
${psHtml}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #E4DDD2;margin-top:6px"><tr>
<td width="72" valign="middle" style="padding:20px 14px 6px 0"><img src="https://app.profbrune.com.br/icons/brune-email.jpg" width="60" height="60" alt="Brune" style="display:block;border-radius:50%;border:2.5px solid #E36BCA"></td>
<td valign="middle" style="padding:20px 0 6px;font-size:15px;line-height:1.5"><b>${esc(bye)}</b><br>${esc(sig)}<br><a href="https://www.instagram.com/prof.brune/" style="color:#1d6fa5">Instagram</a> &middot; <a href="https://app.profbrune.com.br" style="color:#1d6fa5">app.profbrune.com.br</a></td></tr></table>
<div style="height:22px"></div></td></tr></table>
<p style="max-width:560px;margin:16px auto 0;text-align:center;color:#5E5868;font-family:'Nunito','Helvetica Neue',Arial,sans-serif;font-size:12px;line-height:1.6">${footerHtml}<br>@prof.brune &middot; ${esc(tag)}</p>
</td></tr></table></body></html>`;
}

export function renderEmail({ lang, kind, nome, n, unsubscribeUrl, test, teaser, logo }) {
  const L = T[lang === 'en' ? 'en' : 'pt'], K = L[kind];
  const count = Math.max(1, Number(n) || 1);
  const tz = kind === 'novos' ? (teaser || null) : null;
  const subject = (test ? L.test : '') + K.subject(count, nome, tz);
  const url = kind === 'semanal' ? BUTTON_URL_WEEKLY : BUTTON_URL_V2;
  const paragraphs = K.paragraphs ? K.paragraphs(count, nome) : null;
  const body = paragraphs ? paragraphs.join(' ') : K.body(count, nome);
  const box = K.box ? K.box(count) : null;
  const card = K.card ? K.card(count, tz) : null;
  const ps = K.ps ? K.ps(count) : '';
  const button = typeof K.button === 'function' ? K.button(count) : K.button;
  const stop = unsubscribeUrl ? `<a href="${esc(unsubscribeUrl)}" style="color:#5E5868">${esc(L.stop)}</a>` : '';
  const html = brandEmailHtml({ langCode: L.lang, brand: L.brand, subject, pre: K.pre, label: K.label, titleA: K.titleA(count), titleB: K.titleB, body, paragraphs, box, card, ps, button, buttonUrl: url, bye: K.bye, sig: L.sig, tag: L.tag, footerHtml: `${esc(L.footer)}${stop ? ' ' + stop : ''}`, logoUrl: logo ? LOGO_URL : '' });
  const text = [...(paragraphs || [body]).flatMap(x => [x, '']), ...(box ? [...box.map(x => '- ' + x), ''] : []),
    ...(card ? [`${card.top}: ${card.big === '?' ? card.bottom : card.big + ' ' + card.bottom}`, ''] : []),
    `${button}: ${url}`, '', ...(ps ? ['P.S.: ' + ps, ''] : []), `${K.bye} ${L.sig}`, '', L.footer + (unsubscribeUrl ? ` ${L.stop}: ${unsubscribeUrl}` : '')].join('\n');
  return { subject, html, text };
}
