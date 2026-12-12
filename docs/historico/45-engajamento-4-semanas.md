# 45. Engajamento em 4 semanas na Central de Controle (2026-12-07)

## Pedido e decisões da autora
- Pedido: classificar cada aluno em engajamento nenhum/baixo/médio/alto pelos dias nas últimas 4 semanas, sem alterar dados.
- Escolhas (2026-12-07):
  - conta **qualquer estudo de verdade** (a mesma regra do bloco de 7 dias, `_is_study_event`), não só revisão;
  - faixas em 28 dias (hoje + 27, dia de São Paulo): **Nenhum 0, Baixo 1 a 5, Médio 6 a 13, Alto 14 ou mais**;
  - fica **na Central de Controle**, como seletor **"7 dias | 4 semanas"** no bloco Engajamento que já existia.
    Na Fase 1 ela tinha escolhido 7 dias em vez de 4 semanas; o seletor mantém as duas visões.
- O 7 dias (5 faixas) continua igual e é o padrão. O "Engajamento médio" do topo continua de 7 dias.

## O que foi feito
- Migration `172_admin_overview_engagement_4w`: função de leitura `admin_overview_engagement_4w(p_scope, p_language)`.
  - Só a admin (`is_admin()`; o resto recebe `not_authorized`); o `anon` não executa.
  - Reaproveita `_admin_overview_accounts` e `_is_study_event` da 146; a `admin_overview_stats` não mudou.
  - Nenhuma tabela muda e nada é gravado.
- Tela (`shared/admin-overview*.js`):
  - seletor `.p-seg` com `aria-pressed`;
  - as 4 semanas são buscadas só quando escolhidas e de novo quando os filtros mudam;
  - a escolha fica no aparelho (`localStorage` `aov-engajamento-janela`);
  - em caso de erro aparece o aviso com "Tentar de novo" (nunca faixas zeradas);
  - o foco volta ao botão depois do redesenho.
- Janela de novidades `engajamento-4-semanas-2026-12` (só professora/admin; aparece ao abrir a Visão Geral).
- Artigo `engajamento-4-semanas` na Central de Ajuda, em pt-BR e en.
- Grátis x Premium: ferramenta da admin, não depende de plano.

## Testes (2026-12-07)
- `tests/central-de-controle/run.sh`: 172 23/23; as demais (146, 160, 161, 162, 164, 170) continuam passando.
- `test_overview_ui_unit.js`: 94/94.
  - O teste antigo "3 grupos marcados" passou a esperar 4, por causa do botão do seletor (mudança de propósito).
- `test_overview_playwright.js`: 285/285 (fr/zh, claro/escuro, celular).
- `tests/novidades`: 87/87, com a lista agora de 4 novidades.
- `tests/ajuda`: 767/767.
- `tests/cores-marca`: tudo ok.
- `tests/paridade-sites/test_css_compartilhado.js`: 7/7.
- `tests/painel-admin`: peças ok.
- `tests/i18n`: 2340/2359, as mesmas 19 falhas antigas.

## Banco
- Staging: aplicada em 2026-12-07 (`20261207154240`); o `anon` não executa; testada como admin com ROLLBACK.
- Produção: prévia aprovada pela autora em 2026-12-07; aplicada (`20261207155200`); o `anon` não executa.
- Conferência como a conta dela, com ROLLBACK:
  - os 15 vínculos ficam assim: Alto 0, Médio 1, Baixo 4 e Nenhum 10, com média de 1,1 dia;
  - a contagem direta bateu em 3 alunas (6, 4 e 0 dias);
  - muitas alunas aparecem em Nenhum porque o Modo aula não é estudo no site; só conta o que a aluna faz sozinha no site.
- A janela de novidades só aparece para a admin: ela é chamada dentro da Visão Geral, depois da conferência `isAdminUser`.

## Publicação
- PR #623 (2026-12-07).

## Lembretes para a faixa Nenhum e comparação (2026-12-09)
- Foto das faixas em 2026-12-09 (janela 12/11 a 09/12): Alto 0, Médio 1, Baixo 4, Nenhum 12; média 1,1 dia.
- Rascunhos de lembrete propostos no chat para as 7 alunas de francês da faixa Nenhum que podem receber; quem estuda Português
  fica sem botão até o /pt abrir para os alunos. O envio é feito pela autora na janela "Escrever lembrete".
- Comparação agendada para 2027-01-06 às 9h (Brasília), aviso `trig_01CUSeMVwWWKNHX6QQJhpjqa` nesta conversa; a foto com os nomes
  fica só no texto do aviso, fora do repositório.
- Achado: a janela do lembrete mostra "Última aula registrada" com data FUTURA (ex.: 08/03/2027), porque `admin_reminder_context`
  (163) pega o `max(class_date)` incluindo as aulas futuras trazidas do Google Agenda. Consertado pela 177 (ver abaixo).

## 177 e pendências P-107 a P-113 (2026-12-10)
- 177 (última aula do lembrete só com aula que já aconteceu): Staging `20261210025148`, produção `20261210113315`, prévia aprovada
  pela autora; feita em cima da 175 (Português liberado por outra conversa no mesmo dia). Detalhes no histórico 08.
- Os rascunhos da Beatriz (nome no site é um apelido) e das outras alunas ficaram no chat; o texto automático da janela já
  preenche nome, idioma e dias sozinho.
- P-107 (revisão antiga de turma conta para a conta ligada depois): a autora aceitou como está.
- P-108: `ptNote` virou `noSiteNote`. P-112: o seletor "7 dias | 4 semanas" ganhou 44 px de altura no celular.
- P-109 e P-110 (ficha do aluno): migration 178 (Staging `20261210113524`, produção `20261212052449`), histórico 44.
- P-111 (chip roxo com branco no desenho da novidade): a autora aceitou; é desenho da janela, com as cores da marca Prof Brune.
- P-113: versão da 172 no Staging corrigida (`20261207154240`).
