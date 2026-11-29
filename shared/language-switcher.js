// ---------- Seletor de idioma no topbar (compartilhado) ----------
// A bandeira do topbar deixa de ser um link fixo pro "site irmão" e vira um
// seletor de verdade: mostra o idioma atual, e ao clicar abre um menu com os
// outros idiomas disponíveis. Trocar de idioma NÃO faz logout -- a sessão do
// Supabase é a mesma origem/navegador, então a próxima página já abre
// logada, sem passar pela tela de login de novo.
//
// Depende de (todos carregados antes deste arquivo):
//   - languages/index.js        (AVAILABLE_LANGUAGES, LAST_LANGUAGE_KEY)
//   - shared/utils.js           (localStorageSafeSet, sessionStorageSafeSet)
//   - shared/supabase-client.js (supabaseClient)
//   - shared/auth.js            (CURRENT_USER, GUEST_MODE_FLAG)
//   - shared/language-pref.js   (setCurrentLearningLanguage)
//   - shared/toast.js           (showToast)
//   - languages/<lang>/app.js   (LANG_ID) -- por isso este script vem por
//     último no <body>, depois de app.js.

function paintLanguageSwitcher(){
  const btn = document.getElementById('lang-switcher-btn');
  const dropdown = document.getElementById('lang-switcher-dropdown');
  if (!btn || !dropdown) return;

  // SVG inline em vez do emoji de bandeira -- ver comentário sobre flagSvg
  // em languages/index.js (o emoji não renderiza como bandeira fora do
  // Chrome em vários SOs/navegadores, só como texto "FR"/"CN").
  const current = AVAILABLE_LANGUAGES.find(l => l.id === LANG_ID);
  btn.innerHTML = current ? current.flagSvg : '🌐';
  btn.setAttribute('aria-label', current ? t('langSwitcher.ariaCurrent', { name: languageDisplayName(current) }) : t('langSwitcher.ariaSwitch'));

  // Cursos por idioma do site ligados: o menu vira "Meus cursos" (estilo Duolingo) + "Adicionar curso".
  if (CourseStorage.isPerSiteLanguage() && typeof paintCourseMenu === 'function'){ paintCourseMenu(btn, dropdown); return; }

  const others = AVAILABLE_LANGUAGES.filter(l => l.enabled && l.id !== LANG_ID);
  dropdown.innerHTML = `
    <div class="lang-switcher-label">${t('langSwitcher.studying')}</div>
    <div class="lang-switcher-current">${current ? current.flagSvg : ''} ${current ? languageDisplayName(current) : ''}</div>
    ${others.length ? `
      <div class="lang-switcher-sep"></div>
      <div class="lang-switcher-label">${t('langSwitcher.learnOther')}</div>
      ${others.map(l => `<button type="button" class="lang-switcher-item" data-lang="${l.id}" aria-label="${t('langSwitcher.ariaSwitchTo', { name: languageDisplayName(l) })}">${l.flagSvg} ${languageDisplayName(l)}</button>`).join('')}
    ` : ''}
  `;

  dropdown.querySelectorAll('.lang-switcher-item').forEach(item => {
    item.addEventListener('click', () => switchLanguage(item.dataset.lang));
  });
}

function renderLanguageSwitcher(){
  const btn = document.getElementById('lang-switcher-btn');
  const dropdown = document.getElementById('lang-switcher-dropdown');
  if (!btn || !dropdown) return;
  paintLanguageSwitcher();

  function closeDropdown(){
    dropdown.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
  }

  // O menu "Meus cursos" é pintado ao carregar o script, antes do login resolver (só o curso atual aparece). Ao abrir,
  // pinta de novo: aí a conta já está carregada e os outros cursos aparecem.
  const refreshCourses = () => (CourseStorage.isPerSiteLanguage() && typeof paintCourseMenu === 'function') ? paintCourseMenu(btn, dropdown) : null;

  btn.setAttribute('aria-haspopup', 'true');
  btn.setAttribute('aria-expanded', 'false');
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const willOpen = !dropdown.classList.contains('open');
    if (willOpen) refreshCourses();
    dropdown.classList.toggle('open', willOpen);
    btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
  });
  // Cursos por idioma do site: passar o mouse na bandeira abre o menu (e sair fecha, com uma folga para alcançar o menu).
  if (CourseStorage.isPerSiteLanguage() && window.matchMedia && window.matchMedia('(hover: hover)').matches){
    const box = btn.closest('.lang-switcher') || btn;
    let timer = null;
    const open = () => { clearTimeout(timer); if (!dropdown.classList.contains('open')) refreshCourses(); dropdown.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); };
    const later = () => { clearTimeout(timer); timer = setTimeout(closeDropdown, 280); };
    box.addEventListener('mouseenter', open);
    box.addEventListener('mouseleave', later);
    dropdown.addEventListener('mouseenter', open);
    dropdown.addEventListener('mouseleave', later);
  }
  document.addEventListener('click', closeDropdown);
  // Teclado (regra 3 de .claude/rules/menus-suspensos.md): seta no botão abre e vai ao 1º item; setas andam; Esc fecha e devolve o foco.
  btn.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault(); e.stopPropagation();
    let pintando = null;
    if (!dropdown.classList.contains('open')){ pintando = refreshCourses(); dropdown.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); }
    const focar = () => {
      const itens = [...dropdown.querySelectorAll('.lang-switcher-item')].filter(i => i.getClientRects().length > 0);
      if (itens.length) itens[e.key === 'ArrowDown' ? 0 : itens.length - 1].focus();
    };
    focar();
    // "Meus cursos" se pinta de novo quando a conta termina de carregar: o item focado some; foca de novo se o foco caiu.
    if (pintando && typeof pintando.then === 'function') pintando.then(() => {
      if (dropdown.classList.contains('open') && !dropdown.contains(document.activeElement) && document.activeElement === document.body) focar();
    }).catch(() => {});
  });
  document.addEventListener('keydown', (e) => {
    if (!dropdown.classList.contains('open')) return;
    if (e.key === 'Escape'){ const tinhaFoco = dropdown.contains(document.activeElement); closeDropdown(); if (tinhaFoco) btn.focus(); return; }
    if (dropdown.contains(document.activeElement)) window.MenusSuspensos?.setas(e, dropdown.querySelectorAll('.lang-switcher-item'));
  });
}

async function switchLanguage(newLangId){
  const target = AVAILABLE_LANGUAGES.find(l => l.id === newLangId);
  if (!target || !target.enabled || newLangId === LANG_ID) return;

  localStorageSafeSet(LAST_LANGUAGE_KEY, newLangId);

  if (CURRENT_USER){
    try{
      await setCurrentLearningLanguage(CURRENT_USER.id, newLangId);
    }catch(e){
      showToast(t('langSwitcher.saveFailed', { name: target.name }));
    }
  } else if (CURRENT_USER === false){
    // Modo convidado: sem conta pra persistir no Supabase. Mantém o modo
    // convidado ativo pra próxima página não pedir login de novo (mesma
    // sessionStorage, mesma aba/origem sobrevive à navegação).
    sessionStorageSafeSet(GUEST_MODE_FLAG, '1');
  }

  window.location.href = `../${newLangId}/`;
}

renderLanguageSwitcher();
// Textos do seletor acompanham o idioma do site (catálogo pode chegar depois).
window.addEventListener('i18n:change', paintLanguageSwitcher);
