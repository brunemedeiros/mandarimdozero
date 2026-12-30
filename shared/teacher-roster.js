// ---------- Cadastro de alunos na aba Alunos (173; pedido da autora 2026-12-06, proposta docs/alunos-cadastro/proposta.md) ----------
// A "ficha" do aluno é a mesma de antes (review_bank_students); o Banco de Revisão fica só com os cartões.
// Abas internas da aba Alunos: Com conta (quadro de sempre) | Ainda sem conta | Ex-alunos.
//   * "+ Novo aluno" e "Editar": balão no botão (folha no celular) com nome, idioma, língua das explicações, nomes na agenda e "Mais opções"
//     (caderno, atualização automática, última leitura). Salvar relê o Google Agenda e o Notion (teacher_refresh_waiting).
//   * "Convidar": link só daquele aluno (teacher_card_invite_link); ao aceitar, a conta se liga sozinha à ficha.
//   * Decisões da autora (A e A): aluno com conta ganha a ficha na primeira vez que a professora abre "Editar ficha";
//     remover o vínculo arquiva a ficha (fica em Ex-alunos com cartões e aulas).
// Depende de: shared/teacher-students-ui.js (tsuEsc, tsuLangLabel), shared/admin-students.js (STUDENT_VIEW,
// renderAdminStudentsView), shared/teacher-invites.js (teacherInviteURL, tinviteLangWord), shared/painel/painel-ui.js.

const ROSTER = { list: [], loaded: false, form: null };

// Idiomas pelo registro (languages/registry.js), nunca pela chave escrita à mão (tests/registro, 2026-12-10).
// Língua das explicações: a 1ª língua do site do curso (português -> inglês; francês e chinês -> português).
function rosterRefLang(lang){
  const base = (typeof LanguageRegistry !== 'undefined' && LanguageRegistry.baseTranslationLangOf) ? LanguageRegistry.baseTranslationLangOf(lang) : null;
  return base === 'en' ? 'en' : 'pt';
}
// Idioma que abre o formulário de aluno novo e vem primeiro na lista: o português (a maioria dos alunos; pela pasta do site, "pt").
function rosterDefaultLang(){
  const pt = typeof LanguageRegistry !== 'undefined' ? LanguageRegistry.byId('pt') : null;
  return pt ? pt.appKey : (rosterLangs()[0] || '');
}
// Todos os idiomas ligados no registro, com o padrão primeiro (hoje: português, francês, chinês; idioma novo entra sozinho).
function rosterLangs(){
  const all = typeof LanguageRegistry !== 'undefined' ? LanguageRegistry.appKeys(true) : [];
  const pt = typeof LanguageRegistry !== 'undefined' ? LanguageRegistry.byId('pt') : null;
  return pt && all.includes(pt.appKey) ? [pt.appKey].concat(all.filter(k => k !== pt.appKey)) : all;
}
function rosterNorm(s){ return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }

async function rosterLoad(){
  const { data, error } = await supabaseClient.rpc('teacher_roster');
  if (error || !data || data.error){ if (error) console.error('teacher_roster falhou:', error.message); ROSTER.list = []; ROSTER.loaded = false; return; }
  ROSTER.list = Array.isArray(data.data) ? data.data : [];
  ROSTER.loaded = true;
}

function rosterGroups(){
  const semConta = ROSTER.list.filter(f => f.status !== 'arquivado' && !f.linked_student_id && !f.classroom_id);
  const ex = ROSTER.list.filter(f => f.status === 'arquivado');
  return { semConta, ex };
}

// Abas internas (Com conta | Ainda sem conta | Ex-alunos).
function rosterTabsHTML(aba, nConta){
  const g = rosterGroups();
  // Ex-alunos com 0 fica apagado (2026-12-10); "Ainda sem conta" fica sempre clicável: é onde a professora cadastra.
  const b = (k, label, n) => `<button type="button" data-alunos-aba="${k}" aria-pressed="${aba === k ? 'true' : 'false'}"${k === 'ex' && !n && aba !== k ? ' disabled' : ''}>${tsuEsc(label)} (${n})</button>`;
  return `<div class="p-seg" data-abas role="toolbar" aria-label="${tsuEsc(t('students.roster.tabs.aria'))}">${b('conta', t('students.roster.tab.account'), nConta)}${b('semconta', t('students.roster.tab.noAccount'), g.semConta.length)}${b('ex', t('students.roster.tab.former'), g.ex.length)}</div>`;
}

function rosterChipsHTML(list){
  return (list || []).map(n => `<span class="roster-chip">${tsuEsc(n)}</span>`).join('') || '<span class="p-subtitulo">—</span>';
}

function rosterWaitingText(f){
  const g = Number(f.waiting_google) || 0, n = Number(f.waiting_notion) || 0;
  const parts = [];
  if (g) parts.push(t('students.roster.waiting.google', { n: g }));
  if (n) parts.push(t('students.roster.waiting.notion', { n }));
  return parts.join(' · ');
}

function rosterFilter(list, busca){
  const q = rosterNorm(busca).trim();
  if (!q) return list;
  return list.filter(f => rosterNorm([f.name].concat(f.agenda_names || []).join(' ')).includes(q));
}

// Tabela das abas "Ainda sem conta" e "Ex-alunos".
function rosterTableHTML(aba, busca){
  const g = rosterGroups();
  const list = rosterFilter(aba === 'ex' ? g.ex : g.semConta, busca);
  if (!ROSTER.loaded) return `<div class="p-alerta p-alerta--erro" role="alert"><span>${tsuEsc(t('students.roster.loadFailed'))}</span></div>`;
  if (!list.length){
    return `<div class="p-vazio"><strong>${tsuEsc(t(busca ? 'students.empty.filtered' : (aba === 'ex' ? 'students.roster.empty.former' : 'students.roster.empty.noAccount')))}</strong>${!busca && aba !== 'ex' ? `<span>${tsuEsc(t('students.roster.empty.noAccountHint'))}</span>` : ''}</div>`;
  }
  const rows = list.map(f => {
    const waiting = rosterWaitingText(f);
    const sub = aba === 'ex'
      ? (f.linked_student_id ? t('students.roster.sub.formerAccount') : t('students.roster.sub.formerNoAccount')) + (Number(f.lessons) ? ' · ' + t('students.roster.sub.lessons', { n: Number(f.lessons) }) : '')
      : t('students.roster.sub.noAccount') + (f.agent_managed ? ' · ' + t('students.roster.sub.agent') : '');
    const actions = aba === 'ex'
      ? `<button type="button" class="outline secondary p-pequeno" data-roster-editar="${tsuEsc(f.id)}" aria-haspopup="dialog" aria-expanded="false">${tsuEsc(t('students.roster.edit'))}</button>`
      : `<button type="button" class="p-pequeno" data-roster-convidar="${tsuEsc(f.id)}" aria-haspopup="dialog" aria-expanded="false">${tsuEsc(t('students.roster.invite'))}</button><button type="button" class="outline secondary p-pequeno" data-roster-editar="${tsuEsc(f.id)}" aria-haspopup="dialog" aria-expanded="false">${tsuEsc(t('students.roster.edit'))}</button>`;
    // P-128 (181) / P-141 (183): o link desta ficha foi aceito por uma conta que já está em outra ficha; a ficha continua sem conta.
    // O aviso diz qual é a outra ficha e resolve ali mesmo: juntar as duas ou "Não é a mesma pessoa" (tira o aviso).
    const c = aba !== 'ex' ? f.invite_conflict : null;
    const conflito = c && c.name && c.other_id
      ? `<br><span class="roster-aviso" data-roster-conflito>${tsuEsc(t('students.roster.conflict', { name: c.name, other: c.other_name || '?' }))}</span>
        <span class="roster-aviso-acoes"><button type="button" class="p-pequeno" data-roster-juntar="${tsuEsc(f.id)}">${tsuEsc(t('students.roster.conflict.merge', { other: c.other_name || '?' }))}</button><button type="button" class="outline secondary p-pequeno" data-roster-nao-e="${tsuEsc(f.id)}">${tsuEsc(t('students.roster.conflict.notSame'))}</button></span>` : '';
    return `<tr data-roster-linha="${tsuEsc(f.id)}"><td><strong>${tsuEsc(f.name)}</strong><br><span class="p-subtitulo">${tsuEsc(sub)}</span>${conflito}</td>
      <td>${tsuLangLabel(f.language_app_key)}</td><td>${rosterChipsHTML(f.agenda_names)}</td>
      ${aba === 'ex' ? '' : `<td class="roster-esperando">${waiting ? tsuEsc(waiting) : '—'}</td>`}
      <td><div class="roster-acoes">${actions}</div></td></tr>`;
  }).join('');
  return `<table class="striped roster-tabela"><thead><tr><th scope="col">${tsuEsc(t('students.col.student'))}</th><th scope="col">${tsuEsc(t('students.col.course'))}</th>
    <th scope="col">${tsuEsc(t('students.roster.col.agenda'))}</th>${aba === 'ex' ? '' : `<th scope="col">${tsuEsc(t('students.roster.col.waiting'))}</th>`}<th scope="col"><span class="p-so-leitor">${tsuEsc(t('students.roster.col.actions'))}</span></th></tr></thead><tbody>${rows}</tbody></table>`;
}

// ---------- Ficha e convite: balão preso ao botão (folha no celular); janela só quando não há botão na tela ----------
function rosterFormFrom(f){
  return {
    id: f ? f.id : null, name: f ? f.name : '', language_app_key: f ? f.language_app_key : rosterDefaultLang(),
    reference_language: f ? f.reference_language : 'en', status: f ? f.status : 'ativo', agent_managed: !!(f && f.agent_managed),
    notebook_id: f ? (f.notebook_id || '') : '', notebook_orig: f ? (f.notebook_id || '') : '',
    agenda_names: f ? (f.agenda_names || []).slice() : [], agenda_orig: JSON.stringify(f ? (f.agenda_names || []) : []),
    last_entry_read: f ? (f.last_entry_read || '') : '', last_orig: f ? (f.last_entry_read || '') : '',
    linked_student_id: f ? f.linked_student_id : null, classroom_id: f ? f.classroom_id : null,
  };
}

function rosterAgendaChipsHTML(list){
  return (list || []).length
    ? list.map((n, k) => `<span class="roster-chip">${tsuEsc(n)}<button type="button" data-roster-tirar-nome="${k}" aria-label="${tsuEsc(t('students.roster.f.agendaDel', { name: n }))}">×</button></span>`).join('')
    : `<span class="p-subtitulo">${tsuEsc(t('students.roster.f.agendaNone'))}</span>`;
}

// Contas com vínculo ativo que ainda não estão em nenhuma ficha (para "Já tem conta no site?").
function rosterFreeAccounts(lang){
  const taken = new Set(ROSTER.list.filter(x => x.linked_student_id && x.language_app_key === lang).map(x => x.linked_student_id));
  return (STUDENT_VIEW.links || []).filter(l => l.language_app_key === lang && !taken.has(l.student_id));
}

// Rascunho (decisão da autora, 2026-12-28): tocar fora, Esc ou puxar a folha guarda o que foi escrito, por ficha, até recarregar a
// página; Cancelar e Salvar apagam. Guarda só o que difere da ficha aberta: o resto vem sempre da ficha de agora.
const ROSTER_DRAFTS = {};
const rosterDraftKey = (f) => (f && f.id) || 'nova';
function rosterFields(d){
  const o = { novoNome: d.querySelector('[data-roster-novo-nome]').value, nomes: JSON.stringify(d._form.agenda_names) };
  d.querySelectorAll('[data-rf]').forEach(el => { o[el.dataset.rf] = el.type === 'checkbox' ? el.checked : el.value; });
  return o;
}
function rosterDraftSave(d){
  if (d._semRascunho) return;
  const now = rosterFields(d), dif = {};
  Object.keys(now).forEach(k => { if (now[k] !== d._base[k]) dif[k] = now[k]; });
  if (Object.keys(dif).length) ROSTER_DRAFTS[rosterDraftKey(d._form)] = dif; else delete ROSTER_DRAFTS[rosterDraftKey(d._form)];
}
function rosterDraftDrop(d, f){ d._semRascunho = true; delete ROSTER_DRAFTS[rosterDraftKey(f)]; }
function rosterDraftApply(d){
  const dif = ROSTER_DRAFTS[rosterDraftKey(d._form)]; if (!dif) return;
  Object.keys(dif).forEach(k => {
    if (k === 'novoNome') d.querySelector('[data-roster-novo-nome]').value = dif[k];
    else if (k === 'nomes'){ d._form.agenda_names = JSON.parse(dif[k]); rosterDrawNames(d); }
    else {
      const el = d.querySelector(`[data-rf="${k}"]`); if (!el) return;
      if (el.type === 'checkbox') el.checked = dif[k];
      else if (el.tagName !== 'SELECT' || [...el.options].some(o => o.value === dif[k])) el.value = dif[k];
      const mais = el.closest('details'); if (mais) mais.open = true;
    }
  });
}

function rosterFormBox(){
  const f = ROSTER.form, edit = !!f.id;
  const langs = rosterLangs();
  const refs = ['en', 'pt', 'fr'];
  const accounts = edit && !f.linked_student_id && !f.classroom_id ? rosterFreeAccounts(f.language_app_key) : [];
  const linkedLink = f.linked_student_id ? (STUDENT_VIEW.links || []).find(l => l.student_id === f.linked_student_id && l.language_app_key === f.language_app_key) : null;
  return { id: 'dlg-ficha-aluno', titulo: edit ? t('students.roster.f.editTitle', { name: f.name }) : t('students.roster.f.newTitle'), html: `
    <form id="roster-form" data-roster-form><div class="p-balao-corpo">
      <label>${tsuEsc(t('students.roster.f.name'))}<input type="text" data-rf="name" value="${tsuEsc(f.name)}" autocomplete="off" data-foco-inicial></label>
      <div class="roster-duas">
        <label>${tsuEsc(t('students.roster.f.lang'))}<select data-rf="language_app_key"${edit ? ' disabled' : ''}>${langs.map(k => `<option value="${k}"${f.language_app_key === k ? ' selected' : ''}>${tsuLangLabel(k)}</option>`).join('')}</select></label>
        <label>${tsuEsc(t('students.roster.f.ref'))}<select data-rf="reference_language">${refs.map(k => `<option value="${k}"${f.reference_language === k ? ' selected' : ''}>${tsuEsc(t('students.roster.ref.' + k))}</option>`).join('')}</select></label>
      </div>
      <fieldset class="roster-agenda"><legend>${tsuEsc(t('students.roster.f.agenda'))}</legend>
        <div data-roster-nomes>${rosterAgendaChipsHTML(f.agenda_names)}</div>
        <input type="text" data-roster-novo-nome placeholder="${tsuEsc(t('students.roster.f.agendaPh'))}" aria-label="${tsuEsc(t('students.roster.f.agendaPh'))}" autocomplete="off">
        <small>${tsuEsc(t('students.roster.f.agendaHint'))}</small>
      </fieldset>
      ${edit ? `<label>${tsuEsc(t('students.roster.f.status'))}<select data-rf="status"><option value="ativo"${f.status !== 'arquivado' ? ' selected' : ''}>${tsuEsc(t('students.roster.f.active'))}</option><option value="arquivado"${f.status === 'arquivado' ? ' selected' : ''}>${tsuEsc(t('students.roster.f.archived'))}</option></select></label>` : ''}
      ${linkedLink ? `<p class="p-subtitulo">${tsuEsc(t('students.roster.f.linkedTo', { who: linkedLink.display_name ? `${linkedLink.display_name} (@${linkedLink.username || '?'})` : '@' + (linkedLink.username || '?') }))}</p>` : ''}
      ${accounts.length ? `<label>${tsuEsc(t('students.roster.f.hasAccount'))}<select data-rf="link_to"><option value="">${tsuEsc(t('students.roster.f.hasAccountNo'))}</option>${accounts.map(l => `<option value="${tsuEsc(l.student_id)}">${tsuEsc(l.display_name ? l.display_name + ' (@' + (l.username || '?') + ')' : '@' + (l.username || '?'))}</option>`).join('')}</select></label>` : ''}
      <details class="roster-mais"><summary>${tsuEsc(t('students.roster.f.more'))}</summary>
        <label>${tsuEsc(t('students.roster.f.notebook'))}<input type="text" data-rf="notebook" value="${tsuEsc(f.notebook_id ? 'https://docs.google.com/document/d/' + f.notebook_id : '')}" placeholder="https://docs.google.com/document/d/..." autocomplete="off"></label>
        <label><input type="checkbox" role="switch" data-rf="agent_managed"${f.agent_managed ? ' checked' : ''}> ${tsuEsc(t('students.roster.f.agent'))}</label>
        ${edit ? `<label>${tsuEsc(t('students.roster.f.lastRead'))}<input type="date" data-rf="last_entry_read" value="${tsuEsc(f.last_entry_read || '')}"></label><small>${tsuEsc(t('students.roster.f.lastReadHint'))}</small>` : ''}
      </details>
      ${edit ? '' : `<div class="p-alerta p-alerta--info"><span>${tsuEsc(t('students.roster.f.newNote'))}</span></div>`}</div>
      <p class="profile-edit-error" data-roster-erro role="alert"></p>
      <footer>
        ${edit ? `<button type="button" class="outline secondary p-perigo-texto" data-roster-apagar="${tsuEsc(f.id)}">${tsuEsc(t('students.roster.f.delete'))}</button>` : ''}
        <button type="button" class="secondary" data-roster-cancelar>${tsuEsc(t('students.dialog.cancel'))}</button>
        ${edit ? '' : `<button type="button" class="outline" data-roster-salvar="so">${tsuEsc(t('students.roster.f.saveOnly'))}</button>`}
        <button type="submit" data-roster-salvar="${edit ? 'so' : 'convidar'}">${tsuEsc(edit ? t('students.roster.f.save') : t('students.roster.f.saveInvite'))}</button>
      </footer>
    </form>` };
}

// Abre a caixa { id, titulo, html } e devolve o elemento dela, com _fechar(). `onde()` devolve o botão de agora (a lista pode ser
// redesenhada com o balão aberto). O balão fica no bloco da página, fora da tabela, para ela não o cortar. No mesmo botão, troca o conteúdo.
function rosterOpenBox(caixa, onde){
  const bt = onde && window.PainelUI && PainelUI.abrirBalao ? onde() : null, pagina = bt && bt.closest('.p-pagina');
  const aberto = pagina && PainelUI.balaoAberto(), troca = aberto && aberto.bt === bt && aberto.el.matches('[data-roster-balao]') ? aberto.el : null;
  if (!troca) document.querySelectorAll('[data-roster-balao], [data-roster-janela]').forEach(el => { if (el._balaoFim) el._balaoFim(false); el.remove(); });
  const titulo = `<h3 id="${caixa.id}-t" tabindex="-1">${tsuEsc(caixa.titulo)}</h3>`;
  if (!pagina){
    const host = document.createElement('div'); host.className = 'painel'; host.setAttribute('data-roster-janela', '');
    host.innerHTML = `<dialog id="${caixa.id}" class="p-dialogo" aria-labelledby="${caixa.id}-t"><article>
      <header><button type="button" rel="prev" aria-label="${tsuEsc(t('common.close'))}" data-fechar-dialogo></button>${titulo}</header>${caixa.html}</article></dialog>`;
    document.body.appendChild(host);   // fora da aba: redesenhar a lista não apaga a janela aberta
    const d = host.querySelector('dialog');
    d._fechar = () => d.close();
    d.addEventListener('close', () => host.remove());
    d.showModal();
    (d.querySelector('[data-foco-inicial]') || d.querySelector('input,button')).focus();
    return d;
  }
  const el = troca || document.createElement('div'), d = document.createElement('div');
  d.id = caixa.id; d.className = 'roster-caixa'; d.innerHTML = titulo + caixa.html;
  d._fechar = () => { const a = PainelUI.balaoAberto(); return a && a.el === el ? PainelUI.fecharBalao(true) : Promise.resolve(); };
  el.setAttribute('aria-labelledby', caixa.id + '-t');
  if (troca){
    el.querySelector('.roster-caixa').remove(); el.appendChild(d);
    d.querySelector('h3').focus({ preventScroll: true }); PainelUI.acertarBalao();
  } else {
    el.className = 'p-popover-corpo p-balao-form p-balao-form--largo'; el.setAttribute('data-roster-balao', ''); el.setAttribute('role', 'dialog'); el.hidden = true;
    el.appendChild(d); pagina.appendChild(el);
    el.addEventListener('p-balao:fechou', () => el.remove());
    PainelUI.abrirBalao(el, bt, { achar: onde });
  }
  return d;
}
// O botão que abriu o balão, achado de novo pelo atributo dele (a linha da tabela pode ter sido redesenhada).
function rosterBtn(attr, valor){
  return () => { const w = studentViewWrap(); return w ? [...w.querySelectorAll(`[${attr}]`)].find(b => !valor || b.getAttribute(attr) === String(valor)) || null : null; };
}
// Clicar de novo no botão do balão aberto fecha.
function rosterToggleOff(bt){
  const a = window.PainelUI && PainelUI.balaoAberto && PainelUI.balaoAberto();
  if (!a || a.bt !== bt) return false;
  PainelUI.fecharBalao(true); return true;
}

function rosterOpenForm(f, onde){
  ROSTER.form = rosterFormFrom(f); ROSTER.pedido = (ROSTER.pedido || 0) + 1;   // um convite que ainda estava vindo não abre por cima
  const d = rosterOpenBox(rosterFormBox(), onde);
  d._form = ROSTER.form; d._onde = onde; d._base = rosterFields(d);
  rosterDraftApply(d);
  rosterWireForm(d);
}

function rosterNotebookId(v){
  const s = String(v || '').trim();
  if (!s) return '';
  const m = /\/document\/d\/([A-Za-z0-9_-]{20,})/.exec(s) || /^([A-Za-z0-9_-]{20,})$/.exec(s);
  return m ? m[1] : null;
}

function rosterAddName(d){
  const inp = d.querySelector('[data-roster-novo-nome]'), v = inp ? inp.value.trim() : '';
  if (v && !d._form.agenda_names.some(n => rosterNorm(n) === rosterNorm(v))) d._form.agenda_names.push(v);
  if (inp) inp.value = '';
  rosterDrawNames(d);
}
function rosterDrawNames(d){ d.querySelector('[data-roster-nomes]').innerHTML = rosterAgendaChipsHTML(d._form.agenda_names); }

function rosterWireForm(d){
  if (!d) return;
  d.addEventListener('keydown', (e) => {
    if (e.target.matches('[data-roster-novo-nome]') && e.key === 'Enter'){ e.preventDefault(); rosterAddName(d); rosterDraftSave(d); }
  });
  ['input', 'change'].forEach(ev => d.addEventListener(ev, (e) => {
    if (e.target.matches('[data-rf="name"]') && e.target.value.trim()) d.querySelector('[data-roster-erro]').textContent = '';
    rosterDraftSave(d);
  }));
  d.addEventListener('click', async (e) => {
    const tirar = e.target.closest('[data-roster-tirar-nome]');
    if (tirar){ 
      d._form.agenda_names.splice(Number(tirar.dataset.rosterTirarNome), 1); rosterDrawNames(d); rosterDraftSave(d);
      if (!e.detail) d.querySelector('[data-roster-novo-nome]').focus();   // pelo teclado: o × sumiu, o foco vai para o campo
      return;
    }
    if (e.target.closest('[data-roster-cancelar]')){ rosterDraftDrop(d, d._form); d._fechar(); return; }
    const so = e.target.closest('[data-roster-salvar="so"]');
    if (so && so.type === 'button'){ e.preventDefault(); await rosterSave(d, false); return; }
    const apagar = e.target.closest('[data-roster-apagar]');
    if (apagar){ e.preventDefault(); await rosterDelete(d, apagar.dataset.rosterApagar); }
  });
  d.querySelector('[data-roster-form]').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.submitter || d.querySelector('[type=submit]');
    await rosterSave(d, btn && btn.dataset.rosterSalvar === 'convidar');
  });
}

async function rosterSave(d, thenInvite){
  const f = d._form, err = d.querySelector('[data-roster-erro]');
  const val = (k) => { const el = d.querySelector(`[data-rf="${k}"]`); return el ? (el.type === 'checkbox' ? el.checked : el.value) : undefined; };
  rosterAddName(d);   // nome digitado e não confirmado com Enter também entra
  const name = String(val('name') || '').trim();
  if (!name){ err.textContent = t('students.roster.err.name'); return; }
  const nb = rosterNotebookId(val('notebook'));
  if (nb === null){ err.textContent = t('students.roster.err.notebook'); return; }
  if (f.id && nb !== (f.notebook_orig || '') && window.PainelUI){
    const ok = await PainelUI.confirmar({ titulo: t('students.roster.nb.title'), descricao: t('students.roster.nb.text', { name }), confirmar: t('students.roster.nb.confirm'), cancelar: t('students.dialog.cancel') });
    if (!ok) return;
  }
  err.textContent = '';
  d.querySelectorAll('button').forEach(b => { b.disabled = true; });
  const cols = { name, reference_language: val('reference_language'), agent_managed: !!val('agent_managed'), updated_at: new Date().toISOString() };
  // Edição: só grava o que mudou na tela (a rotina da madrugada também atualiza nomes da agenda e a última leitura).
  if (!f.id || JSON.stringify(f.agenda_names) !== f.agenda_orig) cols.agenda_names = f.agenda_names.slice();
  if (!f.id || nb !== (f.notebook_orig || '')) cols.notebook_id = nb || null;
  let r;
  if (f.id){
    cols.status = val('status') || 'ativo';
    const lr = val('last_entry_read');
    if (lr !== undefined && (lr || '') !== (f.last_orig || '')) cols.last_entry_read = lr || null;
    r = await supabaseClient.from('review_bank_students').update(cols).eq('id', f.id).select().maybeSingle();
  } else {
    r = await supabaseClient.from('review_bank_students').insert(Object.assign({ teacher_id: CURRENT_USER.id, language_app_key: val('language_app_key') }, cols)).select().maybeSingle();
  }
  if (r.error || !r.data){
    console.error('Erro ao salvar a ficha:', r.error);
    err.textContent = t('students.roster.err.save');
    d.querySelectorAll('button').forEach(b => { b.disabled = false; });
    return;
  }
  const linkTo = val('link_to');
  if (linkTo){
    const { error } = await supabaseClient.rpc('link_review_bank_student', { p_bank_student_id: r.data.id, p_student_id: linkTo });
    if (error){
      // P-129: a ficha foi salva, mas a conta não se ligou; diz na janela em vez de mostrar "Ficha salva".
      console.error('Erro ao ligar a conta à ficha:', error);
      f.id = r.data.id; delete ROSTER_DRAFTS[rosterDraftKey(f)];
      err.textContent = t('students.roster.err.link');
      d.querySelectorAll('button').forEach(b => { b.disabled = false; });
      await rosterLoad(); rosterRerender();
      return;
    }
  }
  // P-185: a releitura agora devolve o erro (188); a ficha já foi salva, então avisa só que as aulas guardadas não foram relidas.
  const rw = await supabaseClient.rpc('teacher_refresh_waiting');
  const rwErr = rw.error || (rw.data && rw.data.error);
  if (rwErr) console.error('Erro ao reler as aulas guardadas:', rwErr);
  rosterDraftDrop(d, f);
  const noBalao = d.classList.contains('roster-caixa');
  if (!noBalao || !thenInvite) d._fechar();   // balão com "Salvar e convidar": fica aberto e o convite entra no lugar da ficha
  await rosterLoad();
  showToast(rwErr ? t('students.roster.err.refreshSave', { name }) : t('students.roster.saved', { name }));
  const outro = noBalao && PainelUI.balaoAberto(), livre = !outro || outro.el.contains(d);   // a professora já abriu outro balão: não troca
  if (thenInvite && livre && !(await rosterOpenInvite(r.data.id, false, noBalao ? d._onde : null)) && noBalao) d._fechar();
  rosterRerender();
  if (noBalao && document.activeElement === document.body) d._onde()?.focus({ preventScroll: true });   // a linha foi redesenhada: o foco volta para o botão novo
}

async function rosterDelete(d, id){
  const f = ROSTER.list.find(x => x.id === id); if (!f) return;
  const { data: fp, error } = await supabaseClient.rpc('review_bank_student_footprint', { p_bank_student_id: id });
  if (error || !fp){ showToast(t('students.roster.err.save')); return; }
  const blocked = fp.delivered_cards > 0 || fp.memory_items > 0 || fp.reviews > 0;
  if (blocked){
    await PainelUI.confirmar({ titulo: t('students.roster.del.blockedTitle', { name: f.name }), descricao: t('students.roster.del.blockedText'), confirmar: t('common.close'), cancelar: t('students.dialog.cancel') });
    return;
  }
  const ok = await PainelUI.confirmar({ titulo: t('students.roster.del.title', { name: f.name }), descricao: t('students.roster.del.text', { items: fp.items || 0, recaps: fp.recaps || 0 }), confirmar: t('students.roster.f.delete'), cancelar: t('students.dialog.cancel'), perigo: true });
  if (!ok) return;
  const r = await supabaseClient.rpc('delete_review_bank_student', { p_bank_student_id: id });
  if (r.error){ showToast(t('students.roster.err.save')); return; }
  rosterDraftDrop(d, f); d._fechar();
  await rosterLoad();
  showToast(t('students.roster.deleted', { name: f.name }));
  rosterRerender();
}

// ---------- Convite da ficha ----------
// Devolve true se abriu. Só vale o último pedido (dois cliques seguidos, ou outro balão aberto enquanto o link vinha).
async function rosterOpenInvite(id, reset, onde){
  const f = ROSTER.list.find(x => x.id === id); if (!f) return false;
  const pedido = ROSTER.pedido = (ROSTER.pedido || 0) + 1;
  const { data, error } = await supabaseClient.rpc('teacher_card_invite_link', { p_bank: id, p_reset: !!reset });
  if (error || !data || !data.code){ showToast(t('students.roster.err.invite')); return false; }
  if (pedido !== ROSTER.pedido) return true;
  const url = teacherInviteURL(data.code, f.language_app_key);
  const msg = t('tinvite.link.whatsText', { lang: tinviteLangWord(f.language_app_key), url });
  const d = rosterOpenBox({ id: 'dlg-convite-ficha', titulo: t('students.roster.inv.title', { name: f.name }), html: `
    <div class="p-balao-corpo"><p class="p-subtitulo">${tsuEsc(t('students.roster.inv.text'))}</p>
    <input readonly value="${tsuEsc(url)}" data-roster-link aria-label="${tsuEsc(t('tinvite.link.title'))}">
    <div class="p-acoes" style="justify-content:flex-start"><button type="button" data-roster-copiar>${tsuEsc(t('tinvite.link.copy'))}</button>
      <button type="button" class="outline" data-roster-compartilhar>${tsuEsc(t('share.button'))}</button></div>
    <div class="p-alerta p-alerta--info"><span>${tsuEsc(t('students.roster.inv.after', { name: f.name }))}</span></div></div>
    <footer><button type="button" class="outline secondary" data-roster-novo-link="${tsuEsc(id)}">${tsuEsc(t('tinvite.link.reset'))}</button><button type="button" class="secondary" data-roster-fechar>${tsuEsc(t('common.close'))}</button></footer>` }, onde);
  d.addEventListener('click', async (e) => {
    if (e.target.closest('[data-roster-fechar]')) d._fechar();
    else if (e.target.closest('[data-roster-copiar]')){
      try { await navigator.clipboard.writeText(url); showToast(t('tinvite.link.copied')); }
      catch (err) { const el = d.querySelector('[data-roster-link]'); el.focus(); el.select(); }
    } else if (e.target.closest('[data-roster-compartilhar]')){
      // Gaveta de compartilhar comum (2026-12-19): abre por cima do balão (é um <dialog>).
      window.Compartilhar?.abrir({ url, texto: msg, titulo: t('students.roster.inv.title', { name: f.name }) });
    } else if (e.target.closest('[data-roster-novo-link]')){
      const ok = await PainelUI.confirmar({ titulo: t('tinvite.link.resetConfirm'), confirmar: t('tinvite.link.reset'), cancelar: t('students.dialog.cancel') });
      if (ok) rosterOpenInvite(id, true, onde);
    }
  });
  return true;
}

// ---------- Aluno com conta: "Editar ficha" (cria a ficha na primeira vez, decisão A) ----------
// Fichas sem conta (ativas, sem turma, mesmo idioma) que podem ser desta conta: o nome (ou um "nome na agenda") da ficha é igual ao
// nome ou ao @ da conta. Só o primeiro nome basta quando o nome da ficha é uma palavra só (P-139: "Ana S." não pega a ficha "Ana L.").
// Devolve TODAS as candidatas (P-151), na ordem da lista.
function rosterFichasSemContaPara(link){
  const inteiros = new Set(), primeiros = new Set();
  [link.display_name, link.username].forEach(v => {
    const n = rosterNorm(v).replace(/[._-]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (n){ inteiros.add(n); primeiros.add(n.split(' ')[0]); }
  });
  const bate = v => {
    const n = rosterNorm(v).replace(/[._-]+/g, ' ').replace(/\s+/g, ' ').trim();   // P-176: "Ana-Clara" e "Ana.Clara" = "ana clara", dos dois lados
    if (!n) return false;
    return inteiros.has(n) || (!n.includes(' ') && primeiros.has(n));
  };
  return ROSTER.list.filter(x => x.language_app_key === link.language_app_key && x.status !== 'arquivado' && !x.linked_student_id
    && !x.classroom_id && [x.name].concat(x.agenda_names || []).some(bate));
}

async function rosterOpenForLink(link, onde){
  if (!ROSTER.loaded) await rosterLoad();
  let f = ROSTER.list.find(x => x.linked_student_id === link.student_id && x.language_app_key === link.language_app_key);
  // P-115 (revisão diária, 2026-12-10): quem foi cadastrado sem conta e entrou pelo link geral (ou por turma) já tem uma ficha
  // em "Ainda sem conta", com as aulas guardadas do Google Agenda e do Notion. Antes de criar outra, oferecer essas fichas, uma
  // de cada vez (P-151). Fechar a pergunta (Esc) só cancela: não cria ficha nenhuma (P-152).
  if (!f){
    for (const par of rosterFichasSemContaPara(link)){
      const ok = await PainelUI.confirmar({ titulo: t('students.roster.match.title', { name: par.name }), tresRespostas: true,
        descricao: t('students.roster.match.text', { conta: link.display_name || link.username || '?', name: par.name }),
        confirmar: t('students.roster.match.yes'), cancelar: t('students.roster.match.no') });
      if (ok === null) return;
      if (!ok) continue;
      const { error } = await supabaseClient.rpc('link_review_bank_student', { p_bank_student_id: par.id, p_student_id: link.student_id });
      if (error){ console.error('Erro ao ligar a conta à ficha:', error); showToast(t('students.roster.err.save')); return; }
      const rw = await supabaseClient.rpc('teacher_refresh_waiting');
      if (rw.error || (rw.data && rw.data.error)){ console.error('Erro ao reler as aulas guardadas:', rw.error || rw.data.error); showToast(t('students.roster.err.refresh')); }
      await rosterLoad();
      f = ROSTER.list.find(x => x.id === par.id) || par;
      break;
    }
  }
  if (!f){
    const r = await supabaseClient.from('review_bank_students').insert({
      teacher_id: CURRENT_USER.id, name: link.display_name || link.username || '?', language_app_key: link.language_app_key,
      reference_language: rosterRefLang(link.language_app_key), linked_student_id: link.student_id,
    }).select().maybeSingle();
    if (r.error || !r.data){ console.error('Erro ao criar a ficha:', r.error); showToast(t('students.roster.err.save')); return; }
    await rosterLoad();
    f = ROSTER.list.find(x => x.id === r.data.id) || r.data;
  }
  rosterOpenForm(f, onde);
}

// P-141 (183): juntar a ficha sem conta com a ficha onde a conta já está (fica a ficha com a conta; nada se perde, migration 145).
async function rosterMergeConflict(id, btn){
  const f = ROSTER.list.find(x => x.id === id), c = f && f.invite_conflict; if (!c || !c.other_id) return;
  const ok = await PainelUI.confirmar({ titulo: t('students.roster.conflict.mergeTitle', { from: f.name, other: c.other_name || '?' }),
    descricao: t('students.roster.conflict.mergeText', { from: f.name, other: c.other_name || '?', name: c.name }),
    confirmar: t('students.roster.conflict.mergeYes'), cancelar: t('students.dialog.cancel') });
  if (!ok) return;
  if (btn) btn.disabled = true;
  const { data, error } = await supabaseClient.rpc('merge_review_bank_students', { p_from: f.id, p_into: c.other_id, p_dry_run: false });
  if (error || (data && (data.blocked || data.error))){
    console.error('Erro ao juntar as fichas:', error || data);
    showToast(rosterMergeErrorText(error ? error.message : (data.blocked || data.error))); if (btn) btn.disabled = false; return;
  }
  // P-175: as aulas e eventos guardados agora são da ficha com a conta: reler o Google Agenda e o Notion.
  const rw = await supabaseClient.rpc('teacher_refresh_waiting');
  if (rw.error || (rw.data && rw.data.error)) console.error('Erro ao reler as aulas guardadas:', rw.error || rw.data.error);
  await rosterLoad(); rosterRerender();
  showToast(rw.error || (rw.data && rw.data.error) ? t('students.roster.conflict.mergedNoRefresh') : t('students.roster.conflict.merged'));
}
// P-175: diz por que o Juntar não deu certo (motivos do Banco, rb.err.*), em vez do "Não foi possível salvar" genérico.
function rosterMergeErrorText(msg){
  const m = String(msg || '');
  let why = null;
  if (/teacher_class_logs/.test(m)) why = t('students.roster.conflict.whyLessons');
  else if (typeof rbManageErrKey === 'function'){ const k = rbManageErrKey(m); if (k) why = t('rb.' + k); }
  return why ? t('students.roster.conflict.mergeFailed', { why }) : t('students.roster.conflict.mergeFailedGeneric');
}
async function rosterDismissConflict(id, btn){
  if (btn) btn.disabled = true;
  const { data, error } = await supabaseClient.rpc('teacher_invite_conflict_dismiss', { p_bank_student_id: id });
  if (error || !data || data.error){ console.error('Erro ao tirar o aviso:', error || data); showToast(t('students.roster.err.save')); if (btn) btn.disabled = false; return; }
  await rosterLoad(); rosterRerender(); showToast(t('students.roster.conflict.dismissed'));
}

// Remover o vínculo arquiva a ficha (decisão A): fica em Ex-alunos, com cartões e aulas guardados.
async function rosterArchiveForLink(link){
  const { error } = await supabaseClient.from('review_bank_students')
    .update({ status: 'arquivado', updated_at: new Date().toISOString() })
    .eq('linked_student_id', link.student_id).eq('language_app_key', link.language_app_key).eq('status', 'ativo');
  if (error) console.error('Erro ao arquivar a ficha:', error);
}

function rosterRerender(){
  if (typeof STUDENT_VIEW === 'undefined' || STUDENT_VIEW.linkId) return;
  const wrap = studentViewWrap();
  if (!wrap || !wrap.querySelector('[data-tsu="geral"]')) return;
  const tabs = wrap.querySelector('[data-roster-abas]');
  if (tabs) tabs.innerHTML = rosterTabsHTML(STUDENT_VIEW.aba || 'conta', (STUDENT_VIEW.rows || []).length);
  const box = wrap.querySelector('[data-roster-corpo]');
  if (box && STUDENT_VIEW.aba && STUDENT_VIEW.aba !== 'conta') box.innerHTML = rosterTableHTML(STUDENT_VIEW.aba, STUDENT_VIEW.filtros.busca || '');
  const sub = wrap.querySelector('[data-roster-subtitulo]');
  if (sub) sub.textContent = t('students.roster.subtitle', { conta: (STUDENT_VIEW.rows || []).length, sem: rosterGroups().semConta.length });
  if (window.PainelUI && PainelUI.acertarBalao) PainelUI.acertarBalao();   // balão aberto segue o botão da lista nova
}

// Mostra a aba interna escolhida sem refazer a página (a busca continua com o que foi digitado).
function rosterShowTab(aba){
  STUDENT_VIEW.aba = aba;
  const wrap = studentViewWrap(); if (!wrap) return;
  wrap.querySelectorAll('[data-roster-so-conta]').forEach(el => { el.hidden = aba !== 'conta'; });
  const box = wrap.querySelector('[data-roster-corpo]');
  if (box){ box.hidden = aba === 'conta'; if (aba !== 'conta') box.innerHTML = rosterTableHTML(aba, STUDENT_VIEW.filtros.busca || ''); }
  rosterRerender();
}

function rosterBind(wrap){
  wrap.addEventListener('click', async (e) => {
    let el;
    if ((el = e.target.closest('[data-alunos-aba]'))) return rosterShowTab(el.dataset.alunosAba);
    if ((el = e.target.closest('[data-novo-aluno]'))) return rosterToggleOff(el) || rosterOpenForm(null, rosterBtn('data-novo-aluno'));
    if ((el = e.target.closest('[data-roster-editar]'))){
      const id = el.dataset.rosterEditar, f = ROSTER.list.find(x => x.id === id);
      if (f && !rosterToggleOff(el)) rosterOpenForm(f, rosterBtn('data-roster-editar', id));
      return;
    }
    if ((el = e.target.closest('[data-roster-convidar]'))) return rosterToggleOff(el) || rosterOpenInvite(el.dataset.rosterConvidar, false, rosterBtn('data-roster-convidar', el.dataset.rosterConvidar));
    if ((el = e.target.closest('[data-roster-juntar]'))) return rosterMergeConflict(el.dataset.rosterJuntar, el);
    if ((el = e.target.closest('[data-roster-nao-e]'))) return rosterDismissConflict(el.dataset.rosterNaoE, el);
    if ((el = e.target.closest('[data-editar-ficha-link]'))){
      const link = (STUDENT_VIEW.links || []).find(l => String(l.id) === String(el.dataset.editarFichaLink));
      if (!link || rosterToggleOff(el) || ROSTER.abrindo) return;
      ROSTER.abrindo = true;   // dois cliques seguidos não criam duas fichas
      try { await rosterOpenForLink(link, rosterBtn('data-editar-ficha-link', link.id)); } finally { ROSTER.abrindo = false; }
    }
  });
  wrap.addEventListener('input', (e) => {
    if (e.target.matches('[data-busca-aluno]') && STUDENT_VIEW.aba && STUDENT_VIEW.aba !== 'conta'){
      const box = wrap.querySelector('[data-roster-corpo]'); if (box) box.innerHTML = rosterTableHTML(STUDENT_VIEW.aba, e.target.value);
    }
  });
}

// Abre a aba Alunos já com a ficha aberta no botão dela, ou em janela se não houver botão, como na ficha de turma (atalho do Banco de Revisão).
async function rosterOpenFromElsewhere(id){
  if (typeof switchTeacherPanelSection === 'function') switchTeacherPanelSection('students');
  // Espera a aba Alunos terminar de carregar (ela também carrega as fichas).
  for (let i = 0; i < 60 && !(studentViewWrap() && studentViewWrap().querySelector('[data-tsu="geral"]')); i++) await new Promise(r => setTimeout(r, 100));
  if (!ROSTER.loaded) await rosterLoad();
  const f = ROSTER.list.find(x => x.id === id);
  if (!f) return rosterOpenForm(null, rosterBtn('data-novo-aluno'));
  const aba = f.status === 'arquivado' ? 'ex' : !f.linked_student_id && !f.classroom_id ? 'semconta' : null;
  const link = !aba && (STUDENT_VIEW.links || []).find(l => l.student_id === f.linked_student_id && l.language_app_key === f.language_app_key);
  let onde = null;
  if (aba){ rosterShowTab(aba); onde = rosterBtn('data-roster-editar', f.id); }
  else if (link){
    onde = rosterBtn('data-editar-ficha-link', link.id);
    openStudentFicha(link.id);   // a página do aluno segue carregando os blocos; basta o cabeçalho
    for (let i = 0; i < 60 && !onde(); i++) await new Promise(r => setTimeout(r, 100));
  }
  rosterOpenForm(f, onde);
}
