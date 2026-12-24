// Janela de novidades (shared/novidades.js + .css) e Central de Ajuda nas duas línguas (ajuda/).
// Confere: papel certo (professora x aluna), uma vez por pessoa (aparelho + conta), Esc/Entendi, foco e Tab preso, "Saiba mais" na
// língua do site, reduzir movimento, fr/zh claro/escuro, 390/1200, zero pageerrors; e a Central de Ajuda em pt/en (faixa só em Termos/Política).
// Rodar: node tests/novidades/test_playwright.js   (SHOTS_DIR=/pasta salva capturas)
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(require.resolve('playwright', { paths: [process.env.NODE_PATH, '/opt/node22/lib/node_modules', '/opt/node-tools/node_modules'].filter(Boolean) }));
const ROOT = path.resolve(__dirname, '..', '..');
const SHOTS = process.env.SHOTS_DIR || '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
let ok = 0; const falhas = [];
const L = (nome, cond, extra) => { if (cond) ok++; else falhas.push(nome + (extra !== undefined ? ' -> ' + extra : '')); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const STUB = `(function(){
  const b = new Proxy({}, { get(_, p){ if (p === 'then') return (ok) => Promise.resolve({ data: [], error: null }).then(ok); return () => b; } });
  const client = { auth: { getSession: async () => ({ data: { session: null } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe(){} } } }), signOut: async () => ({}) },
    from: () => b, channel: () => ({ on(){ return this; }, subscribe(){ return this; } }),
    storage: { from: () => ({}) }, functions: { invoke: async () => ({ data: null, error: null }) }, rpc: async () => ({ data: null, error: null }) };
  window.supabase = { createClient: () => client };
})();`;

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});

async function abrirSite(browser, base, { lang = 'fr', scheme = 'light', width = 390, height = 844, ui = 'pt-BR', reduzir = false } = {}) {
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width, height }, colorScheme: scheme, reducedMotion: reduzir ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage(); const erros = [];
  page.on('pageerror', e => erros.push(e.message));
  await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase|\/shared\/vendor\/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  // O site chama Novidades.aoEntrar() sozinho depois de carregar o progresso (shared/core/estado-trilha-desafios.js), e ela espera 1,5 s
  // e abre a novidade mais nova da professora. Nos testes isso disputava tempo com as janelas que o próprio teste abre (falha intermitente
  // "professora que não é admin...", investigada em 2026-12-24: a janela do Mural entrava no meio). Aqui a chamada automática fica desligada
  // só no teste; quem testa a entrada chama window.__aoEntrarDoTeste(), que é a função real. O site não muda.
  await page.addInitScript(() => {
    let real;
    Object.defineProperty(window, 'Novidades', { configurable: true, get(){ return real; }, set(v){
      real = v;
      if (v && typeof v.aoEntrar === 'function'){ window.__aoEntrarDoTeste = v.aoEntrar; window.__entradaAutomatica = 0; v.aoEntrar = () => { window.__entradaAutomatica++; return Promise.resolve(); }; }
    } });
  });
  await page.addInitScript((ui) => { try { sessionStorage.setItem('guest_mode', '1'); localStorage.setItem('ui-language', ui); } catch (e) {} }, ui);
  await page.goto(`${base}/${lang}/index.html`);
  await page.waitForFunction(() => typeof STATE !== 'undefined' && STATE.cards && STATE.cards.length > 0 && CURRENT_USER === false && !!window.Novidades, null, { timeout: 25000 });
  return { ctx, page, erros };
}
// Entra como uma conta de exemplo, professora ou aluna (sobrescreve só o que decide o papel).
async function entrar(page, uid, professora) {
  await page.evaluate(([uid, prof]) => {
    CURRENT_USER = { id: uid };
    window.isTeacherUser = () => prof; window.isTeacherOrAdmin = () => prof; window.isAdminUser = () => false;
    window.loadMyPermissions = async () => null; window.ensureProfileLoaded = async () => null;
    window.__merge = []; window.mergeProgressMeta = async (u, patch) => { window.__merge.push({ u, patch }); };
  }, [uid, professora]);
}
const aberta = page => page.evaluate(() => { const o = document.getElementById('novidades-overlay'); return !!o && o.getClientRects().length > 0; });

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const ID_P = 'mural-professora-2026-11', ID_A = 'mural-aluna-2026-11';

  // ===== 1. Fluxo completo no fr, celular, claro, português =====
  {
    const { ctx, page, erros } = await abrirSite(browser, base, { lang: 'fr' });
    L('API: window.Novidades.mostrar existe', await page.evaluate(() => typeof window.Novidades.mostrar === 'function'));
    // 2026-12-23: + minha-jornada-2026-12 (aba Metas nova; o teste dela fica em tests/metas-jornada/test_playwright.js).
    L('lista tem as oito novidades (mural x2, ficha do aluno 2026-12-05, engajamento em 4 semanas 2026-12-07, cadastro de alunos e meta lição + revisão 2026-12-09, minha jornada 2026-12-23, apagar aula cancelada 2026-12-10)', await page.evaluate(() => window.Novidades.lista.map(n => n.id).join()) === ID_P + ',' + ID_A + ',ficha-aulas-2026-12,engajamento-4-semanas-2026-12,alunos-cadastro-2026-12,meta-licao-revisao-2026-12,minha-jornada-2026-12,apagar-aula-cancelada-2026-12');
    L('cadastro de alunos: só para a professora, com artigo', await page.evaluate(() => { const n = window.Novidades.lista.find(x => x.id === 'alunos-cadastro-2026-12'); return !!n && n.para === 'professora' && n.artigo === 'cadastrar-alunos'; }));
    L('engajamento em 4 semanas: só para a professora (a admin), com artigo', await page.evaluate(() => { const n = window.Novidades.lista.find(x => x.id === 'engajamento-4-semanas-2026-12'); return !!n && n.para === 'professora' && n.artigo === 'engajamento-4-semanas'; }));
    L('ficha do aluno: só para a professora, com artigo', await page.evaluate(() => { const n = window.Novidades.lista.find(x => x.id === 'ficha-aulas-2026-12'); return !!n && n.para === 'professora' && n.artigo === 'ficha-do-aluno'; }));
    L('sem login não mostra', await page.evaluate(id => window.Novidades.mostrar(id), ID_P) === false);

    await entrar(page, 'prof-1', true);
    L('professora: novidade da aluna NÃO abre', await page.evaluate(id => window.Novidades.mostrar(id), ID_A) === false && !(await aberta(page)));
    L('id desconhecido não abre', await page.evaluate(() => window.Novidades.mostrar('nao-existe')) === false);
    const p1 = page.evaluate(id => window.Novidades.mostrar(id), ID_P);
    await page.waitForSelector('#novidades-overlay .nvd-jan');
    await sleep(350);
    const info = await page.evaluate(() => {
      const j = document.querySelector('.nvd-jan'), ok = document.querySelector('.nvd-ok'), mais = document.querySelector('.nvd-mais');
      const r = e => e.getBoundingClientRect();
      return { role: j.getAttribute('role'), modal: j.getAttribute('aria-modal'), lab: j.getAttribute('aria-labelledby'), titulo: document.getElementById('nvd-titulo').textContent,
        texto: document.getElementById('nvd-texto').textContent, foco: document.activeElement.className, hOk: r(ok).height, hMais: r(mais).height, wOk: r(ok).width,
        href: mais.getAttribute('href'), target: mais.getAttribute('target'), dur: getComputedStyle(j).animationDuration, brilho: getComputedStyle(document.querySelector('.nvd-brilho')).animationName,
        cards: document.querySelectorAll('.nvd-cards b').length, fundo: getComputedStyle(document.querySelector('.nvd-overlay')).backgroundColor, scrollW: document.documentElement.scrollWidth, innerW: innerWidth };
    });
    L('janela: role=dialog e aria-modal', info.role === 'dialog' && info.modal === 'true' && info.lab === 'nvd-titulo');
    L('professora: título em pt-BR', info.titulo === 'Conheça o novo Mural', info.titulo);
    L('desenho da professora tem os 6 cartões coloridos', info.cards === 6);
    L('aberta fora do Mural: foco no botão "Ir para Mural"', info.foco === 'nvd-ir', info.foco);
    L('botões com 44 px de altura', info.hOk >= 44 && info.hMais >= 44, info.hOk + '/' + info.hMais);
    L('abre em 300 ms (--mov-janela = revelar janela, autora 2026-12-15)', info.dur === '0.3s', info.dur);
    L('brilhinhos piscam quando o movimento está normal', info.brilho === 'nvd-pisca', info.brilho);
    L('fundo escurecido', /rgba\(20, 14, 30, 0\.5\)/.test(info.fundo), info.fundo);
    L('sem rolagem horizontal em 390', info.scrollW <= info.innerW, info.scrollW + '>' + info.innerW);
    L('"Saiba mais" na língua do site (pt) e em nova aba', info.href === '../ajuda/?lang=pt#/a/novo-mural' && info.target === '_blank', info.href);
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'janela-prof-390.png') });
    // Tab preso
    let dentro = true;
    for (let i = 0; i < 5; i++) { await page.keyboard.press('Tab'); dentro = dentro && await page.evaluate(() => !!document.activeElement.closest('.nvd-jan')); }
    for (let i = 0; i < 3; i++) { await page.keyboard.press('Shift+Tab'); dentro = dentro && await page.evaluate(() => !!document.activeElement.closest('.nvd-jan')); }
    L('Tab e Shift+Tab ficam presos dentro da janela', dentro);
    await page.keyboard.press('Escape');
    L('Esc = Entendi: janela fecha e a promessa devolve true', (await p1) === true && !(await page.evaluate(() => !!document.getElementById('novidades-overlay'))));
    L('guardado no aparelho por id de usuário', await page.evaluate(([k]) => JSON.parse(localStorage.getItem('novidades-vistas:prof-1')).includes(k), [ID_P]));
    await sleep(100);
    L('guardado na conta (_meta.novidadesVistas)', await page.evaluate(id => window.__merge.some(m => m.u === 'prof-1' && m.patch.novidadesVistas.includes(id)), ID_P));
    L('não aparece de novo (mesma conta)', await page.evaluate(id => window.Novidades.mostrar(id), ID_P) === false && !(await aberta(page)));

    // aluna
    await entrar(page, 'aluna-1', false);
    L('aluna: novidade da professora NÃO abre', await page.evaluate(id => window.Novidades.mostrar(id), ID_P) === false);
    const p2 = page.evaluate(id => window.Novidades.mostrar(id), ID_A);
    await page.waitForSelector('.nvd-jan'); await sleep(350);
    L('aluna: título em pt-BR e desenho com Revisão, Caderno e Aula', await page.evaluate(() => document.getElementById('nvd-titulo').textContent === 'Seu mural ganhou atalhos' && /Revisão/.test(document.querySelector('.nvd-lado').textContent) && /Caderno/.test(document.querySelector('.nvd-lado').textContent) && /Aula/.test(document.querySelector('.nvd-lado').textContent)));
    L('aluna: não mostra duas janelas ao mesmo tempo', await page.evaluate(id => window.Novidades.mostrar(id), ID_A) === false);
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'janela-aluna-390.png') });
    await page.click('.nvd-ok');
    L('Entendi fecha', (await p2) === true && !(await aberta(page)));
    // outra conta no mesmo aparelho ainda vê
    await entrar(page, 'aluna-2', false);
    const p3 = page.evaluate(id => window.Novidades.mostrar(id), ID_A);
    await page.waitForSelector('.nvd-jan'); L('outra conta no mesmo aparelho ainda vê (chave por usuário)', true);
    // Saiba mais: abre o artigo em outra aba e marca como vista
    const [popup] = await Promise.all([ctx.waitForEvent('page'), page.click('.nvd-mais')]);
    await popup.waitForSelector('h1'); await sleep(500);
    L('Saiba mais abre o artigo em pt', popup.url().includes('/ajuda/?lang=pt#/a/mural-da-aluna') && (await popup.textContent('h1')).startsWith('Seu mural'), popup.url());
    await p3; L('Saiba mais também marca como vista', await page.evaluate(() => JSON.parse(localStorage.getItem('novidades-vistas:aluna-2')).length === 1));
    L('fr: zero pageerrors', erros.length === 0, erros.join(' | '));
    await ctx.close();
  }

  // ===== 1b. "Ir para [menu]" (opção B da autora, 2026-12-15) e a novidade na entrada do site =====
  {
    const { ctx, page, erros } = await abrirSite(browser, base, { lang: 'fr' });
    await entrar(page, 'prof-ir', true);
    await sleep(2000);
    L('teste: a chamada automática da entrada foi feita pelo site e ficou desligada (nenhuma janela sozinha)',
      await page.evaluate(() => window.__entradaAutomatica >= 1) && !(await aberta(page)));
    await page.evaluate(() => {
      window.quandoPainelPronto = () => false;   // código do painel "já aqui"
      window.TEACHER_PANEL_STATE = { section: 'students' }; window.ADMIN_CLASS_LOGS_STATE = { view: 'register' };
    });
    const p1 = page.evaluate(() => window.Novidades.mostrar('apagar-aula-cancelada-2026-12'));
    await page.waitForSelector('.nvd-jan'); await sleep(350);
    const b = await page.evaluate(() => { const ir = document.querySelector('.nvd-ir'), r = ir && ir.getBoundingClientRect(), j = document.querySelector('.nvd-jan').getBoundingClientRect();
      return ir && { txt: ir.textContent, h: r.height, larga: r.width > j.width * 0.8, antes: !!ir.nextElementSibling && ir.nextElementSibling.classList.contains('nvd-bts'),
        bg: getComputedStyle(ir).backgroundColor, cor: getComputedStyle(ir).color, foco: document.activeElement === ir }; });
    L('Ir para: botão "Ir para Aulas" cheio, largura toda, acima de Saiba mais/Entendi, com foco', !!b && b.txt === 'Ir para Aulas' && b.h >= 44 && b.larga && b.antes && b.foco, b);
    L('Ir para: cor da marca com texto branco', !!b && b.cor === 'rgb(255, 255, 255)' && b.bg !== 'rgba(0, 0, 0, 0)', b);
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'janela-ir-para-390.png') });
    await page.click('.nvd-ir');
    L('Ir para: fecha a janela e marca como vista', (await p1) === true && await page.evaluate(() => JSON.parse(localStorage.getItem('novidades-vistas:prof-ir')).includes('apagar-aula-cancelada-2026-12')));
    await sleep(300);
    L('Ir para: abre Professora > Aulas > Para conferir', await page.evaluate(() => document.querySelector('.view.active').id === 'view-teacher-panel' && TEACHER_PANEL_STATE.section === 'classlogs' && ADMIN_CLASS_LOGS_STATE.view === 'check'));
    // já na tela da novidade: sem botão
    await page.evaluate(() => { document.querySelectorAll('.view.active').forEach(v => v.classList.remove('active')); document.getElementById('view-teacher-panel').classList.add('active'); TEACHER_PANEL_STATE.section = 'students'; });
    const p2 = page.evaluate(() => window.Novidades.mostrar('alunos-cadastro-2026-12'));
    await page.waitForSelector('.nvd-jan'); await sleep(200);
    L('Ir para: já em Alunos, a janela não mostra o botão', await page.evaluate(() => !document.querySelector('.nvd-ir') && document.activeElement.className === 'nvd-ok'));
    await page.keyboard.press('Escape'); await p2;
    // Visão Geral só para a admin
    await page.evaluate(() => { window.isAdminUser = () => false; });
    const p3 = page.evaluate(() => window.Novidades.mostrar('engajamento-4-semanas-2026-12'));
    await page.waitForSelector('.nvd-jan'); await sleep(200);
    L('Ir para: professora que não é admin não ganha "Ir para Visão Geral"', await page.evaluate(() => !document.querySelector('.nvd-ir')));
    await page.keyboard.press('Escape'); await p3;
    // E o outro lado da mesma regra: a admin ganha o botão (conta nova, que ainda não viu essa novidade).
    await entrar(page, 'admin-ir', true); await page.evaluate(() => { window.isAdminUser = () => true; });
    const p4 = page.evaluate(() => window.Novidades.mostrar('engajamento-4-semanas-2026-12'));
    await page.waitForSelector('.nvd-jan'); await sleep(200);
    const irAdmin = await page.evaluate(() => (document.querySelector('.nvd-ir') || {}).textContent || null);
    L('Ir para: a admin ganha "Ir para Visão Geral"', irAdmin === 'Ir para Visão Geral', irAdmin);
    await page.keyboard.press('Escape'); await p4;
    L('Ir para: zero pageerrors', erros.length === 0, erros.join(' | '));
    await ctx.close();
  }
  // Na entrada do site: a professora vê a novidade mais nova que não viu (uma por entrada); a aluna, nenhuma.
  for (const [ui, esperado] of [['pt-BR', 'Ir para Aulas'], ['en', 'Go to Classes']]) {
    const { ctx, page, erros } = await abrirSite(browser, base, { lang: 'zh', ui, scheme: 'dark', width: 1200, height: 800 });
    await entrar(page, 'prof-entrada-' + ui, true);
    await page.evaluate(() => { window.quandoPainelPronto = () => false; window.TEACHER_PANEL_STATE = { section: 'students' }; });
    const pe = page.evaluate(() => window.__aoEntrarDoTeste());
    await page.waitForSelector('.nvd-jan', { timeout: 8000 }); await sleep(300);
    const r = await page.evaluate(() => ({ titulo: document.getElementById('nvd-titulo').textContent, ir: (document.querySelector('.nvd-ir') || {}).textContent }));
    L(`entrada (${ui}): abre a novidade mais nova da professora com "${esperado}"`, r.ir === esperado, r);
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `entrada-${ui}-zh-dark-1200.png`) });
    await page.keyboard.press('Escape'); await pe;
    await page.evaluate(() => window.__aoEntrarDoTeste()); await sleep(1800);
    L(`entrada (${ui}): só uma janela por entrada`, !(await aberta(page)));
    L(`entrada (${ui}): zero pageerrors`, erros.length === 0, erros.join(' | '));
    await ctx.close();
  }
  {
    const { ctx, page, erros } = await abrirSite(browser, base, { lang: 'fr' });
    await entrar(page, 'aluna-entrada', false);
    await page.evaluate(() => window.__aoEntrarDoTeste()); await sleep(1900);
    L('entrada: aluna não vê janela da professora', !(await aberta(page)));
    await ctx.close();
  }

  // ===== 2. Site em inglês: texto e link =====
  {
    const { ctx, page, erros } = await abrirSite(browser, base, { lang: 'zh', ui: 'en' });
    await entrar(page, 'aluna-en', false);
    const p = page.evaluate(id => window.Novidades.mostrar(id), ID_A);
    await page.waitForSelector('.nvd-jan'); await sleep(350);
    const info = await page.evaluate(() => ({ t: document.getElementById('nvd-titulo').textContent, x: document.getElementById('nvd-texto').textContent, b: document.querySelector('.nvd-ok').textContent, m: document.querySelector('.nvd-mais').textContent, h: document.querySelector('.nvd-mais').getAttribute('href'), c: document.querySelector('.nvd-lado').textContent }));
    L('en: textos em inglês, sem português', info.t === 'Your board has new shortcuts' && info.b === 'Got it' && info.m === 'Learn more' && !/[ãçõé]|Revis|Caderno/.test(info.t + info.x + info.b + info.m + info.c), JSON.stringify(info));
    L('en: "Saiba mais" leva a ?lang=en', info.h === '../ajuda/?lang=en#/a/mural-da-aluna', info.h);
    const [popup] = await Promise.all([ctx.waitForEvent('page'), page.click('.nvd-mais')]);
    await popup.waitForSelector('h1'); await sleep(500);
    L('en: o artigo abre em inglês', (await popup.textContent('h1')) === 'Your board: review, notebook and class in one place', await popup.textContent('h1'));
    await p; L('zh en: zero pageerrors', erros.length === 0, erros.join(' | '));
    await ctx.close();
  }

  // ===== 3. Reduzir movimento =====
  {
    const { ctx, page, erros } = await abrirSite(browser, base, { lang: 'fr', reduzir: true });
    await entrar(page, 'aluna-rm', false);
    const pr = page.evaluate(id => window.Novidades.mostrar(id), ID_A);
    await page.waitForSelector('.nvd-jan'); await sleep(200);
    const r = await page.evaluate(() => ({ b: getComputedStyle(document.querySelector('.nvd-brilho')).animationName, j: getComputedStyle(document.querySelector('.nvd-jan')).animationName, o: getComputedStyle(document.querySelector('.nvd-overlay')).animationName }));
    L('reduzir movimento: brilhinhos e janela parados', r.b === 'none' && r.j === 'none' && r.o === 'none', JSON.stringify(r));
    await page.keyboard.press('Escape'); await pr;
    L('reduzir movimento: Esc fecha na hora', !(await aberta(page)));
    L('reduzir movimento: zero pageerrors', erros.length === 0, erros.join(' | '));
    await ctx.close();
  }

  // ===== 4. fr/zh x claro/escuro x 390/1200 =====
  for (const lang of ['fr', 'zh']) for (const scheme of ['light', 'dark']) for (const [w, h] of [[390, 844], [1200, 800]]) {
    const nome = `${lang}-${scheme}-${w}`;
    const { ctx, page, erros } = await abrirSite(browser, base, { lang, scheme, width: w, height: h });
    const prof = (w === 390) === (lang === 'fr');
    await entrar(page, 'u-' + nome, prof);
    const id = prof ? ID_P : ID_A;
    const pm = page.evaluate(i => window.Novidades.mostrar(i), id);
    await page.waitForSelector('.nvd-jan'); await sleep(400);
    const m = await page.evaluate(() => {
      const j = document.querySelector('.nvd-jan').getBoundingClientRect(), tela = document.querySelector('.nvd-tela').getBoundingClientRect(), cena = document.querySelector('.nvd-cena').getBoundingClientRect();
      const bg = getComputedStyle(document.querySelector('.nvd-jan')).backgroundColor, fg = getComputedStyle(document.querySelector('.nvd-titulo')).color;
      return { dentro: j.left >= 0 && j.right <= innerWidth && j.top >= 0 && j.bottom <= innerHeight, telaDentro: tela.left >= cena.left && tela.right <= cena.right, scrollW: document.documentElement.scrollWidth, innerW: innerWidth, bg, fg };
    });
    const lum = c => { const v = c.match(/\d+/g).slice(0, 3).map(Number); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
    L(nome + ': janela e desenho cabem na tela', m.dentro && m.telaDentro && m.scrollW <= m.innerW, JSON.stringify(m));
    L(nome + ': contraste do tema (janela ' + (scheme === 'dark' ? 'escura' : 'clara') + ')', scheme === 'dark' ? lum(m.bg) < 90 && lum(m.fg) > 150 : lum(m.bg) > 200 && lum(m.fg) < 100, m.bg + ' / ' + m.fg);
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `janela-${nome}-${prof ? 'prof' : 'aluna'}.png`) });
    await page.keyboard.press('Escape'); await pm;
    L(nome + ': zero pageerrors', erros.length === 0, erros.join(' | '));
    await ctx.close();
  }


  // ===== 4b. Meta de hoje com lição + revisão (2026-12-09): quem já tinha meta vê uma vez; quem montou pelo plano da entrada não =====
  for (const [lang, ui, scheme] of [['fr', 'pt-BR', 'light'], ['zh', 'en', 'dark']]){
    const { ctx, page, erros } = await abrirSite(browser, base, { lang, ui, scheme });
    await entrar(page, 'u-meta-' + lang, false);
    const tentar = async (goal, blocker) => { await page.evaluate(([g, b]) => { goalNovidadeAgendada = false; progressLoadedOk = true; STATE.studyGoal.dailyLessonsGoal = g; STATE.studyGoal.blocker = b; switchTab('path'); renderDailyGoalChip(); }, [goal, blocker]); await sleep(1700); };
    await tentar(0, null);
    L(`meta ${lang}: sem meta, a janela não abre`, !(await aberta(page)));
    await tentar(2, 'forget');
    L(`meta ${lang}: meta vinda do plano da entrada, a janela não abre`, !(await aberta(page)));
    // P-143 (2026-12-22): conta criada a partir de 10/12 (plano da entrada no ar) não recebe, mesmo com blocker vazio
    await page.evaluate(() => { CURRENT_USER.created_at = '2026-12-15T10:00:00Z'; });
    await tentar(1, null);
    L(`meta ${lang}: conta nova (depois de 10/12) com blocker vazio, a janela não abre`, !(await aberta(page)));
    await page.evaluate(() => { delete CURRENT_USER.created_at; });
    await tentar(1, null);
    L(`meta ${lang}: conta sem data de criação, a janela não abre`, !(await aberta(page)));
    await page.evaluate(() => { CURRENT_USER.created_at = '2026-11-01T10:00:00Z'; });
    await tentar(1, null);
    L(`meta ${lang}: meta antiga (conta de antes de 10/12), a janela abre`, await aberta(page));
    const txt = await page.evaluate(() => document.getElementById('novidades-overlay').textContent);
    L(`meta ${lang}: título e desenho no idioma do site`, ui === 'en' ? /Your goal now includes review/.test(txt) && /Today's goal/.test(txt) && !/Revisão|Lição|meta/.test(txt) : /Sua meta agora inclui a revisão/.test(txt) && /Meta de hoje/.test(txt), txt);
    L(`meta ${lang}: Saiba mais leva ao artigo na língua do site`, (await page.getAttribute('.nvd-mais', 'href')) === '../ajuda/?lang=' + (ui === 'en' ? 'en' : 'pt') + '#/a/meta-licao-revisao');
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `janela-meta-${lang}-${ui}-${scheme}.png`) });
    await page.click('.nvd-ok'); await sleep(400);
    await tentar(1, null);
    L(`meta ${lang}: depois do Entendi, não abre de novo`, !(await aberta(page)));
    L(`meta ${lang}: sem erros de página`, erros.length === 0, erros.join(' | '));
    await ctx.close();
  }

  // ===== 5. Central de Ajuda em pt e en =====
  {
    const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 } });
    const page = await ctx.newPage(); const erros = []; page.on('pageerror', e => erros.push(e.message));
    await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
    const visivel = sel => page.evaluate(s => { const e = document.querySelector(s); return !!e && !e.hidden && getComputedStyle(e).display !== 'none' && e.textContent.trim().length > 0; }, sel);
    const ir = async (u) => { await page.goto(base + u); await page.waitForSelector('#app h1'); await sleep(400); };

    await ir('/ajuda/#/a/novo-mural');
    L('pt: artigo novo em português', (await page.textContent('h1')) === 'O novo Mural' && (await page.evaluate(() => document.documentElement.lang)) === 'pt-BR');
    L('pt: faixa amarela NÃO aparece no artigo de novidade', !(await visivel('#faixa')));
    L('pt: tem Em palavras simples, artigos relacionados e artigo na lateral', await page.evaluate(() => /Em palavras simples/.test(document.body.textContent) && /Artigos relacionados/.test(document.body.textContent) && /Artigos nessa seção/.test(document.body.textContent) && document.querySelectorAll('.lateral a').length === 7));  // 7 artigos de Novidades desde 2026-12-10 (+ aula cancelada no Google)
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'ajuda-artigo-pt-1200.png'), fullPage: true });

    await ir('/ajuda/?lang=en#/a/novo-mural');
    L('en: artigo novo em inglês', (await page.textContent('h1')) === 'The new Board' && (await page.evaluate(() => document.documentElement.lang)) === 'en');
    L('en: faixa não aparece', !(await visivel('#faixa')));
    L('en: textos da página em inglês (In plain words, Related articles, Articles in this section)', await page.evaluate(() => /In plain words/.test(document.body.textContent) && /Related articles/.test(document.body.textContent) && /Articles in this section/.test(document.body.textContent)));
    L('en: nenhum português na página do artigo', !(await page.evaluate(() => /[ãõçáéíóúâêô]|Central de Ajuda|palavras simples/i.test(document.querySelector('main').innerText.replace(/Português/g, '')))));
    L('en: link para trocar para Português', await page.evaluate(() => { const a = document.getElementById('troca-lingua'); return a.textContent === 'Português' && a.getAttribute('href').startsWith('?lang=pt') && a.getAttribute('href').endsWith('#/a/novo-mural'); }));
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'ajuda-artigo-en-1200.png'), fullPage: true });
    await page.click('.relacionados a'); await sleep(600);
    L('en: artigo relacionado abre em inglês', (await page.textContent('h1')) === 'Your board: review, notebook and class in one place');

    await ir('/ajuda/?lang=en');
    const cats = await page.evaluate(() => [...document.querySelectorAll('.cartao b')].map(b => b.textContent));
    L('en: início mostra só as categorias que têm inglês (What\'s new)', cats.length === 1 && cats[0] === "What's new", JSON.stringify(cats));
    await page.evaluate(() => { const i = document.querySelector('.busca'); i.value = 'board'; i.dispatchEvent(new Event('input')); });
    L('en: busca em inglês acha as 2 perguntas de novidades', await page.evaluate(() => document.querySelectorAll('#resultados summary').length === 2));
    await page.evaluate(() => { const i = document.querySelector('.busca'); i.value = 'privacidade'; i.dispatchEvent(new Event('input')); });
    L('en: pergunta jurídica em português não aparece', await page.evaluate(() => /Nothing found/.test(document.getElementById('resultados').textContent)));
    await ir('/ajuda/?lang=en#/a/termos');
    L('en: Termos não existe em inglês (volta ao início, sem português)', (await page.textContent('h1')) === 'How can we help?' && !(await visivel('#faixa')));
    await ir('/ajuda/?lang=en#/c/dados');
    L('en: categoria jurídica não existe em inglês', (await page.textContent('h1')) === 'How can we help?');

    // sem parâmetro: língua do site salva no navegador
    await page.goto(base + '/ajuda/'); await page.evaluate(() => localStorage.setItem('ui-language', 'en'));
    await ir('/ajuda/');
    L('sem ?lang=, usa a língua do site salva (en)', (await page.textContent('h1')) === 'How can we help?');
    await page.evaluate(() => localStorage.removeItem('ui-language')); await ir('/ajuda/');
    L('sem ?lang= e sem língua salva, padrão pt', (await page.textContent('h1')) === 'Como podemos ajudar?');
    await ir('/ajuda/?lang=pt');
    const catsPt = await page.evaluate(() => [...document.querySelectorAll('.cartao b')].map(b => b.textContent));
    L('pt: categoria Novidades aparece primeiro', catsPt[0] === 'Novidades' && catsPt.length >= 6, JSON.stringify(catsPt));

    // faixa só em Termos e Política
    for (const s of ['termos', 'politica']) { await ir('/ajuda/#/a/' + s); L('pt: faixa aparece em ' + s, await visivel('#faixa')); }
    for (const s of ['entrar-com-google', 'google-agenda', 'mural-da-aluna']) { await ir('/ajuda/#/a/' + s); L('pt: faixa NÃO aparece em ' + s, !(await visivel('#faixa'))); }
    await ir('/ajuda/'); L('pt: faixa não aparece no início', !(await visivel('#faixa')));
    await ir('/ajuda/#/a/termos'); await page.evaluate(() => { location.hash = '#/a/novo-mural'; }); await sleep(500);
    L('pt: faixa some ao sair de Termos para uma novidade', !(await visivel('#faixa')));

    // celular
    await page.setViewportSize({ width: 390, height: 844 }); await ir('/ajuda/?lang=en#/a/mural-da-aluna');
    L('celular: sem rolagem horizontal', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'ajuda-artigo-en-390.png'), fullPage: true });
    L('ajuda: zero pageerrors', erros.length === 0, erros.join(' | '));
    await ctx.close();
  }

  await browser.close(); server.close();
  console.log(falhas.length ? 'FALHAS:\n' + falhas.join('\n') : 'ok');
  console.log(ok + ' checagens, ' + falhas.length + ' falhas');
  process.exit(falhas.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
