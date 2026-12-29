// Menus suspensos, Etapa 1 (2026-11-29; regras em .claude/rules/menus-suspensos.md, auditoria em docs/auditoria-menus-suspensos.md).
// fr, zh e pt, no navegador real: teclado do "Mais" (celular e barra lateral), aria-expanded, letra de 16 px e 44 px nos menus
// da Revisão e do idioma no celular (computador sem mudança) e menus pequenos abrindo pelo token --mov-menu-abre, que vale 200 ms (regra 5, movimento de 16/12; eram 150 ms);
// idioma, sino e balõezinhos 🔥 ⭐ também (computador e celular), abrindo em --mov-menu-abre e fechando em --mov-menu-fecha (150 ms);
// gaveta do "Mais" no celular em --mov-revelar-janela (300 ms) e --mov-gaveta-fecha (200 ms); Esc e aria-expanded do sino, do idioma e dos balõezinhos.
// Rodar: node tests/menus-suspensos/test_playwright.js
const { abrir } = require('../painel-alunos/harness.js');
let ok = 0, bad = 0;
const L = (n, c, i) => { if (c) ok++; else { bad++; console.log('FALHOU:', n, i === undefined ? '' : JSON.stringify(i)); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
// Regra 5 de .claude/rules/menus-suspensos.md (Brune, 2026-12-16, "Movimento e resposta" do Design System): menu abre em 200 ms.
// Se a autora mudar esse tempo, trocar aqui E em --mov-menu-abre (shared/movimento.css), junto com a regra 5.
const MENU_ABRE_MS = 200;
const MENU_FECHA_MS = 150;   // e fecha em 150 ms (--mov-menu-fecha), voltando para o botão
const GAVETA_ABRE_MS = 300;  // gaveta do celular abre em --mov-revelar-janela (300 ms, 2026-12-15)
const GAVETA_FECHA_MS = 200; // e fecha em --mov-gaveta-fecha (200 ms, opção A da autora, 2026-12-28)
const msDe = v => { v = String(v || '').split(',')[0].trim(); return v.endsWith('ms') ? parseFloat(v) : v.endsWith('s') ? parseFloat(v) * 1000 : NaN; };
// /pt entrou nos três blocos por idioma em 2026-12-28 (paridade entre sites, pedido da autora).
const SITES = ['fr', 'zh', 'pt'];
// Lê, na página, a animação de um elemento e o TEXTO da regra CSS que a dá (a duração calculada já vem resolvida, "0.2s";
// só o texto da regra mostra se ela usa o token ou um número escrito à mão). Entra em @media que vale para a tela atual.
const LER_ANIM = sel => {
  const el = document.querySelector(sel); if (!el) return null;
  const c = getComputedStyle(el), anim = c.animationName.split(',')[0].trim();
  let regra = null;
  const varre = rs => { for (const r of rs) {
    if (r.cssRules && r.conditionText !== undefined) { if (matchMedia(r.conditionText).matches) varre(r.cssRules); continue; }
    if (r.selectorText && r.style && r.style.animation && r.style.animation.includes(anim)) { try { if (el.matches(r.selectorText)) regra = r.style.animation; } catch (e) {} }
  } };
  for (const sh of document.styleSheets) { let rs; try { rs = sh.cssRules; } catch (e) { continue; } varre(rs); }
  return { anim, dur: c.animationDuration, regra };
};
// Os menus pequenos com o tempo do token (shared/movimento.css, regras mov-menu-in e .mov-fantasma; prévias aprovadas em 2026-12-28):
// idioma, sino e os balõezinhos 🔥 e ⭐, no computador e no celular. Cada um abre pelo token de abrir e fecha (cópia .mov-fantasma)
// pelo token de fechar. Fora: o ⋯ dos Decks (só existe com deck próprio; trava em tests/animacoes/test_movimento_banco_revisao.js).
// Fecha clicando de novo no botão (o mesmo gesto para os quatro; o Esc do sino tem conferência própria).
async function confereMenus(p, lang, tela, abreMs){
  const fechaTok = await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--mov-menu-fecha').trim());
  L(`${lang} ${tela}: --mov-menu-fecha vale ${MENU_FECHA_MS} ms (regra 5 do Design System)`, msDe(fechaTok) === MENU_FECHA_MS, fechaTok);
  for (const [nome, btn, menu, classe] of [
    ['menu do idioma', 'lang-switcher-btn', 'lang-switcher-dropdown', 'lang-switcher-dropdown'],
    ['sino', 'notifications-topbar-btn', 'notifications-dropdown', 'notifications-dropdown'],
    ['balãozinho da sequência 🔥', 'streak-btn', 'streak-pop', 'tpop'],
    ['balãozinho do XP ⭐', 'xp-week-btn', 'xp-week-pop', 'tpop']]) {
    await p.evaluate(b => document.getElementById(b).click(), btn); await sleep(60);
    const a = await p.evaluate(LER_ANIM, '#' + menu);
    L(`${lang} ${tela}: ${nome} abre pelo token --mov-menu-abre`,
      !!a && a.anim === 'mov-menu-in' && msDe(a.dur) === abreMs && /var\(--mov-menu-abre\)/.test(a.regra || ''), a);
    await p.evaluate(b => document.getElementById(b).click(), btn);
    const f = await p.evaluate(LER_ANIM, '.mov-fantasma.' + classe);
    L(`${lang} ${tela}: ${nome} fecha pelo token --mov-menu-fecha`,
      !!f && f.anim === 'mov-menu-out' && msDe(f.dur) === msDe(fechaTok) && /var\(--mov-menu-fecha\)/.test(f.regra || ''), f);
    await sleep(300);   // espera a cópia sumir antes do próximo
  }
}
const aberto = (p, id) => p.evaluate(i => document.getElementById(i).classList.contains('open'), id);
const foco = p => p.evaluate(() => { const a = document.activeElement; return a ? (a.id || a.dataset.tab || a.textContent.trim()) : null; });
(async () => {
  for (const lang of SITES) {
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
    // ---- Celular: os mesmos menus pequenos, e a gaveta do "Mais" (menu da conta; a mesma regra de saída vale para o painel da lição no mapa da trilha)
    const abreCel = await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--mov-menu-abre').trim());
    await confereMenus(p, lang, 'celular', msDe(abreCel));
    const tokG = await p.evaluate(() => ['--mov-revelar-janela', '--mov-gaveta-fecha'].map(n => getComputedStyle(document.documentElement).getPropertyValue(n).trim()));
    L(`${lang} celular: --mov-revelar-janela vale ${GAVETA_ABRE_MS} ms (gaveta abre)`, msDe(tokG[0]) === GAVETA_ABRE_MS, tokG);
    L(`${lang} celular: --mov-gaveta-fecha vale ${GAVETA_FECHA_MS} ms (gaveta fecha)`, msDe(tokG[1]) === GAVETA_FECHA_MS, tokG);
    await p.evaluate(() => document.getElementById('mais-btn').click()); await sleep(60);
    const ga = await p.evaluate(LER_ANIM, '#user-menu-dropdown');
    L(`${lang} celular: gaveta do "Mais" abre pelo token --mov-revelar-janela`,
      !!ga && ga.anim === 'mov-gaveta-in' && msDe(ga.dur) === msDe(tokG[0]) && /var\(--mov-revelar-janela\)/.test(ga.regra || ''), ga);
    await p.keyboard.press('Escape');
    const gf = await p.evaluate(LER_ANIM, '.mov-fantasma.user-dropdown:not(.notifications-dropdown)');
    L(`${lang} celular: gaveta do "Mais" fecha pelo token --mov-gaveta-fecha`,
      !!gf && gf.anim === 'mov-gaveta-out' && msDe(gf.dur) === msDe(tokG[1]) && /var\(--mov-gaveta-fecha\)/.test(gf.regra || ''), gf);
    await sleep(400);
    // Menus da Revisão e do idioma: 16 px e >= 44 px no celular
    await p.evaluate(() => openReviewSettingsModal()); await sleep(400);
    const rev = await p.evaluate(() => [...document.querySelectorAll('.review-settings-modal select')].filter(s => s.getClientRects().length).map(s => ({ id: s.id, fs: parseFloat(getComputedStyle(s).fontSize), h: s.getBoundingClientRect().height })));
    L(`${lang} celular: menus da Revisão visíveis`, rev.length >= 3, rev);
    L(`${lang} celular: menus da Revisão com 16 px`, rev.every(r => r.fs >= 16), rev);
    L(`${lang} celular: menus da Revisão com 44 px ou mais`, rev.every(r => r.h >= 44), rev);
    // Seletor "Idioma da interface": se o site tem, ele precisa de 16 px e 44 px. Hoje o /pt não tem (o site dele só existe em inglês,
    // scripts/gerar-pt-index.py); quando ganhar, a conferência passa a valer lá sozinha. Faltar no fr ou no zh é erro (2026-12-28).
    const idi = await p.evaluate(() => { const s = document.getElementById('ui-language-select'); if (!s) return null; const cs = getComputedStyle(s); return { fs: parseFloat(cs.fontSize), mh: parseFloat(cs.minHeight) }; });
    if (idi) L(`${lang} celular: "Idioma da interface" com 16 px e min 44 px`, idi.fs >= 16 && idi.mh >= 44, idi);
    else L(`${lang} celular: sem seletor "Idioma da interface" só no /pt (hoje só em inglês)`, lang === 'pt');
    L(`${lang} celular: sem erros de JS`, h.errors.length === 0, h.errors);
    await h.close();

    // ---- Computador: barra lateral, pílula da conta, tempos e selects sem mudança
    h = await abrir({ lang, width: 1280, height: 900 });
    p = h.page;
    L(`${lang} computador: "Mais" lateral começa com aria-expanded false`, (await p.getAttribute('#sidebar-mais-btn', 'aria-expanded')) === 'false');
    await p.focus('#sidebar-mais-btn'); await p.keyboard.press('ArrowDown'); await sleep(50);
    const lat = await p.evaluate(() => [...document.querySelectorAll('#sidebar-mais-menu [role="menuitem"]')].map(i => i.dataset.tab || i.id));
    L(`${lang} computador: seta no "Mais" abre e vai ao 1º item`, await aberto(p, 'sidebar-mais') && (await foco(p)) === lat[0], [await foco(p), lat]);
    L(`${lang} computador: "Mais" lateral aberto põe aria-expanded true`, (await p.getAttribute('#sidebar-mais-btn', 'aria-expanded')) === 'true');
    await p.keyboard.press('ArrowDown');
    L(`${lang} computador: seta anda para o 2º item`, (await foco(p)) === lat[1]);
    await p.keyboard.press('ArrowDown');
    L(`${lang} computador: seta no último volta ao 1º`, (await foco(p)) === lat[0]);
    await p.keyboard.press('End');
    L(`${lang} computador: End vai ao último`, (await foco(p)) === lat[lat.length - 1]);
    await p.keyboard.press('Escape'); await sleep(50);
    L(`${lang} computador: Esc fecha e foco volta`, !(await aberto(p, 'sidebar-mais')) && (await foco(p)) === 'sidebar-mais-btn');
    L(`${lang} computador: Esc no "Mais" lateral volta aria-expanded a false`, (await p.getAttribute('#sidebar-mais-btn', 'aria-expanded')) === 'false');
    // (a pílula da conta fica escondida no computador: a barra lateral faz o papel dela)
    await p.hover('#sidebar-mais-btn'); await sleep(250);
    // Duas garantias separadas: (1) o menu usa o token --mov-menu-abre (shared/movimento.css) e (2) o token vale o da regra 5 (MENU_ABRE_MS).
    // Assim uma troca acidental no token também fica vermelha, e a mensagem diz qual das duas falhou.
    // (o "Mais" lateral não tem animação de saída: não entra na lista .mov-fantasma, então não há 150 ms de fechamento a conferir)
    const durLat = await p.evaluate(() => {
      const ms = v => { v = String(v).trim(); return v.endsWith('ms') ? parseFloat(v) : v.endsWith('s') ? parseFloat(v) * 1000 : NaN; };
      const token = getComputedStyle(document.documentElement).getPropertyValue('--mov-menu-abre');
      const menu = getComputedStyle(document.getElementById('sidebar-mais-menu')).animationDuration;
      // A duração calculada já vem resolvida ("0.2s"); para saber se a regra usa o TOKEN (e não um 200ms escrito à mão), lê o texto da regra.
      let regra = null;
      for (const sh of document.styleSheets) { let rs; try { rs = sh.cssRules; } catch (e) { continue; }
        for (const r of rs) if (r.selectorText === '.sidebar-mais.open .sidebar-mais-menu' && r.style.animation) regra = r.style.animation; }
      return { token: token.trim(), tokenMs: ms(token), menu, menuMs: ms(menu), regra };
    });
    L(`${lang} computador: "Mais" lateral usa o token --mov-menu-abre`,
      Number.isFinite(durLat.tokenMs) && durLat.menuMs === durLat.tokenMs && /var\(--mov-menu-abre\)/.test(durLat.regra || ''), durLat);
    L(`${lang} computador: --mov-menu-abre vale ${MENU_ABRE_MS} ms (regra 5 do Design System)`,
      durLat.tokenMs === MENU_ABRE_MS, durLat);
    // ---- Pelo teclado (regra 3; 2026-12-28): Enter abre, aria-expanded acompanha, Esc fecha e devolve o foco ao botão.
    // Sino, menu do idioma e os balõezinhos 🔥 e ⭐ (os balõezinhos usam o atributo hidden em vez da classe .open).
    // (tira o mouse de cima do "Mais" lateral, que abre com o mouse por cima e também fecha no Esc puxando o foco para ele)
    await p.mouse.move(700, 400); await sleep(300);
    for (const [nome, btn, menu] of [
      ['sino', 'notifications-topbar-btn', 'notifications-dropdown'],
      ['menu do idioma', 'lang-switcher-btn', 'lang-switcher-dropdown'],
      ['balãozinho da sequência 🔥', 'streak-btn', 'streak-pop'],
      ['balãozinho do XP ⭐', 'xp-week-btn', 'xp-week-pop']]) {
      const vis = () => p.evaluate(i => { const el = document.getElementById(i); if (!el) return false; return el.classList.contains('tpop') ? !el.hidden : el.classList.contains('open'); }, menu);
      const exp = () => p.getAttribute('#' + btn, 'aria-expanded');
      L(`${lang} computador: ${nome} começa fechado com aria-expanded false`, !(await vis()) && (await exp()) === 'false', [await vis(), await exp()]);
      await p.focus('#' + btn); await p.keyboard.press('Enter'); await sleep(150);
      L(`${lang} computador: Enter abre o ${nome} e aria-expanded vira true`, (await vis()) && (await exp()) === 'true', [await vis(), await exp()]);
      await p.keyboard.press('Escape'); await sleep(50);
      L(`${lang} computador: Esc fecha o ${nome}, devolve o foco e aria-expanded volta a false`,
        !(await vis()) && (await foco(p)) === btn && (await exp()) === 'false', [await vis(), await foco(p), await exp()]);
      await sleep(300);   // espera a cópia de saída sumir
    }
    await confereMenus(p, lang, 'computador', durLat.tokenMs);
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
    await sum.click(); await sleep(600);
    const pos = await p.evaluate(() => { const d = document.querySelector('#menu-acoes details.p-menu'), r = d.querySelector('.p-menu-lista').getBoundingClientRect(); return { abre: d.getAttribute('data-abre'), top: r.top, bottom: r.bottom, vh: innerHeight }; });
    if (w <= 600) L(`guia ${w}: no celular é uma folha encostada embaixo, inteira na tela`, pos.abre === null && pos.top >= 0 && Math.abs(pos.bottom - pos.vh) < 2, pos);   // escolha da autora, 2026-12-28
    else L(`guia ${w}: perto do fim, abre para cima e cabe na tela`, pos.abre === 'acima' && pos.top >= 0 && pos.bottom <= pos.vh, pos);
    await p.keyboard.press('Escape'); await sleep(600);
    L(`guia ${w}: ao fechar, a marca some`, await p.evaluate(() => !document.querySelector('#menu-acoes details.p-menu').hasAttribute('data-abre')));
    await sum.evaluate(el => { const r = el.getBoundingClientRect(); window.scrollBy(0, r.top - 300); }); await sleep(200);
    await sum.click(); await sleep(600);
    L(`guia ${w}: com espaço embaixo, abre para baixo como antes`, await p.evaluate(() => !document.querySelector('#menu-acoes details.p-menu').hasAttribute('data-abre')));
    if (w < 500){
      const alt = await p.evaluate(() => { const d = document.querySelector('#menu-acoes details.p-menu'); return { s: d.querySelector('summary').getBoundingClientRect().height, i: [...d.querySelectorAll('.p-menu-item')].filter(x => x.getClientRects().length).map(x => x.getBoundingClientRect().height) }; });
      L(`guia ${w}: no celular, botão e itens do ⋯ com 44 px`, alt.s >= 44 && alt.i.length > 0 && alt.i.every(x => x >= 44), alt);
    }
    L(`guia ${w}: sem erros de JS`, h.errors.length === 0, h.errors);
    await h.close();
  }
  // ---- Menu de idioma do topo (bandeira): teclado
  for (const lang of SITES) {
    const h = await abrir({ lang, width: 1280, height: 900 }); const p = h.page;
    await p.focus('#lang-switcher-btn'); await p.keyboard.press('ArrowDown'); await sleep(100);
    const itens = await p.evaluate(() => [...document.querySelectorAll('#lang-switcher-dropdown .lang-switcher-item')].filter(i => i.getClientRects().length).length);
    const a = await p.evaluate(() => ({ open: document.getElementById('lang-switcher-dropdown').classList.contains('open'), foco: document.activeElement.classList.contains('lang-switcher-item'), exp: document.getElementById('lang-switcher-btn').getAttribute('aria-expanded') }));
    L(`${lang} bandeira: seta abre e vai ao 1º item`, itens > 0 && a.open && a.foco && a.exp === 'true', [itens, a]);
    await p.keyboard.press('End');
    const fim = await p.evaluate(() => { const l = [...document.querySelectorAll('#lang-switcher-dropdown .lang-switcher-item')].filter(i => i.getClientRects().length); return document.activeElement === l[l.length - 1]; });
    L(`${lang} bandeira: End vai ao último`, fim);
    await p.keyboard.press('Escape'); await sleep(100);
    L(`${lang} bandeira: Esc fecha e devolve o foco`, await p.evaluate(() => !document.getElementById('lang-switcher-dropdown').classList.contains('open') && document.activeElement.id === 'lang-switcher-btn'));
    L(`${lang} bandeira: sem erros de JS`, h.errors.length === 0, h.errors);
    await h.close();
  }
  // ---- Menus do app perto do fim da tela abrem para cima (regra 2): ⋯ do cartão de amigo e ⋯ dos Decks, com o CSS real
  for (const lang of SITES) {
    const h = await abrir({ lang, width: 390, height: 700 }); const p = h.page;
    const r = await p.evaluate(() => {
      const caixa = document.createElement('div');
      caixa.innerHTML = `<div class="friend-card" style="position:fixed;left:10px;right:10px;bottom:10px;height:60px"><button type="button" class="friend-card-more" data-friend-menu="x">⋯</button><div class="friend-card-menu" role="menu"><button>Um</button><button>Dois</button><button>Três</button></div></div>
        <details class="deck-more-menu" open style="position:fixed;right:10px;bottom:10px"><summary>⋯</summary><div class="deck-more-menu-list" role="menu"><button role="menuitem">A</button><button role="menuitem">B</button></div></details>`;
      document.body.appendChild(caixa);
      const fm = caixa.querySelector('.friend-card-menu'), dm = caixa.querySelector('.deck-more-menu');
      const antes = { f: fm.getBoundingClientRect().bottom, d: dm.querySelector('.deck-more-menu-list').getBoundingClientRect().bottom };
      MenusSuspensos.abrirAcima(fm, caixa.querySelector('.friend-card-more'), fm);
      MenusSuspensos.abrirAcima(dm, dm.querySelector('summary'), dm.querySelector('.deck-more-menu-list'));
      const fr = fm.getBoundingClientRect(), dr = dm.querySelector('.deck-more-menu-list').getBoundingClientRect();
      const out = { vh: innerHeight, antes, f: [fm.getAttribute('data-abre'), fr.top, fr.bottom], d: [dm.getAttribute('data-abre'), dr.top, dr.bottom],
        alt: [...fm.querySelectorAll('button')].map(b => b.getBoundingClientRect().height) };
      caixa.remove(); return out;
    });
    L(`${lang}: os dois menus estavam cortados antes`, r.antes.f > r.vh && r.antes.d > r.vh, r);
    L(`${lang}: ⋯ do amigo abre para cima e cabe`, r.f[0] === 'acima' && r.f[1] >= 0 && r.f[2] <= r.vh, r.f);
    L(`${lang}: ⋯ dos Decks abre para cima e cabe`, r.d[0] === 'acima' && r.d[1] >= 0 && r.d[2] <= r.vh, r.d);
    L(`${lang}: itens do ⋯ do amigo com 44 px no celular`, r.alt.every(x => x >= 44), r.alt);
    // A 90 px da barra fixa de baixo (2026-12-29): a lista cabia na tela, mas o último item ficava atrás da barra.
    const b = await p.evaluate(() => {
      // o ⋯ do amigo é mais baixo: a 30 px da barra é que a lista dele entra atrás dela; o ⋯ dos Decks, a 90 px
      const nav = document.getElementById('app-bottom-nav'), navTop = nav.getBoundingClientRect().top, base = innerHeight - navTop + 90, baseAmigo = innerHeight - navTop + 30;
      const caixa = document.createElement('div');
      caixa.innerHTML = `<div class="friend-card" style="position:fixed;left:10px;right:10px;bottom:${baseAmigo}px;height:40px"><button type="button" class="friend-card-more" data-friend-menu="x">⋯</button><div class="friend-card-menu" role="menu"><button>Um</button><button>Dois</button></div></div>
        <details class="deck-more-menu" open style="position:fixed;right:10px;bottom:${base}px"><summary>⋯</summary><div class="deck-more-menu-list" role="menu"><button role="menuitem">A</button><button role="menuitem">B</button></div></details>`;
      document.body.appendChild(caixa);
      const fm = caixa.querySelector('.friend-card-menu'), dm = caixa.querySelector('.deck-more-menu');
      fm.style.display = 'block';
      const antes = { f: fm.getBoundingClientRect().bottom, d: dm.querySelector('.deck-more-menu-list').getBoundingClientRect().bottom };
      MenusSuspensos.abrirAcima(fm, caixa.querySelector('.friend-card-more'), fm);
      MenusSuspensos.abrirAcima(dm, dm.querySelector('summary'), dm.querySelector('.deck-more-menu-list'));
      const fr = fm.getBoundingClientRect(), dr = dm.querySelector('.deck-more-menu-list').getBoundingClientRect();
      const out = { vh: innerHeight, navTop, antes, f: [fm.getAttribute('data-abre'), fr.top, fr.bottom], d: [dm.getAttribute('data-abre'), dr.top, dr.bottom] };
      caixa.remove(); return out;
    });
    L(`${lang}: perto da barra de baixo, a lista cabia na tela mas entrava atrás da barra (preparação)`, b.antes.f <= b.vh && b.antes.f > b.navTop && b.antes.d <= b.vh && b.antes.d > b.navTop, b);
    L(`${lang}: ⋯ do amigo a 30 px da barra de baixo abre para cima, acima da barra`, b.f[0] === 'acima' && b.f[1] >= 0 && b.f[2] <= b.navTop, b.f);
    L(`${lang}: ⋯ dos Decks a 90 px da barra de baixo abre para cima, acima da barra`, b.d[0] === 'acima' && b.d[1] >= 0 && b.d[2] <= b.navTop, b.d);
    // Topo parado (🔥 ⭐ sino): abrir para cima só se a lista não entrar atrás dele (2026-12-29). Lista alta perto da barra de baixo
    // cabe acima do botão só contando a área atrás do topo: então fica para baixo, como antes da regra.
    const t = await p.evaluate(() => {
      const topoPe = document.querySelector('.topbar').getBoundingClientRect().bottom;
      const caixa = document.createElement('div');
      caixa.innerHTML = `<details class="deck-more-menu" open style="position:fixed;right:10px;top:0"><summary>⋯</summary><div class="deck-more-menu-list" role="menu" style="height:330px"><button role="menuitem">A</button></div></details>`;
      document.body.appendChild(caixa);
      const dm = caixa.querySelector('.deck-more-menu'), sum = dm.querySelector('summary'), l = dm.querySelector('.deck-more-menu-list');
      const h = l.getBoundingClientRect().height;
      dm.style.top = Math.round(topoPe + h - 40) + 'px';   // em cima, a lista só cabe contando os 40 px atrás do topo
      MenusSuspensos.abrirAcima(dm, sum, l);
      const lr = l.getBoundingClientRect();
      const out = { topoPe: Math.round(topoPe), gTop: Math.round(sum.getBoundingClientRect().top), h: Math.round(lr.height), abre: dm.getAttribute('data-abre'), nav: Math.round(document.getElementById('app-bottom-nav').getBoundingClientRect().top) };
      caixa.remove(); return out;
    });
    L(`${lang}: lista que só caberia em cima atrás do topo parado não abre para cima`, t.abre === null && t.gTop - t.h - 8 >= 8 && t.gTop - t.h - 8 < t.topoPe + 8 && t.gTop + 40 + t.h > t.nav, t);
    L(`${lang}: sem erros de JS (menus do app)`, h.errors.length === 0, h.errors);
    await h.close();
  }
  // ---- Busca em menu comum (regra 4): select[data-p-busca] com mais de 10 opções, dentro e fora do painel
  for (const [w, hh] of [[1280, 900], [390, 800]]) {
    const h = await abrir({ lang: 'fr', width: w, height: hh }); const p = h.page;
    await p.evaluate(() => {
      const nomes = ['Ana Beatriz Lopes', 'Bruno Carvalho', 'Camila Ferraz', 'Daniel Moreira', 'Eduarda Pires', 'Felipe Andrade', 'Gabriela Souto', 'Helena Duarte', 'Igor Matos', 'Júlia Ramos', 'Mariana Alves', 'Mário Neves'];
      const sel = (extra) => `<select aria-label="Aluno" ${extra}><option value="">Todos os alunos</option>${nomes.map((n, i) => `<option value="id${i}">${n}</option>`).join('')}</select>`;
      const d = document.createElement('div'); d.id = 'teste-busca'; d.style.cssText = 'position:fixed;top:60px;left:10px;right:10px;z-index:99999;background:#fff;padding:10px';
      d.innerHTML = `<div class="painel"><div class="p-ferramentas" id="tb-dentro">${sel('data-p-busca data-teste="dentro"')}</div></div>
        <div id="tb-fora"><label>${sel('data-p-busca data-teste="fora"')}</label></div>
        <div id="tb-curto"><select data-p-busca data-teste="curto"><option value="">Todos</option><option value="a">A</option></select></div>`;
      document.body.appendChild(d);
      window.__mud = [];
      d.addEventListener('change', e => window.__mud.push(e.target.dataset.teste + ':' + e.target.value));
    });
    await sleep(150);
    const est = await p.evaluate(() => ({ dentro: !!document.querySelector('#tb-dentro .p-combo'), fora: !!document.querySelector('#tb-fora .p-busca-select.painel .p-combo'),
      curto: !!document.querySelector('#tb-curto .p-combo'), selEscondido: document.querySelector('[data-teste="dentro"]').hidden,
      ph: document.querySelector('#tb-dentro input').placeholder }));
    L(`busca ${w}: select longo vira busca (dentro e fora do painel); curto fica como está`, est.dentro && est.fora && !est.curto && est.selEscondido, est);
    L(`busca ${w}: "Todos os alunos" vira o texto de ajuda`, est.ph === 'Todos os alunos', est.ph);
    for (const lugar of ['dentro', 'fora']) {
      const inp = `#tb-${lugar} .p-combo input`;
      await p.click(inp); await sleep(80);
      const todas = await p.evaluate(s => [...document.querySelectorAll(s.replace('input', 'li[role=option]'))].filter(l => !l.hidden).length, inp);
      L(`busca ${w} ${lugar}: sem nada digitado mostra a lista inteira (13)`, todas === 13, todas);
      await p.keyboard.type('mar'); await sleep(80);
      const vis = await p.evaluate(s => [...document.querySelectorAll(s.replace('input', 'li[role=option]'))].filter(l => !l.hidden).map(l => l.textContent), inp);
      L(`busca ${w} ${lugar}: "mar" acha Mariana e Mário`, vis.join('|') === 'Mariana Alves|Mário Neves', vis);
      await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); await sleep(80);
      const esc = await p.evaluate(([s, l]) => ({ v: document.querySelector(`[data-teste="${l}"]`).value, txt: document.querySelector(s).value, mud: window.__mud.slice(-1)[0] }), [inp, lugar]);
      L(`busca ${w} ${lugar}: seta + Enter escolhe Mário e avisa a tela (change)`, esc.v === 'id11' && esc.txt === 'Mário Neves' && esc.mud === lugar + ':id11', esc);
      await p.click(inp); await p.keyboard.press('Control+A'); await p.keyboard.press('Backspace'); await sleep(80);
      const volta = await p.evaluate(l => ({ v: document.querySelector(`[data-teste="${l}"]`).value, mud: window.__mud.slice(-1)[0] }), lugar);
      L(`busca ${w} ${lugar}: apagar o texto volta para "Todos"`, volta.v === '' && volta.mud === lugar + ':', volta);
      await p.keyboard.press('Escape');
    }
    if (w < 500) {
      const alt = await p.evaluate(() => { const i = document.querySelector('#tb-dentro .p-combo input'); return { caixa: i.closest('.p-grupo-entrada').getBoundingClientRect().height, fs: parseFloat(getComputedStyle(i).fontSize) }; });
      L('busca celular: campo com 44 px e letra de 16 px', alt.caixa >= 44 && alt.fs >= 16, alt);
    }
    await p.evaluate(() => { const c = document.querySelector('#tb-dentro .p-combo'); c.closest('.p-ferramentas').innerHTML = c.closest('.p-ferramentas').innerHTML.replace(/<div class="p-busca-select[\s\S]*$/, ''); });
    await sleep(150);
    L(`busca ${w}: tela redesenhada ganha a busca de novo`, await p.evaluate(() => document.querySelectorAll('#tb-dentro .p-combo').length === 1));
    // Escolha de conta (Alunos > Vincular): 1ª opção desabilitada vira só texto de ajuda; a tela troca as opções e a busca se refaz
    const conta = await p.evaluate(async () => {
      const n = []; for (let i = 0; i < 14; i++) n.push(`<option value="u${i}">Conta ${i} (@conta${i})</option>`);
      const d = document.createElement('div'); d.className = 'painel'; d.id = 'tb-conta';
      d.innerHTML = `<label>Conta<select id="tb-conta-sel" data-p-busca><option value="" disabled selected>Selecione uma conta</option>${n.join('')}</select></label>`;
      document.body.appendChild(d); await new Promise(r => setTimeout(r, 50));
      const r1 = { ph: d.querySelector('.p-combo input').placeholder, itens: d.querySelectorAll('.p-combo li[role=option]').length };
      document.getElementById('tb-conta-sel').innerHTML = '<option value="" disabled selected>Selecione uma conta</option>' + n.slice(0, 12).map(x => x.replace('Conta', 'Outra')).join('');
      await new Promise(r => setTimeout(r, 50));
      const r2 = { caixas: d.querySelectorAll('.p-combo').length, itens: d.querySelectorAll('.p-combo li[role=option]').length, primeiro: d.querySelector('.p-combo li[role=option]').textContent };
      document.getElementById('tb-conta-sel').innerHTML = '<option value="" disabled selected>Selecione</option><option value="a">A</option>';
      await new Promise(r => setTimeout(r, 50));
      const r3 = { caixas: d.querySelectorAll('.p-combo').length, selVisivel: !document.getElementById('tb-conta-sel').hidden };
      d.remove(); return { r1, r2, r3 };
    });
    // P-061: Enter com a lista fechada, dentro de um formulário, não envia o formulário (abre a lista)
    const enter = await p.evaluate(async () => {
      const n = []; for (let i = 0; i < 12; i++) n.push(`<option value="u${i}">Conta ${i}</option>`);
      const d = document.createElement('div'); d.className = 'painel'; d.id = 'tb-form';
      d.innerHTML = `<form><label>Conta<select data-p-busca><option value="" disabled selected>Selecione</option>${n.join('')}</select></label><button>Enviar</button></form>`;
      document.body.appendChild(d); await new Promise(r => setTimeout(r, 50));
      window.__enviou = 0; d.querySelector('form').addEventListener('submit', e => { e.preventDefault(); window.__enviou++; });
      const inp = d.querySelector('.p-combo input'); inp.focus(); await new Promise(r => setTimeout(r, 20));
      d.querySelector('.p-combo-lista').hidden = true;
      return true;
    });
    await p.keyboard.press('Enter'); await sleep(80);
    const r61 = await p.evaluate(() => ({ enviou: window.__enviou, aberta: !document.querySelector('#tb-form .p-combo-lista').hidden }));
    await p.evaluate(() => document.getElementById('tb-form').remove());
    L(`busca ${w}: Enter com a lista fechada não envia o formulário e abre a lista (P-061)`, enter && r61.enviou === 0 && r61.aberta, r61);
    L(`busca ${w}: conta: "Selecione uma conta" vira texto de ajuda, fora da lista`, conta.r1.ph === 'Selecione uma conta' && conta.r1.itens === 14, conta.r1);
    L(`busca ${w}: conta: a tela troca as opções e a busca se refaz`, conta.r2.caixas === 1 && conta.r2.itens === 12 && conta.r2.primeiro.startsWith('Outra'), conta.r2);
    L(`busca ${w}: conta: com 10 ou menos opções volta o menu comum`, conta.r3.caixas === 0 && conta.r3.selVisivel, conta.r3);
    L(`busca ${w}: sem erros de JS`, h.errors.length === 0, h.errors);
    await h.close();
  }
  // ---- Página de entrada: botão de idioma com 44 px no celular
  { const h = await abrir({ lang: 'fr', width: 390, height: 800 }); const p = h.page;
    await p.goto(new URL(p.url()).origin + '/index.html'); await sleep(800);
    const alt = await p.evaluate(() => { const b = document.querySelector('.site-lang-btn'); return b ? b.getBoundingClientRect().height : -1; });
    L('entrada: botão de idioma com 44 px no celular', alt >= 44, alt);
    await h.close(); }
  console.log(`menus-suspensos: ${ok}/${ok + bad} checks`); if (bad) process.exit(1);
})().catch(e => { console.error(e); process.exit(1); });
