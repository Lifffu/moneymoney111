#!/usr/bin/env python3
"""
6 只装整盒（飞机盒）印刷稿：按 make_dieline_6pack.py 的刀版，把每一面的设计排进去
用法：python3 packaging/make_6pack_art.py <字体目录> <qr.svg>
  → packaging/6pack_art.html（只有设计 + 3 mm 出血）
  → packaging/6pack_art_dieline.html（设计 + 刀线叠在上面，给盒厂对位）
  → packaging/6pack_mockup.html（成盒效果图）
  再用 render_6pack.js 导出 PDF / PNG

和单盒背面同一套视觉：奶黄底、粉色 budoudou 字标（深蓝错位影）、真实玩偶抠图、深蓝波浪带 + 隐藏款剪影。
折好以后每一面的朝向（展开图是外面朝上看）：
  盖面、正面外板：转 180°；背面、底面、正面内翻板：不转；
  展开图左边的侧板（= 盒子右侧）：-90°；右边的侧板（= 盒子左侧）：90°；内翻板反过来。
"""
import base64, html, os, re, runpy, sys

FONT_DIR, QR_SVG = sys.argv[1], sys.argv[2]
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

INFO = {   # 和单盒背面一致；没确定的保留 None，会印成粉色「[à confirmer]」
    'neq': '2282789629', 'email': 'contact@budoudou.ca', 'age': '3', 'batch': 'S1',
}

# ---------- 刀版几何（直接跑刀版脚本，拿到所有坐标） ----------
DIE_SVG = os.path.join(HERE, 'Budoudou-6Pack-Mailer-Dieline-423x363x83-v2.svg')
sys.argv = ['make_dieline_6pack.py', '423', '363', '83', '1.5', DIE_SVG]
G = runpy.run_path(os.path.join(HERE, 'make_dieline_6pack.py'))
L, W, H, t, tt = G['L'], G['W'], G['H'], G['t'], G['tt']
x0, y0, xl, xr, yH, yLf, yb, xiL, xiR = (G[k] for k in ('x0', 'y0', 'xl', 'xr', 'yH', 'yLf', 'yb', 'xiL', 'xiR'))
PW, PH = G['PW'], G['PH']
outline_d = re.search(r'<path d="(M[^"]+Z)" fill="none" stroke="#e03a4a" stroke-width="0.5"', open(DIE_SVG).read()).group(1)
die_inner = re.sub(r'^<svg[^>]*>|</svg>$', '', open(DIE_SVG).read())


def data_uri(path, mime):
    with open(path, 'rb') as f:
        return 'data:%s;base64,%s' % (mime, base64.b64encode(f.read()).decode())


def font(name, file, weight):
    return "@font-face{font-family:'%s';font-weight:%d;src:url(%s) format('woff2')}" % (
        name, weight, data_uri(os.path.join(FONT_DIR, file), 'font/woff2'))


def todo(val, fr=True):
    return html.escape(str(val)) if val else '<span class="todo">[%s]</span>' % ('à confirmer' if fr else 'to confirm')


fonts = ''.join([
    font('Baloo', 'fontsource-baloo-2-5.3.0/files/baloo-2-latin-800-normal.woff2', 800),
    font('Baloo', 'fontsource-baloo-2-5.3.0/files/baloo-2-latin-700-normal.woff2', 700),
    font('Nunito', 'fontsource-nunito-5.3.0/files/nunito-latin-600-normal.woff2', 600),
    font('Nunito', 'fontsource-nunito-5.3.0/files/nunito-latin-800-normal.woff2', 800),
    font('Nunito', 'fontsource-nunito-5.3.0/files/nunito-latin-900-normal.woff2', 900),
])

REGULARS = [('dog', 'Truffe Blanche'), ('panda', 'Sésame'), ('siamese', 'Moka'), ('husky', 'Earl Grey'),
            ('otter', 'Latté'), ('fox', 'Érable'), ('penguin', 'Espresso'), ('teddy', 'Cacao'),
            ('redpanda', 'Cannelle'), ('elephant', 'Bleuet'), ('piggy', 'Fraise'), ('duck', 'Citron'),
            ('bunny', 'Pêche'), ('monkey', 'Caramel')]
SEC = [('secret_lamb_white', '1/68', True), ('secret_calico', '1/34', False), ('secret_bunny_pink', '1/34', False)]
IMG = {i: data_uri(os.path.join(ROOT, 'images', i + '.webp'), 'image/webp') for i, _ in REGULARS}
IMG.update({f: data_uri(os.path.join(ROOT, 'images', f + '.webp'), 'image/webp') for f, _, _ in SEC})
STAR = '<svg viewBox="0 0 24 24"><path d="M12 3c.6 4.3 2.3 6.4 7 7.2-4.7.9-6.4 2.9-7 7.8-.7-4.9-2.4-6.9-7-7.8 4.6-.8 6.4-2.9 7-7.2z"/></svg>'
SQUIG = '<svg viewBox="0 0 60 10"><path d="M2 6c6-6 10 4 16-1s10 4 16-1 10 4 16-1 6 2 8 0" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'
ARROW = '<svg viewBox="0 0 30 12"><path d="M2 7c8-5 16-5 24-1M21 2l5 4-6 3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
WARN = '<svg viewBox="0 0 24 22"><path d="M12 2 23 21H1z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 9v5M12 17v.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'
qr = open(QR_SVG).read()

import random
rnd = random.Random(11)


def doodle(x, y, w, h, svg=STAR, color='#ec4f7c', rot=0):
    return f'<div class="doodle" style="left:{x}mm;top:{y}mm;width:{w}mm;height:{h}mm;color:{color};transform:rotate({rot}deg)">{svg}</div>'


def secrets(cls=''):
    return ''.join('<figure class="%s"><img src="%s"><b>?</b><figcaption>%s</figcaption></figure>' % (
        'big' if big else '', IMG[f], ('★ ' if big else '') + o) for f, o, big in SEC)


# ================= 各面的内容（都按「这一面立起来、正着看」来排） =================
# 盖面 LID：429 × 366 —— 3 × 2 六张卡，像盒子里的 6 只；第 6 张是隐藏款
COLORS = {'dog': '#cfe1f7', 'panda': '#e0dcf6', 'fox': '#f8d9c4', 'duck': '#fbefb8', 'piggy': '#f9d7dc', 'monkey': '#f0e0cc'}
def lid_html():
    picks = [('dog', 'Truffe Blanche', -2.5), ('fox', 'Érable', 1.8), ('panda', 'Sésame', -1.2), ('duck', 'Citron', 2.2), ('piggy', 'Fraise', -1.8)]
    cards = ''.join(f'<div class="card" style="--bg:{COLORS[i]};--r:{r}deg"><img src="{IMG[i]}"><span>{html.escape(n)}</span></div>' for i, n, r in picks)
    cards += (f'<div class="card sec" style="--r:1.5deg"><img src="{IMG["secret_lamb_white"]}"><b>?</b>'
              f'<span>+ 3 secrètes<em>3 secret editions</em></span></div>')
    return f'''
  <div class="lid-top">
    <div class="logo xl">budoudou<sup class="tm">™</sup></div>
    <div class="series big">COFFRET DE 6<br>BOX OF 6<br><span>SÉRIE 1 · SERIES 1</span></div>
  </div>
  {doodle(180, 18, 9, 9)}{doodle(198, 32, 5, 5, color='#1f2a48')}{doodle(16, 74, 28, 5, SQUIG)}{doodle(404, 76, 8, 8)}
  <div class="cards">{cards}</div>
  <div class="band lidband">
    <div class="lab"><b>Six boîtes. Six surprises.</b><p>Six boxes. Six surprises.</p></div>
    <div class="lab-r"><b>17 modèles · dont 3 secrètes</b><p>17 designs · 3 secret editions</p></div>
  </div>'''


# 正面外板 FRONT：423 × 83（上沿中间有手指缺口，留空）
def front_html():
    return f'''
  <div class="logo md onnavy">budoudou<sup class="tm">™</sup></div>
  <div class="front-txt"><b>6 peluches surprises</b><span>6 mystery plushies</span></div>
  <div class="front-r"><b>17 modèles · dont 3 secrètes</b><span>17 designs · 3 secret editions</span></div>
  {doodle(150, 52, 6, 6, color='#ffd84d')}{doodle(272, 20, 4, 4, color='#ff7aa2')}'''


# 背面 BACK：423 × 83（法规文字，法语在左、英语在右，字号一样）
def back_html():
    e = todo(INFO['email'])
    return f'''
  <div class="finecard">
    <div>
      <p><strong>Contenu :</strong> 6 boîtes-surprises (6 unités). Chaque boîte contient 1 peluche au hasard parmi 17 modèles, dont 3 secrètes. Probabilités approximatives par boîte : grand secret 1/68, chaque secret 1/34. Les modèles ne peuvent pas être choisis.</p>
      <p class="w">{WARN}<span><strong>MISE EN GARDE :</strong> Retirer tous les emballages avant de donner à un enfant. Garder les sachets hors de la portée des bébés et des enfants afin d'éviter tout risque d'étouffement.</span></p>
      <p>Budoudou™ est une marque de commerce de Peluches Budoudou.<br><strong>Distribué par :</strong> Peluches Budoudou, Montréal (Québec) Canada · NEQ {todo(INFO['neq'])} · {e}<br><strong>Fabriqué en Chine.</strong> Lot {INFO['batch']} · Boîte recyclable</p>
    </div>
    <div>
      <p><strong>Contents:</strong> 6 blind boxes (6 units). Each box holds 1 random plush out of 17 designs, including 3 secret editions. Approximate odds per box: big secret 1/68, each secret 1/34. Designs cannot be chosen.</p>
      <p class="w">{WARN}<span><strong>WARNING:</strong> Remove all packaging before giving to a child. Keep the bags away from babies and children to avoid danger of suffocation.</span></p>
      <p>Budoudou™ is a trademark of Peluches Budoudou.<br><strong>Distributed by:</strong> Peluches Budoudou, Montréal (Québec) Canada<br><strong>Made in China.</strong> Batch {INFO['batch']} · Recyclable box</p>
    </div>
    <div class="qr"><div>{qr}</div>budoudou.ca<br><span class="age">{INFO['age']}+</span></div>
  </div>'''


# 盒子右侧（展开图左边）：363 × 83 —— 全阵容
def side_lineup_html():
    figs = ''.join('<figure style="--r:%.1fdeg"><img src="%s"></figure>' % (rnd.uniform(-8, 8), IMG[i]) for i, _ in REGULARS)
    figs += ''.join('<figure class="sil" style="--r:%.1fdeg"><img src="%s"><b>?</b></figure>' % (rnd.uniform(-6, 6), IMG[f]) for f, _, _ in SEC)
    return f'''
  <div class="side-h"><b>Collectionne les 17</b><span>Collect all 17</span></div>
  {doodle(330, 9, 6, 6)}{doodle(312, 13, 3.5, 3.5, color='#1f2a48')}
  <div class="strip">{figs}</div>'''


# 盒子左侧（展开图右边）：363 × 83 —— 怎么玩
def side_how_html():
    return f'''
  <div class="how-big"><b>Ouvre.</b><b>Touche la carte.</b><b>Elle rejoint ta collection.</b></div>
  <div class="how-sub">Open · Tap the card · It joins your collection — <u>budoudou.ca</u></div>
  {doodle(8, 8, 5, 5, color='#ffd84d')}{doodle(342, 62, 7, 7, color='#ff7aa2')}{doodle(300, 10, 26, 4.5, SQUIG, color='#ffd84d')}'''


# 打开盒子以后看到的内侧（内翻板）
def inner_html(n):
    words = ['Bonne chance !', 'Good luck!'] * n
    return '<div class="inner-txt">' + ''.join(f'<span>{w}</span><i>{STAR}</i>' for w in words) + '</div>'


# 底面（盒底外面）：423 × 363
def base_html():
    return '''
  <div class="base-c"><div class="logo lg">budoudou<sup class="tm">™</sup></div>
  <p>Peluches surprises · Mystery plush · Série 1</p><p class="s">Boîte recyclable · Recyclable box · budoudou.ca</p></div>'''


# ================= 拼到展开图上 =================
def panel(x, y, w, h, rot, inner, cls, bleed=0):
    """(x, y, w, h)：展开图上这一面的位置；rot：这一面的内容要转多少度；bleed：往外多铺的底色"""
    nw, nh = (h, w) if rot in (90, -90) else (w, h)
    return (f'<div class="pnl {cls}" style="left:{x - bleed}mm;top:{y - bleed}mm;width:{w + 2*bleed}mm;height:{h + 2*bleed}mm">'
            f'<div class="nat" style="left:{(w - nw)/2 + bleed}mm;top:{(h - nh)/2 + bleed}mm;width:{nw}mm;height:{nh}mm;transform:rotate({rot}deg)">{inner}</div></div>')


lid = (xl, yLf, xr - xl, yH - yLf)
front = (x0, y0 + W, L, H)
back = (x0, yH, L, H)
base = (x0, y0, L, W)
sideR = (x0 - H, y0, H, W)          # 展开图左边 = 盒子右侧
sideL = (x0 + L, y0, H, W)          # 展开图右边 = 盒子左侧
innerF = (x0 + tt, y0 + W + H, L - 2 * tt, yb - (y0 + W + H))
innerR = (xiL, y0 + tt, x0 - H - xiL, W - 2 * tt)
innerL = (x0 + L + H, y0 + tt, xiR - (x0 + L + H), W - 2 * tt)

flat = ''.join([
    panel(*innerF, 0, inner_html(5), 'pink', 2),
    panel(*innerR, 90, inner_html(4), 'pink', 2),
    panel(*innerL, -90, inner_html(4), 'pink', 2),
    panel(*base, 0, base_html(), 'cream'),
    panel(*back, 0, back_html(), 'cream'),
    panel(*lid, 180, lid_html(), 'cream'),
    panel(*front, 180, front_html(), 'navy', 2),
    panel(*sideR, -90, side_lineup_html(), 'cream'),
    panel(*sideL, 90, side_how_html(), 'navy', 2),
])

CSS = f'''{fonts}
* {{ box-sizing: border-box; margin: 0; padding: 0; }}
body {{ font-family: 'Nunito', sans-serif; font-weight: 600; color: #1f2a48; -webkit-print-color-adjust: exact; print-color-adjust: exact; }}
.pnl {{ position: absolute; overflow: hidden; }}
.nat {{ position: absolute; transform-origin: center; overflow: hidden; }}
.cream {{ background: #ffe680; }} .navy {{ background: #1f2a48; color: #fff; }} .pink {{ background: #ffd3df; }}
.doodle {{ position: absolute; }} .doodle svg {{ width: 100%; height: 100%; display: block; fill: currentColor; }}
.logo .tm {{ font-size: .32em; vertical-align: super; line-height: 0; margin-left: .2em; text-shadow: none; }}
.logo {{ font-family: 'Baloo'; font-weight: 800; line-height: .8; color: #ec4f7c; display: inline-block; transform: rotate(-3deg); transform-origin: left; }}
.logo.xl {{ font-size: 118pt; text-shadow: 2.2mm 2.2mm 0 #1f2a48; }}
.logo.lg {{ font-size: 70pt; text-shadow: 1.4mm 1.4mm 0 #1f2a48; }}
.logo.md {{ font-size: 44pt; text-shadow: 1mm 1mm 0 #1f2a48; }}
.logo.onnavy {{ text-shadow: 1mm 1mm 0 #ffd84d; position: absolute; left: 14mm; top: 26mm; }}
.series {{ text-align: right; font-family: 'Baloo'; font-weight: 800; line-height: 1.05; letter-spacing: .03em; }}
.series.big {{ font-size: 30pt; }}
.series span {{ display: inline-block; background: #1f2a48; color: #ffe680; padding: 1.4mm 4.5mm .6mm; border-radius: 2.4mm; transform: rotate(2deg); font-size: 17pt; margin-top: 3mm; }}
.lid-top {{ position: absolute; left: 20mm; right: 20mm; top: 20mm; display: flex; justify-content: space-between; align-items: flex-start; }}
.pile {{ position: absolute; left: 12mm; right: 12mm; top: 78mm; }}
.prow {{ display: flex; justify-content: center; gap: 1mm; }}
.prow.p1 {{ margin-top: -2mm; padding-left: 26mm; padding-right: 0; }}
.prow figure {{ width: 54mm; text-align: center; transform: translateY(var(--dy)) rotate(var(--r)); }}
.prow img {{ width: 100%; height: 48mm; object-fit: contain; filter: drop-shadow(0 1.4mm 0 rgba(31,42,72,.18)); }}
.prow figcaption {{ font-family: 'Baloo'; font-weight: 700; font-size: 13pt; line-height: 1; margin-top: .5mm; transform: rotate(calc(var(--r) * -1)); }}
.band {{ position: absolute; left: 0; right: 0; background: #1f2a48; color: #fff; }}
.band::before {{ content: ""; position: absolute; left: 0; right: 0; top: -5mm; height: 5.2mm;
  background: radial-gradient(circle at 5mm 5.2mm, #1f2a48 5mm, transparent 5.2mm) 0 0 / 10mm 5.2mm repeat-x; }}
.lidband {{ bottom: 0; height: 52mm; }}
.cards {{ position: absolute; left: 16mm; right: 16mm; top: 84mm; display: grid; grid-template-columns: repeat(3, 1fr); grid-auto-rows: 104mm; gap: 11mm 12mm; }}
.lid-top + .doodle {{ }}
.card {{ position: relative; background: var(--bg); border-radius: 9mm; transform: rotate(var(--r)); box-shadow: 0 2mm 0 rgba(31,42,72,.14); }}
.card img {{ position: absolute; left: 50%; top: 6mm; width: 92mm; height: 80mm; margin-left: -46mm; object-fit: contain; filter: drop-shadow(0 1.2mm 0 rgba(31,42,72,.16)); }}
.card span {{ position: absolute; left: 0; right: 0; bottom: 6mm; text-align: center; font-family: 'Baloo'; font-weight: 800; font-size: 19pt; line-height: 1; }}
.card.sec {{ background: #1f2a48; color: #ffd84d; }}
.card.sec img {{ filter: brightness(0) invert(1) opacity(.2); }}
.card.sec b {{ position: absolute; left: 0; right: 0; top: 20mm; text-align: center; font-family: 'Baloo'; font-weight: 800; font-size: 80pt; line-height: 1; color: #ffd84d; }}
.card.sec span {{ bottom: 5mm; }} .card.sec em {{ display: block; font-family: 'Nunito'; font-style: normal; font-weight: 600; font-size: 11pt; color: #fff; opacity: .7; margin-top: 1.5mm; }}
.lab-r {{ position: absolute; right: 20mm; top: 15mm; text-align: right; }}
.lab-r b {{ display: block; font-family: 'Baloo'; font-weight: 800; font-size: 18pt; line-height: 1; }}
.lab-r p {{ font-size: 12pt; opacity: .65; margin-top: 2mm; }}
.band .lab {{ position: absolute; left: 20mm; top: 11mm; width: 230mm; }}
.band .lab b {{ display: block; font-family: 'Baloo'; font-weight: 800; color: #ffd84d; font-size: 34pt; line-height: .95; transform: rotate(-1.5deg); transform-origin: left; }}
.band .lab p {{ font-size: 13pt; line-height: 1.35; margin-top: 3mm; opacity: .7; }}
.band .lab p i {{ font-style: normal; opacity: .65; }}
.secs {{ position: absolute; right: 16mm; top: 5mm; display: flex; gap: 3mm; }}
.secs figure {{ width: 54mm; position: relative; text-align: center; }}
.secs figure:nth-child(1) {{ transform: rotate(-5deg); }} .secs figure:nth-child(2) {{ transform: rotate(4deg) translateY(4mm); }} .secs figure:nth-child(3) {{ transform: rotate(-2deg); }}
.secs img {{ width: 100%; height: 54mm; object-fit: contain; filter: brightness(0) invert(1) opacity(.16); }}
.secs .big img {{ filter: brightness(0) invert(1) opacity(.24); }}
.secs b {{ position: absolute; left: 0; right: 0; top: 12mm; font-family: 'Baloo'; font-weight: 800; font-size: 44pt; line-height: 1; color: #ffd84d; }}
.secs figcaption {{ font-family: 'Baloo'; font-weight: 700; font-size: 15pt; color: #ffd84d; }}
.front-txt {{ position: absolute; left: 132mm; top: 24mm; }}
.front-txt b {{ display: block; font-family: 'Baloo'; font-weight: 800; font-size: 26pt; line-height: 1; color: #ffd84d; }}
.front-txt span, .front-r span {{ display: block; font-size: 13pt; opacity: .7; margin-top: 1.5mm; }}
.front-r {{ position: absolute; right: 16mm; top: 30mm; text-align: right; }}
.front-r b {{ display: block; font-family: 'Baloo'; font-weight: 800; font-size: 16pt; line-height: 1; }}
.finecard {{ position: absolute; left: 6mm; right: 6mm; top: 6mm; bottom: 6mm; background: #fff; border-radius: 4mm; padding: 5mm 7mm;
  display: grid; grid-template-columns: 1fr 1fr 34mm; gap: 8mm; font-size: 9.6pt; line-height: 1.36; align-content: center; }}
.finecard strong {{ font-weight: 900; }} .finecard p + p {{ margin-top: 1.4mm; }}
.finecard .w {{ display: flex; gap: 1.5mm; align-items: flex-start; }} .finecard .w svg {{ width: 5mm; height: 4.6mm; flex: none; margin-top: .3mm; }}
.finecard .qr {{ text-align: center; font-weight: 900; font-size: 8pt; line-height: 1.25; }}
.finecard .qr div {{ width: 30mm; height: 30mm; margin: 0 auto 1mm; }} .finecard .qr svg {{ width: 100%; height: 100%; display: block; }}
.age {{ display: inline-block; border: .5mm solid #1f2a48; border-radius: 1.4mm; padding: .2mm 1.6mm; font-weight: 900; font-size: 9pt; margin-top: 1.4mm; }}
.todo {{ background: #ff7aa2; color: #fff; border-radius: .8mm; padding: 0 .8mm; font-weight: 900; }}
.side-h {{ position: absolute; left: 14mm; top: 8mm; }}
.side-h b {{ font-family: 'Baloo'; font-weight: 800; font-size: 22pt; line-height: 1; display: inline-block; transform: rotate(-2deg); }}
.side-h span {{ font-size: 12pt; opacity: .7; margin-left: 3mm; }}
.strip {{ position: absolute; left: 8mm; right: 8mm; top: 27mm; display: flex; justify-content: space-between; }}
.strip figure {{ width: 20mm; position: relative; transform: rotate(var(--r)); }}
.strip img {{ width: 100%; height: 46mm; object-fit: contain; filter: drop-shadow(0 .8mm 0 rgba(31,42,72,.18)); }}
.strip .sil img {{ filter: brightness(0) opacity(.22); }}
.strip .sil {{ opacity: .9; }}
.strip .sil b {{ position: absolute; left: 0; right: 0; top: 13mm; text-align: center; font-family: 'Baloo'; font-weight: 800; font-size: 26pt; color: #ec4f7c; }}
.how-big {{ position: absolute; left: 18mm; top: 18mm; display: flex; gap: 9mm; align-items: baseline; }}
.how-big b {{ font-family: 'Baloo'; font-weight: 800; font-size: 25pt; line-height: 1; color: #ffd84d; }}
.how-big b:nth-child(2) {{ color: #fff; }} .how-big b:nth-child(3) {{ color: #ff9fbd; }}
.how-sub {{ position: absolute; left: 18mm; top: 46mm; font-size: 13pt; opacity: .75; }}
.how-sub u {{ text-decoration: none; font-weight: 900; color: #ffd84d; opacity: 1; }}
.inner-txt {{ position: absolute; inset: 0; display: flex; flex-wrap: wrap; align-content: center; justify-content: center; gap: 3mm 6mm; padding: 6mm;
  background: radial-gradient(circle, rgba(255,255,255,.75) 1.4mm, transparent 1.6mm) 0 0 / 12mm 12mm; }}
.inner-txt span {{ font-family: 'Baloo'; font-weight: 800; font-size: 18pt; color: #ec4f7c; line-height: 1.4; }}
.inner-txt i {{ width: 5mm; height: 5mm; color: #1f2a48; display: inline-block; align-self: center; }} .inner-txt i svg {{ width: 100%; height: 100%; fill: currentColor; }}
.base-c {{ position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: 4mm; }}
.base-c p {{ font-family: 'Baloo'; font-weight: 700; font-size: 16pt; }} .base-c p.s {{ font-family: 'Nunito'; font-size: 10pt; opacity: .7; }}
'''

def page(with_die):
    die = f'<svg style="position:absolute;left:0;top:0;width:{PW}mm;height:{PH}mm" viewBox="0 0 {PW} {PH}">{die_inner.replace("<rect width", "<rect fill-opacity=\"0\" width", 1)}</svg>' if with_die else ''
    bleed = (f'<svg style="position:absolute;left:0;top:0;width:{PW}mm;height:{PH}mm" viewBox="0 0 {PW} {PH}">'
             f'<path d="{outline_d}" fill="#ffe680" stroke="#ffe680" stroke-width="6" stroke-linejoin="round"/></svg>')
    p = (f'<!DOCTYPE html><html><head><meta charset="utf-8"><style>{CSS}@page {{ size: {PW}mm {PH}mm; margin: 0; }}'
         f'html, body {{ width: {PW}mm; height: {PH}mm; position: relative; background: #fff; }}</style></head><body>'
         f'{bleed}{flat}{die}</body></html>')
    return re.sub(r' ([:?!])(?=[ <])', lambda m: ' ' + m.group(1), p)


open(os.path.join(HERE, '6pack_art.html'), 'w').write(page(False))
open(os.path.join(HERE, '6pack_art_dieline.html'), 'w').write(page(True))

# ---------- 成盒效果图（CSS 3D） ----------
LW, LD = lid[2], lid[3]
def face(w, h, inner, cls, tf):
    return (f'<div class="face {cls}" style="width:{w}mm;height:{h}mm;margin-left:-{w/2}mm;margin-top:-{h/2}mm;transform:{tf}">'
            f'<div class="nat" style="left:0;top:0;width:{w}mm;height:{h}mm">{inner}</div></div>')
mock = f'''<!DOCTYPE html><html><head><meta charset="utf-8"><style>{CSS}
html, body {{ width: 1600px; height: 1100px; background: #efe9df; overflow: hidden; }}
.scene {{ position: absolute; left: 50%; top: 56%; width: 0; height: 0; perspective: 4200px; }}
.box {{ position: absolute; left: 0; top: 0; transform-style: preserve-3d; transform: scale(.62) rotateX(-30deg) rotateY(-32deg); }}
.face {{ position: absolute; left: 0; top: 0; overflow: hidden; transform-origin: center; }}
.shadow {{ position: absolute; left: -700px; top: 150px; width: 1400px; height: 300px; background: radial-gradient(ellipse at center, rgba(60,40,20,.30), transparent 65%); filter: blur(10px); }}
</style></head><body><div class="scene"><div class="shadow"></div><div class="box">
{face(LW, LD, lid_html(), 'cream', f'rotateX(90deg) translateZ({H/2}mm)')}
{face(LW, H, front_html(), 'navy', f'translateZ({LD/2}mm)')}
{face(LD, H, side_lineup_html(), 'cream', f'rotateY(90deg) translateZ({LW/2}mm)')}
</div></div></body></html>'''
open(os.path.join(HERE, '6pack_mockup.html'), 'w').write(re.sub(r' ([:?!])(?=[ <])', lambda m: ' ' + m.group(1), mock))
print('wrote 6pack_art.html, 6pack_art_dieline.html, 6pack_mockup.html; page', PW, 'x', PH, 'mm')
