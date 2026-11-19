#!/usr/bin/env python3
"""
盲盒背面（140 × 180 mm，四边各 3 mm 出血）—— 法语在上，英语在下，字号一样
用法：python3 packaging/make_back_panel.py <字体目录> <qr.svg>
   → 生成 packaging/back_panel.html，再用 render_back_panel.js 导出 PDF / PNG

★ 改下面 INFO 里的内容就行。还没确定的保留 None，会印成粉色的「[à confirmer]」提醒你
"""
import base64, html, json, os, sys

INFO = {
    'neq': '2282789629',              # 2026-11-18 注册（Registraire des entreprises）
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

# ---------- 阵容：抠图直接摆，歪一点、错落一点，像真盲盒背面 ----------
import random
rnd = random.Random(7)
ROWS = [REGULARS[0:5], REGULARS[5:10], REGULARS[10:14]]
def doll(i, n, k):
    rot = rnd.uniform(-6, 6); dy = rnd.uniform(-1, 1)
    return ('<figure class="d" style="--r:%.1fdeg;--dy:%.1fmm"><img src="%s"><figcaption>%s</figcaption></figure>' % (
        rot, dy, data_uri(os.path.join(ROOT, 'images', i + '.webp'), 'image/webp'), html.escape(n)))
lineup = ''.join('<div class="row r%d">%s</div>' % (k, ''.join(doll(i, n, k) for i, n in row)) for k, row in enumerate(ROWS))
SEC = [('secret_lamb_white', '1/68', True), ('secret_calico', '1/34', False), ('secret_bunny_pink', '1/34', False)]
secrets = ''.join('<figure class="s%s"><img src="%s"><b>?</b><figcaption>%s</figcaption></figure>' % (
    ' big' if big else '', data_uri(os.path.join(ROOT, 'images', f + '.webp'), 'image/webp'), o) for f, o, big in SEC)
STAR = '<svg viewBox="0 0 24 24"><path d="M12 3c.6 4.3 2.3 6.4 7 7.2-4.7.9-6.4 2.9-7 7.8-.7-4.9-2.4-6.9-7-7.8 4.6-.8 6.4-2.9 7-7.2z"/></svg>'
SQUIG = '<svg viewBox="0 0 60 10"><path d="M2 6c6-6 10 4 16-1s10 4 16-1 10 4 16-1 6 2 8 0" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'
ARROW = '<svg viewBox="0 0 30 12"><path d="M2 7c8-5 16-5 24-1M21 2l5 4-6 3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
WARN = '<svg viewBox="0 0 24 22"><path d="M12 2 23 21H1z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 9v5M12 17v.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'

with open(QR_SVG) as f:
    qr = f.read()

mat_fr = html.escape(INFO['materials_fr']) + ('' if INFO['materials_confirmed'] else ' ' + todo(None))
mat_en = html.escape(INFO['materials_en']) + ('' if INFO['materials_confirmed'] else ' ' + todo(None, False))
age = html.escape(INFO['age'])

page = f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>
{fonts}
@page {{ size: 146mm 186mm; margin: 0; }}
* {{ box-sizing: border-box; margin: 0; padding: 0; }}
html, body {{ width: 146mm; height: 186mm; }}
body {{ font-family: 'Nunito', sans-serif; font-weight: 600; color: #1f2a48; background: #ffe680; position: relative; overflow: hidden;
  -webkit-print-color-adjust: exact; print-color-adjust: exact; }}
.top {{ position: absolute; left: 8mm; right: 8mm; top: 8mm; display: flex; justify-content: space-between; align-items: flex-start; }}
.logo .tm {{ font-size: .32em; vertical-align: super; line-height: 0; margin-left: .2em; text-shadow: none; }}
.logo {{ font-family: 'Baloo'; font-weight: 800; font-size: 22pt; line-height: .8; color: #ec4f7c; text-shadow: .45mm .45mm 0 #1f2a48; transform: rotate(-3deg); transform-origin: left; }}
.series {{ text-align: right; font-family: 'Baloo'; font-weight: 800; font-size: 7.5pt; line-height: 1.1; letter-spacing: .03em; }}
.series span {{ display: inline-block; background: #1f2a48; color: #ffe680; padding: .5mm 1.8mm .2mm; border-radius: 1mm; transform: rotate(2deg); font-size: 6.5pt; margin-top: 1mm; }}
.lineup {{ position: absolute; left: 6mm; right: 6mm; top: 20mm; }}
.row {{ display: flex; justify-content: center; gap: .5mm; }}
.row + .row {{ margin-top: .2mm; }}
.row.r1 {{ padding-left: 9mm; }}
.d {{ width: 23.5mm; text-align: center; transform: translateY(var(--dy)) rotate(var(--r)); }}
.d img {{ width: 100%; height: 21.5mm; object-fit: contain; filter: drop-shadow(0 .7mm 0 rgba(31,42,72,.18)); }}
.d figcaption {{ font-family: 'Baloo'; font-weight: 700; font-size: 6.3pt; line-height: 1; margin-top: .3mm; transform: rotate(calc(var(--r) * -1)); }}
.doodle {{ position: absolute; color: #ec4f7c; }}
.doodle svg {{ width: 100%; height: 100%; display: block; fill: currentColor; }}
.secretband {{ position: absolute; left: 0; right: 0; top: 104mm; height: 31mm; background: #1f2a48; color: #fff; }}
.secretband::before {{ content: ""; position: absolute; left: 0; right: 0; top: -2.4mm; height: 2.6mm;
  background: radial-gradient(circle at 2.5mm 2.6mm, #1f2a48 2.5mm, transparent 2.6mm) 0 0 / 5mm 2.6mm repeat-x; }}
.secretband .lab {{ position: absolute; left: 8mm; top: 6mm; width: 52mm; }}
.secretband .lab b {{ display: block; font-family: 'Baloo'; font-weight: 800; color: #ffd84d; font-size: 13pt; line-height: 1; transform: rotate(-2deg); }}
.secretband .lab p {{ font-size: 6.4pt; line-height: 1.35; margin-top: 2mm; }}
.secretband .lab p i {{ font-style: normal; opacity: .65; }}
.secs {{ position: absolute; right: 7mm; top: 2.5mm; display: flex; gap: 1mm; }}
.secs figure {{ width: 21mm; position: relative; text-align: center; }}
.secs figure:nth-child(1) {{ transform: rotate(-5deg); }}
.secs figure:nth-child(2) {{ transform: rotate(4deg) translateY(1.5mm); }}
.secs figure:nth-child(3) {{ transform: rotate(-2deg); }}
.secs img {{ width: 100%; height: 21mm; object-fit: contain; filter: brightness(0) invert(1) opacity(.16); }}
.secs .big img {{ filter: brightness(0) invert(1) opacity(.24); }}
.secs .big figcaption::before {{ content: '★ '; }}
.secs b {{ position: absolute; left: 0; right: 0; top: 4.5mm; font-family: 'Baloo'; font-weight: 800; font-size: 17pt; line-height: 1; color: #ffd84d; }}
.secs figcaption {{ font-family: 'Baloo'; font-weight: 700; font-size: 6.5pt; color: #ffd84d; }}
.how {{ position: absolute; left: 8mm; right: 8mm; top: 138.5mm; display: flex; align-items: center; justify-content: center; gap: 1.5mm; font-family: 'Baloo'; font-weight: 700; font-size: 7pt; line-height: 1.05; text-align: center; }}
.how em {{ display: block; font-family: 'Nunito'; font-style: normal; font-weight: 600; font-size: 5.6pt; opacity: .7; }}
.how svg {{ width: 7mm; height: 3mm; color: #ec4f7c; flex: none; }}
.fine {{ position: absolute; left: 0; right: 0; bottom: 0; height: 37mm; background: #fff; padding: 3mm 8mm 0 8mm; display: grid; grid-template-columns: 1fr 1fr 17mm; gap: 3.5mm; font-size: 4.9pt; line-height: 1.38; }}
.fine strong {{ font-weight: 900; }}
.fine p + p {{ margin-top: .9mm; }}
.fine .w {{ display: flex; gap: 1mm; align-items: flex-start; }}
.fine .w svg {{ width: 3.2mm; height: 3mm; flex: none; margin-top: .2mm; }}
.fine .qr {{ text-align: center; font-weight: 800; font-size: 4.8pt; line-height: 1.2; }}
.fine .qr div {{ width: 17mm; height: 17mm; margin-bottom: .8mm; }}
.fine .qr svg {{ width: 100%; height: 100%; display: block; }}
.fine .age {{ display: inline-block; border: .35mm solid #1f2a48; border-radius: 1mm; padding: .2mm 1mm; font-weight: 900; font-size: 6pt; margin-top: 1.3mm; }}
.todo {{ background: #ff7aa2; color: #fff; border-radius: .6mm; padding: 0 .6mm; font-weight: 900; }}
</style></head><body>
  <div class="top">
    <div class="logo">budoudou<sup class="tm">™</sup></div>
    <div class="series">PELUCHE SURPRISE<br>MYSTERY PLUSH<br><span>SÉRIE 1 · SERIES 1</span></div>
  </div>
  <div class="doodle" style="left:46mm;top:9mm;width:4mm;height:4mm">{STAR}</div>
  <div class="doodle" style="left:58mm;top:14mm;width:2.4mm;height:2.4mm;color:#1f2a48">{STAR}</div>
  <div class="doodle" style="left:8mm;top:96mm;width:12mm;height:2mm">{SQUIG}</div>
  <div class="doodle" style="right:9mm;top:93mm;width:3.4mm;height:3.4mm">{STAR}</div>
  <div class="lineup">{lineup}</div>
  <div class="secretband">
    <div class="lab"><b>+ 3 secrètes</b><p>Elles se cachent dans certaines boîtes. Tu sauras laquelle en ouvrant.<br><i>3 secret editions hide in some boxes. You'll only know once it's open.</i></p></div>
    <div class="secs">{secrets}</div>
  </div>
  <div class="how">
    <div>Ouvre<em>Open</em></div>{ARROW}
    <div>Touche la carte<em>Tap the card</em></div>{ARROW}
    <div>Elle rejoint ta collection<em>It joins your collection</em></div>
  </div>
  <div class="fine">
    <div>
      <p><strong>Contenu :</strong> 1 peluche au hasard parmi 17 modèles, dont 3 secrètes. Probabilités approximatives : grand secret 1/68, chaque secret 1/34. Le modèle ne peut pas être choisi.</p>
      <p><strong>Taille :</strong> env. {todo(INFO['size_cm'])} cm. <strong>Matériaux :</strong> {mat_fr} <strong>Entretien :</strong> nettoyer en surface seulement.</p>
      <p class="w">{WARN}<span><strong>MISE EN GARDE :</strong> Retirer tous les emballages avant de donner à un enfant. Garder le sachet hors de la portée des bébés et des enfants afin d'éviter tout risque d'étouffement.</span></p>
      <p>Budoudou™ est une marque de commerce de Peluches Budoudou.<br><strong>Distribué par :</strong> Peluches Budoudou, Montréal (Québec) Canada · NEQ {todo(INFO['neq'])} · {todo(INFO['email'])}<br><strong>Fabriqué en Chine.</strong> Lot {html.escape(INFO['batch'])}</p>
    </div>
    <div>
      <p><strong>Contents:</strong> 1 random plush out of 17 designs, including 3 secret editions. Approximate odds: big secret 1/68, each secret 1/34. Design cannot be chosen.</p>
      <p><strong>Size:</strong> approx. {todo(INFO['size_cm'], False)} cm. <strong>Materials:</strong> {mat_en} <strong>Care:</strong> surface wash only.</p>
      <p class="w">{WARN}<span><strong>WARNING:</strong> Remove all packaging before giving to a child. Keep the bag away from babies and children to avoid danger of suffocation.</span></p>
      <p>Budoudou™ is a trademark of Peluches Budoudou.<br><strong>Distributed by:</strong> Peluches Budoudou, Montréal (Québec) Canada<br><strong>Made in China.</strong> Batch {html.escape(INFO['batch'])}</p>
    </div>
    <div class="qr"><div>{qr}</div>Fais le test<br>Take the quiz<br>budoudou.ca<br><span class="age">{age}+</span></div>
  </div>
</body></html>"""

import re
page = re.sub(r' ([:?])(?=[ <])', lambda m: '\u202f' + m.group(1), page)
out = os.path.join(ROOT, 'packaging', 'back_panel.html')
with open(out, 'w') as f:
    f.write(page)
print('wrote', out, 'todo items:', [k for k in ('neq', 'email', 'size_cm') if not INFO[k]] + ([] if INFO['materials_confirmed'] else ['materials']))
