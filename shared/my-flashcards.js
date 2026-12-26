// ---------- Meus Cartões (autoria pela própria aluna) -- Fase 5 do sistema
// de alunas particulares (ver CLAUDE.md) ----------
// Irmã de shared/admin-flashcards.js (mesma estrutura de UI, mesmas classes
// CSS admin-badge-row/profile-section -- zero CSS novo), mas SEM gate de
// admin: qualquer conta logada tem acesso à própria aba "Meus Cartões" --
// diferente de admin-flashcards.js (só a professora cria pra uma aluna
// escolhida), aqui a aluna cria pra si mesma, sem selecionar aluna/idioma
// (o idioma é sempre o do site em que ela está -- APP_KEY, já definido em
// fr/app.js e zh/app.js antes desta função rodar).
//
// Depende de (mesma posição de shared/admin-flashcards.js -- antes de app.js):
//   - shared/own-flashcards.js (fetchMyOwnFlashcards, createOwnFlashcard, uploadOwnFlashcardMedia, setOwnFlashcardStatus, updateOwnFlashcardContent, deleteOwnFlashcardPermanently)
//   - shared/roles.js              (fetchMyOwnCardsQuota, myPlanKind)
//   - shared/permissions.js        (planCan, planLimit: tabela Admin > Planos)
//   - shared/toast.js              (showToast)
//   - shared/admin-flashcards.js   (openFlashcardResetConfirm, CARD_TYPE_UI_META -- carregado ANTES deste arquivo, mesma página, reaproveitado sem duplicar; ver Fase 6D.2 no CLAUDE.md)
//   - shared/flashcard-native-persistence.js (nativeNoteEditorStateFromLegacyRow,
//     validateNoteEditorStateForSave, nativeContentColumnsFromEditorState,
//     classifyFlashcardRowModel, legacyFlashcardConversionPreflight -- Fase 6D.6/6D.8;
//     nativeNoteEditorStateFromImportPayload -- CONSOLIDAÇÃO-6)
//   - shared/flashcard-mc-editor.js/flashcard-typeanswer-editor.js/flashcard-cloze-editor.js
//     (transitionToMultipleChoice/transitionToTypeAnswer/transitionToCloze/
//     stripClozeMarksFromEditorState/refreshNativeCardTypeBox -- carregados
//     ANTES deste arquivo; ver Fase 6D.4a/6D.4b/6D.5 no CLAUDE.md)
//   - fr/zh app.js                 (APP_KEY, CURRENT_USER via shared/auth.js)

// Fase 5.1 (ver CLAUDE.md, "limite de cartões próprios") -- não existe
// assinatura/pagamento real neste app ainda (nenhuma conta pode "virar
// premium" hoje), então o teto abaixo não é um paywall de verdade: é um
// limite de quantidade pro plano grátis (a maioria das contas hoje), com
// `hasActiveTeacherLink()` (shared/roles.js) como o único eixo real que já
// existe pra "isenção" -- aluna vinculada a uma professora tem cartões
// ilimitados. Quando a plataforma tiver assinatura de verdade, este é o
// ponto a substituir/estender, não reinventar do zero.
const FREE_OWN_FLASHCARD_LIMIT = 20;
// Etapa 5: o número que vale é a célula "Cartões próprios" da linha da conta na tabela Admin > Planos
// (fetchMyOwnCardsQuota, shared/roles.js); FREE_OWN_FLASHCARD_LIMIT acima é só a reserva para quando a tabela não
// carregou. myOwnCardsLimit() = o teto já carregado (Infinity = sem limite).
function myOwnCardsLimit(){
  const v = MY_FLASHCARDS_STATE && MY_FLASHCARDS_STATE._limit;
  return typeof v === 'number' ? v : FREE_OWN_FLASHCARD_LIMIT;
}
// Origens de áudio por campo: upload e link são de todos; gerar por texto e gravar no microfone dependem da célula
// "Áudio por texto e gravação" (tts_monthly_quota ligada e com cota > 0). `undefined` = todas as origens.
function myAllowedAudioOrigins(){
  const tts = typeof planLimit === 'function' ? planLimit('tts_monthly_quota') : 0;
  return (tts === null || (typeof tts === 'number' && tts > 0)) ? undefined : ['none', 'upload', 'url'];
}

// Fase 6D.2 (ver CLAUDE.md) -- nativeCardState: mesmo papel de
// ADMIN_FLASHCARDS_STATE.nativeCardState (shared/admin-flashcards.js),
// começando sempre em cardGenerationMode:'normal'. `CARD_TYPE_UI_META`
// NÃO é redeclarado aqui -- admin-flashcards.js carrega antes desta view
// na mesma página (fr/zh index.html) e já declara essa constante no
// escopo global do documento; um segundo `const CARD_TYPE_UI_META` neste
// arquivo lançaria SyntaxError de redeclaração assim que este <script>
// rodasse (scripts separados compartilham o mesmo escopo léxico de
// top-level pra let/const), quebrando a página inteira -- mesmo motivo
// pelo qual openFlashcardResetConfirm já era só reaproveitada, nunca
// duplicada (ver "Depende de" no topo do arquivo).
// Fase 6D.6 (ver CLAUDE.md) -- editingNativeState: mesmo papel de
// ADMIN_FLASHCARDS_STATE.editingNativeState (shared/admin-flashcards.js) --
// Note editor state nativo do cartão em edição, só quando a edição está
// no editor novo. `null` = edição legada de sempre.
//
// CONSOLIDAÇÃO-2 (ver CLAUDE.md) -- editingNativeConversionBaseline: mesmo
// papel de ADMIN_FLASHCARDS_STATE.editingNativeConversionBaseline -- clone
// do editorState no instante da conversão Legacy->Native, usado no save
// pra decidir se revision (e portanto FSRS) é preservado.
const MY_FLASHCARDS_STATE = { _decks: [], editingCardId: null, editingNativeState: null, editingNativeConversionBaseline: null, _cardsCache: [], nativeCardState: createNativeNoteEditorState({ cardGenerationMode: 'normal' }) };

// Grillado com a autora (ver CLAUDE.md, "rótulo do seletor de direção do
// cartão") -- rótulos com o nome do idioma de verdade em vez de "idioma
// estudado"/"tradução" genéricos. "Meus Cartões" é o caso simples do
// grilling: este bloco inteiro só aparece quando `!isMandarim`, e como
// cada site só ensina 1 idioma (APP_KEY fixo pra toda a sessão), o par
// alvo/nativo é sempre o mesmo -- sem lógica de seleção nenhuma, ao
// contrário de shared/admin-flashcards.js (multi-aluno, precisa recalcular
// por seleção). Cai pro texto genérico de sempre só se APP_KEY não tiver
// entrada no mapa (nunca deveria acontecer pro fr/zh reais, mas evita
// mostrar "undefined" se um idioma novo for adicionado sem atualizar
// FLASHCARD_DIRECTION_LANGUAGE_LABELS em cartao-tipos.js).
// Nomes de idioma vêm de FLASHCARD_DIRECTION_LANGUAGE_LABELS (cartao-tipos.js,
// em português) -- mapeados pra chaves pra aparecerem no idioma do site.
function myFlashcardLangName(ptName){
  if (ptName === 'francês') return t('myFlashcards.lang.fr');
  if (ptName === 'português') return t('myFlashcards.lang.pt');
  if (ptName === 'inglês') return t('myFlashcards.lang.en');
  if (ptName === 'mandarim') return t('myFlashcards.lang.zh');
  return ptName;
}

function myFlashcardDirectionLabels(){
  const pair = FLASHCARD_DIRECTION_LANGUAGE_LABELS[APP_KEY];
  if (!pair){
    return {
      targetFirst: t('myFlashcards.dir.generic.targetFirst'),
      nativeFirst: t('myFlashcards.dir.generic.nativeFirst'),
    };
  }
  return {
    targetFirst: t('myFlashcards.dir.targetFirst', { target: myFlashcardLangName(pair.target), native: myFlashcardLangName(pair.native) }),
    nativeFirst: t('myFlashcards.dir.nativeFirst', { target: myFlashcardLangName(pair.target), native: myFlashcardLangName(pair.native) }),
  };
}

// ---------- Fase F -- Decks pessoais em "Meus Cartões" ----------
//
// Camada de UI mínima sobre o Deck Engine (shared/deck-engine.js) e a
// camada de dado (shared/deck-data.js) -- nenhuma regra de árvore/permissão
// é replicada aqui: só os Decks que canPlaceOwnNoteInDeck aceita como
// destino (personal_root + personal do próprio usuário) aparecem.
// Course/Teacher/outros usuários nunca são listados.

function personalDeckDepth(decks, deck){
  return getDeckAncestors(decks, deck.id).length;
}

// Decks pessoais ordenados em árvore (pai antes dos filhos), com a
// profundidade pra indentação. personal_root primeiro por construção.
function orderedPersonalDecks(decks){
  const mine = (decks || []).filter(d => ['personal_root', 'personal'].includes(d.kind) && d.owner_id === CURRENT_USER.id);
  const out = [];
  const walk = (parentId) => {
    mine.filter(d => (d.parent_deck_id || null) === parentId)
      .sort((a, b) => a.id - b.id)
      .forEach(d => { out.push(d); walk(d.id); });
  };
  const roots = mine.filter(d => d.kind === 'personal_root');
  roots.forEach(r => { out.push(r); walk(r.id); });
  return out;
}

function personalDeckOptionsHTML(decks){
  return orderedPersonalDecks(decks).map(d => {
    const pad = '\u00A0\u00A0'.repeat(Math.max(0, personalDeckDepth(decks, d) - 1));
    return `<option value="${d.id}">${pad}${escapeHTML(d.kind === 'personal_root' ? t('deck.myDecks') : d.name)}</option>`;
  }).join('');
}

function personalDecksListHTML(decks){
  // K.5: mesmo universo e mesmas contagens do Teacher Deck / de "Estudar este
  // Deck": pool ELEGÍVEL (arquivado fora), subárvore, CardInstances.
  const cards = (typeof STATE !== 'undefined' && STATE.cards) || [];
  const pool = (typeof eligibleDeckReviewPool === 'function') ? eligibleDeckReviewPool() : cards;
  return orderedPersonalDecks(decks).map(d => {
    const pad = Math.max(0, personalDeckDepth(decks, d) - 1) * 16;
    const c = getDeckCounts(decks, d.id, pool);
    return `<div class="admin-badge-row" style="padding-left:${pad}px;" data-personal-deck-row="${d.id}">
      <span style="flex:1;">${escapeHTML(d.kind === 'personal_root' ? t('deck.myDecks') : d.name)} <span class="profile-edit-hint">(${tp('deck.countsFull', c.total === 1 ? 1 : 2, { total: c.total, new: c.new, learning: c.learning, review: c.review, due: c.due })})</span></span>
      <button type="button" class="btn btn-secondary" data-study-deck="${d.id}">${t('deck.studyThis')}</button>
      ${d.kind === 'personal' && typeof publishBoxHTML === 'function' ? `<button type="button" class="btn btn-secondary" data-publish-deck="${d.id}">${d.is_public ? t('deck.publicBadge') : t('deck.publish')}</button>` : ''}
    </div>
    ${d.kind === 'personal' ? `<div data-publish-box="${d.id}" style="display:none; padding-left:${pad}px;"></div>` : ''}`;
  }).join('');
}

// ---------- Fase G -- "Cartões da professora" (SOMENTE LEITURA) ----------
//
// Teacher Decks que a aluna RECEBEU (kind teacher_root/teacher com
// owner_id = ela; RLS decks_owner_select já a deixa LER, nunca escrever).
// Estruturalmente só-leitura: nenhum botão de criar/mover/apagar Deck nem de
// mudar o Deck de um cartão -- só "Estudar este Deck", que usa o MESMO
// caminho de sempre (startDeckReviewSession, Fase D; nenhuma fila/FSRS
// separados). Estudar um Teacher Deck estuda também os descendentes.
// Cópia para "Meus Decks" NÃO existe (fluxo futuro, fora da Fase G).
function teacherReceivedDecks(decks){
  return (decks || []).filter(d => ['teacher_root', 'teacher'].includes(d.kind) && d.owner_id === CURRENT_USER.id);
}

// Fase I (Tags): tags dos Teacher Cards são da NOTE/da professora -- a aluna
// só VÊ (chips sem botão de remover) e pode filtrar a Revisão por elas;
// nenhuma cópia editável do lado dela (RLS de teacher_flashcards já é
// somente-leitura pra aluna).
function teacherTagsReadOnlyHTML(cards){
  const tags = collectTagsFromCards((cards || []).filter(c => c.origin === 'teacher'));
  if (!tags.length) return '';
  return `<div data-teacher-tags style="margin:6px 0;"><span class="profile-edit-hint">${t('myFlashcards.tags.teacher')}</span> ${noteTagChipsHTML(tags)}</div>`;
}

// Fase I (Tags): o filtro de tag do Review vale também para "Estudar este
// Deck" (Deck AND Tag). Aviso visível + atalho para limpar, pra o filtro
// nunca parecer um "Deck vazio" inexplicável.
function tagFilterNoticeHTML(){
  // A sessão não aplica mais filtro de tag (só o Painel filtra), ver activeReviewTagFilter().
  const f = (typeof activeReviewTagFilter === 'function') ? activeReviewTagFilter() : [];
  if (!f.length) return '';
  return `<p class="profile-edit-hint" data-tag-filter-notice>${t('myFlashcards.tags.filterNotice', { chips: noteTagChipsHTML(f) })} <button type="button" class="admin-select-link" data-clear-review-tag-filter style="background:none;border:none;cursor:pointer;padding:0;">${t('myFlashcards.tags.clear')}</button></p>`;
}

function teacherDecksReadOnlyHTML(decks){
  const mine = teacherReceivedDecks(decks);
  if (!mine.length) return '';
  const cards = (typeof STATE !== 'undefined' && STATE.cards) || [];
  const rows = orderedTeacherDecks(decks, mine).map(({ deck, depth }) => {
    // Fase H (H10) -- contagens do MESMO Deck Engine (getDeckCounts: New/
    // Learning/Review sobre CardInstances elegíveis do Deck + descendentes),
    // nunca uma contagem paralela. `n` = CardInstances no escopo do Deck.
    // K.5: `n` = CardInstances ELEGÍVEIS no escopo (antes contava também os
    // arquivados); vem de getDeckCounts, junto das demais contagens.
    // Fase H (hardening) -- pool de elegibilidade SEM o filtro de origem: as
    // contagens da árvore têm que bater com o que 'Estudar este Deck' vai
    // de fato estudar (Deck é o escopo autoritativo da sessão).
    const pool = (typeof eligibleDeckReviewPool === 'function') ? eligibleDeckReviewPool() : cards;
    const c = getDeckCounts(decks, deck.id, pool);
    const n = c.total;
    const label = deck.kind === 'teacher_root' ? t('deck.teacherRoot') : deck.name;
    return `<div class="admin-badge-row" style="padding-left:${depth * 16}px;" data-teacher-deck-row="${deck.id}">
      <span style="flex:1;">${escapeHTML(label)} <span class="profile-edit-hint">(${tp('deck.countsFull', n === 1 ? 1 : 2, { total: n, new: c.new, learning: c.learning, review: c.review, due: c.due })})</span></span>
      <button type="button" class="btn btn-secondary" data-study-deck="${deck.id}" ${n ? '' : 'disabled'}>${t('deck.studyThis')}</button>
    </div>`;
  }).join('');
  return `<div class="profile-section" id="teacher-decks-section">
      <div class="section-label">${t('myFlashcards.teacherDecks.title')}</div>
      <p class="profile-edit-hint">${t('myFlashcards.teacherDecks.hint')}</p>
      ${teacherTagsReadOnlyHTML(cards)}
      <div id="teacher-decks-list">${rows}</div>
    </div>`;
}

function wireMyDecksSection(wrap){
  wrap.querySelectorAll('[data-clear-review-tag-filter]').forEach(btn => btn.addEventListener('click', () => {
    if (typeof updateStudySetting === 'function') updateStudySetting({ reviewTagFilter: [] });
    renderMyFlashcardsView();
  }));
  wrap.querySelectorAll('[data-study-deck]').forEach(btn => {
    btn.addEventListener('click', () => {
      // Único caminho de estudo por Deck: startDeckReviewSession (fr/zh
      // app.js, Fase D) -- mesma fila/FSRS do Review, nenhuma fila nova.
      if (typeof startDeckReviewSession === 'function') startDeckReviewSession(Number(btn.dataset.studyDeck));
    });
  });
  wrap.querySelectorAll('[data-publish-deck]').forEach(btn => btn.addEventListener('click', () => {
    const id = Number(btn.dataset.publishDeck);
    const deck = (MY_FLASHCARDS_STATE._decks || []).find(x => x.id === id);
    const box = wrap.querySelector(`[data-publish-box="${id}"]`);
    if (!deck || !box) return;
    const opening = box.style.display === 'none';
    box.style.display = opening ? 'block' : 'none';
    if (opening) openPublishBox(deck, box, (d) => { btn.textContent = d.is_public ? t('deck.publicBadge') : t('deck.publish'); });
  }));
  document.getElementById('my-deck-new-btn')?.addEventListener('click', async () => {
    const errEl = document.getElementById('my-deck-error');
    errEl.textContent = '';
    const res = await createPersonalDeck({
      name: document.getElementById('my-deck-new-name').value,
      parentDeckId: Number(document.getElementById('my-deck-new-parent').value),
      languageAppKey: APP_KEY,
      decks: MY_FLASHCARDS_STATE._decks,
      source: 'manual',
    });
    if (!res.ok){ errEl.textContent = res.error; return; }
    renderMyFlashcardsView();
  });
}

// Contexto da criação de cartão (Meus Cartões e janela "Adicionar"):
// cartões próprios, vínculo, plano e Decks. Mesmas regras de sempre.
async function loadMyFlashcardsContext(){
  // Fase F -- Decks pessoais carregados sob demanda (bootstrap idempotente
  // + leitura); STATE.decks é atualizado pra "Estudar este Deck"
  // (startDeckReviewSession) nunca enxergar uma lista velha.
  // Etapa 5: tipos de cartão, áudio e limite vêm da tabela Admin > Planos (planCan/planLimit,
  // shared/permissions.js); o limite de cartões próprios conta a CONTA inteira (todos os cursos).
  const [cards, quota, decks] = await Promise.all([
    fetchMyOwnFlashcards(APP_KEY),
    fetchMyOwnCardsQuota(),
    ensureDecksForCurrentUser(APP_KEY).then(() => fetchDecksForLanguage(APP_KEY)),
  ]);
  // `premium` aqui = pode usar todos os tipos de cartão (célula "Todos os tipos de cartão").
  const premium = planCan('rich_card_formats');
  const audioOrigins = myAllowedAudioOrigins();
  const kind = myPlanKind();
  const hasLink = kind === 'student';
  MY_FLASHCARDS_STATE._cardsCache = cards;
  MY_FLASHCARDS_STATE._decks = decks;
  MY_FLASHCARDS_STATE._audioOrigins = audioOrigins;
  const unlimited = quota.unlimited;
  MY_FLASHCARDS_STATE._hasLink = unlimited;
  MY_FLASHCARDS_STATE._quotaRows = quota.rows;
  MY_FLASHCARDS_STATE._limit = quota.limit;
  if (typeof STATE !== 'undefined') STATE.decks = decks;
  const activeCards = cards.filter(c => c.status === 'active');
  const archivedCards = cards.filter(c => c.status === 'archived');
  // Fase F -- o teto conta CardInstances (regra única em shared/deck-engine.js),
  // nunca linhas. Etapa 5: de todos os cursos da conta.
  const usedInstances = ownCardInstanceUsage(quota.rows);
  const atLimit = !unlimited && usedInstances >= quota.limit;

  // Selo do plano: texto só (o que a conta pode fazer vem da tabela).
  const tierBadgeHTML = unlimited
    ? `<span class="pill">${t(kind === 'student' ? 'myFlashcards.badge.linked' : 'myFlashcards.badge.premiumUnlimited')}</span>`
    : `<span class="pill">${t(kind === 'free' ? 'myFlashcards.badge.free' : 'myFlashcards.badge.limited', { used: usedInstances, limit: quota.limit })}</span>`;

  return { cards, hasLink, premium, audioOrigins, decks, activeCards, archivedCards, usedInstances, unlimited, atLimit, tierBadgeHTML };
}

// Formulário "Novo cartão" (mesmo HTML em Meus Cartões e na janela "Adicionar").
function myCreateFlashcardFormHTML({ premium, decks, atLimit, tierBadgeHTML }){
  return `
  <div class="section-label" style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
    <span>${t('myFlashcards.new.title')}</span>
    ${tierBadgeHTML}
  </div>
  <form id="my-create-flashcard-form" class="profile-edit-form">
    <!-- CONSOLIDAÇÃO-1 (ver CLAUDE.md) -- criação passou a ser SEMPRE
         nativa, nos dois tiers: não existe mais formulário legado de
         criação (Modo de prática/Idioma de cada lado/Frente-Verso
         soltos/campo de imagem-áudio de cartão inteiro). Free/Premium
         agora só decide QUAIS Card Types (cardTypeUIMetaForEntitlement)
         e QUAIS origens de áudio por Field (allowedAudioOrigins,
         threaded em wireMyFlashcardsForm) aparecem nos seletores --
         nunca se o editor nativo em si está disponível. Editar um
         cartão LEGADO já existente continua no formulário legado de
         sempre (myFlashcardEditFormHTML, intocado) -- isto é só
         CRIAÇÃO de um cartão novo. -->
    <div class="add-card-meta">
      <div>
        <label class="profile-edit-label" for="my-flashcard-deck" style="margin-top:0;">${t('myFlashcards.deckDest')}</label>
        <select id="my-flashcard-deck" class="profile-edit-input">${personalDeckOptionsHTML(decks)}</select>
      </div>
      <div>
        <label class="profile-edit-label" for="my-flashcard-card-type-preview" style="margin-top:0;">${t('myFlashcards.cardType')}</label>
        <select id="my-flashcard-card-type-preview" class="profile-edit-input">
          ${cardTypeUIMetaForEntitlement(premium).map(ct => `<option value="${ct.id}" ${ct.id === 'normal' ? 'selected' : ''}>${ct.label}</option>`).join('')}
        </select>
      </div>
    </div>
    ${premium ? '' : `<p class="profile-edit-hint">${t('myFlashcards.free.hint')}${typeof premiumContactMailto === 'function' ? ` <a class="admin-select-link" data-premium-contact href="${escapeHTML(premiumContactMailto())}">📧 ${t('premiumContact.button')}</a>` : ''}</p>`}
    <div class="section-label add-card-fields-title">${t('myFlashcards.fields.title')}</div>
    <p class="profile-edit-hint add-card-fields-hint">${t('myFlashcards.fields.hint')}</p>
    <div id="my-flashcard-native-fields"></div>
    <div id="my-flashcard-tags"></div>
    <button type="button" class="admin-select-link" id="my-flashcard-preview-btn" data-touch44 style="background:none; border:none; cursor:pointer; margin:6px 0 0;">${t('myFlashcards.preview')}</button>
    <label class="profile-edit-label" for="my-flashcard-note" style="margin-top:14px;">${t('myFlashcards.note.label')}</label>
    <textarea id="my-flashcard-note" class="profile-edit-input profile-edit-textarea" rows="2" placeholder="${t('myFlashcards.note.placeholder')}"></textarea>
    <div class="add-card-submit-bar">
      <p class="profile-edit-error" id="my-create-flashcard-error"></p>
      <button type="submit" class="btn btn-primary btn-block" id="my-create-flashcard-btn" ${atLimit ? 'disabled' : ''}>${atLimit ? t('myFlashcards.limitReached') : t('myFlashcards.create')}</button>
    </div>
  </form>`;
}

// Depois de editar/apagar/importar: quem abriu o editor decide o que
// redesenhar (o Painel da Revisão registra MY_FLASHCARDS_STATE.onChange).
function myFlashcardsAfterChange(opts){
  if (typeof MY_FLASHCARDS_STATE.onChange === 'function') return MY_FLASHCARDS_STATE.onChange(opts || {});
  if (typeof deckBrowserRefresh === 'function') return deckBrowserRefresh();
  return renderMyFlashcardsView(opts);
}

async function renderMyFlashcardsView(opts){
  const wrap = document.getElementById('my-flashcards-content');
  if (!wrap) return;
  if (!CURRENT_USER){
    wrap.innerHTML = `<p class="profile-empty-note">${t('myFlashcards.guest')}</p>`;
    return;
  }
  // Fase 6D.2/6D.5 (ver CLAUDE.md) -- nativeCardState reinicia a cada
  // render COMPLETO (carregamento inicial + depois de um submit bem
  // sucedido), mesmo ciclo de vida do resto do formulário. Mesmo padrão
  // de ADMIN_FLASHCARDS_STATE em shared/admin-flashcards.js. `APP_KEY` já
  // é acessível aqui dentro (função chamada só pós-boot) -- diferente do
  // admin (que mistura idiomas entre alunos selecionados), aqui a conta
  // só tem UM idioma relevante, o do site, então `languageAppKey` é
  // sempre `APP_KEY` diretamente, sem precisar de um sinal `anyMandarim`.
  MY_FLASHCARDS_STATE.nativeCardState = createNativeNoteEditorState({ cardGenerationMode: 'normal', languageAppKey: APP_KEY });
  // CONSOLIDAÇÃO-2 (ver CLAUDE.md) -- bug real encontrado e corrigido
  // aqui: `editingNativeState`/`editingNativeConversionBaseline` eram
  // SEMPRE zerados aqui, incondicionalmente, ANTES do primeiro `await`
  // desta função -- o corpo síncrono de uma função `async` roda no MESMO
  // tick de quem a chama. O clique em "Usar o novo editor"
  // (wireMyFlashcardEditForm) setava os dois e IMEDIATAMENTE chamava
  // renderMyFlashcardsView(), cujo início síncrono zerava os dois de
  // volta antes de qualquer render acontecer -- a conversão nunca
  // aparecia na tela (a aluna via o mesmo formulário legado de novo, sem
  // nenhum erro visível). `opts.preserveEditingNativeState` é o único
  // call site (o clique de "Usar o novo editor") que precisa pular este
  // reset -- todos os outros (novo clique de editar, cancelar, salvar)
  // já querem `null` mesmo, então continuam sem passar `opts`.
  if (!(opts && opts.preserveEditingNativeState)){
    MY_FLASHCARDS_STATE.editingNativeState = null;
    MY_FLASHCARDS_STATE.editingNativeConversionBaseline = null;
  }
  // Depois de criar um cartão (opts.movAntes, de movListaAntes): a lista antiga fica à vista enquanto carrega, e o cartão novo
  // desce no topo com o fundo colorido por um instante (autora, 2026-12-24, prévia "Meus cartões").
  const movAntes = opts && opts.movAntes;
  if (!movAntes) wrap.innerHTML = loadingHTML(t('loading.myCards'));

  const isMandarim = LanguageRegistry.isCjk(APP_KEY);
  const { cards, hasLink, premium, decks, activeCards, archivedCards, atLimit, tierBadgeHTML } = await loadMyFlashcardsContext();
  wrap.innerHTML = `
    <div class="profile-section">
      ${myCreateFlashcardFormHTML({ premium, decks, atLimit, tierBadgeHTML })}
    </div>

    <div class="profile-section" id="my-decks-section">
      <div class="section-label">${t('myFlashcards.decks.title')}</div>
      ${tagFilterNoticeHTML()}
      <div id="my-decks-list">${personalDecksListHTML(decks)}</div>
      <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:8px;">
        <input type="text" id="my-deck-new-name" class="profile-edit-input" placeholder="${t('myFlashcards.decks.newNamePlaceholder')}" maxlength="60" style="flex:1; min-width:140px;">
        <select id="my-deck-new-parent" class="profile-edit-input" style="flex:1; min-width:140px;">${personalDeckOptionsHTML(decks)}</select>
        <button type="button" class="btn btn-secondary" id="my-deck-new-btn">${t('myFlashcards.decks.create')}</button>
      </div>
      <p class="profile-edit-error" id="my-deck-error"></p>
    </div>

    ${teacherDecksReadOnlyHTML(decks)}

    <!-- Fase J: gerenciamento global das PRÓPRIAS tags (own_flashcards). Tags de
         Teacher Cards nunca entram aqui (outra propriedade; somente leitura). -->
    <div class="profile-section" id="my-tags-section">
      <div class="section-label">🏷️ ${t('review.panel.manageTags')}</div>
      <div id="my-tag-manager"></div>
    </div>

    <div class="profile-section">
      <div class="section-label" style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
        <span data-my-active-count>${t('myFlashcards.active.title', { n: activeCards.length })}</span>
        ${cards.length ? `<button type="button" class="admin-select-link" id="my-flashcards-export-btn" style="background:none; border:none; cursor:pointer;">${t('myFlashcards.export.btn')}</button>` : ''}
      </div>
      <div id="my-flashcards-active-box">
        ${activeCards.length ? activeCards.map(c => myFlashcardRowHTML(c, premium)).join('') : `<p class="profile-empty-note">${t('myFlashcards.active.empty')}</p>`}
      </div>
    </div>

    ${archivedCards.length ? `
    <div class="profile-section">
      <div class="section-label">${t('myFlashcards.archived.title', { n: archivedCards.length })}</div>
      <div id="my-flashcards-archived-box">
        ${archivedCards.map(c => myFlashcardRowHTML(c, premium)).join('')}
      </div>
    </div>` : ''}

    <div class="profile-section">
      <div class="section-label">${t('myFlashcards.import.title')}</div>
      <p class="profile-edit-hint">${t('myFlashcards.import.hint', { lang: isMandarim ? t('myFlashcards.lang.zh') : t('myFlashcards.lang.fr') })}</p>
      <input type="file" id="my-flashcards-import-file" accept="application/json" style="margin-top:6px;">
      <p class="profile-edit-error" id="my-flashcards-import-error"></p>
    </div>

    <div class="profile-section">
      <div class="section-label">${t('myFlashcards.anki.title')}</div>
      <p class="profile-edit-hint">${t('myFlashcards.anki.hint')}</p>
      <input type="file" id="anki-import-file" accept=".apkg" style="margin-top:6px;">
    </div>
  `;

  wireMyFlashcardsForm(wrap, atLimit, premium);
  wireMyFlashcardsCardButtons(wrap, premium);
  wireMyDecksSection(wrap);
  if (movAntes && typeof movListaDepois === 'function'){
    const novos = movListaDepois(document.getElementById('my-flashcards-active-box'), '[data-own-id]', 'data-own-id', movAntes, 'mov-item-novo-luz');
    if (novos.length && typeof movPularNumero === 'function') movPularNumero(wrap.querySelector('[data-my-active-count]'));
  }
  // Fase J: rename/delete re-renderiza a view (chips das linhas e contagens frescas).
  renderTagManagerInto(document.getElementById('my-tag-manager'), { scope: 'own', onChanged: () => renderMyFlashcardsView() });
  document.getElementById('anki-import-file')?.addEventListener('change', (e) => {
    if (typeof handleAnkiImportFileSelected === 'function') handleAnkiImportFileSelected(e.target.files[0]);
    e.target.value = '';
  });
  document.getElementById('my-flashcards-export-btn')?.addEventListener('click', () => openMyFlashcardsExportModal(activeCards.concat(archivedCards).filter(c => c.status === 'active')));
  document.getElementById('my-flashcards-import-file')?.addEventListener('change', (e) => handleMyFlashcardsImportFile(e.target.files[0]));

  if (MY_FLASHCARDS_STATE.editingCardId != null){
    const editingCard = MY_FLASHCARDS_STATE._cardsCache.find(c => c.id === MY_FLASHCARDS_STATE.editingCardId);
    if (editingCard){
      if (MY_FLASHCARDS_STATE.editingNativeState){
        wireMyFlashcardNativeEditForm(editingCard, MY_FLASHCARDS_STATE.editingNativeState, wrap, premium);
      } else {
        wireMyFlashcardEditForm(editingCard, wrap, premium);
      }
    }
  }

  maybeAutoImportFromUrl();
}

// CONSOLIDAÇÃO-3 (ver CLAUDE.md) -- mesma decisão de shared/admin-flashcards.js
// (flashcardCardRowHTML): "Arquivar" some da UX normal, sem substituto --
// um cartão ATIVO não tem mais nenhum botão de status. "Reativar" (↺)
// continua existindo só em cartões JÁ arquivados de antes desta fase,
// como via de recuperação -- nunca um jeito novo de "esconder"/"suspender"
// (é a ação INVERSA). Uma vez reativado, o cartão não tem mais botão de
// status nenhum. `setOwnFlashcardStatus` (shared/own-flashcards.js) não
// mudou -- só quem chama com `'archived'` deixou de existir na UI.
function myFlashcardRowHTML(c, premium){
  if (MY_FLASHCARDS_STATE.editingCardId === c.id){
    // Fase 6D.6 (ver CLAUDE.md) -- mesmo critério de
    // shared/admin-flashcards.js: cartão já nativo sempre edita no editor
    // novo (choices/cloze_sentence legados ficam null numa Note nativa,
    // o form legado não teria o que mostrar); seedado LAZY, só na
    // primeira vez que este cartão entra em edição nesta sessão.
    if (!MY_FLASHCARDS_STATE.editingNativeState && classifyFlashcardRowModel(c) === 'native'){
      MY_FLASHCARDS_STATE.editingNativeState = createNativeNoteEditorStateFromRow(c);
    }
    // Decisão da autora (2026-10-05): "ninguém usa o formato antigo de
    // cartão". Cartão LEGADO abre direto no editor novo, para qualquer
    // plano -- é só um rascunho em memória (mesmo caminho do antigo botão
    // "Usar o novo editor"); nada é gravado até "Salvar edição", e
    // Cancelar descarta. O formulário antigo só sobra como recurso quando
    // o conteúdo não pode ser convertido com segurança (preflight).
    if (!MY_FLASHCARDS_STATE.editingNativeState && classifyFlashcardRowModel(c) === 'legacy'){
      const preflight = legacyFlashcardConversionPreflight(c);
      if (preflight.ok){
        MY_FLASHCARDS_STATE.editingNativeState = nativeNoteEditorStateFromLegacyRow(c);
        MY_FLASHCARDS_STATE.editingNativeConversionBaseline = cloneNoteEditorState(MY_FLASHCARDS_STATE.editingNativeState);
      } else {
        MY_FLASHCARDS_STATE._legacyConversionError = preflight.error;
      }
    }
    if (MY_FLASHCARDS_STATE.editingNativeState) return myFlashcardNativeEditFormHTML(c, MY_FLASHCARDS_STATE.editingNativeState, premium);
    return myFlashcardEditFormHTML(c, premium);
  }
  return `
    <div class="admin-badge-row" data-own-id="${escapeHTML(String(c.id))}">
      <div class="admin-badge-info">
        <div class="admin-badge-name">${escapeHTML(c.front)}${c.front_pinyin ? ` (${escapeHTML(c.front_pinyin)})` : ''} → ${escapeHTML(flashcardRowDisplayTexts(c).back)}</div>
        <div class="admin-badge-desc">${c.note ? escapeHTML(c.note) + ' · ' : ''}${t('myFlashcards.row.createdOn', { date: fmtDate(c.created_at) })}</div>
        ${(c.tags && c.tags.length) ? `<div data-row-tags style="display:flex; flex-wrap:wrap; gap:4px; margin-top:4px;">${noteTagChipsHTML(c.tags)}</div>` : ''}
      </div>
      <div style="display:flex; gap:6px;">
        <button class="admin-badge-delete-btn" data-preview-own-flashcard="${c.id}" title="${t('myFlashcards.row.previewTitle')}">🔎</button>
        <button class="admin-badge-delete-btn" data-edit-own-flashcard="${c.id}" title="${t('myFlashcards.row.editTitle')}">✏️</button>
        ${c.status === 'archived' ? `<button class="admin-badge-delete-btn" data-toggle-own-flashcard="${c.id}" data-next-status="active" title="${t('myFlashcards.row.reactivateTitle')}">↺</button>` : ''}
        <button class="admin-badge-delete-btn" data-toggle-own-flashcard-visibility="${c.id}" data-next-hidden="${c.hidden_from_profile ? 'false' : 'true'}" title="${c.hidden_from_profile ? t('myFlashcards.row.hiddenTitle') : t('myFlashcards.row.visibleTitle')}">${c.hidden_from_profile ? '🙈' : '👁️'}</button>
        <button class="admin-badge-delete-btn" data-delete-own-flashcard="${c.id}" title="${t('myFlashcards.row.deleteTitle')}">🗑</button>
      </div>
    </div>
  `;
}

// Prop 4 (ver CLAUDE.md, "7 propostas") -- edição real (todos os campos,
// inclusive direção) de um cartão próprio. Mesmo shape visual do edit form
// de shared/admin-flashcards.js, mas mais simples -- cartão próprio (Fase 5)
// nunca teve modo/mídia/cloze (esses formatos ficaram restritos a
// teacher_flashcards desde a Fase 8a, ver CLAUDE.md), então não há radios
// de modo aqui, só direção (quando aplicável) + front/pinyin/back/note.
function myFlashcardEditFormHTML(c, premium){
  const isMandarim = LanguageRegistry.isCjk(APP_KEY);
  const direction = c.front_is_target_language === false ? 'target-back' : 'target-front';
  return `
    <div class="admin-badge-row" style="flex-direction:column; align-items:stretch; gap:10px;">
      ${MY_FLASHCARDS_STATE._legacyConversionError ? `<p class="profile-edit-error" style="margin:0;">${t('myFlashcards.edit.legacyConversionError', { reason: escapeHTML(MY_FLASHCARDS_STATE._legacyConversionError) })}</p>` : ''}
      ${!isMandarim ? `
      <div>
        <div class="section-label" style="margin:0 0 4px;">${t('myFlashcards.edit.sideLanguage')}</div>
        <label class="profile-edit-label" style="display:flex; align-items:center; gap:8px; cursor:pointer; font-weight:400;">
          <input type="radio" name="edit-my-flashcard-direction" value="target-front" ${direction === 'target-front' ? 'checked' : ''}> ${myFlashcardDirectionLabels().targetFirst}
        </label>
        <label class="profile-edit-label" style="display:flex; align-items:center; gap:8px; cursor:pointer; font-weight:400;">
          <input type="radio" name="edit-my-flashcard-direction" value="target-back" ${direction === 'target-back' ? 'checked' : ''}> ${myFlashcardDirectionLabels().nativeFirst}
        </label>
      </div>` : ''}
      <div>
        <label class="profile-edit-label">${t('myFlashcards.edit.front')}</label>
        <textarea id="edit-my-flashcard-front" class="profile-edit-input profile-edit-textarea" rows="2">${escapeHTML(c.front || '')}</textarea>
        ${isMandarim ? `
        <label class="profile-edit-label">${t('myFlashcards.edit.pinyin')}</label>
        <input type="text" id="edit-my-flashcard-pinyin" class="profile-edit-input" value="${escapeHTML(c.front_pinyin || '')}">` : ''}
        <label class="profile-edit-label">${t('myFlashcards.edit.back')}</label>
        <textarea id="edit-my-flashcard-back" class="profile-edit-input profile-edit-textarea" rows="2">${escapeHTML(c.back_trans || '')}</textarea>
        <label class="profile-edit-label">${t('myFlashcards.note.label')}</label>
        <textarea id="edit-my-flashcard-note" class="profile-edit-input profile-edit-textarea" rows="2">${escapeHTML(c.note || '')}</textarea>
      </div>
      <p class="profile-edit-error" id="edit-my-flashcard-error"></p>
      <div style="display:flex; gap:10px;">
        <button type="button" class="btn btn-secondary" id="edit-my-flashcard-cancel" style="flex:1;">${t('myFlashcards.edit.cancel')}</button>
        <button type="button" class="btn btn-primary" id="edit-my-flashcard-save" style="flex:1;">${t('myFlashcards.edit.save')}</button>
      </div>
    </div>
  `;
}

function wireMyFlashcardEditForm(c, wrap, premium){
  // Fase 6D.6 (ver CLAUDE.md) -- mesma ação explícita de
  // shared/admin-flashcards.js: só existe quando `premium` (mesmo gate
  // do resto do editor nativo nesta tela). Monta o editorState a partir
  // do conteúdo JÁ EXISTENTE (nativeNoteEditorStateFromLegacyRow) --
  // nada é salvo até o clique em "Salvar" do formulário nativo.
  //
  // Fase 6D.8 (ver CLAUDE.md, Seção 6/18) -- mesmo preflight de
  // shared/admin-flashcards.js: bloqueia (sem trocar de tela) os 2 casos
  // em que o mapeamento é indeterminável (Cloze sem "___" exato, MC sem
  // resposta certa).
  document.getElementById('edit-my-flashcard-use-native')?.addEventListener('click', () => {
    const errorEl = document.getElementById('edit-my-flashcard-use-native-error');
    const preflight = legacyFlashcardConversionPreflight(c);
    if (!preflight.ok){ if (errorEl) errorEl.textContent = preflight.error; return; }
    if (errorEl) errorEl.textContent = '';
    MY_FLASHCARDS_STATE.editingNativeState = nativeNoteEditorStateFromLegacyRow(c);
    // CONSOLIDAÇÃO-2 (ver CLAUDE.md) -- baseline capturado ANTES de
    // qualquer mutação do usuário (clone, mesmo mecanismo de
    // shared/admin-flashcards.js) -- é contra ISTO que o save compara pra
    // decidir se revision precisa incrementar.
    MY_FLASHCARDS_STATE.editingNativeConversionBaseline = cloneNoteEditorState(MY_FLASHCARDS_STATE.editingNativeState);
    // CONSOLIDAÇÃO-2 (ver CLAUDE.md) -- `preserveEditingNativeState:true`
    // é obrigatório aqui: sem ele, o topo de renderMyFlashcardsView()
    // zeraria de volta o editingNativeState que acabamos de setar, no
    // MESMO tick síncrono (ver comentário completo lá) -- a conversão
    // nunca chegaria a aparecer na tela.
    myFlashcardsAfterChange({ preserveEditingNativeState: true });
  });

  document.getElementById('edit-my-flashcard-cancel')?.addEventListener('click', () => {
    MY_FLASHCARDS_STATE.editingCardId = null;
    MY_FLASHCARDS_STATE.editingNativeState = null;
    MY_FLASHCARDS_STATE.editingNativeConversionBaseline = null;
    if (typeof releaseAllFieldAudioRecorders === 'function') releaseAllFieldAudioRecorders();
    myFlashcardsAfterChange();
  });
  document.getElementById('edit-my-flashcard-save')?.addEventListener('click', () => {
    const errorEl = document.getElementById('edit-my-flashcard-error');
    const front = document.getElementById('edit-my-flashcard-front').value;
    const back = document.getElementById('edit-my-flashcard-back').value;
    if (!front.trim()){ errorEl.textContent = t('ownFlashcards.err.frontRequired'); return; }
    if (!back.trim()){ errorEl.textContent = t('ownFlashcards.err.backRequired'); return; }
    const directionRadio = document.querySelector('input[name="edit-my-flashcard-direction"]:checked');
    const frontIsTargetLanguage = directionRadio ? directionRadio.value !== 'target-back' : true;
    // Computado UMA vez só e reaproveitado nas duas chamadas abaixo -- nunca
    // reler `c.revision` depois do `await`: supabase-js real não muta o
    // objeto local, mas nada garante isso pra sempre, e duas leituras
    // separadas da mesma derivação é frágil por definição.
    const nextRevision = (c.revision || 0) + 1;
    const note = document.getElementById('edit-my-flashcard-note').value;
    const frontPinyinValue = document.getElementById('edit-my-flashcard-pinyin')?.value;
    openFlashcardResetConfirm(async () => {
      const result = await updateOwnFlashcardContent(c.id, {
        front,
        backTrans: back,
        note,
        frontPinyin: frontPinyinValue,
        frontIsTargetLanguage,
        revision: nextRevision,
      });
      if (!result.ok){ errorEl.textContent = result.error; return; }
      // Reflete o reset NA MESMA sessão -- ver comentário de
      // replaceSelfFlashcardInState() (fr/zh app.js).
      if (typeof replaceSelfFlashcardInState === 'function'){
        replaceSelfFlashcardInState(c.id, { ...c, front, back_trans: back, note, front_pinyin: frontPinyinValue, front_is_target_language: frontIsTargetLanguage, revision: nextRevision });
      }
      showToast(t('myFlashcards.toast.editedReset'));
      MY_FLASHCARDS_STATE.editingCardId = null;
      myFlashcardsAfterChange();
    });
  });
}

// ---------- Fase 6D.6 (ver CLAUDE.md) -- edição de um cartão próprio
// NATIVO, ou conversão explícita de um legado (via o botão "Usar o novo
// editor de campos" acima) ----------
//
// Irmão de flashcardNativeEditFormHTML/wireFlashcardNativeEditForm
// (shared/admin-flashcards.js) -- mesmo componente reaproveitado
// (refreshNativeCardTypeBox/transitionToXxx/CARD_TYPE_UI_META), só
// chamando createOwnFlashcard()/updateOwnFlashcardContent() em vez das
// versões teacher_flashcards.
function myFlashcardNativeEditFormHTML(c, editorState, premium){
  // Plano grátis só escolhe Normal; um tipo Premium já salvo continua
  // aparecendo (selecionado) pra não ser trocado sem querer.
  const typeOptions = cardTypeUIMetaForEntitlement(premium).slice();
  if (!typeOptions.some(t => t.id === editorState.cardGenerationMode)){
    const current = CARD_TYPE_UI_META.find(t => t.id === editorState.cardGenerationMode);
    if (current) typeOptions.push(current);
  }
  return `
    <div class="admin-badge-row" style="flex-direction:column; align-items:stretch; gap:10px;">
      <div class="section-label native-edit-title" style="margin:0;">${t('myFlashcards.native.title')}</div>
      <label class="profile-edit-label" for="edit-my-native-flashcard-card-type" style="margin:0;">${t('myFlashcards.native.cardType')}</label>
      <select id="edit-my-native-flashcard-card-type" class="profile-edit-input">
        ${typeOptions.map(ct => `<option value="${ct.id}" ${ct.id === editorState.cardGenerationMode ? 'selected' : ''}>${ct.label}</option>`).join('')}
      </select>
      <div id="edit-my-native-flashcard-fields"></div>
      <div id="edit-my-native-flashcard-tags"></div>
      <button type="button" class="admin-select-link" id="edit-my-native-flashcard-preview-btn" data-touch44 style="background:none; border:none; cursor:pointer; align-self:flex-start; padding:0;">${t('myFlashcards.preview')}</button>
      <label class="profile-edit-label">${t('myFlashcards.note.label')}</label>
      <textarea id="edit-my-native-flashcard-note" class="profile-edit-input profile-edit-textarea" rows="2">${escapeHTML(editorState.privateNote || '')}</textarea>
      <p class="profile-edit-error" id="edit-my-native-flashcard-error"></p>
      <div style="display:flex; gap:10px;">
        <button type="button" class="btn btn-secondary" id="edit-my-native-flashcard-cancel" style="flex:1;">${t('myFlashcards.edit.cancel')}</button>
        <button type="button" class="btn btn-primary" id="edit-my-native-flashcard-save" style="flex:1;">${t('myFlashcards.edit.save')}</button>
      </div>
    </div>
  `;
}

function wireMyFlashcardNativeEditForm(c, editorState, wrap, premium){
  // Fase 7e (ver CLAUDE.md) -- mesmo par uploadFn/deleteFn de
  // shared/admin-flashcards.js, só que as versões "own" (aluna é dona do
  // conteúdo) -- shared/flashcard-field-editor.js nunca chama
  // supabaseClient/Storage direto, só através destas 2 funções.
  // Fase 7f (implementação -- ver CLAUDE.md) -- ttsFn/noteId (linha JÁ
  // existe de verdade nesta tela de EDIÇÃO) habilitam "Gerar áudio".
  const nativeFieldOpts = { namePrefix: 'edit-my-native', uploadFn: uploadOwnFlashcardMedia, deleteFn: deleteOwnFlashcardMedia, ttsFn: requestOwnFieldAudioTTS, noteId: editorState.noteId,
    // Mesma matriz do formulário de criação: grátis = sem áudio/upload/link.
    allowedAudioOrigins: myAllowedAudioOrigins() };
  const boxEl = document.getElementById('edit-my-native-flashcard-fields');
  refreshNativeCardTypeBox(boxEl, editorState, nativeFieldOpts);
  mountNoteTagsEditor(document.getElementById('edit-my-native-flashcard-tags'), editorState);

  document.getElementById('edit-my-native-flashcard-card-type').addEventListener('change', (e) => {
    const newMode = e.target.value;
    const wasCloze = editorState.cardGenerationMode === 'cloze';
    if (wasCloze && newMode !== 'cloze') stripClozeMarksFromEditorState(editorState);
    if (newMode === 'multiple_choice') transitionToMultipleChoice(editorState);
    else if (newMode === 'type_answer') transitionToTypeAnswer(editorState);
    else if (newMode === 'cloze') transitionToCloze(editorState);
    else editorState.cardGenerationMode = newMode;
    refreshNativeCardTypeBox(boxEl, editorState, nativeFieldOpts);
  });

  // Fase 6D.7 (ver CLAUDE.md) -- Preview do rascunho de edição atual.
  document.getElementById('edit-my-native-flashcard-preview-btn')?.addEventListener('click', () => {
    openFlashcardPreviewFromEditorState(editorState, { appKey: APP_KEY, origin: 'self' });
  });

  document.getElementById('edit-my-native-flashcard-cancel').addEventListener('click', () => {
    // Fase 7e (ver CLAUDE.md) -- mesma compensação de
    // shared/admin-flashcards.js: cancelar descarta o rascunho, qualquer
    // áudio enviado nesta sessão de edição nunca chega a ser referenciado.
    compensateFreshMediaUploads(editorState);
    MY_FLASHCARDS_STATE.editingCardId = null;
    MY_FLASHCARDS_STATE.editingNativeState = null;
    MY_FLASHCARDS_STATE.editingNativeConversionBaseline = null;
    if (typeof releaseAllFieldAudioRecorders === 'function') releaseAllFieldAudioRecorders();
    myFlashcardsAfterChange();
  });

  document.getElementById('edit-my-native-flashcard-save').addEventListener('click', () => {
    const errorEl = document.getElementById('edit-my-native-flashcard-error');
    errorEl.textContent = '';
    editorState.privateNote = (document.getElementById('edit-my-native-flashcard-note').value || '').trim() || null;
    const v = validateNoteEditorStateForSave(editorState);
    if (!v.ok){ errorEl.textContent = v.error; return; }

    // CONSOLIDAÇÃO-2 (ver CLAUDE.md) -- mesma disciplina de
    // shared/admin-flashcards.js: decisão de revision inteira centralizada
    // em nextRevisionForNativeSave() (shared/flashcard-native-persistence.js,
    // comentário completo lá -- inclui a exceção documentada do Cloze) --
    // nunca duplicada aqui.
    const nextRevision = nextRevisionForNativeSave(c, editorState, MY_FLASHCARDS_STATE.editingNativeConversionBaseline);

    const doSave = async () => {
      const saveBtn = document.getElementById('edit-my-native-flashcard-save');
      if (saveBtn) saveBtn.disabled = true;
      const result = await updateOwnFlashcardContent(c.id, { revision: nextRevision, nativeState: editorState });
      if (saveBtn) saveBtn.disabled = false;
      if (!result.ok){
        // Fase 7e (ver CLAUDE.md, Seção 14) -- a Note não foi salva:
        // compensação best-effort do(s) áudio(s) enviado(s) nesta sessão.
        compensateFreshMediaUploads(editorState);
        errorEl.textContent = result.error;
        return;
      }
      clearFreshMediaUploads(editorState);
      // Reflete o reset NA MESMA sessão, mesmo motivo de sempre (ver
      // wireMyFlashcardEditForm acima) -- reconstrói o card via o motor
      // real (buildEngineCardsFromRow) a partir da linha atualizada, não
      // um objeto plano inventado à mão.
      if (typeof replaceSelfFlashcardInState === 'function'){
        replaceSelfFlashcardInState(c.id, Object.assign({}, c, { revision: nextRevision }, nativeContentColumnsFromEditorState(editorState)));
      }
      showToast(nextRevision > (c.revision || 0) ? t('myFlashcards.toast.editedReset') : t('myFlashcards.toast.edited'));
      MY_FLASHCARDS_STATE.editingCardId = null;
      MY_FLASHCARDS_STATE.editingNativeState = null;
      MY_FLASHCARDS_STATE.editingNativeConversionBaseline = null;
    if (typeof releaseAllFieldAudioRecorders === 'function') releaseAllFieldAudioRecorders();
      myFlashcardsAfterChange();
    };

    if (nextRevision > (c.revision || 0)){
      openFlashcardResetConfirm(doSave);
    } else {
      doSave();
    }
  });
}

function wireMyFlashcardsForm(wrap, atLimit, premium, onCreated){
  // CONSOLIDAÇÃO-1 (ver CLAUDE.md) -- criação passou a ser sempre nativa,
  // nos dois tiers. Free/Premium só afeta quais Card Types
  // (cardTypeUIMetaForEntitlement, já refletido no <select> renderido em
  // renderMyFlashcardsView) e quais origens de áudio por Field
  // (allowedAudioOrigins abaixo) aparecem nos seletores -- nunca se o
  // editor nativo em si está wireado. `wrap` não é mais usado pro
  // mode-toggle legado (removido -- não existe mais radio de "Modo de
  // prática" nesta tela), preservado só por compatibilidade de assinatura.
  const nativeFieldOpts = {
    namePrefix: 'my-native',
    uploadFn: uploadOwnFlashcardMedia,
    deleteFn: deleteOwnFlashcardMedia,
    ttsFn: requestOwnFieldAudioTTS,
    noteId: MY_FLASHCARDS_STATE.nativeCardState.noteId,
    // Fase 7h.1 (ver CLAUDE.md) -- matriz Free/Premium aprovada em
    // CONSOLIDAÇÃO-0: Free só vê Sem áudio/URL/Upload; TTS/Gravação ficam
    // atrás de Premium (mesmo filtro que já protegia essas 2 origens
    // quando o gate cobria o bloco inteiro -- agora que o bloco é sempre
    // visível, o filtro é quem faz esse trabalho). `undefined` (premium)
    // = sem restrição.
    allowedAudioOrigins: myAllowedAudioOrigins(),
  };

  // Fase 6D.2 (ver CLAUDE.md) -- seletor de Card Type: muta só
  // MY_FLASHCARDS_STATE.nativeCardState.cardGenerationMode, nunca cria um
  // campo paralelo/duplicado, não dispara chamada de rede. Sempre wireado
  // agora (Free só vê "Normal" nas opções, já filtrado no <select> --
  // nunca precisa deste listener ficar condicional a `premium`).
  document.getElementById('my-flashcard-card-type-preview')?.addEventListener('change', (e) => {
    const newMode = e.target.value;
    // Fase 6D.5 (ver CLAUDE.md, restrição 12) -- mesma proteção de
    // shared/admin-flashcards.js: sair do modo cloze nunca deixa sintaxe
    // {{cN::...}} presa num Field de outro Card Type, checado ANTES da
    // troca de modo.
    const wasCloze = MY_FLASHCARDS_STATE.nativeCardState.cardGenerationMode === 'cloze';
    if (wasCloze && newMode !== 'cloze') stripClozeMarksFromEditorState(MY_FLASHCARDS_STATE.nativeCardState);
    // Fase 6D.4a/6D.4b/6D.5 (ver CLAUDE.md) -- mesma transição dedicada de
    // shared/admin-flashcards.js ao trocar PRA multiple_choice/type_answer/cloze.
    if (newMode === 'multiple_choice') transitionToMultipleChoice(MY_FLASHCARDS_STATE.nativeCardState);
    else if (newMode === 'type_answer') transitionToTypeAnswer(MY_FLASHCARDS_STATE.nativeCardState);
    else if (newMode === 'cloze') transitionToCloze(MY_FLASHCARDS_STATE.nativeCardState);
    else MY_FLASHCARDS_STATE.nativeCardState.cardGenerationMode = newMode;
    refreshNativeCardTypeBox(document.getElementById('my-flashcard-native-fields'), MY_FLASHCARDS_STATE.nativeCardState, nativeFieldOpts);
  });

  // Fase 6D.3/6D.4a (ver CLAUDE.md) -- caixa "Campos nativos", mesmo
  // padrão de shared/admin-flashcards.js. Sempre wireada agora (era
  // `if(premium)` antes de CONSOLIDAÇÃO-1).
  // Fase 7e -- uploadFn/deleteFn (uploadOwnFlashcardMedia/
  // deleteOwnFlashcardMedia) habilitam o upload de áudio real por Field.
  // Fase 7f (implementação) -- ttsFn/noteId (sempre `null` aqui, o
  // rascunho ainda não foi salvo) habilitam "Gerar áudio" (Premium only,
  // via allowedAudioOrigins acima).
  refreshNativeCardTypeBox(document.getElementById('my-flashcard-native-fields'), MY_FLASHCARDS_STATE.nativeCardState, nativeFieldOpts);
  mountNoteTagsEditor(document.getElementById('my-flashcard-tags'), MY_FLASHCARDS_STATE.nativeCardState);

  // Fase 6D.7 (ver CLAUDE.md) -- Preview do rascunho atual (não salvo).
  // languageAppKey aqui é sempre APP_KEY (o site fixa o idioma pra
  // "Meus Cartões" -- nunca precisa do fallback/mistura que
  // shared/admin-flashcards.js trata). Sempre wireado agora.
  document.getElementById('my-flashcard-preview-btn')?.addEventListener('click', () => {
    openFlashcardPreviewFromEditorState(MY_FLASHCARDS_STATE.nativeCardState, { appKey: APP_KEY, origin: 'self' });
  });

  document.getElementById('my-create-flashcard-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    // Checagem no submit, não só `disabled` no botão -- disabled já cobre o
    // caminho normal (aluna vê "Limite atingido" e não consegue clicar),
    // mas este é o ponto único de verdade caso o botão seja reativado por
    // qualquer motivo (ex: DOM não re-renderizado a tempo).
    if (atLimit){
      openFlashcardLimitModal();
      return;
    }
    const btn = document.getElementById('my-create-flashcard-btn');
    const errorEl = document.getElementById('my-create-flashcard-error');
    errorEl.textContent = '';

    // CONSOLIDAÇÃO-1 (ver CLAUDE.md) -- criação sempre nativa agora, sem
    // bifurcação legado/nativo. CONSOLIDAÇÃO-6 -- `createOwnFlashcard()`
    // nem aceita mais os parâmetros legados (front/backTrans/...): só
    // `{languageAppKey, nativeState}`. Editar um cartão Legacy já
    // existente continua funcionando normalmente, mas por uma função
    // DIFERENTE (updateOwnFlashcardContent, myFlashcardEditFormHTML,
    // intocada -- edição nunca criou linha nova, fora do escopo desta
    // limpeza).
    const nativeState = MY_FLASHCARDS_STATE.nativeCardState;
    nativeState.privateNote = (document.getElementById('my-flashcard-note').value || '').trim() || null;
    const v = validateNoteEditorStateForSave(nativeState);
    if (!v.ok){ errorEl.textContent = v.error; return; }
    // Fase F -- preflight ANTES de persistir, pela regra canônica (limite
    // conta CardInstances: Normal=1, reverso=2, Cloze=N lacunas). Nada é
    // gravado se estourar -- e como o uso vem só de linhas já persistidas,
    // uma criação que falha depois nunca consome limite.
    const pre = preflightOwnCardInstanceCreation({
      activeRows: MY_FLASHCARDS_STATE._quotaRows || MY_FLASHCARDS_STATE._cardsCache,
      hasTeacherLink: !!MY_FLASHCARDS_STATE._hasLink,
      editorStates: [nativeState],
      languageAppKey: APP_KEY,
      limit: myOwnCardsLimit(),
    });
    if (!pre.ok){
      errorEl.textContent = (typeof window.tp === 'function')
        ? window.tp('flashcardLimit.wouldGenerate', pre.requested === 1 ? 1 : 2, { n: pre.requested, remaining: pre.remaining })
        : `Este cartão geraria ${pre.requested} ${pre.requested === 1 ? 'cartão' : 'cartões'} de estudo, mas restam só ${pre.remaining} na sua conta.`;
      openFlashcardLimitModal();
      return;
    }
    btn.disabled = true;
    const deckSel = document.getElementById('my-flashcard-deck');
    const result = await createOwnFlashcard({
      languageAppKey: APP_KEY, nativeState,
      deckId: deckSel && deckSel.value ? Number(deckSel.value) : undefined,
      decks: MY_FLASHCARDS_STATE._decks,
    });
    btn.disabled = false;
    if (!result.ok){
      // Fase 7e (ver CLAUDE.md, Seção 14) -- a Note nunca chegou a ser
      // criada -- compensação best-effort do(s) áudio(s) enviado(s)
      // nesta sessão.
      compensateFreshMediaUploads(nativeState);
      errorEl.textContent = result.error;
      return;
    }
    clearFreshMediaUploads(nativeState);
    // Sem isto, o cartão só entraria em STATE.cards (e portanto na fila de
    // revisão) no PRÓXIMO carregamento do app -- mergeSelfFlashcardsIntoState()
    // só roda no boot. addSelfFlashcardToState() (fr/zh app.js) empurra o
    // cartão recém-criado direto, pra "já entra na fila de revisão" no toast
    // abaixo ser verdade AGORA, não só depois de recarregar a página.
    if (typeof addSelfFlashcardToState === 'function') addSelfFlashcardToState(result.card);
    showToast(t('myFlashcards.toast.created'));
    if (typeof onCreated === 'function') onCreated(result.card);
    else renderMyFlashcardsView({ movAntes: typeof movListaAntes === 'function' ? movListaAntes(document.getElementById('my-flashcards-active-box'), '[data-own-id]', 'data-own-id') : null });
  });
}

function wireMyFlashcardsCardButtons(wrap){
  // Fase 6D.7 (ver CLAUDE.md) -- Preview a partir de uma linha JÁ SALVA
  // (nativa ou legada). MY_FLASHCARDS_STATE._cardsCache já tem a lista
  // inteira (cache de renderMyFlashcardsView, sem round-trip novo).
  wrap.querySelectorAll('[data-preview-own-flashcard]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset.previewOwnFlashcard);
      const card = MY_FLASHCARDS_STATE._cardsCache.find(c => c.id === id);
      if (!card){ openFlashcardPreviewWithError(t('myFlashcards.err.previewLoad')); return; }
      openFlashcardPreviewFromRow(card, { appKey: APP_KEY, origin: 'self' });
    });
  });

  wrap.querySelectorAll('[data-toggle-own-flashcard]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.toggleOwnFlashcard;
      const nextStatus = btn.dataset.nextStatus;
      await setOwnFlashcardStatus(id, nextStatus);
      // Mesmo motivo do addSelfFlashcardToState() acima -- sem isto, arquivar
      // um cartão só sairia da fila de revisão (isCardLessonCompleted checa
      // flashcardStatus) no próximo carregamento, não nesta mesma sessão.
      if (typeof updateSelfFlashcardStatusInState === 'function') updateSelfFlashcardStatusInState(id, nextStatus);
      myFlashcardsAfterChange();
    });
  });

  // Fase 1 do perfil público (ver CLAUDE.md, grilling Q1) -- botão de olho,
  // posicionado ao lado do de Arquivar (mesmo pedido da autora), eixo
  // separado do status active/archived (ver comentário de
  // setOwnFlashcardHidden em shared/own-flashcards.js). Nenhuma
  // atualização em STATE.cards/addSelfFlashcardToState precisa acontecer
  // aqui -- diferente de arquivar/apagar, esconder do perfil não afeta a
  // fila de revisão, só o dado que renderPublicProfileInto lê da tabela.
  wrap.querySelectorAll('[data-toggle-own-flashcard-visibility]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.toggleOwnFlashcardVisibility;
      const nextHidden = btn.dataset.nextHidden === 'true';
      await setOwnFlashcardHidden(id, nextHidden);
      myFlashcardsAfterChange();
    });
  });

  wrap.querySelectorAll('[data-edit-own-flashcard]').forEach(btn => {
    btn.addEventListener('click', () => {
      // Number(...) -- c.id vem do Supabase como número; dataset é sempre
      // string, e a comparação `===` em myFlashcardRowHTML()/renderMyFlashcardsView()
      // precisa dos dois lados no mesmo tipo (mesmo bug já evitado em
      // admin-flashcards.js, ver ADMIN_FLASHCARDS_STATE.editingCardId).
      MY_FLASHCARDS_STATE.editingCardId = Number(btn.dataset.editOwnFlashcard);
      // Fase 6D.6 (ver CLAUDE.md) -- toda NOVA edição começa sem
      // editingNativeState -- myFlashcardRowHTML() semeia de novo se o
      // cartão for nativo, ou continua null (legado) até o botão "Usar o
      // novo editor" ser clicado.
      MY_FLASHCARDS_STATE.editingNativeState = null;
      MY_FLASHCARDS_STATE.editingNativeConversionBaseline = null;
      MY_FLASHCARDS_STATE._legacyConversionError = null;
    if (typeof releaseAllFieldAudioRecorders === 'function') releaseAllFieldAudioRecorders();
      myFlashcardsAfterChange();
    });
  });

  // Prop 4 -- delete físico de verdade (grillado: a autora aceita perder o
  // histórico de revisão pra poder remover um cartão criado por engano;
  // "arquivar" não resolve porque o cartão continuaria visível na lista).
  wrap.querySelectorAll('[data-delete-own-flashcard]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.deleteOwnFlashcard;
      if (!confirm(t('myFlashcards.confirm.delete'))) return;
      const result = await deleteOwnFlashcardPermanently(id);
      if (!result.ok){ showToast(t('myFlashcards.err.deleteFailed')); return; }
      if (typeof removeSelfFlashcardFromState === 'function') removeSelfFlashcardFromState(id);
      showToast(t('myFlashcards.toast.deleted'));
      myFlashcardsAfterChange();
    });
  });
}

// ---------- Prop 6 (ver CLAUDE.md, "7 propostas") -- exportar/importar
// cartões próprios entre alunos ----------
// Formato do payload: { languageAppKey, cards: [{front, frontPinyin, backTrans, note}, ...] }
// -- nunca ids/timestamps/status (cada importação cria linhas NOVAS na
// conta de quem importa, nunca tenta sincronizar/atualizar cartões
// existentes). `languageAppKey` é checado na importação -- um cartão de
// mandarim nunca pode ser importado numa conta logada em fr/, e vice-versa
// (rejeição explícita, não silenciosa).
// Cartão nativo: frente/verso/pinyin/direção vêm dos Fields (fonte de
// verdade), nunca das colunas espelho (`front_is_target_language` é sempre
// true numa linha nativa e `front_pinyin` fica null). Ordem dos slots =
// mesma regra do motor (contentFieldIndices); Múltipla escolha usa
// prompt/answer por role. Cloze não cabe neste formato (só frente/verso):
// devolve null e o cartão é deixado de fora do arquivo.
function myFlashcardExportSidesFromNativeRow(c){
  const fields = Array.isArray(c.fields) ? c.fields : [];
  const mode = c.card_generation_mode;
  if (mode === 'cloze') return null;
  let fi, bi;
  if (mode === 'multiple_choice'){
    fi = fieldIndexByRole(fields, 'prompt');
    bi = fieldIndexByRole(fields, 'answer');
  } else {
    const slots = contentFieldIndices(fields);
    fi = slots[0]; bi = slots[1];
  }
  const ff = fields[fi], bf = fields[bi];
  if (!ff || !bf) return null;
  const text = f => (f && f.content && typeof f.content.value === 'string') ? f.content.value : '';
  const pinyinOf = f => {
    if (!f || f.pinyinFieldId == null) return null;
    const sat = fields.find(x => x.id === f.pinyinFieldId);
    return sat ? (text(sat) || null) : null;
  };
  const study = STUDY_LANG_FOR_APP_KEY[APP_KEY];
  // lang desconhecido nos dois lados (ex.: importado do Anki) = padrão true.
  const frontIsTargetLanguage = !(ff.lang !== study && bf.lang === study);
  return {
    front: text(ff),
    frontPinyin: pinyinOf(ff) || pinyinOf(bf),
    backTrans: text(bf),
    frontIsTargetLanguage,
  };
}

function myFlashcardsExportPayload(cardsToExport){
  const cards = [];
  cardsToExport.forEach(c => {
    const isNative = classifyFlashcardRowModel(c) === 'native';
    const sides = isNative
      ? myFlashcardExportSidesFromNativeRow(c)
      : { front: c.front, frontPinyin: c.front_pinyin || null, backTrans: c.back_trans,
          frontIsTargetLanguage: c.front_is_target_language !== false };
    if (!sides) return;
    cards.push({
      front: sides.front,
      frontPinyin: sides.frontPinyin,
      backTrans: sides.backTrans,
      note: c.note || null,
      frontIsTargetLanguage: sides.frontIsTargetLanguage,
      tags: Array.isArray(c.tags) ? c.tags : [],
    });
  });
  return { languageAppKey: APP_KEY, cards };
}

// Link de cartões compartilhados, espremido (pedido da autora, 2026-12-26: "Espremer o link"). Os cartões vão compactados (como um
// .zip, formato deflate-raw) em "#importz=", com letras seguras para endereço (base64url): 10 cartões caem de ~2.000 para ~540 letras
// e o QR code volta a caber até uns 25 cartões. Navegador sem CompressionStream, ou lote em que espremer não encurta, usa o formato
// antigo "#import=" (base64 do JSON), que continua sendo lido para sempre (links já enviados).
function myFlashcardsBytesToB64Url(bytes){
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function myFlashcardsB64UrlToBytes(s){
  const b64 = String(s).replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '==='.slice((b64.length + 3) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
async function myFlashcardsShareHash(payload){
  const json = JSON.stringify(payload);
  const antigo = 'import=' + btoa(unescape(encodeURIComponent(json)));
  if (typeof CompressionStream !== 'function') return antigo;
  try {
    const stream = new Blob([new TextEncoder().encode(json)]).stream().pipeThrough(new CompressionStream('deflate-raw'));
    const novo = 'importz=' + myFlashcardsBytesToB64Url(new Uint8Array(await new Response(stream).arrayBuffer()));
    return novo.length < antigo.length ? novo : antigo;
  } catch (e) { return antigo; }
}
// Lê "#import=..." (antigo) ou "#importz=..." (espremido) de um endereço; devolve o objeto dos cartões, null se não houver link,
// e lança erro se o link estiver quebrado (ou o navegador, muito antigo, não souber desespremer).
function myFlashcardsShareParam(hash){
  const m = String(hash || '').match(/[#&](importz?)=([^&]+)/);
  return m ? { z: m[1] === 'importz', v: m[2] } : null;
}
async function myFlashcardsDecodeShare(param){
  if (!param) return null;
  if (!param.z) return JSON.parse(decodeURIComponent(escape(atob(param.v))));
  const stream = new Blob([myFlashcardsB64UrlToBytes(param.v)]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return JSON.parse(await new Response(stream).text());
}

function openMyFlashcardsExportModal(cardsToExport){
  if (!cardsToExport.length){ showToast(t('myFlashcards.export.noneActive')); return; }
  const payload = myFlashcardsExportPayload(cardsToExport);
  if (!payload.cards.length){ showToast(t('myFlashcards.export.noneFits')); return; }
  const json = JSON.stringify(payload, null, 2);
  // O link espremido fica pronto em milésimos (bem antes de qualquer toque); os botões esperam por ele se ainda não estiver.
  const shareUrlP = myFlashcardsShareHash(payload).then(h => `${location.origin}${location.pathname}#${h}`);
  let shareUrl = null;
  shareUrlP.then(u => { shareUrl = u; });

  let modal = document.getElementById('my-flashcards-export-modal');
  if (!modal){
    modal = document.createElement('div');
    modal.id = 'my-flashcards-export-modal';
    modal.className = 'app-modal-overlay';
    document.body.appendChild(modal);
  }
  modal.style.display = 'flex';
  modal.innerHTML = `
    <div class="app-modal deck-window painel deck-window-sm">
      <div class="app-modal-header">
        <h3>${t('myFlashcards.export.modalTitle', { n: payload.cards.length })}</h3>
        <button class="app-modal-close" id="my-flashcards-export-close" aria-label="${t('common.close')}">✕</button>
      </div>
      <div class="app-modal-body">
        ${payload.cards.length < cardsToExport.length ? `<p class="profile-edit-hint">${tp('myFlashcards.export.leftOut', cardsToExport.length - payload.cards.length === 1 ? 1 : 2, { n: cardsToExport.length - payload.cards.length })}</p>` : ''}
        <p class="profile-edit-hint">${t('myFlashcards.export.hint')}</p>
        <div class="export-choices">
          <button type="button" class="btn btn-secondary" id="my-flashcards-export-download" style="flex:1;">${t('myFlashcards.export.download')}</button>
          <button type="button" class="btn btn-secondary" id="my-flashcards-export-copy-link" style="flex:1;">${t('myFlashcards.export.copyLink')}</button>
          <button type="button" class="btn btn-secondary" id="my-flashcards-export-share" style="flex:1;">${t('share.button')}</button>
        </div>
        <p class="profile-edit-error" id="my-flashcards-export-feedback" style="color:var(--jade);"></p>
      </div>
    </div>
  `;
  const close = () => { modal.style.display = 'none'; };
  document.getElementById('my-flashcards-export-close').onclick = close;
  modal.onclick = (e) => { if (e.target === modal) close(); };
  document.getElementById('my-flashcards-export-download').onclick = () => {
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meus-cartoes-${APP_KEY}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };
  // Gaveta de compartilhar comum (shared/compartilhar.js, 2026-12-19); o link leva os cartões, então o QR code some se não couber.
  // Uma frase antes do link, para quem recebe entender o que é (pedido da autora, 2026-12-24: "passa mais confiança").
  document.getElementById('my-flashcards-export-share').onclick = async () => {
    const url = shareUrl || await shareUrlP;
    window.Compartilhar?.abrir({ url, texto: t('myFlashcards.export.shareText'), titulo: t('myFlashcards.export.modalTitle', { n: payload.cards.length }).replace(/^[^\p{L}]+/u, '') });
  };
  document.getElementById('my-flashcards-export-copy-link').onclick = async () => {
    const url = shareUrl || await shareUrlP;
    try {
      await navigator.clipboard.writeText(url);
      document.getElementById('my-flashcards-export-feedback').textContent = t('myFlashcards.export.linkCopied');
    } catch {
      document.getElementById('my-flashcards-export-feedback').textContent = url;
    }
  };
}

async function handleMyFlashcardsImportFile(file){
  if (!file) return;
  const errorEl = document.getElementById('my-flashcards-import-error');
  errorEl.textContent = '';
  try {
    const text = await file.text();
    const payload = JSON.parse(text);
    await confirmAndImportMyFlashcards(payload, errorEl);
  } catch {
    errorEl.textContent = t('myFlashcards.import.errRead');
  }
}

async function maybeAutoImportFromUrl(){
  const param = myFlashcardsShareParam(location.hash);
  if (!param) return;
  try {
    const payload = await myFlashcardsDecodeShare(param);
    const errorEl = document.getElementById('my-flashcards-import-error');
    confirmAndImportMyFlashcards(payload, errorEl);
  } catch {
    // Link malformado/corrompido -- ignora silenciosamente, sem travar o
    // resto da tela por causa de um parâmetro de URL que a aluna nem
    // necessariamente sabia que estava ali.
  } finally {
    // Remove o parâmetro da URL depois de tentar importar -- evita reimportar
    // os mesmos cartões de novo a cada re-render/refresh desta tela.
    history.replaceState(null, '', location.pathname + location.search);
  }
}

async function confirmAndImportMyFlashcards(payload, errorEl){
  if (!payload || !Array.isArray(payload.cards) || !payload.cards.length){
    if (errorEl) errorEl.textContent = t('myFlashcards.import.errEmpty');
    return;
  }
  if (payload.languageAppKey !== APP_KEY){
    if (errorEl) errorEl.textContent = t('myFlashcards.import.errLang', { lang: payload.languageAppKey });
    return;
  }
  // Fase F -- preflight único (mesma regra canônica da criação manual) e
  // Deck padrão (personal_root) resolvido UMA vez pro lote inteiro.
  const importStates = payload.cards.map(c => nativeNoteEditorStateFromImportPayload(c, APP_KEY));
  // "Corta e avisa" (arquitetura seção 17): se o lote não cabe no teto do
  // plano grátis, cria só as primeiras Notes que cabem (nunca uma pela
  // metade) e avisa no fim. Regra única em shared/deck-engine.js.
  const cutPlan = planOwnCardInstanceCut({
    activeRows: MY_FLASHCARDS_STATE._quotaRows || MY_FLASHCARDS_STATE._cardsCache,
    hasTeacherLink: !!MY_FLASHCARDS_STATE._hasLink,
    editorStates: importStates,
    languageAppKey: APP_KEY,
    limit: myOwnCardsLimit(),
  });
  const cutMessage = cutPlan.cut ? ownCardInstanceCutMessage({
    requested: cutPlan.requested, keptInstances: cutPlan.keptInstances,
    limit: myOwnCardsLimit(), used: cutPlan.used, what: 'import',
  }) : null;
  if (cutPlan.keepCount === 0){
    openFlashcardLimitModal({ cutMessage });
    return;
  }
  const cardsToCreate = payload.cards.slice(0, cutPlan.keepCount);
  const dest = await resolveOwnCreationDeck({ languageAppKey: APP_KEY });
  if (!dest.ok){ if (errorEl) errorEl.textContent = dest.error; return; }
  const confirmText = cutPlan.cut
    ? tp('myFlashcards.import.confirmCut', payload.cards.length === 1 ? 1 : 2, { total: payload.cards.length, kept: cardsToCreate.length })
    : tp('myFlashcards.import.confirm', payload.cards.length === 1 ? 1 : 2, { n: payload.cards.length });
  if (!confirm(confirmText)) return;
  let importedCount = 0;
  for (const card of cardsToCreate){
    // CONSOLIDAÇÃO-6 (ver CLAUDE.md) -- cartão importado agora nasce
    // NATIVO (fields/card_generation_mode), nunca mais o branch Legacy de
    // createOwnFlashcard(). Reaproveita nativeNoteEditorStateFromImportPayload()
    // (shared/flashcard-native-persistence.js), que por sua vez reaproveita
    // o mesmo mapeamento front/back->Field já usado pra converter um
    // cartão Legacy existente -- nenhuma 2ª implementação.
    const nativeState = nativeNoteEditorStateFromImportPayload(card, APP_KEY);
    const result = await createOwnFlashcard({ languageAppKey: APP_KEY, nativeState, deckId: dest.deckId, decks: dest.decks });
    if (result.ok){
      importedCount++;
      if (typeof addSelfFlashcardToState === 'function') addSelfFlashcardToState(result.card);
    }
  }
  showToast(`${tp('myFlashcards.import.done', importedCount === 1 ? 1 : 2, { n: importedCount })} ${summarizeDroppedImportTags(importStates.slice(0, cutPlan.keepCount))}`.trim());
  await myFlashcardsAfterChange();
  if (cutMessage) openFlashcardLimitModal({ cutMessage });
}

// Wiring do popup de limite (#flashcard-limit-modal, fr/zh index.html) --
// mesmo padrão de abrir/fechar já usado em todo o app (ex: level-modal,
// kbd-shortcuts-modal em fr/zh app.js): botão de fechar + clique no fundo.
// Vive aqui (não em app.js) porque o modal só é aberto por este arquivo.
// Abre o popup de limite (#flashcard-limit-modal, fr/zh index.html).
// Sem `cutMessage`: texto padrão do HTML (criação manual bloqueada).
// Com `cutMessage`: aviso de importação cortada ("corta e avisa",
// arquitetura seção 17) + convite ao Premium em destaque. O texto padrão é
// guardado na 1ª abertura e restaurado depois, então um aviso de corte
// nunca "vaza" pra próxima abertura por criação manual. Usado também por
// shared/anki-import-ui.js e shared/public-profile.js.
// Texto padrão da janela de limite (o número vem da tabela Admin > Planos) + botão "Fale com a Prof. Brune".
// O <p> não usa data-i18n-html porque o texto tem {limit}: quem troca o idioma é o ouvinte de i18n:change abaixo.
function flashcardLimitDefaultBodyHTML(){
  const contactHTML = typeof premiumContactButtonHTML === 'function' ? `<div class="premium-contact-wrap">${premiumContactButtonHTML()}</div>` : '';
  return `<p data-limit-default>${t('flashcardLimit.modal.bodyHtml', { limit: myOwnCardsLimit() === Infinity ? FREE_OWN_FLASHCARD_LIMIT : myOwnCardsLimit() })}</p>${contactHTML}`;
}
// Troca de idioma do site: a janela de limite (fechada ou aberta no texto padrão) acompanha.
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('i18n:change', () => {
  const modal = document.getElementById('flashcard-limit-modal');
  if (!modal || typeof t !== 'function') return;
  const body = modal.querySelector('.app-modal-body');
  if (body && !body.querySelector('[data-limit-cut-message]')) body.innerHTML = flashcardLimitDefaultBodyHTML();
});
function openFlashcardLimitModal(opts){
  const modal = document.getElementById('flashcard-limit-modal');
  if (!modal) return false;
  const body = modal.querySelector('.app-modal-body');
  const title = modal.querySelector('.app-modal-header h3');
  if (body && body.dataset.defaultHtml === undefined) body.dataset.defaultHtml = body.innerHTML;
  if (title && title.dataset.defaultText === undefined) title.dataset.defaultText = title.textContent;
  // Texto padrão no idioma ATUAL do site (o guardado acima é o do 1º uso e
  // ficaria em português depois de trocar para inglês).
  const hasT = typeof t === 'function';
  // Etapa 5: o número vem da tabela Admin > Planos e conta a conta inteira; o botão abre o e-mail da Prof. Brune.
  const contactHTML = typeof premiumContactButtonHTML === 'function' ? `<div class="premium-contact-wrap">${premiumContactButtonHTML()}</div>` : '';
  const defaultBodyHTML = hasT ? flashcardLimitDefaultBodyHTML() : body && body.dataset.defaultHtml;
  const defaultTitle = hasT ? t('flashcardLimit.modal.title') : title && title.dataset.defaultText;
  const cutMessage = opts && opts.cutMessage;
  if (body){
    body.innerHTML = cutMessage
      ? `<p data-limit-cut-message>${escapeHTML(cutMessage)}</p>
         <div data-limit-premium-cta style="margin-top:10px; padding:10px 12px; border:2px solid var(--seal-red); border-radius:var(--radius, 10px); background:var(--paper-warm);">
           <strong>${hasT ? t('flashcardLimit.cut.ctaStrong') : '⭐ Com o Premium, seus cartões próprios são ilimitados.'}</strong><br>
           ${hasT ? t('flashcardLimit.cut.ctaBody') : 'Para pedir o Premium, fale com a Prof. Brune pelo botão abaixo. Você também pode apagar cartões que já não usa para liberar espaço.'}
         </div>${contactHTML}`
      : defaultBodyHTML;
  }
  if (title) title.textContent = cutMessage ? (hasT ? t('flashcardLimit.cut.title') : '🔒 Importação limitada pelo plano grátis') : defaultTitle;
  modal.style.display = 'flex';
  return true;
}

document.getElementById('flashcard-limit-modal-close')?.addEventListener('click', () => {
  document.getElementById('flashcard-limit-modal').style.display = 'none';
});
document.getElementById('flashcard-limit-modal')?.addEventListener('click', (e) => {
  if (e.target.id === 'flashcard-limit-modal') document.getElementById('flashcard-limit-modal').style.display = 'none';
});
