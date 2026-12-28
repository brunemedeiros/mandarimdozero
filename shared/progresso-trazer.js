// ---------- "Trazer meu progresso" (artifact do Banco de Revisão -> site) ----------
// Decisões da dona (2026-12-02, prévia aprovada em docs/banco-revisao-previa-trazer-progresso.html; estudo em
// docs/i18n/progresso-alunos-artifact-estudo.md, opção A): o aluno copia um código no artifact e cola aqui. O código leva só, por item já
// estudado, o identificador, a caixa (0, 1, 3, 7, 14 ou 30 dias), a próxima data e um carimbo do texto; nada de nome, e-mail ou frases.
// Regras: 1) cartão que já tem histórico no site nunca é alterado; 2) caixa 1 a 5 vira "já estudado" com a próxima data do artifact,
// caixa 0 fica como novo; 3) sem XP, sem sequência, sem conquistas; 4) tudo grátis; 5) o código vale por 60 dias e colar de novo não
// duplica nem desfaz nada. Peça comum (fr, zh, pt); textos em shared/i18n (pt-BR e en).
//
// Depende de: shared/auth.js (CURRENT_USER, supabaseClient), shared/review-bank-student.js (bankReviewTargetCard), STATE, saveState, APP_KEY,
// showToast, t, tp, escapeHTML.

const BANK_PROGRESS_PREFIX = 'PBP1.';
const BANK_PROGRESS_BOX_DAYS = [0, 1, 3, 7, 14, 30];
const BANK_PROGRESS_MAX_AGE_DAYS = 60;
const BANK_PROGRESS_DAY_MS = 86400000;

// Texto comparável: minúsculas, sem acento, só letras e números.
function bankProgressNorm(s){
  return String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9À-￿]+/g, '');
}
// Carimbo curto (FNV-1a 32 bits) da pergunta e da resposta normalizadas: serve de segunda chave quando o identificador não casa.
function bankProgressHash(question, answer){
  const s = bankProgressNorm(question) + '|' + bankProgressNorm(answer);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}

// Lê o código colado. { ok, entries:[{k,box,due,seen,h}] } ou { ok:false, error:'invalid'|'expired' }.
function bankProgressDecode(text, nowMs){
  const raw = String(text || '').replace(/\s+/g, '');
  if (!raw.startsWith(BANK_PROGRESS_PREFIX)) return { ok: false, error: 'invalid' };
  let obj;
  try {
    const b64 = raw.slice(BANK_PROGRESS_PREFIX.length).replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(b64 + '==='.slice((b64.length + 3) % 4));
    const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
    obj = JSON.parse(new TextDecoder().decode(bytes));
  } catch (e) { return { ok: false, error: 'invalid' }; }
  if (!obj || obj.v !== 1 || !Array.isArray(obj.e)) return { ok: false, error: 'invalid' };
  const now = nowMs || Date.now();
  if (typeof obj.t === 'number' && now - obj.t > BANK_PROGRESS_MAX_AGE_DAYS * BANK_PROGRESS_DAY_MS) return { ok: false, error: 'expired' };
  const entries = [];
  obj.e.forEach(r => {
    if (!Array.isArray(r) || typeof r[0] !== 'string') return;
    const box = Math.max(0, Math.min(5, parseInt(r[1], 10) || 0));
    entries.push({ k: r[0], box, due: /^\d{4}-\d{2}-\d{2}$/.test(r[2] || '') ? r[2] : '', seen: Math.max(0, parseInt(r[3], 10) || 0), h: typeof r[4] === 'string' ? r[4] : '' });
  });
  return { ok: true, entries };
}

// Casa o código com os cartões da aluna. bankItems = retorno da get_my_bank_item_keys; cards = STATE.cards.
// serverHistory (P-137) = Set dos ids de cartão que já têm histórico NO SERVIDOR (retorno do bankProgressReload); cartão com histórico na tela OU no servidor não é sobrescrito.
// { total, enter:[{card,entry}], learning, has, missing }
function bankProgressPlan(entries, bankItems, cards, serverHistory){
  const byKey = {}, byHash = {};
  (bankItems || []).forEach(b => {
    if (b.import_key) byKey[b.import_key] = b;
    byHash[bankProgressHash(b.question, b.answer)] = b;
  });
  const cardOf = id => (cards || []).find(c => c.origin === 'teacher' && String(c.rowId) === String(id) && !String(c.id).endsWith('-b')) || null;
  const plan = { total: (entries || []).length, enter: [], learning: 0, has: 0, missing: 0, matched: [] };
  const used = new Set();
  (entries || []).forEach(e => {
    const b = byKey[e.k] || (e.h && byHash[e.h]) || null;
    const card = b ? cardOf(b.teacher_flashcard_id) : null;
    if (!card || used.has(card.id)){ plan.missing += 1; return; }
    used.add(card.id);
    if (e.seen > 0) plan.matched.push({ card, seen: e.seen }); // 185: o estudo anterior conta mesmo quando o cartão já tinha histórico ou está na caixa 0
    // Histórico que veio só da AULA (cartão nascido com o progresso do item, migration 168): não é estudo no site; vale o mais recente.
    const seededOnly = !!card.bankSeed && typeof bankCardHasSiteHistory === 'function' && !bankCardHasSiteHistory(card);
    const onServer = !!(serverHistory && serverHistory.has(card.id));
    const hasHistory = onServer || (!seededOnly && ((card.reps || 0) > 0 || (card.state && card.state !== 'new') || !!card.lastReview));
    if (hasHistory){ plan.has += 1; return; }
    if (e.box < 1){ if (seededOnly) plan.has += 1; else plan.learning += 1; return; }
    if (seededOnly && !(bankProgressHomeLastReview(e) > (card.lastReview || 0))){ plan.has += 1; return; }
    plan.enter.push({ card, entry: e });
  });
  return plan;
}

// Última revisão em casa que a entrada do código representa (próxima data menos o intervalo da caixa), para comparar com a aula.
function bankProgressHomeLastReview(entry, nowMs){
  const days = BANK_PROGRESS_BOX_DAYS[entry.box] || 1;
  if (!entry.due) return (nowMs || Date.now()) - 0;
  const [y, m, d] = entry.due.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0).getTime() - days * BANK_PROGRESS_DAY_MS;
}

// Marca o cartão como "já estudado" (mesmo formato do rbItemFsrsCard). Não dá XP e não conta para sequência.
function bankProgressSeed(card, entry, nowMs){
  const days = BANK_PROGRESS_BOX_DAYS[entry.box] || 1;
  const noon = ds => { const [y, m, d] = ds.split('-').map(Number); return new Date(y, m - 1, d, 12, 0, 0).getTime(); };
  const due = entry.due ? noon(entry.due) : (nowMs || Date.now()) + days * BANK_PROGRESS_DAY_MS;
  Object.assign(card, { state: 'review', stability: days, difficulty: 5, lastReview: due - days * BANK_PROGRESS_DAY_MS, due, reps: entry.box, lapses: 0, fsrsReps: entry.box, fsrsLapses: 0, fsrsMigrated: true, interval: days });
  if (card.bankSeed) card.bankSeed = null; // o progresso de casa (mais recente) substituiu o que tinha vindo da aula
  return card;
}

// 185: manda ao Banco quantas vezes a aluna viu cada item ANTES de trazer (tabela própria; não vira resposta nem mexe no agendamento).
// P-190: só roda depois do clique em "Trazer" (a janela avisa que a professora vê esse número); a conferência sozinha nunca envia.
async function bankProgressSendSeen(plan){
  try {
    const items = ((plan && plan.matched) || []).filter(x => x.card && x.card.rowId != null).map(x => ({ card_id: Number(x.card.rowId), seen: x.seen }));
    if (!items.length || typeof supabaseClient === 'undefined') return 0;
    // P-197: a função aceita até 500 itens por chamada; o resto vai em lotes (colar de novo não soma, então repetir é seguro).
    let total = 0;
    for (let k = 0; k < items.length; k += 500){
      const { data, error } = await supabaseClient.rpc('log_my_bank_brought', { p_items: items.slice(k, k + 500) });
      if (error) break;
      total += data || 0;
    }
    return total;
  } catch (e) { return 0; }
}

// ---------- Tela ----------
function bankProgressStoreKey(){
  const uid = (typeof CURRENT_USER !== 'undefined' && CURRENT_USER && CURRENT_USER.id) || 'anon';
  return 'bankProgressImported:' + uid + ':' + (typeof APP_KEY !== 'undefined' ? APP_KEY : '');
}
function bankProgressImportedAt(){ try { return localStorage.getItem(bankProgressStoreKey()) || ''; } catch (e) { return ''; } }
function bankProgressMarkImported(){ try { localStorage.setItem(bankProgressStoreKey(), new Date().toISOString().slice(0, 10)); } catch (e) {} }

// Link sob a faixa dos cartões da professora (Aluno > Revisão). Nulo quando não há cartão da professora.
function buildBankProgressLink(){
  const hasTeacher = (STATE.cards || []).some(c => c.origin === 'teacher');
  if (!hasTeacher) return null;
  const el = document.createElement('p');
  el.id = 'class-import-link'; el.className = 'crb-import';
  const at = bankProgressImportedAt();
  const fmt = iso => { const [y, m, d] = iso.split('-'); return d + '/' + m; };
  el.innerHTML = `<button type="button" class="crb-import-btn">${escapeHTML(at ? t('progImp.linkDone', { d: fmt(at) }) : t('progImp.link'))}</button>`;
  el.querySelector('button').addEventListener('click', openBankProgressDialog);
  return el;
}

function closeBankProgressDialog(){
  const el = document.getElementById('bank-progress-dialog'); if (el) el.remove();
  document.removeEventListener('keydown', bankProgressKey);
}
function bankProgressKey(e){ if (e.key === 'Escape') closeBankProgressDialog(); }

function openBankProgressDialog(){
  closeBankProgressDialog();
  const el = document.createElement('div');
  el.id = 'bank-progress-dialog'; el.className = 'bpd-veil';
  el.innerHTML = `<div class="bpd" role="dialog" aria-modal="true" aria-labelledby="bpd-title"></div>`;
  el.addEventListener('click', e => { if (e.target === el) closeBankProgressDialog(); });
  document.body.appendChild(el);
  document.addEventListener('keydown', bankProgressKey);
  bankProgressStep1();
}
function bankProgressBox(){ return document.querySelector('#bank-progress-dialog .bpd'); }

function bankProgressStep1(msg){
  const box = bankProgressBox(); if (!box) return;
  box.innerHTML = `<h3 id="bpd-title">${escapeHTML(t('progImp.title'))}</h3><p>${escapeHTML(t('progImp.intro'))}</p>
    <textarea class="bpd-code" rows="3" spellcheck="false" aria-label="${escapeHTML(t('progImp.codeLabel'))}"></textarea>
    <div class="bpd-err" role="alert">${msg ? escapeHTML(msg) : ''}</div>
    <div class="bpd-actions"><button type="button" class="btn btn-primary" data-a="check">${escapeHTML(t('progImp.check'))}</button><button type="button" class="btn btn-secondary" data-a="close">${escapeHTML(t('progImp.cancel'))}</button></div>`;
  box.querySelector('[data-a="close"]').addEventListener('click', closeBankProgressDialog);
  box.querySelector('[data-a="check"]').addEventListener('click', async () => {
    const dec = bankProgressDecode(box.querySelector('.bpd-code').value);
    if (!dec.ok){ bankProgressStep1(t(dec.error === 'expired' ? 'progImp.errExpired' : 'progImp.errInvalid')); return; }
    if (!dec.entries.length){ bankProgressStep1(t('progImp.errEmpty')); return; }
    const btn = box.querySelector('[data-a="check"]'); btn.disabled = true;
    // P-075/P-137: a aba pode estar velha (estudo no celular depois que ela abriu): LÊ o progresso salvo ANTES de montar o plano, sem mexer no STATE.
    const serverHistory = await bankProgressReload();
    const { data, error } = await supabaseClient.rpc('get_my_bank_item_keys', { p_language_app_key: APP_KEY });
    if (!serverHistory || error || !Array.isArray(data)){ bankProgressStep1(t('progImp.errNetwork')); return; }
    bankProgressStep2(bankProgressPlan(dec.entries, data, STATE.cards, serverHistory), dec.entries, data);
  });
}

// P-137: só LÊ a linha de progress do servidor (não chama loadState e não toca no STATE, para não apagar resposta que ainda não foi salva).
// Devolve o Set dos ids de cartão com histórico no servidor (state diferente de new ou reps > 0), ou null se a leitura falhar.
async function bankProgressReload(){
  try {
    const { data, error } = await supabaseClient.from('progress').select('data').eq('user_id', CURRENT_USER.id).maybeSingle();
    if (error || !data || !data.data) return null;
    const key = progressBlockKey(data.data);
    let block = data.data[key];
    // P-173: a memória dos cartões da professora e próprios mora também em _lang[APP_KEY] (shared/lang-card-memory.js); o histórico do servidor
    // é a cópia de mais histórico entre _lang e os blocos do idioma, a mesma que o loadState usa. Sem isso, estudo feito em outro curso do idioma passava batido.
    if (typeof LangCardMemory !== 'undefined' && LangCardMemory.blockForLoad){
      try { block = LangCardMemory.blockForLoad(data.data, APP_KEY, key) || block; } catch (e) { /* fica com o bloco puro */ }
    }
    const set = new Set();
    ((block && block.cards) || []).forEach(c => {
      if (!c) return;
      // P-172: cartão que só tem o progresso vindo da AULA (bankSeed, sem estudo no site) não é "histórico do servidor": vale a regra seededOnly
      // do plano (o progresso de casa mais novo entra por cima).
      if (c.bankSeed && typeof bankCardHasSiteHistory === 'function' && !bankCardHasSiteHistory(c)) return;
      if ((c.state && c.state !== 'new') || (c.reps || 0) > 0) set.add(c.id);
    });
    return set;
  } catch (e) { return null; }
}

// Confere NO SERVIDOR que os cartões semeados foram gravados (o saveState não devolve resultado).
async function bankProgressVerifySaved(plan){
  try {
    const { data, error } = await supabaseClient.from('progress').select('data').eq('user_id', CURRENT_USER.id).maybeSingle();
    if (error || !data || !data.data) return false;
    const block = data.data[progressBlockKey(data.data)];
    const saved = new Map(((block && block.cards) || []).map(c => [c.id, c]));
    return plan.enter.every(x => { const c = saved.get(x.card.id); return !!c && c.state === 'review' && (c.reps || 0) > 0; });
  } catch (e) { return false; }
}

function bankProgressStep2(plan, entries, bankItems){
  const box = bankProgressBox(); if (!box) return;
  const found = plan.total - plan.missing;
  const row = (label, n, cls) => `<div><span>${escapeHTML(label)}</span><b class="${cls || ''}">${n}</b></div>`;
  box.innerHTML = `<h3 id="bpd-title">${escapeHTML(t('progImp.found', { n: found, total: plan.total }))}</h3>
    <div class="bpd-res">${row(t('progImp.rowEnter'), plan.enter.length, 'is-ok')}${row(t('progImp.rowLearning'), plan.learning)}${row(t('progImp.rowHas'), plan.has)}${row(t('progImp.rowMissing'), plan.missing, plan.missing ? 'is-warn' : '')}</div>
    <p class="bpd-note">${escapeHTML(t('progImp.safe'))}</p>
    <div class="bpd-actions">${plan.enter.length ? `<button type="button" class="btn btn-primary" data-a="go">${escapeHTML(tp('progImp.confirm', plan.enter.length === 1 ? 1 : 2, { n: plan.enter.length }))}</button>` : ''}<button type="button" class="btn btn-secondary" data-a="close">${escapeHTML(t(plan.enter.length ? 'progImp.cancel' : 'progImp.close'))}</button></div>`;
  box.querySelector('[data-a="close"]').addEventListener('click', closeBankProgressDialog);
  const go = box.querySelector('[data-a="go"]');
  if (go) go.addEventListener('click', async () => {
    go.disabled = true;
    // P-075/P-137: lê de novo e refaz o plano na hora de gravar; quem já tem histórico na tela ou no servidor (aba velha) fica de fora.
    const serverHistory = await bankProgressReload();
    if (!serverHistory){ bankProgressStep1(t('progImp.errNetwork')); return; }
    const finalPlan = bankProgressPlan(entries, bankItems, STATE.cards, serverHistory);
    if (!finalPlan.enter.length){ bankProgressStep2(finalPlan, entries, bankItems); return; }
    // P-193: o progresso de casa troca o que veio da AULA (bankSeed vira null); guarda uma cópia para devolver se a gravação não for confirmada.
    const fromClass = finalPlan.enter.filter(x => x.card.bankSeed).map(x => ({ card: x.card, snap: Object.assign({}, x.card) }));
    finalPlan.enter.forEach(x => bankProgressSeed(x.card, x.entry));
    // P-173: `semRecarregar` impede que a recusa por campo vitalício (aba velha) dispare o loadState(), que apagaria o STATE da tela.
    try { await saveState({ semRecarregar: true }); } catch (e) { /* confere abaixo */ }
    // P-074: só diz "Pronto" e marca a data com a gravação confirmada no servidor.
    if (!(await bankProgressVerifySaved(finalPlan))){
      fromClass.forEach(b => { Object.keys(b.card).forEach(k => { if (!(k in b.snap)) delete b.card[k]; }); Object.assign(b.card, b.snap); });
      bankProgressStep1(t('progImp.errSave')); return;
    }
    bankProgressMarkImported();
    if (typeof renderReviewModeSelect === 'function') { try { renderReviewModeSelect(); } catch (e) {} }
    bankProgressSendSeen(finalPlan); // 185: sem esperar; falha não trava o "Pronto" (colar o código de novo reenvia, a gravação não soma)
    bankProgressStep3(finalPlan);
  });
}

function bankProgressStep3(plan){
  const box = bankProgressBox(); if (!box) return;
  box.innerHTML = `<h3 id="bpd-title">${escapeHTML(tp('progImp.doneTitle', plan.enter.length === 1 ? 1 : 2, { n: plan.enter.length }))}</h3><p>${escapeHTML(t('progImp.doneBody'))}</p>
    <div class="bpd-actions"><button type="button" class="btn btn-primary" data-a="close">${escapeHTML(t('progImp.close'))}</button></div>`;
  box.querySelector('[data-a="close"]').addEventListener('click', closeBankProgressDialog);
}
