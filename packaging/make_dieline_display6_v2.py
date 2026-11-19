#!/usr/bin/env python3
"""
6 只装展示盒（中盒）刀版 v2 —— 有造型的轮廓
  · 头卡顶（= 插舌）：中间一个圆头 + 两只耳朵（布兜兜的样子），两边三朵云一路降下来
  · 侧墙：后高前矮，上沿是一条 S 形弧线（不是直斜边）；三角翼跟着同一条弧线，合上时正好补满
  · 前墙：中间一道宽的「笑脸」指扣
合上运输时，耳朵和云藏在前墙里面；打开把盖子往后翻起来，它们就成了头卡顶上的轮廓。
用法：python3 packaging/make_dieline_display6_v2.py  → Budoudou-Display6-Dieline-v2.svg
"""
import os

HERE = os.path.dirname(os.path.abspath(__file__))
BW, BD, BH = 140, 80, 180
t = 1.5
L = 3 * BW + 4            # 424
D = 2 * BD + 3            # 163
Hb = BH + 3               # 183
hf = 60
Dl = D + 2 * t            # 166
Hf = Hb - hf + t          # 124.5
GF = 24
CROWN = 55                # 头卡顶造型最高（合上时要藏进 60 mm 的前墙里）

M = 40
x0 = M + Hb + 6
y0 = M + 40 + CROWN + Hf + Dl + Hb
xl, xr = x0 - t, x0 + L + t
yHb = y0 - Hb
yA = yHb - Dl
yF = yA - Hf
yFw = y0 + D + hf
xc = x0 + L / 2
xt1, xt2 = x0 + 2, x0 + L - 2
HALF = (xt2 - xt1) / 2

RED, BLUE, INK, SOFT, GOLD = '#e03a4a', '#2f7fd6', '#333', '#8a8a8a', '#b8913a'
o = []
def path(d, stroke=RED, fill='none', sw=0.5, dash=None):
    o.append(f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"' + (f' stroke-dasharray="{dash}"' if dash else '') + '/>')
def line(x1, y1, x2, y2, **k): path(f'M{x1:.2f},{y1:.2f} L{x2:.2f},{y2:.2f}', **k)
def crease(x1, y1, x2, y2): line(x1, y1, x2, y2, stroke=BLUE, dash='3 1.8', sw=0.4)
def text(x, y, s, size=4, color=INK, anchor='middle', weight='normal', rot=None):
    tr = f' transform="rotate({rot} {x:.2f} {y:.2f})"' if rot else ''
    o.append(f'<text x="{x:.2f}" y="{y:.2f}" font-size="{size}" fill="{color}" text-anchor="{anchor}" font-weight="{weight}"{tr}>{s}</text>')
f2 = lambda v: f'{v:.2f}'

# ---------- 头卡顶造型（插舌）：u = 离中线的距离，v = 高出压线的高度 ----------
S = HALF / 210            # 设计稿按半宽 210 画，实际按插舌宽度缩放
LEFT = [((-210, 0), (-210, 16), (-160, 18), (-158, 6)),       # 小云
        ((-158, 6), (-158, 26), (-102, 28), (-100, 12)),      # 中云
        ((-100, 12), (-100, 26), (-90, 34), (-80, 36)),       # 升到肩
        ((-80, 36), (-80, 44), (-74, 47), (-66, 48)),         # 圆头左边
        ((-66, 48), (-68, 62), (-48, 66), (-40, 58)),         # 左耳
        ((-40, 58), (-37, 54), (-34, 51), (-30, 50)),
        ((-30, 50), (-14, 53), (0, 53), (0, 53))]             # 头顶到中线
def mirror(seg): return tuple((-u, v) for u, v in reversed(seg))
CROWN_SEGS = LEFT + [mirror(sg) for sg in reversed(LEFT)]
K = CROWN / 66            # 最高点 66 → 实际 CROWN mm
def pt(u, v): return f'{f2(xc + u * S)},{f2(yF - v * K)}'
def crown_left_to_right():
    d = f'M{pt(-210, 0)}'
    for _, c1, c2, e in CROWN_SEGS:
        d += f' C{pt(*c1)} {pt(*c2)} {pt(*e)}'
    return d

# ---------- 侧墙 S 形上沿（以墙为坐标：z = 离后墙的深度，h = 高度） ----------
SW = [(0, Hb), (0.42 * D, Hb), (0.58 * D, hf + 8), (D, hf)]
def wall_pts(side):          # side = -1：展开图左边（= 盒子右侧）；+1：右边
    bx = x0 if side < 0 else x0 + L
    return [(bx + side * h, y0 + z) for z, h in SW]
def flap_pts(side, over=4):  # 三角翼：同一条弧线，往下多盖 over mm
    bx = xl if side < 0 else xr
    # 三角翼连在前盖板侧边：离前面的深度 = D - z，高度换成展开图上的位置
    return [(bx + side * (D - z) - side * (2 if z == 0 else 0), yA - 1 - (Hb - max(hf, h - over if 0 < z < D else h))) for z, h in SW]

wl, wr = wall_pts(-1), wall_pts(1)
fl, fr = flap_pts(-1), flap_pts(1)
def C(p): return ' '.join(f'{f2(x)},{f2(y)}' for x, y in p)

# ---------- 外轮廓（顺时针一整圈） ----------
d = crown_left_to_right()
d += f' L{f2(xt2)},{f2(yF)} L{f2(xr)},{f2(yF)}'
# 右三角翼：从前盖板侧边下端，沿 S 弧线回到顶边
d += f' C{C([fr[2], fr[1]])} {C([fr[0]])} L{f2(xr)},{f2(yA - 1)} L{f2(xr)},{f2(yA)}'
d += f' L{f2(xr)},{f2(yHb)} L{f2(x0 + L)},{f2(yHb)}'
d += f' L{f2(x0 + L + GF)},{f2(yHb + 4)} L{f2(x0 + L + GF)},{f2(y0 - 4)} L{f2(x0 + L)},{f2(y0 - 1)} L{f2(x0 + L)},{f2(y0)}'
d += f' L{C([wr[0]])} C{C([wr[1], wr[2], wr[3]])} L{f2(x0 + L)},{f2(y0 + D)}'                  # 右侧墙 S 弧
d += f' L{f2(x0 + L)},{f2(y0 + D + 1)} L{f2(x0 + L + GF)},{f2(y0 + D + 4)} L{f2(x0 + L + GF)},{f2(yFw - 4)} L{f2(x0 + L)},{f2(yFw)}'
d += f' L{f2(xc + 38)},{f2(yFw)} C{f2(xc + 22)},{f2(yFw - 20)} {f2(xc - 22)},{f2(yFw - 20)} {f2(xc - 38)},{f2(yFw)}'   # 笑脸指扣
d += f' L{f2(x0)},{f2(yFw)} L{f2(x0 - GF)},{f2(yFw - 4)} L{f2(x0 - GF)},{f2(y0 + D + 4)} L{f2(x0)},{f2(y0 + D + 1)} L{f2(x0)},{f2(y0 + D)}'
d += f' L{C([wl[3]])} C{C([wl[2], wl[1], wl[0]])} L{f2(x0)},{f2(y0)}'                         # 左侧墙 S 弧
d += f' L{f2(x0)},{f2(y0 - 1)} L{f2(x0 - GF)},{f2(y0 - 4)} L{f2(x0 - GF)},{f2(yHb + 4)} L{f2(x0)},{f2(yHb)}'
d += f' L{f2(xl)},{f2(yHb)} L{f2(xl)},{f2(yA)} L{f2(xl)},{f2(yA - 1)} L{C([fl[0]])} C{C([fl[1], fl[2]])} {f2(xl)},{f2(yF)}'
d += f' L{f2(xt1)},{f2(yF)} Z'
path(d)

# ---------- 压线 ----------
crease(x0, y0, x0 + L, y0); crease(x0, y0 + D, x0 + L, y0 + D)
crease(x0, y0, x0, y0 + D); crease(x0 + L, y0, x0 + L, y0 + D)
crease(x0, yHb, x0 + L, yHb)
crease(x0, yHb + 4, x0, y0 - 4); crease(x0 + L, yHb + 4, x0 + L, y0 - 4)
crease(x0, y0 + D + 4, x0, yFw - 4); crease(x0 + L, y0 + D + 4, x0 + L, yFw - 4)
crease(xl, yA, xr, yA)
crease(xl, yF, xl, yA - 1); crease(xr, yF, xr, yA - 1)
crease(xt1, yF, xt2, yF)

mid = lambda a, b: (a + b) / 2
for (x, y), s, sz, col in [((xc, yF - CROWN * 0.45), '头卡顶造型（插舌）', 4.5, GOLD),
                          ((xc, mid(yA, yHb)), '盖顶 · 展开后 = 头卡下半', 6, GOLD),
                          ((xc, mid(yF, yA)), '前盖板 · 展开后 = 头卡上半', 6, GOLD),
                          ((xc, mid(yHb, y0)), '后墙 BACK', 6, INK),
                          ((xc, mid(y0, y0 + D)), '底面 BASE（6 个单盒立着放，3 × 2）', 6, INK),
                          ((xc, mid(y0 + D, yFw) - 6), '前墙 FRONT（矮 60 mm）', 5, INK)]:
    text(x, y, s, sz, col, weight='bold' if sz >= 6 else 'normal')
text(x0 - Hb * 0.5, y0 + D * 0.35, '右侧墙', 4.5, rot=-90); text(x0 + L + Hb * 0.5, y0 + D * 0.35, '左侧墙', 4.5, rot=90)
text(xl - D * 0.3, yA - 30, '三角翼', 3.6, SOFT); text(xr + D * 0.3, yA - 30, '三角翼', 3.6, SOFT)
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
dim_v(x0 + L - 12, yA, yHb, f'{Dl:g}'); dim_v(x0 + L - 12, yF, yA, f'{Hf:g}'); dim_v(x0 + L - 12, yF - CROWN, yF, f'{CROWN}')
FLAT_W = L + 2 * Hb + 0
FLAT_H = yFw - (yF - CROWN)
dim_h(x0 - Hb, x0 + L + Hb, yFw + 18, f'展开宽 {FLAT_W:.0f}')
dim_v(x0 + L + Hb + 14, yF - CROWN, yFw, f'展开高 {FLAT_H:.0f}')
text(M, M + 6, '外面朝上（OUTSIDE VIEW）· 左右按「站在正面看盒子」命名', 4, SOFT, anchor='start')

# ---------- 右边：说明 + 展开后的轮廓示意（1:5） ----------
LX = x0 + L + Hb + 36; ly = M + 14
def note(s, size=4, color=INK, dy=7, weight='normal'):
    global ly; text(LX, ly, s, size, color, anchor='start', weight=weight); ly += dy
note('6 只装展示盒 · 刀版 v2（造型版）', 9, dy=12, weight='bold')
note('合上运输，打开就是陈列架；头卡顶是耳朵 + 云朵的轮廓', 5, SOFT, 13)
for k, v in [('装法', f'6 个单盒（{BW} × {BD} × {BH}）立着放，正面朝前，3 × 2'),
             ('内腔', f'{L:g} × {D:g} mm，后墙 {Hb:g}，前墙 {hf:g}'),
             ('合上外尺寸（约）', f'{L + 2*t:.0f} × {D + 2*t:.0f} × {Hb + t:.0f} mm'),
             ('展开陈列高（约）', f'{Hb + Dl + Hf + CROWN:.0f} mm'),
             ('展开尺寸', f'{FLAT_W:.0f} × {FLAT_H:.0f} mm'),
             ('纸材建议', 'E 瓦楞 1.5 mm 裱 250 g 铜版纸'),
             ('状态', '结构参考稿，请盒厂按纸厚出生产刀版')]:
    text(LX, ly, k, 4, SOFT, anchor='start'); text(LX + 42, ly, v, 4, anchor='start'); ly += 7.5
ly += 4
for col, dd, lb in [(RED, None, '全切 CUT'), (BLUE, '3 1.8', '压线 CREASE')]:
    line(LX, ly - 1.5, LX + 18, ly - 1.5, stroke=col, dash=dd, sw=0.6); text(LX + 23, ly, lb, 4, anchor='start'); ly += 8

# 示意图：展开陈列时的正面、侧面轮廓（1:5）
k = 0.2
def sketch_front(ox, oy):
    # 地面在 oy；托盘宽 L，后墙 Hb，头卡 Dl + Hf，顶上造型
    W2 = (L + 2 * t) * k; top = oy - (Hb + Dl + Hf) * k
    # 两侧三角翼展平 = 头卡的「肩膀」：下边水平（盖顶和前盖板的压线高度），外沿是侧墙同一条 S 弧
    for sd in (-1, 1):
        edge = ox if sd < 0 else ox + W2
        yb_ = oy - (Hb + Dl) * k
        P_ = [(edge + sd * (D - z) * k, yb_ - (Hb - (h - 4 if 0 < z < D else h)) * k) for z, h in SW]
        path(f'M{edge:.2f},{yb_:.2f} L{P_[0][0]:.2f},{yb_:.2f} C{P_[1][0]:.2f},{P_[1][1]:.2f} {P_[2][0]:.2f},{P_[2][1]:.2f} {edge:.2f},{oy - (Hb + Dl + Hf) * k:.2f} Z',
             stroke=INK, fill='#fff6d6', sw=0.35)
    o.append(f'<rect x="{ox:.2f}" y="{top:.2f}" width="{W2:.2f}" height="{(Hb + Dl + Hf) * k:.2f}" fill="#fff6d6" stroke="{INK}" stroke-width="0.35"/>')
    # 头卡顶造型（按刀版同一条线缩小）
    cx = ox + W2 / 2
    def q(u, v): return f'{cx + u * S * k:.2f},{top - v * K * k:.2f}'
    dd = f'M{q(-210, 0)}' + ''.join(f' C{q(*b)} {q(*c)} {q(*e)}' for _, b, c, e in CROWN_SEGS) + ' Z'
    path(dd, stroke=INK, fill='#fff6d6', sw=0.35)
    # 托盘前墙 + 6 个单盒（前排 3 个）
    for i in range(3):
        o.append(f'<rect x="{ox + (2 + i * BW) * k:.2f}" y="{oy - BH * k:.2f}" width="{BW * k:.2f}" height="{BH * k:.2f}" fill="#ffe680" stroke="{INK}" stroke-width="0.25"/>')
    o.append(f'<rect x="{ox:.2f}" y="{oy - hf * k:.2f}" width="{W2:.2f}" height="{hf * k:.2f}" fill="#1f2a48" stroke="{INK}" stroke-width="0.35"/>')
    line(ox - 6, oy, ox + W2 + 6, oy, stroke=INK, sw=0.3)
    text(ox + W2 / 2, oy + 7, '正面（陈列中，三角翼展平成「肩膀」）', 3.6, SOFT)
def sketch_side(ox, oy):
    # 侧面：S 形侧墙 + 竖起的头卡
    pts = [(ox + z * k, oy - h * k) for z, h in SW]
    d2 = f'M{ox:.2f},{oy:.2f} L{pts[0][0]:.2f},{pts[0][1]:.2f} C{pts[1][0]:.2f},{pts[1][1]:.2f} {pts[2][0]:.2f},{pts[2][1]:.2f} {pts[3][0]:.2f},{pts[3][1]:.2f} L{ox + D * k:.2f},{oy:.2f} Z'
    path(d2, stroke=INK, fill='#ffe680', sw=0.35)
    o.append(f'<rect x="{ox - 1.5:.2f}" y="{oy - (Hb + Dl + Hf + CROWN) * k:.2f}" width="1.5" height="{(Dl + Hf + CROWN) * k:.2f}" fill="#1f2a48"/>')
    line(ox - 6, oy, ox + D * k + 10, oy, stroke=INK, sw=0.3)
    text(ox + D * k / 2, oy + 7, '侧面（S 弧侧墙）', 3.6, SOFT)
ly += 6; note('展开陈列时的轮廓（1:5 示意）', 5, weight='bold', dy=4)
base_y = ly + (Hb + Dl + Hf + CROWN) * k + 4
sketch_front(LX + 4 + D * k, base_y)
sketch_side(LX + (L + 2 * t) * k + 2 * D * k + 26, base_y)
ly = base_y + 16

note('合上 → 陈列', 5, weight='bold', dy=8)
for s in ['【合上】放 6 个单盒，盖子盖下，前盖板挡住前面上半截；两侧三角翼向内折，',
          '  沿 S 弧线补满侧面；耳朵 + 云朵插舌插进前墙里面（造型最高 55 mm，前墙 60 mm 藏得住）。',
          '【陈列】从笑脸指扣勾出插舌，把盖子往后翻起立住：盖顶 + 前盖板 = 头卡，',
          '  插舌的耳朵和云朵变成头卡顶上的轮廓。',
          '  两侧三角翼有两种摆法：① 展平，变成头卡两边的弧形「肩膀」，头卡总宽约 75 cm（推荐，最显眼）；',
          '  ② 折到头卡背后，头卡只有盒子那么宽（货架窄的时候用）。三角翼内面也要印头卡的图。']:
    note(s, 3.7, dy=6.3)
ly += 4; note('给盒厂的说明', 5, weight='bold', dy=8)
for s in ['· 头卡立起来需要固定：请按你们常用的做法加（后墙顶插缝 + 盖顶插扣，或头卡背后支撑脚）。',
          '· 铰链（后墙 ↔ 盖顶）会反复折，压线做深一点或加反压线。',
          '· 曲线都是平滑弧线，制刀时请保留圆角，不要改成折线。',
          '· 三角翼的弧线比侧墙多盖 4 mm，合上时从里面压住侧墙上沿。',
          '· 先打白样：装 6 个真盒子试合盖、试翻头卡，再定量产。']:
    note(s, 3.6, dy=6)

PW = int(LX + 300); PH = int(max(yFw + M + 30, ly + 40))
ry = PH - 28
line(LX, ry, LX + 100, ry, stroke=INK, sw=0.3)
for i in range(0, 101):
    hh = 4 if i % 10 == 0 else (2.5 if i % 5 == 0 else 1.5)
    line(LX + i, ry, LX + i, ry - hh, stroke=INK, sw=0.15)
    if i % 10 == 0: text(LX + i, ry + 5, str(i), 3)
text(LX, ry - 9, '100 mm 校验标尺：打印选「实际大小 / 100%」，量得 100 mm 才是 1:1。', 3.6, anchor='start')

svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{PW}mm" height="{PH}mm" viewBox="0 0 {PW} {PH}" '
       f'font-family="WenQuanYi Zen Hei, Noto Sans CJK SC, PingFang SC, Microsoft YaHei, sans-serif">'
       f'<rect width="{PW}" height="{PH}" fill="#fff"/>' + ''.join(o) + '</svg>')
out = os.path.join(HERE, 'Budoudou-Display6-Dieline-v2.svg')
open(out, 'w', encoding='utf-8').write(svg)
print(out, f'page {PW} x {PH} mm, flat {FLAT_W:.0f} x {FLAT_H:.0f} mm')
