# 乐园用的「插画版」布兜兜：修图（兔耳、熊猫褶皱）→ 扶正 → 柔和插画处理 → images/illus/<id>.webp
import sys, os, numpy as np, cv2
from PIL import Image, ImageEnhance, ImageDraw
SRC = '/home/user/moneymoney111/images/cutouts-realistic'
OUT = sys.argv[1]; only = sys.argv[2:]
os.makedirs(OUT, exist_ok=True)
IDS = ['dog','panda','siamese','husky','otter','fox','penguin','teddy','redpanda','elephant','piggy','duck','bunny','monkey','secret_sheep','secret_cat','secret_bunny']
def disk(r): return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2*r+1, 2*r+1))
def poly(shape, pts):
    m = Image.new('L', (shape[1], shape[0]), 0); ImageDraw.Draw(m).polygon(pts, fill=255); return np.array(m) > 0

def fix_bunny(rgb, al):
    # 兔耳朵：重新画一对干净的耳朵（外圈粉、内侧米白、柔和明暗），轮廓圆顺
    H, W = al.shape
    for zone, inner_c in (([(60,190),(270,190),(290,470),(60,470)], (165, 330)), ([(590,170),(840,170),(840,430),(590,430)], (720, 300))):
        z = poly(al.shape, zone)
        m = (al > .5) & z
        sm = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_CLOSE, disk(24)) > 0
        sm = cv2.morphologyEx(sm.astype(np.uint8), cv2.MORPH_OPEN, disk(8)) > 0
        sm = cv2.GaussianBlur(sm.astype(np.float32), (0, 0), 10) > .5
        ear = sm & z
        if not ear.any(): continue
        dist = cv2.distanceTransform(ear.astype(np.uint8), cv2.DIST_L2, 5); dn = dist / max(dist.max(), 1)
        pink = np.array([196, 196, 246], np.float32)     # BGR：粉
        cream = np.array([200, 214, 246], np.float32)    # BGR：浅粉米色
        t = np.clip((dn - .25) / .55, 0, 1)[..., None]
        col = pink * (1 - t) + cream * t
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        shade = 1 - .07 * np.clip((yy - inner_c[1]) / 140, -1, 1)[..., None]   # 上亮下暗
        col = np.clip(col * shade, 0, 255)
        w = cv2.GaussianBlur(ear.astype(np.float32), (0, 0), 3)[..., None]
        rgb[:] = (rgb * (1 - w) + col * w).astype(np.uint8)
        al[z] = np.where(sm[z], 1.0, 0.0)
    al[:] = cv2.GaussianBlur(al, (0, 0), 1.2)
    return rgb, al

def flatten_folds(rgb, al, zone):
    # 褶皱：白布部分（颜色淡的）换成平整的白布 + 轻微立体阴影；彩色星星不动
    z = poly(al.shape, zone) & (al > .5)
    lab = cv2.cvtColor(rgb, cv2.COLOR_BGR2LAB).astype(np.float32)
    chroma = np.hypot(lab[..., 1] - 128, lab[..., 2] - 128)
    white = z & (chroma < 14) & (lab[..., 0] > 120)
    w = cv2.GaussianBlur(white.astype(np.float32), (0, 0), 2.5)
    H, W = al.shape; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    ys, xs = np.nonzero(z); cx = xs.mean(); cy = ys.mean()
    vol = 246 - 14 * np.clip(np.hypot((xx - cx) / 300, (yy - cy) / 260), 0, 1)   # 中间亮、边上稍暗
    lab[..., 0] = lab[..., 0] * (1 - w) + vol * w
    lab[..., 1] = lab[..., 1] * (1 - w) + 128 * w; lab[..., 2] = lab[..., 2] * (1 - w) + 126 * w
    return cv2.cvtColor(np.clip(lab, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR)

def upright(img):
    # 按身体的主轴把歪着拍的扶正（最多转 35°）
    a = np.array(img)[..., 3] > 128
    ys, xs = np.nonzero(a)
    if len(xs) < 100: return img
    c = np.cov(np.vstack([xs - xs.mean(), ys - ys.mean()]))
    ev, evec = np.linalg.eigh(c); v = evec[:, np.argmax(ev)]
    ang = np.degrees(np.arctan2(v[0], v[1]))   # 主轴偏离竖直的角度
    if ang > 90: ang -= 180
    if ang < -90: ang += 180
    if abs(ang) < 6 or abs(ang) > 35 or ev.max() / ev.min() < 1.25: return img
    return img.rotate(-ang, resample=Image.BICUBIC, expand=True)

def illus(im):
    a = np.array(im); rgb = cv2.cvtColor(a[..., :3], cv2.COLOR_RGB2BGR); al = a[..., 3].astype(np.float32) / 255
    x = rgb
    for _ in range(3): x = cv2.bilateralFilter(x, 9, 38, 7)
    x = cv2.edgePreservingFilter(x, flags=1, sigma_s=24, sigma_r=.22)
    x = cv2.addWeighted(x, .82, rgb, .18, 0)
    p = Image.fromarray(cv2.cvtColor(x, cv2.COLOR_BGR2RGB))
    p = ImageEnhance.Color(p).enhance(1.18); p = ImageEnhance.Brightness(p).enhance(1.06); p = ImageEnhance.Contrast(p).enhance(1.04)
    f = np.array(p).astype(np.float32) / 255
    H, W = al.shape; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    light = 1 + .10 * (1 - np.clip(np.hypot((xx - W * .35) / W, (yy - H * .25) / H) * 1.6, 0, 1)) - .05 * np.clip((yy / H - .55) * 2, 0, 1)
    f = np.clip(f * light[..., None], 0, 1); f[..., 0] = np.clip(f[..., 0] * 1.02, 0, 1); f[..., 2] = np.clip(f[..., 2] * .97, 0, 1)
    core = (al > .5).astype(np.uint8); inner = cv2.erode(core, disk(4))
    rim = cv2.GaussianBlur((core - inner).astype(np.float32), (0, 0), 3)[..., None]
    f = f * (1 - .25 * rim) + .25 * rim
    return Image.fromarray(np.dstack([f * 255, al * 255]).astype(np.uint8), 'RGBA')

for d in IDS:
    if only and d not in only: continue
    im = Image.open(os.path.join(SRC, d + '.webp')).convert('RGBA')
    a = np.array(im); rgb = cv2.cvtColor(a[..., :3], cv2.COLOR_RGB2BGR); al = a[..., 3].astype(np.float32) / 255
    if d == 'bunny': rgb, al = fix_bunny(rgb, al)
    if d == 'panda': rgb = flatten_folds(rgb, al, [(170,480),(740,480),(760,830),(150,830)])
    if d in ('secret_bunny',): pass
    im = Image.fromarray(np.dstack([cv2.cvtColor(rgb, cv2.COLOR_BGR2RGB), (al * 255).astype(np.uint8)]), 'RGBA')
    if d in ('dog', 'secret_sheep', 'secret_cat', 'monkey'): im = upright(im)
    bb = im.getchannel('A').point(lambda v: 255 if v > 10 else 0).getbbox(); im = im.crop(bb)
    k = 760 / max(im.size); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    c = Image.new('RGBA', (900, 900), (0, 0, 0, 0)); c.paste(im, ((900 - im.width) // 2, 900 - 40 - im.height))   # 脚放在底部
    illus(c).save(os.path.join(OUT, d + '.webp'), quality=90, method=6)
    print(d, flush=True)
