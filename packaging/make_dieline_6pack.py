#!/usr/bin/env python3
"""6 只装整盒（飞机盒 / FEFCO 0427 卷边插舌盒）刀版 SVG，单位 mm，1:1。
用法：python3 make_dieline_6pack.py [内长 内宽 内高 纸厚 输出.svg]
默认：6 个单盒（140 × 80 × 180）正面朝上平放，3 列 × 2 排 → 内腔 423 × 363 × 83，E 瓦楞 1.5 mm
"""
import sys

a = sys.argv[1:]
L, W, H, t = (float(x) for x in a[:4]) if len(a) >= 4 else (423, 363, 83, 1.5)
OUT = a[4] if len(a) >= 5 else 'Budoudou-6Pack-Mailer-Dieline.svg'

tt = t + 1                 # 内翻侧板比外板每边缩进
E = min(W / 2 - 15, 110)   # 耳片长
HS = H - 3 * t - 4         # 盖侧翼高
TK = min(H - 12, 70)       # 前插舌高
LIP = 2 * t + 1            # 盖前沿（包住正面双层）
TAB, TABD = 40, 8          # 锁扣宽、深
R = 8                      # 插舌圆角

M = 40                                      # 页边
X0 = M + 2 * H - t + TABD                   # 底面左上角
yH_rel = H + (W + 2 * t) + LIP + TK         # 底面上方的总高度
Y0 = M + 30 + yH_rel
x0, y0 = X0, Y0
xl, xr = x0 - 2 * t, x0 + L + 2 * t
yH = y0 - H
yLf = yH - (W + 2 * t)
yLip = yLf - LIP
yTk = yLip - TK
xt1, xt2 = x0 + 2 * t + 2, x0 + L - 2 * t - 2
yb = y0 + W + 2 * H - t
xiR, xiL = x0 + L + 2 * H - t, x0 - 2 * H + t
xc1, xc2 = x0 + L / 4, x0 + 3 * L / 4
yc1, yc2 = y0 + W / 4, y0 + 3 * W / 4

FLAT_W = (xiR + TABD) - (xiL - TABD)
FLAT_H = (yb + TABD) - yTk
PW = int(xiR + TABD + M + 330)
PH = int(max(yb + TABD + M + 20, 720))

RED, BLUE, INK, SOFT, GOLD = '#e03a4a', '#2f7fd6', '#333', '#8a8a8a', '#b8913a'
o = []
def path(d, stroke=RED, fill='none', sw=0.45, dash=None):
    o.append(f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"' + (f' stroke-dasharray="{dash}"' if dash else '') + '/>')
def line(x1, y1, x2, y2, **k): path(f'M{x1:.2f},{y1:.2f} L{x2:.2f},{y2:.2f}', **k)
def crease(x1, y1, x2, y2): line(x1, y1, x2, y2, stroke=BLUE, dash='3 1.8', sw=0.4)
def text(x, y, s, size=4, color=INK, anchor='middle', weight='normal', rot=None):
    tr = f' transform="rotate({rot} {x:.2f} {y:.2f})"' if rot else ''
    o.append(f'<text x="{x:.2f}" y="{y:.2f}" font-size="{size}" fill="{color}" text-anchor="{anchor}" font-weight="{weight}"{tr}>{s}</text>')
def P(*pts): return ' '.join(f'L{x:.2f},{y:.2f}' for x, y in pts)

# ---------- 全切外轮廓（红，一整圈） ----------
d = [f'M{xt1:.2f},{yTk + R:.2f} Q{xt1:.2f},{yTk:.2f} {xt1 + R:.2f},{yTk:.2f}',
     P((xt2 - R, yTk)), f'Q{xt2:.2f},{yTk:.2f} {xt2:.2f},{yTk + R:.2f}',
     P((xt2, yLip), (xr, yLip), (xr, yLf)),                                                   # 插舌、盖前沿右端
     P((xr, yLf + 3), (xr + HS, yLf + 18), (xr + HS, yH - 18), (xr, yH - 3), (xr, yH)),       # 右盖侧翼
     P((x0 + L, yH), (x0 + L, yH + 2), (x0 + L + E - 10, yH + 2), (x0 + L + E, yH + 12),
       (x0 + L + E, y0 - 2), (x0 + L, y0 - 2), (x0 + L, y0)),                                  # 背面右耳片
     P((x0 + L + H, y0), (x0 + L + H, y0 + tt), (xiR - 5, y0 + tt), (xiR, y0 + tt + 5),
       (xiR, yc1 - TAB / 2), (xiR + TABD, yc1 - TAB / 2 + 3), (xiR + TABD, yc1 + TAB / 2 - 3), (xiR, yc1 + TAB / 2),
       (xiR, yc2 - TAB / 2), (xiR + TABD, yc2 - TAB / 2 + 3), (xiR + TABD, yc2 + TAB / 2 - 3), (xiR, yc2 + TAB / 2),
       (xiR, y0 + W - tt - 5), (xiR - 5, y0 + W - tt), (x0 + L + H, y0 + W - tt), (x0 + L + H, y0 + W), (x0 + L, y0 + W)),  # 右侧板（外 + 内翻）
     P((x0 + L, y0 + W + 2), (x0 + L + E, y0 + W + 2), (x0 + L + E, y0 + W + H - 12),
       (x0 + L + E - 10, y0 + W + H - 2), (x0 + L, y0 + W + H - 2), (x0 + L, y0 + W + H)),    # 正面右耳片
     P((x0 + L - tt, y0 + W + H), (x0 + L - tt, yb - 5), (x0 + L - tt - 5, yb),
       (xc2 + TAB / 2, yb), (xc2 + TAB / 2 - 3, yb + TABD), (xc2 - TAB / 2 + 3, yb + TABD), (xc2 - TAB / 2, yb),
       (xc1 + TAB / 2, yb), (xc1 + TAB / 2 - 3, yb + TABD), (xc1 - TAB / 2 + 3, yb + TABD), (xc1 - TAB / 2, yb),
       (x0 + tt + 5, yb), (x0 + tt, yb - 5), (x0 + tt, y0 + W + H), (x0, y0 + W + H)),        # 正面内翻板
     P((x0, y0 + W + H - 2), (x0 - E + 10, y0 + W + H - 2), (x0 - E, y0 + W + H - 12),
       (x0 - E, y0 + W + 2), (x0, y0 + W + 2), (x0, y0 + W)),                                  # 正面左耳片
     P((x0 - H, y0 + W), (x0 - H, y0 + W - tt), (xiL + 5, y0 + W - tt), (xiL, y0 + W - tt - 5),
       (xiL, yc2 + TAB / 2), (xiL - TABD, yc2 + TAB / 2 - 3), (xiL - TABD, yc2 - TAB / 2 + 3), (xiL, yc2 - TAB / 2),
       (xiL, yc1 + TAB / 2), (xiL - TABD, yc1 + TAB / 2 - 3), (xiL - TABD, yc1 - TAB / 2 + 3), (xiL, yc1 - TAB / 2),
       (xiL, y0 + tt + 5), (xiL + 5, y0 + tt), (x0 - H, y0 + tt), (x0 - H, y0), (x0, y0)),     # 左侧板
     P((x0, y0 - 2), (x0 - E, y0 - 2), (x0 - E, yH + 12), (x0 - E + 10, yH + 2), (x0, yH + 2), (x0, yH), (xl, yH)),  # 背面左耳片
     P((xl, yH - 3), (xl - HS, yH - 18), (xl - HS, yLf + 18), (xl, yLf + 3), (xl, yLf), (xl, yLip), (xt1, yLip)) + ' Z']  # 左盖侧翼
path(' '.join(d), sw=0.5)

# 锁扣插槽（全切）
for xc in (xc1, xc2):
    path(f'M{xc - TAB/2 + 1:.2f},{y0 + W - 2*t - 3:.2f} h{TAB - 2:.2f} v3 h{-(TAB - 2):.2f} Z')
for yc in (yc1, yc2):
    path(f'M{x0 + 2*t:.2f},{yc - TAB/2 + 1:.2f} h3 v{TAB - 2:.2f} h-3 Z')
    path(f'M{x0 + L - 2*t - 3:.2f},{yc - TAB/2 + 1:.2f} h3 v{TAB - 2:.2f} h-3 Z')
# 正面手指缺口（跨在正面翻折线上）
cx, cy = x0 + L / 2, y0 + W + H
path(f'M{cx - 14:.2f},{cy:.2f} A14,14 0 0 1 {cx + 14:.2f},{cy:.2f} A14,14 0 0 1 {cx - 14:.2f},{cy:.2f} Z')

# ---------- 压线（蓝虚线） ----------
crease(x0, y0, x0 + L, y0); crease(x0, y0 + W, x0 + L, y0 + W)
crease(x0, y0, x0, y0 + W); crease(x0 + L, y0, x0 + L, y0 + W)
crease(x0, yH, x0 + L, yH)                                            # 背面 → 盖
crease(xl, yLf, xr, yLf); crease(xt1, yLip, xt2, yLip)                # 盖前沿、插舌
crease(xl, yLf + 3, xl, yH - 3); crease(xr, yLf + 3, xr, yH - 3)      # 盖侧翼
for xx in (x0, x0 + L):
    crease(xx, yH + 2, xx, y0 - 2); crease(xx, y0 + W + 2, xx, y0 + W + H - 2)   # 耳片
crease(x0 - H, y0 + tt, x0 - H, y0 + W - tt); crease(x0 + L + H, y0 + tt, x0 + L + H, y0 + W - tt)  # 侧板卷边
crease(x0 + tt, y0 + W + H, cx - 14, y0 + W + H); crease(cx + 14, y0 + W + H, x0 + L - tt, y0 + W + H)  # 正面卷边

# ---------- 面板名称 ----------
mid = lambda a, b: (a + b) / 2
lab = [((x0 + L / 2, mid(yLf, yH) - 6), '盖面 LID（外表面 · 主视觉）', 9, GOLD),
       ((x0 + L / 2, mid(yLf, yH) + 8), '打开后看到 6 个盲盒正面', 4.5, SOFT),
       ((x0 + L / 2, mid(yTk, yLip) + 2), '插舌 TUCK（插进正面里层）', 4.5, INK),
       ((x0 + L / 2, mid(yH, y0) + 2), '背面 BACK', 6, INK),
       ((x0 + L / 2, mid(y0, y0 + W) - 6), '底面 BASE', 9, INK),
       ((x0 + L / 2, mid(y0, y0 + W) + 8), '内面朝上时 6 个单盒 3 × 2 平放在这里', 4.5, SOFT),
       ((x0 + L / 2, mid(y0 + W, y0 + W + H) + 2), '正面 FRONT（外）', 6, INK),
       ((x0 + L / 2, mid(y0 + W + H, yb) + 2), '正面内翻板（卷进去，锁扣插入底面）', 4.5, INK)]
for (x, y), s, sz, col in lab: text(x, y, s, sz, col, weight='bold' if sz >= 6 else 'normal')
# 展开图是「外面朝上」看的，和折好后从正面看左右相反：展开图左边那块是盒子的右侧
for xs, nm in ((mid(x0 - H, x0), '右侧板（外）'), (mid(xiL, x0 - H), '右侧内翻板'), (mid(x0 + L, x0 + L + H), '左侧板（外）'), (mid(x0 + L + H, xiR), '左侧内翻板')):
    text(xs, y0 + W / 2, nm, 4.5, rot=-90)
for xs in (x0 - E / 2, x0 + L + E / 2):
    text(xs, mid(yH, y0) + 1.5, '耳片', 3.6, SOFT); text(xs, mid(y0 + W, y0 + W + H) + 1.5, '耳片', 3.6, SOFT)
for xs in (xl - HS / 2, xr + HS / 2): text(xs, mid(yLf, yH), '盖侧翼', 4, SOFT, rot=-90)

# ---------- 尺寸标注 ----------
def dim_h(x1, x2, y, s):
    line(x1, y, x2, y, stroke=INK, sw=0.2); line(x1, y - 2, x1, y + 2, stroke=INK, sw=0.2); line(x2, y - 2, x2, y + 2, stroke=INK, sw=0.2)
    text(mid(x1, x2), y - 1.5, s, 3.6)
def dim_v(x, y1, y2, s):
    line(x, y1, x, y2, stroke=INK, sw=0.2); line(x - 2, y1, x + 2, y1, stroke=INK, sw=0.2); line(x - 2, y2, x + 2, y2, stroke=INK, sw=0.2)
    text(x - 1.5, mid(y1, y2), s, 3.6, rot=-90)
dim_h(x0, x0 + L, y0 + 14, f'内长 {L:g}')
dim_v(x0 + 14, y0, y0 + W, f'内宽 {W:g}')
dim_v(x0 + L - 14, y0 + W, y0 + W + H, f'高 {H:g}')
dim_h(xiL - TABD, xiR + TABD, yb + TABD + 14, f'展开宽 {FLAT_W:.0f}')
dim_v(xiR + TABD + 16, yTk, yb + TABD, f'展开高 {FLAT_H:.0f}')
text(M, M + 6, '外面朝上（印刷面）OUTSIDE VIEW · 左右按「站在正面看盒子」命名', 4, SOFT, anchor='start')

# ---------- 右侧说明 ----------
LX = xiR + TABD + 40; ly = M + 14
def note(s, size=4, color=INK, dy=7, weight='normal'):
    global ly; text(LX, ly, s, size, color, anchor='start', weight=weight); ly += dy
note('6 只装整盒 · 飞机盒刀版（白样打样稿 v1）', 9, dy=12, weight='bold')
note('Budoudou 盲盒整盒 · 一盒 6 个单盒', 5, SOFT, 13)
area = FLAT_W * FLAT_H * 0.78
for k, v in [('盒型', 'FEFCO 0427 卷边插舌飞机盒 · 一片成型，不用胶水'),
             ('装法', '6 个单盒（140 × 80 × 180）正面朝上平放，3 列 × 2 排'),
             ('内腔', f'{L:g} × {W:g} × {H:g} mm（长 × 宽 × 高）'),
             ('成盒外尺寸（约）', f'{L + 4*t:.0f} × {W + 4*t:.0f} × {H + 2*t:.0f} mm'),
             ('展开尺寸', f'{FLAT_W:.0f} × {FLAT_H:.0f} mm'),
             ('纸材建议', f'E 瓦楞 {t:g} mm，外裱 250 g 铜版纸彩印 + 哑膜'),
             ('整盒重量（估）', f'纸盒约 {area/1e6*600:.0f} g + 6 个盲盒'),
             ('状态', '白样打样稿，不是量产定稿 · 请盒厂按纸厚复核')]:
    text(LX, ly, k, 4, SOFT, anchor='start'); text(LX + 44, ly, v, 4, anchor='start'); ly += 7.5
ly += 5; note('线型 LEGEND', 5, weight='bold', dy=8)
for col, dd, lb in [(RED, None, '全切 CUT（红色实线）'), (BLUE, '3 1.8', '压线 CREASE（蓝色虚线）')]:
    line(LX, ly - 1.5, LX + 18, ly - 1.5, stroke=col, dash=dd, sw=0.6); text(LX + 23, ly, lb, 4, anchor='start'); ly += 8
line(LX, ly - 1.5, LX + 18, ly - 1.5, stroke=INK, sw=0.2); text(LX + 23, ly, '尺寸和文字（不出刀，制刀时删除）', 4, anchor='start'); ly += 13
note('折盒顺序', 5, weight='bold', dy=8)
for s in ['1. 正面外板立起，两边耳片向内折 90°。',
          '2. 左右侧板立起，压住耳片；内翻板向里卷，锁扣插进底面插槽。',
          '3. 正面内翻板向里卷，两个锁扣插进底面前沿插槽。',
          '4. 背面立起，两边耳片向内折，夹在侧板里层。',
          '5. 放入 6 个盲盒（正面朝上）。',
          '6. 盖子合上：盖侧翼插进左右侧板内侧，前插舌插进正面里层。',
          '7. 开盒：手指从正面中间的半圆缺口勾起盖子。']:
    note(s, 3.8, dy=6.5)
ly += 6; note('给盒厂和设计师的说明', 5, weight='bold', dy=8)
for s in ['· 这是结构参考稿。压线位置、卷边余量、锁扣松紧请盒厂按实际纸厚补偿，',
          '  一般盒厂会按这个尺寸用自己的软件重出生产刀版。',
          '· 内腔按单盒外尺寸 140 × 80 × 180 留了约 1 mm / 每盒 的松量；',
          '  单盒尺寸改了，用 make_dieline_6pack.py 改参数重出。',
          '· 想要立着放（打开看到 6 个盒顶），内腔改成 284 × 244 × 182 重出即可。',
          '· 设计师排版时沿全切线外扩 3 mm 出血；盖面是主视觉，正面可印「6 只装 / Coffret de 6」。',
          '· 法规：盒面要有法语，法语不得比其他语言小（魁北克法语宪章）；',
          '  整盒外面也要有净含量（6 件 / 6 units）和经销商名称地址。',
          '· 先打一个白样，装 6 个真盒子试合盖、试开，再定量产。']:
    note(s, 3.6, dy=6)
ry = PH - 30
line(LX, ry, LX + 100, ry, stroke=INK, sw=0.3)
for i in range(0, 101):
    hh = 4 if i % 10 == 0 else (2.5 if i % 5 == 0 else 1.5)
    line(LX + i, ry, LX + i, ry - hh, stroke=INK, sw=0.15)
    if i % 10 == 0: text(LX + i, ry + 5, str(i), 3)
text(LX, ry - 9, '100 mm 校验标尺：打印选「实际大小 / 100%」，量得 100 mm 才是 1:1。', 3.6, anchor='start')

svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{PW}mm" height="{PH}mm" viewBox="0 0 {PW} {PH}" '
       f'font-family="WenQuanYi Zen Hei, Noto Sans CJK SC, PingFang SC, Microsoft YaHei, sans-serif">'
       f'<rect width="{PW}" height="{PH}" fill="#fff"/>' + ''.join(o) + '</svg>')
open(OUT, 'w', encoding='utf-8').write(svg)
print(f'{OUT}: page {PW} x {PH} mm, unfolded {FLAT_W:.0f} x {FLAT_H:.0f} mm')
