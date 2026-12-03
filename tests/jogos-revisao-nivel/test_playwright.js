// (cabeçalho copiado de tests/jogos-progresso) Reformulação dos Jogos, etapa 1 (2026-11-06, docs/jogos-reformulacao-plano.md): progresso de cada jogo salvo na conta.
// STATE.conjGames[gameId] = { items: { itemId: { ok, at } }, rounds }: última resposta de cada frase, partidas terminadas;
// vai no serializeState (progress.data), volta pelo applySerializedState sem apagar nada (vence o dia mais recente);
// status do jogo (vistas/total, % pela última resposta, concluído = todas vistas e >= 70%); sair no meio guarda as respostas;
// o Recomeçar lista "Jogos da Conjugação". Sem XP. Etapa 2: lista no padrão das Expressões (painel, níveis, selo, exemplo, tema).
// Rodar: node tests/jogos-progresso/test_playwright.js
const { chromium } = require(require.resolve('playwright', { paths: [process.env.NODE_PATH || '/opt/node22/lib/node_modules'] }));
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
const STUB = `
(function(){
  const ROWS = [{ id: 'ch-e1', type: 'expression', level: 'A1', status: 'published', data: { canonicalExpression: 'avoir faim', question: "Que signifie 'avoir faim' ?", options: ['Être fatigué', 'Avoir très envie de manger', 'Être content', 'Avoir soif'], correctAnswer: 'Avoir très envie de manger', meaning: { fr: 'Avoir envie de manger.', pt: 'Estar com fome.' }, explanation: 'Expression courante.', example: { text: "J'ai faim." }, secondExample: { text: 'Il a faim.' } } },
                { id: 'ch-a1', type: 'accent', level: 'A1', status: 'published', data: { audioFile: 'x.mp3', targetText: 'été' } }];
  function builder(table){
    const b = new Proxy({}, { get(_, p){
      if (p === 'then') return (ok, ko) => Promise.resolve({ data: table === 'challenges' ? ROWS : [], error: null }).then(ok, ko);
      return () => b;
    }});
    return b;
  }
  const client = {
    auth: { getSession: async () => ({ data: { session: null } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe(){} } } }), signOut: async () => ({}) },
    from: builder, rpc: async () => ({ data: null, error: null }),
    channel: () => ({ on(){ return this; }, subscribe(){ return this; } }),
    storage: { from: () => ({ upload: async () => ({}), getPublicUrl: () => ({ data: { publicUrl: '' } }), remove: async () => ({}) }) },
    functions: { invoke: async () => ({ data: null, error: null }) },
  };
  window.supabase = { createClient: () => client };
})();`;



// Etapa 8 dos Jogos (decisões da autora, 2026-11-30, docs/jogos-reformulacao-plano.md):
// "Revisão A1": cartão no fim do nível com 2+ jogos, trancado até CONCLUIR todos os jogos do nível, Premium, mistura as frases
// e o "Corrija o erro" dos jogos; cada resposta conta no jogo de origem (sem progresso próprio). Curta 10, Completa 20.
// Respostas alternativas: item com typeOnly nunca vai para a múltipla escolha; a forma de alt.f escrita vale como acerto,
// com o título "Também correto!" e a nota da professora.
// Rodar: node tests/jogos-revisao-nivel/test_playwright.js
let passed = 0, failed = 0;
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x) : ''); } };
const T = { 'pt-BR': { title: 'Revisão A1', locked: 'Conclua os 3 jogos do A1 para abrir', alt: 'Também correto!', worked: 'A forma trabalhada aqui é' },
            en: { title: 'A1 review', locked: 'Complete the 3 A1 games to unlock', alt: 'Also correct!', worked: 'The form practiced here is' } };
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  for (const lang of ['pt-BR', 'en']){
    const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 800 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
    await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase|\/shared\/vendor\/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    await page.addInitScript(lg => { try { sessionStorage.setItem('guest_mode', '1'); localStorage.setItem('ui-language', lg); } catch (e) {} }, lang);
    await page.goto(`http://127.0.0.1:${port}/fr/index.html`);
    await page.waitForFunction(() => typeof STATE !== 'undefined' && STATE.cards && STATE.cards.length > 0 && CURRENT_USER === false, null, { timeout: 15000 });
    await page.addStyleTag({ content: '#streak-modal-overlay{ display:none !important; } .toast{ display:none !important; }' });
    const L = lang + ':', tx = T[lang];
    const openGames = async () => { await page.evaluate(() => { CONJ_GAMES_UI.exit(); switchTab('conjugaison'); }); await page.click('#conj-mode-games'); await page.waitForTimeout(150); };
    await openGames();

    // 1. Trancada no começo; só o A1 tem revisão (o A2 tem 1 jogo)
    const l1 = await page.evaluate(() => ({ locked: !!document.querySelector('.cg-mix-locked[data-mix="revisao-a1"]'), a2: !!document.querySelector('[data-mix="revisao-a2"], [data-game="revisao-a2"]'),
      txt: (document.querySelector('.cg-mix-locked') || {}).textContent || '', play: !!document.querySelector('.cg-play[data-game="revisao-a1"]'),
      lastInA1: (() => { const cards = [...document.querySelectorAll('.challenges-level-section[data-level="A1"] .cg-game-card:not(.cg-soon)')]; return cards.length && cards[cards.length - 1].classList.contains('cg-mix'); })() }));
    check(L + 'Revisão A1 trancada no começo', l1.locked && !l1.play, l1);
    check(L + 'sem Revisão A2 (só 1 jogo no A2)', !l1.a2, l1);
    check(L + 'cartão diz o que falta', l1.txt.includes(tx.locked) && l1.txt.includes('0'), l1.txt);
    check(L + 'Revisão depois dos jogos do nível (antes do "em breve")', l1.lastInA1, l1);
    const s0 = await page.evaluate(() => conjGamesSummary(CONJ_GAMES));
    check(L + 'resumo do topo conta só os jogos (não a Revisão)', s0.total === 4, s0);

    // 2. Conclui 2 de 3: continua trancada; conclui os 3: abre
    await page.evaluate(() => { const old = '2000-01-01';
      CONJ_GAMES.filter(g => g.level === 'A1').slice(0, 2).forEach(g => { STATE.conjGames[g.id] = { items: Object.fromEntries(g.items.map(it => [String(it.id), { ok: true, at: old }])), rounds: 3 }; });
      CONJ_GAMES_UI.renderList(); });
    const l2 = await page.evaluate(() => ({ locked: !!document.querySelector('.cg-mix-locked'), txt: (document.querySelector('.cg-mix-locked') || {}).textContent || '' }));
    check(L + '2 de 3 concluídos: ainda trancada, com "2"', l2.locked && /2/.test(l2.txt), l2);
    await page.evaluate(() => { const old = '2000-01-01';
      CONJ_GAMES.filter(g => g.level === 'A1').forEach(g => { STATE.conjGames[g.id] = { items: Object.fromEntries(g.items.map(it => [String(it.id), { ok: true, at: old }])), rounds: 3 }; });
      CONJ_GAMES_UI.renderList(); });
    const l3 = await page.evaluate(() => ({ play: !!document.querySelector('.cg-play[data-game="revisao-a1"]'), seal: !!document.querySelector('.cg-play[data-game="revisao-a1"] .cg-premium'),
      title: (document.querySelector('.cg-play[data-game="revisao-a1"] .challenge-card-expr') || {}).textContent }));
    check(L + 'os 3 concluídos: Revisão A1 abre', l3.play, l3);
    check(L + 'Revisão é Premium (selo)', l3.seal, l3);
    // P-065 (decisão da autora, 2026-12-03): abriu uma vez, fica aberta, mesmo se um jogo de origem cair abaixo de 70%.
    const l3b = await page.evaluate(() => { const g = CONJ_GAMES.find(x => x.level === 'A1'), salvo = JSON.stringify(STATE.conjGames[g.id]);
      STATE.conjGames[g.id] = { items: Object.fromEntries(g.items.map(it => [String(it.id), { ok: false, at: '2000-01-01' }])), rounds: 3 };
      CONJ_GAMES_UI.renderList();
      const r = { opened: (STATE.conjGames['revisao-a1'] || {}).opened || null, play: !!document.querySelector('.cg-play[data-game="revisao-a1"]'),
        locked: !!document.querySelector('.cg-mix-locked'), srcDone: conjGameStatus(g).done };
      // salvar e carregar mantém a marca (mergeConjGamesState)
      const alvo = {}; mergeConjGamesState(alvo, JSON.parse(JSON.stringify(STATE.conjGames))); r.merged = (alvo['revisao-a1'] || {}).opened || null;
      STATE.conjGames[g.id] = JSON.parse(salvo); CONJ_GAMES_UI.renderList(); return r; });
    check(L + 'abriu uma vez: fica aberta com um jogo abaixo de 70%', l3b.play && !l3b.locked && !l3b.srcDone && /^\d{4}-\d{2}-\d{2}$/.test(l3b.opened || ''), l3b);
    check(L + 'marca de aberta sobrevive a salvar e carregar', l3b.merged === l3b.opened, l3b);
    check(L + 'título da Revisão', l3.title === tx.title, l3);

    // 3. Tela da Revisão: mapa com as frases dos 3 jogos e Curta x Completa
    await page.click('.cg-play[data-game="revisao-a1"]'); await page.waitForSelector('.cg-intro');
    const intro = await page.evaluate(() => ({ cells: document.querySelectorAll('.cg-intro-map span').length, right: document.querySelectorAll('.cg-intro-map .is-right').length,
      opts: [...document.querySelectorAll('[data-cg-start]')].map(b => b.dataset.cgStart), title: document.querySelector('.cg-title').textContent,
      total: CONJ_GAMES.filter(g => g.level === 'A1').reduce((a, g) => a + g.items.length, 0) }));
    check(L + 'mapa com todas as frases do A1, já certas', intro.cells === intro.total && intro.right === intro.total, intro);
    check(L + 'Curta e Completa na Revisão', intro.opts.join() === 'short,full', intro);

    // 4. Partida curta com a metade escrita: 10 frases dos jogos misturados + 2 do Corrija o erro; resposta conta no jogo de origem
    await page.click('[data-cg-start="short"]'); await page.waitForSelector('.cg-choice');
    const r0 = await page.evaluate(() => { const S = CONJ_GAMES_UI.state; return { n: S.order.length, stages: S.stages.join(','), srcs: [...new Set(S.gameAt.map(g => g && g.id))], allG: S.gameAt.length === S.order.length && S.gameAt.every(Boolean),
      head: document.querySelector('.cg-title').textContent }; });
    check(L + 'curta: 10 frases + 2 do Corrija o erro', r0.n === 12 && (r0.stages.match(/fix/g) || []).length === 2, r0);
    check(L + 'mistura os 3 jogos', r0.srcs.length === 3, r0.srcs);
    check(L + 'cada frase sabe de que jogo veio', r0.allG, r0);
    check(L + 'cabeçalho com o título da Revisão', r0.head === tx.title, r0.head);
    // 1ª frase: erra de propósito (a frase volta no Corrija o erro com as opções do jogo de origem)
    const first = await page.evaluate(() => { const S = CONJ_GAMES_UI.state, it = S.order[0], g = S.gameAt[0];
      const lbl = [...document.querySelectorAll('.cg-choice-label')].map(x => x.textContent);
      document.querySelector('.cg-choice[data-k="' + (it.ans === 'a' ? 'b' : 'a') + '"]').click();
      const rec = STATE.conjGames[g.id].items[String(it.id)];
      return { gid: g.id, labels: lbl, expLabels: [g.opts.a.label, g.opts.b.label], rec, mix: STATE.conjGames['revisao-a1'] || null }; });
    check(L + 'opções com os nomes do jogo de origem', first.labels.join() === first.expLabels.join(), first);
    check(L + 'erro gravado no jogo de origem, hoje', first.rec && first.rec.ok === false && first.rec.at !== '2000-01-01', first.rec);
    check(L + 'sem progresso próprio da Revisão (só a marca de aberta, P-065)', !!first.mix && !!first.mix.opened && Object.keys(first.mix.items).length === 0 && !first.mix.rounds, first.mix);
    // termina a partida acertando o resto (escolha, escrita e Corrija o erro)
    for (let i = 0; i < 40; i++){
      await page.waitForTimeout(380);
      if (await page.$('.cg-result')) break;
      if (await page.$('#cg-next')){ await page.click('#cg-next'); continue; }
      const kind = await page.evaluate(() => { const S = CONJ_GAMES_UI.state, it = S.order[S.idx];
        if (document.querySelector('#cg-input')){ const inp = document.getElementById('cg-input'); inp.value = it[it.ans]; inp.dispatchEvent(new Event('input')); document.getElementById('cg-check').click(); return 'type'; }
        document.querySelector('.cg-choice[data-k="' + it.ans + '"]').click(); return 'choice'; });
    }
    const res = await page.evaluate(() => ({ result: !!document.querySelector('.cg-result'), score: (document.querySelector('.cg-score') || {}).textContent,
      rounds: CONJ_GAMES.filter(g => g.level === 'A1').map(g => STATE.conjGames[g.id].rounds), mix: STATE.conjGames['revisao-a1'] || null,
      ownFix: CONJ_GAMES_UI.state.order.filter(x => x.own).length, ownG: CONJ_GAMES_UI.state.order.map((x, i) => x.own ? !!CONJ_GAMES_UI.state.gameAt[i] : true).every(Boolean) }));
    check(L + 'partida da Revisão chega ao resultado', res.result, res);
    check(L + 'o erro volta no Corrija o erro com o jogo de origem', res.ownFix === 1 && res.ownG, res);
    check(L + 'Revisão não conta partida nos jogos de origem', res.rounds.every(r => r === 3) && !!res.mix && Object.keys(res.mix.items).length === 0 && !res.mix.rounds, res);
    // "Jogar de novo" abre outra Revisão
    await page.click('#cg-again'); await page.waitForSelector('.cg-choice');
    check(L + '"Jogar de novo" volta para a Revisão', await page.evaluate(() => CONJ_GAMES_UI.state.game.id === 'revisao-a1'));

    // 5. Partida completa: 20 frases + 4 do Corrija o erro
    await page.evaluate(() => { localStorage.setItem('conj-games-round', 'full'); CONJ_GAMES_UI.start('revisao-a1'); });
    const full = await page.evaluate(() => { const S = CONJ_GAMES_UI.state; return { n: S.order.length, fix: S.stages.filter(x => x === 'fix').length,
      per: Object.values(S.gameAt.slice(0, 20).reduce((a, g) => (a[g.id] = (a[g.id] || 0) + 1, a), {})) }; });
    check(L + 'completa: 20 frases + 4 do Corrija o erro', full.n === 24 && full.fix === 4, full);
    check(L + 'completa equilibrada entre os jogos (6 a 7 de cada)', full.per.length === 3 && full.per.every(x => x >= 6 && x <= 7), full.per);
    await page.evaluate(() => localStorage.setItem('conj-games-round', 'short'));

    // 6. Respostas alternativas (dados de teste só neste navegador)
    await page.evaluate(() => { const g = CONJ_GAMES.find(x => x.id === 'etre-avoir'), it = g.items[0];
      it.typeOnly = true; it.alt = [{ f: it[it.ans === 'a' ? 'b' : 'a'], note: { 'pt-BR': 'Nota de teste com {francês}.', en: 'Test note with {French}.' } }];
      localStorage.setItem('conj-games-round', 'full'); CONJ_GAMES_UI.start('etre-avoir'); });
    const a0 = await page.evaluate(() => { const S = CONJ_GAMES_UI.state, g = CONJ_GAMES.find(x => x.id === 'etre-avoir'), i = S.order.indexOf(g.items[0]);
      return { i, stage: S.stages[i], last: S.stages.lastIndexOf('type') }; });
    check(L + 'frase com typeOnly só na parte escrita', a0.i >= 0 && a0.stage === 'type', a0);
    {
      // anda pelas frases respondendo certo até chegar nela
      for (let k = 0; k < 40; k++){
        await page.waitForTimeout(380);
        const at = await page.evaluate(() => { const S = CONJ_GAMES_UI.state, g = CONJ_GAMES.find(x => x.id === 'etre-avoir'); return S.order[S.idx] === g.items[0] && !S.answered && !!document.getElementById('cg-input'); });
        if (at) break;
        if (await page.$('#cg-next')){ await page.click('#cg-next'); continue; }
        await page.evaluate(() => { const S = CONJ_GAMES_UI.state, it = S.order[S.idx];
          if (document.querySelector('#cg-input')){ const inp = document.getElementById('cg-input'); inp.value = it[it.ans]; inp.dispatchEvent(new Event('input')); document.getElementById('cg-check').click(); return; }
          document.querySelector('.cg-choice[data-k="' + it.ans + '"]').click(); });
      }
    }
    const altRes = await page.evaluate(() => { const S = CONJ_GAMES_UI.state, g = CONJ_GAMES.find(x => x.id === 'etre-avoir'), it = g.items[0];
      if (S.order[S.idx] !== it || !document.getElementById('cg-input')) return { notThere: true };
      const inp = document.getElementById('cg-input'); inp.value = it.alt[0].f; inp.dispatchEvent(new Event('input')); document.getElementById('cg-check').click();
      const p = document.querySelector('.painel-resposta');
      return { estado: p && p.dataset.estado, titulo: (document.querySelector('.pr-titulo') || {}).textContent, expl: (document.querySelector('.pr-explicacao') || {}).innerHTML || '',
        rec: STATE.conjGames['etre-avoir'].items[String(it.id)] }; });
    check(L + 'chegou na frase com resposta alternativa', !altRes.notThere, altRes);
    check(L + 'forma alternativa vale como acerto', altRes.estado === 'certo' && altRes.rec && altRes.rec.ok === true, altRes);
    check(L + 'título "Também correto!"', (altRes.titulo || '').trim() === tx.alt, altRes.titulo);
    check(L + 'nota da professora + forma trabalhada em azul', /Nota de teste|Test note/.test(altRes.expl) && altRes.expl.includes(tx.worked) && /class="cg-fr"/.test(altRes.expl), altRes.expl);

    // Dado real aprovado pela autora (2026-11-30): "Quand j'habitais à Lyon..." aceita "j'ai habité" ao escrever.
    const real = await page.evaluate(() => { const it = CONJ_GAMES.find(g => g.id === 'pc-imparfait').items.find(x => x.id === 22);
      return { typeOnly: it.typeOnly, alt: (it.alt || []).map(a => a.f), notes: (it.alt || []).every(a => a.note && /\{/.test(a.note['pt-BR']) && /\{/.test(a.note.en)) }; });
    check(L + 'Lyon: só na parte escrita, aceita "j\'ai habité", nota pt e en', real.typeOnly === true && real.alt.join() === "j'ai habité" && real.notes, real);
    check(L + 'sem erro de página', errors.length === 0, errors);
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(`${passed}/${passed + failed} checks`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
