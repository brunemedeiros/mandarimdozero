// Menus suspensos, Etapa 1 (2026-11-29; regras em .claude/rules/menus-suspensos.md, auditoria em docs/auditoria-menus-suspensos.md).
// fr e zh, no navegador real: teclado do "Mais" (celular e barra lateral), aria-expanded, letra de 16 px e 44 px nos menus
// da Revisão e do idioma no celular (computador sem mudança) e menus pequenos abrindo em 150 ms.
// Rodar: node tests/menus-suspensos/test_playwright.js
const { abrir } = require('../painel-alunos/harness.js');
let ok = 0, bad = 0;
const L = (n, c, i) => { if (c) ok++; else { bad++; console.log('FALHOU:', n, i === undefined ? '' : JSON.stringify(i)); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const aberto = (p, id) => p.evaluate(i => document.getElementById(i).classList.contains('open'), id);
const foco = p => p.evaluate(() => { const a = document.activeElement; return a ? (a.id || a.dataset.tab || a.textContent.trim()) : null; });
(async () => {
  for (const lang of ['fr', 'zh']) {
    // ---- Celular: "Mais" da barra de baixo
    let h = await abrir({ lang, width: 390, height: 844 });
    let p = h.page;
    L(`${lang} celular: aria-expanded começa false`, (await p.getAttribute('#mais-btn', 'aria-expanded')) === 'false');
    await p.focus('#mais-btn'); await p.keyboard.press('Enter'); await sleep(100);
    L(`${lang} celular: Enter abre o "Mais"`, await aberto(p, 'user-menu-dropdown'));
    L(`${lang} celular: aria-expanded vira true`, (await p.getAttribute('#mais-btn', 'aria-expanded')) === 'true');
    const itens = await p.evaluate(() => [...document.querySelectorAll('#user-menu-dropdown .user-dropdown-item')].filter(b => b.getClientRects().length).map(b => b.id));
    await p.keyboard.press('ArrowDown');
    L(`${lang} celular: seta para baixo vai ao 1º item`, (await foco(p)) === itens[0], [await foco(p), itens[0]]);
    await p.keyboard.press('ArrowDown');
    L(`${lang} celular: seta de novo vai ao 2º`, (await foco(p)) === itens[1]);
    await p.keyboard.press('ArrowUp'); await p.keyboard.press('ArrowUp');
    L(`${lang} celular: seta para cima no 1º volta ao último`, (await foco(p)) === itens[itens.length - 1]);
    await p.keyboard.press('Home');
    L(`${lang} celular: Home vai ao 1º`, (await foco(p)) === itens[0]);
    await p.keyboard.press('Escape'); await sleep(100);
    L(`${lang} celular: Esc fecha`, !(await aberto(p, 'user-menu-dropdown')));
    L(`${lang} celular: fundo escuro some`, await p.evaluate(() => !document.getElementById('mais-backdrop')?.classList.contains('open')));
    L(`${lang} celular: foco volta ao "Mais"`, (await foco(p)) === 'mais-btn');
    L(`${lang} celular: aria-expanded volta a false`, (await p.getAttribute('#mais-btn', 'aria-expanded')) === 'false');
    await p.click('#mais-btn'); await sleep(100); await p.click('body', { position: { x: 200, y: 120 } }); await sleep(100);
    L(`${lang} celular: clique fora ainda fecha`, !(await aberto(p, 'user-menu-dropdown')));
    // Menus da Revisão e do idioma: 16 px e >= 44 px no celular
    await p.evaluate(() => openReviewSettingsModal()); await sleep(400);
    const rev = await p.evaluate(() => [...document.querySelectorAll('.review-settings-modal select')].filter(s => s.getClientRects().length).map(s => ({ id: s.id, fs: parseFloat(getComputedStyle(s).fontSize), h: s.getBoundingClientRect().height })));
    L(`${lang} celular: menus da Revisão visíveis`, rev.length >= 3, rev);
    L(`${lang} celular: menus da Revisão com 16 px`, rev.every(r => r.fs >= 16), rev);
    L(`${lang} celular: menus da Revisão com 44 px ou mais`, rev.every(r => r.h >= 44), rev);
    const idi = await p.evaluate(() => { const s = document.getElementById('ui-language-select'); const cs = getComputedStyle(s); return { fs: parseFloat(cs.fontSize), mh: parseFloat(cs.minHeight) }; });
    L(`${lang} celular: "Idioma da interface" com 16 px e min 44 px`, idi.fs >= 16 && idi.mh >= 44, idi);
    L(`${lang} celular: sem erros de JS`, h.errors.length === 0, h.errors);
    await h.close();

    // ---- Computador: barra lateral, pílula da conta, tempos e selects sem mudança
    h = await abrir({ lang, width: 1280, height: 900 });
    p = h.page;
    await p.focus('#sidebar-mais-btn'); await p.keyboard.press('ArrowDown'); await sleep(50);
    const lat = await p.evaluate(() => [...document.querySelectorAll('#sidebar-mais-menu [role="menuitem"]')].map(i => i.dataset.tab || i.id));
    L(`${lang} computador: seta no "Mais" abre e vai ao 1º item`, await aberto(p, 'sidebar-mais') && (await foco(p)) === lat[0], [await foco(p), lat]);
    await p.keyboard.press('ArrowDown');
    L(`${lang} computador: seta anda para o 2º item`, (await foco(p)) === lat[1]);
    await p.keyboard.press('ArrowDown');
    L(`${lang} computador: seta no último volta ao 1º`, (await foco(p)) === lat[0]);
    await p.keyboard.press('End');
    L(`${lang} computador: End vai ao último`, (await foco(p)) === lat[lat.length - 1]);
    await p.keyboard.press('Escape'); await sleep(50);
    L(`${lang} computador: Esc fecha e foco volta`, !(await aberto(p, 'sidebar-mais')) && (await foco(p)) === 'sidebar-mais-btn');
    // (a pílula da conta fica escondida no computador: a barra lateral faz o papel dela)
    await p.hover('#sidebar-mais-btn'); await sleep(250);
    const durLat = await p.evaluate(() => getComputedStyle(document.getElementById('sidebar-mais-menu')).animationDuration);
    L(`${lang} computador: "Mais" lateral abre em 150 ms`, durLat === '0.15s', durLat);
    await p.mouse.move(700, 400); await sleep(300);
    await p.evaluate(() => openReviewSettingsModal()); await sleep(400);
    const fsPc = await p.evaluate(() => [...document.querySelectorAll('.review-settings-modal select')].filter(s => s.getClientRects().length).map(s => getComputedStyle(s).fontSize));
    L(`${lang} computador: menus da Revisão mantêm a letra de antes (14 px)`, fsPc.length >= 3 && fsPc.every(f => f === '14px'), fsPc);
    L(`${lang} computador: sem erros de JS`, h.errors.length === 0, h.errors);
    await h.close();
  }
  // ---- Painel: menu de ações perto do fim da tela abre para cima (regra 2), no guia de estilo
  for (const [w, hh] of [[1280, 720], [390, 700]]) {
    const h = await abrir({ lang: 'fr', width: w, height: hh });
    const p = h.page;
    await p.goto(new URL(p.url()).origin + '/shared/painel/guia-de-estilo.html#menu-acoes'); await sleep(800);
    L(`guia ${w}: seção "Menu suspenso: as 5 regras" existe`, (await p.locator('#menu-suspenso li').count()) === 5);
    const sum = p.locator('#menu-acoes details.p-menu > summary').first();
    await sum.evaluate(el => { const r = el.getBoundingClientRect(); window.scrollBy(0, r.top - (innerHeight - r.height - 24)); }); await sleep(200);
    await sum.click(); await sleep(200);
    const pos = await p.evaluate(() => { const d = document.querySelector('#menu-acoes details.p-menu'), r = d.querySelector('.p-menu-lista').getBoundingClientRect(); return { abre: d.getAttribute('data-abre'), top: r.top, bottom: r.bottom, vh: innerHeight }; });
    L(`guia ${w}: perto do fim, abre para cima e cabe na tela`, pos.abre === 'acima' && pos.top >= 0 && pos.bottom <= pos.vh, pos);
    await p.keyboard.press('Escape'); await sleep(100);
    L(`guia ${w}: ao fechar, a marca some`, await p.evaluate(() => !document.querySelector('#menu-acoes details.p-menu').hasAttribute('data-abre')));
    await sum.evaluate(el => { const r = el.getBoundingClientRect(); window.scrollBy(0, r.top - 300); }); await sleep(200);
    await sum.click(); await sleep(200);
    L(`guia ${w}: com espaço embaixo, abre para baixo como antes`, await p.evaluate(() => !document.querySelector('#menu-acoes details.p-menu').hasAttribute('data-abre')));
    L(`guia ${w}: sem erros de JS`, h.errors.length === 0, h.errors);
    await h.close();
  }
  console.log(`menus-suspensos: ${ok}/${ok + bad} checks`); if (bad) process.exit(1);
})().catch(e => { console.error(e); process.exit(1); });
