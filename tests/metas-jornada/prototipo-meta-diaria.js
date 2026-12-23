// PROTÓTIPO DE TESTE (não é código do site, não é carregado por nenhuma página): o desenho da união do `dailyGoalLog`
// proposto em docs/metas-jornada-plano.md (seção 4.2), para os testes de concorrência rodarem ANTES de implementar.
// Na implementação aprovada, a versão de verdade nasce em shared/core/meta-diaria.js e este arquivo sai.
'use strict';
const DIAS_GUARDADOS = 60;

function diasAtras(hoje, n){ const p = hoje.split('-').map(Number); const d = new Date(Date.UTC(p[0], p[1] - 1, p[2] - n)); return d.toISOString().slice(0, 10); }
function entrada(e){ return { k: Array.isArray(e && e.k) ? e.k.slice() : [], r: e && e.r ? 1 : 0, m: Number(e && e.m) || 0 }; }

// Une dois registros: lições (k) = união sem repetir, revisão (r) = OU, meta do dia (m) = a maior. Poda > 60 dias.
function juntarRegistro(a, b, hoje){
  const out = {}, limite = diasAtras(hoje, DIAS_GUARDADOS - 1);
  [a || {}, b || {}].forEach(reg => Object.keys(reg).forEach(d => {
    if (d < limite) return;
    const x = out[d] || { k: [], r: 0, m: 0 }, y = entrada(reg[d]);
    y.k.forEach(k => { if (!x.k.includes(k)) x.k.push(k); });
    x.r = Math.max(x.r, y.r); x.m = Math.max(x.m, y.m);
    out[d] = x;
  }));
  Object.keys(out).forEach(d => out[d].k.sort());
  return Object.fromEntries(Object.keys(out).sort().map(d => [d, out[d]]));
}

// Passo do saveState: o bloco que vai para o servidor leva a união com o bloco que o servidor tinha.
function juntarBloco(servidor, local, hoje){
  if (!local) return local;
  const out = Object.assign({}, local);
  out.dailyGoalLog = juntarRegistro(servidor && servidor.dailyGoalLog, local.dailyGoalLog, hoje);
  const s = servidor && servidor.goalWeekCelebrated, l = local.goalWeekCelebrated;
  if (s || l) out.goalWeekCelebrated = [s || '', l || ''].sort().pop();
  return out;
}

function registrarLicao(reg, dia, chave, meta){ const e = reg[dia] = entrada(reg[dia]); if (!e.k.includes(chave)) e.k.push(chave); e.m = meta; }
function registrarRevisao(reg, dia, meta){ const e = reg[dia] = entrada(reg[dia]); e.r = 1; e.m = meta; }

module.exports = { juntarRegistro, juntarBloco, registrarLicao, registrarRevisao, DIAS_GUARDADOS };
