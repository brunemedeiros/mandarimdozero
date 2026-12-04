# Prompt para a sessão do app `pt` sem trilha (alunos do artifact → site)

> Status: **em andamento** (aberto em 2026-11-29 pela conversa do Banco de Revisão; pego pela conversa "Site pt", `session_01W7mkF52wC7pmhXfot7kN1d`).
> Plano, decisões da dona e andamento: `docs/i18n/pt-sem-trilha-plano.md` e `docs/historico/43-site-pt-sem-trilha.md`. Quem pegar este trabalho atualiza este arquivo
> e a linha "App de português sem trilha" do `CLAUDE.md` (Estado atual). Texto abaixo = o que a dona colou na sessão nova.

## Prompt

Você vai cuidar de uma parte do app de português (`pt`, curso `portugues@en`): **abrir o site `/pt` SEM nenhuma aula na trilha**, só para
que os alunos de português que hoje estudam pelo artifact "Banco de Revisão" passem a estudar no site. Responda em português do Brasil.
Leia antes `CLAUDE.md`, `docs/i18n/auditoria-app-portugues.md`, `docs/i18n/e6-minimo-servidor-pt.md`, `docs/banco-revisao-proposta-v2.md`
e `docs/banco-revisao-auditoria.md`. Confirme o estado real (`git log`, código, `list_migrations`) antes de reimplementar qualquer coisa.
Fase grande: faça auditoria e plano primeiro, mostre à dona e só avance com a autorização dela. Nada de PR, merge ou produção sem pedido.

**Por quê:** 13 dos 24 alunos estudam português, hoje só pelo artifact (progresso só no navegador, sem XP, sem FSRS, a professora não vê).
Quero que migrem para o site, onde o Banco já suporta `portugues` (itens, Modo aula, cartões da professora, FSRS compartilhado).

**Decisões já tomadas pela dona**
- Fluxo igual ao do francês: o aluno cria conta no site; a professora vincula o nome no Banco (Banco > Alunos > Editar) e marca
  "Atualizar automaticamente"; só então o aluno sai do artifact (arquivado lá).
- O `/pt` nasce **sem trilha de aulas** (`modules: []` hoje; sem unidades). Serve a: Revisão, cartões da professora (faixa "N cartões da
  sua professora para hoje"), Aluno > Revisão, perfil/ranking/amigos se vierem de graça do molde. O que não faz sentido sem trilha fica escondido.
- `/pt` usa `/shared` (já vale para todos os sites), mas tem especificidades: família latina (`shared/core/familias/latina.js`), teclado de
  acentos do português (hoje só o do francês; conferir), português de Portugal = "Quase" (`portugues-variantes.js`), TTS pt (regras v3).
- Regra "site em inglês não tem NADA em português" (`.claude/rules/i18n.md`): site `pt` só com UI em inglês (`siteLanguages: ["en"]`).
- Paridade entre sites e conteúdo/UI nascem traduzidos; Grátis x Premium: responder explicitamente (sugestão: tudo grátis).

**O que o registro mostra hoje:** entrada `pt` em `languages/registry.json` com `enabled:false`, `modules:[]`, `siteLanguages:["en"]`;
pasta `pt/` não existe; E8 (gabarito) é só plano; pendências conhecidas T8 (deck público legado sem idioma) e T9 (link de turma do Mural
vai para `/fr`), em `docs/i18n/e6-minimo-servidor-pt.md` 3.3 (hoje `tests/registro` e `test_legacy_parity` falham por elas).
A rotina da madrugada do site (`review-bank-agent`) é só francês; os cadernos de português são lidos pela tarefa do artifact
(`trig_01VZTHVUBYeczGJMteBYNG3e`, "Recap dos alunos", escreve via ArtifactData). Migrar a leitura dos cadernos de português para a rotina
do site é parte do plano (não desligar a antiga antes). Agentes de teste: `tests/banco-revisao/`, `tests/registro/`.

**Peça 2 (junto, mas separada em etapa): não perder o progresso dos alunos do artifact**
Dois níveis de progresso:
1. *Aula* (já no banco do artifact: nivel/proxima/ultimo_resultado/ultima_revisao/revisoes por item): migrar no servidor. O importador
   (`shared/review-bank-import.js`) hoje IGNORA `nivel/proxima`; converter para o estado FSRS com `rbItemFsrsCard`/`rbItemFsrsFromLevel`
   ao semear o cartão, sem apagar nada que o site já tenha (o mais recente vence).
2. *Estudo em casa do aluno* (caixas `{box,due,seen}` em `localStorage['rev-prog-<chave>']`, intervalos [0,1,3,7,14,30]): existe SÓ no
   navegador do aluno. Proposta: botão "Exportar meu progresso" na área do aluno do artifact (gera um código) + importação no site
   ("Trazer meu progresso", ou "Aplicar progresso do aluno" na ficha do Banco), casando por `import_key` ou hash de pergunta|resposta
   normalizadas, semeando o FSRS do cartão novo pela caixa, o mais recente vence. Reaproveitar o caminho que já existe
   (`get_my_pending_bank_grades` → `applyPendingBankReviews` → `applyMemoryGrade`). **Nunca apagar progresso de memória (FSRS)**;
   qualquer escrita em produção só com autorização explícita da dona, Staging antes.
O artifact em si (https://claude.ai/artifact/21KC5jCBvhWL8jM7ft9NpP) é de outra conversa; peça a mudança do botão de exportar à dona/àquela conversa
ou proponha o trecho de código, não republique por cima sem ler a versão atual.

**Entrega esperada:** (1) auditoria curta do que falta para abrir `/pt` sem trilha (tela de entrada, menu, Revisão, convite, e-mails
bilíngues do Auth, teclado de acentos, PWA/manifest, deploy-pages, testes de registro); (2) plano em etapas com o que é grátis x Premium;
(3) só depois da aprovação, implementar por etapa; registrar em `docs/historico/` e atualizar a linha no `CLAUDE.md`.
