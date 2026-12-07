# Aprendizados do módulo 1 (francês A1, "Apresentar-se")

Escrito em 2026-12-07, depois da aprovação da unidade 8 (decisão 380), a pedido da dona, antes de começar o módulo 2.
Base: decisões 1 a 380 do `12-decisoes-apos-maquete-m1.md`, com foco nas 300 a 380 (formato "lição curta" e unidades 1 a 8).
O número entre parênteses é a decisão do `12` onde está o detalhe.

## 1. Para que serve e como usar

Este documento conta **como** o módulo 1 foi feito e o que aprendemos, para quem vai fazer o módulo 2 (agente ou pessoa) sem reler o
histórico. Não substitui os outros; aponta para eles.

| Documento | O que é | Use para |
|---|---|---|
| `12-decisoes-apos-maquete-m1.md` | Diário cronológico (o quê e o porquê de cada decisão). Muitas decisões antigas foram desfeitas depois | Ver o detalhe de uma decisão citada aqui. Nunca como lista de regras |
| `15-regras-do-curriculo.md` | Regras vigentes (1 a 18; a 17 é a lição curta, a 18 é a voz) | Desenhar e escrever |
| `checklist-verificacao-licao-curta.md` | Lista do revisor (12 itens) | A verificação independente de cada unidade (374) |
| `fr/scripts/curriculo_licao_curta.js` (`conferirTelas`) e o `validar.js` de cada unidade | O que o código já barra | Rodar sempre; o que ele barra não precisa de leitura humana |
| `docs/voz-da-professora.md` | Como a Prof. Brune fala, limites de tamanho | Todo texto que fala com o aluno |
| `docs/guia-do-desenvolvedor.md`, seção "Lição curta" | Onde fica cada coisa (rascunho, maquete, validadores) e como testar | Mexer em rascunho, dado ou script |
| **este** | Síntese: aprovação, julgamento caso a caso, contradições, erros, processo, pendências | Ler inteiro antes de começar um módulo |

- **Em conflito entre documentos, vale a decisão mais recente do `12`**; conserte o documento atrasado (ver seção 8, "Ambíguo").
- **Quando atualizar**: ao fim de cada módulo (acrescentar o que o módulo ensinou, corrigir as tabelas) e sempre que uma decisão nova mudar
  um aprendizado daqui (troque a linha e cite o número). Não copie decisões inteiras: uma linha, com o número.

## 2. Quando precisa da aprovação da dona e quando dá para seguir sem ela

Desde a unidade 5 o trabalho foi em **piloto automático** (367): o agente desenha, valida, verifica e entrega a unidade inteira; a dona
comenta e aprova. Nada passa para a próxima unidade sem a aprovação da anterior (310).

| Situação | Precisa aprovar? | Como fazer |
|---|---|---|
| Unidade desenhada (lições, cartões, notas, telas, diálogos) | **Sim, cada unidade** (329, 357, 364, 367, 372, 375, 378, 380) | Entregar com a maquete publicada e terminar a decisão com "Aguarda a dona". Ela comenta na maquete ou no chat |
| Começar a próxima unidade depois de uma aprovação | Não (367, 372, 375, 378: "segue a unidade N no piloto automático") | Usar as decisões anteriores como modelo |
| Mudar o mapa congelado: mover cartões, unidades ou frases entre unidades ou módulos, unidade nova, ordem dos módulos | **Sim** (235, 259) | Pedido de mudança com contexto e `auditor-curricular` rodando (regra 11). Ex.: *A1-9* para o módulo 1 (328), ordem dos módulos 1 e 2 (334, 335), 11 a 19 na unidade 5 (371) |
| Cartão novo fora do mapa | Sim, como proposta no rascunho, com o motivo | Ex.: *moi, c'est…* e *ne… pas* (327), *enchanté / enchantée* (330), *la langue, étudier, un peu* (359, aceitos com a unidade em 364) |
| Exceção a regra: lição com mais de 5 cartões (`cartoes_aceitos`), expressão fixa antes do cartão, conjunto fechado acima do aviso | **Sim, caso a caso** (171, 176, 232: "entrada nova só com o OK da dona") | Registrar no dado (`mapa.json` ou `excecoes.json`) com o número da decisão. Ex.: 6 cartões (326, 329), 10 (369), 9 (371) |
| Dividir ou não uma lição ou unidade grande | **Pergunte**, com a alternativa escrita | Ela não dividiu nas três vezes (347, 363, 372) |
| Nome de unidade | **Sim** | Proponha; ela escolhe (332, 365). Nome de lição pela função vai no rascunho e é aprovado com a unidade (368, 376) |
| Nota cultural ou de realidade de confiança **média ou baixa**, ou com fonte "a dona" | **Sim, ela revisa o texto** | Declarar a confiança no chat. A nota do feminino das profissões (média) foi corrigida por ela (376, 377) |
| Nota de confiança alta | Vai no rascunho; aprovada com a unidade | Confiança declarada mesmo assim (o texto das 9 notas da unidade 1 foi aprovado em bloco, 315) |
| Fenômeno de som ensinado pelo áudio (entonação, ligação) | **Sim, o ouvido da dona** | Action "Áudio TTS" (`laboratorio-fr-entonacao`, `laboratorio-fr-ligacao`) antes de fechar (365 e 366; 368 e 369) |
| Trocar exercício de unidade **já aprovada** | **Sim** | Listar antes e depois. Os exercícios que entregavam a resposta (unidades 1 a 4) foram trocados com a aprovação dela (374) |
| Corrigir erro factual numa unidade já aprovada (pronúncia explicada errada, exemplo errado) | Não ficou claro | Em 374 os 16 achados das notas das unidades 1 a 6 foram aplicados e relatados; só a troca de exercícios pediu aprovação. Na dúvida, relate antes de aplicar |
| Achados da verificação independente da unidade em andamento | Não | Aplicar e relatar o que ficou de fora e por quê (368: 20; 373: 14; 376: 12 de 13; 379: 11) |
| Regra nova no validador para um erro não voltar | Não | Junto com a correção, com teste (370, 374, 375, 377, 380) |
| Escolhas de texto dentro das regras: personagens, cena, nome neutro no "sua vez", distratores, ordem das telas | Não; aceitas com a unidade | *Sam* (356), Camille e Rafael (368), Sr. Moreau e Sra. Lima (376) |
| Expressão fixa local decidida no piloto automático | Aceita com a unidade | *fais, faites, dans, vie* só na unidade 7 (376, aprovada em 378) |
| Componente visual compartilhado (painel de resposta) | Sim, e já foi decidido | Usar o painel único; nada de painel novo (375) |
| Vivência pessoal da professora | **Só a dona escreve** | Nunca inventar (350) |
| Tradução para o inglês | **Só depois da aprovação** (81) | Os 8 rascunhos do módulo 1 estão com `en: null` |
| Qualquer coisa no site: `fr/content.js`, código do app, banco, Desafios publicados | **Sim, autorização própria** (259, 266, 273) | Desafios só "marcados para arquivar", nada mexido no banco (316); nunca mover cartão para Desafio, que é Premium (281) |
| Ler dados de produção | **Sim, e só contagens agregadas** | 284 (alunos no meio da unidade 1), 297 (medianas de tempo); questão de LGPD (295) |
| O que acontece com o progresso de quem já estudou | **Sim** | Hoje: quem concluiu continua concluído e recebe os cartões novos direto na Revisão (315, 325 D1, 330 item 4) |
| Texto publicado em português que muda | **Sim** | `DELIBERATE_PT_CHANGES`, na implementação (42, 47) |

**Sinais de que deveria ter perguntado ou conferido melhor** (detalhe na seção 6): a estrutura de lições da unidade 5 refeita pela dona
(368 → 369); a unidade 5 pulando de 10 para 21 (369 → 371); a afirmação "o id de lição não carrega progresso", feita sem olhar o código e
desmentida por ele (282 → 284); mensagem da dona com posição que contradizia o mapa (*voir* "A2 M9.1", 197 e 210; *pourquoi* "M9.4", 202):
aplicar a leitura coerente e **pedir confirmação**, citando o nome do módulo e da unidade (221). Quando a leitura de um pedido muda o mapa,
registrar a leitura (371: "outra lição de 10 a 20" foi lida como a lição seguinte).

## 3. Regras firmes (só a remissão)

- Formal e informal juntos; par em duas telas: `15` regras 1 e 17 (360, 361).
- Unidade por função comunicativa; gramática com título "Gramática: …" e nome gramatical: `15` regras 2, 10 e 17 (365).
- Toda nota tem gatilho; nota não carrega o conteúdo da função: `15` regra 4 (326, 287).
- Notas grátis, gramática Premium, versão grátis antes: `15` regra 12 (285: basta uma menção breve; ver seção 8).
- De 3 a 5 cartões por lição; aviso acima de ~18 por unidade: `15` regra 13 (319).
- Uma palavra, um cartão: `15` regra 14.
- Só palavras vistas em exercício, diálogo, ditado e Desafio; "Na frase" pode trazer palavra nova com tradução: `15` regra 11 (211, 226, 253, 358).
- Lição curta (todas as telas, diálogos, gramática): `15` regra 17. Voz da professora e limites: `15` regra 18 e `docs/voz-da-professora.md`.
- Pronúncia: lição só com conteúdo suficiente; dois sons comparados = dois áudios; sem IPA para o aluno: `15` regras 6, 7 e 8.
- Conteúdo nasce traduzido, mas só depois de aprovado: 80, 81.

**O que o código barra** (`conferirTelas`, `validar.js`, `curriculo_mapa.js`, `curriculo_tamanho_textos.js`, `curriculo_palavras_vistas.js`):
rótulo "Pergunta" (361); item novo sem exercício depois, e nota não conta como exercício (362); nota antes do gatilho (regra 4); explicação de
gramática sem exercício logo depois (365); linha de tamanho na abertura (370); texto de erro que repete o título do painel (375); "Monte a
frase" com *tu* e *vous* sem o registro na tradução (377); exemplo sem rótulo ou rótulo sem exemplo nas notas com rótulos (380); nota de
conjugação sem exemplo para cada forma de `formas`, ou exemplo sem nenhuma delas (374); resposta certa sempre na mesma posição (368);
"Complete" sem alternar grafia e outra palavra (342); peças do "Monte a frase" e falas do "Coloque na ordem" na ordem certa (363);
"Relacione" com par na mesma linha (369); par sem forma 0/1, tradução e registro (360); as 10 etapas do diálogo fora da ordem (355);
palavra não vista; texto longo demais (352); cartões por lição (319).

**O que é leitura humana** (o `checklist`): exemplo que ilustra outra regra quando a nota não declara `formas`; pronúncia explicada certa e
coerente; uma só resposta defensável e distratores de fato errados; forma ou regra ainda não ensinada (o validador vê palavras, não regras);
frases neutras em gênero quando o aluno fala; painel sem "tradução ao pé da letra" falsa; exemplo que entrega a resposta do exercício
seguinte; francês correto e tradução natural; voz. Fora do checklist, mas já deu erro: coerência entre o diálogo e o "sua vez" (376).

## 4. Caso a caso (julgamento, não regra)

### Dividir ou não uma lição ou unidade grande
- A dona **não divide por número de telas**: lição 3 da unidade 1 com 5 cartões (347), lição 2 da unidade 3 com 30 telas (363), "Contar
  de 11 a 20" com 23 telas (372). Lições de 19 a 25 telas foram aceitas (357, 364).
- Divide quando há **duas funções** (o aviso de ~18 cartões existe para isso, 319) ou quando o conteúdo **pula uma etapa** (371).
- Conjunto fechado (números) pode ter 9 ou 10 cartões numa lição, com `cartoes_aceitos` (369, 371).
- Diálogos: **uma lição por diálogo**, um informal e um formal no fim da unidade (355).
- Pergunte sempre com a alternativa escrita (347: "Agradecer e pedir por favor" + "Pedir desculpa ou licença").

### Nota em tela própria x explicação no painel
Critério da dona (339, 347):
- **Painel**: cabe em uma ou duas frases e explica o cartão que acabou de aparecer.
- **Nota**: traz formas que **não são cartões**, conjugação, sistematização, quadro, história ou cultura com mais de uma ideia.

| Vira painel | Continua nota |
|---|---|
| "Bonjour ou Bonsoir?", em três painéis (339) | "Madame, monsieur e mademoiselle" (tem a história de 2012, 339) |
| "Ça va pode ser pergunta ou resposta" (344) | "Como responder" (traz *très bien, pas mal, bof*, 344) |
| "Salut também pode ser tchau" (348) | "À plus" (traz *à plus* e *A+*, 348) |
| "où vai para o fim" (359) | "O feminino das nacionalidades" (359) |
| N08 "por que *ai*" (368) | N10 *T'as quel âge ?* (três formas para comparar, 368, 369) |

### Lição única de gramática x mais lições
- **Lição única quando a gramática cabe** (365): sem cartões, sem diálogo, sem Revisão da unidade; "decidir caso a caso quando vale separar".
- No módulo 1 as três gramáticas ficaram em lição única: unidade 4 (24 telas), 6 (20), 8 (23). Estrutura: explicação, exercícios, próxima
  explicação; recapitulação; reconhecer, relacionar, transformar (365, 373, 379).
- Inversão só para reconhecer, mas com "Monte a frase" a partir dela (365). Ver o teto antigo de telas na seção 8.

### Quando um exemplo pode trazer contraste
- Só quando **o texto da nota anuncia o contraste** e a dona pediu (checklist 1).
- Certos: *Tu es français ?* x *Il est français* ("*es* e *est* soam igual", pedido dela, 374); *ils ont* x *ils sont* **só no tópico de som** (374);
  a nota da inversão anuncia *Vous parlez anglais ?* x *Parlez-vous anglais ?* (374).
- Errado: *Ils sont de Paris* como exemplo de "*Avoir* no plural" (374).

### Quantos exemplos numa nota
- Há tensão entre "menos exemplos com áudio, uma informação por tela" (366) e "cada forma citada tem frase de exemplo" (374).
- Saída prática: **cite só as formas que vai exemplificar**; nota de conjugação declara `formas` e o validador confere.
- Referência da dona em gramática: entonação, só o par afirmação x pergunta; *est-ce que*, *tu*, *vous* e *est-ce qu'elle*; inversão, a mesma
  pergunta com entonação e com inversão (366).

### Exceções nomeadas
- `cartoes_aceitos`: lista que não se separa (nacionalidades com 6, 326 e 329; números com 10 e 9, 369 e 371).
- Expressão fixa ou de uso comum antes do cartão: só quando o aluno entende o bloco pela tradução e a palavra não é o foco (171, 176, 180,
  188; *fais, faites, dans, vie* na unidade 7, 376). Palavra solta continua sendo trocada.
- `rotulos_parciais`: quando só parte dos exemplos leva rótulo, com o motivo escrito (unidade 1, *Pardon* e *Désolé*, 380).
- Fórmulas de diálogo sem cartão (250). Exceção sempre em dado, com o número da decisão (232).

### Qual forma vira cartão e qual fica na nota
- A forma da **função** vira cartão; variantes ficam na nota (287).
- *tu vas bien ? / vous allez bien ?* é cartão; *comment vas-tu ? / comment allez-vous ?* foi para a nota "Como perguntar 'tudo bem?'" (313).
- Prioridade para **a fala**, formal e informal, sem deixar de mostrar o mais comum na escrita (369, item 4: *Quel âge as-tu ?* fica como par).
- Pergunta e resposta da função são cartões (338). Cartão só de reconhecimento quando a forma é gramática Premium (*ne… pas*, 330).

### Reaproveitar id de lição publicada
- **Reaproveitar o id onde a função da lição continua**; id novo só para lição nova; não aposentar sem necessidade (284). Motivo: o progresso
  guarda o `lessonId`; se o id some, o aluno volta para a 1ª lição com palavra ainda não liberada.
- Ex.: `contar-ate-vinte` ficou para "Contar de 11 a 20" (no dado; ver seção 5). Diálogos novos ganharam ids novos (355).
- Cartão que vira par mantém a chave (48, 326). Falas publicadas que saem do diálogo: chave para os aposentados ou frase da unidade (320).

### Mover conteúdo entre unidades
- O conteúdo vai para onde está a **função** e o **gatilho**: nacionalidade e moradia fazem parte da apresentação (328); "eu" no módulo 1,
  "os outros" no módulo 2 (334); gramática logo depois do gatilho (335); *être* com nacionalidade e profissão, *avoir* com idade (337).
- Não pular etapas (371). Frase "Na frase" acompanha o cartão que ilustra (211). *il a / elle a* saíram da unidade 5 porque são da unidade
  de terceiros (368).
- Sempre pedido de mudança + `auditor-curricular` (regra 11).

### Nome comunicativo x gramatical
- Unidade de vocabulário e lição: **pela função** ("Dizer a idade: de 1 a 29", "Conversar com um amigo", "Dizer a profissão de um jeito formal").
- Gramática: **nome gramatical** e termos dos manuais (365): "Gramática: perguntas de sim ou não", "com entonação, com *est-ce que*, com
  inversão". Lição única de gramática com nome do assunto ("*Être* e *avoir* no presente", "Masculino e feminino de pessoas").
- O título tem de bater com o conteúdo (336 achou "de 1 a 29" sem 11 a 19).

### Grátis x Premium
- Unidades de vocabulário e **todas as notas**: grátis. Unidades de gramática (4, 6 e 8): Premium, com versão grátis antes, que basta ser
  uma **menção breve** (285): unidades 1 e 3 para a 4 (365); 2 e 5 para a 6 (373); 2 e 7 para a 8 (379).
- Cartão de verbo ou forma gramatical no grátis: só reconhecimento (216, 330). A tabela de conjugação é grátis, na aba Conjugação.
- Desafios são Premium (paywall desligado); nunca mover cartão para Desafio sem a dona (281).
- Toda entrega diz o que é grátis e o que é Premium (`CLAUDE.md`).

## 5. Decisões que se contradisseram e qual vale hoje

| Antes | Depois | O que vale |
|---|---|---|
| Nota de entonação *Ça va ?* x *Ça va.* na unidade 1 (32) | A nota sai (267); "Ça va pode ser pergunta ou resposta" sem falar de entonação (292) | Entonação só na "Gramática: perguntas de sim ou não", com o **?** como apoio; voz do site aprovada (365, 366) |
| Dividir *être* e *avoir* entre os módulos 1 e 2 (338, item 5) | O mapa não dividiu (334, 335) | **Juntos** na unidade 6 do módulo 1 (375) |
| Negação: nota leve a cada estrutura nova (60) | Por diálogo, nota só na 1ª vez (64, 68); a negação precisa de cartão (326) | Cartão *ne… pas* só de reconhecimento + nota com gatilho (330) |
| Versão grátis = nota com o mesmo conteúdo da gramática (124, 126, 138) | Basta uma menção breve (285) | 285 (o texto da regra 12 do `15` ainda não diz isso) |
| Limite de palavras por unidade: 10 (45, 129, 139), 12 (231) | De 3 a 5 cartões por lição; aviso acima de ~18 (319) | 319; cortes revistos (323) |
| Teto de tempo por módulo: 3h45, 3h50, 3h55 (252, 257, 270) | Suspenso (300, 325) | Sem teto; a medição real é insumo (297: mediana de 108 s por lição) |
| Ids de lição novos, sem herdar (282) | Reaproveitar onde a função continua (284) | 284 |
| Lição 2 da unidade 1 com a resposta só na nota (292) | Recusado (287); *comment vas-tu ?* deixa de ser cartão (313) | 313 e 314 |
| Etiqueta "Pergunta" nos cartões (344) | Sem etiqueta "Pergunta": o **?** já diz (361) | 361 (validador) |
| *et toi ?* e *je vais bien* seguidos sem exercício (344, 346) | Exercício depois de cada item, sem exceção; nota não conta (362) | 362 (validador) |
| Cenas com Fluent Emoji dentro da lição (340) | Só imagem de verdade, ou nada (341) | 341 |
| Uma lição "Diálogos da unidade", título com lugar (348, 349) | Uma lição por diálogo, título pela função; o título do diálogo é a frase da cena (355) | 355 |
| Exercícios do diálogo "Complete", "Quem disse?", "Ponha em ordem" (353) | Saem (354) | 355: voltam a lacuna com áudio e o "Coloque na ordem" (balões vazios); "Quem disse?" não volta |
| "Sua vez" repetindo as falas (353) | Conversa nova em outra situação, 3 opções (354) | 354 e 355 |
| Voz neutra (antes da 350) → calorosa (351) | Calorosa, mas curta: um toque de calor por tela (352) | 352, com limites de tamanho |
| Abertura com a linha "4 cartões · 2 frases · cerca de 3 minutos" (maquete desde a unidade 1) | Sai: "tire isso nas lições" (370) | 370 (validador) |
| Textos de erro começando com "Quase lá!" (o título do painel) | "Por pouco!"; "Quase certo!" verde para erro só de acento ou de uma letra (375) | 375 (validador) |
| Feminino das profissões: *professeur* "ainda se ouve" para mulher (376) | A diferença é só na escrita: "ainda se escreve" (377) | 377 |
| Unidade 5 com 4 lições de 3 a 4 números (368) | "Contar de um a dez" com 10 cartões + prática de 21 a 29 (369) | + "Contar de 11 a 20" no meio (371, 372) |
| Id da lição de 11 a 20: `contar-ate-vinte` sai (368); `onze-a-vinte` (texto da 371) | O dado (`mapa.json`, rascunho `A1-3`, `ACHADOS.md`) reaproveita `contar-ate-vinte` | **O dado** (regra 284); o texto da 371 está desatualizado |
| *Nous sommes dix.* "a decidir" (368) | Vai para "Pedir no restaurante" (369) | 369 |
| Lição "ritmo e entonação" (30) | Sai (32, 36); a prática de pronúncia do módulo fica só no masculino e feminino (21) | Feita na unidade 8 (379) |
| Nota "Letras que ficam mudas no fim" na unidade 1 | Sai; vira um curso de Pronúncia futuro (291) | 291 |
| "Dizer de onde é e onde mora" no módulo 2; "Perguntar sim ou não" no módulo 2; "Perguntar a idade dos outros" no módulo 1 | Trocas pelo critério "eu" x "os outros" (328, 334, 335) | Ordem da 335 |
| *venir de* no módulo 1 (109, 328) | Vai para "Países e cidades"; a origem se diz com *Je suis de* + cidade (331) | 331 |
| *la France / le Brésil* para dizer a nacionalidade | Só com "onde mora" (326, 328) | 328 |
| Teto de 5 telas e 8 exercícios por gramática (46) | Gramáticas do módulo 1 com 20 a 24 telas e 16 a 17 exercícios, aprovadas (367, 375, 380) | **Não ficou claro**: a 46 nunca foi revogada por escrito (seção 8) |
| Défi de fim de módulo (`07`, maquete) | Arquivado (16) | Arquivado, a retomar ligado ao DELF |

## 6. Erros que a dona pegou (ou que a verificação pegou) e como evitamos agora

| Padrão do erro | Exemplo concreto | O que evita agora |
|---|---|---|
| Exemplo de nota de outra estrutura | *Ils sont de Paris* na nota "*Avoir* no plural" (374) | `formas` na nota + `conferirTelas`; checklist 1 |
| Forma citada sem exemplo | A dona pediu *Tu es français ?*, *Vous êtes de Lyon ?*, *Tu as dix-neuf ans ?*, *Vous avez vingt-deux ans ?* nas notas de *être* e *avoir* (374) | `formas`; checklist 2 |
| O exemplo da nota entrega a resposta | *Est-ce ___ elle habite au Brésil ?*, *Hélène* soletrado, *Léa et Hugo, ___ allez bien ?* (374); exemplo da unidade 8 trocado por *Enchanté, Ana !* (379) | Checklist 10 |
| Resposta certa sempre na mesma posição | Unidade 5 (368) | `conferirTelas`; checklist 7 |
| Pular uma etapa do conteúdo | De 10 direto para 21 a 29 (369 → 371) | Conferir a sequência contra o título; `auditor-curricular` (371) |
| Duas respostas certas | "Monte a frase" com peças de *tu* e de *vous* sem registro (377); "formal ou informal?" para *Parles-tu anglais ?* (366) | `conferirTelas`; checklist 6 |
| Rótulo faltando numa nota | *infirmier, infirmière* sem o rótulo **-ière** (380) | `conferirTelas` (rótulos), exceção `rotulos_parciais` |
| Pronúncia explicada errada | *t* de *italienne* "mudo" (373); *trois langues* "soa z" (374); *vingt* (374); *deus* "como em português", *huit* "h mudo" (368); *professeur* "ainda se ouve" (377) | Checklist 4; teste de áudio para fenômeno novo (366, 369) |
| Texto de erro repete o título do painel | 6 textos com "Quase lá!" (375) | `conferirTelas` |
| Palavra ou forma usada antes de ser ensinada | *Salut ! Ça va bien ?* na lição 1 (349); *il a / elle a* na unidade 5 (368) | "Só palavras vistas" no `validar.js`; checklist 8 para formas e regras |
| Nota sem gatilho ou com gatilho errado | Tônicos sem gatilho; "t'es" depois de *Je suis* (326) | Cartão-gatilho (*moi, c'est…*); `conferirTelas` acusa nota antes do gatilho |
| Termo gramatical errado | *et toi / et vous* chamados de pronome sujeito; são tônicos (329) | Verificação pelo `revisor-conteudo` |
| Conteúdo da função guardado na nota | Lição 2 da unidade 1 com a resposta só na nota (287) | Regra 4 do `15` |
| "Tradução ao pé da letra" falsa | Painel de *je suis vingt ans* (em português a idade também usa "ter", 368) | Checklist 9 |
| Informação repetida na tela | Caixa de contexto repetindo a pergunta (345); linha do tamanho (370) | Regra 17 do `15`; `conferirTelas` (tamanho) |
| Etiqueta inútil | "Pergunta" nos cartões (361) | `conferirTelas` |
| Incoerência entre diálogo e "sua vez" | Sr. Moreau médico no diálogo e engenheiro no "sua vez" (376) | Leitura humana (ainda não é item do checklist) |
| Gênero do aluno suposto | "Sua vez" com nome neutro *Sam* e sem nacionalidade (356); *Je suis de Rio* (373) | Checklist 8 |
| Texto longo demais | Voz calorosa cansativa (352) | `curriculo_tamanho_textos.js` (abertura 120, painel 110, erro 150, fala final 70, nota 340) |
| Afirmação técnica sem conferir o código | "O id de lição não carrega progresso" (282 → 284) | Conferir no código antes de afirmar (regra do `CLAUDE.md`) |

## 7. O processo de uma unidade (o que funcionou no piloto automático)

1. **Ler antes**: este documento, as regras 17 e 18 do `15`, o checklist, a voz, a linha da unidade no `08` e no `mapa.json`, o publicado em
   `fr/content.js` e o `dados/ACHADOS.md`.
2. **Levantamento**: o que o mapa tem (cartões, notas, versão grátis); o que está publicado (chaves de cartão, frases `-p`, falas `-d`, ids de
   lição, quem tem progresso); o que vem antes (palavras vistas, gatilhos) e depois. Ex.: na unidade 7, "no mapa só havia os 10 cartões e
   3 notas; no site a unidade não existe" (376).
3. **Desenho**: lições pela função, 3 a 5 cartões; pergunta e resposta como cartões; pares em duas telas; nota ou painel (seção 4); dois
   diálogos no fim (informal e formal); ids de lição (reaproveitar); grátis x Premium. Mudança no mapa = pedido de mudança + auditor.
4. **Rascunho** em `piloto-m1/<id>/<id>.json` com `telas`, mais um `validar.js` curto (modelo `A1-9/validar.js`). Só pt-BR (`en: null`).
   Texto na voz da professora.
5. **Validador**: `node docs/i18n/curriculo/piloto-m1/<id>/validar.js`, `node fr/scripts/curriculo_mapa.js --conferir` e os testes de
   `tests/curriculo/` (`test_licao_curta`, `test_mapa_totais`, `test_palavras_vistas`, `test_tamanho_textos`). Zero falhas.
6. **Maquete**: uma linha em `RASCUNHOS` de `maquete-licao-curta/gerar.js` e `node .../gerar.js` (`--antes=<commit>` mostra o texto anterior ao lado).
7. **Navegador**, claro e escuro, e no celular (o contraste dos balões no escuro já deu erro, 355).
8. **Teste de áudio** quando a unidade ensina um som novo (Action "Áudio TTS"), para a dona ouvir.
9. **Verificação independente**: subagente `revisor-conteudo` com o checklist, item por item, achados com o id da tela. Aplicar e relatar
   o que ficou de fora, com o motivo.
10. **Correções** e nova rodada do validador.
11. **Registro**: decisão nova no `12` (terminando com "Aguarda a dona"); `mapa.json`; `00-LEIA-PRIMEIRO` quando mudam totais; `15` quando
    muda regra; guia do desenvolvedor quando muda script ou dado; tabela de áreas da `voz-da-professora.md`; 1 linha no "Estado atual" do
    `CLAUDE.md`; achados em `dados/ACHADOS.md`. Erro novo pego pela dona = conferência nova no validador ou item no checklist.
12. **Commit** (sem PR e sem mexer no site).
13. **Publicar a maquete** (artifact privado, mesmo link) e mandar o link.
14. **Aprovação**: a dona comenta, as correções viram uma decisão ("Comentários da dona…") e a aprovação outra ("Unidade N aprovada"). Só
    então a próxima unidade.

**O que a dona espera ver em cada entrega**
- O **nome do módulo e da unidade**, nunca só a posição ou o id; termos internos explicados (221).
- O link da maquete e o que mudou, com **antes e depois** quando troca algo (`gerar.js --antes`).
- Cada nota nova ou editada com o **nível de confiança** (alta, média, baixa).
- **O que é grátis e o que é Premium.**
- Os achados da verificação: aplicados e os que ficaram, com o motivo.
- O que ficou para depois (Revisão da unidade, ditado, Desafios…) e os **passos manuais**, se houver, relistando as pendências.
- Perguntas com recomendação e alternativa escrita.

## 8. O que fica em aberto para o módulo 2

**Ordem do módulo 2, "Família e pessoas próximas"** (335): Apresentar a família (`A1-4`) · Gramática: artigos e plural (`A1-g17`) ·
Perguntar a idade dos outros: até 69 (`A1-21`) · Gramática: possessivos (`A1-g2`) · Descrever a aparência (`A1-16`) · Gramática: palavras
interrogativas (pessoas) (`A1-g22`).

**Herança do módulo 1 para o módulo 2**
- "Perguntar a idade dos outros: até 69" ficou com **4 cartões** (as dezenas) e será **redesenhada** (371, 372). Sugestões do auditor
  (`dados/ACHADOS.md`): lição de prática de 30 a 69 e *Il a quel âge ? / Elle a quel âge ?* como cartões. Recebe o diálogo "No parque" e
  *Quel est l'âge de ton père ?* (336) e a frase *Il a dix ans.* (368). Os tônicos *lui, elle* se ampliam nela (regra 9).
- Plural de adjetivo e *on* ficaram fora da unidade 6 "para depois" (373): o plural cabe em "Gramática: artigos e plural" (59).

**Do módulo 1, ainda não feito** (364, 372)
- Revisão da unidade, V ou F da unidade, ditado e Desafios de cada unidade; Ponto de verificação do módulo.
- Revisão dos Desafios do módulo (281): arquivar *Un café, s'il vous plaît.*, *Bonne journée !*, *Bonne soirée !* (316); tirar *Comme ci,
  comme ça* (290). Nada mexido no banco.
- Traduções para o inglês dos 8 rascunhos (81).

**Implementação no app** (cada passo com autorização própria; nada da lição curta existe no app, 338)
- Painel de resposta único nas telas (375); embaralhar com as mesmas funções do rascunho (363); aceitar as duas ordens quando a nota mostra
  duas (330); progresso de quem já estudou (315, 325, 330); ids e falas aposentadas (284, 320); `exampleK` e cenários (273); papel
  essencial ou só exemplo das frases (226, 227).
- Conclusão e desbloqueio com paywall (125, 138); não herdar a aprovação do Ponto de verificação (237); reordenar `UNITS` (237).
- Vozes alternadas nos diálogos (feminina e masculina) no app (353): a trilha usa a voz feminina Chirp 3 HD Achernar; a masculina
  escolhida é a Charon. **Voz masculina fora dos diálogos** (proposta de 2026-12-07, aguarda a dona): toda frase em 1ª pessoa de um
  personagem homem com a voz masculina; a prática "masculino ou feminino?" continua com a palavra sozinha (a voz entregaria a resposta);
  no app, o áudio passa a ter a voz na chave (mesmo texto, duas vozes).

**Trilhas paralelas, fora do módulo 2**: respelling e tradução literal (275, 277, 279; *eu* e *œ* em pt-BR sem resposta, 289); curso de
Pronúncia do Francês (291, 306); imagens só reais ou nada (341), vídeo depois, mascote (352); exercícios inspirados no Busuu que pedem código
(302, 306); eventos de duração só depois da política de privacidade publicada (297, 305); défi ligado ao DELF (16, 17).

**Ambíguo, para a dona decidir**
1. **Teto de 5 telas e 8 exercícios por gramática** (46) nunca foi revogado, mas as três gramáticas do módulo 1 têm 20 a 24 telas e foram
   aprovadas. Proposta: registrar que a 46 valia para o formato antigo.
2. **Regra 12 do `15`** ainda pede "nota breve ou formulação clara" como versão grátis; a 285 afrouxou para "menção breve". O `15` está atrasado.
3. **A única prática de pronúncia do módulo 1** ("masculino ou feminino?") ficou dentro da unidade 8, que é Premium (21, 36, 379): o aluno
   gratuito fica sem ela.
4. **Exceções que entraram no piloto automático**: *fais, faites, dans, vie* como expressão fixa (376) e `rotulos_parciais` (380). Foram
   aceitas com a aprovação da unidade, mas não ficou claro se a dona as viu uma a uma.
5. O texto da decisão 371 cita a lição `onze-a-vinte`; o dado usa `contar-ate-vinte` (seção 5). Vale o dado (284: reaproveitar o id da lição
   publicada guarda o progresso de quem já estudou); o texto da 371 ficou com o nome do rascunho.
6. **Erro factual numa unidade já aprovada** (374): proposta: erro de francês, de pronúncia ou de coerência se corrige e se relata no chat
   com o antes e depois; troca de exercício, de desenho ou de conteúdo pede aprovação.
