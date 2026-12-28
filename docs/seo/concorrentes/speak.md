# Speak (speak.com) -- auditoria da página inicial (2026-12-17)

Capturas: speak-pt-pc.png, speak-pt-se.png, speak-en-pc.png, speak-en-se.png. Textos: speak-pt-text.txt, speak-en-text.txt. HTML cru: speak-raw-en.html, speak-raw-ptbr.html.
ATENÇÃO: a versão /pt-br é para brasileiros aprendendo INGLÊS (não é a mesma página da EN, que ensina espanhol, francês, coreano etc. a quem fala inglês). As duas têm conteúdo e H1 diferentes.

## 1. Técnico
| | PT | EN |
|---|---|---|
| URL final | https://www.speak.com/pt-br (sem redirecionamento automático por Accept-Language: curl com pt-BR em `/` ficou em `/`; /pt e /pt-BR dão 404 -- só minúsculo `/pt-br`) | https://www.speak.com/ |
| Estrutura | PASTA, sem uniformidade (/ko, /jp, /es, /zh-tw, /hk, /fr, /de, /pt-br) | raiz |
| `<title>` | Speak - Uma nova forma de aprender idiomas | Speak - The language learning app that gets you speaking |
| meta description | Fale sobre o que quiser e receba feedback instantâneo da IA de ensino de idiomas mais avançada do mundo. | Speak is the first & only app that lets you get real conversational practice without needing a live tutor on the other end. And we build some serious AI tech to make that possible. |
| H1 | O app que ajuda você a falar inglês | Good things happen when we Speak |
| canonical | AUSENTE | AUSENTE |
| hreflang | en, ko, ja, es, zh-hant, zh-hk, fr, de, pt (=/pt-br) + x-default = raiz (tags duplicadas no HTML) | idem |
| JSON-LD | NENHUM na /pt-br | Organization, WebSite, FAQPage (~18 perguntas) |
| `<html lang>` | "en" (errado na versão PT) | en |
| Texto no HTML cru? | SIM (hero e seções estão no curl) | SIM |

H2 (PT): Você precisa falar em voz alta para aprender um idioma. / Apresentando o Speak Tutor. O melhor professor de inglês do mundo. / Torne-se fluente com o sistema mais avançado em aprendizagem de idiomas / Milhões de pessoas adoram o Speak / Perguntas Frequentes / Aprenda um novo idioma hoje mesmo.
H2 (EN): Don't just learn languages, start speaking them / Three steps to spoken fluency / "The only way to learn a language is to speak it" / Built by Experts. Powered by AI / Millions of people love Speak / Frequently Asked Questions / Start learning a new language today.

## 2. Primeira tela
EN (computador): menu flutuante arredondado: logo SPEAK | "Explore" (menu) | seletor "English" | botão azul **"Get Started →"**. Título "Good things happen when we Speak"; subtítulo "An expert-crafted curriculum, personalized by AI. Speak a new language with confidence, one real conversation at a time."; botão principal **"Start Speaking for free"**; sem botão secundário. Visual: foto de três pessoas à mesa de café com cartão sobreposto: onda de áudio + frase em francês "C'est la première fois que je voyage ici" (parte destacada em verde) e tradução "This is my first time traveling here". Logo abaixo, selos em louros: "Featured by Apple - App of the Day", "Best Language App - Wirecutter", "Awarded Google Play - #1 App Self-Development". Sem botão "Entrar" visível no topo (login não aparece; FAQ manda criar a conta em "Get Started" e depois baixar o app).
PT (computador): título "O app que ajuda você a falar inglês"; subtítulo "Fale em voz alta, receba feedback instantâneo e torne-se fluente com o professor de idiomas equipado com a IA mais avançada do mundo."; botão "Comece já" (topo: "Comece já →"). Sem selos de louros no texto extraído. Visual: celular com chat em português/inglês ("Hey, how's it going?").
Seletor de idiomas do site: 10 idiomas (Português, English, 한국어, 日本語, Español, 繁體中文, 繁體中文 (HK), 简体中文, Français, Deutsch).

## 3. Seções (EN, ordem)
1. Hero. 2. Selos: Apple App of the Day / Wirecutter / Google Play. 3. "Don't just learn languages, start speaking them" + "Available in Korean, Japanese, French, Spanish, Italian, English, Chinese". 4. "THE SPEAK METHOD -- Three steps to spoken fluency": LEARN ("Built around how people actually talk") / PRACTICE ("Repeat it until you feel confident") / APPLY ("Real conversation. No pressure."). 5. Citação "The only way to learn a language is to speak it" + CTA "Start Speaking for free" + depoimento de Jessica Park. 6. "Built by Experts. Powered by AI": "crafted by language education experts -- real teachers who know what it takes to move from hesitant to fluent... Hear directly from the people who built it." (vídeos/cards de especialistas). 7. Simulação de diálogo (cartões "Making reservations" etc.). 8. "Millions of people love Speak": 4.8 / 15M+ + carrossel de ~12 avaliações. 9. FAQ longo (começar, grátis?, preço, o que é, OpenAI, método, vs Duolingo...). 10. CTA final "Start learning a new language today". 11. Rodapé: App Store, Google Play, "Gift Speak", idiomas.
PT (ordem): hero; "Você precisa falar em voz alta..."; "Speak Tutor" com 4 benefícios (motivado, falar sobre qualquer coisa 24/7, relação personalizada); depoimento Jessica Park; "Torne-se fluente com o sistema mais avançado" (diálogos Jake/Audrey/Eric); "Milhões de pessoas adoram o Speak: 4.8 / 10M+ Downloads" + avaliações; FAQ (5); CTA "Comece seu teste grátis"; rodapé com iOS/Android, "Dê o Speak de presente".

## 4. Gatilhos de desejo (texto exato)
- **Foco em falar/medo de falar**: "Don't just learn languages, start speaking them"; "Real conversation. No pressure." / "Receive feedback on what actually matters, and the freedom to go again"; review: "this app is like having a personal tutor, without the anxiety of an actual person, judging your skills".
- **IA/personalização**: "An expert-crafted curriculum, personalized by AI"; PT: "O Speak Tutor é seu professor de idiomas personalizado, dedicado a ajudá-lo 24/7"; Jessica Park: "It feels like it understands my motivations at a deep level and every lesson is made just for me."
- **Prova social**: EN "4.8 Rating / 15M+ Downloads" ("Millions of people love Speak"); PT "4.8 / 10M+ Downloads" (número desatualizado na versão PT); ~12 avaliações com nome de usuário e data, incluindo comparações com concorrentes ("Far surpasses, Babbel and Rosetta Stone"; "Within the first few minutes I was like hell yea Duo can KMA this is real learning").
- **Prêmios/imprensa (só EN)**: "Featured by Apple - App of the Day", "Best Language App - Wirecutter", "Awarded Google Play - #1 App Self-Development".
- **Autoridade**: "Built by Experts. Powered by AI ... real teachers"; "The Speak Method" (método proprietário em 3 passos); FAQ: "Speak has a partnership with OpenAI... backed by the OpenAI Startup Fund".
- **Resultado concreto (depoimento)**: "I took Spanish classes for seven years, I used Duolingo, I used Pimsleur... yet I still struggled to speak" (resolve a dor "estudo mas não falo"). Review: "Easily the most effective Spanish app I've used".
- **Contra-posicionamento explícito** no FAQ: "How does Speak compare to Duolingo?".
- Sem urgência/escassez, sem streak/gamificação na página.
- PT: depoimentos traduzidos de usuários coreanos (nomes em hangul, "Eu era o típico coreano...") = localização fraca; aparecem datas de 2023.

## 5. Gatilhos de compra
- EN: "Start Speaking for free" (botão), "Get Started". FAQ: "Is Speak free? Speak offers a 7-day free trial so you can explore the app before your subscription begins." "How much does Speak cost? ... 7-day free trial, after which a paid subscription is required... Pricing varies by plan, region... Speak Premium ... Speak Premium Plus -- everything in Premium, plus unlimited personalized lessons, custom review built from your mistakes, Made for You lessons, and the full Speak Tutor experience." "You can start with the 7-day free trial and cancel before it ends if Speak isn't right for you." SEM preço numérico na página.
- Atenção: o botão diz "for free" mas o FAQ revela que é teste de 7 dias e depois exige assinatura.
- PT: botão "Comece já"; CTA final "Comece seu teste grátis"; FAQ "O Speak é completamente grátis? O Speak oferece 7 dias grátis aos novos usuários para que possam experimentar todas as funções do app!". Sem preço. Rodapé "Dê o Speak de presente" (presente).
- Depoimento de compra: "Tried it for a week and then happily signed up, worth every penny".

## 6. Celular
- iPhone SE PT: topo com logo + botão "Comece já →"; H1 "O app que ajuda você a falar inglês"; subtítulo igual; botão "Comece já"; mockup de celular com chat. Layout empilhado, mesma mensagem do PC.
- Lojas: só no rodapé (App Store, Google Play; "Baixar iOS / Android" na PT). FAQ PT: "Baixe nosso app no Google Play Store ou na App Store da Apple". Nenhum botão de loja na primeira tela; o fluxo EN pede criar conta no site antes de baixar.

## 7. Diferencial em 1 frase
Um "professor de IA" com quem se conversa em voz alta desde a primeira lição, com método proprietário Learn-Practice-Apply e currículo feito por professores, vendido como a cura para quem estuda anos mas trava na hora de falar.
