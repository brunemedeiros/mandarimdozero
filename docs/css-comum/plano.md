# Plano: CSS repetido dos `index.html` para `shared/`

Situação: **plano CONCLUÍDO: etapas 0 a 7 feitas (2026-11-24 a 2026-12-22).** Resumo final: `docs/historico/49-css-comum-concluido.md`.
Daqui para frente vale a guarda `tests/css-comum/test_sem_repeticao.js` (nenhum trecho igual de 30+ linhas no fr e no zh), que roda em todo PR dentro da verificação obrigatória `campos-estado` desde 2026-12-24 (P-208).
Lista das diferenças fr x zh que vieram antes deste plano, e o que já foi decidido sobre elas: `docs/css-comum/diferencas-fr-zh.md`.

## Por que

Cada site tem o visual escrito dentro do próprio `index.html`, e quase tudo é cópia: **2.042 dos 2.213 blocos de estilo do
`fr/index.html` existem iguais, na mesma ordem, no `zh/index.html`** (medido em 2026-11-24, base `main` em `ce55b06` mais
esta branch). Um conserto feito num site não chega ao outro (foi o que aconteceu com a janela "Minha meta de estudo" e com
vários itens de `diferencas-fr-zh.md`), e o site de português teria de copiar tudo de novo.

## Método (o que garante "nada muda na tela")

Quando duas regras disputam o mesmo elemento, vale a que aparece por último. Por isso nada é juntado num arquivo só: cada
trecho igual sai do `<style>` e é carregado **no mesmo lugar**, como arquivo de `shared/`:

    <style> ...regras só do site... </style>
    <link rel="stylesheet" href="../shared/<nome>.css">
    <style> ...regras só do site... </style>

A ordem fica idêntica por construção. Outras conversas já usaram o mesmo método (`shared/audio-btn.css`,
`shared/sem-internet.css`, `shared/conclusao.css`), por isso hoje cada `index.html` tem 3 blocos `<style>`.

Provas em cada etapa:
1. Lista das regras que o navegador montou (CSSOM), na ordem, antes x depois: tem que ser igual (método do
   `tests/paridade-sites/test_desafios_css.js`).
2. Capturas de tela antes x depois, pixel a pixel: fr e zh, claro e escuro, computador e celular (360 e 390 px). Telas:
   login, Trilha (lista e Mapa), lição (diálogo, explicação, exercício, acerto, erro, tela final), Revisão, Decks, Perfil
   (Visão geral, Conquistas, Amigos), Ranking, Metas e assistente de meta, Configurações, janela de reportar ⚑, sino, topo
   no celular, Painel da professora.
3. Regressão: `tests/paridade-sites/`, `tests/css-equilibrio/`, `tests/cores-marca/`, `tests/painel-ds/`,
   `tests/respostas-digitadas/`.

Cuidados já conferidos: nenhum `url(...)` dentro dos `<style>` (mudar de arquivo não quebra endereço); os `.css` de `shared/`
não estão no pré-cache do service worker (igual aos que já existem); `tests/css-equilibrio/test_variaveis.js` e
`tests/painel-ds/_css.js` passaram a ler também os `.css` de `shared/` ligados na página (etapa 0).

## Ferramentas (feitas na etapa 0, 2026-11-24)

Roteiro de cada etapa, nesta ordem:

1. **Mapa do dia:** `node scripts/css-comum-mapa.js` grava `docs/css-comum/mapa.md` com os trechos iguais e as linhas de hoje.
2. **Mover** o trecho da etapa: sai do `<style>` dos dois sites e entra como `<link rel="stylesheet" href="../shared/<nome>.css">`
   no mesmo lugar (fechando e reabrindo o `<style>` em volta).
3. **Prova 1, cascata:** `node tests/css-comum/test_cascata.js` (referência padrão `origin/main`; outra: `CSS_COMUM_REF=<commit>`).
   Lista todas as regras que o navegador montou, na ordem, antes e depois; tem que dar igual (hoje: fr 4866, zh 4298 regras).
4. **Prova 2, capturas:** `git worktree add --detach <pasta-ref> origin/main`, depois
   - `node tests/css-comum/capturas.js <pasta-ref> <antes>` e `node tests/css-comum/capturas.js . <depois>` (topo, todas as
     abas, seções de Configurações e janelas; fr e zh, claro e escuro, 1200, 390 e 360 px);
   - `node tests/paridade-sites/capturas_quase_iguais.js <pasta-ref> <antes-licao> fr,zh light,dark 390,1200` e o mesmo
     com `.` (lição e Revisão passo a passo);
   - `node tests/e4/comparar-capturas.js <antes> <depois> 0` para cada par: tolerância zero.
   As capturas "antes" não ficam guardadas: saem da árvore de referência na hora, sempre iguais.
   Conferido na etapa 0 (2026-11-24): `origin/main` x esta branch sem mudança de CSS deu **1.004 de 1.004 capturas iguais**
   (288 telas e janelas, 716 de lição e Revisão), 0 erros de página; a mesma árvore dá sempre as mesmas imagens.
5. **Regressão:** as pastas listadas em "Método". `tests/css-equilibrio/test_variaveis.js` e `tests/painel-ds/_css.js` já
   leem o CSS da página inteira na ordem (`tests/css-comum/css-da-pagina.js`), então continuam valendo depois da mudança.

## Etapas (1 branch e 1 PR por etapa; a próxima só com aprovação)

Os números de linha mudam toda semana (outras conversas mexem no CSS), por isso as etapas são por ÁREA. A etapa 0 gera o
mapa com as linhas do dia.

| Etapa | O que sai do `<style>` | Risco |
|---|---|---|
| 0. Preparação (FEITA, 2026-11-24) | Nada. Mapa, teste da cascata, roteiro de capturas e testes antigos lendo o CSS inteiro | nenhum |
| 1. Piloto (FEITA, 2026-11-29) | Fim do 3º `<style>`: "cara de jogo" (Perfil, Progresso, Conquistas, Ranking, Amigos, sino), 287 linhas, agora em `shared/telas-jogo.css` | baixo |
| 2a (FEITA, 2026-11-30) | Revisão e Decks (total de hoje, faixa da professora, navegador de Decks, janelas da Revisão), 510 linhas, agora em `shared/revisao-decks.css` | baixo |
| 2b (FEITA, 2026-12-09) | Perfil (acabamento), Configurações no Design System, painéis da Professora e do Aluno (Minhas aulas, registro de aula, Mural, sino da professora, convite), 468 linhas, agora em `shared/paineis-config.css` (fr, zh e pt) | baixo |
| 3 (FEITA, 2026-12-10) | Progresso, Meu Perfil, Amigos, Ranking e a janela do perfil público (base dessas telas), 279 linhas do meio do 3º `<style>`, agora em `shared/progresso-ranking.css` (fr, zh e pt). Feita inteira por decisão da autora (2026-12-10): a divisão em 3a e 3b, sugerida antes, partia de uma leitura errada do mapa (o trecho de 670 linhas inclui a etapa 4 e um pedaço da Revisão) | baixo |
| 4 (FEITA, 2026-12-10) | Blocos antigos do Admin (Badges, Reports, Analytics), perfil público, janelas Editar perfil e Reportar, Preferências, Configurações, Revisões e preferências de notificação, 345 linhas do 3º `<style>` (logo depois da etapa 3), agora em `shared/perfil-conta-admin.css` (fr, zh e pt) | médio |
| 5 (FEITA, 2026-12-12) | Meta de estudo (sequência, Plano de estudo, assistente, lembrete de revisão, aviso de nova versão), 200 linhas, agora em `shared/meta-de-estudo.css`; comemorações e avisos rápidos (marca do rodapé, toast de XP, conquista nova, confete, chama da sequência), 109 linhas, agora em `shared/comemoracoes.css` (fr, zh e pt). Menu do usuário e sino (148 linhas em 2 trechos) passaram para a etapa 6b por decisão da autora (2026-12-12): fazem parte do topo | médio |
| 6a (FEITA, 2026-12-14) | Lição: diálogo em balões, selo de acertos seguidos e botões "Continuar" do acerto e do erro, imagem no cartão e editor de lacunas (Cloze), exercícios com opções numeradas; 222 linhas em 4 trechos separados (1º e 2º `<style>`), agora em `shared/licao-dialogo.css`, `shared/licao-acerto-erro.css`, `shared/cartao-imagem-lacunas.css` e `shared/licao-exercicios.css`, cada um ligado no ponto exato do seu trecho (fr, zh e pt). A etapa 6 foi dividida em 6a e 6c pela autora (2026-12-14). O vocabulário do fim da lição ficou para a 6c: está grudado na caixa "Missões do dia" | médio |
| 6c (FEITA, 2026-12-14) | Revisão e laterais: fim da lição e da unidade (chip dos Desafios, competências da unidade, vocabulário da lição), caixa "Missões do dia" (no mapa: "Desafios de hoje"), resumo e modos da Revisão, cartão da Revisão com Observação e botões de nota (o mesmo trecho igual leva o botão de excluir a conta e o rascunho da Política); 287 linhas em 4 trechos do 3º `<style>`, agora em `shared/licao-fim.css`, `shared/missoes-do-dia.css`, `shared/revisao-modos.css` e `shared/revisao-cartao-notas.css`, cada um ligado no ponto exato do seu trecho (fr, zh e pt) | médio |
| 6b-1 (FEITA, 2026-12-21) | Topo da página (espaço do app e barra do topo), contadores da sequência e do XP, bandeiras e abas, barra de baixo do celular e menu lateral com as caixas da direita, tela de Entrar e botão do usuário, menu do usuário, sino, botão Reportar e alvos de toque de 44 px: 404 linhas em 5 trechos do 1º `<style>`, agora em `shared/topo.css`, `shared/abas-bandeiras.css`, `shared/menu-lateral-barra.css`, `shared/entrar-botao-usuario.css` e `shared/menu-sino-reportar.css` (fr, zh e pt) | médio (é a 1ª coisa que toda tela mostra) |
| 6b-2 (FEITA, 2026-12-21) | Trilha em lista e mapa: bloco da unidade (55 linhas) em `shared/trilha-unidade.css`; alternador Trilha/Mapa, quadrinhos do mapa, janelinha do quadrinho e linhas das lições da unidade (84 linhas) em `shared/trilha-mapa.css` (fr, zh e pt). As bordas dos quadrinhos especiais do mapa eram diferentes (fr: Revisão cinza e Ponto de verificação dourado; zh: tudo dourado, que só aparecia nas histórias) e viraram uma regra só, opção A da autora (2026-12-21, prévia com fotos): nada muda na tela, e a Revisão do zh, quando existir, nasce igual à do fr. As regras roxas da unidade de gramática (iguais nos dois, em lugares diferentes) ficaram em cada página | médio |
| 7 (FEITA, 2026-12-22) | Arremate: os 2 últimos trechos iguais grandes saem, botões/Revisão vazia/progresso (52 linhas) em `shared/botoes-revisao.css` e jogo Combinar (37 linhas) em `shared/jogo-combinar.css` (fr, zh e pt). Arquivos vizinhos NÃO foram juntados (assuntos diferentes; juntar dificultaria achar onde mexer, ganho desprezível). Sobram ~30 trechos iguais curtos (5 a 28 linhas, ~375 linhas) entre regras de um site só: ficam nas páginas, com a guarda `tests/css-comum/test_sem_repeticao.js` (falha se aparecer trecho igual de 30+ linhas). Registro: `docs/historico/49-css-comum-concluido.md` | baixo |

Cores que são de propósito diferentes (azul/rosa no fr, vermelho/dourado no zh) não impedem a mudança: a regra vira uma só
em `shared/` e cada site informa só a sua cor por uma variável (`--brand-fill`, `--seal-red-dark`...), como já se faz com os botões.

**Grátis x Premium:** nada muda; é só organização dos arquivos.

## Regras depois do plano (valem sempre)

- CSS novo de peça usada por mais de um site vai num `.css` de `shared/`, nunca colado nos dois `index.html`
  (`.claude/rules/onde-fica-cada-coisa.md`).
- Cada etapa deve ser curta e mesclada logo; em conflito com outra conversa, manter os dois lados e refazer a prova CSSOM.
