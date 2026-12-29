// "+ Novo aluno", "Editar", "Editar ficha" e "Convidar" em balão preso ao botão (folha no celular; pedido da autora, 2026-12-28):
// onde abre, o que cabe na tela, rascunho (tocar fora guarda, Cancelar limpa), confirmação por cima, lista redesenhada e atalho do Banco.
// Rodar: node tests/painel-alunos/test_ficha_em_balao.js   (MOTOR=webkit usa o motor do Safari; SHOT_DIR=/pasta salva capturas)
const path = require('path');
const { abrir } = require('./harness.js'), { MONTAR } = require('./fichas_em_memoria.js');
const OUT = process.env.SHOT_DIR || null, MOTOR = process.env.MOTOR || 'chromium';
let ok = 0, ruim = 0;
const check = (n, c, x) => { if (c) ok++; else { ruim++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x).slice(0, 400) : ''); } };
const BAL = '[data-roster-balao]', FORM = '#dlg-ficha-aluno', CONV = '#dlg-convite-ficha';

async function rodar(lang, scheme, width, height){
  const R = `${MOTOR}/${lang}/${scheme}/${width}`, L = (n, c, x) => check(`[${R}] ${n}`, c, x), folha = width <= 600;
  const h = await abrir({ lang, scheme, width, height, motor: MOTOR }), p = h.page, ev = (f, a) => p.evaluate(f, a);
  await p.waitForSelector('[data-tsu="geral"]', { timeout: 20000 });
  await ev(MONTAR, { fr: 'frances', zh: 'mandarim' }[lang]);
  await p.click('[data-atualizar-alunos]'); await p.waitForSelector('[data-alunos-aba="semconta"]');
  const parado = async () => { await p.waitForTimeout(120); await p.waitForFunction(() => !document.getAnimations().some(a => a.effect.target && a.effect.target.closest && a.effect.target.closest('.p-balao-form, .p-veu'))); await p.waitForTimeout(80); };
  const abre = async (sel, caixa = FORM) => { await p.click(sel); await p.waitForSelector(caixa); await parado(); };
  const some = async () => { await p.waitForFunction(() => !document.querySelector('[data-roster-balao]')); };
  const fora = async () => { if (folha) await p.mouse.click(width / 2, 12); else await p.mouse.click(4, 4); await some(); };
  const nome = () => p.inputValue(`${FORM} [data-rf=name]`);
  const foto = async n => { if (OUT) await p.screenshot({ path: path.join(OUT, `balao-${n}-${MOTOR}-${lang}-${scheme}-${width}.png`) }); };
  // Dentro da tela, preso ao botão, e todos os botões do rodapé visíveis (nada por cima, nada cortado pela tabela)
  const geo = (sel) => ev(([sel, folha]) => {
    const el = document.querySelector('[data-roster-balao]'), bt = document.querySelector(sel); if (!el) return { ok: false, semBalao: true };
    const r = el.getBoundingClientRect(), b = bt.getBoundingClientRect(), tela = document.documentElement.clientWidth;
    const livres = [...el.querySelectorAll('footer button, h3')].every(x => { const q = x.getBoundingClientRect(), t = document.elementFromPoint(q.x + Math.min(q.width / 2, 40), q.y + q.height / 2); return t && el.contains(t); });
    const perto = folha ? Math.abs(r.bottom - innerHeight) < 1.5 && Math.abs(r.left) < 1 && Math.abs(tela - r.right) < 1 : Math.min(Math.abs(r.top - b.bottom - 12), Math.abs(b.top - r.bottom - 12)) < 2 && r.left >= 15 && tela - r.right >= 15;
    const largo = el.scrollWidth <= el.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1;
    return { ok: livres && perto && largo && bt.getAttribute('aria-expanded') === 'true', livres, perto, largo, r: [r.left, r.top, r.right, r.bottom], b: [b.left, b.top, b.bottom] };
  }, [sel, folha]);

  // ---- + Novo aluno
  const NOVO = '[data-novo-aluno]'; await abre(NOVO); let g = await geo(NOVO); L('Novo aluno: preso ao botão (ou folha), inteiro na tela', g.ok, g); await foto('novo');
  const mais = () => ev(() => document.querySelector('.p-balao-corpo').hasAttribute('data-mais')); L('miolo com mais campos abaixo: o fim esmaece', await mais());
  await ev(() => { document.querySelector('.p-balao-corpo').scrollTop = 9999; }); await p.waitForFunction(() => !document.querySelector('.p-balao-corpo').hasAttribute('data-mais'), null, { timeout: 5000 }).catch(() => {}); L('no fim do miolo não esmaece mais', !(await mais()));
  L('Novo aluno: foco no nome, sem janela', await ev(() => document.activeElement.dataset.rf === 'name' && !document.querySelector('dialog#dlg-ficha-aluno')));
  await p.click(`${FORM} [type=submit]`); L('sem nome: explica', (await p.textContent('[data-roster-erro]')).length > 0);
  await p.fill(`${FORM} [data-rf=name]`, 'Aluna Nova'); L('escrever o nome apaga o aviso', (await p.textContent('[data-roster-erro]')) === '');
  await p.fill('[data-roster-novo-nome]', 'Nova A.'); await p.press('[data-roster-novo-nome]', 'Enter');
  await p.fill('[data-roster-novo-nome]', 'Nova B.'); await p.press('[data-roster-novo-nome]', 'Enter');
  await p.click('[data-roster-tirar-nome="1"]'); L('× de um nome não fecha o balão', await p.locator(BAL).isVisible() && await p.locator('.roster-caixa .roster-chip').count() === 1);
  await p.fill('[data-roster-novo-nome]', 'Nova C.'); await p.press('[data-roster-novo-nome]', 'Enter');
  await p.focus('[data-roster-tirar-nome="1"]'); await p.keyboard.press('Enter'); await p.waitForTimeout(60);
  L('× pelo teclado não fecha e o foco vai para o campo', await p.locator('.roster-caixa .roster-chip').count() === 1 && await ev(() => document.activeElement.hasAttribute('data-roster-novo-nome')));
  await p.click('.roster-mais > summary'); await parado(); g = await geo(NOVO); L('Mais opções aberto: rodapé continua à vista', g.ok, g);
  const sw = await p.locator(`${FORM} [role=switch]`).boundingBox(); L('interruptor com a forma certa', sw.width > sw.height * 1.4 && sw.height < 32, sw);
  await foto('novo-mais');
  L('a marca @prof.brune do canto não passa por cima do balão', await ev(() => getComputedStyle(document.querySelector('footer.app-footer')).visibility === 'hidden'));
  await fora(); L('fechado, a marca do canto volta', await ev(() => getComputedStyle(document.querySelector('footer.app-footer')).visibility === 'visible')); await abre(NOVO); L('tocar fora guarda o que foi escrito', await nome() === 'Aluna Nova' && await p.locator('.roster-caixa .roster-chip').count() === 1);
  await p.keyboard.press('Escape'); await some(); L('Esc fecha e devolve o foco ao botão', await ev(() => document.activeElement.hasAttribute('data-novo-aluno') && document.activeElement.getAttribute('aria-expanded') === 'false'));
  await p.click('[data-alunos-aba="semconta"]'); await abre('[data-roster-editar="f-teo"]'); L('o rascunho de uma ficha não aparece em outra', await nome() === 'Teodoro');
  g = await geo('[data-roster-editar="f-teo"]'); L('Editar: preso ao botão da linha, sem a tabela cortar', g.ok, g); await foto('editar');
  await p.fill(`${FORM} [data-rf=name]`, 'Teodoro L.'); await p.click(`${FORM} [data-roster-cancelar]`); await some();
  await abre('[data-roster-editar="f-teo"]'); L('Editar: Cancelar limpa', await nome() === 'Teodoro');
  await p.fill(`${FORM} [data-rf=name]`, 'Teodoro X'); await fora();
  await ev(() => { window.__fichas.find(f => f.id === 'f-teo').reference_language = 'fr'; }); await ev(() => rosterLoad().then(rosterRerender));
  await abre('[data-roster-editar="f-teo"]'); L('rascunho guarda só o que mudou: o resto vem da ficha de agora', await nome() === 'Teodoro X' && await p.inputValue(`${FORM} [data-rf=reference_language]`) === 'fr');
  // Lista redesenhada com o balão aberto
  await ev(() => rosterRerender()); await p.waitForTimeout(80); g = await geo('[data-roster-editar="f-teo"]'); L('lista redesenhada: o balão segue o botão novo', g.ok, g);
  // Confirmação por cima: Esc e botões dela não fecham o balão
  await p.click('.roster-mais > summary'); await p.fill(`${FORM} [data-rf=notebook]`, 'https://docs.google.com/document/d/' + 'x'.repeat(30)); await p.click(`${FORM} [type=submit]`);
  await p.waitForSelector('dialog.p-dialogo--alerta[open]'); await p.keyboard.press('Escape'); await p.waitForFunction(() => !document.querySelector('dialog.p-dialogo--alerta')); await p.waitForTimeout(100);
  L('Esc na confirmação fecha só ela', await p.locator(FORM).isVisible() && await nome() === 'Teodoro X');
  await p.click(`${FORM} [type=submit]`); await p.locator('dialog.p-dialogo--alerta[open] footer button').first().click(); await p.waitForTimeout(150); L('Cancelar da confirmação não fecha o balão', await p.locator(FORM).isVisible());
  // Erro ao salvar mantém tudo
  await ev(() => { window.__from = supabaseClient.from; supabaseClient.from = () => { const q = { update: () => q, eq: () => q, select: () => q, maybeSingle: async () => ({ data: null, error: { message: 'x' } }) }; return q; }; });
  await p.click(`${FORM} [type=submit]`); await p.locator('dialog.p-dialogo--alerta[open] footer button').last().click(); await p.waitForFunction(() => document.querySelector('[data-roster-erro]').textContent);
  L('erro ao salvar: balão aberto, texto guardado, botões de volta', await nome() === 'Teodoro X' && await p.locator(`${FORM} [type=submit]`).isEnabled());
  await ev(() => { supabaseClient.from = window.__from; });
  await p.click(`${FORM} [type=submit]`); await p.locator('dialog.p-dialogo--alerta[open] footer button').last().click(); await some();
  L('Salvar grava, fecha e o foco volta para o botão da linha', await ev(() => window.__fichas.find(f => f.id === 'f-teo').name === 'Teodoro X' && document.querySelector('[data-roster-linha="f-teo"]').textContent.includes('Teodoro X') && document.activeElement.dataset.rosterEditar === 'f-teo'), await ev(() => document.activeElement.outerHTML.slice(0, 80)));

  // ---- Convidar da linha
  const CV = '[data-roster-convidar="f-teo"]'; await abre(CV, CONV); g = await geo(CV); L('Convidar: preso ao botão da linha', g.ok, g); await foto('convidar');
  await p.click('[data-roster-novo-link]'); await p.locator('dialog.p-dialogo--alerta[open] footer button').last().click(); await p.waitForFunction(() => /novo222222/.test(document.querySelector('[data-roster-link]')?.value || '')); await parado();
  g = await geo(CV); L('Gerar outro link: troca ali mesmo, um balão só', g.ok && await p.locator(BAL).count() === 1, g);
  await p.click('[data-roster-compartilhar]'); await p.waitForSelector('dialog[open]'); await p.waitForTimeout(250); await p.keyboard.press('Escape'); await p.waitForFunction(() => !document.querySelector('dialog[open]')); await p.waitForTimeout(80);
  L('gaveta de compartilhar abre por cima e o balão continua', await p.locator(CONV).isVisible());
  if (!folha){ await p.click(CV); await some(); L('o mesmo botão fecha', true); } else await fora();
  await ev(() => { const b = document.querySelector('[data-roster-convidar="f-teo"]'); b.click(); b.click(); }); await p.waitForSelector(CONV); await parado(); L('dois cliques seguidos: um balão só', await p.locator(BAL).count() === 1);
  await p.click('[data-roster-fechar]'); await some();

  // ---- Salvar e convidar (o rascunho do começo ainda está lá)
  await ev(() => scrollTo(0, 0)); await abre(NOVO); L('rascunho do Novo aluno continua depois das outras fichas', await nome() === 'Aluna Nova');
  await p.click(`${FORM} [type=submit]`); await p.waitForSelector(CONV); await parado(); g = await geo(NOVO);
  L('Salvar e convidar: o convite entra no mesmo balão', g.ok && await p.locator(BAL).count() === 1 && /Aluna Nova/.test(await p.textContent(CONV + ' h3')) && await ev(() => document.activeElement.id === 'dlg-convite-ficha-t'), g); await foto('convite');
  await p.click('[data-roster-fechar]'); await some(); await abre(NOVO); L('depois de salvar, ficha em branco', await nome() === '' && await p.locator('.roster-caixa .roster-chip').count() === 0);
  await p.fill(`${FORM} [data-rf=name]`, 'Aluno Extra'); await p.click('[data-roster-salvar="so"]'); await some(); L('Só salvar grava e fecha', await ev(() => window.__fichas.some(f => f.name === 'Aluno Extra')));
  await abre(NOVO); await p.fill(`${FORM} [data-rf=name]`, 'Outra'); await p.click('[data-roster-cancelar]'); await some(); await abre(NOVO); L('Novo aluno: Cancelar limpa', await nome() === ''); await p.keyboard.press('Escape'); await some();

  // ---- Vincular aluno: Cancelar limpa
  const V = '#balao-vincular-aluno'; await p.click(`[data-abrir-balao="${V.slice(1)}"]`); await parado();
  const ini = await p.inputValue('#admin-student-language'), outra = await ev(() => [...document.querySelectorAll('#admin-student-language option')].pop().value);
  await p.selectOption('#admin-student-language', outra); await p.click(`${V} [data-fechar-balao]`); await p.waitForFunction(() => document.getElementById('balao-vincular-aluno').hidden); await p.waitForTimeout(60);
  L('Vincular aluno: Cancelar limpa', await p.inputValue('#admin-student-language') === ini && await p.inputValue('#admin-student-username') === '' && await ev(() => document.getElementById('admin-assign-student-error').textContent === ''));

  // ---- Editar ficha (aluno com conta)
  await p.click('[data-alunos-aba="conta"]'); await p.click('[data-abrir-aluno="1"]'); const EF = '[data-editar-ficha-link="1"]'; await p.waitForSelector(EF);
  const n0 = await ev(() => window.__fichas.length); await ev(s => { const b = document.querySelector(s); b.click(); b.click(); }, EF); await p.waitForSelector(FORM); await parado(); g = await geo(EF);
  L('Editar ficha: preso ao botão; dois cliques criam uma ficha só', g.ok && await ev(() => window.__fichas.length) === n0 + 1, g); await foto('editar-ficha');
  await p.click('[data-roster-apagar]'); await p.waitForTimeout(200); L('Apagar ficha: a pergunta não fecha o balão', await p.locator(FORM).isVisible());
  await ev(() => document.querySelectorAll('dialog[open]').forEach(d => d.close())); await p.waitForTimeout(100); await p.click('[data-roster-cancelar]'); await some();

  // ---- Atalho do Banco de Revisão
  await ev(() => { rosterOpenFromElsewhere('f-jakob'); }); await p.waitForSelector(FORM, { timeout: 15000 }); await parado(); g = await geo('[data-roster-editar="f-jakob"]');
  L('atalho do Banco, ex-aluno: abre a aba certa e o balão na linha', g.ok && await nome() === 'Jakob', g); await p.click('[data-roster-cancelar]'); await some();
  await ev(() => { rosterOpenFromElsewhere('f-helena'); }); await p.waitForSelector(FORM, { timeout: 15000 }); await parado();
  L('atalho do Banco, aluna com conta: balão no "Editar ficha" dela', await nome() === 'Helena Duarte' && await p.locator(BAL + ' ' + FORM).count() === 1 && await p.locator('[data-tsu="ficha"]').count() === 1); await p.click('[data-roster-cancelar]'); await some();
  await ev(() => { window.__fichas.push({ id: 'f-turma', name: 'Turma de teste', language_app_key: 'frances', reference_language: 'pt', status: 'ativo', agenda_names: [], classroom_id: 7 }); rosterOpenFromElsewhere('f-turma'); });
  await p.waitForSelector('dialog' + FORM + '[open]', { timeout: 15000 }); await p.waitForTimeout(400); await foto('janela'); L('ficha de turma (sem botão na tela): continua janela', await nome() === 'Turma de teste');
  await p.click('[data-roster-cancelar]'); await p.waitForFunction(() => !document.getElementById('dlg-ficha-aluno')); L('janela: Cancelar fecha', true);
  L('sem erro de JavaScript', h.errors.length === 0, h.errors); await h.close();
}

(async () => {
  const casos = [['fr', 'light', 1280, 900], ['zh', 'dark', 1280, 700], ['fr', 'dark', 390, 844], ['zh', 'light', 375, 667]];
  await Promise.all(casos.map(c => rodar(...c).catch(e => check(`[${MOTOR}/${c.join('/')}] parou: ${String(e.message).slice(0, 300)}`, false))));
  console.log(`\npainel-alunos (ficha e convite em balão, ${MOTOR}): ${ok}/${ok + ruim} verificações${ruim ? ' — ' + ruim + ' FALHAS' : ' — OK'}`);
  process.exit(ruim ? 1 : 0);
})();
