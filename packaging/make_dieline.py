#!/usr/bin/env python3
"""生成撕拉盒刀版 SVG（单位 mm，1:1）。用法：python3 make_dieline.py 140 80 180 out.svg"""
import sys

W, D, H = (float(x) for x in sys.argv[1:4]) if len(sys.argv) > 4 else (140, 80, 180)
OUT = sys.argv[4] if len(sys.argv) > 4 else 'dieline.svg'
G = 12          # 侧粘口
LID = D + 0.5   # 外盖（含 0.5 纸厚余量）
SEAL = 20       # 封口舌
TUCK = 20       # 蝶形插舌
DUSTT, DUSTT2 = 30, 20   # 顶部阶梯防尘翼 30 → 20
DUSTB = 30      # 底防尘翼
INB = 38        # 底内翼
STRIP, STRIP_OFF, PULL = 6, 6, 8
PW, PH = 841, 594  # A1 横向

X0 = 40; Y0 = 32 + LID + SEAL
xL, xF, xR, xB, xE = X0 + G, X0 + G + D, X0 + G + D + W, X0 + G + 2 * D + W, X0 + G + 2 * D + 2 * W
yT, yBt = Y0, Y0 + H
TOT_W = xE - X0; TOT_H = LID + SEAL + H + D

RED, BLUE, MAG, GREY, INK, SOFT = '#e03a4a', '#2f7fd6', '#c2189b', '#c9c9c9', '#333', '#8a8a8a'
o = []
def path(d, stroke=RED, fill='none', sw=0.35, dash=None):
    o.append(f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"' + (f' stroke-dasharray="{dash}"' if dash else '') + '/>')
def line(x1, y1, x2, y2, **k): path(f'M{x1},{y1} L{x2},{y2}', **k)
def rect(x, y, w, h, fill=GREY): o.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{fill}"/>')
def text(x, y, s, size=3.2, color=INK, anchor='middle', weight='normal', rot=None):
    t = f' transform="rotate({rot} {x} {y})"' if rot else ''
    o.append(f'<text x="{x}" y="{y}" font-size="{size}" fill="{color}" text-anchor="{anchor}" font-weight="{weight}"{t}>{s}</text>')

# ---------- 涂胶区（灰） ----------
rect(X0 + 1.5, yT + 6, G - 4, H - 12)                       # 侧粘口
rect(xB + 3, yT + 3, W - 6, 16)                             # 封口舌粘合区（背面顶部）
path(f'M{xL+2},{yBt} L{xL+6},{yBt+DUSTB} L{xF-6},{yBt+DUSTB} L{xF-2},{yBt} Z', stroke='none', fill=GREY)
path(f'M{xR+2},{yBt} L{xR+6},{yBt+DUSTB} L{xB-6},{yBt+DUSTB} L{xB-2},{yBt} Z', stroke='none', fill=GREY)
rect(xF + 1.5, yBt + 1, W - 3, INB - 2)

# ---------- 全切外轮廓（红） ----------
d = []
d.append(f'M{xL},{yT} L{X0},{yT+4} L{X0},{yBt-4} L{xL},{yBt}')                                   # 侧粘口
d.append(f'L{xL+2},{yBt} L{xL+6},{yBt+DUSTB} L{xF-6},{yBt+DUSTB} L{xF-2},{yBt} L{xF},{yBt}')      # 左底防尘翼
d.append(f'L{xF+1},{yBt+INB} L{xR-1},{yBt+INB} L{xR},{yBt}')                                   # 底内翼
d.append(f'L{xR+2},{yBt} L{xR+6},{yBt+DUSTB} L{xB-6},{yBt+DUSTB} L{xB-2},{yBt} L{xB},{yBt}')      # 右底防尘翼
d.append(f'L{xB},{yBt+D-4} Q{xB},{yBt+D} {xB+4},{yBt+D} L{xE-4},{yBt+D} Q{xE},{yBt+D} {xE},{yBt+D-4} L{xE},{yT}')  # 粘合底盖
d.append(f'L{xE},{yT-D} L{xE-2},{yT-D} L{xE-2},{yT-D-TUCK+8} Q{xE-2},{yT-D-TUCK} {xE-12},{yT-D-TUCK} '
         f'L{xB+12},{yT-D-TUCK} Q{xB+2},{yT-D-TUCK} {xB+2},{yT-D-TUCK+8} L{xB+2},{yT-D} L{xB},{yT-D} L{xB},{yT}')  # 内盖 + 插舌（锁耳 2）
d.append(f'L{xB-2},{yT} L{xB-4},{yT-DUSTT} L{xB-D*0.5},{yT-DUSTT} L{xB-D*0.6},{yT-DUSTT2} L{xR+4},{yT-DUSTT2} L{xR+2},{yT} L{xR},{yT}')  # 右顶防尘翼
d.append(f'L{xR},{yT-LID} L{xR-3},{yT-LID-SEAL} L{xF+3},{yT-LID-SEAL} L{xF},{yT-LID}')            # 外盖 + 封口舌
s1, s2 = yT - STRIP_OFF - STRIP, yT - STRIP_OFF
d.append(f'L{xF},{s1} L{xF-PULL+3},{s1} A3,3 0 0 0 {xF-PULL+3},{s2} L{xF},{s2} L{xF},{yT}')       # 左侧拉手
d.append(f'L{xF-12},{yT} L{xF-14},{yT-DUSTT2} L{xF-D*0.4},{yT-DUSTT2} L{xF-D*0.5},{yT-DUSTT} L{xL+4},{yT-DUSTT} L{xL+2},{yT} Z')  # 左顶防尘翼
path(' '.join(d), sw=0.4)
# 拉手处前 10 mm 全切，之后撕拉齿刀
for yy in (s1, s2):
    line(xF, yy, xF + 10, yy, sw=0.4)
    line(xF + 10, yy, xR - 2, yy, stroke=MAG, dash='3 1 0.6 1', sw=0.35)

# ---------- 压线（蓝虚线） ----------
dash = '2.5 1.5'
for x in (xL, xF, xR, xB): line(x, yT, x, yBt, stroke=BLUE, dash=dash)
line(xL, yT, xE, yT, stroke=BLUE, dash=dash); line(xL, yBt, xE, yBt, stroke=BLUE, dash=dash)
line(xF, yT - LID, xR, yT - LID, stroke=BLUE, dash=dash)
line(xB, yT - D, xE, yT - D, stroke=BLUE, dash=dash)

# ---------- 面板文字 ----------
cx = lambda a, b: (a + b) / 2
text(cx(xL, xF), yT + H / 2, '左侧 LEFT', 5); text(cx(xL, xF), yT + H / 2 + 6, f'{D:g} × {H:g}', 3, SOFT)
text(cx(xF, xR), yT + H / 2 - 2, '正面 FRONT', 7, weight='bold'); text(cx(xF, xR), yT + H / 2 + 5, '主视觉区 · 完整无切口、无粘口', 3, SOFT); text(cx(xF, xR), yT + H / 2 + 10, f'{W:g} × {H:g}', 3, SOFT)
text(cx(xR, xB), yT + H / 2, '右侧 RIGHT', 5); text(cx(xR, xB), yT + H / 2 + 6, f'{D:g} × {H:g}', 3, SOFT)
text(cx(xB, xE), yT + H / 2 - 2, '背面 BACK', 6); text(cx(xB, xE), yT + H / 2 + 5, '盒背：17 款小崽一览 / 法语标签 / 概率说明', 3, SOFT); text(cx(xB, xE), yT + H / 2 + 10, f'{W:g} × {H:g}（顶部 20 mm 被封口舌盖住）', 3, SOFT)
text(cx(xB, xE), yT + 13, f'封口舌粘合区 {W-6:g} × 16（印刷不上光）', 2.8)
text(X0 + G / 2, yT + H / 2, '侧粘口 GLUE 12', 2.8, rot=-90)
text(cx(xF, xR), yT - LID / 2 - 6, '外盖 OUTER LID（顶面）', 4.5); text(cx(xF, xR), yT - LID / 2, f'{W:g} × {LID:g}（含 0.5 纸厚余量）', 2.8, SOFT); text(cx(xF, xR), yT - LID / 2 + 5, '撕开后以背面为轴向后掀起', 2.8, SOFT)
text(cx(xF, xR), yT - LID - SEAL / 2 + 1, '封口舌 SEAL 20 → 向下涂胶粘在背面顶部', 2.8)
text(cx(xF, xR), s1 - 2, f'撕条宽 {STRIP} · 距前缘压线 {STRIP_OFF} · 撕开方向 → ', 2.4, SOFT)
text(xF - 6, s2 + 5, '← 拉手（前 10 mm 全切）', 2.2, SOFT, anchor='start')
text(cx(xB, xE), yT - D / 2 - 3, '内盖 INNER LID', 4.5); text(cx(xB, xE), yT - D / 2 + 3, f'{W:g} × {D:g} · 可反复开合', 2.8, SOFT)
text(cx(xB, xE), yT - D - TUCK / 2 + 1, '蝶形插舌 TUCK 20（带锁耳）', 2.8)
text(cx(xL, xF) - 6, yT - 22, '阶梯防尘翼 DUST', 2.6); text(cx(xL, xF) - 6, yT - 18, '高 30 → 20', 2.4, SOFT)
text(cx(xR, xB) + 6, yT - 22, '阶梯防尘翼 DUST', 2.6); text(cx(xR, xB) + 6, yT - 18, '高 20 → 30', 2.4, SOFT)
text(cx(xL, xF), yBt + 16, '底防尘翼 30', 2.8); text(cx(xR, xB), yBt + 16, '底防尘翼 30', 2.8)
text(cx(xF, xR), yBt + 18, '底内翼 38 · 涂胶面', 2.8)
text(cx(xB, xE), yBt + D / 2, '粘合底盖 BOTTOM', 4.5); text(cx(xB, xE), yBt + D / 2 + 6, f'{W:g} × {D:g} · 最后盖上，压在底内翼和防尘翼外面', 2.8, SOFT)

# ---------- 尺寸标注 ----------
yd = yBt + D + 12
for a, b, lab in [(X0, xL, G), (xL, xF, D), (xF, xR, W), (xR, xB, D), (xB, xE, W)]:
    line(a, yd, b, yd, stroke=INK, sw=0.2); line(a, yd - 2, a, yd + 2, stroke=INK, sw=0.2); line(b, yd - 2, b, yd + 2, stroke=INK, sw=0.2)
    text(cx(a, b), yd - 1.5, f'{lab:g}', 3)
line(X0, yd + 8, xE, yd + 8, stroke=INK, sw=0.2); text(cx(X0, xE), yd + 12, f'展开宽 {TOT_W:g}', 3.2)
xd = xE + 10
for a, b, lab in [(yT - LID - SEAL, yT - LID, SEAL), (yT - LID, yT, LID), (yT, yBt, H), (yBt, yBt + D, D)]:
    line(xd, a, xd, b, stroke=INK, sw=0.2); line(xd - 2, a, xd + 2, a, stroke=INK, sw=0.2); line(xd - 2, b, xd + 2, b, stroke=INK, sw=0.2)
    text(xd + 4, cx(a, b), f'{lab:g}', 3, rot=-90)
text(xd + 10, cx(yT - LID - SEAL, yBt + D), f'展开高 {TOT_H:g}', 3.2, rot=-90)
text(X0, 14, '外面朝上（印刷面）OUTSIDE VIEW · 以站在正面看盒子时的左右命名', 3, SOFT, anchor='start')

# ---------- 右侧说明 ----------
LX = xd + 24; ly = 22
def note(s, size=3.2, color=INK, dy=6, weight='normal'):
    global ly; text(LX, ly, s, size, color, anchor='start', weight=weight); ly += dy
area = (G + 2 * D + 2 * W) * H + W * (LID + SEAL) + W * (D + TUCK) + 2 * D * 25 + 2 * (D - 10) * DUSTB + W * INB + W * D
note(f'撕拉盒刀版 · 白样打样稿 v3（宽盒）', 7, dy=9, weight='bold')
note('Budoudou 盲盒 · 豆袋毛绒 16 cm 用', 4, SOFT, 10)
for k, v in [('成盒外尺寸', f'{W:g} × {D:g} × {H:g} mm（宽 × 厚 × 高）'), ('内腔（参考）', f'约 {W-1:g} × {D-1:g} × {H-1:g} mm'),
             ('展开尺寸', f'{TOT_W:g} × {TOT_H:g} mm'), ('比例 / 单位', '1:1 · mm · 页面 A1 横向 841 × 594'),
             ('纸材', '暂按 350 g 白卡 ≈ 0.45 mm，尚未定稿'), ('单盒重量（估）', f'约 {area/1e6*350:.0f} g（覆膜另加 1–2 g）'),
             ('状态', '白样打样稿，不是量产定稿 · 2026-11-18')]:
    text(LX, ly, k, 3.2, SOFT, anchor='start'); text(LX + 34, ly, v, 3.2, anchor='start'); ly += 5.5
ly += 4; note('线型 LEGEND', 4, weight='bold')
for col, dd, lab in [(RED, None, '全切 CUT（红色实线）'), (BLUE, '2.5 1.5', '压线 CREASE（蓝色虚线）'), (MAG, '3 1 0.6 1', '撕拉齿刀 / 拉链刀 ZIPPER（品红点划线）')]:
    line(LX, ly - 1, LX + 16, ly - 1, stroke=col, dash=dd, sw=0.5); text(LX + 20, ly, lab, 3.2, anchor='start'); ly += 6
rect(LX, ly - 3.5, 16, 4); text(LX + 20, ly, '涂胶区 GLUE（灰色，印刷时不上光、不覆膜）', 3.2, anchor='start'); ly += 6
line(LX, ly - 1, LX + 16, ly - 1, stroke=INK, sw=0.2); text(LX + 20, ly, '尺寸标注与文字（不出刀，盒厂制刀时删除）', 3.2, anchor='start'); ly += 10
note('折叠与开盒顺序', 4, weight='bold')
for s in ['1. 盒厂糊盒：侧粘口（连在左侧）粘到背面内侧右缘，平叠出货。正面和背面外表面都没有接缝。',
          '2. 封底：左右底防尘翼向内 → 正面底内翼盖上 → 背面粘合底盖涂胶压合。',
          '3. 装入：小崽 + NFC 贴纸先封进银色铝箔袋，再装盒。',
          '4. 封顶：左右阶梯防尘翼向内 → 内盖（连在背面）盖下，蝶形插舌插进正面内侧。',
          '5. 外盖（连在正面）向后盖过内盖，封口舌涂胶粘在背面顶部 20 mm，此时盒子是封死的。',
          '6. 开盒：捏住左侧拉手，沿顶面前缘从左向右撕下撕条 → 外盖以背面为轴掀起 → 内盖可反复开合。']:
    note(s, 2.9, dy=5)
ly += 4; note('给盒厂和设计师的说明', 4, weight='bold')
for s in [f'· 各面压线中心距按成盒外尺寸 {W:g} / {D:g} / {H:g} 绘制，请按实际纸厚补偿压线、搭接、插舌松紧和齿刀规格。',
          '· 撕条 6 mm、侧粘口 12 mm 沿用 v2；拉链刀齿距和留桥请按纸材选用。',
          '· 灰色涂胶区印刷时预留，不上光、不覆膜；手工封盒可用双面胶代替。',
          '· 设计师排版时沿全切线外扩 3 mm 出血。',
          '· 先用最宽的一只毛绒（蜜桃 / 大象）连铝箔袋试装、试撕，确认闭合和撕开手感后再出量产刀版。',
          '· 法规：盒面文字要有法语，法语不得比其他语言小（魁北克法语宪章）。']:
    note(s, 2.9, dy=5)
# 100 mm 校验标尺
ry = PH - 30
line(LX, ry, LX + 100, ry, stroke=INK, sw=0.3)
for i in range(0, 101):
    h = 4 if i % 10 == 0 else (2.5 if i % 5 == 0 else 1.5)
    line(LX + i, ry, LX + i, ry - h, stroke=INK, sw=0.15)
    if i % 10 == 0: text(LX + i, ry + 4, str(i), 2.4)
text(LX, ry - 8, '100 mm 校验标尺：打印选「实际大小 / 100%」，量得 100 mm 才是 1:1。', 3, anchor='start')

svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{PW}mm" height="{PH}mm" viewBox="0 0 {PW} {PH}" '
       f'font-family="WenQuanYi Zen Hei, Noto Sans CJK SC, PingFang SC, Microsoft YaHei, sans-serif">'
       f'<rect width="{PW}" height="{PH}" fill="#fff"/>' + ''.join(o) + '</svg>')
open(OUT, 'w', encoding='utf-8').write(svg)
print(f'{OUT}: unfolded {TOT_W:g} x {TOT_H:g} mm, die area ~{area/100:.0f} cm2, est. weight {area/1e6*350:.1f} g @350gsm')
