# Mapa dos trechos de CSS iguais entre fr e zh

Gerado por `node scripts/css-comum-mapa.js 30` em 2026-12-14 (só leitura). Plano: `docs/css-comum/plano.md`.
As linhas mudam toda semana: gerar de novo no começo de cada etapa.

- Blocos de estilo (regra, `@media` inteiro...): fr 647, zh 821; **483 iguais e na mesma ordem**
  (74.7% do fr).
- Trechos contínuos iguais: 53; com 30 linhas ou mais: **12**, somando 813 linhas do fr
  (o resto são trechos curtos entre regras que só existem num site).

| # | fr (linhas) | zh (linhas) | Blocos | Linhas | Seções |
|---|---|---|---|---|---|
| 1 | 443-487 (`<style>` 1) | 400-440 (`<style>` 1) | 3 | 45 | Header / topbar |
| 2 | 528-572 (`<style>` 1) | 501-545 (`<style>` 1) | 15 | 45 | Bandeiras (ícones de idioma) — convenção padrão · Nav tabs |
| 3 | 643-803 (`<style>` 1) | 578-738 (`<style>` 1) | 16 | 161 | Barra de navegação inferior (mobile, Fase 6) · Shell desktop: sidebar + cards (decisão #1/#5, ver artefato de |
| 4 | 817-871 (`<style>` 1) | 946-1000 (`<style>` 1) | 23 | 55 | Bloco de Unidade: lista vertical, peso próprio · Fase 2 da trilha: estados (atual/disponível/pulada), selos e "Continuar" |
| 5 | 891-922 (`<style>` 1) | 1025-1056 (`<style>` 1) | 21 | 32 | Fase 7 da trilha: alternador Trilha/Mapa e modo Mapa |
| 6 | 926-977 (`<style>` 1) | 1058-1109 (`<style>` 1) | 29 | 52 | (sem título de seção) |
| 7 | 1338-1370 (`<style>` 6) | 1580-1612 (`<style>` 6) | 15 | 33 | (sem título de seção) |
| 8 | 1381-1456 (`<style>` 6) | 1723-1798 (`<style>` 6) | 41 | 76 | Desafios de hoje (estilo Busuu/Duolingo) |
| 9 | 1566-1689 (`<style>` 6) | 1858-1981 (`<style>` 6) | 55 | 124 | Bloco hero + filtro de fila (Fase 12, reformulado 4x após · Acesso a "Configurar sessão" (5ª rodada de grilling): saiu · "Suas palavras" (resumo fracas/medianas/fortes) |
| 10 | 1771-1812 (`<style>` 6) | 2013-2044 (`<style>` 6) | 26 | 42 | (sem título de seção) |
| 11 | 1948-1995 (`<style>` 8) | 2175-2222 (`<style>` 9) | 20 | 48 | User pill / dropdown |
| 12 | 1997-2096 (`<style>` 8) | 2252-2351 (`<style>` 9) | 30 | 100 | Sino de notificações (Fase 1) · Reportar (Fase 2 -- projeto "Report global") · Fase 3 (mobile): alvos de toque de 44px e "Prática" promovida |
