#!/usr/bin/env python3
"""
V07 单盒背面空白框里的「法定信息 + 条形码」块（104 × 80 mm，透明底，直接放进背面那个虚线框里）
用法：python3 packaging/make_v07_back_info.py <字体目录> <qr.svg> [V07 预览图]
   → packaging/v07_back_info.html（印刷块）、packaging/v07_back_preview.html（放在 V07 图上的预览）
   再跑：node packaging/render_v07_back_info.js

★ 改下面 INFO。还没确定的保留 None，会印成粉色的「[à confirmer]」提醒
★ 条形码：没填 GTIN 时印一个「EXEMPLE / SAMPLE」示例码，千万别拿去印刷
"""
import base64, html, os, re, sys

INFO = {
    'gtin': None,            # GS1 Canada 给你的 12 位 UPC-A，例如 '06xxxxxxxxxx'（有校验位）
    'email': None,           # 例如 'bonjour@budoudou.ca'
    'size_cm': '16',         # 玩偶高度（厘米）
    'age': '3',              # 适用年龄，看工厂检测报告
    'materials_fr': 'Peluche : polyester. Rembourrage : fibres de polyester.',  # 貂绒=仿貂绒（合成），PP棉=聚酯纤维棉
    'materials_en': 'Plush: polyester. Filling: polyester fibre.',
    'materials_confirmed': True,
    'batch': 'S1',
}

HERE = os.path.dirname(os.path.abspath(__file__))
FONT_DIR, QR_SVG = sys.argv[1], sys.argv[2]
V07 = sys.argv[3] if len(sys.argv) > 3 else None
W, H = 104, 80
BROWN, CREAM, GOLD, PINK = '#7a4518', '#fff6df', '#d9a441', '#ff7aa2'


def data_uri(path, mime):
    with open(path, 'rb') as f:
        return 'data:%s;base64,%s' % (mime, base64.b64encode(f.read()).decode())


def font(name, file, weight):
    return "@font-face{font-family:'%s';font-weight:%d;src:url(%s) format('woff2')}" % (
        name, weight, data_uri(os.path.join(FONT_DIR, file), 'font/woff2'))


def todo(val, fr=True):
    if val:
        return html.escape(str(val))
    return '<span class="todo">[%s]</span>' % ('à confirmer' if fr else 'to confirm')


# ---------- UPC-A 条形码（GS1 规格：95 个模块，左右各 9 模块静区，可缩放 80%–200%） ----------
L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011']
R = [''.join('1' if c == '0' else '0' for c in p) for p in L]


def check_digit(d11):
    s = sum(int(c) * (3 if i % 2 == 0 else 1) for i, c in enumerate(d11))
    return str((10 - s % 10) % 10)


def upc_svg(code, mag=0.85):
    assert len(code) == 12 and code.isdigit() and check_digit(code[:11]) == code[11], 'GTIN 校验位不对'
    bits = '101' + ''.join(L[int(c)] for c in code[:6]) + '01010' + ''.join(R[int(c)] for c in code[6:]) + '101'
    m = 0.33 * mag                          # 模块宽 mm
    qz, bh = 9 * m, 22.85 * mag             # 静区、条高（mm）
    guards = set(list(range(0, 10)) + list(range(45, 50)) + list(range(85, 95)))  # 首尾数字条和护线加长
    rects, x = [], qz
    for i, b in enumerate(bits):
        if b == '1':
            hh = bh if (i in guards or i < 3 or i > 91 or 45 <= i <= 49 or i < 10 or i >= 85) else bh - 1.65 * mag * 2
            rects.append(f'<rect x="{x:.3f}" y="0" width="{m:.3f}" height="{hh:.3f}"/>')
        x += m
    tw = 95 * m + 2 * qz
    fs = 2.6 * mag * 1.15
    ty = bh + fs * 0.35
    txt = (f'<text x="{qz - 1.3 * m:.2f}" y="{ty:.2f}" text-anchor="end">{code[0]}</text>'
           f'<text x="{qz + 28 * m:.2f}" y="{ty - fs * .6:.2f}" text-anchor="middle">{code[1:6]}</text>'
           f'<text x="{qz + 67 * m:.2f}" y="{ty - fs * .6:.2f}" text-anchor="middle">{code[6:11]}</text>'
           f'<text x="{tw - qz + 1.3 * m:.2f}" y="{ty:.2f}" text-anchor="start">{code[11]}</text>')
    th = bh + fs * .5
    return tw, th, (f'<svg viewBox="0 0 {tw:.3f} {th:.3f}" style="width:{tw:.3f}mm;height:{th:.3f}mm" fill="#000">'
                    f'<rect width="{tw:.3f}" height="{th:.3f}" fill="#fff"/>{"".join(rects)}'
                    f'<g font-family="Nunito" font-weight="800" font-size="{fs:.2f}">{txt}</g></svg>')


SAMPLE = INFO['gtin'] is None
bw, bhh, BARCODE = upc_svg(INFO['gtin'] or '012345678905')

fonts = ''.join([
    font('Baloo', 'fontsource-baloo-2-5.3.0/files/baloo-2-latin-800-normal.woff2', 800),
    font('Baloo', 'fontsource-baloo-2-5.3.0/files/baloo-2-latin-700-normal.woff2', 700),
    font('Nunito', 'fontsource-nunito-5.3.0/files/nunito-latin-600-normal.woff2', 600),
    font('Nunito', 'fontsource-nunito-5.3.0/files/nunito-latin-800-normal.woff2', 800),
    font('Nunito', 'fontsource-nunito-5.3.0/files/nunito-latin-900-normal.woff2', 900),
])
with open(QR_SVG) as f:
    qr = f.read()
WARN = '<svg viewBox="0 0 24 22"><path d="M12 2 23 21H1z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 9v5M12 17v.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'
NFC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 8.5a5 5 0 0 1 0 7M9.5 6a9 9 0 0 1 0 12M13 3.5a13 13 0 0 1 0 17"/></svg>'
mat_fr = html.escape(INFO['materials_fr']) + ('' if INFO['materials_confirmed'] else ' ' + todo(None))
mat_en = html.escape(INFO['materials_en']) + ('' if INFO['materials_confirmed'] else ' ' + todo(None, False))
age = html.escape(INFO['age'])
email = INFO['email']

BLOCK = f"""
<div class="blk">
  <div class="id"><b>Marionnette en peluche surprise</b> · <i>Plush hand puppet blind box</i>
    <span class="qty">Contenu / Contents : 1</span></div>
  <div class="cols">
    <div>
      <p><strong>Contenu :</strong> 1 marionnette en peluche au hasard parmi 17 modèles, dont 3 secrètes (grand secret ≈ 1/68, chaque secret ≈ 1/34). Le modèle ne peut pas être choisi. Avec 1 carte NFC.</p>
      <p><strong>Taille :</strong> env. {todo(INFO['size_cm'])} cm. <strong>Matériaux :</strong> {mat_fr} <strong>Entretien :</strong> nettoyer en surface seulement.</p>
      <p class="w">{WARN}<span><strong>MISE EN GARDE :</strong> Retirer tous les emballages avant de donner à un enfant. Garder le sachet hors de la portée des bébés et des enfants afin d'éviter tout risque d'étouffement.</span></p>
    </div>
    <div>
      <p><strong>Contents:</strong> 1 random plush hand puppet out of 17 designs, including 3 secret editions (big secret ≈ 1/68, each secret ≈ 1/34). Design cannot be chosen. Includes 1 NFC card.</p>
      <p><strong>Size:</strong> approx. {todo(INFO['size_cm'], False)} cm. <strong>Materials:</strong> {mat_en} <strong>Care:</strong> surface wash only.</p>
      <p class="w">{WARN}<span><strong>WARNING:</strong> Remove all packaging before giving to a child. Keep the bag away from babies and children to avoid danger of suffocation.</span></p>
    </div>
  </div>
  <div class="legal">
    <strong>Distribué par / Distributed by :</strong> Peluches Budoudou, Montréal (Québec) Canada{(' · ' + html.escape(email)) if email else ' · ' + todo(None)} · NEQ 2282789629<br>
    <strong>Fabriqué en Chine / Made in China</strong> · Lot / Batch {html.escape(INFO['batch'])} · Budoudou™ est une marque de commerce de Peluches Budoudou / is a trademark of Peluches Budoudou.
  </div>
  <div class="bottom">
    <div class="qr"><div class="qrc">{qr}</div></div>
    <div class="act">
      <div class="nfc">{NFC}</div>
      <b>Touche la carte NFC ou scanne le code</b>
      <i>Tap the NFC card or scan the code</i>
      <u>budoudou.ca</u>
    </div>
    <div class="age"><b>{age}+</b><span>ans<br>years</span></div>
    <div class="bc">{BARCODE}{'<div class="sample">EXEMPLE · SAMPLE<br><small>GTIN GS1 à fournir</small></div>' if SAMPLE else ''}</div>
  </div>
</div>"""
BLOCK = re.sub(r' ([:?;!])(?=[ <])', lambda m: ' ' + m.group(1), BLOCK)  # 法语标点前的细空格

CSS = f"""{fonts}
* {{ box-sizing: border-box; margin: 0; padding: 0; }}
.blk {{ position: relative; width: {W}mm; height: {H}mm; font-family: 'Nunito', sans-serif; font-weight: 600; color: {BROWN}; font-size: 5.7pt; line-height: 1.3;
  display: flex; flex-direction: column; -webkit-print-color-adjust: exact; print-color-adjust: exact; }}
.id {{ text-align: center; font-family: 'Baloo'; font-size: 8pt; line-height: 1.1; padding-bottom: 1.4mm; border-bottom: .3mm dashed {GOLD}; }}
.id b {{ font-weight: 800; }} .id i {{ font-style: normal; font-weight: 700; opacity: .85; }}
.id .qty {{ display: block; font-family: 'Nunito'; font-weight: 900; font-size: 5.6pt; margin-top: .6mm; letter-spacing: .02em; }}
.cols {{ display: grid; grid-template-columns: 1fr 1fr; gap: 3mm; margin-top: 1.8mm; }}
.cols p + p {{ margin-top: .9mm; }}
strong {{ font-weight: 900; }}
.w {{ display: flex; gap: .9mm; align-items: flex-start; }} .w svg {{ width: 3mm; height: 2.8mm; flex: none; margin-top: .15mm; }}
.legal {{ margin-top: 1.6mm; padding-top: 1.3mm; border-top: .3mm dashed {GOLD}; font-size: 5.2pt; line-height: 1.35; }}
.bottom {{ margin-top: auto; display: flex; align-items: flex-end; gap: 2.2mm; }}
.qr {{ flex: none; background: #fff; padding: .8mm; border-radius: 1.2mm; }}
.qrc {{ width: 15mm; height: 15mm; }} .qrc svg {{ width: 100%; height: 100%; display: block; }}
.act {{ flex: 1; font-family: 'Baloo'; line-height: 1.1; padding-bottom: .5mm; }}
.act .nfc {{ width: 4.6mm; height: 4.6mm; color: {BROWN}; margin-bottom: .4mm; }} .act .nfc svg {{ width: 100%; height: 100%; display: block; }}
.act b {{ display: block; font-weight: 800; font-size: 6.3pt; }} .act i {{ display: block; font-style: normal; font-weight: 700; font-size: 5.8pt; opacity: .85; }}
.act u {{ display: inline-block; text-decoration: none; margin-top: .6mm; background: {BROWN}; color: {CREAM}; font-weight: 800; font-size: 6pt; border-radius: 3mm; padding: .2mm 2.2mm 0; }}
.age {{ flex: none; width: 10.5mm; height: 10.5mm; border: .45mm solid {BROWN}; border-radius: 50%; display: flex; flex-direction: column; align-items: center; justify-content: center; font-family: 'Baloo'; line-height: .9; margin-bottom: 1mm; }}
.age b {{ font-weight: 800; font-size: 9pt; }} .age span {{ font-weight: 700; font-size: 3.6pt; text-align: center; }}
.bc {{ position: relative; flex: none; background: #fff; padding: .6mm .2mm 0; border-radius: 1mm; }}
.bc svg {{ display: block; }}
.sample {{ position: absolute; left: -1mm; right: -1mm; top: 32%; transform: rotate(-12deg); text-align: center; background: rgba(255,122,162,.92); color: #fff; font-family: 'Baloo'; font-weight: 800; font-size: 6pt; line-height: 1; padding: .6mm 0 .3mm; border-radius: .8mm; }}
.sample small {{ font-size: 4.3pt; }}
.todo {{ background: {PINK}; color: #fff; border-radius: .6mm; padding: 0 .5mm; font-weight: 900; }}
"""

with open(os.path.join(HERE, 'v07_back_info.html'), 'w') as f:
    f.write(f'<!DOCTYPE html><html><head><meta charset="utf-8"><style>{CSS}'
            f'@page {{ size: {W}mm {H}mm; margin: 0; }} html, body {{ width: {W}mm; height: {H}mm; background: transparent; }}</style></head>'
            f'<body>{BLOCK}</body></html>')

if V07:
    # V07 预览图 2000 px 宽，背面面板 140 mm ≈ 585 px → 4.18 px/mm；空白框内侧约 (1397,854)-(1848,1206) px
    k = 585 / 140
    fx, fy, fw, fh = 1397, 854, 451, 352
    s = k * 25.4 / 96 * 96 / 25.4  # mm → 预览 px
    left = fx + (fw - W * k) / 2
    top = fy + (fh - H * k) / 2
    with open(os.path.join(HERE, 'v07_back_preview.html'), 'w') as f:
        f.write(f'<!DOCTYPE html><html><head><meta charset="utf-8"><style>{CSS} html,body{{margin:0;width:2000px;height:1840px;background:#fff}}'
                f'.pv{{position:absolute;left:{left:.1f}px;top:{top:.1f}px;transform-origin:0 0;transform:scale({k / (96 / 25.4):.4f})}}</style></head>'
                f'<body><img src="{data_uri(V07, "image/webp")}" style="position:absolute;left:0;top:0;width:2000px">'
                f'<div class="pv">{BLOCK}</div></body></html>')
print('ok', 'SAMPLE barcode' if SAMPLE else 'GTIN ' + INFO['gtin'],
      'todo:', [k for k in ('gtin', 'email', 'size_cm') if not INFO[k]] + ([] if INFO['materials_confirmed'] else ['materials']))
