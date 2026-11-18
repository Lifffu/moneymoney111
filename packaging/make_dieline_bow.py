#!/usr/bin/env python3
"""蝴蝶结插片 + 双面胶封口 + 红色撕拉线 盲盒刀版（参考样盒视频）。单位 mm，1:1。
用法：python3 make_dieline_bow.py 140 80 180 out.svg"""
import sys
W, D, H = (float(x) for x in sys.argv[1:4]) if len(sys.argv) > 4 else (140, 80, 180)
OUT = sys.argv[4] if len(sys.argv) > 4 else 'dieline_bow.svg'
G, LID, TONGUE, DUST, BOW = 12, D + 0.5, 25, 40, D - 2
PW, PH = 841, 594
X0 = 40; Y0 = 30 + LID + TONGUE
xL, xF, xR, xB, xE = X0 + G, X0 + G + D, X0 + G + D + W, X0 + G + 2 * D + W, X0 + G + 2 * D + 2 * W
yT, yBt = Y0, Y0 + H
TOT_W, TOT_H = xE - X0, 2 * (LID + TONGUE) + H
RED, BLUE, MAG, GREY, INK, SOFT, TAPE, TEAR = '#e03a4a', '#2f7fd6', '#c2189b', '#c9c9c9', '#333', '#8a8a8a', '#9fc3ea', '#e8505b'
o = []
def path(d, stroke=RED, fill='none', sw=0.4, dash=None, op=1):
    o.append(f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" opacity="{op}"' + (f' stroke-dasharray="{dash}"' if dash else '') + '/>')
def line(x1, y1, x2, y2, **k): path(f'M{x1},{y1} L{x2},{y2}', **k)
def rect(x, y, w, h, fill=GREY, op=1): o.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{fill}" opacity="{op}"/>')
def text(x, y, s, size=3.2, color=INK, anchor='middle', weight='normal', rot=None):
    t = f' transform="rotate({rot} {x} {y})"' if rot else ''
    o.append(f'<text x="{x}" y="{y}" font-size="{size}" fill="{color}" text-anchor="{anchor}" font-weight="{weight}"{t}>{s}</text>')
cx = lambda a, b: (a + b) / 2

def bow_pts(a, b, y, s):
    """蝴蝶结插片轮廓点（a<b，从左压线点到右压线点）。y 为压线，s=-1 向上 / +1 向下"""
    m = cx(a, b)
    def quad(p0, p1, p2, n=8):
        return [((1-t)**2*p0[0] + 2*(1-t)*t*p1[0] + t*t*p2[0], (1-t)**2*p0[1] + 2*(1-t)*t*p1[1] + t*t*p2[1]) for t in [i/n for i in range(1, n+1)]]
    P = [(a+4, 0), (a+4, 36), (a+26, 46), (a+10, 64)]
    P += quad((a+10, 64), (a+6, BOW-4), (a+16, BOW))
    P += [(a+30, BOW), (m-12, BOW-14), (m-8, BOW-4)]
    P += quad((m-8, BOW-4), (m, BOW+1), (m+8, BOW-4))
    P += [(m+12, BOW-14), (b-30, BOW), (b-16, BOW)]
    P += quad((b-16, BOW), (b-6, BOW-4), (b-10, 64))
    P += [(b-26, 46), (b-4, 36), (b-4, 0)]
    return [(x, y + s * v) for x, v in P]
def pts_path(P): return ' '.join(f'L{x:.2f},{yy:.2f}' for x, yy in P)

def dust(x0, x1, y, s, slot_x=None):
    Y = lambda v: y + s * v
    d = f'L{x0+2},{Y(0)} L{x0+6},{Y(DUST)} '
    if slot_x is not None:   # 锁扣槽：和蝴蝶结两侧的 V 口对位
        d += f'L{slot_x-1.2},{Y(DUST)} L{slot_x-1.2},{Y(DUST-16)} L{slot_x+1.2},{Y(DUST-16)} L{slot_x+1.2},{Y(DUST)} '
    return d + f'L{x1-6},{Y(DUST)} L{x1-2},{Y(0)} L{x1},{Y(0)}'

# ---------- 涂胶 / 贴料 ----------
rect(X0 + 1.5, yT + 6, G - 4, H - 12)                                   # 侧粘口（盒厂糊盒）
rect(xB + 6, yBt + LID + 3, W - 12, TONGUE - 7)                          # 底部封口舌：盒厂预粘
text(cx(xB, xE), yBt + LID + 14, '底封口舌 · 盒厂涂胶预粘（灰色）', 2.6)
# 顶部封口舌内面：3M 9448A 双面胶（贴料，不出刀）
rect(xB + 6, yT - LID - TONGUE + 4, W - 12, 15, fill=TAPE, op=.7)
text(cx(xB, xE), yT - LID - TONGUE + 10, '3M 9448A 双面胶 15 mm（贴在内面 · 离型纸先不撕）', 2.6)
text(cx(xB, xE), yT - LID - TONGUE + 15, '封盒时撕掉离型纸，封口舌向下压在正面顶部', 2.3, SOFT)
# 红色撕拉线（内面贴料）
tear_y = yT - 8
rect(xB, tear_y - 2.5, W, 5, fill=TEAR, op=.55)
text(cx(xB, xE), tear_y - 4, '红色撕拉线 5 mm（贴在内面，距压线 8 mm）· 从右侧拉手撕开 ←', 2.4)

# ---------- 全切外轮廓 ----------
d = [f'M{xL},{yT} L{X0},{yT+4} L{X0},{yBt-4} L{xL},{yBt}']
d.append(dust(xL, xF, yBt, +1))
d.append(pts_path(bow_pts(xF, xR, yBt, +1)) + f' L{xR},{yBt}')
d.append(dust(xR, xB, yBt, +1))
d.append(f'L{xB},{yBt+LID} L{xB+3},{yBt+LID+TONGUE} L{xE-3},{yBt+LID+TONGUE} L{xE},{yBt+LID} L{xE},{tear_y+2.5} '
         f'L{xE+6},{tear_y+2.5} A2.5,2.5 0 0 0 {xE+6},{tear_y-2.5} L{xE},{tear_y-2.5} '
         f'L{xE},{yT-LID} L{xE-3},{yT-LID-TONGUE} L{xB+3},{yT-LID-TONGUE} L{xB},{yT-LID} L{xB},{yT}')
d.append(dust(xB, xR, yT, -1, slot_x=xR + 44).replace(f'L{xB+2}', f'L{xB-2}').replace(f'L{xB+6}', f'L{xB-6}').replace(f'L{xR-6}', f'L{xR+6}').replace(f'L{xR-2}', f'L{xR+2}'))
# 上一行把右侧防尘翼反向画（从背面往正面走）
d.append(f'L{xR},{yT} ' + pts_path(list(reversed(bow_pts(xF, xR, yT, -1)))) + f' L{xF},{yT}')
d.append(dust(xF, xL, yT, -1, slot_x=xF - 44).replace(f'L{xF+2}', f'L{xF-2}').replace(f'L{xF+6}', f'L{xF-6}').replace(f'L{xL-6}', f'L{xL+6}').replace(f'L{xL-2}', f'L{xL+2}'))
d.append('Z')
path(' '.join(d))
# 撕拉线两端起撕口（V 形小切口）
line(xB, tear_y - 2.5, xB + 3, tear_y, sw=0.4); line(xB, tear_y + 2.5, xB + 3, tear_y, sw=0.4)

# ---------- 压线 ----------
dash = '2.5 1.5'
for x in (xL, xF, xR, xB): line(x, yT, x, yBt, stroke=BLUE, dash=dash)
for y in (yT, yBt): line(xL, y, xE, y, stroke=BLUE, dash=dash)
line(xB, yT - LID, xE, yT - LID, stroke=BLUE, dash=dash); line(xB, yBt + LID, xE, yBt + LID, stroke=BLUE, dash=dash)

# ---------- 文字 ----------
text(cx(xL, xF), yT + H/2, '左侧 LEFT', 5); text(cx(xL, xF), yT + H/2 + 6, f'{D:g} × {H:g}', 3, SOFT)
text(cx(xF, xR), yT + H/2 - 2, '正面 FRONT', 7, weight='bold'); text(cx(xF, xR), yT + H/2 + 5, '主视觉 · 顶部 25 mm 会被封口舌盖住', 3, SOFT); text(cx(xF, xR), yT + H/2 + 10, f'{W:g} × {H:g}', 3, SOFT)
text(cx(xR, xB), yT + H/2, '右侧 RIGHT', 5); text(cx(xR, xB), yT + H/2 + 6, f'{D:g} × {H:g}', 3, SOFT)
text(cx(xB, xE), yT + H/2 - 2, '背面 BACK', 6); text(cx(xB, xE), yT + H/2 + 5, '17 款一览 · 概率 · 法语标签', 3, SOFT); text(cx(xB, xE), yT + H/2 + 10, f'{W:g} × {H:g}', 3, SOFT)
text(X0 + G/2, yT + H/2, '侧粘口 GLUE 12', 2.8, rot=-90)
text(cx(xF, xR), yT - 30, '蝴蝶结插片（顶）', 4.2); text(cx(xF, xR), yT - 24, '向内折平做「内盖」· 正面印图案，撕开后第一眼看到', 2.5, SOFT)
text(cx(xF, xR), yBt + 30, '蝴蝶结插片（底）', 4.2); text(cx(xF, xR), yBt + 36, '向内折平 · 被底盖压住', 2.5, SOFT)
for a, b, y in [(xL, xF, yT - 20), (xR, xB, yT - 20)]:
    text(cx(a, b), y, '防尘翼 DUST 40', 2.6); text(cx(a, b), y + 4, '带锁扣槽，卡住蝴蝶结 V 口', 2.2, SOFT)
for a, b in [(xL, xF), (xR, xB)]: text(cx(a, b), yBt + 22, '底防尘翼 40', 2.6)
text(cx(xB, xE), yT - LID/2 - 2, '顶盖 LID', 4.5); text(cx(xB, xE), yT - LID/2 + 4, f'{W:g} × {LID:g} · 连在背面', 2.8, SOFT)
text(cx(xB, xE), yBt + LID/2, '底盖 BOTTOM', 4.5); text(cx(xB, xE), yBt + LID/2 + 6, f'{W:g} × {LID:g}', 2.8, SOFT)
text(xE + 9, tear_y + 1, '拉手', 2.4, anchor='start')

# ---------- 尺寸 ----------
yd = yBt + LID + TONGUE + 10
for a, b, lab in [(X0, xL, G), (xL, xF, D), (xF, xR, W), (xR, xB, D), (xB, xE, W)]:
    line(a, yd, b, yd, stroke=INK, sw=0.2); line(a, yd-2, a, yd+2, stroke=INK, sw=0.2); line(b, yd-2, b, yd+2, stroke=INK, sw=0.2)
    text(cx(a, b), yd - 1.5, f'{lab:g}', 3)
line(X0, yd + 8, xE, yd + 8, stroke=INK, sw=0.2); text(cx(X0, xE), yd + 12, f'展开宽 {TOT_W:g}（右侧拉手另外凸出 8.5）', 3.2)
xd = xE + 22
segs = [(yT - LID - TONGUE, yT - LID, TONGUE), (yT - LID, yT, LID), (yT, yBt, H), (yBt, yBt + LID, LID), (yBt + LID, yBt + LID + TONGUE, TONGUE)]
for a, b, lab in segs:
    line(xd, a, xd, b, stroke=INK, sw=0.2); line(xd-2, a, xd+2, a, stroke=INK, sw=0.2); line(xd-2, b, xd+2, b, stroke=INK, sw=0.2)
    text(xd + 4, cx(a, b), f'{lab:g}', 3, rot=-90)
text(xd + 10, cx(yT - LID - TONGUE, yBt + LID + TONGUE), f'展开高 {TOT_H:g}', 3.2, rot=-90)
text(X0, 14, '外面朝上（印刷面）OUTSIDE VIEW · 以站在正面看盒子时的左右命名 · 蓝色/红色色块是内面贴料，不出刀', 3, SOFT, anchor='start')

# ---------- 说明 ----------
LX = xd + 22; ly = 22
def note(s, size=3.0, color=INK, dy=5, weight='normal'):
    global ly; text(LX, ly, s, size, color, anchor='start', weight=weight); ly += dy
area = (G + 2*D + 2*W) * H + 2 * (W * BOW * 0.8 + 2 * (D - 6) * DUST + W * (LID + TONGUE))
note('蝴蝶结盲盒刀版 · 白样打样稿 v4', 7, dy=9, weight='bold')
note('Budoudou · 参考样盒：蝴蝶结插片 + 双面胶封口 + 红色撕拉线', 3.8, SOFT, 9)
for k, v in [('成盒外尺寸', f'{W:g} × {D:g} × {H:g} mm（宽 × 厚 × 高）'), ('展开尺寸', f'{TOT_W:g} × {TOT_H:g} mm'),
             ('比例 / 单位', '1:1 · mm · 页面 A1 横向 841 × 594'), ('纸材', '暂按 350 g 白卡 ≈ 0.45 mm'),
             ('单盒重量（估）', f'约 {area/1e6*350:.0f} g（双面胶 + 撕拉线另加 1–2 g）'), ('状态', '白样打样稿，不是量产定稿 · 2026-11-18')]:
    text(LX, ly, k, 3.1, SOFT, anchor='start'); text(LX + 32, ly, v, 3.1, anchor='start'); ly += 5.5
ly += 3; note('线型 LEGEND', 4, weight='bold', dy=6)
for col, dd, lab in [(RED, None, '全切 CUT（红色实线）'), (BLUE, '2.5 1.5', '压线 CREASE（蓝色虚线）')]:
    line(LX, ly-1, LX+16, ly-1, stroke=col, dash=dd, sw=0.5); text(LX+20, ly, lab, 3.1, anchor='start'); ly += 6
for col, op, lab in [(GREY, 1, '涂胶区（盒厂糊盒 / 预粘，不上光不覆膜）'), (TAPE, .7, '双面胶贴料（内面，不出刀）'), (TEAR, .55, '红色撕拉线贴料（内面，不出刀）')]:
    rect(LX, ly - 3.5, 16, 4, fill=col, op=op); text(LX+20, ly, lab, 3.1, anchor='start'); ly += 6
ly += 3; note('封盒与开盒顺序', 4, weight='bold', dy=6)
for s in ['1. 盒厂：侧粘口糊盒；底部 = 底防尘翼 → 蝴蝶结（底）→ 底盖 + 封口舌涂胶预粘，平叠出货。',
          '2. 装入：小崽 + NFC 贴纸封进银色铝箔袋，从顶部放进盒子。',
          '3. 顶部：两侧防尘翼向内 → 蝴蝶结插片向内折平，两侧 V 口卡进防尘翼锁扣槽。',
          '4. 顶盖（连在背面）盖下，撕掉双面胶离型纸，封口舌压在正面顶部 25 mm → 封死。',
          '5. 开盒：拉右侧红色拉手，沿撕拉线撕开 → 顶盖掀起，露出蝴蝶结 → 抽出蝴蝶结取出小崽。']:
    note(s, 2.8, dy=4.8)
ly += 3; note('给盒厂的说明 · 请按实物样盒核对', 4, weight='bold', dy=6)
for s in ['· 本版是按样盒视频还原的结构，尺寸改为 140 × 80 × 180。蝴蝶结造型、锁扣槽位置请按样盒实物微调。',
          '· 双面胶型号沿用样盒的 3M 9448A，宽度 15 mm；撕拉线 5 mm 红色，盒厂常规备料即可。',
          '· 撕拉线左端有 V 形起撕口，右端拉手凸出 8.5 mm（全切）。',
          '· 正面顶部 25 mm 会被封口舌盖住，主图避开这一条；封口舌外面可印「撕开 · Ouvrir ici」。',
          '· 设计师排版时沿全切线外扩 3 mm 出血。',
          '· 先用最宽的一只毛绒（蜜桃 / 大象）连铝箔袋试装、试撕，确认后再出量产刀版。',
          '· 盒面文字要有法语，法语不得比其他语言小（魁北克法语宪章）。']:
    note(s, 2.8, dy=4.8)
ry = PH - 24
line(LX, ry, LX + 100, ry, stroke=INK, sw=0.3)
for i in range(101):
    hh = 4 if i % 10 == 0 else (2.5 if i % 5 == 0 else 1.5)
    line(LX + i, ry, LX + i, ry - hh, stroke=INK, sw=0.15)
    if i % 10 == 0: text(LX + i, ry + 4, str(i), 2.4)
text(LX, ry - 8, '100 mm 校验标尺：打印选「实际大小 / 100%」，量得 100 mm 才是 1:1。', 3, anchor='start')

svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{PW}mm" height="{PH}mm" viewBox="0 0 {PW} {PH}" '
       f'font-family="WenQuanYi Zen Hei, Noto Sans CJK SC, PingFang SC, Microsoft YaHei, sans-serif">'
       f'<rect width="{PW}" height="{PH}" fill="#fff"/>' + ''.join(o) + '</svg>')
open(OUT, 'w', encoding='utf-8').write(svg)
print(f'{OUT}: {TOT_W:g} x {TOT_H:g} mm, est {area/1e6*350:.1f} g')
