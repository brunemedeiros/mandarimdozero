# Aprendizados do currículo (fichas de antes, depois e porquê)

Começou em 2026-12-07, depois da aprovação do módulo 1 do francês A1, "Apresentar-se" (decisão 380). Reescrito no mesmo dia a pedido da
dona (decisão 381): além da decisão, cada aprendizado registra **o que era antes, o que mudou e por que mudou**. O porquê é o que ensina.
O objetivo é afinar o revisor do currículo (pessoa ou agente) para captar problemas que nem a dona captaria, sobretudo nos idiomas em que
ela não é fluente. O número entre parênteses é a decisão do `12-decisoes-apos-maquete-m1.md` onde está o detalhe.

## 1. Para que serve e como usar

| Documento | O que é | Use para |
|---|---|---|
| **este** | Fichas (antes, depois, porquê, princípio, como detectar), princípios para revisar qualquer idioma, aprovação, processo, pendências | Ler antes de desenhar ou revisar uma unidade |
| `12-decisoes-apos-maquete-m1.md` | Diário cronológico de todas as decisões; muitas foram desfeitas depois | Ver o detalhe de uma decisão citada. Nunca como lista de regras |
| `15-regras-do-curriculo.md` | Regras vigentes (1 a 18; a 17 é a lição curta, a 18 é a voz) | Desenhar e escrever |
| `checklist-verificacao-licao-curta.md` | Lista do revisor (itens 1 a 12) | A verificação independente de cada unidade (374) |
| `fr/scripts/curriculo_licao_curta.js` (`conferirTelas`) e o `validar.js` de cada unidade | O que o código já barra | Rodar sempre; o que ele barra não precisa de leitura humana |
| `docs/voz-da-professora.md` | Como a Prof. Brune fala, limites de tamanho | Todo texto que fala com o aluno |
| `docs/guia-do-desenvolvedor.md`, seção "Lição curta" | Onde fica cada coisa e como testar | Mexer em rascunho, dado ou script |

**Como ler uma ficha.** Cada ficha tem um código (letra da área + número: `N4`, `R3`), usado para citar nos achados.
- **Antes**: o desenho, a regra ou o texto que existia, com exemplo real das telas.
- **Depois**: o que ficou valendo.
- **Por que mudou**: o motivo, com a fala da dona quando há (citação curta). Se o diário não registra o motivo: "porquê não registrado".
- **Princípio**: a lição que vale além do caso, com o alcance: **qualquer idioma**, **família latina**, **só francês** ou **par pt-BR → idioma**
  (vale porque o aluno fala português do Brasil).
- **Revisor pergunta**: a pergunta concreta diante de uma tela, e se já existe conferência por **código** ou item do **checklist**.

**Em conflito entre documentos, vale a decisão mais recente do `12`**; conserte o documento atrasado. Ver a seção 7 para manter este arquivo.

## 2. Princípios para revisar um idioma que a dona não fala

Destilação das fichas em perguntas que não dependem do idioma. Num idioma em que a dona é fluente, ela pega parte disso de ouvido; num
idioma que ela não fala, **quem pega é o revisor**, e o que ele não consegue confirmar vai para um verificador externo (tabela no fim).

**Conteúdo e explicação**
1. **Cada exemplo ilustra o que a nota ensina?** E cada forma citada tem a sua frase? Exemplo de outra estrutura, mesmo correto, ensina errado. (`N4`, `N5`, `N6`)
2. **A explicação é verdadeira para todas as palavras que o aluno já viu ou vai ver?** Procure no mapa uma palavra que contradiga a regra; regra
   "simplificada" de outro curso costuma falhar assim. (`N8`)
3. **O termo gramatical é o dos manuais de referência daquele idioma?** (`N7`)
4. **A nota tem gatilho (a forma apareceu logo antes) e só sistematiza?** O que o aluno precisa usar é cartão, não nota. (`N1`, `N2`)

**Exercícios e respostas**
5. **A resposta é a única defensável?** Teste cada opção errada: ela serve em algum contexto, registro, hora do dia, gênero? (`E2`, `R3`)
6. **Algo na tela entrega a resposta?** Posição fixa, peças em ordem, par na mesma linha, exemplo logo antes, a voz do áudio. (`E4`, `E5`, `R7`)
7. **O exercício cobra só o que já foi ensinado, palavra e regra?** (`E6`)
8. **O painel entrega ou repete o que a tela já mostra?** Ele deve dizer o que a forma é e por que está certa ou errada, sem "tradução ao pé
   da letra" falsa. (`E7`, `V4`)
9. **Os personagens dizem a mesma coisa em todas as telas do diálogo, e cada fala tem motivo?** (`E9`, `T8`)

**Som**
10. **O som que a explicação descreve é o que o áudio faz?** Ouça o áudio da tela; desconfie de toda frase sobre som ("mudo", "liga", "soa como"). (`P1`, `P4`)
11. **A diferença é de som ou só de escrita?** E quando a nota diz "soam igual" ou "soam diferente", há um áudio para cada lado? (`P2`, `P3`)
12. **O fenômeno de som que a lição ensina (entonação, ligação, tom) é feito pela voz sintética do site?** Se não foi testado, não ensine pelo áudio. (`P4`, `P5`)

**Uso real, registro e gênero**
13. **A forma ensinada é a usada de verdade hoje, e em que registro?** Com quem, onde, com que frequência ("muitas vezes" ou "quase sempre"). (`R5`)
14. **Formal e informal aparecem juntos, e a tela diz qual é qual na tradução?** Estrutura "mais cuidada" não é o mesmo que formal. (`R1`, `R2`, `R3`)
15. **O que muda quando o falante é homem ou mulher?** O aluno não pode ter o gênero suposto; a professora e a voz do áudio têm gênero. (`R6`, `R7`)
16. **A tradução é a frase que um brasileiro diria?** Contexto vai na nota, não dentro da tradução. (`V6`)
17. **A situação é culturalmente natural?** Perguntar a profissão logo ao conhecer alguém, o tratamento: o que é normal no Brasil pode não ser lá. (`T8`, `R5`)

**Ordem e currículo**
18. **Cada frase responde à pergunta da função da unidade?** País não diz nacionalidade; "somos dez" não diz idade. (`M2`)
19. **A sequência pula uma etapa, e o título bate com o conteúdo?** (`M3`)

**O que pedir a um verificador externo quando a dona não pode conferir**

| Dúvida | Quem confere | O que pedir |
|---|---|---|
| Regra gramatical, termo, exceção | Fonte: manual de referência do idioma para estrangeiros (no francês, *Grammaire Progressive* e *Grammaire en Dialogues*, 365), gramática normativa, dicionário | Página ou link; a regra testada contra as palavras do mapa |
| Uso real, registro, frequência, gíria, forma antiquada | **Nativo** (de preferência dois, de regiões diferentes) | Perguntas fechadas com o contexto da tela: "Você diria X a um desconhecido de 60 anos?", "X soa antiquado, normal ou gíria?", "Com que frequência?" |
| Naturalidade de diálogo e situação | Nativo | "Essa conversa acontece assim? Alguma fala soa traduzida ou estranha?" |
| Som descrito na explicação | Nativo ou professor de pronúncia + o áudio | Ouvir o áudio da tela e responder: "o *t* soa?", "sobe no fim?" |
| Fenômeno ensinado pelo áudio sintético | Laboratório de áudio (Action "Áudio TTS") + ouvido de nativo | Medição e escuta antes de fechar a unidade (`P4`) |
| Gênero (falante, ouvinte, profissão) | Nativo, homem e mulher | "Uma mulher diria isso igual? E para uma mulher?" |
| Nota cultural ou de realidade | Fonte datada + nativo | Fonte com data; confiança declarada (alta, média, baixa). Média ou baixa não fecha sem verificação (`A5`) |

## 3. Fichas por área

### 3.1 Formato da lição e das telas (T)

**T1. Cartão sozinho na tela, depois um exercício, frase montada depois**
- Decisões: 337, 338, 343.
- Antes: a lição apresentava várias palavras com nota e a frase "Na frase" na mesma tela; o aluno só era cobrado no fim.
- Depois: cartão novo sozinho, com áudio; exercício logo depois; a frase-modelo é um cartão e é montada em telas seguintes; a tela errada volta no fim da lição; na trilha a lição aparece só com o título.
- Por que mudou: a dona observou gravações do Busuu e do Memrise (`dados/busuu-licoes-observacao.md`): uma coisa de cada vez, frase construída depois.
- Princípio (qualquer idioma): apresentar e cobrar em seguida, um item de cada vez.
- Revisor pergunta: "Esta tela apresenta mais de um item novo, ou monta a frase na mesma tela do cartão?" Código: `conferirTelas` (ordem cartão, exercício).

**T2. Tamanho decidido pela função, não por limite derivado de estimativa**
- Decisões: 45, 129, 139, 231 → 319; 252, 257, 270 → 300, 325; 297, 308, 323.
- Antes: até 10 palavras por unidade (depois 12) e teto de 3h45 a 3h55 por módulo. Por causa disso, palavras como *adorer*, *se coucher* e *la boisson* foram cortadas para nota.
- Depois: de 3 a 5 cartões por lição; acima de ~18 por unidade é só um aviso (talvez duas funções); sem teto de tempo. Os 23 cortes revistos voltaram a cartão (323).
- Por que mudou: a medição real (mediana de 108 s por lição, contra 7 a 10 min estimados) mostrou que "o limite nasceu em parte do tempo estimado inflado" (319).
- Princípio (qualquer idioma): limite que nasceu de estimativa cai com a medição, e tudo o que ele cortou é revisto.
- Revisor pergunta: "Isto ficou fora do cartão por falta de função ou por causa de um limite?" Código: `conferirCartoesPorLicao`, `sinaisUnidadeGrande` (`curriculo_mapa.js`).

**T3. Dividir ou não uma lição grande**
- Decisões: 347, 363, 369, 371, 372.
- Antes: propostas de dividir: "Fórmulas de cortesia" em duas; lição 2 da unidade 3 com 30 telas; "Contar de 11 a 20" com 23 telas. No sentido contrário, a unidade 5 veio com 4 lições de 3 ou 4 números cada (368).
- Depois: nenhuma foi dividida; lições de 19 a 30 telas foram aceitas. A dona juntou os números em "Contar de um a dez" com 10 cartões (369): conjunto fechado pode ter 9 ou 10 cartões numa lição (`cartoes_aceitos`).
- Por que mudou: porquê não registrado (a dona aceitou as propostas como estavam e refez a unidade 5 sem explicar). O que mudou a estrutura foi outra coisa: a unidade 5 pulava de 10 para 21 (`M3`).
- Princípio (qualquer idioma): não se divide por número de telas; divide-se quando há duas funções ou quando o conteúdo pula uma etapa.
- Revisor pergunta: "Esta lição tem duas funções diferentes?" Se a dúvida for só tamanho, pergunte à dona com a alternativa escrita (`A4`).

**T4. Gramática: lição única e sem teto de telas**
- Decisões: 46 → 365, 366, 381.
- Antes: teto de 5 telas e 8 exercícios por gramática (46), do formato antigo.
- Depois: lição única quando a gramática cabe (sem cartões, sem diálogo, sem Revisão da unidade): explicação, exercícios, próxima explicação; recapitulação; reconhecer, relacionar, transformar. As três do módulo 1 têm 20 a 24 telas e 16 a 17 exercícios.
- Por que mudou: a dona descartou o teto: "vale o tamanho que cada gramática pede no formato da lição curta" (381).
- Princípio (qualquer idioma): cada estrutura tem a sua explicação seguida de exercício antes da próxima.
- Revisor pergunta: "Há explicação seguida de outra explicação sem exercício?" Código: `conferirTelas` (explicação de gramática sem exercício logo depois).

**T5. Cada informação aparece uma vez só na tela**
- Decisões: 345, 361, 370.
- Antes: caixa "Às 9h, para cumprimentar o padeiro" repetindo a situação já dita na pergunta; abertura com "4 cartões · 2 frases · cerca de 3 minutos"; etiqueta "Pergunta" nos cartões com "?".
- Depois: a situação fica só na pergunta; a abertura tem o título e a fala da professora; sem etiqueta "Pergunta" (ficam Resposta, Pedido, Fala).
- Por que mudou: a dona: "tire isso nas lições" (370); "o '?' já diz" (361); repetição na mesma tela (345).
- Princípio (qualquer idioma): o que a tela já diz por outro meio não se repete; etiqueta só se acrescenta informação.
- Revisor pergunta: "Se eu apagar este texto, o aluno perde alguma informação?" Código: `conferirTelas` (tamanho na abertura, rótulo de pergunta).

**T6. Só imagem de verdade, ou nada**
- Decisões: 340 → 341.
- Antes: cenas montadas com Fluent Emoji (sol + padaria, lua + restaurante) dentro da lição.
- Depois: sem ícones dentro da lição; a situação vai em texto curto ("20h, no restaurante"); no diálogo, a inicial de quem fala.
- Por que mudou: a dona não gostou das cenas: "só imagens de verdade, ou nada por enquanto" (341).
- Princípio (qualquer idioma): imagem improvisada distrai e infantiliza; texto curto resolve.
- Revisor pergunta: "Esta imagem é real e ajuda a entender, ou é enfeite?"

**T7. Diálogos: uma lição por diálogo, título pela função, cena sem lugar à toa**
- Decisões: 348, 349 → 353, 354, 355.
- Antes: uma lição "Diálogos da unidade" com os dois diálogos, títulos com lugar ("Encontro na rua", "Na portaria").
- Depois: uma lição por diálogo, informal e formal, no fim da unidade, com título pela função ("Conversar com um amigo"); o título na tela é a frase da cena ("De manhã, Léa encontra o vizinho Hugo."). Caminho de 10 telas, conferido por código.
- Por que mudou: porquê não registrado (a dona decidiu depois de ver a maquete, 353 a 355; o diário diz só "cena sem o lugar" e "diálogo sem o *Pardon !* sem motivo").
- Princípio (qualquer idioma): o título diz o que o aluno aprende a fazer, não onde.
- Revisor pergunta: "O lugar da cena muda alguma fala?" Código: `conferirTelas` (etapas do diálogo na ordem).

**T8. Cada fala do diálogo tem motivo e a situação é natural**
- Decisões: 354, 355, 376.
- Antes: diálogo informal começando com *Pardon !* sem motivo; diálogo da festa da unidade 7 perguntando a profissão a quem a pessoa acabou de conhecer.
- Depois: *Salut, Hugo ! Ça va ?* sem o *Pardon !*; o diálogo da festa termina em onde cada um mora.
- Por que mudou: o *Pardon !* estava "sem motivo" (355); a verificação achou que perguntar do trabalho a quem você acabou de conhecer "soava pouco natural" (376).
- Princípio (qualquer idioma): fala que só existe para encaixar um cartão soa falsa; situação natural no Brasil pode não ser natural lá.
- Revisor pergunta: "Um nativo diria esta fala neste momento? Por que ela está aqui?" Num idioma que a dona não fala, pergunte a um nativo (seção 2).

### 3.2 Exercícios e respostas (E)

**E1. Um exercício depois de cada palavra ou frase nova; nota não conta**
- Decisões: 344, 346 → 362, 365.
- Antes: *et toi ?* e *je vais bien* seguidos sem exercício no meio (exceção aceita em 346); a nota contava como prática.
- Depois: depois de cada item novo vem um exercício, "ainda que muito fácil"; nota não conta; sem exceção. 18 exercícios novos nas unidades 2 e 3.
- Por que mudou: porquê não registrado por escrito (a exceção "já não era usada", 362). O efeito: nenhum item passa sem o aluno usá-lo uma vez.
- Princípio (qualquer idioma): ver não é praticar; cada item novo é usado antes do próximo.
- Depois (revisão da unidade 1 com o Pierre, 2026-12-28): não basta haver um exercício; o primeiro depois do item tem de cobrar aquele item.
  *À bientôt* era seguido só da nota *À plus* e do V ou F dela: a frase *Salut, à bientôt !* e o seu exercício passaram para logo depois do cartão.
- Revisor pergunta: "Entre estes dois itens novos há um exercício? O primeiro exercício depois do item usa esse item?" Código: `conferirTelas`
  (item novo sem exercício; primeiro exercício que não cobra o item, `primeiroExercicioSemOItem`). Checklist 5.

**E2. Uma só resposta defensável**
- Decisões: 348, 366, 376, 377.
- Antes: "formal ou informal?" para *Parles-tu anglais ?* (366); "Monte a frase" de "O que você faz da vida?" com peças de *tu* e de *vous* (377); distrator *Je suis avocat.* (que também serve para uma advogada, 376).
- Depois: "Para quem é essa pergunta?" (um amigo); tradução com "(informal)"; distrator *Je suis l'avocate.* e lacuna formal em *médecin / médecine* (376); na saída da loja, *Bonsoir, madame !* fica fora das opções, "porque à noite ele também serve para sair" (348).
- Por que mudou: cada caso tinha duas respostas certas e o aluno seria punido por acertar.
- Princípio (qualquer idioma): teste cada opção errada contra todo contexto possível (hora do dia, registro, gênero, plural).
- Revisor pergunta: "Existe uma situação em que esta opção errada estaria certa?" Código: `conferirTelas` (montar com *tu* e *vous* sem registro). Checklist 6.

**E3. Distratores plausíveis e variados**
- Decisões: 342, 355, 368.
- Antes: o "Complete" só tinha erro de grafia (*Salut / Salu*).
- Depois: alterna erro de grafia e outra palavra já vista que não serve (*bonsoir* em *Salut, ___ ? Oui, ça va.*) ou a outra metade do par (*bonne journée / soirée*). No diálogo, o distrator é de grafia ou de registro, com o som explicado no painel (*et toi* x *é tuá*). A verificação apontou lacunas de diálogo com opções que soam igual (*an / ans*, *appelez / appelé*, 368).
- Por que mudou: porquê não registrado (a decisão se chama "distratores equilibrados").
- Princípio (qualquer idioma): distrator só de grafia vira caça à letra; o bom distrator testa sentido ou registro. Se as opções soam igual, o áudio não decide.
- Revisor pergunta: "O aluno acerta sem entender a frase?" Código: `conferirTelas` ("Complete" sem alternar). Checklist 6 e 7.

**E4. Nada na ordem da tela entrega a resposta**
- Decisões: 363, 368, 369.
- Antes: na unidade 5 a resposta certa ficava sempre na mesma posição; peças do "Monte a frase" podiam vir na ordem certa; no "Relacione", a tradução podia ficar na mesma linha da sua frase.
- Depois: a certa muda de posição; peças sempre embaralhadas (`embaralharPecas`); nenhum par na mesma linha (`ordemDaDireita`).
- Por que mudou: a verificação achou o padrão (368) e a dona viu os pares alinhados (369).
- Princípio (qualquer idioma): o aluno aprende padrões de tela mais rápido que a língua.
- Revisor pergunta: "Dá para acertar sem ler, pela posição ou pela ordem?" Código: `conferirTelas` (posição), `embaralharPecas`, `ordemDaDireita`. Checklist 7.

**E5. O exemplo logo antes não entrega a resposta**
- Decisões: 374, 379.
- Antes: a nota mostrava a frase e o exercício seguinte pedia a mesma: *Est-ce ___ elle habite au Brésil ?* (unidade 4), *Léa et Hugo, ___ allez bien ?* (unidade 2), o nome soletrado (unidade 2); na unidade 8, o exemplo antes do exercício.
- Depois: exercícios trocados com a aprovação da dona (*Hélène* soletrado com *accent aigu* e *grave*; *Tu habites aux États-Unis ?*); na unidade 8, *Enchanté, Ana !*.
- Por que mudou: copiar não é aprender; o exercício virava memória de curto prazo.
- Princípio (qualquer idioma): o exercício aplica a regra a uma frase nova.
- Revisor pergunta: "A frase deste exercício aparece igual na tela de cima?" Checklist 10.

**E6. Nada que ainda não foi ensinado (palavra, forma ou regra)**
- Decisões: 211, 226, 349, 358, 368, 373.
- Antes: o 1º exercício da unidade 1 usava *Salut ! Ça va bien ?* (*ça va* só vem na lição 2); *il a / elle a* nos exercícios da unidade 5 (são da unidade de terceiros).
- Depois: *Salut, Léa !*; *il a / elle a* e a frase *Il a dix ans.* foram para "Perguntar a idade dos outros". A unidade 6 ficou sem plural de adjetivo e sem *on*. "Na frase" pode ter palavra nova com tradução, mas não exercício de produção.
- Por que mudou: o validador de palavras vistas achou o primeiro (349); a verificação, o segundo (368).
- Princípio (qualquer idioma): o validador vê palavras; regra e forma flexionada não ensinadas só a leitura pega.
- Revisor pergunta: "Esta forma (conjugação, plural, concordância) já foi ensinada?" Código: "só palavras vistas" (`curriculo_palavras_vistas.js`, partes vistas contam, 358). Checklist 8.

**E7. O painel diz o que é verdade e não repete a tela**
- Decisões: 6, 337, 368, 374, 375.
- Antes: painel só com tradução; painel do erro *je suis vingt ans* falando em "tradução ao pé da letra" (em português a idade também usa "ter"); painel que repetia a opção marcada.
- Depois: frase certa, tradução, áudio e explicação curta do porquê; no erro, mostra só o que a tela não mostra; *je suis* é "eu sou" e também "eu estou"; erro só de acento ou de uma letra tem "Quase certo!" verde.
- Por que mudou: "Digitar a resposta certa não prova que o aluno sabe o significado" (6); o painel do Busuu explica (337); a explicação falsa ensinava um contraste que não existe (368).
- Princípio (par pt-BR → idioma): só fale em "ao pé da letra" quando o português usa estrutura diferente; confira no português antes.
- Revisor pergunta: "O português faz igual? O painel acrescenta algo além do que a tela já mostra?" Checklist 9.

**E8. Exercícios do diálogo com função comunicativa**
- Decisões: 353 → 354 → 355.
- Antes: "Complete", "Quem disse?" e "Ponha em ordem" logo depois da conversa; "sua vez" repetindo as falas do diálogo.
- Depois: monte a conversa pelo áudio antes de ver o texto; lacuna com áudio e grafia; coloque na ordem (balões vazios); "sua vez" é uma conversa nova, em outra situação, com 3 opções por turno e dica no erro. "Quem disse?" não volta.
- Por que mudou: era "estranho completar logo depois de ver a conversa"; "quem disse" não tinha função comunicativa e era "respondido pelas vozes"; a dona não gostou da versão que repetia as falas (354).
- Princípio (qualquer idioma): exercício que se responde por pista externa (voz, memória da tela anterior) não mede a língua.
- Revisor pergunta: "Como o aluno chega à resposta: pela língua ou por outra pista?" Código: `conferirTelas` (etapas e "sua vez").

**E9. O diálogo e os exercícios dele dizem a mesma coisa**
- Decisões: 376.
- Antes: Sr. Moreau médico no diálogo e engenheiro no "sua vez" formal.
- Depois: quem puxa conversa no "sua vez" é a Sra. Lima, advogada.
- Por que mudou: a verificação achou a contradição.
- Princípio (qualquer idioma): personagem tem uma só biografia em todas as telas.
- Revisor pergunta: "Nome, profissão, cidade e idade de cada personagem batem em todas as telas?" Checklist 10a.

**E10. A correção aceita o que a lição mostrou como certo**
- Decisões: 330, 343, 363, 375.
- Antes: a nota "Tu t'appelles comment ?" mostrava duas ordens e mandava escrever *Comment tu t'appelles ?*; o "Relacione" marcava erro.
- Depois: os exercícios aceitam as duas ordens; no "Relacione" o par errado só treme e a tela termina como acerto; a tela errada volta no fim.
- Por que mudou: a nota ensinava duas formas certas e a correção punia uma delas (330).
- Princípio (qualquer idioma): toda forma que a lição apresentou como certa é aceita na correção.
- Revisor pergunta: "Alguma tela mostrou outra forma certa desta resposta?"

### 3.3 Notas e exemplos (N)

**N1. Toda nota tem gatilho**
- Decisões: 326, 327, 357.
- Antes: nota de pronomes tônicos sem gatilho; nota "t'es" depois de *Je suis*, e não de *Tu es*; nota da negação sem cartão.
- Depois: cartão-gatilho *moi, c'est…* para os tônicos; *Tu es français ?* antes da nota *t'es*; cartão *ne… pas*.
- Por que mudou: a dona: a nota não pode introduzir do nada; precisa da forma logo antes (326).
- Princípio (qualquer idioma): a nota explica o que o aluno acabou de ver.
- Revisor pergunta: "A forma que esta nota explica apareceu na tela imediatamente antes?" Código: `conferirTelas` (nota antes do gatilho).

**N2. O que o aluno precisa usar é cartão; a nota só sistematiza**
- Decisões: 292 → 287 → 313, 314; 337, 338; 369.
- Antes: lição 2 da unidade 1 com um cartão e a resposta só na nota "Como responder"; *comment vas-tu ? / comment allez-vous ?* como cartão.
- Depois: pergunta e resposta são cartões (*ça va*, *tu vas bien ? / vous allez bien ?*, *et toi ? / et vous ?*, *je vais bien*); *comment vas-tu ?* vai para a nota; *très bien, bof, pas mal* só na nota. Na idade, prioridade para a fala, sem esconder a forma mais comum na escrita (*Quel âge as-tu ?* fica como par).
- Por que mudou: "nota não gera cartão de Revisão" (287); "o objetivo comunicativo só se conclui ensinando a responder e a perguntar" (337).
- Princípio (qualquer idioma): a forma da função é cartão; variante e sistematização ficam na nota.
- Revisor pergunta: "O aluno sai da lição sabendo perguntar e responder só com os cartões?"

**N3. Explicação no painel ou nota em tela própria**
- Decisões: 339, 344, 347, 348, 359, 368.
- Antes: toda nota era tela própria; houve a proposta de passar todas para o painel.
- Depois: cabe em uma ou duas frases e explica o cartão que acabou de aparecer → painel ("Bonjour ou Bonsoir?" em três painéis; "*où* vai para o fim"; N08 "por que *ai*"). Traz formas que não são cartões, conjugação, quadro, história → nota ("Madame, monsieur e mademoiselle", com a história de 2012; "Como responder"; "À plus").
- Por que mudou: critério da dona por tamanho e natureza (339, 347).
- Princípio (qualquer idioma): o painel responde ao exercício; a nota ensina algo que não cabe nele.
- Revisor pergunta: "Esta nota traz algo que não é cartão? Se não, cabe no painel?"

**N4. Cada exemplo ilustra o que a nota ensina**
- Decisões: 374.
- Antes: *Ils sont de Paris* (verbo *être*) na nota "*Avoir* no plural".
- Depois: o exemplo saiu; o contraste *ils ont* x *ils sont* ficou só no tópico de som. Contraste só quando o texto o anuncia (*Tu es français ?* x *Il est français*, "*es* e *est* soam igual").
- Por que mudou: a dona achou o erro; exemplo de outro verbo ensina a coisa errada.
- Princípio (qualquer idioma): exemplo certo de outra regra é erro.
- Revisor pergunta: "Cada exemplo usa a forma que o título promete?" Código: `formas` + `conferirTelas`. Checklist 1.

**N5. Cada forma citada tem a sua frase; cite só o que vai exemplificar**
- Decisões: 366, 374.
- Antes: notas de *être* e *avoir* citavam *tu es*, *vous êtes*, *tu as*, *vous avez* sem frase; ao mesmo tempo, havia pedido de "menos exemplos com áudio" (366).
- Depois: a dona pediu *Tu es français ?*, *Vous êtes de Lyon ?*, *Tu as dix-neuf ans ?*, *Vous avez vingt-deux ans ?*; a nota de conjugação declara `formas`. A nota de 21 a 29 cita *vingt-quatre*, como o exemplo.
- Por que mudou: forma citada sem frase não se ouve nem se vê em uso.
- Princípio (qualquer idioma): poucos exemplos, mas um para cada forma citada.
- Revisor pergunta: "Toda forma do texto aparece numa frase de exemplo?" Código: `conferirTelas` (`formas`). Checklist 2.

**N6. Rótulos em todos os exemplos de uma nota com rótulos**
- Decisões: 360, 380.
- Antes: na recapitulação da unidade 8, *infirmier, infirmière* sem o rótulo **-ière**; a nota "Escritas diferentes, mas sons iguais" com rótulos de antes das linhas em par.
- Depois: rótulo em cada linha, dizendo por que soa igual (**vogal**, **l**, **r**, **não muda**); exceção nomeada `rotulos_parciais` com motivo.
- Por que mudou: a dona pediu o rótulo; a conferência achou os rótulos antigos.
- Depois (382): na nota do *Pardon* (unidade 1), *Pardon ?* e *Désolé ! Désolée !* ficam **sem** rótulo, de propósito: não há registro
  a marcar nelas (não existem em versão formal e informal); só o par *Excusez-moi ! / Excuse-moi !* leva "formal" / "informal". A dona: "Não
  basta olhar apenas se há ou não rótulo, é preciso analisar o rótulo e as opções com / sem ele para ver se é necessário adicionar o rótulo
  nas que estão sem."
- Princípio (qualquer idioma): rótulo é parte da explicação. Diante de uma linha sem rótulo, não basta completar: pergunte qual eixo os
  rótulos marcam (registro, gênero, som, terminação) e se aquela linha tem algo nesse eixo. Se tem, falta rótulo; se não tem, a ausência
  está certa e é registrada como exceção com o motivo (`rotulos_parciais`).
- Revisor pergunta: "Que eixo os rótulos desta nota marcam? Cada linha sem rótulo tem algo nesse eixo?" Código: `conferirTelas` (rótulos:
  acusa a linha sem rótulo e obriga a decidir; a exceção nomeada guarda a decisão).

**N7. Termo gramatical certo, o dos manuais**
- Decisões: 27, 35, 329, 365.
- Antes: *et toi / et vous* chamados de pronomes sujeito na nota "Tu ou vous?".
- Depois: são pronomes tônicos; o exemplo passou a *Tu vas bien ?* / *Vous allez bien ?*. Gramática com termos dos manuais: "com entonação", "com *est-ce que*", "com inversão".
- Por que mudou: correção da dona (329); termos lidos na *Grammaire Progressive* e na *Grammaire en Dialogues* (365).
- Princípio (qualquer idioma): o termo vem do manual de referência daquele idioma, não da gramática do português.
- Revisor pergunta: "Este termo é o que o manual usa para esta forma?" Num idioma que a dona não fala, pedir a fonte.

**N8. A explicação não generaliza além do que é verdade**
- Decisões: 299, 304, 329, 362, 374.
- Antes: "-er = é" e "CaReFuL" da Duolingo (erram *hier, cher, la mer, l'hiver, fier*); nota "t'es" com "quase sempre"; painel que dava a entender que todo país leva *en*; "Para dizer de onde você é" respondido com a nacionalidade.
- Depois: "-er = é" só para verbos no infinitivo; "muitas vezes"; "cada país tem a sua palavrinha"; "a cidade de onde você é".
- Por que mudou: a regra simplificada errava cartões do próprio mapa (299); a dona calibrou a frequência (329).
- Princípio (qualquer idioma): regra curta é boa se não falha nas palavras que o aluno vai encontrar.
- Revisor pergunta: "Qual palavra do mapa contradiz esta regra? 'Sempre', 'nunca', 'quase sempre' se sustentam?"

**N9. Explicação curta, em tópicos, uma informação por tela**
- Decisões: 366.
- Antes: explicações de gramática em bloco corrido, muitos exemplos com áudio; espaço antes do **?** e *tu* x *vous* dentro da recapitulação.
- Depois: uma frase curta e tópicos; poucos exemplos (entonação: só o par afirmação x pergunta); o espaço antes do **?** foi para o painel do 1º exercício; o *tu* x *vous* saiu da recapitulação. Francês em `<strong>` (azul), português em `<b>`.
- Por que mudou: comentário da dona na unidade 4 (366).
- Princípio (qualquer idioma): a nota ensina um ponto; o resto vai para o painel do exercício certo.
- Revisor pergunta: "Esta tela ensina mais de uma coisa?" Código: limite de 340 caracteres na nota. Checklist 3.

**N10. Negação: de nota leve a cartão de reconhecimento**
- Decisões: 60 → 64, 68 → 326 → 330.
- Antes: nota leve a cada verbo novo (60); depois, por diálogo, com nota só na 1ª vez (64, 68); o diálogo da unidade 2 trazia *je ne suis pas française* sem cartão.
- Depois: cartão *ne… pas* só de reconhecimento (sem verso) + nota com gatilho.
- Por que mudou: "a negação precisa de cartão, para o diálogo e a nota não introduzirem *je ne suis pas française* do nada" (326); só reconhecimento porque a produção é gramática Premium (330).
- Princípio (qualquer idioma): estrutura que aparece no diálogo precisa de porta de entrada; o tamanho da entrada depende do grátis x Premium (`G2`).
- Revisor pergunta: "Esta estrutura aparece num diálogo sem ter sido apresentada?"

### 3.4 Pronúncia e áudio (P)

**P1. Toda afirmação sobre som é conferida**
- Decisões: 368, 369, 373, 374, 377.
- Antes: *deus* "como em português" e *huit* com "h mudo" (368); o *t* de *Elle est italienne* "mudo" (373); *trois langues* "soa z" (374); *vingt* sem o *t* que liga (374).
- Depois: o *t* liga antes de vogal (coerente com a ligação da unidade 5); antes de consoante o *s* de *trois* continua mudo; "o *t* de *vingt* também acorda, mas soa como *t*"; *est-ce que* "mais ou menos *és-quê*".
- Por que mudou: as explicações contradiziam a regra de ligação ensinada antes e o próprio áudio.
- Princípio (qualquer idioma): explicação de som tem de bater com o áudio e com o que já foi ensinado.
- Revisor pergunta: "Ouvindo o áudio desta tela, o som é o que o texto diz? Contradiz alguma regra de som já ensinada?" Checklist 4.

**P2. A diferença é de som ou só de escrita?**
- Decisões: 15, 24, 49, 376 → 377, 379, 380.
- Antes: nota cultural (confiança média) dizendo que *professeur* "ainda se ouve" para uma mulher; caixa "iguais, ou diferentes só na escrita".
- Depois: "na fala, soam igual ao masculino: a diferença está só na escrita"; "ainda se escreve *professeur*"; nota "Escritas diferentes, mas sons iguais", com a razão em cada linha.
- Por que mudou: a dona revisou a nota (377): *professeure* e *professeur* soam igual, então não há o que "ouvir".
- Princípio (qualquer idioma): separe o que muda na fala do que muda só na escrita; o aluno precisa saber em qual canal está a diferença.
- Revisor pergunta: "Esta diferença se ouve? O texto diz 'ouve' ou 'escreve' com razão?"

**P3. Dois sons comparados, dois áudios; forma só escrita, sem áudio**
- Decisões: 25, 345, 347, 369.
- Antes: tela que dizia que masculino e feminino soam diferente sem mostrar o masculino; explicação de grafia indo do som para a escrita; STP, SVP e A+ com botão de áudio.
- Depois: cada lado com o seu áudio (par numa tela só: um áudio das duas formas e um de cada); grafia explicada "da escrita para o som" ("*oi* se pronuncia /uá/: *toi*"); forma só escrita sem áudio.
- Por que mudou: o aluno precisa conferir com o ouvido (25); abreviação escrita não tem som próprio (347); porquê da direção escrita → som: não registrado.
- Princípio (qualquer idioma): o aluno vê a escrita e precisa saber como soa, não o contrário.
- Revisor pergunta: "Toda comparação de som tem os dois áudios? Algum áudio toca algo que só existe escrito?"

**P4. Fenômeno ensinado pelo áudio precisa de teste da voz e do ouvido da dona**
- Decisões: 11, 365, 366, 368, 369.
- Antes: na maquete, *Ça va ?* e *Ça va.* "saíram iguais" (voz do navegador, 11).
- Depois: teste no laboratório (Action "Áudio TTS"): entonação medida (*Tu parles anglais ?* sobe 1,22 x o meio) e aprovada pela dona; ligação aprovada (*deux‿ans*, *neuf ans* "neuv ans").
- Por que mudou: risco real de a voz sintética não fazer o fenômeno.
- Princípio (qualquer idioma): não ensine pelo áudio o que o áudio não faz. Em chinês, por exemplo, os tons e o *sandhi* precisam do mesmo teste.
- Revisor pergunta: "Este fenômeno foi ouvido e medido na voz do site?" Fecha só com o ouvido da dona ou de um nativo.

**P5. Entonação: de nota na unidade 1 para a gramática**
- Decisões: 32 → 267 → 292 → 365, 366.
- Antes: nota "*Ça va ?* sobe, *Ça va.* desce" na unidade 1 (32).
- Depois: a nota saiu (267); "Ça va pode ser pergunta ou resposta" sem falar de entonação (292); a entonação entrou na "Gramática: perguntas de sim ou não", com o **?** escrito como apoio principal.
- Por que mudou: com a nota fora, "some o risco do TTS" (267). Por que a escrita continua o apoio principal depois do teste aprovado: porquê não registrado na 366 (a medição da 365 mostrou subida pequena em *Vous habitez à Paris ?*: 1,06).
- Princípio (qualquer idioma): ensine o fenômeno de som onde ele tem função (pergunta), apoiado no que é seguro (a escrita).
- Revisor pergunta: "O exercício depende só do áudio para ser resolvido?"

**P6. Pronúncia vira lição só com conteúdo suficiente**
- Decisões: 21, 30, 32, 36, 291, 307, 309, 379.
- Antes: lição "Pronúncia do módulo: ritmo e entonação"; nota "Letras que ficam mudas no fim" na unidade 1; dúvida entre 3 e 4 nasais.
- Depois: a lição saiu; a prática do módulo 1 é só "masculino ou feminino?" na unidade 8; letras mudas viram um curso de Pronúncia futuro; nasais: 3, com a menção de que na norma são 4 (*un*), com palavras de exemplo ao lado de cada uma.
- Por que mudou: "uma frase só é cedo demais" para lição (32); letras mudas é assunto de curso (291); a 4ª nasal se fundiu com a de *in* na fala da maior parte da França (307).
- Princípio (qualquer idioma): ensine o som que se ouve hoje; a norma teórica entra como menção.
- Revisor pergunta: "Há conteúdo para uma lição, ou é uma nota? O som ensinado é o da fala atual?"

### 3.5 Registro formal e informal e gênero (R)

**R1. Formal e informal juntos**
- Decisões: 26, 28, 48, 360.
- Antes: só *s'il vous plaît* era cartão; *s'il te plaît* aparecia só na nota.
- Depois: par *s'il te plaît / s'il vous plaît* (informal primeiro, mesma chave); vale para todo par de registro.
- Por que mudou: "o aluno precisa conhecer *s'il vous plaît* e também *s'il te plaît*" (26).
- Princípio (qualquer idioma com registro: *tu / vous*, 你 / 您, você / o senhor): nunca ensinar só um lado.
- Revisor pergunta: "Esta forma tem um par de registro que ficou de fora?" Código: `conferirTelas` (par com forma 0/1, tradução e registro).

**R2. Par em duas telas, com o registro na tradução**
- Decisões: 360, 361.
- Antes: etiqueta "Informal/Formal" no topo; depois, um quadro "com quem se usa" no centro da tela.
- Depois: forma informal, V ou F de situação, forma formal, "O que você diz?" formal; um "Relacione os pares" perto do fim. O registro vai na tradução: "Qual é a sua nacionalidade? (formal) ou Qual é a nacionalidade de vocês?". Na Revisão o par segue um cartão só.
- Por que mudou: a etiqueta no topo "passava batida" e o quadro "tirava o foco da palavra" (361).
- Princípio (par pt-BR → idioma): o português usa "você" nos dois registros, então o registro precisa estar escrito; *vous* também é plural ("vocês").
- Revisor pergunta: "Lendo só a tradução, o aluno sabe com quem usar?" Código: `traducaoNaTela`, `conferirTelas`.

**R3. Estrutura "mais cuidada" não é o mesmo que formal**
- Decisões: 366, 377.
- Antes: "formal ou informal?" para *Parles-tu anglais ?*; "Monte a frase" sem registro na tradução.
- Depois: "Para quem é essa pergunta?"; tradução com "(informal)", "(formal)", "senhor(a)" ou "vocês".
- Por que mudou: "a inversão deixa a pergunta mais cuidada, mas não troca o *tu* pelo *vous*" (366).
- Princípio (qualquer idioma): registro de tratamento (com quem) e registro de estilo (fala, escrita, cuidado) são eixos diferentes.
- Revisor pergunta: "A pergunta mistura tratamento e estilo?" Código: `conferirTelas` (montar com *tu* e *vous*).

**R4. Com quem se usa, sempre com a mesma lista**
- Decisões: 361, 373.
- Antes: explicações do informal variando de tela para tela; *vous êtes* só como plural.
- Depois: o painel diz o que a palavra é (*ta* = o "sua" da forma *tu*) e com quem se usa: "com colegas, amigos, família e jovens da sua idade"; *vous êtes* também para uma pessoa no formal.
- Por que mudou: a dona pediu a explicação "como professora" (361); a verificação apontou o *vous* singular (373).
- Princípio (qualquer idioma): critério de registro igual em toda a trilha, senão o aluno acha que são regras diferentes.
- Revisor pergunta: "A lista de 'com quem' é a mesma das outras telas?"

**R5. A forma ensinada é a usada de verdade, e em que registro**
- Decisões: 267, 290, 329, 369, 376.
- Antes: *comme ci, comme ça* no mapa; *mademoiselle* sem aviso; *t'es* "quase sempre"; só *Quel âge as-tu ?*.
- Depois: *comme ci, comme ça* sai ("não se usa mais na França", 290); nota de *mademoiselle* (hoje evitado); "muitas vezes"; nota com três formas para ouvir: *Quel âge as-tu ?* (inversão), *Tu as quel âge ?* (conversa) e *T'as quel âge ?* (fala); *Tu fais quoi dans la vie ?* no mesmo molde.
- Por que mudou: a dona corrigiu pelo uso atual: *comme ci, comme ça* "não se usa mais" (290); *mademoiselle* "hoje é evitado" (267); "muitas vezes" por confiança (329); as três formas da idade porque a prioridade é a fala, "sem deixar de mostrar o mais comum da escrita" (369).
- Princípio (qualquer idioma): para cada forma, diga quem usa, onde e com que frequência; marque o antiquado.
- Revisor pergunta: "Um nativo de hoje diria isto? Em que situação?" Num idioma que a dona não fala, pergunte a nativos (seção 2).

**R6. O gênero do aluno não é suposto**
- Decisões: 356, 373, 376.
- Antes: o "sua vez" pede que o aluno fale de si (nome, nacionalidade: *brésilien* ou *brésilienne*); na unidade 6, a verificação achou um exercício em 1ª pessoa que dependia do gênero (373).
- Depois: o aluno se chama Sam (nome neutro) e não diz a nacionalidade; *Je suis de Rio*; *Je suis médecin* (igual para os dois gêneros); texto neutro ("Que bom ter você aqui!").
- Por que mudou: a forma que o aluno fala de si muda com o gênero dele, que a lição não conhece (356).
- Princípio (qualquer idioma com concordância de gênero): quando o aluno fala de si, use formas que não mudam, ou ofereça as duas.
- Revisor pergunta: "Se uma aluna (ou um aluno) disser esta frase, ela está certa?" Checklist 8.

**R7. A professora e a voz do áudio têm gênero**
- Decisões: 350, 353, 379, 381.
- Antes: a prática "masculino ou feminino?" poderia tocar *Je suis brésilienne*.
- Depois: a palavra toca sozinha, sem *Je suis*, porque a voz da trilha é feminina e entregaria a resposta; frases em 1ª pessoa da professora no feminino (*obrigada*, "eu digo *désolée*"); vozes alternadas nos diálogos no app; voz masculina fora dos diálogos fica para depois (381).
- Por que mudou: a voz feminina dizendo uma frase em 1ª pessoa já diz o gênero (379).
- Princípio (qualquer idioma): o gênero da voz é informação; confira se ele entrega a resposta ou contradiz o personagem.
- Revisor pergunta: "A voz que fala esta frase combina com quem fala? Ela entrega a resposta?"

### 3.6 Voz da professora e texto (V)

**V1. Calorosa, mas curta**
- Decisões: 350 → 351 → 352.
- Antes: voz neutra; depois calorosa (painel com erro: mediana de 119 para 169 caracteres).
- Depois: um toque de calor por tela (abertura, título do painel, uma frase de incentivo no erro, fala final); explicação direta. Limites: abertura 120, painel 110, erro 150, fala final 70, nota 340.
- Por que mudou: a calorosa ficou "um pouco longa demais, cansativa de ler" (352).
- Princípio (qualquer idioma): calor em um lugar por tela; o resto é explicação.
- Revisor pergunta: "Esta frase ensina ou só enfeita?" Código: `curriculo_tamanho_textos.js`.

**V2. "Em francês", nunca "usamos"**
- Decisões: 350, 362, 366.
- Antes: "usamos" e "dizemos" nas explicações (o V ou F "Dizemos isso às 9h, para cumprimentar o padeiro.", 345; o V ou F de uma nota com "dizemos", 362; o painel do *est-ce qu'*, 366).
- Depois: "Em francês...", "os franceses...", "o certo é", "*Est-ce qu'* + sujeito com vogal".
- Por que mudou: "a professora é brasileira; 'nós' ficava ambíguo" (350).
- Princípio (par pt-BR → idioma): a professora fala de fora da língua estudada.
- Revisor pergunta: "Quem é o 'nós' desta frase?" Checklist 12.

**V3. Nada de vivência inventada**
- Decisões: 350.
- Antes: a voz em 1ª pessoa nasceu nesta decisão; o risco era ela inventar lembranças ("quando eu morava na França", "meus alunos sempre perguntam").
- Depois: só a dona escreve as dela; pode o que vale para qualquer professora e o que é verdade por ela ser mulher ("eu digo *désolée*").
- Por que mudou: quem fala é a Prof. Brune de verdade, a que dá nome ao site (350).
- Princípio (qualquer idioma): a voz não inventa fatos sobre a pessoa real.
- Revisor pergunta: "Esta frase afirma algo sobre a vida da professora?" Checklist 12.

**V4. Painel serve ao acerto e ao erro; erro não repete o título**
- Decisões: 350, 375.
- Antes: explicação começando com "Isso!"; 6 textos de erro começando com "Quase lá!", o título do painel.
- Depois: a explicação serve aos dois; o incentivo vai no texto do erro ("Por pouco!").
- Por que mudou: o mesmo texto aparece no acerto e no erro (350); a repetição do título (375).
- Princípio (qualquer idioma): leia o painel nos dois cenários.
- Revisor pergunta: "Este texto faz sentido se o aluno acertou? E se errou?" Código: `conferirTelas` (erro que repete o título).

**V5. O texto não pode ser lido como outra coisa**
- Decisões: 362, 363, 374.
- Antes: a nota do fim do "Relacione" parecia falar de um par só; "Para dizer a nacionalidade, ... de onde você é" (dava a entender que se responde "de onde" com a nacionalidade).
- Depois: "Nos pares..." com os dois lados; "a cidade de onde você é".
- Por que mudou: leitura da dona (363) e da verificação (374).
- Princípio (qualquer idioma): leia o texto como um aluno que não sabe a resposta.
- Revisor pergunta: "Há outra leitura possível desta frase?"

**V6. Tradução natural, sem contexto dentro dela**
- Decisões: 315, 321, 361.
- Antes: tradução de *salut / coucou* com contexto dentro.
- Depois: "oi / olá" (en: "hi / hello"); o contexto vai na nota; o registro entre parênteses é a única marca na tradução.
- Por que mudou: pedido da dona (321).
- Princípio (par pt-BR → idioma): a tradução é o que um brasileiro diria, em português do Brasil coloquial.
- Revisor pergunta: "Um brasileiro diria esta tradução?" Checklist 11.

**V7. Título de nota: o exemplo em francês primeiro, a explicação em português depois**
- Decisões: 389.
- Antes: "un, une, des viram de depois de pas" (unidade 9): uma frase em português com as palavras francesas no meio, como se fossem
  palavras do português.
- Depois: "Je n'ai pas de frère: o 'de' da negação"; "Les parents, mes parents: o plural se ouve na palavra da frente"; "Julie et son mari:
  o 'seu' combina com a palavra, não com a pessoa". É o molde que já funcionava no módulo 1 (*Je suis professeure: sem artigo*;
  *Français, française: o feminino que se ouve*).
- Por que mudou: a dona: "A mistura do português e francês no título torna a frase um pouco difícil de ser compreendida."
- Princípio (qualquer idioma estudado): o idioma estudado no título fica separado do português de um destes dois jeitos: (a) exemplo em
  francês, dois-pontos e explicação em português (*Allemand, allemande: o feminino com -e*); ou (b) a forma francesa **entre aspas** dentro
  da frase em português (*Perguntas com "est-ce que"*; *J'ai vingt ans: por que "ai"?*). O que não pode é palavra do idioma estudado solta
  no meio da frase em português, como se fosse do português. Não precisa ser sempre o molde (a) (a dona, 2026-12-11). Título que é uma
  pergunta termina com **?** (*por que "ai"?*).
- Depois (391): **todo francês do título fica em itálico** (no dado, entre {chaves}: `{Être} no singular: eu, você, ele e ela`; a tela
  mostra *Être*). A dona: o itálico, que no chat marca o francês, não aparecia no site, e sem ele o reconhecimento não é instantâneo. As
  aspas continuam quando o francês fica no meio da frase em português: `Perguntas com "{est-ce que}"`.
- Cuidado com a explicação do título: ela tem de ser verdadeira. "o som nasal some no feminino" estava errado (*-ienne*, *-aine* ainda
  têm o *n*): ficou "o som fica menos nasal no feminino". E a explicação não pode repetir o problema que está corrigindo ("o e no fim
  acorda a letra muda" tinha o mesmo "e" solto do "O feminino com -e").
- Revisor pergunta: "O título se lê de uma vez? Tem palavra do idioma estudado solta no meio da frase em português (sem aspas e sem
  dois-pontos)? Se é pergunta, tem '?'? A explicação do título é verdadeira?"

### 3.7 Mapa e ordem do currículo (M)

**M1. O conteúdo vai para onde estão a função e o gatilho**
- Decisões: 328, 334, 335, 337, 338 → 375.
- Antes: "Dizer de onde é e onde mora" no módulo de família; "Perguntar a idade dos outros" no módulo 1; proposta de dividir *être* e *avoir* entre os módulos 1 e 2 (338).
- Depois: critério "eu" (Apresentar-se) e "os outros" (Família e pessoas próximas); gramática logo depois do gatilho (*être* com nacionalidade e profissão; *avoir* com idade); *être* e *avoir* juntos na unidade 6 (375).
- Por que mudou: nacionalidade e moradia fazem parte da apresentação do DELF A1 (328); o mapa não dividiu e a idade com *avoir* ficou no módulo 1 (373, 375).
- Princípio (qualquer idioma): ordem pela função comunicativa; gramática logo depois de o aluno precisar dela.
- Revisor pergunta: "Qual é o gatilho desta gramática, e ele vem logo antes?" Ferramenta: `auditor-curricular`.

**M2. Cada frase cumpre a função que diz cumprir**
- Decisões: 326, 328, 331, 368, 369.
- Antes: *la France* e *le Brésil* para "dizer a nacionalidade"; *Nous sommes dix.* na unidade da idade; *venir de* no módulo 1.
- Depois: país só com "onde mora"; *Nous sommes dix.* vai para "Pedir no restaurante" (quantas pessoas no grupo); *venir de* para "Países e cidades"; a origem se diz com *Je suis de* + cidade.
- Por que mudou: país não diz nacionalidade (326); "somos dez" é quantidade de pessoas, não idade (369).
- Princípio (qualquer idioma): coerência pedagógica: a frase responde à pergunta da tela, não só ao tema da unidade.
- Revisor pergunta: "Esta frase responde à pergunta da função?"

**M3. Não pular etapas; o título bate com o conteúdo**
- Decisões: 336, 368 → 369 → 371.
- Antes: "Dizer a idade: de 1 a 29" sem os cartões de 11 a 19 (336); lição de 21 a 29 logo depois de "Contar de um a dez".
- Depois: lição "Contar de 11 a 20" no meio (9 cartões vindos de "Perguntar a idade dos outros"); 21 a 29 virou lição de prática.
- Por que mudou: a dona: sem pular números (371).
- Princípio (qualquer idioma): sequência fechada (números, dias, tons) sem buraco; o título promete o que a unidade entrega.
- Revisor pergunta: "Do primeiro ao último item, falta algum? O título cobre exatamente o conteúdo?"

**M4. Reaproveitar o id de lição onde a função continua**
- Decisões: 282 → 284; 48, 326; 368, 371.
- Antes: "ids de lição novos, sem herdar" (282, feito sem olhar o código); o texto da 371 cita `onze-a-vinte`.
- Depois: o progresso guarda o `lessonId`; se o id some, o aluno volta para a 1ª lição. Reaproveitar o id onde a função continua (`contar-ate-vinte` ficou para "Contar de 11 a 20", no dado); cartão que vira par mantém a chave.
- Por que mudou: a leitura do código (`serializeState`, `reconcileUnitLessonIdx`) desmentiu a 282 (284).
- Princípio (qualquer idioma): id é progresso de aluno; muda só com motivo.
- Revisor pergunta: "Este id ou chave já está publicado? Alguém tem progresso nele?"

**M5. Nome: função para vocabulário, gramatical para gramática**
- Decisões: 42, 336, 355, 365.
- Antes: "Primeiros contatos"; gramática com nome comunicativo ("perguntar sim ou não").
- Depois: unidade e lição pela função ("Dizer a idade: de 1 a 29", "Conversar com um amigo"); gramática "Gramática: perguntas de sim ou não", com termos dos manuais.
- Por que mudou: o título diz o que o aluno consegue fazer (42); na gramática, os termos dos manuais (365).
- Princípio (qualquer idioma): o nome diz o que o aluno aprende.
- Revisor pergunta: "O título diz o que o aluno vai conseguir fazer?"

**M6. Exceção sempre em dado, com o número da decisão**
- Decisões: 171, 176, 232, 369, 371, 376, 380.
- Antes: exceções espalhadas no texto das regras.
- Depois: `excecoes.json` (expressões fixas, fórmulas de diálogo), `cartoes_aceitos` no mapa, `rotulos_parciais` na tela, cada uma com o motivo e a decisão.
- Por que mudou: "entrada nova só com o OK da dona; o `auditor-curricular` lê dali" (232).
- Princípio (qualquer idioma): exceção sem registro vira regra escondida.
- Revisor pergunta: "Esta exceção está em dado, com decisão e aprovação?" (ver as duas sem aprovação explícita na seção 6).

**M7. Cada atividade tem função própria**
- Decisões: 16, 17.
- Antes: défi de fim de módulo na maquete.
- Depois: arquivado; a retomar ligado ao DELF.
- Por que mudou: "não pode coincidir com as funções do Ponto de verificação e dos Desafios" (16).
- Princípio (qualquer idioma): atividade nova precisa de uma função que nenhuma outra cumpre.
- Revisor pergunta: "O que esta atividade faz que outra já não faz?"

### 3.8 Grátis x Premium (G)

**G1. Versão grátis: basta uma menção breve**
- Decisões: 124, 126, 138, 143 → 285.
- Antes: cada gramática Premium precisava de uma nota grátis com o mesmo conteúdo.
- Depois: basta uma lição anterior mencionar o conceito (uma frase, um exemplo, uma fala): unidades 1 e 3 para a 4; 2 e 5 para a 6; 2 e 7 para a 8. Nota grátis nunca diz que "a gramática já mostrou" (143).
- Por que mudou: "Se tudo o que é pago tivesse sempre versão grátis completa, o aluno não sentiria necessidade de assinar" (285).
- Princípio (qualquer idioma): o grátis precisa conseguir seguir a trilha; o Premium sistematiza e treina.
- Revisor pergunta: "Onde o aluno grátis vê este conceito antes da gramática?" Ferramenta: `auditor-curricular` (item 7).

**G2. O grátis reconhece; o Premium sistematiza e produz**
- Decisões: 216, 330.
- Antes: dúvida se cartões de verbo no grátis tirariam o privilégio do Premium.
- Depois: cartão de verbo ou forma gramatical no grátis é só de reconhecimento (*ne… pas* sem verso); a tabela de conjugação é grátis na aba Conjugação.
- Por que mudou: resposta da dona à pergunta (216).
- Princípio (qualquer idioma): o mesmo conceito pode estar nos dois planos com profundidades diferentes.
- Revisor pergunta: "Este exercício grátis pede produção de algo que é Premium?"

**G3. A prática "masculino ou feminino?" fica na unidade 8 (Premium)**
- Decisões: 21, 36, 379 → 381.
- Antes: dúvida, porque é a única prática de pronúncia do módulo 1 e o grátis ficaria sem ela.
- Depois: continua só na unidade 8.
- Por que mudou: "quem não paga já pratica o feminino x masculino ao longo da trilha, nos pares de cada unidade" (381).
- Princípio (qualquer idioma): antes de liberar algo para o grátis, veja se ele já pratica isso de outro jeito.
- Revisor pergunta: "O aluno grátis pratica isto em outro lugar?"

**G4. Desafio é Premium; nunca mover cartão para lá**
- Decisões: 281, 316.
- Antes: Desafios com o que virou cartão (*Bonne journée !*, *Bonne soirée !*) ou que o cartão já ensina (*Un café, s'il vous plaît.*: o cartão ensina *s'il vous plaît* e *un café* é cognato).
- Depois: marcados para arquivar; revisão dos Desafios módulo a módulo, depois de definidos os cartões; nunca mover um cartão para Desafio sem a dona; nada mexido no banco.
- Por que mudou: o Desafio repetia o cartão (316); a ordem de trabalho é cartões primeiro, Desafios depois (281).
- Princípio (qualquer idioma): toda entrega diz o que é grátis e o que é Premium.
- Revisor pergunta: "Isto que era grátis ficou atrás do Premium?"

### 3.9 Processo e aprovação (A)

**A1. Conferir no código antes de afirmar**
- Decisões: 282 → 284.
- Antes: "o id de lição não carrega progresso", afirmado sem olhar o código.
- Depois: lido `fr/app.js`; o id importa (`M4`).
- Por que mudou: a afirmação estava errada e teria feito alunos voltarem à 1ª lição.
- Princípio (qualquer idioma): afirmação técnica vem com o arquivo e a função conferidos.
- Revisor pergunta: "Onde no código isto foi conferido?"

**A2. Pedido ambíguo: aplicar a leitura coerente, registrar e confirmar**
- Decisões: 197, 202, 210, 221, 371.
- Antes: mensagens da dona com posição que contradizia o mapa (*voir* "A2 M9.1"; *pourquoi* "M9.4").
- Depois: aplicar a leitura coerente e pedir confirmação citando o nome do módulo e da unidade; registrar a leitura ("outra lição de 10 a 20" lida como a lição seguinte, 371).
- Por que mudou: porquê não registrado; o efeito de uma leitura errada é mudar o mapa sem a dona querer.
- Princípio (qualquer idioma): leitura de pedido que muda o mapa fica escrita na decisão.
- Revisor pergunta: "Este pedido pode ser lido de outro jeito? A leitura está registrada?"

**A3. Falar com a dona pelo nome, com contexto**
- Decisões: 221.
- Antes: relatórios com "M6.1", "A1-15".
- Depois: sempre o nome do módulo e da unidade; termos internos explicados; antes e depois quando algo muda.
- Por que mudou: pedido da dona (221).
- Revisor pergunta: "A dona entende este achado sem abrir o mapa?"

**A3b. O que a dona precisa saber vai no chat, não só nos documentos**
- Decisões: 382.
- Antes: correções em unidade aprovada e exceções registradas só no `12`, no `excecoes.json` ou neste documento; perguntas com o número da
  decisão ou o nome técnico ("regra 12", "decisão 285", "`rotulos_parciais`") sem dizer o que eram.
- Depois: tudo o que ela precisa saber ou decidir vai na mensagem, com o contexto em palavras simples (o que era, o que muda, a
  alternativa); os documentos servem para conferência e para quem continua o trabalho.
- Por que mudou: a dona: "esses erros corrigidos não podem vir só em documentos que eu não abro, eles são mais úteis para você verificar. O
  que é necessário para mim deve ser dito no chat"; e "qual é o jeito antigo e qual é a decisão 285, você age como se eu soubesse de todos
  os detalhes de cabeça".
- Princípio (qualquer projeto): nunca presumir que a dona lembra de um número de decisão, de uma regra ou de um campo do dado.
- Revisor pergunta: "Ela entende e decide só com esta mensagem, sem abrir arquivo nenhum?"

**A4. Perguntar com a alternativa escrita**
- Decisões: 347, 363, 372.
- Antes: "está bom ou dividir?" sem a divisão desenhada.
- Depois: a pergunta vem com a alternativa pronta ("Agradecer e pedir por favor" + "Pedir desculpa ou licença") e uma recomendação.
- Por que mudou: porquê não registrado; nas três vezes a dona escolheu olhando as duas opções.
- Princípio (qualquer idioma): decisão de desenho se toma comparando duas versões concretas.

**A5. Confiança declarada é o que permite pegar o erro**
- Decisões: 15, 329, 376 → 377.
- Antes: nota cultural do feminino das profissões entregue com confiança **média**.
- Depois: a dona revisou e achou o erro de som x escrita (`P2`).
- Por que mudou: a regra de notas manda revisar confiança média ou baixa; foi o que pegou o erro.
- Princípio (qualquer idioma): num idioma que a dona não fala, confiança média ou baixa vai para verificador externo antes de fechar.
- Revisor pergunta: "Qual a confiança deste texto, e quem confirmou?"

**A6. Verificação independente com lista, item por item**
- Decisões: 368, 373 → 374.
- Antes: verificação por subagente sem lista (20 achados na unidade 5, 14 na 6); o exemplo *Ils sont de Paris* passou.
- Depois: `checklist-verificacao-licao-curta.md` item por item, com o id da tela; as notas das unidades 1 a 6 reconferidas (16 achados).
- Por que mudou: a dona achou um erro que a verificação livre não pegou (374).
- Princípio (qualquer idioma): revisão sem lista acha o que chama a atenção, não o que falta.

**A7. Erro achado vira conferência por código ou item do checklist**
- Decisões: 362, 368, 370, 374, 375, 377, 380.
- Antes: o erro era corrigido na tela e podia voltar em outra unidade.
- Depois: cada erro com padrão ganhou uma regra em `conferirTelas` ou um item no checklist (tabela abaixo).
- Por que mudou: o mesmo tipo de erro se repetia de unidade em unidade.
- Princípio (qualquer idioma): o que dá para conferir por código não depende de atenção.

**O que já é conferido por código** (`conferirTelas`, `validar.js`, `curriculo_mapa.js`, `curriculo_tamanho_textos.js`, `curriculo_palavras_vistas.js`)

| Conferência | Ficha |
|---|---|
| Item novo sem exercício depois; nota não conta | E1 |
| O primeiro exercício depois do item novo não cobra aquele item (a nota e o V ou F dela não contam; exceção `cobra_de_outro_jeito`) | E1 |
| Explicação de gramática sem exercício logo depois | T4 |
| Nota antes do gatilho | N1 |
| Nota de conjugação: forma sem exemplo, exemplo sem forma (`formas`) | N4, N5 |
| Nota com rótulos: exemplo sem rótulo, rótulo sem exemplo | N6 |
| "Monte a frase" com *tu* e *vous* sem registro na tradução | E2, R3 |
| Par sem forma 0/1, tradução e registro | R1, R2 |
| Resposta certa sempre na mesma posição; "Complete" sem alternar; peças e "Relacione" | E3, E4 |
| Rótulo "Pergunta"; linha de tamanho na abertura | T5 |
| Texto de erro que repete o título do painel; texto longo | V4, V1 |
| Etapas do diálogo fora da ordem; "sua vez" sem 3 opções e dica | T7, E8 |
| Palavra não vista | E6 |
| Cartões por lição; aviso de unidade grande | T2 |

**O que só a leitura pega** (checklist): exemplo de outra regra quando a nota não declara `formas` (N4); som explicado errado (P1); resposta
única e distratores (E2, E3); forma ou regra não ensinada (E6); gênero (R6, R7); painel e "ao pé da letra" (E7); exemplo que entrega a
resposta (E5); coerência do diálogo (E9); língua e tradução (V6); voz (V2, V3).

## 4. Quando precisa da aprovação da dona

Desde a unidade 5 o trabalho é em **piloto automático** (367): o agente desenha, valida, verifica e entrega a unidade inteira; a dona
comenta e aprova. Nada passa para a próxima unidade sem a aprovação da anterior (310).

| Situação | Precisa aprovar? | Como fazer |
|---|---|---|
| Unidade desenhada (lições, cartões, notas, telas, diálogos) | **Sim, cada unidade** (329, 357, 364, 367, 372, 375, 378, 380) | Entregar com a maquete publicada; a decisão termina com "Aguarda a dona" |
| Começar a próxima unidade depois de uma aprovação | Não (367, 372, 375, 378) | Usar as decisões anteriores e estas fichas como modelo |
| Mudar o mapa congelado (mover cartões, unidades ou frases; unidade nova; ordem dos módulos) | **Sim** (235, 259) | Pedido de mudança com contexto e `auditor-curricular` (regra 11) |
| Cartão novo fora do mapa | Sim, como proposta no rascunho, com o motivo | Ex.: *moi, c'est…*, *ne… pas* (327), *enchanté / enchantée* (330), *la langue, étudier, un peu* (359) |
| Exceção a regra (`cartoes_aceitos`, expressão fixa, `rotulos_parciais`) | **Sim, caso a caso** (232) | Em dado, com o número da decisão. Explique no chat o contexto (o que a regra barra, por que a exceção, a alternativa e o que ela mexe), não só o nome técnico (382) |
| Dividir ou não uma lição ou unidade grande | **Pergunte**, com a alternativa escrita | `T3`, `A4` |
| Tamanho de gramática | Não há teto (381) | `T4` |
| Nome de unidade | **Sim** | Proponha; ela escolhe (332, 365). Nome de lição vai no rascunho (368, 376) |
| Nota cultural ou de realidade de confiança média ou baixa, ou com fonte "a dona" | **Sim, ela revisa o texto** | `A5` |
| Nota de confiança alta | Aprovada com a unidade | Confiança declarada mesmo assim (315) |
| Fenômeno de som ensinado pelo áudio | **Sim, o ouvido da dona** | `P4` |
| Trocar exercício de unidade **já aprovada** | **Sim** | Listar antes e depois (374) |
| Corrigir erro factual numa unidade já aprovada (língua, pronúncia, coerência) | Não (382) | Corrigir e **contar no chat** com antes e depois; troca de exercício, de desenho ou de conteúdo continua pedindo aprovação |
| Achados da verificação da unidade em andamento | Não | Aplicar e relatar o que ficou de fora e por quê |
| Regra nova no validador para um erro não voltar | Não | Junto com a correção, com teste (`A7`) |
| Escolhas de texto dentro das regras (personagens, cena, distratores, ordem das telas) | Não; aceitas com a unidade | *Sam* (356), Camille e Rafael (368) |
| Vivência pessoal da professora | **Só a dona escreve** | `V3` |
| Componente visual compartilhado (painel de resposta) | Já decidido | Usar o painel único; nada de painel novo (375) |
| Tradução para o inglês | **Só depois da aprovação** (81) | Os 8 rascunhos do módulo 1 estão com `en: null` |
| Qualquer coisa no site (`fr/content.js`, app, banco, Desafios publicados) | **Sim, autorização própria** (259, 266, 273) | `G4` |
| Ler dados de produção | **Sim, e só contagens agregadas** | 284, 297; LGPD (295) |
| Progresso de quem já estudou | **Sim** | Quem concluiu continua concluído e recebe os cartões novos na Revisão (315, 325, 330) |
| Texto publicado em português que muda | **Sim** | `DELIBERATE_PT_CHANGES` (42, 47) |
| Ficha nova ou atualizada neste documento | Não | Junto com a decisão (seção 7) |

## 5. O processo de uma unidade

1. **Ler antes**: a seção 2 e as fichas das áreas da unidade, as regras 17 e 18 do `15`, o checklist, a voz, a linha da unidade no `08` e no
   `mapa.json`, o publicado em `fr/content.js` e o `dados/ACHADOS.md`.
2. **Levantamento**: o que o mapa tem; o que está publicado (chaves `-p` e `-d`, ids de lição, quem tem progresso); o que vem antes (palavras
   vistas, gatilhos) e depois.
3. **Desenho**: lições pela função, 3 a 5 cartões; pergunta e resposta como cartões; pares em duas telas; nota ou painel (`N3`); um diálogo
   por lição no fim; ids reaproveitados (`M4`); grátis x Premium. Mudança no mapa = pedido de mudança + auditor.
4. **Rascunho** em `piloto-m1/<id>/<id>.json` com `telas` e um `validar.js` curto (modelo `A1-9/validar.js`). Só pt-BR (`en: null`).
5. **Validador**: `node docs/i18n/curriculo/piloto-m1/<id>/validar.js`, `node fr/scripts/curriculo_mapa.js --conferir` e os testes de
   `tests/curriculo/`. Zero falhas.
6. **Maquete**: uma linha em `RASCUNHOS` de `maquete-licao-curta/gerar.js`; `--antes=<commit>` mostra o texto anterior ao lado.
7. **Navegador**, claro e escuro, e no celular (o contraste dos balões no escuro já deu erro, 355).
8. **Teste de áudio** quando a unidade ensina um som novo (`P4`).
9. **Verificação independente**: `revisor-conteudo` com o checklist e estas fichas, achados com o id da tela e o código da ficha.
10. **Correções** e nova rodada do validador.
11. **Registro**: decisão no `12` ("Aguarda a dona"); `mapa.json`; `00-LEIA-PRIMEIRO` quando mudam totais; `15` quando muda regra; guia do
    desenvolvedor quando muda script; tabela de áreas da voz; "Estado atual" do `CLAUDE.md`; `dados/ACHADOS.md`; **ficha nova ou atualizada aqui** (seção 7).
12. **Commit** (sem PR e sem mexer no site). 13. **Publicar a maquete** (artifact privado, mesmo link). 14. **Aprovação**: os comentários
    viram uma decisão e a aprovação outra; só então a próxima unidade.

**O que a dona espera ver em cada entrega**: o nome do módulo e da unidade; o link da maquete e o que mudou, com antes e depois; cada nota
nova ou editada com o nível de confiança; o que é grátis e o que é Premium; os achados da verificação (aplicados e os que ficaram, com o
motivo e a ficha); o que ficou para depois e os passos manuais, relistando as pendências; perguntas com recomendação e alternativa escrita.

## 6. O que fica em aberto

**Para a dona decidir**: nada em aberto do módulo 1 (a regra 12 do `15` foi atualizada para a menção breve da 285 na decisão 386).

**Resolvidos em 382**: a expressão fixa *Qu'est-ce que tu fais / vous faites dans la vie ?* na unidade 7 fica (a dona não aceita ensinar
*faire* antes); os rótulos só no par formal / informal da nota do *Pardon* ficam (`N6`); erro factual em unidade aprovada se corrige e se
conta no chat (`A3b`).

**Registro desatualizado (não precisa da dona)**: o texto da decisão 371 cita a lição `onze-a-vinte`; o dado usa `contar-ate-vinte` (`M4`).

**Ordem do módulo 2, "Família e pessoas próximas"** (335): Apresentar a família (`A1-4`) · Gramática: artigos e plural (`A1-g17`) ·
Perguntar a idade dos outros: até 69 (`A1-21`) · Gramática: possessivos (`A1-g2`) · Descrever a aparência (`A1-16`) · Gramática: palavras
interrogativas (pessoas) (`A1-g22`).

**Herança do módulo 1 para o módulo 2**
- "Perguntar a idade dos outros: até 69" ficou com 4 cartões (as dezenas) e será redesenhada (371, 372): sugestões do auditor em
  `dados/ACHADOS.md` (prática de 30 a 69; *Il a quel âge ? / Elle a quel âge ?* como cartões). Recebe o diálogo "No parque", *Quel est l'âge
  de ton père ?* (336) e *Il a dix ans.* (368). Os tônicos *lui, elle* se ampliam nela (regra 9).
- Plural de adjetivo e *on* ficaram fora da unidade 6 (373): o plural cabe em "Gramática: artigos e plural" (59).

**Do módulo 1, ainda não feito** (364, 372): Revisão da unidade, V ou F da unidade, ditado e Desafios de cada unidade; Ponto de verificação
do módulo; revisão dos Desafios (arquivar *Un café, s'il vous plaît.*, *Bonne journée !*, *Bonne soirée !*, 316; tirar *Comme ci, comme ça*,
290); traduções para o inglês dos 8 rascunhos (81).

**Implementação no app** (cada passo com autorização própria; nada da lição curta existe no app, 338): painel de resposta único (375);
embaralhar com as funções do rascunho (363); aceitar as duas ordens (330); progresso de quem já estudou (315, 325, 330); ids e falas
aposentadas (284, 320); `exampleK` e cenários (273); papel das frases (226, 227); conclusão e desbloqueio com paywall (125, 138); não herdar a
aprovação do Ponto de verificação (237); reordenar `UNITS` (237); vozes alternadas nos diálogos (353; feminina Achernar, masculina Charon);
voz masculina fora dos diálogos, depois (381).

**Trilhas paralelas, fora do módulo 2**: respelling e tradução literal (275, 277, 279; *eu* e *œ* em pt-BR sem resposta, 289); curso de
Pronúncia do Francês (291, 306); imagens só reais (341), vídeo, mascote (352); exercícios inspirados no Busuu que pedem código (302, 306);
eventos de duração só depois da política de privacidade publicada (297, 305); défi ligado ao DELF (16, 17).

## 7. Como manter

- **A cada decisão nova do currículo** que muda desenho, regra ou texto: uma ficha nova, ou a ficha da área atualizada, com antes, depois e
  porquê (a fala da dona, curta, quando houver; "porquê não registrado" quando não houver). Desfez uma decisão anterior? O antigo vai para
  "Antes" da mesma ficha, não para uma ficha nova.
- **Ao fim de cada unidade**: para cada erro achado pela dona ou pela verificação, confira se ele já tem ficha. Se não tem, crie. Se o erro
  tem padrão, acrescente uma conferência em `conferirTelas` (com teste) ou um item no `checklist-verificacao-licao-curta.md`, e anote na ficha
  ("Código:" ou "Checklist n"). E todo erro achado vira **caso de teste do revisor** em `tests/curriculo/revisor/casos.json` (o trecho de
  antes, com o commit, e o corrigido como controle; decisão 382): é com eles que se mede se o `revisor-conteudo` pega o erro (`LEIA-ME.md` da pasta).
- **Ao fim de cada módulo**: releia a seção 2. Se uma ficha nova trouxe uma pergunta que não está lá, acrescente; se uma pergunta deixou de
  valer, tire.
- **Alcance**: marque se a ficha vale para qualquer idioma, só para a família latina, só para o idioma, ou para o par pt-BR → idioma. Ao
  começar outro idioma (zh, pt para estrangeiros), as fichas "qualquer idioma" e "par" valem desde o primeiro dia; as do francês servem de
  modelo do que procurar (ex.: `P4` vira o teste dos tons no chinês).
- **Tamanho**: uma ficha tem de 5 a 7 linhas. O detalhe fica no `12`; aqui fica o que ensina.
- Os achados de revisão citam a ficha (ex.: "E2: *Je suis avocat.* também serve para uma advogada"); achado sem ficha vem com a proposta de
  ficha nova.
