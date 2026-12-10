// ---------- "Escrever lembrete" (Visão Geral, Painel de Admin): peças de HTML e rascunhos ----------
// Plano e decisões da autora: docs/central-de-controle-plano.md, seção 9.3 (migration 162, Edge Function admin-send-reminder).
// Só peças puras (dado -> string), testadas em Node: tests/lembrete-professora/test_ui_unit.js. Dados e eventos: shared/admin-reminder.js.
//
// Os RASCUNHOS abaixo não passam por t() de propósito: são o texto que a ALUNA recebe, no idioma do site DELA (ctx.ui_lang, lido no
// servidor), e não no idioma do site da professora. Textos A e B em pt-BR aprovados pela autora em 2026-11-29; C (nunca estudou) e o inglês
// revisados pelo agente revisor-conteudo (2026-11-29), aguardam a autora na prévia. A = sem cartões da professora; B = com cartões; C = nunca estudou pelo site.
// O resto da janela (rótulos, avisos, botões) é da professora e passa por t() (chaves admin.overview.rem.*).

const REM_DRAFTS = {
  'pt-BR': {
    lang: { fr: 'francês', zh: 'mandarim', pt: 'português' }, // pela pasta do site (registro), nunca pela chave do idioma
    days: (n) => (n === 1 ? '1 dia' : `${n} dias`),
    A: { subject: '{nome}, passei para dar um oi 👋',
      body: 'Oi, {nome}!\n\nVi que faz {dias} que você não estuda {idioma} por aqui. Sem cobrança nenhuma, a vida acontece. Seu progresso está guardadinho, do jeitinho que você deixou.\n\nQue tal 5 minutinhos hoje? Uma revisão rápida já ajuda a não esquecer.' },
    B: { subject: '{nome}, sinto falta de você no {idioma}',
      body: 'Oi, {nome}!\n\nFaz {dias} que você não aparece por aqui, e eu queria saber como você está. Separei uns cartões com o que vimos nas nossas aulas, eles estão te esperando na Revisão.\n\nSe a rotina apertou, tudo bem: até uma revisão de 5 minutos já faz diferença. Me conta se precisar de ajuda com alguma coisa.' },
    C: { subject: '{nome}, seu {idioma} está te esperando',
      body: 'Oi, {nome}!\n\nVi que você ainda não começou a estudar {idioma} pelo site. Está tudo pronto, é só entrar.\n\nQue tal 5 minutinhos hoje? Dá para começar com uma lição rapidinha. Me conta se precisar de ajuda para começar.' },
    // Site sem trilha (hoje o /pt): o C não fala em lição (P-127; espelho do inglês aprovado em 2026-12-10, aguarda a autora). Hoje só quem
    // fala inglês faz o curso de português, então este quase nunca aparece; existe para o C nunca citar lição que o site não tem.
    bySite: { pt: {
      C: { subject: '{nome}, seu {idioma} está te esperando',
        body: 'Oi, {nome}!\n\nVi que você ainda não começou a estudar {idioma} pelo site. É lá que você revisa o que a gente vê na aula, uns minutinhos por dia.\n\nQue tal entrar hoje para dar uma olhada? Me conta se precisar de ajuda para começar.' },
    } },
  },
  en: {
    lang: { fr: 'French', zh: 'Mandarin Chinese', pt: 'Portuguese' },
    days: (n) => (n === 1 ? '1 day' : `${n} days`),
    A: { subject: '{nome}, just stopping by to say hi 👋',
      body: 'Hi, {nome}!\n\nI noticed it\'s been {dias} since you last studied {idioma} here. No pressure at all, life happens. Your progress is saved, right where you left it.\n\nHow about 5 minutes today? Even a quick review helps it stick.' },
    B: { subject: '{nome}, I miss seeing you study {idioma}',
      body: 'Hi, {nome}!\n\nIt\'s been {dias} since you last stopped by, and I wanted to see how you\'re doing. I put together some cards with what we covered in class, and they\'re waiting for you in Review.\n\nIf life got busy, that\'s okay: even a 5-minute review makes a difference. Let me know if you need help with anything.' },
    C: { subject: '{nome}, your {idioma} is waiting for you',
      body: 'Hi, {nome}!\n\nI noticed you haven\'t started studying {idioma} on the site yet. Everything\'s ready, just log in.\n\nHow about 5 minutes today? You can start with a quick lesson. Let me know if you need any help getting started.' },
    // Site sem trilha (hoje o /pt): o C não fala em lição. Texto aprovado pela autora em 2026-12-10 (P-086).
    bySite: { pt: {
      C: { subject: '{nome}, your {idioma} is waiting for you',
        body: 'Hi, {nome}!\n\nI noticed you haven\'t started studying {idioma} on the site yet. This is where you\'ll review what we cover in class, a few minutes a day.\n\nHow about logging in today to take a look? Let me know if you need any help getting started.' },
    } },
  },
};

function remEsc(v){ return escapeHTML(v == null ? '' : String(v)); }
// Chave do idioma (ex.: a do português) -> pasta do site (fr, zh, pt), pelo registro de idiomas.
function remSiteOf(language){
  try { return (typeof LanguageRegistry !== 'undefined' && LanguageRegistry.langIdMap(true)[language]) || ''; } catch (e) { return ''; }
}
function remUiLang(ctx){ return ctx && ctx.ui_lang === 'en' ? 'en' : 'pt-BR'; }
// Primeiro nome para o cumprimento (sem nome de verdade: só "Oi!").
function remFirstName(name){
  const s = String(name || '').replace(/^@/, '').trim();
  return s ? s.split(/\s+/)[0] : '';
}

// Rascunho preenchido. ctx = retorno de admin_reminder_context. Sem nome de verdade: "Oi!" e assunto sem o nome.
function remFill(s, vars){
  let out = String(s);
  if (!vars.nome) out = out.replace(/^\{nome\}, /, '').replace(/(Oi|Hi), \{nome\}!/g, '$1!');
  out = out.replace(/\{nome\}/g, vars.nome).replace(/\{idioma\}/g, vars.idioma).replace(/\{dias\}/g, vars.dias);
  return out.charAt(0).toUpperCase() + out.slice(1);
}
function remDraft(ctx){
  const L = REM_DRAFTS[remUiLang(ctx)];
  const v = ['A', 'B', 'C'].includes(ctx && ctx.variant) ? ctx.variant : 'A';
  const site = remSiteOf(ctx && ctx.language);
  const vars = { nome: remFirstName(ctx && ctx.display_name), idioma: L.lang[site] || '',
    dias: typeof (ctx && ctx.days) === 'number' ? L.days(ctx.days) : '' };
  const D = (L.bySite && L.bySite[site] && L.bySite[site][v]) || L[v];
  return { subject: remFill(D.subject, vars), body: remFill(D.body, vars) };
}

function remDate(iso, withTime){
  const d = iso ? new Date(iso) : null;
  if (!d || isNaN(d)) return '';
  return fmtDate(d, withTime ? { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' } : { day: '2-digit', month: '2-digit' });
}
function remDay(ymd){ return typeof aovDayLabel === 'function' ? aovDayLabel(ymd) : remEsc(ymd); }

// Por que não dá para enviar (texto para a professora). ctx.reason vem do servidor.
function remReasonText(ctx){
  const nome = (ctx && ctx.display_name) || t('admin.common.removedUser');
  switch (ctx && ctx.reason){
    case 'email_off': return t('admin.overview.rem.why.email_off', { name: nome });
    case 'weekly_limit': return t('admin.overview.rem.why.weekly_limit', { name: nome, date: remDate(ctx.last_manual_at), next: remDate(ctx.next_allowed_at, true) });
    case 'daily_cap': return t('admin.overview.rem.why.daily_cap');
    case 'no_email': return t('admin.overview.rem.why.no_email');
    case 'language_unavailable': return t('admin.overview.rem.why.language_unavailable');
    case 'no_cards': return t('admin.overview.rem.why.no_cards', { name: nome });
    case 'not_linked': return t('admin.overview.rem.why.not_linked');
    default: return t('admin.overview.rem.why.other');
  }
}

// Botão (ou aviso) ao lado do aluno nas listas "Nenhum" e "Parado". info = { lang, recent: { at, status } | null }
function remListButtonHTML(p, info){
  if (!info || !info.lang) return '';
  // Só 'sent' é "enviado". 'pending' (a função caiu antes de gravar o resultado) e 'unknown' (sem resposta do Resend) aparecem como
  // "sem confirmação" (P-053); os dois continuam contando no limite da semana no servidor (163). 'error' não aparece.
  const recent = info.recent && info.recent.status !== 'error' ? info.recent : null;
  const key = recent && recent.status === 'sent' ? 'admin.overview.rem.list.sent' : 'admin.overview.rem.list.unconfirmed';
  const sent = recent ? `<small class="aov-lembrete-enviado" data-aov-lembrete-enviado="${remEsc(recent.status)}">${remEsc(t(key, { date: remDate(recent.at) }))}</small>` : '';
  return `${sent}<button type="button" class="secondary outline aov-lembrete" data-aov-lembrete="${remEsc(p.user_id)}" data-aov-lembrete-lang="${remEsc(info.lang)}">${remEsc(t('admin.overview.rem.list.button'))}</button>`;
}

function remDialogShellHTML(inner){
  return `<dialog id="dlg-lembrete" class="p-dialogo p-dialogo--larga" aria-labelledby="dlg-lembrete-t"><article>${inner}</article></dialog>`;
}
function remHeaderHTML(title){
  return `<header><button type="button" rel="prev" aria-label="${remEsc(t('common.close'))}" data-fechar-dialogo></button><h3 id="dlg-lembrete-t">${remEsc(title)}</h3></header>`;
}
function remLoadingHTML(){
  return `${remHeaderHTML(t('admin.overview.rem.title.loading'))}<div class="p-carregando" role="status"><span class="p-spinner" aria-hidden="true"></span><span>${remEsc(t('analytics.loading'))}</span></div>`;
}
function remLoadErrorHTML(){
  return `${remHeaderHTML(t('admin.overview.rem.title.loading'))}<div class="p-alerta p-alerta--erro" role="alert"><span>${remEsc(t('admin.overview.rem.loadError'))}</span></div>
    <footer><button type="button" class="secondary" data-fechar-dialogo>${remEsc(t('common.close'))}</button></footer>`;
}

// Janela com o rascunho. ctx = admin_reminder_context; draft = { subject, body } (o que está nos campos).
function remFormHTML(ctx, draft){
  const nome = ctx.display_name || t('admin.common.removedUser');
  const en = remUiLang(ctx) === 'en';
  const langName = typeof aovLangLabel === 'function' ? aovLangLabel(ctx.language) : ctx.language;
  const daysTxt = typeof ctx.days === 'number' ? tp('admin.overview.rem.info.days', ctx.days === 0 ? 2 : ctx.days, { n: ctx.days }) : t('admin.overview.rem.info.never');
  const info = [langName, daysTxt, t(en ? 'admin.overview.rem.info.emailEn' : 'admin.overview.rem.info.emailPt'), t(`admin.overview.rem.info.variant${ctx.variant || 'A'}`)];
  const notes = [];
  if (en) notes.push(`<div class="p-alerta p-alerta--aviso" role="status" data-rem-aviso="ingles"><span>${remEsc(t('admin.overview.rem.warn.english', { name: nome }))}</span></div>`);
  if (ctx.auto_recent) notes.push(`<div class="p-alerta p-alerta--aviso" role="status" data-rem-aviso="automatico"><span>${remEsc(t('admin.overview.rem.warn.auto', { name: nome, date: remDate(ctx.last_auto_at) }))}</span></div>`);
  if (ctx.last_class_date) notes.push(`<p class="p-subtitulo p-nota" data-rem-aviso="aula">${remEsc(t('admin.overview.rem.info.lastClass', { date: remDay(ctx.last_class_date) }))}</p>`);
  const can = !!ctx.can_send;
  const why = can ? '' : `<p class="btn-motivo" data-rem-motivo="${remEsc(ctx.reason || '')}">${remEsc(remReasonText(ctx))}</p>`;
  return `${remHeaderHTML(t('admin.overview.rem.title', { name: nome }))}
    <form id="form-lembrete" data-student="${remEsc(ctx.student_id || '')}" data-lang="${remEsc(ctx.language || '')}" novalidate>
      <p class="p-subtitulo" data-rem-info style="margin:0 0 .5rem">${remEsc(info.join(' · '))}</p>
      ${notes.join('')}
      <label>${remEsc(t('admin.overview.rem.field.subject'))}<input type="text" id="lembrete-assunto" maxlength="120" value="${remEsc(draft.subject)}"${can ? '' : ' disabled'}></label>
      <label>${remEsc(t('admin.overview.rem.field.body'))}<textarea id="lembrete-texto" rows="10" maxlength="2000"${can ? '' : ' disabled'}>${remEsc(draft.body)}</textarea></label>
      <small class="p-subtitulo p-nota">${remEsc(t('admin.overview.rem.field.note'))}</small>
      <p class="profile-edit-error" id="lembrete-erro" role="alert"></p>
      <div class="p-acoes rem-acoes">
        <button type="button" class="secondary outline rem-restaurar" data-rem-restaurar${can ? '' : ' disabled'}>${remEsc(t('admin.overview.rem.restore'))}</button>
        <button type="button" class="secondary" data-fechar-dialogo>${remEsc(t('admin.overview.rem.cancel'))}</button>
        <button type="submit" data-rem-enviar${can ? '' : ' disabled'}>${remEsc(t('admin.overview.rem.send'))}</button>
      </div>
      ${why}
    </form>`;
}

// Depois de enviar. result = { status: 'sent' | 'unknown', at }
function remDoneHTML(ctx, result){
  const nome = ctx.display_name || t('admin.common.removedUser');
  const ok = result.status === 'sent';
  const box = ok
    ? `<div class="p-alerta p-alerta--ok" role="status" data-rem-resultado="sent"><span>${remEsc(t('admin.overview.rem.done.sent', { name: nome, date: remDate(result.at, true) }))}</span></div>`
    : `<div class="p-alerta p-alerta--aviso" role="status" data-rem-resultado="unknown"><span>${remEsc(t('admin.overview.rem.done.unknown'))}</span></div>`;
  return `${remHeaderHTML(t('admin.overview.rem.title', { name: nome }))}${box}
    <footer><button type="button" data-fechar-dialogo>${remEsc(t('common.close'))}</button></footer>`;
}

// Erro devolvido pela função -> texto para a professora.
function remSendErrorText(code){
  const known = ['weekly_limit', 'email_off', 'daily_cap', 'no_email', 'language_unavailable', 'no_cards', 'not_linked', 'invalid_subject', 'invalid_body', 'forbidden', 'resend_failed', 'email_not_configured'];
  return t(known.includes(code) ? `admin.overview.rem.err.${code}` : 'admin.overview.rem.err.generic');
}
