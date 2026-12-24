#!/usr/bin/env node
// Aba Metas: o SITE DE VERDADE (arquivos de produção, Chromium) ligado ao STAGING real, pela internet. Nada é imitado.
// Autorizado pela autora em 2026-12-24 (só o Staging; contas fictícias zz; apagar tudo no fim). Plano: docs/metas-jornada-plano.md, 12.3 e 12.4.
//
// O site aponta para a produção; aqui o servidor local troca, SÓ na cópia servida ao navegador, o endereço e a chave de
// shared/supabase-client.js pelos do Staging (o arquivo do repositório não muda). Todo pedido para a produção é bloqueado e contado
// (tem que dar 0). A lista CSP das páginas cita só a produção, então o navegador do teste ignora a CSP (bypassCSP).
//
// Contas: zz-metas-site-a e zz-metas-site-b @example.invalid, criadas ANTES por SQL no Staging (só o hash da senha vai ao banco) e
// apagadas DEPOIS por SQL. A senha chega pela variável ZZ_METAS_SENHA e fica só na memória do processo.
//
// PARTE=1 (relógio de verdade): E0 troca de meta sem atividade, E1 leitura, E2 1→2, E3 gravação de lição, E4 2→1, E5 sem internet e
//   volta, E6 duas abas, E7 francês e chinês, E8 isolamento entre contas, E9 site em inglês.
// PARTE=2 (7/7): o banco só aceita registro de hoje ±2 dias, então a semana inteira (segunda 21 a domingo 27/12/2026) é semeada por SQL
//   ANTES (ver o fim deste arquivo) e o navegador abre com o relógio no domingo; a reserva claim_goal_week é a de verdade.
//
// Uso: ZZ_METAS_SENHA=... PARTE=1 node tests/metas-jornada/staging_site_playwright.js   (SHOTS=<pasta> grava capturas)
'use strict';
const { chromium } = require(require.resolve('playwright', { paths: [process.env.NODE_PATH || '/opt/node22/lib/node_modules'] }));
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const STG = 'ilfjzizjfcmhibkhwber', PROD = 'eigjocalzwamisgqilhg';
const URL_STG = `https://${STG}.supabase.co`;
const KEY = 'sb_publishable_dj4ZuaQsArPDc2BmCQa-pw_k_fJZSt6';
const SENHA = process.env.ZZ_METAS_SENHA, PARTE = String(process.env.PARTE || '1'), SHOTS = process.env.SHOTS || '';
// A = conta principal (começa sem nada); B = a outra conta do isolamento (pode já ter dias seus). Nomes por variável, para
// rodar de novo sem apagar nada no meio: ZZ_PRINCIPAL / ZZ_OUTRA (padrão: a = principal, b = outra).
const A = process.env.ZZ_PRINCIPAL || 'zz-metas-site-a@example.invalid', B = process.env.ZZ_OUTRA || 'zz-metas-site-b@example.invalid';
if (!SENHA) { console.error('ABORTADO: falta ZZ_METAS_SENHA'); process.exit(2); }
if (URL_STG.includes(PROD)) { console.error('ABORTADO: alvo não é o Staging'); process.exit(2); }
console.log(`PROJETO: ${STG} [STAGING]. Produção bloqueada.`);

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  let body = fs.readFileSync(f);
  if (p.endsWith('/shared/supabase-client.js')) {
    const s = String(body), t = s.replace(`https://${PROD}.supabase.co`, URL_STG).replace(/const SUPABASE_ANON_KEY = '[^']+'/, `const SUPABASE_ANON_KEY = '${KEY}'`);
    if (t === s || t.includes(PROD)) { res.writeHead(500); return res.end('troca do Staging falhou'); }
    body = Buffer.from(t);
  }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); res.end(body);
});

let pass = 0, fail = 0; const prodHits = [];
function check(label, cond, extra) { if (cond) { pass++; console.log('  ok   ', label); } else { fail++; console.log('  FALHOU', label, extra !== undefined ? JSON.stringify(extra).slice(0, 600) : ''); } }
const espera = (ms) => new Promise(r => setTimeout(r, ms));
const hojeSP = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(d);
const somaDia = (s, n) => { const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

// ---- acesso direto ao Staging pelo Node (mesma chave publicável do navegador; cada conta só vê o que é dela) ----
async function entrarNode(email) {
  const r = await fetch(`${URL_STG}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: SENHA }) });
  const j = await r.json(); if (!r.ok) throw new Error(`login falhou (${email}): ${j.error_description || j.msg || r.status}`);
  return { token: j.access_token, id: j.user.id };
}
const cab = (s) => ({ apikey: KEY, Authorization: `Bearer ${s.token}`, 'Content-Type': 'application/json' });
async function dias(s, curso, uid) {
  const r = await fetch(`${URL_STG}/rest/v1/daily_goal_days?course_key=eq.${encodeURIComponent(curso)}${uid ? `&user_id=eq.${uid}` : ''}&select=user_id,day,lesson_keys,review_done,goal&order=day`, { headers: cab(s) });
  const j = await r.json(); if (!r.ok) throw new Error('leitura: ' + JSON.stringify(j)); return j;
}
async function todosOsDias(s, uid) {
  const r = await fetch(`${URL_STG}/rest/v1/daily_goal_days?select=user_id,course_key,day,lesson_keys,review_done,goal&order=course_key,day${uid ? `&user_id=eq.${uid}` : ''}`, { headers: cab(s) });
  const j = await r.json(); if (!r.ok) throw new Error('leitura: ' + JSON.stringify(j)); return j;
}
async function semanas(s, uid) {
  const r = await fetch(`${URL_STG}/rest/v1/goal_week_celebrations?select=user_id,course_key,week_start${uid ? `&user_id=eq.${uid}` : ''}`, { headers: cab(s) });
  const j = await r.json(); if (!r.ok) throw new Error('leitura: ' + JSON.stringify(j)); return j;
}
const rpc = async (s, fn, args) => { const r = await fetch(`${URL_STG}/rest/v1/rpc/${fn}`, { method: 'POST', headers: cab(s), body: JSON.stringify(args) }); let j = null; try { j = await r.json(); } catch (_) {} return { status: r.status, body: j }; };
const linhaDe = (ls, dia) => ls.find(l => l.day === dia);

// ---- navegador ----
async function novoContexto(browser, lang, extra) {
  const ctx = await browser.newContext(Object.assign({ viewport: { width: 1200, height: 860 }, serviceWorkers: 'block', bypassCSP: true, locale: lang, timezoneId: 'America/Sao_Paulo' }, extra || {}));
  await ctx.addInitScript(({ lang }) => { try { localStorage.setItem('ui-language', lang); localStorage.setItem('ui-language-gate', lang); sessionStorage.setItem('age-ack-later', '1'); } catch (e) {} }, { lang });
  await ctx.route(/^https?:\/\//, r => { const u = r.request().url();
    if (u.includes(PROD)) { prodHits.push(u); return r.abort(); }
    if (/^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(u) || u.startsWith(URL_STG)) return r.continue();
    return r.abort(); });
  return ctx;
}
async function entrarNoNavegador(ctx, base, email) {
  const page = await ctx.newPage();
  await page.goto(`${base}/index.html`); await page.waitForFunction(() => typeof supabaseClient !== 'undefined', null, { timeout: 20000 });
  const r = await page.evaluate(async ([e, s]) => { const x = await supabaseClient.auth.signInWithPassword({ email: e, password: s }); return x.error ? 'erro: ' + x.error.message : x.data.user.id; }, [email, SENHA]);
  if (/^erro/.test(r)) throw new Error('login no navegador: ' + r);
  return page;
}
async function abrir(ctx, base, app, pagina, query) {
  const page = pagina || await ctx.newPage();
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await page.goto(`${base}/${app}/index.html${query || ''}`).catch(() => {});
  await page.waitForFunction(() => typeof CURRENT_USER !== 'undefined' && CURRENT_USER && CURRENT_USER.id && progressLoadedOk && window.MetaDiaria, null, { timeout: 30000 });
  await page.waitForFunction(() => { try { return MetaDiaria.resumo({}).curso && MetaDiaria.resumo({}).semana; } catch (e) { return false; } }, null, { timeout: 15000 });
  await page.waitForTimeout(2500); // MetaDiaria.carregar() lê o banco depois do progresso
  return { page, errs };
}
// Conta nova sem o curso: o site abre o seletor de cursos; escolher o curso e "Sou iniciante" cria o curso como numa aluna nova.
async function garantirCurso(page, base, rotulo, query) {
  await page.goto(`${base}/index.html${query || ''}`).catch(() => {}); await page.waitForTimeout(3500);
  const b = page.getByText(rotulo, { exact: true }).first();
  if (await b.isVisible().catch(() => false)) { await b.click().catch(() => {}); await page.waitForTimeout(3000);
    const ini = page.locator(':is(button,a,[role=button]):visible', { hasText: /iniciante|beginner/i }).first();
    if (await ini.isVisible().catch(() => false)) { await ini.click().catch(() => {}); await page.waitForTimeout(3000); } }
}
const TROCAR = (m) => { openStudyPlanModal(); STUDY_WIZARD.dailyLessonsGoal = m; saveStudyWizard(); };
// Lições que CONTAM para a meta (não ponto de verificação; 3+ palavras ou diálogo: a regra de finishCurrentLesson), na ordem da trilha.
// A 1ª rodada (2026-12-24) usou "a 4ª lição da unidade", que era o ponto de verificação e não conta: erro do teste, não do site.
const CONCLUIR = (n) => {
  const lista = []; UNITS.forEach(u => (u.lessons || []).forEach((l, i) => { if (!l.isCheckpoint && ((l.vocabIdx?.length || 0) >= 3 || l.includesDialogue)) lista.push({ u, l, i }); }));
  const { u, l, i } = lista[n];
  STATE.currentUnitId = u.id;
  STATE.unitProgress[u.id] = Object.assign({ unlocked: true, started: true, completed: false, lessonMisses: {} }, STATE.unitProgress[u.id] || {}, { lessonIdx: i });
  STEP_STATE.lessonReview = null;
  STEP_STATE.acq = Object.assign({}, STEP_STATE.acq || {}, { lessonScore: { correct: 3, total: 3 } });
  finishCurrentLesson(u);
  return u.id + '/' + l.id;
};
const CHAVE = (n) => { const lista = []; UNITS.forEach(u => (u.lessons || []).forEach(l => { if (!l.isCheckpoint && ((l.vocabIdx?.length || 0) >= 3 || l.includesDialogue)) lista.push(u.id + '/' + l.id); })); return lista[n]; };
const RESUMO = () => { const r = MetaDiaria.resumo({ revisaoHoje: dailyReviewDoneForGoal(), licoesFaltando: 10, prazo: null });
  return { curso: r.curso, meta: r.meta, metaAtual: r.metaAtual, hoje: r.hoje, dias: r.semana.dias.map(d => ({ dia: d.dia, estado: d.estado, licoes: d.licoes, meta: d.meta })),
    completos: r.semana.completos, segunda: r.semana.segunda, chip: ((document.getElementById('daily-goal-chip') || {}).textContent || '').replace(/\s+/g, ' ').trim(),
    local: { data: STATE.daily.date, licoes: STATE.daily.lessonsForGoal, chaves: (STATE.daily.goalCountedLessonKeys || []).slice() } }; };
const esperarAte = async (fn, ms = 8000) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { v = await fn(); if (v) return v; await espera(400); } return v; };
async function foto(page, nome, sel) {
  if (!SHOTS) return;
  await page.setViewportSize({ width: 375, height: 812 });
  await page.evaluate(() => { switchTab('goals'); renderGoalsView(); }); await page.waitForTimeout(1500);
  await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /^(Entendi|Got it)$/.test(x.textContent.trim()) && x.offsetParent); if (b) b.click(); });
  await page.waitForTimeout(500);
  await page.evaluate(() => document.querySelectorAll('.app-modal-overlay, #streak-modal-overlay, #novidades-overlay').forEach(e => { e.style.display = 'none'; }));
  const alvo = sel ? page.locator(sel) : page;
  await alvo.screenshot({ path: path.join(SHOTS, nome + '.png') }).catch(e => console.log('  (captura falhou: ' + e.message + ')'));
  await page.setViewportSize({ width: 1200, height: 860 });
}

async function parte1(browser, base) {
  const sa = await entrarNode(A), sb = await entrarNode(B);
  const HOJE = hojeSP(), ONTEM = somaDia(HOJE, -1);
  console.log(`hoje (São Paulo) = ${HOJE}; conta A = ${sa.id.slice(0, 8)}…, conta B = ${sb.id.slice(0, 8)}…`);
  check('início: conta A sem nenhum registro do dia nem semana reservada', (await todosOsDias(sa)).length === 0 && (await semanas(sa)).length === 0);

  const ctx = await novoContexto(browser, 'pt-BR');
  const login = await entrarNoNavegador(ctx, base, A);
  await garantirCurso(login, base, 'Francês');
  const { page, errs } = await abrir(ctx, base, 'fr', login);

  // E0: meta trocada sem atividade (0 → 1): grava a meta na hora, não conta como estudo
  await page.evaluate(TROCAR, 1);
  let fr = await esperarAte(async () => { const l = linhaDe(await dias(sa, 'frances'), HOJE); return l && l.goal === 1 ? l : null; });
  let tela = await page.evaluate(RESUMO);
  check('E0 meta 0→1 sem atividade: o banco grava a meta do dia na hora, sem lição nem revisão', fr && fr.goal === 1 && fr.lesson_keys.length === 0 && fr.review_done === false, fr);
  check('E0 a troca não conta como estudo: hoje continua "vazio" na semana', tela.dias.find(d => d.dia === HOJE).estado === 'vazio' && tela.hoje.licoes === 0, tela.dias);

  // E1: leitura. Um registro de ontem gravado pela conta A por fora (outro aparelho) aparece no site depois de recarregar.
  const r1 = await rpc(sa, 'record_daily_goal', { p_course_key: 'frances', p_day: ONTEM, p_lesson_keys: ['U1/zz1'], p_review: true, p_goal: 1 });
  await abrir(ctx, base, 'fr', page);
  tela = await page.evaluate(RESUMO);
  const ontemTela = tela.dias.find(d => d.dia === ONTEM);
  check('E1 leitura: o registro de ontem feito em outro aparelho aparece no site (completo, 1 lição)', r1.status < 300 && ontemTela && ontemTela.estado === 'completo' && ontemTela.licoes === 1, { r1: r1.status, ontemTela });

  // E2: 1 → 2 sem atividade
  await page.evaluate(TROCAR, 2);
  fr = await esperarAte(async () => { const l = linhaDe(await dias(sa, 'frances'), HOJE); return l && l.goal === 2 ? l : null; });
  check('E2 meta 1→2: o banco passa a guardar 2, ainda sem lição', fr && fr.goal === 2 && fr.lesson_keys.length === 0, fr);

  // E3: gravação de uma lição pelo fluxo real
  const k1 = await page.evaluate(CONCLUIR, 0);
  fr = await esperarAte(async () => { const l = linhaDe(await dias(sa, 'frances'), HOJE); return l && l.lesson_keys.length === 1 ? l : null; });
  check(`E3 lição real gravada no curso francês com a chave publicada ${k1}`, fr && JSON.stringify(fr.lesson_keys) === JSON.stringify([k1]) && fr.goal === 2, fr);

  // E4: 2 → 1 depois da lição: o dia continua pedindo 2 (tela, chip e banco)
  // O chip mora na trilha e é redesenhado quando a aluna volta da tela "Lição concluída" pelo Continuar (renderUnitsGrid). O teste
  // conclui a lição por código, sem abrir a tela da lição; então toca no Continuar de verdade (o mesmo tratador do botão) antes de ler.
  // Na 1ª rodada (2026-12-24) o teste leu o chip sem voltar para a trilha e viu o desenho antigo "0/2": falha do teste.
  await page.evaluate(() => document.getElementById('step-next-btn').click()); await page.waitForTimeout(800);
  await page.evaluate(TROCAR, 1); await page.waitForTimeout(1500);
  fr = linhaDe(await dias(sa, 'frances'), HOJE);
  tela = await page.evaluate(RESUMO);
  check('E4 meta 2→1: o banco continua com 2 e a tela de hoje usa 2 (1 de 2, parcial)', fr.goal === 2 && tela.meta === 2 && tela.metaAtual === 1 && tela.hoje.licoes === 1 && tela.dias.find(d => d.dia === HOJE).estado === 'parcial', { fr, meta: tela.meta, metaAtual: tela.metaAtual, chip: tela.chip });
  check('E4 o chip mostra "1/2"', /1\s*\/\s*2/.test(tela.chip || ''), { chip: tela.chip, local: tela.local });
  await foto(page, 'stg-fr-metas-1de2', '#study-plan-card');

  // E5: sem internet. A lição conta na tela, vai para a fila do aparelho e o banco não muda; a internet volta e a fila esvazia.
  const k2 = await page.evaluate(CHAVE, 1);
  await ctx.setOffline(true);
  await page.evaluate((k) => { registerDailyLessonForGoal(k, true); try { saveState(); } catch (e) {} }, k2);
  await page.waitForTimeout(2500);
  const filaOff = await page.evaluate((id) => localStorage.getItem('meta-diaria-fila:' + id + ':frances'), sa.id);
  const bancoOff = linhaDe(await dias(sa, 'frances'), HOJE);
  tela = await page.evaluate(RESUMO);
  check('E5 sem internet: a lição entra na fila do aparelho, o banco fica como estava e a tela já mostra 2 de 2',
    filaOff && JSON.parse(filaOff).some(p => (p.licoes || []).includes(k2)) && bancoOff.lesson_keys.length === 1 && tela.hoje.licoes === 2, { filaOff, banco: bancoOff.lesson_keys, licoes: tela.hoje.licoes });
  await ctx.setOffline(false);
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  fr = await esperarAte(async () => { const l = linhaDe(await dias(sa, 'frances'), HOJE); return l && l.lesson_keys.length === 2 ? l : null; }, 15000);
  const filaDepois = await page.evaluate((id) => localStorage.getItem('meta-diaria-fila:' + id + ':frances'), sa.id);
  check('E5 internet volta: a fila é enviada, o banco fica com as 2 lições (sem repetir) e a fila esvazia', fr && new Set(fr.lesson_keys).size === 2 && fr.lesson_keys.includes(k2) && !filaDepois, { fr, filaDepois });

  // E6: duas abas da mesma conta. Cada aba conclui uma lição diferente quase ao mesmo tempo; a revisão é feita só na aba 1.
  const aba2 = await abrir(ctx, base, 'fr');
  const [k3, k4] = await Promise.all([page.evaluate(CONCLUIR, 2), aba2.page.evaluate(CONCLUIR, 3)]);
  await page.evaluate(() => { registerDailyReviewCard(); renderDailyGoalChip(); });
  fr = await esperarAte(async () => { const l = linhaDe(await dias(sa, 'frances'), HOJE); return l && l.lesson_keys.length === 4 && l.review_done ? l : null; }, 15000);
  const todas = await dias(sa, 'frances');
  check('E6 duas abas: o banco junta as 4 lições (nenhuma perdida, nenhuma repetida) e a revisão; uma linha só por dia',
    fr && new Set(fr.lesson_keys).size === 4 && [k1, k2, k3, k4].every(k => fr.lesson_keys.includes(k)) && fr.review_done && todas.filter(l => l.day === HOJE).length === 1, { fr, k3, k4 });
  await abrir(ctx, base, 'fr', aba2.page);
  const t2 = await aba2.page.evaluate(RESUMO);
  check('E6 a aba 2, ao recarregar, mostra o mesmo dia que o banco (4 lições, revisão feita, meta 2, completo)', t2.hoje.licoes === 4 && t2.hoje.revisao && t2.meta === 2 && t2.dias.find(d => d.dia === HOJE).estado === 'completo', t2.hoje);

  // E7: chinês na mesma conta: registro separado; o francês não muda
  const frAntes = JSON.stringify(await dias(sa, 'frances'));
  const zh = await abrir(ctx, base, 'zh');
  await zh.page.evaluate(TROCAR, 1);
  const kz = await zh.page.evaluate(CONCLUIR, 0);
  const zhRow = await esperarAte(async () => { const l = linhaDe(await dias(sa, 'mandarim'), HOJE); return l && l.lesson_keys.length === 1 ? l : null; });
  const tz = await zh.page.evaluate(RESUMO);
  check(`E7 chinês: lição ${kz} gravada no curso "mandarim", meta 1, separada do francês`, zhRow && zhRow.lesson_keys[0] === kz && zhRow.goal === 1 && tz.curso === 'mandarim' && tz.hoje.licoes === 1, { zhRow, curso: tz.curso });
  check('E7 o registro do francês continua igual depois do chinês', JSON.stringify(await dias(sa, 'frances')) === frAntes);
  await foto(zh.page, 'stg-zh-metas', '#study-plan-card');

  // E9: site em inglês (curso frances@en): outro registro
  const ctxEn = await novoContexto(browser, 'en');
  const loginEn = await entrarNoNavegador(ctxEn, base, A);
  // ?ui=en (ferramenta de teste do site) vence o idioma gravado na conta nesta aba; a conta ainda não tem o curso em inglês.
  await garantirCurso(loginEn, base, 'French', '?ui=en');
  const en = await abrir(ctxEn, base, 'fr', loginEn, '?ui=en');
  await en.page.evaluate(TROCAR, 1);
  const ke = await en.page.evaluate(CONCLUIR, 0);
  const enRow = await esperarAte(async () => { const l = linhaDe(await dias(sa, 'frances@en'), HOJE); return l && l.lesson_keys.length === 1 ? l : null; });
  const te = await en.page.evaluate(RESUMO);
  check(`E9 site em inglês: lição ${ke} gravada no curso "frances@en", separada do francês em português`, enRow && te.curso === 'frances@en' && JSON.stringify(await dias(sa, 'frances')) === frAntes, { enRow, curso: te.curso });

  // E8: isolamento. A conta B, num aparelho próprio, não vê nada da A e o que ela grava não mexe na A.
  const aTudo = JSON.stringify(await todosOsDias(sa));
  const ctxB = await novoContexto(browser, 'pt-BR');
  const loginB = await entrarNoNavegador(ctxB, base, B);
  await garantirCurso(loginB, base, 'Francês');
  const pb = await abrir(ctxB, base, 'fr', loginB);
  const tb = await pb.page.evaluate(RESUMO);
  const bAntes = await todosOsDias(sb);
  const bHoje = linhaDe(bAntes.filter(l => l.course_key === 'frances'), HOJE);
  const chavesA = (linhaDe(await dias(sa, 'frances'), HOJE) || { lesson_keys: [] }).lesson_keys;
  check('E8 a outra conta abre o site e vê só os próprios dias (nenhuma lição da conta principal)',
    bAntes.every(l => l.user_id === sb.id) && tb.hoje.licoes === (bHoje ? bHoje.lesson_keys.length : 0) && !tb.local.chaves.some(k => chavesA.includes(k) && !(bHoje && bHoje.lesson_keys.includes(k))), { hoje: tb.hoje.licoes, bHoje, local: tb.local });
  check('E8 a outra conta, pedindo direto as linhas da principal pelo id, recebe lista vazia (nas duas tabelas)', (await todosOsDias(sb, sa.id)).length === 0 && (await semanas(sb, sa.id)).length === 0);
  await pb.page.evaluate(TROCAR, 1);
  const kb = await pb.page.evaluate(CONCLUIR, 5);
  const bRow = await esperarAte(async () => { const l = linhaDe(await dias(sb, 'frances'), HOJE); return l && l.lesson_keys.includes(kb) ? l : null; });
  check(`E8 a lição da outra conta (${kb}) fica só nela; a conta principal não muda nada`, bRow && bRow.user_id === sb.id && JSON.stringify(await todosOsDias(sa)) === aTudo && (await todosOsDias(sb)).every(l => l.user_id === sb.id), bRow);
  // claim_goal_week (186) não confere se a semana está completa: só garante UMA comemoração por semana e curso, na conta de quem chama
  // (auth.uid()). Aqui se prova o isolamento: a reserva da B fica na B e a A continua sem semana reservada. Ver plano, seção 7.
  const rB = await rpc(sb, 'claim_goal_week', { p_course_key: 'frances', p_week_start: (await page.evaluate(RESUMO)).segunda });
  const semB = await semanas(sb), semA = await semanas(sa);
  check('E8 a reserva de semana feita pela conta B fica só na B; a A continua sem semana reservada', semA.length === 0 && semB.every(x => x.user_id === sb.id), { rB, semA, semB });
  const todosErros = errs.concat(aba2.errs, zh.errs, en.errs, pb.errs);
  check('sem erro de página em nenhuma aba', todosErros.length === 0, todosErros);
  await ctx.close(); await ctxEn.close(); await ctxB.close();
}

async function parte2(browser, base) {
  const sa = await entrarNode(A);
  const SEG = '2026-12-21', DOM = '2026-12-27';
  const ls = (await dias(sa, 'frances')).filter(l => l.day >= SEG && l.day <= DOM);
  check('7/7 preparo: a conta principal tem os 7 dias de 21 a 27/12 no banco e nenhuma semana reservada', ls.length === 7 && (await semanas(sa)).length === 0, ls.map(l => l.day));
  // Aparelhos da mesma conta, relógio no domingo 27/12 de manhã (andando).
  const abre = async () => { const ctx = await novoContexto(browser, 'pt-BR'); const lg = await entrarNoNavegador(ctx, base, A);
    await lg.clock.install({ time: new Date('2026-12-27T10:00:00-03:00') }); const r = await abrir(ctx, base, 'fr', lg); return Object.assign(r, { ctx }); };
  const abrirMetas = (p) => p.evaluate(() => { switchTab('goals'); renderGoalsView(); });
  const comemorou = (p) => p.evaluate(() => !!document.querySelector('#study-plan-body .mj-perfeita-agora'));
  const cartao = (p) => p.evaluate(() => ({ meta: STATE.studyGoal.dailyLessonsGoal, objetivo: STATE.studyGoal.objective, convite: !!document.getElementById('study-plan-cta-btn'),
    perfeita: !!document.querySelector('#study-plan-body [data-mj-perfeita]'), chip: ((document.getElementById('daily-goal-chip') || {}).textContent || '').replace(/\s+/g, ' ').trim() }));

  // (a) Meta escolhida no plano da ENTRADA (só "lições por dia", sem objetivo), como a conta deste teste e toda aluna nova que usa o
  // plano da entrada. Achado de 2026-12-24 (rodada 2): o cartão exigia meta E objetivo e a semana completa não comemorava. Consertado no
  // mesmo dia (plano, seção 15), conferido com o Supabase imitado (test_playwright.js, GRUPO=objetivo); ainda NÃO repetido no Staging.
  const d0 = await abre(); await abrirMetas(d0.page); await espera(3500);
  const c0 = await cartao(d0.page);
  check('7/7 (a) aluna com a meta do plano da entrada (sem objetivo) vê a semana perfeita e ganha a comemoração', c0.meta > 0 && !c0.convite && (await comemorou(d0.page)) && (await semanas(sa)).length === 1,
    Object.assign({ comemorou: await comemorou(d0.page), semanas: (await semanas(sa)).length }, c0));
  if (SHOTS) await foto(d0.page, 'stg-7de7-sem-objetivo', '#study-plan-card');
  // completa o plano pelo assistente de verdade (objetivo + meta 1) e espera o progresso salvo chegar ao banco
  await d0.page.evaluate(() => { openStudyPlanModal(); STUDY_WIZARD.objective = objectiveOptions()[0].id; STUDY_WIZARD.dailyLessonsGoal = 1; saveStudyWizard(); });
  await espera(5000); await d0.ctx.close();

  // Completar o plano no aparelho redesenha o cartão já com meta e objetivo: ESSE aparelho reserva a semana e comemora na hora (certo).
  const semA = await semanas(sa);
  check('7/7 (a) ao completar o plano pelo assistente, a semana é reservada uma vez (o aparelho que salvou comemora)', semA.length === 1 && semA[0].week_start === SEG, semA);
  check('sem erro de página', d0.errs.length === 0, d0.errs);
}

// PARTE=prep: completa o plano (objetivo + meta 1) no curso de PREP_APP (padrão zh) com a semana ainda incompleta (não reserva nada).
async function parteprep(browser, base) {
  const app = process.env.PREP_APP || 'zh', curso = app === 'zh' ? 'mandarim' : 'frances';
  const sa = await entrarNode(A);
  const ctx = await novoContexto(browser, 'pt-BR'); const lg = await entrarNoNavegador(ctx, base, A);
  const r = await abrir(ctx, base, app, lg);
  await r.page.evaluate(() => { openStudyPlanModal(); STUDY_WIZARD.objective = objectiveOptions()[0].id; STUDY_WIZARD.dailyLessonsGoal = 1; saveStudyWizard(); });
  await espera(5000);
  const g = await r.page.evaluate(() => ({ meta: STATE.studyGoal.dailyLessonsGoal, objetivo: STATE.studyGoal.objective, completos: MetaDiaria.resumo({}).semana.completos }));
  check(`prep: plano completo no curso ${curso} com a semana incompleta (nada reservado)`, g.meta === 1 && !!g.objetivo && g.completos < 7 && (await semanas(sa)).filter(x => x.course_key === curso).length === 0, g);
  check('sem erro de página', r.errs.length === 0, r.errs);
  await ctx.close();
}

// PARTE=3: dois aparelhos com o plano completo abrem a aba Metas JUNTOS no domingo; só um comemora; o banco guarda a semana uma vez.
// Curso de PREP_APP (padrão zh, "mandarim"), semeado por SQL depois do PARTE=prep.
async function parte3(browser, base) {
  const app = process.env.PREP_APP || 'zh', curso = app === 'zh' ? 'mandarim' : 'frances';
  const sa = await entrarNode(A);
  const SEG = '2026-12-21', DOM = '2026-12-27';
  const ls = (await dias(sa, curso)).filter(l => l.day >= SEG && l.day <= DOM);
  check(`7/7 (b) preparo: ${curso} com os 7 dias e sem semana reservada nesse curso`, ls.length === 7 && (await semanas(sa)).filter(x => x.course_key === curso).length === 0, ls.map(l => l.day));
  const abre = async () => { const ctx = await novoContexto(browser, 'pt-BR'); const lg = await entrarNoNavegador(ctx, base, A);
    await lg.clock.install({ time: new Date('2026-12-27T10:00:00-03:00') }); const r = await abrir(ctx, base, app, lg); return Object.assign(r, { ctx }); };
  const abrirMetas = (p) => p.evaluate(() => { switchTab('goals'); renderGoalsView(); });
  const comemorou = (p) => p.evaluate(() => !!document.querySelector('#study-plan-body .mj-perfeita-agora'));
  const d1 = await abre(), d2 = await abre();
  const t1 = await d1.page.evaluate(RESUMO);
  check(`7/7 (b) o site lê a semana completa no ${curso} (7 de 7) com plano completo`, t1.completos === 7 && t1.segunda === SEG && t1.curso === curso, { completos: t1.completos, curso: t1.curso });
  await Promise.all([abrirMetas(d1.page), abrirMetas(d2.page)]);
  await espera(4000);
  const c1 = await comemorou(d1.page), c2 = await comemorou(d2.page);
  const sem = (await semanas(sa)).filter(x => x.course_key === curso);
  check('7/7 (b) dois aparelhos juntos: só UM comemora', (c1 ? 1 : 0) + (c2 ? 1 : 0) === 1, { c1, c2 });
  check(`7/7 (b) o banco guarda a semana 21/12 do ${curso} reservada uma vez só`, sem.length === 1 && sem[0].week_start === SEG, sem);
  if (SHOTS) await foto(c1 ? d1.page : d2.page, 'stg-7de7-' + app, '#study-plan-card');
  const d3 = await abre(); await abrirMetas(d3.page); await espera(3000);
  check('7/7 (b) um terceiro aparelho que abre depois não comemora de novo', !(await comemorou(d3.page)) && (await semanas(sa)).filter(x => x.course_key === curso).length === 1);
  const fr = (await semanas(sa)).filter(x => x.course_key === 'frances');
  check('7/7 (b) a reserva do chinês não mexe na do francês (continua 1, semana 21/12)', fr.length === 1 && fr[0].week_start === SEG, fr);
  const todosErros = d1.errs.concat(d2.errs, d3.errs);
  check('sem erro de página', todosErros.length === 0, todosErros);
  await d1.ctx.close(); await d2.ctx.close(); await d3.ctx.close();
}

(async () => {
  await new Promise(r => server.listen(0, r));
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch();
  try {
    if (PARTE === '1') await parte1(browser, base); else if (PARTE === '2') await parte2(browser, base); else if (PARTE === 'prep') await parteprep(browser, base); else if (PARTE === '3') await parte3(browser, base); else throw new Error('PARTE desconhecida');
  } catch (e) { fail++; console.log('  ERRO', e.stack || e.message); }
  check(`nenhum pedido foi à produção (${prodHits.length})`, prodHits.length === 0, prodHits.slice(0, 3));
  await browser.close(); server.close();
  console.log(`RESULTADO staging-site parte ${PARTE} passou=${pass} falhou=${fail} (de ${pass + fail})`);
  process.exit(fail ? 1 : 0);
})();

// PARTE=2: semear a semana ANTES, só no Staging (o dono do banco grava direto; o site não consegue, pois a função aceita hoje ±2):
//   insert into daily_goal_days (user_id, course_key, day, lesson_keys, review_done, goal)
//   select u.id, 'frances', d::date, array['U1/zz7'], true, 1 from auth.users u, generate_series('2026-12-21'::date, '2026-12-27', '1 day') d
//   where u.email = '<conta principal>' on conflict (user_id, course_key, day) do nothing;
// Limpeza no fim (SQL Editor ou MCP execute_sql, só no Staging):
//   delete from auth.users where email in ('zz-metas-site-a@example.invalid', 'zz-metas-site-b@example.invalid');
//   e conferir 0 linhas das duas contas em TODAS as tabelas com coluna uuid do esquema public.
