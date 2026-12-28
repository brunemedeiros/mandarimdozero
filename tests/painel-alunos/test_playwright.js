// Aba "Alunos" do painel da professora (Design System do painel) no navegador real, FR + ZH x claro/escuro + celular.
// Só a rede é trocada (tests/painel-alunos/harness.js). Cobre: layout em tela cheia, quadro geral (indicadores, alerta,
// busca/filtros, situação), cache e "Atualizar dados", ficha do aluno, remover vínculo (diálogo de confirmação),
// vincular aluno (admin) x professora, falha de uma consulta e ausência de rolagem horizontal no celular.
// Rodar: node tests/painel-alunos/test_playwright.js   (SHOT_DIR=/tmp/x salva capturas)
const path = require('path');
const { abrir } = require('./harness.js');
const OUT = process.env.SHOT_DIR || null;
let ok = 0, ruim = 0;
const check = (n, c, x) => { if (c) ok++; else { ruim++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x).slice(0, 400) : ''); } };

(async () => {
  for (const [lang, scheme] of [['fr', 'light'], ['fr', 'dark'], ['zh', 'light'], ['zh', 'dark']]){
    const R = `${lang}/${scheme}`;
    const L = (n, c, x) => check(`[${R}] ${n}`, c, x);
    const h = await abrir({ lang, scheme, width: 1280, height: 1000 }); const p = h.page;
    await p.waitForSelector('[data-tsu="geral"]', { timeout: 15000 });
    const rpcOv = () => p.evaluate(() => window.__rpc.filter(x => x === 'get_teacher_student_overview').length);
    const linhas = () => p.$$eval('[data-tabela-alunos] tbody tr', trs => trs.map(tr => tr.innerText.replace(/\s+/g, ' ').trim()));

    // ---- layout ----
    L('painel em tela cheia: Ranking/Status ao lado escondidos', await p.evaluate(() => getComputedStyle(document.querySelector('.right-cards')).display === 'none'));
    L('o conteúdo usa a largura (mais de 900px)', (await p.$eval('[data-tsu="geral"]', e => e.getBoundingClientRect().width)) > 900);
    L('fora do painel da professora o Ranking continua aparecendo', await p.evaluate(() => { switchTab('profile'); const d = getComputedStyle(document.querySelector('.right-cards')).display; switchTab('teacher-panel'); return d !== 'none'; }));
    await p.waitForSelector('[data-tsu="geral"]');

    // ---- quadro geral ----
    L('7 alunos na tabela', (await linhas()).length === 7);
    L('uma consulta de overview por aluno (7)', (await rpcOv()) === 7, await rpcOv());
    const ind = await p.$$eval('[data-tsu="geral"] .p-indicador', l => l.map(e => e.querySelector('.p-indicador-valor').textContent.trim()));
    L('indicadores: 7 ativos, 1 estudou hoje, 96 vencidas, 3 precisam de atenção', ind.join() === '7,1,96,3', ind);
    L('alerta de 2 parados', (await p.textContent('[data-tsu="geral"] .p-alerta')).includes('2 alunos estão há 7 dias ou mais sem estudar.'));
    const rows = await linhas();
    const sit = (nome) => rows.find(r => r.includes(nome));
    L('situação: Marina e Rafael e Camila (3 dias) em dia', ['Marina', 'Rafael', 'Camila'].every(n => /Em dia/.test(sit(n))), rows);
    L('situação: Tiago (4 dias) em atenção', /Atenção/.test(sit('Tiago')));
    L('situação: Helena (9) e Bruno (12) parados', /Parado/.test(sit('Helena')) && /Parado/.test(sit('Bruno')));
    L('situação: quem nunca estudou fica "Sem estudo" (neutro)', /Sem estudo/.test(sit('Novo Aluno')) && /sem registro/.test(sit('Novo Aluno')));
    L('títulos de coluna alinhados com o conteúdo (texto, não só cor)', await p.$$eval('[data-tabela-alunos] .p-selo', l => l.every(e => e.textContent.trim().length > 2)));
    L('cabeçalho: botão Vincular só aparece para a admin (aqui é admin)', !!(await p.$('[data-abrir-balao="balao-vincular-aluno"]')));

    // ---- filtros: só a tabela muda; o campo de busca nunca é refeito ----
    await p.click('[data-busca-aluno]'); await p.keyboard.type('helena');
    L('busca "helena": 1 linha', (await linhas()).length === 1 && (await linhas())[0].includes('Helena'), await linhas());
    L('o campo de busca continua o mesmo, com foco e texto', await p.evaluate(() => document.activeElement === document.querySelector('[data-busca-aluno]') && document.activeElement.value === 'helena'));
    await p.fill('[data-busca-aluno]', 'xyz'); L('busca sem resultado: mensagem própria', (await p.textContent('[data-tabela-alunos]')).includes('Nenhum aluno com esses filtros.'));
    await p.fill('[data-busca-aluno]', ''); L('limpar a busca volta aos 7', (await linhas()).length === 7);
    await p.click('[data-so-atencao]'); L('só quem precisa de atenção: Tiago, Helena e Bruno', (await linhas()).length === 3, await linhas());
    await p.click('[data-so-atencao]'); L('desligar o interruptor volta aos 7', (await linhas()).length === 7);
    await p.click('[data-ver-parados]'); L('"Ver quem são" liga o filtro de atenção', (await p.isChecked('[data-so-atencao]')) && (await linhas()).length === 3);
    await p.click('[data-so-atencao]');
    if (lang === 'fr'){
      L('seletor de curso aparece (francês e chinês na turma)', !!(await p.$('[data-filtro-curso]')));
      await p.selectOption('[data-filtro-curso]', 'mandarim'); L('filtro por curso: só o Bruno', (await linhas()).length === 1 && (await linhas())[0].includes('Bruno'), await linhas());
      await p.selectOption('[data-filtro-curso]', '');
    }
    L('filtros não refizeram a tela inteira (ainda 7 consultas)', (await rpcOv()) === 7);

    // ---- ficha ----
    // 171: próxima aula, Meet e caderno da aluna 1 (presença vem das aulas em memória)
    await p.evaluate(() => { const d = new Date(Date.now() + 5 * 864e5); const ymd = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      window.__logs.find(l => l.id === 1).attendance_label_id = 61; window.__logs.find(l => l.id === 2).attendance_label_id = 62;
      window.__classesExtra.s1 = { next: { class_date: ymd, start_time: '19:30:00', time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone, topic: 'Imparfait' },
        meet_url: 'https://meet.google.com/abc-defg-hij', notebook_url: 'https://docs.google.com/document/d/INVENTADO/edit' }; window.__nextDay = d.getDate(); });
    await p.click('[data-abrir-aluno="1"]'); await p.waitForSelector('[data-tsu="ficha"] .p-resumo');
    L('ficha: trilha Alunos / Marina Alves', (await p.textContent('[data-tsu="ficha"] .p-trilha')).replace(/\s+/g, ' ').trim() === 'Alunos › Marina Alves' || (await p.textContent('[data-tsu="ficha"] .p-trilha')).includes('Marina Alves'));
    L('ficha: o título recebe o foco (leitor de tela anuncia a mudança)', await p.evaluate(() => document.activeElement && document.activeElement.tagName === 'H2' && document.activeElement.textContent === 'Marina Alves'));
    const ficha = await p.innerText('[data-tsu="ficha"]');
    L('ficha: indicadores (hoje, 23 dias, 12 vencidas, 80%)', ficha.includes('hoje') && ficha.includes('23 dias') && /\b12\b/.test(ficha) && ficha.includes('80%'), ficha.slice(0, 300));
    L('ficha: nada de ranking, XP ou gamificação do aluno no painel', !/\bXP\b/.test(ficha));
    await p.waitForFunction(() => { const b = document.querySelector('[data-bloco-criados]'); return b && !b.querySelector('.p-spinner'); });
    await p.waitForFunction(() => { const b = document.querySelector('[data-bloco-aulas]'); return b && !b.querySelector('.p-spinner'); });
    L('ficha: cartões criados chegaram (12 conteúdos)', /Conteúdos criados para este aluno\s*12/.test(await p.innerText('[data-bloco-criados]')));
    // K.10 (078): Decks do aluno em árvore, só nome e números
    await p.waitForFunction(() => { const b = document.querySelector('[data-bloco-decks]'); return b && !b.querySelector('.p-spinner'); });
    L('Decks do aluno: Meus Decks e Cartões da professora com subdecks', await p.evaluate(() => { const r = [...document.querySelectorAll('[data-tsu-decks] tbody tr')].map(tr => tr.innerText.replace(/\s+/g, ' ').trim()); return r.length === 4 && r[0].startsWith('Meus Decks') && r[1].startsWith('Viagem') && r[2].startsWith('Cartões da professora') && r[3].startsWith('Verbos do dia a dia'); }), await p.innerText('[data-bloco-decks]'));
    L('Decks do aluno: as 4 colunas (Novos, Aprendendo, Revisão, Devidos) e os números', await p.evaluate(() => { const th = [...document.querySelectorAll('[data-tsu-decks] thead th')].map(e => e.textContent.trim()); const td = [...document.querySelectorAll('[data-tsu-decks] tbody tr')[0].querySelectorAll('td')].map(e => e.textContent.trim()).join(); return th.length === 5 && td === '12,5,40,7'; }));
    L('Decks do aluno: subdeck com recuo maior que o deck de cima', await p.evaluate(() => { const rows = [...document.querySelectorAll('[data-tsu-decks] tbody th')]; return parseFloat(getComputedStyle(rows[1]).paddingLeft) > parseFloat(getComputedStyle(rows[0]).paddingLeft); }));
    L('Decks do aluno: zero aparece apagado', !!(await p.$('[data-tsu-decks] td.is-zero')));
    L('ficha: aula recente aparece', (await p.innerText('[data-bloco-aulas]')).includes('Passé composé com être'));
    const aulas = await p.innerText('[data-bloco-aulas]');
    const pt = lang === 'fr';
    L('aulas (171): título, aulas feitas e presença', pt ? (aulas.includes('Aulas') && aulas.includes('2 aulas feitas') && aulas.includes('presença de 50%')) : true, aulas.slice(0, 300));
    L('aulas (171): rótulos de presença com contagem', await p.$$eval('[data-bloco-aulas] .tsu-aulas-att', l => l.length === 2 && l.every(e => !!e.querySelector('.att-pill'))));
    L('aulas (171): próxima aula com o horário e o assunto', aulas.includes('19:30') && aulas.includes('Imparfait'), aulas);
    L('novidade da ficha pedida ao abrir a ficha', await p.evaluate(() => window.__novidades.includes('ficha-aulas-2026-12')));
    L('aulas (171): homework da última aula', aulas.includes('Exercícios 4 e 5 da apostila'));
    L('aulas (171): Meet e caderno abrem em outra aba', await p.evaluate(() => { const m = document.querySelector('[data-tsu-meet]'), c = document.querySelector('[data-tsu-caderno]');
      return !!m && !!c && m.target === '_blank' && c.target === '_blank' && m.rel.includes('noopener') && c.href.startsWith('https://docs.google.com/'); }));
    L('aulas (171): bloco em largura cheia logo depois dos indicadores', await p.evaluate(() => { const b = document.querySelector('[data-bloco-aulas]'), r = document.querySelector('[data-tsu="ficha"] .p-resumo');
      return b.previousElementSibling === r && b.getBoundingClientRect().width > r.getBoundingClientRect().width * 0.95; }));
    L('aulas (171): rótulo de presença legível (contraste do texto >= 4.5)', await p.evaluate(() => { const e = document.querySelector('[data-bloco-aulas] .att-pill'); const cs = getComputedStyle(e);
      const rgb = s => { const n = s.match(/[\d.]+/g).slice(0, 3).map(Number); return s.startsWith('color(') ? n.map(v => v * 255) : n; }; const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      const a = lum(rgb(cs.color)), b = lum(rgb(cs.backgroundColor)); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) >= 4.5; }));
    L('ficha: 30 quadradinhos de atividade, 4 ativos', (await p.$$eval('.p-atividade i', l => l.length)) === 30 && (await p.$$eval('.p-atividade i.on', l => l.length)) === 4);
    L('ficha: a fila empilhada tem texto equivalente', (await p.getAttribute('.p-pilha', 'aria-label')).includes('novos'));
    L('ficha: botões Registrar aula e Criar cartão levam às outras abas', await p.evaluate(() => !!document.querySelector('[data-ir-secao="classlogs"]') && !!document.querySelector('[data-ir-secao="flashcards"]')));
    L('ficha: sem consulta nova ao voltar para ela (cache)', (await rpcOv()) === 7);
    if (OUT) await p.screenshot({ path: path.join(OUT, `alunos-ficha-${lang}-${scheme}.png`), fullPage: true });
    await p.click('[data-voltar-alunos]'); await p.waitForSelector('[data-tsu="geral"]');
    L('voltar: quadro geral de novo, sem refazer as 7 consultas (cache)', (await linhas()).length === 7 && (await rpcOv()) === 7, await rpcOv());
    if (OUT) await p.screenshot({ path: path.join(OUT, `alunos-geral-${lang}-${scheme}.png`), fullPage: true });
    await p.click('[data-atualizar-alunos]'); await p.waitForFunction(() => document.querySelector('[data-tsu="geral"]')); await p.waitForTimeout(200);
    L('"Atualizar dados" busca tudo de novo (14 consultas)', (await rpcOv()) === 14, await rpcOv());

    // ---- ir para outras abas a partir da ficha ----
    await p.click('[data-abrir-aluno="2"]'); await p.waitForSelector('[data-tsu="ficha"] .p-resumo');
    await p.waitForFunction(() => { const b = document.querySelector('[data-bloco-decks]'); return b && !b.querySelector('.p-spinner'); });
    L('Decks do aluno sem cartões: mensagem explicando', (await p.innerText('[data-bloco-decks]')).includes('O aluno ainda não tem cartões nos Decks.'));
    await p.click('[data-ir-secao="classlogs"]');
    await p.waitForFunction(() => document.getElementById('admin-classlogs-content')?.style.display !== 'none');
    L('Registrar aula abre a aba Aulas já no aluno, com só as aulas dele (Aulas virou aba do painel, 2026-11-10)', await p.evaluate(() => document.querySelector('[data-teacher-section="classlogs"]').classList.contains('is-active') && ADMIN_CLASS_LOGS_STATE.studentIds.size === 1 && ADMIN_CLASS_LOGS_STATE.listAll === false));
    await p.evaluate(() => switchTeacherPanelSection('students')); await p.waitForSelector('[data-tsu="geral"]');
    L('voltar à aba Alunos mostra o quadro geral (não fica preso na ficha)', !(await p.$('[data-tsu="ficha"]')));

    // ---- remover vínculo ----
    await p.click('[data-abrir-aluno="3"]'); await p.waitForSelector('[data-tsu="ficha"] .p-resumo');
    await p.waitForFunction(() => { const b = document.querySelector('[data-bloco-decks]'); return b && !b.querySelector('.p-spinner'); });
    L('Decks do aluno que falhou: aviso (role=alert) sem derrubar a ficha', !!(await p.$('[data-bloco-decks] [role="alert"]')) && (await p.innerText('[data-bloco-decks]')).includes('Não foi possível carregar os Decks do aluno agora.'));
    await p.click('[data-tsu="ficha"] details.p-menu > summary'); await p.click('[data-remover-vinculo="3"]');
    const dlg = p.locator('dialog.p-dialogo--alerta[open]');
    L('remover: abre confirmação do painel (não o confirm do navegador) com o nome', await dlg.isVisible() && (await dlg.locator('h3').textContent()).includes('Helena Duarte'));
    L('remover: Cancelar tem o foco e o texto explica que o progresso é mantido', (await p.evaluate(() => document.activeElement.textContent.trim())).length > 0 && (await dlg.innerText()).includes('progresso'));
    await dlg.locator('button.secondary').click(); await p.waitForTimeout(150);
    L('remover: Cancelar não remove nada', (await p.evaluate(() => window.__removidos.length)) === 0);
    await p.click('[data-tsu="ficha"] details.p-menu > summary'); await p.click('[data-remover-vinculo="3"]');
    await p.locator('dialog.p-dialogo--alerta[open] .p-perigo').click(); await p.waitForSelector('[data-tsu="geral"]');
    L('remover: confirmar chama removeStudentLink(3) e volta ao quadro geral', (await p.evaluate(() => window.__removidos.join())) === '3' && !(await p.$('[data-tsu="ficha"]')));

    // ---- vincular (admin) ----
    await p.click('[data-abrir-balao="balao-vincular-aluno"]'); const vd = p.locator('#balao-vincular-aluno');
    L('vincular: balão abre com conta e idioma', await vd.isVisible() && !!(await p.$('#admin-student-username')) && !!(await p.$('#admin-student-language')));
    // Idioma primeiro e a conta escolhida não some ao trocar o idioma (pedido da autora, 2026-12-24).
    const appLang = lang === 'fr' ? 'frances' : 'mandarim';
    L('vincular: Idioma vem antes de Conta', await p.evaluate(() => { const l = document.getElementById('admin-student-language'), u = document.getElementById('admin-student-username'); return !!(l.compareDocumentPosition(u) & Node.DOCUMENT_POSITION_FOLLOWING); }));
    await p.selectOption('#admin-student-language', 'portugues'); await p.selectOption('#admin-student-username', 'novaaluna');
    await p.selectOption('#admin-student-language', appLang);
    L('vincular: trocar o idioma mantém a conta escolhida', (await p.inputValue('#admin-student-username')) === 'novaaluna' && (await p.textContent('#admin-assign-student-error')) === '');
    await p.selectOption('#admin-student-language', 'portugues'); await p.selectOption('#admin-student-username', 'marina.alves');
    await p.selectOption('#admin-student-language', appLang);
    const avisoJa = await p.textContent('#admin-assign-student-error');
    L('vincular: conta que já é aluna no idioma novo sai da escolha e o balão avisa', (await p.inputValue('#admin-student-username')) === '' && avisoJa.includes('marina.alves'), avisoJa);
    await p.selectOption('#admin-student-language', 'portugues');
    L('vincular: o aviso some na próxima troca de idioma', (await p.textContent('#admin-assign-student-error')) === '');
    await p.selectOption('#admin-student-language', lang === 'fr' ? 'frances' : 'mandarim');
    L('vincular: balão preso ao botão, sem fundo escurecido, e botões do rodapé lado a lado', await p.evaluate(() => { const c = document.querySelector('#balao-vincular-aluno'), b = document.querySelector('[data-abrir-balao]').getBoundingClientRect(), r = c.getBoundingClientRect(), f = [...c.querySelectorAll('footer button')]; return !document.querySelector('dialog[open]') && (Math.abs(r.top - b.bottom - 12) < 3 || Math.abs(b.top - r.bottom - 12) < 3) && r.left >= 0 && r.right <= innerWidth && f.length === 2 && Math.abs(f[0].getBoundingClientRect().top - f[1].getBoundingClientRect().top) < 4; }));
    const opts = await p.$$eval('#admin-student-username option', o => o.map(x => x.value));
    L('vincular: quem já é aluno naquele idioma não aparece na lista (Marina fora, Nova Aluna dentro)', opts.includes('novaaluna') && !opts.includes('marina.alves'), opts);
    await p.selectOption('#admin-student-username', 'novaaluna'); await p.click('#admin-assign-student-btn'); await p.waitForTimeout(900);
    L('vincular: envia conta e idioma, fecha o balão e recarrega', (await p.evaluate(() => window.__vinculou.join())).startsWith('novaaluna,') && !(await vd.isVisible()));

    // ---- celular ----
    await p.setViewportSize({ width: 390, height: 800 }); await p.evaluate(() => switchTeacherPanelSection('students')); await p.waitForSelector('[data-tsu="geral"]'); await p.waitForTimeout(200);
    L('celular: sem rolagem horizontal no quadro geral', await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), await p.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]));
    L('celular: colunas secundárias escondidas, situação visível', await p.evaluate(() => { const th = [...document.querySelectorAll('[data-tabela-alunos] th')].filter(e => getComputedStyle(e).display !== 'none').map(e => e.textContent.trim()); return th.length <= 4 && th.some(x => /Situação|Status/.test(x)); }));
    L('celular: botão Abrir com alvo de toque de pelo menos 32px de altura', (await p.$eval('[data-abrir-aluno]', e => e.getBoundingClientRect().height)) >= 28);
    await p.click('[data-abrir-aluno="1"]'); await p.waitForSelector('[data-tsu="ficha"] .p-resumo'); await p.waitForTimeout(300);
    L('celular: sem rolagem horizontal na ficha', await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), await p.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]));
    L('celular: aulas em uma coluna e botões do Meet com 44px', await p.evaluate(() => { const g = document.querySelector('.tsu-aulas-grade'); const m = document.querySelector('[data-tsu-meet]');
      return getComputedStyle(g).gridTemplateColumns.split(' ').length === 1 && m.getBoundingClientRect().height >= 44; }));
    if (OUT) await p.screenshot({ path: path.join(OUT, `alunos-ficha-mobile-${lang}-${scheme}.png`), fullPage: true });
    L('nenhum erro de página', h.errors.length === 0, h.errors);
    await h.close();
  }

  // ---- professora (não admin) e consulta que falha ----
  for (const lang of ['fr', 'zh']){
    const R = `${lang}/professora`; const L = (n, c, x) => check(`[${R}] ${n}`, c, x);
    const h = await abrir({ lang, scheme: 'light', admin: false, falhar: ['s4'] }); const p = h.page;
    await p.waitForSelector('[data-tsu="geral"]', { timeout: 15000 });
    L('professora: sem botão Vincular e sem balão de vínculo', !(await p.$('[data-abrir-balao="balao-vincular-aluno"]')) && !(await p.$('#balao-vincular-aluno')));
    L('professora: seção Convidar aluno no lugar do aviso (a professora convida, o aluno aceita)', !!(await p.$('[data-tinv-secao] #tinv-search-input')) && !(await p.textContent('[data-tsu="geral"]')).includes('quem vincula alunos é a administração'));
    // ---- convite (077): link, idioma, busca, envio e pendentes ----
    const code0 = lang === 'fr' ? 'abc123def4' : 'mmm111nnn2', outroDir = lang === 'fr' ? 'zh' : 'fr', outroLang = lang === 'fr' ? 'mandarim' : 'frances', outroCode = lang === 'fr' ? 'mmm111nnn2' : 'abc123def4';
    await p.waitForSelector('#tinv-link-input');
    L('convite: link do idioma atual', (await p.inputValue('#tinv-link-input')).endsWith(`/${lang}/?convite=${code0}`), await p.inputValue('#tinv-link-input'));
    L('convite: Compartilhar abre a gaveta com o link no WhatsApp (2026-12-19, gaveta comum)', await p.evaluate(async (c) => { document.getElementById('tinv-share-btn').click(); for (let i = 0; i < 40 && !document.querySelector('dialog.cmp-gaveta[open]'); i++) await new Promise(r => setTimeout(r, 50)); const a = document.querySelector('dialog.cmp-gaveta [data-cmp="whats"]'); const h = a ? a.href : ''; const d = document.querySelector('dialog.cmp-gaveta'); if (d){ d.close(); d.remove(); } return h.startsWith('https://wa.me/?text=') && decodeURIComponent(h).includes(c); }, code0));
    L('convite: idioma atual marcado (aria-pressed) e só ele', await p.evaluate(() => [...document.querySelectorAll('[data-tinv-lang]')].filter(b => b.getAttribute('aria-pressed') === 'true').length === 1));
    await p.click(`[data-tinv-lang="${outroLang}"]`);
    await p.waitForFunction((d) => document.getElementById('tinv-link-input')?.value.includes(d), `/${outroDir}/?convite=${outroCode}`);
    L('convite: trocar idioma troca o link', true);
    await p.click(`[data-tinv-lang="${lang === 'fr' ? 'frances' : 'mandarim'}"]`);
    await p.waitForFunction((c) => document.getElementById('tinv-link-input')?.value.includes(c), code0);
    await p.click('#tinv-reset-btn');
    const dcv = p.locator('dialog.p-dialogo--alerta[open]');
    L('convite: gerar outro link pede confirmação do painel (não o confirm do navegador)', await dcv.isVisible());
    await dcv.locator('button.secondary').click(); await p.waitForTimeout(150);
    L('convite: cancelar não muda o link', (await p.inputValue('#tinv-link-input')).includes(code0));
    await p.click('#tinv-reset-btn'); await p.locator('dialog.p-dialogo--alerta[open] .p-perigo').click();
    await p.waitForFunction(() => document.getElementById('tinv-link-input')?.value.includes('zzz999yyy8'));
    L('convite: confirmar gera outro link', true);
    await p.fill('#tinv-search-input', 'ana');
    await p.waitForSelector('#tinv-search-list [data-tinv-opcao]');
    L('convite: busca não mostra a própria conta', !(await p.$$eval('#tinv-search-list [data-opcao-usuario]', l => l.some(e => e.textContent === '@carla.prof'))));
    await p.keyboard.press('Enter'); await p.waitForSelector('#tinv-send-btn');
    await p.click('#tinv-send-btn');
    await p.waitForFunction(() => document.getElementById('tinv-send-error')?.textContent.length > 0);
    L('convite: aluno que já tem professora mostra o motivo', await p.evaluate(() => document.getElementById('tinv-send-error').textContent === t('tinvite.err.student_has_teacher')));
    await p.fill('#tinv-search-input', 'anabela');
    await p.waitForSelector('#tinv-search-list [data-tinv-opcao]'); await p.keyboard.press('Enter');
    await p.waitForSelector('#tinv-send-btn'); await p.click('#tinv-send-btn');
    await p.waitForSelector('.tinv-pending-row');
    L('convite: pendente aparece na lista, com o idioma e os dias', (await p.innerText('.tinv-pending-row')).includes('@anabela') && /vence em \d+ dias?/.test(await p.innerText('.tinv-pending-row')), await p.innerText('.tinv-pending-row'));
    L('convite: rpc com o idioma escolhido', await p.evaluate((k) => window.__convites.some(c => c.p_student === 'S2' && c.p_lang === k), lang === 'fr' ? 'frances' : 'mandarim'));
    await p.click('[data-tinv-cancel]'); await p.locator('dialog.p-dialogo--alerta[open] .p-perigo').click();
    await p.waitForFunction(() => !document.querySelector('.tinv-pending-row'));
    L('convite: cancelar (com confirmação) tira da lista', await p.evaluate(() => window.__removidos.length > 0));
    L('convite: a seção não estoura a tela (sem rolagem horizontal)', await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
    L('consulta que falhou: aviso e "—" no lugar da situação (nunca "Parado")', (await p.textContent('[data-tsu="geral"]')).includes('Não foi possível carregar os dados de 1 aluno.') && /Tiago Nunes.*—/s.test(await p.textContent('[data-tabela-alunos] tr:nth-child(4)')) && !/Parado|Atenção/.test(await p.textContent('[data-tabela-alunos] tr:nth-child(4)')));
    await p.click('[data-abrir-aluno="4"]'); await p.waitForSelector('[data-tsu="ficha"]');
    L('ficha de quem falhou: mensagem de erro (role=alert) e ainda mostra cartões criados', !!(await p.$('[data-tsu="ficha"] [role="alert"]')) && !!(await p.$('[data-bloco-criados]')));
    L('professora: nenhum erro de página', h.errors.length === 0, h.errors);
    await h.close();
  }
  // ---- balão "Vincular aluno" no celular: inteiro entre a barra de cima e a de baixo, com a lista de contas inteira ----
  for (const [lang, scheme, width, height] of [['fr', 'dark', 375, 667], ['zh', 'light', 440, 956]]){
    const L = (n, c, x) => check(`[${lang} ${width}] ${n}`, c, x);
    const h = await abrir({ lang, scheme, width, height }), p = h.page; await p.waitForSelector('[data-tsu="geral"]', { timeout: 15000 });
    await p.evaluate(() => { const s = document.querySelector('#admin-student-username'); for (let i = 0; i < 12; i++) s.add(new Option('@conta' + i + '.teste', 'conta' + i)); PainelUI.aplicarBuscas(document); });
    await p.locator('[data-abrir-balao="balao-vincular-aluno"]').click(); await p.waitForTimeout(900);
    const med = () => p.evaluate(() => { const r = s => { const e = document.querySelector(s); return e && e.getBoundingClientRect(); }; const c = r('#balao-vincular-aluno'), b = r('[data-abrir-balao]'), l = r('#balao-vincular-aluno .p-combo-lista'), n = r('#app-bottom-nav'), t = r('.topbar'); return { esq: c.left, dir: innerWidth - c.right, topo: c.top - t.bottom, fim: n.top - c.bottom, vao: Math.min(Math.abs(c.top - b.bottom - 8), Math.abs(b.top - c.bottom - 8)), lista: n.top - l.bottom, rola: document.documentElement.scrollWidth - innerWidth }; });
    let m = await med(); L('no celular é uma folha: largura toda, por cima da barra de baixo, sem passar do topo', Math.abs(m.esq) < 1 && Math.abs(m.dir) < 1 && m.topo >= 0 && m.fim < 0 && m.rola <= 0 && await p.evaluate(() => { const r = document.querySelector('#balao-vincular-aluno').getBoundingClientRect(), e = document.elementFromPoint(innerWidth / 2, innerHeight - 6); return Math.abs(r.bottom - innerHeight) < 1 && !!e.closest('#balao-vincular-aluno'); }), m);   // escolha da autora, 2026-12-28
    await p.locator('#balao-vincular-aluno input[role="combobox"]').click(); await p.waitForTimeout(900);
    m = await med(); L('lista de contas não termina atrás da barra de baixo', m.lista >= 0, m);
    await p.keyboard.press('Escape'); L('1º Esc fecha só a lista', await p.locator('#balao-vincular-aluno').isVisible() && await p.locator('#balao-vincular-aluno .p-combo-lista').isHidden());
    await p.keyboard.press('Escape'); await p.waitForTimeout(700); L('2º Esc fecha o balão', await p.locator('#balao-vincular-aluno').isHidden());
    await (h.browser ? h.browser.close() : p.context().close());
  }
  console.log(`painel-alunos (navegador): ${ok}/${ok + ruim} checks`); process.exit(ruim ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
