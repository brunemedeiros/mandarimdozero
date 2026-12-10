// Painel de resposta da Revisão: marcação do "Você escreveu" no erro (P-072) e texto-fonte da cor do idioma estudado na
// explicação (P-073). Carrega os arquivos de PRODUÇÃO (shared/core/licao-feedback.js, shared/core/painel-resposta.js,
// shared/review-answer-extras.js) num VM. Rodar: node tests/painel-resposta/test_unit.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..');
let ok = 0, falhou = 0;
const check = (n, c, x) => { if (c) ok++; else { falhou++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x) : ''); } };

function ctx(hooks, appKey){
  const c = { console, LANG_HOOKS: hooks || {}, APP_KEY: appKey || 'frances',
    escapeHTML: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
    acceptedForms: e => String(e == null ? '' : e).split(/\s*\/\s*/).filter(Boolean),
    STUDY_LANG_FOR_APP_KEY: { frances: 'fr', mandarim: 'zh' } };
  c.isStudyLanguageField = (f, k) => f.lang === c.STUDY_LANG_FOR_APP_KEY[k];
  c.globalThis = c; vm.createContext(c);
  ['shared/core/licao-feedback.js', 'shared/core/painel-resposta.js', 'shared/review-answer-extras.js'].forEach(f =>
    vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), c, { filename: f }));
  return c;
}
const vermelhos = html => (html.match(/<span class="conj-x">([^<]*)<\/span>/g) || []).map(s => s.replace(/<[^>]+>/g, ''));

// ---------- P-072: "Você escreveu" no erro ----------
{
  const fr = ctx();
  const h = fr.typedAttemptWordsHTML("J'ai allé au marché.", 'Je suis allée au marché.');
  check('fr: J\'ai e allé em vermelho', JSON.stringify(vermelhos(h)) === JSON.stringify(["J'ai", 'allé']), h);
  check('fr: palavras certas sem marca', /au marché\./.test(h), h);
  const h2 = fr.typedAttemptWordsHTML('allemende', 'allemand / allemande');
  check('fr: duas formas, compara com a mais parecida', vermelhos(h2).length === 1, h2);
  check('fr: vazio devolve vazio', fr.typedAttemptWordsHTML('  ', 'x') === '');
  const h3 = fr.typedAttemptWordsHTML('Je vais', 'Je vais au marché');
  check('fr: falta no fim vira um traço só', (h3.match(/conj-gap/g) || []).length === 1 && !vermelhos(h3).length, h3);
}
{
  // zh com o gancho de verdade (pinyin numerado -> marca de tom, sem pontuação), como em zh/lang-hooks.js
  const zh = ctx({ typedAttemptForm: s => String(s).replace(/ni3/g, 'nǐ').replace(/hao3/g, 'hǎo').replace(/[.,!?;:'"，。！？；：]/g, '').trim() }, 'mandarim');
  const h = zh.typedAttemptWordsHTML('我是学声', '我是学生。');
  check('zh hanzi: só o caractere errado em vermelho', JSON.stringify(vermelhos(h)) === JSON.stringify(['声']), h);
  check('zh hanzi: sem espaço entre caracteres', /我是学<span/.test(h), h);
  const h2 = zh.typedAttemptWordsHTML('我学生', '我是学生');
  check('zh hanzi: caractere que falta vira traço', /我<span class="conj-gap"><\/span>学生/.test(h2), h2);
  const h3 = zh.typedAttemptWordsHTML('ni3 hao3 ma', 'nǐ hǎo');
  check('zh pinyin numerado: sílabas certas não ficam vermelhas', JSON.stringify(vermelhos(h3)) === JSON.stringify(['ma']), h3);
  check('zh pinyin numerado: aparece com marca de tom', /nǐ hǎo/.test(h3), h3);
  const h4 = zh.typedAttemptWordsHTML('我叫 Ana，我是巴西人', '我叫 Ana，我是巴西人。');
  check('zh misto (P-104): nada vermelho quando está certo', !vermelhos(h4).length, h4);
  check('zh misto (P-104): "Ana" separado do "叫"', /叫 Ana/.test(h4), h4);
  const h5 = zh.typedAttemptWordsHTML('我叫 Ane，我是巴西人', '我叫 Ana，我是巴西人。');
  check('zh misto (P-104): só o nome errado em vermelho', JSON.stringify(vermelhos(h5)) === JSON.stringify(['Ane，']) || JSON.stringify(vermelhos(h5)) === JSON.stringify(['Ane']), h5);
}

// ---------- P-073: a cor automática só vem do idioma estudado ----------
{
  const fr = ctx();
  const promptPt = { lang: 'pt-BR', text: 'Eu fui ao mercado.' }, respFr = { lang: 'fr', text: 'Je suis allée au marché.' };
  check('fonte = só o campo em francês (cartão normal)', fr.reviewPanelFonte(respFr, promptPt) === 'Je suis allée au marché.');
  check('fonte = só o campo em francês (cartão invertido)', fr.reviewPanelFonte({ lang: 'pt-BR', text: 'mercado' }, { lang: 'fr', text: 'marché' }) === 'marché');
  check('fonte vazia sem campo do idioma estudado', fr.reviewPanelFonte({ lang: 'pt-BR', text: 'mercado' }, null) === '');
  const zhc = ctx({}, 'mandarim');
  check('P-105: campo de pinyin do chinês conta para a cor', zhc.reviewPanelFonte({ lang: 'zh-pinyin', text: 'xuésheng' }, { lang: 'pt-BR', text: 'estudante' }) === 'xuésheng');
  check('P-105: pinyin do chinês não conta no site de francês', fr.reviewPanelFonte({ lang: 'zh-pinyin', text: 'xuésheng' }) === '');
  const nota = 'Fui ao mercado: com être, use allée.';
  const marcado = fr.painelRespostaMarcarAuto(nota, fr.reviewPanelFonte(respFr, promptPt));
  check('português da explicação não fica colorido', !/\{mercado\}/.test(marcado), marcado);
  check('francês da explicação fica colorido', /\{allée\}/.test(marcado), marcado);
  // painel inteiro: cartão da professora invertido (prompt em francês, resposta em português)
  fr.t = k => k; fr.audioBtnHTML = () => '';
  fr.painelRespostaHTML = fr.painelRespostaHTML || (() => '');
  const card = { origin: 'teacher', teacherNote: 'Mercado em francês é marché.' };
  const html = fr.reviewAnswerPanelHTML(card, { estado: 'certo', frase: 'mercado', fonte: fr.reviewPanelFonte({ lang: 'pt-BR', text: 'mercado' }, { lang: 'fr', text: 'marché' }) });
  check('painel: só "marché" ganha a cor do francês', /pr-fr[^>]*>marché/.test(html) && !/pr-fr[^>]*>Mercado/.test(html), html.slice(0, 400));
}

console.log(`painel-resposta (unit): ${ok}/${ok + falhou}`);
process.exit(falhou ? 1 : 0);
