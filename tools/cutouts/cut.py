# 重新抠图的脚本（记录用）。目录结构：<工作目录>/orig 放原始照片，<工作目录>/seg 放 @imgly/background-removal-node 先粗抠的 png，
# 本脚本放在 <工作目录>/cut2/ 里运行：python3 cut2/cut.py [名字...]，输出在 cut2/out。sticker.py 生成网站卡片用的白边贴纸版。
import sys, os, time
import numpy as np, cv2
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from pymatting import estimate_alpha_cf, estimate_foreground_ml
sys.path.insert(0, os.path.dirname(__file__))
from cfg import EX, OUT, SIL, INC, BAND, DESAT
S = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
only = sys.argv[1:]
def disk(r): return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2*r+1, 2*r+1))
def largest(m):
    lab, n = ndi.label(m)
    if n == 0: return m
    sizes = ndi.sum(m, lab, range(1, n+1)); keep = np.zeros(n+1, bool)
    big = sizes.max()
    for i, s in enumerate(sizes, 1):
        if s >= big * 0.02: keep[i] = True       # 留下大块（尾巴等分开的部分也要）
    return keep[lab]
done = {}
for name, src in OUT.items():
    if only and name not in only: continue
    if src in done:
        done[src].save(f'{S}/cut2/out/{name}.webp', quality=92, method=6); continue
    t = time.time()
    img = np.array(Image.open(f'{S}/orig/{src}').convert('RGB'))
    H, W = img.shape[:2]
    A = np.array(Image.open(f'{S}/seg/{src.rsplit(".",1)[0]}.png').convert('RGBA').resize((W, H)))[..., 3] / 255.0
    ex = Image.new('L', (W, H), 0); d = ImageDraw.Draw(ex)
    for p in EX.get(src, []): d.polygon(p, fill=255)
    ex = np.array(ex) > 0
    inc = Image.new('L', (W, H), 0); d = ImageDraw.Draw(inc)
    for p in INC.get(src, []): d.polygon(p, fill=255)
    inc = np.array(inc) > 0
    A = np.maximum(A, inc * 1.0)
    seed = (A > 0.5) & ~ex
    seed = cv2.morphologyEx(seed.astype(np.uint8), cv2.MORPH_OPEN, disk(4)) > 0   # 去掉细绳子
    seed = largest(seed); seed = ndi.binary_fill_holes(seed)
    loose = ndi.binary_fill_holes(((A > 0.12) | seed) & ~ex)
    gc = np.full((H, W), cv2.GC_BGD, np.uint8)
    near = cv2.dilate(loose.astype(np.uint8), disk(30)) > 0
    gc[near] = cv2.GC_PR_BGD
    gc[loose] = cv2.GC_PR_FGD
    gc[cv2.erode(seed.astype(np.uint8), disk(12)) > 0] = cv2.GC_FGD
    gc[ex] = cv2.GC_BGD
    if src in SIL:
        sl = Image.new('L', (W, H), 0); ImageDraw.Draw(sl).polygon(SIL[src], fill=255); sl = np.array(sl) > 0
        bw = BAND.get(src, 14); inner = cv2.erode(sl.astype(np.uint8), disk(bw)) > 0; outer = cv2.dilate(sl.astype(np.uint8), disk(bw)) > 0
        gc[:] = cv2.GC_BGD; gc[outer] = cv2.GC_PR_BGD; gc[sl] = cv2.GC_PR_FGD; gc[inner] = cv2.GC_FGD; gc[ex & ~inner] = cv2.GC_BGD
    bgd = np.zeros((1, 65)); fgd = np.zeros((1, 65))
    cv2.grabCut(cv2.cvtColor(img, cv2.COLOR_RGB2BGR), gc, None, bgd, fgd, 6, cv2.GC_INIT_WITH_MASK)
    m = (gc == cv2.GC_FGD) | (gc == cv2.GC_PR_FGD)
    m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, disk(3)) > 0
    m = largest(m); m = ndi.binary_fill_holes(m)
    m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_CLOSE, disk(4)) > 0
    # 三分图：里面一定是布兜兜，外面一定是背景，中间一圈让抠图算法慢慢算（毛边）
    tri = np.zeros((H, W)); tri[cv2.dilate(m.astype(np.uint8), disk(7)) > 0] = 0.5
    tri[cv2.erode(m.astype(np.uint8), disk(5)) > 0] = 1.0
    exd = cv2.dilate(ex.astype(np.uint8), disk(2)) > 0
    if src in SIL:
        tri[~outer] = 0.0; tri[inner] = 1.0
    tri[exd] = 0.0
    I = img / 255.0
    alpha = estimate_alpha_cf(I, tri)
    alpha = np.clip(alpha, 0, 1); alpha[alpha < 0.04] = 0; alpha[alpha > 0.97] = 1
    alpha[exd] = 0
    # 手旁边的那一圈：不用算法猜，直接用平滑的轮廓（像 P 图一样修干净），边缘只留一点点羽化
    zone = cv2.dilate(ex.astype(np.uint8), disk(28)) > 0
    if zone.any():
        base = sl if src in SIL else m
        sm = cv2.GaussianBlur(base.astype(np.float32), (0, 0), 4) > 0.5
        sm = sm & ~ex
        hard = cv2.GaussianBlur(sm.astype(np.float32), (0, 0), 1.3)
        w = cv2.GaussianBlur(zone.astype(np.float32), (0, 0), 6)
        alpha = alpha * (1 - w) + hard * w
        alpha[exd] = 0
    # 整体修边：把锯齿、台阶状的边磨圆，再留 1px 左右的柔边
    core = alpha > 0.5
    core = cv2.morphologyEx(core.astype(np.uint8), cv2.MORPH_CLOSE, disk(5)) > 0
    core = cv2.GaussianBlur(core.astype(np.float32), (0, 0), 3.2) > 0.5
    core = largest(core); core = ndi.binary_fill_holes(core) & ~ex
    if src in SIL:   # 手画了轮廓的：轮廓外面一律不要
        core &= cv2.dilate(sl.astype(np.uint8), disk(2)) > 0
    alpha = cv2.GaussianBlur(core.astype(np.float32), (0, 0), 1.1)
    alpha[alpha < 0.02] = 0
    Fg = estimate_foreground_ml(I, alpha)
    if src in DESAT:   # 白毛边上沾的背景黄色：边缘一圈去色
        edge = cv2.GaussianBlur((cv2.erode(core.astype(np.uint8), disk(10)) == 0).astype(np.float32), (0, 0), 4)[..., None] * (alpha[..., None] > 0)
        g = Fg.mean(axis=2, keepdims=True); Fg = Fg * (1 - 0.85 * edge) + np.minimum(1, g * 1.04) * 0.85 * edge
    rgba = np.dstack([np.clip(Fg * 255, 0, 255), alpha * 255]).astype(np.uint8)
    im = Image.fromarray(rgba, 'RGBA')
    bb = Image.fromarray((alpha > 0.03).astype(np.uint8) * 255).getbbox()
    im = im.crop(bb); k = 754 / max(im.size)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    canvas = Image.new('RGBA', (900, 900), (0, 0, 0, 0))
    canvas.paste(im, ((900 - im.width) // 2, (900 - im.height) // 2))
    os.makedirs(f'{S}/cut2/out', exist_ok=True)
    canvas.save(f'{S}/cut2/out/{name}.webp', quality=92, method=6)
    done[src] = canvas
    print(name, round(time.time() - t, 1), 's', flush=True)
