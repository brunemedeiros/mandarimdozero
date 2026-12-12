// ---------- Navegação por abas (.tab-btn / .view) ----------
// O "corpo" da troca de aba (ativar botão, trocar view, o bloco de Revisão
// -- que é idêntico nos dois idiomas: mesmos ids review-mode-select-wrap/
// review-session-wrap/review-content/speed-review-content, mesmo
// STATE.reviewSessionUnitFilter) é comum aos dois idiomas. O que muda é
// só (a) quais efeitos colaterais parar ao sair de uma aba -- francês tem
// Match/Ditados que o chinês não tem -- e (b) quais abas extras existem e
// o que renderizar nelas (汉字 no chinês; Conjugação/Ditados/Desafios no
// francês). Cada app.js chama createTabSwitcher() uma vez, passando só
// essas duas partes que variam.
function createTabSwitcher({ onBeforeSwitch, tabHandlers }){
  return function switchTab(tab){
    // Abas antigas/avisos do sino que hoje são seções de um painel (087): abre o painel já na seção certa.
    // 'teacher-mural' = Painel da professora > Mural; 'my-mural'/'my-class-logs'/'support-materials' = Aluno.
    const studentSection = { 'my-mural': 'mural', 'my-class-logs': 'classlogs', 'support-materials': 'materials' }[tab];
    // 'profile-badges' = Perfil > Progresso já nas Conquistas (fim da tela; "Ver todas" e aviso "Nova conquista!", 2026-10-31).
    const toBadges = tab === 'profile-badges';
    if (toBadges) tab = 'progress';
    if (tab === 'teacher-mural'){
      if (typeof TEACHER_PANEL_STATE !== 'undefined') TEACHER_PANEL_STATE.section = 'mural';
      tab = 'teacher-panel';
    } else if (studentSection){
      if (typeof STUDENT_PANEL_STATE !== 'undefined') STUDENT_PANEL_STATE.section = studentSection;
      tab = 'student-panel';
    }
    // A3 (revisão de 2026-10-24): trocar de aba (inclusive voltar para a própria Revisão, que reabre a escolha de
    // modos) encerra a Revisão rápida: cronômetro, próxima pergunta agendada e gravação de notas.
    if (typeof stopSpeedSession === 'function') stopSpeedSession();
    // M2 (revisão de 2026-10-26): a nova tentativa pendente da voz do navegador não fala na aba nova.
    if (typeof cancelStudyVoiceRetry === 'function') cancelStudyVoiceRetry();
    if (onBeforeSwitch) onBeforeSwitch(tab);
    // Trocar de aba encerra o escopo da sessão Aluno > Revisão (cartões da professora).
    if (typeof STATE !== 'undefined') STATE.reviewSessionClassReview = false;
    document.getElementById('class-review-cats')?.remove();
    // Saiu da revisão: conquistas guardadas durante a sessão aparecem agora.
    if (typeof releaseBadgeCelebrations === 'function') releaseBadgeCelebrations();
    // Janelas da Revisão (Painel/Adicionar) nunca ficam abertas por cima de outra aba.
    if (typeof closeDeckPanel === 'function') closeDeckPanel({ silent: true });
    if (typeof closeAddCardModal === 'function') closeAddCardModal();
    if (typeof closeReviewSettingsModal === 'function') closeReviewSettingsModal();
    trackEvent('tab_switch', tab);

    document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.getElementById(`view-${tab}`).classList.add('active');
    // .right-cards (Ranking/Status/Missões do dia) é um bloco fixo fora das
    // .view, nunca re-renderizado por aba -- por isso alguns dos cards só
    // fazem sentido em certas abas (ex: "Missões do dia" na aba
    // Configurações, que não tem nada a ver com desafios). Marca a aba
    // ativa no próprio #app pra CSS decidir o que esconder, sem duplicar
    // o bloco por aba.
    document.getElementById('app').dataset.activeTab = tab;

    if (tab === 'review'){
      // Navegador de Decks: detalhe/Painel ficam fechados ao (re)entrar na aba.
      const deckWrap = document.getElementById('review-deck-wrap');
      if (deckWrap) deckWrap.style.display = 'none';
      if (typeof DECK_BROWSER !== 'undefined'){ DECK_BROWSER.view = 'home'; DECK_BROWSER.nodeId = null; }
      if (STATE.reviewSessionUnitFilter){
        // Veio de "Estudar esta unidade" na trilha — pula a tela de escolha,
        // vai direto pra sessão de flashcard filtrada por unidade.
        document.getElementById('review-mode-select-wrap').style.display = 'none';
        document.getElementById('review-session-wrap').style.display = 'block';
        document.getElementById('review-content').style.display = 'block';
        document.getElementById('speed-review-content').style.display = 'none';
        startReviewSession();
      } else {
        document.getElementById('review-mode-select-wrap').style.display = 'block';
        document.getElementById('review-session-wrap').style.display = 'none';
        renderReviewModeSelect();
      }
    }

    if (tabHandlers && tabHandlers[tab]) tabHandlers[tab]();
    // 1ª abertura da página nesta visita: os blocos entram em cascata (shared/movimento.js; autora, 2026-12-12).
    if (typeof movCascataAba === 'function') movCascataAba(tab, document.getElementById(`view-${tab}`));
    if (toBadges && typeof focusProgressBadges === 'function') focusProgressBadges();

    // Marca esta troca de aba como uma tela de navegação real (ver
    // shared/router.js) -- ponto único: todo clique de aba (sidebar, barra
    // inferior, menu "Mais", notificação, teste de nível) já passa por
    // switchTab(), então não precisa repetir isto em cada chamador.
    if (typeof routerNavigate === 'function'){
      routerNavigate(tab === 'review' && STATE.reviewSessionUnitFilter
        ? { type: 'tab', tab: 'review', unitFilter: STATE.reviewSessionUnitFilter }
        : { type: 'tab', tab });
    }
  };
}

// ---------- Menu "Mais" da sidebar (desktop): Configurações e Sair da conta ----------
// Abre por hover (com folga de 200ms para o mouse atravessar) e por clique/teclado.
// Aberto por clique, fica aberto até clicar fora ou apertar Esc.
(function setupSidebarMais(){
  const box = document.getElementById('sidebar-mais'), btn = document.getElementById('sidebar-mais-btn');
  if (!box || !btn) return;
  let timer = null, pinned = false;
  const set = (v) => {
    box.classList.toggle('open', v);
    btn.setAttribute('aria-expanded', v ? 'true' : 'false');
    if (!v) pinned = false;
  };
  const later = (v) => { clearTimeout(timer); timer = setTimeout(() => set(v), v ? 60 : 200); };
  if (window.matchMedia && matchMedia('(hover: hover)').matches){
    box.addEventListener('mouseenter', () => later(true));
    box.addEventListener('mouseleave', () => { if (!pinned) later(false); });
  }
  btn.addEventListener('click', () => {
    clearTimeout(timer);
    if (box.classList.contains('open') && pinned) set(false);
    else { pinned = true; set(true); }
  });
  box.querySelectorAll('[role="menuitem"]').forEach(i => i.addEventListener('click', () => set(false)));
  document.addEventListener('click', (e) => { if (!box.contains(e.target)) set(false); });
  // Teclado (regra 3 de .claude/rules/menus-suspensos.md): seta para baixo no
  // botão abre e vai ao 1º item; setas andam entre os itens; Esc fecha.
  const items = () => [...box.querySelectorAll('[role="menuitem"]')].filter(i => i.getClientRects().length > 0);
  btn.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault(); e.stopPropagation(); clearTimeout(timer); pinned = true; set(true);
    const list = items(); if (list.length) list[e.key === 'ArrowDown' ? 0 : list.length - 1].focus();
  });
  document.addEventListener('keydown', (e) => {
    if (!box.classList.contains('open')) return;
    if (e.key === 'Escape'){ set(false); btn.focus(); return; }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key) || !box.contains(document.activeElement)) return;
    const list = items(); if (!list.length) return;
    e.preventDefault();
    const i = list.indexOf(document.activeElement);
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? list.length - 1
      : i < 0 ? 0 : (i + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length;
    list[next].focus();
  });
})();
