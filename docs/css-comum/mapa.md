# Mapa dos trechos de CSS iguais entre fr e zh

Gerado por `node scripts/css-comum-mapa.js 30` em 2026-11-30 (só leitura). Plano: `docs/css-comum/plano.md`.
As linhas mudam toda semana: gerar de novo no começo de cada etapa.

- Blocos de estilo (regra, `@media` inteiro...): fr 2006, zh 2178; **1835 iguais e na mesma ordem**
  (91.5% do fr).
- Trechos contínuos iguais: 59; com 30 linhas ou mais: **19**, somando 2954 linhas do fr
  (o resto são trechos curtos entre regras que só existem num site).

| # | fr (linhas) | zh (linhas) | Blocos | Linhas | Seções |
|---|---|---|---|---|---|
| 1 | 466-510 (`<style>` 1) | 423-463 (`<style>` 1) | 3 | 45 | Header / topbar |
| 2 | 551-595 (`<style>` 1) | 524-568 (`<style>` 1) | 15 | 45 | Bandeiras (ícones de idioma) — convenção padrão · Nav tabs |
| 3 | 666-826 (`<style>` 1) | 601-761 (`<style>` 1) | 16 | 161 | Barra de navegação inferior (mobile, Fase 6) · Shell desktop: sidebar + cards (decisão #1/#5, ver artefato de |
| 4 | 840-894 (`<style>` 1) | 968-1022 (`<style>` 1) | 23 | 55 | Bloco de Unidade: lista vertical, peso próprio · Fase 2 da trilha: estados (atual/disponível/pulada), selos e "Continuar" |
| 5 | 914-945 (`<style>` 1) | 1047-1078 (`<style>` 1) | 21 | 32 | Fase 7 da trilha: alternador Trilha/Mapa e modo Mapa |
| 6 | 949-1000 (`<style>` 1) | 1080-1131 (`<style>` 1) | 29 | 52 | (sem título de seção) |
| 7 | 1116-1200 (`<style>` 1) | 1293-1377 (`<style>` 1) | 67 | 85 | Diálogo em balões (estilo conversa) |
| 8 | 1266-1304 (`<style>` 1) | 1480-1514 (`<style>` 1) | 13 | 39 | (sem título de seção) |
| 9 | 1344-1378 (`<style>` 2) | 1530-1564 (`<style>` 2) | 16 | 35 | Fase 8a: imagem/múltipla escolha no flashcard (ver CLAUDE.md) · Fase 6D.5: editor visual de Cloze nativo (ver CLAUDE.md) |
| 10 | 1406-1461 (`<style>` 2) | 1617-1675 (`<style>` 2) | 13 | 56 | (sem título de seção) |
| 11 | 1570-1602 (`<style>` 3) | 1809-1841 (`<style>` 3) | 15 | 33 | (sem título de seção) |
| 12 | 1613-1687 (`<style>` 3) | 1952-2026 (`<style>` 3) | 40 | 75 | Desafios de hoje (estilo Busuu/Duolingo) |
| 13 | 1797-1926 (`<style>` 3) | 2086-2215 (`<style>` 3) | 61 | 130 | Bloco hero + filtro de fila (Fase 12, reformulado 4x após · Acesso a "Configurar sessão" (5ª rodada de grilling): saiu · "Suas palavras" (resumo fracas/medianas/fortes) |
| 14 | 2008-2677 (`<style>` 3) | 2247-2904 (`<style>` 3) | 384 | 670 | Progress / gamification view · Meu Perfil · Amigos (Perfil > Amigos) + selo "+N" + ranking de amigos · Ranking (Leaderboard) |
| 15 | 2767-2966 (`<style>` 3) | 2963-3164 (`<style>` 3) | 102 | 200 | Tela de sequência de streak (estilo Duolingo) · Plano de estudo com meta diária (estilo Busuu) · Assistente de meta de estudo (wizard multi-tela) · Lembrete de revisão acumulada (pop-up de rodapé) |
| 16 | 2975-3083 (`<style>` 3) | 3194-3301 (`<style>` 3) | 40 | 109 | (sem título de seção) |
| 17 | 3119-3166 (`<style>` 3) | 3339-3386 (`<style>` 3) | 20 | 48 | User pill / dropdown |
| 18 | 3168-3267 (`<style>` 3) | 3416-3515 (`<style>` 3) | 30 | 100 | Sino de notificações (Fase 1) · Reportar (Fase 2 -- projeto "Report global") · Fase 3 (mobile): alvos de toque de 44px e "Prática" promovida |
| 19 | 3318-4301 (`<style>` 3) | 3566-4548 (`<style>` 3) | 745 | 984 | Janelas da Revisão (Adicionar, Painel, Configurar, Exportar) · Janelas da Revisão no Design System do painel (Pico escopado em .painel, 2026-10 · Janelas pequenas no Design System do painel (Pico escopado em .painel, 2026-10-1 · Estética "janela rica" (padrão aprovado pela autora em 2026-10-18) |
