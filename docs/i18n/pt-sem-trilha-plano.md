# Site `/pt` sem trilha: auditoria e plano (2026-11-29)

Status: **Etapas 1 e 2 feitas em 2026-11-30 (branch `claude/wizardly-planck-xevr7n`, sem PR; registro em `docs/historico/43-site-pt-sem-trilha.md`)**. Etapa 4 aprovada para todos os sites; código e migration 167 prontos em 2026-12-03, NÃO aplicada. Etapa 5 feita por outra conversa (PR #599, migration 166). Cor do /pt: prévias de verde aguardando a escolha da dona. Nada de código mudou, nada foi aplicado ou publicado.
Base: código da `main` (commit `7a2572d`), consultas só de leitura na produção (2026-11-29) e os documentos
`docs/i18n/auditoria-app-portugues.md`, `docs/i18n/e6-minimo-servidor-pt.md`, `docs/banco-revisao-auditoria.md`,
`docs/banco-revisao-proposta-v2.md`, `docs/historico/18-rotina-automatica-banco.md`.

Objetivo: abrir `/pt` (curso `portugues@en`, site só em inglês) **sem nenhuma aula na trilha**, para os alunos de português
que hoje estudam pelo artifact "Banco de Revisão" passarem a estudar no site, sem perder o progresso.

## 1. Estado real (conferido)

| O quê | Valor | Observação |
|---|---|---|
| Alunos de português no Banco | 17 ativos, 2 arquivados | Todos com `reference_language='en'` |
| Contas vinculadas | 0 | Nenhum aluno de português tem conta no site |
| "Atualizar automaticamente" (`agent_managed`) | **0 de 17** | Certo: em 2026-11-09 a dona decidiu que o português fica no artifact (histórico 18). Clare, Jordan, Justin, Maxi e Taryn foram desligados nesse dia |
| Itens | 1217 aprovados, 232 pendentes, 4 cortados | Todos com `level` e `due_date` (vieram da importação de 2026-10-14); 91 com `last_review_date`; 0 com `fsrs`; 0 com cartão |
| Vínculos `teacher_students` em `portugues` | 2 ativos (criados em 2026-09-20 e 21) | Provavelmente contas de teste: conferir com a dona |
| Blocos `portugues*` em `progress.data` | 0 | Ninguém estudou português no site ainda |
| Modelos de aviso de `portugues` ativos | 23 | A 106 já foi ativada |
| Servidor mínimo (105b), sino (108), `notification-cron` com `portugues` | Na produção | E6 mínima feita |
| Pasta `pt/` | Não existe | `teste-de-nivelamento-pt/` existe, sem relação |

## 2. Auditoria: o que falta para abrir `/pt` sem trilha

Tamanho: P = pequeno, M = médio, G = grande.

### 2.1 Já funciona (vem de graça do código comum)
- **Revisão, cartões da professora e faixa "N cartões da sua professora para hoje"**: tudo em `shared/`
  (`shared/core/revisao-decks.js:211-362`, `shared/teacher-panel.js:359-379`). Carrega por `APP_KEY`, sem depender de unidade.
- **Cartões do Banco para português**: `rbBuildCard` (`shared/review-bank-model.js:120-146`) já põe a pergunta em `en` e a resposta em `pt`.
  Só o mandarim é barrado em "Gerar cartões" (pinyin).
- **Correção do digitado** ("quase" sem acento ou com uma letra trocada): `shared/review-answer-extras.js:34-71`, não depende do idioma.
- **Sequência, perfil, ranking, amigos**: aparecem quando o `pt` estiver com `enabled:true`.
- **Voz do servidor** (`tts-generate`): voz `pt-BR` e regras do português prontas. A versão das regras é a **5**, não a 3
  (`languages/registry.json`, `tts-generate/index.ts:89`).
- **Tela sem internet** (`shared/offline.html`) já tem inglês.

### 2.2 Pronto, mas só liga quando o `pt/` existir
| Item | Onde | O que fazer | Tam. |
|---|---|---|---|
| Teclado de acentos do português (á à â ã ç é ê í ó ô õ ú) | Rascunho em `shared/core/familias/latina-idiomas.js:56-63` (nenhuma página carrega) | Levar para `pt/lang-hooks.js` (`familiaLatina` e `reviewTyped`, como em `fr/lang-hooks.js:100-144`) | P |
| CSS do teclado | Só inline em `fr/index.html:1542-1554` | Mover para um CSS comum (paridade) ou copiar | P |
| Português de Portugal = "Quase" | `shared/core/revisao-cartoes.js:436-444` | `typedAnswerLang:'pt-BR'` no `pt/lang-hooks.js` + carregar `portugues-variantes.js` | P |
| Voz do navegador | `shared/core/voz.js:43, 97` | `ttsLang:'pt-BR'`, `ttsRate:1.0` | P |

### 2.3 Falta construir
| Item | Onde | O que fazer | Tam. |
|---|---|---|---|
| Casca do site (`pt/index.html`) | Não há gerador (a E8 é só plano); `fr/index.html` tem 436 KB | Copiar do fr, sem as abas Trilha, Conjugação e Desafios; Revisão como aba inicial; CSP e anti-moldura | G |
| `pt/app.js`, `pt/content.js`, `pt/lang-hooks.js` | molde `fr/app.js` (697 linhas) | `APP_KEY='portugues'`; 1 nível vazio (`LEVELS[0]` é lido no boot e dá erro se não existir); `UNITS=[]`; missões só de revisão | M |
| Aba inicial é sempre a Trilha | `shared/router.js:88`, `shared/auth.js:180`, HTML | Gancho comum "aba inicial" no contrato dos `LANG_HOOKS` | P |
| Missões e Metas contam lições | `shared/core/app-comum.js:122`, `shared/wizard.js` | No pt: sortear só missões de revisão; esconder Metas e assistente (ver pergunta 4) | M |
| **Trava "site só em inglês"** | `shared/auth.js:58-70`, `shared/i18n/i18n.js:30, 86-93` | Hoje NADA aplica o `siteLanguages`: conta com site em pt-BR abrindo `/pt` veria português e gravaria em `portugues@pt-BR`. Limitar o idioma da página ao `siteLanguages` do curso (código comum, vale para todos os sites) | M |
| Portão sem saída | `index.html:710-711` | Conta com curso desligado fica parada no portão: cair na escolha de curso | P |
| Convite da professora | `shared/teacher-invites.js:26, 79, 280-281` | Não lista o Português e cai no `/fr`. Endereços pelo registro (`folderOf`) | P |
| Faixa de convite pendente | `teacher-invites.js:323-335` (dentro da Trilha) | Mostrar também na Revisão quando não houver Trilha | P |
| T9: link de turma do Mural | `shared/mural.js:20, 811` | Endereços pelo registro (conserta `tests/registro`) | P |
| T8: deck público legado sem idioma | `071_public_deck_hardening.sql` (`public_note_native`) | Migration nova `portugues → 'pt'`, sem DROP, Staging antes (conserta `test_legacy_parity`) | P |
| Editor de campos sem `pt`/`en` | `shared/flashcard-field-editor.js:46-51, 139-144, 985-991` | Opções pelo registro; campo de resposta padrão pelo curso (`en` no pt) | P |
| Manifest e ícones | `shared/app-identity.json` (só fr/zh), `pt/icons/` não existe | Entrada `pt` + `scripts/generate_pwa_assets.py`. **Falta a arte do ícone** (pergunta 6) | P |
| Service worker | molde `fr/service-worker.js` | Cópia com cache próprio | P |
| Publicação | `.github/workflows/deploy-pages.yml` | `pt/service-worker.js` no `sed` do `__BUILD_ID__` e `pt/index.html` na trava de peças | P |
| CSP | `scripts/csp-atualizar.js:21-25` | Entrada `pt/index.html` | P |
| Registro | `languages/registry.json` | `enabled:true` e status do curso `beta`/`publicado` (pergunta 2) | P |
| Testes com fr/zh fixos | `tests/registro`, `tests/paridade-sites/test_idioma_registro.js`, `tests/publicacao`, `tests/csp`, `tests/pwa-cache`, `tests/anti-moldura`, `tests/i18n/test_sem_portugues_en.js` | Acrescentar o pt. O `test_sem_portugues_en` é o mais importante | M |
| E-mails bilíngues do Supabase Auth | `docs/email/supabase/bilingue/` | Prontos; falta a dona colar no painel (ou confirmar que já colou) | P (dona) |

Achado: o campo `modules` do registro não é lido por nenhum código em execução (só pelo teste). Esconder uma aba hoje é não pôr o botão no HTML.

### 2.4 Progresso dos alunos (Peça 2)
- **Nível 1, aula** (nível e próxima data por item): **já está no Banco** desde a importação de 2026-10-14. O que falta:
  1. trazer o que mudou no artifact depois de 14/10 (a importação só insere o que falta, não atualiza nível de item existente);
  2. **levar esse progresso ao cartão do aluno**: hoje o cartão gerado nasce "novo" no FSRS do aluno, sempre (também aconteceu com os alunos de
     francês já migrados). Não existe caminho para isso: `get_my_pending_bank_grades` só leva uma nota (0 a 3), não um estado, e uma nota com
     data antiga sobre um cartão mais novo não respeita "o mais recente vence". Precisa de peça nova (seção 3, Etapa 4).
  - Atenção: `rbItemFsrsFromLevel` não existe; existe `rbItemFsrsCard(item)` (`shared/review-bank-model.js:171-182`), que já converte nível → FSRS.
- **Nível 2, estudo em casa** (caixas no navegador do aluno): não há nada no repositório. Precisa do botão no artifact (outra conversa) e da
  importação no site.

### 2.5 Rotina da madrugada
- A função `review-bank-agent` **não filtra idioma**: aceita `portugues`. O filtro "só francês" está só no texto da tarefa
  (`docs/rotina-banco/tarefa-nova-producao.txt`, linhas 1, 10 e 29-31: pasta de português proibida, cadastro sempre `frances`).
- Para ler cadernos de português: ligar "Atualizar automaticamente" no aluno e reescrever essas linhas da tarefa `trig_01Ta2vz9PGZktySgX5qMxQj9`.
  Sem migration nem deploy. O aluno sai do artifact no mesmo dia (senão as duas rotinas duplicam itens).

## 3. Plano em etapas

**Grátis x Premium: tudo grátis** (Revisão, cartões da professora, teclado, importar progresso, perfil, ranking, amigos).
A voz gerada pelo servidor continua com a cota de hoje (Admin > Planos); os cartões do Banco usam a voz do navegador.

| Etapa | O quê | Produção? |
|---|---|---|
| **1. Código comum** | Trava "só inglês"; aba inicial por site; portão sem saída; convites e Mural pelo registro (T9); faixa de convite fora da Trilha; editor de campos com pt/en; CSS do teclado em arquivo comum. Testes de regressão de fr e zh | Não (vale para fr/zh só depois do merge) |
| **2. Casca `/pt`** | `pt/` (index, app, content vazio, lang-hooks com teclado, regra de Portugal e voz), manifest, ícones, service worker, CSP, publicação, testes. Registro ainda `enabled:false`: testo no navegador local (claro/escuro, celular, conta simulada com cartões da professora) | Não |
| **3. Servidor** | T8 (migration, Staging e depois produção, com sua autorização); conferir os e-mails do Auth | Sim, com autorização |
| **4. Progresso da aula no cartão** | (a) arquivo novo do artifact com o estado atual dos alunos de português e importação que **atualiza** nível/data só se o do artifact for mais novo; (b) "semear" o cartão do aluno: ao carregar, se o cartão do Banco ainda é novo no aluno e o item tem progresso, o cartão nasce com o estado de `rbItemFsrsCard`; se o aluno já estudou, o mais recente vence. Nunca apaga FSRS. RPC nova + cliente comum (vale para todos os sites) | Sim (migration), Staging antes |
| **5. Progresso de casa** | Trecho de código do botão "Export my progress" para você levar à conversa do artifact; no site, "Bring my progress" (aluno) e "Aplicar progresso do aluno" (ficha do Banco), casando por `import_key` ou pergunta|resposta normalizadas; caixa → FSRS só se o cartão ainda não tiver estudo mais recente | Sim, Staging antes |
| **6. Abrir** | `enabled:true` + status do curso; PR e merge só com seu pedido; conferir a publicação e o site no ar | Sim, a seu pedido |
| **7. Virada por aluno** | Aluno cria conta → você vincula no Banco → "Gerar cartões" → o progresso chega → marca "Atualizar automaticamente" → arquiva no artifact no mesmo dia. Texto da tarefa da madrugada passa a aceitar português (cole de novo na tarefa). A rotina antiga ("Recap dos alunos") só desliga depois do último aluno | Sim, por aluno |

Ordem importante: o aluno só é arquivado no artifact **depois** de exportar o progresso de casa (Etapa 5), porque arquivado ele perde o acesso.

## 4. Respostas da dona (2026-11-30)
1. Os alunos de português estão **só no artifact** (decisão de 2026-11-09, histórico 18). Consequência: as fichas de português no Banco do site são
   **cópias velhas** (importação de 14/10; Clare, Jordan, Justin, Maxi e Taryn lidos pela rotina do site até 09/11). Na Etapa 4 a fonte de verdade é o
   artifact: trazer o estado atual dele sem duplicar o que a rotina do site já tinha criado para esses 5.
2. Curso **`beta`** (aparece no portão "I speak English"), com a trilha mostrando **"Em breve"** como o nível A2 do francês
   (`trail.comingSoon`/`trail.levelPreparing`, `shared/core/trilha-licao.js:398-411`).
3. Os 2 vínculos de português de setembro são provavelmente testes da dona. Não mexer.
4. **Metas** (aba do Perfil "Minhas metas": lições por dia e data prevista) escondidas no `/pt` por enquanto. As Missões do dia são outra coisa: ficam, só com
   missões possíveis sem lição.
5. Etapa 4 (o cartão nasce com o progresso da aula): **aprovada para todos os sites** (2026-11-30).
6. Ícone: é o mesmo "B" em todos os sites (fr e zh só mudam o fundo); o `/pt` usa o mesmo.
7. E-mails bilíngues do Supabase Auth: **já colados** pela dona.
8. Primeira tela do `/pt` = **opção A** (dona, 2026-11-30): a própria Trilha, com a faixa da professora no alto e o bloco "Coming soon" embaixo, sem o cartão "Continue de onde parou". Nenhuma peça nova de "aba inicial".
