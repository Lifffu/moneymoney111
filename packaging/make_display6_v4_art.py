#!/usr/bin/env python3
"""6 只装展示盒 v4（一片成型 · 撕开就是云朵）的印刷图和效果图
用法：python3 packaging/make_display6_v4_art.py <字体目录>
  → display6_v4_header.html   头卡（印在盖子里面），带撕开线，1:1
  → display6_v4_front.html    陈列正面效果图
再跑：node packaging/render_display6_v4.js"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import make_header_cloud as HC
import make_display6_gingham as G      # 复用黄格子那一套：字体、蝴蝶结、云朵字标、阵容、隐藏款柜

perf = HC.build()
W = HC.W
HH = max(v for _, v in perf) + 4          # 头卡图的高度（含撕开线以上一点点出血）
SKY, CLOUD, BROWN = '#cfe7f6', '#ffffff', G.BROWN
CLIP = ', '.join(f'{u:.2f}mm {HH - v:.2f}mm' for u, v in perf) + f', {W}mm {HH}mm, 0mm {HH}mm'

def hero(p):
    cu = p['left'] + p['w'] / 2
    if p['secret']:
        u = G.crop_uri(p['name'])
        return (f'<div class="hsec" style="left:{cu - p["w"] / 2:.2f}mm;bottom:{p["bottom"]}mm;width:{p["w"]:.2f}mm;height:{p["h"]}mm;'
                f'-webkit-mask-image:url({u});mask-image:url({u})"></div>'
                f'<b class="hq" style="left:{cu - 15:.2f}mm;bottom:{p["bottom"] + p["h"] * .38:.2f}mm">?</b>'
                '')
    return f'<img class="hero" src="{G.crop_uri(p["name"])}" style="left:{cu:.2f}mm;bottom:{p["bottom"]}mm;height:{p["h"]}mm">'

puffs = ''.join(f'<i class="pf" style="left:{u - r:.2f}mm;bottom:{v - r:.2f}mm;width:{2 * r}mm;height:{2 * r}mm"></i>' for u, v, r in HC.PUFFS)
HEADER = (f'<div class="hdr" style="width:{W}mm;height:{HH:.2f}mm">'
          f'<div class="sky"></div>'
          + ''.join(hero(p) for p in HC.PLACE) +
          f'<div class="band"></div>{puffs}'
          f'<div class="hbadge">{G.cloud_badge(118, 44, "<b>BUDOUDOU<sup class=" + chr(39) + "tm" + chr(39) + ">™</sup></b>", "h")}'
          f'<div class="hbow">{G.bow(34, "h")}</div></div>'
          f'<p class="hline">Série 1 · 14 modèles + 3 secrets<br><i>Series 1 · 14 designs + 3 secrets</i></p>'
          f'{G.ic(G.CHERRY, 18, HH - 40, 16, -12)}{G.ic(G.FLOWER, W - 36, HH - 38, 14, 8)}{G.ic(G.DAISY, W - 70, HH - 22, 10, 0)}{G.ic(G.SPRIG, 60, HH - 24, 14, -20)}'
          f'<div class="hside l">Peluches surprises<br><i>Mystery plush</i></div><div class="hside r">17 modèles · 3 secrets<br><i>17 designs · 3 secrets</i></div>'
          '</div>')

ART_CSS = G.SCENE_CSS + f'''
.hdr {{ position: relative; overflow: hidden; }}
.hdr .sky {{ position: absolute; inset: 0; background: {SKY}; }}
.hdr .hero {{ position: absolute; transform: translateX(-50%); filter: drop-shadow(0 1mm 0 rgba(31,42,72,.12)); }}
.hdr .hsec {{ position: absolute; background: linear-gradient(180deg, #8f7bc6, {G.SEC}); -webkit-mask-size: 100% 100%; mask-size: 100% 100%; }}
.hdr .hq {{ position: absolute; width: 30mm; text-align: center; font-family: 'Baloo'; font-weight: 800; font-size: 54pt; line-height: 1; color: #f6d27a; }}
.hdr .hodds {{ position: absolute; width: 44mm; text-align: center; font-family: 'Baloo'; font-weight: 800; font-size: 8pt; color: #fff; }}
.hdr .band {{ position: absolute; left: 0; right: 0; bottom: 0; height: {HC.BAND - 8}mm; background: {CLOUD}; }}
.hdr .pf {{ position: absolute; border-radius: 50%; background: {CLOUD}; }}
.hbadge {{ position: absolute; left: {W / 2 - 59:.2f}mm; bottom: 6mm; width: 118mm; text-align: center; color: {BROWN}; }}
.hbadge b {{ font-size: 40pt; }}
.hbow {{ position: absolute; left: 50%; top: -12mm; transform: translateX(-50%); }}
.hline {{ position: absolute; left: 0; right: 0; bottom: 1.2mm; text-align: center; font-family: 'Baloo'; font-weight: 800; font-size: 7pt; line-height: 1.1; color: {BROWN}; }}
.hline i {{ font-style: normal; opacity: .75; }}
.hside {{ position: absolute; bottom: 14mm; width: 92mm; text-align: center; font-family: 'Baloo'; font-weight: 800; font-size: 11pt; line-height: 1.15; color: {BROWN}; }}
.hside.l {{ left: 52mm; }} .hside.r {{ right: 52mm; }} .hside i {{ font-style: normal; opacity: .7; font-size: 9pt; }}
'''

# ---- 1. 头卡印刷图（1:1，裁成撕开线的形状，另附一版画出撕开线） ----
perf_svg = ' '.join(f'{u:.2f},{HH - v:.2f}' for u, v in perf)
OVER = (f'<svg class="over" viewBox="0 0 {W} {HH:.2f}" style="position:absolute;left:0;top:0;width:{W}mm;height:{HH:.2f}mm">'
        f'<polyline points="{perf_svg}" fill="none" stroke="#d6336c" stroke-width="0.5" stroke-dasharray="2.2 1.2"/></svg>')
open(os.path.join(HERE, 'display6_v4_header.html'), 'w').write(
    f'<!DOCTYPE html><html><head><meta charset="utf-8"><style>{ART_CSS} html,body{{margin:0;background:#fff;width:{W}mm;height:{HH:.2f}mm}}'
    f'@page {{ size: {W}mm {HH:.2f}mm; margin: 0 }}</style></head><body>'
    f'<div style="position:relative;width:{W}mm;height:{HH:.2f}mm">{HEADER}{OVER}</div></body></html>')

# ---- 2. 陈列正面效果图 ----
L = 424; BW, BH, HB, HF = 140, 180, 186, 60
units = ''.join(f'<div class="v4u ging" style="left:{2 + i * BW}mm">{G.unit_front(i + 1)}</div>' for i in range(3))
front_wall = (f'<div class="v4fw"><div class="bunting">{G.BUNTING}</div>'
              f'<div class="cast v4fwc">{G.cast(20.5, 30, 6, False)}<div class="vwrap">{G.vault(70, 38, False, .58)}</div></div></div>')
SCENE = (f'<div class="v4scene" style="width:{W}mm;height:{HB + HH:.2f}mm">'
         f'<div class="v4back ging" style="height:{HB}mm"></div>'
         f'<div class="v4hwrap" style="bottom:{HB - 1}mm;clip-path:polygon({CLIP})">{HEADER}</div>'
         f'{units}{front_wall}</div>')
open(os.path.join(HERE, 'display6_v4_front.html'), 'w').write(
    f'<!DOCTYPE html><html><head><meta charset="utf-8"><style>{ART_CSS}'
    f'html,body{{margin:0;background:#efe7da}}'
    f'body {{ display: flex; justify-content: center; padding-top: 12mm; }} .v4scene {{ position: relative; flex: none; filter: drop-shadow(0 6mm 6mm rgba(60,40,10,.25)); }}'
    f'.v4back {{ position: absolute; left: 0; right: 0; bottom: 0; }}'
    f'.v4hwrap {{ position: absolute; left: 0; width: {W}mm; height: {HH:.2f}mm; }}'
    f'.v4u {{ position: absolute; bottom: 0; width: {BW}mm; height: {BH}mm; box-shadow: 0 0 0 .4mm rgba(122,69,24,.25); }}'
    f'.v4u .uf {{ position: absolute; inset: 0; }}'
    f'.v4fw {{ position: absolute; left: 0; right: 0; bottom: 0; height: {HF}mm; background: {G.GINGHAM}; box-shadow: 0 -.6mm 0 rgba(122,69,24,.2); }}'
    f'.v4fw .v4fwc {{ top: 14mm; left: 3mm; right: 3mm; }}'
    f'</style></head><body>{SCENE}</body></html>')
print('ok', 'header', W, 'x', round(HH, 1), 'mm')
