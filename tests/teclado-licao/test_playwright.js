// Enter depois de responder um exercício de digitar (2026-12-26, relato da autora: "Verbos avoir e être" parava no
// "Próxima frase"): o 1º Enter corrige, o 2º avança. Vale para a unidade de gramática, o Ponto de verificação e o Teste de Nível.
// O mesmo Enter que corrige nunca avança, nem a tecla segurada (o aluno precisa ver o resultado).
// Rodar: node tests/teclado-licao/test_playwright.js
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
const STUB = `(function(){
  const b = new Proxy({}, { get(_, p){ if (p === 'then') return (ok) => Promise.resolve({ data: [], error: null }).then(ok); return () => b; } });
  const client = { auth: { getSession: async () => ({ data: { session: null } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe(){} } } }), signOut: async () => ({}) },
    from: () => b, channel: () => ({ on(){ return this; }, subscribe(){ return this; } }),
    storage: { from: () => ({}) }, functions: { invoke: async () => ({ data: null, error: null }) }, rpc: async () => ({ data: null, error: null }) };
  window.supabase = { createClient: () => client };
})();`;
let passed = 0, failed = 0;
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x).slice(0, 400) : ''); } };

const foto = (page) => page.evaluate(() => {
  const i = document.querySelector('#step-content .gram-exercise input');
  return { contador: document.querySelector('#step-content .conj-progress')?.textContent || null, corrigida: !!i && i.disabled };
});

// Responde `n` perguntas só com o teclado, conferindo cada passo. resposta(i) = texto a digitar.
async function soTeclado(page, tag, n, resposta){
  for (let i = 0; i < n; i++){
    const antes = await foto(page);
    if (!antes.contador || antes.corrigida){ check(`${tag} pergunta ${i + 1} aberta`, false, antes); return; }
    await page.keyboard.type(await resposta(i));
    await page.keyboard.press('Enter');
    const corr = await foto(page);
    check(`${tag} pergunta ${i + 1}: o 1º Enter corrige e não avança`, corr.corrigida && corr.contador === antes.contador, corr);
    if (i === 0){
      await page.evaluate(() => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, repeat: true })));
      const seg = await foto(page);
      check(`${tag} Enter segurado não pula o resultado`, seg.corrigida && seg.contador === antes.contador, seg);
    }
    await page.keyboard.press('Enter');
    const dep = await foto(page);
    check(`${tag} pergunta ${i + 1}: o 2º Enter avança uma só`, i < n - 1 ? (dep.contador !== antes.contador && !dep.corrigida && dep.contador.includes(String(i + 2))) : dep.contador === null, dep);
    if (dep.contador === antes.contador) return;
  }
}

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  for (const site of ['fr', 'zh', 'pt']){
    const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1200, height: 900 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
    await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase|\/shared\/vendor\/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    await page.addInitScript(() => { try { sessionStorage.setItem('guest_mode', '1'); } catch (e) {} });
    await page.goto(`http://127.0.0.1:${port}/${site}/index.html`);
    await page.waitForFunction(() => typeof STATE !== 'undefined' && CURRENT_USER === false, null, { timeout: 20000 });
    // Gramática: a unidade real "Verbos avoir e être" (fr); nos outros sites, uma unidade falsa só em memória.
    const gram = await page.evaluate(() => {
      showStreakCelebration = () => {};
      let u = UNITS.find(x => x.id === 'A1-g1');
      if (!u || u.type !== 'grammar'){
        u = { id: 'ZZ-g1', type: 'grammar', title: 'Teste', goal: 'Teste', grammar: { blocks: [{ title: 'T', body: 'T', examples: [] }],
          exercises: [{ prompt: 'a ___', answer: 'um' }, { prompt: 'b ___', answer: 'dois' }, { prompt: 'c ___', answer: 'três' }] } };
        UNITS.push(u); STATE.unitProgress[u.id] = { started: false, completed: false };
      }
      const area = document.getElementById('step-content');
      document.getElementById('path-list-wrap').style.display = 'none';
      document.getElementById('unit-detail-wrap').style.display = 'block';
      if (typeof switchTab === 'function') switchTab('path');
      document.getElementById('path-list-wrap').style.display = 'none';
      document.getElementById('unit-detail-wrap').style.display = 'block';
      STATE.currentUnitId = u.id;
      STEP_STATE.gramExerciseUnitId = u.id; STEP_STATE.gramExerciseIndex = 0; STEP_STATE.gramExerciseScore = 0;
      renderGrammarExerciseStep(u, area, document.getElementById('step-next-btn'));
      return { id: u.id, respostas: u.grammar.exercises.map(e => e.answer) };
    });
    if (site === 'fr') check('fr: usa a unidade real A1-g1', gram.id === 'A1-g1', gram);
    // A 2ª resposta sai errada de propósito: avançar vale para acerto e para erro.
    await soTeclado(page, `${site} gramática:`, gram.respostas.length, (i) => i === 1 ? 'xxxx' : gram.respostas[i]);

    // Prova (mesma tela para Ponto de verificação e Teste de Nível)
    for (const prefix of ['checkpoint', 'leveltest']){
      await page.evaluate((prefix) => {
        const area = document.getElementById('step-content'), total = 3;
        document.getElementById('step-next-btn').style.display = 'none';
        const abre = (i) => { if (i >= total){ area.innerHTML = ''; return; }
          renderExamQuestion(area, { prompt: 'x ___', answer: 'um' }, i, total, prefix, () => {}, () => abre(i + 1)); };
        abre(0);
      }, prefix);
      await soTeclado(page, `${site} ${prefix}:`, 3, (i) => i === 1 ? 'xxxx' : 'um');
    }
    // Perguntas do diálogo: opção escolhida com o mouse, Enter vai para a próxima pergunta. Diálogo real, quando o site tem um.
    const dlg = await page.evaluate(() => {
      const u = UNITS.find(x => x.dialogue && (x.dialogue.check || []).length > 1);
      if (!u) return null;
      renderDialogueCheckStep(u, document.getElementById('step-content'), document.getElementById('step-next-btn'));
      return { id: u.id };
    });
    if (dlg && await page.$('.dlg-opt')){
      const feitos = () => page.evaluate(() => document.querySelectorAll('.dlg-dot.done').length);
      await page.click('.dlg-opt');
      check(`${site} diálogo: resposta mostrada`, !!(await page.$('#dlg-q-next')) && await feitos() === 0);
      await page.keyboard.press('Enter');
      check(`${site} diálogo: Enter vai para a próxima pergunta`, await feitos() === 1 && !(await page.$('#dlg-q-next')));
    } else check(`${site} diálogo: tela aberta para testar`, site === 'pt' && dlg === null, dlg); // o /pt não tem trilha
    check(`${site}: sem erro de página`, errors.length === 0, errors);
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(`RESULTADO teclado-licao: ${passed}/${passed + failed}`);
  process.exit(failed ? 1 : 0);
})();
