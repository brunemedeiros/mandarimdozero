# 49. CSS comum: plano concluído (2026-11-24 a 2026-12-22)

Plano: `docs/css-comum/plano.md`. Pedido da autora: tirar dos `index.html` do fr e do zh o CSS que era cópia, para um
conserto feito num site chegar aos outros (e ao `/pt`, que é gerado do fr). Cada etapa foi autorizada por ela, em 1 PR.

## Resultado

| | Antes do plano (commit `698bd3e9`) | Depois da etapa 7 |
|---|---|---|
| CSS escrito dentro de `fr/index.html` | 5.690 linhas | 1.012 linhas |
| CSS escrito dentro de `zh/index.html` | 5.837 linhas | 1.290 linhas |
| Arquivos comuns criados pelo plano em `shared/` | 0 | 24 (3.500 linhas), valendo para fr, zh e pt |
| Trechos iguais fr x zh de 30+ linhas | dezenas | 0 (maior trecho igual hoje: 28 linhas) |

Nada mudou na tela em nenhuma etapa (exceto a junção das bordas do mapa na 6b-2, opção A da autora: imagem igual hoje; a Revisão do módulo do zh, que
ainda não existe porque o zh não tem módulos, vai nascer cinza como a do fr, e não dourada).

## Etapas e arquivos

| Etapa | PR | Arquivos em `shared/` |
|---|---|---|
| 0 Ferramentas (mapa, teste da cascata, capturas) | #502 | nenhum |
| 1 "Cara de jogo" | #575 | `telas-jogo.css` |
| 2a Revisão e Decks | #585 | `revisao-decks.css` |
| 2b Perfil, Configurações e painéis | #628 | `paineis-config.css` |
| 3 Progresso, Meu Perfil, Amigos, Ranking | #656 | `progresso-ranking.css` |
| 4 Perfil público, conta, Admin antigo | #665 | `perfil-conta-admin.css` |
| 5 Meta de estudo e comemorações | #682 | `meta-de-estudo.css`, `comemoracoes.css` |
| 6a Lição | #683 | `licao-dialogo.css`, `licao-acerto-erro.css`, `cartao-imagem-lacunas.css`, `licao-exercicios.css` |
| 6c Fim da lição, Missões, Revisão | #688 | `licao-fim.css`, `missoes-do-dia.css`, `revisao-modos.css`, `revisao-cartao-notas.css` |
| 6b-1 Topo, menus, sino, lateral | #730 | `topo.css`, `abas-bandeiras.css`, `menu-lateral-barra.css`, `entrar-botao-usuario.css`, `menu-sino-reportar.css` |
| 6b-2 Trilha em lista e mapa | #733 | `trilha-unidade.css`, `trilha-mapa.css` |
| 7 Arremate | este PR | `botoes-revisao.css`, `jogo-combinar.css` |

## Etapa 7 (2026-12-22)

- **Saíram** os 2 últimos trechos iguais grandes: botões genéricos, botão de contato do Premium, barra de progresso e
  "nada para revisar" da Revisão (52 linhas, `shared/botoes-revisao.css`) e o jogo Combinar (37 linhas,
  `shared/jogo-combinar.css`), ligados no ponto exato onde estavam (teste da cascata 12/12).
- **Não juntamos arquivos vizinhos** (previsto no plano): só 3 pares ficam lado a lado nos dois sites e são assuntos
  diferentes; juntar dificultaria achar onde mexer, e o ganho de carregamento é desprezível.
- **Sobras curtas ficam**: ~30 trechos iguais de 5 a 28 linhas (~375 linhas) entre regras que só existem num site.
  Separar cada um viraria um arquivo minúsculo.
- **Guarda nova**: `tests/css-comum/test_sem_repeticao.js` falha se aparecer um trecho igual de 30+ linhas no fr e no zh
  (na `main` antes da etapa 7 ele falhava apontando os 2 trechos; depois, passa). Entra sozinho na bateria semanal de
  domingo (que roda todo `tests/<tema>/test_*.js`). `scripts/css-comum-mapa.js` passou a exportar o cálculo (`calcular`).
- **Grátis x Premium**: nada muda. Sem janela de novidades (nada visível muda).

## Como mexer daqui para frente

- CSS de peça usada por mais de um site vai num `.css` de `shared/`, nunca colado nos dois `index.html`.
- Para saber em que arquivo está uma regra: o cabeçalho de cada `.css` de `shared/` diz o assunto e a etapa; a lista por
  tela está em `.claude/rules/frontend-fr-zh.md`.
- Depois de mexer no `fr/index.html`: `python3 scripts/gerar-pt-index.py` e `node scripts/csp-atualizar.js`.
- Mapa dos trechos iguais (qualquer tamanho): `node scripts/css-comum-mapa.js 5`.
