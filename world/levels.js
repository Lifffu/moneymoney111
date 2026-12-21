/* 布兜兜世界：闯关（世界地图 → 地区关卡路线 → 战斗场） */
(function () {
  var BW = window.BW, D = BW.draw, W = BW.W, H = BW.H, t = function (k, v) { return BW.t(k, v); };
  var OUT = '#3b2a4a';

  // ---------- 通用：画一场战斗（闯关和开放世界共用）----------
  BW.drawCombat = function (g, C, extras, sc, time, noText) {
    sc = sc || 1;
    C.zones.forEach(function (z) { if (z.type !== 'beam') D.zone(g, z, time); });
    C.fxs.forEach(function (f) { D.fx(g, f, time, 'ground'); });
    var list = [];
    C.ents.forEach(function (u) { if (u.hidden) return; if (!u.alive && u.kind === 'foe' && (u.deadT || 0) > 0.4) return; list.push({ y: u.y, u: u }); });
    (extras || []).forEach(function (e) { list.push(e); });
    list.sort(function (a, b) { return a.y - b.y; });
    list.forEach(function (it) {
      if (it.draw) { it.draw(g); return; }
      var u = it.u;
      if (u.kind === 'plush') D.plush(g, u, u.x, u.y, sc, time); else D.foe(g, u, u.x, u.y, sc, time);
    });
    C.zones.forEach(function (z) { if (z.type === 'beam') D.zone(g, z, time); });
    C.projs.forEach(function (p) { if (p.drop && !p.cosmetic && p.type !== 'bigBoneUp') { g.fillStyle = 'rgba(40,20,60,.25)'; g.beginPath(); g.ellipse(p.x, p.y, 26 * (p.size || 1) * (1 - p.z / 600), 9 * (p.size || 1), 0, 0, 7); g.fill(); } D.proj(g, p, time); });
    C.fxs.forEach(function (f) { D.fx(g, f, time, 'top'); });
    C.ents.forEach(function (u) { if (u.hidden || !u.alive || u.boss) return; var hh = u.h * sc * (u.grow ? 1.35 : 1); D.bar(g, u, u.x, u.y - hh - 18 - (u.z || 0), u.kind === 'plush' ? 64 : 52); });
    if (!noText) C.texts.forEach(function (x) { D.text(g, x); });
  };
  BW.portrait = function (g, id, x, y, r, ring, dim) {
    var I = D.plushImg(id); g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = ring || '#fff3df'; g.fill(); g.clip();
    if (I) { var s = r * 2.3 / Math.max(I.bw, I.bh); g.drawImage(I.c, I.bx, I.by, I.bw, I.bh, x - I.bw * s / 2, y - I.bh * s * 0.42, I.bw * s, I.bh * s); }
    if (dim) { g.fillStyle = 'rgba(40,30,60,.55)'; g.fillRect(x - r, y - r, r * 2, r * 2); }
    g.restore(); g.lineWidth = 4; g.strokeStyle = OUT; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
  };

  // ======================================================================
  // 世界地图 + 地区路线
  // ======================================================================
  var M = BW.scenes.map = {}, view = 'world', rid = 'forest', scrollY = 0, scrollV = 0, drag = null, hover = null, mapCache = null;
  var ICON = {
    forest: function (g, x, y) { D.tree(g, x - 26, y + 6, 0.42, 'maple'); D.tree(g, x + 22, y + 10, 0.36, 'maple'); },
    snow: function (g, x, y) { D.tree(g, x - 24, y + 8, 0.4, 'pine'); D.tree(g, x + 18, y + 6, 0.34, 'pine'); },
    windmill: function (g, x, y, k) { g.strokeStyle = OUT; g.lineWidth = 3; g.fillStyle = '#fff3df'; g.beginPath(); g.moveTo(x - 12, y + 10); g.lineTo(x - 6, y - 30); g.lineTo(x + 6, y - 30); g.lineTo(x + 12, y + 10); g.closePath(); g.fill(); g.stroke(); g.save(); g.translate(x, y - 30); g.rotate(k * 0.8); for (var i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.fillStyle = '#ff9ab0'; g.fillRect(-4, 0, 8, 26); g.strokeRect(-4, 0, 8, 26); } g.restore(); },
    desert: function (g, x, y) { g.strokeStyle = OUT; g.lineWidth = 3; g.fillStyle = '#f4c86a'; g.beginPath(); g.moveTo(x - 34, y + 10); g.lineTo(x - 4, y - 30); g.lineTo(x + 26, y + 10); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#e0a84a'; g.beginPath(); g.moveTo(x - 4, y - 30); g.lineTo(x + 26, y + 10); g.lineTo(x + 6, y + 10); g.closePath(); g.fill(); },
    savanna: function (g, x, y) { g.strokeStyle = OUT; g.lineWidth = 3; g.fillStyle = '#8a5a3a'; g.fillRect(x - 3, y - 20, 6, 30); g.strokeRect(x - 3, y - 20, 6, 30); g.fillStyle = '#8ac04a'; g.beginPath(); g.ellipse(x, y - 24, 32, 10, 0, 0, 7); g.fill(); g.stroke(); },
    bamboo: function (g, x, y) { D.bamboo(g, x - 14, y + 10, 48); D.bamboo(g, x + 2, y + 12, 60); D.bamboo(g, x + 18, y + 8, 40); },
    sakura: function (g, x, y) { D.tree(g, x, y + 8, 0.42, 'sakura'); },
    rain: function (g, x, y) { D.tree(g, x - 14, y + 8, 0.38, 'oak'); D.tree(g, x + 18, y + 10, 0.32, 'oak'); },
    coral: function (g, x, y) { g.strokeStyle = '#ff7a8a'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y + 10); g.lineTo(x, y - 18); g.moveTo(x, y - 4); g.lineTo(x - 14, y - 20); g.moveTo(x, y - 8); g.lineTo(x + 14, y - 26); g.stroke(); },
    glacier: function (g, x, y) { g.strokeStyle = OUT; g.lineWidth = 3; g.fillStyle = '#dff4ff'; g.beginPath(); g.moveTo(x - 30, y + 10); g.lineTo(x - 12, y - 26); g.lineTo(x, y - 10); g.lineTo(x + 12, y - 30); g.lineTo(x + 30, y + 10); g.closePath(); g.fill(); g.stroke(); }
  };
  var LAND = { forest: '#a8d878', snow: '#eef6ff', windmill: '#c8e88a', desert: '#f8dc9a', savanna: '#e0d07a', bamboo: '#98d08a', sakura: '#ffe0ea', rain: '#78c07a', coral: '#ffe6c8', glacier: '#e6f2ff' };
  function rpos(r) { return { x: 70 + r.x * (W - 140), y: 110 + r.y * (H - 190) }; }
  function opened(r) { if (!r.open) return false; if (!r.need) return true; return (BW.S.prog[r.need] || 0) >= 10; }

  function buildMap() {
    var c = document.createElement('canvas'), k = BW.pixelK; c.width = W * k; c.height = H * k; var g = c.getContext('2d'); g.scale(k, k);
    var sea = g.createLinearGradient(0, 0, 0, H); sea.addColorStop(0, '#8fd8f0'); sea.addColorStop(1, '#5ab4e0'); g.fillStyle = sea; g.fillRect(0, 0, W, H);
    var rs = 12345; function rr() { rs = (rs * 16807) % 2147483647; return rs / 2147483647; }
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; for (var i = 0; i < 60; i++) { var x = rr() * W, y = rr() * H; g.beginPath(); g.arc(x, y, 10, Math.PI * 1.1, Math.PI * 1.9); g.arc(x + 20, y, 10, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
    // 大陆：几块软软的陆地，每个地区一块颜色
    var blobs = [[0.27, 0.42, 0.24, 0.34], [0.6, 0.42, 0.22, 0.4], [0.82, 0.38, 0.14, 0.22], [0.86, 0.72, 0.1, 0.12], [0.55, 0.92, 0.18, 0.1], [0.42, 0.14, 0.14, 0.12]];
    function blobPath(b, grow) { var cx = 70 + b[0] * (W - 140), cy = 110 + b[1] * (H - 190), rx = b[2] * W + grow, ry = b[3] * H * 0.75 + grow; g.beginPath(); for (var a = 0; a <= 6.3; a += 0.25) { var wob = 1 + 0.08 * Math.sin(a * 3 + b[0] * 10) + 0.05 * Math.sin(a * 7 + b[1] * 20); g.lineTo(cx + Math.cos(a) * rx * wob, cy + Math.sin(a) * ry * wob); } g.closePath(); }
    blobs.forEach(function (b) { blobPath(b, 14); g.fillStyle = 'rgba(255,255,255,.5)'; g.fill(); });
    blobs.forEach(function (b) { blobPath(b, 0); g.fillStyle = '#f8e8c0'; g.fill(); g.lineWidth = 4; g.strokeStyle = OUT; g.stroke(); });
    g.save(); blobs.forEach(function (b) { blobPath(b, 0); g.save(); g.clip();
      BW.REGIONS.forEach(function (r) { var p = rpos(r), gr = g.createRadialGradient(p.x, p.y, 10, p.x, p.y, 190); gr.addColorStop(0, LAND[r.id]); gr.addColorStop(0.6, LAND[r.id]); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, 190, 0, 7); g.fill(); });
      g.restore(); }); g.restore();
    blobs.forEach(function (b) { blobPath(b, 0); g.lineWidth = 4; g.strokeStyle = OUT; g.stroke(); });
    // 指南针
    g.save(); g.translate(70, H - 70); g.fillStyle = '#fff3df'; g.strokeStyle = OUT; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 34, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#ff6a8a'; g.beginPath(); g.moveTo(0, -28); g.lineTo(8, 0); g.lineTo(-8, 0); g.closePath(); g.fill(); g.fillStyle = '#8a9ac8'; g.beginPath(); g.moveTo(0, 28); g.lineTo(8, 0); g.lineTo(-8, 0); g.closePath(); g.fill(); g.restore();
    return c;
  }

  // 关卡路线上节点的位置
  function nodePos(i) { return { x: W / 2 + Math.sin(i * 0.85) * 300, y: H - 120 - i * 120 }; }
  function maxScroll(R) { return Math.max(0, (R.n - 1) * 120 - (H - 260)); }

  M.enter = function (arg) { if (arg && arg.rid) { view = 'path'; rid = arg.rid; focusCurrent(); } else if (!arg) view = view || 'world'; mapCache = null; };
  M.lang = function () { mapCache = null; };
  function focusCurrent() { var R = BW.region(rid), cur = Math.min(R.n - 1, BW.S.prog[rid] || 0); scrollY = Math.max(0, Math.min(maxScroll(R), cur * 120 - 200)); }
  M.update = function (dt) { if (!drag) { scrollY += scrollV * dt; scrollV *= Math.pow(0.05, dt); if (view === 'path') { var R = BW.region(rid); scrollY = Math.max(0, Math.min(maxScroll(R), scrollY)); } } };
  M.draw = function (g) {
    var time = BW.time;
    if (view === 'world') {
      if (!mapCache) mapCache = buildMap();
      g.drawImage(mapCache, 0, 0, W, H);
      g.fillStyle = 'rgba(255,255,255,.88)'; D.rr(g, 16, 76, 330, 58, 20); g.fill(); g.strokeStyle = OUT; g.lineWidth = 3; g.stroke();
      D.outlined(g, t('worldMap'), 181, 96, 22, '#ffd24a', OUT); g.font = '600 14px ' + D.FONT; g.fillStyle = OUT; g.textAlign = 'center'; g.fillText(t('chooseRegion'), 181, 120);
      BW.REGIONS.forEach(function (r) {
        var p = rpos(r), op = opened(r), on = hover === r.id, k = op ? 1 : 0.85;
        g.save(); g.globalAlpha = op ? 1 : 0.55; ICON[r.id](g, p.x, p.y - 8, time); g.restore();
        var bob = op ? Math.sin(time * 3 + r.x * 9) * 4 : 0;
        // 地区名牌
        var name = t('region_' + r.id); g.font = '700 ' + (op ? 18 : 15) + 'px ' + D.FONT; var w = g.measureText(name).width + 30;
        g.fillStyle = op ? (on ? '#ffe08a' : '#fff3df') : 'rgba(220,214,230,.92)'; D.rr(g, p.x - w / 2, p.y + 18, w, 30, 15); g.fill(); g.lineWidth = 3; g.strokeStyle = OUT; g.stroke();
        g.fillStyle = OUT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, p.x, p.y + 33);
        var sub = op ? (BW.S.prog[r.id] || 0) + '/' + r.n : '🔒 ' + (r.open ? t('locked') : t('soon'));
        g.font = '600 13px ' + D.FONT; var w2 = g.measureText(sub).width + 18; g.fillStyle = op ? '#7ad07a' : '#a8a0b8'; D.rr(g, p.x - w2 / 2, p.y + 50, w2, 22, 11); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.fillText(sub, p.x, p.y + 61);
        if (op) { // 旗子
          g.save(); g.translate(p.x + 30, p.y - 40 + bob); g.strokeStyle = OUT; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 36); g.stroke(); g.fillStyle = (BW.S.prog[r.id] || 0) >= r.n ? '#ffd24a' : '#ff6a8a'; g.beginPath(); g.moveTo(0, 0); g.lineTo(24, 7); g.lineTo(0, 14); g.closePath(); g.fill(); g.stroke(); g.restore();
        }
      });
      // 带队的布兜兜站在最近打的地区
      var cr = BW.region(rid), cp = rpos(cr); D.plush(g, { id: BW.S.team[0], h: 70, face: 1, uid: 3, alive: true, st: {}, star: 1, moving: false }, cp.x - 44, cp.y + 12, 1, time);
      return;
    }
    // ---------- 地区路线 ----------
    var R = BW.region(rid), bg = D.arenaBg(R.bg || 'forest', false, W, H);
    g.drawImage(bg, 0, 0, W, H); g.fillStyle = 'rgba(255,250,240,.25)'; g.fillRect(0, 0, W, H);
    g.save(); g.translate(0, scrollY);
    // 小路
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (var pass = 0; pass < 2; pass++) { g.strokeStyle = pass ? (rid === 'snow' ? '#f4f8ff' : '#f4e2b8') : OUT; g.lineWidth = pass ? 30 : 38; g.beginPath(); for (var i = 0; i < R.n; i++) { var p = nodePos(i); if (i) { var p0 = nodePos(i - 1); g.quadraticCurveTo(p0.x, (p0.y + p.y) / 2, p.x, p.y); } else g.moveTo(p.x, p.y); } g.stroke(); }
    g.setLineDash([2, 22]); g.strokeStyle = 'rgba(160,120,80,.5)'; g.lineWidth = 8; g.stroke(); g.setLineDash([]);
    // 两边的装饰
    for (var j = 0; j < R.n; j++) { var q = nodePos(j), side = j % 2 ? 1 : -1, dx = q.x + side * (170 + (j * 37) % 60); if (q.y + scrollY > -60 && q.y + scrollY < H + 120) { if (rid === 'snow') D.tree(g, dx, q.y + 20, 0.55, 'pine'); else if (j % 3 === 0) D.bush(g, dx, q.y + 20, 1, true); else D.tree(g, dx, q.y + 30, 0.55, 'maple'); } }
    var prog = BW.S.prog[rid] || 0;
    for (var n = R.n - 1; n >= 0; n--) {
      var P = nodePos(n), L = n + 1; if (P.y + scrollY < -80 || P.y + scrollY > H + 80) continue;
      var boss = BW.isBoss(L), done = L <= prog, cur = L === prog + 1, lock = L > prog + 1, rad = boss ? 48 : 34, pulse = cur ? 1 + Math.sin(time * 5) * 0.06 : 1;
      if (cur) { g.fillStyle = 'rgba(255,230,120,.45)'; g.beginPath(); g.arc(P.x, P.y, rad * 1.6 * pulse, 0, 7); g.fill(); }
      g.save(); g.translate(P.x, P.y); g.scale(pulse, pulse);
      g.fillStyle = 'rgba(40,20,60,.25)'; g.beginPath(); g.ellipse(0, rad * 0.7, rad, rad * 0.35, 0, 0, 7); g.fill();
      var col = lock ? '#c8c0d4' : done ? '#ffd24a' : boss ? '#ff6a8a' : '#7ad0ff';
      var gr = g.createRadialGradient(-rad * 0.3, -rad * 0.4, 2, 0, 0, rad); gr.addColorStop(0, '#fff'); gr.addColorStop(0.35, col); gr.addColorStop(1, col); g.fillStyle = gr;
      g.beginPath(); g.arc(0, 0, rad, 0, 7); g.fill(); g.lineWidth = 5; g.strokeStyle = OUT; g.stroke();
      if (boss) { D.foe(g, { id: R.boss, h: BW.FOES[R.boss].size, face: -1, uid: 7, alive: true, boss: true, st: {} }, 0, rad * 0.62, 0.42, time); D.outlined(g, L === R.n ? t('bossBig') : t('boss'), 0, -rad - 12, 16, '#fff', '#c0305a'); }
      else D.outlined(g, String(L), 0, 2, 26, lock ? '#eeeaf4' : '#fff', OUT);
      g.restore();
      if (done) { var r0 = BW.S.rate[rid + L] || 1; for (var s = 0; s < 3; s++) D.star5(g, P.x - 22 + s * 22, P.y + rad + 14 - (s === 1 ? 5 : 0), 10, s < r0 ? '#ffd24a' : '#d8d0e0'); }
      if (cur) D.plush(g, { id: BW.S.team[0], h: 72, face: 1, uid: 5, alive: true, st: {}, star: 1, moving: true, sprint: false }, P.x + rad + 30, P.y + 8, 1, time);
    }
    g.restore();
    // 顶部：地区名 + 返回
    g.fillStyle = 'rgba(255,243,223,.92)'; D.rr(g, 20, 74, 170, 46, 23); g.fill(); g.strokeStyle = OUT; g.lineWidth = 3; g.stroke(); D.outlined(g, '◀ ' + t('back'), 105, 97, 20, '#fff', OUT);
    var nm = t('region_' + rid) + '  ' + prog + '/' + R.n; g.font = '700 22px ' + D.FONT; var ww = g.measureText(nm).width + 40;
    g.fillStyle = 'rgba(255,243,223,.92)'; D.rr(g, W / 2 - ww / 2, 74, ww, 46, 23); g.fill(); g.stroke(); D.outlined(g, nm, W / 2, 97, 22, '#ffd24a', OUT);
    // 这里的团子属性
    var els = {}; R.pool.concat([R.boss]).forEach(function (k) { els[BW.FOES[k].el] = 1; });
    var info = t('foesHere') + ': ' + t('elem_' + Object.keys(els)[0]) + ' · ' + t('weakTo', { e: (BW.WEAK[Object.keys(els)[0]] || []).map(function (e) { return t('elem_' + e); }).join('/') });
    g.font = '600 15px ' + D.FONT; var wi = g.measureText(info).width + 30; g.fillStyle = 'rgba(255,243,223,.92)'; D.rr(g, W - wi - 20, H - 50, wi, 34, 17); g.fill(); g.stroke(); g.fillStyle = OUT; g.textAlign = 'center'; g.fillText(info, W - wi / 2 - 20, H - 33);
  };
  M.down = function (x, y) { drag = { y: y, s: scrollY, moved: 0, x: x }; scrollV = 0; };
  M.move = function (x, y) {
    if (view === 'world') { hover = null; BW.REGIONS.forEach(function (r) { var p = rpos(r); if (Math.abs(x - p.x) < 70 && y > p.y - 50 && y < p.y + 70) hover = r.id; }); }
    if (drag && view === 'path') { var d = y - drag.y; drag.moved = Math.max(drag.moved, Math.abs(d)); scrollY = drag.s + d; drag.vy = d; }
  };
  M.up = function (x, y) {
    var d = drag; drag = null; if (!d) return;
    if (d.moved > 8) { scrollV = (y - d.y) * 2; return; }
    if (view === 'world') {
      BW.REGIONS.forEach(function (r) { var p = rpos(r); if (Math.abs(x - p.x) < 70 && y > p.y - 50 && y < p.y + 70) { if (opened(r)) { view = 'path'; rid = r.id; focusCurrent(); } else BW.ui.toast(r.open ? t('locked') : t('soon')); } });
      return;
    }
    if (x < 200 && y > 70 && y < 124) { view = 'world'; return; }
    var R = BW.region(rid), prog = BW.S.prog[rid] || 0;
    for (var i = 0; i < R.n; i++) { var P = nodePos(i); if (BW.dist(x, y - scrollY, P.x, P.y) < 60) { var L = i + 1; if (L > prog + 1) { BW.ui.toast(t('locked')); return; } BW.ui.openTeam(rid, L, function () { BW.go('arena', { rid: rid, L: L }); }); return; } }
  };
  M.wheel = function (dy) { if (view === 'path') scrollY -= dy * 0.8; };

  // ======================================================================
  // 战斗场
  // ======================================================================
  var A = BW.scenes.arena = {}, C, lv, waveI, waveT, state, intro, speed = 1, result, rewarded, phaseFlash = 0, startT;
  var SC = 1.3;   // 画面放大
  var pc = null, pg = null;
  A.enter = function (arg) {
    lv = arg; var R = BW.region(lv.rid), plan = BW.levelPlan(lv.rid, lv.L); lv.plan = plan; lv.R = R;
    C = BW.makeCombat({ mode: 'arena', lang: BW.S.lang, bounds: { x0: 50, x1: 1230, y0: 360, y1: 690 }, onEvent: onEvent });
    C.manual = !!BW.S.manual;
    BW.S.team.forEach(function (id, i) { var o = BW.S.own[id]; if (!o) return; var u = C.add(C.makePlush(id, o.star, 200 + (i % 2) * 110 + (BW.PLUSH[id].role === 'tank' || BW.PLUSH[id].role === 'bruiser' ? 110 : 0), 440 + i * 62, 'ally')); u.face = 1; u.mana = 30; });
    waveI = -1; waveT = 0.6; state = 'run'; intro = 0; result = null; rewarded = false; phaseFlash = 0; startT = 0;
  };
  A.lang = function () { if (C) C.lang = BW.S.lang; };
  function onEvent(ev, u, k) {
    if (ev === 'phase2') { phaseFlash = 1.2; BW.ui.banner(t('phase2'), BW.name(u.id), 'red'); }
    if (ev === 'summon') { var x = Math.max(120, Math.min(1180, u.x + (Math.random() - 0.5) * 300)), y = Math.max(380, Math.min(680, u.y + (Math.random() - 0.5) * 200)); var f = C.add(C.makeFoe(k, x, y, { hpK: lv.plan.hpK * 0.6, atkK: lv.plan.atkK })); f.z = 200; f.vz = 0; C.dust(x, y, 6); }
  }
  function spawnWave(i) {
    var w = lv.plan.waves[i], n = w.length;
    w.forEach(function (f, j) {
      var bossU = BW.FOES[f.k].boss, x = bossU ? 960 : 900 + (j % 3) * 100 + Math.random() * 30, y = bossU ? 520 : 400 + ((j * 97) % 260);
      var u = C.add(C.makeFoe(f.k, x + 300, y, { hpK: lv.plan.hpK * (f.hpK || 1), atkK: lv.plan.atkK, phase2: f.phase2 }));
      u.enterX = x; u.entering = true; u.face = -1;
    });
    if (lv.plan.boss && i === 0) { intro = 2.2; BW.ui.banner(BW.name(lv.R.boss), t('bossComing') + ' · ' + BW.tx(BW.FOE_MOVES[BW.FOES[lv.R.boss].ai]), 'boss'); }
    else if (lv.plan.waves.length > 1) BW.ui.banner(t('wave', { a: i + 1, b: lv.plan.waves.length }), '', 'small');
  }
  A.update = function (dt) {
    if (state !== 'run') { if (C) C.update(dt * 0.3); return; }
    startT += dt;
    var step = dt * speed;
    // 入场：团子从右边走进来
    var entering = false;
    C.ents.forEach(function (u) { if (u.entering) { entering = true; u.x -= 420 * step; u.moving = true; if (u.x <= u.enterX) { u.x = u.enterX; u.entering = false; u.moving = false; } } });
    if (intro > 0) { intro -= dt; C.fxs.forEach(function () {}); return; }
    if (entering) { C.ents.forEach(function (u) { if (u.kind === 'plush' && u.anim == null) u.moving = false; }); return; }
    C.update(step);
    if (phaseFlash > 0) phaseFlash -= dt;
    var foes = C.ents.filter(function (e) { return e.side === 'foe' && e.alive; }), allies = C.ents.filter(function (e) { return e.side === 'ally' && e.alive; });
    if (!allies.length) { finish(false); return; }
    if (!foes.length) { if (waveI + 1 >= lv.plan.waves.length) { finish(true); return; } waveT -= dt; if (waveT <= 0) { waveI++; spawnWave(waveI); waveT = 1.2; } }
  };
  function finish(win) {
    state = 'done';
    var allies = C.ents.filter(function (e) { return e.side === 'ally'; }), alive = allies.filter(function (e) { return e.alive; });
    var hpPct = alive.reduce(function (s, e) { return s + e.hp / e.maxHp; }, 0) / allies.length;
    var rating = alive.length === allies.length ? (hpPct > 0.5 ? 3 : 2) : 1, info = { rating: rating, stars: 0, first: false };
    if (win && !rewarded) {
      rewarded = true; var key = lv.rid + lv.L, first = (BW.S.prog[lv.rid] || 0) < lv.L;
      var base = lv.plan.boss ? (lv.plan.big ? 30 : 15) : 3 + Math.floor(lv.L / 4) + rating - 1; info.stars = first ? base * 2 : base; info.first = first;
      var wasSnow = (BW.S.prog.forest || 0) >= 10;
      BW.S.prog[lv.rid] = Math.max(BW.S.prog[lv.rid] || 0, lv.L); BW.S.rate[key] = Math.max(BW.S.rate[key] || 0, rating);
      BW.addStars(info.stars);
      if (!wasSnow && (BW.S.prog.forest || 0) >= 10) setTimeout(function () { BW.ui.toast(t('newRegion', { r: t('region_snow') }), 'gold'); }, 900);
    }
    setTimeout(function () {
      var R = lv.R, nextL = lv.L + 1;
      BW.ui.result(win, info, win && nextL <= R.n ? function () { BW.ui.openTeam(lv.rid, nextL, function () { BW.go('arena', { rid: lv.rid, L: nextL }); }); } : null,
        function () { BW.go('arena', { rid: lv.rid, L: lv.L }); }, function () { BW.go('map', { rid: lv.rid }); });
    }, win ? 900 : 1200);
  }

  // 底部头像卡（点了放技能）
  function cards() { var a = C.ents.filter(function (e) { return e.side === 'ally' && e.kind === 'plush' && !e.summon; }); var n = a.length, w = 200, gap = 14, x0 = W / 2 - (n * w + (n - 1) * gap) / 2; return a.map(function (u, i) { return { u: u, x: x0 + i * (w + gap), y: H - 92, w: w, h: 80 }; }); }
  function bestSkill(u) { var b = -1; u.d.skills.forEach(function (s, i) { if (u.mana >= s.cost) b = i; }); return b; }

  A.draw = function (g) {
    var time = BW.time, R = lv.R, bg = D.arenaBg(R.bg || 'forest', lv.plan.boss, W, H);
    var sh = C.shakeV > 0.5 ? C.shakeV : 0, sx = (Math.random() - 0.5) * sh, sy = (Math.random() - 0.5) * sh;
    // 闯关是像素风：战场先画在 1/3 大小的画布上，再不平滑地放大
    var PX = 3, lw = Math.ceil(W / PX), lh = Math.ceil(H / PX); if (!pc) { pc = document.createElement('canvas'); pc.width = lw; pc.height = lh; pg = pc.getContext('2d'); }
    var w = pg; w.setTransform(1 / PX, 0, 0, 1 / PX, 0, 0); w.imageSmoothingEnabled = true; w.clearRect(0, 0, W, H);
    w.drawImage(bg, -10, -10, W + 20, H + 20);
    // 飘落的叶子 / 雪花
    for (var i = 0; i < 26; i++) { var fx = (i * 211 + time * (30 + i % 5 * 8)) % (W + 100) - 50, fy = (i * 137 + time * (40 + i % 7 * 6)) % (H + 60) - 30; if (R.id === 'snow') { w.fillStyle = 'rgba(255,255,255,.85)'; w.beginPath(); w.arc(fx, fy, 2 + i % 3, 0, 7); w.fill(); } else { w.save(); w.translate(fx, fy); w.rotate(time + i); D.mapleLeaf(w, 6, ['#ff8a3a', '#e8402a', '#ffc24a'][i % 3]); w.restore(); } }
    // 放大画角色：以地面中心为原点放大 SC 倍会出界，所以只放大精灵，不放大坐标
    BW.drawCombat(w, C, null, SC, time, true);
    g.save(); g.imageSmoothingEnabled = false; g.drawImage(pc, 0, 0, lw, lh, Math.round(sx), Math.round(sy), lw * PX, lh * PX); g.imageSmoothingEnabled = true;
    g.translate(sx, sy); C.texts.forEach(function (x) { D.text(g, x); }); g.restore();
    if (phaseFlash > 0) { var vg = g.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 760); vg.addColorStop(0, 'rgba(255,60,90,0)'); vg.addColorStop(1, 'rgba(255,60,90,' + Math.min(0.5, phaseFlash * 0.4) + ')'); g.fillStyle = vg; g.fillRect(0, 0, W, H); }
    if (intro > 0) { g.fillStyle = 'rgba(20,10,40,' + Math.min(0.45, intro * 0.3) + ')'; g.fillRect(0, 0, W, H); var bU = C.ents.filter(function (e) { return e.boss; })[0]; if (bU) { g.save(); g.globalAlpha = Math.min(1, intro); D.foe(g, bU, bU.x, bU.y, SC, time); g.restore(); } }
    // 顶部
    g.fillStyle = 'rgba(255,243,223,.92)'; D.rr(g, 16, 14, 120, 44, 22); g.fill(); g.strokeStyle = OUT; g.lineWidth = 3; g.stroke(); D.outlined(g, '◀ ' + t('toMap'), 76, 36, 17, '#fff', OUT);
    var title = t('region_' + R.id) + ' · ' + t('lv', { n: lv.L }); g.font = '700 20px ' + D.FONT; var tw = g.measureText(title).width + 40;
    g.fillStyle = 'rgba(255,243,223,.92)'; D.rr(g, 150, 14, tw, 44, 22); g.fill(); g.stroke(); D.outlined(g, title, 150 + tw / 2, 36, 20, '#ffd24a', OUT);
    if (!lv.plan.boss && waveI >= 0) { var wt = t('wave', { a: waveI + 1, b: lv.plan.waves.length }); g.font = '700 17px ' + D.FONT; var ww = g.measureText(wt).width + 30; g.fillStyle = 'rgba(255,243,223,.92)'; D.rr(g, 160 + tw, 18, ww, 36, 18); g.fill(); g.stroke(); D.outlined(g, wt, 160 + tw + ww / 2, 36, 17, '#fff', OUT); }
    // 自动 / 加速
    [[W - 240, t('auto'), !C.manual], [W - 120, t('speed') + ' ×' + speed, speed > 1]].forEach(function (b) { g.fillStyle = b[2] ? '#ffd24a' : 'rgba(255,243,223,.92)'; D.rr(g, b[0], 14, 104, 44, 22); g.fill(); g.stroke(); D.outlined(g, b[1], b[0] + 52, 36, 17, '#fff', OUT); });
    // Boss 大血条
    var boss = C.ents.filter(function (e) { return e.boss && e.alive; })[0];
    if (boss) {
      var bw = 640, bx = W / 2 - bw / 2, by = 76;
      g.fillStyle = 'rgba(40,20,60,.85)'; D.rr(g, bx - 6, by - 6, bw + 12, 34, 17); g.fill();
      var gr = g.createLinearGradient(bx, 0, bx + bw, 0); gr.addColorStop(0, '#ff5a7a'); gr.addColorStop(1, boss.phase === 2 ? '#ff2a4a' : '#ffa05a'); g.fillStyle = gr; D.rr(g, bx, by, bw * Math.max(0, boss.hp / boss.maxHp), 22, 11); g.fill();
      if (boss.phase2) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(bx + bw / 2, by - 4); g.lineTo(bx + bw / 2, by + 26); g.stroke(); }
      D.outlined(g, BW.name(boss.id) + (boss.phase === 2 ? ' 💢' : ''), W / 2, by + 11, 17, '#fff', OUT);
      D.portrait; // 头像位置留空
    }
    // 底部头像卡
    cards().forEach(function (c) {
      var u = c.u, b = bestSkill(u), ready = b >= 0 && u.alive && C.canAct(u);
      g.fillStyle = u.alive ? 'rgba(255,243,223,.95)' : 'rgba(200,190,210,.9)'; D.rr(g, c.x, c.y, c.w, c.h, 18); g.fill(); g.lineWidth = ready ? 5 : 3; g.strokeStyle = ready ? '#ffb020' : OUT; g.stroke();
      if (ready) { g.save(); g.globalAlpha = 0.35 + 0.25 * Math.sin(time * 6); g.strokeStyle = '#fff3a0'; g.lineWidth = 10; D.rr(g, c.x - 4, c.y - 4, c.w + 8, c.h + 8, 22); g.stroke(); g.restore(); }
      BW.portrait(g, u.id, c.x + 40, c.y + 40, 30, '#fff', !u.alive);
      g.font = '700 16px ' + D.FONT; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = OUT; g.fillText(BW.name(u.id), c.x + 78, c.y + 18);
      for (var s = 0; s < u.star; s++) D.star5(g, c.x + c.w - 16 - s * 15, c.y + 17, 7, '#ffd24a');
      // 血
      g.fillStyle = 'rgba(40,20,60,.75)'; D.rr(g, c.x + 78, c.y + 32, 110, 12, 6); g.fill(); g.fillStyle = '#6ee08a'; D.rr(g, c.x + 79, c.y + 33, 108 * Math.max(0, u.hp / u.maxHp), 10, 5); g.fill();
      // 能量（标出三个技能的消耗）
      g.fillStyle = 'rgba(40,20,60,.75)'; D.rr(g, c.x + 78, c.y + 50, 110, 14, 7); g.fill(); g.fillStyle = u.mana >= 100 ? '#ffd24a' : '#7ab8ff'; D.rr(g, c.x + 79, c.y + 51, 108 * u.mana / 100, 12, 6); g.fill();
      u.d.skills.forEach(function (sk, i) { var mx = c.x + 79 + 108 * sk.cost / 100; g.fillStyle = u.mana >= sk.cost ? '#fff' : 'rgba(255,255,255,.4)'; g.fillRect(mx - 1.5, c.y + 49, 3, 16); });
      g.font = '600 11px ' + D.FONT; g.fillStyle = OUT; g.textAlign = 'center'; g.fillText(b >= 0 ? BW.tx(u.d.skills[b].name) : t('mana'), c.x + 133, c.y + 72);
    });
    if (C.manual) { g.font = '600 13px ' + D.FONT; g.fillStyle = 'rgba(255,255,255,.9)'; g.textAlign = 'center'; g.fillText(t('tapToCast'), W / 2, H - 100); }
  };
  A.down = function (x, y) {
    if (state !== 'run') return;
    if (y < 60 && x < 140) { BW.go('map', { rid: lv.rid }); return; }
    if (y < 60 && x > W - 240 && x < W - 136) { C.manual = !C.manual; BW.S.manual = C.manual; BW.save(); return; }
    if (y < 60 && x > W - 120) { speed = speed === 1 ? 2 : 1; return; }
    cards().forEach(function (c) { if (x > c.x && x < c.x + c.w && y > c.y && y < c.y + c.h) { var b = bestSkill(c.u); if (b >= 0) C.cast(c.u, b); } });
  };
  A.key = function (k, down) { if (!down || state !== 'run') return; var i = '1234'.indexOf(k); if (i >= 0) { var c = cards()[i]; if (c) { var b = bestSkill(c.u); if (b >= 0) C.cast(c.u, b); } } if (k === 'escape') BW.go('map', { rid: lv.rid }); };
})();
