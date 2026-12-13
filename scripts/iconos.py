#!/usr/bin/env python3
"""Recorta Font Awesome a los iconos que usa la web.

Lee la copia completa de scripts/fontawesome/ y escribe css/all.min.css y webfonts/*.woff2
solo con los iconos cuyo nombre aparece en los .html, .js, .json y .css del sitio
(como «fa-nombre» o como palabra suelta, para cubrir los nombres que se montan en JS).

Uso, tras añadir un icono nuevo:  pip install fonttools brotli && python3 scripts/iconos.py
Para iconos que solo aparezcan en el Google Sheets, añádelos a EXTRA.
"""
import glob, os, re, subprocess, sys

EXTRA = set()  # p. ej. {'hospital'}
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FA = os.path.join(RAIZ, 'scripts', 'fontawesome')

tokens = set(EXTRA)
for f in glob.glob(os.path.join(RAIZ, '**', '*'), recursive=True):
    if '.git' in f.split(os.sep) or f.startswith(FA) or not re.search(r'\.(html|js|json|css)$', f):
        continue
    if f.endswith(os.path.join('css', 'all.min.css')) or os.sep + 'vendor' + os.sep in f:
        continue
    tokens |= set(re.findall(r'[a-z0-9][a-z0-9-]*', open(f, encoding='utf-8', errors='ignore').read().lower()))

css = open(os.path.join(FA, 'all.min.css'), encoding='utf-8').read()
cps, usados = set(), set()

def filtra(m):
    sel, cuerpo = m.group(1), m.group(2).strip()
    v = re.fullmatch(r'--fa:"\\?([^"]*)"', cuerpo)
    if not (v and sel.strip().startswith('.fa-')):
        return m.group(0)
    nombres = [x.strip()[4:] for x in sel.split(',')]
    hit = [n for n in nombres if n in tokens or 'fa-' + n in tokens]
    if not hit:
        return ''
    usados.update(hit)
    c = v.group(1)
    cps.add(ord(c) if len(c) == 1 else int(c, 16))
    return ','.join('.fa-' + n for n in hit) + '{' + cuerpo + '}'

nuevo = re.sub(r'([^{}]+)\{([^{}]*)\}', filtra, css)
nuevo = re.sub(r',url\(\.\./webfonts/[a-z0-9-]+\.ttf\) format\("truetype"\)', '', nuevo)
open(os.path.join(RAIZ, 'css', 'all.min.css'), 'w', encoding='utf-8').write(nuevo)
uni = ','.join('U+%04X' % c for c in sorted(cps))
for fuente in ('fa-solid-900', 'fa-regular-400', 'fa-brands-400', 'fa-v4compatibility'):
    subprocess.run([sys.executable, '-m', 'fontTools.subset', os.path.join(FA, fuente + '.woff2'),
                    '--unicodes=' + uni, '--flavor=woff2', '--no-hinting', '--layout-features=*',
                    '--output-file=' + os.path.join(RAIZ, 'webfonts', fuente + '.woff2')], check=True)
print(f'{len(usados)} iconos · css/all.min.css {len(nuevo) // 1024} KB')
