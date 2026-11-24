# 网站卡片用的「贴纸风」：毛绒质感柔化一点、颜色亮一点、外面一圈白边
import sys, os, numpy as np, cv2
from PIL import Image, ImageEnhance
src, dst = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGBA'); a = np.array(im)
rgb = cv2.cvtColor(a[..., :3], cv2.COLOR_RGB2BGR)
soft = cv2.bilateralFilter(rgb, 9, 40, 7)
soft = cv2.addWeighted(soft, 0.75, rgb, 0.25, 0)
rgb2 = Image.fromarray(cv2.cvtColor(soft, cv2.COLOR_BGR2RGB))
rgb2 = ImageEnhance.Color(rgb2).enhance(1.12); rgb2 = ImageEnhance.Brightness(rgb2).enhance(1.04)
alpha = a[..., 3].astype(np.float32) / 255
k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 25))
ring = cv2.dilate((alpha > 0.4).astype(np.uint8), k).astype(np.float32)
ring = cv2.GaussianBlur(ring, (0, 0), 1.6)
shadow = cv2.GaussianBlur(cv2.dilate((alpha > 0.4).astype(np.uint8), k).astype(np.float32), (0, 0), 6)
shadow = np.roll(shadow, 5, axis=0) * 0.22
out = np.zeros((*alpha.shape, 4), np.float32)
out[..., :3] = 0.12; out[..., 3] = shadow                                   # 淡淡的投影
w = ring[..., None]; out[..., :3] = out[..., :3] * (1 - w) + 1.0 * w; out[..., 3] = np.maximum(out[..., 3], ring)
fa = alpha[..., None]; out[..., :3] = out[..., :3] * (1 - fa) + np.array(rgb2) / 255 * fa
res = Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8), 'RGBA')
res.save(dst, quality=88, method=6)
