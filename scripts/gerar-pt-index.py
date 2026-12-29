#!/usr/bin/env python3
"""Gera pt/index.html a partir de fr/index.html (site /pt sem trilha; docs/i18n/pt-sem-trilha-plano.md, 2026-11-30/12-03).

Por quê: o /pt é da mesma família do francês (latina) e usa a mesma casca. Copiar à mão deixava o /pt para trás a cada mudança
do fr/index.html (CSS que vai para shared/, script novo...). Agora o pt/index.html é SEMPRE o fr/index.html com as trocas abaixo:
  - sem Conjugação, Desafios, Ditados e Metas (abas, telas, menus, CSS e scripts);
  - <html lang="en" data-site-langs="en">: o /pt só tem site em inglês (shared/i18n/i18n.js trava o idioma); catálogo en.js já no
    carregamento; sem o seletor "Idioma da interface";
  - cor da marca: pt/tema.css (verde, opção D), ligado depois de todo o CSS da página (marca "/CSS da página");
  - título, descrição, cartões de rede social e nome no topo em inglês; textos de rodapé/exportação com as chaves do pt;
  - scripts do português: sem a camada do curso do fr; com shared/core/familias/latina-idiomas.js (teclado e regras do português).
Depois de gerar, rode `node scripts/csp-atualizar.js` (lista do que a página pode carregar e a lista "busque já").

Uso:
  python3 scripts/gerar-pt-index.py           escreve pt/index.html
  python3 scripts/gerar-pt-index.py --check   só confere (sai com erro se pt/index.html não bate com o fr/index.html de agora)
Guarda: tests/pt-sem-trilha/test_gerador.js (roda o --check). Mudou o fr/index.html? Rode este script e o csp-atualizar.
"""
import os, re, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')


def remove_block(s, start_marker, tag='div'):
    """Remove o elemento que começa em start_marker (contando <tag e </tag>), com a linha inteira."""
    i = s.index(start_marker)
    ls = s.rfind('\n', 0, i) + 1
    depth = 0
    for m in re.finditer(r'<(/?)' + tag + r'\b', s[i:]):
        depth += -1 if m.group(1) else 1
        if depth == 0:
            end = s.index('>', i + m.end()) + 1
            le = s.find('\n', end)
            return s[:ls] + s[le + 1:]
    raise ValueError('não fechou: ' + start_marker)


def rep(s, a, b):
    n = s.count(a)
    if n != 1:
        raise ValueError(f'esperava 1 ocorrência, achei {n}: {a[:100]!r}')
    return s.replace(a, b)


def drop(s, a):
    """Tira um trecho se existir (exatamente uma vez); sem ele, segue (o fr pode já ter mudado)."""
    n = s.count(a)
    if n > 1:
        raise ValueError(f'repetido ({n}): {a[:100]!r}')
    return s.replace(a, '')


def gerar(fr):
    s = fr
    s = rep(s, '<html lang="pt-BR">', '<html lang="en" data-site-langs="en">')
    # Abas e menus
    for tab in ('conjugaison', 'challenges'):
        while ('<button class="tab-btn" data-tab="%s">' % tab) in s:
            s = remove_block(s, '<button class="tab-btn" data-tab="%s">' % tab, 'button')
    s = s.replace('      <button data-i18n="profile.tabGoals" class="leaderboard-tab" data-tab="goals">Metas</button>\n', '')
    s = s.replace('      <button data-i18n="profile.tabGoals" class="leaderboard-tab active" data-tab="goals">Metas</button>\n', '')
    for view in ('view-conjugaison', 'view-goals', 'view-dictation', 'view-challenges'):
        s = remove_block(s, '<div class="view" id="%s">' % view)
    s = rep(s, '  <button class="user-dropdown-item mais-extra-tab" id="mais-conjugaison-btn" data-tab="conjugaison" data-i18n="menu.conjugation">✍️ Conjugação</button>\n', '')
    s = rep(s, '  <button class="user-dropdown-item mais-extra-tab mais-promoted-tab" id="mais-challenges-btn" data-tab="challenges" data-i18n="menu.challenges">🎯 Desafios</button>\n', '')
    s = remove_block(s, '<div id="challenges-import-modal"')
    # Seletor "Idioma da interface": o /pt só tem inglês
    a = '          <div class="pref-row p-linha-opcao">\n            <div class="pref-row-text">\n              <div class="pref-row-title" data-i18n="settings.uiLanguage.title">'
    i = s.index(a)
    j = s.index('</select>\n          </div>\n', i) + len('</select>\n          </div>\n')
    s = s[:i] + '          <!-- Idioma da interface: o /pt só tem site em inglês (sem seletor). -->\n' + s[j:]
    # Cabeçalho, nome e textos em inglês
    for a, b in [
        ('<title>Aprenda francês online · Prof. Brune</title>', '<title>Learn Brazilian Portuguese online · Prof. Brune</title>'),
        ('<link rel="canonical" href="https://app.profbrune.com.br/fr/">', '<link rel="canonical" href="https://app.profbrune.com.br/pt/">'),
        ('<meta name="theme-color" content="#3498D6">', '<meta name="theme-color" content="#009C3B">'),
        ('<meta name="apple-mobile-web-app-title" content="Francês">', '<meta name="apple-mobile-web-app-title" content="Portuguese">'),
        ('<meta name="description" content="Aprenda francês com lições curtas, áudio e revisão na hora certa. Crie sua conta grátis.">', '<meta name="description" content="Learn Brazilian Portuguese with short lessons, audio and smart review. Create your free account.">'),
        ('<meta property="og:title" content="Aprenda francês online · Prof. Brune">', '<meta property="og:title" content="Learn Brazilian Portuguese online · Prof. Brune">'),
        ('<meta property="og:description" content="Aprenda francês com lições curtas, áudio e revisão na hora certa. Crie sua conta grátis.">', '<meta property="og:description" content="Learn Brazilian Portuguese with short lessons, audio and smart review. Create your free account.">'),
        ('<meta property="og:url" content="https://app.profbrune.com.br/fr/">', '<meta property="og:url" content="https://app.profbrune.com.br/pt/">'),
        ('<meta property="og:image" content="https://app.profbrune.com.br/shared/brand/og/og-fr.jpg">', '<meta property="og:image" content="https://app.profbrune.com.br/shared/brand/og/og-pt.jpg">'),
        ('<meta property="og:image:alt" content="Foto da Prof. Brune em Paris, com o título: Aprenda francês online">', '<meta property="og:image:alt" content="Photo of Prof. Brune in Paris, with the title: Learn Brazilian Portuguese online">'),
        ('<meta property="og:locale" content="pt_BR">', '<meta property="og:locale" content="en_US">'),
        ('<meta name="twitter:title" content="Aprenda francês online · Prof. Brune">', '<meta name="twitter:title" content="Learn Brazilian Portuguese online · Prof. Brune">'),
        ('<meta name="twitter:description" content="Aprenda francês com lições curtas, áudio e revisão na hora certa. Crie sua conta grátis.">', '<meta name="twitter:description" content="Learn Brazilian Portuguese with short lessons, audio and smart review. Create your free account.">'),
        ('<meta name="twitter:image" content="https://app.profbrune.com.br/shared/brand/og/og-fr.jpg">', '<meta name="twitter:image" content="https://app.profbrune.com.br/shared/brand/og/og-pt.jpg">'),
        ('<meta name="twitter:image:alt" content="Foto da Prof. Brune em Paris, com o título: Aprenda francês online">', '<meta name="twitter:image:alt" content="Photo of Prof. Brune in Paris, with the title: Learn Brazilian Portuguese online">'),
        ('     apps.fr.description. -->', '     apps.pt.description. -->'),
        ('data-i18n="publicProfile.footer.askFr">\n        Quer estudar francês também?', 'data-i18n="publicProfile.footer.askPt">\n        Want to study Portuguese too?'),
        ('<h1 data-i18n="brand.title.fr">Francês</h1>', '<h1 data-i18n="brand.title.pt">Portuguese</h1>'),
        ('data-i18n="settings.export.descFr">O baralho exportado inclui a palavra/frase em francês (com áudio configurável no Anki) e a tradução em português, com o mesmo par pergunta/resposta usado aqui no site.',
         'data-i18n="settings.export.descPt">The exported deck includes the Portuguese word/phrase (with audio you can set up in Anki) and its translation, using the same question/answer pair as on the site.'),
    ]:
        s = rep(s, a, b)
    # CSS e scripts do que o /pt não tem
    for x in ('desafios', 'conjugacao', 'ditados'):
        s = rep(s, '<link rel="stylesheet" href="../shared/%s.css">\n' % x, '')
    s = rep(s, '<script src="../shared/i18n/pt-BR.js"></script>\n',
            '<script src="../shared/i18n/pt-BR.js"></script>\n<!-- O /pt só tem site em inglês: o catálogo en entra já no carregamento (sem piscar português). -->\n<script src="../shared/i18n/en.js"></script>\n')
    for x in ('conjugation-data.js', 'conj-games.js', 'dictations.js', '../courses/fr-pt-BR/layer.js', '../shared/conj-games.js',
              '../shared/conjugacao.js', 'conj-config.js', '../shared/ditados.js', 'ditados-config.js', '../shared/desafios.js',
              '../shared/desafios-telas.js', 'desafios-config.js'):
        s = rep(s, '<script src="%s"></script>\n' % x, '')
    if '<!-- challenges.js não é mais carregado' in s:
        i = s.index('<!-- challenges.js não é mais carregado')
        j = s.index('-->', i) + 4
        s = s[:i] + s[j:]
    s = rep(s, '<script src="../shared/core/familias/latina-licao.js"></script>\n',
            '<script src="../shared/core/familias/latina-licao.js"></script>\n<script src="../shared/core/familias/latina-idiomas.js"></script>\n')
    # Cor da marca do /pt (opção D da dona, 2026-12-03): depois de todo o CSS da página. Desde 2026-12-29 o CSS da página vem
    # depois da tela de abertura (já no <body>, ver tests/abertura/), então o ponto é a marca "/CSS da página", não o </head>.
    s = rep(s, '<!-- /CSS da página -->\n', '<link rel="stylesheet" href="tema.css">\n<!-- /CSS da página -->\n')
    aviso = '<!-- GERADO por scripts/gerar-pt-index.py a partir de fr/index.html: não edite à mão (mude o fr ou o gerador e rode de novo). -->\n'
    s = rep(s, '<head>\n', '<head>\n' + aviso)
    return s


def normalizar(html):
    """O que o scripts/csp-atualizar.js reescreve (o <meta> da CSP e a lista "busque já") fica fora da comparação."""
    out = []
    for line in html.split('\n'):
        if 'http-equiv="Content-Security-Policy"' in line or line.startswith(('<link rel="preload" as="script"', '<link rel="preload" as="style"')):
            continue
        out.append(line)
    return '\n'.join(out)


def main():
    fr = open(os.path.join(ROOT, 'fr', 'index.html'), encoding='utf-8').read()
    novo = gerar(fr)
    dest = os.path.join(ROOT, 'pt', 'index.html')
    if '--check' in sys.argv:
        atual = open(dest, encoding='utf-8').read() if os.path.exists(dest) else ''
        if normalizar(atual) != normalizar(novo):
            print('pt/index.html desatualizado: rode python3 scripts/gerar-pt-index.py e node scripts/csp-atualizar.js')
            sys.exit(1)
        print('pt/index.html em dia com o fr/index.html')
        return
    open(dest, 'w', encoding='utf-8').write(novo)
    print('escrito pt/index.html (rode node scripts/csp-atualizar.js)')


if __name__ == '__main__':
    main()
