#!/usr/bin/env node
// Mede o quanto o docs/mapa-do-codigo.md ficou para trás do código atual e sugere de quanto em quanto
// tempo a tarefa agendada que vigia o mapa deveria rodar. Só lê (git e o próprio mapa); não muda nada.
//
// Uso:  node scripts/mapa-do-codigo-defasagem.js [--frequencia semanal|3dias|15dias|mensal] [--json]
//       [--ate <commit>] [--base <commit>]
// Precisa do histórico do git desde a foto do mapa (em clone raso: git fetch --unshallow origin).
// Critérios e limites explicados em docs/rotina-mapa-do-codigo/README.md (mudou aqui, mude lá).

'use strict';
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const RAIZ = path.resolve(__dirname, '..');
const MAPA = path.join(RAIZ, 'docs/mapa-do-codigo.md');

// ---- argumentos ----
const args = process.argv.slice(2);
const arg = (nome, padrao) => {
  const i = args.indexOf(nome);
  return i >= 0 && args[i + 1] ? args[i + 1] : padrao;
};
const FREQ_ATUAL = arg('--frequencia', 'semanal');
const ATE = arg('--ate', 'HEAD');
const COMO_JSON = args.includes('--json');

// ---- limites (iguais aos do README) ----
const LIMITE_ENVELHECENDO = 5; // % de defasagem
const LIMITE_REFAZER = 15; // % de defasagem
const LIMITE_NOVOS_REFAZER = 15; // arquivos novos fora do mapa
const MUITO_MUDADO_MIN_LINHAS = 40;
const MUITO_MUDADO_FRACAO = 0.25;

const git = (...a) => execFileSync('git', a, { cwd: RAIZ, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

// Mesmo recorte usado para fazer o mapa (ver o cabeçalho de docs/mapa-do-codigo.md).
const FORA_PASTA = /^(docs|tests|scripts|\.claude|\.github|\.agents)\/|\/(audio|vendor|fonts)\/|^(fr|zh|pt)\/scripts\//;
const FORA_EXT = /\.(md|txt|json|sql|py|sh|mp3|png|jpg|jpeg|gif|svg|webp|ico|woff2?|ttf)$/i;
const FORA_NOME = /(^|\/)(CNAME|\.gitignore|LICENSE)$|\.generated\./;
const noEscopo = (f) => !FORA_PASTA.test(f) && !FORA_EXT.test(f) && !FORA_NOME.test(f);

// Arquivos de dados/textos: mudar o conteúdo deles não muda o mapa (só contam se surgirem ou sumirem).
const SO_CONTEUDO = /(^|\/)(content[^/]*\.js|conjugation-data\.js|audio-manifest\.js)$|^shared\/i18n\/[^/]+\.js$|^ajuda\/textos\//;

// ---- ler o mapa ----
const textoMapa = fs.readFileSync(MAPA, 'utf8');
const BASE = arg('--base', (textoMapa.match(/Foto do código tirada em [^(]*\(commit `([0-9a-f]+)`\)/) || [])[1]);
const DATA_FOTO = (textoMapa.match(/Foto do código tirada em (\d{4}-\d{2}-\d{2})/) || [])[1] || '?';
if (!BASE) {
  console.error('Não achei o commit da foto no cabeçalho de docs/mapa-do-codigo.md.');
  process.exit(2);
}
try {
  git('cat-file', '-e', `${BASE}^{commit}`);
} catch {
  console.error(`O commit da foto (${BASE}) não está neste clone. Rode: git fetch --unshallow origin`);
  process.exit(2);
}

const camadaDe = new Map(); // arquivo -> camada (seção ## do mapa)
let camada = '';
for (const linha of textoMapa.split('\n')) {
  const h = linha.match(/^## (.+)$/);
  if (h) camada = h[1].trim();
  const f = linha.match(/^- `([^`]+)`:/);
  if (f && camada) camadaDe.set(f[1], camada);
}
const noMapa = new Set(camadaDe.keys());

// Camada provável de um arquivo novo: a mais comum entre os vizinhos de pasta que já estão no mapa.
function camadaProvavel(f) {
  let dir = path.posix.dirname(f);
  while (true) {
    const cont = {};
    for (const [g, c] of camadaDe) if (path.posix.dirname(g) === dir) cont[c] = (cont[c] || 0) + 1;
    const melhor = Object.entries(cont).sort((a, b) => b[1] - a[1])[0];
    if (melhor) return melhor[0];
    if (dir === '.' || dir === '') return 'sem camada (pasta nova)';
    dir = path.posix.dirname(dir);
  }
}

// ---- comparar dois pontos do histórico ----
function comparar(de, ate) {
  const arquivosAte = new Set(git('ls-tree', '-r', '--name-only', ate).split('\n').filter(Boolean).filter(noEscopo));
  const status = git('diff', '-M', '--name-status', de, ate).split('\n').filter(Boolean);
  const numstat = git('diff', '-M', '--numstat', de, ate).split('\n').filter(Boolean);
  const mudancas = new Map(); // arquivo antigo -> linhas mudadas
  for (const l of numstat) {
    const [a, d, ...resto] = l.split('\t');
    let nome = resto.join('\t');
    const ren = nome.match(/^(.*)\{(.*) => (.*)\}(.*)$/);
    if (ren) nome = ren[1] + ren[2] + ren[4];
    else if (nome.includes(' => ')) nome = nome.split(' => ')[0];
    nome = nome.replace(/\/\//g, '/');
    mudancas.set(nome, (a === '-' ? 0 : +a) + (d === '-' ? 0 : +d));
  }
  const arquivosDe = new Set(git('ls-tree', '-r', '--name-only', de).split('\n').filter(Boolean).filter(noEscopo));
  const renomeados = [];
  const apagados = [];
  const novos = [];
  const renomeadoDe = new Set();
  const renomeadoPara = new Set();
  for (const l of status) {
    const p = l.split('\t');
    if (p[0].startsWith('R') && (arquivosDe.has(p[1]) || noEscopo(p[2]))) {
      renomeados.push({ de: p[1], para: p[2], camada: camadaDe.get(p[1]) || camadaProvavel(p[2]) });
      renomeadoDe.add(p[1]);
      renomeadoPara.add(p[2]);
    }
  }
  for (const f of arquivosDe) if (!arquivosAte.has(f) && !renomeadoDe.has(f)) apagados.push({ arquivo: f, camada: camadaDe.get(f) || camadaProvavel(f) });
  for (const f of arquivosAte) if (!arquivosDe.has(f) && !renomeadoPara.has(f)) novos.push({ arquivo: f, camada: camadaProvavel(f) });
  const muitoMudados = [];
  let poucoMudados = 0;
  let soConteudo = 0;
  for (const f of arquivosDe) {
    if (!arquivosAte.has(f) || renomeadoDe.has(f)) continue;
    const n = mudancas.get(f) || 0;
    if (!n) continue;
    if (SO_CONTEUDO.test(f)) {
      soConteudo++;
      continue;
    }
    let linhas = 0;
    try {
      linhas = git('show', `${de}:${f}`).split('\n').length;
    } catch {}
    if (n >= MUITO_MUDADO_MIN_LINHAS && n >= MUITO_MUDADO_FRACAO * linhas) {
      muitoMudados.push({ arquivo: f, camada: camadaDe.get(f) || camadaProvavel(f), linhasMudadas: n, linhasAntes: linhas });
    } else poucoMudados++;
  }
  // Peso: arquivo de código novo, apagado ou renomeado = 1; muito modificado = 0,5;
  // texto/conteúdo novo ou apagado (ex.: artigo da Central de Ajuda) = 0,25.
  const peso = (f) => (SO_CONTEUDO.test(f) ? 0.25 : 1);
  for (const x of novos) x.soConteudo = SO_CONTEUDO.test(x.arquivo);
  const pontos =
    novos.reduce((s, x) => s + peso(x.arquivo), 0) +
    apagados.reduce((s, x) => s + peso(x.arquivo), 0) +
    renomeados.reduce((s, x) => s + peso(x.de), 0) +
    0.5 * muitoMudados.length;
  const total = Math.max(arquivosDe.size, 1);
  return { novos, apagados, renomeados, muitoMudados, poucoMudados, soConteudo, pontos, defasagem: (100 * pontos) / total };
}

const dataDe = (rev) => new Date(git('show', '-s', '--format=%cI', rev).trim());
const desdeFoto = comparar(BASE, ATE);
const diasDesdeFoto = Math.max((dataDe(ATE) - dataDe(BASE)) / 864e5, 0);

// Ritmo: o que mudou nos últimos 7 dias (ou desde a foto, se ela for mais nova), em % do mapa por semana.
let inicioRitmo = '';
try {
  inicioRitmo = git('rev-list', '-1', `--before=${new Date(dataDe(ATE) - 7 * 864e5).toISOString()}`, ATE).trim();
} catch {}
let ritmoSemanal;
let diasRitmo;
if (!inicioRitmo || dataDe(inicioRitmo) < dataDe(BASE)) {
  diasRitmo = Math.max(diasDesdeFoto, 1);
  ritmoSemanal = (desdeFoto.defasagem * 7) / diasRitmo;
} else {
  diasRitmo = 7;
  ritmoSemanal = comparar(inicioRitmo, ATE).defasagem;
}

// ---- nível e recomendação ----
let nivel;
const novosDeCodigo = desdeFoto.novos.filter((x) => !x.soConteudo).length;
if (desdeFoto.defasagem >= LIMITE_REFAZER || novosDeCodigo >= LIMITE_NOVOS_REFAZER) nivel = 'refazer';
else if (desdeFoto.defasagem >= LIMITE_ENVELHECENDO) nivel = 'envelhecendo';
else nivel = 'em-dia';

const NOMES_FREQ = { '3dias': 'a cada 3 dias', semanal: 'uma vez por semana', '15dias': 'a cada 15 dias', mensal: 'uma vez por mês' };
let freqSugerida;
let semanasAteLimite = null;
const cedoDemais = diasDesdeFoto < 7; // menos de uma semana de histórico não mede ritmo
if (nivel === 'refazer') freqSugerida = FREQ_ATUAL; // checar mais vezes não adianta: o que falta é refazer o mapa
else if (cedoDemais) freqSugerida = FREQ_ATUAL;
else if (ritmoSemanal <= 0.01) freqSugerida = 'mensal';
else {
  semanasAteLimite = (LIMITE_REFAZER - desdeFoto.defasagem) / ritmoSemanal;
  if (semanasAteLimite < 1.5) freqSugerida = '3dias';
  else if (semanasAteLimite < 6) freqSugerida = 'semanal';
  else if (semanasAteLimite < 12) freqSugerida = '15dias';
  else freqSugerida = 'mensal';
}

const resultado = {
  fotoCommit: BASE,
  fotoData: DATA_FOTO,
  comparadoCom: git('rev-parse', '--short', ATE).trim(),
  diasDesdeFoto: +diasDesdeFoto.toFixed(1),
  arquivosNoMapa: noMapa.size,
  defasagemPct: +desdeFoto.defasagem.toFixed(1),
  ritmoSemanalPct: +ritmoSemanal.toFixed(1),
  diasUsadosNoRitmo: +diasRitmo.toFixed(1),
  semanasAteLimite: semanasAteLimite === null ? null : +semanasAteLimite.toFixed(1),
  nivel,
  cedoDemaisParaRitmo: cedoDemais,
  frequenciaAtual: FREQ_ATUAL,
  frequenciaSugerida: freqSugerida,
  novos: desdeFoto.novos,
  apagados: desdeFoto.apagados,
  renomeados: desdeFoto.renomeados,
  muitoMudados: desdeFoto.muitoMudados,
  poucoMudados: desdeFoto.poucoMudados,
  mudancasSoDeConteudo: desdeFoto.soConteudo,
};

if (COMO_JSON) {
  process.stdout.write(JSON.stringify(resultado, null, 2) + '\n');
  process.exit(0);
}

// ---- texto em português simples ----
const r = resultado;
const porCamada = (lista) => {
  const c = {};
  for (const x of lista) c[x.camada] = (c[x.camada] || 0) + 1;
  return Object.entries(c)
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `${k} (${v})`)
    .join(', ');
};
const NIVEL_TXT = {
  'em-dia': 'EM DIA: dá para confiar no mapa para achar as coisas.',
  envelhecendo: 'ENVELHECENDO: o mapa ainda ajuda, mas vale conferir no código o que ele diz.',
  refazer: 'MUITO DESATUALIZADO: vale refazer o mapa.',
};
const o = [];
const dias = (n) => (Math.round(n) === 1 ? '1 dia' : `${Math.round(n)} dias`);
o.push(`Mapa do código: ${String(r.defasagemPct).replace('.', ',')}% desatualizado (foto de ${r.fotoData}, ${dias(r.diasDesdeFoto)} atrás). ${NIVEL_TXT[r.nivel]}`);
o.push('');
const novosCod = r.novos.filter((x) => !x.soConteudo);
const novosTxt = r.novos.filter((x) => x.soConteudo);
o.push(`- Arquivos de código novos que o mapa não mostra: ${novosCod.length}${novosCod.length ? ' em ' + porCamada(novosCod) : ''}`);
if (novosTxt.length) o.push(`- Textos/conteúdo novos (artigos da Ajuda e afins; pesam pouco): ${novosTxt.length}`);
o.push(`- Arquivos que sumiram ou mudaram de nome (o mapa aponta para o lugar errado): ${r.apagados.length + r.renomeados.length}`);
o.push(`- Arquivos muito modificados (a descrição no mapa pode estar velha): ${r.muitoMudados.length}${r.muitoMudados.length ? ' em ' + porCamada(r.muitoMudados) : ''}`);
o.push(`- Mudanças pequenas ou só de conteúdo/textos (não estragam o mapa): ${r.poucoMudados + r.mudancasSoDeConteudo}`);
o.push('');
o.push(`Ritmo: o código mudou o equivalente a ${String(r.ritmoSemanalPct).replace('.', ',')}% do mapa por semana (medido ${r.diasUsadosNoRitmo >= 7 ? 'nos últimos 7 dias' : 'desde a foto, ' + dias(r.diasUsadosNoRitmo)}).`);
if (r.nivel === 'refazer') {
  o.push(`Frequência da tarefa: manter (${NOMES_FREQ[r.frequenciaAtual] || r.frequenciaAtual}). Checar mais vezes não adianta enquanto o mapa não for refeito.`);
} else if (r.cedoDemaisParaRitmo) {
  o.push(`Frequência da tarefa: manter (${NOMES_FREQ[r.frequenciaAtual] || r.frequenciaAtual}). A foto tem menos de uma semana: ainda é cedo para medir o ritmo.`);
} else if (r.frequenciaSugerida === r.frequenciaAtual) {
  o.push(`Frequência da tarefa: manter (${NOMES_FREQ[r.frequenciaAtual] || r.frequenciaAtual}).`);
} else {
  const quando = r.semanasAteLimite === null ? 'o código quase não mudou' : `nesse ritmo o mapa chega a "muito desatualizado" em cerca de ${r.semanasAteLimite} semanas`;
  o.push(`Frequência da tarefa: sugiro mudar de ${NOMES_FREQ[r.frequenciaAtual] || r.frequenciaAtual} para ${NOMES_FREQ[r.frequenciaSugerida]} (${quando}).`);
}
process.stdout.write(o.join('\n') + '\n');
