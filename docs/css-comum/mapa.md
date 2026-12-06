# Mapa dos trechos de CSS iguais entre fr e zh

Gerado por `node scripts/css-comum-mapa.js 30` em 2026-12-06 (só leitura). Plano: `docs/css-comum/plano.md`.
As linhas mudam toda semana: gerar de novo no começo de cada etapa.

- Blocos de estilo (regra, `@media` inteiro...): fr 1635, zh 1807; **1464 iguais e na mesma ordem**
  (89.5% do fr).
- Trechos contínuos iguais: 59; com 30 linhas ou mais: **19**, somando 2436 linhas do fr
  (o resto são trechos curtos entre regras que só existem num site).

| # | fr (linhas) | zh (linhas) | Blocos | Linhas | Seções |
|---|---|---|---|---|---|
| 1 | 469-513 (`<style>` 1) | 426-466 (`<style>` 1) | 3 | 45 | Header / topbar |
| 2 | 554-598 (`<style>` 1) | 527-571 (`<style>` 1) | 15 | 45 | Bandeiras (ícones de idioma) — convenção padrão · Nav tabs |
| 3 | 669-829 (`<style>` 1) | 604-764 (`<style>` 1) | 16 | 161 | Barra de navegação inferior (mobile, Fase 6) · Shell desktop: sidebar + cards (decisão #1/#5, ver artefato de |
| 4 | 843-897 (`<style>` 1) | 971-1025 (`<style>` 1) | 23 | 55 | Bloco de Unidade: lista vertical, peso próprio · Fase 2 da trilha: estados (atual/disponível/pulada), selos e "Continuar" |
| 5 | 917-948 (`<style>` 1) | 1050-1081 (`<style>` 1) | 21 | 32 | Fase 7 da trilha: alternador Trilha/Mapa e modo Mapa |
| 6 | 952-1003 (`<style>` 1) | 1083-1134 (`<style>` 1) | 29 | 52 | (sem título de seção) |
| 7 | 1119-1203 (`<style>` 1) | 1296-1380 (`<style>` 1) | 67 | 85 | Diálogo em balões (estilo conversa) |
| 8 | 1269-1307 (`<style>` 1) | 1483-1517 (`<style>` 1) | 13 | 39 | (sem título de seção) |
| 9 | 1347-1381 (`<style>` 2) | 1533-1567 (`<style>` 2) | 16 | 35 | Fase 8a: imagem/múltipla escolha no flashcard (ver CLAUDE.md) · Fase 6D.5: editor visual de Cloze nativo (ver CLAUDE.md) |
| 10 | 1409-1464 (`<style>` 2) | 1620-1678 (`<style>` 2) | 13 | 56 | (sem título de seção) |
| 11 | 1573-1605 (`<style>` 3) | 1812-1844 (`<style>` 3) | 15 | 33 | (sem título de seção) |
| 12 | 1616-1690 (`<style>` 3) | 1955-2029 (`<style>` 3) | 40 | 75 | Desafios de hoje (estilo Busuu/Duolingo) |
| 13 | 1800-1929 (`<style>` 3) | 2089-2218 (`<style>` 3) | 61 | 130 | Bloco hero + filtro de fila (Fase 12, reformulado 4x após · Acesso a "Configurar sessão" (5ª rodada de grilling): saiu · "Suas palavras" (resumo fracas/medianas/fortes) |
| 14 | 2011-2680 (`<style>` 3) | 2250-2907 (`<style>` 3) | 384 | 670 | Progress / gamification view · Meu Perfil · Amigos (Perfil > Amigos) + selo "+N" + ranking de amigos · Ranking (Leaderboard) |
| 15 | 2770-2969 (`<style>` 3) | 2966-3167 (`<style>` 3) | 102 | 200 | Tela de sequência de streak (estilo Duolingo) · Plano de estudo com meta diária (estilo Busuu) · Assistente de meta de estudo (wizard multi-tela) · Lembrete de revisão acumulada (pop-up de rodapé) |
| 16 | 2978-3086 (`<style>` 3) | 3197-3304 (`<style>` 3) | 40 | 109 | (sem título de seção) |
| 17 | 3122-3169 (`<style>` 3) | 3342-3389 (`<style>` 3) | 20 | 48 | User pill / dropdown |
| 18 | 3171-3270 (`<style>` 3) | 3419-3518 (`<style>` 3) | 30 | 100 | Sino de notificações (Fase 1) · Reportar (Fase 2 -- projeto "Report global") · Fase 3 (mobile): alvos de toque de 44px e "Prática" promovida |
| 19 | 3327-3792 (`<style>` 4) | 3575-4039 (`<style>` 4) | 374 | 466 | Perfil: passada de design (Visão geral, Metas, Progresso, Amigos) · Configurações no Design System do painel (Pico escopado em .painel, 2026-10-17) · Lições: opções de múltipla escolha com o mesmo dourado das outras · Painéis (Admin, Professora, Minhas aulas): passada de design 2026-10-12 |
