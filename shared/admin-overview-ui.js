// ---------- Visão Geral (Painel de Admin, Central de Controle): peças puras de tela ----------
// Dado -> string HTML (sem rede e sem DOM global), no Design System do painel (classes p-*; o que é só desta tela fica em
// shared/admin-overview.css, classes aov-*). Busca de dados e eventos: shared/admin-overview.js. Plano e decisões da autora:
// docs/central-de-controle-plano.md (seção 5). Testado em tests/central-de-controle/test_overview_ui_unit.js.
// Todo texto vindo do banco passa por escapeHTML; todo texto visível por t()/tp() (chaves admin.overview.*).
//
// Depende de: shared/i18n (t, tp, fmtDate, fmtNumber), shared/profile.js (escapeHTML).

const AOV_PERIODS = [7, 30, 90];
const AOV_SCOPES = ['mine', 'others', 'all'];
// Rótulos por chave de i18n (a chave do objeto é o appKey; o texto vem do catálogo), no padrão de STUDENT_LANGUAGE_LABELS.
const AOV_LANG_LABELS = {
  frances: () => t('fieldEditor.lang.fr'),
  mandarim: () => t('admin.students.lang.mandarim'),
  portugues: () => t('admin.students.lang.portugues'),
};
// A lista de idiomas vem do registro (languages/registry.js); idioma novo entra sozinho (2026-11-28, tests/registro).
const AOV_LANGUAGES = ['all'].concat(typeof LanguageRegistry !== 'undefined' && LanguageRegistry.appKeys ? LanguageRegistry.appKeys() : Object.keys(AOV_LANG_LABELS));
const AOV_BANDS = ['nenhum', 'baixo', 'medio', 'alto', 'altissimo'];
// Seletor "7 dias | 4 semanas" do bloco Engajamento (172, pedido da autora, 2026-12-07): 4 semanas tem 4 faixas, sem Altíssimo.
const AOV_ENG_WINDOWS = ['7d', '4w'];
const AOV_BANDS_4W = ['nenhum', 'baixo', 'medio', 'alto'];
const AOV_SITUATIONS = ['ok', 'warn', 'stopped', 'none'];
const AOV_SITUATION_CLASS = { ok: 'p-selo--ok', warn: 'p-selo--aviso', stopped: 'p-selo--erro', none: '' };

function aovEsc(v){ return escapeHTML(v == null ? '' : String(v)); }
function aovNum(n){ return typeof fmtNumber === 'function' ? fmtNumber(Number(n) || 0) : String(Number(n) || 0); }
// Plural com zero no plural ('0 dias', não '0 dia' como o Intl faz em pt-BR).
function aovTp(key, n, params){ return tp(key, n === 0 ? 2 : n, Object.assign({ n }, params || {})); }

// 'AAAA-MM-DD' -> Date local (meia-noite do dia certo; new Date('AAAA-MM-DD') seria meia-noite UTC e mudaria de dia no Brasil).
function aovParseDay(s){
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
}
function aovDayLabel(s){
  const d = aovParseDay(s);
  return d ? fmtDate(d, { day: '2-digit', month: '2-digit' }) : aovEsc(s);
}

function aovLangLabel(key){
  if (key === 'all') return t('admin.overview.lang.all');
  if (AOV_LANG_LABELS[key]) return AOV_LANG_LABELS[key]();
  return typeof languageDisplayName === 'function' ? languageDisplayName(key) : String(key || '');
}

// Idioma do filtro sem site aberto: fora do registro ou com `enabled: false` ('all' nunca).
function aovLanguageWithoutSite(lang){
  if (!lang || lang === 'all' || typeof LanguageRegistry === 'undefined' || !LanguageRegistry.byAppKey) return false;
  const l = LanguageRegistry.byAppKey(lang);
  return !l || !l.enabled;
}

function aovBand(days){
  const d = Number(days) || 0;
  return d <= 0 ? 'nenhum' : d === 1 ? 'baixo' : d <= 3 ? 'medio' : d <= 5 ? 'alto' : 'altissimo';
}

// ---- filtros ----
// st = { days, scope, language }
function aovSegHTML(name, label, values, current, labelOf){
  return `<div class="aov-filtro"><span class="aov-filtro-rotulo" id="aov-rot-${name}">${aovEsc(label)}</span>
    <div class="p-seg" role="group" aria-labelledby="aov-rot-${name}">${values.map(v => `<button type="button" data-aov-${name}="${aovEsc(v)}" aria-pressed="${String(v) === String(current)}">${aovEsc(labelOf(v))}</button>`).join('')}</div></div>`;
}
function aovFiltersHTML(st){
  return `<article class="aov-filtros" data-aov="filtros">
    ${aovSegHTML('periodo', t('admin.overview.filter.period'), AOV_PERIODS, st.days, v => t(`admin.overview.period.${v}`))}
    ${aovSegHTML('quem', t('admin.overview.filter.scope'), AOV_SCOPES, st.scope, v => t(`admin.overview.scope.${v}`))}
    ${aovSegHTML('idioma', t('admin.overview.filter.language'), AOV_LANGUAGES, st.language, aovLangLabel)}
  </article>`;
}

// ---- números ----
function aovKpi(value, label, detail){
  return `<article class="p-indicador"><span class="p-indicador-rotulo">${aovEsc(label)}</span><span class="p-indicador-valor">${aovEsc(value)}</span>${detail ? `<span class="p-indicador-detalhe">${aovEsc(detail)}</span>` : ''}</article>`;
}
function aovKpisHTML(stats, scope){
  const tot = (stats && stats.totals) || {};
  const avg = tot.engagement_avg == null ? 0 : Number(tot.engagement_avg);
  const avgTxt = typeof fmtNumber === 'function' ? fmtNumber(avg, { maximumFractionDigits: 1 }) : String(avg);
  return `<div class="p-indicadores" data-aov="numeros">
    ${aovKpi(aovNum(tot.accounts), t(scope === 'mine' ? 'admin.overview.kpi.students' : 'admin.overview.kpi.accounts'))}
    ${aovKpi(aovNum(tot.active), t('admin.overview.kpi.active'), t('admin.overview.kpi.activeDetail'))}
    ${aovKpi(avgTxt, t('admin.overview.kpi.engagement'), t('admin.overview.kpi.engagementDetail'))}
    ${aovKpi(aovNum(tot.new_accounts), t('admin.overview.kpi.new'))}
    ${aovKpi(aovNum(tot.premium), t('admin.overview.kpi.premium'))}
  </div>`;
}

// ---- gráfico de linhas (SVG à mão) ----
// series = [{ key, label, values: [n...] }], days = ['AAAA-MM-DD'...]. Cores por token (classes aov-serie--<key>).
// Acessível: figure com resumo no aria-label do svg e uma tabela só para leitor de tela com todos os valores.
function aovNiceMax(n){
  if (n <= 4) return 4;
  const pow = Math.pow(10, Math.floor(Math.log10(n)));
  const steps = [1, 2, 2.5, 5, 10];
  for (const s of steps){ if (n <= s * pow) return s * pow; }
  return 10 * pow;
}
function aovLineChartHTML(id, title, days, series){
  const W = 640, H = 190, padL = 34, padR = 10, padT = 10, padB = 26;
  const all = series.flatMap(s => s.values.map(v => Number(v) || 0));
  const max = all.length ? Math.max(...all) : 0;
  const top = aovNiceMax(max);
  const n = days.length;
  const x = (i) => padL + (n <= 1 ? (W - padL - padR) / 2 : i * (W - padL - padR) / (n - 1));
  const y = (v) => padT + (H - padT - padB) * (1 - (Number(v) || 0) / top);
  const grid = [0, top / 2, top].map(g => `<line class="aov-grade" x1="${padL}" x2="${W - padR}" y1="${y(g).toFixed(1)}" y2="${y(g).toFixed(1)}"/><text class="aov-eixo" x="${padL - 6}" y="${(y(g) + 4).toFixed(1)}" text-anchor="end">${aovEsc(aovNum(g))}</text>`).join('');
  // Poucos rótulos no eixo x (primeiro, meio e último dia) para caber no celular.
  const ticks = n ? Array.from(new Set([0, Math.floor((n - 1) / 2), n - 1])) : [];
  const xlab = ticks.map(i => `<text class="aov-eixo" x="${x(i).toFixed(1)}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}">${aovEsc(aovDayLabel(days[i]))}</text>`).join('');
  const lines = series.map(s => {
    const pts = s.values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
    const dots = n <= 31 ? s.values.map((v, i) => `<circle class="aov-ponto aov-serie--${aovEsc(s.key)}" cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="2.6"/>`).join('') : '';
    return `<polyline class="aov-linha aov-serie--${aovEsc(s.key)}" points="${pts}"/>${dots}`;
  }).join('');
  const from = n ? aovDayLabel(days[0]) : '', to = n ? aovDayLabel(days[n - 1]) : '';
  const aria = t('admin.overview.chart.aria', { title, from, to, max: aovNum(max) });
  const legend = `<p class="p-legenda">${series.map(s => `<span class="aov-legenda--${aovEsc(s.key)}">${aovEsc(s.label)}: <b>${aovEsc(aovNum(s.values.reduce((a, b) => a + (Number(b) || 0), 0)))}</b></span>`).join('')}</p>`;
  const table = `<table class="p-so-leitor"><caption>${aovEsc(t('admin.overview.chart.tableCaption', { title }))}</caption><thead><tr><th scope="col">${aovEsc(t('admin.overview.chart.col.day'))}</th>${series.map(s => `<th scope="col">${aovEsc(s.label)}</th>`).join('')}</tr></thead><tbody>${days.map((d, i) => `<tr><th scope="row">${aovEsc(aovDayLabel(d))}</th>${series.map(s => `<td>${aovEsc(aovNum(s.values[i]))}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const empty = max === 0 ? `<p class="p-subtitulo p-nota">${aovEsc(t('admin.overview.chart.empty'))}</p>` : '';
  return `<article data-aov-grafico="${aovEsc(id)}"><header><h3>${aovEsc(title)}</h3></header>
    <figure class="aov-grafico"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${aovEsc(aria)}" preserveAspectRatio="none">${grid}${lines}${xlab}</svg></figure>
    ${legend}${empty}${table}</article>`;
}
function aovChartsHTML(stats){
  const series = (stats && Array.isArray(stats.series)) ? stats.series : [];
  const days = series.map(s => s.day);
  return `<div class="p-grade-2 aov-graficos">
    ${aovLineChartHTML('atividade', t('admin.overview.chart.activity.title'), days, [
      { key: 'acessos', label: t('admin.overview.chart.sessions'), values: series.map(s => s.sessions) },
      { key: 'estudo', label: t('admin.overview.chart.active'), values: series.map(s => s.active) }])}
    ${aovLineChartHTML('cadastros', t('admin.overview.chart.signups.title'), days, [
      { key: 'cadastros', label: t('admin.overview.chart.signups'), values: series.map(s => s.new_accounts) }])}
  </div>`;
}

// ---- Dia da semana com mais estudo (pedido da autora, 2026-11-29: ajuda a escolher o horário dos avisos) ----
// Sem dado novo do banco: média, por dia da semana, de quantas pessoas estudaram (série diária que já vem em stats.series, dia de
// São Paulo). Segunda a domingo; nomes pelo Intl no idioma do site. O dia com a maior média leva o selo "mais estudo".
const AOV_WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];
function aovWeekdayName(dow){
  const ref = new Date(2026, 10, 1 + ((dow - 0 + 7) % 7)); // 01/11/2026 foi domingo
  const txt = fmtDate(ref, { weekday: 'long' });
  return txt ? txt.charAt(0).toUpperCase() + txt.slice(1) : String(dow);
}
function aovWeekdayStats(series){
  const acc = {}; AOV_WEEK_ORDER.forEach(d => { acc[d] = { sum: 0, n: 0 }; });
  (series || []).forEach(s => {
    const d = aovParseDay(s.day); if (!d) return;
    const a = acc[d.getDay()]; a.sum += Number(s.active) || 0; a.n += 1;
  });
  return AOV_WEEK_ORDER.map(dow => ({ dow, n: acc[dow].n, avg: acc[dow].n ? acc[dow].sum / acc[dow].n : 0 }));
}
function aovWeekdayHTML(stats, days){
  const rows = aovWeekdayStats(stats && stats.series);
  const max = Math.max(0, ...rows.map(r => r.avg));
  const fmt = (v) => typeof fmtNumber === 'function' ? fmtNumber(v, { maximumFractionDigits: 1 }) : String(Math.round(v * 10) / 10);
  const body = max === 0 ? `<p class="p-subtitulo p-nota">${aovEsc(t('admin.overview.chart.empty'))}</p>`
    : `<div class="p-barras">${rows.map(r => {
        const pct = Math.round(r.avg / max * 100), top = r.avg === max;
        const name = aovWeekdayName(r.dow);
        return `<div class="p-barra-linha${top ? ' aov-dia--top' : ''}" data-aov-dia="${r.dow}"><div class="p-barra-topo"><span>${aovEsc(name)}${top ? ` <span class="p-selo p-selo--ok">${aovEsc(t('admin.overview.week.top'))}</span>` : ''}</span><span>${aovEsc(t('admin.overview.week.avg', { n: fmt(r.avg) }))}</span></div>
          <div class="p-barra" role="img" aria-label="${aovEsc(`${name}: ${t('admin.overview.week.avg', { n: fmt(r.avg) })}`)}"><i style="--v:${pct}%"></i></div></div>`;
      }).join('')}</div>`;
  return `<article data-aov="dia-semana"><header><h3>${aovEsc(t('admin.overview.week.title'))}</h3></header>${body}
    <small class="p-subtitulo p-nota">${aovEsc(t(Number(days) <= 7 ? 'admin.overview.week.noteShort' : 'admin.overview.week.note'))}</small></article>`;
}

// ---- engajamento (faixas clicáveis) ----
// people = [{ user_id, display_name, username, days, new_account }]; openable(id) diz se dá para abrir a ficha (só Meus alunos).
// opts.remind = { lang, recent } (Escrever lembrete, só nas listas "Nenhum" e "Parado"; peça em shared/admin-reminder-ui.js).
function aovPersonHTML(p, opts){
  const o = opts || {};
  const name = p.display_name || (p.username ? '@' + p.username : t('admin.common.removedUser'));
  const extra = [];
  if (typeof p.days === 'number') extra.push(aovTp('admin.overview.list.days', p.days));
  if (p.new_account) extra.push(t(o.newKey || 'admin.overview.list.newAccount'));
  if (o.extra) extra.push(o.extra);
  const ficha = o.openable ? `<button type="button" class="secondary outline aov-ficha" data-aov-ficha="${aovEsc(p.user_id)}" data-aov-ficha-lang="${aovEsc(o.lang || '')}">${aovEsc(t('admin.overview.list.openFicha'))}</button>` : '';
  const remind = o.remind && typeof remListButtonHTML === 'function' ? remListButtonHTML(p, o.remind) : '';
  const acts = remind ? `<span class="aov-pessoa-acoes">${remind}${ficha}</span>` : ficha;
  return `<li class="aov-pessoa"><span><b>${aovEsc(name)}</b>${p.username && p.display_name ? ` <small>@${aovEsc(p.username)}</small>` : ''}${extra.length ? `<small class="aov-pessoa-extra">${aovEsc(extra.join(' · '))}</small>` : ''}</span>${acts}</li>`;
}
function aovPeopleListHTML(people, openable, remindFor, newKey){
  if (!people || !people.length) return `<p class="p-subtitulo p-nota">${aovEsc(t('admin.overview.list.empty'))}</p>`;
  return `<ul class="aov-pessoas">${people.map(p => aovPersonHTML(p, { openable: openable && openable(p), remind: remindFor ? remindFor(p, null) : null, newKey })).join('')}</ul>`;
}
// open = faixa aberta (ou null). A barra de cada faixa é relativa à MAIOR faixa.
// win = { window: '7d' | '4w', eng4w: resposta da admin_overview_engagement_4w | null, eng4wError, eng4wLoading }.
// '7d' usa stats.engagement (146, 5 faixas); '4w' usa a 172 (4 faixas), buscada só quando a admin escolhe "4 semanas".
function aovEngWindowHTML(current){
  return `<div class="p-seg aov-janela" role="group" aria-label="${aovEsc(t('admin.overview.eng.windowLabel'))}">${AOV_ENG_WINDOWS.map(w =>
    `<button type="button" data-aov-janela="${w}" aria-pressed="${w === current}">${aovEsc(t(`admin.overview.eng.window.${w}`))}</button>`).join('')}</div>`;
}
function aovEngagementHTML(stats, open, openable, remindFor, win){
  const w = (win && win.window === '4w') ? '4w' : '7d';
  const is4w = w === '4w';
  const head = `<header class="aov-eng-topo"><h3>${aovEsc(t(is4w ? 'admin.overview.eng.title4w' : 'admin.overview.eng.title'))}</h3>${aovEngWindowHTML(w)}</header>`;
  const note = `<small class="p-subtitulo p-nota">${aovEsc(t(is4w ? 'admin.overview.eng.note4w' : 'admin.overview.eng.note'))}</small>`;
  if (is4w && win.eng4wError){
    return `<article data-aov="engajamento" data-aov-janela-atual="4w">${head}<div class="p-alerta p-alerta--erro" role="alert" data-aov="erro-4w"><span>${aovEsc(t('admin.overview.eng.error4w'))}</span>
      <button type="button" class="secondary" data-aov-eng4w-tentar>${aovEsc(t('admin.overview.retry'))}</button></div>${note}</article>`;
  }
  if (is4w && !win.eng4w){
    return `<article data-aov="engajamento" data-aov-janela-atual="4w">${head}<div class="p-carregando" role="status" data-aov="carregando-4w"><span class="p-spinner" aria-hidden="true"></span><span>${aovEsc(t('analytics.loading'))}</span></div>${note}</article>`;
  }
  const bands = is4w ? AOV_BANDS_4W : AOV_BANDS;
  const eng = (is4w ? win.eng4w.engagement : (stats && stats.engagement)) || {};
  const counts = bands.map(b => (eng[b] || []).length);
  const max = Math.max(0, ...counts);
  const rangeKey = is4w ? 'admin.overview.bandRange4w' : 'admin.overview.bandRange';
  const newKey = is4w ? 'admin.overview.list.newAccount4w' : null;
  const rows = bands.map((b, i) => {
    const n = counts[i], pct = max ? Math.round(n / max * 100) : 0, isOpen = open === b;
    const label = t(`admin.overview.band.${b}`), range = t(`${rangeKey}.${b}`);
    const btn = `<button type="button" class="aov-faixa aov-faixa--${b}" data-aov-faixa="${b}" aria-expanded="${isOpen}" aria-controls="aov-faixa-lista-${b}"${n ? '' : ' disabled'}>
        <span class="p-barra-topo"><span>${aovEsc(label)} <small>(${aovEsc(range)})</small></span><span>${aovEsc(aovTp('admin.overview.list.people', n))}</span></span>
        <span class="p-barra" aria-hidden="true"><i style="--v:${pct}%"></i></span></button>`;
    const list = `<div class="aov-faixa-lista" id="aov-faixa-lista-${b}" data-aov-faixa-lista="${b}"${isOpen ? '' : ' hidden'}>${isOpen ? aovPeopleListHTML(eng[b] || [], openable, b === 'nenhum' ? remindFor : null, newKey) : ''}</div>`;
    return `<div class="p-barra-linha">${btn}${list}</div>`;
  }).join('');
  return `<article data-aov="engajamento" data-aov-janela-atual="${w}">${head}
    <div class="p-barras">${rows}</div>${note}</article>`;
}

// ---- Situação (só Meus alunos; mesmas linhas da aba Alunos: tsuRowData) ----
// sit = { loading, done, total, rows: [{ link, situation, days, failed }] } ; open = situação aberta (ou null)
function aovSituationHTML(sit, open, remindFor){
  const head = `<header><h3>${aovEsc(t('admin.overview.sit.title'))}</h3></header>`;
  if (!sit || sit.loading){
    const prog = sit && sit.total ? ` ${aovEsc(t('students.loading.count', { done: sit.done || 0, total: sit.total }))}` : '';
    return `<article data-aov="situacao">${head}<div class="p-carregando" role="status"><span class="p-spinner" aria-hidden="true"></span><span>${aovEsc(t('analytics.loading'))}${prog}</span></div></article>`;
  }
  const rows = sit.rows || [];
  if (!rows.length) return `<article data-aov="situacao">${head}<p class="p-subtitulo p-nota">${aovEsc(t('admin.overview.empty.scope'))}</p></article>`;
  const by = {}; AOV_SITUATIONS.forEach(s => { by[s] = rows.filter(r => !r.failed && r.situation === s); });
  const failed = rows.filter(r => r.failed).length;
  const btns = AOV_SITUATIONS.map(s => {
    const n = by[s].length;
    return `<button type="button" class="aov-sit" data-aov-sit="${s}" aria-expanded="${open === s}" aria-controls="aov-sit-lista"${n ? '' : ' disabled'}>
      <span class="p-selo ${AOV_SITUATION_CLASS[s]}">${aovEsc(t(`students.situation.${s}`))}</span><b>${aovEsc(aovNum(n))}</b></button>`;
  }).join('');
  const people = open && by[open] ? by[open].map(r => ({
    user_id: r.link.student_id, display_name: r.link.display_name, username: r.link.username, _lang: r.link.language_app_key,
    _extra: typeof tsuDaysLabel === 'function' ? tsuDaysLabel(r.days) : '' })) : [];
  const list = `<div id="aov-sit-lista" data-aov-sit-lista${open ? '' : ' hidden'}>${open ? (people.length
    ? `<ul class="aov-pessoas">${people.map(p => aovPersonHTML(p, { openable: true, lang: p._lang, extra: p._extra, remind: open === 'stopped' && remindFor ? remindFor(p, p._lang) : null })).join('')}</ul>`
    : `<p class="p-subtitulo p-nota">${aovEsc(t('admin.overview.list.empty'))}</p>`) : ''}</div>`;
  const warnFailed = failed ? `<div class="p-alerta p-alerta--aviso" role="status"><span>${aovEsc(aovTp('admin.overview.sit.failed', failed))}</span></div>` : '';
  return `<article data-aov="situacao">${head}<div class="aov-sits">${btns}</div>${list}${warnFailed}
    <small class="p-subtitulo p-nota">${aovEsc(t('students.situation.rule'))} ${aovEsc(t('admin.overview.sit.note'))}</small></article>`;
}

// ---- Revisões (só Meus alunos) ----
function aovReviewsHTML(rev, error){
  const head = `<header><h3>${aovEsc(t('admin.overview.rev.title'))}</h3></header>`;
  if (error) return `<article data-aov="revisoes">${head}<div class="p-alerta p-alerta--erro" role="alert"><span>${aovEsc(t('admin.overview.rev.error'))}</span></div></article>`;
  if (!rev) return `<article data-aov="revisoes">${head}<div class="p-carregando" role="status"><span class="p-spinner" aria-hidden="true"></span><span>${aovEsc(t('analytics.loading'))}</span></div></article>`;
  const tot = rev.totals || {};
  const students = Array.isArray(rev.students) ? rev.students : [];
  const kpis = `<div class="p-indicadores">${aovKpi(aovNum(tot.home), t('admin.overview.rev.home'))}${aovKpi(aovNum(tot.class), t('admin.overview.rev.class'))}</div>`;
  const table = students.length ? `<div class="p-tabela p-tabela--compacta p-tabela--fluida"><table class="striped"><thead><tr>
      <th scope="col">${aovEsc(t('admin.overview.rev.col.student'))}</th><th scope="col">${aovEsc(t('admin.overview.rev.home'))}</th><th scope="col">${aovEsc(t('admin.overview.rev.class'))}</th></tr></thead>
      <tbody>${students.map(s => `<tr><td>${aovEsc(s.display_name || (s.username ? '@' + s.username : ''))}</td><td>${aovEsc(aovNum(s.home))}</td><td>${aovEsc(aovNum(s.class))}</td></tr>`).join('')}</tbody></table></div>`
    : `<p class="p-subtitulo p-nota">${aovEsc(t('admin.overview.empty.scope'))}</p>`;
  return `<article data-aov="revisoes">${head}${kpis}${table}<small class="p-subtitulo p-nota">${aovEsc(t('admin.overview.rev.note'))}</small></article>`;
}

// ---- Plano ----
function aovPlansHTML(stats){
  const p = (stats && stats.plans) || {};
  return `<article data-aov="plano"><header><h3>${aovEsc(t('admin.overview.plans.title'))}</h3></header>
    <div class="p-indicadores">${aovKpi(aovNum(p.free), t('admin.overview.plans.free'))}${aovKpi(aovNum(p.premium), t('admin.overview.plans.premium'))}</div>
    <small class="p-subtitulo p-nota">${aovEsc(t('admin.overview.plans.note'))}</small></article>`;
}

// ---- Precisa de você e saúde das rotinas (Fase 2; RPC admin_attention_summary, migration 160) ----
// att = { counts: {...}, routines: [{ key, name, source, state, detail, last_run }] }. Contagem null aparece "?", nunca "0".
// Cada pendência é um botão (data-aov-ir) que leva à aba certa; convites vencidos só aparecem quando houver (decisão da autora).
const AOV_ROUTINE_STATE = {
  ok: { cls: 'p-selo--ok', icon: '✓' }, late: { cls: 'p-selo--aviso', icon: '!' }, error: { cls: 'p-selo--erro', icon: '×' },
  off: { cls: '', icon: '–' }, unknown: { cls: '', icon: '?' },
};
function aovCount(v){ return v === null || v === undefined || !Number.isFinite(Number(v)) ? null : Number(v); }
// Zero fica visível, mas apagado e sem levar a uma aba vazia (2026-12-10). `stillGo`: há o que ver mesmo com 0 (ex.: itens antigos do Banco).
function aovAttItemHTML(go, n, label, detail, stillGo){
  const val = n === null ? '?' : aovNum(n);
  const zero = n === 0 ? ' aov-pend--zero' : '';
  const off = n === 0 && !stillGo ? ' disabled' : '';
  return `<button type="button" class="aov-pend${zero}" data-aov-ir="${aovEsc(go)}"${off}>
    <span class="aov-pend-num">${aovEsc(val)}</span><span class="aov-pend-txt"><b>${aovEsc(label)}</b>${detail ? `<small>${aovEsc(detail)}</small>` : ''}</span></button>`;
}
function aovRoutineLastHTML(iso){
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return fmtDate(d, { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}
function aovRoutineName(r){
  if (r.key === 'job') return String(r.name || '');
  const k = `admin.overview.att.rot.${r.key}`;
  const v = t(k);
  return v === k ? String(r.name || r.key || '') : v;
}
function aovRoutineHTML(r){
  const st = AOV_ROUTINE_STATE[r.state] ? r.state : 'unknown';
  const meta = AOV_ROUTINE_STATE[st];
  const detail = r.detail && r.detail !== 'late' ? t(`admin.overview.att.detail.${r.detail}`) : '';
  const last = aovRoutineLastHTML(r.last_run);
  const sent = r.source === 'cron_http' ? ` <small class="aov-rot-nota">${aovEsc(t('admin.overview.att.sentOnly'))}</small>` : '';
  return `<li class="aov-rot" data-aov-rot="${aovEsc(r.key === 'job' ? r.name : r.key)}" data-estado="${st}">
    <span class="p-selo ${meta.cls}"><span aria-hidden="true">${meta.icon}</span> ${aovEsc(t(`admin.overview.att.state.${st}`))}</span>
    <span class="aov-rot-nome">${aovEsc(aovRoutineName(r))}${sent}</span>
    <small class="aov-rot-quando">${last ? aovEsc(t('admin.overview.att.last', { when: last })) : ''}${detail ? `${last ? ' · ' : ''}${aovEsc(detail)}` : ''}</small></li>`;
}
function aovAttentionHTML(att){
  if (!att || typeof att !== 'object') return '';
  const c = att.counts || {};
  const reports = aovCount(c.reports_unanswered), req = aovCount(c.bank_requests);
  const week = aovCount(c.bank_items_week), total = aovCount(c.bank_items_total);
  const notion = aovCount(c.classes_notion), gcal = aovCount(c.classes_gcal), invites = aovCount(c.invites_expired);
  const classes = notion === null || gcal === null ? null : notion + gcal;
  const items = [
    aovAttItemHTML('reports', reports, t('admin.overview.att.reports'), ''),
    aovAttItemHTML('bank', req, t('admin.overview.att.requests'), ''),
    aovAttItemHTML('bank', week, t('admin.overview.att.bankItems'), total === null ? '' : t('admin.overview.att.bankTotal', { n: aovNum(total) }), !!total),
    aovAttItemHTML('check', classes, t('admin.overview.att.classes'), notion === null || gcal === null ? '' : t('admin.overview.att.classesDetail', { notion: aovNum(notion), gcal: aovNum(gcal) })),
  ];
  if (invites === null || invites > 0) items.push(aovAttItemHTML('students', invites, t('admin.overview.att.invites'), ''));
  const allClear = [reports, req, week, classes].every(n => n === 0) && (invites === 0);
  const routines = Array.isArray(att.routines) ? att.routines : [];
  const hasSentOnly = routines.some(r => r.source === 'cron_http');
  return `<article class="aov-atencao" data-aov="atencao" aria-labelledby="aov-atencao-titulo">
    <header><h3 id="aov-atencao-titulo">${aovEsc(t('admin.overview.att.title'))}</h3></header>
    ${allClear ? `<p class="aov-tudo-em-dia" data-aov="tudo-em-dia">${aovEsc(t('admin.overview.att.allClear'))}</p>` : ''}
    <div class="aov-pendencias">${items.join('')}</div>
    ${routines.length ? `<h4 class="aov-rot-titulo">${aovEsc(t('admin.overview.att.routinesTitle'))}</h4>
      <ul class="aov-rotinas" data-aov="rotinas">${routines.map(aovRoutineHTML).join('')}</ul>
      <small class="p-subtitulo p-nota">${aovEsc(t('admin.overview.att.tzNote'))}${hasSentOnly ? ` ${aovEsc(t('admin.overview.att.sentOnlyNote'))}` : ''}</small>` : ''}
  </article>`;
}

// ---- página ----
function aovLoadingHTML(){
  return `<div class="p-carregando" role="status"><span class="p-spinner" aria-hidden="true"></span><span>${aovEsc(t('analytics.loading'))}</span></div>`;
}
function aovErrorHTML(){
  return `<div class="p-alerta p-alerta--erro" role="alert" data-aov="erro"><span>${aovEsc(t('admin.overview.error'))}</span>
    <button type="button" class="secondary" data-aov-tentar>${aovEsc(t('admin.overview.retry'))}</button></div>`;
}
// Corpo (tudo menos cabeçalho e filtros). st = { days, scope, language, stats, statsError, reviews, reviewsError, situation, openBand, openSit }
// ---- XP fora do normal (opção D da auditoria, 2026-11-27; RPC admin_xp_alerts da migration 152) ----
// alerts = { threshold, cap, rows: [{ user_id, username, display_name, language_app_key, week_start, amount, capped }] } ou null.
// Só aparece quando há alguém acima do limite; independe dos filtros (é um aviso de segurança do Ranking).
function aovXpAlertsHTML(alerts){
  const rows = (alerts && alerts.rows) || [];
  if (!rows.length) return '';
  const items = rows.map(r => aovPersonHTML(r, { extra: [
    aovLangLabel(r.language_app_key),
    t('admin.overview.xp.amount', { n: aovNum(r.amount), week: aovDayLabel(r.week_start) }),
    r.capped ? t('admin.overview.xp.capped') : '',
  ].filter(Boolean).join(' · ') })).join('');
  return `<article data-aov="xp-alerta" class="aov-xp-alerta"><header><h3>⚠️ ${aovEsc(t('admin.overview.xp.title'))}</h3></header>
    <p class="p-subtitulo p-nota">${aovEsc(t('admin.overview.xp.note', { limit: aovNum(alerts.threshold || 3000), cap: aovNum(alerts.cap || 8000) }))}</p>
    <ul class="aov-pessoas">${items}</ul></article>`;
}

// ---- Motivos de saída do e-mail "cartões novos" (pedido da dona, 2026-11-27; RPC cards_digest_exit_summary da migration 149) ----
// sum = { por_motivo: [{ reason, action: 'sair'|'semanal', total }], outros: [{ texto, quando }], semanal_ativos } ou null (sem bloco).
// Respostas ANÔNIMAS da página "Parar de receber": não há conta nem e-mail aqui. Quem sai pelo Gmail ou sem escolher motivo não aparece.
// Independe do período e do filtro (é o total desde 26/11/2026).
const AOV_EXIT_REASONS = ['muitos_emails', 'sem_tempo', 'cartoes_nao_servem', 'sem_interesse', 'prefiro_site', 'outro'];
const AOV_EXIT_OTHERS_SHOWN = 10;
function aovExitReasonsHTML(sum){
  if (!sum || typeof sum !== 'object') return '';
  const rows = Array.isArray(sum.por_motivo) ? sum.por_motivo : [];
  const total = {}, weekly = {};
  rows.forEach(r => {
    if (!AOV_EXIT_REASONS.includes(r.reason)) return;
    const n = Number(r.total) || 0;
    total[r.reason] = (total[r.reason] || 0) + n;
    if (r.action === 'semanal') weekly[r.reason] = (weekly[r.reason] || 0) + n;
  });
  const sumAll = AOV_EXIT_REASONS.reduce((a, k) => a + (total[k] || 0), 0);
  const head = `<header><h3>${aovEsc(t('admin.overview.exit.title'))}</h3></header>`;
  const kpis = `<div class="p-indicadores" data-aov="saida-numeros">${aovKpi(aovNum(sumAll), t('admin.overview.exit.kpi.total'))}${aovKpi(aovNum(sum.semanal_ativos), t('admin.overview.exit.kpi.weekly'))}</div>`;
  const note = `<small class="p-subtitulo p-nota">${aovEsc(t('admin.overview.exit.note'))}</small>`;
  if (!sumAll) return `<article data-aov="saida-motivos">${head}${kpis}<p class="p-subtitulo p-nota">${aovEsc(t('admin.overview.exit.empty'))}</p>${note}</article>`;
  const order = AOV_EXIT_REASONS.slice().sort((a, b) => (total[b] || 0) - (total[a] || 0) || AOV_EXIT_REASONS.indexOf(a) - AOV_EXIT_REASONS.indexOf(b));
  const max = Math.max(...order.map(k => total[k] || 0));
  const bars = order.map(k => {
    const n = total[k] || 0, pct = max ? Math.round(n / max * 100) : 0, share = Math.round(n / sumAll * 100);
    const w = weekly[k] ? ` <small>${aovEsc(t('admin.overview.exit.weeklyOf', { n: weekly[k] }))}</small>` : '';
    return `<div class="p-barra-linha"><span class="p-barra-topo"><span>${aovEsc(t(`admin.overview.exit.reason.${k}`))}${w}</span><span>${aovEsc(aovNum(n))} (${share}%)</span></span>
      <span class="p-barra" aria-hidden="true"><i style="--v:${pct}%"></i></span></div>`;
  }).join('');
  const others = Array.isArray(sum.outros) ? sum.outros.filter(o => o && o.texto) : [];
  const li = (o) => `<li class="aov-pessoa"><span class="aov-exit-texto">${aovEsc(o.texto)}</span><small>${aovEsc(t('admin.overview.exit.weekOf', { day: aovDayLabel(String(o.quando || '').slice(0, 10)) }))}</small></li>`;
  const shown = others.slice(0, AOV_EXIT_OTHERS_SHOWN), rest = others.slice(AOV_EXIT_OTHERS_SHOWN);
  const othersHTML = others.length ? `<h4 class="aov-exit-sub">${aovEsc(t('admin.overview.exit.others'))}</h4><ul class="aov-pessoas" data-aov="saida-outros">${shown.map(li).join('')}</ul>
    ${rest.length ? `<details><summary>${aovEsc(t('admin.overview.exit.more', { n: rest.length }))}</summary><ul class="aov-pessoas">${rest.map(li).join('')}</ul></details>` : ''}` : '';
  return `<article data-aov="saida-motivos">${head}${kpis}<div class="p-barras">${bars}</div>${othersHTML}${note}</article>`;
}

function aovBodyHTML(st, openable, remindFor){
  if (st.statsError) return aovErrorHTML();
  if (!st.stats) return aovLoadingHTML();
  const mine = st.scope === 'mine';
  // P-010: idioma escolhido no filtro que ainda NÃO tem site aberto (registro de idiomas, `enabled`) deixa os blocos parecendo se
  // contradizer (Engajamento e "Em casa" zerados, "Na aula" com números): uma nota explica de onde vem cada número. Hoje todos os
  // idiomas do registro têm site aberto, então a nota não aparece; ela volta sozinha num idioma novo antes de o site abrir (autora, 2026-12-04).
  const noSiteNote = aovLanguageWithoutSite(st.language) ? `<p class="p-subtitulo p-nota" data-aov="nota-sem-site">${aovEsc(t('admin.overview.note.noSite', { lang: aovLangLabel(st.language) }))}</p>` : '';
  return `${noSiteNote}${aovXpAlertsHTML(st.xpAlerts)}${aovKpisHTML(st.stats, st.scope)}
    ${aovChartsHTML(st.stats)}
    ${aovWeekdayHTML(st.stats, st.days)}
    <div class="p-grade-2 aov-blocos">
      ${aovEngagementHTML(st.stats, st.openBand, openable, mine ? remindFor : null, { window: st.engWindow, eng4w: st.eng4w, eng4wError: st.eng4wError })}
      ${mine ? aovSituationHTML(st.situation, st.openSit, remindFor) : aovPlansHTML(st.stats)}
    </div>
    ${mine ? `<div class="p-grade-2 aov-blocos">${aovReviewsHTML(st.reviews, st.reviewsError)}${aovPlansHTML(st.stats)}</div>` : ''}
    ${aovExitReasonsHTML(st.exitSummary)}
    <small class="p-subtitulo p-nota" data-aov="fuso">${aovEsc(t('admin.overview.foot.tz'))}</small>`;
}
function aovPageHTML(st, openable, remindFor){
  return `<div class="painel"><div class="p-pagina" data-aov="pagina">
    <header class="p-cabecalho"><div><h2>${aovEsc(t('admin.overview.title'))}</h2><span class="p-subtitulo">${aovEsc(t('admin.overview.sub'))}</span></div></header>
    <div data-aov="atencao-caixa">${aovAttentionHTML(st.attention)}</div>
    ${aovFiltersHTML(st)}
    <div class="p-secoes" data-aov="corpo" aria-live="polite">${aovBodyHTML(st, openable, remindFor)}</div>
  </div></div>`;
}
