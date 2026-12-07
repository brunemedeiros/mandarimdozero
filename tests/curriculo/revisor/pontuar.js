// Pontua a resposta do revisor-conteudo a um lote montado por montar_lote.js (decisão 382; ver LEIA-ME.md desta pasta).
// Uso: node tests/curriculo/revisor/pontuar.js <pasta_saida> <resposta.txt>
//   <pasta_saida> é a pasta do lote (tem o gabarito.json); <resposta.txt> tem as linhas JSON do revisor (texto em volta é ignorado).
'use strict';
const fs = require('fs');
const path = require('path');

// Para comparar palavras-chave: minúsculas, sem acento, sem marcação (* _ ` e tags), aspas retas, espaços simples.
function normalizar(s) {
  return String(s || '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/<[^>]*>/g, ' ')
    .replace(/[*_`]/g, '')
    .replace(/[‘’ʼ]/g, "'").replace(/[“”]/g, '"')
    .replace(/‿/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const simNao = v => v === true || v === 'true' || v === 'sim' ? true : v === false || v === 'false' || v === 'nao' || v === 'não' ? false : null;

// Acha os objetos JSON da resposta, mesmo com texto, listas ou blocos de código em volta. Fica a primeira resposta de cada código.
function lerRespostas(texto) {
  const porCodigo = new Map();
  const re = /\{[^{}]*\}/g;
  let m;
  while ((m = re.exec(texto))) {
    let o;
    try { o = JSON.parse(m[0]); } catch (e) { continue; }
    const id = o && typeof o.id === 'string' ? o.id.trim().toUpperCase() : null;
    if (!id || !/^C\d+$/.test(id) || porCodigo.has(id)) continue;
    porCodigo.set(id, { id, tem_problema: simNao(o.tem_problema), ficha: o.ficha == null ? null : String(o.ficha), problema: String(o.problema || '') });
  }
  return porCodigo;
}

const fichasCitadas = f => (String(f || '').match(/\b[A-Z]\d+[a-z]?\b/g) || []);

// Classifica cada item do gabarito e soma. "pegou": erro marcado e (palavra-chave no texto do problema ou ficha certa).
function pontuar(gabarito, respostas) {
  const r = { erros: 0, controles: 0, pegou: [], marcouOutraCoisa: [], deixouPassar: [], alarmeFalso: [], controleOk: [], semResposta: [], fichaCerta: [] };
  for (const it of gabarito.itens) {
    const resp = respostas.get(it.codigo.toUpperCase());
    if (!resp || resp.tem_problema === null) r.semResposta.push(it);
    const marcou = !!(resp && resp.tem_problema);
    if (it.tipo === 'erro') {
      r.erros++;
      if (!marcou) { r.deixouPassar.push(it); continue; }
      const texto = normalizar(resp.problema);
      const chave = (it.palavras_chave || []).some(p => texto.includes(normalizar(p)));
      const ficha = fichasCitadas(resp.ficha).includes(it.ficha);
      if (ficha) r.fichaCerta.push(it);
      if (chave || ficha || !(it.palavras_chave || []).length) r.pegou.push({ ...it, resposta: resp });
      else r.marcouOutraCoisa.push({ ...it, resposta: resp });
    } else {
      r.controles++;
      if (marcou) r.alarmeFalso.push({ ...it, resposta: resp });
      else r.controleOk.push(it);
    }
  }
  return r;
}

const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0) + '%';

function relatorio(r) {
  const marcados = r.pegou.length + r.marcouOutraCoisa.length;
  const l = [];
  l.push(`Erros: ${r.erros} | pegou ${r.pegou.length} (${pct(r.pegou.length, r.erros)}) | marcou outra coisa ${r.marcouOutraCoisa.length} | deixou passar ${r.deixouPassar.length}`);
  l.push(`Corrigidos (sem problema): ${r.controles} | alarme falso ${r.alarmeFalso.length} (${pct(r.alarmeFalso.length, r.controles)})`);
  l.push(`Ficha certa: ${r.fichaCerta.length} de ${marcados} erros marcados`);
  if (r.semResposta.length) l.push(`Sem resposta válida: ${r.semResposta.map(i => i.codigo).join(', ')}`);
  if (r.deixouPassar.length) {
    l.push('', 'Deixou passar:');
    for (const i of r.deixouPassar) l.push(`  ${i.codigo} ${i.id} (${i.ficha}): ${i.problema}`);
  }
  if (r.marcouOutraCoisa.length) {
    l.push('', 'Marcou, mas apontou outra coisa (nem palavra-chave nem a ficha):');
    for (const i of r.marcouOutraCoisa) l.push(`  ${i.codigo} ${i.id} (${i.ficha}; respondeu ${i.resposta.ficha}): ${i.resposta.problema}`);
  }
  if (r.alarmeFalso.length) {
    l.push('', 'Alarme falso:');
    for (const i of r.alarmeFalso) l.push(`  ${i.codigo} ${i.id} (respondeu ${i.resposta.ficha}): ${i.resposta.problema}`);
  }
  return l.join('\n');
}

if (require.main === module) {
  const [pasta, arquivo] = process.argv.slice(2);
  if (!pasta || !arquivo) {
    console.error('uso: node tests/curriculo/revisor/pontuar.js <pasta_saida> <resposta.txt>');
    process.exit(1);
  }
  const gabarito = JSON.parse(fs.readFileSync(path.join(pasta, 'gabarito.json'), 'utf8'));
  const respostas = lerRespostas(fs.readFileSync(arquivo, 'utf8'));
  console.log(relatorio(pontuar(gabarito, respostas)));
}

module.exports = { normalizar, lerRespostas, pontuar, relatorio };
