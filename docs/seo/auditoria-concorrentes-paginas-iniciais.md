# Auditoria das páginas iniciais de apps de idiomas (2026-12-17)

Pedido da dona (2026-12-17): ver como as páginas iniciais dos apps de idiomas mais conhecidos convencem a pessoa a usar e a
assinar, o que dá autoridade, o que todas têm em comum e o diferencial de cada uma, para planejar a página inicial nova do
app (etapa F, `docs/seo/plano-app.md` seções 6 e 7; prévia em `docs/seo/previa-pagina-inicial.html`).

**Como foi feito:** 5 ajudantes (subagentes, modelo Sonnet) abriram a página inicial de 10 sites, versões em português e em
inglês, no computador e no iPhone SE, e leram o HTML cru (o que o Google lê antes do JavaScript). Ninguém criou conta, entrou
ou enviou formulário. As anotações completas, com o texto exato de cada site, estão em `docs/seo/concorrentes/<site>.md` (as
capturas ficaram fora do repositório: são telas de outras empresas). A síntese abaixo usa o olhar do Pedro do Marketing
(marca, tom de voz, provas), de SEO e de UX.

**Mondly não foi auditado:** o site bloqueia leitura automática (página "Human Verification" e erro 403). Não tentamos
contornar. Para incluir, a dona pode mandar capturas de mondly.com/pt e mondly.com abertos no navegador dela.

## 1. O que quase todos fazem (o padrão do mercado)

1. **Um botão só, grande e repetido.** "Comece agora", "Aprender idiomas grátis", "Comece gratuitamente!" aparece na primeira
   tela e de novo depois das seções (LingQ repete 9 vezes, Busuu 5). O "Entrar" fica pequeno no canto do topo.
2. **Grátis como porta de entrada.** A palavra "grátis" está no botão ou ao lado dele. A venda (Premium, Super, assinatura)
   vem depois do cadastro. Preço na página inicial é exceção (italki: "Aulas começam de USD 10.00"; Memrise só na FAQ).
3. **Prova social logo abaixo do botão.** Número grande ("+120 milhões de usuários", "5M+ estudantes"), nota da Trustpilot ou
   das lojas de apps, prêmios ("Aplicativo do ano"). Duolingo é a exceção: não mostra nenhum número.
4. **Autoridade pelo método.** "Baseado na ciência", "lições elaboradas por especialistas", "200 especialistas em linguagem",
   às vezes com um estudo citado ("92% dos usuários melhoraram seu nível em apenas 2 meses*", Babbel).
5. **Grade de idiomas com bandeiras**, quase sempre na segunda dobra; no Babbel ela É a primeira tela ("Qual idioma você quer falar?").
6. **Depoimentos com nome e, nos melhores, um resultado concreto** ("Tirei 90 no DELF B1", LingQ). Pimsleur usa vídeos.
7. **Como funciona em 3 ou 4 blocos com a tela do app de verdade** (celular ou computador mostrando a lição).
8. **Botões das lojas de apps** e uma FAQ no fim (que vira resultado rico no Google quando tem o schema `FAQPage`).
9. **Endereço próprio para cada idioma, com hreflang:** Busuu `/pt`, LingQ `/pt/`, italki `/pt`, Duolingo `pt.duolingo.com`.
   É o que escolhemos para o app (opção A: `/` e `/en/`).

## 2. O diferencial de cada um (o "ângulo" que escolheram)

| Site | Ângulo em uma frase | Autoridade principal | Como pede a assinatura na página inicial |
|---|---|---|---|
| Duolingo | Divertido, um jogo ("O jeito mais divertido de aprender idiomas") | "baseado na ciência", sem números | Faixa "TESTE UMA SEMANA GRÁTIS" do Super, sem preço |
| Babbel | Falar de verdade, rápido ("falar em apenas três semanas") | Estudo com 92%, "200 especialistas" | Nada na página em português; teste grátis só na FAQ em inglês |
| Busuu | "Aprenda idiomas para a vida real": nativos reais e comunidade que corrige | "+120 milhões", prêmios das lojas, níveis A1 a C1 | Nenhuma: só "grátis" |
| Memrise | Entender nativos em vídeos curtos ("Aprenda um idioma de verdade") | "técnicas cientificamente comprovadas" | Preços só na FAQ em português |
| LingQ | Aprender com o que você ama: séries, podcasts, livros | **Fundador poliglota** (Steve Kaufmann, 20 idiomas), imprensa | Nenhuma: só "de graça" |
| Speak | Falar em voz alta com tutor de IA desde a 1ª lição | Selos (App of the Day, Wirecutter) | "for free" no botão, mas a FAQ diz que é teste de 7 dias |
| Pimsleur | Método de áudio, sem gramática, "30 minutos por dia" | FBI, Departamento de Estado, Forbes | Promoção como título ("40% OFF Lifetime") |
| Preply | Professor particular, encontrar o seu | "300.000 professores avaliados com 5 estrelas" | Garantia: "Não gostou da aula? testar outro professor de graça" |
| italki | "Cansado dos apps? Evolua com professores de verdade" | Trustpilot, vídeo de cada professor | Preço "a partir de USD 10", "sem contratos" |

**Leitura:** os apps grandes brigam por "divertido x de verdade x rápido". Três deles se posicionam **contra os apps
gamificados** (italki, LingQ, Memrise em inglês). Os de professores vendem **gente**: rosto, vídeo e nota de cada professor.

## 3. O que NÃO copiar (erros que vimos)

- **Texto que só aparece depois do JavaScript** (Duolingo: o Google recebe uma página vazia com o título "Duolingo"). É o mesmo
  problema da nossa página inicial hoje; a nova terá o texto escrito direto no HTML.
- **Números que se contradizem** na mesma página (Memrise 60 x 80 milhões; Babbel 15 x 25 milhões). Tira a confiança.
- **Promessa que a letra miúda desmente** (Speak: "for free" que é teste de 7 dias; Babbel: "falar em três semanas").
- **Erros de português e dados quebrados** (Preply: "Começe", "0 professores").
- **Promoção no lugar da proposta** (Pimsleur: o título da página é "Our gift to you ...").
- **Aviso de cookies cobrindo a primeira tela no celular** (Memrise, italki). O nosso aviso já é uma faixa pequena.
- **hreflang incompleto** (Babbel só "pt", sem pt-BR nem x-default; Preply `/pt/` sem nenhum).

## 4. Onde a Prof. Brune se encaixa (olhar do Pedro)

- **Não dá para competir em números.** Eles têm milhões; o app está começando. Inventar ou inflar número é proibido
  (`provas.md` do Pedro) e, como mostram Memrise e Babbel, número contraditório piora a confiança.
- **O trunfo é o que nenhum app grande tem: uma professora de verdade por trás do app**, que também dá aula particular e
  coloca os cartões da aula no app. É o ângulo do italki e do Preply ("professores de verdade"), só que dentro de um app
  de estudo grátis. Isso casa com o que o Pedro já sabe da marca: "vamos abandonar o Duolingo" (provocação bem-humorada
  contra métodos genéricos) e o "francês da vida real".
- **Autoridade do jeito LingQ:** o LingQ usa o fundador poliglota como prova. A Brune tem a mesma carta: professora de
  francês formada pela UFRJ, poliglota (inglês, francês, italiano) e **aprendendo mandarim agora**, ou seja, também é
  aluna. Pelo tom de voz dela, isso aparece leve, no meio da página, nunca como cabeçalho de currículo.
- **Prova social honesta que dá para ter:** depoimentos reais de alunos, com autorização por escrito, no formato antes →
  virada → resultado (`provas.md`), e números verdadeiros e pequenos só se forem bonitos de mostrar. Hoje a página não tem
  nenhum (decisão anterior: depoimentos ficariam no www de vendas). A auditoria mostra que todos os concorrentes usam:
  vale a dona rever essa decisão.
- **Grátis x Premium:** "grátis" no botão é verdade hoje (o paywall está desligado e não há cartão). Não falar de Premium
  nem de preço na página inicial, como fazem Busuu, LingQ e Duolingo.

## 5. Plano para a versão 2 da prévia (nada no site até a dona aprovar)

**Primeira tela**
1. Título com o diferencial, sem promessa exagerada. Opções (Pedro):
   - ⭐ "Aprenda francês e chinês com uma professora de verdade" (diz o que nenhum app grande diz)
   - "O app de estudo da Prof. Brune: francês e chinês da vida real"
   - "Lições curtas, revisão na hora certa e uma professora de verdade por trás"
   - "Estude francês e chinês um pouco todo dia, com a Prof. Brune"
   - Em inglês, a definir depois (o português ainda não tem trilha; não prometer lições).
2. Um botão principal só, "Começar grátis", repetido no meio e no fim; "Entrar" pequeno no topo; logo abaixo do botão,
   uma linha de confiança verdadeira ("Grátis, sem cartão. Funciona no celular e no computador.").
3. Foto da Brune continua (é o "rosto" que os sites de professores usam), com legenda curta de autoridade
   ("Brune Medeiros, professora de francês formada pela UFRJ").

**Resto da página**
4. Cartões dos cursos levando direto ao cadastro com o curso já escolhido (ideia do Babbel).
5. "Como funciona" com **capturas reais do app** (lição, Revisão, cartões da professora) no lugar dos ícones.
6. Seção nova "Quem é a Prof. Brune": foto, 3 linhas no tom dela (UFRJ, poliglota, aprendendo mandarim, francês da vida
   real) e link para o Sobre.
7. Depoimentos (só se a dona aprovar e tiver autorização por escrito): 2 ou 3, com primeiro nome e um resultado concreto.
8. Chamadas do teste de nivelamento e das aulas particulares (já existem).
9. FAQ curta com o schema `FAQPage`: "É grátis?", "Preciso ter aula com a Brune para usar?", "Funciona no celular?",
   "Posso instalar no celular?" (o app não está nas lojas: no lugar dos botões das lojas, "Instale pelo navegador").

**SEO (vale para `/` e `/en/`)**
10. Texto direto no HTML; title, description e H1 próprios por idioma; hreflang pt-BR, en e x-default; canonical próprio;
    schema `Organization`, `WebSite` e `FAQPage`; nenhum número inventado em schema (nada de `AggregateRating` sem notas reais).

**Próximos passos com as skills, na ordem**
- **Intenção de busca (skill seo-sxo):** ver o que o Google mostra hoje para "aprender francês online", "app para aprender
  francês", "aprender chinês online" e "learn Brazilian Portuguese app", para o título e a FAQ responderem a essas buscas.
  Usa busca na web; grátis.
- **Textos (Pedro):** a dona escolhe o título; o Pedro escreve os textos da v2 no tom dela e passa pelo humanizador.
- **Prévia v2 + crítica de UX (skills design-critique e accessibility-review):** hierarquia, contraste, botões e leitura
  no celular, nos 3 tamanhos de tela.
- **Schema (skill seo-schema):** montar e validar o JSON-LD da FAQ e da organização.
- Só depois: etapas 1 a 5 do plano (`plano-app.md` seção 7).

**Perguntas para a dona**
1. Depoimentos de alunos na página do app: sim (com autorização) ou continuam só no www?
2. Qual título (⭐ ou outro)?
3. Pode mostrar a formação (UFRJ) e o "também estou aprendendo mandarim" na página?

## 6. Respostas da dona (2026-12-17)

- **O que foi auditado:** as páginas iniciais dos SITES dessas empresas (duolingo.com, babbel.com etc., abertas no navegador
  do computador e do celular), não as telas dos aplicativos nem as páginas das lojas de apps.
- **Autoridade:** a UFRJ NÃO entra (quem não conhece não ganha nada com ela) e o "aprendendo mandarim" também não (põe a
  Brune como estudante, não como autoridade). "Poliglota" entra.
- **Título:** não restringir a francês e chinês desde o início (o português para quem fala inglês está quase pronto) e
  misturar com "Lições curtas, revisão na hora certa e uma professora de verdade por trás".
- **Depoimentos:** na página do app e no www (com autorização por escrito, regras de `provas.md` do Pedro).
