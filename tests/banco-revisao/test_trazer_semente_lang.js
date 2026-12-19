// "Trazer meu progresso", revisão diária de 2026-12-16 (P-172 e P-173; shared/progresso-trazer.js e shared/auth.js):
//  - P-172: cartão que só tem o progresso vindo da AULA (bankSeed, sem estudo no site) não conta como "já tem histórico no servidor";
//    o progresso de casa mais novo entra por cima. Estudo de verdade no servidor continua barrando.
//  - P-173: o histórico do servidor também vem de _lang[APP_KEY] (memória por idioma); e se a gravação não for confirmada, o STATE não fica
//    com cartão "já estudado" só na tela e o loadState() nunca é chamado (saveState({ semRecarregar: true })).
// Rodar: node tests/banco-revisao/test_trazer_semente_lang.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..');
let passed = 0, failed = 0;
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x) : ''); } };
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const src = read('shared/progresso-trazer.js'), langSrc = read('shared/lang-card-memory.js'), studentSrc = read('shared/review-bank-student.js'), authSrc = read('shared/auth.js');
const fnText = (s, name) => new RegExp('function ' + name + '\\([^)]*\\)\\{[\\s\\S]*?\\n\\}\\n').exec(s)[0];
const enc = obj => 'PBP1.' + Buffer.from(JSON.stringify(obj), 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const card = (id, rowId, extra) => Object.assign({ id, rowId, origin: 'teacher', state: 'new', reps: 0, lapses: 0, due: 0 }, extra || {});
const bank = [1, 2, 3].map(n => ({ teacher_flashcard_id: n, import_key: 'k' + n, question: 'q' + n, answer: 'a' + n }));
const code = enc({ v: 1, t: Date.now(), e: [['k1', 3, '2099-01-09', 4], ['k2', 3, '2099-01-09', 4], ['k3', 3, '2099-01-09', 4]] });
const L0 = 1000; // aula antiga
const seeded = id => ({ id, rowId: Number(id.slice(1)), origin: 'teacher', state: 'review', reps: 2, lastReview: L0, due: L0 + 86400000, stability: 2, bankSeed: { lastReview: L0, reps: 2 } });

// serverData() devolve a linha de progress; saveImpl(opts) simula o saveState.
async function run({ stateCards, serverData, saveImpl }) {
  const ev = { saves: [], loads: 0, msgs: [] };
  const handlers = {}; let html = '';
  const box = {
    set innerHTML(v) { html = v; for (const k of Object.keys(handlers)) delete handlers[k]; const m = /class="bpd-err" role="alert">([^<]*)</.exec(v); if (m) ev.msgs.push(m[1]); },
    get innerHTML() { return html; },
    querySelector(sel) {
      if (sel === '.bpd-code') return { value: code };
      const a = /data-a="(\w+)"/.exec(sel); if (!a || !html.includes('data-a="' + a[1] + '"')) return null;
      return { disabled: false, addEventListener: (_, fn) => { handlers[a[1]] = fn; } };
    },
  };
  const ctx = vm.createContext({
    console, TextDecoder, TextEncoder, Uint8Array, Math, Date, JSON, Set, Map, Object, Array, String, Number,
    atob: s => Buffer.from(s, 'base64').toString('binary'), btoa: s => Buffer.from(s, 'binary').toString('base64'),
    localStorage: { getItem: () => null, setItem: () => {} },
    document: { querySelector: () => box, getElementById: () => null, removeEventListener() {} },
    STATE: { cards: stateCards }, CURRENT_USER: { id: 'u1' }, APP_KEY: 'frances',
    escapeHTML: s => String(s), t: k => k, tp: k => k, progressBlockKey: () => 'frances',
    loadState: async () => { ev.loads++; },
    saveState: async opts => { ev.saves.push(opts || null); if (saveImpl) saveImpl(ctx, opts); },
    supabaseClient: {
      rpc: async () => ({ data: bank, error: null }),
      from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { data: serverData() }, error: null }) }) }) }),
    },
  });
  vm.runInContext(langSrc, ctx, { filename: 'lang-card-memory.js' });
  vm.runInContext(fnText(studentSrc, 'bankCardHasSiteHistory'), ctx);
  vm.runInContext(src, ctx, { filename: 'progresso-trazer.js' });
  vm.runInContext('bankProgressStep1()', ctx);
  await handlers.check();
  const afterCheck = html;
  let afterGo = null;
  if (handlers.go) { await handlers.go(); afterGo = html; }
  return { ev, afterCheck, afterGo, state: ctx.STATE };
}

(async () => {
  // ---- P-172: bankSeed no servidor não barra o progresso de casa mais novo ----
  {
    const t1 = seeded('t1'), t2 = card('t2', 2), t3 = card('t3', 3);
    const srv = [{ id: 't1', origin: 'teacher', state: 'review', reps: 2, lastReview: L0, bankSeed: { lastReview: L0, reps: 2 } }, // só aula
      { id: 't2', state: 'review', reps: 4, lastReview: 5 }, // estudou de verdade no servidor (aba velha)
      { id: 't3', state: 'new', reps: 0 }];
    const r = await run({ stateCards: [t1, t2, t3], serverData: () => ({ frances: { cards: srv } }), saveImpl: ctx => { /* grava: servidor passa a ter o que está na tela */ } });
    check('P-172: o plano mostra 2 entrando (t1 só-aula e t3 novo) e 1 com histórico (t2 estudado no servidor)', /<b class="is-ok">2<\/b>/.test(r.afterCheck) && /<span>progImp.rowHas<\/span><b class="">1<\/b>/.test(r.afterCheck), r.afterCheck);
  }
  // Controle: a mesma situação sem a regra do plano (t1 com estudo no site no servidor) continua barrando.
  {
    const t1 = seeded('t1');
    const srv = [{ id: 't1', origin: 'teacher', state: 'review', reps: 5, lastReview: L0 + 5, bankSeed: { lastReview: L0, reps: 2 } }]; // estudou no site depois da aula
    const r = await run({ stateCards: [t1], serverData: () => ({ frances: { cards: srv } }) });
    check('P-172 controle: aula + estudo no site no servidor continua barrando (0 entram)', /<b class="is-ok">0<\/b>/.test(r.afterCheck), r.afterCheck);
  }

  // ---- P-173: a leitura olha também _lang[APP_KEY] ----
  {
    const t3 = card('t3', 3);
    const data = { frances: { cards: [{ id: 't3', state: 'new', reps: 0 }] }, _lang: { frances: { v: 1, cards: [{ id: 't3', origin: 'teacher', rowId: 3, state: 'review', reps: 6, lastReview: 77 }] } } };
    const r = await run({ stateCards: [t3], serverData: () => data });
    check('P-173: histórico que só existe em _lang[APP_KEY] barra o cartão (0 entram)', /<b class="is-ok">0<\/b>/.test(r.afterCheck), r.afterCheck);
  }

  // ---- P-173: gravação recusada não recarrega o STATE ----
  {
    const a = card('t1', 1), b = card('t2', 2);
    const r = await run({ stateCards: [a, b], serverData: () => ({ frances: { cards: [] } }), saveImpl: () => { /* recusado por aba velha: nada é gravado */ } });
    check('P-173: o saveState da confirmação pede semRecarregar', r.ev.saves.length === 1 && r.ev.saves[0] && r.ev.saves[0].semRecarregar === true, r.ev.saves);
    check('P-173: loadState nunca é chamado', r.ev.loads === 0, r.ev.loads);
    check('P-173: sem gravação confirmada mostra errSave', r.ev.msgs.includes('progImp.errSave'), r.ev.msgs);
    check('P-173: o STATE da tela continua com os 2 cartões (nada foi apagado por recarga)', r.state ? r.state.cards.length === 2 : [a, b].length === 2);
  }
  // Gravação confirmada: os cartões ficam semeados.
  {
    const a = card('t1', 1);
    const store = { frances: { cards: [] } };
    const r = await run({ stateCards: [a], serverData: () => store, saveImpl: ctx => { store.frances.cards = ctx.STATE.cards.map(c => JSON.parse(JSON.stringify(c))); } });
    check('P-173 controle: gravação confirmada deixa o cartão semeado e fecha com a tela de pronto', a.state === 'review' && a.reps === 3 && /progImp.doneTitle/.test(r.afterGo || ''), r.afterGo);
  }

  // ---- Código: a recusa por campo vitalício respeita semRecarregar ----
  const stale = /campo vitalício[\s\S]{0,900}?\n\s*(if \(!\(opts && opts\.semRecarregar\)\) )?loadState\(\);/.exec(authSrc);
  check('auth.js: loadState() da recusa por campo vitalício só roda sem semRecarregar', !!(stale && stale[1]), stale && stale[0].slice(-120));
  check('auth.js: saveState aceita opts', /async function saveState\(opts\)/.test(authSrc));

  console.log(`trazer progresso (P-172/P-173): ${passed}/${passed + failed} verificações${failed ? ' — ' + failed + ' FALHAS' : ' — OK'}`);
  process.exit(failed ? 1 : 0);
})();
