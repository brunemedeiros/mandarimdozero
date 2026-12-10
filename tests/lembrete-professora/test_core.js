// Núcleo do lembrete escolhido pela professora (supabase/functions/admin-send-reminder/core.mjs): e-mail A/B/C em pt e en, nada de
// português no inglês, parágrafos, texto escapado, botão com UTM por site, conferência do pedido, assinatura do link de sair.
// Rodar: node tests/lembrete-professora/test_core.js
const path = require('path');
let passed = 0, failed = 0;
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x).slice(0, 300) : ''); } };

(async () => {
  const C = await import(path.join(__dirname, '../../supabase/functions/admin-send-reminder/core.mjs'));
  const UID = '11111111-2222-3333-4444-555555555555';

  // ---- validateInput ----
  const ok = C.validateInput({ student_id: UID, language: 'frances', subject: ' Ana,\r\n oi 👋 ', body: 'Oi!\r\n\r\nTudo bem?' });
  check('pedido válido', ok.ok, ok);
  check('assunto sem quebra de linha', ok.value && ok.value.subject === 'Ana, oi 👋', ok.value);
  check('assunto sem caractere de controle', C.validateInput({ student_id: UID, language: 'frances', subject: 'a\u0000b\u000bc\u2028d', body: 'x' }).value.subject === 'a b c d');
  check('mensagem com \\n', ok.value && ok.value.body === 'Oi!\n\nTudo bem?', ok.value);
  check('aluna inválida', C.validateInput({ student_id: 'x', language: 'frances', subject: 'a', body: 'b' }).error === 'invalid_student');
  check('Português aceito (175, 2026-12-10)', C.validateInput({ student_id: UID, language: 'portugues', subject: 'a', body: 'b' }).ok === true);
  check('Português: botão leva ao /pt', C.buttonUrl('portugues').startsWith('https://app.profbrune.com.br/pt/?'));
  check('idioma desconhecido recusado', C.validateInput({ student_id: UID, language: 'xx', subject: 'a', body: 'b' }).error === 'invalid_language');
  check('assunto vazio', C.validateInput({ student_id: UID, language: 'frances', subject: '  ', body: 'b' }).error === 'invalid_subject');
  check('assunto longo', C.validateInput({ student_id: UID, language: 'frances', subject: 'x'.repeat(121), body: 'b' }).error === 'invalid_subject');
  check('mensagem vazia', C.validateInput({ student_id: UID, language: 'frances', subject: 'a', body: ' ' }).error === 'invalid_body');
  check('mensagem longa', C.validateInput({ student_id: UID, language: 'frances', subject: 'a', body: 'x'.repeat(2001) }).error === 'invalid_body');
  check('pedido vazio', C.validateInput(null).ok === false);

  // ---- parágrafos ----
  check('parágrafos', JSON.stringify(C.toParagraphs('Oi!\n\n\nLinha 1\nLinha 2  \n\n ')) === JSON.stringify(['Oi!', 'Linha 1\nLinha 2']));

  // ---- e-mail ----
  const unsub = 'https://app.profbrune.com.br/sair-lembretes/?u=' + UID + '&t=abc&l=pt';
  const pt = C.renderReminder({ uiLang: 'pt-BR', language: 'frances', variant: 'B', subject: 'Ana, sinto falta de você no francês', body: 'Oi, Ana! <b>Faz</b> 9 dias.\n\nSeparei uns cartões.', unsubscribeUrl: unsub });
  check('pt: assunto é o da professora', pt.subject === 'Ana, sinto falta de você no francês');
  check('pt: etiqueta Recado da professora', pt.html.includes('Recado da professora'));
  check('pt: botão B Revisar meus cartões', pt.html.includes('Revisar meus cartões'));
  check('pt: botão leva ao fr com UTM', pt.html.includes('https://app.profbrune.com.br/fr/?utm_source=email&amp;utm_medium=email&amp;utm_campaign=lembrete_professora'));
  check('pt: texto escapado', pt.html.includes('&lt;b&gt;Faz&lt;/b&gt;') && !pt.html.includes('<b>Faz</b>'));
  check('pt: 2 parágrafos', (pt.html.match(/<p style="margin:0 0 18px;font-size:16px;line-height:1.65">/g) || []).length === 2);
  check('pt: rodapé em primeira pessoa', pt.html.includes('porque estuda comigo'));
  check('pt: link de sair', pt.html.includes('Parar de receber lembretes por e-mail') && pt.html.includes('sair-lembretes/?u=' + UID));
  check('pt: assinatura com foto', pt.html.includes('brune-email.jpg') && pt.html.includes('Brune, sua professora de idiomas'));
  check('pt: html lang', pt.html.includes('<html lang="pt-BR">'));
  check('pt: texto puro com botão e sair', pt.text.includes('Revisar meus cartões: https://app.profbrune.com.br/fr/?') && pt.text.includes('Parar de receber lembretes por e-mail: ' + unsub));
  check('pt: texto puro sem html', !/<[a-z]/i.test(pt.text.replace('<b>Faz</b>', '')));

  const a = C.renderReminder({ uiLang: 'pt-BR', language: 'mandarim', variant: 'A', subject: 'Bia, passei para dar um oi 👋', body: 'Oi, Bia!' });
  check('A: Voltar a estudar', a.html.includes('Voltar a estudar'));
  check('A: zh no botão', a.html.includes('https://app.profbrune.com.br/zh/?'));
  check('A: título sem emoji', !/👋/.test(a.html.split('<div class="h1"')[1].split('</div>')[0]));
  check('A: assunto mantém emoji', a.subject.includes('👋'));
  check('sem link de sair: sem o texto', !a.html.includes('Parar de receber lembretes'));
  const c = C.renderReminder({ uiLang: 'pt-BR', language: 'frances', variant: 'C', subject: 'Cris, seu francês está te esperando', body: 'Oi!' });
  check('C: Começar a estudar', c.html.includes('Começar a estudar'));

  const en = C.renderReminder({ uiLang: 'en', language: 'frances', variant: 'B', subject: 'Ana, I miss you in French', body: 'Hi, Ana! It has been 9 days.\n\nI set aside some cards for you.', unsubscribeUrl: unsub.replace('l=pt', 'l=en') });
  check('en: etiqueta', en.html.includes('A note from your teacher'));
  check('en: botão', en.html.includes('Review my cards') && en.html.includes('study with me'));
  check('en: html lang', en.html.includes('<html lang="en">'));
  check('en: sair', en.html.includes('Stop reminder emails') && en.text.includes('Stop reminder emails: '));
  // nada de português no e-mail em inglês (moldura inteira; o corpo é da professora)
  const PT_WORDS = /\b(você|professora|Recado|cartões|Voltar|estudar|Parar|receber|Te espero|sua|idiomas|aulas|Configurações|e-mail)\b/i;
  const visible = en.html.replace(/<style[\s\S]*?<\/style>/, '').replace(/<[^>]+>/g, ' ').replace(/https?:\/\/\S+/g, ' ');
  check('en: nenhuma palavra em português na moldura', !PT_WORDS.test(visible), (visible.match(PT_WORDS) || [])[0]);
  check('en: texto puro sem português', !PT_WORDS.test(en.text.replace(/https?:\/\/\S+/g, ' ')), (en.text.match(PT_WORDS) || [])[0]);
  check('idioma desconhecido cai no pt', C.renderReminder({ uiLang: 'xx', language: 'frances', variant: 'A', subject: 'a b', body: 'c' }).html.includes('Recado da professora'));

  // ---- assinatura ----
  const KEY = 'k'.repeat(40);
  const tok = await C.signUnsubscribe(KEY, UID);
  check('assinatura confere', await C.verifyUnsubscribe(KEY, UID, tok));
  check('outra conta não confere', !(await C.verifyUnsubscribe(KEY, '11111111-2222-3333-4444-555555555556', tok)));
  check('chave curta recusada', !(await C.verifyUnsubscribe('curta', UID, tok)));
  check('assinatura errada', !(await C.verifyUnsubscribe(KEY, UID, tok.replace(/.$/, c => (c === '0' ? '1' : '0')))));
  const cardsTok = await (await import(path.join(__dirname, '../../supabase/functions/teacher-cards-digest/core.mjs'))).signUnsubscribe(KEY, UID);
  check('assinatura do e-mail de cartões não serve aqui', !(await C.verifyUnsubscribe(KEY, UID, cardsTok)));

  // ---- resultado do Resend ----
  check('200 = sent', C.outcomeOf({ httpStatus: 200 }) === 'sent');
  check('422 = error', C.outcomeOf({ httpStatus: 422 }) === 'error');
  check('500 = unknown (pode ter saído)', C.outcomeOf({ httpStatus: 500 }) === 'unknown');
  check('503 = unknown', C.outcomeOf({ httpStatus: 503 }) === 'unknown');
  check('409 = unknown', C.outcomeOf({ httpStatus: 409 }) === 'unknown');
  check('429 = error', C.outcomeOf({ httpStatus: 429 }) === 'error');
  check('chave contra duplicado com o projeto', C.idempotencyKey('https://abcxyz.supabase.co', 7) === 'teacher-reminder-abcxyz-7');
  check('chave com endereço ruim não quebra', C.idempotencyKey('x', 3) === 'teacher-reminder-projeto-3');
  check('504 = unknown', C.outcomeOf({ httpStatus: 504 }) === 'unknown');
  check('sem resposta = unknown', C.outcomeOf({ threw: true }) === 'unknown');

  console.log(`Lembrete da professora (núcleo): ${passed}/${passed + failed} verificações — ${failed ? 'FALHOU' : 'OK'}`);
  process.exit(failed ? 1 : 0);
})();
