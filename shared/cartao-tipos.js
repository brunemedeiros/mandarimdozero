// Peças de cartão usadas pela ALUNA ("Adicionar cartão", shared/my-flashcards.js) e pela professora (Painel > Cartões).
// Moram aqui (e não em admin-students.js/admin-flashcards.js) porque os arquivos do painel só são baixados por quem é
// professora/admin, ao abrir o painel (Etapa 3 da abertura mais leve, 2026-12-12; docs/historico/41-abertura-mais-leve.md).
// Movidas sem mudar nada: FLASHCARD_DIRECTION_LANGUAGE_LABELS (de admin-students.js) e o resto (de admin-flashcards.js).

// Grillado explicitamente com a autora (ver CLAUDE.md, "rótulo do
// seletor de direção do cartão") -- pareamento idioma estudado/idioma
// nativo usado só pelo texto do radio "Idioma de cada lado" (shared/
// admin-flashcards.js + shared/my-flashcards.js). `mandarim`
// deliberadamente FORA deste mapa -- o seletor de direção já não se
// aplica a ele (par hanzi/pinyin inseparável, sem "back_pinyin" pra
// completar a inversão), então nunca precisa de um rótulo. `portugues`
// pareado com "inglês" foi uma decisão EXPLÍCITA da autora no grilling
// (não uma suposição minha) mesmo sem existir site/interface de
// português ainda -- se isso mudar quando o site de português for
// construído de verdade, é só atualizar esta entrada.
const FLASHCARD_DIRECTION_LANGUAGE_LABELS = {
  frances: { target: 'francês', native: 'português' },
  portugues: { target: 'português', native: 'inglês' },
};

// Prop 4 -- confirmação obrigatória antes de salvar uma edição (grillado
// com a autora: editar reinicia o progresso de revisão, ela quer avisar
// antes com "Sim"/"Descartar edições"). Modal compartilhado com
// shared/my-flashcards.js (#flashcard-reset-confirm-modal, fr/zh
// index.html) -- usa .onclick (não addEventListener) nos 3 botões de
// propósito, pra nunca empilhar handlers de chamadas anteriores.
function openFlashcardResetConfirm(onConfirm){
  const modal = document.getElementById('flashcard-reset-confirm-modal');
  if (!modal){ onConfirm(); return; }
  modal.style.display = 'flex';
  const close = () => { modal.style.display = 'none'; };
  document.getElementById('flashcard-reset-confirm-yes').onclick = () => { close(); onConfirm(); };
  document.getElementById('flashcard-reset-confirm-discard').onclick = close;
  document.getElementById('flashcard-reset-confirm-close').onclick = close;
}

// Fase 6D.2 da reestruturação Note/CardType/CardInstance (ver CLAUDE.md) --
// os 5 Card Types "oficiais" do motor nativo (shared/flashcard-model.js,
// CARD_GENERATION_MODES), só pra rotular o seletor novo abaixo. Esta
// subfase introduz SÓ a seleção explícita -- o valor escolhido grava em
// ADMIN_FLASHCARDS_STATE.nativeCardState.cardGenerationMode (novo, shared/
// flashcard-editor-state.js, Fase 6D.1), nunca num campo paralelo/duplicado
// (nada de `selectedCardType`/`cardType`/`type` soltos). Este seletor NÃO
// afeta o que é de fato salvo nesta fase -- "Modo de prática" (os 3 radios
// legados acima) continua sendo o único lido pelo submit handler; a
// persistência nativa (gravar fields/card_generation_mode de verdade) é a
// Fase 6D.6, o editor de Fields completo é a 6D.3+.
const CARD_TYPE_UI_META = [
  { id: 'normal', get label(){ return t('admin.flashcards.cardType.normal'); } },
  { id: 'normal_reversed', get label(){ return t('admin.flashcards.cardType.normalReversed'); } },
  { id: 'multiple_choice', get label(){ return t('admin.flashcards.cardType.multipleChoice'); } },
  { id: 'type_answer', get label(){ return t('admin.flashcards.cardType.typeAnswer'); } },
  { id: 'cloze', get label(){ return t('admin.flashcards.cardType.cloze'); } },
];

// CONSOLIDAÇÃO-1 (ver CLAUDE.md) -- matriz Free/Premium aprovada no
// CONSOLIDAÇÃO-0 (seção 10): plano grátis só vê "Normal" no seletor de
// Card Type; os outros 4 tipos ficam atrás de Premium. Professora/admin
// nunca chama isto (não tem gate de plano, sempre vê os 5 -- mesmo
// comportamento de antes desta fase); usado só por shared/my-flashcards.js
// no formulário de CRIAÇÃO. Editar um cartão já existente continua
// mostrando os 5 (fora do escopo desta fase -- edição nunca foi gateada).
function cardTypeUIMetaForEntitlement(premium){
  return premium ? CARD_TYPE_UI_META : CARD_TYPE_UI_META.filter(t => t.id === 'normal');
}
