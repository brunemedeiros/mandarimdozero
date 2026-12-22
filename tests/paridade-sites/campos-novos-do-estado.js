// Campos do progresso salvo da aluna (serializeState) que NÃO existiam no commit de referência dos testes "antes x depois"
// (test_desafios, test_ditados, test_conjugacao, test_modulos_niveis). Cada campo daqui é uma mudança DE PROPÓSITO, com data e
// motivo, e cada um dos quatro testes precisa tirá-lo da comparação nos dois lados (nunca apagando a comparação).
// Guarda: test_campos_estado.js (falha se aparecer campo novo, ou sumir campo, que não esteja aqui ou que algum teste não neutralize).
// Regra: .claude/rules/testes.md ("Campo novo no progresso salvo da aluna", pedido da autora em 2026-12-12).
//
// Como acrescentar um campo: 1) uma linha abaixo (campo com o caminho, ex.: 'studyGoal.blocker'; data; motivo); 2) a neutralização
// nos quatro testes (molde: plano-entrada-neutro.js, aplicado no `norm`); 3) em `marcas`, um trecho de cada teste que prova a
// neutralização (o guarda confere que o trecho está no arquivo).
const CAMPOS_NOVOS = [
  {
    campo: 'conjGames',
    data: '2026-11-06',
    motivo: 'Jogos da Conjugação, etapa 1 (progresso dos jogos; docs/jogos-reformulacao-plano.md)',
    marcas: {
      test_desafios: 'delete o.conjGames',
      test_ditados: 'delete o.conjGames',
      test_conjugacao: '"conjGames',
      test_modulos_niveis: 'delete o.conjGames',
    },
  },
  {
    campo: 'studyGoal.blocker',
    data: '2026-12-12',
    motivo: 'Plano de estudo na entrada, "o que mais te trava" (decisões da autora 2026-11-28 e 2026-12-04; docs/onboarding-plano-entrada.md)',
    marcas: {
      test_desafios: 'semBlocker(JSON.stringify(v))',
      test_ditados: 'semBlocker(JSON.stringify(v))',
      test_conjugacao: 'semBlocker(JSON.stringify(v))',
      test_modulos_niveis: 'semBlocker(JSON.stringify(v))',
    },
  },
  {
    campo: 'dailyReviewLog',
    data: '2026-12-22',
    motivo: 'Meta do dia com lições + revisão também nas bolinhas da semana e na meta semanal (P-138, decisão da autora 2026-12-22); tirado na mesma semBlocker de plano-entrada-neutro.js',
    marcas: {
      test_desafios: 'semBlocker(JSON.stringify(v))',
      test_ditados: 'semBlocker(JSON.stringify(v))',
      test_conjugacao: 'semBlocker(JSON.stringify(v))',
      test_modulos_niveis: 'semBlocker(JSON.stringify(v))',
    },
  },
];

// Campos que SAÍRAM do progresso salvo desde o commit de referência (mesmo formato, mesma obrigação). Hoje nenhum.
const CAMPOS_REMOVIDOS = [];

module.exports = { CAMPOS_NOVOS, CAMPOS_REMOVIDOS };
