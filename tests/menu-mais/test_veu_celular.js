// Menu "Mais" no celular: escolher QUALQUER item tira o fundo escuro (#mais-backdrop) e a tela volta a responder ao toque.
// Erro de 2026-12-03 a 2026-12-26: os itens fecham só o menu e closeUserMenuDropdown() desistia, deixando o fundo preso.
// Uso: node tests/menu-mais/test_veu_celular.js [fr|zh|pt] (sem argumento, os três).
const { abrir } = require('../painel-alunos/harness.js');
let ok = 0, bad = 0;
const L = (n, c, i) => { if (c) ok++; else { bad++; console.log('FALHOU:', n, i === undefined ? '' : JSON.stringify(i)); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function rodar(lang, width, height){
  const h = await abrir({ lang, width, height }), p = h.page, tag = `${lang} ${width}px`;
  // Itens de professora, aluna e admin aparecem todos, para nenhum ficar sem conferir.
  await p.addStyleTag({ content: '#teacher-panel-btn,#student-panel-btn,#admin-badges-btn{display:block!important}' });
  const estado = () => p.evaluate(() => {
    const f = document.getElementById('mais-backdrop'), alvo = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
    return { fundo: getComputedStyle(f).display !== 'none', menu: document.getElementById('user-menu-dropdown').classList.contains('open'),
      cobre: alvo === f, expandido: document.getElementById('mais-btn').getAttribute('aria-expanded') };
  });
  const limpo = e => !e.fundo && !e.menu && !e.cobre && e.expandido === 'false';
  const ids = await p.evaluate(() => [...document.querySelectorAll('#user-menu-dropdown .user-dropdown-item')].map(b => b.id).filter(id => id !== 'logout-btn'));
  let testados = 0;
  for (const id of ids){
    // Zera à força entre um item e outro, para a falha de um não derrubar os seguintes.
    await p.evaluate(() => { document.querySelectorAll('.app-modal-overlay').forEach(e => { e.style.display = 'none'; }); ['mais-backdrop', 'user-menu-dropdown'].forEach(i => document.getElementById(i).classList.remove('open')); switchTab('review'); });
    await p.click('#mais-btn'); await sleep(400);
    if (!(await p.isVisible('#' + id))) continue; // item que no celular mora na barra de baixo
    L(`${tag} ${id}: menu aberto tem o fundo escuro`, (await estado()).fundo);
    await p.click('#' + id); await sleep(350); testados++;
    let e = await estado(); L(`${tag} ${id}: escolher tira o fundo escuro`, limpo(e), e);
    if (id === 'teacher-panel-btn'){ await p.goBack(); await sleep(350); e = await estado(); L(`${tag}: voltar do Painel da professora não traz o fundo`, limpo(e), e); }
  }
  L(`${tag}: conferiu professora, admin, configurações, ranking, aluno e reportar`, testados >= 6, testados);
  await p.evaluate(() => document.querySelectorAll('.app-modal-overlay').forEach(e => { e.style.display = 'none'; }));
  await p.evaluate(() => { ['mais-backdrop', 'user-menu-dropdown'].forEach(i => document.getElementById(i).classList.remove('open')); });
  for (const [nome, fechar] of [['tocar fora', () => p.mouse.click(width / 2, 60)], ['Esc', () => p.keyboard.press('Escape')],
    ['abrir o sino', () => p.evaluate(() => document.getElementById('notifications-topbar-btn').click())]]){
    await p.click('#mais-btn'); await sleep(400); await fechar(); await sleep(350);
    const e = await estado(); L(`${tag}: ${nome} fecha o menu e o fundo`, limpo(e), e);
    await p.evaluate(() => document.body.click());
  }
  L(`${tag}: sem erros de JS`, h.errors.length === 0, h.errors);
  await h.close();
}
(async () => {
  const langs = process.argv[2] ? [process.argv[2]] : ['fr', 'zh', 'pt'];
  await Promise.all(langs.map(async l => { await rodar(l, 375, 667); await rodar(l, 440, 956); }));
  console.log(`menu-mais, fundo no celular: ${ok}/${ok + bad} checks`); if (bad) process.exit(1);
})().catch(e => { console.error(e); process.exit(1); });
