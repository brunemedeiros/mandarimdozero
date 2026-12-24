# O que o Google mostra hoje para as buscas do app (2026-12-17)

Pesquisa feita com a busca padrão da web, sem ferramentas pagas. Isto é uma foto de um dia, não uma medição.

**O que NÃO dá para saber por esta pesquisa:**
- Volume de busca (quantas pessoas buscam). Não inventei número.
- Posição exata de cada site. A busca devolve uma lista, mas não garante a ordem do Google.
- As caixas "As pessoas também perguntam" ao vivo. Não apareceram. As perguntas abaixo vêm de artigos que aparecem no topo (títulos como "quanto tempo demora", "como aprender sozinho"). Rótulo: **Question-mining fallback (live Google PAA box hidden in WebSearch)**.
- Resultado pode mudar com o lugar e o histórico de quem busca.

## Tabela por busca

| Busca | O que aparece no topo | Intenção dominante | Perguntas que aparecem | Chance da página inicial |
|---|---|---|---|---|
| aprender francês online | Escolas e plataformas com professor (Berlitz, Lingoda, italki, Verbling), blogs de dicas (MosaLingua, Eurodicas), listas de cursos grátis (Catraca Livre, Alison) | Achar curso ou professor, e também grátis | Como aprender francês online e de graça? Qual o melhor curso? | Baixa |
| app para aprender francês | Páginas da App Store (Mondly, Nemo, Voc App, Tobo, Bilinguae) e o app MosaLingua | Escolher um app (a loja de apps domina) | Qual app é melhor? Qual é grátis? | Baixa: o app é de navegador e não está na loja |
| aprender francês grátis | Apps com versão grátis (Mondly, Nemo, MosaLingua Lite), cursos grátis (Alison, TV5 Monde), listas "grátis" (Catraca Livre), PDFs | Grátis, com medo de "grátis" que cobra depois | Dá para aprender francês de graça? Quais cursos grátis existem? | Média: "grátis" é o nosso ponto forte, mas precisa de artigo/página de curso |
| aprender chinês online | Blogs (MosaLingua, Catraca Livre, Superprof, ExpatDen), LingQ, plataformas de professor (italki, Languatalk), curso em Hotmart | Aprender sozinho e achar professor, misturados | Dá para aprender chinês online? Online ou sala de aula? | Baixa |
| aprender mandarim app | Blogs com lista de apps (Superprof, Projeto Agatha, Catraca Livre, EF), páginas de loja (Readle, Tapper, Lengo), notícia sobre o Duolingo | Comparar apps (lista "melhores") | Qual o melhor app de mandarim? Qual serve para iniciante? | Baixa: quem manda são as listas |
| app de idiomas grátis | Só páginas da App Store: Busuu, LingQ, Duolingo, Mondly, Babbel, Drops, Tandem, MosaLingua, Rosetta Stone | Escolher um app grande e conhecido | Qual app é realmente grátis? | Muito baixa: busca de marcas grandes |
| learn Brazilian Portuguese online | Busuu, Rosetta Stone, Pimsleur, Babbel, vários cursos Udemy, guias (FluentU, City Lit, Preply) | Aprender sozinho com curso estruturado, e comparar | Qual curso cobre o português do Brasil (e não o de Portugal)? | Baixa a média: o beta é pequeno, mas o ângulo "do Brasil, de uma professora brasileira" é raro |
| learn Brazilian Portuguese app | Páginas da App Store (Mondly, Nemo, BossaFlow, FunEasyLearn, Vidalingua, frases de viagem) | Escolher app (loja domina) | Qual app é grátis? Qual usa repetição espaçada? | Baixa, mas há espaço: poucos citam "português do Brasil" com revisão |
| Brazilian Portuguese flashcards | Digital Dialects, Rosetta Stone (cartões), Brainscape, FlashApp, Agile Fingers | Cartões grátis para estudar já | Dá para estudar cartões com áudio e repetição espaçada? | **Média a boa**: é o que o beta já faz (revisão com cartões) |
| Perguntas de apoio ("quanto tempo demora", "como aprender sozinho", "é difícil?") | Blogs de MosaLingua, LingQ, Eurodicas, Berlitz, Superprof; em inglês Preply, Ling, Clozemaster, Migaku | Informação antes de decidir | Quanto tempo demora? É difícil? Só app basta? | Só com artigos de blog, não com a página inicial |

## Achados principais

1. **Apps de loja dominam as buscas de "app".** Em "app para aprender francês", "app de idiomas grátis" e "learn Brazilian Portuguese app", o topo é App Store. Nosso app roda no navegador. A página inicial não vai ganhar essas buscas sozinha.
2. **"Online" e "como aprender" são buscas de blog e de escola.** Quem aparece são artigos e escolas com professor. A página inicial de um app tem pouca chance aqui; artigos e páginas por curso teriam mais.
3. **"Grátis" aparece em tudo, com desconfiança.** Os resultados avisam que muitos "grátis" cobram depois. Dizer claro o que é grátis (e o que não existe de pago ainda) é um ponto a favor.
4. **A professora de verdade é um diferencial pouco visível na busca.** Quem aparece com professor são marketplaces (italki, Preply) e escolas. App + professora brasileira, com cartões das aulas dela no app, não apareceu em nenhum resultado.
5. **Revisão espaçada é citada como o que falta nos apps.** Um guia de francês diz que sem revisão a pessoa esquece. Em inglês, "flashcards" e "repetição espaçada" aparecem em Brainscape, FlashApp e frases de viagem. Casa com a promessa do app.
6. **Português do Brasil é um detalhe que importa.** Os resultados em inglês avisam que alguns cursos ensinam o português de Portugal. "Brazilian Portuguese" e "do Brasil" no texto da `/en/` são palavras que o leitor procura.

## Recomendações para a página inicial

### Palavras que devem aparecer (título, subtítulo, primeiros parágrafos)
- pt: "aprender francês", "aprender chinês" ou "mandarim", "lições curtas", "grátis", "revisão", "professora", "cartões".
- en: "Brazilian Portuguese", "flashcards", "spaced repetition", "free", "real teacher", "short lessons".
- Importante: o título escolhido ("Aprenda idiomas com lições curtas e uma professora de verdade por trás") não tem o nome de nenhum idioma. A busca é por "francês" e "chinês". Sugestão: manter o título e pôr "francês e chinês" logo no subtítulo ou na linha abaixo, e na `<title>` da aba do navegador (sem mexer no título da tela).

### Título e subtítulo
- pt, título (mantido): **Aprenda idiomas com lições curtas e uma professora de verdade por trás**
- pt, subtítulo: "Francês e chinês, com revisão na hora certa para você não esquecer. Comece grátis."
- Texto da aba (title): "Aprender francês e chinês grátis, com lições curtas e revisão | Prof. Brune"
- en, título: **Learn Brazilian Portuguese with short lessons and a real teacher behind them** (ajustar com a dona se quiser manter o formato do pt)
- en, subtítulo: "Short lessons with audio and flashcards that come back at the right time. Start free."
- Texto da aba (title): "Learn Brazilian Portuguese free: short lessons and flashcards | Prof. Brune"
- Atenção: em inglês o português está em beta (só revisão com cartões, lições em breve). Dizer "lições em breve" na página para não prometer o que não existe. Usar "flashcards" com mais força que "lessons" por enquanto.

### FAQ (perguntas tiradas do que o Google mostra)

**pt**
1. É grátis de verdade? (resposta com o que é grátis hoje e o que ainda não existe de pago)
2. Preciso baixar um aplicativo? (roda no navegador, no celular e no computador)
3. Dá para aprender francês e chinês só com o site? (honesta: ajuda muito, e a fala precisa de prática; a professora dá aulas particulares para quem quiser)
4. Como funciona a revisão na hora certa? (cartões voltam quando você está perto de esquecer)
5. Quanto tempo por dia preciso estudar? (lições curtas; sem prometer prazo de fluência)
6. Quem está por trás do site? (Prof. Brune, poliglota, alunos dela recebem os cartões das aulas)

**en**
1. Is it really free?
2. Do I need to download an app? (it runs in the browser)
3. Is this Brazilian Portuguese or European Portuguese? (do Brasil; destaca o que os resultados avisam)
4. Can I learn Portuguese with flashcards only? (hoje só revisão com cartões; lições em breve)
5. How does the spaced repetition work?
6. Who made this? (a teacher, not a company)

Aplicar `FAQPage` em dados estruturados só se as respostas estiverem visíveis na página.

### Para a Brune decidir
- Falar de Duolingo, Busuu, etc. na página não ajuda. A busca de "app de idiomas grátis" é de marcas; deixar essa disputa de lado.

## O que fica para páginas próprias de curso (futuro)

A página inicial é a porta de entrada e vale para quem já conhece a Brune ou chega pelo nome. Para ganhar nas buscas abaixo, o melhor seria uma página por assunto:

- `/aprender-frances/` (pt): "aprender francês online", "aprender francês grátis". Chance real, porque "grátis" é o que o Google mostra misturado a apps e blogs.
- `/aprender-chines/` (pt): "aprender chinês online", "aprender mandarim app". Hoje dominado por listas e blogs; página de curso com lição de amostra e pinyin teria que competir com isso.
- `/en/learn-brazilian-portuguese/` (en): "learn Brazilian Portuguese online". Só quando as lições existirem.
- `/en/brazilian-portuguese-flashcards/` (en): a de maior chance. Pode ser aberta já, com um conjunto de cartões de amostra com áudio, porque o beta já faz isso e a concorrência são sites simples (Digital Dialects, Brainscape).
- Artigos de blog (quanto tempo demora, é difícil, como aprender sozinho): atendem as perguntas que aparecem e podem levar ao app. Não precisam ser feitos agora.
- Cada página própria de curso tem que seguir a regra do site: nasce em pt-BR e en no mesmo lote.

## Limites desta pesquisa
- Sem volume de busca, sem posição exata, sem as caixas ao vivo do Google, sem recortes por cidade.
- Muitos dos resultados são sites de empresas que vendem os próprios cursos ou usam links de afiliado.
- Uma consulta por termo; os resultados mudam com o tempo.
- Não analisei a página atual do app nesta tarefa; o foco foi o que o Google mostra.
