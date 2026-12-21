// ---------- Public Deck (P3-P6, ver docs/public-decks-contrato-tecnico.md v6) ----------
//
// Public Deck NÃO é uma entidade nova: é um `decks` (kind='personal') com
// `is_public=true` + `public_id` opaco (migration 061). A URL é `#/deck/<public_id>`.
// O `public_id` NÃO autoriza nada: toda RPC revalida dono/kind/is_public/perfil.
//
// Esta tela NÃO tem renderer próprio. Ela lista as Notes públicas e abre cada uma
// pelo Preview (shared/flashcard-preview.js), que usa os MESMOS 4 renderers da
// Revisão (Normal/Múltipla escolha/Digite a resposta/Cloze), pelo mesmo motor
// (buildEngineCardsFromRow). Cloze passa pelo parser central; Reverse continua
// sendo 2 CardInstances da mesma Note.
//
// Política (decidida pela autora):
//   anônimo/Free: vê só metadado (nome, autor, ícone, cor, nº de Notes, data);
//   Premium (e o dono): abre o conteúdo; Premium (não dono) importa.
//   Free NÃO importa (nem parcialmente; o corte dos 20 não vale para Public Deck).
//
// Mídia: as URLs entregues pela RPC de conteúdo são as do bucket `flashcard-media`
// (leitura pública, nome com sufixo aleatório) e só chegam a quem pode abrir o conteúdo.
// RISCO CONHECIDO (docs v6 §mídia): o caminho contém o auth.uid() do dono. Endurecimento
// proposto (não implementado): Edge Function de proxy que serve a mídia por public_id.

const PUBLIC_DECK_ICONS = {
  book: '📘', chat: '💬', globe: '🌍', star: '⭐', food: '🍽️', travel: '✈️',
  work: '💼', school: '🎓', music: '🎵', heart: '❤️', pencil: '✏️', lightbulb: '💡',
};
const PUBLIC_DECK_COLORS = {
  red: '#D62619', orange: '#E07B1F', gold: '#C9973A', green: '#3A7359', teal: '#2A8C8C',
  blue: '#3498D6', purple: '#7E57C2', pink: '#D6479B', gray: '#7A7A85',
};
const PUBLIC_DECK_LANG_LABELS = Object.fromEntries(LanguageRegistry.appKeys().map(k => [k, LanguageRegistry.deckLabel(k)]));
const PUBLIC_DECK_LANG_FOLDERS = LanguageRegistry.folderMap(true);
const PUBLIC_DECK_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PUBLIC_DECK_RENDER_TOKENS = new WeakMap();
const PUBLIC_DECK_STATE = { current: null, notes: null };

function publicDeckIdFromHash(hash){
  const parts = String(hash == null ? window.location.hash : hash).replace(/^#/, '').split('/').filter(Boolean);
  if (parts[0] === 'deck' && PUBLIC_DECK_UUID_RE.test(parts[1] || '')) return parts[1].toLowerCase();
  return null;
}

function publicDeckLinkFor(publicId, languageAppKey){
  const folder = PUBLIC_DECK_LANG_FOLDERS[languageAppKey];
  const here = (typeof APP_KEY !== 'undefined') ? APP_KEY : null;
  if (folder && here !== languageAppKey){
    try { return new URL(`../${folder}/#/deck/${publicId}`, window.location.href).href; } catch (e) {}
  }
  return `#/deck/${publicId}`;
}

// Link compartilhável absoluto (o dono copia na tela de Meus Decks).
function publicDeckShareUrl(publicId, languageAppKey){
  const folder = PUBLIC_DECK_LANG_FOLDERS[languageAppKey];
  try { return new URL(folder ? `../${folder}/#/deck/${publicId}` : `#/deck/${publicId}`, window.location.href).href; }
  catch (e) { return `#/deck/${publicId}`; }
}

// true quando o app (#app) está carregado; false na página standalone (anônimo)
function publicDeckInApp(){
  const app = document.getElementById('app');
  return !!app && app.style.display !== 'none';
}

// ---------- Camada de dados (só RPCs; nunca lê decks/own_flashcards direto) ----------
async function fetchPublicDeck(publicId){
  const { data, error } = await supabaseClient.rpc('get_public_deck', { p_public_id: publicId });
  if (error || !data) return { ok: false, error: 'unavailable' };
  if (data.error) return { ok: false, error: data.error };
  return { ok: true, deck: data };
}

async function fetchPublicDeckNotes(publicId){
  const { data, error } = await supabaseClient.rpc('get_public_deck_notes', { p_public_id: publicId });
  if (error || !data) return { ok: false, error: 'unavailable' };
  if (data.error) return { ok: false, error: data.error };
  return { ok: true, language: data.language, total: data.total, notes: data.notes || [] };
}

async function fetchPublicDecksForUser(username, languageAppKey){
  const { data, error } = await supabaseClient.rpc('list_public_decks_for_user', {
    p_username: username, p_language_app_key: languageAppKey || null,
  });
  if (error || !data) return [];
  return data.decks || [];
}

async function publishDeckRpc(deckId, meta){
  meta = meta || {};
  const { data, error } = await supabaseClient.rpc('publish_deck', {
    p_deck_id: deckId, p_description: meta.description || null, p_icon: meta.icon || null, p_color: meta.color || null,
  });
  if (error) return { ok: false, error: publicDeckErrorMessage(error.message) };
  return { ok: true, publicId: data.public_id, publishedAt: data.published_at, visibleOnProfile: !!data.visible_on_profile };
}

async function unpublishDeckRpc(deckId){
  const { data, error } = await supabaseClient.rpc('unpublish_deck', { p_deck_id: deckId });
  if (error) return { ok: false, error: publicDeckErrorMessage(error.message) };
  return { ok: true, publicId: data.public_id };
}

async function fetchPublicDeckOwnerStatus(deckId){
  const { data, error } = await supabaseClient.rpc('get_public_deck_owner_status', { p_deck_id: deckId });
  if (error || !data) return null;
  return data;
}

// ---------- Cópia com mídia INDEPENDENTE ----------
// O arquivo de mídia do original nunca é reaproveitado: antes da RPC o cliente duplica cada
// objeto do bucket para a PRÓPRIA pasta (policy do bucket: só escreve em <uid>/...), e a RPC
// reescreve as URLs pelo mapa dentro da mesma transação da cópia. Falha => compensação.
const PUBLIC_DECK_MEDIA_BUCKET = 'flashcard-media';
const PUBLIC_DECK_MEDIA_CONCURRENCY = 4;

// Espelha public.flashcard_media_path (SQL): caminho do objeto no bucket, ou null para link externo.
function publicDeckMediaPathFromUrl(url){
  const m = /^https?:\/\/[^/?#]+\/storage\/v1\/object\/public\/flashcard-media\/([^?#]+)$/.exec(String(url || ''));
  return m && !m[1].includes('..') ? m[1] : null;
}

// Plano de importação (062): classificação das Notes contra a coleção do usuário. SOMENTE LEITURA.
// A assinatura/classe é calculada no servidor; o JS trata `sig` como string opaca (nunca calcula identidade).
async function fetchPublicDeckImportPlan(publicId, destDeckId){
  const { data, error } = await supabaseClient.rpc('check_public_deck_duplicates', { p_public_id: publicId, p_dest_deck_id: destDeckId || null });
  if (error) return { ok: false, code: publicDeckErrorCode(error.message), error: publicDeckErrorMessage(error.message) };
  return { ok: true, plan: data };
}

// Seleção confirmada = [{sig, cls}] das Notes marcadas. EXACT/cross-family nunca são selecionáveis.
function publicDeckPlanSelection(plan, checkedSigs){
  const set = new Set(checkedSigs || []);
  return ((plan && plan.notes) || []).filter(n => n.selectable && set.has(n.sig)).map(n => ({ sig: n.sig, cls: n.cls }));
}

// Estatísticas de exibição (derivadas do plano; o servidor é a autoridade na criação).
function publicDeckPlanStats(plan, checkedSigs){
  const set = new Set(checkedSigs || []);
  const notes = ((plan && plan.notes) || []).filter(n => n.selectable && set.has(n.sig));
  const decks = (plan && plan.decks) || [];
  const byId = new Map(decks.map(d => [d.id, d]));
  const needed = new Set();
  for (const n of notes){
    let id = n.deck, guard = 0;
    while (id != null && byId.has(id) && !needed.has(id) && guard++ < 200){ needed.add(id); id = byId.get(id).parent_id; }
  }
  return {
    create: notes.length,
    instances: notes.reduce((a, n) => a + (n.instances || 0), 0),
    decksCreated: decks.filter(d => needed.has(d.id)).map(d => d.name),
    decksOmitted: decks.length - needed.size,
  };
}

async function fetchPublicDeckMediaManifest(publicId, selection){
  const args = { p_public_id: publicId };
  if (selection) args.p_selection = selection;
  const { data, error } = await supabaseClient.rpc('get_public_deck_media_manifest', args);
  if (error) return { ok: false, code: publicDeckErrorCode(error.message), error: publicDeckErrorMessage(error.message) };
  return { ok: true, items: (data && data.items) || [] };
}

// Remove (melhor esforço) APENAS os objetos que esta própria operação criou. Nunca lança.
async function removeCopiedPublicDeckMedia(paths){
  if (!paths || !paths.length) return;
  try { await supabaseClient.storage.from(PUBLIC_DECK_MEDIA_BUCKET).remove(paths); }
  catch (e) { console.error('Não foi possível limpar mídia temporária da importação:', e); }
}

// Copia UM objeto para a pasta de quem importa. Desde a migration 139 (2026-11-23, histórico 36) cada conta só
// lê pela API a própria pasta do `flashcard-media`, então o copy() do Storage é recusado para o arquivo de outra
// pessoa. O bucket continua público: nesse caso o arquivo é baixado pelo link público e enviado de novo para a pasta
// de quem importa (o mesmo upload que o site já faz). Decisão registrada em docs/historico/36 (2026-11-24).
async function copyPublicDeckMediaObject(bucket, srcPath, dest){
  const tryCopy = await bucket.copy(srcPath, dest).catch(e => ({ error: e }));
  if (!tryCopy || !tryCopy.error) return;
  const { data: pub } = bucket.getPublicUrl(srcPath);
  const res = await fetch(pub.publicUrl, { cache: 'no-store' });
  if (!res.ok) throw new Error('media_download_failed');
  const blob = await res.blob();
  const { error } = await bucket.upload(dest, blob, { contentType: blob.type || undefined, cacheControl: '3600', upsert: false });
  if (error) throw error;
}

// Duplica os objetos do manifest para a pasta do usuário atual. Devolve o mapa urlAntiga -> urlNova.
async function duplicatePublicDeckMedia(rawItems, uid, onProgress){
  const created = [], map = {};
  // O manifest já vem sem repetição; defesa: o mesmo objeto referenciado por várias Fields/Notes
  // é copiado UMA vez e o destino é reutilizado no media_map.
  const seen = new Set();
  const items = (rawItems || []).filter(it => it && it.url && !seen.has(it.url) && seen.add(it.url));
  const bucket = supabaseClient.storage.from(PUBLIC_DECK_MEDIA_BUCKET);
  const stamp = Date.now().toString(36);
  let next = 0, done = 0, failed = null;
  const worker = async () => {
    while (!failed && next < items.length){
      const i = next++, it = items[i];
      const srcPath = it.path || publicDeckMediaPathFromUrl(it.url);
      if (!srcPath){ failed = new Error('invalid_media_path'); return; }
      const ext = (srcPath.split('.').pop() || 'bin').replace(/[^a-zA-Z0-9]/g, '').slice(0, 8) || 'bin';
      const dest = `${uid}/pubcopy-${stamp}-${Math.random().toString(36).slice(2, 8)}-${i}.${ext}`;
      try {
        await copyPublicDeckMediaObject(bucket, srcPath, dest);
        created.push(dest);
        const { data: pub } = bucket.getPublicUrl(dest);
        map[it.url] = pub.publicUrl;
        done++;
        if (onProgress) onProgress(done, items.length);
      } catch (e) { failed = e; return; }
    }
  };
  await Promise.all(Array.from({ length: Math.min(PUBLIC_DECK_MEDIA_CONCURRENCY, items.length) }, worker));
  if (failed) return { ok: false, created, error: publicDeckErrorMessage('media_copy_failed') };
  return { ok: true, created, map };
}

async function copyPublicDeckRpc(publicId, destDeckId, mediaMap, selection){
  const args = { p_public_id: publicId, p_dest_deck_id: destDeckId || null, p_media_map: mediaMap || {} };
  if (selection) args.p_selection = selection;
  const { data, error } = await supabaseClient.rpc('copy_public_deck', args);
  if (error){
    const code = publicDeckErrorCode(error.message);
    // Só é DEFINITIVO (a transação SQL foi revertida) quando o servidor respondeu com erro:
    // SQLSTATE no `code` ou uma das mensagens da própria RPC. Falha de rede/timeout/gateway
    // (sem code) é AMBÍGUA: o commit pode ter acontecido e só a resposta se perdeu.
    const definitive = !!code || (typeof error.code === 'string' && error.code !== '');
    return { ok: false, code, definitive, error: definitive ? publicDeckErrorMessage(error.message) : publicDeckErrorMessage('rpc_ambiguous') };
  }
  return { ok: true, result: data };
}

// Fluxo completo: manifest -> duplicar mídia -> RPC atômica. Se a RPC falhar, remove o que duplicou.
// Se o Deck mudou entre o manifest e a cópia (media_map_incomplete), tenta de novo uma vez.
const PUBLIC_DECK_IMPORTS_IN_FLIGHT = new Set();
async function copyPublicDeckWithMedia(publicId, destDeckId, onProgress, selection){
  // duplo clique / chamada repetida da MESMA importação enquanto ela roda: ignora (cópias
  // intencionais separadas continuam possíveis depois que esta termina).
  if (PUBLIC_DECK_IMPORTS_IN_FLIGHT.has(publicId)) return { ok: false, error: t('publicDeck.err.inFlight') };
  PUBLIC_DECK_IMPORTS_IN_FLIGHT.add(publicId);
  try { return await copyPublicDeckWithMediaInner(publicId, destDeckId, onProgress, selection); }
  finally { PUBLIC_DECK_IMPORTS_IN_FLIGHT.delete(publicId); }
}
async function copyPublicDeckWithMediaInner(publicId, destDeckId, onProgress, selection){
  const uid = (typeof CURRENT_USER !== 'undefined' && CURRENT_USER && CURRENT_USER.id) || null;
  if (!uid) return { ok: false, error: t('publicDeck.err.loginToImport') };
  for (let attempt = 0; attempt < 2; attempt++){
    const man = await fetchPublicDeckMediaManifest(publicId, selection);
    if (!man.ok) return man;
    let map = {}, created = [];
    if (man.items.length){
      const dup = await duplicatePublicDeckMedia(man.items, uid, onProgress);
      created = dup.created;
      if (!dup.ok){ await removeCopiedPublicDeckMedia(created); return dup; }
      map = dup.map;
    }
    const res = await copyPublicDeckRpc(publicId, destDeckId, map, selection);
    if (res.ok) return res;
    // Erro definitivo = nada foi criado no banco: não deixa órfãos. Erro AMBÍGUO (rede/timeout):
    // a cópia pode ter sido confirmada, então NUNCA apagar a mídia (Notes ficariam apontando para
    // arquivos inexistentes). Objetos órfãos são o custo aceito (ver contrato técnico, v7).
    if (res.definitive) await removeCopiedPublicDeckMedia(created);
    if (res.code === 'media_map_incomplete' && attempt === 0) continue;
    return res;
  }
  return { ok: false, error: publicDeckErrorMessage('media_map_incomplete') };
}

function publicDeckErrorCode(msg){
  const m = /(premium_required|unavailable|duplicates_changed|invalid_selection|deck_too_large|deck_media_too_large|cannot_copy_own_deck|invalid_destination|media_map_incomplete|invalid_media_map|description_too_long|public_deck_kind_forbidden|deck_not_found)/.exec(String(msg || ''));
  return m ? m[1] : null;
}

// Código de erro da RPC -> texto no idioma do site (o texto do servidor nunca vai para a tela).
function publicDeckErrorMessage(msg){
  const m = String(msg || '');
  if (/premium_required/.test(m)) return t('publicDeck.err.premium');
  if (/unavailable/.test(m)) return t('publicDeck.err.unavailable');
  if (/duplicates_changed/.test(m)) return t('publicDeck.err.duplicatesChanged');
  if (/invalid_selection/.test(m)) return t('publicDeck.err.invalidSelection');
  if (/deck_too_large/.test(m)) return t('publicDeck.err.tooLarge');
  if (/deck_media_too_large/.test(m)) return t('publicDeck.err.mediaTooLarge');
  if (/media_copy_failed/.test(m)) return t('publicDeck.err.mediaCopyFailed');
  if (/rpc_ambiguous/.test(m)) return t('publicDeck.err.ambiguous');
  if (/media_map_incomplete/.test(m)) return t('publicDeck.err.mediaMapIncomplete');
  if (/invalid_media_map/.test(m)) return t('publicDeck.err.invalidMediaMap');
  if (/cannot_copy_own_deck/.test(m)) return t('publicDeck.err.ownDeck');
  if (/invalid_destination/.test(m)) return t('deck.err.chooseValidPersonal');
  if (/description_too_long/.test(m)) return t('publicDeck.err.descriptionTooLong');
  if (/public_deck_kind_forbidden/.test(m)) return t('publicDeck.err.kindForbidden');
  if (/deck_not_found/.test(m)) return t('publicDeck.err.notFound');
  return t('publicDeck.err.generic');
}

// ---------- Notes públicas → linhas no formato que o motor já entende ----------
function publicDeckRowFromNote(note, language){
  return {
    id: `pd-${note.idx}`, language_app_key: language, status: 'active',
    fields: note.fields, card_generation_mode: note.mode, tags: note.tags || [], revision: 0,
  };
}

function publicDeckNoteSummary(note){
  const f = (note.fields || []).find(x => x && x.content && x.content.value && x.lang !== 'zh-pinyin') || (note.fields || [])[0];
  const raw = (f && f.content && f.content.value) || '';
  return raw.replace(/\{\{c\d+::([^}|]*?)(?:\|[^}]*)?\}\}/g, '$1');
}

// Etapa 3 (lote C): rótulo do tipo no idioma do site (chaves do editor; "Completar" tem chave própria).
// Antes era o mapa PUBLIC_DECK_MODE_LABELS em português; o texto pt-BR das chaves é o mesmo.
const PUBLIC_DECK_MODE_KEYS = {
  normal: 'admin.flashcards.cardType.normal', normal_reversed: 'admin.flashcards.cardType.normalReversed',
  multiple_choice: 'admin.flashcards.cardType.multipleChoice', type_answer: 'admin.flashcards.cardType.typeAnswer',
  cloze: 'publicDeck.mode.cloze',
};
function publicDeckModeLabel(mode){
  return PUBLIC_DECK_MODE_KEYS[mode] ? t(PUBLIC_DECK_MODE_KEYS[mode]) : mode;
}
// Nome do idioma do Deck no idioma do site ("Francês"/"French"); sem chave, o rótulo pt-BR do registro.
function publicDeckLangLabel(appKey){
  const key = 'review.deck.lang.' + appKey;
  const v = typeof t === 'function' ? t(key) : key;
  return (v && v !== key) ? v : (PUBLIC_DECK_LANG_LABELS[appKey] || appKey);
}

// Data no formato do idioma do site (em pt-BR continua dd/mm/aaaa, igual ao toLocaleDateString('pt-BR') de antes).
function publicDeckFormatDate(iso){
  try { return typeof fmtDate === 'function' ? fmtDate(new Date(iso)) : new Date(iso).toLocaleDateString('pt-BR'); } catch (e) { return ''; }
}

function publicDeckUnavailableHTML(){
  return `<div class="review-empty"><div class="big-emoji">🔒</div><h3>${t('publicDeck.unavailable.title')}</h3>
    <p>${t('publicDeck.unavailable.body')}</p></div>`;
}

function publicDeckBadgeHTML(icon, color){
  const hex = PUBLIC_DECK_COLORS[color] || PUBLIC_DECK_COLORS.gray;
  return `<span class="public-deck-badge" style="border-color:${hex}; background:${hex}22;">${PUBLIC_DECK_ICONS[icon] || PUBLIC_DECK_ICONS.book}</span>`;
}

function publicDeckGateHTML(v){
  if (!v.authenticated){
    return `<p class="profile-empty-note" data-public-deck-gate="login">${t('publicDeck.gate.login')}</p>
      <a class="btn btn-secondary btn-block" href="../" data-login-cta>${t('publicProfile.loginCta')}</a>`;
  }
  if (!v.can_open){
    return `<p class="profile-empty-note" data-public-deck-gate="premium">${t('publicDeck.gate.premium')}</p>${typeof premiumContactButtonHTML === 'function' ? premiumContactButtonHTML() : ''}`;
  }
  return '';
}

async function renderPublicDeckInto(bodyEl, publicId){
  if (!bodyEl) return;
  const token = (PUBLIC_DECK_RENDER_TOKENS.get(bodyEl) || 0) + 1;
  PUBLIC_DECK_RENDER_TOKENS.set(bodyEl, token);
  bodyEl.innerHTML = loadingHTML(t('publicDeck.loading'));

  const res = await fetchPublicDeck(publicId);
  if (PUBLIC_DECK_RENDER_TOKENS.get(bodyEl) !== token) return;
  if (!res.ok){ bodyEl.innerHTML = publicDeckUnavailableHTML(); return; }

  const d = res.deck, v = d.viewer || {};
  PUBLIC_DECK_STATE.current = d;
  PUBLIC_DECK_STATE.notes = null;
  const authorName = d.owner.display_name || d.owner.username;
  const siteLang = (typeof APP_KEY !== 'undefined') ? APP_KEY : null;
  const wrongSite = siteLang && siteLang !== d.language;
  const otherLink = publicDeckLinkFor(d.public_id, d.language);

  const subs = (d.subdecks || []).length ? `
    <div class="public-deck-subs"><div class="section-label">${t('publicDeck.subdecks')}</div>
      ${d.subdecks.map(s => `<a class="admin-badge-row public-deck-sub" href="${publicDeckLinkFor(s.public_id, d.language)}" data-public-deck-sub="${s.public_id}">
        ${publicDeckBadgeHTML(s.icon, s.color)}<span style="flex:1;">${escapeHTML(s.name)}</span>
        <span class="profile-edit-hint">${tp('publicDeck.notesCount', s.notes_count === 1 ? 1 : 2, { n: s.notes_count })}</span></a>`).join('')}
    </div>` : '';
  const parent = d.parent ? `<a class="profile-stats-link" href="${publicDeckLinkFor(d.parent.public_id, d.language)}">← ${escapeHTML(d.parent.name)}</a>` : '';

  let actions = '';
  if (wrongSite){
    actions = `<p class="profile-empty-note" data-public-deck-gate="site">${t('publicDeck.wrongSite', { lang: escapeHTML(publicDeckLangLabel(d.language)) })}
      ${PUBLIC_DECK_LANG_FOLDERS[d.language] ? `<a href="${otherLink}">${t('publicDeck.openOtherSite')}</a>` : ''}</p>`;
  } else {
    actions = publicDeckGateHTML(v);
    if (v.can_open){
      actions += `<button type="button" class="btn btn-secondary btn-block" id="public-deck-open-btn"${Number(d.notes_count) > 0 ? '' : ' disabled'}>${t('publicDeck.viewCards', { n: d.notes_count })}</button>
        <div id="public-deck-notes-box" style="display:none; margin-top:10px;"></div>`;
    }
    if (v.can_import){
      actions += `<button type="button" class="btn btn-primary btn-block" id="public-deck-import-btn" style="margin-top:10px;">${t('publicDeck.importBtn')}</button>
        <p class="profile-edit-hint">${t('publicDeck.importHint')}</p>`;
    }
  }
  const canReport = typeof openReportModal === 'function' && document.getElementById('report-modal');

  bodyEl.innerHTML = `
    <div class="public-deck-header">
      ${parent}
      <div class="public-deck-title-row">${publicDeckBadgeHTML(d.icon, d.color)}
        <div><div class="public-profile-name">${escapeHTML(d.name)}</div>
        <div class="public-profile-username">${t('publicDeck.by')} <a href="#/user/${encodeURIComponent(d.owner.username)}">${escapeHTML(authorName)}</a> (@${escapeHTML(d.owner.username)})</div></div></div>
      ${d.description ? `<p class="public-profile-bio">${escapeHTML(d.description)}</p>` : ''}
      <div class="public-deck-meta">
        <span class="pill">${tp('publicDeck.notesCount', d.notes_count === 1 ? 1 : 2, { n: d.notes_count })}</span>
        <span class="pill">${escapeHTML(publicDeckLangLabel(d.language))}</span>
        <span class="pill">${t('publicDeck.updatedOn', { date: publicDeckFormatDate(d.updated_at) })}</span>
      </div>
    </div>
    ${subs}
    <div class="public-deck-actions">${actions}</div>
    ${canReport ? `<button type="button" class="profile-stats-link" id="public-deck-report-btn" style="margin-top:12px;">${t('publicDeck.report')}</button>` : ''}
  `;

  const openBtn = bodyEl.querySelector('#public-deck-open-btn');
  const box = bodyEl.querySelector('#public-deck-notes-box');
  openBtn?.addEventListener('click', async () => {
    const opening = box.style.display === 'none';
    box.style.display = opening ? 'block' : 'none';
    if (opening && !box.dataset.loaded){
      box.dataset.loaded = '1';
      await renderPublicDeckNotesBox(box, d.public_id);
    }
  });
  bodyEl.querySelector('#public-deck-import-btn')?.addEventListener('click', () => importPublicDeck(d));
  bodyEl.querySelector('#public-deck-report-btn')?.addEventListener('click', () => reportPublicDeck(d));
}

async function renderPublicDeckNotesBox(box, publicId){
  box.innerHTML = loadingHTML(t('publicDeck.loadingCards'));
  const r = await fetchPublicDeckNotes(publicId);
  if (!r.ok){
    box.innerHTML = `<p class="profile-empty-note">${r.error === 'premium_required' ? t('publicDeck.notes.premium') : (r.error === 'login_required' ? t('publicDeck.notes.login') : t('publicDeck.notes.failed'))}</p>`;
    return;
  }
  PUBLIC_DECK_STATE.notes = r;
  if (!r.notes.length){ box.innerHTML = `<p class="profile-empty-note">${t('publicDeck.notes.empty')}</p>`; return; }
  box.innerHTML = r.notes.map(n => `<div class="admin-badge-row" data-public-note="${n.idx}">
      <span style="flex:1;">${escapeHTML(publicDeckNoteSummary(n))}
        <span class="profile-edit-hint">${escapeHTML(publicDeckModeLabel(n.mode))}${(n.tags || []).length ? ' · ' + n.tags.map(tag => '#' + escapeHTML(tag)).join(' ') : ''}</span></span>
      <button type="button" class="btn btn-secondary" data-public-note-view="${n.idx}">${t('publicDeck.notes.view')}</button>
      <button type="button" class="profile-stats-link" data-public-note-report="${n.idx}" title="${t('publicDeck.notes.reportTitle')}">⚑</button>
    </div>`).join('');
  box.querySelectorAll('[data-public-note-view]').forEach(btn => btn.addEventListener('click', () => {
    const note = r.notes.find(x => String(x.idx) === btn.dataset.publicNoteView);
    if (note && typeof openFlashcardPreviewFromRow === 'function'){
      openFlashcardPreviewFromRow(publicDeckRowFromNote(note, r.language), { origin: 'self', appKey: r.language });
    }
  }));
  box.querySelectorAll('[data-public-note-report]').forEach(btn => btn.addEventListener('click', () => {
    const note = r.notes.find(x => String(x.idx) === btn.dataset.publicNoteReport);
    const d = PUBLIC_DECK_STATE.current;
    if (note && d && typeof openReportModal === 'function'){
      openReportModal({ source: 'public_deck_note', public_id: d.public_id, deck_name: d.name,
        owner_username: d.owner.username, note_idx: note.idx, note_mode: note.mode, note_summary: publicDeckNoteSummary(note).slice(0, 120) });
    }
  }));
}

function reportPublicDeck(d){
  if (typeof openReportModal !== 'function') return;
  openReportModal({ source: 'public_deck', public_id: d.public_id, deck_name: d.name, owner_username: d.owner.username });
}

// ---------- Importação (V1, 062): plano -> seleção -> mídia filtrada -> RPC transacional ----------
// V1 tem UMA operação: importar como NOVA árvore independente. Nada existente é alterado ou movido.
function publicDeckImportPlanHTML(d, plan){
  const notes = plan.notes || [];
  const counts = plan.counts || {};
  const by = (c) => notes.filter(n => n.cls === c);
  const exactN = (counts.exact || 0) + (counts.exact_archived || 0);
  const label = (n) => `${escapeHTML(n.preview || '…')} <span class="profile-edit-hint">${escapeHTML(publicDeckModeLabel(n.mode))}${n.instances > 1 ? ` · ${tp('publicDeck.plan.instances', n.instances === 1 ? 1 : 2, { n: n.instances })}` : ''}</span>`;
  const checkRow = (n, checked) => `<label class="admin-badge-row" style="display:flex; gap:8px; align-items:center;">
      <input type="checkbox" data-plan-sig="${escapeHTML(n.sig)}" ${checked ? 'checked' : ''}><span style="flex:1;">${label(n)}</span></label>`;
  const novas = by('none'), variantes = by('variant'), related = by('cross_family');
  return `
    <div class="section-label">${t('publicDeck.plan.title', { name: escapeHTML(d.name) })}</div>
    <p class="profile-edit-hint" data-plan-summary>${tp('publicDeck.plan.contains', plan.source_total === 1 ? 1 : 2, { n: plan.source_total })}
      ${exactN ? `${t('publicDeck.plan.existing', { n: exactN })}${counts.exact_archived ? ` ${t('publicDeck.plan.archived', { n: counts.exact_archived })}` : ''}. ` : ''}
      <strong data-plan-create-count>${plan.create_default}</strong> ${t('publicDeck.plan.willAdd')}</p>
    ${plan.root_final_name && plan.root_final_name !== d.name ? `<p class="profile-edit-hint" data-plan-rename>${t('publicDeck.plan.renamed', { name: escapeHTML(plan.root_final_name) })}</p>` : ''}
    ${novas.length ? `<div class="section-label">${t('publicDeck.plan.new')}</div>${novas.map(n => checkRow(n, true)).join('')}` : ''}
    ${variantes.length ? `<div class="section-label">${t('publicDeck.plan.variants')}</div>
      <p class="profile-edit-hint">${t('publicDeck.plan.variantsHint')}</p>
      ${variantes.map(n => checkRow(n, false)).join('')}` : ''}
    ${related.length ? `<div class="section-label" data-plan-related>${t('publicDeck.plan.related')}</div>
      <p class="profile-edit-hint">${tp('publicDeck.plan.relatedHint', related.length === 1 ? 1 : 2, { n: related.length })}</p>` : ''}
    ${exactN ? `<details data-plan-existing><summary class="profile-edit-hint">${t('publicDeck.plan.existingSummary', { n: exactN })}</summary>
      ${[...by('exact'), ...by('exact_archived')].map(n => `<div class="admin-badge-row"><span style="flex:1;">${label(n)}</span><span class="profile-edit-hint">${n.local_archived ? t('publicDeck.plan.archivedOne') : t('publicDeck.plan.alreadyExists')}</span></div>`).join('')}</details>` : ''}
    ${counts.source_duplicate ? `<p class="profile-edit-hint">${tp('publicDeck.plan.sourceDup', counts.source_duplicate === 1 ? 1 : 2, { n: counts.source_duplicate })}</p>` : ''}
    ${plan.incompatible ? `<p class="profile-edit-hint">${tp('publicDeck.plan.incompatible', plan.incompatible === 1 ? 1 : 2, { n: plan.incompatible })}</p>` : ''}
    <p class="profile-edit-hint" data-plan-decks></p>
    <div style="display:flex; gap:8px; margin-top:10px;">
      <button type="button" class="btn btn-primary" id="public-deck-import-confirm">${t('publicDeck.plan.import')}</button>
      <button type="button" class="btn btn-secondary" id="public-deck-import-cancel">${t('publicDeck.plan.cancel')}</button>
    </div>`;
}

async function openPublicDeckImportPlan(d, panel){
  panel.style.display = 'block';
  panel.innerHTML = loadingHTML(t('publicDeck.plan.analyzing'));
  const res = await fetchPublicDeckImportPlan(d.public_id, null);
  if (!res.ok){ panel.innerHTML = `<p class="profile-empty-note">${escapeHTML(res.error)}</p>`; return; }
  const plan = res.plan;
  panel.innerHTML = publicDeckImportPlanHTML(d, plan);
  const confirmBtn = panel.querySelector('#public-deck-import-confirm');
  const checked = () => Array.from(panel.querySelectorAll('[data-plan-sig]')).filter(i => i.checked).map(i => i.dataset.planSig);
  const refresh = () => {
    const st = publicDeckPlanStats(plan, checked());
    panel.querySelector('[data-plan-create-count]').textContent = String(st.create);
    panel.querySelector('[data-plan-decks]').textContent = st.create
      ? `${tp('publicDeck.plan.toStudy', st.instances === 1 ? 1 : 2, { n: st.instances })} ${t('publicDeck.plan.decksCreated', { list: st.decksCreated.join(', ') })}${st.decksOmitted ? ` ${t('publicDeck.plan.omitted', { n: st.decksOmitted })}` : ''}.`
      : t('publicDeck.plan.nothingNew');
    confirmBtn.disabled = st.create === 0;
    // Plural como antes: "Note" só com 1 (create > 1 = "Notes").
    confirmBtn.textContent = st.create ? t(st.create === 1 ? 'publicDeck.plan.importN.one' : 'publicDeck.plan.importN.other', { n: st.create }) : t('publicDeck.plan.nothingNewBtn');
  };
  panel.querySelectorAll('[data-plan-sig]').forEach(i => i.addEventListener('change', refresh));
  refresh();
  panel.querySelector('#public-deck-import-cancel').addEventListener('click', () => { panel.style.display = 'none'; panel.innerHTML = ''; });
  confirmBtn.addEventListener('click', async () => {
    const selection = publicDeckPlanSelection(plan, checked());
    if (!selection.length) return;
    confirmBtn.disabled = true;
    const btn = document.getElementById('public-deck-import-btn');
    const label0 = btn ? btn.textContent : '';
    if (btn) btn.disabled = true;
    const r = await copyPublicDeckWithMedia(d.public_id, null, (done, total) => { if (btn) btn.textContent = t('publicDeck.copyingMedia', { done, total }); }, selection);
    if (btn){ btn.disabled = false; btn.textContent = label0; }
    if (!r.ok){
      showToast(r.error);
      // O estado mudou entre o plano e o commit: nada foi criado; reanalisa em vez de insistir.
      if (r.code === 'duplicates_changed') await openPublicDeckImportPlan(d, panel); else confirmBtn.disabled = false;
      return;
    }
    // Traz as cópias para a sessão atual (mesmo caminho do boot) e atualiza a árvore de Decks.
    try {
      if (typeof mergeSelfFlashcardsIntoState === 'function') await mergeSelfFlashcardsIntoState();
      if (typeof fetchDecksForLanguage === 'function' && typeof STATE !== 'undefined') STATE.decks = await fetchDecksForLanguage(APP_KEY);
    } catch (e) { console.error('Erro ao atualizar a sessão depois da importação:', e); }
    const out = r.result || {};
    panel.style.display = 'none'; panel.innerHTML = '';
    showToast(out.notes_copied
      ? `${tp('publicDeck.done.imported', out.notes_copied === 1 ? 1 : 2, { n: out.notes_copied })}${out.root_name ? ` ${t('publicDeck.done.into', { name: out.root_name })}` : ''}.${out.skipped_exact || out.skipped_exact_archived ? ` ${t('publicDeck.done.existed', { n: (out.skipped_exact || 0) + (out.skipped_exact_archived || 0) })}` : ''}${out.skipped_incompatible ? ` ${t('publicDeck.done.incompatible', { n: out.skipped_incompatible })}` : ''}`
      : t('publicDeck.done.nothing'));
  });
}

async function importPublicDeck(d){
  let panel = document.getElementById('public-deck-import-plan');
  if (!panel){
    const btn = document.getElementById('public-deck-import-btn');
    panel = document.createElement('div');
    panel.id = 'public-deck-import-plan';
    panel.style.cssText = 'margin-top:10px;';
    if (btn && btn.parentNode) btn.insertAdjacentElement('afterend', panel);
    else return;
  }
  await openPublicDeckImportPlan(d, panel);
}

// ---------- Superfícies: modal (dentro do app) e página standalone (anônimo) ----------
function closePublicDeckModal(){
  const modal = document.getElementById('public-deck-modal');
  if (modal) modal.style.display = 'none';
}

async function openPublicDeckModal(publicId){
  const modal = document.getElementById('public-deck-modal');
  const body = document.getElementById('public-deck-modal-body');
  if (!modal || !body) return;
  modal.style.display = 'flex';
  if (typeof routerNavigate === 'function') routerNavigate({ type: 'publicDeck', publicId });
  await renderPublicDeckInto(body, publicId);
}

function openPublicDeckPage(publicId){ openPublicDeckModal(publicId); }

async function renderStandalonePublicDeck(publicId){
  const loginScreen = document.getElementById('login-screen');
  const wrap = document.getElementById('public-profile-standalone');
  const body = document.getElementById('public-profile-page-body');
  if (loginScreen) loginScreen.style.display = 'none';
  if (wrap) wrap.style.display = 'block';
  // navegar para outro Deck/perfil por link recarrega a página standalone (sem roteador)
  window.addEventListener('hashchange', () => window.location.reload());
  await renderPublicDeckInto(body, publicId);
}

(function wirePublicDeckModal(){
  const modal = document.getElementById('public-deck-modal');
  if (!modal) return;
  document.getElementById('public-deck-modal-close')?.addEventListener('click', closePublicDeckModal);
  modal.addEventListener('click', (e) => { if (e.target === modal) closePublicDeckModal(); });
  // links internos (autor, subdecks) trocam o conteúdo do modal dentro do app
  modal.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href^="#/"]');
    if (!a) return;
    const id = publicDeckIdFromHash(a.getAttribute('href'));
    if (id){ e.preventDefault(); openPublicDeckModal(id); return; }
    const m = /^#\/user\/(.+)$/.exec(a.getAttribute('href'));
    if (m && typeof openPublicProfileModalForUsername === 'function'){
      e.preventDefault(); closePublicDeckModal(); openPublicProfileModalForUsername(decodeURIComponent(m[1]));
    }
  });
})();

// ---------- Perfil público: seção "Decks públicos" ----------
function publicDeckProfileRowHTML(d){
  return `<a class="admin-badge-row public-deck-sub" href="${publicDeckLinkFor(d.public_id, d.language)}" data-public-deck-link="${d.public_id}">
    ${publicDeckBadgeHTML(d.icon, d.color)}
    <span style="flex:1;">${escapeHTML(d.name)}
      <span class="profile-edit-hint">${escapeHTML(publicDeckLangLabel(d.language))} · ${tp('publicDeck.notesCount', d.notes_count === 1 ? 1 : 2, { n: d.notes_count })} · ${publicDeckFormatDate(d.updated_at)}</span></span></a>`;
}

async function renderPublicDecksSection(boxEl, username){
  if (!boxEl) return;
  const decks = await fetchPublicDecksForUser(username, null);
  if (!decks.length){ boxEl.innerHTML = `<p class="profile-empty-note">${t('publicDeckCopies.none')}</p>`; return; }
  boxEl.innerHTML = decks.map(publicDeckProfileRowHTML).join('');
  boxEl.querySelectorAll('a[data-public-deck-link]').forEach(a => a.addEventListener('click', (e) => {
    const href = a.getAttribute('href');
    const id = publicDeckIdFromHash(href);
    if (id && publicDeckInApp() && document.getElementById('public-deck-modal')){
      e.preventDefault(); openPublicDeckModal(id);
    }
  }));
}

// ---------- K.8 (079): "N pessoas adicionaram este Deck" (só o dono Premium ou a admin) ----------
// Sem a permissão public_deck_copy_count (plano grátis), a RPC responde not_allowed e a
// caixa mostra o convite para o Premium. Conta pessoas distintas desde a 079.
async function renderPublicDeckCopiesBox(box, deckId){
  if (!box) return;
  const { data, error } = await supabaseClient.rpc('get_public_deck_copy_count', { p_deck_id: deckId });
  if (!box.isConnected) return;
  if (error || !data){ box.innerHTML = ''; return; }
  if (data.error){
    box.innerHTML = data.error === 'not_allowed' ? `<p class="public-copies-line is-locked">🔒 ${t('publicDeckCopies.premiumHint')}</p>` : '';
    return;
  }
  const n = Number(data.people) || 0;
  box.innerHTML = `<p class="public-copies-line"><strong>👥 ${escapeHTML(tp('publicDeckCopies.ownerCount', n))}</strong>
    ${data.last_copied_at ? `<span>${escapeHTML(t('publicDeckCopies.lastOn', { date: fmtDate(data.last_copied_at) }))}</span>` : ''}</p>`;
}

// ---------- Controles do DONO (Meus Decks): publicar / atualizar / despublicar ----------
// Toda escrita passa por RPC (publish_deck/unpublish_deck): o UPDATE direto das colunas de
// publicação é barrado no servidor (trigger decks_public_guard). A UI só orienta.
function publishBoxHTML(deck, status){
  const isPublic = !!(status ? status.is_public : deck.is_public);
  const icon = (status && status.icon) || deck.public_icon || 'book';
  const color = (status && status.color) || deck.public_color || 'gray';
  const desc = (status ? status.description : deck.public_description) || '';
  const iconOpts = Object.keys(PUBLIC_DECK_ICONS).map(k => `<option value="${k}" ${k === icon ? 'selected' : ''}>${PUBLIC_DECK_ICONS[k]} ${k}</option>`).join('');
  const colorOpts = Object.keys(PUBLIC_DECK_COLORS).map(k => `<option value="${k}" ${k === color ? 'selected' : ''}>${k}</option>`).join('');
  const incompat = status && status.incompatible ? status.incompatible.length : 0;
  const publicId = (status && status.public_id) || deck.public_id;
  const profilePrivate = typeof PROFILE_CACHE !== 'undefined' && PROFILE_CACHE && PROFILE_CACHE.public_profile === false;
  // "Tornar público"/"Tornar privado" (Etapa 3b, 2026-10-12). Descrição, ícone e cor ficam em
  // "Editar página do Deck". Os data-publish-* são os mesmos de antes (testes e fluxo).
  return `<div class="public-deck-publish-form" data-publish-form="${deck.id}">
    <p class="profile-edit-hint">${isPublic
      ? (profilePrivate ? t('publicDeck.publish.publicPrivateProfile') : t('publicDeck.publish.public'))
      : t('publicDeck.publish.private')}
      ${t('publicDeck.publish.ownKeyHtml')}</p>
    ${status && !isPublic ? `<p class="profile-edit-hint">${tp('publicDeck.publish.notesWillBePublic', status.notes_count === 1 ? 1 : 2, { n: status.notes_count })}${incompat ? ` ${t('publicDeck.publish.incompatHtml', { n: incompat })}` : ''}</p>` : ''}
    ${isPublic ? '<div class="public-copies-box" data-publish-copies></div>' : ''}
    ${isPublic && publicId ? `<input type="text" class="profile-edit-input" readonly data-publish-link value="${escapeHTML(publicDeckShareUrl(publicId, deck.language_app_key))}">` : ''}
    <div style="display:flex; gap:8px; flex-wrap:wrap; margin:8px 0;">
      ${isPublic ? `<button type="button" class="btn btn-secondary" data-publish-copy>${t('publicDeck.publish.copyLink')}</button>
      <button type="button" class="btn btn-secondary" data-publish-share>${t('share.button')}</button>
      <button type="button" class="btn btn-secondary" data-publish-unpublish>${t('publicDeck.publish.makePrivate')}</button>`
      : `<button type="button" class="btn btn-primary" data-publish-save>${t('publicDeck.publish.makePublic')}</button>`}
    </div>
    <details class="public-deck-page-edit"${isPublic ? '' : ''}>
      <summary class="profile-edit-label" style="cursor:pointer;">${t('publicDeck.publish.editPage')}</summary>
      <label class="profile-edit-label">${t('publicDeck.publish.descLabel')}</label>
      <textarea class="profile-edit-input profile-edit-textarea" rows="2" maxlength="280" data-publish-desc>${escapeHTML(desc)}</textarea>
      <div style="display:flex; gap:8px;">
        <select class="profile-edit-input" data-publish-icon aria-label="${t('publicDeck.publish.iconAria')}">${iconOpts}</select>
        <select class="profile-edit-input" data-publish-color aria-label="${t('publicDeck.publish.colorAria')}">${colorOpts}</select>
      </div>
      ${isPublic ? `<button type="button" class="btn btn-primary" data-publish-save>${t('publicDeck.publish.save')}</button>` : ''}
    </details>
    <p class="profile-edit-field-error" data-publish-error></p>
  </div>`;
}

async function openPublishBox(deck, boxEl, onChange){
  boxEl.innerHTML = loadingHTML(t('loading.publishOptions'));
  const status = await fetchPublicDeckOwnerStatus(deck.id);
  boxEl.innerHTML = publishBoxHTML(deck, status);
  const errEl = boxEl.querySelector('[data-publish-error]');
  renderPublicDeckCopiesBox(boxEl.querySelector('[data-publish-copies]'), deck.id);
  boxEl.querySelector('[data-publish-save]')?.addEventListener('click', async (ev) => {
    ev.currentTarget.disabled = true;
    errEl.textContent = '';
    const res = await publishDeckRpc(deck.id, {
      description: boxEl.querySelector('[data-publish-desc]').value,
      icon: boxEl.querySelector('[data-publish-icon]').value,
      color: boxEl.querySelector('[data-publish-color]').value,
    });
    if (!res.ok){ errEl.textContent = res.error; ev.currentTarget.disabled = false; return; }
    Object.assign(deck, { is_public: true, public_id: res.publicId, published_at: res.publishedAt });
    if (!res.visibleOnProfile) showToast(t('publicDeck.publish.toastPrivateProfile'));
    else showToast(t('publicDeck.publish.toastPublic'));
    if (onChange) onChange(deck);
    openPublishBox(deck, boxEl, onChange);
  });
  boxEl.querySelector('[data-publish-unpublish]')?.addEventListener('click', async (ev) => {
    if (!window.confirm(t('publicDeck.publish.confirmPrivate'))) return;
    ev.currentTarget.disabled = true;
    const res = await unpublishDeckRpc(deck.id);
    if (!res.ok){ errEl.textContent = res.error; ev.currentTarget.disabled = false; return; }
    deck.is_public = false;
    showToast(t('publicDeck.publish.toastPrivate'));
    if (onChange) onChange(deck);
    openPublishBox(deck, boxEl, onChange);
  });
  // Gaveta de compartilhar comum (shared/compartilhar.js, 2026-12-19).
  boxEl.querySelector('[data-publish-share]')?.addEventListener('click', () => {
    const link = boxEl.querySelector('[data-publish-link]');
    if (link) window.Compartilhar?.abrir({ url: link.value, texto: '', titulo: deck.name || t('share.title') });
  });
  boxEl.querySelector('[data-publish-copy]')?.addEventListener('click', async () => {
    const link = boxEl.querySelector('[data-publish-link]');
    try { await navigator.clipboard.writeText(link.value); showToast(t('publicDeck.publish.linkCopied')); } catch (e) { link.select(); }
  });
}
