// Banco de Revisão da professora -- modelo PURO (sem DOM, sem rede). Testado em tests/banco-revisao/test_model.js.
// Item -> cartão nativo (Note/Fields) reaproveitando o editor de estado do motor; regras de geração automática;
// agendamento e seleção do Récap; estatísticas; markdown do Manual.
// Depende (globais, carregados antes): createNativeNoteEditorState, addFieldToEditorState,
// validateNoteEditorStateForSave, nativeContentColumnsFromEditorState (motor de flashcards) e escapeHTML.

const RB_ITEM_TYPES = ['vocabulario', 'estrutura', 'verbo', 'erro', 'pronuncia'];
const RB_STATUSES = ['pendente', 'aprovado', 'cortado'];
const RB_OUTCOMES = ['acertou', 'ajuda', 'errou'];
const RB_LANG_SHORT = { frances: 'fr', mandarim: 'zh', portugues: 'pt' };
const RB_LANG_LABEL_KEY = { frances: 'rb.lang.frances', mandarim: 'rb.lang.mandarim', portugues: 'rb.lang.portugues' };
// Motivos do erro, por tipo de item (os mesmos do Banco antigo, que os dados importados já usam).
const RB_REASONS_BY_TYPE = {
  vocabulario: ['nao_lembrou', 'em_parte', 'confundiu', 'genero'],
  verbo: ['nao_lembrou', 'conjugacao', 'tempo', 'auxiliar'],
  estrutura: ['nao_lembrou', 'ordem', 'preposicao', 'concordancia'],
  erro: ['repetiu', 'corrigiu_parte'],
  pronuncia: ['som', 'tonico'],
};
const RB_REASONS = [...new Set(Object.values(RB_REASONS_BY_TYPE).flat())];
// Dias até a próxima vez, por nível do item (0..9). Errou volta ao nível 0 (amanhã).
const RB_INTERVALS = [1, 3, 7, 14, 30, 60, 90, 120, 180, 270];
// Récap (decisão da dona, 2026-11-30): sem teto para os itens vencidos; só os NUNCA revisados têm teto. "Mais 5" não adianta
// revisão: só puxa o que já venceu e ficou de fora da sessão.
const RB_RECAP_NEW_MAX = 10;
const RB_MORE_SIZE = 5;
// Categorias da tela (filtro no Modo aula): palavras = vocabulário; gramática = estrutura + verbo; pronúncia; erros = erro corrigido.
const RB_CATEGORIES = ['palavras', 'gramatica', 'pronuncia', 'erros'];
function rbItemCategory(item){
  const t = item && item.item_type;
  return t === 'vocabulario' ? 'palavras' : (t === 'estrutura' || t === 'verbo') ? 'gramatica' : t === 'pronuncia' ? 'pronuncia' : t === 'erro' ? 'erros' : 'palavras';
}
// Instrução do cartão "Corrija a frase" na língua de referência do aluno.
const RB_FIX_PROMPT = { pt: 'Corrija:', en: 'Fix it:', fr: 'Corrigez :' };

function rbStr(v){ return String(v == null ? '' : v).trim(); }

function rbNormalizeItem(raw){
  const r = raw || {};
  return {
    item_type: RB_ITEM_TYPES.includes(r.item_type) ? r.item_type : 'vocabulario',
    question: rbStr(r.question),
    answer: rbStr(r.answer),
    wrong_form: rbStr(r.wrong_form),
    gap_word: rbStr(r.gap_word),
    explanation: rbStr(r.explanation),
    check_note: rbStr(r.check_note),
    class_date: /^\d{4}-\d{2}-\d{2}$/.test(rbStr(r.class_date)) ? rbStr(r.class_date) : null,
    sensitive: r.sensitive === true,
  };
}

// Campos que faltam para o item virar cartão (códigos, a tela traduz).
function rbItemIssues(item){
  const i = rbNormalizeItem(item), out = [];
  if (!i.question) out.push('question');
  if (!i.answer) out.push('answer');
  if (i.item_type === 'erro' && !i.wrong_form) out.push('wrong_form');
  return out;
}

function rbHasPendingProposal(item){
  return !!(item && item.proposal && typeof item.proposal === 'object' && Object.keys(item.proposal).length);
}

// Aluno do Banco com destino para os cartões: uma conta vinculada ou uma Turma (096: cada membro recebe a sua cópia).
function rbHasTarget(student){ return !!(student && (student.linked_student_id || student.classroom_id)); }

// Geração automática: o item vira cartão direto quando não tem "Para conferir", tem os campos completos
// e o aluno está vinculado a uma conta ou a uma Turma. Mandarim fica de fora (precisa de pinyin: o cartão é criado à mão).
function rbReadyForAuto(item, student, settings){
  if (settings && settings.auto_generate === false) return { ok: false, reason: 'auto_off' };
  if (!rbHasTarget(student)) return { ok: false, reason: 'not_linked' };
  if (student.status === 'arquivado') return { ok: false, reason: 'archived' };
  if (student.language_app_key === 'mandarim') return { ok: false, reason: 'needs_pinyin' };
  if (!item || item.status !== 'pendente') return { ok: false, reason: 'not_pending' };
  if (item.sensitive) return { ok: false, reason: 'sensitive' };
  if (rbStr(item.check_note)) return { ok: false, reason: 'has_doubt' };
  if (rbHasPendingProposal(item)) return { ok: false, reason: 'has_proposal' };
  if (rbItemIssues(item).length) return { ok: false, reason: 'incomplete' };
  return { ok: true, reason: null };
}

// Item que deve virar cartão agora (usado pela tela "Gerar cartões" e pela rotina da madrugada): pendente que passa
// na geração automática, ou aprovado sem cartão ainda (aluno vinculado, não sensível, campos completos, não mandarim).
function rbReadyToDeliver(item, student, settings){
  if (!item || !student) return false;
  if (item.status === 'pendente') return rbReadyForAuto(item, student, settings).ok;
  return item.status === 'aprovado' && !item.teacher_flashcard_id && !item.sensitive && rbHasTarget(student)
    && !rbItemIssues(item).length && student.language_app_key !== 'mandarim';
}

// Primeira forma de `gap_word` (aceita "a / b") que aparece na frase; devolve a frase com {{c1::...}} ou null.
function rbMakeCloze(sentence, gapWord){
  const s = rbStr(sentence), alts = rbStr(gapWord).split('/').map(x => x.trim()).filter(Boolean);
  for (const alt of alts){
    const idx = s.toLowerCase().indexOf(alt.toLowerCase());
    if (idx >= 0) return s.slice(0, idx) + '{{c1::' + s.slice(idx, idx + alt.length) + '}}' + s.slice(idx + alt.length);
  }
  return null;
}

// Tipo de cartão do item: erro = digitar a forma certa; frase com lacuna (estrutura/verbo) = completar; resto = ver resposta.
// Verbo com várias formas ("je vais, tu vas, il va, ..."): digitar tudo exato e na ordem é injusto (caso da Rachel, 2026-11-06); vira cartão Normal.
// Só para cartão NOVO: `existingMode` = tipo do cartão já entregue, que continua como está (mudar o tipo zera o progresso do aluno).
function rbIsMultiForm(i){
  return i.item_type === 'verbo' && String(i.answer || '').split(',').length >= 3;
}
function rbCardMode(item, existingMode){
  const i = rbNormalizeItem(item);
  if (i.item_type === 'erro') return 'type_answer';
  if ((i.item_type === 'estrutura' || i.item_type === 'verbo') && i.gap_word){
    const first = i.answer.split(' / ')[0];
    if (first.split(/\s+/).length >= 3 && rbMakeCloze(first, i.gap_word)){
      if (rbIsMultiForm(i) && existingMode !== 'cloze') return 'normal';
      return 'cloze';
    }
  }
  return 'normal';
}

function rbItemTags(item){
  const i = rbNormalizeItem(item), tags = ['banco-de-revisao', 'tipo-' + i.item_type];
  if (i.class_date) tags.push('aula-' + i.class_date);
  return tags;
}

// Item + aluno do Banco -> colunas nativas para a RPC approve_review_bank_item. Nunca grava: só monta e valida.
function rbBuildCard(item, student, opts){
  const i = rbNormalizeItem(item);
  const issues = rbItemIssues(i);
  if (issues.length) return { ok: false, error: 'Faltam campos: ' + issues.join(', ') };
  if (student.language_app_key === 'mandarim') return { ok: false, error: 'Cartão de mandarim precisa de pinyin: crie pelo formulário de cartões.' };
  const target = RB_LANG_SHORT[student.language_app_key], ref = student.reference_language || 'pt';
  const mode = rbCardMode(i, opts && opts.existingMode);
  const st = createNativeNoteEditorState({ cardGenerationMode: mode, languageAppKey: student.language_app_key, origin: 'teacher', tags: rbItemTags(i) });
  st.privateNote = i.explanation || null;
  const add = (value, lang, role) => addFieldToEditorState(st, { content: { value }, lang, role: role || null });
  if (mode === 'type_answer'){
    add(RB_FIX_PROMPT[ref] + ' ' + i.wrong_form + (i.question ? '\n(' + i.question + ')' : ''), ref, 'prompt');
    add(i.answer, target, 'answer');
  } else if (mode === 'cloze'){
    add(rbMakeCloze(i.answer.split(' / ')[0], i.gap_word), target);
    add(i.question, ref);
  } else {
    add(i.question, ref);
    add(i.answer, target);
  }
  const check = validateNoteEditorStateForSave(st);
  if (!check.ok) return { ok: false, error: check.error };
  const cols = nativeContentColumnsFromEditorState(st);
  return { ok: true, mode, front: cols.front, back_trans: cols.back_trans, fields: cols.fields, tags: cols.tags, note: cols.note };
}

// ---------- Agendamento (da professora, para montar o Récap; o FSRS do aluno é outro) ----------
function rbAddDays(dateStr, n){
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}
function rbNextSchedule(level, outcome, today){
  const lv = Math.max(0, Math.min(9, Number(level) || 0));
  if (outcome === 'acertou'){ const nl = Math.min(9, lv + 1); return { level: nl, due_date: rbAddDays(today, RB_INTERVALS[nl]) }; }
  if (outcome === 'ajuda') return { level: lv, due_date: rbAddDays(today, RB_INTERVALS[lv]) };
  return { level: 0, due_date: rbAddDays(today, RB_INTERVALS[0]) };
}

// ---------- Agendamento único (FSRS): o Modo aula e o estudo em casa usam o MESMO estado de memória ----------
// Nota 0..3 (Errei, Difícil, Bom, Fácil) = escala da Revisão do site (applyMemoryGrade em shared/fsrs.js).
function rbGradeOutcome(grade){ return grade === 0 ? 'errou' : (grade === 1 ? 'ajuda' : 'acertou'); }
function rbOutcomeGrade(outcome){ return outcome === 'errou' ? 0 : (outcome === 'ajuda' ? 1 : 2); }

function rbLocalDateStr(ms){
  const d = new Date(ms);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

// Estado FSRS do item como "cartão" do motor. Item antigo (só nível da escada, sem fsrs) é convertido uma vez:
// nunca revisado = novo; revisado = em revisão, com estabilidade do degrau anterior da escada.
function rbItemFsrsCard(item){
  const f = item && item.fsrs;
  if (f && typeof f === 'object' && f.state && f.state !== 'new') return Object.assign({}, f);
  const lv = Math.max(0, Math.min(9, Number(item && item.level) || 0));
  if (item && item.last_review_date && (lv > 0 || item.last_result)){
    const last = Date.parse(item.last_review_date + 'T12:00:00');
    if (item.last_result === 'errou' || lv === 0) return { state: 'relearning', stability: 1, difficulty: 7, lastReview: last, due: last + 86400000, reps: 1, lapses: 1, fsrsReps: 1, fsrsLapses: 1, interval: 1 };
    const st = RB_INTERVALS[Math.max(0, lv - 1)];
    return { state: 'review', stability: st, difficulty: 5, lastReview: last, due: last + RB_INTERVALS[lv - 1] * 86400000, reps: lv, lapses: 0, fsrsReps: lv, fsrsLapses: 0, interval: st };
  }
  return { state: 'new', stability: 0, difficulty: 0, reps: 0, lapses: 0 };
}

// Aplica a nota e devolve o que gravar no item: { fsrs, due_date, level, outcome }. Usa applyMemoryGrade/previewNext
// do shared/fsrs.js (carregado antes na página; nos testes, passe `engine`).
function rbApplyGrade(item, grade, nowMs, engine){
  const E = engine || { applyMemoryGrade: (typeof applyMemoryGrade === 'function' ? applyMemoryGrade : null) };
  const now = nowMs || Date.now(), outcome = rbGradeOutcome(grade);
  const card = rbItemFsrsCard(item);
  E.applyMemoryGrade(card, grade, now);
  const lv = Math.max(0, Math.min(9, Number(item && item.level) || 0));
  const level = outcome === 'acertou' ? Math.min(9, lv + 1) : (outcome === 'ajuda' ? lv : 0);
  const fsrs = {};
  ['stability', 'difficulty', 'state', 'lastReview', 'due', 'reps', 'lapses', 'interval', 'fsrsReps', 'fsrsLapses'].forEach(k => { if (card[k] !== undefined) fsrs[k] = card[k]; });
  return { fsrs, due_date: rbLocalDateStr(card.due), level, outcome };
}

// Intervalo (em dias) que cada botão daria, para o rótulo "Bom · 4 dias".
function rbGradePreviews(item, nowMs, engine){
  const E = engine || { previewNextIntervalDays: (typeof previewNextIntervalDays === 'function' ? previewNextIntervalDays : null) };
  const card = rbItemFsrsCard(item), now = nowMs || Date.now();
  return [0, 1, 2, 3].map(g => E.previewNextIntervalDays(card, g, now));
}

// Itens vencidos até `lessonDate` (ou nunca revistos), na ordem do Récap: errados por último resultado primeiro, depois os mais
// atrasados, depois os de nível mais baixo e os mais recentes. `cooldown`: quem foi revisto nos últimos 3 dias descansa
// (a não ser que tenha errado): o que o aluno acabou de estudar sozinho não volta na aula seguinte (agendamento único, 112).
const RB_RECAP_COOLDOWN_DAYS = 3;
function rbDueSorted(items, lessonDate, cooldown){
  const cool = rbAddDays(lessonDate, -RB_RECAP_COOLDOWN_DAYS);
  const due = (items || []).filter(i => i.status === 'aprovado' && (!i.due_date || i.due_date <= lessonDate)
    && !(cooldown && i.last_review_date && i.last_review_date > cool && i.last_result !== 'errou'));
  due.sort((a, b) =>
    ((b.last_result === 'errou') - (a.last_result === 'errou')) ||
    String(a.due_date || '0000').localeCompare(String(b.due_date || '0000')) ||
    ((a.level || 0) - (b.level || 0)) ||
    String(b.class_date || '').localeCompare(String(a.class_date || '')));
  return due;
}
// Récap: todos os vencidos; os nunca revisados entram até `newMax` (padrão 10), o resto fica para os próximos Récaps.
function rbSelectRecap(items, lessonDate, newMax){
  const max = newMax == null ? RB_RECAP_NEW_MAX : newMax;
  let fresh = 0;
  return rbDueSorted(items, lessonDate, true).filter(i => { if (i.last_review_date) return true; return fresh++ < max; });
}
// "Mais 5": os próximos vencidos que ficaram fora da sessão (nunca adianta item que ainda não venceu).
function rbSelectMore(items, lessonDate, excludeIds, n){
  const ex = new Set(excludeIds || []);
  return rbDueSorted(items, lessonDate, false).filter(i => !ex.has(i.id)).slice(0, n || RB_MORE_SIZE);
}

// Texto da pergunta no Modo aula/PDF. `labels` = { say, fix, pronounce } já traduzidos pela tela.
function rbPromptText(item, labels){
  const i = rbNormalizeItem(item), L = labels || {};
  if (i.item_type === 'erro') return { prefix: L.fix || 'Corrija:', text: i.wrong_form, wrong: true, hint: i.question };
  if (i.item_type === 'pronuncia') return { prefix: '', text: i.question, wrong: false, hint: '' };
  return { prefix: L.say || 'Como se diz:', text: i.question, wrong: false, hint: '' };
}

// ---------- Estatísticas ----------
function rbPercent(a, b){ return b ? Math.round(a * 100 / b) : null; }
function rbStatsFromReviews(reviews){
  const list = reviews || [];
  const total = list.length, ok = list.filter(r => r.outcome === 'acertou').length, help = list.filter(r => r.outcome === 'ajuda').length;
  const wrong = list.filter(r => r.outcome === 'errou');
  const days = [...new Set(list.map(r => r.review_date))].sort();
  const count = (arr, f) => { const m = {}; arr.forEach(x => { const k = f(x); if (k) m[k] = (m[k] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
  const byDay = days.slice(-10).map(d => {
    const rs = list.filter(r => r.review_date === d), a = rs.filter(r => r.outcome === 'acertou').length, h = rs.filter(r => r.outcome === 'ajuda').length;
    return { date: d, pct: rbPercent(a, rs.length) || 0, ok: a, help: h, wrong: rs.length - a - h };
  });
  const home = list.filter(r => r.via === 'casa').length;
  return { total, inClass: total - home, atHome: home, days: days.length, okPct: rbPercent(ok, total), helpPct: rbPercent(help, total), wrongPct: rbPercent(wrong.length, total), byDay, byReason: count(wrong, r => r.reason) };
}

// Uma linha da Visão geral por aluno do Banco.
function rbOverviewRow(student, items, reviews, recap, today){
  const lim = rbAddDays(today, -30);
  const r30 = (reviews || []).filter(r => r.review_date >= lim);
  const ok = r30.filter(r => r.outcome === 'acertou').length, wrong = r30.filter(r => r.outcome === 'errou');
  const reasons = {}; wrong.forEach(r => { if (r.reason) reasons[r.reason] = (reasons[r.reason] || 0) + 1; });
  const topReason = Object.entries(reasons).sort((a, b) => b[1] - a[1])[0];
  const last = student.last_entry_read || '';
  const days = last ? Math.round((Date.parse(today + 'T12:00:00Z') - Date.parse(last + 'T12:00:00Z')) / 864e5) : null;
  const lessons = (student.lesson_dates || []).filter(d => d >= today).sort();
  const lastRecapUsed = (reviews || []).filter(r => r.mode === 'recap').map(r => r.review_date).sort().pop() || '';
  return {
    id: student.id, name: student.name, language: student.language_app_key, archived: student.status === 'arquivado', linked: rbHasTarget(student),
    nextLesson: lessons[0] || '', hasAgenda: (student.lesson_dates || []).length > 0,
    pending: (items || []).filter(i => i.status === 'pendente').length, approved: (items || []).filter(i => i.status === 'aprovado').length,
    lastEntry: last, daysSinceEntry: days, recapGenerated: recap ? recap.class_date : '', recapUsed: lastRecapUsed,
    n30: r30.length, home30: r30.filter(r => r.via === 'casa').length, accuracy: rbPercent(ok, r30.length), errors30: wrong.length, topReason: topReason ? topReason[0] : '',
  };
}

// ---------- Markdown mínimo do Manual (tudo escapado; sem HTML cru) ----------
function rbInlineMd(s){
  let h = escapeHTML(s);
  h = h.replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
  return h;
}
function rbMarkdownToHTML(md){
  const lines = String(md || '').replace(/\r/g, '').split('\n'), out = [];
  let i = 0;
  while (i < lines.length){
    const ln = lines[i];
    if (/^```/.test(ln)){ const buf = []; i++; while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]); i++; out.push('<pre><code>' + escapeHTML(buf.join('\n')) + '</code></pre>'); continue; }
    const hd = /^(#{1,3})\s+(.*)$/.exec(ln);
    if (hd){ out.push(`<h${hd[1].length + 1}>${rbInlineMd(hd[2])}</h${hd[1].length + 1}>`); i++; continue; }
    if (/^\s*([-*])\s+/.test(ln)){ const buf = []; while (i < lines.length && /^\s*([-*])\s+/.test(lines[i])) buf.push('<li>' + rbInlineMd(lines[i++].replace(/^\s*[-*]\s+/, '')) + '</li>'); out.push('<ul>' + buf.join('') + '</ul>'); continue; }
    if (/^\s*\d+\.\s+/.test(ln)){ const buf = []; while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) buf.push('<li>' + rbInlineMd(lines[i++].replace(/^\s*\d+\.\s+/, '')) + '</li>'); out.push('<ol>' + buf.join('') + '</ol>'); continue; }
    if (/^\s*\|.*\|\s*$/.test(ln) && i + 1 < lines.length && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1])){
      const cells = l => l.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
      const head = cells(ln); i += 2; const rows = [];
      while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) rows.push(cells(lines[i++]));
      out.push('<div class="rb-md-table"><table><thead><tr>' + head.map(c => '<th>' + rbInlineMd(c) + '</th>').join('') + '</tr></thead><tbody>' + rows.map(r => '<tr>' + r.map(c => '<td>' + rbInlineMd(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>');
      continue;
    }
    if (/^\s*---+\s*$/.test(ln)){ out.push('<hr>'); i++; continue; }
    if (!ln.trim()){ i++; continue; }
    const buf = []; while (i < lines.length && lines[i].trim() && !/^(#{1,3}\s|```|\s*[-*]\s|\s*\d+\.\s|\s*\|)/.test(lines[i])) buf.push(lines[i++]);
    out.push('<p>' + buf.map(rbInlineMd).join('<br>') + '</p>');
  }
  return out.join('\n');
}

// ---------- gerenciar alunos e itens (migration 137; prévia aprovada em 2026-11-15) ----------
// Id do Google Doc a partir do link colado (".../document/d/<id>/edit") ou do próprio id. null se não parecer um id.
function rbNotebookIdFromInput(text){
  const s = String(text == null ? '' : text).trim();
  if (!s) return null;
  const m = s.match(/\/d\/([A-Za-z0-9_-]{20,})/);
  if (m) return m[1];
  return /^[A-Za-z0-9_-]{20,}$/.test(s) ? s : null;
}
function rbNotebookUrl(id){ return id ? 'https://docs.google.com/document/d/' + encodeURIComponent(id) + '/edit' : ''; }
const rbNormName = n => String(n == null ? '' : n).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
// Pares de fichas do mesmo idioma que parecem a mesma pessoa: mesmo caderno, ou um nome começando pelo outro (palavras inteiras, ex. "Luana" e "Luana Baionne").
// `dismissed` = lista de "idA|idB" que a professora marcou "Não é duplicado". Quem fica: a que tem conta/turma, depois a ativa, depois a de nome mais completo.
function rbDuplicatePairs(students, dismissed){
  const list = (students || []).slice(), skip = new Set(dismissed || []), out = [];
  for (let a = 0; a < list.length; a++){
    for (let b = a + 1; b < list.length; b++){
      const x = list[a], y = list[b];
      if (x.language_app_key !== y.language_app_key) continue;
      if (skip.has(x.id + '|' + y.id) || skip.has(y.id + '|' + x.id)) continue;
      const nx = rbNormName(x.name), ny = rbNormName(y.name);
      const sameNotebook = !!(x.notebook_id && x.notebook_id === y.notebook_id);
      const prefix = !!(nx && ny && (nx === ny || (nx + ' ').startsWith(ny + ' ') || (ny + ' ').startsWith(nx + ' ')));
      if (!sameNotebook && !prefix) continue;
      const score = s => (rbHasTarget(s) ? 2 : 0) + (s.status === 'arquivado' ? 0 : 1);
      const sx = score(x), sy = score(y);
      const yWins = sy > sx || (sy === sx && ny.length > nx.length); // empate: fica a ficha de nome mais completo
      out.push(yWins ? { keep: y, drop: x } : { keep: x, drop: y });
    }
  }
  return out;
}
// Item que entra no "marcar todos" do lote: pendente, não sensível e sem pedido aberto da aluna.
function rbBatchSelectable(item, openRequests){
  return !!(item && item.status === 'pendente' && !item.sensitive && !(openRequests && openRequests.length));
}
// Outros alunos (mesmo idioma, ativos) para onde um item pode ser movido.
function rbMoveTargets(students, item){
  return (students || []).filter(s => s.id !== item.bank_student_id && s.language_app_key === item.language_app_key && s.status !== 'arquivado');
}
// Mensagem (chave i18n sem o prefixo "rb.") para os erros das RPCs de gerenciamento.
function rbManageErrKey(message){
  const m = String(message || '');
  for (const k of ['different_targets', 'has_card_other_recipient', 'duplicate_has_card', 'duplicate_in_target', 'language_mismatch', 'has_progress', 'has_card', 'same_student', 'not_authorized']){
    if (m.indexOf(k) >= 0) return 'err.' + k;
  }
  return null;
}

// ---------- Etapa 3: o que a aluna digitou ao errar (143) e itens que ela erra muito ----------
// Respostas de um item, da mais recente para a mais antiga (aula e casa juntas; mesma ordem do carregamento do Banco).
function rbItemReviews(reviews, itemId){
  return (reviews || []).filter(r => r.item_id === itemId).slice().sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
}
// O que foi digitado ao errar (só o estudo em casa guarda; até `limit`), do mais recente para o mais antigo.
function rbTypedAttempts(reviews, itemId, limit){
  return rbItemReviews(reviews, itemId).filter(r => r.typed_text).slice(0, limit || 5);
}
// Resposta com que o texto digitado é comparado: a lacuna no cartão de lacuna; a resposta nos outros.
function rbTypedExpected(item){
  const i = rbNormalizeItem(item);
  return rbCardMode(i) === 'cloze' && i.gap_word ? i.gap_word : i.answer;
}
// Erros seguidos mais recentes de um item. Turma: conta por pessoa e vale a pessoa com mais erros seguidos (o erro de uma
// não some porque a outra acertou depois). Ficha individual: todas as respostas são da mesma pessoa.
function rbMissStreak(reviews, itemId){
  const by = {};
  rbItemReviews(reviews, itemId).forEach(r => { const k = r.student_id || '-'; (by[k] = by[k] || []).push(r); });
  let best = 0;
  Object.values(by).forEach(list => { let n = 0; for (const r of list){ if (r.outcome !== 'errou') break; n++; } if (n > best) best = n; });
  return best;
}
// Aba Erros (decisão da autora, 2026-10-19): o item sai de Erros só depois de 2 acertos seguidos (aula e casa juntas).
// Entra se, para alguma pessoa, o último erro ainda não foi seguido de 2 'acertou' (Com ajuda quebra a sequência: só contam
// os acertos mais novos que ela). Item sem respostas gravadas mas com last_result 'errou' (importado) continua em Erros.
const RB_ERRORS_CLEAR_HITS = 2;
function rbInErros(reviews, item){
  const mine = rbItemReviews(reviews, item.id);
  if (!mine.length) return item.last_result === 'errou';
  const by = {};
  mine.forEach(r => { const k = r.student_id || '-'; (by[k] = by[k] || []).push(r); });
  return Object.values(by).some(list => {
    let hits = 0, broken = false;
    for (const r of list){
      if (r.outcome === 'errou') return hits < RB_ERRORS_CLEAR_HITS;
      if (r.outcome === 'ajuda') broken = true;
      else if (r.outcome === 'acertou' && !broken) hits++;
    }
    return false;
  });
}
function rbErrosItems(items, reviews, limit){
  return (items || []).filter(i => i.status === 'aprovado' && rbInErros(reviews, i))
    .sort((a, b) => String(b.last_review_date || '').localeCompare(String(a.last_review_date || '')))
    .slice(0, limit || 30);
}
const RB_MISS_STREAK_ALERT = 3;
// Itens não cortados que a aluna errou as últimas 3 vezes ou mais (pode ser o cartão que está mal feito), mais erros primeiro.
function rbStrugglingItems(items, reviews, min){
  const lim = min || RB_MISS_STREAK_ALERT;
  return (items || []).filter(i => i.status !== 'cortado')
    .map(i => ({ item: i, streak: rbMissStreak(reviews, i.id) }))
    .filter(x => x.streak >= lim)
    .sort((a, b) => b.streak - a.streak);
}
