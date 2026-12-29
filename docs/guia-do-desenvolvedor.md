# Guia do desenvolvedor (vivo)

Objetivo: quem sabe programar consegue assumir o site sozinho. Cresce a cada decisão técnica específica.
Regras de código: `.claude/rules/qualidade-de-codigo.md`. Regras por área: `.claude/rules/`. Histórico: `docs/historico/`.

## Como o site é montado
- Estático (GitHub Pages, publicado a partir da `main`), sem build. `fr/` e `zh/` são apps espelhados (`app.js`); o que é comum mora em
  `shared/` e `shared/core/`; o que muda por idioma entra por `LANG_HOOKS` (`fr/lang-hooks.js`, `zh/lang-hooks.js`).
- Dados: Supabase (banco, Auth, Storage, Edge Functions). Produção `eigjocalzwamisgqilhg`, Staging `ilfjzizjfcmhibkhwber`; sempre Staging antes.

## Currículo e progresso do aluno (ids estáveis)
- Cada palavra, frase e fala do currículo tem uma **chave estável `k`** em `fr/content.js`. O id do cartão (`u{k}`) vem da chave,
  nunca da posição: reordenar, mover e reescrever não troca id. Item sem `k` (zh) segue a regra antiga.
- Mudou o currículo (fundir, aposentar, mover unidade)? Registre em `fr/curriculum-changes.js` (`STUDY_KEY_MERGES`, `STUDY_RETIRED_KEYS`,
  `UNIT_MERGES`, `MODULE_MERGES`) e use os scripts. O teste `tests/curriculo-ids/test_ids_publicados.js` falha se um id já publicado
  sumir sem estar registrado (livro-razão `fr/published_ids.json`).
- Progresso de cartões aposentados fica em `STATE.retiredStudyCards` (volta se o item voltar). `released` mantém na revisão uma palavra
  que o aluno já liberou. Unidade nova inserida atrás do aluno nasce aberta e não concluída (`openUnitsBeforeOpenOnes`).
- Notificações: o `notification-cron` usa um mapa gerado, `STUDY_ITEM_GATE`; regenere com `node scripts/gerar_mapa_cron.js` e publique a
  função (a Edge Function só muda em produção após novo deploy).
- Detalhes e decisões: `docs/historico/21-*`, `22-*`, `docs/i18n/curriculo/04-lacunas-e-propostas-fr.md` seção 2.

## Mapa do currículo em dados (`mapa.json` e `excecoes.json`)
- **Onde fica:** `docs/i18n/curriculo/dados/mapa.json` (A1 e A2 do francês: níveis, módulos e unidades com id estável, `id_funcao`,
  cartões com chave, notas com tipo, confiança e gancho, gramáticas com `versao_gratis_em`) e `dados/excecoes.json` (expressões fixas,
  fórmulas de diálogo, "diálogo como entrada", unidades acima do limite). As contas saem de `fr/scripts/curriculo_mapa.js` (funções puras).
  Divergências com o `08`: `dados/ACHADOS.md`.
- **Como mudar:** o mapa está congelado (decisão 259); mudança só por pedido de mudança aprovado pela dona, com o `auditor-curricular`.
  Edite o json, rode `node fr/scripts/curriculo_mapa.js --conferir` e `--tabela` e cole os números no `08`. Exceção nova só com o OK da dona.
  Regra numérica (limite de palavras, lições, teto de tempo) muda em `REGRAS` no script e no `15`, nunca no json
  (teto da regra 16: 3h55 para todos os módulos, sem exceção, decisão 270). Campo opcional `licao` no cartão: número da lição (1 a 4)
  quando a distribuição está decidida (decisão 274; hoje só "Cumprimentar e se despedir") ou `"pronuncia"` (não conta como palavra).
  Unidade com lições decididas (hoje só "Cumprimentar e se despedir", decisões 313 e 314): `licoes` ({licao, id, titulo}; a Revisão da unidade
  não entra), `momento` em cada nota ({licao, depois_de}) e `exemplos` ({fr, pt-BR}); `conferirLicoesDaUnidade` confere a coerência. As palavras
  de uma nota (vistas nos diálogos, decisões 253 e 274) saem de `palavrasDaNota(nota)` (exemplos com tradução + `palavras` antigo das notas de
  vocabulário): não digite `palavras` em nota que tem exemplos.
- **Como testar:** `node tests/curriculo/test_mapa_totais.js` (totais do `08`, regras 12, 13, 14 e 16, títulos das notas de vocabulário, chaves
  contra `fr/published_ids.json`).
- **O que não fazer:** não digitar total no `08` nem no json; não mudar número do json para o teste passar (registre em `ACHADOS.md`);
  não usar a posição ("M4.2") como id; o json ainda não alimenta o site (`fr/content.js` continua sendo o conteúdo publicado).

## Papel das frases "Na frase" e validador "só palavras vistas" (decisões 226 e 233)
- **Onde fica:** regra do papel em `fr/scripts/curriculo_papel.js` (`frasePodeAparecer(papel, contexto)`: `so_exemplo` só em ficha, Revisão e
  exercício da lição; `essencial` em todo lugar; Ponto de verificação da unidade fechado para `so_exemplo` por escolha conservadora) e papéis
  por chave em `docs/i18n/curriculo/dados/frases_na_frase.json` (começa vazio; marca-se junto com o conteúdo, decisão 227).
  Validador em `fr/scripts/curriculo_palavras_vistas.js` (`palavrasVistasAte`, `validarTexto`), com dados em `dados/palavras_funcionais.json`
  (cada grupo justificado; cartão vence a lista; grupo com `lema` só vale depois do cartão do lema) e `dados/formas_extras.json` (formas
  irregulares e nomes de pessoa). Relatório: `node fr/scripts/curriculo_palavras_vistas.js --relatorio` grava `dados/RELATORIO-palavras-vistas.md`.
- **Como mudar:** contexto novo entra em `CONTEXTOS` do `curriculo_papel.js` (lista única, o validador usa a mesma); onde a nota conta como
  vista é `NOTAS_CONTAM_EM` (hoje só `dialogo`, decisões 225 e 253). Forma irregular que aparece como "incerta": acrescente em `formas_extras.json`.
  Palavra funcional nova: grupo com justificativa. Exceção nova só em `excecoes.json`, com o OK da dona.
- **Como testar:** `node tests/curriculo/test_palavras_vistas.js` e `node tests/curriculo/test_papel_frases.js` (casos sintéticos + mapa real).
- **O que não fazer:** não usar o relatório como teste que falha (é a lista de reescrita, informativa); não editar o relatório à mão; não pôr
  palavra de conteúdo em `palavras_funcionais.json` para "limpar" achado; não espalhar `if (papel === ...)` pelo app (chamar `frasePodeAparecer`).
- **Limitações:** comparação por forma (gerador simples: gênero, número, presente regular, particípio, imperfeito); forma irregular fora de
  `formas_extras.json` vira `incerta` só quando é de verbo visto. Expressão de várias palavras libera cada palavra solta. Notas só contam pelo
  campo `palavras` do `mapa.json` (as de explicação, realidade e cultura ainda não listam palavras). Gramática não libera formas (ex.: *il faut*).
  Exceções valem só na unidade citada (não acumulam). Nome próprio: maiúscula no meio da frase ou lista de nomes.

## Lição curta, rascunho com telas e voz da professora (decisões 338 a 351)
- **Onde fica:** regras na regra 17 do `docs/i18n/curriculo/15-regras-do-curriculo.md`; conteúdo de cada lição em `telas` no rascunho da
  unidade (piloto: `docs/i18n/curriculo/piloto-m1/A1-1/A1-1.json`; tipos: `abertura`, `cartao`, `frase`, `complete`, `vf`, `funcao`, `nota`,
  `montar`, `fim`, `ouvir_escolher` (ouvir uma letra ou um nome soletrado e escolher) e `digitar` (ouvir e escrever); nota com `grade`
  (a grade do alfabeto: letra, nome em francês, áudio); nas lições de diálogo (uma por diálogo, `tipo: 'dialogos'`), `dialogo_cena`, `dialogo_ouvir`, `dialogo_ler`, `dialogo_vf`,
  `dialogo_montar` (distrator `{texto, tipo: 'grafia'|'registro'}` por fala), `dialogo_lacuna`, `dialogo_ordenar`, `dialogo_entendeu`,
  `dialogo_papel` (turnos: `outro` = fala do personagem; `opcoes` + `certa` + `dicas` = escolha da aluna) e `dialogo_fim`, nessa ordem,
  conferida pelo `validar.js`; textos dos exercícios do diálogo validados no contexto `dialogo`, em que as notas contam; grafia errada
  de propósito não entra); notas com `destino` (`nota` = tela própria; `painel` = vira a explicação dos exercícios em `paineis`).
  Lição de diálogos: `tipo: 'dialogos'` em `licoes` do `mapa.json` (`temLicaoDeDialogos` e `conferirLicoesDaUnidade` em `fr/scripts/curriculo_mapa.js`).
  Frase ou cartão em par (informal / formal, ex.: *Tu habites où ? / Vous habitez où ?*) é um item só, com ` / `. Na lição ele aparece em duas
  telas (decisão 360): a mesma `frase`/`cartao` com `forma: 0` (informal, id original) e `forma: 1` (formal, id + `-formal`), cada uma com
  `traducao`, `registro` (`informal`|`formal`) e, na formal com *vous*, `traducao_plural` ("vocês"); a tradução da tela é montada por
  `traducaoNaTela` ("... (formal) ou ...", decisão 361). Rótulo "Pergunta" não existe (o "?" já diz; `conferirTelas` acusa);
  depois de cada `cartao` ou `frase`, um exercício (`EXERCICIOS`) antes do próximo item novo, nota não conta (decisão 362; `conferirTelas` acusa;
  a frase do próprio cartão logo depois dele não é outro item novo); e o primeiro exercício depois do item cobra aquele item: a forma aparece na
  resposta, opções, `fr`, frase completa, peças ou "Relacione" (`primeiroExercicioSemOItem`; não contam a nota, o V ou F logo depois dela e a
  frase que usa o cartão; exceção na tela do exercício: `cobra_de_outro_jeito: "motivo"`; revisão da unidade 1 com o Pierre, 2026-12-28);
  PROVISÓRIO: nas unidades de `PRIMEIRO_EXERCICIO_PENDENTES` a regra só avisa (`avisosDasTelas`), com as telas em `pendentes_revisao_pierre`
  (`tests/curriculo/test_licao_curta.js`); ao revisar a unidade, corrigir e tirar dos dois lugares;
  texto das notas: `<strong>` = francês (azul na tela, sem quebrar), `<b>` = português em destaque; pode ter `<ul>` (decisão 366);
  painel de erro do "Monte a frase": `diferencasDaResposta(certa, montada)` diz o que destacar (a maquete embute o código da função);
  a resposta certa dos exercícios de escolha muda de posição dentro da lição (`conferirTelas` acusa se ficar sempre na mesma; decisão 368);
  nota com `formas` (ex.: uma conjugação): `conferirTelas` exige frase de exemplo para cada forma e acusa exemplo sem nenhuma delas (decisão 374);
  verificação independente de cada unidade com `docs/i18n/curriculo/checklist-verificacao-licao-curta.md`;
  painel das telas da lição curta na trilha = o painel de resposta único (`shared/core/painel-resposta.js`, contrato em `docs/painel-resposta-unico.md`;
  o `<b>` do francês nos rascunhos vira {chaves}); texto de erro não repete o título do painel (`conferirTelas`, decisão 375);
  "Monte a frase" com peças de *tu* e de *vous*: a tradução diz o registro (`conferirTelas`, decisão 377);
  títulos (unidade, lição, nota, diálogo): o francês entre {chaves} vira itálico na tela (`rico()` em `maquete-licao-curta/fonte.html`, decisão 391);
  aviso de unidade grande (~18 cartões): `sinaisUnidadeGrande(mapa, excecoes)` não conta os conjuntos fechados de `excecoes.json` (`unidades_acima_do_limite`; decisão 371);
  "Relacione": ordem da coluna da direita por `ordemDaDireita` (nenhum par na mesma linha); lição `tipo: 'pratica'` (sem cartão; nota com gatilho
  em cartão de lição anterior) aceita por `conferirLicoesDaUnidade` (`fr/scripts/curriculo_mapa.js`) e `conferirTelas` (decisão 369);
  gramática (decisão 365): lição com `tipo: 'gramatica'` (rascunho `piloto-m1/A1-g12/`, validador próprio): sem cartões nem diálogo, notas sem
  gatilho (`momento: {licao}`) seguidas de exercício, `fim` com `resumo`, tela `classificar` (frase fr + opções pt) e `montar` com `fr` + `pedido`
  (montar a partir de outra frase); "só palavras vistas" na posição do fim da unidade; na maquete, `UNIDADES[].gramatica` tira as abas de lição e a Revisão;
  ordem das peças do "Monte a frase" e das falas do "Coloque na ordem": sempre por `embaralharPecas` / `embaralharIndices` (decisão 363;
  o app deve usar as mesmas funções, nunca a ordem do rascunho);
  o cartão conta uma vez só nas palavras vistas e na Revisão. Tela `relacionar`: `pares` = `[[fr, tradução], ...]`, 3 ou mais,
  sem repetir dos dois lados. Sem `forma`, a maquete mostra o par numa tela só, com um áudio por forma.
  Unidade nova no piloto: pasta `piloto-m1/<unidade>/` com o rascunho e um `validar.js` curto (modelo: `A1-9/validar.js`).
  Laboratório de áudio para ouvir a voz do site antes de decidir: Action "Áudio TTS" (`fr/scripts/audio_lab.py`, modos `entonacao` e `ligacao`; artefato `laboratorio-audio`).
  Maquete clicável gerada dos rascunhos (lista `RASCUNHOS` do `docs/i18n/curriculo/maquete-licao-curta/gerar.js`; unidade nova = uma linha ali; `fonte.html`
  tem só o desenho e os comentários `WHY`; tela sem comentário mostra o nome do tipo).
  Botão "devagar" (ideia da dona, revisão da unidade 2, 2026-12-29): nas telas `ouvir` e `digitar` da maquete (`ouvir_escolher` e `digitar` no
  rascunho: letras, nomes soletrados, masculino ou feminino), `botoesOuvir()` em `fonte.html` põe ao lado do "Ouvir" um botão com uma tartaruga
  em SVG (`TARTARUGA`, sem emoji) e o texto "devagar" (`aria-label="Ouvir devagar"`), que toca o mesmo áudio por `falar(texto, voz, fim, ritmo)` com
  `RITMO_DEVAGAR` (0.55; o normal é `RITMO_NORMAL`, 0.9). Cores dos tokens do `.play-big` (claro e escuro), alvo de 48px. Não mexe no site:
  lá o botão 🐢 dos Desafios e Ditados usa `SLOW_AUDIO_RATE` (0.65) em `fr/app.js`; levar à trilha junto com a implementação da lição curta.
  O `andar.js` toca o "devagar" em toda tela `ouvir` e `digitar` antes de responder (falha se o botão sumir).
  Teste de navegador da maquete: `node tests/curriculo/maquete/andar.js <unidade> [--tema=] [--largura=] [--fotos=] [--telas=]` percorre todas as lições respondendo certo e conta telas e erros de JS (`tests/curriculo/maquete/LEIA-ME.md`); tipo de tela novo na maquete = caso novo em `agir()`.
  Voz da professora (todo texto que fala com o aluno): `docs/voz-da-professora.md`.
- **Como mudar:** texto de tela ou nota só no rascunho (nunca no `index.html`, que é gerado); depois `node .../maquete-licao-curta/gerar.js`
  (`--antes=<commit>` mostra o texto anterior ao lado, para revisão).
- **Regras das telas num lugar só:** `fr/scripts/curriculo_licao_curta.js` (`conferirTelas`, `textosDasTelas`, `posicaoNoFimDaLicao`); o `validar.js`
  de cada unidade só chama essas funções (não copie as conferências para o validador de outra unidade).
- **Como testar:** `node docs/i18n/curriculo/piloto-m1/A1-1/validar.js` (coerência das telas com o mapa, alternância dos distratores,
  "só palavras vistas" nos exercícios na posição de cada tela e tamanho dos textos), `node tests/curriculo/test_mapa_totais.js` (casos da
  lição de diálogos) e `node tests/curriculo/test_tamanho_textos.js` (limites da voz da professora, `fr/scripts/curriculo_tamanho_textos.js`).
- **O que não fazer:** não validar o distrator de grafia (é errado de propósito); não pôr frase com palavra de lição posterior num exercício
  (como "Na frase" valia; como exercício, não); não escrever vivência pessoal da professora sem a dona.

## Casos de teste do revisor de conteúdo (decisão 382)
- **Onde fica:** `tests/curriculo/revisor/` (`casos.json`: erros reais do módulo 1 com o trecho como estava e o controle corrigido;
  `montar_lote.js`: lote embaralhado por semente + `gabarito.json`; `pontuar.js`: pegou, deixou passar, alarme falso, ficha certa). Uso no `LEIA-ME.md` da pasta.
- **Como mudar:** caso novo = entrada nova no `casos.json` (erro achado pela dona ou pela verificação, com o commit de antes; controle com a versão
  corrigida), ficha do `docs/i18n/curriculo/aprendizados.md` que ele exercita, 2 a 4 palavras-chave. Ids não mudam depois de usados.
- **Como testar:** `node tests/curriculo/test_casos_revisor.js` (estrutura, lote sem vazar o gabarito, pontuação de uma resposta de exemplo).
- **O que não fazer:** não inventar erro (só o histórico; sem o antes no git, `"reconstruido": true`); não pôr no controle um trecho que ainda
  tenha outro problema conhecido (o alarme falso deixaria de medir); não mostrar ao revisor as duas versões do mesmo trecho no mesmo lote (`--parte=a|b`).

## Como testar
- Testes por tema em `tests/<tema>/`; bateria completa e suítes instáveis: `.claude/rules/testes.md`.
- Mudou progresso/trilha: rode `tests/curriculo-ids`, `tests/e4/test_progresso_ida_e_volta.js`, `tests/e4/test_core_carregado.js` e as capturas
  `tests/e4/capturas.js` + `comparar-capturas.js` (a interface não pode mudar sem intenção).

## Pendências técnicas conhecidas
- Ver a seção "Estado atual" do `CLAUDE.md` (1 linha por item).
