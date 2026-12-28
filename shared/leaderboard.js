// ---------- Ranking semanal (Leaderboard) ----------
// XP semanal por conta, escrito por shared/auth.js:saveState() a cada save
// bem-sucedido -- ver shared/supabase_migrations/006_create_weekly_xp_table.sql.
// Um ranking "Geral" (soma de todos os idiomas habilitados) e um por
// idioma, mesma granularidade do card "Idiomas & progresso" do Meu Perfil.
// Só entra na lista quem já ganhou pelo menos 1 XP na semana corrente --
// 0 XP não aparece no ranking, mas a pessoa ainda pode visualizar
// normalmente (decisão explícita da autora).
//
// Depende de (todos carregados antes deste arquivo, mesma posição de
// shared/profile.js -- só referenciado dentro de função, nunca no
// top-level):
//   - languages/index.js        (AVAILABLE_LANGUAGES)
//   - shared/supabase-client.js (supabaseClient)
//   - shared/auth.js            (CURRENT_USER)
//   - shared/profile.js         (avatarInitials, avatarColor, escapeHTML,
//                                 SPECIAL_BADGES, fetchBadgeCatalog)
//   - shared/utils.js           (localStorageSafeGet, localStorageSafeSet)

const LEADERBOARD_TOP_N = 50;
let LEADERBOARD_SCOPE = 'all'; // 'all' ou o appKey de um idioma específico
// Aba de cima do Ranking: 'all' (Geral, padrão -- sempre abre nela) ou
// 'friends' (você + seus amigos aceitos, ver shared/friends.js / migration 073).
// O card da lateral tem seu próprio estado, mas usa as MESMAS funções de dados.
let LEADERBOARD_MODE = 'all';
let SIDE_RANKING_MODE = 'all';
// "Ver ranking completo" do card leva à tela já na aba que o card mostrava;
// qualquer outra entrada (menu, sidebar, notificação) abre SEMPRE em Geral.
let LEADERBOARD_PENDING_MODE = null;
// Aba 'classroom' (Turma, migration 124): só aparece para quem está em alguma turma (aluno com vínculo ativo)
// ou é a professora dona dela. Lista das turmas buscada ao abrir o Ranking; a escolhida fica em LEADERBOARD_CLASSROOM_ID.
let LEADERBOARD_ROOMS = null;
let LEADERBOARD_CLASSROOM_ID = null;
// Contadores de requisição: se a pessoa troca de aba rápido, só a última resposta desenha.
let LEADERBOARD_RENDER_SEQ = 0;
let SIDE_RANKING_RENDER_SEQ = 0;
function openLeaderboardView(){
  LEADERBOARD_MODE = LEADERBOARD_PENDING_MODE || 'all';
  LEADERBOARD_PENDING_MODE = null;
  LEADERBOARD_ROOMS = null;
  return renderLeaderboardView();
}

async function fetchClassroomRankingRooms(){
  const { data, error } = await supabaseClient.rpc('classroom_ranking_rooms');
  if (error){ console.error('Erro ao carregar as turmas do ranking:', error); return []; }
  return data || [];
}

// Ranking da turma: os alunos da turma com vínculo ativo, XP da semana no idioma da turma. Mesmo formato de linha
// de fetchFriendsLeaderboard(); quem ainda não pontuou vem no fim com 0. null = falhou.
async function fetchClassroomLeaderboard(classroomId, weekStart){
  const { data, error } = await supabaseClient.rpc('classroom_leaderboard', { p_classroom_id: classroomId, p_week: weekStart });
  if (error){ console.error('Erro ao carregar ranking da turma:', error); return null; }
  return (data || []).map((r, i) => ({
    user_id: r.user_id,
    amount: r.amount,
    rank: i + 1,
    profile: { user_id: r.user_id, username: r.username, display_name: r.display_name, avatar_url: r.avatar_url, featured_badge_id: r.featured_badge_id },
  }));
}

// Última posição vista pela PRÓPRIA pessoa, guardada localmente -- é o que
// permite animar "subiu/desceu" ao reabrir o Ranking (ver o final de
// renderLeaderboardView()). De propósito só local (localStorage, não uma
// coluna no banco): é sobre o que ESTE dispositivo viu da última vez,
// mesmo padrão de estado efêmero de UI já usado em CLOZE_MODE_KEY/
// THEME_STORAGE_KEY -- não precisa sincronizar entre aparelhos nem
// sobreviver a nada além da próxima visita.
const LEADERBOARD_LAST_RANK_KEY = 'leaderboard_last_rank';

// Mesma lógica de currentWeekStart() em cada app.js (segunda-feira da
// semana corrente, formato 'YYYY-MM-DD') -- duplicada aqui de propósito:
// este arquivo carrega ANTES de app.js (ver header), não pode depender de
// uma função definida só lá. Se a regra de "início de semana" mudar um
// dia, os dois lugares precisam mudar juntos.
function leaderboardCurrentWeekStart(){
  const d = new Date();
  const diffToMonday = d.getDay() === 0 ? -6 : 1 - d.getDay();
  const monday = new Date(d);
  monday.setDate(d.getDate() + diffToMonday);
  return `${monday.getFullYear()}-${String(monday.getMonth()+1).padStart(2,'0')}-${String(monday.getDate()).padStart(2,'0')}`;
}

// "N dias restantes" até a semana reiniciar (segunda-feira que vem), como
// na referência original (Busuu/Duolingo) -- prioriza a sensação de prazo/
// competição em vez de uma data que a pessoa precisa fazer conta pra
// entender. Segunda-feira = 7 dias restantes (a semana inteira ainda pela
// frente), domingo = 1 (último dia antes do reset).
function leaderboardDaysRemaining(weekStart){
  const start = new Date(`${weekStart}T00:00:00`);
  const msPerDay = 24 * 60 * 60 * 1000;
  const dayIndex = Math.floor((Date.now() - start.getTime()) / msPerDay);
  const clamped = Math.min(Math.max(dayIndex, 0), 6);
  return 7 - clamped;
}

function leaderboardDaysRemainingLabel(weekStart){
  const days = leaderboardDaysRemaining(weekStart);
  return tp('leaderboard.daysLeft', days);
}

// Soma o XP de todas as linhas da semana (todos os idiomas, se scope
// 'all', ou só um language_app_key) por user_id, no CLIENTE -- supabase-js
// não faz GROUP BY sem uma view/RPC dedicada, e o público desta
// plataforma ainda é pequeno o suficiente pra isso (mesmo raciocínio de
// fetchAllProfiles() em shared/admin-badges.js: primeiro lugar a
// revisitar se crescer muito).
async function fetchLeaderboard(scope, weekStart){
  let query = supabaseClient.from('weekly_xp').select('user_id, amount').eq('week_start', weekStart);
  if (scope !== 'all') query = query.eq('language_app_key', scope);
  const { data, error } = await query;
  if (error){ console.error('Erro ao carregar ranking:', error); return []; }

  const totals = new Map();
  (data || []).forEach(row => totals.set(row.user_id, (totals.get(row.user_id) || 0) + row.amount));
  const ranked = [...totals.entries()]
    .filter(([, amount]) => amount > 0)
    .map(([user_id, amount]) => ({ user_id, amount }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, LEADERBOARD_TOP_N);
  if (!ranked.length) return [];

  // featured_badge_id junto com o resto do perfil -- é o badge que a
  // própria pessoa escolheu destacar (ver "Badge em destaque" no modal de
  // editar perfil), não precisa de consulta separada.
  // 080: profile_cards (conta privada aparece com nome, sem foto).
  const profiles = await fetchProfileCards(ranked.map(r => r.user_id));
  const byId = Object.fromEntries((profiles || []).map(p => [p.user_id, p]));
  return ranked.map((r, i) => ({ ...r, rank: i + 1, profile: byId[r.user_id] || null }));
}

// Ranking de amigos: você + amigos aceitos, mesma semana/escopo do Geral. Mesmo
// formato de linha de fetchLeaderboard() ({user_id, amount, rank, profile}),
// então as duas telas desenham Geral e Amigos pelo mesmo código. Amigos com 0
// XP entram no fim (num grupo pequeno é útil ver quem ainda não pontuou).
async function fetchFriendsLeaderboard(scope, weekStart){
  const { data, error } = await supabaseClient.rpc('friends_leaderboard', { p_scope: scope, p_week: weekStart });
  if (error){ console.error('Erro ao carregar ranking de amigos:', error); return null; }
  return (data || []).map((r, i) => ({
    user_id: r.user_id,
    amount: r.amount,
    rank: i + 1,
    profile: { user_id: r.user_id, username: r.username, display_name: r.display_name, avatar_url: r.avatar_url, featured_badge_id: r.featured_badge_id },
  }));
}

// Chamada por shared/friends.js depois de aceitar/desfazer amizade.
function refreshFriendsRankingViews(){
  renderSideRankingCard();
  if (document.getElementById('view-leaderboard')?.classList.contains('active')) renderLeaderboardView();
}

// Card "Ranking" -- teaser dos 3 primeiros do ranking Geral da semana + a
// posição da própria pessoa se ela não estiver entre eles, reaproveitando
// fetchLeaderboard() (mesma fonte de dados do Ranking completo, sem
// duplicar a consulta/lógica de soma por usuário). Só existe na sidebar
// desktop -- a versão que vivia embutida dentro de Perfil foi removida por
// ser redundante (Ranking já tem aba própria, alcançável no celular pelo
// menu "Mais"). O alvo continua sendo resolvido por id (em vez de um único
// elemento fixo) só por simetria com renderDailyChallengesStrip(), caso um
// segundo alvo volte a existir no futuro.
async function renderSideRankingCard(){
  const targets = ['side-ranking-body']
    .map(id => document.getElementById(id))
    .filter(el => {
      if (!el) return false;
      // O card da sidebar sempre existe no DOM (escondido por CSS abaixo de
      // 900px) -- não vale gastar uma consulta ao Supabase pra um card que
      // o aluno no celular nunca vê.
      const cards = el.closest('.right-cards');
      return !cards || getComputedStyle(cards).display !== 'none';
    });
  if (!targets.length) return;
  const loggedIn = !!(typeof CURRENT_USER !== 'undefined' && CURRENT_USER);
  if (!loggedIn) SIDE_RANKING_MODE = 'all';
  const mode = SIDE_RANKING_MODE;
  targets.forEach(body => { body.innerHTML = loadingHTML(t('leaderboard.loading')); });
  const weekStart = leaderboardCurrentWeekStart();
  const seq = ++SIDE_RANKING_RENDER_SEQ;
  const rows = mode === 'friends' ? await fetchFriendsLeaderboard('all', weekStart) : await fetchLeaderboard('all', weekStart);
  if (seq !== SIDE_RANKING_RENDER_SEQ) return;

  const tabsHTML = loggedIn ? `
    <div class="side-ranking-tabs" role="tablist" aria-label="${t('friends.mode.aria')}">
      <button type="button" class="side-ranking-tab ${mode === 'friends' ? 'active' : ''}" role="tab" aria-selected="${mode === 'friends'}" data-side-mode="friends">${t('friends.mode.friends')}</button>
      <button type="button" class="side-ranking-tab ${mode === 'all' ? 'active' : ''}" role="tab" aria-selected="${mode === 'all'}" data-side-mode="all">${t('friends.mode.all')}</button>
    </div>` : '';

  let html = tabsHTML;
  let linkLabel = t('leaderboard.viewFull');
  if (mode === 'friends' && rows === null){
    html += `<p class="profile-empty-note">${t('friends.rank.loadError')}</p>`;
  } else if (mode === 'friends' && (rows || []).length <= 1){
    html += `<p class="profile-empty-note">${t('friends.rank.sideNoFriends')}</p>`;
    linkLabel = t('friends.rank.addFriendLink');
  } else if (!(rows || []).length){
    html += `<p class="profile-empty-note">${t('leaderboard.sideEmpty')}</p>`;
  } else {
    const top3 = rows.slice(0, 3);
    const me = CURRENT_USER ? rows.find(r => r.user_id === CURRENT_USER.id) : null;
    const rowHTML = (r) => {
      const name = r.profile?.display_name || r.profile?.username || t('leaderboard.anonymous');
      const isMe = !!(CURRENT_USER && r.user_id === CURRENT_USER.id);
      return `
        <div class="side-ranking-row ${isMe ? 'me' : ''}">
          <span class="side-ranking-rank">${leaderboardRankBadge(r.rank)}</span>
          <span class="side-ranking-name">${escapeHTML(name)}</span>
          <span>${r.amount}</span>
        </div>
      `;
    };
    html += top3.map(rowHTML).join('') + (me && me.rank > 3 ? rowHTML(me) : '');
  }
  html += `<button class="side-card-link" data-side-link="${mode === 'friends' && (rows || []).length <= 1 ? 'add' : 'full'}">${linkLabel}</button>`;
  targets.forEach(body => {
    body.innerHTML = html;
    body.querySelectorAll('[data-side-mode]').forEach(btn => {
      btn.addEventListener('click', () => { SIDE_RANKING_MODE = btn.dataset.sideMode; renderSideRankingCard(); });
    });
    body.querySelector('.side-card-link').addEventListener('click', (e) => {
      if (e.currentTarget.dataset.sideLink === 'add'){ switchTab('friends'); return; }
      // "Ver ranking completo" abre na mesma aba que o card está mostrando.
      LEADERBOARD_PENDING_MODE = mode;
      switchTab('leaderboard');
    });
  });
}

// ---------- pódio + "faltam X XP" (Ranking completo e Perfil > Amigos) ----------
// Mesmo formato de linha de fetchLeaderboard/fetchFriendsLeaderboard ({user_id,
// amount, rank, profile}). Textos com prefixo friends.* porque nasceram na aba
// Amigos (docs/historico/15); valem para os dois rankings.
function leaderboardFirstName(profile){
  const full = profile?.display_name || profile?.username || t('leaderboard.anonymous');
  return full.split(/\s+/)[0];
}

function leaderboardAvatarHTML(profile, userId){
  const name = profile?.display_name || profile?.username || t('leaderboard.anonymous');
  return profile?.avatar_url
    ? `<img class="lb-pod-avatar" src="${escapeAttr(profile.avatar_url)}" alt="">`
    : `<div class="lb-pod-avatar" style="background:${avatarColor(userId)};" aria-hidden="true">${avatarInitials(name)}</div>`;
}

function leaderboardPodiumHTML(rows, me){
  const top = rows.slice(0, 3);
  if (top.length < 2) return '';
  // Ordem visual de pódio: 2º, 1º, 3º.
  const order = [top[1], top[0], top[2]].filter(Boolean);
  return `<div class="lb-podium" style="--pods:${order.length}">${order.map(r => {
    const isMe = r.user_id === me;
    const name = isMe ? t('friends.week.you') : leaderboardFirstName(r.profile);
    return `<div class="lb-pod pos-${r.rank} ${isMe ? 'is-me' : ''}" data-podium-user="${escapeAttr(r.user_id)}">
      ${leaderboardAvatarHTML(r.profile, r.user_id)}
      <span class="lb-pod-name">${escapeHTML(name)}</span>
      <span class="lb-pod-xp">${Number(r.amount || 0)} XP</span>
      <div class="lb-pod-step" aria-label="${escapeAttr(t('friends.week.place', { n: r.rank }))}">${r.rank}</div>
    </div>`;
  }).join('')}</div>`;
}

// "Faltam X XP para você passar Fulano" = XP de quem está logo acima - meu XP + 1
// (passar, não empatar). Líder vê a vantagem; empate no topo e semana zerada têm frase própria.
function leaderboardDuelHTML(rows, me){
  const i = rows.findIndex(r => r.user_id === me);
  if (i < 0 || rows.length < 2) return '';
  const mine = Number(rows[i].amount || 0);
  if (rows.every(r => !Number(r.amount))) return `<div class="lb-duel"><p>${t('friends.duel.noOne')}</p></div>`;
  if (i === 0){
    const second = rows[1];
    const lead = mine - Number(second.amount || 0);
    const secondName = `<strong>${escapeHTML(leaderboardFirstName(second.profile))}</strong>`;
    const text = lead > 0 ? tp('friends.duel.ahead', lead, { name: secondName }) : t('friends.duel.tie', { name: secondName });
    return `<div class="lb-duel is-ahead"><p>${text}</p></div>`;
  }
  const above = rows[i - 1];
  const target = Number(above.amount || 0);
  const need = target - mine + 1;
  const pct = target > 0 ? Math.max(4, Math.min(100, Math.round((mine / target) * 100))) : 0;
  const aboveName = escapeHTML(leaderboardFirstName(above.profile));
  return `<div class="lb-duel">
    <p>${tp('friends.duel.behind', need, { name: `<strong>${aboveName}</strong>` })}</p>
    <div class="lb-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${target}" aria-valuenow="${mine}"><i style="width:${pct}%"></i></div>
    <div class="lb-bar-labels"><span>${t('friends.week.you')} ${mine}</span><span>${aboveName} ${target}</span></div>
  </div>`;
}

function leaderboardRankBadge(rank){
  if (rank === 1) return '🥇';
  if (rank === 2) return '🥈';
  if (rank === 3) return '🥉';
  return rank;
}

// Resolve um featured_badge_id pro ícone+nome certos -- só procura em
// SPECIAL_BADGES (Fundadora/Beta Tester/premium, quando existir) e no
// catálogo criado pela admin (badge_catalog), NUNCA em BADGES (gameplay):
// Badge (identidade -- favor especial, assinatura premium, concedido pela
// admin ou requisito automático como Beta Tester) e Conquista (gameplay --
// Primeiro Passo, 100 XP...) são coisas DIFERENTES por design, não só uma
// questão técnica de esse conjunto ser diferente por idioma -- só Badges
// entram na vitrine "em destaque" do Ranking, Conquistas ficam só na seção
// própria do Perfil (ver o comentário de saveProfileEdits em
// shared/profile.js).
// gender: só para o badge da própria pessoa (o gênero das outras é privado); sem ele, o nome sai na forma neutra.
function resolveFeaturedBadge(badgeId, catalog, gender){
  if (!badgeId) return null;
  const special = SPECIAL_BADGES.find(b => b.id === badgeId);
  if (special) return { icon: special.icon, name: special.name, desc: special.desc };
  const custom = (catalog || []).find(b => b.id === badgeId);
  if (custom) return { icon: custom.icon, name: catalogBadgeText(custom.id, 'name', custom.name, gender), desc: catalogBadgeText(custom.id, 'desc', custom.description) };
  return null;
}

// Todos os badges de identidade concedidos a um user_id QUALQUER (não só
// CURRENT_USER, ao contrário de fetchGrantedBadgeIds() em shared/profile.js,
// que só serve pro próprio perfil) -- usado no popup de perfil público do
// Ranking pra listar TUDO que a pessoa já ganhou, não só o único badge "em
// destaque" que aparece na linha da lista. Desde a 165 (P-050) a regra de
// leitura de badge_grants segue a privacidade do perfil: perfil privado só é
// lido pela própria conta, amiga aceita, professora com vínculo e admin; para os
// outros a lista volta vazia (fica só a conquista em destaque, de profiles).
async function fetchUserBadgeGrants(userId){
  const { data, error } = await supabaseClient
    .from('badge_grants')
    .select('badge_id')
    .eq('user_id', userId);
  if (error){ console.error('Erro ao carregar badges do perfil:', error); return []; }
  return (data || []).map(r => r.badge_id);
}

// Badges de GAMEPLAY (BADGES, catálogo do idioma atualmente carregado) já
// ganhos por um user_id QUALQUER -- ver shared/supabase_migrations/017 pro
// porquê de existir uma tabela pública separada de `progress` (privada).
// Só resolve contra o BADGES do idioma em que este site está rodando: ver
// resolveFeaturedBadge() pro mesmo raciocínio aplicado ao badge em destaque.
async function fetchUserEarnedBadges(userId){
  const { data, error } = await supabaseClient
    .from('earned_badges')
    .select('badge_id, language_app_key, earned_at')
    .eq('user_id', userId);
  if (error){ console.error('Erro ao carregar conquistas do perfil:', error); return []; }
  // C4: conquista de curso só do idioma atual; conquista da conta, de qualquer idioma.
  const linhas = (data || []).filter(r => r.language_app_key === APP_KEY || AccountProgress.isAccountBadge(r.badge_id));
  const ids = new Set(linhas.map(r => r.badge_id));
  const datas = {}; linhas.forEach(r => { datas[r.badge_id] = r.earned_at; });
  // Conquistas com níveis: uma por trilha (maior nível, inclusive das conquistas antigas) + clássicas.
  // earnedAt = data do nível mostrado (selo com data só nas conquistas novas, shared/selos.js).
  return summarizeBadgeIds([...ids]).map(d => Object.assign(d, { earnedAt: datas[d.id] || '' }));
}

async function renderLeaderboardView(){
  const wrap = document.getElementById('leaderboard-content');
  if (!wrap) return;
  wrap.innerHTML = loadingHTML(t('leaderboard.loading'));
  const renderSeq = ++LEADERBOARD_RENDER_SEQ;

  const weekStart = leaderboardCurrentWeekStart();
  const scope = LEADERBOARD_SCOPE;
  // Catálogo só é buscado se algum badge em destaque de fato precisar dele
  // -- fetchLeaderboard() já roda em paralelo com isso.
  const loggedIn = !!(typeof CURRENT_USER !== 'undefined' && CURRENT_USER);
  if (!loggedIn) LEADERBOARD_MODE = 'all';
  if (loggedIn && LEADERBOARD_ROOMS === null) LEADERBOARD_ROOMS = await fetchClassroomRankingRooms();
  if (renderSeq !== LEADERBOARD_RENDER_SEQ) return;
  const rooms = loggedIn ? (LEADERBOARD_ROOMS || []) : [];
  if (LEADERBOARD_MODE === 'classroom' && !rooms.length) LEADERBOARD_MODE = 'all';
  const mode = LEADERBOARD_MODE;
  if (!rooms.some(c => c.id === LEADERBOARD_CLASSROOM_ID)) LEADERBOARD_CLASSROOM_ID = rooms[0]?.id ?? null;
  const room = rooms.find(c => c.id === LEADERBOARD_CLASSROOM_ID) || null;
  const [fetched, catalog] = await Promise.all([
    mode === 'friends' ? fetchFriendsLeaderboard(scope, weekStart)
      : mode === 'classroom' ? fetchClassroomLeaderboard(room.id, weekStart)
      : fetchLeaderboard(scope, weekStart),
    fetchBadgeCatalog(),
  ]);
  if (renderSeq !== LEADERBOARD_RENDER_SEQ) return; // chegou uma troca de aba mais nova
  const loadFailed = (mode === 'friends' || mode === 'classroom') && fetched === null;
  const rows = fetched || [];
  // Sem nenhum amigo, o ranking de amigos só teria você: mostra o convite.
  const noFriendsYet = mode === 'friends' && !loadFailed && rows.length <= 1;
  const emptyRoom = mode === 'classroom' && !loadFailed && !rows.length;

  // role="tablist"/"tab": são páginas alternativas do mesmo painel (Geral /
  // um idioma por vez), não botões soltos -- deixa um leitor de tela
  // anunciar "aba X de Y, selecionada" em vez de só "botão".
  const scopeTabsHTML = [
    { key: 'all', label: t('leaderboard.tabAll') },
    ...AVAILABLE_LANGUAGES.filter(l => l.enabled).map(l => ({ key: l.appKey, label: languageDisplayName(l) })),
  ].map(tab => `<button class="leaderboard-tab ${tab.key === scope ? 'active' : ''}" role="tab" aria-selected="${tab.key === scope}" data-scope="${tab.key}">${tab.label}</button>`).join('');

  const modeTabsHTML = loggedIn ? `
    <div class="leaderboard-tabs leaderboard-mode-tabs" role="tablist" aria-label="${t('friends.mode.aria')}">
      <button class="leaderboard-tab ${mode === 'friends' ? 'active' : ''}" role="tab" aria-selected="${mode === 'friends'}" data-mode="friends">👥 ${t('friends.mode.friends')}</button>
      <button class="leaderboard-tab ${mode === 'all' ? 'active' : ''}" role="tab" aria-selected="${mode === 'all'}" data-mode="all">🌎 ${t('friends.mode.all')}</button>
      ${rooms.length ? `<button class="leaderboard-tab ${mode === 'classroom' ? 'active' : ''}" role="tab" aria-selected="${mode === 'classroom'}" data-mode="classroom">🏫 ${t('leaderboard.mode.classroom')}</button>` : ''}
    </div>` : '';
  // Na Turma o idioma é o da turma: no lugar de Geral/idiomas, a escolha da turma (só quando há mais de uma).
  const roomLang = (key) => { const l = AVAILABLE_LANGUAGES.find(x => x.appKey === key); return l ? languageDisplayName(l) : ''; };
  const roomTabsHTML = mode === 'classroom' && rooms.length > 1 ? `
    <div class="leaderboard-tabs" role="tablist" aria-label="${t('leaderboard.classroom.roomsAria')}">${rooms.map(c =>
      `<button class="leaderboard-tab ${c.id === LEADERBOARD_CLASSROOM_ID ? 'active' : ''}" role="tab" aria-selected="${c.id === LEADERBOARD_CLASSROOM_ID}" data-classroom="${c.id}">${escapeHTML(c.name)}</button>`).join('')}</div>` : '';

  const emptyHTML = loadFailed ? `
    <div class="review-empty"><div class="big-emoji">⚠️</div><h3>${t('friends.rank.failTitle')}</h3>
      <p>${t('friends.rank.failText')}</p><button type="button" class="btn btn-secondary" id="leaderboard-retry">${t('friends.retry')}</button></div>`
    : emptyRoom ? `
    <div class="review-empty"><div class="big-emoji">🏫</div><h3>${t('leaderboard.classroom.emptyTitle')}</h3>
      <p>${t('leaderboard.classroom.emptyText')}</p></div>`
    : noFriendsYet ? `
    <div class="review-empty leaderboard-empty-friends"><div class="big-emoji">👥</div><h3>${t('friends.rank.noFriendsTitle')}</h3>
      <p>${t('friends.rank.noFriendsText')}</p>
      <button type="button" class="btn btn-primary" id="leaderboard-add-friends">${t('friends.rank.noFriendsBtn')}</button></div>`
    : `
    <div class="review-empty">
      <div class="big-emoji">🏆</div>
      <h3>${t('leaderboard.emptyTitle')}</h3>
      <p>${t('leaderboard.emptyText')}</p>
    </div>`;

  const rowsHTML = (rows.length && !noFriendsYet && !loadFailed && !emptyRoom) ? rows.map(r => {
    const isMe = !!(CURRENT_USER && r.user_id === CURRENT_USER.id);
    // Sem @username na linha -- o username é um identificador gerado pelo
    // sistema (ver createInitialProfile / migration 060), não o nome pelo
    // qual a pessoa se reconhece; o nome exibido (ou o próprio identificador
    // como texto simples, se ela nunca tiver definido um nome) basta.
    const name = r.profile?.display_name || r.profile?.username || t('leaderboard.anonymous');
    const initials = avatarInitials(name);
    const color = avatarColor(r.user_id);
    const avatarHTML = r.profile?.avatar_url
      ? `<img class="leaderboard-avatar" src="${escapeAttr(r.profile.avatar_url)}" alt="${t('leaderboard.avatarAlt')}">`
      : `<div class="leaderboard-avatar" style="background:${color};">${initials}</div>`;
    const featured = resolveFeaturedBadge(r.profile?.featured_badge_id, catalog, (typeof CURRENT_USER !== 'undefined' && CURRENT_USER && r.user_id === CURRENT_USER.id) ? ownProfileGender() : null);
    const badgeHTML = featured
      ? `<span class="leaderboard-featured-badge" aria-hidden="true" title="${escapeHTML(featured.name)}">${featured.icon}</span>`
      : '';
    // Uma única linha vira vários elementos visuais (rank/avatar/nome/badge/
    // XP) -- pra quem usa leitor de tela isso soaria como fragmentos soltos
    // sem essa descrição resumida na própria linha (role="listitem" +
    // aria-label), então os pedaços visuais internos ficam aria-hidden.
    const rowLabel = [
      t('leaderboard.rowPosition', { rank: r.rank }),
      name,
      isMe ? t('leaderboard.rowYou') : null,
      featured ? t('leaderboard.rowBadge', { name: featured.name }) : null,
      `${r.amount} XP`,
    ].filter(Boolean).join(', ');
    return `
      <div class="leaderboard-row ${isMe ? 'me' : ''}" role="listitem" aria-label="${escapeHTML(rowLabel)}" data-user-id="${r.user_id}">
        <div class="leaderboard-rank" aria-hidden="true">${leaderboardRankBadge(r.rank)}</div>
        ${avatarHTML}
        <div class="leaderboard-info">
          <div class="leaderboard-name" aria-hidden="true">
            <span class="leaderboard-name-text">${escapeHTML(name)}</span>${badgeHTML}${isMe ? ` <span class="leaderboard-you-tag">${t('leaderboard.youTag')}</span>` : ''}
          </div>
        </div>
        <div class="leaderboard-xp" aria-hidden="true">⭐ ${r.amount}</div>
      </div>
    `;
  }).join('') : emptyHTML;

  // Pódio dos 3 primeiros e "faltam X XP" acima da lista (cara de jogo, docs/historico/15).
  // A lista continua completa embaixo (leitor de tela e posição de cada um).
  const meId = (CURRENT_USER && CURRENT_USER.id) || null;
  const showGame = rows.length >= 2 && !noFriendsYet && !loadFailed && !emptyRoom;
  const gameHTML = showGame ? `<div class="lb-game">${leaderboardPodiumHTML(rows, meId)}${leaderboardDuelHTML(rows, meId)}</div>` : '';

  wrap.innerHTML = `
    <div class="leaderboard-week-label"><span class="lb-days-pill">⏳ ${leaderboardDaysRemainingLabel(weekStart)}</span></div>
    ${modeTabsHTML}
    ${mode === 'classroom' ? roomTabsHTML : `<div class="leaderboard-tabs" role="tablist" aria-label="${t('leaderboard.scopeAria')}">${scopeTabsHTML}</div>`}
    ${gameHTML}
    <div class="leaderboard-list" role="list">${rowsHTML}</div>
    <p class="leaderboard-footnote">${mode === 'friends' ? t('friends.rank.footnoteFriends')
      : mode === 'classroom' ? t('leaderboard.classroom.footnote', { name: escapeHTML(room?.name || ''), lang: roomLang(room?.language_app_key) })
      : t('leaderboard.footnote')}</p>
  `;

  wrap.querySelectorAll('[data-mode]').forEach(btn => {
    btn.addEventListener('click', () => { LEADERBOARD_MODE = btn.dataset.mode; renderLeaderboardView(); });
  });
  wrap.querySelectorAll('[data-classroom]').forEach(btn => {
    btn.addEventListener('click', () => { LEADERBOARD_CLASSROOM_ID = Number(btn.dataset.classroom); renderLeaderboardView(); });
  });
  wrap.querySelector('#leaderboard-retry')?.addEventListener('click', renderLeaderboardView);
  wrap.querySelector('#leaderboard-add-friends')?.addEventListener('click', () => switchTab('friends'));

  wrap.querySelectorAll('[data-scope]').forEach(btn => {
    btn.addEventListener('click', () => {
      LEADERBOARD_SCOPE = btn.dataset.scope;
      renderLeaderboardView();
    });
  });

  // Clicar em qualquer linha (a própria incluída) abre o preview do
  // perfil -- "isso deve ser possível para todos". Fase 1 do perfil público
  // (ver CLAUDE.md) trocou o que o modal busca (identidade+badges+progresso
  // por idioma via @username, não mais posição/XP da semana desta linha) --
  // shared/public-profile.js faz sua PRÓPRIA busca a partir do @username,
  // então não precisa mais do `row`/`catalog` já carregados aqui.
  wrap.querySelectorAll('.leaderboard-row[data-user-id], .lb-pod[data-podium-user]').forEach(el => {
    el.addEventListener('click', () => {
      const row = rows.find(r => r.user_id === (el.dataset.userId || el.dataset.podiumUser));
      const username = row?.profile?.username;
      if (username && typeof openPublicProfileModalForUsername === 'function') openPublicProfileModalForUsername(username);
    });
  });

  // Leva direto pra posição da pessoa ao abrir a tela -- "onde eu estou?"
  // sem precisar rolar manualmente uma lista que pode ter dezenas de
  // pessoas. Roda ANTES de qualquer transform de animação (abaixo) --
  // scrollIntoView usa a posição real renderizada, então precisa medir a
  // linha ainda no lugar final, não deslocada pelo início da animação.
  const meRow = wrap.querySelector('.leaderboard-row.me');
  meRow?.scrollIntoView({ block: 'center' });

  // A animação/notificação de "subiu/desceu" é só do ranking Geral (ver abaixo).
  if (mode === 'all') animateOwnRowRankChange(meRow, scope, weekStart, rows);
}

// "Bloco desliza ultrapassando quem estava acima/abaixo", como na
// referência -- compara a posição desta visita com a última vista NESTE
// dispositivo (mesma semana/escopo) e, se mudou, desloca a linha pra onde
// ela estava antes e anima de volta pro lugar (translateY), dando a
// sensação de ter subido ou caído. Sem posição anterior pra comparar
// (primeira vez vendo essa semana/escopo, ou pessoa fora do ranking) não
// tem o que animar -- só atualiza o valor guardado pra próxima vez.
function animateOwnRowRankChange(meRow, scope, weekStart, rows){
  if (!CURRENT_USER) return;
  const meRank = rows.find(r => r.user_id === CURRENT_USER.id)?.rank;
  if (!meRank) return;

  let prev = null;
  try{ prev = JSON.parse(localStorageSafeGet(LEADERBOARD_LAST_RANK_KEY) || 'null'); }catch(e){ prev = null; }

  const sameContext = prev && prev.scope === scope && prev.weekStart === weekStart;
  const rankChanged = sameContext && prev.rank !== meRank;
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Subiu: a linha desliza passando pelos outros e o número acompanha (movRankingSubiu, shared/movimento.js; autora, 2026-12-16).
  // Desceu (ou sem movimento.js): o deslize simples de sempre.
  const subiuAnimado = meRow && rankChanged && !reduceMotion && meRank < prev.rank
    && typeof movRankingSubiu === 'function' && movRankingSubiu(meRow, prev.rank, meRank, leaderboardRankBadge);
  if (meRow && rankChanged && !reduceMotion && !subiuAnimado){
    const rowHeight = meRow.getBoundingClientRect().height;
    const offset = (prev.rank - meRank) * rowHeight; // positivo = subiu (linha começa deslocada pra baixo, desliza pra cima)
    meRow.style.transition = 'none';
    meRow.style.transform = `translateY(${offset}px)`;
    meRow.getBoundingClientRect(); // força reflow antes de religar a transição
    requestAnimationFrame(() => {
      meRow.style.transition = '';
      meRow.style.transform = 'translateY(0)';
    });
  }

  localStorageSafeSet(LEADERBOARD_LAST_RANK_KEY, JSON.stringify({ scope, weekStart, rank: meRank }));

  // Fase 4 do sistema de notificações (seção 18: "Ranking -- mudança de
  // posição"). Só no escopo Geral -- é o que a maioria das pessoas
  // acompanha; mudanças por idioma ficariam barulhentas demais (cada
  // troca de posição em cada idioma vira um evento). typeof guard porque
  // este arquivo roda em toda visita ao Ranking, inclusive antes de
  // shared/notifications.js existir em algum contexto de teste isolado.
  if (rankChanged && scope === 'all' && typeof fireNotificationEvent === 'function'){
    const eventType = meRank < prev.rank ? 'ranking_rank_up' : 'ranking_rank_down';
    fireNotificationEvent(eventType, 'ranking', { newRank: meRank }, 'leaderboard');
  }
}

// ---------- Modal: perfil público (a partir de uma linha do Ranking) ----------
// Fase 1 do prompt-mestre "perfil público / flashcards públicos" (ver
// CLAUDE.md, grilling completo em 2 rodadas antes de codar) substituiu o
// conteúdo antigo daqui (posição + XP DA SEMANA do ranking) por identidade +
// badges + CONQUISTAS + progresso/XP acumulado/streak POR IDIOMA (Q2 do
// grilling, aprovado) -- a implementação de verdade agora mora em
// shared/public-profile.js (openPublicProfileModalForUsername/
// renderPublicProfileInto), reaproveitada também pelo router (#/user/
// username) e pela página standalone pra quem não tem sessão. Este arquivo
// só precisa saber o @username da linha clicada -- não usa mais row.amount/
// row.rank nem o `catalog` já buscado aqui (a busca de badges migrou pra
// dentro de fetchPublicProfileByUsername).
function closePublicProfileModal(){
  const modal = document.getElementById('public-profile-modal');
  if (modal) modal.style.display = 'none';
}

function wirePublicProfileModal(){
  const modal = document.getElementById('public-profile-modal');
  if (!modal) return;
  document.getElementById('public-profile-modal-close').addEventListener('click', closePublicProfileModal);
  modal.addEventListener('click', (e) => { if (e.target === modal) closePublicProfileModal(); });
}
wirePublicProfileModal();
