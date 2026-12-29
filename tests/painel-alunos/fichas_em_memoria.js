// Fichas em memória e as chamadas que a tela faz ao banco (insert/update de review_bank_students e as RPCs da 173).
const MONTAR = (appKey) => {
  window.__fichas = [
    { id: 'f-teo', name: 'Teodoro', language_app_key: 'portugues', reference_language: 'en', status: 'ativo', agent_managed: false, notebook_id: null,
      agenda_names: ['Teodoro', 'Teodoro Lima (Teo)'], linked_student_id: null, classroom_id: null, last_entry_read: null, waiting_google: 3, waiting_notion: 3 },
    { id: 'f-jakob', name: 'Jakob', language_app_key: 'portugues', reference_language: 'en', status: 'arquivado', agent_managed: false, notebook_id: null,
      agenda_names: ['Jakob'], linked_student_id: null, classroom_id: null, last_entry_read: null, lessons: 38 },
    { id: 'f-helena', name: 'Helena Duarte', language_app_key: appKey, reference_language: 'pt', status: 'ativo', agent_managed: true, notebook_id: null,
      agenda_names: [], linked_student_id: 's3', classroom_id: null, last_entry_read: null },
  ];
  window.__chamadas = [];
  rosterLoad = async () => { ROSTER.list = JSON.parse(JSON.stringify(window.__fichas)); ROSTER.loaded = true; };
  const rpc0 = supabaseClient.rpc.bind(supabaseClient);
  supabaseClient.rpc = async (n, a) => {
    if (n === 'link_review_bank_student'){ const f = window.__fichas.find(x => x.id === a.p_bank_student_id); if (f) f.linked_student_id = a.p_student_id; window.__chamadas.push('ligar:' + a.p_bank_student_id); return { data: { ok: true }, error: null }; }
    if (n === 'teacher_refresh_waiting'){ window.__chamadas.push('refresh'); return { data: window.__refreshFalha ? { error: 'reread_failed', parts: ['google'] } : { ok: true }, error: null }; }
    if (n === 'teacher_invite_conflict_dismiss'){ const f = window.__fichas.find(x => x.id === a.p_bank_student_id); if (f) delete f.invite_conflict; window.__chamadas.push('dispensar:' + a.p_bank_student_id); return { data: { ok: true, cleared: 1 }, error: null }; }
    if (n === 'merge_review_bank_students'){ window.__chamadas.push('juntar:' + a.p_from + '>' + a.p_into + (a.p_dry_run ? ':ensaio' : '')); if (!a.p_dry_run) window.__fichas = window.__fichas.filter(x => x.id !== a.p_from); return { data: { ok: true }, error: null }; }
    if (n === 'teacher_card_invite_link'){ window.__chamadas.push('link:' + a.p_bank + (a.p_reset ? ':novo' : '')); return { data: { ok: true, code: a.p_reset ? 'novo222222' : 'abcdefghij' }, error: null }; }
    return rpc0(n, a);
  };
  const from0 = supabaseClient.from.bind(supabaseClient);
  supabaseClient.from = (tb) => {
    if (tb !== 'review_bank_students') return from0(tb);
    const q = { op: null, vals: null, conds: [] };
    const run = () => {
      if (q.op === 'insert'){ const row = Object.assign({ id: 'f-' + (window.__fichas.length + 1), status: 'ativo', agenda_names: [], agent_managed: false }, q.vals); window.__fichas.push(row); window.__chamadas.push('insert:' + row.name); return { data: row, error: null }; }
      const hits = window.__fichas.filter(f => q.conds.every(([k, v]) => f[k] === v));
      hits.forEach(f => Object.assign(f, q.vals)); window.__chamadas.push('update:' + hits.map(h => h.id).join('+'));
      return { data: hits[0] || null, error: null };
    };
    const b = {
      insert(v){ q.op = 'insert'; q.vals = v; return b; }, update(v){ q.op = 'update'; q.vals = v; return b; },
      eq(k, v){ q.conds.push([k, v]); return b; }, select(){ return b; }, maybeSingle(){ return Promise.resolve(run()); },
      then(ok, no){ return Promise.resolve(run()).then(ok, no); },
    };
    return b;
  };
};
module.exports = { MONTAR };
