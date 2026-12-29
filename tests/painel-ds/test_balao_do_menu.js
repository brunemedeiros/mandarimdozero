// "Mover cartão", "Editar material" e "Editar variante" em balão preso ao botão "Ações" (folha no celular; pedido da autora, 2026-12-29):
// o menu sai e o balão abre no mesmo botão, Cancelar limpa, tocar fora ou Esc guarda, rascunho por item, erro mantém aberto, salvar grava.
// Rodar: node tests/painel-ds/test_balao_do_menu.js   (MOTOR=webkit usa o motor do Safari; SHOT_DIR=/pasta salva capturas)
const path = require('path');
const { abrir } = require('../painel-alunos/harness.js'), { abrirAdmin } = require('../painel-admin/harness.js');
const OUT = process.env.SHOT_DIR || null, MOTOR = process.env.MOTOR || 'chromium';
let ok = 0, ruim = 0;
const check = (n, c, x) => { if (c) ok++; else { ruim++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x).slice(0, 400) : ''); } };
const V = (id, body) => ({ id, event_type: 'xp_earned', channel: 'in_app', language_app_key: 'frances', title: 'Boa ' + id, body, icon: '⭐', active: true, created_at: '2026-10-01T10:00:00Z' });

// campo = o que se escreve; bom = valor válido; ruim = valor que dá erro (null = a tela não tem erro dentro da caixa)
const TELAS = {
  mover: { caixa: '#dlg-mover-cartao', campo: '#mover-cartao-deck', item: 'data-move-flashcard',
    abrir: async (o) => { const h = await abrir(o); await h.page.waitForSelector('[data-tsu="geral"]');
      await h.page.evaluate(() => { TEACHER_PANEL_STATE.cardsSub = 'cards'; switchTeacherPanelSection('flashcards'); }); await h.page.waitForSelector('[data-tcc="pagina"]');
      await h.page.evaluate(() => { const d = window.__decks.find(x => x.name === 'Verbos'); window.__decks.push(Object.assign({}, d, { id: 9901, name: 'Comidas' }), Object.assign({}, d, { id: 9902, name: 'Viagem' })); });
      await h.page.evaluate(() => renderAdminFlashcardsView()); await h.page.waitForSelector('[data-tcc="pagina"]'); await h.page.click('[data-cards-tab="lista"]'); return h; },
    bom: '9902', salvo: (p, id) => p.evaluate(i => window.__cards.find(c => c.id === Number(i)).deck_id === 9902, id) },
  material: { caixa: '#dlg-editar-material', campo: '#editar-titulo', item: 'data-editar-material',
    abrir: async (o) => { const h = await abrir(o); await h.page.waitForSelector('[data-tsu="geral"]'); await h.page.evaluate(() => switchTeacherPanelSection('materials')); await h.page.waitForSelector('[data-tmt="pagina"]'); return h; },
    bom: 'Título novo', ruim: ' ', erro: '#editar-erro', salvo: p => p.evaluate(() => window.__mats.some(m => m.title === 'Título novo') && document.querySelector('[data-materiais-lista]').textContent.includes('Título novo')) },
  variante: { caixa: '#dlg-editar-variante', campo: '#editar-vtexto', item: 'data-editar-variante',
    abrir: async (o) => { const h = await abrirAdmin({ ...o, aba: 'notifications', seed: { notification_templates: [V(1, 'Texto um'), V(2, 'Texto dois'), V(3, 'Texto três')], notification_rules: [] } }); await h.page.waitForSelector('[data-tnt="pagina"]'); return h; },
    bom: 'Texto novo', ruim: ' ', erro: '#editar-verro', salvo: p => p.evaluate(() => window.__T.notification_templates.some(m => m.body === 'Texto novo') && document.querySelector('[data-notif-lista]').textContent.includes('Texto novo')) },
};

async function rodar(nome, o){
  const T = TELAS[nome], { width, height } = o, folha = width <= 600, R = `${MOTOR}/${nome}/${o.lang}/${o.scheme}/${width}`, L = (n, c, x) => check(`[${R}] ${n}`, c, x);
  const h = await T.abrir({ ...o, motor: MOTOR }), p = h.page;
  const parado = async () => { await p.waitForTimeout(120); await p.waitForFunction(() => !document.getAnimations().some(a => a.playState === 'running' && a.effect.target && a.effect.target.closest && a.effect.target.closest('.p-balao-form, .p-veu, .p-menu-lista'))); await p.waitForTimeout(80); };
  const ids = await p.$$eval(`[${T.item}]`, (l, a) => l.map(e => e.getAttribute(a)), T.item), [a, b] = ids;
  const botao = id => p.locator(`details:has([${T.item}="${id}"]) > summary`), item = id => p.locator(`[${T.item}="${id}"]`);
  const abre = async id => { await botao(id).click(); await parado(); await item(id).click(); await p.waitForSelector(T.caixa); await parado(); };
  const some = () => p.waitForFunction(() => !document.querySelector('[data-caixa-balao]'));
  const fora = async () => { if (folha) await p.mouse.click(width / 2, 12); else await p.mouse.click(4, 4); await some(); };
  const valor = () => p.inputValue(T.campo), escreve = v => nome === 'mover' ? p.selectOption(T.campo, v) : p.fill(T.campo, v);
  const geo = id => p.evaluate(([s, folha]) => {
    const el = document.querySelector('[data-caixa-balao]'), bt = document.querySelector(s).closest('details').querySelector('summary'), r = el.getBoundingClientRect(), k = bt.getBoundingClientRect(), tela = document.documentElement.clientWidth;
    const livres = [...el.querySelectorAll('footer button, h3')].every(x => { const q = x.getBoundingClientRect(), t = document.elementFromPoint(q.x + Math.min(q.width / 2, 40), q.y + q.height / 2); return t && el.contains(t); });
    const perto = folha ? Math.abs(r.bottom - innerHeight) < 1.5 : Math.min(Math.abs(r.top - k.bottom - 12), Math.abs(k.top - r.bottom - 12)) < 2 && r.left >= 15 && tela - r.right >= 15;
    const f = document.activeElement; return { ok: livres && perto && el.scrollWidth <= el.clientWidth + 1 && bt.getAttribute('aria-expanded') === 'true' && el.contains(f) && !document.querySelector('dialog[open]') && !bt.parentElement.open, livres, perto, foco: f.id, exp: bt.getAttribute('aria-expanded'), menu: bt.parentElement.open, r: [r.left, r.top, r.right, r.bottom], k: [k.left, k.top, k.bottom] };
  }, [`[${T.item}="${id}"]`, folha]);
  L('há dois itens para comparar', ids.length >= 2, ids);
  await abre(a); let g = await geo(a); L('abre preso ao "Ações" (ou folha), inteiro, com foco e sem o menu', g.ok, g);
  if (OUT) await p.screenshot({ path: path.join(OUT, `menu-${nome}-${MOTOR}-${o.lang}-${o.scheme}-${width}.png`) });
  const antes = await valor();
  await escreve(T.bom); await p.click(`${T.caixa} [data-caixa-cancelar]`); await some(); await abre(a); L('Cancelar limpa', await valor() === antes, await valor());
  await escreve(T.bom); await fora(); await abre(b); L('o rascunho de um não aparece em outro', await valor() !== T.bom, await valor());
  if (nome !== 'mover'){ await escreve('Outro texto'); }
  await p.keyboard.press('Escape'); await some();
  L('Esc fecha e devolve o foco ao "Ações", sem dizer que está fechado por cima do menu', await p.evaluate(s => { const bt = document.querySelector(s).closest('details').querySelector('summary'); return document.activeElement === bt && !bt.hasAttribute('aria-expanded'); }, `[${T.item}="${b}"]`));
  await abre(a); L('tocar fora guarda', await valor() === T.bom, await valor());
  if (!folha){
    await botao(a).click(); await some(); L('tocar de novo no "Ações" fecha o balão sem abrir o menu', !(await p.evaluate(() => !!document.querySelector('details.p-menu[open]')))); await parado();
    await botao(a).click(); await parado(); L('e o menu volta a abrir depois', await item(a).isVisible()); await p.keyboard.press('Escape'); await parado(); await abre(a);
  }
  if (T.ruim){ await escreve(T.ruim); await p.click(`${T.caixa} [type=submit]`); await p.waitForFunction(s => document.querySelector(s).textContent, T.erro); L('valor inválido: explica e continua aberto', await p.locator(T.caixa).isVisible()); await parado(); g = await geo(a); L('com o aviso, tudo ainda cabe', g.livres && g.perto, g); await escreve(T.bom); }
  await p.click(`${T.caixa} [type=submit]`); await some(); await p.waitForTimeout(150);
  L('salvar grava, fecha e atualiza a lista', await T.salvo(p, a));
  L('o foco volta para o "Ações" do mesmo item', await p.evaluate(s => { const i = document.querySelector(s); return !!i && document.activeElement === i.closest('details').querySelector('summary'); }, `[${T.item}="${a}"]`));
  if (nome !== 'mover'){ await abre(a); L('depois de salvar, abre com o dado novo e sem rascunho', await valor() === T.bom); await p.keyboard.press('Escape'); await some(); await abre(b); L('o rascunho do outro item continua lá', await valor() === 'Outro texto', await valor()); }
  L('sem erros de JavaScript', !h.errors.length, h.errors); await h.close();
}

(async () => {
  const casos = [['fr', 'light', 1280, 1000], ['fr', 'dark', 390, 844], ['zh', 'dark', 1280, 800], ['zh', 'light', 375, 667]];
  await Promise.all(Object.keys(TELAS).filter(n => !process.env.SO || process.env.SO === n).map(async n => { for (const [lang, scheme, width, height] of casos) await rodar(n, { lang, scheme, width, height }).catch(e => check(`${MOTOR}/${n}/${lang}/${width}`, false, e.message)); }));
  console.log(`balão a partir do menu: ${ok}/${ok + ruim} checks`); process.exit(ruim ? 1 : 0);
})();
