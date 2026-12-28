# Duolingo - home (auditada em 2026-12-17)
Capturas: duolingo-pt-pc.png, duolingo-pt-se.png, duolingo-en-pc.png, duolingo-en-se.png. Dados brutos em raw/. Sem cookie banner visível nas capturas; nada de conta/login/formulário foi usado.

## 1. Técnico
| | pt | en |
|---|---|---|
| Endereço final | https://pt.duolingo.com/ (subdomínio por idioma; www com Accept-Language pt-BR NÃO redirecionou, mas serviu uiLanguage "pt" com canonical www) | https://www.duolingo.com/ |
| title (renderizado) | "Duolingo - O jeito de aprender mais popular do mundo" | "Duolingo - The world’s most popular way to learn" |
| meta description | "Cursos gratuitos, divertidos e eficazes. Aprenda idiomas e muito mais com lições rápidas, baseadas na ciência e personalizadas para você." | "Free, fun, and effective courses in languages and more. Learn with quick, science-based lessons personalized to you." |
| H1 | "O jeito mais divertido de aprender idiomas, xadrez e muito mais!" (há mais 2 H1: "aprenda onde e quando quiser", "aprenda um idioma com o duolingo") | "The most fun way to learn languages, chess, and more!" (+ "learn anytime, anywhere", "learn a language with duolingo") |
| H2 | grátis. divertido. eficaz. / baseado na ciência / mantenha a motivação / aprendizado feito para você / duolingo english test | free. fun. effective. / backed by science / stay motivated / personalized learning / duolingo english test |
| hreflang | 34 idiomas, cada um em seu subdomínio (pt.duolingo.com, es., fr., de.... zh = duolingo.cn, nl = nl-nl.), en = www, **x-default = www.duolingo.com** | igual |
| canonical | https://pt.duolingo.com/ | https://www.duolingo.com/ |
| JSON-LD | só `Organization` (nome, logo, sameAs das redes) | igual |

**HTML cru (curl, o que o Google lê antes do JS):** é uma casca vazia de ~11 KB (SPA React): `<div id="root"></div>`, `<title>Duolingo</title>` (!), meta description genérica ("Duolingo é a forma mais popular do mundo de aprender idiomas. É 100% gratuito, divertido e científico..."), hreflang e canonical presentes, og:title "Aprenda um idioma grátis". Nenhum H1/H2 nem texto no HTML cru; o JSON-LD e o título definitivo só aparecem depois do JavaScript. Há `<noscript>` com redirect para /nojs/splash.

## 2. Primeira tela
- Computador: logo "duolingo" (verde) à esquerda; botão no topo à direita "COMECE AGORA" (pt) / "GET STARTED" (en); ao centro à esquerda a ilustração (grupo de personagens + coruja Duo verde sobre um celular/moedas), à direita o H1 e dois botões: principal verde "COMECE AGORA" e secundário (contorno) **"JÁ TENHO UMA CONTA"** (en: "I ALREADY HAVE AN ACCOUNT"). O "Entrar" é esse botão secundário, não um link de cabeçalho.
- Subtítulo: não há. Só H1 + botões.
- Logo abaixo, faixa horizontal rolável de idiomas com bandeira: pt "INGLÊS, XADREZ, ESPANHOL, FRANCÊS, ALEMÃO, ITALIANO, JAPONÊS, COREANO, CHINÊS (SIMPLIFICADO)" (9, adaptada ao Brasil); en: ENGLISH, CHESS, MATH, SPANISH, FRENCH... até ZULU (~44, inclui Klingon, High Valyrian, Navajo etc.).
- Seletor de idioma do site: só no rodapé ("Idioma do site:" com 34 idiomas, em texto), não no topo.
- Celular (iPhone SE): logo, ilustração, H1 em 4 linhas, botão verde "COMECE AGORA"; o resto (a ilustração ocupa cerca de metade da tela) - o botão "JÁ TENHO UMA CONTA" fica abaixo da dobra.

## 3. Seções (ordem)
1. Hero: ilustração + H1 + "COMECE AGORA" / "JÁ TENHO UMA CONTA".
2. Faixa de idiomas com bandeiras.
3. "grátis. divertido. eficaz." (ilustração de celular com #1).
4. "baseado na ciência".
5. "mantenha a motivação" (chama de sequência, cartões).
6. "aprendizado feito para você" (IA).
7. "aprenda onde e quando quiser" + selos App Store / Google Play, celulares flutuando.
8. Faixa azul-escura Super Duolingo: "TESTE UMA SEMANA GRÁTIS" (en: "TRY 1 WEEK FREE"; arte "POWER UP WITH SUPER DUOLINGO").
9. "duolingo english test" + botão "CERTIFIQUE O SEU INGLÊS".
10. CTA final verde: "aprenda um idioma com o duolingo" + "COMECE AGORA", coruja com tesouro.
11. Rodapé com muitos links (Método, Eficácia, Pesquisa, Imprensa, Investidores...) e seletor de idioma.

## 4. Gatilhos (texto exato)
- Gratuidade: "grátis. divertido. eficaz."; (og) "É 100% grátis, divertido e cientificamente comprovado."
- Autoridade/ciência: "Aprender com o Duolingo é divertido, e pesquisas comprovam que funciona mesmo!"; "baseado na ciência: Combinamos metodologias baseadas em pesquisas com um conteúdo encantador para criar cursos eficazes que ensinam leitura, escrita, escuta e fala!"; "O melhor da inteligência artificial e da ciência da linguagem". Links de rodapé "Método", "Eficácia", "Pesquisa" (levam a páginas com estudos) - a home em si não cita estudo, universidade nem número.
- Gamificação: "você ganha pontos e desbloqueia novos níveis"; "recursos que parecem de jogo, desafios divertidos e lembretes do nosso mascote simpático, a coruja Duo".
- Facilidade: "lições rápidas e curtinhas"; "aprenda onde e quando quiser".
- Personalização: "lições... feitas sob medida para ajudar você a aprender no nível e ritmo certos".
- Hábito/medo de perder: só sugerido (chama na ilustração, "lembretes do ... Duo"); sem urgência explícita.
- Prova social: NENHUMA na home vista (sem nº de usuários, notas das lojas, depoimentos, logos de imprensa). A única "prova" é o título "O jeito de aprender mais popular do mundo" (title/meta, não na tela).
- Escopo ampliado: "idiomas, xadrez e muito mais" (matemática e xadrez; en lista "CHESS, MATH").

## 5. Compra
Só um bloco: faixa "Super Duolingo" com "TESTE UMA SEMANA GRÁTIS" (en: "TRY 1 WEEK FREE"). Sem preço, sem planos, sem garantia, sem desconto na home. Rodapé: "Super Duolingo", "Dê o Super Duolingo de presente", "Duolingo Max". Estratégia: a home vende "grátis" e deixa a venda do Super para dentro do app.

## 6. Celular x computador
Botões de loja "Baixe na App Store" / "DISPONÍVEL NO Google Play" aparecem numa seção ("aprenda onde e quando quiser") nos dois; o meta `apple-itunes-app` (smart banner da App Store, app-id 570060128) existe no HTML. No celular o hero fica compacto (botão principal visível, "já tenho conta" abaixo da dobra). O botão do cabeçalho no PC não aparece na captura do celular no topo.

## 7. Diferencial
Mascote (coruja Duo) e identidade de jogo tão fortes que a página quase não argumenta: um H1 simples, "grátis" e uma ilustração, e já pede o clique; pt e en são a mesma página com a lista de idiomas adaptada ao país.

## Observações para a Brune
- A página em pt tem só 4 argumentos curtos, sem números; a força está no reconhecimento da marca (não replicável).
- SEO: HTML cru vazio e `<title>` "Duolingo" - o Google depende de renderizar JS; mesmo assim hreflang + x-default bem feitos (subdomínio por idioma).
