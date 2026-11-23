/* 布兜兜桌宠的「脑子」：走路、坐下、睡觉、跳、被拖、被戳、吃饼干、说话
 * 窗口本身在屏幕上移动（main.js 负责真正挪窗口），这里只算位置和画动作 */
(function () {
  'use strict';
  var api = window.pet;
  var img = document.getElementById('img'), body = document.getElementById('body'), shadow = document.getElementById('shadow');
  var bubble = document.getElementById('bubble'), fx = document.getElementById('fx'), petEl = document.getElementById('pet');

  var st = null, area = null, W = innerWidth, H = innerHeight;
  var x = 0, y = 0, vy = 0, dir = 1, mode = 'idle', t = 1.5, phase = 0, lean = 0, sq = 0, spin = 0, away = false, solid = false;
  var clicks = [], drag = null, lastSay = 0, bubbleT = 0;
  var hitCanvas = document.createElement('canvas'), hitCtx = hitCanvas.getContext('2d', { willReadFrequently: true }), hitReady = false;

  var GREET = {
    zh: { morning: ['早安！今天也一起加油', '早呀，吃早饭了吗？'], noon: ['中午好，记得吃饭哦', '午饭吃什么呀？'], evening: ['晚上好～今天辛苦啦', '天黑了，我陪着你'], night: ['这么晚还没睡？', '要早点休息哦'],
          back: ['你回来啦！', '我一直在等你哦', '欢迎回来～'], yum: ['好吃！', '还有吗？', '谢谢你的饼干！'], dizzy: ['晕了晕了……', '别转啦～'], drop: ['哎呀！', '摔了一下……'], wake: ['嗯？……我醒了', '刚才在做梦'], hi: ['在这儿呢！', '叫我吗？'] },
    en: { morning: ['Good morning! Let’s have a good day', 'Morning! Had breakfast?'], noon: ['Hi! Don’t forget lunch', 'What’s for lunch?'], evening: ['Good evening, long day?', 'It’s dark out, I’m here'], night: ['Still up this late?', 'Get some rest, okay?'],
          back: ['You’re back!', 'I was waiting for you', 'Welcome back!'], yum: ['Yum!', 'Any more?', 'Thanks for the cookie!'], dizzy: ['So dizzy…', 'Stop spinning me~'], drop: ['Oof!', 'Ouch…'], wake: ['Hm? …I’m awake', 'I was dreaming'], hi: ['I’m right here!', 'You called?'] },
    fr: { morning: ['Bon matin ! Belle journée à nous', 'Coucou ! T’as déjeuné ?'], noon: ['Bon midi ! N’oublie pas de manger', 'On mange quoi ?'], evening: ['Bonsoir ! Grosse journée ?', 'Il fait noir, je suis là'], night: ['Encore debout ?', 'Va te reposer, d’accord ?'],
          back: ['Te revoilà !', 'Je t’attendais', 'Bon retour !'], yum: ['Miam !', 'Il en reste ?', 'Merci pour le biscuit !'], dizzy: ['J’ai le tournis…', 'Arrête de me faire tourner~'], drop: ['Aïe !', 'Ouille…'], wake: ['Hein ? …Je suis réveillé·e', 'Je rêvais'], hi: ['Je suis là !', 'Tu m’appelles ?'] }
  };
  function g(k) { var L = GREET[st && st.lang] || GREET.fr; var a = L[k] || []; return a[Math.floor(Math.random() * a.length)]; }
  function persona() { var l = st && st.lines && st.lines.lines && st.lines.lines[st.lang]; return l && l.length ? l[Math.floor(Math.random() * l.length)] : ''; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function floorY() { return area.y + area.height - H; }

  function say(text, ms) {
    if (!text || (st && st.mute)) return;
    bubble.textContent = text; bubble.classList.add('on'); bubbleT = (ms || 3200) / 1000; lastSay = performance.now();
  }
  function hearts(n, icon) {
    for (var i = 0; i < n; i++) {
      var h = document.createElement('i'); h.className = icon === 'star' ? 'star' : 'heart';
      if (icon === 'star') h.textContent = '✦'; else h.innerHTML = '<svg viewBox="0 0 16 14"><path d="M8 13S1 8.5 1 4.5A3.5 3.5 0 0 1 8 3a3.5 3.5 0 0 1 7 1.5C15 8.5 8 13 8 13z" fill="#ff7aa2" stroke="#1f2a48" stroke-width="1.4"/></svg>';
      h.style.left = (W / 2 + rand(-30, 20)) + 'px'; h.style.top = (H * .35 + rand(-10, 10)) + 'px'; h.style.setProperty('--dx', rand(-30, 30) + 'px'); h.style.animationDelay = (i * 90) + 'ms';
      fx.appendChild(h); setTimeout(function (q) { return function () { q.remove(); }; }(h), 1400);
    }
  }
  function zzz() {
    var z = document.createElement('i'); z.className = 'zzz'; z.textContent = 'z';
    z.style.left = (W / 2 + 20) + 'px'; z.style.top = (H * .35) + 'px'; fx.appendChild(z); setTimeout(function () { z.remove(); }, 2400);
  }

  // ---------- 换一只 / 设置变了 ----------
  function applyState(s) {
    var first = !st; st = s; area = s.area; W = innerWidth; H = innerHeight;
    if (img.dataset.doll !== s.doll) {
      img.dataset.doll = s.doll; hitReady = false;
      img.onload = function () { hitCanvas.width = 96; hitCanvas.height = Math.round(96 * img.naturalHeight / img.naturalWidth); hitCtx.clearRect(0, 0, hitCanvas.width, hitCanvas.height); hitCtx.drawImage(img, 0, 0, hitCanvas.width, hitCanvas.height); hitReady = true; };
      img.src = 'assets/dolls/' + s.doll + '.webp';
      if (!first) { mode = 'happy'; t = 1.2; sq = .4; hearts(4, 'star'); say(persona() || g('hi')); }
    }
    if (first) {
      x = s.win.x; y = s.win.y;
      var h = new Date().getHours();
      setTimeout(function () { say(g(h < 11 ? 'morning' : h < 14 ? 'noon' : h < 22 ? 'evening' : 'night')); }, 900);
    }
    y = Math.min(y, floorY());
  }

  // ---------- 鼠标：只有点在布兜兜身上才接管，其他地方点穿到下面的窗口 ----------
  function overPet(cx, cy) {
    var r = img.getBoundingClientRect(); if (cx < r.left || cx > r.right || cy < r.top || cy > r.bottom) return false;
    if (!hitReady) return true;
    // object-fit: contain + 底部对齐：算出图片实际画在哪
    var k = Math.min(r.width / img.naturalWidth, r.height / img.naturalHeight), dw = img.naturalWidth * k, dh = img.naturalHeight * k;
    var ox = r.left + (r.width - dw) / 2, oy = r.bottom - dh;
    var u = (cx - ox) / dw, v = (cy - oy) / dh; if (u < 0 || u > 1 || v < 0 || v > 1) return false;
    if (dir < 0) u = 1 - u;
    try {
      var a = hitCtx.getImageData(Math.floor(u * (hitCanvas.width - 1)), Math.floor(v * (hitCanvas.height - 1)), 1, 1).data[3];
      return a > 40;
    } catch (e) { hitReady = false; return true; }   // 读不了像素：退回按图片外框判断
  }
  function setSolid(on) { if (on !== solid) { solid = on; api.solid(on); } }
  window.addEventListener('mousemove', function (e) { if (!drag) setSolid(overPet(e.clientX, e.clientY)); });
  window.addEventListener('mouseleave', function () { if (!drag) setSolid(false); });
  petEl.addEventListener('contextmenu', function (e) { e.preventDefault(); api.menu(); });
  window.addEventListener('pointerdown', function (e) {
    if (e.button !== 0 || !overPet(e.clientX, e.clientY)) return;
    drag = { sx: e.screenX, sy: e.screenY, ox: e.screenX - x, oy: e.screenY - y, moved: false, lx: e.screenX, vx: 0 };
    setSolid(true);
    try { e.target.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  });
  window.addEventListener('pointermove', function (e) {
    if (!drag) return;
    if (!drag.moved && Math.abs(e.screenX - drag.sx) + Math.abs(e.screenY - drag.sy) > 5) { drag.moved = true; mode = 'drag'; say(g('hi'), 1500); }
    if (!drag.moved) return;
    drag.vx = e.screenX - drag.lx; drag.lx = e.screenX;
    x = e.screenX - drag.ox; y = e.screenY - drag.oy;
    lean += (-drag.vx * .9 - lean) * .3;
    api.move(x, y);
  });
  window.addEventListener('pointerup', function (e) {
    if (!drag) return;
    var d = drag; drag = null;
    if (d.moved) {
      // 放手：可能换了一块屏幕，重新拿这块屏幕的范围，然后掉下去
      api.area(x + W / 2, y + H / 2).then(function (a) { area = a; mode = 'fall'; vy = 0; });
      return;
    }
    poke();
  });
  window.addEventListener('dblclick', function (e) { if (overPet(e.clientX, e.clientY)) feed(); });

  function poke() {
    var now = performance.now();
    clicks = clicks.filter(function (c) { return now - c < 2000; }); clicks.push(now);
    if (mode === 'sleep') { mode = 'idle'; t = 2; say(g('wake')); sq = .3; return; }
    if (clicks.length >= 5) { clicks = []; mode = 'dizzy'; t = 2.2; spin = 0; say(g('dizzy')); hearts(3, 'star'); return; }
    mode = 'happy'; t = 1.1; sq = .45; vy = -160; hearts(3);
    if (Math.random() < .7) say(persona() || g('hi'));
  }
  function feed() {
    if (mode === 'sleep') mode = 'idle';
    var c = document.createElement('i'); c.className = 'cookie';
    c.innerHTML = '<svg viewBox="0 0 30 30"><circle cx="15" cy="15" r="13" fill="#e9b26b" stroke="#1f2a48" stroke-width="2"/><circle cx="10" cy="11" r="2" fill="#7a4b2a"/><circle cx="19" cy="9" r="2" fill="#7a4b2a"/><circle cx="17" cy="19" r="2" fill="#7a4b2a"/><circle cx="9" cy="19" r="1.6" fill="#7a4b2a"/></svg>';
    c.style.left = (W / 2 - 15) + 'px'; c.style.top = (H * .6) + 'px'; fx.appendChild(c);
    mode = 'eat'; t = 2;
    var n = 0, iv = setInterval(function () {
      sq = .25; n++;
      for (var i = 0; i < 2; i++) { var cr = document.createElement('i'); cr.className = 'crumb'; cr.style.left = (W / 2 + rand(-12, 12)) + 'px'; cr.style.top = (H * .5) + 'px'; cr.style.setProperty('--dx', rand(-20, 20) + 'px'); fx.appendChild(cr); setTimeout(function (q) { return function () { q.remove(); }; }(cr), 800); }
      c.style.clipPath = 'circle(' + (50 - n * 12) + '% at 30% 50%)';
      if (n >= 4) { clearInterval(iv); c.remove(); say(g('yum')); hearts(2); }
    }, 380);
  }

  // ---------- 每一帧 ----------
  var last = performance.now();
  function step(now) {
    var dt = Math.min(.05, (now - last) / 1000); last = now;
    if (st && area && mode !== 'drag') brain(dt, now);
    if (bubbleT > 0 && (bubbleT -= dt) <= 0) bubble.classList.remove('on');
    render(now);
    requestAnimationFrame(step);
  }
  function brain(dt, now) {
    var fy = floorY(), moved = false;
    var night = (function () { var h = new Date().getHours(); return h >= 23 || h < 6; })();
    if (mode === 'fall' || y < fy - .5 || vy < 0) {
      vy += 1500 * dt; y += vy * dt; moved = true;
      if (y >= fy) {
        var hard = vy > 700; y = fy; vy = 0; sq = Math.min(.6, sq + (hard ? .55 : .25));
        if (mode === 'fall') { mode = 'idle'; t = rand(.8, 1.6); if (hard) say(g('drop'), 1800); }
      }
    }
    if (y > fy) { y = fy; moved = true; }
    t -= dt;
    if (mode === 'walk') {
      var sp = 46 * (st.size === 'l' ? 1.2 : st.size === 's' ? .8 : 1);
      x += dir * sp * dt; moved = true;
      if (x < area.x - W * .2) { x = area.x - W * .2; dir = 1; }
      if (x > area.x + area.width - W * .8) { x = area.x + area.width - W * .8; dir = -1; }
      if (t <= 0) { mode = 'idle'; t = rand(1, 3); }
    } else if (mode === 'sleep') {
      if (Math.random() < dt * .6) zzz();
      if (t <= 0 && !away && !night) { mode = 'idle'; t = 1; }
    } else if (mode === 'dizzy') {
      spin += dt * 14;
      if (t <= 0) { mode = 'idle'; t = 1; }
    } else if (mode === 'happy' || mode === 'eat' || mode === 'sit') {
      if (t <= 0) { mode = 'idle'; t = rand(1, 2.5); }
    } else if (mode === 'idle' && t <= 0) {
      var r = Math.random();
      if (away || (night && r < .5)) { mode = 'sleep'; t = rand(20, 60); }
      else if (r < .5) { mode = 'walk'; dir = Math.random() < .5 ? -1 : 1; t = rand(2.5, 7); }
      else if (r < .62) { mode = 'sit'; t = rand(3, 8); }
      else if (r < .72) { vy = -rand(260, 360); mode = 'happy'; t = .8; }
      else { t = rand(1.5, 4); dir = Math.random() < .5 ? -1 : 1; }
    }
    // 话痨：隔一阵子说一句
    if (st.chatty && !st.mute && mode !== 'sleep' && now - lastSay > rand(45000, 110000)) say(persona());
    if (moved) api.move(x, y);
  }
  function render(now) {
    var s = now / 1000; phase += .016;
    var rot = 0, sx = 1, sy = 1, ty = 0;
    sq *= .86; lean *= .9;
    if (mode === 'walk') { rot = Math.sin(s * 9) * 5; ty = -Math.abs(Math.sin(s * 9)) * 4; }
    else if (mode === 'sleep') { rot = 8; sy = 1 + Math.sin(s * 1.6) * .025; sx = 1 - Math.sin(s * 1.6) * .015; }
    else if (mode === 'sit') { sy = .94; sx = 1.04; rot = Math.sin(s * 1.2) * 2; }
    else if (mode === 'dizzy') { rot = Math.sin(spin) * 14; }
    else if (mode === 'drag') { rot = lean; ty = 0; }
    else if (mode === 'eat') { sy = 1 + Math.sin(s * 16) * .04; }
    else { sy = 1 + Math.sin(s * 2.2) * .02; rot = Math.sin(s * 1.1) * 1.5; }
    sx *= 1 + sq * .35; sy *= 1 - sq * .3;
    body.style.transform = 'translateY(' + ty + 'px) rotate(' + rot.toFixed(2) + 'deg) scale(' + (sx * dir).toFixed(3) + ',' + sy.toFixed(3) + ')';
    var air = area ? Math.max(0, floorY() - y) : 0;
    shadow.style.transform = 'scale(' + Math.max(.4, 1 - air / 300).toFixed(2) + ')';
    shadow.style.opacity = mode === 'drag' ? .4 : 1;
  }

  api.on('pet:state', applyState);
  api.on('pet:feed', feed);
  api.on('pet:wave', function () { mode = 'happy'; t = 1.2; vy = -240; hearts(3); say(g('hi')); });
  api.on('pet:away', function (a) {
    away = a;
    if (a) { mode = 'sleep'; t = 999; }
    else { mode = 'happy'; t = 1.4; vy = -260; hearts(4); say(g('back')); }
  });
  api.get().then(function (s) { applyState(s); requestAnimationFrame(step); });
})();
