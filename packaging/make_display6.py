#!/usr/bin/env python3
"""
6 只装展示盒（中盒）：托盘 + 翻盖头卡，一片成型
  · 合上：一个完整的盒子（盖子 + 前盖板 + 两侧三角翼把上面封住）
  · 卖的时候：拉出插舌，把盖子往后翻起来立住 → 盖子内面就是头卡（系列主图 + 代表款 + 全阵容）
    托盘前面矮（60 mm），6 个单盒立着放，正面朝前，一眼看到
用法：python3 packaging/make_display6.py <字体目录> <qr.svg>
  → Budoudou-Display6-Dieline-v1.svg      刀版（外面朝上看）
  → display6_outside.html / display6_inside.html   外面、里面两面的印刷稿（里面只印头卡）
  → display6_mock_closed.html / display6_mock_open.html   合上 / 展开效果图
  再用 render_display6.js 导出 PDF / PNG
"""
import base64, html, os, re, sys, random

FONT_DIR, QR_SVG = sys.argv[1], sys.argv[2]
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

# ---------- 尺寸（mm） ----------
BW, BD, BH = 140, 80, 180      # 单盒外尺寸（宽 × 厚 × 高）
t = 1.5                         # E 瓦楞
L = 3 * BW + 4                  # 内长 424：3 个并排，正面朝前
D = 2 * BD + 3                  # 内深 163：前后 2 排
Hb = BH + 3                     # 后墙高 183
hf = 60                         # 前墙高（矮，露出单盒正面）
Dl = D + 2 * t                  # 盖顶深
Hf = Hb - hf + t                # 前盖板高（合上时盖住前面上半截）
TKb, NB = 24, 13                # 插舌直边高、云朵波浪个数（翻起来以后是头卡的顶边）
RB = (L - 4) / (2 * NB)         # 波浪半径
GF = 24                         # 粘角片宽
INFO = {'neq': '2282789629', 'email': None, 'age': '3', 'batch': 'S1'}

M = 40
x0 = M + Hb + 4
y0 = M + 30 + TKb + RB + Hf + Dl + Hb
xl, xr = x0 - t, x0 + L + t
yHb = y0 - Hb                  # 后墙顶 = 盖子铰链
yA = yHb - Dl                  # 盖顶前沿 = 前盖板上沿
yF = yA - Hf                   # 前盖板下沿 = 插舌
yT = yF - TKb                  # 插舌直边顶（再往上是云朵波浪）
yFw = y0 + D + hf              # 前墙下沿
FLAT_W = L + 2 * Hb
FLAT_H = yFw - (yT - RB)
PW = int(x0 + L + Hb + M + 330)
PH = int(yFw + M + 40)

RED, BLUE, INK, SOFT, GOLD = '#e03a4a', '#2f7fd6', '#333', '#8a8a8a', '#b8913a'
o = []
def path(d, stroke=RED, fill='none', sw=0.5, dash=None):
    o.append(f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"' + (f' stroke-dasharray="{dash}"' if dash else '') + '/>')
def line(x1, y1, x2, y2, **k): path(f'M{x1:.2f},{y1:.2f} L{x2:.2f},{y2:.2f}', **k)
def crease(x1, y1, x2, y2): line(x1, y1, x2, y2, stroke=BLUE, dash='3 1.8', sw=0.4)
def text(x, y, s, size=4, color=INK, anchor='middle', weight='normal', rot=None):
    tr = f' transform="rotate({rot} {x:.2f} {y:.2f})"' if rot else ''
    o.append(f'<text x="{x:.2f}" y="{y:.2f}" font-size="{size}" fill="{color}" text-anchor="{anchor}" font-weight="{weight}"{tr}>{s}</text>')
def P(*pts): return ' '.join(f'L{x:.2f},{y:.2f}' for x, y in pts)

# 云朵插舌顶边：从左到右一串半圆
def cloud(xa, xb, y):
    s, n = '', NB
    w = (xb - xa) / n
    for i in range(n):
        s += f' A{w/2:.2f},{w/2:.2f} 0 0 1 {xa + (i + 1) * w:.2f},{y:.2f}'
    return s

xt1, xt2 = x0 + 2, x0 + L - 2
# ---------- 外轮廓（一圈全切，顺时针） ----------
d = (f'M{xt1:.2f},{yT:.2f}' + cloud(xt1, xt2, yT) + ' ' +
     P((xt2, yF), (xr, yF),
       (xr + D - 2, yA - 1), (xr, yA - 1), (xr, yA),                 # 右三角翼（合上时补满右侧上方的三角缺口）
       (xr, yHb), (x0 + L, yHb),
       (x0 + L + GF, yHb + 4), (x0 + L + GF, y0 - 4), (x0 + L, y0 - 1),   # 后墙右粘角片
       (x0 + L, y0), (x0 + L + Hb, y0), (x0 + L + hf, y0 + D), (x0 + L, y0 + D),   # 右侧墙（梯形：后高前矮）
       (x0 + L, y0 + D + 1), (x0 + L + GF, y0 + D + 4), (x0 + L + GF, yFw - 4), (x0 + L, yFw),   # 前墙右粘角片
       (x0 + L / 2 + 16, yFw)) +
     f' A16,16 0 0 1 {x0 + L/2 - 16:.2f},{yFw:.2f} ' +                # 前墙顶的手指缺口（合上时勾前盖板）
     P((x0, yFw), (x0 - GF, yFw - 4), (x0 - GF, y0 + D + 4), (x0, y0 + D + 1),
       (x0, y0 + D), (x0 - hf, y0 + D), (x0 - Hb, y0), (x0, y0),
       (x0, y0 - 1), (x0 - GF, y0 - 4), (x0 - GF, yHb + 4), (x0, yHb),
       (xl, yHb), (xl, yA), (xl, yA - 1), (xl - D + 2, yA - 1), (xl, yF), (xt1, yF)) + ' Z')
path(d)
OUTLINE = d

# ---------- 压线 ----------
crease(x0, y0, x0 + L, y0); crease(x0, y0 + D, x0 + L, y0 + D)        # 底 ↔ 后墙 / 前墙
crease(x0, y0, x0, y0 + D); crease(x0 + L, y0, x0 + L, y0 + D)        # 底 ↔ 侧墙
crease(x0, yHb, x0 + L, yHb)                                           # 后墙 ↔ 盖（铰链，可反复翻）
crease(x0, yHb + 4, x0, y0 - 4); crease(x0 + L, yHb + 4, x0 + L, y0 - 4)   # 后墙粘角
crease(x0, y0 + D + 4, x0, yFw - 4); crease(x0 + L, y0 + D + 4, x0 + L, yFw - 4)
crease(xl, yA, xr, yA)                                                 # 盖顶 ↔ 前盖板
crease(xl, yF, xl, yA - 1); crease(xr, yF, xr, yA - 1)                 # 三角翼
crease(xt1, yF, xt2, yF)                                               # 插舌
# 头卡竖起来的固定：后墙顶两个插缝 + 盖顶两侧插扣在说明里交给盒厂

mid = lambda a, b: (a + b) / 2
for (x, y), s, sz, col in [((x0 + L / 2, mid(yA, yHb)), '盖顶 · 展开后 = 头卡下半', 6, GOLD),
                          ((x0 + L / 2, mid(yF, yA)), '前盖板 · 展开后 = 头卡上半', 6, GOLD),
                          ((x0 + L / 2, yT - 4), '云朵插舌 · 展开后 = 头卡顶边', 4.5, INK),
                          ((x0 + L / 2, mid(yHb, y0)), '后墙 BACK', 6, INK),
                          ((x0 + L / 2, mid(y0, y0 + D)), '底面 BASE（6 个单盒立着放，3 × 2）', 6, INK),
                          ((x0 + L / 2, mid(y0 + D, yFw) - 4), '前墙 FRONT（矮 60 mm）', 5, INK)]:
    text(x, y, s, sz, col, weight='bold' if sz >= 6 else 'normal')
text(x0 - Hb * 0.45, y0 + D * 0.45, '右侧墙（梯形）', 4.5, rot=-90)
text(x0 + L + Hb * 0.45, y0 + D * 0.45, '左侧墙（梯形）', 4.5, rot=90)
text(xl - D * 0.3, yA - Hf * 0.25, '三角翼', 3.6, SOFT); text(xr + D * 0.3, yA - Hf * 0.25, '三角翼', 3.6, SOFT)
for xx in (x0 - GF / 2, x0 + L + GF / 2):
    text(xx, mid(yHb, y0), '粘', 3.6, SOFT); text(xx, mid(y0 + D, yFw), '粘', 3.6, SOFT)

def dim_h(x1, x2, y, s):
    line(x1, y, x2, y, stroke=INK, sw=0.2); line(x1, y - 2, x1, y + 2, stroke=INK, sw=0.2); line(x2, y - 2, x2, y + 2, stroke=INK, sw=0.2)
    text(mid(x1, x2), y - 1.5, s, 3.6)
def dim_v(x, y1, y2, s):
    line(x, y1, x, y2, stroke=INK, sw=0.2); line(x - 2, y1, x + 2, y1, stroke=INK, sw=0.2); line(x - 2, y2, x + 2, y2, stroke=INK, sw=0.2)
    text(x - 1.5, mid(y1, y2), s, 3.6, rot=-90)
dim_h(x0, x0 + L, y0 + 12, f'内长 {L:g}'); dim_v(x0 + 12, y0, y0 + D, f'内深 {D:g}')
dim_v(x0 + L - 12, yHb, y0, f'后墙 {Hb:g}'); dim_v(x0 + L - 12, y0 + D, yFw, f'前墙 {hf:g}')
dim_v(x0 + L - 12, yA, yHb, f'{Dl:g}'); dim_v(x0 + L - 12, yF, yA, f'{Hf:g}')
dim_h(x0 - Hb, x0 + L + Hb, yFw + 16, f'展开宽 {FLAT_W:.0f}')
dim_v(x0 + L + Hb + 14, yT - RB, yFw, f'展开高 {FLAT_H:.0f}')
text(M, M + 6, '外面朝上（OUTSIDE VIEW）· 左右按「站在正面看盒子」命名 · 里面只印头卡（盖顶 + 前盖板 + 插舌的内面）', 4, SOFT, anchor='start')

LX = x0 + L + Hb + 34; ly = M + 14
def note(s, size=4, color=INK, dy=7, weight='normal'):
    global ly; text(LX, ly, s, size, color, anchor='start', weight=weight); ly += dy
note('6 只装展示盒（中盒）· 翻盖头卡 · 刀版 v1', 9, dy=12, weight='bold')
note('Budoudou 盲盒 · 一盒 6 个单盒 · 合上运输，打开就是陈列架', 5, SOFT, 13)
for k, v in [('盒型', '托盘 + 翻盖（粘角托盘，一片成型）'),
             ('装法', f'6 个单盒（{BW} × {BD} × {BH}）立着放，正面朝前，3 列 × 2 排'),
             ('内腔', f'{L:g} × {D:g} mm，后墙 {Hb:g} mm，前墙 {hf:g} mm'),
             ('合上外尺寸（约）', f'{L + 2*t:.0f} × {D + 2*t:.0f} × {Hb + t:.0f} mm'),
             ('展开陈列高（约）', f'{Hb + Dl + Hf + TKb + RB:.0f} mm（后墙 + 头卡）'),
             ('展开尺寸', f'{FLAT_W:.0f} × {FLAT_H:.0f} mm'),
             ('纸材建议', 'E 瓦楞 1.5 mm，外裱 250 g 铜版纸；里面头卡区域也要印（双面印）'),
             ('状态', '结构参考稿，请盒厂按纸厚和机器出生产刀版')]:
    text(LX, ly, k, 4, SOFT, anchor='start'); text(LX + 44, ly, v, 4, anchor='start'); ly += 7.5
ly += 5; note('线型 LEGEND', 5, weight='bold', dy=8)
for col, dd, lb in [(RED, None, '全切 CUT（红色实线）'), (BLUE, '3 1.8', '压线 CREASE（蓝色虚线）')]:
    line(LX, ly - 1.5, LX + 18, ly - 1.5, stroke=col, dash=dd, sw=0.6); text(LX + 23, ly, lb, 4, anchor='start'); ly += 8
ly += 5; note('两种状态', 5, weight='bold', dy=8)
for s in ['【合上】后墙、两侧梯形墙、前墙立起，四个粘角片粘在侧墙内侧（盒厂糊好）。',
          '  放 6 个单盒 → 盖子盖下，前盖板挡住前面上半截，两侧三角翼向内折补满侧面缺口，',
          '  云朵插舌插进前墙里面。前墙顶有半圆指扣。',
          '【陈列】拉出插舌，把盖子向后翻 180° 立起来：盖顶 + 前盖板变成头卡，',
          '  内面印的主图朝前；三角翼折到头卡背后。托盘前面只有 60 mm，单盒正面全露出来。']:
    note(s, 3.8, dy=6.5)
ly += 5; note('给盒厂的说明', 5, weight='bold', dy=8)
for s in ['· 头卡立起来需要固定：请在后墙顶边加两个插缝、盖顶两侧加插扣，或头卡背后加支撑脚，',
          '  按你们常用的做法做；要能反复合上运输、再打开陈列。',
          '· 铰链（后墙 ↔ 盖顶）会反复折，压线做深一点或加反压线。',
          '· 里面只有头卡区域需要印刷（盖顶 + 前盖板 + 插舌的内面），其他地方保持原色。',
          '· 设计师排版时沿全切线外扩 3 mm 出血。',
          '· 法规：盒面要有法语，法语不得比其他语言小；外面写数量（6 件 / 6 units）和经销商。',
          '· 先打白样：装 6 个真盒子试合盖、试翻头卡，再定量产。']:
    note(s, 3.6, dy=6)
ry = PH - 30
line(LX, ry, LX + 100, ry, stroke=INK, sw=0.3)
for i in range(0, 101):
    hh = 4 if i % 10 == 0 else (2.5 if i % 5 == 0 else 1.5)
    line(LX + i, ry, LX + i, ry - hh, stroke=INK, sw=0.15)
    if i % 10 == 0: text(LX + i, ry + 5, str(i), 3)
text(LX, ry - 9, '100 mm 校验标尺：打印选「实际大小 / 100%」，量得 100 mm 才是 1:1。', 3.6, anchor='start')

DIE = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{PW}mm" height="{PH}mm" viewBox="0 0 {PW} {PH}" '
       f'font-family="WenQuanYi Zen Hei, Noto Sans CJK SC, PingFang SC, Microsoft YaHei, sans-serif">'
       f'<rect width="{PW}" height="{PH}" fill="#fff"/>' + ''.join(o) + '</svg>')
open(os.path.join(HERE, 'Budoudou-Display6-Dieline-v1.svg'), 'w', encoding='utf-8').write(DIE)
die_inner = re.sub(r'^<svg[^>]*>|</svg>$', '', DIE).replace('<rect width', '<rect fill-opacity="0" width', 1)

# =============================== 印刷稿 ===============================
def data_uri(p, mime):
    with open(p, 'rb') as f: return 'data:%s;base64,%s' % (mime, base64.b64encode(f.read()).decode())
def font(name, file, weight):
    return "@font-face{font-family:'%s';font-weight:%d;src:url(%s) format('woff2')}" % (name, weight, data_uri(os.path.join(FONT_DIR, file), 'font/woff2'))
def todo(v, fr=True): return html.escape(str(v)) if v else '<span class="todo">[%s]</span>' % ('à confirmer' if fr else 'to confirm')
fonts = ''.join([font('Baloo', 'fontsource-baloo-2-5.3.0/files/baloo-2-latin-800-normal.woff2', 800),
                 font('Baloo', 'fontsource-baloo-2-5.3.0/files/baloo-2-latin-700-normal.woff2', 700),
                 font('Nunito', 'fontsource-nunito-5.3.0/files/nunito-latin-600-normal.woff2', 600),
                 font('Nunito', 'fontsource-nunito-5.3.0/files/nunito-latin-800-normal.woff2', 800),
                 font('Nunito', 'fontsource-nunito-5.3.0/files/nunito-latin-900-normal.woff2', 900)])
REGULARS = [('dog', 'Truffe Blanche'), ('panda', 'Sésame'), ('siamese', 'Moka'), ('husky', 'Earl Grey'), ('otter', 'Latté'),
            ('fox', 'Érable'), ('penguin', 'Espresso'), ('teddy', 'Cacao'), ('redpanda', 'Cannelle'), ('elephant', 'Bleuet'),
            ('piggy', 'Fraise'), ('duck', 'Citron'), ('bunny', 'Pêche'), ('monkey', 'Caramel')]
SEC = [('secret_lamb_white', '1/68'), ('secret_calico', '1/34'), ('secret_bunny_pink', '1/34')]
IMG = {i: data_uri(os.path.join(ROOT, 'images', i + '.webp'), 'image/webp') for i, _ in REGULARS}
IMG.update({f: data_uri(os.path.join(ROOT, 'images', f + '.webp'), 'image/webp') for f, _ in SEC})
STAR = '<svg viewBox="0 0 24 24"><path d="M12 3c.6 4.3 2.3 6.4 7 7.2-4.7.9-6.4 2.9-7 7.8-.7-4.9-2.4-6.9-7-7.8 4.6-.8 6.4-2.9 7-7.2z"/></svg>'
SQUIG = '<svg viewBox="0 0 60 10"><path d="M2 6c6-6 10 4 16-1s10 4 16-1 10 4 16-1 6 2 8 0" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'
WARN = '<svg viewBox="0 0 24 22"><path d="M12 2 23 21H1z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 9v5M12 17v.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'
qr = open(QR_SVG).read()
rnd = random.Random(5)
def doodle(x, y, w, h, svg=STAR, color='#ec4f7c'):
    return f'<div class="doodle" style="left:{x}mm;top:{y}mm;width:{w}mm;height:{h}mm;color:{color}">{svg}</div>'

# 代表款（头卡上的大图）：白松露居中，枫糖、草莓在两边，再加一只隐藏款剪影
HEROES = [('fox', 'Érable', -6, 104), ('dog', 'Truffe Blanche', 0, 138), ('piggy', 'Fraise', 6, 104)]

# ---- 头卡（盖子内面）：自然尺寸 宽 L+2t × 高 Dl+Hf+TKb+RB，下边 = 铰链 ----
HW, HH = xr - xl, Dl + Hf + TKb + RB
def header_html():
    heroes = ''.join(f'<figure class="hero" style="--r:{r}deg;width:{w}mm"><img src="{IMG[i]}"><figcaption>{html.escape(n)}</figcaption></figure>' for i, n, r, w in HEROES)
    strip = ''.join(f'<figure style="--r:{rnd.uniform(-7, 7):.1f}deg"><img src="{IMG[i]}"></figure>' for i, _ in REGULARS)
    strip += ''.join(f'<figure class="sil"><img src="{IMG[f]}"><b>?</b></figure>' for f, _ in SEC)
    return f'''
  <div class="h-top"><div class="logo xl">budoudou</div><div class="pill">PELUCHES SURPRISES · MYSTERY PLUSH · SÉRIE 1</div></div>
  {doodle(52, 44, 9, 9)}{doodle(66, 58, 5, 5, color='#1f2a48')}{doodle(352, 50, 30, 5, SQUIG)}{doodle(372, 66, 7, 7)}
  <div class="heroes">{heroes}
    <figure class="hero-sec"><img src="{IMG['secret_lamb_white']}"><b>?</b><figcaption>★ 1/68</figcaption></figure></div>
  <div class="hband"><div class="hb-t"><b>17 modèles · dont 3 secrètes</b><span>17 designs · 3 secret editions</span></div>
    <div class="hstrip">{strip}</div></div>'''

# ---- 外面（合上时看到的） ----
def lid_out_html():      # 盖顶外面：自然 HW × Dl（下边 = 前面）
    return f'''<div class="lo"><div class="logo lg">budoudou</div><p>Coffret présentoir de 6 · Display box of 6</p></div>
  {doodle(30, 30, 8, 8)}{doodle(380, 120, 6, 6, color='#1f2a48')}{doodle(40, 130, 28, 5, SQUIG)}'''
def flap_out_html():     # 前盖板外面：自然 HW × Hf
    heroes = ''.join(f'<img src="{IMG[i]}" style="--r:{r}deg">' for i, _, r, _ in HEROES)
    return f'''<div class="fo-l"><b>6 peluches surprises</b><span>6 mystery plushies</span>
    <p>Ouvre le couvercle et redresse-le : la boîte devient un présentoir.<br><i>Flip the lid up and it becomes a display.</i></p></div>
  <div class="fo-r">{heroes}</div>{doodle(200, 14, 6, 6, color='#ffd84d')}'''
def front_out_html():    # 前墙外面：自然 L × hf（上沿中间是指扣）
    return '<div class="fw"><span>budoudou</span><b>17 modèles · dont 3 secrètes</b><i>17 designs · 3 secret editions</i></div>'
def back_out_html():     # 后墙外面：法规
    return f'''<div class="finecard"><div>
      <p><strong>Contenu :</strong> 6 boîtes-surprises (6 unités). Chaque boîte contient 1 peluche au hasard parmi 17 modèles, dont 3 secrètes. Probabilités approximatives par boîte : grand secret 1/68, chaque secret 1/34. Les modèles ne peuvent pas être choisis.</p>
      <p class="w">{WARN}<span><strong>MISE EN GARDE :</strong> Retirer tous les emballages avant de donner à un enfant. Garder les sachets hors de la portée des bébés et des enfants afin d'éviter tout risque d'étouffement.</span></p>
      <p><strong>Distribué par :</strong> Peluches Budoudou, Montréal (Québec) Canada · NEQ {todo(INFO['neq'])} · {todo(INFO['email'])}<br><strong>Fabriqué en Chine.</strong> Lot {INFO['batch']} · Boîte recyclable</p></div><div>
      <p><strong>Contents:</strong> 6 blind boxes (6 units). Each box holds 1 random plush out of 17 designs, including 3 secret editions. Approximate odds per box: big secret 1/68, each secret 1/34. Designs cannot be chosen.</p>
      <p class="w">{WARN}<span><strong>WARNING:</strong> Remove all packaging before giving to a child. Keep the bags away from babies and children to avoid danger of suffocation.</span></p>
      <p><strong>Distributed by:</strong> Peluches Budoudou, Montréal (Québec) Canada<br><strong>Made in China.</strong> Batch {INFO['batch']} · Recyclable box</p></div>
    <div class="qr"><div>{qr}</div>budoudou.ca<br><span class="age">{INFO['age']}+</span></div></div>'''
def side_out_html():     # 侧墙外面：自然 D × Hb。站在侧面看，左边是前面（只有 60 mm 高，上面是三角翼），所以字和玩偶都放在右边（后面，高的那一侧）
    figs = ''.join(f'<img src="{IMG[i]}">' for i in ('duck', 'panda', 'monkey'))
    return f'<div class="so"><div class="so-figs">{figs}</div><b>budoudou</b></div>'
def base_out_html():
    return '<div class="base-c"><div class="logo lg">budoudou</div><p>Peluches surprises · Mystery plush · Série 1</p><p class="s">Boîte recyclable · Recyclable box · budoudou.ca</p></div>'

CSS = f'''{fonts}
* {{ box-sizing: border-box; margin: 0; padding: 0; }}
body {{ font-family: 'Nunito', sans-serif; font-weight: 600; color: #1f2a48; -webkit-print-color-adjust: exact; print-color-adjust: exact; }}
.pnl {{ position: absolute; overflow: hidden; }} .nat {{ position: absolute; transform-origin: center; overflow: hidden; }}
.cream {{ background: #ffe680; }} .navy {{ background: #1f2a48; color: #fff; }}
.doodle {{ position: absolute; }} .doodle svg {{ width: 100%; height: 100%; display: block; fill: currentColor; }}
.logo {{ font-family: 'Baloo'; font-weight: 800; line-height: .8; color: #ec4f7c; display: inline-block; transform: rotate(-3deg); }}
.logo.xl {{ font-size: 120pt; text-shadow: 2.2mm 2.2mm 0 #1f2a48; }} .logo.lg {{ font-size: 76pt; text-shadow: 1.5mm 1.5mm 0 #1f2a48; }}
.h-top {{ position: absolute; left: 0; right: 0; top: 34mm; text-align: center; }}
.pill {{ display: inline-block; margin-top: 7mm; background: #1f2a48; color: #ffe680; font-family: 'Baloo'; font-weight: 800; font-size: 15pt; letter-spacing: .04em; padding: 1.6mm 6mm .8mm; border-radius: 3mm; transform: rotate(1.5deg); }}
.heroes {{ position: absolute; left: 0; right: 0; top: 108mm; height: 150mm; display: flex; justify-content: center; align-items: flex-end; gap: 2mm; }}
.hero {{ text-align: center; transform: rotate(var(--r)); }}
.hero img {{ width: 100%; height: auto; display: block; filter: drop-shadow(0 2mm 0 rgba(31,42,72,.18)); }}
.hero figcaption {{ font-family: 'Baloo'; font-weight: 800; font-size: 17pt; line-height: 1; margin-top: 1mm; transform: rotate(calc(var(--r) * -1)); }}
.hero-sec {{ position: absolute; right: 18mm; top: 6mm; width: 62mm; text-align: center; transform: rotate(8deg); }}
.hero-sec img {{ width: 100%; filter: brightness(0) opacity(.2); }}
.hero-sec b {{ position: absolute; left: 0; right: 0; top: 14mm; font-family: 'Baloo'; font-weight: 800; font-size: 54pt; line-height: 1; color: #ec4f7c; }}
.hero-sec figcaption {{ font-family: 'Baloo'; font-weight: 800; font-size: 15pt; }}
.hband {{ position: absolute; left: 0; right: 0; bottom: 0; height: 62mm; background: #1f2a48; color: #fff; }}
.hband::before {{ content: ""; position: absolute; left: 0; right: 0; top: -5mm; height: 5.2mm;
  background: radial-gradient(circle at 5mm 5.2mm, #1f2a48 5mm, transparent 5.2mm) 0 0 / 10mm 5.2mm repeat-x; }}
.hb-t {{ position: absolute; left: 0; right: 0; top: 6mm; text-align: center; }}
.hb-t b {{ font-family: 'Baloo'; font-weight: 800; font-size: 19pt; color: #ffd84d; }} .hb-t span {{ font-size: 12pt; opacity: .65; margin-left: 4mm; }}
.hstrip {{ position: absolute; left: 10mm; right: 10mm; top: 19mm; display: flex; justify-content: space-between; }}
.hstrip figure {{ width: 22mm; position: relative; transform: rotate(var(--r, 0deg)); }}
.hstrip img {{ width: 100%; height: 34mm; object-fit: contain; }}
.hstrip .sil img {{ filter: brightness(0) invert(1) opacity(.18); }}
.hstrip .sil b {{ position: absolute; left: 0; right: 0; top: 8mm; text-align: center; font-family: 'Baloo'; font-weight: 800; font-size: 24pt; color: #ffd84d; }}
.lo {{ position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6mm; }}
.lo p {{ font-family: 'Baloo'; font-weight: 800; font-size: 17pt; }}
.fo-l {{ position: absolute; left: 18mm; top: 22mm; width: 200mm; }}
.fo-l b {{ display: block; font-family: 'Baloo'; font-weight: 800; font-size: 36pt; line-height: .95; color: #ffd84d; transform: rotate(-1.5deg); transform-origin: left; }}
.fo-l span {{ display: block; font-size: 15pt; opacity: .7; margin-top: 2mm; }}
.fo-l p {{ font-size: 11.5pt; line-height: 1.4; margin-top: 8mm; }} .fo-l p i {{ font-style: normal; opacity: .65; }}
.fo-r {{ position: absolute; right: 8mm; bottom: -10mm; display: flex; align-items: flex-end; }}
.fo-r img {{ width: 86mm; height: 116mm; object-fit: contain; margin-left: -10mm; transform: rotate(var(--r)); filter: drop-shadow(0 1.4mm 0 rgba(0,0,0,.25)); }}
.fw {{ position: absolute; inset: 0; display: flex; align-items: center; gap: 8mm; padding: 0 18mm; background: #ffe680; }}
.fw span {{ font-family: 'Baloo'; font-weight: 800; font-size: 36pt; color: #ec4f7c; text-shadow: 1mm 1mm 0 #1f2a48; transform: rotate(-3deg); }}
.fw b {{ margin-left: auto; font-family: 'Baloo'; font-weight: 800; font-size: 17pt; }} .fw i {{ font-style: normal; font-size: 12pt; opacity: .65; }}
.finecard {{ position: absolute; left: 7mm; right: 7mm; top: 9mm; bottom: 9mm; background: #fff; border-radius: 4mm; padding: 6mm 8mm;
  display: grid; grid-template-columns: 1fr 1fr 36mm; gap: 8mm; font-size: 11pt; line-height: 1.38; align-content: center; }}
.finecard strong {{ font-weight: 900; }} .finecard p + p {{ margin-top: 2.4mm; }}
.finecard .w {{ display: flex; gap: 1.5mm; align-items: flex-start; }} .finecard .w svg {{ width: 6mm; height: 5.6mm; flex: none; }}
.finecard .qr {{ text-align: center; font-weight: 900; font-size: 10pt; line-height: 1.25; }}
.finecard .qr div {{ width: 32mm; height: 32mm; margin: 0 auto 1mm; }} .finecard .qr svg {{ width: 100%; height: 100%; display: block; }}
.age {{ display: inline-block; border: .5mm solid #1f2a48; border-radius: 1.4mm; padding: .2mm 1.6mm; font-weight: 900; font-size: 11pt; margin-top: 1.4mm; }}
.todo {{ background: #ff7aa2; color: #fff; border-radius: .8mm; padding: 0 .8mm; font-weight: 900; }}
.so {{ position: absolute; inset: 0; }}
.so-figs {{ position: absolute; right: 8mm; bottom: 8mm; display: flex; }} .so-figs img {{ width: 46mm; height: 54mm; object-fit: contain; margin-left: -6mm; filter: drop-shadow(0 1.2mm 0 rgba(31,42,72,.18)); }}
.so b {{ position: absolute; right: 12mm; top: 16mm; font-family: 'Baloo'; font-weight: 800; font-size: 30pt; color: #ec4f7c; text-shadow: .9mm .9mm 0 #1f2a48; transform: rotate(-3deg); }}
.base-c {{ position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: 4mm; }}
.base-c p {{ font-family: 'Baloo'; font-weight: 700; font-size: 15pt; }} .base-c p.s {{ font-family: 'Nunito'; font-size: 10pt; opacity: .7; }}
'''

def panel(x, y, w, h, rot, inner, cls, clip=None):
    nw, nh = (h, w) if rot in (90, -90) else (w, h)
    cp = f';clip-path:polygon({clip})' if clip else ''
    return (f'<div class="pnl {cls}" style="left:{x}mm;top:{y}mm;width:{w}mm;height:{h}mm{cp}">'
            f'<div class="nat" style="left:{(w - nw)/2}mm;top:{(h - nh)/2}mm;width:{nw}mm;height:{nh}mm;transform:rotate({rot}deg)">{inner}</div></div>')

# 外面（展开图，外面朝上）：盖顶、前盖板、前墙转 180°；后墙、底不转；展开图左边的侧墙 = 盒子右侧，转 -90°
OUT = ''.join([
    panel(x0, y0, L, D, 0, base_out_html(), 'cream'),
    panel(x0, yHb, L, Hb, 0, back_out_html(), 'cream'),
    panel(xl, yA, HW, Dl, 180, lid_out_html(), 'cream'),
    panel(xl, yF, HW, Hf, 180, flap_out_html(), 'navy'),
    panel(x0, y0 + D, L, hf, 180, front_out_html(), 'cream'),
    panel(x0 - Hb, y0, Hb, D, -90, side_out_html(), 'cream', clip=f'0 0,100% 0,100% 100%,{(Hb - hf)/Hb*100:.1f}% 100%'),
    panel(x0 + L, y0, Hb, D, 90, side_out_html(), 'cream', clip=f'0 0,100% 0,{hf/Hb*100:.1f}% 100%,0 100%'),
])
# 里面（只印头卡）：头卡在展开图里正着（下边 = 铰链），里面朝上看和外面朝上看对这一块是同一个位置（左右对称）
INS = panel(xl, yT - RB, HW, HH, 0, header_html(), 'cream')

def page(body, with_die, inside=False):
    bleed_fill = '#ffe680'
    bl = (f'<svg style="position:absolute;left:0;top:0;width:{PW}mm;height:{PH}mm" viewBox="0 0 {PW} {PH}">'
          + (f'<path d="{OUTLINE}" fill="{bleed_fill}" stroke="{bleed_fill}" stroke-width="6" stroke-linejoin="round"/>' if not inside else
             f'<rect x="{xl - 3}" y="{yT - RB - 3}" width="{HW + 6}" height="{HH + 3}" fill="{bleed_fill}"/>')
          + '</svg>')
    die = f'<svg style="position:absolute;left:0;top:0;width:{PW}mm;height:{PH}mm" viewBox="0 0 {PW} {PH}">{die_inner}</svg>' if with_die else ''
    # 里面的头卡：云朵顶边按刀线裁（clip），外扩 3 mm 出血由上面的矩形保证
    p = (f'<!DOCTYPE html><html><head><meta charset="utf-8"><style>{CSS}@page {{ size: {PW}mm {PH}mm; margin: 0; }}'
         f'html, body {{ width: {PW}mm; height: {PH}mm; position: relative; background: #fff; }}</style></head><body>{bl}{body}{die}</body></html>')
    return re.sub(r' ([:?!])(?=[ <])', lambda m: ' ' + m.group(1), p)

for name, body, inside in [('display6_outside', OUT, False), ('display6_inside', INS, True)]:
    open(os.path.join(HERE, name + '.html'), 'w').write(page(body, False, inside))
    open(os.path.join(HERE, name + '_dieline.html'), 'w').write(page(body, True, inside))

# =============================== 效果图（CSS 3D） ===============================
def face(w, h, inner, cls, tf, clip=None):
    cp = f';clip-path:polygon({clip})' if clip else ''
    return (f'<div class="face {cls}" style="width:{w}mm;height:{h}mm;margin-left:-{w/2}mm;margin-top:-{h/2}mm;transform:{tf}{cp}">'
            f'<div class="nat" style="left:0;top:0;width:{w}mm;height:{h}mm">{inner}</div></div>')
def group(x, y, z, inner): return f'<div class="grp" style="transform:translate3d({x}mm,{y}mm,{z}mm)">{inner}</div>'
UNIT_FRONT = ('<div class="uf"><span>budoudou</span><b>?</b><i>Peluche surprise<br>Mystery plush</i></div>')
def unit_box(x, z):
    return group(x, -BH / 2, z,
                 face(BW, BH, UNIT_FRONT, 'cream', f'translateZ({BD/2}mm)') +
                 face(BW, BD, '<div class="ut">budoudou</div>', 'cream', f'rotateX(90deg) translateZ({BH/2}mm)') +
                 face(BD, BH, '', 'cream shade', f'rotateY(90deg) translateZ({BW/2}mm)'))
MOCK_CSS = CSS + '''
html, body { width: 1600px; height: 1300px; background: #efe9df; overflow: hidden; }
.scene { position: absolute; left: 50%; top: 60%; width: 0; height: 0; perspective: 4600px; }
.world { position: absolute; transform-style: preserve-3d; }
.grp { position: absolute; transform-style: preserve-3d; }
.face { position: absolute; left: 0; top: 0; overflow: hidden; transform-origin: center; backface-visibility: hidden; }
.shade::after { content: ""; position: absolute; inset: 0; background: rgba(31,42,72,.12); }
.kraft { background: #efe2c9; } .kraft.shade::after { background: rgba(80,50,20,.10); }
.shadow { position: absolute; left: -760px; top: 40px; width: 1520px; height: 360px; background: radial-gradient(ellipse at center, rgba(60,40,20,.30), transparent 65%); filter: blur(10px); }
.uf { position: absolute; inset: 0; background: #ffe680; text-align: center; padding-top: 12mm; border: .6mm solid rgba(31,42,72,.08); }
.uf span { font-family: 'Baloo'; font-weight: 800; font-size: 26pt; color: #ec4f7c; text-shadow: .7mm .7mm 0 #1f2a48; display: inline-block; transform: rotate(-3deg); }
.uf b { display: block; font-family: 'Baloo'; font-weight: 800; font-size: 120pt; line-height: 1; color: #1f2a48; margin-top: 6mm; }
.uf i { display: block; font-style: normal; font-family: 'Baloo'; font-weight: 700; font-size: 12pt; margin-top: 4mm; }
.ut { position: absolute; inset: 0; display: grid; place-items: center; font-family: 'Baloo'; font-weight: 800; font-size: 20pt; color: #ec4f7c; }
'''
def mock_page(world, rot):
    return (f'<!DOCTYPE html><html><head><meta charset="utf-8"><style>{MOCK_CSS}</style></head><body><div class="scene"><div class="shadow"></div>'
            f'<div class="world" style="transform:{rot}">{world}</div></div></body></html>')
# 合上：盒子中心在原点上方
CW, CD, CH = HW, Dl, Hb
closed = group(0, -CH / 2, 0,
               face(CW, CD, lid_out_html(), 'cream', f'rotateX(90deg) translateZ({CH/2}mm)') +
               face(CW, CH, f'<div style="position:absolute;left:0;right:0;top:0;height:{Hf}mm" class="navy"><div class="nat" style="left:0;top:0;width:{HW}mm;height:{Hf}mm">{flap_out_html()}</div></div>'
                    f'<div style="position:absolute;left:0;right:0;bottom:0;height:{hf}mm"><div class="nat" style="left:0;top:0;width:{HW}mm;height:{hf}mm">{front_out_html()}</div></div>', '', f'translateZ({CD/2}mm)') +
               face(CD, CH, side_out_html(), 'cream shade', f'rotateY(90deg) translateZ({CW/2}mm)'))
open(os.path.join(HERE, 'display6_mock_closed.html'), 'w').write(re.sub(r' ([:?!])(?=[ <])', lambda m: ' ' + m.group(1),
     mock_page(closed, 'scale(.62) rotateX(-26deg) rotateY(-30deg)')))
# 展开：托盘 + 6 个单盒 + 头卡
units = ''.join(unit_box(-BW + i * BW, D / 2 - BD / 2 - 1 - row * BD) for row in (1, 0) for i in range(3))
tray = (group(0, -Hb / 2, -D / 2, face(L, Hb, '', 'kraft', 'rotateY(0deg)')) +                                      # 后墙内面（被单盒挡住）
        group(0, -Hb - HH / 2, -D / 2 - t, face(HW, HH, header_html(), 'cream', 'rotateY(0deg)',
              clip=None)) +                                                                                         # 头卡
        group(0, -hf / 2, D / 2, face(L, hf, front_out_html(), 'cream', 'rotateY(0deg)')) +                        # 前墙
        group(L / 2, -Hb / 2, 0, face(D, Hb, side_out_html(), 'cream shade', 'rotateY(90deg)', clip=f'0 {(Hb - hf)/Hb*100:.1f}%,100% 0,100% 100%,0 100%')) +   # 右侧墙
        group(-L / 2, -Hb / 2, 0, face(D, Hb, '', 'kraft', 'rotateY(90deg)', clip=f'0 {(Hb - hf)/Hb*100:.1f}%,100% 0,100% 100%,0 100%')))
open(os.path.join(HERE, 'display6_mock_open.html'), 'w').write(re.sub(r' ([:?!])(?=[ <])', lambda m: ' ' + m.group(1),
     mock_page(tray + units, 'scale(.5) rotateX(-14deg) rotateY(-26deg) translateY(150mm)')))
print('display6 written: page', PW, 'x', PH, 'mm; flat', round(FLAT_W), 'x', round(FLAT_H), '; header', round(HW), 'x', round(HH))
