#!/usr/bin/env python3
"""
6 只装展示盒 · 刀版 v4 —— 一片成型，撕开就是云朵（不用另外开模做卡片）
  · 托盘结构和 v3 一样：S 弧侧墙、三角翼、笑脸指扣、直插舌
  · 盖子上多一条「云朵撕开线」（点断线）：沿线撕开，前半个盖子连同前盖板一起撕掉，露出 6 个盒子；
    留下的后半个盖子带着云朵和探头的玩偶轮廓，往后翻起来立住，就是头卡
  · 头卡靠两侧墙上的「耳朵锁扣」固定：耳朵往上折，耳朵上的插舌卡进头卡两侧的缺口
  · 头卡的图印在盖子「里面」（翻起来以后朝前），所以盖子要双面印
用法：python3 packaging/make_dieline_display6_v4.py → Budoudou-Display6-Dieline-v4.svg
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
                          
                          ((xc, mid(yF, yA)), '前盖板（撕掉）', 6, SOFT),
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


# ---------- v4：盖子上的云朵撕开线（点断线） ----------
import make_header_cloud as HC
perf = HC.build()
def lp(u, v): return f'{f2(xr - u)},{f2(yHb - v)}'          # 头卡坐标（从正面看，u 从左往右）→ 展开图（外面朝上，左右相反）
PERF = '#d6336c'
path('M' + ' L'.join(lp(u, v) for u, v in perf), stroke=PERF, sw=0.6, dash='2.2 1.2')
text(xc, yHb - HC.DL + 22, '这一片撕掉（连同前盖板、三角翼、插舌）', 5.5, PERF, weight='bold')
text(xc, yHb - 40, '留下 = 头卡（翻起来立在后面；图印在盖子里面）', 5.5, GOLD, weight='bold')
text(xl + 20, yHb - perf[-1][1] - 3, '撕开线（点断线）', 3.6, PERF, anchor='start')

# ---------- v4：头卡两侧的缺口（侧墙耳朵的插舌从这里卡进去） ----------
N1, N2, ND = 12, 38, 4
for side in (-1, 1):
    ex = xl if side < 0 else xr
    path(f'M{f2(ex)},{f2(yHb - N1)} L{f2(ex - side * ND)},{f2(yHb - N1 - 2)} L{f2(ex - side * ND)},{f2(yHb - N2 + 2)} L{f2(ex)},{f2(yHb - N2)}')
    text(ex - side * 10, yHb - (N1 + N2) / 2, '缺口', 3.2, SOFT, rot=-90 if side < 0 else 90)

# ---------- v4：侧墙后上角的「耳朵锁扣」 ----------
EZ1, EZ2, EH = 18, 58, 46          # 耳朵在侧墙上沿的位置（离后墙的深度）和高度
TZ = 7                             # 插舌往后伸到后墙平面后面 7 mm
for side in (-1, 1):
    bx = x0 - side * 0 if side < 0 else x0 + L
    ex = bx + side * Hb            # 侧墙上沿（高 Hb 那段）在展开图上的位置
    o_ = lambda h: ex + side * h   # 从侧墙上沿往外量 h
    # 耳朵：贴着侧墙上沿，往外 EH
    d = (f'M{f2(ex)},{f2(y0 + EZ2)} L{f2(o_(EH - 6))},{f2(y0 + EZ2)} Q{f2(o_(EH))},{f2(y0 + EZ2)} {f2(o_(EH))},{f2(y0 + EZ2 - 6)} '
         f'L{f2(o_(EH))},{f2(y0 + EZ1)} L{f2(o_(N2 - 2 + 3))},{f2(y0 + EZ1)} '
         # 插舌：往后（展开图上往上）伸，末端带倒钩
         f'L{f2(o_(N2 - 2 + 3))},{f2(y0 - TZ + 3)} L{f2(o_(N2 + 1))},{f2(y0 - TZ)} L{f2(o_(N1 + 2 - 3))},{f2(y0 - TZ)} L{f2(o_(N1 + 2 - 3 + 4))},{f2(y0 - TZ + 3)} '
         f'L{f2(o_(N1 + 2 - 3 + 4))},{f2(y0 + EZ1)} L{f2(ex)},{f2(y0 + EZ1)}')
    path(d)
    crease(ex, y0 + EZ1, ex, y0 + EZ2)
    crease(o_(N1 + 3), y0 + EZ1, o_(N2 + 1), y0 + EZ1)
    text(o_(EH / 2 + 4), y0 + (EZ1 + EZ2) / 2 + 1.5, '耳朵', 3.6, SOFT)
    text(o_((N1 + N2) / 2 + 1), y0 + 4, '插舌', 3.2, SOFT)

# ---------- 右边：说明 + 示意 ----------
LX = x0 + L + Hb + 70; ly = M + 14
def note(s, size=4, color=INK, dy=7, weight='normal'):
    global ly; text(LX, ly, s, size, color, anchor='start', weight=weight); ly += dy
note('6 只装展示盒 · 刀版 v4（一片成型 · 撕开就是云朵）', 9, dy=12, weight='bold')
note('只有这一片，不用另外开模做卡片。合上是普通盒子；沿云朵线撕开，后半个盖子翻起来就是头卡', 4.6, SOFT, 13)
for k, v in [('装法', f'6 个单盒（{BW} × {BD} × {BH}）立着放，正面朝前，3 × 2'),
             ('内腔', f'{L:g} × {D:g} mm，后墙 {Hb:g}，前墙 {hf:g}'),
             ('合上外尺寸（约）', f'{L + 2*t:.0f} × {D + 2*t:.0f} × {Hb + t:.0f} mm'),
             ('头卡（翻起来）', f'宽 {HC.W:.0f}，两边高 {perf[0][1]:.0f}，玩偶头顶最高 {max(v for _, v in perf):.0f} mm'),
             ('陈列总高（约）', f'{Hb + max(v for _, v in perf):.0f} mm'),
             ('展开尺寸', f'{FLAT_W:.0f} × {FLAT_H:.0f} mm'),
             ('印刷', '外面 4 色；盖子里面（= 头卡正面）也要印 4 色'),
             ('纸材建议', 'E 瓦楞 1.5 mm 裱 250 g 铜版纸'),
             ('状态', '结构参考稿，请盒厂按纸厚出生产刀版')]:
    text(LX, ly, k, 4, SOFT, anchor='start'); text(LX + 42, ly, v, 4, anchor='start'); ly += 7.5
ly += 4
for col, dd, lb in [(RED, None, '全切 CUT'), (BLUE, '3 1.8', '压线 CREASE'), (PERF, '2.2 1.2', '点断线 PERFORATION（撕开线）')]:
    line(LX, ly - 1.5, LX + 18, ly - 1.5, stroke=col, dash=dd, sw=0.6); text(LX + 23, ly, lb, 4, anchor='start'); ly += 8

# 示意（1:5）
k = 0.2
def sketch_front(ox, oy):
    W2 = (L + 2 * t) * k
    # 头卡：盖子后半片翻起来
    hd = 'M' + ' L'.join(f'{ox + u * k:.2f},{oy - (Hb + v) * k:.2f}' for u, v in perf)
    hd += f' L{ox + W2:.2f},{oy - Hb * k:.2f} L{ox:.2f},{oy - Hb * k:.2f} Z'
    path(hd, stroke=INK, fill='#cfe7f6', sw=0.35)
    for i in range(3):
        o.append(f'<rect x="{ox + (2 + i * BW) * k:.2f}" y="{oy - BH * k:.2f}" width="{BW * k:.2f}" height="{BH * k:.2f}" fill="#fff6df" stroke="{INK}" stroke-width="0.25"/>')
    o.append(f'<rect x="{ox:.2f}" y="{oy - hf * k:.2f}" width="{W2:.2f}" height="{hf * k:.2f}" fill="#f6c453" stroke="{INK}" stroke-width="0.35"/>')
    line(ox - 6, oy, ox + W2 + 6, oy, stroke=INK, sw=0.3)
    text(ox + W2 / 2, oy + 7, '正面（陈列中）：前面 6 盒，后面是撕出来的云朵头卡', 3.4, SOFT)
def sketch_side(ox, oy):
    pts = [(ox + z * k, oy - h * k) for z, h in SW]
    d2 = f'M{ox:.2f},{oy:.2f} L{pts[0][0]:.2f},{pts[0][1]:.2f} C{pts[1][0]:.2f},{pts[1][1]:.2f} {pts[2][0]:.2f},{pts[2][1]:.2f} {pts[3][0]:.2f},{pts[3][1]:.2f} L{ox + D * k:.2f},{oy:.2f} Z'
    path(d2, stroke=INK, fill='#ffe680', sw=0.35)
    hmax = max(v for _, v in perf)
    o.append(f'<rect x="{ox - 1.5:.2f}" y="{oy - (Hb + hmax) * k:.2f}" width="1.5" height="{hmax * k:.2f}" fill="#8fb8e8"/>')
    o.append(f'<rect x="{ox + EZ1 * k:.2f}" y="{oy - (Hb + EH) * k:.2f}" width="{(EZ2 - EZ1) * k:.2f}" height="{EH * k:.2f}" fill="#f6c453" stroke="{INK}" stroke-width="0.25"/>')
    line(ox - 6, oy, ox + D * k + 10, oy, stroke=INK, sw=0.3)
    text(ox + D * k / 2, oy + 7, '侧面：耳朵立起来卡住头卡', 3.6, SOFT)
ly += 6; note('陈列时的样子（1:5 示意）', 5, weight='bold', dy=4)
base_y = ly + (Hb + 150) * k + 4
sketch_front(LX + 4, base_y)
sketch_side(LX + (L + 2 * t) * k + 30, base_y)
ly = base_y + 16

note('合上 → 陈列（三步）', 5, weight='bold', dy=8)
for s_ in ['【合上】6 个单盒立着放进托盘 → 两侧耳朵向里折平（插舌往下折）→ 盖子盖下，前盖板挡住前面，',
           '  三角翼沿 S 弧补满侧面，插舌插进前墙里面。云朵撕开线在盖子上面，看得到一圈虚线。',
           '【①撕】从笑脸指扣勾出插舌，打开盖子；沿云朵虚线把前半个盖子（连同前盖板）撕下来。',
           '【②翻】留下的后半个盖子往后翻起来，立成头卡（云朵和玩偶朝前）。',
           '【③锁】两侧耳朵往上翻立起来，耳朵上的插舌往后推，卡进头卡两侧的缺口，头卡就立稳了。']:
    note(s_, 3.7, dy=6.3)
ly += 4; note('给盒厂的说明', 5, weight='bold', dy=8)
for s in ['· 云朵线用点断线（建议 3 mm 切 / 1 mm 连，玩偶头部转弯处连点密一些），运输时不能自己裂开，手一撕就开。',
          '· 撕开线离玩偶印刷边缘留了约 3 mm 白边，撕歪一点也不会撕到图。',
          '· 头卡靠耳朵锁扣固定；如果白样不够稳，可以在头卡背面加一块折叠支撑脚（同一张纸里套切，不另开模）。',
          '· 铰链（后墙 ↔ 盖顶）会翻 90°，压线做深一点或加反压线。',
          '· 盖子里面要印头卡图（双面印）；只印外面的话，头卡朝前的是牛皮色 / 白色背面。',
          '· 曲线都是平滑弧线，制刀时保留圆角。',
          '· 先打白样：装 6 个真盒子试合盖、试撕、试立头卡，再定量产。']:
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
out = os.path.join(HERE, 'Budoudou-Display6-Dieline-v4.svg')
open(out, 'w', encoding='utf-8').write(svg)
print(out, f'page {PW} x {PH} mm, flat {FLAT_W:.0f} x {FLAT_H:.0f} mm')
