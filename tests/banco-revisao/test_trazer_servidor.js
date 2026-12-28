// P-137: "Trazer meu progresso" só LÊ o progresso do servidor (sem loadState, sem mexer no STATE).
// Rodar: node tests/banco-revisao/test_trazer_servidor.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..');
let passed = 0, failed = 0;
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x) : ''); } };
const src = fs.readFileSync(path.join(ROOT, 'shared/progresso-trazer.js'), 'utf8');
const enc = obj => 'PBP1.' + Buffer.from(JSON.stringify(obj), 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const card = (id, rowId, extra) => Object.assign({ id, rowId, origin: 'teacher', state: 'new', reps: 0, lapses: 0, due: 0 }, extra || {});
const bank = [1, 2, 3].map(n => ({ teacher_flashcard_id: n, import_key: 'k' + n, question: 'q' + n, answer: 'a' + n }));
const code = enc({ v: 1, t: Date.now(), e: [['k1', 3, '2099-01-09', 4], ['k2', 3, '2099-01-09', 4], ['k3', 3, '2099-01-09', 4]] });

// Roda o fluxo (confere -> confirma) com um servidor simulado. serverCards = cartões salvos; fail = leitura do progress falha.
async function run({ stateCards, serverCards, failRead }) {
  const events = { saves: 0, loads: 0, reads: 0, msgs: [] };
  const handlers = {}; let html = '';
  const box = {
    set innerHTML(v) { html = v; for (const k of Object.keys(handlers)) delete handlers[k]; const m = /class="bpd-err" role="alert">([^<]*)</.exec(v); if (m) events.msgs.push(m[1]); },
    get innerHTML() { return html; },
    querySelector(sel) {
      if (sel === '.bpd-code') return { value: code };
      const a = /data-a="(\w+)"/.exec(sel); if (!a) return null;
      if (!html.includes('data-a="' + a[1] + '"')) return null;
      return { disabled: false, addEventListener: (_, fn) => { handlers[a[1]] = fn; } };
    },
  };
  let serverRow = { data: { frances: { cards: serverCards } } };
  const ctx = vm.createContext({
    console, TextDecoder, TextEncoder, Uint8Array, Math, Date, JSON, Set, Map,
    atob: s => Buffer.from(s, 'base64').toString('binary'), btoa: s => Buffer.from(s, 'binary').toString('base64'),
    localStorage: { getItem: () => null, setItem: () => {} },
    document: { querySelector: () => box, getElementById: () => null, removeEventListener() {} },
    STATE: { cards: stateCards }, CURRENT_USER: { id: 'u1' }, APP_KEY: 'frances',
    escapeHTML: s => String(s), t: k => k, tp: k => k,
    progressBlockKey: () => 'frances',
    loadState: async () => { events.loads++; },
    saveState: async () => { events.saves++; },
    supabaseClient: {
      rpc: async () => ({ data: bank, error: null }),
      from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => { events.reads++; return failRead ? { data: null, error: { message: 'boom' } } : { data: serverRow, error: null }; } }) }) }),
    },
  });
  vm.runInContext(src, ctx, { filename: 'progresso-trazer.js' });
  vm.runInContext('bankProgressStep1()', ctx);
  await handlers.check();
  const afterCheck = { html, handlers: Object.keys(handlers) };
  let afterGo = null;
  if (handlers.go) { await handlers.go(); afterGo = { html }; }
  return { ctx, events, afterCheck, afterGo, state: ctx.STATE };
}

(async () => {
  // Caso 1: resposta local ainda não salva continua no STATE depois do Trazer.
  const local = card('t1', 1, { state: 'review', reps: 1, lastReview: 123, due: 999, stability: 2 }); // estudou agora, ainda sem salvar
  const t2 = card('t2', 2), t3 = card('t3', 3);
  const r1 = await run({
    stateCards: [local, t2, t3],
    serverCards: [{ id: 't1', state: 'new', reps: 0 }, { id: 't2', state: 'new', reps: 0 }, { id: 't3', state: 'review', reps: 4 }], // t3 já tem histórico só no servidor
    failRead: false,
  });
  check('caso 1: nunca chama loadState', r1.events.loads === 0, r1.events.loads);
  check('caso 1: a resposta local não salva continua no STATE (mesmo objeto, reps 1, due 999)', r1.state.cards[0] === local && local.reps === 1 && local.due === 999 && local.state === 'review' && local.lastReview === 123, local);
  check('caso 1: quem tem histórico só no servidor não é sobrescrito', t3.state === 'new' && t3.reps === 0 && !t3.fsrsMigrated);
  check('caso 1: só o cartão sem histórico em lugar nenhum entra (t2)', t2.state === 'review' && t2.reps === 3 && t2.fsrsMigrated === true);
  check('caso 1: mesmo número de cartões no STATE', r1.state.cards.length === 3);
  check('caso 1: a conferência mostrou 1 entra e 2 com histórico', /<b class="is-ok">1<\/b>/.test(r1.afterCheck.html) && />2<\/b>/.test(r1.afterCheck.html), r1.afterCheck.html);

  // Caso 2: leitura com erro mostra o aviso e não grava (na conferência).
  const c2 = [card('t1', 1), card('t2', 2), card('t3', 3)];
  const r2 = await run({ stateCards: c2, serverCards: [], failRead: true });
  check('caso 2: leitura com erro mostra progImp.errNetwork', r2.events.msgs.includes('progImp.errNetwork'), r2.events.msgs);
  check('caso 2: não chama saveState nem loadState', r2.events.saves === 0 && r2.events.loads === 0, r2.events);
  check('caso 2: não avançou para a conferência e nenhum cartão mudou', !r2.afterCheck.html.includes('bpd-res') && c2.every(c => c.state === 'new' && !c.reps));

  // Caso 2b: a leitura funciona na conferência e falha na hora de gravar: aviso e nada gravado.
  const c3 = [card('t1', 1), card('t2', 2), card('t3', 3)];
  const events3 = { saves: 0 };
  const r3 = await (async () => {
    // roda a conferência com servidor bom e troca o cliente para falhar antes de confirmar
    const handlers = {}; let html = ''; const msgs = [];
    const box = { set innerHTML(v) { html = v; for (const k of Object.keys(handlers)) delete handlers[k]; const m = /class="bpd-err" role="alert">([^<]*)</.exec(v); if (m) msgs.push(m[1]); }, get innerHTML() { return html; },
      querySelector(sel) { if (sel === '.bpd-code') return { value: code }; const a = /data-a="(\w+)"/.exec(sel); if (!a || !html.includes('data-a="' + a[1] + '"')) return null; return { disabled: false, addEventListener: (_, fn) => { handlers[a[1]] = fn; } }; } };
    let fail = false;
    const ctx = vm.createContext({ console, TextDecoder, TextEncoder, Uint8Array, Math, Date, JSON, Set, Map, atob: s => Buffer.from(s, 'base64').toString('binary'), btoa: s => Buffer.from(s, 'binary').toString('base64'), localStorage: { getItem: () => null, setItem: () => {} },
      document: { querySelector: () => box, getElementById: () => null, removeEventListener() {} }, STATE: { cards: c3 }, CURRENT_USER: { id: 'u1' }, APP_KEY: 'frances', escapeHTML: s => String(s), t: k => k, tp: k => k, progressBlockKey: () => 'frances',
      loadState: async () => {}, saveState: async () => { events3.saves++; },
      supabaseClient: { rpc: async () => ({ data: bank, error: null }), from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => fail ? { data: null, error: { message: 'boom' } } : { data: { data: { frances: { cards: [] } } }, error: null } }) }) }) } });
    vm.runInContext(src, ctx); vm.runInContext('bankProgressStep1()', ctx);
    await handlers.check(); fail = true; await handlers.go();
    return { msgs };
  })();
  check('caso 2b: leitura que falha na hora de gravar mostra errNetwork e não chama saveState', r3.msgs.includes('progImp.errNetwork') && events3.saves === 0 && c3.every(c => c.state === 'new'), { msgs: r3.msgs, saves: events3.saves });

  // Código: o Reload não chama loadState e não escreve no STATE.
  const body = /async function bankProgressReload\(\)[\s\S]*?\n}\n/.exec(src)[0];
  check('código: bankProgressReload não chama loadState nem escreve em STATE', !/loadState|STATE\s*[.=]/.test(body.replace(/\/\/.*$/gm, '')), body);

  console.log(`trazer progresso (P-137, leitura sem tocar no STATE): ${passed}/${passed + failed} verificações${failed ? ' — ' + failed + ' FALHAS' : ' — OK'}`);
  process.exit(failed ? 1 : 0);
})();
