// Cadastro de alunos na aba Alunos (173, shared/teacher-roster.js; pedido da autora 2026-12-06, decisões A e A).
// Abas Com conta | Ainda sem conta | Ex-alunos, "+ Novo aluno", Editar, Convidar (link da ficha), "Editar ficha" de aluno com
// conta (ficha nasce na 1ª vez) e remover o vínculo arquiva a ficha. Só a rede é trocada (harness.js + fichas em memória).
// Rodar: node tests/painel-alunos/test_roster_playwright.js   (SHOT_DIR=/pasta salva capturas)
const path = require('path');
const { abrir } = require('./harness.js');
const OUT = process.env.SHOT_DIR || null;
let ok = 0, ruim = 0;
const check = (n, c, x) => { if (c) ok++; else { ruim++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x).slice(0, 400) : ''); } };

// Fichas em memória e as chamadas que a tela faz ao banco (insert/update de review_bank_students e as RPCs da 173).
const MONTAR = (appKey) => {
  window.__fichas = [
    { id: 'f-teo', name: 'Teodoro', language_app_key: 'portugues', reference_language: 'en', status: 'ativo', agent_managed: false, notebook_id: null,
      agenda_names: ['Teodoro', 'Teodoro Lima (Teo)'], linked_student_id: null, classroom_id: null, last_entry_read: null, waiting_google: 3, waiting_notion: 3 },
    { id: 'f-jakob', name: 'Jakob', language_app_key: 'portugues', reference_language: 'en', status: 'arquivado', agent_managed: false, notebook_id: null,
      agenda_names: ['Jakob'], linked_student_id: null, classroom_id: null, last_entry_read: null, lessons: 38 },
    { id: 'f-helena', name: 'Helena Duarte', language_app_key: appKey, reference_language: 'pt', status: 'ativo', agent_managed: true, notebook_id: null,
      agenda_names: [], linked_student_id: 's3', classroom_id: null, last_entry_read: null },
  ];
  window.__chamadas = [];
  rosterLoad = async () => { ROSTER.list = JSON.parse(JSON.stringify(window.__fichas)); ROSTER.loaded = true; };
  const rpc0 = supabaseClient.rpc.bind(supabaseClient);
  supabaseClient.rpc = async (n, a) => {
    if (n === 'link_review_bank_student'){ const f = window.__fichas.find(x => x.id === a.p_bank_student_id); if (f) f.linked_student_id = a.p_student_id; window.__chamadas.push('ligar:' + a.p_bank_student_id); return { data: { ok: true }, error: null }; }
    if (n === 'teacher_refresh_waiting'){ window.__chamadas.push('refresh'); return { data: window.__refreshFalha ? { error: 'reread_failed', parts: ['google'] } : { ok: true }, error: null }; }
    if (n === 'teacher_invite_conflict_dismiss'){ const f = window.__fichas.find(x => x.id === a.p_bank_student_id); if (f) delete f.invite_conflict; window.__chamadas.push('dispensar:' + a.p_bank_student_id); return { data: { ok: true, cleared: 1 }, error: null }; }
    if (n === 'merge_review_bank_students'){ window.__chamadas.push('juntar:' + a.p_from + '>' + a.p_into + (a.p_dry_run ? ':ensaio' : '')); if (!a.p_dry_run) window.__fichas = window.__fichas.filter(x => x.id !== a.p_from); return { data: { ok: true }, error: null }; }
    if (n === 'teacher_card_invite_link'){ window.__chamadas.push('link:' + a.p_bank + (a.p_reset ? ':novo' : '')); return { data: { ok: true, code: a.p_reset ? 'novo222222' : 'abcdefghij' }, error: null }; }
    return rpc0(n, a);
  };
  const from0 = supabaseClient.from.bind(supabaseClient);
  supabaseClient.from = (tb) => {
    if (tb !== 'review_bank_students') return from0(tb);
    const q = { op: null, vals: null, conds: [] };
    const run = () => {
      if (q.op === 'insert'){ const row = Object.assign({ id: 'f-' + (window.__fichas.length + 1), status: 'ativo', agenda_names: [], agent_managed: false }, q.vals); window.__fichas.push(row); window.__chamadas.push('insert:' + row.name); return { data: row, error: null }; }
      const hits = window.__fichas.filter(f => q.conds.every(([k, v]) => f[k] === v));
      hits.forEach(f => Object.assign(f, q.vals)); window.__chamadas.push('update:' + hits.map(h => h.id).join('+'));
      return { data: hits[0] || null, error: null };
    };
    const b = {
      insert(v){ q.op = 'insert'; q.vals = v; return b; }, update(v){ q.op = 'update'; q.vals = v; return b; },
      eq(k, v){ q.conds.push([k, v]); return b; }, select(){ return b; }, maybeSingle(){ return Promise.resolve(run()); },
      then(ok, no){ return Promise.resolve(run()).then(ok, no); },
    };
    return b;
  };
};

(async () => {
  for (const [lang, scheme, width] of [['fr', 'light', 1280], ['zh', 'dark', 1280], ['fr', 'light', 390]]){
    const R = `${lang}/${scheme}/${width}`;
    const L = (n, c, x) => check(`[${R}] ${n}`, c, x);
    const h = await abrir({ lang, scheme, width, height: 1000 }); const p = h.page;
    await p.waitForSelector('[data-tsu="geral"]', { timeout: 15000 });
    await p.evaluate(MONTAR, lang === 'fr' ? 'frances' : 'mandarim');
    await p.click('[data-atualizar-alunos]'); await p.waitForSelector('[data-alunos-aba="semconta"]');
    const ev = (fn, a) => p.evaluate(fn, a);

    L('abas internas: Com conta (7), Ainda sem conta (1), Ex-alunos (1)', await ev(() => [...document.querySelectorAll('[data-alunos-aba]')].map(b => b.textContent.replace(/\s+/g, ' ').trim()).join('|')) === `${await ev(() => t('students.roster.tab.account'))} (7)|${await ev(() => t('students.roster.tab.noAccount'))} (1)|${await ev(() => t('students.roster.tab.former'))} (1)`);
    L('começa em Com conta, com o quadro de sempre', await ev(() => document.querySelector('[data-alunos-aba="conta"]').getAttribute('aria-pressed') === 'true' && !document.querySelector('[data-tabela-alunos]').hidden && document.querySelector('[data-roster-corpo]').hidden));
    L('botão "+ Novo aluno" no cabeçalho', !!(await p.$('[data-novo-aluno]')));

    await p.click('[data-alunos-aba="semconta"]');
    const semConta = await ev(() => document.querySelector('[data-roster-corpo]').innerText.replace(/\s+/g, ' '));
    L('Ainda sem conta: Teodoro com os nomes na agenda e o que espera a conta', semConta.includes('Teodoro') && semConta.includes('Teodoro Lima (Teo)') && semConta.includes(await ev(() => t('students.roster.waiting.google', { n: 3 }))) && semConta.includes(await ev(() => t('students.roster.waiting.notion', { n: 3 }))), semConta);
    L('Ainda sem conta: o quadro dos alunos com conta fica escondido', await ev(() => document.querySelector('[data-tabela-alunos]').hidden && document.querySelector('.p-resumo').hidden));
    await p.fill('[data-busca-aluno]', 'lima');
    L('busca acha pelo nome na agenda', (await ev(() => document.querySelectorAll('[data-roster-corpo] tbody tr').length)) === 1);
    await p.fill('[data-busca-aluno]', 'zzz');
    L('busca sem resultado: mensagem', (await ev(() => document.querySelectorAll('[data-roster-corpo] tbody tr').length)) === 0);
    await p.fill('[data-busca-aluno]', '');
    if (OUT) await p.screenshot({ path: path.join(OUT, `roster-semconta-${lang}-${scheme}-${width}.png`), fullPage: true });
    if (width <= 400) L('celular: sem rolagem para o lado', await ev(() => document.documentElement.scrollWidth <= window.innerWidth + 1));

    await p.click('[data-alunos-aba="ex"]');
    const ex = await ev(() => document.querySelector('[data-roster-corpo]').innerText.replace(/\s+/g, ' '));
    L('Ex-alunos: Jakob, ex-aluno sem conta, com as aulas do histórico', ex.includes('Jakob') && ex.includes(await ev(() => t('students.roster.sub.formerNoAccount'))) && ex.includes('38'), ex);

    // Novo aluno: Salvar e convidar
    await p.click('[data-novo-aluno]'); await p.waitForSelector('#dlg-ficha-aluno[open]');
    L('Novo aluno: nome, idioma, língua das explicações, nomes na agenda e Mais opções (fechado)', await ev(() => { const d = document.getElementById('dlg-ficha-aluno'); return ['name', 'language_app_key', 'reference_language'].every(k => d.querySelector(`[data-rf="${k}"]`)) && !!d.querySelector('[data-roster-novo-nome]') && !d.querySelector('details.roster-mais').open; }));
    if (OUT){ await p.waitForTimeout(450); } if (OUT) await p.screenshot({ path: path.join(OUT, `roster-novo-${lang}-${scheme}-${width}.png`) });
    await p.click('#dlg-ficha-aluno [type=submit]');
    L('Novo aluno: sem nome não salva e explica', (await ev(() => document.querySelector('#dlg-ficha-aluno [data-roster-erro]').textContent)).length > 0 && !(await ev(() => window.__chamadas.some(c => c.startsWith('insert')))));
    await p.fill('#dlg-ficha-aluno [data-rf=name]', 'Rafael');
    await p.fill('#dlg-ficha-aluno [data-roster-novo-nome]', 'Rafael Souza'); await p.press('#dlg-ficha-aluno [data-roster-novo-nome]', 'Enter');
    L('nome na agenda vira chip ao apertar Enter (e não salva a janela)', await ev(() => document.querySelectorAll('#dlg-ficha-aluno .roster-chip').length === 1 && !window.__chamadas.some(c => c.startsWith('insert'))));
    await p.fill('#dlg-ficha-aluno [data-roster-novo-nome]', 'Rafael');   // digitado e sem Enter também entra
    await p.click('#dlg-ficha-aluno [type=submit]');
    await p.waitForSelector('#dlg-convite-ficha[open]');
    const nova = await ev(() => window.__fichas.find(f => f.name === 'Rafael'));
    L('Salvar e convidar: grava a ficha com idioma e os dois nomes na agenda', nova && nova.language_app_key === 'portugues' && nova.agenda_names.join('|') === 'Rafael Souza|Rafael' && nova.teacher_id === 'T', nova);
    L('Salvar relê o Google Agenda e o Notion (teacher_refresh_waiting)', await ev(() => window.__chamadas.includes('refresh')));
    L('Convidar: link só da ficha, com o código e o aviso do que acontece ao aceitar', await ev(() => { const d = document.getElementById('dlg-convite-ficha'); return d.querySelector('[data-roster-link]').value.includes('?convite=abcdefghij') && d.textContent.includes('Rafael'); }));
    if (OUT){ await p.waitForTimeout(450); } if (OUT) await p.screenshot({ path: path.join(OUT, `roster-convite-${lang}-${scheme}-${width}.png`) });
    await p.click('#dlg-convite-ficha [data-roster-novo-link]'); await p.waitForSelector('dialog.p-dialogo--alerta[open]');
    await p.locator('dialog.p-dialogo--alerta[open] footer button').last().click();
    await p.waitForFunction(() => { const i = document.querySelector('#dlg-convite-ficha [data-roster-link]'); return i && i.value.includes('novo222222'); });
    L('Gerar outro link pede confirmação e troca o código', true);
    await p.click('#dlg-convite-ficha [data-fechar-dialogo]');
    await p.waitForFunction(() => !document.getElementById('dlg-convite-ficha'));
    L('a lista Ainda sem conta já mostra o aluno novo', await ev(() => { document.querySelector('[data-alunos-aba="semconta"]').click(); return document.querySelector('[data-roster-corpo]').innerText.includes('Rafael'); }));

    // Editar a ficha do Teodoro
    await p.click('[data-roster-editar="f-teo"]'); await p.waitForSelector('#dlg-ficha-aluno[open]');
    L('Editar: idioma travado e situação Ativo/Ex-aluno', await ev(() => document.querySelector('#dlg-ficha-aluno [data-rf=language_app_key]').disabled && !!document.querySelector('#dlg-ficha-aluno [data-rf=status]')));
    await p.click('#dlg-ficha-aluno [data-roster-tirar-nome="1"]');
    await ev(() => { window.__refreshFalha = true; window.__toastsP185 = []; window.__st0 = window.showToast; window.showToast = (m) => window.__toastsP185.push(m); });
    await p.click('#dlg-ficha-aluno [type=submit]'); await p.waitForFunction(() => !document.getElementById('dlg-ficha-aluno'));
    L('P-185: releitura falhou ao salvar: o aviso diz que a ficha foi salva mas as aulas não foram relidas',
      await ev(() => window.__toastsP185.length === 1 && window.__toastsP185[0] === t('students.roster.err.refreshSave', { name: 'Teodoro' })), await ev(() => window.__toastsP185));
    await ev(() => { window.__refreshFalha = false; window.showToast = window.__st0; });
    L('Editar: tirar um nome da agenda grava só a lista nova', await ev(() => window.__fichas.find(f => f.id === 'f-teo').agenda_names.join('|') === 'Teodoro'));

    // Com conta: "Editar ficha" cria a ficha na primeira vez (decisão A)
    await p.click('[data-alunos-aba="conta"]');
    await p.click('[data-abrir-aluno="1"]'); await p.waitForSelector('[data-tsu="ficha"] [data-editar-ficha-link="1"]');
    await p.click('[data-editar-ficha-link="1"]'); await p.waitForSelector('#dlg-ficha-aluno[open]');
    const criada = await ev(() => window.__fichas.find(f => f.linked_student_id === 's1'));
    L('Editar ficha de aluno com conta: a ficha nasce ligada à conta, com o nome dele', criada && criada.name === 'Marina Alves' && criada.teacher_id === 'T', criada);
    await p.click('#dlg-ficha-aluno [data-fechar-dialogo]');
    await p.waitForFunction(() => !document.getElementById('dlg-ficha-aluno'));
    await p.click('[data-editar-ficha-link="1"]'); await p.waitForSelector('#dlg-ficha-aluno[open]');
    L('Editar ficha de novo não cria outra', await ev(() => window.__fichas.filter(f => f.linked_student_id === 's1').length === 1));
    await p.click('#dlg-ficha-aluno [data-fechar-dialogo]');
    await p.click('[data-voltar-alunos]'); await p.waitForSelector('[data-tsu="geral"]');

    // P-115: aluno que já tinha ficha sem conta (mesmo nome) e entrou pelo link geral: "Editar ficha" oferece essa ficha.
    // P-139: "Tiago L." (outra pessoa, nome com duas palavras) não é oferecida à conta "Tiago Nunes". P-151: todas as candidatas,
    // uma de cada vez ("Tiago Nunes", depois "Tiago"). P-152: fechar a pergunta com Esc só cancela (não cria ficha).
    await ev((k) => {
      const base = { language_app_key: k, reference_language: 'pt', status: 'ativo', agent_managed: false, notebook_id: null, linked_student_id: null, classroom_id: null, last_entry_read: null };
      window.__fichas.push(Object.assign({ id: 'f-tiagol', name: 'Tiago L.', agenda_names: [] }, base), Object.assign({ id: 'f-tn', name: 'Tiago Nunes', agenda_names: [] }, base),
        Object.assign({ id: 'f-tiago', name: 'Tiago', agenda_names: ['Tiago N.'] }, base));
      ROSTER.loaded = false; }, lang === 'fr' ? 'frances' : 'mandarim');
    const contaTiago = lang === 'fr' ? '4' : null;
    if (contaTiago){
      const pergunta = () => ev(() => { const d = document.querySelector('dialog.p-dialogo--alerta[open]'); return d ? d.querySelector('h3').textContent : null; });
      await p.click('[data-abrir-aluno="4"]'); await p.waitForSelector('[data-tsu="ficha"] [data-editar-ficha-link="4"]');
      await p.click('[data-editar-ficha-link="4"]'); await p.waitForSelector('dialog.p-dialogo--alerta[open]');
      const n0 = await ev(() => window.__fichas.length), c0 = await ev(() => window.__chamadas.length);
      await p.keyboard.press('Escape'); await p.waitForTimeout(400);
      L('P-152: Esc na pergunta só cancela (sem ficha nova, sem ligar)', await ev(([n0, c0]) => window.__fichas.length === n0 && !document.getElementById('dlg-ficha-aluno')
        && !document.querySelector('dialog.p-dialogo--alerta[open]') && !window.__chamadas.slice(c0).some(c => c.startsWith('ligar:') || c.startsWith('insert:')), [n0, c0]));
      await p.click('[data-editar-ficha-link="4"]'); await p.waitForSelector('dialog.p-dialogo--alerta[open]');
      const q1 = await pergunta();
      L('P-139/P-151: primeira candidata é "Tiago Nunes" (nome inteiro)', /Tiago Nunes/.test(q1) && !/Tiago L\./.test(q1), q1);
      await p.locator('dialog.p-dialogo--alerta[open] footer button').first().click();
      await p.waitForFunction(() => { const d = document.querySelector('dialog.p-dialogo--alerta[open]'); return d && !/Tiago Nunes/.test(d.querySelector('h3').textContent); });
      const q2 = await pergunta();
      L('P-151: recusada a primeira, oferece a outra ("Tiago")', /Tiago/.test(q2) && !/Tiago Nunes|Tiago L\./.test(q2), q2);
      L('P-115: oferece a ficha sem conta com o mesmo nome', await ev(() => document.querySelector('dialog.p-dialogo--alerta[open]').textContent.includes('Tiago')));
      await p.locator('dialog.p-dialogo--alerta[open] footer button').last().click();
      await p.waitForSelector('#dlg-ficha-aluno[open]');
      L('P-115: "Ligar à ficha" liga a conta à ficha antiga e não cria outra', await ev(() => window.__fichas.find(f => f.id === 'f-tiago').linked_student_id === 's4'
        && window.__fichas.filter(f => f.linked_student_id === 's4').length === 1 && window.__chamadas.includes('ligar:f-tiago') && window.__chamadas.includes('refresh')));
      L('P-139: a ficha "Tiago L." nunca foi oferecida nem ligada', await ev(() => !window.__fichas.find(f => f.id === 'f-tiagol').linked_student_id));
      await p.click('#dlg-ficha-aluno [data-fechar-dialogo]'); await p.waitForFunction(() => !document.getElementById('dlg-ficha-aluno'));
      await p.click('[data-voltar-alunos]'); await p.waitForSelector('[data-tsu="geral"]');
    }
    await ev(() => { window.__fichas = window.__fichas.filter(f => !['f-tiagol', 'f-tn'].includes(f.id)); ROSTER.loaded = false; });

    // P-128/P-141: ficha cujo convite foi aceito por uma conta que já está em outra ficha: aviso com a outra ficha, "Juntar" e "Não é a mesma pessoa"
    await ev(() => { window.__fichas.find(f => f.id === 'f-teo').invite_conflict = { name: 'Carla Prado', at: '2026-12-10T10:00:00Z', other_id: 'f-helena', other_name: 'Helena Duarte' }; ROSTER.loaded = false; });
    await p.click('[data-atualizar-alunos]'); await p.waitForSelector('[data-alunos-aba="semconta"]');
    await p.click('[data-alunos-aba="semconta"]');
    L('P-128: aviso "convite aceito por quem já tem outra ficha" na lista Ainda sem conta', await ev(() => { const el = document.querySelector('[data-roster-linha="f-teo"] [data-roster-conflito]'); return !!el && el.textContent.includes('Carla Prado') && el.textContent.includes('Helena Duarte'); }));
    L('P-141: aviso com "Juntar com “Helena Duarte”" e "Não é a mesma pessoa"', await ev(() => !!document.querySelector('[data-roster-linha="f-teo"] [data-roster-juntar="f-teo"]') && !!document.querySelector('[data-roster-linha="f-teo"] [data-roster-nao-e="f-teo"]')
      && document.querySelector('[data-roster-juntar="f-teo"]').textContent.includes('Helena Duarte')));
    if (OUT) await p.locator('[data-roster-linha="f-teo"]').screenshot({ path: path.join(OUT, `p141-${lang}-${scheme}-${width}.png`) });
    await p.click('[data-roster-juntar="f-teo"]'); await p.waitForSelector('dialog.p-dialogo--alerta[open]');
    await p.locator('dialog.p-dialogo--alerta[open] footer button').first().click(); await p.waitForTimeout(300);
    L('P-141: "Juntar" pergunta antes e Cancelar não junta', await ev(() => !window.__chamadas.some(c => c.startsWith('juntar:'))));
    await p.click('[data-roster-nao-e="f-teo"]');
    await p.waitForFunction(() => window.__chamadas.includes('dispensar:f-teo'));
    await p.waitForFunction(() => !document.querySelector('[data-roster-linha="f-teo"] [data-roster-conflito]'));
    L('P-141: "Não é a mesma pessoa" tira o aviso', true);
    await ev(() => { window.__fichas.find(f => f.id === 'f-teo').invite_conflict = { name: 'Carla Prado', at: '2026-12-10T10:00:00Z', other_id: 'f-helena', other_name: 'Helena Duarte' }; });
    await p.click('[data-alunos-aba="conta"]'); await p.click('[data-atualizar-alunos]'); await p.waitForSelector('[data-alunos-aba="semconta"]'); await p.click('[data-alunos-aba="semconta"]');
    await p.click('[data-roster-juntar="f-teo"]'); await p.waitForSelector('dialog.p-dialogo--alerta[open]');
    await p.locator('dialog.p-dialogo--alerta[open] footer button').last().click();
    await p.waitForFunction(() => window.__chamadas.includes('juntar:f-teo>f-helena'));
    await p.waitForFunction(() => !document.querySelector('[data-roster-linha="f-teo"]'));
    L('P-141: "Juntar" passa a ficha sem conta para a ficha com a conta (fica a de Helena)', await ev(() => !window.__fichas.find(f => f.id === 'f-teo') && !!window.__fichas.find(f => f.id === 'f-helena')));
    L('P-175: depois de juntar, relê o Google Agenda e o Notion', await ev(() => { const c = window.__chamadas; const j = c.indexOf('juntar:f-teo>f-helena'); return j >= 0 && c.indexOf('refresh', j) > j; }));
    // P-175: se o servidor ainda recusar (aula guardada, motivo do Banco), a mensagem diz por quê
    L('P-175: erro do Juntar com aula guardada vira mensagem clara', await ev(() => rosterMergeErrorText('update or delete on table "review_bank_students" violates foreign key constraint "teacher_class_logs_bank_student_id_fkey"') === t('students.roster.conflict.mergeFailed', { why: t('students.roster.conflict.whyLessons') })));
    L('P-175: motivo do Banco (contas diferentes) também aparece', await ev(() => typeof rbManageErrKey !== 'function' || rosterMergeErrorText('different_targets') === t('students.roster.conflict.mergeFailed', { why: t('rb.err.different_targets') })));
    L('P-175: erro sem motivo conhecido: mensagem geral', await ev(() => rosterMergeErrorText('xyz') === t('students.roster.conflict.mergeFailedGeneric')));
    // P-176: hífen e ponto valem dos dois lados (ficha "Ana-Clara" x conta "ana.clara")
    L('P-176: ficha "Ana-Clara Prado" é oferecida para a conta "ana.clara.prado"', await ev(() => {
      const antes = ROSTER.list; ROSTER.list = [{ id: 'x1', name: 'Ana-Clara Prado', language_app_key: 'frances', status: 'ativo', agenda_names: [] },
        { id: 'x2', name: 'Ana.Clara', language_app_key: 'frances', status: 'ativo', agenda_names: [] }, { id: 'x3', name: 'Ana Lima', language_app_key: 'frances', status: 'ativo', agenda_names: [] }];
      const r = rosterFichasSemContaPara({ username: 'ana.clara.prado', display_name: 'Ana Clara Prado', language_app_key: 'frances' }).map(x => x.id).join();
      ROSTER.list = antes; return r === 'x1';
    }));
    await ev(() => { window.__fichas.unshift({ id: 'f-teo', name: 'Teodoro', language_app_key: 'portugues', reference_language: 'en', status: 'ativo', agent_managed: false, notebook_id: null,
      agenda_names: ['Teodoro', 'Teodoro Lima (Teo)'], linked_student_id: null, classroom_id: null, last_entry_read: null, waiting_google: 3, waiting_notion: 3 }); ROSTER.loaded = false; });
    await p.click('[data-alunos-aba="conta"]');

    // P-130: se remover o vínculo falhar, a ficha NÃO é arquivada
    await ev(() => { window.__removeReal = removeStudentLink; removeStudentLink = async () => ({ ok: false }); });
    await p.click('[data-abrir-aluno="3"]'); await p.waitForSelector('[data-tsu="ficha"] .p-resumo');
    await p.click('[data-tsu="ficha"] details.p-menu > summary'); await p.click('[data-remover-vinculo="3"]');
    await p.locator('dialog.p-dialogo--alerta[open] .p-perigo').click();
    await p.waitForTimeout(400);
    L('P-130: remoção falhou: ficha continua ativa', await ev(() => window.__fichas.find(f => f.id === 'f-helena').status === 'ativo'));
    await ev(() => { removeStudentLink = window.__removeReal; });
    await p.click('[data-voltar-alunos]'); await p.waitForSelector('[data-tsu="geral"]');

    // Remover o vínculo arquiva a ficha (decisão A)
    await p.click('[data-abrir-aluno="3"]'); await p.waitForSelector('[data-tsu="ficha"] .p-resumo');
    await p.click('[data-tsu="ficha"] details.p-menu > summary'); await p.click('[data-remover-vinculo="3"]');
    await p.locator('dialog.p-dialogo--alerta[open] .p-perigo').click(); await p.waitForSelector('[data-tsu="geral"]');
    L('remover o vínculo arquiva a ficha dele (vai para Ex-alunos)', await ev(() => window.__fichas.find(f => f.id === 'f-helena').status === 'arquivado'));

    L('sem erro de JavaScript na página', h.errors.length === 0, h.errors);
    await h.close();
  }
  console.log(`\npainel-alunos (cadastro): ${ok}/${ok + ruim} verificações${ruim ? ' — ' + ruim + ' FALHAS' : ' — OK'}`);
  process.exit(ruim ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
