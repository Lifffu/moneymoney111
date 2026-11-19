#!/usr/bin/env python3
"""v3 展示盒「怎么用」示意图：① 合上运输 ② 打开盖子 ③ 插上云朵卡陈列（白样颜色，只看结构）
用法：python3 packaging/make_display6_howto.py → display6_howto.html，再用 Playwright 截图"""
import os, sys
sys.argv = ['x']
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import make_cloud_card as CC
pts, fold, top = CC.build()
BW, BD, BH, t = 140, 80, 180, 1.5
L, D, Hb, hf = 3 * BW + 4, 2 * BD + 3, BH + 6, 60
Dl, Hf = D + 2 * t, Hb - hf + t
SW = [(0, Hb), (0.42 * D, Hb), (0.58 * D, hf + 8), (D, hf)]

def cubic(p, n=24):
    out = []
    for i in range(n + 1):
        u = i / n
        a, b, c, d = p
        out.append(tuple((1-u)**3*a[j] + 3*(1-u)**2*u*b[j] + 3*(1-u)*u**2*c[j] + u**3*d[j] for j in (0, 1)))
    return out
# 侧墙的 S 形（面坐标：左 = 后，右 = 前）
S_PTS = cubic(SW)
def side_clip(front_on_left):
    ps = [(z, h) for z, h in S_PTS]
    if front_on_left: ps = [(D - z, h) for z, h in ps]
    poly = [f'{z / D * 100:.2f}% {(Hb - h) / Hb * 100:.2f}%' for z, h in ps]
    poly += (['0% 100%', '100% 100%'] if front_on_left else ['100% 100%', '0% 100%'])
    return ','.join(poly)
CH = top + CC.LEG_L
CARD_CLIP = ','.join(f'{x / CC.CW * 100:.2f}% {(top - y) / CH * 100:.2f}%' for x, y in pts)

def face(w, h, cls, tf, inner='', clip=None):
    cp = f';clip-path:polygon({clip})' if clip else ''
    return f'<div class="face {cls}" style="width:{w}mm;height:{h}mm;margin-left:-{w/2}mm;margin-top:-{h/2}mm;transform:{tf}{cp}">{inner}</div>'
def grp(x, y, z, inner, extra=''): return f'<div class="grp" style="transform:translate3d({x}mm,{y}mm,{z}mm) {extra}">{inner}</div>'
def unit(x, z):
    return grp(x, -BH / 2, z, face(BW, BH, 'unit', f'translateZ({BD/2}mm)', '<b>?</b>') +
               face(BW, BD, 'unit top', f'rotateX(90deg) translateZ({BH/2}mm)') +
               face(BD, BH, 'unit side', f'rotateY(90deg) translateZ({BW/2}mm)'))
UNITS = ''.join(unit(-BW + i * BW, D / 2 - BD / 2 - 1.5 - row * BD) for row in (1, 0) for i in range(3))
def tray():
    return (grp(0, -Hb / 2, -D / 2, face(L, Hb, 'card', '')) +
            grp(0, -hf / 2, D / 2, face(L, hf, 'card front', '', '<span>前墙 60 mm</span>')) +
            grp(L / 2, -Hb / 2, 0, face(D, Hb, 'card side', 'rotateY(90deg)', clip=side_clip(True))) +
            grp(-L / 2, -Hb / 2, 0, face(D, Hb, 'card side', 'rotateY(90deg)', clip=side_clip(True))))
LID_UP = grp(0, -Hb - (Dl + Hf) / 2, -D / 2 - 2, face(L + 3, Dl + Hf, 'sky', '', '<span>盖子翻起来 = 天空背景</span>'))
CARD_UP = grp(0, -Hb - top / 2 + CC.LEG_L / 2, -D / 2 + 2, face(CC.CW, CH, 'cloud', '', '<span>云朵舞台卡</span>', clip=CARD_CLIP))
CARD_FOLDED = grp(0, -BH - 2, 0, face(CC.CW, CC.FOLD, 'cloud flat', 'rotateX(90deg)', '<span>对折的云朵卡</span>'))
CLOSED = grp(0, -Hb / 2, 0,
             face(L + 3, Dl, 'card lid', f'rotateX(90deg) translateZ({Hb/2}mm)', '<span>盖子</span>') +
             face(L + 3, Hb, 'card', f'translateZ({Dl/2}mm)', '<span>合上：一个普通的盒子</span>') +
             face(Dl, Hb, 'card side', f'rotateY(90deg) translateZ({(L + 3)/2}mm)'))
# 第 2 步：盖子打开竖起，卡还折着放在盒子上
STEP2 = tray() + UNITS + LID_UP + CARD_FOLDED
STEP3 = tray() + UNITS + LID_UP + CARD_UP

CSS = '''
* { box-sizing: border-box; margin: 0; padding: 0; }
body { width: 2400px; height: 1000px; background: #f4efe7; font-family: "WenQuanYi Zen Hei", "Noto Sans CJK SC", sans-serif; color: #1f2a48; display: flex; }
.panel { position: relative; width: 800px; height: 1000px; overflow: hidden; }
.panel + .panel { border-left: 2px dashed #d8cfc0; }
.panel h2 { position: absolute; left: 0; right: 0; top: 46px; text-align: center; font-size: 46px; }
.panel p { position: absolute; left: 60px; right: 60px; bottom: 60px; text-align: center; font-size: 30px; line-height: 1.5; color: #4a5372; }
.scene { position: absolute; left: 50%; top: 66%; width: 0; height: 0; perspective: 3000px; }
.world { position: absolute; transform-style: preserve-3d; }
.grp { position: absolute; transform-style: preserve-3d; }
.face { position: absolute; left: 0; top: 0; transform-origin: center; display: grid; place-items: center; overflow: hidden; }
.face span { font-size: 14mm; font-weight: bold; color: #1f2a48; opacity: .75; text-align: center; padding: 0 6mm; }
.card { background: #fbfaf6; box-shadow: inset 0 0 0 1.2mm #c9bfae; }
.card.side { background: #ece7dc; }
.card.lid { background: #f6f3ec; }
.card.front { background: #fbfaf6; }
.sky { background: #cfe1f7; box-shadow: inset 0 0 0 1.2mm #9dbbe0; }
.cloud { background: #fff3c7; }
.cloud.flat { box-shadow: inset 0 0 0 1.2mm #e3c47a; }
.unit { background: #ffe680; box-shadow: inset 0 0 0 .8mm #e0c55a; }
.unit b { font-size: 60mm; line-height: 1; color: #1f2a48; opacity: .8; }
.unit.top { background: #ffef9f; } .unit.side { background: #f1d86a; }
.num { position: absolute; left: 34px; top: 30px; width: 76px; height: 76px; border-radius: 50%; background: #ec4f7c; color: #fff; font-size: 44px; font-weight: bold; display: grid; place-items: center; }
'''
def panel(n, title, world, rot, desc):
    return (f'<div class="panel"><div class="num">{n}</div><h2>{title}</h2><div class="scene"><div class="world" style="transform:{rot}">{world}</div></div>'
            f'<p>{desc}</p></div>')
html = (f'<!DOCTYPE html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body>'
        + panel(1, '合上：运输、上架', CLOSED, 'scale(.3) rotateX(-24deg) rotateY(-32deg) translateY(-40mm)',
                '6 个盲盒和折好的云朵卡都在里面，<br>就是一个普通的长方形盒子。')
        + panel(2, '打开：盖子往后翻起来', STEP2, 'scale(.26) rotateX(-20deg) rotateY(-30deg) translateY(20mm)',
                '盖子立在后面当「天空」。<br>前面矮，6 个盒子正面全露出来。<br>云朵卡还折着放在盒子上。')
        + panel(3, '插上云朵卡：陈列', STEP3, 'scale(.22) rotateX(-12deg) rotateY(-26deg) translateY(110mm)',
                '把云朵卡展开，两条腿插进后墙和盒子中间。<br>云上坐着三只代表款，<br>前面盒子、中间云朵、后面天空。')
        + '</body></html>')
open(os.path.join(HERE, 'display6_howto.html'), 'w').write(html)
print('ok')
