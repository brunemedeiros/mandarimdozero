# 43. Site `/pt` sem trilha: etapas 1 e 2 (2026-11-30)

Plano, auditoria e decisões da dona: `docs/i18n/pt-sem-trilha-plano.md`. Branch `claude/wizardly-planck-xevr7n`, sem PR.
Nada foi para a produção: o `pt` continua `enabled:false` no registro, então o `/pt` existe no repositório mas não aparece
em nenhum menu nem no portão. Grátis x Premium: tudo grátis.

## Etapa 1: código comum (vale para todos os sites)
| O quê | Onde | Por quê |
|---|---|---|
| Trava "site só nos idiomas do curso" | `shared/i18n/i18n.js` (`<html data-site-langs>`, `pageSiteLanguages`, `clampUiLangToPage`), `shared/auth.js` (`pageSiteLanguage`, primeiro acesso) | Antes nada aplicava o `siteLanguages`: conta com site em português abrindo o `/pt` veria português e gravaria em `portugues@pt-BR`. Agora o `/pt` fica em inglês, grava em `portugues@en` e NÃO muda a preferência do navegador nem o idioma salvo na conta (o `/fr` continua como era). Página sem o atributo: nada muda |
| Portão sem saída | `index.html` (`afterAuthResolved`) | Conta com curso salvo num idioma desligado ficava parada no portão; agora vê a escolha de curso |
| Convite da professora pelo registro (T10) | `shared/teacher-invites.js` (`tinviteLangs`, `teacherInviteURL`) | O convite não listava o Português e o link caía no `/fr` |
| Link de turma do Mural pelo registro (T9) | `shared/mural.js` (`muralClassroomURL`) | Turma de português levava ao `/fr`; agora vai para a pasta do idioma da turma |
| Editor de campos com `pt` e `en` | `shared/flashcard-field-editor.js` | Campo de resposta novo nasce no idioma de tradução do curso (`en` no pt; `pt-BR` no fr/zh, igual a antes) |
| Trilha sem nenhuma unidade | `shared/core/trilha-licao.js` (`renderUnitsGrid`) | Mostra o mesmo "Em breve" do nível A2 do fr, com a faixa dos cartões da professora no alto; sem "Continue de onde parou", sem seletor de nível e sem a frase "complete uma unidade". fr e zh nunca passam por aqui |
| Missão "fácil" por site | `shared/core/quase-iguais-dados.js` + gancho opcional `easyPool` em `shared/core/lang-hooks-contrato.js` | Sem trilha, "Complete sua primeira lição" não pode ser sorteada |
| Botão de editar Metas opcional | `shared/wizard.js` | O `/pt` não tem a aba Metas (escondida, decisão da dona) |
| Nome do app instalado no idioma do site | `scripts/generate_pwa_assets.py` (lê `brand.appName`/`manifestLang` do registro) | O `/pt` se chama "Portuguese with Prof. Brune"; fr e zh saem iguais |

Textos novos (pt-BR e en, confiança ALTA): `fieldEditor.lang.pt/en`, `toast.voiceMissingPt`, `ankiExport.appName.pt`, `ankiExport.field.portuguese`,
`ankiExport.filename.pt.all/unit`, `brand.title.pt`, `settings.export.descPt`, `publicProfile.footer.askPt` (registrados em `tests/i18n/test_i18n_unit.js`).

## Etapa 2: a pasta `pt/` (desligada)
- `pt/index.html`: cópia do `fr/index.html` sem Conjugação, Desafios, Ditados, Metas e seletor de idioma; `<html lang="en" data-site-langs="en">`;
  catálogo `en.js` carregado direto (sem piscar português); título, descrição e cartões de rede social em inglês; CSP pelo `scripts/csp-atualizar.js`.
- `pt/app.js` (dados e configuração, cópia enxuta do fr): `APP_KEY='portugues'`, `LANG_ID='pt'`, missões do dia só com o que dá para fazer sem
  lição (sequência; revisar, Revisão rápida, Combinar, atrasados, ouvir 10 áudios; ganhar 50 XP), exportação Anki com nomes de português.
- `pt/lang-hooks.js`: voz `pt-BR` (velocidade 1.0), teclado e regras do português (`FamiliaLatinaIdiomas.pt`, de `shared/core/familias/latina-idiomas.js`),
  `typedAnswerLang:'pt-BR'` (português de Portugal = Quase), `easyPool`.
- `pt/content.js` (níveis A1 e A2, nenhuma unidade), `pt/content.en.js` (nomes dos níveis), `pt/curriculum-changes.js` e `pt/audio-manifest.js` vazios.
- `pt/manifest.json`, `pt/icons/`, `pt/logo/` gerados por `scripts/generate_pwa_assets.py` (mesmo "B"; entrada `pt` em `shared/app-identity.json`).
- `pt/service-worker.js` (cache próprio `portuguese-with-prof-brune-`), `.github/workflows/deploy-pages.yml` (`__BUILD_ID__` e trava de peças com o pt).

## Testes
- Novo `tests/pt-sem-trilha/test_playwright.js`: 61/61 (claro e escuro, 1200 e 390): abre sem erro, inglês com o navegador em português, preferência do
  navegador intacta, progresso em `portugues@en`, sem Conjugação/Desafios/Ditados/Metas, "Coming soon" sem "Continue", faixa da professora no Estudo e na
  Revisão, sessão só com os cartões dela, teclado do português, "autocarro" por "ônibus" = Quase com a forma do Brasil, nenhum português na tela.
- Regressão das áreas tocadas: ver o resultado no relatório da entrega (mesma data).

## Pendências desta frente
- Etapa 3 (T8 no servidor), 4 (progresso da aula no cartão, aprovada para todos os sites), 5 (progresso de casa), 6 (abrir: `enabled:true`, curso `beta`,
  testes do registro), 7 (virada por aluno e texto da rotina da madrugada).
- Ao abrir (Etapa 6): o botão "Escrever lembrete" da Visão Geral do Admin ainda exclui o Português de propósito (`shared/admin-overview.js`, outra conversa,
  "até o site pt abrir"); `tests/registro` acusa literais em `admin-overview.js` e `admin-reminder-ui.js`, de outra conversa.
- Cor da marca do `/pt`: hoje igual ao fr (azul); o registro e o manifest usam o verde `#009C3B` só na barra do navegador. Pergunta para a dona.

## 2026-12-03: gerador do `pt/index.html`, textos da Revisão sem trilha e Etapa 4 (código pronto, migration NÃO aplicada)
- **Gerador** `scripts/gerar-pt-index.py`: o `pt/index.html` passa a ser SEMPRE o `fr/index.html` com as trocas do `/pt` (antes era uma cópia
  à mão, que já tinha ficado para trás: a `main` mudou CSS e scripts do fr depois dela, inclusive o "Trazer meu progresso"). Mudou o fr: rode o
  gerador e `node scripts/csp-atualizar.js`. Guarda `tests/pt-sem-trilha/test_gerador.js` (`--check`). O csp-atualizar também consertou a lista
  "busque já" do fr e do zh, que a `main` tinha deixado sem o `progresso-trazer.js`.
- **Textos da Revisão** (pedido da dona, valem para todos os sites): com cartões da professora para hoje e nada mais, o resumo diz
  "Por hoje, faltam só os cartões da sua professora." (`review.today.onlyTeacher`; antes "Tudo em dia por hoje", que contradizia a faixa); site sem
  nenhuma unidade: "Nenhum Deck ainda. Crie um Deck para os seus próprios cartões." (`review.deck.noneYetNoTrail`; antes "Conclua uma lição...").
- **Etapa 4: o cartão nasce com o progresso da aula** (aprovada para todos os sites em 2026-11-30):
  - Migration `168_my_bank_card_class_state.sql` (só leitura, sem DROP; só conta individual, Turma fica de fora): `get_my_bank_card_class_state`.
    **Não aplicada** em Staging nem produção (a dona pediu para ver antes).
  - App: `seedBankCardsFromClass()`/`bankSeedCardFromItem()` em `shared/review-bank-student.js`, chamados no carregamento DEPOIS das respostas
    pendentes da aula e ao voltar para a aba. Só cartão NUNCA estudado no site; usa a mesma conversão do Modo aula (`rbItemFsrsCard`); sem XP,
    sequência ou estatística; marca `bankSeed` no cartão. Sem a 168 no banco, nada muda.
  - Convivência com o "Trazer meu progresso" (outra conversa, PR #599, Etapa 5 do plano feita lá): cartão que só tem o histórico da aula aceita
    o progresso de casa se ele for MAIS RECENTE (`shared/progresso-trazer.js`, `bankProgressHomeLastReview`).
  - Testes: `tests/banco-revisao-compartilhado/run.sh` 66/66 (7 novos da 168, Postgres local), `tests/banco-revisao/test_semear_aula.js` 17/17,
    `test_trazer_progresso.js` 13/13, `test_banner_professora.js` 106/106, `tests/pt-sem-trilha` 61/61, `test_sem_portugues_en` 6/6, CSP 12/12.
  - Limite conhecido: as fichas de português do Banco do site são cópias antigas (14/10). Para os alunos de português, a Etapa 4 só vale
    depois de trazer o estado atual do artifact (Etapa 4a: arquivo novo do artifact + importação que atualiza nível e data quando o do artifact
    for mais novo).
- **Cor do `/pt`**: prévias de 4 verdes mostradas à dona (A bandeira com texto branco 3,6:1; B `#00B347` com texto escuro; C `#3CC46F` com texto
  escuro; D detalhes na cor da bandeira e botão `#008A34` com branco 4,5:1). Aguardando a escolha; vai num `pt/tema.css` ligado pelo gerador.

## 2026-12-03 (tarde): 168 no Staging, cor D, pedido do arquivo da Etapa 4a
- A migration da Etapa 4 virou **168** (`168_my_bank_card_class_state.sql`): o número 167 já tinha sido usado no Staging por outra conversa
  (`167_teacher_class_links_cover`). Aplicada no **Staging** pela MCP: versão `20261203012230`; conferido: `security definer`, `search_path=public`,
  anon sem permissão, authenticated com permissão, hash dos itens igual antes e depois (`203924be...`); chamada simulada como aluno vinculado
  (transação desfeita): 8 cartões, 0 com progresso. **Produção: não aplicada** (aguarda a dona).
- Cor do `/pt`: **opção D** escolhida pela dona: `pt/tema.css` (verde da bandeira `#009C3B` nos detalhes, `#008A34` com branco nas caixas com texto,
  4,5:1), ligado no fim do `<head>` pelo gerador; no SW. Testes `tests/cores-marca/*` todos ok, `tests/pt-sem-trilha` 61/61. Ainda em azul: o tom das
  colunas "New" (`--count-new`) e a legenda do gráfico da semana (pergunta para a dona).
- Etapa 4a: pedido enviado à conversa "Banco de Revisão" (session_01MbTyCoU1yEuwCeRkWS9maB) para gerar, com a dona, o arquivo com o estado atual dos
  alunos de português no artifact (fora do repositório; a dona traz o arquivo para esta conversa).

## 2026-12-03 (noite): 168 na produção, cores de função, comparação da Etapa 4a
- `168_my_bank_card_class_state` na **produção** (autorizada pela dona): versão `20261203015520`; `security definer`, `search_path=public`, anon sem
  permissão; hash dos itens igual antes e depois (`44311cea...`, 3.423 itens). Só muda algum cartão quando o código do site for publicado (PR).
- Cores: só as cores da MARCA mudam por site (`--seal-red`, `--seal-red-dark`, `--brand-fill`); as de FUNÇÃO (Novo/Aprendendo/Revisar, memória,
  acerto, erro, notas) são iguais em fr, zh e pt. O `--mem-mid` verde que tinha entrado no `pt/tema.css` saiu (no zh ele também é azul).
- Etapa 4a: comparação (só leitura) do arquivo do artifact de 03/12 com a produção, fora do repositório (tem dados de alunos). Totais: 18 alunos
  no arquivo (1 novo no site), 4.104 itens; 1.396 já existem no site; 2.708 novos (2.215 aprovados, 448 pendentes, 45 cortados); 396 com progresso
  mais novo no artifact e 0 mais novo no site; 152 com status diferente; 97 com texto diferente; 57 itens só no site (dos 5 alunos que a rotina
  do site leu até 09/11); 96 Récaps e 71 respostas. Nenhum aluno de português tem conta vinculada: nada disso toca FSRS de aluno.
  O importador atual NÃO serve como está (cria aluno duplicado para quem não tem `import_key` e apaga/regrava as respostas importadas antes).
  Aguardando as decisões da dona (seção 4 do plano).
- Decisões da dona (2026-12-03) para a Etapa 4a: status diferente e texto diferente: **vale o artifact**; respostas do Modo aula: acrescentar as
  novas **sem apagar** as de outubro; gravação: arquivo novo do artifact pouco antes, cópia de segurança fora do repositório, ensaio em banco local,
  produção aluno por aluno. Os 57 itens que só existem no site (5 alunos da rotina): lista enviada à dona por expressão (no chat, não no repositório),
  com a marca de quais têm um parecido no artifact; aguardando a escolha dela.
- 2026-12-04: dona aprovou cortar os itens "parecidos" e manter os sem par. Correção: a lista enviada tinha 58 linhas (o item "to go → ir" da
  Clare tem a mesma chave de um do Justin e, na Clare, já casa com o artifact): são **37 cortes** e 19 mantidos.
- Gerador `scripts/banco-artifact-atualizar.py` (sem dados; lê o arquivo e monta um SQL por aluno, cada um numa transação, com relatório do que
  mudou). Regras: as decisões acima; aluno com conta vinculada faz o script parar; item que casa com o artifact nunca é cortado; nada é apagado;
  rodar de novo não muda nada. Teste `tests/banco-artifact-atualizar/run.sh` (dados inventados, Postgres local): 18/18 + trava do aluno vinculado.
- Ensaio com os dados reais no Postgres local (estado do site reconstruído a partir da produção; fora do repositório): 2.708 itens novos, 396
  progressos, 152 status, 37 cortes, 96 Récaps, 71 respostas, 4 alunos com a chave gravada e 1 criado; 0 chave repetida; 2ª rodada sem mudança.
  Achado no ensaio e corrigido: o artifact grava a hora das respostas em milissegundos.
- Aplicação (a decidir com a dona): o SQL real tem ~1,8 MB (não passa pela ferramenta do Claude): a dona cola no SQL Editor, em partes, depois de
  um arquivo novo do artifact e de uma cópia de segurança DENTRO do banco (tabelas `*_backup_pt_AAAAMMDD`).
- 2026-12-04, decisão da dona: a gravação da Etapa 4a fica para DEPOIS, quando o `/pt` estiver pronto para os alunos criarem conta (arquivo novo
  do artifact nessa hora). O gerador, o teste e a lista dos 37 cortes ficam prontos; a lista real fica fora do repositório (refazer a
  comparação com o arquivo novo e conferir se a lista mudou). O `pt/index.html` já carrega `shared/progresso-trazer.js` logo depois de
  `review-bank-student.js` (vem do fr pelo gerador).

## 2026-12-04: Etapa 3 (T8, deck público legado de português)
- Migration `169_public_note_native_portugues.sql` (só `create or replace`, mesma assinatura e permissões, sem DROP): no cartão ANTIGO (sem
  `fields`) de português, o idioma estudado passa a ser `pt` e a tradução sai no idioma do curso (`en`); fr e zh iguais a antes. Mesma regra no
  app (`nativeNoteEditorStateFromLegacyRow`, `shared/flashcard-native-persistence.js`: tradução pelo `LanguageRegistry.baseTranslationLangOf`).
  Cartão de português com mídia deixa de ser "incompatível" (agora a mídia tem Field de destino), igual ao fr.
- Testes: `tests/fase-public-deck/test_legacy_parity.js` 19/19 (antes 16/17: era a falha conhecida T8; casos novos de português normal, com mídia,
  múltipla escolha e lacuna); `tests/fase-public-deck/run.sh` com a 169: só as 8 falhas que já existiam na `main` (C4, C12, C13, I2, I3, I6, S4, Z3,
  de outra frente), e o teste do legado de português atualizado de propósito; testes do editor (fase-g, k2*) todos ok.
- **Staging**: versão `20261204003430`; `search_path=public`; anon e authenticated sem permissão (como na 071); teste ao vivo: português sai
  `pt`/`en`, francês igual. **Produção: não aplicada** (aguarda a dona). Produção hoje: 7 cartões próprios, 0 de português (nada muda para
  ninguém); hash da conversão de fr/zh antes: `9e90bc5671aa76a04110a533b3a75a20` (conferir igual depois).

- 2026-12-04: `169_public_note_native_portugues` na **produção** (autorizada pela dona): versão `20261204004540`; `search_path=public`, anon sem
  permissão; hash da conversão dos cartões de fr/zh igual antes e depois (`9e90bc5671aa76a04110a533b3a75a20`). T8 fechada.

## 2026-12-04: Etapa 6 (abrir o `/pt` como beta), autorizada pela dona; PR aberto, NÃO mesclado
- `languages/registry.json`: `pt` com `enabled:true` e o curso `en` com status `beta` (`languages/registry.js` regerado por
  `node scripts/build-registry.js`). Efeito: o português entra em `AVAILABLE_LANGUAGES`/`LanguageRegistry.enabled()`. Aparece na entrada só com
  "I speak English" (com a etiqueta beta), no "Adicionar curso" para quem fala inglês, nos filtros de idioma do Admin (Notificações, Analytics), no
  Ranking/Perfil/Amigos (abas por idioma) e no deck público. Para quem fala português, nada muda (o curso `portugues` só existe com site em inglês).
- Testes atualizados de propósito (esperavam só fr e zh): `tests/registro/test_registry.js` (langIdMap/folderMap/AVAILABLE_LANGUAGES com pt; curso
  en beta), `tests/login-obrigatorio/test_entrada_idioma.js` (168/168) e `tests/curso-progresso/test_menu_cursos_browser.js` (26/26) e `test_portao_cursos_browser.js` (25/25).
  `tests/pt-sem-trilha/test_playwright.js` 61/61. Comentários antigos "pt fora de AVAILABLE_LANGUAGES" atualizados (`registry-api.js`, `admin-students.js`).
- **"Escrever lembrete" continua SEM o português** (de propósito, decisão a confirmar com a dona): não é só o botão. O servidor recusa
  (`163`: `language_unavailable`), a Edge Function `admin-send-reminder` só conhece fr/zh (`SITE_OF`) e os rascunhos falam de "lição", que o `/pt` não
  tem. Ligar exige migration + novo deploy da função + rascunhos próprios do `/pt` (sem lição). Fica como pendência separada.
- Regressão (agente `regressao`, contra o commit anterior): só as falhas que já existiam (registro: literais de outra conversa; i18n_unit: answerPanel.*,
  painel.busca.vazio, progImp.*; stubs TypeError do curso-progresso e do i18n). Painel Admin, Professora (913/913), Ranking (75/75), Amigos, Perfil, paridade,
  CSP, publicação e PWA sem falha.
- 2026-12-04 (pedido da dona, no mesmo PR): o botão "Eu falo inglês" passa a ser SEMPRE "I speak English" (com `lang="en"`), também na página em
  português (entrada, cadastro e "Adicionar curso"; `shared/i18n/pt-BR.js`, `index.html`, `shared/my-courses.js`; par em `DELIBERATE_PT_CHANGES`). Na página
  em inglês o outro botão continua "I speak Portuguese" (regra "site em inglês não tem nada em português").
- 2026-12-04 (pedido da dona): com "I speak English" escolhido numa página em português, o título vira "Courses for English speakers" e a etiqueta
  "beta" (chave nova `courses.betaEn`, `courseBetaLabel()` em `shared/my-courses.js`, com `lang="en"`); vale na entrada, no cadastro, no "Adicionar curso"
  e no primeiro acesso. CSP do `index.html` atualizada (`scripts/csp-atualizar.js`). Testes: entrada 168/168, menu 26/26, primeiro acesso 25/25, CSP 12/12.
- 2026-12-04 (dona, confirmado depois do aviso de que desfazia a escolha de outubro, histórico 15 C6): na ENTRADA e no CADASTRO, "I speak English" /
  "Eu falo português" trocam a PÁGINA inteira (igual ao menu do idioma do site no alto, que acompanha); antes trocavam só os cursos. No "Adicionar curso"
  de dentro do site fica como estava (só os cursos mudam). `index.html`, CSP atualizada. Testes: entrada 170/170 (seção 5 reescrita de propósito),
  login 127/127, consentimento 77/77, portão das cores 6/6, CSP 12/12.

## 2026-12-04: PR #612 mesclado e publicado (a pedido da dona)
- Merge `09a43a32`; publicação "Deploy to GitHub Pages" verde (run 47253860559). No ar: `app.profbrune.com.br/pt/` (200, título "Portuguese with Prof. Brune",
  `data-site-langs="en"`), `pt/manifest.json`, `pt/tema.css`, registro com `pt` `enabled:true` e curso en `beta`; `docs/` fora do pacote (404).
- Entrada ao vivo (navegador, pt-BR): "Francês, Chinês"; depois de "I speak English": página em inglês, menu "English", cursos French, Chinese e
  Portuguese com "beta"; sem erro de página.
- Próximos: "Escrever lembrete" com o português (opcional), Etapa 4a e Etapa 7 quando o `/pt` estiver pronto para os alunos.

## 2026-12-04: revisão diária P-084, P-085 (consertados na branch) e P-086, P-088
- P-084: a semente da aula (`seedBankCardsFromClass`) passou a rodar ANTES das notas pendentes da aula (`applyPendingBankReviews`), no carregamento
  (`shared/core/estado-trilha-desafios.js`) e na volta à aba (`refreshTeacherDeliveries`). Nota pendente do mesmo dia (ou de antes) do estado do item já está
  dentro do item: só é confirmada, sem aplicar de novo (`bankSeedCoversEvent`, comparação por dia local); nota de depois é aplicada por cima. Antes, a nota
  pendente dava histórico ao cartão e ele ficava sem o intervalo longo do item.
- P-085: `bankSeed` entrou em `PROGRESS_FIELDS` (`shared/lang-card-memory.js`): a marca da aula sobrevive à memória por idioma.
- Testes: `tests/banco-revisao/test_semear_aula.js` 20/20 (3 casos novos), `test_student_pending.js` 18/18, `test_playwright.js` 864/864, K2-C 88/88;
  `tests/p1-memoria-por-idioma` e `tests/recomecar-curso` param no mesmo TypeError de stub de antes (iguais na `main`).
- P-088: a linha do CLAUDE.md foi atualizada na branch (PR #612 publicado); chega à `main` com o próximo PR.
- P-086 ("Escrever lembrete" com o português): continua pendente; precisa migration (a 163 recusa `portugues`), novo deploy da `admin-send-reminder`
  e rascunhos em inglês sem "lição", com a aprovação da dona.

## P-086: "Escrever lembrete" com o português (2026-12-10)

Decisões da autora (2026-12-10): idioma chamado "Portuguese"; o texto A (já estudou, sem cartões da professora) fica **desativado** no português
(no /pt não há trilha: a aluna abriria a Revisão sem nada); B igual ao dos outros idiomas; C novo, sem "lição" ("This is where you'll review what
we cover in class, a few minutes a day. How about logging in today to take a look?").

- Migration `175_teacher_reminders_portugues` (o 174 já era da outra conversa, `174_gcal_list_drop_removed`): só troca `_reminder_check`;
  português deixa de ser `language_unavailable` e o A do português volta `no_cards`. **Staging: aplicada** (`20261210022654`); conferida com dados
  temporários desfeitos (C liberado até a regra seguinte, A = `no_cards`, B liberado, francês igual) e contagem/hash iguais antes e depois.
  **Produção: aplicada** (`20261210024056`, autorizada pela autora em 2026-12-10); função igual à do Staging (mesmo hash), sem permissão para
  `anon`/`authenticated`, nenhum lembrete gravado antes nem depois.
- Tela: `shared/admin-reminder-ui.js` (nome do idioma pela pasta do site, via registro; `bySite.pt.C`; motivo `no_cards` em pt-BR e en),
  `shared/admin-overview.js` (botão também no português). Edge Function `admin-send-reminder`: `SITE_OF` com `portugues: 'pt'` (botão do e-mail
  leva ao /pt); **v3 publicada** na produção em 2026-12-10 (shim no commit `88166348` do PR #634; voltar atrás = v2, commit `d01cdd3d`) (P-126).
- Testes: `tests/lembrete-professora/` ui 58/58, núcleo 54/54, função 43/43, página sair 20/20, navegador 131/131; `tests/central-de-controle/run.sh`
  (banco local) todos ok, 162 com 40/40 (casos novos do português); Visão Geral no navegador 285/285. `tests/registro/test_registry.js`: a falha que
  sobra é de `shared/teacher-roster.js` (cadastro de alunos, 173, outra conversa). `test_i18n_unit` 2340/2359 antes e depois (falhas que já existiam).
- Grátis x Premium: ferramenta da professora; nada muda para a aluna.

## P-090, P-091 e P-092: nota da aula e a marca da cópia (revisão diária de 2026-12-10)

- **P-090** (Severo, já no ar): `bankSeedCoversEvent` comparava só o DIA; uma nota da aula dada no mesmo dia, depois da cópia do estado do item,
  era confirmada e perdida. Agora a nota só é "já contida" se for de antes da cópia (`bankSeed.at`) E de antes da última revisão do item
  (horário exato no FSRS do Modo aula; por dia na escada antiga), com 1 minuto de folga para relógios diferentes. A marca ganha `ladder`
  (veio da escada antiga ou do FSRS exato); marca antiga sem esse campo decide pelo meio-dia da escada.
- **P-091** (Severo, já no ar): no empate entre cópias (`mergeLists` de `shared/lang-card-memory.js`), a cópia de `_lang` sem a marca (gravada entre
  a 168 e o P-085) apagava `bankSeed` do bloco do curso. Agora, no empate, a marca de qualquer cópia é mantida; quem tem MAIS histórico continua vencendo.
- **P-092** (Leve): a nota da aula só confirmada também conta uma vez no Analytics (`trackReviewAnswer('class_mode', ...)`).
- Testes: `tests/banco-revisao/test_semear_aula.js` 31/31 (11 novos; com o código antigo, 6 falham), em UTC, São Paulo e Tóquio; outros testes do Banco
  sem mudança (`test_agent_core.js` 49/50 e `p1-memoria-por-idioma` com TypeError do stub: iguais na `main`).
- Contagem na produção (2026-12-10, só leitura): 1 conta com a marca no bloco do curso (8 cartões), os 8 também com a marca em `_lang`;
  0 contas com a marca no bloco e sem ela em `_lang`. Ninguém perdeu a marca até agora.

## Motor da rotina da madrugada regerado (2026-12-10)

`supabase/functions/review-bank-agent/engine.generated.mjs` estava desatualizado desde as mudanças do /pt de 03 e 04/12 (registro com o `pt` ligado
e curso en `beta`; T8: tradução do cartão no 1º idioma de site do curso, `en` no português). Regerado com `node scripts/build-review-bank-agent.js`;
`tests/banco-revisao/test_agent_core.js` 50/50 (era 49/50). No francês e no mandarim o cartão gerado é o mesmo; muda só cartão de português.
PR #643 mesclado (commit `f475ecc`). Justin, Vincent e Micho (português, com conta) ligaram a atualização automática em 2026-12-10, então a
`review-bank-agent` **v19** foi publicada na produção no mesmo dia (autorizada): `index.ts` igual ao da v18, motor fixado no commit `f475ecc`,
core mantido no `c701dba1` (sem mudança). Conferida: sem login 401, com a chave pública e senha errada 401 da própria função (o motor carregou),
OPTIONS 200. Voltar atrás = republicar com o motor no `c701dba1` (v18).

## P-117, P-118 e P-119: notas da aula na semente (revisão diária de 2026-12-10)

Tudo em `shared/review-bank-student.js` (lado da aluna; vale para todos os sites), mais `shared/lang-card-memory.js`.
- **P-117 (ack sem conferência)**: o cartão guarda em `bankEvIds` os ids das notas da aula que já entraram nele (aplicadas ou só
  confirmadas, últimas 40). Se o `ack_my_bank_reviews` falhar, a leitura seguinte só confirma de novo: nada é aplicado nem contado
  duas vezes. O erro do ack é conferido e vai para o console. `bankEvIds` entrou na memória por idioma (`PROGRESS_FIELDS`); no empate
  as listas se somam.
- **P-118**: o horário da cópia (`bankSeed.at`, relógio do aparelho da aluna) só conta na escada antiga; no FSRS não conta mais.
- **P-119 (Refazer do Modo aula)**: tirar só a folga de 1 minuto faria a própria nota do item voltar a ser aplicada sempre que o relógio do
  aparelho da professora estivesse atrás do servidor. Em vez disso, entre as notas pendentes do cartão, a que gerou a última revisão do item
  é a mais próxima dela no tempo (até 1 minuto depois); ela e as de antes ficam dentro, as de depois são aplicadas. O horário escolhido fica
  em `bankSeed.coveredUpTo`, para a leitura seguinte não escolher outra quando a 1ª já foi confirmada. Função nova `bankSeedCoveredIds(card, eventos)`;
  `bankSeedCoversEvent` continua para uma nota só.
- Testes: `tests/banco-revisao/test_semear_aula.js` 41/41 (10 novos; com o código antigo, 8 falham); `test_student_pending` 18/18,
  `test_agent_core` 50/50, `test_banner_professora` 121/121, `test_trazer_progresso` 13/13, `test_merge_saved_cards` 10/10, `test_model` 74/74,
  `test_answer_extras` 41/41, `test_import` 11/11, `test_active_teacher` 18/18, `p1-memoria-por-idioma` 67/67. `test_i18n_keys` 4/5 igual
  na `main` (chaves `openForNoStudent`/`openForNoClass` sem uso, de outra conversa).

## P-125, P-126 e P-127 (revisão diária de 2026-12-10)
- P-125: na Visão Geral, com "Todos os idiomas", o "Escrever lembrete" usa o vínculo que NÃO é de português quando a aluna tem mais de um
  (`adminOverviewRemindFor`, `shared/admin-overview.js`, pela pasta do site no registro). Teste novo `tests/central-de-controle/test_remind_for_unit.js` 8/8
  (7/8 com o código antigo).
- P-126: a seção do P-086 acima dizia "precisa de novo deploy"; corrigido para a v3 publicada.
- P-127: `REM_DRAFTS['pt-BR'].bySite.pt.C` (o C do /pt em português, sem "lição", espelho do inglês aprovado); texto aprovado pela autora em 2026-12-10. Hoje só quem fala
  inglês faz o curso de português, então quase nunca aparece.
- Banco do Vincent (português, produção, autorizado em 2026-12-10): `last_entry_read` de 23/09 para 04/12 (o arquivo do artifact importado
  pela autora já trazia as aulas até 04/12), para a rotina da madrugada não reler o caderno desde setembro.
- Testes: lembrete ui 60/60, núcleo 54/54, função 43/43, página sair 20/20, navegador 131/131; Visão Geral peças 94/94 e navegador 285/285; registro 90/90.

## Rotina da madrugada aceita os alunos de português já no site (2026-12-10, aprovado pela autora)
- Antes, a seção "Divisão entre os dois Bancos" mandava processar só francês, mas os alunos de português com a atualização automática
  ligada (Justin, Micho e Vincent) passaram a chegar em `students`: a instrução se contradizia.
- Texto novo: processa TODOS de `students` (francês e português; língua-alvo português em `a`, `gap` e {chaves}; pergunta e explicações na
  `reference_language`); os de português ainda no artifact (`other_students`) continuam ignorados; cadastro novo continua só de francês e a
  pasta de português do Drive continua proibida para cadastro.
- Tarefa agendada `trig_01Ta2vz9PGZktySgX5qMxQj9` atualizada em 2026-12-10 e cópia `docs/rotina-banco/tarefa-nova-producao.txt` igual.
- Enquanto os três não forem arquivados no artifact, a rotina antiga ("Recap dos alunos") também lê o caderno deles (cada uma grava no seu Banco).
- Vincent: sem estudo de casa no artifact (confirmado pela autora), não precisa do "Trazer meu progresso" antes de arquivar.

## Arquivamento no artifact e 1º lembrete real (2026-12-29)

- Conferido no banco do artifact (só leitura): Micho e Vincent arquivados em 2026-12-09, Justin em 2026-12-10. Os três seguem com a
  atualização automática ligada no site; a rotina da madrugada leu as aulas do Micho até 28/12 (87 itens novos desde 11/12); Vincent sem
  aula nova na agenda desde 09/12.
- Justin: último acesso ao site em 27/10 e sem o curso de português na conta; os cartões dele (208) esperam no site.
- 1º "Escrever lembrete" real do site (Visão Geral > Meus alunos > faixa "Nenhum"): Justin, português, texto C, enviado pela autora em
  2026-12-29 (status `sent`). O e-mail usa o nome que o aluno escolheu na conta (apelido, confirmado pela autora). Conferência marcada para
  2026-12-31/2027-01-01 (se ele entrou no site).
- O botão só aparece nas listas "Nenhum" (Engajamento) e "Parado" (Situação), com "Meus alunos" marcado; a autora não achou de primeira.
