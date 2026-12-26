// ---------- Mural da professora (migration 087, Etapa 4 do plano) ----------
// Plano e decisões da autora: docs/plano-professora-privacidade.md ("Etapa 4").
//
// Professora (Painel da professora > Mural; redesenho de 2026-11-30, sem a aba Pessoas): pílula "Início" (resumos e um
// cartão por turma e por aluno individual) + um menu "Turmas | Alunos" + "Nova turma". No mural da turma, a coluna tem
// Pessoas (menu de múltipla escolha), Link da turma e Apagar turma; o nome muda pela capa (✏️). Em cada mural: escrever, anexar PDF ou
// imagem, "Para" a turma toda ou um aluno só, editar/apagar os próprios recados, apagar qualquer post/comentário.
// Aluno (item "Aluno" > Mural, "+N" no item Aluno e no Mais): o mural individual com a professora e o de cada turma. Posta, comenta e
// só apaga o que é dele. Link ?turma=CODIGO: cartão para entrar na turma (vira aluno se ainda não for).
// Quem barra de verdade é o banco (RPCs security definer da 087 e as policies do bucket privado 'mural').
//
// Depende de: shared/supabase-client.js, shared/auth.js (CURRENT_USER, goToNeutralGate), shared/permissions.js,
// shared/profile.js (escapeHTML, avatarInitials, avatarColor), shared/toast.js, shared/utils.js (loadingHTML),
// shared/i18n (t, tp), shared/teacher-invites.js (tinviteLangWord), fr/zh app.js (APP_KEY, switchTab).

const MURAL_MAX_FILES = 5;
const MURAL_MAX_BYTES = 10 * 1024 * 1024;
const MURAL_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
const MURAL_CODE_KEY = 'pendingClassroomCode';
const MURAL_CODE_RE = /^[a-z0-9]{10}$/;
const MURAL_STATE = {
  list: null,
  teacher: { sel: null, links: {}, covers: {}, focusPeople: false, homeSeq: 0 },
  student: { key: null },
  files: new Map(),     // composer (elemento) -> [{ blob, name, type, size }]
  badgeTimer: null,
};

(function captureClassroomCodeParam(){
  try {
    const params = new URLSearchParams(window.location.search);
    if (!params.has('turma')) return;
    const code = (params.get('turma') || '').trim().toLowerCase();
    if (MURAL_CODE_RE.test(code)) window.localStorage.setItem(MURAL_CODE_KEY, code);
    params.delete('turma');
    const qs = params.toString();
    window.history.replaceState(null, '', window.location.pathname + (qs ? `?${qs}` : '') + window.location.hash);
  } catch (e) { /* storage bloqueado: o link simplesmente não é lembrado */ }
})();

// ---------- Utilidades ----------
async function muralRpc(name, args){
  const { data, error } = await supabaseClient.rpc(name, args || {});
  if (error){
    console.error(`Erro em ${name}:`, error);
    // 094: turma com aula registrada não se apaga (o histórico de aulas fica).
    if (name === 'mural_delete_classroom' && error.code === '23503') return { error: 'has_class_logs' };
    return { error: 'generic' };
  }
  return data && typeof data === 'object' ? data : { error: 'generic' };
}

function muralErrorText(code){
  const known = ['not_authorized', 'not_member', 'empty', 'too_long', 'daily_limit', 'invalid_attachments', 'invalid_name',
    'classroom_limit', 'not_found', 'no_teacher', 'upload', 'invalid_code', 'student_has_teacher', 'invalid_target', 'has_class_logs'];
  return t(`mural.err.${known.includes(code) ? code : 'generic'}`);
}

function muralAvatarHTML(person, cls){
  const name = person?.name || person?.username || '?';
  return person?.avatar
    ? `<img class="${cls || 'mural-avatar'}" src="${escapeHTML(person.avatar)}" alt="">`
    : `<span class="${cls || 'mural-avatar'}" style="background:${avatarColor(person?.id || name)};" aria-hidden="true">${escapeHTML(avatarInitials(name))}</span>`;
}

function muralCountHTML(n){
  return n > 0 ? `<span class="mural-count" aria-label="${escapeHTML(tp('mural.newCount', n))}">${n > 99 ? '99+' : n}</span>` : '';
}

function muralTimeLabel(iso){
  const d = new Date(iso);
  if (Date.now() - d.getTime() < 7 * 86400000 && typeof notificationTimeAgoLabel === 'function') return notificationTimeAgoLabel(iso);
  return fmtDate(d, { day: 'numeric', month: 'short', year: 'numeric' });
}

// Texto do usuário: escapa tudo e só depois transforma URLs em link.
function muralBodyHTML(text){
  return escapeHTML(text || '').replace(/https?:\/\/[^\s<]+[^\s<.,;:!?)]/g, (u) => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`);
}

function muralFileSize(n){
  return n >= 1048576 ? `${(n / 1048576).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
}

function muralSafeName(name){
  const base = String(name || 'arquivo').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
  return (base || 'arquivo').slice(-80);
}

function muralLangWord(lang){
  return typeof tinviteLangWord === 'function' ? tinviteLangWord(lang) : lang;
}

// ---------- Lista e "+N" ----------
async function muralLoadList(){
  if (typeof CURRENT_USER === 'undefined' || !CURRENT_USER) { MURAL_STATE.list = null; return null; }
  const data = await muralRpc('mural_list', { p_lang: APP_KEY });
  MURAL_STATE.list = data.error ? null : data;
  return MURAL_STATE.list;
}

function muralStudentUnread(list){
  const s = list?.as_student;
  if (!s) return 0;
  return (s.individual_unread || 0) + (s.classrooms || []).reduce((a, c) => a + (c.unread || 0), 0);
}

function muralTeacherUnread(list){
  const tch = list?.as_teacher;
  if (!tch) return 0;
  return (tch.classrooms || []).reduce((a, c) => a + (c.unread || 0), 0) + (tch.roster || []).reduce((a, s) => a + (s.unread || 0), 0);
}

function muralSetPill(el, n, labelKey){
  if (!el) return;
  let pill = el.querySelector(':scope > .mural-count');
  if (n > 0){
    if (!pill){ pill = document.createElement('span'); pill.className = 'mural-count'; el.appendChild(pill); }
    pill.textContent = n > 99 ? '99+' : String(n);
    pill.setAttribute('aria-label', tp(labelKey || 'mural.newCount', n));
  } else if (pill) pill.remove();
}

// "+N" do aluno: no item Aluno (barra lateral e menu Mais), no botão Mais do celular e na aba Mural do Aluno.
// O Perfil não mostra mais o número (decisão da autora, 2026-10-13). Quem mostra/esconde o item Aluno é
// applyStudentNavVisibility (shared/teacher-panel.js).
// "Revisar" do aviso de aula só aparece com cartão das aulas para hoje: sem isso levava à tela "Nenhum cartão das
// aulas para hoje" (decisão da autora, 2026-12-04). Sem a função (fora do app), mantém o botão.
function muralClassReviewDueNow(){
  try { return typeof classReviewTodayCount !== 'function' || classReviewTodayCount() > 0; } catch (e) { return true; }
}

function muralApplyBadges(){
  const list = MURAL_STATE.list;
  const sN = muralStudentUnread(list);
  const tN = muralTeacherUnread(list);
  // Aluno (2026-10-14): o item soma tudo; dentro, Mural = mensagens novas e Revisão = cartões para hoje.
  const rN = typeof classReviewTodayCount === 'function' ? classReviewTodayCount() : 0;
  document.querySelectorAll('#student-panel-btn, .student-only-nav[data-tab="student-panel"]').forEach(el => muralSetPill(el, sN + rN, 'studentPanel.newCount'));
  document.querySelectorAll('[data-student-section="mural"]').forEach(el => muralSetPill(el, sN));
  document.querySelectorAll('[data-student-section="revisao"]').forEach(el => muralSetPill(el, rN, 'studentPanel.review.dueCount'));
  muralSetPill(document.getElementById('mais-btn'), sN + rN, 'studentPanel.newCount');
  document.querySelectorAll('#teacher-panel-btn, .teacher-only-nav[data-tab="teacher-panel"], [data-teacher-section="mural"]').forEach(el => muralSetPill(el, tN));
  if (typeof applyStudentNavVisibility === 'function') applyStudentNavVisibility();
}

async function refreshMuralBadges(){
  await muralLoadList();
  muralApplyBadges();
}

function scheduleMuralBadgeRefresh(){
  clearInterval(MURAL_STATE.badgeTimer);
  MURAL_STATE.badgeTimer = setInterval(() => { if (document.visibilityState === 'visible') refreshMuralBadges(); }, 180000);
}

// ---------- Arquivos ----------
async function muralPrepareFile(file){
  if (!MURAL_TYPES.includes(file.type)) return { error: t('mural.file.badType', { name: file.name }) };
  if (file.type !== 'application/pdf'){
    // Foto de celular: reduz para no máximo 1600 px e JPEG antes de subir (fica com centenas de KB).
    try {
      const bmp = await createImageBitmap(file);
      const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(bmp.width * scale); canvas.height = Math.round(bmp.height * scale);
      canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise(res => canvas.toBlob(res, 'image/jpeg', 0.82));
      if (blob && blob.size < file.size){
        return { blob, name: file.name.replace(/\.[^.]+$/, '') + '.jpg', type: 'image/jpeg', size: blob.size };
      }
    } catch (e) { /* navegador sem createImageBitmap: sobe o original */ }
  }
  if (file.size > MURAL_MAX_BYTES) return { error: t('mural.file.tooBig', { name: file.name }) };
  return { blob: file, name: file.name, type: file.type, size: file.size };
}

async function muralUploadFiles(files, teacherId){
  const done = [];
  for (const f of files){
    const rand = Math.random().toString(36).slice(2, 8);
    const path = `${teacherId}/${CURRENT_USER.id}/${Date.now().toString(36)}-${rand}-${muralSafeName(f.name)}`;
    const { error } = await supabaseClient.storage.from('mural').upload(path, f.blob, { contentType: f.type, upsert: false });
    if (error){
      console.error('Erro ao enviar anexo do mural:', error);
      await muralRemoveFiles(done.map(d => d.path));
      return null;
    }
    done.push({ path, name: String(f.name).slice(0, 200), type: f.type, size: f.size });
  }
  return done;
}

async function muralRemoveFiles(paths){
  const list = (paths || []).filter(Boolean);
  if (!list.length) return;
  const { error } = await supabaseClient.storage.from('mural').remove(list);
  if (error) console.error('Erro ao apagar anexos do mural:', error);
}

async function muralFillSignedUrls(root){
  const nodes = [...root.querySelectorAll('[data-mural-path]')];
  const paths = [...new Set(nodes.map(n => n.dataset.muralPath))];
  if (!paths.length) return;
  const { data, error } = await supabaseClient.storage.from('mural').createSignedUrls(paths, 3600);
  if (error || !Array.isArray(data)){ if (error) console.error('Erro ao abrir anexos do mural:', error); return; }
  const byPath = new Map(data.filter(d => d && d.signedUrl).map(d => [d.path, d.signedUrl]));
  nodes.forEach(n => {
    const url = byPath.get(n.dataset.muralPath);
    if (!url) return;
    if (n.tagName === 'IMG') n.src = url; else n.href = url;
  });
}

// ---------- Post, comentários e escrever ----------
function muralAttachmentsHTML(list){
  if (!list || !list.length) return '';
  return `<div class="mural-files">${list.map(a => a.type === 'application/pdf'
    ? `<a class="mural-file" data-mural-path="${escapeHTML(a.path)}" target="_blank" rel="noopener">
         <span aria-hidden="true">📄</span><span class="mural-file-name">${escapeHTML(a.name)}</span>
         <span class="mural-file-size">${muralFileSize(a.size)}</span></a>`
    : `<a class="mural-file-img" data-mural-path="${escapeHTML(a.path)}" target="_blank" rel="noopener" aria-label="${escapeHTML(a.name)}">
         <img data-mural-path="${escapeHTML(a.path)}" alt="${escapeHTML(a.name)}" loading="lazy"></a>`).join('')}</div>`
}

function muralCommentHTML(c){
  return `
    <li class="mural-comment" data-comment-id="${c.id}">
      ${muralAvatarHTML(c.author, 'mural-avatar mural-avatar-sm')}
      <div class="mural-comment-main">
        <div class="mural-comment-head">
          <span class="mural-author">${escapeHTML(c.author?.name || '')}</span>
          ${c.by_teacher ? `<span class="mural-tag">${t('mural.teacherTag')}</span>` : ''}
          <span class="mural-meta">${escapeHTML(muralTimeLabel(c.created_at))}</span>
          ${c.can_delete ? `<button type="button" class="mural-icon-btn" data-mural-del-comment="${c.id}" aria-label="${escapeHTML(t('mural.delete'))}" title="${escapeHTML(t('mural.delete'))}">✕</button>` : ''}
        </div>
        <p class="mural-comment-body">${muralBodyHTML(c.body)}</p>
      </div>
    </li>`;
}

function muralPostHTML(p, ctx){
  if (p.kind === 'lesson' || p.kind === 'material') return muralAutoPostHTML(p, ctx);
  return `
    <article class="mural-post${p.by_teacher ? ' is-teacher' : ''}" data-post-id="${p.id}">
      <header class="mural-post-head">
        ${muralAvatarHTML(p.author)}
        <div class="mural-post-who">
          <span class="mural-author">${escapeHTML(p.author?.name || '')}</span>
          ${p.by_teacher ? `<span class="mural-tag">${t('mural.teacherTag')}</span>` : ''}
          <span class="mural-meta">${escapeHTML(muralTimeLabel(p.created_at))}${p.edited_at ? ` · ${t('mural.edited')}` : ''}</span>
        </div>
        <div class="mural-post-actions">
          ${p.can_edit ? `<button type="button" class="mural-text-btn" data-mural-edit="${p.id}">${t('mural.edit')}</button>` : ''}
          ${p.can_delete ? `<button type="button" class="mural-text-btn is-danger" data-mural-del-post="${p.id}">${t('mural.delete')}</button>` : ''}
        </div>
      </header>
      ${p.target ? `<p class="mural-post-target">${escapeHTML(t('mural.onlyFor', { name: p.target.name }))}</p>` : ''}
      <div class="mural-post-content">
        ${p.body ? `<p class="mural-post-body">${muralBodyHTML(p.body)}</p>` : ''}
        ${muralAttachmentsHTML(p.attachments)}
      </div>
      <ul class="mural-comments">${(p.comments || []).map(muralCommentHTML).join('')}</ul>
      <form class="mural-comment-form" data-mural-comment-form="${p.id}">
        <label class="sr-only" for="mural-c-${p.id}">${t('mural.comment.label')}</label>
        <input id="mural-c-${p.id}" class="profile-edit-input" maxlength="2000" autocomplete="off" placeholder="${escapeHTML(t('mural.comment.placeholder'))}">
        <button type="submit" class="btn btn-secondary mural-small-btn">${t('mural.comment.send')}</button>
      </form>
    </article>`;
}

// ctx: { role: 'teacher'|'student', classroomId, studentId, members: [{id,name}] }
function muralComposerHTML(ctx){
  const target = ctx.role === 'teacher' && ctx.classroomId && (ctx.members || []).length ? `
    <label class="mural-target-wrap"><span>${t('mural.composer.toLabel')}</span>
      <select class="profile-edit-input mural-target">
        <option value="">${t('mural.composer.toAll')}</option>
        ${ctx.members.map(m => `<option value="${escapeHTML(m.id)}">${escapeHTML(t('mural.composer.toOne', { name: m.name }))}</option>`).join('')}
      </select></label>` : '';
  return `
    <form class="mural-composer">
      <label class="sr-only" for="mural-composer-text-${ctx.role}">${t('mural.composer.label')}</label>
      <textarea id="mural-composer-text-${ctx.role}" class="profile-edit-input mural-composer-text" maxlength="5000" rows="3"
        placeholder="${escapeHTML(t(ctx.role === 'teacher' ? 'mural.composer.placeholderTeacher' : 'mural.composer.placeholderStudent'))}"></textarea>
      <ul class="mural-composer-files"></ul>
      <div class="mural-composer-bar">
        <label class="btn tinv-ghost mural-small-btn mural-attach">${t('mural.composer.attach')}
          <input type="file" class="mural-file-input" multiple accept=".pdf,application/pdf,image/jpeg,image/png,image/webp" hidden></label>
        ${target}
        <button type="submit" class="btn btn-primary mural-small-btn mural-publish">${t('mural.composer.publish')}</button>
      </div>
      <p class="mural-composer-hint">${t('mural.composer.attachHint')}</p>
      <p class="profile-edit-error mural-composer-error" role="alert"></p>
    </form>`;
}

function muralRenderComposerFiles(form){
  const ul = form.querySelector('.mural-composer-files');
  const files = MURAL_STATE.files.get(form) || [];
  ul.innerHTML = files.map((f, i) => `
    <li class="mural-composer-file"><span aria-hidden="true">${f.type === 'application/pdf' ? '📄' : '🖼️'}</span>
      <span class="mural-file-name">${escapeHTML(f.name)}</span><span class="mural-file-size">${muralFileSize(f.size)}</span>
      <button type="button" class="mural-icon-btn" data-mural-unfile="${i}" aria-label="${escapeHTML(t('mural.composer.removeFile', { name: f.name }))}">✕</button></li>`).join('');
  ul.querySelectorAll('[data-mural-unfile]').forEach(b => b.addEventListener('click', () => {
    files.splice(Number(b.dataset.muralUnfile), 1);
    muralRenderComposerFiles(form);
  }));
}

function wireMuralComposer(form, ctx, teacherId, reload){
  MURAL_STATE.files.set(form, []);
  const err = form.querySelector('.mural-composer-error');
  form.querySelector('.mural-file-input').addEventListener('change', async (e) => {
    err.textContent = '';
    const files = MURAL_STATE.files.get(form);
    for (const file of [...e.target.files]){
      if (files.length >= MURAL_MAX_FILES){ err.textContent = t('mural.file.tooMany'); break; }
      const prepared = await muralPrepareFile(file);
      if (prepared.error){ err.textContent = prepared.error; continue; }
      files.push(prepared);
    }
    e.target.value = '';
    muralRenderComposerFiles(form);
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    err.textContent = '';
    const text = form.querySelector('.mural-composer-text');
    const body = text.value.trim();
    const files = MURAL_STATE.files.get(form) || [];
    if (!body && !files.length){ err.textContent = muralErrorText('empty'); return; }
    const btn = form.querySelector('.mural-publish');
    btn.disabled = true; btn.textContent = t('mural.composer.sending');
    const finish = () => { btn.disabled = false; btn.textContent = t('mural.composer.publish'); };
    const uploaded = files.length ? await muralUploadFiles(files, teacherId) : [];
    if (!uploaded){ err.textContent = muralErrorText('upload'); finish(); return; }
    const target = form.querySelector('.mural-target')?.value || null;
    const res = await muralRpc('mural_create_post', {
      p_lang: APP_KEY, p_classroom_id: ctx.classroomId || null,
      p_student_id: ctx.role === 'teacher' ? (ctx.classroomId ? target : ctx.studentId) : null,
      p_body: body, p_attachments: uploaded,
    });
    if (res.error){ await muralRemoveFiles(uploaded.map(u => u.path)); err.textContent = muralErrorText(res.error); finish(); return; }
    text.value = '';
    const targetSel = form.querySelector('.mural-target');
    if (targetSel) targetSel.value = '';  // o próximo recado volta a ser para a turma toda
    MURAL_STATE.files.set(form, []);
    muralRenderComposerFiles(form);
    finish();
    reload();
  });
}

// opts.antes (de movListaAntes, só depois de publicar um recado): a lista antiga fica à vista enquanto carrega e, ao chegar,
// os recados que já estavam deslizam para dar lugar ao novo, que desce no topo (autora, 2026-12-24, opção A da prévia).
async function renderMuralFeed(board, ctx, opts){
  const feed = board.querySelector('.mural-feed');
  const antes = opts && opts.antes;
  if (!antes) feed.innerHTML = loadingHTML(t('loading.mural'));
  const data = await muralRpc('mural_feed', { p_lang: APP_KEY, p_classroom_id: ctx.classroomId || null, p_student_id: ctx.role === 'teacher' ? (ctx.studentId || null) : null });
  if (data.error){ feed.innerHTML = `<p class="profile-empty-note">${escapeHTML(muralErrorText(data.error))}</p>`; return; }
  const posts = Array.isArray(data.posts) ? data.posts : [];
  feed.innerHTML = posts.length ? posts.map(p => muralPostHTML(p, ctx)).join('') : `<p class="profile-empty-note">${t('mural.empty')}</p>`;
  if (antes && typeof movListaDepois === 'function') movListaDepois(feed, '.mural-post', 'data-post-id', antes, 'mov-item-novo');
  const reload = () => renderMuralFeed(board, ctx);
  if (data.is_teacher && data.classroom) MURAL_STATE.teacher.covers[data.classroom.id] = data.classroom.cover_color || null;
  const coverSlot = board.querySelector('.mc-cover-slot');
  if (coverSlot){ coverSlot.innerHTML = muralCoverHTML(ctx, data); muralFillCoverPhoto(coverSlot); wireMuralCover(coverSlot, ctx, data, reload); }
  const side = board.querySelector('.mc-side');
  if (side && !side.dataset.loaded){
    side.dataset.loaded = '1';
    side.innerHTML = loadingHTML(t('loading.muralSide'));
    muralSideHTML(ctx, data).then(html => {
      side.innerHTML = html;
      side.querySelectorAll('[data-mural-open-lesson]').forEach(b => b.addEventListener('click', () => muralOpenLesson(ctx)));
      if (data.is_teacher) wireMuralSide(side, ctx);
      side.querySelector('[data-mural-review]')?.addEventListener('click', () => { if (typeof startClassReviewSession === 'function') startClassReviewSession(); });
    }).catch(e => { console.error('Erro na coluna do mural:', e); side.innerHTML = ''; });
  }
  feed.querySelectorAll('[data-mural-open-lesson]').forEach(b => b.addEventListener('click', () => muralOpenLesson(ctx)));
  feed.querySelectorAll('[data-mural-open-material]').forEach(b => b.addEventListener('click', () => muralOpenMaterial(ctx)));
  feed.querySelectorAll('[data-mural-review]').forEach(b => b.addEventListener('click', () => { if (typeof startClassReviewSession === 'function') startClassReviewSession(); }));
  feed.querySelectorAll('[data-mural-comment-form]').forEach(form => form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = form.querySelector('input');
    const body = input.value.trim();
    if (!body) return;
    const btn = form.querySelector('button'); btn.disabled = true;
    const res = await muralRpc('mural_add_comment', { p_post_id: Number(form.dataset.muralCommentForm), p_body: body });
    btn.disabled = false;
    if (res.error){ showToast(muralErrorText(res.error)); return; }
    reload();
  }));
  feed.querySelectorAll('[data-mural-del-comment]').forEach(b => b.addEventListener('click', async () => {
    if (!confirm(t('mural.deleteCommentConfirm'))) return;
    const res = await muralRpc('mural_delete_comment', { p_comment_id: Number(b.dataset.muralDelComment) });
    if (res.error){ showToast(muralErrorText(res.error)); return; }
    reload();
  }));
  feed.querySelectorAll('[data-mural-del-post]').forEach(b => b.addEventListener('click', async () => {
    if (!confirm(t('mural.deletePostConfirm'))) return;
    const res = await muralRpc('mural_delete_post', { p_post_id: Number(b.dataset.muralDelPost) });
    if (res.error){ showToast(muralErrorText(res.error)); return; }
    await muralRemoveFiles(res.removed_paths);
    reload();
  }));
  feed.querySelectorAll('[data-mural-edit]').forEach(b => b.addEventListener('click', () => {
    const post = posts.find(p => String(p.id) === b.dataset.muralEdit);
    if (post) openMuralEdit(feed.querySelector(`[data-post-id="${post.id}"]`), post, reload);
  }));
  muralFillSignedUrls(feed);
  refreshMuralBadges();
}

function openMuralEdit(article, post, reload){
  const content = article.querySelector('.mural-post-content');
  const keep = new Set((post.attachments || []).map(a => a.path));
  content.innerHTML = `
    <form class="mural-edit-form">
      <label class="sr-only" for="mural-edit-${post.id}">${t('mural.edit')}</label>
      <textarea id="mural-edit-${post.id}" class="profile-edit-input mural-composer-text" maxlength="5000" rows="4">${escapeHTML(post.body || '')}</textarea>
      <ul class="mural-composer-files">${(post.attachments || []).map(a => `
        <li class="mural-composer-file"><span aria-hidden="true">${a.type === 'application/pdf' ? '📄' : '🖼️'}</span>
          <span class="mural-file-name">${escapeHTML(a.name)}</span>
          <button type="button" class="mural-icon-btn" data-mural-drop="${escapeHTML(a.path)}" aria-label="${escapeHTML(t('mural.composer.removeFile', { name: a.name }))}">✕</button></li>`).join('')}</ul>
      <div class="mural-composer-bar">
        <button type="button" class="btn tinv-ghost mural-small-btn" data-mural-edit-cancel>${t('mural.cancel')}</button>
        <button type="submit" class="btn btn-primary mural-small-btn">${t('mural.save')}</button>
      </div>
      <p class="profile-edit-error" role="alert"></p>
    </form>`;
  const form = content.querySelector('form');
  form.querySelectorAll('[data-mural-drop]').forEach(b => b.addEventListener('click', () => { keep.delete(b.dataset.muralDrop); b.closest('li').remove(); }));
  form.querySelector('[data-mural-edit-cancel]').addEventListener('click', reload);
  form.querySelector('textarea').focus();
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const res = await muralRpc('mural_update_post', { p_post_id: post.id, p_body: form.querySelector('textarea').value,
      p_attachments: (post.attachments || []).filter(a => keep.has(a.path)) });
    if (res.error){ form.querySelector('.profile-edit-error').textContent = muralErrorText(res.error); return; }
    await muralRemoveFiles(res.removed_paths);
    reload();
  });
}

// ---------- Professora ----------
function muralChipHTML(attrs, label, unread, active, avatar){
  return `<button type="button" class="mural-chip${active ? ' is-active' : ''}" ${attrs} aria-pressed="${active ? 'true' : 'false'}">
    ${avatar || ''}<span class="mural-chip-label">${escapeHTML(label)}</span>${muralCountHTML(unread)}</button>`;
}

// ---------- Mural estilo Classroom (121; decisões da autora, 2026-10-26 a 29) ----------
// Capa (cor do site, outra cor ou foto: só a professora troca, só em turma), coluna ao lado (próximas aulas; aluno: revisão
// de hoje), caixa de escrever fechada e avisos automáticos de aula e material (kind 'lesson' / 'material', texto ao vivo).
const MURAL_COVER_COLORS = ['#2879B3', '#A83226', '#2F6B50', '#6B3FA0', '#9A4A12', '#2E3A59', '#8A2E5C'];

function muralIsoToday(){
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function muralLessonWhen(log){
  if (typeof myClassLogWhen === 'function') return myClassLogWhen(log).label;
  return String(log.class_date || '') + (log.start_time ? ` · ${String(log.start_time).slice(0, 5)}` : '');
}

function muralSafeLink(url){ return /^https?:\/\//i.test(String(url || '')) ? String(url) : ''; }

// Aviso automático (aula registrada / material novo): linha com ícone; o texto vem da aula ou do material.
function muralAutoPostHTML(p, ctx){
  const ref = p.ref || {};
  const who = escapeHTML(p.author?.name || '');
  let icon, head, title, meta, open, bank = '';
  if (p.kind === 'lesson'){
    icon = '📅';
    head = t('mural.auto.lesson', { name: who });
    title = escapeHTML(ref.topic || ref.homework || '');
    meta = [escapeHTML(muralLessonWhen(ref)), ref.homework && ref.topic ? escapeHTML(t('mural.auto.homework', { hw: ref.homework })) : ''].filter(Boolean).join(' · ');
    open = `<button type="button" class="mural-text-btn mc-auto-open" data-mural-open-lesson>${t('mural.auto.openLesson')}</button>`;
    // Cartões do Banco que saíram desta aula (122, contagem ao vivo): o aluno ganha o botão Revisar; a professora vê só o número.
    const nCards = Number(ref.bank_cards) || 0;
    if (nCards > 0){
      bank = ctx?.role === 'teacher'
        ? `<p class="mural-meta mc-auto-bank"><span>🗂️ ${escapeHTML(tp('mural.auto.bankCardsTeacher', nCards, { n: nCards }))}</span></p>`
        : `<p class="mc-auto-bank"><span>🗂️ ${escapeHTML(tp('mural.auto.bankCards', nCards, { n: nCards }))}</span>
             ${muralClassReviewDueNow() ? `<button type="button" class="mural-text-btn mc-auto-open" data-mural-review>${t('mural.auto.reviewNow')}</button>` : ''}</p>`;
    }
  } else {
    icon = '📎';
    head = t('mural.auto.material', { name: who });
    title = escapeHTML(ref.title || '');
    meta = escapeHTML(muralTimeLabel(p.created_at));
    const link = muralSafeLink(ref.link_url);
    open = link
      ? `<a class="mural-text-btn mc-auto-open" href="${escapeHTML(link)}" target="_blank" rel="noopener">${t('mural.auto.openMaterial')}</a>`
      : `<button type="button" class="mural-text-btn mc-auto-open" data-mural-open-material>${t('mural.auto.openMaterial')}</button>`;
  }
  return `
    <article class="mural-post mc-auto mc-auto-${p.kind}" data-post-id="${p.id}">
      <div class="mc-auto-row">
        <span class="mc-auto-ico" aria-hidden="true">${icon}</span>
        <div class="mc-auto-text">
          <p class="mc-auto-title"><strong>${head}</strong> ${title}</p>
          ${meta ? `<p class="mural-meta">${meta}</p>` : ''}
          ${bank}
        </div>
        <div class="mural-post-actions">${open}
          ${p.can_delete ? `<button type="button" class="mural-text-btn is-danger" data-mural-del-post="${p.id}">${t('mural.delete')}</button>` : ''}</div>
      </div>
      <ul class="mural-comments">${(p.comments || []).map(muralCommentHTML).join('')}</ul>
      <form class="mural-comment-form" data-mural-comment-form="${p.id}">
        <label class="sr-only" for="mural-c-${p.id}">${t('mural.comment.label')}</label>
        <input id="mural-c-${p.id}" class="profile-edit-input" maxlength="2000" autocomplete="off" placeholder="${escapeHTML(t('mural.comment.placeholder'))}">
        <button type="submit" class="btn btn-secondary mural-small-btn">${t('mural.comment.send')}</button>
      </form>
    </article>`;
}

// Capa: turma = nome da turma; mural individual = nome do aluno (professora) ou "Com {professora}" (aluno).
function muralCoverHTML(ctx, data){
  const c = data.classroom;
  const isTeacher = !!data.is_teacher;
  const lang = escapeHTML(muralLangWord(APP_KEY));
  let title, sub;
  if (c){
    title = isTeacher
      ? `<button type="button" class="mc-cover-name" data-mural-rename aria-label="${escapeHTML(t('mural.cover.renameAria', { name: c.name }))}" title="${escapeHTML(t('mural.cover.rename'))}">${escapeHTML(c.name)}<span class="mc-cover-pencil" aria-hidden="true">✏️</span></button>`
      : escapeHTML(c.name);
    const n = (ctx.members || []).length;
    sub = isTeacher ? `${lang} · ${escapeHTML(tp('mural.cover.members', n, { n }))}` : `${lang} · ${escapeHTML(t('mural.cover.with', { name: data.teacher?.name || '' }))}`;
  } else if (isTeacher){
    title = escapeHTML(data.student?.name || '');
    sub = `${lang} · ${escapeHTML(t('mural.cover.individual'))}`;
  } else {
    title = escapeHTML(t('mural.individualChip', { name: data.teacher?.name || '' }));
    sub = `${lang} · ${escapeHTML(t('mural.cover.individualStudent'))}`;
  }
  const color = c && c.cover_color ? ` style="background-color:${escapeHTML(c.cover_color)};"` : '';
  const photo = c && c.cover_path ? ` data-mural-cover-path="${escapeHTML(c.cover_path)}"` : '';
  const edit = isTeacher && c ? `
    <button type="button" class="mc-cover-edit" data-mural-cover-edit aria-expanded="false">🖼️ ${t('mural.cover.change')}</button>` : '';
  return `
    <div class="mc-cover${c && c.cover_path ? ' has-photo' : ''}"${color}${photo}>
      <div class="mc-cover-text"><h3 class="mc-cover-title">${title}</h3><p class="mc-cover-sub">${sub}</p></div>
      ${edit}
    </div>
    ${isTeacher && c ? `
    <div class="mc-cover-editor" hidden>
      <p class="panel-h">${t('mural.cover.title')}</p>
      <div class="mc-swatches" role="group" aria-label="${escapeHTML(t('mural.cover.colors'))}">
        <button type="button" class="mc-swatch mc-swatch-site${!c.cover_color ? ' is-active' : ''}" data-mural-cover-color="" aria-label="${escapeHTML(t('mural.cover.siteColor'))}" title="${escapeHTML(t('mural.cover.siteColor'))}"></button>
        ${MURAL_COVER_COLORS.map((hex, i) => `<button type="button" class="mc-swatch${c.cover_color === hex ? ' is-active' : ''}" style="background:${hex};" data-mural-cover-color="${hex}" aria-label="${escapeHTML(t('mural.cover.colorN', { n: i + 1 }))}"></button>`).join('')}
      </div>
      <div class="mc-cover-actions">
        <label class="btn btn-secondary mural-small-btn">${t('mural.cover.upload')}
          <input type="file" data-mural-cover-file accept="image/jpeg,image/png,image/webp" hidden></label>
        ${c.cover_path ? `<button type="button" class="btn tinv-ghost mural-small-btn" data-mural-cover-nophoto>${t('mural.cover.removePhoto')}</button>` : ''}
      </div>
      <p class="mural-composer-hint">${t('mural.cover.hint')}</p>
    </div>` : ''}`;
}

async function muralFillCoverPhoto(slot){
  const el = slot.querySelector('[data-mural-cover-path]');
  if (!el) return;
  const { data, error } = await supabaseClient.storage.from('mural').createSignedUrl(el.dataset.muralCoverPath, 3600);
  if (error || !data?.signedUrl){ if (error) console.error('Erro ao abrir a capa:', error); return; }
  el.style.backgroundImage = `url("${data.signedUrl.replace(/"/g, '%22')}")`;
}

function wireMuralCover(slot, ctx, data, reload){
  const c = data.classroom;
  if (!data.is_teacher || !c) return;
  wireMuralRename(slot, c);
  const btn = slot.querySelector('[data-mural-cover-edit]');
  const box = slot.querySelector('.mc-cover-editor');
  btn?.addEventListener('click', () => { box.hidden = !box.hidden; btn.setAttribute('aria-expanded', String(!box.hidden)); });
  const save = async (color, path) => {
    const res = await muralRpc('mural_set_cover', { p_id: c.id, p_color: color, p_path: path });
    if (res.error){ showToast(muralErrorText(res.error)); return false; }
    if (res.old_path && res.old_path !== path) await muralRemoveFiles([res.old_path]);
    showToast(t('mural.cover.saved'));
    reload();
    return true;
  };
  slot.querySelectorAll('[data-mural-cover-color]').forEach(b => b.addEventListener('click', () => save(b.dataset.muralCoverColor || null, c.cover_path || null)));
  slot.querySelector('[data-mural-cover-nophoto]')?.addEventListener('click', () => save(c.cover_color || null, null));
  slot.querySelector('[data-mural-cover-file]')?.addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)){ showToast(t('mural.cover.badFile')); return; }
    const prepared = await muralPrepareFile(file);
    if (prepared.error){ showToast(prepared.error); return; }
    const me = CURRENT_USER.id;
    const path = `${me}/${me}/capa-${c.id}-${Date.now()}.${prepared.type === 'image/png' ? 'png' : prepared.type === 'image/webp' ? 'webp' : 'jpg'}`;
    const { error } = await supabaseClient.storage.from('mural').upload(path, prepared.blob, { contentType: prepared.type, upsert: false });
    if (error){ console.error('Erro ao enviar a capa:', error); showToast(muralErrorText('upload')); return; }
    if (!(await save(c.cover_color || null, path))) await muralRemoveFiles([path]);
  });
}

// Nome da turma direto na capa (só a professora): toca no nome, edita, Enter/Salvar grava e Esc cancela.
function wireMuralRename(slot, c){
  const btn = slot.querySelector('[data-mural-rename]');
  if (!btn) return;
  const h = btn.closest('.mc-cover-title');
  btn.addEventListener('click', () => {
    const keep = h.innerHTML;
    h.innerHTML = `
      <form class="mc-rename-form">
        <label class="sr-only" for="mc-rename-${c.id}">${t('mural.cover.rename')}</label>
        <input id="mc-rename-${c.id}" class="mc-rename-input" maxlength="60" autocomplete="off" value="${escapeHTML(c.name)}">
        <button type="submit" class="mc-rename-btn">${t('mural.save')}</button>
        <button type="button" class="mc-rename-btn mc-rename-cancel" data-mural-rename-cancel>${t('mural.cancel')}</button>
      </form>`;
    const form = h.querySelector('form');
    const input = form.querySelector('input');
    const cancel = () => { h.innerHTML = keep; wireMuralRename(slot, c); h.querySelector('[data-mural-rename]')?.focus(); };
    input.focus(); input.select();
    input.addEventListener('keydown', (e) => { if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); cancel(); } });
    form.querySelector('[data-mural-rename-cancel]').addEventListener('click', cancel);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = input.value.trim();
      if (name === c.name){ cancel(); return; }
      const res = await muralRpc('mural_save_classroom', { p_lang: APP_KEY, p_id: c.id, p_name: input.value });
      if (res.error){ showToast(muralErrorText(res.error)); input.focus(); return; }
      showToast(t('mural.manage.saved'));
      renderTeacherMuralSection();
    });
  });
}

// Coluna ao lado: próximas aulas (professora: desta turma/aluno; aluno: as suas) e, para o aluno, a revisão de hoje.
// Professora (redesenho de 2026-11-30, sem a aba Pessoas): turma ganha as caixas Pessoas (menu de múltipla escolha) e
// Link da turma (com Apagar turma no fim); mural individual ganha a caixa curta do aluno (turmas + ficha).
// ---------- Links da aula (166/167): Meet da turma e do aluno individual, caderno do Banco ----------
// Só aceita https (o banco também confere). Falha de rede = sem links, o mural continua.
function muralSafeHttps(u){ return typeof u === 'string' && /^https:\/\/[^\s<>"']+$/.test(u) ? u : ''; }
async function muralTeacherClassLinks(){
  try {
    const res = await muralRpc('teacher_class_links', { p_lang: APP_KEY });
    if (!res || res.error) return {};
    (res.classrooms || []).forEach(c => { c.meet_url = muralSafeHttps(c.meet_url); });
    (res.students || []).forEach(x => { x.meet_url = muralSafeHttps(x.meet_url); x.notebook_url = muralSafeHttps(x.notebook_url); });
    return res;
  } catch (e) { return {}; }
}
async function muralMyClassLinks(){
  try {
    const res = await muralRpc('my_class_links', { p_lang: APP_KEY });
    if (!res || res.error) return {};
    res.meet_url = muralSafeHttps(res.meet_url); res.notebook_url = muralSafeHttps(res.notebook_url);
    (res.classrooms || []).forEach(c => { c.meet_url = muralSafeHttps(c.meet_url); });
    return res;
  } catch (e) { return {}; }
}
// Campo do Meet (só a professora): turma ('classroom', id da turma) ou aluno individual ('student', id do aluno).
function muralMeetFormHTML(kind, id, url){
  return `
      <form class="mc-meet-form" data-mural-meet-form="${kind}" data-id="${escapeHTML(String(id))}" novalidate>
        <label class="mc-card-title" for="mc-meet-${kind}-${escapeHTML(String(id))}">${t('mural.meet.label')}</label>
        <div class="mc-meet-row">
          <input id="mc-meet-${kind}-${escapeHTML(String(id))}" class="profile-edit-input" type="url" inputmode="url" autocomplete="off" placeholder="https://meet.google.com/..." value="${escapeHTML(url || '')}">
          <button type="submit" class="btn btn-secondary mural-small-btn">${t('mural.meet.save')}</button>
        </div>
        ${url ? `<a class="mural-text-btn mc-card-link" href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer">${t('mural.links.meet')}</a>` : ''}
      </form>`;
}
function wireMuralMeetForms(side){
  side.querySelectorAll('[data-mural-meet-form]').forEach(f => f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const val = f.querySelector('input').value.trim();
    if (val && !/^https:\/\//.test(val)){ showToast(t('mural.meet.invalid')); return; }
    const res = f.dataset.muralMeetForm === 'classroom'
      ? await muralRpc('mural_set_classroom_meet', { p_id: Number(f.dataset.id), p_url: val })
      : await muralRpc('teacher_set_student_meet', { p_student: f.dataset.id, p_lang: APP_KEY, p_url: val });
    if (!res || res.error){ showToast(res && res.error === 'invalid_url' ? t('mural.meet.invalid') : muralErrorText(res && res.error)); return; }
    showToast(t('mural.meet.saved'));
  }));
}

async function muralSideHTML(ctx, data){
  const parts = [];
  let next = [];
  const today = muralIsoToday();
  if (data.is_teacher){
    let q = supabaseClient.from('teacher_class_logs').select('id, class_date, start_time, time_zone, topic')
      .eq('teacher_id', CURRENT_USER.id).eq('language_app_key', APP_KEY).gte('class_date', today);
    q = ctx.classroomId ? q.eq('classroom_id', ctx.classroomId) : q.eq('student_id', ctx.studentId);
    const { data: rows, error } = await q.order('class_date').order('start_time', { nullsFirst: false }).limit(3);
    if (!error && Array.isArray(rows)) next = rows;
  } else if (typeof fetchMyClassLogs === 'function'){
    const rows = await fetchMyClassLogs(APP_KEY);
    next = rows.filter(r => String(r.class_date) >= today)
      .sort((a, b) => (String(a.class_date) + (a.start_time || '')).localeCompare(String(b.class_date) + (b.start_time || ''))).slice(0, 2);
  }
  parts.push(`
    <section class="mc-card">
      <h4 class="mc-card-title">${t(data.is_teacher ? 'mural.side.next' : 'mural.side.nextOne')}</h4>
      ${next.length ? `<ul class="mc-next">${next.map(l => `<li><span class="mc-next-when">${escapeHTML(muralLessonWhen(l))}</span>${l.topic ? `<span class="mural-meta">${escapeHTML(l.topic)}</span>` : ''}</li>`).join('')}</ul>`
        : `<p class="mural-meta">${t('mural.side.noNext')}</p>`}
      <button type="button" class="mural-text-btn mc-card-link" data-mural-open-lesson>${t('mural.side.seeAll')}</button>
    </section>`);
  if (data.is_teacher && ctx.classroomId && ctx.classroom){
    const links = await muralTeacherClassLinks();
    const room = (links.classrooms || []).find(x => x.id === ctx.classroomId) || {};
    parts.push(muralPeopleBoxHTML(ctx.classroom, ctx.roster || []));
    parts.push(muralLinkBoxHTML(ctx.classroom, room.meet_url || ''));
  }
  if (data.is_teacher && !ctx.classroomId && ctx.studentId){
    const rooms = ctx.rooms || [];
    parts.push(`
      <section class="mc-card mc-student-card">
        <h4 class="mc-card-title">${t('mural.people.aboutTitle')}</h4>
        <p class="mural-meta">${rooms.length ? escapeHTML(t('mural.people.rooms', { list: rooms.join(', ') })) : t('mural.people.noRoom')}</p>
        <button type="button" class="mural-text-btn mc-card-link" data-mural-ficha="${escapeHTML(ctx.studentId)}">${t('mural.people.openFicha')}</button>
      </section>`);
    const links = await muralTeacherClassLinks();
    const me = (links.students || []).find(x => x.student_id === ctx.studentId) || {};
    parts.push(`
      <section class="mc-card mc-links-card">
        ${muralMeetFormHTML('student', ctx.studentId, me.meet_url || '')}
        ${me.notebook_url ? `<a class="mc-link-row" href="${escapeHTML(me.notebook_url)}" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">📓</span> ${t('mural.links.studentNotebook')} <span class="mural-meta">${t('mural.links.docs')}</span></a>` : ''}
      </section>`);
  }
  if (!data.is_teacher){
    let n = 0;
    try { n = typeof classReviewTodayCount === 'function' ? classReviewTodayCount() : 0; } catch (e) { n = 0; }
    parts.push(`
      <section class="mc-card">
        <h4 class="mc-card-title">${t('mural.side.review')}</h4>
        <p class="mural-meta">${n ? escapeHTML(tp('mural.side.reviewN', n, { n })) : t('mural.side.reviewNone')}</p>
        ${n ? `<button type="button" class="btn btn-primary mural-small-btn" data-mural-review>${t('mural.side.reviewCta')}</button>` : ''}
      </section>`);
    const my = await muralMyClassLinks();
    const room = ctx.classroomId ? (my.classrooms || []).find(x => x.id === ctx.classroomId) : null;
    // Mural da turma: só o Meet da turma; o Meet individual é só do mural individual (P-097).
    const meet = (ctx.classroomId ? room && room.meet_url : my.meet_url) || '';
    const nb = my.notebook_url || '';
    if (meet || nb) parts.push(`
      <section class="mc-card mc-links-card">
        <h4 class="mc-card-title">${t('mural.links.title')}</h4>
        ${nb ? `<a class="mc-link-row" href="${escapeHTML(nb)}" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">📓</span> ${t('mural.links.notebook')} <span class="mural-meta">${t('mural.links.docs')}</span></a>` : ''}
        ${meet ? `<a class="mc-link-row" href="${escapeHTML(meet)}" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">🎥</span> ${t('mural.links.meet')} <span class="mural-meta">${t('mural.links.meetSvc')}</span></a>` : ''}
      </section>`);
  }
  return parts.join('');
}

// Liga o que a coluna da professora tem de ação (Pessoas, Link, Apagar, ficha). Chamado depois de pôr o HTML.
function wireMuralSide(side, ctx){
  const box = side.querySelector('.mc-people-box');
  if (box && ctx.classroom) wireMuralPeopleBox(box, ctx.classroom);
  const link = side.querySelector('.mc-link-card');
  if (link && ctx.classroom) wireMuralLinkBox(link, ctx.classroom);
  side.querySelector('[data-mural-ficha]')?.addEventListener('click', (e) => muralOpenFicha(e.currentTarget.dataset.muralFicha));
  wireMuralMeetForms(side);
  if (box && MURAL_STATE.teacher.focusPeople){
    MURAL_STATE.teacher.focusPeople = false;
    box.scrollIntoView({ block: 'center' });
    box.querySelector('.mc-pp-btn')?.focus({ preventScroll: true });
  }
}

// Atalhos do Mural que mexem em peças do painel (RB, ADMIN_CLASS_LOGS_STATE, STUDENT_VIEW): esperam o código do painel
// chegar (shared/painel-carregador.js) antes de mexer nelas (P-166). Sem o carregador (versão antiga), roda na hora.
function muralComPainel(fn){
  if (typeof painelPronto !== 'function' || painelPronto() || typeof garantirPainel !== 'function') return fn();
  garantirPainel().then((ok) => { if (ok) fn(); });
}

function muralOpenFicha(id){ muralComPainel(() => muralOpenFichaJa(id)); }
function muralOpenFichaJa(id){
  switchTeacherPanelSection('students');
  // A ficha abre pelo vínculo; espera a lista de alunos carregar (até ~3 s).
  let tries = 0;
  const tryOpen = () => {
    const link = typeof STUDENT_VIEW !== 'undefined' && (STUDENT_VIEW.links || []).find(l => l.student_id === id && l.language_app_key === APP_KEY);
    if (link && typeof openStudentFicha === 'function') return openStudentFicha(link.id);
    if (++tries < 30) setTimeout(tryOpen, 100);
  };
  setTimeout(tryOpen, 100);
}

// Busca de nome ou @ (Pessoas da turma): uma regra só para o menu inteiro.
function muralNameMatches(hay, q){
  const s = String(q || '').trim().toLowerCase().replace(/^@/, '');
  return !s || String(hay || '').includes(s);
}

// Pasta do site pelo registro (T9, 2026-11-30): a turma de português leva ao /pt, não ao /fr; o idioma é o da TURMA.
function muralClassroomURL(code, appKey){
  const dir = LanguageRegistry.folderOf(appKey || APP_KEY) || LanguageRegistry.folderOf(APP_KEY);
  const folders = Object.values(LanguageRegistry.folderMap()).join('|');
  const root = window.location.pathname.replace(new RegExp('(?:' + folders + ')\\/(?:index\\.html)?$'), '');
  return `${window.location.origin}${root}${dir}/?turma=${encodeURIComponent(code)}`;
}

// ---------- Pessoas da turma: menu de múltipla escolha (regras em .claude/rules/menus-suspensos.md) ----------
// Botão com avatares e nomes; aberto: busca, "Na turma (N)" marcados em cima, "Outros alunos ativos" embaixo
// (só vínculo ativo neste idioma: é o roster do mural_list) e "Salvar alunos" (mural_set_classroom_members).
function muralPeopleBoxHTML(c, roster){
  const memberSet = new Set(c.members || []);
  const inC = roster.filter(s => memberSet.has(s.id));
  const others = roster.filter(s => !memberSet.has(s.id));
  const row = (s) => `
    <li data-member-name="${escapeHTML(((s.name || '') + ' ' + (s.username || '')).toLowerCase())}">
      <label class="mural-member mc-pp-item"><input type="checkbox" value="${escapeHTML(s.id)}"${memberSet.has(s.id) ? ' checked' : ''}>
        ${muralAvatarHTML(s, 'mural-avatar mural-avatar-xs')}<span class="mc-pp-name">${escapeHTML(s.name || '')}</span>
        ${s.username ? `<span class="mural-meta">@${escapeHTML(s.username)}</span>` : ''}</label></li>`;
  const names = inC.map(s => s.name || s.username || '').join(', ');
  const popId = `mc-pp-pop-${c.id}`;
  return `
    <section class="mc-card mc-people-box" id="mc-people-${c.id}">
      <h4 class="mc-card-title" id="mc-pp-title-${c.id}">${t('mural.tab.people')}</h4>
      ${roster.length ? `
      <div class="mc-pp">
        <button type="button" class="mc-pp-btn" aria-haspopup="true" aria-expanded="false" aria-controls="${popId}"
          aria-label="${escapeHTML(t('mural.people.btnAria', { names: names || t('mural.people.none') }))}">
          ${inC.length ? `<span class="mc-pp-avs" aria-hidden="true">${inC.slice(0, 3).map(s => muralAvatarHTML(s, 'mural-avatar mural-avatar-xs')).join('')}</span>` : ''}
          <span class="mc-pp-names">${escapeHTML(names || t('mural.people.none'))}</span>
          <span class="mc-pp-caret" aria-hidden="true">▾</span>
        </button>
        <div class="mc-pp-pop" id="${popId}" role="group" aria-labelledby="mc-pp-title-${c.id}" hidden>
          <label class="sr-only" for="mc-pp-q-${c.id}">${t('mural.manage.filter')}</label>
          <input id="mc-pp-q-${c.id}" class="profile-edit-input mc-pp-search" autocomplete="off" placeholder="${escapeHTML(t('mural.manage.filter'))}">
          <div class="mc-pp-scroll">
            ${inC.length ? `<p class="mc-pp-group">${escapeHTML(t('mural.people.inClass', { n: inC.length }))}</p><ul class="mc-pp-list">${inC.map(row).join('')}</ul>` : ''}
            ${others.length ? `<p class="mc-pp-group">${t('mural.people.others')}</p><ul class="mc-pp-list">${others.map(row).join('')}</ul>` : ''}
            <p class="mural-meta mc-pp-nomatch" hidden>${t('mural.people.noMatch')}</p>
          </div>
          <p class="mural-composer-hint mc-pp-hint">${t('mural.manage.membersHint')}</p>
          <button type="button" class="btn btn-primary mural-small-btn mc-pp-save" data-mural-save-members>${t('mural.manage.saveMembers')}</button>
        </div>
      </div>` : `<p class="mural-meta">${t('mural.noStudents')}</p>`}
    </section>`;
}

function wireMuralPeopleBox(box, c){
  const wrap = box.querySelector('.mc-pp');
  if (!wrap) return;
  const btn = wrap.querySelector('.mc-pp-btn');
  const pop = wrap.querySelector('.mc-pp-pop');
  const search = pop.querySelector('.mc-pp-search');
  const items = () => [search, ...pop.querySelectorAll('.mc-pp-list input[type="checkbox"]'), pop.querySelector('[data-mural-save-members]')];
  const outside = (e) => { if (!wrap.contains(e.target)) close(false); };
  function close(focusBtn){
    if (pop.hidden) return;
    pop.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
    document.removeEventListener('mousedown', outside, true);
    if (focusBtn) btn.focus();
  }
  function open(){
    pop.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    if (window.MenusSuspensos) window.MenusSuspensos.abrirAcima(wrap, btn, pop);
    document.addEventListener('mousedown', outside, true);
    search.focus();
  }
  btn.addEventListener('click', () => (pop.hidden ? open() : close(true)));
  btn.addEventListener('keydown', (e) => { if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && pop.hidden){ e.preventDefault(); open(); } });
  pop.addEventListener('keydown', (e) => {
    if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); close(true); return; }
    if (e.key === 'Enter' && e.target.type === 'checkbox'){ e.preventDefault(); e.target.click(); return; }
    if (e.key === 'Enter' && e.target === search){ e.preventDefault(); return; }
    if (e.target === search && (e.key === 'Home' || e.key === 'End')) return;   // no campo, Home/End andam no texto
    if (window.MenusSuspensos) window.MenusSuspensos.setas(e, items());
  });
  search.addEventListener('input', () => {
    let any = false;
    pop.querySelectorAll('.mc-pp-list').forEach(ul => {
      let shown = 0;
      ul.querySelectorAll('[data-member-name]').forEach(li => { li.hidden = !muralNameMatches(li.dataset.memberName, search.value); if (!li.hidden) shown++; });
      const title = ul.previousElementSibling;
      if (title && title.classList.contains('mc-pp-group')) title.hidden = !shown;
      ul.hidden = !shown;
      if (shown) any = true;
    });
    pop.querySelector('.mc-pp-nomatch').hidden = any;
  });
  pop.querySelector('[data-mural-save-members]').addEventListener('click', async () => {
    const ids = [...pop.querySelectorAll('.mc-pp-list input:checked')].map(i => i.value);
    const res = await muralRpc('mural_set_classroom_members', { p_id: c.id, p_student_ids: ids });
    if (res.error){ showToast(muralErrorText(res.error)); return; }
    close(false);
    showToast(t('mural.manage.saved'));
    renderTeacherMuralSection();
  });
}

// ---------- Link da turma (+ Apagar turma no fim) ----------
function muralLinkBoxHTML(c, meetUrl){
  return `
    <section class="mc-card mc-link-card">
      ${muralMeetFormHTML('classroom', c.id, meetUrl)}
      <h4 class="mc-card-title">${t('mural.manage.link')}</h4>
      <p class="mural-composer-hint">${t('mural.manage.linkHint')}</p>
      <div class="mural-link-box"><button type="button" class="btn btn-secondary mural-small-btn" data-mural-link>${t('mural.manage.linkCreate')}</button></div>
      <button type="button" class="mural-text-btn is-danger mc-del-classroom" data-mural-del-classroom>${t('mural.manage.delete')}</button>
    </section>`;
}

function wireMuralLinkBox(host, c){
  const linkBox = host.querySelector('.mural-link-box');
  const showLink = (code) => {
    const url = muralClassroomURL(code, c.language_app_key);
    const msg = t('mural.manage.linkWhatsText', { name: c.name, url });
    linkBox.innerHTML = `
      <div class="tinv-link-field"><label class="sr-only" for="mural-link-${c.id}">${t('mural.manage.link')}</label>
        <input id="mural-link-${c.id}" class="profile-edit-input" readonly value="${escapeHTML(url)}"></div>
      <div class="tinv-link-actions">
        <button type="button" class="btn btn-primary tinv-small-btn" data-mural-link-copy>${t('tinvite.link.copy')}</button>
        <button type="button" class="btn btn-secondary tinv-small-btn" data-mural-link-share>${t('share.button')}</button>
        <button type="button" class="btn tinv-ghost tinv-small-btn" data-mural-link-reset>${t('tinvite.link.reset')}</button>
      </div>`;
    linkBox.querySelector('input').addEventListener('focus', (e) => e.target.select());
    linkBox.querySelector('[data-mural-link-copy]').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(url); showToast(t('tinvite.link.copied')); }
      catch (e) { const el = linkBox.querySelector('input'); el.focus(); el.select(); }
    });
    // Gaveta de compartilhar comum (shared/compartilhar.js, 2026-12-19).
    linkBox.querySelector('[data-mural-link-share]').addEventListener('click', () => {
      window.Compartilhar?.abrir({ url, texto: msg, titulo: t('mural.manage.link') + ': ' + c.name });
    });
    linkBox.querySelector('[data-mural-link-reset]').addEventListener('click', async () => {
      if (!confirm(t('tinvite.link.resetConfirm'))) return;
      const res = await muralRpc('mural_classroom_link', { p_id: c.id, p_reset: true });
      if (res.error){ showToast(muralErrorText(res.error)); return; }
      MURAL_STATE.teacher.links[c.id] = res.code; showLink(res.code);
    });
  };
  if (MURAL_STATE.teacher.links[c.id]) showLink(MURAL_STATE.teacher.links[c.id]);
  else linkBox.querySelector('[data-mural-link]').addEventListener('click', async () => {
    const res = await muralRpc('mural_classroom_link', { p_id: c.id, p_reset: false });
    if (res.error){ showToast(muralErrorText(res.error)); return; }
    MURAL_STATE.teacher.links[c.id] = res.code; showLink(res.code);
  });
  host.querySelector('[data-mural-del-classroom]').addEventListener('click', async () => {
    if (!confirm(t('mural.manage.deleteConfirm', { name: c.name }))) return;
    const res = await muralRpc('mural_delete_classroom', { p_id: c.id });
    if (res.error){ showToast(muralErrorText(res.error)); return; }
    await muralRemoveFiles(res.removed_paths);
    MURAL_STATE.teacher.sel = 'all';
    renderTeacherMuralSection();
  });
}

function muralOpenLesson(ctx){
  if (ctx.role === 'teacher'){ switchTeacherPanelSection('classlogs'); }
  else if (typeof switchStudentPanelSection === 'function') switchStudentPanelSection('classlogs');
}
function muralOpenMaterial(ctx){
  if (ctx.role === 'teacher'){ switchTeacherPanelSection('materials'); }
  else if (typeof switchStudentPanelSection === 'function') switchStudentPanelSection('materials');
}

// Quadro = capa + coluna + (escrever fechado) + lista. teacherId: dono da pasta dos anexos.
function mountMuralBoard(host, ctx, teacherId){
  const me = typeof PROFILE_CACHE !== 'undefined' && PROFILE_CACHE ? { id: CURRENT_USER?.id, name: PROFILE_CACHE.display_name || PROFILE_CACHE.username, avatar: PROFILE_CACHE.avatar_url } : { id: CURRENT_USER?.id, name: '?' };
  const ph = ctx.role === 'teacher'
    ? (ctx.classroomId ? t('mural.composer.openClassroom') : t('mural.composer.openStudent', { name: ctx.studentName || '' }))
    : t('mural.composer.placeholderStudent');
  host.innerHTML = `
    <div class="mc-cover-slot"></div>
    <div class="mc-layout">
      <aside class="mc-side" aria-label="${escapeHTML(t('mural.side.aria'))}"></aside>
      <div class="mc-stream">
        <button type="button" class="mc-composer-open">${muralAvatarHTML(me)}<span>${escapeHTML(ph)}</span></button>
        <div class="mc-composer-wrap" hidden>${muralComposerHTML(ctx)}</div>
        <div class="mural-feed"></div>
      </div>
    </div>`;
  const board = host;
  const openBtn = host.querySelector('.mc-composer-open');
  const wrap = host.querySelector('.mc-composer-wrap');
  const collapse = () => { wrap.hidden = true; openBtn.hidden = false; };
  openBtn.addEventListener('click', () => { openBtn.hidden = true; wrap.hidden = false; wrap.querySelector('textarea').focus(); });
  const cancel = document.createElement('button');
  cancel.type = 'button'; cancel.className = 'btn tinv-ghost mural-small-btn'; cancel.textContent = t('mural.cancel');
  cancel.addEventListener('click', collapse);
  wrap.querySelector('.mural-composer-bar').insertBefore(cancel, wrap.querySelector('.mural-publish'));
  wireMuralComposer(wrap.querySelector('.mural-composer'), ctx, teacherId, () => {
    collapse();
    const antes = typeof movListaAntes === 'function' ? movListaAntes(board.querySelector('.mural-feed'), '.mural-post', 'data-post-id') : null;
    renderMuralFeed(board, ctx, { antes });
  });
  renderMuralFeed(board, ctx);
}

// ---------- Professora: Início + mural de cada turma/aluno (redesenho de 2026-11-30, sem a aba Pessoas) ----------
// sel: 'all' (Início) | 'c:<turma>' | 's:<aluno>'. Aulas e Materiais são abas do painel (2026-11-10, shared/teacher-panel.js).
function muralShowTeacherBox(ids){
  ['mural', 'classlogs', 'materials', 'people'].forEach(s => {
    const el = document.getElementById(`admin-${s}-content`);
    if (el) el.style.display = ids.includes(s) ? '' : 'none';
  });
}

async function renderTeacherMuralSection(){
  const shell = document.getElementById('admin-mural-shell');
  const wrap = document.getElementById('admin-mural-content');
  if (!wrap) return;
  if (shell) shell.style.display = '';
  const list = await muralLoadList();
  muralApplyBadges();
  const st = MURAL_STATE.teacher;
  const tch = list?.as_teacher || null;
  if (!tch){ muralShowTeacherBox(['mural']); wrap.innerHTML = `<p class="profile-empty-note">${muralErrorText('not_authorized')}</p>`; return; }
  if (window.Novidades?.mostrar) window.Novidades.mostrar('mural-professora-2026-11');
  const classrooms = tch.classrooms || [];
  const roster = tch.roster || [];
  // Sem a lista do Mural não dá para conferir a escolha: fica a que veio (ex.: aluno aberto pela ficha em Alunos).
  const valid = new Set(['all', ...classrooms.map(c => 'c:' + c.id), ...roster.map(s => 's:' + s.id)]);
  if (!st.sel || !valid.has(st.sel)) st.sel = 'all';
  const opt = (v, label, n) => `<option value="${escapeHTML(v)}"${st.sel === v ? ' selected' : ''}>${escapeHTML(label)}${n ? ` (${n})` : ''}</option>`;
  if (shell){
    shell.innerHTML = `
      <div class="mc-shell">
        <div class="mc-picker">
          ${muralChipHTML('data-mural-sel="all"', t('mural.pick.home'), 0, st.sel === 'all')}
          ${classrooms.length || roster.length ? `<label class="mc-student-pick"><span class="sr-only">${t('mural.pick.any')}</span>
            <select class="profile-edit-input${st.sel !== 'all' ? ' is-active' : ''}" data-mural-pick data-p-busca aria-label="${escapeHTML(t('mural.pick.any'))}">
              <option value="">${t('mural.pick.any')}</option>
              ${classrooms.length ? `<optgroup label="${escapeHTML(t('mural.mode.classrooms'))}">${classrooms.map(c => opt('c:' + c.id, c.name, c.unread || 0)).join('')}</optgroup>` : ''}
              ${roster.length ? `<optgroup label="${escapeHTML(t('mural.mode.students'))}">${roster.map(s => opt('s:' + s.id, s.name || s.username || '', s.unread || 0)).join('')}</optgroup>` : ''}
            </select></label>` : ''}
          <button type="button" class="mural-chip mural-chip-new" data-mural-new>${t('mural.newClassroom')}</button>
        </div>
        <form class="mural-new-form" hidden>
          <label class="sr-only" for="mural-new-name">${t('mural.newClassroomPh')}</label>
          <input id="mural-new-name" class="profile-edit-input" maxlength="60" placeholder="${escapeHTML(t('mural.newClassroomPh'))}">
          <button type="submit" class="btn btn-primary mural-small-btn">${t('mural.create')}</button>
          <button type="button" class="btn tinv-ghost mural-small-btn" data-mural-new-cancel>${t('mural.cancel')}</button>
          <p class="profile-edit-error" role="alert"></p>
        </form>
      </div>`;
    shell.querySelectorAll('[data-mural-sel]').forEach(b => b.addEventListener('click', () => { st.sel = b.dataset.muralSel; renderTeacherMuralSection(); }));
    shell.querySelector('[data-mural-pick]')?.addEventListener('change', (e) => {
      if (!e.target.value || e.target.value === st.sel) return;
      st.sel = e.target.value; renderTeacherMuralSection();
    });
    const newForm = shell.querySelector('.mural-new-form');
    shell.querySelector('[data-mural-new]').addEventListener('click', () => { newForm.hidden = false; newForm.querySelector('input').focus(); });
    newForm.querySelector('[data-mural-new-cancel]').addEventListener('click', () => { newForm.hidden = true; });
    newForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const res = await muralRpc('mural_save_classroom', { p_lang: APP_KEY, p_id: null, p_name: newForm.querySelector('input').value });
      if (res.error){ newForm.querySelector('.profile-edit-error').textContent = muralErrorText(res.error); return; }
      st.sel = 'c:' + res.id; st.focusPeople = true;   // turma nova: abre o mural dela com a caixa Pessoas à vista
      renderTeacherMuralSection();
    });
  }

  muralShowTeacherBox(['mural']);
  if (st.sel === 'all'){ renderMuralHome(wrap, classrooms, roster); return; }
  if (st.sel.startsWith('c:')){
    const c = classrooms.find(x => 'c:' + x.id === st.sel);
    const members = (c.members || []).map(id => roster.find(s => s.id === id)).filter(Boolean);
    mountMuralBoard(wrap, { role: 'teacher', classroomId: c.id, classroom: c, roster, members }, CURRENT_USER.id);
  } else {
    const s = roster.find(x => 's:' + x.id === st.sel);
    const rooms = classrooms.filter(c => (c.members || []).includes(s.id)).map(c => c.name);
    mountMuralBoard(wrap, { role: 'teacher', studentId: s.id, studentName: s.name, rooms }, CURRENT_USER.id);
  }
}

// Próximas aulas da professora neste idioma (uma consulta só para o Início inteiro).
async function muralTeacherNextLessons(){
  const today = muralIsoToday();
  try {
    const { data, error } = await supabaseClient.from('teacher_class_logs').select('classroom_id, student_id, class_date, start_time, time_zone')
      .eq('teacher_id', CURRENT_USER.id).eq('language_app_key', APP_KEY).gte('class_date', today)
      .order('class_date').order('start_time', { nullsFirst: false }).limit(300);
    if (error || !Array.isArray(data)) return [];
    const key = (l) => String(l.class_date) + ' ' + (l.start_time ? String(l.start_time) : '99');
    return data.filter(l => String(l.class_date) >= today).sort((a, b) => key(a).localeCompare(key(b)));
  } catch (e) { console.error('Erro nas próximas aulas do Início do mural:', e); return []; }
}

// Fichas do Banco de Revisão deste idioma (não arquivadas): o 🗂️ do cartão só aparece se a turma/o aluno tiver uma (2026-12-10).
// Sem isso o Banco abria no último aluno visto, que é outra pessoa. null = não deu para saber (mostra como antes).
async function muralTeacherBankKeys(){
  if (typeof hasPermission !== 'function' || !hasPermission('review_bank')) return null;
  try {
    const { data, error } = await supabaseClient.from('review_bank_students').select('linked_student_id, classroom_id, status')
      .eq('language_app_key', APP_KEY).neq('status', 'arquivado');
    if (error || !Array.isArray(data)) return null;
    const keys = new Set();
    data.forEach(b => { if (b.classroom_id) keys.add('c:' + b.classroom_id); if (b.linked_student_id) keys.add('s:' + b.linked_student_id); });
    return keys;
  } catch (e) { return null; }
}

// Início: Recados novos + Próximas aulas e um cartão por turma e por aluno individual (quem não está em turma).
async function renderMuralHome(wrap, classrooms, roster){
  const st = MURAL_STATE.teacher;
  const seq = (st.homeSeq = (st.homeSeq || 0) + 1);
  if (!classrooms.length && !roster.length){ wrap.innerHTML = `<p class="profile-empty-note">${t('mural.noStudents')}</p>`; return; }
  wrap.innerHTML = loadingHTML(t('loading.mural'));
  const [lessons, links, bankKeys] = await Promise.all([muralTeacherNextLessons(), muralTeacherClassLinks(), muralTeacherBankKeys()]);
  if (seq !== st.homeSeq || st.sel !== 'all') return;   // a professora já trocou de tela
  (links.classrooms || []).forEach(c => { if (c.cover_color) st.covers[c.id] = c.cover_color; });
  const inRoom = new Set(classrooms.flatMap(c => c.members || []));
  const solo = roster.filter(s => !inRoom.has(s.id));
  const nextOf = (cid, sid) => lessons.find(l => (cid ? l.classroom_id === cid : (!l.classroom_id && l.student_id === sid)));
  const unread = classrooms.reduce((a, c) => a + (c.unread || 0), 0) + roster.reduce((a, s) => a + (s.unread || 0), 0);
  const first = lessons.find(l => (l.classroom_id && classrooms.some(c => c.id === l.classroom_id)) || (!l.classroom_id && roster.some(s => s.id === l.student_id)));
  const firstWho = first ? (first.classroom_id ? classrooms.find(c => c.id === first.classroom_id)?.name : roster.find(s => s.id === first.student_id)?.name) : '';
  const lang = muralLangWord(APP_KEY);
  const bankOk = typeof hasPermission === 'function' && hasPermission('review_bank');
  const card = (key, name, sub, n, color, next, isClass) => {
    const nm = escapeHTML(name || '');
    const ico = (attr, emoji, label) => `<button type="button" class="mc-hcard-ico${attr === 'data-mural-card-people' ? ' mc-hcard-ico-people' : ''}" ${attr}="${escapeHTML(key)}" aria-label="${escapeHTML(label)}" title="${escapeHTML(label)}"><span aria-hidden="true">${emoji}</span></button>`;
    return `
      <article class="mc-hcard" data-mural-card="${escapeHTML(key)}">
        <button type="button" class="mc-hcard-open" data-mural-sel-go="${escapeHTML(key)}" aria-label="${escapeHTML(t('mural.home.openAria', { name: name || '' }))}">
          <span class="mc-hcard-cover"${color ? ` style="background-color:${escapeHTML(color)};"` : ''}>
            <span class="mc-hcard-name">${nm}</span>
            <span class="mc-hcard-sub">${escapeHTML(sub)}</span>
            ${n ? `<span class="mc-hcard-new">${escapeHTML(tp('mural.home.newN', n, { n }))}</span>` : ''}
          </span>
          <span class="mc-hcard-body">${t('mural.home.nextLabel')} <strong>${next ? escapeHTML(muralLessonWhen(next)) : t('mural.home.noLesson')}</strong></span>
        </button>
        <div class="mc-hcard-foot">
          ${bankOk && (!bankKeys || bankKeys.has(key)) ? ico('data-mural-card-review', '🗂️', t('mural.home.reviewAria', { name: name || '' })) : ''}
          ${ico('data-mural-card-lessons', '📅', t('mural.home.lessonsAria', { name: name || '' }))}
          ${isClass ? ico('data-mural-card-people', '👥', t('mural.home.peopleAria', { name: name || '' })) : ''}
        </div>
      </article>`;
  };
  const covers = st.covers || {};
  wrap.innerHTML = `
    <div class="mc-home">
      <div class="mc-home-sum">
        <section class="mc-card mc-sum mc-sum-unread">
          <h4 class="mc-card-title">${t('mural.home.unreadTitle')}</h4>
          <p class="mural-meta">${unread ? escapeHTML(tp('mural.home.unreadN', unread, { n: unread })) : t('mural.home.unreadNone')}</p>
        </section>
        <section class="mc-card mc-sum mc-sum-next">
          <h4 class="mc-card-title">${t('mural.side.next')}</h4>
          <p class="mural-meta">${first ? `${escapeHTML(muralLessonWhen(first))}${firstWho ? ` · ${escapeHTML(firstWho)}` : ''}` : t('mural.side.noNext')}</p>
        </section>
      </div>
      <h3 class="panel-h mc-home-h">${t('mural.home.listTitle')}</h3>
      <div class="mc-home-grid">
        ${classrooms.map(c => card('c:' + c.id, c.name, `${lang} · ${tp('mural.cover.members', (c.members || []).length, { n: (c.members || []).length })}`,
          c.unread || 0, c.cover_color || covers[c.id] || '', nextOf(c.id, null), true)).join('')}
        ${solo.map(s => card('s:' + s.id, s.name || s.username || '', `${lang} · ${t('mural.home.individual')}`, s.unread || 0, '', nextOf(null, s.id), false)).join('')}
      </div>
    </div>`;
  wrap.querySelectorAll('[data-mural-sel-go]').forEach(b => b.addEventListener('click', () => { st.sel = b.dataset.muralSelGo; renderTeacherMuralSection(); }));
  wrap.querySelectorAll('[data-mural-card-people]').forEach(b => b.addEventListener('click', () => { st.sel = b.dataset.muralCardPeople; st.focusPeople = true; renderTeacherMuralSection(); }));
  wrap.querySelectorAll('[data-mural-card-lessons]').forEach(b => b.addEventListener('click', () => muralComPainel(() => {
    const k = b.dataset.muralCardLessons;
    // Aluno: abre Aulas só com as aulas dele (o mesmo atalho da ficha). Turma: Aulas com todas.
    if (k.startsWith('s:') && typeof ADMIN_CLASS_LOGS_STATE !== 'undefined'){ ADMIN_CLASS_LOGS_STATE.studentIds = new Set([k.slice(2)]); ADMIN_CLASS_LOGS_STATE.fromFicha = true; }
    switchTeacherPanelSection('classlogs');
  })));
  wrap.querySelectorAll('[data-mural-card-review]').forEach(b => b.addEventListener('click', () => muralComPainel(() => {
    const k = b.dataset.muralCardReview;
    // Banco de Revisão já aberto no aluno do Banco ligado a esta conta/turma (review-bank.js lê RB.openFor).
    if (typeof RB !== 'undefined') RB.openFor = { lang: APP_KEY, ...(k.startsWith('c:') ? { classroomId: Number(k.slice(2)) } : { studentId: k.slice(2) }) };
    TEACHER_PANEL_STATE.cardsSub = 'bank';
    switchTeacherPanelSection('flashcards');
  })));
}

// ---------- Aluno ----------
async function renderMyMuralView(){
  const wrap = document.getElementById('my-mural-content');
  if (!wrap) return;
  if (typeof CURRENT_USER === 'undefined' || !CURRENT_USER){
    wrap.innerHTML = `<p class="profile-empty-note">${t('supportMaterials.loginRequired')}</p>`;
    return;
  }
  wrap.innerHTML = loadingHTML(t('loading.mural'));
  const list = await muralLoadList();
  muralApplyBadges();
  const s = list?.as_student;
  if (!s){ wrap.innerHTML = `<p class="profile-empty-note">${t('mural.noTeacher')}</p>`; return; }
  const rooms = s.classrooms || [];
  // Aluna de turma: a pílula do mural individual só aparece se ele tiver algo (decisão da autora, 2026-12-10):
  // post, aviso não lido ou link do Meet individual. Sem turma, o individual é o único mural e sempre aparece.
  let showIndividual = !rooms.length || (s.individual_posts || 0) > 0 || (s.individual_unread || 0) > 0;
  if (!showIndividual){
    const my = await muralMyClassLinks();
    showIndividual = !!my.meet_url;
  }
  const murals = [
    ...rooms.map(c => ({ key: `c:${c.id}`, label: c.name, unread: c.unread || 0, ctx: { role: 'student', classroomId: c.id } })),
    ...(showIndividual ? [{ key: 'i', label: t('mural.individualChip', { name: s.teacher?.name || '' }), unread: s.individual_unread || 0, ctx: { role: 'student' } }] : []),
  ];
  const st = MURAL_STATE.student;
  if (!murals.some(m => m.key === st.key)) st.key = (murals.find(m => m.unread > 0) || murals[0]).key;
  const cur = murals.find(m => m.key === st.key);
  wrap.innerHTML = `
    <div class="mural-wrap">
      ${murals.length > 1 ? `<div class="mural-picker">${murals.map(m => muralChipHTML(`data-mural-key="${escapeHTML(m.key)}"`, m.label, m.unread, m.key === st.key)).join('')}</div>` : ''}
      <div class="mural-board-host"></div>
    </div>`;
  wrap.querySelectorAll('[data-mural-key]').forEach(b => b.addEventListener('click', () => { st.key = b.dataset.muralKey; renderMyMuralView(); }));
  mountMuralBoard(wrap.querySelector('.mural-board-host'), cur.ctx, s.teacher.id);
  if (window.Novidades?.mostrar) window.Novidades.mostrar('mural-aluna-2026-11');
}

// ---------- Link da turma (?turma=CODIGO) ----------
function muralStoredCode(){
  try { const c = window.localStorage.getItem(MURAL_CODE_KEY); return c && MURAL_CODE_RE.test(c) ? c : null; } catch (e) { return null; }
}
function muralForgetCode(){ try { window.localStorage.removeItem(MURAL_CODE_KEY); } catch (e) { /* nada */ } }

async function muralCodeInfo(code){
  const { data, error } = await supabaseClient.rpc('classroom_code_info', { p_code: code });
  if (error || !data || data.error) return null;
  return data;
}

function closeClassroomJoinCard(){ document.getElementById('classroom-join-modal')?.remove(); }

function openClassroomJoinCard(info, code, guest){
  closeClassroomJoinCard();
  const name = info.teacher_name || info.teacher_username || '';
  const lang = muralLangWord(info.language_app_key);
  const teacher = { id: info.teacher_id, name, avatar: info.teacher_avatar };
  const overlay = document.createElement('div');
  overlay.className = 'app-modal-overlay tinv-overlay';
  overlay.id = 'classroom-join-modal';
  overlay.innerHTML = `
    <div class="app-modal tinv-card" role="dialog" aria-modal="true" aria-labelledby="classroom-join-title">
      <button type="button" class="app-modal-close tinv-card-close" aria-label="${escapeHTML(t('common.close'))}">✕</button>
      <div class="tinv-hero" aria-hidden="true"><span class="tinv-hero-seal">🏫</span></div>
      <div class="tinv-card-avatar">${muralAvatarHTML(teacher, 'tinv-avatar-lg')}</div>
      <div class="tinv-card-body">
        <p class="tinv-kicker">${t('mural.join.kicker')}</p>
        <h3 id="classroom-join-title" class="tinv-card-title">${escapeHTML(t('mural.join.title', { classroom: info.classroom_name }))}</h3>
        <p class="tinv-card-user">${escapeHTML(t('mural.join.sub', { name, lang }))}</p>
        <ul class="tinv-perks">
          <li><span aria-hidden="true">📌</span>${escapeHTML(t('mural.join.perkMural'))}</li>
          <li><span aria-hidden="true">💬</span>${escapeHTML(t('mural.join.perkTalk'))}</li>
          <li><span aria-hidden="true">📊</span>${escapeHTML(t('mural.join.perkTeacher', { lang }))}</li>
        </ul>
        <p class="profile-edit-error tinv-card-error" role="alert"></p>
        <div class="tinv-card-actions">
          <button type="button" class="btn btn-primary btn-block" data-join-act="accept">${guest ? t('mural.join.login') : t('mural.join.accept')}</button>
          <button type="button" class="btn tinv-ghost btn-block" data-join-act="later">${t('mural.join.later')}</button>
        </div>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  const close = () => { closeClassroomJoinCard(); if (guest) goToNeutralGate(); };
  overlay.querySelector('.tinv-card-close').addEventListener('click', close);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
  overlay.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  const errEl = overlay.querySelector('.tinv-card-error');
  overlay.querySelectorAll('[data-join-act]').forEach(btn => btn.addEventListener('click', async () => {
    const act = btn.dataset.joinAct;
    if (guest){
      // O código continua guardado: depois do login o cartão volta.
      if (act !== 'accept') muralForgetCode();
      goToNeutralGate();
      return;
    }
    if (act === 'later'){ muralForgetCode(); closeClassroomJoinCard(); return; }
    btn.disabled = true;
    const res = await muralRpc('join_classroom_code', { p_code: code });
    if (res.error){
      errEl.textContent = muralErrorText(res.error);
      btn.disabled = false;
      if (['invalid_code', 'student_has_teacher', 'invalid_target'].includes(res.error)) muralForgetCode();
      return;
    }
    muralForgetCode();
    closeClassroomJoinCard();
    showToast(res.already_member ? t('mural.join.already') : t('mural.join.done', { classroom: res.classroom_name || info.classroom_name }));
    if (typeof loadMyPermissions === 'function'){
      await loadMyPermissions(true);
      if (typeof applyRoleNavUI === 'function') applyRoleNavUI();
    }
    MURAL_STATE.student.key = `c:${res.classroom_id}`;
    if (res.language_app_key === APP_KEY) switchTab('my-mural');
    else refreshMuralBadges();
  }));
  overlay.querySelector('[data-join-act="accept"]').focus();
}

// Sem login: mostra o cartão antes de mandar para o portão. Devolve true se o cartão apareceu.
async function muralClassroomGateIfPending(){
  const code = muralStoredCode();
  if (!code) return false;
  const info = await muralCodeInfo(code);
  if (!info){ muralForgetCode(); return false; }
  document.getElementById('login-screen')?.style.setProperty('display', 'none');
  openClassroomJoinCard(info, code, true);
  return true;
}

// Depois do login: link guardado abre o cartão; e o "+N" do mural aparece.
async function muralAfterLogin(){
  const code = muralStoredCode();
  if (code){
    const info = await muralCodeInfo(code);
    if (info) openClassroomJoinCard(info, code, false);
    else { muralForgetCode(); showToast(t('mural.err.invalid_code')); }
  }
  refreshMuralBadges();
  scheduleMuralBadgeRefresh();
}
