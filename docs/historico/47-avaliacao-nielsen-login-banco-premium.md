# Avaliação pelas 10 regras de Nielsen: login, Banco de Revisão e Premium (2026-12-09)

Pedido da dona: avaliar as telas de login, Banco de Revisão (lado da professora e lado da aluna) e "assinatura" (hoje = avisos
Premium com "Fale com a Prof. Brune"; não há paywall nem pagamento) com as 10 regras de Nielsen, numa tabela com tela, regra,
gravidade (0 a 4) e correção. Capturas feitas com Playwright (computador, iPhone SE, iPhone 16 Pro Max). Nada foi corrigido além
dos 3 itens da seção "Corrigido".

## Correção de um achado

A primeira tabela dizia que "Desvincular" fazia os cartões sumirem da Revisão da aluna. **Errado**: `unlink_review_bank_student`
(096) só limpa `linked_student_id`/`classroom_id`; os cartões já entregues ficam com a aluna (o aviso do site já dizia isso). O
efeito real é que os próximos cartões aprovados param de chegar a ela. Gravidade rebaixada de 3 para 2.

## Corrigido nesta branch (escolha da dona, 2026-12-09; sem janela de novidades, por decisão dela)

| Tela | Regra | Grav. | O que mudou | Onde |
|---|---|---|---|---|
| Banco, lado da aluna | 3 Controle e 6 Reconhecer | 3 | O "⋯" (pedir para cortar, sugerir correção, parece errado) sumia ao mostrar a resposta, porque o cartão se redesenha sozinho sem passar por `renderReviewView()`. Agora um observador em `#review-content` recoloca o botão. | `shared/review-request.js` (`rqWatchCardRerender`) |
| Premium ("Fale com a Prof. Brune") | 9 Recuperar de erros | 3 | O `mailto:` não faz nada sem programa de e-mail (Gmail pelo navegador). Embaixo do botão: "O e-mail não abriu? Escreva para contato@profbrune.com.br" + "Copiar e-mail" (sem área de transferência, o aviso mostra o e-mail). Aparece hoje para conta grátis em Meus cartões (limite de 20), Decks públicos e nas janelas dos Jogos/Desafios (essas duas só com o bloqueio ligado). | `shared/permissions.js`, `shared/avisos-acao.css` |
| Banco, lado da professora | 3 Controle | 2 | "Desvincular" ganhou "Desfazer" no aviso (fica pelo menos 8 s): refaz o vínculo com a mesma conta ou turma pelas RPCs de sempre (turma só recebe o que faltar). `showToast(msg, { action })` aceita um botão. A camada dos avisos passou a ter a largura da tela (até 560 px): antes encolhia para metade da tela no celular. | `shared/review-bank.js` (`rbUndoUnlink`), `shared/toast.js`, `shared/avisos-acao.css` |
| Banco, professora (lista e Modo aula) | 3 Controle | 2 | "Cortar" ganhou "Desfazer" no aviso (pedido da dona, 2026-12-10): o item volta ao estado de antes e as mesmas cópias voltam a valer (cortar só arquiva; o progresso fica). No Modo aula o item volta para o mesmo lugar da rodada. Exceção: item aprovado que ainda não virou cartão, com conta ou turma ligada, volta para "pendente". O corte feito pela resposta a um pedido da aluna continua sem Desfazer (ele também responde o pedido). | `shared/review-bank.js` (`rbUndoCut`), `shared/review-bank-class.js` |

Testes: `tests/banco-revisao/test_playwright.js` 954/954 depois de juntar com a `main` (verificações novas de Desvincular e Cortar com Desfazer, inclusive no Modo aula), `tests/premium-contato/`
60/60 (novo: fr, zh e pt em iPhone SE, iPhone 16 Pro Max e computador), `tests/limite-corte/` 38/38, `tests/planos-permissoes/`
100/105 (os 5 erros do selo dos Jogos já existiam antes), `tests/i18n/test_i18n_unit.js` 2340/2359 (os 19 erros já existiam),
CSS compartilhado 7/7, CSP 12/12, gerador do /pt 1/1, acessibilidade 60/60, xp-semana 242/242, lição e topo 50/50,
Conjugação 84/84, Voltar do Banco 80/80. Os testes de limite e de planos barravam qualquer "profbrune" no aviso (regra contra o antigo
"fale com a administração (profbrune)"); passaram a barrar só "(profbrune)".

## Login (2º pedido, 2026-12-10; prévia aprovada pela dona, sem janela de novidades)

| Regra | Grav. | O que mudou | Onde |
|---|---|---|---|
| 1 Visibilidade | 2 | "Entrar" vira "Entrando..." com rodinha, travado contra o 2º toque, enquanto o servidor confere a senha; fica na cor da marca (ocupado não é desativado). | `index.html` (`gateLoginBusy`) |
| 5 Prevenção | 2 | Olho para mostrar/esconder a senha no login, no cadastro e nas 2 senhas novas; não tira o cursor do campo; trocar de tela esconde de novo; o olho próprio do Edge foi escondido. | `index.html` (`[data-senha-olho]`, `esconderSenhas` em `showOnly`) |
| 9 Recuperar | 2 | Embaixo de "E-mail ou senha incorretos.": "Esqueceu a senha ou criou a conta com o Google?" + "Criar uma senha nova" (abre o Esqueci a senha com o e-mail) e "Entrar com o Google". | `index.html` (`gate-login-help`) |

Textos: chaves `gate.login.submitting`, `gate.login.wrongHelp`, `gate.login.wrongReset`, `gate.login.wrongGoogle`, `gate.pass.show`,
`gate.pass.hide` (pt-BR e en). Testes: `tests/login-obrigatorio/test_login_nielsen.js` 184/184 (novo: pt-BR e en, claro e escuro, iPhone SE,
iPhone 16 Pro Max e computador), login 127/127, entrada bilíngue 170/170, esqueci a senha 69/69, CSP 12/12, i18n 2337/2337,
acessibilidade 60/60, pacote 39/39. Ponto em aberto: no celular, a dica "Senha nova (mínimo 8 caracteres)" fica cortada no fim
(o olho ocupa o lado direito); sugestão: passar "mínimo 8 caracteres" para uma linha embaixo do campo (muda texto, só com a dona).

## Banco da professora, gravidade 2, e ajustes do cadastro (3º pedido, 2026-12-10; sem janela de novidades)

Escolhas da dona (perguntas desta conversa): "Aprovar e Cortar à vista"; o Banco vira aba do Painel e os cartões avulsos viram pílula
dentro dele; aba "Aulas de {nome}" com o Récap em acordeão fechado e, em cada aula, o que falta decidir no topo e os aprovados no fim.

- **Aba "Banco de Revisão"** (`shared/teacher-panel.js`, `fr|zh/index.html`; `pt` gerado): para quem tem a permissão `review_bank`, a aba Cartões
  vira "Banco de Revisão" e abre nele; uma fileira de pílulas Alunos | Visão geral | Manual de anotações | Cartões avulsos (antes: Cartões | Banco
  e, dentro do Banco, mais uma fileira). Quem não tem o Banco continua vendo "Cartões". No celular as pílulas quebram em 2 linhas
  (`shared/paineis-config.css`). Atalhos que abrem o Banco (`cardsSub='bank'`, Mural e Visão Geral) continuam valendo.
- **Item com 2 botões** (`rbItemHTML`): Aprovar e Cortar à vista; Editar, Visualizar, Mover e Apagar (em vermelho, separado) no menu ⋯, que é o
  "Menu de ações" do Design System (`details.p-menu` dentro de `.painel`, o mesmo da lista de Cartões avulsos; a 1ª prévia esticava o quadro do item e a
  dona pediu o padrão): abre por cima, setas/Esc/clique fora/abrir para cima pelo `shared/painel/painel-ui.js`; no celular abre para a direita. O Cortar diz no `title` que tira o item da revisão de todos que têm o cartão; o aviso depois do
  corte diz "para toda a turma" quando o aluno é turma.
- **"Gerar cartões automaticamente"** ganhou a explicação embaixo (`rb.autoHint`, ligada pelo `aria-describedby`).
- **Itens por aula** (aba `rb.tab.aulas`; a 1ª prévia dizia "Aulas de Carol" e a dona escolheu "Itens por aula"): Récap em `<details>` fechado (abre ao gerar), com o
  número de itens no título; dentro de cada aula a ordem é: pendente com "Para conferir"/proposta/pedido, outros pendentes, aprovados, cortados
  (`rbLessonRank`).
- **Cadastro**: sem ícones dentro dos campos (fica só o @); "Seu @" virou "Nome de usuário" (cadastro e janela de escolher o @, pt-BR e en);
  "Mínimo de 8 caracteres." numa linha embaixo dos campos de senha (`gate.pass.minHint`, no `aria-describedby`), com o texto de dentro mais curto.
  Subtítulo do passo 3: "Seu nome e seu nome de usuário aparecem no seu perfil." **Editar perfil** (fr, zh, pt) também sem os ícones 👤 e 📝
  dentro dos campos (em prévia; "excesso de ícones é marca de site criado por IA", palavras da dona).
- **P-133**: o Desfazer do corte no Modo aula só devolve o item aos slides se a sessão for do mesmo aluno, modo e categoria (`shared/review-bank-class.js`).
- **P-134**: o teste de idioma confere à parte a linha "O e-mail não abriu? Escreva para..." das janelas do Premium (`tests/i18n/test_playwright.js` 215/215).

Testes: `tests/banco-revisao/test_playwright.js` 1020/1020 (também 1193/1193 com as larguras do iPhone SE e do 16 Pro Max), `tests/painel-cartoes/test_playwright.js`
268/268, `tests/login-obrigatorio/` (Nielsen 264/264, login 127/127, entrada bilíngue 172/172, esqueci a senha 69/69), `tests/csp/` 12/12,
`tests/i18n/test_playwright.js` 215/215. `tests/i18n/test_i18n_unit.js` 2335/2341: as 6 falhas já existem na `main` (chaves `review.panel.tag*` e bloco CSS de Amigos).
O motor da rotina do Banco não mudou (só `review-bank-model.js`/`review-bank-import.js` entram nele): sem novo deploy.

## 4º pedido (2026-12-10 a 12; sem janela de novidades, confirmado pela dona em 2026-12-12)

- **Senha nova em forma de carta**: prévia feita e **recusada pela dona** ("não gostei"); o commit foi desfeito e a tela
  "Crie uma senha nova" continua como antes (com o 🔒).
- **Editar perfil, "Compartilhe sua jornada"** sem 👥 e ✅, em 2 colunas: aprovado.
- **"Nome de usuário" em mais dois lugares** (pedido da dona): título da janela do 1º acesso ("Escolha seu nome e seu nome de
  usuário" / "Choose your name and your username") e rótulo do Editar perfil ("Nome de usuário" / "Username"; era "Seu
  identificador público"). Isso desfaz uma regra de 2026-10-18 (o rótulo evitava "Nome de usuário" para não parecer editável);
  agora quem avisa que não muda é o texto de apoio, que passou a dizer "Seu nome de usuário é permanente e não pode ser
  alterado." Testes de `tests/fase-identity/` ajustados para a regra nova (22/22 e 30/30).
- **Design System**: o uso do "Menu com grupos e atalhos" no guia (`shared/painel/guia-de-estilo.html`) agora diz que a lista
  flutua por cima e nunca estica o quadro, e que é o menu do "⋯" de mais ações (na área da aluna, `.deck-more-menu`).
- **Motor da rotina do Banco regerado** (só os nomes da 1ª lição de cada curso, que a rotina não usa): sem deploy.

## Revisão diária de 2026-12-13 (P-134 e P-154)

- **P-134** (teste de idioma 203/209 depois do #647): já resolvido pelo PR #679, que ensinou o teste a separar a linha do
  e-mail de reserva; `tests/i18n/test_playwright.js` dá 215/215 na `main`.
- **P-154** (login): sem internet, o login dizia "senha errada" (o Supabase devolve erro de rede, não lança) ou ficava mudo se a
  chamada falhasse; agora mostra "Não deu para conectar. Confira sua internet e tente de novo." (chave `gate.login.network`),
  sem a ajuda de senha. Ao sair da tela de login (ex.: Esqueci a senha), o bloco de saída e o aviso de senha errada somem
  (`showOnly`). Guarda: `tests/login-obrigatorio/test_login_nielsen.js` 280/280 (conferido que falha sem o conserto).

## Pendentes (não pedidos ainda)

| Tela | Regra | Grav. | Correção sugerida |
|---|---|---|---|
| Premium | 1 Visibilidade | 3 | Linha "Seu plano" em Configurações. A dona escolheu o nome "Aluna da Prof. Brune" para a aluna vinculada, mas deixou a linha para depois (não há paywall). |
| Premium | 10 Ajuda | 2 | Janela diz só o recurso bloqueado; falta o que o Premium inclui e como funciona. |
| Premium | 1 Visibilidade | 2 | Sem "pedido enviado" depois do e-mail. |
| Premium | 4 Consistência | 1 | Três selos diferentes (🔒 Premium, ⭐ Premium, "Recurso Premium"). |
| Banco, professora | 2 Linguagem | 1 | "Récap", "Sensível", "Vinculado". |
| Banco, professora | 8 Minimalista | 1 | "Importar dados do Banco antigo" sempre visível. |
| Banco, professora | 1 e 8 | 1 | Avisos se empilham por cima do cartão no Modo aula (visto no teste, com cliques rápidos). |
| Banco, professora | (achado lateral) | ? | No iPhone SE (320 px) o topo do Painel com "Admin: ON" passa da largura da tela (bandeira cortada); só a conta da admin. Conferir no iPhone real. |
| Login | 4 Consistência | 1 | Campo vazio mostra o balão do navegador, no idioma do navegador. |
| Banco, aluna | 2 Linguagem | 1 | "Aprendendo" e "Pedir para cortar" são termos do Anki/da professora. |
| Banco, aluna | 6 Reconhecer | 2 | Os cartões da professora ficam em Aluno > Revisão, não na Revisão do menu de baixo (a faixa "N cartões da sua professora" ajuda). |
