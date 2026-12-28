# Memrise (memrise.com) - auditoria da página inicial (coletado em 2026-12-17)

Capturas: memrise-pt-pc.png, memrise-pt-se.png, memrise-en-pc.png, memrise-en-se.png.
O aviso de cookies ("Eu aceito" / "I agree", sem botão de recusar) NÃO foi fechado: cobre parte da captura do celular (memrise-pt-se.png). Nenhuma conta criada, nenhum login.

## 1. Técnico
| | PT-BR | EN |
|---|---|---|
| URL final | https://www.memrise.com/pt-br/ | https://www.memrise.com/ (inglês na raiz) |
| Idioma | PASTA (`/pt-br/`, `/pt-pt/`, `/es-mx/`, 23 versões); sem redirecionamento automático por Accept-Language (pt-BR na raiz continuou em inglês, 200) | raiz |
| title | "Aprenda um idioma. Conheça o mundo. \| Memrise" | "Learn a language. Memrise is authentic, useful & personalised." |
| meta description | "Aprenda um idioma com milhares de videoclipes de falantes nativos, além de jogos super divertidos e eficazes para praticar. Comece a estudar hoje mesmo na web ou com nosso app!" | "Memrise is a language learning app for people who have a specific reason to learn. Trusted by 80 million learners ... Unlike gamified apps with robotic voices, it's built around real native-speaker videos - so you learn to speak like real people." (longa, ~450 caracteres) |
| H1 | "Aprenda um idioma de verdade" | "Understand native speakers. Sound more like them." |
| H2 | "Como funciona?", "Por que escolher o Memrise?", "Uma conta 12 idiomas Vários dispositivos", "Os usuários do Memrise compartilham suas histórias de sucesso", "O Memrise é para mim?" | "Hear it. Learn it. Copy it.", "Real native speaker videos, less robotic voices", "Try it yourself", "Learn from real people. Just like real people do.", "Is Memrise for me?" (H3: Hear it / Learn it / Copy it / Approved by the locals / Sound like the locals) |
| hreflang | 23 idiomas (ar, de, en, es, es-mx, fa, fr, hi, id, it, ja, ko, nl, no, pl, pt-br, pt-pt, ru, sv, tr, vi, zh-hans, zh-hant); SEM x-default | igual |
| canonical | https://www.memrise.com/pt-br/ | https://www.memrise.com/ |
| JSON-LD | FAQPage (7 perguntas, com preço) | FAQPage + Organization (legalName Memrise Limited) |
| Texto no HTML cru? | Sim (curl traz o H1 e as FAQs). Observação: a versão PT é uma página de design mais antigo e diferente da EN (as duas não são tradução uma da outra). | Sim |

## 2. Primeira tela
- PT: fundo creme. Título "Aprenda um idioma de verdade" (sublinhado azul pincelado). Subtítulos: "Frases úteis para a vida real." e "Aprenda com vídeos de falantes nativos." Seletor "Escolha seu idioma" e botão "Vamos lá!". Faixa de números: "12 IDIOMAS", "4.8 / 177 mil avaliações", "60 milhões DE USUÁRIOS".
- EN: título "Understand native speakers. Sound more like them." Subtítulo: "Thousands of short videos of native speakers, so you can learn the language the way they really speak it." Linha "I want to speak" com atalhos (Spanish, French, German, Japanese, "+ 145 more") e "80M learners | All levels | 1.5M ratings". Há um cartão de vídeo/frase demo ("¡Estupendo! / Great!", "SPANISH • MEXICO").
- Topo (PC): logo MEMRISE (mascote não vi, só logotipo), "Idiomas", "Cursos", "Livro de frases", "Blog do Memrise", "Log in" (EN: "Languages, Courses, Phrasebooks, Blog, Log in") e botão amarelo "Começar a aprender" (EN "Start learning"). Seletor de idioma do site ("Select page language") no topo.
- Botão principal: amarelo "Começar a aprender"/"Vamos lá!"; "Log in" é link de texto.
- Celular: botão amarelo "Começar a aprender" no topo + menu hambúrguer; o banner de cookies cobre o meio da tela.

## 3. Seções na ordem
PT: 1) hero + números; 2) "Como funciona?" 4 pontos + "Escolha um curso para iniciar"; 3) "Por que escolher o Memrise?" 4 blocos (técnicas de memorização, 2x mais rápido, imersão, tópicos); 4) "Uma conta / 12 idiomas / Vários dispositivos" + "Cadastre-se hoje mesmo!"; 5) "Os usuários do Memrise compartilham suas histórias de sucesso": 6 depoimentos em carrossel; 6) FAQ "O Memrise é para mim?" (7 perguntas); 7) CTA "Começar a aprender"; 8) rodapé com cursos e livros de frases por idioma.
EN: 1) hero + escolha do idioma; 2) "Hear it. Learn it. Copy it." (método em 3 passos); 3) "Real native speaker videos, less robotic voices" (demo de vídeos com falantes, "Approved by the locals", "Sound like the locals"); 4) "Try it yourself" (mini-demo interativo: ouça, toque no microfone e repita); 5) "Learn from real people..." 3 depoimentos anônimos; 6) FAQ; 7) CTA "Start learning"; 8) rodapé enorme (muitas línguas, CEFR Levels, Community Courses).

## 4. Gatilhos
- Prova social PT: "60 milhões DE USUÁRIOS" (hero) mas "mais de 80 milhões de alunos" no FAQ (números inconsistentes na mesma página); "4.8 | 177 mil avaliações"; 6 depoimentos com nome (ex.: "Muito bom o app. Já sou fluente em inglês e agora nesse app estou me dedicando a aprender mandarim...", "Pedro Fernandes", "Liza Prado"...), em português do Brasil e com nomes/@ de usuário de loja de apps. EN: "80M learners", "1.5M ratings", 3 depoimentos assinados só "Memrise learner".
- Autoridade/ciência: "Técnicas de memorização cientificamente comprovadas", "algoritmo desenvolvido com o melhor da ciência cognitiva", "Duas vezes mais rápido do que aprender em uma sala de aula"; EN: "Approved by the locals: All our words and phrases are approved by native speakers".
- Diferencial/promessa: "Aprenda com vídeos de falantes nativos", "Experiência imersiva. Aprenda como se estivesse lá", "Não perca tempo com frases que ninguém usa na vida real"; EN: "Memrise teaches you how people actually speak. Real native video. Smart review. Private AI practice. We help you sound natural, not textbook." (FAQ); "learners who spend 15 minutes a day... can confidently have a basic conversation in 2 months."
- Facilidade: "Uma conta, 12 idiomas, vários dispositivos"; "Do I need to know anything before I start? Not at all."
- Gamificação: PT cita "jogos super divertidos" (meta) e "Desafios em jogos que treinam suas habilidades"; EN se posiciona CONTRA os apps gamificados ("Unlike gamified apps with robotic voices").
- Personalização: title EN "authentic, useful & personalised", meta EN "for people who have a specific reason to learn... passing an exam, speaking confidently at work, building relationships".
- Sem urgência ou medo de perder.

## 5. Compra/assinatura
- Não há tabela de preços nem botão de Premium na página. O preço só aparece no FAQ (JSON-LD/HTML): PT: "O plano grátis dá acesso a todos os idiomas e lições de vocabulário, com mais de 70 mil vídeos de falantes nativos... Em 2025, o Memrise contava com 370 mil assinantes do Memrise PRO, garantindo acesso ilimitado e sem anúncios às práticas de conversação com IA, além de exercícios de gramática e de conjugação verbal. Em 2026, os planos do Memrise estão custando R$ 61,90 na assinatura mensal, R$ 259,90 na anual e R$ 1.099,90 na versão vitalícia." (preço em reais, FAQ "E quanto vai me custar?"). EN: "You can start learning for free. Our paid plan unlocks extra features, but building confidence doesn't have to cost a thing." (sem valores). Rodapé tem link "Planos"/"Plans".
- Sem teste grátis, garantia ou desconto visível.

## 6. Celular
- Rodapé tem "App móvel"/"Mobile app". Os botões das lojas não apareceram na primeira tela nem como seção própria nos textos coletados (só link de rodapé); o CTA principal leva ao cadastro web ("Desktop browser" aparece como rótulo na seção "Vários dispositivos" da versão PT).
- No iPhone SE o botão amarelo "Começar a aprender" fica no topo junto do menu; o banner de cookies cobre metade da tela até aceitar.

## 7. Diferencial
Tudo é ensinado por vídeos curtos de falantes nativos reais (sotaques e ritmo naturais) em vez de voz robótica, com o argumento de que "traduzir diz o que significa, o nativo mostra como soa".
