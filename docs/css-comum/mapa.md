# Mapa dos trechos de CSS iguais entre fr e zh

Gerado por `node scripts/css-comum-mapa.js 30` em 2026-12-10 (só leitura). Plano: `docs/css-comum/plano.md`.
As linhas mudam toda semana: gerar de novo no começo de cada etapa.

- Blocos de estilo (regra, `@media` inteiro...): fr 1255, zh 1428; **1084 iguais e na mesma ordem**
  (86.4% do fr).
- Trechos contínuos iguais: 58; com 30 linhas ou mais: **18**, somando 1963 linhas do fr
  (o resto são trechos curtos entre regras que só existem num site).

| # | fr (linhas) | zh (linhas) | Blocos | Linhas | Seções |
|---|---|---|---|---|---|
| 1 | 471-515 (`<style>` 1) | 428-468 (`<style>` 1) | 3 | 45 | Header / topbar |
| 2 | 556-600 (`<style>` 1) | 529-573 (`<style>` 1) | 15 | 45 | Bandeiras (ícones de idioma) — convenção padrão · Nav tabs |
| 3 | 671-831 (`<style>` 1) | 606-766 (`<style>` 1) | 16 | 161 | Barra de navegação inferior (mobile, Fase 6) · Shell desktop: sidebar + cards (decisão #1/#5, ver artefato de |
| 4 | 845-899 (`<style>` 1) | 973-1027 (`<style>` 1) | 23 | 55 | Bloco de Unidade: lista vertical, peso próprio · Fase 2 da trilha: estados (atual/disponível/pulada), selos e "Continuar" |
| 5 | 919-950 (`<style>` 1) | 1052-1083 (`<style>` 1) | 21 | 32 | Fase 7 da trilha: alternador Trilha/Mapa e modo Mapa |
| 6 | 954-1005 (`<style>` 1) | 1085-1136 (`<style>` 1) | 29 | 52 | (sem título de seção) |
| 7 | 1121-1205 (`<style>` 1) | 1299-1383 (`<style>` 1) | 67 | 85 | Diálogo em balões (estilo conversa) |
| 8 | 1271-1309 (`<style>` 1) | 1486-1520 (`<style>` 1) | 13 | 39 | (sem título de seção) |
| 9 | 1349-1383 (`<style>` 2) | 1536-1570 (`<style>` 2) | 16 | 35 | Fase 8a: imagem/múltipla escolha no flashcard (ver CLAUDE.md) · Fase 6D.5: editor visual de Cloze nativo (ver CLAUDE.md) |
| 10 | 1411-1466 (`<style>` 2) | 1623-1681 (`<style>` 2) | 13 | 56 | (sem título de seção) |
| 11 | 1575-1607 (`<style>` 3) | 1815-1847 (`<style>` 3) | 15 | 33 | (sem título de seção) |
| 12 | 1618-1693 (`<style>` 3) | 1958-2033 (`<style>` 3) | 41 | 76 | Desafios de hoje (estilo Busuu/Duolingo) |
| 13 | 1803-1926 (`<style>` 3) | 2093-2216 (`<style>` 3) | 55 | 124 | Bloco hero + filtro de fila (Fase 12, reformulado 4x após · Acesso a "Configurar sessão" (5ª rodada de grilling): saiu · "Suas palavras" (resumo fracas/medianas/fortes) |
| 14 | 2008-2675 (`<style>` 3) | 2248-2903 (`<style>` 3) | 383 | 668 | Progress / gamification view · Meu Perfil · Amigos (Perfil > Amigos) + selo "+N" + ranking de amigos · Ranking (Leaderboard) |
| 15 | 2765-2964 (`<style>` 3) | 2962-3163 (`<style>` 3) | 102 | 200 | Tela de sequência de streak (estilo Duolingo) · Plano de estudo com meta diária (estilo Busuu) · Assistente de meta de estudo (wizard multi-tela) · Lembrete de revisão acumulada (pop-up de rodapé) |
| 16 | 2973-3081 (`<style>` 3) | 3193-3300 (`<style>` 3) | 40 | 109 | (sem título de seção) |
| 17 | 3117-3164 (`<style>` 3) | 3338-3385 (`<style>` 3) | 20 | 48 | User pill / dropdown |
| 18 | 3166-3265 (`<style>` 3) | 3415-3514 (`<style>` 3) | 30 | 100 | Sino de notificações (Fase 1) · Reportar (Fase 2 -- projeto "Report global") · Fase 3 (mobile): alvos de toque de 44px e "Prática" promovida |
