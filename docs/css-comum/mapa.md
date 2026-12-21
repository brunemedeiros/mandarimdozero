# Mapa dos trechos de CSS iguais entre fr e zh

Gerado por `node scripts/css-comum-mapa.js 30` em 2026-12-14 (só leitura). Plano: `docs/css-comum/plano.md`.
As linhas mudam toda semana: gerar de novo no começo de cada etapa.

- Blocos de estilo (regra, `@media` inteiro...): fr 510, zh 684; **398 iguais e na mesma ordem**
  (78.0% do fr).
- Trechos contínuos iguais: 56; com 30 linhas ou mais: **10**, somando 627 linhas do fr
  (o resto são trechos curtos entre regras que só existem num site).

| # | fr (linhas) | zh (linhas) | Blocos | Linhas | Seções |
|---|---|---|---|---|---|
| 1 | 443-487 (`<style>` 1) | 400-440 (`<style>` 1) | 3 | 45 | Header / topbar |
| 2 | 528-572 (`<style>` 1) | 501-545 (`<style>` 1) | 15 | 45 | Bandeiras (ícones de idioma) — convenção padrão · Nav tabs |
| 3 | 643-803 (`<style>` 1) | 578-738 (`<style>` 1) | 16 | 161 | Barra de navegação inferior (mobile, Fase 6) · Shell desktop: sidebar + cards (decisão #1/#5, ver artefato de |
| 4 | 817-871 (`<style>` 1) | 946-1000 (`<style>` 1) | 23 | 55 | Bloco de Unidade: lista vertical, peso próprio · Fase 2 da trilha: estados (atual/disponível/pulada), selos e "Continuar" |
| 5 | 891-922 (`<style>` 1) | 1025-1056 (`<style>` 1) | 21 | 32 | Fase 7 da trilha: alternador Trilha/Mapa e modo Mapa |
| 6 | 926-977 (`<style>` 1) | 1058-1109 (`<style>` 1) | 29 | 52 | (sem título de seção) |
| 7 | 1400-1451 (`<style>` 8) | 1634-1685 (`<style>` 7) | 26 | 52 | Buttons · Review / SRS flashcard |
| 8 | 1475-1511 (`<style>` 9) | 1693-1729 (`<style>` 8) | 20 | 37 | Combinar (jogo da memória: cartas viradas, revela em pares) |
| 9 | 1674-1721 (`<style>` 11) | 1912-1959 (`<style>` 12) | 20 | 48 | User pill / dropdown |
| 10 | 1723-1822 (`<style>` 11) | 1989-2088 (`<style>` 12) | 30 | 100 | Sino de notificações (Fase 1) · Reportar (Fase 2 -- projeto "Report global") · Fase 3 (mobile): alvos de toque de 44px e "Prática" promovida |
