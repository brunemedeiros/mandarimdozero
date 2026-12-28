// ---------- Google Agenda -> site (migration 117, Edge Function google-calendar) ----------
// Bloco em Professora > Aulas > Calendário. Sincronização em UM sentido: o site lê o Google; nunca escreve lá.
// Conectar (consentimento do Google), escolher agendas e o modo de cada uma, ler agora, caixa "Eventos para revisar" e
// "esperando conta no site". Grátis, dentro do plano Professora.

// tab: 'open' (para revisar) | 'skipped' (pulados); sort: 'recent' | 'oldest'; shown: quantos itens aparecem (10 por vez).
const GCAL_STATE = { status: null, review: [], bank: null, former: null, formerBank: null, open: null, busy: false, tab: 'open', sort: 'recent', shown: 10 };
const GCAL_PAGE = 10;

async function gcalCall(action, extra){
  const { data: { session } } = await supabaseClient.auth.getSession();
  if (!session?.access_token) return { ok: false, error: 'not_authorized' };
  try {
    const r = await fetch(`${SUPABASE_URL}/functions/v1/google-calendar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify(Object.assign({ action }, extra || {})),
    });
    return await r.json().catch(() => ({ ok: false, error: 'http_' + r.status }));
  } catch (e) {
    return { ok: false, error: 'network' };
  }
}

// 156 (achado A5 da auditoria): a volta do consentimento traz ?gcal=ok|erro|cancelado ou ?gcal=confirmar&c=<código>.
// Lido e tirado do endereço logo ao carregar a página, para o código de confirmação não ficar exposto (histórico, print).
// A ligação só é ativada quando esta sessão logada confirma (ação 'confirm' da Edge Function; o servidor confere se é a
// mesma conta que começou).
function gcalParseReturn(href){
  const u = new URL(href);
  const st = u.searchParams.get('gcal');
  if (!/^(ok|erro|cancelado|confirmar)$/.test(st || '')) return null;
  const code = st === 'confirmar' ? (u.searchParams.get('c') || '') : '';
  u.searchParams.delete('gcal');
  if (st === 'confirmar') u.searchParams.delete('c');
  return { status: st, code, clean: u.toString() };
}
// Este arquivo é baixado depois da abertura (shared/painel-carregador.js): o carregador já tirou o código do endereço e
// guardou o endereço original em window.__OAUTH_HREF; sem ele (arquivo carregado direto), lê e limpa o endereço aqui.
const GCAL_RETURN = (function(){
  try {
    const guardado = (typeof window !== 'undefined' && window.__OAUTH_HREF) || '';
    const r = gcalParseReturn(guardado || location.href);
    if (r && !guardado) history.replaceState(history.state, '', r.clean);
    if (r && guardado) delete window.__OAUTH_HREF; // lido: não fica guardado na página
    return r;
  } catch (e) { return null; }
})();

async function gcalConfirmReturn(code){
  const res = await gcalCall('confirm', { code });
  if (res && res.ok) await gcalAfter(Promise.resolve({}), t('panel.gcal.connectedToast'));
  else { showToast(t('panel.gcal.confirmFailed')); console.error('Google Agenda: confirmação recusada:', (res && res.error) || '?'); }
}

async function gcalLoad(){
  const [{ data: status, error }, items] = await Promise.all([
    supabaseClient.rpc('google_calendar_status'),
    supabaseClient.rpc('google_calendar_review_items'),
  ]);
  if (error){ console.error('google_calendar_status falhou:', error.message); GCAL_STATE.status = null; return; }
  GCAL_STATE.status = status;
  let review = items && !items.error ? items.data : null;
  // Antes da 119: lista antiga (até 300, sem "pulados").
  if (!Array.isArray(review)){ const old = await supabaseClient.rpc('google_calendar_review_list'); review = (old && old.data) || []; }
  GCAL_STATE.review = review;
  if (GCAL_STATE.bank === null){
    const { data } = await supabaseClient.from('review_bank_students')
      .select('id,name,language_app_key,linked_student_id,classroom_id').eq('status', 'ativo').order('name');
    GCAL_STATE.bank = (data || []).filter(b => !b.linked_student_id && !b.classroom_id);
  }
  // 133: ex-alunos (sem vínculo ativo, com história com a professora), para ligar a aula só ao histórico.
  // 138: ex-alunos sem conta = alunos do Banco arquivados, sem conta e sem turma (a aula fica ligada ao Banco).
  if (!Array.isArray(GCAL_STATE.formerBank)){
    const { data } = await supabaseClient.from('review_bank_students')
      .select('id,name,language_app_key,linked_student_id,classroom_id').eq('status', 'arquivado').order('name');
    GCAL_STATE.formerBank = (data || []).filter(b => !b.linked_student_id && !b.classroom_id);
  }
  if (!Array.isArray(GCAL_STATE.former)){
    const { data } = await supabaseClient.rpc('notion_former_students');
    GCAL_STATE.former = (data && Array.isArray(data.data)) ? data.data : [];
  }
}

function gcalAgo(iso){
  if (!iso) return t('panel.gcal.never');
  const min = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (min < 1) return t('panel.gcal.justNow');
  if (min < 60) return t('panel.gcal.minAgo', { n: min });
  return fmtDate(new Date(iso), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

function gcalWhen(ev){
  if (!ev.start_at) return '';
  const d = new Date(ev.start_at);
  return fmtDate(d, { weekday: 'short', day: 'numeric', month: 'short' }) + ' · ' + fmtDate(d, { hour: '2-digit', minute: '2-digit' });
}

// Opções do seletor "de quem é esta aula": alunos com vínculo, turmas, alunos do Banco ainda sem conta e ex-alunos
// (só para o histórico: a aula entra no histórico dela, sem aviso no Mural).
function gcalTargetOptionsHTML(){
  const students = (ADMIN_CLASS_LOGS_STATE._studentsCache || []);
  const rooms = (ADMIN_CLASS_LOGS_STATE._classroomsCache || []);
  const bank = GCAL_STATE.bank || [];
  const former = GCAL_STATE.former || [];
  const formerBank = GCAL_STATE.formerBank || [];
  const lang = k => STUDENT_LANGUAGE_LABELS[k] || k;
  return `<option value="">${t('panel.gcal.pick')}</option>
    ${students.length ? `<optgroup label="${escapeHTML(t('admin.common.students'))}">${students.map(s =>
      `<option value="student|${escapeHTML(s.student_id)}|${escapeHTML(s.language_app_key)}">${escapeHTML(s.display_name || s.username || '?')} · ${escapeHTML(lang(s.language_app_key))}</option>`).join('')}</optgroup>` : ''}
    ${rooms.length ? `<optgroup label="${escapeHTML(t('panel.classLog.classrooms'))}">${rooms.map(c =>
      `<option value="classroom|${c.id}|${escapeHTML(c.language_app_key)}">👥 ${escapeHTML(c.name)}</option>`).join('')}</optgroup>` : ''}
    ${bank.length ? `<optgroup label="${escapeHTML(t('panel.gcal.noAccountGroup'))}">${bank.map(b =>
      `<option value="bank_student|${escapeHTML(b.id)}|${escapeHTML(b.language_app_key)}">${escapeHTML(b.name)} · ${escapeHTML(lang(b.language_app_key))}</option>`).join('')}</optgroup>` : ''}
    ${former.length ? `<optgroup label="${escapeHTML(t('panel.notion.formerGroup'))}">${former.map(f =>
      `<option value="former|${escapeHTML(f.student_id)}|${escapeHTML(f.language_app_key)}">${escapeHTML(f.name)} · ${escapeHTML(lang(f.language_app_key))}</option>`).join('')}</optgroup>` : ''}
    ${formerBank.length ? `<optgroup label="${escapeHTML(t('panel.gcal.formerBankGroup'))}">${formerBank.map(b =>
      `<option value="former_bank|${escapeHTML(b.id)}|${escapeHTML(b.language_app_key)}">${escapeHTML(b.name)} · ${escapeHTML(lang(b.language_app_key))}</option>`).join('')}</optgroup>` : ''}`;
}

// P-123 (2026-12-12, opção B da autora): evento de uma agenda que saiu da lista (174) mostra "agenda que saiu da lista" no lugar do nome.
function gcalReviewItemHTML(ev){
  const cancelled = ev.match_state === 'cancelled';
  const who = (ev.attendees || []).map(a => a.name || a.email).filter(Boolean).join(', ');
  return `<li class="gcal-review-item" data-gcal-event="${ev.id}"><div class="p-item gcal-item">
    <div class="p-item-conteudo">
      <span class="p-item-titulo">${escapeHTML(ev.title || t('panel.gcal.noTitle'))}</span>
      <span class="p-item-descricao">${escapeHTML(gcalWhen(ev))} · ${ev.calendar_summary ? escapeHTML(ev.calendar_summary) : `<em class="gcal-cal-gone">${t('panel.gcal.calendarGone')}</em>`}${who ? ' · ' + escapeHTML(who) : ''}</span>
      ${cancelled ? `<span class="p-item-descricao">${t('panel.gcal.cancelledHint')}</span>` : ''}
    </div>
    ${cancelled
      ? `<div class="p-item-acoes">
           <button type="button" class="p-pequeno" data-gcal-do="keep">${t('panel.gcal.keep')}</button>
           <button type="button" class="outline secondary p-pequeno" data-gcal-do="unlink">${t('panel.gcal.unlink')}</button>
           <button type="button" class="outline secondary p-pequeno gcal-apagar" data-gcal-do="delete-lesson">${t('panel.gcal.deleteLesson')}</button>
         </div>`
      : `<div class="gcal-ligar">
           <select data-gcal-target aria-label="${escapeHTML(t('panel.gcal.pick'))}">${gcalTargetOptionsHTML()}</select>
           <button type="button" class="p-pequeno" data-gcal-do="assign">${t('panel.gcal.assign')}</button>
         </div>
         ${((GCAL_STATE.former || []).length || (GCAL_STATE.formerBank || []).length) ? `<small class="p-ajuda gcal-former-hint">${t('panel.gcal.formerHint')}</small>` : ''}
         <div class="gcal-review-actions">
           <button type="button" class="outline secondary p-pequeno" data-gcal-do="ignore">${t('panel.gcal.ignore')}</button>
           <button type="button" class="outline secondary p-pequeno" data-gcal-do="outside" title="${escapeHTML(t('panel.gcal.outsideTitle'))}">${t('panel.gcal.outside')}</button>
           <button type="button" class="outline secondary p-pequeno gcal-skip" data-gcal-do="${ev.skipped_at ? 'unskip' : 'skip'}">${t(ev.skipped_at ? 'panel.gcal.unskip' : 'panel.gcal.skip')}</button>
         </div>
         <label class="gcal-remember"><input type="checkbox" data-gcal-remember checked> ${t('panel.gcal.remember')}</label>`}
    ${cancelled ? `<div class="gcal-review-actions"><button type="button" class="outline secondary p-pequeno gcal-skip" data-gcal-do="${ev.skipped_at ? 'unskip' : 'skip'}">${t(ev.skipped_at ? 'panel.gcal.unskip' : 'panel.gcal.skip')}</button></div>` : ''}
  </div></li>`;
}

function gcalMenuHTML(){
  return `<details class="p-menu" data-alinhar="fim">
    <summary role="button" class="outline secondary p-pequeno" aria-label="${escapeHTML(t('panel.gcal.more'))}">⋯</summary>
    <div class="p-menu-lista" role="menu">
      <button type="button" class="p-menu-item" role="menuitem" data-gcal-refresh>${t('panel.gcal.refreshList')}</button>
      <button type="button" class="p-menu-item" role="menuitem" data-gcal-connect>${t('panel.gcal.reconnect')}</button>
      <div class="p-menu-sep" role="separator"></div>
      <button type="button" class="p-menu-item p-menu-item--perigo" role="menuitem" data-gcal-disconnect>${t('panel.gcal.disconnect')}</button>
    </div>
  </details>`;
}

function gcalBoxHTML(){
  const st = GCAL_STATE.status;
  if (!st) return `<p class="p-alerta">${t('panel.gcal.loadError')}</p>`;
  const intro = `<p class="p-descricao gcal-oneway">${t('panel.gcal.oneWay')}</p>`;
  if (!st.connected){
    return `${intro}<p class="p-descricao">${t('panel.gcal.howItWorks')}</p>
      <div class="gcal-actions"><button type="button" data-gcal-connect>${t('panel.gcal.connect')}</button></div>`;
  }
  const c = st.counts || {};
  const sources = st.sources || [];
  const anyOn = sources.some(s => s.enabled);
  const err = st.last_error === 'reconnect' ? t('panel.gcal.errReconnect') : (st.last_error ? t('panel.gcal.errGeneric') : '');
  const ind = (n, key) => `<div class="p-indicador"><span class="p-indicador-valor">${Number(n) || 0}</span><span class="p-indicador-rotulo">${t(key)}</span></div>`;
  return `${intro}
    <div class="notion-topo">
      <div class="notion-fonte">
        <strong class="gcal-account">${t('panel.gcal.connectedAs', { email: escapeHTML(st.google_email || '?') })}</strong>
        <span class="p-ajuda">${t('panel.gcal.lastRead', { when: escapeHTML(gcalAgo(st.last_sync_at)) })}</span>
      </div>
      <div class="gcal-actions">
        <button type="button" class="outline secondary p-pequeno" data-gcal-sync ${anyOn ? '' : 'disabled'}>${t('panel.gcal.syncNow')}</button>
        ${st.last_error === 'reconnect' ? `<button type="button" class="p-pequeno" data-gcal-connect>${t('panel.gcal.reconnect')}</button>` : ''}
        ${gcalMenuHTML()}
      </div>
    </div>
    ${err ? `<p class="p-alerta gcal-error" role="alert">${err}</p>` : ''}
    <div class="p-resumo notion-resumo">
      ${ind(c.linked, 'panel.gcal.ind.linked')}${ind(c.review, 'panel.gcal.ind.review')}${ind(c.no_account, 'panel.gcal.ind.waiting')}
    </div>
    <fieldset class="p-grupo gcal-agendas">
      <legend>${t('panel.gcal.calendars')}</legend>
      <p class="p-descricao">${t('panel.gcal.calendarsHint')}</p>
      <ul class="p-itens gcal-sources">${sources.map(s => `<li data-gcal-source="${escapeHTML(s.calendar_id)}"><div class="p-item">
        <label class="gcal-source-name p-item-conteudo"><span class="p-item-titulo"><input type="checkbox" data-gcal-enabled ${s.enabled ? 'checked' : ''}> ${escapeHTML(s.summary || s.calendar_id)}${s.is_primary ? ` <span class="p-selo">${t('panel.gcal.primary')}</span>` : ''}</span></label>
        <select data-gcal-mode ${s.enabled ? '' : 'disabled'} aria-label="${escapeHTML(s.summary || s.calendar_id)}">
          <option value="all" ${s.mode === 'all' ? 'selected' : ''}>${t('panel.gcal.modeAll')}</option>
          <option value="matched" ${s.mode === 'matched' ? 'selected' : ''}>${t('panel.gcal.modeMatched')}</option>
        </select></div></li>`).join('') || `<li><p class="p-descricao">${t('panel.gcal.noCalendars')}</p></li>`}</ul>
    </fieldset>
    ${(st.waiting || []).length ? `<details class="gcal-waiting"><summary>${t('panel.gcal.waitingTitle')} <span class="p-selo">${st.waiting.length}</span></summary>
      <p class="p-descricao">${t('panel.gcal.waitingHint')}</p>
      <ul class="gcal-waiting-lista">${st.waiting.map(w => `<li>${escapeHTML(w.name)} <span class="p-ajuda">· ${w.n}</span></li>`).join('')}</ul></details>` : ''}
    ${GCAL_STATE.review.length ? gcalReviewHTML() : ''}`;
}

// Caixa "Eventos para revisar": abas Para revisar / Pulados, ordem e 10 por vez.
function gcalReviewHTML(){
  const all = GCAL_STATE.review;
  const isOutside = e => e.match_state === 'ignored';
  const open = all.filter(e => !isOutside(e) && !e.skipped_at);
  const skipped = all.filter(e => !isOutside(e) && e.skipped_at);
  const outside = gcalOutsideGroups(all.filter(isOutside));
  // Abas com 0 ficam escondidas, como no Notion (decisão da autora, 2026-12-04); a escolhida vazia cai na primeira com itens.
  const lists = { open, skipped, outside };
  let tab = ['skipped', 'outside'].includes(GCAL_STATE.tab) ? GCAL_STATE.tab : 'open';
  if (!lists[tab].length) tab = ['open', 'skipped', 'outside'].find(k => lists[k].length) || 'open';
  const time = e => (e.start_at ? new Date(e.start_at).getTime() : 0);
  const list = (tab === 'skipped' ? skipped : tab === 'outside' ? outside : open).slice()
    .sort((a, b) => GCAL_STATE.sort === 'oldest' ? time(a) - time(b) : time(b) - time(a));
  const shown = list.slice(0, GCAL_STATE.shown);
  const rest = list.length - shown.length;
  const itemHTML = tab === 'outside' ? gcalOutsideItemHTML : gcalReviewItemHTML;
  const hint = tab === 'skipped' ? 'panel.gcal.skippedHint' : tab === 'outside' ? 'panel.gcal.outsideHint' : '';
  const empty = tab === 'skipped' ? 'panel.gcal.emptySkipped' : tab === 'outside' ? 'panel.gcal.emptyOutside' : 'panel.gcal.emptyOpen';
  const tabBtn = (key, label) => !lists[key].length ? '' : `<button type="button" class="gcal-tab${tab === key ? ' is-active' : ''}" data-gcal-tab="${key}" aria-pressed="${tab === key}">${label}</button>`;
  return `<section class="notion-revisao gcal-revisao">
    <div class="notion-revisao-topo">
      <strong class="aulas-titulo">${t('panel.gcal.reviewTitle', { n: open.length })}</strong>
      <select data-gcal-sort aria-label="${escapeHTML(t('panel.gcal.sortLabel'))}">
        <option value="recent" ${GCAL_STATE.sort !== 'oldest' ? 'selected' : ''}>${t('panel.gcal.sortRecent')}</option>
        <option value="oldest" ${GCAL_STATE.sort === 'oldest' ? 'selected' : ''}>${t('panel.gcal.sortOldest')}</option>
      </select>
    </div>
    <p class="p-descricao">${t('panel.gcal.reviewHint')}</p>
    <div class="p-seg gcal-tabs" role="group" aria-label="${escapeHTML(t('panel.gcal.reviewTitle', { n: open.length }))}">${tabBtn('open', t('panel.gcal.tabOpen', { n: open.length }))}${tabBtn('skipped', t('panel.gcal.tabSkipped', { n: skipped.length }))}${tabBtn('outside', t('panel.gcal.tabOutside', { n: outside.length }))}</div>
    ${hint ? `<p class="p-descricao">${t(hint)}</p>` : ''}
    ${shown.length ? `<ul class="p-itens gcal-review">${shown.map(itemHTML).join('')}</ul>`
      : `<p class="p-descricao">${t(empty)}</p>`}
    ${rest > 0 ? `<button type="button" class="outline secondary p-pequeno gcal-more" data-gcal-more>${t('panel.gcal.showMore', { n: Math.min(rest, GCAL_PAGE), rest })}</button>` : ''}
  </section>`;
}

// Aba Fora do site: uma linha por pessoa (e-mail do convidado, senão o título), com o evento mais recente na frente.
function gcalOutsideGroups(events){
  const groups = new Map();
  for (const e of events){
    const mail = ((e.attendees || [])[0] || {}).email;
    const key = mail ? 'm:' + mail : 't:' + String(e.title || '').split(' - ')[0].trim().toLowerCase();
    const g = groups.get(key);
    if (!g) groups.set(key, Object.assign({}, e, { n: 1, first_at: e.start_at }));
    else {
      g.n += 1;
      if (e.start_at && (!g.start_at || e.start_at > g.start_at)) Object.assign(g, e, { n: g.n, first_at: g.first_at });
      if (e.start_at && (!g.first_at || e.start_at < g.first_at)) g.first_at = e.start_at;
    }
  }
  return [...groups.values()];
}

function gcalOutsideItemHTML(g){
  const who = (g.attendees || []).map(a => a.name || a.email).filter(Boolean).join(', ');
  const day = iso => iso ? fmtDate(new Date(iso), { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  return `<li class="gcal-review-item" data-gcal-event="${g.id}"><div class="p-item">
    <div class="p-item-conteudo">
      <span class="p-item-titulo">${escapeHTML(g.title || t('panel.gcal.noTitle'))}</span>
      <span class="p-item-descricao">${t(g.n === 1 ? 'panel.gcal.outsideCountOne' : 'panel.gcal.outsideCount', { n: g.n })} · ${g.n > 1 ? t('panel.gcal.dateRange', { from: escapeHTML(day(g.first_at)), to: escapeHTML(day(g.start_at)) }) : escapeHTML(day(g.start_at))}${who ? ' · ' + escapeHTML(who) : ''}</span>
    </div>
    <div class="p-item-acoes"><button type="button" class="outline secondary p-pequeno" data-gcal-do="restore">${t('panel.gcal.restore')}</button></div>
  </div></li>`;
}

// Troca de aba/ordem/"mostrar mais": só redesenha (sem buscar de novo).
function gcalRepaint(){
  const host = document.getElementById('admin-gcal-box');
  const body = host && host.querySelector('[data-gcal-body]');
  if (body) body.innerHTML = gcalBoxHTML();
}

// quiet: atualização depois de um botão. Não troca a caixa por "carregando" (isso encolhia a página e jogava a tela para
// baixo); troca o conteúdo de uma vez quando os dados chegam.
async function renderGoogleCalendarBox(opts){
  const host = document.getElementById('admin-gcal-box');
  if (!host) return;
  const body = host.querySelector('[data-gcal-body]');
  if (!(opts && opts.quiet)) body.innerHTML = typeof loadingHTML === 'function' ? loadingHTML(t('loading.googleCalendar')) : '…';
  await gcalLoad();
  body.innerHTML = gcalBoxHTML();
  const n = GCAL_STATE.review.filter(e => e.match_state !== 'ignored' && !e.skipped_at).length;
  const badge = host.querySelector('[data-gcal-badge]');
  if (badge){ badge.textContent = n ? t('panel.gcal.toReview', { n }) : ''; badge.dataset.n = String(n); badge.hidden = !n; }
  const on = host.querySelector('[data-gcal-on]');
  if (on) on.hidden = !(GCAL_STATE.status && GCAL_STATE.status.connected);
  if (typeof updateClassLogCheckTab === 'function') updateClassLogCheckTab();
  // Primeira vez: aberto se há algo para revisar ou se ainda não conectou; depois, mantém o que a professora escolheu.
  host.open = GCAL_STATE.open === null ? (!!n || !(GCAL_STATE.status && GCAL_STATE.status.connected)) : GCAL_STATE.open;
  // Janela de novidades (só professora, uma vez): "Apagar a aula" para evento cancelado (182). Só quando há um cancelado na lista.
  if (GCAL_STATE.review.some(e => e.match_state === 'cancelled' && !e.skipped_at) && window.Novidades && window.Novidades.mostrar)
    window.Novidades.mostrar('apagar-aula-cancelada-2026-12');
}

// O .painel fica num <div> por fora (como no Notion): o PainelUI.confirmar() prende a janela no 1º .painel visível.
function googleCalendarBoxShellHTML(){
  return `<div class="painel aulas-painel gcal-painel"><details class="aulas-box gcal-box" id="admin-gcal-box">
    <summary><span class="aulas-titulo">📅 ${t('panel.gcal.title')}</span>
      <span class="p-selo p-selo--ok" data-gcal-on hidden>${t('panel.gcal.on')}</span>
      <span class="p-selo p-selo--aviso" data-gcal-badge hidden></span></summary>
    <div class="aulas-corpo gcal-body" data-gcal-body></div>
  </details></div>`;
}

// Depois de um botão: a tela fica onde estava (decisão da autora, 2026-10-23: nada de pular ao salvar).
// doneEl: item da caixa "Eventos para revisar" já resolvido, que sai na hora sem esperar a lista nova.
async function gcalAfter(promise, okMsg, doneEl){
  GCAL_STATE.busy = true;
  const y = window.scrollY;
  const res = await promise;
  GCAL_STATE.busy = false;
  const failed = !!(res && res.error);
  if (failed){ showToast(t('panel.gcal.errGeneric')); console.error('Google Agenda:', res.error.message || res.error); }
  else if (okMsg) showToast(okMsg);
  if (doneEl && !failed) doneEl.remove();
  await renderGoogleCalendarBox({ quiet: true });
  if (ADMIN_CLASS_LOGS_STATE.view === 'calendar' && typeof renderTeacherClassCalendar === 'function') await renderTeacherClassCalendar();
  window.scrollTo({ top: y, behavior: 'instant' });
}

// 182 (pedido da autora, 2026-12-10): evento cancelado no Google (feriado, remarcação) pode tirar a aula do site.
// Aula vazia: apaga direto. Com algo registrado ou ligada a uma linha do Notion: pergunta antes (a linha do Notion fica descartada).
async function gcalDeleteLesson(id, li, confirmed){
  const res = await supabaseClient.rpc('google_calendar_delete_lesson', { p_event_id: id, p_confirm: !!confirmed });
  const d = res && res.data;
  if (d && d.error === 'other_copy_active'){ showToast(t('panel.gcal.otherCopyActive')); return; }   // P-161 (184)
  if (res.error || !d || d.error){
    showToast(t('panel.gcal.errGeneric')); if (res && res.error) console.error('Google Agenda:', res.error.message || res.error); return;
  }
  if (d.needs_confirm){
    // P-162 (184): comentário de aluna no aviso do Mural também apaga; a pergunta diz quantos.
    // P-184: só comentário no Mural (nada registrado na aula) tem pergunta própria; servidor antigo sem has_content = texto de sempre.
    const nCom = Number(d.comments) || 0;
    const texto = (d.has_content === false && nCom > 0)
      ? t(nCom === 1 ? 'panel.gcal.deleteLessonOnlyCommentsOne' : 'panel.gcal.deleteLessonOnlyComments', { n: nCom })
      : t('panel.gcal.deleteLessonText') + (nCom > 0 ? ' ' + t(nCom === 1 ? 'panel.gcal.deleteLessonCommentsOne' : 'panel.gcal.deleteLessonComments', { n: nCom }) : '');
    const ok = (window.PainelUI && PainelUI.confirmar)
      ? await PainelUI.confirmar({ titulo: t('panel.gcal.deleteLessonTitle'), descricao: texto,
          confirmar: t('panel.gcal.deleteLesson'), cancelar: t('students.dialog.cancel'), perigo: true })
      : confirm(texto);
    if (ok) await gcalDeleteLesson(id, li, true);
    return;
  }
  await gcalAfter(Promise.resolve({ data: d }), d.deleted ? t('panel.gcal.lessonDeleted') : t('panel.gcal.saved'), li);
}

function wireGoogleCalendarBox(root){
  const host = root && root.querySelector('#admin-gcal-box');
  if (!host || host.dataset.wired) return;
  host.dataset.wired = '1';
  host.addEventListener('toggle', () => { GCAL_STATE.open = host.open; });
  host.addEventListener('change', async (e) => {
    if (e.target.closest('[data-gcal-sort]')){ GCAL_STATE.sort = e.target.value; GCAL_STATE.shown = GCAL_PAGE; gcalRepaint(); return; }
    const li = e.target.closest('[data-gcal-source]');
    if (!li || GCAL_STATE.busy) return;
    const enabled = li.querySelector('[data-gcal-enabled]').checked;
    const mode = li.querySelector('[data-gcal-mode]').value;
    await gcalAfter(supabaseClient.rpc('google_calendar_set_source', { p_calendar_id: li.dataset.gcalSource, p_enabled: enabled, p_mode: mode }));
    if (enabled){ showToast(t('panel.gcal.reading')); await gcalAfter(gcalCall('sync'), t('panel.gcal.synced')); }
  });
  host.addEventListener('click', async (e) => {
    if (GCAL_STATE.busy) return;
    const menu = e.target.closest('.p-menu-item') && e.target.closest('details.p-menu');
    if (menu) menu.open = false;
    const tabBtn = e.target.closest('[data-gcal-tab]');
    if (tabBtn){ GCAL_STATE.tab = tabBtn.dataset.gcalTab; GCAL_STATE.shown = GCAL_PAGE; gcalRepaint(); return; }
    if (e.target.closest('[data-gcal-more]')){ GCAL_STATE.shown += GCAL_PAGE; gcalRepaint(); return; }
    if (e.target.closest('[data-gcal-connect]')){
      const ret = location.href.replace(/([?&])gcal=[^&#]*&?/, '$1').replace(/[?&]$/, '');
      const res = await gcalCall('start', { return_url: ret });
      if (res && res.url) location.href = res.url; else showToast(t('panel.gcal.errGeneric'));
    } else if (e.target.closest('[data-gcal-sync]')){
      showToast(t('panel.gcal.reading'));
      await gcalAfter(gcalCall('sync'), t('panel.gcal.synced'));
    } else if (e.target.closest('[data-gcal-refresh]')){
      await gcalAfter(gcalCall('calendars'));
    } else if (e.target.closest('[data-gcal-disconnect]')){
      e.preventDefault();
      if (!confirm(t('panel.gcal.disconnectConfirm'))) return;
      await gcalAfter(supabaseClient.rpc('google_calendar_disconnect'), t('panel.gcal.disconnected'));
    } else {
      const btn = e.target.closest('[data-gcal-do]');
      const li = btn && btn.closest('[data-gcal-event]');
      if (!li) return;
      const id = Number(li.dataset.gcalEvent);
      const act = btn.dataset.gcalDo;
      const remember = !!(li.querySelector('[data-gcal-remember]') || {}).checked;
      if (act === 'delete-lesson'){
        await gcalDeleteLesson(id, li);
        return;
      }
      if (act === 'assign'){
        const v = (li.querySelector('[data-gcal-target]') || {}).value || '';
        if (!v){ showToast(t('panel.gcal.pickFirst')); return; }
        const [kind, target, lang] = v.split('|');
        await gcalAfter(supabaseClient.rpc('google_calendar_resolve', { p_event_id: id, p_action: kind, p_target: target, p_language: lang || null, p_remember: remember }), t('panel.gcal.saved'), li);
      } else {
        const msg = act === 'skip' ? t('panel.gcal.skipped') : act === 'unskip' ? t('panel.gcal.unskipped') : act === 'restore' ? t('panel.gcal.restored') : t('panel.gcal.saved');
        await gcalAfter(supabaseClient.rpc('google_calendar_resolve', { p_event_id: id, p_action: act, p_remember: (act === 'ignore' || act === 'outside') ? remember : false }), msg, li);
      }
    }
  });
  // Volta do consentimento do Google (?gcal=ok|erro|cancelado|confirmar).
  // (lida ao carregar: GCAL_RETURN; 'confirmar' = pedir à Edge Function para ativar a ligação pendente).
  if (GCAL_RETURN && !GCAL_RETURN.handled){
    GCAL_RETURN.handled = true;
    const st = GCAL_RETURN.status;
    if (st === 'confirmar') gcalConfirmReturn(GCAL_RETURN.code);
    else showToast(st === 'ok' ? t('panel.gcal.connectedToast') : st === 'erro' ? t('panel.gcal.errGeneric') : t('panel.gcal.cancelledToast'));
    GCAL_STATE.open = true; host.open = true;
  }
}
