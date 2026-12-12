// Carregador dos textos do painel em shared/i18n/i18n.js (Etapa 5 da abertura mais leve, 2026-12-12), sem navegador:
// quem pede, o que baixa em cada idioma, a marca do aparelho e o caso do arquivo que não chega (sem internet).
// Rodar: node tests/i18n-painel/test_unit.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const I18N = path.join(__dirname, '..', '..', 'shared', 'i18n');
let ok = 0, bad = 0;
const check = (n, c, x) => { if (c) ok++; else { bad++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x) : ''); } };
const tick = () => new Promise(r => setTimeout(r, 5));

function env({ stored = {}, siteLangs = null, falhar = [] } = {}){
  const store = Object.assign({}, stored), pedidos = [], eventos = [];
  const sb = { console: { warn(){}, log(){} }, URLSearchParams, Intl, Promise, Object, String, Number, setTimeout,
    CustomEvent: function(n, o){ this.type = n; this.detail = o && o.detail; } };
  sb.window = sb;
  sb.location = { search: '' };
  sb.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
  sb.dispatchEvent = (e) => eventos.push(e);
  sb.document = {
    currentScript: { src: 'http://x/shared/i18n/i18n.js' }, readyState: 'complete',
    documentElement: { setAttribute(){}, getAttribute: (k) => (k === 'data-site-langs' ? siteLangs : null) },
    head: { appendChild: (s) => {
      const nome = s.src.match(/([\w-]+)\.js$/)[1]; pedidos.push(nome);
      if (falhar.includes(nome)) return setTimeout(() => s.onerror && s.onerror(), 0);
      vm.runInContext(fs.readFileSync(path.join(I18N, nome + '.js'), 'utf8'), sb);
      setTimeout(() => s.onload && s.onload(), 0);
    } },
    createElement: () => ({}), querySelectorAll: () => [], addEventListener(){},
  };
  vm.createContext(sb);
  vm.runInContext(fs.readFileSync(path.join(I18N, 'i18n.js'), 'utf8'), sb);
  vm.runInContext(fs.readFileSync(path.join(I18N, 'pt-BR.js'), 'utf8'), sb);
  return { w: sb, store, pedidos, eventos, falhar };
}
const PKEY = 'rb.struggle.title'; // texto do Banco de Revisão (só da professora)

(async () => {
  // aluna: nada do painel
  let e = env();
  check('aluna: nada do painel baixado na abertura', e.pedidos.length === 0, e.pedidos);
  check('aluna: chave do painel não está no catálogo da aluna (viraria crua)', e.w.t(PKEY) === PKEY);
  check('aluna: painel não está pronto', e.w.panelI18nReady() === false);

  // professora em pt-BR
  e = env();
  const okp = await e.w.ensurePanelI18n();
  check('professora pt-BR: baixa só pt-BR-painel', okp === true && JSON.stringify(e.pedidos) === '["pt-BR-painel"]', e.pedidos);
  check('professora pt-BR: texto do painel aparece', e.w.t(PKEY) !== PKEY && e.w.t(PKEY).length > 3, e.w.t(PKEY));
  check('professora: aparelho marcado', e.store['i18n-painel'] === '1');
  check('professora: aviso i18n:painel', e.eventos.some(x => x.type === 'i18n:painel' && x.detail.ok === true));
  await e.w.ensurePanelI18n();
  check('pedir de novo não baixa outra vez', e.pedidos.length === 1, e.pedidos);
  // troca para inglês depois de abrir o painel: vem o en.js e o en-painel.js
  await e.w.setUiLang('en');
  check('trocar para en baixa en e en-painel', e.pedidos.includes('en') && e.pedidos.includes('en-painel'), e.pedidos);
  check('texto do painel em inglês', e.w.t(PKEY) !== PKEY && e.w.panelI18nReady(), e.w.t(PKEY));

  // aparelho marcado: baixa na abertura, sem login
  e = env({ stored: { 'i18n-painel': '1' } });
  await tick();
  check('aparelho marcado: pt-BR-painel pedido na abertura', e.pedidos.includes('pt-BR-painel'), e.pedidos);
  check('aparelho marcado: pronto sem ninguém pedir', e.w.panelI18nReady() === true);

  // site em inglês (/pt): vêm os dois arquivos do painel
  e = env({ siteLangs: 'en' });
  await e.w.i18nReady;
  await e.w.ensurePanelI18n();
  check('site em inglês: baixa pt-BR-painel e en-painel', e.pedidos.includes('pt-BR-painel') && e.pedidos.includes('en-painel'), e.pedidos);

  // whenPanelI18nReady: espera e chama de volta uma vez
  e = env();
  let n = 0;
  const esperou = e.w.whenPanelI18nReady(() => n++);
  check('whenPanelI18nReady: espera quando não está pronto', esperou === true);
  await tick(); await tick();
  check('whenPanelI18nReady: chama de volta depois que chegou', n === 1 && e.w.panelI18nReady(), n);
  check('whenPanelI18nReady: pronto = não espera', e.w.whenPanelI18nReady(() => n++) === false && n === 1);

  // sem internet: a tela pedida abre assim mesmo UMA vez (sem ficar em volta) e o próximo pedido tenta de novo
  e = env({ falhar: ['pt-BR-painel'] });
  let m = 0, prontoDentro = null;
  // a tela chama de novo a própria porta (como switchTeacherPanelSection): dentro da volta ela pode montar
  const porta = () => { if (e.w.whenPanelI18nReady(porta)) return; m++; prontoDentro = e.w.panelI18nReady(); };
  porta();
  await tick(); await tick();
  check('arquivo não chegou: a tela abre mesmo assim, uma vez só', m === 1 && prontoDentro === true, [m, prontoDentro]);
  check('arquivo não chegou: depois volta a "não pronto" (o próximo pedido tenta de novo)', e.w.panelI18nReady() === false);
  check('arquivo não chegou: t() nunca lança e devolve a chave', e.w.t(PKEY) === PKEY);
  e.falhar.length = 0;
  porta();
  await tick(); await tick();
  check('internet voltou: próxima troca de seção baixa o arquivo e monta', m === 2 && e.pedidos.filter(x => x === 'pt-BR-painel').length === 2 && e.w.t(PKEY) !== PKEY && e.w.panelI18nReady(), [m, e.pedidos]);
  // erro dentro da tela não some: vai para o console (erro não tratado), como antes
  e = env();
  const erros = [];
  e.w.setTimeout = (fn) => { try { fn(); } catch (x) { erros.push(x.message); } };
  e.w.whenPanelI18nReady(() => { throw new Error('quebrou'); });
  await tick(); await tick();
  check('erro dentro da tela não é engolido (vai para o console)', erros.includes('quebrou'), erros);

  console.log(`carregador dos textos do painel: ${ok}/${ok + bad} verificações` + (bad ? ` (${bad} FALHARAM)` : ' — OK'));
  process.exit(bad ? 1 : 0);
})();
