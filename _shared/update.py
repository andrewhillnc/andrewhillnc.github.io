#!/usr/bin/env python3
"""Writes the shared menu and footer into every page. Run from the site folder: python3 _shared/update.py"""
import glob, re
H = open('_shared/header.html', encoding='utf8').read().strip()
F = open('_shared/footer.html', encoding='utf8').read().strip()
CSS, JS = '<link rel="stylesheet" href="/shared.css">', '<script src="/shared.js" defer></script>'
def block(t, name, body, old):
    new = '<!-- shared:%s -->\n%s\n<!-- /shared:%s -->' % (name, body, name)
    p = re.compile(r'<!-- shared:%s -->.*?<!-- /shared:%s -->' % (name, name), re.S)
    return p.sub(lambda m: new, t) if p.search(t) else re.sub(old, lambda m: new, t, count=1, flags=re.S)
for f in ['index.html'] + glob.glob('*/index.html') + glob.glob('*/*/index.html'):
    t = open(f, encoding='utf8').read()
    if 'shared:header' not in t:
        t = re.sub(r'<nav class="ah-bar".*?</nav>\s*', '', t, flags=re.S)
        t = re.sub(r'<style>\.ah-bar\{.*?</style>\s*', '', t, count=1, flags=re.S)
        t = re.sub(r'<main(?![^>]*\bid=)', '<main id="main"', t, count=1)
    t = block(t, 'header', H, r'<header.*?</header>')
    t = block(t, 'footer', F, r'<footer.*?</footer>')
    for x in (CSS, JS):
        if x not in t: t = t.replace('</head>', x + '\n</head>', 1)
    open(f, 'w', encoding='utf8').write(t)
    print('updated', f)
