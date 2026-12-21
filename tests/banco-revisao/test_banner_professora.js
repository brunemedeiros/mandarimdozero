// Faixa "cartões da sua professora para hoje": Revisão (empilhada) e Estudo (ao lado do "Continue de onde parou"). fr e zh, claro e escuro, 1200 e 390.
// Rodar: node tests/banco-revisao/test_banner_professora.js   (SHOTS=dir para salvar prints)
const { chromium } = require(require.resolve('playwright', { paths: [process.env.NODE_PATH || '/opt/node22/lib/node_modules'] }));
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..'), SHOTS = process.env.SHOTS || '';
const STUB = /const STUB = `([\s\S]*?)`;/.exec(fs.readFileSync(path.join(ROOT, 'tests/fase-i/test_playwright.js'), 'utf8'))[1];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
let passed = 0, failed = 0;
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x) : ''); } };
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const port = server.address().port;
  const browser = await chromium.launch(); const errors = [];
  for (const [lang, theme, width] of [['fr', 'light', 1200], ['fr', 'light', 390], ['fr', 'dark', 1200], ['zh', 'light', 1200], ['zh', 'dark', 390]]) {
    const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width, height: 900 }, colorScheme: theme });
    const page = await ctx.newPage(); page.on('pageerror', e => errors.push(`${lang}-${theme}-${width}: ${e.message + ' @ ' + (e.stack||'').split('\n').slice(1,3).join('|')}`));
    await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
    await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase|\/shared\/vendor\/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    await page.addInitScript(() => { try { sessionStorage.setItem('guest_mode', '1'); } catch (e) {} });
    await page.goto(`http://127.0.0.1:${port}/${lang}/index.html`);
    await page.waitForFunction(() => typeof STATE !== 'undefined' && STATE.cards && STATE.cards.length > 0, null, { timeout: 15000 });
    const L = (n, c, x) => check(`${lang}-${theme}-${width} ${n}`, c, x);
    const ev = (fn, a) => page.evaluate(fn, a);
    const shot = async (name) => { if (SHOTS){ await page.waitForTimeout(300); await page.screenshot({ path: `${SHOTS}/${lang}-${theme}-${width}-${name}.png` }); } };
    await ev(([lang, theme]) => {
      document.documentElement.setAttribute('data-theme', theme);
      saveState = async () => {}; CLASS_ACTIVE_TEACHER_ID = 'A';
      // P-074/P-075: o fluxo lê o progresso e confere no servidor; aqui o servidor é simulado (cartões montados na mão)
      bankProgressReload = async () => new Set(); bankProgressVerifySaved = async () => true;
    }, [lang, theme]);
    // sem cartões da professora: nenhuma faixa
    await ev(() => { switchTab('review'); });
    await page.waitForTimeout(300);
    L('Revisão sem cartões da professora: nenhum bloco da professora, botão geral "Estudar tudo"', await ev(() => !document.getElementById('class-review-banner') && (!document.getElementById('review-study-all-btn') || document.getElementById('review-study-all-btn').textContent.trim().startsWith(t('review.today.studyAll', { n: 0 }).replace(/\s*\(0\)$/, '')))));
    await ev(() => { switchTab('path'); });
    await page.waitForTimeout(300);
    L('Estudo sem cartões da professora: sem linha dupla e sem caixa extra', await ev(() => !document.querySelector('.trail-continue-row') && !document.querySelector('.tc-teacher')));
    // com 12 cartões da professora
    const n = await ev(([lang]) => {
      const target = lang === 'fr' ? 'fr' : 'zh', words = lang === 'fr' ? ['carte','pain','fromage','marché','maison','livre','chat','chien','eau','ville','rue','ami'] : ['卡片','面包','奶酪','市场','房子','书','猫','狗','水','城市','街','朋友'];
      isCardLessonCompleted = () => true;
      words.forEach((w, i) => { const row = { id: 900 + i, teacher_id: 'A', student_id: 'S1', language_app_key: APP_KEY, status: 'active', revision: 0, note: '', tags: ['tipo-' + ['vocabulario', 'estrutura', 'erro', 'vocabulario'][i % 4]], front: 'x', back_trans: 'y', card_generation_mode: 'normal', deck_id: null, fields: [
        { id: 'a', lang: 'pt', role: null, content: { value: 'palavra ' + (i + 1) }, audio: null, image: null, pinyinFieldId: null }, { id: 'b', lang: target, role: null, content: { value: w }, audio: null, image: null, pinyinFieldId: null }] };
        buildEngineCardsFromRow(row, { origin: 'teacher', appKey: APP_KEY, idPrefix: 't' }).forEach(c => STATE.cards.push(c)); });
      const past = Date.now() - 86400000;
      STATE.cards.filter(c => c.origin === 'study').slice(0, 12).forEach(c => Object.assign(c, { state: 'review', reps: 3, fsrsReps: 3, stability: 6, difficulty: 5, lastReview: past - 6 * 86400000, due: past, interval: 6 }));
      switchTab('review'); return classReviewTodayCount();
    }, [lang]);
    await page.waitForTimeout(300);
    L('há cartões da professora para hoje', n >= 1, n);
    const rv = await ev(() => { const b = document.getElementById('class-review-banner'), w = document.getElementById('review-today-widget'); return { has: !!b, block: !!b && b.classList.contains('class-review-block') && b.querySelectorAll('.review-today-count').length === 3 && b.textContent.includes(t('classBlock.title')), txt: b ? b.textContent : '', before: !!b && !!(b.compareDocumentPosition(w) & Node.DOCUMENT_POSITION_FOLLOWING), btn: b ? b.querySelector('.crb-cta').offsetHeight : 0, ov: document.documentElement.scrollWidth <= window.innerWidth + 1 }; });
    L('Revisão (opção A): bloco "Cartões da sua professora" com Novo/Aprendendo/Revisar, número certo, acima do resumo, botão de 44px, sem rolagem lateral', rv.has && rv.block && rv.txt.includes(String(n)) && rv.before && rv.btn >= 44 && rv.ov, rv);
    await shot('revisao');
    L('Revisão: com a faixa, o botão geral vira "Estudar a trilha"', await ev(() => { const b = document.getElementById('review-study-all-btn'); return !!b && b.textContent.trim().startsWith(t('review.today.studyPath', { n: 0 }).replace(/\s*\(0\)$/, '')); }));
    // categorias (2026-12-01, v2): a faixa fica só com o total; os chips ficam DENTRO da sessão
    L('Revisão: a faixa não tem chips de categoria (só o total e o botão)', await ev(() => !document.querySelector('#class-review-banner .crb-cat')));
    await page.click('#class-review-banner .crb-cta');
    await page.waitForFunction(() => STATE.reviewSessionClassReview === true, null, { timeout: 5000 });
    L('Revisão: "Revisar agora" abre a sessão só com cartões da professora', await ev(() => STATE.reviewQueue.length > 0 && STATE.reviewQueue.every(c => c.origin === 'teacher')));
    const ses = await ev(() => { const el = document.getElementById('class-review-cats'); const k = el ? [...el.querySelectorAll('.crb-cat')] : []; return { n: k.length, first: k[0] && k[0].getAttribute('aria-pressed'), labels: k.map(x => x.textContent), total: STATE.reviewQueue.length, ov: document.documentElement.scrollWidth <= window.innerWidth + 1 }; });
    L('Sessão: chips Tudo + 3 categorias com cartão (palavras, gramática, erros), "Tudo" marcado, sem rolagem lateral', ses.n === 4 && ses.first === 'true' && ses.ov, ses);
    await shot('sessao-categorias');
    await page.click('#class-review-cats .crb-cat[data-k="gramatica"]');
    const gram = await ev(() => ({ pressed: document.querySelector('#class-review-cats .crb-cat[aria-pressed="true"]').dataset.k, q: STATE.reviewQueue.length, all: STATE.reviewQueue.every(c => classCardCategory(c) === 'gramatica'), want: classReviewTodayCount('gramatica'), label: document.querySelector('#class-review-cats .crb-cat[data-k="gramatica"]').textContent }));
    L('Sessão: tocar em Gramática recomeça a fila só com cartões de gramática (e a contagem do chip não muda)', gram.pressed === 'gramatica' && gram.q === gram.want && gram.q >= 1 && gram.q < n && gram.all && gram.label.includes('(' + gram.want + ')'), gram);
    await shot('sessao-gramatica');
    // alternar categorias não desfaz o que já foi respondido
    const before = await ev(() => { const c = STATE.reviewQueue[0]; return { id: c.id, reps: c.reps, total: classReviewTodayCount(), xp: STATE.reviewSessionXpStart, at: STATE.reviewSessionStartedAt }; });
    await ev(() => { gradeCurrentCard(2); });
    await page.click('#class-review-cats .crb-cat[data-k="tudo"]');
    const after = await ev((id) => { const c = STATE.cards.find(x => x.id === id); return { reps: c.reps, inQueue: STATE.reviewQueue.some(x => x.id === id), q: STATE.reviewQueue.length, total: classReviewTodayCount(), xp: STATE.reviewSessionXpStart, at: STATE.reviewSessionStartedAt }; }, before.id);
    L('Sessão: responder em Gramática e voltar a Tudo mantém a resposta (cartão não volta, fila = o que ainda vence, início da sessão e XP preservados)', after.reps === before.reps + 1 && !after.inQueue && after.q === before.total - 1 && after.xp === before.xp && after.at === before.at, { before, after });
    await page.click('#class-review-cats .crb-cat[data-k="gramatica"]');
    L('Sessão: voltar a Gramática traz só o que falta nela (sem o cartão já respondido)', await ev((id) => STATE.reviewQueue.length === classReviewTodayCount('gramatica') && !STATE.reviewQueue.some(x => x.id === id) && STATE.reviewQueue.every(c => classCardCategory(c) === 'gramatica'), before.id));
    await page.click('#class-review-cats .crb-cat[data-k="tudo"]');
    L('Sessão: voltar para Tudo traz a fila inteira que ainda vence', await ev(() => STATE.reviewQueue.length === classReviewTodayCount()));
    L('Sessão: as respostas das filas anteriores entram na conta do fim (P-069)', await ev(() => STATE.reviewSessionCarry >= 1));
    await ev(() => { window.maybeShowStreakCelebration = () => {}; STATE.reviewIndex = STATE.reviewQueue.length; renderReviewView(); });
    L('Sessão: na tela final os chips somem (P-071)', await ev(() => !document.getElementById('class-review-cats')));
    await ev(() => { STATE.reviewSessionClassReview = false; renderClassReviewCats(); });
    L('Sessão: sair da sessão da professora tira os chips (P-068)', await ev(() => !document.getElementById('class-review-cats')));
    await ev(() => { STATE.reviewSessionClassReview = false; switchTab('path'); });
    await page.waitForTimeout(400);
    const tr = await ev(() => { const row = document.querySelector('.trail-continue-row'); if (!row) return null; const [a, b] = [...row.children].map(e => e.getBoundingClientRect()); return { kids: row.children.length, sameRow: Math.abs(a.top - b.top) < 4, stacked: b.top >= a.bottom - 1, txt: row.textContent, ov: document.documentElement.scrollWidth <= window.innerWidth + 1, btn: row.querySelector('.tc-teacher .tc-cta').offsetHeight }; });
    L('Estudo: "Continue de onde parou" e a faixa da professora na mesma linha (celular: uma abaixo da outra)', tr && tr.kids === 2 && (width >= 900 ? tr.sameRow : tr.stacked), tr);
    L('celular: o botão de cada caixa fica embaixo do texto, nas duas', width >= 900 || await ev(() => [...document.querySelectorAll('.trail-continue-row .trail-continue')].every(c => c.querySelector('.tc-cta').getBoundingClientRect().top >= c.querySelector('.tc-info').getBoundingClientRect().bottom - 1)));
    L('Estudo: faixa com o número certo, botão de 44px, sem rolagem lateral', tr && tr.txt.includes(String(await ev(() => classReviewTodayCount()))) && tr.btn >= 44 && tr.ov, tr);
    await shot('estudo');
    await page.click('.trail-continue-row .tc-teacher .tc-cta');
    await page.waitForFunction(() => STATE.reviewSessionClassReview === true, null, { timeout: 5000 });
    L('Estudo: "Revisar agora" abre a sessão da professora', await ev(() => STATE.reviewQueue.length > 0 && STATE.reviewQueue.every(c => c.origin === 'teacher')));
    // Volta certa (opção B, 2026-12-21): a sessão volta para onde foi aberta, e o botão diz para onde.
    const voltaEstudo = await ev(() => { const label = classReviewBackLabel() === t('review.backToStudy'); backToClassReviewTab(); return { label, tab: document.getElementById('app').dataset.activeTab }; });
    L('Volta certa: aberta do Estudo, o botão diz "Voltar ao Estudo" e volta ao Estudo', voltaEstudo.label && voltaEstudo.tab === 'path', voltaEstudo);
    await ev(() => { switchTab('review'); });
    await page.waitForTimeout(200);
    await page.click('#class-review-banner .crb-cta');
    await page.waitForFunction(() => STATE.reviewSessionClassReview === true, null, { timeout: 5000 });
    const voltaRev = await ev(() => { const label = classReviewBackLabel() === t('review.backToReview'); backToClassReviewTab(); return { label, tab: document.getElementById('app').dataset.activeTab, modes: getComputedStyle(document.getElementById('review-mode-select-wrap')).display !== 'none' }; });
    L('Volta certa: aberta da Revisão, volta à Revisão (tela de escolha) com "Voltar à Revisão"', voltaRev.label && voltaRev.tab === 'review' && voltaRev.modes, voltaRev);
    const voltaAluno = await ev(() => { switchTab('student-panel'); STUDENT_PANEL_STATE.section = 'mural'; startClassReviewSession(); const label = classReviewBackLabel() === t('review.backToStudent'); backToClassReviewTab(); return { label, tab: document.getElementById('app').dataset.activeTab, sec: STUDENT_PANEL_STATE.section }; });
    L('Volta certa: aberta do Aluno (Mural), volta ao Aluno na mesma seção, com "Voltar ao Aluno"', voltaAluno.label && voltaAluno.tab === 'student-panel' && voltaAluno.sec === 'mural', voltaAluno);
    const voltaLink = await ev(() => { switchTab('path'); startClassReviewSession('student-panel'); backToClassReviewTab(); return { tab: document.getElementById('app').dataset.activeTab, sec: STUDENT_PANEL_STATE.section }; });
    L('Volta certa: aberta pelo link direto (e-mail), volta ao Aluno > Revisão', voltaLink.tab === 'student-panel' && voltaLink.sec === 'revisao', voltaLink);
    // "Trazer meu progresso" (2026-12-02): link sob a faixa, janela de 3 passos, semente nos cartões sem histórico
    await ev(() => { STATE.reviewSessionClassReview = false; switchTab('path'); switchTab('review'); });
    await page.waitForTimeout(300);
    L('Trazer progresso: link sob a faixa da professora', await ev(() => { const b = document.getElementById('class-review-banner'), l = document.getElementById('class-import-link'); return !!l && b.nextSibling === l && l.textContent.trim().length > 5; }));
    await shot('trazer-link');
    await page.click('#class-import-link button');
    await page.waitForSelector('#bank-progress-dialog textarea');
    const codigoImp = await ev(() => {
      const teach = STATE.cards.filter(c => c.origin === 'teacher' && !String(c.id).endsWith('-b') && c.state === 'new' && !c.reps);
      window.__bank = teach.slice(0, 3).map((c, i) => ({ teacher_flashcard_id: c.rowId, import_key: 'k' + i, question: 'q' + i, answer: 'a' + i }));
      window.__rpcs = []; supabaseClient.rpc = async (name, args) => { window.__rpcs.push({ name, args }); return name === 'get_my_bank_item_keys' ? { data: window.__bank, error: null } : { data: name === 'log_my_bank_brought' ? (args.p_items || []).length : null, error: null }; };
      const obj = { v: 1, t: Date.now(), e: [['k0', 3, '2099-01-09', 4], ['k1', 0, '2099-01-02', 1], ['nada', 2, '', 1]] };
      return 'PBP1.' + btoa(unescape(encodeURIComponent(JSON.stringify(obj)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    });
    await page.fill('#bank-progress-dialog textarea', 'lixo');
    await page.click('#bank-progress-dialog [data-a="check"]');
    L('Trazer progresso: código inválido mostra o erro e não avança', await ev(() => document.querySelector('#bank-progress-dialog .bpd-err').textContent.trim().length > 5 && !!document.querySelector('#bank-progress-dialog textarea')));
    await page.fill('#bank-progress-dialog textarea', codigoImp);
    await page.click('#bank-progress-dialog [data-a="check"]');
    await page.waitForSelector('#bank-progress-dialog .bpd-res');
    const linhasImp = await ev(() => [...document.querySelectorAll('#bank-progress-dialog .bpd-res b')].map(b => b.textContent.trim()).join());
    L('Trazer progresso: conferência = 1 entra, 1 aprendendo, 0 com histórico, 1 não encontrado', linhasImp === '1,1,0,1', linhasImp);
    await shot('trazer-conferir');
    const antesImp = await ev(() => { const c = STATE.cards.find(x => x.origin === 'teacher' && String(x.rowId) === String(window.__bank[0].teacher_flashcard_id) && !String(x.id).endsWith('-b')); return { reps: c.reps, state: c.state }; });
    await page.click('#bank-progress-dialog [data-a="go"]');
    await page.waitForSelector('#bank-progress-dialog .bpd-actions [data-a="close"]');
    const depoisImp = await ev(() => { const c = STATE.cards.find(x => x.origin === 'teacher' && String(x.rowId) === String(window.__bank[0].teacher_flashcard_id) && !String(x.id).endsWith('-b')); const o = STATE.cards.find(x => x.origin === 'teacher' && String(x.rowId) === String(window.__bank[1].teacher_flashcard_id) && !String(x.id).endsWith('-b')); return { state: c.state, reps: c.reps, interval: c.interval, other: o.state, xp: STATE.xp }; });
    L('Trazer progresso: o cartão entrou como "já estudado" (7 dias) e o que errou por último continua novo', antesImp.state === 'new' && depoisImp.state === 'review' && depoisImp.interval === 7 && depoisImp.reps === 3 && depoisImp.other === 'new', { antesImp, depoisImp });
    await shot('trazer-pronto');
    await page.click('#bank-progress-dialog [data-a="close"]');
    L('Trazer progresso: a janela fecha', await ev(() => !document.getElementById('bank-progress-dialog')));
    // 185: o "Pronto" manda ao Banco quantas vezes ela viu cada item (inclui o que ficou na caixa 0); nada de resposta nem agendamento
    const enviado = await ev(() => (window.__rpcs || []).filter(r => r.name === 'log_my_bank_brought'));
    L('185: o Trazer progresso envia a contagem "vistas" uma vez, com os 2 itens (4 e 1 vezes)', enviado.length === 1 && enviado[0].args.p_items.map(x => x.seen).sort().join() === '1,4' && enviado[0].args.p_items.every(x => Number.isFinite(x.card_id)), enviado);
    // Opção A (2026-12-21): com cartões da professora mas nenhum para hoje, o bloco FICA, com "Tudo em dia!" e a próxima revisão
    await ev(() => { STATE.cards.filter(c => c.origin === 'teacher').forEach(c => { c.due = Date.now() + 3 * 86400000; if (c.state === 'new') { c.state = 'review'; c.reps = 1; c.fsrsReps = 1; c.stability = 6; c.difficulty = 5; c.lastReview = Date.now(); c.interval = 6; } }); switchTab('path'); switchTab('review'); });
    await page.waitForTimeout(300);
    const zero = await ev(() => { const b = document.getElementById('class-review-banner'); if (!b) return null; return { n: classReviewTodayCount(), cta: !!b.querySelector('.crb-cta'), txt: b.textContent, ok: b.textContent.includes(t('classBlock.upToDate')) && b.textContent.includes(tp('classBlock.nextDays', 2, { n: 3 })), zeros: [...b.querySelectorAll('.review-today-count')].every(x => x.textContent.trim() === '0'), ov: document.documentElement.scrollWidth <= window.innerWidth + 1 }; });
    L('opção A: sem cartão para hoje o bloco continua, com 0 0 0, "Tudo em dia!" e "Próxima revisão: em 3 dias", sem botão', zero && zero.n === 0 && zero.ok && zero.zeros && !zero.cta && zero.ov, zero);
    await shot('nada-para-hoje');
    L('P-077: o link "Trazer meu progresso" continua logo abaixo do bloco', await ev(() => { const b = document.getElementById('class-review-banner'), l = document.getElementById('class-import-link'); return !!b && !!l && b.nextSibling === l; }));
    L('opção A: com o bloco na tela, o botão geral nunca diz "Estudar tudo" (não inclui os cartões dela)', await ev(() => { const b = document.getElementById('review-study-all-btn'); return !b || !b.textContent.trim().startsWith(t('review.today.studyAll', { n: 0 }).replace(/\s*\(0\)$/, '')); }));
    const amanha = await ev(() => { const c = STATE.cards.find(x => x.origin === 'teacher'); const keep = c.due; c.due = Date.now() + 86400000; const txt = classReviewNextText(classReviewPool()); c.due = keep; return txt === t('classBlock.nextTomorrow'); });
    L('opção A: vencimento mais próximo amanhã = "Próxima revisão: amanhã"', amanha);
    await ctx.close();
  }
  await browser.close(); server.close();
  if (errors.length) console.log('pageerrors:', errors.slice(0, 5));
  check('sem erros de página', errors.length === 0, errors);
  console.log(`faixa da professora (navegador): ${passed}/${passed + failed} verificações${failed ? ' — ' + failed + ' FALHAS' : ' — OK'}`);
  process.exit(failed ? 1 : 0);
})();
