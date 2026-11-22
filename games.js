/* ============================================================
 *  乐园小游戏：合成大布兜兜、叠叠乐（物理堆高）、接零食；排行榜（本周）、积分（每天游戏最多 30 分）
 *  用你自己的布兜兜玩；还没有的话，用全系列。需要 app.js 的 window.BDD。
 * ============================================================ */
(function () {
  'use strict';
  var B = null, ov = null, cv = null, ctx = null, raf = 0, game = null, imgs = {}, matterP = null;
  var DPR = Math.min(2, window.devicePixelRatio || 1);
  function t(k, v) { return B.t(k, v); }
  function esc(s) { return B.esc(s); }
  function $(s, r) { return (r || ov).querySelector(s); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sfx(n, k) { if (window.Playground && window.Playground.sfx) window.Playground.sfx(n, k); }
  function vib(ms) { if (navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) { /* ignore */ } } }

  function roster() {
    var cards = (B.state.cards || []).filter(function (c) { return !c.state || c.state === 'active'; });
    var ids = [];
    cards.forEach(function (c) { if (ids.indexOf(c.doll_id) < 0) ids.push(c.doll_id); });
    if (!ids.length) ids = Object.keys(B.DOLLS);
    return ids;
  }
  function img(id) {
    if (!imgs[id]) { var im = new Image(); im.src = 'images/cutouts-realistic/' + id + '.webp'; imgs[id] = im; }
    return imgs[id];
  }
  function svgImg(svg) { var im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')); return im; }
  function bestKey(g) { return 'bdd_best_' + g; }
  function localBest(g) { try { return Number(localStorage.getItem(bestKey(g))) || 0; } catch (e) { return 0; } }
  function setLocalBest(g, s) { try { if (s > localBest(g)) localStorage.setItem(bestKey(g), String(s)); } catch (e) { /* ignore */ } }
  function loadMatter() {
    if (window.Matter) return Promise.resolve(window.Matter);
    if (matterP) return matterP;
    matterP = new Promise(function (res, rej) { var s = document.createElement('script'); s.src = 'vendor/matter.min.js'; s.onload = function () { res(window.Matter); }; s.onerror = rej; document.head.appendChild(s); });
    return matterP;
  }

  /* ---------- 外壳：菜单 → 游戏 → 结果 ---------- */
  function open(which) {
    B = window.BDD; if (!B) return;
    close();
    ov = document.createElement('div');
    ov.className = 'gm';
    ov.innerHTML = '<div class="gm-box"><header class="gm-head"><b class="gm-title"></b><span class="gm-score" hidden></span>' +
      '<button class="gm-x" type="button" data-gm-close aria-label="×">×</button></header><div class="gm-body"></div></div>';
    document.body.appendChild(ov);
    document.body.classList.add('gm-open');
    if (window.Playground && window.Playground.stop) window.Playground.stop();
    ov.addEventListener('click', onClick);
    requestAnimationFrame(function () { ov.classList.add('on'); });
    if (which) startGame(which); else menu();
  }
  function close() {
    cancelAnimationFrame(raf); raf = 0;
    if (game && game.cleanup) game.cleanup();
    game = null;
    if (ov) { ov.remove(); ov = null; }
    document.body.classList.remove('gm-open');
  }
  function closeToPark() { close(); if (window.Playground && B.state.page === 'play') window.Playground.start(); }
  function onClick(e) {
    if (e.target.closest('[data-gm-close]')) { closeToPark(); return; }
    var g = e.target.closest('[data-gm-play]'); if (g) { startGame(g.getAttribute('data-gm-play')); return; }
    if (e.target.closest('[data-gm-menu]')) { cancelAnimationFrame(raf); if (game && game.cleanup) game.cleanup(); game = null; menu(); return; }
    var bd = e.target.closest('[data-gm-board]'); if (bd) { showBoard(bd.getAttribute('data-gm-board')); return; }
    if (e.target.closest('[data-gm-share]')) { share(); return; }
    if (e.target.closest('[data-gm-login]')) { close(); if (B.openCollection) B.openCollection(); return; }
  }
  var GAMES = {
    merge: { name: 'gmMerge', how: 'gmMergeHow', icon: '<svg viewBox="0 0 40 40"><circle cx="13" cy="26" r="8" fill="#ffe0ea" stroke="#1f2a48" stroke-width="2"/><circle cx="27" cy="26" r="8" fill="#ffe0ea" stroke="#1f2a48" stroke-width="2"/><circle cx="20" cy="11" r="7" fill="#fff1c9" stroke="#e0a82e" stroke-width="2"/><path d="M20 20v-3" stroke="#1f2a48" stroke-width="2" stroke-linecap="round"/></svg>' },
    stack: { name: 'gmStack', how: 'gmStackHow', icon: '<svg viewBox="0 0 40 40"><rect x="10" y="26" width="20" height="9" rx="4" fill="#ffd3dc" stroke="#1f2a48" stroke-width="2"/><rect x="13" y="16" width="16" height="9" rx="4" fill="#fff0b8" stroke="#1f2a48" stroke-width="2"/><rect x="11" y="6" width="17" height="9" rx="4" fill="#d4e8ff" stroke="#1f2a48" stroke-width="2"/></svg>' },
    catch: { name: 'gmCatch', how: 'gmCatchHow', icon: '<svg viewBox="0 0 40 40"><path d="M8 30c4 6 20 6 24 0" fill="#ffe2eb" stroke="#1f2a48" stroke-width="2"/><circle cx="14" cy="10" r="5" fill="#e9b26b" stroke="#1f2a48" stroke-width="2"/><circle cx="27" cy="17" r="4" fill="#ffd84d" stroke="#1f2a48" stroke-width="2"/></svg>' }
  };
  function menu() {
    $('.gm-title').textContent = t('gmTitle'); $('.gm-score').hidden = true;
    $('.gm-body').innerHTML = '<div class="gm-menu">' + Object.keys(GAMES).map(function (k) {
      var b = localBest(k);
      return '<div class="gm-card"><span class="gm-ico">' + GAMES[k].icon + '</span><div class="gm-ct"><b>' + esc(t(GAMES[k].name)) + '</b>' +
        '<p>' + esc(t(GAMES[k].how)) + '</p>' + (b ? '<small>' + esc(t('gmBest', { n: b })) + '</small>' : '') + '</div>' +
        '<div class="gm-cb"><button class="btn btn-buy" type="button" data-gm-play="' + k + '">' + esc(t('gmPlay')) + '</button>' +
        '<button class="link-btn" type="button" data-gm-board="' + k + '">' + esc(t('gmBoard')) + '</button></div></div>';
    }).join('') + '<p class="gm-note">' + esc(t('gmCap')) + '</p></div>';
  }
  function hud(score) { var s = $('.gm-score'); s.hidden = false; s.textContent = String(score); }
  function stage() {
    $('.gm-body').innerHTML = '<div class="gm-stage"><canvas class="gm-cv"></canvas><div class="gm-tip"></div><div class="gm-pop"></div></div>';
    cv = $('.gm-cv'); ctx = cv.getContext('2d');
    var r = cv.getBoundingClientRect();
    cv.width = Math.round(r.width * DPR); cv.height = Math.round(r.height * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    return { W: r.width, H: r.height };
  }
  function pop(text, x, y, cls) {
    var host = $('.gm-pop'); if (!host) return;
    var p = document.createElement('i'); p.className = 'gm-float ' + (cls || ''); p.textContent = text;
    p.style.left = x + 'px'; p.style.top = y + 'px'; host.appendChild(p);
    setTimeout(function () { p.remove(); }, 900);
  }
  function tip(text) { var el = $('.gm-tip'); if (!el) return; el.textContent = text || ''; el.classList.toggle('on', !!text); }
  var clouds = [];
  function sky(W, H, camY, floorY) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#dff0ff'); g.addColorStop(.55, '#fff4ea'); g.addColorStop(1, '#ffe4ec');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (!clouds.length) for (var i = 0; i < 6; i++) clouds.push({ x: rand(0, W), y: rand(20, H * .9), s: rand(.6, 1.3), v: rand(6, 16) });
    var now = performance.now() / 1000;
    clouds.forEach(function (c) {
      var x = ((c.x + now * c.v) % (W + 160)) - 80, y = c.y - (camY || 0) * .25 * c.s;
      y = ((y % (H + 120)) + H + 120) % (H + 120) - 60;
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      ctx.beginPath(); ctx.ellipse(x, y, 34 * c.s, 14 * c.s, 0, 0, Math.PI * 2); ctx.ellipse(x - 20 * c.s, y + 4 * c.s, 20 * c.s, 11 * c.s, 0, 0, Math.PI * 2); ctx.ellipse(x + 22 * c.s, y + 3 * c.s, 22 * c.s, 12 * c.s, 0, 0, Math.PI * 2); ctx.fill();
    });
    if (floorY != null) {
      var fy = floorY - (camY || 0);
      if (fy < H) { var g2 = ctx.createLinearGradient(0, fy, 0, H); g2.addColorStop(0, '#f6dcc4'); g2.addColorStop(1, '#ebc7a8'); ctx.fillStyle = g2; ctx.fillRect(0, fy, W, H - fy); }
    }
  }
  function startGame(k) {
    $('.gm-title').textContent = t(GAMES[k].name);
    if (k === 'merge') { $('.gm-body').innerHTML = '<p class="gm-loading">' + esc(t('gmLoading')) + '</p>'; loadMatter().then(function (M) { if (ov) mergeGame(M); }, function () { $('.gm-body').textContent = t('netError'); }); }
    else if (k === 'stack') { $('.gm-body').innerHTML = '<p class="gm-loading">' + esc(t('gmLoading')) + '</p>'; loadMatter().then(function (M) { if (ov) stackGame(M); }, function () { $('.gm-body').textContent = t('netError'); }); }
    else catchGame();
  }

  /* ---------- 叠叠乐：吊车左右晃，点一下放下去，看能叠多高（真物理） ---------- */
  function stackGame(M) {
    var S = stage(), W = S.W, H = S.H, ids = roster();
    var eng = M.Engine.create({ gravity: { y: 1.1 } }), world = eng.world;
    var groundY = H - 70, PW = Math.min(W * .62, 270);
    var ground = M.Bodies.rectangle(W / 2, groundY + 20, PW, 40, { isStatic: true, chamfer: { radius: 16 }, friction: 1 });
    M.Composite.add(world, ground);
    var bodies = [], cur = null, camY = 0, camT = 0, score = 0, lives = 3, over = false, last = performance.now(), cool = 0, craneT = 0, top = groundY, PW2 = 0;
    function next() {
      var id = ids[Math.floor(Math.random() * ids.length)], im = img(id);
      var h = 62, w = im.naturalWidth ? h * im.naturalWidth / im.naturalHeight : h * .85;
      cur = { id: id, im: im, w: w, h: h };
    }
    next();
    M.Events.on(eng, 'collisionStart', function (ev) {
      ev.pairs.forEach(function (p) {
        [p.bodyA, p.bodyB].forEach(function (b) {
          if (b.plush && !b.landed) { b.landed = true; sfx('land', clamp(b.speed / 12, .1, .6)); b.sq = .25; }
        });
      });
    });
    // 吊车高度：总在塔顶上面一点点（屏幕坐标）
    function craneY() { return clamp(top - camY - 140, 70, H * .8); }
    function drop() {
      if (over || cool > 0 || !cur) return;
      var x = W / 2 + Math.sin(craneT) * (W / 2 - 50), y = camY + craneY();
      var b = M.Bodies.rectangle(x, y, cur.w * .84, cur.h * .86, { chamfer: { radius: Math.min(cur.w, cur.h) * .16 }, friction: 1, frictionStatic: 2, restitution: 0, density: .003, frictionAir: .015 });
      M.Body.setInertia(b, b.inertia * 5);            // 不那么容易滚：毛绒是软的，落下去会「趴住」
      b.plush = cur; b.sq = 0; bodies.push(b); M.Composite.add(world, b);
      cool = .55; cur = null; sfx('whoosh'); vib(8);
      if (score === 1) tip('');
      setTimeout(next, 450);
    }
    function onDown(e) { e.preventDefault(); drop(); }
    cv.addEventListener('pointerdown', onDown);
    tip(t('gmStackHow')); hud(0);
    function frame(now) {
      var dt = Math.min(.033, (now - last) / 1000); last = now;
      if (!over) {
        craneT += dt * (1.1 + Math.min(1.6, score * .06));
        cool = Math.max(0, cool - dt);
        M.Engine.update(eng, dt * 1000);
        // 塔顶：最高那只（已经落稳的）
        top = groundY;
        bodies.forEach(function (b) { if (b.landed && b.speed < 2.5) top = Math.min(top, b.bounds.min.y); });
        camT = Math.min(0, top - H * .5);
        // 掉下去了：少一颗心；三颗心都没了就结束
        for (var i = bodies.length - 1; i >= 0; i--) if (bodies[i].position.y > groundY + 140) {
          M.Composite.remove(world, bodies[i]); bodies.splice(i, 1); lives--; vib(40); sfx('squeak');
          pop('−♥', W / 2, H * .45, 'bad');
          if (lives <= 0) { end(); break; }
        }
        // 分数 = 现在塔上稳稳站着的有几只
        var n = bodies.filter(function (b) { return b.landed; }).length;
        if (n !== score) { if (n > score && n % 5 === 0) { pop(t('gmNice'), W / 2, H * .3, 'gold'); sfx('chime'); } score = n; hud(score); }
      }
      camY += (camT - camY) * Math.min(1, dt * 3);
      draw();
      raf = requestAnimationFrame(frame);
    }
    function draw() {
      sky(W, H, camY, groundY + 40);
      ctx.save(); ctx.translate(0, -camY);
      // 刻度：每 100 像素一条虚线，标高度
      ctx.strokeStyle = 'rgba(31,42,72,.08)'; ctx.setLineDash([4, 6]); ctx.lineWidth = 1;
      for (var yy = groundY - 100; yy > camY - 50; yy -= 100) { ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(W, yy); ctx.stroke(); }
      ctx.setLineDash([]);
      // 底座（云朵台子）
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#f0c9d4'; ctx.lineWidth = 3;
      roundRect(W / 2 - PW / 2, groundY, PW, 40, 18); ctx.fill(); ctx.stroke();
      bodies.forEach(function (b) {
        var p = b.plush; b.sq *= .86;
        ctx.save(); ctx.translate(b.position.x, b.position.y); ctx.rotate(b.angle);
        ctx.scale(1 + b.sq * .4, 1 - b.sq * .4);
        if (p.im.complete) ctx.drawImage(p.im, -p.w / 2, -p.h / 2 - 2, p.w, p.h);
        ctx.restore();
      });
      ctx.restore();
      // 吊车 + 下一只
      if (!over && cur) {
        var x = W / 2 + Math.sin(craneT) * (W / 2 - 50), y = craneY();
        ctx.strokeStyle = '#1f2a48'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, y - cur.h / 2); ctx.stroke();
        ctx.save(); ctx.translate(x, y); ctx.rotate(Math.cos(craneT) * .12);
        if (cur.im.complete) ctx.drawImage(cur.im, -cur.w / 2, -cur.h / 2, cur.w, cur.h);
        ctx.restore();
        // 落点提示
        ctx.fillStyle = 'rgba(255,122,162,.18)'; ctx.fillRect(x - 1, y + cur.h / 2, 2, H);
      }
      ctx.font = '700 20px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#ec4f7c'; ctx.fillText('♥'.repeat(Math.max(0, lives)) + '♡'.repeat(Math.max(0, 3 - lives)), 12, 10);
    }
    function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
    function end() {
      if (over) return; over = true; vib([30, 40, 30]); sfx('land', .8);
      var final = score;
      setTimeout(function () { results('stack', final, t('gmStacked', { n: final })); }, 900);
    }
    game = { cleanup: function () { cv.removeEventListener('pointerdown', onDown); M.Engine.clear(eng); },
      dbg: function () { return { crane: Math.sin(craneT), score: score, lives: lives, over: over, n: bodies.length, ys: bodies.map(function (b) { return Math.round(b.position.y) + '/' + b.angle.toFixed(2); }) }; } };
    raf = requestAnimationFrame(frame);
  }

  /* ---------- 接零食：左右拖，接住掉下来的零食，躲开西兰花 ---------- */
  function catchGame() {
    var S = stage(), W = S.W, H = S.H, ids = roster(), me = ids[Math.floor(Math.random() * ids.length)], pim = img(me);
    var ICONS = B.ITEM_SVG || {};
    var KINDS = [
      { k: 'cookie', pts: 1, w: 8, im: svgImg(ICONS.cookie || '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="15" fill="#e9b26b"/></svg>') },
      { k: 'milk', pts: 3, w: 4, im: svgImg(ICONS.milk || '<svg viewBox="0 0 40 40"><rect x="12" y="8" width="16" height="26" fill="#fff"/></svg>') },
      { k: 'cake', pts: 5, w: 2.5, im: svgImg(ICONS.cake || '<svg viewBox="0 0 40 40"><rect x="8" y="16" width="24" height="16" fill="#ffe9c7"/></svg>') },
      { k: 'star', pts: 10, w: .6, im: svgImg('<svg viewBox="0 0 40 40"><path d="M20 3l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#ffd84d" stroke="#e0a82e" stroke-width="2" stroke-linejoin="round"/></svg>') },
      { k: 'broc', pts: -1, w: 3, im: svgImg('<svg viewBox="0 0 40 40"><path d="M17 24h6l2 12h-10z" fill="#8bc34a" stroke="#4a7a1e" stroke-width="2" stroke-linejoin="round"/><circle cx="13" cy="17" r="7" fill="#5aa832" stroke="#3a7a1a" stroke-width="2"/><circle cx="27" cy="17" r="7" fill="#5aa832" stroke="#3a7a1a" stroke-width="2"/><circle cx="20" cy="11" r="8" fill="#66b83a" stroke="#3a7a1a" stroke-width="2"/></svg>') }
    ];
    var totalW = KINDS.reduce(function (s, k) { return s + k.w; }, 0);
    var px = W / 2, tx = W / 2, PH = 96, items = [], score = 0, lives = 3, over = false, last = performance.now(), spawnT = .6, time = 0, sq = 0, hurt = 0;
    function pick() { var r = Math.random() * totalW; for (var i = 0; i < KINDS.length; i++) { r -= KINDS[i].w; if (r <= 0) return KINDS[i]; } return KINDS[0]; }
    function move(e) { var r = cv.getBoundingClientRect(); tx = clamp(e.clientX - r.left, 30, W - 30); }
    function onDown(e) { e.preventDefault(); move(e); cv.setPointerCapture && cv.setPointerCapture(e.pointerId); }
    function onKey(e) { if (e.key === 'ArrowLeft') tx = clamp(tx - 60, 30, W - 30); if (e.key === 'ArrowRight') tx = clamp(tx + 60, 30, W - 30); }
    cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', move); window.addEventListener('keydown', onKey);
    tip(t('gmCatchHow')); hud(0);
    function frame(now) {
      var dt = Math.min(.033, (now - last) / 1000); last = now;
      if (!over) {
        time += dt;
        if (time > 2.2) tip('');
        var speed = 150 + Math.min(330, time * 7);
        spawnT -= dt;
        if (spawnT <= 0) { spawnT = Math.max(.32, .95 - time * .012); var k = pick(); items.push({ k: k, x: rand(28, W - 28), y: -30, vy: speed * rand(.85, 1.2), r: rand(-1, 1), s: k.k === 'star' ? 46 : 40 }); }
        var prevX = px; px += (tx - px) * Math.min(1, dt * 14);
        var lean = clamp((px - prevX) / dt / 900, -.35, .35);
        var pw = PH * (pim.naturalWidth ? pim.naturalWidth / pim.naturalHeight : .85), catchY = H - 34 - PH * .75;
        items.forEach(function (it) {
          it.y += it.vy * dt; it.r += dt * 2;
          if (!it.done && it.y > catchY && it.y < catchY + 30 && Math.abs(it.x - px) < pw * .5) {
            it.done = true;
            if (it.k.pts > 0) { score += it.k.pts; hud(score); sq = .3; sfx(it.k.k === 'star' ? 'chime' : 'nom'); pop('+' + it.k.pts, it.x, catchY - 10, it.k.k === 'star' ? 'gold' : ''); }
            else { lives--; hurt = .5; sfx('squeak'); vib(40); pop('−♥', it.x, catchY - 10, 'bad'); if (lives <= 0) end(); }
          }
        });
        items = items.filter(function (it) { return !it.done && it.y < H + 40; });
        drawC(pw, lean);
      } else drawC(PH * .85, 0);
      sq *= .85; hurt = Math.max(0, hurt - dt);
      raf = requestAnimationFrame(frame);
    }
    function drawC(pw, lean) {
      sky(W, H, 0, H - 40);
      items.forEach(function (it) { ctx.save(); ctx.translate(it.x, it.y); ctx.rotate(Math.sin(it.r) * .3); if (it.k.im.complete) ctx.drawImage(it.k.im, -it.s / 2, -it.s / 2, it.s, it.s); ctx.restore(); });
      // 地面
      ctx.fillStyle = 'rgba(31,42,72,.06)'; ctx.beginPath(); ctx.ellipse(px, H - 30, pw * .45, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.translate(px, H - 34); ctx.rotate(lean); ctx.scale(1 + sq * .35, 1 - sq * .3);
      if (hurt > 0) ctx.globalAlpha = .55 + .45 * Math.abs(Math.sin(hurt * 30));
      if (pim.complete) ctx.drawImage(pim, -pw / 2, -PH, pw, PH);
      ctx.restore();
      // 生命
      ctx.font = '700 20px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#ec4f7c'; ctx.fillText('♥'.repeat(Math.max(0, lives)) + '♡'.repeat(Math.max(0, 3 - lives)), 12, 10);
    }
    function end() { if (over) return; over = true; setTimeout(function () { results('catch', score, t('gmScore', { n: score })); }, 700); }
    game = { cleanup: function () { cv.removeEventListener('pointerdown', onDown); cv.removeEventListener('pointermove', move); window.removeEventListener('keydown', onKey); } };
    raf = requestAnimationFrame(frame);
  }

  /* ---------- 合成大布兜兜：两只一样的碰到一起 → 合成下一只，一路合到隐藏款 ---------- */
  var CHAIN = ['duck', 'bunny', 'piggy', 'fox', 'dog', 'panda', 'penguin', 'elephant', 'secret_bunny', 'secret_cat', 'secret_sheep'];
  var CR = [.06, .076, .094, .112, .132, .154, .178, .203, .232, .264, .3];          // 半径 = 罐子宽 × 这个
  var CCOL = ['#fff3b0', '#ffe0ea', '#ffd6c9', '#ffd9b0', '#e3f0ff', '#e8f6e0', '#dcecff', '#efe4ff', '#ffe6f4', '#f4e8ff', '#fff1c9'];
  var crops = {};
  function cropOf(im) {
    if (crops[im.src]) return crops[im.src];
    if (!im.complete || !im.naturalWidth) return null;
    var w = 128, h = Math.round(128 * im.naturalHeight / im.naturalWidth), c = document.createElement('canvas'); c.width = w; c.height = h;
    var x = c.getContext('2d'); x.drawImage(im, 0, 0, w, h);
    var d = x.getImageData(0, 0, w, h).data, x0 = w, y0 = h, x1 = 0, y1 = 0;
    for (var yy = 0; yy < h; yy++) for (var xx = 0; xx < w; xx++) if (d[(yy * w + xx) * 4 + 3] > 40) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; }
    var k = im.naturalWidth / w;
    return (crops[im.src] = { x: x0 * k, y: y0 * k, w: (x1 - x0 + 1) * k, h: (y1 - y0 + 1) * k });
  }
  function mergeGame(M) {
    var S = stage(), W = S.W, H = S.H;
    var eng = M.Engine.create({ gravity: { y: 1.25 }, positionIterations: 10, velocityIterations: 8 }), world = eng.world;
    var JL = 8, JR = W - 8, JB = H - 66, JW = JR - JL, LADY = 6, DROPY = 104, LINEY = 156;
    var opt = { isStatic: true, friction: .3 };
    M.Composite.add(world, [M.Bodies.rectangle(W / 2, JB + 30, W * 2, 60, opt), M.Bodies.rectangle(JL - 30, H / 2, 60, H * 3, opt), M.Bodies.rectangle(JR + 30, H / 2, 60, H * 3, opt)]);
    CHAIN.forEach(function (id) { img(id); });
    // 道具栏（HTML 按钮，放在罐子下面，大拇指够得着）
    var bar = document.createElement('div'); bar.className = 'mg-tools';
    bar.innerHTML = '<button type="button" data-mg="pop"><i>💥</i><span>' + esc(t('mgToolPop')) + '</span><b></b></button>' +
      '<button type="button" data-mg="shake"><i>🌀</i><span>' + esc(t('mgToolShake')) + '</span><b></b></button>' +
      '<button type="button" data-mg="swap"><i>⇄</i><span>' + esc(t('mgToolSwap')) + '</span></button>';
    $('.gm-stage').appendChild(bar);
    var comboEl = document.createElement('div'); comboEl.className = 'mg-combo'; $('.gm-stage').appendChild(comboEl);
    function showCombo(n) {
      if (n < 2) { comboEl.classList.remove('on'); return; }
      comboEl.textContent = t('gmCombo', { n: n }); comboEl.classList.remove('on'); void comboEl.offsetWidth; comboEl.classList.add('on');
      comboEl.style.setProperty('--s', Math.min(1.7, 1 + n * .08));
    }
    var sprites = [];
    function sprite(L) {
      if (sprites[L]) return sprites[L];
      var im = img(CHAIN[L]), cr = cropOf(im); if (!cr) return null;
      var r = CR[L] * JW, pad = r * .25, sz = Math.ceil((r + pad) * 2 * DPR), c = document.createElement('canvas'); c.width = c.height = sz;
      var x = c.getContext('2d'); x.scale(DPR, DPR); x.translate(r + pad, r + pad);
      var sec = L >= 8;
      var g = x.createRadialGradient(-r * .35, -r * .4, r * .1, 0, 0, r);
      g.addColorStop(0, '#ffffff'); g.addColorStop(1, CCOL[L]);
      x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, Math.PI * 2); x.fill();
      x.lineWidth = sec ? Math.max(2.5, r * .06) : Math.max(1.5, r * .035); x.strokeStyle = sec ? '#e0a82e' : 'rgba(31,42,72,.18)'; x.stroke();
      var k = (r * 1.86) / Math.max(cr.w, cr.h), dw = cr.w * k, dh = cr.h * k;
      x.drawImage(im, cr.x, cr.y, cr.w, cr.h, -dw / 2, -dh / 2 + r * .04, dw, dh);
      x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(-r * .45, -r * .55, r * .2, r * .11, -.6, 0, Math.PI * 2); x.fill();
      return (sprites[L] = { c: c, half: r + pad });
    }
    var RB = -1;                                   // 彩虹泡泡（万能）：碰到谁，谁就升一级
    var balls = [], ghosts = [], parts = [], talks = [], score = 0, over = false, last = performance.now(), acc = 0, cool = 0, aimX = W / 2;
    var cur = 0, nxt = 0, maxL = 0, seen = {}, combo = 0, comboT = 0, shake = 0, dangerT = 0, flash = 0, slow = 0, drops = 0;
    var tools = { pop: 1, shake: 1 }, popMode = false, swapped = false, fever = 0, meter = 0, panicT = 0, lastLine = 0;
    function roll() {
      if (drops > 12 && score > 250 && Math.random() < .06) return RB;
      return Math.floor(Math.random() * Math.min(5, Math.max(3, maxL)));
    }
    cur = roll(); nxt = roll();
    function rad(L) { return CR[L === RB ? 1 : L] * JW; }
    function addBall(L, x, y, vy) {
      var r = rad(L), b = M.Bodies.circle(x, y, r, { restitution: .14, friction: .25, frictionStatic: .5, density: .0012 + Math.max(0, L) * .0001, frictionAir: .008 });
      b.lv = L; b.born = performance.now(); b.sq = 0; b.r = r; b.grow = 0;
      if (vy) M.Body.setVelocity(b, { x: 0, y: vy });
      balls.push(b); M.Composite.add(world, b); return b;
    }
    function removeBall(b) { M.Composite.remove(world, b); balls = balls.filter(function (o) { return o !== b; }); talks = talks.filter(function (s) { return s.b !== b; }); }
    function pts(L) { return (L + 1) * (L + 2) / 2; }
    function burst(x, y, L, n, cols) {
      cols = cols || (L >= 8 ? ['#ffd84d', '#fff3c4', '#c9b6ff'] : ['#ff7aa2', '#ffd84d', '#8fc3e8', '#a8e0b0']);
      for (var i = 0; i < n; i++) { var a = Math.random() * Math.PI * 2, v = rand(60, 220) * (1 + Math.max(0, L) * .08); parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, t: rand(.5, .9), c: cols[i % cols.length], s: rand(3, 6) + Math.max(0, L) * .3 }); }
    }
    // 布兜兜说话（画在画布上，同时最多两句）
    function say(b, text, ms) {
      if (!b || !text || over) return;
      talks = talks.filter(function (s) { return s.b !== b; });
      if (talks.length >= 2) talks.shift();
      talks.push({ b: b, text: text, t: (ms || 1400) / 1000 });
    }
    function line(k) { var a = t(k); return Array.isArray(a) ? a[Math.floor(Math.random() * a.length)] : a; }
    function giveTool(x, y) {
      var k = tools.pop <= tools.shake ? 'pop' : 'shake';
      if (tools[k] >= 3) k = k === 'pop' ? 'shake' : 'pop';
      if (tools[k] >= 3) return;
      tools[k]++; renderTools(true, k);
      pop('+1 ' + (k === 'pop' ? '💥' : '🌀'), x, y - 60, 'gold');
    }
    function renderTools(bump, which) {
      bar.querySelector('[data-mg=pop] b').textContent = tools.pop;
      bar.querySelector('[data-mg=shake] b').textContent = tools.shake;
      bar.querySelector('[data-mg=pop]').disabled = !tools.pop || over;
      bar.querySelector('[data-mg=shake]').disabled = !tools.shake || over;
      bar.querySelector('[data-mg=swap]').disabled = swapped || over;
      bar.querySelector('[data-mg=pop]').classList.toggle('on', popMode);
      if (bump) { var el = bar.querySelector('[data-mg=' + which + ']'); el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
    }
    renderTools();
    var queue = [];
    M.Events.on(eng, 'collisionStart', function (ev) {
      ev.pairs.forEach(function (p) {
        [p.bodyA, p.bodyB].forEach(function (b) { if (b.lv != null) { var v = b.speed; if (v > 2.5) b.sq = Math.min(.55, Math.max(b.sq, v * .06)); } });
        check(p);
      });
    });
    M.Events.on(eng, 'collisionActive', function (ev) { ev.pairs.forEach(check); });
    function check(p) {
      var a = p.bodyA, b = p.bodyB;
      if (a.lv == null || b.lv == null || a.gone || b.gone) return;
      if (a.lv === RB || b.lv === RB) {
        var o = a.lv === RB ? b : a;
        if (o.lv === RB) { queue.push({ a: a, b: b, to: 3, at: a }); }
        else queue.push({ a: a, b: b, to: o.lv + 1, at: o, rb: true });
      } else if (a.lv === b.lv) queue.push({ a: a, b: b, to: a.lv + 1 });
      else return;
      a.gone = b.gone = true;
    }
    function doMerges() {
      queue.splice(0).forEach(function (q) {
        var a = q.a, b = q.b, L = q.to - 1;
        var x = q.at ? q.at.position.x : (a.position.x + b.position.x) / 2, y = q.at ? q.at.position.y : (a.position.y + b.position.y) / 2;
        // 两只先「吸」到一起（画面上的残影），新的那只从小弹出来
        [a, b].forEach(function (o) { ghosts.push({ lv: o.lv, x: o.position.x, y: o.position.y, ang: o.angle, tx: x, ty: y, t: 0 }); });
        removeBall(a); removeBall(b);
        combo = comboT > 0 ? combo + 1 : 1; comboT = fever > 0 ? 1.6 : 1.1;
        var top = q.to >= CHAIN.length;
        var gain = top ? pts(L) * 10 : pts(q.to), bonus = combo > 1 ? Math.round(gain * (combo - 1) * .5) : 0;
        var total = (gain + bonus) * (fever > 0 ? 2 : 1);
        score += total; hud(score);
        if (fever <= 0) meter = Math.min(1, meter + (combo >= 2 ? .13 : .05));
        if (meter >= 1 && fever <= 0) startFever();
        if (!top) {
          var nb = addBall(q.to, x, y, -2); nb.sq = .4; nb.grow = 1; nb.born = 0;
          if (q.to > maxL) maxL = q.to;
          if (!seen[q.to]) {
            seen[q.to] = 1;
            if (q.to >= 8) { flash = 1; slow = .9; pop(t('gmSecretGet'), W / 2, H * .3, 'gold big'); sfx('chime'); vib([20, 40, 20, 40, 60]); say(nb, line('mgSecretLines'), 2200); giveTool(x, y); }
            else if (q.to >= 4) { pop(t('gmMergeNew', { name: B.L(B.ALL[CHAIN[q.to]].name) }), W / 2, H * .3, 'gold'); giveTool(x, y); say(nb, line('mgBornLines'), 1600); }
          } else if (q.to >= 3 && Math.random() < .3) say(nb, line('mgBornLines'));
        } else { flash = 1.4; slow = 1.2; pop('★ ' + B.L(B.ALL[CHAIN[CHAIN.length - 1]].name) + ' ×2 ★', W / 2, H * .3, 'gold big'); sfx('chime'); vib([40, 40, 80]); }
        if (q.rb) { pop('🌈', x, y - 30, 'gold'); burst(x, y, q.to, 18, ['#ff7aa2', '#ffd84d', '#8fe3a8', '#8fc3e8', '#c9b6ff']); }
        sfx('merge', Math.min(14, (top ? L : q.to) + (combo - 1)));      // 连击的时候音一路往上走
        vib(q.to >= 5 ? 25 : 10);
        burst(x, y, q.to, 10 + Math.max(0, L) * 3); shake = Math.max(shake, Math.min(14, 2 + Math.max(0, L) * 1.3));
        pop('+' + total, x, y - 10, q.to >= 7 || fever > 0 ? 'gold' : '');
        showCombo(combo);
        if (combo === 3 && Math.random() < .5) giveTool(x, y);
      });
    }
    function startFever() {
      fever = 8; meter = 0; sfx('chime'); vib([30, 30, 30]);
      pop(t('mgFever'), W / 2, H * .38, 'gold big');
      balls.slice(-3).forEach(function (b) { say(b, line('mgFeverLines'), 1500); });
    }
    function toXY(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    var dragging = false;
    function onDown(e) {
      e.preventDefault(); if (over) return;
      var p = toXY(e);
      if (popMode) { popAt(p); return; }
      dragging = true; aimX = p.x; cv.setPointerCapture && cv.setPointerCapture(e.pointerId);
    }
    function onMove(e) { if (over || popMode) return; if (dragging || e.pointerType === 'mouse') aimX = toXY(e).x; }
    function onUp(e) { if (!dragging) return; dragging = false; aimX = toXY(e).x; drop(); }
    function onKey(e) { if (e.key === 'ArrowLeft') aimX -= 24; if (e.key === 'ArrowRight') aimX += 24; if (e.key === ' ' || e.key === 'ArrowDown') drop(); }
    function clampX(L) { var r = rad(L); return clamp(aimX, JL + r + 1, JR - r - 1); }
    function drop() {
      if (over || cool > 0 || popMode) return;
      var b = addBall(cur, clampX(cur) + rand(-.5, .5), DROPY, 1);
      if (cur === RB) say(b, t('mgRainbow'), 1800);
      cur = nxt; nxt = roll(); cool = fever > 0 ? .28 : .5; drops++; swapped = false; renderTools();
      sfx('whoosh'); vib(6); tip('');
    }
    function popAt(p) {
      var hit = null;
      balls.forEach(function (b) { var dx = b.position.x - p.x, dy = b.position.y - p.y; if (dx * dx + dy * dy < b.r * b.r * 1.1) hit = b; });
      popMode = false; tip('');
      if (!hit) { renderTools(); return; }
      tools.pop--; renderTools();
      say(hit, line('mgPopLines'), 700);
      var h = hit; h.gone = true;
      setTimeout(function () { if (over) return; burst(h.position.x, h.position.y, h.lv, 16); sfx('pop'); vib(20); shake = 6; removeBall(h); }, 260);
    }
    function onBar(e) {
      var b = e.target.closest('[data-mg]'); if (!b || b.disabled || over) return;
      var k = b.getAttribute('data-mg');
      if (k === 'pop') { popMode = !popMode; tip(popMode ? t('mgPopHow') : ''); renderTools(); }
      if (k === 'shake') {
        tools.shake--; renderTools(); sfx('whoosh'); vib([20, 30, 20, 30, 20]); shake = 16;
        balls.forEach(function (o) { M.Body.setVelocity(o, { x: o.velocity.x + rand(-6, 6), y: o.velocity.y - rand(6, 11) }); M.Body.setAngularVelocity(o, rand(-.3, .3)); });
        balls.slice(0).sort(function () { return Math.random() - .5; }).slice(0, 2).forEach(function (o) { say(o, line('mgShakeLines'), 1200); });
      }
      if (k === 'swap' && !swapped) { var c0 = cur; cur = nxt; nxt = c0; swapped = true; sfx('pop'); renderTools(); }
    }
    bar.addEventListener('click', onBar);
    cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove); cv.addEventListener('pointerup', onUp); cv.addEventListener('pointercancel', onUp); window.addEventListener('keydown', onKey);
    tip(t('gmMergeHow')); hud(0);
    var STEP = 1000 / 120;
    function frame(now) {
      var dt = Math.min(.05, (now - last) / 1000); last = now;
      var sdt = slow > 0 ? dt * .28 : dt;                // 合出隐藏款：慢动作
      if (!over) {
        acc += sdt * 1000;
        while (acc >= STEP) { M.Engine.update(eng, STEP); doMerges(); acc -= STEP; }
        cool = Math.max(0, cool - dt); if (comboT > 0 && (comboT -= dt) <= 0) { comboT = 0; showCombo(0); }
        if (fever > 0) { fever -= dt; if (fever <= 0) { fever = 0; pop(t('mgFeverEnd'), W / 2, H * .38, ''); } }
        else meter = Math.max(0, meter - dt * .02);
        var above = balls.filter(function (b) { return !b.gone && now - b.born > 1200 && b.position.y - b.r < LINEY && Math.abs(b.velocity.y) < 1.5; });
        dangerT = above.length ? dangerT + dt : Math.max(0, dangerT - dt * 2);
        panicT -= dt;
        if (dangerT > .6 && panicT <= 0) { say(above[0], line('mgPanicLines'), 1100); panicT = 2.2; }
        if (dangerT > 2.5) end();
      }
      slow = Math.max(0, slow - dt);
      ghosts.forEach(function (g) { g.t += dt / .12; }); ghosts = ghosts.filter(function (g) { return g.t < 1; });
      talks.forEach(function (s) { s.t -= dt; }); talks = talks.filter(function (s) { return s.t > 0 && balls.indexOf(s.b) > -1; });
      parts.forEach(function (p) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; }); parts = parts.filter(function (p) { return p.t > 0; });
      shake *= .86; flash = Math.max(0, flash - dt * 1.6);
      draw(now, dt);
      raf = requestAnimationFrame(frame);
    }
    function rainbow(x, y, r, now) {
      ctx.save(); ctx.translate(x, y);
      var g = ctx.createConicGradient ? ctx.createConicGradient(now / 600, 0, 0) : ctx.createLinearGradient(-r, -r, r, r);
      ['#ff7aa2', '#ffd84d', '#8fe3a8', '#8fc3e8', '#c9b6ff', '#ff7aa2'].forEach(function (c, i) { g.addColorStop(i / 5, c); });
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.arc(0, 0, r * .62, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e0a82e'; ctx.font = '900 ' + Math.round(r * .9) + 'px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('★', 0, r * .04);
      ctx.restore();
    }
    function ball(L, x, y, ang, sq, sc, now) {
      if (L === RB) { rainbow(x, y, rad(RB) * (sc || 1), now || performance.now()); return; }
      var s = sprite(L), r = CR[L] * JW;
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang || 0);
      if (sc && sc !== 1) ctx.scale(sc, sc);
      if (sq) ctx.scale(1 + sq * .2, 1 - sq * .2);
      if (s) ctx.drawImage(s.c, -s.half, -s.half, s.half * 2, s.half * 2);
      else { ctx.fillStyle = CCOL[L]; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }
    function draw(now, dt) {
      ctx.save();
      if (shake > .3) ctx.translate(rand(-shake, shake), rand(-shake, shake));
      sky(W, H, 0, null);
      if (fever > 0) { ctx.fillStyle = 'hsla(' + (now / 8 % 360) + ',90%,70%,.18)'; ctx.fillRect(0, 0, W, H); }
      // 罐子
      ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.strokeStyle = fever > 0 ? 'hsl(' + (now / 5 % 360) + ',80%,65%)' : 'rgba(31,42,72,.14)'; ctx.lineWidth = fever > 0 ? 4 : 3;
      ctx.beginPath(); ctx.moveTo(JL - 2, LINEY - 30); ctx.lineTo(JL - 2, JB - 16); ctx.quadraticCurveTo(JL - 2, JB + 2, JL + 16, JB + 2); ctx.lineTo(JR - 16, JB + 2); ctx.quadraticCurveTo(JR + 2, JB + 2, JR + 2, JB - 16); ctx.lineTo(JR + 2, LINEY - 30); ctx.fill(); ctx.stroke();
      var dg = dangerT > 0 ? .4 + .6 * Math.abs(Math.sin(now / 120)) : .25;
      ctx.strokeStyle = 'rgba(236,79,124,' + dg + ')'; ctx.setLineDash([8, 6]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(JL, LINEY); ctx.lineTo(JR, LINEY); ctx.stroke(); ctx.setLineDash([]);
      if (!over && !popMode) {
        var ax = clampX(cur);
        ctx.fillStyle = 'rgba(255,122,162,.16)'; ctx.fillRect(ax - 1, DROPY, 2, JB - DROPY);
        ctx.globalAlpha = cool > 0 ? .4 : 1; ball(cur, ax, DROPY, Math.sin(now / 300) * .08, 0, 1, now); ctx.globalAlpha = 1;
      }
      ghosts.forEach(function (g) { var k = g.t * g.t; ball(g.lv, g.x + (g.tx - g.x) * k, g.y + (g.ty - g.y) * k, g.ang, 0, 1 - g.t * .5, now); });
      balls.forEach(function (b) {
        b.sq *= .86;
        var sc = 1; if (b.grow > 0) { b.grow = Math.max(0, b.grow - dt * 4); var u = 1 - b.grow; sc = .55 + .45 * u + Math.sin(u * Math.PI) * .22; }
        if (popMode) { ctx.save(); ctx.strokeStyle = 'rgba(236,79,124,' + (.5 + .4 * Math.sin(now / 150)) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(b.position.x, b.position.y, b.r + 3, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
        ball(b.lv, b.position.x, b.position.y, b.lv === RB ? 0 : b.angle, b.sq, sc, now);
      });
      parts.forEach(function (p) { ctx.globalAlpha = Math.min(1, p.t * 2); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, Math.PI * 2); ctx.fill(); });
      ctx.globalAlpha = 1;
      // 说话泡泡
      ctx.font = '800 13px system-ui, sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
      talks.forEach(function (s) {
        var b = s.b, tw = Math.min(W - 20, ctx.measureText(s.text).width + 18), bx = clamp(b.position.x, tw / 2 + 6, W - tw / 2 - 6), by = Math.max(24, b.position.y - b.r - 18);
        ctx.globalAlpha = Math.min(1, s.t * 5);
        ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(31,42,72,.15)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(bx - tw / 2, by - 13, tw, 26, 13); else ctx.rect(bx - tw / 2, by - 13, tw, 26); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(b.position.x - 5, by + 12); ctx.lineTo(b.position.x, by + 19); ctx.lineTo(b.position.x + 5, by + 12); ctx.fill();
        ctx.fillStyle = '#1f2a48'; ctx.fillText(s.text, bx, by + 1, tw - 10);
      });
      ctx.globalAlpha = 1;
      ctx.restore();
      // 上面：合成链 + 狂欢能量条 + 下一只
      var n = CHAIN.length, sz = Math.min(26, (W - 70) / n), x0 = 8;
      for (var i = 0; i < n; i++) {
        var im = img(CHAIN[i]), cr = cropOf(im), cx = x0 + i * sz + sz / 2, cy = LADY + sz / 2;
        ctx.globalAlpha = i <= maxL ? 1 : .22;
        if (cr) { var k = sz * .92 / Math.max(cr.w, cr.h); ctx.drawImage(im, cr.x, cr.y, cr.w, cr.h, cx - cr.w * k / 2, cy - cr.h * k / 2, cr.w * k, cr.h * k); }
      }
      ctx.globalAlpha = 1;
      var mw = n * sz, my = LADY + sz + 6;
      ctx.fillStyle = 'rgba(31,42,72,.1)'; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x0, my, mw, 7, 4); else ctx.rect(x0, my, mw, 7); ctx.fill();
      var fill = fever > 0 ? fever / 8 : meter;
      if (fill > 0) {
        var gg = ctx.createLinearGradient(x0, 0, x0 + mw, 0); gg.addColorStop(0, '#ff7aa2'); gg.addColorStop(1, '#ffd84d');
        ctx.fillStyle = fever > 0 ? 'hsl(' + (now / 4 % 360) + ',85%,62%)' : gg;
        ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x0, my, Math.max(7, mw * fill), 7, 4); else ctx.rect(x0, my, mw * fill, 7); ctx.fill();
      }
      ctx.fillStyle = 'rgba(31,42,72,.55)'; ctx.font = '800 10px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText(fever > 0 ? t('mgFever') : t('mgMeter'), x0, my + 10);
      ctx.textAlign = 'center';
      var nx = W - 30; ctx.fillText('NEXT', nx, LADY - 2);
      var nr = rad(nxt), ks = Math.min(1, 16 / nr); ctx.save(); ctx.translate(nx, LADY + 28); ctx.scale(ks, ks); ball(nxt, 0, 0, 0, 0, 1, now); ctx.restore();
      if (flash > 0) { ctx.fillStyle = 'rgba(255,243,196,' + Math.min(.7, flash * .6) + ')'; ctx.fillRect(0, 0, W, H); }
    }
    function end() {
      if (over) return; over = true; popMode = false; renderTools(); vib([30, 40, 30]); sfx('land', .8);
      var final = score, top = CHAIN[maxL];
      var list = balls.slice().sort(function (a, b) { return a.position.y - b.position.y; });
      list.forEach(function (b, i) { setTimeout(function () { if (!ov) return; burst(b.position.x, b.position.y, b.lv, 6); sfx('pop'); M.Composite.remove(world, b); balls = balls.filter(function (o) { return o !== b; }); }, 300 + i * 70); });
      setTimeout(function () { results('merge', final, t('gmMerged', { n: final, name: B.L(B.ALL[top].name) }), { top: top }); }, 700 + list.length * 70);
    }
    game = { cleanup: function () { bar.removeEventListener('click', onBar); cv.removeEventListener('pointerdown', onDown); cv.removeEventListener('pointermove', onMove); cv.removeEventListener('pointerup', onUp); cv.removeEventListener('pointercancel', onUp); window.removeEventListener('keydown', onKey); M.Engine.clear(eng); },
      dbg: function () { return { score: score, over: over, n: balls.length, maxL: maxL, cur: cur, nxt: nxt, danger: +dangerT.toFixed(2), fever: +fever.toFixed(1), meter: +meter.toFixed(2), tools: tools, lv: balls.map(function (b) { return b.lv; }) }; },
      cheat: function (L, x) { addBall(L, x, DROPY, 1); }, setCur: function (L) { cur = L; } };
    raf = requestAnimationFrame(frame);
  }

  /* ---------- 结果 + 排行榜 ---------- */
  function results(g, score, label, extra) {
    cancelAnimationFrame(raf); raf = 0; if (game && game.cleanup) game.cleanup(); game = null;
    var newBest = score > localBest(g); setLocalBest(g, score);
    var body = $('.gm-body');
    body.innerHTML = '<div class="gm-res"><p class="gm-big">' + esc(label) + '</p>' + (newBest && score > 0 ? '<p class="gm-new">' + esc(t('gmNew')) + '</p>' : '') +
      '<p class="gm-reward" id="gm-reward"></p><div class="gm-board" id="gm-board"></div>' +
      '<div class="gm-btns"><button class="btn btn-buy" type="button" data-gm-play="' + g + '">' + esc(t('gmAgain')) + '</button>' +
      '<button class="btn" type="button" data-gm-menu>' + esc(t('gmBack')) + '</button></div>' +
      (score > 0 ? '<button class="link-btn gm-share" type="button" data-gm-share>' + esc(t('gmShare')) + '</button>' : '') + '</div>';
    lastRes = { g: g, score: score, extra: extra || {} };
    if (score > 0) sfx('chime');
    var api = B.state.api;
    if (!B.state.user || !api || !api.gameSubmit) {
      $('#gm-reward').innerHTML = '<button class="link-btn" type="button" data-gm-login>' + esc(t('gmLogin')) + '</button>';
      renderBoard(g); return;
    }
    api.gameSubmit(g, score).then(function (r) {
      var el = $('#gm-reward'); if (!el) return;
      if (r && r.status === 'ok') {
        el.textContent = (r.gained > 0 ? t('gmGained', { n: r.gained }) : r.left_today <= 0 ? t('gmCapped') : '') + (r.week_rank && score > 0 ? (r.gained > 0 || r.left_today <= 0 ? ' · ' : '') + t('gmRank', { n: r.week_rank }) : '');
        if (r.gained > 0 && B.setPoints) B.setPoints(r.points, r.gained);
      } else el.textContent = '';
      renderBoard(g);
    }, function () { renderBoard(g); });
  }
  var lastRes = null;
  function share() {
    if (!lastRes) return;
    var r = lastRes, name = r.extra.top ? B.L(B.ALL[r.extra.top].name) : '';
    var text = r.g === 'merge' ? t('gmShareText', { n: r.score, name: name }) : t(GAMES[r.g].name) + ' · ' + r.score;
    var url = (B.siteBase ? B.siteBase() : location.origin + '/') + '#game=' + r.g;
    if (navigator.share) { navigator.share({ text: text, url: url }).catch(function () { /* 取消了 */ }); return; }
    var all = text + ' ' + url;
    (navigator.clipboard ? navigator.clipboard.writeText(all) : Promise.reject()).then(function () { if (B.toast) B.toast(t('gmCopied')); }, function () { window.prompt('', all); });
  }
  function showBoard(g) {
    $('.gm-title').textContent = t('gmBoard'); $('.gm-score').hidden = true;
    $('.gm-body').innerHTML = '<div class="gm-res"><p class="gm-big">' + esc(t(GAMES[g].name)) + '</p><div class="gm-board" id="gm-board"></div>' +
      '<div class="gm-btns"><button class="btn btn-buy" type="button" data-gm-play="' + g + '">' + esc(t('gmPlay')) + '</button><button class="btn" type="button" data-gm-menu>' + esc(t('gmBack')) + '</button></div></div>';
    renderBoard(g);
  }
  function renderBoard(g) {
    var host = $('#gm-board'), api = B.state.api; if (!host) return;
    if (!api || !api.gameBoard) { host.innerHTML = ''; return; }
    host.innerHTML = '<p class="gm-loading">' + esc(t('gmLoading')) + '</p>';
    api.gameBoard(g).then(function (b) {
      if (!ov || !$('#gm-board')) return;
      var rows = (b && b.top) || [];
      var html = '<h4>' + esc(t('gmBoard')) + '</h4>' + (rows.length ? '<ol class="gm-rows">' + rows.map(function (r) {
        return '<li class="' + (r.me ? 'me' : '') + '"><span class="rk">' + r.rank + '</span><span class="nm">' + esc(r.name) + '</span><b>' + r.score + '</b></li>';
      }).join('') + '</ol>' : '<p class="gm-empty">' + esc(t('gmEmpty')) + '</p>');
      if (b && b.me && !rows.some(function (r) { return r.me; })) html += '<p class="gm-mine">' + esc(t('gmRank', { n: b.me.rank })) + ' · ' + b.me.score + '</p>';
      if (B.state.user && b && !b.nickname && api.setNickname) {
        html += '<form class="gm-nick" id="gm-nick"><label>' + esc(t('gmNick')) + '</label><input class="field" maxlength="16" required><button class="btn btn-primary" type="submit">' + esc(t('gmNickSave')) + '</button></form>';
      }
      $('#gm-board').innerHTML = html;
      var f = $('#gm-nick');
      if (f) f.addEventListener('submit', function (e) {
        e.preventDefault(); var v = f.querySelector('input').value;
        api.setNickname(v).then(function (r) { if (r && r.status === 'ok') renderBoard(g); });
      });
    }, function () { var h = $('#gm-board'); if (h) h.innerHTML = ''; });
  }

  window.Games = { open: open, close: close, _dbg: function () { return game && game.dbg ? game.dbg() : null; } };
})();
