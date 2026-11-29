// Sistema de report de bugs/sugestões (bandeira ⚑). Depende de:
//   - shared/supabase-client.js (supabaseClient)
//   - shared/utils.js (localStorageSafeGet/Set)
//   - shared/toast.js (showToast) -- opcional
//   - shared/analytics.js (ANALYTICS_DEVICE, trackEvent) -- opcional
//   - CURRENT_USER (shared/auth.js), APP_KEY/STATE/STEP_STATE/UNITS/MODULES/
//     currentLessonIdx() (definidos em cada <lang>/app.js) -- este arquivo
//     carrega ANTES desses scripts, então tudo isso só existe quando as
//     funções abaixo são de fato CHAMADAS (após interação do usuário), nunca
//     no momento em que este arquivo é parseado -- por isso todo acesso é
//     protegido com `typeof x !== 'undefined'`.
//
// Ver a auditoria completa na conversa que motivou este arquivo, e os
// comentários em shared/supabase_migrations/020_create_reports_table.sql /
// 021_create_report_screenshots_bucket.sql pro desenho de schema/RLS que
// este arquivo grava.
//
// ---------- Report GLOBAL vs. Report CONTEXTUAL (projeto "Report global") ----------
// UM SÓ sistema/backend (openReportModal/submitReport/captureReportContext
// abaixo) -- nunca dois. O que muda é só de ONDE o clique parte:
//   - GLOBAL: pill ⚑ fixo na topbar (#report-topbar-btn, wireReportModal
//     abaixo) -- alcançável de qualquer tela onde a topbar existe (todas,
//     exceto o Focus Mode -- ver próximo item). Também o item "Reportar
//     problema" do dropdown de conta (#report-menu-btn, wired em cada
//     <lang>/app.js), caminho alternativo mais antigo, mantido.
//   - CONTEXTUAL: bandeira ⚑ dentro do Focus Mode (#report-flag-lesson-btn,
//     em .lesson-focus-bar). Existe porque a topbar INTEIRA (incluindo o
//     pill global) fica escondida durante o Focus Mode por design
//     (#app.lesson-focus .topbar{display:none} -- distração mínima durante
//     a lição, ver <lang>/index.html) -- sem essa bandeira própria, reportar
//     durante um exercício seria impossível.
// Os dois chamam openReportModal(extraContext) só com um `source` diferente
// ({source:'topbar'} vs {source:'exercise'}) -- captureReportContext()
// pega o resto (unidade/lição/exercício atual) automaticamente dos dois,
// sem o chamador precisar saber nada sobre isso.

const REPORT_CATEGORIES = [
  { id: 'bug_tecnico', label: 'Bug / erro técnico', labelKey: 'report.category.bug_tecnico', kind: 'problema' },
  { id: 'erro_conteudo', label: 'Erro de conteúdo', labelKey: 'report.category.erro_conteudo', kind: 'problema' },
  { id: 'traducao', label: 'Tradução incorreta', labelKey: 'report.category.traducao', kind: 'problema' },
  { id: 'audio', label: 'Áudio / pronúncia incorreta', labelKey: 'report.category.audio', kind: 'problema' },
  { id: 'visual', label: 'Problema visual', labelKey: 'report.category.visual', kind: 'problema' },
  { id: 'comportamento_inesperado', label: 'Algo não funciona como deveria', labelKey: 'report.category.comportamento_inesperado', kind: 'problema' },
  { id: 'sugestao_melhoria', label: 'Sugestão de melhoria', labelKey: 'report.category.sugestao_melhoria', kind: 'sugestao' },
  { id: 'outro', label: 'Outro', labelKey: 'report.category.outro', kind: 'problema' },
];

// Gravidade PERCEBIDA pelo usuário -- nunca a prioridade técnica final (essa
// só a admin define no Painel de Admin, depois de analisar). Opcional: exigir
// isso quebraria o fluxo rápido pedido na auditoria ("clicar → escolher
// categoria → descrever → enviar").
// Ícone e tom de cada categoria/gravidade: só aparência (estética "janela rica", 2026-10-18).
// Ícones das categorias: fora da janela de reportar desde 2026-11-29 (só número, título e descrição); guardados para o Painel, se voltar a precisar.
const REPORT_CATEGORY_ICONS = { bug_tecnico: ['🐞', 'rosa'], erro_conteudo: ['📄', 'marca'], traducao: ['🌐', 'marca'], audio: ['🔊', 'verde'], visual: ['🎨', 'ouro'], comportamento_inesperado: ['🔁', 'marca'], sugestao_melhoria: ['💡', 'ouro'], outro: ['💬', 'marca'] };
const REPORT_SEVERITY_ICONS = { impede: '🚫', dificulta: '🐢', pequeno: '🔍', sugestao: '💡' };
const REPORT_SEVERITIES = [
  { id: 'impede', label: 'Impede continuar', labelKey: 'report.severity.impede' },
  { id: 'dificulta', label: 'Dificulta a atividade', labelKey: 'report.severity.dificulta' },
  { id: 'pequeno', label: 'Problema pequeno', labelKey: 'report.severity.pequeno' },
  { id: 'sugestao', label: 'Apenas sugestão', labelKey: 'report.severity.sugestao' },
];

// ---------- i18n (Etapa 2 -- piloto) ----------
// `label` acima continua sendo o texto pt-BR literal (usado pelo Painel de
// Admin, shared/admin-reports.js, ainda não migrado); o formulário mostra
// t(labelKey). reportT cai no texto pt-BR original se o núcleo de i18n não
// tiver carregado por algum motivo -- o modal nunca fica sem texto.
function reportT(key, fallback){
  try {
    if (typeof t === 'function'){
      const v = t(key);
      if (v && v !== key) return v;
    }
  } catch (e) {}
  return fallback;
}

const REPORT_SCREENSHOT_MAX_BYTES = 8 * 1024 * 1024;

// ---------- Identificador de convidado ----------
// Só pra limitar spam de quem não tem conta (rate-limit best-effort) --
// NUNCA usado como identidade/rastreamento. Diferente de tudo mais no app,
// não existia nenhum id persistente de convidado antes disso.
const REPORT_GUEST_ID_KEY = 'report_guest_id';
function getReportGuestId(){
  let id = localStorageSafeGet(REPORT_GUEST_ID_KEY);
  if (!id){
    id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : `g${Date.now()}${Math.random().toString(16).slice(2)}`;
    localStorageSafeSet(REPORT_GUEST_ID_KEY, id);
  }
  return id;
}

// Proxy de "versão do app": não existe nenhum campo de versão/build no
// projeto (sem package.json versionado, sem manifest version) -- o nome do
// cache do service worker (ex. 'frances-avec-prof-brune-v11') é o que mais
// se aproxima disso, então lê ele uma vez, best-effort, sem bloquear nada se
// falhar.
let REPORT_APP_VERSION = null;
if (window.caches && caches.keys){
  caches.keys().then(keys => { if (keys && keys[0]) REPORT_APP_VERSION = keys[0]; }).catch(() => {});
}

// ---------- Captura automática de contexto ----------
// Tudo que o app JÁ SABE sobre onde o usuário está -- pra nunca pedir de
// volta o que o sistema já tem. Não existe id estável de exercício
// (buildExerciseSet() embaralha em tempo real, sem persistir id), então o
// melhor identificador disponível é formato + posição na sessão + um trecho
// curto do texto da pergunta (reportExerciseTextSnippet).
function reportExerciseTextSnippet(ex){
  try {
    const src = ex.item || ex.phrase || ex;
    const text = src.f || src.claim || src.subject || src.t || null;
    return text ? String(text).slice(0, 140) : null;
  } catch (e) { return null; }
}

// Texto (frente/resposta) e identidade de um cartão da Revisão, para o report.
// cardPromptText()/cardAnswerText() só conhecem Normal e Múltipla escolha e
// quebram com "Digite a resposta" e Cloze (a view desses tipos não tem
// front/back) -- por isso o report 37 (cartão da professora "Digite a
// resposta") chegou sem o texto do cartão. Aqui cada tipo é lido pela sua
// própria view, e a identidade (origem, linha, deck, unidade) vem separada,
// para o cartão ser achado mesmo se a leitura do texto falhar.
function reportReviewCardInfo(card){
  const info = {};
  try {
    if (card.origin) info.review_card_origin = card.origin;
    if (card.rowId != null) info.review_card_row_id = card.rowId;
    if (card.deckId != null) info.review_card_deck_id = card.deckId;
    if (card.unitId != null){
      info.review_card_unit_id = card.unitId;
      if (card.unitTitle) info.review_card_unit_title = card.unitTitle;
    }
    if (card.cardInstance && card.cardInstance.cardTypeId) info.review_card_type = card.cardInstance.cardTypeId;
  } catch (e) {}
  let front = null, answer = null;
  try {
    if (card.cardInstance && typeof resolveCardContentView === 'function'){
      const v = resolveCardContentView(card);
      if (v.kind === 'type_answer'){ front = v.prompt && v.prompt.text; answer = v.displayAnswerText; }
      else if (v.kind === 'cloze'){
        front = typeof renderClozeText === 'function' ? renderClozeText(v.rawSentenceText, v.markId, { reveal: true }) : v.rawSentenceText;
        answer = v.displayAnswerText;
      }
      else if (v.kind === 'multiple_choice'){ front = v.prompt && v.prompt.text; answer = v.correctText; }
      else { front = v.front && v.front.text; answer = v.back && v.back.text; }
    } else {
      front = card.front || card.back_hanzi || null;
      answer = card.back_trans || null;
    }
  } catch (e) {}
  if (front) info.review_card_front = String(front).slice(0, 300);
  if (answer) info.review_card_snippet = String(answer).slice(0, 140);
  return info;
}

// O que a pessoa digitou num cartão de digitar (Digite a resposta, Cloze) e o resultado que o site deu, para quem
// lê o report saber se o erro foi da aluna ou do cartão (Etapa 1 de docs/banco-revisao-resposta-digitada-plano.md,
// 2026-11-24). Só depois de "Verificar" (antes disso a resposta não foi dada). Nada é guardado além do report que a
// própria pessoa envia.
function reportTypedAnswerInfo(card, local){
  const info = {};
  try {
    const kind = card && card.cardInstance && card.cardInstance.cardTypeId;
    if ((kind !== 'type_answer' && kind !== 'cloze') || !local || !local.answered) return info;
    info.review_typed_answer = String(local.typedAnswer == null ? '' : local.typedAnswer).slice(0, 300);
    info.review_answer_result = local.wasCorrect ? (local.almost ? 'quase' : 'certo') : 'errado';
  } catch (e) {}
  return info;
}

function captureReportContext(extra){
  const ctx = {};
  try { ctx.url = window.location.href; } catch (e) {}
  // Idioma do site de quem envia (2026-11-11): o rascunho da resposta por e-mail (Admin > Reports) sai nessa língua.
  try { if (typeof getUiLang === 'function') ctx.ui_language = getUiLang(); } catch (e) {}
  try { ctx.viewport = { width: window.innerWidth, height: window.innerHeight }; } catch (e) {}
  try {
    if (typeof ANALYTICS_DEVICE !== 'undefined' && ANALYTICS_DEVICE){
      ctx.browser = ANALYTICS_DEVICE.browser;
      ctx.os = ANALYTICS_DEVICE.os;
      ctx.device_type = ANALYTICS_DEVICE.deviceType;
    }
  } catch (e) {}
  // Tela atual (aba ativa) primeiro: os blocos abaixo dependem dela.
  try {
    const activeTab = document.querySelector('.tab-btn.active')?.dataset.tab;
    if (activeTab) ctx.screen = activeTab;
  } catch (e) {}

  // Trilha (nível/módulo/unidade/lição e exercício da lição): só quando a
  // pessoa está mesmo na aba Estudo. STATE.currentUnitId é "onde a aluna
  // parou na trilha", não a tela que ela vê: fora do Estudo (ex.: cartões da
  // professora em #/review/class) esses campos apontavam para uma lição sem
  // relação com o que foi reportado (report 37, 2026-10-24; corrigido em
  // 2026-11-23 a pedido da autora). STEP_STATE também não é limpo ao trocar de aba.
  const onTrail = ctx.screen === 'path';
  try {
    if (onTrail && typeof STATE !== 'undefined' && STATE){
      ctx.level = STATE.currentLevel || null;
      const unitId = STATE.currentUnitId;
      if (unitId != null && typeof UNITS !== 'undefined'){
        const unit = UNITS.find(u => u.id === unitId);
        if (unit){
          ctx.unit_id = unit.id;
          ctx.unit_title = unit.title || null;
          if (typeof MODULES !== 'undefined'){
            const mod = MODULES.find(m => m.unitIds && m.unitIds.includes(unit.id));
            if (mod){ ctx.module_id = mod.id; ctx.module_title = mod.title || null; }
          }
          if (typeof currentLessonIdx === 'function' && unit.lessons){
            const lesson = unit.lessons[currentLessonIdx(unit.id)];
            if (lesson){ ctx.lesson_id = lesson.id; ctx.lesson_title = lesson.title || null; }
          }
        }
      }
    }
  } catch (e) {}
  try {
    if (onTrail && typeof STEP_STATE !== 'undefined' && STEP_STATE && Array.isArray(STEP_STATE.exerciseList)){
      const ex = STEP_STATE.exerciseList[STEP_STATE.exerciseIndex];
      if (ex){
        ctx.exercise_format = ex.format || null;
        ctx.exercise_position = `${STEP_STATE.exerciseIndex + 1}/${STEP_STATE.exerciseList.length}`;
        const snippet = reportExerciseTextSnippet(ex);
        if (snippet) ctx.exercise_snippet = snippet;
      }
    }
  } catch (e) {}

  // Os blocos abaixo (Revisão/Conjugação/Desafios) só escrevem em ctx
  // quando `ctx.screen` já confirma que a pessoa está mesmo naquela aba --
  // STATE.reviewQueue/SPEED_STATE/MATCH_STATE/CONJ_STATE/
  // CURRENT_CHALLENGE_PLAYER não são limpos ao trocar de aba (continuam
  // com o último valor até a próxima sessão começar), então sem essa
  // guarda um report aberto em Perfil logo depois de sair do Combinar, por
  // exemplo, vazaria contexto de uma tela que a pessoa nem está vendo mais.

  // Revisão -- Flashcard e Palavras difíceis usam a MESMA tela
  // (#review-content/STATE.reviewQueue), distinguidos só por
  // STATE.reviewActiveMode (ver openReviewSession). Fase 4b (motor de
  // tipos/templates, ver CLAUDE.md): cartão nativo (Note/CardInstance,
  // origin teacher/self) não tem mais `card.front`/`card.back_hanzi`/
  // `card.back_trans` soltos -- cardPromptText()/cardAnswerText()
  // (definidas em fr/app.js e zh/app.js, mesmo par usado por Speed Review/
  // Combinar/export Anki) resolvem os dois casos (trilha OU nativo)
  // uniformemente, nunca lendo campo de conteúdo legado direto. Só conta
  // quando #review-content está mesmo visível (não quando Speed Review/
  // Combinar estão ativos na mesma aba).
  try {
    const reviewSessionOpen = document.getElementById('review-session-wrap')?.style.display !== 'none';
    const reviewContentVisible = reviewSessionOpen && document.getElementById('review-content')?.style.display === 'block';
    // "Ver cartão anterior" (botão Voltar dos cartões da professora): a tela mostra um cartão do histórico,
    // não o da fila -- o report segue o que está na tela (mesma condição de renderReviewViewInner).
    const peekEntry = typeof STATE !== 'undefined' && STATE && STATE.reviewPeek != null && STATE.reviewSessionClassReview &&
      Array.isArray(STATE.reviewHistory) ? STATE.reviewHistory[STATE.reviewPeek] : null;
    if (ctx.screen === 'review' && reviewContentVisible && typeof STATE !== 'undefined' && STATE &&
        (peekEntry || (Array.isArray(STATE.reviewQueue) && STATE.reviewQueue.length))){
      const card = peekEntry ? peekEntry.card : STATE.reviewQueue[STATE.reviewIndex];
      if (card){
        ctx.review_mode = STATE.reviewActiveMode || null;
        if (STATE.reviewSessionClassReview) ctx.review_scope = 'class';
        if (peekEntry) ctx.review_peek = true;
        else ctx.review_position = `${STATE.reviewIndex + 1}/${STATE.reviewQueue.length}`;
        Object.assign(ctx, reportReviewCardInfo(card), reportTypedAnswerInfo(card, peekEntry ? peekEntry.local : STATE.reviewCardState));
      }
    }
  } catch (e) {}

  // Revisão -- Speed Review (SPEED_STATE, ver startSpeedReview/
  // answerSpeedQuestion). `active` só fica true enquanto a sessão roda de
  // verdade -- mas como só é desligado em backToReviewModeSelect() (não ao
  // trocar de aba direto), a guarda de screen continua necessária.
  try {
    if (ctx.screen === 'review' &&
        typeof SPEED_STATE !== 'undefined' && SPEED_STATE && SPEED_STATE.active && Array.isArray(SPEED_STATE.queue)){
      const card = SPEED_STATE.queue[SPEED_STATE.index];
      ctx.review_mode = 'speed';
      ctx.review_position = `${SPEED_STATE.index + 1}/${SPEED_STATE.queue.length}`;
      ctx.speed_review_score = SPEED_STATE.score;
      if (card) Object.assign(ctx, reportReviewCardInfo(card));
    }
  } catch (e) {}

  // Praticar -- Combinar (MATCH_STATE, jogo de pares em andamento). Só
  // conta com a tela de Combinar mesmo visível (MATCH_STATE.pairs não é
  // esvaziado ao sair -- ficaria "vazando" pra qualquer report depois).
  try {
    const matchVisible = document.getElementById('match-review-content')?.style.display === 'block';
    if (ctx.screen === 'review' && matchVisible &&
        typeof MATCH_STATE !== 'undefined' && MATCH_STATE && Array.isArray(MATCH_STATE.pairs) && MATCH_STATE.pairs.length){
      ctx.review_mode = 'combinar';
      ctx.combinar_pairs = MATCH_STATE.pairs.length;
      ctx.combinar_matched = MATCH_STATE.matchedCount;
      ctx.combinar_attempts = MATCH_STATE.attempts;
    }
  } catch (e) {}

  // Conjugação (só fr) -- verbo/tempo(s) atual, ver CONJ_STATE em fr/app.js.
  try {
    if (ctx.screen === 'conjugaison' &&
        typeof CONJ_STATE !== 'undefined' && CONJ_STATE && Array.isArray(CONJ_STATE.verbQueue) && CONJ_STATE.verbQueue.length){
      const verb = CONJ_STATE.verbQueue[CONJ_STATE.verbIndex];
      if (verb){
        ctx.conjugation_verb = verb;
        ctx.conjugation_tenses = CONJ_STATE.selectedTenses;
      }
    }
  } catch (e) {}

  // Desafios (só fr) -- desafio específico aberto (CURRENT_CHALLENGE_PLAYER,
  // ver openChallengePlayer/renderChallengesList em fr/app.js); se nenhum
  // estiver aberto mas a pessoa estiver navegando a lista, ao menos a
  // categoria (currentChallengesCategory).
  try {
    if (ctx.screen === 'challenges'){
      if (typeof CURRENT_CHALLENGE_PLAYER !== 'undefined' && CURRENT_CHALLENGE_PLAYER){
        ctx.challenge_id = CURRENT_CHALLENGE_PLAYER.id;
        ctx.challenge_type = CURRENT_CHALLENGE_PLAYER.type;
        ctx.challenge_level = CURRENT_CHALLENGE_PLAYER.level || null;
      } else if (typeof currentChallengesCategory !== 'undefined' && currentChallengesCategory){
        ctx.challenge_category = currentChallengesCategory;
      }
    }
  } catch (e) {}

  if (extra && typeof extra === 'object') Object.assign(ctx, extra);
  return ctx;
}

// ---------- Anti-spam / dedup ----------
// Hash simples (não-criptográfico -- não precisa ser, só precisa detectar
// "é o mesmo report de novo") de categoria+descrição+URL, pra bloquear um
// duplo-clique/duplo-submit no mesmo lugar sem impedir reports genuinamente
// diferentes enviados em sequência.
function reportDedupHash(category, description, url){
  const raw = `${category}|${description.trim()}|${url || ''}`;
  let hash = 0;
  for (let i = 0; i < raw.length; i++) hash = ((hash << 5) - hash + raw.charCodeAt(i)) | 0;
  return String(hash);
}

const REPORT_DEDUP_KEY = 'report_last_submit';
const REPORT_DEDUP_COOLDOWN_MS = 30 * 1000;
function reportIsDuplicate(hash){
  try {
    const raw = localStorageSafeGet(REPORT_DEDUP_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    return parsed.hash === hash && (Date.now() - parsed.at) < REPORT_DEDUP_COOLDOWN_MS;
  } catch (e) { return false; }
}
function reportRememberSubmit(hash){
  localStorageSafeSet(REPORT_DEDUP_KEY, JSON.stringify({ hash, at: Date.now() }));
}

// Limite de reports por janela de tempo. Quem está logada é checada contra o
// banco (reports_owner_read cobre essa leitura); convidado não tem
// auth.uid() pra consultar, então o limite dele é só localStorage -- mais
// fraco (dá pra contornar limpando o storage), risco aceito e já documentado
// na auditoria: o objetivo é frear spam acidental/casual, não um atacante.
const REPORT_GUEST_RATE_KEY = 'report_guest_submits';
const REPORT_RATE_WINDOW_MS = 10 * 60 * 1000;
const REPORT_RATE_MAX_LOGGED = 5;
const REPORT_RATE_MAX_GUEST = 3;

async function reportCheckRateLimit(){
  if (typeof CURRENT_USER !== 'undefined' && CURRENT_USER && typeof supabaseClient !== 'undefined'){
    try {
      const since = new Date(Date.now() - REPORT_RATE_WINDOW_MS).toISOString();
      const { count, error } = await supabaseClient
        .from('reports')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', CURRENT_USER.id)
        .gte('created_at', since);
      if (error) return { ok: true }; // falha na checagem não deve travar o envio
      if ((count || 0) >= REPORT_RATE_MAX_LOGGED){
        return { ok: false, error: reportT('report.error.rateLimitLogged', 'Você já enviou vários reports recentemente. Aguarde alguns minutos antes de enviar outro.') };
      }
      return { ok: true };
    } catch (e) { return { ok: true }; }
  }
  try {
    const raw = localStorageSafeGet(REPORT_GUEST_RATE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const now = Date.now();
    const recent = list.filter(t => now - t < REPORT_RATE_WINDOW_MS);
    if (recent.length >= REPORT_RATE_MAX_GUEST){
      return { ok: false, error: reportT('report.error.rateLimitGuest', 'Você já enviou vários reports recentemente. Aguarde alguns minutos ou crie uma conta.') };
    }
    return { ok: true };
  } catch (e) { return { ok: true }; }
}
function reportRecordGuestSubmit(){
  try {
    const raw = localStorageSafeGet(REPORT_GUEST_RATE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const now = Date.now();
    const recent = list.filter(t => now - t < REPORT_RATE_WINDOW_MS);
    recent.push(now);
    localStorageSafeSet(REPORT_GUEST_RATE_KEY, JSON.stringify(recent));
  } catch (e) {}
}

// ---------- Upload de screenshot (opcional) ----------
// Adaptado de uploadAvatar() (shared/profile.js), com duas diferenças
// deliberadas: sem recorte quadrado (mantém a proporção original -- é uma
// captura de tela, não uma foto de perfil) e sem upsert/path fixo (cada
// report acumula seu próprio arquivo, nunca sobrescreve o anterior).
function reportScreenshotExt(mime){
  if (mime === 'image/png') return 'png';
  if (mime === 'image/webp') return 'webp';
  return 'jpg';
}
function reportScreenshotPath(file){
  const owner = (typeof CURRENT_USER !== 'undefined' && CURRENT_USER) ? CURRENT_USER.id : getReportGuestId();
  const rand = Math.random().toString(16).slice(2);
  return `${owner}/${Date.now()}-${rand}.${reportScreenshotExt(file.type)}`;
}
async function uploadReportScreenshot(file){
  if (!file.type || !file.type.startsWith('image/')){
    return { ok: false, error: reportT('report.error.attachNotImage', 'O anexo precisa ser uma imagem.') };
  }
  if (file.size > REPORT_SCREENSHOT_MAX_BYTES){
    return { ok: false, error: reportT('report.error.attachTooLarge', 'Imagem muito grande (máx. 8MB).') };
  }
  try {
    const path = reportScreenshotPath(file);
    const { error } = await supabaseClient.storage
      .from('report-screenshots')
      .upload(path, file, { contentType: file.type, cacheControl: '3600' });
    if (error) return { ok: false, error: reportT('report.error.attachUploadFailed', 'Não foi possível enviar a imagem.') };
    const { data } = supabaseClient.storage.from('report-screenshots').getPublicUrl(path);
    return { ok: true, url: data?.publicUrl || null };
  } catch (e) {
    return { ok: false, error: reportT('report.error.attachUploadFailed', 'Não foi possível enviar a imagem.') };
  }
}

// ---------- Modal ----------
let REPORT_MODAL_CONTEXT = null;
let REPORT_MODAL_SCREENSHOT_FILE = null;
let REPORT_SELECTED_CATEGORY = null;
let REPORT_SELECTED_SEVERITY = null;

function populateReportOptionButtons(){
  const catWrap = document.getElementById('report-category-options');
  if (catWrap && !catWrap.dataset.built){
    catWrap.innerHTML = REPORT_CATEGORIES.map((c, i) => {
      // Sem ícone (decisão da autora, 2026-11-29): no celular as 8 opções ocupavam espaço demais; ficam número, título e descrição.
      return `<button type="button" class="report-option-btn jp-opcao jp-sem-icone" data-category="${c.id}" aria-pressed="false"><span><b class="report-option-title">${i + 1}. ${reportT(c.labelKey, c.label)}</b><small class="report-option-desc">${reportT(c.labelKey + '.desc', '')}</small></span></button>`;
    }).join('');
    if (window.EmojiIcons) window.EmojiIcons.scan(catWrap);
    catWrap.dataset.built = '1';
    catWrap.addEventListener('click', (e) => {
      const btn = e.target.closest('.report-option-btn');
      if (!btn) return;
      REPORT_SELECTED_CATEGORY = btn.dataset.category;
      catWrap.querySelectorAll('.report-option-btn').forEach(b => { b.classList.toggle('selected', b === btn); b.setAttribute('aria-pressed', String(b === btn)); });
      const errEl = document.getElementById('report-error');
      if (errEl) errEl.textContent = '';
    });
  }
  const sevWrap = document.getElementById('report-severity-options');
  if (sevWrap && !sevWrap.dataset.built){
    sevWrap.innerHTML = REPORT_SEVERITIES.map(s =>
      `<button type="button" class="report-severity-btn jp-chip" data-severity="${s.id}" aria-pressed="false"><span aria-hidden="true">${REPORT_SEVERITY_ICONS[s.id] || ''}</span><span class="report-severity-label">${reportT(s.labelKey, s.label)}</span></button>`
    ).join('');
    if (window.EmojiIcons) window.EmojiIcons.scan(sevWrap);
    sevWrap.dataset.built = '1';
    sevWrap.addEventListener('click', (e) => {
      const btn = e.target.closest('.report-severity-btn');
      if (!btn) return;
      const wasSelected = btn.classList.contains('selected');
      sevWrap.querySelectorAll('.report-severity-btn').forEach(b => { b.classList.remove('selected'); b.setAttribute('aria-pressed', 'false'); });
      REPORT_SELECTED_SEVERITY = wasSelected ? null : btn.dataset.severity;
      if (!wasSelected){ btn.classList.add('selected'); btn.setAttribute('aria-pressed', 'true'); }
    });
  }
}

// Re-traduz os botões já montados (categorias/gravidades) -- montados uma
// vez só em populateReportOptionButtons(), antes do catálogo en/es (carregado
// sob demanda) ter chegado. Chamado ao abrir o modal e em 'i18n:change'.
function refreshReportOptionLabels(){
  document.querySelectorAll('#report-category-options .report-option-btn').forEach((btn, i) => {
    const c = REPORT_CATEGORIES.find(x => x.id === btn.dataset.category);
    if (!c) return;
    const tEl = btn.querySelector('.report-option-title'), dEl = btn.querySelector('.report-option-desc');
    if (tEl) tEl.textContent = `${i + 1}. ${reportT(c.labelKey, c.label)}`; else btn.textContent = `${i + 1}. ${reportT(c.labelKey, c.label)}`;
    if (dEl) dEl.textContent = reportT(c.labelKey + '.desc', '');
  });
  document.querySelectorAll('#report-severity-options .report-severity-btn').forEach(btn => {
    const sv = REPORT_SEVERITIES.find(x => x.id === btn.dataset.severity);
    if (!sv) return;
    const lEl = btn.querySelector('.report-severity-label');
    if (lEl) lEl.textContent = reportT(sv.labelKey, sv.label); else btn.textContent = reportT(sv.labelKey, sv.label);
  });
}

// Contador da descrição (o limite é o maxlength do campo, 600).
function updateReportDescriptionCount(){
  const desc = document.getElementById('report-description');
  const out = document.getElementById('report-description-count');
  if (!desc || !out) return;
  out.textContent = `${desc.value.length}/${desc.maxLength > 0 ? desc.maxLength : 600}`;
  if (!desc.dataset.countWired){ desc.dataset.countWired = '1'; desc.addEventListener('input', updateReportDescriptionCount); }
}

function resetReportForm(){
  REPORT_SELECTED_CATEGORY = null;
  REPORT_SELECTED_SEVERITY = null;
  REPORT_MODAL_SCREENSHOT_FILE = null;
  document.getElementById('report-category-options')?.querySelectorAll('.report-option-btn')
    .forEach(b => { b.classList.remove('selected'); b.setAttribute('aria-pressed', 'false'); });
  document.getElementById('report-severity-options')?.querySelectorAll('.report-severity-btn')
    .forEach(b => { b.classList.remove('selected'); b.setAttribute('aria-pressed', 'false'); });
  const desc = document.getElementById('report-description');
  if (desc) desc.value = '';
  updateReportDescriptionCount();
  const exp = document.getElementById('report-expected');
  if (exp) exp.value = '';
  // Só convidado vê/preenche este campo -- conta logada já tem e-mail
  // associado via auth.users, perguntar de novo seria redundante (ver
  // openReportModal, que decide a visibilidade a cada abertura).
  const guestEmail = document.getElementById('report-guest-email');
  if (guestEmail) guestEmail.value = '';
  const screenshotInput = document.getElementById('report-screenshot-input');
  if (screenshotInput) screenshotInput.value = '';
  const nameEl = document.getElementById('report-screenshot-name');
  if (nameEl) nameEl.textContent = '';
  const errEl = document.getElementById('report-error');
  if (errEl) errEl.textContent = '';
  const submitBtn = document.getElementById('report-submit-btn');
  if (submitBtn){ submitBtn.disabled = false; submitBtn.textContent = reportT('report.modal.sendReport', 'Enviar relato'); }
  const formView = document.getElementById('report-form-view');
  const successView = document.getElementById('report-success-view');
  if (formView) formView.style.display = '';
  if (successView) successView.style.display = 'none';
}

// `extraContext` deixa o CHAMADOR marcar de onde o report partiu (ex.
// {source:'exercise'} vs {source:'menu'}) -- o resto do contexto (unidade,
// lição, exercício atual) já é capturado automaticamente por
// captureReportContext() a partir do estado global, sem o chamador precisar
// saber nada sobre isso.
function openReportModal(extraContext){
  const modal = document.getElementById('report-modal');
  if (!modal) return;
  REPORT_MODAL_CONTEXT = captureReportContext(extraContext || null);
  refreshReportOptionLabels();
  resetReportForm();
  // Campo de e-mail só faz sentido pra convidado -- é a ÚNICA forma da
  // admin conseguir responder um report de quem não tem conta (ver Painel
  // de Admin > Reports, shared/admin-reports.js). Conta logada já tem
  // e-mail associado via auth.users, resolvido sob demanda quando a admin
  // responde -- perguntar de novo aqui seria redundante.
  const isLoggedIn = typeof CURRENT_USER !== 'undefined' && !!CURRENT_USER;
  const guestEmailWrap = document.getElementById('report-guest-email-wrap');
  if (guestEmailWrap) guestEmailWrap.style.display = isLoggedIn ? 'none' : '';
  modal.style.display = 'flex';
}

function closeReportModal(){
  const modal = document.getElementById('report-modal');
  if (modal) modal.style.display = 'none';
}

function wireReportModal(){
  const modal = document.getElementById('report-modal');
  if (!modal) return;
  populateReportOptionButtons();
  // Fase 2 do projeto "Report global": pill ⚑ fixo na topbar, visível em
  // qualquer tela/rota (a topbar nunca é escondida por nenhuma view, ver
  // auditoria) -- entrada global de verdade, sem precisar abrir o dropdown
  // de conta primeiro. O item `report-menu-btn` do dropdown continua
  // existindo como caminho alternativo, não foi removido.
  document.getElementById('report-topbar-btn')?.addEventListener('click', () => openReportModal({ source: 'topbar' }));
  document.getElementById('report-modal-close')?.addEventListener('click', closeReportModal);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeReportModal(); });
  document.getElementById('report-success-close-btn')?.addEventListener('click', closeReportModal);

  const screenshotInput = document.getElementById('report-screenshot-input');
  document.getElementById('report-screenshot-btn')?.addEventListener('click', () => screenshotInput?.click());
  screenshotInput?.addEventListener('change', () => {
    const file = screenshotInput.files[0] || null;
    REPORT_MODAL_SCREENSHOT_FILE = file;
    const nameEl = document.getElementById('report-screenshot-name');
    if (nameEl) nameEl.textContent = file ? file.name : '';
  });

  document.getElementById('report-submit-btn')?.addEventListener('click', submitReport);
}

async function submitReport(){
  const errEl = document.getElementById('report-error');
  const submitBtn = document.getElementById('report-submit-btn');
  if (errEl) errEl.textContent = '';

  if (!REPORT_SELECTED_CATEGORY){
    if (errEl) errEl.textContent = reportT('report.error.chooseCategory', 'Escolha uma categoria.');
    return;
  }
  const descEl = document.getElementById('report-description');
  const description = (descEl?.value || '').trim();
  if (!description){
    if (errEl) errEl.textContent = reportT('report.error.describe', 'Descreva o que aconteceu.');
    return;
  }

  const categoryDef = REPORT_CATEGORIES.find(c => c.id === REPORT_SELECTED_CATEGORY);
  const hash = reportDedupHash(REPORT_SELECTED_CATEGORY, description, REPORT_MODAL_CONTEXT?.url);
  if (reportIsDuplicate(hash)){
    if (errEl) errEl.textContent = reportT('report.error.duplicate', 'Você já enviou isso agora há pouco. Obrigada!');
    return;
  }

  if (submitBtn){ submitBtn.disabled = true; submitBtn.textContent = reportT('report.modal.sending', 'Enviando...'); }

  const rateCheck = await reportCheckRateLimit();
  if (!rateCheck.ok){
    if (errEl) errEl.textContent = rateCheck.error;
    if (submitBtn){ submitBtn.disabled = false; submitBtn.textContent = reportT('report.modal.sendReport', 'Enviar relato'); }
    return;
  }

  let screenshotUrl = null;
  if (REPORT_MODAL_SCREENSHOT_FILE){
    const upload = await uploadReportScreenshot(REPORT_MODAL_SCREENSHOT_FILE);
    if (!upload.ok){
      if (errEl) errEl.textContent = upload.error;
      if (submitBtn){ submitBtn.disabled = false; submitBtn.textContent = reportT('report.modal.sendReport', 'Enviar relato'); }
      return;
    }
    screenshotUrl = upload.url;
  }

  const expEl = document.getElementById('report-expected');
  const isLoggedIn = typeof CURRENT_USER !== 'undefined' && !!CURRENT_USER;
  const guestEmailEl = document.getElementById('report-guest-email');
  const guestEmail = (!isLoggedIn && guestEmailEl?.value || '').trim() || null;
  const row = {
    user_id: isLoggedIn ? CURRENT_USER.id : null,
    guest_id: isLoggedIn ? null : getReportGuestId(),
    // Conta logada: fica null aqui -- resolvido sob demanda pela Edge
    // Function report-reply-send via auth.admin.getUserById() quando a
    // admin responder (ver migration 022). Convidado: só o que a própria
    // pessoa digitou, opcionalmente, pra poder ser contatada de volta.
    reporter_email: isLoggedIn ? null : guestEmail,
    language_app_key: (typeof APP_KEY !== 'undefined') ? APP_KEY : null,
    category: REPORT_SELECTED_CATEGORY,
    kind: categoryDef ? categoryDef.kind : 'problema',
    description,
    expected_behavior: (expEl?.value || '').trim() || null,
    severity_reported: REPORT_SELECTED_SEVERITY,
    screenshot_url: screenshotUrl,
    context: REPORT_MODAL_CONTEXT || {},
    browser: (typeof ANALYTICS_DEVICE !== 'undefined') ? ANALYTICS_DEVICE.browser : null,
    os: (typeof ANALYTICS_DEVICE !== 'undefined') ? ANALYTICS_DEVICE.os : null,
    device_type: (typeof ANALYTICS_DEVICE !== 'undefined') ? ANALYTICS_DEVICE.deviceType : null,
    app_version: REPORT_APP_VERSION,
    dedup_hash: hash,
  };

  try {
    const { error } = await supabaseClient.from('reports').insert([row]);
    if (error) throw error;
  } catch (e) {
    if (errEl) errEl.textContent = reportT('report.error.sendFailed', 'Não foi possível enviar. Verifique sua conexão e tente de novo.');
    if (submitBtn){ submitBtn.disabled = false; submitBtn.textContent = reportT('report.modal.sendReport', 'Enviar relato'); }
    return;
  }

  reportRememberSubmit(hash);
  if (!isLoggedIn) reportRecordGuestSubmit();
  if (typeof trackEvent === 'function'){
    try { trackEvent('report_submitted', REPORT_SELECTED_CATEGORY, { kind: row.kind }); } catch (e) {}
  }

  const formView = document.getElementById('report-form-view');
  const successView = document.getElementById('report-success-view');
  if (formView) formView.style.display = 'none';
  if (successView) successView.style.display = '';
  if (typeof showToast === 'function') showToast(reportT('report.toast.success', '✓ Report enviado. Obrigada por ajudar!'));
}

wireReportModal();
window.addEventListener('i18n:change', refreshReportOptionLabels);

// Delegado: a bandeira contextual [data-report-flag] fica fixa na barra de
// foco da lição (#report-flag-lesson-btn, ao lado dos outros pills --
// atalhos/fechar), ao invés de reaparecer em cada exercício individual --
// um único listener no document cobre o clique sem precisar re-wire nada.
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-report-flag]')) openReportModal({ source: 'exercise' });
});
