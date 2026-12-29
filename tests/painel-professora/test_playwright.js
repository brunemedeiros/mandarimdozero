// Painel da professora x Painel de Admin, aba Planos (busca, papéis, matriz) e telas do aluno
// (Minhas aulas, Material de apoio). Reaproveita o stub em memória do Supabase de tests/fase-i.
// Rodar: node tests/painel-professora/test_playwright.js  (SHOTS=dir para salvar prints)
const { chromium } = require(require.resolve('playwright', { paths: [process.env.NODE_PATH || '/opt/node22/lib/node_modules'] }));
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const STUB = /const STUB = `([\s\S]*?)`;/.exec(fs.readFileSync(path.join(ROOT, 'tests/fase-i/test_playwright.js'), 'utf8'))[1];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const SHOTS = process.env.SHOTS || '';
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
let passed = 0, failed = 0;
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x) : ''); } };

// Rede do painel: RPCs da 075/076 e as tabelas novas, por cima do stub.
const PANEL_STUB = (who) => {
  const CAT = [['own_cards_limit','limit'],['rich_card_formats','bool'],['tts_monthly_quota','limit'],['public_deck_import','bool'],['public_deck_copy_count','bool'],['challenges_premium','bool'],['trail_skip_locked','bool'],['class_logs_view','bool'],['support_materials_view','bool'],['teacher_panel','bool'],['teacher_student_analytics','bool'],['teacher_board','bool']]
    .map(([key, kind], i) => ({ key, kind, label_pt: key, sort: i }));
  window.__DB.permission_catalog = CAT;
  window.__DB.role_permissions = [];
  for (const r of ['user','student','premium_basic','premium_pro','teacher']) for (const c of CAT)
    window.__DB.role_permissions.push({ role: r, permission_key: c.key, enabled: r !== 'user' || c.key === 'own_cards_limit', limit_value: c.key === 'own_cards_limit' && r === 'user' ? 20 : (c.key === 'tts_monthly_quota' ? 300 : null) });
  window.__DB.profiles = [
    { user_id: 'A', username: 'brune', display_name: 'Brune', plan_tier: 'premium', role: 'admin' },
    { user_id: 'P', username: 'carla.prof', display_name: 'Carla', plan_tier: 'free', role: 'user' },
    { user_id: 'S', username: 'ana', display_name: 'Ana Souza', plan_tier: 'free', role: 'user' },
    { user_id: 'S2', username: 'anabela', display_name: 'Anabela', plan_tier: 'free', role: 'user' },
  ];
  window.__DB.teacher_support_materials = [{ id: 1, teacher_id: 'A', student_id: 'S', language_app_key: window.__appKey, title: 'Resumo do passé composé', description: 'Leia antes da aula.', created_at: '2026-10-10T12:00:00Z' }];
  window.__grants = [];
  const roles = { A: { roles: ['user','premium_basic','teacher'], admin: true }, P: { roles: ['user','teacher'], admin: false }, S: { roles: ['user','student'], admin: false }, U: { roles: ['user'], admin: false } }[who];
  const perm = (k) => roles.admin || (roles.roles.includes('teacher') && ['teacher_panel'].includes(k)) || (roles.roles.includes('student') && ['class_logs_view','support_materials_view'].includes(k));
  const orig = supabaseClient.rpc.bind(supabaseClient);
  supabaseClient.rpc = async (name, args) => {
    (window.__rpcCalls = window.__rpcCalls || []).push([name, args]);
    if (name === 'my_permissions') return { data: { roles: roles.roles, admin: roles.admin, permissions: Object.fromEntries(CAT.map(c => [c.key, { enabled: perm(c.key), limit: null }])) }, error: null };
    // 103: link de agenda (token de 64 hex; gerar outro devolve um novo).
    // 117: Google Agenda conectado, 2 agendas, 1 evento para revisar.
    if (name === 'google_calendar_status') return { data: { connected: true, google_email: 'brune@gmail.com', last_sync_at: new Date().toISOString(), last_error: null,
      sources: [{ calendar_id: 'primary@x', summary: 'Brune Medeiros', is_primary: true, enabled: true, mode: 'matched' }, { calendar_id: 'trab@x', summary: 'Trabalho', is_primary: false, enabled: true, mode: 'all' }],
      counts: { linked: 12, review: 1, no_account: 3 }, waiting: [{ name: 'Olivia', n: 3, reason: 'nome na agenda' }] }, error: null };
    if (name === 'google_calendar_review_list') return { data: window.__gcalResolved ? [] : [{ id: 77, title: 'Aulas de francês', start_at: '2026-10-27T17:00:00Z', end_at: '2026-10-27T18:00:00Z', time_zone: 'America/Sao_Paulo', match_state: 'review', match_reason: 'não reconhecido', attendees: [], calendar_summary: 'Trabalho', class_log_id: null }], error: null };
    // 119: caixa inteira com "pulados": 12 para revisar (o 77 é o mais recente) e 1 pulado.
    if (name === 'google_calendar_review_items'){
      const mk = (id, day, extra) => Object.assign({ id, title: 'Evento ' + id, start_at: `2026-10-${String(day).padStart(2, '0')}T17:00:00Z`, end_at: null, time_zone: 'America/Sao_Paulo', match_state: 'review', match_reason: 'não reconhecido', attendees: [], calendar_summary: 'Trabalho', class_log_id: null, skipped_at: null }, extra || {});
      const all = [mk(77, 27, { title: 'Aulas de francês' })].concat(Array.from({ length: 11 }, (_, i) => mk(i + 1, i + 1, i === 10 ? { calendar_summary: null } : {})), [mk(90, 20, { title: 'Bia', skipped_at: '2026-10-23T10:00:00Z' })],
        [5, 12].map(d => mk(200 + d, d, { title: 'Agendamento - Prof. Brune (Liz J)', match_state: 'ignored', match_reason: 'regra: fora do site', attendees: [{ email: 'liz@x.invalid', name: 'Liz J' }] })));
      return { data: all.filter(e => !(window.__gcalResolved && window.__gcalResolved.p_event_id === e.id && window.__gcalResolved.p_action === 'student')), error: null };
    }
    if (name === 'google_calendar_resolve'){ window.__gcalResolved = args; return { data: 'linked', error: null }; }
    // 128: Conectar Notion conectado, banco escolhido; 2 aulas para aprovar e 1 nome para revisar.
    if (name === 'notion_status') return { data: window.__notionStatus || { connected: true, workspace: 'Brune', last_sync_at: new Date().toISOString(), last_error: null,
      source: { database_id: '1ed6b6a3e89f80b5a448000bc2dc1582', title: 'Calendário de Aulas', column_map: { date: 'Dt', student: 'Al' }, import_from: '2026-10-16', linked_on: '2026-11-05', enabled: true },
      counts: { linked: 9, approval: 2, review: 1, no_account: 0, recent: 3 } }, error: null };
    if (name === 'notion_review_items') return { data: { data: (window.__notionItems || [
      { id: 501, state: 'approval', name: 'Ana 🇧🇷', target: 'Ana Souza', class_date: '2026-10-21', topic: 'Passé composé', homework: 'Exercícios', attendance: 'Aula dada✅' },
      { id: 502, state: 'approval', name: 'Ana 🇧🇷', target: 'Ana Souza', class_date: '2026-10-20', topic: 'Imparfait' },
      { id: 503, state: 'review', reason: 'nome não reconhecido', name: 'Fred 🇧🇷', class_date: '2026-10-22', topic: 'Futur' },
      { id: 504, state: 'review', reason: 'sem aluno', name: null, class_date: '2026-10-16', topic: 'Pitch - Maxi', attendance: 'Pitch de vendas / contato com lead' }]) }, error: null };
    if (name === 'notion_former_students') return { data: { data: [{ student_id: 'EX1', language_app_key: window.__appKey, name: 'Carmen da Silva' }] }, error: null };
    if (name === 'notion_link_former'){ window.__notionFormer = args; return { data: { ok: true, n: 3 }, error: null }; }
    if (name === 'notion_assign_page'){ window.__notionAssign = args; return { data: { ok: true, state: 'linked' }, error: null }; }
    if (name === 'notion_discard'){ window.__notionDiscard = args; return { data: { ok: true, n: 1 }, error: null }; }
    if (name === 'notion_approve'){ window.__notionApprove = args; window.__notionItems = []; return { data: { ok: true, n: 1 }, error: null }; }
    // 187: nomes ligados do Notion e troca de quem é a aula.
    if (name === 'notion_name_links_list') return { data: { data: [
      { id: 71, name: 'Zadia Vento', action: 'student', student_id: 'S', classroom_id: null, language_app_key: window.__appKey, target: 'Ana Souza', aka: ['ana', 'Ana Souza'], lessons: 4 },
      { id: 72, name: 'Ana Souza (Aninha)', action: 'student', student_id: 'S', classroom_id: null, language_app_key: window.__appKey, target: 'Ana Souza', aka: ['ana', 'Ana Souza'], lessons: 1 }] }, error: null };
    if (name === 'notion_relink_name'){ (window.__relink = window.__relink || []).push(args); return { data: args.p_confirm ? { ok: true, moved: 4 } : { needs_confirm: true, comments: 2 }, error: null }; }
    if (name === 'notion_unlink_name'){ window.__unlink = args; return { data: { ok: true }, error: null }; }
    if (name === 'class_log_set_target'){ window.__setTarget = args; return { data: { ok: true, moved: true }, error: null }; }
    // 189
    if (name === 'notion_link_preview') return { data: { ok: true, lessons: 3, comments: 1 }, error: null };
    if (name === 'notion_link_and_move'){ (window.__ligar = window.__ligar || []).push(args); return { data: args.p_confirm ? { ok: true, moved: 3 } : { needs_confirm: true, comments: 1 }, error: null }; }
    if (name === 'class_log_join_same_day'){ window.__juntar = { args, salvou: window.__salvo === 'Salvo antes de juntar' }; return { data: { ok: true, joined: true, id: args.p_log }, error: null }; }
    if (name === 'notion_link_name'){ window.__notionLink = args; return { data: { ok: true, n: 1 }, error: null }; }
    if (name === 'notion_save_source'){ window.__notionSave = args; return { data: { ok: true }, error: null }; }
    if (name === 'my_calendar_feed_token') return { data: (args && args.p_regenerate ? 'b' : 'a').repeat(16), error: null };
    // 101: com horário; inclui 1 aula futura (próximas aulas) marcada em São Paulo.
    if (name === 'get_my_class_schedule') return { data: who === 'S' ? [
      { id: 3, class_date: '2099-01-05', start_time: '19:00:00', duration_minutes: 60, time_zone: 'America/Sao_Paulo', topic: 'Aula futura', homework: null, observations: null, attendance_name: null, attendance_color: null, skills: [], classroom_id: null, classroom_name: null },
      { id: 2, class_date: '2026-10-09', start_time: null, topic: 'Passé composé', homework: 'Exercícios 1 a 3', observations: null, attendance_name: 'Presente', attendance_color: 'green', skills: ['gramatica', 'escuta'], classroom_id: null, classroom_name: null },
      { id: 1, class_date: '2026-10-02', start_time: null, topic: 'Apresentação', homework: null, observations: 'Livro, página 12', attendance_name: 'Faltou', attendance_color: 'red', skills: [], classroom_id: 501, classroom_name: 'Dupla' },
    ] : [], error: null };
    // 094: aulas com Presença, Competências e aula de turma.
    if (name === 'get_my_class_log_entries') return { data: who === 'S' ? [
      { id: 2, class_date: '2026-10-09', topic: 'Passé composé', homework: 'Exercícios 1 a 3', observations: null, attendance_name: 'Presente', attendance_color: 'green', skills: ['gramatica', 'escuta'], classroom_id: null, classroom_name: null },
      { id: 1, class_date: '2026-10-02', topic: 'Apresentação', homework: null, observations: 'Livro, página 12', attendance_name: 'Faltou', attendance_color: 'red', skills: [], classroom_id: 501, classroom_name: 'Dupla' },
    ] : [], error: null };
    if (name === 'ensure_class_attendance_labels'){
      const L = window.__DB.class_attendance_labels = window.__DB.class_attendance_labels || [];
      if (!L.some(l => l.teacher_id === window.__uid)) L.push({ id: 61, teacher_id: window.__uid, name: 'Presente', color: 'green', counts_as: 'present', sort_order: 1, archived: false }, { id: 62, teacher_id: window.__uid, name: 'Faltou', color: 'red', counts_as: 'absent', sort_order: 2, archived: false });
      return { data: L.filter(l => l.teacher_id === window.__uid).sort((a, b) => a.sort_order - b.sort_order || a.id - b.id), error: null };
    }
    if (name === 'mural_list') return { data: { as_teacher: roles.roles.includes('teacher') ? { classrooms: [{ id: 501, name: 'Dupla', members: ['S'], unread: 0 }], roster: [] } : null, as_student: null }, error: null };
    if (name === 'get_my_class_logs') return { data: who === 'S' ? [
      { id: 2, class_date: '2026-10-09', topic: 'Passé composé', homework: 'Exercícios 1 a 3', observations: null },
      { id: 1, class_date: '2026-10-02', topic: 'Apresentação', homework: null, observations: 'Livro, página 12' },
    ] : [], error: null };
    if (name === 'admin_get_account_roles') return { data: { roles: ['user'].concat(window.__grants.filter(g => g[0] === args.p_user).map(g => g[1])), admin: args.p_user === 'A', grants: [] }, error: null };
    if (name === 'admin_grant_role'){ window.__grants.push([args.p_user, args.p_role]); return { data: {}, error: null }; }
    if (name === 'admin_revoke_role'){ window.__grants = window.__grants.filter(g => !(g[0] === args.p_user && g[1] === args.p_role)); return { data: {}, error: null }; }
    // Convite de aluno (077)
    if (name === 'teacher_invite_student'){
      if (args.p_student === 'S') return { data: { error: 'student_has_teacher' }, error: null };
      window.__DB.teacher_students.push({ id: 900 + window.__DB.teacher_students.length, teacher_id: window.__uid, student_id: args.p_student, language_app_key: args.p_lang, status: 'invited', invited_at: new Date().toISOString(), created_at: new Date().toISOString() });
      return { data: { ok: true, status: 'invited' }, error: null };
    }
    if (name === 'teacher_invite_link') return { data: { ok: true, code: args.p_reset ? 'zzz999yyy8' : (args.p_lang === 'mandarim' ? 'mmm111nnn2' : 'abc123def4') }, error: null };
    if (name === 'my_teacher_invites') return { data: who === 'S' && !window.__answered ? [{ link_id: 77, teacher_id: 'P', teacher_name: 'Carla', teacher_username: 'carla.prof', teacher_avatar: null, language_app_key: window.__appKey, invited_at: new Date(Date.now() - 2 * 86400000).toISOString() }] : [], error: null };
    if (name === 'respond_teacher_invite'){ window.__answered = args; return { data: { ok: true, status: args.p_accept ? 'active' : 'removed' }, error: null }; }
    if (name === 'invite_code_info') return { data: args.p_code === 'abc123def4' ? { teacher_name: 'Carla', teacher_username: 'carla.prof', teacher_avatar: null, language_app_key: 'frances' } : { error: 'invalid_code' }, error: null };
    if (name === 'accept_invite_code'){ window.__acceptedCode = args.p_code; return { data: { ok: true, status: 'active', language_app_key: 'frances' }, error: null }; }
    if (name === 'admin_set_role_permission'){ const r = window.__DB.role_permissions.find(x => x.role === args.p_role && x.permission_key === args.p_key); if (r){ r.enabled = args.p_enabled; r.limit_value = args.p_limit; } return { data: null, error: null }; }
    return orig(name, args);
  };
};

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  {
    const ctx = await browser.newContext({ serviceWorkers: 'block' });
    const page = await ctx.newPage();
    await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
    await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase|\/shared\/vendor\/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    await page.addInitScript(() => { try { sessionStorage.setItem('guest_mode', '1'); } catch (e) {} });
    await page.goto(`http://127.0.0.1:${port}/fr/index.html?convite=ABC123def4&x=1`);
    await page.waitForFunction(() => typeof teacherInvitesAfterLogin === 'function');
    check('link ?convite= guardado e tirado do endereço', await page.evaluate(() => localStorage.getItem('pendingTeacherInvite') === 'abc123def4' && location.search === '?x=1'), await page.evaluate(() => [localStorage.getItem('pendingTeacherInvite'), location.search]));
    await ctx.close();
  }
  // COMBO=fr-light roda só um pedaço (para rodar os quatro ao mesmo tempo); sem COMBO, roda tudo.
  const combos = [['fr','light'],['fr','dark'],['zh','light'],['zh','dark']].filter(c => !process.env.COMBO || c.join('-') === process.env.COMBO);
  for (const [lang, theme] of combos){
    const appKey = lang === 'fr' ? 'frances' : 'mandarim';
    for (const width of (theme === 'light' ? [1200, 390] : [1200])){
      const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width, height: 900 }, colorScheme: theme });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('dialog', d => d.accept());
      await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
      await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase|\/shared\/vendor\/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
      await page.addInitScript(() => { try { sessionStorage.setItem('guest_mode', '1'); } catch (e) {} });
      await page.goto(`http://127.0.0.1:${port}/${lang}/index.html`);
      await page.waitForFunction(() => typeof STATE !== 'undefined' && STATE.cards && STATE.cards.length > 0 && CURRENT_USER === false, null, { timeout: 15000 });
      const ev = (fn, arg) => page.evaluate(fn, arg);
      const L = (n, c, x) => check(`${lang}-${theme}-${width} ${n}`, c, x);
      const shot = async (name) => { if (SHOTS) { await page.waitForTimeout(450); await page.screenshot({ path: `${SHOTS}/${lang}-${theme}-${width}-${name}.png`, fullPage: !!process.env.FULL }); } };
      const login = async (who, email) => {
        await ev(([who, email, appKey, theme, stub]) => {
          document.documentElement.setAttribute('data-theme', theme);
          window.__appKey = appKey;
          CURRENT_USER = { id: who, email }; window.__uid = who;
          if (window.Novidades) window.Novidades.mostrar = async () => false;   // janela de novidades: testada em tests/novidades/
          isAdminUser = () => who === 'A';
          PROFILE_CACHE = { user_id: who, plan_tier: who === 'A' ? 'premium' : 'free', admin_mode: true };
          clearMyPermissions();
          eval(`(${stub})`)(who);
        }, [who, email, appKey, theme, PANEL_STUB.toString()]);
        await ev(async () => { await applyAdminModeUI(); await applyRoleNavUI(); });
      };
      const visible = (sel) => ev((s) => { const el = document.querySelector(s); return !!(el && el.offsetParent !== null && getComputedStyle(el).display !== 'none'); }, sel);

      // ---- conta comum ----
      await login('U', 'u@x.com');
      L('comum: sem menu professora', !(await ev(() => [...document.querySelectorAll('.teacher-only-nav')].some(e => e.style.display !== 'none'))));
      L('comum: sem item Aluno', await ev(() => document.getElementById('student-panel-btn').style.display === 'none'));

      // ---- aluna com aulas e material ----
      await login('S', 's@x.com');
      await page.waitForFunction(() => document.getElementById('student-panel-btn').style.display === '');
      L('aluna: item Aluno no menu (Aulas e Material ficam dentro)', true);
      L('aluna: sem menu professora', !(await ev(() => [...document.querySelectorAll('.teacher-only-nav')].some(e => e.style.display !== 'none'))));
      await ev(() => switchTab('my-class-logs'));
      await page.waitForSelector('.class-log-entry');
      const logs = await ev(() => [...document.querySelectorAll('.class-log-entry')].map(e => e.textContent.replace(/\s+/g, ' ').trim()));
      L('aluna: 2 aulas, mais recente primeiro', logs.length === 2 && logs[0].includes('Passé composé'), logs);
      L('aluna: data no fuso local (9, não 8)', /\b9\b/.test(logs[0]), logs[0]);
      L('aluna: campo vazio não aparece', !logs[1].includes(lang === 'fr' ? 'Lição' : 'Lição'), logs[1]);
      L('aluna: Presença colorida (verde = presente, vermelho = faltou)', await ev(() => { const p = [...document.querySelectorAll('.class-log-entry .att-pill')]; return p.length === 2 && p[0].dataset.color === 'green' && p[0].textContent.trim() === 'Presente' && p[1].dataset.color === 'red'; }));
      L('aluna: Competências como etiquetas', await ev(() => [...document.querySelectorAll('.class-log-entry')][0].querySelectorAll('.skill-chip').length === 2 && [...document.querySelectorAll('.class-log-entry')][0].textContent.includes(t('panel.classLog.skill.gramatica'))));
      L('aluna: aula da turma mostra o nome da turma', await ev(() => [...document.querySelectorAll('.class-log-entry')][1].querySelector('.class-log-classroom')?.textContent.includes('Dupla')));
      L('aluna: próximas aulas no topo, com dia e horário no fuso de quem vê', await ev(() => { const u = document.querySelector('.my-upcoming-list li'); return !!u && u.textContent.includes('Aula futura') && /\d{2}:\d{2}/.test(u.textContent); }));
      L('aluna: aula futura não entra no histórico', await ev(() => ![...document.querySelectorAll('.class-log-entry')].some(e => e.textContent.includes('Aula futura'))));
      L('aluna: link de agenda fechado até ela abrir', await ev(() => { const b = document.querySelector('#my-class-logs-content [data-calendar-feed]'); return !!b && !b.open && !(window.__rpcCalls || []).some(c => c[0] === 'my_calendar_feed_token'); }));
      await ev(() => { const b = document.querySelector('#my-class-logs-content [data-calendar-feed]'); b.open = true; });
      await page.waitForSelector('#my-class-logs-content [data-calendar-feed-url]');
      L('aluna: link de agenda no domínio agenda.profbrune.com.br com a senha', await ev(() => /^https:\/\/agenda\.profbrune\.com\.br\/a{16}$/.test(document.querySelector('[data-calendar-feed-url]').value)), await ev(() => document.querySelector('[data-calendar-feed-url]').value));
      L('aluna: botão do Google Agenda assina o link (webcal) em nova aba', await ev(() => { const a = document.querySelector('[data-calendar-feed-google]'); const u = new URL(a.href); return u.host === 'calendar.google.com' && decodeURIComponent(u.searchParams.get('cid')).startsWith('webcal://') && a.target === '_blank'; }));
      L('aluna: Apple/Outlook e Google assinam webcal://agenda.profbrune.com.br/<senha>', await ev(() => document.querySelector('[data-calendar-feed-webcal]').getAttribute('href') === 'webcal://agenda.profbrune.com.br/' + 'a'.repeat(16) && decodeURIComponent(new URL(document.querySelector('[data-calendar-feed-google]').href).searchParams.get('cid')) === 'webcal://agenda.profbrune.com.br/' + 'a'.repeat(16)));
      await ev(() => document.querySelector('[data-my-classlog-view="calendar"]').click());
      L('aluna: trocar Lista/Calendário não fecha o bloco da agenda', await ev(() => document.querySelector('#my-class-logs-content [data-calendar-feed]').open));
      await ev(() => document.querySelector('[data-my-classlog-view="list"]').click());
      await ev(() => document.querySelector('[data-calendar-feed-reset]').click());
      await page.waitForFunction(() => /agenda\.profbrune\.com\.br\/b{16}$/.test(document.querySelector('[data-calendar-feed-url]')?.value || ''));
      L('aluna: "Gerar outro link" (com confirmação) troca o token', await ev(() => (window.__rpcCalls || []).some(c => c[0] === 'my_calendar_feed_token' && c[1] && c[1].p_regenerate === true)));
      if (SHOTS) { await page.waitForTimeout(3500); await ev(() => { document.querySelector('#my-class-logs-content [data-calendar-feed]').scrollIntoView({ block: 'start' }); window.scrollBy(0, -110); }); }
      await shot('aluna-link-agenda');
      await ev(() => document.querySelector('[data-my-classlog-view="calendar"]').click());
      await page.waitForSelector('#my-class-logs-content .cal');
      L('aluna: calendário do mês com Hoje e setas', await ev(() => !!document.querySelector('#my-class-logs-content [data-cal-nav="0"]') && document.querySelectorAll('#my-class-logs-content .cal-wd').length === 7));
      await shot('aluna-calendario');
      await ev(() => document.querySelector('[data-my-classlog-view="list"]').click());
      L('aluna: cor do rótulo visível (borda com a cor)', await ev(() => getComputedStyle(document.querySelector('.class-log-entry .att-pill')).borderTopColor !== getComputedStyle(document.querySelectorAll('.class-log-entry .att-pill')[1]).borderTopColor));
      await shot('minhas-aulas');
      await ev(() => switchTab('support-materials'));
      await page.waitForFunction(() => document.getElementById('support-materials-content').textContent.includes('passé composé'));
      L('aluna: material aparece', true);
      // ---- convite pendente na Trilha ----
      await ev(() => switchTab('path'));
      await ev(() => refreshTeacherInviteBanner());
      await page.waitForSelector('#teacher-invite-banner .tinv-banner');
      L('aluna: faixa do convite na Trilha', await ev(() => document.querySelector('#view-path > #teacher-invite-banner').textContent.includes('Carla')));
      await page.click('[data-tinv-open]');
      await page.waitForSelector('#teacher-invite-modal .tinv-card');
      L('aluna: cartão com Aceitar e Recusar', await ev(() => [...document.querySelectorAll('#teacher-invite-modal [data-tinv-act]')].map(b => b.dataset.tinvAct).join() === 'accept,decline'));
      await shot('aluna-cartao-convite');
      await page.click('#teacher-invite-modal [data-tinv-act="accept"]');
      await page.waitForFunction(() => !document.getElementById('teacher-invite-modal'));
      L('aluna: aceitar chama a RPC', await ev(() => window.__answered && window.__answered.p_link_id === 77 && window.__answered.p_accept === true));
      await page.waitForFunction(() => document.getElementById('teacher-invite-banner').hidden);
      L('aluna: faixa some depois de responder', true);
      // ---- link guardado: logada ----
      await ev(() => { localStorage.setItem('pendingTeacherInvite', 'abc123def4'); teacherInvitesAfterLogin(); });
      await page.waitForSelector('#teacher-invite-modal .tinv-card');
      L('link: cartão com Agora não', await ev(() => !!document.querySelector('#teacher-invite-modal [data-tinv-act="later"]')));
      await page.click('#teacher-invite-modal [data-tinv-act="accept"]');
      await page.waitForFunction(() => !document.getElementById('teacher-invite-modal'));
      L('link: aceitar pelo código e esquecer o código', await ev(() => window.__acceptedCode === 'abc123def4' && !localStorage.getItem('pendingTeacherInvite')));
      // ---- link guardado: sem login ----
      await ev(async () => { CURRENT_USER = false; window.__gate = 0; goToNeutralGate = () => { window.__gate++; }; localStorage.setItem('pendingTeacherInvite', 'abc123def4'); window.__gateShown = await teacherInviteGateIfPending(); });
      L('sem login: cartão aparece', await ev(() => window.__gateShown === true && !!document.getElementById('teacher-invite-modal')));
      L('sem login: botão Entrar para aceitar', await ev(() => document.querySelector('#teacher-invite-modal [data-tinv-act="accept"]').textContent === t('tinvite.card.loginToAccept')));
      await shot('visitante-cartao-convite');
      await page.click('#teacher-invite-modal [data-tinv-act="accept"]');
      L('sem login: vai para o portão e guarda o código', await ev(() => window.__gate === 1 && localStorage.getItem('pendingTeacherInvite') === 'abc123def4'));
      await ev(() => { closeTeacherInviteCard(); localStorage.setItem('pendingTeacherInvite', 'xxxxxxxxxx'); });
      L('sem login: código inválido não mostra cartão', !(await ev(() => teacherInviteGateIfPending())) && await ev(() => !localStorage.getItem('pendingTeacherInvite')));

      // ---- professora (não admin) ----
      await login('P', 'p@x.com');
      L('professora: item Professora visível', await ev(() => [...document.querySelectorAll('.teacher-only-nav')].some(e => e.style.display !== 'none')));
      L('professora: item Admin escondido', await ev(() => [...document.querySelectorAll('.admin-only-nav')].every(e => e.style.display === 'none')));
      await ev(() => switchTab('teacher-panel'));
      await page.waitForTimeout(400);
      const tabs = await ev(() => [...document.querySelectorAll('#view-teacher-panel [data-teacher-section]')].map(b => b.textContent.trim()));
      L('professora: 5 abas, Alunos | Cartões | Mural | Aulas | Materiais (Aulas e Materiais saíram do Mural, 2026-11-10)', tabs.length === 5 && /Mural/.test(tabs[2]) && /Aulas|Classes|Lessons/.test(tabs[3]) && /Materiais|Materials/.test(tabs[4]), tabs);
      L('professora: Alunos abre (sem aviso de acesso negado)', !(await ev(() => document.getElementById('admin-students-content').textContent.includes(t('admin.common.adminOnly')))));
      L('professora: sem formulário de vincular (só a admin vincula)', await ev(() => !document.querySelector('#admin-assign-student-form')));
      // ---- convite: link ----
      await page.waitForSelector('#tinv-link-input');
      const dir = lang, code0 = lang === 'fr' ? 'abc123def4' : 'mmm111nnn2';
      L('convite: link do idioma atual', (await ev(() => document.getElementById('tinv-link-input').value)).endsWith(`/${dir}/?convite=${code0}`), await ev(() => document.getElementById('tinv-link-input').value));
      L('convite: Compartilhar abre a gaveta com o link no WhatsApp (2026-12-19, gaveta comum)', await ev(async (c) => { document.getElementById('tinv-share-btn').click(); for (let i = 0; i < 40 && !document.querySelector('dialog.cmp-gaveta[open]'); i++) await new Promise(r => setTimeout(r, 50)); const a = document.querySelector('dialog.cmp-gaveta [data-cmp="whats"]'); const h = a ? a.href : ''; const d = document.querySelector('dialog.cmp-gaveta'); if (d){ d.close(); d.remove(); } return h.startsWith('https://wa.me/?text=') && decodeURIComponent(h).includes(c); }, code0));
      await ev(() => document.querySelector(`[data-tinv-lang="${window.__appKey === 'frances' ? 'mandarim' : 'frances'}"]`).click());
      await page.waitForFunction((d) => document.getElementById('tinv-link-input')?.value.includes(d), lang === 'fr' ? '/zh/?convite=mmm111nnn2' : '/fr/?convite=abc123def4');
      L('convite: trocar idioma troca o link', true);
      await ev(() => document.querySelector(`[data-tinv-lang="${window.__appKey}"]`).click());
      await page.waitForFunction((c) => document.getElementById('tinv-link-input')?.value.includes(c), code0);
      await page.click('#tinv-reset-btn'); await page.locator('dialog.p-dialogo--alerta[open] .p-perigo').click();   // confirmação do painel
      await page.waitForFunction(() => document.getElementById('tinv-link-input')?.value.includes('zzz999yyy8'));
      L('convite: gerar outro link', true);
      // ---- convite: busca ----
      await page.fill('#tinv-search-input', 'ana');
      await page.waitForSelector('#tinv-search-list [data-tinv-opcao]');
      L('convite: busca não mostra a própria conta', await ev(() => ![...document.querySelectorAll('#tinv-search-list [data-opcao-usuario]')].some(e => e.textContent === '@carla.prof')));
      await page.keyboard.press('Enter');
      await page.waitForSelector('#tinv-send-btn');
      await page.click('#tinv-send-btn');
      await page.waitForFunction(() => document.getElementById('tinv-send-error')?.textContent.length > 0);
      L('convite: aluno com professora mostra o motivo', await ev(() => document.getElementById('tinv-send-error').textContent === t('tinvite.err.student_has_teacher')));
      await page.fill('#tinv-search-input', 'anabela');
      await page.waitForSelector('#tinv-search-list [data-tinv-opcao]');
      await page.keyboard.press('Enter');
      await page.waitForSelector('#tinv-send-btn');
      await page.click('#tinv-send-btn');
      await page.waitForSelector('.tinv-pending-row');
      L('convite: pendente aparece na lista', await ev(() => document.querySelector('.tinv-pending-row').textContent.includes('@anabela')));
      L('convite: rpc com o idioma escolhido', await ev(() => window.__rpcCalls.some(c => c[0] === 'teacher_invite_student' && c[1].p_student === 'S2' && c[1].p_lang === window.__appKey)));
      await shot('professora-convite');
      await page.click('[data-tinv-cancel]'); await page.locator('dialog.p-dialogo--alerta[open] .p-perigo').click();   // confirmação do painel
      await page.waitForFunction(() => !document.querySelector('.tinv-pending-row'));
      L('convite: cancelar tira da lista', await ev(() => window.__DB.teacher_students.some(r => r.student_id === 'S2' && r.status === 'removed')));
      // ---- Aulas (094): Presença, Competências, turma, rótulos ----
      await ev(() => { window.__DB.teacher_students.push({ id: 950, teacher_id: 'P', student_id: 'S', language_app_key: window.__appKey, status: 'active', created_at: '2026-10-01' });
        window.__DB.teacher_class_logs = [
          { id: 9001, teacher_id: 'P', student_id: 'S', classroom_id: null, language_app_key: window.__appKey, class_date: '2026-09-25', topic: null, homework: null, notes: '[Notion] Conversa sobre eleições e voltar com o ex\n[Notion] Para a próxima aula: ler o texto que ela esqueceu', attendance_label_id: 61, skills: [] },
          { id: 9002, teacher_id: 'P', student_id: 'S', classroom_id: null, language_app_key: window.__appKey, class_date: '2026-09-26', topic: null, homework: null, notes: '[Notion] fofoca', attendance_label_id: 61, skills: [] }]; });
      await ev(() => switchTeacherPanelSection('classlogs'));
      await page.waitForSelector('#admin-create-class-log-form [data-class-log-extras="new"]');
      // 2026-11-10: o bloco antigo "Revisar do Notion" (importação única de 15/10) saiu; o Conectar Notion faz esse trabalho.
      await ev(() => document.querySelector('[data-classlog-view="check"]').click());
      L('Revisar do Notion antigo não aparece mais (nem com aula marcada [Notion])', await ev(() => !document.getElementById('admin-notion-review') && !document.querySelector('[data-notion-review]') && !!document.querySelector('#admin-classlogs-check #admin-notion-box')));
      await ev(() => document.querySelector('[data-classlog-view="register"]').click());
      await ev(() => { window.__DB.teacher_class_logs = []; });
      L('aulas: Presença com Sem registro, Presente e Faltou', await ev(() => [...document.querySelectorAll('[data-class-log-extras="new"] .att-choice')].map(l => l.textContent.trim()).join('|') === `${t('panel.classLog.attendanceNone')}|Presente|Faltou`));
      L('aulas: 7 Competências', await ev(() => document.querySelectorAll('[data-class-log-extras="new"] input[data-skill]').length === 7));
      L('aulas: turma aparece para escolher', await ev(() => !!document.querySelector('[data-classlog-classroom-checkbox][value="501"]')));
      // "Para quem" virou menu suspenso (2026-11-29): fechado mostra o convite; aberto, a lista com busca.
      L('Para quem: menu fechado com o convite para escolher', await ev(() => { const m = document.querySelector('[data-classlog-who-menu]'); return !!m && !m.open && document.querySelector('[data-classlog-who-trigger]').textContent === t('panel.classLog.whoPlaceholder'); }));
      await ev(() => { document.querySelector('[data-classlog-who]').open = true; document.querySelector('[data-classlog-who-menu]').open = true; }); await page.waitForTimeout(600);
      await page.check('[data-classlog-student-checkbox][value="S"]');
      L('Para quem: o botão do menu mostra o nome escolhido na hora', await ev(() => /Sofia|S/.test(document.querySelector('[data-classlog-who-trigger]').textContent) && document.querySelector('[data-classlog-who-trigger]').textContent !== t('panel.classLog.whoPlaceholder')));
      await page.click('[data-classlog-who-done]'); await page.waitForTimeout(600);
      L('Para quem: Pronto fecha o menu e devolve o foco', await ev(() => !document.querySelector('[data-classlog-who-menu]').open && document.activeElement === document.querySelector('[data-classlog-who-menu] > summary')));
      await page.check('[data-class-log-extras="new"] input[name="new-att"][value="61"]');
      await page.check('[data-class-log-extras="new"] input[data-skill][value="gramatica"]');
      await page.check('[data-class-log-extras="new"] input[data-skill][value="escuta"]');
      await page.fill('#admin-class-log-topic', 'Subjonctif');
      await shot('aulas-form');
      await page.click('#admin-create-class-log-btn');
      await page.waitForFunction(() => (window.__DB.teacher_class_logs || []).length === 1);
      L('aulas: grava Presença e Competências na aula do aluno', await ev(() => { const r = window.__DB.teacher_class_logs[0]; return r.student_id === 'S' && r.classroom_id === null && r.attendance_label_id === 61 && r.skills.join() === 'gramatica,escuta'; }), await ev(() => window.__DB.teacher_class_logs[0]));
      await page.waitForSelector('#admin-classlogs-list-box .att-pill');
      L('aulas: lista mostra a Presença colorida', await ev(() => document.querySelector('#admin-classlogs-list-box .att-pill').dataset.color === 'green'));
      // Proposta 3 (2026-11-10): Alunos + Turmas viraram "Para quem"; com alguém escolhido, a caixa volta fechada e mostra o nome.
      L('Para quem: depois de registrar fica fechado, numa linha, com o nome escolhido', await ev(() => { const d = document.querySelector('[data-classlog-who]'); return !!d && !d.open && /Sofia|S/.test(document.getElementById('admin-classlog-who-names').textContent) && !!d.querySelector('[data-classlog-classroom-checkbox]'); }), await ev(() => document.getElementById('admin-classlog-who-names').textContent));
      L('Nova aula: Tópico e Dever de casa lado a lado; Observações e Notas em Mais campos (fechado)', await ev(() => { const c = document.querySelector('#admin-create-class-log-form .aulas-colunas'); const m = document.querySelector('#admin-create-class-log-form details.aulas-mais'); return !!c && !!c.querySelector('#admin-class-log-topic') && !!c.querySelector('#admin-class-log-homework') && !!m && !m.open && !!m.querySelector('#admin-class-log-observations') && !!m.querySelector('#admin-class-log-notes'); }));
      await ev(() => { document.querySelector('[data-classlog-who]').open = true; document.querySelector('[data-classlog-who-menu]').open = true; }); await page.waitForTimeout(600);
      // só Presença (Faltou), para a turma
      await page.uncheck('[data-classlog-student-checkbox][value="S"]');
      await page.check('[data-classlog-classroom-checkbox][value="501"]');
      await ev(() => { document.querySelector('[data-classlog-who-menu]').open = false; });
      await page.check('[data-class-log-extras="new"] input[name="new-att"][value="62"]');
      await page.click('#admin-create-class-log-btn');
      await page.waitForFunction(() => window.__DB.teacher_class_logs.length === 2);
      L('aulas: aula de turma é 1 linha sem aluno e com a turma', await ev(() => { const r = window.__DB.teacher_class_logs[1]; return r.student_id === null && r.classroom_id === 501 && r.attendance_label_id === 62; }), await ev(() => window.__DB.teacher_class_logs[1]));
      await page.waitForSelector('#admin-classlogs-list-box .class-log-classroom');
      L('aulas: lista da turma mostra o nome da turma', await ev(() => document.querySelector('#admin-classlogs-list-box .class-log-classroom').textContent.includes('Dupla')));
      // Aba Aulas do painel (2026-11-10): abre com as aulas de todos, sem marcar ninguém no formulário (antes era o "Todos" do Mural > Aulas e materiais).
      await ev(() => switchTeacherPanelSection('classlogs'));
      await page.waitForFunction(() => document.querySelectorAll('#admin-classlogs-list-box [data-edit-class-log]').length === 2);
      L('aulas: a aba Aulas lista as aulas do aluno e da turma juntas', true);
      // 187: o lápis troca de quem é a aula, com confirmação antes.
      {
        const id = await ev(() => String(window.__DB.teacher_class_logs[0].id));
        await ev((i) => document.querySelector(`#admin-classlogs-list-box [data-edit-class-log="${i}"]`).click(), id);
        const f = `[data-edit-class-log-form="${id}"]`;
        await page.waitForSelector(f);
        L('lápis (187): "De quem é a aula" vem com o aluno de hoje marcado e as turmas na lista', await ev((q) => { const s = document.querySelector(q + ' [data-class-log-target]'); return s.value.startsWith('student|S|') && [...s.options].some(o => o.value.startsWith('classroom|501|')); }, f), await ev((q) => document.querySelector(q + ' [data-class-log-target]').value, f));
        const troca = () => ev((q) => { const s = document.querySelector(q + ' [data-class-log-target]'); s.value = [...s.options].find(o => o.value.startsWith('classroom|501|')).value; s.dispatchEvent(new Event('change', { bubbles: true })); document.querySelector(q).requestSubmit(); }, f);
        if (SHOTS) { await ev((q) => document.querySelector(q).scrollIntoView({ block: 'start' }), f); await ev(() => { window.scrollBy(0, -140); document.querySelectorAll('#toast-layer > *').forEach(x => x.remove()); }); await shot('lapis-de-quem'); }
        await troca();
        await page.waitForSelector('dialog.p-dialogo--alerta[open]');
        L('lápis (187): pergunta antes, dizendo de quem sai e para quem vai', await ev(() => { const d = document.querySelector('dialog.p-dialogo--alerta[open]').textContent; return d.includes('Ana Souza') && d.includes('Dupla') && !window.__setTarget; }));
        if (SHOTS) await shot('lapis-confirma');
        await ev(() => document.querySelector('dialog.p-dialogo--alerta[open] footer button:first-child').click());
        await page.waitForTimeout(80);
        L('lápis (187): Cancelar não muda nada', await ev(() => !window.__setTarget));
        await ev((i) => { const o = window.updateClassLog; window.updateClassLog = (a, c) => { window.__salvo = c.topic; window.updateClassLog = o; return o(a, Object.assign({}, c, { topic: window.__antes })); };
          window.__antes = document.getElementById('edit-class-log-topic-' + i).value; document.getElementById('edit-class-log-topic-' + i).value = 'Salvo antes de juntar'; }, id);
        await troca();
        await page.waitForSelector('dialog.p-dialogo--alerta[open]');
        await ev(() => document.querySelector('dialog.p-dialogo--alerta[open] footer button:last-child').click());
        await page.waitForFunction(() => !!window.__setTarget);
        L('lápis (187): confirmar manda a aula, a turma e o idioma', await ev((i) => { const a = window.__setTarget; return String(a.p_log) === i && a.p_classroom === 501 && a.p_student === null && !!a.p_lang; }, id));
        await page.waitForFunction((q) => !document.querySelector(q), f);
        L('lápis (189): junta com a aula do mesmo dia só depois de salvar o formulário, e avisa', await ev((i) => String(window.__juntar.args.p_log) === i && window.__juntar.salvou && /viraram uma só/.test(document.body.textContent), id));
      }
      L('painel: abas Alunos, Cartões, Mural, Aulas e Materiais; Aulas ativa', await ev(() => [...document.querySelectorAll('[data-teacher-section]')].map(b => b.dataset.teacherSection).join() === 'students,flashcards,mural,classlogs,materials' && document.querySelector('[data-teacher-section="classlogs"]').classList.contains('is-active') && document.getElementById('admin-mural-shell').style.display === 'none' && document.getElementById('admin-materials-content').style.display === 'none'));
      await ev(() => { document.querySelector('[data-classlog-who]').open = true; document.querySelector('[data-classlog-who-menu]').open = true; }); await page.waitForTimeout(600);
      await page.check('[data-classlog-classroom-checkbox][value="501"]');
      await ev(() => { document.querySelector('[data-classlog-who-menu]').open = false; });
      L('aulas: em Todos, marcar a turma no formulário não esconde as outras aulas', await ev(() => document.querySelectorAll('#admin-classlogs-list-box [data-edit-class-log]').length === 2));
      if (SHOTS && width === 1200) await page.screenshot({ path: `${SHOTS}/${lang}-${theme}-${width}-aba-registrar-inteira.png`, fullPage: true });
      if (SHOTS) await page.addStyleTag({ content: '#toast-layer, .topbar{ visibility:hidden !important; }' });
      if (SHOTS) await page.locator('#admin-classlogs-register').screenshot({ path: `${SHOTS}/${lang}-${theme}-${width}-aulas-caixas.png` });
      L('aulas: Para quem, Nova aula e Aulas registradas em caixas do painel', await ev(() => document.getElementById('admin-classlogs-register').classList.contains('painel')
        && document.querySelectorAll('#admin-classlogs-register > details.aulas-box').length === 3 && /\(2\)/.test(document.querySelector('[data-classlog-count]').textContent)));
      // rótulos no estilo do Notion: criar digitando, ⋯ para cor/nome/arquivar, sem perder o que já foi digitado
      await page.fill('#admin-class-log-topic', 'Texto que não pode sumir');
      await page.fill('[data-att-new="new"]', 'Remarcada');
      await page.press('[data-att-new="new"]', 'Enter');
      await page.waitForFunction(() => [...document.querySelectorAll('[data-att-choices="new"] .att-choice')].some(l => l.textContent.includes('Remarcada')));
      L('rótulos: digitar + Enter cria e já seleciona', await ev(() => { const l = window.__DB.class_attendance_labels.find(x => x.name === 'Remarcada'); return !!l && l.teacher_id === 'P' && document.querySelector(`[data-att-choices="new"] input[value="${l.id}"]`).checked; }));
      L('rótulos: Enter no campo não registra aula', await ev(() => window.__DB.teacher_class_logs.length === 2));
      L('rótulos: o que já estava digitado continua lá', await ev(() => document.getElementById('admin-class-log-topic').value === 'Texto que não pode sumir'));
      L('rótulos: sem seção separada de rótulos', await ev(() => !document.getElementById('admin-att-labels')));
      const remId = await ev(() => window.__DB.class_attendance_labels.find(x => x.name === 'Remarcada').id);
      await page.click(`[data-att-choices="new"] [data-att-more="${remId}"]`);
      await page.waitForSelector('[data-att-menu="new"] .att-menu-box');
      L('rótulos: ⋯ abre nome + 9 cores (como no Notion)', await ev(() => document.querySelectorAll('[data-att-menu="new"] [data-att-color]').length === 9));
      await page.click('[data-att-menu="new"] [data-att-color="pink"]');
      await page.waitForFunction((id) => window.__DB.class_attendance_labels.find(x => x.id === id).color === 'pink', remId);
      L('rótulos: cor nova na hora no seletor', await ev((id) => document.querySelector(`[data-att-choices="new"] input[value="${id}"]`).closest('.att-choice').dataset.color === 'pink', remId));
      await shot('aulas-rotulos');
      await page.fill('[data-att-menu="new"] [data-att-rename]', 'Remarcada pela aluna');
      await page.click('[data-att-menu="new"] [data-att-close]');
      await page.waitForFunction((id) => window.__DB.class_attendance_labels.find(x => x.id === id).name === 'Remarcada pela aluna', remId);
      L('rótulos: renomear e Pronto fecha o menu', await ev(() => document.querySelector('[data-att-menu="new"]').hidden && [...document.querySelectorAll('[data-att-choices="new"] .att-choice')].some(l => l.textContent.includes('Remarcada pela aluna'))));
      L('rótulos: escolha continua marcada depois de editar', await ev((id) => document.querySelector(`[data-att-choices="new"] input[value="${id}"]`).checked, remId));
      await page.click(`[data-att-choices="new"] [data-att-more="${remId}"]`);
      await page.click('[data-att-menu="new"] [data-att-archive]');
      await page.waitForFunction((id) => window.__DB.class_attendance_labels.find(x => x.id === id).archived === true, remId);
      await page.waitForFunction(() => ![...document.querySelectorAll('[data-att-choices="new"] .att-choice')].some(l => l.textContent.includes('Remarcada')));
      L('rótulos: arquivar tira da lista de opções', true);
      L('rótulos: o texto digitado sobreviveu a tudo', await ev(() => document.getElementById('admin-class-log-topic').value === 'Texto que não pode sumir'));
      // 101: horário, repetir toda semana e calendário
      await page.fill('#admin-class-log-topic', '');
      await ev(() => { document.querySelector('[data-classlog-who]').open = true; document.querySelector('[data-classlog-who-menu]').open = true; }); await page.waitForTimeout(600);
      await page.check('[data-classlog-student-checkbox][value="S"]');
      await page.uncheck('[data-classlog-classroom-checkbox][value="501"]');
      await ev(() => { document.querySelector('[data-classlog-who-menu]').open = false; });
      const startDay = await ev(() => { const d = new Date(); d.setDate(d.getDate() + 2); return classLogLocalYMD(d); });
      const untilDay = await ev(() => { const d = new Date(); d.setDate(d.getDate() + 16); return classLogLocalYMD(d); });
      await page.fill('#admin-class-log-date', startDay);
      L('agenda: horário já vem com 7h (padrão da autora)', await ev(() => document.getElementById('admin-class-log-time').value === '07:00'));
      L('agenda: só o horário padrão não registra aula passada vazia, mas agenda hoje', await ev(() => cleanClassLogPayload({ classDate: '2020-01-01', startTime: '07:00', durationMinutes: 60 }).empty === true && cleanClassLogPayload({ classDate: todayStr(), startTime: '07:00', durationMinutes: 60 }).empty === false));
      await page.fill('#admin-class-log-time', '19:30');
      L('agenda: duração é um seletor de 30 min a 5h, começando em 1h', await ev(() => { const d = document.getElementById('admin-class-log-duration'); const o = [...d.options]; return d.tagName === 'SELECT' && d.value === '60' && o.length === 10 && o[0].text === '30 min' && o[1].text === '1h' && o[2].text === '1h30' && o[9].text === '5h'; }));
      await page.selectOption('#admin-class-log-duration', '90');
      L('agenda: duração fora da lista (aula antiga de 45 min) continua como opção ao editar', await ev(() => { const h = classLogDurationOptionsHTML(45); return /value="45" selected>45 min</.test(h) && (h.match(/<option/g) || []).length === 11; }));
      await page.check('#admin-class-log-repeat');
      L('agenda: "Até" aparece ao marcar repetir', await ev(() => !document.getElementById('admin-class-log-repeat-box').hidden));
      await page.fill('#admin-class-log-repeat-until', untilDay);
      const before = await ev(() => window.__DB.teacher_class_logs.length);
      await page.click('#admin-create-class-log-btn');
      await page.waitForFunction((n) => window.__DB.teacher_class_logs.length === n + 3, before);
      L('agenda: repetir toda semana cria 1 aula por semana (3) com horário, duração e fuso', await ev((n) => { const r = window.__DB.teacher_class_logs.slice(n); return r.length === 3 && r.every(x => x.start_time === '19:30' && x.duration_minutes === 90 && !!x.time_zone && x.student_id === 'S') && new Set(r.map(x => x.class_date)).size === 3; }, before), await ev((n) => window.__DB.teacher_class_logs.slice(n).map(x => [x.class_date, x.start_time, x.duration_minutes, x.time_zone]), before));
      L('agenda: aula futura só com data e horário é aceita (sem tópico)', true);
      await ev(() => document.querySelector('[data-classlog-view="calendar"]').click());
      await page.waitForSelector('#admin-classlogs-calendar .cal');
      L('calendário: Registrar some e o mês aparece', await ev(() => document.getElementById('admin-classlogs-register').hidden && !document.getElementById('admin-classlogs-calendar-wrap').hidden));
      L('calendário: link de agenda da professora acima do mês', await ev(() => !!document.querySelector('#admin-classlogs-calendar-wrap > .painel > [data-calendar-feed]')));
      await ev(() => { document.querySelector('#admin-classlogs-calendar-wrap [data-calendar-feed]').open = true; });
      await page.waitForSelector('#admin-classlogs-calendar-wrap [data-calendar-feed-url]');
      L('calendário: professora recebe o link dela', await ev(() => /^https:\/\/agenda\.profbrune\.com\.br\/[ab]{16}$/.test(document.querySelector('#admin-classlogs-calendar-wrap [data-calendar-feed-url]').value)));
      await ev(() => document.querySelector('[data-classlog-view="check"]').click());   // Google Agenda fica em Para conferir
      L('abas internas de Aulas: Aulas, Calendário e Para conferir', await ev(() => [...document.querySelectorAll('[data-classlog-view]')].map(b => b.dataset.classlogView).join() === 'register,calendar,check' && !document.getElementById('admin-classlogs-check').hidden && document.getElementById('admin-classlogs-calendar-wrap').hidden && !!document.querySelector('#admin-classlogs-check #admin-gcal-box') && !!document.querySelector('#admin-classlogs-check #admin-notion-box')));
      if (SHOTS){
        await page.waitForTimeout(1500);
        await ev(() => { document.querySelector('.class-log-views').scrollIntoView({ block: 'start' }); window.scrollBy(0, -230); });
        await shot('aba-para-conferir');
        await ev(() => switchTeacherPanelSection('materials'));
        await page.waitForTimeout(1200);
        await ev(() => { window.scrollTo(0, 0); });
        await shot('aba-materiais');
        await ev(() => switchTeacherPanelSection('classlogs'));
        await page.waitForSelector('[data-classlog-view="register"]');
        await ev(() => document.querySelector('[data-classlog-view="register"]').click());
        await page.waitForTimeout(800);
        await shot('aba-aulas');
        await ev(() => document.querySelector('[data-classlog-view="check"]').click());
      }
      L('abas: cabem na tela sem rolagem para o lado', await ev(() => { const r = document.querySelector('#admin-classlogs-content .class-log-views').getBoundingClientRect(); return r.right <= window.innerWidth + 1 && document.documentElement.scrollWidth <= window.innerWidth + 1; }), await ev(() => [document.querySelector('#admin-classlogs-content .class-log-views').getBoundingClientRect().right, window.innerWidth, document.documentElement.scrollWidth]));
      L('Materiais: aba própria do painel, sem as Aulas e sem o Mural', await ev(async () => { switchTeacherPanelSection('materials'); const a = document.getElementById('admin-materials-content').style.display === '' && document.getElementById('admin-classlogs-content').style.display === 'none' && document.getElementById('admin-mural-shell').style.display === 'none';
        switchTeacherPanelSection('classlogs'); return a; }));
      await page.waitForSelector('[data-classlog-view="check"]');
      await ev(() => document.querySelector('[data-classlog-view="check"]').click());
      await page.waitForSelector('#admin-gcal-box .gcal-review-item');
      L('google: bloco diz que é sincronização em um sentido', await ev(() => /Google Agenda → site/.test(document.querySelector('#admin-gcal-box .gcal-oneway').textContent)));
      L('google: aberto sozinho porque há evento para revisar, com contador', await ev(() => document.getElementById('admin-gcal-box').open && document.querySelector('#admin-gcal-box [data-gcal-badge]').dataset.n === '12' && document.querySelector('#admin-gcal-box [data-gcal-badge]').textContent === '12 para revisar'));
      L('google (119): 10 por vez, com "mostrar mais" e as abas Para revisar e Pulados', await ev(() => document.querySelectorAll('#admin-gcal-box .gcal-review-item').length === 10 && !!document.querySelector('#admin-gcal-box [data-gcal-more]') && document.querySelector('[data-gcal-tab="open"]').classList.contains('is-active') && /1/.test(document.querySelector('[data-gcal-tab="skipped"]').textContent)));
      L('google (119): mais recente primeiro', await ev(() => document.querySelector('#admin-gcal-box .gcal-review-item').dataset.gcalEvent === '77'));
      L('google: conectada mostra "Conectar de novo" (sem precisar desconectar)', await ev(() => { const b = document.querySelector('#admin-gcal-box .gcal-actions [data-gcal-connect]'); return !!b && b.textContent.trim() === t('panel.gcal.reconnect'); }));
      L('google: duas agendas com o modo de cada uma', await ev(() => [...document.querySelectorAll('#admin-gcal-box [data-gcal-mode]')].map(x => x.value).join(',') === 'matched,all'));
      L('google: alunos sem conta listados', await ev(() => document.querySelector('#admin-gcal-box .gcal-waiting').textContent.includes('Olivia')));
      if (SHOTS) await page.locator('#admin-gcal-box .gcal-review-item').first().screenshot({ path: `${SHOTS}/${lang}-${theme}-${width}-gcal-item.png` });
      await ev(() => { const sel = document.querySelector('#admin-gcal-box [data-gcal-target]'); sel.value = [...sel.options].find(o => o.value.startsWith('student|')).value; });
      if (SHOTS) { await page.waitForTimeout(3500); await ev(() => { document.getElementById('admin-gcal-box').scrollIntoView({ block: 'start' }); window.scrollBy(0, -110); }); }
      await shot('aulas-google-agenda');
      await ev(() => { document.querySelector('#admin-gcal-box .gcal-review-item').scrollIntoView({ block: 'center' }); window.__gcalY = window.scrollY; });
      await ev(() => document.querySelector('#admin-gcal-box [data-gcal-do="assign"]').click());
      await page.waitForFunction(() => !!window.__gcalResolved);
      await page.waitForTimeout(600);
      L('google: salvar não desloca a tela (decisão da autora, 2026-10-23)', await ev(() => window.__gcalY > 0 && Math.abs(window.scrollY - window.__gcalY) <= 2), await ev(() => [window.__gcalY, window.scrollY]));
      L('google: o evento resolvido sai da caixa', await ev(() => !document.querySelector('#admin-gcal-box [data-gcal-event="77"]')));
      L('google: resolver manda aluno, idioma e "lembrar"', await ev(() => { const a = window.__gcalResolved; return a.p_event_id === 77 && a.p_action === 'student' && a.p_target === 'S' && !!a.p_language && a.p_remember === true; }), await ev(() => window.__gcalResolved));
      L('google: aula vinda do Google trava horário e duração, com aviso', await ev(() => { const h = classLogWhenFieldsHTML('t1', 'd1', { google_event_ref: 5, start_time: '10:00:00', duration_minutes: 60 }); return (h.match(/ disabled/g) || []).length === 2 && h.includes(t('panel.gcal.timeFromGoogle')); }));
      await ev(() => document.querySelector('#admin-gcal-box [data-gcal-more]').click());
      L('google (119): mostrar mais traz o resto', await ev(() => document.querySelectorAll('#admin-gcal-box .gcal-review-item').length === 11 && !document.querySelector('#admin-gcal-box [data-gcal-more]')));
      L('google (P-123): evento de agenda que saiu da lista mostra o aviso; os outros, o nome da agenda', await ev(() => { const gone = document.querySelector('#admin-gcal-box [data-gcal-event="11"] .gcal-cal-gone'); const ok = document.querySelector('#admin-gcal-box [data-gcal-event="10"]'); return !!gone && /agenda que saiu da lista|calendar no longer/.test(gone.textContent) && !!ok && !ok.querySelector('.gcal-cal-gone') && /Trabalho/.test(ok.textContent); }));
      await ev(() => { const sel = document.querySelector('#admin-gcal-box [data-gcal-sort]'); sel.value = 'oldest'; sel.dispatchEvent(new Event('change', { bubbles: true })); });
      L('google (119): mais antigos primeiro', await ev(() => document.querySelector('#admin-gcal-box .gcal-review-item').dataset.gcalEvent === '1'));
      // 133 (2026-11-10): ex-alunos (só para o histórico) também no Google Agenda.
      L('google (133): grupo Ex-alunos no seletor, com a ex-aluna e o aviso', await ev(() => { const g = [...document.querySelectorAll('#admin-gcal-box [data-gcal-target] optgroup')].find(o => o.label === t('panel.notion.formerGroup')); return !!g && [...g.querySelectorAll('option')].some(o => o.value.startsWith('former|EX1|') && o.text.includes('Carmen da Silva')) && !!document.querySelector('#admin-gcal-box .gcal-former-hint'); }));
      await ev(() => { const li = document.querySelector('#admin-gcal-box .gcal-review-item'); const sel = li.querySelector('[data-gcal-target]'); sel.value = [...sel.options].find(o => o.value.startsWith('former|')).value; window.__gcalResolved = null; li.querySelector('[data-gcal-do="assign"]').click(); });
      await page.waitForFunction(() => !!window.__gcalResolved);
      L('google (133): ligar a ex-aluna manda a ação former com o idioma', await ev(() => window.__gcalResolved.p_action === 'former' && window.__gcalResolved.p_target === 'EX1' && !!window.__gcalResolved.p_language), await ev(() => window.__gcalResolved));
      L('google (119): botões Não é aula, Fora do site e Pular por agora', await ev(() => { const li = document.querySelector('#admin-gcal-box .gcal-review-item'); return !!li.querySelector('[data-gcal-do="ignore"]') && !!li.querySelector('[data-gcal-do="outside"]') && !!li.querySelector('[data-gcal-do="skip"]'); }));
      await ev(() => document.querySelector('[data-gcal-tab="skipped"]').click());
      L('google (119): aba Pulados mostra o pulado com "Voltar para a lista"', await ev(() => { const it = document.querySelectorAll('#admin-gcal-box .gcal-review-item'); return it.length === 1 && it[0].dataset.gcalEvent === '90' && !!it[0].querySelector('[data-gcal-do="unskip"]'); }));
      await ev(() => document.querySelector('[data-gcal-tab="outside"]').click());
      L('google (120): aba Fora do site agrupa a pessoa (2 eventos) com "Trazer de volta"', await ev(() => { const it = document.querySelectorAll('#admin-gcal-box .gcal-review-item'); return it.length === 1 && /2/.test(it[0].textContent) && !!it[0].querySelector('[data-gcal-do="restore"]') && /\(1\)/.test(document.querySelector('[data-gcal-tab="outside"]').textContent); }));
      await ev(() => { delete window.__gcalResolved; document.querySelector('#admin-gcal-box [data-gcal-do="restore"]').click(); });
      await page.waitForFunction(() => !!window.__gcalResolved);
      L('google (120): trazer de volta manda p_action restore', await ev(() => window.__gcalResolved.p_action === 'restore'));
      // 182: evento cancelado no Google ganha "Apagar a aula"; com algo registrado, pergunta antes.
      L('google (182): cancelado mostra Manter, Soltar e Apagar a aula', await ev(() => { const h = gcalReviewItemHTML({ id: 501, title: 'Rachel', start_at: '2026-11-20T21:00:00Z', time_zone: 'America/Sao_Paulo', match_state: 'cancelled', attendees: [] });
        return h.includes('data-gcal-do="keep"') && h.includes('data-gcal-do="unlink"') && h.includes('data-gcal-do="delete-lesson"'); }));
      const delOk = await ev(async () => {
        const calls = []; const rpc0 = supabaseClient.rpc.bind(supabaseClient);
        supabaseClient.rpc = async (n, a) => { if (n === 'google_calendar_delete_lesson'){ calls.push(a.p_confirm); return { data: a.p_confirm ? { ok: true, deleted: true } : { needs_confirm: true }, error: null }; } return rpc0(n, a); };
        const pc = PainelUI.confirmar; PainelUI.confirmar = async () => true;
        await gcalDeleteLesson(501, null);
        PainelUI.confirmar = pc; supabaseClient.rpc = rpc0;
        return calls.join(',');
      });
      L('google (182): pede confirmação e só então apaga (p_confirm false, depois true)', delOk === 'false,true', delOk);
      // 184 (P-161, P-162): evento ainda ativo em outra agenda = aviso e nada apagado; comentários no Mural entram na pergunta.
      const del184 = await ev(async () => {
        const rpc0 = supabaseClient.rpc.bind(supabaseClient), st0 = window.showToast, toasts = [], perguntas = [], calls = [];
        window.showToast = (m) => toasts.push(m);
        const pc = PainelUI.confirmar; PainelUI.confirmar = async (o) => { perguntas.push(o.descricao); return false; };
        supabaseClient.rpc = async (n, a) => { if (n === 'google_calendar_delete_lesson'){ calls.push(a.p_event_id + ':' + a.p_confirm);
          return { data: a.p_event_id === 601 ? { error: 'other_copy_active' } : a.p_event_id === 603 ? { needs_confirm: true, comments: 1, has_content: false }
            : { needs_confirm: true, comments: 2, has_content: true }, error: null }; } return rpc0(n, a); };
        await gcalDeleteLesson(601, null);
        await gcalDeleteLesson(602, null);
        await gcalDeleteLesson(603, null);
        PainelUI.confirmar = pc; supabaseClient.rpc = rpc0; window.showToast = st0;
        return { toasts, perguntas, calls };
      });
      L('google (184/P-161): outra cópia ativa: avisa e não pergunta nem apaga', del184.toasts[0] === await ev(() => t('panel.gcal.otherCopyActive')) && del184.calls.join() === '601:false,602:false,603:false', del184);
      L('google (188/P-184): só comentário no Mural: a pergunta não fala em "coisas registradas"',
        del184.perguntas[1] === await ev(() => t('panel.gcal.deleteLessonOnlyCommentsOne'))
        && !del184.perguntas[1].includes(await ev(() => t('panel.gcal.deleteLessonText'))), del184);
      L('google (184/P-162): a pergunta diz quantos comentários do Mural somem; cancelar não apaga',
        (del184.perguntas[0] || '').includes(await ev(() => t('panel.gcal.deleteLessonComments', { n: 2 }))) && !del184.calls.some(c => c.endsWith(':true')), del184);
      await ev(() => document.querySelector('[data-gcal-tab="open"]').click());
      await ev(() => { delete window.__gcalResolved; document.querySelector('#admin-gcal-box .gcal-review-item [data-gcal-do="skip"]').click(); });
      await page.waitForFunction(() => !!window.__gcalResolved);
      L('google (119): pular manda p_action skip', await ev(() => window.__gcalResolved.p_action === 'skip' && window.__gcalResolved.p_event_id === 1));
      await ev(() => { delete window.__gcalResolved; document.querySelector('#admin-gcal-box .gcal-review-item [data-gcal-do="outside"]').click(); });
      await page.waitForFunction(() => !!window.__gcalResolved);
      L('google (119): fora do site manda p_action outside com lembrar', await ev(() => window.__gcalResolved.p_action === 'outside' && window.__gcalResolved.p_remember === true));
      L('google: aula comum continua editável', await ev(() => !/ disabled/.test(classLogWhenFieldsHTML('t2', 'd2', { start_time: '10:00:00' }))));
      // 2026-11-09: a lista "Aulas registradas" mostra até hoje; as próximas (criadas pela agenda) ficam atrás de um botão
      L('aulas registradas: futuras escondidas com botão, e aparecem ao clicar', await ev(async () => {
        const orig = window.fetchClassLogs, origShow = ADMIN_CLASS_LOGS_STATE.showFuture;
        const d = (n) => new Date(Date.now() + n * 864e5 - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
        window.fetchClassLogs = async () => [{ id: 9001, class_date: d(30), created_at: new Date().toISOString() }, { id: 9002, class_date: d(60), created_at: new Date().toISOString() },
          { id: 9003, class_date: d(0), created_at: new Date().toISOString() }, { id: 9004, class_date: d(-7), created_at: new Date().toISOString() }];
        try {
          const box = document.createElement('div'); document.body.appendChild(box);
          ADMIN_CLASS_LOGS_STATE.showFuture = false;
          box.innerHTML = await buildClassLogsListBoxHTML([{ student_id: 's', language_app_key: 'frances', username: 'ana' }], []); wireClassLogsListBox(box);
          const hidden = box.querySelectorAll('[data-delete-class-log]').length === 2 && box.querySelector('[data-classlog-n]').dataset.classlogN === '2'
            && /2 próximas/.test(box.querySelector('.class-log-future-bar').textContent) && !box.querySelector('[data-delete-class-log="9001"]');
          ADMIN_CLASS_LOGS_STATE.showFuture = true;
          box.innerHTML = await buildClassLogsListBoxHTML([{ student_id: 's', language_app_key: 'frances', username: 'ana' }], []);
          const shown = box.querySelectorAll('[data-delete-class-log]').length === 4 && /Esconder/.test(box.querySelector('[data-class-log-future]').textContent);
          box.remove();
          return hidden && shown;
        } finally { window.fetchClassLogs = orig; ADMIN_CLASS_LOGS_STATE.showFuture = origShow; }
      }));
      if (SHOTS){
        await ev(() => { const d = (n) => new Date(Date.now() - n * 864e5 - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
          window.__savedList = ADMIN_CLASS_LOGS_STATE._list;
          ADMIN_CLASS_LOGS_STATE._list = { logs: Array.from({ length: 26 }, (_, i) => ({ id: 8100 + i, class_date: d(i * 2 + 1), created_at: new Date().toISOString(), topic: ['Passé composé', 'Imparfait', 'Subjonctif', 'Conversa livre'][i % 4], homework: i % 3 ? null : 'Exercícios 3 e 4', __studentUsername: ['ana', 'bia'][i % 2], attendance_label_id: 61 })), showUsername: true, people: 2 };
          ADMIN_CLASS_LOGS_STATE.listShown = 20; document.querySelector('[data-classlog-view="register"]').click(); repaintClassLogsList();
          document.querySelector('[data-class-log-search]').closest('details').scrollIntoView({ block: 'start' }); window.scrollBy(0, -80); });
        await page.waitForTimeout(600);
        await shot('aulas-registradas-meses');
        await ev(() => { document.querySelector('[data-classlog-view="calendar"]').click(); const f = document.querySelector('#admin-classlogs-calendar-wrap [data-calendar-feed]'); f.open = true; f.scrollIntoView({ block: 'start' }); window.scrollBy(0, -80); });
        await page.waitForTimeout(1200);
        await shot('link-agenda-painel');
        await ev(() => { ADMIN_CLASS_LOGS_STATE._list = window.__savedList; repaintClassLogsList(); document.querySelector('[data-classlog-view="check"]').click(); });
      }
      // Proposta 4 (2026-11-10): busca, um bloco por mês e "mostrar mais" de 20 em 20 (testa direto na lista da aba, com 45 aulas)
      L('aulas registradas: 20 por vez, agrupadas por mês, busca e mostrar mais', await ev(async () => {
        const origList = ADMIN_CLASS_LOGS_STATE._list, origShow = ADMIN_CLASS_LOGS_STATE.showFuture;
        const d = (n) => new Date(Date.now() - n * 864e5 - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
        const logs = Array.from({ length: 45 }, (_, i) => ({ id: 8000 + i, class_date: d(i * 2 + 1), created_at: new Date().toISOString(), topic: i === 7 ? 'Subjonctif présent' : 'Revisão ' + i, __studentUsername: 'ana' }));
        try {
          ADMIN_CLASS_LOGS_STATE._list = { logs, showUsername: true, people: 1 }; ADMIN_CLASS_LOGS_STATE.showFuture = false; ADMIN_CLASS_LOGS_STATE.listQuery = ''; ADMIN_CLASS_LOGS_STATE.listShown = 20;
          repaintClassLogsList();
          const box = document.getElementById('admin-classlogs-list-box');
          const first = box.querySelectorAll('[data-edit-class-log]').length === 20 && box.querySelectorAll('.aulas-mes').length >= 1 && /faltam 25/.test(box.querySelector('[data-class-log-more]').textContent)
            && /\(45\)/.test(document.querySelector('[data-classlog-count]').textContent);
          box.querySelector('[data-class-log-more]').click();
          const more = box.querySelectorAll('[data-edit-class-log]').length === 40;
          const input = document.querySelector('[data-class-log-search]');
          input.value = 'subjonctif'; input.dispatchEvent(new Event('input', { bubbles: true }));
          await new Promise(r => setTimeout(r, 350));
          const found = box.querySelectorAll('[data-edit-class-log]').length === 1 && box.querySelector('[data-edit-class-log="8007"]') && !box.querySelector('[data-class-log-more]');
          input.value = 'nada assim'; input.dispatchEvent(new Event('input', { bubbles: true }));
          await new Promise(r => setTimeout(r, 350));
          const none = !box.querySelector('[data-edit-class-log]') && box.textContent.includes(t('admin.classLogs.searchEmpty'));
          input.value = ''; input.dispatchEvent(new Event('input', { bubbles: true }));
          await new Promise(r => setTimeout(r, 350));
          return first && more && !!found && none;
        } finally { ADMIN_CLASS_LOGS_STATE._list = origList; ADMIN_CLASS_LOGS_STATE.showFuture = origShow; ADMIN_CLASS_LOGS_STATE.listQuery = ''; ADMIN_CLASS_LOGS_STATE.listShown = 20; repaintClassLogsList(); }
      }));
      // Proposta 6: link de agenda da professora no Design System; apagar aula usa a janela do painel
      L('calendário: link de agenda da professora numa caixa do painel', await ev(() => !!document.querySelector('#admin-classlogs-calendar-wrap .painel [data-calendar-feed][data-calendar-feed-painel] .aulas-titulo')));
      await ev(() => { window.__DB.teacher_class_logs.push({ id: 9901, teacher_id: 'P', student_id: 'S', classroom_id: null, language_app_key: window.__appKey, class_date: '2026-10-01', topic: 'Para apagar', created_at: new Date().toISOString() }); return refreshClassLogsListBox(document.getElementById('admin-classlogs-list-box')); });
      await ev(() => document.querySelector('[data-classlog-view="register"]').click());
      await page.waitForSelector('[data-delete-class-log="9901"]');
      await ev(() => document.querySelector('[data-delete-class-log="9901"]').click());
      await page.waitForSelector('dialog.p-dialogo--alerta[open]');
      L('apagar aula: confirmação na janela do painel', await ev(() => document.querySelector('dialog.p-dialogo--alerta[open]').textContent.includes(t('admin.classLogs.deleteTitle'))));
      await page.locator('dialog.p-dialogo--alerta[open] .p-perigo').click();
      await page.waitForFunction(() => !window.__DB.teacher_class_logs.some(l => l.id === 9901));
      L('apagar aula: confirmar apaga', true);
      // 138 (2026-11-16): aulas de ex-alunos na lista (com conta: nome da lista de ex-alunos; sem conta: aluno do Banco).
      await ev(() => { window.__DB.review_bank_students = (window.__DB.review_bank_students || []).concat([{ id: 'BJ', teacher_id: 'P', name: 'Jakob', language_app_key: window.__appKey, status: 'arquivado', linked_student_id: null, classroom_id: null }]);
        window.__DB.teacher_class_logs.push({ id: 9911, teacher_id: 'P', student_id: null, classroom_id: null, bank_student_id: 'BJ', language_app_key: window.__appKey, class_date: '2026-09-15', topic: 'Pretérito do Jakob', created_at: new Date().toISOString() },
          { id: 9912, teacher_id: 'P', student_id: 'EX1', classroom_id: null, language_app_key: window.__appKey, class_date: '2026-09-16', topic: 'Aula da Carmen', created_at: new Date().toISOString() });
        ADMIN_CLASS_LOGS_STATE.listShown = 200; return refreshClassLogsListBox(document.getElementById('admin-classlogs-list-box')); });
      L('aulas (138): ex-aluno sem conta e ex-aluna com conta aparecem com o nome e "(ex-aluno)"', await ev(() => { const box = document.getElementById('admin-classlogs-list-box'); const li = (id) => box.querySelector(`[data-edit-class-log="${id}"]`)?.closest('.aulas-item'); return !!li(9911) && li(9911).textContent.includes('Jakob') && li(9911).textContent.includes(t('panel.classLog.formerTag')) && !!li(9912) && li(9912).textContent.includes('Carmen da Silva'); }));
      L('google (138): grupo Ex-alunos sem conta com o aluno do Banco arquivado', await ev(async () => { GCAL_STATE.formerBank = null; await gcalLoad(); const h = gcalTargetOptionsHTML(); return h.includes(`value="former_bank|BJ|`) && h.includes(t('panel.gcal.formerBankGroup')); }));
      await ev(() => { window.__DB.teacher_class_logs = window.__DB.teacher_class_logs.filter(l => l.id !== 9911 && l.id !== 9912); });
      await ev(() => document.querySelector('[data-classlog-view="check"]').click());
      // 128: caixa do Notion acima de Registrar | Calendário
      await ev(() => { window.notionCall = async (action, extra) => { (window.__notionCalls = window.__notionCalls || []).push([action, extra]);
        if (action === 'databases') return { ok: true, databases: [{ id: '1ed6b6a3e89f80b5a448000bc2dc1582', title: 'Calendário de Aulas' }] };
        if (action === 'columns') return { ok: true, title: 'Calendário de Aulas', properties: [{ id: 'Dt', name: 'Data', type: 'date' }, { id: 'Al', name: 'Aluno/a', type: 'select' }, { id: 'title', name: 'Tópico', type: 'title' }, { id: 'Px', name: 'Para a próxima aula', type: 'rich_text' }],
          suggested: { date: 'Dt', student: 'Al', topic: 'title', homework: 'Px' }, field_types: { date: ['date'], student: ['select', 'title'], topic: ['title', 'rich_text'], homework: ['rich_text', 'title'], attendance: ['select'], skills: ['multi_select'], language: ['select'] } };
        return { ok: true, results: [] }; }; });
      await page.waitForSelector('#admin-notion-box [data-notion-item]');
      L('notion: caixa em Para conferir, aberta porque há o que conferir, com "4 para conferir" e o selo Conectado', await ev(() => { const b = document.getElementById('admin-notion-box'); return b.open && b.querySelector('[data-notion-badge]').textContent === '4 para conferir' && !b.querySelector('[data-notion-on]').hidden && b.parentElement.classList.contains('painel') && !b.classList.contains('painel') && !!b.closest('#admin-classlogs-check'); }));
      L('Para conferir: contador da aba soma Notion (4) e Google', await ev(() => { const c = document.querySelector('[data-classlog-check-count]'); return !c.hidden && Number(c.textContent) === 4 + GCAL_STATE.review.filter(e => e.match_state !== 'ignored' && !e.skipped_at).length; }), await ev(() => document.querySelector('[data-classlog-check-count]').textContent));
      if (SHOTS) { await ev(() => { document.getElementById('admin-notion-box').scrollIntoView({ block: 'start' }); window.scrollBy(0, -110); }); await shot('notion-aprovar'); }
      L('notion: diz que é só leitura e mostra o banco lido', await ev(() => /Só leitura/.test(document.querySelector('#admin-notion-box .notion-fonte').textContent) && document.querySelector('#admin-notion-box .notion-fonte').textContent.includes('Calendário de Aulas')));
      L('notion: resumo com atualizadas em 7 dias, ligadas, para aprovar e para revisar', await ev(() => [...document.querySelectorAll('#admin-notion-box .notion-resumo .p-indicador-valor')].map(x => x.textContent).join() === '3,9,2,1'));
      L('notion: abre em Para aprovar com as 2 aulas e o botão Aprovar todas', await ev(() => document.querySelector('[data-notion-tab="approval"]').getAttribute('aria-pressed') === 'true' && document.querySelectorAll('#admin-notion-box [data-notion-item]').length === 2 && /2/.test(document.querySelector('[data-notion-approve-all]').textContent)));
      L('notion: item mostra o aluno do site, o nome no Notion, o tópico e a tarefa', await ev(() => { const it = document.querySelector('[data-notion-item="501"]').textContent; return it.includes('Ana Souza') && it.includes('Ana 🇧🇷') && it.includes('Passé composé') && it.includes('Exercícios'); }));
      await ev(() => document.querySelector('[data-notion-tab="review"]').click());
      await page.waitForSelector('[data-notion-item="503"] [data-notion-target]');
      await ev(() => { const sel = document.querySelector('[data-notion-item="503"] [data-notion-target]'); sel.value = [...sel.options].find(o => o.value.startsWith('student|')).value; });
      await ev(() => document.querySelector('[data-notion-item="503"] [data-notion-do="link"]').click());
      await page.waitForSelector('dialog.p-dialogo--alerta[open]');
      L('notion (187): ligar pergunta antes, com o nome, a pessoa e o aviso de nomes diferentes', await ev(() => { const d = document.querySelector('dialog.p-dialogo--alerta[open]').textContent; return !window.__ligar && d.includes('Fred') && /nomes são diferentes/.test(d); }));
      L('notion (189): a pergunta diz quantas aulas já gravadas mudam', await ev(() => /3 aulas já gravadas mudam junto/.test(document.querySelector('dialog.p-dialogo--alerta[open]').textContent)));
      if (SHOTS) await shot('notion-ligar-confirma');
      await ev(() => document.querySelector('dialog.p-dialogo--alerta[open] footer button:last-child').click());
      await page.waitForFunction(() => /1 comentário/.test((document.querySelector('dialog.p-dialogo--alerta[open]') || {}).textContent || ''));
      L('notion (189): com comentário no Mural, pergunta antes e nada foi confirmado', await ev(() => window.__ligar.length === 1 && !window.__ligar[0].p_confirm));
      await ev(() => document.querySelector('dialog.p-dialogo--alerta[open] footer button:last-child').click());
      await page.waitForFunction(() => (window.__ligar || []).length === 2);
      L('notion: ligar o nome manda o nome do Notion, o aluno e o idioma', await ev(() => { const a = window.__ligar[1]; return a.p_name === 'Fred 🇧🇷' && a.p_confirm === true && !!a.p_student && a.p_classroom === null && !!a.p_lang && !window.__notionLink; }));
      // 132: linha sem nome tem "Ligar esta aula" e "Descartar"; ex-aluna aparece no grupo "só para o histórico"
      await page.waitForSelector('[data-notion-item="504"] [data-notion-do="assign"]');
      L('notion (132): linha sem nome com Ligar esta aula e Descartar', await ev(() => { const li = document.querySelector('[data-notion-item="504"]'); return !!li.querySelector('[data-notion-do="assign"]') && !!li.querySelector('[data-notion-do="discard"]') && !li.querySelector('[data-notion-do="link"]'); }));
      L('notion (132): ex-alunos no seletor, só para o histórico', await ev(() => { const g = [...document.querySelectorAll('[data-notion-item="504"] [data-notion-target] optgroup')].map(x => x.label); return g.includes('Ex-alunos (só para o histórico)') && !!document.querySelector('[data-notion-item="504"] option[value^="former|EX1|"]'); }));
      if (SHOTS) await page.locator('[data-notion-item="504"]').screenshot({ path: `${SHOTS}/${lang}-${theme}-${width}-notion-sem-nome.png` });
      await ev(() => { const sel = document.querySelector('[data-notion-item="504"] [data-notion-target]'); sel.value = [...sel.options].find(o => o.value.startsWith('former|')).value; document.querySelector('[data-notion-item="504"] [data-notion-do="assign"]').click(); });
      await page.waitForFunction(() => !!window.__notionAssign);
      L('notion (132): ligar esta aula a uma ex-aluna manda a linha, a aluna e "só histórico"', await ev(() => { const a = window.__notionAssign; return a.p_id === 504 && a.p_action === 'student' && a.p_student === 'EX1' && a.p_history === true; }), await ev(() => window.__notionAssign));
      await ev(() => { window.__notionItems = [{ id: 505, state: 'review', reason: 'nome não reconhecido', name: 'Carmen da Silva M de Castro', class_date: '2026-10-13', topic: 'Les pancartes' }, { id: 506, state: 'review', reason: 'sem aluno', name: null, class_date: '2026-10-16', topic: 'Pitch' }]; return renderNotionBox({ quiet: true }); });
      await ev(() => document.querySelector('[data-notion-tab="review"]').click());
      await page.waitForSelector('[data-notion-item="505"] [data-notion-target]');
      await ev(() => { const sel = document.querySelector('[data-notion-item="505"] [data-notion-target]'); sel.value = [...sel.options].find(o => o.value.startsWith('former|')).value; document.querySelector('[data-notion-item="505"] [data-notion-do="link"]').click(); });
      await page.waitForSelector('dialog.p-dialogo--alerta[open]');
      L('notion (187): nome parecido ("Carmen da Silva M de Castro" e "Carmen da Silva") não recebe o aviso de diferentes', await ev(() => !/nomes são diferentes/.test(document.querySelector('dialog.p-dialogo--alerta[open]').textContent)));
      await ev(() => document.querySelector('dialog.p-dialogo--alerta[open] footer button:last-child').click());
      await page.waitForFunction(() => !!window.__notionFormer);
      L('notion (132): ligar o nome a uma ex-aluna usa notion_link_former', await ev(() => window.__notionFormer.p_name === 'Carmen da Silva M de Castro' && window.__notionFormer.p_student === 'EX1' && !!window.__notionFormer.p_lang));
      await ev(() => document.querySelector('[data-notion-item="506"] [data-notion-do="discard"]').click());
      await page.waitForFunction(() => !!window.__notionDiscard);
      L('notion (132): descartar linha para revisar usa notion_discard', await ev(() => JSON.stringify(window.__notionDiscard.p_ids) === '[506]'));
      await ev(() => { window.__notionItems = null; return renderNotionBox({ quiet: true }); });
      // 187: lista "Nomes ligados"
      const okDlg = async () => { await page.waitForSelector('dialog.p-dialogo--alerta[open]'); const tx = await page.textContent('dialog.p-dialogo--alerta[open]'); await ev(() => document.querySelector('dialog.p-dialogo--alerta[open] footer button:last-child').click()); await page.waitForTimeout(60); return tx; };
      await ev(() => document.querySelector('.notion-nomes > summary').click());
      L('nomes ligados: 2 linhas, e só o nome que não se parece tem a etiqueta', await ev(() => document.querySelectorAll('[data-notion-name-id]').length === 2 && !!document.querySelector('[data-notion-name-id="71"] .p-selo') && !document.querySelector('[data-notion-name-id="72"] .p-selo')));
      if (SHOTS) await page.locator('.notion-nomes').screenshot({ path: `${SHOTS}/${lang}-${theme}-${width}-nomes-ligados.png` });
      await ev(() => document.querySelector('[data-notion-name-id="71"] [data-notion-name-do="edit"]').click());
      L('nomes ligados: Trocar abre o menu na própria linha, com a lista ainda aberta e a pessoa de hoje marcada', await ev(() => document.querySelector('.notion-nomes').open && document.querySelector('[data-notion-name-id="71"] [data-notion-name-target]').value.startsWith('student|S|')));
      if (SHOTS) await page.locator('.notion-nomes').screenshot({ path: `${SHOTS}/${lang}-${theme}-${width}-nomes-trocar.png` });
      await ev(() => { const s = document.querySelector('[data-notion-name-id="71"] [data-notion-name-target]'); s.value = [...s.options].find(o => o.value.startsWith('classroom|')).value; document.querySelector('[data-notion-name-id="71"] [data-notion-name-do="save"]').click(); });
      if (SHOTS) { await page.waitForSelector('dialog.p-dialogo--alerta[open]'); await shot('nomes-confirma'); }
      const q1 = await okDlg(), q2 = await okDlg();
      L('nomes ligados: Trocar diz quantas aulas mudam e pergunta de novo se há comentários no Mural', /4 aulas já gravadas/.test(q1) && !/nomes são diferentes/.test(q1) && /2 comentários/.test(q2), [q1, q2]);
      L('nomes ligados: só o 2º pedido vai confirmado, com a turma', await ev(() => window.__relink.length === 2 && !window.__relink[0].p_confirm && window.__relink[1].p_confirm === true && window.__relink[1].p_id === 71 && window.__relink[1].p_classroom > 0 && window.__relink[1].p_student === null));
      await page.waitForSelector('[data-notion-name-id="71"] [data-notion-name-do="undo"]');
      await ev(() => document.querySelector('[data-notion-name-id="71"] [data-notion-name-do="undo"]').click());
      L('nomes ligados: Desfazer explica que as aulas ficam', /ficam onde estão/.test(await okDlg()) && await ev(() => window.__unlink && window.__unlink.p_id === 71));
      await page.waitForFunction(() => !NOTION_STATE.busy);
      await ev(() => document.querySelector('[data-notion-tab="approval"]').click());
      await ev(() => document.querySelector('[data-notion-approve-all]').click());
      await page.waitForFunction(() => !!window.__notionApprove);
      L('notion: Aprovar todas aprova sem lista (todas)', await ev(() => window.__notionApprove.p_ids === null && window.__notionApprove.p_approve === true));
      await page.waitForFunction(() => !document.querySelector('#admin-notion-box [data-notion-item]'));
      L('notion: caixa some quando não há mais nada para conferir', true);
      // trocar de banco: lista de bancos, colunas sugeridas e salvar
      await ev(() => { document.querySelector('#admin-notion-box .p-menu').open = true; document.querySelector('#admin-notion-box [data-notion-pick]').click(); });
      await page.waitForSelector('#admin-notion-box [data-notion-db]');
      await ev(() => document.querySelector('#admin-notion-box [data-notion-db]').click());
      await page.waitForSelector('#admin-notion-box [data-notion-col="date"]');
      if (SHOTS) await shot('notion-colunas');
      L('notion: mesmo banco abre com as colunas já salvas (o que ela deixou sem ler continua sem ler) e só com os tipos que servem', await ev(() => document.querySelector('[data-notion-col="date"]').value === 'Dt' && document.querySelector('[data-notion-col="student"]').value === 'Al'
        && document.querySelector('[data-notion-col="homework"]').value === '' && document.querySelectorAll('[data-notion-col="date"] option').length === 2));
      await ev(() => { document.querySelector('[data-notion-col="student"]').value = ''; document.querySelector('[data-notion-save-source]').click(); });
      L('notion: sem a coluna Aluno não salva e avisa', await ev(() => !window.__notionSave && !document.querySelector('[data-notion-setup-error]').hidden));
      await ev(() => { document.querySelector('[data-notion-col="student"]').value = 'Al'; document.querySelector('[data-notion-col="homework"]').value = 'Px'; document.querySelector('[data-notion-from]').value = '2026-10-16'; document.querySelector('[data-notion-save-source]').click(); });
      await page.waitForFunction(() => !!window.__notionSave);
      L('notion: salvar manda o banco, o mapa de colunas e a data, e já lê', await ev(() => window.__notionSave.p_database_id === '1ed6b6a3e89f80b5a448000bc2dc1582' && window.__notionSave.p_import_from === '2026-10-16'
        && JSON.stringify(window.__notionSave.p_column_map) === JSON.stringify({ date: 'Dt', student: 'Al', homework: 'Px' })));
      await page.waitForFunction(() => (window.__notionCalls || []).some(c => c[0] === 'sync'));
      L('notion: depois de salvar pede a leitura', true);
      // sem conexão: só o botão Conectar
      await ev(() => { window.__notionStatus = { connected: false }; return renderNotionBox(); });
      L('notion: sem conexão mostra Conectar Notion', await ev(() => !!document.querySelector('#admin-notion-box [data-notion-connect]') && !document.querySelector('#admin-notion-box [data-notion-sync]')));
      await ev(() => { window.__notionStatus = null; });
      await ev(() => { delete window.__gcalResolved; });
      await ev(() => document.querySelector('[data-classlog-view="calendar"]').click());
      await page.waitForSelector('#admin-classlogs-calendar .cal');
      if (SHOTS) { await page.waitForTimeout(3500); await ev(() => { document.querySelector('#admin-classlogs-calendar-wrap [data-calendar-feed]').scrollIntoView({ block: 'start' }); window.scrollBy(0, -110); }); }
      await shot('aulas-link-agenda');
      // a aula agendada pode cair no mês seguinte: avança até achar
      for (let i = 0; i < 2 && !(await ev((d) => !!document.querySelector(`[data-cal-day="${d}"] .cal-chip`), startDay)); i++){ await ev(() => document.querySelector('#admin-classlogs-calendar [data-cal-nav="1"]').click()); await page.waitForTimeout(300); }
      L('calendário: aula agendada no dia certo, com horário e nome', await ev((d) => { const c = document.querySelector(`[data-cal-day="${d}"] .cal-chip`); return !!c && c.textContent.includes('19:30') && c.textContent.includes('Ana'); }, startDay));
      await ev((d) => document.querySelector(`[data-cal-day="${d}"]`).click(), startDay);
      await page.waitForSelector('[data-cal-day-panel]');
      L('calendário: clicar no dia mostra as aulas do dia e "Agendar aula neste dia"', await ev(() => document.querySelectorAll('[data-cal-day-panel] [data-cal-log]').length >= 1 && !!document.querySelector('[data-cal-schedule]')));
      await shot('aulas-calendario');
      L('calendário: Alunos, Turmas, Nova aula e Aulas registradas ficam escondidos na visão Calendário', await ev(() => { const r = document.getElementById('admin-classlogs-register'); return r.hidden && getComputedStyle(r).display === 'none'; }));
      if (SHOTS && width === 1200) await page.screenshot({ path: `${SHOTS}/${lang}-${theme}-${width}-aba-calendario-inteira.png`, fullPage: true });
      await ev(() => document.querySelector('[data-cal-schedule]').click());
      L('calendário: "Agendar neste dia" volta ao Registrar com a data preenchida', await ev((d) => !document.getElementById('admin-classlogs-register').hidden && document.getElementById('admin-class-log-date').value === d, startDay));
      L('aulas: sem rolagem horizontal', await ev(() => document.documentElement.scrollWidth <= window.innerWidth + 1), await ev(() => [document.documentElement.scrollWidth, window.innerWidth]));
      await ev(() => switchTab('admin-badges'));
      L('professora: link antigo do Admin cai no painel da professora', await ev(() => document.getElementById('view-teacher-panel').classList.contains('active')));
      await shot('professora-alunos');

      // ---- admin ----
      await login('A', 'brunemed1310@gmail.com');
      L('admin: Professora e Admin no menu', await ev(() => [...document.querySelectorAll('.teacher-only-nav')].some(e => e.style.display !== 'none') && [...document.querySelectorAll('.admin-only-nav')].some(e => e.style.display !== 'none')));
      await ev(() => { switchTab('admin-badges'); switchAdminPanelSection('premium'); });
      await page.waitForSelector('#plans-search-input');
      const adminTabs = await ev(() => [...document.querySelectorAll('#view-admin-badges [data-admin-section]')].map(b => b.dataset.adminSection));
      // TEMPORÁRIO: "privacy" é a aba provisória de Privacidade (shared/privacy-draft.js, só admin). Quando ela sair do Painel de Admin
      // (menu Mais > Ajuda), tirar "privacy" daqui e voltar o texto para "5 abas".
      L('admin: 6 abas (Visão Geral no lugar de Badges desde 2026-11-24, + a temporária Privacidade), sem as da professora e sem Tags', JSON.stringify(adminTabs) === '["overview","analytics","notifications","reports","premium","privacy"]', adminTabs);
      await page.waitForSelector('[data-plano-matriz] tbody tr');
      L('matriz: 12 permissões x 5 tipos', await ev(() => document.querySelectorAll('[data-plano-matriz] tbody tr').length === 12 && document.querySelectorAll('[data-plano-matriz] thead th').length === 6));
      await page.fill('#plans-search-input', 'a');
      await page.waitForTimeout(350);
      L('busca: 1 letra pede mais', (await ev(() => document.getElementById('plans-search-status').textContent)).length > 0);
      await page.fill('#plans-search-input', '@ana');
      await page.waitForSelector('[data-plano-opcao]');
      const opts = await ev(() => [...document.querySelectorAll('[data-plano-opcao] [data-opcao-usuario]')].map(e => e.textContent));
      L('busca: começa-com vem primeiro', opts[0] === '@ana' || opts[0] === '@anabela', opts);
      await page.keyboard.press('ArrowDown');
      L('busca: seta move a seleção', await ev(() => document.querySelector('.p-ativo[data-plano-opcao]')?.dataset.i === '1'));
      await page.keyboard.press('ArrowUp');
      await page.keyboard.press('Enter');
      await page.waitForSelector('[data-plan-role="teacher"]');
      L('conta: 3 interruptores', await ev(() => document.querySelectorAll('[data-plan-role]').length === 3));
      await page.click('[data-plan-role="teacher"]');
      await page.waitForFunction(() => document.querySelector('[data-plan-role="teacher"]').getAttribute('aria-checked') === 'true');
      L('conta: Professora concedida pela RPC', await ev(() => window.__grants.some(g => g[1] === 'teacher')));
      await shot('planos');
      await page.click('[data-plan-role="teacher"]');
      await page.click('dialog.p-dialogo--alerta[open] .p-perigo');
      await page.waitForFunction(() => document.querySelector('[data-plan-role="teacher"]').getAttribute('aria-checked') === 'false');
      L('conta: Professora revogada', await ev(() => !window.__grants.some(g => g[1] === 'teacher')));
      // matriz: liga Formatos ricos para Grátis
      await ev(() => { const c = document.querySelector('[data-plano-celula][data-role="user"][data-key="rich_card_formats"] input[type=checkbox]'); c.click(); });
      await page.waitForFunction(() => document.querySelector('[data-plano-celula][data-role="user"][data-key="rich_card_formats"]').classList.contains('is-saved'));
      L('matriz: célula gravada', await ev(() => window.__DB.role_permissions.find(r => r.role === 'user' && r.permission_key === 'rich_card_formats').enabled === true));
      await ev(() => { const n = document.querySelector('[data-plano-celula][data-role="premium_pro"][data-key="tts_monthly_quota"] [data-plano-limite]'); n.value = '600'; n.dispatchEvent(new Event('change')); });
      await page.waitForFunction(() => window.__DB.role_permissions.find(r => r.role === 'premium_pro' && r.permission_key === 'tts_monthly_quota').limit_value === 600);
      L('matriz: limite numérico gravado', true);
      L('sem rolagem horizontal na página', await ev(() => document.documentElement.scrollWidth <= window.innerWidth + 1), await ev(() => [document.documentElement.scrollWidth, window.innerWidth]));
      await ev(() => switchTab('teacher-panel'));
      await page.waitForTimeout(300);
      await shot('admin-professora');
      L('sem erros de página', errors.length === 0, errors);
      await ctx.close();
    }
  }
  await browser.close(); server.close();
  console.log(`${passed}/${passed + failed} ok`);
  process.exit(failed ? 1 : 0);
})();
