# Configurações > Exportar arquivado (2026-10-23)

Decisão da autora: tirar a aba "📦 Exportar" de Configurações. Exportar para o Anki por ali esvaziaria a Revisão, que já tem
Importar e Exportar no menu "⋯" (ao lado de Criar Deck). O Importar/Exportar da Revisão NÃO foi alterado.

## O que mudou

- `fr/index.html` e `zh/index.html`: o botão `data-settings-section="export"` (aba "📦 Exportar") foi removido da barra Geral / Notificações.
- O painel `#settings-export-content` continua no HTML, escondido (`display:none`) e sem nenhuma aba que o abra. Ele fica só para
  o gerador de `.apkg` (`shared/anki-export.js`: `renderExportDeckSelect`, `generateApkg`, `wireAnkiExport`) seguir testável:
  os testes `tests/k2f/test_playwright*.js` e `tests/configuracoes/test_playwright.js` chamam `switchSettingsSection('export')` direto.
- Nada de JS foi apagado. As chaves de texto `settings.tab.export` e `settings.export.*` ficaram nos arquivos de idioma.

## Como trazer de volta

Recolocar, na barra `.cfg-abas` de cada `index.html`, depois do botão de Notificações:

```html
<button type="button" aria-pressed="false" data-settings-section="export" data-i18n="settings.tab.export">📦 Exportar</button>
```

e tirar o comentário "ARQUIVADO" do painel. `switchSettingsSection` e `wireAnkiExport` já tratam o resto.

## Subtítulo (decidido)

Com a aba arquivada, o subtítulo de Configurações (`settings.subtitle`) deixou de citar exportação. Aprovado pela autora em 2026-10-23:
pt-BR "Suas informações e preferências de conta"; en "Your account information and preferences".

## Correção de 2026-11-29: seletor em português no site em inglês

O teste de paridade (`tests/paridade-sites/test_quase_iguais.js`) acusava 6 cenas diferentes nas Configurações do site em inglês (fr e zh).
Causa: `renderExportDeckSelect` era chamado só no boot (`loadStateAndRender`), antes de o catálogo `shared/i18n/en.js` e o `content.en.js`
chegarem; conforme a corrida, o seletor ficava com "Unidade", "Todas as unidades" e os nomes das unidades em português. Nenhum aluno via,
porque o painel está arquivado. Conserto: `repaintExportForUiLanguage` (`shared/anki-export.js`), chamado pelo `onApplied` do
`CONTENT_I18N` de cada site (como a trilha); mantém a unidade escolhida. Teste novo: `tests/configuracoes/test_exportar_idioma_playwright.js`
(12/12; sem o conserto, 0/12). Neutralização do seletor no `test_quase_iguais.js` (a árvore antiga tem o defeito).

P-100 da revisão diária (2026-12-10): o site `pt` (criado depois deste conserto) não chamava `repaintExportForUiLanguage` no `onApplied`;
corrigido em `pt/app.js`. O teste `tests/configuracoes/test_exportar_idioma_playwright.js` ganhou uma checagem que descobre os sites sozinha
e barra quem tiver `ANKI_EXPORT_CONFIG` sem essa chamada (16/16; sem a correção, aponta o `pt`). No navegador o teste segue só com fr e zh
(o `pt` não tem trilha, então não tem cartões no boot).
