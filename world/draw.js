/* 布兜兜世界：2D 卡通画法（布兜兜、噩梦团子、技能特效、场景道具、闯关背景） */
(function () {
  var BW = window.BW = window.BW || {};
  var D = BW.draw = {};
  var FONT = '"Fredoka", "PingFang SC", "Microsoft YaHei", "Hiragino Sans GB", sans-serif';
  D.FONT = FONT;
  var OUT = '#3b2a4a';

  // ---------- 布兜兜图片（images/illus 里的插画）----------
  var IMGS = {};
  D.loadPlush = function (ids, base, cb) {
    var left = ids.length;
    ids.forEach(function (id) {
      var im = new Image();
      im.onload = function () {
        var S = 320, c = document.createElement('canvas'); c.width = c.height = S; var g = c.getContext('2d'); g.drawImage(im, 0, 0, S, S);
        var a = g.getImageData(0, 0, S, S).data, x0 = S, x1 = 0, y0 = S, y1 = 0;
        for (var y = 0; y < S; y += 2) for (var x = 0; x < S; x += 2) if (a[(y * S + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        // 白色剪影（受击闪白、残影用）
        var w = document.createElement('canvas'); w.width = w.height = S; var wg = w.getContext('2d'); wg.drawImage(c, 0, 0); wg.globalCompositeOperation = 'source-in'; wg.fillStyle = '#fff'; wg.fillRect(0, 0, S, S);
        IMGS[id] = { c: c, white: w, bx: x0, by: y0, bw: x1 - x0, bh: y1 - y0 };
        if (--left === 0 && cb) cb();
      };
      im.onerror = function () { if (--left === 0 && cb) cb(); };
      im.src = base + id + '.webp';
    });
  };
  D.plushImg = function (id) { return IMGS[id]; };
  D.pose = function (n, k) { return pose(n, k); };

  // 动作：每种动作一条曲线（k 从 0 到 1）
  function pose(n, k) {
    var s = Math.sin, P = Math.PI;
    switch (n) {
      case 'swipe': return { rot: k < 0.4 ? -0.35 * (k / 0.4) : -0.35 + 0.8 * Math.min(1, (k - 0.4) / 0.3), dx: k > 0.4 ? 12 * s((k - 0.4) / 0.6 * P) : -4, sx: 1, sy: 1 };
      case 'tail': return { rot: s(k * P * 2) * 0.5, dx: 8 * s(k * P), sx: 1 + 0.08 * s(k * P), sy: 1 };
      case 'poke': return { rot: 0.12 * s(k * P), dx: 22 * s(k * P), sx: 1.08, sy: 0.95 };
      case 'throw': return { rot: k < 0.45 ? -0.3 * k / 0.45 : -0.3 + 0.55 * Math.min(1, (k - 0.45) / 0.25), dx: k > 0.45 ? 6 : -4, sx: 1, sy: k < 0.45 ? 1.05 : 0.96 };
      case 'quack': return { rot: -0.1 * s(k * P), dx: 0, sx: 1 + 0.12 * s(k * P), sy: 1 - 0.06 * s(k * P) };
      case 'raise': return { rot: 0, dy: -10 * s(Math.min(1, k * 2) * P / 2), sx: 0.94, sy: 1.1 };
      case 'grab': return { rot: k < 0.7 ? k / 0.7 * P * 2 : 0, dy: -30 * s(Math.min(1, k / 0.7) * P), sx: 1, sy: k > 0.7 ? 0.8 + 0.2 * (k - 0.7) / 0.3 : 1 };
      case 'slam': return { rot: s(k * P) * 0.2, dy: k < 0.8 ? -160 * s(k / 0.8 * P / 2 + (k > 0.5 ? (k - 0.5) * 2 : 0)) * (k < 0.5 ? 1 : (0.8 - k) / 0.3) : 0, sx: k > 0.8 ? 1.3 - (k - 0.8) * 1.5 : 1, sy: k > 0.8 ? 0.7 + (k - 0.8) * 1.5 : 1.05 };
      case 'flip': return { rot: k * P * 2 * (k < 0.9 ? 1 : 1), dy: -110 * s(k * P), sx: 1, sy: 1 };
      case 'belly': return { rot: 1.45, dy: 26, sx: 1.05, sy: 0.92 };
      case 'dash': return { rot: 0.35, sx: 1.35, sy: 0.75, dx: 0 };
      case 'spin': return { rot: k * P * 8, sx: 1, sy: 1, dy: -8 };
      case 'curl': return { rot: k * P * 10, sx: 0.8, sy: 0.8, dy: 18 };
      case 'sing': return { rot: 0.2 * s(k * P * 4), sx: 1, sy: 1 + 0.06 * s(k * P * 4) };
      case 'bark': return { rot: -0.18, dx: 10 * s(k * P), sx: 1 + 0.22 * s(k * P), sy: 1 + 0.18 * s(k * P) };
      case 'stomp': return { rot: 0, dy: k < 0.4 ? -30 * s(k / 0.4 * P / 2) : -30 * (1 - Math.min(1, (k - 0.4) / 0.15)), sx: k > 0.55 && k < 0.75 ? 1.2 : 1, sy: k > 0.55 && k < 0.75 ? 0.82 : 1 };
      default: return null;
    }
  }

  // 画一只布兜兜：u 需要 id, face, anim, moving, star, flash, st
  D.plush = function (g, u, x, y, scale, t, opt) {
    opt = opt || {};
    var I = IMGS[u.id]; if (!I) return;
    var H = u.h * (scale || 1), k = H / I.bh, W = I.bw * k;
    var p = { rot: 0, dx: 0, dy: 0, sx: 1, sy: 1 };
    if (u.anim) { var q = pose(u.anim.n, Math.min(1, u.anim.t / u.anim.d)); if (q) for (var kk in q) p[kk] = q[kk]; }
    else if (u.moving) { var ph = (t * (u.sprint ? 13 : 9) + u.uid) % (Math.PI); p.dy = -Math.abs(Math.sin(ph)) * 12 * (scale || 1); p.rot = Math.sin(ph * 2) * 0.06; var land = Math.sin(ph) < 0.25; p.sx = land ? 1.06 : 0.98; p.sy = land ? 0.94 : 1.03; }
    else { var br = Math.sin(t * 2.4 + u.uid); p.sy = 1 + br * 0.025; p.sx = 1 - br * 0.015; }
    if (u.st && (u.st.stun > 0 || u.st.freeze > 0)) { p.rot = Math.sin(t * 3) * 0.08; }
    if (!u.alive) { p.rot = 1.4 * u.face; p.dy = 0; p.sy = 0.95; g.globalAlpha = Math.max(0.25, 1 - (u.deadT || 0) * 0.8); }
    var z = (u.z || 0) * (scale || 1);
    // 影子
    g.save(); g.fillStyle = 'rgba(40,20,60,' + (0.22 - Math.min(0.12, z / 800)) + ')'; g.beginPath(); g.ellipse(x, y, W * 0.36 * (1 - Math.min(0.4, z / 400)), W * 0.11, 0, 0, Math.PI * 2); g.fill(); g.restore();
    // 星级光环
    if (u.star >= 2 && u.alive) { var gl = g.createRadialGradient(x, y - H * 0.4, H * 0.1, x, y - H * 0.4, H * 0.8); gl.addColorStop(0, u.star >= 3 ? 'rgba(255,210,90,.32)' : 'rgba(170,200,255,.26)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.beginPath(); g.arc(x, y - H * 0.4, H * 0.8, 0, 7); g.fill(); }
    g.save();
    g.translate(x + p.dx * u.face * (scale || 1), y + (p.dy || 0) - z);
    g.translate(0, -H * 0.45); g.rotate(p.rot * u.face); g.scale(p.sx * u.face, p.sy); g.translate(0, H * 0.45);
    if (u.anim && u.anim.n === 'spin' && u.alive) { g.globalAlpha *= 0.95; }
    g.drawImage(I.c, I.bx, I.by, I.bw, I.bh, -W / 2, -H, W, H);
    if (u.flash > 0 || opt.white) { g.globalAlpha = opt.white ? opt.white : Math.min(0.6, u.flash * 5); g.drawImage(I.white, I.bx, I.by, I.bw, I.bh, -W / 2, -H, W, H); g.globalAlpha = 1; }
    if (u.st && u.st.freeze > 0) { g.fillStyle = 'rgba(160,220,255,.45)'; rr(g, -W * 0.55, -H * 1.02, W * 1.1, H * 1.05, 14); g.fill(); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3; g.stroke(); }
    g.restore();
    // 道具（锅盖、竹棍）
    if (u.prop && u.prop.k === 'lid' && u.alive) { g.save(); g.translate(x + u.face * W * 0.42, y - H * 0.48 - z); var R = H * 0.34 * BW.fxMul(u.star); g.fillStyle = '#c9d4e0'; g.strokeStyle = OUT; g.lineWidth = 4; g.beginPath(); g.ellipse(0, 0, R * 0.55, R, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#f2f6fa'; g.beginPath(); g.ellipse(-R * 0.12, -R * 0.2, R * 0.2, R * 0.45, 0, 0, 7); g.fill(); g.fillStyle = '#8a6a4a'; g.beginPath(); g.arc(R * 0.08, 0, R * 0.14, 0, 7); g.fill(); g.stroke(); if (u.star >= 2) { g.strokeStyle = 'rgba(255,224,120,' + (0.5 + 0.4 * Math.sin(t * 8)) + ')'; g.lineWidth = 6; g.beginPath(); g.ellipse(0, 0, R * 0.7, R * 1.15, 0, 0, 7); g.stroke(); } g.restore(); }
    if (u.d && u.d.basic && u.d.basic.prop === 'bamboo' && u.alive && !(u.anim && (u.anim.n === 'curl' || u.anim.n === 'flip'))) { var ex = u.anim && u.anim.n === 'poke' ? Math.sin(u.anim.t / u.anim.d * Math.PI) * 30 : 0; g.save(); g.translate(x + u.face * (W * 0.3 + ex), y - H * 0.42 - z); g.rotate(u.face * -0.5); g.fillStyle = '#7cc45a'; g.strokeStyle = '#2f5a2a'; g.lineWidth = 3; rr(g, -5, -H * 0.55, 10, H * 0.62, 4); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-5, -H * 0.2); g.lineTo(5, -H * 0.2); g.moveTo(-5, -H * 0.4); g.lineTo(5, -H * 0.4); g.stroke(); g.restore(); }
    // 状态：护盾泡泡、晕、烧、格挡
    statusFx(g, u, x, y - z, W, H, t);
    g.globalAlpha = 1;
  };

  D.statusFx = function (g, u, x, y, W, H, t) { statusFx(g, u, x, y, W, H, t); };
  function statusFx(g, u, x, y, W, H, t) {
    var st = u.st || {};
    if (st.shield && st.shield.v > 0 && u.alive) { g.save(); var a = 0.35 + 0.1 * Math.sin(t * 5); var gr = g.createRadialGradient(x - W * 0.2, y - H * 0.7, 4, x, y - H * 0.45, H * 0.7); gr.addColorStop(0, 'rgba(255,255,255,' + a + ')'); gr.addColorStop(0.7, 'rgba(150,220,255,' + a * 0.5 + ')'); gr.addColorStop(1, 'rgba(120,200,255,' + a + ')'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y - H * 0.45, W * 0.62, H * 0.62, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2.5; g.stroke(); g.restore(); }
    if ((st.stun > 0) && u.alive) { for (var i = 0; i < 3; i++) { var a2 = t * 6 + i * 2.09; star5(g, x + Math.cos(a2) * W * 0.32, y - H - 8 + Math.sin(a2) * 7, 7, '#ffd24a'); } }
    if (st.burn && u.alive) { for (var j = 0; j < 3; j++) { var fx = x + Math.sin(t * 9 + j * 2) * W * 0.25, fy = y - H * (0.3 + j * 0.2) - ((t * 60 + j * 20) % 20); flame(g, fx, fy, 7); } }
    if (st.fear && u.alive) { outlined(g, '!', x, y - H - 14, 26, '#fff', '#c03060'); }
    if (st.taunt && u.alive && u.kind === 'foe') { outlined(g, '!', x + 14, y - H - 10, 20, '#ffd24a', '#8a3a1a'); }
    if (st.slow && u.alive && !(st.freeze > 0)) { g.fillStyle = 'rgba(120,190,255,.7)'; for (var m = 0; m < 2; m++) { g.beginPath(); g.ellipse(x - 14 + m * 28, y - H * 0.2 + ((t * 30 + m * 9) % 14), 3, 5, 0, 0, 7); g.fill(); } }
    if (st.root > 0 && u.alive) { g.strokeStyle = '#4a9a3a'; g.lineWidth = 4; for (var n = 0; n < 3; n++) { g.beginPath(); g.moveTo(x - 18 + n * 18, y + 2); g.quadraticCurveTo(x - 24 + n * 18, y - 16, x - 12 + n * 18, y - 22); g.stroke(); } }
  }

  // ---------- 噩梦团子（卡通果冻 + 地区配饰）----------
  var FOE_COL = {
    pinecone: ['#e0a466', '#b8763e', '#8a5226'], maple: ['#ffb36a', '#ff8a3a', '#d8621f'], shroom: ['#fff4dc', '#f2dcb4', '#c8a878'],
    syrupking: ['#ffd27a', '#ffad3a', '#d8781a'], snowball: ['#ffffff', '#e6f3ff', '#a8c8e8'], icicle: ['#e2f6ff', '#a8dcff', '#6aaee0'],
    gust: ['#f0fdff', '#c8f0f6', '#88c8d4'], auroraqueen: ['#d6f0ff', '#8fc8ff', '#7a6ae0']
  };
  D.foe = function (g, u, x, y, scale, t) {
    var S = u.h * (scale || 1) * (u.grow ? 1.35 : 1), col = FOE_COL[u.id] || FOE_COL.maple, z = (u.z || 0) * (scale || 1);
    var bob = Math.sin(t * 4 + u.uid) * 0.04, sx = 1 + bob, sy = 1 - bob, rot = 0, dx = 0;
    if (u.moving) { var ph = (t * 8 + u.uid) % Math.PI; sy = 1 - Math.abs(Math.cos(ph)) * 0.12; sx = 1 + Math.abs(Math.cos(ph)) * 0.08; }
    if (u.anim) { var k = u.anim.t / u.anim.d; if (u.anim.n === 'bump') dx = Math.sin(k * Math.PI) * 18; if (u.anim.n === 'spin' || u.anim.n === 'roll') rot = k * Math.PI * 6; if (u.anim.n === 'puff') { sx += Math.sin(k * Math.PI) * 0.25; sy += Math.sin(k * Math.PI) * 0.2; } }
    if (!u.alive) { var dk = Math.min(1, (u.deadT || 0) / 0.35); sx *= 1 + dk * 0.6; sy *= 1 - dk * 0.8; g.globalAlpha = 1 - dk; if (dk >= 1) { g.globalAlpha = 1; return; } }
    g.save(); g.fillStyle = 'rgba(40,20,60,.2)'; g.beginPath(); g.ellipse(x, y, S * 0.42, S * 0.12, 0, 0, 7); g.fill(); g.restore();
    if (u.id === 'auroraqueen') { g.save(); g.translate(x, y - z); var cg = g.createLinearGradient(0, -S, 0, 0); cg.addColorStop(0, 'rgba(120,240,200,.7)'); cg.addColorStop(1, 'rgba(160,110,255,.6)'); g.fillStyle = cg; g.beginPath(); g.moveTo(-S * 0.42, -S * 0.75); g.quadraticCurveTo(-S * 0.75, -S * 0.1, -S * 0.6, 0); g.lineTo(S * 0.6, 0); g.quadraticCurveTo(S * 0.75, -S * 0.1, S * 0.42, -S * 0.75); g.closePath(); g.fill(); g.restore(); }
    g.save(); g.translate(x - dx * u.face, y - z); g.scale(sx * -u.face, sy); if (rot) { g.translate(0, -S * 0.4); g.rotate(rot); g.translate(0, S * 0.4); }
    var w = S * 0.5, h = S * 0.82;
    // 身体
    g.beginPath(); g.moveTo(-w, 0); g.bezierCurveTo(-w * 1.08, -h * 0.55, -w * 0.62, -h, 0, -h); g.bezierCurveTo(w * 0.62, -h, w * 1.08, -h * 0.55, w, 0); g.quadraticCurveTo(0, h * 0.1, -w, 0); g.closePath();
    var gr = g.createRadialGradient(-w * 0.3, -h * 0.7, S * 0.05, 0, -h * 0.4, S * 0.7); gr.addColorStop(0, col[0]); gr.addColorStop(0.55, col[1]); gr.addColorStop(1, col[2]);
    g.fillStyle = gr; if (u.id === 'syrupking') g.globalAlpha *= 0.94; g.fill(); g.lineWidth = Math.max(3, S * 0.035); g.strokeStyle = OUT; g.stroke(); g.globalAlpha = u.alive ? 1 : g.globalAlpha;
    g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(-w * 0.42, -h * 0.68, w * 0.18, h * 0.1, -0.6, 0, 7); g.fill();
    accessory(g, u.id, w, h, S, t, u);
    // 脸
    var ey = -h * 0.45, ex = w * 0.36, er = S * 0.075;
    g.fillStyle = OUT; g.beginPath(); g.ellipse(-ex, ey, er * 0.85, er * 1.15, 0, 0, 7); g.ellipse(ex, ey, er * 0.85, er * 1.15, 0, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(-ex + er * 0.3, ey - er * 0.4, er * 0.35, 0, 7); g.arc(ex + er * 0.3, ey - er * 0.4, er * 0.35, 0, 7); g.fill();
    if (u.boss || u.phase === 2) { g.strokeStyle = OUT; g.lineWidth = S * 0.025; g.beginPath(); g.moveTo(-ex - er * 1.3, ey - er * 2.1); g.lineTo(-ex + er * 1.1, ey - er * 1.4); g.moveTo(ex + er * 1.3, ey - er * 2.1); g.lineTo(ex - er * 1.1, ey - er * 1.4); g.stroke(); }
    g.fillStyle = 'rgba(255,120,160,.45)'; g.beginPath(); g.ellipse(-ex * 1.55, ey + er * 1.6, er * 1.1, er * 0.6, 0, 0, 7); g.ellipse(ex * 1.55, ey + er * 1.6, er * 1.1, er * 0.6, 0, 0, 7); g.fill();
    g.strokeStyle = OUT; g.lineWidth = Math.max(2, S * 0.022); g.beginPath(); if (u.st && u.st.stun > 0) { g.arc(0, ey + er * 2.2, er * 0.6, 0, 7); } else { g.moveTo(-er * 0.9, ey + er * 1.8); g.quadraticCurveTo(-er * 0.45, ey + er * 2.5, 0, ey + er * 1.8); g.quadraticCurveTo(er * 0.45, ey + er * 2.5, er * 0.9, ey + er * 1.8); } g.stroke();
    if (u.flash > 0) { g.globalAlpha = Math.min(0.55, u.flash * 5); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-w, 0); g.bezierCurveTo(-w * 1.08, -h * 0.55, -w * 0.62, -h, 0, -h); g.bezierCurveTo(w * 0.62, -h, w * 1.08, -h * 0.55, w, 0); g.closePath(); g.fill(); g.globalAlpha = 1; }
    if (u.st && u.st.freeze > 0) { g.fillStyle = 'rgba(170,225,255,.5)'; rr(g, -w * 1.15, -h * 1.12, w * 2.3, h * 1.16, 12); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); }
    g.restore();
    statusFx(g, u, x, y - z, S, S * 0.85, t);
    g.globalAlpha = 1;
  };
  function accessory(g, id, w, h, S, t, u) {
    g.lineWidth = Math.max(2.5, S * 0.03); g.strokeStyle = OUT;
    if (id === 'pinecone') { for (var r = 0; r < 3; r++) for (var i = -2 + r; i <= 2 - r; i++) { g.fillStyle = r % 2 ? '#8a5226' : '#a8683a'; g.beginPath(); g.ellipse(i * w * 0.26, -h * (0.86 + r * 0.1), w * 0.17, h * 0.09, 0, 0, 7); g.fill(); g.stroke(); } }
    if (id === 'maple' || id === 'syrupking') { var n = id === 'syrupking' ? 5 : 1; for (var j = 0; j < n; j++) { var a = n > 1 ? (j - 2) * 0.35 : 0.3; g.save(); g.translate(Math.sin(a) * w * 0.7, -h * 0.98 + Math.abs(a) * h * 0.18); g.rotate(a + Math.sin(t * 3) * 0.08); mapleLeaf(g, S * (n > 1 ? 0.13 : 0.2), n > 1 ? '#ffd24a' : '#e8402a'); g.restore(); } }
    if (id === 'syrupking') { g.fillStyle = 'rgba(216,120,26,.8)'; for (var d = 0; d < 4; d++) { var dx = (-0.6 + d * 0.4) * w, len = h * (0.08 + 0.06 * Math.sin(t * 2 + d)); g.beginPath(); g.moveTo(dx - 6, -2); g.lineTo(dx + 6, -2); g.lineTo(dx + 4, len); g.arc(dx, len, 4, 0, Math.PI); g.closePath(); g.fill(); } }
    if (id === 'shroom') { g.beginPath(); g.moveTo(-w * 1.25, -h * 0.62); g.bezierCurveTo(-w * 1.1, -h * 1.45, w * 1.1, -h * 1.45, w * 1.25, -h * 0.62); g.quadraticCurveTo(0, -h * 0.5, -w * 1.25, -h * 0.62); g.closePath(); g.fillStyle = '#e84a4a'; g.fill(); g.stroke(); g.fillStyle = '#fff'; [[-0.6, -1.0, 0.16], [0.1, -1.15, 0.2], [0.65, -0.92, 0.14], [-0.15, -0.82, 0.1]].forEach(function (p) { g.beginPath(); g.ellipse(p[0] * w, p[1] * h, p[2] * w, p[2] * w * 0.8, 0, 0, 7); g.fill(); }); }
    if (id === 'snowball') { g.fillStyle = '#e84a5a'; g.beginPath(); g.moveTo(-w * 0.8, -h * 0.2); g.quadraticCurveTo(0, -h * 0.05, w * 0.8, -h * 0.2); g.lineTo(w * 0.78, -h * 0.08); g.quadraticCurveTo(0, h * 0.06, -w * 0.78, -h * 0.08); g.closePath(); g.fill(); g.stroke(); g.beginPath(); rr(g, w * 0.3, -h * 0.14, w * 0.22, h * 0.32, 4); g.fill(); g.stroke(); }
    if (id === 'icicle' || id === 'auroraqueen') { var cnt = id === 'icicle' ? 3 : 5; for (var k = 0; k < cnt; k++) { var cx = (k - (cnt - 1) / 2) * w * 0.38, hh = h * (0.28 + (k === (cnt - 1) / 2 ? 0.22 : 0.08)); g.beginPath(); g.moveTo(cx - w * 0.13, -h * 0.95); g.lineTo(cx, -h * 0.95 - hh); g.lineTo(cx + w * 0.13, -h * 0.95); g.closePath(); var ig = g.createLinearGradient(0, -h - hh, 0, -h * 0.9); ig.addColorStop(0, id === 'auroraqueen' ? ['#9ff7d0', '#c8a8ff', '#ffd6f0'][k % 3] : '#ffffff'); ig.addColorStop(1, '#8fd0ff'); g.fillStyle = ig; g.fill(); g.stroke(); } }
    if (id === 'gust') { g.strokeStyle = 'rgba(90,160,180,.8)'; g.lineWidth = 3; for (var q = 0; q < 3; q++) { g.beginPath(); g.arc(-w * 0.2 + q * w * 0.25, -h * (0.95 + q * 0.06), w * 0.18, Math.PI * 0.2 + t * 4, Math.PI * 1.6 + t * 4); g.stroke(); } }
  }
  function mapleLeaf(g, r, c) { g.beginPath(); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, R = i % 2 ? r * 0.45 : r; g.lineTo(Math.cos(a) * R, Math.sin(a) * R); } g.closePath(); g.fillStyle = c; g.fill(); g.lineWidth = Math.max(0.8, Math.min(2, r * 0.14)); g.strokeStyle = r < 9 ? 'rgba(90,40,30,.55)' : OUT; g.stroke(); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, r * 0.9); g.stroke(); }
  D.mapleLeaf = mapleLeaf;

  // ---------- 血条 ----------
  D.bar = function (g, u, x, y, w) {
    if (!u.alive) return; var h = u.boss ? 0 : 7; if (!h) return;
    g.fillStyle = 'rgba(40,20,60,.75)'; rr(g, x - w / 2 - 2, y - 2, w + 4, h + 4, 5); g.fill();
    g.fillStyle = u.side === 'ally' ? '#6ee08a' : '#ff6a8a'; rr(g, x - w / 2, y, w * Math.max(0, u.hp / u.maxHp), h, 3); g.fill();
    if (u.st && u.st.shield && u.st.shield.v > 0) { g.fillStyle = 'rgba(200,235,255,.9)'; rr(g, x - w / 2, y, Math.min(w, w * u.st.shield.v / u.maxHp), 3, 2); g.fill(); }
    if (u.kind === 'plush') { g.fillStyle = 'rgba(40,20,60,.75)'; rr(g, x - w / 2 - 2, y + h + 3, w + 4, 6, 3); g.fill(); g.fillStyle = u.mana >= 100 ? '#ffd24a' : '#7ab8ff'; rr(g, x - w / 2, y + h + 4, w * u.mana / 100, 4, 2); g.fill(); }
    if (u.star >= 2) { for (var i = 0; i < u.star; i++) star5(g, x - (u.star - 1) * 8 + i * 16, y - 10, 7, '#ffd24a'); }
  };

  // ---------- 子弹 ----------
  D.proj = function (g, p, t) {
    var x = p.x, y = p.y - (p.z || 0), s = p.size || 1;
    if (p.drop) { var k = Math.min(1, p.t / p.d); y = p.y - p.z; if (p.type === 'bigBoneUp') { y = p.y - 300 * k; bone(g, x, y, 34, t * 10); return; } }
    g.save();
    switch (p.type) {
      case 'snowball': ball(g, x, y, 9 * s, '#ffffff', '#a8c8e8'); break;
      case 'icicle': g.translate(x, y); g.rotate(Math.atan2(p.vy, p.vx)); g.fillStyle = '#dff4ff'; g.strokeStyle = '#4a8ac8'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(26 * s, 0); g.lineTo(-12 * s, -8 * s); g.lineTo(-12 * s, 8 * s); g.closePath(); g.fill(); g.stroke(); trailDots(g, -22 * s, 0, '#bfe8ff'); break;
      case 'iceshard': g.translate(x, y); g.rotate(Math.atan2(p.vy, p.vx)); g.fillStyle = '#bfe8ff'; g.strokeStyle = '#3a6aa0'; g.lineWidth = 2; g.beginPath(); g.moveTo(16 * s, 0); g.lineTo(-8, -6 * s); g.lineTo(-8, 6 * s); g.closePath(); g.fill(); g.stroke(); break;
      case 'foxfire': for (var i = 0; i < 4; i++) flame(g, x - p.vx * 0.02 * i, y - p.vy * 0.02 * i, (16 - i * 3) * s); g.fillStyle = 'rgba(255,240,160,.9)'; g.beginPath(); g.arc(x, y, 6 * s, 0, 7); g.fill(); break;
      case 'soundring': g.strokeStyle = '#ffd24a'; g.lineWidth = 4; for (var j = 0; j < 2; j++) { g.beginPath(); g.ellipse(x - j * 8 * Math.sign(p.vx || 1), y, 6 + j * 6, 12 + j * 6, 0, -1, 1); g.stroke(); } break;
      case 'frisbee': g.translate(x, y); g.scale(1, 0.55); g.rotate(p.rot); g.fillStyle = '#ff7ab0'; g.strokeStyle = '#3b2a4a'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 14 * s, 0, 7); g.fill(); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 8 * s, 0.3, 2.2); g.stroke(); break;
      case 'wind': g.strokeStyle = 'rgba(200,245,255,.95)'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 14, t * 10, t * 10 + 4); g.stroke(); g.beginPath(); g.arc(x - 10, y + 4, 8, t * 10 + 2, t * 10 + 5); g.stroke(); break;
      case 'pinecone': g.translate(x, y); g.rotate(t * 8); g.fillStyle = '#a8683a'; g.strokeStyle = OUT; g.lineWidth = 2.5; g.beginPath(); g.ellipse(0, 0, 10, 14, 0, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-8, -3); g.lineTo(8, -3); g.moveTo(-8, 4); g.lineTo(8, 4); g.stroke(); break;
      case 'giantSnow': ball(g, x, y, 60 * s, '#ffffff', '#9cc4ea'); break;
      case 'bone': bone(g, x, y, 16 * s, p.t * 12); break;
      case 'bigicicle': g.translate(x, y); g.fillStyle = '#dff4ff'; g.strokeStyle = '#3a6aa0'; g.lineWidth = 3; g.beginPath(); g.moveTo(-12, -50); g.lineTo(12, -50); g.lineTo(0, 10); g.closePath(); g.fill(); g.stroke(); break;
    }
    g.restore();
  };
  function ball(g, x, y, r, c1, c2) { var gr = g.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.strokeStyle = OUT; g.lineWidth = Math.max(2, r * 0.08); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); }
  function bone(g, x, y, r, rot) { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = '#fff8e8'; g.strokeStyle = OUT; g.lineWidth = 3; g.beginPath(); rr(g, -r, -r * 0.22, r * 2, r * 0.44, r * 0.2); g.fill(); g.stroke(); [[-r, -1], [-r, 1], [r, -1], [r, 1]].forEach(function (p) { g.beginPath(); g.arc(p[0], p[1] * r * 0.25, r * 0.3, 0, 7); g.fill(); g.stroke(); }); g.restore(); }
  function trailDots(g, x, y, c) { g.fillStyle = c; for (var i = 1; i < 4; i++) { g.globalAlpha = 0.6 - i * 0.15; g.beginPath(); g.arc(x - i * 8, y, 4 - i * 0.8, 0, 7); g.fill(); } g.globalAlpha = 1; }
  function flame(g, x, y, r) { var gr = g.createRadialGradient(x, y + r * 0.3, 1, x, y, r); gr.addColorStop(0, 'rgba(255,250,200,.95)'); gr.addColorStop(0.45, 'rgba(255,170,60,.9)'); gr.addColorStop(1, 'rgba(255,80,40,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(x, y - r * 1.4); g.quadraticCurveTo(x + r, y - r * 0.2, x, y + r * 0.8); g.quadraticCurveTo(x - r, y - r * 0.2, x, y - r * 1.4); g.fill(); }
  D.flame = flame;

  // ---------- 区域（雨云、火旋风、竹林、孢子、糖浆、冰道、极光）----------
  D.zone = function (g, z, t, L) {   // L：'ground' 只画地上的圈，'top' 只画立起来的部分，不传 = 全画
    var GR = L !== 'top', TP = L !== 'ground';
    var k = z.t / z.dur, a = k < 0.1 ? k / 0.1 : k > 0.85 ? (1 - k) / 0.15 : 1;
    g.save(); g.globalAlpha = Math.max(0, a);
    switch (z.type) {
      case 'rain':
        if (GR) { g.fillStyle = 'rgba(140,200,255,.18)'; g.beginPath(); g.ellipse(z.x, z.y, z.r, z.r * 0.7, 0, 0, 7); g.fill(); }
        if (!TP) break;
        var cy = z.y - 230; g.globalAlpha = Math.max(0, a) * 0.72; cloud(g, z.x, cy, z.r * 0.5); g.globalAlpha = Math.max(0, a);
        var rb = ['#ff8a8a', '#ffc46a', '#fff07a', '#8ee08a', '#7ac0ff', '#b08aff'];
        g.lineWidth = 3; for (var i = 0; i < 18; i++) { var rx = z.x + ((i * 37 + t * 20) % (z.r * 1.6)) - z.r * 0.8, ry = cy + 20 + ((t * 420 + i * 53) % 190); g.strokeStyle = rb[i % 6]; g.beginPath(); g.moveTo(rx, ry); g.lineTo(rx - 3, ry + 12); g.stroke(); }
        break;
      case 'firewhirl':
        if (TP) for (var j = 0; j < 14; j++) { var an = t * 9 + j * 0.45, rr2 = z.r * (0.35 + 0.65 * ((j % 7) / 7)); flame(g, z.x + Math.cos(an) * rr2, z.y + Math.sin(an) * rr2 * 0.7 - 30 - (j % 3) * 14, 18); }
        if (GR) { g.strokeStyle = 'rgba(255,140,60,.55)'; g.lineWidth = 6; g.beginPath(); g.ellipse(z.x, z.y, z.r, z.r * 0.7, 0, t * 5, t * 5 + 4); g.stroke(); } break;
      case 'grove':
        if (GR) { g.fillStyle = 'rgba(120,200,90,.18)'; g.beginPath(); g.ellipse(z.x, z.y, z.r, z.r * 0.7, 0, 0, 7); g.fill(); }
        if (TP) for (var b = 0; b < 16; b++) { var ba = b / 16 * 6.283, bx = z.x + Math.cos(ba) * z.r, by = z.y + Math.sin(ba) * z.r * 0.7, bh = 70 + (b % 3) * 18; bamboo(g, bx, by, bh * Math.min(1, z.t * 4)); }
        break;
      case 'spores': if (TP) for (var s = 0; s < 12; s++) { var sa = s * 0.52 + t * 0.8, sr = z.r * ((s % 4) / 4 + 0.2); g.fillStyle = 'rgba(190,150,230,.35)'; g.beginPath(); g.arc(z.x + Math.cos(sa) * sr, z.y + Math.sin(sa) * sr * 0.7 - 20 - Math.sin(t * 2 + s) * 10, 16, 0, 7); g.fill(); } break;
      case 'syrup': if (!GR) break; var sg = g.createRadialGradient(z.x, z.y, 4, z.x, z.y, z.r); sg.addColorStop(0, 'rgba(255,190,80,.75)'); sg.addColorStop(1, 'rgba(216,120,26,.35)'); g.fillStyle = sg; g.beginPath(); g.ellipse(z.x, z.y, z.r, z.r * 0.62, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(z.x - z.r * 0.3, z.y - z.r * 0.15, z.r * 0.25, z.r * 0.08, 0, 0, 7); g.fill(); break;
      case 'icetrail': if (!GR) break; g.fillStyle = 'rgba(200,240,255,.6)'; g.beginPath(); g.ellipse(z.x, z.y, z.r, z.r * 0.5, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2; g.beginPath(); g.moveTo(z.x - z.r * 0.4, z.y - 3); g.lineTo(z.x + z.r * 0.3, z.y - 6); g.stroke(); break;
      case 'beam': if (!TP) break; var u = z.follow, dx = Math.cos(z.ang), dy = Math.sin(z.ang) * 0.7; var bg = g.createLinearGradient(u.x, u.y - 60, u.x + dx * z.len, u.y - 60 + dy * z.len); bg.addColorStop(0, 'rgba(160,255,210,.9)'); bg.addColorStop(0.5, 'rgba(180,140,255,.75)'); bg.addColorStop(1, 'rgba(255,170,230,.2)'); g.strokeStyle = bg; g.lineCap = 'round'; g.lineWidth = 46; g.beginPath(); g.moveTo(u.x, u.y - 60); g.lineTo(u.x + dx * z.len, u.y - 60 + dy * z.len); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 12; g.stroke(); break;
    }
    g.restore();
  };
  function cloud(g, x, y, r) { g.fillStyle = '#f4f8ff'; g.strokeStyle = '#8a9ac8'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - r * 0.05, y); g.arc(x - r * 0.5, y, r * 0.45, 0, 7); g.moveTo(x + r * 0.55, y - r * 0.25); g.arc(x, y - r * 0.25, r * 0.55, 0, 7); g.moveTo(x + r * 0.92, y); g.arc(x + r * 0.5, y, r * 0.42, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(x - r * 0.05, y); g.arc(x - r * 0.5, y, r * 0.45, 0, 7); g.moveTo(x + r * 0.55, y - r * 0.25); g.arc(x, y - r * 0.25, r * 0.55, 0, 7); g.moveTo(x + r * 0.92, y); g.arc(x + r * 0.5, y, r * 0.42, 0, 7); g.fill(); }
  function bamboo(g, x, y, h) { g.fillStyle = '#7cc45a'; g.strokeStyle = '#2f5a2a'; g.lineWidth = 3; rr(g, x - 7, y - h, 14, h, 5); g.fill(); g.stroke(); for (var i = 1; i < 3; i++) { g.beginPath(); g.moveTo(x - 7, y - h * i / 3); g.lineTo(x + 7, y - h * i / 3); g.stroke(); } g.fillStyle = '#9be07a'; g.beginPath(); g.ellipse(x + 10, y - h + 6, 10, 4, -0.5, 0, 7); g.fill(); }

  // ---------- 一次性特效 ----------
  D.fx = function (g, f, t, layer) {
    var k = Math.max(0, f.t / f.d); if (f.t < 0) return;
    g.save();
    switch (f.type) {
      case 'warn': if (layer !== 'ground') break; g.globalAlpha = 0.35 + 0.3 * Math.sin(f.t * 20); g.fillStyle = f.c; g.beginPath(); g.ellipse(f.x, f.y, f.r, f.r * 0.7, 0, 0, 7); g.fill(); g.globalAlpha = 0.9; g.strokeStyle = f.c; g.lineWidth = 3; g.stroke(); g.globalAlpha = 0.6; g.beginPath(); g.ellipse(f.x, f.y, f.r * k, f.r * 0.7 * k, 0, 0, 7); g.fill(); break;
      case 'icefloor': if (layer !== 'ground') break; g.globalAlpha = 0.6 * (1 - k); g.fillStyle = '#d8f2ff'; g.beginPath(); g.ellipse(f.x, f.y, f.r, f.r * 0.7, 0, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; for (var c = 0; c < 6; c++) { var a = c * 1.05; g.beginPath(); g.moveTo(f.x, f.y); g.lineTo(f.x + Math.cos(a) * f.r * 0.8, f.y + Math.sin(a) * f.r * 0.55); g.stroke(); } break;
      case 'ring': if (layer !== 'ground') break; g.globalAlpha = 1 - k; g.strokeStyle = f.c; g.lineWidth = f.w * (1 - k * 0.5) * (f.star >= 3 ? 1.6 : 1); g.beginPath(); g.ellipse(f.x, f.y, f.r * (0.3 + k * 0.7), f.r * 0.7 * (0.3 + k * 0.7), 0, 0, 7); g.stroke(); if (f.star >= 2) { g.globalAlpha = (1 - k) * 0.5; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.ellipse(f.x, f.y, f.r * (0.2 + k * 0.6), f.r * 0.7 * (0.2 + k * 0.6), 0, 0, 7); g.stroke(); } break;
      case 'cone': if (layer !== 'ground') break; g.globalAlpha = 0.5 * (1 - k); g.fillStyle = f.c; g.beginPath(); g.moveTo(f.x, f.y); g.ellipse(f.x, f.y, f.r * (0.4 + k * 0.6), f.r * 0.7 * (0.4 + k * 0.6), 0, f.ang - f.half, f.ang + f.half); g.closePath(); g.fill(); break;
      case 'aura': if (layer !== 'ground') break; g.globalAlpha = 1 - k; var R = 50 + k * 70; var ag = g.createRadialGradient(f.x, f.y, 4, f.x, f.y, R); ag.addColorStop(0, f.star >= 3 ? 'rgba(255,220,100,.8)' : 'rgba(180,210,255,.7)'); ag.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = ag; g.beginPath(); g.ellipse(f.x, f.y, R, R * 0.6, 0, 0, 7); g.fill(); if (f.star >= 3) { for (var s2 = 0; s2 < 6; s2++) star5(g, f.x + Math.cos(s2 + f.t * 4) * R, f.y - 40 + Math.sin(s2 + f.t * 4) * R * 0.4 - k * 60, 7, '#ffe08a'); } break;
      case 'swing': if (layer === 'ground') break; g.globalAlpha = 1 - k; g.strokeStyle = f.c; g.lineWidth = 10 * (1 - k); g.lineCap = 'round'; g.beginPath(); g.ellipse(f.x, f.y - 40, f.r * 0.7, f.r * 0.45, 0, f.ang - 1.2 + k * 0.6, f.ang + 0.6 + k * 0.6); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 4 * (1 - k); g.stroke(); break;
      case 'slash': if (layer === 'ground') break; g.globalAlpha = 1 - k; g.translate(f.x, f.y - 50); g.rotate(f.ang); g.strokeStyle = f.c; g.lineWidth = 14 * (1 - k); g.lineCap = 'round'; g.beginPath(); g.moveTo(-f.r, -f.r * 0.3); g.quadraticCurveTo(0, f.r * 0.25, f.r, -f.r * 0.3); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 5 * (1 - k); g.stroke(); break;
      case 'spark': if (layer === 'ground') break; g.globalAlpha = 1 - k; star5(g, f.x, f.y, f.s * (1 - k * 0.5), f.c); break;
      case 'blob': if (layer === 'ground') break; g.globalAlpha = 1 - k * k; g.fillStyle = f.c; g.beginPath(); g.arc(f.x, f.y, f.s * (1 - k * 0.4), 0, 7); g.fill(); break;
      case 'dust': if (layer === 'ground') break; g.globalAlpha = 0.7 * (1 - k); g.fillStyle = '#f4ead8'; g.beginPath(); g.arc(f.x, f.y - 10, f.s * (0.6 + k * 0.8), 0, 7); g.fill(); break;
      case 'snow': if (layer === 'ground') break; g.globalAlpha = 1 - k; g.fillStyle = '#fff'; g.strokeStyle = '#9cc4ea'; g.lineWidth = 1.5; g.beginPath(); g.arc(f.x, f.y, f.s, 0, 7); g.fill(); g.stroke(); break;
      case 'bubble': if (layer === 'ground') break; g.globalAlpha = 1 - k; g.strokeStyle = 'rgba(140,210,255,.95)'; g.fillStyle = 'rgba(220,245,255,.35)'; g.lineWidth = 2; g.beginPath(); g.arc(f.x, f.y - f.z, f.s, 0, 7); g.fill(); g.stroke(); break;
      case 'note': if (layer === 'ground') break; g.globalAlpha = 1 - k; outlined(g, '♪', f.x + Math.sin(f.t * 6) * 8, f.y - f.z, 26, f.c, '#3b2a4a'); break;
      case 'comic': if (layer === 'ground') break; var sc = (k < 0.15 ? k / 0.15 * 1.25 : 1.25 - Math.min(0.25, (k - 0.15))) * (f.k || 1); g.globalAlpha = k > 0.8 ? (1 - k) / 0.2 : 1; g.translate(f.x, f.y); g.rotate(-0.12); g.scale(sc, sc); burstShape(g, 0, 0, 70, 44, '#fff27a'); outlined(g, f.s, 0, 12, 34, '#ff5a7a', '#3b2a4a'); break;
      case 'ghost': if (layer === 'ground') break; var I = IMGS[f.id]; if (!I) break; g.globalAlpha = 0.5 * (1 - k); var H = f.h, W = I.bw * H / I.bh; g.translate(f.x, f.y); g.scale(f.face, 1); g.drawImage(I.white, I.bx, I.by, I.bw, I.bh, -W / 2, -H, W, H); g.globalCompositeOperation = 'source-atop'; break;
      case 'leaves': if (layer === 'ground') break; for (var l = 0; l < 5; l++) { var la = f.t * 12 + l * 1.25; g.save(); g.translate(f.x + Math.cos(la) * 36, f.y - 30 + Math.sin(la) * 18); g.rotate(la); mapleLeaf(g, 8, '#ff8a3a'); g.restore(); } break;
      case 'bamboo': if (layer === 'ground') break; var bk = f.t < 0.15 ? f.t / 0.15 : f.t > 0.45 ? Math.max(0, 1 - (f.t - 0.45) / 0.15) : 1; bamboo(g, f.x - 12, f.y, 90 * bk * (f.s || 1)); bamboo(g, f.x + 10, f.y + 4, 70 * bk * (f.s || 1)); break;
      case 'skname': if (layer === 'ground') break; g.globalAlpha = k > 0.75 ? (1 - k) / 0.25 : 1; var y = f.y - k * 20; var w = g.measureText ? 0 : 0; g.font = '700 22px ' + FONT; w = g.measureText(f.s).width + 28; g.fillStyle = f.star >= 3 ? 'rgba(255,214,90,.95)' : f.star >= 2 ? 'rgba(190,215,255,.95)' : 'rgba(255,255,255,.92)'; rr(g, f.x - w / 2, y - 18, w, 34, 17); g.fill(); g.strokeStyle = '#3b2a4a'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#3b2a4a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(f.s, f.x, y); break;
    }
    g.restore();
  };

  // 飘字
  D.text = function (g, tx) {
    var k = tx.t / tx.d, y = tx.y - k * 60 - (tx.kind === 'crit' ? Math.sin(Math.min(1, k * 3) * Math.PI) * 14 : 0), sz = 24, fill = '#fff', out = '#3b2a4a';
    if (tx.kind === 'crit') { sz = 34; fill = '#ffe14a'; out = '#a83a10'; }
    if (tx.kind === 'hurt') { fill = '#ff9ab0'; sz = 22; }
    if (tx.kind === 'heal') { fill = '#8af0a0'; out = '#1f6a3a'; }
    if (tx.kind === 'weak') { fill = '#ffb347'; sz = 18; }
    if (tx.kind === 'resist' || tx.kind === 'miss') { fill = '#d8d4e8'; sz = 18; }
    if (tx.kind === 'frozen') { fill = '#bfe8ff'; out = '#2a5a90'; sz = 18; }
    if (tx.kind === 'dmg' && tx.el && tx.el !== 'none') fill = mix(BW.ELEM_COLOR[tx.el]);
    var sc = k < 0.12 ? 0.6 + k / 0.12 * 0.6 : 1.2 - Math.min(0.2, (k - 0.12) * 1.5);
    g.save(); g.globalAlpha = k > 0.75 ? (1 - k) / 0.25 : 1; g.translate(tx.x, y); g.scale(sc, sc); outlined(g, tx.s, 0, 0, sz, fill, out); g.restore();
  };
  function mix(c) { return c === '#ffffff' ? '#fff' : c; }

  // ---------- 小工具 ----------
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function star5(g, x, y, r, c) { g.beginPath(); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, R = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); } g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = 'rgba(60,30,20,.55)'; g.lineWidth = 1.5; g.stroke(); }
  function outlined(g, s, x, y, sz, fill, out) { g.font = '700 ' + sz + 'px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = Math.max(4, sz * 0.22); g.strokeStyle = out; g.strokeText(s, x, y); g.fillStyle = fill; g.fillText(s, x, y); }
  function burstShape(g, x, y, w, h, c) { g.beginPath(); for (var i = 0; i < 16; i++) { var a = i / 16 * 6.283, R = i % 2 ? 0.72 : 1; g.lineTo(x + Math.cos(a) * w * R, y + Math.sin(a) * h * R); } g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = '#3b2a4a'; g.lineWidth = 4; g.stroke(); }
  D.rr = rr; D.star5 = star5; D.outlined = outlined; D.cloud = cloud; D.bamboo = bamboo; D.ball = ball;

  // ---------- 场景道具（开放世界和闯关背景都用）----------
  D.tree = function (g, x, y, s, kind, alpha) {
    var pal = kind === 'maple' ? ['#ffb35c', '#f07a3a', '#d8502a'] : kind === 'pine' ? ['#6ab88a', '#3f8a64', '#2a6448'] : kind === 'sakura' ? ['#ffd6e6', '#ffaecb', '#f08ab0'] : ['#9be07a', '#5fb85a', '#3f9048'];
    g.save(); g.globalAlpha = alpha == null ? 1 : alpha;
    g.fillStyle = 'rgba(40,30,60,.18)'; g.beginPath(); g.ellipse(x, y, 46 * s, 14 * s, 0, 0, 7); g.fill();
    g.fillStyle = '#8a5a3a'; g.strokeStyle = OUT; g.lineWidth = 3; rr(g, x - 10 * s, y - 60 * s, 20 * s, 62 * s, 6 * s); g.fill(); g.stroke();
    if (kind === 'pine') {
      for (var i = 0; i < 3; i++) { var w = (62 - i * 14) * s, ty = y - (50 + i * 42) * s; g.beginPath(); g.moveTo(x - w, ty); g.lineTo(x, ty - 70 * s); g.lineTo(x + w, ty); g.closePath(); g.fillStyle = pal[1]; g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x - w * 0.45, ty - 38 * s); g.lineTo(x, ty - 70 * s); g.lineTo(x + w * 0.45, ty - 38 * s); g.quadraticCurveTo(x, ty - 30 * s, x - w * 0.45, ty - 38 * s); g.fill(); }
    } else {
      var blobs = [[-34, -92, 38], [30, -96, 36], [0, -130, 44], [-14, -84, 32], [20, -78, 30]];
      g.fillStyle = pal[2]; g.beginPath(); blobs.forEach(function (b) { g.moveTo(x + b[0] * s + b[2] * s, y + b[1] * s); g.arc(x + b[0] * s, y + b[1] * s, b[2] * s, 0, 7); }); g.fill(); g.stroke();
      g.fillStyle = pal[2]; g.beginPath(); blobs.forEach(function (b) { g.moveTo(x + b[0] * s + b[2] * s, y + b[1] * s); g.arc(x + b[0] * s, y + b[1] * s, b[2] * s, 0, 7); }); g.fill();
      g.fillStyle = pal[1]; g.beginPath(); blobs.forEach(function (b) { g.moveTo(x + b[0] * s + b[2] * s * 0.8, y + (b[1] - 6) * s); g.arc(x + (b[0] - 3) * s, y + (b[1] - 6) * s, b[2] * s * 0.8, 0, 7); }); g.fill();
      g.fillStyle = pal[0]; g.beginPath(); [[-20, -136, 16], [-40, -100, 12], [12, -112, 13]].forEach(function (b) { g.moveTo(x + b[0] * s + b[2] * s, y + b[1] * s); g.arc(x + b[0] * s, y + b[1] * s, b[2] * s, 0, 7); }); g.fill();
      if (kind === 'maple') { g.save(); g.translate(x + 26 * s, y - 120 * s); g.rotate(0.4); mapleLeaf(g, 8 * s, '#ffd24a'); g.restore(); }
    }
    g.restore();
  };
  D.bush = function (g, x, y, s, berries) { g.fillStyle = 'rgba(40,30,60,.15)'; g.beginPath(); g.ellipse(x, y, 34 * s, 10 * s, 0, 0, 7); g.fill(); g.fillStyle = '#5fb85a'; g.strokeStyle = OUT; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 18 * s + 20 * s, y - 16 * s); g.arc(x - 18 * s, y - 16 * s, 20 * s, 0, 7); g.moveTo(x + 16 * s + 22 * s, y - 18 * s); g.arc(x + 16 * s, y - 18 * s, 22 * s, 0, 7); g.moveTo(x + 22 * s, y - 30 * s); g.arc(x, y - 30 * s, 22 * s, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(x - 18 * s + 20 * s, y - 16 * s); g.arc(x - 18 * s, y - 16 * s, 20 * s, 0, 7); g.moveTo(x + 16 * s + 22 * s, y - 18 * s); g.arc(x + 16 * s, y - 18 * s, 22 * s, 0, 7); g.moveTo(x + 22 * s, y - 30 * s); g.arc(x, y - 30 * s, 22 * s, 0, 7); g.fill(); g.fillStyle = '#8ad870'; g.beginPath(); g.arc(x - 6 * s, y - 38 * s, 9 * s, 0, 7); g.fill(); if (berries) { [[-14, -22], [10, -30], [18, -12], [-2, -16]].forEach(function (p) { g.fillStyle = '#ffd24a'; star5(g, x + p[0] * s, y + p[1] * s, 7 * s, '#ffe14a'); }); } };
  D.rock = function (g, x, y, s) { g.fillStyle = 'rgba(40,30,60,.15)'; g.beginPath(); g.ellipse(x, y, 30 * s, 9 * s, 0, 0, 7); g.fill(); g.fillStyle = '#b8b0c8'; g.strokeStyle = OUT; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 30 * s, y); g.quadraticCurveTo(x - 32 * s, y - 30 * s, x - 6 * s, y - 36 * s); g.quadraticCurveTo(x + 26 * s, y - 34 * s, x + 30 * s, y); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#d8d2e4'; g.beginPath(); g.ellipse(x - 10 * s, y - 24 * s, 10 * s, 5 * s, -0.4, 0, 7); g.fill(); };
  D.flower = function (g, x, y, c) { g.fillStyle = c; for (var i = 0; i < 5; i++) { var a = i * 1.256; g.beginPath(); g.arc(x + Math.cos(a) * 5, y + Math.sin(a) * 4, 4, 0, 7); g.fill(); } g.fillStyle = '#fff3a0'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); };
  D.house = function (g, x, y, s, roof) {
    g.save(); g.translate(x, y); g.scale(s, s);
    g.fillStyle = 'rgba(40,30,60,.18)'; g.beginPath(); g.ellipse(0, 4, 120, 22, 0, 0, 7); g.fill();
    g.strokeStyle = OUT; g.lineWidth = 4; g.fillStyle = '#fff3df'; rr(g, -90, -120, 180, 122, 10); g.fill(); g.stroke();
    g.fillStyle = '#f2dcc0'; g.fillRect(-88, -30, 176, 30);
    g.fillStyle = '#a8704a'; rr(g, -22, -70, 44, 72, 18); g.fill(); g.stroke(); g.fillStyle = '#ffd24a'; g.beginPath(); g.arc(12, -34, 4, 0, 7); g.fill();
    [[-62, -86], [62, -86]].forEach(function (w) { g.fillStyle = '#bfe6ff'; rr(g, w[0] - 18, w[1] - 16, 36, 32, 6); g.fill(); g.stroke(); g.beginPath(); g.moveTo(w[0], w[1] - 16); g.lineTo(w[0], w[1] + 16); g.moveTo(w[0] - 18, w[1]); g.lineTo(w[0] + 18, w[1]); g.stroke(); g.fillStyle = '#ff9ab0'; rr(g, w[0] - 20, w[1] + 16, 40, 8, 3); g.fill(); g.stroke(); });
    g.fillStyle = roof; g.beginPath(); g.moveTo(-112, -112); g.lineTo(0, -196); g.lineTo(112, -112); g.quadraticCurveTo(0, -98, -112, -112); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 5; g.beginPath(); g.moveTo(-70, -128); g.lineTo(0, -180); g.stroke();
    g.strokeStyle = OUT; g.lineWidth = 4; g.fillStyle = '#c8b8d8'; rr(g, 50, -190, 24, 46, 4); g.fill(); g.stroke();
    g.restore();
  };
  D.chest = function (g, x, y, big, open, t) {
    var s = big ? 1.3 : 1; g.save(); g.translate(x, y); g.scale(s, s);
    g.fillStyle = 'rgba(40,30,60,.18)'; g.beginPath(); g.ellipse(0, 2, 34, 9, 0, 0, 7); g.fill();
    if (!open) { var glow = 0.4 + 0.3 * Math.sin(t * 3); var gg = g.createRadialGradient(0, -24, 4, 0, -24, 60); gg.addColorStop(0, big ? 'rgba(220,170,255,' + glow + ')' : 'rgba(255,230,140,' + glow + ')'); gg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gg; g.beginPath(); g.arc(0, -24, 60, 0, 7); g.fill(); }
    g.strokeStyle = OUT; g.lineWidth = 3.5; g.fillStyle = big ? '#8a6ae0' : '#c8844a'; rr(g, -30, -36, 60, 36, 6); g.fill(); g.stroke();
    g.fillStyle = big ? '#b8a0ff' : '#e0a060';
    if (open) { g.beginPath(); g.moveTo(-30, -36); g.lineTo(-26, -62); g.lineTo(26, -62); g.lineTo(30, -36); g.closePath(); g.fill(); g.stroke(); }
    else { g.beginPath(); g.moveTo(-32, -34); g.quadraticCurveTo(0, -66, 32, -34); g.closePath(); g.fill(); g.stroke(); }
    g.fillStyle = '#ffd24a'; rr(g, -6, -40, 12, 14, 3); g.fill(); g.stroke();
    g.restore();
  };
  D.lantern = function (g, x, y, lit, t) {
    g.save(); g.translate(x, y);
    g.fillStyle = 'rgba(40,30,60,.18)'; g.beginPath(); g.ellipse(0, 2, 20, 6, 0, 0, 7); g.fill();
    g.strokeStyle = OUT; g.lineWidth = 3; g.fillStyle = '#7a6a8a'; rr(g, -4, -70, 8, 70, 3); g.fill(); g.stroke();
    if (lit) { var gg = g.createRadialGradient(0, -86, 4, 0, -86, 70); gg.addColorStop(0, 'rgba(255,220,120,.7)'); gg.addColorStop(1, 'rgba(255,200,100,0)'); g.fillStyle = gg; g.beginPath(); g.arc(0, -86, 70, 0, 7); g.fill(); }
    g.fillStyle = lit ? '#ffcf5a' : '#e8d8c0'; rr(g, -16, -104, 32, 36, 8); g.fill(); g.stroke();
    if (lit) flame(g, 0, -84 + Math.sin(t * 10) * 1.5, 9);
    g.fillStyle = '#e8584a'; rr(g, -18, -110, 36, 8, 3); g.fill(); g.stroke();
    g.restore();
  };
  D.bramble = function (g, x, y, burn, t) {
    g.save(); g.translate(x, y); var a = burn ? Math.max(0, 1 - burn) : 1; g.globalAlpha = a;
    g.strokeStyle = '#5a3a5a'; g.lineWidth = 7; g.lineCap = 'round';
    for (var i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-50 + i * 20, 0); g.bezierCurveTo(-70 + i * 22, -40, -20 + i * 16, -60, -40 + i * 20, -90 + (i % 2) * 14); g.stroke(); }
    g.fillStyle = '#7a4a7a'; for (var j = 0; j < 12; j++) { var px = -50 + (j * 37) % 100, py = -10 - (j * 23) % 80; g.beginPath(); g.moveTo(px, py); g.lineTo(px + 6, py - 10); g.lineTo(px + 10, py); g.closePath(); g.fill(); }
    g.fillStyle = '#6cb04a'; for (var k = 0; k < 6; k++) { g.beginPath(); g.ellipse(-40 + k * 16, -30 - (k % 3) * 20, 9, 5, k, 0, 7); g.fill(); }
    if (burn) { for (var f = 0; f < 8; f++) flame(g, -50 + f * 14, -20 - (f % 3) * 24 - burn * 20, 18); }
    g.restore();
  };
  D.waystone = function (g, x, y, on, t) {
    g.save(); g.translate(x, y);
    g.fillStyle = 'rgba(40,30,60,.2)'; g.beginPath(); g.ellipse(0, 2, 34, 10, 0, 0, 7); g.fill();
    g.strokeStyle = OUT; g.lineWidth = 3.5; g.fillStyle = '#c8c0d8'; g.beginPath(); g.moveTo(-26, 0); g.lineTo(-18, -70); g.lineTo(0, -92); g.lineTo(18, -70); g.lineTo(26, 0); g.closePath(); g.fill(); g.stroke();
    var c = on ? 'rgba(130,220,255,' + (0.7 + 0.3 * Math.sin(t * 4)) + ')' : 'rgba(150,140,170,.9)';
    g.fillStyle = c; g.beginPath(); g.moveTo(0, -70); g.lineTo(10, -50); g.lineTo(0, -30); g.lineTo(-10, -50); g.closePath(); g.fill(); g.stroke();
    if (on) { var gg = g.createRadialGradient(0, -50, 4, 0, -50, 80); gg.addColorStop(0, 'rgba(140,220,255,.5)'); gg.addColorStop(1, 'rgba(140,220,255,0)'); g.fillStyle = gg; g.beginPath(); g.arc(0, -50, 80, 0, 7); g.fill(); for (var i = 0; i < 4; i++) star5(g, Math.cos(t * 2 + i * 1.57) * 34, -60 + Math.sin(t * 2 + i * 1.57) * 10 - 10, 4, '#dff6ff'); }
    g.restore();
  };
  D.starPick = function (g, x, y, t) { var b = Math.sin(t * 5) * 5; g.fillStyle = 'rgba(40,30,60,.15)'; g.beginPath(); g.ellipse(x, y, 12, 4, 0, 0, 7); g.fill(); var gg = g.createRadialGradient(x, y - 22 + b, 2, x, y - 22 + b, 26); gg.addColorStop(0, 'rgba(255,240,150,.8)'); gg.addColorStop(1, 'rgba(255,240,150,0)'); g.fillStyle = gg; g.beginPath(); g.arc(x, y - 22 + b, 26, 0, 7); g.fill(); star5(g, x, y - 22 + b, 13, '#ffe14a'); };
  D.fence = function (g, x0, y, x1) { g.strokeStyle = OUT; g.lineWidth = 3; g.fillStyle = '#f4e0c0'; for (var x = x0; x <= x1; x += 34) { rr(g, x - 6, y - 40, 12, 42, 4); g.fill(); g.stroke(); } g.fillStyle = '#e8cfa8'; rr(g, x0 - 6, y - 32, x1 - x0 + 12, 8, 3); g.fill(); g.stroke(); rr(g, x0 - 6, y - 16, x1 - x0 + 12, 8, 3); g.fill(); g.stroke(); };
  D.fountain = function (g, x, y, t) { g.save(); g.translate(x, y); g.fillStyle = 'rgba(40,30,60,.15)'; g.beginPath(); g.ellipse(0, 6, 110, 30, 0, 0, 7); g.fill(); g.strokeStyle = OUT; g.lineWidth = 4; g.fillStyle = '#d8d0e8'; g.beginPath(); g.ellipse(0, -6, 100, 34, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#7ad0ff'; g.beginPath(); g.ellipse(0, -10, 84, 24, 0, 0, 7); g.fill(); g.fillStyle = '#d8d0e8'; rr(g, -12, -70, 24, 62, 6); g.fill(); g.stroke(); g.beginPath(); g.ellipse(0, -70, 34, 10, 0, 0, 7); g.fill(); g.stroke(); g.strokeStyle = 'rgba(160,225,255,.9)'; g.lineWidth = 4; for (var i = -1; i <= 1; i += 2) { g.beginPath(); g.moveTo(0, -76); g.quadraticCurveTo(i * 40, -110 - Math.sin(t * 6) * 4, i * 56, -20); g.stroke(); } g.fillStyle = 'rgba(255,255,255,.7)'; for (var j = 0; j < 4; j++) { g.beginPath(); g.arc(-50 + j * 33, -10 + Math.sin(t * 3 + j) * 2, 3, 0, 7); g.fill(); } g.restore(); };

  // ---------- 闯关背景（按地区画，Boss 关加点料）----------
  var BG = {};
  D.arenaBg = function (rid, boss, W, H) {
    var key = rid + (boss ? 'b' : '') + W; if (BG[key]) return BG[key];
    var c = document.createElement('canvas'); c.width = W; c.height = H; var g = c.getContext('2d');
    if (rid === 'snow') {
      var sk = g.createLinearGradient(0, 0, 0, H * 0.5); sk.addColorStop(0, boss ? '#1a1a5a' : '#2a3a8a'); sk.addColorStop(1, boss ? '#5a5ab0' : '#8aaee8'); g.fillStyle = sk; g.fillRect(0, 0, W, H);
      for (var i = 0; i < 60; i++) { g.fillStyle = 'rgba(255,255,255,' + (0.4 + Math.random() * 0.6) + ')'; g.beginPath(); g.arc(Math.random() * W, Math.random() * H * 0.35, Math.random() * 1.8 + 0.5, 0, 7); g.fill(); }
      for (var a = 0; a < 3; a++) { var ag = g.createLinearGradient(0, 40, 0, 220); ag.addColorStop(0, 'rgba(120,255,200,0)'); ag.addColorStop(0.5, ['rgba(120,255,200,.35)', 'rgba(170,140,255,.3)', 'rgba(255,160,220,.22)'][a]); ag.addColorStop(1, 'rgba(120,255,200,0)'); g.fillStyle = ag; g.beginPath(); g.moveTo(0, 90 + a * 30); for (var x = 0; x <= W; x += 40) g.lineTo(x, 70 + a * 30 + Math.sin(x / 140 + a) * 40); for (var x2 = W; x2 >= 0; x2 -= 40) g.lineTo(x2, 170 + a * 30 + Math.sin(x2 / 140 + a) * 40); g.closePath(); g.fill(); }
      mount(g, W, H * 0.42, '#e8f2ff', '#a8c0e8', 6, 160); mount(g, W, H * 0.47, '#f4f8ff', '#bcd0f0', 9, 100);
      for (var p = 0; p < 9; p++) D.tree(g, 40 + p * 150 + (p % 2) * 40, H * 0.5 + (p % 3) * 6, 0.7, 'pine');
      var gr = g.createLinearGradient(0, H * 0.45, 0, H); gr.addColorStop(0, '#eaf4ff'); gr.addColorStop(1, '#cfe2f8'); g.fillStyle = gr; g.fillRect(0, H * 0.48, W, H);
      if (boss) { g.fillStyle = 'rgba(170,220,255,.55)'; g.beginPath(); g.ellipse(W / 2, H * 0.74, W * 0.44, H * 0.2, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 3; for (var l = 0; l < 10; l++) { g.beginPath(); g.moveTo(W / 2 + (Math.random() - 0.5) * W * 0.6, H * 0.74 + (Math.random() - 0.5) * H * 0.2); g.lineTo(W / 2 + (Math.random() - 0.5) * W * 0.6, H * 0.74 + (Math.random() - 0.5) * H * 0.2); g.stroke(); } }
      for (var s = 0; s < 40; s++) { g.fillStyle = 'rgba(160,190,230,.35)'; g.beginPath(); g.ellipse(Math.random() * W, H * 0.5 + Math.random() * H * 0.5, 20 + Math.random() * 40, 5 + Math.random() * 6, 0, 0, 7); g.fill(); }
      for (var q = 0; q < 6; q++) D.rock(g, Math.random() * W, H * 0.92 + Math.random() * 30, 0.9);
    } else {
      var sk2 = g.createLinearGradient(0, 0, 0, H * 0.5); sk2.addColorStop(0, boss ? '#ff9a6a' : '#ffc7a0'); sk2.addColorStop(1, boss ? '#ffd8a0' : '#fff0d8'); g.fillStyle = sk2; g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(255,240,200,.9)'; g.beginPath(); g.arc(W * 0.8, H * 0.14, 46, 0, 7); g.fill();
      D.cloud(g, W * 0.2, H * 0.12, 70); D.cloud(g, W * 0.55, H * 0.2, 50);
      mount(g, W, H * 0.4, '#f0b48a', '#e09a70', 5, 120); mount(g, W, H * 0.46, '#e8a070', '#c87a50', 8, 80);
      for (var t2 = 0; t2 < 10; t2++) D.tree(g, 20 + t2 * 135 + (t2 % 2) * 50, H * 0.5 + (t2 % 3) * 8, 0.85, 'maple');
      var gr2 = g.createLinearGradient(0, H * 0.48, 0, H); gr2.addColorStop(0, '#a8d878'); gr2.addColorStop(1, '#88c060'); g.fillStyle = gr2; g.fillRect(0, H * 0.5, W, H);
      for (var b = 0; b < 50; b++) { g.fillStyle = 'rgba(120,180,80,.45)'; g.beginPath(); g.ellipse(Math.random() * W, H * 0.52 + Math.random() * H * 0.48, 20 + Math.random() * 40, 5 + Math.random() * 6, 0, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(240,215,160,.55)'; g.beginPath(); g.ellipse(W / 2, H * 0.76, W * 0.46, H * 0.18, 0, 0, 7); g.fill();
      for (var lf = 0; lf < 30; lf++) { g.save(); g.translate(Math.random() * W, H * 0.52 + Math.random() * H * 0.46); g.rotate(Math.random() * 6); mapleLeaf(g, 6 + Math.random() * 4, ['#ff8a3a', '#e8402a', '#ffc24a'][lf % 3]); g.restore(); }
      for (var f2 = 0; f2 < 30; f2++) D.flower(g, Math.random() * W, H * 0.55 + Math.random() * H * 0.43, ['#ff9ab0', '#fff', '#ffd24a', '#c8a0ff'][f2 % 4]);
      if (boss) { g.fillStyle = 'rgba(255,170,60,.35)'; for (var sp = 0; sp < 5; sp++) { g.beginPath(); g.ellipse(Math.random() * W, H * 0.6 + Math.random() * H * 0.35, 60, 18, 0, 0, 7); g.fill(); } }
      for (var bu = 0; bu < 5; bu++) D.bush(g, bu * 300 + 60, H - 6, 1.1, false);
    }
    BG[key] = c; return c;
  };
  function mount(g, W, base, c1, c2, n, hgt) { g.strokeStyle = 'rgba(59,42,74,.35)'; g.lineWidth = 3; g.fillStyle = c1; g.beginPath(); g.moveTo(0, base + 40); for (var i = 0; i <= n; i++) { var x = i * W / n, h = hgt * (0.6 + ((i * 37) % 10) / 20); g.lineTo(x - W / n / 2, base - h); g.lineTo(x, base); } g.lineTo(W, base + 40); g.closePath(); g.fill(); g.stroke(); g.fillStyle = c2; for (var j = 0; j <= n; j++) { var x2 = j * W / n, h2 = hgt * (0.6 + ((j * 37) % 10) / 20); g.beginPath(); g.moveTo(x2 - W / n / 2, base - h2); g.lineTo(x2, base); g.lineTo(x2 - W / n / 4, base); g.closePath(); g.fill(); } }
})();
