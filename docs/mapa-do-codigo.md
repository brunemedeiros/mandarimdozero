# Mapa do código do site

Foto do código tirada em 2026-12-11 (commit `7db4461b`) com a ferramenta Understand Anything (licença MIT), usada só naquela sessão.
Serve para achar rápido em qual arquivo fica cada coisa. **Pode estar desatualizado**: antes de agir, confirme no código (`grep -rn`, `git log`). Arquivos criados depois dessa data não aparecem aqui.

- Mapa visual interativo (camadas, ligações, busca e tour guiado): página privada da autora, https://claude.ai/artifact/TXhh2D1UEAqLVg6trmGvEY
- Ficaram fora da análise: `docs/`, `tests/`, `scripts/`, `.claude/`, `.github/`, arquivos `.md`, `.json`, `.sql`, `.py`, `.sh`, áudios, imagens, fontes e `shared/vendor/`. Os arquivos grandes de conteúdo e textos (`content.js`, `conjugation-data.js`, `shared/i18n/*.js`) foram lidos só no começo.
- Onde colocar código novo: `.claude/rules/onde-fica-cada-coisa.md`. Lista dos motores comuns: `.claude/rules/frontend-fr-zh.md`.

São 304 arquivos em 11 camadas:

- [Páginas públicas e entrada](#publicas) (15)
- [Central de Ajuda](#ajuda) (18)
- [Servidor (Supabase)](#servidor) (22)
- [Textos da interface](#i18n) (5)
- [Sites de cada idioma](#idiomas) (42)
- [Painel da Professora e Admin](#painel) (42)
- [Revisão, Cartões e Decks](#revisao) (39)
- [Miolo comum: lições, trilha e jogos](#licoes) (45)
- [Conta, amigos e motivação](#conta) (26)
- [Estilos visuais](#estilos) (37)
- [Base técnica do site](#base) (13)

<a id="publicas"></a>
## Páginas públicas e entrada

Página inicial, páginas de privacidade, 'Sobre', contrato, testes de nivelamento, páginas de sair dos e-mails, tela sem internet e o endereço da agenda (Netlify).

### Páginas de privacidade

- `privacidade-cookies.html`: Página pública de privacidade explicando, em português e inglês, quais cookies o site usa e como funciona a medição de visitas com consentimento.
- `privacidade-google-agenda.html`: Página pública de privacidade (português e inglês) que explica como o site usa a conexão com o Google Agenda da professora.
- `privacidade-login.html`: Página pública de privacidade (português e inglês) sobre o botão Entrar com Google e os dados usados no login.
- `privacidade-notion.html`: Página pública de privacidade (português e inglês) sobre a conexão do site com o Notion da professora.
- `sobre.html`: Página pública Sobre, em português e inglês, apresentando o site Idiomas com Prof. Brune.

### Divulgação e testes

- `aulas/index.html`: Página de divulgação das aulas de francês com a Prof. Brune: mostra o aviso de cookies e um botão que abre o formulário de interesse no Google. Nada do Google carrega na página, só depois do clique.
- `contrato/index.html`: Página que mostra, dentro da moldura do site, o formulário de dados para o contrato de aulas, que mora num Apps Script do Google. Para mudar as perguntas, mexe-se no Apps Script, não neste arquivo.
- `teste-de-nivelamento-fr/index.html`: Página-moldura do teste de nivelamento de francês: mostra o formulário do Google Apps Script dentro da página para o endereço do site ficar na barra, com aviso se o JavaScript estiver desligado.
- `teste-de-nivelamento-pt/index.html`: Página-moldura do teste de nivelamento de português (em inglês): mostra o teste do Google Apps Script dentro da página, mantendo o endereço do site na barra.

### Links de e-mail

- `sair-cartoes/index.html`: Página do link "Parar de receber" do e-mail diário de cartões novos da professora: pergunta o motivo e confirma a saída chamando o servidor.
- `sair-lembretes/index.html`: Página do link "Parar de receber lembretes por e-mail" dos recados da professora: confirma o pedido e avisa o servidor.

### Entrada e agenda

- `infra/agenda-netlify/netlify.toml`: Configuração do Netlify para o endereço da agenda das aulas: repassa os pedidos de calendário e as voltas do login do Google e do Notion para as funções do Supabase, sem guardar nada.
- `index.html`: Página de entrada do site: carrega a tela de entrar, cadastro em passos, escolha do idioma (francês, mandarim, português) e plano de estudo, e redireciona o aluno para o curso certo.
- `infra/agenda-netlify/index.html`: Página mínima do endereço de agenda das aulas que apenas leva a pessoa para o site principal.
- `shared/offline.html`: Página simples que aparece quando o aluno abre o site sem internet, com aviso amigável e volta sozinha para o site quando a conexão retorna.

<a id="ajuda"></a>
## Central de Ajuda

Páginas e artigos da Central de Ajuda (perguntas curtas, textos completos, em pt-BR e en).

### Artigos para professora

- `ajuda/textos/cadastrar-alunos.en.html`: Versão em inglês do artigo: artigo da Central de Ajuda que ensina a professora a cadastrar alunos na aba Alunos: os três grupos (Com conta, Ainda sem conta, Ex-alunos), o botão + Novo aluno e o link de convite.
- `ajuda/textos/cadastrar-alunos.html`: Artigo da Central de Ajuda que ensina a professora a cadastrar alunos na aba Alunos: os três grupos (Com conta, Ainda sem conta, Ex-alunos), o botão + Novo aluno e o link de convite.
- `ajuda/textos/engajamento-4-semanas.en.html`: Versão em inglês do artigo: artigo da Central de Ajuda que explica, para a administradora, o bloco Engajamento da Visão Geral com as janelas de 7 dias e 4 semanas e as faixas Nenhum, Baixo, Médio e Alto.
- `ajuda/textos/engajamento-4-semanas.html`: Artigo da Central de Ajuda que explica, para a administradora, o bloco Engajamento da Visão Geral com as janelas de 7 dias e 4 semanas e as faixas Nenhum, Baixo, Médio e Alto.
- `ajuda/textos/ficha-do-aluno.en.html`: Versão em inglês do artigo: artigo da Central de Ajuda sobre o bloco Aulas da ficha do aluno: aulas feitas, presença, próxima aula, dever de casa, últimas aulas, Meet e caderno.
- `ajuda/textos/ficha-do-aluno.html`: Artigo da Central de Ajuda sobre o bloco Aulas da ficha do aluno: aulas feitas, presença, próxima aula, dever de casa, últimas aulas, Meet e caderno.

### Artigos para alunas

- `ajuda/textos/meta-licao-revisao.en.html`: Versão em inglês do artigo: artigo da Central de Ajuda sobre a caixa Meta de hoje, que junta lições novas e revisão do dia, e como a aluna muda a meta em Perfil.
- `ajuda/textos/meta-licao-revisao.html`: Artigo da Central de Ajuda sobre a caixa Meta de hoje, que junta lições novas e revisão do dia, e como a aluna muda a meta em Perfil.
- `ajuda/textos/mural-da-aluna.en.html`: Versão em inglês do artigo: artigo curto da Central de Ajuda sobre o Mural da aluna: revisão de hoje, links do caderno e da aula ao vivo e a próxima aula.
- `ajuda/textos/mural-da-aluna.html`: Artigo curto da Central de Ajuda sobre o Mural da aluna: revisão de hoje, links do caderno e da aula ao vivo e a próxima aula.
- `ajuda/textos/novo-mural.en.html`: Versão em inglês do artigo: artigo da Central de Ajuda sobre o novo Mural da professora: tela inicial, entrar no mural da turma ou do aluno, quem está na turma e o link da turma.
- `ajuda/textos/novo-mural.html`: Artigo da Central de Ajuda sobre o novo Mural da professora: tela inicial, entrar no mural da turma ou do aluno, quem está na turma e o link da turma.

### Privacidade e termos

- `ajuda/textos/entrar-com-google.html`: Texto de privacidade explicando o botão Entrar com Google: o site só recebe nome, e-mail e foto, não lê e-mails nem agenda, e como os dados são guardados e usados.
- `ajuda/textos/google-agenda.html`: Texto de privacidade da conexão opcional com o Google Agenda, usada só por professoras: o site apenas lê os eventos escolhidos para registrar aulas, sem escrever nem repassar dados.
- `ajuda/textos/politica.html`: Rascunho da Política de Privacidade do site, em 2 níveis de seções: dados coletados, vínculo com a professora, uso, guarda e direitos. Ainda tem trechos marcados [CONFIRMAR] para o advogado.
- `ajuda/textos/termos.html`: Página provisória dos Termos e Condições: avisa que ainda não valem e lista o que serão cobertos quando o advogado terminar.

### Página da Central

- `ajuda/conteudo.js`: Guarda todos os textos da Central de Ajuda (categorias, perguntas curtas, artigos e rótulos da tela) em português e em inglês. A página ajuda/index.html lê este arquivo para montar a tela.
- `ajuda/index.html`: Página da Central de Ajuda do site, com busca, cartões de assuntos e respostas curtas que levam aos textos completos. É um rascunho escondido dos buscadores até o advogado fechar os textos legais.

<a id="servidor"></a>
## Servidor (Supabase)

Funções que rodam no servidor: avisos diários, e-mails, push, agenda do Google, Notion, voz (TTS), exclusão de conta e rotina do Banco de Revisão.

### Envio de e-mails

- `supabase/functions/admin-send-reminder/core.mjs`: Parte "pura" do envio de lembretes da professora: confere o texto escrito, monta o e-mail no padrão da marca, assina e confere o link de "parar de receber" e cria a chave que evita envio duplicado. Não acessa internet nem banco, por isso é fácil de testar. (7 funções no mapa)
- `supabase/functions/admin-send-reminder/index.ts`: Função do servidor (Edge Function) que a professora aciona no painel para enviar um lembrete a uma aluna: confere quem pode pedir, envia o e-mail pelo Resend e trata o link de descadastro. (4 funções no mapa)
- `supabase/functions/notification-cron/email-brand.mjs`: Monta o HTML dos e-mails dos avisos automáticos no visual da Prof. Brune (título, texto, botão com marcação de origem). É reaproveitado por outros e-mails do site. (5 funções no mapa)
- `supabase/functions/notification-cron/index.ts`: Rotina diária no servidor que decide e envia avisos às alunas (sequência em risco, revisão atrasada, missões, volta aos estudos, ranking semanal, selos, alertas para a professora) por sino, push e e-mail, respeitando preferências, horário de silêncio e limite de avisos. Registra cada rodada para a Central de Controle. (20 funções no mapa)
- `supabase/functions/report-reply-send/email.ts`: Monta o e-mail de resposta a um report no padrão visual Prof Brune, no idioma do site de quem recebe (português ou inglês), com o texto que a professora escreveu. (3 funções no mapa)
- `supabase/functions/report-reply-send/index.ts`: Função do servidor, só da administradora, que responde por e-mail quem enviou um report, descobrindo o destinatário e registrando a resposta.
- `supabase/functions/teacher-cards-digest/core.mjs`: Regras e textos do e-mail "cartões novos da professora": quem recebe e-mail diário ou resumo de domingo, preferências, motivos de saída, link assinado de "parar de receber" e o HTML no padrão da marca. Parte pura, sem rede nem banco. (11 funções no mapa)
- `supabase/functions/teacher-cards-digest/index.ts`: Função do servidor que envia todo dia o e-mail de cartões novos da professora (e o resumo de domingo) e cuida do pedido de parar de receber, ligando as regras do núcleo ao banco e ao Resend. (3 funções no mapa)

### Notion e Google Agenda

- `supabase/functions/class-calendar-feed/index.ts`: Função do servidor que entrega as aulas da conta num link de agenda (.ics) para assinar no Google Agenda, Apple ou Outlook; a senha do link é a autenticação e nunca mostra anotações privadas. (3 funções no mapa)
- `supabase/functions/google-calendar/index.ts`: Função do servidor que liga o Google Agenda da professora ao site em um só sentido: faz o login com o Google, confirma a ligação pela sessão logada, lê os eventos e entrega ao banco para criar ou atualizar as aulas. (3 funções no mapa)
- `supabase/functions/google-calendar/oauth-confirm.mjs`: Peças pequenas e seguras para o código de confirmação da ligação com o Google (gerar, conferir, guardar só o resumo, validade de 15 minutos e endereço de volta ao site). (5 funções no mapa)
- `supabase/functions/notion-sync/index.ts`: Função de servidor que liga o site ao Notion da professora: faz o login com o Notion, deixa ela escolher o banco de aulas e o mapa das colunas, e copia as aulas novas do Notion para o site (só lê, nunca escreve no Notion). (2 funções no mapa)
- `supabase/functions/notion-sync/map.mjs`: Peças puras que traduzem as linhas do Notion em dados de aula (data, aluno, assunto, dever de casa, presença) e sugerem qual coluna do Notion corresponde a cada campo. (6 funções no mapa)
- `supabase/functions/notion-sync/oauth-confirm.mjs`: Gera e confere o código de confirmação que garante que só a mesma professora logada no site ative a ligação com o Notion (medida de segurança). (5 funções no mapa)

### Avisos no celular

- `supabase/functions/push-dispatch/index.ts`: Entrega na hora os avisos de Amigos (cutucada, missão em dupla, pedido de amizade) por notificação no aparelho, pegando os pendentes da fila do banco e apagando inscrições mortas.
- `supabase/functions/push-send/index.ts`: Função do servidor que manda notificação push para os aparelhos da própria conta quando o site pede (XP, conquista, desafio), respeitando as regras de acesso de cada pessoa.

### Conta e rotinas

- `supabase/functions/delete-my-account/core.mjs`: Lógica pura de excluir a própria conta de aluna: confere o papel, limpa arquivos e dados que a exclusão não apaga sozinha e só então apaga a conta; professora e administradora ficam bloqueadas. (2 funções no mapa)
- `supabase/functions/delete-my-account/index.ts`: Porta de entrada (função do servidor) para a aluna excluir a própria conta: identifica quem chama e entrega o trabalho à lógica de exclusão.
- `supabase/functions/review-bank-agent/core.mjs`: Lógica pura da rotina automática do Banco de Revisão: recebe itens novos e datas de aula da tarefa da madrugada, grava só o que é novo para os alunos gerenciados e gera os cartões pelo mesmo motor do site. (2 funções no mapa)
- `supabase/functions/review-bank-agent/index.ts`: Porta de entrada da rotina automática do Banco de Revisão: confere o JWT e a senha do agente e repassa as ações (ping, estado, cadastrar aluno, importar, caixa de entrada, rotina noturna) ao núcleo. (1 funções no mapa)

### Voz do site

- `supabase/functions/tts-generate/index.ts`: Função do servidor que gera o áudio de voz de um campo de cartão (Google Cloud TTS), respeita a cota mensal do plano, guarda o mp3 no armazenamento e devolve só os dados do arquivo. (3 funções no mapa)
- `supabase/functions/tts-generate/tts_core.mjs`: Núcleo puro do gerador de voz: escolhe voz e velocidade, transforma o texto no "texto falado" (inclusive regras do português), monta o pedido ao Google, traduz erros e decide a cota mensal. (19 funções no mapa)

<a id="i18n"></a>
## Textos da interface

Textos do site em português do Brasil e inglês, e a lógica que escolhe o idioma certo.

- `shared/content-i18n.js`: Traduz o conteúdo do curso (unidades, módulos e níveis) para o idioma do site, aplicando um conjunto de traduções sobre o texto original em português e voltando ao português quando falta tradução.
- `shared/i18n/en.js`: Dicionário com os textos da interface em inglês, para quem usa o site em inglês (menos os só dos painéis).
- `shared/i18n/en-painel.js`: Textos em inglês que só os painéis da professora e da admin usam (baixados só por elas; mantido por `scripts/i18n-painel.js`).
- `shared/i18n/es.js`: Pequeno dicionário de textos da interface em espanhol (idioma ainda parcial).
- `shared/i18n/i18n.js`: Motor de tradução da interface: escolhe o idioma do site, busca o texto pela chave, troca valores e aplica a tradução nas telas.
- `shared/i18n/pt-BR.js`: Dicionário com os textos da interface em português do Brasil, o idioma principal do site (menos os só dos painéis).
- `shared/i18n/pt-BR-painel.js`: Textos em português que só os painéis da professora e da admin usam (baixados só por elas; mantido por `scripts/i18n-painel.js`).

<a id="idiomas"></a>
## Sites de cada idioma

Página, conteúdo das lições, áudios e ajustes específicos de francês, mandarim e português, mais o registro de idiomas e os cursos por par.

### Francês: conteúdo

- `fr/audio-manifest.js`: Lista que liga cada frase ou palavra em francês ao arquivo de áudio mp3 já gravado. Assim o site toca a voz pronta em vez de gerar na hora.
- `fr/challenges.en.js`: Tradução em inglês dos Desafios de expressões francesas (significado e exemplos), para o site em inglês. Arquivo gerado automaticamente.
- `fr/challenges.js`: Descreve o formato de um Desafio de expressão francesa (expressão, áudio, exemplos, alternativas, recursos externos e situação de publicação) e traz os dados dos desafios.
- `fr/content.en.js`: Textos em inglês do curso de francês (nomes de níveis, módulos, unidades e lições) para quem usa o site em inglês. Arquivo gerado automaticamente.
- `fr/content.js`: Conteúdo-base do curso de francês: níveis, unidades, lições, vocabulário, frases e diálogos só no idioma estudado, cada item com uma chave fixa que guarda o progresso do aluno. O texto em português vem da camada do curso.
- `fr/curriculum-changes.js`: Registra mudanças no currículo (itens fundidos, excluídos, unidades e lições removidas) para o progresso de quem já estuda passar sem perdas pela mudança.
- `fr/dictations.js`: Lista dos ditados do curso de francês (texto em francês por módulo e nível, e se são grátis). O texto de instrução em português vem da camada do curso.

### Francês: conjugação e regras

- `fr/conj-config.js`: Regras de conjugação próprias do francês (tempos verbais, pessoas, auxiliares) entregues ao motor comum de Conjugação. Serve de molde para outros idiomas.
- `fr/conj-games.js`: Dados dos jogos da Conjugação em francês (escolher entre duas formas, como passé composé ou imparfait), com frases, respostas e explicações em português e inglês.
- `fr/conjugation-data.js`: Banco de conjugação do francês: as formas de cada verbo em cada tempo e pessoa, geradas a partir do projeto Verbiste. Usado pela prática de Conjugação.
- `fr/desafios-config.js`: Regras dos Desafios específicas do francês (acentuação, teclado de letras, textos que citam o francês) entregues ao motor comum de Desafios. Serve de molde para o português.
- `fr/ditados-config.js`: Regras dos Ditados específicas do francês (correção, caminho do áudio, versão em inglês das instruções) entregues ao motor comum de Ditados. Serve de molde para o português.
- `fr/lang-hooks.js`: Ganchos do francês: tudo o que muda de um idioma para outro e que o código compartilhado precisa saber (voz, chaves de texto, família de regras, armazenamento). Segue um contrato comum a todos os idiomas.

### Francês: página do site

- `courses/fr-pt-BR/layer.js`: Camada do curso de francês para quem fala português: reúne todo o texto em português (títulos de unidades, lições, vocabulário, diálogos, explicações) que se aplica sobre os dados de francês. É aqui que se edita um texto em português do curso.
- `fr/app.js`: Ponto de partida do aplicativo de francês: liga a voz do francês ao motor comum e junta as peças específicas do idioma (conjugação, trilha, cartões, configurações). Boa parte da lógica real mora em shared/core.
- `fr/index.html`: Página principal do site de francês: monta toda a tela do aplicativo (menus, trilha, revisão, conjugação, desafios, perfil, painéis da professora e do administrador) e carrega em ordem todos os arquivos de código e de estilo compartilhados.
- `fr/service-worker.js`: Trabalhador de fundo do navegador que guarda arquivos do site para abrir mais rápido e, sem internet, mostra a tela de aviso de que falta conexão. Troca de versão sozinho a cada publicação.

### Mandarim

- `courses/zh-pt-BR/layer.js`: Camada do curso de mandarim para quem fala português: reúne todo o texto em português das unidades, lições, vocabulário e histórias, aplicado sobre os dados em chinês. É aqui que se edita um texto em português do curso de mandarim.
- `zh/app.js`: Lógica principal do site de mandarim: busca, trilha e mapa, histórias, exercícios de frase completa com pinyin, revisão de hanzi, radicais, lições de caracteres, ordem dos traços e aprendizado de escrita. (34 funções no mapa)
- `zh/audio-manifest.js`: Lista que liga cada palavra ou frase em chinês ao arquivo de áudio (mp3) já gravado, para o site tocar a voz sem gerar na hora. É gerada automaticamente e não deve ser editada à mão.
- `zh/content.en.js`: Textos em inglês do curso de chinês (títulos de nível, unidade, lições e vocabulário) que se encaixam sobre o conteúdo base para o site em inglês. Gerado automaticamente.
- `zh/content.js`: Conteúdo base do curso de chinês: unidades, lições, palavras, frases e diálogos com hanzi, pinyin, tipos de exercício e chaves fixas de cada item. Sozinho não aparece na tela, pois os textos em português ou inglês entram depois, pela camada do curso.
- `zh/curriculum-changes.js`: Registro de mudanças no currículo do chinês, para levar o progresso de quem já estuda quando um item é fundido, movido ou trocado de lugar.
- `zh/hanzi-data.js`: Banco de caracteres chineses (hanzi) do curso, com pinyin e decomposição por radical; o significado fica na camada do curso. Alimenta os cartões e a prática de escrita.
- `zh/index.html`: Página única do site de chinês: reúne a estrutura de telas (estudo, revisão, perfil, painel da professora, ranking), os estilos e carrega todos os scripts compartilhados e o app.js do chinês, na ordem certa.
- `zh/lang-hooks.js`: Lista de ganchos que dizem ao código comum a todos os idiomas o que é específico do chinês: como falar, pinyin, chaves de texto, revisão de hanzi, etc.
- `zh/service-worker.js`: Programa de apoio do navegador que guarda arquivos do site de chinês em cache e mostra a tela de 'Sem internet' quando a abertura falha. Atualiza o cache a cada publicação.
- `zh/stories.js`: Histórias curtas do curso de chinês (cenas com falas em hanzi e pinyin, personagens e resposta certa), liberadas depois de certas unidades.

### Português

- `pt/app.js`: Configuração e dados do site de português (/pt): voz, som de acerto/erro, chaves de salvamento. É uma cópia enxuta do app do francês, sem aulas por enquanto, usada para Revisão e cartões da professora.
- `pt/audio-manifest.js`: Lista de áudios prontos do português; está vazia porque o /pt ainda não tem aulas e usa a voz do navegador.
- `pt/content.en.js`: Tradução para o inglês dos nomes dos níveis do curso de português (ainda sem aulas).
- `pt/content.js`: Conteúdo-base do curso de português: nasce sem aulas, só estrutura mínima para a trilha mostrar "Em breve".
- `pt/curriculum-changes.js`: Registro de mudanças de currículo do português; está vazio porque ainda não há aulas.
- `pt/index.html`: Página principal do site de português (/pt), em inglês: carrega todos os scripts e estilos compartilhados (Revisão, decks, painel da professora, amigos, ranking). É GERADA a partir da página do francês por um script.
- `pt/lang-hooks.js`: Reúne as diferenças do português para o código comum (voz pt-BR, chaves de texto, regras de teclado e missões). Molde copiado do francês.
- `pt/service-worker.js`: Guarda arquivos do site de português no aparelho para abrir mais rápido e mostra a tela "Sem internet" quando não há conexão; nunca mexe nas chamadas ao banco.
- `pt/tema.css`: Cores da marca do /pt (verde da bandeira do Brasil) nos temas claro e escuro; o resto da paleta é a do francês.

### Registro de idiomas

- `languages/fr/index.html`: Página antiga que só leva quem abre o endereço languages/fr/ para o site de francês em /fr/.
- `languages/index.js`: Guarda só a chave usada para lembrar o último idioma estudado; a lista de idiomas em si vem do registro gerado.
- `languages/registry-api.js`: Funções que respondem perguntas sobre os idiomas do site (pasta, chave de progresso, nome, curso por idioma do site). É a parte escrita à mão que é colada ao registro gerado.
- `languages/registry.js`: Registro único dos idiomas (francês, mandarim, português): nomes, bandeiras, pasta e chaves. Arquivo GERADO por script; não se edita à mão.
- `languages/zh/index.html`: Página antiga de endereço que apenas redireciona quem chega para o site de mandarim em /zh/.

<a id="painel"></a>
## Painel da Professora e Admin

Telas da professora e da administradora: alunos, aulas, avisos, planos, relatórios, mural, Notion, Google Agenda, material de apoio e o sistema de design do painel.

### Estatísticas do painel

- `shared/admin-analytics-calc.js`: Cálculos do painel de estatísticas da professora: retenção por semana, taxas de uso, números técnicos e todos os indicadores. Funções puras, testáveis sem tela. (3 funções no mapa)
- `shared/admin-analytics-ui.js`: Monta o HTML das abas de estatísticas do Painel de Admin (resumo, atividade, exercícios, retenção, dispositivos etc.).
- `shared/admin-analytics.js`: Busca no banco os eventos e perfis do período escolhido e controla as abas e filtros da tela de Analytics do Painel de Admin. (6 funções no mapa)
- `shared/admin-overview-ui.js`: Monta o HTML da Visão Geral (Central de Controle) do Painel de Admin: números principais, gráficos, engajamento, situação dos alunos, revisões, rotinas e alertas. (13 funções no mapa)
- `shared/admin-overview.js`: Busca os dados da Visão Geral do Painel de Admin no banco, calcula a situação dos alunos e liga os cliques (abrir ficha, escrever lembrete). (8 funções no mapa)
- `shared/student-metrics.js`: Único ponto por onde a professora vê números do progresso de uma aluna: chama funções do banco que só devolvem totais, nunca dados brutos. (3 funções no mapa)

### Selos, planos e reports

- `shared/admin-badges-ui.js`: Monta o HTML da aba de selos (badges): catálogo em cartões, tabela de concessões, formulários e janelas de editar. (1 funções no mapa)
- `shared/admin-badges.js`: Tela da administradora para criar selos, concedê-los a contas, editar e retirar; grava nas tabelas de selos do banco. (4 funções no mapa)
- `shared/admin-notifications-ui.js`: Monta o HTML da aba Notificações do Painel de Admin: lista de textos de avisos agrupada por evento, filtros, formulário de nova variante, regra do XP e janela de edição. (7 funções no mapa)
- `shared/admin-notifications.js`: Controla a aba Notificações do Painel de Admin: busca, cria, edita e apaga as variantes de texto dos avisos no banco e liga os botões da tela. (9 funções no mapa)
- `shared/cartao-tipos.js`: Tipos de cartão, rótulos de idioma de cada lado e a janela "editar reinicia o progresso", usados no "Adicionar cartão" da aluna e no Painel > Cartões.
- `shared/admin-panel.js`: Faz a troca entre as abas do Painel de Admin (Visão Geral, Analytics, Notificações, Reports, Planos, Privacidade), mostrando só uma por vez. (1 funções no mapa)
- `shared/admin-plans-ui.js`: Monta o HTML da aba Planos: busca de conta, interruptores de plano (Premium, Professora) e a tabela do que cada plano libera. (3 funções no mapa)
- `shared/admin-premium.js`: Controla a aba Planos do Painel de Admin: busca contas, dá ou tira planos e edita a tabela de permissões pelas funções do banco. (7 funções no mapa)
- `shared/admin-reports-ui.js`: Monta o HTML da aba Reports: linhas da tabela, resposta enviada e janela de detalhe de cada relato de erro ou sugestão. (3 funções no mapa)
- `shared/admin-reports.js`: Controla a aba Reports do Painel de Admin: lista, filtra e edita os relatos de erro e sugestão e envia respostas por e-mail com confirmação. (8 funções no mapa)

### Alunos e convites

- `shared/admin-reminder-ui.js`: Monta o HTML da janela "Escrever lembrete" e os rascunhos de texto (no idioma do site da aluna) que a professora pode enviar. (2 funções no mapa)
- `shared/admin-reminder.js`: Abre a janela de lembrete, pergunta ao banco se pode enviar e envia o lembrete pela função do servidor, que confere tudo de novo. (2 funções no mapa)
- `shared/admin-students.js`: Tela da aba Alunos da professora: quadro geral da turma com situação de cada aluno e a ficha individual, com vínculo e atividade. (8 funções no mapa)
- `shared/profile-placeholders.js`: Troca marcadores como {nome} e {nacionalidade} nos textos da trilha pelos dados do perfil da pessoa, no idioma certo.
- `shared/progresso-trazer.js`: Janela 'Trazer meu progresso': a aluna cola o código gerado no artifact antigo do Banco de Revisão e o site marca os cartões já estudados, sem dar XP. (1 funções no mapa)
- `shared/teacher-invites.js`: Convite de aluno pela professora: busca por nome ou @, link de convite por idioma, convites pendentes e a faixa de aceitar ou recusar do lado do aluno. (10 funções no mapa)
- `shared/teacher-roster.js`: Cadastro de alunos na aba Alunos: abas Com conta, Ainda sem conta e Ex-alunos, janela de ficha, convite por ficha e arquivamento. (12 funções no mapa)
- `shared/teacher-students-ui.js`: Peças de tela da aba Alunos da professora: quadro com situação (em dia, atenção, parado), ficha completa, atividade, fila, progresso, aulas e decks. (12 funções no mapa)

### Aulas e conexões

- `shared/admin-class-logs.js`: Tela da professora para registrar e listar aulas dadas (tópico, dever de casa, presença, observações), com calendário e filtros por aluno ou turma. (8 funções no mapa)
- `shared/google-calendar.js`: Caixa de Google Agenda no painel da professora: conecta a agenda, lista eventos para revisar, escolhe a quem pertencem e mostra os que ficaram fora do site. (12 funções no mapa)
- `shared/mural.js`: Mural estilo Classroom: feed de avisos e comentários, capa, pessoas, links de aula (Meet e caderno), próximas aulas e entrada em turma, para aluna e professora. (33 funções no mapa)
- `shared/notion-sync.js`: Caixa da professora para conectar o Notion e trazer as aulas registradas lá para o site, em um só sentido, com listas para aprovar e revisar. (4 funções no mapa)
- `shared/teacher-class-logs.js`: Histórico de aulas da professora: buscar, criar e editar registros de aula, presença, calendário do mês e link da agenda para colar no Google Agenda. (13 funções no mapa)

### Cartões da professora

- `shared/admin-flashcards.js`: Tela da professora para criar, editar, mover e apagar cartões de estudo dos alunos, escolhendo decks e destinos. (10 funções no mapa)
- `shared/desafios-admin.js`: (fora do index.html: só chega quando a admin abre os Desafios, por `garantirDesafiosAdmin`) Parte da professora nos Desafios: conferência de qualidade, aprovar e publicar, editar cada tipo, prévia, filtros e importação de lote em JSON. (31 funções no mapa)
- `shared/teacher-cards-ui.js`: Peças de tela (texto HTML) da aba Cartões da professora: escolha de alunos, destino, criação, filtros, linhas e paginação. (7 funções no mapa)
- `shared/teacher-flashcards.js`: Cartões feitos pela professora para as alunas: buscar, criar, editar, enviar mídia e pedir áudio gerado por voz. (8 funções no mapa)

### Material de apoio

- `shared/admin-support-materials.js`: Tela de autoria do Material de apoio: a professora envia texto, link ou arquivo para alunos e edita ou apaga o que enviou. (8 funções no mapa)
- `shared/support-materials-view.js`: Tela do aluno com o Material de apoio enviado pela professora, só para leitura. (1 funções no mapa)
- `shared/teacher-materials-ui.js`: Peças de tela do Material de apoio no painel da professora: lista agrupada por material, filtros, formulário e janela de edição. (7 funções no mapa)
- `shared/teacher-support-materials.js`: Material de apoio da professora (texto, link e arquivo): buscar, criar, editar, enviar arquivo e abrir por link temporário. (7 funções no mapa)

### Permissões e navegação

- `shared/painel/guia-de-estilo.html`: Página de consulta que mostra, com exemplos prontos, todas as peças visuais do painel da professora e do admin (botões, selos, abas, tabelas, avisos). Serve de catálogo: peça nova entra aqui antes de aparecer nas telas.
- `shared/painel-carregador.js`: Baixa os arquivos do Painel da professora e do Admin só para quem é professora/admin, ao abrir o painel (a aluna nunca baixa; Etapa 3 da abertura mais leve).
- `shared/painel/painel-ui.js`: Comportamento das peças interativas do painel (menus, janelas, seleções, avisos, questionário), tudo dentro de window.PainelUI para não conflitar com o resto do site.
- `shared/permissions.js`: Descobre os papéis e permissões da conta logada (aluna, professora, admin, planos) para o site decidir o que mostrar; quem barra de verdade é o banco.
- `shared/privacy-draft.js`: Texto do rascunho da política de privacidade, em português, exibido só para a admin na aba Privacidade do Painel de Admin, para revisão do advogado.
- `shared/roles.js`: Lê o papel de cada conta (aluno, professora, admin) e os vínculos entre alunos e professoras. Também cuida de criar e remover vínculo e de buscar perfis pelo @. (6 funções no mapa)
- `shared/teacher-panel.js`: Navegação do painel da professora e do painel do aluno: sino de avisos, Minhas aulas, Revisão da turma e visibilidade dos itens de menu. (16 funções no mapa)

<a id="revisao"></a>
## Revisão, Cartões e Decks

Memória dos cartões (FSRS), editor de cartões, decks, tags, importação do Anki, Banco de Revisão da professora e a fila de estudo.

### Anki

- `shared/anki-export.js`: Exporta os cartões para um arquivo .apkg do Anki, montando o banco SQLite e o pacote com mídia. (6 funções no mapa)
- `shared/anki-import-ui.js`: Telas da importação de Anki: escolher arquivo, carregando, resumo com seleção de cartões, confirmação e resultado, sem gravar nada antes do clique final. (11 funções no mapa)
- `shared/anki-import.js`: Converte as notas do Anki para o modelo de cartões do site, classifica tipos, evita duplicados e grava em lotes. (14 funções no mapa)
- `shared/anki-parser.js`: Lê um arquivo .apkg do Anki e devolve os dados crus (notas, modelos, baralhos, mídia), sem conhecer o modelo do site. (2 funções no mapa)

### Editor de cartões

- `shared/flashcard-cloze-editor.js`: Editor visual de cartões de completar a frase: a professora seleciona um trecho, cria e edita lacunas, e o código valida a estrutura. (14 funções no mapa)
- `shared/flashcard-editor-state.js`: Guarda e converte o estado interno do editor de cartões (campos, cartão novo, cartão salvo, formato antigo) sem mexer na tela nem salvar. (6 funções no mapa)
- `shared/flashcard-field-audio-recorder.js`: Gravador de áudio usado na edição de um campo do cartão: pede o microfone, grava, limita o tempo e entrega o arquivo pronto para guardar. (3 funções no mapa)
- `shared/flashcard-field-editor.js`: Monta e liga a tela de edição dos campos de um cartão (texto, imagem e áudio gravado, enviado ou gerado por voz), usada ao criar e editar cartões. (11 funções no mapa)
- `shared/flashcard-mc-editor.js`: Editor de cartões de múltipla escolha: valida as opções, converte um cartão comum nesse tipo e desenha o formulário. (4 funções no mapa)
- `shared/flashcard-model.js`: Coração do modelo de cartões: define campos, tipos (normal, lacuna, digitar, múltipla escolha), valida notas, tags e áudio/imagem e transforma cada nota nos cartões que o aluno vê. (21 funções no mapa)
- `shared/flashcard-native-persistence.js`: Prepara o salvamento dos cartões no formato novo (nota com campos): valida o estado do editor, converte cartões antigos e importados e gera as colunas gravadas no banco. (10 funções no mapa)
- `shared/flashcard-preview.js`: Mostra a prévia de como o cartão vai aparecer para a aluna antes de salvar, com tratamento de erro quando a nota está incompleta. (5 funções no mapa)
- `shared/flashcard-tags-editor.js`: Pequeno componente que monta o campo de tags (etiquetas) de uma nota de cartão. (1 funções no mapa)
- `shared/flashcard-typeanswer-editor.js`: Editor de cartões em que o aluno digita a resposta: valida a estrutura, converte o cartão para esse tipo e desenha o formulário. (4 funções no mapa)

### Decks e tags

- `shared/deck-browser.js`: Telas de Decks: tabela de decks, tela de um deck, adicionar cartão, criar, renomear, apagar, importar e o Painel de cartões com busca, etiquetas e ações em lote. (36 funções no mapa)
- `shared/deck-data.js`: Conversa com o banco de dados sobre decks: busca, cria, renomeia, move e apaga decks pessoais, do curso e da professora, conferindo as regras antes. (16 funções no mapa)
- `shared/deck-engine.js`: Regras puras da árvore de decks (quem é pai de quem, onde um cartão pode ficar, o que pode ser movido ou apagado), sem acessar a internet. (10 funções no mapa)
- `shared/my-courses.js`: Gerencia os cursos da pessoa: lista os disponíveis, troca de curso, escolha do primeiro curso e menu de cursos. (7 funções no mapa)
- `shared/public-deck.js`: Tela de deck público: mostra as notas de um deck compartilhado por link, deixa abrir cada uma em prévia, importar para os próprios cartões e publicar o seu deck. (7 funções no mapa)
- `shared/tag-manager.js`: Painel para renomear e excluir Tags em lote nos cartões da própria aluna ou nos da professora, com prévia do que muda e atualização do estado local. (5 funções no mapa)

### Memória e fila de estudo

- `shared/card-variants.js`: Guarda o progresso de estudo por palavra (e não por posição) quando um cartão da trilha troca de palavra conforme o idioma do site, por exemplo 'brasileiro' no português e 'americano' no inglês. Assim o histórico de uma palavra nunca passa para outra.
- `shared/fsrs.js`: Algoritmo FSRS de repetição espaçada: calcula quando cada cartão deve voltar, aplica a nota (Errei, Difícil, Bom, Fácil) e migra cartões antigos para esse modelo. (4 funções no mapa)
- `shared/lang-card-memory.js`: Guarda a memória de estudo dos cartões da professora e dos cartões próprios separada por idioma estudado, para o progresso não se misturar.
- `shared/review-milestone.js`: Escolhe quais cartões entram na sessão de Revisão do módulo (até 20, por necessidade) e explica o motivo de cada um. Só decide, não mexe na tela nem na rede. (3 funções no mapa)
- `shared/srs.js`: Utilitários de fila e datas da memória (cartões do dia, novos, XP por nota) e a ponte que liga os exercícios das lições ao motor de memória. (1 funções no mapa)
- `shared/study-queue.js`: Fila central de estudo: decide quais cartões cada modo de estudo (Flashcard, Palavras Difíceis, Speed, Combinar) recebe, num só lugar para todos os idiomas. (1 funções no mapa)

### Banco de Revisão

- `shared/review-bank-class.js`: Modo aula do Banco de Revisão, em tela cheia: a professora passa Récap ou itens com o aluno e anota Errei, Difícil, Bom ou Fácil, o que atualiza o agendamento.
- `shared/review-bank-import.js`: Importa para o site os dados do Banco de Revisão antigo (arquivo .json): alunos, itens, Récaps e respostas, sem duplicar o que já existe. (2 funções no mapa)
- `shared/review-bank-model.js`: Regras do Banco de Revisão sem tela nem rede: transforma item em cartão, decide geração automática, agenda e escolhe o Récap, calcula estatísticas e monta o Manual. (1 funções no mapa)
- `shared/review-bank-student.js`: Lado da aluna do Banco de Revisão: aplica no estudo dela as notas que a professora deu no Modo aula e busca cartões novos da professora ao voltar para a aba. (1 funções no mapa)
- `shared/review-bank.js`: Tela do Banco de Revisão da professora: lista de alunos, itens (pendentes, aprovados, cortados), Récap, estatísticas, pedidos das alunas, Visão geral e Manual. (9 funções no mapa)
- `shared/review-request.js`: Menu de três pontinhos do cartão da professora na Revisão: a aluna pede para cortar, sugere correção ou avisa que parece errado. O pedido vai para a professora decidir. (3 funções no mapa)

### Telas de Revisão

- `shared/core/revisao-cartoes.js`: Desenha os cartões da Revisão (normal, lacuna e digitar a resposta) e atualiza o texto dos cartões da trilha, igual para todos os sites. (6 funções no mapa)
- `shared/core/revisao-decks.js`: Cuida da revisão e dos decks: monta a fila, abre a sessão, mostra resumo, faixa de cartões da professora, notas FSRS e filtros. Igual em todos os sites. (20 funções no mapa)
- `shared/review-answer-extras.js`: Extras da Revisão para cartões da professora: mostra a Observação depois da resposta e julga a resposta digitada em francês como certa, quase ou errada.
- `shared/review-extras.js`: Extras da aba Revisão: total de cartões de hoje com tempo estimado, sessão de 5 minutos, semana de revisão com meta de 5 dias, recordes dos jogos e força da memória de cada Deck. (5 funções no mapa)
- `shared/translation-compare.js`: Corrige de forma aproximada o desafio "Ouça e traduza": compara as palavras de conteúdo da resposta com as traduções de referência, em português do Brasil e em inglês, e tenta pegar erro de concordância de pronome e verbo.

### Cartões da aluna

- `shared/my-flashcards.js`: Tela 'Meus Cartões': a própria aluna cria, edita, arquiva, exporta e importa seus cartões de estudo, inclusive com mídia, respeitando o limite do plano. (16 funções no mapa)
- `shared/own-flashcards.js`: Acesso ao banco para os cartões que a própria conta cria: listar, criar, arquivar, editar, apagar e enviar imagens e áudios. (1 funções no mapa)

<a id="licoes"></a>
## Miolo comum: lições, trilha e jogos

Lógica compartilhada por todos os idiomas: lições, exercícios, diálogos, trilha, módulos, Desafios, Ditados, Conjugação, gramática e comparação de respostas.

### Exercícios da lição

- `shared/core/conclusao.js`: Monta o HTML da tela única de conclusão (ícone, título, resultados, corpo livre e botões), usada por lições, Revisão e Conjugação em todos os sites. (1 funções no mapa)
- `shared/core/exercicios-licao.js`: Exercícios de lição: reconhecimento de vocabulário, jogo de pares, jogo de velocidade, passos de conceito, foco da lição e XP por exercício. (16 funções no mapa)
- `shared/core/gramatica-cenario.js`: Motor da unidade de Gramática (explicação em blocos, exercícios e tabela de conjugação) e do exercício de Cenário ('o que você diria nesta situação?'), válido para todos os sites. (6 funções no mapa)
- `shared/core/licao-base.js`: Base da lição e da Revisão: configurações, finalizar lição, Revisão e Revisão rápida, painel de resposta, atalhos de Enter e escolha do passo atual. (9 funções no mapa)
- `shared/core/licao-dialogo.js`: Passo de diálogo da lição (áudio em sequência, falas) e a tela 'Você entendeu?', que checa a compreensão do diálogo. (3 funções no mapa)
- `shared/core/licao-exercicios.js`: Exercícios da lição (múltipla escolha, digitar vocabulário, lacuna e ordenar frase), com dica, explicação do erro e montagem do conjunto de perguntas. (9 funções no mapa)
- `shared/core/licao-feedback.js`: Mostra onde o aluno errou ao digitar: compara letra a letra e palavra a palavra e desenha as marcas de erro nos exercícios da lição. Vale para todos os sites. (3 funções no mapa)
- `shared/core/painel-resposta.js`: Desenha o painel de resposta único do site (certo, quase, erro ou 'Não sei') com a frase certa, tradução e botão Continuar, na voz da professora.

### Trilha e módulos

- `shared/checkpoint-exam.js`: Monta a fila de perguntas da prova do Ponto de verificação e do Teste de Nível (palavras, frases e compreensão auditiva) e dá a nota de cada resposta. Não usa tela nem estado, por isso é fácil de testar. (2 funções no mapa)
- `shared/core/modulos-niveis.js`: Cuida de módulos e níveis da trilha: seletor de nível, mapa por módulos, Ponto de verificação, Revisão do módulo, Teste de Nível e a tela de módulo concluído. Código comum a fr, zh e pt. (21 funções no mapa)
- `shared/core/trilha-licao.js`: Cuida da trilha e da lição: grade de unidades, abertura da unidade, passos, progresso, unidade concluída e o conteúdo já visto pelo aluno. (10 funções no mapa)
- `shared/course-layer.js`: Separa o conteúdo-base do idioma estudado do texto na língua do aluno (títulos, traduções, explicações), com funções para extrair, tirar e aplicar essa camada.
- `shared/course-storage.js`: Descobre em que lugar do progresso salvo mora cada curso (idioma estudado + idioma do site), mantendo os cursos antigos nas chaves de sempre.
- `shared/study-trail-model.js`: Monta em memória os cartões da trilha de estudo a partir do conteúdo das unidades (palavra e frase, com frente e verso) e junta com o progresso salvo, tratando renomeações e fusões de unidade. (16 funções no mapa)
- `shared/trail-map.js`: Desenha o modo "Mapa" da trilha de estudo (nós de unidades, revisões, pontos de verificação e histórias) e o botão que alterna entre Trilha e Mapa; vale para francês e mandarim. (3 funções no mapa)
- `shared/trail-state-model.js`: Regras puras (sem tela, sem rede) para dizer quais unidades da trilha estão abertas, concluídas ou puladas e qual é a próxima lição; francês e mandarim usam o mesmo cálculo. (3 funções no mapa)

### Progresso salvo

- `shared/account-progress.js`: Junta, sem perder nada, o que pertence à conta (sequência de dias, recorde, lições do dia) somando os cursos da pessoa. Funções puras, sem tela nem rede.
- `shared/core/curriculo-progresso.js`: Aplica mudanças de currículo ao salvar e ao carregar o progresso (trocas de id, fusões de unidades), igual para todos os sites, na ordem certa. (1 funções no mapa)
- `shared/core/estado-salvar.js`: Salva e carrega o progresso do aluno (serializar e aplicar o estado), junta a memória dos cartões por idioma e calcula as métricas das conquistas. (6 funções no mapa)
- `shared/core/estado-trilha-desafios.js`: Arquivo grande com estado e salvamento, mapa da trilha, missões e Desafios do dia, comemorações, confete, mapa de atividade e tela de Progresso, comum a fr, zh e pt. (31 funções no mapa)
- `shared/recomecar-curso.js`: Recomeçar o curso do zero (feito no servidor, com opção de desfazer) e janela de retomada para quem volta depois de 60 dias parado.

### Jogos e conjugação

- `shared/conj-games.js`: Motor comum dos Jogos da Conjugação: o aluno escolhe entre duas formas (ex.: passé composé ou imparfait) numa frase com lacuna e depois vê a explicação, a linha do tempo, a tradução e o áudio. Os dados vêm de cada idioma. (2 funções no mapa)
- `shared/conjugacao.js`: Tela de Conjugação comum aos sites: escolha de verbos e tempos, busca, prática com correção (certa, quase, errada), teclado de letras, dica, resultado e abas Praticar e Jogos. (19 funções no mapa)

### Desafios e ditados

- `shared/challenge-policy.js`: Guarda a política de Desafios por escopo de conteúdo (nível, módulo, unidade, lição) e um checklist para decidir, categoria por categoria, o que é aberto a todos e o que é Premium. Não mexe no banco nem na tela. (1 funções no mapa)
- `shared/desafios-telas.js`: Telas do aluno nos Desafios: categorias, lista, álbum de Expressões, players de cada tipo, devolutiva e a linha de desafios de cada módulo na trilha. (35 funções no mapa)
- `shared/desafios.js`: Motor dos Desafios: carrega do banco, regras Grátis x Premium, textos, revisão espaçada, Expressão do dia e correção de Ouça e traduza, acentuação e completar a frase. (13 funções no mapa)
- `shared/ditados.js`: Motor dos Ditados: lista, player de áudio guiado, correção palavra a palavra, resultado com erros marcados e registro das tentativas. (14 funções no mapa)

### Famílias de idiomas

- `shared/core/familias/latina-idiomas.js`: Configuração do português do Brasil como idioma estudado para a família latina. Ainda não é carregado por nenhuma página; fica guardado até o site /pt precisar.
- `shared/core/familias/latina-licao.js`: Peças da lição que dependem de como as línguas latinas se escrevem: reconhecer o artigo no começo do termo e destacar palavras do vocabulário nos diálogos. (2 funções no mapa)
- `shared/core/familias/latina.js`: Regras da família latina em funções puras: acentos, comparação tolerante a acento, correção de ditado e teclado de acentos. O que muda por idioma vem de um objeto de configuração.
- `shared/core/familias/portugues-variantes.js`: Trata respostas em português de Portugal quando o curso ensina o do Brasil: a resposta vira 'Quase' e a devolutiva mostra a forma brasileira.
- `shared/core/lang-hooks-contrato.js`: Lista única dos 'ganchos' que cada site declara para dizer o que muda de idioma para idioma, com tipo, padrão neutro e uso. Também confere se o site preencheu o que é obrigatório. (4 funções no mapa)

### Funções comuns fr e zh

- `shared/core/app-comum.js`: Reúne o que fr e zh tinham igual no começo do app: estado da lição e da Revisão rápida, filas de elogio, constantes das notas e as ligações de botões e atalhos de teclado da casca do aplicativo. (8 funções no mapa)
- `shared/core/quase-iguais-chaves.js`: Reúne funções que eram quase iguais no francês e no mandarim e só mudavam o texto ou valor por idioma: botão 'Não sei', jogo de ligar, gráfico, áudio e diálogos. (9 funções no mapa)
- `shared/core/quase-iguais-dados.js`: Reúne duas funções comuns que só dependem dos dados de cada idioma: sorteio das missões do dia e contadores diários.
- `shared/core/quase-iguais-pinyin.js`: Reúne exercícios de explicação, verdadeiro ou falso e múltipla escolha que no mandarim mostram o pinyin (leitura em letras) e no francês não. (3 funções no mapa)
- `shared/core/quase-iguais-simples.js`: Reúne funções simples comuns de áudio, rótulos, passos e abertura de sessões de revisão, antes duplicadas em fr e zh. (4 funções no mapa)
- `shared/core/quase-iguais-textos.js`: Reúne funções comuns de XP, jogo de velocidade, ligar pares e telas de lição e unidade concluídas, com textos que mudam por idioma. (5 funções no mapa)

### Som, voz e motivação

- `shared/activity-focus.js`: Esconde menus e topo (modo foco) quando a pessoa está numa sessão de Revisão, Conjugação, Desafios ou Ditado, e põe a barra com botão de sair.
- `shared/core/audio-fala.js`: Cuida do som de acerto e erro, do aquecimento da voz (TTS) e dos botões de áudio, em código comum aos sites. (2 funções no mapa)
- `shared/core/boas-vindas.js`: Mostra as boas-vindas da Prof. Brune na primeira lição de cada curso: um cartão antes da primeira palavra e um recado na tela de lição concluída, com sequência, Revisão e XP reais. (4 funções no mapa)
- `shared/core/gamificacao.js`: Conquistas, comemorações de sequência (ofensiva) e missões do dia: mostra as celebrações, confere missões cumpridas e libera selos. (7 funções no mapa)
- `shared/core/midia-segura.js`: Confere se o endereço de uma imagem ou áudio de um cartão é seguro antes de colocá-lo na página, evitando que um cartão malicioso rode código. (1 funções no mapa)
- `shared/core/voz.js`: Faz o site falar o idioma estudado, usando mp3 já gravado ou a voz do navegador, e tira as dicas de pronúncia entre barras para a voz não ler. (2 funções no mapa)
- `shared/janelas-movimento.js`: Pequenos ajustes de movimento e animação das janelas de sequência e XP no topo.

<a id="conta"></a>
## Conta, amigos e motivação

Login, perfil, amigos, ranking, XP, selos, notificações, push, consentimento, idade, exclusão de conta e janelas do topo.

### Login e perfil

- `shared/account-delete.js`: Janela de "Excluir minha conta" nas Configurações da aluna: pede confirmação e chama o servidor. Professora e administradora não veem o botão.
- `shared/age-ack.js`: Mostra a janela de confirmação de idade para quem já tinha conta antes da regra e grava a confirmação no perfil privado. (4 funções no mapa)
- `shared/app-identity.js`: Guarda o nome e a identidade do produto (gerado por script) para qualquer tela exibir sem repetir o texto.
- `shared/auth.js`: Cuida de login, convidado, perfil e idioma da conta, e de salvar e carregar o progresso do aluno no Supabase, incluindo XP e selos. (16 funções no mapa)
- `shared/profile.js`: Tela 'Meu Perfil': foto, nome, @, bio, idiomas em estudo, sequência, XP e conquistas em destaque, com janela para editar o perfil. (5 funções no mapa)
- `shared/public-profile.js`: Perfil público de uma pessoa (por link ou pelo Ranking), com cartões públicos que quem vê pode escolher e importar para si. (5 funções no mapa)
- `shared/username-choice.js`: Janela que aparece uma única vez no primeiro acesso para a pessoa escolher seu nome e seu @ (sugerido a partir do nome), com as regras de formato do @. (4 funções no mapa)

### Idioma do site

- `shared/language-pref.js`: Descobre e guarda o idioma que a pessoa está estudando e o idioma do site da conta, e junta metadados do progresso. (3 funções no mapa)
- `shared/language-switcher.js`: Menu da bandeira que permite trocar de idioma de estudo (francês, mandarim, português) dentro do site. (3 funções no mapa)

### Conquistas e selos

- `shared/badge-tracks-app.js`: Liga o catálogo de conquistas com níveis ao estado do app, ao idioma e às telas, e carrega dados de amigos, pódio e missões em dupla. (11 funções no mapa)
- `shared/badge-tracks.js`: Catálogo puro das conquistas com níveis (bronze, prata, ouro): trilhas, metas e regras, igual para todos os sites.
- `shared/selos.js`: Desenha os selos das conquistas (formato pela trilha, cor da borda pelo nível, borda preenchida pelo progresso) e busca a data em que a aluna ganhou cada conquista. (4 funções no mapa)

### Amigos e ranking

- `shared/compartilhar.js` (+ `.css`): Gaveta comum de compartilhar link (WhatsApp, Copiar link, QR code, Mais opções), `Compartilhar.abrir({url, texto, titulo})`; usada no convite de Amigos, convite e ficha da professora, link da turma, deck público e exportar cartões (2026-12-19).
- `shared/friends.js`: Tela e lógica de Amigos: pedidos, lista, sugestões, QR code, ranking da semana, missão em dupla, cutucar, avisos por push e preferências. (42 funções no mapa)
- `shared/leaderboard.js`: Telas de Ranking: geral, de amigos e da turma, com pódio, duelo, selos ganhos e animação quando a posição muda. (9 funções no mapa)

### Avisos e notificações

- `shared/notification-preferences.js`: Tela de Configurações > Notificações: interruptores gerais, horário silencioso e matriz por categoria de aviso (sino, push no celular e e-mail). (1 funções no mapa)
- `shared/notifications.js`: Motor de avisos dentro do site: dispara avisos na hora (XP, conquista, missão, sequência), evita excesso de avisos e desenha o sino com a lista de avisos. (4 funções no mapa)
- `shared/novidades.js`: Janela de novidades que explica uma mudança visível uma única vez para cada pessoa, com desenho, frase curta, 'Saiba mais' e 'Entendi'.
- `shared/push-convite.js`: Convite e ajuda passo a passo para ligar os alertas no celular (push): caixa fixa nas Configurações e convite depois de concluir lições.
- `shared/push.js`: Inscreve e desinscreve este navegador nos alertas push (Web Push); o envio de verdade é feito pelo servidor. (1 funções no mapa)
- `shared/reports.js`: Sistema de relatos de erro e sugestões (bandeira): captura o contexto da tela, limita a frequência de envios e grava o relato no banco para a professora ler. (7 funções no mapa)

### Medição e cookies

- `shared/analytics-metrics.js`: Regras puras de contagem das métricas de estudo: cartões por estado e conteúdos (notas) estudados, sem tela nem rede. (4 funções no mapa)
- `shared/analytics.js`: Registra eventos de uso (aberturas e conclusões) na tabela de métricas, sem nunca atrapalhar o aluno se der erro. (3 funções no mapa)
- `shared/consent.js`: Mostra o aviso de cookies e só carrega o Google Analytics depois que a pessoa aceita. Tem a janela de Preferências com a chave 'Medição de visitas', que nasce desligada.

### Sequência e XP

- `shared/janelas-topo.js`: Janelas do topo do site: a da sequência de dias (fogo) e a do XP da semana, com recorde e histórico das últimas semanas.
- `shared/topbar-stats.js`: Atualiza os contadores de sequência (fogo) e XP (estrela) no topo, fazendo o número subir da posição atual até o novo com uma animação rápida. (2 funções no mapa)
- `shared/xp-semana.js`: Faz o contador de XP do topo mostrar o XP da semana (igual ao Ranking) e abre uma janelinha com a semana atual e as três anteriores, juntando o que veio do servidor com o que foi ganho agora.

<a id="estilos"></a>
## Estilos visuais

Folhas de estilo (cores, tamanhos, aparência) compartilhadas e específicas de cada site.

### Painel da professora

- `shared/admin-overview.css`: Estilos da tela Visão Geral do Painel de Admin (Central de Controle): filtros, gráficos e blocos, usando as cores do painel que mudam com o site e o tema.
- `shared/aulas-painel.css`: Estilos das caixas de Alunos, Turmas, Nova aula e Aulas registradas no painel da professora, no mesmo visual das caixas do Notion.
- `shared/notion-sync.css`: Visual da caixa "Conectar Notion" no painel da professora: arruma o cabeçalho que abre e fecha e o conteúdo dentro dela.
- `shared/painel/guia-paletas.css`: Cópia das cores dos sites de francês e de chinês (claro e escuro), usada só para o guia de estilo funcionar sozinho. Nas telas reais as cores vêm das próprias páginas dos cursos.
- `shared/painel/painel-componentes.css`: Estilos das peças do painel que o Pico CSS não traz: selos, alertas, abas, avatares, indicadores e padrões de página. Tudo vale só dentro da área do painel e usa as cores definidas nos tokens.
- `shared/painel/painel-tokens.css`: Define os "tokens" do painel (nomes de cores, raios e fonte) lendo as cores que o site já tem, para o painel combinar com cada curso e com o tema claro ou escuro sem criar cor nova.
- `shared/review-bank.css`: Estilos do Banco de Revisão (cartões da professora): caixas coloridas da marca, respostas certas em azul e erros em vermelho, nos dois temas.
- `shared/teacher-roster.css`: Estilo do cadastro de alunos na aba Alunos do painel da professora: etiquetas e esconder blocos conforme a aba.

### Lição e exercícios

- `shared/audio-btn.css`: Estilo do botão redondo de som (🔊) usado ao lado de palavras e frases, em todos os sites, com um tamanho médio para os Desafios.
- `shared/boas-vindas.css`: Estilos da tela de boas-vindas da primeira lição do curso, com a foto da professora e a mensagem de abertura.
- `shared/combinar-audio.css`: Estilos da opção 'Com áudio' no exercício de combinar pares e do ícone de som nas cartas.
- `shared/conclusao.css`: Estilos da tela única de conclusão (lição, unidade ou módulo concluído), com ícone, título, cartões de resultado e botões.
- `shared/gramatica-cenario.css`: Estilos das tabelas de gramática, do exercício de digitar e do exercício de cenário, iguais em todos os sites.
- `shared/licao-feedback.css`: Estilos de 'Sua resposta' nos exercícios de digitar, marcando em vermelho a letra errada ou que faltou.
- `shared/modulos-niveis.css`: Estilos do sistema de módulos e níveis da trilha: blocos, chips de pular e pontos de checagem, iguais em todos os sites.
- `shared/painel-resposta.css`: Visual do painel que aparece depois de cada resposta: verde para acerto, vermelho para erro, com a explicação da Prof. Brune e o botão Continuar.

### Desafios e jogos

- `shared/conjugacao.css`: Estilos da tela de Conjugação (prática de verbos, busca e jogos), usados hoje pelo francês e prontos para o português.
- `shared/desafios.css`: Estilos da área de Desafios: lista, álbum, players de áudio, devolutiva da resposta, parte da professora e modo foco. Comum aos sites.
- `shared/ditados.css`: Estilos da tela de Ditados: lista, cartões e a linguagem visual das atividades, compartilhados entre os sites que têm a tela.
- `shared/telas-jogo.css`: Estilos comuns das telas com cara de jogo: cartão do Perfil, quadro do Progresso, pódio do Ranking, Amigos e lista do sino.

### Telas comuns do app

- `shared/meta-diaria.css`: Estilos das duas partes (lições e revisão) da caixa de meta de hoje na aba Estudo.
- `shared/mural-classroom.css`: Estilos do Mural no estilo Google Classroom, com menu da professora, turmas e alunos, usando as cores dos sites.
- `shared/paineis-config.css`: Estilos comuns a todos os sites para Perfil, Configurações, múltipla escolha das lições e painéis da professora e do aluno (aulas, presença, mural, convites, escolha do @, modo foco).
- `shared/progresso-ranking.css`: Estilos comuns das telas de Progresso, Meu Perfil, Amigos e Ranking: números, conquistas, ranking de amigos e janela do perfil público.
- `shared/revisao-decks.css`: Estilos comuns da Revisão e dos Decks: totais do dia, faixa de cartões da professora, navegador de decks e janelas de adicionar, painel e configurar.
- `shared/revisao-teclado.css`: Estilo das dicas de teclado na Revisão: números 1 a 4 nos botões de nota e nas opções, que só aparecem com mouse e teclado.

### Janelas e avisos

- `shared/age-ack.css`: Estilos da janela que pede a confirmação de idade: fundo escurecido, posição no centro e a caixinha de marcar. Reaproveita as peças das janelas do topo.
- `shared/avisos-acao.css`: Estilos dos avisos rápidos com botão (como o 'Desfazer') e da linha de reserva com o e-mail e 'Copiar e-mail' no botão de falar com a professora.
- `shared/consent.css`: Estilos do aviso de cookies e da janela de preferências, com os botões Recusar e Aceitar do mesmo tamanho. Funciona também nas páginas simples fora do app.
- `shared/janelas-topo.css`: Estilos das janelinhas do topo da sequência (🔥) e do XP da semana (⭐), com o mesmo desenho e as cores da marca.
- `shared/novidades.css`: Estilo da janelinha de novidades que avisa a aluna de mudanças no site: cores do desenho, animações e layout, igual em todos os sites e nos temas claro e escuro.
- `shared/push-convite.css`: Estilo da ajuda e do convite para ativar os alertas no celular, usando as cores de cada site.
- `shared/recomecar-curso.css`: Estilo da área de recomeçar o curso do zero e da retomada guiada, incluindo o botão de desfazer.
- `shared/selos.css`: Cores e layout dos selos das conquistas e do passaporte do Perfil: formato por trilha, cor da borda por nível e ouro no nível máximo.
- `shared/sem-internet.css`: Estilo do aviso "Você está sem internet" que cobre o site quando a conexão cai, usando só as cores já existentes.

### Menus e movimento

- `shared/menus.css`: Estilos dos menus suspensos do app, que abrem para cima quando não há espaço embaixo.
- `shared/movimento.css`: Estilos de movimento comuns aos sites: tempos e curvas das animações, discretas no dia a dia e com festa só em momentos raros.

<a id="base"></a>
## Base técnica do site

Peças de apoio usadas em todo lugar: conexão com o Supabase, rotas, tema claro/escuro, avisos na tela, menus, janelas, abas, PWA e utilitários.

### Conexão e segurança

- `shared/anti-moldura.js`: Impede que outro site mostre este dentro de uma moldura para enganar cliques (clickjacking), escondendo a página nesse caso.
- `shared/pwa.js`: Registra o service worker que guarda o site para funcionar como aplicativo e avisa quando existe uma versão nova do site.
- `shared/router.js`: Faz o botão Voltar e Avançar do navegador funcionar dentro do site, transformando cada tela em um endereço com # e desenhando a tela certa quando o endereço muda. (3 funções no mapa)
- `shared/sem-internet.js`: Mostra um aviso por cima do site quando a internet cai com ele aberto e o tira sozinho quando volta, sem perder a lição em andamento. Relê o progresso se ele ainda não tinha sido confirmado.
- `shared/supabase-client.js`: Cria a conexão única com o Supabase (banco e login) usada por todos os sites de idioma.

### Peças de tela

- `shared/menus.js`: Pequeno utilitário comum dos menus suspensos do site.
- `shared/modal-a11y.js`: Torna as janelas (modais) acessíveis: foco preso dentro, fecha com Esc e devolve o foco ao fechar.
- `shared/tabs.js`: Cria a troca de abas do app (Estudo, Revisão, Perfil etc.), comum aos idiomas; cada site só diz o que muda ao sair de uma aba. (1 funções no mapa)
- `shared/toast.js`: Mostra os avisinhos temporários no canto da tela (erro ao salvar, "+XP", confirmações), calculando a posição para não cobrir o título e acompanhando a barra de progresso da lição. (4 funções no mapa)
- `shared/wizard.js`: Assistente do plano de estudo (objetivo, nível, dias da semana, aulas por semana), cartão de progresso com data estimada de conclusão, meta diária e aplicação do plano escolhido no cadastro. (14 funções no mapa)

### Tema e utilitários

- `shared/emoji-icons.js`: Troca cada emoji do site por um desenho igual em todo aparelho (Fluent Emoji e bandeiras próprias), mantendo o emoji no texto para copiar e leitores de tela.
- `shared/theme.js`: Liga o tema claro ou escuro, com uma única preferência guardada para todos os idiomas.
- `shared/utils.js`: Funções genéricas usadas por todos os idiomas: ler e gravar no navegador sem quebrar, tela de espera com rodinha e a janelinha que explica uma conquista. (1 funções no mapa)
