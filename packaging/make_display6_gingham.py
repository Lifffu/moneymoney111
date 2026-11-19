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
PINK, RED, GREEN = '#f29bb0', '#e8553e', '#8cc47e'
CHERRY = ('<svg viewBox="0 0 40 40" style="width:100%;height:100%;display:block"><path d="M21 4 C18 12 13 18 11 24 M21 4 C23 13 27 18 29 22" fill="none" stroke="#6b8f3a" stroke-width="2" stroke-linecap="round"/>'
          '<path d="M21 4 C27 1 34 4 35 9 C29 10 24 8 21 4Z" fill="#8cc47e"/><circle cx="11" cy="29" r="8" fill="#e8553e"/><circle cx="29" cy="27" r="8" fill="#e8553e"/>'
          '<circle cx="8" cy="26" r="2.2" fill="#fff" opacity=".7"/><circle cx="26" cy="24" r="2.2" fill="#fff" opacity=".7"/></svg>')
FLOWER = ('<svg viewBox="0 0 40 40" style="width:100%;height:100%;display:block"><g fill="#f29bb0">' +
          ''.join(f'<ellipse cx="20" cy="10" rx="7" ry="9" transform="rotate({a} 20 20)"/>' for a in (0, 72, 144, 216, 288)) +
          '</g><circle cx="20" cy="20" r="5.5" fill="#f6c453"/></svg>')
DAISY = FLOWER.replace('#f29bb0', '#ffffff').replace('<g fill="#ffffff">', '<g fill="#ffffff" stroke="#e7cf9a" stroke-width="1">')
SPRIG = ('<svg viewBox="0 0 40 40" style="width:100%;height:100%;display:block"><path d="M6 36 C14 26 22 16 34 6" fill="none" stroke="#6b8f3a" stroke-width="2" stroke-linecap="round"/>'
         '<g fill="#8cc47e"><ellipse cx="14" cy="24" rx="6" ry="3" transform="rotate(-50 14 24)"/><ellipse cx="22" cy="16" rx="6" ry="3" transform="rotate(-50 22 16)"/>'
         '<ellipse cx="18" cy="28" rx="6" ry="3" transform="rotate(20 18 28)"/><ellipse cx="26" cy="20" rx="6" ry="3" transform="rotate(20 26 20)"/></g></svg>')
def ic(svg, x, y, s, rot=0):   # 彩色图标（自带颜色）
    return f'<div class="ic" style="left:{x}mm;top:{y}mm;width:{s}mm;height:{s}mm;transform:rotate({rot}deg)">{svg}</div>'
CLOUD_PATH = 'M30 92 C10 92 4 74 16 64 C4 52 14 32 32 36 C34 16 58 10 70 24 C80 6 112 6 120 24 C132 10 160 14 162 34 C182 30 196 48 184 62 C198 72 190 92 170 92 Z'
def cloud_badge(w, h, inner, uid):
    """单盒同款：奶油云朵框 + 棕色虚线缝边，里面放字标"""
    return (f'<div class="cbx" style="width:{w}mm;height:{h}mm"><svg viewBox="0 0 200 100" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;overflow:visible">'
            f'<path d="{CLOUD_PATH}" fill="#fff6df" stroke="#e2b25a" stroke-width="3"/>'
            f'<path d="{CLOUD_PATH}" fill="none" stroke="#b7782f" stroke-width="1.2" stroke-dasharray="3 2.4" transform="translate(100 50) scale(.93) translate(-100 -50)"/></svg>'
            f'<div class="cbi">{inner}</div></div>')
def ribbon(text, w, fs):
    """黄色丝带横幅（两头折角）"""
    return (f'<div class="rib" style="width:{w}mm;font-size:{fs}pt"><svg viewBox="0 0 200 30" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%">'
            f'<path d="M0 8 L14 8 L14 26 L0 26 L7 17 Z M200 8 L186 8 L186 26 L200 26 L193 17 Z" fill="#e2a83a"/>'
            f'<path d="M12 2 H188 V24 H12 Z" fill="#f6c453" stroke="#b7782f" stroke-width="1"/></svg><span>{text}</span></div>')
def stamp(big, small, d):
    """圆形花边贴纸"""
    return (f'<div class="stamp" style="width:{d}mm;height:{d}mm"><svg viewBox="0 0 100 100" style="position:absolute;inset:0;width:100%;height:100%">'
            + ''.join(f'<circle cx="{50 + 44 * __import__("math").cos(k * 0.3927):.2f}" cy="{50 + 44 * __import__("math").sin(k * 0.3927):.2f}" r="8" fill="#fff6df"/>' for k in range(16))
            + '<circle cx="50" cy="50" r="44" fill="#fff6df"/><circle cx="50" cy="50" r="38" fill="none" stroke="#b7782f" stroke-width="1.2" stroke-dasharray="3 2.4"/></svg>'
            f'<b>{big}</b><i>{small}</i></div>')
TILE_BG = ['#fde2e4', '#e2ecf9', '#fdeccf', '#e8f3df', '#efe4f7', '#fff1c9', '#fde2e4']
def tiles(names, w, h, secret_names=()):
    out = ''.join(f'<div class="tile" style="width:{w}mm;height:{h}mm;background:{TILE_BG[k % len(TILE_BG)]}"><img src="{crop_uri(n)}"></div>' for k, n in enumerate(names))
    out += ''.join(f'<div class="tile sec-t" style="width:{w}mm;height:{h}mm"><div class="sm" style="-webkit-mask-image:url({crop_uri(n)});mask-image:url({crop_uri(n)})"></div><b>?</b></div>' for n in secret_names)
    return out
BUNTING = ''.join(f'<i style="border-top-color:{c}"></i>' for c in ([PINK, YEL, '#fff6df', '#8fc3e8'] * 8)[:26])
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
FR = {'dog': 'Truffe Blanche', 'panda': 'Sésame', 'siamese': 'Moka', 'husky': 'Earl Grey', 'otter': 'Latté', 'fox': 'Érable', 'penguin': 'Espresso',
      'teddy': 'Cacao', 'redpanda': 'Cannelle', 'elephant': 'Bleuet', 'piggy': 'Fraise', 'duck': 'Citron', 'bunny': 'Pêche', 'monkey': 'Caramel'}
SECS = [('secret_cat', '1/34'), ('secret_sheep', '★ 1/68'), ('secret_bunny', '1/34')]  # 大隐藏放中间
GOLD, VDARK, VLIGHT = '#f2c25b', '#3f3163', '#c7b6ee'
SPARK = '<svg viewBox="0 0 20 20"><path d="M10 0 C11 7 13 9 20 10 C13 11 11 13 10 20 C9 13 7 11 0 10 C7 9 9 7 10 0Z" fill="#f2c25b"/></svg>'
def vault(w, h, title=True, fs=1.0):
    """隐藏款单独一格：深紫底 + 金色虚线框 + 三个拱门聚光位，剪影浅紫发光，金色问号，金色概率牌"""
    nich = ''.join(f'<div class="vn{" big" if n == "secret_sheep" else ""}"><div class="va"><div class="vs" style="-webkit-mask-image:url({crop_uri(n)});mask-image:url({crop_uri(n)})"></div>'
                   f'<b style="font-size:{22*fs:.1f}pt">?</b></div><span style="font-size:{7.5*fs:.1f}pt">{o}</span></div>' for n, o in SECS)
    head = (f'<div class="vh" style="font-size:{11*fs:.1f}pt"><i class="sp">{SPARK}</i>Éditions secrètes<i class="sp">{SPARK}</i>'
            f'<small style="font-size:{7.5*fs:.1f}pt">Secret editions · 3</small></div>') if title else ''
    stars = ''.join(f'<i class="vst" style="left:{x}%;top:{y}%;width:{z}mm">{SPARK}</i>' for x, y, z in ((6, 10, 3), (93, 14, 2.4), (88, 88, 3), (4, 80, 2.2), (50, 4, 2)))
    return f'<div class="vault" style="width:{w}mm;height:{h}mm">{stars}{head}<div class="vrow">{nich}</div></div>'
VAULT_CSS = f'''
.vault {{ position: relative; box-sizing: border-box; border-radius: 7mm; padding: 3mm 3mm 3.5mm; display: flex; flex-direction: column;
  background: radial-gradient(120% 80% at 50% 0%, #5b4a8a 0%, {VDARK} 70%); box-shadow: 0 0 0 1.2mm {CREAM}, 0 0 0 1.8mm {GOLD}, 0 1.5mm 0 1.8mm rgba(122,69,24,.25); }}
.vault::before {{ content: ''; position: absolute; inset: 1.6mm; border: .45mm dashed {GOLD}; border-radius: 5.6mm; opacity: .8; pointer-events: none; }}
.vh {{ text-align: center; color: {GOLD}; font-family: 'Baloo'; font-weight: 800; line-height: 1.05; margin: 1mm 0 1.5mm; }}
.vh small {{ display: block; color: #e9defc; font-weight: 700; opacity: .85; }}
.vh .sp {{ display: inline-block; width: .8em; height: .8em; margin: 0 1.2mm; vertical-align: .05em; }}
.vst {{ position: absolute; aspect-ratio: 1; opacity: .9; }} .vst svg, .vh .sp svg {{ display: block; width: 100%; height: 100%; }}
.vrow {{ flex: 1; display: flex; gap: 2.4mm; min-height: 0; align-items: stretch; }}
.vn:not(.big) .va {{ margin-top: 12%; }}
.vn.big {{ flex: 1.3; }} .vn.big .va {{ box-shadow: inset 0 0 0 .7mm {GOLD}, 0 0 2.5mm rgba(242,194,91,.6); background: radial-gradient(75% 60% at 50% 60%, rgba(255,214,120,.7) 0%, rgba(242,194,91,0) 72%), #2c2148; }}
.vn.big span {{ font-size: 1.15em; }}
.vn {{ flex: 1; display: flex; flex-direction: column; align-items: center; min-height: 0; }}
.va {{ position: relative; flex: 1; width: 100%; border-radius: 50% 50% 2.5mm 2.5mm / 30% 30% 2.5mm 2.5mm; overflow: hidden;
  background: radial-gradient(70% 55% at 50% 62%, rgba(242,194,91,.45) 0%, rgba(242,194,91,0) 70%), #2c2148; box-shadow: inset 0 0 0 .5mm rgba(242,194,91,.7); }}
.vs {{ position: absolute; left: 3%; right: 3%; top: 16%; bottom: 3%; background: linear-gradient(180deg, {VLIGHT}, #8f7bc6);
  -webkit-mask-size: contain; mask-size: contain; -webkit-mask-repeat: no-repeat; mask-repeat: no-repeat; -webkit-mask-position: center bottom; mask-position: center bottom;
  filter: drop-shadow(0 0 1.4mm rgba(255,236,170,.9)); }}
.va b {{ position: absolute; left: 0; right: 0; top: 50%; text-align: center; font-family: 'Baloo'; font-weight: 800; line-height: 1; color: {GOLD};
  text-shadow: 0 .5mm 0 {VDARK}, 0 0 2mm rgba(63,49,99,.9); }}
.vn span {{ margin-top: 1.4mm; background: {GOLD}; color: {VDARK}; font-family: 'Baloo'; font-weight: 800; line-height: 1; padding: .7mm 2mm .4mm; border-radius: 9mm; white-space: nowrap; }}
'''
def cast(w, h, fs, secrets=True):
    """全系列站成一排（不加方块）：照片 + 法语名字；隐藏款 = 剪影 + 问号 + 概率"""
    out = ''.join(f'<figure class="cf" style="width:{w}mm"><img src="{crop_uri(n)}" style="height:{h}mm"><figcaption style="font-size:{fs}pt">{FR[n]}</figcaption></figure>' for n in REG)
    if not secrets: return out
    out += ''.join(f'<figure class="cf cs" style="width:{w}mm"><div class="sm" style="height:{h}mm;-webkit-mask-image:url({crop_uri(n)});mask-image:url({crop_uri(n)})"><b style="font-size:{fs * 2.6:.0f}pt">?</b></div>'
                   f'<figcaption style="font-size:{fs}pt">{o}</figcaption></figure>' for n, o in SECS)
    return out
CARD_CLIP = ','.join(f'{x / CW * 100:.3f}% {(top - y) / CH * 100:.3f}%' for x, y in pts)
CARD_CLIP_SHOW = ','.join(f'{x / CW * 100:.3f}% {(top - max(y, 0)) / CH * 100:.3f}%' for x, y in pts)
# 沿刀线内侧一圈棕色虚线「缝线」，和单盒的云朵框一样
stitch_d = 'M' + ' L'.join(f'{x:.2f},{top - y:.2f}' for x, y in pts if y >= 0) + ' Z'
STITCH = (f'<svg class="stitch" viewBox="0 0 {CW} {CH}" style="width:{CW}mm;height:{CH}mm">'
          f'<path d="{stitch_d}" fill="none" stroke="{BROWN}" stroke-width="9" vector-effect="non-scaling-stroke"/>'
          f'<path d="{stitch_d}" fill="none" stroke="#fff" stroke-width="2.6" stroke-dasharray="7 5" transform="translate(0 0)" vector-effect="non-scaling-stroke" opacity=".95"/></svg>')
CARD_INNER = f'''
  {back_puffs}{figs}{front}
  <div class="stage"><div class="bunting">{BUNTING}</div><div class="cast">{cast(22.2, 33, 6.2, False)}<div class="vwrap">{vault(76, 41, False, .62)}</div></div>
</div>
  <div class="ctext"><b>Série 1 · 14 modèles + 3 secrets</b><i>Series 1 · 14 designs + 3 secrets</i></div>
  <div class="cbadge">{cloud_badge(178, 66, '<b>BUDOUDOU<sup class="tm">™</sup></b>', 'c')}<div class="bowtop">{bow(46, 'c')}</div>{ribbon('Peluches surprises · Mystery plush', 150, 12)}</div>
  {ic(CHERRY, 30, top - 128, 16, -14)}{ic(FLOWER, 372, top - 132, 14, 10)}{ic(DAISY, 392, top - 116, 10)}{ic(SPRIG, 14, top - 112, 13, -20)}
  {deco(PAW, 58, top - 104, 8, '#e8b04a', -12)}{deco(STAR, 348, top - 106, 8, '#e8b04a')}{deco(STAR, 112, top - 132, 6, '#f29bb0')}{deco(STAR, 292, top - 138, 6, '#f29bb0')}
  <div class="inset-stitch">{STITCH}</div>'''

GINGHAM = ('repeating-linear-gradient(0deg, rgba(240,176,52,.42) 0 5mm, transparent 5mm 10mm),'
           'repeating-linear-gradient(90deg, rgba(240,176,52,.42) 0 5mm, transparent 5mm 10mm), #fdf0c9')
SCALLOP = f'radial-gradient(circle at 4mm 0, transparent 2.6mm, {CREAM} 2.8mm) 0 0 / 8mm 100% repeat-x'
CLOUD_STYLE = os.environ.get('CLOUD_STYLE', 'sky')
CARD_BG, PUFF_BG = {
    'puffy': ('#fffaf0', 'radial-gradient(circle at 46% 38%, #fffdf7 0 56%, #fdf0d4 80%, #f6dcaa 100%)'),
    'sky':   ('#cfe7f6', 'radial-gradient(circle at 46% 38%, #e3f2fb 0 56%, #cfe7f6 85%, #b5d8ef 100%)'),
    'dots':  ('radial-gradient(circle, rgba(255,255,255,.95) 1.3mm, transparent 1.45mm) 0 0 / 9mm 9mm, radial-gradient(circle, rgba(255,255,255,.95) 1.3mm, transparent 1.45mm) 4.5mm 4.5mm / 9mm 9mm, #f9d3dc', 'transparent'),
}[CLOUD_STYLE]
CSS = f'''{fonts}{VAULT_CSS}
* {{ box-sizing: border-box; margin: 0; padding: 0; }}
.cardart {{ position: absolute; width: {CW}mm; height: {CH}mm; overflow: hidden; background: {CARD_BG}; }}
.cardart i.cl {{ position: absolute; border-radius: 50%; display: block; background: {PUFF_BG}; }}
.fig {{ position: absolute; filter: drop-shadow(0 1.2mm 0 rgba(122,69,24,.16)); }}
.sec {{ position: absolute; background: {SEC}; -webkit-mask-size: 100% 100%; mask-size: 100% 100%; }}
.q {{ position: absolute; text-align: center; font-family: 'Baloo'; font-weight: 800; font-size: 76pt; line-height: 1; color: #f6d27a; }}
.odds {{ position: absolute; text-align: center; font-family: 'Baloo'; font-weight: 700; font-size: 10.5pt; line-height: 1.05; color: #fff; }}
.stage {{ position: absolute; left: 0; right: 0; top: {top - 58:.2f}mm; height: {58 + CC.LEG_L}mm; background: {GINGHAM}; }}
.stage .label {{ position: absolute; left: 50%; top: 18mm; transform: translateX(-50%); width: 300mm; background: {CREAM}; border: .7mm dashed #c98a3c; border-radius: 9mm; padding: 3mm 0 2.6mm; text-align: center; color: {BROWN}; }}
.stage .label b {{ display: block; font-family: 'Baloo'; font-weight: 800; font-size: 15pt; line-height: 1.1; }}
.stage .label i {{ display: block; font-style: normal; font-family: 'Baloo'; font-weight: 800; font-size: 15pt; line-height: 1.1; opacity: .8; }}
.cbadge {{ position: absolute; left: 50%; top: {top - 172:.2f}mm; transform: translateX(-50%); text-align: center; color: {BROWN}; width: 178mm; }}
.cbadge .bowtop {{ position: absolute; left: 50%; top: -15mm; transform: translateX(-50%); }}
.cbadge .rib {{ margin: -9mm auto 0; }}
.cbx {{ position: relative; margin: 0 auto; }} .cbi {{ position: absolute; inset: 0; display: grid; place-items: center; }}
.cbx b {{ font-family: 'Baloo'; font-weight: 800; font-size: 56pt; line-height: 1; color: {BROWN}; letter-spacing: .01em; margin-top: 4mm; }}
.rib {{ position: relative; height: 10mm; display: grid; place-items: center; font-family: 'Baloo'; font-weight: 800; color: {BROWN}; }} .rib span {{ position: relative; margin-top: -1mm; }}
.stamp {{ position: absolute; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; color: {BROWN}; transform: rotate(10deg); }}
.stamp b {{ position: relative; font-family: 'Baloo'; font-weight: 800; font-size: 34pt; line-height: .9; color: #e8553e; }} .stamp i {{ position: relative; font-style: normal; font-family: 'Baloo'; font-weight: 800; font-size: 9pt; line-height: 1.05; }}
.tile {{ position: relative; border-radius: 3mm; border: .5mm solid #fff; box-shadow: 0 .6mm 0 rgba(122,69,24,.18); display: grid; place-items: end center; overflow: hidden; }}
.tile img {{ width: 92%; height: 92%; object-fit: contain; object-position: center bottom; }}
.tile.sec-t {{ background: {SEC}; }} .tile .sm {{ position: absolute; inset: 8% 6% 0; background: rgba(255,255,255,.22); -webkit-mask-size: contain; mask-size: contain; -webkit-mask-repeat: no-repeat; mask-repeat: no-repeat; -webkit-mask-position: center bottom; mask-position: center bottom; }}
.tile.sec-t b {{ position: absolute; left: 0; right: 0; top: 22%; text-align: center; font-family: 'Baloo'; font-weight: 800; font-size: 20pt; line-height: 1; color: #f6d27a; }}
.ic {{ position: absolute; }}
.bunting {{ position: absolute; left: 6mm; right: 6mm; top: 0; height: 12mm; display: flex; justify-content: space-between; border-top: .6mm solid #b7782f; }}
.bunting i {{ width: 0; height: 0; border-left: 6mm solid transparent; border-right: 6mm solid transparent; border-top: 10mm solid; }}
.cbadge span {{ display: inline-block; margin-top: 1.5mm; background: {YEL}; color: {BROWN}; font-family: 'Baloo'; font-weight: 800; font-size: 13pt; padding: 1mm 6mm .6mm; border-radius: 2mm; }}
.lineup {{ position: absolute; left: 30mm; right: 30mm; top: {top - 100:.2f}mm; height: 26mm; display: flex; justify-content: space-between; align-items: flex-end; }}
.lineup img {{ width: 19.5mm; height: 28mm; object-fit: contain; filter: drop-shadow(0 .5mm 0 rgba(122,69,24,.15)); }}
.lineup .ls {{ position: relative; width: 19.5mm; height: 28mm; background: {SEC}; -webkit-mask-size: contain; mask-size: contain; -webkit-mask-repeat: no-repeat; mask-repeat: no-repeat; -webkit-mask-position: center bottom; mask-position: center bottom; }}
.lineup .ls b {{ position: absolute; left: 0; right: 0; top: 8mm; text-align: center; font-family: 'Baloo'; font-weight: 800; font-size: 18pt; line-height: 1; color: #f6d27a; }}
.cast {{ position: absolute; left: 4mm; right: 4mm; top: 12mm; display: flex; justify-content: space-between; align-items: flex-end; }}
.vwrap {{ margin-left: 2mm; align-self: flex-end; }}
.cf {{ text-align: center; display: flex; flex-direction: column; align-items: center; }}
.cf img {{ width: 100%; object-fit: contain; object-position: center bottom; filter: drop-shadow(0 .7mm 0 rgba(122,69,24,.2)); }}
.cf figcaption {{ font-family: 'Baloo'; font-weight: 800; color: {BROWN}; line-height: 1; margin-top: .8mm; white-space: nowrap; background: {CREAM}; border-radius: 1.4mm; padding: .5mm 1.2mm .2mm; }}
.cs .sm {{ position: relative; width: 100%; background: {SEC}; -webkit-mask-size: contain; mask-size: contain; -webkit-mask-repeat: no-repeat; mask-repeat: no-repeat; -webkit-mask-position: center bottom; mask-position: center bottom; }}
.cs .sm b {{ position: absolute; left: 0; right: 0; top: 30%; text-align: center; font-family: 'Baloo'; font-weight: 800; line-height: 1; color: #f6d27a; }}
.cs figcaption {{ background: {SEC}; color: #fff; }}
.ctext {{ position: absolute; left: 50%; transform: translateX(-50%); top: {top - 96:.2f}mm; text-align: center; color: {BROWN}; font-family: 'Baloo'; font-weight: 800; font-size: 15pt; line-height: 1.15; background: {CREAM}; border: .7mm solid {BROWN}; border-radius: 8mm; padding: 2.4mm 9mm 2mm; white-space: nowrap; box-shadow: 0 1.2mm 0 rgba(122,69,24,.25); }}
.ctext b {{ display: block; }} .ctext i {{ display: block; font-style: normal; opacity: .8; }}
.tm {{ font-size: .38em; vertical-align: super; line-height: 0; margin-left: .3mm; }}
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
    return (f'<div class="uf"><div class="ufp"><div class="ufbow">{bow(30, f"u{i}")}</div><b>BUDOUDOU<sup class="tm">™</sup></b>'
            f'<span>Peluche surprise · Mystery plush</span><div class="ufh">{HERO3}</div>{ic(CHERRY, 4, 40, 12, -12)}{ic(FLOWER, 106, 36, 10, 8)}</div></div>')
_ui = [0]
def unit(x, z):
    _ui[0] += 1
    return grp(x, -BH / 2, z, face(BW, BH, 'ging', f'translateZ({BD/2}mm)', unit_front(_ui[0])) +
               face(BW, BD, 'ging', f'rotateX(90deg) translateZ({BH/2}mm)') +
               face(BD, BH, 'ging shade', f'rotateY(90deg) translateZ({BW/2}mm)'))
units = ''.join(unit(-BW + i * BW, D / 2 - BD / 2 - 1.5 - row * BD) for row in (1, 0) for i in range(3))

backdrop = (f'<div class="bd"><div class="bdi"><div class="valance"></div>'
            + ''.join(ic(svg, x, y, s, r) for svg, x, y, s, r in [
                (CHERRY, 22, 34, 22, -12), (FLOWER, 392, 30, 18, 8), (DAISY, 372, 52, 12, 0), (SPRIG, 8, 58, 18, -24),
                (FLOWER, 30, 150, 14, -6), (CHERRY, 386, 150, 18, 14), (DAISY, 400, 120, 10, 0), (SPRIG, 402, 176, 16, 30)])
            + ''.join(deco(PAW if k % 2 else STAR, x, y, s, c, r) for k, (x, y, s, c, r) in enumerate(
                [(70, 24, 8, '#e8b04a', -10), (340, 26, 8, '#f29bb0', 0), (14, 104, 9, '#e8b04a', 14), (404, 96, 8, '#f29bb0', -6),
                 (200, 14, 7, '#e8b04a', 0), (60, 200, 7, '#e8b04a', 8), (360, 214, 8, '#f29bb0', 0)]))
            + '</div></div>')
front_wall = (f'<div class="fw"><div class="fwl"><div class="fwbow">{bow(26, "f")}</div>'
              f'<b>Coffret de 6 peluches surprises</b><i>Box of 6 mystery plushies</i></div>'
              f'{ic(CHERRY, 30, 16, 20, -12)}{ic(FLOWER, 380, 14, 18, 8)}{ic(DAISY, 400, 34, 10)}{ic(SPRIG, 52, 30, 16, 20)}</div>')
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
.valance {{ position: absolute; left: 0; right: 0; top: 0; height: 13mm; background: radial-gradient(circle at 6mm 0, #fff6df 6mm, transparent 6.3mm) 0 7mm / 12mm 8mm repeat-x, linear-gradient(#fff6df, #fff6df) 0 0 / 100% 7mm no-repeat; }}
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

.lidtop .ufp b {{ font-size: 44pt; margin-top: 18mm; }} .lidtop .ufp span {{ font-size: 12pt; padding: 1mm 4mm .5mm; }}
.flap {{ position: absolute; inset: 0; background: {GINGHAM}; }}
.fcp {{ position: absolute; left: 8mm; right: 8mm; top: 8mm; bottom: 6mm; background: {CREAM}; border-radius: 10mm; border: .7mm dashed #c98a3c; }}
.fcl {{ position: absolute; left: 14mm; top: 10mm; width: 150mm; text-align: center; color: {BROWN}; }}
.fcl .bowtop {{ position: absolute; left: 50%; top: -12mm; transform: translateX(-50%); }}
.fcl .rib {{ margin: -6mm auto 0; }}
.fcl p {{ margin-top: 4mm; font-family: 'Baloo'; font-weight: 700; font-size: 10.5pt; line-height: 1.25; }} .fcl p i {{ font-style: normal; opacity: .75; }}
.fch {{ position: absolute; right: 30mm; bottom: 0; width: 170mm; height: 104mm; }}
.cushion {{ position: absolute; left: 6mm; right: 6mm; bottom: 4mm; height: 22mm; border-radius: 50%; background: {GINGHAM}; box-shadow: inset 0 -3mm 0 rgba(122,69,24,.12), 0 1.2mm 0 rgba(122,69,24,.18); }}
.ufh2 {{ position: absolute; left: 0; right: 0; bottom: 12mm; display: flex; justify-content: center; align-items: flex-end; }}
.ufh2 img {{ filter: drop-shadow(0 1mm 0 rgba(122,69,24,.18)); }}
.ltp {{ position: absolute; left: 12mm; right: 12mm; top: 8mm; bottom: 8mm; background: {CREAM}; border-radius: 10mm; border: .7mm dashed #c98a3c; text-align: center; color: {BROWN}; }}
.lth {{ margin-top: 4mm; }} .lth b {{ font-family: 'Baloo'; font-weight: 800; font-size: 18pt; }} .lth i {{ font-style: normal; font-family: 'Baloo'; font-weight: 800; font-size: 18pt; opacity: .75; margin-left: 4mm; }}
.ltg {{ display: flex; flex-wrap: wrap; justify-content: center; gap: 3mm; margin: 5mm 8mm 0; }}
.ltbody {{ display: flex; align-items: center; justify-content: space-between; margin: 4mm 9mm 0; height: 108mm; }}
.ltc {{ width: 252mm; display: grid; grid-template-columns: repeat(7, 1fr); gap: 3mm 1mm; }} .ltc .cf {{ width: 100% !important; }} .ltc .cf img {{ width: 33mm; }}
.scp {{ position: absolute; left: 10mm; right: 10mm; top: 14mm; bottom: 14mm; background: {CREAM}; border-radius: 10mm; border: .7mm dashed #c98a3c; text-align: center; color: {BROWN}; }}
.scp p {{ margin-top: 6mm; font-family: 'Baloo'; font-weight: 800; font-size: 11pt; line-height: 1.25; }} .scp p i {{ font-style: normal; opacity: .75; }}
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
lid_top = (f'<div class="lidtop"><div class="ltp"><div class="lth"><b>Collectionne les 17</b><i>Collect all 17</i></div>'
           f'<div class="ltbody"><div class="ltc">{cast(34, 40, 8.5, False)}</div>{vault(118, 96)}</div></div>'
           f'{ic(CHERRY, 14, 12, 20, -10)}{ic(FLOWER, 392, 14, 18, 6)}{ic(SPRIG, 8, 130, 18, -20)}{ic(DAISY, 400, 136, 12)}</div>')
HERO_CL = "".join(f"<img src='{crop_uri(n)}' style='width:{w}mm;margin:0 -7mm'>" for n, w in (("fox", 56), ("dog", 64), ("piggy", 54)))
front_closed = (f'<div class="flap" style="height:{Hf}mm;position:absolute;left:0;right:0;top:0">'
                f'<div class="fcp"><div class="fcl">{cloud_badge(150, 56, "<b style=\'font-size:44pt\'>BUDOUDOU<sup class=\'tm\'>™</sup></b>", "fc")}<div class="bowtop">{bow(40, "fc")}</div>'
                f'{ribbon("Peluches surprises · Mystery plush", 130, 11)}<p>Ouvre le couvercle : la boîte devient une scène.<br><i>Open the lid: the box becomes a stage.</i></p></div>'
                f'<div class="fch"><div class="cushion"></div><div class="ufh2">{HERO_CL}</div></div>'
                f'<div style="position:absolute;right:44mm;top:6mm">{stamp("6", "surprises<br>surprises", 36)}</div>'
                f'{ic(CHERRY, 14, 70, 16, -14)}{ic(FLOWER, 198, 8, 12, 0)}{ic(DAISY, 214, 22, 8)}{ic(SPRIG, 236, 78, 14, 24)}</div></div>'
                f'<div style="position:absolute;left:0;right:0;bottom:0;height:{hf}mm">{front_wall}</div>')
side_closed = (f'<div class="ging" style="position:absolute;inset:0"><div class="scp"><div class="lth"><b>Éditions secrètes</b><i>Secret editions</i></div>'
               f'<div style="display:flex;justify-content:center;margin-top:5mm">{vault(124, 82, False)}</div><p>Grand secret 1/68 · secrets 1/34<br><i>Big secret 1/68 · secrets 1/34</i></p></div>'
               f'{ic(FLOWER, 8, 8, 14)}{ic(CHERRY, 140, 150, 16, 12)}</div>')
closed_world = grp(0, -Hb / 2, 0,
                   face(L + 3, Dl, '', f'rotateX(90deg) translateZ({Hb/2}mm)', lid_top) +
                   face(L + 3, Hb, '', f'translateZ({Dl/2}mm)', front_closed) +
                   face(Dl, Hb, 'shade', f'rotateY(90deg) translateZ({(L + 3)/2}mm)', side_closed))
open(os.path.join(HERE, 'display6_gingham_closed.html'), 'w').write(page(closed_world, 'scale(.62) rotateX(-24deg) rotateY(-30deg) translateY(-20mm)'))
print('ok')
