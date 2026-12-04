# Arquivo do artifact INVENTADO (mesmo formato do real), para o ensaio.
import json
def it(key, q, a, status='aprovado', level=0, due=None, last=None, res=None, site=None, typ='vocabulario'):
    o = {'key': key, 'type': typ, 'q': q, 'a': a, 'status': status, 'date': '2026-10-01', 'level': level, 'due': due, 'last': last, 'lastResult': res}
    if site: o['siteKey'] = site
    return o
alunos = [
 {'key': 'ana', 'name': 'Ana', 'language': 'portugues', 'reference': 'en', 'items': [
   it('a1', 'dog', 'cachorro'),
   it('a2', 'cat (pet)', 'o gato', status='aprovado'),
   it('a3', 'house', 'casa', level=3, due='2026-11-27', last='2026-11-20', res='acertou'),
   it('a4', 'car', 'carro', level=1, due='2026-11-02', last='2026-11-01', res='errou'),
   it('a5', 'bus', 'ônibus', status='pendente', level=2, due='2026-12-05', last='2026-12-02', res='acertou')],
  'recaps': [{'date': '2026-11-20', 'items': ['a3', 'a5']}],
  'reviews': [{'item': 'a3', 'outcome': 'acertou', 'mode': 'recap', 'date': '2026-11-20', 'ts': '2026-11-20T15:00:00Z'}, {'item': 'a5', 'outcome': 'errou', 'mode': 'ultima', 'date': '2026-12-02', 'ts': 1796220000000}]},
 {'key': 'beto', 'name': 'Roberto', 'siteName': 'Beto', 'language': 'portugues', 'reference': 'en', 'items': [
   it('i1', 'to go', 'ir', site='ag-casa', level=1, due='2026-11-21', last='2026-11-20', res='acertou'),
   it('i2', 'accent', 'o sotaque'),
   it('i3', 'Fix it: Eu vai.', 'Eu vou.', typ='erro')],
  'recaps': [{'date': '2026-11-20', 'items': ['i1']}], 'reviews': []},
 {'key': 'caio', 'name': 'Caio', 'language': 'portugues', 'reference': 'en', 'items': [it('c1', 'water', 'água')], 'recaps': [], 'reviews': []},
 {'key': 'duda', 'name': 'Duda', 'language': 'portugues', 'reference': 'en', 'notebookId': 'caderno-x', 'items': [it('d1', 'sun', 'sol'), it('d2', 'moon', 'lua', status='cortado')], 'recaps': [], 'reviews': []},
]
print(json.dumps({'version': 1, 'students': alunos}, ensure_ascii=False))
