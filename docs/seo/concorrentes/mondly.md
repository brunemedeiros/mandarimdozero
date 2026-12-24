# Mondly (mondly.com) - auditoria da pagina inicial

## STATUS: NAO FOI POSSIVEL AUDITAR (bloqueado)
Data: 2026-12-17. Nenhuma versao (pt ou en) carregou.
- `curl -sL -A "Mozilla/5.0" https://www.mondly.com/` e `/pt`: HTTP 405, 2523 bytes, pagina "Human Verification" (AWS WAF, `awsWafCookieDomainList`/`gokuProps`). Arquivos: raw-mondly-en.html, raw-mondly-pt.html (so o desafio).
- Playwright (chromium, locale en-US e pt-BR, PC 1366x900 e iPhone SE): `<title>403 Forbidden</title>`. As capturas mondly-{pt,en}-{pc,se}.png mostram so a tela de bloqueio, nao a pagina real. dump-mondly-*.json idem.
- Nao tentei contornar o bloqueio (nao resolver captcha/WAF). Tentativa de ler copia do Web Archive foi negada pelo modo automatico.
- Nada sobre title, meta, H1/H2, hreflang, canonical, JSON-LD, gatilhos ou precos foi verificado. Nenhum dado aqui deve ser tratado como achado.

## O que fazer
Abrir mondly.com/pt e mondly.com num navegador normal (a Brune ou o coordenador) e colar capturas/texto; ou usar outra fonte (Similarweb/Wayback autorizados).
