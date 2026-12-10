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

## Pendentes (não pedidos ainda)

| Tela | Regra | Grav. | Correção sugerida |
|---|---|---|---|
| Premium | 1 Visibilidade | 3 | Linha "Seu plano" em Configurações. A dona escolheu o nome "Aluna da Prof. Brune" para a aluna vinculada, mas deixou a linha para depois (não há paywall). |
| Premium | 10 Ajuda | 2 | Janela diz só o recurso bloqueado; falta o que o Premium inclui e como funciona. |
| Premium | 1 Visibilidade | 2 | Sem "pedido enviado" depois do e-mail. |
| Premium | 4 Consistência | 1 | Três selos diferentes (🔒 Premium, ⭐ Premium, "Recurso Premium"). |
| Banco, professora | 8 e 6 | 2 | Cinco fileiras de abas, uma dentro da outra. |
| Banco, professora | 4 Consistência | 2 | "Cartões" dentro de "Cartões"; "Aulas" do Painel e "Aulas" do aluno. |
| Banco, professora | 5 Prevenção | 2 | Na lista, "Cortar" não avisa que vale para todos que têm o item (o aviso só existe no Editar do Modo aula). |
| Banco, professora | 8 Minimalista | 2 | Cinco botões empilhados por item. |
| Banco, professora | 5 e 6 | 2 | "Gerar cartões automaticamente" sem explicação, longe do que afeta. |
| Banco, professora | 2 Linguagem | 1 | "Récap", "Sensível", "Vinculado". |
| Banco, professora | 8 Minimalista | 1 | "Importar dados do Banco antigo" sempre visível. |
| Banco, professora | 1 e 8 | 1 | Avisos se empilham por cima do cartão no Modo aula (visto no teste, com cliques rápidos). |
| Banco, professora | (achado lateral) | ? | No iPhone SE (320 px) o topo do Painel com "Admin: ON" passa da largura da tela (bandeira cortada); só a conta da admin. Conferir no iPhone real. |
| Login | 4 Consistência | 1 | Campo vazio mostra o balão do navegador, no idioma do navegador. |
| Banco, aluna | 2 Linguagem | 1 | "Aprendendo" e "Pedir para cortar" são termos do Anki/da professora. |
| Banco, aluna | 6 Reconhecer | 2 | Os cartões da professora ficam em Aluno > Revisão, não na Revisão do menu de baixo (a faixa "N cartões da sua professora" ajuda). |
