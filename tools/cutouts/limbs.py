# 乐园网格变形用的手脚位置：每个部件 = 椭圆 (cx, cy, rx, ry) + 转动轴心 (px, py)，900x900 图上的像素
# 不再把手脚切下来（会露出断口）；浏览器里用网格把这一块软软地弯过去（warp.js）
# 用法：python3 tools/cutouts/limbs.py  → 生成 images/illus/limbs.js
import json, math, os, re
here = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(here, 'rig.py')).read()
R = eval(src[src.index('R = {') + 4: src.index('\n}\n', src.index('R = {')) + 2])
out = {}
for d, parts in R.items():
    out[d] = {}
    for k, (cx, cy, rx, ry, px, py) in parts.items():
        v = [round(x / 900, 4) for x in (cx, cy, rx, ry, px, py)]
        v.append(round(math.degrees(math.atan2(cy - py, cx - px)), 1))   # 原本朝向（屏幕角度，0=右，90=下）
        out[d][k] = v
p = os.path.join(here, '..', '..', 'images', 'illus', 'limbs.js')
open(p, 'w').write('/* 乐园：每只布兜兜手脚的位置和转动轴心（0..1），由 tools/cutouts/limbs.py 生成 */\nwindow.BDD_LIMBS = ' + json.dumps(out) + ';\n')
print(len(out))
