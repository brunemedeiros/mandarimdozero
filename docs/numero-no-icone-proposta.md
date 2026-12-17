# Número no ícone do site instalado (proposta, 2026-12-15)

Pedido da autora: no lugar do widget (em espera, ver `docs/app-loja-lembretes.md`), mostrar no ícone do site instalado
o total de **cartões da professora para hoje**, em todos os sites (fr, zh, pt), **grátis para todas**. Prévia visual:
`docs/numero-no-icone-previa.html`. **Prévia aprovada pela autora em 2026-12-15 e implementada** (código em
`shared/core/revisao-decks.js`: `updateAppIconCount`, `scheduleAppIconCount`, `clearAppIconCount`; ganchos no fim do
carregamento, em `saveState()` e ao sair da conta, em `shared/auth.js`; teste `tests/numero-no-icone/`).

## Como funcionaria

- O número é o mesmo da faixa "N cartões da sua professora para hoje" (`classReviewTodayCount()` em
  `shared/core/revisao-decks.js`). Com 0 cartões, o número some do ícone.
- Cada site instalado é um app separado na tela do celular: o ícone do francês mostra os cartões do francês, o do chinês
  os do chinês, o do português os do português.
- O número é atualizado quando a aluna abre o site, quando volta para ele (troca de aba ou de app) e a cada cartão revisado.
  Ao sair da conta, o número some.
- Recurso do navegador: Badging API (`navigator.setAppBadge` / `clearAppBadge`). Não precisa de servidor, migration
  nem Edge Function.

## Onde aparece (limites do próprio celular ou computador)

| Onde | Aparece? |
|---|---|
| iPhone (iOS 16.4 ou mais novo), site instalado na tela de início | Sim, **só se a aluna aceitou as notificações do site** (regra da Apple) |
| Android, site instalado | **Não** (o Android não tem esse recurso; a bolinha que às vezes aparece no ícone vem de notificação não lida, não do número). Corrigido em 2026-12-17: a prévia dizia "depende do celular" |
| Computador (Chrome ou Edge, Windows ou Mac), site instalado como app | Sim, no ícone da barra de tarefas (no Linux não aparece) |
| Site aberto no navegador, sem instalar | Não aparece |

## Limite importante: o número pode ficar velho

Com o site fechado, nada roda para atualizar o número. Ele mostra o valor da última vez que o site foi aberto.
Exemplos: revisou tudo no computador, o ícone do celular continua com "3" até abrir o site no celular; no dia seguinte
chegam cartões novos e o ícone ainda mostra o número de ontem.

Para atualizar com o site fechado seria preciso mandar o número junto com uma notificação (push) do servidor. Só funciona
para quem ativou as notificações (hoje nenhuma aluna) e muda a Edge Function `notification-cron`. Fica para uma segunda
etapa, se a recontagem de 26/12 mostrar alunas usando o celular.

## Grátis x Premium

Tudo grátis, para todas (decisão da autora, 2026-12-15).

## Decisões da autora (2026-12-15)

1. **Sem janela de novidades desta vez.** Sem a janela, também não há artigo na Central de Ajuda: o artigo só seria aberto
   pelo "Saiba mais" da janela (a Central ainda não tem link em nenhum menu).
2. **Aceito o número velho com o site fechado** nesta primeira etapa. Atualizar pelo push fica para depois da recontagem
   de 26/12.

## Como a autora confere (2026-12-17)

A autora não tem iPhone e o Android não mostra o número. O jeito de conferir é no computador com Windows: instalar o site como
app pelo Chrome ou Edge e entrar com uma conta de aluna que tenha cartões da professora para hoje.
