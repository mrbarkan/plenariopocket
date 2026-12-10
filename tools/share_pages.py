"""Páginas de compartilhamento: uma por deputado, com prévia para WhatsApp, X etc.
Uso: python3 -I tools/share_pages.py prototipos/v2/index.html public/
Lê o DATA embutido no protótipo e gera:
- public/d/{id}.html  página mínima com Open Graph que manda a pessoa para /#d={id}
- public/og/{id}.png  imagem 1200x630 com o retrato em pixel art e três números
- public/og/site.png  imagem do site, usada pela página inicial
O site é estático: quem abre o link cai na ficha; robôs de prévia leem as metatags.
"""
import base64, html, io, json, pathlib, re, sys
from PIL import Image, ImageDraw, ImageFont

BASE = 'https://plenariopocket.web.app'
src, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
s = src.read_text()
m = re.search(r'const DATA=(\{.*?\});\n', s, re.S)
DATA = json.loads(m.group(1).replace('\\u003c', '<'))
META = DATA['meta']
FONTS = out / 'fonts'
F_HEAD = str(FONTS / 'pixelify-sans-latin-700-normal.woff2')
F_TEXT = str(FONTS / 'old-standard-tt-latin-400-normal.woff2')
F_NUM = str(FONTS / 'courier-prime-latin-700-normal.woff2')
BG, PANEL, LINE, INK, MUTE, GOLD, GREEN = '#0f1f27', '#17323d', '#0a151a', '#f4efe2', '#a9c1c7', '#ffcc4d', '#2f7d4e'
PC = {"PL": "#2d5bd1", "PT": "#d33a3a", "PODE": "#22a6b3", "PSD": "#f08c2e", "REPUBLICANOS": "#8a5cc2", "PSOL": "#e8c33a", "MDB": "#3c9a4c", "PP": "#7fa0e6", "UNIÃO": "#24407e", "NOVO": "#ff6f3c", "CIDADANIA": "#e85d9e", "PSB": "#c9a227", "MISSÃO": "#9bd65a", "REDE": "#2bbf8a", "PCdoB": "#9e1b32", "SOLIDARIEDADE": "#ff9f1c"}


def dt(x):
    y, mo, d = x[:10].split('-')
    return f'{d}/{mo}/{y}'


def font(path, size):
    return ImageFont.truetype(path, size)


def fit(draw, text, path, size, width):
    while size > 20 and draw.textlength(text, font=font(path, size)) > width:
        size -= 2
    return font(path, size)


def frame(im):
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 1199, 629], outline=LINE, width=12)
    d.rectangle([12, 12, 1187, 617], outline='#335c6b', width=6)
    d.rectangle([18, 560, 1181, 611], fill=GREEN)
    d.text((44, 568), 'Plenário de bolso', font=font(F_HEAD, 32), fill=INK)
    t = f'retrato de {dt(META["gerado"])} · dados da Câmara'
    f = font(F_NUM, 22)
    d.text((1156 - d.textlength(t, font=f), 576), t, font=f, fill='#dfffe9')
    return d


def card(dep):
    im = Image.new('RGB', (1200, 630), BG)
    d = frame(im)
    if dep.get('foto'):
        p = Image.open(io.BytesIO(base64.b64decode(dep['foto']))).convert('RGB')
        p = p.resize((p.width * 7, p.height * 7), Image.NEAREST)  # 48x60 -> 336x420
        d.rectangle([52, 62, 52 + p.width + 15, 62 + p.height + 15], fill=LINE)
        d.rectangle([58, 68, 58 + p.width + 3, 68 + p.height + 3], fill='#3f7384')
        im.paste(p, (60, 70))
    x, w = 450, 700
    d.text((x, 64), dep['nome'], font=fit(d, dep['nome'], F_HEAD, 64, w), fill=INK)
    d.rectangle([x, 158, x + 22, 180], fill=PC.get(dep['partido'], '#888'), outline=LINE, width=3)
    d.text((x + 34, 150), f"{dep['partido']} · SP", font=font(F_TEXT, 34), fill=MUTE)
    tot = (dep.get('plenP') or 0) + (dep.get('plenAJ') or 0) + (dep.get('plenANJ') or 0)
    rows = []
    if dep.get('plenP') is not None:
        rows.append(('Presença no plenário', f"{round(100 * dep['plenP'] / tot) if tot else 0}%"))
    if dep.get('cotaPct') is not None:
        rows.append(('Cota parlamentar usada', f"{dep['cotaPct']:.0f}%".replace('.', ',')))
    if dep.get('autoria') is not None:
        rows.append(('Projetos de autoria', f"{dep['autoria']:,}".replace(',', '.')))
    y = 230
    for label, val in rows[:3]:
        d.rectangle([x, y, x + w, y + 86], fill=PANEL, outline=LINE, width=4)
        d.text((x + 22, y + 22), label, font=font(F_TEXT, 32), fill=INK)
        fv = font(F_NUM, 44)
        d.text((x + w - 22 - d.textlength(val, font=fv), y + 16), val, font=fv, fill=GOLD)
        y += 100
    return im


def site_card():
    im = Image.new('RGB', (1200, 630), BG)
    d = frame(im)
    deps = [x for x in DATA['deps'] if x.get('foto')][:24]
    for i, dep in enumerate(deps):
        p = Image.open(io.BytesIO(base64.b64decode(dep['foto']))).convert('RGB').resize((96, 120), Image.NEAREST)
        im.paste(p, (56 + (i % 12) * 92, 250 + (i // 12) * 140))
    d.text((56, 60), 'Plenário de bolso', font=font(F_HEAD, 84), fill=INK)
    d.text((60, 170), 'A bancada de São Paulo na Câmara, mesa por mesa.', font=font(F_TEXT, 38), fill=GOLD)
    return im


def page(dep):
    did = int(dep['id'])
    title = f"{dep['nome']} ({dep['partido']}-SP) no Plenário de bolso"
    desc = 'Presença, votos, projetos e gastos com dados oficiais da Câmara. Retrato de ' + dt(META['gerado']) + '.'
    e = html.escape
    return f'''<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<meta property="og:type" content="profile">
<meta property="og:site_name" content="Plenário de bolso">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{BASE}/d/{did}">
<meta property="og:image" content="{BASE}/og/{did}.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="pt_BR">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="{BASE}/d/{did}">
<meta http-equiv="refresh" content="0; url=/#d={did}">
<style>body{{background:#0f1f27;color:#f4efe2;font:18px Georgia,serif;padding:24px}}a{{color:#ffcc4d}}</style>
</head>
<body><p><a href="/#d={did}">Abrir a ficha de {e(dep['nome'])}</a></p></body>
</html>
'''


(out / 'd').mkdir(exist_ok=True)
(out / 'og').mkdir(exist_ok=True)
for dep in DATA['deps']:
    did = int(dep['id'])
    (out / 'd' / f'{did}.html').write_text(page(dep))
    card(dep).save(out / 'og' / f'{did}.png', optimize=True)
site_card().save(out / 'og' / 'site.png', optimize=True)
print('ok', len(DATA['deps']), 'páginas')
