// ---------- Editor de Fields nativos, reutilizável -- Fase 6D.3 da
// reestruturação Note/CardType/CardInstance (ver CLAUDE.md) ----------
//
// Camada de UI que opera DIRETAMENTE sobre o Field state já definido na
// Fase 6D.1 (shared/flashcard-editor-state.js: createFieldState() ->
// {id, lang, role, content:{value}, audio, image, pinyinFieldId}) --
// nunca uma estrutura paralela (frontText/backText/fieldValue/etc.).
// Reutilizado por shared/admin-flashcards.js e shared/my-flashcards.js,
// conectado ao `editorState.nativeCardState` que a Fase 6D.2 já
// introduziu nos dois (ADMIN_FLASHCARDS_STATE.nativeCardState/
// MY_FLASHCARDS_STATE.nativeCardState).
//
// Escopo estrito desta subfase (ver relatório completo no CLAUDE.md):
// - Editor de Field genérico (conteúdo + idioma), sem UI de rich text.
// - IDs de Field são ESTÁVEIS -- editar conteúdo/idioma NUNCA cria um id
//   novo; só clonar um Field deliberadamente cria um id novo
//   (cloneFieldIntoEditorState).
// - `fields` continua sendo só ORDEM ESTRUTURAL do Note -- este módulo
//   nunca interpreta fields[0]/fields[1] como frente/verso; isso é
//   trabalho do resolver/renderer (shared/flashcard-model.js, Fase 6C),
//   nunca deste editor.
// - `lang` descreve o Field, nunca decide direção/CardType/áudio
//   automaticamente -- não recria frontIsTargetLanguage/isReverse.
// - `role` fica de fora da UI nesta subfase (Multiple Choice/Type Answer
//   ganham UI de role só nas Fases 6D.4a/6D.4b) -- mas é PRESERVADO ao
//   editar o resto do Field (nunca apagado por updateFieldInEditorState).
// - `audio`/`image`/`pinyinFieldId`: preservados através de qualquer
//   edição de texto/idioma; sem upload/TTS/player/UI de pinyin completa
//   ainda (só um indicador textual de que já existem, se existirem).
// - Não persiste nada (sem chamada de rede aqui) -- só muta o
//   editorState em memória; a gravação nativa é a Fase 6D.6.
// - Não cria CardInstance nem chama buildEngineCardsFromRow/
//   interpretNoteFromRow -- isso é do motor, nunca do editor.
//
// Depende de (mesma posição de shared/flashcard-editor-state.js -- antes
// de shared/admin-flashcards.js/shared/my-flashcards.js):
//   - shared/flashcard-editor-state.js (createFieldState, normalizeFieldContent)
//   - escapeHTML (fr/zh app.js -- já carregado antes de qualquer *-flashcards.js)

// Conjunto de idiomas conhecidos hoje pelo motor (ver STUDY_LANG_FOR_APP_KEY/
// isStudyLanguageField em shared/flashcard-model.js: 'fr'/'zh' pro idioma
// estudado, 'zh-pinyin' pro Field satélite de pinyin, 'pt-BR' pra
// tradução). Lista fechada mas ESTENDÍVEL -- quando um novo idioma de site
// existir (ex: português), um novo valor entra aqui, nunca inferido a
// partir de APP_KEY/direção (isso seria recriar frontIsTargetLanguage).
const FIELD_LANG_OPTIONS = [
  { value: 'fr', labelKey: 'fieldEditor.lang.fr' },
  { value: 'zh', labelKey: 'fieldEditor.lang.zh' },
  { value: 'zh-pinyin', labelKey: 'fieldEditor.lang.zhPinyin' },
  { value: 'pt-BR', labelKey: 'fieldEditor.lang.ptBR' },
  // 2026-11-30 (site /pt): 'pt' = português ESTUDADO (Field do curso portugues@en); 'en' = tradução em inglês.
  { value: 'pt', labelKey: 'fieldEditor.lang.pt' },
  { value: 'en', labelKey: 'fieldEditor.lang.en' },
];

function fieldLangLabel(lang){
  const found = FIELD_LANG_OPTIONS.find(o => o.value === lang);
  return found ? t(found.labelKey) : (lang ? lang : t('fieldEditor.lang.undefinedLabel'));
}

// Fase 7b (ver CLAUDE.md) -- indicador textual reflete o `type` canônico
// de Field.audio em vez de um "tem áudio vinculado" genérico -- deixa
// visível a diferença entre um link externo, um upload, uma configuração
// de TTS ainda sem áudio gerado, e uma gravação futura. Shape legado/
// desconhecido (ex: `{url, source:'upload'}` de dado já persistido antes
// da Fase 7b) cai no fallback genérico -- nunca quebra a tela por causa
// de um `type` ausente. Reutilizado pela Fase 7e (renderFieldAudioBlockHTML,
// abaixo) como linha de status dentro do editor de áudio de verdade.
function fieldAudioIndicatorText(audio){
  if (!audio) return null;
  if (audio.type === 'tts') return audio.generatedUrl ? t('fieldEditor.audio.status.ttsDone') : t('fieldEditor.audio.status.ttsPending');
  if (audio.type === 'recording') return audio.url ? t('fieldEditor.audio.status.recDone') : t('fieldEditor.audio.status.recPending');
  if (audio.type === 'url') return t('fieldEditor.audio.status.url');
  if (audio.type === 'upload') return t('fieldEditor.audio.status.upload');
  return t('fieldEditor.audio.status.generic');
}

// ---------- Editor de áudio por Field -- Fase 7e (ver CLAUDE.md) ----------
//
// Único componente de UI reutilizado por TODO Card Type que passa por
// renderFieldEditorHTML() (normal/normal_reversed/multiple_choice/
// type_answer, mais a TRADUÇÃO do cloze) -- e chamado A MAIS, direto,
// pelo Field de TEXTO do cloze (shared/flashcard-cloze-editor.js, que
// tem seu próprio editor visual e nunca passa por renderFieldEditorHTML).
// Nunca uma segunda implementação por Card Type -- exatamente o mesmo
// espírito de "Field editor genérico, sem conhecimento de Card Type" já
// travado desde a Fase 6D.3.
//
// Escopo desta subfase (Fase 7e): "Arquivo (upload)" é funcional -- URL
// externa continua só de espaço reservado (`<select>` nunca finge que
// funciona). "Texto para voz" (Fase 7f -- implementação, ver CLAUDE.md)
// passou a ser um 3º ORIGEM FUNCIONAL, deliberadamente MÍNIMA (nunca o
// "seletor completo" descrito na auditoria da Fase 7f, Seção 20 -- sem
// lista de vozes vinda de um provedor real, sem indicador visual rico de
// "desatualizado", sem popover) -- só o necessário pra provar o contrato
// ponta a ponta: texto+idioma+voz(opcional)+velocidade+botão
// Gerar/Regenerar, reaproveitando os mesmos controles/classes CSS já
// calibrados no resto do editor (zero CSS novo).
//
// "Gravação" (Fase 7g -- ver CLAUDE.md) passou a ser a 4ª ORIGEM
// FUNCIONAL -- captura real via microfone (shared/flashcard-field-audio-
// recorder.js), upload pra Storage reaproveitando a MESMA infraestrutura
// da Fase 7e, `field.audio` só atualizado depois do upload ter sucesso de
// verdade (mesma disciplina de upload/TTS -- nunca antes).
// Fase 7h.1 (ver CLAUDE.md) -- "URL externa" deixou de ser espaço
// reservado: virou a 5ª origem FUNCIONAL, ao lado de upload/TTS/gravação.
// Nunca sobe/baixa nada -- só valida (validateFieldAudioUrl,
// shared/flashcard-model.js) e grava `{type:'url', url}` direto, mediante
// clique explícito em "Usar este link" (nunca ao digitar/colar sozinho).
const FIELD_AUDIO_ORIGIN_UI_META = [
  { value: 'none', labelKey: 'fieldEditor.audio.origin.none' },
  { value: 'url', labelKey: 'fieldEditor.audio.origin.url' },
  { value: 'upload', labelKey: 'fieldEditor.audio.origin.upload' },
  { value: 'tts', labelKey: 'fieldEditor.audio.origin.tts' },
  { value: 'recording', labelKey: 'fieldEditor.audio.origin.recording' },
];

// ---------- CONSOLIDAÇÃO-4 (ver CLAUDE.md) -- UX de áudio em 2 passos ----------
//
// O <select> técnico acima (FIELD_AUDIO_ORIGIN_UI_META, com "Sem áudio"
// incluído) continua existindo -- ele é o motor por baixo (mesma
// disciplina de "não alterar o motor de áudio"), só deixa de ser
// mostrado diretamente. `FIELD_AUDIO_METHOD_UI_META` é a lista de
// MÉTODOS que aparecem no picker do "+ Adicionar áudio"/"Substituir" --
// nunca inclui "Sem áudio" (isso é o botão "Remover", não um método de
// adicionar). Ordem = a do mockup aprovado (Seção 27): grátis primeiro
// (Enviar arquivo/Usar link), Premium depois (Texto para voz/Gravar) --
// mesmo padrão de entitlement já usado pelo Card Type selector
// (cardTypeUIMetaForEntitlement, shared/admin-flashcards.js): esconder
// a opção não-permitida da lista, nunca mostrá-la cinza/travada.
const FIELD_AUDIO_METHOD_UI_META = [
  { value: 'upload', labelKey: 'fieldEditor.audio.method.upload' },
  { value: 'url', labelKey: 'fieldEditor.audio.method.url' },
  { value: 'tts', labelKey: 'fieldEditor.audio.method.tts' },
  { value: 'recording', labelKey: 'fieldEditor.audio.method.recording' },
];

// Locale de síntese (audio.language) -- eixo DELIBERADAMENTE independente
// de Field.lang (idioma pedagógico), nunca derivado automaticamente (ver
// contrato da Fase 7b em shared/flashcard-model.js) -- só usado aqui pra
// SUGERIR um valor inicial no `<select>`, nunca gravado sozinho.
const TTS_LANGUAGE_UI_OPTIONS = [
  { value: '', labelKey: 'fieldEditor.audio.ttsLang.choose' },
  { value: 'fr-FR', labelKey: 'fieldEditor.audio.ttsLang.fr' },
  { value: 'zh-CN', labelKey: 'fieldEditor.audio.ttsLang.zh' },
  { value: 'pt-BR', labelKey: 'fieldEditor.audio.ttsLang.pt' },
];
// Melhoria 3 (2026-10-26): o idioma de Field do estudado ('fr', 'zh', 'pt') vira o locale do registro (languages/registry.json
// `locale`: fr-FR, zh-CN, pt-BR); 'zh-pinyin' segue o zh; um locale que já é opção do menu ('pt-BR') fica como está.
function suggestedTtsLanguageForFieldLang(lang){
  const base = lang === 'zh-pinyin' ? 'zh' : lang;
  const locale = (typeof LanguageRegistry !== 'undefined' && LanguageRegistry.localeOfFieldLang) ? LanguageRegistry.localeOfFieldLang(base) : null;
  const known = (v) => TTS_LANGUAGE_UI_OPTIONS.some(o => o.value && o.value === v);
  if (locale && known(locale)) return locale;
  if (known(lang)) return lang;
  return '';
}
const TTS_RATE_UI_OPTIONS = [
  { value: '0.8', labelKey: 'fieldEditor.audio.rate.slow' },
  { value: '1', labelKey: 'fieldEditor.audio.rate.normal' },
  { value: '1.2', labelKey: 'fieldEditor.audio.rate.fast' },
];

// ---------- Fase 7g (gravação de áudio por Field, ver CLAUDE.md) ----------
//
// Texto de status mostrado dentro do painel de gravação -- reflete o
// `status` da máquina de estados PURA (shared/flashcard-field-audio-
// recorder.js), nunca um estado próprio duplicado aqui. `recState` pode
// ser `null`/ausente na 1ª renderização antes do recorder existir --
// cai no mesmo texto de "idle".
function fieldAudioRecordingStatusLabel(recState){
  const status = (recState && recState.status) || 'idle';
  if (status === 'requesting_permission') return t('fieldEditor.audio.rec.requesting');
  if (status === 'recording') return t('fieldEditor.audio.rec.recording');
  if (status === 'stopping') return t('fieldEditor.audio.rec.stopping');
  if (status === 'uploading') return t('fieldEditor.audio.rec.uploading');
  if (status === 'ready') return t('fieldEditor.audio.rec.ready');
  if (status === 'error') return (recState && recState.errorMessage) || t('fieldEditor.audio.rec.error');
  return t('fieldEditor.audio.rec.idle');
}

// ---------- Fase 7h.2 (fechamento/auditoria da UI de áudio por Field, ver
// CLAUDE.md) -- registro por Field pra guarda de "geração" contra corrida
// entre origens, SOBREVIVE a re-renders ----------
//
// Achado real desta auditoria: upload/TTS/gravação já se protegiam contra
// uma resposta chegar DEPOIS que o bloco inteiro foi destruído
// (`!block.isConnected`, re-render estrutural), e o TTS já se protegia
// contra a PRÓPRIA config mudar em voo (myKey/currentKey, dentro de
// wireFieldAudioBlockFor) -- mas nenhum dos 3 verificava se OUTRA ORIGEM já
// tinha assumido field.audio enquanto eles estavam em voo. Trocar de
// origem (ex: TTS -> Upload) só alterna qual painel aparece via
// style.display -- nunca cancela a operação assíncrona da origem anterior.
// Cenário real sem este guard: iniciar geração de TTS, trocar pra Upload
// antes dela terminar, subir um arquivo com sucesso (field.audio=upload) --
// quando a resposta do TTS chegasse depois, ela sobrescreveria o upload
// recém-aplicado, silenciosamente.
//
// Por que um REGISTRO por fieldId, não uma variável local dentro de
// wireFieldAudioBlockFor: uma operação de áudio bem-sucedida (TTS/upload/
// gravação) já dispara `onChange('structure', fieldId)`, que RE-RENDERIZA
// A CAIXA INTEIRA (refreshNativeFieldsBox/refreshNativeCardTypeBox) --
// inclusive Fields QUE NÃO MUDARAM. Isso recria `wireFieldAudioBlockFor`
// (e portanto qualquer variável local) do ZERO pra TODO Field da caixa.
// Uma gravação real iniciada ANTES desse re-render (Fase 7g: o MediaRecorder
// sobrevive a re-renders via FIELD_AUDIO_RECORDER_REGISTRY, de propósito)
// continuaria rodando -- e seu `onReady`, ao finalmente disparar, chamaria
// o closure NOVO (pós-re-render), cujo contador reiniciaria em 0/null,
// nunca detectando que a gravação era de uma "geração" anterior já
// superada. Corrigido com um registro module-level, no MESMO espírito de
// FIELD_AUDIO_RECORDER_REGISTRY (Fase 7g) -- persiste através de qualquer
// número de re-renders, só é limpo quando o Field é removido de verdade
// (ver wireFieldEditorList, [data-field-remove], abaixo).
const FIELD_AUDIO_OP_GENERATION_REGISTRY = {};
const FIELD_AUDIO_PENDING_RECORDING_REGISTRY = {};
function beginFieldAudioOp(fieldId){
  FIELD_AUDIO_OP_GENERATION_REGISTRY[fieldId] = (FIELD_AUDIO_OP_GENERATION_REGISTRY[fieldId] || 0) + 1;
  return FIELD_AUDIO_OP_GENERATION_REGISTRY[fieldId];
}
function currentFieldAudioOpGeneration(fieldId){
  return FIELD_AUDIO_OP_GENERATION_REGISTRY[fieldId] || 0;
}
function clearFieldAudioOpGeneration(fieldId){
  delete FIELD_AUDIO_OP_GENERATION_REGISTRY[fieldId];
  delete FIELD_AUDIO_PENDING_RECORDING_REGISTRY[fieldId];
}

// Render puro -- nunca side-effect (mesmo I/O de rede que o Gerar áudio
// dispara vive só em wireFieldAudioBlockFor, abaixo). `resolveFieldAudioUrl`/
// `FIELD_AUDIO_UPLOAD_MIME_TYPES` vêm de shared/flashcard-model.js
// (carregado antes deste arquivo, ver "Depende de" no topo) -- checados
// defensivamente (`typeof ... !== 'undefined'`) só pra este arquivo nunca
// quebrar sozinho se algum dia for carregado fora de ordem num teste.
//
// CONSOLIDAÇÃO-4 (ver CLAUDE.md) -- UX em 2 passos, motor intocado:
// o bloco sempre nasce no estado "summary" (resumo -- toca/substitui/
// remove, ou "Sem áudio" + "+ Adicionar áudio"). Escolher "Adicionar"/
// "Substituir" revela o PICKER de método (Enviar arquivo/Usar link/
// Texto para voz/Gravar, filtrado por entitlement); escolher um método
// seleciona o <select> técnico (agora escondido) e revela só O PAINEL
// daquele método -- os 4 painéis por baixo (url/upload/tts/recording)
// são BYTE A BYTE os mesmos elementos/ids/data-attributes de antes desta
// fase, nunca reescritos -- só passaram a viver dentro de um wrapper
// que a UI de 2 passos controla. Nenhuma mudança na lógica que decide
// QUAL painel corresponde à origem atual (showUrl/showUpload/etc.),
// só em QUANDO o conjunto inteiro fica visível.
function renderFieldAudioBlockHTML(field, opts){
  opts = opts || {};
  const namePrefix = opts.namePrefix || 'field-editor';
  const audio = field.audio || null;
  const originValue = audio ? audio.type : 'none';
  // CONSOLIDAÇÃO-1 (ver CLAUDE.md) -- matriz Free/Premium aprovada: Free só
  // vê Sem áudio/URL/Upload; TTS/Gravação ficam atrás de Premium. Filtro
  // puramente de UI (quais métodos o picker oferece), nunca reescreve o
  // motor de áudio (Fase 7e/7f/7g intocadas). A origem JÁ SALVA de um Field
  // continua sempre incluída na lista mesmo se não estiver mais permitida
  // (ex: conta que foi Premium e criou um TTS, depois voltou pra Free) --
  // nunca esconde/perde um dado já existente, só limita o que pode ser
  // ESCOLHIDO de novo. `opts.allowedAudioOrigins` ausente = sem restrição
  // (professora/admin, sempre; aluna Premium).
  const allowedOrigins = Array.isArray(opts.allowedAudioOrigins) ? opts.allowedAudioOrigins : null;
  const originMeta = allowedOrigins
    ? FIELD_AUDIO_ORIGIN_UI_META.filter(o => allowedOrigins.includes(o.value) || o.value === originValue)
    : FIELD_AUDIO_ORIGIN_UI_META;
  const pickableMethods = allowedOrigins
    ? FIELD_AUDIO_METHOD_UI_META.filter(m => allowedOrigins.includes(m.value) || m.value === originValue)
    : FIELD_AUDIO_METHOD_UI_META;
  const resolvedUrl = (typeof resolveFieldAudioUrl === 'function') ? resolveFieldAudioUrl(audio) : null;
  const statusText = fieldAudioIndicatorText(audio);
  const acceptAttr = (typeof FIELD_AUDIO_UPLOAD_MIME_TYPES !== 'undefined') ? FIELD_AUDIO_UPLOAD_MIME_TYPES.join(',') : 'audio/*';

  const canGenerate = !!(opts.noteId) && typeof opts.ttsFn === 'function';
  const ttsAudio = (audio && audio.type === 'tts') ? audio : null;
  const ttsText = (ttsAudio && typeof ttsAudio.text === 'string' && ttsAudio.text) ? ttsAudio.text : (field.content.value || '');
  const ttsLanguage = (ttsAudio && ttsAudio.language) || suggestedTtsLanguageForFieldLang(field.lang);
  const ttsVoiceId = (ttsAudio && ttsAudio.voiceId) || '';
  const ttsRate = (ttsAudio && ttsAudio.rate !== null && ttsAudio.rate !== undefined) ? String(ttsAudio.rate) : '1';
  const generateLabel = (ttsAudio && ttsAudio.generatedUrl) ? t('fieldEditor.audio.regenerate') : t('fieldEditor.audio.generate');

  const showUrl = originValue === 'url';
  const showUpload = originValue === 'upload' || originValue === 'none';
  const showTts = originValue === 'tts';
  const showRecording = originValue === 'recording';
  const recordingAudio = (audio && audio.type === 'recording') ? audio : null;
  const urlAudio = (audio && audio.type === 'url') ? audio : null;

  return `
    <div class="field-audio-block" data-field-audio-field="${field.id}" data-field-audio-ui-state="summary">
      <span class="section-label field-audio-title">${t('fieldEditor.audio.title')}</span>

      <div class="field-audio-summary" data-field-audio-summary="${field.id}">
        ${resolvedUrl ? `<audio controls preload="none" src="${escapeHTML(resolvedUrl)}"></audio>` : ''}
        <p class="profile-edit-hint field-audio-status">${escapeHTML(statusText || t('fieldEditor.audio.noAudio'))}</p>
        <div class="field-audio-actions">
          ${audio ? `
            <button type="button" class="btn btn-secondary" data-field-audio-replace="${field.id}">${t('fieldEditor.audio.replace')}</button>
            <button type="button" class="admin-select-link" data-field-audio-remove="${field.id}">${t('fieldEditor.audio.remove')}</button>
          ` : `
            <button type="button" class="btn btn-secondary" data-field-audio-add="${field.id}">${t('fieldEditor.audio.add')}</button>
          `}
        </div>
      </div>

      <div data-field-audio-picker="${field.id}" style="display:none;">
        <p class="profile-edit-hint" style="margin:0 0 6px;">${t('fieldEditor.audio.pickerQuestion')}</p>
        <div style="display:flex; flex-direction:column; gap:6px; align-items:stretch;">
          ${pickableMethods.map(m => `<button type="button" class="btn btn-secondary" style="text-align:left;" data-field-audio-pick="${m.value}">${t(m.labelKey)}</button>`).join('')}
        </div>
        <button type="button" class="admin-select-link" data-field-audio-picker-cancel="${field.id}" style="margin-top:8px;">${t('fieldEditor.audio.cancel')}</button>
      </div>

      <select id="${namePrefix}-audio-origin-${field.id}" class="profile-edit-input" data-field-audio-origin="${field.id}" style="display:none;" aria-hidden="true" tabindex="-1">
        ${originMeta.map(o => `<option value="${o.value}" ${originValue === o.value ? 'selected' : ''}>${t(o.labelKey)}</option>`).join('')}
      </select>

      <div data-field-audio-method-panel="${field.id}" style="display:none;">
        <button type="button" class="admin-select-link" data-field-audio-panel-back="${field.id}" style="margin-bottom:8px;">${t('fieldEditor.audio.back')}</button>

        <div data-field-audio-panel-url="${field.id}" style="${showUrl ? '' : 'display:none;'}">
          <label class="profile-edit-label" for="${namePrefix}-audio-url-${field.id}">${t('fieldEditor.audio.urlLabel')}</label>
          <input type="url" id="${namePrefix}-audio-url-${field.id}" class="profile-edit-input" placeholder="${t('fieldEditor.audio.urlPlaceholder')}" value="${escapeHTML((urlAudio && urlAudio.url) || '')}" data-field-audio-url-input="${field.id}">
          <button type="button" class="btn btn-secondary" style="margin-top:6px;" data-field-audio-url-apply="${field.id}">${t('fieldEditor.audio.urlApply')}</button>
        </div>

        <div data-field-audio-panel-upload="${field.id}" style="${showUpload ? '' : 'display:none;'}">
          <input type="file" accept="${acceptAttr}" data-field-audio-file="${field.id}">
          <p class="profile-edit-hint" data-field-audio-upload-status="${field.id}" style="margin:6px 0 0;"></p>
        </div>

        <div data-field-audio-panel-tts="${field.id}" style="${showTts ? '' : 'display:none;'}">
          ${canGenerate ? `
            <label class="profile-edit-label" for="${namePrefix}-audio-tts-text-${field.id}">${t('fieldEditor.audio.ttsText')}</label>
            <textarea id="${namePrefix}-audio-tts-text-${field.id}" class="profile-edit-input profile-edit-textarea" rows="2" data-field-audio-tts-text="${field.id}">${escapeHTML(ttsText)}</textarea>
            <label class="profile-edit-label" for="${namePrefix}-audio-tts-lang-${field.id}">${t('fieldEditor.audio.ttsLangLabel')}</label>
            <select id="${namePrefix}-audio-tts-lang-${field.id}" class="profile-edit-input" data-field-audio-tts-lang="${field.id}">
              ${TTS_LANGUAGE_UI_OPTIONS.map(o => `<option value="${o.value}" ${ttsLanguage === o.value ? 'selected' : ''}>${t(o.labelKey)}</option>`).join('')}
            </select>
            <label class="profile-edit-label" for="${namePrefix}-audio-tts-voice-${field.id}">${t('fieldEditor.audio.ttsVoice')}</label>
            <input type="text" id="${namePrefix}-audio-tts-voice-${field.id}" class="profile-edit-input" placeholder="${t('fieldEditor.audio.ttsVoicePlaceholder')}" value="${escapeHTML(ttsVoiceId)}" data-field-audio-tts-voice="${field.id}">
            <label class="profile-edit-label" for="${namePrefix}-audio-tts-rate-${field.id}">${t('fieldEditor.audio.ttsRate')}</label>
            <select id="${namePrefix}-audio-tts-rate-${field.id}" class="profile-edit-input" data-field-audio-tts-rate="${field.id}">
              ${TTS_RATE_UI_OPTIONS.map(o => `<option value="${o.value}" ${ttsRate === o.value ? 'selected' : ''}>${t(o.labelKey)}</option>`).join('')}
            </select>
            <button type="button" class="btn btn-secondary" style="margin-top:6px;" data-field-audio-tts-generate="${field.id}">${generateLabel}</button>
            <p class="profile-edit-field-error" data-field-audio-tts-stale="${field.id}" style="margin:4px 0 0; display:none;"></p>
            <p class="profile-edit-hint" data-field-audio-tts-msg="${field.id}" style="margin:4px 0 0;"></p>
          ` : `<p class="profile-edit-hint">${t('fieldEditor.audio.saveFirst')}</p>`}
        </div>

        <div data-field-audio-panel-recording="${field.id}" style="${showRecording ? '' : 'display:none;'}">
          <p class="profile-edit-hint" data-field-audio-record-status="${field.id}" style="margin:0 0 6px;">${escapeHTML(fieldAudioRecordingStatusLabel(null))}</p>
          <button type="button" class="btn btn-secondary" data-field-audio-record-start="${field.id}">${recordingAudio ? t('fieldEditor.audio.rerecord') : t('fieldEditor.audio.record')}</button>
          <button type="button" class="btn btn-secondary" data-field-audio-record-stop="${field.id}" style="display:none;">${t('fieldEditor.audio.stop')}</button>
          <button type="button" class="admin-select-link" data-field-audio-record-cancel="${field.id}" style="display:none;">${t('fieldEditor.audio.cancel')}</button>
          ${recordingAudio && recordingAudio.durationMs != null ? `<p class="profile-edit-hint" style="margin:4px 0 0;">${t('fieldEditor.audio.duration', { s: Math.round(recordingAudio.durationMs / 1000) })}</p>` : ''}
        </div>
      </div>

      <p class="profile-edit-field-error" data-field-audio-error="${field.id}"></p>
    </div>
  `;
}

// Liga o bloco de áudio de UM Field (identificado por `fieldId`) dentro
// de `container` -- chamada tanto pelo wiring genérico
// (wireFieldEditorList, abaixo) quanto direto pelo editor de Cloze
// (shared/flashcard-cloze-editor.js, pro Field de frase, que nunca passa
// por wireFieldEditorList). `opts.uploadFn`/`opts.deleteFn` (Seção 7 --
// "mesma infraestrutura pros dois editores") vêm de quem integra
// (shared/admin-flashcards.js -> uploadFlashcardMedia/deleteFlashcardMedia;
// shared/my-flashcards.js -> uploadOwnFlashcardMedia/deleteOwnFlashcardMedia).
function wireFieldAudioBlockFor(container, editorState, fieldId, onChange, opts){
  opts = opts || {};
  const block = container.querySelector(`[data-field-audio-field="${fieldId}"]`);
  if (!block) return;
  const fileInput = block.querySelector('[data-field-audio-file]');
  const errorEl = block.querySelector('[data-field-audio-error]');
  const uploadStatusEl = block.querySelector('[data-field-audio-upload-status]');
  const removeBtn = block.querySelector('[data-field-audio-remove]');
  const originSelect = block.querySelector('[data-field-audio-origin]');
  const urlPanel = block.querySelector('[data-field-audio-panel-url]');
  const uploadPanel = block.querySelector('[data-field-audio-panel-upload]');
  const ttsPanel = block.querySelector('[data-field-audio-panel-tts]');
  const recordingPanel = block.querySelector('[data-field-audio-panel-recording]');

  // Fase 7h.2 -- helpers locais que delegam pro registro module-level
  // (declarado acima, ver comentário completo lá sobre por que precisa
  // sobreviver a re-renders). `beginAudioOp()` é só um atalho pra não
  // repetir `fieldId` em toda chamada dentro deste wiring.
  function beginAudioOp(){ return beginFieldAudioOp(fieldId); }

  // ---------- CONSOLIDAÇÃO-4 (ver CLAUDE.md) -- estado de UI em 2 passos ----------
  //
  // Puramente de apresentação -- nunca toca editorState/field.audio (só o
  // clique explícito em "+ Adicionar"/método/"Remover"/os corredores
  // técnicos abaixo, todos intocados por esta fase, fazem isso). Vive só
  // no DOM (data-field-audio-ui-state), então uma troca de "summary" pra
  // "picker" pra "panel" nunca dispara re-render nem perde o que a
  // pessoa já tinha digitado em outro campo do mesmo Field (mesma
  // disciplina de "nunca re-renderizar o form inteiro" já travada desde a
  // UX-fix 5/Fase 6D.3). Volta pra "summary" sozinho sempre que um
  // corredor conclui com sucesso, porque sucesso já dispara
  // onChange('structure', fieldId) -> refreshNativeFieldsBox/
  // refreshNativeCardTypeBox -> RE-RENDER COMPLETO do bloco, que sempre
  // nasce em "summary" de novo (ver renderFieldAudioBlockHTML acima).
  const summaryEl = block.querySelector('[data-field-audio-summary]');
  const pickerEl = block.querySelector('[data-field-audio-picker]');
  const methodPanelEl = block.querySelector('[data-field-audio-method-panel]');
  const addBtn = block.querySelector('[data-field-audio-add]');
  const replaceBtn = block.querySelector('[data-field-audio-replace]');
  const pickerCancelBtn = block.querySelector('[data-field-audio-picker-cancel]');
  const panelBackBtn = block.querySelector('[data-field-audio-panel-back]');
  const pickButtons = block.querySelectorAll('[data-field-audio-pick]');

  function setAudioUiState(state){
    block.dataset.fieldAudioUiState = state;
    if (summaryEl) summaryEl.style.display = (state === 'summary') ? '' : 'none';
    if (pickerEl) pickerEl.style.display = (state === 'picker') ? '' : 'none';
    if (methodPanelEl) methodPanelEl.style.display = (state === 'panel') ? '' : 'none';
    // Nenhuma transição de UI (avançar pro picker, escolher um método,
    // voltar, cancelar) deve deixar uma mensagem de erro de uma tentativa
    // ANTERIOR (upload/URL/TTS) visível sobre o painel novo -- nunca
    // mutação de field.audio, só limpeza de texto transitório.
    if (errorEl) errorEl.textContent = '';
  }

  if (addBtn) addBtn.addEventListener('click', () => setAudioUiState('picker'));
  if (replaceBtn) replaceBtn.addEventListener('click', () => setAudioUiState('picker'));
  if (pickerCancelBtn) pickerCancelBtn.addEventListener('click', () => setAudioUiState('summary'));
  if (panelBackBtn) panelBackBtn.addEventListener('click', () => setAudioUiState('summary'));

  pickButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const method = btn.dataset.fieldAudioPick;
      // Reaproveita 100% o <select> técnico + seu listener de 'change'
      // (definido logo abaixo, intocado por esta fase) pra decidir qual
      // painel mostrar e pra invalidar (beginAudioOp) qualquer operação
      // de outra origem ainda em voo -- nunca uma segunda implementação
      // da mesma lógica.
      if (originSelect){
        originSelect.value = method;
        originSelect.dispatchEvent(new Event('change'));
      }
      setAudioUiState('panel');
    });
  });

  // Trocar de ORIGEM no `<select>` NUNCA sobrescreve field.audio sozinho
  // (decisão travada na auditoria da Fase 7c, item D5) -- exceto
  // escolher "Sem áudio" explicitamente, que é a ÚNICA outra forma
  // (além do botão "Remover áudio") de limpar a referência antes de
  // existir um ativo concreto novo. Trocar pra 'url'/'upload'/'tts'/
  // 'recording' só alterna QUAL PAINEL aparece (mutação de DOM local,
  // nunca re-render da caixa inteira -- mesma disciplina de "nunca perder
  // o que a pessoa já digitou" já usada em todo o resto deste arquivo).
  if (originSelect){
    originSelect.addEventListener('change', () => {
      beginAudioOp(); // Fase 7h.2 -- trocar de origem invalida qualquer operação da origem anterior ainda em voo.
      const val = originSelect.value;
      if (urlPanel) urlPanel.style.display = (val === 'url') ? '' : 'none';
      if (uploadPanel) uploadPanel.style.display = (val === 'upload' || val === 'none') ? '' : 'none';
      if (ttsPanel) ttsPanel.style.display = (val === 'tts') ? '' : 'none';
      if (recordingPanel) recordingPanel.style.display = (val === 'recording') ? '' : 'none';
      if (val === 'none'){
        updateFieldInEditorState(editorState, fieldId, { audio: null });
        if (onChange) onChange('structure', fieldId);
      }
    });
  }

  // ---------- Fase 7h.1 (UI completa de áudio por Field, ver CLAUDE.md) --
  // "URL externa" ----------
  //
  // Sem chamada de rede -- valida (validateFieldAudioUrl, shared/
  // flashcard-model.js: exige https://, rejeita esquemas perigosos como
  // javascript:/data:/file:) e grava direto. Nunca dispara sozinho ao
  // digitar/colar -- só no clique explícito em "Usar este link" (mesma
  // disciplina de "gravar só numa ação explícita" já usada por upload/TTS/
  // gravação). Falha de validação nunca toca `field.audio` -- o áudio já
  // existente (se havia) permanece intacto.
  const urlApplyBtn = block.querySelector('[data-field-audio-url-apply]');
  const urlInput = block.querySelector('[data-field-audio-url-input]');
  if (urlApplyBtn && urlInput){
    urlApplyBtn.addEventListener('click', () => {
      beginAudioOp(); // Fase 7h.2 -- aplicar uma URL invalida qualquer operação de outra origem ainda em voo.
      if (errorEl) errorEl.textContent = '';
      const v = (typeof validateFieldAudioUrl === 'function')
        ? validateFieldAudioUrl(urlInput.value)
        : { ok: false, error: t('fieldEditor.audio.err.urlValidatorMissing') };
      if (!v.ok){
        if (errorEl) errorEl.textContent = v.error;
        return;
      }
      updateFieldInEditorState(editorState, fieldId, { audio: { type: 'url', url: v.url } });
      if (onChange) onChange('structure', fieldId);
    });
  }

  if (fileInput){
    fileInput.addEventListener('change', async () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      if (errorEl) errorEl.textContent = '';
      // Validação client-side ANTES de qualquer chamada de rede (Seção 4) --
      // uploadFn() valida de novo do lado do dado (mesma disciplina de
      // duas camadas já usada em toda a feature), mas checar aqui primeiro
      // evita gastar uma chamada de Storage num arquivo já sabidamente
      // inválido.
      if (typeof validateFieldAudioUploadFile === 'function'){
        const v = validateFieldAudioUploadFile(file);
        if (!v.ok){
          if (errorEl) errorEl.textContent = v.error;
          fileInput.value = '';
          return;
        }
      }
      if (typeof opts.uploadFn !== 'function'){
        if (errorEl) errorEl.textContent = t('fieldEditor.audio.err.uploadUnavailable');
        return;
      }
      // Fase 7h.2 -- captura a "geração" desta tentativa ANTES de subir de
      // verdade (ver comentário de FIELD_AUDIO_OP_GENERATION_REGISTRY
      // acima): se outra origem (TTS/gravação/URL/"Sem áudio") produzir um
      // resultado
      // enquanto este upload ainda está em voo, o resultado deste upload é
      // descartado ao voltar, nunca sobrescreve um field.audio mais recente.
      const myGeneration = beginAudioOp();
      fileInput.disabled = true;
      if (uploadStatusEl) uploadStatusEl.textContent = t('fieldEditor.audio.uploading');
      const up = await opts.uploadFn(file, 'audio', fieldId);
      // Seção 8 (relatório da fase) -- guarda contra o container ter sido
      // removido do DOM enquanto o upload estava em voo (ex: a professora
      // cancelou a edição/trocou de Card Type antes do upload terminar) --
      // nunca mutar um editorState que a tela já abandonou, nunca tocar um
      // elemento desconectado.
      if (!block.isConnected) return;
      fileInput.disabled = false;
      fileInput.value = '';
      if (!up.ok){
        if (errorEl) errorEl.textContent = up.error || t('fieldEditor.audio.err.uploadFailed');
        if (uploadStatusEl) uploadStatusEl.textContent = '';
        return; // Seção 2/9 -- upload falhou: o áudio anterior (se havia) permanece intacto, nada é sobrescrito.
      }
      // Seção 14 -- rastreia o upload recém-concluído NESTA sessão de
      // edição, pra a tela de integração poder compensar (best-effort
      // delete) se a gravação da Note falhar logo em seguida -- ver
      // shared/admin-flashcards.js/shared/my-flashcards.js, handlers de
      // submit/salvar, que leem editorState.__freshMediaUploads. Rastreado
      // MESMO se o resultado for descartado abaixo (a corrida de origem) --
      // o objeto foi genuinamente criado no Storage, então continua
      // candidato à mesma compensação best-effort.
      editorState.__freshMediaUploads = editorState.__freshMediaUploads || [];
      editorState.__freshMediaUploads.push({ path: up.path, deleteFn: opts.deleteFn || null });
      if (myGeneration !== currentFieldAudioOpGeneration(fieldId)){
        // Outra origem já assumiu field.audio enquanto este upload estava
        // em voo (Fase 7h.2) -- descarta silenciosamente, nunca sobrescreve.
        if (uploadStatusEl) uploadStatusEl.textContent = t('fieldEditor.audio.discardedUpload');
        return;
      }
      // Só ATUALIZA field.audio depois do upload ter sucesso de verdade
      // (Seção 2/9) -- nunca antes.
      updateFieldInEditorState(editorState, fieldId, {
        audio: { type: 'upload', url: up.url, uploadedAt: new Date().toISOString(), mimeType: file.type || null },
      });
      if (onChange) onChange('structure', fieldId);
    });
  }

  // ---------- Fase 7f (TTS explícito por Field, implementação -- ver
  // CLAUDE.md) -- botão "Gerar/Regenerar áudio" ----------
  const ttsGenerateBtn = block.querySelector('[data-field-audio-tts-generate]');
  const ttsStaleEl = block.querySelector('[data-field-audio-tts-stale]');

  // ---------- Fase 7h.1 (UI completa de áudio por Field, ver CLAUDE.md) --
  // detecção de "desatualizado" reaproveitando isTtsAudioStale() (Fase 7f,
  // shared/flashcard-model.js) ----------
  //
  // "Desatualizado" é sempre CALCULADO (nunca um booleano persistido em
  // Field.audio -- regra já travada na Fase 7c/7f) comparando o
  // generationKey recém-derivado do ESTADO ATUAL do Field (`editorState`,
  // fonte de verdade -- nunca os inputs ainda não aplicados do próprio
  // painel de TTS) contra o já persistido em `audio.generationKey`. Como
  // `isTtsAudioStale()` é assíncrona (SHA-256 via Web Crypto), esta função
  // roda depois da renderização síncrona -- chamada 1x ao ligar o wiring
  // (equivalente ao estado no momento em que o bloco entrou na tela) e de
  // novo automaticamente sempre que uma mudança ESTRUTURAL reconstrói a
  // caixa inteira (add/remove Field, geração concluída, troca de origem
  // pra "Sem áudio") -- mesmo ciclo de vida de refreshNativeFieldsBox.
  // Nunca dispara nenhuma chamada de rede/geração sozinha -- só lê e
  // exibe; a ação de regenerar continua exigindo o clique explícito no
  // botão (mesmo com o rótulo/mensagem trocados aqui).
  async function refreshTtsStaleUi(){
    if (!ttsStaleEl || !block.isConnected) return;
    const currentField = (editorState.fields || []).find(f => f.id === fieldId);
    const audio = currentField && currentField.audio;
    const hasGenerated = !!(audio && audio.type === 'tts' && audio.generatedUrl);
    if (!hasGenerated || typeof isTtsAudioStale !== 'function'){
      ttsStaleEl.style.display = 'none';
      ttsStaleEl.textContent = '';
      return;
    }
    const stale = await isTtsAudioStale(currentField);
    if (!block.isConnected) return; // container abandonado enquanto o hash era calculado (mesmo guard já usado por upload/geração)
    if (stale){
      ttsStaleEl.style.display = '';
      ttsStaleEl.textContent = t('fieldEditor.audio.stale');
      if (ttsGenerateBtn) ttsGenerateBtn.textContent = t('fieldEditor.audio.generateAgain');
    } else {
      ttsStaleEl.style.display = 'none';
      ttsStaleEl.textContent = '';
    }
  }
  if (ttsPanel) refreshTtsStaleUi();

  if (ttsGenerateBtn){
    ttsGenerateBtn.addEventListener('click', async () => {
      const textEl = block.querySelector('[data-field-audio-tts-text]');
      const langEl = block.querySelector('[data-field-audio-tts-lang]');
      const voiceEl = block.querySelector('[data-field-audio-tts-voice]');
      const rateEl = block.querySelector('[data-field-audio-tts-rate]');
      const msgEl = block.querySelector('[data-field-audio-tts-msg]');
      const text = (textEl && textEl.value) || '';
      const language = (langEl && langEl.value) || '';
      const voiceId = (voiceEl && voiceEl.value.trim()) || null;
      const rate = rateEl ? Number(rateEl.value) : null;

      if (errorEl) errorEl.textContent = '';
      if (typeof validateTtsGenerationRequest === 'function'){
        const v = validateTtsGenerationRequest({ text, language });
        if (!v.ok){
          if (errorEl) errorEl.textContent = v.error;
          return;
        }
      }
      if (typeof opts.ttsFn !== 'function' || !opts.noteId){
        if (errorEl) errorEl.textContent = t('fieldEditor.audio.err.genUnavailable');
        return;
      }

      // Fase 7h.2 -- captura a "geração" desta tentativa (ver comentário
      // de FIELD_AUDIO_OP_GENERATION_REGISTRY acima): protege contra OUTRA
      // ORIGEM (upload/URL/gravação/"Sem áudio") assumir field.audio
      // enquanto esta geração ainda está em voo -- eixo diferente do
      // myKey/currentKey
      // logo abaixo, que só protege contra a PRÓPRIA config de TTS mudar.
      const myGeneration = beginAudioOp();

      // Concorrência (Seção 11 da auditoria da Fase 7f) -- calcula o
      // generationKey da config NO MOMENTO DO CLIQUE, antes de disparar a
      // requisição. Se a pessoa editar texto/idioma/voz/velocidade
      // enquanto a geração está em voo, a resposta que voltar é
      // comparada de novo contra a config ATUAL do formulário -- só
      // aplicada se ainda bater; senão é DESCARTADA silenciosamente
      // (nunca sobrescreve uma config mais nova com um resultado velho).
      const myKey = (typeof computeTtsGenerationKey === 'function')
        ? await computeTtsGenerationKey(text, language, voiceId, rate)
        : null;

      // Idempotência (Fase 7f -- implementação, Seções 2.8/6 da própria
      // especificação): se o Field JÁ tem um asset TTS gerado pra ESTA
      // MESMA config (mesmo generationKey), não gasta uma chamada de rede/
      // custo de provedor à toa -- reutiliza o asset já existente (o
      // `<audio>`/botão de tocar já reflete `field.audio.generatedUrl`,
      // sem precisar de nenhuma ação nova). Comparação 100% local (mesmo
      // hash já calculado acima pra `myKey`), sem tabela de cache global --
      // o "cache" é o próprio `field.audio` do Field, exatamente como a
      // especificação exige.
      const fieldBeforeGen = (editorState.fields || []).find(f => f.id === fieldId);
      const existingAudio = fieldBeforeGen && fieldBeforeGen.audio;
      if (existingAudio && existingAudio.type === 'tts' && existingAudio.generatedUrl
        && myKey !== null && existingAudio.generationKey === myKey){
        if (msgEl) msgEl.textContent = t('fieldEditor.audio.alreadyUpToDate');
        return;
      }

      ttsGenerateBtn.disabled = true;
      const originalLabel = ttsGenerateBtn.textContent;
      ttsGenerateBtn.textContent = t('fieldEditor.audio.generating');
      if (msgEl) msgEl.textContent = '';

      const res = await opts.ttsFn({ rowId: opts.noteId, fieldId, text, language, voiceId, rate });

      if (!block.isConnected) return; // guarda contra container abandonado enquanto a geração estava em voo (Seção 8, mesmo padrão do upload)

      ttsGenerateBtn.disabled = false;
      ttsGenerateBtn.textContent = originalLabel;

      if (!res.ok){
        if (errorEl) errorEl.textContent = res.error || t('fieldEditor.audio.err.genFailed');
        return; // falha nunca sobrescreve o áudio anterior (se havia) -- mesma regra do upload.
      }

      if (myGeneration !== currentFieldAudioOpGeneration(fieldId)){
        // Outra origem (upload/URL/gravação/"Sem áudio") já assumiu
        // field.audio enquanto esta geração estava em voo (Fase 7h.2) --
        // descarta o resultado silenciosamente, nunca sobrescreve o que já
        // é mais recente. O áudio devolvido continua salvo no Storage
        // (órfão, best-effort -- sem garbage collector nesta fase).
        if (msgEl) msgEl.textContent = t('fieldEditor.audio.discardedGen');
        return;
      }

      const stillCurrentText = (textEl && textEl.value) || '';
      const stillCurrentLanguage = (langEl && langEl.value) || '';
      const stillCurrentVoiceId = (voiceEl && voiceEl.value.trim()) || null;
      const stillCurrentRate = rateEl ? Number(rateEl.value) : null;
      const currentKey = (typeof computeTtsGenerationKey === 'function')
        ? await computeTtsGenerationKey(stillCurrentText, stillCurrentLanguage, stillCurrentVoiceId, stillCurrentRate)
        : myKey;
      if (myKey !== null && currentKey !== myKey){
        // A pessoa mudou a config enquanto a geração estava em voo --
        // resultado obsoleto, descartado (nunca aplicado). O áudio
        // devolvido ainda ficou salvo no Storage (órfão) -- best-effort,
        // mesma categoria já documentada pra remoção/substituição (sem
        // garbage collector nesta fase).
        if (msgEl) msgEl.textContent = t('fieldEditor.audio.configChanged');
        return;
      }

      // Só ATUALIZA field.audio depois da geração ter sucesso de verdade
      // (mesma regra 2/9 do upload) -- text:null quando o texto digitado
      // é idêntico ao texto de exibição do Field (sem override explícito,
      // ver ttsEffectiveText em shared/flashcard-model.js); um override
      // real só é gravado quando a pessoa de fato mudou o texto padrão.
      const currentField = (editorState.fields || []).find(f => f.id === fieldId);
      const currentFieldText = (currentField && currentField.content && currentField.content.value) || '';
      const override = (text !== currentFieldText) ? text : null;
      editorState.__freshMediaUploads = editorState.__freshMediaUploads || [];
      editorState.__freshMediaUploads.push({ path: res.path, deleteFn: opts.deleteFn || null });
      // storagePath (Decisão 4, ver CLAUDE.md/shared/flashcard-model.js) --
      // a IDENTIDADE persistente do asset no bucket (res.path, o mesmo
      // valor já rastreado em __freshMediaUploads acima), gravada
      // SEPARADA de generatedUrl (a URL de acesso derivada/cacheada) --
      // nunca a única fonte de verdade, só a referência estável pra uma
      // futura rotina de limpeza/re-derivação de URL.
      updateFieldInEditorState(editorState, fieldId, {
        audio: {
          type: 'tts', text: override, language, voiceId, rate,
          generationKey: res.generationKey, generatedUrl: res.url, generatedAt: res.generatedAt,
          storagePath: res.path || null,
        },
      });
      if (onChange) onChange('structure', fieldId);
    });
  }

  // ---------- Fase 7g (gravação de áudio por Field, ver CLAUDE.md) ----------
  //
  // getOrCreateFieldAudioRecorder() REAPROVEITA a instância viva deste
  // Field entre re-renders (nunca cria uma nova a cada wire-up) -- sem
  // isso, um re-render disparado por OUTRO Field (add/remove campo em
  // qualquer lugar da mesma caixa) destruiria a referência ao
  // MediaRecorder/stream ativos enquanto este Field estivesse gravando,
  // vazando o microfone ligado sem nenhum jeito de pará-lo pela UI.
  // `onReady` só é chamado DEPOIS que a gravação já foi enviada ao
  // Storage com sucesso (mesma disciplina de upload/TTS -- nunca antes) --
  // é só aí que field.audio é atualizado.
  const recordStartBtn = block.querySelector('[data-field-audio-record-start]');
  const recordStopBtn = block.querySelector('[data-field-audio-record-stop]');
  const recordCancelBtn = block.querySelector('[data-field-audio-record-cancel]');
  const recordStatusEl = block.querySelector('[data-field-audio-record-status]');
  if (typeof getOrCreateFieldAudioRecorder === 'function' && (recordStartBtn || recordStopBtn || recordCancelBtn)){
    const recorder = getOrCreateFieldAudioRecorder(fieldId, {
      uploadFn: opts.uploadFn || null,
      deleteFn: opts.deleteFn || null,
      onReady: (result) => {
        // Guarda contra o container ter sido removido do DOM enquanto o
        // upload estava em voo (mesmo padrão já usado por upload/TTS) --
        // nunca muta um editorState que a tela já abandonou.
        if (!block.isConnected) return;
        editorState.__freshMediaUploads = editorState.__freshMediaUploads || [];
        editorState.__freshMediaUploads.push({ path: result.path, deleteFn: result.deleteFn || null });
        // Fase 7h.2 -- protege contra OUTRA ORIGEM (TTS/upload/URL/"Sem
        // áudio") ter assumido field.audio enquanto esta gravação (que
        // sobrevive a trocas de origem E a re-renders inteiros da caixa,
        // ver comentário de FIELD_AUDIO_OP_GENERATION_REGISTRY acima) ainda
        // estava em voo -- descarta silenciosamente, nunca sobrescreve. O
        // valor é lido do REGISTRO module-level (nunca uma variável local
        // deste closure) porque `onReady` pode disparar bem depois de um ou
        // mais re-renders estruturais terem recriado este wiring do zero.
        const pendingGen = FIELD_AUDIO_PENDING_RECORDING_REGISTRY[fieldId];
        if (pendingGen !== undefined && pendingGen !== currentFieldAudioOpGeneration(fieldId)) return;
        updateFieldInEditorState(editorState, fieldId, {
          audio: { type: 'recording', url: result.url, recordedAt: result.recordedAt, mimeType: result.mimeType, durationMs: result.durationMs, storagePath: result.path || null },
        });
        if (onChange) onChange('structure', fieldId);
      },
    });

    const applyRecorderUi = (recState) => {
      if (!block.isConnected) return;
      if (recordStatusEl) recordStatusEl.textContent = fieldAudioRecordingStatusLabel(recState);
      const status = (recState && recState.status) || 'idle';
      if (recordStartBtn){
        recordStartBtn.style.display = canStartFieldAudioRecording(status) ? '' : 'none';
        recordStartBtn.textContent = (status === 'ready' || status === 'error') ? t('fieldEditor.audio.rerecord') : t('fieldEditor.audio.record');
      }
      if (recordStopBtn) recordStopBtn.style.display = canStopFieldAudioRecording(status) ? '' : 'none';
      if (recordCancelBtn) recordCancelBtn.style.display = canCancelFieldAudioRecording(status) ? '' : 'none';
    };
    applyRecorderUi(recorder.getState());
    recorder.onStateChange(applyRecorderUi);

    if (recordStartBtn){
      recordStartBtn.addEventListener('click', () => {
        if (errorEl) errorEl.textContent = '';
        // Fase 7h.2 -- captura a "geração" desta tentativa de gravação NO
        // CLIQUE (não em onReady, que dispara bem depois, possivelmente
        // após a pessoa ter trocado de origem e voltado, e possivelmente
        // depois de um ou mais re-renders estruturais -- ver comentário de
        // FIELD_AUDIO_OP_GENERATION_REGISTRY acima). Gravada no REGISTRO
        // module-level, nunca numa variável local deste closure, porque
        // `onReady` (acima) pode rodar num closure diferente deste.
        FIELD_AUDIO_PENDING_RECORDING_REGISTRY[fieldId] = beginAudioOp();
        recorder.start();
      });
    }
    if (recordStopBtn) recordStopBtn.addEventListener('click', () => recorder.stop());
    if (recordCancelBtn) recordCancelBtn.addEventListener('click', () => recorder.cancel());
  }

  if (removeBtn){
    removeBtn.addEventListener('click', () => {
      beginAudioOp(); // Fase 7h.2 -- remoção explícita invalida qualquer operação de outra origem ainda em voo.
      // Seção 10 -- remoção EXPLÍCITA é só de REFERÊNCIA (field.audio =
      // null), NUNCA delete físico do objeto no Storage: um Field
      // clonado (cloneFieldIntoEditorState, Fase 6D.3) copia `audio` por
      // VALOR (mesma URL), então 2 Fields podem apontar pro mesmo
      // arquivo sem nenhuma contagem de referências -- deletar aqui
      // arriscaria quebrar o áudio do OUTRO Field clonado. O arquivo
      // órfão fica documentado no relatório desta fase (CLAUDE.md) como
      // candidato a uma rotina de limpeza futura, nunca apagado às cegas
      // agora ("nenhum garbage collector é necessário nesta fase").
      updateFieldInEditorState(editorState, fieldId, { audio: null });
      if (onChange) onChange('structure', fieldId);
    });
  }
}

// ---------- Validação básica (Fase 6D.3 -- só o Field, não o Card Type
// inteiro; validação de cardinalidade por tipo, como Múltipla Escolha,
// continua sendo trabalho de fase futura/do motor, nunca deste módulo) ----------
// Não é chamada por nenhum fluxo de submit nesta subfase (submit continua
// 100% legacy, ver shared/admin-flashcards.js/shared/my-flashcards.js) --
// existe pronta pra quando 6D.6+ precisar dela.
function isValidFieldState(field){
  if (!field || typeof field !== 'object') return false;
  if (typeof field.id !== 'string' || !field.id) return false;
  if (!field.content || typeof field.content.value !== 'string') return false;
  return true;
}

// ---------- Render ----------

// Renderiza UM Field -- textarea de conteúdo + select de idioma + um
// indicador textual (não editável) de áudio/imagem/pinyin já vinculados,
// se existirem. `opts.namePrefix` evita colisão de id quando o mesmo
// componente aparece 2x na mesma página (admin + my-flashcards).
// Imagem do campo: um link discreto ("🖼️ Imagem") que só abre o seletor
// de arquivo quando clicado. Com imagem: miniatura + Trocar / Remover.
// Sem uploadFn (ex.: Preview), mostra só a miniatura, sem botões.
function renderFieldImageBlockHTML(field, opts){
  opts = opts || {};
  const url = field.image && typeof field.image.url === 'string' ? field.image.url : '';
  const canUpload = typeof opts.uploadFn === 'function';
  if (!url && !canUpload) return '';
  return `
    <div class="field-image-block" data-field-image-field="${field.id}">
      ${url ? `<img class="field-image-thumb" src="${escapeHTML(url)}" alt="${escapeHTML(t('review.image.alt'))}">` : ''}
      ${canUpload ? `<div class="field-image-actions">
        <button type="button" class="field-image-link" data-field-image-pick>${escapeHTML(t(url ? 'review.image.change' : 'review.image.add'))}</button>
        ${url ? `<button type="button" class="field-image-link" data-field-image-remove>${escapeHTML(t('review.image.remove'))}</button>` : ''}
        <span class="field-image-status" data-field-image-status></span>
      </div>
      <input type="file" accept="${FIELD_IMAGE_UPLOAD_MIME_TYPES.join(',')}" data-field-image-input hidden>
      <p class="profile-edit-field-error" data-field-image-error></p>` : ''}
    </div>`;
}

function wireFieldImageBlockFor(block, editorState, fieldId, onChange, opts){
  opts = opts || {};
  const input = block.querySelector('[data-field-image-input]');
  const statusEl = block.querySelector('[data-field-image-status]');
  const errorEl = block.querySelector('[data-field-image-error]');
  block.querySelector('[data-field-image-pick]')?.addEventListener('click', () => input && input.click());
  block.querySelector('[data-field-image-remove]')?.addEventListener('click', () => {
    // Só tira a referência; nunca apaga o arquivo (pode ser de um campo clonado).
    updateFieldInEditorState(editorState, fieldId, { image: null });
    if (onChange) onChange('structure', fieldId);
  });
  input?.addEventListener('change', async () => {
    const file = input.files && input.files[0];
    if (!file) return;
    if (errorEl) errorEl.textContent = '';
    const v = validateFieldImageUploadFile(file);
    if (!v.ok){ if (errorEl) errorEl.textContent = v.error; input.value = ''; return; }
    if (typeof opts.uploadFn !== 'function') return;
    input.disabled = true;
    if (statusEl) statusEl.textContent = t('review.image.uploading');
    const up = await opts.uploadFn(file, 'image', fieldId);
    if (!block.isConnected) return;
    input.disabled = false;
    input.value = '';
    if (statusEl) statusEl.textContent = '';
    if (!up || !up.ok){
      if (errorEl) errorEl.textContent = (up && up.error) || t('review.image.uploadError');
      return; // a imagem anterior (se havia) continua
    }
    editorState.__freshMediaUploads = editorState.__freshMediaUploads || [];
    editorState.__freshMediaUploads.push({ path: up.path, deleteFn: opts.deleteFn || null });
    updateFieldInEditorState(editorState, fieldId, {
      image: { url: up.url, uploadedAt: new Date().toISOString(), mimeType: file.type || null },
    });
    if (onChange) onChange('structure', fieldId);
  });
}

function renderFieldEditorHTML(field, index, opts){
  opts = opts || {};
  const namePrefix = opts.namePrefix || 'field-editor';
  const removable = opts.removable !== false;
  const label = opts.label || t('fieldEditor.field.defaultLabel', { n: index + 1 });
  const contentValue = field.content && typeof field.content.value === 'string' ? field.content.value : '';
  // Fase 7e (ver CLAUDE.md) -- áudio saiu de `mediaNotes` (texto estático)
  // e virou o editor de verdade (renderFieldAudioBlockHTML, acima) --
  // imagem/pinyin continuam só indicador textual, ainda fora do escopo
  // desta subfase (Seção 8/19 -- só upload de ÁUDIO é implementado agora).
  const mediaNotes = [];
  if (field.pinyinFieldId) mediaNotes.push(t('fieldEditor.field.hasPinyin'));
  return `
    <div class="field-editor-row" data-field-editor data-field-id="${field.id}" data-field-index="${index}">
      <div class="field-editor-head">
        <span class="section-label field-editor-title">${escapeHTML(label)}</span>
        ${removable ? `<button type="button" class="admin-badge-delete-btn" data-field-remove="${field.id}" data-touch44 title="${t('fieldEditor.field.removeTitle')}">🗑</button>` : ''}
      </div>
      <label class="profile-edit-label" for="${namePrefix}-content-${field.id}">${t('fieldEditor.field.content')}</label>
      <textarea id="${namePrefix}-content-${field.id}" class="profile-edit-input profile-edit-textarea" rows="2" data-field-content="${field.id}">${escapeHTML(contentValue)}</textarea>
      <label class="profile-edit-label" for="${namePrefix}-lang-${field.id}">${t('fieldEditor.field.language')}</label>
      <select id="${namePrefix}-lang-${field.id}" class="profile-edit-input" data-field-lang="${field.id}">
        <option value="" ${!field.lang ? 'selected' : ''}>${t('fieldEditor.lang.notSet')}</option>
        ${FIELD_LANG_OPTIONS.map(o => `<option value="${o.value}" ${field.lang === o.value ? 'selected' : ''}>${t(o.labelKey)}</option>`).join('')}
      </select>
      ${renderFieldAudioBlockHTML(field, opts)}
      ${renderFieldImageBlockHTML(field, opts)}
      ${mediaNotes.length ? `<p class="profile-edit-hint" style="margin-top:6px;">${mediaNotes.join(' · ')}</p>` : ''}
    </div>
  `;
}

// Renderiza a lista completa de Fields de um editorState nativo + botão de
// "adicionar campo". Puramente descritivo -- wireFieldEditorList() precisa
// rodar depois de inserir este HTML no DOM pra mutação de verdade acontecer.
function renderFieldEditorListHTML(editorState, opts){
  opts = opts || {};
  const fields = editorState.fields || [];
  return `
    <div data-field-editor-list>
      ${fields.length ? fields.map((f, i) => renderFieldEditorHTML(f, i, opts)).join('') : `<p class="profile-edit-hint">${t('fieldEditor.list.empty')}</p>`}
    </div>
    ${opts.allowAdd !== false ? `<button type="button" class="admin-select-link" data-field-add data-touch44>${t('fieldEditor.list.add')}</button>` : ''}
  `;
}

// ---------- Mutadores puros (Field state -- nunca tocam CardInstance/FSRS/
// nunca chamam rede) ----------

// Fase 6D.8 -- os Fields que são satélite de pinyin de outro Field (alvo
// de ALGUM field.pinyinFieldId na mesma Note) nunca contam como candidato
// a "campo sem papel ainda" -- mesmo critério que contentFieldIndices()
// (motor, shared/flashcard-model.js) já usa pra nunca tratar um satélite
// de pinyin como um slot de conteúdo próprio. Achado real durante a Fase
// 6D.8: transitionToMultipleChoice()/transitionToTypeAnswer() (6D.4a/6D.4b)
// nunca excluíam o satélite ao escolher `unroled[cursor]` -- inofensivo
// enquanto nenhum estado convertido de legado carregava um satélite de
// pinyin antes de trocar de Card Type, mas quebrava de verdade nesse
// cenário real (ex: converter um Normal zh com front_pinyin, depois trocar
// pra "Digite a resposta" -- o Field de pinyin virava `answer` por engano,
// perdendo a tradução real). Corrigido aqui, reutilizado pelos 2
// transitionTo*, nunca duplicado.
function fieldIsPinyinSatellite(field, fields){
  return fields.some(f => f.pinyinFieldId === field.id);
}

// Idioma inicial de um campo novo (só um ponto de partida; a pessoa troca
// no seletor). Pedido da autora: o 1º campo começa no idioma estudado e o
// 2º em português. Pergunta (role 'prompt') = idioma estudado; resposta e
// opções erradas = português. Sem idioma conhecido do site, fica em branco.
function defaultLangForNewField(editorState, role){
  const studyLang = (typeof STUDY_LANG_FOR_APP_KEY !== 'undefined' && editorState) ? STUDY_LANG_FOR_APP_KEY[editorState.languageAppKey] : null;
  if (!studyLang) return null;
  // Lado da tradução = 1º idioma de site do curso no registro ('pt-BR' no fr e no zh; 'en' no pt).
  const reg = typeof LanguageRegistry !== 'undefined' && LanguageRegistry.baseTranslationLangOf;
  const transLang = (reg && LanguageRegistry.baseTranslationLangOf(editorState.languageAppKey)) || 'pt-BR';
  if (role === 'prompt') return studyLang;
  if (role === 'answer' || role === 'distractor') return transLang;
  const fields = (editorState.fields || []).filter(f => !fieldIsPinyinSatellite(f, editorState.fields));
  return fields.length === 0 ? studyLang : transLang;
}

// Cria um Field NOVO (id gerado por createFieldState, Fase 6D.1) e o
// adiciona ao FIM de editorState.fields. `fields` continua sendo só a
// ordem estrutural/editorial -- nunca interpretado como frente/verso por
// este módulo.
function addFieldToEditorState(editorState, overrides){
  const o = Object.assign({}, overrides || {});
  if (o.lang === undefined){
    const lang = defaultLangForNewField(editorState, o.role);
    if (lang) o.lang = lang;
  }
  const field = createFieldState(o);
  editorState.fields = editorState.fields.concat([field]);
  return field;
}

// Remove um Field pelo ID -- nunca por índice (índice não é identidade,
// restrição 4 da Fase 6D.3). Os Fields restantes preservam seus próprios
// ids/conteúdo/lang/role/audio/image/pinyinFieldId intactos.
function removeFieldFromEditorState(editorState, fieldId){
  editorState.fields = editorState.fields.filter(f => f.id !== fieldId);
}

// Atualiza SÓ os campos passados em `patch` de um Field já existente,
// casando por id -- NUNCA cria um Field novo, NUNCA gera um id novo pro
// Field editado. Campos de `patch` não mencionados (audio/image/role/
// pinyinFieldId quando o patch só mexe em content/lang, por exemplo)
// continuam exatamente como estavam -- é isso que garante que editar
// texto/idioma nunca apaga áudio/imagem/pinyinFieldId já vinculados
// (restrições 8/9/10 da Fase 6D.3).
function updateFieldInEditorState(editorState, fieldId, patch){
  editorState.fields = editorState.fields.map(f => {
    if (f.id !== fieldId) return f;
    const next = Object.assign({}, f, patch);
    if (patch && patch.content !== undefined) next.content = normalizeFieldContent(patch.content);
    return next;
  });
}

// Clonagem DELIBERADA de um Field -- o único caso em que um ID NOVO é
// esperado (restrição 4). Copia lang/role/content/audio/image do
// original, mas NUNCA copia pinyinFieldId -- um pinyinFieldId apontaria
// pro Field ORIGINAL, não faria sentido no clone (e criaria uma referência
// cruzada entre dois Fields que o usuário não pediu).
function cloneFieldIntoEditorState(editorState, fieldId){
  const original = (editorState.fields || []).find(f => f.id === fieldId);
  if (!original) return null;
  const clone = createFieldState({
    lang: original.lang,
    role: original.role,
    content: { value: original.content && typeof original.content.value === 'string' ? original.content.value : '' },
    audio: original.audio,
    image: original.image,
    pinyinFieldId: null,
  });
  editorState.fields = editorState.fields.concat([clone]);
  return clone;
}

// ---------- Wiring: liga o DOM (data-field-*) aos mutadores acima ----------
// `onChange(kind, fieldId)` é chamado depois de QUALQUER mutação --
// `kind` é 'content'/'lang'/'remove'/'add'. Quem integra decide o que
// fazer: mutação de texto/idioma não precisa de re-render (o próprio
// input/select já reflete a mudança, e re-renderizar apagaria o que a
// pessoa está digitando -- mesma disciplina de
// updateFlashcardsSelectionDependentUI(), ver "UX-fix 5" no CLAUDE.md);
// add/remove SIM precisam de re-render (a lista de linhas mudou).
// `opts` (novo, Fase 7e -- ver CLAUDE.md) é opcional, repassado pra
// wireFieldAudioBlockFor() (uploadFn/deleteFn) -- nenhum dos 4 wirings
// pré-existentes (content/lang/remove/add) precisou de `opts`, só o de
// áudio, adicionado ao final.
function wireFieldEditorList(container, editorState, onChange, opts){
  if (!container) return;
  container.querySelectorAll('[data-field-content]').forEach(el => {
    el.addEventListener('input', () => {
      updateFieldInEditorState(editorState, el.dataset.fieldContent, { content: { value: el.value } });
      if (onChange) onChange('content', el.dataset.fieldContent);
    });
  });
  container.querySelectorAll('[data-field-lang]').forEach(el => {
    el.addEventListener('change', () => {
      updateFieldInEditorState(editorState, el.dataset.fieldLang, { lang: el.value || null });
      if (onChange) onChange('lang', el.dataset.fieldLang);
    });
  });
  container.querySelectorAll('[data-field-remove]').forEach(el => {
    el.addEventListener('click', () => {
      const fieldId = el.dataset.fieldRemove;
      // Fase 7g -- libera (cancela + tira do registro) qualquer gravação
      // em andamento/pendente deste Field ANTES de removê-lo -- nunca
      // deixa um microfone ligado órfão referenciando um Field que não
      // existe mais no editorState.
      if (typeof releaseFieldAudioRecorder === 'function') releaseFieldAudioRecorder(fieldId);
      // Fase 7h.2 -- limpa também o registro de "geração" de áudio deste
      // Field (removido de verdade, nunca mais vai casar com nenhum
      // resultado tardio de qualquer origem).
      clearFieldAudioOpGeneration(fieldId);
      removeFieldFromEditorState(editorState, fieldId);
      if (onChange) onChange('remove', fieldId);
    });
  });
  const addBtn = container.querySelector('[data-field-add]');
  if (addBtn){
    addBtn.addEventListener('click', () => {
      const field = addFieldToEditorState(editorState, {});
      if (onChange) onChange('add', field.id);
    });
  }
  // Fase 7e -- liga o editor de áudio de CADA Field mostrado neste
  // container VIA renderFieldEditorHTML (escopado a `[data-field-editor]
  // [data-field-audio-field]`, de propósito -- o Field de FRASE do Cloze
  // tem seu próprio bloco de áudio, injetado direto por
  // renderClozeEditorHTML() FORA de qualquer `.field-editor-row`, e é
  // wireado explicitamente por wireClozeEditor(); sem este escopo, os
  // dois wirings casariam o MESMO bloco e duplicariam os listeners de
  // upload/remoção nele).
  container.querySelectorAll('[data-field-editor] [data-field-audio-field]').forEach(block => {
    wireFieldAudioBlockFor(container, editorState, block.dataset.fieldAudioField, onChange, opts);
  });
  container.querySelectorAll('[data-field-editor] [data-field-image-field]').forEach(block => {
    wireFieldImageBlockFor(block, editorState, block.dataset.fieldImageField, onChange, opts);
  });
}

// Helper de integração reutilizado pelos dois editores (admin/my-flashcards)
// -- re-renderiza SÓ a caixa de Fields nativos (nunca o form inteiro) e
// rewire, quando a MUDANÇA foi estrutural (add/remove, ou 'structure' --
// Fase 7e, emitido por um upload/remoção de áudio concluído); edição de
// texto/idioma já está refletida no próprio DOM sem precisar de nada
// extra. `boxEl` é o container que recebe renderFieldEditorListHTML();
// `opts` é repassado pra renderFieldEditorHTML (namePrefix/label/
// removable/allowAdd) E pra wireFieldEditorList (uploadFn/deleteFn,
// Fase 7e).
function refreshNativeFieldsBox(boxEl, editorState, opts){
  if (!boxEl) return;
  boxEl.innerHTML = renderFieldEditorListHTML(editorState, opts);
  wireFieldEditorList(boxEl, editorState, (kind) => {
    if (kind === 'add' || kind === 'remove' || kind === 'structure') refreshNativeFieldsBox(boxEl, editorState, opts);
  }, opts);
}
