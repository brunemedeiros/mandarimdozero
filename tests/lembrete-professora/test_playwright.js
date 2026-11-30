// "Escrever lembrete" na Visão Geral do Painel de Admin, no navegador real: FR + ZH x claro/escuro + celular 390 px.
// Banco em memória (tests/painel-admin/harness.js): RPCs da 146/162 e a Edge Function admin-send-reminder simuladas.
// Cobre: botão só em Parado (e Nenhum), não em Atenção; janela com rascunho A/B/C no idioma da aluna; avisos; bloqueio com motivo;
// Restaurar rascunho; confirmação; envio manda só aluno/idioma/assunto/mensagem; resultado e "Lembrete enviado em"; erro da função;
// Outras contas sem botão; celular sem rolagem lateral; botão com 44 px.
// Rodar: node tests/lembrete-professora/test_playwright.js   (SHOT_DIR=/tmp/x salva capturas)
const { abrirAdmin } = require('../painel-admin/harness.js');
const OUT = process.env.SHOT_DIR || null;
let ok = 0, ruim = 0;
const check = (n, c, x) => { if (c) ok++; else { ruim++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x).slice(0, 400) : ''); } };

const ANTES = () => {
  const day = n => { const d = new Date(Date.now() - n * 86400000); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  window.__RPC.admin_overview_stats = (a) => ({
    today: day(0), days: a.p_days, scope: a.p_scope, language: a.p_language,
    totals: { accounts: 7, active: 5, new_accounts: 1, premium: 0, engagement_avg: 2 },
    series: Array.from({ length: a.p_days }, (_, i) => ({ day: day(a.p_days - 1 - i), sessions: 1, active: 1, new_accounts: 0 })),
    engagement: { nenhum: [{ user_id: 's3', display_name: 'Helena Duarte', username: 'helena.d', days: 0 }], baixo: [{ user_id: 's1', display_name: 'Marina Alves', username: 'marina.alves', days: 1 }], medio: [], alto: [], altissimo: [] },
    plans: { free: 7, premium: 0 } });
  window.__RPC.admin_overview_reviews = () => ({ totals: { home: 1, class: 0 }, students: [] });
  window.__RPC.get_teacher_student_overview = (a) => window.__OV(a.p_student_id);
  window.__RPC.get_teacher_student_restarts = () => ({ restarts: [] });
  window.__RPC.admin_attention_summary = () => ({ counts: {}, routines: [] });
  window.__RPC.admin_reminders_recent = () => [{ student_id: 's6', language: 'mandarim', status: 'sent', at: new Date(Date.now() - 2 * 86400000).toISOString(), subject: 'x', variant: 'A' }];
  window.__CTX = {
    s3: { can_send: true, reason: null, display_name: 'Helena Duarte', ui_lang: 'pt-BR', language: 'frances', days: 9, variant: 'B', has_teacher_cards: true,
          auto_recent: true, last_auto_at: new Date(Date.now() - 86400000).toISOString(), last_class_date: day(4) },
    s6: { can_send: false, reason: 'weekly_limit', display_name: 'Bruno Teles', ui_lang: 'en', language: 'mandarim', days: 12, variant: 'A',
          last_manual_at: new Date(Date.now() - 2 * 86400000).toISOString(), next_allowed_at: new Date(Date.now() + 5 * 86400000).toISOString() },
  };
  window.__RPC.admin_reminder_context = (a) => Object.assign({}, window.__CTX[a.p_student] || { can_send: false, reason: 'not_linked' });
  window.__FN['admin-send-reminder'] = (b) => (window.__fnAnswer ? window.__fnAnswer(b) : { ok: true, status: 'sent', sent_at: new Date().toISOString() });
};

(async () => {
  for (const [lang, scheme, width] of [['fr', 'light', 1280], ['fr', 'dark', 1280], ['zh', 'light', 1280], ['zh', 'dark', 1280], ['fr', 'light', 390]]){
    const tag = `[${lang}/${scheme}/${width}]`;
    const L = (n, c, x) => check(`${tag} ${n}`, c, x);
    const h = await abrirAdmin({ lang, scheme, width, height: width < 500 ? 900 : 1000, aba: 'overview', antes: ANTES }); const p = h.page;
    await p.waitForSelector('[data-aov="situacao"] [data-aov-sit="stopped"]:not([disabled])');
    const shot = async (nome) => { if (OUT) await p.waitForTimeout(600); if (OUT) await p.screenshot({ path: `${OUT}/lembrete-${lang}-${scheme}-${width}-${nome}.png`, fullPage: false }); };
    L('busca os lembretes recentes', await p.evaluate(() => window.__rpcLog.some(x => x[0] === 'admin_reminders_recent')));

    // Parado: Helena (fr) e Bruno (zh) ganham o botão
    await p.click('[data-aov-sit="stopped"]');
    await p.waitForSelector('[data-aov-sit-lista] [data-aov-lembrete]');
    const btns = await p.$$eval('[data-aov-sit-lista] [data-aov-lembrete]', l => l.map(b => [b.dataset.aovLembrete, b.dataset.aovLembreteLang]));
    L('Parado: botão para os 2 parados com o idioma do vínculo', btns.length === 2 && btns.some(b => b[0] === 's3') && btns.some(b => b[0] === 's6' && b[1] === 'mandarim'), btns);
    L('Parado: Bruno mostra "Lembrete enviado em"', (await p.innerText('[data-aov-sit-lista]')).includes('Lembrete enviado em'));
    if (width < 500) L('celular: botão com 44 px', (await p.$eval('[data-aov-lembrete]', b => b.offsetHeight)) >= 44);
    await p.click('[data-aov-sit="warn"]');
    L('Atenção: sem botão', (await p.$$('[data-aov-sit-lista] [data-aov-lembrete]')).length === 0);
    // Nenhum: Helena ganha o botão; Baixo não
    await p.click('[data-aov-faixa="nenhum"]');
    await p.waitForSelector('[data-aov-faixa-lista="nenhum"] [data-aov-lembrete="s3"]');
    L('Nenhum: botão', true);
    await p.click('[data-aov-faixa="baixo"]');
    L('Baixo: sem botão', (await p.$$('[data-aov-faixa-lista="baixo"] [data-aov-lembrete]')).length === 0);

    // janela da Helena (B, pt, avisos)
    await p.click('[data-aov-faixa="nenhum"]');
    await p.click('[data-aov-faixa-lista="nenhum"] [data-aov-lembrete="s3"]');
    await p.waitForSelector('#dlg-lembrete #lembrete-texto');
    const appKey = lang === 'zh' ? 'mandarim' : 'frances'; // o harness põe a Helena no idioma do site
    L('contexto pedido com aluno e idioma', await p.evaluate((k) => JSON.stringify(window.__rpcLog.filter(x => x[0] === 'admin_reminder_context').pop()[1]) === JSON.stringify({ p_student: 's3', p_language: k }), appKey));
    L('janela: título', (await p.innerText('#dlg-lembrete-t')) === 'Lembrete para Helena Duarte');
    L('janela: rascunho B em pt com o primeiro nome', (await p.inputValue('#lembrete-assunto')) === 'Helena, sinto falta de você no francês' && (await p.inputValue('#lembrete-texto')).startsWith('Oi, Helena!\n\nFaz 9 dias'));
    L('janela: aviso do automático e última aula', !!(await p.$('[data-rem-aviso="automatico"]')) && !!(await p.$('[data-rem-aviso="aula"]')) && !(await p.$('[data-rem-aviso="ingles"]')));
    L('janela: Enviar ligado', await p.$eval('[data-rem-enviar]', b => !b.disabled));
    L('janela: sem rolagem lateral', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    await shot('janela');
    await p.fill('#lembrete-texto', 'Texto meu');
    await p.click('[data-rem-restaurar]');
    L('Restaurar rascunho', (await p.inputValue('#lembrete-texto')).startsWith('Oi, Helena!'));
    await p.fill('#lembrete-assunto', '   ');
    await p.click('[data-rem-enviar]');
    L('assunto vazio: aviso sem enviar', (await p.innerText('#lembrete-erro')).includes('assunto') && (await p.evaluate(() => window.__fnLog.length)) === 0);
    await p.click('[data-rem-restaurar]');
    await p.fill('#lembrete-texto', 'Oi, Helena!\n\nTudo bem?');
    // confirmação: cancelar não envia
    await p.click('[data-rem-enviar]');
    await p.waitForSelector('dialog.p-dialogo[open] button.secondary, dialog[open] footer button');
    const conf = await p.evaluate(() => { const ds = [...document.querySelectorAll('dialog[open]')]; return ds[ds.length - 1].innerText; });
    L('confirmação com o nome', conf.includes('Enviar o lembrete para Helena Duarte?'), conf);
    await p.evaluate(() => { const ds = [...document.querySelectorAll('dialog[open]')]; const d = ds[ds.length - 1]; [...d.querySelectorAll('button')].find(b => /Cancelar/.test(b.textContent)).click(); });
    await p.waitForTimeout(250);
    L('cancelar: nada enviado', (await p.evaluate(() => window.__fnLog.length)) === 0);
    // agora confirma
    await p.click('[data-rem-enviar]');
    await p.waitForTimeout(250);
    await p.evaluate(() => { const ds = [...document.querySelectorAll('dialog[open]')]; const d = ds[ds.length - 1]; [...d.querySelectorAll('button')].find(b => /^Enviar$/.test(b.textContent.trim())).click(); });
    await p.waitForSelector('[data-rem-resultado="sent"]');
    const sent = await p.evaluate(() => window.__fnLog.filter(x => x[0] === 'admin-send-reminder').map(x => x[1]));
    L('envio: 1 chamada só com aluno, idioma, assunto e mensagem', sent.length === 1 && JSON.stringify(Object.keys(sent[0]).sort()) === '["body","language","student_id","subject"]' && sent[0].student_id === 's3' && sent[0].body === 'Oi, Helena!\n\nTudo bem?', sent);
    L('enviado: confirmação na janela', (await p.innerText('#dlg-lembrete')).includes('Lembrete enviado para Helena Duarte'));
    await shot('enviado');
    await p.click('#dlg-lembrete footer [data-fechar-dialogo]');
    await p.waitForFunction(() => !document.getElementById('dlg-lembrete'));
    L('lista mostra "Lembrete enviado em" para a Helena', (await p.innerText('[data-aov-faixa-lista="nenhum"]')).includes('Lembrete enviado em'));

    // Bruno (zh, site em inglês, limite da semana)
    await p.click('[data-aov-sit="stopped"]');
    await p.click('[data-aov-sit-lista] [data-aov-lembrete="s6"]');
    await p.waitForSelector('#dlg-lembrete #lembrete-texto');
    L('Bruno: rascunho em inglês', (await p.inputValue('#lembrete-assunto')).startsWith('Bruno, just stopping by') && (await p.inputValue('#lembrete-texto')).includes('Mandarin Chinese'));
    L('Bruno: aviso de inglês', !!(await p.$('[data-rem-aviso="ingles"]')));
    L('Bruno: Enviar desligado com o motivo', await p.$eval('[data-rem-enviar]', b => b.disabled) && (await p.innerText('[data-rem-motivo="weekly_limit"]')).includes('Você já mandou um lembrete para Bruno Teles'));
    L('Bruno: botão desligado em cinza sólido', await p.$eval('[data-rem-enviar]', b => getComputedStyle(b).opacity === '1'));
    await shot('bloqueado');
    await p.keyboard.press('Escape');
    await p.waitForFunction(() => !document.getElementById('dlg-lembrete'));

    // erro devolvido pela função
    await p.evaluate(() => { window.__CTX.s3.can_send = true; delete ADMIN_OVERVIEW.reminders.s3; window.__fnAnswer = () => ({ ok: false, status: 'error', error: 'resend_failed' }); });
    await p.click('[data-aov-sit-lista] [data-aov-lembrete="s3"]');
    await p.waitForSelector('#dlg-lembrete #lembrete-texto');
    await p.click('[data-rem-enviar]');
    await p.waitForTimeout(250);
    await p.evaluate(() => { const ds = [...document.querySelectorAll('dialog[open]')]; const d = ds[ds.length - 1]; [...d.querySelectorAll('button')].find(b => /^Enviar$/.test(b.textContent.trim())).click(); });
    await p.waitForFunction(() => (document.getElementById('lembrete-erro') || {}).textContent);
    L('erro da função: texto amigável e Enviar volta', (await p.innerText('#lembrete-erro')).includes('O e-mail não saiu') && await p.$eval('[data-rem-enviar]', b => !b.disabled));
    await p.keyboard.press('Escape');

    // Outras contas: sem botão
    await p.click('[data-aov-quem="others"]');
    await p.waitForFunction(() => !document.querySelector('[data-aov="situacao"]'));
    await p.click('[data-aov-faixa="nenhum"]');
    L('Outras contas: Nenhum sem botão', (await p.$$('[data-aov-lembrete]')).length === 0);

    L('sem erro de página', h.errors.length === 0, h.errors);
    await h.close();
  }
  console.log(`Lembrete da professora (navegador): ${ok}/${ok + ruim} ${ruim ? 'FALHOU' : 'ok'}`);
  process.exit(ruim ? 1 : 0);
})();
