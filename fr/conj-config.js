// Conjugação do FRANCÊS: dados + regras do idioma para o motor comum (shared/conjugacao.js).
// Etapa 5a da paridade (docs/historico/27-paridade-conjugacao.md). Carregado depois de conjugation-data.js,
// conj-games.js e shared/conjugacao.js, antes do app.js. O que está aqui é próprio do francês; o resto é do motor.
// Molde para o site de português: um pt/conj-config.js com os dados do português e as regras dele (pronomes,
// tempos, pessoas), sem copiar nada do motor.
(function(){
  // Ordem pedida pela autora (2026-10-13): por modo. Futur proche saiu da
  // prática: é só "aller" no présent + infinitivo, que não muda.
  const TENSES = [
    { key: 'presente',       label: 'Présent' },
    { key: 'passeCompose',   label: 'Passé composé' },
    { key: 'imparfait',      label: 'Imparfait' },
    { key: 'plusQueParfait', label: 'Plus-que-parfait' },
    { key: 'futurSimple',    label: 'Futur simple' },
    { key: 'condPresente',   label: 'Conditionnel présent' },
    { key: 'subjPresente',   label: 'Subjonctif présent' },
    { key: 'imperatif',      label: 'Impératif' }      // só tu / nous / vous
  ];
  const PERSONS = ['je', 'tu', 'il / elle / on', 'nous', 'vous', 'ils / elles'];
  // impératif não tem 1ª/3ª pessoa do singular nem 3ª do plural — só tu/nous/vous
  const IMPERATIF_ACTIVE = [false, true, false, true, true, false];
  // Tempos compostos com être: o banco guarda só o masculino (suis allé,
  // sommes allés). A concordância também vale: allée, allées. A correção
  // mostra "allé(e)" / "allé(e)s"; il/elle/on e vous aceitam as quatro.
  const ETRE_AUX = /^(suis|es|est|sommes|êtes|sont|étais|était|étions|étiez|étaient)$/;

  // Verbos com as DUAS construções (decisões da dona, 2026-12-26): être sem complemento direto, avoir com complemento direto.
  // A prática não tem frase, então as duas valem, cada uma com a sua concordância, e a nota embaixo do tempo (tenseNote)
  // diz quando se usa cada uma. A principal, mostrada no campo em branco, é a que está nos dados (passer: avoir; os outros:
  // être). "tomber" não entra.
  const DUAS_CONSTRUCOES = {
    sortir:    { etre: 'il est sorti',                avoir: 'il a sorti le chien' },
    descendre: { etre: 'il est descendu du bus',      avoir: 'il a descendu les valises' },
    retourner: { etre: 'il est retourné à Paris',     avoir: 'il a retourné la crêpe' },
    rentrer:   { etre: 'il est rentré tard',          avoir: 'il a rentré la voiture' },
    passer:    { etre: 'il est passé à la boulangerie', avoir: 'il a passé un examen' },
  };
  // Qual construção a aluna usou: pelo auxiliar que ela escreveu, em qualquer pessoa ou tempo ("sont passé" é être sem o plural,
  // não "ont passé" com uma letra a mais).
  const USA_ETRE = /^(suis|es|est|sommes|[eê]tes|sont|[eé]tai(s|t|ent)|[eé]tions|[eé]tiez)(?= |$)/i;
  const USA_AVOIR = /^(ai|as|a|avons|avez|ont|avai(s|t|ent)|avions|aviez)(?= |$)/i;
  const TEMPO_DO_AUX = { passeCompose: 'presente', plusQueParfait: 'imparfait' };
  // Particípio com être: concorda com a pessoa (il/elle/on e vous aceitam as quatro).
  function comEtre(head, sg, idx){
    const forms = { m: sg, f: sg + 'e', mp: sg.endsWith('s') ? sg : sg + 's', fp: sg + 'es' };
    const keys = (idx === 2 || idx === 4) ? ['m', 'f', 'mp', 'fp'] : (idx < 2 ? ['m', 'f'] : ['mp', 'fp']);
    const shown = idx === 4 ? `${sg}(e)(s)` : idx < 3 ? `${sg}(e)` : (sg.endsWith('s') ? `${sg}(es)` : `${sg}(e)s`);
    return { display: `${head} ${shown}`, accepted: keys.map(k => `${head} ${forms[k]}`) };
  }
  // Verbos impessoais: o "il" não é uma pessoa, então nada de "elle" nem "on" (il faut, il pleut).
  const IMPESSOAIS = ['falloir', 'pleuvoir'];

  registerConjugation({
    lang: 'fr',
    // Dados (fr/conjugation-data.js; rótulos dos grupos e traduções preenchidos pela camada do curso).
    verbs: CONJUGATION_VERBS,
    groups: CONJUGATION_GROUPS,
    translations: VERB_TRANSLATIONS,
    tenseExamples: typeof CONJ_TENSE_EXAMPLES !== 'undefined' ? CONJ_TENSE_EXAMPLES : null,
    exampleTranslationLang: 'pt-BR',
    tenses: TENSES,
    persons: PERSONS,

    // "je" vira "j'" antes de forma que começa com vogal ou h mudo (j'ai, j'habite) —
    // depende do tempo/verbo, não é fixo, então é calculado a partir da forma esperada.
    personLabel(personIdx, expectedForm, tenseKey, verb){
      if (personIdx === 2 && IMPESSOAIS.includes(verb)) return tenseKey === 'subjPresente' ? "qu'il" : 'il';
      const vowel = /^[aeiouâàäéèêëîïôöûüh]/i.test(expectedForm || '');
      // Subjonctif é ensinado com "que" (que je parle), senão fica igual ao présent.
      if (tenseKey === 'subjPresente'){
        return [vowel ? "que j'" : 'que je', 'que tu', "qu'il / qu'elle / qu'on", 'que nous', 'que vous', "qu'ils / qu'elles"][personIdx];
      }
      if (personIdx !== 0) return PERSONS[personIdx];
      // "je suis sorti" x "j'ai sorti": o pronome depende da construção, então o campo mostra os dois.
      if (tenseKey === 'passeCompose' && DUAS_CONSTRUCOES[verb]) return "je / j'";
      return vowel ? "j'" : 'je';
    },
    activeMask: (tenseKey) => tenseKey === 'imperatif' ? IMPERATIF_ACTIVE : [true,true,true,true,true,true],
    pronounlessTenses: ['imperatif'],

    // "futur proche" não vem do banco de dados — é montado em runtime (aller no présent + infinitivo do verbo).
    forms(verb, tense){
      if (tense === 'futurProche'){
        const allerPresente = CONJUGATION_VERBS['aller'].f.presente;
        return allerPresente.map(form => form ? `${form} ${verb}` : null);
      }
      return CONJUGATION_VERBS[verb].f[tense];
    },
    // Passé composé / plus-que-parfait com être: aceita o feminino e o plural do particípio. Verbo com mais de uma construção
    // devolve também `constructions`, para a correção e o áudio seguirem a que a aluna usou, sem misturar as duas.
    expectedInfo(verb, tenseKey, idx, plain){
      const juntar = list => ({ display: list[0].display, accepted: list.flatMap(c => c.accepted), constructions: list });
      if (!TEMPO_DO_AUX[tenseKey]){
        // s'asseoir tem duas conjugações (m'assieds / m'assois), cada uma sempre com o pronome.
        if (verb !== "s'asseoir" || plain.accepted.length < 2) return plain;
        return Object.assign(juntar(plain.accepted.map(f => ({ display: f, accepted: [f], uses: /asso/.test(f) ? /ass?o/i : /ass?[ieé]/i }))), { display: plain.accepted.join(' / ') });
      }
      const words = plain.display.split(' ');
      const sg = ((CONJUGATION_VERBS[verb].f[tenseKey] || [])[2] || '').split(' ').pop();
      if (words.length < 2 || !sg) return plain;
      if (DUAS_CONSTRUCOES[verb]){
        const aux = v => CONJUGATION_VERBS[v].f[TEMPO_DO_AUX[tenseKey]][idx];
        const etre = Object.assign(comEtre(aux('être'), sg, idx), { uses: USA_ETRE });
        const avoir = { display: `${aux('avoir')} ${sg}`, accepted: [`${aux('avoir')} ${sg}`], uses: USA_AVOIR }; // com avoir não concorda com o sujeito
        return juntar(plain.accepted[0] === avoir.display ? [avoir, etre] : [etre, avoir]);
      }
      // o auxiliar pode vir colado no pronome: t'es, s'est, m'étais (s'asseoir)
      if (!words.slice(0, -1).some(w => ETRE_AUX.test(w.replace(/^[mts]'/, '')))) return plain;
      return comEtre(words.slice(0, -1).join(' '), sg, idx);
    },
    tenseNote(verb, tenseKey){
      const ex = DUAS_CONSTRUCOES[verb];
      return ex && TEMPO_DO_AUX[tenseKey] ? t('fr.conj.auxNote', ex) : '';
    },

    regularGroups: ['g1', 'g2'],
    irregularGroups: ['core', 'g3ir', 'g3re', 'g3oir'],
    topNOptions: [10, 25, 50, 100, 150],
    sessionSizes: [3, 5, 8, 12],
    sessionSize: 8,
    pickMax: 12,

    // Busca: verbo pronominal ("se lever", "s'asseoir") também é achado sem o "se".
    searchStrip: /^(se |s')/,
    searchLangs: { target: 'fr', translation: 'pt' },
    flags: { fr: '🇫🇷', pt: '🇧🇷' },
    flagLabelKeys: { fr: 'fr.conj.sel.langFr', pt: 'fr.conj.sel.langPt' },

    // Família latina: busca sem acento, "quase" = só acento/maiúscula e teclado (shared/core/familias/latina.js, fr/lang-hooks.js).
    accentGroups: () => LANG_HOOKS.familiaLatina.gruposDeAcentos,
    speak: (text, btn) => speakFrench(text, btn),
    games: typeof CONJ_GAMES !== 'undefined' ? CONJ_GAMES : null,
    gamesSoon: typeof CONJ_GAMES_SOON !== 'undefined' ? CONJ_GAMES_SOON : null,
  });
})();
