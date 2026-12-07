# Resultados das rodadas do revisor de conteúdo

Cada rodada: `montar_lote.js` (partes A e B, um revisor novo para cada parte), `pontuar.js`. "Alarme falso" conta tela corrigida
marcada como problema; parte deles foi, na verdade, erro real ainda não visto (corrigido, e o controle atualizado).

| Rodada | Data | Semente | Erros pegos | Ficha certa | Alarmes em telas corrigidas | O que mudou depois |
|---|---|---|---|---|---|---|
| 1 | 2026-12-07 | 1 | 34 de 37 (92%) | 29 de 35 | 8 de 37 (22%): 3 eram erros reais (decisão 384) | revisor compara a nota com o exercício seguinte, exige contraste anunciado, não acusa escolha da dona |
| 2 | 2026-12-07 | 2 | 34 de 37 (92%) | 32 de 34 | 6 de 37 (16%): 2 eram erros reais (decisão 385), 2 aguardam a dona, 1 é escolha da dona (366), 1 de estilo | revisor confere se cada regra de uma nota tem exercício |

Deixou passar nas duas rodadas: o V ou F de *STP* que repetia o exemplo da nota (`e5-stp-copiado-da-nota`): o revisor entende o V ou F
logo depois da nota como conferência legítima dela. Caso discutível; fica no conjunto.
