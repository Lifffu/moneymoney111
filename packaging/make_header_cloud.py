#!/usr/bin/env python3
"""6 只装展示盒 v4（一片成型）：盖子上的「云朵撕开线」。
盖子从铰链（后墙顶）往前量：v = 0 在铰链，v = DL 在前缘。撕开线以下（靠铰链）留下来翻起当头卡，以上撕掉。
头卡造型 = 一条云带 + 四只代表款（三只常规 + 一只隐藏剪影）从云后面探出来，中间留位置放 BUDOUDOU 字标。
坐标：u = 离盖子左边（展开图左边）的距离 mm，v = 离铰链的距离 mm。被 make_dieline_display6_v4.py 和 make_display6_v4_art.py 调用。"""
import os
import cv2
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
PX = 4
W = 427.0                 # 盖子宽（= 托盘内长 424 + 两边纸厚）
DL = 166.0                # 盖子深（翻起来以后 = 头卡最高能有多高）
BAND = 58                 # 云带顶部大概在这个高度
# 代表款：(图, 中心 u, 底 v, 高, 隐藏款?)
HEROES = [('fox', 58, 34, 96, False), ('dog', 142, 36, 110, False), ('piggy', 287, 34, 92, False), ('secret_sheep', 370, 32, 84, True)]
# 云带上沿的小云团：(u, v, r)
PUFFS = [(6, 52, 20), (34, 60, 22), (94, 58, 24), (196, 64, 26), (232, 66, 24), (334, 58, 24), (398, 60, 22), (421, 52, 20)]
PLACE = []


def build():
    """返回 (perf, mask_info)：perf = 撕开线点列（从左边到右边），PLACE = 每只的位置"""
    Hpx, Wpx = int((DL + 20) * PX), int((W + 40) * PX)
    mask = np.zeros((Hpx, Wpx), np.uint8)
    ox, oy = 20 * PX, int((DL + 10) * PX)
    def P(u, v): return int(round(ox + u * PX)), int(round(oy - v * PX))
    # 云带：从盖子左边外面一直到右边外面，下面一直延伸到铰链以下
    cv2.rectangle(mask, P(-15, BAND - 8), P(W + 15, -8), 255, -1)
    for u, v, r in PUFFS:
        cv2.circle(mask, P(u, v), int(r * PX), 255, -1)
    PLACE.clear()
    for name, cu, bv, h, sec in HEROES:
        im = cv2.imread(os.path.join(ROOT, 'images', 'cutouts-realistic', name + '.webp'), cv2.IMREAD_UNCHANGED)
        a = im[:, :, 3]
        ys, xs = np.where(a > 128)
        a = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        s = h * PX / a.shape[0]
        a = cv2.resize(a, (max(1, int(a.shape[1] * s)), int(a.shape[0] * s)), interpolation=cv2.INTER_AREA)
        a = (a > 110).astype(np.uint8) * 255
        # 往外放 3 mm：撕开线离玩偶边缘留一圈白边，撕歪了也不会撕到图
        a = cv2.copyMakeBorder(a, 3 * PX, 3 * PX, 3 * PX, 3 * PX, cv2.BORDER_CONSTANT, 0)
        a = cv2.dilate(a, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (6 * PX + 1, 6 * PX + 1)))
        PLACE.append({'name': name, 'left': cu - (a.shape[1] / PX - 6) / 2, 'bottom': bv, 'w': a.shape[1] / PX - 6, 'h': h, 'secret': sec})
        px, py = P(cu, bv - 3)
        x0, y0 = px - a.shape[1] // 2, py - a.shape[0]
        mask[y0:y0 + a.shape[0], x0:x0 + a.shape[1]] |= a
    # 撕开线要好撕：去掉太细的尖角（最小圆角约 4 mm）
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (8 * PX + 1, 8 * PX + 1))
    mask = cv2.morphologyEx(cv2.morphologyEx(mask, cv2.MORPH_CLOSE, k), cv2.MORPH_OPEN, k)
    # 每一列取最高点 → 撕开线（单值，撕的时候不会有回勾）
    us = np.arange(0, W + 0.01, 1.0)
    env = []
    for u in us:
        col = mask[:, int(round(ox + u * PX))]
        ys = np.where(col > 0)[0]
        env.append((oy - ys.min()) / PX if len(ys) else BAND)
    env = np.array(env)
    # 平滑：滑动平均，去掉竖直的台阶
    kern = np.ones(9) / 9
    sm = np.convolve(np.pad(env, 4, mode='edge'), kern, mode='valid')
    sm = np.minimum(sm, DL - 8)
    perf = list(zip(us.tolist(), sm.tolist()))
    return perf


if __name__ == '__main__':
    perf = build()
    vs = [v for _, v in perf]
    print('points', len(perf), 'v range', round(min(vs), 1), round(max(vs), 1), 'ends', round(perf[0][1], 1), round(perf[-1][1], 1))
    print(PLACE)
