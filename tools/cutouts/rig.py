# （旧）把插画版切成 5 层的脚本，现在乐园不用切图了；这里的 R 表（手脚椭圆 + 轴心）由 limbs.py 读取生成 images/illus/limbs.js
# 每个部件：椭圆 (cx, cy, rx, ry) + 转动轴心 (px, py)，坐标是 900x900 图上的像素
import sys, os, json, numpy as np, cv2
from PIL import Image
SRC = '/home/user/moneymoney111/images/illus'; OUT = sys.argv[1]; only = sys.argv[2:]
os.makedirs(OUT, exist_ok=True)
R = {
 'dog':      {'aL': (265,450,70,70,330,420), 'aR': (640,450,65,70,590,420), 'fL': (330,770,80,55,330,720), 'fR': (550,775,75,50,550,725)},
 'panda':    {'aL': (235,530,85,80,310,490), 'aR': (675,550,65,60,620,510), 'fL': (310,820,85,45,310,780), 'fR': (600,820,90,45,600,780)},
 'siamese':  {'aL': (290,470,80,75,360,440), 'aR': (620,410,75,85,560,430), 'fL': (410,720,60,55,420,670), 'fR': (610,700,70,55,600,650)},
 'husky':    {'aL': (255,460,65,85,320,440), 'aR': (645,480,65,85,580,450), 'fL': (310,720,70,60,330,660), 'fR': (590,690,75,55,580,640)},
 'otter':    {'aL': (235,470,75,90,300,440), 'aR': (690,450,55,90,640,430), 'fL': (340,770,80,65,350,710), 'fR': (650,730,70,65,640,680)},
 'fox':      {'aL': (250,490,75,90,320,450), 'aR': (615,470,60,90,560,440), 'fL': (280,730,80,65,300,680), 'fR': (575,730,75,65,560,680)},
 'penguin':  {'aL': (240,450,60,105,300,400), 'aR': (655,435,55,85,600,400), 'fL': (300,790,90,50,320,740), 'fR': (560,800,95,45,560,750)},
 'teddy':    {'aL': (255,495,72,90,325,455), 'aR': (670,450,62,85,610,425), 'fL': (330,780,70,45,340,740), 'fR': (610,760,70,45,600,720)},
 'redpanda': {'aL': (250,410,70,90,320,380), 'aR': (660,430,60,90,600,400), 'fL': (290,730,70,55,300,690), 'fR': (620,710,60,55,610,670)},
 'elephant': {'aL': (280,460,60,80,330,430), 'aR': (640,380,60,110,590,400), 'fL': (390,700,70,55,400,660), 'fR': (640,680,60,50,630,640)},
 'piggy':    {'aL': (235,470,65,90,300,440), 'aR': (690,460,50,80,640,440), 'fL': (310,795,85,50,320,750), 'fR': (620,790,80,50,610,750)},
 'duck':     {'aL': (205,490,75,90,280,460), 'aR': (695,450,55,90,640,430), 'fL': (350,795,70,55,360,750), 'fR': (680,750,80,65,670,700)},
 'bunny':    {'aL': (240,575,70,72,310,555), 'aR': (660,575,72,72,595,555), 'fL': (350,780,70,60,360,730), 'fR': (620,760,80,60,610,710)},
 'monkey':   {'aL': (240,430,68,85,305,405), 'aR': (640,440,70,90,580,415), 'fL': (360,790,60,50,370,750), 'fR': (560,760,60,45,555,725)},
 'secret_sheep': {'aL': (212,388,58,98,262,455), 'aR': (662,485,70,80,612,448), 'fL': (350,790,70,50,360,750), 'fR': (580,775,60,55,575,730)},
 'secret_cat':   {'aL': (330,430,70,70,390,410), 'aR': (600,440,60,60,545,420), 'fL': (330,690,70,70,340,640), 'fR': (570,690,70,70,560,640)},
 'secret_bunny': {'aL': (175,520,65,60,240,510), 'aR': (570,550,70,70,510,530), 'fL': (220,795,80,55,230,750), 'fR': (500,780,80,60,490,730)},
}
meta = {}
for d, parts in R.items():
    if only and d not in only: continue
    a = np.array(Image.open(os.path.join(SRC, d + '.webp')).convert('RGBA'))
    rgb = np.ascontiguousarray(a[..., :3]); al = a[..., 3].astype(np.float32) / 255
    # 透明的地方原来是黑色：先换成离它最近的毛的颜色，不然补身体 / 半透明边缘会带出黑点
    from scipy import ndimage as ndi
    solid = al > .6
    idx = ndi.distance_transform_edt(~solid, return_distances=False, return_indices=True)
    rgb = np.ascontiguousarray(rgb[idx[0], idx[1]])
    H, W = al.shape; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    masks = {}
    for k, (cx, cy, rx, ry, px, py) in parts.items():
        e = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2
        soft = np.clip((1.0 - e) / .12, 0, 1)                      # 椭圆边缘羽化
        masks[k] = soft
    union = np.maximum.reduce([m for m in masks.values()])
    body_wo = (al > .5) & (union < .5)
    # 身体主干：去掉手脚后最大的那块，再取凸包 → 手后面「应该有身体」的地方
    n, lab = cv2.connectedComponents(body_wo.astype(np.uint8))
    if n > 1:
        sizes = [(lab == i).sum() for i in range(1, n)]; keep = (lab == 1 + int(np.argmax(sizes))).astype(np.uint8)
    else: keep = body_wo.astype(np.uint8)
    # 只在每只手 / 脚附近取身体的凸包：手原来伸出去的地方用一条直边收住，不会补出一只「假手」
    hull = np.zeros((H, W), np.uint8)
    for k, (cx, cy, rx, ry, px, py) in parts.items():
        near = (((xx - cx) / (rx * 1.7)) ** 2 + ((yy - cy) / (ry * 1.7)) ** 2) < 1
        loc = (keep > 0) & near
        if loc.sum() < 50: continue
        pts = np.column_stack(np.nonzero(loc)[::-1]).astype(np.int32)
        h1 = np.zeros((H, W), np.uint8); cv2.fillPoly(h1, [cv2.convexHull(pts)], 1)
        hull |= h1 & (masks[k] > .02)
    hull |= keep
    fill = (union > .02) & (hull > 0)
    # 补身体：手脚区域里、在身体凸包内的地方用周围颜色补
    bgr = cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)
    bgr_f = cv2.inpaint(bgr, (fill & (union > .02)).astype(np.uint8) * 255, 14, cv2.INPAINT_TELEA)
    bgr_f = np.where(fill[..., None], cv2.GaussianBlur(bgr_f, (0, 0), 3), bgr_f)
    body_rgb = cv2.cvtColor(bgr_f, cv2.COLOR_BGR2RGB)
    body_al = np.where(union > .02, np.where(hull > 0, np.maximum(al * (1 - union), cv2.GaussianBlur(hull.astype(np.float32), (0, 0), 2) * (al > .1)), al * (1 - union)), al)
    Image.fromarray(np.dstack([body_rgb, (np.clip(body_al, 0, 1) * 255).astype(np.uint8)]), 'RGBA').save(os.path.join(OUT, d + '-body.webp'), quality=88, method=6, exact=True)
    meta[d] = {}
    for k, m in masks.items():
        la = al * m
        Image.fromarray(np.dstack([rgb, (la * 255).astype(np.uint8)]), 'RGBA').save(os.path.join(OUT, d + '-' + k + '.webp'), quality=88, method=6, exact=True)
        px, py = parts[k][4], parts[k][5]
        meta[d][k] = [round(px / W * 100, 2), round(py / H * 100, 2)]
        if k[0] == 'a':   # 手原本朝哪个方向（屏幕角度，0=向右，90=向下），动画用来算不挥过脸
            cx, cy = parts[k][0], parts[k][1]; meta[d][k].append(round(float(np.degrees(np.arctan2(cy - py, cx - px))), 1))
    print(d, flush=True)
old = {}
p = os.path.join(OUT, 'limbs.js')
if os.path.exists(p):
    t = open(p).read(); old = json.loads(t[t.index('{'):t.rindex('}') + 1])
old.update(meta)
open(p, 'w').write('/* 乐园：每只布兜兜的手脚转动轴心（% 坐标），由 tools/cutouts/rig.py 生成 */\nwindow.BDD_LIMBS = ' + json.dumps(old) + ';\n')
