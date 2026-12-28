// ---------- Papéis (aluno/professora/admin) -- Fase 1 do sistema de alunos
// particulares (ver CLAUDE.md, auditoria 2026-09-19) ----------
// Primeira peça de um modelo real de "quem é aluno x quem é professora",
// além do teste de igualdade de e-mail hardcoded (isAdminUser(), em
// fr/zh app.js) que era, até aqui, a única forma de "papel" que existia na
// plataforma. Este arquivo só LÊ o papel novo (profiles.role,
// teacher_students) -- não substitui isAdminUser() em nenhum call site
// existente, decisão registrada explicitamente como fora do escopo desta
// fase.
//
// Depende de (carregado na mesma posição de shared/admin-badges.js --
// antes de app.js, só referencia globals dentro de função):
//   - shared/supabase-client.js (supabaseClient)
//   - shared/auth.js            (CURRENT_USER)
//   - shared/profile.js         (ensureProfileLoaded, PROFILE_CACHE,
//                                 slugifyUsername)

// `role` vem de graça no `select('*')` que ensureProfileLoaded() já faz --
// sem round-trip extra. Valor padrão da coluna é 'user' (renomeado de
// 'student' -- ver migration 042/CLAUDE.md: "role" é um papel de
// PLATAFORMA, distinto de "aluno formal" (vínculo em teacher_students),
// que nunca teve nada a ver com esta coluna).
async function fetchMyRole(){
  const profile = await ensureProfileLoaded();
  return profile?.role || 'user';
}

function isTeacherOrAdmin(){
  return PROFILE_CACHE?.role === 'teacher' || PROFILE_CACHE?.role === 'admin';
}

// Todos os vínculos da professora logada, com username/display_name da
// aluna já resolvidos -- mesmo padrão de fetchAllGrantsWithUsernames()
// (admin-badges.js): teacher_students e profiles não têm FK direta entre
// si, então o join é feito aqui em JS.
async function fetchMyStudents(){
  return fetchMyTeacherLinks('active');
}

// Convites que a professora mandou e o aluno ainda não respondeu (077). Os
// vencidos (mais de 14 dias) vêm junto: a tela mostra "venceu" e oferece reenviar.
async function fetchMyPendingInvites(){
  return fetchMyTeacherLinks('invited');
}

async function fetchMyTeacherLinks(status){
  if (!CURRENT_USER) return [];
  const { data: links, error } = await supabaseClient
    .from('teacher_students')
    .select('*')
    .eq('teacher_id', CURRENT_USER.id)
    .eq('status', status)
    .order(status === 'invited' ? 'invited_at' : 'created_at', { ascending: false });
  if (error){ console.error('Erro ao carregar alunos:', error); return []; }
  if (!links?.length) return [];
  const studentIds = [...new Set(links.map(l => l.student_id))];
  // 080: convidado com perfil privado ainda não é aluno; profile_cards traz o nome.
  const profiles = await fetchProfileCards(studentIds);
  const byId = Object.fromEntries((profiles || []).map(p => [p.user_id, p]));
  return links.map(l => ({ ...l, username: byId[l.student_id]?.username, display_name: byId[l.student_id]?.display_name, avatar_url: byId[l.student_id]?.avatar_url }));
}

// Vincula uma aluna (por @username) à professora logada, num idioma
// específico -- cada aluno vale pra exatamente 1 idioma (decisão
// registrada no CLAUDE.md), então language_app_key é obrigatório, não um
// vínculo "geral" da conta.
async function assignStudentToTeacher(studentUsername, languageAppKey){
  const clean = slugifyUsername(studentUsername);
  if (!clean) return { ok: false, error: 'Digite o @username da aluna.' };
  if (!LanguageRegistry.isKnownAppKey(languageAppKey)){
    return { ok: false, error: 'Idioma inválido.' };
  }
  const target = await resolveProfileByUsername(clean);
  if (!target) return { ok: false, error: 'Não achei ninguém com esse @username. Confira a grafia.' };
  if (target.user_id === CURRENT_USER?.id) return { ok: false, error: 'Você não pode se atribuir como sua própria aluna.' };
  // 1 professora ativa por idioma (índice da 077): avisa antes, com a mensagem certa.
  const { data: activeLinks } = await supabaseClient
    .from('teacher_students')
    .select('teacher_id')
    .eq('student_id', target.user_id).eq('language_app_key', languageAppKey).eq('status', 'active');
  if ((activeLinks || []).some(l => l.teacher_id === CURRENT_USER.id)) return { ok: false, error: t('tinvite.err.already_student') };
  if ((activeLinks || []).length) return { ok: false, error: t('tinvite.err.student_has_teacher') };
  const { error } = await supabaseClient
    .from('teacher_students')
    .insert({ teacher_id: CURRENT_USER.id, student_id: target.user_id, language_app_key: languageAppKey });
  if (error){
    if (error.code === '23505'){
      // Vínculo antigo ('removed' ou convite pendente): reativa o mesmo registro.
      const { data: revived } = await supabaseClient
        .from('teacher_students')
        .update({ status: 'active' })
        .eq('teacher_id', CURRENT_USER.id).eq('student_id', target.user_id).eq('language_app_key', languageAppKey).in('status', ['removed', 'invited'])
        .select('id');
      if (!revived || !revived.length) return { ok: false, error: t('tinvite.err.student_has_teacher') };
    } else {
      console.error('Erro ao vincular aluna:', error);
      return { ok: false, error: 'Não foi possível vincular agora.' };
    }
  }
  // O badge da professora (o da autora é "Turma da Prof. Brune") entra e sai
  // sozinho com o vínculo ativo: trigger da migration 077 em teacher_students.
  return { ok: true, target };
}

// Desvincular nunca apaga progresso. A admin apaga o registro (como sempre);
// a professora que não é admin só pode marcar 'removed' (policy da 076), o
// que também guarda o histórico do vínculo.
async function removeStudentLink(linkId){
  // 2026-12-06: a admin também só marca 'removed' (antes apagava a linha e o histórico do ex-aluno sumia, como no caso da
  // Carmen); apagar só se a marcação falhar.
  // P-150: a regra de acesso pode filtrar a linha sem dar erro (0 linhas alteradas); só vale como feito se 1 linha mudou.
  const { data, error } = await supabaseClient.from('teacher_students').update({ status: 'removed' }).eq('id', linkId).select('id');
  if (!error) return { ok: Array.isArray(data) && data.length === 1 };
  const admin = typeof isAdminUser === 'function' && isAdminUser();
  if (!admin) return { ok: false };
  const del = await supabaseClient.from('teacher_students').delete().eq('id', linkId);
  return { ok: !del.error };
}

// Fase 5.1 do sistema de alunas particulares (ver CLAUDE.md, seção
// "limite de cartões próprios") -- checa se a conta logada tem pelo menos
// um vínculo ATIVO como aluna de alguma professora (teacher_students,
// status='active'). Usado por shared/my-flashcards.js como o eixo "aluno x
// não-aluno" que decide se o limite de quantidade de "Meus Cartões" se
// aplica: aluna vinculada a uma professora tem cartões ilimitados, o resto
// (hoje a maioria das contas) tem o teto do plano grátis. Não substitui
// fetchMyRole()/isTeacherOrAdmin() -- eixo diferente (vínculo, não papel).
async function hasActiveTeacherLink(){
  if (!CURRENT_USER) return false;
  const { data, error } = await supabaseClient
    .from('teacher_students')
    .select('id')
    .eq('student_id', CURRENT_USER.id)
    .eq('status', 'active');
  if (error){ console.error('Erro ao checar vínculo com professora:', error); return false; }
  return (data || []).length > 0;
}

// ---------- Prompt-mestre "reformulação gratuito x premium" (ver CLAUDE.md,
// grillado em 3 rodadas) ----------
// Eixo NOVO e SEPARADO de hasActiveTeacherLink() acima -- vínculo com
// professora continua isentando do teto de QUANTIDADE de cartões próprios
// (Fase 5.1, sem mudança). `plan_tier` decide uma coisa diferente: se a
// conta pode usar os formatos RICOS (imagem/áudio/múltipla escolha/
// completar frase) em cartão próprio -- hoje exclusivos de cartão de
// professora (Fase 8a/8c). Uma conta pode ter as duas isenções, uma só, ou
// nenhuma -- não são a mesma coisa, mesmo que as duas acabem "desbloqueando
// coisa" pra quantidade/qualidade de Meus Cartões.
// Plano EFETIVO da conta logada (o que a interface usa). Para a autora
// (isAdminUser), o Admin Mode decide: ON = Premium (todos os privilégios);
// OFF = plano grátis, pra ela ver o site como uma aluna Free. Para qualquer
// outra conta é sempre o plan_tier real do banco. Os gates do SERVIDOR (ex.:
// Decks públicos) leem o plan_tier real -- por isso a conta da autora fica
// com plan_tier='premium' no banco; com Admin Mode OFF só a interface muda.
function effectivePlanTier(profile){
  if (typeof isAdminUser === 'function' && isAdminUser()){
    if (!profile) return 'premium';
    return profile.admin_mode !== false ? 'premium' : 'free';
  }
  return profile?.plan_tier || 'free';
}

async function fetchMyPlanTier(){
  const profile = await ensureProfileLoaded();
  return effectivePlanTier(profile);
}

// Etapa 5 (decisões da dona, 2026-10-22): "é Premium?" deixou de ser plan_tier. Cada recurso pergunta pela
// SUA permissão na tabela Admin > Planos (planCan/planLimit, shared/permissions.js). isPremium() fica só como
// "a conta tem algum plano pago ou de professora" (selos), sem decidir acesso a nada.
function isPremium(){ return myPlanKind() === 'premium'; }

// Que selo mostrar: 'premium' (Premium Basic/Pro, Professora ou admin com Admin Mode ligado), 'student'
// (vínculo ativo com uma professora) ou 'free'. Só para TEXTO; o que a conta pode fazer vem de planCan/planLimit.
function myPlanKind(){
  if (typeof isAdminUser === 'function' && isAdminUser()){
    return (PROFILE_CACHE && PROFILE_CACHE.admin_mode === false) ? 'free' : 'premium';
  }
  const roles = (typeof MY_PERMISSIONS !== 'undefined' && MY_PERMISSIONS && Array.isArray(MY_PERMISSIONS.roles)) ? MY_PERMISSIONS.roles : [];
  if (roles.some(r => r === 'premium_basic' || r === 'premium_pro' || r === 'teacher')) return 'premium';
  if (roles.includes('student')) return 'student';
  return 'free';
}

// Cartões próprios ATIVOS da conta em TODOS os cursos (o limite é por conta, decisão 5 da dona).
async function fetchMyActiveOwnFlashcardsAllCourses(){
  if (!CURRENT_USER) return [];
  const { data, error } = await supabaseClient
    .from('own_flashcards')
    .select('*')
    .eq('owner_id', CURRENT_USER.id)
    .eq('status', 'active');
  if (error){ console.error('Erro ao contar seus cartões:', error); return []; }
  return data || [];
}

// Limite de cartões próprios: a célula "Cartões próprios" da tabela (own_cards_limit), contada POR CONTA.
// { unlimited, limit, rows } -- rows = cartões ativos de todos os cursos (o que conta no limite).
// Passar `unlimited` como hasTeacherLink e `limit` como limit para as funções de shared/deck-engine.js.
// Quem já passou do limite não perde nada: só não cria cartões novos (o "limite corta e avisa" continua igual).
async function fetchMyOwnCardsQuota(){
  if (typeof loadMyPermissions === 'function') await loadMyPermissions();
  const lim = typeof planLimit === 'function' ? planLimit('own_cards_limit') : undefined;
  const fallback = typeof FREE_OWN_FLASHCARD_LIMIT === 'number' ? FREE_OWN_FLASHCARD_LIMIT : 20;
  const limit = lim === undefined ? fallback : lim;
  const rows = await fetchMyActiveOwnFlashcardsAllCourses();
  return { unlimited: limit === null, limit: limit === null ? Infinity : limit, rows };
}

// Compatibilidade: true quando a tabela não põe teto de cartões próprios para esta conta.
async function hasUnlimitedOwnCards(){
  const q = await fetchMyOwnCardsQuota();
  return q.unlimited;
}

// Ativação/remoção manual do Premium -- sem checkout Stripe real nesta
// entrega (escopo travado no grilling: "só infraestrutura por enquanto").
// Só quem já é admin pode chamar isto (gate de UI em shared/admin-users.js,
// RLS de profiles continua exigindo o mesmo e-mail admin pra UPDATE, mesmo
// padrão de todo campo administrativo já existente -- ver migration 023).
async function setPlanTier(userId, tier){
  if (!['free', 'premium'].includes(tier)) return { ok: false, error: 'Plano inválido.' };
  const { error } = await supabaseClient.from('profiles').update({ plan_tier: tier }).eq('user_id', userId);
  if (error){ console.error('Erro ao mudar plano:', error); return { ok: false, error: 'Não foi possível mudar o plano agora.' }; }
  return { ok: true };
}

// Busca QUALQUER conta registrada por @username -- diferente de
// fetchMyStudents() (só as vinculadas como aluno formal), Premium se
// aplica a qualquer perfil (decisão do grilling: "qualquer conta
// registrada", não só quem tem vínculo pedagógico com uma professora).
// Select próprio (não reaproveita resolveProfileByUsername de
// admin-badges.js) porque precisa de `plan_tier` junto -- os outros
// chamadores daquela função não precisam desse campo, evitar carregar
// dado extra que ninguém mais usa.
async function searchAnyProfileByUsername(username){
  const clean = slugifyUsername(username);
  if (!clean) return null;
  const { data, error } = await supabaseClient
    .from('profiles')
    .select('user_id, username, display_name, plan_tier')
    .eq('username', clean)
    .maybeSingle();
  if (error){ console.error('Erro ao buscar usuário:', error); return null; }
  return data;
}
