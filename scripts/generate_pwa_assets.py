#!/usr/bin/env python3
"""Gera os artefatos de PWA/identidade visual a partir de TRÊS fontes:
languages/registry.json (id/name/appKey de cada idioma -- fonte de verdade já
existente do sistema de idiomas, ver Fase A3/B1 da tarefa de rebranding),
shared/app-identity.json (dados realmente globais da plataforma: marca
pessoal, cor/descrição por app) e shared/brand/ (logo/ícone-mestre).

Fonte única de verdade: mudar de marca no futuro é editar SÓ esses lugares
e rodar este script de novo -- nunca editar os arquivos abaixo à mão, eles
são sempre reescritos do zero:

  - fr/manifest.json, zh/manifest.json
  - shared/app-identity.js (mesmo conteúdo do .json, exposto como
    window.APP_IDENTITY pra qualquer tela que precise mostrar o nome do
    produto sem duplicar a string)
  - fr/logo/*.svg, zh/logo/*.svg (cópia verbatim de shared/brand/*.svg --
    os dois idiomas usavam cópias próprias e já-idênticas antes desta
    centralização; ver Fase 3)
  - fr/icons/icon-{192,512}.png, zh/icons/... (cópia verbatim de
    shared/brand/icon-*.png -- MESMOS bytes de antes da Fase 3, só
    passaram a ter uma fonte única em vez de duas cópias mantidas por
    acaso em sincronia)
  - fr/icons/icon-*-maskable.png, zh/icons/icon-*-maskable.png (variante
    "maskable" -- o SO aplica sua própria máscara de forma, então o
    conteúdo precisa caber numa "zona segura" central; aqui isso é feito
    reduzindo o ícone-mestre pra ~80% do canvas e centralizando sobre um
    fundo sólido da cor de fundo do próprio app, sem inventar nenhum
    desenho novo -- ver "Fase 3: não faça redesign")
  - shared/brand/favicon-{48,32,16}.png, a cópia em icons/ (raiz) e o
    favicon.ico da raiz -- o "B" no creme, reduzido do ícone-mestre de 192px
  - fr/icons/favicon-{16,32,48}.png, zh/..., pt/... -- o "B" branco sobre a
    cor do site (themeColor), para as abas dos idiomas não ficarem iguais
    (Etapa G de docs/seo/plano-app.md, escolha da dona em 2026-12-17)

Depende só de Pillow (`pip install Pillow`) -- não faz parte do deploy (não
há build step no GitHub Pages), é rodado manualmente sempre que a
identidade/marca mudar, e o resultado é commitado como arquivo estático
normal, igual a qualquer outro asset do projeto.

O que este script DELIBERADAMENTE não gera ainda (ver Fase 13 da tarefa --
"não implementar ainda"): ícone 1024x1024 sem alpha pra App Store, feature
graphic 1024x500 pra Play Store, splash screens nativas. Esses só fazem
sentido quando existir de fato um empacotamento de loja -- até lá, o
splash "de fato" do PWA já é sintetizado pelo próprio Android/iOS a partir
de background_color + theme_color + ícone do manifest, sem precisar de
nenhum arquivo extra.
"""
import json
import os
import re
import shutil

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IDENTITY_PATH = os.path.join(ROOT, 'shared', 'app-identity.json')
LANGUAGES_JSON_PATH = os.path.join(ROOT, 'languages', 'registry.json')
BRAND_DIR = os.path.join(ROOT, 'shared', 'brand')

# Molde único de "[Idioma] com Prof. Brune" (Fase A3/B1 da tarefa de
# rebranding) -- nunca digitado à mão por idioma, sempre derivado do nome
# puro que languages/registry.json já guarda (id/name/appKey continuam morando
# só lá -- este script NUNCA duplica esses três campos, só lê).
COURSE_NAME_TEMPLATE = '{name} com Prof. Brune'


def course_name(language_name):
    return COURSE_NAME_TEMPLATE.format(name=language_name)

ICON_SIZES = [192, 512]
FAVICON_SIZES = [32, 16]
# Favicon de cada site de idioma (Etapa G do plano de SEO, escolha C da dona em 2026-12-17): o "B" branco sobre a cor do
# site (themeColor), para as abas de fr, zh e pt não ficarem iguais. Raiz, Sobre, Aulas e testes ficam com o "B" no creme.
# 48 px: o Google pede múltiplo de 48 para o ícone do resultado de busca.
LANG_FAVICON_SIZES = [16, 32, 48]
LOGO_FILES = {
    'logo-lockup.svg': 'ativo1-lockup.svg',
    'logo-mark.svg': 'ativo3-icone.svg',
}
# Fração do canvas que o conteúdo original ocupa na versão maskable --
# 0.8 é a margem seguro-padrão recomendada (W3C Maskable Icons): o SO pode
# recortar até a borda de um círculo inscrito no canvas, então nada
# importante pode ficar nos 20% mais próximos da borda.
MASKABLE_SAFE_SCALE = 0.8


def load_identity():
    with open(IDENTITY_PATH, encoding='utf-8') as f:
        return json.load(f)


# A fonte de id/name/appKey é languages/registry.json (JSON puro, lido direto;
# languages/registry.js é gerado a partir dele). Idiomas desabilitados (ex.: pt
# antes da E7) entram na lista, mas só geram manifest se estiverem em
# shared/app-identity.json.
def parse_languages_core():
    with open(LANGUAGES_JSON_PATH, encoding='utf-8') as f:
        data = json.load(f)
    # brand (appName, manifestLang) e o nome curto no 1º idioma de site: o /pt só tem site em inglês, então o app instalado
    # se chama "Portuguese with Prof. Brune" (nada em português; 2026-11-30). fr e zh saem iguais a antes.
    languages = [{'id': l['id'], 'appKey': l['appKey'], 'name': l['name'], 'brand': l.get('brand') or {},
                  'shortName': ((l.get('names') or {}).get((l.get('siteLanguages') or ['pt-BR'])[0]) or {}).get('short') or l['name']}
                 for l in data['languages']]
    if not languages:
        raise ValueError(f"Nenhum idioma encontrado em {os.path.relpath(LANGUAGES_JSON_PATH, ROOT)}")
    return languages


def write_manifest(lang_id, app, brand):
    brand = dict(brand, lang=app.get('manifestLang') or brand['lang'])
    manifest = {
        'name': app['name'],  # já injetado por main() a partir de course_name() -- ver ali
        'short_name': app['shortName'],  # idem -- vem de languages/registry.json, nunca digitado aqui
        'description': app['description'],
        'start_url': './',
        'scope': './',
        'display': 'standalone',
        'background_color': app['backgroundColor'],
        'theme_color': app['themeColor'],
        'lang': brand['lang'],
        'icons': [
            {'src': f'icons/icon-{size}.png', 'sizes': f'{size}x{size}', 'type': 'image/png', 'purpose': 'any'}
            for size in ICON_SIZES
        ] + [
            {'src': f'icons/icon-{size}-maskable.png', 'sizes': f'{size}x{size}', 'type': 'image/png', 'purpose': 'maskable'}
            for size in ICON_SIZES
        ],
    }
    path = os.path.join(ROOT, lang_id, 'manifest.json')
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
        f.write('\n')
    print(f'  escrito {os.path.relpath(path, ROOT)}')


def write_identity_js(identity):
    js = (
        "// GERADO por scripts/generate_pwa_assets.py a partir de "
        "shared/app-identity.json -- não editar à mão.\n"
        "// Fonte única do nome/identidade do produto pra qualquer tela "
        "que precise exibi-lo (Perfil, títulos etc.), sem duplicar a "
        "string em cada arquivo.\n"
        f"window.APP_IDENTITY = {json.dumps(identity, ensure_ascii=False, indent=2)};\n"
    )
    path = os.path.join(ROOT, 'shared', 'app-identity.js')
    with open(path, 'w', encoding='utf-8') as f:
        f.write(js)
    print(f'  escrito {os.path.relpath(path, ROOT)}')


def make_maskable_icon(lang_id, size, background_color):
    src_path = os.path.join(ROOT, lang_id, 'icons', f'icon-{size}.png')
    dst_path = os.path.join(ROOT, lang_id, 'icons', f'icon-{size}-maskable.png')
    original = Image.open(src_path).convert('RGB')

    canvas = Image.new('RGB', (size, size), background_color)
    inner = max(1, round(size * MASKABLE_SAFE_SCALE))
    resized = original.resize((inner, inner), Image.LANCZOS)
    offset = (size - inner) // 2
    canvas.paste(resized, (offset, offset))
    canvas.save(dst_path)
    print(f'  escrito {os.path.relpath(dst_path, ROOT)}')


def paint_icon_background(path, background_color):
    """Cantos do ícone na cor de fundo do app (dona, 2026-11-25). O ícone-mestre é um quadrado bege com cantos
    arredondados sobre BRANCO; na tela que o Android mostra ao abrir o app instalado (fundo = background_color do
    manifest) os cantos brancos apareciam como pedacinhos brancos. Aqui o que é branco ligado à borda, a faixa da curva
    (mistura de branco com bege) e o próprio quadrado bege viram a cor de fundo do app: o B fica sozinho no fundo.
    Cor sólida e não transparente de propósito: no iPhone (apple-touch-icon) o transparente vira preto.
    Pode rodar mais de uma vez (num ícone já pintado não muda nada)."""
    from collections import deque
    bg = tuple(int(background_color.lstrip('#')[i:i + 2], 16) for i in (0, 2, 4))
    im = Image.open(path).convert('RGB')
    w, h = im.size
    px = im.load()
    tile = px[w // 2, h // 6]  # cor do quadrado, longe do B
    claro = lambda c, ref, tol: all(c[i] >= ref[i] - tol for i in range(3))
    perto = lambda c, ref, tol: all(abs(c[i] - ref[i]) <= tol for i in range(3))
    fora, fila = set(), deque([(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)])
    while fila:
        x, y = fila.popleft()
        if (x, y) in fora or not (0 <= x < w and 0 <= y < h):
            continue
        c = px[x, y]
        if not (claro(c, tile, 2) or perto(c, bg, 2)):
            continue  # chegou no B (azul/rosa): para
        fora.add((x, y))
        fila.extend([(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)])
    for x, y in fora:
        px[x, y] = bg
    im.save(path)


def _copy(src, dst):
    shutil.copyfile(src, dst)
    print(f'  copiado {os.path.relpath(dst, ROOT)}')


def sync_brand_assets(lang_id):
    """Copia (bytes idênticos, sem reprocessar) o logo e os ícones-mestre
    de shared/brand/ pros caminhos que fr/zh já esperavam antes da Fase 3
    -- HTML, manifest.json e service-worker.js continuam apontando pros
    mesmos arquivos de sempre (fr/logo/ativo1-lockup.svg etc.), só que
    agora eles vêm de uma fonte única em vez de duas cópias mantidas em
    sincronia "no olho"."""
    logo_dir = os.path.join(ROOT, lang_id, 'logo')
    icons_dir = os.path.join(ROOT, lang_id, 'icons')
    for brand_name, lang_name in LOGO_FILES.items():
        _copy(os.path.join(BRAND_DIR, brand_name), os.path.join(logo_dir, lang_name))
    for size in ICON_SIZES:
        _copy(os.path.join(BRAND_DIR, f'icon-{size}.png'), os.path.join(icons_dir, f'icon-{size}.png'))


def make_favicons():
    """Favicons da raiz (portão neutro, Sobre, Aulas, testes): o "B" no creme, reduzido do ícone-mestre de 192px (não o de
    512 -- menos perda numa redução menor). Guarda em shared/brand/ (fonte única) e gera também o 48px e o favicon.ico da
    raiz (endereço que navegador e Google procuram sozinhos; antes dava 404)."""
    master = Image.open(os.path.join(BRAND_DIR, 'icon-192.png')).convert('RGB')
    for size in FAVICON_SIZES + [48]:
        resized = master.resize((size, size), Image.LANCZOS)
        dst = os.path.join(BRAND_DIR, f'favicon-{size}.png')
        resized.save(dst)
        print(f'  escrito {os.path.relpath(dst, ROOT)}')
    ico = os.path.join(ROOT, 'favicon.ico')
    master.save(ico, format='ICO', sizes=[(16, 16), (32, 32), (48, 48)])
    print(f'  escrito {os.path.relpath(ico, ROOT)}')


def brand_mark_mask(size=512):
    """Máscara (tons de cinza) do desenho do "B": tudo que difere do fundo do ícone-mestre."""
    from PIL import ImageChops
    src = Image.open(os.path.join(BRAND_DIR, 'icon-512.png')).convert('RGB')
    bg = src.getpixel((5, 5))
    diff = ImageChops.difference(src, Image.new('RGB', src.size, bg)).convert('L')
    mask = diff.point(lambda v: 255 if v > 40 else (v * 6 if v > 8 else 0))
    return mask if size == 512 else mask.resize((size, size), Image.LANCZOS)


def make_lang_favicons(lang_id, theme_color):
    """Favicon do site de idioma: quadrado de cantos arredondados na cor do site com o "B" branco (opção C)."""
    from PIL import ImageDraw
    W = 512
    canvas = Image.new('RGBA', (W, W), (0, 0, 0, 0))
    round_mask = Image.new('L', (W, W), 0)
    ImageDraw.Draw(round_mask).rounded_rectangle((0, 0, W - 1, W - 1), radius=110, fill=255)
    canvas.paste(Image.new('RGBA', (W, W), theme_color), (0, 0), round_mask)
    mark = brand_mark_mask(int(W * 0.92))
    canvas.paste(Image.new('RGBA', mark.size, '#FFFFFF'), ((W - mark.width) // 2, (W - mark.height) // 2), mark)
    icons_dir = os.path.join(ROOT, lang_id, 'icons')
    for size in LANG_FAVICON_SIZES:
        dst = os.path.join(icons_dir, f'favicon-{size}.png')
        canvas.resize((size, size), Image.LANCZOS).save(dst)
        print(f'  escrito {os.path.relpath(dst, ROOT)}')


def sync_favicons(lang_id=None):
    """Copia o favicon do "B" no creme para a raiz (icons/), sem PWA próprio -- só precisa de um ícone de aba."""
    icons_dir = os.path.join(ROOT, lang_id, 'icons') if lang_id else os.path.join(ROOT, 'icons')
    os.makedirs(icons_dir, exist_ok=True)
    for size in FAVICON_SIZES + [48]:
        _copy(os.path.join(BRAND_DIR, f'favicon-{size}.png'), os.path.join(icons_dir, f'favicon-{size}.png'))


def main():
    identity = load_identity()
    brand = identity['brand']
    languages_core = parse_languages_core()
    print(f"Gerando assets de PWA/marca pra \"{brand['productName']}\"...")

    # Injeta name/shortName computados a partir de languages/registry.json
    # (fonte de verdade de id/name/appKey) dentro de cada app -- nunca
    # digitados à mão em shared/app-identity.json, que guarda só o que é
    # realmente por-app e não-derivável (description/themeColor/
    # backgroundColor). O resultado final (manifest.json, app-identity.js)
    # continua trazendo name/shortName prontos pra quem for consumir --
    # só a fonte de onde eles vêm mudou.
    languages_by_id = {lang['id']: lang for lang in languages_core}
    for lang_id, app in identity['apps'].items():
        if lang_id not in languages_by_id:
            raise ValueError(
                f"shared/app-identity.json tem o app '{lang_id}' mas ele não existe em "
                f"languages/registry.json -- os dois precisam concordar em quais idiomas existem."
            )
        core = languages_by_id[lang_id]
        app['name'] = core['brand'].get('appName') or course_name(core['name'])
        app['shortName'] = core['shortName']
        if core['brand'].get('manifestLang'):
            app['manifestLang'] = core['brand']['manifestLang']

    # Ícone-mestre com os cantos na cor de fundo do fr (base da raiz e dos favicons); cada app repinta com a sua.
    for size in ICON_SIZES:
        paint_icon_background(os.path.join(BRAND_DIR, f'icon-{size}.png'), identity['apps']['fr']['backgroundColor'])
    for lang_id, app in identity['apps'].items():
        sync_brand_assets(lang_id)
        for size in ICON_SIZES:
            paint_icon_background(os.path.join(ROOT, lang_id, 'icons', f'icon-{size}.png'), app['backgroundColor'])
        write_manifest(lang_id, app, brand)
        for size in ICON_SIZES:
            make_maskable_icon(lang_id, size, app['backgroundColor'])
    make_favicons()
    for lang_id, app in identity['apps'].items():
        make_lang_favicons(lang_id, app['themeColor'])
    sync_favicons(None)
    write_identity_js(identity)
    print('Pronto.')


if __name__ == '__main__':
    main()
