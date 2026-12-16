---
paths:
  - "shared/**/*.js"
  - "shared/**/*.css"
  - "fr/index.html"
  - "zh/index.html"
  - "ajuda/**"
---
# Janela de novidades e Central de Ajuda (decisão da autora, 2026-11-30; vale para todos os sites)

- **Toda mudança visível de tela ou de funcionamento** (visual novo, recurso novo, algo que mudou de lugar) ganha uma
  **janela de novidades**, no estilo da do Google Sala de Aula: desenho que muda conforme o assunto (miniatura da tela nova,
  nunca só o logo), título, uma frase, "Saiba mais" e "Entendi". Aparece **uma vez por pessoa**, só para quem a mudança atinge
  (professora, aluna ou todos), e principalmente para as alunas. Peça comum: `shared/novidades.js` + `shared/novidades.css`
  (lista de novidades no próprio arquivo); quem pediu menos movimento vê o desenho parado.
- **Exceção: mudança só visual** (decisão da autora, 2026-12-12): animação ou acabamento que não muda o que a tela faz, onde as
  coisas ficam nem os textos (ex.: as animações de `docs/historico/38-animacoes.md`) não ganha janela nem artigo. Na dúvida, perguntar.
- **Prévia antes de publicar**: a janela, o desenho e o artigo de cada novidade vão para a autora aprovar antes do PR.
- **"Saiba mais" abre um artigo da Central de Ajuda** (`ajuda/`, categoria "Novidades"): "Em palavras simples", as seções e
  os artigos relacionados (molde: Central de Ajuda do Google).
- **A Central de Ajuda nasce sempre nas duas línguas do site (pt-BR e en)**: artigo novo ou alterado sai com as duas versões no
  mesmo PR, então nunca falta o inglês. Exceção já decidida: Termos e Política só em português até o texto do advogado.
- A faixa amarela "Central de Ajuda em construção..." aparece só nos artigos de Termos e Política.
- **"Ir para [menu]"** (opção B da autora, 2026-12-15): novidade da professora com destino (`ir:` em `NOVIDADES_LISTA`, mapa `DESTINOS` em
  `shared/novidades.js`) ganha um botão cheio da cor da marca com o NOME do menu ("Ir para Aulas"), só quando a janela abre fora daquela tela.
  Na entrada do site (`Novidades.aoEntrar()`, chamada depois de carregar o progresso) a professora vê a novidade mais nova que não viu, uma por
  entrada, nunca por cima de outra janela visível. Novidade nova da professora: dar um `ir` (destino novo entra em `DESTINOS`). Guarda: `tests/novidades/`.
