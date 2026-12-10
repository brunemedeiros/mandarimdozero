# Teste de navegador da maquete da lição curta

`andar.js` abre `docs/i18n/curriculo/maquete-licao-curta/index.html` no Chromium (Playwright), entra na aba de uma unidade e
percorre todas as lições dela, respondendo certo em cada tipo de tela e clicando em Continuar/Entendi/Começar como a aluna faria.
A fala (`speechSynthesis`) e o áudio ficam silenciados. Conta as telas, coleta erros de JavaScript (`pageerror` e `console.error`)
e, se travar, diz o id da tela. O `index.html` não tem doctype: o script o embrulha num documento completo, em arquivo temporário.

Antes de rodar, gere a maquete se mexeu num rascunho: `node docs/i18n/curriculo/maquete-licao-curta/gerar.js`.

```
node tests/curriculo/maquete/andar.js <unidade> [--tema=light|dark] [--largura=390] [--fotos=<pasta>] [--telas=id1,id2]
```

- `--fotos` + `--telas`: foto do `#phone` nas telas listadas (sem `--telas`, nenhuma foto).
- Saída: `unidade N <tema>: X telas; erros: [...]`. Código de saída 1 se houver erro ou travamento.

Exemplos:

```
node tests/curriculo/maquete/andar.js 4
node tests/curriculo/maquete/andar.js 9 --tema=dark --largura=1100
node tests/curriculo/maquete/andar.js 2 --fotos=/tmp/fotos --telas=l2-montar,l2-complete
```

Se um tipo de tela novo entrar na maquete, o script falha com "tipo de tela sem tratamento": acrescente o caso em `agir()`.
