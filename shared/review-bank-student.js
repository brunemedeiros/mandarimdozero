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

async function applyPendingBankReviews(){
  if (typeof supabaseClient === 'undefined' || typeof CURRENT_USER === 'undefined' || !CURRENT_USER) return 0;
  if (typeof progressLoadedOk !== 'undefined' && !progressLoadedOk) return 0;
  // Versão com a nota exata da professora (112); sem ela, cai no resultado antigo (acertou, ajuda, errou).
  let res = await supabaseClient.rpc('get_my_pending_bank_grades', { p_language_app_key: APP_KEY });
  if (res.error) res = await supabaseClient.rpc('get_my_pending_bank_reviews', { p_language_app_key: APP_KEY });
  const { data, error } = res;
  if (error || !Array.isArray(data) || !data.length) return 0;
  const toAck = [];
  let applied = 0;
  data.forEach(ev => {
    const card = bankReviewTargetCard(ev.teacher_flashcard_id);
    if (!card) return;
    if (card.flashcardStatus === 'active'){
      const grade = (ev.grade !== undefined && ev.grade !== null) ? Number(ev.grade) : BANK_OUTCOME_GRADE[ev.outcome];
      // P-084/P-090: cartão que nasceu com o estado do item (bankSeed) e não foi estudado depois: a nota da aula dada ANTES da cópia
      // JÁ está dentro do estado do item (o Modo aula grava no item). Só confirma (ack), sem aplicar de novo; nota dada depois é aplicada.
      if (bankSeedCoversEvent(card, ev.created_at)){
        // P-092: a nota da aula conta uma vez no Analytics mesmo quando só é confirmada.
        if (typeof trackReviewAnswer === 'function' && grade >= 0 && grade <= 3) trackReviewAnswer('class_mode', card, grade);
        toAck.push(ev.id);
        return;
      }
      if (grade === undefined || !(grade >= 0 && grade <= 3)) return;
      applyMemoryGrade(card, grade, new Date(ev.created_at).getTime() || Date.now());
      if (typeof trackReviewAnswer === 'function') trackReviewAnswer('class_mode', card, grade);
      applied += 1;
    }
    toAck.push(ev.id);
  });
  if (!toAck.length) return 0;
  if (applied) await saveState();
  await supabaseClient.rpc('ack_my_bank_reviews', { p_ids: toAck });
  return applied;
}

// ---------- O cartão nasce com o progresso da AULA (migration 168; Etapa 4 de docs/i18n/pt-sem-trilha-plano.md, dona 2026-11-30) ----------
// O cartão da professora chega "novo" na conta do aluno mesmo quando o item já tem progresso no Modo aula (ou veio do artifact com a
// escada antiga). Aqui, cartão que NUNCA foi estudado no site recebe o estado do item (rbItemFsrsCard, a mesma conversão do Modo aula).
// Regras: 1) cartão com qualquer histórico no site nunca muda; 2) item sem progresso (novo) não muda nada; 3) sem XP, sem sequência,
// sem conquistas e sem estatística; 4) roda ANTES das respostas pendentes da aula (P-084, revisão diária de 2026-12-04: antes rodava
// depois e a nota pendente dava histórico ao cartão, que ficava sem o intervalo longo do item); a nota pendente do mesmo dia ou de antes
// já está no item e só é confirmada (bankSeedCoversEvent; P-090: só a de ANTES da cópia), então nada é contado duas vezes; 5) só conta individual (a 168 não devolve item de Turma). Marca `bankSeed` no cartão: o "Trazer meu progresso"
// (shared/progresso-trazer.js) sabe que esse histórico veio da aula e deixa o progresso de casa entrar se for mais recente.
// A nota da aula está DENTRO do estado copiado? (P-090, revisão diária de 2026-12-10: antes comparava só o dia, e uma nota dada no mesmo
// dia DEPOIS da cópia era confirmada e perdida.) Duas condições, as duas com 1 minuto de folga para relógios diferentes:
//  1) a nota é de antes da cópia (bankSeed.at, relógio do aparelho da aluna; o horário da nota é do servidor);
//  2) a nota é de antes da última revisão do item: com o estado FSRS (Modo aula desde a 112) o horário é exato (relógio do aparelho da
//     professora, gravado junto com a nota); na escada antiga o item só guarda o dia (meio-dia local), então compara por dia.
const BANK_SEED_CLOCK_SLACK_MS = 60000;
function bankLocalDay(ms){ const d = new Date(ms); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
function bankSeedIsLadderTime(ms){ const d = new Date(ms); return d.getHours() === 12 && d.getMinutes() === 0 && d.getSeconds() === 0 && d.getMilliseconds() === 0; }
function bankSeedCoversEvent(card, createdAt){
  if (!card || !card.bankSeed || bankCardHasSiteHistory(card)) return false;
  const ev = new Date(createdAt).getTime(), last = Number(card.bankSeed.lastReview), at = Number(card.bankSeed.at);
  if (!Number.isFinite(ev) || !Number.isFinite(last)) return false;
  if (Number.isFinite(at) && ev > at + BANK_SEED_CLOCK_SLACK_MS) return false;
  const ladder = typeof card.bankSeed.ladder === 'boolean' ? card.bankSeed.ladder : bankSeedIsLadderTime(last); // marca antiga: pelo meio-dia
  if (ladder) return bankLocalDay(ev) <= bankLocalDay(last);
  return ev <= last + BANK_SEED_CLOCK_SLACK_MS;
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
