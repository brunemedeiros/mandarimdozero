# Banco de Revisão: Récap sem teto, "Mais 5" e categorias (plano, 2026-11-30)

Prévia antes/depois: `docs/banco-revisao-previa-recap-categorias.html`. **Nada implementado ainda; aguarda aprovação da dona.**
Pedido (2026-11-29): o Récap mostra só 8 e deixa de fora itens que precisam de revisão; botão "mais 5"; divisão por categoria.

## 1. Récap sem teto
- Hoje: `rbSelectRecap` corta em `RB_RECAP_SIZE = 8` (`shared/review-bank-model.js`). Usado em `review-bank-class.js:24`, `review-bank.js:716` e na rotina (`supabase/functions/review-bank-agent/core.mjs:144`, via `engine.generated.mjs`).
- Proposta: sem teto para os **vencidos** (`due_date <= data da aula`, mesma ordem: errados, mais atrasados, nível, mais recentes, mesmo descanso de 3 dias); teto de **10** só para os **nunca revisados** (sem `last_review_date`). Constante nova `RB_RECAP_NEW_MAX = 10`; `RB_RECAP_SIZE` sai.
- O Récap é gravado por aula (`item_ids`); a rotina da madrugada passa a gravar a lista completa.
- Risco: Récap longo (aluna muito atrasada). Mitigação: barra "12 de 41" e botão de encerrar; a ordem já põe o mais importante primeiro.
- Rotina: `node scripts/build-review-bank-agent.js` e **novo deploy de `review-bank-agent` (v11) só com autorização**; até lá a rotina continua gravando 8 (o Modo aula refaz sob demanda só se não houver Récap gravado).

## 2. "Mais 5"
- Seleção: próximos 5 itens aprovados que NÃO estão na sessão atual, por `due_date` crescente (adiantar o que vence primeiro), sem repetir os já vistos na sessão; respeita itens pausados/cortados.
- **Modo aula** (`review-bank-class.js`): na tela final, botões "Mais 5" e "Terminar"; as respostas gravam normalmente (nível/FSRS, `review_bank_reviews`).
- **Aluna no site** (Aluno > Revisão, cartões da professora): após os cartões do dia, "Estudar mais 5" abre sessão com os 5 cartões da professora de menor `due`; vale como revisão normal (FSRS e XP; ver `.claude/rules/xp.md` para o teto semanal de XP, `152`).
- Grátis x Premium: tudo grátis.

## 3. Categorias
| Categoria na tela | Tipos de item |
|---|---|
| Palavras e expressões novas | `vocabulario` |
| Gramática | `estrutura` + `verbo` |
| Pronúncia | `pronuncia` |
| Erros corrigidos | `erro` |
- Filtro (chips com contagem) dentro de Récap, Última aula e Erros no Modo aula, e na Revisão da aluna no site. Padrão "Tudo".
- Para não confundir: a aba **Erros** (itens que ela errou e ainda não acertou 2 vezes seguidas, publicada no PR 571) é diferente da categoria **Erros corrigidos** (tipo de item).
- Textos novos com chave i18n pt-BR e en (site em inglês não tem português); teclado/tela iguais em fr, zh e pt (paridade: código em `shared/`).

## 4. Testes previstos
`tests/banco-revisao/test_model.js` (Récap sem teto, novos ≤ 10, mais 5 sem repetir), `test_playwright.js` (chips, fim de sessão, mais 5), `test_banner_professora.js`, `test_agent_core.js` (motor regerado); capturas fr/zh × claro/escuro + 390px.

## 5. Perguntas abertas para a dona
1. "Mais 5" pode puxar itens que ainda não vencem (adiantar)? Proposta: sim.
2. As categorias são filtro dentro das abas (proposta) ou querem uma aba por categoria?
3. Aprovar novo deploy da rotina (v11) para o Récap da madrugada também sair sem teto?
