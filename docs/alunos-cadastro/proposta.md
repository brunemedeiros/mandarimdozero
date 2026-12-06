# Cadastro de alunos na aba Alunos (proposta, 2026-12-06)

Pedido da autora (2026-12-06): "para cadastrar um aluno eu preciso ir para Cartões ao invés de Alunos. O Banco de revisão
não deveria ser o local em que adiciono um aluno, deve ser o local em que adiciono/edito/removo/aprovo os cartões deles".
O Micho (Miguel Cabral Alcocer) será o primeiro aluno cadastrado pelo painel novo.

## Levantamento (como é hoje)

- **Aba Alunos** (`shared/admin-students.js`, `shared/teacher-students-ui.js`): só quem tem conta e vínculo ativo
  (`teacher_students`): quadro (Em dia, Atenção, Parado) e ficha; "Convidar aluno" (`shared/teacher-invites.js`): busca por @,
  link de convite ÚNICO por idioma (`teacher_invite_codes`, um por professora e idioma) e convites pendentes.
- **Banco de Revisão** (`shared/review-bank.js`): a ficha do aluno (`review_bank_students`) com nome, idioma, língua das explicações,
  situação (ativo/arquivado), atualização automática, datas das aulas, caderno, nomes na agenda, última leitura, ligar à conta ou
  à turma, apagar e juntar fichas. É essa ficha que o Google Agenda, o Notion, a rotina da madrugada e as aulas de ex-alunos (138) usam.
- **Produção (2026-12-06)**: 15 alunos com conta e vínculo ativo, dos quais 8 não têm ficha no Banco; 17 fichas ativas sem conta
  (Micho ainda não tem); 1 ficha de turma ("Sandra e Eduardo"); 6 fichas arquivadas (ex-alunos).
- Hoje, ligar a conta à ficha é um passo à mão no Banco (Editar aluno > escolher a conta), depois que o aluno aceita o convite.

## Proposta (prévia em `docs/alunos-cadastro/previa.html`)

1. **Aba Alunos com três abas internas**: "Com conta" (o quadro de hoje, sem mudança), "Ainda sem conta" (fichas ativas sem conta:
   nome, curso, nomes na agenda, aulas esperando a conta, Convidar, Editar) e "Ex-alunos" (fichas arquivadas e vínculos removidos).
2. **"+ Novo aluno"** (janela): nome, idioma, língua das explicações, nomes na agenda; "Mais opções" com caderno e atualização
   automática. Botões "Salvar e convidar" e "Só salvar". É a mesma ficha de hoje (nenhum dado muda de lugar).
3. **Convite só daquele aluno**: o link sai da ficha. Quando ele aceita, a conta se liga sozinha à ficha (sem o passo do Banco) e
   as aulas guardadas do Google Agenda e do Notion entram em "Aulas registradas". O link geral por idioma continua existindo.
4. **Editar, arquivar, reativar, apagar e juntar fichas** passam para a aba Alunos.
5. **Banco de Revisão só com cartões**: some "+ Novo aluno" e "Editar aluno"; ficam itens, aprovar, cortar, editar, Récap,
   Modo aula e Desempenho, com o mesmo seletor de aluno.
6. **Janela de novidades** (regra `.claude/rules/novidades.md`) para a professora + artigo na Central de Ajuda (pt-BR e en),
   com prévia antes de publicar.

Grátis x Premium: tudo grátis (painel da professora).

## Decisões pedidas à autora

- **D1. Alunos com conta sem ficha (8 hoje)**: (A, recomendada) a ficha nasce sozinha na primeira vez em que você abre "Editar"
  daquele aluno (nada muda em massa); (B) criar as 8 fichas de uma vez agora.
- **D2. Remover o vínculo de um aluno com conta**: (A, recomendada) a ficha dele vai junto para "Ex-alunos" (arquivada), com os
  cartões e aulas guardados; (B) só remove o vínculo e a ficha fica como está.

## Etapas (cada uma com teste; publicação só com "pode publicar")

- E1. Banco: convite ligado à ficha (`teacher_invite_codes.bank_student_id`, `accept_invite_code` liga a conta à ficha e relê os
  eventos/linhas que esperavam); RPC da lista "Ainda sem conta" com a contagem das aulas esperando.
- E2. Aba Alunos: abas internas, "Novo aluno", "Editar", "Convidar", ex-alunos.
- E3. Banco de Revisão sem formulário de aluno.
- E4. Janela de novidades + artigo da Ajuda (prévia antes).
- Teste real: cadastrar o Micho pelo painel novo e conferir os eventos e as linhas do Notion dele.
