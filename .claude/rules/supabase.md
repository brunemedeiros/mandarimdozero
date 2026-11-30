---
paths:
  - "supabase/**"
  - "shared/supabase_migrations/**"
  - "fr/scripts/supabase_migrations/**"
  - "shared/supabase-client.js"
  - "shared/auth.js"
  - "shared/roles.js"
---

# Supabase (banco, RLS, Edge Functions)

Procedimento de aplicar migration: skill `migration-supabase`.

- Projetos: produção `eigjocalzwamisgqilhg`, Staging `ilfjzizjfcmhibkhwber`. Conferir `get_project` antes de escrever.
- Migration = arquivo novo numerado em `shared/supabase_migrations/` (desafios: `fr/scripts/supabase_migrations/`);
  nunca editar migration já aplicada; nunca editar `supabase_migrations.schema_migrations` à mão.
- Padrões do schema: ids `bigint generated always as identity`; donos `uuid references auth.users`; enum como
  `text check (col in (...))`; funções com `security definer` sempre com `set search_path = public`, checagem de
  autorização DENTRO da função, `revoke` de `public` e `anon` explícito (o Supabase dá grant direto a `anon`).
- Comparação com `auth.jwt()->>'email'` sempre com `coalesce(..., '')` (NULL nunca pode virar "é admin").
- Admin por e-mail `brunemed1310@gmail.com`; `teacher_flashcards` só o admin escreve (RLS 026, intencional).
- `profiles` é de leitura pública: dado pessoal (gênero etc.) vai em `profile_private` (RLS só do dono).
- Edge Functions: `verify_jwt:true` (exceções: `class-calendar-feed`, lida pelo Google sem login, o token é a senha; `google-calendar`, volta do login do Google sem JWT, cada rota confere quem chama; `teacher-cards-digest` e `admin-send-reminder`, o "Parar de receber" vem sem login por link assinado e o envio confere o token/senha no código), CORS (OPTIONS + cabeçalhos) em toda resposta, nunca logar segredo.
  Mudou o código → novo `deploy_edge_function`. `notification-cron`: o trecho `STUDY_ITEM_GATE` é gerado (`scripts/gerar_mapa_cron.js`). Secrets: `TTS_PROVIDER_API_KEY`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`.
- Resend ativo (domínio `profbrune.com.br`). Só a faixa de reengajamento tem e-mail; outros eventos só `in_app`.
- E-mail do domínio: envio pelo Resend (`contato@` e `nao-responda@`); recebimento pelo ImprovMX (MX no Registro.br, 2026-10-25),
  que repassa `contato@profbrune.com.br` para o Gmail da autora. Contato público do site (privacidade, Sobre, botão do Premium): `contato@`.
- Google Cloud: "Entrar com Google" no projeto **Prof Brune** (cliente "Login do site"; mandarim-do-zero encerrado em 2026-10-25);
  Google Agenda no projeto **Prof Brune Agenda** (`docs/google-agenda/`).
- Testes de banco: transação + `ROLLBACK`, hash/contagem antes e depois, zero resíduo.
