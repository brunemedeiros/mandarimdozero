# Ideias de onboarding (entrada do site e teste de nivelamento)

Banco de ideias tiradas de vídeos guardados pela dona. Nada aqui está decidido nem implementado; cada item só vira
trabalho com a aprovação dela. Ao decidir algo, registrar a decisão no documento da etapa e marcar aqui "virou X".

## Vídeo Screen_Recording_20261116_031149_Instagram (@gabrielbuzzi, 99 s)

Tema: 5 elementos de um onboarding que converte.

1. **Dor e promessa**: a primeira pergunta é sobre a maior preocupação da pessoa ("O que mais te preocupa?").
2. **Personalização**: perguntas sobre como o app vai funcionar para ela.
3. **Sensação de progresso**: cada resposta gera um retorno ("Semana 27, parabéns!"), e o caminho parece mais leve.
4. **Prova social**: avaliações e resultados de outras pessoas.
5. **Aha moment**: uma demonstração curta ou um plano pronto montado com as respostas.

Onde pode servir no projeto:
- Entrada do site (`index.html`, depois de "Você já sabe algo de francês?"): pergunta da dor e tempo por dia, que liga a
  meta diária que já existe (`shared/wizard.js`, chip "Meta diária" na aba Estudo). **Virou o plano de estudo na entrada**
  (aprovado em 2026-12-04, `docs/onboarding-plano-entrada.md`).
- Teste de nivelamento (mora no Google Apps Script; `teste-de-nivelamento-fr/` e `-pt/` são só a moldura): as 5 etapas
  completas, com o plano pronto no resultado e convite para a aula experimental. Precisa do código do Apps Script.
- E-mail pós-teste (Resend) repetindo as respostas e o plano: exige aviso de privacidade (LGPD) e o documento do advogado.
- Prova social: depoimentos só com autorização por escrito de cada aluno.

Ponto de atenção: num app de idiomas o melhor aha moment é acertar a primeira frase (a lição 1 já faz isso, Etapa 6).
Cada pergunta antes da lição atrasa esse momento, por isso a proposta para o site tem só 2 perguntas.

## Vídeo 030935 (@gabrielbuzzi)

Mesmo criador e tema próximo (a ficha do vídeo 031149 diz que ele repete o item 3 do 030935). A ficha deste vídeo ainda
não foi colada em nenhuma conversa: colar aqui quando estiver à mão.
