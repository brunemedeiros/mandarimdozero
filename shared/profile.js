// ---------- Meu Perfil (compartilhado) ----------
// Identidade do aluno -- avatar/iniciais, nome exibido, @username, bio,
// idiomas em estudo, streak/XP, conquistas em destaque. Ver a arquitetura
// aprovada: Perfil != Configurações (conta/senha/preferências continuam
// só em Configurações, nada daqui é editável de lá).
//
// Depende de (todos carregados antes deste arquivo):
//   - languages/index.js        (AVAILABLE_LANGUAGES, cada item com .appKey)
//   - shared/supabase-client.js (supabaseClient)
//   - shared/auth.js            (CURRENT_USER)
//   - shared/toast.js           (showToast)
// E de (referenciados só dentro de função, nunca no top-level deste
// arquivo -- por isso pode vir ANTES de app.js no <body>, igual
// shared/wizard.js -- ver comentário lá):
//   - languages/<lang>/app.js   (LANG_ID, STATE, BADGES, earnedBadgeIds,
//                                 ADMIN_EMAIL, computeProgressSummary,
//                                 switchTab)
//
// A identidade (username/display_name/bio/avatar) mora numa tabela própria
// -- `profiles`, uma linha por CONTA -- e não dentro do jsonb por-idioma da
// tabela `progress` (ver shared/supabase_migrations/001_create_profiles_table.sql
// pro porquê: um campo compartilhado entre fr/zh não pode viver num
// namespace que cada site sobrescreve independentemente).
//
// SPECIAL_BADGES (Fundadora, Beta Tester...) é um catálogo à parte do
// BADGES por gameplay de cada app.js -- são badges de IDENTIDADE (contam
// quem a pessoa é pra plataforma, não o que ela jogou), calculados por
// regra (e-mail, data de criação da conta) ou concedidos manualmente via
// a tabela `badge_grants` (ver 002_create_badge_grants_table.sql), nunca
// por STATE/progresso.

let PROFILE_CACHE = null;
// Dados privados do perfil (migration 073, tabela profile_private: só o próprio
// dono lê/escreve). Hoje só o gênero ({gender: 'masculine'|'feminine'|'other'|
// 'undisclosed'|null}). null = ainda não carregado ou tabela indisponível;
// PROFILE_PRIVATE_SUPPORTED só vira true se a leitura funcionou (sem a
// migration, o campo some e nada quebra).
let PROFILE_PRIVATE_CACHE = null;
let PROFILE_PRIVATE_SUPPORTED = false;
let OTHER_LANGUAGES_RAW_CACHE = null;

// ---------- Badges especiais (identidade, não gameplay) ----------
// Coroa desenhada em SVG, não emoji -- mesma razão das bandeiras (ver
// shared/language-switcher.js): renderização consistente em qualquer
// navegador/SO, sem depender da fonte de emoji do sistema ter um glifo
// de coroa "bonito o suficiente".
// Coroa da Fundadora: Fluent Emoji (troca geral de ícones, docs/icones-fluent.md). Nome mantido por compatibilidade.
const FOUNDER_CROWN_SVG = '<img src="../shared/icons/fluent/1f451.svg" alt="" width="16" height="16" style="display:block;width:16px;height:16px" role="img" aria-label="Coroa de fundadora">';

// "Beta tester" = qualquer conta criada antes do lançamento deste sistema
// de badges -- ou seja, todo mundo que já estava usando o app e ajudando a
// testar/reportar erros/sugerir mudanças antes de existir uma recompensa
// formal por isso. Comparado contra CURRENT_USER.created_at (data real de
// criação da conta no Supabase Auth), não profile.created_at (que só
// marca quando a pessoa abriu o Perfil pela primeira vez -- datas
// diferentes).
const BETA_TESTER_CUTOFF = '2026-09-05T00:00:00Z';

const SPECIAL_BADGES = [
  { id: 'founder', get name(){ return t('badge.founder.name'); }, icon: FOUNDER_CROWN_SVG, get desc(){ return t('badge.founder.desc'); } },
  { id: 'beta_tester', get name(){ return t('badge.beta_tester.name'); }, icon: '🧪', get desc(){ return t('badge.beta_tester.desc'); } },
];

// Badges do catálogo da admin (tabela badge_catalog, texto em português):
// se existir tradução 'badge.catalog.<id>.<campo>' no idioma do site usa ela;
// senão (badge criado depois, sem tradução) mostra o texto do banco.
// Nome com gênero (Embaixadora/Embaixador, Pioneira/Pioneiro; Etapa 4, aprovado pela dona): como nas trilhas de
// conquista (BadgeTracks.levelName), 'badge.catalog.<id>.name.f'/'.m' pelo gênero da pessoa; sem gênero conhecido
// (ou o badge de outra pessoa, cujo gênero é privado) fica a forma neutra ('Embaixador(a)').
function catalogBadgeText(id, field, fallback, gender){
  const key = 'badge.catalog.' + id + '.' + field;
  const suffix = field === 'name' ? (gender === 'feminine' ? '.f' : gender === 'masculine' ? '.m' : null) : null;
  if (suffix){
    const g = t(key + suffix);
    if (g && g !== key + suffix) return g;
  }
  const v = t(key);
  if (v !== key) return v;
  const teacher = teacherClassBadgeText(id, field, fallback);
  return teacher != null ? teacher : fallback;
}

// Badge de cada professora (id 'student_<...>', criado por _teacher_badge_id, só em português no banco): nome "Turma de
// {nome}" (115) ou o antigo "Aluno/a do/a Prof. {nome}" (077, badges ainda não atualizados). O nome sai do próprio texto;
// se não der para ler, fica o texto do banco. Descrição é fixa ("Estuda com esta professora.").
function teacherClassBadgeText(id, field, fallback){
  if (!/^student_/.test(String(id || ''))) return null;
  if (field === 'desc') return t('badge.catalog.teacherClass.desc');
  if (field !== 'name') return null;
  const m = /^(?:Turma de|Aluno\/a do\/a Prof\.)\s+(.+)$/.exec(String(fallback || '').trim());
  return m ? t('badge.catalog.teacherClass.name', { name: m[1] }) : null;
}

// Gênero da própria conta (privado, PROFILE_PRIVATE_CACHE); null quando não foi escolhido ou ainda não carregou.
function ownProfileGender(){
  return (typeof PROFILE_PRIVATE_CACHE !== 'undefined' && PROFILE_PRIVATE_CACHE && PROFILE_PRIVATE_CACHE.gender) || null;
}

function isFounder(){
  return !!(CURRENT_USER && typeof ADMIN_EMAIL !== 'undefined' && CURRENT_USER.email === ADMIN_EMAIL);
}

function isBetaTester(){
  return !!(CURRENT_USER?.created_at && new Date(CURRENT_USER.created_at) < new Date(BETA_TESTER_CUTOFF));
}

// badge_grants é o "espaço" pra conceder um badge especial a uma conta
// específica quando não existe regra automática possível -- ver
// shared/supabase_migrations/002_create_badge_grants_table.sql. Os badges
// concedidos por esse caminho são definidos (nome/ícone/descrição) na
// tabela badge_catalog (ver 003), criada pela admin na tela "Badges
// (admin)" -- shared/admin-badges.js.
async function fetchGrantedBadgeIds(){
  if (!CURRENT_USER) return new Set();
  const { data, error } = await supabaseClient
    .from('badge_grants')
    .select('badge_id')
    .eq('user_id', CURRENT_USER.id);
  if (error){ console.error('Erro ao carregar badges concedidos:', error); return new Set(); }
  return new Set((data || []).map(r => r.badge_id));
}

async function fetchBadgeCatalog(){
  const { data, error } = await supabaseClient
    .from('badge_catalog')
    .select('*')
    .order('created_at', { ascending: true });
  if (error){ console.error('Erro ao carregar catálogo de badges:', error); return []; }
  return data || [];
}

async function computeEarnedSpecialBadges(){
  if (!CURRENT_USER) return [];
  const granted = await fetchGrantedBadgeIds();
  const earned = SPECIAL_BADGES.filter(b => {
    if (b.id === 'founder') return isFounder();
    if (b.id === 'beta_tester') return isBetaTester();
    return granted.has(b.id);
  });
  // Badges manuais (criados por admin no catálogo, concedidos via
  // badge_grants) -- só busca o catálogo inteiro se há algo concedido,
  // pra não gastar uma consulta à toa pra quem não tem nenhum.
  if (granted.size){
    const catalog = await fetchBadgeCatalog();
    catalog.forEach(cb => {
      if (granted.has(cb.id) && !earned.some(e => e.id === cb.id)){
        earned.push({ id: cb.id, name: catalogBadgeText(cb.id, 'name', cb.name, ownProfileGender()), icon: cb.icon, desc: catalogBadgeText(cb.id, 'desc', cb.description) });
      }
    });
  }
  return earned;
}

// Só minúsculas/números/ponto/traço/underscore -- mesmo padrão do check
// constraint da tabela (esta função é a validação de verdade; o check no
// banco é só o cinto de segurança).
function slugifyUsername(raw){
  const cleaned = String(raw || '').toLowerCase().replace(/[^a-z0-9_.-]/g, '').slice(0, 24);
  return cleaned;
}

function avatarInitials(name){
  const clean = String(name || '').trim();
  if (!clean) return '?';
  const parts = clean.split(/\s+/);
  const initials = (parts[0]?.[0] || '') + (parts[1]?.[0] || '');
  return (initials || clean[0]).toUpperCase();
}

// Hash simples só pra escolher, de forma ESTÁVEL, uma cor entre um punhado
// fixo do tema -- a mesma pessoa sempre vê o mesmo avatar, não é
// aleatório a cada carregamento.
function avatarColor(seed){
  const palette = ['#2C4A6E', '#3F7D5C', '#A6402E', '#8B5FBF', '#B8860B', '#4A6FA5'];
  let h = 0;
  const s = String(seed || '');
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return palette[h % palette.length];
}

// Identidade (CONSOLIDAÇÃO Identity): o username é gerado e atribuído PELO
// SERVIDOR (trigger/RPC da migration 060) -- o cliente nunca o escolhe,
// nunca o deriva de e-mail/nome, nunca tenta de novo com sufixo. A RPC é
// idempotente e segura sob concorrência (várias abas/aparelhos).
async function createInitialProfile(){
  const { data, error } = await supabaseClient.rpc('ensure_my_profile');
  if (error){ console.error('Erro ao criar perfil:', error); return null; }
  return data || null;
}

// Reaplica os placeholders de perfil ({nome}, {nacionalidade}...) no conteúdo
// da trilha (shared/profile-placeholders.js). Best-effort, nunca lança.
function refreshProfilePlaceholders(){
  try { if (typeof applyProfilePlaceholders === 'function') applyProfilePlaceholders(); } catch (e) { console.error('placeholders de perfil:', e); }
}

// Perfil privado (migration 080): a tabela não deixa mais ler país/admin_mode/
// exclude_own_activity de NENHUMA linha; a própria conta lê a linha inteira por
// get_my_profile(). Sem a RPC (banco ainda sem a 080), cai na leitura antiga.
async function fetchMyProfileRow(){
  const rpc = await supabaseClient.rpc('get_my_profile');
  if (!rpc.error && rpc.data && typeof rpc.data === 'object' && rpc.data.user_id) return { data: rpc.data, error: null };
  // RPC respondeu sem linha: a conta ainda não tem perfil. Não cair na leitura da tabela (a 080 a fechou: 403 e
  // o perfil nunca era criado, 2026-10-16); devolver vazio para ensureProfileLoaded criar (ensure_my_profile).
  if (!rpc.error) return { data: null, error: null };
  const direct = await supabaseClient.from('profiles').select('*').eq('user_id', CURRENT_USER.id).maybeSingle();
  return direct.error ? { data: null, error: null } : direct;
}

// UPDATE da própria linha SEM devolver a linha (devolver pediria ler colunas que a
// 080 fechou). O cache recebe o que foi gravado.
async function updateMyProfile(payload){
  const { error } = await supabaseClient.from('profiles').update(payload).eq('user_id', CURRENT_USER.id);
  if (error) return { data: null, error };
  PROFILE_CACHE = Object.assign({}, PROFILE_CACHE || { user_id: CURRENT_USER.id }, payload);
  return { data: PROFILE_CACHE, error: null };
}

// Nome/@/foto de várias contas (ranking, amizades, alunos). A 080 esconde a LINHA
// de conta privada de quem não é amigo/professora; profile_cards devolve nome e @
// de qualquer conta e a foto só quando pode. Sem a RPC, lê a tabela como antes.
async function fetchProfileCards(ids){
  const list = [...new Set((ids || []).filter(Boolean))];
  if (!list.length) return [];
  const rpc = await supabaseClient.rpc('profile_cards', { p_ids: list });
  if (!rpc.error && Array.isArray(rpc.data)) return rpc.data;
  const { data } = await supabaseClient.from('profiles')
    .select('user_id, username, display_name, avatar_url, featured_badge_id').in('user_id', list);
  return data || [];
}

async function ensureProfileLoaded(){
  if (!CURRENT_USER) return null;
  if (PROFILE_CACHE) return PROFILE_CACHE;
  const { data, error } = await fetchMyProfileRow();
  if (error){ console.error('Erro ao carregar perfil:', error); return null; }
  PROFILE_CACHE = data || await createInitialProfile();
  await loadProfilePrivate();
  refreshProfilePlaceholders();
  return PROFILE_CACHE;
}

// Lê o gênero de profile_private. Best-effort: qualquer falha (tabela
// inexistente, rede) deixa o campo indisponível, nunca lança.
async function loadProfilePrivate(){
  PROFILE_PRIVATE_CACHE = null;
  PROFILE_PRIVATE_SUPPORTED = false;
  try {
    const { data, error } = await supabaseClient
      .from('profile_private')
      .select('gender')
      .eq('user_id', CURRENT_USER.id)
      .maybeSingle();
    if (error) return;
    PROFILE_PRIVATE_SUPPORTED = true;
    PROFILE_PRIVATE_CACHE = { gender: normalizeProfileGender(data && data.gender) };
  } catch (e) { console.error('profile_private:', e); }
}

// Grava o gênero (upsert da própria linha). '' = não preenchido (null).
async function saveProfileGender(gender){
  const g = normalizeProfileGender(gender);
  const { error } = await supabaseClient
    .from('profile_private')
    .upsert({ user_id: CURRENT_USER.id, gender: g }, { onConflict: 'user_id' });
  if (error){ console.error('Erro ao salvar gênero:', error); return false; }
  PROFILE_PRIVATE_CACHE = { gender: g };
  return true;
}

// O username NÃO é editável (identificador público permanente, gerado pelo
// sistema): este payload nunca o contém, e o servidor também recusa qualquer
// UPDATE que o altere (trigger profiles_protect_identity, migration 060).
async function saveProfileEdits({ displayName, bio, featuredBadgeId, publicProfile, country, gender }){
  const payload = {
    display_name: (displayName || '').trim().slice(0, 60) || null,
    bio: (bio || '').trim().slice(0, 160) || null,
    // Badge que aparece junto do nome no Ranking (ver shared/leaderboard.js).
    // Só badges especiais (Fundadora/Beta Tester/premium quando existir/
    // concedidos por admin) podem ser destacados aqui -- nunca um badge de
    // gameplay/Conquista (BADGES em cada app.js). Não é só uma questão
    // técnica de esse conjunto ser DIFERENTE por idioma (e featured_badge_id
    // ser um campo só, compartilhado entre fr/zh, ver 001): Badge e
    // Conquista são conceitos DIFERENTES por design -- só o que marca quem a
    // pessoa É pra plataforma entra no "em destaque" do Ranking, não o que
    // ela jogou.
    featured_badge_id: featuredBadgeId || null,
    // Fase 1 do perfil público (ver CLAUDE.md) -- interruptor mestre,
    // grillado como "privado por padrão" (Q1): !! garante boolean mesmo se
    // o chamador passar undefined (conta sem PROFILE_CACHE carregado
    // ainda, mesmo cuidado que os outros campos deste payload já tomam).
    public_profile: !!publicProfile,
  };
  // País de origem (migration 072). Só entra no UPDATE quando a coluna existe
  // no perfil carregado -- sem a migration aplicada, salvar nome/bio continua
  // funcionando em vez de falhar por coluna inexistente.
  if (country !== undefined && PROFILE_CACHE && Object.prototype.hasOwnProperty.call(PROFILE_CACHE, 'country')){
    payload.country = /^[A-Z]{2}$/.test(country || '') ? country : null;
  }
  const { data, error } = await updateMyProfile(payload);
  if (error){
    console.error('Erro ao salvar perfil:', error);
    return { ok: false, error: t('profile.err.saveFailed') };
  }
  PROFILE_CACHE = data;
  // Gênero (profile_private, migration 073): só se a tabela existe e o campo
  // foi enviado. Falha aqui não desfaz nome/bio já salvos, mas avisa.
  if (gender !== undefined && PROFILE_PRIVATE_SUPPORTED){
    const okGender = await saveProfileGender(gender);
    if (!okGender){
      refreshProfilePlaceholders();
      return { ok: false, error: t('profile.err.saveFailed') };
    }
  }
  refreshProfilePlaceholders();
  return { ok: true, profile: data };
}

// ---------- Preferência de Analytics (Painel de Admin) ----------
// "Excluir minha atividade dos Analytics" -- controla se esta conta
// aparece nas métricas de uso (ver migration 008 e trackEvent() em
// shared/analytics.js, que é quem de fato aplica isto na hora de gravar
// cada evento). Vive em profiles/PROFILE_CACHE por ser mais uma
// preferência de conta, mesmo padrão de leitura/escrita de
// saveProfileEdits() acima -- só que aqui é um campo só, sem formulário.
async function setExcludeOwnActivity(value){
  const { data, error } = await updateMyProfile({ exclude_own_activity: !!value });
  if (error){ console.error('Erro ao salvar preferência de Analytics:', error); return false; }
  PROFILE_CACHE = data;
  return true;
}

// ---------- Admin Mode ON/OFF ----------
// Fonte única de verdade do "simular experiência de estudante" -- ver
// migration 023_add_admin_mode_to_profiles.sql. Sempre SEPARADO de
// isAdminUser() (identidade, calculada por e-mail em languages/<lang>/
// app.js, nunca muda): isAdminModeOn() só decide como a NAVEGAÇÃO/
// EXPERIÊNCIA se comporta pra quem já É admin. Pra quem não é admin isto
// nunca é consultado (a conta comum sempre segue a regra normal de
// estudante, sem passar por aqui) -- por segurança devolve false mesmo
// assim se for chamado.
// Default true (ON) enquanto o profile ainda não carregou (mesmo motivo
// do default do banco): nunca restringe a própria autora achando que ela
// desligou algo que na verdade só ainda não chegou do Supabase.
function isAdminModeOn(){
  if (typeof isAdminUser !== 'function' || !isAdminUser()) return false;
  return PROFILE_CACHE ? PROFILE_CACHE.admin_mode !== false : true;
}

async function setAdminMode(value){
  const { data, error } = await updateMyProfile({ admin_mode: !!value });
  if (error){ console.error('Erro ao salvar Admin Mode:', error); return false; }
  PROFILE_CACHE = data;
  return true;
}

// ---------- Avatar (upload de foto) ----------
// "Crop simples" (ver "Priorização" na arquitetura aprovada): corta pro
// quadrado central automaticamente, sem UI de arrastar/ajustar -- e
// redimensiona no CLIENTE antes de subir, então uma foto de câmera de
// vários MB nunca vai inteira pro Storage.
const AVATAR_MAX_DIMENSION = 480;
const AVATAR_MAX_UPLOAD_BYTES = 8 * 1024 * 1024; // limite do arquivo ORIGINAL, antes do resize

function resizeImageToSquareBlob(file){
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      const sx = (img.naturalWidth - side) / 2;
      const sy = (img.naturalHeight - side) / 2;
      const canvas = document.createElement('canvas');
      canvas.width = AVATAR_MAX_DIMENSION;
      canvas.height = AVATAR_MAX_DIMENSION;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, sx, sy, side, side, 0, 0, AVATAR_MAX_DIMENSION, AVATAR_MAX_DIMENSION);
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Falha ao processar imagem.')), 'image/jpeg', 0.86);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error(t('profile.err.imageRead'))); };
    img.src = url;
  });
}

// Path fixo por conta (não por upload) -- upsert:true sempre sobrescreve o
// mesmo arquivo, então não acumula lixo no bucket a cada troca de foto.
function avatarStoragePath(){
  return `${CURRENT_USER.id}/avatar.jpg`;
}

async function uploadAvatar(file){
  if (!CURRENT_USER) return { ok: false, error: t('profile.err.photoLoginRequired') };
  if (!file.type.startsWith('image/')) return { ok: false, error: t('profile.err.photoNotImage') };
  if (file.size > AVATAR_MAX_UPLOAD_BYTES) return { ok: false, error: t('profile.err.imageTooBig') };

  let blob;
  try{
    blob = await resizeImageToSquareBlob(file);
  }catch(e){
    console.error('Erro ao processar imagem:', e);
    return { ok: false, error: t('profile.err.imageProcess') };
  }

  const path = avatarStoragePath();
  const { error: uploadError } = await supabaseClient.storage
    .from('avatars')
    .upload(path, blob, { upsert: true, contentType: 'image/jpeg', cacheControl: '3600' });
  if (uploadError){
    console.error('Erro ao subir avatar:', uploadError);
    return { ok: false, error: t('profile.err.photoUpload') };
  }

  const { data: pub } = supabaseClient.storage.from('avatars').getPublicUrl(path);
  // Cache-busting: o path é sempre o mesmo (upsert), então sem isso o
  // navegador continuaria mostrando a foto antiga em cache depois de trocar.
  const avatarUrl = `${pub.publicUrl}?t=${Date.now()}`;

  const { data, error } = await updateMyProfile({ avatar_url: avatarUrl });
  if (error){
    console.error('Erro ao salvar avatar no perfil:', error);
    return { ok: false, error: t('profile.err.photoSaveProfile') };
  }
  PROFILE_CACHE = data;
  return { ok: true, profile: data };
}

async function removeAvatar(){
  if (!CURRENT_USER) return { ok: false, error: t('deck.err.loginRequired') };
  // Best-effort: mesmo se o arquivo já não existir no Storage (ou a
  // remoção falhar por algum motivo), ainda limpamos avatar_url no
  // perfil -- o dado que a UI realmente lê é a coluna, não o arquivo.
  await supabaseClient.storage.from('avatars').remove([avatarStoragePath()]);
  const { data, error } = await updateMyProfile({ avatar_url: null });
  if (error){
    console.error('Erro ao remover avatar:', error);
    return { ok: false, error: t('profile.err.photoRemove') };
  }
  PROFILE_CACHE = data;
  return { ok: true, profile: data };
}

// Lê a linha inteira de `progress` (todos os idiomas, não só o deste site)
// -- é o que permite mostrar "Francês · A1 · 42%" enquanto a pessoa está
// dentro do site de chinês, sem carregar o content.js do francês.
async function fetchOtherLanguagesRaw(){
  if (!CURRENT_USER) return {};
  if (OTHER_LANGUAGES_RAW_CACHE) return OTHER_LANGUAGES_RAW_CACHE;
  const { data, error } = await supabaseClient
    .from('progress')
    .select('data')
    .eq('user_id', CURRENT_USER.id)
    .maybeSingle();
  // Um ERRO (rede, RLS etc.) nunca fica em cache -- só "de fato não há
  // linha salva" (data ausente, sem erro) é um resultado estável o
  // suficiente pra cachear como {}. Sem essa distinção, uma falha
  // transitória na primeira chamada "envenenava" o cache com {} pro resto
  // da sessão, escondendo o progresso do outro idioma mesmo que ele
  // existisse de verdade no Supabase.
  if (error){ console.error('Erro ao carregar progresso de outros idiomas:', error); return {}; }
  OTHER_LANGUAGES_RAW_CACHE = (data && data.data) || {};
  return OTHER_LANGUAGES_RAW_CACHE;
}

// Um cartão por idioma habilitado: o deste site vem do STATE ao vivo
// (sempre o mais atual); os outros vêm do progressSummary que cada
// app.js já grava dentro do próprio serializeState() -- só aparecem se a
// pessoa já tiver ALGUM progresso salvo naquele idioma (senão não faz
// sentido mostrar "0%" de um idioma que ela nunca abriu).
async function buildLanguagesSummary(){
  const raw = await fetchOtherLanguagesRaw();
  return AVAILABLE_LANGUAGES.filter(l => l.enabled).map(l => {
    if (l.id === LANG_ID){
      const s = computeProgressSummary();
      return { id: l.id, name: languageDisplayName(l), flagSvg: l.flagSvg, levelLabel: s.levelLabel, pct: s.pct, isCurrent: true };
    }
    const other = CourseStorage.isPerSiteLanguage() ? CourseStorage.blockFor(raw, l.appKey, getUiLang()) : raw[l.appKey];
    if (!other) return null;
    if (other.progressSummary){
      const s = other.progressSummary;
      return { id: l.id, name: languageDisplayName(l), flagSvg: l.flagSvg, levelLabel: s.levelLabel, pct: s.pct, isCurrent: false };
    }
    // Progresso salvo ANTES de progressSummary existir (contas com
    // histórico anterior a este recurso) -- sem isto, o card do outro
    // idioma simplesmente nunca aparecia até a pessoa reabrir aquele site
    // pelo menos uma vez (o próximo saveState() de lá já grava o campo de
    // verdade). Calcula um resumo aproximado só com o que SEMPRE existiu em
    // unitProgress -- todo id de unidade já vem pré-populado desde a
    // inicialização do STATE daquele idioma -- sem precisar carregar o
    // content.js do outro site.
    const fallback = fallbackSummaryFromUnitProgress(other.unitProgress);
    if (!fallback) return null;
    return { id: l.id, name: languageDisplayName(l), flagSvg: l.flagSvg, levelLabel: null, pct: fallback.pct, isCurrent: false };
  }).filter(Boolean);
}

function fallbackSummaryFromUnitProgress(unitProgress){
  if (!unitProgress) return null;
  const ids = Object.keys(unitProgress);
  if (!ids.length) return null;
  const done = ids.filter(id => unitProgress[id]?.completed).length;
  if (done === 0) return null;
  return { pct: Math.round((done / ids.length) * 100) };
}

function profileDisplayName(profile){
  return profile?.display_name || CURRENT_USER?.user_metadata?.full_name || (CURRENT_USER ? CURRENT_USER.email?.split('@')[0] : t('profile.guestName'));
}

async function renderProfileView(){
  const wrap = document.getElementById('profile-content');
  if (!wrap) return;
  wrap.innerHTML = loadingHTML(t('profile.loading'));

  const langs = await buildLanguagesSummary();
  // Conquistas com níveis: uma por trilha (maior nível) + clássicas (shared/badge-tracks-app.js).
  const earnedBadges = ownBadgeShowcase();
  const specialBadges = await computeEarnedSpecialBadges();

  if (!CURRENT_USER){
    renderProfileBody(wrap, { profile: null, langs, earnedBadges, specialBadges, isGuest: true });
    renderSideRankingCard();
    return;
  }

  const [profile, earnedAtMap] = await Promise.all([ensureProfileLoaded(), fetchOwnBadgeEarnedAt()]);
  renderProfileBody(wrap, { profile, langs, earnedBadges, specialBadges, isGuest: false, earnedAtMap });
  renderSideRankingCard();
  if (typeof refreshFriendRequestCount === 'function') refreshFriendRequestCount();
}

function renderProfileBody(wrap, { profile, langs, earnedBadges, specialBadges, isGuest, earnedAtMap }){
  const name = profileDisplayName(profile);
  const initials = avatarInitials(name);
  const color = avatarColor(profile?.user_id || CURRENT_USER?.email || 'convidado');
  const bio = profile?.bio;

  const guestNote = isGuest ? `
    <div class="guest-warning">
      <span class="guest-warning-text">${t('profile.guestNote')}</span>
      <button class="guest-warning-link" id="profile-guest-login-prompt">${t('profile.guestLogin')}</button>
    </div>
  ` : '';

  // Passaporte (decisão da autora, 2026-11-24; CSS em shared/selos.css): cada idioma estudado é um carimbo; a barra
  // "Rumo ao próximo nível" é a do curso deste site (unidades do nível atual já completadas, computeProgressSummary).
  const carimbosHTML = langs.map(l => {
    const partes = (l.levelLabel || '').split('·').map(x => x.trim()).filter(Boolean);
    const rotulo = t('profile.passport.stampAria', { lang: l.name, level: partes.join(', ') || `${l.pct}%` });
    return `<div class="pp-carimbo" role="img" aria-label="${escapeAttr(rotulo)}">${l.flagSvg}<b>${escapeHTML(l.name)}</b>${partes.length ? `<span>${partes.map(escapeHTML).join('<br>')}</span>` : ''}</div>`;
  }).join('');
  const cursoAtual = langs.find(l => l.isCurrent) || langs[0];

  // Vitrine de conquistas: TODAS as ganhas, cada uma como selo (shared/selos.js). Sem nenhuma ainda: as 4 primeiras
  // aparecem como selos tracejados, bloqueados, como meta; tocar mostra como ganhar. "Ver todas" leva ao Progresso.
  const badgesHTML = earnedBadges.length ? `
    <div class="track-showcase profile-track-showcase selos-pagina">
      ${earnedBadges.map(v => seloHTML(v, { earnedAt: seloEarnedAtFor(v, earnedAtMap) })).join('')}
    </div>
  ` : `<p class="profile-empty-note">${t('profile.noBadges')}</p>
    <div class="track-showcase is-locked-preview selos-pagina">
      ${badgeTrackViews(STATE).slice(0, 4).map(v => seloHTML(Object.assign({}, v, { name: v.nameNext, level: 0, tier: null }), { bloqueada: true })).join('')}
    </div>`;

  // Badges especiais (Fundadora, Beta Tester...) ficam junto da identidade,
  // não misturados com a grade de conquistas por gameplay -- são sobre
  // QUEM a pessoa é pra plataforma, não o que ela jogou (ver SPECIAL_BADGES).
  const specialBadgesHTML = specialBadges?.length ? `
    <div class="profile-special-badges">
      ${specialBadges.map(b => `
        <div class="profile-special-badge" data-special-badge-id="${b.id}">
          <span class="profile-special-badge-icon">${b.icon}</span>
          <span class="profile-special-badge-name">${b.name}</span>
        </div>
      `).join('')}
    </div>
  ` : '';

  const avatarHTML = profile?.avatar_url
    ? `<img class="profile-avatar" src="${escapeAttr(profile.avatar_url)}" alt="${t('profile.avatarAlt')}">`
    : `<div class="profile-avatar" style="background:${color};">${initials}</div>`;

  wrap.innerHTML = `
    <div class="leaderboard-tabs profile-subnav" role="tablist" aria-label="${t('profile.subnavAria')}">
      <button class="leaderboard-tab active" data-tab="profile">${t('profile.tabOverview')}</button>
      <button class="leaderboard-tab" data-tab="goals">${t('profile.tabGoals')}</button>
      <button class="leaderboard-tab" data-tab="progress">${t('profile.tabProgress')}</button>
      <button class="leaderboard-tab" data-tab="friends">${t('profile.tabFriends')}</button>
    </div>
    ${guestNote}
    <section class="pp profile-hero" aria-label="${escapeAttr(name)}">
      <div class="pp-topo">
        ${avatarHTML}
        <div class="profile-name">${escapeHTML(name)}</div>
        ${profile ? `<div class="profile-username">@${escapeHTML(profile.username || '')}</div>` : ''}
      </div>
      ${bio ? `<p class="profile-bio">${escapeHTML(bio)}</p>` : ''}
      ${specialBadgesHTML}
      <div class="pp-picote" aria-hidden="true"></div>
      <div class="pp-base">
        <div class="pp-campos">
          <div class="pp-campo is-streak"><span class="pp-campo-l">${t('profile.streakLabel')}</span><span class="pp-campo-v"><span aria-hidden="true">🔥</span>${effectiveStreak()}</span></div>
          <div class="pp-campo is-xp"><span class="pp-campo-l">${t('profile.xpLabel')}</span><span class="pp-campo-v"><span aria-hidden="true">⭐</span>${STATE.xp}</span></div>
        </div>
        ${carimbosHTML ? `<div class="pp-carimbos${langs.length > 1 ? ' tem-varios' : ''}">${carimbosHTML}</div>` : ''}
      </div>
      ${cursoAtual ? `<div class="pp-rumo"><div class="pp-rumo-l"><span>${t('profile.passport.nextLevel')}</span><span>${cursoAtual.pct}%</span></div><div class="profile-lang-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${cursoAtual.pct}" aria-label="${escapeAttr(t('profile.passport.nextLevel'))}"><div style="width:${cursoAtual.pct}%;"></div></div></div>` : ''}
      <div class="pp-acoes">
        ${profile ? `<button class="profile-edit-btn" id="profile-edit-btn">${t('profile.editBtn')}</button>` : '<span></span>'}
        <button class="profile-stats-link" id="profile-stats-link">${t('profile.statsLink')}</button>
      </div>
    </section>

    <div class="profile-section selos-caixa">
      <div class="section-label">${t('profile.sectionBadges')} <span class="conquests-count">${earnedBadges.filter(b => !b.classic).length}/${badgeTrackViews(STATE).length}</span></div>
      ${badgesHTML}
      <button class="profile-stats-link" id="profile-badges-link">${t('profile.badgesLink')}</button>
    </div>
  `;

  // "Ver estatísticas completas" abre o Progresso no topo (números); "Ver todas" abre já nas Conquistas, no fim (2026-10-31).
  document.getElementById('profile-stats-link')?.addEventListener('click', () => { switchTab('progress'); window.scrollTo({ top: 0 }); });
  document.getElementById('profile-badges-link')?.addEventListener('click', () => switchTab('profile-badges'));
  document.getElementById('profile-edit-btn')?.addEventListener('click', () => openEditProfileModal(specialBadges));
  wireTrackChips(wrap, earnedBadges.length ? earnedBadges : badgeTrackViews(STATE).map(v => Object.assign({}, v, { name: v.nameNext })));
  wrap.querySelectorAll('.profile-special-badge[data-special-badge-id]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const b = specialBadges.find(x => x.id === el.dataset.specialBadgeId);
      if (b) showBadgeInfo(el, b.name, b.desc);
    });
  });
  // Passaporte que se monta ao abrir e conquista nova em carimbo (shared/movimento.js; autora, 2026-12-12).
  if (typeof movPerfilAbrir === 'function') movPerfilAbrir(wrap);
  document.getElementById('profile-guest-login-prompt')?.addEventListener('click', () => {
    localStorageSafeRemove(LAST_LANGUAGE_KEY);
    sessionStorageSafeSet(GUEST_MODE_FLAG, '0');
    CURRENT_USER = null;
    goToNeutralGate();
  });
}

// Escapa o campo "Sobre mim" antes de renderizar -- texto livre digitado
// pelo aluno, nunca deve ser interpretado como HTML.
// Também escapa aspas: o resultado é usado dentro de atributos HTML
// (aria-label, value, data-*), e sem isto um texto com `"` (nome de Deck
// vindo de um .apkg, frente de cartão importado) abriria um atributo novo.
function escapeHTML(str){
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// Escapa texto para uso DENTRO de um atributo HTML entre aspas (ex.: src="...").
// escapeHTML acima não troca aspas, então não serve para atributos.
function escapeAttr(str){
  return String(str == null ? '' : str).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Preview do avatar dentro do modal de edição -- mesma regra de fallback
// pra iniciais/cor do avatar principal (avatarInitials/avatarColor),
// chamada tanto ao abrir o modal quanto depois de um upload/remoção bem-
// sucedidos (sem precisar fechar e reabrir o modal pra ver o resultado).
function renderAvatarPreview(profile){
  const preview = document.getElementById('profile-edit-avatar-preview');
  const removeBtn = document.getElementById('profile-edit-avatar-remove-btn');
  if (!preview) return;
  if (profile?.avatar_url){
    preview.innerHTML = `<img src="${escapeAttr(profile.avatar_url)}" alt="${t('profile.avatarAlt')}">`;
    if (removeBtn) removeBtn.style.display = '';
  } else {
    const name = profileDisplayName(profile);
    const initials = avatarInitials(name);
    const color = avatarColor(profile?.user_id || CURRENT_USER?.email || 'convidado');
    preview.innerHTML = `<div class="profile-edit-avatar-initials" style="background:${color};">${initials}</div>`;
    if (removeBtn) removeBtn.style.display = 'none';
  }
}

// Popula o seletor de "badge em destaque" (aparece no Ranking, ver
// shared/leaderboard.js) com os badges ESPECIAIS que a pessoa já ganhou --
// nunca um badge de gameplay/Conquista (BADGES), ver o porquê no comentário
// de saveProfileEdits(). Só mostra a seção se houver pelo menos 1 badge
// especial: sem isso, quem ainda não ganhou nenhum veria um seletor vazio
// sem função nenhuma.
function renderFeaturedBadgeSelect(specialBadges, currentId){
  const row = document.getElementById('profile-edit-featured-badge-row');
  const select = document.getElementById('profile-edit-featured-badge');
  if (!row || !select) return;
  if (!specialBadges?.length){
    row.style.display = 'none';
    return;
  }
  row.style.display = '';
  const options = specialBadges.map(b => {
    // <option> só renderiza texto puro -- o ícone da Fundadora é um SVG
    // inline (não dá pra colocar dentro de <option>), então só prefixa com
    // o emoji quando o ícone realmente for um emoji simples.
    const iconText = (b.icon && !b.icon.startsWith('<')) ? `${b.icon} ` : '';
    return `<option value="${b.id}" ${b.id === currentId ? 'selected' : ''}>${iconText}${b.name}</option>`;
  }).join('');
  select.innerHTML = `<option value="">${t('profile.featuredNone')}</option>${options}`;
}

// País de origem: só aparece se a coluna existe no perfil (migration 072);
// sem a migration o campo some e nada quebra.
function renderProfileCountrySelect(p){
  const sel = document.getElementById('profile-edit-country');
  if (!sel) return;
  const supported = !!p && Object.prototype.hasOwnProperty.call(p, 'country') && typeof PROFILE_COUNTRIES !== 'undefined';
  const label = sel.previousElementSibling, hint = sel.nextElementSibling;
  [label, sel, hint].forEach(el => { if (el) el.style.display = supported ? '' : 'none'; });
  if (!supported) return;
  const lang = (typeof getUiLang === 'function' && getUiLang() === 'en') ? 'en' : 'pt-BR';
  sel.innerHTML = `<option value="">${t('ui.profileEdit.countryNone')}</option>` +
    PROFILE_COUNTRIES.map(c => `<option value="${c.code}">${profileCountryName(c.code, lang)}</option>`).join('');
  sel.value = p.country || '';
}

// Gênero (profile_private): só aparece se a tabela existe (migration 073).
function renderProfileGenderSelect(){
  const sel = document.getElementById('profile-edit-gender');
  if (!sel) return;
  const label = sel.previousElementSibling, hint = sel.nextElementSibling;
  [label, sel, hint].forEach(el => { if (el) el.style.display = PROFILE_PRIVATE_SUPPORTED ? '' : 'none'; });
  if (!PROFILE_PRIVATE_SUPPORTED) return;
  sel.innerHTML = `<option value="">${t('ui.profileEdit.genderNone')}</option>` +
    PROFILE_GENDERS.map(g => `<option value="${g}">${t('ui.profileEdit.gender.' + g)}</option>`).join('');
  sel.value = (PROFILE_PRIVATE_CACHE && PROFILE_PRIVATE_CACHE.gender) || '';
}

function openEditProfileModal(specialBadges){
  const modal = document.getElementById('profile-edit-modal');
  const p = PROFILE_CACHE;
  document.getElementById('profile-edit-display-name').value = p?.display_name || '';
  document.getElementById('profile-edit-username').value = p?.username || '';
  document.getElementById('profile-edit-bio').value = p?.bio || '';
  document.getElementById('profile-edit-bio-count').textContent = `${(p?.bio || '').length}/160`;
  renderProfileCountrySelect(p);
  renderProfileGenderSelect();
  document.getElementById('profile-edit-error').textContent = '';
  document.getElementById('profile-edit-avatar-error').textContent = '';
  document.getElementById('profile-edit-public-switch')?.setAttribute('aria-checked', p?.public_profile ? 'true' : 'false');
  renderFeaturedBadgeSelect(specialBadges, p?.featured_badge_id || '');
  renderAvatarPreview(p);
  modal.style.display = 'flex';
}

function closeEditProfileModal(){
  document.getElementById('profile-edit-modal').style.display = 'none';
}

function wireProfileEditModal(){
  const modal = document.getElementById('profile-edit-modal');
  if (!modal) return;

  document.getElementById('profile-edit-modal-close').addEventListener('click', closeEditProfileModal);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeEditProfileModal(); });

  // Avatar sobe/remove NA HORA (não espera o "Salvar" do form, que só cobre
  // nome/username/bio) -- mesmo padrão de "clicar já aplica" que o resto do
  // app usa pra ações de um clique só (ex. troca de tema, toggle de pinyin).
  const avatarInput = document.getElementById('profile-edit-avatar-input');
  const avatarError = document.getElementById('profile-edit-avatar-error');
  const changeBtn = document.getElementById('profile-edit-avatar-change-btn');
  const removeBtn = document.getElementById('profile-edit-avatar-remove-btn');

  changeBtn.addEventListener('click', () => avatarInput.click());

  avatarInput.addEventListener('change', async () => {
    const file = avatarInput.files[0];
    avatarInput.value = ''; // permite escolher o mesmo arquivo de novo depois
    if (!file) return;
    avatarError.textContent = '';
    changeBtn.disabled = true;
    changeBtn.textContent = t('profile.uploading');
    const result = await uploadAvatar(file);
    changeBtn.disabled = false;
    changeBtn.textContent = t('profile.changePhoto');
    if (!result.ok){
      avatarError.textContent = result.error;
      return;
    }
    renderAvatarPreview(result.profile);
    renderProfileView();
    showToast(t('profile.toast.photoUpdated'));
  });

  removeBtn.addEventListener('click', async () => {
    avatarError.textContent = '';
    removeBtn.disabled = true;
    const result = await removeAvatar();
    removeBtn.disabled = false;
    if (!result.ok){
      avatarError.textContent = result.error;
      return;
    }
    renderAvatarPreview(result.profile);
    renderProfileView();
    showToast(t('profile.toast.photoRemoved'));
  });

  const bioInput = document.getElementById('profile-edit-bio');
  bioInput.addEventListener('input', () => {
    document.getElementById('profile-edit-bio-count').textContent = `${bioInput.value.length}/160`;
  });

  // Só alterna o visual (aria-checked) -- diferente de theme-pref-switch/
  // cloze-mode-switch/feedback-sound-switch (que salvam na hora, fora de
  // um form), este vive DENTRO do form de Editar Perfil e só é lido/salvo
  // junto com nome/username/bio no submit abaixo, mesmo padrão dos outros
  // campos deste modal.
  document.getElementById('profile-edit-public-switch')?.addEventListener('click', (e) => {
    const checked = e.currentTarget.getAttribute('aria-checked') === 'true';
    e.currentTarget.setAttribute('aria-checked', checked ? 'false' : 'true');
  });

  document.getElementById('profile-edit-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const saveBtn = document.getElementById('profile-edit-save-btn');
    const errorEl = document.getElementById('profile-edit-error');
    errorEl.textContent = '';
    saveBtn.disabled = true;
    saveBtn.textContent = t('profile.saving');

    const result = await saveProfileEdits({
      displayName: document.getElementById('profile-edit-display-name').value,
      bio: bioInput.value,
      featuredBadgeId: document.getElementById('profile-edit-featured-badge')?.value,
      publicProfile: document.getElementById('profile-edit-public-switch')?.getAttribute('aria-checked') === 'true',
      country: document.getElementById('profile-edit-country')?.value,
      gender: document.getElementById('profile-edit-gender')?.value,
    });

    saveBtn.disabled = false;
    saveBtn.textContent = t('ui.profileEdit.save');

    if (!result.ok){
      errorEl.textContent = result.error;
      return;
    }
    closeEditProfileModal();
    renderProfileView();
    showToast(t('profile.toast.updated'));
  });
}

wireProfileEditModal();

// Subnav "Visão geral / Metas / Progresso" (ver artefato de navegação,
// decisão #11) aparece nos 3 views (view-profile, view-goals, view-progress)
// -- os dois últimos têm a marcação estática em cada languages/<lang>/index.html,
// o de Perfil é reinjetado a cada renderProfileBody(). Um único listener
// delegado no document cobre as três cópias sem precisar rewire a cada render.
document.addEventListener('click', (e) => {
  const btn = e.target.closest('.profile-subnav [data-tab]');
  if (btn) switchTab(btn.dataset.tab);
});
