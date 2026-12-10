// Casos de teste do revisor-conteudo (decisão 382): estrutura de tests/curriculo/revisor/casos.json, lote sem vazar o gabarito
// e pontuação de uma resposta de exemplo. Rodar: node tests/curriculo/test_casos_revisor.js
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { check, summary } = require('../fase-e/harness');
const ROOT = path.resolve(__dirname, '..', '..');
const DIR = path.join(__dirname, 'revisor');
const { casos } = JSON.parse(fs.readFileSync(path.join(DIR, 'casos.json'), 'utf8'));
const L = require(path.join(DIR, 'montar_lote.js'));
const P = require(path.join(DIR, 'pontuar.js'));

const aprendizados = fs.readFileSync(path.join(ROOT, 'docs/i18n/curriculo/aprendizados.md'), 'utf8');
const FICHAS = new Set([...aprendizados.matchAll(/^\*\*([A-Z]\d+[a-z]?)\. /gm)].map(m => m[1]));
const UNIDADES = new Set(fs.readdirSync(path.join(ROOT, 'docs/i18n/curriculo/piloto-m1')));
const erros = casos.filter(c => c.tipo === 'erro');
const controles = casos.filter(c => c.tipo === 'controle');

console.log('== casos.json');
check('as fichas do aprendizados.md foram lidas', FICHAS.size >= 40 && FICHAS.has('N4') && FICHAS.has('A3b'), FICHAS.size);
const ids = casos.map(c => c.id);
check('ids únicos', new Set(ids).size === ids.length, ids.filter((x, i) => ids.indexOf(x) !== i));
const ID_OK = /^[a-z0-9]+(-[a-z0-9]+)*(--controle)?$/;
check('ids curtos e estáveis (minúsculas, números e hífen; controle com "--controle")', ids.every(i => ID_OK.test(i) && L.idBase(i).length <= 45), ids.filter(i => !ID_OK.test(i) || L.idBase(i).length > 45));
const CAMPOS = ['id', 'unidade', 'decisoes', 'ficha', 'tipo', 'contexto', 'material', 'fonte', 'esperado'];
check('todo caso tem os campos obrigatórios', casos.every(c => CAMPOS.every(k => c[k] !== undefined && c[k] !== null)),
  casos.filter(c => CAMPOS.some(k => c[k] === undefined || c[k] === null)).map(c => c.id));
check('tipo é "erro" ou "controle"', casos.every(c => c.tipo === 'erro' || c.tipo === 'controle'));
check('unidade é um rascunho de piloto-m1', casos.every(c => UNIDADES.has(c.unidade)), casos.filter(c => !UNIDADES.has(c.unidade)).map(c => c.id));
check('decisoes: lista de números de decisão', casos.every(c => Array.isArray(c.decisoes) && c.decisoes.length && c.decisoes.every(n => Number.isInteger(n) && n > 0 && n < 1000)));
check('a ficha existe no aprendizados.md', casos.every(c => FICHAS.has(c.ficha)), casos.filter(c => !FICHAS.has(c.ficha)).map(c => c.id + ':' + c.ficha));
check('contexto é texto de verdade', casos.every(c => typeof c.contexto === 'string' && c.contexto.length >= 40));
check('fonte cita o commit e o arquivo', casos.every(c => /^[0-9a-f]{7,40}$/.test(c.fonte.commit) && typeof c.fonte.arquivo === 'string' && c.fonte.arquivo.length));
check('"reconstruido", quando aparece, é true e só em erro', casos.every(c => c.reconstruido === undefined || (c.reconstruido === true && c.tipo === 'erro')));
check('controle tem problema: null e nada mais no esperado', controles.every(c => c.esperado.problema === null && Object.keys(c.esperado).length === 1));
check('todo erro tem problema e 2 a 4 palavras-chave', erros.every(c => typeof c.esperado.problema === 'string' && c.esperado.problema.length >= 20 &&
  Array.isArray(c.esperado.palavras_chave) && c.esperado.palavras_chave.length >= 2 && c.esperado.palavras_chave.length <= 4 &&
  c.esperado.palavras_chave.every(p => typeof p === 'string' && P.normalizar(p).length >= 2)), erros.filter(c => !(c.esperado.palavras_chave || []).length).map(c => c.id));
check('controle é "<id do erro>--controle", com a mesma ficha, unidade e decisões', controles.every(c => {
  const e = casos.find(x => x.id === L.idBase(c.id) && x.tipo === 'erro');
  return c.id.endsWith('--controle') && e && e.ficha === c.ficha && e.unidade === c.unidade && JSON.stringify(e.decisoes) === JSON.stringify(c.decisoes);
}));
check('o material do controle é diferente do material do erro', controles.every(c => JSON.stringify(c.material) !== JSON.stringify(casos.find(x => x.id === L.idBase(c.id)).material)));
check('o material e o contexto não trazem a resposta (o texto do problema esperado)', erros.every(c => !JSON.stringify([c.material, c.contexto]).includes(c.esperado.problema)));
check('uns 25 a 40 casos de erro', erros.length >= 25 && erros.length <= 40, erros.length);
check('fichas de várias áreas (T, E, N, P, R, V, M)', ['T', 'E', 'N', 'P', 'R', 'V', 'M'].every(a => erros.some(c => c.ficha.startsWith(a))));
// Os casos vêm dos erros achados no módulo 1 (decisão 382); rascunhos novos (ex.: a unidade 9, A1-4) entram quando tiverem erro achado.
const MODULO1 = ['A1-1', 'A1-2', 'A1-9', 'A1-g12', 'A1-3', 'A1-g1', 'A1-22', 'A1-g11'];
check('as 8 unidades do módulo 1 aparecem', MODULO1.every(u => UNIDADES.has(u) && casos.some(c => c.unidade === u)));

console.log('== montar_lote.js');
const { lote, gabarito } = L.montarLote(casos, { semente: 1 });
const secoes = lote.split(/^## (?=C\d+\s*$)/m).slice(1);
const codigos = secoes.map(s => s.split('\n')[0].trim());
check('um item por caso, códigos C01, C02... em ordem', secoes.length === casos.length && codigos.every((c, i) => c === 'C' + String(i + 1).padStart(2, '0')), codigos.slice(0, 3));
check('o gabarito tem os mesmos códigos e cada caso uma vez', JSON.stringify(gabarito.itens.map(i => i.codigo)) === JSON.stringify(codigos) &&
  new Set(gabarito.itens.map(i => i.id)).size === casos.length);
check('o gabarito leva tipo, ficha, problema e palavras-chave', gabarito.itens.every(i => {
  const c = casos.find(x => x.id === i.id);
  return i.tipo === c.tipo && i.ficha === c.ficha && i.problema === c.esperado.problema;
}));
check('o lote traz o contexto e o material de cada caso', gabarito.itens.every((i, k) => {
  const c = casos.find(x => x.id === i.id);
  return secoes[k].includes(c.contexto) && secoes[k].includes(JSON.stringify(c.material, null, 1));
}));
const vaza = [...ids, 'controle', 'esperado', 'palavras_chave', 'reconstru', 'gabarito', 'decisão', 'decisao']
  .concat(erros.map(c => c.esperado.problema)).concat(casos.map(c => c.fonte.commit))
  .filter(t => lote.toLowerCase().includes(String(t).toLowerCase()));
check('o lote não vaza o gabarito (id, tipo, problema esperado, commit)', vaza.length === 0, vaza.slice(0, 5));
check('itens com e sem problema têm o mesmo formato', secoes.every(s => /\n\*\*Unidade:\*\* .+\n\n\*\*Contexto:\*\* .+\n\n\*\*Material:\*\*\n\n```json\n[\s\S]+\n```\n/.test(s)) &&
  new Set(secoes.map(s => (s.match(/\*\*\w+:\*\*/g) || []).join('|'))).size === 1);
check('as instruções pedem uma linha JSON por item com id, tem_problema, ficha e problema',
  ['"id": "C01"', '"tem_problema"', '"ficha"', '"problema"', 'aprendizados.md', 'checklist-verificacao-licao-curta.md'].every(t => lote.includes(t)));
check('mesma semente, mesmo lote', L.montarLote(casos, { semente: 1 }).lote === lote);
check('outra semente, outra ordem', JSON.stringify(L.montarLote(casos, { semente: 2 }).gabarito.itens.map(i => i.id)) !== JSON.stringify(gabarito.itens.map(i => i.id)));
check('--so=erro só traz erros; --so=controle só controles', L.montarLote(casos, { semente: 1, so: 'erro' }).gabarito.itens.every(i => i.tipo === 'erro') &&
  L.montarLote(casos, { semente: 1, so: 'erro' }).gabarito.total === erros.length &&
  L.montarLote(casos, { semente: 1, so: 'controle' }).gabarito.itens.every(i => i.tipo === 'controle'));
const pa = L.montarLote(casos, { semente: 1, parte: 'a' }).gabarito.itens, pb = L.montarLote(casos, { semente: 1, parte: 'b' }).gabarito.itens;
const semParA = pa.map(i => L.idBase(i.id)), semParB = pb.map(i => L.idBase(i.id));
check('--parte: nenhuma parte traz as duas versões do mesmo trecho', new Set(semParA).size === semParA.length && new Set(semParB).size === semParB.length);
check('--parte: cada erro e cada controle entra em exatamente uma das partes', casos.every(c => [...pa, ...pb].filter(i => i.id === c.id).length === 1));
check('--parte: as partes ficam equilibradas', Math.abs(pa.filter(i => i.tipo === 'erro').length - pb.filter(i => i.tipo === 'erro').length) <= 2, [pa.length, pb.length]);

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lote-revisor-'));
execFileSync(process.execPath, [path.join(DIR, 'montar_lote.js'), tmp, '--semente=3'], { stdio: 'pipe' });
const gabArq = JSON.parse(fs.readFileSync(path.join(tmp, 'gabarito.json'), 'utf8'));
check('pela linha de comando: escreve lote.md e gabarito.json com a semente pedida', fs.existsSync(path.join(tmp, 'lote.md')) && gabArq.semente === 3 && gabArq.total === casos.length &&
  fs.readFileSync(path.join(tmp, 'lote.md'), 'utf8') === L.montarLote(casos, { semente: 3 }).lote);

console.log('== pontuar.js');
check('normalizar tira acento, marcação e caixa', P.normalizar('*Ça* <b>VA</b> «bien»  é') === P.normalizar('ca va «bien» e') && P.normalizar("l’âge") === "l'age");
// Resposta de exemplo sobre o lote da semente 3: 3 erros pegos pela palavra-chave, 1 pela ficha, 1 marcado por outro motivo,
// 1 marcado como sem problema, os outros erros sem resposta; o 1º controle marcado (alarme falso), os outros corretos.
const g = gabArq.itens, ge = g.filter(i => i.tipo === 'erro'), gc = g.filter(i => i.tipo === 'controle');
const linhas = [];
ge.slice(0, 3).forEach(i => linhas.push({ id: i.codigo, tem_problema: true, ficha: 'ficha nova', problema: 'Problema: ' + i.palavras_chave[0].toUpperCase() + ' está errado.' }));
linhas.push({ id: ge[3].codigo, tem_problema: true, ficha: ge[3].ficha + ', A7', problema: 'algo vago' });
linhas.push({ id: ge[4].codigo, tem_problema: true, ficha: ge[4].ficha === 'V1' ? 'V2' : 'V1', problema: 'texto longo demais' });
linhas.push({ id: ge[5].codigo, tem_problema: false, ficha: null, problema: '' });
gc.forEach((i, k) => linhas.push({ id: i.codigo, tem_problema: k === 0, ficha: k === 0 ? 'E2' : null, problema: k === 0 ? 'duas respostas' : '' }));
const texto = 'Revisei o lote item por item.\n\n```json\n' + linhas.map(o => JSON.stringify(o)).join('\n') + '\n```\nFim. {não é json}\n' +
  JSON.stringify({ id: ge[0].codigo, tem_problema: false, ficha: null, problema: 'repetida: a primeira vale' });
const respostas = P.lerRespostas(texto);
check('lê as linhas JSON mesmo com texto e bloco de código em volta', respostas.size === linhas.length && respostas.get(ge[0].codigo).tem_problema === true);
const r = P.pontuar(gabArq, respostas);
check('pegou = 4 (3 por palavra-chave, 1 pela ficha)', r.pegou.length === 4, r.pegou.map(i => i.id));
check('marcou outra coisa = 1', r.marcouOutraCoisa.length === 1 && r.marcouOutraCoisa[0].codigo === ge[4].codigo);
check('deixou passar = erros sem resposta + o marcado como sem problema', r.deixouPassar.length === ge.length - 5 && r.deixouPassar.some(i => i.codigo === ge[5].codigo));
check('alarme falso = 1, com o id real do caso', r.alarmeFalso.length === 1 && r.alarmeFalso[0].id === gc[0].id && r.controleOk.length === gc.length - 1);
check('ficha certa = 1 (a que citou a ficha junto com outra)', r.fichaCerta.length === 1 && r.fichaCerta[0].codigo === ge[3].codigo);
check('sem resposta = erros que ficaram de fora', r.semResposta.length === ge.length - 6);
const rel = P.relatorio(r);
check('o resumo traz os números e lista quem passou e os alarmes com o id real', rel.includes(`pegou 4 (`) && rel.includes(`alarme falso 1 (`) &&
  rel.includes('Deixou passar:') && rel.includes(ge[5].id) && rel.includes('Alarme falso:') && rel.includes(gc[0].id));
fs.writeFileSync(path.join(tmp, 'resposta.txt'), texto);
const saida = execFileSync(process.execPath, [path.join(DIR, 'pontuar.js'), tmp, path.join(tmp, 'resposta.txt')]).toString();
check('pela linha de comando: imprime o mesmo resumo', saida.trim() === rel.trim());
fs.rmSync(tmp, { recursive: true, force: true });

summary('curriculo casos do revisor');
