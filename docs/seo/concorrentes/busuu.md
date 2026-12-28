# Busuu (busuu.com) - auditoria da página inicial (coletado em 2026-12-17)

Capturas: busuu-pt-pc.png, busuu-pt-se.png, busuu-en-pc.png, busuu-en-se.png (cookies não bloqueavam a captura; banner não apareceu em destaque).
Nenhuma conta criada, nenhum login, nenhum formulário enviado.

## 1. Técnico
| | PT-BR | EN |
|---|---|---|
| URL final | https://www.busuu.com/pt (busuu.com redireciona para www; a raiz `/` serve 200 sem redirecionar por idioma, com Accept-Language pt-BR ou en-US) | https://www.busuu.com/en |
| Idioma | PASTA (`/pt`, `/en`, `/en-US`, `/es`...), 16 pastas | idem |
| title | "Curso de idiomas online: comece a aprender grátis - Busuu" | "Learn Languages Online: Start for Free - Busuu" |
| meta description | "Estude um novo idioma online com os cursos premiados do Busuu. Aprenda junto com falantes nativos na comunidade do Busuu." | "Study a new language online with Busuu's award-winning courses. Learn together with native speakers in Busuu's community." |
| H1 | "Aprenda idiomas para a vida real" | "Learn languages for real life" |
| H2 | "+120 milhões", "+2500 horas", "+105 milhões" (números como H2), "Adquira as competências linguísticas do mundo real", "O que o Busuu tem de diferente?", "Por que os alunos amam o Busuu", nomes dos 6 depoentes, "Por que aprender um idioma com o Busuu?", "Aprenda idiomas onde e quando quiser! Baixe o aplicativo do Busuu.", rodapé | "120+ million", "2,500+", "105+ million", "Learn real-world language skills", "What makes Busuu different?", "Why learners love Busuu", 6 nomes, "Why learn a language with Busuu?", "Learn languages anytime, anywhere! Download the Busuu app now.", rodapé |
| hreflang | 17: x-default (aponta para /en), en, en-us, ja, ko, zh, de, id, it, pl, es, tr, vi, fr, ar, ru, pt-br (/pt) | igual |
| canonical | https://www.busuu.com/pt | https://www.busuu.com/en |
| JSON-LD | NENHUM (0 blocos, nem no HTML cru nem renderizado) | idem |
| Texto no HTML cru? | Sim: o H1 e os textos aparecem no HTML do curl (página renderizada no servidor). Obs.: o curl em `https://www.busuu.com/` (raiz) trouxe outro H1, "Language skills for the conversations that count" (variação/teste A/B ou versão da raiz diferente de /en), e /en trouxe "Learn languages for real life". | Sim |

## 2. Primeira tela
- Fundo azul cheio. Título: "Aprenda [palavra que gira: Espanhol...] para a vida real" (EN: "Learn [languages] for real life"). A palavra do meio é animada em caixa escura.
- Botão principal (verde): "Aprender idiomas grátis" (EN "Learn for free"). Leva a /pt/choose-your-language.
- Abaixo do botão: selo Trustpilot, "Muito Bom" + 4 estrelas + "20.224 avaliações na Trustpilot" (EN: "Great ... 20,224 reviews on Trustpilot").
- Sem subtítulo.
- Topo: logo, "Entrar" (botão escuro, /pt/login), "Aprender idiomas grátis" (verde), "Para empresas" (roxo, B2B), seletor de idioma "PT" (EN: "EN") e menu hambúrguer.
- Imagem: no computador, colagem de celular com o app + foto de professora/nativa falando num cartão com microfone; no celular, balão de fala (mascote-ícone) e sem foto.
- Principal x secundário: o verde "Aprender idiomas grátis" é o único CTA; "Entrar" é discreto no canto.

## 3. Seções na ordem
1. Hero azul + CTA + Trustpilot.
2. "Eu quero aprender:" grade de 14 idiomas com bandeira e "26 milhões de alunos" etc. (Inglês 26 mi, Francês 5 mi, Japonês 4 mi, Alemão 4 mi, Espanhol 2 mi, Chinês 2 mi, Português 2 mi...). Cada um leva a /register?learning=xx.
3. Três números de prova social.
4. "Adquira as competências linguísticas do mundo real": carrossel de vídeos de pessoas reais falando (com botão de som) + CTA.
5. "O que o Busuu tem de diferente?" 3 cartões.
6. "Por que os alunos amam o Busuu": carrossel de 6 depoimentos coloridos.
7. "Por que aprender um idioma com o Busuu?" 4 abas + selos de prêmio + CTA.
8. "Aprenda idiomas onde e quando quiser! Baixe o aplicativo do Busuu." com botões das lojas e mockup do app.
9. Faixa animada "Novos idiomas / Novas oportunidades / Novas experiências".
10. Rodapé com links por curso ("Aprenda espanhol online"...), "Assinatura Busuu Premium", "Busuu for Business", "Resgatar voucher", Imprensa, seletor de idioma de exibição.

## 4. Gatilhos
- Prova social: "+120 milhões de usuários registrados no Busuu"; "+105 milhões de interações na Comunidade em 2024"; Trustpilot "Muito Bom, 20.224 avaliações"; alunos por idioma ("Inglês 26 milhões de alunos"); 6 depoimentos com nome, idioma aprendido e motivo ("Para o trabalho", "Para os estudos"), ex.: "Eu acabei de conquistar uma sequência de 365 dias de estudo no Busuu..."; "Eu nem saberia descrever como minha vida mudou..."; "você pode levar sua sala de aula no bolso".
- Prêmios: "Escolha dos editores - Google Play"; "Aplicativo do ano - App Store". Meta description: "cursos premiados".
- Autoridade: "lições elaboradas por especialistas" ("Aprenda gramática e competências culturais em lições elaboradas por especialistas"); "+2500 horas de aprendizagem, do nível A1 ao C1" (alinhamento CEFR). Não cita universidades nem ciência da memória nesta página.
- Comunidade/nativos: "Pessoas reais", "Suporte da Comunidade: Aprenda junto e receba feedback de outros falantes fluentes", "Aprenda o inglês do dia a dia com falantes fluentes" (o texto muda conforme o idioma-alvo).
- Facilidade/promessa: "Aprenda idiomas para a vida real", "Mais confiança para falar", "Monitore seu progresso".
- Gratuidade: "Aprender idiomas grátis" repetido em 5 botões; title "comece a aprender grátis".
- Sequência/gamificação: só aparece indiretamente no depoimento da sequência de 365 dias. Sem mascote nem XP na página.
- Sem urgência, sem medo de perder, sem personalização explícita na página.

## 5. Compra/assinatura na página inicial
Nenhum preço, plano, teste grátis, garantia ou desconto na página. Só o link do rodapé "Assinatura Busuu Premium" (EN "Busuu Premium plans") e "Resgatar voucher". A página inteira empurra para cadastro grátis; a venda do Premium acontece depois, dentro do funil.

## 6. Celular
- iPhone SE: o hero é mais simples (balão-mascote, título, botão e Trustpilot), CTA verde repetido no topo cortado ("Aprender idiomas grátis" fica cortado no cabeçalho). Sem banner de cookies visível na primeira tela.
- Botões de loja: App Store (apps.apple.com .../busuu-aprender-l%C3%ADnguas/id379968583?l=pt-BR) e Google Play (com.busuu.android.enc), na seção "Baixe o aplicativo" e no rodapé. Não há banner fixo de "baixar app" capturado.
- No computador as seções têm foto grande de falantes e colagem do app.

## 7. Diferencial
Gente real: vídeos de falantes nativos reais e uma comunidade que corrige o que você escreve e fala, tudo dentro de um curso por níveis (A1 a C1), com "grátis" como porta de entrada.
