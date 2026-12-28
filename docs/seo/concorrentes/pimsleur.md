# Pimsleur (pimsleur.com) - auditoria da pagina inicial
Data da coleta: 2026-12-17. Capturas: pimsleur-en-pc.png, pimsleur-en-se.png, pimsleur-pt-pc.png, pimsleur-pt-se.png (as de pt sao iguais as de en, ver abaixo). Dados brutos: dump-pimsleur-en.json, dump-pimsleur-pt.json, raw-pimsleur-*.html.

## 1. Tecnico
- **Nao existe versao em portugues do Brasil.** `/pt` com Accept-Language pt-BR redireciona para `https://www.pimsleur.com/` (mesma pagina, em ingles; HTML cru 1.487.809 bytes nos dois casos). Sem redirecionamento por idioma, sem subdominio/pasta/parametro. O produto e feito "para falantes de ingles" ("50+ languages for English speakers, and 15 versions of English").
- title: "Learn New Languages Online: Effective Programs for Beginners"
- meta description: "Learn languages online with Pimsleur's effective language learning programs. Start learning another language in a fun way at your own pace. Sign up today!"
- canonical: https://www.pimsleur.com/
- hreflang: so `en-us` e `x-default`, ambos para a home. Nenhum outro idioma.
- JSON-LD: (1) `SoftwareApplication` "Pimsleur" com 2 `Offer` (Google Play, nota 4.3/5; Apple App Store, nota 4.7/5, ratingCount 31477); (2) `EducationalOrganization` (logo, imagens, sameAs com redes e lojas, endereco NY, contactPoint). Sem Review/FAQ/Course.
- H1 (so 1): "Our gift to you ..." (promocao de fim de ano, nao proposta de valor; fora da campanha o H1 muda). H2: "TOP LANGUAGES", "40% OFF", "Get Conversational Quickly with Pimsleur", "Expand your horizons. Reconnect with your Heritage. Travel with confidence.", "Learn Languages Online", "Speak like a native. Read with confidence. Enjoy.", "Why Learn Languages with Pimsleur?", "Explore Pimsleur's Language Learning Programs", "Rave Reviews for the Pimsleur Method", "Language Learning App for Everyone!", "Get Started With Pimsleur today!". H3: "My Pimsleur Story - Chavonah", "MY PIMSLEUR STORIES".
- Texto principal esta no HTML cru (confirmado: "Voice Coach", "75%", "Rave" aparecem no curl). Home renderizada no servidor.
- Aviso de cookies: fechado/recusado para a captura. Rodape tem "Your Privacy Choices" e "California Notice".

## 2. Primeira tela (PC)
- Faixa no topo: "The Gift of Language! Give a Gift Subscription" (link "Gift Subscription").
- Cabecalho: logo; menu "GIFTS", "LANGUAGES", "OUR METHOD", "GET SPECIAL OFFERS", "FREE LESSON"; "LAUNCH MY COURSE" e "MY ACCOUNT" (login/conta no canto superior direito, nao ha botao "Entrar" com esse nome); campo de busca.
- Barra azul "TOP LANGUAGES": Spanish (Latin American), French, Italian, German, Chinese (Mandarin), Japanese, Russian, See All Languages.
- Banner vermelho de Natal com presentes: "Our gift to you ..." / "40% OFF" / "Lifetime All Access!" / botao unico "Explore Deals Now". Nao ha botao secundario. O "FREE LESSON" fica so no menu.
- Imagem: foto de presentes (sazonal). Sem video na primeira tela. Seletor de idioma do SITE: so no rodape ("English" com bandeira dos EUA).
- Celular (iPhone SE): mesma ideia, faixa + logo + icone de conta + menu hamburguer + banner vermelho com o mesmo texto e "Explore Deals Now". O conteudo parece cortado na direita na captura de 320 px (faixa do topo e H1 estouram a largura), possivel problema de layout.

## 3. Secoes na ordem
1. Faixa de presente / cabecalho / idiomas principais.
2. Banner promocional (40% OFF Lifetime All Access).
3. "Get Conversational Quickly with Pimsleur": metodo em 3 passos (acordeao): Learn / Recall / Build Confidence.
4. "Expand your horizons. Reconnect with your Heritage. Travel with confidence." + "Learn Languages Online": 30 minutos por dia, telas do app (3 celulares), botao "Get Started Today".
5. "Speak like a native. Read with confidence. Enjoy.": flashcards, jogos Quick Match/Speed Round, Speak Easy, Voice Coach AI, certificado.
6. "Why Learn Languages with Pimsleur?": metodo cientifico, repeticao espacada, 50+ idiomas.
7. "Explore Pimsleur's Language Learning Programs": All Access x Premium (single language), 4 beneficios em lista.
8. Barra de idiomas repetida.
9. "Rave Reviews for the Pimsleur Method": video de depoimento + 8 "My Pimsleur Stories" + texto de autoridade (FBI etc.).
10. "Language Learning App for Everyone!" (app, modo de carro).
11. "Get Started With Pimsleur today!" + carrossel de citacoes de imprensa + depoimento ("Paul from United States").
12. Rodape (links, idiomas do site, lojas).

## 4. Gatilhos
- **Autoridade/metodo**: "Every course is based on the Pimsleur Method, a scientifically proven technique that taps into your oral and aural skills"; "Using spaced repetition, it embeds your new language into long-term memory". Metodo com marca registrada ("Pimsleur Method(TM)"). Usado por institucoes: "The Pimsleur Method is now used by the FBI, Homeland Security, State Department, Marine Corps, and Navy, Fortune 500 companies such as Mercer and Alcoa, as well as diplomats, journalists, aid workers, and business executives".
- **Imprensa** (citacoes com logo, ex. Psychology Today): "Learn French while commuting, German while jogging, Spanish while cooking-all with NO WRITTEN MATERIALS!" - Daily News; "I had the GREATEST SUCCESS with the Pimsleur method..." - Travel + Leisure; "Many people have remarked that they learned to speak another language using the Pimsleur system, when all their previous efforts failed." - Psychology Today; "Pimsleur ... boil[s] down the essential elements..." - Forbes.com.
- **Prova social**: "Millions have discovered that Pimsleur is the best way to learn a new language"; 8 depoimentos em video com nome e primeiro nome ("I feel very confident when I am speaking" - Chavonah; "It's the only app I actually felt comfortable speaking" - JiSook); aviso de transparencia: "These videos feature actual customers who were filmed as part of a Pimsleur marketing campaign. No compensation was provided." Notas das lojas no rodape: 4.7 (App Store) e 4.3 (Google Play) com estrelas, "Based on US reviews, Nov 05 2025"-tipo de nota; depoimentos de texto ("PAUL FROM UNITED STATES", "WENZDAY FROM MASSACHUSETTS: I am really starting to develop conversational fluency...").
- **Promessa de resultado/velocidade**: "Easy listening, rewarding results in just 30 minutes a day!"; "Many of our learners start speaking a new language conversationally in a matter of weeks!"; "you'll have your first conversation after your very first lesson!"; "speaking your new language in no time... with a near-native accent".
- **Facilidade/anti-estudo**: "There are no textbooks, no grammar lessons, no mindless repetition required - just easy listening"; "75% of our customers learned their new language on the go in their downtime"; hands-free (CarPlay, Android Auto), offline.
- **Concorrentes**: "If other foreign language programs didn't give you the results you desired, Pimsleur is the language learning platform for you!"
- **Gamificacao leve**: "Stay motivated with Daily Challenges", "Unlock Rewards by completing Challenges (US only)", Speed Round, certificado "suitable for framing or sharing". Tecnologia: Voice Coach AI com feedback de pronuncia. Social: "adding up to 3 users".
- **Urgencia**: campanha sazonal ("Our gift to you ... 40% OFF"). Sem contador.
- Heranca/viagem (emocional): "Reconnect with your Heritage. Travel with confidence."

## 5. Compra
- "40% OFF / Lifetime All Access!" + "Explore Deals Now" (preco nao mostrado na home). "GET SPECIAL OFFERS" no menu; "FREE LESSON" no menu (lição gratis). Gift Subscription (presente) em destaque.
- Texto de planos: "All Access subscription, which includes immediate access to all 50+ Pimsleur courses. Or ... a single language - our Premium subscription". Titulo final "Get Started With Pimsleur today!".
- Rodape: descontos "Student Discounts", "Military Discounts", "First Responder Discounts", "Educator Discounts", "Refer a Friend, Get $20", "Return Policies". Sem garantia de reembolso nem preco na home.

## 6. Celular
- Rodape com botoes "Download on the App Store" (4.7 estrelas) e "GET IT ON Google Play" (4.3). Na home mobile o topo nao tem botao de loja; foco em "Explore Deals Now". Secao dedicada "Language Learning App for Everyone!".

## 7. Diferencial (1 frase)
Metodo de audio de 30 minutos por dia, ouvindo e falando, sem textos nem gramatica, com respaldo institucional (FBI, Departamento de Estado, Marinha) e imprensa - posiciona-se como "aprender a conversar" mais que como jogo.

## Observacoes para o app da Brune
- Pimsleur nao atende pt-BR; nao ha concorrente direto em portugues na home.
- H1 promocional e fraco para SEO (e hreflang so en-us): oportunidade para uma home com H1 de proposta de valor e hreflang pt-BR/en.
- Bom modelo de prova: citacoes de imprensa com logo, depoimentos em video com aviso de transparencia, notas das lojas no JSON-LD.
