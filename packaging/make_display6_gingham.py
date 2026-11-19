#!/usr/bin/env python3
"""
6 只装展示盒（云朵舞台结构 v3）· 格子布风格
跟单盒 V07 同一套视觉：黄格子布、奶油色波浪边标签、棕色圆体大写字标 BUDOUDOU、格子蝴蝶结。
法语在上、和英语同样大（魁北克法语宪章）。
用法：python3 packaging/make_display6_gingham.py <字体目录>
  → display6_gingham_open.html（打开陈列）、display6_gingham_closed.html（合上）、cloud_card_gingham.html（云朵卡印刷面）
"""
import base64, os, sys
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
BROWN, CREAM, YEL, SEC = '#7a4518', '#fff6df', '#f6c453', '#6b5b8c'


def data_uri(path, mime):
    with open(path, 'rb') as f: return 'data:%s;base64,%s' % (mime, base64.b64encode(f.read()).decode())
def font(name, file, weight):
    return "@font-face{font-family:'%s';font-weight:%d;src:url(%s) format('woff2')}" % (name, weight, data_uri(os.path.join(FONT_DIR, file), 'font/woff2'))
def crop_uri(name):
    im = cv2.imread(os.path.join(ROOT, 'images', 'cutouts-realistic', name + '.webp'), cv2.IMREAD_UNCHANGED)
    ys, xs = np.where(im[:, :, 3] > 128)
    ok, buf = cv2.imencode('.png', im[ys.min():ys.max() + 1, xs.min():xs.max() + 1])
    return 'data:image/png;base64,' + base64.b64encode(buf.tobytes()).decode()

fonts = ''.join([font('Baloo', 'fontsource-baloo-2-5.3.0/files/baloo-2-latin-800-normal.woff2', 800),
                 font('Baloo', 'fontsource-baloo-2-5.3.0/files/baloo-2-latin-700-normal.woff2', 700),
                 font('Nunito', 'fontsource-nunito-5.3.0/files/nunito-latin-800-normal.woff2', 800)])

# 格子蝴蝶结（SVG，自带格子图案）
def bow(w, uid):
    return f'''<svg viewBox="0 0 120 64" style="width:{w}mm;height:{w * 64 / 120:.1f}mm;display:block;overflow:visible">
<defs><pattern id="g{uid}" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#fde9b0"/>
<rect width="4" height="8" fill="#f6c453" opacity=".55"/><rect width="8" height="4" fill="#f6c453" opacity=".55"/></pattern></defs>
<g stroke="{BROWN}" stroke-width="2" stroke-linejoin="round" fill="url(#g{uid})">
<path d="M58 30 C40 6 10 2 6 18 C2 34 26 44 56 36 Z"/><path d="M62 30 C80 6 110 2 114 18 C118 34 94 44 64 36 Z"/>
<path d="M54 36 L38 62 L48 58 L52 64 L58 38 Z"/><path d="M66 36 L82 62 L72 58 L68 64 L62 38 Z"/>
<rect x="50" y="24" width="20" height="16" rx="6"/></g>
<path d="M18 16 C24 12 34 14 42 22 M102 16 C96 12 86 14 78 22" fill="none" stroke="{BROWN}" stroke-width="1.4" opacity=".5"/></svg>'''
PAW = '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="16" rx="5.5" ry="4.5"/><circle cx="5" cy="10" r="2.4"/><circle cx="9.5" cy="5.5" r="2.4"/><circle cx="14.5" cy="5.5" r="2.4"/><circle cx="19" cy="10" r="2.4"/></svg>'
STAR = '<svg viewBox="0 0 24 24"><path d="M12 3c.6 4.3 2.3 6.4 7 7.2-4.7.9-6.4 2.9-7 7.8-.7-4.9-2.4-6.9-7-7.8 4.6-.8 6.4-2.9 7-7.2z"/></svg>'
def deco(svg, x, y, s, color, rot=0):
    return f'<div class="deco" style="left:{x}mm;top:{y}mm;width:{s}mm;height:{s}mm;color:{color};transform:rotate({rot}deg)">{svg}</div>'

# ---------------- 云朵卡印刷面 ----------------
def circ(x, y, r): return f'<i class="cl" style="left:{x - r:.2f}mm;top:{top - y - r:.2f}mm;width:{2*r:.2f}mm;height:{2*r:.2f}mm"></i>'
def ell(x, y, rx, ry): return f'<i class="cl" style="left:{x - rx:.2f}mm;top:{top - y - ry:.2f}mm;width:{2*rx:.2f}mm;height:{2*ry:.2f}mm"></i>'
back_puffs = ''.join(circ(*c[:3]) for c in CC.CLOUD if len(c) == 3 and c[1] >= 140)
front = ''.join(ell(*c[:4]) if len(c) == 5 else circ(*c[:3]) for c in CC.CLOUD if len(c) == 5 or c[1] < 140)
figs = ''
for p in CC.PLACE:
    st = f'left:{p["left"]:.2f}mm;top:{top - p["bottom"] - p["h"]:.2f}mm;width:{p["w"]:.2f}mm;height:{p["h"]:.2f}mm'
    if p['secret']:
        u = crop_uri(p['name'])
        figs += (f'<div class="sec" style="{st};-webkit-mask-image:url({u});mask-image:url({u})"></div>'
                 f'<b class="q" style="left:{p["left"]:.2f}mm;top:{top - p["bottom"] - p["h"] * .8:.2f}mm;width:{p["w"]:.2f}mm">?</b>'
                 f'<span class="odds" style="left:{p["left"]:.2f}mm;top:{top - p["bottom"] - p["h"] * .3:.2f}mm;width:{p["w"]:.2f}mm">Grand secret<br>Big secret · 1/68</span>')
    else:
        figs += f'<img class="fig" src="{crop_uri(p["name"])}" style="{st}">'
REG = ['dog', 'panda', 'siamese', 'husky', 'otter', 'fox', 'penguin', 'teddy', 'redpanda', 'elephant', 'piggy', 'duck', 'bunny', 'monkey']
LINEUP = ''.join(f'<img src="{crop_uri(n)}">' for n in REG) + ''.join(
    f'<div class="ls" style="-webkit-mask-image:url({crop_uri(n)});mask-image:url({crop_uri(n)})"><b>?</b></div>' for n in ('secret_sheep', 'secret_cat', 'secret_bunny'))
CARD_CLIP = ','.join(f'{x / CW * 100:.3f}% {(top - y) / CH * 100:.3f}%' for x, y in pts)
CARD_CLIP_SHOW = ','.join(f'{x / CW * 100:.3f}% {(top - max(y, 0)) / CH * 100:.3f}%' for x, y in pts)
# 沿刀线内侧一圈棕色虚线「缝线」，和单盒的云朵框一样
stitch_d = 'M' + ' L'.join(f'{x:.2f},{top - y:.2f}' for x, y in pts if y >= 0) + ' Z'
STITCH = (f'<svg class="stitch" viewBox="0 0 {CW} {CH}" style="width:{CW}mm;height:{CH}mm">'
          f'<path d="{stitch_d}" fill="none" stroke="{BROWN}" stroke-width="7" stroke-opacity=".0"/>'
          f'<path d="{stitch_d}" fill="none" stroke="#c98a3c" stroke-width="3.2" stroke-dasharray="3.4 2.4" transform="translate(0 0)" vector-effect="non-scaling-stroke"/></svg>')
CARD_INNER = f'''
  {back_puffs}{figs}{front}
  <div class="stage"><div class="label"><b>Série 1 · 17 modèles, dont 3 secrets</b><i>Series 1 · 17 designs, 3 secrets</i></div></div>
  <div class="lineup">{LINEUP}</div>
  <div class="cbadge"><div class="bowtop">{bow(54, 'c')}</div><b>BUDOUDOU</b><span>Peluches surprises · Mystery plush</span></div>
  {deco(PAW, 30, top - 120, 9, '#e8b04a', -12)}{deco(STAR, 380, top - 112, 8, '#e8b04a')}{deco(STAR, 22, top - 92, 6, '#f29bb0')}
  <div class="inset-stitch">{STITCH}</div>'''

GINGHAM = ('repeating-linear-gradient(0deg, rgba(240,176,52,.42) 0 5mm, transparent 5mm 10mm),'
           'repeating-linear-gradient(90deg, rgba(240,176,52,.42) 0 5mm, transparent 5mm 10mm), #fdf0c9')
SCALLOP = f'radial-gradient(circle at 4mm 0, transparent 2.6mm, {CREAM} 2.8mm) 0 0 / 8mm 100% repeat-x'
CSS = f'''{fonts}
* {{ box-sizing: border-box; margin: 0; padding: 0; }}
.cardart {{ position: absolute; width: {CW}mm; height: {CH}mm; overflow: hidden; background: #fffaf0; }}
.cardart i.cl {{ position: absolute; border-radius: 50%; display: block; background: #fffaf0; }}
.fig {{ position: absolute; filter: drop-shadow(0 1.2mm 0 rgba(122,69,24,.16)); }}
.sec {{ position: absolute; background: {SEC}; -webkit-mask-size: 100% 100%; mask-size: 100% 100%; }}
.q {{ position: absolute; text-align: center; font-family: 'Baloo'; font-weight: 800; font-size: 76pt; line-height: 1; color: #f6d27a; }}
.odds {{ position: absolute; text-align: center; font-family: 'Baloo'; font-weight: 700; font-size: 10.5pt; line-height: 1.05; color: #fff; }}
.stage {{ position: absolute; left: 0; right: 0; top: {top - 58:.2f}mm; height: {58 + CC.LEG_L}mm; background: {GINGHAM}; }}
.stage .label {{ position: absolute; left: 50%; top: 12mm; transform: translateX(-50%); width: 300mm; background: {CREAM}; border: .7mm dashed #c98a3c; border-radius: 9mm; padding: 3mm 0 2.6mm; text-align: center; color: {BROWN}; }}
.stage .label b {{ display: block; font-family: 'Baloo'; font-weight: 800; font-size: 15pt; line-height: 1.1; }}
.stage .label i {{ display: block; font-style: normal; font-family: 'Baloo'; font-weight: 800; font-size: 15pt; line-height: 1.1; opacity: .8; }}
.cbadge {{ position: absolute; left: 50%; top: {top - 156:.2f}mm; transform: translateX(-50%); text-align: center; color: {BROWN}; }}
.cbadge .bowtop {{ position: absolute; left: 50%; top: -22mm; transform: translateX(-50%); }}
.cbadge b {{ display: block; font-family: 'Baloo'; font-weight: 800; font-size: 64pt; line-height: 1; letter-spacing: .01em; }}
.cbadge span {{ display: inline-block; margin-top: 1.5mm; background: {YEL}; color: {BROWN}; font-family: 'Baloo'; font-weight: 800; font-size: 13pt; padding: 1mm 6mm .6mm; border-radius: 2mm; }}
.lineup {{ position: absolute; left: 28mm; right: 28mm; top: {top - 104:.2f}mm; height: 34mm; display: flex; justify-content: space-between; align-items: flex-end; }}
.lineup img {{ width: 19.5mm; height: 28mm; object-fit: contain; filter: drop-shadow(0 .5mm 0 rgba(122,69,24,.15)); }}
.lineup .ls {{ position: relative; width: 19.5mm; height: 28mm; background: {SEC}; -webkit-mask-size: contain; mask-size: contain; -webkit-mask-repeat: no-repeat; mask-repeat: no-repeat; -webkit-mask-position: center bottom; mask-position: center bottom; }}
.lineup .ls b {{ position: absolute; left: 0; right: 0; top: 8mm; text-align: center; font-family: 'Baloo'; font-weight: 800; font-size: 18pt; line-height: 1; color: #f6d27a; }}
.deco {{ position: absolute; }} .deco svg {{ width: 100%; height: 100%; fill: currentColor; display: block; }}
.inset-stitch {{ position: absolute; inset: 0; pointer-events: none; }} .inset-stitch svg {{ position: absolute; left: 0; top: 0; overflow: visible; }}
'''

open(os.path.join(HERE, 'cloud_card_gingham.html'), 'w').write(
    f'<!DOCTYPE html><html><head><meta charset="utf-8"><style>{CSS} html,body{{width:{CW + 6}mm;height:{CH + 6}mm;background:#fff}}</style></head>'
    f'<body><div class="cardart" style="left:3mm;top:3mm;clip-path:polygon({CARD_CLIP})">{CARD_INNER}</div></body></html>')

# ---------------- 场景 ----------------
def cubic(p, n=28):
    out = []
    for i in range(n + 1):
        u = i / n; a, b, c, d = p
        out.append(tuple((1-u)**3*a[j] + 3*(1-u)**2*u*b[j] + 3*(1-u)*u**2*c[j] + u**3*d[j] for j in (0, 1)))
    return out
def side_clip():
    ps = [(D - z, h) for z, h in cubic(SW)]
    return ','.join([f'{z / D * 100:.2f}% {(Hb - h) / Hb * 100:.2f}%' for z, h in ps] + ['0% 100%', '100% 100%'])
def face(w, h, cls, tf, inner='', clip=None):
    cp = f';clip-path:polygon({clip})' if clip else ''
    return f'<div class="face {cls}" style="width:{w}mm;height:{h}mm;margin-left:-{w/2}mm;margin-top:-{h/2}mm;transform:{tf}{cp}">{inner}</div>'
def grp(x, y, z, inner): return f'<div class="grp" style="transform:translate3d({x}mm,{y}mm,{z}mm)">{inner}</div>'

# 单盒正面：照着 V07 的样子（格子底 + 奶油面板 + 棕色字标 + 蝴蝶结 + 三只主图）
HERO3 = ''.join(f'<img src="{crop_uri(n)}" style="width:{w}mm;margin:0 -6mm">' for n, w in (('duck', 44), ('fox', 52), ('elephant', 44)))
def unit_front(i):
    return (f'<div class="uf"><div class="ufp"><div class="ufbow">{bow(30, f"u{i}")}</div><b>BUDOUDOU</b>'
            f'<span>Peluche surprise · Mystery plush</span><div class="ufh">{HERO3}</div></div></div>')
_ui = [0]
def unit(x, z):
    _ui[0] += 1
    return grp(x, -BH / 2, z, face(BW, BH, 'ging', f'translateZ({BD/2}mm)', unit_front(_ui[0])) +
               face(BW, BD, 'ging', f'rotateX(90deg) translateZ({BH/2}mm)') +
               face(BD, BH, 'ging shade', f'rotateY(90deg) translateZ({BW/2}mm)'))
units = ''.join(unit(-BW + i * BW, D / 2 - BD / 2 - 1.5 - row * BD) for row in (1, 0) for i in range(3))

backdrop = (f'<div class="bd"><div class="bdi">'
            + ''.join(deco(PAW if k % 2 else STAR, x, y, s, c, r) for k, (x, y, s, c, r) in enumerate(
                [(30, 30, 9, '#e8b04a', -10), (380, 40, 8, '#f29bb0', 0), (60, 120, 7, '#e8b04a', 14), (350, 130, 10, '#f29bb0', -6),
                 (200, 18, 7, '#e8b04a', 0), (390, 210, 7, '#e8b04a', 8), (20, 220, 8, '#f29bb0', 0)]))
            + '</div></div>')
front_wall = (f'<div class="fw"><div class="fwl"><div class="fwbow">{bow(26, "f")}</div>'
              f'<b>Coffret de 6 peluches surprises</b><i>Box of 6 mystery plushies</i></div></div>')
side_art = '<div class="ging" style="position:absolute;inset:0"></div>'

SCENE_CSS = CSS + f'''
html, body {{ width: 1600px; height: 1500px; background: #efe7da; overflow: hidden; }}
.scene {{ position: absolute; left: 50%; top: 66%; width: 0; height: 0; perspective: 4200px; }}
.world {{ position: absolute; transform-style: preserve-3d; }}
.grp {{ position: absolute; transform-style: preserve-3d; }}
.face {{ position: absolute; left: 0; top: 0; transform-origin: center; overflow: hidden; }}
.cardwrap {{ overflow: visible; filter: drop-shadow(0 0 .7mm rgba(122,69,24,.5)) drop-shadow(4mm 7mm 5mm rgba(122,69,24,.30)); }}
.ging {{ background: {GINGHAM}; }} .shade::after {{ content: ""; position: absolute; inset: 0; background: rgba(122,69,24,.10); }}
.kraft {{ background: #eadfc8; }}
.bd {{ position: absolute; inset: 0; background: {GINGHAM}; }}
.bdi {{ position: absolute; inset: 0; }}
.uf {{ position: absolute; inset: 0; background: {GINGHAM}; }}
.ufp {{ position: absolute; left: 9mm; right: 9mm; top: 14mm; bottom: 12mm; background: {CREAM}; border-radius: 9mm; border: .6mm dashed #c98a3c; text-align: center; color: {BROWN}; }}
.ufbow {{ position: absolute; left: 50%; top: -9mm; transform: translateX(-50%); }}
.ufp b {{ display: block; font-family: 'Baloo'; font-weight: 800; font-size: 25pt; margin-top: 10mm; line-height: 1; }}
.ufp span {{ display: inline-block; margin-top: 1.5mm; background: {YEL}; font-family: 'Baloo'; font-weight: 800; font-size: 7pt; padding: .6mm 2.5mm .3mm; border-radius: 1.4mm; }}
.ufh {{ position: absolute; left: 0; right: 0; top: 42mm; display: flex; justify-content: center; align-items: flex-end; }}
.ufh img {{ height: auto; filter: drop-shadow(0 .8mm 0 rgba(122,69,24,.15)); }}
.fw {{ position: absolute; inset: 0; background: {GINGHAM}; }}
.fwl {{ position: absolute; left: 50%; top: 13mm; transform: translateX(-50%); width: 270mm; background: {CREAM}; border: .7mm dashed #c98a3c; border-radius: 9mm; padding: 4mm 0 3mm; text-align: center; color: {BROWN}; }}
.fwbow {{ position: absolute; left: -12mm; top: -8mm; transform: rotate(-14deg); }}
.fwl b {{ display: block; font-family: 'Baloo'; font-weight: 800; font-size: 17pt; line-height: 1.1; }}
.fwl i {{ display: block; font-style: normal; font-family: 'Baloo'; font-weight: 800; font-size: 17pt; line-height: 1.1; opacity: .8; }}
.shadow {{ position: absolute; left: -700px; top: 40px; width: 1400px; height: 260px; background: radial-gradient(ellipse at center, rgba(90,60,20,.26), transparent 65%); filter: blur(10px); }}
.lidtop {{ position: absolute; inset: 0; background: {GINGHAM}; }}
.lidtop .ufp {{ left: 70mm; right: 70mm; top: 26mm; bottom: 26mm; }}
.lidtop .ufp b {{ font-size: 44pt; margin-top: 18mm; }} .lidtop .ufp span {{ font-size: 12pt; padding: 1mm 4mm .5mm; }}
.flap {{ position: absolute; inset: 0; background: {GINGHAM}; }}
'''
open_world = (grp(0, -Hb / 2, -D / 2, face(L, Hb, 'kraft', '')) +
              grp(0, -Hb - (Dl + Hf) / 2, -D / 2 - 3, face(L + 3, Dl + Hf, '', '', backdrop)) +
              grp(0, -Hb - top / 2 + CC.LEG_L / 2, -D / 2 + 3,
                  f'<div class="face cardwrap" style="width:{CW}mm;height:{CH}mm;margin-left:-{CW/2}mm;margin-top:-{CH/2}mm">'
                  f'<div class="cardart" style="left:0;top:0;clip-path:polygon({CARD_CLIP_SHOW})">{CARD_INNER}</div></div>') +
              units +
              grp(0, -hf / 2, D / 2, face(L, hf, '', '', front_wall)) +
              grp(L / 2, -Hb / 2, 0, face(D, Hb, 'ging shade', 'rotateY(90deg)', clip=side_clip())) +
              grp(-L / 2, -Hb / 2, 0, face(D, Hb, 'kraft', 'rotateY(90deg)', clip=side_clip())))
def page(world, rot):
    return (f'<!DOCTYPE html><html><head><meta charset="utf-8"><style>{SCENE_CSS}</style></head><body>'
            f'<div class="scene"><div class="shadow"></div><div class="world" style="transform:{rot}">{world}</div></div></body></html>')
open(os.path.join(HERE, 'display6_gingham_open.html'), 'w').write(page(open_world, 'scale(.5) rotateX(-10deg) rotateY(-22deg) translateY(120mm)'))

# 合上：盖顶 + 前面（前盖板 + 前墙） + 侧面
lid_top = (f'<div class="lidtop"><div class="ufp"><div class="ufbow">{bow(48, "l")}</div><b>BUDOUDOU</b>'
           f'<span>Coffret de 6 · Box of 6</span></div></div>')
front_closed = (f'<div class="flap" style="height:{Hf}mm;position:absolute;left:0;right:0;top:0">'
                f'<div class="ufp" style="left:70mm;right:70mm;top:12mm;bottom:8mm;overflow:hidden"><div class="ufbow">{bow(34, "fc")}</div>'
                f'<b style="font-size:30pt;margin-top:9mm">BUDOUDOU</b><span style="font-size:10pt">Peluches surprises · Mystery plush</span>'
                f'<div class="ufh" style="top:auto;bottom:5mm">{"".join(f"<img src=\'{crop_uri(n)}\' style=\'width:{w}mm;margin:0 -5mm\'>" for n, w in (("fox", 38), ("dog", 42), ("piggy", 37)))}</div></div></div>'
                f'<div style="position:absolute;left:0;right:0;bottom:0;height:{hf}mm">{front_wall}</div>')
closed_world = grp(0, -Hb / 2, 0,
                   face(L + 3, Dl, '', f'rotateX(90deg) translateZ({Hb/2}mm)', lid_top) +
                   face(L + 3, Hb, '', f'translateZ({Dl/2}mm)', front_closed) +
                   face(Dl, Hb, 'ging shade', f'rotateY(90deg) translateZ({(L + 3)/2}mm)'))
open(os.path.join(HERE, 'display6_gingham_closed.html'), 'w').write(page(closed_world, 'scale(.62) rotateX(-24deg) rotateY(-30deg) translateY(-20mm)'))
print('ok')
