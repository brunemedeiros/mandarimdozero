// E4 lote 1b: conquistas, celebrações de sequência e missões do dia.
// Extraído de fr/app.js e zh/app.js, onde o texto era IDÊNTICO nos dois (levantamento: docs/i18n/e4-levantamento-funcoes.md).
// Sem renomear: continuam funções globais (os <script> clássicos compartilham o escopo, então STATE, UNITS etc. do app.js
// são achados na hora da chamada). Editar AQUI vale para os dois idiomas; se um idioma precisar de comportamento próprio,
// declare a função no app.js dele com o mesmo nome e um comentário explicando (a declaração do app.js, carregada depois, vence).
// Carregado antes do app.js em fr/index.html e zh/index.html.

// ---------- Janela da sequência só ao SAIR da tela de resultado (decisão da autora, 2026-12-26) ----------
// Antes ela abria 500 ms depois, POR CIMA da tela de resultado (Jogos e prática da Conjugação, Revisão, Revisão rápida, Combinar,
// História e Revisão de hanzi do zh) e a aluna mal via a nota. Agora, se há uma tela de conclusão visível (COMPLETION_SCREEN_SELECTOR,
// shared/toast.js), a janela espera e aparece quando NENHUMA tela de conclusão está mais visível: botão da própria tela ("Voltar",
// "Jogar de novo", "Revisar erros"...), ✕ ou menu. Sem tela de conclusão (trilha depois do Continuar, Desafio avulso que volta à
// lista), aparece como antes, 500 ms depois. A comemoração pendente também fica guardada no aparelho até o fim do dia: quem fecha o
// site sem ver a janela a vê ao abrir de novo (streakPendingRestore). Guarda: tests/janela-sequencia/.
let STREAK_LEAVE_WATCH = null;

function maybeShowStreakCelebration(){
  if (!STATE.pendingStreakCelebration) return;
  // Nem todo lugar que chama registerStudyToday() (que muda STATE.streak) também chama renderTopbarStats() logo em seguida:
  // atualizar o 🔥 do topo aqui garante que ele nunca mostre um número velho.
  renderTopbarStats();
  if (STREAK_LEAVE_WATCH) return; // já esperando a aluna sair da tela de resultado
  STREAK_LEAVE_WATCH = { observer: null, queued: false };
  // Os chamadores escrevem a tela de conclusão logo depois desta chamada, na mesma volta: só olha depois que ela existe.
  setTimeout(streakLeaveWatchStart, 0);
}

function streakCompletionScreenVisible(){
  return (typeof completionScreenVisible === 'function') && completionScreenVisible();
}

function streakLeaveWatchStart(){
  const w = STREAK_LEAVE_WATCH;
  if (!w) return;
  if (!streakCompletionScreenVisible()){
    // Sem tela de resultado na frente: comportamento de sempre (o atraso deixa a tela nova pintar primeiro).
    STREAK_LEAVE_WATCH = null;
    setTimeout(streakShowPendingNow, 500);
    return;
  }
  const check = () => {
    w.queued = false;
    if (STREAK_LEAVE_WATCH !== w || streakCompletionScreenVisible()) return;
    if (w.observer) w.observer.disconnect();
    STREAK_LEAVE_WATCH = null;
    // Saiu: a janela aparece por cima da tela seguinte, logo que ela é desenhada.
    requestAnimationFrame(() => setTimeout(streakShowPendingNow, 60));
  };
  w.observer = new MutationObserver(() => { if (!w.queued){ w.queued = true; requestAnimationFrame(check); } });
  w.observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['style', 'class', 'hidden'] });
}

function streakShowPendingNow(){
  if (!STATE.pendingStreakCelebration) return;
  STATE.pendingStreakCelebration = false;
  streakPendingForget();
  renderTopbarStats();
  showStreakCelebration();
}

// ---- Comemoração pendente guardada no aparelho (B, decisão da autora, 2026-12-26) ----
// Só no mesmo dia (no dia seguinte a janela já estaria desatualizada) e só neste aparelho (localStorage, por site e por conta;
// fica fora do progresso salvo de propósito, ver .claude/rules/testes.md sobre campos novos do estado).
function streakPendingKey(){
  const site = (typeof LANG_ID !== 'undefined' && LANG_ID) ? LANG_ID : 'site';
  const uid = (typeof CURRENT_USER !== 'undefined' && CURRENT_USER && CURRENT_USER.id) ? CURRENT_USER.id : 'convidado';
  return 'pb-sequencia-pendente:' + site + ':' + uid;
}
function streakPendingRemember(){
  try { localStorage.setItem(streakPendingKey(), todayStr()); } catch (e) { /* sem armazenamento: só não lembra */ }
}
function streakPendingForget(){
  try { localStorage.removeItem(streakPendingKey()); } catch (e) {}
}
function streakBusyElsewhere(){
  if (document.body.dataset.activityFocus) return true;                       // no meio de uma atividade
  const app = document.getElementById('app');
  if (app && app.classList.contains('lesson-focus')) return true;             // no meio de uma lição
  if (document.getElementById('novidades-overlay')) return true;
  const dialogs = document.querySelectorAll('.app-modal-overlay, .manual-modal-overlay, .streak-modal-overlay, .age-ack-overlay, [role="dialog"][aria-modal="true"]');
  for (const el of dialogs){ if (el.getClientRects().length) return true; }  // outra janela aberta
  return false;
}
// Chamada ao abrir o site, depois de carregar o progresso (estado-trilha-desafios.js). Espera as outras janelas da entrada
// (idade, novidades, boas-vindas) e nunca abre no meio de uma atividade; se a aluna já entrou numa, o fim dela mostra a janela.
function streakPendingRestore(){
  let day = null;
  try { day = localStorage.getItem(streakPendingKey()); } catch (e) {}
  if (!day) return;
  const today = todayStr();
  if (day !== today || STATE.lastStudyDay !== today){ streakPendingForget(); return; }
  STATE.pendingStreakCelebration = true;
  let tries = 0;
  const attempt = () => {
    if (!STATE.pendingStreakCelebration || STREAK_LEAVE_WATCH) return;
    if (streakBusyElsewhere() || streakCompletionScreenVisible()){ if (++tries < 60) setTimeout(attempt, 1000); return; }
    streakShowPendingNow();
  };
  setTimeout(attempt, 1200);
}

// Etapa 6 ("Voz da Prof. Brune", decisão da dona de 2026-10-26): as telas de conclusão da trilha (Lição concluída,
// Unidade concluída, Ponto de verificação do módulo, Teste de Nível) NÃO abrem mais a janela da sequência por cima;
// ela fica pendente e aparece depois do "Continuar", já de volta à trilha (ou ao sair pelo ✕, ver exitToPath).
// Na 1ª lição do curso a janela também aparece depois do Continuar (decisão da dona de 2026-10-29), mesmo com o bloco
// "Recado da Prof. Brune" já falando da sequência.
function showDeferredStreakCelebration(){
  if (!STATE.pendingStreakCelebration) return;
  if (typeof STEP_STATE !== 'undefined') STEP_STATE.welcomeBShown = false;
  maybeShowStreakCelebration();
}

// ---------- Tela de sequência de streak (estilo Duolingo) ----------
// Aparece uma única vez por dia, na primeira atividade que ativa o streak
// (lição, checkpoint, revisão, jogo de combinar, conjugação...) — nunca de
// novo no mesmo dia, já que registerStudyToday() só chega até aqui na
// primeira chamada depois da virada do dia.
// STREAK_DAY_LABELS agora vem de shared/wizard.js (também usada por
// buildMinutesWeekData lá).
// Semana de SEGUNDA a DOMINGO, igual ao Ranking e à janela da sequência do topo (decisão da dona, 2026-10-30; antes eram
// os últimos 7 dias). Dias que ainda vão chegar ficam com isFuture (círculo tracejado). Mesma conta de
// TopPopCalc.weekDays (shared/janelas-topo.js).
function buildStreakWeekData(now){
  const base = now || new Date();
  const diffToMonday = base.getDay() === 0 ? -6 : 1 - base.getDay();
  const pad = (n) => String(n).padStart(2, '0');
  const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
  const todayKey = keyOf(base);
  const log = STATE.activityLog || {};
  const days = [];
  for (let i = 0; i < 7; i++){
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + diffToMonday + i, 12);
    const key = keyOf(d);
    days.push({ key, label: STREAK_DAY_LABELS[d.getDay()], done: Number(log[key]) > 0, isToday: key === todayKey, isFuture: key > todayKey });
  }
  return days;
}

// Dias da janela depois da lição com o indicador (kind). Sem TopPopCalc (não deve acontecer), cai no ✓ de antes.
function escapeHtmlSafe(x){ return String(x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function streakWeekWithKinds(now){
  const days = buildStreakWeekData(now).map(d => Object.assign({}, d, { future: d.isFuture }));
  const n = typeof effectiveStreak === 'function' ? effectiveStreak() : (Number(STATE.streak) || 0);
  if (typeof window !== 'undefined' && window.TopPopCalc && window.TopPopCalc.markStreakDays) return window.TopPopCalc.markStreakDays(days, n, STATE.lastStudyDay);
  return days.map(d => Object.assign(d, { kind: d.isFuture ? 'vazio' : (d.done ? 'check' : 'vazio') }));
}

function showStreakCelebration(){
  // Fase 1 do sistema de notificações.
  fireNotificationEvent('streak_completed', 'streak', { days: STATE.streak });
  // Título "Você está em uma sequência de {n} dia(s)!" pelo catálogo (.one/.other por n === 1). O número continua
  // num <span id="streak-days-num"> (tem cor própria no CSS); o resto é texto puro (sem innerHTML).
  {
    const n = STATE.streak;
    const h = document.querySelector('#streak-modal-overlay .streak-headline');
    const MARK = '\u0000';
    const tpl = (typeof t === 'function') ? t('streak.modal.headline.' + (n === 1 ? 'one' : 'other'), { n: MARK }) : '';
    if (h && tpl.indexOf(MARK) >= 0){
      const parts = tpl.split(MARK);
      const num = document.createElement('span');
      num.id = 'streak-days-num';
      num.textContent = n;
      h.textContent = '';
      h.appendChild(document.createTextNode(parts[0]));
      h.appendChild(num);
      h.appendChild(document.createTextNode(parts.slice(1).join(MARK)));
    } else {
      document.getElementById('streak-days-num').textContent = n;
      { const u = document.getElementById('streak-days-unit'); if (u) u.textContent = n === 1 ? 'dia' : 'dias'; }
    }
  }
  // 🔥 = dia da sequência atual, ✓ = estudou fora dela, vazio = sem estudo: mesma conta da janela do 🔥 do topo
  // (TopPopCalc.markStreakDays, shared/janelas-topo.js), com a sequência efetiva de sempre (effectiveStreak, shared/srs.js).
  document.getElementById('streak-week-row').innerHTML = streakWeekWithKinds().map(d => `
    <div class="streak-day-item is-${d.kind} ${d.done ? 'done' : ''} ${d.isToday ? 'today' : ''} ${d.isFuture ? 'future' : ''}" data-kind="${d.kind}">
      <div class="streak-day-circle" aria-hidden="true">${d.kind === 'fogo' ? '🔥' : (d.kind === 'check' ? '✓' : '')}</div>
      <div class="streak-day-label" aria-hidden="true">${d.label}</div>
      <span class="sr-only">${escapeHtmlSafe(d.kind === 'fogo' ? t('streakPop.dayInStreak', { day: d.label }) : (d.kind === 'check' ? t('streakPop.dayStudied', { day: d.label }) : t(d.isFuture ? 'streakPop.dayFuture' : 'streakPop.dayNoStudy', { day: d.label })))}</span>
    </div>
  `).join('');
  // Avisos "+N XP" que ainda estavam na tela não ficam empilhados por cima da janela (Etapa 6).
  const layer = document.getElementById('toast-layer');
  if (layer) layer.querySelectorAll('.toast').forEach(el => el.remove());
  document.getElementById('streak-modal-overlay').style.display = 'flex';
}

function dailySeed(str){
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return h;
}

function pickDailyFromPool(pool, salt){
  return pool[dailySeed(STATE.daily.date + ':' + salt) % pool.length];
}

// Resolve o item sorteado do pool revisão/conjugação contra o estoque real
// do dia: devolve o item original (cabe), uma cópia com meta reduzida (tipo
// quantidade, ainda acima do piso) ou o item seguro do pool (conj1 -- nunca
// depende de estoque de revisão). Chamado uma única vez por dia dentro de
// assignTodaysMissions() -- nunca recalculado depois, senão a meta ficaria
// se movendo ao longo do dia conforme o estoque muda.
function resolveRevisaoMission(picked, pool, safeFallbackId){
  const fallback = () => pool.find(m => m.id === safeFallbackId) || picked;
  if (picked.id === 'reviews15'){
    const supply = missionReviewSupply();
    if (supply >= picked.target) return picked;
    if (supply >= MISSION_QUANTITY_FLOOR) return Object.assign({}, picked, { target: supply });
    return fallback();
  }
  if (picked.id === 'overdue3'){
    return missionOverdueSupply() >= picked.target ? picked : fallback();
  }
  if (picked.id === 'matchGame1'){
    return missionMatchGameFeasible() ? picked : fallback();
  }
  if (picked.id === 'speedReview1'){
    return missionSpeedReviewFeasible() ? picked : fallback();
  }
  return picked;
}

// Reconstrói o objeto completo (icon/label/get) do desafio a partir do
// registro persistido ({id, target}) -- state.daily.missions só guarda dados
// serializáveis (sincroniza com o Supabase), nunca funções.
function materializeMission(assigned){
  const base = challengeById(assigned.id);
  if (!base) return null; // pool mudou entre deploys -- atribuição órfã, ignora
  if (assigned.target === base.target) return base;
  const scaled = Object.assign({}, base, { target: assigned.target });
  if (base.labelForTarget) scaled.label = base.labelForTarget(assigned.target);
  return scaled;
}

// Bônus por completar as 3 Missões do dia (não por missão individual --
// cada ação que alimenta uma missão já dá XP por si só em outro lugar; o
// bônus aqui é só pelo conjunto das 3). Chamado de dentro de addXP() (ver
// comentário lá) pra ser checado depois de QUALQUER ganho de XP, já que
// qualquer um deles pode ser o que fecha a última missão do dia.
function checkDailyMissionsBonus(){
  ensureDailyBucket();
  if (STATE.daily.missionsBonusAwarded) return;
  const allDone = todaysChallenges().every(c => (Number(c.get(STATE.daily)) || 0) >= c.target);
  if (!allDone) return;
  STATE.daily.missionsBonusAwarded = true;
  addXP(30);
  showToast(t('toast.dailyMissionsAllDone'));
}

// Notificação "Missão concluída" -- uma por Missão do dia individual (não
// pelo conjunto das 3, isso já é o bônus acima). Guarda em
// STATE.daily.missionsNotified pra disparar exatamente uma vez por missão
// por dia, mesmo que addXP() rode várias vezes depois dela já ter batido a
// meta (ex.: XP de exercícios seguintes na mesma sessão). Chamada do mesmo
// lugar que checkDailyMissionsBonus() (dentro de addXP()), pelo mesmo
// motivo: qualquer ganho de XP pode ser o que fecha uma missão.
function checkDailyMissionCompletions(){
  ensureDailyBucket();
  todaysChallenges().forEach(c => {
    if (STATE.daily.missionsNotified[c.id]) return;
    const current = Number(c.get(STATE.daily)) || 0;
    if (current < c.target) return;
    STATE.daily.missionsNotified[c.id] = true;
    fireNotificationEvent('mission_completed', 'desafios', { mission_label: c.label, mission_icon: c.icon }, 'path');
  });
}

function seedEarnedBadges(){
  // Conquistas com níveis (shared/badge-tracks-app.js): BADGES é montado a partir do progresso já carregado.
  if (typeof rebuildTrackBadges === 'function') rebuildTrackBadges();
  earnedBadgeIds = new Set(BADGES.filter(b => b.check(STATE)).map(b => b.id));
  // C4: conquistas da conta ganhas em outro idioma também valem aqui (sem celebrar de novo).
  // Com os níveis, as conquistas antigas gravadas (ex.: 'streak_7') também contam como o nível equivalente,
  // então os níveis são recalculados depois de ler earned_badges.
  loadAccountEarnedBadges().then(() => {
    if (typeof rebuildTrackBadges === 'function') rebuildTrackBadges();
    BADGES.filter(b => b.check(STATE)).forEach(b => earnedBadgeIds.add(b.id));
    earnedBadgeIds = AccountProgress.unionBadgeIds(earnedBadgeIds, accountEarnedBadgeRows);
    upsertEarnedBadges([...earnedBadgeIds], { backfill: true });
    if (typeof renderProgressView === 'function' && document.getElementById('badge-grid')) renderProgressView();
    if (typeof loadFriendsAcceptedCount === 'function') loadFriendsAcceptedCount();
    if (typeof loadPodiumWeeks === 'function') loadPodiumWeeks();
    if (typeof loadDuoMissionsDone === 'function') loadDuoMissionsDone();
    if (typeof friendsFetchDuoMission === 'function') friendsFetchDuoMission(); // linha da dupla em "Missões do dia"
  });
  // Backfill/sincronização: garante que a tabela pública earned_badges
  // reflita tudo que já era verdade antes desta feature existir, ou que
  // uma sessão anterior não tenha conseguido gravar -- upsert idempotente,
  // sem custo de duplicar (ver shared/auth.js). Sem sobrescrever a data de quem já tinha.
  upsertEarnedBadges([...earnedBadgeIds], { backfill: true });
}

function holdBadgeCelebrations(){ badgeCelebrationHeld = true; }

function releaseBadgeCelebrations(){
  if (!badgeCelebrationHeld) return;
  badgeCelebrationHeld = false;
  processBadgeCelebrationQueue();
}

function checkAndCelebrateBadges(){
  const newlyEarned = [];
  BADGES.forEach(b => {
    if (earnedBadgeIds.has(b.id)) return;
    if (b.check(STATE)){
      earnedBadgeIds.add(b.id);
      newlyEarned.push(b);
    }
  });
  if (newlyEarned.length){
    badgeCelebrationQueue.push(...newlyEarned);
    processBadgeCelebrationQueue();
    // Fase 1 do sistema de notificações -- um evento por badge (não um só
    // pro lote), mesma granularidade da celebração visual acima.
    newlyEarned.forEach(b => {
      fireNotificationEvent('achievement_unlocked', 'gamificacao', { badge_name: b.name, badge_icon: b.icon }, 'profile');
    });
    upsertEarnedBadges(newlyEarned.map(b => b.id));
  }
}

// Fila (não pilha): se dois badges forem ganhos no mesmo instante (ex.: XP
// cruza 500 no mesmo golpe que termina o nível), mostra um de cada vez --
// nunca dois cartões sobrepostos brigando pela mesma área da tela.
function processBadgeCelebrationQueue(){
  if (badgeCelebrationHeld || badgeCelebrationShowing || !badgeCelebrationQueue.length) return;
  badgeCelebrationShowing = true;
  const badge = badgeCelebrationQueue.shift();
  showBadgeUnlockCelebration(badge, () => {
    badgeCelebrationShowing = false;
    processBadgeCelebrationQueue();
  });
}
