// Nenhuma missão do dia fica impossível (decisão da autora, 2026-12-10). A missão de Revisão que fica sem nada para
// fazer DEPOIS do sorteio da manhã (a aluna revisou tudo por outro caminho) vira a missão segura do site, uma vez por dia:
// fr = Conjugação (conj1), zh = Caracteres (hanzi1), pt = ouvir áudios (listen10). Missão já cumprida não troca.
// Abre fr, zh e pt de verdade (Supabase de mentira que nunca responde). Rodar: node tests/missoes-do-dia/test_troca_missao_impossivel.js
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'); const OUT = process.env.SHOTS_DIR || path.join(require('os').tmpdir(), 'missoes-do-dia'); fs.mkdirSync(OUT, { recursive: true });
const types = { '.js':'application/javascript', '.css':'text/css', '.html':'text/html', '.svg':'image/svg+xml', '.png':'image/png', '.woff2':'font/woff2', '.json':'application/json', '.wasm':'application/wasm' };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html';
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(8791);
const STUB = `(function(){ const pend = () => new Promise(()=>{}); const mk = () => new Proxy(function(){}, { get: (t,k) => k==='then' ? undefined : mk(), apply: () => pend() }); window.supabase = { createClient: () => mk() }; })();`;
let n = 0, fails = 0; const ok = (c, m, x) => { n++; if (!c) { fails++; console.log('  FALHOU:', m, x !== undefined ? JSON.stringify(x) : ''); } };
const SAFE = { fr: 'conj1', zh: 'hanzi1', pt: 'listen10' };

(async () => {
  const b = await chromium.launch();
  for (const site of ['fr', 'zh', 'pt']) {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
    const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.route(/supabase\.co|googletagmanager/, r => r.abort());
    await p.route(/vendor\/supabase-js[^/]*\/supabase\.js/, r => r.fulfill({ contentType: 'application/javascript', body: STUB }));
    await p.goto(`http://localhost:8791/${site}/index.html`, { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => typeof swapImpossibleRevisaoMission === 'function' && typeof todaysChallenges === 'function');
    const r = await p.evaluate(() => {
      window.saveState = () => {};
      const res = {};
      const preparar = (id, target, feito) => {
        ensureDailyBucket(); STATE.daily.missionSwapped = undefined;
        STATE.daily.missions = [{ id: 'streak1', target: 1 }, { id, target }, { id: 'xp50', target: 50 }];
        STATE.daily.reviewsDone = feito; STATE.daily.speedReviewSessions = feito;
      };
      const semCartao = () => { window.trueDueReviewCount = () => 0; window.speedReviewTodayCount = () => 0; };
      // 0) P-132: antes de os cartões entrarem (boot ainda carregando) ou com a busca de cartões falha, não troca
      semCartao(); preparar('speedReview1', 1, 0);
      CARDS_READY_FOR_MISSIONS = false; res.antesDeCarregar = swapImpossibleRevisaoMission();
      CARDS_READY_FOR_MISSIONS = true; CARD_FETCH_FAILED.teacher = true; res.buscaFalhou = swapImpossibleRevisaoMission();
      CARD_FETCH_FAILED.teacher = false; res.intacta = STATE.daily.missions[1].id;
      // 1) sem cartão e não cumprida: troca para a segura, uma vez
      semCartao(); preparar('speedReview1', 1, 0);
      res.trocou = swapImpossibleRevisaoMission();
      res.depois = STATE.daily.missions[1].id; res.marca = STATE.daily.missionSwapped;
      res.outras = [STATE.daily.missions[0].id, STATE.daily.missions[2].id];
      res.denovo = swapImpossibleRevisaoMission();
      // 2) "Revise 15" sem cartão: troca também
      preparar('reviews15', 15, 4); res.r15 = swapImpossibleRevisaoMission() && STATE.daily.missions[1].id;
      // 3) já cumprida: não troca
      preparar('speedReview1', 1, 1); res.cumprida = swapImpossibleRevisaoMission(); res.cumpridaId = STATE.daily.missions[1].id;
      // 4) ainda tem cartão: não troca
      window.speedReviewTodayCount = () => 3; preparar('speedReview1', 1, 0); res.comCartao = swapImpossibleRevisaoMission();
      // 5) desenhar as missões já faz a troca, e o cartão sai ativo
      semCartao(); preparar('speedReview1', 1, 0);
      document.getElementById('login-screen').style.display = 'none'; document.getElementById('app').style.display = 'block';
      renderDailyChallengesStrip();
      const cards = [...document.querySelectorAll('.dcs-card:not(.dcs-duo)')];
      res.render = { id: STATE.daily.missions[1].id, ativos: cards.map(c => !c.disabled), alvos: cards.map(c => c.getAttribute('data-mission-go')) };
      return res;
    });
    const safe = SAFE[site];
    ok(r.antesDeCarregar === false, `${site}: P-132: cartões ainda não carregados, não troca`);
    ok(r.buscaFalhou === false && r.intacta === 'speedReview1', `${site}: P-132: busca de cartões da professora falhou, não troca`, r);
    ok(r.trocou === true && r.depois === safe, `${site}: Revisão rápida sem cartão vira a missão segura (${safe})`, r);
    ok(r.marca === 'speedReview1', `${site}: guarda qual missão foi trocada`, r.marca);
    ok(r.outras[0] === 'streak1' && r.outras[1] === 'xp50', `${site}: as outras duas missões não mudam`, r.outras);
    ok(r.denovo === false, `${site}: troca uma vez só no dia`);
    ok(r.r15 === safe, `${site}: "Revise 15" sem cartão também vira a segura`, r.r15);
    ok(r.cumprida === false && r.cumpridaId === 'speedReview1', `${site}: missão já cumprida não troca`, r);
    ok(r.comCartao === false, `${site}: com cartão para revisar, não troca`);
    ok(r.render.id === safe && r.render.alvos.includes(safe) && !r.render.alvos.includes('speedReview1') && r.render.ativos.every(Boolean), `${site}: ao desenhar as missões, a troca acontece e nenhuma fica desativada`, r.render);
    if (site !== 'pt') await p.locator('#daily-challenges-strip, #side-missions-body').first().screenshot({ path: path.join(OUT, `${site}-missoes-trocada.png`) }).catch(() => {});
    ok(!errs.length, `${site}: sem erro na página`, errs);
    await ctx.close();
  }
  await b.close(); srv.close();
  console.log(`missões do dia (troca da impossível): ${n - fails} passaram, ${fails} falharam`);
  process.exit(fails ? 1 : 0);
})();
