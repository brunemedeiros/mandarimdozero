// Número no ícone do site instalado (decisão da autora, 2026-12-15; docs/numero-no-icone-proposta.md): o total de cartões da
// professora para hoje vai para o ícone pela Badging API (navigator.setAppBadge / clearAppBadge), em fr, zh e pt.
// Rodar: node tests/numero-no-icone/test_numero_no_icone.js
const { chromium } = require(require.resolve('playwright', { paths: [process.env.NODE_PATH || '/opt/node22/lib/node_modules'] }));
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const STUB = /const STUB = `([\s\S]*?)`;/.exec(fs.readFileSync(path.join(ROOT, 'tests/fase-i/test_playwright.js'), 'utf8'))[1];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
let passed = 0, failed = 0;
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x) : ''); } };

// Ganchos no código (guarda contra alguém tirar sem querer)
const auth = fs.readFileSync(path.join(ROOT, 'shared/auth.js'), 'utf8');
const estado = fs.readFileSync(path.join(ROOT, 'shared/core/estado-trilha-desafios.js'), 'utf8');
check('saveState agenda a atualização do número', /async function saveState\([^)]*\)\{[\s\S]{0,400}scheduleAppIconCount\(\)/.test(auth));
check('sair da conta apaga o número', /SIGNED_OUT'\)\{[\s\S]{0,200}clearAppIconCount\(\)/.test(auth));
check('fim do carregamento atualiza o número', /maybeShowReviewReminder\(\);\s*\n\s*if \(typeof updateAppIconCount === 'function'\) updateAppIconCount\(\)/.test(estado));

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const port = server.address().port;
  const browser = await chromium.launch(); const errors = [];
  for (const lang of ['fr', 'zh', 'pt']) {
    const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1200, height: 900 } });
    const page = await ctx.newPage(); page.on('pageerror', e => errors.push(`${lang}: ${e.message}`));
    await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
    await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase|\/shared\/vendor\/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    await page.addInitScript(() => {
      try { sessionStorage.setItem('guest_mode', '1'); } catch (e) {}
      window.__badge = [];
      navigator.setAppBadge = (n) => { window.__badge.push(['set', n]); return Promise.resolve(); };
      navigator.clearAppBadge = () => { window.__badge.push(['clear']); return Promise.resolve(); };
    });
    await page.goto(`http://127.0.0.1:${port}/${lang}/index.html`);
    // O /pt nasce sem trilha (só Revisão e cartões da professora): lá STATE.cards começa vazio.
    await page.waitForFunction((lang) => typeof STATE !== 'undefined' && STATE.cards && (lang === 'pt' || STATE.cards.length > 0) && typeof APP_KEY !== 'undefined', lang, { timeout: 15000 });
    await page.waitForTimeout(500);
    const L = (n, c, x) => check(`${lang} ${n}`, c, x);
    const ev = (fn, a) => page.evaluate(fn, a);
    const last = () => ev(() => window.__badge[window.__badge.length - 1] || null);

    // Modo convidado não passa por loadStateAndRender (o gancho do fim do carregamento é conferido no código, acima):
    // aqui o teste marca os cartões como carregados, como aquela função faz.
    // P-181: sem conta (modo convidado ou depois de sair), não mexe no ícone
    await ev(() => { CARDS_READY_FOR_MISSIONS = true; CURRENT_USER = null; window.__badge = []; updateAppIconCount(); document.dispatchEvent(new Event('visibilitychange')); });
    L('P-181: sem conta, não mexe no número', (await ev(() => window.__badge.length)) === 0, await ev(() => window.__badge));
    await ev(() => { CURRENT_USER = { id: 'aluna-teste' }; window.__badge = []; updateAppIconCount(); });
    L('sem cartões da professora: número apagado', JSON.stringify(await last()) === '["clear"]', await ev(() => window.__badge));

    const n = await ev(([lang]) => {
      saveState = async () => {}; CLASS_ACTIVE_TEACHER_ID = 'A'; isCardLessonCompleted = () => true;
      const target = lang === 'zh' ? 'zh' : lang === 'pt' ? 'pt' : 'fr';
      for (let i = 0; i < 12; i++){
        const row = { id: 900 + i, teacher_id: 'A', student_id: 'S1', language_app_key: APP_KEY, status: 'active', revision: 0, note: '', tags: ['tipo-vocabulario'], front: 'x', back_trans: 'y', card_generation_mode: 'normal', deck_id: null, fields: [
          { id: 'a', lang: 'en', role: null, content: { value: 'word ' + (i + 1) }, audio: null, image: null, pinyinFieldId: null }, { id: 'b', lang: target, role: null, content: { value: 'palavra' + i }, audio: null, image: null, pinyinFieldId: null }] };
        buildEngineCardsFromRow(row, { origin: 'teacher', appKey: APP_KEY, idPrefix: 't' }).forEach(c => STATE.cards.push(c));
      }
      updateAppIconCount();
      return classReviewTodayCount();
    }, [lang]);
    L('há cartões da professora para hoje', n >= 1, n);
    L('o ícone mostra o mesmo número da faixa', JSON.stringify(await last()) === JSON.stringify(['set', n]), await last());

    // várias notas seguidas: uma conta só, depois de uma pausa
    const before = await ev(() => window.__badge.length);
    await ev(() => { scheduleAppIconCount(); scheduleAppIconCount(); scheduleAppIconCount(); });
    L('não atualiza na hora a cada nota', (await ev(() => window.__badge.length)) === before);
    await page.waitForTimeout(1100);
    L('várias notas seguidas viram uma atualização só', (await ev(() => window.__badge.length)) === before + 1);

    // voltar para o site reavalia
    await ev(() => { window.__badge = []; document.dispatchEvent(new Event('visibilitychange')); });
    L('voltar para o site atualiza o número', (await ev(() => window.__badge.length)) >= 1);

    // revisou tudo: o número some
    await ev(() => { const future = Date.now() + 5 * 86400000; STATE.cards.filter(c => c.origin === 'teacher').forEach(c => Object.assign(c, { state: 'review', reps: 3, fsrsReps: 3, stability: 6, difficulty: 5, lastReview: Date.now(), due: future, interval: 6 })); updateAppIconCount(); });
    L('sem cartões para hoje, o número some', JSON.stringify(await last()) === '["clear"]', [await ev(() => classReviewTodayCount()), await last()]);

    // antes de os cartões carregarem: não mexe (não apaga um número certo com 0)
    await ev(() => { window.__badge = []; CARDS_READY_FOR_MISSIONS = false; updateAppIconCount(); CARDS_READY_FOR_MISSIONS = true; });
    L('antes de os cartões carregarem não mexe no número', (await ev(() => window.__badge.length)) === 0);

    // P-169: busca de cartões que falhou: não mexe (daria 0 e apagaria o número certo)
    await ev(() => { window.__badge = []; CARD_FETCH_FAILED.teacher = true; updateAppIconCount(); CARD_FETCH_FAILED.teacher = false; });
    L('P-169: busca de cartões falhou, não mexe no número', (await ev(() => window.__badge.length)) === 0, await ev(() => window.__badge));

    // P-181: atualização agendada que dispara depois de sair da conta (sem o clearAppIconCount) não regrava o número
    await ev(() => { STATE.cards.filter(c => c.origin === 'teacher').forEach(c => Object.assign(c, { due: Date.now() - 86400000 })); window.__badge = []; scheduleAppIconCount(); CURRENT_USER = null; });
    await page.waitForTimeout(1100);
    L('P-181: atualização atrasada depois de sair da conta não regrava', (await ev(() => window.__badge.length)) === 0, await ev(() => window.__badge));
    await ev(() => { CURRENT_USER = { id: 'aluna-teste' }; });

    // P-170: salvamento logo antes de sair da conta: a atualização agendada é cancelada e o número fica apagado
    await ev(() => { STATE.cards.filter(c => c.origin === 'teacher').forEach(c => Object.assign(c, { due: Date.now() - 86400000 })); window.__badge = []; scheduleAppIconCount(); clearAppIconCount(); });
    await page.waitForTimeout(1100);
    L('P-170: sair da conta cancela a atualização agendada', JSON.stringify(await ev(() => window.__badge)) === '[["clear"]]', await ev(() => window.__badge));

    // navegador sem o recurso (ou que recusa): nenhum erro
    const semRecurso = await ev(async () => {
      try {
        navigator.setAppBadge = () => Promise.reject(new Error('NotAllowedError')); navigator.clearAppBadge = () => Promise.reject(new Error('NotAllowedError'));
        updateAppIconCount(); clearAppIconCount();
        delete navigator.setAppBadge; delete navigator.clearAppBadge; navigator.setAppBadge = undefined; navigator.clearAppBadge = undefined;
        updateAppIconCount(); clearAppIconCount(); scheduleAppIconCount();
        await new Promise(r => setTimeout(r, 1000));
        return true;
      } catch (e) { return e.message; }
    });
    L('navegador sem o recurso ou que recusa: sem erro', semRecurso === true, semRecurso);
    await page.waitForTimeout(200);
    await ctx.close();
  }
  check('nenhum erro de página', errors.length === 0, errors);
  await browser.close(); server.close();
  console.log(`numero-no-icone: ${passed} passaram, ${failed} falharam`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
