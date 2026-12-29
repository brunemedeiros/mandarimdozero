// ---------- Conectar Notion -> site (migration 128, Edge Function notion-sync) ----------
// Caixa em Professora > Mural > Aulas e materiais (acima de Registrar | Calendário). Sincronização em UM sentido: o site lê o
// banco de aulas do Notion da professora; nunca escreve lá. Conectar, escolher o banco e as colunas, ler agora, e a caixa com
// "Para aprovar" (aulas de antes da ligação: entram sem aviso no Mural nem sino), "Para revisar" (nome não reconhecido) e
// "Esperando conta". Visual e classes da caixa do Google Agenda (shared/google-calendar.js). Grátis, plano Professora.

const NOTION_FIELDS = ['date', 'student', 'topic', 'homework', 'attendance', 'skills', 'language'];
const NOTION_REQUIRED = ['date', 'student'];
const NOTION_PAGE = 10;
// setup: null | { step: 'databases', list } | { step: 'columns', database_id, title, properties, suggested, field_types }
const NOTION_STATE = { status: null, items: [], bank: null, former: null, open: null, busy: false, tab: 'approval', shown: NOTION_PAGE, setup: null };

async function notionCall(action, extra){
  const { data: { session } } = await supabaseClient.auth.getSession();
  if (!session?.access_token) return { ok: false, error: 'not_authorized' };
  try {
    const r = await fetch(`${SUPABASE_URL}/functions/v1/notion-sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify(Object.assign({ action }, extra || {})),
    });
    return await r.json().catch(() => ({ ok: false, error: 'http_' + r.status }));
  } catch (e) {
    return { ok: false, error: 'network' };
  }
}

// 156 (achado A5 da auditoria): a volta do consentimento traz ?notion=ok|erro|cancelado ou ?notion=confirmar&c=<código>.
// Lido e tirado do endereço logo ao carregar a página, para o código de confirmação não ficar exposto (histórico, print).
// A ligação só é ativada quando esta sessão logada confirma (ação 'confirm' da Edge Function; o servidor confere se é a
// mesma conta que começou).
function notionParseReturn(href){
  const u = new URL(href);
  const st = u.searchParams.get('notion');
  if (!/^(ok|erro|cancelado|confirmar)$/.test(st || '')) return null;
  const code = st === 'confirmar' ? (u.searchParams.get('c') || '') : '';
  u.searchParams.delete('notion');
  if (st === 'confirmar') u.searchParams.delete('c');
  return { status: st, code, clean: u.toString() };
}
// Este arquivo é baixado depois da abertura (shared/painel-carregador.js): o carregador já tirou o código do endereço e
// guardou o endereço original em window.__OAUTH_HREF; sem ele (arquivo carregado direto), lê e limpa o endereço aqui.
const NOTION_RETURN = (function(){
  try {
    const guardado = (typeof window !== 'undefined' && window.__OAUTH_HREF) || '';
    const r = notionParseReturn(guardado || location.href);
    if (r && !guardado) history.replaceState(history.state, '', r.clean);
    if (r && guardado) delete window.__OAUTH_HREF; // lido: não fica guardado na página
    return r;
  } catch (e) { return null; }
})();

async function notionConfirmReturn(code){
  const res = await notionCall('confirm', { code });
  if (res && res.ok) await notionAfter(Promise.resolve({}), t('panel.notion.connectedToast'));
  else { showToast(t('panel.notion.confirmFailed')); console.error('Notion: confirmação recusada:', (res && res.error) || '?'); }
}

async function notionLoad(){
  const [{ data: status, error }, { data: items }] = await Promise.all([
    supabaseClient.rpc('notion_status'),
    supabaseClient.rpc('notion_review_items'),
  ]);
  if (error || !status || status.error){ NOTION_STATE.status = null; return; }
  NOTION_STATE.status = status;
  NOTION_STATE.items = (items && Array.isArray(items.data)) ? items.data : [];
  if (NOTION_STATE.bank === null){
    const { data } = await supabaseClient.from('review_bank_students')
      .select('id,name,language_app_key,linked_student_id,classroom_id').eq('status', 'ativo').order('name');
    NOTION_STATE.bank = (data || []).filter(b => !b.linked_student_id && !b.classroom_id);
  }
  // 187: nomes já ligados (para quem vai cada nome do Notion).
  const { data: names } = await supabaseClient.rpc('notion_name_links_list');
  NOTION_STATE.names = (names && Array.isArray(names.data)) ? names.data : [];
  // 132: ex-alunos (vínculo encerrado), para ligar um nome ou uma linha "só para o histórico".
  if (NOTION_STATE.former === null){
    const { data } = await supabaseClient.rpc('notion_former_students');
    NOTION_STATE.former = (data && Array.isArray(data.data)) ? data.data : [];
  }
}

function notionDay(iso, long){
  return iso ? fmtDate(new Date(`${String(iso).slice(0, 10)}T00:00:00`), long ? { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' } : { weekday: 'short', day: 'numeric', month: 'short' }) : '';
}

// 187: "Milo Santos (Mi)" e "Milo · Português" se parecem? Basta uma palavra igual, começo igual de 4 letras ou apelido
// (uma palavra que começa com a outra, 3 letras ou mais). Só serve para avisar; nunca decide sozinho.
function notionNamesAlike(a, others){
  const words = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length >= 2);
  const wa = words(a), wb = (others || []).flatMap(words);
  return wa.some(x => wb.some(y => x === y || (x.length >= 4 && x.slice(0, 4) === y.slice(0, 4))
    || (Math.min(x.length, y.length) >= 3 && (x.startsWith(y) || y.startsWith(x)))));
}
// Turma fica de fora do aviso: nome de turma quase nunca se parece com o do aluno.
function notionLinkQuestion(name, who, others, target){
  const base = t('panel.notion.linkConfirmText', { name, who });
  return String(target || '').startsWith('classroom|') || notionNamesAlike(name, others) ? base : `${base} ${t('panel.notion.linkConfirmDiff')}`;
}
// extra: quantas aulas já gravadas mudam junto (189).
function notionConfirmLink(name, sel, extra){
  const o = sel && sel.options[sel.selectedIndex];
  const who = o ? o.textContent.trim() : '?';
  return PainelUI.confirmar({ titulo: t('panel.notion.linkConfirmTitle'), descricao: `${notionLinkQuestion(name, who, [who.split(' · ')[0], o && o.dataset.aka], sel && sel.value)}${extra ? ` ${extra}` : ''}`,
    confirmar: t('panel.notion.link'), cancelar: t('panel.notion.cancel') });
}

// Lista "Nomes ligados": nome no Notion, para quem vai e quantas aulas; Trocar (leva as aulas) e Desfazer.
function notionNamesHTML(){
  const list = NOTION_STATE.names || [];
  if (!list.length) return '';
  const row = k => {
    const who = k.action === 'ignore' ? t('panel.notion.nameIgnored')
      : `${k.target || '?'}${k.language_app_key ? ' · ' + (STUDENT_LANGUAGE_LABELS[k.language_app_key] || k.language_app_key) : ''}`;
    const diff = k.action !== 'ignore' && k.action !== 'classroom' && !notionNamesAlike(k.name, k.aka);
    const editing = NOTION_STATE.nameEdit === k.id;
    const current = k.action === 'student' ? `student|${k.student_id}|${k.language_app_key}` : k.action === 'classroom' ? `classroom|${k.classroom_id}|${k.language_app_key}` : '';
    return `<li data-notion-name-id="${k.id}"><div class="p-item notion-item-revisar">
      <div class="p-item-conteudo"><span class="p-item-titulo">${escapeHTML(k.name)}</span>
        <span class="p-item-descricao">→ ${escapeHTML(who)} · ${tp('admin.classLogs.monthCount', k.lessons || 0)}${diff ? ` <span class="p-selo p-selo--aviso">${t('panel.notion.nameDiff')}</span>` : ''}</span></div>
      ${editing ? `<div class="notion-ligar">
          <select data-notion-name-target data-p-busca aria-label="${escapeHTML(t('panel.notion.nameNew'))}">${classTargetOptionsHTML(current, who)}</select>
          <button type="button" class="p-pequeno" data-notion-name-do="save">${t('profile.save')}</button>
          <button type="button" class="outline secondary p-pequeno" data-notion-name-do="cancel">${t('panel.notion.cancel')}</button></div>`
        : `<div class="p-item-acoes">
          <button type="button" class="outline secondary p-pequeno" data-notion-name-do="edit">${t('panel.notion.nameChange')}</button>
          <button type="button" class="outline secondary p-pequeno" data-notion-name-do="undo">${t('panel.notion.nameUndo')}</button></div>`}
    </div></li>`;
  };
  return `<details class="notion-nomes"${NOTION_STATE.namesOpen ? ' open' : ''}>
    <summary>${t('panel.notion.namesTitle', { n: list.length })}</summary>
    <small class="p-ajuda">${t('panel.notion.namesHint')}</small>
    <ul class="p-itens">${list.map(row).join('')}</ul></details>`;
}

async function notionNameAction(btn){
  const id = Number(btn.closest('[data-notion-name-id]').dataset.notionNameId);
  const k = (NOTION_STATE.names || []).find(x => x.id === id);
  const act = btn.dataset.notionNameDo;
  if (!k) return;
  if (act === 'edit' || act === 'cancel'){ NOTION_STATE.nameEdit = act === 'edit' ? id : null; notionRepaint(); return; }
  if (act === 'undo'){
    const ok = await PainelUI.confirmar({ titulo: t('panel.notion.undoTitle'), descricao: t('panel.notion.undoText', { name: k.name }),
      confirmar: t('panel.notion.nameUndo'), cancelar: t('panel.notion.cancel') });
    if (ok) await notionAfter(supabaseClient.rpc('notion_unlink_name', { p_id: id }), t('panel.notion.linked'));
    return;
  }
  const sel = btn.closest('.notion-ligar').querySelector('[data-notion-name-target]');
  if (!sel.value){ showToast(t('panel.notion.pickFirst')); return; }
  const who = sel.options[sel.selectedIndex].textContent.trim();
  const ok = await PainelUI.confirmar({ titulo: t('panel.notion.relinkTitle'), confirmar: t('panel.notion.nameChange'), cancelar: t('panel.notion.cancel'),
    descricao: `${notionLinkQuestion(k.name, who, [who.split(' · ')[0]], sel.value)} ${tp('panel.notion.relinkMoves', k.lessons || 0)}` });
  if (!ok) return;
  const res = await setClassTarget('notion_relink_name', { p_id: id }, sel.value);
  if (res.cancelled) return;
  if (res.ok) NOTION_STATE.nameEdit = null;
  await notionAfter(Promise.resolve(res.ok ? {} : { error: 'relink' }), t('panel.notion.linked'));
}

function notionTargetOptionsHTML(){
  const students = (ADMIN_CLASS_LOGS_STATE._studentsCache || []);
  const rooms = (ADMIN_CLASS_LOGS_STATE._classroomsCache || []);
  const bank = NOTION_STATE.bank || [];
  const former = NOTION_STATE.former || [];
  const lang = k => STUDENT_LANGUAGE_LABELS[k] || k;
  return `<option value="">${t('panel.notion.pick')}</option>
    ${students.length ? `<optgroup label="${escapeHTML(t('admin.common.students'))}">${students.map(s =>
      `<option value="student|${escapeHTML(s.student_id)}|${escapeHTML(s.language_app_key)}" data-aka="${escapeHTML(s.username || '')}">${escapeHTML(s.display_name || s.username || '?')} · ${escapeHTML(lang(s.language_app_key))}</option>`).join('')}</optgroup>` : ''}
    ${rooms.length ? `<optgroup label="${escapeHTML(t('panel.classLog.classrooms'))}">${rooms.map(c =>
      `<option value="classroom|${c.id}|${escapeHTML(c.language_app_key)}">👥 ${escapeHTML(c.name)}</option>`).join('')}</optgroup>` : ''}
    ${bank.length ? `<optgroup label="${escapeHTML(t('panel.gcal.noAccountGroup'))}">${bank.map(b =>
      `<option value="bank_student|${escapeHTML(b.id)}|${escapeHTML(b.language_app_key)}">${escapeHTML(b.name)} · ${escapeHTML(lang(b.language_app_key))}</option>`).join('')}</optgroup>` : ''}
    ${former.length ? `<optgroup label="${escapeHTML(t('panel.notion.formerGroup'))}">${former.map(f =>
      `<option value="former|${escapeHTML(f.student_id)}|${escapeHTML(f.language_app_key)}">${escapeHTML(f.name)} · ${escapeHTML(lang(f.language_app_key))}</option>`).join('')}</optgroup>` : ''}`;
}

function notionReason(r){
  const map = { 'nome não reconhecido': 'panel.notion.r.unknown', 'mais de um aluno com esse nome': 'panel.notion.r.many',
    'aluno com mais de um idioma': 'panel.notion.r.lang', 'sem data': 'panel.notion.r.noDate', 'sem aluno': 'panel.notion.r.noName' };
  return map[r] ? t(map[r]) : '';
}

// Uma linha da lista (peça p-item do Design System do painel): quem e quando no título; tópico, tarefa e presença numa linha só.
function notionItemHTML(it){
  const who = escapeHTML(it.target || it.name || t('panel.notion.noName'));
  const when = escapeHTML(notionDay(it.class_date)) + (it.start_time ? ' · ' + escapeHTML(String(it.start_time).slice(0, 5)) : '');
  const parts = [
    it.topic ? escapeHTML(it.topic) : '',
    it.homework ? `${t('panel.notion.f.homework')}: ${escapeHTML(it.homework)}` : '',
    it.attendance ? escapeHTML(it.attendance) : '',
  ].filter(Boolean);
  const head = `<div class="p-item-conteudo">
      <span class="p-item-titulo">${who} <span class="notion-quando">${when}</span></span>
      ${parts.length ? `<span class="p-item-descricao">${parts.join(' · ')}</span>` : ''}
      ${it.target && it.name ? `<span class="p-item-descricao notion-nome">${t('panel.notion.inNotion', { name: escapeHTML(it.name) })}</span>` : ''}
    </div>`;
  if (it.state === 'approval'){
    return `<li data-notion-item="${it.id}"><div class="p-item">${head}
      <div class="p-item-acoes">
        <button type="button" class="p-pequeno" data-notion-do="approve">${t('panel.notion.approve')}</button>
        <button type="button" class="outline secondary p-pequeno" data-notion-do="discard">${t('panel.notion.discard')}</button>
      </div></div></li>`;
  }
  if (it.state === 'review'){
    return `<li data-notion-item="${it.id}" data-notion-state="review" data-notion-name="${escapeHTML(it.name || '')}"><div class="p-item notion-item-revisar">${head.replace('</div>', `<span class="p-item-descricao notion-motivo">${escapeHTML(notionReason(it.reason))}</span></div>`)}
      <div class="notion-ligar">
        <select data-notion-target data-p-busca aria-label="${escapeHTML(t('panel.notion.pick'))}">${notionTargetOptionsHTML()}</select>
        ${it.name
          ? `<button type="button" class="p-pequeno" data-notion-do="link">${t('panel.notion.link')}</button>
             <button type="button" class="outline secondary p-pequeno" data-notion-do="ignore">${t('panel.notion.ignoreName')}</button>`
          : `<button type="button" class="p-pequeno" data-notion-do="assign">${t('panel.notion.assignRow')}</button>`}
        <button type="button" class="outline secondary p-pequeno" data-notion-do="discard">${t('panel.notion.discard')}</button>
        <small class="p-ajuda">${it.name ? t('panel.notion.linkHint', { name: escapeHTML(it.name) }) : t('panel.notion.assignHint')} ${t('panel.notion.formerHint')}</small>
      </div></div></li>`;
  }
  return `<li data-notion-item="${it.id}"><div class="p-item p-item--suave">${head}</div></li>`;
}

function notionReviewHTML(){
  const by = s => NOTION_STATE.items.filter(i => i.state === s);
  const lists = { approval: by('approval'), review: by('review'), no_account: by('no_account') };
  if (!lists.approval.length && !lists.review.length && !lists.no_account.length) return '';
  let tab = NOTION_STATE.tab;
  if (!lists[tab] || !lists[tab].length) tab = ['approval', 'review', 'no_account'].find(k => lists[k].length) || 'approval';
  const list = lists[tab];
  const shown = list.slice(0, NOTION_STATE.shown);
  const rest = list.length - shown.length;
  const segBtn = (key, label) => lists[key].length ? `<button type="button" data-notion-tab="${key}" aria-pressed="${tab === key}">${label}</button>` : '';
  return `<section class="notion-revisao" aria-label="${escapeHTML(t('panel.notion.reviewTitle'))}">
    <div class="notion-revisao-topo">
      <div class="p-seg" role="toolbar" aria-label="${escapeHTML(t('panel.notion.reviewTitle'))}">
        ${segBtn('approval', t('panel.notion.tabApproval', { n: lists.approval.length }))}${segBtn('review', t('panel.notion.tabReview', { n: lists.review.length }))}${segBtn('no_account', t('panel.notion.tabWaiting', { n: lists.no_account.length }))}
      </div>
      ${tab === 'approval' ? `<button type="button" class="p-pequeno" data-notion-approve-all>${t('panel.notion.approveAll', { n: list.length })}</button>` : ''}
    </div>
    <small class="p-ajuda">${t(tab === 'approval' ? 'panel.notion.approvalHint' : tab === 'review' ? 'panel.notion.reviewHint' : 'panel.notion.waitingTabHint')}</small>
    <ul class="p-itens">${shown.map(notionItemHTML).join('')}</ul>
    ${rest > 0 ? `<button type="button" class="outline secondary p-pequeno" data-notion-more>${t('panel.gcal.showMore', { n: Math.min(rest, NOTION_PAGE), rest })}</button>` : ''}
  </section>`;
}

function notionSetupHTML(){
  const s = NOTION_STATE.setup;
  if (s && s.step === 'databases'){
    return `<fieldset class="p-grupo">
      <legend>${t('panel.notion.pickDatabase')}</legend>
      ${s.list.length ? `<ul class="p-itens">${s.list.map(d => `<li><div class="p-item">
          <span class="p-item-media" aria-hidden="true">📝</span>
          <div class="p-item-conteudo"><span class="p-item-titulo">${escapeHTML(d.title)}</span></div>
          <div class="p-item-acoes"><button type="button" class="p-pequeno" data-notion-db="${escapeHTML(d.id)}" data-notion-db-title="${escapeHTML(d.title)}">${t('panel.notion.useThis')}</button></div>
        </div></li>`).join('')}</ul>`
        : `<p class="p-descricao">${t('panel.notion.noDatabases')}</p>`}
      <small class="p-ajuda">${t('panel.notion.noDatabasesHint')}</small>
      <div class="p-acoes"><button type="button" class="secondary outline" data-notion-cancel-setup>${t('panel.notion.cancel')}</button></div>
    </fieldset>`;
  }
  if (s && s.step === 'columns'){
    const current = (NOTION_STATE.status.source && NOTION_STATE.status.source.database_id === s.database_id) ? NOTION_STATE.status.source.column_map : s.suggested;
    const from = (NOTION_STATE.status.source && NOTION_STATE.status.source.import_from)
      || new Date(Date.now() - 30 * 864e5 - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
    const field = (f) => {
      const ok = (s.field_types && s.field_types[f]) || [];
      const opts = s.properties.filter(p => ok.includes(p.type));
      return `<div class="p-campo"><label for="notion-col-${f}">${t('panel.notion.f.' + f)}${NOTION_REQUIRED.includes(f) ? ' *' : ''}</label>
        <select id="notion-col-${f}" data-notion-col="${f}">
          <option value="">${t(NOTION_REQUIRED.includes(f) ? 'panel.notion.pickColumn' : 'panel.notion.noColumn')}</option>
          ${opts.map(p => `<option value="${escapeHTML(p.id)}" ${current && current[f] === p.id ? 'selected' : ''}>${escapeHTML(p.name)}</option>`).join('')}
        </select>${f === 'student' ? `<small class="p-ajuda">${t('panel.notion.relationHint')}</small>` : ''}</div>`;
    };
    return `<fieldset class="p-grupo">
      <legend>${t('panel.notion.columnsTitle', { title: escapeHTML(s.title || '') })}</legend>
      <p class="p-descricao">${t('panel.notion.columnsHint')}</p>
      <div class="notion-campos">${NOTION_FIELDS.map(field).join('')}</div>
      <div class="p-campo notion-desde"><label for="notion-from">${t('panel.notion.importFrom')}</label>
        <input type="date" id="notion-from" data-notion-from value="${escapeHTML(from)}">
        <small class="p-ajuda">${t('panel.notion.importFromHint')}</small></div>
      <small class="p-erro" data-notion-setup-error role="alert" hidden></small>
      <div class="p-acoes">
        <button type="button" data-notion-save-source="${escapeHTML(s.database_id)}" data-notion-db-title="${escapeHTML(s.title || '')}">${t('panel.notion.saveSource')}</button>
        <button type="button" class="secondary outline" data-notion-cancel-setup>${t('panel.notion.cancel')}</button>
      </div>
    </fieldset>`;
  }
  return '';
}

function notionMenuHTML(withColumns){
  return `<details class="p-menu" data-alinhar="fim">
    <summary role="button" class="outline secondary p-pequeno" aria-label="${escapeHTML(t('panel.notion.more'))}">⋯</summary>
    <div class="p-menu-lista" role="menu">
      ${withColumns ? `<button type="button" class="p-menu-item" role="menuitem" data-notion-edit-columns>${t('panel.notion.editColumns')}</button>` : ''}
      <button type="button" class="p-menu-item" role="menuitem" data-notion-pick>${t('panel.notion.otherDatabase')}</button>
      <button type="button" class="p-menu-item" role="menuitem" data-notion-connect>${t('panel.notion.reconnect')}</button>
      <div class="p-menu-sep" role="separator"></div>
      <button type="button" class="p-menu-item p-menu-item--perigo" role="menuitem" data-notion-disconnect>${t('panel.notion.disconnect')}</button>
    </div>
  </details>`;
}

function notionBoxHTML(){
  const st = NOTION_STATE.status;
  if (!st) return `<div class="p-alerta" role="alert"><span>${t('panel.notion.loadError')}</span></div>`;
  if (!st.connected){
    return `<div class="p-item p-item--suave notion-convite">
      <div class="p-item-conteudo"><span class="p-item-titulo">${t('panel.notion.oneWay')}</span>
        <span class="p-item-descricao">${t('panel.notion.howItWorks')}</span></div>
      <div class="p-item-acoes"><button type="button" data-notion-connect>${t('panel.notion.connect')}</button></div>
    </div>`;
  }
  if (NOTION_STATE.setup) return notionSetupHTML();
  const src = st.source;
  const c = st.counts || {};
  const err = st.last_error === 'reconnect' ? t('panel.notion.errReconnect') : (st.last_error ? t('panel.notion.errGeneric') : '');
  const alert = err ? `<div class="p-alerta" role="alert" style="--c: var(--p-erro)"><span>${err}</span>${st.last_error === 'reconnect' ? `<button type="button" class="p-pequeno" data-notion-connect>${t('panel.notion.reconnect')}</button>` : ''}</div>` : '';
  if (!src || !src.enabled){
    return `${alert}<div class="p-item p-item--suave">
      <div class="p-item-conteudo"><span class="p-item-titulo">${t('panel.notion.connectedTo', { name: escapeHTML(st.workspace || 'Notion') })}</span>
        <span class="p-item-descricao">${t('panel.notion.nextPick')}</span></div>
      <div class="p-item-acoes"><button type="button" data-notion-pick>${t('panel.notion.pickDatabaseBtn')}</button>${notionMenuHTML(false)}</div>
    </div>`;
  }
  const ind = (n, key) => `<div class="p-indicador"><span class="p-indicador-valor">${n || 0}</span><span class="p-indicador-rotulo">${t(key)}</span></div>`;
  return `${alert}
    <div class="notion-topo">
      <div class="notion-fonte"><span class="p-item-titulo">${t('panel.notion.sourceLine', { title: escapeHTML(src.title || '?'), name: escapeHTML(st.workspace || 'Notion') })}</span>
        <small class="p-ajuda">${t('panel.notion.oneWayShort')} · ${t('panel.gcal.lastRead', { when: escapeHTML(gcalAgo(st.last_sync_at)) })}</small></div>
      <div class="p-acoes"><button type="button" class="secondary p-pequeno" data-notion-sync>${t('panel.notion.syncNow')}</button>${notionMenuHTML(true)}</div>
    </div>
    <div class="p-resumo notion-resumo">
      ${ind(c.recent, 'panel.notion.ind.recent')}${ind(c.linked, 'panel.notion.ind.linked')}${ind(c.approval, 'panel.notion.ind.approval')}${ind(c.review, 'panel.notion.ind.review')}
    </div>
    ${notionReviewHTML()}
    ${notionNamesHTML()}`;
}

function notionBoxShellHTML(){
  // O .painel fica num <div> por fora: o PainelUI.confirmar() prende a janela no 1º .painel visível, e dentro de um
  // <details> fechado ela não apareceria (quebrava o "Apagar material").
  return `<div class="painel notion-painel"><details class="notion-box" id="admin-notion-box">
    <summary class="notion-resumo-linha"><span class="notion-titulo">📝 ${t('panel.notion.title')}</span>
      <span class="p-selo p-selo--ok" data-notion-on hidden>${t('panel.notion.on')}</span>
      <span class="p-selo p-selo--aviso" data-notion-badge hidden></span></summary>
    <div class="notion-corpo" data-notion-body></div>
  </details></div>`;
}

function notionRepaint(){
  const host = document.getElementById('admin-notion-box');
  const body = host && host.querySelector('[data-notion-body]');
  if (body) body.innerHTML = notionBoxHTML();
}

async function renderNotionBox(opts){
  const host = document.getElementById('admin-notion-box');
  if (!host) return;
  const body = host.querySelector('[data-notion-body]');
  if (!(opts && opts.quiet)) body.innerHTML = typeof loadingHTML === 'function' ? loadingHTML(t('loading.notion')) : '…';
  await notionLoad();
  body.innerHTML = notionBoxHTML();
  const n = NOTION_STATE.items.filter(i => i.state === 'approval' || i.state === 'review').length;
  const badge = host.querySelector('[data-notion-badge]');
  if (badge){ badge.textContent = n ? t('panel.notion.toCheck', { n }) : ''; badge.hidden = !n; }
  if (typeof updateClassLogCheckTab === 'function') updateClassLogCheckTab();
  const on = host.querySelector('[data-notion-on]');
  if (on) on.hidden = !(NOTION_STATE.status && NOTION_STATE.status.connected && NOTION_STATE.status.source && NOTION_STATE.status.source.enabled);
  host.open = NOTION_STATE.open === null ? !!n : NOTION_STATE.open;
}

// Depois de um botão: a tela fica onde estava (mesma regra da caixa do Google).
async function notionAfter(promise, okMsg, doneEl){
  NOTION_STATE.busy = true;
  const y = window.scrollY;
  const res = await promise;
  NOTION_STATE.busy = false;
  const err = res && (res.error || (res.data && res.data.error));
  if (err){ showToast(t('panel.notion.errGeneric')); console.error('Notion:', err.message || err); }
  else if (okMsg) showToast(okMsg);
  if (doneEl && !err) doneEl.remove();
  await renderNotionBox({ quiet: true });
  if (!err && typeof refreshClassLogsListBox === 'function'){
    const lb = document.getElementById('admin-classlogs-list-box');
    if (lb && ADMIN_CLASS_LOGS_STATE.editingId == null) await refreshClassLogsListBox(lb);
  }
  window.scrollTo({ top: y, behavior: 'instant' });
  return res;
}

async function notionOpenColumns(databaseId, title){
  NOTION_STATE.busy = true;
  const res = await notionCall('columns', { database_id: databaseId });
  NOTION_STATE.busy = false;
  if (!res || !res.ok){ showToast(t(res && res.error === 'reconnect' ? 'panel.notion.errReconnect' : 'panel.notion.errGeneric')); return; }
  NOTION_STATE.setup = { step: 'columns', database_id: databaseId, title: res.title || title, properties: res.properties || [], suggested: res.suggested || {}, field_types: res.field_types || {} };
  notionRepaint();
}

function wireNotionBox(root){
  const host = root && root.querySelector('#admin-notion-box');
  if (!host || host.dataset.wired) return;
  host.dataset.wired = '1';
  host.addEventListener('toggle', () => { NOTION_STATE.open = host.open; });
  // O toggle da lista de nomes não borbulha: ouvido na captura.
  host.addEventListener('toggle', (e) => { if (e.target.classList && e.target.classList.contains('notion-nomes')) NOTION_STATE.namesOpen = e.target.open; }, true);
  host.addEventListener('click', async (e) => {
    if (NOTION_STATE.busy) return;
    const tabBtn = e.target.closest('[data-notion-tab]');
    if (tabBtn){ NOTION_STATE.tab = tabBtn.dataset.notionTab; NOTION_STATE.shown = NOTION_PAGE; notionRepaint(); return; }
    if (e.target.closest('[data-notion-more]')){ NOTION_STATE.shown += NOTION_PAGE; notionRepaint(); return; }
    if (e.target.closest('[data-notion-connect]')){
      const ret = location.href.replace(/([?&])notion=[^&#]*&?/, '$1').replace(/[?&]$/, '');
      const res = await notionCall('start', { return_url: ret });
      if (res && res.url) location.href = res.url; else showToast(t('panel.notion.errGeneric'));
      return;
    }
    if (e.target.closest('[data-notion-pick]')){
      NOTION_STATE.busy = true;
      const res = await notionCall('databases');
      NOTION_STATE.busy = false;
      if (!res || !res.ok){ showToast(t(res && res.error === 'reconnect' ? 'panel.notion.errReconnect' : 'panel.notion.errGeneric')); return; }
      NOTION_STATE.setup = { step: 'databases', list: res.databases || [] };
      notionRepaint();
      return;
    }
    if (e.target.closest('[data-notion-edit-columns]')){
      const src = NOTION_STATE.status && NOTION_STATE.status.source;
      if (src) await notionOpenColumns(src.database_id, src.title);
      return;
    }
    const dbBtn = e.target.closest('[data-notion-db]');
    if (dbBtn){ await notionOpenColumns(dbBtn.dataset.notionDb, dbBtn.dataset.notionDbTitle); return; }
    if (e.target.closest('[data-notion-cancel-setup]')){ NOTION_STATE.setup = null; notionRepaint(); return; }
    const save = e.target.closest('[data-notion-save-source]');
    if (save){
      const map = {};
      host.querySelectorAll('[data-notion-col]').forEach(sel => { if (sel.value) map[sel.dataset.notionCol] = sel.value; });
      const errEl = host.querySelector('[data-notion-setup-error]');
      if (!map.date || !map.student){ errEl.textContent = t('panel.notion.needDateStudent'); errEl.hidden = false; return; }
      const from = (host.querySelector('[data-notion-from]') || {}).value;
      const res = await supabaseClient.rpc('notion_save_source', { p_database_id: save.dataset.notionSaveSource, p_title: save.dataset.notionDbTitle || null, p_column_map: map, p_import_from: from || null });
      if (res.error || (res.data && res.data.error)){ errEl.textContent = t('panel.notion.errSave'); errEl.hidden = false; return; }
      NOTION_STATE.setup = null;
      showToast(t('panel.notion.reading'));
      await notionAfter(notionCall('sync'), t('panel.notion.synced'));
      return;
    }
    if (e.target.closest('[data-notion-sync]')){ showToast(t('panel.notion.reading')); await notionAfter(notionCall('sync'), t('panel.notion.synced')); return; }
    if (e.target.closest('[data-notion-disconnect]')){
      e.preventDefault();
      if (!confirm(t('panel.notion.disconnectConfirm'))) return;
      await notionAfter(supabaseClient.rpc('notion_disconnect'), t('panel.notion.disconnected'));
      return;
    }
    if (e.target.closest('[data-notion-approve-all]')){
      await notionAfter(supabaseClient.rpc('notion_approve', { p_ids: null, p_approve: true }), t('panel.notion.approvedAll'));
      return;
    }
    const nameBtn = e.target.closest('[data-notion-name-do]');
    if (nameBtn){ await notionNameAction(nameBtn); return; }
    const btn = e.target.closest('[data-notion-do]');
    const li = btn && btn.closest('[data-notion-item]');
    if (!li) return;
    const id = Number(li.dataset.notionItem);
    const act = btn.dataset.notionDo;
    const target = () => {
      const v = (li.querySelector('[data-notion-target]') || {}).value || '';
      if (!v){ showToast(t('panel.notion.pickFirst')); return null; }
      const [kind, id2, lang] = v.split('|');
      return { kind, id: id2, lang: lang || null };
    };
    if (act === 'approve' || (act === 'discard' && li.dataset.notionState !== 'review')){
      await notionAfter(supabaseClient.rpc('notion_approve', { p_ids: [id], p_approve: act === 'approve' }), t(act === 'approve' ? 'panel.notion.approved' : 'panel.notion.discarded'), li);
    } else if (act === 'discard'){
      await notionAfter(supabaseClient.rpc('notion_discard', { p_ids: [id] }), t('panel.notion.discarded'), li);
    } else if (act === 'assign'){
      // 132: só esta linha (ex.: sem a Ficha do Aluno no Notion). Ex-aluna = só para o histórico.
      const tg = target(); if (!tg) return;
      const former = tg.kind === 'former';
      await notionAfter(supabaseClient.rpc('notion_assign_page', { p_id: id, p_action: former ? 'student' : tg.kind,
        p_student: (former || tg.kind === 'student') ? tg.id : null, p_classroom: tg.kind === 'classroom' ? Number(tg.id) : null,
        p_bank: tg.kind === 'bank_student' ? tg.id : null, p_lang: tg.lang, p_history: former }), t('panel.notion.linked'), li);
    } else if (act === 'link' || act === 'ignore'){
      const name = li.dataset.notionName;
      if (act === 'link'){
        const tg = target(); if (!tg) return;
        // 187: a ligação vale para todas as aulas desse nome, de agora em diante: confirma antes.
        // 189: aluno ou turma levam junto as aulas já gravadas com esse nome; a pergunta diz quantas.
        const leva = tg.kind === 'student' || tg.kind === 'classroom';
        const { data: pre } = leva ? await supabaseClient.rpc('notion_link_preview', { p_name: name, p_student: tg.kind === 'student' ? tg.id : null,
          p_classroom: tg.kind === 'classroom' ? Number(tg.id) : null, p_lang: tg.lang }) : {};
        const n = (pre && pre.lessons) || 0;
        if (!await notionConfirmLink(name, li.querySelector('[data-notion-target]'), n ? tp('panel.notion.relinkMoves', n) : '')) return;
        if (leva){
          const res = await setClassTarget('notion_link_and_move', { p_name: name }, `${tg.kind}|${tg.id}|${tg.lang}`);
          if (!res.cancelled) await notionAfter(Promise.resolve(res.ok ? {} : { error: 'link' }), t('panel.notion.linked'), li);
          return;
        }
        if (tg.kind === 'former'){
          await notionAfter(supabaseClient.rpc('notion_link_former', { p_name: name, p_student: tg.id, p_lang: tg.lang }), t('panel.notion.linked'), li);
          return;
        }
        await notionAfter(supabaseClient.rpc('notion_link_name', { p_name: name, p_action: tg.kind, p_student: null,
          p_classroom: null, p_bank: tg.id, p_lang: tg.lang }), t('panel.notion.linked'), li);
        return;
      }
      await notionAfter(supabaseClient.rpc('notion_link_name', { p_name: name, p_action: 'ignore' }), t('panel.notion.linked'), li);
    }
  });
  // Volta do consentimento do Notion (?notion=ok|erro|cancelado|confirmar): já abre a caixa.
  // (lida ao carregar: NOTION_RETURN; 'confirmar' = pedir à Edge Function para ativar a ligação pendente).
  if (NOTION_RETURN && !NOTION_RETURN.handled){
    NOTION_RETURN.handled = true;
    const st = NOTION_RETURN.status;
    if (st === 'confirmar') notionConfirmReturn(NOTION_RETURN.code);
    else showToast(st === 'ok' ? t('panel.notion.connectedToast') : st === 'erro' ? t('panel.notion.errGeneric') : t('panel.notion.cancelledToast'));
    NOTION_STATE.open = true; host.open = true;
  }
}
