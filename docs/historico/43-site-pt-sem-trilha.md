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
