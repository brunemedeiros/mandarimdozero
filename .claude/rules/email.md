---
paths:
  - "supabase/functions/**"
  - "docs/email/**"
  - "docs/auth/**"
  - "index.html"
---

# E-mails (padrão visual Prof Brune, variação 1c)

Fonte de verdade: `docs/email/PADRAO-EMAIL.md`. Modelo base: `docs/email/supabase/confirmar-conta.html`.

- Todo e-mail novo (Supabase Auth, Edge Functions como `notification-cron`/`report-reply-send`, Resend) parte do
  modelo base: fundo bege, cartão branco 600px com borda fina, cabeçalho cartão-postal (marca azul + etiqueta rosa +
  título Nunito com trecho rosa à esquerda, selo com a foto à direita), corpo Nunito, um botão AZUL `#2879B3` com base
  de 3px `#17496B`, assinatura com foto e rodapé cinza. Nada do roxo antigo `#3D167B` (decisão da dona, 2026-12-17).
- Tabelas + estilo em linha; imagens só por URL https (foto: `https://app.profbrune.com.br/icons/brune-email.jpg`; selo:
  `https://app.profbrune.com.br/icons/selo-email.png`, uma imagem só porque o Gmail não desenha máscara nem SVG; as duas
  só valem depois do merge na `main`); texto de pré-visualização escondido. Guarda: `tests/email-auth/test_visual_postal.js`.
- Resend: mandar também a versão em texto puro. Um único sistema envia cada evento (não duplicar Auth + Edge).
- Modelos do Supabase Auth ficam em `docs/email/supabase/` e são colados à mão pela autora (exigem SMTP próprio);
  passo a passo em `docs/auth/confirmacao-por-codigo.md`. Mostrar à autora antes de aplicar.
- E-mail do Supabase Auth em dois idiomas: `docs/email/supabase/bilingue/` (condição pelo `user_metadata.ui_language`, gravado no
  cadastro por `index.html`); mudou um texto em `docs/email/supabase/`, refazer o bilíngue e rodar `tests/email-auth/run.sh`.
