/* 布兜兜大作战 · 像素美术（程序画的像素画，不是把照片打马赛克）
 * 每只布兜兜画在 32×36 的格子里：大头身子、三档明暗（左上亮右下暗）、按颜色区块描边、
 * 每个物种自己的耳朵 / 脸上花纹 / 衣服图案；动作帧：站、走（4 帧）、打、扔、施法、受击、欢呼。
 * BDD_PIXELART.sprite(id, pose, frame) → canvas（32×36，1 像素 = 1 格）
 * BDD_PIXELART.foe(kind, frame) / scene(w, h) / text(str, px, color) */
(function (root) {
  var W = 32, H = 36;
  function hex(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
  function mix(a, b, t) { return [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)]; }
  function tones(c) { var b = hex(c); return { m: b, l: mix(b, [255, 250, 235], .38), d: mix(b, [40, 20, 70], .32), o: mix(b, [25, 10, 45], .68) }; }
  // ---------- 一张像素格子 ----------
  function Grid(w, h) { this.w = w; this.h = h; this.c = new Array(w * h).fill(null); this.r = new Array(w * h).fill(0); }
  Grid.prototype.set = function (x, y, col, reg) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; this.c[y * this.w + x] = col; this.r[y * this.w + x] = reg || 1; };
  Grid.prototype.get = function (x, y) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null; return this.c[y * this.w + x]; };
  // 椭圆（带三档明暗）
  Grid.prototype.ell = function (cx, cy, rx, ry, T, reg, flat) {
    for (var y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (var x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      var dx = (x + .5 - cx) / rx, dy = (y + .5 - cy) / ry; if (dx * dx + dy * dy > 1) continue;
      var lt = -(dx * .55 + dy * .85);
      this.set(x, y, flat ? T.m : lt > .62 ? T.l : lt < -.6 ? T.d : T.m, reg);
    }
  };
  Grid.prototype.rect = function (x0, y0, x1, y1, col, reg) { for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) this.set(x, y, col, reg); };
  // 裙子 / 衣服：上窄下宽的梯形，带图案
  Grid.prototype.dress = function (top, bot, wTop, wBot, cx, O, reg) {
    for (var y = top; y <= bot; y++) {
      var t = (y - top) / Math.max(1, bot - top), hw = (wTop + (wBot - wTop) * t) / 2;
      for (var x = Math.round(cx - hw); x <= Math.round(cx + hw - 1); x++) {
        var col = O.base.m, edgeR = x >= Math.round(cx + hw - 2), edgeL = x <= Math.round(cx - hw);
        if (O.pat === 'plaid') { if ((x % 4 === 0) || (y % 4 === 0)) col = O.p1; if ((x % 4 === 0) && (y % 4 === 0)) col = O.p2; }
        else if (O.pat === 'floral') { var k = (x * 7 + y * 13) % 11; if (k === 0) col = O.p1; else if (k === 5) col = O.p2; }
        else if (O.pat === 'stripe') { if (y % 3 === 0) col = O.p1; }
        if (edgeR) col = mix(col, [40, 20, 70], .25); else if (edgeL && y < bot - 1) col = mix(col, [255, 255, 255], .25);
        if (y === bot) col = mix(col, [40, 20, 70], .2);
        this.set(x, y, col, reg);
      }
    }
  };
  // 描边：透明格子旁边挨着有颜色的 → 用那块颜色的深色描边（按区块描）
  Grid.prototype.outline = function () {
    var w = this.w, h = this.h, out = this.c.slice(), nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var i = y * w + x; if (this.c[i]) continue;
      for (var k = 0; k < 4; k++) { var c = this.get(x + nb[k][0], y + nb[k][1]); if (c) { out[i] = mix(c, [22, 10, 40], .72); break; } }
    }
    // 区块之间也描一条（头和身子之间、手和身子之间）
    for (y = 1; y < h; y++) for (x = 0; x < w; x++) {
      i = y * w + x; var up = (y - 1) * w + x;
      if (this.c[i] && this.c[up] && this.r[i] !== this.r[up] && this.r[i] > this.r[up] === false) out[i] = mix(this.c[i], [22, 10, 40], .45);
    }
    this.c = out;
  };
  Grid.prototype.canvas = function (flip) {
    var cv = document.createElement('canvas'); cv.width = this.w; cv.height = this.h;
    var x = cv.getContext('2d'), d = x.createImageData(this.w, this.h);
    for (var i = 0; i < this.c.length; i++) { var c = this.c[i]; if (!c) continue; var px = flip ? (Math.floor(i / this.w) * this.w + (this.w - 1 - i % this.w)) : i; d.data[px * 4] = c[0]; d.data[px * 4 + 1] = c[1]; d.data[px * 4 + 2] = c[2]; d.data[px * 4 + 3] = 255; }
    x.putImageData(d, 0, 0); return cv;
  };

  // ---------- 每只布兜兜的设计 ----------
  // fur 毛色, face 脸的浅色区, ear 耳朵形状, out 衣服, extra 特别的花纹
  var FL = function (b, p1, p2) { return { base: tones(b), pat: 'floral', p1: hex(p1), p2: hex(p2) }; };
  var PL = function (b, p1, p2) { return { base: tones(b), pat: 'plaid', p1: hex(p1), p2: hex(p2) }; };
  var SO = function (b) { return { base: tones(b), pat: 'solid' }; };
  var D = {
    bunny:    { fur: '#f6d2c6', face: '#fff1ea', ear: 'lop', earIn: '#f4a7b0', out: FL('#f7efe6', '#f28fa6', '#9fd18b') },
    piggy:    { fur: '#f7b9c4', face: '#ffd8de', ear: 'tri', earIn: '#ec8fa2', snout: '#ef93a6', out: FL('#fbf2ea', '#e86f8e', '#8fc77a') },
    duck:     { fur: '#ffe07a', face: '#fff2b0', ear: 'none', beak: '#ff9f43', tuft: true, out: FL('#fbf3e6', '#f28fa6', '#86c06e') },
    dog:      { fur: '#fbfbfb', face: '#ffffff', ear: 'perk', earIn: '#f4b8c2', nose: '#202028', out: PL('#9dc7ec', '#e8f0fb', '#e0556f') },
    otter:    { fur: '#a2734f', face: '#e3c3a2', ear: 'round', earIn: '#7a5236', nose: '#3a2418', out: SO('#8fc6e8') },
    teddy:    { fur: '#c99566', face: '#e6c09a', ear: 'round', earIn: '#a5703f', nose: '#4a2c1a', out: FL('#f6f3e6', '#9fd18b', '#f5b5c2') },
    monkey:   { fur: '#b98654', face: '#f0d4ac', ear: 'side', earIn: '#e9c49b', mask: true, out: SO('#f3ead9') },
    siamese:  { fur: '#8a5a3c', face: '#f6e8d6', ear: 'tri', earIn: '#f0c4b0', nose: '#3a2418', out: SO('#f4ede3') },
    penguin:  { fur: '#2a2a3a', face: '#ffffff', ear: 'none', beak: '#ffb347', penguin: true, out: SO('#f4f4f8') },
    fox:      { fur: '#f08a3a', face: '#fff3e6', ear: 'fox', earIn: '#ffe2cc', earTip: '#4a2a1a', out: SO('#fdf1e4'), chest: true },
    husky:    { fur: '#a9acb8', face: '#f4f6fa', ear: 'perk', earIn: '#f0c0c8', nose: '#2a2a33', out: SO('#e9e2d5') },
    redpanda: { fur: '#d4552c', face: '#fbefe2', ear: 'round', earIn: '#fbefe2', nose: '#2a1810', rpMarks: true, out: SO('#3a2a26') },
    panda:    { fur: '#fbfbfb', face: '#ffffff', ear: 'round', earC: '#242428', earIn: '#242428', patches: '#242428', out: FL('#f7f4ee', '#e8607e', '#6fb36a') },
    elephant: { fur: '#9aa6c8', face: '#b8c2de', ear: 'big', earIn: '#d7b3c6', trunk: true, out: PL('#cfd8ee', '#8fa0c8', '#f1f4fb') },
    secret_sheep: { fur: '#fbf6ee', face: '#f7e6d6', ear: 'side', earIn: '#f3c9b6', wool: true, out: SO('#fbf6ee'), sparkle: true },
    secret_cat:   { fur: '#e9f0d8', face: '#fbfff2', ear: 'tri', earIn: '#d8b6c8', out: SO('#e4f2d4'), sparkle: true },
    secret_bunny: { fur: '#ffffff', face: '#ffffff', ear: 'long', earIn: '#f6c2cf', out: SO('#ffffff'), sparkle: true }
  };
  var EYE = hex('#22172e'), WHITE = [255, 255, 255], BLUSH = hex('#f59bb0');
  // 动作 → 手脚和身体的偏移
  function poseOf(pose, f) {
    var p = { bob: 0, aL: [0, 0], aR: [0, 0], lL: 0, lR: 0, squash: 0, flash: false, armsUp: 0 };
    if (pose === 'idle') { p.bob = f % 2 ? 1 : 0; p.aL = [0, f % 2]; p.aR = [0, f % 2]; }
    else if (pose === 'walk') { var s = [0, 1, 0, -1][f % 4]; p.bob = f % 2 ? -1 : 0; p.lL = s > 0 ? -2 : 0; p.lR = s < 0 ? -2 : 0; p.aL = [0, -s * 2]; p.aR = [0, s * 2]; }
    else if (pose === 'atk') { var k = [[-2, -4], [-1, -6], [4, -2]][f % 3]; p.aR = k; p.bob = f === 2 ? 0 : -1; p.lean = f === 2 ? 1 : 0; }
    else if (pose === 'throw') { p.aR = [[0, -7], [2, -8], [4, -3]][f % 3]; p.aL = [0, -1]; }
    else if (pose === 'cast') { p.armsUp = f % 2 ? 9 : 7; p.bob = -1; }
    else if (pose === 'hurt') { p.aL = [-2, -3]; p.aR = [2, -3]; p.flash = true; p.squash = 1; }
    else if (pose === 'cheer') { p.armsUp = f % 2 ? 10 : 6; p.bob = f % 2 ? -2 : 0; }
    return p;
  }
  function plush(id, pose, f) {
    var d = D[id] || D.teddy, g = new Grid(W, H), F = tones(d.fur), FA = tones(d.face), P = poseOf(pose, f || 0), by = 2 + P.bob + P.squash;
    var IN = d.earIn ? tones(d.earIn) : F, EC = d.earC ? tones(d.earC) : F;
    // 脚（最后面）
    g.ell(12.5, 32.5 + P.lL, 2.6, 2, F, 2); g.ell(19.5, 32.5 + P.lR, 2.6, 2, F, 2);
    // 耳朵（头后面）
    var hx = 16 + (P.lean || 0), hy = 11 + by;
    if (d.ear === 'round') { g.ell(hx - 7.5, hy - 7, 3.4, 3.4, EC, 3); g.ell(hx + 7.5, hy - 7, 3.4, 3.4, EC, 3); g.ell(hx - 7.5, hy - 6.6, 1.6, 1.6, IN, 3, true); g.ell(hx + 7.5, hy - 6.6, 1.6, 1.6, IN, 3, true); }
    else if (d.ear === 'tri' || d.ear === 'fox' || d.ear === 'perk') {
      var eh = d.ear === 'fox' ? 8 : d.ear === 'perk' ? 6 : 6;
      var TIP = d.earTip ? hex(d.earTip) : null;
      for (var s = -1; s <= 1; s += 2) for (var yy = 0; yy < eh; yy++) { var wdt = Math.round((eh - yy) * .55); for (var xx = -wdt; xx <= wdt; xx++) { var ex = hx + s * 6.5 + xx + s * yy * .15, ey = hy - 4 - yy; var col = Math.abs(xx) < wdt - 1 && yy < eh - 2 ? IN.m : (s < 0 ? F.l : F.m); if (TIP && yy >= eh - 2) col = TIP; g.set(ex, ey, col, 3); } }
    }
    else if (d.ear === 'lop') { g.ell(hx - 9, hy + 2, 2.6, 7, F, 3); g.ell(hx + 9, hy + 2, 2.6, 7, F, 3); g.ell(hx - 9, hy + 3, 1.2, 5, IN, 3, true); g.ell(hx + 9, hy + 3, 1.2, 5, IN, 3, true); }
    else if (d.ear === 'long') { g.ell(hx - 4, hy - 10, 2.4, 7, F, 3); g.ell(hx + 4, hy - 10, 2.4, 7, F, 3); g.ell(hx - 4, hy - 10, 1.1, 5, IN, 3, true); g.ell(hx + 4, hy - 10, 1.1, 5, IN, 3, true); }
    else if (d.ear === 'side') { g.ell(hx - 10, hy + 1, 3, 2.4, F, 3); g.ell(hx + 10, hy + 1, 3, 2.4, F, 3); g.ell(hx - 10, hy + 1, 1.5, 1.2, IN, 3, true); g.ell(hx + 10, hy + 1, 1.5, 1.2, IN, 3, true); }
    else if (d.ear === 'big') { g.ell(hx - 9.5, hy + 1, 4.5, 6, F, 3); g.ell(hx + 9.5, hy + 1, 4.5, 6, F, 3); g.ell(hx - 9.5, hy + 1.5, 2.6, 4, IN, 3, true); g.ell(hx + 9.5, hy + 1.5, 2.6, 4, IN, 3, true); }
    // 身子（衣服）
    var O = d.out, bTop = 19 + by, bBot = 31 + P.squash;
    if (d.penguin) { g.ell(16, 25 + by * .5, 8, 7.5, F, 4); g.ell(16, 26 + by * .5, 5.2, 5.6, tones('#ffffff'), 4); }
    else g.dress(bTop, bBot, 11, 16, 16, O, 4);
    if (d.chest) g.ell(16, bTop + 3, 3, 3, FA, 4);
    // 手（在身子前面）：举起来的时候在头的两边
    function arm(side, off) {
      var ax = 16 + side * 7.5 + off[0] * (side > 0 ? 1 : -1) * (side > 0 ? 1 : 1), ay = bTop + 4 + off[1];
      if (P.armsUp) { ax = 16 + side * 9; ay = hy - P.armsUp + 6; }
      g.ell(ax, ay, 2.4, 2.8, d.penguin ? F : F, 5);
    }
    arm(-1, P.aL); arm(1, P.aR);
    // 头
    g.ell(hx, hy, 10, 8.8, F, 6);
    if (d.wool) { for (var i2 = 0; i2 < 9; i2++) g.ell(hx - 8 + i2 * 2, hy - 7 + (i2 % 2), 2.2, 2, F, 6); }
    if (d.tuft) { g.set(hx, hy - 9, F.d, 6); g.set(hx + 1, hy - 10, F.d, 6); g.set(hx - 1, hy - 10, F.m, 6); }
    // 脸
    if (d.mask) g.ell(hx, hy + 2, 6.5, 5.5, FA, 6, true);
    else if (d.face !== d.fur && !d.penguin) g.ell(hx, hy + 2.5, 6.8, 5, FA, 6, true);
    if (d.penguin) g.ell(hx, hy + 2, 7, 6, tones('#ffffff'), 6, true);
    if (d.maskDark) { var MD = tones(d.maskDark); g.ell(hx, hy + 2.5, 4, 3, MD, 6, true); }
    if (d.patches) { var PA = tones(d.patches); g.ell(hx - 4.2, hy + 1, 2.6, 3, PA, 6, true); g.ell(hx + 4.2, hy + 1, 2.6, 3, PA, 6, true); }
    if (d.rpMarks) { g.ell(hx - 5, hy + .5, 2.2, 1.6, FA, 6, true); g.ell(hx + 5, hy + .5, 2.2, 1.6, FA, 6, true); g.ell(hx, hy + 4, 3, 2, FA, 6, true); }
    // 眼睛
    var eyeY = hy + 1, eyeCol = d.patches || d.maskDark ? WHITE : EYE;
    if (P.flash) { g.set(hx - 4, eyeY, EYE); g.set(hx - 3, eyeY + 1, EYE); g.set(hx - 3, eyeY - 1, EYE); g.set(hx + 4, eyeY, EYE); g.set(hx + 3, eyeY + 1, EYE); g.set(hx + 3, eyeY - 1, EYE); }
    else { g.rect(hx - 4, eyeY, hx - 3, eyeY + 1, d.patches ? EYE : eyeCol, 7); g.rect(hx + 3, eyeY, hx + 4, eyeY + 1, d.patches ? EYE : eyeCol, 7); if (d.patches) { g.set(hx - 4, eyeY, WHITE, 7); g.set(hx + 3, eyeY, WHITE, 7); } else { g.set(hx - 4, eyeY, mix(EYE, WHITE, .7), 7); g.set(hx + 3, eyeY, mix(EYE, WHITE, .7), 7); } }
    // 腮红
    if (!d.penguin) { g.set(hx - 6, hy + 4, BLUSH); g.set(hx - 5, hy + 4, BLUSH); g.set(hx + 5, hy + 4, BLUSH); g.set(hx + 6, hy + 4, BLUSH); }
    // 鼻子 / 嘴 / 喙 / 鼻子长
    if (d.snout) { var SN = tones(d.snout); g.ell(hx, hy + 4, 2.6, 1.8, SN, 7); g.set(hx - 1, hy + 4, SN.o); g.set(hx + 1, hy + 4, SN.o); }
    else if (d.beak) { var BK = tones(d.beak); g.rect(hx - 2, hy + 3, hx + 1, hy + 4, BK.m, 7); g.rect(hx - 1, hy + 5, hx, hy + 5, BK.d, 7); }
    else if (d.trunk) { var TR = F; g.rect(hx - 1, hy + 3, hx, hy + 8, TR.m, 7); g.set(hx + 1, hy + 8, TR.m, 7); g.set(hx - 1, hy + 3, TR.l, 7); }
    else { var NC = d.nose ? hex(d.nose) : mix(F.m, EYE, .7); g.set(hx - 1 + .5, hy + 3, NC, 7); g.set(hx + .5, hy + 3, NC, 7); g.set(hx - .5, hy + 4, mix(NC, EYE, .4), 7); }
    g.outline();
    if (P.flash) for (var q = 0; q < g.c.length; q++) if (g.c[q]) g.c[q] = mix(g.c[q], WHITE, .55);
    // 隐藏款：身边一颗星星
    var cv = g.canvas();
    if (d.sparkle) { var x2 = cv.getContext('2d'); x2.fillStyle = '#fff6a8'; var sx = 27, sy = 4 + (f % 2); x2.fillRect(sx, sy - 1, 1, 3); x2.fillRect(sx - 1, sy, 3, 1); }
    return cv;
  }
  // ---------- 噩梦团子 ----------
  function foe(kind, f) {
    var big = kind === 'big' || kind === 'chief', king = kind === 'king';
    var w = king ? 44 : big ? 36 : kind === 'spike' ? 30 : 28, h = king ? 40 : big ? 32 : kind === 'spike' ? 28 : 26, g = new Grid(w, h);
    var C = tones(kind === 'spike' ? '#8a52d6' : kind === 'chief' ? '#6b3aa0' : king ? '#3d2a7a' : kind === 'big' ? '#4f4aa8' : '#6a5cd8');
    var sq = f % 2 ? 1 : 0, cx = w / 2;
    if (kind === 'spike') {
      for (var a = 0; a < 9; a++) { var ang = a / 9 * 6.283 + (f % 2) * .18; for (var r = 7; r < 13; r++) for (var wv = -1; wv <= 1; wv++) if (r < 11 || wv === 0) g.set(cx + Math.cos(ang) * r - Math.sin(ang) * wv * (12 - r) * .18, h / 2 + 1 + Math.sin(ang) * r * .92 + Math.cos(ang) * wv * (12 - r) * .18, r > 10 ? C.l : r > 8 ? C.m : C.d, 2); }
      g.ell(cx, h / 2 + 1, 9, 8.5, C, 3);
    } else {
      var rx = w / 2 - 2 + sq, ry = h / 2 - 3 - sq; g.ell(cx, h - ry - 2, rx, ry, C, 3);
      // 底下一圈拖着的“泥”
      for (var x = 2; x < w - 2; x++) if ((x + f) % 5 < 2) g.set(x, h - 2, C.d, 3);
      g.ell(cx - rx * .45, h - ry * 1.55 - 2, rx * .22, ry * .18, { m: C.l, l: [255, 255, 255], d: C.l }, 3, true);
    }
    var ey = Math.round(h * .55), ex = Math.round(w * .22);
    var eyeC = king ? hex('#ff4f7a') : kind === 'chief' ? hex('#ffb347') : hex('#ffe08a');
    g.rect(cx - ex - 1, ey, cx - ex, ey + 1, eyeC, 4); g.rect(cx + ex - 1, ey, cx + ex, ey + 1, eyeC, 4);
    g.set(cx - ex - 1, ey, WHITE, 4); g.set(cx + ex - 1, ey, WHITE, 4);
    g.rect(cx - 2, ey + 4, cx + 1, ey + 4, C.o, 4); g.set(cx - 3, ey + 3, C.o, 4); g.set(cx + 2, ey + 3, C.o, 4);
    if (kind === 'chief') { var HC = tones('#ffb347'); for (var s = -1; s <= 1; s += 2) for (var k = 0; k < 7; k++) { var wd = Math.max(0, 2 - Math.floor(k / 3)); for (var q2 = -wd; q2 <= wd; q2++) g.set(cx + s * (9 + k * .8) + q2, 9 - k + sq, k > 4 ? HC.l : q2 === wd ? HC.d : HC.m, 5); } }
    if (king) { var G = tones('#ffd45e'); for (var x3 = cx - 9; x3 <= cx + 8; x3++) for (var y3 = 6; y3 <= 9; y3++) g.set(x3, y3 + sq, y3 === 6 ? G.l : G.m, 5); [-9, -3, 3, 8].forEach(function (o) { g.set(cx + o, 4 + sq, G.m, 5); g.set(cx + o, 5 + sq, G.m, 5); }); g.set(cx, 3 + sq, hex('#ff4f7a'), 5); g.set(cx, 4 + sq, hex('#ff4f7a'), 5); }
    g.outline();
    return g.canvas();
  }
  // ---------- 背景：像素夜晚的梦境森林 ----------
  function scene(w, h) {
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h; var x = cv.getContext('2d');
    var sky = ['#140f36', '#1c1544', '#271c55', '#352464', '#462c72', '#5a347c', '#713c84', '#8a4588'];
    var bandH = Math.ceil(h * .62 / sky.length);
    for (var i = 0; i < sky.length; i++) {
      x.fillStyle = sky[i]; x.fillRect(0, i * bandH, w, bandH);
      if (i < sky.length - 1) { x.fillStyle = sky[i + 1]; for (var yy = 0; yy < 2; yy++) for (var xx = (yy % 2); xx < w; xx += 2) x.fillRect(xx, (i + 1) * bandH - 2 + yy, 1, 1); }   // 抖动过渡
    }
    // 星星
    var R = 7; function rnd() { R = (R * 9301 + 49297) % 233280; return R / 233280; }
    for (i = 0; i < 60; i++) { x.fillStyle = rnd() < .3 ? '#fff6c8' : '#b9a8ff'; x.fillRect(Math.floor(rnd() * w), Math.floor(rnd() * h * .5), 1, 1); }
    // 月亮 + 光晕（一圈圈像素环）
    var mx = Math.round(w * .78), my = Math.round(h * .16);
    [[14, '#4a3780'], [11, '#5e4790'], [8, '#7a5ea0']].forEach(function (r) { x.fillStyle = r[1]; circle(x, mx, my, r[0]); });
    x.fillStyle = '#fff1c4'; circle(x, mx, my, 6); x.fillStyle = '#ffe08a'; x.fillRect(mx + 1, my + 2, 2, 1); x.fillRect(mx - 3, my - 1, 1, 1);
    // 远山
    hills(x, w, Math.round(h * .5), '#2c2358', 9, 3); hills(x, w, Math.round(h * .56), '#352b69', 7, 11);
    // 棒棒糖树
    for (i = 0; i < 7; i++) { var tx = 12 + i * (w / 7) + (i % 2) * 8, th = 18 + (i * 7) % 12, base = Math.round(h * .6); x.fillStyle = '#231b4a'; x.fillRect(tx - 1, base - th + 6, 2, th - 6); x.fillStyle = ['#3d2f7c', '#4a3a8e', '#33296e'][i % 3]; circle(x, tx, base - th + 2, 6 + (i % 2)); x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(tx - 3, base - th - 1, 2, 2); }
    // 地面：三条颜色带 + 草
    var gy = Math.round(h * .62);
    [['#5d4bb0', 0], ['#4f3f9e', 6], ['#41338a', 18], ['#33276e', 32]].forEach(function (b) { x.fillStyle = b[0]; x.fillRect(0, gy + b[1], w, h - gy - b[1]); });
    for (i = 0; i < w; i += 3) { x.fillStyle = '#7a63c9'; if ((i * 7) % 5 < 2) { x.fillRect(i, gy - 1, 1, 1); x.fillRect(i + 1, gy - 2, 1, 2); } }
    for (i = 0; i < 18; i++) { x.fillStyle = '#6f5ac0'; x.fillRect(Math.floor(rnd() * w), gy + 8 + Math.floor(rnd() * (h - gy - 10)), 2, 1); }
    // 发光蘑菇
    [[18, h - 8], [70, h - 5], [w - 40, h - 7], [w - 14, h - 10]].forEach(function (m) { x.fillStyle = '#f3e6ff'; x.fillRect(m[0], m[1] - 3, 2, 4); x.fillStyle = '#ff8fb3'; x.fillRect(m[0] - 2, m[1] - 5, 6, 2); x.fillRect(m[0] - 1, m[1] - 6, 4, 1); x.fillStyle = '#fff'; x.fillRect(m[0], m[1] - 5, 1, 1); });
    return cv;
    function circle(c, cx, cy, r) { for (var yy2 = -r; yy2 <= r; yy2++) { var hw = Math.floor(Math.sqrt(r * r - yy2 * yy2)); c.fillRect(cx - hw, cy + yy2, hw * 2 + 1, 1); } }
    function hills(c, w2, base, col, amp, seed) { c.fillStyle = col; for (var xx2 = 0; xx2 < w2; xx2++) { var y2 = base - Math.round(Math.sin((xx2 + seed * 13) / 23) * amp + Math.sin((xx2 + seed) / 9) * 2); c.fillRect(xx2, y2, 1, h - y2); } }
  }
  // ---------- 像素字（中文也行）：小号字画到画布上，去掉半透明，再整数倍放大 ----------
  function text(str, px, color, outline) {
    var c = document.createElement('canvas'), x = c.getContext('2d'), font = px + 'px "Microsoft YaHei","PingFang SC","Noto Sans CJK SC","WenQuanYi Zen Hei",sans-serif';
    x.font = font; var w = Math.ceil(x.measureText(str).width) + 4, h = px + 6; c.width = w; c.height = h;
    x.font = font; x.textBaseline = 'top'; x.fillStyle = '#000'; x.fillText(str, 2, 2);
    var d = x.getImageData(0, 0, w, h), a = d.data, col = hex(color), oc = outline ? hex(outline) : null, out = new Uint8ClampedArray(a.length);
    for (var i = 0; i < a.length; i += 4) if (a[i + 3] > 110) { out[i] = col[0]; out[i + 1] = col[1]; out[i + 2] = col[2]; out[i + 3] = 255; }
    if (oc) for (var y = 0; y < h; y++) for (var xx = 0; xx < w; xx++) { var k = (y * w + xx) * 4; if (out[k + 3]) continue; var near = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1]].some(function (v) { var X = xx + v[0], Y = y + v[1]; return X >= 0 && Y >= 0 && X < w && Y < h && a[(Y * w + X) * 4 + 3] > 110; }); if (near) { out[k] = oc[0]; out[k + 1] = oc[1]; out[k + 2] = oc[2]; out[k + 3] = 255; } }
    d.data.set(out); x.putImageData(d, 0, 0); return c;
  }
  var POSES = { idle: 2, walk: 4, atk: 3, throw: 3, cast: 2, hurt: 1, cheer: 2 };
  root.BDD_PIXELART = { sprite: plush, foe: foe, scene: scene, text: text, ids: Object.keys(D), POSES: POSES, W: W, H: H };
})(typeof window !== 'undefined' ? window : globalThis);
