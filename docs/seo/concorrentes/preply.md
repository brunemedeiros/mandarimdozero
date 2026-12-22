# Preply (preply.com) - auditoria da página inicial (2026-12-17)

Capturas: preply-pt-pc.png, preply-pt-se.png, preply-en-pc.png, preply-en-se.png (a de celular é só a primeira tela; a faixa preta "Preply stands with Ukraine" aparece por cima).

## 1. Técnico
| | PT-BR | EN |
|---|---|---|
| URL final | https://preply.com/pt/ (`/pt-br/` dá 308 para `/pt-br` e depois 404 "We can't find this page") | https://preply.com/ (sem pasta) |
| Redirecionamento por idioma | Nenhum: `preply.com/` com Accept-Language pt-BR continua em `preply.com/` em inglês. Idioma é pasta (`/pt/`), escolhido pelo seletor "Português, USD" | idem |
| title | "Aprenda com os melhores professores online - Preply" | "Preply: Learn with the best online language tutors on app & web" |
| meta description | "Procurando um professor online? ➤ PREPLY, a melhor plataforma de aulas particulares online a preços acessíveis e pagamentos flexíveis. Começe sua primeira aula agora!" (erro de digitação "Começe") | "Looking for a tutor? Preply is the best platform for private online lessons with a flexible payment system and affordable prices. Book your first lesson." |
| H1 | "Aprenda mais rápido com as melhores aulas de idiomas." | "Learn with a tutor who turns lessons into real progress." |
| H2 | "O progresso começa com o professor certo" / "Como a Preply funciona:" / "Aulas que você vai adorar. Nós garantimos." / "Seja um professor" | "Progress starts with the right tutor" / "How Preply works:" / "Lessons you'll love. Guaranteed." / "Become a tutor" |
| hreflang | NENHUM no HTML cru de `/pt/` | 20: ru, en, pl, de, uk, pt, tr, id, fr, it, es, zh, ja, ko, ar, nl, ro, sv, th + x-default (só a página en tem; o `pt` aponta para a versão portuguesa) |
| canonical | https://preply.com/pt/ | https://preply.com/ |
| JSON-LD | LocalBusiness, PostalAddress, QuantitativeValue, ContactPoint, WebSite (sem Organization/FAQ/Review/Course) | igual |
| Texto no HTML cru | Sim (Next.js com SSR; H1 e H2 já no cru, 3 H2 no cru) | Sim |

Obs.: o título pt-BR é diferente em ideia do en (en menciona "app & web"); meta em pt tem erro de português.

## 2. Primeira tela
- Faixa preta no topo: "A Preply apoia a Ucrânia e seu povo  Junte-se a nós" (en: "Preply stands with Ukraine and its people  Join us").
- Menu: "Encontrar professores", "Curso para empresas", "Seja um professor", "Progresso comprovado"; à direita "Português, USD", ícone de ajuda, "Login" (botão com contorno, canto superior direito). Sem "Cadastrar" separado.
- Fundo rosa. Título (pt): "Aprenda mais rápido com as melhores aulas de idiomas." Sem subtítulo. Um único botão: "Encontrar seu professor" (preto, com seta). (en: "Find your tutor".)
- Imagem: foto de um aluno sorrindo, com uma professora em videochamada numa janelinha (no celular, com cartões flutuantes "Grammar progress 68" e "Speaking time: Learner 73% / Tutor 27%" e um selo desenhado "Progress takes two").
- Logo abaixo, faixa de números: "100,000+ professores com experiência", "Mais de 300.000 professores avaliados com 5 estrelas", "120+ matérias ensinadas", "180+ nacionalidades de professores", "4,8 na App Store".

## 3. Seções (ordem)
1. Grade de matérias com contagem de professores (Língua inglesa 25.017 professores, espanhola 9.836, francesa 3.380, alemã 1.216, italiana 2.442, chinesa 5.147, matemática 50...) + "Mostrar mais" + abas (Idiomas, Matemática e Ciências, Tecnologia, Ciências Sociais, Hobbies). Note: "Professores de oratória 0 professores" aparece na versão pt (falha visível).
2. "O progresso começa com o professor certo": carrossel com foto e estatística.
3. "Como a Preply funciona:" 3 cartões numerados (Encontre um professor / Comece a aprender / Faça progresso toda semana), o 1 com cartões de professores de exemplo (Milena 4.9, "Fala francês (nativo), inglês (avançado) +2").
4. Faixa rosa de garantia: "Aulas que você vai adorar. Nós garantimos."
5. "Seja um professor" (recrutamento, fundo verde-água, botão "Seja um professor").
6. "Cursos de idiomas para empresas" (B2B, botões "Agendar demo" e "Indicar sua empresa").
7. Blocos de links de SEO programático (aulas por idioma, por público, "Cursos de inglês em São Paulo", etc.) + rodapé com lojas de apps.

## 4. Gatilhos de confiança/autoridade (texto exato)
- Números: "100,000+ professores com experiência", "Mais de 300.000 professores avaliados com 5 estrelas", "120+ matérias ensinadas", "180+ nacionalidades de professores", "4,8 na App Store".
- "Milhões de alunos. Mais de 100.000 professores. Progresso pessoal e comprovado."
- Dado de pesquisa: "96% dos alunos afirmam que praticar com uma pessoa de verdade é muito importante para progredir. Do estudo de 2025 da Preply sobre eficiência."
- Item de menu "Progresso comprovado" (en: "Proven Progress").
- Cartões de professores de exemplo com nota (4.9) e nível de idiomas.
- NÃO há depoimentos de alunos, logos de imprensa nem selos na página (só na página "Avaliações da Preply", linkada no rodapé).
- Personalização: "Seu professor vai personalizar cada aula de acordo com seus objetivos de aprendizagem, tornando o progresso pessoal desde o começo."
- Promessa de resultado: "Vamos apresentar a você um professor que motiva, desafia e apoia você da primeira aula à fluência."; "construa uma confiança duradoura com uma conversa de cada vez."
- Sem urgência nem medo de perder.

## 5. Gatilhos de compra
- Garantia: "Aulas que você vai adorar. Nós garantimos. Não gostou da aula? Sem problemas — basta testar outro professor de graça." (en: "Try another tutor for free if you're not satisfied.")
- NÃO mostra preço, plano nem desconto na home (o preço só aparece na busca de professores). Meta description fala em "preços acessíveis e pagamentos flexíveis" e "primeira aula". No rodapé: "Descontos Preply", "Preply Subscription" (só en), "Indique um amigo". "Escolha quantas aulas quer fazer" (flexibilidade).
- B2B: "Quer que seu empregador pague suas aulas? Indique sua empresa agora!"

## 6. Celular
- Rodapé tem botões App Store e Google Play (na versão de computador também no rodapé). Faixa "4,8 na App Store" na faixa de números.
- Mobile: menu hambúrguer, faixa da Ucrânia com X, título maior com selo "Progress takes two" e cartões de progresso sobre a foto, botão grande "Find your tutor" ocupando a largura. Sem banner de cookies visível na captura.

## 7. Diferencial
Um único botão e uma única promessa (professor certo + garantia de trocar de professor grátis), sem expor preço, e com a "prova" por dados de pesquisa própria ("Progresso comprovado") em vez de depoimentos.

## Observações para o app da Prof. Brune
- Preply usa pasta por idioma sem hreflang no `/pt/` (erro de SEO a evitar) e não redireciona por idioma do navegador.
- A home é curta e quase sem texto: foto + número + 1 botão.
