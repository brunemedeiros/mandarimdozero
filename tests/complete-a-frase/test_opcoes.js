// "Complete a frase" (shared/core/licao-exercicios.js, buildExerciseSet): toda pergunta tem 4 opções diferentes entre si
// (sem diferença de maiúscula) e nenhuma opção errada igual à certa; num curso pequeno demais para 3 opções erradas
// diferentes, a pergunta não é montada (revisão diária, PRs #552/#554; 2026-11-28). Roda no site de verdade (navegador).
// Uso: node tests/complete-a-frase/test_opcoes.js
const { abrir } = require('../painel-alunos/harness.js');
let ok = 0, ruim = 0;
const check = (n, c, x) => { if (c) ok++; else { ruim++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x).slice(0, 300) : ''); } };

(async () => {
  for (const lang of ['fr', 'zh']) {
    const h = await abrir({ lang });
    const r = await h.page.evaluate(() => {
      const key = (b) => String(LANG_HOOKS.textOf(b)).trim().toLowerCase();
      // 1) Conteúdo real: 60 montagens de cada unidade com frases.
      const units = UNITS.filter(u => (u.phrases || []).some(p => p.blocks && p.blocks.length >= 2));
      let total = 0; const ruins = [];
      for (const u of units) for (let i = 0; i < 60; i++) {
        for (const ex of buildExerciseSet(u).filter(e => e.format === 'cloze')) {
          total++;
          const ks = ex.options.map(key);
          if (ex.options.length !== 4 || new Set(ks).size !== 4 || ks.filter(k => k === key(ex.correctBlock)).length !== 1) ruins.push({ unit: u.id, ks });
        }
      }
      // 2) Curso de mentira pequeno demais: "Je", "je" e "suis" = só 2 textos diferentes no curso inteiro.
      const f = APP_KEY === 'mandarim' ? 'c' : 'f';
      const bl = (t) => ({ [f]: t, p: t, t });
      const mini = { id: 9001, title: 'mini', vocab: [], phrases: [{ [f]: 'Je suis', t: 'x', blocks: [bl('Je'), bl('suis')] }, { [f]: 'je suis', t: 'x', blocks: [bl('je'), bl('suis')] }] };
      const copia = UNITS.slice(); let clozes = 0, erro = null;
      UNITS.length = 0; UNITS.push(mini);
      try { for (let i = 0; i < 40; i++) clozes += buildExerciseSet(mini).filter(e => e.format === 'cloze').length; } catch (e) { erro = e.message; }
      UNITS.length = 0; copia.forEach(u => UNITS.push(u));
      return { total, ruins: ruins.slice(0, 3), nRuins: ruins.length, clozes, erro, restaurou: UNITS.length === copia.length };
    });
    check(`${lang}: ${r.total} perguntas reais, todas com 4 opções diferentes e só uma igual à certa`, r.total > 50 && r.nRuins === 0, r.ruins);
    check(`${lang}: curso pequeno demais: nenhum "Complete a frase" com menos de 4 opções (não é montado)`, !r.erro && r.clozes === 0 && r.restaurou, r);
    check(`${lang}: sem erro de página`, h.errors.length === 0, h.errors);
    await h.close();
  }
  console.log(`complete-a-frase: ${ok}/${ok + ruim} verificações`);
  process.exit(ruim ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
