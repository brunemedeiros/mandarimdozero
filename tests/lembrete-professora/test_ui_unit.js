// Node/VM -- peças de "Escrever lembrete" (shared/admin-reminder-ui.js) e o botão nas listas da Visão Geral (shared/admin-overview-ui.js):
// rascunhos A/B/C em pt e en, sem nome, 1 dia, motivo de bloqueio, avisos, escape, só "Nenhum" e "Parado" ganham o botão.
// Textos do catálogo REAL pt-BR. Uso: node tests/lembrete-professora/test_ui_unit.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const { installT } = require('../i18n/vm-t.js');
const ROOT = path.join(__dirname, '..', '..');
let pass = 0, fail = 0;
const check = (name, cond, x) => { if (cond) pass++; else { fail++; console.log('FALHA:', name, x !== undefined ? JSON.stringify(x).slice(0, 400) : ''); } };
const ctx = { console, Date, Math, JSON, Number, String, Array, Object, Set, Infinity, Intl, isNaN,
  escapeHTML: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;') };
installT(ctx);
ctx.fmtDate = (d, o) => new Intl.DateTimeFormat('pt-BR', o).format(d);
ctx.fmtNumber = (n, o) => new Intl.NumberFormat('pt-BR', o).format(n);
vm.createContext(ctx);
for (const f of ['languages/registry.js', 'shared/admin-overview-ui.js', 'shared/admin-reminder-ui.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx);
const run = (code, vars) => { Object.assign(ctx, vars || {}); return vm.runInContext(code, ctx); };
const C = (o) => Object.assign({ can_send: true, reason: null, display_name: 'Ana Souza', ui_lang: 'pt-BR', language: 'frances', days: 12, variant: 'A', student_id: 'u1' }, o || {});

// ---- rascunhos ----
let d = run('remDraft(X)', { X: C() });
check('A pt: assunto', d.subject === 'Ana, passei para dar um oi 👋', d);
check('A pt: primeiro nome, dias e idioma', d.body.startsWith('Oi, Ana!\n\nVi que faz 12 dias que você não estuda francês por aqui.'), d.body);
check('A pt: texto aprovado', d.body.includes('Seu progresso está guardadinho, do jeitinho que você deixou.') && d.body.includes('Uma revisão rápida já ajuda a não esquecer.'));
d = run('remDraft(X)', { X: C({ variant: 'B', days: 1, language: 'mandarim' }) });
check('B pt: assunto com o idioma', d.subject === 'Ana, sinto falta de você no mandarim', d);
check('B pt: 1 dia no singular', d.body.includes('Faz 1 dia que você não aparece'), d.body);
check('B pt: cartões na Revisão', d.body.includes('eles estão te esperando na Revisão'));
d = run('remDraft(X)', { X: C({ variant: 'C', days: null }) });
check('C pt: sem "faz N dias"', d.subject === 'Ana, seu francês está te esperando' && !/\bdias?\b/.test(d.body) && d.body.includes('ainda não começou a estudar francês pelo site'), d);
d = run('remDraft(X)', { X: C({ display_name: '' }) });
check('sem nome: "Oi!" e assunto sem vírgula', d.body.startsWith('Oi!\n\n') && d.subject === 'Passei para dar um oi 👋', d);
d = run('remDraft(X)', { X: C({ display_name: '@bia_s' }) });
check('nome de @: tira o @', d.subject.startsWith('Bia_s,'), d);
const NO_PT = /\b(você|não|está|aulas|cartões|Revisão|Oi|francês|mandarim|dias?)\b/i;
for (const v of ['A', 'B', 'C']){
  d = run('remDraft(X)', { X: C({ ui_lang: 'en', variant: v, days: v === 'C' ? null : 9 }) });
  check(`${v} en: sem português`, !NO_PT.test(d.subject + ' ' + d.body), (d.subject + d.body).match(NO_PT));
  check(`${v} en: começa com Hi`, d.body.startsWith('Hi, Ana!'));
}
check('en: French e 9 days', run('remDraft(X).body', { X: C({ ui_lang: 'en', days: 9 }) }).includes("it's been 9 days since you last studied French"));
check('en: Mandarin Chinese', run('remDraft(X).subject', { X: C({ ui_lang: 'en', variant: 'B', language: 'mandarim' }) }) === 'Ana, I miss seeing you study Mandarin Chinese');

// ---- janela ----
let h = run('remFormHTML(X, remDraft(X))', { X: C({ display_name: '<i>Ana</i>' }) });
check('janela: título com nome escapado', h.includes('Lembrete para &lt;i&gt;Ana&lt;/i&gt;') && !h.includes('<i>Ana'));
check('janela: info com dias, e-mail e texto', h.includes('12 dias sem estudar') && h.includes('E-mail em português') && h.includes('Texto A (sem cartões seus)'), h.match(/data-rem-info[^>]*>([^<]*)/));
check('janela: campos ligados e Enviar ligado', h.includes('id="lembrete-assunto" maxlength="120" value=') && !/data-rem-enviar disabled/.test(h) && !h.includes('btn-motivo'));
check('janela: nota do botão e contato@', h.includes('entram sozinhos') && h.includes('contato@'));
check('janela: sem onclick (CSP)', !/onclick=/i.test(h));
h = run('remFormHTML(X, remDraft(X))', { X: C({ ui_lang: 'en', auto_recent: true, last_auto_at: '2026-11-28T22:00:00Z', last_class_date: '2026-11-25' }) });
check('aviso: site em inglês', h.includes('data-rem-aviso="ingles"') && h.includes('E-mail em inglês'));
check('aviso: automático recente com data', h.includes('data-rem-aviso="automatico"') && h.includes('28/11'), h.match(/automático[^<]*/));
check('aviso: última aula', h.includes('data-rem-aviso="aula"') && h.includes('25/11'));
h = run('remFormHTML(X, remDraft(X))', { X: C({ variant: 'C', days: null }) });
check('nunca estudou: info', h.includes('Nunca estudou pelo site') && h.includes('Texto C'));
h = run('remFormHTML(X, remDraft(X))', { X: C({ can_send: false, reason: 'weekly_limit', last_manual_at: '2026-11-27T13:00:00Z', next_allowed_at: '2026-12-04T13:00:00Z' }) });
check('limite: Enviar desligado com motivo e datas', /data-rem-enviar disabled/.test(h) && h.includes('data-rem-motivo="weekly_limit"') && h.includes('27/11') && h.includes('04/12'), h.match(/btn-motivo[^<]*<?/));
check('limite: campos desligados', h.includes('id="lembrete-texto" rows="10" maxlength="2000" disabled'));
// Português (175, P-086, 2026-12-10): A e B iguais aos outros idiomas; C sem "lição"; A desativado pelo servidor (no_cards)
d = run('remDraft(X)', { X: C({ ui_lang: 'en', language: 'portugues', variant: 'A' }) });
check('pt A en: idioma Portuguese', d.body.includes('since you last studied Portuguese here'), d.body);
d = run('remDraft(X)', { X: C({ ui_lang: 'en', language: 'portugues', variant: 'B' }) });
check('pt B en: assunto', d.subject === 'Ana, I miss seeing you study Portuguese' && d.body.includes('waiting for you in Review'), d);
d = run('remDraft(X)', { X: C({ ui_lang: 'en', language: 'portugues', variant: 'C', days: null }) });
check('pt C en: sem lição', d.subject === 'Ana, your Portuguese is waiting for you' && !/lesson/i.test(d.body) && d.body.includes('review what we cover in class'), d);
// P-127 (2026-12-10): no pt-BR o C do /pt também não fala em lição
d = run('remDraft(X)', { X: C({ ui_lang: 'pt-BR', language: 'portugues', variant: 'C', days: null }) });
check('pt C pt-BR: sem lição', d.subject === 'Ana, seu português está te esperando' && !/lição/i.test(d.body) && d.body.includes('revisa o que a gente vê na aula'), d);
d = run('remDraft(X)', { X: C({ ui_lang: 'pt-BR', language: 'frances', variant: 'C', days: null }) });
check('fr C pt-BR: segue com a lição', d.body.includes('lição rapidinha'), d);
d = run('remDraft(X)', { X: C({ ui_lang: 'en', language: 'frances', variant: 'C', days: null }) });
check('fr C en: segue com a lição', d.body.includes('quick lesson') && d.body.includes('studying French'), d);
check('pt no_cards: motivo com o nome', run('remReasonText(X)', { X: C({ can_send: false, reason: 'no_cards', language: 'portugues' }) }).includes('Ana Souza'));
check('pt no_cards: erro do envio', !run("remSendErrorText('no_cards')").includes('admin.overview'));
for (const r of ['email_off', 'daily_cap', 'no_email', 'language_unavailable', 'no_cards', 'not_linked', 'xyz']){
  const txt = run('remReasonText(X)', { X: C({ can_send: false, reason: r }) });
  check(`motivo ${r} tem texto`, typeof txt === 'string' && txt.length > 10 && !txt.includes('admin.overview'), txt);
}
check('e-mail desligado cita o nome', run('remReasonText(X)', { X: C({ can_send: false, reason: 'email_off' }) }).startsWith('Ana Souza desligou'));
h = run('remDoneHTML(X, { status: "sent", at: "2026-11-29T15:00:00Z" })', { X: C() });
check('enviado: confirmação com data', h.includes('data-rem-resultado="sent"') && h.includes('29/11'));
h = run('remDoneHTML(X, { status: "unknown" })', { X: C() });
check('sem confirmação: aviso', h.includes('data-rem-resultado="unknown"') && h.includes('conta como enviado'));
check('erro conhecido', run('remSendErrorText("weekly_limit")').includes('7 dias'));
check('erro desconhecido = genérico', run('remSendErrorText("xpto")') === run('t("admin.overview.rem.err.generic")'));

// ---- botão nas listas ----
const P = { user_id: 'u1', display_name: 'Ana', username: 'ana', days: 0 };
check('sem info: sem botão', run('remListButtonHTML(P, null)', { P }) === '');
let b = run('remListButtonHTML(P, { lang: "frances", recent: null })', { P });
check('botão com aluno e idioma', b.includes('data-aov-lembrete="u1"') && b.includes('data-aov-lembrete-lang="frances"') && b.includes('Escrever lembrete'));
b = run('remListButtonHTML(P, { lang: "frances", recent: { at: "2026-11-27T13:00:00Z", status: "sent" } })', { P });
check('enviado recente aparece', b.includes('Lembrete enviado em 27/11'));
b = run('remListButtonHTML(P, { lang: "frances", recent: { at: "2026-11-27T13:00:00Z", status: "error" } })', { P });
check('envio com erro não aparece como enviado', !b.includes('enviado'));
b = run('remListButtonHTML(P, { lang: "frances", recent: { at: "2026-11-27T13:00:00Z", status: "pending" } })', { P });
check('P-053: pending aparece sem confirmação, não como enviado', b.includes('Envio sem confirmação em 27/11') && !b.includes('Lembrete enviado'));
b = run('remListButtonHTML(P, { lang: "frances", recent: { at: "2026-11-27T13:00:00Z", status: "unknown" } })', { P });
check('P-053: unknown aparece sem confirmação', b.includes('Envio sem confirmação em 27/11'));

const STATS = { totals: { accounts: 2, active: 1, new_accounts: 0, premium: 0, engagement_avg: 1 }, series: [], plans: { free: 2, premium: 0 },
  engagement: { nenhum: [{ user_id: 'u1', display_name: 'Ana', days: 0 }], baixo: [{ user_id: 'u2', display_name: 'Bia', days: 1 }], medio: [], alto: [], altissimo: [] } };
const remindFor = (p, lang) => ({ lang: lang || 'frances', recent: null });
let eng = run('aovEngagementHTML(S, "nenhum", () => true, R)', { S: STATS, R: remindFor });
check('Nenhum: botão de lembrete', eng.includes('data-aov-lembrete="u1"') && eng.includes('data-aov-ficha="u1"'));
eng = run('aovEngagementHTML(S, "baixo", () => true, R)', { S: STATS, R: remindFor });
check('Baixo: sem botão de lembrete', !eng.includes('data-aov-lembrete') && eng.includes('data-aov-ficha="u2"'));
eng = run('aovEngagementHTML(S, "nenhum", () => true, null)', { S: STATS });
check('sem remindFor (Outras contas): sem botão', !eng.includes('data-aov-lembrete'));
const SIT = { loading: false, rows: [
  { link: { student_id: 'u1', display_name: 'Ana', language_app_key: 'frances' }, situation: 'stopped', days: 9 },
  { link: { student_id: 'u3', display_name: 'Cris', language_app_key: 'frances' }, situation: 'warn', days: 5 }] };
let sit = run('aovSituationHTML(S, "stopped", R)', { S: SIT, R: remindFor });
check('Parado: botão com o idioma do vínculo', sit.includes('data-aov-lembrete="u1"') && sit.includes('data-aov-lembrete-lang="frances"'));
sit = run('aovSituationHTML(S, "warn", R)', { S: SIT, R: remindFor });
check('Atenção: sem botão (decisão da autora)', !sit.includes('data-aov-lembrete'));
sit = run('aovSituationHTML(S, "stopped", R)', { S: SIT, R: () => null });
check('Português (remindFor nulo): sem botão', !sit.includes('data-aov-lembrete'));

console.log(`Lembrete da professora (peças da tela): ${pass}/${pass + fail} ${fail ? 'FALHOU' : 'ok'}`);
process.exit(fail ? 1 : 0);
