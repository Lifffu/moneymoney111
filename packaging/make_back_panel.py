#!/usr/bin/env python3
"""
盲盒背面（140 × 180 mm，四边各 3 mm 出血）—— 法语在上，英语在下，字号一样
用法：python3 packaging/make_back_panel.py <字体目录> <qr.svg>
   → 生成 packaging/back_panel.html，再用 render_back_panel.js 导出 PDF / PNG

★ 改下面 INFO 里的内容就行。还没确定的保留 None，会印成粉色的「[à confirmer]」提醒你
"""
import base64, html, json, os, sys

INFO = {
    'neq': None,                      # 例如 '1234567890'
    'email': None,                    # 例如 'bonjour@budoudou.ca'
    'size_cm': None,                  # 例如 '20'（玩偶高度，厘米）
    'age': '3',                       # 适用年龄（看供应商检测报告再定）
    'materials_fr': 'Polyester. Rembourrage : fibres de polyester neuves.',
    'materials_en': 'Polyester. Filling: new polyester fibre.',
    'materials_confirmed': False,     # 和供应商确认材质后改成 True
    'batch': 'S1',
}

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT_DIR, QR_SVG = sys.argv[1], sys.argv[2]

REGULARS = [  # 顺序同网站
    ('dog', 'Truffe Blanche'), ('panda', 'Sésame'), ('siamese', 'Moka'), ('husky', 'Earl Grey'),
    ('otter', 'Latté'), ('fox', 'Érable'), ('penguin', 'Espresso'), ('teddy', 'Cacao'),
    ('redpanda', 'Cannelle'), ('elephant', 'Bleuet'), ('piggy', 'Fraise'), ('duck', 'Citron'),
    ('bunny', 'Pêche'), ('monkey', 'Caramel'),
]
COLORS = {'dog': '#cfe1f7', 'panda': '#e0dcf6', 'siamese': '#e8dccf', 'husky': '#dfe3ec', 'otter': '#f0dcc4',
          'fox': '#f8d9c4', 'penguin': '#dce4f2', 'teddy': '#eedccb', 'redpanda': '#f6d3c2', 'elephant': '#dbe2f0',
          'piggy': '#f9d7dc', 'duck': '#fbefb8', 'bunny': '#f8dcd6', 'monkey': '#f0e0cc'}


def data_uri(path, mime):
    with open(path, 'rb') as f:
        return 'data:%s;base64,%s' % (mime, base64.b64encode(f.read()).decode())


def font(name, file, weight):
    return "@font-face{font-family:'%s';font-weight:%d;src:url(%s) format('woff2')}" % (
        name, weight, data_uri(os.path.join(FONT_DIR, file), 'font/woff2'))


def todo(val, fr=True):
    if val:
        return html.escape(str(val))
    return '<span class="todo">[%s]</span>' % ('à confirmer' if fr else 'to confirm')


fonts = ''.join([
    font('Baloo', 'fontsource-baloo-2-5.3.0/files/baloo-2-latin-800-normal.woff2', 800),
    font('Baloo', 'fontsource-baloo-2-5.3.0/files/baloo-2-latin-700-normal.woff2', 700),
    font('Nunito', 'fontsource-nunito-5.3.0/files/nunito-latin-600-normal.woff2', 600),
    font('Nunito', 'fontsource-nunito-5.3.0/files/nunito-latin-800-normal.woff2', 800),
    font('Nunito', 'fontsource-nunito-5.3.0/files/nunito-latin-900-normal.woff2', 900),
])

tiles = ''.join(
    '<div class="tile"><div class="ph" style="background:%s"><img src="%s"></div><span>%s</span></div>' % (
        COLORS[i], data_uri(os.path.join(ROOT, 'images', i + '.webp'), 'image/webp'), html.escape(n))
    for i, n in REGULARS)
secret = lambda big, odds: '<div class="tile sec%s"><div class="ph"><b>?</b></div><span>%s</span></div>' % (
    ' big' if big else '', odds)
secrets = secret(True, '1/68') + secret(False, '1/34') + secret(False, '1/34')

with open(QR_SVG) as f:
    qr = f.read()

mat_fr = html.escape(INFO['materials_fr']) + ('' if INFO['materials_confirmed'] else ' ' + todo(None))
mat_en = html.escape(INFO['materials_en']) + ('' if INFO['materials_confirmed'] else ' ' + todo(None, False))
size_fr = 'env. %s cm' % todo(INFO['size_cm'])
size_en = 'approx. %s cm' % todo(INFO['size_cm'], False)
age = html.escape(INFO['age'])
contact = 'NEQ %s · %s' % (todo(INFO['neq']), todo(INFO['email']))

page = f'''<!DOCTYPE html><html><head><meta charset="utf-8"><style>
{fonts}
@page {{ size: 146mm 186mm; margin: 0; }}
* {{ box-sizing: border-box; margin: 0; padding: 0; }}
html, body {{ width: 146mm; height: 186mm; }}
body {{ font-family: 'Nunito', sans-serif; font-weight: 600; color: #1f2a48; background: #ffe680; position: relative; overflow: hidden;
  -webkit-print-color-adjust: exact; print-color-adjust: exact; }}
/* 安全区：裁切线内 5 mm */
.safe {{ position: absolute; left: 8mm; top: 8mm; width: 130mm; height: 170mm; display: flex; flex-direction: column; justify-content: space-between; }}
.safe > * {{ margin-top: 0 !important; }}
.head {{ display: flex; align-items: flex-end; justify-content: space-between; }}
.logo {{ font-family: 'Baloo'; font-weight: 800; font-size: 25pt; line-height: .8; color: #ec4f7c; text-shadow: .5mm .5mm 0 #ffd84d, .9mm .9mm 0 #1f2a48; letter-spacing: -.3pt; }}
.kind {{ text-align: right; font-family: 'Baloo'; font-weight: 700; font-size: 9pt; line-height: 1.15; }}
.kind i {{ font-style: normal; font-weight: 700; opacity: .75; }}
.card {{ background: #fff; border-radius: 4mm; padding: 3mm 3mm 2.4mm; margin-top: 3.2mm; }}
.grid {{ display: grid; grid-template-columns: repeat(7, 1fr); gap: 1.6mm 1.4mm; }}
.tile {{ text-align: center; }}
.tile .ph {{ aspect-ratio: 1; border-radius: 2.4mm; display: grid; place-items: center; overflow: hidden; }}
.tile img {{ width: 92%; height: 92%; object-fit: contain; }}
.tile span {{ display: block; font-size: 4.6pt; font-weight: 800; margin-top: .5mm; white-space: nowrap; }}
.secrow {{ display: flex; align-items: center; gap: 2mm; margin-top: 2.2mm; padding-top: 2.2mm; border-top: .3mm dashed #c9cfdd; }}
.secrow .label {{ flex: 1; font-size: 6.2pt; line-height: 1.35; font-weight: 800; }}
.secrow .label em {{ font-style: normal; font-weight: 600; opacity: .7; }}
.secs {{ display: flex; gap: 1.4mm; }}
.sec {{ width: 14mm; }}
.sec .ph {{ background: #1f2a48; }}
.sec .ph b {{ font-family: 'Baloo'; font-size: 15pt; color: #ffd84d; line-height: 1; }}
.sec.big .ph {{ box-shadow: inset 0 0 0 .6mm #ffc83d; }}
.how {{ display: grid; grid-template-columns: repeat(3, 1fr); gap: 2mm; margin-top: 3mm; }}
.step {{ background: #1f2a48; color: #fff; border-radius: 3mm; padding: 2mm 2.2mm; font-size: 5.8pt; line-height: 1.35; }}
.step b {{ display: block; font-family: 'Baloo'; color: #ffd84d; font-size: 9pt; line-height: 1; margin-bottom: .6mm; }}
.step em {{ font-style: normal; opacity: .72; display: block; margin-top: .5mm; }}
.info {{ margin-top: 3mm; display: grid; grid-template-columns: 1fr 22mm; gap: 3mm; }}
.txt {{ font-size: 5.9pt; line-height: 1.38; }}
.txt p + p {{ margin-top: 1.1mm; }}
.txt .en {{ margin-top: .3mm; }}
.txt strong {{ font-weight: 900; }}
.warn {{ margin-top: 2mm; border: .45mm solid #1f2a48; border-radius: 2.4mm; padding: 1.6mm 2mm; display: flex; gap: 2mm; align-items: center; background: #fff; }}
.age {{ flex: none; width: 11mm; height: 11mm; border-radius: 50%; background: #1f2a48; color: #fff; display: grid; place-items: center; font-family: 'Baloo'; font-size: 11pt; line-height: 1; }}
.age small {{ font-size: 5pt; font-family: 'Nunito'; font-weight: 800; display: block; margin-top: -.6mm; }}
.warn .txt {{ font-size: 5.6pt; }}
.side {{ display: flex; flex-direction: column; align-items: center; gap: 1.2mm; text-align: center; font-size: 5.2pt; font-weight: 800; line-height: 1.25; }}
.qr {{ width: 22mm; height: 22mm; background: #fff; border-radius: 2mm; padding: 1.2mm; }}
.qr svg {{ width: 100%; height: 100%; display: block; }}
.foot {{ margin-top: 2.4mm; padding-top: 2mm; border-top: .35mm solid rgba(31,42,72,.25); font-size: 5.6pt; line-height: 1.4; display: flex; justify-content: space-between; gap: 3mm; }}
.foot strong {{ font-weight: 900; }}
.todo {{ background: #ff7aa2; color: #fff; border-radius: .8mm; padding: 0 .8mm; font-weight: 900; }}
</style></head><body><div class="safe">
  <div class="head">
    <div class="logo">budoudou</div>
    <div class="kind">Peluche surprise<br><i>Mystery plush</i></div>
  </div>
  <div class="card">
    <div class="grid">{tiles}</div>
    <div class="secrow">
      <div class="label">+ 3 éditions secrètes. Laquelle est dans ta boîte ?<br><em>+ 3 secret editions. Which one is in your box?</em></div>
      <div class="secs">{secrets}</div>
    </div>
  </div>
  <div class="how">
    <div class="step"><b>1</b>Ouvre la boîte.<em>Open the box.</em></div>
    <div class="step"><b>2</b>Touche la carte avec ton téléphone, ou entre son code sur budoudou.ca.<em>Tap the card with your phone, or enter its code at budoudou.ca.</em></div>
    <div class="step"><b>3</b>Ta peluche rejoint ta collection en ligne.<em>Your plush joins your online collection.</em></div>
  </div>
  <div class="info">
    <div>
      <div class="txt">
        <p><strong>Contenu :</strong> 1 peluche choisie au hasard parmi 17 modèles, dont 3 éditions secrètes. Probabilités approximatives : grand secret 1/68, chaque secret 1/34. Le modèle ne peut pas être choisi.
          <span class="en" style="display:block"><strong>Contents:</strong> 1 plush picked at random from 17 designs, including 3 secret editions. Approximate odds: big secret 1/68, each secret 1/34. Design cannot be chosen.</span></p>
        <p><strong>Taille :</strong> {size_fr} · <strong>Matériaux :</strong> {mat_fr} <strong>Entretien :</strong> nettoyer en surface seulement.
          <span class="en" style="display:block"><strong>Size:</strong> {size_en} · <strong>Materials:</strong> {mat_en} <strong>Care:</strong> surface wash only.</span></p>
      </div>
      <div class="warn">
        <div class="age">{age}+<small>ans · yrs</small></div>
        <div class="txt"><strong>MISE EN GARDE :</strong> Retirer tous les emballages avant de donner à un enfant. Garder le sachet hors de la portée des bébés et des enfants afin d’éviter tout risque d’étouffement.<br>
          <strong>WARNING:</strong> Remove all packaging before giving to a child. Keep the bag away from babies and children to avoid danger of suffocation.</div>
      </div>
    </div>
    <div class="side"><div class="qr">{qr}</div>Fais le test<br>Take the quiz<br>budoudou.ca</div>
  </div>
  <div class="foot">
    <div><strong>Distribué par / Distributed by :</strong> Peluches Budoudou, Montréal (Québec) Canada<br>{contact}</div>
    <div style="text-align:right"><strong>Fabriqué en Chine</strong><br>Made in China · Lot {html.escape(INFO['batch'])}</div>
  </div>
</div></body></html>'''

import re
page = re.sub(r' ([:?])(?=[ <])', lambda m: '\u202f' + m.group(1), page)
out = os.path.join(ROOT, 'packaging', 'back_panel.html')
with open(out, 'w') as f:
    f.write(page)
print('wrote', out, 'todo items:', [k for k in ('neq', 'email', 'size_cm') if not INFO[k]] + ([] if INFO['materials_confirmed'] else ['materials']))
