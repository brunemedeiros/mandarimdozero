# Babbel - home (auditada em 2026-12-17)
Capturas: babbel-pt-pc.png, babbel-pt-se.png, babbel-en-pc.png, babbel-en-se.png. Dados brutos em raw/. O aviso de cookies foi fechado/ignorado para as capturas; nada de conta/login/formulário foi usado.

## 1. Técnico
| | pt | en |
|---|---|---|
| Endereço final | https://pt.babbel.com/ (subdomínio por idioma). `www.babbel.com/pt/` e `/pt-br/` dão **404**. Via curl sem cookie, pt.babbel.com devolve 307 para si mesmo (laço) até receber cookie; com cookie e no Playwright carrega normalmente. | https://www.babbel.com/ (200 direto) |
| title | "Aprenda inglês, espanhol e outros idiomas on-line \| Babbel" | "Learn a Language Online - Fast & Effective \| Babbel" |
| meta description | "Aprenda um novo idioma com lições baseadas em diálogos reais e comece a falar já no primeiro dia. Aprenda onde e quando você quiser no seu próprio ritmo." | "Babbel is the effective way to learn a new language. Our system uses scientifically proven methods to improve your grammar, vocabulary, and pronunciation." |
| H1 | "Qual idioma você quer falar?" | "Which language do you want to learn?" |
| H2 | O caminho garantido para falar um novo idioma / O método comprovado da Babbel / Babbel e além / As pessoas adoram a Babbel / Junte-se a milhões de pessoas que aprendem com a Babbel e quebram barreiras linguísticas todos os dias | The effective way to learn a language online / The Proven Babbel Method / Babbel and beyond / People love Babbel / Frequently Asked Questions / Join millions of Babbel learners breaking the language barrier every day |
| hreflang | 10: de, en (www), en-GB (uk.), es, fr, it, pl, pt, sv (se.), uk (ua.). **Sem x-default.** Sem pt-BR (só "pt"). | igual |
| canonical | https://pt.babbel.com/ | https://www.babbel.com/ |
| JSON-LD | pt: nenhum encontrado (nem no HTML cru nem renderizado) | `Organization`+`EducationalOrganization` (@graph), `AggregateRating`, `AggregateOffer`, `FAQPage` (7 perguntas), `BreadcrumbList`, `ItemList`, `EducationalOccupationalCredential`, `ContactPoint`, `ImageObject` |

**HTML cru:** é Next.js com renderização no servidor: H1, título e textos já estão no HTML (curl: 212 KB en, 162 KB pt). Diferença: o pt tem menos conteúdo (sem FAQ e sem schema).
Inconsistência: no pt o banner laranja diz "Mais de 25 milhões de assinaturas vendidas!" e a seção de resultados diz "15M de assinaturas vendidas" (no en ambos dizem 25m).

## 2. Primeira tela
- Computador: cabeçalho com logo "+Babbel", seletor "Idioma de referência: Português" (en: "Display language: American English"), link "Fazer login" (en "Log in") e botão laranja "Começar" (en "Sign up"). Título H1 (serifada, "idioma/language" em itálico laranja) e embaixo botões-pílula de escolha de idioma: pt "Inglês, Italiano, Espanhol, Francês, Mais idiomas" (en: "Spanish (Mexico), Spanish (Spain), French, German, Italian, More"). À direita um celular com mockup de lição (frase "El año próximo yo a México", balão de ar, borboleta). Faixa laranja "Mais de 25 milhões de assinaturas vendidas!" logo abaixo da dobra.
- Não há botão principal tradicional: o CTA É a escolha do idioma (pergunta como funil). Subtítulo: nenhum.
- Celular (iPhone SE): logo, menu hambúrguer, H1 em 3 linhas, 5 pílulas de idioma empilhadas (Inglês/Italiano/Espanhol/Francês/Mais idiomas) e colagem de fotos de pessoas (com um cartão "new" amarelo) cortada embaixo.
- Em pt o idioma sugerido muda para o aprendiz brasileiro (Inglês primeiro; Alemão fora da lista). Em en, "Spanish (Mexico)" primeiro (localização EUA).

## 3. Seções (ordem)
1. Hero: "Qual idioma você quer falar?" + escolha de idioma + mockup.
2. Faixa laranja "Mais de 25 milhões de assinaturas vendidas!".
3. "O caminho garantido para falar um novo idioma" (en: "The effective way to learn a language online") com 3 blocos alternados imagem/texto, cada um com botão "Comece a aprender": "A chave para conversas significativas", "Uma experiência de aprendizado personalizada", "Uma abordagem completa".
4. Faixa amarela "O método comprovado da Babbel" com 3 colunas: "Aprenda rápido. Fale mais rápido ainda.", "Com o respaldo de resultados comprovados", "Projetado por especialistas em linguagem".
5. "Babbel e além": vídeos, podcasts (en: Spanish Learning Hub), revista.
6. Faixa amarela "As pessoas adoram a Babbel": carrossel de 5 depoimentos.
7. (só en) "Frequently Asked Questions" (7 sanfonas, incluindo "Can I try Babbel for free?", "What are the subscription options?").
8. CTA laranja "Junte-se a milhões de pessoas..." + as mesmas pílulas de idioma.
9. Rodapé (Cursos, Ainda Mais Babbel, Empresa com "Preços"; en inclui descontos para estudante, militar, saúde, educadores e "Babbel vs. Other Language Apps").

## 4. Gatilhos (texto exato)
- Prova social: "Mais de 25 milhões de assinaturas vendidas!"; "Milhões de avaliações de 5 estrelas.**" (nota: "**Entrevistas conduzidas nos EUA"); 5 depoimentos com primeiro nome + "| Excelente" (Celeste, Roslyn, Andrew, Pat, Helen), ex.: "A Babbel é como uma imersão real."; "Junte-se a milhões de pessoas".
- Autoridade/ciência: "92% dos usuários melhoraram seu nível de proficiência em apenas 2 meses*" com nota "*Vesselinov, R. and Grego, J. The Babbel Efficacy Study. New York 2016." (estudo citado); "Cursos criados por mais de 200 especialistas em linguagem"; "aplicativo premiado"; "aulas online e ao vivo ministradas por professores qualificados".
- Promessa de resultado e prazo: "o método da Babbel foi criado para você começar a falar em apenas três semanas"; (meta) "comece a falar já no primeiro dia"; "O caminho garantido para falar um novo idioma".
- Foco em conversa real: "diálogos reais", "conversas na vida real mais rápido"; reconhecimento de voz para pronúncia.
- Personalização: "material didático personalizado de acordo com seu nível de proficiência, interesses e estilo de vida"; "É como ter um professor de bolso."
- Facilidade: "lições rápidas"; "no seu próprio ritmo".
- Gamificação: fraca ("rastreadores de progresso e visualizações", cartão "Don't stop now. 7 of 14 days" na arte).
- Ferramentas de IA (en): "practice conversations with an AI partner".
- Sem urgência/medo de perder na home.

## 5. Compra
Home sem preço nem plano. Todos os CTAs ("Comece a aprender", "Começar", "Sign up") levam ao funil. Só na versão en: FAQ "Can I try Babbel for free?", "What are the subscription options?", "What payment methods does Babbel accept?" (respostas fechadas, não lidas); JSON-LD `AggregateOffer` (dado para o Google). Rodapé: "Preços", "Dê um idioma de presente" (pt) / "Babbel as a Gift", descontos para estudante, militar, saúde, educadores (en). Não há garantia, teste grátis nem desconto escritos fora da FAQ.

## 6. Celular x computador
Não há botões de App Store/Google Play na home (link "Aplicativos da Babbel" só no rodapé). Mobile: menu hambúrguer, hero com lista de idiomas empilhada; o conteúdo é o mesmo.

## 7. Diferencial
O hero é uma pergunta que já é o primeiro passo do funil ("Qual idioma você quer falar?"), com os idiomas certos para o país, apoiada por "92% melhoraram em 2 meses" com estudo citado, "200+ especialistas" e "fale em 3 semanas": vende conversa real e credibilidade, não diversão.

## Observações para a Brune
- Babbel pt e en não são traduções idênticas: o en tem FAQ e schema, o pt não (e o número 15M x 25M diverge) - exemplo do que evitar.
- Exemplo de nota de rodapé com estudo citado como autoridade.
