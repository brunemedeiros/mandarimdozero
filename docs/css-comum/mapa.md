# Mapa dos trechos de CSS iguais entre fr e zh

Gerado por `node scripts/css-comum-mapa.js 30` em 2026-12-10 (só leitura). Plano: `docs/css-comum/plano.md`.
As linhas mudam toda semana: gerar de novo no começo de cada etapa.

- Blocos de estilo (regra, `@media` inteiro...): fr 1083, zh 1256; **912 iguais e na mesma ordem**
  (84.2% do fr).
- Trechos contínuos iguais: 59; com 30 linhas ou mais: **19**, somando 1682 linhas do fr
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
| 14 | 2008-2049 (`<style>` 3) | 2248-2279 (`<style>` 3) | 26 | 42 | (sem título de seção) |
| 15 | 2056-2400 (`<style>` 4) | 2286-2628 (`<style>` 4) | 185 | 345 | Badges (admin) · Reports (admin) · Analytics (admin) · Perfil público (Fase 1, ver CLAUDE.md) |
| 16 | 2490-2689 (`<style>` 4) | 2687-2888 (`<style>` 4) | 102 | 200 | Tela de sequência de streak (estilo Duolingo) · Plano de estudo com meta diária (estilo Busuu) · Assistente de meta de estudo (wizard multi-tela) · Lembrete de revisão acumulada (pop-up de rodapé) |
| 17 | 2698-2806 (`<style>` 4) | 2918-3025 (`<style>` 4) | 40 | 109 | (sem título de seção) |
| 18 | 2842-2889 (`<style>` 4) | 3063-3110 (`<style>` 4) | 20 | 48 | User pill / dropdown |
| 19 | 2891-2990 (`<style>` 4) | 3140-3239 (`<style>` 4) | 30 | 100 | Sino de notificações (Fase 1) · Reportar (Fase 2 -- projeto "Report global") · Fase 3 (mobile): alvos de toque de 44px e "Prática" promovida |
