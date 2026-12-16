# Ligadura "oe"/"ae" = certo em todo o site (fr)

Decisão da autora (2026-12-04): o teclado brasileiro não tem `œ`/`æ`, então digitar `oe`/`ae` conta como **certo**, sem aviso de Quase.

## Onde vale
- Trilha (digitadas): PR #591 (2026-11-30/12-04).
- Revisão (cartões digitados), Acentuação (desafio) e Ditado (sem meio ponto, sem nota de erro leve): PR #626, mesclado em 2026-12-09.
- Com acento faltando junto ("a la soeur" por "à la sœur") segue **Quase**. Letra a mais ("soeurs") segue errado.
- Código: `shared/review-answer-extras.js` (`typedAnswerVerdict`), `shared/core/familias/latina.js` (`resultadoAcentuacao`, `soLigadura` no ditado). Config: `fr/lang-hooks.js`. Regra: `docs/i18n/familia-latina-modulo.md`.

## Conferido no ar
- **2026-12-10, só o código publicado** em app.profbrune.com.br (publicação do GitHub verde): rodei no motor baixado do site `typedAnswerVerdict` (soeur/sœur e Coeur/cœur = ok; "a la soeur" = quase; "soeurs" = errou), `resultadoAcentuacao` (soeur = ok; com acento faltando = partial; soeurs = fail) e `avaliarDitado` (soeur = nota 100, 0 erro leve; soeurs = 75).
- **2026-12-14, telas reais do site publicado em modo visitante** (login simulado, não a conta da autora): Acentuação "ma soeur" = Certo; "ma soeur est la" = Quase (acento); "ma soeurs" = Errado. Ditado "Elle est ma soeur." = 4 de 4, 100%, sem nota; "soeurs" = 3 de 4, 75%.
- **FALTA conferir na conta logada da autora** (Revisão com cartão digitado; Acentuação e Ditado já conferidos em modo visitante): Roteiro: cartão digitado "sœur" respondido "soeur" → Certo; Acentuação "soeur" → Certo; Ditado com "sœur" digitado "soeur" → nota cheia, sem a nota "sœur usa a letra œ".

## Testes
`tests/familia-latina/` (frances 70/70, navegador 26/26, paridade fr 1483871/1483871 com regra autorizada (g)), `fr/scripts/test_answer_validation.js` 179/179, `tests/banco-revisao/test_answer_extras.js` 41/41, `tests/respostas-digitadas/` , `tests/paridade-sites/` (Ditados 807/807, Desafios 2333/2333; a variação "oe" saiu da comparação antes x depois por ser diferença autorizada).
