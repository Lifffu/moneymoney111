#!/usr/bin/env python3
"""v3 展示盒（云朵舞台）带印刷的效果图：打开陈列的样子
用法：python3 packaging/make_display6_render.py <字体目录>
  → display6_render.html（效果图场景）、cloud_card_art.html（云朵卡印刷面，和刀线对齐）
"""
import base64, os, sys, io
import cv2, numpy as np

FONT_DIR = sys.argv[1]
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import make_cloud_card as CC
pts, fold, top = CC.build()

BW, BD, BH, t = 140, 80, 180, 1.5
L, D, Hb, hf = 3 * BW + 4, 2 * BD + 3, BH + 6, 60
Dl, Hf = D + 2 * t, Hb - hf + t
SW = [(0, Hb), (0.42 * D, Hb), (0.58 * D, hf + 8), (D, hf)]
CW, CH = CC.CW, top + CC.LEG_L


def data_uri(path, mime):
    with open(path, 'rb') as f: return 'data:%s;base64,%s' % (mime, base64.b64encode(f.read()).decode())
def font(name, file, weight):
    return "@font-face{font-family:'%s';font-weight:%d;src:url(%s) format('woff2')}" % (name, weight, data_uri(os.path.join(FONT_DIR, file), 'font/woff2'))
def crop_uri(name):
    """抠图按透明通道裁到内容边界（和刀线用的一样），转成 PNG data URI"""
    im = cv2.imread(os.path.join(ROOT, 'images', 'cutouts-realistic', name + '.webp'), cv2.IMREAD_UNCHANGED)
    ys, xs = np.where(im[:, :, 3] > 128)
    im = im[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    ok, buf = cv2.imencode('.png', im)
    return 'data:image/png;base64,' + base64.b64encode(buf.tobytes()).decode()

fonts = ''.join([font('Baloo', 'fontsource-baloo-2-5.3.0/files/baloo-2-latin-800-normal.woff2', 800),
                 font('Baloo', 'fontsource-baloo-2-5.3.0/files/baloo-2-latin-700-normal.woff2', 700),
                 font('Nunito', 'fontsource-nunito-5.3.0/files/nunito-latin-700-normal.woff2', 700) if os.path.exists(os.path.join(FONT_DIR, 'fontsource-nunito-5.3.0/files/nunito-latin-700-normal.woff2')) else '',
                 font('Nunito', 'fontsource-nunito-5.3.0/files/nunito-latin-800-normal.woff2', 800)])
STAR = '<svg viewBox="0 0 24 24"><path d="M12 3c.6 4.3 2.3 6.4 7 7.2-4.7.9-6.4 2.9-7 7.8-.7-4.9-2.4-6.9-7-7.8 4.6-.8 6.4-2.9 7-7.2z"/></svg>'

# ---------------- 云朵卡印刷面（卡片坐标：左下角原点，y 向上；HTML 里 top = 卡顶 - y） ----------------
def circ(x, y, r, cls):
    return f'<i class="{cls}" style="left:{x - r:.2f}mm;top:{top - y - r:.2f}mm;width:{2*r:.2f}mm;height:{2*r:.2f}mm"></i>'
def ell(x, y, rx, ry, cls):
    return f'<i class="{cls}" style="left:{x - rx:.2f}mm;top:{top - y - ry:.2f}mm;width:{2*rx:.2f}mm;height:{2*ry:.2f}mm"></i>'
back_puffs = ''.join(circ(c[0], c[1], c[2], 'cl') for c in CC.CLOUD if len(c) == 3 and c[1] >= 140)
front = ''.join(ell(*c[:4], 'cl') if len(c) == 5 else circ(c[0], c[1], c[2], 'cl') for c in CC.CLOUD if len(c) == 5 or c[1] < 140)
figs = ''
for p in CC.PLACE:
    st = f'left:{p["left"]:.2f}mm;top:{top - p["bottom"] - p["h"]:.2f}mm;width:{p["w"]:.2f}mm;height:{p["h"]:.2f}mm'
    if p['secret']:
        u = crop_uri(p['name'])
        figs += (f'<div class="sec" style="{st};-webkit-mask-image:url({u});mask-image:url({u})"></div>'
                 f'<b class="q" style="left:{p["left"]:.2f}mm;top:{top - p["bottom"] - p["h"] * .8:.2f}mm;width:{p["w"]:.2f}mm">?</b>')
    else:
        figs += f'<img class="fig" src="{crop_uri(p["name"])}" style="{st}">'
CARD_CLIP = ','.join(f'{x / CW * 100:.3f}% {(top - y) / CH * 100:.3f}%' for x, y in pts)
# 效果图里腿插在盒子后面看不见：把腿压到底边（y < 0 的点都放到 y = 0）
CARD_CLIP_SHOW = ','.join(f'{x / CW * 100:.3f}% {(top - max(y, 0)) / CH * 100:.3f}%' for x, y in pts)
CARD_INNER = f'''
  <div class="sky-hint"></div>
  {back_puffs}{figs}{front}
  <div class="stage"><span>Série 1 · 17 modèles dont 3 secrètes</span></div>
  <div class="clogo">budoudou</div>
  <div class="star" style="left:{CC.PLACE[3]['left'] + 70:.1f}mm;top:{top - 300:.1f}mm">{STAR}</div>'''

CSS = f'''{fonts}
* {{ box-sizing: border-box; margin: 0; padding: 0; }}
.cardart {{ position: absolute; width: {CW}mm; height: {CH}mm; overflow: hidden; }}
.cardart i {{ position: absolute; border-radius: 50%; display: block; }}
.cl {{ background: #fff; box-shadow: inset 0 -3mm 0 #e4edf9; }}
.fig {{ position: absolute; filter: drop-shadow(0 1.2mm 0 rgba(31,42,72,.18)); }}
.sec {{ position: absolute; background: #1f2a48; -webkit-mask-size: 100% 100%; mask-size: 100% 100%; }}
.q {{ position: absolute; text-align: center; font-family: 'Baloo'; font-weight: 800; font-size: 80pt; line-height: 1; color: #ffd84d; }}
.stage {{ position: absolute; left: 0; right: 0; top: {top - 58:.2f}mm; height: {58 + CC.LEG_L}mm; background: #1f2a48; border-top: 3mm solid #ec4f7c; }}
.stage span {{ position: absolute; left: 0; right: 0; top: 30mm; text-align: center; font-family: 'Baloo'; font-weight: 800; font-size: 15pt; color: #ffd84d; letter-spacing: .02em; }}
.clogo {{ position: absolute; left: 0; right: 0; top: {top - 132:.2f}mm; text-align: center; font-family: 'Baloo'; font-weight: 800; font-size: 72pt; line-height: 1; color: #ec4f7c; text-shadow: 1.6mm 1.6mm 0 #1f2a48; transform: rotate(-3deg); }}
.star {{ position: absolute; width: 9mm; height: 9mm; color: #ec4f7c; }} .star svg {{ width: 100%; height: 100%; fill: currentColor; }}
'''

# 卡片印刷面单独一页（之后出印刷稿用；页面 = 卡片 + 3 mm 出血）
open(os.path.join(HERE, 'cloud_card_art.html'), 'w').write(
    f'<!DOCTYPE html><html><head><meta charset="utf-8"><style>{CSS} html,body{{width:{CW + 6}mm;height:{CH + 6}mm;background:#fff}}</style></head>'
    f'<body><div class="cardart" style="left:3mm;top:3mm;clip-path:polygon({CARD_CLIP})">{CARD_INNER}</div></body></html>')

# ---------------- 效果图场景 ----------------
def cubic(p, n=28):
    out = []
    for i in range(n + 1):
        u = i / n; a, b, c, d = p
        out.append(tuple((1-u)**3*a[j] + 3*(1-u)**2*u*b[j] + 3*(1-u)*u**2*c[j] + u**3*d[j] for j in (0, 1)))
    return out
def side_clip():
    ps = [(D - z, h) for z, h in cubic(SW)]
    return ','.join([f'{z / D * 100:.2f}% {(Hb - h) / Hb * 100:.2f}%' for z, h in ps] + ['0% 100%', '100% 100%'])
def face(w, h, cls, tf, inner='', clip=None, style=''):
    cp = f';clip-path:polygon({clip})' if clip else ''
    return f'<div class="face {cls}" style="width:{w}mm;height:{h}mm;margin-left:-{w/2}mm;margin-top:-{h/2}mm;transform:{tf}{cp};{style}">{inner}</div>'
def grp(x, y, z, inner): return f'<div class="grp" style="transform:translate3d({x}mm,{y}mm,{z}mm)">{inner}</div>'
UNIT_FRONT = '<div class="uf"><span>budoudou</span><b>?</b><i>Peluche surprise · Mystery plush</i></div>'
def unit(x, z):
    return grp(x, -BH / 2, z, face(BW, BH, 'cream', f'translateZ({BD/2}mm)', UNIT_FRONT) +
               face(BW, BD, 'cream top', f'rotateX(90deg) translateZ({BH/2}mm)') +
               face(BD, BH, 'cream shade', f'rotateY(90deg) translateZ({BW/2}mm)'))
units = ''.join(unit(-BW + i * BW, D / 2 - BD / 2 - 1.5 - row * BD) for row in (1, 0) for i in range(3))
sky_stars = ''.join(f'<div class="star" style="left:{x}mm;top:{y}mm;width:{s}mm;height:{s}mm;color:#fff">{STAR}</div>'
                    for x, y, s in [(30, 30, 10), (380, 50, 8), (70, 110, 6), (330, 140, 11), (200, 20, 7), (400, 200, 6), (20, 200, 8)])
sky = f'<div class="sky">{sky_stars}<span>budoudou.ca</span></div>'
side = '<div class="side-art"></div>'
front_wall = '<div class="fwall"><b>6 peluches surprises</b><i>6 mystery plushies</i></div>'
world = (grp(0, -Hb / 2, -D / 2, face(L, Hb, 'kraft', '')) +
         grp(0, -Hb - (Dl + Hf) / 2, -D / 2 - 3, face(L + 3, Dl + Hf, '', '', sky)) +
         grp(0, -Hb - top / 2 + CC.LEG_L / 2, -D / 2 + 3,
             f'<div class="face cardwrap" style="width:{CW}mm;height:{CH}mm;margin-left:-{CW/2}mm;margin-top:-{CH/2}mm">'
             f'<div class="cardart" style="left:0;top:0;clip-path:polygon({CARD_CLIP_SHOW})">{CARD_INNER}</div></div>') +
         units +
         grp(0, -hf / 2, D / 2, face(L, hf, '', '', front_wall)) +
         grp(L / 2, -Hb / 2, 0, face(D, Hb, 'cream shade', 'rotateY(90deg)', side, clip=side_clip())) +
         grp(-L / 2, -Hb / 2, 0, face(D, Hb, 'kraft', 'rotateY(90deg)', clip=side_clip())))
SCENE_CSS = CSS + '''
html, body { width: 1600px; height: 1500px; background: #efe9df; overflow: hidden; }
.scene { position: absolute; left: 50%; top: 66%; width: 0; height: 0; perspective: 4200px; }
.world { position: absolute; transform-style: preserve-3d; transform: scale(.5) rotateX(-10deg) rotateY(-22deg) translateY(120mm); }
.grp { position: absolute; transform-style: preserve-3d; }
.face { position: absolute; left: 0; top: 0; transform-origin: center; overflow: hidden; }
.cardwrap { overflow: visible; filter: drop-shadow(0 0 .6mm rgba(31,42,72,.35)) drop-shadow(3mm 6mm 6mm rgba(31,42,72,.22)); }
.cream { background: #ffe680; } .cream.top { background: #ffef9f; } .shade::after { content: ""; position: absolute; inset: 0; background: rgba(31,42,72,.10); }
.kraft { background: #eadfc8; }
.sky { position: absolute; inset: 0; background: #cfe1f7; }
.sky span { position: absolute; left: 0; right: 0; top: 8mm; text-align: center; font-family: 'Baloo'; font-weight: 800; font-size: 14pt; color: #fff; opacity: .9; }
.uf { position: absolute; inset: 0; text-align: center; padding-top: 14mm; }
.uf span { font-family: 'Baloo'; font-weight: 800; font-size: 26pt; color: #ec4f7c; text-shadow: .7mm .7mm 0 #1f2a48; display: inline-block; transform: rotate(-3deg); }
.uf b { display: block; font-family: 'Baloo'; font-weight: 800; font-size: 110pt; line-height: 1; color: #1f2a48; margin-top: 4mm; }
.uf i { display: block; font-style: normal; font-family: 'Baloo'; font-weight: 700; font-size: 10pt; margin-top: 3mm; }
.fwall { position: absolute; inset: 0; background: #1f2a48; display: flex; align-items: center; justify-content: center; gap: 6mm; }
.fwall b { font-family: 'Baloo'; font-weight: 800; font-size: 24pt; color: #ffd84d; } .fwall i { font-style: normal; font-family: 'Baloo'; font-weight: 700; font-size: 13pt; color: #fff; opacity: .7; }
.side-art { position: absolute; inset: 0; background: radial-gradient(circle, rgba(236,79,124,.35) 1.6mm, transparent 1.9mm) 0 0 / 14mm 14mm, #ffe680; }
.shadow { position: absolute; left: -700px; top: 40px; width: 1400px; height: 260px; background: radial-gradient(ellipse at center, rgba(60,40,20,.28), transparent 65%); filter: blur(10px); }
'''
open(os.path.join(HERE, 'display6_render.html'), 'w').write(
    f'<!DOCTYPE html><html><head><meta charset="utf-8"><style>{SCENE_CSS}</style></head><body>'
    f'<div class="scene"><div class="shadow"></div><div class="world">{world}</div></div></body></html>')
print('ok; card top', round(top, 1))
