# LingQ (lingq.com) -- auditoria da página inicial (2026-12-17)

Capturas: lingq-pt-pc.png, lingq-pt-se.png, lingq-en-pc.png, lingq-en-se.png. Textos completos: lingq-pt-text.txt, lingq-en-text.txt. HTML cru: lingq-raw-pt.html, lingq-raw-en.html.

## 1. Técnico
| | PT | EN |
|---|---|---|
| URL final | https://www.lingq.com/pt/ (`/` redireciona por idioma do navegador; curl com Accept-Language pt-BR foi para /pt/, com en foi para /en/) | https://www.lingq.com/en/ |
| Estrutura | PASTA por idioma (/pt/, /en/, /es/ ... 18 idiomas de interface) | idem |
| `<title>` | Aprenda Línguas Online com Conteúdo Real \| Aplicativo de Idiomas LingQ | Learn Languages Online with Real Content \| LingQ Language App |
| meta description | Aprenda idiomas a partir de podcasts, livros e TV que você realmente gosta. Amplie o vocabulário naturalmente com o aplicativo LingQ. | Learn languages from podcasts, books and TV you actually enjoy. Build vocabulary naturally with the LingQ app. |
| H1 | Aprenda idiomas com Séries, Podcasts e Livros que Você Ama | Learn Languages from Books / Podcasts / Movies / TV Shows (palavras alternam em animação) |
| canonical | https://www.lingq.com/pt/ (auto-referente) | https://www.lingq.com/en/ |
| hreflang | 18 idiomas: en, es, de, fr, it, pt, ja, zh-cn, zh-tw, ko, ru, sv, tr, nl, lt, el, pl, uk + **x-default = /en/** | idem |
| JSON-LD | Organization, Person x2, ContactPoint, PostalAddress; SoftwareApplication + Offer (price 0 USD) + AggregateRating (4,67; 57.370 avaliações) | idem |
| Texto no HTML cru? | SIM (H1, H2 e textos aparecem no curl, renderizado no servidor) | SIM |

H2 (PT): O Método LingQ / Mergulhe-se em conteúdo do mundo real / Dramaticamente aumente seu vocabulário / Progresso real que você pode ver e sentir / Baseado em IA. / Conteúdo sem fim. Aprendizado ilimitado. / Obtenha a extensão Importador LingQ para o seu navegador. / Junte-se a mais de 5 milhões de alunos mundo afora. / Aprenda onde quer que a vida te leve. / O que os usuários do LingQ estão dizendo. / Conforme apresentado em: / Perguntas Frequentes / Aprenda um idioma de maneira natural.
H2 (EN): The LingQ Method / Immerse yourself in real-world content / Dramatically grow your vocabulary / Real progress that you can see and feel / Powered by AI / Endless content. Unlimited learning. / Get the LingQ Importer extension for your browser / Join over 5 million learners worldwide / Learn wherever life takes you / What LingQers are saying / As featured in: / Frequently Asked Questions / Learn a language the natural way.

## 2. Primeira tela (computador)
- Menu: Sobre, Preços, Blog | seletor "PT" (globo) | **Entrar** (texto simples, canto superior direito) | **Inscreva-se gratuitamente** (botão verde). EN: About, Pricing, Blog | EN | Login | Sign Up Free.
- Título PT: "Aprenda idiomas com Séries, Podcasts e Livros que Você Ama" (palavras-chave em azul). EN: "Learn Languages from Books/Podcasts/Movies/TV Shows".
- Subtítulo em 3 bullets: "Aprenda com Netflix, YouTube, podcasts e livros" / "Toque em qualquer palavra para ver seu significado instantaneamente" / "Monitore novo vocabulário conforme você avança". (EN: "Learn from Netflix, YouTube, podcasts, and books" / "Tap any word to see its meaning instantly" / "Track new vocabulary as you go")
- Botão principal (único): "Comece a Aprender de Graça" (EN "Start Learning for Free"). Sem botão secundário na hero.
- Faixa de prova social sob o botão: "5M+ estudantes · 50+ idiomas · ★ 4.7".
- Visual: ilustração de coruja (estilo Harry Potter) sobre cartão do leitor LingQ com texto em espanhol ("En cuanto a la nueva profesora, tiene un carácter tranquilo y reservado...") com palavras destacadas (amarelo = nova, azul = marcada) e pop-up "Significados Populares: Personalidade". Mostra o produto real em uso. Sem vídeo.
- Logo abaixo: grade de bandeiras de ~20 idiomas e "Veja todos os idiomas 53" + "Comece gratuitamente!".
- Aviso de cookies: não apareceu na captura.

## 3. Seções, na ordem (PT)
1. Hero (acima). 2. Grade de bandeiras dos idiomas (Inglês, Francês, Espanhol, Japonês... até Hebraico, Turco; "Veja todos os idiomas 53"). 3. O Método LingQ: "abordagem natural e imersiva; apoiada pela ciência, projetada para a forma como o cérebro aprende". 4. Conteúdo do mundo real (podcasts, livros, TV). 5. Vocabulário (palavras em contexto). 6. Progresso mensurável. 7. IA (transforma Netflix/música em lição: transcrição, tradução, áudio). 8. Biblioteca/importação: logos Livros, Podcasts, Netflix, Tiktok, Canções, YouTube, Shorts, Spotify, Apple TV, Artigos, Disney+, Prime + categorias com contagem (Entretenimento 10,000+ lições, Cultura 10,000+, Notícias 20,000+, Estilo de vida/Ciência/Comida/Esportes 4,000+). 9. Extensão de navegador Importador (Chrome, Safari, Firefox, Edge). 10. Comunidade: cartões de alunos com "Palavras aprendidas: 19178" etc. + "Classificação média de 4,7 na App Store e Google Play." 11. Celular ("Aprenda onde quer que a vida te leve"). 12. Depoimentos (5 + citação de Steve Kaufmann). 13. "Conforme apresentado em:" logos de imprensa (imagens, nomes não aparecem no texto). 14. FAQ (7 perguntas). 15. CTA final "Aprenda um idioma de maneira natural / Leia, ouça e aprenda com conteúdos do mundo real e alcance a fluência mais rápido com o LingQ!". 16. Rodapé (Método de Steve, Para escolas/empresas/bibliotecas, Testemunhos, Loja de Presentes, Fórum, Seja um tutor, Teste de proficiência, Programa de Afiliados, Sala de Imprensa, Guia de Gramática; 10 links "Aprenda [idioma]"; selos de lojas).
O botão verde "Comece gratuitamente!" repete-se após CADA seção (9+ vezes).

## 4. Gatilhos de desejo (texto exato)
- **Prova social numérica**: "5M+ estudantes · 50+ idiomas · 4.7"; "Junte-se a mais de 5 milhões de alunos mundo afora"; "Classificação média de 4,7 na App Store e Google Play" (JSON-LD: 4,67 com 57.370 avaliações); contadores "Palavras aprendidas: 39174" por aluno-exemplo (Maria, Daniel, Sophia...).
- **Depoimentos** com nome: Gabriel Silva ("LingQ é meu recurso online favorito..."), Simon Haisell, Aaya Al Kawaz ("Decidi fazer o exame DELF B1 após um ano usando o LingQ... Tirei 90, que foi a mais alta entre todos os alunos que fizeram o teste!" = resultado concreto), Tom.
- **Autoridade**: "Steve Kaufmann -- Renomado poliglota mundial, falante de 20 idiomas, co-fundador do LingQ." com a frase "Tudo que você precisa é do desejo de se comunicar e o sistema certo, o Sistema LingQ!"; "apoiada pela ciência, projetada para a forma como o cérebro aprende"; logos de imprensa ("Conforme apresentado em:"); rodapé "Método de Steve" e "© 2002-2026" (longevidade, 24 anos).
- **Conteúdo real/gosto pessoal**: "Chega de lições e exercícios entediantes"; "Aprenda com Netflix, YouTube, podcasts e livros"; "Transforme instantaneamente em uma lição com as ferramentas de IA do LingQ".
- **Contra-posicionamento**: "Você já tentou métodos tradicionais e aplicativos de exercícios gamificados. Agora experimente nossa abordagem natural e imersiva".
- **Facilidade**: "Toque em qualquer palavra para ver seu significado instantaneamente"; extensão "com apenas um clique".
- **Progresso visível**: "Tudo que você faz no LingQ é medido... Celebre cada marco".
- **Abundância**: "Conteúdo sem fim. Aprendizado ilimitado."; "10,000+ lições" por categoria; 53 idiomas.
- Sem urgência, sem medo de perder, sem gamificação de streak (rejeita gamificação explicitamente).

## 5. Gatilhos de compra
- Só gratuidade: "Comece a Aprender de Graça", "Inscreva-se gratuitamente", "Comece gratuitamente!". JSON-LD declara Offer price 0.
- Nenhum preço, plano ou "Premium" na página inicial além de: menu "Preços" (leva a /en/signup/) e uma pergunta de FAQ "Quantos idiomas posso aprender com o LingQ Premium?" e "Como cancelo minha assinatura". Sem garantia, desconto ou teste com prazo visível na hero. (No HTML há link de oferta Apple "code=CUP20", não exibido como texto.)

## 6. Celular
- iPhone SE mostra OUTRA hero: H1 "Aprenda Idiomas com Filmes" + "Não apenas estude um idioma, viva-o." + fotos de 4 pessoas + "5M+ estudantes" + botão "Comece gratuitamente!"; topo: logo + botão "Inscreva-se gratuitamente" + menu hambúrguer (Entrar fica dentro do menu). Fundo escuro com ícones flutuantes (TED, Netflix etc.).
- Botões das lojas apenas no rodapé/seção "Aprenda onde quer que a vida te leve" ("Obtenha nosso aplicativo em:"); links para App Store (id379385811) e Google Play (com.linguist). Nenhum banner de loja na primeira tela.

## 7. Diferencial em 1 frase
Aprende-se com conteúdo REAL que a pessoa já ama (Netflix, YouTube, livros, podcasts importados por extensão) tocando em palavras no texto, guiado por um poliglota fundador (Steve Kaufmann), em vez de exercícios gamificados, e anuncia isso como contra-posição ao Duolingo-style.
