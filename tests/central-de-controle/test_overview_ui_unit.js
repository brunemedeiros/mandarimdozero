// Node/VM -- peças de tela da Visão Geral do Painel de Admin (shared/admin-overview-ui.js): filtros, números, gráfico SVG acessível,
// faixas de engajamento clicáveis, Situação (4 estados), Revisões, Plano, estados vazios/erro, escape de texto e datas sem mudar de dia.
// Textos do catálogo REAL pt-BR (tests/i18n/vm-t.js). Uso: node tests/central-de-controle/test_overview_ui_unit.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const { installT } = require('../i18n/vm-t.js');
const ROOT = path.join(__dirname, '..', '..');
let pass = 0, fail = 0;
const check = (name, cond, x) => { if (cond) pass++; else { fail++; console.log('FALHA:', name, x !== undefined ? JSON.stringify(x).slice(0, 400) : ''); } };
const ctx = { console, Date, Math, JSON, Number, String, Array, Object, Set, Infinity, Intl,
  escapeHTML: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;') };
installT(ctx);
ctx.fmtDate = (d, o) => new Intl.DateTimeFormat('pt-BR', o).format(d);
ctx.fmtNumber = (n, o) => new Intl.NumberFormat('pt-BR', o).format(n);
vm.createContext(ctx);
for (const f of ['shared/admin-overview-ui.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx);
const run = (code, vars) => { Object.assign(ctx, vars || {}); return vm.runInContext(code, ctx); };

// ---- datas e faixas ----
const d = run('aovParseDay("2026-11-24")');
check('data AAAA-MM-DD vira o dia local certo (não muda para o dia anterior)', d.getFullYear() === 2026 && d.getMonth() === 10 && d.getDate() === 24 && d.getHours() === 0);
check('data inválida = null', run('aovParseDay("24/11/2026")') === null);
check('faixas: 0 Nenhum, 1 Baixo, 2-3 Médio, 4-5 Alto, 6-7 Altíssimo',
  JSON.stringify([0, 1, 2, 3, 4, 5, 6, 7].map(n => run(`aovBand(${n})`))) === JSON.stringify(['nenhum', 'baixo', 'medio', 'medio', 'alto', 'alto', 'altissimo', 'altissimo']));
check('escala do gráfico arredonda para cima', run('aovNiceMax(0)') === 4 && run('aovNiceMax(7)') === 10 && run('aovNiceMax(23)') === 25 && run('aovNiceMax(130)') === 200);

// ---- dados de exemplo ----
const days = Array.from({ length: 7 }, (_, i) => `2026-11-${String(18 + i).padStart(2, '0')}`);
const STATS = {
  totals: { accounts: 15, active: 9, new_accounts: 2, premium: 0, engagement_avg: 2.4 },
  series: days.map((day, i) => ({ day, sessions: i * 2, active: i, new_accounts: i === 6 ? 1 : 0 })),
  engagement: { nenhum: [{ user_id: 'u1', display_name: '<b>Bia</b>', username: 'bia', days: 0, new_account: true }], baixo: [], medio: [{ user_id: 'u2', display_name: 'Ana', username: 'ana', days: 2, new_account: false }], alto: [], altissimo: [] },
  plans: { free: 15, premium: 0 },
};
const ST = (o) => Object.assign({ days: 30, scope: 'mine', language: 'all', stats: STATS, statsError: false, reviews: null, reviewsError: false, situation: null, openBand: null, openSit: null }, o || {});

// ---- página e filtros ----
const page = run('aovPageHTML(S, () => true)', { S: ST() });
check('página: título e subtítulo', page.includes('Visão Geral') && page.includes('num lugar só'));
// 2026-12-07: a página tem também o seletor "7 dias | 4 semanas" do Engajamento (172), então são 4 botões marcados (3 filtros + janela).
check('filtros: 3 grupos com o escolhido marcado (+ janela do engajamento)', (page.match(/aria-pressed="true"/g) || []).length === 4 && page.includes('data-aov-janela="7d" aria-pressed="true"') && page.includes('data-aov-periodo="30" aria-pressed="true"') && page.includes('data-aov-quem="mine" aria-pressed="true"') && page.includes('data-aov-idioma="all" aria-pressed="true"'));
check('filtros: Português aparece no idioma (decisão da autora)', page.includes('data-aov-idioma="portugues"') && page.includes('Português'));
check('filtros: categorias Meus alunos, Outras contas, Todas as contas', ['Meus alunos', 'Outras contas', 'Todas as contas'].every(x => page.includes(x)));
check('filtros: cada grupo tem nome (aria-labelledby)', (page.match(/role="group" aria-labelledby="aov-rot-/g) || []).length === 3);

// ---- números ----
check('números: Meus alunos diz "Alunos"; Outras contas diz "Contas"', run('aovKpisHTML(S.stats, "mine")', { S: ST() }).includes('>Alunos<') && run('aovKpisHTML(S.stats, "others")').includes('>Contas<'));
check('números: engajamento médio com vírgula', run('aovKpisHTML(S.stats, "mine")').includes('>2,4<'));

// ---- gráfico ----
const chart = run('aovLineChartHTML("x", "Acessos", D, [{key:"acessos",label:"Acessos",values:[0,2,4,6,8,10,12]},{key:"estudo",label:"Estudaram",values:[0,1,2,3,4,5,6]}])', { D: days });
check('gráfico: svg com nome (role=img + aria-label com período e máximo)', chart.includes('role="img"') && chart.includes('aria-label="Acessos: de 18/11 a 24/11, no máximo 12 num dia."'));
check('gráfico: 1 linha por série, cores por classe (token no CSS)', (chart.match(/<polyline/g) || []).length === 2 && chart.includes('aov-serie--acessos') && chart.includes('aov-serie--estudo') && !/#[0-9a-f]{3,6}/i.test(chart));
check('gráfico: só 3 rótulos de dia no eixo (cabe no celular)', (chart.match(/class="aov-eixo" x="[0-9.]+" y="184"/g) || []).length === 3);
check('gráfico: tabela para leitor de tela com todos os dias', chart.includes('class="p-so-leitor"') && (chart.match(/<th scope="row">/g) || []).length === 7);
check('gráfico: legenda com o total de cada série', chart.includes('Acessos: <b>42</b>') && chart.includes('Estudaram: <b>21</b>'));
const vazio = run('aovLineChartHTML("x", "C", D, [{key:"cadastros",label:"Cadastros",values:[0,0,0,0,0,0,0]}])', { D: days });
check('gráfico zerado: avisa "Nada neste período"', vazio.includes('Nada neste período'));
check('gráfico com 90 dias: sem bolinhas (fica limpo)', !run('aovLineChartHTML("x","C",D90,[{key:"cadastros",label:"C",values:D90.map(()=>1)}])', { D90: Array.from({ length: 90 }, (_, i) => `2026-08-${String((i % 28) + 1).padStart(2, '0')}`) }).includes('<circle'));

// ---- engajamento ----
const eng = run('aovEngagementHTML(S.stats, null, () => true)', { S: ST() });
check('engajamento: 5 faixas, cada uma é botão', (eng.match(/<button type="button" class="aov-faixa/g) || []).length === 5);
check('engajamento: faixa vazia desabilitada, com gente habilitada', /data-aov-faixa="baixo"[^>]*disabled/.test(eng) && !/data-aov-faixa="medio"[^>]*disabled/.test(eng));
check('engajamento: barra relativa à maior faixa', eng.includes('--v:100%') && eng.includes('--v:0%'));
check('engajamento: plural "1 pessoa" / "0 pessoas"', eng.includes('1 pessoa<') && eng.includes('0 pessoas<'));
check('engajamento: fechado não mostra lista', !eng.includes('aov-pessoa"') && eng.includes('aria-expanded="false"'));
check('engajamento: nota explica os 7 dias e que abrir o site não conta', eng.includes('6 dias anteriores') && eng.includes('Só abrir o site não conta'));
const engOpen = run('aovEngagementHTML(S.stats, "nenhum", () => true)');
check('faixa aberta: aria-expanded e lista com nome escapado, conta nova e "Abrir ficha"', engOpen.includes('data-aov-faixa="nenhum" aria-expanded="true"') && engOpen.includes('&lt;b&gt;Bia&lt;/b&gt;') && !engOpen.includes('<b>Bia</b>') && engOpen.includes('conta nova') && engOpen.includes('data-aov-ficha="u1"'));
check('faixa aberta sem ficha (Outras contas): sem botão "Abrir ficha"', !run('aovEngagementHTML(S.stats, "nenhum", () => false)').includes('data-aov-ficha'));
check('faixa aberta: "0 dias com estudo" no plural', engOpen.includes('0 dias com estudo'));

// ---- engajamento: seletor "7 dias | 4 semanas" (172, 2026-12-07) ----
check('janela padrão (sem win) = 7 dias, seletor com "7 dias" marcado', eng.includes('data-aov-janela="7d" aria-pressed="true"') && eng.includes('data-aov-janela="4w" aria-pressed="false"') && eng.includes('Engajamento nos últimos 7 dias'));
const E4 = { engagement: { nenhum: [{ user_id: 'u1', display_name: 'Bia', username: 'bia', days: 0, new_account: true }], baixo: [{ user_id: 'u3', display_name: 'Caio', username: 'caio', days: 4, new_account: false }], medio: [], alto: [{ user_id: 'u2', display_name: 'Ana', username: 'ana', days: 20, new_account: false }] } };
const eng4 = run('aovEngagementHTML(S.stats, null, () => true, null, { window: "4w", eng4w: E4 })', { E4 });
check('4 semanas: 4 faixas (sem Altíssimo) e título próprio', (eng4.match(/<button type="button" class="aov-faixa/g) || []).length === 4 && !eng4.includes('data-aov-faixa="altissimo"') && eng4.includes('Engajamento nas últimas 4 semanas'));
check('4 semanas: intervalos 0 / 1 a 5 / 6 a 13 / 14 ou mais', ['(0 dias)', '(1 a 5 dias)', '(6 a 13 dias)', '(14 dias ou mais)'].every(x => eng4.includes(x)));
check('4 semanas: seletor com "4 semanas" marcado e nota dos 27 dias anteriores', eng4.includes('data-aov-janela="4w" aria-pressed="true"') && eng4.includes('27 dias anteriores'));
check('4 semanas: faixa vazia desabilitada', /data-aov-faixa="medio"[^>]*disabled/.test(eng4));
const eng4Open = run('aovEngagementHTML(S.stats, "nenhum", () => true, null, { window: "4w", eng4w: E4 })');
check('4 semanas: lista aberta diz "conta nova (menos de 4 semanas)"', eng4Open.includes('conta nova (menos de 4 semanas)') && eng4Open.includes('data-aov-ficha="u1"'));
check('4 semanas: os dados das 4 semanas não vêm do stats de 7 dias', run('aovEngagementHTML(S.stats, "alto", () => true, null, { window: "4w", eng4w: E4 })').includes('20 dias com estudo'));
check('4 semanas carregando: rodinha, sem faixas', (h => h.includes('data-aov="carregando-4w"') && !h.includes('data-aov-faixa='))(run('aovEngagementHTML(S.stats, null, () => true, null, { window: "4w", eng4w: null })')));
check('4 semanas com erro: aviso e "Tentar de novo", nunca faixas zeradas', (h => h.includes('data-aov="erro-4w"') && h.includes('data-aov-eng4w-tentar') && !h.includes('data-aov-faixa='))(run('aovEngagementHTML(S.stats, null, () => true, null, { window: "4w", eng4w: null, eng4wError: true })')));
check('corpo da página passa a janela escolhida', run('aovBodyHTML(Object.assign(S, { engWindow: "4w", eng4w: E4 }), () => true)', { S: ST(), E4 }).includes('data-aov-janela-atual="4w"'));

// ---- Situação ----
const L = (id, sit, days, failed) => ({ link: { student_id: id, display_name: 'Aluno ' + id, username: id, language_app_key: 'frances' }, situation: sit, days, failed: !!failed });
const SIT = { loading: false, rows: [L('a', 'ok', 0), L('b', 'ok', 2), L('c', 'warn', 5), L('d', 'stopped', 9), L('e', 'none', null), L('f', 'none', null, true)] };
run('tsuDaysLabel = (n) => n == null ? "sem registro" : n + " dias";');
const sit = run('aovSituationHTML(X, null)', { X: SIT });
check('situação: 4 botões (Em dia, Atenção, Parado, Sem estudo) com contagem', (sit.match(/data-aov-sit="/g) || []).length === 4 && sit.includes('Em dia</span><b>2</b>') && sit.includes('Atenção</span><b>1</b>') && sit.includes('Parado</span><b>1</b>') && sit.includes('Sem estudo</span><b>1</b>'));
check('situação: quem falhou não entra e gera aviso', sit.includes('Não deu para ler 1 aluno agora'));
check('situação: explica a regra e a diferença dos Desafios', sit.includes('Em dia estudou nos últimos 3 dias') && sit.includes('Desafios e Ditados ainda não contam aqui'));
const sitOpen = run('aovSituationHTML(X, "stopped")');
check('situação aberta: lista com a aluna parada e atalho para a ficha no idioma do vínculo', sitOpen.includes('Aluno d') && sitOpen.includes('data-aov-ficha="d" data-aov-ficha-lang="frances"') && sitOpen.includes('9 dias'));
check('situação carregando: mostra o progresso', run('aovSituationHTML({loading:true, done:3, total:15}, null)').includes('3 de 15'));
check('situação sem alunos: estado vazio', run('aovSituationHTML({loading:false, rows:[]}, null)').includes('Nenhuma conta nesta escolha'));

// ---- Revisões e Plano ----
const rev = run('aovReviewsHTML({totals:{home:120,class:30},students:[{user_id:"a",display_name:"Ana",home:100,class:30},{user_id:"b",display_name:"<i>Bia</i>",home:20,class:0}]}, false)');
check('revisões: Em casa e Na aula separados, por aluno, nome escapado', rev.includes('>120<') && rev.includes('>30<') && rev.includes('Em casa') && rev.includes('Na aula') && rev.includes('&lt;i&gt;Bia') && rev.includes('nunca entra nos dois'));
check('revisões com erro: aviso, nunca "0"', run('aovReviewsHTML(null, true)').includes('Não foi possível carregar as revisões') && !run('aovReviewsHTML(null, true)').includes('>0<'));
const plan = run('aovPlansHTML(S.stats)', { S: ST() });
check('plano: Grátis e Premium + nota do futuro (cancelada, expirada, pagamento pendente)', plan.includes('Grátis') && plan.includes('Premium') && plan.includes('pagamento pendente'));

// ---- corpo por categoria ----
const bodyMine = run('aovBodyHTML(S, () => true)', { S: ST({ situation: SIT, reviews: { totals: { home: 1, class: 0 }, students: [] } }) });
check('Meus alunos: engajamento, situação, revisões e plano', ['data-aov="engajamento"', 'data-aov="situacao"', 'data-aov="revisoes"', 'data-aov="plano"'].every(x => bodyMine.includes(x)));
const bodyAll = run('aovBodyHTML(S, () => false)', { S: ST({ scope: 'all' }) });
check('Todas as contas: sem situação e sem revisões (são só dos meus alunos)', bodyAll.includes('data-aov="engajamento"') && bodyAll.includes('data-aov="plano"') && !bodyAll.includes('data-aov="situacao"') && !bodyAll.includes('data-aov="revisoes"'));
check('erro ao carregar: aviso com "Tentar de novo"', run('aovBodyHTML(S, () => true)', { S: ST({ stats: null, statsError: true }) }).includes('data-aov-tentar'));
check('carregando: rodinha', run('aovBodyHTML(S, () => true)', { S: ST({ stats: null }) }).includes('p-spinner'));
check('rodapé: dia no horário de Brasília', bodyMine.includes('horário de Brasília'));

// ---- XP fora do normal (opção D, migration 152, 2026-11-27) ----
check('XP: sem ninguém acima do limite, nada aparece', run('aovXpAlertsHTML(null)') === '' && run('aovXpAlertsHTML({threshold:3000,cap:8000,rows:[]})') === '');
const xpA = run('aovXpAlertsHTML({threshold:3000,cap:8000,rows:[{user_id:"a",display_name:"<b>Ana</b>",username:"ana",language_app_key:"frances",week_start:"2026-11-23",amount:8000,capped:true},{user_id:"b",display_name:"Bia",language_app_key:"mandarim",week_start:"2026-11-16",amount:3200,capped:false}]})');
check('XP: lista com nome escapado, idioma, XP, semana e "chegou ao teto" só em quem chegou', xpA.includes('data-aov="xp-alerta"') && xpA.includes('XP fora do normal') && xpA.includes('&lt;b&gt;Ana') && xpA.includes('8.000 XP na semana de 23/11') && xpA.includes('chegou ao teto') && xpA.split('chegou ao teto').length === 2 && xpA.includes('3.200 XP'), xpA);
check('XP: a nota explica o limite e o teto', xpA.includes('3.000 XP ou mais') && xpA.includes('8.000 XP por semana'));
const bodyXp = run('aovBodyHTML(S, () => true)', { S: ST({ xpAlerts: { threshold: 3000, cap: 8000, rows: [{ user_id: 'a', display_name: 'Ana', language_app_key: 'frances', week_start: '2026-11-23', amount: 5000, capped: false }] } }) });
check('XP: o aviso vem antes dos números, em qualquer escolha', bodyXp.indexOf('data-aov="xp-alerta"') > -1 && bodyXp.indexOf('data-aov="xp-alerta"') < bodyXp.indexOf('data-aov="numeros"'));


// ---- Motivos de saída do e-mail de cartões (2026-11-27, migration 149) ----
const EXIT = { por_motivo: [{ reason: 'sem_tempo', action: 'sair', total: 3 }, { reason: 'sem_tempo', action: 'semanal', total: 2 }, { reason: 'muitos_emails', action: 'sair', total: 1 }, { reason: 'outro', action: 'sair', total: 1 }, { reason: 'inventado', action: 'sair', total: 9 }],
  outros: Array.from({ length: 12 }, (_, i) => ({ texto: i === 0 ? '<b>não abre</b>' : `motivo ${i}`, quando: '2026-11-26T18:46:47+00:00' })), semanal_ativos: 2 };
const ex = run('aovExitReasonsHTML(E)', { E: EXIT });
check('motivos: sem dado (função falhou) = nenhum bloco', run('aovExitReasonsHTML(null)') === '' && run('aovExitReasonsHTML("x")') === '');
check('motivos: vazio mostra a mensagem e os números zerados, sem barras', run('aovExitReasonsHTML({por_motivo:[],outros:[],semanal_ativos:0})').includes('Ninguém respondeu ainda') && !run('aovExitReasonsHTML({por_motivo:[],outros:[],semanal_ativos:0})').includes('p-barra-linha'));
check('motivos: soma sair + semanal por motivo (sem_tempo = 5), ignora motivo desconhecido, total de respostas = 7', ex.includes('5 (71%)') && ex.includes('1 (14%)') && !ex.includes('inventado') && /Respostas<\/span><span class="p-indicador-valor">7</.test(ex), ex.slice(0, 600));
check('motivos: ordem do mais citado para o menos (sem_tempo, depois empate pela ordem da lista)', ex.indexOf('Estou sem tempo') < ex.indexOf('Recebo e-mails demais') && ex.indexOf('Recebo e-mails demais') < ex.indexOf('Outro motivo') && ex.indexOf('Outro motivo') < ex.indexOf('Não é mais do meu interesse'));
check('motivos: mostra quantos escolheram o resumo semanal e quantos estão nele agora', ex.includes('(2 escolheram o resumo semanal)') && /No resumo semanal agora<\/span><span class="p-indicador-valor">2</.test(ex));
check('motivos: texto livre escapado, 10 à vista e o resto em "Ver mais 2"', ex.includes('&lt;b&gt;não abre') && !ex.includes('<b>não abre') && (ex.match(/class="aov-pessoa"/g) || []).length === 12 && ex.includes('Ver mais 2') && ex.includes('26/11'));
check('motivos: nota curta (decisão da dona, 2026-11-28): anônimas, só a semana e o motivo, nunca a conta nem a hora; sem o aviso de "poucas pessoas" nem a frase do Gmail', ex.includes('Respostas anônimas da página') && ex.includes('guardamos só a semana e o motivo, nunca a conta nem a hora.') && !ex.includes('somos poucas pessoas') && !ex.includes('Gmail') && !ex.includes('não dá para saber'));
const bodyEx = run('aovBodyHTML(S, () => true)', { S: ST({ exitSummary: EXIT }) });
check('motivos: o bloco entra na página, depois dos outros blocos e antes da nota de fuso', bodyEx.indexOf('data-aov="saida-motivos"') > bodyEx.indexOf('data-aov="engajamento"') && bodyEx.indexOf('data-aov="saida-motivos"') < bodyEx.indexOf('data-aov="fuso"'));
check('motivos: sem resposta da função, a página não ganha o bloco', !run('aovBodyHTML(S, () => true)', { S: ST({ exitSummary: null }) }).includes('saida-motivos'));

// ---- Fase 2: Precisa de você e saúde das rotinas ----
const ATT = { counts: { reports_unanswered: 12, bank_requests: 0, bank_items_week: 11, bank_items_total: 349, classes_notion: 5, classes_gcal: 3, invites_expired: 0 },
  routines: [
    { key: 'bank_notebooks', source: 'own', state: 'ok', detail: null, last_run: '2026-11-28T04:50:00Z' },
    { key: 'gcal', source: 'own', state: 'error', detail: 'reconnect', last_run: '2026-11-28T15:45:00Z' },
    { key: 'notion', source: 'own', state: 'late', detail: 'late', last_run: '2026-11-20T10:00:00Z' },
    { key: 'notifications', source: 'cron_http', state: 'ok', detail: null, last_run: '2026-11-27T22:00:00Z' },
    { key: 'oauth_purge', source: 'cron_sql', state: 'off', detail: 'disabled', last_run: null },
    { key: 'duo_weekly', source: 'own', state: 'unknown', detail: null, last_run: null },
    { key: 'job', name: '<b>novo-job</b>', source: 'cron_sql', state: 'ok', detail: null, last_run: null }] };
const att = run('aovAttentionHTML(A)', { A: ATT });
check('caixa: título e 4 pendências (convites com 0 não aparecem)', att.includes('Precisa de você') && (att.match(/data-aov-ir="/g) || []).length === 4 && !att.includes('data-aov-ir="students"'));
check('caixa: reports 12, aulas 8 com Notion e Google, itens 11 da semana com 349 no total', att.includes('>12<') && att.includes('>8<') && att.includes('5 do Notion · 3 do Google Agenda') && att.includes('>11<') && att.includes('349 no total'));
check('caixa: cada pendência é botão com destino', att.includes('data-aov-ir="reports"') && att.includes('data-aov-ir="bank"') && att.includes('data-aov-ir="check"'));
check('caixa: zero fica apagado (classe), não some', /aov-pend aov-pend--zero" data-aov-ir="bank"/.test(att));
check('caixa: com pendências não diz "Tudo em dia"', !att.includes('Tudo em dia'));
check('convites vencidos aparecem quando há', run('aovAttentionHTML(B)', { B: Object.assign({}, ATT, { counts: Object.assign({}, ATT.counts, { invites_expired: 2 }) }) }).includes('data-aov-ir="students"'));
const clear = run('aovAttentionHTML(C)', { C: { counts: { reports_unanswered: 0, bank_requests: 0, bank_items_week: 0, bank_items_total: 300, classes_notion: 0, classes_gcal: 0, invites_expired: 0 }, routines: [] } });
check('tudo zerado (o total antigo do Banco não impede): "Tudo em dia ✓"', clear.includes('Tudo em dia ✓'));
const unk = run('aovAttentionHTML(D)', { D: { counts: { reports_unanswered: null, bank_requests: 0, bank_items_week: 0, bank_items_total: 0, classes_notion: 0, classes_gcal: 0, invites_expired: 0 }, routines: [] } });
check('contagem desconhecida aparece "?" e nunca "Tudo em dia"', unk.includes('>?<') && !unk.includes('Tudo em dia'));
check('sem dados: caixa vazia (some)', run('aovAttentionHTML(null)') === '');
check('luzes: ok verde, erro vermelho, atrasada amarela, desligada e sem informação cinza', att.includes('data-estado="ok"') && /p-selo--erro"><span aria-hidden="true">×<\/span> Com erro/.test(att) && /p-selo--aviso"><span aria-hidden="true">!<\/span> Atrasada/.test(att) && att.includes('data-estado="off"') && att.includes('data-estado="unknown"'));
check('luzes: estado em texto (cor nunca é a única pista)', ['Funcionando', 'Com erro', 'Atrasada', 'Desligada', 'Sem informação'].every(x => att.includes(x)));
check('luzes: código do erro traduzido ("precisa religar a conta"), nunca o texto técnico', att.includes('precisa religar a conta') && att.includes('desligada no agendador') && !att.includes('reconnect<'));
check('luzes: nomes das rotinas traduzidos', att.includes('Google Agenda') && att.includes('Banco: leitura dos cadernos') && att.includes('Avisos e push diários'));
check('luzes: job fora do mapa aparece pelo nome, escapado', att.includes('&lt;b&gt;novo-job&lt;/b&gt;') && !att.includes('<b>novo-job'));
check('luzes: horário em Brasília (04:50 UTC = 01:50)', att.includes('última vez 28/11, 01:50') || att.includes('última vez 28/11 01:50'), att.slice(att.indexOf('última vez'), att.indexOf('última vez') + 30));
check('luzes: avisos diários marcados "só a ordem de envio" com a nota explicando', att.includes('(só a ordem de envio)') && att.includes('só dá para ver que a ordem foi enviada'));
const own = run('aovAttentionHTML(E)', { E: { counts: ATT.counts, routines: [{ key: 'notifications', source: 'own', state: 'error', detail: 'some_failed', last_run: '2026-11-28T22:00:30Z' }] } });
check('avisos diários com registro próprio (161): sem a nota "só a ordem de envio", com "a rodada terminou com alguns erros" (P-045: o erro pode não ser de conta)', !own.includes('só a ordem de envio') && !own.includes('só dá para ver') && own.includes('a rodada terminou com alguns erros') && !own.includes('contas deram erro'));
check('P-046: "parada" fala de rodada, serve para as duas rotinas que usam', run('t("admin.overview.att.detail.stuck")') === 'uma rodada ficou parada');
// P-010: nota do filtro Português (só com ele); P-014: o rodapé diz só UTC
// P-010 (autora, 2026-12-04): a nota aparece só para idioma SEM site aberto no registro (hoje nenhum; o pt já abriu)
ctx.LanguageRegistry = { byAppKey: (k) => ({ frances: { enabled: true }, portugues: { enabled: true }, novo: { enabled: false } })[k] || null };
check('P-010: idioma com site aberto (Português hoje) não mostra a nota', !run('aovBodyHTML(S, () => true)', { S: ST({ language: 'portugues' }) }).includes('nota-sem-site'));
check('P-010: idioma sem site aberto mostra a nota com o nome do idioma', run('aovBodyHTML(S, () => true)', { S: ST({ language: 'novo' }) }).includes('data-aov="nota-sem-site"') && run('aovBodyHTML(S, () => true)', { S: ST({ language: 'novo' }) }).includes('o site deste idioma ainda não abriu'));
check('P-010: idioma fora do registro também mostra; "Todos" nunca', run('aovLanguageWithoutSite("xx")') === true && run('aovLanguageWithoutSite("all")') === false);
delete ctx.LanguageRegistry;
check('P-014: rodapé sem "Londres"', !run('t("admin.overview.foot.tz")').includes('Londres') && run('t("admin.overview.foot.tz")').includes('UTC'));
const page2 = run('aovPageHTML(S, () => true)', { S: ST({ attention: ATT }) });
check('página: a caixa fica acima dos filtros', page2.indexOf('data-aov="atencao"') > -1 && page2.indexOf('data-aov="atencao"') < page2.indexOf('data-aov="filtros"'));

// ---- dia da semana (2026-11-29) ----
// 2026-11-02 é segunda. Segundas com 4 e 2 estudando (média 3), terças com 1, o resto 0.
const SW = [{ day: '2026-11-02', active: 4 }, { day: '2026-11-09', active: 2 }, { day: '2026-11-03', active: 1 }, { day: '2026-11-04', active: 0 }];
const ws = run('aovWeekdayStats(X)', { X: SW });
check('dia da semana: começa na segunda e termina no domingo', ws[0].dow === 1 && ws[6].dow === 0, ws.map(r => r.dow));
check('dia da semana: média por dia (segunda = 3, terça = 1; dia sem registro = 0)', ws[0].avg === 3 && ws[0].n === 2 && ws[1].avg === 1 && ws[3].n === 0);
const wh = run('aovWeekdayHTML({series: X}, 30)', { X: SW });
check('dia da semana: 7 barras, nome no idioma do site, segunda com o selo "mais estudo"', (wh.match(/data-aov-dia="/g) || []).length === 7 && wh.includes('Segunda-feira') && /data-aov-dia="1"[^]*?mais estudo/.test(wh) && (wh.match(/mais estudo/g) || []).length === 1);
check('dia da semana: barra da maior média = 100% e texto equivalente para leitor de tela', wh.includes('--v:100%') && wh.includes('aria-label="Segunda-feira: 3 por dia, em média"'));
check('dia da semana: com 7 dias, avisa que cada dia aparece uma vez', run('aovWeekdayHTML({series: X}, 7)', { X: SW }).includes('cada dia da semana aparece uma vez'));
check('dia da semana: sem estudo no período = "Nada neste período"', run('aovWeekdayHTML({series: []}, 30)').includes('Nada neste período'));
check('dia da semana: entra na página depois dos gráficos', (b => b.indexOf('data-aov="dia-semana"') > b.indexOf('data-aov-grafico="cadastros"'))(run('aovBodyHTML(S, () => true)', { S: ST() })));

console.log(`central-de-controle (peças da Visão Geral): ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
