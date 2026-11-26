/* 布兜兜桌宠的「脑子」：走路、跑、坐、睡、被拖、被戳、被摸、吃饼干、说话、主动聊天、生气躲开、叼走鼠标……
 * 每只布兜兜的脾气不一样（pet-traits.js，和网站共用）
 * 窗口本身在屏幕上移动（main.js 负责真正挪窗口），这里只算位置和画动作 */
(function () {
  'use strict';
  var api = window.pet, TR = window.BDD_TRAITS;
  var img = document.getElementById('img'), body = document.getElementById('body'), shadow = document.getElementById('shadow');
  var bubble = document.getElementById('bubble'), fx = document.getElementById('fx'), petEl = document.getElementById('pet');

  var st = null, area = null, W = innerWidth, H = innerHeight, petH = 190, petW = 170, tr = TR.of('dog');
  var vx = 0, airT = 0, spinA = 0;
  var x = 0, y = 0, vy = 0, dir = 1, mode = 'idle', t = 1.5, lean = 0, sq = 0, spin = 0, away = false, solid = false, busy = false;
  var speed = 0, target = null, runKind = '', gravity = 1500, modeT0 = 0;
  var clicks = [], drag = null, lastSay = 0, bubbleT = 0, asking = null, chase = 0;
  var cur = { x: -1e5, y: -1e5 }, curPrev = null, curV = 0, hoverT = 0, rub = { n: 0, lx: 0, d: 0, t: 0 };
  var prevVisit = 0, lastBed = null, leaving = false, tagEl = document.getElementById('tag');
  var annoy = 0, grudge = 0, lastFlee = 0, lastStand = 0, lastClock = -1;
  var steals = 0, stealDay = '', lastSteal = 0, carrying = false;
  var others = [], meeting = null, rivalCool = 0, friendCool = now() + rand(8, 20) * 1000;   // 桌面上的其他布兜兜
  var FAST = /[?&]fast=1/.test(location.search);   // 开发测试用：所有等待时间缩短
  var nextTalk = now() + (FAST ? 3000 : rand(150, 330) * 1000), nextSpecial = now() + (FAST ? 6000 : rand(40, 90) * 1000);
  // 手脚动画（和网站乐园一样的网格变形，warp.js）：画好的 canvas 直接放进 #body，原图留着做点击判断
  var WARP = window.BDD_WARP2D, warpCv = null, warpBad = false, warpChecked = 0, warpLogged = false, warpLogN = 0, warpLogT = 0, gest = null, breath = Math.random() * 6;
  var hitCanvas = document.createElement('canvas'), hitCtx = hitCanvas.getContext('2d', { willReadFrequently: true }), hitReady = false;

  var GREET = {
    zh: { morning: ['早安！今天也一起加油', '早呀，吃早饭了吗？'], noon: ['中午好，记得吃饭哦', '午饭吃什么呀？'], evening: ['晚上好～今天辛苦啦', '天黑了，我陪着你'], night: ['这么晚还没睡？', '要早点休息哦'],
          back: ['你回来啦！', '我一直在等你哦', '欢迎回来～'], yum: ['好吃！', '还有吗？', '谢谢你的饼干！'], dizzy: ['晕了晕了……', '别转啦～'], drop: ['哎呀！', '摔了一下……'], wake: ['嗯？……我醒了', '刚才在做梦'], hi: ['在这儿呢！', '叫我吗？'], wee: ['哇——飞起来啦！', '呜哇——！', '好高好高！'], unlock: ['解锁了新朋友：'], kept: ['太好了！我可以一直留下来了！'] },
    en: { morning: ['Good morning! Let’s have a good day', 'Morning! Had breakfast?'], noon: ['Hi! Don’t forget lunch', 'What’s for lunch?'], evening: ['Good evening, long day?', 'It’s dark out, I’m here'], night: ['Still up this late?', 'Get some rest, okay?'],
          back: ['You’re back!', 'I was waiting for you', 'Welcome back!'], yum: ['Yum!', 'Any more?', 'Thanks for the cookie!'], dizzy: ['So dizzy…', 'Stop spinning me~'], drop: ['Oof!', 'Ouch…'], wake: ['Hm? …I’m awake', 'I was dreaming'], hi: ['I’m right here!', 'You called?'], wee: ['Wheee—!', 'I’m flying!', 'So high!'], unlock: ['New friend unlocked: '], kept: ['Yay! I get to stay for good!'] },
    fr: { morning: ['Bon matin ! Belle journée à nous', 'Coucou ! T’as déjeuné ?'], noon: ['Bon midi ! N’oublie pas de manger', 'On mange quoi ?'], evening: ['Bonsoir ! Grosse journée ?', 'Il fait noir, je suis là'], night: ['Encore debout ?', 'Va te reposer, d’accord ?'],
          back: ['Te revoilà !', 'Je t’attendais', 'Bon retour !'], yum: ['Miam !', 'Il en reste ?', 'Merci pour le biscuit !'], dizzy: ['J’ai le tournis…', 'Arrête de me faire tourner~'], drop: ['Aïe !', 'Ouille…'], wake: ['Hein ? …Je suis réveillé·e', 'Je rêvais'], hi: ['Je suis là !', 'Tu m’appelles ?'], wee: ['Youhouuu— !', 'Je vole !', 'Trop haut !'], unlock: ['Nouvel ami débloqué : '], kept: ['Youpi ! Je peux rester pour de bon !'] }
  };
  function now() { return performance.now(); }
  function lang() { return (st && st.lang) || 'fr'; }
  function g(k) { var L = GREET[lang()] || GREET.fr; var a = L[k] || []; return a[Math.floor(Math.random() * a.length)]; }
  function s(k, v) { return TR.say(k, lang(), v); }
  function persona() { var l = st && st.lines && st.lines.lines && st.lines.lines[lang()]; return l && l.length ? l[Math.floor(Math.random() * l.length)] : ''; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function floorY() { return area.y + area.height - H; }
  function cx() { return x + W / 2; }
  function baseSpeed() { var k = st.size === 'l' ? 1.2 : st.size === 's' ? .8 : 1; return 46 * k * (.75 + tr.energy * .6) * (tr.walk === 'waddle' ? .8 : tr.walk === 'hop' ? 1.1 : 1); }
  function minX() { return area.x + petW * .3 - W / 2; }
  function maxX() { return area.x + area.width - petW * .3 - W / 2; }
  function setMode(m, dur) { mode = m; t = dur == null ? t : dur; modeT0 = now(); }

  function say(text, ms, force) {
    if (!text || (st && st.mute)) return;
    if (busy && !force) return;
    if (asking && !force) return;
    bubble.classList.remove('ask'); bubble.textContent = text; bubble.classList.add('on'); bubbleT = (ms || 3200) / 1000; lastSay = now();
  }
  function hideBubble() { bubble.classList.remove('on', 'ask'); bubbleT = 0; }
  function particle(cls, html, n, opts) {
    for (var i = 0; i < n; i++) {
      var h = document.createElement('i'); h.className = cls; if (html) h.innerHTML = html;
      h.style.left = (W / 2 + rand(-petW * .25, petW * .2)) + 'px'; h.style.top = (H - petH * .7 + rand(-10, 10)) + 'px';
      h.style.setProperty('--dx', rand(-34, 34) + 'px'); h.style.setProperty('--dy', rand(-50, -10) + 'px'); h.style.animationDelay = (i * (opts && opts.gap || 90)) + 'ms';
      fx.appendChild(h); setTimeout(function (q) { return function () { q.remove(); }; }(h), 2200);
    }
  }
  var HEART = '<svg viewBox="0 0 16 14"><path d="M8 13S1 8.5 1 4.5A3.5 3.5 0 0 1 8 3a3.5 3.5 0 0 1 7 1.5C15 8.5 8 13 8 13z" fill="#ff7aa2" stroke="#1f2a48" stroke-width="1.4"/></svg>';
  var PETAL = '<svg viewBox="0 0 14 14"><path d="M7 1C11 3 13 7 7 13 1 7 3 3 7 1z" fill="#ffb3c7" stroke="#d9557e" stroke-width="1"/></svg>';
  function hearts(n, icon) {
    if (icon === 'star') { for (var i = 0; i < n; i++) particle('star', '✦', 1); return; }
    if (tr.special === 'petals') particle('petal', PETAL, n + 2, { gap: 120 }); else particle('heart', HEART, n);
  }
  function zzz() { var z = document.createElement('i'); z.className = 'zzz'; z.textContent = 'z'; z.style.left = (W / 2 + 20) + 'px'; z.style.top = (H - petH * .7) + 'px'; fx.appendChild(z); setTimeout(function () { z.remove(); }, 2400); }
  function angry() { var z = document.createElement('i'); z.className = 'angry'; z.textContent = '💢'; z.style.left = (W / 2 + petW * .2) + 'px'; z.style.top = (H - petH * .95) + 'px'; fx.appendChild(z); setTimeout(function () { z.remove(); }, 1500); }

  // ---------- 换一只 / 设置变了 ----------
  function applyState(sNew) {
    var first = !st; st = sNew; area = sNew.area; W = innerWidth; H = innerHeight;
    petH = sNew.petH || 190; petW = Math.round(petH * .9);
    document.documentElement.style.setProperty('--ph', petH + 'px'); document.documentElement.style.setProperty('--pw', petW + 'px');
    tr = TR.of(sNew.doll); gravity = tr.special === 'float' ? 620 : 1500;
    if (img.dataset.doll !== sNew.doll) {
      img.dataset.doll = sNew.doll; hitReady = false; annoy = 0; grudge = 0; warpBad = false; warpChecked = 0;
      img.onload = function () { hitCanvas.width = 96; hitCanvas.height = Math.round(96 * img.naturalHeight / img.naturalWidth); hitCtx.clearRect(0, 0, hitCanvas.width, hitCanvas.height); hitCtx.drawImage(img, 0, 0, hitCanvas.width, hitCanvas.height); hitReady = true; };
      img.src = 'assets/dolls/' + sNew.doll + '.webp';
      if (!first) { setMode('happy', 1.2); sq = .4; hearts(4, 'star'); say(persona() || g('hi')); }
    }
    if (sNew.visitUntil && sNew.visitUntil !== prevVisit) setTimeout(function () { say(s('visit'), 3200, true); }, first ? 1500 : 700);
    prevVisit = sNew.visitUntil;
    if (first) {
      x = sNew.win.x; y = sNew.win.y;
      var h = new Date().getHours();
      setTimeout(function () { say(g(h < 11 ? 'morning' : h < 14 ? 'noon' : h < 22 ? 'evening' : 'night')); }, 900);
    }
    y = Math.min(y, floorY());
  }

  // ---------- 鼠标：只有点在布兜兜身上（或者聊天泡泡的按钮上）才接管，其他地方点穿到下面的窗口 ----------
  function overPet(px, py) {
    var r = img.getBoundingClientRect(); if (px < r.left || px > r.right || py < r.top || py > r.bottom) return false;
    if (!hitReady) return true;
    var k = Math.min(r.width / img.naturalWidth, r.height / img.naturalHeight), dw = img.naturalWidth * k, dh = img.naturalHeight * k;
    var ox = r.left + (r.width - dw) / 2, oy = r.bottom - dh;
    var u = (px - ox) / dw, v = (py - oy) / dh; if (u < 0 || u > 1 || v < 0 || v > 1) return false;
    if (dir < 0) u = 1 - u;
    try { return hitCtx.getImageData(Math.floor(u * (hitCanvas.width - 1)), Math.floor(v * (hitCanvas.height - 1)), 1, 1).data[3] > 40; }
    catch (e) { hitReady = false; return true; }   // 读不了像素：退回按图片外框判断
  }
  function overBubble(px, py) {
    if (!bubble.classList.contains('ask')) return false;
    var r = bubble.getBoundingClientRect(); return px >= r.left - 4 && px <= r.right + 4 && py >= r.top - 4 && py <= r.bottom + 10;
  }
  function setSolid(on) { if (on !== solid) { solid = on; api.solid(on); } }
  window.addEventListener('mousemove', function (e) {
    if (drag) return;
    var op = overPet(e.clientX, e.clientY);
    setSolid(op || overBubble(e.clientX, e.clientY));
    if (op) {   // 来回摸：被摸舒服了
      var dx = e.clientX - rub.lx, d = dx > 2 ? 1 : dx < -2 ? -1 : 0;
      if (now() - rub.t > 1600) { rub.n = 0; rub.t = now(); }
      if (d && d !== rub.d) { rub.n++; rub.d = d; }
      rub.lx = e.clientX;
      if (rub.n >= 6) { rub.n = 0; rub.t = now(); petted(); }
    }
  });
  window.addEventListener('mouseleave', function () { if (!drag) setSolid(false); });
  // 右键：contextmenu 和右键松开两条路都能叫出菜单（有的系统上 contextmenu 不来）
  var lastMenu = 0;
  function openMenu() { var n = now(); if (n - lastMenu < 400) return; lastMenu = n; api.menu(); }
  window.addEventListener('contextmenu', function (e) { e.preventDefault(); if (overPet(e.clientX, e.clientY)) openMenu(); });
  window.addEventListener('pointerup', function (e) { if (e.button === 2 && overPet(e.clientX, e.clientY)) openMenu(); });
  window.addEventListener('pointerdown', function (e) { if (e.button === 2 && overPet(e.clientX, e.clientY)) setSolid(true); }, true);
  bubble.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-a]'); if (!b || !asking) return;
    answer(+b.getAttribute('data-a'));
  });
  window.addEventListener('pointerdown', function (e) {
    if (e.button !== 0 || !overPet(e.clientX, e.clientY)) return;
    drag = { sx: e.screenX, sy: e.screenY, ox: e.screenX - x, oy: e.screenY - y, moved: false, lx: e.screenX, vx: 0, pts: [] };
    setSolid(true);
    try { e.target.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  });
  window.addEventListener('pointermove', function (e) {
    if (!drag) return;
    if (!drag.moved && Math.abs(e.screenX - drag.sx) + Math.abs(e.screenY - drag.sy) > 5) {
      drag.moved = true; stopSteal(); if (asking) endAsk(); setMode('drag'); say(grudge > now() ? s('annoyed') : g('hi'), 1500);
    }
    if (!drag.moved) return;
    drag.vx = e.screenX - drag.lx; drag.lx = e.screenX;
    drag.pts.push({ x: e.screenX, y: e.screenY, t: now() }); if (drag.pts.length > 12) drag.pts.shift();
    x = e.screenX - drag.ox; y = e.screenY - drag.oy;
    lean += (-drag.vx * .9 - lean) * .3;
    api.move(x, y);
  });
  window.addEventListener('pointerup', function () {
    if (!drag) return;
    var d = drag; drag = null;
    if (d.moved) {   // 放手：可能换了一块屏幕，重新拿这块屏幕的范围，然后掉下去
      // 松手：带着甩出去的速度继续飞（往上扔会继续往上飞，然后被重力拉下来，越掉越快）
      var tn = now(), pts = d.pts.filter(function (p) { return tn - p.t < 90; });
      var tvx = 0, tvy = 0;
      if (pts.length >= 2) { var p0 = pts[0], p1 = pts[pts.length - 1], dt0 = Math.max(16, p1.t - p0.t) / 1000; tvx = (p1.x - p0.x) / dt0; tvy = (p1.y - p0.y) / dt0; }
      tvx *= .4; tvy *= .4;   // 手甩的速度打个折：轻轻往上一划只飞一小段
      var sp = Math.hypot(tvx, tvy); if (sp > 1500) { tvx *= 1500 / sp; tvy *= 1500 / sp; sp = 1500; }
      api.area(x + W / 2, y + H / 2).then(function (a) {
        area = a; vx = sp > 120 ? tvx : 0; vy = sp > 120 ? tvy : 0; airT = 0; spinA = 0;
        setMode('fall');
        if (sp > 900) say(g('wee'), 1400, true);
      });
      return;
    }
    poke();
  });
  window.addEventListener('dblclick', function (e) { if (overPet(e.clientX, e.clientY)) feed(); });

  // ---------- 戳 / 摸 / 喂 ----------
  function poke() {
    var n = now();
    clicks = clicks.filter(function (c) { return n - c < 2000; }); clicks.push(n);
    if (carrying) { stopSteal(); say(s('lost'), 1800, true); setMode('happy', .8); vy = -200; return; }   // 叼着鼠标时被抓住了
    if (chase) { chase = 0; say(s('caught'), 2200, true); setMode('happy', 1.4); vy = -300; hearts(5); return; }
    if (asking) return;
    if (mode === 'sleep') {
      if (TR.asleep(st.doll)) { setMode('sit', 12); say(s('groggy'), 2400, true); sq = .2; return; }   // 睡觉时间被戳醒：迷迷糊糊坐一会儿，又睡回去
      setMode('idle', 2); say(g('wake')); sq = .3; return;
    }
    annoy += 1;
    if (grudge > n) { setMode('pout', 1); angry(); say(s('annoyed'), 1800); flee(true); return; }
    if (annoy >= tr.patience) { getAngry(); return; }
    if (clicks.length >= 5) { clicks = []; setMode('dizzy', 2.2); spin = 0; say(g('dizzy')); hearts(3, 'star'); return; }
    if (tr.special === 'lucky' && Math.random() < .18) { setMode('happy', 1.4); vy = -260; hearts(6, 'star'); say(s('lucky'), 3200); return; }
    if (tr.special === 'hug' && Math.random() < .3) { setMode('happy', 1.4); sq = .5; hearts(6); say(s('hug')); return; }
    if (tr.special === 'spin' && Math.random() < .35) { setMode('spin', .9); hearts(3); return; }
    if (tr.special === 'standup' && annoy >= tr.patience - 1) { setMode('standup', 1.2); say(s('standup')); return; }
    setMode('happy', 1.1); sq = .45; vy = -160; hearts(3);
    if (annoy >= tr.patience - 1) say(s('annoyed'), 1800);   // 快生气了：先警告一下
    else if (Math.random() < .7) say(persona() || g('hi'));
  }
  function getAngry() {
    grudge = now() + 45000; annoy = tr.patience * .5;
    setMode('pout', 1.8); angry(); say(s('annoyed'), 2600, true);
  }
  function petted() {
    if (mode === 'sleep' || carrying || drag) return;
    annoy = Math.max(0, annoy - 2);
    if (grudge > now()) { grudge = 0; say(s('forgive'), 2600, true); hearts(4); setMode('happy', 1.2); return; }
    setMode('happy', 1.2); sq = .3; hearts(3); if (now() - lastSay > 2500) say(s('pet'), 2200);
  }
  function feed() {
    if (mode === 'sleep') setMode('idle');
    stopSteal();
    var c = document.createElement('i'); c.className = 'cookie';
    c.innerHTML = '<svg viewBox="0 0 30 30"><circle cx="15" cy="15" r="13" fill="#e9b26b" stroke="#1f2a48" stroke-width="2"/><circle cx="10" cy="11" r="2" fill="#7a4b2a"/><circle cx="19" cy="9" r="2" fill="#7a4b2a"/><circle cx="17" cy="19" r="2" fill="#7a4b2a"/><circle cx="9" cy="19" r="1.6" fill="#7a4b2a"/></svg>';
    c.style.left = (W / 2 - 15) + 'px'; c.style.top = (H - petH * .4) + 'px'; fx.appendChild(c);
    setMode('eat', 2); annoy = 0;
    var wasGrudge = grudge > now(); grudge = 0;
    var n = 0, iv = setInterval(function () {
      sq = .25; n++;
      for (var i = 0; i < 2; i++) { var cr = document.createElement('i'); cr.className = 'crumb'; cr.style.left = (W / 2 + rand(-12, 12)) + 'px'; cr.style.top = (H - petH * .5) + 'px'; cr.style.setProperty('--dx', rand(-20, 20) + 'px'); fx.appendChild(cr); setTimeout(function (q) { return function () { q.remove(); }; }(cr), 800); }
      c.style.clipPath = 'circle(' + (50 - n * 12) + '% at 30% 50%)';
      if (n >= 4) { clearInterval(iv); c.remove(); say(wasGrudge ? s('forgive') : g('yum'), 2600, true); hearts(tr.special === 'hungry' ? 6 : 2); }
    }, 380);
  }

  // ---------- 跑：开心地乱跑 / 生气躲开鼠标 / 叼着鼠标跑 ----------
  function run(kind, d, sp, dur) { runKind = kind; dir = d; speed = sp; setMode('run', dur); }
  function flee(force) {
    var n = now(); if (!force && n - lastFlee < 1800) return;
    lastFlee = n;
    run('flee', cur.x > cx() ? -1 : 1, baseSpeed() * 1.8, rand(1, 1.5));   // 不会跑太快，追得上
    if (Math.random() < .35) say(s('flee'), 1600);
  }
  function stealOk() {
    if (!tr.cheeky || !st.mischief || busy || grudge > now() || drag || asking || chase) return false;
    if (['idle', 'sit', 'walk'].indexOf(mode) < 0) return false;
    var day = new Date().toDateString(); if (day !== stealDay) { stealDay = day; steals = 0; }
    return steals < 5 && now() - lastSteal > (FAST ? 4000 : (9 - 5 * tr.cheeky) * 60000);
  }
  function doSteal() {
    lastSteal = now(); steals++; carrying = true; document.body.classList.add('carry');
    var open = cx() < area.x + area.width / 2 ? 1 : -1;
    run('steal', open, baseSpeed() * 2.1, rand(1.5, 2.1));
    api.steal(true, W / 2 + open * petW * .04, H - 4 - petH * .5).then(function (ok) { if (!ok && carrying && !st.canSteal) { /* 只能叼假鼠标，真鼠标不动 */ } });
    say(s('steal'), 1800, true);
  }
  function stopSteal() {
    if (!carrying) return;
    carrying = false; document.body.classList.remove('carry'); api.steal(false);
    if (mode === 'run' && runKind === 'steal') setMode('idle', 1);
  }

  // ---------- 主动聊天 ----------
  function startTalk(custom) {
    if (asking || !st || (!custom && (st.mute || !st.chatty))) return;
    asking = custom || TR.talk(st.doll, lang());
    var esc = function (v) { return String(v).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    bubble.innerHTML = esc(asking.q) + '<div class="opts">' + asking.a.map(function (a, i) { return '<button type="button" data-a="' + i + '">' + esc(a.t) + '</button>'; }).join('') + '</div>';
    bubble.classList.add('on', 'ask'); bubbleT = 30; lastSay = now();
    setMode('ask', 30); if (Math.abs(cur.x - cx()) < 900) dir = cur.x > cx() ? 1 : -1;
    vy = -180; sq = .3;
  }
  function endAsk() { asking = null; hideBubble(); setSolid(false); if (mode === 'ask') setMode('idle', 1); }
  function answer(i) {
    var a = asking && asking.a[i]; if (!a) return;
    asking = null; hideBubble(); setSolid(false);
    if (a.go) { api.update(); setMode('happy', 1.2); vy = -240; hearts(4); say(a.r, 3000, true); return; }   // 「现在更新」：打开下载
    say(a.r, 3800, true);
    if (a.m === 'happy') { setMode('happy', 1.3); vy = -240; hearts(4); }
    else if (a.m === 'calm') setMode('sit', rand(4, 7));
    else if (a.m === 'sad') { setMode('pout', 1.4); }
    else if (a.m === 'sleep') setMode('sleep', rand(20, 35));
    else if (a.m === 'play') { chase = now() + 7000; run('zoom', Math.random() < .5 ? -1 : 1, baseSpeed() * 2.4, 7); }
    else setMode('idle', 1);
  }

  // ---------- 招牌小动作 ----------
  function special() {
    var k = tr.special, r = Math.random();
    if (k === 'zoomies' || (tr.energy > .7 && r < .3)) { run('zoom', Math.random() < .5 ? -1 : 1, baseSpeed() * 3, rand(1.8, 3)); if (Math.random() < .5) say(s('zoom'), 1500); return; }
    if (k === 'peek') { dir = cx() < area.x + area.width / 2 ? -1 : 1; target = dir < 0 ? area.x + petW * .12 - W / 2 : area.x + area.width - petW * .12 - W / 2; runKind = 'peek'; speed = baseSpeed(); setMode('walk', 12); return; }
    if (k === 'hug') { setMode('happy', 1.4); sq = .4; hearts(5); say(s('hug')); return; }
    if (k === 'spray') { setMode('happy', 1.2); for (var i = 0; i < 8; i++) particle('drop', '', 1, {}); say(s('spray'), 2000); return; }
    if (k === 'hungry') { setMode('sit', 5); say(s('hungry'), 4200); return; }
    if (k === 'nap') { setMode('sleep', rand(25, 50)); return; }
    if (k === 'stare') { setMode('sit', rand(6, 10)); if (Math.abs(cur.x - cx()) < 900) dir = cur.x > cx() ? 1 : -1; return; }
    if (k === 'spin') { setMode('spin', .9); hearts(2); return; }
    if (k === 'standup') { setMode('standup', 1.4); return; }
    if (k === 'follow') { followCursor(true); return; }
    if (k === 'hop') { vy = -340; setMode('happy', .9); return; }
    if (k === 'float') { vy = -420; setMode('happy', 1.8); hearts(2, 'star'); return; }
    if (k === 'lucky') { hearts(5, 'star'); say(s('lucky'), 3000); return; }
    if (k === 'petals') { hearts(5); say(persona(), 3000); return; }
    vy = -300; setMode('happy', .8);
  }
  function followCursor(force) {   // 黏人：走到鼠标旁边（但不挡住它）
    if (cur.y < area.y || cur.y > area.y + area.height || cur.x < area.x || cur.x > area.x + area.width) return false;
    var d = cur.x - cx(); if (Math.abs(d) < 120 || (!force && Math.abs(d) > 700)) return false;
    target = Math.max(minX(), Math.min(maxX(), cur.x - Math.sign(d) * (petW * .55 + 30) - W / 2));
    dir = d > 0 ? 1 : -1; runKind = ''; speed = baseSpeed() * 1.1; setMode('walk', 8);
    return true;
  }

  // ---------- 每一帧 ----------
  var last = now();
  function step(n) {
    var dt = Math.min(.05, (n - last) / 1000); last = n;
    if (st && area && mode !== 'drag') brain(dt, n);
    if (bubbleT > 0 && (bubbleT -= dt) <= 0) { if (asking) endAsk(); else hideBubble(); }
    if (tagEl && st) { var left = st.visitUntil ? Math.ceil((st.visitUntil - Date.now()) / 1000) : 0; tagEl.textContent = left > 0 ? '⏳ ' + left + 's' : ''; tagEl.classList.toggle('on', left > 0 && !leaving); }
    render(n);
    requestAnimationFrame(step);
  }
  function brain(dt, n) {
    var fy = floorY(), moved = false;
    var hr = new Date().getHours(), night = hr >= 22 || hr < 6;
    var bed = TR.asleep(st.doll), owl = TR.nightOwl(st.doll);
    // 到点睡觉 / 到点起床（每只的作息不一样，夜猫子不睡）
    if (bed !== lastBed) {
      if (lastBed !== null && !leaving && mode !== 'drag') {
        if (bed && mode !== 'sleep') { stopSteal(); if (asking) endAsk(); say(s('night'), 3000, true); setMode('sleep', rand(60, 120)); }
        else if (!bed && mode === 'sleep' && !away) { setMode('happy', 1.4); vy = -260; hearts(3); say(s('morning'), 3000, true); }
      }
      lastBed = bed;
    }
    annoy = Math.max(0, annoy - dt / 6);
    document.body.classList.toggle('pout', grudge > n);
    // 鼠标在不在身上 / 动得多快
    var over = overPet(cur.x - x, cur.y - y);
    hoverT = over ? (hoverT || n) : 0;
    // 掉下来 / 跳起来
    if (mode === 'fall' || y < fy - .5 || vy < 0) {
      vy = Math.min(3400, vy + gravity * dt); y += vy * dt; moved = true;   // 重力：越掉越快（有个上限）
      if (mode === 'fall') {
        airT += dt;
        x += vx * dt; vx *= Math.pow(.3, dt);                               // 横着飞，空气慢慢让它减速
        spinA += vx * dt * .35 * (Math.abs(vx) > 1100 ? 1 : 0);              // 扔得很猛才转圈
        var lo = area.x - W * .25, hi = area.x + area.width - W * .75, top = area.y - H * .35;
        if (x < lo) { x = lo; vx = -vx * .55; sq = .35; }                    // 撞到屏幕边：弹回来
        if (x > hi) { x = hi; vx = -vx * .55; sq = .35; }
        if (y < top) { y = top; vy = -vy * .35; sq = .3; }                   // 撞到屏幕顶
      }
      if (y >= fy) {
        var impact = vy; y = fy; sq = Math.min(.7, sq + (impact > 1600 ? .7 : impact > 700 ? .5 : .25));
        if (mode === 'fall' && impact > 520 && Math.abs(vy) > 80) { vy = -impact * .3; vx *= .6; if (impact > 1600) { say(g('drop'), 1800); } }   // 弹一下
        else {
          vy = 0;
          if (mode === 'fall') {
            spinA = 0; vx = 0;
            if (airT > 1.6 || impact > 2600) { setMode('dizzy', 2.2); spin = 0; say(g('dizzy'), 2000); }
            else { setMode('idle', rand(.8, 1.6)); if (impact > 700) say(g('drop'), 1800); }
          }
        }
      }
    }
    if (y > fy) { y = fy; moved = true; }
    t -= dt;

    // 生气中：鼠标靠近就躲开
    if (grudge > n && !carrying && ['idle', 'walk', 'sit'].indexOf(mode) > -1 && Math.abs(cur.x - cx()) < petW * .9 + 40 && cur.y > y - 80 && cur.y < y + H + 40) flee(false);
    else if (grudge && grudge <= n) { grudge = 0; if (mode !== 'sleep') say(s('forgive'), 2200); }
    // 红熊猫：鼠标冲过来会吓得站起来
    if (tr.special === 'standup' && curV > 2600 && n - lastStand > 20000 && Math.abs(cur.x - cx()) < 260 && ['idle', 'walk', 'sit'].indexOf(mode) > -1) { lastStand = n; setMode('standup', 1.3); say(s('standup'), 1500); }
    // 调皮的：鼠标在身上停一会儿 → 叼走
    if (hoverT && n - hoverT > 900 && stealOk() && Math.random() < tr.cheeky * dt * 1.5) doSteal();
    // 企鹅：整点报时
    if (tr.special === 'clock') { var d = new Date(); if (d.getMinutes() === 0 && lastClock !== d.getHours()) { lastClock = d.getHours(); say(s('clock', { h: d.getHours() }), 4000); } }

    social(n);
    if (mode === 'walk' || mode === 'run') {
      var sp = mode === 'run' ? speed : (speed || baseSpeed());
      x += dir * sp * dt; moved = true;
      if (target != null && ((dir > 0 && x >= target) || (dir < 0 && x <= target))) {
        x = target; target = null;
        if (runKind === 'peek') { runKind = ''; setMode('peek', rand(2, 3.5)); }
        else if (meeting && !meeting.ate) { meeting.ate = true; dir = meeting.face; feed(); say(s('share'), 2400, true); }   // 走到一起了：分饼干吃
        else { setMode('idle', rand(1, 2.5)); if (Math.abs(cur.x - cx()) < 900) dir = cur.x > cx() ? 1 : -1; }
      } else if (runKind !== 'peek' && runKind !== 'leave' && (x < minX() || x > maxX())) {
        x = Math.max(minX(), Math.min(maxX(), x));
        if (mode === 'run' && runKind !== 'flee') dir = -dir; else { target = null; setMode('idle', rand(1, 2)); }
      }
      if (t <= 0) {
        if (mode === 'run' && runKind === 'steal') { stopSteal(); say(s('drop'), 1800, true); setMode('happy', 1); vy = -200; hearts(3); }
        else if (mode === 'run' && runKind === 'leave') { t = 5; return; }
        else if (mode === 'run' && chase) { chase = 0; say(s('escaped'), 2000); setMode('happy', 1); vy = -220; }
        else { target = null; setMode('idle', rand(1, 3)); }
        runKind = ''; speed = 0;
      }
    } else if (mode === 'peek') {
      if (t <= 0) { say(s('peek'), 1800); vy = -220; dir = -dir; target = Math.max(minX(), Math.min(maxX(), x + dir * petW * 1.2)); speed = baseSpeed(); setMode('walk', 6); }
    } else if (mode === 'sleep') {
      if (Math.random() < dt * .6) zzz();
      if (t <= 0) { if (bed || (away && !owl)) t = rand(30, 60); else setMode('idle', 1); }
    } else if (mode === 'dizzy') {
      spin += dt * 14;
      if (t <= 0) setMode('idle', 1);
    } else if (mode === 'ask') {
      if (Math.abs(cur.x - cx()) < 900 && Math.abs(cur.x - cx()) > 30) dir = cur.x > cx() ? 1 : -1;
      if (t <= 0) endAsk();
    } else if (['happy', 'eat', 'sit', 'pout', 'standup', 'spin'].indexOf(mode) > -1) {
      if (t <= 0) setMode('idle', rand(1, 2.5));
    } else if (mode === 'idle') {
      // 闲着的时候看着鼠标
      if (Math.abs(cur.x - cx()) < 500 && Math.abs(cur.x - cx()) > 40 && cur.y > area.y + area.height * .4) dir = cur.x > cx() ? 1 : -1;
      if (t <= 0) decide(n, bed, owl, night);
    }
    // 主动聊天 / 招牌动作（全屏游戏、看视频、电脑没人时不打扰）
    if (st.chatty && !st.companion && !st.mute && !away && !bed && !leaving && n > nextTalk && ['idle', 'sit', 'walk'].indexOf(mode) > -1 && !grudge) {
      nextTalk = n + rand(12, 25) * 60000 * (1.3 - tr.clingy * .6);
      api.busy().then(function (b) { busy = b && !FAST; if (!busy && ['idle', 'sit', 'walk'].indexOf(mode) > -1) startTalk(); });
    }
    if (n > nextSpecial && mode === 'idle' && !away && !busy && !grudge) { nextSpecial = n + rand(60, 160) * 1000 / (.5 + tr.energy); special(); }
    // 话痨：隔一阵子说一句
    if (st.chatty && !st.mute && !asking && mode !== 'sleep' && n - lastSay > rand(55000, 120000)) say(persona());
    if (moved) api.move(x, y);
  }
  // ---------- 好几只在桌面上：好朋友凑一起，合不来的躲开（分饼干能和好） ----------
  function onFloor(o) { return Math.abs(o.y - (y + H)) < 90; }
  function social(n) {
    if (!others.length || drag || leaving || asking || carrying || meeting) return;
    if (['idle', 'sit', 'walk'].indexOf(mode) < 0 || y < floorY() - 2) return;
    var me = cx(), near = null;
    others.forEach(function (o) { if (o.rel < 0 && onFloor(o) && (!near || Math.abs(o.x - me) < Math.abs(near.x - me))) near = o; });
    if (near && Math.abs(near.x - me) < petW * 1.5 && n > rivalCool) {   // 合不来的靠太近：哼一声走开
      rivalCool = n + rand(6, 10) * 1000; angry();
      if (st.chatty && !st.mute && Math.random() < .7) say(s('rival'), 1800);
      run('flee', near.x > me ? -1 : 1, baseSpeed() * 1.5, rand(1.2, 1.9));
      return;
    }
    if (n > friendCool && mode !== 'walk') {   // 好朋友就在旁边：贴贴、冒爱心
      var f = null; others.forEach(function (o) { if (o.rel > 0 && onFloor(o) && Math.abs(o.x - me) < petW * 1.8) f = o; });
      if (f) {
        friendCool = n + rand(25, 50) * 1000; dir = f.x > me ? 1 : -1;
        setMode('happy', 1.3); vy = -200; hearts(4);
        if (st.chatty && !st.mute) say(s('friend', { name: f.name }), 2600);
      }
    }
  }
  function goToFriend() {
    var me = cx(), fs = others.filter(function (o) { return o.rel > 0 && Math.abs(o.x - me) > petW * 1.9 && o.x > area.x && o.x < area.x + area.width; });
    if (!fs.length) return false;
    var f = fs[Math.floor(Math.random() * fs.length)], d = f.x - me;
    target = Math.max(minX(), Math.min(maxX(), f.x - Math.sign(d) * petW * .95 - W / 2));
    dir = d > 0 ? 1 : -1; runKind = ''; speed = baseSpeed() * 1.05; setMode('walk', 12);
    return true;
  }
  function decide(n, bed, owl, night) {
    var r = Math.random();
    if (meeting && meeting.ate) { setMode('sit', rand(2, 3)); dir = meeting.face; return; }   // 分完饼干：并排坐一会儿
    if (leaving) return;
    if (bed || (away && !owl)) { setMode('sleep', rand(40, 90)); return; }
    if (owl && night && r < .05) say(s('owl'), 2600);
    if (r < tr.sleepy * .07) { setMode('sleep', rand(10, 25)); return; }
    if (r < .2 * tr.clingy && followCursor(false)) return;
    if (Math.random() < .3 && goToFriend()) return;   // 去找好朋友
    if (r < .3 + .4 * tr.energy) { dir = Math.random() < .5 ? -1 : 1; target = null; runKind = ''; speed = 0; setMode('walk', rand(2.5, 7)); return; }
    if (r < .82) { setMode('sit', rand(3, 8) * (1.4 - tr.energy * .6)); return; }
    if (r < .9) { vy = -rand(260, 360) * (tr.walk === 'hop' ? 1.15 : 1); setMode('happy', .8); return; }
    setMode('idle', rand(1.5, 4)); dir = Math.random() < .5 ? -1 : 1;
  }
  function render(n) {
    var sec = n / 1000, el = (n - modeT0) / 1000;
    var rot = 0, sx = 1, sy = 1, ty = 0;
    sq *= .86; lean *= .9;
    var moving = mode === 'walk' || mode === 'run', f = mode === 'run' ? 1.8 : 1;
    // 走路：步子大一点（慢一点、颠高一点、左右晃明显一点），手脚跟着同一个节奏
    var wf = tr.walk === 'hop' ? 6 : tr.walk === 'waddle' ? 6 : 6.5;
    if (moving && tr.walk === 'hop') { var hb = Math.abs(Math.sin(sec * wf * f)); ty = -hb * 16; rot = Math.sin(sec * wf * f) * 4; sy = 1 - (1 - hb) * .07; }
    else if (moving && tr.walk === 'waddle') { rot = Math.sin(sec * wf * f) * 10; ty = -Math.abs(Math.sin(sec * wf * f)) * 5; }
    else if (moving) { rot = Math.sin(sec * wf * f) * 7; ty = -Math.abs(Math.sin(sec * wf * f)) * 8; }
    if (mode === 'run') rot += dir * 6;
    if (mode === 'sleep') { rot = 8; sy = 1 + Math.sin(sec * 1.6) * .025; sx = 1 - Math.sin(sec * 1.6) * .015; }
    else if (mode === 'sit') { sy = .94; sx = 1.04; rot = Math.sin(sec * 1.2) * 2; }
    else if (mode === 'dizzy') { rot = Math.sin(spin) * 14; }
    else if (mode === 'drag') { rot = lean; ty = 0; }
    else if (mode === 'fall') { rot = Math.max(-28, Math.min(28, vx * .02)) + spinA; sy = vy < 0 ? 1.06 : 1 - Math.min(.08, vy / 30000); }
    else if (mode === 'eat') { sy = 1 + Math.sin(sec * 16) * .04; }
    else if (mode === 'pout') { rot = Math.sin(sec * 34) * 2.5; sy = .96; sx = 1.03; }
    else if (mode === 'standup') { var k = Math.min(1, el * 6); sy = 1 + .14 * k; sx = 1 - .06 * k; }
    else if (mode === 'spin') { rot = Math.min(1, el / .9) * 360; }
    else if (mode === 'peek') { rot = dir * -12 + Math.sin(sec * 3) * 3; }
    else if (mode === 'ask') { rot = Math.sin(sec * 2.4) * 3; sy = 1 + Math.sin(sec * 2.4) * .02; }
    else if (!moving) { sy = 1 + Math.sin(sec * 2.2) * .02; rot = Math.sin(sec * 1.1) * 1.5; }
    sx *= 1 + sq * .35; sy *= 1 - sq * .3;
    // 扔得猛在空中翻跟头：绕身体中间转、往上提一点，整只留在窗口里（绕脚底转会甩出窗口被切掉）
    var spinK = mode === 'fall' ? Math.min(1, Math.abs(spinA) / 40) : 0;
    body.style.transformOrigin = spinK > 0 ? '50% 50%' : '50% 100%';
    ty -= spinK * petH * .22;
    body.style.transform = 'translateY(' + ty.toFixed(1) + 'px) rotate(' + rot.toFixed(2) + 'deg) scale(' + (sx * dir).toFixed(3) + ',' + sy.toFixed(3) + ')';
    limbs(sec, el, moving, f, wf);
    var air = area ? Math.max(0, floorY() - y) : 0;
    shadow.style.transform = 'scale(' + Math.max(.4, 1 - air / 300).toFixed(2) + ')';
    shadow.style.opacity = mode === 'drag' ? .4 : 1;
  }

  function clampN(v, a, b) { return v < a ? a : v > b ? b : v; }
  // 手只在自己那一边转；照片里本来举着的手（小羊左手）反过来往外摆，不会缩进脑袋
  function armAng(L, r, left) {
    var rest = L && L[6]; if (rest == null) return r;
    if (left && rest < 0) rest += 360;
    var raised = left ? rest > 215 : rest < -35;
    if (raised) r = -r;
    var th = rest + clampN(r, -60, 60);
    th = left ? clampN(th, 100, raised ? rest + 6 : 290) : clampN(th, raised ? rest - 6 : -110, 80);
    return th - rest;
  }
  function limbs(sec, el, moving, f, wf) {
    var L = !warpBad && WARP && st && WARP.limbs(st.doll);
    if (!L) { if (warpCv) { warpCv.style.display = 'none'; img.style.opacity = 1; } return; }
    var aL = 0, aR = 0, fL = 0, fR = 0, yL = 0, yR = 0, sw = Math.sin(sec * wf * f), t = sec;
    if (moving) { var amp = mode === 'run' ? 1.3 : 1; aL = 10 + sw * 50 * amp; aR = -10 + sw * 50 * amp; yL = -Math.max(0, sw) * .1 * amp; yR = -Math.max(0, -sw) * .1 * amp; fL = -sw * 20; fR = -sw * 20; }
    else if (mode === 'drag') { aL = 95 + Math.sin(t * 9) * 25; aR = -95 - Math.sin(t * 9) * 25; fL = Math.sin(t * 11) * 16; fR = -Math.sin(t * 11) * 16; }
    else if (mode === 'fall') { aL = 85; aR = -85; fL = 16; fR = -16; }
    else if (mode === 'sleep') { aL = -10; aR = 10; }
    else if (mode === 'happy' || mode === 'standup') { aL = 110 + Math.sin(t * 16) * 12; aR = -110 - Math.sin(t * 16) * 12; }
    else if (mode === 'eat') { aL = 45 + Math.sin(t * 12) * 12; aR = -45 - Math.sin(t * 12) * 12; }
    else if (mode === 'ask') { aR = -35 - Math.abs(Math.sin(t * 5)) * 55; aL = 12 + Math.sin(t * 3) * 8; }
    else if (mode === 'pout') { aL = -14; aR = 14; }
    else if (mode === 'dizzy') { aL = Math.sin(t * 11) * 55; aR = Math.sin(t * 11 + 1.5) * 55; }
    else if (mode === 'spin') { aL = 90; aR = -90; }
    else if (mode === 'peek') { aL = 40; aR = -40; }
    else {
      // 闲着（站着 / 坐着）：手轻轻晃，每隔几秒随机来个小动作
      aL = 6 + Math.sin(t * 1.8 + breath) * 14; aR = -6 - Math.sin(t * 1.8 + breath + .6) * 14;
      if (!gest && (mode === 'idle' || mode === 'sit') && Math.random() < .006) gest = { k: ['wave', 'wave', 'cheer', 'clap', 'beckon'][Math.floor(Math.random() * 5)], t0: t, side: Math.random() < .5 ? 1 : -1 };
      if (gest) {
        var e = t - gest.t0, dur = gest.k === 'clap' ? 1.2 : 1.6, env = Math.sin(Math.PI * clampN(e / dur, 0, 1));
        if (gest.k === 'wave') { var w = -125 + Math.sin(e * 13) * 35; if (gest.side > 0) aR += (w - aR) * env; else aL += (-w - aL) * env; }
        else if (gest.k === 'cheer') { aL += (120 + Math.sin(e * 16) * 12 - aL) * env; aR += (-120 - Math.sin(e * 16) * 12 - aR) * env; }
        else if (gest.k === 'clap') { var c = Math.abs(Math.sin(e * 14)); aL += (-25 + 55 * c - aL) * env; aR += (25 - 55 * c - aR) * env; }
        else if (gest.k === 'beckon') { var bw = 70 + Math.sin(e * 10) * 30; if (gest.side > 0) aR += (-bw - aR) * env; else aL += (bw - aL) * env; }
        if (e > dur) gest = null;
      }
    }
    // 用 2D 画布画网格变形（不用 WebGL：有的 Windows 显卡在透明窗口里画 WebGL 会错位或画不出来）
    if (!warpCv) { warpCv = document.createElement('canvas'); warpCv.id = 'cv'; warpCv._c = warpCv.getContext('2d', { willReadFrequently: true }); warpCv.style.display = 'none'; body.insertBefore(warpCv, img.nextSibling); }
    // 画布整个待在窗口里面（不往窗口外伸，Windows 上伸出去的部分会被裁掉）：
    // 宽 = 窗口宽，高 = 布兜兜高 + 头顶留一点给举起的手；原图贴底、居中
    var cw = Math.max(petW, W), ch = Math.min(H - 14, petH + Math.round(petW * .2)), dpr = Math.min(2, window.devicePixelRatio || 1);
    if (warpCv._k !== cw + 'x' + ch + 'x' + dpr) {
      warpCv._k = cw + 'x' + ch + 'x' + dpr; warpCv.width = Math.round(cw * dpr); warpCv.height = Math.round(ch * dpr);
      warpCv.style.width = cw + 'px'; warpCv.style.height = ch + 'px';
      warpCv.style.left = Math.round((petW - cw) / 2) + 'px'; warpCv.style.bottom = '0px';
    }
    var unit = petW * dpr, org = [(warpCv.width - unit) / 2, warpCv.height - unit];
    var okDraw = false;
    try { okDraw = WARP.draw(st.doll, warpCv._c, 0, [armAng(L.aL, aL, true), armAng(L.aR, aR, false), fL, fR], [yL, yR], org, unit); } catch (err) { warpBad = true; }
    if (!okDraw) { warpCv.style.display = 'none'; img.style.opacity = 1; return; }
    // 保险：头几次画完检查一下画布上真的有东西，空的就一直用原图（桌宠绝不能消失）
    if (warpChecked < 3) {
      warpChecked++;
      try {
        var tc = document.createElement('canvas'); tc.width = tc.height = 24; var tx = tc.getContext('2d', { willReadFrequently: true }); tx.drawImage(warpCv, 0, 0, 24, 24);
        var d = tx.getImageData(0, 0, 24, 24).data, sum = 0; for (var q = 3; q < d.length; q += 4) sum += d[q];
        if (sum < 255 * 20) { if (api.log) api.log('warp empty, fallback to image'); warpBad = true; warpCv.style.display = 'none'; img.style.opacity = 1; return; }
      } catch (err) { warpBad = true; warpCv.style.display = 'none'; img.style.opacity = 1; return; }
    }
    warpCv.style.display = ''; img.style.opacity = 0;
    if (api.log && warpLogN < 8 && now() - warpLogT > 5000) {   // 头 40 秒每 5 秒记一次：动作、身体变形、画布位置（查显示问题）
      warpLogT = now(); warpLogN++;
      var r2 = warpCv.getBoundingClientRect();
      api.log('frame mode=' + mode + ' body=' + body.style.transform + ' cv=' + [r2.left, r2.top, r2.width, r2.height].map(Math.round) + ' px=' + warpCv.width + 'x' + warpCv.height + ' win=' + innerWidth + 'x' + innerHeight);
    }
    if (!warpLogged && api.log) {   // 第一次画出来：把窗口、画布、布兜兜的位置写进日志，万一显示不对好查
      warpLogged = true;
      var rc = warpCv.getBoundingClientRect(), ri = img.getBoundingClientRect(), rb = body.getBoundingClientRect();
      api.log('warp ok doll=' + st.doll + ' win=' + innerWidth + 'x' + innerHeight + ' dpr=' + window.devicePixelRatio + ' pet=' + petW + 'x' + petH +
        ' cv=' + [rc.left, rc.top, rc.width, rc.height].map(Math.round) + ' img=' + [ri.left, ri.top, ri.width, ri.height].map(Math.round) + ' body=' + [rb.left, rb.top, rb.width, rb.height].map(Math.round) + ' mode=' + mode);
    }
  }

  // 有新版本：问一下要不要现在更新（不显示版本号）
  var UPD = {
    zh: { q: '布兜兜有新版本啦～要更新吗？', yes: '现在更新', no: '等会儿', r: '下载好以后打开它，装在原来的上面就行～', later: '好哦，菜单里随时能更新' },
    en: { q: 'There’s a new Budoudou version~ Update?', yes: 'Update now', no: 'Later', r: 'Open it when it’s downloaded and install over the old one~', later: 'Okay, you can update from the menu anytime' },
    fr: { q: 'Une nouvelle version de Budoudou est là~ On met à jour ?', yes: 'Mettre à jour', no: 'Plus tard', r: 'Ouvre-la une fois téléchargée et installe par-dessus~', later: 'D’accord, c’est possible depuis le menu' }
  };
  api.on('pet:update', function () {
    var u = UPD[lang()] || UPD.fr;
    var tryAsk = function () { if (asking || drag || mode === 'sleep' || leaving) { setTimeout(tryAsk, 20000); return; } startTalk({ q: u.q, a: [{ t: u.yes, r: u.r, go: true }, { t: u.no, r: u.later, m: 'calm' }] }); };
    tryAsk();
  });
  api.on('pet:others', function (list) { others = Array.isArray(list) ? list : []; });
  api.on('pet:meet', function (m) {      // 分饼干：走到两只中间
    if (!m || !area) return;
    stopSteal(); if (asking) endAsk(); hideBubble();
    if (mode === 'sleep') setMode('idle', 1);
    meeting = { ate: false, face: m.face || 1, partner: m.partner, until: now() + 15000 };
    target = Math.max(minX(), Math.min(maxX(), m.x - W / 2));
    dir = target > x ? 1 : -1; runKind = ''; speed = baseSpeed() * 1.3; setMode('walk', 12);
    if (Math.abs(target - x) < 4) { x = target; target = null; meeting.ate = true; dir = meeting.face; feed(); say(s('share'), 2400, true); }
    setTimeout(function () { meeting = null; }, 15000);
  });
  api.on('pet:bond', function (b) {
    if (!b) return;
    meeting = null; rivalCool = now() + 20000;
    if (b.madeUp) { setMode('happy', 1.8); vy = -320; hearts(8, 'star'); say(s('madeUp', { name: b.partner }), 3400, true); }
    else if (b.rival) { hearts(2); say(s('bondUp', { name: b.partner }) + ' ' + b.n + '/' + b.need, 3000, true); }
    else { setMode('happy', 1.2); vy = -220; hearts(5); say(s('friend', { name: b.partner }), 2800, true); }
  });
  api.on('pet:state', applyState);
  api.on('pet:feed', feed);
  api.on('pet:wave', function () { if (asking) return; setMode('happy', 1.2); vy = -240; hearts(3); say(g('hi'), 2400, true); });
  api.on('pet:away', function (a) {
    away = a;
    if (a) { stopSteal(); if (asking) endAsk(); if (TR.nightOwl(st.doll)) setMode('sit', 30); else setMode('sleep', 999); }   // 夜猫子：你不在它也不睡
    else if (!TR.asleep(st.doll)) { setMode('happy', 1.4); vy = -260; hearts(4); say(g('back'), 3000, true); }
  });
  api.on('pet:cursor', function (c) {
    var n = now();
    if (curPrev) { var d = (n - curPrev.t) / 1000; if (d > 0) curV = curV * .5 + .5 * Math.hypot(c.x - curPrev.x, c.y - curPrev.y) / d; }
    curPrev = { x: c.x, y: c.y, t: n }; cur = c;
  });
  api.on('pet:stealEnd', function (r) {
    if (!carrying) return;
    carrying = false; document.body.classList.remove('carry');
    if (r && r.lost) { say(s('lost'), 1800, true); setMode('pout', 1); runKind = ''; }
  });
  // 串门：没拥有的布兜兜只能待 30 秒
  api.on('pet:visitWarn', function () { say(s('visit10'), 2600, true); });
  api.on('pet:leave', function () {
    stopSteal(); if (asking) endAsk(); chase = 0; grudge = 0; leaving = true;
    say(s('bye'), 3200, true); hearts(2);
    var toLeft = cx() < area.x + area.width / 2;
    run('leave', toLeft ? -1 : 1, baseSpeed() * 1.6, 10);
  });
  api.on('pet:arrive', function () {      // 换成自己的布兜兜：从上面掉下来
    leaving = false; runKind = ''; speed = 0; hideBubble();
    x = area.x + area.width * rand(.2, .8) - W / 2; y = area.y - H * .3; vy = 0; setMode('fall');
    api.move(x, y);
  });
  api.on('pet:kept', function () { leaving = false; setMode('happy', 1.8); vy = -340; hearts(8, 'star'); say(g('kept'), 3600, true); });
  api.on('pet:unlock', function (names) { setMode('happy', 1.6); vy = -320; hearts(8, 'star'); say(g('unlock') + (names || []).join(' / '), 4500, true); });
  setInterval(function () { api.busy().then(function (b) { busy = b && !FAST; }); }, 20000);
  api.get().then(function (sNew) { applyState(sNew); requestAnimationFrame(step); });
})();
