// Lado do aluno do Banco de Revisão (migration 081/082).
// 1) applyPendingBankReviews(): as respostas que a professora marcou no Modo aula (nota 0 a 3; antes: acertou, ajuda, errou)
//    viram nota no FSRS do PRÓPRIO aluno (só o dono grava o progresso). Acertou = Bom (2), ajuda = Difícil (1),
//    errou = Errei (0). Cada evento é confirmado (ack) depois de gravado; se o cartão ainda não chegou neste
//    aparelho, o evento fica pendente e entra no próximo carregamento.
// 2) refreshTeacherDeliveries(): ao voltar para a aba, busca de novo os cartões da professora (aprovar entrega
//    na hora) e aplica eventos pendentes. Nunca mexe numa sessão de Revisão em andamento: a fila já foi montada.
// Depende de: supabaseClient, CURRENT_USER, APP_KEY, STATE, progressLoadedOk (shared/auth.js), applyMemoryGrade
// (shared/fsrs.js), trackReviewAnswer (shared/analytics.js), saveState, mergeTeacherFlashcardsIntoState (app.js).

const BANK_OUTCOME_GRADE = { acertou: 2, ajuda: 1, errou: 0 };

// ---------- Estudo em casa alimenta o Banco (migration 112, decisão da autora 2026-10-18) ----------
// Cada nota dada a um cartão da professora que veio do Banco (Aluno > Revisão) vira uma linha na fila local e é enviada
// por log_my_bank_review (estatística + estado FSRS espelhado no item, se a conta é individual). A fila sobrevive a
// offline/recarregar; se o banco ainda não tem a 112, a fila só espera (limite de 300 para não crescer sem fim).
const BANK_HOME_LOG_KEY = 'bank-home-log-v1';
const BANK_HOME_LOG_MAX = 300;
let _bankHomeFlushing = false;

function bankHomeLogRead(){
  try { const v = JSON.parse(localStorage.getItem(BANK_HOME_LOG_KEY + ':' + (CURRENT_USER && CURRENT_USER.id)) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; }
}
function bankHomeLogWrite(list){
  try { localStorage.setItem(BANK_HOME_LOG_KEY + ':' + (CURRENT_USER && CURRENT_USER.id), JSON.stringify(list.slice(-BANK_HOME_LOG_MAX))); } catch (e) {}
}
function bankHomeFsrsSnapshot(card){
  const o = {};
  ['stability', 'difficulty', 'state', 'lastReview', 'due', 'reps', 'lapses', 'interval', 'fsrsReps', 'fsrsLapses'].forEach(k => { if (card[k] !== undefined && card[k] !== null) o[k] = card[k]; });
  return o;
}
// Chamada por gradeCurrentCard() DEPOIS de applyMemoryGrade. Só cartões da professora (origin 'teacher') com linha própria.
// opts.typedText: o que foi digitado (só vai para a fila no erro de cartão de digitar).
// opts.correction (botão Voltar da Revisão): é a nota CORRIGIDA de um cartão já respondido. Se a resposta anterior ainda está na fila (não
// foi enviada), ela é trocada ali mesmo; se já foi, o envio usa correct_my_bank_review (127), que troca a de hoje em vez de somar outra.
function logBankHomeStudy(card, grade, typed, opts){
  try {
    if (!card || card.origin !== 'teacher' || card.rowId == null || typeof CURRENT_USER === 'undefined' || !CURRENT_USER) return;
    const list = bankHomeLogRead();
    const entry = { card: Number(card.rowId), grade, typed: !!typed, fsrs: bankHomeFsrsSnapshot(card), at: Date.now() };
    // O que a aluna digitou, só quando ERRA um cartão de digitar (143, decisão da autora 2026-11-24); a professora lê no Banco.
    const text = grade === 0 && typed && opts && opts.typedText != null ? String(opts.typedText).trim().slice(0, 300) : '';
    if (text) entry.text = text;
    if (opts && opts.correction){
      let at = -1;
      for (let i = list.length - 1; i >= 0; i--){ if (list[i].card === entry.card){ at = i; break; } }
      if (at >= 0 && !(at === 0 && _bankHomeFlushing)){ entry.fix = !!list[at].fix; list[at] = entry; bankHomeLogWrite(list); flushBankHomeLog(); return; }
      entry.fix = true;
    }
    list.push(entry);
    bankHomeLogWrite(list);
    flushBankHomeLog();
  } catch (e) { console.error('logBankHomeStudy:', e); }
}
async function flushBankHomeLog(){
  if (_bankHomeFlushing || typeof supabaseClient === 'undefined' || typeof CURRENT_USER === 'undefined' || !CURRENT_USER) return;
  _bankHomeFlushing = true;
  try {
    let list = bankHomeLogRead();
    while (list.length){
      const e = list[0];
      const args = { p_card_id: e.card, p_grade: e.grade, p_typed: !!e.typed, p_fsrs: e.fsrs || null };
      if (e.text) args.p_typed_text = e.text;
      const fn = e.fix ? 'correct_my_bank_review' : 'log_my_bank_review';
      const missing = (err) => !!err && (err.code === 'PGRST202' || err.code === '42883');
      let { error } = await supabaseClient.rpc(fn, args);
      // Banco ainda sem a 143: envia sem o texto (a nota não se perde).
      if (missing(error) && 'p_typed_text' in args){ delete args.p_typed_text; ({ error } = await supabaseClient.rpc(fn, args)); }
      // Banco ainda sem a 127: a correção entra como resposta comum (não trava a fila).
      if (missing(error) && e.fix) ({ error } = await supabaseClient.rpc('log_my_bank_review', args));
      if (error) break; // sem rede ou banco sem a 112: tenta de novo no próximo envio
      list = bankHomeLogRead().slice(1);
      bankHomeLogWrite(list);
    }
  } catch (e) {} finally { _bankHomeFlushing = false; }
}

function bankReviewTargetCard(teacherFlashcardId){
  const rowId = String(teacherFlashcardId);
  return (STATE.cards || []).find(c => c.origin === 'teacher' && String(c.rowId) === rowId && !String(c.id).endsWith('-b')) || null;
}

// P-117 (revisão diária de 2026-12-10): o cartão guarda os ids das notas da aula que já entraram nele (aplicadas ou só confirmadas).
// Se o ack falhar (sem rede, erro do banco), a próxima leitura traz a mesma nota de novo: ela é só confirmada outra vez, nunca aplicada
// duas vezes. A lista viaja com o progresso (também na memória por idioma, shared/lang-card-memory.js) e guarda só as últimas 40.
const BANK_EV_MEMORY = 40;
function bankEvSeen(card, id){ return !!card && Array.isArray(card.bankEvIds) && card.bankEvIds.indexOf(String(id)) >= 0; }
function bankEvMark(card, id){
  const list = Array.isArray(card.bankEvIds) ? card.bankEvIds.slice() : [];
  if (list.indexOf(String(id)) < 0) list.push(String(id));
  card.bankEvIds = list.slice(-BANK_EV_MEMORY);
}

async function applyPendingBankReviews(){
  if (typeof supabaseClient === 'undefined' || typeof CURRENT_USER === 'undefined' || !CURRENT_USER) return 0;
  if (typeof progressLoadedOk !== 'undefined' && !progressLoadedOk) return 0;
  // Versão com a nota exata da professora (112); sem ela, cai no resultado antigo (acertou, ajuda, errou).
  let res = await supabaseClient.rpc('get_my_pending_bank_grades', { p_language_app_key: APP_KEY });
  if (res.error) res = await supabaseClient.rpc('get_my_pending_bank_reviews', { p_language_app_key: APP_KEY });
  const { data, error } = res;
  if (error || !Array.isArray(data) || !data.length) return 0;
  // Notas de cada cartão juntas: a semente da aula decide quais já estão dentro do estado copiado olhando as do mesmo cartão (P-119).
  const byCard = new Map();
  data.forEach(ev => { const k = String(ev.teacher_flashcard_id); if (!byCard.has(k)) byCard.set(k, []); byCard.get(k).push(ev); });
  const covered = new Map();
  const toAck = [];
  let applied = 0, marked = false;
  data.forEach(ev => {
    const card = bankReviewTargetCard(ev.teacher_flashcard_id);
    if (!card) return;
    if (card.flashcardStatus === 'active'){
      if (bankEvSeen(card, ev.id)){ toAck.push(ev.id); return; } // P-117: já entrou numa leitura anterior; só falta o ack
      const grade = (ev.grade !== undefined && ev.grade !== null) ? Number(ev.grade) : BANK_OUTCOME_GRADE[ev.outcome];
      // P-084/P-090: cartão que nasceu com o estado do item (bankSeed) e não foi estudado depois: a nota da aula que já está dentro
      // do estado do item (o Modo aula grava no item) só é confirmada (ack), sem aplicar de novo; nota dada depois é aplicada.
      if (!covered.has(card)) covered.set(card, bankSeedCoveredIds(card, byCard.get(String(ev.teacher_flashcard_id)) || []));
      if (covered.get(card).has(ev.id)){
        // P-092: a nota da aula conta uma vez no Analytics mesmo quando só é confirmada.
        if (typeof trackReviewAnswer === 'function' && grade >= 0 && grade <= 3) trackReviewAnswer('class_mode', card, grade);
        bankEvMark(card, ev.id); marked = true;
        toAck.push(ev.id);
        return;
      }
      if (grade === undefined || !(grade >= 0 && grade <= 3)) return;
      applyMemoryGrade(card, grade, new Date(ev.created_at).getTime() || Date.now());
      if (typeof trackReviewAnswer === 'function') trackReviewAnswer('class_mode', card, grade);
      bankEvMark(card, ev.id); marked = true;
      applied += 1;
    }
    toAck.push(ev.id);
  });
  if (!toAck.length) return 0;
  if (applied || marked) await saveState();
  // P-117: o ack pode falhar; a marca no cartão (bankEvIds) impede aplicar de novo, e a próxima leitura tenta o ack outra vez.
  try {
    const ack = await supabaseClient.rpc('ack_my_bank_reviews', { p_ids: toAck });
    if (ack && ack.error) console.warn('ack_my_bank_reviews:', ack.error.message || ack.error);
  } catch (e) { console.warn('ack_my_bank_reviews:', e && e.message); }
  return applied;
}

// ---------- O cartão nasce com o progresso da AULA (migration 168; Etapa 4 de docs/i18n/pt-sem-trilha-plano.md, dona 2026-11-30) ----------
// O cartão da professora chega "novo" na conta do aluno mesmo quando o item já tem progresso no Modo aula (ou veio do artifact com a
// escada antiga). Aqui, cartão que NUNCA foi estudado no site recebe o estado do item (rbItemFsrsCard, a mesma conversão do Modo aula).
// Regras: 1) cartão com qualquer histórico no site nunca muda; 2) item sem progresso (novo) não muda nada; 3) sem XP, sem sequência,
// sem conquistas e sem estatística; 4) roda ANTES das respostas pendentes da aula (P-084, revisão diária de 2026-12-04: antes rodava
// depois e a nota pendente dava histórico ao cartão, que ficava sem o intervalo longo do item); a nota pendente do mesmo dia ou de antes
// já está no item e só é confirmada (bankSeedCoveredIds; P-090, P-118 e P-119), então nada é contado duas vezes; 5) só conta individual (a 168 não devolve item de Turma). Marca `bankSeed` no cartão: o "Trazer meu progresso"
// (shared/progresso-trazer.js) sabe que esse histórico veio da aula e deixa o progresso de casa entrar se for mais recente.
// Quais notas da aula estão DENTRO do estado copiado? (P-090, P-118 e P-119, revisões diárias de 2026-12-10.)
//  - Escada antiga (item vindo do artifact, só guarda o DIA da última revisão, ao meio-dia local): a nota precisa ser de antes da cópia
//    (bankSeed.at, relógio do aparelho da aluna, com 1 minuto de folga) e do mesmo dia da última revisão ou de antes.
//  - FSRS (Modo aula desde a 112): o horário da última revisão é exato (relógio do aparelho da professora) e o da nota é do servidor, então
//    a nota que GEROU a última revisão é a mais próxima dela (até 1 minuto depois, pela diferença dos relógios). Ela e as de antes estão
//    dentro; as de depois (ex.: o "Refazer" do Modo aula segundos depois) são aplicadas. O horário da cópia não conta (P-118). A nota
//    escolhida fica guardada em bankSeed.coveredUpTo, para a leitura seguinte não escolher outra quando a 1ª já foi confirmada (P-119).
const BANK_SEED_CLOCK_SLACK_MS = 60000;
function bankLocalDay(ms){ const d = new Date(ms); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
function bankSeedIsLadderTime(ms){ const d = new Date(ms); return d.getHours() === 12 && d.getMinutes() === 0 && d.getSeconds() === 0 && d.getMilliseconds() === 0; }
function bankSeedCoveredIds(card, events){
  const out = new Set();
  if (!card || !card.bankSeed || bankCardHasSiteHistory(card)) return out;
  const last = Number(card.bankSeed.lastReview), at = Number(card.bankSeed.at);
  if (!Number.isFinite(last)) return out;
  const evs = (events || []).map(e => ({ id: e.id, t: new Date(e.created_at).getTime() })).filter(e => Number.isFinite(e.t));
  const ladder = typeof card.bankSeed.ladder === 'boolean' ? card.bankSeed.ladder : bankSeedIsLadderTime(last); // marca antiga: pelo meio-dia
  if (ladder){
    evs.forEach(e => {
      if (Number.isFinite(at) && e.t > at + BANK_SEED_CLOCK_SLACK_MS) return;
      if (bankLocalDay(e.t) <= bankLocalDay(last)) out.add(e.id);
    });
    return out;
  }
  let upTo = Number(card.bankSeed.coveredUpTo);
  if (!Number.isFinite(upTo)){
    const cand = evs.filter(e => e.t <= last + BANK_SEED_CLOCK_SLACK_MS);
    if (!cand.length) return out;
    upTo = cand.reduce((m, e) => (Math.abs(e.t - last) < Math.abs(m - last) ? e.t : m), cand[0].t);
    card.bankSeed = Object.assign({}, card.bankSeed, { coveredUpTo: upTo });
  }
  evs.forEach(e => { if (e.t <= upTo) out.add(e.id); });
  return out;
}
// Uma nota só (testes e diagnóstico): as mesmas regras, sem outras notas do mesmo cartão para comparar.
function bankSeedCoversEvent(card, createdAt){
  const probe = card && card.bankSeed ? Object.assign({}, card, { bankSeed: Object.assign({}, card.bankSeed) }) : card;
  return bankSeedCoveredIds(probe, [{ id: '__one', created_at: createdAt }]).has('__one');
}
function bankCardHasSiteHistory(card){
  if (!card) return true;
  const seededOnly = card.bankSeed && card.lastReview === card.bankSeed.lastReview && (card.reps || 0) === (card.bankSeed.reps || 0);
  if (seededOnly) return false;
  return (card.reps || 0) > 0 || (card.state && card.state !== 'new') || !!card.lastReview;
}
const BANK_SEED_FIELDS = ['state', 'stability', 'difficulty', 'lastReview', 'due', 'reps', 'lapses', 'fsrsReps', 'fsrsLapses', 'interval'];
// Aplica o estado do item num cartão nunca estudado. Devolve true se mudou algo. Função pura (testável sem rede).
function bankSeedCardFromItem(card, item, nowMs){
  if (!card || card.flashcardStatus !== 'active' || card.bankSeed) return false;
  if ((card.reps || 0) > 0 || (card.state && card.state !== 'new') || card.lastReview) return false;
  if (typeof rbItemFsrsCard !== 'function') return false;
  const st = rbItemFsrsCard(item);
  if (!st || !st.state || st.state === 'new' || !Number.isFinite(Number(st.due))) return false;
  BANK_SEED_FIELDS.forEach(k => { if (st[k] !== undefined && st[k] !== null) card[k] = st[k]; });
  // ladder: o estado veio da escada antiga (o item só sabe o DIA da última revisão), não do FSRS exato do Modo aula (P-090).
  const ladder = !(item && item.fsrs && typeof item.fsrs === 'object' && item.fsrs.state && item.fsrs.state !== 'new');
  card.bankSeed = { from: 'aula', at: nowMs || Date.now(), lastReview: card.lastReview, reps: card.reps || 0, ladder };
  return true;
}
async function seedBankCardsFromClass(){
  if (typeof supabaseClient === 'undefined' || typeof CURRENT_USER === 'undefined' || !CURRENT_USER) return 0;
  if (typeof progressLoadedOk !== 'undefined' && !progressLoadedOk) return 0;
  let res;
  try { res = await supabaseClient.rpc('get_my_bank_card_class_state', { p_language_app_key: APP_KEY }); } catch (e) { return 0; }
  if (!res || res.error || !Array.isArray(res.data) || !res.data.length) return 0; // banco ainda sem a 168: nada muda
  let n = 0;
  const now = Date.now();
  res.data.forEach(item => { if (bankSeedCardFromItem(bankReviewTargetCard(item.teacher_flashcard_id), item, now)) n += 1; });
  if (n) { try { await saveState(); } catch (e) { /* o próximo salvamento leva junto */ } }
  return n;
}

let _teacherDeliveriesLastRefresh = 0;
async function refreshTeacherDeliveries(){
  if (typeof CURRENT_USER === 'undefined' || !CURRENT_USER) return;
  const now = Date.now();
  if (now - _teacherDeliveriesLastRefresh < 90000) return;
  _teacherDeliveriesLastRefresh = now;
  try {
    if (typeof mergeTeacherFlashcardsIntoState === 'function') await mergeTeacherFlashcardsIntoState();
    await seedBankCardsFromClass(); // ANTES das respostas da aula (P-084): cartão novo que chegou agora nasce com o progresso do item
    const n = await applyPendingBankReviews();
    if (typeof renderTopbarStats === 'function') renderTopbarStats();
    if (typeof muralApplyBadges === 'function') muralApplyBadges(); // +N da aba Aluno > Revisão
    return n;
  } catch (e) { console.error('refreshTeacherDeliveries:', e); }
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible'){ refreshTeacherDeliveries(); flushBankHomeLog(); }
});
