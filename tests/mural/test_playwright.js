// Mural da professora (087): Painel da professora > Mural (Turmas | Alunos, criar turma, alunos, link, escrever
// com anexo e "Para", editar, apagar), lado do aluno (menu Mural com +N, Perfil, turmas, comentar, postar), link da
// turma (?turma=) com e sem login e o aviso do sino que abre o Mural da professora.
// Banco simulado em memória (as regras de verdade estão em tests/mural/test_087.sql).
// Rodar: node tests/mural/test_playwright.js  (SHOTS=dir para salvar prints)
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
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

// Banco do mural em memória (window.__M sobrevive à troca de conta na mesma página).
const MURAL_FAKE = (who) => {
  const M = window.__M || (window.__M = {
    classrooms: [], members: [], posts: [], comments: [], seen: {}, seq: 100, uploads: [], removed: [], tick: 1,
    people: { P: { id: 'P', name: 'Carla Prof', username: 'carla.prof', avatar: null }, S: { id: 'S', name: 'Ana Souza', username: 'ana', avatar: null },
              S2: { id: 'S2', name: 'Anabela', username: 'anabela', avatar: null }, X: { id: 'X', name: 'Xavier', username: 'xavier', avatar: null } },
    linked: ['S', 'S2'],
  });
  const now = () => M.tick++;
  const lang = window.__appKey;
  const isMember = (cid, u) => M.members.some(m => m.c === cid && m.s === u);
  const visible = (p, u) => u === 'P' || (M.linked.includes(u) && (p.student ? p.student === u : isMember(p.classroom, u)));
  const inMural = (p, cid, sid) => cid ? p.classroom === cid : (!p.classroom && p.student === sid);
  const key = (cid, sid) => cid ? `c:${cid}` : `i:${sid}`;
  const unread = (u, cid, sid) => {
    const t0 = M.seen[`${u}|${key(cid, sid)}`] || 0;
    const ps = M.posts.filter(p => inMural(p, cid, sid) && visible(p, u));
    return ps.filter(p => p.author !== u && p.t > t0).length
      + M.comments.filter(c => ps.some(p => p.id === c.post) && c.author !== u && c.t > t0).length;
  };
  const prev = supabaseClient.rpc.bind(supabaseClient);
  supabaseClient.rpc = async (name, a) => {
    (window.__rpcCalls = window.__rpcCalls || []).push([name, a]);
    const ok = (data) => ({ data, error: null });
    if (name === 'my_permissions') return ok({ roles: who === 'P' ? ['user', 'teacher'] : ['user', 'student'], admin: false, permissions: {} });
    if (name === 'get_my_class_logs' || name === 'my_teacher_invites') return ok([]);
    if (name === 'mural_list'){
      const asTeacher = who === 'P' ? {
        classrooms: M.classrooms.map(c => ({ id: c.id, name: c.name, members: M.members.filter(m => m.c === c.id).map(m => m.s), unread: unread('P', c.id) })),
        roster: M.linked.map(s => ({ ...M.people[s], in_classroom: M.members.some(m => m.s === s), unread: unread('P', null, s) })),
      } : null;
      const asStudent = M.linked.includes(who) ? {
        teacher: M.people.P, individual_unread: unread(who, null, who), individual_posts: M.posts.filter(p => !p.classroom && p.student === who).length,
        classrooms: M.classrooms.filter(c => isMember(c.id, who)).map(c => ({ id: c.id, name: c.name, unread: unread(who, c.id) })),
      } : null;
      return ok({ as_teacher: asTeacher, as_student: asStudent });
    }
    if (name === 'mural_feed'){
      const cid = a.p_classroom_id, sid = cid ? null : (who === 'P' ? a.p_student_id : who);
      if (cid && !(who === 'P' || isMember(cid, who))) return ok({ error: 'not_authorized' });
      M.seen[`${who}|${key(cid, sid)}`] = now();
      const person = (u) => M.people[u];
      const posts = M.posts.filter(p => inMural(p, cid, sid) && visible(p, who)).sort((x, y) => y.t - x.t).map(p => ({
        id: p.id, kind: p.kind || 'post', ref: p.ref || null, author: person(p.author), by_teacher: p.author === 'P', body: p.body, attachments: p.attachments, created_at: new Date().toISOString(),
        edited_at: p.edited || null, target: p.classroom && p.student ? person(p.student) : null,
        can_edit: p.author === who && who === 'P', can_delete: p.author === who || who === 'P',
        comments: M.comments.filter(c => c.post === p.id).map(c => ({ id: c.id, author: person(c.author), by_teacher: c.author === 'P', body: c.body, created_at: new Date().toISOString(), can_delete: c.author === who || who === 'P' })),
      }));
      const room = cid ? M.classrooms.find(c => c.id === cid) : null;
      return ok({ posts, teacher: person('P'), is_teacher: who === 'P',
        classroom: room ? { id: room.id, name: room.name, cover_color: room.cover_color || null, cover_path: room.cover_path || null } : null,
        student: sid ? person(sid) : null });
    }
    if (name === 'mural_create_post'){
      if (!a.p_body && !(a.p_attachments || []).length) return ok({ error: 'empty' });
      const p = { id: ++M.seq, classroom: a.p_classroom_id, student: a.p_classroom_id ? (who === 'P' ? a.p_student_id : null) : (who === 'P' ? a.p_student_id : who),
        author: who, body: a.p_body, attachments: a.p_attachments || [], t: now() };
      M.posts.push(p); return ok({ ok: true, id: p.id });
    }
    if (name === 'mural_update_post'){
      const p = M.posts.find(x => x.id === a.p_post_id);
      const removed = p.attachments.map(x => x.path).filter(x => !a.p_attachments.some(y => y.path === x));
      Object.assign(p, { body: a.p_body.trim(), attachments: a.p_attachments, edited: new Date().toISOString() });
      return ok({ ok: true, removed_paths: removed });
    }
    if (name === 'mural_delete_post'){
      const p = M.posts.find(x => x.id === a.p_post_id);
      M.posts = M.posts.filter(x => x !== p); return ok({ ok: true, removed_paths: p.attachments.map(x => x.path) });
    }
    if (name === 'mural_add_comment'){ M.comments.push({ id: ++M.seq, post: a.p_post_id, author: who, body: a.p_body, t: now() }); return ok({ ok: true }); }
    if (name === 'mural_delete_comment'){ M.comments = M.comments.filter(c => c.id !== a.p_comment_id); return ok({ ok: true }); }
    if (name === 'mural_save_classroom'){
      if (!String(a.p_name || '').trim()) return ok({ error: 'invalid_name' });
      if (a.p_id){ M.classrooms.find(c => c.id === a.p_id).name = a.p_name.trim(); return ok({ ok: true, id: a.p_id }); }
      const c = { id: ++M.seq, name: a.p_name.trim() }; M.classrooms.push(c); return ok({ ok: true, id: c.id });
    }
    if (name === 'mural_set_classroom_members'){ M.members = M.members.filter(m => m.c !== a.p_id).concat(a.p_student_ids.map(s => ({ c: a.p_id, s }))); return ok({ ok: true }); }
    if (name === 'mural_set_cover'){ const c = M.classrooms.find(x => x.id === a.p_id); const old = c.cover_path || null; Object.assign(c, { cover_color: a.p_color, cover_path: a.p_path }); return ok({ ok: true, old_path: old }); }
    // Links da aula (166/167): Meet da turma e do aluno, caderno do Banco (só S tem caderno)
    if (name === 'teacher_class_links') return ok(who !== 'P' ? { error: 'not_authorized' } : { classrooms: M.classrooms.map(c => ({ id: c.id, meet_url: (M.meetC || {})[c.id] || null, cover_color: c.cover_color || null })),
      students: M.linked.map(x => ({ student_id: x, meet_url: (M.meetS || {})[x] || null, notebook_url: x === 'S' ? 'https://docs.google.com/document/d/nbS/edit' : null })) });
    if (name === 'my_class_links') return ok({ notebook_url: who === 'S' ? 'https://docs.google.com/document/d/nbS/edit' : null, meet_url: (M.meetS || {})[who] || null,
      classrooms: M.classrooms.filter(c => M.members.some(m => m.c === c.id && m.s === who)).map(c => ({ id: c.id, name: c.name, meet_url: (M.meetC || {})[c.id] || null })) });
    if (name === 'mural_set_classroom_meet'){ if (a.p_url && !/^https:\/\//.test(a.p_url)) return ok({ error: 'invalid_url' }); (M.meetC = M.meetC || {})[a.p_id] = a.p_url || null; return ok({ ok: true, meet_url: a.p_url || null }); }
    if (name === 'teacher_set_student_meet'){ (M.meetS = M.meetS || {})[a.p_student] = a.p_url || null; return ok({ ok: true, meet_url: a.p_url || null }); }
    if (name === 'mural_classroom_link') return ok({ ok: true, code: a.p_reset ? 'novo222cod' : 'turma11cod' });
    if (name === 'mural_delete_classroom'){ M.classrooms = M.classrooms.filter(c => c.id !== a.p_id); return ok({ ok: true, removed_paths: [] }); }
    if (name === 'classroom_code_info') return ok(a.p_code === 'turma11cod' ? { teacher_id: 'P', teacher_name: 'Carla Prof', teacher_username: 'carla.prof', teacher_avatar: null, language_app_key: lang, classroom_name: M.classrooms[0]?.name || 'Turma' } : { error: 'invalid_code' });
    if (name === 'join_classroom_code'){
      if (!M.linked.includes(who)) M.linked.push(who);
      M.members.push({ c: M.classrooms[0].id, s: who }); window.__joined = a.p_code;
      return ok({ ok: true, new_link: true, language_app_key: lang, classroom_id: M.classrooms[0].id, classroom_name: M.classrooms[0].name });
    }
    return prev(name, a);
  };
  supabaseClient.storage = { from: () => ({
    upload: async (p, blob, o) => { M.uploads.push({ path: p, type: o.contentType, size: blob.size }); return { data: { path: p }, error: null }; },
    remove: async (ps) => { M.removed.push(...ps); return { data: [], error: null }; },
    createSignedUrl: async (p) => ({ data: { signedUrl: `http://127.0.0.1/signed/${encodeURIComponent(p)}` }, error: null }),
    createSignedUrls: async (ps) => ({ data: ps.map(p => ({ path: p, signedUrl: `http://127.0.0.1/signed/${encodeURIComponent(p)}` })), error: null }),
  }) };
};

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const combos = [['fr', 'light', 1200], ['fr', 'light', 390], ['fr', 'dark', 1200], ['zh', 'light', 1200], ['zh', 'dark', 1200], ['zh', 'dark', 390]];
  for (const [lang, theme, width] of combos){
    const appKey = lang === 'fr' ? 'frances' : 'mandarim';
    const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width, height: 900 }, colorScheme: theme });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('dialog', d => d.accept());
    await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
    await page.route(/127\.0\.0\.1\/signed\//, r => r.fulfill({ contentType: 'image/png', body: PNG }));
    await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase|\/shared\/vendor\/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    await page.addInitScript(() => { try { sessionStorage.setItem('guest_mode', '1'); } catch (e) {} });
    await page.goto(`http://127.0.0.1:${port}/${lang}/index.html?turma=TURMA11COD&x=1`);
    await page.waitForFunction(() => typeof STATE !== 'undefined' && STATE.cards && STATE.cards.length > 0 && CURRENT_USER === false, null, { timeout: 15000 });
    const ev = (fn, arg) => page.evaluate(fn, arg);
    const L = (n, c, x) => check(`${lang}-${theme}-${width} ${n}`, c, x);
    const shot = async (name) => { if (SHOTS) { await page.waitForTimeout(400); await page.evaluate(() => { const l = document.getElementById('toast-layer'); if (l) l.innerHTML = ''; }); /* avisos que o teste acumula não entram na foto */ await page.screenshot({ path: `${SHOTS}/${lang}-${theme}-${width}-${name}.png` }); } };
    L('link ?turma= guardado e tirado do endereço', await ev(() => localStorage.getItem('pendingClassroomCode') === 'turma11cod' && location.search === '?x=1'));
    await ev(() => localStorage.removeItem('pendingClassroomCode'));
    const login = async (who) => {
      await ev(([who, appKey, theme, stub]) => {
        document.documentElement.setAttribute('data-theme', theme);
        window.__appKey = appKey;
        CURRENT_USER = { id: who, email: `${who}@x.com` }; window.__uid = who;
        if (window.Novidades) window.Novidades.mostrar = async () => false;   // janela de novidades (e a da entrada): testada em tests/novidades/
        isAdminUser = () => false;
        PROFILE_CACHE = { user_id: who, plan_tier: 'free' };
        clearMyPermissions();
        eval(`(${stub})`)(who);
      }, [who, appKey, theme, MURAL_FAKE.toString()]);
      await ev(async () => { await applyRoleNavUI(); await refreshMuralBadges(); });
    };

    // ===== professora =====
    await login('P');
    L('professora sem professora: sem item Aluno', await ev(() => document.getElementById('student-panel-btn').style.display === 'none' && document.querySelector('.student-only-nav').style.display === 'none'));
    await ev(() => { window.Novidades = { mostrar: (id) => { (window.__nov = window.__nov || []).push(id); } }; });
    await ev(() => switchTab('teacher-panel'));
    await ev(() => document.querySelector('[data-teacher-section="mural"]').click());
    await page.waitForSelector('#admin-mural-shell .mc-picker');
    L('painel: abas Alunos, Cartões, Mural, Aulas e Materiais (2026-11-10)', await ev(() => [...document.querySelectorAll('[data-teacher-section]')].map(b => b.dataset.teacherSection).join() === 'students,flashcards,mural,classlogs,materials'));
    L('Mural sem a aba Pessoas (2026-11-30): nem abas Mural | Pessoas', await ev(() => !document.querySelector('[data-mural-tab], #admin-mural-shell [role="tablist"]') && document.getElementById('admin-people-content').style.display === 'none'));
    L('abrir o Mural chama a janela de novidades da professora', await ev(() => (window.__nov || []).includes('mural-professora-2026-11')));
    L('formulário de nova turma escondido até clicar', !(await ev(() => document.querySelector('.mural-new-form').offsetParent)));
    await page.waitForSelector('#admin-mural-content .mc-home');
    L('abre no Início (pílula Início no lugar de Todos)', await ev(() => { const b = document.querySelector('.mc-picker [data-mural-sel="all"]'); return !!b && b.classList.contains('is-active') && b.textContent.includes(t('mural.pick.home').replace('🏠 ', '')) && !document.querySelector('.mc-picker [data-mural-sel^="c:"]'); }));
    L('Início: resumos Recados novos e Próximas aulas', await ev(() => { const s = [...document.querySelectorAll('#admin-mural-content .mc-sum')]; return s.length === 2 && s[0].textContent.includes(t('mural.home.unreadNone')) && s[1].textContent.includes(t('mural.side.noNext')); }));
    L('Início: um cartão por aluno individual', await ev(() => [...document.querySelectorAll('#admin-mural-content .mc-hcard')].map(c => c.dataset.muralCard).join() === 's:S,s:S2'));
    L('Início: cartão de aluno diz "individual", sem aula marcada e sem ícone Pessoas', await ev(() => { const c = document.querySelector('[data-mural-card="s:S"]'); return c.textContent.includes(t('mural.home.individual')) && c.textContent.includes(t('mural.home.noLesson')) && !c.querySelector('[data-mural-card-people]') && !!c.querySelector('[data-mural-card-lessons]'); }));
    L('Início: sem a permissão do Banco, sem o ícone Revisão', await ev(() => !document.querySelector('[data-mural-card-review]')));
    L('Início: ícones do rodapé com 44 px', await ev(() => [...document.querySelectorAll('.mc-hcard-ico')].every(b => b.offsetWidth >= 44 && b.offsetHeight >= 44)));
    L('menu do topo: uma parte só (Alunos) enquanto não há turma', await ev(() => [...document.querySelectorAll('[data-mural-pick] optgroup')].map(g => g.label).join() === t('mural.mode.students') && document.querySelector('[data-mural-pick] option').textContent === t('mural.pick.any')));
    await page.click('[data-mural-sel-go="s:S"]');
    await page.waitForSelector('#admin-mural-content .mc-cover');
    L('cartão abre o mural individual, com capa', await ev(() => document.querySelector('#admin-mural-content .mc-cover-title').textContent === 'Ana Souza' && !document.querySelector('[data-mural-cover-edit]') && !document.querySelector('[data-mural-rename]')));
    L('caixa de escrever fechada', await ev(() => !document.querySelector('#admin-mural-content .mc-composer-open').hidden && document.querySelector('#admin-mural-content .mc-composer-wrap').hidden));
    await page.waitForSelector('#admin-mural-content .mc-links-card');
    L('mural individual: campo do Meet do aluno e link do caderno dele', await ev(() => !!document.querySelector('#admin-mural-content .mc-links-card [data-mural-meet-form="student"] input') && document.querySelector('#admin-mural-content .mc-links-card a.mc-link-row')?.getAttribute('href') === 'https://docs.google.com/document/d/nbS/edit'));
    await page.fill('#admin-mural-content [data-mural-meet-form="student"] input', 'https://meet.google.com/ana-sou');
    await page.click('#admin-mural-content [data-mural-meet-form="student"] button[type=submit]');
    await page.waitForFunction(() => (window.__M.meetS || {}).S === 'https://meet.google.com/ana-sou');
    L('professora salva o Meet do aluno individual', true);
    await page.waitForSelector('#admin-mural-content .mc-student-card');
    L('mural individual: sem Pessoas, Link nem Apagar; caixa curta do aluno com a ficha', await ev(() => !document.querySelector('#admin-mural-content .mc-people-box, #admin-mural-content .mc-link-card, [data-mural-del-classroom]') && document.querySelector('.mc-student-card').textContent.includes(t('mural.people.noRoom')) && document.querySelector('.mc-student-card [data-mural-ficha]').dataset.muralFicha === 'S'));
    await page.click('[data-mural-new]');
    await page.fill('#mural-new-name', 'Turma de quinta');
    await page.click('.mural-new-form button[type=submit]');
    await page.waitForSelector('#admin-mural-content .mc-people-box');
    const cid = await ev(() => window.__M.classrooms[0].id);
    L('turma criada: abre o mural dela com a caixa Pessoas à vista', await ev((cid) => document.querySelector('#admin-mural-content .mc-cover-title').textContent.includes('Turma de quinta') && MURAL_STATE.teacher.sel === 'c:' + cid && document.querySelector('[data-mural-pick]').value === 'c:' + cid && document.activeElement === document.querySelector('.mc-pp-btn'), cid));
    L('menu do topo: duas partes, Turmas e Alunos', await ev(() => [...document.querySelectorAll('[data-mural-pick] optgroup')].map(g => g.label).join() === [t('mural.mode.classrooms'), t('mural.mode.students')].join()));
    L('coluna: Próximas aulas, Pessoas e Link da turma, nesta ordem', await ev(() => { const k = [...document.querySelectorAll('#admin-mural-content .mc-side > .mc-card')]; return k.length === 3 && k[1].classList.contains('mc-people-box') && k[2].classList.contains('mc-link-card') && !!k[2].querySelector('[data-mural-del-classroom]'); }));
    L('caixa do Link da turma tem o campo do Meet da turma', await ev(() => !!document.querySelector('#admin-mural-content .mc-link-card [data-mural-meet-form="classroom"] input')));
    await page.fill('#admin-mural-content [data-mural-meet-form="classroom"] input', 'javascript:alert(1)');
    await page.click('#admin-mural-content [data-mural-meet-form="classroom"] button[type=submit]');
    await page.waitForTimeout(150);
    L('Meet que não é https não é gravado', await ev((cid) => !(window.__M.meetC || {})[cid], cid));
    await page.fill('#admin-mural-content [data-mural-meet-form="classroom"] input', 'https://meet.google.com/abc-defg-hij');
    await page.click('#admin-mural-content [data-mural-meet-form="classroom"] button[type=submit]');
    await page.waitForFunction((cid) => (window.__M.meetC || {})[cid] === 'https://meet.google.com/abc-defg-hij', cid);
    L('professora salva o Meet da turma', true);
    L('sem o campo "Nome da turma" (o nome muda pela capa)', await ev(() => !document.querySelector('.mural-manage-name, [id^="mural-rename-"]') && !!document.querySelector('[data-mural-rename]')));
    L('Pessoas fechado: botão com seta e aria-expanded=false', await ev(() => { const b = document.querySelector('.mc-pp-btn'); return b.getAttribute('aria-expanded') === 'false' && document.querySelector('.mc-pp-pop').hidden && !!b.querySelector('.mc-pp-caret') && b.textContent.includes(t('mural.people.none')); }));
    await page.click('.mc-pp-btn');
    L('Pessoas abre com a busca em foco', await ev(() => document.querySelector('.mc-pp-btn').getAttribute('aria-expanded') === 'true' && !document.querySelector('.mc-pp-pop').hidden && document.activeElement === document.querySelector('.mc-pp-search')));
    L('turma vazia: só "Outros alunos ativos" com os 2 alunos', await ev(() => [...document.querySelectorAll('.mc-pp-group')].map(g => g.textContent).join() === t('mural.people.others') && document.querySelectorAll('.mc-pp-list li').length === 2));
    await page.fill('.mc-pp-search', '@anab');
    L('busca por @ filtra', await ev(() => [...document.querySelectorAll('.mc-pp-list li')].filter(li => !li.hidden).length === 1));
    await page.fill('.mc-pp-search', 'zzz');
    L('busca sem resultado avisa e esconde o título da parte', await ev(() => !document.querySelector('.mc-pp-nomatch').hidden && [...document.querySelectorAll('.mc-pp-group')].every(g => g.hidden)));
    await page.fill('.mc-pp-search', '');
    await page.keyboard.press('ArrowDown');
    const k1 = await ev(() => document.activeElement.value);
    await page.keyboard.press('ArrowDown');
    const k2 = await ev(() => document.activeElement.value);
    await page.keyboard.press('End');
    L('teclado: setas andam entre os alunos e End vai ao Salvar', k1 === 'S' && k2 === 'S2' && await ev(() => document.activeElement.hasAttribute('data-mural-save-members')), [k1, k2]);
    await page.keyboard.press('Escape');
    L('Esc fecha e devolve o foco ao botão', await ev(() => document.querySelector('.mc-pp-pop').hidden && document.activeElement === document.querySelector('.mc-pp-btn') && document.querySelector('.mc-pp-btn').getAttribute('aria-expanded') === 'false'));
    await page.click('.mc-pp-btn');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    L('Enter marca o aluno', await ev(() => document.querySelector('.mc-pp-list input[value="S"]').checked));
    await page.mouse.click(5, 5);
    L('clicar fora fecha o menu', await ev(() => document.querySelector('.mc-pp-pop').hidden));
    await page.click('.mc-pp-btn');
    if (!(await ev(() => document.querySelector('.mc-pp-list input[value="S"]').checked))) await page.check('.mc-pp-list input[value="S"]');
    await page.click('[data-mural-save-members]');
    await page.waitForFunction(() => window.__M.members.length === 1);
    L('salva alunos da turma', await ev(() => window.__rpcCalls.some(c => c[0] === 'mural_set_classroom_members' && c[1].p_student_ids.join() === 'S')));
    await page.waitForFunction(() => document.querySelector('.mc-pp-names')?.textContent.includes('Ana Souza'));
    L('botão Pessoas mostra avatar e nome de quem está na turma', await ev(() => document.querySelectorAll('.mc-pp-avs .mural-avatar').length === 1));
    await ev(() => window.scrollBy(0, document.querySelector('.mc-pp-btn').getBoundingClientRect().top - 220));
    await page.click('.mc-pp-btn');
    L('aberto: "Na turma (1)" em cima e "Outros alunos ativos" embaixo', await ev(() => [...document.querySelectorAll('.mc-pp-group')].map(g => g.textContent).join('|') === [t('mural.people.inClass', { n: 1 }), t('mural.people.others')].join('|') && document.querySelector('.mc-pp-list input').value === 'S' && document.querySelector('.mc-pp-list input').checked));
    L('menu aberto inteiro dentro da tela', await ev(() => { const r = document.querySelector('.mc-pp-pop').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1; }), await ev(() => JSON.stringify(document.querySelector('.mc-pp-pop').getBoundingClientRect())));
    if (width <= 700) L('celular: botão e itens com 44 px, busca com 16 px', await ev(() => document.querySelector('.mc-pp-btn').offsetHeight >= 44 && [...document.querySelectorAll('.mc-pp-item')].every(i => i.offsetHeight >= 44) && getComputedStyle(document.querySelector('.mc-pp-search')).fontSize === '16px'));
    await shot('professora-turma-pessoas');
    await page.keyboard.press('Escape');
    await ev(() => { const b = document.querySelector('.mc-pp-btn'); window.scrollBy(0, b.getBoundingClientRect().bottom - window.innerHeight + 4); });
    await page.click('.mc-pp-btn');
    L('perto do fim da tela, o menu abre para cima e não corta', await ev(() => { const w = document.querySelector('.mc-pp'), r = w.querySelector('.mc-pp-pop').getBoundingClientRect(); return r.bottom <= innerHeight + 1 && r.top >= 0; }), await ev(() => [document.querySelector('.mc-pp').getAttribute('data-abre'), JSON.stringify(document.querySelector('.mc-pp-pop').getBoundingClientRect())]));
    await page.keyboard.press('Escape');
    await ev(() => window.scrollTo(0, 0));
    await page.click('[data-mural-link]');
    await page.waitForSelector('.mural-link-box input');
    L('link da turma no idioma atual', (await ev(() => document.querySelector('.mural-link-box input').value)).endsWith(`/${lang}/?turma=turma11cod`), await ev(() => document.querySelector('.mural-link-box input').value));
    await shot('professora-turma');
    // nome pela capa
    await page.click('[data-mural-rename]');
    L('nome: o título vira campo com o nome atual', await ev(() => document.querySelector('.mc-rename-input')?.value === 'Turma de quinta' && document.activeElement === document.querySelector('.mc-rename-input')));
    await page.keyboard.press('Escape');
    L('Esc cancela sem gravar', await ev(() => !document.querySelector('.mc-rename-form') && !!document.querySelector('[data-mural-rename]') && !window.__rpcCalls.some(c => c[0] === 'mural_save_classroom' && c[1].p_id)));
    await page.click('[data-mural-rename]');
    await page.fill('.mc-rename-input', 'Turma de sexta');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.querySelector('#admin-mural-content .mc-cover-title')?.textContent.includes('Turma de sexta'));
    L('Enter grava pela mesma chamada de antes', await ev((cid) => window.__rpcCalls.some(c => c[0] === 'mural_save_classroom' && c[1].p_id === cid && c[1].p_name === 'Turma de sexta'), cid));
    L('menu do topo com o nome novo', await ev((cid) => document.querySelector(`[data-mural-pick] option[value="c:${cid}"]`).textContent === 'Turma de sexta', cid));
    await page.click('[data-mural-rename]');
    await page.fill('.mc-rename-input', 'Turma de quinta');
    await page.click('.mc-rename-form button[type=submit]');
    await page.waitForFunction(() => document.querySelector('#admin-mural-content .mc-cover-title')?.textContent.includes('Turma de quinta'));
    L('Salvar também grava', true);
    L('Mural da turma com capa e botão Trocar capa', await ev(() => document.querySelector('#admin-mural-content .mc-cover-title').textContent.includes('Turma de quinta') && !!document.querySelector('[data-mural-cover-edit]')));
    await page.click('[data-mural-cover-edit]');
    await page.click('[data-mural-cover-color="#A83226"]');
    await page.waitForFunction(() => window.__rpcCalls.some(c => c[0] === 'mural_set_cover'));
    await page.waitForFunction(() => /168, 50, 38/.test(getComputedStyle(document.querySelector('#admin-mural-content .mc-cover')).backgroundColor));
    L('troca a cor da capa', await ev(() => window.__rpcCalls.some(c => c[0] === 'mural_set_cover' && c[1].p_color === '#A83226' && c[1].p_path === null)));
    await page.click('#admin-mural-content .mc-composer-open');
    L('caixa abre ao clicar', await ev(() => !document.querySelector('#admin-mural-content .mc-composer-wrap').hidden));
    // escrever com anexos e "Para"
    L('"Para": turma toda ou um aluno da turma', await ev(() => [...document.querySelectorAll('.mural-target option')].map(o => o.value).join() === ',S'));
    await page.setInputFiles('#admin-mural-content .mural-file-input', [{ name: 'notas.txt', mimeType: 'text/plain', buffer: Buffer.from('x') }]);
    await page.waitForFunction(() => document.querySelector('#admin-mural-content .mural-composer-error').textContent.length > 0);
    L('arquivo que não é PDF/imagem é recusado', await ev(() => document.querySelector('#admin-mural-content .mural-composer-error').textContent.includes('notas.txt')));
    await page.setInputFiles('#admin-mural-content .mural-file-input', [
      { name: 'Aula 3 (revisão).pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 teste') },
      { name: 'quadro.png', mimeType: 'image/png', buffer: PNG }]);
    await page.waitForFunction(() => document.querySelectorAll('#admin-mural-content .mural-composer-file').length === 2);
    L('2 anexos prontos', true);
    await page.fill('#admin-mural-content .mural-composer-text', 'Aula de quinta remarcada para sexta. Material: https://exemplo.com/aula');
    await page.click('#admin-mural-content .mural-publish');
    await page.waitForSelector('#admin-mural-content .mural-post');
    L('depois de publicar, a caixa fecha', await ev(() => document.querySelector('#admin-mural-content .mc-composer-wrap').hidden));
    L('anexos enviados para a pasta P/P/ com nome limpo', await ev(() => window.__M.uploads.length === 2 && window.__M.uploads.every(u => /^P\/P\/[a-z0-9]+-[a-z0-9]+-[A-Za-z0-9._-]+$/.test(u.path)) && window.__M.uploads[0].path.endsWith('Aula-3-revisao-.pdf')), await ev(() => window.__M.uploads.map(u => u.path)));
    L('post para a turma toda', await ev(() => window.__rpcCalls.some(c => c[0] === 'mural_create_post' && c[1].p_student_id === null && c[1].p_attachments.length === 2)));
    L('link no texto vira link', await ev(() => document.querySelector('.mural-post-body a')?.href === 'https://exemplo.com/aula'));
    await page.waitForFunction(() => document.querySelector('.mural-file-img img')?.src.includes('/signed/'));
    L('imagem e PDF com link assinado', await ev(() => document.querySelector('.mural-file')?.href.includes('/signed/')));
    await page.click('#admin-mural-content .mc-composer-open');
    await page.selectOption('#admin-mural-content .mural-target', 'S');
    await page.fill('#admin-mural-content .mural-composer-text', 'Ana, revise a unidade 3');
    await page.click('#admin-mural-content .mural-publish');
    await page.waitForFunction(() => document.querySelectorAll('#admin-mural-content .mural-post').length === 2);
    L('"Para" volta para a turma toda depois de publicar', await ev(() => document.querySelector('#admin-mural-content .mural-target').value === ''));
    L('recado só para a Ana mostra o cadeado', await ev(() => document.querySelector('.mural-post-target')?.textContent.includes('Ana Souza')));
    await shot('professora-mural');
    // editar
    await ev(() => document.querySelector('[data-mural-edit]').click());
    await page.fill('.mural-edit-form textarea', 'Ana, revise as unidades 3 e 4');
    await page.click('.mural-edit-form button[type=submit]');
    await page.waitForFunction(() => document.querySelector('.mural-post-body')?.textContent.includes('3 e 4'));
    L('editar recado', await ev(() => document.querySelector('.mural-post .mural-meta').textContent.includes(t('mural.edited'))));
    // mural individual (qualquer aluno, com ou sem turma): pelo menu do topo, parte Alunos
    await page.selectOption('[data-mural-pick]', 's:S2');
    await page.waitForFunction(() => document.querySelector('#admin-mural-content .mc-cover-title')?.textContent === 'Anabela');
    L('aluno escolhido: campo na cor da marca, mas a lista aberta com as cores normais (bug 2026-10-31)', await ev(() => {
      const sel = document.querySelector('[data-mural-pick]'); const o = sel.querySelector('option');
      const paper = getComputedStyle(document.body).getPropertyValue('--paper').trim();
      const probe = document.createElement('div'); probe.style.background = paper; document.body.appendChild(probe);
      const want = getComputedStyle(probe).backgroundColor; probe.remove();
      return sel.classList.contains('is-active') && getComputedStyle(o).backgroundColor === want && getComputedStyle(o).backgroundColor !== getComputedStyle(sel).backgroundColor;
    }));
    L('mural individual: sem "Para" e sem trocar capa', await ev(() => !document.querySelector('#admin-mural-content .mural-target') && !document.querySelector('[data-mural-cover-edit]')));
    await page.waitForSelector('#admin-mural-content .mc-student-card');
    L('mural individual: sem Pessoas, Link, Apagar nem lápis', await ev(() => !document.querySelector('#admin-mural-content .mc-people-box, #admin-mural-content .mc-link-card, [data-mural-del-classroom], [data-mural-rename]')));
    await shot('professora-individual');
    await page.click('#admin-mural-content .mc-composer-open');
    await page.fill('#admin-mural-content .mural-composer-text', 'Bela, mandei o exercício');
    await page.click('#admin-mural-content .mural-publish');
    await page.waitForSelector('#admin-mural-content .mural-post');
    L('post individual vai para o aluno', await ev(() => window.__rpcCalls.some(c => c[0] === 'mural_create_post' && c[1].p_classroom_id === null && c[1].p_student_id === 'S2')));
    // Início com turma: cor da capa, próxima aula e atalhos
    const soon = await ev(() => { const d = new Date(Date.now() + 5 * 86400000); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
    await ev(([cid, appKey, soon]) => { (window.__DB.teacher_class_logs = window.__DB.teacher_class_logs || []).push({ id: 77, teacher_id: 'P', language_app_key: appKey, classroom_id: cid, student_id: null, class_date: soon, start_time: '11:00:00', time_zone: null, topic: 'Imparfait' }); }, [cid, appKey, soon]);
    await page.click('.mc-picker [data-mural-sel="all"]');
    await page.waitForSelector('#admin-mural-content .mc-home');
    L('Início: cartão da turma + só a Anabela como aluna individual', await ev((cid) => [...document.querySelectorAll('#admin-mural-content .mc-hcard')].map(c => c.dataset.muralCard).join() === `c:${cid},s:S2`, cid));
    L('Início: cartão da turma na cor do mural e "1 aluno"', await ev((cid) => { const c = document.querySelector(`[data-mural-card="c:${cid}"]`); return /168, 50, 38/.test(getComputedStyle(c.querySelector('.mc-hcard-cover')).backgroundColor) && c.textContent.includes(tp('mural.cover.members', 1, { n: 1 })); }, cid));
    L('Início: aluno sem cor fica na cor da marca', await ev(() => { const cov = document.querySelector('[data-mural-card="s:S2"] .mc-hcard-cover'); const probe = document.createElement('div'); probe.style.background = 'var(--brand-fill)'; document.body.appendChild(probe); const want = getComputedStyle(probe).backgroundColor; probe.remove(); return getComputedStyle(cov).backgroundColor === want; }));
    L('Início: próxima aula no cartão e no resumo, com quem', await ev(([cid]) => { const row = window.__DB.teacher_class_logs[0]; const when = muralLessonWhen(row); return document.querySelector(`[data-mural-card="c:${cid}"] .mc-hcard-body`).textContent.includes(when) && document.querySelector('.mc-sum-next').textContent.includes(when) && document.querySelector('.mc-sum-next').textContent.includes('Turma de quinta'); }, [cid]));
    L('Início: cartão da turma com ícone Pessoas', await ev((cid) => !!document.querySelector(`[data-mural-card="c:${cid}"] [data-mural-card-people]`), cid));
    L('Início: sem rolagem horizontal', await ev(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
    if (width <= 700) L('Início no celular: uma coluna', await ev(() => { const g = [...document.querySelectorAll('.mc-hcard')]; return g.length > 1 && g[0].getBoundingClientRect().left === g[1].getBoundingClientRect().left; }));
    await shot('professora-inicio');
    L('ícone Aulas do aluno abre Aulas só com as aulas dele', await ev(() => { const o = window.switchTeacherPanelSection; let got = null; window.switchTeacherPanelSection = (s) => { got = s; }; document.querySelector('[data-mural-card="s:S2"] [data-mural-card-lessons]').click(); window.switchTeacherPanelSection = o; const ok = got === 'classlogs' && ADMIN_CLASS_LOGS_STATE.fromFicha === true && ADMIN_CLASS_LOGS_STATE.studentIds.has('S2'); ADMIN_CLASS_LOGS_STATE.fromFicha = false; return ok; }));
    // 2026-12-10: o ícone 🗂️ só aparece para quem tem ficha no Banco (a turma tem; a Anabela, S2, não).
    await ev(([cid, appKey]) => { window.__DB.review_bank_students = [{ id: 'RB1', classroom_id: cid, linked_student_id: null, language_app_key: appKey, status: 'ativo' }];
      window.__hp = window.hasPermission; window.hasPermission = (k) => k === 'review_bank' || window.__hp(k); renderTeacherMuralSection(); }, [cid, appKey]);
    await page.waitForSelector('[data-mural-card-review]');
    L('ícone Revisão só na turma com ficha no Banco (aluna sem ficha fica sem)', await ev((cid) => !!document.querySelector(`[data-mural-card="c:${cid}"] [data-mural-card-review]`) && !document.querySelector('[data-mural-card="s:S2"] [data-mural-card-review]'), cid));
    L('ícone Revisão (com o Banco) abre o Banco de Revisão da turma', await ev((cid) => { const o = window.switchTeacherPanelSection; let got = null; window.switchTeacherPanelSection = (s) => { got = s; }; document.querySelector(`[data-mural-card="c:${cid}"] [data-mural-card-review]`).click(); window.switchTeacherPanelSection = o; const ok = got === 'flashcards' && TEACHER_PANEL_STATE.cardsSub === 'bank' && RB.openFor && RB.openFor.classroomId === cid; TEACHER_PANEL_STATE.cardsSub = 'cards'; RB.openFor = null; return ok; }, cid));
    await ev(() => { window.hasPermission = window.__hp; });
    await page.click(`[data-mural-card="c:${cid}"] [data-mural-card-people]`);
    await page.waitForSelector('#admin-mural-content .mc-people-box .mc-pp-btn');
    await page.waitForFunction(() => document.activeElement === document.querySelector('.mc-pp-btn'));
    L('ícone Pessoas abre o mural da turma na caixa Pessoas', await ev((cid) => MURAL_STATE.teacher.sel === 'c:' + cid, cid));
    // Aulas e Materiais são abas do painel (2026-11-10): abrem fora do Mural, que fica escondido.
    await ev(() => switchTeacherPanelSection('classlogs'));
    await page.waitForFunction(() => document.getElementById('admin-classlogs-content').style.display === '');
    L('Aulas: aba do painel, mural e material de apoio escondidos', await ev(() => TEACHER_PANEL_STATE.section === 'classlogs' && document.getElementById('admin-mural-shell').style.display === 'none' && document.getElementById('admin-mural-content').style.display === 'none' && document.getElementById('admin-materials-content').style.display === 'none'));
    await ev(() => switchTeacherPanelSection('materials'));
    L('Materiais: aba do painel, só o material de apoio', await ev(() => TEACHER_PANEL_STATE.section === 'materials' && document.getElementById('admin-materials-content').style.display === '' && document.getElementById('admin-classlogs-content').style.display === 'none'));
    await ev(() => { ADMIN_CLASS_LOGS_STATE.studentIds = new Set(['S2']); ADMIN_CLASS_LOGS_STATE.fromFicha = true; switchTeacherPanelSection('classlogs'); });
    await page.waitForFunction(() => document.getElementById('admin-classlogs-content').style.display === '');
    L('atalho da ficha do aluno abre Aulas só com as aulas dele', await ev(() => TEACHER_PANEL_STATE.section === 'classlogs' && ADMIN_CLASS_LOGS_STATE.listAll === false && ADMIN_CLASS_LOGS_STATE.studentIds.has('S2')));
    await ev(() => switchTeacherPanelSection('mural'));
    await page.waitForSelector('#admin-mural-content .mc-cover');
    // aviso automático (gatilho 121): aula registrada na turma
    await ev(() => { const M = window.__M; M.posts.push({ id: ++M.seq, kind: 'lesson', ref: { id: 9, class_date: '2026-10-22', start_time: '17:00:00', topic: 'Passé composé', homework: 'Exercícios 3 e 4', bank_cards: 8 },
      classroom: M.classrooms[0].id, student: null, author: 'P', body: '', attachments: [], t: M.tick++ }); });
    await page.click('.mc-picker [data-mural-sel="all"]');
    await page.waitForSelector(`#admin-mural-content [data-mural-sel-go="c:${cid}"]`);
    await page.click(`#admin-mural-content [data-mural-sel-go="c:${cid}"]`);
    await page.waitForSelector('#admin-mural-content .mc-auto-lesson');
    L('professora: aviso da aula mostra só o número de cartões do Banco (122), sem botão', await ev(() => { const b = document.querySelector('#admin-mural-content .mc-auto-lesson .mc-auto-bank'); return !!b && b.textContent.includes(tp('mural.auto.bankCardsTeacher', 8, { n: 8 })) && !b.querySelector('[data-mural-review]'); }));

    // ===== aluna da turma =====
    await login('S');
    L('aluna: item Aluno no menu Mais e na barra lateral com +3', await ev(() => ['#student-panel-btn', '.student-only-nav'].every(sel => { const b = document.querySelector(sel); return b.style.display === '' && b.querySelector('.mural-count')?.textContent === '3'; })));
    L('aluna: +3 no botão Mais', await ev(() => document.querySelector('#mais-btn > .mural-count')?.textContent === '3'));
    L('aluna: Perfil sem o número do mural', await ev(() => ![...document.querySelectorAll('.tab-btn[data-tab="profile"]')].some(b => b.querySelector('.mural-count'))));
    await shot('aluna-menu');
    await ev(() => document.querySelector('.student-only-nav').click());
    await page.waitForSelector('#view-student-panel.active #my-mural-content .mural-post');
    L('Aluno: 4 abas Mural, Aulas, Material, Revisão', await ev(() => [...document.querySelectorAll('[data-student-section]')].map(b => b.dataset.studentSection).join() === 'mural,classlogs,materials,revisao'));
    L('aluna: abre na turma com novidade', await ev(() => document.querySelector('#my-mural-content .mural-chip.is-active')?.textContent.includes('Turma de quinta')));
    L('aluna: vê os 2 recados e o aviso da aula', await ev(() => document.querySelectorAll('#my-mural-content .mural-post').length === 3));
    L('aluna: aviso automático da aula com tema e tarefa', await ev(() => { const a = document.querySelector('#my-mural-content .mc-auto-lesson'); return !!a && a.textContent.includes('Passé composé') && a.textContent.includes('Exercícios 3 e 4') && !!a.querySelector('[data-mural-open-lesson]'); }));
    L('aluna: aviso da aula diz quantos cartões estão na Revisão (122)', await ev(() => document.querySelector('#my-mural-content .mc-auto-lesson .mc-auto-bank')?.textContent.includes(tp('mural.auto.bankCards', 8, { n: 8 }))));
    // 2026-12-04 (decisão da autora): "Revisar" só aparece com cartão das aulas para hoje (antes levava a uma tela vazia).
    const semHoje = await ev(() => ({ n: classReviewTodayCount(), btn: !!document.querySelector('#my-mural-content .mc-auto-lesson [data-mural-review]') }));
    L('aluna: sem cartão das aulas para hoje, o aviso não tem Revisar', semHoje.n > 0 || !semHoje.btn, JSON.stringify(semHoje));
    await ev(async () => { window.__crtOrig = window.classReviewTodayCount; window.classReviewTodayCount = () => 2; await renderMyMuralView(); });
    await page.waitForSelector('#my-mural-content .mc-auto-lesson [data-mural-review]');
    L('aluna: botão Revisar do aviso abre a revisão da professora', await ev(() => { const orig = window.startClassReviewSession; let hit = false; window.startClassReviewSession = () => { hit = true; }; document.querySelector('#my-mural-content .mc-auto-lesson [data-mural-review]').click(); window.startClassReviewSession = orig; return hit; }));
    await ev(async () => { window.classReviewTodayCount = window.__crtOrig; await renderMyMuralView(); });
    await page.waitForSelector('#my-mural-content .mc-auto-lesson');
    L('aluna: capa da turma com a cor escolhida e sem botão de trocar', await ev(() => /168, 50, 38/.test(getComputedStyle(document.querySelector('#my-mural-content .mc-cover')).backgroundColor) && !document.querySelector('#my-mural-content [data-mural-cover-edit]')));
    await page.waitForSelector('#my-mural-content .mc-side .mc-card');
    await page.waitForSelector('#my-mural-content .mc-links-card');
    L('aluna: coluna com próxima aula, revisão de hoje e links da aula', await ev(() => document.querySelectorAll('#my-mural-content .mc-side .mc-card').length === 3));
    L('aluna: Meu caderno e Entrar na aula (Meet da turma), abrindo em outra aba', await ev(() => { const a = [...document.querySelectorAll('#my-mural-content .mc-links-card a.mc-link-row')]; return a.length === 2 && a[0].href === 'https://docs.google.com/document/d/nbS/edit' && a[1].href === 'https://meet.google.com/abc-defg-hij' && a.every(x => x.target === '_blank' && /noopener/.test(x.rel)); }));
    L('aluna: sem campo de editar o Meet', await ev(() => !document.querySelector('#my-mural-content [data-mural-meet-form]')));
    L('aluna: sem Início, Pessoas, Link, Apagar turma nem lápis no nome', await ev(() => !document.querySelector('#my-mural-content .mc-home, #my-mural-content .mc-people-box, #my-mural-content .mc-link-card, #my-mural-content [data-mural-del-classroom], #my-mural-content [data-mural-rename], #my-mural-content [data-mural-pick]')));
    L('aluna: não edita nem apaga recado da professora', await ev(() => !document.querySelector('#my-mural-content [data-mural-edit], #my-mural-content [data-mural-del-post]')));
    await page.waitForFunction(() => !document.getElementById('student-panel-btn').querySelector('.mural-count'));
    L('aluna: +N some depois de abrir', true);
    await page.fill('#my-mural-content .mural-post:not(.mc-auto) .mural-comment-form input', 'Combinado!');
    await page.click('#my-mural-content .mural-post:not(.mc-auto) .mural-comment-form button');
    await page.waitForSelector('#my-mural-content .mural-comment');
    L('aluna: comenta', await ev(() => document.querySelector('#my-mural-content .mural-comment-body').textContent === 'Combinado!'));
    L('aluna: apaga o próprio comentário (botão)', await ev(() => !!document.querySelector('#my-mural-content [data-mural-del-comment]')));
    await page.click('#my-mural-content .mc-composer-open');
    await page.fill('#my-mural-content .mural-composer-text', 'Alguém tem o PDF da aula?');
    await page.click('#my-mural-content .mural-publish');
    await page.waitForFunction(() => document.querySelectorAll('#my-mural-content .mural-post').length === 4);
    L('aluna: posta na turma (sem "Para")', await ev(() => !document.querySelector('#my-mural-content .mural-target') && window.__rpcCalls.some(c => c[0] === 'mural_create_post' && c[1].p_student_id === null && c[1].p_classroom_id)));
    L('aluna: apaga o próprio post', await ev(() => document.querySelectorAll('#my-mural-content [data-mural-del-post]').length === 1));
    L('aluna: chip do mural individual com a professora', await ev(() => [...document.querySelectorAll('#my-mural-content .mural-chip')].some(c => c.textContent.includes('Carla Prof'))));
    // Aluna de turma com o mural individual vazio (sem post, não lido nem Meet individual): a pílula some (autora, 2026-12-10).
    await ev(async () => { const M = window.__M; window.__guard = { posts: M.posts, meetS: M.meetS }; M.posts = M.posts.filter(p => !(!p.classroom && p.student === 'S')); M.meetS = { ...(M.meetS || {}), S: null }; await renderMyMuralView(); });
    L('aluna de turma com individual vazio: sem pílula do individual nem seletor', await ev(() => ![...document.querySelectorAll('#my-mural-content .mural-chip')].some(c => c.textContent.includes('Carla Prof')) && !document.querySelector('#my-mural-content .mural-picker')));
    await ev(async () => { const M = window.__M; M.meetS = { ...(M.meetS || {}), S: 'https://meet.google.com/ind-ivi-dua' }; await renderMyMuralView(); });
    L('aluna de turma com Meet individual: a pílula volta', await ev(() => [...document.querySelectorAll('#my-mural-content .mural-chip')].some(c => c.textContent.includes('Carla Prof'))));
    await ev(async () => { const M = window.__M; M.posts = window.__guard.posts; M.meetS = window.__guard.meetS; await renderMyMuralView(); });
    L('aluna de turma com recado no individual: a pílula aparece', await ev(() => window.__M.posts.some(p => !p.classroom && p.student === 'S') ? [...document.querySelectorAll('#my-mural-content .mural-chip')].some(c => c.textContent.includes('Carla Prof')) : true));
    await shot('aluna-mural');
    await ev(() => document.querySelector('[data-student-section="classlogs"]').click());
    L('Aluno > Aulas mostra o registro', await ev(() => document.getElementById('my-class-logs-content').style.display === '' && document.getElementById('my-mural-content').style.display === 'none'));
    await ev(() => document.querySelector('[data-student-section="materials"]').click());
    L('Aluno > Material de apoio', await ev(() => document.getElementById('support-materials-content').style.display === ''));
    await ev(() => switchTab('my-mural'));
    L('aviso antigo "my-mural" abre Aluno > Mural', await ev(() => document.getElementById('view-student-panel').classList.contains('active') && STUDENT_PANEL_STATE.section === 'mural'));
    L('sem rolagem horizontal', await ev(() => document.documentElement.scrollWidth <= window.innerWidth + 1), await ev(() => [document.documentElement.scrollWidth, window.innerWidth]));

    // ===== aviso do sino abre o Mural da professora =====
    await login('P');
    L('professora: +2 no Painel da professora (post e comentário da aluna)', await ev(() => document.querySelector('#teacher-panel-btn .mural-count')?.textContent === '2'));
    await ev(() => { delete window.Novidades; MURAL_STATE.teacher.sel = 'all'; TEACHER_PANEL_STATE.section = 'students'; switchTab('teacher-mural'); });
    await page.waitForSelector('#admin-mural-shell .mc-picker');
    L('sino "teacher-mural" abre Painel > Mural', await ev(() => document.getElementById('view-teacher-panel').classList.contains('active') && TEACHER_PANEL_STATE.section === 'mural'));
    L('menu do topo: não lidos no texto da opção da turma', await ev((cid) => document.querySelector(`[data-mural-pick] option[value="c:${cid}"]`).textContent === 'Turma de quinta (2)', cid));
    await page.waitForSelector('#admin-mural-content .mc-home');
    L('Início: selo "2 novos" no cartão da turma e total nos Recados novos', await ev((cid) => document.querySelector(`[data-mural-card="c:${cid}"] .mc-hcard-new`)?.textContent === tp('mural.home.newN', 2, { n: 2 }) && document.querySelector('.mc-sum-unread').textContent.includes(tp('mural.home.unreadN', 2, { n: 2 })), cid));

    // ===== link da turma =====
    await login('X');
    L('sem professora: sem item Aluno', await ev(() => document.getElementById('student-panel-btn').style.display === 'none'));
    await ev(() => { localStorage.setItem('pendingClassroomCode', 'turma11cod'); muralAfterLogin(); });
    await page.waitForSelector('#classroom-join-modal .tinv-card');
    L('link: cartão com o nome da turma', await ev(() => document.getElementById('classroom-join-title').textContent.includes('Turma de quinta')));
    await shot('link-turma');
    await page.click('#classroom-join-modal [data-join-act="accept"]');
    await page.waitForFunction(() => !document.getElementById('classroom-join-modal'));
    L('link: entra na turma e esquece o código', await ev(() => window.__joined === 'turma11cod' && !localStorage.getItem('pendingClassroomCode')));
    await page.waitForSelector('#view-student-panel.active #my-mural-content .mural-post');
    L('link: abre o Mural da turma', true);
    await ev(async () => { CURRENT_USER = false; window.__gate = 0; goToNeutralGate = () => { window.__gate++; }; localStorage.setItem('pendingClassroomCode', 'turma11cod'); window.__shown = await muralClassroomGateIfPending(); });
    L('sem login: cartão com "Entrar para participar"', await ev(() => window.__shown === true && document.querySelector('#classroom-join-modal [data-join-act="accept"]').textContent === t('mural.join.login')));
    await page.click('#classroom-join-modal [data-join-act="accept"]');
    L('sem login: vai ao portão e guarda o código', await ev(() => window.__gate === 1 && localStorage.getItem('pendingClassroomCode') === 'turma11cod'));
    await ev(() => { closeClassroomJoinCard(); localStorage.setItem('pendingClassroomCode', 'xxxxxxxxxx'); });
    L('sem login: código inválido não mostra cartão', !(await ev(() => muralClassroomGateIfPending())) && await ev(() => !localStorage.getItem('pendingClassroomCode')));
    L('sem erros de página', errors.length === 0, errors);
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(`${passed}/${passed + failed} ok`);
  process.exit(failed ? 1 : 0);
})();
