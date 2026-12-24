// E-mail de cartões novos da professora (migration 141): núcleo puro (textos, regra de quem recebe, preferência, link de sair)
// e a categoria nova na tela Configurações > Notificações. Rodar: node tests/email-cartoes-professora/test_core.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '../..');
let passed = 0, failed = 0;
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x) : ''); } };

(async () => {
  const core = await import(path.join(ROOT, 'supabase/functions/teacher-cards-digest/core.mjs'));
  const D = core.decideKind;
  check('novos: cartões novos viram e-mail "novos", mesmo para quem está ativo', D({ newCount: 3 }) === 'novos' && D({ newCount: 1 }) === 'novos');
  check('sem cartões novos: nada (o lembrete para quem some saiu; fica o aviso antigo do notification-cron)', D({ newCount: 0 }) === null && D({ newCount: 0, totalCards: 50, daysSinceActivity: 30 }) === null);

  check('preferência: sem nada salvo = ligado', core.allowsDigest(undefined) === true && core.allowsDigest({}) === true && core.allowsDigest({ estudo: ['email'] }) === true);
  check('preferência: categoria salva com e-mail = ligado', core.allowsDigest({ cartoes_professora: ['email'] }) === true);
  check('preferência: categoria salva sem e-mail (desligou) = desligado', core.allowsDigest({ cartoes_professora: [] }) === false && core.allowsDigest({ cartoes_professora: ['in_app'] }) === false);

  check('primeiro nome', core.firstName('Francielly Rocha') === 'Francielly' && core.firstName('  ') === '' && core.firstName(null) === '');

  const S = 'segredo-de-teste-com-mais-de-24-caracteres';
  const tk = await core.signUnsubscribe(S, 'user-1');
  check('link de sair: assinatura confere', await core.verifyUnsubscribe(S, 'user-1', tk) === true);
  check('link de sair: outra conta, assinatura adulterada e segredo curto recusam', await core.verifyUnsubscribe(S, 'user-2', tk) === false && await core.verifyUnsubscribe(S, 'user-1', tk.slice(0, -1) + (tk.endsWith('0') ? '1' : '0')) === false && await core.verifyUnsubscribe('curto', 'user-1', tk) === false && await core.verifyUnsubscribe(S, 'user-1', '') === false);

  // textos
  const E = (o) => core.renderEmail({ nome: 'Ana', n: 12, unsubscribeUrl: 'https://x.test/sair?u=1&t=2', ...o });
  const pn = E({ lang: 'pt', kind: 'novos' }), en = E({ lang: 'en', kind: 'novos' });
  // Versão 2 (2026-12-24): sem cartão bom para a pergunta, o assunto pergunta quantos a pessoa lembra.
  check('pt novos: assunto e corpo com o número e o nome', pn.subject === 'Quantos desses 12 você ainda lembra?' && pn.text.includes('Oi, Ana!') && pn.html.includes('12 cartões') && pn.html.includes('Cartão 1 de 12'));
  check('singular: assunto e botão no singular, sem P.S.', E({ lang: 'pt', kind: 'novos', n: 1 }).subject === 'Você ainda lembra do que viu na aula?' && E({ lang: 'en', kind: 'novos', n: 1 }).subject === 'Do you still remember what we saw in class?' && E({ lang: 'pt', kind: 'novos', n: 1 }).html.includes('Ver o cartão') && !E({ lang: 'pt', kind: 'novos', n: 1 }).html.includes('P.S.'));
  // Pergunta com um cartão de verdade (assunto e cartão do meio)
  const cards = [
    { language_app_key: 'frances', front: 'marchander', back_trans: 'pechinchar (regatear); negociar', created_at: '2026-12-20T10:00:00Z' },
    { language_app_key: 'frances', front: 'une phrase longue', back_trans: 'uma tradução bem comprida que passa de quarenta letras com folga', created_at: '2026-12-21T10:00:00Z' },
    { language_app_key: 'frances', front: 'x', back_trans: 'com {{c1::lacuna}}', created_at: '2026-12-22T10:00:00Z' },
    { language_app_key: 'portugues', front: 'pechinchar', back_trans: 'to bargain; to haggle', created_at: '2026-12-19T10:00:00Z' },
  ];
  const tpt = core.pickTeaser(cards, 'pt'), ten = core.pickTeaser(cards, 'en');
  check('pergunta: escolhe a tradução curta e limpa no idioma do e-mail', tpt && tpt.word === 'pechinchar' && tpt.langName === 'francês' && ten && ten.word === 'to bargain' && ten.langName === 'Portuguese');
  check('pergunta: nada de português em e-mail em inglês (cartão de francês não vira pergunta en)', core.pickTeaser([cards[0]], 'en') === null && core.pickTeaser([cards[3]], 'pt') === null);
  check('pergunta: sem cartão bom = sem pergunta', core.pickTeaser([cards[1], cards[2]], 'pt') === null && core.pickTeaser([], 'pt') === null && core.pickTeaser(null, 'en') === null);
  const pq = E({ lang: 'pt', kind: 'novos', teaser: tpt }), eq = E({ lang: 'en', kind: 'novos', teaser: ten });
  check('pergunta pt: assunto e cartão com a palavra', pq.subject === 'Você lembra como se diz “pechinchar” em francês?' && pq.html.includes('Como se diz em francês?') && pq.html.includes('Um dos seus 12 cartões') && pq.text.includes('“pechinchar”'));
  check('pergunta en: assunto e cartão em inglês', eq.subject === 'Do you remember how to say “to bargain” in Portuguese?' && eq.html.includes('How do you say it in Portuguese?') && eq.html.includes('One of your 12 cards'));
  check('resumo de domingo ignora a pergunta', !E({ lang: 'pt', kind: 'semanal', teaser: tpt }).subject.includes('pechinchar'));
  check('linha cinza e botão novos', pn.html.includes('>Antes que você esqueça!<') && en.html.includes('>Before you forget!<') && pn.html.includes('Ver o primeiro cartão') && en.html.includes('See the first card') && pn.html.includes('utm_content=v2'));
  check('logo só quando pedido', !pn.html.includes('logo-email.png') && E({ lang: 'pt', kind: 'novos', logo: true }).html.includes('icons/logo-email.png'));
  check('sem nome: cumprimento sem nome', E({ lang: 'pt', kind: 'novos', nome: '' }).text.startsWith('Oi! '));
  const ptWords = /você|cartões|cartão|aulas|professora|Revisão|Saudade|Parar de receber|idiomas/i;
  check('site em inglês: NADA em português (assunto, html e texto)', ![en].some(m => ptWords.test(m.subject) || ptWords.test(m.html.replace(/<style[\s\S]*?<\/style>/, '')) || ptWords.test(m.text)));
  check('textos em português sem "--" e sem "pra"', ![pn].some(m => /--/.test(m.text) || /\bpra\b/i.test(m.text) || /\bpra\b/i.test(m.subject)));
  check('marca do topo no idioma do e-mail (LANGUAGES WITH PROF BRUNE em inglês, IDIOMAS COM PROF BRUNE em português)', en.html.includes('LANGUAGES WITH PROF BRUNE') && !en.html.includes('IDIOMAS COM') && pn.html.includes('IDIOMAS COM PROF BRUNE') && !pn.html.includes('LANGUAGES WITH'));
  check('html: padrão Prof Brune (cartão-postal com selo, botão azul com base de 3px, nada de roxo, 2026-12-17; foto da assinatura, texto de pré-visualização escondido)', pn.html.includes('icons/selo-email.png') && !/3D167B|7E2269|22113f|Anton/i.test(pn.html) && pn.html.includes('background:#2879B3;border-bottom:3px solid #17496B') && pn.html.includes('icons/brune-email.jpg') && pn.html.includes('display:none;max-height:0'));
  check('html: link de sair no rodapé e no texto puro', pn.html.includes('https://x.test/sair?u=1&amp;t=2') && pn.text.includes('https://x.test/sair?u=1&t=2'));
  check('html escapa o nome (sem injeção)', E({ lang: 'pt', kind: 'novos', nome: '<img src=x onerror=1>' }).html.includes('&lt;img src=x onerror=1&gt;') && !E({ lang: 'pt', kind: 'novos', nome: '<img src=x onerror=1>' }).html.includes('<img src=x'));
  check('e-mail de teste leva o prefixo TESTE/TEST', E({ lang: 'pt', kind: 'novos', test: true }).subject.startsWith('TESTE: ') && E({ lang: 'en', kind: 'novos', test: true }).subject.startsWith('TEST: '));

  // Configurações > Notificações: a categoria nova só tem e-mail, ligada por padrão
  const ctx = vm.createContext({ t: k => k, escapeHTML: s => s, document: {}, window: {} });
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'shared/notification-preferences.js'), 'utf8'), ctx);
  const cat = vm.runInContext("NOTIFICATION_PREF_CATEGORIES.find(c => c.id === 'cartoes_professora')", ctx);
  check('Configurações: categoria "cartões da professora" existe, só e-mail', !!cat && cat.emailOnly === true);
  const R = (src, vars) => { Object.entries(vars || {}).forEach(([k, v]) => { ctx['__' + k] = v; }); const v = vm.runInContext(src, ctx); return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); };
  check('Configurações: sem preferência salva aparece ligada (e-mail)', JSON.stringify(R('notifPrefEffectiveChannels({channels:{}}, __c)', { c: cat })) === '["email"]');
  check('Configurações: desligada salva como [] aparece desligada', JSON.stringify(R('notifPrefEffectiveChannels({channels:{cartoes_professora:[]}}, __c)', { c: cat })) === '[]');
  check('Configurações: no sino e no celular não existe (canal ausente), e-mail existe', !!R('notifPrefChannelMissing(__c, "in_app")', { c: cat }) && !!R('notifPrefChannelMissing(__c, "push")', { c: cat }) && !R('notifPrefChannelMissing(__c, "email")', { c: cat }));
  check('Configurações: salvo com sino/push por engano só vale o e-mail', JSON.stringify(R('notifPrefEffectiveChannels({channels:{cartoes_professora:["in_app","push","email"]}}, __c)', { c: cat })) === '["email"]');
  check('domingo: isSunday só para domingo', core.isSunday('2026-11-29') && !core.isSunday('2026-11-30') && !core.isSunday('2026-11-25'));
  const fd = (o) => new URLSearchParams(o);
  const pf = core.parseExitForm;
  check('parseExitForm: sem nada = sair sem motivo (1 clique do Gmail)', JSON.stringify(pf(fd('List-Unsubscribe=One-Click'))) === JSON.stringify({ action: 'sair', reason: null, other: null }));
  check('parseExitForm: semanal com motivo; motivo inválido some; voltar nunca leva motivo; texto só no "outro" e até 200', pf(fd({ a: 'semanal', r: 'sem_tempo' })).reason === 'sem_tempo' && pf(fd({ r: 'xx' })).reason === null && pf(fd({ a: 'voltar', r: 'sem_tempo' })).reason === null && pf(fd({ r: 'outro', o: 'a  b' })).other === 'a b' && pf(fd({ r: 'sem_tempo', o: 'a' })).other === null && pf(fd({ r: 'outro', o: 'z'.repeat(300) })).other.length === 200 && pf(fd({ a: 'apagar' })).action === 'sair');
  const wp = core.renderEmail({ lang: 'pt', kind: 'semanal', nome: 'Ana', n: 3, unsubscribeUrl: 'https://app.profbrune.com.br/sair-cartoes/?u=1' });
  const we = core.renderEmail({ lang: 'en', kind: 'semanal', nome: '', n: 1 });
  check('e-mail semanal pt: assunto, UTM semanal, domingo no texto', wp.subject === 'Seu resumo da semana: 3 cartões novos' && wp.html.includes('utm_campaign=cartoes_semanal') && wp.text.includes('utm_campaign=cartoes_semanal') && /domingo/.test(wp.html));
  check('e-mail semanal en: sem português', we.subject === 'Your weekly summary: 1 new card' && !/você|cartão|Revisão|semana|domingo/i.test(we.html.replace(/<style[\s\S]*?<\/style>/, '').replace(/utm_campaign=\w+/g, '')) && /Sunday/.test(we.html));
  check('allowsWeekly: só com cartoes_professora_semanal ligado no e-mail', core.allowsWeekly({ cartoes_professora_semanal: ['email'] }) && !core.allowsWeekly({ cartoes_professora_semanal: [] }) && !core.allowsWeekly({}) && !core.allowsWeekly(null) && !core.allowsWeekly({ cartoes_professora_semanal: ['in_app'] }));
  console.log(`E-mail de cartões da professora: ${passed}/${passed + failed} verificações${failed ? ' — ' + failed + ' FALHAS' : ' — OK'}`);
  process.exit(failed ? 1 : 0);
})();
