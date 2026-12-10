// ---------- Visão Geral (Painel de Admin, Central de Controle): dados e eventos ----------
// Primeira aba do Painel de Admin desde 2026-11-24 (substituiu Badges). Só a admin vê: a tela esconde, e quem barra de verdade são
// as RPCs da migration 146 (admin_overview_stats / admin_overview_reviews, not_authorized para quem não é admin).
// A Situação (Em dia/Atenção/Parado/Sem estudo) NÃO vem do banco: reaproveita as linhas da aba Alunos (studentLoadRows + tsuRowData,
// shared/admin-students.js), então o número bate com a aba Alunos. Peças de HTML: shared/admin-overview-ui.js.
// Plano e decisões: docs/central-de-controle-plano.md.
//
// Depende de: shared/supabase-client.js (supabaseClient), shared/roles.js (fetchMyStudents), shared/admin-students.js (studentLoadRows,
// STUDENT_VIEW, openStudentFicha), shared/teacher-panel.js (switchTeacherPanelSection), languages/<lang>/app.js (isAdminUser, switchTab).

const ADMIN_OVERVIEW = {
  days: 30, scope: 'mine', language: 'all',
  stats: null, statsError: false, reviews: null, reviewsError: false, situation: null, xpAlerts: null, exitSummary: null, attention: null, attentionToken: 0,
  openBand: null, openSit: null,
  // Engajamento "7 dias | 4 semanas" (172): a escolha fica guardada no aparelho; as 4 semanas só são buscadas quando escolhidas.
  engWindow: adminOverviewSavedEngWindow(), eng4w: null, eng4wError: false, eng4wToken: 0,
  links: [], reminders: {}, // Escrever lembrete (162): vínculos de Meus alunos e último lembrete de cada aluno (admin_reminders_recent)
  token: 0, bound: false,
};

function adminOverviewSavedEngWindow(){
  try { return localStorage.getItem('aov-engajamento-janela') === '4w' ? '4w' : '7d'; } catch (e) { return '7d'; }
}
function adminOverviewSaveEngWindow(w){
  try { localStorage.setItem('aov-engajamento-janela', w); } catch (e) { /* sem armazenamento: só não lembra */ }
}

function adminOverviewWrap(){ return document.getElementById('admin-overview-content'); }

// Só as contas com vínculo ativo com a admin (Meus alunos) têm ficha para abrir.
function adminOverviewOpenable(p){ return ADMIN_OVERVIEW.scope === 'mine' && !!p && !!p.user_id; }

// Escrever lembrete (migration 162; shared/admin-reminder*.js): só Meus alunos, pelo vínculo ativo do idioma, em todos os idiomas (o Português
// entrou com a 175, 2026-12-10; sem cartões da professora o servidor desativa). Quem barra de verdade é o servidor (admin_reminder_claim).
function adminOverviewRemindFor(p, lang){
  const st = ADMIN_OVERVIEW;
  if (st.scope !== 'mine' || !p || !p.user_id) return null;
  const mine = (st.links || []).filter(l => l.student_id === p.user_id && (!lang || l.language_app_key === lang));
  // Sem idioma no filtro ("Todos os idiomas"): prefere o vínculo que não é de português (P-125). No português o texto A fica desativado sem
  // cartões da professora e o site não tem lição; quem estuda outro idioma também recebe o lembrete dele primeiro.
  let siteOf = {};
  try { siteOf = (typeof LanguageRegistry !== 'undefined' && LanguageRegistry.langIdMap(true)) || {}; } catch (e) { siteOf = {}; }
  const link = lang ? mine[0] : (mine.find(l => siteOf[l.language_app_key] !== 'pt') || mine[0]);
  return link ? { lang: link.language_app_key, recent: st.reminders[p.user_id] || null } : null;
}
async function adminOverviewFetchReminders(){
  try {
    const { data, error } = await supabaseClient.rpc('admin_reminders_recent');
    if (error || !Array.isArray(data)) return {};
    const map = {}; data.forEach(r => { if (r && r.student_id) map[r.student_id] = { at: r.at, status: r.status }; });
    return map;
  } catch (e) { return {}; }
}

function adminOverviewRenderBody(){
  const wrap = adminOverviewWrap(), body = wrap && wrap.querySelector('[data-aov="corpo"]');
  if (body) body.innerHTML = aovBodyHTML(ADMIN_OVERVIEW, adminOverviewOpenable, adminOverviewRemindFor);
}
function adminOverviewRenderFilters(){
  const wrap = adminOverviewWrap(), box = wrap && wrap.querySelector('[data-aov="filtros"]');
  if (box) box.outerHTML = aovFiltersHTML(ADMIN_OVERVIEW);
}

async function adminOverviewFetchStats(){
  const st = ADMIN_OVERVIEW;
  const { data, error } = await supabaseClient.rpc('admin_overview_stats', { p_days: st.days, p_scope: st.scope, p_language: st.language });
  if (error || !data || typeof data !== 'object') return null;
  return data;
}
async function adminOverviewFetchReviews(){
  const st = ADMIN_OVERVIEW;
  const { data, error } = await supabaseClient.rpc('admin_overview_reviews', { p_days: st.days, p_language: st.language });
  if (error || !data || typeof data !== 'object') return null;
  return data;
}

// XP fora do normal (migration 152): falha aqui nunca derruba a Visão Geral (sem lista = sem aviso).
async function adminOverviewFetchEngagement4w(){
  const st = ADMIN_OVERVIEW;
  try {
    const { data, error } = await supabaseClient.rpc('admin_overview_engagement_4w', { p_scope: st.scope, p_language: st.language });
    if (error || !data || typeof data !== 'object' || !data.engagement) return null;
    return data;
  } catch (e) { return null; }
}
// Busca as 4 semanas (se ainda não tem) e redesenha. Filtros mudaram no meio: a resposta velha é descartada pelo token.
async function adminOverviewLoadEngagement4w(){
  const st = ADMIN_OVERVIEW;
  if (st.engWindow !== '4w' || st.eng4w) return;
  const token = ++st.eng4wToken;
  st.eng4wError = false;
  adminOverviewRenderBody();
  const data = await adminOverviewFetchEngagement4w();
  if (token !== st.eng4wToken) return;
  st.eng4w = data; st.eng4wError = !data;
  // O redesenho troca os botões: quem estava no seletor continua nele (teclado e leitor de tela).
  const focused = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.aovJanela : null;
  adminOverviewRenderBody();
  const again = focused && adminOverviewWrap() && adminOverviewWrap().querySelector(`[data-aov-janela="${focused}"]`); if (again) again.focus();
}

async function adminOverviewFetchXpAlerts(){
  try {
    const { data, error } = await supabaseClient.rpc('admin_xp_alerts');
    if (error || !data || typeof data !== 'object') return null;
    return data;
  } catch (e) { return null; }
}

// Motivos de saída do e-mail de cartões (migration 149, função cards_digest_exit_summary: só admin/professora). Falha = sem bloco.
async function adminOverviewFetchExitSummary(){
  try {
    const { data, error } = await supabaseClient.rpc('cards_digest_exit_summary');
    if (error || !data || typeof data !== 'object') return null;
    return data;
  } catch (e) { return null; }
}

// Situação dos alunos pela mesma rotina da aba Alunos (cache da sessão compartilhado com ela).
async function adminOverviewLoadSituation(token){
  const st = ADMIN_OVERVIEW;
  let links = typeof fetchMyStudents === 'function' ? await fetchMyStudents() : [];
  if (token !== st.token) return;
  links = (links || []).filter(l => st.language === 'all' || l.language_app_key === st.language);
  st.links = links;
  st.situation = { loading: true, done: 0, total: links.length, rows: [] };
  adminOverviewRenderBody();
  const rows = links.length ? await studentLoadRows(links, (n) => {
    if (token !== st.token || !st.situation) return;
    st.situation.done = n;
    const el = adminOverviewWrap() && adminOverviewWrap().querySelector('[data-aov="situacao"] .p-carregando span:last-child');
    if (el) el.textContent = `${t('analytics.loading')} ${t('students.loading.count', { done: n, total: links.length })}`;
  }) : [];
  if (token !== st.token) return;
  st.situation = { loading: false, rows };
  adminOverviewRenderBody();
}

async function adminOverviewLoad(){
  const st = ADMIN_OVERVIEW;
  const token = ++st.token;
  st.stats = null; st.statsError = false; st.reviews = null; st.reviewsError = false; st.situation = null; st.xpAlerts = null; st.exitSummary = null;
  st.openBand = null; st.openSit = null; st.links = [];
  st.eng4w = null; st.eng4wError = false; st.eng4wToken++;
  adminOverviewRenderBody();
  const mine = st.scope === 'mine';
  const [stats, reviews, xpAlerts, exitSummary, reminders] = await Promise.all([adminOverviewFetchStats(), mine ? adminOverviewFetchReviews() : Promise.resolve(null), adminOverviewFetchXpAlerts(), adminOverviewFetchExitSummary(), mine ? adminOverviewFetchReminders() : Promise.resolve({})]);
  if (token !== st.token) return;
  st.reminders = reminders || {};
  st.stats = stats; st.statsError = !stats; st.xpAlerts = xpAlerts; st.exitSummary = exitSummary;
  if (mine){ st.reviews = reviews; st.reviewsError = !reviews; }
  if (mine && stats) st.situation = { loading: true, done: 0, total: 0 };
  adminOverviewRenderBody();
  if (mine && stats) adminOverviewLoadSituation(token);
  if (stats && st.engWindow === '4w') adminOverviewLoadEngagement4w();
}

// Atalho para a ficha do aluno (aba Alunos do painel da professora). A ficha abre pelo vínculo: espera a lista carregar (até ~3 s),
// como o atalho do Mural (shared/mural.js).
function adminOverviewOpenFicha(studentId, lang){
  if (typeof switchTab === 'function') switchTab('teacher-panel');
  if (typeof switchTeacherPanelSection === 'function') switchTeacherPanelSection('students');
  let tries = 0;
  const tryOpen = () => {
    const links = (typeof STUDENT_VIEW !== 'undefined' && STUDENT_VIEW.links) || [];
    const link = links.find(l => l.student_id === studentId && (!lang || l.language_app_key === lang)) || links.find(l => l.student_id === studentId);
    if (link && typeof openStudentFicha === 'function') return openStudentFicha(link.id);
    if (++tries < 30) setTimeout(tryOpen, 100);
  };
  setTimeout(tryOpen, 100);
}

function adminOverviewBind(wrap){
  if (ADMIN_OVERVIEW.bound) return;
  ADMIN_OVERVIEW.bound = true;
  wrap.addEventListener('click', (e) => {
    const st = ADMIN_OVERVIEW;
    const q = (sel) => e.target.closest(sel);
    let el;
    if ((el = q('[data-aov-periodo]'))){ const v = Number(el.dataset.aovPeriodo); if (v !== st.days){ st.days = v; adminOverviewRenderFilters(); adminOverviewLoad(); } return; }
    if ((el = q('[data-aov-quem]'))){ const v = el.dataset.aovQuem; if (v !== st.scope){ st.scope = v; adminOverviewRenderFilters(); adminOverviewLoad(); } return; }
    if ((el = q('[data-aov-idioma]'))){ const v = el.dataset.aovIdioma; if (v !== st.language){ st.language = v; adminOverviewRenderFilters(); adminOverviewLoad(); } return; }
    if ((el = q('[data-aov-tentar]'))){ adminOverviewLoad(); return; }
    if ((el = q('[data-aov-ir]'))){ adminOverviewGo(el.dataset.aovIr); return; }
    if ((el = q('[data-aov-lembrete]'))){ if (typeof adminReminderOpen === 'function') adminReminderOpen(el.dataset.aovLembrete, el.dataset.aovLembreteLang); return; }
    if ((el = q('[data-aov-ficha]'))){ adminOverviewOpenFicha(el.dataset.aovFicha, el.dataset.aovFichaLang || ''); return; }
    if ((el = q('[data-aov-janela]'))){
      const w = el.dataset.aovJanela === '4w' ? '4w' : '7d';
      if (w !== st.engWindow){ st.engWindow = w; st.openBand = null; adminOverviewSaveEngWindow(w); adminOverviewRenderBody(); adminOverviewLoadEngagement4w(); }
      const again = adminOverviewWrap().querySelector(`[data-aov-janela="${w}"]`); if (again) again.focus();
      return;
    }
    if ((el = q('[data-aov-eng4w-tentar]'))){ st.eng4w = null; adminOverviewLoadEngagement4w(); return; }
    if ((el = q('[data-aov-faixa]'))){
      const b = el.dataset.aovFaixa;
      st.openBand = st.openBand === b ? null : b;
      adminOverviewRenderBody();
      const again = adminOverviewWrap().querySelector(`[data-aov-faixa="${b}"]`); if (again) again.focus();
      return;
    }
    if ((el = q('[data-aov-sit]'))){
      const s = el.dataset.aovSit;
      st.openSit = st.openSit === s ? null : s;
      adminOverviewRenderBody();
      const again = adminOverviewWrap().querySelector(`[data-aov-sit="${s}"]`); if (again) again.focus();
    }
  });
}

// ---------- Precisa de você e saúde das rotinas (Fase 2, migration 160) ----------
// Busca à parte e independente dos filtros. Falha = a caixa some; nunca derruba a Visão Geral (mesmo padrão dos blocos de XP e
// de motivos de saída). A tela só esconde: quem barra é a RPC (not_authorized para quem não é admin).
async function adminOverviewFetchAttention(){
  try {
    const { data, error } = await supabaseClient.rpc('admin_attention_summary');
    if (error || !data || typeof data !== 'object') return null;
    return data;
  } catch (e) { return null; }
}
async function adminOverviewLoadAttention(){
  const st = ADMIN_OVERVIEW;
  const token = ++st.attentionToken;
  const data = await adminOverviewFetchAttention();
  if (token !== st.attentionToken) return;
  st.attention = data;
  const box = adminOverviewWrap() && adminOverviewWrap().querySelector('[data-aov="atencao-caixa"]');
  if (box) box.innerHTML = aovAttentionHTML(data);
}

// Atalhos da caixa: só gravam o estado da tela de destino e trocam de aba; quem desenha é o render da própria aba (sem corrida
// com renderTeacherPanelView, que espera as permissões e chama a seção guardada).
function adminOverviewGo(target){
  if (target === 'reports'){
    if (typeof ADMIN_REPORTS_STATE !== 'undefined') ADMIN_REPORTS_STATE.statusFilter = 'open_unanswered';
    if (typeof switchAdminPanelSection === 'function') switchAdminPanelSection('reports');
    return;
  }
  if (typeof TEACHER_PANEL_STATE === 'undefined' || typeof switchTab !== 'function') return;
  if (target === 'bank'){ TEACHER_PANEL_STATE.section = 'flashcards'; TEACHER_PANEL_STATE.cardsSub = 'bank'; }
  else if (target === 'check'){
    TEACHER_PANEL_STATE.section = 'classlogs';
    if (typeof ADMIN_CLASS_LOGS_STATE !== 'undefined') ADMIN_CLASS_LOGS_STATE.view = 'check';
  }
  else if (target === 'students') TEACHER_PANEL_STATE.section = 'students';
  else return;
  switchTab('teacher-panel');
}

function renderAdminOverviewView(){
  const wrap = adminOverviewWrap();
  if (!wrap) return;
  if (typeof isAdminUser !== 'function' || !isAdminUser()){
    wrap.innerHTML = `<p class="profile-empty-note">${t('admin.common.adminOnly')}</p>`;
    return;
  }
  adminOverviewBind(wrap);
  ADMIN_OVERVIEW.attention = null;
  wrap.innerHTML = aovPageHTML(ADMIN_OVERVIEW, adminOverviewOpenable, adminOverviewRemindFor);
  adminOverviewLoad();
  adminOverviewLoadAttention();
  if (window.Novidades && window.Novidades.mostrar) window.Novidades.mostrar('engajamento-4-semanas-2026-12');
}
