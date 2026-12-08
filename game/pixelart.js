/* 布兜兜大作战 · 像素美术（程序画的像素画，不是把照片打马赛克）
 * 每只布兜兜画在 32×36 的格子里：大头身子、三档明暗（左上亮右下暗）、按颜色区块描边、
 * 每个物种自己的耳朵 / 脸上花纹 / 衣服图案；动作帧：站、走（4 帧）、打、扔、施法、受击、欢呼。
 * BDD_PIXELART.sprite(id, pose, frame) → canvas（32×36，1 像素 = 1 格）
 * BDD_PIXELART.foe(kind, frame) / scene(w, h) / text(str, px, color) */
(function (root) {
  var W = 32, H = 36;
  function hex(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
  function mix(a, b, t) { return [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)]; }
  function tones(c) { var b = hex(c); return { m: b, l: mix(b, [255, 252, 245], .45), d: mix(b, [120, 70, 140], .28), o: mix(b, [60, 30, 80], .6) }; }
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
  // 圆肚子：椭圆里填衣服图案，右下暗、左上亮
  Grid.prototype.belly = function (cx, cy, rx, ry, O, reg) {
    for (var y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (var x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      var dx = (x + .5 - cx) / rx, dy = (y + .5 - cy) / ry, r2 = dx * dx + dy * dy; if (r2 > 1) continue;
      var col = O.base.m;
      if (O.pat === 'plaid') { if ((x % 4 === 0) || (y % 4 === 0)) col = O.p1; if ((x % 4 === 0) && (y % 4 === 0)) col = O.p2; }
      else if (O.pat === 'floral') { var k = (x * 7 + y * 13) % 11; if (k === 0) col = O.p1; else if (k === 5) col = O.p2; }
      var lt = -(dx * .55 + dy * .85);
      if (lt > .55 && r2 > .45) col = mix(col, [255, 255, 255], .4); else if (lt < -.5 && r2 > .5) col = mix(col, [110, 60, 130], .22);
      this.set(x, y, col, reg);
    }
  };
  // 描边：透明格子旁边挨着有颜色的 → 用那块颜色的深色描边（按区块描）
  Grid.prototype.outline = function () {
    var w = this.w, h = this.h, out = this.c.slice(), nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var i = y * w + x; if (this.c[i]) continue;
      for (var k = 0; k < 4; k++) { var c = this.get(x + nb[k][0], y + nb[k][1]); if (c) { out[i] = mix(c, [74, 40, 96], .62); break; } }
    }
    // 区块之间也描一条（头和身子之间、手和身子之间）
    for (y = 1; y < h; y++) for (x = 0; x < w; x++) {
      i = y * w + x; var up = (y - 1) * w + x;
      if (this.c[i] && this.c[up] && this.r[i] !== this.r[up] && this.r[i] > this.r[up] === false) out[i] = mix(this.c[i], [90, 50, 110], .38);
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
  // eye 眼睛样式, ec 眼珠颜色, gap 两眼间距, mouth 嘴, 其他是脸上的花纹
  var D = {
    bunny:    { fur: '#ffd8cf', face: '#fff4ee', ear: 'lop', earIn: '#f4a7b0', nose: '#f27c98', eye: 'big', mouth: 'bunny', out: FL('#f7efe6', '#f28fa6', '#9fd18b') },
    piggy:    { fur: '#f7b9c4', face: '#ffd8de', ear: 'tri', earIn: '#ec8fa2', snout: '#ef93a6', eye: 'dot', gap: 5, mouth: 'smile', blush: '#ef7f9a', out: FL('#fbf2ea', '#e86f8e', '#8fc77a') },
    duck:     { fur: '#ffe68a', face: '#fff6c4', ear: 'none', beak: '#ff9f43', tuft: true, eye: 'big', blush: '#ffb27a', out: FL('#fbf3e6', '#f28fa6', '#86c06e') },
    dog:      { fur: '#fbfbfb', face: '#ffffff', ear: 'perk', earIn: '#f4b8c2', earR: '#c98a5a', nose: '#202028', eye: 'round', mouth: 'tongue', spot: '#d9a477', out: PL('#9dc7ec', '#e8f0fb', '#e0556f') },
    otter:    { fur: '#a2734f', face: '#ead2b6', ear: 'round', earIn: '#7a5236', nose: '#3a2418', eye: 'bead', gap: 4, mouth: 'w', muzzle: 'wide', whisker: true, out: SO('#8fc6e8') },
    teddy:    { fur: '#c99566', face: '#ecc9a2', ear: 'round', earIn: '#a5703f', nose: '#4a2c1a', eye: 'bead', mouth: 'bear', muzzle: 'small', out: FL('#f6f3e6', '#9fd18b', '#f5b5c2') },
    monkey:   { fur: '#b98654', face: '#f0d4ac', ear: 'side', earIn: '#e9c49b', mask: 'heart', eye: 'round', gap: 2, mouth: 'grin', out: SO('#f3ead9') },
    siamese:  { fur: '#efe0cc', face: '#fbf2e6', ear: 'tri', earIn: '#6a4630', earC: '#6a4630', nose: '#3a2418', eye: 'cat', ec: '#5eb6ff', mouth: 'cat', point: '#7a5238', whisker: true, out: SO('#c9b4e6') },
    penguin:  { fur: '#2a2a3a', face: '#ffffff', ear: 'none', beak: '#ffb347', penguin: true, eye: 'bead', gap: 4, out: SO('#f4f4f8') },
    fox:      { fur: '#f08a3a', face: '#fff3e6', ear: 'fox', earIn: '#ffe2cc', earTip: '#4a2a1a', eye: 'sly', mouth: 'w', cheeks: true, out: SO('#fdf1e4'), chest: true },
    husky:    { fur: '#8e94a8', face: '#f4f6fa', ear: 'perk', earIn: '#f0c0c8', nose: '#2a2a33', eye: 'color', ec: '#6cc4ff', mouth: 'tongue', brows: true, huskyMask: true, out: SO('#e9e2d5') },
    redpanda: { fur: '#d4552c', face: '#fbefe2', ear: 'round', earIn: '#fbefe2', nose: '#2a1810', eye: 'round', mouth: 'cat', rpMarks: true, tears: '#7a2a14', out: SO('#3a2a26') },
    panda:    { fur: '#fbfbfb', face: '#ffffff', ear: 'round', earC: '#242428', earIn: '#242428', patches: '#242428', eye: 'panda', mouth: 'w', out: FL('#f7f4ee', '#e8607e', '#6fb36a') },
    elephant: { fur: '#aab6de', face: '#c6d0ee', ear: 'big', earIn: '#d7b3c6', trunk: true, eye: 'gentle', blush: '#f29ac0', out: PL('#cfd8ee', '#8fa0c8', '#f1f4fb') },
    secret_sheep: { fur: '#fbf6ee', face: '#f7e6d6', ear: 'side', earIn: '#f3c9b6', wool: true, nose: '#e7a2a2', eye: 'sleepy', mouth: 'cat', out: SO('#fbf6ee'), sparkle: true },
    secret_cat:   { fur: '#e9f0d8', face: '#fbfff2', ear: 'tri', earIn: '#d8b6c8', nose: '#f08aa8', eye: 'cat', ec: '#7ad16a', mouth: 'cat', whisker: true, out: SO('#e4f2d4'), sparkle: true },
    secret_bunny: { fur: '#ffffff', face: '#ffffff', ear: 'long', earIn: '#f6c2cf', nose: '#f27c98', eye: 'color', ec: '#ff5f8a', mouth: 'bunny', out: SO('#ffffff'), sparkle: true }
  };
  // 眼睛图案：e 黑, c 眼珠颜色, w 白高光, g 浅高光, . 不画
  var EYES = {
    round: ['we', 'ee', 'eg'], big: ['.e.', 'wee', 'eeg', '.e.'], dot: ['e', 'e'], bead: ['we', 'ee'],
    color: ['we', 'cc', 'ce'], cat: ['wec', 'cec', '.e.'], sly: ['eee', '.ce'], gentle: ['e..', '.ee'], sleepy: ['e.e', '.e.'],
    panda: ['w.', '.g'], happy: ['.e.', 'e.e'], hurt: ['e.e', '.e.', 'e.e']
  };
  // 嘴巴图案（6 格宽，以脸中线为中心）：n 鼻子, m 嘴, t 舌头, W 牙
  var MOUTHS = {
    w: ['..nn..', '.m..m.', '..mm..'], cat: ['..nn..', '..mm..', '.m..m.'], bunny: ['..nn..', '..mm..', '.mWWm.'],
    tongue: ['..nn..', '.m..m.', '..mm..', '..tt..'], grin: ['..nn..', 'mmmmmm', '.mttm.', '..mm..'], bear: ['.nnnn.', '..nn..', '..mm..', '.m..m.'],
    smile: ['.m..m.', '..mm..'], open: ['..nn..', '.mmmm.', '.mttm.', '..mm..']
  };
  var EYE = hex('#22172e'), WHITE = [255, 255, 255], BLUSH = hex('#f59bb0');
  // 动作 → 手脚和身体的偏移
  function poseOf(pose, f) {
    var p = { bob: 0, aL: [0, 0], aR: [0, 0], lL: 0, lR: 0, squash: 0, flash: false, armsUp: 0 };
    if (pose === 'idle') { p.bob = f % 2 ? 1 : 0; p.squash = f % 2 ? 1 : 0; p.aL = [0, f % 2]; p.aR = [0, f % 2]; }
    else if (pose === 'walk') { var s = [0, 1, 0, -1][f % 4]; p.bob = f % 2 ? -2 : 0; p.lL = s > 0 ? -2 : 0; p.lR = s < 0 ? -2 : 0; p.aL = [0, -s * 2]; p.aR = [0, s * 2]; }
    else if (pose === 'atk') { var k = [[-2, -4], [-1, -6], [4, -2]][f % 3]; p.aR = k; p.bob = f === 2 ? 0 : -1; p.lean = f === 2 ? 1 : 0; }
    else if (pose === 'throw') { p.aR = [[0, -7], [2, -8], [4, -3]][f % 3]; p.aL = [0, -1]; }
    else if (pose === 'cast') { p.armsUp = f % 2 ? 9 : 7; p.bob = -1; }
    else if (pose === 'hurt') { p.aL = [-2, -3]; p.aR = [2, -3]; p.flash = true; p.squash = 1; }
    else if (pose === 'cheer') { p.armsUp = f % 2 ? 10 : 6; p.bob = f % 2 ? -2 : 0; }
    return p;
  }
  function plush(id, pose, f) {
    var d = D[id] || D.teddy, g = new Grid(W, H), F = tones(d.fur), FA = tones(d.face), P = poseOf(pose, f || 0);
    var by = P.bob + P.squash, IN = d.earIn ? tones(d.earIn) : F, EC = d.earC ? tones(d.earC) : F, ER = d.earR ? tones(d.earR) : EC;
    var hx = 16 + (P.lean || 0), hy = 13 + by, HR = 12.5 + P.squash * .5, HY = 10.5 - P.squash * .5;
    // 圆滚滚的身子：头和肚子是两个挤在一起的团子
    var bTop = 21 + by, bBot = 34, bcy = (bTop + bBot) / 2, bry = (bBot - bTop) / 2, brx = 10.5 + P.squash;
    // 小脚丫（两颗小豆子）
    g.ell(11.5, 34 + P.lL * .5, 2.6, 1.6, F, 2); g.ell(20.5, 34 + P.lR * .5, 2.6, 1.6, F, 2);
    // 耳朵
    function earSide(sd) { return sd < 0 ? EC : ER; }
    if (d.ear === 'round') [-1, 1].forEach(function (sd) { g.ell(hx + sd * 9, hy - 7.5, 3.9, 3.9, earSide(sd), 3); g.ell(hx + sd * 9, hy - 7, 2.1, 2.1, sd > 0 && d.earR ? ER : IN, 3, true); });
    else if (d.ear === 'tri' || d.ear === 'fox' || d.ear === 'perk') {
      var eh = d.ear === 'fox' ? 8 : 7, TIP = d.earTip ? hex(d.earTip) : null;
      for (var sd = -1; sd <= 1; sd += 2) { var EF = earSide(sd); for (var yy = 0; yy < eh; yy++) { var wdt = Math.round((eh - yy) * .66); for (var xx = -wdt; xx <= wdt; xx++) { var col = Math.abs(xx) < wdt - 1 && yy < eh - 2 ? (sd > 0 && d.earR ? ER.l : IN.m) : (sd < 0 ? EF.l : EF.m); if (TIP && yy >= eh - 2) col = TIP; g.set(hx + sd * 7.5 + xx + sd * yy * .22, hy - 5.5 - yy, col, 3); } } }
    }
    else if (d.ear === 'lop') [-1, 1].forEach(function (sd) { g.ell(hx + sd * 11, hy + 2, 3.2, 7.5, F, 3); g.ell(hx + sd * 11, hy + 3, 1.5, 5.4, IN, 3, true); });
    else if (d.ear === 'long') [-1, 1].forEach(function (sd) { g.ell(hx + sd * 4.8, hy - 10, 3, 7.5, F, 3); g.ell(hx + sd * 4.8, hy - 10, 1.4, 5.4, IN, 3, true); });
    else if (d.ear === 'side') [-1, 1].forEach(function (sd) { g.ell(hx + sd * 12, hy + 1, 3.4, 2.6, F, 3); g.ell(hx + sd * 12, hy + 1, 1.8, 1.4, IN, 3, true); });
    else if (d.ear === 'big') [-1, 1].forEach(function (sd) { g.ell(hx + sd * 12, hy + 1, 5, 6.5, F, 3); g.ell(hx + sd * 12, hy + 1.5, 3, 4.4, IN, 3, true); });
    // 肚子
    if (d.penguin) { g.ell(16, bcy, brx, bry, F, 4); g.ell(16, bcy + 1, brx - 4, bry - 1.5, tones('#ffffff'), 4); }
    else { g.ell(16, bcy, brx, bry, F, 4); g.belly(16, bcy + 1.2, brx - 1.5, bry - 1.2, d.out, 4); }
    if (d.chest) g.ell(16, bTop + 3, 2.6, 2.2, FA, 4, true);
    // 小圆手
    function arm(side, off) {
      var ax = 16 + side * (brx - .5) + off[0] * side, ay = bcy + 1 + off[1];
      if (P.armsUp) { ax = 16 + side * 11; ay = hy - P.armsUp + 9; }
      g.ell(ax, ay, 2.4, 2.4, F, 5);
    }
    if (!P.armsUp) { arm(-1, P.aL); arm(1, P.aR); }
    // 大圆头
    g.ell(hx, hy, HR, HY, F, 6);
    if (d.huskyMask) { g.ell(hx, hy + 3.5, 9.5, 6, FA, 6, true); g.ell(hx, hy - 3, 1.6, 4, FA, 6, true); }
    if (d.wool) { for (var w2 = 0; w2 < 7; w2++) g.ell(hx - 9 + w2 * 3, hy - 8 + (w2 % 2), 3.2, 2.8, { m: F.l, l: [255, 255, 255], d: F.m }, 6, true); }
    if (d.tuft) { g.set(hx, hy - 10, F.d, 6); g.set(hx + 1, hy - 11, F.d, 6); g.set(hx - 1, hy - 11, F.m, 6); g.set(hx, hy - 12, F.m, 6); }
    // 脸的浅色区：每只都不一样
    if (d.mask === 'heart') { g.ell(hx - 3.5, hy + .5, 4.6, 4.4, FA, 6, true); g.ell(hx + 3.5, hy + .5, 4.6, 4.4, FA, 6, true); g.ell(hx, hy + 4.5, 6.5, 4, FA, 6, true); }
    else if (d.muzzle === 'wide') { g.ell(hx, hy + 4.5, 7, 4, FA, 6, true); }
    else if (d.muzzle === 'small') { g.ell(hx, hy + 5, 4.2, 3, FA, 6, true); }
    else if (d.cheeks) { g.ell(hx - 5, hy + 4, 5.5, 3.6, FA, 6, true); g.ell(hx + 5, hy + 4, 5.5, 3.6, FA, 6, true); g.ell(hx, hy + 5.5, 3, 2.4, FA, 6, true); }
    else if (d.penguin) { g.ell(hx - 3.6, hy + 1.5, 5, 6, FA, 6, true); g.ell(hx + 3.6, hy + 1.5, 5, 6, FA, 6, true); g.ell(hx, hy + 5, 7, 4, FA, 6, true); }
    else if (!d.huskyMask && d.face !== d.fur) g.ell(hx, hy + 3, 8.5, 5.8, FA, 6, true);
    if (d.point) g.ell(hx, hy + 4.5, 4.2, 3.4, tones(d.point), 6, true);
    if (d.spot) g.ell(hx + 5.5, hy + 1.5, 3.4, 3.4, tones(d.spot), 6, true);
    if (d.patches) { var PA = tones(d.patches); g.ell(hx - 5, hy + 2, 3, 3.4, PA, 6, true); g.ell(hx + 5, hy + 2, 3, 3.4, PA, 6, true); }
    if (d.rpMarks) { g.ell(hx - 6.5, hy - 1.5, 2, 1.3, FA, 6, true); g.ell(hx + 6.5, hy - 1.5, 2, 1.3, FA, 6, true); g.ell(hx - 7, hy + 4, 2.6, 2, FA, 6, true); g.ell(hx + 7, hy + 4, 2.6, 2, FA, 6, true); g.ell(hx, hy + 5.5, 3.6, 2.4, FA, 6, true); }
    // 眼睛
    var ey = hy, et = P.flash ? 'hurt' : (pose === 'cheer' || pose === 'cast') ? 'happy' : (d.eye || 'round'), pat = EYES[et], gap = d.gap != null ? d.gap : 3;
    var ew = pat[0].length, IRIS = d.ec ? hex(d.ec) : EYE, LID = d.patches ? hex('#0e0a14') : EYE;
    if (pat.length <= 2) ey += 1;
    [-1, 1].forEach(function (sd) {
      var x0 = sd < 0 ? Math.round(hx) - gap - ew : Math.round(hx) + gap;
      pat.forEach(function (row, yy2) { for (var k = 0; k < ew; k++) { var ch = row[sd < 0 || et === 'round' || et === 'big' || et === 'bead' || et === 'color' || et === 'cat' || et === 'panda' ? k : ew - 1 - k]; var c = ch === 'e' ? LID : ch === 'c' ? IRIS : ch === 'w' ? WHITE : ch === 'g' ? mix(IRIS, WHITE, .55) : null; if (c) g.set(x0 + k, ey + yy2, c, 7); } });
      if (d.brows && !P.flash) { g.set(x0, ey - 2, WHITE, 7); g.set(x0 + 1, ey - 2, WHITE, 7); }
      if (d.tears) { g.set(x0 + (sd < 0 ? 0 : 1), ey + 3, hex(d.tears), 7); g.set(x0 + (sd < 0 ? 0 : 1), ey + 4, hex(d.tears), 7); }
    });
    // 腮红
    var BL = d.blush ? hex(d.blush) : mix(BLUSH, hex(d.face), .12), cx0 = Math.round(hx);
    [-1, 1].forEach(function (sd) { var bx = sd < 0 ? cx0 - 9 : cx0 + 6; g.rect(bx, hy + 4, bx + 2, hy + 4, BL, 7); g.set(bx + 1, hy + 5, mix(BL, hex(d.face), .4), 7); });
    // 胡须
    if (d.whisker) { var WC = mix(EYE, hex(d.face), .45); [-1, 1].forEach(function (sd) { var wx = sd < 0 ? cx0 - 12 : cx0 + 10; g.set(wx, hy + 3, WC, 7); g.set(wx + 1, hy + 3, WC, 7); g.set(wx, hy + 6, WC, 7); g.set(wx + 1, hy + 6, WC, 7); }); }
    // 鼻子 / 嘴 / 喙 / 鼻子长
    var MO = mix(EYE, hex(d.face), .2), NC = d.nose ? hex(d.nose) : mix(F.m, EYE, .6), TG = hex('#ff7d9c');
    if (d.snout) { var SN = tones(d.snout); g.ell(hx, hy + 4.5, 3.2, 2, SN, 7); g.set(cx0 - 2, hy + 4, SN.o, 7); g.set(cx0 + 1, hy + 4, SN.o, 7); }
    else if (d.beak) {
      var BK = tones(d.beak);
      if (d.penguin) { g.rect(cx0 - 1, hy + 4, cx0, hy + 5, BK.m, 7); g.set(cx0 - 1, hy + 4, BK.l, 7); }
      else { g.rect(cx0 - 3, hy + 4, cx0 + 2, hy + 5, BK.m, 7); g.rect(cx0 - 2, hy + 4, cx0 + 1, hy + 4, BK.l, 7); g.rect(cx0 - 2, hy + 6, cx0 + 1, hy + 6, BK.d, 7); if (pose === 'cheer' || pose === 'atk') g.rect(cx0 - 2, hy + 6, cx0 + 1, hy + 6, TG, 7); }
    }
    else if (d.trunk) { g.rect(cx0 - 1, hy + 3, cx0, hy + 8, F.m, 7); g.set(cx0 + 1, hy + 8, F.m, 7); g.set(cx0 + 1, hy + 9, F.d, 7); g.set(cx0 - 1, hy + 3, F.l, 7); }
    var mk = d.mouth && !d.trunk && !d.beak ? ((pose === 'cheer' || pose === 'atk') && (d.mouth === 'w' || d.mouth === 'cat') ? 'open' : d.mouth) : null;
    if (mk) {
      var mp = MOUTHS[mk], my = d.snout ? hy + 7 : hy + 3;
      mp.forEach(function (row, yy3) { for (var k2 = 0; k2 < 6; k2++) { var ch2 = row[k2], c2 = ch2 === 'n' ? NC : ch2 === 'm' ? MO : ch2 === 't' ? TG : ch2 === 'W' ? WHITE : null; if (c2) g.set(cx0 - 3 + k2, my + yy3, c2, 7); } });
    }
    if (P.armsUp) { arm(-1, P.aL); arm(1, P.aR); }   // 举手：手在头前面
    g.outline();
    if (P.flash) for (var q = 0; q < g.c.length; q++) if (g.c[q]) g.c[q] = mix(g.c[q], WHITE, .55);
    var cv = g.canvas();
    if (d.sparkle) { var x2 = cv.getContext('2d'); x2.fillStyle = '#fff6a8'; var sx = 29, sy = 3 + (f % 2); x2.fillRect(sx, sy - 1, 1, 3); x2.fillRect(sx - 1, sy, 3, 1); }
    return cv;
  }
  // ---------- 噩梦团子：软软的果冻，调皮的小坏蛋 ----------
  function foe(kind, f) {
    var big = kind === 'big' || kind === 'chief', king = kind === 'king';
    var w = king ? 44 : big ? 36 : kind === 'spike' ? 30 : 28, h = king ? 40 : big ? 32 : kind === 'spike' ? 28 : 26, g = new Grid(w, h);
    var C = tones(kind === 'spike' ? '#e08fd8' : kind === 'chief' ? '#a07ee6' : king ? '#8a78e6' : kind === 'big' ? '#8ea6f2' : '#b8a0f5');
    var sq = f % 2 ? 1 : 0, cx = w / 2, cy;
    if (kind === 'spike') {
      // 圆圆的小刺（像金平糖）
      cy = h / 2 + 1;
      for (var a = 0; a < 8; a++) { var ang = a / 8 * 6.283 + (f % 2) * .2; g.ell(cx + Math.cos(ang) * 10, cy + Math.sin(ang) * 9.5, 2.6, 2.6, C, 2); }
      g.ell(cx, cy, 10 - sq * .5, 9.5 + sq * .5, C, 3);
    } else {
      var rx = w / 2 - 2 + sq, ry = h / 2 - 3 - sq; cy = h - ry - 2;
      // 果冻：上面圆、下面平平地摊开
      for (var y = Math.floor(cy - ry); y <= h - 3; y++) for (var x = 1; x < w - 1; x++) {
        var dx = (x + .5 - cx) / rx, dy = (y + .5 - cy) / ry; if (y > cy) dy = (y + .5 - cy) / (ry + 3);
        if (dx * dx + dy * dy > 1 && !(y >= h - 5 && Math.abs(dx) < 1.02)) continue;
        var lt = -(dx * .55 + dy * .85); g.set(x, y, lt > .6 ? C.l : lt < -.55 ? C.d : C.m, 3);
      }
      // 头顶一滴尖尖
      g.set(cx - 1, cy - ry - 1, C.m, 3); g.set(cx - 1, cy - ry - 2, C.l, 3);
    }
    // 高光：一大一小两颗
    var hx = Math.round(cx - w * .26), hy = Math.round(cy - h * .2);
    g.rect(hx, hy, hx + 2, hy + 1, WHITE, 3); g.set(hx, hy + 2, WHITE, 3); g.set(hx + 4, hy - 1, WHITE, 3);
    // 大眼睛（深色 + 白点），腮红，小嘴
    var ey = Math.round(cy + (king ? 1 : 0)), ex = Math.round(w * (king ? .17 : .2)), EYE = hex('#3a1f5a');
    [-1, 1].forEach(function (s) {
      var x0 = Math.round(cx + s * ex) - 1;
      g.rect(x0, ey - 1, x0 + 1, ey + 1, EYE, 4); g.set(x0, ey - 1, WHITE, 4);
      if (kind === 'chief' || king) { g.set(x0 + (s < 0 ? -1 : 2), ey - 3, EYE, 4); g.set(x0 + (s < 0 ? 0 : 1), ey - 3, EYE, 4); g.set(x0 + (s < 0 ? 1 : 0), ey - 2, EYE, 4); }   // 皱眉
      g.rect(x0 + s * 2 - (s < 0 ? 1 : 0), ey + 2, x0 + s * 2 + (s > 0 ? 1 : 0), ey + 2, hex('#ff9ec4'), 4);
    });
    var my = ey + 2;
    if (kind === 'blob' || kind === 'big') { g.set(cx - 2, my, EYE, 4); g.set(cx - 1, my + 1, EYE, 4); g.set(cx, my, EYE, 4); g.set(cx + 1, my + 1, EYE, 4); g.set(cx + 2, my, EYE, 4); }   // w
    else { g.rect(cx - 2, my, cx + 1, my, EYE, 4); g.rect(cx - 1, my + 1, cx, my + 1, hex('#ff6f9a'), 4); g.set(cx + 1, my + 1, WHITE, 4); }   // 坏笑 + 小虎牙
    if (kind === 'chief') { var HC = tones('#ffb36b'); [-1, 1].forEach(function (s) { for (var k = 0; k < 6; k++) { var wd = k < 2 ? 1 : 0; for (var q2 = -wd; q2 <= wd; q2++) g.set(cx - .5 + s * (7 + k * .7) + q2, 8 - k + sq, k > 3 ? HC.l : HC.m, 5); } }); }
    if (king) { var G = tones('#ffd45e'); for (var x3 = cx - 8; x3 <= cx + 7; x3++) for (var y3 = 7; y3 <= 9; y3++) g.set(x3, y3 + sq, y3 === 7 ? G.l : G.m, 5); [-8, -3, 2, 7].forEach(function (o) { g.set(cx + o, 5 + sq, G.m, 5); g.set(cx + o, 6 + sq, G.m, 5); g.set(cx + o + (o < 0 ? 1 : 0), 4 + sq, G.l, 5); }); g.set(cx - .5, 8 + sq, hex('#ff6f9a'), 5); }
    g.outline();
    return g.canvas();
  }
  // ---------- 背景：几种场景（梦境 / 晴天 / 星空 / 黄昏），跟着主题换 ----------
  var SCENES = {
    dream:  { sky: ['#b9a8f0', '#c4acef', '#cfb1ee', '#dab6ec', '#e4bce9', '#edc3e6', '#f5cbe2', '#fbd6e0'], stars: 16, star: '#fffbe8', orb: 'moon', orbC: '#fff6cf', cloud: '#fff4fa', cloudSh: '#f0d8f0', hills: ['#c7a6e6', '#b294dc'], trunk: '#c58a9c', trees: [['#ffb8d2', '#ffd6e6'], ['#bfe8d8', '#e0f7ee'], ['#ffd9a8', '#fff0d6']], ground: ['#a8e6b8', '#98dcae', '#8ad0a4', '#7cc49a'], grass: '#c4f2cf', fleck: '#b8ecc6', flowers: ['#fff', '#ffd6e6', '#fff2a8'] },
    day:    { sky: ['#8fd0ff', '#99d4ff', '#a4d9ff', '#afdeff', '#bae3ff', '#c6e9ff', '#d2eeff', '#def3ff'], stars: 0, orb: 'sun', orbC: '#fff3a8', cloud: '#ffffff', cloudSh: '#d6ecff', hills: ['#a6dcc4', '#8ccfb2'], trunk: '#b98a64', trees: [['#7fcf8f', '#b8ecb0'], ['#ffb8d2', '#ffd6e6'], ['#9fdc7a', '#d0f5a8']], ground: ['#9be08f', '#8bd480', '#7cc673', '#6db866'], grass: '#c8f5b0', fleck: '#b4ea9c', flowers: ['#fff', '#ffd6e6', '#fff2a8'] },
    night:  { sky: ['#140f36', '#1c1544', '#271c55', '#352464', '#462c72', '#5a347c', '#713c84', '#8a4588'], stars: 60, star: '#fff6c8', orb: 'full', orbC: '#fff1c4', cloud: null, hills: ['#2c2358', '#352b69'], trunk: '#231b4a', trees: [['#3d2f7c', '#5a4a9e'], ['#4a3a8e', '#6a58b0'], ['#33296e', '#4d3f90']], ground: ['#5d4bb0', '#4f3f9e', '#41338a', '#33276e'], grass: '#7a63c9', fleck: '#6f5ac0', flowers: ['#ff8fb3', '#9fe8ff', '#fff2a8'] },
    sunset: { sky: ['#b98ac8', '#d494bc', '#e9a0ae', '#f6ae9e', '#ffbd92', '#ffca8e', '#ffd796', '#ffe3a6'], stars: 6, star: '#fff6e0', orb: 'sunset', orbC: '#fff0b0', cloud: '#ffe4d8', cloudSh: '#f4c4b4', hills: ['#d79c8c', '#c28676'], trunk: '#9a6a4a', trees: [['#f0a070', '#ffc896'], ['#e88a8a', '#ffb4a8'], ['#d8b060', '#f4d890']], ground: ['#cbd98c', '#b9cc7e', '#a7be72', '#95b066'], grass: '#e4efae', fleck: '#d6e49c', flowers: ['#fff', '#ffcab0', '#fff2a8'] }
  };
  function scene(w, h, kind) {
    var S = SCENES[kind] || SCENES.dream;
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h; var x = cv.getContext('2d');
    var sky = S.sky, bandH = Math.ceil(h * .62 / sky.length);
    for (var i = 0; i < sky.length; i++) {
      x.fillStyle = sky[i]; x.fillRect(0, i * bandH, w, bandH);
      if (i < sky.length - 1) { x.fillStyle = sky[i + 1]; for (var yy = 0; yy < 2; yy++) for (var xx = (yy % 2); xx < w; xx += 2) x.fillRect(xx, (i + 1) * bandH - 2 + yy, 1, 1); }
    }
    var R = 7; function rnd() { R = (R * 9301 + 49297) % 233280; return R / 233280; }
    for (i = 0; i < S.stars; i++) { var sx = Math.floor(rnd() * w), sy = Math.floor(rnd() * h * (S.stars > 20 ? .5 : .35)); x.fillStyle = S.star; x.fillRect(sx, sy, 1, 1); if (i % 5 === 0) { x.globalAlpha = .6; x.fillRect(sx - 1, sy, 3, 1); x.fillRect(sx, sy - 1, 1, 3); x.globalAlpha = 1; } }
    var mx = Math.round(w * .8), my = Math.round(h * .15);
    if (S.orb === 'moon') { x.fillStyle = 'rgba(255,255,255,.25)'; circle(x, mx, my, 11); x.fillStyle = S.orbC; circle(x, mx, my, 7); x.fillStyle = sky[1]; circle(x, mx + 4, my - 3, 6); }
    else if (S.orb === 'full') { [[14, 'rgba(160,130,255,.18)'], [11, 'rgba(180,150,255,.22)'], [8, 'rgba(220,200,255,.3)']].forEach(function (r) { x.fillStyle = r[1]; circle(x, mx, my, r[0]); }); x.fillStyle = S.orbC; circle(x, mx, my, 6); x.fillStyle = '#ffe08a'; x.fillRect(mx + 1, my + 2, 2, 1); x.fillRect(mx - 3, my - 1, 1, 1); }
    else if (S.orb === 'sun') { x.fillStyle = 'rgba(255,255,220,.45)'; circle(x, mx, my, 12); x.fillStyle = S.orbC; circle(x, mx, my, 8); x.fillStyle = '#fffbe0'; circle(x, mx - 2, my - 2, 3); }
    else if (S.orb === 'sunset') { my = Math.round(h * .46); x.fillStyle = 'rgba(255,240,190,.45)'; circle(x, mx, my, 16); x.fillStyle = S.orbC; circle(x, mx, my, 11); }
    if (S.cloud) [[w * .12, h * .14, 1], [w * .45, h * .09, .8], [w * .62, h * .26, .7]].forEach(function (c) { cloud(x, Math.round(c[0]), Math.round(c[1]), c[2]); });
    hills(x, w, Math.round(h * .5), S.hills[0], 9, 3); hills(x, w, Math.round(h * .56), S.hills[1], 7, 11);
    for (i = 0; i < 7; i++) { var tx = 12 + i * (w / 7) + (i % 2) * 8, th = 18 + (i * 7) % 12, base = Math.round(h * .6); x.fillStyle = S.trunk; x.fillRect(tx - 1, base - th + 6, 2, th - 6); var tc = S.trees[i % 3]; x.fillStyle = tc[0]; circle(x, tx, base - th + 2, 6 + (i % 2)); x.fillStyle = tc[1]; circle(x, tx - 2, base - th, 3); }
    var gy = Math.round(h * .62);
    [[S.ground[0], 0], [S.ground[1], 6], [S.ground[2], 18], [S.ground[3], 32]].forEach(function (b) { x.fillStyle = b[0]; x.fillRect(0, gy + b[1], w, h - gy - b[1]); });
    for (i = 0; i < w; i += 3) { x.fillStyle = S.grass; if ((i * 7) % 5 < 2) { x.fillRect(i, gy - 1, 1, 1); x.fillRect(i + 1, gy - 2, 1, 2); } }
    for (i = 0; i < 18; i++) { x.fillStyle = S.fleck; x.fillRect(Math.floor(rnd() * w), gy + 8 + Math.floor(rnd() * (h - gy - 10)), 2, 1); }
    for (i = 0; i < 14; i++) { var fx = Math.floor(rnd() * w), fy = gy + 4 + Math.floor(rnd() * (h - gy - 6)); x.fillStyle = S.flowers[i % 3]; x.fillRect(fx - 1, fy, 3, 1); x.fillRect(fx, fy - 1, 1, 3); x.fillStyle = '#ffb347'; x.fillRect(fx, fy, 1, 1); }
    [[18, h - 8], [70, h - 5], [w - 40, h - 7], [w - 14, h - 10]].forEach(function (m) { x.fillStyle = '#fff6ec'; x.fillRect(m[0], m[1] - 3, 2, 4); x.fillStyle = '#ff8fb3'; x.fillRect(m[0] - 2, m[1] - 5, 6, 2); x.fillRect(m[0] - 1, m[1] - 6, 4, 1); x.fillStyle = '#fff'; x.fillRect(m[0], m[1] - 5, 1, 1); x.fillRect(m[0] + 2, m[1] - 4, 1, 1); });
    return cv;
    function circle(c, cx, cy, r) { for (var yy2 = -r; yy2 <= r; yy2++) { var hw = Math.floor(Math.sqrt(r * r - yy2 * yy2)); c.fillRect(cx - hw, cy + yy2, hw * 2 + 1, 1); } }
    function cloud(c, cx, cy, s) { c.fillStyle = S.cloud; [[0, 0, 6], [-6, 2, 4], [6, 2, 5], [-2, 3, 4]].forEach(function (p) { circle(c, cx + Math.round(p[0] * s * 1.4), cy + p[1], Math.max(2, Math.round(p[2] * s))); }); c.fillStyle = S.cloudSh; c.fillRect(cx - Math.round(9 * s), cy + 5, Math.round(19 * s), 1); }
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
  root.BDD_PIXELART = { sprite: plush, foe: foe, scene: scene, text: text, ids: Object.keys(D), SCENES: Object.keys(SCENES), POSES: POSES, W: W, H: H };
})(typeof window !== 'undefined' ? window : globalThis);
