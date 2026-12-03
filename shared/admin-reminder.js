// ---------- "Escrever lembrete" (Visão Geral, Painel de Admin): dados e eventos ----------
// Plano: docs/central-de-controle-plano.md, seção 9.3. A janela pergunta ao banco se pode enviar (admin_reminder_context, migration 162),
// mostra o rascunho no idioma do site da aluna e envia pela Edge Function admin-send-reminder, que confere TUDO de novo no servidor
// (trava por aluna, 1 a cada 7 dias, e-mail ligado). O e-mail da aluna nunca chega à tela. Peças de HTML: shared/admin-reminder-ui.js.
// Depende de: shared/supabase-client.js (supabaseClient), shared/painel/painel-ui.js (PainelUI), shared/admin-overview.js.

const ADMIN_REMINDER = { ctx: null, sending: false, token: 0 };

function adminReminderDialog(){ return document.getElementById('dlg-lembrete'); }
function adminReminderSetInner(html){ const d = adminReminderDialog(); const a = d && d.querySelector('article'); if (a) a.innerHTML = html; }

async function adminReminderOpen(studentId, lang){
  const wrap = typeof adminOverviewWrap === 'function' ? adminOverviewWrap() : document.body;
  const old = adminReminderDialog(); if (old) old.remove();
  (wrap.querySelector('.painel') || wrap).insertAdjacentHTML('beforeend', remDialogShellHTML(remLoadingHTML()));
  const d = adminReminderDialog();
  const token = ++ADMIN_REMINDER.token;
  ADMIN_REMINDER.ctx = null; ADMIN_REMINDER.sending = false;
  d.addEventListener('close', () => { if (ADMIN_REMINDER.token === token) ADMIN_REMINDER.token++; d.remove(); });
  d.addEventListener('click', (e) => {
    if (e.target.closest('[data-rem-restaurar]') && ADMIN_REMINDER.ctx){
      const draft = remDraft(ADMIN_REMINDER.ctx);
      d.querySelector('#lembrete-assunto').value = draft.subject;
      d.querySelector('#lembrete-texto').value = draft.body;
    }
  });
  d.addEventListener('submit', (e) => { e.preventDefault(); adminReminderSend(); });
  d.showModal();

  let data = null;
  try {
    const r = await supabaseClient.rpc('admin_reminder_context', { p_student: studentId, p_language: lang });
    if (!r.error && r.data && typeof r.data === 'object') data = r.data;
  } catch (e) { data = null; }
  if (token !== ADMIN_REMINDER.token) return; // janela fechada ou outra aberta
  if (!data){ adminReminderSetInner(remLoadErrorHTML()); return; }
  const ctx = Object.assign({}, data, { student_id: studentId, language: data.language || lang });
  ADMIN_REMINDER.ctx = ctx;
  adminReminderSetInner(remFormHTML(ctx, remDraft(ctx)));
  const first = d.querySelector('#lembrete-texto:not([disabled])') || d.querySelector('[data-fechar-dialogo]');
  if (first) first.focus();
}

// Lê o código de erro devolvido pela função (2xx vem em data; 4xx/5xx vem no error.context, que é a resposta).
async function adminReminderInvoke(payload){
  try {
    const { data, error } = await supabaseClient.functions.invoke('admin-send-reminder', { body: payload });
    if (!error) return data || {};
    let j = null;
    try { if (error.context && typeof error.context.json === 'function') j = await error.context.json(); } catch (_) { j = null; }
    return j || { ok: false, error: 'generic' };
  } catch (e) { return { ok: false, error: 'generic' }; }
}

async function adminReminderSend(){
  const ctx = ADMIN_REMINDER.ctx, d = adminReminderDialog();
  if (!ctx || !d || ADMIN_REMINDER.sending || !ctx.can_send) return;
  const subjectEl = d.querySelector('#lembrete-assunto'), bodyEl = d.querySelector('#lembrete-texto'), errEl = d.querySelector('#lembrete-erro');
  const subject = subjectEl.value.replace(/\s+/g, ' ').trim(), body = bodyEl.value.trim();
  errEl.textContent = '';
  if (!subject){ errEl.textContent = t('admin.overview.rem.err.invalid_subject'); subjectEl.focus(); return; }
  if (!body){ errEl.textContent = t('admin.overview.rem.err.invalid_body'); bodyEl.focus(); return; }
  const nome = ctx.display_name || t('admin.common.removedUser');
  const ok = (window.PainelUI && PainelUI.confirmar)
    ? await PainelUI.confirmar({ titulo: t('admin.overview.rem.confirm.title', { name: nome }), descricao: t('admin.overview.rem.confirm.desc'), confirmar: t('admin.overview.rem.send'), cancelar: t('admin.overview.rem.cancel') })
    : confirm(t('admin.overview.rem.confirm.title', { name: nome }));
  if (!ok || adminReminderDialog() !== d) return;

  ADMIN_REMINDER.sending = true;
  const btn = d.querySelector('[data-rem-enviar]');
  if (btn){ btn.disabled = true; btn.setAttribute('aria-busy', 'true'); btn.textContent = t('admin.overview.rem.sending'); }
  const res = await adminReminderInvoke({ student_id: ctx.student_id, language: ctx.language, subject, body });
  ADMIN_REMINDER.sending = false;
  if (adminReminderDialog() !== d) return;

  if (res && (res.ok || res.status === 'unknown')){
    const status = res.ok ? 'sent' : 'unknown';
    const at = res.sent_at || new Date().toISOString();
    if (typeof ADMIN_OVERVIEW !== 'undefined'){ ADMIN_OVERVIEW.reminders[ctx.student_id] = { at, status }; if (typeof adminOverviewRenderBody === 'function') adminOverviewRenderBody(); }
    adminReminderSetInner(remDoneHTML(ctx, { status, at }));
    const close = d.querySelector('footer [data-fechar-dialogo]'); if (close) close.focus();
    return;
  }
  if (btn){ btn.disabled = false; btn.removeAttribute('aria-busy'); btn.textContent = t('admin.overview.rem.send'); }
  errEl.textContent = remSendErrorText(res && res.error);
}
