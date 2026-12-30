# Histórico: Public Deck, fluxo de migrations, rollout 059-069

> Arquivado do CLAUDE.md raiz em 2026-10-07, texto original sem alteração. Não é carregado automaticamente: leia só quando o assunto aparecer.

## Public Deck (2026-10-01, local — migrations 059/060/061 NÃO aplicadas)

Implementado sobre o contrato aprovado (`docs/public-decks-contrato-tecnico.md`, seção "v6 — Implementação"): Deck pessoal publicável por RPC,
`public_id` opaco (`#/deck/<uuid>`), metadado público para anônimo/Free, conteúdo e cópia só Premium/dono, `public_profile=false` esconde sem despublicar,
`personal_root`/Course/Teacher nunca públicos (CHECK + trigger), `note` nunca público, atribuição `criado-por-[username]` pela regra única `note_attribution_tag`.
Sem renderer novo (Preview com os 4 renderers). Lista solta de cartões públicos aposentada por flag (`PUBLIC_FLAT_FLASHCARDS_ENABLED=false`).
Pendências registradas lá: duplicatas, proxy de mídia (uid no caminho do Storage), cleanup da lista solta. Testes em `tests/fase-public-deck/`.
Duplicatas V1 (062, local, não aplicada): assinatura nativa no servidor, EXACT não recriada, VARIANT opt-in, cross-family só informativa, Decks sem Note nova omitidos, lock por copiador + duplicates_changed (ver docs/public-decks-duplicatas-contrato.md §R).
P7: cópia de Public Deck duplica a mídia no Storage do copiador (manifest → storage.copy → RPC com `p_media_map`, compensação em falha); limites 2000 Notes/mídias são guardas técnicas configuráveis.

## Fluxo de migrations no Staging via MCP (caminho A, decidido em 2026-10-02)

- Staging = `ilfjzizjfcmhibkhwber` ("Idiomas com Prof. Brune — Staging"). Produção = `eigjocalzwamisgqilhg`.
- 001→066 aplicadas no Staging pelo CLI (`supabase db push`), versões `20250101000001`…`20250101000066`.
- **A partir da migration lógica 067**, o fluxo normal do Staging é `mcp__Supabase__apply_migration` com
  `project_id` literal `ilfjzizjfcmhibkhwber`. Antes de cada escrita: `get_project` (ref e nome "Staging")
  + `list_migrations` (aplicar só o que estiver pendente; nunca reaplicar/alterar o que já existe).
  Depois: confirmar a migration aplicada, se houve erro e o último registro do histórico.
- O MCP grava a versão com o horário da aplicação (ex.: `2026…`), não `20250101000NNN`. **Nunca editar
  `supabase_migrations.schema_migrations` à mão** para "corrigir" isso. Registrar abaixo a correspondência.
  O CLI não foi abandonado definitivamente, mas um `db push` futuro precisa considerar essas versões.
- Cada migration é testada no Postgres local antes; migrations destrutivas ou de risco elevado exigem
  confirmação da autora antes de aplicar.
- Produção: nada é aplicado sem autorização explícita naquela etapa (existir no repositório não autoriza).
  Sem push/PR/deploy como parte da aplicação.

| Migration lógica (arquivo) | Versão registrada no Staging | Data |
|---|---|---|
| 067 (`067_public_deck_copy_linear_plan.sql`, commit `69cad4c`) | `20261003000046` (`public_deck_copy_linear_plan`) | 2026-10-03 |
| 068 (`068_public_deck_copy_media_linear.sql`, commit `c97222e`) | `20261003015924` (`public_deck_copy_media_linear`) | 2026-10-03 |
| 069 (`069_public_deck_duplicates_changed_not_retryable.sql`, commit `fb5c159`) | `20261003124403` (`public_deck_duplicates_changed_not_retryable`) | 2026-10-03 |
| 070 (`070_teacher_student_overview.sql`) | `20261005121926` (`teacher_student_overview`) | 2026-10-05 |
| 071 (`071_public_deck_hardening.sql`) | `20261005202012` (`public_deck_hardening`) | 2026-10-05 |
| 073 (`073_create_profile_private.sql`) | Staging `20261006171157`; produção `20261006201346` (`create_profile_private`, aplicada pela ferramenta com autorização, RLS+4 policies, anon sem acesso) | 2026-10-06 |

## Checkpoint -- etapa de segurança (grants + proteção de plan/role) validada no Staging (2026-10-02)

Registro formal, sem nenhuma migration nova, sem alteração de banco, sem push/PR/deploy.

**Estado confirmado do Staging**: project_ref `ilfjzizjfcmhibkhwber` ("Idiomas com Prof. Brune — Staging");
migrations 001–066 aplicadas, sem buracos; última: `20250101000066_profiles_protect_plan_role_insert`.
Produção `eigjocalzwamisgqilhg` NÃO foi alterada nesta etapa.

**Migration 065** (paridade de GRANTs): aplicada no Staging e validada pelo SQL Editor -- 21 tabelas públicas
× 3 roles (`anon`, `authenticated`, `service_role`) → 252/252 grants DML esperados presentes; nenhum dado alterado.

**Migration 066** (`profiles_protect_plan_role_insert`): aplicada com sucesso no Staging (dry-run mostrou
somente a 066 antes da aplicação). Objetivo: impedir a criação inicial de `profiles` com `role=admin` /
`plan_tier=premium`. Junto com a 063, protege tanto a alteração de um perfil existente quanto a criação inicial.

**Teste real de autenticação** (`tests/fase-grants/staging_auth_test.js`, login real no Staging):
- A1 Free → `plan_tier=premium`: 403 / 42501 / `plan_role_protected` — PASSOU
- A2 Free → `role=admin`: 403 / 42501 / `plan_role_protected` — PASSOU
- B1 Premium → `role=admin`: 403 / 42501 / `plan_role_protected` — PASSOU
- B2 Premium → `plan_tier=free`: 403 / 42501 / `plan_role_protected` — PASSOU
- C conta sem profile → INSERT `role=admin`, `plan_tier=premium`: 403 / 42501 / `plan_role_protected` — PASSOU
- Após C, `profiles` permaneceu vazio para essa conta; nenhuma reversão/neutralização foi necessária;
  nenhuma senha ou token foi exposto; o script não usou produção.

**Fluxo futuro de migrations no Staging**: caminho A (seção "Fluxo de migrations no Staging via MCP" acima),
registrado no commit local `098dd96` -- da migration lógica 067 em diante, MCP direto no Staging, com
confirmação de `project_id`/nome "Staging" antes de escrever, consulta de migrations antes e depois, só
pendentes, nunca editar `supabase_migrations.schema_migrations`, correspondência número lógico ↔ versão MCP
registrada na tabela acima, produção só com autorização explícita, migrations destrutivas/de risco exigem
confirmação da autora, sem push/PR/deploy como parte da aplicação.

## Checkpoint -- migration 067 aplicada no Staging + homologação real de performance (2026-10-03)

- 067 aplicada via MCP no Staging (`ilfjzizjfcmhibkhwber`), versão `20261003000046`. Arquivo idêntico ao de `69cad4c`
  (md5 `589277c1…`). `_public_deck_plan` (STABLE, invoker, só owner) e `copy_public_deck` (SECURITY DEFINER, VOLATILE,
  `search_path=public`, EXECUTE só `authenticated`) confirmados na versão 067. Schema/dados inalterados (hashes iguais).
- Caminho real do app (seleção explícita `[{sig, cls}]` como `publicDeckPlanSelection`), cada RPC sob `statement_timeout=8s`:
  500 → check 0,23 s / cópia 0,98 s; 1000 → 0,39 / 1,97 s; 2000 → 0,81 / 4,57 s (2000 Notes, 2200 CardInstances, sem timeout);
  2001 → `deck_too_large` em 5–13 ms, nada criado. D1 (062: 10,8 s e cancelamento) resolvido para cópia sem mídia.
- **Novo blocker D2**: 2000 Notes com áudio em todas → cópia CANCELADA pelo limite de 8 s (57014, no laço de inserção).
  1000 com áudio: cópia 3,97 s (vs 1,97 s sem áudio). A 2000: `_validate_media_map` 1,32 s, manifest (RPC separado) 1,44 s;
  o remap em SQL puro custa ~2 ms, então o custo extra está nas chamadas de mídia por Note dentro do laço PL/pgSQL.
  Timeout e limite NÃO alterados; não corrigido. Independência da mídia confirmada a 1000 (0 refs à pasta do autor).
- Atomicidade: falha forçada no último item de 2000 (`media_map_incomplete`) → 0 Notes e 0 Decks extras do copiador.
- Limpeza: 0 Decks/Cards/objetos, 3 perfis com hash idêntico, 067 segue aplicada. Produção não tocada. Sem push/PR/deploy.

## D2 -- migration 068 (mídia da cópia de Public Deck com custo linear) -- aplicada no Staging (2026-10-03)

- **Causa**: a regex de `flashcard_media_path` (~32 µs/URL local; a `substring` não ancorada ~21 µs) rodava ~8000×
  numa cópia de 2000 Notes com áudio: `_validate_media_map` (laço, 2 regex + EXISTS por entrada) e, por Note,
  `native_fields_media_urls` + `native_fields_remap_media`→`_remap_media_obj`. Manifest filtrava `sig = any(v_sel)` por Note.
- **068** (`068_public_deck_copy_media_linear.sql`): validação do mapa em uma consulta (`MATERIALIZED`, caminho 1×
  por chave/valor, mesmas 5 regras); cópia resolve a mídia de todas as Notes a criar numa passada antes do laço
  (mesmas regras de remap/contagem); manifest com seleção por chave e caminho 1× por URL. Plano de duplicatas
  (067), `flashcard_media_path`, limites (2000/2000), erros e atomicidade inalterados.
- **Local (antes 067 → depois 068)**: 2000 sem mídia 1,39 → 1,05 s; 2000 com áudio 2,02 → 1,28 s (diferença de
  mídia 0,63 → ~0,2 s). Falhas de mapa agora abortam cedo (0,08–0,44 s), antes de criar qualquer coisa.
- **Testes** (`tests/fase-public-deck/`): run.sh completo verde, `d2/differential.sh` (068 = 062 = 067 em 28
  cenários, + escala 2000/600 por hash), `d2/atomicity_scale.sh` (6/6), `bench_media.sh`, legacy parity 17/17,
  Playwright 152/152. 2000 Notes com áudio+imagem (4000 mídias) é recusado por `deck_media_too_large` (teto de
  mídias já existente, mantido).
- **Próxima alavanca (não feita)**: `own_flashcards_touch_deck` atualiza a mesma linha de `decks` a cada INSERT
  (~29% da cópia local). Só se o Staging com 068 não tiver margem.

**Atualização (2026-10-03): 068 aplicada no Staging (`20261003015924`) e D2 RESOLVIDO.** Definições idênticas às locais (md5), grants/owner/`SECURITY DEFINER`/`search_path` corretos, schema/dados intocados. Homologação real (mesmo script da 067, seleção explícita, cada RPC sob 8 s): cópia de 2000 com áudio 4,61 s / 4,73 s (antes: cancelada); 1000 com áudio 1,92 s; 2000 sem mídia 3,76 s. 2001 → `deck_too_large`, nada criado. Atomicidade: mapa sem a última mídia → `media_map_incomplete`, destino inexistente → `invalid_media_map`, 0 Notes/Decks extras. Independência lógica: 0 URLs na pasta do autor, `storagePath`/`generationKey` removidos. Limpeza: estado igual ao snapshot pré-068. Detalhes: `docs/public-decks-duplicatas-contrato.md` §S.3. Produção não tocada; P8.1/P8.2/P8.5, H/J/K e os 4 achados de baixo risco continuam pendentes.

## Checkpoint -- homologação real P8.1/P8.2/P8.5 do Public Deck no Staging APROVADA (2026-10-03)

- Script `tests/fase-public-deck/staging_storage_test.js` (versão de `fb5c159`, que confere existência pela listagem do Storage e não pelo link público) rodado pela autora contra o Staging `ilfjzizjfcmhibkhwber`, RUN `p82610031328034369`, com 067/068/069 aplicadas.
- Resultado: **P8.1 16/16, P8.5 44/44, P8.2 13/13 (parcial), LIMPEZA 16/16.** P8.2b (2 usuários Premium distintos em paralelo) NÃO executado: exige uma 2ª conta Premium.
- A rodada anterior (RUN `p8261003130827316c`) falhou em 3 checks ("autor apaga o PRÓPRIO original", "autor apaga as origens", objetos removidos na limpeza) por FALSO NEGATIVO de uma cópia antiga do script: os logs do Staging mostram DELETE 200 e GETs públicos servidos do cache da CDN (`HIT` 200) já depois de o objeto ter sido apagado. Não era bug do app/policies (`flashcard_media_owner_delete` existe e funciona).
- Conferido ao vivo depois da rodada aprovada: 0 Notes, 0 Decks pessoais, 0 Decks públicos, 0 objetos em `flashcard-media`. Nenhum resíduo.
- Achado de baixo risco, NÃO corrigido: o conteúdo público do Deck (`get_public_deck_notes`) ainda inclui `storagePath` em `image` (o `public_note_native` só remove de `audio`). A cópia já remove dos dois. O caminho só repete o que a própria URL pública já mostra (a pasta do autor), mas por coerência deveria sair também de `image`.
- Produção não tocada. Pendentes: P8.2b, o achado acima, H/J/K e os 4 achados de baixo risco já registrados.

## Checkpoint final P8 -- auditoria de fechamento do Public Deck (2026-10-03, só leitura)

Checkpoint pedido pela autora: só documentação. Nenhuma migration, nenhuma mudança de banco, nenhum push/PR.

**1. Homologado no Staging (`ilfjzizjfcmhibkhwber`)**
- Segurança: 065 (paridade de GRANTs, 252/252) e 063/066 (`plan_tier`/`role` protegidos; 5/5 tentativas com login real bloqueadas).
- D1 (067): cópia de 2000 Notes em 4,6 s; 2001 é recusado (`deck_too_large`) sem criar nada.
- D2 (068): cópia de 2000 Notes com áudio em 4,6–4,7 s (antes era cancelada no limite de 8 s).
- 069 (`20261003124403`): `duplicates_changed` com SQLSTATE PT409, validada pela rodada real.
- P8.1 16/16, P8.2 13/13 (mesmo copiador em duas sessões = escopo do advisory lock), P8.5 44/44, limpeza 16/16 (RUN `p82610031328034369`). Depois: 0 Notes, 0 Decks, 0 objetos.
- Também passaram em SQL real no Staging: cenários A–M de duplicatas (H/J parciais, K não testado), P8.3, P8.4 e P8.6.

**2. Pendências explícitas (não bloqueiam a produção)**
- **P8.2b** (duas contas Premium DISTINTAS copiando em paralelo): não executado; só rodar se surgir motivo concreto (exige uma 2ª conta Premium).
- **Hardening pós-P8** (futura migration 070, NÃO aberta): tirar `storagePath` de `image` em `get_public_deck_notes`/`public_note_native` (hoje só sai de `audio`; a cópia já remove dos dois), junto com os 4 achados de baixo risco da 062:
  - host não ancorado na regex de caminho de mídia -> corrigir;
  - manifest sem teto -> custo já linear desde a 068 e teto de 2000 mídias já existe; aceitar ou incluir;
  - mensagem de erro sem `cls` -> cosmético;
  - comentário de rollback desatualizado -> documentação.
- **H/J/K**: duplicatas entre Clozes, Type Answer x Type Answer, Teacher/Course na coleção do copiador -- parciais ou sem teste; decidir se testa antes da produção.

**3. Staging x Produção (conferido via `list_migrations` em 2026-10-03)**
- Staging: 001–069 aplicadas.
- Produção (`eigjocalzwamisgqilhg`): última = `fix_teacher_metrics_card_selection` (058, 2026-10-01). **059–069 existem SÓ no Staging** (11 migrations: 059 teacher_metrics_note_level, 060 identity_generated_username_and_attribution_tag, 061 public_decks, 062 public_deck_duplicates, 063 profiles_protect_plan_tier_role, 064 version_progress_table, 065 grant_table_privileges_parity, 066 profiles_protect_plan_role_insert, 067, 068, 069).
- O histórico da produção tem versões e nomes diferentes dos do Staging (ex.: `protect_teacher_decks_delete_definer` separada) -> aplicar uma a uma via MCP, em ordem numérica, nunca `db push` cego, e só com autorização explícita da autora naquela etapa.
- Antes de aplicar, conferir o `statement_timeout` do papel `authenticated` na produção (no Staging é 8 s, e os tempos acima valem para esse limite).

**4. Trabalho paralelo (outras conversas) -- considerar antes de PR/merge/produção**
- Esta branch (`claude/fervent-noether-9f1ya7`) está 63 commits à frente do `main` e 8 atrás. Desde o último merge dela (#277), o `main` recebeu #278–#281 (páginas /contrato, Desafios do Módulo Premium, áudios TTS e Ditados do A1), que tocam `fr/app.js`, `fr/index.html` e o fim deste CLAUDE.md. Há também uma branch paralela ativa, `claude/friendly-hamilton-u4ssl2` (Ditados). Nenhum PR aberto no momento.
- **Risco de ordem, NÃO ignorar**: esta branch tem código de cliente (Public Deck, Tags, Decks, FSRS/Review K1, `shared/*.js`, `fr/zh app.js`/`index.html`) que depende de 059–069. O `main` é publicado automaticamente (GitHub Pages). Mergear esta branch no `main` ANTES de aplicar 059–069 na produção quebraria o app em produção. Ordem: (1) aplicar as migrations na produção com autorização; (2) depois merge/deploy do cliente -- ou manter as features novas desligadas até lá.
- Ao trazer o `main` para esta branch (ou abrir PR), haverá conflito no fim do CLAUDE.md (as duas pontas acrescentaram seções no final): resolver mantendo os dois blocos, nunca descartar. Em `fr/app.js`/`fr/index.html`, resolver preservando o trabalho de Desafios/Ditados das outras conversas.

**5. Próximo bloco (decisão da autora)**: (a) rollout 059–069 na produção, uma por uma, com autorização; (b) decidir sobre H/J/K antes ou junto; (c) depois, hardening 070 e, se houver motivo, P8.2b.

## Rollout readiness 059–069 (2026-10-03, só leitura/testes revertidos) -- BLOCKED

- **Ferramentas MCP do Supabase travam com DROP**: `execute_sql` e `apply_migration`, em produção e no Staging, esperam 60 s e expiram quando o SQL tem um comando `DROP` (inclusive dentro de string executada por `EXECUTE`). Os logs do Postgres provam que a instrução nunca chega ao banco e nada é gravado no histórico. `DROP` só em comentário, `REVOKE`, `DELETE` como palavra e o resto do `apply_migration` funcionam (o `apply_migration` roda dentro de `begin;`, então uma falha não deixa resto). Provável portão de confirmação ("destructive statements may require the user to confirm") que esta sessão remota não exibe. Afeta 060, 061, 062, 063 e 066 (têm `DROP` real) e qualquer rollback. A 064 só cita `DROP` num comentário e roda pela ferramenta; 067–069 não têm `DROP` (por isso entraram no Staging via MCP).
- **Backup**: a organização Supabase está no plano **Free**, que não tem backups diários nem PITR (docs oficiais). Não existe ponto de restauração da produção; a documentação recomenda `supabase db dump` próprio.
- **Rollback**: runbook em `docs/rollout-059-069-rollback.md` (não executado; não versionado ainda). 062 e 069 não têm bloco de rollback; o da 061 é incompleto; reverter 069 reintroduz o retry 40001 (504 no Staging) e reverter 068 reintroduz o timeout D2.
- **Branches**: `main` andou para `7697541` (PR #282, Ditados, + áudios); sem novas chamadas ao banco; merge desta branch continua com conflito só no CLAUDE.md. A árvore do `main` só tem migrations até 055 (056–058 vieram desta branch e já estão aplicadas na produção).
- **H/J/K**: lacunas de teste (lógica já existe em 062/067–069), não bloqueiam tecnicamente as migrations.
- **Decisão de mecanismo (após o checkpoint)**: a autora confirmou que nenhum prompt de confirmação aparece na UI. As migrations com `DROP` real vão pelo **SQL Editor do Supabase**, aplicadas pela autora, colando o arquivo do repositório sem alteração envolto em `begin;` … `commit;`. Mapeamento: **SQL Editor = 060, 061, 062, 063, 066**; **ferramenta (`apply_migration`) = 064, 065, 067, 068, 069, 059**. As aplicadas pelo SQL Editor NÃO ficam em `supabase_migrations.schema_migrations` (nunca inserir à mão); registrar aqui a data de cada uma quando aplicada.
- **Ordem operacional**: 060 → 061 → 062 → 063 → 064 → 065 → 066 → 067 → 068 → 069 → 059 (059 por último encurta a quebra do painel de métricas do `main`). Validada localmente: as 11 rodam isoladas em transação nas duas ordens (planejada e numérica) com esquema final idêntico; a 061 só depois de a 060 passar nas verificações (o corpo plpgsql não valida dependência na criação).
- **Janela de incompatibilidade com o `main` 7697541**: após a 059 o painel 📊 Métricas fica vazio; após a 060 trocar username dá `username_immutable` e contas novas recebem username automático. Durante a janela, não criar contas novas nem testar alteração de username até o deploy do código novo.
- **Backup**: feito via SELECT e conferido por md5, guardado FORA do repositório (dados pessoais).


## Rollout 059–069 em produção -- registro de aplicação

| Ordem | Migration | Como | Data | Verificação |
|---|---|---|---|---|
| 1 | 060 `identity_generated_username_and_attribution_tag` | SQL Editor (autora), arquivo de `4b46602` entre `begin;`/`commit;` | 2026-10-03 | OK (abaixo) |
| 2 | 061 `public_decks` | SQL Editor (autora), copiado de `docs/rollout-sql/061_sql_editor.sql` | 2026-10-03 | OK (abaixo) |
| 3 | 062 `public_deck_duplicates` | SQL Editor (autora), `docs/rollout-sql/062_sql_editor.sql` | 2026-10-03 | OK (abaixo) |
| 4 | 063 `profiles_protect_plan_tier_role` | SQL Editor (autora), `docs/rollout-sql/063_sql_editor.sql` | 2026-10-03 | OK (abaixo) |
| 5 | 064 `version_progress_table` | ferramenta `apply_migration`, autorizada pela autora (versão `20261003201152`) | 2026-10-03 | OK (abaixo) |
| 6 | 065 `grant_table_privileges_parity` | ferramenta `apply_migration`, autorizada pela autora (versão `20261003201521`) | 2026-10-03 | OK (abaixo) |
| 7 | 066 `profiles_protect_plan_role_insert` | SQL Editor (autora), `docs/rollout-sql/066_sql_editor.sql` | 2026-10-03 | OK (abaixo) |
| 8 | 067 `public_deck_copy_linear_plan` | ferramenta `apply_migration`, autorizada pela autora (versão `20261003202227`) | 2026-10-03 | OK (abaixo) |
| 9 | 068 `public_deck_copy_media_linear` | ferramenta `apply_migration`, autorizada pela autora (versão `20261004144937`) | 2026-10-04 | OK (abaixo) |
| 10 | 069 `public_deck_duplicates_changed_not_retryable` | ferramenta `apply_migration`, autorizada pela autora (versão `20261004150754`) | 2026-10-04 | OK (abaixo) |
| 11 | 059 `teacher_metrics_note_level` | ferramenta `apply_migration`, autorizada pela autora (versão `20261004151009`) | 2026-10-04 | OK (abaixo) |

- **060** (aplicada pela autora no SQL Editor da produção `eigjocalzwamisgqilhg`; não aparece em `schema_migrations`, que segue terminando em 058 -- não editar à mão). Verificação só leitura feita depois: 9 funções e 5 triggers presentes e ativos; `ensure_my_profile`/`copy_public_flashcard` com EXECUTE só para `authenticated` (anon = false); `rename_note_tag`/`delete_note_tag` recusam `criado-por-*`; funções puras corretas; corpo de todas as funções igual ao Staging ignorando espaços (diferença só de quebra de linha CRLF da colagem, sem efeito), e `copy_public_flashcard` igual à versão do arquivo da 060 (a do Staging já é a da 061). Dados: 26 profiles, nenhum username alterado nem duplicado, 0 tags não canônicas, 0 tags `criado-por-*`. A conferência prévia (passo C) não foi feita antes do Run; a migration não altera linhas, então não houve perda.
- **Janela aberta:** até o deploy do PR #284, trocar username no site dá `username_immutable` e conta nova recebe username `u…` automático. Não criar contas nem testar troca de username nesse período.
- **Próxima:** 061 (SQL Editor). Conferência prévia já feita por leitura na produção (2026-10-03): 72/72 comandos iguais aos do Staging; nenhum objeto da 061 existe; 33 decks (0 públicos, 0 afetados pelo `update is_public=false`); `own_flashcards` 7 linhas sem `updated_at`; Postgres 17.6.
- **061** (2ª tentativa; a 1ª chegou cortada ao editor -- copiar do anexo do chat truncou em ~6 KB -- e foi recusada no parse sem aplicar nada). Desde então os arquivos para colar ficam em `docs/rollout-sql/NNN_sql_editor.sql`, copiados pelo botão "Copy raw file" do GitHub. Verificação só leitura: 7 colunas novas (`content_updated_at`/`updated_at` not null), 2 índices, 5 constraints `decks_public_*`, 4 triggers ativos; as 25 funções iguais ao Staging (corpo sem espaços, `security definer` e EXECUTE para anon/authenticated idênticos), exceto `_validate_media_map`, `copy_public_deck` (3 args) e `get_public_deck_media_manifest` (1 arg), que batem com o arquivo da 061 (no Staging já são as versões 062/068). `get_public_flashcards` não devolve mais `note`. Dados: 33 decks e 7 own_flashcards com hash idêntico ao de antes; `updated_at` = `created_at` nas 7.
- **Próxima:** 062 (SQL Editor, `docs/rollout-sql/062_sql_editor.sql`). Conferência prévia: 31/31 comandos iguais ao Staging; nenhuma função da 062 existe; existem `copy_public_deck(uuid,bigint,jsonb)` e `get_public_deck_media_manifest(uuid)` da 061, que a 062 troca (são os 2 `DROP`); o cliente da `main` não chama nenhuma delas; banco UTF-8. Só funções, sem dados.
- **062** verificada (só leitura): as 12 funções da 062 existem; `copy_public_deck` e `get_public_deck_media_manifest` só com a assinatura nova (4 e 2 args; as da 061 sumiram). Corpos iguais ao Staging, exceto `_public_deck_plan`, `_public_deck_resolve_selection`, `copy_public_deck` e `get_public_deck_media_manifest`, que batem com o arquivo da 062 (no Staging já são as de 067–069). Privilégios iguais ao Staging (helpers sem EXECUTE; RPCs só `authenticated`). Dados: decks 33, own_flashcards 7, teacher_flashcards 5 (hash `cf25493d…`, igual), profiles 26.
- **Próxima:** 063 (SQL Editor, `docs/rollout-sql/063_sql_editor.sql`). Conferência prévia: função `profiles_protect_plan_role` e trigger `trg_profiles_protect_plan_role` não existem; profiles 26 (1 admin, 25 user, todas free; hash `9e955e0d…`). Só cria função+trigger (o `DROP TRIGGER IF EXISTS` não acha nada); a 066 depois troca a função.
- **063** verificada (só leitura): função `profiles_protect_plan_role` (invoker, `search_path=public`, sem EXECUTE para anon/authenticated, corpo igual ao arquivo) e trigger `trg_profiles_protect_plan_role` BEFORE UPDATE ativo. profiles 26, hash `9e955e0d…` igual ao de antes.
- **Próxima:** 064 (ferramenta `apply_migration`, precisa de autorização). Conferência prévia: na produção a tabela `progress` já existe com as 3 colunas iguais, RLS ligada, as 3 policies com os mesmos nomes, `set_updated_at()` e o trigger `progress_set_updated_at` (32 linhas, hash `c0aee75e…`). Ou seja, a 064 não muda nada na produção: todos os comandos são `if not exists`. Só serve para o histórico ficar alinhado.
- **064** aplicada pela ferramenta (registrada em `schema_migrations` como `20261003201152 version_progress_table`; projeto conferido por `get_project` antes). Verificação só leitura: `progress` com as mesmas 3 colunas, RLS ligada, as 3 policies, 1 `set_updated_at()` e o trigger `progress_set_updated_at` ativo; 32 linhas e nenhuma atualizada depois das 16:00 (a migration rodou às 20:11), então nenhum dado mudou. O hash desta conferência usa outra fórmula que o da pré-checagem (`c0aee75e…`); a prova é a ausência de atualização.
- **Próxima:** 065 (ferramenta `apply_migration`, precisa de autorização). Conferência prévia: o arquivo não tem `DROP`; na produção as 22 tabelas de `public` já têm SELECT/INSERT/UPDATE/DELETE para anon/authenticated/service_role (264/264) e o padrão para tabelas novas do `postgres` já concede o mesmo. Ou seja, a 065 também não muda nada na produção; só alinha o histórico.
- **065** aplicada pela ferramenta (`20261003201521 grant_table_privileges_parity`; projeto conferido antes). Verificação só leitura: 22 tabelas, 264/264 permissões presentes, padrão do `postgres` para tabelas novas inalterado (anon/authenticated/service_role = arwdDxtm). profiles 26, hash `9e955e0d…` (mesma fórmula de antes: md5 das linhas inteiras), 25 user/free + 1 admin/free.
- **Próxima:** 066 (SQL Editor, `docs/rollout-sql/066_sql_editor.sql`, tem `DROP TRIGGER IF EXISTS` real). Conferência prévia: função `profiles_protect_plan_role_insert` não existe; triggers de profiles hoje: assign_username, protect_delete, protect_identity, trg_profiles_protect_plan_role (063) e set_updated_at -- nenhum `trg_profiles_protect_plan_role_insert`, então o DROP não acha nada. Só cria função+trigger BEFORE INSERT; não muda dados.
- **066** verificada (só leitura): função `profiles_protect_plan_role_insert` (invoker, `search_path=public`, sem EXECUTE para anon/authenticated, corpo igual ao arquivo) e trigger `trg_profiles_protect_plan_role_insert` BEFORE INSERT ativo. profiles 26, hash `9e955e0d…` igual.
- **Próxima:** 067 (ferramenta `apply_migration`, precisa de autorização; sem `DROP` real). Conferência prévia: na produção já existem `_public_deck_plan(uuid,bigint[],text)` (invoker, STABLE, sem EXECUTE para anon/authenticated) e `copy_public_deck(uuid,bigint,jsonb,jsonb)` (definer, VOLATILE, EXECUTE só authenticated) da 062, com assinatura e tipo de retorno iguais aos da 067 -- o `create or replace` só troca o corpo. 0 Decks públicos, então nenhuma cópia em uso. 068, 069 e 059 também não têm `DROP` real (todas pela ferramenta).
- **067** aplicada pela ferramenta (`20261003202227 public_deck_copy_linear_plan`). Verificação só leitura: corpo (sem espaços) de `_public_deck_plan` = `62a691ce…` e de `copy_public_deck` = `993e586a…`, iguais ao arquivo; atributos inalterados (invoker/STABLE sem EXECUTE; definer/VOLATILE só authenticated). decks 33, own_flashcards 7, teacher_flashcards 5.
- **Próxima:** 068 (ferramenta, precisa de autorização; sem `DROP` real). Conferência prévia: `_validate_media_map(jsonb,uuid)` (definer, STABLE, sem EXECUTE) e `get_public_deck_media_manifest(uuid,jsonb)` (definer, STABLE, só authenticated) já existem com a mesma assinatura, retorno e atributos que a 068 declara; `copy_public_deck` também (acabou de receber a 067). A 068 só troca os 3 corpos. 0 Decks públicos.
- **Regra da autora para este rollout:** ao fim de cada migration verificada, já preparar o arquivo da próxima (conferência prévia + arquivo para colar + consultas de verificação) sem esperar ela pedir. Aplicar continua sendo dela (SQL Editor) ou com autorização explícita (ferramenta).
- **068** aplicada pela ferramenta (`20261004144937 public_deck_copy_media_linear`; projeto e histórico conferidos antes). Verificação só leitura: corpos (sem espaços) iguais ao arquivo -- `_validate_media_map` `70443220…`, `get_public_deck_media_manifest` `6bb3c952…`, `copy_public_deck` `114f0e98…`; atributos e permissões inalterados (definer, `search_path=public`; `_validate_media_map` sem EXECUTE para anon/authenticated; as outras 2 só authenticated). decks 33 (0 públicos), own_flashcards 7, teacher_flashcards 5, profiles 26.
- **Próxima:** 069 (ferramenta, precisa de autorização; nenhuma ocorrência de `DROP` no arquivo). Conferência prévia: `_public_deck_resolve_selection(text[],text[],jsonb,boolean)` já existe (062) com retorno `text[]`, `immutable`, invoker, `search_path=public`, sem EXECUTE para anon/authenticated -- igual ao que a 069 declara; ela só troca o corpo (arquivo `52bcf8a3…`, produção hoje `055aa013…`) para devolver `duplicates_changed` com SQLSTATE PT409 (sem retry automático). 0 Decks públicos.
- **069** aplicada pela ferramenta (`20261004150754 public_deck_duplicates_changed_not_retryable`; projeto e histórico conferidos antes). Verificação só leitura: corpo de `_public_deck_resolve_selection` = `52bcf8a3…`, igual ao arquivo; continua `immutable`, invoker, `search_path=public`, retorno `text[]`, sem EXECUTE para anon/authenticated. decks 33 (0 públicos), own_flashcards 7, teacher_flashcards 5, profiles 26.
- **Próxima e última:** 059 (ferramenta, precisa de autorização; nenhum `DROP` no arquivo). Conferência prévia: `get_teacher_student_metrics(uuid, text)` já existe com o mesmo retorno (`jsonb`), `security definer`, `search_path=public` -- igual ao que a 059 declara. Ela troca o corpo (arquivo `35ba64ff…`, produção hoje `d61508b0…`, a da 058) e tira o EXECUTE de `anon` (hoje anon=true; authenticated continua). Efeito no site atual (`main`): o painel 📊 Métricas da aba 🎓 Alunos passa a mostrar vazio até o código novo ser publicado, porque as chaves da resposta mudam. Não muda dados.
- **059** aplicada pela ferramenta (`20261004151009 teacher_metrics_note_level`; histórico conferido antes). Verificação só leitura: corpo de `get_teacher_student_metrics` = `35ba64ff…`, igual ao arquivo; 1 versão só da função; `security definer`, `search_path=public`, retorno `jsonb`; EXECUTE só para authenticated (anon agora = false). decks 33, own_flashcards 7, teacher_flashcards 5, profiles 26, progress 32.
- **Rollout 059–069 CONCLUÍDO na produção (2026-10-04).** As 11 migrations estão aplicadas: 060/061/062/063/066 pelo SQL Editor (não aparecem em `schema_migrations`) e 064/065/067/068/069/059 pela ferramenta. Nenhum dado mudou.
- **Janela aberta até o deploy do código novo:** o painel 📊 Métricas da aba 🎓 Alunos fica vazio (as chaves mudaram); trocar username dá `username_immutable`; conta nova recebe username `u…`. Próximo passo, quando a autora decidir: trazer o `main` para esta branch (conflito esperado só no fim do CLAUDE.md -- manter os dois blocos; em `fr/app.js`/`fr/index.html` preservar Desafios/Ditados) e só então merge/deploy.


## Migration 075 `account_roles_and_permissions` (2026-10-08)
| Projeto | Como | Versão |
|---|---|---|
| Staging | ferramenta `apply_migration` | `20261008011037` |
| Produção | SQL Editor da autora (`docs/rollout-sql/075_sql_editor.sql`; a ferramenta estourou o tempo 2x) | não aparece em `schema_migrations` |
Detalhes e verificação: `docs/plano-professora-privacidade.md`.

## Migration 076 `teacher_role_policies` (2026-10-08 Staging / 2026-10-12 produção)
| Projeto | Como | Versão |
|---|---|---|
| Staging | ferramenta | `20261008020957` + correção `20261008021111` (`teacher_role_policies_link_check`) |
| Produção | ferramenta (arquivo final, já corrigido) | `20261012123457` |

## Migration 077 `teacher_invites_and_badges` (2026-10-12)
| Projeto | Como | Versão |
|---|---|---|
| Staging | ferramenta `apply_migration` (+ `_lang_label` com 'chinês' reaplicado por `execute_sql`) | `20261012182754` |
| Produção | ferramenta `apply_migration` (autorizada pela autora 2026-10-12; conferido: 7 funções, trigger, índice, policy, grants; 13 vínculos e 13 badges intactos) | `20261012184454` |
Detalhes e verificação: `docs/plano-professora-privacidade.md`.

## Migrations 078 `teacher_student_deck_counts` e 079 `public_deck_copies` (Fase K final, 2026-10-12)
| Projeto | Como | Versão |
|---|---|---|
| Staging | ferramenta `apply_migration` (079: corpo de `copy_public_deck` com md5 `d0da8f9d…`, igual ao arquivo) | conferir em `list_migrations` |
| Produção | ferramenta, autorizada pela autora 2026-10-12 (antes: md5 da 068 conferido; depois: `d0da8f9d…`, 3 funções, sem execute para anon, tabela fechada) | `20261012190508` (078), `20261012190559` (079) |
Detalhes: `docs/K-analytics-contrato.md`, seção "Fase K final -- entrega".

## Migration 080 `private_profile` (Etapa 3b, 2026-10-12)
| Projeto | Como | Versão |
|---|---|---|
| Staging | ferramenta `apply_migration` (conferido: 8 funções com a condição nova, tabela fechada para anon, país fechado) | conferir em `list_migrations` |
| Produção | ferramenta, depois do PR #304 publicado (deploy 2026-10-12 21:04); antes: 9 trechos conferidos (1 ocorrência cada); depois: 11 funções com a regra, anon sem tabela, país fechado, leitura como admin ok | `20261012210455` |

## Migration 087 `mural` (Etapa 4, 2026-10-13)

Número 086 já usado por outras conversas (`086_friends_streak_milestones_and_congrats`, `086_review_bank_agent`).

| Onde | Como | Versão |
|---|---|---|
| Staging | ferramenta (partes sem `DELETE`) | `20261013153950` `087_mural` (tabelas e helpers), depois `087b_mural_list`, `087c_mural_feed`, `087d_mural_create_post` |
| Staging | SQL Editor da autora (`docs/rollout-sql/087_sql_editor.sql`, o arquivo inteiro) | feito 2026-10-13, conferido |
| Produção | SQL Editor da autora (mesmo arquivo) | feito 2026-10-14, conferido + teste em transação desfeita |
## 088 -- ensure_user_decks fechada para anon (2026-10-13)

- Achado no advisor de segurança da produção (lint 0028): `ensure_user_decks(uuid, text)` (SECURITY DEFINER, 049)
  executável por `anon` só na produção. A 049 revogou de `public` mas não de `anon` (o Supabase dá grant direto a
  `anon`). Risco real baixo: a função já recusa quando `auth.uid() <> p_owner_id` (anon cai em `not_authorized`).
  O site só chama depois do login (`shared/deck-data.js`, `ensureDecksForCurrentUser`).
- `shared/supabase_migrations/088_revoke_anon_ensure_user_decks.sql`: só `revoke ... from public, anon` + `grant ...
  to authenticated`. Número 088 porque 086 e 087 já foram usados por outras conversas.
- Aplicada no Staging (no-op lá) e na produção em 2026-10-13, a pedido da autora. Conferido: anon sem EXECUTE,
  authenticated com EXECUTE, definição da função igual (md5 `dcd5bb52...`), 76 decks intactos, item sumiu do advisor.
- Ainda executáveis por anon na produção (fora do escopo): `get_profile_card`, `get_public_deck`, `invite_code_info`
  (públicas de propósito) e as funções de gatilho `decks_touch_parent`, `own_flashcards_touch_deck` (chamadas via
  RPC falham por serem de trigger).

## 091 -- Parabéns para conquistas com níveis (2026-10-14)

- `shared/supabase_migrations/091_badge_congrats.sql`: `congratulate_friend` aceita `badge`; nova `friends_badge_feed(int)`.
  Nasceu como 089, renomeada para 091 porque 089 e 090 já eram de outra conversa (`089_review_bank_agent`,
  `090_review_bank_agent_deck_fix`, aplicadas na produção).
- Staging: aplicada em 2026-10-14 (ferramenta; no histórico do Staging aparece com o nome antigo `089_badge_congrats`).
- Detalhes: `docs/historico/16-conquistas-com-niveis.md`.
- Produção: aplicada em 2026-10-14 a pedido da autora (versão `20261014175914 091_badge_congrats`). Antes: função igual à do
  Staging (md5 `bca6c6d8…`). Depois: `friends_badge_feed` criada, anon sem EXECUTE, parabéns por sequência intacto,
  0 linhas alteradas (110 earned_badges, 0 friend_congrats).

## 092 -- Pódio (semanas em 1º entre amigos, 2026-10-14)

- `shared/supabase_migrations/092_podium_weeks.sql`: função `my_podium_weeks()`, sem tabela nova.
- Staging: aplicada em 2026-10-14 (ferramenta). Produção: 2026-10-14 a pedido da autora (versão `20261014200735 092_podium_weeks`;
  conferido: anon sem EXECUTE, nenhuma linha alterada).

## 094 -- Registro de aula: Presença, Competências e aula de turma (2026-10-14)

- `shared/supabase_migrations/094_class_logs_attendance_skills.sql`: tabela `class_attendance_labels` (rótulos da professora,
  cor numa lista fixa, `counts_as`), RPC `ensure_class_attendance_labels()` (cria Presente/verde e Faltou/vermelho na 1ª vez),
  colunas `attendance_label_id`, `skills`, `classroom_id` em `teacher_class_logs` (`student_id` passa a aceitar nulo: aula de
  turma), policy de escrita refeita (`alter policy`), `get_my_class_log_entries(text)` para o aluno (a antiga
  `get_my_class_logs` continua). Número 094 para não colidir com 093 de outra conversa.
- `student_id drop not null` passou pela ferramenta MCP sem travar (o travamento é com DELETE/DROP TABLE/FUNCTION).
- Teste local: `tests/aulas-presenca/run.sh` 27/27.
- Staging: aplicada em 2026-10-14 (ferramenta, `094_class_logs_attendance_skills`); conferido: coluna nula, 3 colunas novas,
  3 funções, RLS ligada, 2 restrições. Rosa e marrom entraram depois (cores do Notion): no Staging por `094b_attendance_colors_pink_brown`
  (troca da restrição de cor); o arquivo 094 já sai com as 9 cores.
- Produção: aplicada em 2026-10-14 a pedido da autora (versão `20261014215716 094_class_logs_attendance_skills`, arquivo com as
  9 cores). Antes: 0 aulas, 2 turmas, tabela de rótulos inexistente. Depois: student_id aceita nulo, 3 colunas, 3 funções com
  security definer e search_path, anon sem EXECUTE, RLS ligada, 0 aulas e 2 turmas intactas.

## 095 -- Sugestões de amigos (2026-10-15)

- `shared/supabase_migrations/095_friend_suggestions.sql`: `friend_suggestions`, `dismiss_friend_suggestion`, `record_friend_invite`,
  tabelas `friend_suggestion_dismissals` e `friend_invites`, coluna `friend_settings.suggest_me`. Sem DROP.
- Staging: 2026-10-15 (`095_friend_suggestions` + `095b_friend_suggestions_invited_by`, que é a versão final da função).
  Produção: 2026-10-15, arquivo inteiro, versão `20261015010133`.
- Detalhes: `docs/historico/17-sugestoes-de-amigos.md`.

## 101 -- Calendário de aulas: horário, duração e fuso (2026-10-15)

- `shared/supabase_migrations/101_class_schedule.sql`: colunas `start_time`, `duration_minutes` (5 a 600), `time_zone` em
  `teacher_class_logs`, índice (teacher_id, class_date) e `get_my_class_schedule(text)` para o aluno (com horário). Aditiva.
  Número 101 porque 093 e 096 a 100 já foram usados por outras conversas no Staging.
- Teste local: `tests/aulas-presenca/run.sh` (101 7/7). Staging: aplicada em 2026-10-15 (ferramenta).
- Produção: aplicada em 2026-10-15 a pedido da autora (versão `20261015014421 101_class_schedule`). Conferido: 3 colunas,
  2 restrições, função security definer, anon sem EXECUTE, 393 aulas intactas.

## 102 -- Amigos em dupla + avisos de Amigos no idioma de quem recebe + push na hora (2026-10-15)

- Arquivo: `shared/supabase_migrations/102_friends_duo.sql`. A 100 e a 101 foram usadas por outras conversas
  (`100_review_bank_agent_other_students`, `101_class_schedule`). Sem DROP.
- Staging: `101_friends_duo` (`20261015012927`, primeira versão) + `102b_friends_i18n_push_1/2/3b/3c/3e/3f`.
- Produção (2026-10-15): `102_friends_duo_a`, `_b1`, `_b2`, `_b3`, `_c1`, `_c2`, `_c3`, em partes por causa do tempo
  da ferramenta. Depois: Edge Function `push-dispatch` v1 e segredos `push_dispatch_url`/`push_dispatch_anon` no Vault.
- Detalhes: `docs/historico/19-amigos-em-dupla.md`.

## 103 -- Link de agenda (assinatura ICS) (2026-10-15)

- `shared/supabase_migrations/103_class_calendar_feed.sql`: tabela `calendar_feed_tokens` (sem policy), RPCs
  `my_calendar_feed_token(boolean)` (authenticated) e `class_calendar_feed(text)` (só service_role). Aditiva.
  Número 103 porque 101 e 102 já foram usados por outra conversa (amigos) no Staging.
- Edge Function `supabase/functions/class-calendar-feed` (verify_jwt false; token = autenticação).
- Teste local: `tests/aulas-presenca/run.sh` (103 22/22). Staging: aplicada em 2026-10-15 (ferramenta) e função v1 publicada.
  Sobraram 2 aulas de teste "TESTE-103" no Staging: o DELETE pelo MCP pede uma confirmação que não aparece e trava
  (tentado de novo em 2026-10-15); apagar pelo SQL Editor do Staging.
- Ajuste da autora: aula sem horário entra às 7h (fuso da aula ou São Paulo) com 1h; reaplicado no Staging.
- Produção: aplicada em 2026-10-15 a pedido da autora (`103_class_calendar_feed`, já com as 7h) e Edge Function
  `class-calendar-feed` v1 (verify_jwt false, mesmo hash do Staging). Conferido: RLS ligada, anon/authenticated sem acesso
  ao feed nem à tabela, token falso = calendário vazio (200 text/calendar), token malformado = 404, 393 aulas intactas.

## 104 -- Avisos do Mural e do convite da professora no idioma de quem recebe (2026-10-15)

- `shared/supabase_migrations/104_server_notifications_en.sql` (a 103 é `103_class_calendar_feed`, de outra conversa). Sem DROP.
- Staging e produção: 2026-10-15, arquivo inteiro, nome `104_server_notifications_en`. Detalhes: `docs/historico/19-amigos-em-dupla.md`.

## 109 -- Missão em dupla automática da semana (2026-10-15)

- `shared/supabase_migrations/109_duo_weekly_auto.sql` (105 a 107 são de outras conversas; 108 está numa branch). Sem DROP.
- Staging: 2026-10-15 em 3 partes (`109_duo_weekly_auto_1`, `_2`, `_3`), md5 das funções conferido; depois `_4_studied_languages`. Produção: 2026-10-15 em 4 partes (`_1`, `_1b`, `_2`, `_3`), md5 conferido.
  Detalhes: `docs/historico/19-amigos-em-dupla.md`.

## 096_review_bank_classrooms (Banco de Revisão ligado a uma Turma)

- Arquivo `shared/supabase_migrations/096_review_bank_classrooms.sql` (SQL Editor: `docs/rollout-sql/096_sql_editor.sql`,
  tem `DROP INDEX`). Plano e testes: `docs/banco-revisao-turmas-plano.md`.
- Staging: colada pela autora no SQL Editor em 2026-10-15 ("Success"). Não aparece em `schema_migrations` (SQL Editor).
  Conferido: 8 funções novas `security definer` com `search_path=public`, internas sem grant (só `postgres`),
  `link_review_bank_classroom` só para `authenticated`; índice antigo removido e o novo (item, aluno) criado; gatilho de
  entrada na turma; coluna `classroom_id`; `review_bank_review_acks` com RLS e sem grant para anon/authenticated;
  `approve`/`pendentes` na versão nova. Dados iguais aos de antes: teacher_flashcards 8 (md5 igual), review_bank_items 18
  (md5 igual), review_bank_students 5 (md5 igual sem a coluna nova), reviews 0.
- Produção: colada pela autora no SQL Editor em 2026-10-15 (autorizada). Conferido: as 8 funções, índice novo, gatilho, acks com RLS e sem grant
  para anon/authenticated, approve/pendentes na versão nova; 703 cartões (697 do Banco) e 2.134 itens intactos, nenhuma duplicata.

## 107 -- Link de agenda com senha curta (2026-10-15)

- `shared/supabase_migrations/107_calendar_feed_short_token.sql`: senha de 16 caracteres (alfabeto sem i/l/o/0/1,
  `_calendar_feed_new_token()`), restrição aceita 64 hex (antiga) ou 16; `my_calendar_feed_token` troca a antiga
  sozinha; `class_calendar_feed_lang(text)` (idioma do site do dono, `_ui_lang`). Única parte com DROP: troca da restrição.
- Edge Function `class-calendar-feed` v2: senha no caminho (`/class-calendar-feed/<senha>`, para o Netlify) ou `?t=`.
- Teste local: `tests/aulas-presenca/run.sh` (107 14/14); `.ics` 22/22. Staging: 107 aplicada (nome `105_calendar_feed_short_token`; renumerada para 107 porque outra conversa reservou 105, 106 e 108) e função v2 (2026-10-15),
  testado ponta a ponta (200 text/calendar, `.ics` opcional, senha inválida 404, `?lang=en`).
- Produção: aplicada em 2026-10-15 a pedido da autora (`107_calendar_feed_short_token`) e função v2. Conferido: anon e
  authenticated sem acesso às funções internas, gerador dá 16 caracteres, senha inexistente = agenda vazia (200),
  inválida = 404, 393 aulas intactas; a senha antiga da autora (64 hex) troca sozinha ao abrir o bloco.
  Domínio `agenda.profbrune.com.br` (Netlify, pendente):
  `docs/agenda-netlify-passo-a-passo.md`.


## 110 -- get_my_profile cria o perfil que faltar (2026-10-16)

- `shared/supabase_migrations/110_get_my_profile_creates_missing.sql`. Sem DROP. Causa: conta nova sem linha em `profiles`
  (site caía na leitura da tabela fechada pela 080, 403, e nunca chamava `ensure_my_profile`): sem @/nome, "Aluno(a)" no
  Ranking, Perfil sem edição e "Aceitar convite" com erro (aviso com body null). 21 contas assim na produção.
- Staging: aplicada em 2026-10-16 (teste com rollback: conta sem perfil ganhou @, 2ª chamada devolve a mesma linha).
  Produção: aplicada em 2026-10-16 a pedido da autora (simulação com rollback da conta afetada: perfil criado e
  `accept_invite_code` ok). Site: `shared/profile.js` não depende mais da leitura da tabela;
  teste `tests/perfil-faltando/test_unit.js` (7/7; 5 falhas no código antigo).

### CSS do celular (achado junto, 2026-10-16)

- `fr/index.html` e `zh/index.html`: um `@media (hover:hover){` (regra dourada das opções de exercício) ficou sem `}` desde o
  merge de 2026-10-12 (`7cb42f6`). Todo o CSS depois dele só valia em aparelho com mouse: no celular os painéis, o cartão do
  convite ("Recusar" ilegível) e as regras do fim do `<style>` ficavam sem estilo. Chave fechada; guarda nova
  `tests/css-equilibrio/test_unit.js` (falha no código antigo). Os testes de navegador não pegavam (Chromium de teste tem hover).

## 111 -- Escolher o @ uma vez, no primeiro acesso (2026-10-17)

- `shared/supabase_migrations/111_choose_username_once.sql`. Sem DROP. Decisões da autora (2026-10-17): nome + @ na primeira
  entrada, @ sugerido a partir do nome e editável, só pode escolher nesse momento (sem pular); vale para quem tem o @ aleatório
  da 060 (`u` + 10 hex) e ainda não escolheu; contas antigas (@ do e-mail) ficam como estão; @ com letras minúsculas, números e
  ponto entre eles (3 a 24). Para a tag de autoria (`criado-por-*`, ponto vira hífen) continuar única, um @ novo é recusado se
  outro @ gera a mesma tag (ex.: ana.souza x ana_souza). `profiles_protect_identity` só deixa trocar o @ pela
  `claim_my_username`, uma vez, de aleatório para escolhido. Coluna nova `profiles.username_chosen_at`.
- Site: `shared/username-choice.js` (janela que não fecha, espera outras janelas fecharem), chamada em `onUserLoggedIn`.
- Testes: `tests/escolher-usuario/run.sh` (SQL 22/22) e `tests/escolher-usuario/test_playwright.js` (76/76: fr/zh, claro/escuro,
  celular, site em inglês sem português).
- Staging: aplicada em 2026-10-17 (simulação com rollback: escolheu, não pede de novo, 2ª escolha e UPDATE direto recusados).
  Produção: aplicada em 2026-10-17 a pedido da autora (md5 das 6 funções igual ao Staging; simulação com rollback da
  conta com @ aleatório: escolheu e deixou de ficar pendente).

## 113 -- Conferir o @ no cadastro, sem login (2026-10-18)

- `shared/supabase_migrations/113_check_username_signup.sql`. Sem DROP, só uma função nova. O número 112 já estava em uso por
  outra conversa (`112_review_bank_shared_schedule`), por isso 113. Decisão da autora (2026-10-18): no cadastro por e-mail, nome e @
  na mesma tela, sabendo na hora se o @ está livre. `check_username_signup(p_username)` (security definer, `search_path=public`,
  `execute` para anon e authenticated) devolve `{status: ok|invalid|reserved|taken, suggestions: [até 3 livres]}` com as regras
  da 111 (`_username_problem`, que continua fechada); não devolve nome nem id. A gravação continua sendo `claim_my_username`,
  depois do login.
- Testes: `tests/escolher-usuario/run.sh` (111 22/22, 113 15/15), Postgres local.
- Staging: `20261018214052`. Produção: `20261018214122`, autorizada pela autora em 2026-10-18; 28 perfis com o mesmo md5 antes e
  depois; `check_username_signup('admin')` = reserved com 3 sugestões; anon não chama `_username_problem`.

## 114 -- Etapa 4 da "Voz da Prof. Brune": textos dos modelos de aviso (2026-10-19)

- `shared/supabase_migrations/114_etapa4_notification_templates_text.sql`. Só dado (`UPDATE` em `notification_templates`), sem deploy.
  Aprovado pela dona em 2026-10-19 ("Aprovado, troque o texto do ranking"): textos das seções 3.1 e 4.1 de
  `docs/i18n/etapa4-auditoria-escrita.md`; `ranking_rank_down` trocou o texto (não foi desligado); chinês como "mandarim"/"Mandarin"
  nas linhas trocadas; e-mails de 9 dias na opção "mecânica" (só sai o "--"). Os ids diferem entre Staging e produção (o Staging só
  tem os modelos pt-BR, ids 1 a 80), então o UPDATE casa por (evento, canal, idioma estudado, idioma do site, título e corpo antigos).
  Nenhum placeholder novo; saem `{{days}}`, `{{missing}}` e `{{lessonsRemaining}}` (opcionais no código: variável ausente vira vazio).
  Texto antigo de cada linha, por projeto: `docs/i18n/etapa4-modelos-antes.json`.
- Staging: `20261019201144` (53 linhas, só pt-BR). Produção: `20261019201322` (100 linhas: achievement_unlocked 2,
  daily_missions_reminder 8, featured_badge_reminder 6, mission_completed 2, ranking_rank_down 4, review_overdue 6, streak_at_risk 10,
  streak_completed 6, student_inactive_alert 3, study_goal_remaining 4, user_inactive_1 5, user_inactive_3 10, user_inactive_5 10,
  user_inactive_9 8, user_inactive_15 8, user_inactive_20 4, user_inactive_30 4). Depois: nenhum modelo ativo com "--" ou "pra";
  toda combinação evento x idioma estudado x idioma do site continua com pelo menos uma variante ativa (nos dois projetos).

## 115 -- Etapa 4: avisos de vínculo sem "aluno/a" e badge "Turma de X" (2026-10-19)

- `shared/supabase_migrations/115_etapa4_teacher_link_texts.sql`. Só `create or replace` (nada removido), aplicada pela ferramenta.
  Base: definição atual na produção (`pg_get_functiondef`, md5 igual ao Staging). `teacher_invite_student` ("te convidou para as
  aulas de X"), `respond_teacher_invite`, `accept_invite_code`, `join_classroom_code` ("agora estuda X com você"), `_teacher_badge_id`
  (badge novo "Turma de {nome}" / "Estuda com esta professora."). `_notif_text_en` e `_teacher_notice_params` reconhecem a frase antiga
  e a nova (o inglês sai sempre na forma nova: "invited you to their X classes", "now studies X with you"); `_teacher_notice_params`
  também lê o modelo novo de aluno sumido da 114 ("Uns dias sem prática por aí ... Um recado seu").
- Testes: `tests/sino-professora/run_115.sh` (108 45/45, 115 25/25), mural `test_087.sql` no mesmo banco 80/80. Postgres local.
- Staging: `20261019202044`. Produção: `20261019202200` (md5 das 7 funções igual ao Staging; ACL igual ao de antes, com
  service_role na produção; os 2 avisos antigos de vínculo na produção continuam com params lidos da frase).
- Badges já criados (dado, autorizado pela dona): Staging `student_02bd4956c8f4470584f37b2b` "Aluno/a do/a Prof. uf19f9a6fc1" /
  "Aluno/a com vínculo ativo com esta professora." -> "Turma de uf19f9a6fc1" / "Estuda com esta professora.". Produção: nenhum badge
  gerado pela `_teacher_badge_id`; o badge `student` (da Prof. Brune) "Aluno/a da Prof. Brune" / "Aluno/a da Prof. Brune" ->
  "Turma da Prof. Brune" / "Estuda com a Prof. Brune" (texto da seção 3.4; na tela vale a tradução `badge.catalog.student.*`).

## 116 (Etapa 5: o site obedece à tabela Admin > Planos)

- `116_plan_permissions_effective`: Staging em 2026-10-22, versão `20261022013043`. Produção em 2026-10-22, versão `20261022215604` (prévia aprovada pela dona; conferido: role_permissions 65→70, account_roles igual, 5 funções de Deck público sem plan_tier).
  `my_permissions()` + `free`; permissão nova `conj_games`; `trail_skip_locked` ligado para Premium Basic/Pro; rótulos;
  5 RPCs de Deck público por `_has_permission(uid, 'public_deck_import')`. Detalhes e rollback:
  `docs/i18n/etapa5-auditoria-premium.md`, seção 8.

## 117 -- Google Agenda → site (2026-10-23)

- `shared/supabase_migrations/117_google_calendar_sync.sql`: tabelas `google_calendar_connections` (refresh token, sem acesso
  do app), `google_calendar_sources`, `google_calendar_events`, `google_calendar_rules`, `google_oauth_states`; coluna
  `teacher_class_logs.google_event_ref`; funções `_gcal_*`, `gcal_*` (service_role) e `google_calendar_*` (professora);
  `class_calendar_feed` atualizada (sem horário = dia inteiro; professora conectada não recebe as aulas do Google). Sem DROP.
- Staging (2026-10-23): partes A, C e D pela ferramenta (`117_google_calendar_sync_a/_c/_d`); parte B (`gcal_new_state`,
  `gcal_take_state`, `google_calendar_disconnect`, com "delete", que trava a ferramenta) colada pela autora no SQL Editor;
  `117e_gcal_incremental_privacy` (leitura incremental + apagar título/convidados de evento que não é aula). Edge Function
  `google-calendar` v4 no Staging (verify_jwt false; sem login = 401). Staging sem Vault/cron do Google (não precisa).
- Produção (2026-10-23, autorizada): `117_google_calendar_sync_a` (partes A, C, D e a 117e juntas, só sem a parte B); Vault
  `gcal_sync_url`/`gcal_sync_token` (senha sorteada no banco, 64 caracteres) e cron `gcal-sync` (*/15) criados; Edge Function
  `google-calendar` v1 (sem login = 401; senha errada = 401). 393 aulas com o mesmo hash antes e depois. Privilégios conferidos
  (anon sem execute em nada; professora só nas `google_calendar_*`). **Parte B na produção: a autora cola
  `docs/google-agenda/117b-sql-editor.sql` no SQL Editor** (sem ela o botão "Conectar" falha).
- Teste local: `tests/aulas-presenca/run.sh` (117 33/33), `tests/aulas-presenca/test_google_map.mjs` 9/9.

## 118 -- Google Agenda: evento "para revisar" tentado de novo (2026-10-23)

- `shared/supabase_migrations/118_gcal_retry_review.sql`: `gcal_retry_waiting` passa a incluir `match_state = 'review'`
  (antes, evento não reconhecido ficava na caixa para sempre, mesmo depois do vínculo da aluna). Só `create or replace`.
- Staging: aplicada (2026-10-23, `118_gcal_retry_review`). Produção: aplicada (2026-10-24, autorizada, `118_gcal_retry_review`).
- Teste local: `tests/aulas-presenca/run.sh` 117+118 35/35.

## 119 -- Google Agenda: Pular por agora e Fora do site (2026-10-23, pedido da autora)

- `shared/supabase_migrations/119_gcal_review_skip_outside.sql`: `google_calendar_events.skipped_at`,
  `google_calendar_rules.ignore_kind` ('not_lesson' | 'outside'); `_gcal_apply`, `gcal_ingest`, `google_calendar_status`
  (conta `skipped`) e `google_calendar_resolve` (ações `skip`, `unskip`, `outside`) refeitos; `google_calendar_review_items()`
  (caixa inteira, sem o limite de 300). Só `add column if not exists` e `create or replace`.
- Staging: aplicada (2026-10-23, `119_gcal_review_skip_outside`). Produção: aplicada junto com a 120 (2026-10-24, `119_120_gcal_review_tabs`).
- Teste local: `tests/aulas-presenca/run.sh` 117+118+119 42/42; painel-professora 673/673.

## 120 -- Google Agenda: aba "Fora do site" com "Trazer de volta" (2026-10-24, pedido da autora)

- `shared/supabase_migrations/120_gcal_outside_tab.sql`: `google_calendar_rules.active` (trazer de volta desliga a regra,
  sem apagar); eventos "fora do site" guardam título e convidados (são aulas; a aba mostra quem é); `google_calendar_resolve`
  ganha `restore`; `google_calendar_review_items` inclui os "fora do site"; `google_calendar_status` conta `outside`.
- Staging: `120_gcal_outside_tab` (2026-10-24). Produção: `119_120_gcal_review_tabs` (2026-10-24, 119 e 120 juntas; 897 aulas
  com o mesmo hash antes e depois; `google_calendar_review_items` sem execute para anon).
- Teste local: `tests/aulas-presenca/run.sh` 117 a 120 45/45; painel-professora 685/685.
- Site publicado pelo PR #399 (2026-10-24). Edge Function `google-calendar` v2 na produção (2026-10-24): volta do login pelo
  `agenda.profbrune.com.br/google/callback` (Netlify). Sem login = 401. Staging continua na v4 (volta direto pelo Supabase).
- Botão "Conectar de novo" (sem desconectar; não perde Pulados nem escolhas) publicado em 2026-10-24; painel-professora 691/691.
  Caminho novo da volta do login conferido pela autora (`agenda.profbrune.com.br/google/callback` responde "Link expirado").


## 121 -- Mural estilo Google Classroom (2026-10-29, pedido da autora)

- `shared/supabase_migrations/121_mural_classroom_style.sql`: capa da turma (`classrooms.cover_color`, `cover_path`; RPC
  `mural_set_cover`, só a professora; foto no bucket `mural` em `<professora>/<professora>/capa-...`, lida pelos membros da turma);
  avisos automáticos (`mural_posts.kind` 'lesson' | 'material' + `ref_id`, índice único): aula vira aviso quando tema ou tarefa é
  preenchido ou muda (Google só mexe no horário, não repete); material novo vira aviso; sino para cada aluno no idioma do site;
  texto sempre lido da aula/material (`_mural_ref`), aviso some se a aula/material for apagado; sem retroativo.
  `mural_feed` devolve `kind`, `ref` e a capa. Aditiva (sem DROP, sem DELETE).
- Staging: aplicada (2026-10-29, `121_mural_classroom_style`, versão 20261029205008). Produção: aplicada (2026-10-29, autorizada, versão 20261029205506; 931 aulas com o mesmo hash antes e depois, 1 post e 0 avisos automáticos logo depois; `mural_set_cover` sem execute para anon, `_mural_auto_post` sem execute para authenticated).
- Teste local: `tests/aulas-presenca/run.sh` 121 17/17 (094 27/27, 101 7/7, 103 22/22, 107 14/14, 117 a 120 45/45).
- Telas (branch `claude/fervent-noether-9f1ya7`, sem PR): menu da professora Alunos | Cartões | Mural; dentro do Mural as abas
  Mural | Aulas e materiais | Pessoas e a escolha Todos/turma/aluno; capa, coluna lateral (próximas aulas; aluno: próxima aula e
  revisão de hoje), caixa de escrever fechada. Testes: mural 310/310, painel-professora 691/691, painel-alunos 256/256,
  painel-materiais 210/210 e 42/42, banco-revisao 672/672, k10 114/114, planos 162/162, planos-permissoes 105/105,
  cores-marca 20/20, paridade CSS 5/5, i18n 2341/2341 e sem português no en 6/6. Mudança de propósito em testes antigos:
  painel-professora (5 abas → 3) e painel-alunos ("Registrar aula" abre Mural > Aulas e materiais já no aluno).
- Site publicado pelo PR #414 (2026-10-30; conferido no ar: `app.profbrune.com.br/shared/mural-classroom.css`). Até 2026-10-30 nenhum aviso automático na produção (só aulas novas com tema ou tarefa).

## 122 -- Aviso da aula conta os cartões do Banco (2026-10-30, decisão da autora)

- `shared/supabase_migrations/122_mural_lesson_bank_cards.sql`: só troca `_mural_ref`; a aula ganha `bank_cards` = itens do Banco
  do mesmo aluno (ou turma), professora, idioma e data, aprovados e com cartão ativo. Ao vivo: os cartões que a rotina da madrugada gera
  depois da aula aparecem sozinhos no aviso. Tela: o aluno vê "N cartões desta aula estão na sua Revisão" + Revisar
  (`startClassReviewSession`); a professora vê só o número.
- Staging: aplicada (2026-10-30, `122_mural_lesson_bank_cards`, versão 20261030224513). Produção: aplicada (2026-10-31, autorizada, versão 20261031150702; contagens e hash das 936 aulas iguais antes e depois; nas 134 aulas com itens do Banco a função soma 1188 cartões, máximo 43).
- Testes: SQL local 122 6/6 (121 17/17 e o resto da `tests/aulas-presenca/run.sh` igual); mural 325/325 (15 novas),
  painel-professora 691/691, painel-alunos 256/256, painel-materiais 210/210, banco-revisao 672/672, k10 114/114, cores-marca 20/20,
  i18n 2341/2341, sem português no en 6/6, paridade CSS 5/5.

## 123 -- Recomeçar o curso do zero (2026-10-30)

- `shared/supabase_migrations/123_restart_course.sql`: tabela `course_restart_backups` (cópia de 30 dias, RLS só leitura do dono),
  RPCs `restart_course(p_course_key)`, `undo_restart_course(p_backup_id)`, `get_teacher_student_restarts(p_student_id, p_language_app_key)`,
  ajudantes fechados (`_is_account_badge`, `_restart_epoch_of`, `_block_week_xp`, `_restart_notify_teachers`,
  `purge_expired_course_restart_backups`), gatilho `progress_guard_restart_epoch` (época do recomeço contra aba antiga) e cron diário
  `purge-course-restart-backups` (só com `pg_cron`). Sem DROP; **tem DELETE** (`weekly_xp`/`earned_badges`) dentro das funções.
  Não muda nenhum dado ao ser aplicada. Desenho e o que zera/fica: `docs/recomecar-curso-opcoes.md`, seção "Implementação".
- Staging: **parcial**. Aplicada pela ferramenta só a parte sem DELETE (tabela, RLS, ajudantes e o aviso da professora), como
  `123_restart_course_a_table` (2026-10-30). A parte com DELETE (`restart_course`) parou na pergunta de confirmação da ferramenta
  (sem resposta em 230 s) e NÃO entrou; `undo_restart_course`, `get_teacher_student_restarts`, o gatilho e o cron também faltam.
  Para terminar: colar `docs/rollout-sql/123_sql_editor.sql` no SQL Editor do Staging (idempotente: a parte já aplicada não muda).
- Produção: **pendente** (só com autorização; mesmo arquivo `docs/rollout-sql/123_sql_editor.sql` no SQL Editor; depois o site).
- Teste local: `tests/recomecar-curso/run.sh` 57/57 (zero resíduo depois do ROLLBACK); unidade 30/30; navegador 354/354.
- Situação em 2026-10-31: Staging completo (a dona colou `docs/rollout-sql/123_sql_editor.sql`; RPCs, gatilho e cron conferidos). Produção aplicada pelo MCP com autorização da dona, versão `20261031001322` (`123_restart_course`); conferido: 3 RPCs com execute para authenticated e não para anon, gatilho, cron, 0 cópias, hashes de `weekly_xp` e `earned_badges` iguais antes e depois, 43 linhas em `progress`, nenhum bloco com `restartEpoch`.

## 124 -- Aba Turma no Ranking (2026-10-31, pedido da autora)

- `shared/supabase_migrations/124_classroom_ranking.sql`: `classroom_ranking_rooms()` (turmas em que a pessoa está com vínculo
  ativo, ou que são dela como professora) e `classroom_leaderboard(p_classroom_id, p_week)` (alunos da turma com vínculo ativo,
  XP da semana no idioma da turma, quem tem 0 no fim; a professora vê, sem entrar na lista; foto só de perfil público ou com
  acesso total, como `profile_cards`). Só funções novas; sem DROP e sem DELETE.
- Tela (`shared/leaderboard.js`): aba "🏫 Turma" depois de Amigos e Geral, só para quem tem turma; no lugar de Geral/idiomas,
  a escolha da turma (só com mais de uma); pódio e "faltam X XP" como nas outras abas. O card do Ranking da lateral continua
  só com Amigos e Geral.
- Staging: aplicada (2026-10-31, `124_classroom_ranking`). Produção: aplicada (2026-11-01, autorizada, versão 20261101112953; sem execute para anon; conferida como a professora: 2 turmas, 3 alunos na lista da 1ª).
- Testes: SQL local 124 10/10 (`tests/aulas-presenca/run.sh`); navegador `tests/ranking-turma/test_playwright.js` 75/75
  (fr/zh, claro/escuro, 390); amigos 210/210, amigos-dupla 255/255, janelas-topo 276/276, cores-marca 20/20, paridade CSS 5/5,
  i18n 2341/2341, sem português no en 6/6.

## 125 -- Etapa 7, lote 1b: o produto é "site" nas conquistas (2026-11-03, aprovado pela dona)

- `shared/supabase_migrations/125_etapa7_badge_catalog_site.sql`: só UPDATE de texto em `badge_catalog.description`
  (`ambassador` e `pioneer`: "aplicativo"/"app" → "site"), condicionado ao texto antigo; desfazer no comentário do arquivo.
  Sem esquema, sem progresso. O site mostra a chave de i18n `badge.catalog.<id>.desc` (trocada no mesmo lote); o banco aparece
  só em Admin > Badges.
- Staging: aplicada (2026-11-03, versão `20261103195358`; 0 linhas, as 2 conquistas não existem lá).
- Produção: aplicada (2026-11-03, autorizada, versão `20261103222258`); conferido: as 2 descrições com "site".

## 126 -- Etapa 7, lote "para hoje": aviso da revisão do dia (2026-11-03)

- `shared/supabase_migrations/126_etapa7_aviso_para_hoje.sql`: só UPDATE de `notification_templates.body` (ids 39 e 41 pt, 119 e 120
  en, `review_overdue`), condicionado ao texto antigo; desfazer no comentário. Detalhes: `docs/i18n/etapa7-vocabulario-auditoria.md` seção 11.
- Staging: aplicada (2026-11-03; lá só existem 39 e 41). Produção: aplicada (2026-11-03, autorizada, versão `20261103224909`); conferido: as 4 linhas com o texto novo.

## 128 -- Conectar Notion (2026-11-05, decisões da autora)

- `shared/supabase_migrations/128_notion_sync.sql`: `notion_connections` (token só para o servidor), `notion_sources` (banco,
  mapa de colunas, "importar desde", dia da ligação), `notion_pages` (cópia das colunas ligadas de cada linha), `notion_name_links`
  (nome do Notion -> aluno/turma/aluno do Banco/ignorar), `teacher_class_logs.notion_page_ref`. `_notion_apply` reconhece o aluno
  (nome ligado, Banco, turma, primeiro nome) e completa a aula do mesmo aluno/turma, dia e idioma (a do Google primeiro) ou cria a
  aula; linha de antes do dia da ligação fica "para aprovar" e `notion_approve` grava sem aviso no Mural (`app.mural_skip`, troca de
  `_mural_lesson_trigger` da 121). Regra de edição: o Notion só grava quando a linha muda lá; o site nunca escreve no Notion.
  Desconectar esvazia o token e as cópias (UPDATE, sem DELETE). Cron `notion-sync` de hora em hora, com a senha do cron do Google.
- Edge Function `notion-sync` (`supabase/functions/notion-sync/index.ts` + `map.mjs`): login OAuth do Notion, lista de bancos,
  colunas com sugestão, leitura incremental. Tela: `shared/notion-sync.js` + `shared/notion-sync.css` (caixa no topo de
  Aulas e materiais). Página `privacidade-notion.html`. Repasse `/notion/callback` no Netlify.
- Staging: migration aplicada (2026-11-05, versão 20261105144747; 5 tabelas, cron criado, sem execute para anon/app nas funções
  internas); função `notion-sync` v1 publicada (secrets colocados pela autora em 2026-11-08: sem login = 401).
- Produção (2026-11-08, autorizada): migration aplicada (versão 20261108171207; 5 tabelas, cron `7 * * * *`, sem execute para anon,
  955 aulas antes e depois); função `notion-sync` v1 (sem login = 401, callback sem estado = 400 "Link expirado").
  A outra 128 da `main` virou `129_review_bank_agent_state_pending` (outra sessão).
- Ajuste na mesclagem: a caixa virou `<div class="painel"><details class="notion-box">` porque `PainelUI.confirmar()` prende a
  janela no 1º `.painel` visível e, num `<details>` fechado, a janela não aparecia (quebrava "Apagar material", 210/210 de novo).
- Testes: SQL local 128 19/19; peças `tests/notion/test_map.mjs` 10/10; painel-professora 793/793 (com a caixa do Notion);
  i18n 2336/2336, sem português no en 6/6, paridade CSS 5/5.
- 2026-11-08: a autora conectou (117 linhas desde 09/10). Coluna "Ficha do Aluno" (relação) só aparece se o banco ligado também for
  compartilhado com a integração (aviso na tela de colunas; relação com nome de aluno passa a ser a sugestão para Aluno).

## 130 -- Notion: trocar coluna/banco/data relê todas as linhas (2026-11-09)

- Achado: depois de trocar "Aluno/a" pela "Ficha do Aluno", 86 linhas ficaram "Sem nome": `notion_save_source` zerava o cursor, mas
  `notion_ingest` pula a linha cuja data de edição no Notion não mudou. `130_notion_remap.sql`: ao mudar banco, colunas ou "trazer a
  partir de", `notion_pages.last_edited` vira null (relê tudo; aula já ligada não é regravada). Conserto único: linhas "sem aluno"
  relidas (cursor zerado).
- Staging e produção (2026-11-09, versão 20261109204102, pedido da autora "pode publicar os ajustes"); `notion-sync` v6 no Staging e
  v2 na produção (sugestão da relação). Teste local `tests/aulas-presenca/test_130.sql` 6/6; peças do Notion 13/13.
- Mesmo PR: "Aulas registradas" mostra só até hoje; as próximas (229 criadas pelo Google Agenda, eventos repetidos até fev/2027)
  ficam atrás do botão "Mostrar as próximas (N)" e continuam no Calendário. Painel da professora 799/799.

## 131 -- Notion: "Descartar" vale para sempre (2026-11-09)

- Achado na releitura completa pedida pela autora: a única linha descartada voltou para "Para aprovar" (descartar só marcava o
  estado; qualquer releitura ou edição no Notion recalculava). `131_notion_discard_sticks.sql`: coluna `notion_pages.discarded_at`
  (ADD COLUMN), `notion_approve(.., false)` grava, `_notion_apply` respeita. A linha que já tinha voltado não dá para identificar:
  a autora descarta de novo.
- Staging e produção (2026-11-09, produção versão 20261109230551, "pode publicar"). Teste local `tests/aulas-presenca/test_131.sql` 5/5.
- Mesmo PR: Aulas (Alunos, Turmas, Nova aula, Aulas registradas) em caixas do Design System iguais à do Notion
  (`shared/aulas-painel.css`, HTML em `shared/admin-class-logs.js`); prévia aprovada pela autora. Painel da professora 805/805.

## 132 -- Notion: ex-aluna no histórico, linha ligada à mão; Banco arquiva ex-aluna (2026-11-10)

- Pedidos da autora: (1) ligar a Carmen (ex-aluna) só para o histórico; (2) linha "Sem nome" (ex.: "Pitch - Maximiliane Winter")
  não tinha botão; (3) arquivar a Carmen no Banco dava "new row violates row-level security policy" (a checagem exigia vínculo
  ativo da conta ligada em todo UPDATE).
- `132_notion_former_and_manual.sql`: ALTER POLICY de `review_bank_students` (arquivado aceita conta que já teve vínculo);
  `notion_name_links.history_only` + RPC `notion_link_former` (aula entra no histórico, sem aviso no Mural: `app.mural_skip`);
  colunas `notion_pages.manual_*` + RPC `notion_assign_page` (liga só a linha) e `notion_discard` (descarta para sempre);
  `notion_former_students` (grupo "Ex-alunos (só para o histórico)"). Teste local `tests/aulas-presenca/test_132.sql` 12/12.
- Staging e produção (2026-11-10, produção versão 20261110132227). Tela no PR das propostas 4 e 6.
- Propostas 4 e 6 da auditoria (mesmo PR): Aulas registradas com busca, blocos por mês e "mostrar mais" de 20 em 20; link de
  agenda da professora em caixa do Design System (o do aluno fica como estava); apagar aula com `PainelUI.confirmar`; o bloco
  antigo "Revisar do Notion" (importação de 15/10, 0 aulas pendentes na produção) saiu, com as chaves `panel.classLog.review.*`.

## 133 -- Ex-alunas sem linha de vínculo (Notion, Google Agenda, Banco) (2026-11-10)

- Pedido da autora: "O nome da Carmen não aparece" (grupo "Ex-alunos" do Notion) e "no Google Agenda também não consigo marcar as
  aulas de ex-alunos". Causa: a 132 só reconhecia ex-aluna por uma linha em `teacher_students`; o vínculo da Carmen foi APAGADO
  (sem linha nenhuma), então ela não aparecia, e arquivar no Banco continuava barrado pela RLS.
- `133_former_students_history.sql`: `_teacher_had_student` (interna) = vínculo em qualquer situação OU aluno do Banco ligado à
  conta OU aula registrada com ela, no idioma. Usada em `notion_former_students`, `notion_link_former`, `notion_assign_page` e
  `_notion_apply`. RLS do Banco (arquivado): vínculo em qualquer situação OU aula registrada (por extenso, sem a função).
  Google Agenda: `history_only` em `google_calendar_rules`/`google_calendar_events`, ação `former` em `google_calendar_resolve`
  (com "lembrar" vira regra; o laço da regra agora também reavalia eventos `no_account`), `_gcal_apply`/`_gcal_apply_target`
  gravam a aula sem aviso no Mural. Teste local `tests/aulas-presenca/test_133.sql` 12/12 (117, 128, 130, 131, 132 sem mudança).
- Staging e produção (2026-11-10, produção versão 20261110170116). Conferido na produção: "Carmen Margallo · francês" na lista.
- Tela (mesmo PR): grupo "Ex-alunos (só para o histórico)" no seletor do Google Agenda. Propostas 3 ("Para quem": Alunos +
  Turmas numa caixa, fechada com os nomes quando já há alguém escolhido) e 5 (Nova aula com Tópico e Lição de casa lado a lado;
  Observações e Notas em "Mais campos").

## 134 -- Google Agenda: "Lembrar" pelo e-mail vale também pelo nome do evento (2026-11-11)

- Pedido da autora: "faça o Lembrar de um nome de aluno valer para os dois" (e-mail e nome). Caso real: Jakob com 28 eventos
  com o e-mail dele e 3 só com "Jakob" no título; antes eram dois cliques.
- `134_gcal_remember_email_and_title.sql` (só `google_calendar_resolve`): com "Lembrar" num evento com convidado, cria a regra do
  e-mail e também a do título, se o título for só daquela pessoa (nenhum evento com o mesmo título tem outro convidado, não é
  "agendamento", não há regra de título ativa). "Aulas de francês" com convidados diferentes continua sem regra de título.
  "Trazer de volta" desliga as duas. Teste local `tests/aulas-presenca/test_134.sql` 6/6 (117 e 133 sem mudança).
- Staging e produção (2026-11-11, produção versão 20261111123948). Sem mudança de tela.

## 138 -- Aulas de ex-alunos sem conta, ligadas ao aluno do Banco (2026-11-16/19)

- Pedido da autora: "sim, faça as aulas ligadas ao aluno do Banco" (Jakob, português, só no Banco, arquivado, 31 eventos no Google;
  Enzo precisa ser cadastrado no Banco e arquivado). Ex-aluno sem conta = aluno do Banco arquivado, sem conta e sem turma.
- `138_bank_former_lessons.sql` (aplicada como `135a_class_logs_bank_target_check` + `135_bank_former_lessons`: o número 135 já
  era de outra conversa, `135_agent_turma_cards_and_absences`): `teacher_class_logs.bank_student_id`; checagem
  `teacher_class_logs_target_check` com o 3º caso (DROP + ADD; o MCP aplicou a DROP sem travar); RLS das aulas aceita ex-aluno
  com conta (vínculo em qualquer situação ou ligado no Banco; antes editar aula da Carmen era barrado) e ex-aluno sem conta;
  Google: ação `former_bank` (regra `bank_student` + `history_only`), `_gcal_*` gravam a aula ligada ao Banco, sem Mural; trigger do
  Mural ignora aula sem aluno e sem turma; link de agenda mostra o nome do Banco. Teste `tests/aulas-presenca/test_138.sql` 9/9.
- Staging (2026-11-16) e produção (2026-11-19, versões 20261119155300 e 20261119155636; 1024 aulas, nenhuma mudou).
- Tela (branch, aguarda "pode publicar"): grupo "Ex-alunos sem conta (só para o histórico)" no Google Agenda; Aulas registradas e
  Calendário mostram as aulas de ex-alunos (com e sem conta) com o nome e "(ex-aluno)". Playwright do painel 895/895.

## 159_earned_badges_private_read (2026-11-28; revisão diária P-023, decisão da autora)
- Conquistas (`earned_badges`) seguem a privacidade do perfil: lê a própria conta, qualquer conta se o perfil é público, ou quem tem
  acesso total à conta privada (`_profile_full_access`: admin, amiga aceita, professora/aluno com vínculo ativo). Turma sem amizade não
  entra (autora). Função nova `_earned_badges_visible` (security definer, `search_path` fixo, sem anon); `alter policy`, sem DROP.
- Teste local `tests/perfil-privado/test_159.sql` 15/15 (no `run.sh`, aplicada duas vezes). Staging `20261128173856` (prova com contas
  de teste desfeita no fim: estranha 0 da privada e 1 da pública, amiga 2, Atividade dos amigos 2, dona 2; zero resíduo). Produção
  `20261128173955`: 305 conquistas, md5 `987f426dcfeb6400e1e8fbea3c55224a` igual antes e depois; as 21 contas com conquistas são públicas
  (nada mudou para ninguém hoje; contas novas nascem privadas desde a 136). Desfazer: `alter policy earned_badges_public_read on
  public.earned_badges using (true);`. Plano: `docs/privacidade-conquistas-plano.md`.

## 165_badge_grants_private_read (2026-11-30; revisão diária P-050, autorizado pela autora: "do mesmo jeito do P-023")
- Selos dados à mão (`badge_grants`) seguem a privacidade do perfil, com a MESMA função da 159 (`_earned_badges_visible`): própria conta,
  perfil público, admin, amiga aceita, professora/aluno com vínculo ativo. A conquista em destaque (`profiles.featured_badge_id`) continua
  para todos. Tela junto: perfil privado visto por estranho mostra só a em destaque (`shared/public-profile.js`).
- Teste local `tests/perfil-privado/test_165.sql` 11/11 (no `run.sh`, aplicada duas vezes; o vínculo com a professora dá sozinho o selo
  dela, trigger da 077). Staging `20261130215434` (prova desfeita no fim: estranha 0 da privada e 1 da pública, em destaque visível,
  amiga 2, dona 2; zero resíduo). Produção `20261130215456`: 16 selos, md5 `8285a9acf678d25475a8754cbd6a1c84` igual antes e depois;
  nenhuma conta privada tinha selo dado à mão. Desfazer: `alter policy badge_grants_public_read on public.badge_grants using (true);`.

## 173_alunos_cadastro (cadastro de alunos na aba Alunos, 2026-12-09)

- Era 171 na branch; renumerada porque 171 e 172 já eram de outras conversas.
- Staging `20261209212958`, produção `20261209213040` (autorizada pela autora, "pode aplicar"). Antes de aplicar: `accept_invite_code` e
  `teacher_invite_link` conferidos iguais nos dois projetos (md5) e iguais à base da 173.
- Conferido depois: coluna `teacher_invite_codes.bank_student_id`, índices `..._one_live_general` e `..._one_live_card` (o antigo saiu),
  4 funções novas, `teacher_roster` fechada para anon e `_teacher_reread_waiting` fechada para authenticated; 3 links gerais vivos seguem valendo.
- Teste local `tests/aulas-presenca/run.sh` (test_173) 10/10. Telas ainda na branch `claude/fervent-noether-9f1ya7` (não publicadas).

## 176_gcal_same_event_two_calendars (mesmo evento do Google em duas agendas, 2026-12-10)

- Achado com a autora: o convite para o e-mail do aluno põe o mesmo evento (mesmo `event_id`) também na agenda pessoal dela; as duas
  agendas eram lidas e cada cópia virava uma aula (14 eventos em 2 agendas; 2 aulas repetidas: Micho e Vincent, 04/12).
- Conserto: `_gcal_materialize` devolve a aula da outra cópia do mesmo evento (não cria outra, não mexe nela). Base conferida igual à 138 na produção.
- Staging (`20261210024408`) e produção (`20261210024411`) em 2026-12-10 (autorizada: "pode consertar e apagar as duas aulas repetidas"; versões anotadas pela P-121). No Staging há mais duas 176 de outras conversas (`176_merge_review_bank_decision_note`, `176_my_class_links_active_link`). Teste local `test_176` 6/6 (sem o conserto o teste quebra
  com duas aulas); 117 45/45, 133 12/12, 134 6/6, 138 9/9, 173 10/10.
- Limpeza autorizada na produção: apagadas as cópias vazias (sem presença, assunto, anotação, dever, linha do Notion nem post do Mural) das aulas de 04/12 do
  Micho e do Vincent; ficaram as originais (a do Vincent tem assunto, presença e post). Depois, as duas cópias do Google relidas: continuam ligadas à aula que ficou;
  0 eventos com aula dupla.

## 177_reminder_last_class_past ("Última aula registrada" do lembrete, 2026-12-10)

- Substitui só `_reminder_check` (cópia fiel da 175, que já libera o Português): a última aula passa a ser a que já aconteceu
  (a sincronização do Google Agenda grava as futuras, e a janela mostrava 08/03/2027) e, em turma, só do dia da entrada da aluna.
- Antes de aplicar: corpo da função igual ao da 175 nos dois projetos (md5 `4706467ab79cd3e0536ad153647195d4`). 174 e 176 já tinham dono.
- Staging `20261210025148`, produção `20261210113315` (prévia aprovada pela autora). Conferido: função fechada para anon e authenticated,
  regra `no_cards` mantida, datas iguais às da prévia, `teacher_reminders` com 0 linhas antes e depois. Teste `tests/central-de-controle/test_177.sql` 9/9.

## 178_ficha_aulas_banco_e_feitas (P-109 e P-110 da revisão diária, 2026-12-10)

- Substitui `teacher_student_classes_summary` (cópia fiel da 171, md5 do corpo igual ao da produção antes) e `_reminder_check` (cópia da 177).
- P-109: aula de ficha do Banco (138: sem aluno e sem turma) entra na ficha e na última aula do lembrete quando a ficha é da mesma
  professora, do mesmo idioma e ligada à aluna. P-110: "Aulas feitas" conta só Presente ou sem presença marcada.
- Staging `20261210113524` (md5 dos corpos `0d72cccd...` e `162a1f57...` iguais ao arquivo). Produção `20261212052449` (2026-12-12, prévia aprovada pela autora); antes de aplicar, corpos da 171 e da 177 conferidos iguais na produção; depois, md5 dos corpos iguais ao arquivo, anon sem acesso, "Aulas feitas" e última aula iguais à prévia (só +1 de quem teve aula em 10 e 11/12), `teacher_reminders` com 0 linhas.
- Teste `tests/ficha-aluno/test_178.sql` 10/10 (e a 171 continua 14/14).

## 180_gcal_copy_takes_over (P-116 da revisão diária, 2026-12-10)

- Problema (sobre a 176): a aula ficava presa à cópia do evento lida primeiro; se a professora deixasse de ler a agenda dessa cópia, a remarcação
  deixava a aula com dia e hora antigos e o cancelamento virava "ignorado" sem aviso.
- Conserto: `_gcal_source_active`; `_gcal_materialize` deixa a cópia de uma agenda ainda lida assumir a aula (troca `google_event_ref`, acerta dia e
  hora); `_gcal_apply` (= a da 138, conferida igual no Staging e na produção sem comentários, + o trecho 180) faz o cancelamento olhar as outras cópias.
- Conferido na produção (só leitura): as 14 cópias repetidas estão nas duas agendas da autora, as duas lidas; 1 aula ligada em cada.
- Teste local `test_176` 11/11 (sem a 180 as 3 verificações novas falham); 117 45/45, 133 12/12, 134 6/6, 138 9/9, 173 10/10.
- Staging (`20261210133825`) e produção (`20261210180046`) em 2026-12-10 (produção autorizada pela autora: "pode aplicar a 180 na produção"); depois, 0 eventos com aula dupla.

## 181_alunos_cadastro_revisao (P-120, P-128, P-131 da revisão diária, 2026-12-10)

- Base conferida igual no arquivo, no Staging e na produção (funções da 173 e da 180, comparação sem comentários).
- P-120: trava por evento (`pg_advisory_xact_lock`) no `_gcal_materialize`: duas leituras ao mesmo tempo (rotina + "Sincronizar agora") criam uma aula
  só. Teste de concorrência real com duas conexões (`tests/aulas-presenca/concorrencia_181/run.sh`): sem a trava 2 aulas, com a trava 1.
- P-128: `teacher_invite_codes.used_by`/`used_at`; `accept_invite_code` devolve `card_conflict`; `teacher_roster` devolve `invite_conflict` (nome e data) e a
  aba Alunos mostra o aviso na ficha ("use Juntar em um só… em Possíveis duplicados").
- P-131: `teacher_card_invite_link`, `teacher_roster` e `teacher_refresh_waiting` exigem também `has_permission('review_bank')` (a autora tem: papel teacher).
- Teste local `test_181` 4/4; 117 45/45, 133 12/12, 134 6/6, 138 9/9, 173 10/10, 176 11/11.
- Staging e produção em 2026-12-10 (produção autorizada pela autora: "pode aplicar a 181 e publicar"; base conferida igual antes de aplicar).

## 174_gcal_list_drop_removed (agenda apagada no Google continuava na lista, 2026-12-09/10; opção B da autora)

- Problema: `gcal_save_calendars` (117) só acrescentava e renomeava; a agenda "Aulas · Prof. Brune", apagada pela autora no Google, seguia na lista.
- Conserto: depois de gravar a lista nova, sai da lista a agenda DESMARCADA (`enabled = false`) que não veio do Google. Marcada fica (a leitura
  avisa do erro); lista vazia não tira nada; eventos e aulas não mudam; vale também na reconexão (`gcal_save_connection`). Não mexe na regra da 180
  (que olha só agendas lidas, ou seja, marcadas).
- Staging `20261209230102` (2026-12-09); produção `20261210031510` (2026-12-10, ok da autora; função conferida igual à da 117 antes de aplicar).
- Teste `tests/google-agenda-lista/teste_staging.sql` (transação desfeita), igual nos dois: lista vazia não tira nada, desmarcada sumida sai, marcada
  fica, nova entra, outra conta intacta, conta comum sem permissão. Conferido com a autora: depois de "Atualizar lista de agendas", só ficaram as 2 agendas reais.
- PR #642. Registro também em `docs/historico/36-auditoria-seguranca-2026-11.md`.

## 182_gcal_delete_cancelled_lesson ("Apagar a aula" de evento cancelado no Google, 2026-12-10)

- Caso da Rachel (20/11 feriado e 27/11 remarcada): o site nunca apagava a aula de evento cancelado; em "Para conferir" só havia "Manter a aula" e
  "Soltar do Google". As duas aulas (vazias) foram apagadas com autorização da autora em 2026-12-10.
- `google_calendar_delete_lesson(evento, confirmado)`: só a dona; só evento cancelado; acha a aula pela cópia do evento ou pela outra cópia (176/180);
  aula com algo registrado ou ligada ao Notion só com confirmação (a linha do Notion fica descartada, para a sincronização não recriar a aula); o aviso do
  Mural some sozinho; o evento sai de "Para conferir".
- Teste local `test_182` 10/10. Staging `20261210204843`; produção em 2026-12-14 pela autora no SQL Editor (`docs/rollout-sql/2026-12-14-182-e-limpeza-aulas.sql`,
  autorizado; o pedido de aprovação da ferramenta expirava). Conferido: função existe e `anon` não executa.
- Mesmo arquivo (autorizado: "se são aulas vazias porque o evento foi removido da agenda, pode apagar"): apagadas as 10 aulas vazias soltas de eventos
  cancelados (Rachel 30/10; Turma Jeanne D'Arc 02/11; Evan 02/11 e 20/11; Marconi 06/11 e 02/12; Catharina 10/11 e 24/11; Francielly 20/11; Bea 24/11),
  conferindo de novo no DELETE que estavam vazias; a da Bea de 17/11 (com algo registrado) ficou.
- Rachel 10/12 (duas aulas no mesmo dia; a autora apagou no Notion a linha vazia "Aula 11 -"): a linha ficou descartada, a aula vazia que vinha do Google
  saiu e a aula da "Leçon 3" (com presença) passou a ser a ligada ao evento do Google.

## 183_alunos_conflito_e_gcal_ordem (revisão diária de 2026-12-14: P-140, P-141, P-149)

- P-140: o aviso "convite aceito por X, que já tem outra ficha" (181) aparecia também depois de uma ligação certa seguida de "Desvincular".
  `teacher_roster` agora só devolve `invite_conflict` se quem usou o link está ligado a OUTRA ficha da mesma professora e idioma, e manda
  junto essa ficha (`other_id`, `other_name`).
- P-141: na aba Alunos > Ainda sem conta, o aviso diz qual é a outra ficha e tem "Juntar com “...”" (`merge_review_bank_students`, 145: a
  ficha sem conta passa para a ficha com a conta, nada se perde) e "Não é a mesma pessoa" (RPC nova `teacher_invite_conflict_dismiss`, só a
  dona da ficha com a permissão do Banco; esquece quem usou o link).
- P-149: `gcal_ingest` percorre os eventos na ordem do id (a trava por evento da 181 dura o lote todo; mesma ordem = sem travamento mútuo
  entre a rotina e o "Sincronizar agora").
- Base conferida igual (hash sem comentários) no arquivo (120 e 181), no Staging e na produção antes de aplicar; depois, igual nos três.
- Teste local `test_183` 7/7; `tests/aulas-presenca/run.sh` inteiro sem falhas (e agora termina com erro se houver "FALHOU": P-153).
- Staging `20261215182939`; produção `20261215183016` (2026-12-15, autorizada: "Pode fazer" e "Pode consertar"). Nenhum dado muda.

## 184_gcal_ordem_juntar_aulas_apagar (revisão diária de 2026-12-16: P-174, P-175, P-161, P-162)

- P-174: `gcal_retry_waiting` relê os eventos na ordem do id (como o `gcal_ingest` da 183); a Edge Function `google-calendar` passa a
  conferir o retorno da releitura (erro vai para `gcal_set_error` e para a resposta). A função só muda na produção com novo deploy (pendente).
- P-175: `merge_review_bank_students` leva as aulas guardadas da ficha que sai (`teacher_class_logs.bank_student_id`, ligação restrict da 138)
  para a ficha que fica; antes o "Juntar" falhava com erro de chave. Ensaio e retorno contam `lessons_moved`. A tela mostra o motivo quando
  o juntar falha e relê o Google Agenda e o Notion depois de juntar (`teacher_refresh_waiting`).
- P-161: "Apagar a aula" recusa (`other_copy_active`) se o mesmo evento continua em outra agenda que o site lê.
- P-162: comentário de aluna no aviso da aula no Mural pede confirmação (a pergunta diz quantos); ao apagar, o aviso sai junto com os comentários.
- Base conferida igual (hash sem comentários) no arquivo (118, 176, 182), no Staging e na produção. Teste local `test_184` 8/8 (o caso do
  P-175 reproduz o erro real sem a 184); `run.sh` inteiro sem falhas. Staging `20261217134039`, igual ao banco local depois de aplicar.
  Produção: autorizada em 2026-12-17 ("Pode fazer tudo"), mas o pedido de aprovação da ferramenta expirou (duas tentativas, nada aplicado,
  conferido por hash); aplicada pela autora no SQL Editor em 2026-12-17 com `docs/rollout-sql/2026-12-17-184-e-aviso-62.sql` (sem linha em
  `schema_migrations`, como toda migration pelo SQL Editor). Conferido depois: as 3 funções com o mesmo hash do Staging e do banco local,
  `anon` sem acesso, e o aviso 62 do Mural apagado (sem comentários).
- `google-calendar` **v8** na produção e v11 no Staging (2026-12-17): shim fixado no commit `2bea2fb0` (merge do PR #713); voltar atrás = v7
  (arquivos inteiros do commit `9d300f9f`). Sem login responde 401 e o callback sem state 400, como antes.
- P-163 (conferido na produção em 2026-12-17, só leitura): a linha 643 do Notion é a "Aula 11 -" (página apagada no Notion em 10/12) e está
  descartada; a aula 1222 ("Leçon 3", com presença) continua ligada à linha 644 e ao evento 3325 do Google; a 731 não existe mais.
  Sobrou o aviso 62 do Mural, da aula 731 (sem comentários, escondido porque a aula não existe); a 1222 tem o próprio aviso. Com a 184,
  apagar uma aula leva o aviso junto.


## 186_daily_goal_days (aba Metas, "Minha jornada de aprendizado": registro do dia e semana 7/7 por curso, 2026-12-24)

- Plano v3 aprovado pela autora em 2026-12-23: `docs/metas-jornada-plano.md` (seções 3, 7, 12 e 13). Arquivo `shared/supabase_migrations/186_daily_goal_days.sql`
  (md5 `013b23f5e72ae32e647ab9ae4da09fab`, igual ao testado no Postgres local); desfazer: `186_daily_goal_days_rollback.sql` (tem DROP: SQL Editor; NÃO aplicado).
- Cria `daily_goal_days` e `goal_week_celebrations` (RLS ligada, só leitura das próprias linhas, ninguém grava direto) e as funções
  `record_daily_goal` e `claim_goal_week` (`security definer`, `search_path = public, pg_temp`, só `authenticated`; `anon` não executa).
- **Staging**: autorizada pela autora em 2026-12-24 ("exclusivamente no ambiente Staging"); aplicada pelo MCP, versão `20261224023724`.
  Antes: a última era a 185 e nenhum objeto com esses nomes existia (79 tabelas, 337 funções); depois: 81 e 339.
  Testes no Staging: `test_daily_goal.sql` 15/15 (versão que termina com RAISE, nada gravado; a 1ª rodada deu 14/15 por erro DO TESTE:
  o B7 limpava só `request.jwt.claim.sub`, e o `auth.uid()` do Supabase também lê `request.jwt.claims`; teste corrigido, local e Staging 15/15);
  `idor_staging.sql` `IDOR_OK passou=98` (eram 90; +8 das 2 tabelas novas); `staging_concorrencia.js` (novo, R1 a R13 pela internet,
  dois logins da mesma conta) 11/11 testes, 10 rodadas cada; `get_advisors`: só o aviso esperado de função `security definer` executável
  por `authenticated` (mesmo caso de outras 160 funções), nada de desempenho. Contas `zz-metas-a|b@example.invalid` criadas por SQL (só o hash
  da senha foi ao banco) e apagadas no fim: 0 contas, 0 linhas nas 2 tabelas.
- **Comparação produção x Staging** (2026-12-24, autorizada, só leitura): sem objetos da 186 na produção; `auth.uid()`, fuso (UTC), tempo-limite (8 s),
  as outras 88 regras de acesso e as regras padrão de TABELAS iguais. Diferença: na produção, função nova do `postgres` nasce com execução para
  `anon`, `authenticated` e `service_role` (no Staging, só o dono). A 186 já tirava `anon`; a `service_role` ficaria com execução só na produção.
- **Arquivo mudado DEPOIS do Staging** (decisão da dona, 2026-12-24, "igualar ao Staging"): o `revoke` das 2 funções passou a tirar também
  `service_role`. Novo md5 `74500b9d136dc46b3f783d8d11128579` (o do Staging foi `013b23f5…`); desfazer `d4ea57ed92b550b2349730143666b8ac` (só um
  comentário a mais: o DROP já leva as permissões). No Staging a linha nova não muda nada (lá a `service_role` já não tinha execução; lido ao vivo:
  `{postgres=X/postgres,authenticated=X/postgres}`), então o Staging NÃO foi reaplicado. Guarda nova: `tests/metas-jornada/test_permissoes_local.sh`
  (imita a regra padrão de cada banco e compara com o lido no Staging: 2/2; com o arquivo antigo, 1/2, acusa a produção) e o B7b de
  `test_daily_goal.sql` confere `service_role` sem execução (arquivo novo 15/15; antigo com a regra da produção 14/15).
- **Auditoria antes da produção** (2026-12-24, autorizada, só leitura): Staging igual ao arquivo novo (código das 2 funções por hash, colunas, limites,
  regras e permissões); na produção nenhum objeto com esses nomes; 187 e 188 (outra conversa) já aplicadas e sem relação com a 186.
- **Produção**: aplicada em 2026-12-24 pelo MCP com autorização da autora, versão `20261224233146` (entrou depois da 187 e da 188). Arquivo de md5
  `74500b9d136dc46b3f783d8d11128579`, com `set lock_timeout = '5s'` antes e `reset lock_timeout` depois (só no envio, não estão no arquivo).
  Conferido depois, com a mesma consulta nos dois bancos: 2 tabelas com RLS, 11 colunas, 9 limites e chaves, 2 regras e 2 funções iguais ao Staging;
  `anon` sem nada (leitura recusada também pela internet), `authenticated` só lê as próprias linhas e usa as funções, `service_role` sem execução.
  O resto não mudou: 346 funções, 88 regras e 79 tabelas iguais por hash antes e depois. Tabelas vazias. Não testado: gravar uma meta na produção
  (criaria dado em conta real; testado no Staging). Rollback não executado.

## 188_juntar_aula_da_conta_reler_erro (revisão diária de 2026-12-18: P-183, P-184, P-185, P-186; P-163 conferido de novo)

Número 188 porque outras conversas já gravaram `185_bank_brought_progress` (main), `186_daily_goal_days` (Staging) e `187_aula_trocar_aluno_e_nomes_ligados`
(main; nenhuma função em comum com esta). No Staging ficou gravada como `187_juntar_aula_da_conta_reler_erro`.
- P-183: no "Juntar fichas", se a ficha que fica tem conta (ou ganha a da que sai), as aulas guardadas (`bank_student_id`, 138) das duas
  fichas passam a ser da conta (`student_id`, `bank_student_id` nulo). Antes ficavam travadas: a regra de acesso da 138 só deixa a
  professora editar aula guardada de ficha arquivada e sem conta. Na produção, 0 aulas já estavam nesse estado (conferido em 2026-12-24,
  só leitura): nada a consertar nos dados. Não coberto: ficha que fica ligada só a uma TURMA continua com a aula guardada (mesma trava).
- P-184: `google_calendar_delete_lesson` devolve `has_content`; a tela usa `panel.gcal.deleteLessonOnlyComments` quando só há comentário
  no aviso do Mural (sem falar em "assunto, presença...").
- P-185: `teacher_refresh_waiting` devolve `{error:'reread_failed', parts:[google|notion]}` quando a releitura falha
  (`_teacher_reread_waiting_report`); `_teacher_reread_waiting` continua sem retorno (aceite do convite). Tela: "Salvar" da ficha avisa
  `students.roster.err.refreshSave`; Juntar e Ligar já mostravam o aviso.
- P-186: `tests/aulas-presenca/test_184.sql` ganhou a ordem real da releitura e "apagar não mexe no aviso de outra aula";
  `test_188.sql` traz "aula levada pelo Juntar continua editável" (como professora logada, com a regra de acesso).
- P-163 (2026-12-24, só leitura): linha 643 do Notion = "Aula 11 -", descartada, sem aula; aula 1222 ("Aula 11 - Leçon 3", 10/12)
  ligada à linha 644 e ao evento 3325; a 731 não existe.
- Bases conferidas por hash (local = Staging = produção) em 2026-12-24: `merge_review_bank_students` e55f159f…,
  `google_calendar_delete_lesson` c7125330…, `teacher_refresh_waiting` 9fe7d81d…, `_teacher_reread_waiting` 35e7153c…;
  depois da 188: 3e7f4f87…, aaa9fbb8…, d3a05786…, 13cdf14b… e `_teacher_reread_waiting_report` 9f676f51….
- Testes: `tests/aulas-presenca/run.sh` tudo ok (188: 6/6; 184: 10/10 antes e depois da 188); painel-professora 949/949 (antes do
  renúmero); painel-alunos (cadastro) 115/115; i18n-painel 185/185 e 21/21.
- Aplicada pelo conector (autorizada pela autora em 2026-12-24) no Staging (`20261224195321`, gravada como `187_juntar_aula_da_conta_reler_erro`)
  e na produção (`20261224195537`); os 5 códigos conferidos nos dois, `anon` sem acesso. Aulas no estado do P-183 na produção antes de aplicar: 0.

## 189_aula_guardada_ficha_ativa (revisão diária de 2026-12-29: P-234 e P-235)

- P-234: a regra de acesso de `teacher_class_logs` (138) só deixava editar aula guardada (sem conta e sem turma, só com
  `bank_student_id`) de ficha ARQUIVADA. Depois de "Juntar" uma ficha arquivada com aulas numa ficha ativa sem conta (sugestão padrão
  da tela de repetidos), as aulas travavam. Agora vale qualquer ficha da professora sem conta, arquivada ou ativa (só sai o
  `b.status = 'arquivado'`). Também cobre a ficha ligada a turma. Ficha com conta continua recusada (a aula é da conta, 188).
  Na produção (2026-12-29, só leitura): as 125 aulas guardadas são de fichas arquivadas sem conta; nada travado, nenhum dado muda.
- P-235: o aviso de releitura que falhou ao salvar a ficha agora diz "Abra a ficha de novo e clique em Salvar para tentar" (pt-BR e en).
- Base conferida: regra igual (hash `9a499f0b…` no `with_check`) no Staging e na produção; depois da 189: `a3a70548…` (local = Staging).
- Testes: `test_189` 4/4 (antes da 189: 2/4, reproduz o erro `violates row-level security policy`); `test_138` ajustado de propósito
  (o caso "aula de aluno do Banco ativo barrada" vale só até a 189); `tests/aulas-presenca/run.sh` tudo ok; painel-alunos 115/115.
- Staging: `20261230001945`. Produção: `20261230002137` (2026-12-30, autorizada; regra conferida igual ao Staging, 125 aulas guardadas antes e depois).
