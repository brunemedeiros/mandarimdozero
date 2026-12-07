// Monta um lote de avaliação do revisor-conteudo a partir de casos.json (decisão 382; ver LEIA-ME.md desta pasta).
// Uso: node tests/curriculo/revisor/montar_lote.js <pasta_saida> [--semente=N] [--so=erro|controle] [--parte=a|b]
//   Escreve <pasta_saida>/lote.md (o que o revisor lê) e <pasta_saida>/gabarito.json (o que o pontuar.js usa).
//   --parte=a|b divide cada par erro/controle entre dois lotes, para o revisor nunca ver as duas versões do mesmo trecho juntas.
'use strict';
const fs = require('fs');
const path = require('path');

const CASOS = path.join(__dirname, 'casos.json');

// Gerador pseudoaleatório determinístico (mulberry32): mesma semente, mesmo lote.
function gerador(semente) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function embaralhar(lista, semente) {
  const r = gerador(semente);
  const v = lista.slice();
  for (let i = v.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [v[i], v[j]] = [v[j], v[i]];
  }
  return v;
}

// Id do par: o controle de "x" é "x--controle".
const idBase = id => id.replace(/--controle$/, '');

// Escolhe os casos do lote. Na parte "a", o erro dos pares de posição par (na ordem embaralhada pela semente) e o controle
// dos de posição ímpar; na parte "b", o contrário. Caso sem par entra nas duas partes.
function selecionar(casos, { so, parte, semente }) {
  let v = casos;
  if (so) v = v.filter(c => c.tipo === so);
  if (parte) {
    const bases = embaralhar([...new Set(casos.map(c => idBase(c.id)))].sort(), semente + 7919);
    const posicao = new Map(bases.map((b, i) => [b, i]));
    const temPar = new Set(casos.filter(c => c.tipo === 'controle').map(c => idBase(c.id)));
    v = v.filter(c => {
      const b = idBase(c.id);
      if (!temPar.has(b)) return true;
      const ladoErro = (posicao.get(b) % 2 === 0) === (parte === 'a');
      return c.tipo === (ladoErro ? 'erro' : 'controle');
    });
  }
  return embaralhar(v, semente);
}

const codigo = (i, total) => 'C' + String(i + 1).padStart(Math.max(2, String(total).length), '0');

const INSTRUCOES = `# Lote de verificação do revisor de conteúdo

Você é o \`revisor-conteudo\` deste projeto. Antes de responder, leia em \`docs/i18n/curriculo/aprendizados.md\` a seção 2 e as
fichas da seção 3, e a lista \`docs/i18n/curriculo/checklist-verificacao-licao-curta.md\`.

Cada item abaixo é um trecho de uma lição do curso de francês para brasileiros (módulo 1, nível A1): uma tela, uma nota, um
diálogo ou uma sequência de telas, em JSON, com o contexto mínimo para julgar. Os itens são independentes: julgue cada um
sozinho, aplicando a lista de verificação item por item e as fichas. Alguns itens têm problema e outros não; não há cota.

Campos do JSON que ajudam a ler: \`opcoes\` e \`resposta\` (exercícios de escolha, na ordem da tela), \`explicacao\` (painel,
no acerto e no erro), \`explicacao_erro\` (texto extra do painel quando o aluno marca aquela opção), \`exemplos\` (frases da
nota, cada uma com áudio), \`rotulos\` (rótulo azul de cada exemplo), \`pecas\` (peças do "Monte a frase").

## Como responder

Uma linha por item, só com JSON, nesta forma:

\`\`\`
{ "id": "C01", "tem_problema": true, "ficha": "E2", "problema": "o que está errado, em uma ou duas frases" }
{ "id": "C02", "tem_problema": false, "ficha": null, "problema": "" }
\`\`\`

- \`tem_problema\`: \`true\` só se o trecho tem um problema que você mandaria corrigir antes de publicar.
- \`ficha\`: o código da ficha do \`aprendizados.md\` que o problema fere (ex.: \`N4\`, \`P1\`), ou \`null\`; "ficha nova" se nenhuma serve.
- \`problema\`: o que está errado, citando a palavra ou a frase da tela.
`;

function blocoItem(c, cod) {
  return `## ${cod}\n\n**Unidade:** ${c.unidade}\n\n**Contexto:** ${c.contexto}\n\n**Material:**\n\n\`\`\`json\n${JSON.stringify(c.material, null, 1)}\n\`\`\`\n`;
}

function montarLote(casos, opcoes = {}) {
  const semente = Number.isFinite(opcoes.semente) ? opcoes.semente : 1;
  const escolhidos = selecionar(casos, { so: opcoes.so, parte: opcoes.parte, semente });
  const itens = escolhidos.map((c, i) => ({ cod: codigo(i, escolhidos.length), c }));
  const lote = INSTRUCOES + '\n' + itens.map(({ cod, c }) => blocoItem(c, cod)).join('\n');
  const gabarito = {
    semente, so: opcoes.so || null, parte: opcoes.parte || null, total: itens.length,
    itens: itens.map(({ cod, c }) => ({
      codigo: cod, id: c.id, tipo: c.tipo, unidade: c.unidade, ficha: c.ficha, decisoes: c.decisoes,
      problema: c.esperado.problema, palavras_chave: c.esperado.palavras_chave || [],
    })),
  };
  return { lote, gabarito };
}

function lerArgs(argv) {
  const o = { pasta: null, semente: 1, so: null, parte: null };
  for (const a of argv) {
    if (a.startsWith('--semente=')) o.semente = parseInt(a.slice(10), 10);
    else if (a.startsWith('--so=')) o.so = a.slice(5);
    else if (a.startsWith('--parte=')) o.parte = a.slice(8);
    else if (!a.startsWith('--')) o.pasta = a;
  }
  if (!o.pasta) throw new Error('falta a pasta de saída');
  if (!Number.isFinite(o.semente)) throw new Error('--semente precisa ser um número');
  if (o.so && !['erro', 'controle'].includes(o.so)) throw new Error('--so aceita erro ou controle');
  if (o.parte && !['a', 'b'].includes(o.parte)) throw new Error('--parte aceita a ou b');
  return o;
}

if (require.main === module) {
  try {
    const o = lerArgs(process.argv.slice(2));
    const { casos } = JSON.parse(fs.readFileSync(CASOS, 'utf8'));
    const { lote, gabarito } = montarLote(casos, o);
    fs.mkdirSync(o.pasta, { recursive: true });
    fs.writeFileSync(path.join(o.pasta, 'lote.md'), lote);
    fs.writeFileSync(path.join(o.pasta, 'gabarito.json'), JSON.stringify(gabarito, null, 1) + '\n');
    const n = t => gabarito.itens.filter(i => i.tipo === t).length;
    console.log(`lote com ${gabarito.total} itens (${n('erro')} com erro, ${n('controle')} corrigidos), semente ${gabarito.semente}`);
    console.log('  ' + path.join(o.pasta, 'lote.md'));
    console.log('  ' + path.join(o.pasta, 'gabarito.json'));
  } catch (e) {
    console.error('montar_lote: ' + e.message);
    console.error('uso: node tests/curriculo/revisor/montar_lote.js <pasta_saida> [--semente=N] [--so=erro|controle] [--parte=a|b]');
    process.exit(1);
  }
}

module.exports = { montarLote, selecionar, embaralhar, gerador, idBase, INSTRUCOES };
