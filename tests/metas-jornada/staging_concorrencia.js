#!/usr/bin/env node
// Aba Metas (migration 186): dois aparelhos da MESMA conta gravando ao mesmo tempo no STAGING real, pela internet.
// Plano: docs/metas-jornada-plano.md, seção 12.3 (R1 a R13, cada rodada 10 vezes; aprovado só com as 10 certas).
//
// Contas fictícias zz-metas-a@example.invalid e zz-metas-b@example.invalid, criadas por SQL no Staging ANTES (com o hash
// da senha; a senha nunca vai ao banco em texto) e apagadas por SQL DEPOIS (ver o fim deste arquivo). A senha chega só
// pela variável ZZ_METAS_SENHA e fica na memória do processo. Só usa a chave PUBLICÁVEL do Staging (a mesma do navegador).
// "Celular" e "computador" = dois logins separados da conta A (dois tokens). A conta B serve para autorização.
// Cada rodada usa um curso próprio (course_key "zz<teste><rodada>"), então nada precisa ser apagado entre as rodadas.
//
// Uso: ZZ_METAS_SENHA=... LOTE=<letras novas a cada execução> node tests/metas-jornada/staging_concorrencia.js
'use strict';
const STAGING_REF = 'ilfjzizjfcmhibkhwber';
const PROD_REF = 'eigjocalzwamisgqilhg';
const URL = `https://${STAGING_REF}.supabase.co`;
const KEY = 'sb_publishable_dj4ZuaQsArPDc2BmCQa-pw_k_fJZSt6';
const RODADAS = Number(process.env.RODADAS || 10);
const SENHA = process.env.ZZ_METAS_SENHA;
// Lote (só letras): cada execução usa cursos novos, para uma rodada nunca encontrar linha de uma execução anterior.
const LOTE = (process.env.LOTE || 'a').toLowerCase().replace(/[^a-z]/g, '').slice(0, 3) || 'a';

if (new (require('url').URL)(URL).hostname !== `${STAGING_REF}.supabase.co` || URL.includes(PROD_REF)) { console.error('ABORTADO: alvo não é o Staging'); process.exit(2); }
if (!SENHA) { console.error('ABORTADO: falta ZZ_METAS_SENHA'); process.exit(2); }
console.log(`PROJETO: ${STAGING_REF} [STAGING]. Produção não é usada.`);

async function entrar(email) {
  const r = await fetch(`${URL}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: SENHA }) });
  const j = await r.json();
  if (!r.ok) throw new Error(`login falhou (${email}): ${j.error_description || j.msg || r.status}`);
  return { token: j.access_token, id: j.user.id, email };
}
const cab = (s) => ({ apikey: KEY, Authorization: `Bearer ${s ? s.token : KEY}`, 'Content-Type': 'application/json' });
async function rpc(s, fn, args) {
  const r = await fetch(`${URL}/rest/v1/rpc/${fn}`, { method: 'POST', headers: cab(s), body: JSON.stringify(args) });
  let j = null; try { j = await r.json(); } catch (_) {}
  return { status: r.status, body: j };
}
async function ler(s, curso, uid) {
  const r = await fetch(`${URL}/rest/v1/daily_goal_days?course_key=eq.${curso}${uid ? `&user_id=eq.${uid}` : ''}&select=day,lesson_keys,review_done,goal&order=day`, { headers: cab(s) });
  const j = await r.json(); if (!r.ok) throw new Error('leitura: ' + JSON.stringify(j)); return j;
}
const reg = (s, curso, dia, licoes = [], revisao = false, meta = 1) =>
  rpc(s, 'record_daily_goal', { p_course_key: curso, p_day: dia, p_lesson_keys: licoes, p_review: revisao, p_goal: meta });
const ok2xx = (r) => r.status >= 200 && r.status < 300;

// Datas pelo relógio do servidor (current_date do Postgres = UTC).
function dia(delta) { const d = new Date(); d.setUTCDate(d.getUTCDate() + delta); return d.toISOString().slice(0, 10); }
function segunda() { const d = new Date(); const w = (d.getUTCDay() + 6) % 7; d.setUTCDate(d.getUTCDate() - w); return d.toISOString().slice(0, 10); }
const L = (p, n) => Array.from({ length: n }, (_, i) => `U${p}/l${i + 1}`);
const letra = (i) => 'abcdefghijklmnopqrstuvwxyz'[i];
const todasChaves = (linhas) => [...new Set(linhas.flatMap((l) => l.lesson_keys))].sort();
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const TESTES = {
  async R1({ cel, comp }, c) {
    const v1 = await Promise.all([ler(cel, c), ler(comp, c)]);
    await reg(cel, c, dia(0), ['UA/l1', 'UA/l2'], false, 2);
    const v2 = await Promise.all([ler(cel, c), ler(comp, c)]);
    return { ok: igual(v1[0], v1[1]) && v1[0].length === 0 && igual(v2[0], v2[1]) && v2[0][0].lesson_keys.length === 2, info: v2[0] };
  },
  async R2_R3_R4({ cel, comp }, c) {
    const rs = await Promise.all([...L('C', 20).map((k) => reg(cel, c, dia(0), [k])), ...L('P', 20).map((k) => reg(comp, c, dia(0), [k]))]);
    const [a, b] = await Promise.all([ler(cel, c), ler(comp, c)]);
    return { ok: rs.every(ok2xx) && a[0].lesson_keys.length === 40 && igual(a, b), info: { n: a[0].lesson_keys.length, erros: rs.filter((r) => !ok2xx(r)).length } };
  },
  async R5({ cel, comp }, c) {
    const dez = L('M', 10); const ps = [];
    for (let v = 0; v < 5; v++) for (const s of [cel, comp]) for (const k of dez) ps.push(reg(s, c, dia(0), [k]));
    const rs = await Promise.all(ps); const a = await ler(cel, c);
    return { ok: rs.every(ok2xx) && igual(a[0].lesson_keys, [...dez].sort()), info: { n: a[0].lesson_keys.length, chamadas: rs.length } };
  },
  async R6({ cel, comp }, c) {
    const rs = await Promise.all([reg(cel, c, dia(0), [], true), ...L('R', 10).map((k) => reg(comp, c, dia(0), [k], false))]);
    const a = await ler(comp, c);
    return { ok: rs.every(ok2xx) && a[0].review_done === true && a[0].lesson_keys.length === 10, info: a[0] };
  },
  async R7({ cel, comp }, c) {
    await reg(cel, c, dia(-1), ['UO/l1'], false, 2);
    const rs = await Promise.all([reg(comp, c, dia(-1), ['UO/atrasada'], false, 1), reg(comp, c, dia(0), ['UH/l1'], false, 1)]);
    const a = await ler(cel, c); const ontem = a.find((x) => x.day === dia(-1)), hoje = a.find((x) => x.day === dia(0));
    return { ok: rs.every(ok2xx) && ontem.goal === 2 && hoje.goal === 1 && ontem.lesson_keys.length === 2, info: a };
  },
  async R8({ cel, comp }, c) {
    // fila velha do computador: 2 de ontem e 3 de hoje, montada antes e só enviada depois do celular
    const fila = [[dia(-1), 'UF/v1'], [dia(-1), 'UF/v2'], [dia(0), 'UF/v3'], [dia(0), 'UF/v4'], [dia(0), 'UF/v5']];
    const rc = await Promise.all([...L('N', 14).map((k) => reg(cel, c, dia(0), [k])), reg(cel, c, dia(0), ['UN/l15'], true)]);
    const rf = await Promise.all(fila.map(([d, k]) => reg(comp, c, d, [k])));
    const a = await ler(cel, c); const hoje = a.find((x) => x.day === dia(0));
    return { ok: rc.every(ok2xx) && rf.every(ok2xx) && todasChaves(a).length === 20 && hoje.review_done === true, info: { total: todasChaves(a).length, revisao: hoje.review_done } };
  },
  async R9({ cel }, c) {
    const controle = c + 'x';
    await reg(cel, controle, dia(0), ['UR/l1', 'UR/l2'], true, 3);
    const rs = await Promise.all(Array.from({ length: 50 }, () => reg(cel, c, dia(0), ['UR/l1', 'UR/l2'], true, 3)));
    const [a, b] = await Promise.all([ler(cel, c), ler(cel, controle)]);
    return { ok: rs.every(ok2xx) && a.length === 1 && igual(a, b), info: { repetido: a, um: b } };
  },
  async R10({ cel, comp }, c) {
    const rs = await Promise.all(Array.from({ length: 20 }, (_, i) => rpc(i % 2 ? comp : cel, 'claim_goal_week', { p_course_key: c, p_week_start: segunda() })));
    const verdadeiros = rs.filter((r) => r.body === true).length;
    return { ok: rs.every(ok2xx) && verdadeiros === 1, info: { verdadeiros } };
  },
  async R11({ cel, comp }, c) {
    const rs = await Promise.all([reg(cel, c, dia(-2), ['UD/a']), reg(cel, c, dia(-1), ['UD/b']), reg(comp, c, dia(0), ['UD/c']), reg(comp, c, dia(1), ['UD/d'])]);
    const a = await ler(comp, c);
    return { ok: rs.every(ok2xx) && igual(a.map((x) => x.day), [dia(-2), dia(-1), dia(0), dia(1)]), info: a.map((x) => x.day) };
  },
  async R12({ cel, contaB }, c) {
    await reg(cel, c, dia(0), ['UZ/l1'], true, 2);
    const doB = await ler(contaB, c, cel.id);                                   // B tenta ler as linhas da A
    const semeB = await reg(contaB, c, dia(0), ['UZ/doB'], false, 1);           // B grava: vai para a PRÓPRIA conta
    const daA = await ler(cel, c);
    const anon1 = await reg(null, c, dia(0), ['UZ/anon']);                      // visitante sem login
    const anon2 = await rpc(null, 'claim_goal_week', { p_course_key: c, p_week_start: segunda() });
    const anonLe = await fetch(`${URL}/rest/v1/daily_goal_days?select=user_id&limit=1`, { headers: cab(null) });
    return { ok: doB.length === 0 && ok2xx(semeB) && semeB.body.user_id === contaB.id && igual(daA[0].lesson_keys, ['UZ/l1'])
      && !ok2xx(anon1) && !ok2xx(anon2) && !anonLe.ok,
      info: { doB: doB.length, donoDoB: semeB.body && semeB.body.user_id === contaB.id, anon: [anon1.status, anon2.status, anonLe.status] } };
  },
  async R13({ cel }, c) {
    await reg(cel, c, dia(0), ['UI/l1'], false, 2);
    const antes = await ler(cel, c);
    const casos = [
      () => reg(cel, c, dia(-3)), () => reg(cel, c, dia(3)), () => reg(cel, c, dia(0), [], false, 11), () => reg(cel, c, dia(0), [], false, -1),
      () => reg(cel, c, dia(0), ['sem-barra']), () => reg(cel, c, dia(0), ['UI/x y']), () => reg(cel, c, dia(0), [null]),
      () => reg(cel, c, dia(0), Array.from({ length: 11 }, (_, i) => `a/${i}`)), () => reg(cel, 'Frances', dia(0)), () => reg(cel, 'frances;drop', dia(0)),
      () => reg(cel, null, dia(0)),
      () => rpc(cel, 'claim_goal_week', { p_course_key: c, p_week_start: dia(0) === segunda() ? dia(1) : dia(0) }),
      () => rpc(cel, 'claim_goal_week', { p_course_key: c, p_week_start: (() => { const d = new Date(segunda() + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - 21); return d.toISOString().slice(0, 10); })() })];
    const rs = []; for (const f of casos) rs.push(await f());
    const depois = await ler(cel, c);
    return { ok: rs.every((r) => !ok2xx(r)) && igual(antes, depois), info: { aceitos: rs.map((r, i) => ok2xx(r) ? i + 1 : null).filter(Boolean), mudou: !igual(antes, depois) } };
  },
};

(async () => {
  const cel = await entrar('zz-metas-a@example.invalid');
  const comp = await entrar('zz-metas-a@example.invalid');
  const contaB = await entrar('zz-metas-b@example.invalid');
  if (cel.id !== comp.id || cel.token === comp.token || contaB.id === cel.id) throw new Error('contas de teste não conferem');
  console.log('logins: celular e computador = mesma conta A, dois tokens; conta B separada');
  let aprovados = 0; const linhas = [];
  for (const [nome, fn] of Object.entries(TESTES)) {
    let certas = 0; let ultimoErro = null;
    for (let i = 0; i < RODADAS; i++) {
      const curso = ('zz' + LOTE + nome.replace(/[^A-Z0-9]/g, '').toLowerCase().replace(/\d/g, (d) => 'abcdefghij'[d]) + letra(i));
      try { const r = await fn({ cel, comp, contaB }, curso); if (r.ok) certas++; else ultimoErro = r.info; }
      catch (e) { ultimoErro = e.message; }
    }
    const ok = certas === RODADAS; if (ok) aprovados++;
    linhas.push(`${ok ? 'OK    ' : 'FALHOU'} ${nome}: ${certas}/${RODADAS}${ok ? '' : ' -> ' + JSON.stringify(ultimoErro).slice(0, 300)}`);
    console.log(linhas[linhas.length - 1]);
  }
  console.log(`RESULTADO staging-concorrencia testes=${aprovados}/${Object.keys(TESTES).length} (cada um ${RODADAS} rodadas)`);
})().catch((e) => { console.error('ERRO: ' + e.message); process.exit(1); });

// Depois de rodar, apagar as contas de teste (SQL Editor ou MCP execute_sql, só no Staging):
//   delete from auth.users where email in ('zz-metas-a@example.invalid', 'zz-metas-b@example.invalid');
// As linhas de daily_goal_days e goal_week_celebrations somem junto (on delete cascade).
