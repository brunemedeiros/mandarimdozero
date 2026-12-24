# Monta uma cópia de uma prévia de docs/seo/ que abre sozinha (imagens e fonte dentro do próprio arquivo), para mandar
# à autora: aberta fora do repositório, a prévia normal perde as fotos e a fonte.
# Uso: python3 scripts/previa-autonoma.py docs/seo/previa-X.html /caminho/da/copia.html
import base64, io, json, os, re, sys
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
src, out = sys.argv[1], sys.argv[2]
base = os.path.dirname(src)
html = open(src).read()
def b64(path): return base64.b64encode(open(path, 'rb').read()).decode()
fonte = ''.join("@font-face{font-family:'Nunito';font-style:normal;font-weight:%s;font-display:swap;src:url(data:font/woff2;base64,%s) format('woff2');}" % (w, b64(R + 'shared/fonts/nunito-latin-%s-normal.woff2' % w)) for w in (400, 700, 800, 900))
html = html.replace('<link rel="stylesheet" href="../../shared/fonts/nunito.css">', '<style>' + fonte + '</style>')
assets = {}
rels = set(re.findall(r"""['"]((?:\.\./\.\./|previa-imagens/)[^'"]+\.(?:png|jpg|svg))['"]""", html))
for n in set(['licao', 'revisao', 'desafios', 'conjugacao', 'ditados', 'hanzi'] + re.findall(r"tela\('([\w-]+)'\)", html) + re.findall(r"img: '([\w-]+)'", html)):
    for suf in ('', '-en'): rels.add('previa-imagens/%s%s.png' % (n, suf))
for c in ['br', 'us', 'fr', 'cn']: rels.add('../../shared/icons/flags/%s.svg' % c)
for ic in re.findall(r"ic: '([^']+)'", html): rels.add('../../shared/icons/' + ic)
for rel in sorted(rels):
    path = os.path.normpath(os.path.join(base, rel))
    if not os.path.exists(path): continue
    if path.endswith('.png'):
        im = Image.open(path).convert('RGB'); im.thumbnail((440, 2000)); buf = io.BytesIO(); im.save(buf, 'JPEG', quality=82)
        assets[rel] = 'data:image/jpeg;base64,' + base64.b64encode(buf.getvalue()).decode()
    elif path.endswith('.svg'): assets[rel] = 'data:image/svg+xml;base64,' + b64(path)
    else: assets[rel] = 'data:image/jpeg;base64,' + b64(path)
js = ('<script>var ASSETS=' + json.dumps(assets) + ';function inlineImgs(){document.querySelectorAll("img").forEach(function(i){var k=i.getAttribute("src");if(ASSETS[k])i.src=ASSETS[k];});}</script>\n')
html = html.replace('<script>\nvar EN', js + '<script>\nvar EN', 1).replace('render();', 'render(); inlineImgs();')
open(out, 'w').write(html)
print(len(assets), 'imagens,', round(len(html) / 1e6, 2), 'MB')
