// Grava os GIFs da seção Movimento do guia do Design System (shared/painel/guia-de-estilo.html) em shared/painel/movimento-gifs/
// (um .gif animado e um .png parado, o quadro final, para quem pediu menos movimento). Pedido da autora, 2026-12-12: exemplos animados
// para outros artifacts e sites. Mudou uma animação de shared/movimento.css/.js ou uma demonstração do guia: rode de novo.
// Quadro a quadro, sem depender da velocidade da máquina: as animações de CSS são pausadas e postas no instante t, e setTimeout e
// performance.now da página andam num tempo virtual. Precisa do Playwright (Chromium) e do ffmpeg.
// Rodar: node scripts/movimento-gifs.js
const { chromium } = require(require.resolve('playwright', { paths: [process.env.NODE_PATH || '/opt/node22/lib/node_modules'] }));
const http = require('http'), fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..'), OUT = process.argv[2] || path.join(ROOT, 'shared', 'painel', 'movimento-gifs');
const TMP = fs.mkdtempSync(path.join(require('os').tmpdir(), 'movimento-gifs-'));
fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.gif': 'image/gif' };
const server = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); const f = path.join(ROOT, p);
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
const PASSO = 40; // 25 quadros por segundo
const DEMOS = [
  { nome: 'luz', alvo: '#mov-luz-demo', dur: 1250, antes: 300, depois: 700, acao: () => { const b = document.getElementById('mov-luz-demo'); b.classList.add('mov-luz'); } },
  { nome: 'cascata', alvo: '#mov-cascata-demo', dur: 760, antes: 400, depois: 1000, acao: () => movCascata(document.getElementById('mov-cascata-demo')) },
  { nome: 'numero', alvo: '#mov-num-demo', dur: 1550, antes: 300, depois: 1100, acao: () => { const n = document.getElementById('mov-num-demo'); n.querySelectorAll('.lc-stat-value').forEach(v => { const t = v.textContent; delete v.dataset.movContado; v.textContent = t; }); movContarEm(n); } },
  { nome: 'giro-modo-aula', alvo: '#mov-giro-demo', dur: 460, antes: 500, depois: 900, dois: true, acao: () => document.getElementById('mov-giro-de-novo').click() },
  { nome: 'virar', alvo: '#mov-virar-demo', dur: 480, antes: 600, depois: 1200, acao: () => document.getElementById('mov-virar-de-novo').click() },
  { nome: 'perfil', alvo: '#mov-perfil-demo', dur: 2300, antes: 300, depois: 1500, acao: () => document.getElementById('mov-perfil-de-novo').click() },
  { nome: 'duracoes', alvo: '#mov-dur-demo', dur: 1300, antes: 300, depois: 900, acao: () => document.getElementById('mov-dur-de-novo').click() },
  { nome: 'pilha', alvo: '#mov-pilha-palco', dur: 380, antes: 600, depois: 1100, acao: () => document.getElementById('mov-pilha-de-novo').click() },
  // Cinco lugares novos (autora, 2026-12-16)
  { nome: 'ranking', alvo: '#mov-rank-demo', dur: 1300, antes: 400, depois: 1200, acao: () => document.getElementById('mov-rank-de-novo').click() },
  { nome: 'voce-escreveu', alvo: '#mov-escreveu-demo', dur: 450, antes: 400, depois: 1200, acao: () => document.getElementById('mov-escreveu-de-novo').click() },
  { nome: 'ponto-verificacao', alvo: '#mov-check-demo', dur: 1100, antes: 300, depois: 1200, acao: () => document.getElementById('mov-check-de-novo').click() },
  { nome: 'cutucar', alvo: '#mov-cutucar-demo', dur: 1150, antes: 300, depois: 1200, acao: () => document.getElementById('mov-cutucar-de-novo').click() },
  { nome: 'sino', alvo: '#mov-sino-demo', dur: 1700, antes: 300, depois: 1300, acao: () => document.getElementById('mov-sino-de-novo').click() },
  // Mais sete lugares (2026-12-17)
  { nome: 'meta-do-dia', alvo: '#mov-meta-demo', dur: 1900, antes: 300, depois: 1200, acao: () => document.getElementById('mov-meta-de-novo').click() },
  { nome: 'dupla', alvo: '#mov-dupla-demo', dur: 1950, antes: 300, depois: 1200, acao: () => document.getElementById('mov-dupla-de-novo').click() },
  { nome: 'figurinha', alvo: '#mov-figurinha-demo', dur: 1950, antes: 300, depois: 1200, acao: () => document.getElementById('mov-figurinha-de-novo').click() },
  { nome: 'ditado', alvo: '#mov-ditado-demo', dur: 1550, antes: 300, depois: 1300, acao: () => document.getElementById('mov-ditado-de-novo').click() },
  { nome: 'acertou', alvo: '#mov-acertou-demo', dur: 1650, antes: 300, depois: 1000, acao: () => document.getElementById('mov-acertou-de-novo').click() },
  { nome: 'revisao-rapida', alvo: '#mov-rapida-demo', dur: 1350, antes: 300, depois: 1200, acao: () => document.getElementById('mov-rapida-de-novo').click() },
  { nome: 'quase-la', alvo: '#mov-quase-demo', dur: 550, antes: 400, depois: 1200, acao: () => document.getElementById('mov-quase-de-novo').click() },
  // Cadastro, Aulas e sugestões de amigos (2026-12-19)
  { nome: 'cadastro-passo', alvo: '#mov-passo-demo', dur: 1700, antes: 300, depois: 1000, acao: () => document.getElementById('mov-passo-de-novo').click() },
  { nome: 'cadastro-arroba', alvo: '#mov-arroba-demo', dur: 3000, antes: 300, depois: 1000, acao: () => document.getElementById('mov-arroba-de-novo').click() },
  { nome: 'cadastro-idade', alvo: '#mov-idade-demo', dur: 1650, antes: 300, depois: 1000, acao: () => document.getElementById('mov-idade-de-novo').click() },
  { nome: 'aulas', alvo: '#mov-aulas-demo', dur: 3500, antes: 300, depois: 1000, acao: () => document.getElementById('mov-aulas-de-novo').click() },
  { nome: 'sugestoes-amigos', alvo: '#mov-amigos-demo', dur: 3500, antes: 300, depois: 1000, acao: () => document.getElementById('mov-amigos-de-novo').click() },
  // Mural, Meus cartões, barra da lição e menus de abas (2026-12-24)
  { nome: 'abas', alvo: '#mov-abas-demo', dur: 3500, antes: 300, depois: 1000, acao: () => document.getElementById('mov-abas-de-novo').click() },
  { nome: 'mural', alvo: '#mov-mural-demo', dur: 900, antes: 400, depois: 1200, acao: () => document.getElementById('mov-mural-de-novo').click() },
  { nome: 'meus-cartoes', alvo: '#mov-cartoes-demo', dur: 1800, antes: 400, depois: 1000, acao: () => document.getElementById('mov-cartoes-de-novo').click() },
  { nome: 'barra-licao', alvo: '#mov-barra-demo', dur: 2100, antes: 400, depois: 1000, acao: () => document.getElementById('mov-barra-de-novo').click() },
  // Decks, Conjugação e Ditados (2026-12-28)
  { nome: 'decks', alvo: '#mov-decks-demo', dur: 4400, antes: 300, depois: 1000, acao: () => document.getElementById('mov-decks-de-novo').click() },
  { nome: 'conjugacao', alvo: '#mov-conj-demo', dur: 3500, antes: 300, depois: 1000, acao: () => document.getElementById('mov-conj-de-novo').click() },
  { nome: 'ditados-player', alvo: '#mov-ditados-demo', dur: 3700, antes: 300, depois: 1000, acao: () => document.getElementById('mov-ditados-de-novo').click() },
  // Lição, Desafios, Conjugação e Metas (2026-12-29)
  { nome: 'licao-palavra', alvo: '#mov-licao-demo', dur: 2000, antes: 300, depois: 1000, acao: () => document.getElementById('mov-licao-de-novo').click() },
  { nome: 'desafios', alvo: '#mov-desafios-demo', dur: 3000, antes: 300, depois: 1000, acao: () => document.getElementById('mov-desafios-de-novo').click() },
  { nome: 'conjugacao-busca', alvo: '#mov-conjbusca-demo', dur: 2600, antes: 300, depois: 1000, acao: () => document.getElementById('mov-conjbusca-de-novo').click() },
  { nome: 'metas', alvo: '#mov-metas-demo', dur: 2000, antes: 300, depois: 1200, acao: () => document.getElementById('mov-metas-de-novo').click() },
  // Some e sobe, barra de baixo, troca de curso e recado (2026-12-29)
  { nome: 'some-e-sobe', alvo: '#mov-somesobe-demo', dur: 3900, antes: 300, depois: 1000, acao: () => document.getElementById('mov-somesobe-de-novo').click() },
  { nome: 'barra-de-baixo', alvo: '#mov-barrabaixo-demo', dur: 2800, antes: 300, depois: 1000, acao: () => document.getElementById('mov-barrabaixo-de-novo').click() },
  { nome: 'troca-de-curso', alvo: '#mov-troca-demo', dur: 2800, antes: 300, depois: 1000, acao: () => document.getElementById('mov-troca-de-novo').click() },
  { nome: 'recado', alvo: '#mov-recado-demo', dur: 1400, antes: 300, depois: 1200, acao: () => document.getElementById('mov-recado-de-novo').click() },
];
// Só alguns: SO=ranking,sino node scripts/movimento-gifs.js
const SO = (process.env.SO || '').split(',').filter(Boolean);
(async () => {
  await new Promise(r => server.listen(0, r)); const port = server.address().port;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1100, height: 900 }, deviceScaleFactor: 1, colorScheme: 'light' });
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto(`http://127.0.0.1:${port}/shared/painel/guia-de-estilo.html#movimento`);
  await page.waitForTimeout(1500);
  await page.evaluate(() => document.fonts.ready);
  // os GIFs já gravados mudam a altura da página quando terminam de carregar: espera todos antes de medir
  await page.evaluate(() => Promise.all([...document.images].map(i => { i.loading = 'eager'; return i; }).map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }))));
  for (const d of DEMOS.filter(x => !SO.length || SO.includes(x.nome))){
    const dir = path.join(TMP, d.nome); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir);
    const palco = await page.evaluateHandle((sel) => document.querySelector(sel).closest('.g-palco'), d.alvo);
    await palco.evaluate(el => el.scrollIntoView({ block: 'center' }));
    // a pilha e o giro escapam um pouco do palco: grava com folga, sem cortar pelo palco
    await palco.evaluate(el => { el.style.overflow = 'visible'; });
    const box = await palco.boundingBox();
    const clip = { x: Math.max(0, box.x - 8), y: box.y - 8, width: Math.min(box.width + 16, 520), height: Math.min(box.height + 16, 360) };
    // tira o botão "Ver de novo" do quadro: só o que anima
    const alt = await page.evaluate((sel) => { const a = document.querySelector(sel), r = a.getBoundingClientRect(); const pal = a.closest('.g-palco').getBoundingClientRect(); return Math.ceil(r.bottom - pal.top) + 12; }, d.alvo);
    clip.height = Math.min(clip.height, alt + 6);
    await page.evaluate(() => document.getAnimations().forEach(a => { try { a.finish(); } catch (e) {} }));
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    let q = 0; const tempos = [];
    const foto = async (tAnim) => { await page.screenshot({ path: path.join(dir, String(q++).padStart(4, '0') + '.png'), clip }); tempos.push(tAnim); };
    await foto(-1);
    // Tempo virtual: setTimeout e performance.now da página passam a andar só quando a gravação manda; as animações de CSS são
    // pausadas e postas no instante t (Web Animations). Assim cada quadro sai exato, por mais que a foto demore.
    await page.evaluate(() => {
      window.__vt = 0; window.__fila = []; window.__nasc = new Map(); // instante (virtual) em que cada animação nasceu
      window.__stOrig = window.__stOrig || window.setTimeout;
      window.setTimeout = (f, ms) => { window.__fila.push({ f, at: window.__vt + (ms || 0) }); return 0; };
      const p0 = performance.now(); window.__pnOrig = window.__pnOrig || performance.now.bind(performance);
      performance.now = () => p0 + window.__vt;
    });
    await page.evaluate(`(${d.acao.toString()})()`);
    for (let t = 0; t <= d.dur; t += PASSO){
      await page.evaluate((t) => {
        window.__vt = t;
        for (const it of window.__fila.filter(x => x.at <= t)){ window.__fila.splice(window.__fila.indexOf(it), 1); try { it.f(); } catch (e) {} }
        // animação que nasceu no meio da gravação (por um setTimeout) começa do zero dela, não do zero da gravação
        document.getAnimations().forEach(a => { try { if (!window.__nasc.has(a)) window.__nasc.set(a, t); a.pause(); a.currentTime = t - window.__nasc.get(a); } catch (e) {} });
      }, t);
      await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
      // o que nasceu nesses quadros (peça que espera o quadro seguinte, como a dos menus de abas) também para no zero dela,
      // senão corre em tempo real enquanto a foto é tirada
      await page.evaluate((t) => document.getAnimations().forEach(a => { try { if (!window.__nasc.has(a)){ window.__nasc.set(a, t); a.pause(); a.currentTime = 0; } } catch (e) {} }), t);
      await foto(t);
    }
    await page.evaluate(() => {
      window.__vt = 1e6; for (const it of window.__fila.splice(0)) { try { it.f(); } catch (e) {} }
      window.setTimeout = window.__stOrig; performance.now = window.__pnOrig;
    });
    await foto(d.dur);
    // GIF: 1º quadro segura "antes" ms, último segura "depois" ms (ffmpeg com paleta própria).
    const n = q, lista = [];
    for (let i = 0; i < n; i++){
      const dur = i === 0 ? d.antes : i === n - 1 ? d.depois : Math.max(20, tempos[i + 1] - tempos[i]);
      lista.push(`file '${path.join(dir, String(i).padStart(4, '0') + '.png')}'\nduration ${(dur / 1000).toFixed(3)}`);
    }
    lista.push(`file '${path.join(dir, String(n - 1).padStart(4, '0') + '.png')}'`);
    fs.writeFileSync(path.join(dir, 'lista.txt'), lista.join('\n'));
    const gif = path.join(OUT, d.nome + '.gif');
    execSync(`ffmpeg -y -loglevel error -f concat -safe 0 -i ${dir}/lista.txt -vf "split[a][b];[a]palettegen=stats_mode=full:max_colors=128[p];[b][p]paletteuse=dither=sierra2_4a" -loop 0 ${gif}`);
    fs.copyFileSync(path.join(dir, String(n - 1).padStart(4, '0') + '.png'), path.join(OUT, d.nome + '.png'));
    console.log(d.nome, n, 'quadros', Math.round(fs.statSync(gif).size / 1024) + ' KB');
  }
  console.log('erros', errs);
  await browser.close(); server.close();
  fs.rmSync(TMP, { recursive: true, force: true });
})();
