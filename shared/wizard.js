// ---------- Plano de estudo: wizard de meta + card de progresso (compartilhado) ----------
// Depende de STATE (STATE.studyGoal, STATE.dailyMinutesLog), saveState()
// (shared/auth.js) e do formato de conteúdo LEVELS/UNITS/STATE.unitProgress,
// já consistente entre os idiomas.
//
// Cada languages/<lang>/content.js e app.js precisa definir:
//   - LEVELS               (array [{id, label}, ...] -- níveis do curso deste
//                            idioma; um idioma novo/pequeno pode ter só 1 item)
//   - LEVEL_DESCRIPTIONS    (objeto { [levelId]: {tier, text} })
//   - LANGUAGE_STUDY_NAME   (string, ex: "francês" -- usado na pergunta do
//                            objetivo: "aprender ${LANGUAGE_STUDY_NAME}?")
// Só chamados dentro de funções, nunca no top-level deste arquivo -- a
// ordem de carregamento dos <script> não importa (hoisting normal).

const DAY_KEY_BY_JS_INDEX = ['sun','mon','tue','wed','thu','fri','sat'];
// Chaves de catálogo escritas por extenso (o lint de i18n só enxerga labelKey: literais).
const WIZARD_DAY_LABEL_KEYS = {
  mon: { labelKey: 'wizard.day.mon' }, tue: { labelKey: 'wizard.day.tue' }, wed: { labelKey: 'wizard.day.wed' },
  thu: { labelKey: 'wizard.day.thu' }, fri: { labelKey: 'wizard.day.fri' }, sat: { labelKey: 'wizard.day.sat' },
  sun: { labelKey: 'wizard.day.sun' },
};
const WIZARD_MONTH_LABEL_KEYS = [
  { labelKey: 'wizard.month.jan' }, { labelKey: 'wizard.month.feb' }, { labelKey: 'wizard.month.mar' },
  { labelKey: 'wizard.month.apr' }, { labelKey: 'wizard.month.may' }, { labelKey: 'wizard.month.jun' },
  { labelKey: 'wizard.month.jul' }, { labelKey: 'wizard.month.aug' }, { labelKey: 'wizard.month.sep' },
  { labelKey: 'wizard.month.oct' }, { labelKey: 'wizard.month.nov' }, { labelKey: 'wizard.month.dec' },
];

// Rótulos de dia da semana avaliados só no uso (t() nunca roda no carregamento
// do módulo). Proxy de 7 posições: fr/app.js e zh/app.js leem
// STREAK_DAY_LABELS[d.getDay()] como se fosse um array.
const STREAK_DAY_LABELS = new Proxy(new Array(7).fill(''), {
  get(target, prop, receiver){
    if (typeof prop === 'string' && /^[0-6]$/.test(prop)) return t(WIZARD_DAY_LABEL_KEYS[DAY_KEY_BY_JS_INDEX[Number(prop)]].labelKey);
    return Reflect.get(target, prop, receiver);
  }
});

function dayDefs(){
  return ['mon','tue','wed','thu','fri','sat','sun'].map(k => ({ key: k, label: t(WIZARD_DAY_LABEL_KEYS[k].labelKey) }));
}


function formatDatePt(date){
  return t('wizard.date', { day: date.getDate(), month: t(WIZARD_MONTH_LABEL_KEYS[date.getMonth()].labelKey), year: date.getFullYear() });
}

function objectiveOptions(){
  return [
    { id: 'fun', icon: '🎭', label: t('wizard.obj.fun') },
    { id: 'travel', icon: '🌍', label: t('wizard.obj.travel') },
    { id: 'friends', icon: '💬', label: t('wizard.obj.friends') },
    { id: 'work', icon: '💼', label: t('wizard.obj.work') },
    { id: 'education', icon: '🎓', label: t('wizard.obj.education') }
  ];
}

// Meta diária em LIÇÕES, não minutos (ver artefato "A Gramática da
// Recompensa", §4) -- 3 faixas nomeadas em vez de um stepper contínuo,
// porque "2 de 3 lições" é uma unidade literal que o aluno já vê na trilha,
// diferente de uma estimativa de minutos que ele não controla diretamente.
function dailyLessonTiers(){
  return [
    { id: 1, icon: '🌱', label: t('wizard.tier.1.label'), desc: t('wizard.tier.1.desc') },
    { id: 2, icon: '🎯', label: t('wizard.tier.2.label'), desc: t('wizard.tier.2.desc') },
    { id: 3, icon: '🔥', label: t('wizard.tier.3.label'), desc: t('wizard.tier.3.desc') }
  ];
}

function remainingUnitsForLevels(levels){
  if (!levels || !levels.length) return [];
  return UNITS.filter(u => levels.includes(u.level) && !STATE.unitProgress[u.id]?.completed);
}

// Lições restantes (não exercícios/minutos): unidades em Modelo B contam as
// lições que faltam de fato (considerando o progresso já feito dentro da
// unidade); unidades sem `lessons` (gramática, ou ainda não migradas) contam
// como 1 lição-equivalente, já que são concluídas de uma vez só.
function remainingLessonCountForUnit(u){
  if (Array.isArray(u.lessons) && u.lessons.length){
    const done = STATE.unitProgress[u.id]?.lessonIdx || 0;
    return Math.max(1, u.lessons.length - done);
  }
  return 1;
}

function estimateLessonsRemainingForLevels(levels){
  return remainingUnitsForLevels(levels).reduce((sum, u) => sum + remainingLessonCountForUnit(u), 0);
}

// Conta pra frente a partir de amanhã, só nos dias da semana marcados, até
// acumular minutos suficientes — devolve a data (não só "em X dias"), igual
// o resumo final do Busuu.
function estimateCompletionDate(minutesRemaining, days, dailyMinutes){
  if (!dailyMinutes) return null;
  if (minutesRemaining === 0) return new Date();
  const sessionsNeeded = Math.ceil(minutesRemaining / dailyMinutes);
  let count = 0;
  for (let i = 0; i < 3650; i++){
    const d = new Date(Date.now() + (i + 1) * 86400000);
    if (days[DAY_KEY_BY_JS_INDEX[d.getDay()]]){
      count++;
      if (count >= sessionsNeeded) return d;
    }
  }
  return null; // nenhum dia da semana selecionado — nunca chega lá
}

// ---------- Assistente (wizard) de configuração da meta ----------
// Meta diária e objetivo são coisas separadas (decisão da dona, 2026-12-24): meta = lições por dia; objetivo = motivo + nível-alvo,
// opcional. Cada caminho tem as próprias etapas e só grava os próprios campos (saveStudyWizard):
//   'plan'      plano completo (convite de quem ainda não tem meta e o lápis do cartão)
//   'lessons'   "Alterar meta diária": só dailyLessonsGoal
//   'objective' "Definir objetivo": só objective e levels
const STUDY_WIZARD_STEPS = ['objective', 'level', 'schedule', 'lessons', 'summary'];
const STUDY_WIZARD_FLOWS = { plan: STUDY_WIZARD_STEPS, lessons: ['lessons'], objective: ['objective', 'level'] };
let STUDY_WIZARD = null;

// `flow` só vale se for um dos nomes acima (ligada direto num clique, a função recebe o evento: plano completo).
function openStudyPlanModal(flow){
  const goal = STATE.studyGoal;
  STUDY_WIZARD = {
    flow: typeof flow === 'string' && STUDY_WIZARD_FLOWS[flow] ? flow : 'plan',
    step: 0,
    objective: goal.objective,
    // null = a aluna nunca escolheu um nível. Nunca um nível padrão: salvar gravaria o A1 como se fosse escolha dela.
    targetLevel: goal.levels?.length ? goal.levels[goal.levels.length - 1] : null,
    days: { ...goal.days },
    hour: goal.hour, minute: goal.minute,
    notifications: goal.notifications,
    dailyLessonsGoal: goal.dailyLessonsGoal || 2
  };
  document.getElementById('study-plan-modal').style.display = 'flex';
  renderStudyWizardStep();
}

function renderStudyWizardStep(){
  const stepName = STUDY_WIZARD_FLOWS[STUDY_WIZARD.flow][STUDY_WIZARD.step];
  if (stepName === 'objective') renderWizardObjectiveStep();
  else if (stepName === 'level') renderWizardLevelStep();
  else if (stepName === 'schedule') renderWizardScheduleStep();
  else if (stepName === 'lessons') renderWizardLessonsStep();
  else if (stepName === 'summary') renderWizardSummaryStep();
}

// Última etapa do caminho: salva (no plano completo, quem salva é o botão do resumo).
function advanceWizard(){
  if (STUDY_WIZARD.step >= STUDY_WIZARD_FLOWS[STUDY_WIZARD.flow].length - 1){ saveStudyWizard(); return; }
  STUDY_WIZARD.step += 1;
  renderStudyWizardStep();
}

function renderWizardObjectiveStep(){
  const bodyEl = document.getElementById('study-plan-wizard-body');
  bodyEl.innerHTML = `
    <div class="wizard-question">${t('wizard.q.objective', { language: LANGUAGE_STUDY_NAME })}</div>
    <div class="wizard-option-list">
      ${objectiveOptions().map(o => `
        <button class="wizard-option-row ${STUDY_WIZARD.objective === o.id ? 'active' : ''}" data-objective="${o.id}">
          <span class="wizard-option-icon">${o.icon}</span>
          <span class="wizard-option-label">${o.label}</span>
        </button>
      `).join('')}
    </div>
  `;
  bodyEl.querySelectorAll('.wizard-option-row').forEach(btn => {
    btn.addEventListener('click', () => {
      STUDY_WIZARD.objective = btn.dataset.objective;
      advanceWizard();
    });
  });
}

function renderWizardLevelStep(){
  const bodyEl = document.getElementById('study-plan-wizard-body');
  bodyEl.innerHTML = `
    <div class="wizard-question">${t('wizard.q.level')}</div>
    <div class="wizard-level-list">
      ${LEVELS.map(l => {
        const desc = LEVEL_DESCRIPTIONS[l.id] || {};
        const active = STUDY_WIZARD.targetLevel === l.id;
        return `
          <button class="wizard-level-row ${active ? 'active' : ''}" data-level="${l.id}">
            <span class="wizard-level-circle">${l.id}</span>
            <span class="wizard-level-text">
              <span class="wizard-level-tier">${desc.tier || ''}</span>
              <span class="wizard-level-desc">${desc.text || ''}</span>
            </span>
          </button>
        `;
      }).join('')}
    </div>
  `;
  bodyEl.querySelectorAll('.wizard-level-row').forEach(btn => {
    btn.addEventListener('click', () => {
      STUDY_WIZARD.targetLevel = btn.dataset.level;
      advanceWizard();
    });
  });
}

function renderWizardScheduleStep(){
  const bodyEl = document.getElementById('study-plan-wizard-body');
  bodyEl.innerHTML = `
    <div class="wizard-question">${t('wizard.q.days')}</div>
    <div class="wizard-day-row">
      ${dayDefs().map(d => `
        <button class="wizard-day-chip ${STUDY_WIZARD.days[d.key] ? 'active' : ''}" data-day="${d.key}">
          <span class="wizard-day-check">${STUDY_WIZARD.days[d.key] ? '✓' : ''}</span>
          <span class="wizard-day-label">${d.label}</span>
        </button>
      `).join('')}
    </div>
    <div class="wizard-question" style="margin-top:26px;">${t('wizard.q.time')}</div>
    <div class="wizard-time-row">
      <input type="number" min="0" max="23" id="wizard-hour-input" value="${STUDY_WIZARD.hour}">
      <span class="wizard-time-sep">:</span>
      <input type="number" min="0" max="59" step="5" id="wizard-minute-input" value="${String(STUDY_WIZARD.minute).padStart(2,'0')}">
    </div>
    <div class="wizard-notif-row">
      <div class="wizard-notif-text">
        <div class="wizard-notif-title">${t('wizard.notif.title')}</div>
        <div class="wizard-notif-sub">${t('wizard.notif.sub')}</div>
      </div>
      <button class="pref-switch" id="wizard-notif-switch" role="switch" aria-checked="${STUDY_WIZARD.notifications}"><span class="pref-switch-knob"></span></button>
    </div>
    <button class="btn btn-primary btn-block wizard-continue-btn" id="wizard-continue-btn">${t('common.continue')}</button>
  `;

  bodyEl.querySelectorAll('.wizard-day-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const key = chip.dataset.day;
      STUDY_WIZARD.days[key] = !STUDY_WIZARD.days[key];
      chip.classList.toggle('active', STUDY_WIZARD.days[key]);
      chip.querySelector('.wizard-day-check').textContent = STUDY_WIZARD.days[key] ? '✓' : '';
    });
  });

  document.getElementById('wizard-hour-input').addEventListener('change', (e) => {
    STUDY_WIZARD.hour = Math.max(0, Math.min(23, parseInt(e.target.value) || 0));
  });
  document.getElementById('wizard-minute-input').addEventListener('change', (e) => {
    STUDY_WIZARD.minute = Math.max(0, Math.min(59, parseInt(e.target.value) || 0));
  });

  const notifSwitch = document.getElementById('wizard-notif-switch');
  notifSwitch.addEventListener('click', () => {
    STUDY_WIZARD.notifications = !STUDY_WIZARD.notifications;
    notifSwitch.setAttribute('aria-checked', STUDY_WIZARD.notifications);
    if (STUDY_WIZARD.notifications && 'Notification' in window && Notification.permission === 'default'){
      Notification.requestPermission();
    }
  });

  document.getElementById('wizard-continue-btn').addEventListener('click', advanceWizard);
}

function renderWizardLessonsStep(){
  const bodyEl = document.getElementById('study-plan-wizard-body');
  bodyEl.innerHTML = `
    <div class="wizard-question">${t('wizard.q.lessons')}</div>
    <div class="wizard-level-list">
      ${dailyLessonTiers().map(tr => `
        <button class="wizard-level-row ${STUDY_WIZARD.dailyLessonsGoal === tr.id ? 'active' : ''}" data-tier="${tr.id}">
          <span class="wizard-level-circle">${tr.icon}</span>
          <span class="wizard-level-text">
            <span class="wizard-level-tier">${tr.label}</span>
            <span class="wizard-level-desc">${tr.desc}</span>
          </span>
        </button>
      `).join('')}
    </div>
    <button class="btn btn-primary btn-block wizard-continue-btn" id="wizard-continue-btn">${t(STUDY_WIZARD.flow === 'lessons' ? 'wizard.lessons.save' : 'common.continue')}</button>
  `;

  bodyEl.querySelectorAll('.wizard-level-row').forEach(btn => {
    btn.addEventListener('click', () => {
      STUDY_WIZARD.dailyLessonsGoal = parseInt(btn.dataset.tier, 10);
      bodyEl.querySelectorAll('.wizard-level-row').forEach(b => b.classList.toggle('active', b === btn));
    });
  });
  document.getElementById('wizard-continue-btn').addEventListener('click', advanceWizard);
}

function renderWizardSummaryStep(){
  const bodyEl = document.getElementById('study-plan-wizard-body');
  const levels = LEVELS.filter((l, i) => i <= LEVELS.findIndex(x => x.id === STUDY_WIZARD.targetLevel)).map(l => l.id);
  const lessonsRemaining = estimateLessonsRemainingForLevels(levels);
  const completionDate = estimateCompletionDate(lessonsRemaining, STUDY_WIZARD.days, STUDY_WIZARD.dailyLessonsGoal);
  const dateLabel = completionDate ? formatDatePt(completionDate) : t('wizard.summary.noDays');
  const goalText = LEVEL_DESCRIPTIONS[STUDY_WIZARD.targetLevel]?.text || '';
  const tier = dailyLessonTiers().find(tr => tr.id === STUDY_WIZARD.dailyLessonsGoal);

  bodyEl.innerHTML = `
    <div class="wizard-summary-title">${t('wizard.summary.title', { date: dateLabel })}</div>
    <div class="wizard-summary-goal-box">
      <span class="wizard-summary-goal-icon">🎯</span>
      <div>
        <div class="wizard-summary-goal-label">${t('wizard.summary.goalLabel')}</div>
        <div class="wizard-summary-goal-text">${goalText}</div>
      </div>
    </div>
    <div class="wizard-summary-plan-header">
      <div class="wizard-summary-plan-title">${t('wizard.summary.planTitle')}</div>
      <button class="wizard-summary-edit-btn" id="wizard-edit-btn">${t('wizard.summary.edit')}</button>
    </div>
    <div class="wizard-day-row wizard-summary-days">
      ${dayDefs().map(d => `
        <div class="wizard-day-chip ${STUDY_WIZARD.days[d.key] ? 'active' : ''}" style="pointer-events:none;">
          <span class="wizard-day-check">${STUDY_WIZARD.days[d.key] ? '✓' : ''}</span>
          <span class="wizard-day-label">${d.label}</span>
        </div>
      `).join('')}
    </div>
    <div class="wizard-summary-stats">
      <div>
        <div class="wizard-summary-stat-label">${t('wizard.summary.rhythm')}</div>
        <div class="wizard-summary-stat-value">${tier.icon} ${tier.label} · ${tier.desc}</div>
      </div>
      <div>
        <div class="wizard-summary-stat-label">${t('wizard.summary.time')}</div>
        <div class="wizard-summary-stat-value">🌅 ${String(STUDY_WIZARD.hour).padStart(2,'0')}:${String(STUDY_WIZARD.minute).padStart(2,'0')}</div>
      </div>
    </div>
    <button class="btn btn-primary btn-block wizard-continue-btn" id="wizard-save-btn">${t('wizard.summary.save')}</button>
  `;

  document.getElementById('wizard-edit-btn').addEventListener('click', () => {
    STUDY_WIZARD.step = 0;
    renderStudyWizardStep();
  });
  document.getElementById('wizard-save-btn').addEventListener('click', saveStudyWizard);
}

function saveStudyWizard(){
  const goal = STATE.studyGoal;
  const flow = STUDY_WIZARD.flow;
  if (flow !== 'lessons'){
    // Só o que foi escolhido: sem escolha, o campo salvo fica como estava (nada de motivo ou nível padrão).
    if (STUDY_WIZARD.objective) goal.objective = STUDY_WIZARD.objective;
    const alvo = LEVELS.findIndex(x => x.id === STUDY_WIZARD.targetLevel);
    if (alvo >= 0) goal.levels = LEVELS.slice(0, alvo + 1).map(l => l.id);
  }
  if (flow === 'plan'){
    goal.days = { ...STUDY_WIZARD.days };
    goal.hour = STUDY_WIZARD.hour;
    goal.minute = STUDY_WIZARD.minute;
    goal.notifications = STUDY_WIZARD.notifications;
  }
  if (flow !== 'objective'){
    const metaAntes = goal.dailyLessonsGoal || 0;
    goal.dailyLessonsGoal = STUDY_WIZARD.dailyLessonsGoal;
    // Meta trocada: a maior do dia vai já para o registro do curso (caminho 1 da dona, 2026-12-24; não conta como estudo).
    if (window.MetaDiaria) window.MetaDiaria.registrarMeta(metaAntes, goal.dailyLessonsGoal);
  }
  saveState();
  document.getElementById('study-plan-modal').style.display = 'none';
  renderStudyPlanCard();
  // O cartão foi redesenhado: o botão que abriu a janela é outro elemento; o foco do teclado volta para ele.
  if (flow !== 'plan') setTimeout(() => { const b = document.querySelector(`#study-plan-body [data-mj-editar="${flow}"]`); if (b) b.focus({ preventScroll: true }); }, 0);
}

// ---------- Cartão "Minha jornada de aprendizado" (aba Metas; plano docs/metas-jornada-plano.md, aprovado em 2026-12-23) ----------
// Lê só o contrato MetaDiaria.resumo() (shared/core/meta-diaria.js, plano 4.4) e redesenha quando o banco responde
// (MetaDiaria.aoMudar). Mostra um número só: "dias com a meta completa" do CURSO; dias de estudo e sequência ficam na janela do 🔥.
// Meta do dia = N lições + revisão (P-138). Sem meta: semana com "dias com estudo", sem nada de incompleto (plano, seção 5).
// Grátis x Premium: tudo grátis.
const METAS_UI = { diaAberto: null, ouvindo: false, comemorando: null };

function metasEsc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }
function metasDiaDate(dia){ const p = String(dia).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2], 12); }
function metasDiaLabel(dia){ return STREAK_DAY_LABELS[metasDiaDate(dia).getDay()]; }

// Prazo do plano (o mesmo de sempre: dias marcados e lições por dia) e o resumo do dia para a tela.
function metasResumo(){
  const goal = STATE.studyGoal;
  const temMeta = Number(goal.dailyLessonsGoal) > 0; // a meta diária vale sozinha; o objetivo é opcional (dona, 2026-12-24)
  const temNivel = !!(goal.levels && goal.levels.length);
  const faltando = temMeta && temNivel ? estimateLessonsRemainingForLevels(goal.levels) : 0;
  // Prazo e estimativa saem do nível-alvo: sem nível não há "lições que faltam" (com 0, o prazo sairia "hoje").
  const prazo = temMeta && temNivel ? estimateCompletionDate(faltando, goal.days || {}, goal.dailyLessonsGoal) : null;
  const r = window.MetaDiaria
    ? window.MetaDiaria.resumo({ revisaoHoje: dailyReviewEffective(), nadaParaRevisar: dailyNothingToReview(), licoesFaltando: faltando, prazo: prazo ? window.MetaDiaria.diaDe(prazo) : null })
    : null;
  return { r, prazo, temMeta };
}

// Resumo de um dia ao tocar na bolinha: "2 lições · revisão ✓". Dia de antes do registro: só as lições (plano, 3.3).
function metasResumoDoDia(d, semMeta){
  // 0 vai para o plural ("0 lições"): o Intl.PluralRules do português põe o 0 junto com o 1.
  const licoes = d.licoes === 0 ? tp('metas.day.lessons', 2, { n: 0 }) : tp('metas.day.lessons', d.licoes, { n: d.licoes });
  if (semMeta) return d.estado === 'estudo' ? t('metas.day.studied') : t('metas.day.notStudied');
  if (d.antigo) return licoes;
  return licoes + ' · ' + t(d.revisao ? 'metas.day.reviewDone' : (d.hoje ? 'metas.day.reviewTodo' : 'metas.day.reviewNone'));
}

function metasSemanaHTML(r){
  const semMeta = r.semMeta;
  const aberto = r.semana.dias.find(d => d.dia === METAS_UI.diaAberto && !d.futuro);
  const icone = { completo: '✓', parcial: '⏳', estudo: '✓' };
  const nomeEstado = (e) => semMeta ? t(e === 'estudo' ? 'metas.state.studied' : 'metas.state.notStudied')
    : t({ completo: 'metas.state.complete', parcial: 'metas.state.partial' }[e] || 'metas.state.notStarted');
  const dias = r.semana.dias.map(d => {
    const label = metasDiaLabel(d.dia);
    const cls = `mj-dia is-${d.estado}${d.hoje ? ' is-today' : ''}${aberto && aberto.dia === d.dia ? ' is-open' : ''}`;
    const marca = `<span class="mj-dot" aria-hidden="true">${icone[d.estado] || ''}</span><span class="mj-dlabel" aria-hidden="true">${metasEsc(label)}</span>`;
    if (d.futuro) return `<li class="${cls}"><span class="mj-dia-btn" aria-hidden="true">${marca}</span><span class="sr-only">${metasEsc(t('streakPop.dayFuture', { day: label }))}</span></li>`;
    const aria = `${label}${d.hoje ? ' (' + t('metas.day.today') + ')' : ''}: ${nomeEstado(d.estado)}. ${metasResumoDoDia(d, semMeta)}`;
    return `<li class="${cls}"${d.hoje ? ' aria-current="date"' : ''}><button type="button" class="mj-dia-btn" data-mj-dia="${d.dia}" aria-pressed="${aberto && aberto.dia === d.dia ? 'true' : 'false'}" aria-label="${metasEsc(aria)}">${marca}</button></li>`;
  }).join('');
  const legenda = semMeta
    ? [['estudo', 'metas.state.studied'], ['vazio', 'metas.state.notStudied']]
    : [['completo', 'metas.state.complete'], ['parcial', 'metas.state.partial'], ['vazio', 'metas.state.notStarted']];
  const resumoDia = aberto
    ? `<p class="mj-dia-resumo"><strong>${metasEsc(aberto.hoje ? t('metas.day.today') : metasDiaLabel(aberto.dia))}:</strong> ${metasEsc(metasResumoDoDia(aberto, semMeta))}</p>`
    : `<p class="mj-dia-resumo mj-dia-dica">${metasEsc(t('metas.week.tapHint'))}</p>`;
  return `<ol class="mj-semana" aria-label="${metasEsc(t('metas.week.title'))}">${dias}</ol>
    <ul class="mj-legenda" aria-hidden="true">${legenda.map(([e, k]) => `<li class="is-${e}"><span class="mj-dot">${icone[e] || ''}</span>${metasEsc(t(k))}</li>`).join('')}</ul>
    <div class="mj-dia-resumo-caixa">${resumoDia}</div>`;
}

// Caixa "Sua meta": a meta diária sempre; embaixo, o objetivo (motivo + nível-alvo), que é opcional e nunca aparece como erro.
function metasMetaHTML(goal){
  const tier = dailyLessonTiers().find(tr => tr.id === Math.min(3, Number(goal.dailyLessonsGoal)));
  const motivo = objectiveOptions().find(o => o.id === goal.objective)?.label || '';
  const nivel = goal.levels && goal.levels.length ? t('metas.objective.level', { level: goal.levels[goal.levels.length - 1] }) : '';
  const objetivo = [motivo, nivel].filter(Boolean).join(' · ');
  const linha = objetivo ? t('metas.objective.value', { objective: objetivo }) : t('metas.objective.none');
  return `<div class="wizard-summary-goal-box mj-meta">
      <span class="wizard-summary-goal-icon" aria-hidden="true">🎯</span>
      <div class="mj-meta-corpo">
        <div class="wizard-summary-goal-label">${t('wizard.summary.goalLabel')}</div>
        <div class="wizard-summary-goal-text">${metasEsc(tier ? tier.desc : '')}</div>
        <button type="button" class="btn btn-secondary btn-sm mj-meta-btn" data-mj-editar="lessons" aria-haspopup="dialog">${metasEsc(t('metas.goal.change'))}</button>
        <div class="mj-objetivo">
          <p class="mj-objetivo-texto" id="mj-objetivo-texto">${metasEsc(linha)}</p>
          <button type="button" class="btn btn-secondary btn-sm mj-meta-btn" id="mj-objetivo-btn" data-mj-editar="objective" aria-haspopup="dialog"${objetivo ? ' aria-labelledby="mj-objetivo-btn mj-objetivo-texto"' : ''}>${metasEsc(objetivo ? t('wizard.summary.edit') : t('metas.objective.set'))}</button>
        </div>
      </div>
    </div>`;
}

function metasHojeHTML(r){
  const e = r.hoje.etapas;
  const pct = e.total ? Math.round((e.feitas / e.total) * 100) : 0;
  const statusKey = { 'nao-iniciada': 'metas.today.status.notStarted', 'em-andamento': 'metas.today.status.inProgress', concluida: 'metas.today.status.done' }[e.status];
  const licoesOk = r.hoje.licoes >= r.meta;
  const linha = (ok, icone, rotulo, valor) => `<li class="mj-etapa${ok ? ' ok' : ''}"><span aria-hidden="true">${icone}</span><span class="mj-etapa-rotulo">${metasEsc(rotulo)}</span><span class="mj-etapa-valor">${metasEsc(valor)}</span></li>`;
  const acao = e.proximaAcao === 'licao' ? `<button type="button" class="btn btn-primary btn-block mj-cta" data-mj-acao="licao">${metasEsc(t('metas.today.ctaLesson'))}</button>`
    : e.proximaAcao === 'revisao' ? `<button type="button" class="btn btn-primary btn-block mj-cta" data-mj-acao="revisao">${metasEsc(t('metas.today.ctaReview'))}</button>`
    : `<p class="mj-feito"><span aria-hidden="true">✓</span> ${metasEsc(t('metas.today.allDone'))}</p>`;
  return `<section class="mj-bloco mj-hoje" aria-labelledby="mj-hoje-titulo">
      <div class="mj-bloco-topo"><h3 class="mj-bloco-titulo" id="mj-hoje-titulo">${metasEsc(t('metas.today.title'))}</h3>
        <span class="mj-status is-${e.status}">${metasEsc(t(statusKey))}</span></div>
      <p class="mj-etapas-num">${metasEsc(tp('metas.today.steps', e.total, { done: e.feitas, total: e.total }))}</p>
      <div class="mj-barra" role="progressbar" aria-valuemin="0" aria-valuemax="${e.total}" aria-valuenow="${e.feitas}" aria-label="${metasEsc(tp('metas.today.steps', e.total, { done: e.feitas, total: e.total }))}"><div class="mj-barra-fill" style="width:${pct}%"></div></div>
      <ul class="mj-etapas">
        ${linha(licoesOk, '📘', t(r.meta === 1 ? 'wizard.chip.lesson' : 'wizard.chip.lessons'), `${Math.min(r.hoje.licoes, r.meta)}/${r.meta}${licoesOk ? ' ✓' : ''}`)}
        ${linha(r.hoje.revisao, '🔁', t('wizard.chip.review'), r.hoje.nadaParaRevisar ? t('metas.today.nothingToReview') : (r.hoje.revisao ? '✓' : t('wizard.chip.reviewTodo')))}
      </ul>
      ${acao}
    </section>`;
}

function metasSemanaBlocoHTML(r){
  const n = r.semMeta ? r.semana.comEstudo : r.semana.completos;
  const pct = Math.round((n / 7) * 100);
  const rotulo = r.semMeta ? t('metas.week.studyDays') : t('metas.week.goalDays');
  // Com a faixa "Semana perfeita!" (7/7) a frase repetiria o mesmo texto: some.
  const frase = r.semMeta || r.semana.completos === 7 ? '' : `<p class="mj-frase">${metasEsc(t('metas.week.phrase.' + r.frase))}</p>`;
  const perfeita = !r.semMeta && r.semana.completos === 7
    ? `<div class="mj-perfeita" data-mj-perfeita><span class="mj-perfeita-icone" aria-hidden="true">🎉</span><div><p class="mj-perfeita-titulo">${metasEsc(t('metas.perfect.title'))}</p><p class="mj-perfeita-texto">${metasEsc(t('metas.perfect.text'))}</p></div></div>` : '';
  return `<section class="mj-bloco mj-semana-bloco" aria-labelledby="mj-semana-titulo">
      <h3 class="mj-bloco-titulo" id="mj-semana-titulo">${metasEsc(t('metas.week.title'))}</h3>
      ${perfeita}
      <div class="mj-anel-linha">
        <div class="mj-anel" style="--pct:${pct}" aria-hidden="true"><div class="mj-anel-dentro"><span class="mj-anel-num">${n}</span><span class="mj-anel-de">${metasEsc(t('metas.week.ofSeven'))}</span></div></div>
        <div class="mj-anel-texto"><p class="mj-anel-rotulo"><strong>${metasEsc(t('metas.week.count', { n }))}</strong> ${metasEsc(rotulo)}</p>${frase}</div>
      </div>
      ${metasSemanaHTML(r)}
    </section>`;
}

function renderStudyPlanCard(){
  const subEl = document.getElementById('study-plan-sub');
  const bodyEl = document.getElementById('study-plan-body');
  if (!subEl || !bodyEl) return;
  const goal = STATE.studyGoal;
  const { r, prazo, temMeta } = metasResumo();
  // L1 (auditoria de acessibilidade, 2026-12-24): o cartão é redesenhado quando o banco responde; o foco do teclado volta para
  // o mesmo botão (dia ou ação) em vez de cair no começo da página.
  const focoAntes = metasFocoAtual(bodyEl);
  if (focoAntes) setTimeout(() => metasDevolverFoco(bodyEl, focoAntes), 0);
  if (window.MetaDiaria && !METAS_UI.ouvindo){
    METAS_UI.ouvindo = true;
    // O banco respondeu ou a fila mudou: redesenha só se a aba Metas estiver aberta.
    window.MetaDiaria.aoMudar(() => { const v = document.getElementById('view-goals'); if (v && v.classList.contains('active')) renderStudyPlanCard(); });
  }

  if (!temMeta || !r || r.semMeta){
    // Sem meta: convite + a semana com os dias de estudo. Nada amarelo, nada de "incompleta" (plano, seção 5).
    subEl.textContent = t('wizard.card.setSub');
    bodyEl.innerHTML = `${r ? metasSemanaBlocoHTML(r) : ''}
      <button class="btn btn-primary btn-block mj-cta" id="study-plan-cta-btn">${metasEsc(t('metas.noGoal.cta'))}</button>`;
    document.getElementById('study-plan-cta-btn').addEventListener('click', () => openStudyPlanModal('plan'));
    metasLigarDias(bodyEl);
    if (typeof movMetasDesenhou === 'function') movMetasDesenhou(bodyEl);
    maybeShowJornadaNovidade();
    return;
  }

  const dateLabel = prazo ? formatDatePt(prazo) : null;
  // Estimativa pelo ritmo real (plano, seção 6): sem dados, a linha nem é criada.
  let estimativa = '';
  if (r.previsao){
    const frase = r.previsao.noPrazo ? t('metas.estimate.onTime') : t('metas.estimate.date', { date: '<strong>' + metasEsc(formatDatePt(metasDiaDate(r.previsao.data))) + '</strong>' });
    estimativa = `<p class="mj-estimativa" data-mj-estimativa><span class="mj-estimativa-tag">${metasEsc(t('metas.estimate.label'))}</span>${frase}</p>`;
  }

  subEl.innerHTML = dateLabel ? t('metas.deadline', { date: '<strong>' + metasEsc(dateLabel) + '</strong>' }) : metasEsc(t('metas.deadlineNone'));
  bodyEl.innerHTML = `
    ${metasMetaHTML(goal)}
    ${estimativa}
    ${metasHojeHTML(r)}
    ${metasSemanaBlocoHTML(r)}`;
  bodyEl.querySelectorAll('[data-mj-acao]').forEach(b => b.addEventListener('click', () => metasAcao(b.getAttribute('data-mj-acao'))));
  bodyEl.querySelectorAll('[data-mj-editar]').forEach(b => b.addEventListener('click', () => openStudyPlanModal(b.getAttribute('data-mj-editar'))));
  metasLigarDias(bodyEl);
  if (typeof movMetasDesenhou === 'function') movMetasDesenhou(bodyEl); // 4A a 4C: só no 1º desenho depois de abrir a aba
  metasTalvezComemorar(r, bodyEl);
  maybeShowJornadaNovidade();
}

function metasFocoAtual(bodyEl){
  const a = document.activeElement;
  if (!a || !bodyEl.contains(a)) return null;
  for (const attr of ['data-mj-dia', 'data-mj-acao', 'data-mj-editar']) if (a.hasAttribute(attr)) return { attr, valor: a.getAttribute(attr) };
  if (a.id) return { attr: 'id', valor: a.id };
  return null;
}
function metasDevolverFoco(bodyEl, f){
  if (document.activeElement && document.activeElement !== document.body) return; // o foco não se perdeu, ou a pessoa já foi para outro lugar
  const el = [...bodyEl.querySelectorAll('[' + f.attr + ']')].find(e => e.getAttribute(f.attr) === f.valor);
  if (el) el.focus({ preventScroll: true });
}
// L2 (2026-12-24): uma região de aviso só, criada uma vez fora do corpo redesenhado; o resumo do dia tocado é escrito nela.
function metasAnunciar(texto){
  const card = document.getElementById('study-plan-card');
  if (!card) return;
  let el = document.getElementById('mj-anuncio');
  if (!el){ el = document.createElement('div'); el.id = 'mj-anuncio'; el.className = 'sr-only'; el.setAttribute('aria-live', 'polite'); card.appendChild(el); }
  el.textContent = '';
  setTimeout(() => { el.textContent = texto; }, 60);
}
function metasLigarDias(bodyEl){
  bodyEl.querySelectorAll('[data-mj-dia]').forEach(b => b.addEventListener('click', () => {
    const dia = b.getAttribute('data-mj-dia');
    METAS_UI.diaAberto = METAS_UI.diaAberto === dia ? null : dia;
    renderStudyPlanCard();
    const again = document.querySelector(`[data-mj-dia="${dia}"]`);
    if (again) again.focus({ preventScroll: true });
    const resumo = document.querySelector('#study-plan-body .mj-dia-resumo');
    if (resumo) metasAnunciar(resumo.textContent.trim());
  }));
}

// Botão da próxima etapa: lição antes da revisão (Q6).
function metasAcao(acao){
  if (acao === 'revisao'){ if (typeof switchTab === 'function') switchTab('review'); return; }
  if (typeof switchTab === 'function') switchTab('path');
  try {
    const next = nextTrailItem(trailGroups(), STATE.unitProgress);
    if (next && typeof openUnitDetail === 'function') openUnitDetail(next.unitId);
  } catch (e) { /* fica na trilha */ }
}

// 7/7: só comemora o aparelho que reservou a semana no banco (claim_goal_week, uma vez por semana por curso).
// Com "reduzir movimento", o aviso aparece sem confete (spawnConfetti já não anima).
function metasTalvezComemorar(r, bodyEl){
  if (!r.precisaReservar || !window.MetaDiaria || METAS_UI.comemorando === r.semana.segunda) return;
  METAS_UI.comemorando = r.semana.segunda;
  window.MetaDiaria.reservarSemana(r.semana.segunda).then(ganhou => {
    if (!ganhou){ METAS_UI.comemorando = null; return; }
    const caixa = document.querySelector('#study-plan-body [data-mj-perfeita]');
    if (caixa) caixa.classList.add('mj-perfeita-agora');
    if (typeof spawnConfetti === 'function') spawnConfetti(40, 1600);
  });
}

// ---------- Chip de meta diária persistente (Home/Trilha) ----------
// A meta mora na seção "Metas" de Perfil (ver artefato de navegação,
// decisão #11 -- separada de "Progresso", que é só histórico/conquistas).
// Clique leva direto pro card completo -- não duplica nenhuma lógica do
// wizard/card, só resume o essencial.
let chipOuveMeta = false;
function renderDailyGoalChip(){
  const chip = document.getElementById('daily-goal-chip');
  if (!chip) return;
  if (!STATE.studyGoal.dailyLessonsGoal){ chip.style.display = 'none'; chip.innerHTML = ''; return; }
  // Meta de hoje = a maior escolhida no dia (caminho 1 da dona, 2026-12-24), a mesma da aba Metas e do histórico.
  const goal = window.MetaDiaria && typeof window.MetaDiaria.metaDeHoje === 'function'
    ? (window.MetaDiaria.metaDeHoje() || STATE.studyGoal.dailyLessonsGoal) : STATE.studyGoal.dailyLessonsGoal;
  chip.dataset.meta = String(goal);
  if (window.MetaDiaria && !chipOuveMeta){
    chipOuveMeta = true;
    // O registro do dia chegou do banco (ou da fila) depois do desenho: redesenha só se a meta de hoje mudou.
    window.MetaDiaria.aoMudar(() => { const c = document.getElementById('daily-goal-chip'); if (c && c.dataset.meta && Number(c.dataset.meta) !== window.MetaDiaria.metaDeHoje()) renderDailyGoalChip(); });
  }
  ensureDailyBucket();
  // Number(...) || 0: nunca deixa um campo ausente virar NaN silencioso (ver
  // auditoria "O problema dos 100%" -- ensureDailyBucket() já reconcilia
  // isso na maioria dos casos, mas este piso garante que nunca mais apareça
  // "undefined" no texto nem uma barra cheia sem ter concluído).
  const done = Number(STATE.daily.lessonsForGoal) || 0;
  const pct = Math.min(100, Math.round((done / goal) * 100));
  const lessonsOk = done >= goal;
  // Meta = lições + revisão (decisão da autora, 2026-12-04): a revisão do dia conta feita com uma sessão de qualquer
  // tamanho hoje, ou quando não há nada para revisar hoje E já tem lição no dia (opção A, 2026-12-24: só abrir o site não é estudo).
  const nothingToReview = dailyNothingToReviewOnly();
  const reviewOk = dailyReviewDoneForGoal();
  const reached = lessonsOk && reviewOk;
  // Revisão do dia que conta: vai para o registro do curso no banco (repetir não duplica). Fila vazia sem lição não vai.
  if (reviewOk && window.MetaDiaria) window.MetaDiaria.enviar({ revisao: true });
  // No chip o espaço é curto (no celular "nada para revisar hoje" cortava): texto curto na tela, completo no leitor de tela.
  const reviewValue = nothingToReview ? t('wizard.chip.reviewNothing') : (reviewOk ? '✓' : t('wizard.chip.reviewTodo'));
  chip.style.display = 'flex';
  chip.classList.toggle('done', reached);
  chip.setAttribute('aria-label', tp('wizard.chip.aria', goal, { done, goal, review: nothingToReview ? t('metas.today.nothingToReview') : t(reviewOk ? 'wizard.chip.reviewDoneWord' : 'wizard.chip.reviewTodo') }));
  chip.innerHTML = `
    <span class="daily-goal-chip-icon" aria-hidden="true">🎯</span>
    <div class="daily-goal-chip-body" aria-hidden="true">
      <div class="daily-goal-chip-label">${t('wizard.chip.title')}</div>
      <div class="daily-goal-chip-parts">
        <div class="daily-goal-chip-part${lessonsOk ? ' ok' : ''}" data-part="lesson">
          <div class="daily-goal-chip-part-label">📘 ${t(goal === 1 ? 'wizard.chip.lesson' : 'wizard.chip.lessons')} <span class="daily-goal-chip-part-value">${Math.min(done, goal)}/${goal}${lessonsOk ? ' ✓' : ''}</span></div>
          <div class="daily-goal-chip-track"><div class="daily-goal-chip-fill" style="width:${pct}%"></div></div>
        </div>
        <div class="daily-goal-chip-part${reviewOk ? ' ok' : ''}" data-part="review">
          <div class="daily-goal-chip-part-label">🔁 ${t('wizard.chip.review')} <span class="daily-goal-chip-part-value">${reviewValue}</span></div>
          <div class="daily-goal-chip-track"><div class="daily-goal-chip-fill" style="width:${reviewOk ? 100 : 0}%"></div></div>
        </div>
      </div>
    </div>
    ${reached ? '<span class="daily-goal-chip-check" aria-hidden="true">✓</span>' : ''}
  `;
  if (typeof movMetaDoDia === 'function') movMetaDoDia(chip, pct, reached); // meta batida: barra enche, ✓ carimba (movimento.js)
  maybeShowGoalNovidade();
}

// Janela de novidades "Sua meta agora inclui a revisão" (regra .claude/rules/novidades.md; pedido da autora, 2026-12-09).
// Só para quem já tinha meta antes do plano da entrada: conta criada antes de 10/12/2026 (dia em que o plano entrou no ar) e
// studyGoal.blocker vazio (P-143: blocker vazio sozinho pegava conta nova que pulou o plano). Com a Meta de hoje na tela, fora
// da lição e sem outra janela aberta (confirmação de idade, boas-vindas...). Uma vez por pessoa: quem guarda é shared/novidades.js.
const GOAL_NOVIDADE_CONTAS_ANTES_DE = '2026-12-10';
let goalNovidadeAgendada = false;
function goalNovidadeContaAntiga(){
  const u = (typeof CURRENT_USER !== 'undefined') ? CURRENT_USER : null;
  const criada = u && u.created_at ? String(u.created_at).slice(0, 10) : '';
  return !!criada && criada < GOAL_NOVIDADE_CONTAS_ANTES_DE;
}
function maybeShowGoalNovidade(){
  if (goalNovidadeAgendada || !window.Novidades || STATE.studyGoal.blocker || !goalNovidadeContaAntiga()) return;
  if (typeof progressLoadedOk !== 'undefined' && !progressLoadedOk) return;
  goalNovidadeAgendada = true;
  setTimeout(() => {
    const chip = document.getElementById('daily-goal-chip');
    const visivel = chip && chip.style.display !== 'none' && chip.offsetParent !== null;
    const ocupado = [...document.querySelectorAll('[aria-modal="true"]')].some(e => e.getClientRects().length > 0) || document.body.classList.contains('lesson-focus');
    if (!visivel || ocupado){ goalNovidadeAgendada = false; return; } // tenta de novo no próximo desenho da meta
    window.Novidades.mostrar('meta-licao-revisao-2026-12');
  }, 1200);
}

// Janela de novidades da aba Metas nova (2026-12-23): uma vez por pessoa (Novidades guarda quem já viu), só com a aba Metas na
// tela, só para conta criada antes da mudança e nunca por cima de outra janela ou da lição.
const JORNADA_NOVIDADE_CONTAS_ANTES_DE = '2026-12-24';
let jornadaNovidadeAgendada = false;
function maybeShowJornadaNovidade(){
  if (jornadaNovidadeAgendada || !window.Novidades) return;
  const u = (typeof CURRENT_USER !== 'undefined') ? CURRENT_USER : null;
  const criada = u && u.created_at ? String(u.created_at).slice(0, 10) : '';
  if (!criada || criada >= JORNADA_NOVIDADE_CONTAS_ANTES_DE) return;
  if (typeof progressLoadedOk !== 'undefined' && !progressLoadedOk) return;
  jornadaNovidadeAgendada = true;
  setTimeout(() => {
    const aba = document.getElementById('view-goals');
    const ocupado = [...document.querySelectorAll('[aria-modal="true"]')].some(e => e.getClientRects().length > 0) || document.body.classList.contains('lesson-focus');
    if (!aba || !aba.classList.contains('active') || ocupado){ jornadaNovidadeAgendada = false; return; }
    window.Novidades.mostrar('minha-jornada-2026-12');
  }, 900);
}

// Revisão do dia para a meta (opção A da dona, 2026-12-24; regra em MetaDiaria.revisaoDoDia):
// - efetiva: pelo menos um cartão revisado hoje (registerDailyReviewCard);
// - nada para revisar: nenhum cartão para hoje na Revisão (mesma fila do "Estudar tudo (N)"; conta nova sem cartão também);
// - conta para a meta: efetiva, ou nada para revisar COM pelo menos uma lição hoje. Sozinha, a fila vazia não é estudo.
function dailyReviewEffective(){
  ensureDailyBucket();
  return (Number(STATE.daily.reviewsDone) || 0) > 0;
}
function dailyNothingToReview(){
  try {
    if (typeof getStudyQueue !== 'function' || typeof eligibleReviewPool !== 'function') return false;
    return getStudyQueue(eligibleReviewPool(), { scope: 'due', newCardsLimit: STATE.studySettings.newCardsPerDay }).length === 0;
  } catch (e) { return false; }
}
// Fila vazia e nenhum cartão revisado hoje: a linha "Revisão" mostra "nada para revisar hoje".
function dailyNothingToReviewOnly(){ return !dailyReviewEffective() && dailyNothingToReview(); }
function dailyReviewDoneForGoal(){
  ensureDailyBucket();
  const efetiva = dailyReviewEffective();
  const licoes = Number(STATE.daily.lessonsForGoal) || 0;
  if (window.MetaDiaria && typeof window.MetaDiaria.revisaoDoDia === 'function'){
    return window.MetaDiaria.revisaoDoDia({ efetiva, nadaParaRevisar: !efetiva && dailyNothingToReview(), licoes }).conta;
  }
  return efetiva || (licoes > 0 && dailyNothingToReview());
}

// Plano escolhido na entrada (index.html, askStudyPlanThenProceed): grava a meta e a trava neste curso, uma vez só e
// só se a meta ainda não existe (nunca sobrescreve uma meta escolhida em Minhas metas). Devolve true se gravou.
const ONBOARDING_PLAN_KEY = 'onboarding-plan';
const ONBOARDING_PLAN_MAX_AGE_MS = 3 * 24 * 60 * 60 * 1000;
function takeOnboardingPlan(){
  let raw = null;
  try { raw = window.localStorage.getItem(ONBOARDING_PLAN_KEY); } catch (e) { return null; }
  if (!raw) return null;
  let plan = null;
  try { plan = JSON.parse(raw); } catch (e) { plan = null; }
  const stale = !plan || !plan.at || Date.now() - plan.at > ONBOARDING_PLAN_MAX_AGE_MS;
  if (stale){ try { window.localStorage.removeItem(ONBOARDING_PLAN_KEY); } catch (e) {} return null; }
  if (plan.appKey !== APP_KEY) return null; // é de outro curso: fica para ele
  try { window.localStorage.removeItem(ONBOARDING_PLAN_KEY); } catch (e) {}
  return plan;
}
function applyOnboardingPlan(){
  const plan = takeOnboardingPlan();
  if (!plan) return false;
  const goal = STATE.studyGoal;
  // "Pular" no plano da entrada: sem meta, como antes; só fica a marca blocker:'skip' para o resumo das respostas
  // (2026-12-12, pedido da dona). Quem já tem meta ou resposta não é tocado.
  if (plan.skipped){
    if (!goal.dailyLessonsGoal && !goal.blocker){ goal.blocker = 'skip'; saveState(); }
    return false;
  }
  const tier = [1, 2, 3].indexOf(Number(plan.goal)) >= 0 ? Number(plan.goal) : 0;
  if (tier && !goal.dailyLessonsGoal){
    goal.dailyLessonsGoal = tier;
    if (window.MetaDiaria) window.MetaDiaria.registrarMeta(0, tier); // meta nova do dia no registro do curso (não é estudo)
    if (['start', 'forget', 'speak', 'time'].indexOf(plan.blocker) >= 0) goal.blocker = plan.blocker;
    saveState();
  }
  renderDailyGoalChip();
  return !!plan.startLesson;
}

document.getElementById('daily-goal-chip')?.addEventListener('click', () => switchTab('goals'));

// O /pt (sem aulas) não tem a aba Metas nem o botão de editar a meta (2026-11-30): sem o botão, nada a ligar.
document.getElementById('study-plan-edit-btn')?.addEventListener('click', () => openStudyPlanModal('plan'));
document.getElementById('study-plan-modal-close').addEventListener('click', () => {
  document.getElementById('study-plan-modal').style.display = 'none';
});
document.getElementById('study-plan-modal').addEventListener('click', (e) => {
  if (e.target.id === 'study-plan-modal') document.getElementById('study-plan-modal').style.display = 'none';
});
