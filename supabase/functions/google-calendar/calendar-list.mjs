// Lista completa de agendas do Google (P-122, revisão diária de 2026-12-10). O calendarList devolve no máximo 250 por página
// e manda nextPageToken quando há mais; antes só a 1ª página era lida, e uma agenda além da 250ª não entrava na lista nem,
// desde a 174, ficava protegida de sair dela. Peça pura (Node e Deno), testada em tests/google-agenda-lista/test_paginas.mjs.
//
// getPage(pageToken|null) -> { status, body }. Devolve [{ id, summary, primary }] de todas as páginas.
// Qualquer página com erro lança (a chamada inteira falha e nada é gravado, como antes). Teto de 20 páginas (5.000 agendas)
// para nunca girar sem fim se o Google repetir o mesmo token.
export const CALENDAR_LIST_MAX_PAGES = 20;

export async function listAllCalendars(getPage) {
  const out = [];
  let token = null;
  for (let i = 0; i < CALENDAR_LIST_MAX_PAGES; i++) {
    const { status, body } = await getPage(token);
    if (status !== 200) throw new Error(`calendarList ${status}`);
    for (const c of (body && body.items) || []) {
      out.push({ id: c.id, summary: c.summaryOverride || c.summary, primary: !!c.primary });
    }
    const next = body && body.nextPageToken;
    if (!next || next === token) return out;
    token = next;
  }
  throw new Error('calendarList too_many_pages');
}
