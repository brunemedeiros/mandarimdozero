// Modo aula do Banco de Revisão (tela cheia, a tela da professora). Migrations 081 a 083.
// Cada resposta (Errei, Difícil, Bom, Fácil: FSRS, o mesmo do site) vira uma linha em review_bank_reviews e atualiza o agendamento do item
// (nível, próxima data, último resultado), que serve para montar o próximo Récap. Se o aluno tem conta vinculada e o
// item virou cartão, o app dele aplica a nota no FSRS (shared/review-bank-student.js). Sem conta: só fica o registro.
// Depende de shared/review-bank.js (RB, rbt, rbH, helpers) e shared/review-bank-model.js.

const RBC = { open: false, sid: null, mode: 'recap', slides: [], idx: 0, shown: false, results: {}, reasonFor: null, drawer: false, done: false, busy: false, editing: false, cat: 'tudo', more: false, anim: null };

function rbcItemsFor(s, mode){
  const items = (RB.itemsBy[s.id] || []).filter(i => i.status === 'aprovado');
  if (mode === 'recap'){
    const rc = RB.recapBy[s.id];
    return rc ? (rc.item_ids || []).map(id => items.find(x => x.id === id)).filter(Boolean) : [];
  }
  if (mode === 'ultima'){
    const last = items.map(i => i.class_date).filter(Boolean).sort().pop();
    return last ? items.filter(i => i.class_date === last) : [];
  }
  return rbErrosItems(items, RB.reviewsBy[s.id] || [], 30);
}

// Quantos itens cada modo teria (decisão da autora, 2026-12-04: Récap / Última aula / Erros mostram o número e
// ficam desativados com 0, em vez de abrir uma tela vazia). Récap ainda não gerado conta o que rbcEnsureRecap geraria.
const RBC_MODES = ['recap', 'ultima', 'erros'];
function rbcModeCount(s, mode){
  if (mode === 'recap' && !RB.recapBy[s.id]){
    const items = (RB.itemsBy[s.id] || []).filter(i => i.status === 'aprovado');
    return items.length ? rbSelectRecap(RB.itemsBy[s.id] || [], rbNextLesson(s)).length : 0;
  }
  return rbcItemsFor(s, mode).length;
}
// Primeiro modo com itens (o pedido primeiro); null = nenhum. Usado ao abrir e ao trocar de aluno na gaveta.
function rbcFirstModeWithItems(s, wanted){
  const order = [wanted].concat(RBC_MODES.filter(m => m !== wanted));
  return order.find(m => rbcModeCount(s, m) > 0) || null;
}

// Filtro por categoria dentro de qualquer aba (Récap, Última aula, Erros).
function rbcFilterCat(list){ return RBC.cat === 'tudo' ? list : list.filter(i => rbItemCategory(i) === RBC.cat); }

async function rbcEnsureRecap(s){
  if (RB.recapBy[s.id]) return;
  const date = rbNextLesson(s), pick = rbSelectRecap(RB.itemsBy[s.id] || [], date);
  if (!pick.length) return;
  const { data } = await supabaseClient.from('review_bank_recaps').upsert({ teacher_id: CURRENT_USER.id, bank_student_id: s.id, language_app_key: s.language_app_key, class_date: date, item_ids: pick.map(i => i.id), student_id: s.linked_student_id || null }, { onConflict: 'bank_student_id,class_date' }).select().maybeSingle();
  if (data) RB.recapBy[s.id] = data;
}

async function openReviewBankClass(studentId, mode){
  RBC.open = true; RBC.drawer = false; RBC.editing = false;
  rbcFlush();
  await rbcLoadStudent(studentId, mode || 'recap');
  if (!document.getElementById('rb-class')){
    const el = document.createElement('div'); el.id = 'rb-class'; el.className = 'rb-class'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', rbt('openClass'));
    document.body.appendChild(el);
    el.addEventListener('click', rbcClick);
    document.addEventListener('keydown', rbcKey);
    document.body.style.overflow = 'hidden';
  }
  rbcRender();
}

async function rbcLoadStudent(sid, mode){
  const s = rbStudentById(sid); if (!s) return;
  if (!RB.itemsBy[sid]) await rbLoadStudentData(sid);
  mode = rbcFirstModeWithItems(s, mode) || mode;
  if (mode === 'recap') await rbcEnsureRecap(s);
  if (sid !== RBC.sid || mode !== RBC.mode) RBC.cat = 'tudo';
  Object.assign(RBC, { sid, mode, slides: rbcFilterCat(rbcItemsFor(s, mode)), idx: 0, shown: false, results: {}, reasonFor: null, done: false, more: false });
}

function rbcClose(force){
  if (force !== true && rbcPendAsk()) return;
  RBC.open = false;
  const el = document.getElementById('rb-class'); if (el) el.remove();
  document.removeEventListener('keydown', rbcKey);
  document.body.style.overflow = '';
  try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {}
  if (typeof rbRender === 'function' && document.getElementById('admin-reviewbank-content')) rbRender();
}

function rbcRender(){
  const el = document.getElementById('rb-class'); if (!el) return;
  const s = rbStudentById(RBC.sid); if (!s) return;
  const modes = RBC_MODES;
  const bar = `<div class="rb-class-bar">
    <button class="rb-ico" data-c="drawer" aria-label="${rbH(rbt('chooseStudent'))}" aria-expanded="${RBC.drawer}">☰</button>
    <span class="rb-class-who">${rbH(s.name)} <b>· ${rbH(rbt('openClass'))}</b></span>${rbcPendHTML()}<span class="rb-sp"></span>
    <div class="rb-modes" role="group" aria-label="${rbH(rbt('modesAria'))}">${modes.map(m => { const n = rbcModeCount(s, m); return `<button data-c="mode" data-m="${m}" aria-pressed="${RBC.mode === m}"${n || RBC.mode === m ? '' : ' disabled'}>${rbH(rbt('mode.' + m))} (${n})</button>`; }).join('')}</div>
    <button class="rb-ico" data-c="fs" aria-label="${rbH(rbt('fullscreen'))}">⛶</button>
    <button class="rb-ico" data-c="close" aria-label="${rbH(rbt('backToPanel'))}">✕</button></div>`;
  const all = rbcItemsFor(s, RBC.mode);
  const chips = all.length ? `<div class="rb-cats" role="group" aria-label="${rbH(rbt('catAria'))}">${['tudo'].concat(RB_CATEGORIES).map(k => { const n = k === 'tudo' ? all.length : all.filter(i => rbItemCategory(i) === k).length; return (k === 'tudo' || n) ? `<button data-c="cat" data-k="${k}" aria-pressed="${RBC.cat === k}">${rbH(rbt('cat.' + k))} (${n})</button>` : ''; }).join('')}</div>` : '';
  const waitIds = rbcPendWaiting() ? rbcPendItemIds() : new Set();
  const dots = RBC.slides.length ? `<div class="rb-dots">${RBC.slides.map((it, k) => `<span data-id="${rbH(it.id)}" class="rb-dot ${waitIds.has(it.id) ? 'is-wait ' : ''}${k === RBC.idx && !RBC.done ? 'is-cur' : (RBC.results[it.id] ? 'is-' + ({ acertou: 'ok', ajuda: 'help', errou: 'bad' }[RBC.results[it.id].outcome]) : '')}"></span>`).join('')}</div>` : '';
  el.innerHTML = bar + chips + dots + `<main class="rb-stage" aria-live="polite">${rbcStageHTML(s)}</main>` + (RBC.drawer ? rbcDrawerHTML() : '') + (RBC.editing ? rbcEditHTML() : '');
  RBC.anim = null; // a animação vale só para o desenho logo depois do gesto (abrir a gaveta ou Editar não repete)
}

function rbcStageHTML(s){
  if (!RBC.slides.length) return `<div class="rb-hidden">${rbH(rbt('classEmpty.' + RBC.mode))}</div>`;
  if (RBC.done) return rbcEndHTML();
  const it = RBC.slides[RBC.idx], p = rbPromptText(it, rbPromptLabels());
  const q = `<div class="rb-sq${p.wrong ? ' is-wrong' : ''}">${p.prefix ? `<span class="rb-pre">${rbH(p.prefix)}</span>` : ''}${p.wrong ? '✕ ' : ''}${rbH(p.text)}</div>${p.hint ? `<div class="rb-sh">${rbH(p.hint)}</div>` : ''}`;
  let ctrl;
  if (RBC.reasonFor === it.id){
    ctrl = `<div class="rb-reasons"><h3 class="rb-h">${rbH(rbt('whyMissed'))}</h3><div class="chips">${(RB_REASONS_BY_TYPE[it.item_type] || RB_REASONS_BY_TYPE.vocabulario).map((r, k) => `<button data-c="reason" data-r="${r}">${k + 1} · ${rbH(rbt('reason.' + r))}</button>`).join('')}<button class="is-none" data-c="reason" data-r="">${rbH(rbt('noReason'))}</button></div></div>`;
  } else if (RBC.shown){
    const pv = rbGradePreviews(it), GB = [['again', 'is-bad'], ['hard', 'is-help'], ['good', 'is-good'], ['easy', 'is-ok']];
    ctrl = `<div class="rb-ctrl">${GB.map((g, k) => `<button class="rb-big ${g[1]}" data-c="ans" data-g="${k}"><span class="rb-kbd" aria-hidden="true">${k + 1}</span>${rbH(t('review.grade.' + g[0]))}<small>${rbH(formatReviewInterval(pv[k]))}</small></button>`).join('')}</div>`;
  } else {
    ctrl = `<div class="rb-ctrl"><button class="rb-big is-blue" data-c="show">${rbH(rbt('showAnswer'))}</button><button class="rb-big" data-c="skip">${rbH(rbt('skip'))}</button></div>`;
  }
  // Movimento (autora, 2026-12-12): "Mostrar resposta" só faz a resposta surgir; a nota faz o cartão girar (rbcGiroSai).
  const giro = RBC.anim === 'chega' ? ' mov-giro-chega' : (RBC.anim === 'revela' ? ' mov-revela' : '');
  if (RBC.anim === 'revela') ctrl = ctrl.replace('class="rb-ctrl"', 'class="rb-ctrl mov-revela"');
  return `<div class="rb-kind"><span class="rb-tag">${rbH(rbt('type.' + it.item_type))}</span>${it.class_date ? `<span>${rbH(rbt('classOf', { d: rbDateFmt(it.class_date) }))}</span>` : ''}<span>${RBC.idx + 1} / ${RBC.slides.length}</span><button class="rb-btn rb-edit-open" data-c="edit">${rbH(rbt('edit'))}</button></div>
    <div class="rb-slide${giro}">${q}${RBC.shown ? `<div class="rb-sa">${rbcAnswerHTML(it)}</div>${it.explanation ? `<div class="rb-sn">${rbcNoteHTML(it)}</div>` : ''}` : `<div class="rb-hidden">${rbH(rbt('answerHidden'))}</div>`}</div>
    ${ctrl}<div class="rb-keys">${rbH(rbt('keys'))}</div>
    ${rbHasTarget(s) ? '' : `<div class="rb-keys">${rbH(rbt('classNoAccount'))}</div>`}`;
}

// Decisões da autora (2026-12-01): o Modo aula NÃO ganha o painel de resposta (a resposta grande é melhor para projetar),
// mas traz duas peças dele. 1) Erro corrigido: na resposta certa, as letras que mudaram em relação à forma errada ficam
// marcadas (.rb-fix), para a correção esperada saltar aos olhos ("allé" -> "allé[e]"). 2) A explicação com o idioma
// estudado colorido (automático pelas palavras da resposta + {chaves}), como a fala do painel.
function rbcAnswerHTML(it){
  const ans = String(it.answer == null ? '' : it.answer), wrong = String(it.wrong_form == null ? '' : it.wrong_form);
  if (it.item_type !== 'erro' || !wrong || typeof alinharLetras !== 'function') return rbH(ans);
  const ops = alinharLetras(ans, wrong).ops; // ops sobre as letras da resposta: same, sub (trocada), extra (nova), missing
  let html = '', run = '';
  const flush = () => { if (run){ html += `<mark class="rb-fix">${rbH(run)}</mark>`; run = ''; } };
  ops.forEach(o => { if (o.t === 'missing') return; if (o.t === 'same'){ flush(); html += rbH(o.a); } else run += o.a; });
  flush();
  return html;
}
function rbcNoteHTML(it){
  const note = String(it.explanation == null ? '' : it.explanation);
  if (typeof painelRespostaRico !== 'function') return rbH(note);
  const auto = typeof painelRespostaMarcarAuto === 'function' ? painelRespostaMarcarAuto(note, [it.answer, it.wrong_form].join(' ')) : note;
  return painelRespostaRico(auto);
}

// Janela de edição durante a aula: corrige o item (vale para todos) ou corta, sem sair da aula.
function rbcEditHTML(){
  const it = RBC.slides[RBC.idx]; if (!it) return '';
  const delivered = !!it.teacher_flashcard_id;
  return `<div class="rb-cedit-veil" data-c="edit-veil"><div class="rb-cedit" role="dialog" aria-modal="true" aria-label="${rbH(rbt('editTitle'))}" data-id="${rbH(it.id)}">
    <h3 class="rb-h">${rbH(rbt('editTitle'))}</h3>
    <label>${rbH(rbt('fQuestion'))}<textarea rows="2" data-e="question">${rbH(it.question)}</textarea></label>
    <label>${rbH(rbt('fAnswer'))}<textarea rows="2" data-e="answer">${rbH(it.answer)}</textarea></label>
    <label>${rbH(rbt('fObservation'))}<textarea rows="2" data-e="explanation">${rbH(it.explanation || '')}</textarea></label>
    ${delivered ? `<label class="rb-check" style="flex-direction:row;align-items:center;gap:6px;"><input type="checkbox" data-e="reset"> ${rbH(rbt('fReset'))}</label><p class="rb-hint">${rbH(rbt('fResetHint'))}</p>` : ''}
    <div class="rb-cedit-actions"><button class="rb-btn rb-btn-blue" data-c="edit-save">${rbH(rbt('save'))}</button><button class="rb-btn" data-c="edit-cancel">${rbH(rbt('cancel'))}</button><span class="rb-meta" id="rb-cedit-msg" role="status" aria-live="polite"></span></div>
    <div class="rb-cedit-cutbox"><span class="rb-meta">${rbH(rbt('cutWarnAll'))}</span><button class="rb-btn rb-btn-cut" data-c="edit-cut">${rbH(rbt('cutThis'))}</button></div></div></div>`;
}
async function rbcEditSave(){
  const it = RBC.slides[RBC.idx], box = document.querySelector('.rb-cedit'), msg = document.getElementById('rb-cedit-msg');
  if (!it || !box) return;
  const g = k => { const e = box.querySelector('[data-e=' + k + ']'); return e ? (e.type === 'checkbox' ? e.checked : e.value.trim()) : ''; };
  const cols = { question: g('question'), answer: g('answer'), explanation: g('explanation') || null, updated_at: new Date().toISOString() };
  if (!cols.question || !cols.answer){ if (msg) msg.textContent = rbt('missing', { f: [!cols.question ? rbt('field.question') : '', !cols.answer ? rbt('field.answer') : ''].filter(Boolean).join(', ') }); return; }
  const { data, error } = await supabaseClient.from('review_bank_items').update(cols).eq('id', it.id).select().maybeSingle();
  if (error){ if (msg) msg.textContent = rbt('error') + ' ' + rbErrMsg(error); return; }
  Object.assign(it, data || cols);
  const s = rbStudentById(it.bank_student_id);
  if (it.teacher_flashcard_id){ const sync = await rbSyncDeliveredCard(it, s, !!g('reset')); if (!sync.ok) showToast(rbt('error') + ' ' + sync.error); }
  RBC.editing = false; rbcRender(); showToast(rbt('saved'));
}
async function rbcEditCut(){
  const it = RBC.slides[RBC.idx]; if (!it) return;
  const prevStatus = it.status, pos = RBC.idx, sid = RBC.sid, mode = RBC.mode, cat = RBC.cat;
  const { error } = await supabaseClient.rpc('set_review_bank_item_status', { p_item_id: it.id, p_status: 'cortado' });
  if (error){ showToast(rbt('error') + ' ' + rbErrMsg(error)); return; }
  it.status = 'cortado';
  RBC.slides.splice(RBC.idx, 1); RBC.editing = false; RBC.shown = false;
  if (RBC.idx >= RBC.slides.length) RBC.done = true;
  rbcRender();
  // Desfazer (2026-12-10): o item volta para o mesmo lugar da sessão, se o Modo aula ainda estiver aberto.
  showToast(rbt('cutDone'), { action: { label: rbt('undo'), onClick: () => rbUndoCut(it, prevStatus, async () => {
    // P-133: só volta aos slides se a sessão ainda for a mesma (mesmo aluno, modo e categoria); senão a professora trocou de
    // aluno ou de modo, e o item do aluno A não pode entrar nos slides do aluno B: só recarrega a lista.
    if (!RBC.open || RBC.sid !== sid || RBC.sid !== it.bank_student_id || RBC.mode !== mode || RBC.cat !== cat){ await rbReloadCur(); if (RBC.open) rbcRender(); else rbRender(); return; }
    if (!RBC.slides.includes(it)){ RBC.slides.splice(Math.min(pos, RBC.slides.length), 0, it); RBC.idx = Math.min(pos, RBC.slides.length - 1); RBC.done = false; RBC.shown = false; }
    rbcRender();
  }) } });
}

// "Mais 5": só o que já venceu e não entrou na sessão (nunca adianta). Respeita o filtro de categoria.
function rbcMoreItems(){
  const s = rbStudentById(RBC.sid); if (!s) return [];
  const seen = RBC.slides.map(i => i.id);
  const pool = (RB.itemsBy[s.id] || []).filter(i => RBC.cat === 'tudo' || rbItemCategory(i) === RBC.cat); // categoria ANTES do limite (P-063)
  return rbSelectMore(pool, rbNextLesson(s), seen, RB_MORE_SIZE);
}
function rbcMore(){
  const add = rbcMoreItems(); if (!add.length) return;
  RBC.slides = RBC.slides.concat(add); RBC.idx = RBC.slides.length - add.length; RBC.shown = false; RBC.reasonFor = null; RBC.done = false; rbcRender();
}

function rbcEndHTML(){
  const res = Object.values(RBC.results), ok = res.filter(r => r.outcome === 'acertou').length, wrong = RBC.slides.filter(i => RBC.results[i.id] && RBC.results[i.id].outcome === 'errou');
  const help = RBC.slides.filter(i => RBC.results[i.id] && RBC.results[i.id].outcome === 'ajuda');
  const moreN = rbcMoreItems().length;
  const list = (arr, title) => arr.length ? `<h3 class="rb-h">${rbH(title)}</h3>${arr.map(i => `<div class="rb-enditem"><span class="rb-q">${i.wrong_form ? '✕ ' + rbH(i.wrong_form) : rbH(i.question)}</span><br><span class="rb-a" style="font-size:18px;">${rbH(i.answer)}</span>${RBC.results[i.id].reason ? ` <span class="rb-meta">· ${rbH(rbt('reason.' + RBC.results[i.id].reason))}</span>` : ''}</div>`).join('')}` : '';
  return `<div class="rb-end"><div class="rb-kind">${rbH(rbt('endTitle'))}</div><div class="rb-score">${ok}/${RBC.slides.length}</div>${rbcPendEndHTML()}<div>${rbH(ok === RBC.slides.length ? rbt('endAll') : rbt('endSome', { n: wrong.length + help.length }))}</div>
    <div class="rb-endlist">${list(wrong, rbt('endMissed'))}${list(help, rbt('endHelped'))}</div>
    ${moreN ? `<div class="rb-meta rb-more-hint">${rbH(rbt('endMoreHint'))}</div>` : ''}<div class="rb-ctrl">${moreN ? `<button class="rb-big is-blue" data-c="more">${rbH(rbt('endMore', { n: moreN }))}</button>` : ''}${wrong.length ? `<button class="rb-big is-blue" data-c="redo">${rbH(rbt('endRedo'))}</button>` : ''}<button class="rb-big" data-c="close">${rbH(rbt('backToPanel'))}</button></div></div>`;
}

function rbcDrawerHTML(){
  const list = RB.students.filter(s => s.status !== 'arquivado').sort((a, b) => a.name.localeCompare(b.name));
  return `<div class="rb-veil" data-c="drawer"></div><nav class="rb-drawer" aria-label="${rbH(rbt('studentsAria'))}"><h3 class="rb-h">${rbH(rbt('chooseStudent'))}</h3>${list.map(s => `<button class="rb-dst" data-c="student" data-id="${rbH(s.id)}" aria-current="${s.id === RBC.sid}"><span>${rbH(s.name)}</span><span class="rb-meta">${rbH((RB_LANG_SHORT[s.language_app_key] || '').toUpperCase())}</span></button>`).join('')}</nav>`;
}

// Mesmo FSRS do site (Revisão e Aluno > Revisão): a nota 0..3 da professora vira o estado de memória do item (112).
// A nota nunca se perde (decisão da autora, 2026-12-28, opção A de docs/banco-revisao-modo-aula-falha-plano.md): ela entra numa
// fila neste aparelho (localStorage, por professora), vale na tela na hora e é enviada em seguida; se a gravação falhar (sem
// internet, servidor fora), fica na fila e é reenviada sozinha (internet de volta, a cada 20 s, ao voltar para a aba, ao abrir o
// Modo aula). Sem repetir: o id da linha do histórico nasce aqui e o reenvio usa upsert com ignoreDuplicates; o item recebe
// valores absolutos (reenviar dá o mesmo resultado). Histórico e item são marcados como feitos separadamente, e as notas vão na ordem.
async function rbcSave(item, grade, reason){
  const s = rbStudentById(item.bank_student_id), today = todayStr();
  const sched = rbApplyGrade(item, grade, Date.now()), outcome = sched.outcome;
  const id = rbcNewId();
  const rec = { id, item_id: item.id, teacher_id: CURRENT_USER.id, bank_student_id: item.bank_student_id, student_id: s.linked_student_id || null, language_app_key: s.language_app_key, outcome, reason: reason || null, source: 'modo_aula', mode: RBC.mode, review_date: today };
  const cols = { level: sched.level, due_date: sched.due_date, last_result: outcome, last_review_date: today };
  rbcPendAdd({ id, item_id: item.id, sid: item.bank_student_id, rec, grade, cols, fsrs: sched.fsrs, h: 0, i: 0, tries: 0, at: Date.now() });
  Object.assign(item, cols, { fsrs: sched.fsrs, last_source: 'aula' });
  (RB.reviewsBy[s.id] = RB.reviewsBy[s.id] || []).unshift(Object.assign({ grade, via: 'aula', created_at: new Date().toISOString() }, rec));
  // Espera o envio só um pouco: com internet a nota sai antes do giro; sem internet a aula segue e o selo aparece.
  await Promise.race([rbcFlush(), new Promise(r => setTimeout(r, RBC_PEND_WAIT_MS))]);
  rbcPendPaint();
}

// ---------- Fila de notas do Modo aula ----------
const RBC_PEND_KEY = 'rbc-notas-pendentes', RBC_PEND_WAIT_MS = 2500, RBC_PEND_EVERY_MS = 20000;
const RBC_PEND_FATAL = ['23502', '23514', '22P02', '42501']; // erro que repetir não resolve (depois de 3 tentativas, desiste com aviso)
let rbcPendMem = {}, rbcFlushing = null, rbcPendShown = false, rbcSavedTimer = null;
function rbcNewId(){
  try { if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID(); } catch (e) {}
  const h = () => Math.floor(Math.random() * 65536).toString(16).padStart(4, '0');
  return h() + h() + '-' + h() + '-4' + h().slice(1) + '-' + (8 + Math.floor(Math.random() * 4)).toString(16) + h().slice(1) + '-' + h() + h() + h();
}
function rbcPendKey(){ return RBC_PEND_KEY + ':' + ((typeof CURRENT_USER !== 'undefined' && CURRENT_USER && CURRENT_USER.id) || ''); }
function rbcPendRead(){
  const k = rbcPendKey();
  try { const raw = localStorage.getItem(k); if (raw !== null){ const v = JSON.parse(raw); return Array.isArray(v) ? v : []; } } catch (e) {}
  return (rbcPendMem[k] || []).slice();
}
function rbcPendWrite(list){
  const k = rbcPendKey(); rbcPendMem[k] = list.slice();
  try { if (list.length) localStorage.setItem(k, JSON.stringify(list)); else localStorage.removeItem(k); } catch (e) {}
}
function rbcPendAdd(entry){ const list = rbcPendRead(); list.push(entry); rbcPendWrite(list); }
// Marca uma parte (h = histórico, i = item) de uma nota como feita, relendo a fila (outra nota pode ter entrado no meio).
function rbcPendMark(id, patch){ const list = rbcPendRead(), e = list.find(x => x.id === id); if (e) Object.assign(e, patch); rbcPendWrite(list.filter(x => !(x.h && x.i))); }
function rbcPendCount(){ return rbcPendRead().length; }
function rbcPendItemIds(){ return new Set(rbcPendRead().map(e => e.item_id)); }

const rbcIsColErr = (err) => /column|schema cache|42703|PGRST204/i.test(String(err.message || '') + String(err.code || ''));
// 'ok' | 'retry' | 'drop' (desiste com aviso) | 'gone' (item apagado: desiste sem aviso)
async function rbcSendPart(e, part){
  const run = (full) => part === 'h'
    ? supabaseClient.from('review_bank_reviews').upsert(full ? Object.assign({ grade: e.grade, via: 'aula' }, e.rec) : e.rec, { onConflict: 'id', ignoreDuplicates: true })
    : supabaseClient.from('review_bank_items').update(full ? Object.assign({ fsrs: e.fsrs, last_source: 'aula' }, e.cols) : e.cols).eq('id', e.item_id);
  let r;
  try { r = await run(true); if (r && r.error && rbcIsColErr(r.error)) r = await run(false); } // banco sem a 112: formato antigo
  catch (err) { r = { error: { message: String(err && err.message || err) } }; }
  const err = r && r.error; if (!err) return 'ok';
  if (String(err.code) === '23503') return 'gone';   // o item foi apagado: a nota não tem mais onde ficar
  if (RBC_PEND_FATAL.includes(String(err.code)) && (e.tries || 0) >= 2) return 'drop';
  return 'retry';
}
async function rbcFlushPass(){
  const list = rbcPendRead();
  for (const e of list){
    for (const part of ['h', 'i']){
      if (e[part]) continue;
      const res = await rbcSendPart(e, part);
      if (res === 'retry'){ rbcPendMark(e.id, { tries: (e.tries || 0) + 1 }); return false; } // para aqui: as notas seguintes esperam (ordem)
      if (res === 'drop' || res === 'gone'){
        rbcPendMark(e.id, { h: 1, i: 1 });
        console.error('Modo aula: nota descartada', res, e);
        if (res === 'drop') try { showToast(rbt('pendDropped')); } catch (x) {}
        break;
      }
      rbcPendMark(e.id, { [part]: 1 });
    }
  }
  return true;
}
function rbcFlush(){
  if (rbcFlushing) return rbcFlushing;
  if (typeof supabaseClient === 'undefined' || !supabaseClient || !rbcPendCount()) return Promise.resolve();
  rbcFlushing = (async () => {
    // Uma nota pode entrar enquanto a fila é enviada: repete até esvaziar (ou até uma falha).
    for (let n = 0; n < 50 && rbcPendCount(); n++){ if (!(await rbcFlushPass())) break; }
  })().catch(err => console.error('rbcFlush:', err)).finally(() => { rbcFlushing = null; rbcPendPaint(); });
  return rbcFlushing;
}

// Selo do topo: só aparece quando uma nota falhou (com internet a nota sai sem a professora ver nada); vira "Tudo salvo" por 3 s.
const RBC_CLOUD = '<svg class="rbc-pend-ico" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path fill="currentColor" d="M7 19a5 5 0 0 1-.6-9.96A6.5 6.5 0 0 1 18.8 9.5 4.75 4.75 0 0 1 18 19H7z"/></svg>';
function rbcPendWaiting(){ const list = rbcPendRead(); return list.some(e => (e.tries || 0) > 0) ? list.length : 0; }
function rbcPendText(n){ return n === 1 ? rbt('pendOne') : rbt('pendMany', { n }); }
function rbcPendHTML(){
  const n = rbcPendWaiting();
  if (n){ rbcPendShown = true; return `<span class="rbc-pend" role="status">${RBC_CLOUD}<span>${rbH(rbcPendText(n))}</span></span>`; }
  if (rbcSavedTimer) return `<span class="rbc-pend is-ok" role="status">${rbH(rbt('pendSaved'))}</span>`;
  return '<span class="rbc-pend" role="status" hidden></span>';
}
function rbcPendEndHTML(){
  const n = rbcPendWaiting(); if (!n) return '';
  return `<div class="rbc-pend-end">${RBC_CLOUD}<span>${rbH(n === 1 ? rbt('pendEndOne') : rbt('pendEndMany', { n }))}</span><button class="rb-big is-blue" data-c="pend-retry">${rbH(rbt('pendRetry'))}</button></div>`;
}
function rbcPendPaint(){
  const root = document.getElementById('rb-class'); if (!root) return;
  if (rbcPendShown && !rbcPendWaiting() && !rbcPendCount()){
    rbcPendShown = false; clearTimeout(rbcSavedTimer);
    rbcSavedTimer = setTimeout(() => { rbcSavedTimer = null; rbcPendPaint(); }, 3000);
  }
  const pill = root.querySelector('.rbc-pend');
  if (pill){ const tmp = document.createElement('div'); tmp.innerHTML = rbcPendHTML(); pill.replaceWith(tmp.firstChild); }
  const ids = rbcPendWaiting() ? rbcPendItemIds() : new Set();
  root.querySelectorAll('.rb-dot[data-id]').forEach(d => d.classList.toggle('is-wait', ids.has(d.dataset.id)));
  const end = root.querySelector('.rbc-pend-end'), endNew = rbcPendEndHTML();
  if (end && !endNew) end.remove();
  else if (end){ const tmp = document.createElement('div'); tmp.innerHTML = endNew; end.replaceWith(tmp.firstChild); }
  else if (endNew && RBC.done){ const sc = root.querySelector('.rb-end .rb-score'); if (sc) sc.insertAdjacentHTML('afterend', endNew); }
  const dlg = root.querySelector('.rbc-pend-dlg');
  if (dlg){ if (!rbcPendCount()) rbcClose(true); else dlg.outerHTML = rbcPendDialogHTML(); }
}
// Fechar com nota na fila: a janela explica e oferece tentar agora (sem fila: fecha direto).
function rbcPendDialogHTML(){
  const n = rbcPendCount();
  return `<div class="rbc-pend-dlg" role="alertdialog" aria-modal="true" aria-labelledby="rbc-pend-t"><div class="rbc-pend-box">
    <h3 id="rbc-pend-t">${rbH(n === 1 ? rbt('pendCloseTitleOne') : rbt('pendCloseTitleMany', { n }))}</h3>
    <p>${rbH(n === 1 ? rbt('pendCloseTextOne') : rbt('pendCloseTextMany'))}</p>
    <div class="rbc-pend-row"><button class="rb-big is-blue" data-c="pend-retry" id="rbc-pend-retry">${rbH(rbt('pendCloseRetry'))}</button><button class="rb-big" data-c="pend-close">${rbH(rbt('pendCloseAnyway'))}</button></div></div></div>`;
}
function rbcPendAsk(){
  const root = document.getElementById('rb-class'); if (!root) return false;
  if (!rbcPendCount()) return false;
  if (!root.querySelector('.rbc-pend-dlg')){ root.insertAdjacentHTML('beforeend', rbcPendDialogHTML()); const b = root.querySelector('#rbc-pend-retry'); if (b) b.focus(); }
  return true;
}
async function rbcPendRetryNow(btn){ if (btn) btn.disabled = true; await rbcFlush(); rbcPendPaint(); const b = document.querySelector('#rb-class [data-c="pend-retry"]'); if (b) b.disabled = false; }
(function rbcPendWatch(){
  if (typeof window === 'undefined' || !window.addEventListener) return;
  const go = () => { if (rbcPendCount()) rbcFlush(); };
  window.addEventListener('online', go);
  if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') go(); });
  setInterval(go, RBC_PEND_EVERY_MS);
  setTimeout(go, 3000);
})();

async function rbcRecord(grade, reason){
  const it = RBC.slides[RBC.idx]; if (!it || RBC.busy) return;
  RBC.busy = true;
  RBC.results[it.id] = { outcome: rbGradeOutcome(grade), grade, reason: reason || null };
  RBC.reasonFor = null; RBC.shown = false;
  const giro = rbcGiroSai(); // o cartão vira enquanto a nota é gravada
  await rbcSave(it, grade, reason);
  await giro;
  RBC.busy = false;
  rbcAdvance(true);
}
// O cartão gira para fora (190 ms) e o próximo entra girando do outro lado (pedido da autora, 2026-12-12: "virar ao dar a
// nota apenas"). Pular não gira (não é nota). Menos movimento no aparelho: troca direto.
function rbcGiroSai(){
  const slide = document.querySelector('#rb-class .rb-slide');
  if (!slide || typeof movCalmo !== 'function' || movCalmo()) return Promise.resolve();
  const ctrl = document.querySelector('#rb-class .rb-ctrl, #rb-class .rb-reasons');
  if (ctrl) ctrl.classList.add('mov-escondido');
  slide.classList.remove('mov-giro-chega', 'mov-revela');
  slide.classList.add('mov-giro-sai');
  return new Promise(r => setTimeout(r, 190));
}
function rbcAdvance(girar){
  if (RBC.idx + 1 >= RBC.slides.length) RBC.done = true; else RBC.idx++;
  RBC.anim = girar && !RBC.done && typeof movCalmo === 'function' && !movCalmo() ? 'chega' : null;
  rbcRender();
}

async function rbcClick(e){
  const b = e.target.closest('[data-c]'); if (!b) return;
  const c = b.dataset.c;
  if (c === 'edit-veil'){ if (e.target === b){ RBC.editing = false; rbcRender(); } return; }
  if (c === 'edit'){ RBC.editing = true; rbcRender(); }
  else if (c === 'edit-cancel'){ RBC.editing = false; rbcRender(); }
  else if (c === 'edit-save'){ b.disabled = true; await rbcEditSave(); }
  else if (c === 'edit-cut'){ b.disabled = true; await rbcEditCut(); }
  else if (c === 'close') rbcClose();
  else if (c === 'pend-retry') await rbcPendRetryNow(b);
  else if (c === 'pend-close') rbcClose(true);
  else if (c === 'drawer'){ RBC.drawer = !RBC.drawer; rbcRender(); }
  else if (c === 'fs'){ try { const el = document.getElementById('rb-class'); if (document.fullscreenElement) document.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen(); } catch (err) {} }
  else if (c === 'mode'){ await rbcLoadStudent(RBC.sid, b.dataset.m); rbcRender(); }
  else if (c === 'cat'){ RBC.cat = b.dataset.k; const s = rbStudentById(RBC.sid); Object.assign(RBC, { slides: rbcFilterCat(rbcItemsFor(s, RBC.mode)), idx: 0, shown: false, results: {}, reasonFor: null, done: false, more: false }); rbcRender(); }
  else if (c === 'more'){ rbcMore(); }
  else if (c === 'student'){ RBC.drawer = false; await rbcLoadStudent(b.dataset.id, RBC.mode); rbcRender(); }
  else if (c === 'show'){ RBC.shown = true; RBC.anim = 'revela'; rbcRender(); }
  else if (c === 'skip'){ rbcAdvance(); }
  else if (c === 'ans'){ const g = Number(b.dataset.g); if (g === 0){ RBC.reasonFor = RBC.slides[RBC.idx].id; rbcRender(); } else rbcRecord(g); }
  else if (c === 'reason'){ rbcRecord(0, b.dataset.r || null); }
  else if (c === 'redo'){
    const wrong = RBC.slides.filter(i => RBC.results[i.id] && RBC.results[i.id].outcome === 'errou');
    Object.assign(RBC, { slides: wrong, idx: 0, shown: false, results: {}, reasonFor: null, done: false }); rbcRender();
  }
}

function rbcKey(e){
  if (!RBC.open) return;
  if (RBC.editing){ if (e.key === 'Escape'){ RBC.editing = false; rbcRender(); } return; }
  const pendDlg = document.querySelector('#rb-class .rbc-pend-dlg');
  if (pendDlg){ if (e.key === 'Escape'){ e.preventDefault(); pendDlg.remove(); } return; }
  const tag = (e.target && e.target.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
  if (e.key === 'Escape'){ if (RBC.drawer){ RBC.drawer = false; rbcRender(); } else rbcClose(); return; }
  if (RBC.done || !RBC.slides.length || RBC.busy) return;
  if (RBC.reasonFor){
    const n = Number(e.key), list = RB_REASONS_BY_TYPE[(RBC.slides[RBC.idx] || {}).item_type] || RB_REASONS_BY_TYPE.vocabulario;
    if (n >= 1 && n <= list.length){ e.preventDefault(); rbcRecord(0, list[n - 1]); }
    else if (e.key === '0'){ e.preventDefault(); rbcRecord(0, null); }
    return;
  }
  if (!RBC.shown){ if (e.key === ' ' || e.key === 'Enter'){ e.preventDefault(); RBC.shown = true; RBC.anim = 'revela'; rbcRender(); } return; }
  // Só os números (decisão da autora, 2026-11-13): setas e "h" deixaram de valer, igual à Revisão da aluna.
  if (e.key === '3'){ e.preventDefault(); rbcRecord(2); }
  else if (e.key === '1'){ e.preventDefault(); RBC.reasonFor = RBC.slides[RBC.idx].id; rbcRender(); }
  else if (e.key === '2'){ e.preventDefault(); rbcRecord(1); }
  else if (e.key === '4'){ e.preventDefault(); rbcRecord(3); }
}
