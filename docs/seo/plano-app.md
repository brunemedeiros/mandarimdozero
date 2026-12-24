# Plano de SEO do app (app.profbrune.com.br)

Criado em 2026-12-12. Status: **etapa A feita no ramo (robots.txt, sitemap.xml e teste), ainda não publicada**; respostas da dona
na seção 3. As outras etapas aguardam a aprovação dela.

## 1. De onde veio

Auditoria básica com a ferramenta gratuita Claude SEO (v2.7.1, sem extensões e sem chaves), em 2026-12-12.
Objetivo dado pela dona: **o próprio app aparecer nas buscas do Google**. O www.profbrune.com.br fica de fora:
é de outra plataforma, está em desuso e depois vira a página de captação e vendas.

O que a auditoria achou (só páginas públicas; o Google não entra na área com login):

| # | Achado | Gravidade real |
|---|---|---|
| 1 | Sem `robots.txt` e sem `sitemap.xml` (os dois dão 404) | Alta: é por eles que o Google sabe o que olhar |
| 2 | `/aulas/` e os testes de nivelamento não têm link de nenhuma página | Alta: o Google quase não acha página sem link |
| 3 | Nenhuma página indica o próprio endereço oficial (`<link rel="canonical">`) | Média: links com `?utm_source=` podem virar "páginas repetidas" |
| 4 | Títulos curtos que não dizem o que o site faz ("Francês com Prof. Brune") | Média |
| - | Página inicial com 12 H1 e 18 palavras | Não é problema: são as telas de entrar/cadastro escondidas na mesma página |
| - | Ajuda com `noindex` | De propósito (rascunho para o advogado) |
| - | Cabeçalhos HSTS/CSP etc. | O GitHub Pages não deixa configurar; CSP já vai por `<meta>` |

A página Sobre ainda diz "francês e mandarim, com o português para estrangeiros a caminho": entrou no plano (etapa E).

## 2. O que muda em cada etapa (cada uma só com a aprovação da dona)

Tudo aqui é **grátis**; não é recurso de aluno, então não existe parte Premium. Vale para **todos os sites** (fr, zh, pt).

### Etapa A: robots.txt e sitemap.xml
- `robots.txt` na raiz: libera tudo e aponta o sitemap. **Não** bloquear `/sair-cartoes/`, `/sair-lembretes/`, `/contrato/`
  nem `/ajuda/`: eles já têm `noindex`, e um bloqueio no robots.txt impediria o Google de ler esse `noindex`.
- `sitemap.xml` na raiz, escrito à mão (são ~10 endereços), só com as páginas que a dona quer no Google (decisão D1).
- Incluir `robots.txt` e `sitemap.xml` na lista de "peças essenciais" do passo "Tira do pacote" de
  `.github/workflows/deploy-pages.yml` e em `tests/publicacao/test_pacote_site.js`.

### Etapa B: chamadas para /aulas/ e para os testes de nivelamento
- Chamadas (não só links) no rodapé da página inicial e da Sobre, no idioma da página: em português, "Descubra seu nível de
  francês" e "Buscando aulas particulares de francês?" (a /aulas/ é só de francês); em inglês, "Find your Portuguese level".
  Sem janela de novidades: quem está logado não vê a página inicial (a confirmar com a dona).
- **Publicado pelo PR #678 (2026-12-12, conferido no ar)**: `<nav class="gate-ctas">` no fim da entrada do `index.html`,
  cada chamada com `data-cta-lang` (pt-BR ou en), mostrada por `paintGateCtas()` conforme o idioma do site; no celular ficam uma
  embaixo da outra, com a mesma largura. Na Sobre, as mesmas chamadas no fim de cada metade (pt e en).
- **P-171 (revisão diária, 2026-12-17)**: as chamadas nasciam visíveis em português e ficam no HTML DEPOIS do script que as pinta;
  no site em inglês, as de português apareciam até o catálogo do inglês carregar. Agora todas nascem com `hidden` e `paintGateCtas()`
  roda no `DOMContentLoaded`. Guardas: `tests/seo/` (nascem escondidas) e `tests/login-obrigatorio/test_entrada_idioma.js`
  (catálogo do inglês atrasado de propósito: nenhuma chamada em português visível).

### Etapa C: endereço oficial (canonical)
- Cada página do sitemap ganha `<link rel="canonical" href="https://app.profbrune.com.br/...">` apontando para ela mesma,
  sem `?utm_...`. No `/pt/`, a mudança entra por `scripts/gerar-pt-index.py` (o `pt/index.html` é gerado do fr).
- Não mexe no CSP (é um `<link>`, não um script).
- **Publicado (PR #678)** nas 8 páginas do sitemap (início, /fr/, /zh/, /pt/, Sobre, /aulas/ e os 2 testes).

### Etapa D: títulos e descrições
- Muda só o `<title>`, a `description` e o `og:title`/`og:description` (prévia do WhatsApp).
  **Não** muda o nome do app na tela inicial do celular: ele vem de `apple-mobile-web-app-title` e do `manifest.json`.
- `/pt/`: mudar também as trocas de texto em `scripts/gerar-pt-index.py` (senão o próximo `pt/index.html` gerado volta ao antigo).
- Efeito colateral: o GA4 mostra as páginas pelo título; depois da troca, os relatórios passam a usar o nome novo.
- Textos propostos: decisão D3.
- **Publicado (PR #678)**: títulos e `og:title`/`twitter:title` das 4 páginas principais; descrição nova da página inicial; o título
  que o JavaScript põe na página inicial vem da chave `gate.pageTitle` (pt-BR e en); a marca (`gate.brand`) não mudou.
  Teste mudado de propósito: `tests/login-obrigatorio/test_entrada_idioma.js` espera o título novo.

### Etapa E: página Sobre atualizada
- Tirar "francês e mandarim, com o português a caminho": hoje são francês, chinês (mandarim) e português para quem fala inglês (beta).
  Texto novo em pt-BR e en com prévia para a dona.
- **Publicado (PR #678)**: texto de abertura e descrição novos, "(no português, em breve)" na trilha, canonical, `og:*`
  (a página não tinha) e as chamadas da etapa B. Continua sendo a página pública do app do Google Agenda (verificação do Google).

### Etapa F (ideia da dona, 2026-12-12): página inicial no estilo dos apps de idiomas
- Página de apresentação antes do login (chamada principal, como funciona, cursos, depoimentos, botão "Começar"), no gênero de
  Duolingo, Busuu e Memrise, mas com a cara da Prof. Brune (sem copiar nenhum deles). Dá ao Google texto de verdade para ler.
- Projeto grande e visual: plano próprio, prévia antes, teste em celular e computador. Antes, decidir a divisão com o
  www.profbrune.com.br: decidido (dona, 2026-12-12) = o app apresenta o APP; o www vende as AULAS (planos, pacotes, depoimentos das aulas).
- Depoimentos só reais e com autorização; no repositório (público), só primeiro nome ou iniciais.

### Etapa G (pedido da dona, 2026-12-16; escolhas de 2026-12-17): favicon por idioma e prévia de link
- **Favicon C** (ícone da aba e do resultado do Google): fundo na cor do site com o "B" branco, só em `fr/`, `zh/` e `pt/` (azul #3498D6,
  vermelho #C0231F, verde #009C3B, lidas de `themeColor` em `shared/app-identity.json`); página inicial, Sobre, Aulas e testes ficam com o "B"
  no creme. Tamanhos 16, 32 e 48 (o 48 é o que o Google usa na busca) e `favicon.ico` na raiz (antes dava 404). Ícone da tela inicial do
  celular (`apple-touch-icon` e `manifest.json`) NÃO muda. Gerados por `python3 scripts/generate_pwa_assets.py`.
- **Imagem de prévia A** (WhatsApp, Instagram, LinkedIn, iMessage): 1200x630 com a foto da Prof. Brune, título e endereço, uma por página
  do sitemap em `shared/brand/og/og-<pagina>.jpg` (~75 KB). Molde `scripts/og/molde.html`, gerador `node scripts/gerar-og.js` (Playwright).
- Etiquetas padronizadas nas 8 páginas do sitemap: `og:description` e `twitter:description` iguais à `description`; `og:image:width/height/alt`;
  `twitter:card=summary_large_image`. Descrições novas de fr, zh e pt (também no `manifest.json`, pela fonte única `shared/app-identity.json`);
  o /pt muda pelo `scripts/gerar-pt-index.py`. Roxo antigo saiu do `theme-color` e do link do teste de francês.
- Tudo grátis; nada muda dentro do app, então sem janela de novidades (mudança só visual). A gaveta de compartilhar (PR seguinte) é outra entrega.
- Prévia aprovada pela dona: página privada "Prévia favicon e compartilhar" no Claude.
- Depois de publicar: `curl` nas etiquetas e em `/favicon.ico`; renovar a prévia no WhatsApp pelo depurador de compartilhamento do Facebook
  (developers.facebook.com/tools/debug), que guarda a imagem antiga por alguns dias; a dona manda um link real no WhatsApp para conferir.

### Guarda (teste)
- `tests/seo/test_robots_sitemap.js` (feito na etapa A, 63/63; com C e D, 92/92): robots.txt, sitemap.xml, páginas com noindex fora do sitemap e
  legíveis. Nas etapas C e D, acrescentar: confere que `robots.txt` aponta o sitemap; que cada endereço do sitemap existe no repositório, não tem `noindex`
  e tem canonical apontando para ele mesmo; e que os títulos têm entre 30 e 65 caracteres.
- Etapa G (2026-12-17, 254/254): favicon 16/32/48 existindo e do tamanho certo em toda página do sitemap, `favicon.ico`, favicon de cada idioma
  diferente do da raiz, og = description = twitter, `og:image` 1200x630 com menos de 300 KB, sem roxo nas etiquetas.

### Depois de publicar
- Conferir no ar (`curl` em app.profbrune.com.br/robots.txt e /sitemap.xml) e rodar de novo a Claude SEO para comparar.
- Search Console (decisão D5): enviar o sitemap e acompanhar o que o Google indexou.

## 3. Decisões da dona (respostas de 2026-12-12)

- **D1. Páginas do sitemap**: `/`, `/fr/`, `/zh/`, `/pt/`, `/sobre.html`, `/aulas/`, `/teste-de-nivelamento-fr/`,
  `/teste-de-nivelamento-pt/` (feito na etapa A). A dona perguntou por que a Sobre e os testes: os testes são o único conteúdo
  público útil (gente procura "teste de nível de francês"); a Sobre explica ao Google o que é o site. Confirmado (2026-12-12): ela
  manteria só a inicial e os idiomas, mas aceitou a lista porque as outras não atrapalham.
  **Mudança em 2026-12-24 (dona):** `/fr/`, `/zh/` e `/pt/` saíram do sitemap. O app pede login, então o Google só vê a tela de
  entrar (no Search Console as três estavam em "Rastreada, mas não indexada"). Os idiomas voltam ao Google pelas páginas de venda,
  com os endereços confirmados pela dona: `/aprender-frances/`, `/aprender-mandarim/` e `/en/learn-french/`, `/en/learn-chinese/`,
  `/en/learn-portuguese/` (sem `/pt/` na frente; sobrevivem ao endereço único do app, ver `docs/seo/enderecos-app-levantamento.md`).
- **D2. Robôs de IA**: continuam liberados (igual a hoje; robots.txt sem bloqueio).
- **D3. Títulos**: padrão único (a dona notou que o do francês era o único diferente; não havia motivo):
  - `/fr/`: "Aprenda francês online · Prof. Brune"
  - `/zh/`: "Aprenda chinês (mandarim) online · Prof. Brune"
  - `/pt/` (site em inglês): "Learn Brazilian Portuguese online · Prof. Brune"
  - `/`: não pode listar só francês e chinês. Como a página inicial abre em português e o curso de português é para quem fala inglês,
    título neutro "Aprenda idiomas online com a Prof. Brune" (aprovado em 2026-12-12; a etapa F pode mudar isso).
- **D4. Chamadas**: ver etapa B.
- **D5. Search Console**: feito pela dona em 2026-12-12. Propriedade "Prefixo do URL" `https://app.profbrune.com.br/`, verificada
  AUTOMATICAMENTE pelo provedor do nome de domínio (registro no DNS de profbrune.com.br): não remover esse registro. Sem arquivo
  HTML no site. `sitemap.xml` enviado em Sitemaps em 2026-12-12; status "Processado", 8 páginas encontradas (última leitura 2026-12-15, conferido pela dona).

## 4. Descobertas durante as etapas B a E (2026-12-12)

- **O Google provavelmente vê a página inicial em inglês.** Na primeira visita, o idioma do site vem do navegador
  (`navigator.language`: português vira pt-BR, qualquer outro vira en), e o robô do Google usa inglês. O título e os textos
  em português ficam só no HTML de partida; depois que o JavaScript roda, a tela vira inglês. Consertar isso (por exemplo, um
  endereço próprio para cada idioma, como `/en/`) é decisão da dona; fica para a etapa F ou depois.
- **Os testes de nivelamento quase não têm texto para o Google ler**: a página é só uma moldura (iframe) do Google Apps Script.
  Para ajudarem na busca, precisariam de um texto de apresentação na própria página (o que o teste avalia, quanto tempo leva).

- **/fr/, /zh/ e /pt/ sem login mandam para a página inicial** (achado de 2026-12-17): sem sessão, `goToNeutralGate()`
  (`shared/auth.js`) faz `location.replace('../')`. O Google lê o título e o canonical do HTML de partida, mas, ao rodar o
  JavaScript, cai na página inicial. Essas 3 páginas hoje não têm conteúdo próprio para quem não está logado.

## 5. Pergunta de fundo (para depois das etapas A a D)

Com login obrigatório, o Google só vê as telas de entrada. As etapas A a D fazem o app aparecer bem para quem procura
"Prof. Brune" e ajudam os testes de nivelamento a aparecer. Para aparecer em buscas como "aprender francês online", que têm muita
concorrência, o app precisaria de **conteúdo público** (por exemplo, uma página aberta por curso com o que ele ensina e uma lição
de amostra). Isso é uma decisão de produto, não de SEO técnico.

## 6. Etapa F, parte 1: o Google ver a página em inglês (diagnóstico e opções, 2026-12-17; opção A escolhida)

**Decisão da dona (2026-12-17): opção A** (`/` em português e `/en/` em inglês, uma apontando para a outra com hreflang).
**Confirmado pelo Search Console (Inspeção de URL > Testar URL publicado > Captura de tela, 2026-12-17):** o Google
renderiza `https://app.profbrune.com.br/` em inglês ("Languages with Prof. Brune", "Continue with Google"), com o
celular do robô. Próximo passo: plano e prévia da página inicial nova nas duas versões, antes de qualquer código.

**Como o site escolhe o idioma hoje** (`index.html`, script antes do `i18n.js`): na primeira visita, sem escolha guardada, português se o
navegador estiver em português e inglês em qualquer outro caso; a escolha fica guardada no aparelho. O `i18n.js` também aceita
`?ui=en` / `?ui=pt-BR` no endereço. O HTML de partida é sempre em português (`<html lang="pt-BR">`).

**Por que importa**: o robô do Google abre a página como um navegador em inglês. Ele provavelmente guarda a versão em inglês da página
inicial, e quem procura em português pode receber o título e o resumo em inglês (ou o Google fica em dúvida entre os dois).
Ainda não confirmado: a dona pode ver no Search Console, de graça (Inspeção de URL > Testar URL publicado > Ver página testada >
Captura de tela), como o Google enxergou a `/`.

**Opções** (a escolher pela dona):
- **A. Um endereço para cada idioma** (recomendada): `/` em português e `/en/` em inglês, as duas avisando o Google uma da outra
  (`hreflang`). O robô vê cada uma no seu idioma; quem chega pelo Google em inglês cai direto na inglesa. O menu de idioma da
  entrada passa a levar de uma para a outra. Encaixa na página inicial nova (etapa F), que vai ter as duas versões de qualquer forma.
- **B. A página inicial sempre abre em português** (sem olhar o navegador) e quem fala inglês troca no menu. Simples, mas piora a
  chegada de quem estuda português (o público do /pt/, que fala inglês).
- **C. Deixar como está** e só acompanhar no Search Console.
- Descartado: mostrar uma versão para o robô e outra para as pessoas (o Google pune isso).

## 7. Etapa F, parte 2: página inicial nova (plano, 2026-12-17; prévia aguarda a dona)

Decisões da dona (2026-12-17): opção A (`/` em português, `/en/` em inglês) e **login em página própria, `/entrar/`**; o resto
como proposto (vitrine com abertura, cursos, "Como funciona", chamadas e rodapé; sem depoimentos, que vão para o www de vendas).
Prévia: `docs/seo/previa-pagina-inicial.html` (`?lang=en` mostra a inglesa, `?theme=dark` o escuro).

**O que muda para quem usa**
- Quem chega sem conta vê a vitrine; "Começar grátis" leva ao cadastro e "Já tenho conta"/"Entrar" ao login, os dois em `/entrar/`.
- Quem já está logado e abre `/` ou `/en/` vai direto para o curso, como hoje.
- Grátis x Premium: as páginas são abertas e grátis; a vitrine só diz que a conta é grátis (não fala de Premium).
- Sem janela de novidades: quem está logado não passa pela vitrine (a confirmar com a dona).

**Etapas (cada uma com testes e aprovação antes da seguinte)**
1. **`/entrar/`**: mover login, cadastro em 3 passos, "Esqueci a senha", confirmação de e-mail, senha nova, escolha do curso
   e plano de estudo de `index.html` para `entrar/index.html`, sem mudar nada do visual. `/` continua repassando para `/entrar/`
   qualquer link antigo com código de login (e-mails já enviados, volta do Google, `#access_token`, `?code=`, `type=recovery`).
   `goToNeutralGate()` (`shared/auth.js`) passa a mandar para `/entrar/`. Os testes de `tests/login-obrigatorio/` mudam de endereço.
   **Passo manual da dona:** conferir se o Supabase Auth (URL Configuration > Redirect URLs, Staging e produção) aceita
   `https://app.profbrune.com.br/entrar/`; o login volta para a página onde começou (`cleanRedirectURL()`).
2. **Vitrine em `/`** (português), com o texto escrito direto no HTML (o Google lê sem esperar código), `hreflang` pt-BR, en e
   `x-default`, CSP, anti-moldura e aviso de cookies como nas outras páginas.
3. **Vitrine em `/en/`** (inglês), com os três cursos em teste (Beta) e só a chamada "Find your Portuguese level".
4. **Primeira visita**: `/` deixa de virar inglês sozinho pelo idioma do navegador; quem tem o navegador em outra língua vê
   uma faixa "This page is also in English" com link para `/en/` (recomendado; a outra opção é mandar direto, o que o Google
   desaconselha). Quem já escolheu inglês antes (`ui-language`) é levado para `/en/`.
5. **Sitemap e conferência**: `/en/` no `sitemap.xml` (o `/entrar/` fica fora), `tests/seo/` com hreflang, pedir nova
   indexação no Search Console e conferir na Inspeção de URL que o Google vê `/` em português e `/en/` em inglês.

**Perguntas abertas para a dona**: textos da prévia; foto da Torre Eiffel na abertura de um site que também tem chinês e
português; faixa x redirecionamento na primeira visita; janela de novidades (proposta: nenhuma).

**Auditoria dos concorrentes (2026-12-17):** `docs/seo/auditoria-concorrentes-paginas-iniciais.md` (10 sites; plano da prévia v2 na seção 5 de lá). A prévia v1 continua aguardando a dona.

## 8. Páginas de venda dos cursos (2026-12-24)

Endereços confirmados pela dona em 2026-12-24: `/aprender-frances/`, `/aprender-mandarim/` (pt-BR) e `/en/learn-french/`,
`/en/learn-chinese/`, `/en/learn-portuguese/` (en). Prévia v1 do francês, nas duas línguas: `docs/seo/previa-aprender-frances.html`
(`?lang=en` mostra a inglesa, `?theme=dark` o escuro), aguardando a dona. Os números da página vêm do código e da tabela `challenges`
da produção (lista no comentário do topo da prévia); conferir de novo antes de publicar, porque o curso cresce.

Decisões da dona sobre a prévia do francês (2026-12-24):
- "Quem preparou o curso" reescrito com o Pedro do Marketing para trazer autoridade: poliglota (4 línguas que fala, 4 que já
  estudou) e "mais de 600 aulas de francês no último ano e meio" (contado no registro de aulas do site: aulas de francês já
  feitas desde maio de 2025, sem faltas e canceladas). Número e texto ainda A CONFIRMAR pela dona antes de publicar.
- A Brune dá aula de francês só em português: a versão em inglês não oferece aulas nem o teste de francês.
- Balão do celular do topo retirado (não conversava com a tela).
- **Capturas sempre em dia:** depois que a página inicial e as páginas de venda forem aprovadas, toda mudança numa área do app
  que aparece nas fotos dessas páginas atualiza a captura no mesmo PR (pt e en).
- Preços para a comparação do "Quem preparou o curso" (pesquisa de 2026-12-24, faixas aproximadas, mudam por loja e promoção):
  apps por ano nos EUA: Victor AI ~US$ 50, Busuu ~US$ 73, Duolingo Super ~US$ 84 a 120, Babbel ~US$ 107, LingQ ~US$ 120;
  no Brasil: Duolingo Super ~R$ 144 a 150, Busuu ~R$ 225 (dado antigo), Babbel ~R$ 206 a 287. Curso presencial de francês:
  Aliança Francesa de Maceió R$ 310 a 325 por mês (2026), Grande ABC 8 parcelas de R$ 333,75; Rio, semestre R$ 5.313 (tabela 2025).
  Conferir de novo antes de publicar e não citar marcas na página (propaganda comparativa precisa de prova).
- A etiqueta do curso na página em inglês passa de "Beta" para "New" (dona, 2026-12-24). Dentro do app ainda aparece "beta".
