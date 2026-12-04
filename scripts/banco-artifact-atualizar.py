#!/usr/bin/env python3
"""Etapa 4a do /pt sem trilha (docs/i18n/pt-sem-trilha-plano.md; decisões da dona em 2026-12-03/04, histórico 43).

Monta o SQL que traz para o Banco de Revisão do site o ESTADO ATUAL dos alunos de português no artifact, a partir do arquivo
exportado pela conversa do Banco (formato version 1 de shared/review-bank-import.js, com `siteKey`/`siteName`).
O arquivo e o SQL gerado têm nomes e frases de alunos: ficam FORA do repositório (o repositório é público). Este script não tem
dado nenhum de aluno.

Regras (decididas pela dona):
  - aluno: casa pelo import_key; sem ele, pelo nome no site (`siteName` ou `name`) e grava o import_key; não existe = cria;
  - item que já existe (mesmo import_key, ou o `siteKey` de um item criado pela rotina do site): status e textos = os do artifact
    (vale o artifact); progresso da aula (nível, próxima data, última data, último resultado) só muda se a última data do artifact
    for MAIS NOVA que a do site; item com cartão já entregue não tem o texto trocado (só conta, para conferir);
  - item novo: entra com status, textos e progresso do artifact;
  - itens só do site que a dona mandou cortar (arquivo --cortar): status 'cortado' (nada é apagado);
  - Récaps: entra o que falta (mesma data não é tocada); respostas do Modo aula: entra a que falta, NUNCA apaga as antigas;
  - nível: pela diferença entre a próxima e a última data (a escada do site 1, 3, 7, 14, 30...); sem datas, 0.
Nada aqui toca FSRS de aluno: os alunos de português não têm conta vinculada (conferir antes de aplicar).

Uso:
  python3 scripts/banco-artifact-atualizar.py --arquivo estado.json --professora <uuid> [--cortar cortes.tsv] [--aluno <key>] > saida.sql
  cortes.tsv: uma linha por item, "<key do aluno no arquivo>\t<import_key no site>".
Saída: um bloco por aluno, cada um numa transação, terminando com um SELECT do que mudou (para conferir na hora).
Ensaio: tests/banco-artifact-atualizar/run.sh (Postgres local).
"""
import argparse, json, re, sys
from datetime import date

RB_INTERVALS = [1, 3, 7, 14, 30, 60, 90, 120, 180, 270]
TYPES = {'vocabulario', 'estrutura', 'verbo', 'erro', 'pronuncia'}
STATUSES = {'pendente', 'aprovado', 'cortado'}
OUTCOMES = {'acertou', 'ajuda', 'errou'}
MODES = {'recap', 'ultima', 'erros'}
DATE = re.compile(r'^\d{4}-\d{2}-\d{2}$')
UUID = re.compile(r'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')


def d(v):
    s = str(v or '').strip()
    return s if DATE.match(s) else None


def t(v):
    s = str('' if v is None else v).replace('\r', '').strip()
    return s[:4000] if s else None


def quando(ts):
    """Hora da resposta: o artifact grava em milissegundos (número); texto ISO também vale."""
    from datetime import datetime, timezone
    if isinstance(ts, (int, float)) or (isinstance(ts, str) and ts.strip().isdigit()):
        return datetime.fromtimestamp(int(ts) / 1000, tz=timezone.utc).strftime('%Y-%m-%dT%H:%M:%S.%fZ')
    s = t(ts)
    return s if s and re.match(r'^\d{4}-\d{2}-\d{2}T', s) else None


def nivel(item):
    """Nível 0 a 9 do site pela distância entre a próxima e a última data (o artifact usa outra escada)."""
    due, last = d(item.get('due')), d(item.get('last'))
    if not due or not last:
        return 0
    gap = (date.fromisoformat(due) - date.fromisoformat(last)).days
    if gap <= 0:
        return 0
    return min(range(len(RB_INTERVALS)), key=lambda i: abs(RB_INTERVALS[i] - gap)) + 1


def aluno_json(s, cortes):
    site_key = {}
    itens = []
    for it in s.get('items') or []:
        k, q, a = t(it.get('key')), t(it.get('q')), t(it.get('a'))
        if not k or not q or not a:
            continue
        tipo = it.get('type') if it.get('type') in TYPES else 'vocabulario'
        if it.get('siteKey'):
            site_key[k] = t(it['siteKey'])
        itens.append({
            'key': k, 'site_key': t(it.get('siteKey')), 'item_type': tipo, 'question': q, 'answer': a,
            'wrong_form': t(it.get('wrong')) if tipo == 'erro' else None, 'gap_word': t(it.get('gap')),
            'explanation': t(it.get('note')), 'check_note': t(it.get('doubt')),
            'status': it.get('status') if it.get('status') in STATUSES else 'pendente', 'class_date': d(it.get('date')),
            'level': nivel(it), 'due_date': d(it.get('due')), 'last_review_date': d(it.get('last')),
            'last_result': it.get('lastResult') if it.get('lastResult') in OUTCOMES else None,
        })
    chave = lambda k: site_key.get(k, k)  # Récap e resposta apontam para o item do site quando ele veio da rotina do site
    recaps = [{'class_date': d(r.get('date')), 'keys': [chave(t(k)) for k in (r.get('items') or []) if t(k)]}
              for r in (s.get('recaps') or []) if d(r.get('date'))]
    reviews = []
    for r in s.get('reviews') or []:
        if not t(r.get('item')) or not d(r.get('date')) or r.get('outcome') not in OUTCOMES:
            continue
        reviews.append({'key': chave(t(r['item'])), 'outcome': r['outcome'], 'reason': t(r.get('reason')),
                        'mode': r.get('mode') if r.get('mode') in MODES else None, 'review_date': d(r['date']),
                        'created_at': quando(r.get('ts')) or (d(r['date']) + 'T12:00:00Z')})
    return {
        'key': t(s.get('key')), 'name': t(s.get('name')), 'site_name': t(s.get('siteName')) or t(s.get('name')),
        'reference': s.get('reference') if s.get('reference') in ('pt', 'en', 'fr') else 'en',
        'notebook_id': t(s.get('notebookId')), 'items': itens, 'recaps': recaps, 'reviews': reviews,
        'cut': sorted(cortes.get(t(s.get('key')), [])),
    }


SQL = r"""
-- ===== aluno: {rotulo} =====
begin;
create temp table if not exists _rb_relatorio (aluno text, o_que text, n int) on commit drop;
do $BLOCO$
declare
  v_t uuid := '{prof}';
  v_s jsonb := $DADOS${dados}$DADOS$::jsonb;
  v_sid uuid; v_n int;
begin
  select id into v_sid from public.review_bank_students
   where teacher_id = v_t and language_app_key = 'portugues' and import_key = v_s->>'key';
  if v_sid is null then
    select id into v_sid from public.review_bank_students
     where teacher_id = v_t and language_app_key = 'portugues' and import_key is null and lower(name) = lower(v_s->>'site_name')
     order by created_at limit 1;
    if v_sid is not null then
      update public.review_bank_students set import_key = v_s->>'key', updated_at = now() where id = v_sid;
      insert into _rb_relatorio values (v_s->>'name', 'aluno: chave gravada', 1);
    end if;
  end if;
  if v_sid is null then
    insert into public.review_bank_students (teacher_id, name, language_app_key, reference_language, status, notebook_id, import_key)
    values (v_t, v_s->>'name', 'portugues', v_s->>'reference', 'ativo', v_s->>'notebook_id', v_s->>'key') returning id into v_sid;
    insert into _rb_relatorio values (v_s->>'name', 'aluno: criado', 1);
  else
    update public.review_bank_students set notebook_id = v_s->>'notebook_id', updated_at = now()
     where id = v_sid and notebook_id is null and v_s->>'notebook_id' is not null;
  end if;
  -- trava: este script não deve rodar para aluno com conta vinculada (o progresso de memória dele seria outra conversa)
  if exists (select 1 from public.review_bank_students where id = v_sid and linked_student_id is not null) then
    raise exception 'aluno % tem conta vinculada: rever antes de aplicar', v_s->>'name';
  end if;

  create temp table _a on commit drop as
    select x.*, null::uuid as item_id from jsonb_to_recordset(v_s->'items') as x(
      key text, site_key text, item_type text, question text, answer text, wrong_form text, gap_word text, explanation text,
      check_note text, status text, class_date date, level int, due_date date, last_review_date date, last_result text);
  update _a set item_id = (select i.id from public.review_bank_items i
                            where i.bank_student_id = v_sid and (i.import_key = _a.key or i.import_key = _a.site_key)
                            order by (i.import_key = _a.key) desc, i.created_at limit 1);

  -- 1) textos e status: vale o artifact (item com cartão já entregue fica com o texto do site e é contado)
  select count(*) into v_n from _a join public.review_bank_items i on i.id = _a.item_id
   where i.teacher_flashcard_id is not null
     and (i.question, i.answer, i.wrong_form, i.gap_word, i.explanation, i.check_note) is distinct from
         (_a.question, _a.answer, _a.wrong_form, _a.gap_word, _a.explanation, _a.check_note);
  if v_n > 0 then insert into _rb_relatorio values (v_s->>'name', 'texto NÃO trocado (já tem cartão)', v_n); end if;
  with u as (
    update public.review_bank_items i set
      item_type = _a.item_type, question = _a.question, answer = _a.answer, wrong_form = _a.wrong_form, gap_word = _a.gap_word,
      explanation = _a.explanation, check_note = _a.check_note, updated_at = now()
    from _a where i.id = _a.item_id and i.teacher_flashcard_id is null
      and (i.item_type, i.question, i.answer, i.wrong_form, i.gap_word, i.explanation, i.check_note) is distinct from
          (_a.item_type, _a.question, _a.answer, _a.wrong_form, _a.gap_word, _a.explanation, _a.check_note)
    returning 1)
  insert into _rb_relatorio select v_s->>'name', 'texto atualizado', count(*) from u having count(*) > 0;
  with u as (
    update public.review_bank_items i set status = _a.status, updated_at = now()
    from _a where i.id = _a.item_id and i.status is distinct from _a.status returning 1)
  insert into _rb_relatorio select v_s->>'name', 'status atualizado', count(*) from u having count(*) > 0;

  -- 2) progresso da aula: só quando a última data do artifact é mais nova (o mais recente vence; FSRS do item não muda)
  with u as (
    update public.review_bank_items i set
      level = _a.level, due_date = _a.due_date, last_review_date = _a.last_review_date,
      last_result = coalesce(_a.last_result, i.last_result), updated_at = now()
    from _a where i.id = _a.item_id and i.fsrs is null and _a.last_review_date is not null
      and _a.last_review_date > coalesce(i.last_review_date, date '1900-01-01')
    returning 1)
  insert into _rb_relatorio select v_s->>'name', 'progresso atualizado', count(*) from u having count(*) > 0;

  -- 3) itens novos
  with ins as (
    insert into public.review_bank_items (teacher_id, bank_student_id, language_app_key, student_id, import_key, item_type, question,
      answer, wrong_form, gap_word, explanation, check_note, status, class_date, level, due_date, last_review_date, last_result)
    select v_t, v_sid, 'portugues', null, _a.key, _a.item_type, _a.question, _a.answer, _a.wrong_form, _a.gap_word, _a.explanation,
           _a.check_note, _a.status, _a.class_date, _a.level, _a.due_date, _a.last_review_date, _a.last_result
      from _a where _a.item_id is null
    on conflict do nothing
    returning 1)
  insert into _rb_relatorio select v_s->>'name', 'itens novos', count(*) from ins having count(*) > 0;

  -- 4) cortes que a dona aprovou (itens só do site, com parecido no artifact): status cortado, nada é apagado
  with u as (
    update public.review_bank_items set status = 'cortado', updated_at = now()
     where bank_student_id = v_sid and status <> 'cortado'
       and import_key in (select jsonb_array_elements_text(v_s->'cut'))
       and id not in (select item_id from _a where item_id is not null)  -- item que casa com o artifact nunca é cortado
    returning 1)
  insert into _rb_relatorio select v_s->>'name', 'cortados (aprovado pela dona)', count(*) from u having count(*) > 0;

  -- 5) Récaps que faltam (a mesma data não é tocada)
  with ins as (
    insert into public.review_bank_recaps (teacher_id, bank_student_id, language_app_key, class_date, item_ids, student_id)
    select v_t, v_sid, 'portugues', (r->>'class_date')::date,
           coalesce((select array_agg(i.id order by i.id) from public.review_bank_items i
                      where i.bank_student_id = v_sid and i.import_key in (select jsonb_array_elements_text(r->'keys'))), '{}'),
           null
      from jsonb_array_elements(v_s->'recaps') r
    on conflict do nothing
    returning 1)
  insert into _rb_relatorio select v_s->>'name', 'Récaps novos', count(*) from ins having count(*) > 0;

  -- 6) respostas do Modo aula que faltam (nunca apaga as que já estão no site)
  with src as (
    select i.id as item_id, r->>'outcome' as outcome, r->>'reason' as reason, r->>'mode' as mode,
           (r->>'review_date')::date as review_date, (r->>'created_at')::timestamptz as created_at
      from jsonb_array_elements(v_s->'reviews') r
      join public.review_bank_items i on i.bank_student_id = v_sid and i.import_key = r->>'key'),
  ins as (
    insert into public.review_bank_reviews (item_id, teacher_id, bank_student_id, student_id, language_app_key, outcome, reason,
      source, mode, review_date, created_at, applied_at)
    select src.item_id, v_t, v_sid, null, 'portugues', src.outcome, src.reason, 'importado', src.mode, src.review_date,
           src.created_at, src.created_at
      from src
     where not exists (select 1 from public.review_bank_reviews x
                        where x.item_id = src.item_id and x.created_at = src.created_at and x.outcome = src.outcome)
    returning 1)
  insert into _rb_relatorio select v_s->>'name', 'respostas novas', count(*) from ins having count(*) > 0;

  drop table _a;
end
$BLOCO$;
select * from _rb_relatorio;
commit;
"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--arquivo', required=True)
    ap.add_argument('--professora', required=True)
    ap.add_argument('--cortar')
    ap.add_argument('--aluno')
    o = ap.parse_args()
    if not UUID.match(o.professora):
        sys.exit('professora: uuid inválido')
    data = json.load(open(o.arquivo, encoding='utf-8'))
    if data.get('version') != 1 or not isinstance(data.get('students'), list):
        sys.exit('arquivo: formato inesperado')
    cortes = {}
    if o.cortar:
        for line in open(o.cortar, encoding='utf-8'):
            if line.strip():
                k, ik = line.rstrip('\n').split('\t')
                cortes.setdefault(k, []).append(ik)
    out = []
    for s in data['students']:
        if (s.get('language') or 'portugues') != 'portugues':
            continue
        if o.aluno and s.get('key') != o.aluno:
            continue
        dados = json.dumps(aluno_json(s, cortes), ensure_ascii=False)
        if '$DADOS$' in dados or '$BLOCO$' in dados:
            sys.exit('texto com marcador reservado')
        out.append(SQL.replace('{rotulo}', re.sub(r'[^\w -]', '', s.get('key') or '?')).replace('{prof}', o.professora).replace('{dados}', dados))
    sys.stdout.write(''.join(out))


if __name__ == '__main__':
    main()
