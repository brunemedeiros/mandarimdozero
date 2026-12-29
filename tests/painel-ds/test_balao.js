// Balão com formulário (p-balao-form, painel-ui.js), no guia de estilo: abrir, fechar, foco, borda da tela, cliques rápidos,
// câmera do movimento e "reduzir movimento".
// Rodar: node tests/painel-ds/test_balao.js
const pw = require(require.resolve('playwright', { paths: [process.env.NODE_PATH, '/opt/node22/lib/node_modules', '/opt/node-tools/node_modules'].filter(Boolean) }));
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..'); const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
let ok = 0, ruim = 0; const check = (n, c, x) => { if (c) ok++; else { ruim++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x).slice(0, 400) : ''); } };
// Espera o movimento acabar de verdade: o WebKit de teste desenha poucos quadros e um tempo fixo mede no meio da mola.
const assentar = async (page, ms) => { await page.waitForTimeout(ms); await page.waitForFunction(() => !document.getAnimations().some(a => a.effect.target && a.effect.target.closest && a.effect.target.closest('.p-flut, .p-folha, .p-balao-form')) && !document.querySelector('.p-flut:not(.p-flut--aberto), .p-folha:not(.p-folha--aberta)'), null, { timeout: 5000 }).catch(() => {}); await page.waitForTimeout(80); };
async function rodar(motor, nome, curso, tema, viewport, reduzir){
  const rot = `${nome} ${curso} ${viewport.width}${reduzir ? ' menos movimento' : ''}`;
  const browser = await pw[motor].launch(motor === 'chromium' && process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const ctx = await browser.newContext({ viewport, colorScheme: tema, serviceWorkers: 'block', reducedMotion: reduzir ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage(); const erros = []; page.on('pageerror', e => erros.push(e.message));
  await page.addInitScript(([c, t]) => { try { localStorage.setItem('guia-painel', JSON.stringify({ curso: c, tema: t })); } catch (e) {} }, [curso, tema]);
  await page.goto(`http://127.0.0.1:${server.address().port}/shared/painel/guia-de-estilo.html`, { waitUntil: 'networkidle' }); await page.waitForTimeout(600);
  const bt = page.locator('[data-abrir-balao="balao-exemplo"]'), bal = page.locator('#balao-exemplo');
  const aberto = () => page.evaluate(() => { const b = document.getElementById('balao-exemplo'); return !b.hidden && b.classList.contains('p-balao-form--aberto'); });
  const exp = () => bt.getAttribute('aria-expanded');
  const pos = lado => page.evaluate(l => { const b = document.querySelector('[data-abrir-balao="balao-exemplo"]'); scrollTo(0, scrollY + b.getBoundingClientRect().top - (l === 'fim' ? innerHeight - 60 : 300)); }, lado);
  const geo = () => page.evaluate(() => { const b = document.querySelector('[data-abrir-balao="balao-exemplo"]').getBoundingClientRect(), r = document.getElementById('balao-exemplo').getBoundingClientRect(); return { baixo: r.top - b.bottom, cima: b.top - r.bottom, esq: r.left, dir: document.documentElement.clientWidth - r.right }; });
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; });

  await pos('topo'); const altura = await page.evaluate(() => document.documentElement.scrollHeight);
  await bt.click(); await assentar(page, 480);
  check(`[${rot}] abre pelo botão e marca aria-expanded`, await aberto() && await exp() === 'true');
  let g = await geo(); check(`[${rot}] embaixo do botão, a 12 px, dentro da tela`, Math.abs(g.baixo - 12) < 2 && g.esq >= 15 && g.dir >= 15, g);
  check(`[${rot}] não estica a página`, await page.evaluate(() => document.documentElement.scrollHeight) === altura);
  check(`[${rot}] o foco vai para o 1º campo`, await page.evaluate(() => document.activeElement === document.querySelector('#balao-exemplo select')));
  await bal.locator('select').nth(1).selectOption({ index: 1 });
  await page.evaluate(() => scrollBy(0, 30)); await page.waitForTimeout(80);
  check(`[${rot}] rolar a tela não fecha e o balão continua preso ao botão`, await aberto() && Math.abs((await geo()).baixo - 12) < 2);
  await page.keyboard.press('Escape'); await assentar(page, 480);
  check(`[${rot}] Esc fecha, esconde e devolve o foco ao botão`, await bal.isHidden() && await exp() === 'false' && await page.evaluate(() => document.activeElement.dataset.abrirBalao === 'balao-exemplo'));
  await bt.click(); await assentar(page, 480);
  check(`[${rot}] reabre com o que já estava escolhido`, await bal.locator('select').nth(1).evaluate(s => s.selectedIndex) === 1);
  await bal.locator('[data-fechar-balao]').click(); await assentar(page, 480); check(`[${rot}] Cancelar fecha`, await bal.isHidden());
  await bt.click(); await assentar(page, 480); await bt.click(); await assentar(page, 480); check(`[${rot}] o próprio botão fecha`, await bal.isHidden());
  await bt.click(); await assentar(page, 480); await page.mouse.click(4, 40); await assentar(page, 480); check(`[${rot}] toque fora fecha`, await bal.isHidden());
  await bt.click(); await assentar(page, 480); const r = await bal.boundingBox();
  await page.mouse.move(r.x + 40, r.y + 25); await page.mouse.down(); await page.mouse.move(4, 40); await page.mouse.up(); await page.waitForTimeout(100);
  check(`[${rot}] arrastar de dentro para fora não fecha`, await aberto()); await page.keyboard.press('Escape'); await assentar(page, 480);

  // Perto do fim da tela: abre para cima
  await pos('fim'); await bt.click(); await assentar(page, 480); g = await geo();
  check(`[${rot}] sem espaço embaixo, abre para cima`, Math.abs(g.cima - 12) < 2, g);
  await page.evaluate(() => { document.querySelector('#balao-exemplo [role=alert]').textContent = 'Escolha uma conta.'; }); await page.waitForTimeout(700); g = await geo();
  check(`[${rot}] aviso que aparece dentro não empurra o balão por cima do botão`, Math.abs(g.cima - 12) < 2, g);
  await page.evaluate(() => { document.querySelector('#balao-exemplo [role=alert]').textContent = ''; });
  await page.keyboard.press('Escape'); await assentar(page, 480);

  // Movimento, medido quadro a quadro
  await pos('topo');
  // (relógio da animação parado e posto em cada instante: não depende de quantos quadros o navegador de teste desenha)
  const esc = await page.evaluate(() => { const b = document.getElementById('balao-exemplo'); document.querySelector('[data-abrir-balao="balao-exemplo"]').click(); const an = b.getAnimations(), out = []; an.forEach(a => a.pause()); for (let t = 0; t <= 440; t += 10){ an.forEach(a => { a.currentTime = t; }); const m = getComputedStyle(b).transform; out.push(m === 'none' ? 1 : new DOMMatrix(m).a); } an.forEach(a => a.finish()); return out; });
  if (reduzir) check(`[${rot}] abre na hora, sem crescer`, esc.slice(1).every(v => v === 1), esc.slice(0, 6));
  else check(`[${rot}] cresce de 80% a 100% com a mola (passa um fio de 100% e assenta)`, Math.min(...esc) < .9 && Math.max(...esc) > 1.001 && Math.max(...esc) < 1.03 && esc[esc.length - 1] === 1, [Math.min(...esc), Math.max(...esc)]);
  // Cliques rápidos: fecha, reabre no meio, fecha de novo
  await page.evaluate(() => new Promise(r => { const b = document.querySelector('[data-abrir-balao="balao-exemplo"]'); b.click(); setTimeout(() => { b.click(); setTimeout(r, 700); }, 90); }));
  check(`[${rot}] reaberto no meio da saída continua aberto`, await aberto() && !(await bal.evaluate(b => b.inert)));
  await page.evaluate(() => { const b = document.querySelector('[data-abrir-balao="balao-exemplo"]'); for (let i = 0; i < 5; i++) b.click(); }); await page.waitForTimeout(700);
  check(`[${rot}] 5 cliques seguidos terminam fechado e escondido`, await bal.isHidden() && await exp() === 'false');
  check(`[${rot}] PainelUI.fecharBalao espera o balão sair`, await page.evaluate(async () => { document.querySelector('[data-abrir-balao="balao-exemplo"]').click(); await PainelUI.fecharBalao(false); return document.getElementById('balao-exemplo').hidden; }));
  check(`[${rot}] sem erro de JavaScript`, !erros.length, erros);
  await browser.close();
}

// ---- Menu de ações e Balão com conteúdo (p-menu, p-popover): mola e pontinha no computador, folha no celular ----
async function rodarMenus(motor, curso, tema, viewport, op = {}){
  const rot = `menus ${motor} ${curso} ${viewport.width}${op.reduzir ? ' menos movimento' : ''}${op.semApi ? ' sem Popover API' : ''}`, folha = viewport.width <= 600 && !op.semApi;
  const browser = await pw[motor].launch(motor === 'chromium' && process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const page = await (await browser.newContext({ viewport, colorScheme: tema, serviceWorkers: 'block', reducedMotion: op.reduzir ? 'reduce' : 'no-preference' })).newPage(); const erros = []; page.on('pageerror', e => erros.push(e.message));
  await page.addInitScript(([c, t, sem]) => { try { localStorage.setItem('guia-painel', JSON.stringify({ curso: c, tema: t })); } catch (e) {} if (sem){ delete HTMLElement.prototype.showPopover; delete HTMLElement.prototype.hidePopover; delete HTMLElement.prototype.popover; } }, [curso, tema, !!op.semApi]);
  await page.goto(`http://127.0.0.1:${server.address().port}/shared/painel/guia-de-estilo.html`, { waitUntil: 'networkidle' });
  // Uma tabela que rola para o lado, com o menu na última linha (era cortado), e uma caixa de escolher pessoas
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; const pai = document.querySelector('#menu-acoes details.p-menu').parentElement;
    pai.innerHTML = `<article class="p-tabela" id="zt"><table><tbody>${[1, 2, 3].map(n => `<tr><td>Linha ${n}</td><td><details class="p-menu" id="m${n}" data-alinhar="fim"><summary role="button" class="outline p-pequeno">Ações</summary><div class="p-menu-lista" role="menu"><button type="button" class="p-menu-item" role="menuitem">Ver</button><button type="button" class="p-menu-item" role="menuitem">Editar</button><button type="button" class="p-menu-item p-menu-item--perigo" role="menuitem">Apagar</button></div></details></td></tr>`).join('')}</tbody></table></article>
    <div id="zc"></div><details class="p-popover" id="pp"><summary role="button" class="outline">Escolher pessoas</summary><div class="p-popover-corpo"><input type="search" data-foco-inicial aria-label="Buscar"><label><input type="checkbox" id="c1"> Aluna Um</label><label><input type="checkbox"> Aluno Dois</label></div></details><button id="fora">fora</button><div style="height:60rem"></div>`;
    document.getElementById('fora').onclick = () => { window.__fora = (window.__fora || 0) + 1; }; document.getElementById('c1').onchange = () => { document.getElementById('zc').innerHTML = '<p style="height:60px;margin:0">Aluna Um</p>'; }; });
  const ate = (id, y) => page.evaluate(([i, y]) => { const s = document.querySelector(`#${i} > summary`); scrollTo(0, scrollY + s.getBoundingClientRect().top - (y === 'fim' ? innerHeight - 70 : y)); }, [id, y]);
  const st = id => page.evaluate(i => { const d = document.getElementById(i), l = d.querySelector('.p-menu-lista, .p-popover-corpo'), b = d.querySelector('summary').getBoundingClientRect(), r = l.getBoundingClientRect(), pt = getComputedStyle(l, '::before'), itens = [...l.querySelectorAll('.p-menu-item, label')];
    return { open: d.open, vivo: !!d._menu, veus: document.querySelectorAll('.p-veu').length, cls: l.className, baixo: r.top - b.bottom, cima: b.top - r.bottom, esq: r.left, dir: innerWidth - r.right, fim: innerHeight - r.bottom, topo: r.top, ponta: r.left + parseFloat(pt.left) - (b.left + b.width / 2), temPonta: pt.content !== 'none', vis: itens.every(x => { const q = x.getBoundingClientRect(), t = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return !!t && l.contains(t); }), foco: document.activeElement === d.querySelector('summary') }; }, id);
  const T = 560, w = ms => ms >= T ? assentar(page, 480) : page.waitForTimeout(ms), bt = id => page.locator(`#${id} > summary`);

  await ate('m3', 300); const alt = await page.evaluate(() => [document.documentElement.scrollHeight, document.getElementById('zt').offsetHeight].join()); await bt('m3').click(); await w(T); let g = await st('m3');
  if (op.semApi) check(`[${rot}] abre como antes, sem camada`, g.open && !g.vivo, g);
  else check(`[${rot}] última linha da tabela: nenhum item cortado, nada estica`, g.open && g.vis && await page.evaluate(() => [document.documentElement.scrollHeight, document.getElementById('zt').offsetHeight].join()) === alt, g);
  if (folha) check(`[${rot}] folha encostada embaixo, largura toda, sem pontinha, com véu`, Math.abs(g.fim) < 1.5 && Math.abs(g.esq) < 1 && Math.abs(g.dir) < 1 && !g.temPonta && g.veus === 1 && g.topo > viewport.height * .14, g);
  else if (!op.semApi) check(`[${rot}] preso ao botão, com a pontinha no meio dele`, Math.abs(g.baixo - 12) < 1.5 && g.temPonta && Math.abs(g.ponta) < 1.5 && g.dir >= 15, g);
  await page.keyboard.press('Escape'); await w(T); g = await st('m3'); check(`[${rot}] Esc fecha, limpa tudo e devolve o foco`, !g.open && !g.vivo && !g.veus && !/p-flut|p-folha/.test(g.cls) && (g.foco || op.semApi), g);
  await bt('m1').click(); await w(T); await bt('m1').click(folha ? { force: true } : {}); await w(T); check(`[${rot}] ${folha ? 'tocar no fundo escuro' : 'o próprio botão'} fecha`, !(await st('m1')).open);
  await bt('m1').focus(); await page.keyboard.press('ArrowDown'); await w(80); await page.keyboard.press('ArrowDown'); check(`[${rot}] setas abrem e andam`, await page.evaluate(() => document.activeElement.textContent) === 'Editar');
  await w(T); await page.keyboard.press('Enter'); await w(T); g = await st('m1'); check(`[${rot}] escolher um item fecha`, !g.open && !g.vivo, g);
  if (!op.semApi){
    await ate('m1', 300); await bt('m1').click(); await w(T);
    if (folha){
      const c = await page.locator('#m1 .p-puxador').boundingBox(); const puxa = async d => { await page.mouse.move(c.x + c.width / 2, c.y + 12); await page.mouse.down(); await page.mouse.move(c.x + c.width / 2, c.y + 12 + d, { steps: 4 }); await page.mouse.up(); await w(T); };
      await puxa(30); check(`[${rot}] puxar pouco volta`, (await st('m1')).open && Math.abs((await st('m1')).fim) < 1.5); await puxa(140); check(`[${rot}] puxar para baixo fecha`, !(await st('m1')).open);
      await bt('pp').click(); await w(T); const fo = await page.evaluate(() => { const f = document.getElementById('fora').getBoundingClientRect(); return [f.x + f.width / 2, Math.min(f.y + f.height / 2, 60)]; }); await page.mouse.click(...fo); await w(T);
      check(`[${rot}] tocar fora fecha sem acionar o que está atrás`, !(await st('pp')).open && !(await page.evaluate(() => window.__fora)));
      await bt('pp').click(); await w(T); check(`[${rot}] caixa de pessoas: título e botão Fechar, teclado não sobe sozinho`, await page.locator('#pp .p-folha-topo').innerText().then(t => /Escolher pessoas/.test(t) && /Fechar/.test(t)) && await page.evaluate(() => document.activeElement.type !== 'search'));
      await page.locator('#pp [data-fechar-menu]').click(); await w(T); check(`[${rot}] Fechar fecha e o cabeçalho some`, !(await st('pp')).open && await page.locator('#pp .p-folha-topo').count() === 0);
      await bt('pp').click(); await w(T); await page.setViewportSize({ width: 1000, height: 800 }); await w(200); g = await st('pp'); check(`[${rot}] virar o aparelho com a folha aberta não deixa resto`, !g.open && !g.veus && !g.vivo, g);
    } else {
      await page.evaluate(() => scrollBy(0, 60)); await w(400); check(`[${rot}] rolar: continua preso ao botão`, Math.abs((await st('m1')).baixo - 12) < 1.5);
      await page.evaluate(() => scrollBy(0, 900)); await w(T + 100); check(`[${rot}] botão fora da tela: fecha`, !(await st('m1')).open);
      await ate('m1', 'fim'); await bt('m1').click(); await w(T); g = await st('m1'); check(`[${rot}] sem espaço embaixo abre para cima, com a pontinha embaixo`, Math.abs(g.cima - 12) < 1.5 && Math.abs(g.ponta) < 1.5, g); await page.keyboard.press('Escape'); await w(T);
      await ate('pp', 250); await bt('pp').click(); await w(T); check(`[${rot}] caixa de pessoas: foco na busca`, await page.evaluate(() => document.activeElement.type === 'search'));
      await page.locator('#c1').check(); await w(400); g = await st('pp'); check(`[${rot}] etiqueta nova empurra o botão e o balão acompanha`, g.open && Math.abs(g.baixo - 12) < 1.5, g);
      await page.mouse.click(4, 300); await w(T); check(`[${rot}] clicar fora fecha`, !(await st('pp')).open);
      await ate('m1', 300); const esc = await page.evaluate(() => { const l = document.querySelector('#m1 .p-menu-lista'); document.querySelector('#m1 > summary').click(); const an = l.getAnimations(), out = []; an.forEach(a => a.pause()); for (let t = 0; t <= 440; t += 10){ an.forEach(a => { a.currentTime = t; }); out.push(new DOMMatrix(getComputedStyle(l).transform).a); } an.forEach(a => a.finish()); return out; });
      if (op.reduzir) check(`[${rot}] abre na hora`, esc.slice(1).every(v => v === 1), esc.slice(0, 4)); else check(`[${rot}] mola de 80% a 100%`, Math.min(...esc) < .9 && Math.max(...esc) > 1.001 && esc[esc.length - 1] === 1, [Math.min(...esc), Math.max(...esc)]);
      await page.keyboard.press('Escape'); await w(T);
    }
    await page.setViewportSize(viewport); await w(100); await ate('m2', 300);
    await page.evaluate(() => new Promise(r => { const s = document.querySelector('#m2 > summary'); s.click(); setTimeout(() => { s.click(); setTimeout(() => { s.click(); setTimeout(r, 700); }, 60); }, 60); })); g = await st('m2'); check(`[${rot}] reaberto no meio da saída continua aberto`, g.open && /--abert/.test(g.cls), g);
    await page.evaluate(() => { const s = document.querySelector('#m2 > summary'); for (let i = 0; i < 5; i++) s.click(); }); await w(700); g = await st('m2'); check(`[${rot}] 5 cliques terminam fechado e limpo`, !g.open && !g.veus && !g.vivo, g);
    await page.evaluate(() => { document.querySelector('#m1 > summary').click(); document.querySelector('#m2 > summary').click(); }); await w(700); check(`[${rot}] um aberto por vez`, !(await st('m1')).open && (await st('m2')).open);
    await page.evaluate(() => { document.getElementById('m2').open = false; }); await w(100); g = await st('m2'); check(`[${rot}] fechado por outro código: limpa a camada`, !g.vivo && !g.veus, g);
    await page.evaluate(() => { document.querySelector('#m2 > summary').click(); document.getElementById('zt').innerHTML = ''; }); await w(300);
    check(`[${rot}] tela redesenhada com o menu aberto não deixa véu`, await page.locator('.p-veu').count() === 0);
  }
  check(`[${rot}] sem erro de JavaScript`, !erros.length, erros); await browser.close();
}
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  // Para o WebKit: PLAYWRIGHT_BROWSERS_PATH=<pasta do instalar-webkit.sh> node tests/painel-ds/test_balao.js
  const motor = fs.existsSync(pw.webkit.executablePath()) ? 'webkit' : 'chromium', pc = { width: 1200, height: 900 }, cel = { width: 390, height: 844 };
  const casos = [['fr', 'light', pc], ['zh', 'dark', { width: 700, height: 844 }], ['fr', 'light', { width: 700, height: 844 }, true]].map(c => [motor, motor, ...c]);
  // No máximo 3 navegadores por vez: com mais, o WebKit de teste desenha poucos quadros e a posição é medida atrasada.
  const fila = [...casos.map(c => () => rodar(...c)), ...[['fr', 'light', pc], ['zh', 'dark', cel], ['fr', 'light', pc, { reduzir: true }], ['fr', 'light', pc, { semApi: true }]].map(c => () => rodarMenus(motor, ...c))];
  await Promise.all([0, 1, 2].map(async () => { while (fila.length) await fila.shift()(); }));
  server.close(); console.log(`balão (${motor}): ${ok} ok, ${ruim} falha(s)`); process.exit(ruim ? 1 : 0);
})();
