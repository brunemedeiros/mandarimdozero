# italki (italki.com) - auditoria da página inicial (2026-12-17)

Capturas: italki-pt-pc.png, italki-pt-se.png, italki-en-pc.png, italki-en-se.png. Na captura de celular em inglês o banner de cookies ("We use cookies... Cookie settings / Accept") não foi fechado e a página parece cortada/rolada para a direita; só a primeira tela, tratada como indicativa. Na captura de computador a seção "Ouça de alunos do italki" (depoimentos) apareceu vazia (carrega por JavaScript/lazy; não consegui ver os depoimentos).

## 1. Técnico
| | PT | EN |
|---|---|---|
| URL final | https://www.italki.com/pt (pasta) | https://www.italki.com/en (a raiz `italki.com/` com Accept-Language pt-BR REDIRECIONA para `/pt`; ou seja, redireciona por idioma do navegador). Canonical do en é `https://www.italki.com` (raiz) |
| title | "🌐 italki - Melhor aprendizado de idiomas com tutores certificados e cursos em grupo" (com emoji de globo) | "🌐 italki - Best Language Learning with Certified Tutors & Group Courses" |
| meta description | "Explore o aprendizado de idiomas com o italki. A melhor maneira de aprender inglês, espanhol, japonês e mais de 150 idiomas. Tutores certificados, aulas online com nativos. Reserve agora!" | "Explore language learning with italki. Best way to learn English, Spanish, Japanese, and 150+ languages. Certified tutors, top online lessons. Book now!" |
| H1 | "Aprenda de verdade. Veja os resultados" | "Start real learning, see clear progress" |
| H2 | "Escolha entre mais de 150 idiomas" / "Veja o que o italki oferece" / "Ouça de alunos do italki" / "Leve o aprendizado além da sala de aula" / "Perguntas frequentes" / "O italki está disponível para Android e iOS" | "Pick from 150+ languages" / "See what italki offers" / "Hear it from italki learners" / "Take learning beyond the classroom" / "Frequently asked questions" / "italki is available on Android and iOS" |
| hreflang | 17 + x-default: en, zh-cn, zh-tw, es, fr, pt, de, ja, ko, it, ru, ar, nl, pl, th, tr, vi | idem |
| JSON-LD | Organization, ImageObject, DefinedTerm x4, ContactPoint, WebSite, WebPage, FAQPage (4 Question/Answer) | idem |
| Texto no HTML cru | Sim (H1, 5 H2, FAQ completo, professores de exemplo; a seção de depoimentos não renderizou) | Sim |

Obs.: o FAQ em pt-BR tem trechos mal traduzidos ("aulas de italki por semana"). O FAQPage schema deixa a página elegível a resultados ricos.

## 2. Primeira tela
- Topo: logo italki; "Português · USD $ · Professor individual · Aula em Grupo · Comunidade · Torne-se um Professor" e botão vermelho "Registrar / Fazer Login" (login e cadastro no mesmo botão, canto direito). Seletor de idioma e moeda no topo ("Português", "USD $").
- Título (pt): "Aprenda de verdade. Veja os resultados" (com "de verdade" e "resultados" em vermelho).
- Subtítulo em 3 marcadores: "Cansado dos apps? Evolua com professores de verdade." / "Você decide os horários. Pague por aula, sem contratos." / "Professores para todos os níveis. Escolha o seu!" (en: "Flexibility: No subscriptions. Choose your own schedule" / "Tired of app learning? Speak with a native teacher" / "A wide variety of tutors for all levels and learning styles").
- Botão único: "Comece agora" (en: "Start now"), vermelho.
- Imagem: mulher sorrindo com cumprimentos em várias línguas ("Hello", "Hola", "Bonjour", "こんにちは", "你好").
- Faixa de idiomas com bandeiras e contagem: "Inglês · 4251 Professores", "Japonês · 1217", "Espanhol · 2348", "Chinês · 995", "Francês · 1309", "Italiano · 852", "Alemão · 822", "Mais · 20000+".
- Faixa Trustpilot: "Os nossos clientes dizem Excelente ★ 4.4 em 5 baseado em 15 184 opiniões · Trustpilot" (aparece na captura de computador; no texto extraído do DOM só consta uma menção a Trustpilot).

## 3. Seções (ordem)
1. Hero + faixa de idiomas + nota Trustpilot.
2. "Escolha entre mais de 150 idiomas": abas de idioma e 6 cartões de professores com VÍDEO de apresentação (foto com botão play), "Professor profissional", níveis de idioma, "Aulas começam de USD 10.00", nota "5.0" e "3194 Aulas". Mostra preço!
3. "Veja o que o italki oferece": 3 cartões (aulas individuais / Aula em Grupo / "Pratique gratuitamente": "Conheça e compartilhe experiências com milhões de alunos de idiomas em mais de 190 países.").
4. "Ouça de alunos do italki": depoimentos (não renderizou na captura).
5. "Leve o aprendizado além da sala de aula": abas Avaliação / Podcast / Artigos / Tópicos / Dica / Teste; "Teste seu nível com uma avaliação de idioma gratuita" + "Teste agora"; participantes por idioma ("Inglês · 195416 estão participando").
6. "Perguntas frequentes" (4 perguntas em sanfona) + "Ver tudo".
7. Faixa vermelha "O italki está disponível para Android e iOS" com botões App Store e Google Play.
8. Rodapé com muitos links (professores por idioma, aprender idioma, aulas, promoções, "Compre um vale-presente", Programa de Afiliados, italki Business).

## 4. Gatilhos de confiança/autoridade (texto exato)
- Trustpilot "Excelente 4.4 em 5 baseado em 15 184 opiniões".
- Contagens: "4251 Professores" (inglês) etc.; "20000+ Professores"; cada cartão: "5.0", "3194 Aulas", "5572 Aulas", "9484 Aulas" (volume de aulas dadas como prova).
- Selo "Professor profissional" nos cartões e "tutores certificados" no title/meta; níveis CEFR do professor ("Inglês (C1: Avançado)").
- "mais de 150 idiomas", "milhões de alunos de idiomas em mais de 190 países".
- Vídeos curtos de apresentação de cada professor (prova visual de que são pessoas reais).
- Medo/dor: "Cansado dos apps?" (posiciona contra apps como Duolingo).
- Facilidade: "Você decide os horários. Pague por aula, sem contratos." / "Não há assinatura ou cronograma rígido."
- Comunidade grátis e avaliação de nível grátis (isca para quem ainda não compra).

## 5. Gatilhos de compra
- Preço visível na home: "Aulas começam de USD 10.00 / 18.00 / 18.50 / 7.00 / 12.00 / 9.00" (cada professor define o preço).
- "Pague por aula, sem contratos" / "No subscriptions".
- Aula experimental e aula instantânea (só no FAQ): "você pode agendar uma aula instantânea e iniciar uma aula experimental."
- FAQ "O italki é valioso para aprender um idioma?": "Sim! ... a um preço que você pode pagar".
- Sem garantia de reembolso nem desconto na home; há "Comprar um vale-presente" e "Promoções" no rodapé.
- Preços em USD, também na versão pt-BR (seletor de moeda disponível).

## 6. Celular
- Botões App Store e Google Play numa faixa vermelha de destaque com o título "O italki está disponível para Android e iOS" (mais visível que no Preply).
- No celular a captura mostra título e marcadores em coluna, botão vermelho "Get started" largura total e banner de cookies fixo no rodapé (Cookie settings / Accept) cobrindo a parte de baixo da tela.

## 7. Diferencial
Marketplace aberto: mostra desde a home professores reais em vídeo com preço e número de aulas dadas, sem assinatura, e se posiciona contra os apps ("Cansado dos apps?"), com comunidade e testes grátis como porta de entrada.

## Observações para o app da Prof. Brune
- italki redireciona por idioma e tem hreflang completo (17 + x-default) + FAQPage; Preply não tem hreflang no /pt/.
- Dos dois, o italki é o que mostra mais prova concreta (vídeo do professor, preço, aulas dadas, Trustpilot).
