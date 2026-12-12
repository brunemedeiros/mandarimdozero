# Plano de SEO do app (app.profbrune.com.br)

Criado em 2026-12-12. Status: **aguardando as decisões da dona (seção 3)**. Nada foi mudado no site ainda.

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

Fora deste plano, mas anotado: a página Sobre ainda diz "francês e mandarim" (o português já existe).

## 2. O que muda em cada etapa (cada uma só com a aprovação da dona)

Tudo aqui é **grátis**; não é recurso de aluno, então não existe parte Premium. Vale para **todos os sites** (fr, zh, pt).

### Etapa A: robots.txt e sitemap.xml
- `robots.txt` na raiz: libera tudo e aponta o sitemap. **Não** bloquear `/sair-cartoes/`, `/sair-lembretes/`, `/contrato/`
  nem `/ajuda/`: eles já têm `noindex`, e um bloqueio no robots.txt impediria o Google de ler esse `noindex`.
- `sitemap.xml` na raiz, escrito à mão (são ~10 endereços), só com as páginas que a dona quer no Google (decisão D1).
- Incluir `robots.txt` e `sitemap.xml` na lista de "peças essenciais" do passo "Tira do pacote" de
  `.github/workflows/deploy-pages.yml` e em `tests/publicacao/test_pacote_site.js`.

### Etapa B: links para /aulas/ e para os testes de nivelamento
- Link discreto no rodapé da página inicial e da Sobre (texto e lugar: decisão D4). É mudança visível; perguntar se precisa da
  janela de novidades (`.claude/rules/novidades.md`). Proposta: não precisa, porque quem está logado não vê a página inicial.

### Etapa C: endereço oficial (canonical)
- Cada página do sitemap ganha `<link rel="canonical" href="https://app.profbrune.com.br/...">` apontando para ela mesma,
  sem `?utm_...`. No `/pt/`, a mudança entra por `scripts/gerar-pt-index.py` (o `pt/index.html` é gerado do fr).
- Não mexe no CSP (é um `<link>`, não um script).

### Etapa D: títulos e descrições
- Muda só o `<title>`, a `description` e o `og:title`/`og:description` (prévia do WhatsApp).
  **Não** muda o nome do app na tela inicial do celular: ele vem de `apple-mobile-web-app-title` e do `manifest.json`.
- `/pt/`: mudar também as trocas de texto em `scripts/gerar-pt-index.py` (senão o próximo `pt/index.html` gerado volta ao antigo).
- Efeito colateral: o GA4 mostra as páginas pelo título; depois da troca, os relatórios passam a usar o nome novo.
- Textos propostos: decisão D3.

### Guarda (teste)
- `tests/seo/`: confere que `robots.txt` aponta o sitemap; que cada endereço do sitemap existe no repositório, não tem `noindex`
  e tem canonical apontando para ele mesmo; e que os títulos têm entre 30 e 65 caracteres.

### Depois de publicar
- Conferir no ar (`curl` em app.profbrune.com.br/robots.txt e /sitemap.xml) e rodar de novo a Claude SEO para comparar.
- Search Console (decisão D5): enviar o sitemap e acompanhar o que o Google indexou.

## 3. Decisões da dona (aguardando)

- **D1. Quais páginas vão no sitemap.** Proposta: `/`, `/fr/`, `/zh/`, `/pt/`, `/sobre.html`, `/aulas/`,
  `/teste-de-nivelamento-fr/`, `/teste-de-nivelamento-pt/`. Fora: as 4 de privacidade (podem aparecer no Google, mas não precisam
  ser indicadas), Ajuda, Contrato, "Parar de receber".
- **D2. Robôs de IA** (ChatGPT, Gemini, Perplexity): hoje entram, porque não há robots.txt. Proposta: continuar liberados, para o
  app poder ser citado nas respostas dessas IAs.
- **D3. Títulos e descrições.** Proposta (entre 30 e 65 caracteres):
  - `/`: "Prof. Brune: aprenda francês e chinês (mandarim) online"
  - `/fr/`: "Aprenda francês online com lições e revisão · Prof. Brune"
  - `/zh/`: "Aprenda chinês (mandarim) online · Prof. Brune"
  - `/pt/` (site em inglês): "Learn Brazilian Portuguese online · Prof. Brune"
  - Descrição da página inicial: trocar "Entre para continuar aprendendo" por uma frase que diga o que o site oferece.
- **D4. Texto e lugar dos links** para `/aulas/` (só francês) e para os testes de nivelamento.
- **D5. Search Console** (grátis, conta Google da dona): ela cria a propriedade; a verificação mais simples no GitHub Pages é
  pelo arquivo `google....html` que o próprio Search Console dá, colocado na raiz do site.

## 4. Pergunta de fundo (para depois das etapas A a D)

Com login obrigatório, o Google só vê as telas de entrada. As etapas A a D fazem o app aparecer bem para quem procura
"Prof. Brune" e ajudam os testes de nivelamento a aparecer. Para aparecer em buscas como "aprender francês online", que têm muita
concorrência, o app precisaria de **conteúdo público** (por exemplo, uma página aberta por curso com o que ele ensina e uma lição
de amostra). Isso é uma decisão de produto, não de SEO técnico.
