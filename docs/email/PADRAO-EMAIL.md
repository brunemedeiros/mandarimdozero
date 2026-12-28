# Padrão de e-mail Prof Brune (variação 1c)

Padrão visual de TODO e-mail enviado em nome da Prof Brune (Central, site app.profbrune.com.br, Supabase Auth, Edge Functions). Referência pronta: `supabase/confirmar-conta.html`. Guardas: `tests/email-auth/test_visual_postal.js` (modelos do Auth) e os testes de cada função (`tests/email-reengajamento/`, `tests/email-cartoes-professora/`, `tests/email-report-reply/`, `tests/lembrete-professora/`).

## Estrutura (de cima para baixo)

Desde 2026-12-17 (decisão da dona, prévia "C2 com botão azul"): cabeçalho de **cartão-postal** como o do /aulas/, sem o roxo
antigo `#3D167B` (as cores da marca são azul e rosa). Prévias e comparação: `docs/email/previas/cabecalho-postal-2026-12-17.png`.

1. **Fundo bege** `#FAF5EA`, ocupando a tela toda.
2. **Cartão branco**, largura máxima 600px, borda fina `#E4DDD2`, cantos 12px.
3. **Cabeçalho cartão-postal** (fundo branco, uma tabela de duas colunas):
   - à esquerda, a marca `IDIOMAS COM PROF BRUNE` (`class="marca"`, 900, 13px, azul `#2879B3`); em e-mail de um curso específico pode virar `FRANÇAIS AVEC PROF BRUNE` / `中文 COM PROF BRUNE`;
   - a etiqueta (`class="etiqueta"`): pílula com borda rosa `#E36BCA`, texto `#A8328C`, 11px, caixa alta, espaçada;
   - o título: Nunito 800, 31px (24px no celular), frase normal (sem caixa alta), tinta `#211B2B`, com um trecho em rosa `#C23FA3` (4,6:1 no branco);
   - à direita, o **selo** com a foto e o carimbo: imagem única `https://app.profbrune.com.br/icons/selo-email.png` (arquivo `icons/selo-email.png`,
     300×317, PNG transparente de 36 KB), exibida a 150×158 (104×110 no celular), com `alt` no idioma do e-mail. É uma imagem porque o Gmail não
     desenha a borda serrilhada nem o carimbo (máscara e SVG). Recortada do /aulas/; se o selo do /aulas/ mudar, gerar a imagem de novo.
   - embaixo, uma linha fina `#E4DDD2` separando do corpo.
4. **Corpo** (Nunito 16px, entrelinha 1.65, texto `#211B2B`).
5. **Caixas de destaque** em bege `#FAF5EA`, cantos 16px: listas com ✓ azul `#3498D6`, ou o código de verificação (38px, 900, azul `#2879B3`, espaçado).
6. **Botão** (decisão da dona, 2026-12-04; azul desde 2026-12-17, o mesmo do botão do /aulas/) centralizado: fundo azul `#2879B3`, texto branco 800
   (contraste 4,7:1), cantos 12px, base de 3px `border-bottom:3px solid #17496B`, padding 15px 34px. Só cores fixas (`bgcolor` na célula +
   `background`) e SEM `box-shadow` (o Gmail corta a sombra) e SEM borda clara/escura que o modo escuro do leitor inverta. Um botão principal por e-mail.
7. **Assinatura**: foto redonda 60px com borda rosa, despedida em negrito, "Brune, sua professora de…", links Instagram / site em `#1d6fa5`.
8. **Rodapé** fora do cartão, 12px, cinza `#5E5868`. Em e-mail de marketing: como sair da lista.

No celular (`@media (max-width:520px)`, o único uso do `<style>`): título 24px, selo 104px, marca 11px numa linha só e etiqueta 10px numa
linha só (as longas, como "Resposta ao seu report" e "A note from your teacher", quebravam e viravam uma caixa torta).

## Tokens

| Uso | Cor |
|---|---|
| Azul (marca, código, botão) | `#2879B3` |
| Base do botão | `#17496B` |
| Rosa (borda da etiqueta e da foto) | `#E36BCA` |
| Rosa do destaque do título | `#C23FA3` |
| Texto da etiqueta | `#A8328C` |
| Azul (✓ das listas) | `#3498D6` |
| Bege (fundo, caixas) | `#FAF5EA` |
| Tinta (texto) | `#211B2B` |
| Cinza (notas, rodapé) | `#5E5868` |
| Linha (borda do cartão, divisórias) | `#E4DDD2` |

Fontes: tudo em `'Nunito','Helvetica Neue',Arial,sans-serif` (a Anton saiu com o cabeçalho roxo). Gmail ignora fonte da web, então os fallbacks precisam ficar bons sozinhos.

## Regras técnicas

- Layout em `<table role="presentation">` e **estilo em linha** (Gmail descarta boa parte do `<style>`); o `<style>` só serve para o ajuste de celular.
- Imagens sempre por **URL https hospedada** (nunca `data:` base64: o Gmail bloqueia). Foto da assinatura: `https://app.profbrune.com.br/icons/brune-email.jpg` (arquivo `icons/brune-email.jpg`, 240×240, recorte da foto da Torre Eiffel; exibida a 60px, nítida em tela retina). Selo do cabeçalho: `icons/selo-email.png` (acima). As duas só valem depois do merge na `main` e da publicação do site.
- Texto de pré-visualização escondido logo após o `<body>` (o que aparece na lista da caixa de entrada).
- Sempre enviar também a versão em texto puro quando quem envia permitir (Resend permite; Supabase Auth não).
- Nunca expor preço, dado pessoal sensível ou dados de contrato no e-mail.
- Um único sistema envia cada e-mail automático (não duplicar Supabase Auth + Edge Function para o mesmo evento).

## E-mails de conta (Supabase Auth)

Mesmo modelo, trocando etiqueta, título e texto. Variáveis do Supabase: `{{ .Token }}`, `{{ .ConfirmationURL }}`, `{{ .Email }}`.

| Modelo do Supabase | Etiqueta | Título | Botão |
|---|---|---|---|
| Confirm signup | Confirme seu e-mail | Falta pouco *para começar!* | Ativar minha conta |
| Magic Link | Seu acesso | Entre *com um clique.* | Entrar no site |
| Reset Password | Nova senha | Vamos criar *uma senha nova.* | Criar nova senha |
| Change Email | Novo e-mail | Confirme *o novo endereço.* | Confirmar e-mail |
