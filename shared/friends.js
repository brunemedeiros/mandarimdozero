// ---------- Amigos (pedido + aceite) e contador "+N" ----------
// Dados: tabela friendships (migration 073). Leitura direta pela RLS (cada um
// vê só as próprias linhas); toda ESCRITA passa pelas funções SECURITY
// DEFINER send_friend_request / respond_friend_request / cancel_friend_request
// / remove_friend, que também aplicam os limites (20 pedidos por dia, 100
// amigos) e criam as notificações do outro lado. Busca: search_profiles_for_friends
// (mínimo 3 letras, no máximo 20 resultados, por @username ou nome).
//
// Tela: aba "Amigos" do Perfil (#view-friends, rota #/friends). O ranking de
// amigos mora em shared/leaderboard.js (mesma tela do Ranking Geral).
//
// Depende de (carregados antes): shared/supabase-client.js (supabaseClient),
// shared/auth.js (CURRENT_USER), shared/profile.js (escapeHTML, escapeAttr,
// avatarInitials, avatarColor), shared/utils.js (loadingHTML), shared/toast.js
// (showToast). openPublicProfileModalForUsername/switchTab são só chamados
// dentro de funções.

const FRIENDS_STATE = { focusInvite: false, pendingCount: 0, searchSeq: 0, rankScope: 'all', rankSeq: 0, inviteUsername: null, extras: null, duo: null, friends: [] };

// ---------- convite por link (?amigo=usuario) ----------
// O link de convite abre o site com ?amigo=<usuario>. Guardamos o usuário no
// aparelho (a pessoa pode ainda precisar criar conta/entrar) e limpamos o
// endereço. Depois do login, friendsConsumePendingInvite() abre a aba Amigos
// com esse usuário já buscado -- NUNCA envia o pedido sozinho.
const FRIENDS_INVITE_KEY = 'pendingFriendInvite';
const FRIENDS_INVITE_RE = /^[a-z0-9._-]{2,40}$/;
(function captureFriendInviteParam(){
  try {
    const params = new URLSearchParams(window.location.search);
    if (!params.has('amigo')) return;
    const u = (params.get('amigo') || '').trim().toLowerCase();
    if (FRIENDS_INVITE_RE.test(u)) window.localStorage.setItem(FRIENDS_INVITE_KEY, u);
    params.delete('amigo');
    const qs = params.toString();
    window.history.replaceState(null, '', window.location.pathname + (qs ? `?${qs}` : '') + window.location.hash);
  } catch (e) { /* storage bloqueado: o convite simplesmente não é lembrado */ }
})();

function friendsConsumePendingInvite(){
  if (typeof CURRENT_USER === 'undefined' || !CURRENT_USER) return;
  let u = null;
  try { u = window.localStorage.getItem(FRIENDS_INVITE_KEY); window.localStorage.removeItem(FRIENDS_INVITE_KEY); } catch (e) { return; }
  if (!u || !FRIENDS_INVITE_RE.test(u)) return;
  if (typeof PROFILE_CACHE !== 'undefined' && PROFILE_CACHE && PROFILE_CACHE.username === u) return; // convite do próprio link
  FRIENDS_STATE.inviteUsername = u;
  // 095: grava de quem veio o convite (vira sugestão "Entrou pelo seu convite" para quem convidou). Best-effort.
  if (typeof supabaseClient !== 'undefined') supabaseClient.rpc('record_friend_invite', { p_username: u }).then(() => {}, () => {});
  if (typeof switchTab === 'function') switchTab('friends');
}

async function friendsMyInviteLink(){
  let username = (typeof PROFILE_CACHE !== 'undefined' && PROFILE_CACHE && PROFILE_CACHE.username) || null;
  if (!username && typeof ensureProfileLoaded === 'function'){
    try { const p = await ensureProfileLoaded(); username = p && p.username; } catch (e) { /* segue sem */ }
  }
  if (!username) return null;
  const base = window.location.origin + window.location.pathname.replace(/index\.html$/, '');
  return `${base}?amigo=${encodeURIComponent(username)}`;
}

function friendsTimeAgo(iso){
  const ts = new Date(iso).getTime();
  if (!ts) return '';
  const mins = Math.floor((Date.now() - ts) / 60000);
  if (mins < 60) return t('friends.timeNow');
  const hours = Math.floor(mins / 60);
  if (hours < 24) return tp('friends.timeHours', hours);
  const days = Math.floor(hours / 24);
  return tp('friends.timeDays', days);
}

const FRIENDS_ERROR_LABELS = {
  not_authenticated: () => t('friends.error.not_authenticated'),
  invalid_target: () => t('friends.error.invalid_target'),
  not_found: () => t('friends.error.not_found'),
  already_friends: () => t('friends.error.already_friends'),
  already_sent: () => t('friends.error.already_sent'),
  declined_recently: () => t('friends.error.declined_recently'),
  daily_request_limit: () => t('friends.error.daily_request_limit'),
  friend_limit_reached: () => t('friends.error.friend_limit_reached'),
  target_friend_limit: () => t('friends.error.target_friend_limit'),
  no_pending_request: () => t('friends.error.no_pending_request'),
  not_friends: () => t('friends.error.not_friends'),
  not_accepting_requests: () => t('friends.error.not_accepting_requests'),
  daily_congrats_limit: () => t('friends.error.daily_congrats_limit'),
  target_not_found: () => t('friends.error.target_not_found'),
  nudges_off: () => t('friends.error.nudges_off'),
  already_studied: () => t('friends.error.already_studied'),
  daily_nudge_limit: () => t('friends.error.daily_nudge_limit'),
  invalid_goal: () => t('friends.error.invalid_goal'),
  already_in_mission: () => t('friends.error.already_in_mission'),
  friend_in_mission: () => t('friends.error.friend_in_mission'),
};

function friendsErrorMessage(code){
  return FRIENDS_ERROR_LABELS[code] ? FRIENDS_ERROR_LABELS[code]() : t('friends.error.generic');
}

// Chama uma função e normaliza: { ok:true, data } ou { ok:false, error:<código> }.
async function friendsRpc(name, args){
  const { data, error } = await supabaseClient.rpc(name, args);
  if (error){ console.error(`Erro em ${name}:`, error); return { ok: false, error: 'network' }; }
  if (data && data.error) return { ok: false, error: data.error };
  return { ok: true, data };
}

const sendFriendRequest = (userId) => friendsRpc('send_friend_request', { p_addressee: userId });
const respondFriendRequest = (userId, accept) => friendsRpc('respond_friend_request', { p_requester: userId, p_accept: !!accept });
const cancelFriendRequest = (userId) => friendsRpc('cancel_friend_request', { p_addressee: userId });
const removeFriend = (userId) => friendsRpc('remove_friend', { p_friend: userId });

async function searchFriendProfiles(query){
  const { data, error } = await supabaseClient.rpc('search_profiles_for_friends', { p_query: query });
  if (error){ console.error('Erro na busca de amigos:', error); return null; }
  return data || [];
}

// Pedidos e amizades da conta, já com o perfil (nome/foto) de cada pessoa.
async function fetchFriendshipOverview(){
  const empty = { friends: [], incoming: [], outgoing: [] };
  if (typeof CURRENT_USER === 'undefined' || !CURRENT_USER) return empty;
  const me = CURRENT_USER.id;
  const { data: rows, error } = await supabaseClient
    .from('friendships')
    .select('id, requester_id, addressee_id, status, requested_at, responded_at')
    .neq('status', 'declined');
  if (error){ console.error('Erro ao carregar amizades:', error); return null; }
  const otherId = (r) => (r.requester_id === me ? r.addressee_id : r.requester_id);
  const ids = [...new Set((rows || []).map(otherId))];
  let byId = {};
  if (ids.length){
    // 080: pedido de quem tem perfil privado também mostra o nome (profile_cards).
    const profiles = await fetchProfileCards(ids);
    byId = Object.fromEntries((profiles || []).map(p => [p.user_id, p]));
  }
  const out = { friends: [], incoming: [], outgoing: [] };
  (rows || []).forEach(r => {
    const item = { userId: otherId(r), profile: byId[otherId(r)] || null, at: r.responded_at || r.requested_at };
    if (r.status === 'accepted') out.friends.push(item);
    else if (r.addressee_id === me) out.incoming.push(item);
    else out.outgoing.push(item);
  });
  const nameOf = (i) => (i.profile?.display_name || i.profile?.username || '').toLowerCase();
  out.friends.sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
  out.incoming.sort((a, b) => new Date(b.at) - new Date(a.at));
  out.outgoing.sort((a, b) => new Date(b.at) - new Date(a.at));
  return out;
}

// 'self' | 'none' | 'friends' | 'sent' | 'received' -- usado no perfil público.
async function fetchFriendshipWith(userId){
  if (typeof CURRENT_USER === 'undefined' || !CURRENT_USER) return null;
  if (userId === CURRENT_USER.id) return 'self';
  const me = CURRENT_USER.id;
  const { data, error } = await supabaseClient
    .from('friendships')
    .select('requester_id, addressee_id, status')
    .or(`and(requester_id.eq.${me},addressee_id.eq.${userId}),and(requester_id.eq.${userId},addressee_id.eq.${me})`)
    .limit(1);
  if (error){ console.error('Erro ao carregar amizade:', error); return null; }
  const r = (data || [])[0];
  if (!r || r.status === 'declined') return 'none';
  if (r.status === 'accepted') return 'friends';
  return r.requester_id === me ? 'sent' : 'received';
}

// ---------- contador "+N" (pedidos recebidos pendentes) ----------
async function refreshFriendRequestCount(){
  if (typeof CURRENT_USER === 'undefined' || !CURRENT_USER){
    FRIENDS_STATE.pendingCount = 0;
    renderFriendsBadges();
    return;
  }
  const { count, error } = await supabaseClient
    .from('friendships')
    .select('id', { count: 'exact', head: true })
    .eq('addressee_id', CURRENT_USER.id)
    .eq('status', 'pending');
  FRIENDS_STATE.pendingCount = error ? 0 : (count || 0);
  renderFriendsBadges();
}

// Coloca o selo "+N" no item Perfil (sidebar e barra inferior) e na sub-aba
// Amigos do Perfil. Idempotente; chamada de novo sempre que o contador muda
// ou o Perfil é redesenhado (a sub-aba é reinjetada a cada render).
function renderFriendsBadges(){
  const n = FRIENDS_STATE.pendingCount;
  const label = n > 9 ? '9+' : `+${n}`;
  const targets = [
    ...document.querySelectorAll('.tab-btn[data-tab="profile"]'),
    ...document.querySelectorAll('.profile-subnav [data-tab="friends"]'),
  ];
  targets.forEach(el => {
    let badge = el.querySelector(':scope > .friends-badge');
    if (n <= 0){ badge?.remove(); return; }
    if (!badge){
      badge = document.createElement('span');
      badge.className = 'friends-badge';
      badge.setAttribute('aria-hidden', 'true');
      el.appendChild(badge);
    }
    badge.textContent = label;
  });
  document.querySelectorAll('.profile-subnav [data-tab="friends"]').forEach(el => {
    el.setAttribute('aria-label', n > 0 ? tp('friends.ariaNewRequests', n) : t('friends.mode.friends'));
  });
}

// ---------- tela: Perfil > Amigos ----------
function friendAvatarHTML(profile, userId){
  const name = profile?.display_name || profile?.username || t('leaderboard.anonymous');
  return profile?.avatar_url
    ? `<img class="friends-avatar" src="${escapeAttr(profile.avatar_url)}" alt="">`
    : `<div class="friends-avatar" style="background:${avatarColor(userId)};" aria-hidden="true">${avatarInitials(name)}</div>`;
}

function friendPersonHTML(profile, userId){
  const name = profile?.display_name || profile?.username || t('leaderboard.anonymous');
  const username = profile?.username || '';
  return `
    <button type="button" class="friends-person" data-open-profile="${escapeAttr(username)}" ${username ? '' : 'disabled'}>
      ${friendAvatarHTML(profile, userId)}
      <span class="friends-person-text">
        <span class="friends-person-name">${escapeHTML(name)}</span>
        <span class="friends-person-user">@${escapeHTML(username)}</span>
      </span>
    </button>`;
}

function friendActionButtonHTML(label, action, userId, kind){
  return `<button type="button" class="btn ${kind || 'btn-secondary'} friends-action" data-friend-action="${action}" data-user-id="${escapeAttr(userId)}">${label}</button>`;
}

function friendsRelationActionsHTML(relation, userId){
  if (relation === 'friends') return `<span class="friends-chip">✓ ${t('friends.mode.friends')}</span>`;
  if (relation === 'declined_recently') return `<span class="friends-chip">${t('friends.chip.unavailable')}</span>`;
  if (relation === 'sent') return `<span class="friends-chip">${t('friends.chip.sent')}</span>${friendActionButtonHTML(t('friends.btn.cancel'), 'cancel', userId)}`;
  if (relation === 'received') return friendActionButtonHTML(t('friends.btn.accept'), 'accept', userId, 'btn-primary') + friendActionButtonHTML(t('friends.btn.decline'), 'decline', userId);
  return friendActionButtonHTML(t('friends.btn.add'), 'add', userId, 'btn-primary');
}

function friendsSectionHTML(title, count, bodyHTML, id){
  return `
    <section class="friends-section" ${id ? `id="${id}"` : ''}>
      <h3 class="section-label">${title}${count != null ? ` (${count})` : ''}</h3>
      ${bodyHTML}
    </section>`;
}

function friendsSubnavHTML(active){
  const tabs = [['profile', t('profile.tabOverview')], ['goals', t('profile.tabGoals')], ['progress', t('profile.tabProgress')], ['friends', t('profile.tabFriends')]];
  return `<div class="leaderboard-tabs profile-subnav" role="tablist" aria-label="${t('profile.subnavAria')}">
    ${tabs.map(([k, l]) => `<button class="leaderboard-tab ${k === active ? 'active' : ''}" data-tab="${k}">${l}</button>`).join('')}
  </div>`;
}

// Um único botão de convite: abre o compartilhar do aparelho quando existe,
// senão copia o link (friendsInviteAction decide).
function friendsInviteButtonHTML(extraClass){
  return `<button type="button" class="btn btn-primary ${extraClass || ''}" data-friends-invite="${navigator.share ? 'share' : 'copy'}">${t('friends.inviteBtn')}</button>`;
}

// QR code do mesmo link de convite (mostrar na aula). A biblioteca só carrega quando a pessoa abre.
function friendsQrButtonHTML(extraClass){
  return `<button type="button" class="btn btn-secondary ${extraClass || ''}" data-friends-qr="1">📱 ${t('friends.qr.btn')}</button>`;
}

function friendsLoadQrLib(){
  if (typeof window.qrcode === 'function') return Promise.resolve();
  return new Promise((resolve, reject) => {
    const sc = document.createElement('script');
    sc.src = '../shared/vendor/qrcode-generator.js'; // MIT, Kazuhiko Arase (cabeçalho do arquivo)
    sc.onload = resolve; sc.onerror = reject;
    document.head.appendChild(sc);
  });
}

async function friendsShowInviteQr(){
  const link = await friendsMyInviteLink();
  if (!link){ showToast(t('friends.qr.noLink')); return; }
  try { await friendsLoadQrLib(); } catch (e){ showToast(t('friends.qr.error')); return; }
  const qr = window.qrcode(0, 'M');
  qr.addData(link);
  qr.make();
  const svg = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true, alt: t('friends.qr.alt') });
  document.getElementById('friends-qr-modal')?.remove();
  const ov = document.createElement('div');
  ov.id = 'friends-qr-modal';
  ov.className = 'app-modal-overlay';
  ov.innerHTML = `
    <div class="app-modal friends-qr-modal" role="dialog" aria-modal="true" aria-labelledby="friends-qr-title">
      <div class="app-modal-header">
        <h3 id="friends-qr-title">${t('friends.qr.title')}</h3>
        <button type="button" class="app-modal-close" data-no-emoji-icons data-qr-close="1" aria-label="${escapeAttr(t('friends.qr.close'))}">✕</button>
      </div>
      <div class="app-modal-body">
        <p>${t('friends.qr.text')}</p>
        <div class="friends-qr-box">${svg}</div>
        <p class="friends-qr-link">${escapeHTML(link)}</p>
      </div>
    </div>`;
  const close = () => { ov.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  ov.addEventListener('click', (e) => { if (e.target === ov || e.target.closest('[data-qr-close]')) close(); });
  document.addEventListener('keydown', onKey);
  document.body.appendChild(ov);
  ov.querySelector('[data-qr-close]')?.focus();
}

// Campo de busca + (opcional) aviso de convite e resultados. Na lista com
// amigos o campo fica à direita do título e o resto vai para a largura toda
// (friendsSearchExtrasHTML), para os resultados não ficarem espremidos.
function friendsSearchFieldHTML(keepQuery, label){
  return `
    <div class="friends-search">
      <label class="sr-only" for="friends-search-input">${t('friends.searchLabel')}</label>
      <span class="friends-search-icon" aria-hidden="true">🔍</span>
      <input type="search" id="friends-search-input" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="40" placeholder="${escapeAttr(label)}" value="${escapeAttr(keepQuery)}">
    </div>`;
}

function friendsSearchExtrasHTML(inviteUser){
  const banner = inviteUser
    ? `<p class="friends-invite-banner" role="status">👋 ${t('friends.inviteBanner', { user: '<strong>@' + escapeHTML(inviteUser) + '</strong>' })}</p>`
    : '';
  return `${banner}<div id="friends-search-results" aria-live="polite"></div>`;
}

// Cartão de amigo: avatar grande, nome, XP da semana (preenchido pelo
// ranking) e menu ⋯ com "Desfazer amizade" (fica fora da vista de propósito).
function friendCardHTML(item){
  const p = item.profile;
  const name = p?.display_name || p?.username || t('leaderboard.anonymous');
  const username = p?.username || '';
  const id = escapeAttr(item.userId);
  return `
    <div class="friend-card" data-friend-row="${id}">
      <button type="button" class="friend-card-more" data-friend-menu="${id}" aria-haspopup="true" aria-expanded="false" aria-label="${escapeAttr(t('friends.card.more', { name }))}">⋯</button>
      <div class="friend-card-menu" role="menu" hidden>
        ${username ? `<button type="button" role="menuitem" data-open-profile="${escapeAttr(username)}">${t('friends.card.viewProfile')}</button>` : ''}
        <button type="button" role="menuitem" class="friends-danger" data-friend-action="remove" data-user-id="${id}">${t('friends.btn.remove')}</button>
      </div>
      <span class="friend-card-flags" data-friend-flags="${id}"></span>
      <button type="button" class="friend-card-person" data-open-profile="${escapeAttr(username)}" ${username ? '' : 'disabled'}>
        <span class="friend-avatar-wrap" data-friend-avatar="${id}">${friendAvatarHTML(p, item.userId)}</span>
        <span class="friend-card-name">${escapeHTML(name)}</span>
        <span class="friend-card-user">@${escapeHTML(username)}</span>
      </button>
      <span class="friend-card-xp" data-friend-xp="${id}">…</span>
      <div class="friend-card-duo" data-friend-duo="${id}" data-friend-name="${escapeAttr(name)}"></div>
    </div>`;
}

function friendPendingCardHTML(item){
  const p = item.profile;
  const name = p?.display_name || p?.username || t('leaderboard.anonymous');
  const username = p?.username || '';
  return `
    <div class="friend-card is-pending" data-friend-row="${escapeAttr(item.userId)}">
      <button type="button" class="friend-card-person" data-open-profile="${escapeAttr(username)}" ${username ? '' : 'disabled'}>
        ${friendAvatarHTML(p, item.userId)}
        <span class="friend-card-name">${escapeHTML(name)}</span>
        <span class="friend-card-wait">${t('friends.chip.sent')}</span>
      </button>
      ${friendActionButtonHTML(t('friends.btn.cancel'), 'cancel', item.userId, 'btn-secondary btn-sm')}
    </div>`;
}

function friendsRequestsHTML(incoming){
  if (!incoming.length) return '';
  return `
    <section class="friends-requests" id="friends-incoming">
      <h3 class="friends-requests-title"><span class="friends-dot" aria-hidden="true"></span>${tp('friends.requests.title', incoming.length)}</h3>
      ${incoming.map(i => `
        <div class="friends-row" data-friend-row="${escapeAttr(i.userId)}">
          ${friendPersonHTML(i.profile, i.userId)}
          <div class="friends-row-actions">
            ${friendActionButtonHTML(t('friends.btn.accept'), 'accept', i.userId, 'btn-primary')}
            ${friendActionButtonHTML(t('friends.btn.notNow'), 'decline', i.userId)}
          </div>
        </div>`).join('')}
    </section>`;
}

function friendsWeekHTML(){
  const days = (typeof leaderboardDaysRemaining === 'function' && typeof leaderboardCurrentWeekStart === 'function')
    ? leaderboardDaysRemaining(leaderboardCurrentWeekStart()) : null;
  return `
    <section class="friends-week" id="friends-rank">
      <div class="friends-week-top">
        <h3 class="friends-week-title">${t('friends.week.title')}</h3>
        ${days != null ? `<span class="friends-week-days">${tp('friends.week.endsIn', days)}</span>` : ''}
      </div>
      <div id="friends-mini-rank"></div>
      <div class="friends-feed" id="friends-activity"></div>
      <button type="button" class="friends-link" data-friends-rank-more="1">${t('friends.rank.seeFull')} →</button>
    </section>`;
}

function friendsEmptyHTML(keepQuery, inviteUser){
  const me = (typeof PROFILE_CACHE !== 'undefined' && PROFILE_CACHE) || {};
  const myName = me.display_name || me.username || '';
  const meAvatar = me.avatar_url
    ? `<img class="friends-avatar friends-crowd-me" src="${escapeAttr(me.avatar_url)}" alt="">`
    : `<div class="friends-avatar friends-crowd-me" aria-hidden="true">${myName ? avatarInitials(myName) : '🙂'}</div>`;
  return `
    <section class="friends-empty" id="friends-invite">
      <div class="friends-crowd" aria-hidden="true">
        <div class="friends-avatar friends-crowd-other" style="background:${avatarColor('a')};">?</div>
        ${meAvatar}
        <div class="friends-avatar friends-crowd-other" style="background:${avatarColor('b')};">?</div>
      </div>
      <h3 class="friends-empty-title">${t('friends.empty.title')}</h3>
      <p class="friends-empty-text">${t('friends.empty.text')}</p>
      ${friendsInviteButtonHTML('btn-block')}
      ${friendsQrButtonHTML('btn-block')}
      <div class="friends-empty-search">${friendsSearchFieldHTML(keepQuery, t('friends.empty.searchLabel'))}${friendsSearchExtrasHTML(inviteUser)}</div>
      <ul class="friends-empty-steps">
        <li><span aria-hidden="true">🏆</span>${t('friends.empty.step1')}</li>
        <li><span aria-hidden="true">🔔</span>${t('friends.empty.step2')}</li>
        <li><span aria-hidden="true">🎉</span>${t('friends.empty.step3')}</li>
      </ul>
    </section>`;
}

// "Chamar amigos" da janela da sequência (shared/janelas-topo.js): abre Amigos com o convite em foco (link, QR code, busca e
// sugestões, o que a tela já tem). Sem amigos, o foco vai para o botão do convite da tela vazia; com amigos, para o do topo.
function friendsOpenInvite(){
  FRIENDS_STATE.focusInvite = true;
  if (typeof switchTab === 'function') switchTab('friends');
}

function friendsFocusInvite(wrap){
  if (!FRIENDS_STATE.focusInvite) return;
  FRIENDS_STATE.focusInvite = false;
  const box = wrap.querySelector('#friends-invite') || wrap.querySelector('.friends-head-actions');
  if (!box) return;
  try { box.scrollIntoView({ block: 'start' }); } catch (e) { /* navegador antigo */ }
  box.querySelector('[data-friends-invite]')?.focus({ preventScroll: true });
}

async function renderFriendsView(){
  const wrap = document.getElementById('friends-content');
  if (!wrap) return;
  const subnav = friendsSubnavHTML('friends');
  if (typeof CURRENT_USER === 'undefined' || !CURRENT_USER){
    wrap.innerHTML = `${subnav}<p class="profile-empty-note">${t('friends.guestNote')}</p>`;
    renderFriendsBadges();
    return;
  }
  // Mantém o que a pessoa está digitando na busca durante re-renders.
  const inviteUser = FRIENDS_STATE.inviteUsername;
  FRIENDS_STATE.inviteUsername = null;
  const keepQuery = inviteUser || document.getElementById('friends-search-input')?.value || '';
  wrap.innerHTML = `${subnav}${loadingHTML(t('friends.loading'))}`;
  const ov = await fetchFriendshipOverview();
  if (!ov){
    wrap.innerHTML = `${subnav}<p class="profile-empty-note">${t('friends.loadError')}</p><button type="button" class="btn btn-secondary" id="friends-retry">${t('friends.retry')}</button>`;
    wrap.querySelector('#friends-retry').addEventListener('click', renderFriendsView);
    return;
  }
  FRIENDS_STATE.pendingCount = ov.incoming.length;
  const hasFriends = ov.friends.length > 0;

  // Ordem: o que pede ação (pedidos), a disputa da semana e os amigos.
  const headHTML = `
    <div class="friends-head">
      <h2 class="friends-title">${t('friends.title')}</h2>
      ${hasFriends ? `<div class="friends-head-actions">${friendsInviteButtonHTML('friends-head-invite')}${friendsQrButtonHTML('friends-head-invite')}</div>` : ''}
    </div>`;

  let bodyHTML;
  if (hasFriends){
    const cards = ov.friends.map(friendCardHTML).join('') + ov.outgoing.map(friendPendingCardHTML).join('');
    bodyHTML = `
      ${friendsWeekHTML()}
      <section class="friends-section" id="friends-list">
        <div class="friends-list-head">
          <h3 class="section-label">${t('friends.section.friends')} (${ov.friends.length})</h3>
          <div class="friends-list-search">${friendsSearchFieldHTML(keepQuery, t('friends.searchLabel'))}</div>
        </div>
        ${friendsSearchExtrasHTML(inviteUser)}
        <div class="friends-grid">${cards}</div>
      </section>`;
  } else {
    const pending = ov.outgoing.length
      ? friendsSectionHTML(t('friends.section.outgoing'), ov.outgoing.length, `<div class="friends-grid">${ov.outgoing.map(friendPendingCardHTML).join('')}</div>`, 'friends-outgoing')
      : '';
    bodyHTML = friendsEmptyHTML(keepQuery, inviteUser) + pending;
  }

  wrap.innerHTML = `${subnav}${headHTML}${friendsRequestsHTML(ov.incoming)}<section class="friends-received" id="friends-received" hidden></section>${hasFriends ? '<section class="friends-push-invite" id="friends-push-invite" hidden></section><section class="friends-duo" id="friends-duo" hidden></section>' : ''}<section class="friends-suggest" id="friends-suggest" hidden></section>${bodyHTML}`;
  FRIENDS_STATE.friends = ov.friends;
  renderFriendsBadges();
  wireFriendsView(wrap);
  friendsFocusInvite(wrap);
  if (hasFriends){ loadFriendsMiniRank(); loadFriendsActivity(); loadFriendsExtras(); loadFriendsDuo(); loadFriendsPushInvite(); }
  loadFriendsReceivedCongrats();
  loadFriendsSuggestions();
  if (keepQuery.trim().length >= 3) runFriendsSearch(keepQuery);
}

// ---------- sugestões de amigos (095, docs/amigos-seguir-x-amizade.md) ----------
// Cartões com o motivo ("Estuda com a mesma professora", "2 amigos em comum"...), Adicionar (mesmo pedido de
// sempre) e X para dispensar. Sem a 095 no banco, a seção simplesmente não aparece.
function friendsLangName(appKey){
  const ui = typeof getUiLang === 'function' ? getUiLang() : 'pt-BR';
  const name = (typeof LanguageRegistry !== 'undefined' && LanguageRegistry.shortName) ? LanguageRegistry.shortName(appKey, ui) : '';
  if (!name) return appKey || '';
  return ui === 'en' ? name : name.toLowerCase();
}

function friendSuggestReasonText(r){
  switch (r.reason){
    case 'invite': return t('friends.suggest.reason.invite');
    case 'invited_by': return t('friends.suggest.reason.invitedBy');
    case 'classmate': return t('friends.suggest.reason.classmate');
    case 'mutual': return tp('friends.suggest.reason.mutual', Number(r.mutual_count) || 1);
    case 'partner': return t('friends.suggest.reason.partner', { lang: escapeHTML(friendsLangName(r.language_app_key)) });
    case 'ranking': return t('friends.suggest.reason.ranking');
    default: return '';
  }
}

function friendSuggestCardHTML(r){
  const name = r.display_name || r.username || t('leaderboard.anonymous');
  const id = escapeAttr(r.user_id);
  const username = r.username || '';
  return `
    <div class="friend-suggest-card" role="listitem" data-suggest-row="${id}">
      <button type="button" class="friend-suggest-x" data-no-emoji-icons data-suggest-dismiss="${id}" aria-label="${escapeAttr(t('friends.suggest.dismissAria', { name }))}">✕</button>
      <button type="button" class="friend-card-person" data-open-profile="${escapeAttr(username)}" ${username ? '' : 'disabled'}>
        <span class="friend-avatar-wrap">${friendAvatarHTML({ username: r.username, display_name: r.display_name, avatar_url: r.avatar_url }, r.user_id)}</span>
        <span class="friend-card-name">${escapeHTML(name)}</span>
        <span class="friend-suggest-reason">${friendSuggestReasonText(r)}</span>
      </button>
      <button type="button" class="btn btn-primary btn-sm friend-suggest-add" data-friend-action="add" data-user-id="${id}">${t('friends.suggest.add')}</button>
    </div>`;
}

async function loadFriendsSuggestions(){
  if (!document.getElementById('friends-suggest')) return;
  const { data, error } = await supabaseClient.rpc('friend_suggestions', { p_limit: 12 });
  const el = document.getElementById('friends-suggest');
  if (!el) return;
  if (error || !Array.isArray(data) || !data.length){ el.hidden = true; el.innerHTML = ''; return; }
  el.hidden = false;
  el.innerHTML = `<h3 class="section-label friends-suggest-title">${t('friends.suggest.title')}</h3>
    <div class="friends-suggest-row" role="list">${data.map(friendSuggestCardHTML).join('')}</div>`;
  // Os cartões sobem um depois do outro na 1ª vez da visita (a tela é redesenhada a cada ação; aí já aparecem prontos).
  if (typeof movCascataPrimeiraVez === 'function') movCascataPrimeiraVez('sugestoes-amigos', el.querySelector('.friends-suggest-row'), r => movCascataItens(r.children));
}

async function friendsDismissSuggestion(userId, btn){
  const card = btn && btn.closest('[data-suggest-row]');
  const el = document.getElementById('friends-suggest');
  const esvaziou = () => { if (el && !el.querySelector('[data-suggest-row]')){ el.hidden = true; el.innerHTML = ''; } };
  // O cartão encolhe e os vizinhos deslizam para o lugar dele (movSairDaFila, 2026-12-19); sem a peça, some na hora.
  if (card && typeof movSairDaFila === 'function') movSairDaFila(card, esvaziou);
  else { if (card) card.remove(); esvaziou(); }
  const res = await friendsRpc('dismiss_friend_suggestion', { p_user: userId });
  if (!res.ok) showToast(friendsErrorMessage(res.error));
}

async function loadFriendsMiniRank(){
  const box = document.getElementById('friends-mini-rank');
  if (!box) return;
  if (typeof fetchFriendsLeaderboard !== 'function' || typeof leaderboardCurrentWeekStart !== 'function') return;
  const seq = ++FRIENDS_STATE.rankSeq;
  const scope = FRIENDS_STATE.rankScope;
  const langs = (typeof AVAILABLE_LANGUAGES !== 'undefined' ? AVAILABLE_LANGUAGES.filter(l => l.enabled) : []);
  const scopes = [{ key: 'all', label: t('friends.scopeAll') }, ...langs.map(l => ({ key: l.appKey, label: languageDisplayName(l) }))];
  const chips = `<div class="leaderboard-tabs friends-rank-scopes" role="tablist" aria-label="${t('friends.scopeAria')}">${scopes.map(sc =>
    `<button type="button" class="leaderboard-tab ${sc.key === scope ? 'active' : ''}" role="tab" aria-selected="${sc.key === scope}" data-friends-rank-scope="${escapeAttr(sc.key)}">${escapeHTML(sc.label)}</button>`).join('')}</div>`;
  box.innerHTML = `${chips}<div id="friends-mini-rank-rows">${loadingHTML(t('loading.friendsWeek'))}</div>`;
  const rows = await fetchFriendsLeaderboard(scope, leaderboardCurrentWeekStart());
  if (seq !== FRIENDS_STATE.rankSeq) return;
  const rowsBox = document.getElementById('friends-mini-rank-rows');
  if (!rowsBox) return;
  if (rows == null){ rowsBox.innerHTML = `<p class="profile-edit-error">${t('friends.rank.miniError')}</p>`; return; }
  const me = CURRENT_USER && CURRENT_USER.id;
  rowsBox.innerHTML = leaderboardPodiumHTML(rows, me) + leaderboardDuelHTML(rows, me);
  // XP da semana (mesmo escopo) nos cartões dos amigos.
  const byId = Object.fromEntries(rows.map(r => [r.user_id, Number(r.amount || 0)]));
  document.querySelectorAll('[data-friend-xp]').forEach(el => {
    el.textContent = `${byId[el.dataset.friendXp] || 0} XP`;
  });
  friendsDecorateExtras();
}

// ---------- foguinho e bandeiras (migration 086: friends_extras) ----------
// Sequência efetiva (zera se a pessoa pulou um dia) de você + amigos, se estudou
// hoje e os idiomas que estuda. Amigos veem mesmo quem tem perfil privado.
async function loadFriendsExtras(){
  const { data, error } = await supabaseClient.rpc('friends_extras');
  if (error){ console.error('Erro ao carregar sequência dos amigos:', error); return; }
  FRIENDS_STATE.extras = Object.fromEntries((data || []).map(r => [r.user_id, r]));
  friendsDecorateExtras();
}

function friendsStreakChipHTML(x){
  const n = Number(x?.streak || 0);
  if (!n) return '';
  const label = tp('friends.streak.aria', n) + (x.studied_today ? ` · ${t('friends.streak.today')}` : '');
  return `<span class="friend-streak ${x.studied_today ? 'is-today' : ''}" title="${escapeAttr(label)}" aria-label="${escapeAttr(label)}">🔥${n}</span>`;
}

function friendsLangFlagsHTML(langs){
  const all = (typeof AVAILABLE_LANGUAGES !== 'undefined') ? AVAILABLE_LANGUAGES : [];
  return (langs || []).map(k => all.find(l => l.appKey === k)).filter(Boolean)
    .map(l => `<span class="friend-flag" title="${escapeAttr(languageDisplayName(l))}">${l.flagSvg}</span>`).join('');
}

// Põe o foguinho nos avatares (cartões e pódio) e as bandeiras nos cartões.
// Idempotente: roda quando chegam os extras e de novo quando o pódio é redesenhado.
function friendsDecorateExtras(){
  const map = FRIENDS_STATE.extras;
  if (!map) return;
  document.querySelectorAll('#friends-content [data-friend-avatar]').forEach(el => {
    el.querySelector('.friend-streak')?.remove();
    const x = map[el.dataset.friendAvatar];
    el.classList.toggle('is-today', !!x?.studied_today && !!x?.streak);
    el.insertAdjacentHTML('beforeend', friendsStreakChipHTML(x));
  });
  document.querySelectorAll('#friends-content [data-friend-flags]').forEach(el => {
    el.innerHTML = friendsLangFlagsHTML(map[el.dataset.friendFlags]?.languages);
  });
  document.querySelectorAll('#friends-rank .lb-pod[data-podium-user]').forEach(el => {
    el.querySelector('.friend-streak')?.remove();
    const chip = friendsStreakChipHTML(map[el.dataset.podiumUser]);
    if (chip) el.querySelector('.lb-pod-avatar')?.insertAdjacentHTML('afterend', chip);
  });
}

// ---------- amigos em dupla (migration 102): sequência com amigo, cutucar e missão da semana ----------
// friends_duo: por amigo, dias seguidos em que os dois estudaram, se dá para cutucar (ainda não estudou hoje, aceita
// cutucadas e eu não cutuquei hoje) e se já está numa missão. Sem a 102 no banco, nada disso aparece.
const FRIENDS_JOINT_MIN = 2; // "1 dia juntos" não diz nada: o chip aparece a partir de 2
// Missão da semana (109): toda segunda o site forma a dupla e a meta é estudar N dias cada (4, ou o que faltar até domingo
// quando a pessoa chama um amigo no meio da semana). Missões de XP da 102 ainda aparecem até o fim da semana delas.
// FRIENDS_STATE.mission também alimenta a linha do quadro "Missões do dia" e a faixa do fim da lição.

async function loadFriendsDuo(){
  let duoRes = await supabaseClient.rpc('friends_duo_state');
  if (duoRes.error) duoRes = await supabaseClient.rpc('friends_duo'); // sem a 109 no banco
  await loadFriendsDuoMission();
  if (duoRes.error){ console.error('Erro ao carregar amigos em dupla:', duoRes.error); return; }
  FRIENDS_STATE.duo = Object.fromEntries((duoRes.data || []).map(r => [r.user_id, r]));
  friendsDecorateDuo();
  if (FRIENDS_STATE.mission) friendsRefreshDuoMissionCard();
}

function friendsJointChipHTML(x){
  const n = Number(x?.joint_streak || 0);
  if (n < FRIENDS_JOINT_MIN) return '';
  const label = tp('friends.joint.aria', n);
  return `<span class="friend-joint" title="${escapeAttr(label)}" aria-label="${escapeAttr(label)}">🤝 ${escapeHTML(tp('friends.joint.label', n))}</span>`;
}

function friendsNudgeHTML(x, userId, name){
  if (!x || x.studied_today) return '';
  if (x.nudged_today) return `<span class="friend-nudged"><span class="friend-nudged-mao">👋</span> ${t('friends.nudge.done')}</span>`;
  if (!x.can_nudge) return '';
  const risk = Number(x.joint_streak || 0) >= FRIENDS_JOINT_MIN ? t('friends.nudge.atRisk', { name }) : '';
  return `<button type="button" class="btn btn-secondary btn-sm friend-nudge" data-friend-nudge="${escapeAttr(userId)}"
    aria-label="${escapeAttr(t('friends.nudge.aria', { name }))}"${risk ? ` title="${escapeAttr(risk)}"` : ''}>👋 ${t('friends.nudge.btn')}</button>`;
}

function friendsInviteDuoHTML(x, userId, name){
  if (!x || !x.can_invite || FRIENDS_STATE.mission) return '';
  return `<button type="button" class="btn btn-secondary btn-sm friend-duo-invite" data-duo-invite="${escapeAttr(userId)}"
    aria-label="${escapeAttr(t('friends.duo.inviteAria', { name }))}">${t('friends.duo.invite')}</button>`;
}

function friendsDecorateDuo(){
  const map = FRIENDS_STATE.duo;
  if (!map) return;
  document.querySelectorAll('#friends-content [data-friend-duo]').forEach(el => {
    const id = el.dataset.friendDuo;
    const x = map[id];
    const name = el.dataset.friendName || '';
    el.innerHTML = friendsJointChipHTML(x) + friendsNudgeHTML(x, id, name) + friendsInviteDuoHTML(x, id, name);
  });
}

async function friendsNudge(userId, btn){
  if (typeof movAperto === 'function') movAperto(btn); // o botão afunda no toque (shared/movimento.js)
  btn.disabled = true;
  const res = await friendsRpc('nudge_friend', { p_friend: userId });
  if (!res.ok){
    showToast(friendsErrorMessage(res.error));
    if (res.error !== 'network' && FRIENDS_STATE.duo?.[userId]){
      FRIENDS_STATE.duo[userId].can_nudge = false;
      if (res.error === 'already_studied') FRIENDS_STATE.duo[userId].studied_today = true;
      friendsDecorateDuo();
    } else btn.disabled = false;
    return;
  }
  showToast(t('friends.toast.nudged'));
  if (FRIENDS_STATE.duo?.[userId]) Object.assign(FRIENDS_STATE.duo[userId], { can_nudge: false, nudged_today: true });
  friendsDecorateDuo();
  // "Cutucado" entra com um pulinho e a mãozinha acena (desenho em shared/movimento.css, .mov-cutucou).
  document.querySelectorAll('#friends-content [data-friend-duo]').forEach(el => {
    if (el.dataset.friendDuo === String(userId)) el.querySelector('.friend-nudged')?.classList.add('mov-cutucou');
  });
  if (FRIENDS_STATE.mission) friendsRefreshDuoMissionCard();
}

function friendsDaysLeftInWeek(){
  if (typeof leaderboardDaysRemaining === 'function' && typeof leaderboardCurrentWeekStart === 'function'){
    return leaderboardDaysRemaining(leaderboardCurrentWeekStart());
  }
  const d = new Date().getDay(); // 0 = domingo
  return d === 0 ? 0 : 7 - d;
}

// Dias da semana da missão (segunda a domingo), em texto ISO 'AAAA-MM-DD'.
function friendsWeekDates(weekStart){
  const out = [];
  const base = new Date(String(weekStart) + 'T12:00:00Z');
  for (let i = 0; i < 7; i++){ const d = new Date(base.getTime() + i * 86400000); out.push(d.toISOString().slice(0, 10)); }
  return out;
}

// Missão desta semana (my_duo_mission). Guarda em FRIENDS_STATE.mission para o quadro "Missões do dia" e o fim da lição.
async function friendsFetchDuoMission(){
  if (typeof CURRENT_USER === 'undefined' || !CURRENT_USER || typeof supabaseClient === 'undefined') return undefined;
  const { data, error } = await supabaseClient.rpc('my_duo_mission');
  if (error){ console.error('Erro ao carregar a missão em dupla:', error); return undefined; }
  FRIENDS_STATE.mission = data || null;
  FRIENDS_STATE.missionLoaded = true;
  if (data && data.completed_at && typeof loadDuoMissionsDone === 'function') loadDuoMissionsDone();
  if (typeof renderDailyChallengesStrip === 'function') renderDailyChallengesStrip();
  return FRIENDS_STATE.mission;
}

async function loadFriendsDuoMission(){
  if (!document.getElementById('friends-duo')) return;
  const m = await friendsFetchDuoMission();
  const el = document.getElementById('friends-duo');
  if (!el) return;
  if (m === undefined){ el.hidden = true; return; }
  if (!m){
    // Saiu das missões? (friend_settings.join_duo_missions) Muda só o texto do cartão vazio.
    let off = false;
    try {
      const { data } = await supabaseClient.from('friend_settings').select('join_duo_missions').eq('user_id', CURRENT_USER.id).maybeSingle();
      off = data && data.join_duo_missions === false;
    } catch (e) { /* sem a coluna: participa */ }
    el.hidden = false;
    el.innerHTML = friendsDuoEmptyHTML(off);
    return;
  }
  el.hidden = false;
  friendsRefreshDuoMissionCard();
}

function friendsRefreshDuoMissionCard(){
  const el = document.getElementById('friends-duo');
  const m = FRIENDS_STATE.mission;
  if (!el || !m) return;
  el.innerHTML = m.kind === 'days' ? friendsDuoDaysMissionHTML(m) : friendsDuoXpMissionHTML(m);
  // Missão cumprida: luz dourada e "Missão cumprida!" sobe, uma vez por missão (movimento.js).
  if (typeof movDuplaCumprida === 'function') movDuplaCumprida(el.querySelector('.friends-duo-card'), m.id || [m.week_start, m.partner && m.partner.user_id].join(':'));
}

function friendsDuoEmptyHTML(off){
  return `
    <div class="friends-duo-card is-new">
      <div class="friends-duo-top"><h3 class="friends-duo-title">🤝 ${t('friends.duo.title')}</h3></div>
      <p class="friends-duo-pitch">${off ? t('friends.duo.offText') : t('friends.duo.emptyText')}</p>
    </div>`;
}

// Quantos dias cada um já estudou e se a missão está cumprida.
function friendsDuoDaysStatus(m){
  const mine = (m.my_days || []).length, theirs = (m.partner_days || []).length, goal = Number(m.goal_days) || 4;
  return { mine, theirs, goal, done: !!m.completed_at || (mine >= goal && theirs >= goal) };
}

function friendsDuoDaysMissionHTML(m){
  const p = m.partner || {};
  const first = (typeof leaderboardFirstName === 'function') ? leaderboardFirstName(p) : (p.display_name || p.username || '');
  const st = friendsDuoDaysStatus(m);
  const dates = friendsWeekDates(m.week_start);
  const from = String(m.start_day || m.week_start), today = String(m.today || '');
  const mineSet = new Set((m.my_days || []).map(String)), theirSet = new Set((m.partner_days || []).map(String));
  const dayLabels = t('friends.duo.weekdays').split(',');
  const row = (label, set, count) => `
      <div class="duo-week-row">
        <span class="duo-week-name">${escapeHTML(label)}</span>
        ${dates.map(d => `<span class="duo-dot ${set.has(d) ? 'is-on' : ''} ${d === today ? 'is-today' : ''} ${d < from ? 'is-out' : ''}" aria-hidden="true"></span>`).join('')}
        <span class="duo-week-count">${Math.min(count, st.goal)}/${st.goal}</span>
      </div>`;
  const x = FRIENDS_STATE.duo && FRIENDS_STATE.duo[p.user_id];
  const days = friendsDaysLeftInWeek();
  const when = st.done ? '' : (days > 0 ? tp('friends.duo.endsIn', days) : t('friends.duo.endsToday'));
  const aria = t('friends.duo.weekAria', { mine: Math.min(st.mine, st.goal), theirs: Math.min(st.theirs, st.goal), goal: st.goal, name: first });
  return `
    <div class="friends-duo-card ${st.done ? 'is-done' : ''}">
      <div class="friends-duo-top">
        <h3 class="friends-duo-title">🤝 ${t('friends.duo.pairTitle', { name: escapeHTML(first) })}</h3>
        ${when ? `<span class="friends-week-days">${escapeHTML(when)}</span>` : ''}
      </div>
      <div class="duo-week" role="img" aria-label="${escapeAttr(aria)}">
        <div class="duo-week-row duo-week-head" aria-hidden="true"><span></span>${dayLabels.map(l => `<span>${escapeHTML(l)}</span>`).join('')}<span></span></div>
        ${row(t('friends.duo.you'), mineSet, st.mine)}
        ${row(first, theirSet, st.theirs)}
      </div>
      ${st.done
        ? `<p class="friends-duo-done"><strong>${t('friends.duo.done')}</strong> ${escapeHTML(tp('friends.duo.doneDays', st.goal))}</p>`
        : `<p class="friends-duo-pitch">${escapeHTML(tp('friends.duo.goalText', st.goal))}</p>`}
      ${!st.done && x && x.can_nudge ? `<div>${friendsNudgeHTML(x, p.user_id, p.display_name || p.username || '')}</div>` : ''}
    </div>`;
}

function friendsDuoXpMissionHTML(m){
  const p = m.partner || {};
  const name = p.display_name || p.username || t('friends.activity.aFriend');
  const first = (typeof leaderboardFirstName === 'function') ? leaderboardFirstName(p) : name;
  const goal = Number(m.goal_xp) || 0;
  const mine = Number(m.my_xp) || 0;
  const theirs = Number(m.partner_xp) || 0;
  const done = Math.min(mine + theirs, goal);
  const pct = goal ? Math.round((done / goal) * 100) : 0;
  const pctMine = goal ? Math.min(100, Math.round((Math.min(mine, goal) / goal) * 100)) : 0;
  const pctTheirs = Math.max(0, pct - pctMine);
  const me = (typeof PROFILE_CACHE !== 'undefined' && PROFILE_CACHE) || {};
  const days = friendsDaysLeftInWeek();
  const when = m.completed_at ? '' : (days > 0 ? tp('friends.duo.endsIn', days) : t('friends.duo.endsToday'));
  return `
    <div class="friends-duo-card ${m.completed_at ? 'is-done' : ''}">
      <div class="friends-duo-top">
        <h3 class="friends-duo-title">🤝 ${t('friends.duo.title')}</h3>
        ${when ? `<span class="friends-week-days">${escapeHTML(when)}</span>` : ''}
      </div>
      <div class="friends-duo-pair">
        <span class="friends-duo-avatars">${friendAvatarHTML(me, CURRENT_USER && CURRENT_USER.id)}${friendAvatarHTML(p, p.user_id)}</span>
        <span class="friends-duo-with">${t('friends.duo.with', { name: `<strong>${escapeHTML(first)}</strong>` })}</span>
        <span class="friends-duo-count">${escapeHTML(t('friends.duo.progress', { done, goal }))}</span>
      </div>
      <div class="friends-duo-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${goal}" aria-valuenow="${done}" aria-label="${escapeAttr(t('friends.duo.barAria', { done, goal }))}">
        <span class="friends-duo-bar-mine" style="width:${pctMine}%"></span><span class="friends-duo-bar-theirs" style="width:${pctTheirs}%"></span>
      </div>
      <div class="friends-duo-legend">
        <span><i class="friends-duo-dot is-mine" aria-hidden="true"></i>${escapeHTML(t('friends.duo.mine', { n: mine }))}</span>
        <span><i class="friends-duo-dot is-theirs" aria-hidden="true"></i>${escapeHTML(t('friends.duo.theirs', { name: first, n: theirs }))}</span>
      </div>
      ${m.completed_at ? `<p class="friends-duo-done"><strong>${t('friends.duo.done')}</strong> ${escapeHTML(t('friends.duo.doneText', { goal }))}</p>` : ''}
    </div>`;
}

// "Chamar para missão" no cartão do amigo (para quem ficou sem dupla na segunda).
async function friendsStartDuo(userId, btn){
  if (btn) btn.disabled = true;
  const res = await friendsRpc('start_duo_mission', { p_friend: userId, p_goal: 0 });
  if (!res.ok){
    showToast(friendsErrorMessage(res.error));
    if (btn) btn.disabled = false;
    if (res.error === 'friend_in_mission' || res.error === 'already_in_mission') loadFriendsDuo();
    return;
  }
  showToast(tp('friends.duo.toast.startedDays', Number(res.data?.goal_days) || 4));
  await loadFriendsDuo();
  document.getElementById('friends-duo')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

// Linha da missão no quadro "Missões do dia" (estado-trilha-desafios.js chama). Só missão de dias.
function duoDailyStripRowHTML(){
  const m = FRIENDS_STATE.mission;
  if (!m || m.kind !== 'days') return '';
  const p = m.partner || {};
  const first = (typeof leaderboardFirstName === 'function') ? leaderboardFirstName(p) : (p.display_name || p.username || '');
  const st = friendsDuoDaysStatus(m);
  const total = st.goal * 2, cur = Math.min(st.mine, st.goal) + Math.min(st.theirs, st.goal);
  const pct = Math.round((cur / total) * 100);
  const sub = st.done ? t('friends.duo.done')
    : t('friends.duo.stripSub', { mine: Math.min(st.mine, st.goal), theirs: Math.min(st.theirs, st.goal), goal: st.goal, name: first });
  return `
      <button type="button" class="dcs-card dcs-duo ${st.done ? 'done' : ''}" data-mission-go="duo">
        <div class="dcs-icon-sq dcs-duo-icon">🤝</div>
        <div class="dcs-body">
          <div class="dcs-card-label">${escapeHTML(t('friends.duo.stripTitle', { name: first }))}</div>
          <div class="dcs-duo-sub">${escapeHTML(sub)}</div>
          <div class="dcs-progress-row">
            <div class="dcs-track"><div class="dcs-fill" style="width:${pct}%"></div></div>
            <div class="dcs-fraction">${cur}/${total}</div>
          </div>
        </div>
      </button>`;
}

// Faixa da missão no fim da lição: só quando esta lição é o 1º estudo do dia (é ela que conta o dia na missão).
// Atualiza a missão guardada na hora (o servidor confirma no próximo carregamento).
function duoLessonStripHTML(){
  const m = FRIENDS_STATE.mission;
  if (!m || m.kind !== 'days' || m.completed_at) return '';
  const today = (typeof todayStr === 'function') ? todayStr() : new Date().toISOString().slice(0, 10);
  const mine = (m.my_days || []).map(String);
  if (mine.includes(today) || today < String(m.start_day || m.week_start)) return '';
  m.my_days = mine.concat(today);
  const p = m.partner || {};
  const first = (typeof leaderboardFirstName === 'function') ? leaderboardFirstName(p) : (p.display_name || p.username || '');
  const st = friendsDuoDaysStatus(m);
  if (typeof renderDailyChallengesStrip === 'function') setTimeout(renderDailyChallengesStrip, 0);
  const me = (typeof PROFILE_CACHE !== 'undefined' && PROFILE_CACHE) || {};
  const head = st.done ? t('friends.duo.lessonDone', { name: escapeHTML(first) })
    : t('friends.duo.lessonDay', { n: Math.min(st.mine, st.goal), goal: st.goal, name: escapeHTML(first) });
  const restMine = Math.max(st.goal - st.mine, 0), restTheirs = Math.max(st.goal - st.theirs, 0);
  const sub = st.done ? '' : (restMine === 0 ? tp('friends.duo.lessonWaitPartner', restTheirs, { name: first }) : tp('friends.duo.lessonRest', restMine));
  return `
    <div class="duo-lesson-strip">
      <span class="friends-duo-avatars">${friendAvatarHTML(me, CURRENT_USER && CURRENT_USER.id)}${friendAvatarHTML(p, p.user_id)}</span>
      <div><strong>${head}</strong>${sub ? `<br><small>${escapeHTML(sub)}</small>` : ''}</div>
    </div>`;
}

// ---------- convite para ativar as notificações (avisos de Amigos com o site fechado, 102) ----------
// O push só chega a quem ativou as notificações NESTE aparelho (push_subscriptions). Convite em dois lugares:
//   - faixa na aba Amigos (quem tem amigo e ainda não ativou aqui), com "Agora não" (some por 14 dias);
//   - janela UMA vez quando a pessoa ganha o primeiro amigo (loadFriendsAcceptedCount, badge-tracks-app.js),
//     depois da comemoração da conquista.
// iPhone/iPad: o navegador só tem push com o site na Tela de Início; aí o convite explica como adicionar.
// O pedido de permissão do navegador só sai do clique em "Ativar" (regra da seção 11: nunca sozinho).
const FRIENDS_PUSH_SNOOZE_KEY = 'friendsPushInviteSnoozedAt';
const FRIENDS_PUSH_FIRST_KEY = 'friendsPushInviteFirstFriendShown';
const FRIENDS_PUSH_SNOOZE_DAYS = 14;

function friendsLsGet(k){ try { return localStorage.getItem(k); } catch (e) { return null; } }
function friendsLsSet(k, v){ try { localStorage.setItem(k, v); } catch (e) { /* aba anônima */ } }
function friendsIsIOS(){
  const ua = navigator.userAgent || '';
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}
function friendsIsStandalone(){
  try { return !!(navigator.standalone || window.matchMedia('(display-mode: standalone)').matches); } catch (e) { return false; }
}

// 'push' = dá para pedir; 'ios' = iPhone/iPad sem o site na Tela de Início; null = não mostrar.
async function friendsPushInviteMode(){
  if (typeof CURRENT_USER === 'undefined' || !CURRENT_USER) return null;
  const snoozed = Number(friendsLsGet(FRIENDS_PUSH_SNOOZE_KEY) || 0);
  if (snoozed && Date.now() - snoozed < FRIENDS_PUSH_SNOOZE_DAYS * 86400000) return null;
  const supported = typeof pushSupported === 'function' && pushSupported();
  if (!supported) return (friendsIsIOS() && !friendsIsStandalone()) ? 'ios' : null;
  if (Notification.permission === 'denied') return null; // bloqueado no navegador: o clique não resolve
  if (typeof getLocalPushSubscription !== 'function') return null;
  // serviceWorker.ready não resolve sem service worker: sem resposta em 4 s, não mostra (também não daria para ativar).
  const sub = await Promise.race([getLocalPushSubscription(), new Promise(r => setTimeout(() => r('timeout'), 4000))]);
  if (sub === 'timeout') return null;
  return sub ? null : 'push';
}

function friendsPushInviteHTML(mode, firstFriend){
  // Na janela do 1º amigo o título vai no cabeçalho da janela.
  const title = firstFriend ? '' : t('friends.push.title');
  if (mode === 'ios'){
    return `<div class="friends-push-card">
      <span class="friends-push-icon" aria-hidden="true">📱</span>
      <div class="friends-push-text">${title ? `<strong>${title}</strong>` : ''}<p>${t('friends.push.iosText')}</p></div>
      <div class="friends-push-actions"><button type="button" class="btn btn-secondary btn-sm" data-push-invite="later">${t('friends.push.iosOk')}</button></div>
    </div>`;
  }
  return `<div class="friends-push-card">
      <span class="friends-push-icon" aria-hidden="true">🔔</span>
      <div class="friends-push-text">${title ? `<strong>${title}</strong>` : ''}<p>${t('friends.push.text')}</p></div>
      <div class="friends-push-actions">
        <button type="button" class="btn btn-primary btn-sm" data-push-invite="enable">${t('friends.push.enable')}</button>
        <button type="button" class="btn btn-secondary btn-sm" data-push-invite="later">${t('friends.push.later')}</button>
      </div>
    </div>`;
}

async function loadFriendsPushInvite(){
  const mode = await friendsPushInviteMode();
  const el = document.getElementById('friends-push-invite');
  if (!el) return;
  el.hidden = !mode;
  el.innerHTML = mode ? friendsPushInviteHTML(mode, false) : '';
}

function friendsPushInviteClose(){
  const el = document.getElementById('friends-push-invite');
  if (el){ el.hidden = true; el.innerHTML = ''; }
  document.getElementById('friends-push-modal')?.remove();
}

async function friendsPushInviteAction(action, btn){
  if (action === 'later'){
    friendsLsSet(FRIENDS_PUSH_SNOOZE_KEY, String(Date.now()));
    friendsPushInviteClose();
    return;
  }
  if (action !== 'enable' || typeof subscribeToPush !== 'function') return;
  if (btn) btn.disabled = true;
  const res = await subscribeToPush();
  if (!res.ok){
    showToast(typeof notificationPushErrorMessage === 'function' ? notificationPushErrorMessage(res.reason) : t('notif.pref.push.error'));
    if (res.reason === 'blocked' || res.reason === 'denied' || res.reason === 'unsupported'){
      friendsLsSet(FRIENDS_PUSH_SNOOZE_KEY, String(Date.now()));
      friendsPushInviteClose();
    } else if (btn) btn.disabled = false;
    return;
  }
  // Amigos por push (o padrão já é ligado; grava para valer mesmo se a pessoa tinha salvo só o sino).
  if (typeof setCategoryChannel === 'function'){
    try { await setCategoryChannel('amigos', 'push', true); } catch (e) { console.error('Push de Amigos:', e); }
  }
  showToast(t('friends.push.done'));
  friendsPushInviteClose();
}

// Primeiro amigo: janela uma vez, depois da comemoração da conquista e de qualquer outra janela aberta.
async function friendsMaybeOfferPushFirstFriend(){
  if (friendsLsGet(FRIENDS_PUSH_FIRST_KEY)) return;
  const mode = await friendsPushInviteMode();
  if (!mode) return;
  friendsLsSet(FRIENDS_PUSH_FIRST_KEY, '1');
  // .mov-fantasma = desenho da saída animada de uma janela que já fechou (shared/janelas-movimento.js): não conta como aberta.
  const busy = () => document.querySelector('.app-modal-overlay:not(.mov-fantasma)')
    || (typeof badgeCelebrationShowing !== 'undefined' && badgeCelebrationShowing)
    || (typeof badgeCelebrationQueue !== 'undefined' && badgeCelebrationQueue.length);
  const started = Date.now();
  while (busy() && Date.now() - started < 60000) await new Promise(r => setTimeout(r, 500));
  if (busy()) return;
  const ov = document.createElement('div');
  ov.id = 'friends-push-modal';
  ov.className = 'app-modal-overlay';
  ov.innerHTML = `
    <div class="app-modal friends-push-modal" role="dialog" aria-modal="true" aria-labelledby="friends-push-modal-title">
      <div class="app-modal-header"><h3 id="friends-push-modal-title">${t('friends.push.firstTitle')}</h3>
        <button type="button" class="app-modal-close" data-no-emoji-icons data-push-invite="later" aria-label="${escapeAttr(t('friends.push.later'))}">✕</button>
      </div>
      <div class="app-modal-body">${friendsPushInviteHTML(mode, true)}</div>
    </div>`;
  const onKey = (e) => { if (e.key === 'Escape'){ document.removeEventListener('keydown', onKey); friendsPushInviteAction('later'); } };
  ov.addEventListener('click', (e) => {
    const b = e.target.closest('[data-push-invite]');
    if (b){ document.removeEventListener('keydown', onKey); friendsPushInviteAction(b.dataset.pushInvite, b); return; }
    if (e.target === ov){ document.removeEventListener('keydown', onKey); friendsPushInviteAction('later'); }
  });
  document.addEventListener('keydown', onKey);
  document.body.appendChild(ov);
  ov.querySelector('[data-push-invite="enable"], [data-push-invite="later"]')?.focus();
}

// ---------- marco de sequência (chamado por registerStudyToday em fr/zh app.js) ----------
// O servidor registra só o maior marco ainda não registrado nesta sequência
// (5, 10, 15, 25, 50... 365) e é ele que aparece para os amigos.
function friendsRecordStreakMilestone(streak, lastDay){
  if (typeof CURRENT_USER === 'undefined' || !CURRENT_USER || !(Number(streak) >= 5) || !lastDay) return;
  try {
    Promise.resolve(supabaseClient.rpc('record_streak_milestone', { p_streak: Number(streak), p_last_day: lastDay }))
      .then(({ error } = {}) => { if (error) console.error('Erro ao registrar marco de sequência:', error); })
      .catch(e => console.error('Erro ao registrar marco de sequência:', e));
  } catch (e) { console.error('Erro ao registrar marco de sequência:', e); }
}

// ---------- atividade dos amigos: marcos de sequência + conquistas (últimos 7 dias) ----------
const FRIENDS_REACTIONS = ['🎉', '👏', '💪', '❤️'];
const FRIENDS_FEED_DAYS = 7;

function friendsCheerHTML(item){
  const picker = `<div class="friends-reactions" role="group" aria-label="${escapeAttr(t('friends.cheer.aria'))}" hidden>
      ${FRIENDS_REACTIONS.map(r => `<button type="button" class="friends-reaction ${item.my_reaction === r ? 'is-mine' : ''}" data-cheer-reaction="${r}" aria-label="${r}">${r}</button>`).join('')}
    </div>`;
  const btn = item.my_reaction
    ? `<button type="button" class="friends-cheer is-done" data-cheer-open="1" aria-expanded="false">${t('friends.cheer.done', { r: item.my_reaction })}</button>`
    : `<button type="button" class="btn btn-secondary btn-sm friends-cheer" data-cheer-open="1" aria-expanded="false">${t('friends.cheer.btn')}</button>`;
  return `<div class="friends-cheer-wrap">${btn}${picker}</div>`;
}

async function loadFriendsActivity(){
  const box = document.getElementById('friends-activity');
  if (!box) return;
  if (!box.children.length) box.innerHTML = loadingHTML(t('loading.friendsNews'));
  const appKey = (typeof APP_KEY !== 'undefined') ? APP_KEY : LanguageRegistry.defaultAppKey();
  // Conquistas: friends_badge_feed (091, com Parabéns); sem ela, a lista antiga (friends_activity, sem botão).
  let [badgesRes, streakRes] = await Promise.all([
    supabaseClient.rpc('friends_badge_feed', { p_limit: 30 }),
    supabaseClient.rpc('friends_streak_feed', { p_limit: 20 }),
  ]);
  const badgeCheers = !badgesRes.error && Array.isArray(badgesRes.data);
  if (!badgeCheers) badgesRes = await supabaseClient.rpc('friends_activity', { p_language: appKey, p_limit: 20 });
  const el = document.getElementById('friends-activity');
  if (!el) return;
  if (badgesRes.error && streakRes.error){
    console.error('Erro ao carregar atividade dos amigos:', badgesRes.error, streakRes.error);
    el.innerHTML = `<p class="profile-edit-error">${t('friends.activity.error')}</p>`;
    return;
  }
  const since = Date.now() - FRIENDS_FEED_DAYS * 86400000;
  const nameOf = (r) => r.display_name || r.username || t('friends.activity.aFriend');
  // Conquistas com níveis: no feed só ouro e nível máximo (bronze e prata ficam no perfil). Conquista de curso só
  // aparece no site do mesmo idioma. Nome na forma neutra (o gênero do amigo é privado).
  const describe = (id) => (typeof describeBadgeId === 'function' ? describeBadgeId(id) : null);
  const seen = new Set();
  const badgeItems = (badgesRes.data || [])
    .map(r => ({ r, d: describe(r.badge_id), at: new Date(r.earned_at).getTime() }))
    .filter(x => x.d && !x.d.classic && x.at >= since && (x.d.tier === 'gold' || x.d.tier === 'max'))
    .filter(x => BadgeTracks.isAccountId(x.r.badge_id) || !x.r.langs || x.r.langs.includes(appKey))
    .filter(x => { const k = x.r.user_id + '|' + x.r.badge_id; if (seen.has(k)) return false; seen.add(k); return true; })
    .map(({ r, d, at }) => {
      const cheer = badgeCheers && BadgeTracks.allowsCongrats(d.track, d.tier);
      return { at, html: `<div class="friends-activity-row is-badge"${cheer ? ` data-cheer-friend="${escapeAttr(r.user_id)}" data-cheer-kind="badge" data-cheer-ref="${escapeAttr(r.badge_id)}"` : ''}>
      ${badgeMedalHTML(d, { size: 'xs' })}
      <span class="friends-activity-text">${t('friends.feed.badgeLevel', { name: `<strong>${escapeHTML(nameOf(r))}</strong>`, badge: `<strong>${escapeHTML(d.name)}</strong>` })}
        <span class="friends-activity-when">· ${escapeHTML(friendsTimeAgo(r.earned_at))}</span>
        ${Number(r.total_reactions) > 0 ? `<span class="friends-cheer-count">${tp('friends.cheer.count', Number(r.total_reactions))}</span>` : ''}
        ${r.my_congrats_thanked ? `<span class="friends-cheer-thanked">${t('friends.cheer.thanked', { name: escapeHTML(leaderboardFirstName(r)) })}</span>` : ''}
      </span>
      ${cheer ? friendsCheerHTML(r) : ''}
    </div>` };
    });
  // Marcos de sequência: com "Parabenizar" (as conquistas ganham o botão quando o critério for definido).
  const streakItems = (streakRes.data || []).map(r => ({ at: new Date(r.reached_at).getTime(), html: `
    <div class="friends-activity-row is-streak" data-cheer-friend="${escapeAttr(r.user_id)}" data-cheer-ref="${escapeAttr(r.ref)}">
      <span class="friends-medal is-fire" aria-hidden="true">🔥</span>
      <span class="friends-activity-text">${t('friends.feed.streak', { name: `<strong>${escapeHTML(nameOf(r))}</strong>`, n: Number(r.days) })}
        <span class="friends-activity-when">· ${escapeHTML(friendsTimeAgo(r.reached_at))}</span>
        ${Number(r.total_reactions) > 0 ? `<span class="friends-cheer-count">${tp('friends.cheer.count', Number(r.total_reactions))}</span>` : ''}
        ${r.my_congrats_thanked ? `<span class="friends-cheer-thanked">${t('friends.cheer.thanked', { name: escapeHTML(leaderboardFirstName(r)) })}</span>` : ''}
      </span>
      ${friendsCheerHTML(r)}
    </div>` }));
  const items = [...streakItems, ...badgeItems].sort((a, b) => b.at - a.at).slice(0, 6);
  el.innerHTML = items.length ? items.map(i => i.html).join('') : `<p class="friends-feed-empty">${t('friends.activity.empty')}</p>`;
}

async function friendsSendCheer(row, reaction, btn){
  if (btn) btn.disabled = true;
  const res = await friendsRpc('congratulate_friend', { p_friend: row.dataset.cheerFriend, p_kind: row.dataset.cheerKind || 'streak', p_ref: row.dataset.cheerRef, p_reaction: reaction });
  if (!res.ok){ showToast(friendsErrorMessage(res.error)); if (btn) btn.disabled = false; return; }
  showToast(t('friends.toast.cheered', { r: reaction }));
  await loadFriendsActivity();
}

// ---------- parabéns que eu recebi (com "Agradecer") ----------
async function loadFriendsReceivedCongrats(){
  const box = document.getElementById('friends-received');
  if (!box) return;
  const { data, error } = await supabaseClient.rpc('my_received_congrats', { p_limit: 20 });
  const el = document.getElementById('friends-received');
  if (!el) return;
  if (error){ console.error('Erro ao carregar parabéns recebidos:', error); el.hidden = true; return; }
  const rows = data || [];
  if (!rows.length){ el.hidden = true; el.innerHTML = ''; return; }
  el.hidden = false;
  el.innerHTML = `<h3 class="friends-received-title">🎉 ${t('friends.received.title')}</h3>` + rows.map(r => {
    const name = r.display_name || r.username || t('friends.activity.aFriend');
    const days = Number(String(r.target_ref || '').split('@')[0]) || 0;
    // Parabéns por conquista: o nome do nível vem do catálogo, no gênero da própria pessoa (ela está vendo).
    const own = r.target_kind === 'badge' && typeof describeBadgeId === 'function' ? describeBadgeId(r.target_ref) : null;
    const ownName = own ? (BadgeTracks.levelName(t, own.track, own.level, badgeOwnGender(), badgeNameVars(evaluateBadgeTracks(STATE).m)) || own.name) : '';
    const text = own
      ? t('friends.received.rowBadge', { name: `<strong>${escapeHTML(name)}</strong>`, r: escapeHTML(r.reaction), badge: `<strong>${escapeHTML(ownName)}</strong>` })
      : t('friends.received.row', { name: `<strong>${escapeHTML(name)}</strong>`, r: escapeHTML(r.reaction), n: days });
    return `<div class="friends-received-row" data-congrats-id="${escapeAttr(String(r.id))}">
      ${friendAvatarHTML({ username: r.username, display_name: r.display_name, avatar_url: r.avatar_url }, r.from_user)}
      <span class="friends-activity-text">${text}
        <span class="friends-activity-when">· ${escapeHTML(friendsTimeAgo(r.created_at))}</span></span>
      ${r.thanked
        ? `<span class="friends-thanked-chip">${t('friends.received.thanked')}</span>`
        : `<button type="button" class="btn btn-primary btn-sm friends-thank" data-thank-congrats="${escapeAttr(String(r.id))}">${t('friends.received.thank')}</button>`}
    </div>`;
  }).join('');
}

async function friendsThank(id, btn){
  if (btn) btn.disabled = true;
  const res = await friendsRpc('thank_friend_congrats', { p_congrats_id: Number(id) });
  if (!res.ok){ showToast(friendsErrorMessage(res.error)); if (btn) btn.disabled = false; return; }
  showToast(t('friends.toast.thanked'));
  await loadFriendsReceivedCongrats();
}

// ---------- preferências (avisos + "aceitar novos pedidos") ----------
const FRIENDS_PREF_FIELDS = [
  { key: 'notify_requests', label: () => t('friends.pref.notify_requests') },
  { key: 'notify_accepts', label: () => t('friends.pref.notify_accepts') },
  { key: 'notify_overtakes', label: () => t('friends.pref.notify_overtakes') },
  { key: 'notify_congrats', label: () => t('friends.pref.notify_congrats') },
  { key: 'accept_requests', label: () => t('friends.pref.accept_requests') },
  { key: 'suggest_me', label: () => t('friends.pref.suggest_me') },
  { key: 'accept_nudges', label: () => t('friends.pref.accept_nudges') },
  { key: 'notify_missions', label: () => t('friends.pref.notify_missions') },
  { key: 'join_duo_missions', label: () => t('friends.pref.join_duo_missions') },
];

// Mora em Configurações > Notificações (shared/notification-preferences.js
// chama esta função depois de desenhar a aba). O contêiner é recriado a cada
// render de lá, então o listener é ligado de novo junto com ele.
async function loadFriendsPrefs(){
  const body = document.getElementById('friends-prefs-body');
  if (!body || typeof CURRENT_USER === 'undefined' || !CURRENT_USER) return;
  body.innerHTML = loadingHTML(t('loading.friendsPrefs'));
  const { data, error } = await supabaseClient.from('friend_settings').select('*').eq('user_id', CURRENT_USER.id).maybeSingle();
  const box = document.getElementById('friends-prefs-body');
  if (!box) return;
  if (error){ console.error('Erro ao carregar preferências de amigos:', error); box.innerHTML = `<p class="profile-edit-error">${t('friends.prefs.error')}</p>`; return; }
  const cur = data || {};
  // Interruptores no Design System do painel (Configurações > Notificações, bloco Amigos).
  box.innerHTML = FRIENDS_PREF_FIELDS.map(f => `
    <label class="friends-pref-row p-linha-opcao">
      <span>${escapeHTML(f.label())}</span>
      <input type="checkbox" role="switch" data-friends-pref="${f.key}" ${cur[f.key] === false ? '' : 'checked'}>
    </label>`).join('') + `<p class="profile-edit-hint p-descricao">${t('friends.prefs.hint')}</p>`;
  if (box.dataset.friendsPrefsWired !== '1'){
    box.dataset.friendsPrefsWired = '1';
    box.addEventListener('change', (e) => {
      const pref = e.target.closest('[data-friends-pref]');
      if (pref) saveFriendsPref(pref.dataset.friendsPref, pref.checked, pref);
    });
  }
}

async function saveFriendsPref(key, value, input){
  if (!FRIENDS_PREF_FIELDS.some(f => f.key === key)) return;
  input.disabled = true;
  const { error } = await supabaseClient.from('friend_settings')
    .upsert({ user_id: CURRENT_USER.id, [key]: value, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
  input.disabled = false;
  if (error){
    console.error('Erro ao salvar preferência de amigos:', error);
    input.checked = !value;
    showToast(t('friends.toast.saveError'));
    return;
  }
  showToast(t('friends.toast.prefSaved'));
}

async function friendsInviteAction(kind){
  // Gaveta de compartilhar comum (shared/compartilhar.js, 2026-12-19): WhatsApp, Copiar link, QR code e Mais opções.
  if (window.Compartilhar){
    await window.Compartilhar.abrir({ url: friendsMyInviteLink, texto: t('friends.shareText'), titulo: t('friends.shareTitle') });
    return;
  }
  const link = await friendsMyInviteLink();
  if (!link){ showToast(t('friends.toast.linkError')); return; }
  const text = t('friends.shareText');
  if (kind === 'share' && navigator.share){
    try { await navigator.share({ title: t('friends.shareTitle'), text, url: link }); } catch (e) { /* cancelado */ }
    return;
  }
  try {
    await navigator.clipboard.writeText(link);
    showToast(t('friends.toast.linkCopied'));
  } catch (e) {
    window.prompt(t('friends.promptCopy'), link);
  }
}

async function runFriendsSearch(rawQuery){
  const box = document.getElementById('friends-search-results');
  if (!box) return;
  const q = (rawQuery || '').trim();
  const seq = ++FRIENDS_STATE.searchSeq;
  if (q.length < 3){ box.innerHTML = q ? `<p class="profile-edit-hint">${t('friends.searchMin')}</p>` : ''; return; }
  box.innerHTML = `<p class="profile-edit-hint">${t('friends.searching')}</p>`;
  const rows = await searchFriendProfiles(q);
  if (seq !== FRIENDS_STATE.searchSeq) return; // chegou uma busca mais nova
  if (rows == null){ box.innerHTML = `<p class="profile-edit-error">${t('friends.searchError')}</p>`; return; }
  if (!rows.length){ box.innerHTML = `<p class="profile-empty-note">${t('friends.searchEmpty')}</p>`; return; }
  box.innerHTML = rows.map(r => `
    <div class="friends-row" data-friend-row="${escapeAttr(r.user_id)}">
      ${friendPersonHTML({ username: r.username, display_name: r.display_name, avatar_url: r.avatar_url }, r.user_id)}
      <div class="friends-row-actions">${friendsRelationActionsHTML(r.relation, r.user_id)}</div>
    </div>`).join('');
}

function friendsCloseMenus(refocus){
  document.querySelectorAll('.friends-reactions:not([hidden])').forEach(p => {
    p.hidden = true;
    const btn = p.parentElement.querySelector('[data-cheer-open]');
    btn?.setAttribute('aria-expanded', 'false');
    if (refocus) btn?.focus();
  });
  document.querySelectorAll('.friend-card-menu:not([hidden])').forEach(m => {
    m.hidden = true;
    const btn = m.parentElement.querySelector('[data-friend-menu]');
    btn?.setAttribute('aria-expanded', 'false');
    if (refocus) btn?.focus();
  });
}

function wireFriendsView(wrap){
  const input = wrap.querySelector('#friends-search-input');
  let timer = null;
  input?.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => runFriendsSearch(input.value), 350);
  });
  // Delegação única, ligada UMA vez só: #friends-content nunca é recriado, só o
  // conteúdo dele -- ligar de novo a cada render acumularia listeners (confirm()
  // repetido, ações em dobro). Cobre as listas e os resultados da busca.
  if (wrap.dataset.friendsWired === '1') return;
  wrap.dataset.friendsWired = '1';
  wrap.addEventListener('click', async (e) => {
    if (e.target.closest('[data-friends-qr]')){ friendsShowInviteQr(); return; }
    const nudge = e.target.closest('[data-friend-nudge]');
    if (nudge){ if (!nudge.disabled) friendsNudge(nudge.dataset.friendNudge, nudge); return; }
    const pushBtn = e.target.closest('#friends-push-invite [data-push-invite]');
    if (pushBtn){ if (!pushBtn.disabled) friendsPushInviteAction(pushBtn.dataset.pushInvite, pushBtn); return; }
    const duoInvite = e.target.closest('[data-duo-invite]');
    if (duoInvite){ if (!duoInvite.disabled) friendsStartDuo(duoInvite.dataset.duoInvite, duoInvite); return; }
    const dismiss = e.target.closest('[data-suggest-dismiss]');
    if (dismiss){ friendsDismissSuggestion(dismiss.dataset.suggestDismiss, dismiss); return; }
    const menuBtn = e.target.closest('[data-friend-menu]');
    if (menuBtn){
      const menu = menuBtn.parentElement.querySelector('.friend-card-menu');
      const opening = menu.hidden;
      friendsCloseMenus();
      menu.hidden = !opening;
      menuBtn.setAttribute('aria-expanded', String(opening));
      if (opening){ window.MenusSuspensos?.abrirAcima(menu, menuBtn, menu); menu.querySelector('button')?.focus(); }
      return;
    }
    if (e.target.closest('.friend-card-menu')) friendsCloseMenus();
    const person = e.target.closest('[data-open-profile]');
    if (person && person.dataset.openProfile && !e.target.closest('[data-friend-action]')){
      if (typeof openPublicProfileModalForUsername === 'function') openPublicProfileModalForUsername(person.dataset.openProfile);
      return;
    }
    const cheerOpen = e.target.closest('[data-cheer-open]');
    if (cheerOpen){
      const picker = cheerOpen.parentElement.querySelector('.friends-reactions');
      const opening = picker.hidden;
      document.querySelectorAll('#friends-content .friends-reactions:not([hidden])').forEach(p => { p.hidden = true; p.parentElement.querySelector('[data-cheer-open]')?.setAttribute('aria-expanded', 'false'); });
      picker.hidden = !opening;
      cheerOpen.setAttribute('aria-expanded', String(opening));
      if (opening) picker.querySelector('button')?.focus();
      return;
    }
    const reactionBtn = e.target.closest('[data-cheer-reaction]');
    if (reactionBtn){ friendsSendCheer(reactionBtn.closest('[data-cheer-ref]'), reactionBtn.dataset.cheerReaction, reactionBtn); return; }
    const thankBtn = e.target.closest('[data-thank-congrats]');
    if (thankBtn){ friendsThank(thankBtn.dataset.thankCongrats, thankBtn); return; }
    const chip = e.target.closest('[data-friends-rank-scope]');
    if (chip){ FRIENDS_STATE.rankScope = chip.dataset.friendsRankScope; loadFriendsMiniRank(); return; }
    if (e.target.closest('[data-friends-rank-more]')){
      if (typeof LEADERBOARD_PENDING_MODE !== 'undefined') LEADERBOARD_PENDING_MODE = 'friends';
      if (typeof switchTab === 'function') switchTab('leaderboard');
      return;
    }
    const invite = e.target.closest('[data-friends-invite]');
    if (invite){ friendsInviteAction(invite.dataset.friendsInvite); return; }
    const btn = e.target.closest('[data-friend-action]');
    if (!btn || btn.disabled) return;
    await handleFriendAction(btn.dataset.friendAction, btn.dataset.userId, btn);
  });
  // Fecha o menu ⋯ aberto ao clicar fora dele ou apertar Esc.
  document.addEventListener('click', (e) => { if (!e.target.closest('.friend-card-more, .friend-card-menu, .friends-cheer-wrap')) friendsCloseMenus(); });
  wrap.addEventListener('keydown', (e) => {
    if (e.key === 'Escape'){ friendsCloseMenus(true); return; }
    const menu = e.target.closest && e.target.closest('.friend-card-menu:not([hidden])');
    if (menu) window.MenusSuspensos?.setas(e, menu.querySelectorAll('button')); // regra 3 de .claude/rules/menus-suspensos.md
  });
}

// Faz a ação, mostra o resultado e redesenha a tela. Botão fica desabilitado
// durante a chamada (evita duplo clique).
async function handleFriendAction(action, userId, btn){
  if (action === 'remove' && !window.confirm(t('friends.confirmRemove'))) return;
  if (btn) btn.disabled = true;
  const daSugestao = action === 'add' && btn && btn.classList.contains('friend-suggest-add');
  if (daSugestao && typeof movAperto === 'function') movAperto(btn);
  let res;
  if (action === 'add') res = await sendFriendRequest(userId);
  else if (action === 'accept') res = await respondFriendRequest(userId, true);
  else if (action === 'decline') res = await respondFriendRequest(userId, false);
  else if (action === 'cancel') res = await cancelFriendRequest(userId);
  else if (action === 'remove') res = await removeFriend(userId);
  else return;

  if (!res.ok){
    showToast(friendsErrorMessage(res.error));
  } else if (action === 'add'){
    const aceito = res.data?.status === 'accepted';
    showToast(aceito ? t('friends.toast.nowFriends') : t('friends.toast.sent'));
    if (daSugestao && !aceito) await friendsSugestaoEnviada(btn);
  } else if (action === 'accept'){
    showToast(t('friends.toast.accepted'));
  } else if (action === 'remove'){
    showToast(t('friends.toast.removed'));
  }
  // Trilha Amigos (conquistas com níveis): recontar depois de aceitar ou desfazer amizade.
  if (res.ok && typeof loadFriendsAcceptedCount === 'function') loadFriendsAcceptedCount();
  await renderFriendsView();
  refreshFriendRequestCount();
  if (typeof refreshFriendsRankingViews === 'function') refreshFriendsRankingViews();
}

// Sugestão adicionada (autora, 2026-12-19): o botão vira "✓ Pedido enviado!" (a mesma frase do aviso de cima), fica um instante
// e o cartão sai da fileira; só então a tela é redesenhada. Quem pediu menos movimento vê a tela redesenhada na hora, como antes.
function friendsSugestaoEnviada(btn){
  const card = btn && btn.closest('[data-suggest-row]');
  if (!card || typeof movSairDaFila !== 'function' || (typeof movCalmo === 'function' && movCalmo())) return Promise.resolve();
  btn.disabled = false; btn.setAttribute('aria-disabled', 'true');
  btn.classList.add('mov-enviado');
  btn.innerHTML = `<span class="mov-check" aria-hidden="true">✓</span> ${escapeHTML(t('friends.toast.sent'))}`;
  const espera = typeof movMs === 'function' ? movMs('--mov-mostrar-enviado', 800) : 800;
  return new Promise(r => setTimeout(() => movSairDaFila(card, r), espera));
}

// ---------- botão no perfil público (modal do Ranking / #/user/x) ----------
// Só para quem está logado e não é a própria pessoa.
async function renderFriendProfileAction(bodyEl, profile){
  if (!bodyEl || !profile) return;
  const slot = bodyEl.querySelector('#public-profile-friend-slot');
  if (!slot) return;
  const relation = await fetchFriendshipWith(profile.user_id);
  if (!relation || relation === 'self'){ slot.innerHTML = ''; return; }
  slot.innerHTML = `<div class="friends-profile-actions">${friendsRelationActionsHTML(relation, profile.user_id)}</div>`;
  slot.querySelectorAll('[data-friend-action]').forEach(btn => {
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      const action = btn.dataset.friendAction;
      let res;
      if (action === 'add') res = await sendFriendRequest(profile.user_id);
      else if (action === 'accept') res = await respondFriendRequest(profile.user_id, true);
      else if (action === 'decline') res = await respondFriendRequest(profile.user_id, false);
      else if (action === 'cancel') res = await cancelFriendRequest(profile.user_id);
      if (res && !res.ok) showToast(friendsErrorMessage(res.error));
      else if (action === 'add') showToast(res?.data?.status === 'accepted' ? t('friends.toast.nowFriends') : t('friends.toast.sent'));
      await renderFriendProfileAction(bodyEl, profile);
      refreshFriendRequestCount();
    });
  });
}
