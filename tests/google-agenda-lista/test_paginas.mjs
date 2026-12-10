// P-122: a lista de agendas do Google tem várias páginas (até 250 por página). Rodar: node tests/google-agenda-lista/test_paginas.mjs
import { listAllCalendars, CALENDAR_LIST_MAX_PAGES } from '../../supabase/functions/google-calendar/calendar-list.mjs';
let ok = 0, fail = 0;
const eq = (a, b, m) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { fail++; console.log('  FALHOU:', m, JSON.stringify(a), '!=', JSON.stringify(b)); } };
const cal = (i) => ({ id: `c${i}`, summary: `Agenda ${i}` });
function pager(pages) { const seen = []; const fn = async (t) => { seen.push(t); const i = t ? Number(t) : 0; return pages[i]; }; fn.seen = seen; return fn; }

// 1 página só: igual a antes
let p = pager([{ status: 200, body: { items: [cal(1), { id: 'p', summary: 'Principal', primary: true }] } }]);
eq(await listAllCalendars(p), [{ id: 'c1', summary: 'Agenda 1', primary: false }, { id: 'p', summary: 'Principal', primary: true }], '1 página');
eq(p.seen, [null], '1 pedido só');

// 3 páginas: junta todas, na ordem, seguindo o nextPageToken
const big = Array.from({ length: 250 }, (_, i) => cal(i));
p = pager([{ status: 200, body: { items: big, nextPageToken: '1' } }, { status: 200, body: { items: big.slice(0, 250).map((c) => ({ ...c, id: c.id + 'b' })), nextPageToken: '2' } }, { status: 200, body: { items: [cal('fim')] } }]);
const all = await listAllCalendars(p);
eq(all.length, 501, '501 agendas em 3 páginas');
eq(all[500].id, 'cfim', 'a última vem da 3ª página');
eq(p.seen, [null, '1', '2'], 'segue os tokens');

// nome trocado pela pessoa (summaryOverride) vale mais que o nome original
p = pager([{ status: 200, body: { items: [{ id: 'x', summary: 'Original', summaryOverride: 'Meu nome' }] } }]);
eq((await listAllCalendars(p))[0].summary, 'Meu nome', 'summaryOverride');

// erro em qualquer página: a chamada inteira falha (nada é gravado)
p = pager([{ status: 200, body: { items: [cal(1)], nextPageToken: '1' } }, { status: 500, body: {} }]);
let err = ''; try { await listAllCalendars(p); } catch (e) { err = e.message; }
eq(err, 'calendarList 500', 'erro na 2ª página lança');

// lista vazia e corpo sem items
p = pager([{ status: 200, body: {} }]);
eq(await listAllCalendars(p), [], 'sem items = lista vazia');

// Google repetindo o mesmo token: para, sem girar
const loop = async (t) => ({ status: 200, body: { items: [cal(t || 0)], nextPageToken: 'mesmo' } });
eq((await listAllCalendars(loop)).length, 2, 'token repetido para na 2ª página');

// tokens sempre novos: para no teto
let n = 0; const sempreNovo = async () => ({ status: 200, body: { items: [], nextPageToken: 't' + (++n) } });
err = ''; try { await listAllCalendars(sempreNovo); } catch (e) { err = e.message; }
eq([err, n], ['calendarList too_many_pages', CALENDAR_LIST_MAX_PAGES], 'teto de páginas');

console.log(`${ok}/${ok + fail} ok`);
process.exit(fail ? 1 : 0);
