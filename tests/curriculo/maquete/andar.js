#!/usr/bin/env node
// Anda pela maquete da lição curta como uma aluna: percorre todas as lições de uma unidade, respondendo certo.
// Uso: node tests/curriculo/maquete/andar.js <unidade> [--tema=light|dark] [--largura=390] [--fotos=<pasta>] [--telas=id1,id2]
// Detalhes em tests/curriculo/maquete/LEIA-ME.md. Sai com código 1 se houver erro de JavaScript ou travamento.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { chromium } = require('playwright');

const MAQUETE = path.resolve(__dirname, '../../../docs/i18n/curriculo/maquete-licao-curta/index.html');
const ESPERA_MS = 8000; // tempo máximo para a tela mudar depois de uma ação

function lerArgs(argv) {
  const a = { unidade: null, tema: 'light', largura: 390, fotos: null, telas: [] };
  for (const x of argv) {
    if (/^\d+$/.test(x)) a.unidade = +x;
    else if (x.startsWith('--tema=')) a.tema = x.slice(7);
    else if (x.startsWith('--largura=')) a.largura = +x.slice(10);
    else if (x.startsWith('--fotos=')) a.fotos = path.resolve(x.slice(8));
    else if (x.startsWith('--telas=')) a.telas = x.slice(8).split(',').filter(Boolean);
    else throw new Error('argumento desconhecido: ' + x);
  }
  if (!a.unidade) throw new Error('uso: node tests/curriculo/maquete/andar.js <unidade> [--tema=light|dark] [--largura=390] [--fotos=<pasta>] [--telas=id1,id2]');
  if (!['light', 'dark'].includes(a.tema)) throw new Error('--tema deve ser light ou dark');
  return a;
}

// O index.html gerado não tem doctype nem <html>: embrulha num documento completo, num arquivo temporário.
function embrulhar(tema) {
  const corpo = fs.readFileSync(MAQUETE, 'utf8');
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'maquete-'));
  const arq = path.join(pasta, 'maquete.html');
  fs.writeFileSync(arq, `<!doctype html>\n<html lang="pt-BR" data-theme="${tema}">\n<head><meta charset="utf-8">` +
    `<meta name="viewport" content="width=device-width, initial-scale=1"><title>maquete</title></head>\n<body>\n${corpo}\n</body></html>`);
  return { arq, pasta };
}

// Fala e áudio silenciosos: a fala "termina" na hora, para a maquete não esperar a voz do navegador.
const SILENCIAR = () => {
  const falso = { speaking: false, speak(u) { setTimeout(() => { try { u.onend && u.onend({}); } catch (e) {} }, 5); }, cancel() {}, pause() {}, resume() {}, getVoices() { return []; }, addEventListener() {}, removeEventListener() {} };
  Object.defineProperty(window, 'speechSynthesis', { value: falso, configurable: true });
  HTMLMediaElement.prototype.play = function () { return Promise.resolve(); };
  HTMLMediaElement.prototype.pause = function () {};
};

async function main() {
  const args = lerArgs(process.argv.slice(2));
  const { arq, pasta } = embrulhar(args.tema);
  if (args.fotos) fs.mkdirSync(args.fotos, { recursive: true });
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: args.largura, height: args.largura <= 600 ? 844 : 900 }, colorScheme: args.tema });
  await ctx.addInitScript(SILENCIAR);
  const page = await ctx.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text()); });
  const vistas = [];
  let travou = null;
  let totalLicoes = 0;

  const estado = () => page.evaluate(() => ({ i, id: S[i].id, tipo: S[i].type, lesson: S[i].lesson, unit: S[i].unit }));
  // Clica (de verdade, com checagem de visibilidade) o primeiro elemento que satisfaz a função, dentro da página.
  const clicarPor = async (fn, arg) => {
    const h = await page.evaluateHandle(fn, arg);
    const el = h.asElement();
    if (!el) throw new Error('elemento não encontrado: ' + JSON.stringify(arg));
    await el.click({ timeout: 4000 });
  };
  const opcao = (attr, valor) => clicarPor(([a, v]) => [...document.querySelectorAll('#screen .opt')].find(x => x.dataset[a] === v && !x.disabled), [attr, String(valor)]);
  const botao = id => page.click('#' + id, { timeout: 4000 });
  const continuar = async () => { await page.waitForSelector('#cont', { state: 'visible', timeout: ESPERA_MS }); await botao('cont'); };

  // Responde certo à tela atual e clica no que a aluna clicaria para seguir.
  const agir = async t => {
    switch (t.type) {
      case 'intro': case 'item': case 'nota': case 'd_cena': case 'd_ler': case 'd_fim': case 'fim':
        return botao('go');
      case 'ouvir':
        await botao('ouvir-devagar'); // o botão "devagar" existe e toca sem erro (revisão da unidade 2)
        await opcao('o', t.answer); return continuar();
      case 'complete': case 'funcao': case 'classificar': case 'vf': case 'd_vf': case 'd_lacuna':
        await opcao('o', t.answer); return continuar();
      case 'd_ouvir': case 'd_entendeu':
        await opcao('k', t.answer); return continuar();
      case 'montar': {
        for (const peca of t.answer) {
          await clicarPor(p => [...document.querySelectorAll('#screen .tiles .tile')].find(x => x.textContent.replace(/\u00a0/g, ' ') === p.replace(/\u00a0/g, ' ') && !x.disabled), peca);
        }
        await botao('check'); return continuar();
      }
      case 'digitar':
        await botao('ouvir-devagar');
        await page.fill('#campo', t.answer); await botao('check'); return continuar();
      case 'relacionar':
        for (let k = 0; k < t.pares.length; k++) {
          await clicarPor(n => document.querySelector(`#screen [data-e="${n}"]`), k);
          await clicarPor(n => document.querySelector(`#screen [data-d="${n}"]`), k);
        }
        return continuar();
      case 'd_ordenar':
        for (let j = 0; j < t.nLinhas; j++) await clicarPor(n => document.querySelector(`#pecas [data-j="${n}"]`), j);
        return continuar();
      case 'd_montar':
        for (let j = 0; j < t.nLinhas; j++) {
          await page.waitForFunction(n => document.querySelectorAll('#falas .bub').length === n + 1 && document.querySelector('#vaga') && document.querySelectorAll('#escolha .opt').length > 0, j, { timeout: ESPERA_MS });
          await clicarPor(c => [...document.querySelectorAll('#escolha .opt')].find(x => x.dataset.o === c && !x.disabled), t.linhas[j]);
        }
        return continuar();
      case 'd_papel':
        for (let n = 0; n < t.turnos.length; n++) {
          const tu = t.turnos[n];
          if (tu.outro) continue; // a fala do outro personagem aparece sozinha
          // espera o pedido deste turno aparecer
          await page.waitForFunction(p => document.querySelector('#pedido') && document.querySelector('#pedido').textContent === p && document.querySelectorAll('#escolha .opt').length > 0, tu.pedido, { timeout: ESPERA_MS });
          await clicarPor(c => [...document.querySelectorAll('#escolha .opt')].find(x => x.dataset.o === c && !x.disabled), tu.opcoes[tu.certa]);
        }
        return continuar();
      default:
        throw new Error('tipo de tela sem tratamento no script: ' + t.type);
    }
  };

  await page.goto('file://' + arq);
  await page.waitForFunction(() => typeof S !== 'undefined' && typeof go === 'function');
  const unidade = await page.evaluate(n => { const u = UNIDADES.find(x => x.n === n); return u ? { n: u.n, licoes: u.licoes.map(l => ({ key: l.key, n: l.n, primeira: l.primeira })) } : null; }, args.unidade);
  if (!unidade) { console.log(`unidade ${args.unidade} ${args.tema}: não existe na maquete`); await browser.close(); process.exit(1); }

  // Entra na aba da unidade como a aluna faria.
  await page.click(`#units [data-u="${unidade.n}"]`);

  externo:
  for (const lic of unidade.licoes) {
    totalLicoes++;
    await page.evaluate(id => go(id), lic.primeira);
    for (let passo = 0; passo < 400; passo++) {
      const est = await estado();
      if (est.lesson !== lic.key || est.tipo === 'unidade') break;
      vistas.push(est.id); if (process.env.ANDAR_DEBUG) console.error('tela', est.id, est.tipo);
      if (args.fotos && args.telas.includes(est.id)) {
        await page.waitForTimeout(150);
        await page.locator('#phone').screenshot({ path: path.join(args.fotos, `u${unidade.n}-${args.tema}-${est.id}.png`) });
      }
      const t = await page.evaluate(() => {
        const s = S[i], d = s.dlg;
        return { type: s.type, answer: s.answer, pares: s.pares, turnos: s.turnos, nLinhas: d ? d.lines.length : 0, linhas: d ? d.lines.map(l => l[1]) : null };
      });
      try {
        await agir(t);
        await page.waitForFunction(n => i !== n, est.i, { timeout: ESPERA_MS });
      } catch (e) {
        travou = `lição ${lic.n}, tela ${est.id} (${est.tipo}): ${String(e.message).split('\n')[0]}`;
        break externo;
      }
    }
  }
  await browser.close();
  fs.rmSync(pasta, { recursive: true, force: true });

  const unicas = new Set(vistas).size;
  console.log(`unidade ${args.unidade} ${args.tema}: ${vistas.length} telas (${unicas} distintas, ${totalLicoes} lições, largura ${args.largura}); erros: ${JSON.stringify(erros)}${travou ? '; TRAVOU em ' + travou : ''}`);
  process.exit(erros.length || travou ? 1 : 0);
}

main().catch(e => { console.error(e.message); process.exit(1); });
