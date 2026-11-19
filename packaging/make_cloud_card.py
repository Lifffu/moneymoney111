#!/usr/bin/env python3
"""云朵舞台卡的轮廓：舞台 + 一大朵云 + 坐在云上的三只代表款（用真实抠图的轮廓）。
返回卡片坐标（mm，原点在卡片左下角，y 向上）下的轮廓点、对折压线位置。被 make_dieline_display6_v3.py 调用。"""
import os
import cv2
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
PX = 4                     # 每 mm 多少像素
CW, FOLD = 420, 163        # 卡宽；对折线高度（对折后 420 × 163，正好平放在 6 个盒子上）
CH = 2 * FOLD              # 卡高（不含腿）
LEG_W, LEG_L = 40, 50      # 两条腿：插进后墙和后排盒子之间
LEGS = (105, 315)
# 代表款 + 一只隐藏款剪影：(图, 中心 x, 底部 y, 高度, 是不是隐藏款)
HEROES = [('fox', 60, 160, 120, False), ('dog', 166, 166, 138, False), ('piggy', 268, 160, 112, False), ('secret_sheep', 361, 158, 100, True)]
CLOUD = [(210, 118, 200, 52, 'e'),
         (112, 170, 34), (216, 172, 32), (316, 168, 32), (24, 140, 26), (400, 140, 22),
         (36, 116, 34), (384, 116, 34), (70, 76, 34), (160, 68, 38), (260, 68, 38), (350, 76, 34)]


PLACE = []                 # build() 之后：每只在卡片上的位置（mm），印刷稿用同一个位置，保证图和刀线对齐


def build():
    H = CH + LEG_L + 10
    mask = np.zeros((H * PX, (CW + 20) * PX), np.uint8)
    ox, oy = 10 * PX, (CH + 5) * PX          # 卡片原点 (0,0) 在图里的像素位置（y 向下）
    def P(x, y): return int(round(ox + x * PX)), int(round(oy - y * PX))
    # 舞台：卡片下部，圆角
    x1, y1 = P(0, 58); x2, y2 = P(CW, 0)
    cv2.rectangle(mask, (x1 + 10 * PX, y1), (x2 - 10 * PX, y2), 255, -1)
    cv2.rectangle(mask, (x1, y1 + 10 * PX), (x2, y2 - 10 * PX), 255, -1)
    for cx, cy in ((x1 + 10 * PX, y1 + 10 * PX), (x2 - 10 * PX, y1 + 10 * PX), (x1 + 10 * PX, y2 - 10 * PX), (x2 - 10 * PX, y2 - 10 * PX)):
        cv2.circle(mask, (cx, cy), 10 * PX, 255, -1)
    # 云
    for c in CLOUD:
        if len(c) == 5:
            cv2.ellipse(mask, P(c[0], c[1]), (c[2] * PX, c[3] * PX), 0, 0, 360, 255, -1)
        else:
            cv2.circle(mask, P(c[0], c[1]), c[2] * PX, 255, -1)
    # 三只代表款：抠图的透明通道 → 轮廓
    PLACE.clear()
    for name, cx, by, h, sec in HEROES:
        im = cv2.imread(os.path.join(ROOT, 'images', 'cutouts-realistic', name + '.webp'), cv2.IMREAD_UNCHANGED)
        a = im[:, :, 3]
        ys, xs = np.where(a > 128)
        a = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        s = h * PX / a.shape[0]
        a = cv2.resize(a, (max(1, int(a.shape[1] * s)), int(a.shape[0] * s)), interpolation=cv2.INTER_AREA)
        a = (a > 110).astype(np.uint8) * 255
        a = cv2.morphologyEx(a, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
        PLACE.append({'name': name, 'left': cx - a.shape[1] / PX / 2, 'bottom': by, 'w': a.shape[1] / PX, 'h': a.shape[0] / PX, 'secret': sec})
        px, py = P(cx, by)
        x0, y0 = px - a.shape[1] // 2, py - a.shape[0]
        mask[y0:y0 + a.shape[0], x0:x0 + a.shape[1]] |= a
    # 两条腿
    for lx in LEGS:
        xa, ya = P(lx - LEG_W / 2, 2); xb, yb = P(lx + LEG_W / 2, -LEG_L + 6)
        cv2.rectangle(mask, (xa, ya), (xb, yb), 255, -1)
        cv2.ellipse(mask, P(lx, -LEG_L + 6), (int(LEG_W / 2 * PX), 6 * PX), 0, 0, 180, 255, -1)
    # 平滑：开闭运算去掉太细的尖角（刀模最小圆角 ≈ 2 mm）
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * PX + 1, 2 * PX + 1))
    mask = cv2.morphologyEx(cv2.morphologyEx(mask, cv2.MORPH_CLOSE, k), cv2.MORPH_OPEN, k)
    cs, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    c = max(cs, key=cv2.contourArea)
    c = cv2.approxPolyDP(c, 0.35 * PX, True)[:, 0, :].astype(float)
    # Chaikin 平滑两遍
    for _ in range(2):
        q = []
        for i in range(len(c)):
            p0, p1 = c[i], c[(i + 1) % len(c)]
            q += [0.75 * p0 + 0.25 * p1, 0.25 * p0 + 0.75 * p1]
        c = np.array(q)
    pts = [((x - ox) / PX, (oy - y) / PX) for x, y in c]
    # 对折压线：在 FOLD 高度上，卡片左右两端
    row = mask[int(round(oy - FOLD * PX))]
    xs = np.where(row > 0)[0]
    fold = ((xs.min() - ox) / PX, (xs.max() - ox) / PX)
    top = max(y for _, y in pts)
    return pts, fold, top


if __name__ == '__main__':
    pts, fold, top = build()
    print(len(pts), 'points; fold', fold, 'top', round(top, 1))
