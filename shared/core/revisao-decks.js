// E4 lote 2: revisão e decks (fila, sessão, resumo, humor de cartão, missões de revisão, filtros).
// Extraído de fr/app.js e zh/app.js, onde o texto era IDÊNTICO nos dois (levantamento: docs/i18n/e4-levantamento-funcoes.md).
// Sem renomear: continuam funções globais (os <script> clássicos compartilham o escopo, então STATE, UNITS etc. do app.js
// são achados na hora da chamada). Editar AQUI vale para os dois idiomas; se um idioma precisar de comportamento próprio,
// declare a função no app.js dele com o mesmo nome e um comentário explicando (a declaração do app.js, carregada depois, vence).
// Carregado antes do app.js em fr/index.html e zh/index.html.

// Fase 3 do sistema de alunas particulares (ver CLAUDE.md) -- cartão
// autorado por uma professora (shared/teacher-flashcards.js, tabela
// teacher_flashcards), atribuído a ESTA aluna. Mesmo shape de card que
// buildCardsFromUnits() produz (mesmo motor de memória/FSRS, mesma
// getStudyQueue()) -- só ORIGEM diferente. id `t${row.id}` -- namespace
// separado de `u${unitId}-v${idx}`, nunca colide. `unitId`/`vocabIdx`
// ficam `null` de propósito -- isCardLessonCompleted() trata
// `origin==='teacher'` como caso à parte, sem o gate de lição.
// `flashcardStatus` espelha `status` da linha (ativo/arquivado).
//
// Diferente do fr (um único campo `front`), o cartão de revisão do zh
// exige hanzi e pinyin em campos SEPARADOS (front_pinyin/back_hanzi --
// ver renderReviewView, sempre mostra os dois juntos, nunca um sozinho).
// `row.front` (o que a professora digitou como "frente") mapeia pra
// `back_hanzi`; `row.front_pinyin` (campo extra só pra mandarim, migration
// 027) mapeia pra `front_pinyin` -- `|| ''` pra nunca renderizar a string
// literal "undefined" se a professora deixou o pinyin em branco.
// Prompt-mestre "flashcards -- 7 propostas" (ver CLAUDE.md) -- id ganha um
// sufixo de revisão quando o cartão já foi editado (revision>0). Mesmo
// mecanismo de fr/app.js -- ver comentário lá pra detalhe completo do
// "reset via id novo". Prop 1+2 (seletor de direção idioma estudado/
// nativo) NÃO se aplica ao zh -- ver nota em buildCardFromTeacherFlashcard
// abaixo -- então frontIsTargetLanguage não é lido aqui de propósito.
function flashcardIdForRow(prefix, row){
  return row.revision > 0 ? `${prefix}${row.id}-r${row.revision}` : `${prefix}${row.id}`;
}

// Prop 1+2 (ver CLAUDE.md, "7 propostas") -- o seletor "qual lado é o
// idioma estudado" NÃO se aplica ao zh: fr tem 2 campos simétricos (front/
// back_trans, cada um uma string simples, qualquer um pode ser o idioma
// estudado); zh tem 3 campos ASSIMÉTRICOS (front_pinyin+back_hanzi formam
// um PAR fixo -- hanzi sempre vem com pinyin do lado, nunca sozinho --
// enquanto back_trans é uma string solta). Não existe um "back_pinyin"
// pra completar o par se a direção fosse invertida, então o zh continua
// sempre back_hanzi=idioma estudado/back_trans=tradução, como já era --
// front_is_target_language é gravado na tabela (mesma coluna que o fr
// usa) mas nunca lido no client zh. shared/admin-flashcards.js esconde o
// seletor da UI quando a aluna selecionada é de mandarim (ver lá).
// Fase 4b do prompt-mestre "reestruturação inspirada no Anki" (ver
// CLAUDE.md): esta função NÃO usa mais a ponte -- delega pra
// buildEngineCardsFromRow() (shared/flashcard-model.js), que devolve o(s)
// card(s) já no shape NATIVO (`note`+`cardInstance`, sem campo de
// conteúdo legado solto).
// Fase 5, fechamento (ver CLAUDE.md) -- ANTES desta correção, esta
// função devolvia só `[0]` do array (correto até então, quando nenhuma
// linha produzia mais de 1 CardInstance). O motor da Fase 5 passou a
// produzir 2+ CardInstances por linha (normal_reversed, Cloze
// multi-marca) -- `[0]` truncava silenciosamente as demais. Contrato
// agora é `buildCardFromTeacherFlashcard(row) -> Card[]` (sempre um
// array, 1 elemento pra todo dado legado -- zero mudança de
// comportamento pra eles); quem chama espalha o array em STATE.cards.
function buildCardFromTeacherFlashcard(row){
  return buildEngineCardsFromRow(row, { origin: 'teacher', appKey: APP_KEY, idPrefix: 't' });
}

// Fase 5 do sistema de alunas particulares (ver CLAUDE.md) -- cartão
// autorado pela PRÓPRIA aluna (shared/own-flashcards.js, tabela
// own_flashcards). Irmão de buildCardFromTeacherFlashcard() -- mesmo
// shape de card (mesmo motor de memória/FSRS, mesma getStudyQueue()), só
// ORIGEM diferente. id `s${row.id}` -- terceiro namespace, nunca colide com
// `u${unitId}-v${idx}` (trilha) nem `t${row.id}` (professora, tabela
// DIFERENTE -- ids podem coincidir numericamente entre as duas tabelas sem
// problema, o prefixo já resolve). `unitId`/`vocabIdx` ficam `null` pelo
// mesmo motivo do cartão de professora -- isCardLessonCompleted() trata
// `origin==='self'` igual a `origin==='teacher'` (mesmo gate por
// `flashcardStatus`, sem o gate de lição).
// Prompt-mestre "reformulação gratuito x premium" (ver CLAUDE.md) --
// imageUrl/audioUrl/choices/clozeSentence/clozeAnswer: mesmos 4 campos
// opcionais já usados por buildCardFromTeacherFlashcard() acima (Fase
// 8a/8c), agora também presentes em cartão próprio (migration 040). Gate
// de "é premium?" fica só na UI de criação (shared/my-flashcards.js) --
// renderReviewView()/buildSpeedOptions() já são origin-agnósticos (checam
// card.choices/card.clozeSentence direto, nunca card.origin), então um
// cartão próprio com esses campos populados já funciona sem nenhuma
// mudança no motor de revisão.
// Fase 4b (ver comentário de buildCardFromTeacherFlashcard acima, mesmo
// princípio) -- irmã gêmea, só troca origin/idPrefix.
// Fase 5, fechamento -- mesmo contrato `-> Card[]` da irmã (ver comentário
// completo em buildCardFromTeacherFlashcard acima).
function buildCardFromSelfFlashcard(row){
  return buildEngineCardsFromRow(row, { origin: 'self', appKey: APP_KEY, idPrefix: 's' });
}

// Único ponto de checagem "esta categoria pode aparecer neste nível" --
// qualquer código futuro que filtre notas de realidade por nível deve
// chamar isto em vez de reimplementar a lógica. Hoje só é chamável com
// level='HSK1' de verdade (os outros níveis não têm unidade nenhuma), mas
// já existe pronta pra quando isso deixar de ser verdade.
function isRealityNoteCategoryAllowedAtLevel(category, level){
  const guidance = REALITY_NOTE_LEVEL_GUIDANCE[level];
  return !!guidance && guidance.categoriesAllowed.includes(category);
}

// Lembrete de revisão acumulada (pop-up de rodapé). Regras (2026-10-23, depois de o banner quase nunca aparecer):
//  - o DIA só é gravado quando o banner foi visto de verdade (visível por REVIEW_REMINDER_SEEN_MS, com a aba à
//    frente e fora de uma lição) ou quando a pessoa clica nele; antes, o dia queimava na hora de decidir mostrar,
//    mesmo com o banner escondido (lição aberta, aba em segundo plano);
//  - dentro de uma lição ele nem é mostrado nem queima o dia;
//  - é reavaliado ao voltar para a aba e ao sair de uma lição, não só no carregamento da página (aba aberta de
//    um dia para o outro). O limite de uma vez por dia continua valendo para a conta toda.
const REVIEW_REMINDER_SEEN_MS = 4000;
let REVIEW_REMINDER_TIMER = null;

function reviewReminderCanBeSeen(){
  const banner = document.getElementById('review-reminder-banner');
  if (!banner || getComputedStyle(banner).display === 'none') return false;
  if (document.body.classList.contains('lesson-focus')) return false;
  return document.visibilityState !== 'hidden';
}

// Grava "hoje" como o dia do lembrete (visto ou clicado) e para o relógio da checagem.
function markReviewReminderSeen(){
  if (REVIEW_REMINDER_TIMER){ clearTimeout(REVIEW_REMINDER_TIMER); REVIEW_REMINDER_TIMER = null; }
  const today = todayStr();
  if (STATE.lastReviewReminderDay === today) return;
  STATE.lastReviewReminderDay = today;
  saveState();
}

function scheduleReviewReminderSeen(){
  if (REVIEW_REMINDER_TIMER) return;
  REVIEW_REMINDER_TIMER = setTimeout(() => {
    REVIEW_REMINDER_TIMER = null;
    if (reviewReminderCanBeSeen()) markReviewReminderSeen();
    // Senão o banner segue marcado como não visto: o próximo "voltar para a aba" ou "sair da lição" tenta de novo.
  }, REVIEW_REMINDER_SEEN_MS);
}

function maybeShowReviewReminder(){
  if (typeof STATE === 'undefined' || !STATE || !STATE.cards || !STATE.cards.length) return;
  const today = todayStr();
  if (STATE.lastReviewReminderDay === today) return;
  // Dentro de uma lição o banner fica escondido: não mostra e, principalmente, não gasta o dia.
  if (document.body.classList.contains('lesson-focus')) return;

  // K.7: Devido = não-New com due<=agora (structuralCounts). O antigo
  // cardsDueNow() contava New (due=0) como pendente.
  const dueCount = structuralCounts(eligibleReviewPool()).due;
  if (dueCount < REVIEW_REMINDER_THRESHOLD) return;

  document.getElementById('review-reminder-count').textContent = dueCount;
  document.getElementById('review-reminder-banner').style.display = 'flex';
  scheduleReviewReminderSeen();
}

// Voltar para a aba (ou para a janela) reavalia: cobre quem deixa o site aberto de um dia para o outro.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible'){ maybeShowReviewReminder(); updateAppIconCount(); }
});
window.addEventListener('focus', () => { maybeShowReviewReminder(); updateAppIconCount(); });

function registerDailyReviewCard(){
  ensureDailyBucket();
  STATE.daily.reviewsDone += 1;
}

// Cartas que já estavam atrasadas (venceram antes de hoje, não só "due
// agora") -- desafio "Revise cartas em atraso" (artefato §3), prioriza SRS
// vencido de verdade em vez de qualquer revisão dentro do prazo normal.
function registerDailyOverdueReviewCard(){
  ensureDailyBucket();
  STATE.daily.overdueReviewsDone += 1;
}

function registerDailySpeedReview(){
  ensureDailyBucket();
  STATE.daily.speedReviewSessions += 1;
  STATE.everUsedSpeedReview = true;
}

function missionReviewSupply(){
  // Mesmo teto que gradeCurrentCard() consegue de fato tocar via
  // Flashcard/Palavras Difíceis -- Speed Review grada os mesmos cartões
  // (applyMemoryGrade), então não é um estoque à parte.
  return trueDueReviewCount(eligibleReviewPool());
}

function missionOverdueSupply(){
  // Mesmo critério de wasOverdue em gradeCurrentCard() (due < hoje 00:00).
  const todayMidnight = new Date().setHours(0, 0, 0, 0);
  return eligibleReviewPool().filter(c => c.due > 0 && c.due < todayMidnight).length;
}

function missionSpeedReviewFeasible(){
  // Mesmo teto que esconde o card "Speed Review" na tela de Revisão.
  return missionReviewSupply() >= 1;
}

// ============================================================
// RENDER: Trilha (path)
// ============================================================
function unitCardCounts(unitId){
  // K2-E: total/learned em PALAVRAS (Note = A+B contam 1); dueForReview
  // continua por CardInstance (é fila de Review, A e B independentes).
  const pool = STATE.cards.filter(c => c.unitId === unitId);
  const { total, learned } = studyTrailWordProgress(pool); // mesma semântica de Progresso (Note, só trilha)
  const dueForReview = structuralCounts(pool).due; // K.7: mesma definição de Devido (não-New vencido)
  return { total, learned, dueForReview, totalCards: pool.length };
}

// Faixa "cartões da sua professora para hoje" (decisão da autora, 2026-10-21): deixa a aba Aluno > Revisão
// menos escondida. Só existe quando há cartões da professora para hoje (mesmo número do +N da aba Aluno).
// variant 'review': faixa própria no topo da Revisão; 'trail': caixa menor ao lado do "Continue de onde parou".
function buildClassReviewBanner(variant){
  let n = 0;
  try { n = classReviewTodayCount(); } catch (e) { n = 0; }
  if (!n) return null;
  const el = document.createElement('div');
  const title = tp('classBanner.title', n === 1 ? 1 : 2, { n });
  if (variant === 'trail'){
    el.className = 'trail-continue tc-teacher';
    const short = tp('classBanner.titleShort', n === 1 ? 1 : 2, { n });
    el.innerHTML = `<div class="tc-info"><div class="tc-eyebrow">${escapeHTML(t('classBanner.eyebrow'))}</div><div class="tc-title">${escapeHTML(short)}</div><div class="tc-sub">${escapeHTML(t('classBanner.sub'))}</div></div>
      <button type="button" class="btn btn-primary tc-cta">${escapeHTML(t('classBanner.cta', { n }))}</button>`;
    el.querySelector('.tc-cta').addEventListener('click', () => startClassReviewSession());
    // Luz que dá uma volta na borda do botão, uma vez por dia (shared/movimento.js; pedido da autora, 2026-12-12).
    if (typeof movLuzDoDia === 'function') movLuzDoDia(el.querySelector('.tc-cta'), 'professora', 'estudo');
    return el;
  }
  el.className = 'class-review-banner';
  el.setAttribute('role', 'region');
  el.setAttribute('aria-label', title);
  el.innerHTML = `<div class="crb-ico" aria-hidden="true">👩‍🏫</div><div class="crb-txt"><strong>${escapeHTML(title)}</strong><span>${escapeHTML(t('classBanner.subReview'))}</span></div>
    <button type="button" class="btn btn-primary crb-cta">${escapeHTML(t('classBanner.cta', { n }))}</button>`;
  el.querySelector('.crb-cta').addEventListener('click', () => startClassReviewSession());
  if (typeof movLuzDoDia === 'function') movLuzDoDia(el.querySelector('.crb-cta'), 'professora', 'revisao');
  return el;
}

// Opção A (autora, 2026-12-21; trocou a B no mesmo dia): quem tem cartões da professora vê SEMPRE, no topo da Revisão, o bloco
// "Cartões da sua professora" com Novo, Aprendendo e Revisar do dia e o botão "Revisar (N)". Sem nada para hoje, diz "Tudo em dia!" e
// quando é a próxima revisão. Os cartões continuam fora do "Estudar tudo" e da tabela de Decks (regra de 2026-10-14). No Estudo fica a
// caixinha de sempre (buildClassReviewBanner('trail'), só com cartões para hoje). Sem cartão da professora: null.
function buildClassReviewBlock(){
  let pool = [];
  try { pool = classReviewPool(); } catch (e) { pool = []; }
  if (!pool.length) return null;
  const queue = getStudyQueue(pool, { scope: 'due', newCardsLimit: STATE.studySettings.newCardsPerDay });
  const split = { new: 0, learning: 0, review: 0 };
  queue.forEach(c => { split[cardStudyBucket(c)]++; });
  const n = queue.length;
  const num = (v, cls, label) => `<div class="review-today-col"><div class="review-today-count ${v ? cls : 'is-zero'}">${v}</div><div class="review-today-col-label">${escapeHTML(label)}</div></div>`;
  const title = t('classBlock.title');
  const el = document.createElement('div');
  el.className = 'class-review-banner class-review-block';
  el.setAttribute('role', 'region');
  el.setAttribute('aria-label', title);
  el.innerHTML = `<div class="crb-head"><div class="crb-ico" aria-hidden="true">👩‍🏫</div><div class="crb-txt"><strong>${escapeHTML(title)}</strong><span>${escapeHTML(tp('classBlock.sub', pool.length === 1 ? 1 : 2, { n: pool.length }))}</span></div></div>
    <div class="review-today-strip">
      <div class="review-today-split" aria-label="${escapeHTML(t('review.today.aria', { new: split.new, learning: split.learning, review: split.review }))}">${num(split.new, 'is-new', t('review.count.new'))}${num(split.learning, 'is-learning', t('review.count.learning'))}${num(split.review, 'is-review', t('review.count.review'))}</div>
      <div class="review-today-go">${n
        ? `<button type="button" class="btn btn-primary crb-cta">${escapeHTML(t('studentPanel.review.start', { n }))}</button>`
        : `<span class="review-today-done">${escapeHTML(t('classBlock.upToDate'))} <span class="crb-next">${escapeHTML(classReviewNextText(pool))}</span></span>`}</div>
    </div>`;
  const cta = el.querySelector('.crb-cta');
  if (cta){
    cta.addEventListener('click', () => startClassReviewSession());
    if (typeof movLuzDoDia === 'function') movLuzDoDia(cta, 'professora', 'revisao');
  }
  return el;
}
// "Próxima revisão: amanhã / em N dias" do bloco sem nada para hoje. Cartão novo que ficou de fora pelo limite do dia entra amanhã;
// senão vale o vencimento mais próximo (contado em dias do calendário).
function classReviewNextText(pool){
  if (pool.some(c => cardStudyBucket(c) === 'new')) return t('classBlock.nextTomorrow');
  const dues = pool.map(c => Number(c.due)).filter(d => Number.isFinite(d) && d > 0);
  if (!dues.length) return '';
  const day = ts => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const days = Math.round((day(Math.min(...dues)) - day(Date.now())) / 86400000);
  if (days <= 0) return t('classBlock.nextToday');
  if (days === 1) return t('classBlock.nextTomorrow');
  return tp('classBlock.nextDays', 2, { n: days });
}

// Fase 2 da trilha: cartão "Continuar" no topo. Fonte única = nextTrailItem
// (shared/trail-state-model.js); aqui só desenha. A métrica mostrada é a
// oficial: lições concluídas.
function buildTrailContinueCard(){
  const groups = trailGroups();
  const next = nextTrailItem(groups, STATE.unitProgress);
  const { done, total } = trailLessonCounts(groups, STATE.unitProgress);
  const card = document.createElement('div');
  card.className = 'trail-continue';
  const metric = tp('trail.lessonsCompleted', total === 1 ? 1 : 2, { done, total });
  if (!next){
    card.classList.add('complete');
    card.innerHTML = `<div class="tc-info"><div class="tc-eyebrow">${t('trail.continue.eyebrowDone')}</div><div class="tc-title">${t('trail.continue.allDone')}</div><div class="tc-sub">${metric}</div></div>`;
    return card;
  }
  const u = UNITS.find(x => x.id === next.unitId);
  const lessonLabel = next.lessonCount ? ` · ${t('trail.continue.lessonOf', { i: next.lessonIdx + 1, n: next.lessonCount })}` : '';
  const started = done > 0 || !!(STATE.unitProgress[u.id] && STATE.unitProgress[u.id].started);
  card.innerHTML = `
    <div class="tc-info">
      <div class="tc-eyebrow">${started ? t('trail.continue.eyebrowResume') : t('trail.continue.eyebrowStart')}</div>
      <div class="tc-title">${u.title}${lessonLabel}</div>
      <div class="tc-sub">${metric}</div>
    </div>
    <button type="button" class="btn btn-primary tc-cta">${started ? t('common.continue') : t('common.start')}</button>
  `;
  card.querySelector('.tc-cta').addEventListener('click', () => openUnitDetail(u.id));
  const teacher = buildClassReviewBanner('trail');
  if (teacher){
    // Na mesma linha (quebra para baixo em tela estreita); o "fixo no topo" vale para a linha toda.
    const row = document.createElement('div');
    row.className = 'trail-continue-row';
    row.append(card, teacher);
    setTimeout(() => watchTrailContinueCard(card), 0);
    return row;
  }
  setTimeout(() => watchTrailContinueCard(card), 0);
  return card;
}

// Abre uma lição JÁ CONCLUÍDA em modo revisão, sem mexer no ponteiro de
// progresso real da unidade (ver comentário de STEP_STATE.lessonReview).
function openLessonReview(unitId, lessonIdx){
  STEP_STATE.lessonReview = { unitId, reviewIdx: lessonIdx };
  openUnitDetail(unitId);
}

// Fase 4b -- únicos pontos que Speed Review/Combinar/export Anki usam pra
// extrair texto de um card, trilha OU nativo (Note/CardInstance). Nunca
// leem `card.front`/`card.back_trans` soltos -- esses campos não existem
// mais num card nativo (ver buildEngineCardsFromRow, shared/flashcard-model.js).
// `cardOrPseudo` porque buildSpeedOptions() também gera pseudo-objetos só
// com `displayAnswerText` pras opções erradas de múltipla escolha (ver
// abaixo) -- cardAnswerText() aceita os dois sem o chamador precisar saber
// qual é qual.
function cardPromptText(cardOrPseudo){
  const view = resolveCardContentView(cardOrPseudo);
  return (view.kind === 'multiple_choice' ? view.prompt : view.front).text;
}

function cardAnswerText(cardOrPseudo){
  if ('displayAnswerText' in cardOrPseudo) return cardOrPseudo.displayAnswerText;
  const view = resolveCardContentView(cardOrPseudo);
  return view.kind === 'multiple_choice' ? view.correctText : view.back.text;
}

// ---------- Tela de seleção de modo de revisão (cards com contagem, estilo Memrise) ----------
// Fase 4 do sistema de alunas particulares (ver CLAUDE.md): filtro por
// ORIGEM do cartão ('all'/'study'/'teacher'), aplicado aqui -- o único
// pool base que TODA tela de revisão/prática já usa (Flashcard, Palavras
// Difíceis, Speed Review, Combinar, hero widget, mode-select). Um só
// ponto de checagem, mesmo padrão de isCardLessonCompleted() -- nunca
// reimplementar este filtro solto em outro lugar.
// Aba Revisão do painel Aluno (2026-10-14, pedido da autora): cartões da
// professora (origin 'teacher', Banco de Revisão) são revisão das AULAS, não
// da trilha -- saem da Revisão geral (Estudar tudo, modos, contagens, opção
// de origem) e só aparecem na aba Aluno > Revisão, cuja sessão liga
// STATE.reviewSessionClassReview. O progresso FSRS é o mesmo (nada apagado).
function isClassReviewCard(card){
  return !!card && card.origin === 'teacher';
}
// Sem vínculo ativo com a professora do cartão, ele some da aba Aluno > Revisão (e o item Aluno some se não sobrar nada),
// mas continua em STATE.cards e no save: o progresso volta junto com o vínculo (decisão da autora, 2026-10-15).
// undefined = ainda não se sabe (antes do boot ou offline): não esconde.
let CLASS_ACTIVE_TEACHER_ID;
function isActiveClassReviewCard(card){
  if (!isClassReviewCard(card)) return false;
  if (CLASS_ACTIVE_TEACHER_ID === undefined || !card.teacherId) return true;
  return card.teacherId === CLASS_ACTIVE_TEACHER_ID;
}
// Valor salvo 'teacher' (de antes da aba) vale como 'all'.
function effectiveReviewOriginFilter(){
  const filter = STATE.studySettings.reviewOriginFilter || 'all';
  return filter === 'teacher' ? 'all' : filter;
}
function matchesReviewOriginFilter(card){
  if (STATE.reviewSessionClassReview) return isActiveClassReviewCard(card) && (classReviewCategory() === 'tudo' || classCardCategory(card) === classReviewCategory());
  if (isClassReviewCard(card)) return false;
  const filter = effectiveReviewOriginFilter();
  return filter === 'all' || card.origin === filter;
}

// Pool da aba Aluno > Revisão (mesma elegibilidade, só cartões da professora).
function classReviewPool(category){
  const cat = category || 'tudo';
  return STATE.cards.filter(c => isActiveClassReviewCard(c) && isCardLessonCompleted(c) && (cat === 'tudo' || classCardCategory(c) === cat));
}
// Categorias da Revisão da aluna (2026-12-01; as mesmas do Modo aula, `rbItemCategory`): o tipo do item vai no cartão como tag `tipo-<tipo>`.
// palavras = vocabulário; gramática = estrutura + verbo; pronúncia; erros = erro corrigido. Sem tag de tipo (cartão antigo) = palavras.
const CLASS_REVIEW_CATEGORIES = ['palavras', 'gramatica', 'pronuncia', 'erros'];
function classCardCategory(card){
  const tag = (Array.isArray(card && card.tags) ? card.tags : []).find(x => typeof x === 'string' && x.startsWith('tipo-')) || '';
  const type = tag.slice(5);
  return type === 'estrutura' || type === 'verbo' ? 'gramatica' : type === 'pronuncia' ? 'pronuncia' : type === 'erro' ? 'erros' : 'palavras';
}
// Categoria escolhida nos chips de dentro da sessão dos cartões da professora (volta a 'tudo' ao abrir a sessão).
function classReviewCategory(){
  return STATE.classReviewCategory || 'tudo';
}
// Contagem por categoria tirada ao abrir a sessão (não cai conforme ela responde): { total, counts, present }.
function classReviewCategorySnapshot(){
  const counts = {}; CLASS_REVIEW_CATEGORIES.forEach(k => { counts[k] = classReviewTodayCount(k); });
  return { total: classReviewTodayCount(), counts, present: CLASS_REVIEW_CATEGORIES.filter(k => counts[k] > 0) };
}
// Chips de categoria no topo da sessão (só as que têm cartão hoje; somem se só há uma). Tocar recomeça a fila só com aquela categoria.
function renderClassReviewCats(){
  let el = document.getElementById('class-review-cats');
  const snap = STATE.classReviewCatSnapshot;
  if (!STATE.reviewSessionClassReview || !snap || snap.present.length < 2){ if (el) el.remove(); return; }
  if (!el){
    el = document.createElement('div');
    el.id = 'class-review-cats'; el.className = 'crb-cats'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', t('rb.catAria'));
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-k]'); if (!b) return;
      // Trocar de categoria NÃO desfaz nada: cada resposta já foi gravada no cartão (FSRS e Banco); a fila só é refeita com o que ainda vence.
      // O XP e o horário de início da sessão continuam os mesmos (o resumo do fim soma tudo).
      const keep = { at: STATE.reviewSessionStartedAt, xp: STATE.reviewSessionXpStart, done: (STATE.reviewSessionCarry || 0) + (STATE.reviewIndex || 0) };
      STATE.classReviewCategory = b.dataset.k; startReviewSession({ keepState: true });
      if (keep.at) { STATE.reviewSessionStartedAt = keep.at; STATE.reviewSessionXpStart = keep.xp; }
      STATE.reviewSessionCarry = keep.done; // respostas das filas anteriores entram no resumo do fim (P-069)
      renderClassReviewCats();
    });
    const content = document.getElementById('review-content');
    if (!content || !content.parentNode) return;
    content.parentNode.insertBefore(el, content);
  }
  const cur = classReviewCategory();
  el.innerHTML = ['tudo'].concat(snap.present).map(k => `<button type="button" class="crb-cat" data-k="${k}" aria-pressed="${cur === k}">${escapeHTML(t('rb.cat.' + k))} (${k === 'tudo' ? snap.total : snap.counts[k]})</button>`).join('');
}
// +N da aba Revisão do Aluno: o que a sessão entregaria hoje (mesma fila do "Estudar tudo").
function classReviewTodayCount(category){
  return getStudyQueue(classReviewPool(category), { scope: 'due', newCardsLimit: STATE.studySettings.newCardsPerDay }).length;
}

// Número no ícone do site instalado (decisão da autora, 2026-12-15; docs/numero-no-icone-proposta.md): o total de cartões
// da professora para hoje, o mesmo da faixa (classReviewTodayCount), aparece no ícone do site instalado (Badging API).
// Com 0, o número some. Só depois de os cartões carregarem (antes disso daria 0 e apagaria um número certo). Com o site
// fechado nada atualiza: o número fica o da última vez que o site foi aberto (limite aceito pela autora nesta etapa).
// Navegador sem o recurso, site aberto sem instalar ou iPhone sem as notificações aceitas: o navegador ignora ou recusa,
// sem erro para a aluna. Grátis para todas.
let appIconCountTimer = null;
function updateAppIconCount(){
  if (typeof navigator === 'undefined' || typeof navigator.setAppBadge !== 'function') return;
  if (typeof CARDS_READY_FOR_MISSIONS === 'undefined' || !CARDS_READY_FOR_MISSIONS) return;
  // P-181: sem conta (saiu, ou modo convidado) não mexe no ícone: uma volta para a aba ou um salvamento atrasado depois de
  // sair da conta regravaria o número de quem saiu (o SIGNED_OUT já apagou com clearAppIconCount).
  if (typeof CURRENT_USER === 'undefined' || !CURRENT_USER) return;
  // P-169: busca de cartões que falhou (sem internet, erro do servidor) daria 0 e apagaria um número certo; mesma trava
  // das missões (swapImpossibleRevisaoMission em shared/core/estado-trilha-desafios.js).
  if (typeof cardOriginsWithFailedFetch === 'function' && cardOriginsWithFailedFetch().length) return;
  let n = 0;
  try { n = classReviewTodayCount(); } catch (e) { return; }
  const done = n > 0 ? navigator.setAppBadge(n) : navigator.clearAppBadge();
  if (done && typeof done.catch === 'function') done.catch(() => {});
}
// Depois de cada salvamento (cartão revisado, aula, etc.): espera um pouco para juntar várias notas seguidas numa conta só.
function scheduleAppIconCount(){
  if (appIconCountTimer) clearTimeout(appIconCountTimer);
  appIconCountTimer = setTimeout(() => { appIconCountTimer = null; updateAppIconCount(); }, 800);
}
function clearAppIconCount(){
  // P-170: cancela a atualização agendada por um salvamento logo antes de sair da conta; senão ela regravaria o número
  // de quem saiu.
  if (appIconCountTimer){ clearTimeout(appIconCountTimer); appIconCountTimer = null; }
  if (typeof navigator === 'undefined' || typeof navigator.clearAppBadge !== 'function') return;
  const done = navigator.clearAppBadge();
  if (done && typeof done.catch === 'function') done.catch(() => {});
}

// Abre a sessão de Flashcard com o escopo "cartões da professora". Mesmo motor
// (startReviewSession/renderReviewView, modos de resposta do Banco), só o pool muda.
// "Volta certa" (opção B, autora 2026-12-21): ao sair, a aluna volta para onde estava ao abrir (Revisão, Estudo
// ou Aluno), não sempre para Aluno > Revisão. `from` força a origem (o link do e-mail abre direto aqui: Aluno).
function classReviewOriginNow(){
  const app = typeof document !== 'undefined' ? document.getElementById('app') : null;
  const tab = app && app.dataset ? app.dataset.activeTab : '';
  return tab === 'review' || tab === 'path' ? tab : 'student-panel';
}
function startClassReviewSession(from){
  STATE.classReviewOrigin = (from === 'review' || from === 'path' || from === 'student-panel') ? from : classReviewOriginNow();
  // No Aluno, volta para a seção em que estava (Mural, Revisão...); aberto de fora (link do e-mail), para Aluno > Revisão.
  STATE.classReviewOriginSection = (!from && STATE.classReviewOrigin === 'student-panel' && typeof STUDENT_PANEL_STATE !== 'undefined' && STUDENT_PANEL_STATE.section)
    ? STUDENT_PANEL_STATE.section : 'revisao';
  if (typeof switchTab === 'function') switchTab('review'); // zera escopos e mostra a Revisão
  STATE.reviewSessionUnitFilter = null;
  STATE.reviewSessionDeckId = null;
  STATE.reviewSessionMilestone = null;
  STATE.reviewSessionClassReview = true;
  STATE.classReviewCategory = 'tudo';
  STATE.classReviewCatSnapshot = classReviewCategorySnapshot();
  STATE.reviewActiveMode = 'flashcard';
  document.getElementById('review-mode-select-wrap').style.display = 'none';
  document.getElementById('review-session-wrap').style.display = 'block';
  document.getElementById('review-content').style.display = 'block';
  document.getElementById('speed-review-content').style.display = 'none';
  document.getElementById('match-review-content').style.display = 'none';
  syncReviewBackLink();
  startReviewSession();
  if (typeof routerNavigate === 'function') routerNavigate({ type: 'reviewSession', mode: 'class' });
}

// Sai da sessão de cartões da professora e volta para onde ela foi aberta (classReviewOrigin):
// Revisão, Estudo ou Aluno (no Aluno, a seção em que estava: Revisão, Mural...).
function backToClassReviewTab(){
  STATE.reviewSessionClassReview = false;
  renderClassReviewCats();
  const origin = STATE.classReviewOrigin || 'student-panel';
  STATE.classReviewOrigin = null;
  if (origin === 'review' || origin === 'path'){
    if (typeof switchTab === 'function') switchTab(origin); // a Revisão volta para a tela de escolha (switchTab zera a sessão)
    return;
  }
  if (typeof STUDENT_PANEL_STATE !== 'undefined') STUDENT_PANEL_STATE.section = STATE.classReviewOriginSection || 'revisao';
  STATE.classReviewOriginSection = null;
  if (typeof switchTab === 'function') switchTab('student-panel');
}
// Texto do botão de volta da sessão dos cartões da professora, conforme a origem.
function classReviewBackLabel(){
  const origin = STATE.classReviewOrigin || 'student-panel';
  return t(origin === 'review' ? 'review.backToReview' : origin === 'path' ? 'review.backToStudy' : 'review.backToStudent');
}

// Fase I (Tags): filtro de Review por Tag -- estado PRÓPRIO
// (STATE.studySettings.reviewTagFilter, lista de slugs), independente de
// reviewOriginFilter. Semântica: vazio = sem restrição; 1+ tags = OR (o
// card entra se a NOTE tiver pelo menos uma). A tag é da Note, então
// CardInstances irmãos (reverso, Cloze) passam/ficam juntos. Só SELECIONA
// cards elegíveis: nunca toca FSRS, Deck nem origem. cardMatchesTagFilter()
// vive em shared/flashcard-model.js (fonte única).
// 2026-10-06 (pedido da autora): o filtro de tags saiu de "Configurar" e
// fica só no Painel. Sem tela para mudar o valor, um filtro salvo antes
// restringiria a revisão sem a pessoa ver -- por isso a sessão não aplica
// mais nenhum filtro de tag (o valor salvo é ignorado).
function activeReviewTagFilter(){
  return [];
}

function matchesReviewTagFilter(card){
  return cardMatchesTagFilter(card, activeReviewTagFilter());
}

function eligibleReviewPool(){
  return STATE.cards.filter(isCardLessonCompleted).filter(matchesReviewOriginFilter).filter(matchesReviewTagFilter);
}

// Universo de onde a UI tira as tags disponíveis: o pool do Review geral
// SEM o próprio filtro de tag (senão selecionar uma tag esconderia as outras).
function reviewTagUniverse(){
  return STATE.cards.filter(isCardLessonCompleted).filter(matchesReviewOriginFilter);
}

// Fase H (hardening) -- precedência do Deck sobre reviewOriginFilter. Uma
// sessão iniciada EXPLICITAMENTE por um Deck tem o Deck como escopo
// autoritativo: elegibilidade normal (lição concluída / não arquivado, via
// isCardLessonCompleted) SEM a exclusão adicional por origem. O filtro de
// origem é preferência do Review GERAL (eligibleReviewPool acima, inalterada);
// aqui ele nunca é lido nem alterado, então STATE.studySettings.reviewOriginFilter
// continua persistido como estava ao entrar/sair de um Deck. Não é
// autorização -- quem decide o que a conta pode ver é o Deck Engine/RLS.
function eligibleDeckReviewPool(){
  return STATE.cards.filter(isCardLessonCompleted);
}

// Fase 12: REVISÕES DE HOJE (o que o motor decidiu que é hora de revisar
// agora) e SUAS PALAVRAS (estado geral do vocabulário, widget abaixo) são
// duas perguntas diferentes -- um aluno pode ter várias palavras "medianas"
// sem ter nenhuma revisão devida hoje, e isso não é um erro do app. Por
// isso ficam em blocos visualmente separados, cada um com sua própria
// legenda curta, em vez de um único número ambíguo.
//
// Fase 14 (teste de experiência real): "Revisões de hoje" precisa ser
// exatamente o que uma sessão de Flashcard vai de fato entregar -- usar
// cardsDueNow() aqui (sem teto) mostrava, por exemplo, "47 prontas" pra um
// aluno com 47 palavras nunca estudadas, mas startReviewSession() só serve
// até STATE.studySettings.newCardsPerDay novas por vez. O número que o
// aluno vê ANTES de entrar precisa bater com o que ele recebe ao entrar
// (mesmas opções de getStudyQueue que startReviewSession() usa).
// Projeto "Reorganização da experiência de revisão e prática": fonte ÚNICA
// da fila "devida agora" -- Flashcard (startReviewSession) e Speed Review
// (buildSpeedQueue) chamam a MESMA função, com as MESMAS opções. Nenhuma
// tela decide sozinha quem entra numa sessão de revisão (Fase 8 do
// projeto: "não pode haver getDueCards() e outra função independente como
// getMediumWords() pra determinar o Speed Review").
function dueReviewQueueOptions(){
  return {
    scope: 'due',
    newCardsLimit: STATE.studySettings.newCardsPerDay,
    limit: sessionIntensityToLimit(STATE.studySettings.sessionIntensity)
  };
}

function buildDueReviewQueue(pool){
  return getStudyQueue(pool, dueReviewQueueOptions());
}

// Contagem HONESTA (Fase 8 do projeto): quantas revisões existem de
// verdade (sem o teto de "Intensidade da sessão") vs quantas cabem nesta
// sessão. Quando os dois números divergem, a interface precisa mostrar os
// dois -- nunca esconder revisões reais atrás do teto de sessão como se
// elas não existissem (ver renderReviewTodayWidget).
function trueDueReviewCount(pool){
  return getStudyQueue(pool, { scope: 'due', newCardsLimit: STATE.studySettings.newCardsPerDay }).length;
}

function todaysReviewCount(pool){
  return buildDueReviewQueue(pool).length;
}

// ---------- Filtro de fila (2ª sessão de grilling) ----------
// A primeira reformulação (acima: dueCount escondido atrás do teto de
// sessão) resolveu a repetição mas escondeu demais -- a autora achou o
// número "muito escondido" e pediu pra sempre mostrar o total REAL
// (trueCount) em destaque, com um jeito explícito de escolher COMO
// consumir essa fila, em vez de aceitar o corte da Intensidade da sessão
// em silêncio.
//
// 'all'    -- ignora o teto de Intensidade da sessão (scope:'due' sem
//             `limit`) -- ainda respeita newCardsPerDay, que é ritmo de
//             aprendizado de palavra NOVA, não tamanho de sessão de
//             revisão (não faz sentido "Todas" empurrar 50 palavras nunca
//             vistas de uma vez só).
// 'hard'   -- alias direto de getStudyQueue(scope:'hard') -- MESMA fila
//             que "Palavras difíceis" em PRATICAR usa (Regra 6: nunca dois
//             critérios diferentes disputando o nome "difícil"). Sem teto
//             de sessão de propósito, igual ao modo dedicado já era.
// 'oldest' (padrão) -- exatamente a seleção de sempre (devida + novas,
//             capada pela Intensidade da sessão), só REORDENADA: entre as
//             já estudadas, due mais antigo primeiro (novas, due
//             irrelevante pra "atraso", continuam depois, na ordem que já
//             tinham). Ver startReviewSession/buildSpeedQueue -- shuffle
//             precisa ser pulado só pra este filtro, senão a ordem não
//             sobrevive até a tela.
function reviewFilterQueue(filter, pool){
  // Prop 5 (ver CLAUDE.md, "7 propostas") -- não lê mais
  // STATE.studySettings.reviewFilter como fallback (o controle que
  // escrevia esse valor foi removido da UI); todo call site que não passa
  // `filter` explícito recebe 'oldest' sempre, mesmo se a conta tiver um
  // valor diferente salvo de antes da remoção (nunca apagado do banco, só
  // parou de ser aplicado).
  filter = filter || 'oldest';
  if (filter === 'hard') return getStudyQueue(pool, { scope: 'hard' });
  if (filter === 'all') return getStudyQueue(pool, { scope: 'due', newCardsLimit: STATE.studySettings.newCardsPerDay });
  const queue = getStudyQueue(pool, { scope: 'due', newCardsLimit: STATE.studySettings.newCardsPerDay });
  queue.sort((a, b) => (cardStudyBucket(a) !== 'new' ? a.due : Infinity) - (cardStudyBucket(b) !== 'new' ? b.due : Infinity));
  return queue.slice(0, sessionIntensityToLimit(STATE.studySettings.sessionIntensity));
}

// Bloco hero (topo da Revisão): número grande = trueCount, sempre o total
// real pendente, nunca o cortado pela sessão -- fixo, não muda com nenhum
// filtro. Prop 5 (ver CLAUDE.md, "7 propostas") -- "Filtro de fila" (e o
// indicador "Filtro: X" que ficava aqui embaixo do número) foi removido
// da UI de propósito; REVIEW_FILTER_LABELS continua existindo só porque
// reviewFilterQueue()/getStudyQueue() ainda usam os 3 valores
// internamente (o que mudou é que a aluna não escolhe mais entre eles).
// Filtros de sessão (origem/tag, em "Configurar") valem para "Estudar
// tudo", mas não para a tabela de Decks. Resumo para avisar quando estão ativos.
function reviewSessionFilterSummary(){
  const parts = [];
  const origin = effectiveReviewOriginFilter();
  if (origin !== 'all') parts.push(REVIEW_ORIGIN_LABELS[origin] || origin);
  const tags = activeReviewTagFilter();
  if (tags.length) parts.push(tags.map(t => friendlyTagLabel(t)).join(', '));
  return parts.join(' · ');
}

// "Estudar tudo" (todos os Decks juntos) fica embaixo da tabela de Decks; as
// contagens por Deck já estão na tabela, então aqui não há números. Aviso
// quando um filtro de sessão (origem/tag, em "Configurar") está ativo.
// Com a faixa dos cartões da professora na tela, "Estudar tudo" vira "Estudar a trilha": esse botão não inclui os cartões dela.
// Sem nada para estudar fora dela, o resumo diz que faltam só os cartões da professora (antes dizia "tudo em dia"; 2026-12-03).
// Com a faixa visível, o botão geral diz o que ele estuda: "Estudar a trilha" só se há cartão da trilha na fila; sem trilha
// (o /pt, ou quem só tem cartões próprios), "Estudar meus decks" (2026-12-21: o /pt dizia "Study the path" sem ter trilha).
function reviewPoolHasStudyCards(pool){
  return (pool || []).some(c => c && c.origin === 'study');
}
function classBannerVisible(){
  try { return classReviewTodayCount() > 0; } catch (e) { return false; }
}
// O bloco dos cartões da professora está na Revisão (opção A: sempre que há cartões dela, mesmo sem nada para hoje). Com ele na
// tela, o botão geral não pode dizer "Estudar tudo": não inclui os cartões dela.
function classBlockVisible(){
  try { return classReviewPool().length > 0; } catch (e) { return false; }
}

function renderReviewTodayWidget(){
  const wrap = document.getElementById('review-today-widget');
  if (!wrap) return;
  const pool = eligibleReviewPool();
  const queue = getStudyQueue(pool, { scope: 'due', newCardsLimit: STATE.studySettings.newCardsPerDay });
  const split = { new: 0, learning: 0, review: 0 };
  queue.forEach(c => { split[cardStudyBucket(c)]++; });
  const trueCount = queue.length;
  const filterSummary = reviewSessionFilterSummary();
  const filterNote = filterSummary
    ? `<div class="review-today-filter">${t('review.today.filter', { filter: escapeHTML(filterSummary) })} · <button type="button" class="admin-select-link review-today-filter-clear" id="review-today-filter-clear">${escapeHTML(t('review.today.clearFilter'))}</button></div>`
    : '';
  const num = (n, cls, label) => `<div class="review-today-col"><div class="review-today-count ${n ? cls : 'is-zero'}">${n}</div><div class="review-today-col-label">${label}</div></div>`;
  wrap.innerHTML = `
    <div class="review-today-strip">
      <div class="review-today-split" aria-label="${escapeHTML(t('review.today.aria', { new: split.new, learning: split.learning, review: split.review }))}">
        ${num(split.new, 'is-new', escapeHTML(t('review.count.new')))}${num(split.learning, 'is-learning', escapeHTML(t('review.count.learning')))}${num(split.review, 'is-review', escapeHTML(t('review.count.review')))}
      </div>
      <div class="review-today-go">
        ${trueCount ? `<button class="btn btn-secondary review-short-btn" id="review-short-btn" title="${escapeHTML(t('review.today.shortTitle'))}">${escapeHTML(t('review.today.short'))}</button>
        <button class="btn btn-primary review-study-all-btn" id="review-study-all-btn">${escapeHTML(t(classBlockVisible() ? (reviewPoolHasStudyCards(pool) ? 'review.today.studyPath' : 'review.today.studyMyDecks') : 'review.today.studyAll', { n: trueCount }))}</button>`
        : `<span class="review-today-done">${escapeHTML(t(classBannerVisible() ? 'review.today.onlyTeacher' : 'review.today.upToDate'))}</span>`}
      </div>
    </div>
    ${filterNote}
  `;
  document.getElementById('review-study-all-btn')?.addEventListener('click', () => openReviewSession('flashcard'));
  document.getElementById('review-short-btn')?.addEventListener('click', () => openReviewSession('flashcard', { short: true }));
  document.getElementById('review-today-filter-clear')?.addEventListener('click', () => {
    updateStudySetting({ reviewOriginFilter: 'all', reviewTagFilter: [] });
    renderReviewModeSelect();
  });
}

// Projeto "Reorganização da experiência de revisão e prática": a tela de
// Revisão deixou de ser 4 blocos equivalentes. Agora responde só 2
// perguntas: "o que eu preciso revisar agora?" (REVISAR -- Flashcard e
// Speed Review, a MESMA fila devida, só apresentações diferentes) e "o que
// eu posso praticar quando quiser, vencido ou não?" (PRATICAR -- Palavras
// difíceis e Combinar, sempre disponíveis, nunca criam um 2º agendamento).
function renderReviewModeSelect(){
  const pool = eligibleReviewPool();
  // Revisão rápida: um número só, o que o JOGO vai mostrar (speedReviewTodayCount);
  // com 0 o cartão fica desativado e sem texto de motivo, o 0 já explica
  // (decisão da autora, 2026-12-04; antes copiava Novo/Aprendendo/Revisar da tabela).
  const speedCount = speedReviewTodayCount();
  // Fase 7 (projeto anterior): Palavras Difíceis NÃO depende de estar due
  // -- "precisa revisar agora" (REVISAR) e "é uma palavra difícil"
  // (PRATICAR) são perguntas diferentes. getStudyQueue(scope:'hard') usa
  // o difficulty do FSRS, nunca due.
  const hardCards = getStudyQueue(pool, { scope: 'hard' });
  const hardCount = hardCards.length;
  // Recordes (shared/review-extras.js). Ja saíram da lista = palavras que já
  // estiveram em Palavras difíceis e hoje não estão mais.
  if (updateHardSeen(hardCards)) saveState();
  const hardLeft = hardLeftCount(pool, hardCards);
  const rec = reviewRecords();

  renderReviewTodayWidget();
  const widgetEl = document.getElementById('review-today-widget');
  if (widgetEl){
    const old = document.getElementById('class-review-banner');
    if (old) old.remove();
    const oldLink = document.getElementById('class-import-link');
    if (oldLink) oldLink.remove();
    // Faixa com cartões para hoje; sem nada para hoje, a linha discreta (opção B, 2026-12-21). Uma só, nunca as duas.
    // Bloco fixo dos cartões da professora (opção A, 2026-12-21): aparece sempre que ela tem cartões, com ou sem nada para hoje.
    const banner = buildClassReviewBlock();
    if (banner){ banner.id = 'class-review-banner'; widgetEl.parentNode.insertBefore(banner, widgetEl); }
    // Só cartões da professora (nada da trilha nem dos Meus Decks, como no /pt sem cartões próprios): o resumo geral ficaria
    // zerado logo abaixo do bloco, repetindo-o; some até haver o que estudar fora dos cartões dela.
    widgetEl.style.display = banner && !eligibleReviewPool().length ? 'none' : '';
    // "Trazer meu progresso" (shared/progresso-trazer.js): link pequeno sob o bloco. P-077: sem o bloco, logo acima do resumo de hoje.
    const imp = typeof buildBankProgressLink === 'function' ? buildBankProgressLink() : null;
    if (imp) widgetEl.parentNode.insertBefore(imp, banner ? banner.nextSibling : widgetEl);
  }
  // Navegador de Decks (shared/deck-browser.js): tabela Deck | Novo | Aprendendo | Revisar.
  if (typeof renderReviewDeckTable === 'function') renderReviewDeckTable();

  // K2-F: Combinar é vocabulário -> conta palavras (projeção A na trilha), não CardInstances.
  const matchWordCount = projectStudyWordsToA(pool).length;
  const praticarEl = document.getElementById('review-mode-cards-praticar');
  praticarEl.innerHTML = `
    <button class="review-mode-card" id="mode-card-speed" ${speedCount === 0 ? 'disabled' : ''}>
      <div class="icon">⚡</div>
      <div class="name">${t('review.mode.speed.name')}</div>
      <div class="count">${speedCount}</div>
      <div class="desc">${rec.speedBestScore ? t('review.records.yourRecord', { record: speedRecordText(rec) }) : (speedCount === 0 ? '' : t('review.records.againstClock'))}</div>
    </button>
    <button class="review-mode-card" id="mode-card-hard" ${hardCount === 0 ? 'disabled' : ''}>
      <div class="icon">🔥</div>
      <div class="name">${t('review.mode.hard.name')}</div>
      <div class="count">${hardCount}</div>
      <div class="desc">${hardLeft ? t('review.records.leftList', { n: hardLeft }) : (hardCount === 0 ? t('review.mode.hard.empty') : t('review.mode.hard.desc'))}</div>
    </button>
    <button class="review-mode-card" id="mode-card-match" ${matchWordCount < 10 ? 'disabled' : ''}>
      <div class="icon">🧩</div>
      <div class="name">${t('review.mode.match.name')}</div>
      <div class="count">${matchWordCount}</div>
      <div class="desc">${matchWordCount < 10 ? t('review.mode.match.needWords', { n: 10 }) : (rec.matchBestMs ? t('review.records.yourRecord', { record: formatRecordSeconds(rec.matchBestMs) }) : t('review.mode.match.desc'))}</div>
    </button>
  `;
  const weekEl = document.getElementById('review-week');
  if (weekEl) weekEl.innerHTML = reviewWeekHTML(pool);
  document.getElementById('mode-card-speed').addEventListener('click', () => openReviewSession('speed'));
  document.getElementById('mode-card-hard').addEventListener('click', () => openReviewSession('hard'));
  document.getElementById('mode-card-match').addEventListener('click', () => openReviewSession('match'));
}

// Link de voltar da sessão: "Voltar ao Deck" quando a sessão veio de um Deck.
function syncReviewBackLink(){
  const el = document.getElementById('review-back-to-modes');
  if (el) el.textContent = t(STATE.reviewSessionClassReview ? 'review.exitSession' : STATE.reviewSessionDeckId != null ? 'review.backToDeck' : 'review.backToModes');
}

function startSpeedReview(){
  // A3: nada da sessão anterior (cronômetro, próxima pergunta agendada) passa para esta.
  if (typeof stopSpeedSession === 'function') stopSpeedSession();
  SPEED_STATE.session = (SPEED_STATE.session || 0) + 1;
  holdBadgeCelebrations();
  trackEvent('lesson_start', 'speed_review', null);
  SPEED_STATE.queue = buildSpeedQueue();
  SPEED_STATE.index = 0;
  SPEED_STATE.hearts = 3;
  SPEED_STATE.score = 0;
  SPEED_STATE.xpPaid = 0; // XP pago ao fim da rodada (só na 1ª do dia), mostrado no resumo
  SPEED_STATE.correctCount = 0;
  SPEED_STATE.streak = 0;
  SPEED_STATE.bestStreak = 0;
  SPEED_STATE.active = true;
  SPEED_STATE.dailyCounted = false;
  renderSpeedReview();
}

// Um cartão só entra na revisão depois que a LIÇÃO que ensina aquela
// palavra foi realmente concluída -- "unidade começada" sozinho não basta:
// abrir a unidade e terminar só a lição 1 já marcava started=true pra
// unidade inteira, e como todo cartão novo nasce com due=0 (sempre "vencido"
// pra cardsDueNow), o vocabulário de lições 2+ nunca vistas entrava na fila
// de revisão junto.
function isCardLessonCompleted(card){
  // Fase 3 do sistema de alunas particulares (ver CLAUDE.md): cartão de
  // professora não pertence a nenhuma unidade/lição -- o gate aqui não se
  // aplica a ele. Elegibilidade própria: só entra na fila de revisão
  // enquanto a professora não arquivou o cartão (flashcardStatus, espelha
  // `teacher_flashcards.status`, atualizado a cada mergeTeacherFlashcardsIntoState()).
  // Fase 5: cartão autorado pela própria aluna (origin==='self',
  // own_flashcards) segue exatamente o mesmo caso -- também não
  // pertence a unidade nenhuma, também usa `flashcardStatus` (espelha
  // `own_flashcards.status`) como único critério de elegibilidade.
  if (card.origin === 'teacher' || card.origin === 'self') return card.flashcardStatus === 'active';
  // Etapa 0 do currículo (docs/i18n/curriculo/04-lacunas-e-propostas-fr.md 2.3 item 8): cartão que já passou pelo
  // portão uma vez passa sempre (mover a palavra para uma unidade ainda não feita não a tira da Revisão).
  // A marca só é gravada em item com chave estável (`studyKey`; fr e zh desde o C1 da paridade).
  if (card.released) return true;
  // O portão de lição de sempre (função interna: os testes extraem isCardLessonCompleted inteira do texto).
  const passesGate = () => {
    const prog = STATE.unitProgress[card.unitId];
    // A0 (Fase 0 da trilha, 06/10/2026): unidade CONCLUÍDA libera todos os
    // cartões dela. Antes só `lessonIdx < prog.lessonIdx` decidia, mas
    // `lessonIdx` volta a 0 ao concluir a unidade -- o cartão saía da Revisão.
    if (prog?.completed) return true;
    if (!prog?.started) return false;
    const unit = UNITS.find(u => u.id === card.unitId);
    // Cartão "Na frase": entra com a lição da palavra que o apresenta (gateVocabIdx).
    const gateIdx = card.vocabIdx != null ? card.vocabIdx : card.gateVocabIdx;
    const lessonIdx = unit ? lessonIndexForVocabIdx(unit, gateIdx) : -1;
    // Sem lição conhecida pra esse vocabIdx: só libera se a unidade inteira
    // já foi concluída (mais seguro que arriscar mostrar algo nunca ensinado).
    if (lessonIdx === -1) return !!prog.completed;
    return lessonIdx < prog.lessonIdx;
  };
  const passed = passesGate();
  if (passed && card.studyKey) card.released = true;
  return passed;
}

function startReviewSession(opts){
  holdBadgeCelebrations();
  // opts.keepState: troca de categoria dentro da MESMA sessão da professora (P-070): não conta lição nova e não perde o histórico.
  if (!(opts && opts.keepState)) trackEvent('lesson_start', 'flashcard_review', null);
  // eligibleReviewPool() (não STATE.cards.filter(isCardLessonCompleted)
  // solto): mesma função que a tela de modo/hero widget já usa pra contar
  // -- Fase 4 do sistema de alunas particulares (ver CLAUDE.md) adicionou
  // o filtro por origem lá dentro, então a sessão de verdade precisa
  // consumir a MESMA fonte, senão a prévia da tela de config mentiria
  // sobre o que a sessão realmente inclui. Estudar uma unidade específica
  // (STATE.reviewSessionUnitFilter) continua fora do filtro de origem --
  // é uma ação deliberada vinda da trilha, e cartão de professora nunca
  // pertence a uma unidade (`unitId: null`) mesmo, então nunca entraria
  // aqui de qualquer forma.
  const pool = STATE.reviewSessionUnitFilter
    ? STATE.cards.filter(c => c.unitId === STATE.reviewSessionUnitFilter && isCardLessonCompleted(c))
    // Revisão geral: só cartões de lições que você já concluiu de verdade.
    : eligibleReviewPool();

  // Fase 4 (projeto anterior): seleção centralizada em getStudyQueue()
  // (shared/study-queue.js) -- due primeiro, mais um lote limitado de
  // cartões novos (scope 'due'), ou due primeiro seguido do resto do pool
  // ao estudar uma unidade específica (scope 'unit'). Estudar uma unidade
  // específica mostra ela inteira, sem corte artificial de intensidade.
  // Revisão geral usa reviewFilterQueue() (2ª sessão de grilling) -- a
  // MESMA função que Speed Review chama (ver buildSpeedQueue) -- fonte
  // única da fila REVISAR, agora sensível ao filtro escolhido na tela
  // (Todas/Mais difíceis primeiro/Mais antigas primeiro).
  // Prop 5 (ver CLAUDE.md, "7 propostas") -- "Filtro de fila" removido da
  // UI, comportamento travado em 'oldest' (ver buildSpeedQueue()).
  const queue = STATE.reviewSessionUnitFilter
    ? getStudyQueue(pool, { scope: 'unit', newCardsLimit: STATE.studySettings.newCardsPerDay })
    : reviewFilterQueue('oldest', pool);

  // K2-G: a sessão só decide QUAL CardInstance é estudado; a direção (A/B) é
  // estrutural do próprio CardInstance (frontFieldIndex/backFieldIndex).

  // "Mais antigas primeiro" só cumpre o que promete se a ordem sobreviver
  // até a tela -- embaralhar (como sempre foi) destruiria exatamente essa
  // ordem. Unidade específica continua embaralhada, como sempre.
  const shouldShuffle = !!STATE.reviewSessionUnitFilter;
  STATE.reviewQueue = shouldShuffle ? shuffle(queue) : queue;
  // Sessão de 5 minutos (shared/review-extras.js): mesma fila, mais curta.
  if (opts && opts.short && !STATE.reviewSessionUnitFilter) STATE.reviewQueue = shortReviewQueue(STATE.reviewQueue);
  STATE.reviewIndex = 0;
  // Fase 6C.1/6C.2/6C.3 -- descarta o localState (Normal/Múltipla escolha/
  // Digite a resposta/Cloze) da sessão anterior, se houver; renderReviewView()
  // cria um novo, tipado pro card atual, na primeira renderização. Fase
  // 6C.2 eliminou STATE.reviewMCPicked/STATE.reviewMCCorrect; Fase 6C.3
  // eliminou STATE.reviewClozeAnswered (Cloze migrou 100% pra este slot
  // único, mesmo padrão dos outros 3 tipos) -- não há mais nenhum campo
  // solto de tipo pra zerar aqui.
  STATE.reviewSessionStartedAt = Date.now(); STATE.reviewSessionXpStart = STATE.xp;
  STATE.reviewCardState = null;
  if (!(opts && opts.keepState)){
    STATE.reviewHistory = [];
    STATE.reviewPeek = null;
    STATE.reviewRequeued = {};
  } else { STATE.reviewPeek = null; } // histórico (cartões já respondidos) e refilas continuam; só sai do "espiar" aberto
  STATE.reviewSessionCarry = 0;
  renderReviewView();
  renderClassReviewCats();
}

// D4 -- "integre getDeckCounts() ao domínio de Review": a única mudança
// real é QUAL pool passar -- eligibleReviewPool() (lição concluída + não
// arquivado + filtro de origem já aplicados), nunca STATE.cards cru. Zero
// código de contagem novo -- getDeckCounts()/bucketCardState()/
// countReviewCards() (shared/deck-engine.js) já fazem tudo, inclusive
// separar ESTADO (New/Learning, via card.state) de DISPONIBILIDADE (Review
// due-agora, via cardsDueNow()) -- ver comentário completo lá.
function deckCountsForReview(deckId){
  return getDeckCounts(STATE.decks, deckId, eligibleDeckReviewPool());
}

// D15 (estados vazios) -- domínio precisa diferenciar "Deck vazio" de
// "Deck tem cards mas nada due" de "tem cards não elegíveis/arquivados",
// sem inventar nenhuma UX nova (nenhuma tela consome isto ainda). Um único
// objeto, computado 2x com o MESMO getStudyScopeForDeck() (nunca uma 2ª
// implementação de filtro por subtree) -- 1x sobre STATE.cards cru (pra
// enxergar arquivado/não-elegível também) e 1x sobre o pool elegível (pra
// contar o que a Revisão de fato usaria). totalCards/eligibleCards/
// archivedCards já bastam pra uma UI futura distinguir os 7 casos da seção
// 15 sem recalcular nada por conta própria.
function deckReviewSummary(deckId){
  const decks = STATE.decks || [];
  const allScoped = getStudyScopeForDeck(decks, deckId, STATE.cards);
  const eligiblePool = eligibleDeckReviewPool();
  const eligibleScoped = getStudyScopeForDeck(decks, deckId, eligiblePool);
  const counts = getDeckCounts(decks, deckId, eligiblePool);
  return {
    deckId,
    totalCards: allScoped.length,
    eligibleCards: eligibleScoped.length,
    archivedCards: allScoped.filter(c => c.flashcardStatus === 'archived').length,
    new: counts.new,
    learning: counts.learning,
    review: counts.review,
    due: counts.due,
  };
}

// Fase 6D.7 (ver CLAUDE.md) -- único ponto de acoplamento residual dos 4
// renderers extraídos na Fase 6C a STATE.reviewQueue/reviewIndex (posição
// na fila real de Review -- contabilidade de SESSÃO, nunca estado
// efêmero de interação; a proibição da Fase 6C nunca foi sobre isto, ver
// comentário original de renderNormalCard mais abaixo). Preview (Fase
// 6D.7, shared/flashcard-preview.js) nunca tem uma fila real de Review --
// `card.__isPreviewCard` (setado SÓ por aquele arquivo, nunca por nenhum
// card real de STATE.cards) troca a barra de progresso por um rótulo
// "Pré-visualização" em vez de ler STATE.reviewQueue (que valeria 0/NaN
// fora de uma sessão de Review de verdade). Esta é a alteração MÍNIMA
// necessária pra permitir o contrato compartilhado renderer(mountEl,
// card, localState, callbacks) sem alterar o comportamento real de
// Review -- quando `card.__isPreviewCard` é falso/ausente (SEMPRE o caso
// pra cartão real), o HTML produzido é byte a byte idêntico ao de antes
// desta fase.
function reviewProgressBarHTML(card){
  if (card.__isPreviewCard){
    return `<div class="review-progress"><div class="review-progress-count">${t('review.previewLabel')}</div></div>`;
  }
  const pct = Math.round((STATE.reviewIndex / STATE.reviewQueue.length) * 100);
  return `
    <div class="review-progress">
      <div class="review-progress-bar"><div class="review-progress-fill" style="width:${pct}%"></div></div>
      <div class="review-progress-count">${STATE.reviewIndex+1} / ${STATE.reviewQueue.length}</div>
    </div>
  `;
}


// XP da Revisão (decisão da autora, 2026-10-15): valor fixo por nota (XP_PER_GRADE em shared/srs.js), SEM redução
// para cartão maduro, para não desestimular a revisão ao longo do tempo. Errei = 0 (addXP(0) não faz nada).
// `intervalBefore` continua na assinatura só porque os chamadores (fr e zh) já o passam; não entra mais no cálculo.
function reviewXP(intervalBefore, grade){
  return XP_PER_GRADE[grade] || 0;
}

// Voltar (cartões da professora): foto dos campos simples do cartão (FSRS) antes da nota, para poder trocar a nota depois.
function reviewCardSnapshot(card){
  const o = {};
  Object.keys(card).forEach(k => { const v = card[k]; if (v === null || ['string', 'number', 'boolean'].indexOf(typeof v) >= 0) o[k] = v; });
  return o;
}
function subtractReviewXP(n){
  STATE.xp = Math.max(0, STATE.xp - n);
  ensurePeriodXp();
  STATE.periodXp.amount = Math.max(0, STATE.periodXp.amount - n);
  ensureDailyBucket();
  STATE.daily.xp = Math.max(0, STATE.daily.xp - n);
}
// Já existe uma resposta mais nova do MESMO cartão (voltou como reforço de "Errei"): só a mais recente pode mudar.
function reviewEntryLocked(idx){
  const h = STATE.reviewHistory || [];
  return h.some((x, i) => i > idx && x.card === h[idx].card);
}
// Botão "Voltar" fixo ABAIXO do cartão, na esquerda (fora de #review-content, que os cartões refazem a cada toque).
function syncReviewPrevRow(show){
  const content = document.getElementById('review-content');
  if (!content) return;
  let row = document.getElementById('review-prev-row');
  if (!row){
    row = document.createElement('div');
    row.id = 'review-prev-row';
    row.className = 'review-prev-row';
    content.insertAdjacentElement('afterend', row);
  }
  const want = !!show && STATE.reviewSessionClassReview && STATE.reviewHistory && STATE.reviewHistory.length > 0;
  row.hidden = !want;
  row.innerHTML = want ? `<button type="button" class="review-prev-btn" id="review-prev-btn" aria-label="${escapeHTML(t('review.prev.aria'))}">‹ ${escapeHTML(t('review.prev'))}</button>` : '';
}
function reviewGoBack(){
  const h = STATE.reviewHistory || [];
  if (!STATE.reviewSessionClassReview || !h.length) return;
  STATE.reviewPeek = h.length - 1;
  renderReviewView();
}
function regradeReviewEntry(idx, newGrade){
  const h = STATE.reviewHistory || [];
  const e = h[idx];
  if (!e || e.grade === newGrade || reviewEntryLocked(idx)) return;
  const card = e.card;
  Object.assign(card, e.snap);
  applyMemoryGrade(card, newGrade);
  const newXp = reviewXP(0, newGrade);
  const delta = newXp - e.xp;
  if (delta > 0) addXP(delta, { quiet: true });
  else if (delta < 0) subtractReviewXP(-delta);
  const q = STATE.reviewQueue;
  if (e.requeued && newGrade !== 0){
    const at = q.lastIndexOf(card);
    if (at >= STATE.reviewIndex) q.splice(at, 1);
    e.requeued = false;
    if (STATE.reviewRequeued) delete STATE.reviewRequeued[card.id];
  } else if (!e.requeued && newGrade === 0 && q.length - STATE.reviewIndex >= 3 && !(STATE.reviewRequeued && STATE.reviewRequeued[card.id]) && matchesReviewOriginFilter(card)){ // P-148: cartão de outra categoria (fila anterior) não entra no fim desta fila
    q.push(card);
    e.requeued = true;
    if (!STATE.reviewRequeued) STATE.reviewRequeued = {};
    STATE.reviewRequeued[card.id] = true;
  }
  if (typeof logBankHomeStudy === 'function'){
    const kind = e.local && e.local.kind;
    logBankHomeStudy(card, newGrade, kind === 'type_answer' || kind === 'cloze', { correction: true, typedText: e.local && e.local.typedAnswer });
  }
  e.grade = newGrade;
  e.xp = newXp;
  saveState();
  renderTopbarStats();
  showToast(t('review.peek.changed'));
  renderReviewView();
}
function reviewPeekBodyHTML(e){
  const card = e.card, view = resolveCardContentView(card), L = e.local || {};
  const box = (label, text) => `<div class="review-peek-line"><small>${escapeHTML(label)}</small><div>${escapeHTML(text)}</div></div>`;
  let html = '';
  if (view.kind === 'cloze'){
    const sentence = renderClozeText(view.rawSentenceText, view.markId, { reveal: true });
    html += `<div class="review-peek-line"><div>${escapeHTML(sentence)}</div></div>`;
  } else if (view.kind === 'type_answer' || view.kind === 'multiple_choice'){
    html += `<div class="review-peek-line"><div>${escapeHTML(view.prompt ? view.prompt.text : '')}</div></div>`;
  } else {
    html += `<div class="review-peek-line"><div>${escapeHTML(view.front ? view.front.text : '')}</div></div>`;
  }
  const answer = view.kind === 'normal' ? (view.back ? view.back.text : '') : view.kind === 'multiple_choice' ? view.correctText : view.displayAnswerText;
  html += `<div class="review-peek-line is-answer"><strong>${escapeHTML(answer || '')}</strong></div>`;
  if ((view.kind === 'type_answer' || view.kind === 'cloze') && L.typedAnswer) html += box(t('review.peek.typed', { text: L.typedAnswer }), '');
  if (view.kind === 'multiple_choice' && L.shuffledOptions && L.selectedIndex != null && L.shuffledOptions[L.selectedIndex] != null){
    const o = L.shuffledOptions[L.selectedIndex];
    html += box(t('review.peek.chose', { text: typeof o === 'string' ? o : (o && o.text) || '' }), '');
  }
  return html + reviewObservationHTML(card);
}
function renderReviewPeek(el){
  const h = STATE.reviewHistory, i = STATE.reviewPeek, e = h[i];
  const locked = reviewEntryLocked(i);
  const now = Date.now();
  const gradeKeys = [[0, 'again'], [1, 'hard'], [2, 'good'], [3, 'easy']];
  const cur = e.grade;
  el.innerHTML = `
    <div class="review-peek" data-peek-index="${i}">
      <div class="review-peek-head">
        <button type="button" class="review-prev-btn" id="review-peek-older" ${i > 0 ? '' : 'hidden'}>‹ ${escapeHTML(t('review.prev'))}</button>
        <span class="review-peek-title">${escapeHTML(t('review.peek.title'))}</span>
      </div>
      <div class="review-peek-card">${reviewPeekBodyHTML(e)}</div>
      <div class="review-peek-note">${escapeHTML(t('review.peek.yourNote', { grade: t('review.grade.' + gradeKeys.find(x => x[0] === cur)[1]) }))} · ${escapeHTML(t('review.peek.change'))}</div>
      ${locked ? `<div class="review-peek-locked">${escapeHTML(t('review.peek.locked'))}</div>` : ''}
      <div class="grade-buttons review-peek-grades">${gradeKeys.map(([g, k]) =>
        `<button type="button" class="grade-btn grade-${k}${g === cur ? ' is-current' : ''}" data-peek-grade="${g}" aria-pressed="${g === cur}" ${locked ? 'disabled' : ''}>${escapeHTML(t('review.grade.' + k))}<small>${escapeHTML(formatReviewInterval(previewNextIntervalDays(Object.assign({}, e.card, e.snap), g, now)))}</small></button>`).join('')}</div>
      <button type="button" class="btn btn-primary btn-block" id="review-peek-newer">${escapeHTML(t('review.peek.next'))}</button>
    </div>`;
}
// Cliques do "Voltar" e da tela do cartão anterior (o HTML da sessão é refeito a cada resposta, por isso delegado).
document.addEventListener('click', ev => {
  const tg = ev.target && ev.target.closest ? ev.target.closest('#review-prev-btn, #review-peek-older, #review-peek-newer, [data-peek-grade]') : null;
  if (!tg || STATE.reviewPeek == null && tg.id !== 'review-prev-btn') return;
  if (tg.id === 'review-prev-btn') return reviewGoBack();
  if (tg.id === 'review-peek-older'){ if (STATE.reviewPeek > 0){ STATE.reviewPeek -= 1; renderReviewView(); } return; }
  if (tg.id === 'review-peek-newer'){ STATE.reviewPeek = null; renderReviewView(); return; }
  regradeReviewEntry(STATE.reviewPeek, Number(tg.dataset.peekGrade));
});

function gradeCurrentCard(grade){
  const card = STATE.reviewQueue[STATE.reviewIndex];
  // O cartão avaliado sai da pilha deslizando quando o próximo for desenhado (shared/movimento.js, autora, 2026-12-12).
  if (typeof movPilhaGuardar === 'function') movPilhaGuardar(document.querySelector('#review-content #flashcard'));
  // Atrasada de verdade = venceu ANTES de hoje, não só "due agora" (toda
  // carta na fila já é due por definição -- ver eligibleReviewPool). Precisa
  // ser lido antes de applyMemoryGrade/scheduleReview mutar card.due pra reavaliação.
  const wasOverdue = card.due > 0 && card.due < new Date().setHours(0, 0, 0, 0);
  const intervalBefore = card.interval;
  const histSnap = reviewCardSnapshot(card);
  const histLocal = STATE.reviewCardState ? Object.assign({}, STATE.reviewCardState) : null;
  // K2-G: nenhuma direção é gravada aqui -- A/B são CardInstances independentes
  // e a direção é estrutural; a revisão só aplica o grau (FSRS) ao CardInstance mostrado.
  // Fase 5: Flashcard agora usa o motor FSRS (shared/fsrs.js) -- due deixa
  // de ser calculado por regras SM-2 fixas.
  applyMemoryGrade(card, grade);
  trackReviewAnswer('flashcard', card, grade);
  // Cartão da professora (Banco): o estudo em casa entra nas estatísticas e no agendamento do Banco (112).
  if (typeof logBankHomeStudy === 'function'){
    const kind = STATE.reviewCardState && STATE.reviewCardState.kind;
    logBankHomeStudy(card, grade, kind === 'type_answer' || kind === 'cloze', { typedText: STATE.reviewCardState && STATE.reviewCardState.typedAnswer });
  }
  STATE.totalReviews += 1;
  // Streak só conta quando a SESSÃO inteira termina (ver renderReviewView),
  // não a cada cartão avaliado -- senão avaliar 1 carta isolada já bastava
  // pra "estudar hoje", regra boa demais até pra quem só está conferindo o
  // app sem de fato revisar nada.
  registerDailyReviewCard();
  if (wasOverdue) registerDailyOverdueReviewCard();
  addXP(reviewXP(intervalBefore, grade));
  let histRequeued = false;

  if (grade === 0){
    // "Errei" só volta nesta MESMA sessão se sobrar separação real até o
    // fim da fila -- empurrar pro fim sempre (comportamento antigo) fazia a
    // carta reaparecer como a carta SEGUINTE (ou quase) sempre que o erro
    // acontecia perto do fim da fila, sem nenhum valor pedagógico repetir
    // uma palavra que acabou de ser errada segundos atrás. due (acima, via
    // applyMemoryGrade) já agenda a revisão real pra pelo menos amanhã
    // (fsrsIntervalFromStability nunca agenda em horas) -- este requeue é só
    // reforço extra quando ainda cabe hoje com distância de verdade.
    const remaining = STATE.reviewQueue.length - STATE.reviewIndex - 1;
    // No máximo UM reforço por cartão na sessão (2026-11-06, caso da Rachel): sem teto, quem erra a digitação via o mesmo cartão voltar sem fim.
    if (!STATE.reviewRequeued) STATE.reviewRequeued = {};
    if (remaining >= 3 && !STATE.reviewRequeued[card.id]){ STATE.reviewQueue.push(card); STATE.reviewRequeued[card.id] = true; histRequeued = true; }
  }
  if (STATE.reviewSessionClassReview){
    if (!STATE.reviewHistory) STATE.reviewHistory = [];
    STATE.reviewHistory.push({ card, snap: histSnap, grade, xp: reviewXP(intervalBefore, grade), requeued: histRequeued, local: histLocal });
  }

  STATE.reviewIndex += 1;
  // Fase 6C.1 -- avançou a posição da fila, descarta o localState de
  // Normal desta exibição (renderReviewView cria um novo pro próximo card).
  STATE.reviewCardState = null;
  saveState();
  renderTopbarStats();
  renderReviewView();
}

// Fase 10, movido pra Revisão na 2ª sessão de grilling, ícone de acesso
// trocado na 3ª. Prop 5 (ver CLAUDE.md, "7 propostas") -- "Filtro de
// fila" (que entrou aqui na 4ª rodada de grilling anterior) foi removido
// de vez, e "Origem" (Fase 4 do sistema de alunas particulares) subiu
// pro TOPO do painel -- sincroniza os 3 controles restantes + Origem com
// STATE.studySettings, roda toda vez que o painel "⚙️ Configurar sessão"
// é aberto ou qualquer um deles muda.
// Fase I (Tags): chips de seleção múltipla (OR) + "Limpar". Mostra as tags do
// universo do Review geral E as já selecionadas (mesmo que não existam mais),
// pra nunca prender o usuário num filtro que ele não consegue desfazer.
function renderReviewTagFilter(){
  const wrap = document.getElementById('review-tag-filter-wrap');
  const chipsEl = document.getElementById('review-tag-chips');
  if (!wrap || !chipsEl) return;
  const selected = activeReviewTagFilter();
  const universe = reviewTagUniverse();
  // Tags finas da trilha (unidade/lição/palavra) ficam fora dos chips.
  const available = reviewFilterVisibleTags(universe);
  const all = Array.from(new Set(available.concat(selected))).sort();
  wrap.hidden = all.length === 0;
  chipsEl.innerHTML = all.map(t => {
    const n = universe.filter(c => (c.tags || []).includes(t)).length;
    const on = selected.includes(t);
    return `<button type="button" class="leaderboard-tab ${on ? 'active' : ''}" data-review-tag="${escapeHTML(t)}" aria-pressed="${on}" title="#${escapeHTML(t)}">${escapeHTML(friendlyTagLabel(t))} (${n})</button>`;
  }).join(' ');
  const clearBtn = document.getElementById('review-tag-clear');
  if (clearBtn) clearBtn.hidden = selected.length === 0;
}

function renderReviewSettingsView(){
  const s = STATE.studySettings;

  // Fase 4 do sistema de alunas particulares (ver CLAUDE.md): o filtro de
  // origem só aparece pra quem TEM pelo menos um cartão de professora ou
  // (Fase 5) autorado por ela mesma -- pra maioria das alunas (só cartão de
  // trilha) esse controle seria ruído puro, oferecendo uma escolha sem
  // efeito nenhum. 'teacher'/'self' só entram nas <option>s quando aquela
  // origem específica tem pelo menos 1 cartão -- diferente da Fase 4
  // original (só 2 origens possíveis, sempre as duas juntas), agora com 3
  // origens possíveis mostrar uma opção sempre-zero seria confuso.
  const originWrap = document.getElementById('review-origin-select-wrap');
  const originSelect = document.getElementById('review-origin-select');
  // Cartões da professora ficam na aba Aluno > Revisão, fora desta opção.
  const hasTeacherCards = false;
  const hasSelfCards = STATE.cards.some(c => c.origin === 'self');
  if (originWrap) originWrap.hidden = !hasTeacherCards && !hasSelfCards;
  if (originSelect && (hasTeacherCards || hasSelfCards)){
    const basePool = STATE.cards.filter(isCardLessonCompleted).filter(c => !isClassReviewCard(c));
    const originCounts = {
      all: basePool.length,
      study: basePool.filter(c => c.origin === 'study').length,
      teacher: basePool.filter(c => c.origin === 'teacher').length,
      self: basePool.filter(c => c.origin === 'self').length
    };
    const currentOrigin = effectiveReviewOriginFilter();
    originSelect.innerHTML = `
      <option value="all" ${currentOrigin === 'all' ? 'selected' : ''}>${REVIEW_ORIGIN_LABELS.all} (${originCounts.all})</option>
      <option value="study" ${currentOrigin === 'study' ? 'selected' : ''}>${REVIEW_ORIGIN_LABELS.study} (${originCounts.study})</option>
      ${hasTeacherCards ? `<option value="teacher" ${currentOrigin === 'teacher' ? 'selected' : ''}>${REVIEW_ORIGIN_LABELS.teacher} (${originCounts.teacher})</option>` : ''}
      ${hasSelfCards ? `<option value="self" ${currentOrigin === 'self' ? 'selected' : ''}>${REVIEW_ORIGIN_LABELS.self} (${originCounts.self})</option>` : ''}
    `;
  }

  renderReviewTagFilter();

  const freqSelect = document.getElementById('review-frequency-select');
  if (freqSelect) freqSelect.value = s.reviewFrequency;
  const newCardsSelect = document.getElementById('review-newcards-select');
  if (newCardsSelect) newCardsSelect.value = String(normalizeNewCardsPerDay(s.newCardsPerDay));
  const intensitySelect = document.getElementById('review-intensity-select');
  if (intensitySelect) intensitySelect.value = s.sessionIntensity;
}

// Ícone "⚙️" no cabeçalho da tela de Revisão (3ª sessão de grilling --
// antes era um botão de texto solto entre o dropdown e REVISAR, a autora
// não gostou) -- recolhido por padrão, sincroniza ao abrir (4 controles
// de sessão, ver renderReviewSettingsView).
// "Configurar" (barra Decks/Adicionar/Painel/Configurar, shared/deck-browser.js):
// abre/fecha o painel de ajustes da sessão na tela inicial da Revisão.
// Abre os ajustes numa janela por cima da tela atual (inclusive dentro
// de um Deck), como Adicionar e Painel -- ver openReviewSettingsModal.
function toggleReviewSettingsPanel(){
  if (typeof openReviewSettingsModal === 'function'){ openReviewSettingsModal(); return; }
  const panel = document.getElementById('review-settings-panel');
  if (!panel) return;
  panel.removeAttribute('hidden');
  renderReviewSettingsView();
}
