/* ============================================================
 *  乐园小游戏：叠叠乐（物理堆高）、接零食；排行榜（本周）、积分（每天游戏最多 30 分）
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
    if (e.target.closest('[data-gm-login]')) { close(); if (B.openCollection) B.openCollection(); return; }
  }
  var GAMES = {
    stack: { icon: '<svg viewBox="0 0 40 40"><rect x="10" y="26" width="20" height="9" rx="4" fill="#ffd3dc" stroke="#1f2a48" stroke-width="2"/><rect x="13" y="16" width="16" height="9" rx="4" fill="#fff0b8" stroke="#1f2a48" stroke-width="2"/><rect x="11" y="6" width="17" height="9" rx="4" fill="#d4e8ff" stroke="#1f2a48" stroke-width="2"/></svg>' },
    catch: { icon: '<svg viewBox="0 0 40 40"><path d="M8 30c4 6 20 6 24 0" fill="#ffe2eb" stroke="#1f2a48" stroke-width="2"/><circle cx="14" cy="10" r="5" fill="#e9b26b" stroke="#1f2a48" stroke-width="2"/><circle cx="27" cy="17" r="4" fill="#ffd84d" stroke="#1f2a48" stroke-width="2"/></svg>' }
  };
  function menu() {
    $('.gm-title').textContent = t('gmTitle'); $('.gm-score').hidden = true;
    $('.gm-body').innerHTML = '<div class="gm-menu">' + Object.keys(GAMES).map(function (k) {
      var b = localBest(k);
      return '<div class="gm-card"><span class="gm-ico">' + GAMES[k].icon + '</span><div class="gm-ct"><b>' + esc(t(k === 'stack' ? 'gmStack' : 'gmCatch')) + '</b>' +
        '<p>' + esc(t(k === 'stack' ? 'gmStackHow' : 'gmCatchHow')) + '</p>' + (b ? '<small>' + esc(t('gmBest', { n: b })) + '</small>' : '') + '</div>' +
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
    $('.gm-title').textContent = t(k === 'stack' ? 'gmStack' : 'gmCatch');
    if (k === 'stack') { $('.gm-body').innerHTML = '<p class="gm-loading">' + esc(t('gmLoading')) + '</p>'; loadMatter().then(function (M) { if (ov) stackGame(M); }, function () { $('.gm-body').textContent = t('netError'); }); }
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

  /* ---------- 结果 + 排行榜 ---------- */
  function results(g, score, label) {
    cancelAnimationFrame(raf); raf = 0; if (game && game.cleanup) game.cleanup(); game = null;
    var newBest = score > localBest(g); setLocalBest(g, score);
    var body = $('.gm-body');
    body.innerHTML = '<div class="gm-res"><p class="gm-big">' + esc(label) + '</p>' + (newBest && score > 0 ? '<p class="gm-new">' + esc(t('gmNew')) + '</p>' : '') +
      '<p class="gm-reward" id="gm-reward"></p><div class="gm-board" id="gm-board"></div>' +
      '<div class="gm-btns"><button class="btn btn-buy" type="button" data-gm-play="' + g + '">' + esc(t('gmAgain')) + '</button>' +
      '<button class="btn" type="button" data-gm-menu>' + esc(t('gmBack')) + '</button></div></div>';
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
  function showBoard(g) {
    $('.gm-title').textContent = t('gmBoard'); $('.gm-score').hidden = true;
    $('.gm-body').innerHTML = '<div class="gm-res"><p class="gm-big">' + esc(t(g === 'stack' ? 'gmStack' : 'gmCatch')) + '</p><div class="gm-board" id="gm-board"></div>' +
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
