#!/usr/bin/env python3
"""
6 只装展示盒（中盒）刀版 v3 —— 云朵舞台
  · 托盘：和 v2 一样（S 弧侧墙、三角翼、笑脸指扣），插舌改回普通直边；后墙加高到 186，留出放折叠卡的空间
  · 云朵舞台卡（单独一片）：舞台 + 一大朵云 + 坐在云上的三只代表款（枫糖、白松露、草莓，真实轮廓）
      运输：沿中线对折，平放在 6 个盒子上面，盖子照常合上
      陈列：盖子往后翻起来立着当「天空」背景，卡展开，两条腿插进后墙和后排盒子之间
（下面是 v2 原来的说明）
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
Hb = BH + 6               # 186：盒子上面留 6 mm 放对折的云朵卡
hf = 60
Dl = D + 2 * t            # 166
Hf = Hb - hf + t          # 124.5
GF = 24
CROWN = 32                # 普通直插舌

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
def crown_left_to_right():   # v3：普通直插舌，圆角
    r = 8
    return (f'M{f2(xt1)},{f2(yF)} L{f2(xt1)},{f2(yF - CROWN + r)} Q{f2(xt1)},{f2(yF - CROWN)} {f2(xt1 + r)},{f2(yF - CROWN)} '
            f'L{f2(xt2 - r)},{f2(yF - CROWN)} Q{f2(xt2)},{f2(yF - CROWN)} {f2(xt2)},{f2(yF - CROWN + r)} L{f2(xt2)},{f2(yF)}')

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
for (x, y), s, sz, col in [((xc, yF - CROWN * 0.4), '插舌', 4.5, INK),
                          ((xc, mid(yA, yHb)), '盖顶 · 陈列时 = 天空背景下半', 6, GOLD),
                          ((xc, mid(yF, yA)), '前盖板 · 陈列时 = 天空背景上半', 6, GOLD),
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

# ---------- 云朵舞台卡（单独一片），画在托盘右边 ----------
import make_cloud_card as CC
card_pts, card_fold, card_top = CC.build()
CX0 = x0 + L + Hb + 40                 # 卡片左下角
CY0 = yHb + 40                         # 卡片底边（腿往下伸）
def cp(x, y): return f'{f2(CX0 + x)},{f2(CY0 - y)}'
path('M' + ' L'.join(cp(x, y) for x, y in card_pts) + ' Z')
crease(CX0 + card_fold[0], CY0 - CC.FOLD, CX0 + card_fold[1], CY0 - CC.FOLD)
text(CX0 + CC.CW / 2, CY0 - CC.FOLD - 4, '对折线（运输时对折，平放在盒子上）', 3.8, BLUE)
text(CX0 + CC.CW / 2, CY0 - 90, '云朵舞台卡 STAGE CARD（单独一片）', 6, GOLD, weight='bold')
text(CX0 + CC.CW / 2, CY0 - 80, '坐在云上的是：枫糖 · 白松露 · 草莓 + 隐藏款剪影（照片真实轮廓）', 4, SOFT)
text(CX0 + CC.CW / 2, CY0 - 30, '舞台', 5, INK)
for lx in CC.LEGS: text(CX0 + lx, CY0 + CC.LEG_L / 2, '腿', 3.8, SOFT)
dim_h(CX0, CX0 + CC.CW, CY0 + CC.LEG_L + 10, f'卡宽 {CC.CW}')
dim_v(CX0 + CC.CW + 12, CY0 - card_top, CY0, f'卡高 {card_top:.0f}')
dim_v(CX0 - 10, CY0, CY0 + CC.LEG_L, f'腿 {CC.LEG_L}')

# ---------- 右边：说明 + 展开后的轮廓示意（1:5） ----------
LX = CX0 + CC.CW + 40; ly = M + 14
def note(s, size=4, color=INK, dy=7, weight='normal'):
    global ly; text(LX, ly, s, size, color, anchor='start', weight=weight); ly += dy
note('6 只装展示盒 · 刀版 v3（云朵舞台）', 9, dy=12, weight='bold')
note('两片：托盘（一片成型）+ 云朵舞台卡。合上运输，打开就是一个小舞台', 5, SOFT, 13)
for k, v in [('装法', f'6 个单盒（{BW} × {BD} × {BH}）立着放，正面朝前，3 × 2'),
             ('内腔', f'{L:g} × {D:g} mm，后墙 {Hb:g}，前墙 {hf:g}'),
             ('合上外尺寸（约）', f'{L + 2*t:.0f} × {D + 2*t:.0f} × {Hb + t:.0f} mm'),
             ('展开陈列高（约）', f'{Hb + card_top:.0f} mm（舞台卡顶）'),
             ('云朵卡', f'{CC.CW} × {card_top:.0f} mm，对折后 {CC.CW} × {CC.FOLD} mm'),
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
    W2 = (L + 2 * t) * k
    # 盖子翻起来立在后面 = 天空背景
    o.append(f'<rect x="{ox:.2f}" y="{oy - (Hb + Dl + Hf) * k:.2f}" width="{W2:.2f}" height="{(Dl + Hf) * k:.2f}" fill="#cfe1f7" stroke="{INK}" stroke-width="0.3"/>')
    # 云朵舞台卡（底边站在后墙顶上）
    cx0 = ox + (W2 - CC.CW * k) / 2
    path('M' + ' L'.join(f'{cx0 + x * k:.2f},{oy - (Hb + y) * k:.2f}' for x, y in card_pts if y >= 0) + ' Z', stroke=INK, fill='#fff6d6', sw=0.35)
    for i in range(3):
        o.append(f'<rect x="{ox + (2 + i * BW) * k:.2f}" y="{oy - BH * k:.2f}" width="{BW * k:.2f}" height="{BH * k:.2f}" fill="#ffe680" stroke="{INK}" stroke-width="0.25"/>')
    o.append(f'<rect x="{ox:.2f}" y="{oy - hf * k:.2f}" width="{W2:.2f}" height="{hf * k:.2f}" fill="#1f2a48" stroke="{INK}" stroke-width="0.35"/>')
    line(ox - 6, oy, ox + W2 + 6, oy, stroke=INK, sw=0.3)
    text(ox + W2 / 2, oy + 7, '正面（陈列中）：前面 6 盒，中间云朵舞台卡，后面盖子当天空', 3.4, SOFT)
def sketch_side(ox, oy):
    # 侧面：S 形侧墙 + 竖起的头卡
    pts = [(ox + z * k, oy - h * k) for z, h in SW]
    d2 = f'M{ox:.2f},{oy:.2f} L{pts[0][0]:.2f},{pts[0][1]:.2f} C{pts[1][0]:.2f},{pts[1][1]:.2f} {pts[2][0]:.2f},{pts[2][1]:.2f} {pts[3][0]:.2f},{pts[3][1]:.2f} L{ox + D * k:.2f},{oy:.2f} Z'
    path(d2, stroke=INK, fill='#ffe680', sw=0.35)
    o.append(f'<rect x="{ox - 1.5:.2f}" y="{oy - (Hb + Dl + Hf) * k:.2f}" width="1.5" height="{(Dl + Hf) * k:.2f}" fill="#8fb8e8"/>')
    o.append(f'<rect x="{ox + 1:.2f}" y="{oy - (Hb + card_top) * k:.2f}" width="1.2" height="{(card_top + CC.LEG_L) * k:.2f}" fill="#e0b84a"/>')
    line(ox - 6, oy, ox + D * k + 10, oy, stroke=INK, sw=0.3)
    text(ox + D * k / 2, oy + 7, '侧面（S 弧侧墙）', 3.6, SOFT)
ly += 6; note('展开陈列时的轮廓（1:5 示意）', 5, weight='bold', dy=4)
base_y = ly + (Hb + max(Dl + Hf, card_top)) * k + 4
sketch_front(LX + 4, base_y)
sketch_side(LX + (L + 2 * t) * k + 30, base_y)
ly = base_y + 16

note('合上 → 陈列', 5, weight='bold', dy=8)
for s_ in ['【合上】6 个单盒立着放进托盘 → 云朵卡沿对折线折好，平放在盒子上面 → 盖子盖下，',
           '  前盖板挡住前面上半截，两侧三角翼向内折沿 S 弧补满侧面，插舌插进前墙里面。',
           '【陈列】从笑脸指扣勾出插舌，盖子往后翻起来立住，当「天空」背景；',
           '  拿出云朵卡展开，两条腿往下插进后墙和后排盒子之间（腿长 50 mm），卡底边搭在后墙顶上。',
           '  前面 6 个盒子 → 中间云朵舞台 → 后面天空，三层。']:
    note(s_, 3.7, dy=6.3)
ly += 4; note('给盒厂的说明', 5, weight='bold', dy=8)
for s in ['· 云朵卡用 E 瓦楞或 400 g 以上白卡，对折线压深一点；三只玩偶的耳朵、手是细节，刀模保留圆角。',
          '· 盖子立起来当背景：请按你们常用的做法加固定（后墙顶插缝 + 盖顶插扣，或背后支撑脚）。',
          '· 铰链（后墙 ↔ 盖顶）会反复折，压线做深一点或加反压线。',
          '· 曲线都是平滑弧线，制刀时请保留圆角，不要改成折线。',
          '· 三角翼的弧线比侧墙多盖 4 mm，合上时从里面压住侧墙上沿；陈列时折到盖子背后。',
          '· 先打白样：装 6 个真盒子试合盖、试翻头卡，再定量产。']:
    note(s, 3.6, dy=6)

PW = int(LX + 300); PH = int(max(yFw + M + 30, ly + 40, CY0 + CC.LEG_L + 40))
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
out = os.path.join(HERE, 'Budoudou-Display6-Dieline-v3.svg')
open(out, 'w', encoding='utf-8').write(svg)
print(out, f'page {PW} x {PH} mm, flat {FLAT_W:.0f} x {FLAT_H:.0f} mm')
