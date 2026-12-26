# 50. Aula gravada na pessoa errada (2026-12-24)

## O que aconteceu
- As aulas da Merel (do Notion) entraram como aulas do Miguel. No Notion o nome estava certo.
- Causa: em `notion_name_links`, o nome dela tinha sido ligado ao Miguel pelo botão "Ligar" (17/12, UTC), quando ela ainda não tinha
  conta nem ficha e por isso não estava no menu. Nenhum defeito de código foi achado; não dá para provar o clique.
- A ligação não aparecia em nenhuma tela, tinha prioridade sobre o nome da conta e o lápis da aula não trocava a pessoa.

## Dados consertados na produção (autorizado)
Ligação, 4 aulas, 4 linhas do Notion e 4 avisos do Mural passaram para a Merel; 4 notificações não lidas do Miguel apagadas.
As outras aulas foram conferidas por hash; a leitura do Notion das 17:07 UTC não desfez nada.

## Prevenção (`187_aula_trocar_aluno_e_nomes_ligados`)
- Staging `20261224173627`, produção `20261224173906`; só cria funções (dados iguais por hash antes e depois). O 186 já estava em uso no Staging.
- **Lápis da aula**: campo "De quem é a aula" (`class_log_set_target`), com confirmação. A linha do Notion fica "ligada à mão".
- **Ligar um nome do Notion** pede confirmação e avisa quando os nomes não se parecem (`notionNamesAlike`; turma não recebe o aviso).
- **Lista "Nomes ligados"** na caixa do Notion: Trocar (`notion_relink_name`, leva as aulas do nome menos as ligadas à mão) e Desfazer
  (`notion_unlink_name`, as aulas ficam).
- Ao mudar de pessoa, o aviso do Mural vai junto, a notificação de quem recebeu por engano some, ninguém é avisado de novo e os
  comentários do aviso são apagados (o site pergunta antes).
- **Onde ficou**: `shared/` (`admin-class-logs.js`, `notion-sync.js`/`.css`), vale para fr, zh e pt. Só da professora, sem Premium.
- **Sem janela de novidades** (decisão da autora); só o artigo `aula-na-pessoa-errada` da Central de Ajuda (pt-BR e en).

## Testes
`tests/aulas-presenca/test_187.sql` 32/32 (e o `run.sh` inteiro), painel-professora 1012/1012 (novo: `COMBO=fr-light` roda um pedaço),
painel-alunos 308/308, aulas 101/101, novidades 116/116, Ajuda 990/990, i18n 2339/2339.
