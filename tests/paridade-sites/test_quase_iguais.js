// Paridade, etapa 5d (docs/historico/30-paridade-quase-iguais.md): prova de equivalência das funções que saíram do
// fr/app.js e do zh/app.js para shared/core/. Roda a mesma sequência (tests/paridade-sites/quase-iguais-harness.js) na
// árvore de REF (main antes da etapa, num worktree temporário) e nesta árvore, nos DOIS sites, com o site em pt-BR
// (sequência inteira) e em inglês (sequência curta), e compara cena a cena: HTML da tela, estado salvo (hash do
// serializeState), XP, contadores do dia, missões, ponteiros da lição e os áudios pedidos (arquivo e velocidade).
// Rodar: node tests/paridade-sites/test_quase_iguais.js   (REF padrão 2e229930; PARIDADE_5D_REF=<commit> para outro;
//        SITES=fr ou SITES=zh para um só)
const { chromium } = require(require.resolve('playwright', { paths: [process.env.NODE_PATH || '/opt/node22/lib/node_modules'] }));
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const H = require('./quase-iguais-harness.js');
const ROOT = path.resolve(__dirname, '..', '..');
const { etapa7 } = require('./etapa7-neutro.js'); // Etapa 7 (2026-10-31): vocabulário aprovado pela dona
const REF = process.env.PARIDADE_5D_REF || '2e229930';
const SITES = (process.env.SITES || 'fr,zh').split(',');
// 1) "Ver resultado" da unidade de gramática depois de um Ponto de verificação com erros (lessonRecapItems sem vocab).
// (A outra correção, a tradução da lacuna da Revisão escapada no fr, não muda nada nas cenas: o conteúdo de teste não
// tem HTML. As duas são conferidas em tests/paridade-sites/test_correcoes_5d.js.)
// Cópia, para a REF, das duas funções novas de shared/core/revisao-cartoes.js (lidas do arquivo de produção, nunca copiadas à mão).
const CORRECAO_CAMPOS_TRILHA = (() => {
  const txt = fs.readFileSync(path.join(ROOT, 'shared/core/revisao-cartoes.js'), 'utf8');
  const ini = txt.indexOf('function setStudyNoteFieldTexts('), fim = txt.indexOf('\n}\n', txt.indexOf('function studyPhraseCardSource('));
  if (ini < 0 || fim < 0) throw new Error('funções do cartão da trilha não encontradas em shared/core/revisao-cartoes.js');
  return txt.slice(ini, fim + 3) + '\n';
})();
const CORRECOES = [
  ['shared/core/exercicios-licao.js', '    .map(i => u.vocab[i])\n', '    .map(i => (u.vocab || [])[i])\n'],
  // Reforço de "Errei" (2026-11-06, caso da Rachel; tests/banco-revisao-limites/): no máximo UM reforço por cartão na sessão (antes o cartão
  // voltava sem fim enquanto sobrassem 3 à frente). Mudança de propósito: a sequência clica "Errei" várias vezes e a árvore nova tem menos cenas.
  ['shared/core/revisao-decks.js', '    if (remaining >= 3) STATE.reviewQueue.push(card);\n',
    '    if (!STATE.reviewRequeued) STATE.reviewRequeued = {};\n    if (remaining >= 3 && !STATE.reviewRequeued[card.id]){ STATE.reviewQueue.push(card); STATE.reviewRequeued[card.id] = true; }\n'],
  ['shared/core/revisao-decks.js', '  STATE.reviewSessionStartedAt = Date.now();\n  STATE.reviewCardState = null;\n  renderReviewView();\n}',
    '  STATE.reviewSessionStartedAt = Date.now();\n  STATE.reviewCardState = null;\n  STATE.reviewRequeued = {};\n  renderReviewView();\n}'],
  // Cartão da trilha no idioma do site (2026-12-19, pedido da dona; tests/i18n/test_content_en.js e test_content_zh_en.js): no site em
  // inglês a Revisão mostrava a tradução em português ("olá / bom dia"), porque refreshStudyCardTexts só atualizava `back_trans`, que a
  // tela não lê mais; agora atualiza também o texto dos Fields da Note (setStudyNoteFieldTexts em shared/core/revisao-cartoes.js).
  // Mudança de propósito nas cenas em inglês da Revisão: o mesmo conserto entra na REF (fr e zh, onde a função ainda morava).
  ...['fr/app.js', 'zh/app.js'].flatMap(arq => [
    [arq, 'function refreshStudyCardTexts(){\n', CORRECAO_CAMPOS_TRILHA + 'function refreshStudyCardTexts(){\n'],
    [arq, '    if (u && c.vocabIdx == null && c.gateVocabIdx != null){ c.unitTitle = studyPhraseCardTitle(u.title); return; }\n',
      '    if (u && c.vocabIdx == null && c.gateVocabIdx != null){ c.unitTitle = studyPhraseCardTitle(u.title); setStudyNoteFieldTexts(c, studyPhraseCardSource(c)); return; }\n'],
    [arq, '    c.back_trans = u.vocab[c.vocabIdx].t;\n    c.unitTitle = u.title;\n',
      '    c.back_trans = u.vocab[c.vocabIdx].t;\n    c.unitTitle = u.title;\n    setStudyNoteFieldTexts(c, u.vocab[c.vocabIdx]);\n'],
  ]),
  // Nome nos cartões da trilha (2026-12-24, pedido da dona; tests/placeholders/test_playwright.js): o cartão "Na frase" da Revisão mostrava
  // "Je m'appelle {nome}." cru, porque applyProfilePlaceholders só trocava o nome em UNITS e a Revisão lê a cópia nos Fields da Note.
  // Mudança de propósito nas cenas desse cartão (pt-BR e en): o mesmo trecho, lido do arquivo de produção, entra na REF.
  ['shared/profile-placeholders.js', '  walkProfilePlaceholders(UNITS, ctx, 0);\n  return ctx;\n',
    (() => { const t = fs.readFileSync(path.join(ROOT, 'shared/profile-placeholders.js'), 'utf8'); const i = t.indexOf('  walkProfilePlaceholders(UNITS, ctx, 0);\n');
      const f = t.indexOf('  return ctx;\n', i); if (i < 0 || f < 0) throw new Error('trecho do nome nos cartões não encontrado'); return t.slice(i, f) + '  return ctx;\n'; })()],
];
let passed = 0, failed = 0;
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? String(typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 900) : ''); } };

// Mudanças de propósito da Etapa 6 (decisões da dona, 2026-10-26; docs/i18n/etapa6-boas-vindas-proposta.md, seção 7), iguais
// nas duas árvores para a comparação provar que o resto não mudou: o último cartão de palavra diz "Continuar →"; o XP usa
// ⭐ (o ⚡ ficou só no Combo); e a janela da sequência (agora depois do Continuar) limpa os avisos "+N XP" da tela, então
// numa cena a árvore nova pode ter a lista de avisos vazia onde a antiga ainda tinha avisos.
const ETAPA6 = (v) => etapa7(PROGRESSO_ORDEM(FAIXA_CONVIDADO(SELOS_PERFIL(v)))).split('Ver o que você aprendeu →').join('Continuar →').split('See what you learned →').join('Continue →')
  .replace(/26a1\.svg(&quot;\);\\?">)⚡/g, '2b50.svg$1⭐')
  // Recomeçar o curso (2026-10-30, migration 123): caixa nova e vazia (hidden) em Configurações > Geral, montada por shared/recomecar-curso.js.
  .replace(/<!-- Recomeçar este curso.*?-->(\\n|\n)\s*<article id=\\?"settings-restart-box\\?"[^>]*><\/article>(\\n|\n)\s*/g, '')
  // Privacidade e cookies (2026-11-16, Fase 3 do GA4, pedido da dona): caixa nova em Configurações > Geral com o botão das Preferências.
  .replace(/<!-- Privacidade e cookies.*?-->(\\n|\n)\s*<article id=\\?"settings-cookies-box\\?"[\s\S]*?<\/article>(\\n|\n)\s*/g, '')
  // Lacuna dos cartões de completar sem os três tracinhos (2026-11-03, pedido da dona: a borda já é o sublinhado): a árvore nova
  // traz só um espaço dentro de <span class="cloze-blank">; a antiga trazia ___. Mesmo resto da cena.
  .replace(/(<span class=\\?"cloze-blank\\?" id=\\?"cloze-blank\\?">)&nbsp;(<\/span>)/g, '$1___$2')
  // Botão "‹ Voltar" dos cartões da professora (2026-11-04, PRs #436/#438; docs/historico/15-auditoria-banco-revisao.md):
  // syncReviewPrevRow cria a linha logo depois de #review-content em toda sessão da Revisão, VAZIA e escondida fora da sessão
  // da professora. Só a linha vazia e hidden sai; com o botão dentro a cena continua diferente.
  .replace(/<div id=\\?"review-prev-row\\?" class=\\?"review-prev-row\\?" hidden=\\?"\\?"><\/div>/g, '')
  // Teclado na Revisão (2026-11-05, decisão da autora; docs/historico/33-teclado-na-revisao.md): número (.kbd-hint) nos botões de nota e nas
  // opções da múltipla escolha, dica "Espaço mostra a resposta" ao lado do "toque para ver a resposta" e etiqueta "Enter" no Continuar.
  // Só esses acréscimos saem; o resto da cena continua igual. O nome da cena traz o texto do botão (com o número no fim).
  .replace(/(<button class=\\?"grade-btn [^>]*>(?:(?!<\/button>).)*?)<span class=\\?"kbd-hint\\?">[1-4]<\/span>/g, '$1')
  .replace(/(<button class=\\?"mc-option[^>]*>(?:(?!<\/button>).)*?)<span class=\\?"kbd-hint\\?">[1-4]<\/span>/g, '$1')
  .replace(/(<button class=\\?"speed-option[^>]*>(?:(?!<\/button>).)*?)<span class=\\?"kbd-hint\\?">[1-4]<\/span>/g, '$1') // Revisão rápida (2026-11-13): número nas 4 opções
  // Exercício de cenário (2026-11-24, decisão da autora): a bolinha própria (.scenario-option-num) saiu e o número vem do quadrado comum (.kbd-hint).
  .replace(/(?:\\n|\n)\s*<span class=\\?"scenario-option-num\\?">\d+<\/span>/g, '')
  .replace(/(<button class=\\?"scenario-option[^>]*>(?:(?!<\/button>)[\s\S])*?)<span class=\\?"kbd-hint\\?">[1-4]<\/span>/g, '$1')
  .replace(/<span class=\\?"hint-touch\\?">([^<]*)<\/span><span class=\\?"hint-kbd\\?">[^<]*<\/span>/g, '$1')
  .replace(/<span class=\\?"key-enter-hint\\?" aria-hidden=\\?"true\\?">Enter<\/span>/g, '')
  .replace(/(\.(?:grade-btn\.grade-\w+|mc-option|speed-option(?:\.\w+)?)\[[^\]]*?)[1-4]\]/g, '$1]')
  .replace(/(\.btn-primary\[Continu(?:ar|e))Enter\]/g, '$1]')
  // Combinar com áudio (2026-11-14): a tela de tamanho ganhou a opção "Com áudio" (só sai a caixa da opção; o resto da cena continua comparado).
  .replace(/(?:\\n|\n)\s*<button type=\\?"button\\?" class=\\?"match-audio-opt\\?"[\s\S]*?<\/button>/g, '')
  // Aviso "esta lição ainda não está no idioma do site" saiu (2026-11-11, decisão da dona): unidade sem tradução nem aparece nem
  // abre. O elemento sai da árvore antiga; o resto da cena continua comparado.
  .replace(/(?:\\n|\n)\s*<p class=(\\*)"lesson-unit-goal\1" id=\1"ud-lang-notice\1"(?: hidden=\1"\1")? style=\1"font-style:\s*italic;\s*opacity:\s*\.8\1">[^<]*<\/p>/g, '')
  // Etapa D, lote 3 (2026-11-08, aprovada pela dona; docs/telas-exercicio-etapa-d-proposta.md, commit 64605f1c): a sessão da Revisão
  // trocou a moldura "← Voltar aos modos" + ⚑ pela barra do topo (progresso, ⚑, ⌨️, ✕). Só a moldura vira um marcador nos dois lados;
  // o cartão e o resto da cena continuam comparados.
  .replace(/ data-review-mode=(\\*)"[a-z]+\1"/g, '')
  .replace(/<div class=(\\*)"activity-focus-bar\1"><button data-i18n=\1"review\.backToModes\1"[\s\S]*?<\/button><\/div>/g, 'MOLDURA_REVISAO')
  .replace(/<div class=(\\*)"lesson-focus-bar activity-lesson-bar\1">[\s\S]*?id=\1"review-back-to-modes\1"[^>]*display:none;[^>]*>[^<]*<\/button>/g, 'MOLDURA_REVISAO')
  .replace(/MOLDURA_REVISAO(?:\\n|\n)\s*/g, 'MOLDURA_REVISAO')
  .replace(/(review-session-wrap(\\*)" style=\2"display:block;\2">)(?:\\n|\n)\s*MOLDURA/g, '$1MOLDURA')
  // Animações (2026-11-25, pedido da dona; docs/historico/38-animacoes.md): o cartão da Revisão ganhou a classe de movimento
  // mov-entrar (cartão novo) ou mov-revelar (resposta). Só a classe sai; o cartão continua comparado.
  .replace(/ mov-(?:entrar|revelar|liberada)(?=\\*")/g, '')
  .replace(/\.mov-(?:entrar|revelar|liberada)(?=[.\[#:\s])/g, '') // e no nome da cena (seletor do elemento clicado)
  // 4ª leva (2026-12-12, aprovada pela autora): cartão revelado ganha "virado" (resposta em destaque) e as classes de chegada da
  // virada/pilha; o palco ganha mov-pilha-palco. Só as classes saem; a cópia (fantasma) sai no harness.
  .replace(/ (?:virado|mov-vira-chega|mov-pilha-chega|mov-pilha-palco)(?=[\s\\"])/g, '')
  .replace(/\.(?:virado|mov-vira-chega|mov-pilha-chega|mov-pilha-palco)(?=[.\[#:\s])/g, '')
  // "Some e sobe" (2026-12-29, aprovado pela autora; docs/historico/38-animacoes.md): o desenho da pergunta guarda a chave dele
  // (data-mov-some) e ganha mov-some-chega por um instante; a cópia que esmaece sai no harness. Só a marca sai; a tela continua comparada.
  .replace(/ data-mov-some=(\\*)"[^"\\]*\1"/g, '')
  .replace(/ mov-some-chega(?=[\s\\"])/g, '')
  .replace(/\.mov-some-chega(?=[.\[#:\s])/g, '')
  // Configurações > Exportar (painel arquivado, escondido) no site em inglês (2026-11-29): o seletor era montado antes de o catálogo
  // en.js e o content.en.js chegarem e ficava em português, ou não, conforme a corrida (a árvore antiga tem o defeito). Agora ele se
  // remonta quando o idioma chega (repaintExportForUiLanguage, shared/anki-export.js). Só o conteúdo do seletor sai; o resto continua comparado.
  .replace(/(<div id=(\\*)"export-deck-select\2">)[\s\S]*?(<\/label>)/g, '$1SELETOR_EXPORTAR$3')
  // Palavra dona do progresso no save (2026-11-11, defeito 1 da varredura; ver também quase-iguais-harness.js): só a árvore nova tem.
  .replace(/,(\\*)"variantWord\1":\1"[^"\\]*\1"/g, '')
  // Cartão desativado da Revisão escreve o motivo no lugar da descrição (decisão da autora, 2026-11-27): nas duas árvores, a descrição
  // e o motivo de cada modo viram o mesmo marcador.
  .replace(/(class=(\\*)"desc\2">)(?:As que você mais erra|Ainda não tem cartões difíceis|The ones you miss most|No hard words yet)</g, '$1DESC_DIFICEIS<')
  .replace(/(class=(\\*)"desc\2">)(?:Contra o relógio|Nenhum cartão para hoje|Against the clock|No cards for today)</g, '$1DESC_RAPIDA<')
  .replace(/(class=(\\*)"desc\2">)(?:Jogo de pares|Precisa de 10 palavras|Pairs game|Needs 10 words)</g, '$1DESC_COMBINAR<')
  // Revisão rápida com um número só, o da fila do jogo, e desativada com 0 (decisão da autora, 2026-12-04): antes eram 3 números
  // copiados da tabela de Decks. Nas duas árvores, o número (ou os 3) e o "disabled" do cartão viram marcadores.
  .replace(/(MODO_RAPIDO<\/div>(?:\\n|\n)\s*)<div class=(\\*)"count[^>]*>[\s\S]*?<\/div>/g, '$1NUMERO_RAPIDA')
  .replace(/(id=(\\*)"mode-card-speed\2) disabled=\2\2/g, '$1');
// Passaporte e selos do Perfil (decisão da autora, 2026-11-24; shared/selos.js): a Visão geral foi redesenhada e a medalha do
// cartão da trilha (Progresso) virou o selo pequeno. Nas duas árvores, o trecho redesenhado vira um marcador; o resto das telas
// continua comparado. O desenho novo é conferido em tests/selos/test_selos_playwright.js.
const SELOS_PERFIL = (v) => {
  const ini = [v.indexOf('<div class=\\"profile-identity profile-hero\\">'), v.indexOf('<section class=\\"pp profile-hero\\"')].filter(i => i >= 0)[0];
  const fim = v.indexOf('id=\\"profile-badges-link\\"');
  if (ini != null && fim > ini) v = v.slice(0, ini) + 'PERFIL-REDESENHADO ' + v.slice(fim);
  return v
    .replace(/(<div class=\\?"track-card[^>]*>)[\s\S]*?(<div class=\\?"track-body\\?">)/g, '$1MEDALHA$2')
    .replace(/ style=\\?"background:var\(--selo-[a-z]+-2\);color:var\(--on-selo-[a-z]+\)\\?"/g, '')
    .replace(/(<div class=\\?"track-showcase)[^>]*>[\s\S]*?(<\/div><\/div>)/g, '$1\\">CLASSICAS$2');
};
// Faixa do modo convidado (conserto de 2026-11-10, pedido da dona): a frase ganhou um <span class="guest-warning-text"> em volta,
// para o "não" em negrito não ganhar o espaço do flex; e "username" virou "nome de usuário". Na comparação, a etiqueta sai das duas árvores; o texto continua comparado.
const FAIXA_CONVIDADO = (v) => v.replace(/<span class=\\?"guest-warning-text\\?">([\s\S]*?)<\/span>(?=(\\n|\n)\s*<button class=\\?"guest-warning-link)/g, '$1')
  .split('perfil salvo (username, bio)').join('perfil salvo (nome de usuário, bio)'); // texto da faixa do Perfil, aprovado pela dona
// Perfil > Progresso (decisão da dona, 2026-10-31): Conquistas saíram de cima dos números e foram para o fim da tela.
// Na árvore antiga, o bloco (título + grade) é movido para o fim; na nova, sai o comentário que explica a ordem.
// Assim a comparação continua provando que números, gráficos e conquistas têm o mesmo conteúdo.
const CONQ_INI = '<div data-i18n=\\"profile.sectionBadges\\"', STATS_INI = '<div class=\\"stat-cards\\"', NL4 = '\\n    ', FIM = '\\n  "}';
const PROGRESSO_ORDEM = (v) => {
  v = v.replace(/<!-- Conquistas no fim[\s\S]*?-->\\n\s*/, '');
  const i = v.indexOf(CONQ_INI), j = v.indexOf(STATS_INI), k = v.lastIndexOf(FIM);
  if (i < 0 || j < 0 || k < 0 || i > j) return v;
  const bloco = v.slice(i, j); // título + grade + quebra de linha antes dos números
  if (!bloco.endsWith(NL4)) return v;
  const resto = v.slice(0, i) + v.slice(j), k2 = resto.lastIndexOf(FIM);
  return resto.slice(0, k2) + NL4 + bloco.slice(0, -NL4.length) + resto.slice(k2);
};
const SEM_TOAST = (v) => v.replace(/\\?"toast\\?":\\?"[^"\\]*\\?"/, 'T');
const TOAST_VAZIO = /\\?"toast\\?":\\?"\\?"/;
const igualEtapa6 = (a, b) => { const x = ETAPA6(a), y = ETAPA6(b); return x === y || (TOAST_VAZIO.test(y) && SEM_TOAST(x) === SEM_TOAST(y)); };

function comparar(rotulo, antes, depois){
  check(`${rotulo}: a sequência rodou (${antes.cenas.length} cenas)`, antes.cenas.length > 100, antes.cenas.length);
  check(`${rotulo}: mesmos erros de página antes e depois`, JSON.stringify(antes.errors) === JSON.stringify(depois.errors), { antes: antes.errors.slice(0, 3), depois: depois.errors.slice(0, 3) });
  check(`${rotulo}: mesmo número de cenas`, antes.cenas.length === depois.cenas.length, [antes.cenas.length, depois.cenas.length]);
  let iguais = 0, mostradas = 0;
  const escondidas = [];
  const n = Math.min(antes.cenas.length, depois.cenas.length);
  for (let i = 0; i < n; i++){
    const a = antes.cenas[i], b = depois.cenas[i];
    if ((a.n === b.n || ETAPA6(a.n) === ETAPA6(b.n)) && (a.v === b.v || igualEtapa6(a.v, b.v))){ iguais++; continue; } // o nome da cena traz o texto do botão clicado
    if (mostradas++ < 3){
      // O trecho mostrado é a diferença que SOBRA depois das neutralizações (ETAPA6 nas duas árvores). Mostrar a primeira
      // diferença crua engana: ela costuma cair numa mudança já aprovada e neutralizada (caso de 2026-11-04: apontava para o
      // nome "Speed Review", e a diferença real era outra, mais adiante).
      const x = ETAPA6(a.v), y = ETAPA6(b.v);
      let j = 0; while (j < x.length && x[j] === y[j]) j++;
      check(`${rotulo}: cena ${i} igual (${a.n})`, false, { depoisNome: b.n, posicao: j, antesNeutro: x.slice(Math.max(0, j - 150), j + 250), depoisNeutro: y.slice(Math.max(0, j - 150), j + 250) });
    } else { failed++; escondidas.push(`${i} (${a.n})`); }
  }
  if (escondidas.length) console.log(`  ${rotulo}: mais ${escondidas.length} cena(s) diferente(s), sem trecho: ${escondidas.join(', ')}`);
  passed += iguais;
  console.log(`  ${rotulo}: ${iguais}/${antes.cenas.length} cenas iguais`);
  return iguais;
}

(async () => {
  let wt = null;
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const resumo = [];
  try {
    wt = fs.mkdtempSync(path.join(os.tmpdir(), 'paridade-5d-'));
    execFileSync('git', ['worktree', 'add', '--detach', '-f', wt, REF], { cwd: ROOT, stdio: 'ignore' });
    // Correções de bug feitas de propósito na etapa (docs/historico/30-paridade-quase-iguais.md): aplicadas também na REF,
    // para a comparação provar que todo o resto continua igual.
    for (const [arq, de, para] of CORRECOES){
      const f = path.join(wt, arq), txt = fs.readFileSync(f, 'utf8');
      if (!txt.includes(de)) throw new Error('correção não aplicável na REF: ' + arq);
      fs.writeFileSync(f, txt.replace(de, para));
    }
    for (const site of SITES){
      for (const [lang, opts] of [['pt-BR', {}], ['en', { maxLicoes: 2, maxRevisao: 40 }]]){
        const antes = await H.sequencia(browser, wt, site, lang, opts);
        const depois = await H.sequencia(browser, ROOT, site, lang, opts);
        const r = `${site} ${lang}`;
        const ig = comparar(r, antes, depois);
        resumo.push(`${r}: ${ig}/${antes.cenas.length}`);
        if (process.env.DUMP) fs.writeFileSync(path.join(process.env.DUMP, `${site}-${lang}.json`), JSON.stringify({ antes, depois }));
      }
    }
  } finally {
    await browser.close();
    if (wt){ try { execFileSync('git', ['worktree', 'remove', '--force', wt], { cwd: ROOT, stdio: 'ignore' }); } catch (e) {} }
  }
  console.log('cenas iguais: ' + resumo.join('; '));
  console.log(`quase iguais (antes x depois): ${passed} passaram, ${failed} falharam`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
