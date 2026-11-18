/* ============================================================
 *  乐园：你所有的布兜兜都在一个场景里，直接用手玩
 *  - 点它：按自己的性格反应    按住：摸摸它    拖起来：拎着走，松手会掉下来
 *  - 从托盘拖吃的到它身上：喂它；扔在地上：最近的那只自己走过去吃
 *  - 甩球 / 毛线球：活泼的会追，懒的只看一眼；泡泡：它们会跳起来戳；风筝：有一只会拉着跑
 *  - 两只碰到会聊两句，最合拍的会凑到一起；晚上它们会挤在一起睡觉
 *  需要 app.js 先准备好 window.BDD（翻译、账户、后台接口）
 * ============================================================ */
(function () {
  'use strict';
  var B, park, actorsEl, fxEl, trayEl, msgEl, selEl, skyEl, farEl, groundEl, weatherEl;
  var W = 0, H = 0, GT = 0, GB = 0, SIZE = 90;
  var actors = [], balls = [], foods = [], bubbles = [], kite = null, props = [];
  var running = false, lastT = 0, raf = 0, sel = null, night = false, theme = 'meadow', visitor = false;
  var G = 1500;                                 // 重力（像素 / 秒²）
  var ENERGY = { hop: .9, zoom: 1, bounce: .85, spin: .95, sway: .5, waddle: .5, hug: .55, lean: .6, stomp: .45, wiggle: .75, tilt: .35, float: .3, peek: .3, shy: .35, purr: .25 };

  function $(s, r) { return (r || document).querySelector(s); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function t(k, v) { return B.t(k, v); }

  /* ---------- 坐标：x 0~1 是左右，d 0~1 是前后（0 远 1 近），z 是离地高度（像素） ---------- */
  function scaleAt(d) { return .62 + .55 * d; }
  function sx(x) { return x * W; }
  function sy(d) { return GT + d * (GB - GT); }
  function toWorld(X, Y) { return { x: clamp(X / W, .03, .97), d: clamp((Y - GT) / (GB - GT), 0, 1) }; }
  function parkXY(e) { var r = park.getBoundingClientRect(); return { X: e.clientX - r.left, Y: e.clientY - r.top }; }

  /* ---------- 场景 ---------- */
  var THEMES = {
    meadow: { sky: 'linear-gradient(#a9dcff, #dff3ff 70%)', far: '#b9e39f', far2: '#a6d98a', ground: 'linear-gradient(#a6d98a, #8fcd70)', props: ['tree:.13:.08:1.5', 'bush:.88:.04:.9', 'flower:.32:.6:.3', 'flower:.6:.35:.28', 'flower:.9:.82:.3', 'blanket:.7:.74:1'] },
    beach: { sky: 'linear-gradient(#a9dcff, #e6f6ff 70%)', far: '#6fc3e8', far2: '#8fd3f0', ground: 'linear-gradient(#f3d9a6, #ecc98a)', props: ['umbrella:.84:.12:1.3', 'castle:.2:.5:.7', 'shell:.55:.85:.3', 'shell:.35:.3:.25', 'blanket:.7:.74:1'] },
    snow: { sky: 'linear-gradient(#c3dcf7, #eef6ff 70%)', far: '#e3eefa', far2: '#f2f7fd', ground: 'linear-gradient(#f4f8ff, #e2ecf8)', props: ['pine:.12:.06:1.5', 'pine:.24:.0:1.1', 'snowman:.86:.22:1', 'blanket:.7:.74:1'], weather: 'snow' },
    sakura: { sky: 'linear-gradient(#ffe0ea, #fff6f9 70%)', far: '#cfe9b5', far2: '#bfe2a1', ground: 'linear-gradient(#cdebb0, #b4df92)', props: ['sakura:.14:.08:1.5', 'flower:.4:.62:.3', 'flower:.88:.4:.28', 'blanket:.7:.74:1'], weather: 'petal' },
    stars: { sky: 'radial-gradient(circle at 80% 15%, #3b4a86, #141b36 75%)', far: '#22345a', far2: '#1b2b4b', ground: 'linear-gradient(#2c4f45, #213d36)', props: ['tree:.13:.08:1.5', 'lantern:.86:.18:1', 'blanket:.7:.74:1'], dark: true }
  };
  var PROP_SVG = {
    tree: '<svg viewBox="0 0 120 150"><rect x="52" y="78" width="16" height="66" rx="6" fill="#9a6b45"/><path d="M60 8c26 0 46 18 46 42 0 22-18 38-46 38S14 72 14 50C14 26 34 8 60 8z" fill="#7cc65c"/><path d="M40 30c8-8 22-10 32-6" stroke="#9ad97c" stroke-width="6" stroke-linecap="round" fill="none"/></svg>',
    bush: '<svg viewBox="0 0 120 60"><path d="M8 56c-6-20 10-34 26-28 4-16 26-22 38-8 14-10 34 0 32 18 10 4 10 18 0 18z" fill="#76c158"/></svg>',
    flower: '<svg viewBox="0 0 30 40"><path d="M15 18v20" stroke="#5aa648" stroke-width="2.4"/><g fill="#ff9fbd"><circle cx="15" cy="9" r="5"/><circle cx="8" cy="15" r="5"/><circle cx="22" cy="15" r="5"/><circle cx="11" cy="22" r="5"/><circle cx="19" cy="22" r="5"/></g><circle cx="15" cy="16" r="4" fill="#ffd84d"/></svg>',
    umbrella: '<svg viewBox="0 0 120 150"><path d="M60 40v106" stroke="#7a5a3a" stroke-width="5"/><path d="M8 52C14 22 36 8 60 8s46 14 52 44z" fill="#ff7aa2"/><path d="M34 52C36 26 46 12 60 8c14 4 24 18 26 44" fill="#fff" opacity=".9"/></svg>',
    castle: '<svg viewBox="0 0 100 80"><path d="M10 78V40h12v8h10v-8h12v-14h12v14h12v-8h10v8h12v38z" fill="#e5bf7d"/><rect x="44" y="54" width="12" height="24" rx="6" fill="#c99a52"/><path d="M50 26V6l14 6-14 6" fill="#ff7aa2" stroke="#7a5a3a" stroke-width="2"/></svg>',
    shell: '<svg viewBox="0 0 30 24"><path d="M15 2C6 2 1 10 2 22h26C29 10 24 2 15 2z" fill="#ffd1dd"/><path d="M15 4v18M9 6l-2 16M21 6l2 16" stroke="#f3a5ba" stroke-width="1.6"/></svg>',
    pine: '<svg viewBox="0 0 100 150"><rect x="44" y="112" width="12" height="34" rx="3" fill="#8a6440"/><path d="M50 6 80 50H64l24 32H70l22 30H8l22-30H12l24-32H20z" fill="#5f9b7c"/><path d="M50 6 66 30c-6 4-10-2-16 2s-10-2-16-2z" fill="#fff"/><path d="M28 54c6 4 12-2 22 2s16-2 22-2l8 10H20z" fill="#fff" opacity=".9"/><path d="M22 86c8 4 16-2 28 2s20-2 28-2l8 10H14z" fill="#fff" opacity=".85"/></svg>',
    snowman: '<svg viewBox="0 0 80 110"><circle cx="40" cy="78" r="28" fill="#fff" stroke="#cfdcec" stroke-width="2"/><circle cx="40" cy="34" r="20" fill="#fff" stroke="#cfdcec" stroke-width="2"/><circle cx="33" cy="30" r="2.4" fill="#1f2a48"/><circle cx="47" cy="30" r="2.4" fill="#1f2a48"/><path d="M40 36l12 4-12 2z" fill="#ff9f43"/><path d="M22 52c12 6 24 6 36 0" stroke="#ec4f7c" stroke-width="6" stroke-linecap="round" fill="none"/></svg>',
    sakura: '<svg viewBox="0 0 120 150"><path d="M56 144c2-24 0-44-8-62M60 144c4-26 10-44 22-58" stroke="#8a5a45" stroke-width="10" stroke-linecap="round" fill="none"/><path d="M60 6c28 0 50 18 50 40 0 24-22 40-50 40S10 70 10 46C10 24 32 6 60 6z" fill="#ffb8cd"/><circle cx="36" cy="40" r="8" fill="#ffd6e4"/><circle cx="80" cy="30" r="7" fill="#ffd6e4"/><circle cx="66" cy="62" r="6" fill="#ff9fbd"/></svg>',
    lantern: '<svg viewBox="0 0 60 150"><path d="M30 40v106" stroke="#4a3b32" stroke-width="4"/><rect x="14" y="12" width="32" height="40" rx="8" fill="#ffd84d"/><rect x="14" y="12" width="32" height="40" rx="8" fill="none" stroke="#4a3b32" stroke-width="3"/><circle cx="30" cy="32" r="30" fill="#ffd84d" opacity=".18"/></svg>',
    blanket: '<svg viewBox="0 0 160 60"><path d="M10 50 30 6h120l-10 44z" fill="#fff"/><path d="M10 50 30 6h120l-10 44z" fill="url(#pg-check)"/><defs><pattern id="pg-check" width="20" height="20" patternUnits="userSpaceOnUse" patternTransform="skewX(-24)"><rect width="10" height="10" fill="#ff9fbd" opacity=".7"/><rect x="10" y="10" width="10" height="10" fill="#ff9fbd" opacity=".7"/></pattern></defs></svg>'
  };

  function buildScene() {
    var th = THEMES[theme] || THEMES.meadow;
    park.className = 'park theme-' + theme + (night || th.dark ? ' is-night' : '');
    skyEl.style.background = th.sky;
    // 远处：两层起伏的山 / 海
    farEl.innerHTML = '<svg viewBox="0 0 400 60" preserveAspectRatio="none"><path d="M0 34C60 6 110 8 170 26s120 4 170-10 50 6 60 10V60H0z" fill="' + th.far2 + '"/><path d="M0 44c50-16 90-14 140-2s110 8 160-6 80 0 100 6V60H0z" fill="' + th.far + '"/></svg>' +
      (theme === 'meadow' || theme === 'sakura' ? '<div class="fence"></div>' : '');
    groundEl.style.background = th.ground;
    var dim = night && !th.dark;
    if (dim) skyEl.style.background = THEMES.stars.sky;
    groundEl.style.filter = farEl.style.filter = dim ? 'brightness(.55) saturate(.8)' : '';
    // 道具也有远近，放进同一个排序层里
    props.forEach(function (p) { p.el.remove(); });
    props = (th.props || []).map(function (s) {
      var a = s.split(':'), el = document.createElement('div');
      el.className = 'pg-prop prop-' + a[0];
      el.innerHTML = PROP_SVG[a[0]] || '';
      actorsEl.appendChild(el);
      return { kind: a[0], x: +a[1], d: +a[2], k: +a[3], el: el };
    });
    weatherEl.innerHTML = '';
    var wx = th.weather;
    if (wx) for (var i = 0; i < 26; i++) {
      var f = document.createElement('i');
      f.className = 'wx wx-' + wx;
      f.style.left = rand(0, 100) + '%';
      f.style.animationDuration = rand(6, 12) + 's';
      f.style.animationDelay = -rand(0, 12) + 's';
      f.style.setProperty('--sw', rand(-40, 40) + 'px');
      weatherEl.appendChild(f);
    }
    if (night || th.dark) for (var j = 0; j < 30; j++) {
      var s = document.createElement('b');
      s.className = 'star-dot'; s.style.left = rand(0, 100) + '%'; s.style.top = rand(0, 38) + '%';
      s.style.animationDelay = -rand(0, 4) + 's';
      weatherEl.appendChild(s);
    }
    layoutProps();
  }
  function layoutProps() {
    props.forEach(function (p) {
      var sc = scaleAt(p.d) * p.k, w = SIZE * sc * (p.kind === 'blanket' ? 1.9 : 1.1);
      p.el.style.width = w + 'px';
      p.el.style.transform = 'translate(' + (sx(p.x) - w / 2) + 'px,' + (sy(p.d) - w * (p.kind === 'blanket' ? .3 : p.kind === 'flower' || p.kind === 'shell' ? 1.2 : 1.25)) + 'px)';
      p.el.style.zIndex = p.kind === 'blanket' ? 1 : Math.round(10 + p.d * 1000);
    });
  }

  /* ---------- 布兜兜 ---------- */
  function makeActor(card, i, n) {
    var id = card.doll_id, P = B.persona(id), d = B.ALL[id];
    var a = {
      id: id, code: card.code || null, card: card, move: P.move, energy: ENERGY[P.move] || .5, heart: P.heart,
      x: n > 1 ? .15 + .7 * (i / (n - 1)) + rand(-.04, .04) : .5, d: rand(.3, .9), z: 0, vz: 0,
      face: Math.random() < .5 ? -1 : 1, mode: 'idle', t: rand(.3, 2), phase: rand(0, 6), squash: 0, rot: 0, act: null, actT: 0,
      target: null, onArrive: null, bubbleT: 0, lastPlay: 0, bags: {}
    };
    var el = document.createElement('div');
    el.className = 'pa' + (card.stars > 1 ? ' st-' + card.stars : '') + (B.SECRETS[id] ? ' is-secret' : '');
    // 乐园里用没有白描边的抠图，站在场景里更自然（没有就退回网站用的那张）
    el.innerHTML = '<div class="pa-shadow"></div><div class="pa-ring"></div><div class="pa-body"><img src="images/cutouts-realistic/' + id + '.webp" alt="" draggable="false" onerror="this.onerror=null;this.src=\'' + d.img + '\'"></div>';
    actorsEl.appendChild(el);
    var bub = document.createElement('div'); bub.className = 'pa-bubble'; fxEl.appendChild(bub);
    a.el = el; a.body = el.querySelector('.pa-body'); a.shadow = el.querySelector('.pa-shadow'); a.bub = bub;
    bindActor(a);
    return a;
  }
  function line(a, cat) {
    var arr = B.persona(a.id).say[cat] || [];
    if (typeof arr === 'string') arr = [arr];
    if (!arr.length) return '';
    var bag = a.bags[cat];
    if (!bag || !bag.length) { bag = arr.map(function (_, k) { return k; }).sort(function () { return Math.random() - .5; }); a.bags[cat] = bag; }
    return arr[bag.pop()] || arr[0];
  }
  function say(a, text, ms) {
    if (!text) return;
    a.bub.textContent = text;
    a.bub.classList.remove('on'); void a.bub.offsetWidth; a.bub.classList.add('on');
    a.bubbleT = (ms || 2600) / 1000;
  }
  function hearts(a, n, icon) {
    var s = scaleAt(a.d);
    B.floatUp(fxEl, sx(a.x), sy(a.d) - a.z - SIZE * s * .7, n, { icon: icon || 'i-heart', color: [a.heart, '#ffd84d', '#ff7aa2'], mix: !icon });
  }
  function hop(a, power) { if (a.z <= 0.5) { a.vz = power || 300; a.squash = -.3; } }
  function walkTo(a, x, d, speedK, then) {
    a.target = { x: clamp(x, .04, .96), d: clamp(d, 0, 1) };
    a.speed = (.05 + a.energy * .12) * (speedK || 1);
    a.mode = 'walk'; a.onArrive = then || null;
  }
  function decide(a) {
    if (night) { goSleep(a); return; }
    var r = Math.random(), e = a.energy;
    var partner = B.DOLLS[a.id] && B.DOLLS[a.id].partner, mate = null;
    if (partner) actors.forEach(function (b) { if (b !== a && b.id === partner && b.mode !== 'held') mate = b; });
    if (mate && r < .18 && dist(a, mate) > .18) {
      walkTo(a, mate.x + (a.x < mate.x ? -.09 : .09), mate.d + rand(-.05, .05), 1, function () { chat(a, mate); });
    } else if (r < .2 + e * .5) {
      walkTo(a, rand(.06, .94), rand(.05, .98));
    } else {
      a.mode = 'idle'; a.t = rand(1.2, 3.6) * (1.4 - e * .6);
      if (Math.random() < .5) { a.act = pick(['look', 'look', 'hop', 'wiggle']); a.actT = .8; if (a.act === 'hop') hop(a, 200 + e * 160); }
      if (Math.random() < .14) say(a, line(a, 'idle'));
    }
  }
  function dist(a, b) { var dx = a.x - b.x, dd = (a.d - b.d) * .6; return Math.sqrt(dx * dx + dd * dd); }
  function chat(a, b) {
    if (!b || b.mode === 'held' || b.mode === 'sleep' || a.mode === 'held' || (b.mode === 'walk' && b.onArrive)) return;
    a.face = b.x > a.x ? 1 : -1; b.face = a.x > b.x ? 1 : -1;
    a.mode = 'talk'; a.t = 3.2; b.mode = 'talk'; b.t = 3.2; b.target = null;
    say(a, line(a, Math.random() < .5 ? 'pokes' : 'idle'), 2200);
    setTimeout(function () { if (b.mode === 'talk') { say(b, line(b, 'pokes'), 2200); hop(b, 160); } }, 1300);
  }
  function goSleep(a) {
    var spot = { x: .3 + (actors.indexOf(a) % 5) * .09 + rand(-.02, .02), d: .55 + (Math.floor(actors.indexOf(a) / 5)) * .12 };
    walkTo(a, spot.x, spot.d, .6, function () { a.mode = 'sleep'; a.t = 999; });
  }

  /* ---------- 每一帧 ---------- */
  function step(now) {
    if (!running) return;
    var dt = Math.min(.05, (now - lastT) / 1000 || .016); lastT = now;
    actors.forEach(function (a) { updateActor(a, dt); });
    balls.forEach(function (b) { updateBall(b, dt); });
    updateBubbles(dt); updateKite(dt);
    if ((step.pt = (step.pt || 0) + dt) > 1.5) { step.pt = 0; patrolFood(); }
    // 偶尔两只挨着的会聊两句
    if (!night && Math.random() < dt * .35) {
      var idle = actors.filter(function (a) { return a.mode === 'idle'; });
      for (var i = 0; i < idle.length; i++) for (var j = i + 1; j < idle.length; j++) if (dist(idle[i], idle[j]) < .14) { chat(idle[i], idle[j]); i = idle.length; break; }
    }
    actors.forEach(render);
    balls.forEach(renderBall);
    raf = requestAnimationFrame(step);
  }
  function updateActor(a, dt) {
    if (a.bubbleT > 0) { a.bubbleT -= dt; if (a.bubbleT <= 0) a.bub.classList.remove('on'); }
    if (a.actT > 0) { a.actT -= dt; if (a.actT <= 0) a.act = null; }
    a.squash *= Math.pow(.02, dt);
    if (a.mode !== 'held' && (a.z > 0 || a.vz !== 0)) {
      a.vz -= G * dt; a.z += a.vz * dt;
      if (a.z <= 0) {
        if (a.vz < -500) { a.squash = .35; if (a.dropped) { say(a, pick(t('dropLines'))); hearts(a, 2, 'i-star'); } }
        else if (a.vz < -200) a.squash = .18;
        a.z = 0; a.vz = 0; a.dropped = false;
        if (a.mode === 'fall') { a.mode = 'idle'; a.t = rand(.6, 1.4); }
      }
    }
    switch (a.mode) {
      case 'idle': a.t -= dt; if (a.t <= 0) decide(a); break;
      case 'walk': case 'chase': case 'kite':
        var tg = a.mode === 'chase' ? a.chaseBall : a.target;
        if (a.mode === 'kite') { if ((a.t -= dt) <= 0) { a.mode = 'idle'; a.t = 1; kiteEnd(); break; } if (!a.target || near(a, a.target, .03)) a.target = { x: a.x < .5 ? rand(.65, .94) : rand(.06, .35), d: rand(.2, .9) }; tg = a.target; }
        if (a.mode === 'chase') { if (!tg || (a.t -= dt) <= 0) { a.mode = 'idle'; a.t = rand(.5, 1.5); break; } }
        var dx = tg.x - a.x, dd = tg.d - a.d, L = Math.sqrt(dx * dx + dd * dd * .36), v = a.speed * dt * (a.mode === 'chase' ? 2.1 : a.mode === 'kite' ? 1.8 : 1);
        if (Math.abs(dx) > .004) a.face = dx > 0 ? 1 : -1;
        a.phase += dt * (6 + a.energy * 8) * (a.mode === 'walk' ? 1 : 1.6);
        if (a.mode === 'chase' && L < .05 && tg.z < 30) { kick(a, tg); break; }
        if (L <= v) { a.x = tg.x; a.d = tg.d; if (a.mode === 'walk') { a.mode = 'idle'; a.t = rand(.8, 2.6); var f = a.onArrive; a.onArrive = null; if (f) f(); } }
        else { a.x += dx / L * v; a.d += dd / L * v * .6 / .36 * .36; }
        break;
      case 'eat': case 'talk': case 'pet': case 'react':
        a.t -= dt;
        if (a.mode === 'pet' && (a.petTick = (a.petTick || 0) - dt) <= 0) { a.petTick = .3; hearts(a, 1); }
        if (a.mode === 'eat' && (a.eatTick = (a.eatTick || 0) - dt) <= 0) { a.eatTick = .25; crumbs(a); }
        if (a.t <= 0 && a.mode !== 'pet') { a.mode = 'idle'; a.t = rand(.5, 1.6); }
        break;
      case 'sleep':
        if ((a.zzT = (a.zzT || 0) - dt) <= 0) { a.zzT = 1.6; zzz(a); }
        if (a.wakeT > 0 && (a.wakeT -= dt) <= 0) { a.mode = 'sleep'; }
        break;
    }
  }
  function near(a, p, r) { return Math.abs(a.x - p.x) < r && Math.abs(a.d - p.d) < r * 1.6; }
  function render(a) {
    var s = scaleAt(a.d), X = sx(a.x), Y = sy(a.d), sz = SIZE * s;
    var moving = a.mode === 'walk' || a.mode === 'chase' || a.mode === 'kite';
    var bob = 0, rot = 0, sqx = 1 + a.squash, sqy = 1 - a.squash;
    if (moving) {
      var ph = a.phase, k = { hop: [14, 3], zoom: [7, 5], bounce: [10, 4], spin: [12, 4], waddle: [3, 9], stomp: [4, 3], float: [0, 2], wiggle: [6, 7] }[a.move] || [6, 5];
      bob = Math.abs(Math.sin(ph)) * k[0] * s; rot = Math.sin(ph) * k[1];
      if (a.move === 'float') bob = 10 + Math.sin(ph * .5) * 6;
    } else if (a.mode === 'sleep') { rot = 8; sqy = 1 - .03 * (1 + Math.sin(performance.now() / 600)); sqx = 1 + .02 * (1 + Math.sin(performance.now() / 600)); }
    else if (a.mode === 'eat') { sqy = 1 - .06 * Math.abs(Math.sin(performance.now() / 90)); }
    else if (a.mode === 'pet') { rot = Math.sin(performance.now() / 160) * 6; sqx = 1.04; sqy = .96; }
    else if (a.mode === 'held') { rot = a.rot; }
    else if (a.act === 'look') rot = Math.sin(a.actT * 6) * 8;
    else if (a.act === 'wiggle') rot = Math.sin(a.actT * 20) * 10;
    else bob = Math.sin(performance.now() / 700 + a.phase) * 1.5;
    a.el.style.width = a.el.style.height = sz + 'px';
    a.el.style.transform = 'translate(' + (X - sz / 2) + 'px,' + (Y - sz) + 'px)';
    a.el.style.zIndex = Math.round(10 + a.d * 1000);
    a.body.style.transform = 'translateY(' + (-(a.z + bob)) + 'px) rotate(' + rot.toFixed(1) + 'deg) scale(' + (sqx * a.face).toFixed(3) + ',' + sqy.toFixed(3) + ')';
    var sh = clamp(1 - a.z / 260, .35, 1);
    a.shadow.style.transform = 'scale(' + sh.toFixed(2) + ')'; a.shadow.style.opacity = (.55 * sh).toFixed(2);
    if (a.bubbleT > 0) {
      var bw = a.bub.offsetWidth || 120, bx = clamp(X, bw / 2 + 12, W - bw / 2 - 12), by = Math.max(a.bub.offsetHeight + 6, Y - a.z - sz * .92);
      a.bub.style.transform = 'translate(-50%,-100%) translate(' + bx + 'px,' + by + 'px)'; a.bub.style.zIndex = 2000;
    }
  }

  /* ---------- 小动作的特效 ---------- */
  function crumbs(a) {
    var s = scaleAt(a.d), c = document.createElement('i');
    c.className = 'crumb'; c.style.left = (sx(a.x) + rand(-10, 10) * s) + 'px'; c.style.top = (sy(a.d) - SIZE * s * .45) + 'px';
    c.style.setProperty('--dx', rand(-26, 26) + 'px');
    fxEl.appendChild(c); setTimeout(function () { c.remove(); }, 700);
  }
  function zzz(a) {
    var s = scaleAt(a.d), z = document.createElement('b');
    z.className = 'zz'; z.textContent = 'z'; z.style.left = (sx(a.x) + SIZE * s * .25) + 'px'; z.style.top = (sy(a.d) - SIZE * s * .9) + 'px';
    fxEl.appendChild(z); setTimeout(function () { z.remove(); }, 2200);
  }
  function toast(text, ms) {
    msgEl.textContent = text; msgEl.classList.remove('on'); void msgEl.offsetWidth; msgEl.classList.add('on');
    clearTimeout(toast._t); toast._t = setTimeout(function () { msgEl.classList.remove('on'); }, ms || 2600);
  }

  /* ---------- 摸 / 陪玩：加亲密度（每只每天有上限） ---------- */
  function playLove(a) {
    if (visitor || !a.code || !B.state.user || !B.state.api.play) return;
    var now = Date.now(); if (now - a.lastPlay < 3500) return; a.lastPlay = now;
    B.state.api.play(a.code).then(function (r) {
      if (r && r.status === 'ok') { a.card.love = r.love; hearts(a, 4); if (sel === a) renderSel(); }
      else if (r && r.status === 'tired' && !a.toldTired) { a.toldTired = true; say(a, t('playTired')); }
    }, function () { /* ignore */ });
  }

  /* ---------- 手指操作布兜兜 ---------- */
  function bindActor(a) {
    var st = null;
    a.el.addEventListener('pointerdown', function (e) {
      e.preventDefault(); e.stopPropagation();
      try { a.el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      var p = parkXY(e);
      st = { X: p.X, Y: p.Y, t: Date.now(), drag: false, lastX: p.X, vx: 0 };
      st.timer = setTimeout(function () { if (st && !st.drag) { st.pet = true; a.prevMode = a.mode === 'sleep' ? 'sleep' : null; a.mode = 'pet'; a.t = 99; a.target = null; say(a, line(a, 'pet')); } }, 420);
    });
    a.el.addEventListener('pointermove', function (e) {
      if (!st) return;
      var p = parkXY(e);
      if (!st.drag && !st.pet && Math.abs(p.X - st.X) + Math.abs(p.Y - st.Y) > 10) {
        st.drag = true; clearTimeout(st.timer);
        a.mode = 'held'; a.target = null; a.vz = 0; a.chaseBall = null;
        a.el.classList.add('held');
      }
      if (st.drag) {
        var w = toWorld(p.X, p.Y + 24);
        a.x = w.x; if (p.Y + 24 > GT) a.d = w.d;
        a.z = Math.max(14, sy(a.d) - (p.Y + 24));
        st.vx = (p.X - st.lastX); st.lastX = p.X;
        a.rot = clamp(a.rot * .7 + st.vx * -1.2, -28, 28);
      }
    });
    function end() {
      if (!st) return;
      clearTimeout(st.timer);
      var s0 = st; st = null;
      a.el.classList.remove('held');
      if (s0.drag) { a.mode = 'fall'; a.rot = 0; a.dropped = a.z > 60; a.vz = 0; return; }
      if (s0.pet) { a.mode = 'idle'; a.t = rand(.6, 1.2); playLove(a); return; }
      tapActor(a);
    }
    a.el.addEventListener('pointerup', end);
    a.el.addEventListener('pointercancel', end);
  }
  function tapActor(a) {
    select(a);
    if (a.mode === 'sleep') { a.mode = 'react'; a.t = 2.4; hop(a, 260); say(a, line(a, 'wake')); setTimeout(function () { if (night && a.mode !== 'held') goSleep(a); }, 6000); return; }
    a.mode = 'react'; a.t = .9; a.target = null;
    var e = a.energy;
    if (a.move === 'spin' || a.move === 'hop' || a.move === 'zoom' || a.move === 'bounce') hop(a, 320 + e * 120);
    else if (a.move === 'shy') { a.face *= -1; hop(a, 120); }
    else if (a.move === 'stomp') { hop(a, 220); }
    else { a.act = a.move === 'wiggle' ? 'wiggle' : 'look'; a.actT = .8; hop(a, 140); }
    say(a, line(a, 'pokes'));
    hearts(a, 2);
  }

  /* ---------- 选中：下面显示名字和「更多」 ---------- */
  function select(a) {
    if (sel) sel.el.classList.remove('sel');
    sel = a; a.el.classList.add('sel'); renderSel();
  }
  function renderSel() {
    if (!sel) { selEl.hidden = true; return; }
    var c = sel.card, d = B.ALL[sel.id], li = B.loveInfo(c.love || 0);
    selEl.hidden = false;
    selEl.innerHTML = '<b>' + B.esc(c.pet_name || B.L(d.name)) + '</b> ' + B.starTag(c.stars || 1) +
      (visitor ? '' : '<span class="sel-love">' + B.esc(t('loveLv', { lv: li.lv })) + '</span>') +
      (visitor || !sel.code ? '' : '<button class="link-btn" data-sel-more>' + B.esc(t('morePanel')) + '</button>');
  }

  /* ---------- 球 / 毛线球 ---------- */
  function spawnBall(kind, x, d, z, vx, vd, vz) {
    var b = balls.filter(function (q) { return q.kind === kind; })[0];
    if (!b) {
      b = { kind: kind, el: document.createElement('div'), spin: 0 };
      b.el.className = 'pg-ball ball-' + kind;
      b.el.innerHTML = kind === 'yarn' ? B.ITEM_SVG.yarn : '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" fill="#ff7aa2"/><path d="M4 18c10 6 22 6 32 0" stroke="#fff" stroke-width="4" fill="none"/><circle cx="14" cy="12" r="4" fill="#fff" opacity=".6"/></svg>';
      actorsEl.appendChild(b.el); balls.push(b);
    }
    b.x = x; b.d = d; b.z = z; b.vx = vx; b.vd = vd; b.vz = vz; b.kicks = 0;
    // 谁来追：活泼的一定追，普通的看心情，懒的只看一眼（三花遇到毛线球例外）
    actors.forEach(function (a) {
      if (a.mode === 'held' || a.mode === 'sleep' || a.mode === 'eat') return;
      var p = a.energy + (kind === 'yarn' && (a.id === 'secret_cat' || a.id === 'siamese') ? .6 : 0);
      if (Math.random() < p - .15) setTimeout(function () { if (a.mode === 'held') return; a.mode = 'chase'; a.chaseBall = b; a.speed = .05 + a.energy * .12; a.t = 9; }, rand(80, 600) * (1.3 - a.energy));
      else { a.face = b.x > a.x ? 1 : -1; if (Math.random() < .35) say(a, a.energy < .4 ? '……' : line(a, 'idle')); }
    });
  }
  function updateBall(b, dt) {
    b.x += b.vx * dt; b.d += b.vd * dt;
    if (b.x < .03 || b.x > .97) { b.vx *= -.7; b.x = clamp(b.x, .03, .97); }
    if (b.d < 0 || b.d > 1) { b.vd *= -.7; b.d = clamp(b.d, 0, 1); }
    if (b.z > 0 || b.vz) {
      b.vz -= G * dt; b.z += b.vz * dt;
      if (b.z <= 0) { b.z = 0; b.vz = Math.abs(b.vz) > 120 ? -b.vz * (b.kind === 'yarn' ? .25 : .55) : 0; }
    }
    if (b.z <= 0) { var f = Math.pow(b.kind === 'yarn' ? .12 : .3, dt); b.vx *= f; b.vd *= f; }
    b.spin += b.vx * dt * 900;
  }
  function renderBall(b) {
    var s = scaleAt(b.d), sz = SIZE * .34 * s;
    b.el.style.width = b.el.style.height = sz + 'px';
    b.el.style.transform = 'translate(' + (sx(b.x) - sz / 2) + 'px,' + (sy(b.d) - sz - b.z) + 'px) rotate(' + (b.spin % 360).toFixed(0) + 'deg)';
    b.el.style.zIndex = Math.round(10 + b.d * 1000 + 1);
    b.el.style.setProperty('--sh', clamp(1 - b.z / 200, .3, 1).toFixed(2));
  }
  function kick(a, b) {
    b.vx = a.face * rand(.25, .55); b.vd = rand(-.3, .3); b.vz = rand(260, 480); b.kicks++;
    hop(a, 260 + a.energy * 150);
    a.mode = 'react'; a.t = rand(.4, .9);
    if (Math.random() < .5) say(a, pick(t('playLines')), 1600);
    playLove(a);
    // 其他追球的看到球飞了，继续追
    actors.forEach(function (o) { if (o !== a && o.mode === 'chase') o.t = Math.max(o.t, 3); });
  }

  /* ---------- 泡泡：它们跳起来戳 ---------- */
  function blowBubbles(x, d) {
    for (var i = 0; i < 7; i++) {
      var el = document.createElement('i'); el.className = 'pg-bubble'; fxEl.appendChild(el);
      bubbles.push({ x: clamp(x + rand(-.12, .12), .05, .95), d: clamp(d + rand(-.1, .1), .05, .95), h: rand(30, 90), vh: rand(18, 34), ph: rand(0, 6), el: el, life: rand(7, 11) });
    }
    actors.forEach(function (a) { if (a.mode !== 'held' && a.mode !== 'sleep' && Math.random() < a.energy + .1) { a.mode = 'idle'; a.t = rand(.2, 1); a.wantsBubble = true; } });
  }
  function updateBubbles(dt) {
    for (var i = bubbles.length - 1; i >= 0; i--) {
      var q = bubbles[i]; q.h += q.vh * dt; q.ph += dt * 2; q.life -= dt;
      var X = sx(q.x + Math.sin(q.ph) * .01), Y = sy(q.d) - q.h, s = scaleAt(q.d);
      q.el.style.transform = 'translate(' + X + 'px,' + Y + 'px) scale(' + s.toFixed(2) + ')';
      var popped = false;
      actors.forEach(function (a) {
        if (popped || !a.wantsBubble || a.mode === 'held' || a.mode === 'sleep') return;
        if (a.mode === 'idle' && !a.target && Math.abs(a.x - q.x) > .03) walkTo(a, q.x, q.d, 1.6);
        if (Math.abs(a.x - q.x) < .05 && Math.abs(a.d - q.d) < .08) {
          if (a.z <= .5) hop(a, Math.min(720, 300 + q.h * 3.2));
          if (a.z + SIZE * scaleAt(a.d) * .8 > q.h) { popped = true; a.wantsBubble = Math.random() < .6; playLove(a); }
        }
      });
      if (popped || q.life <= 0 || q.h > H) {
        q.el.classList.add('pop'); (function (el) { setTimeout(function () { el.remove(); }, 260); })(q.el);
        bubbles.splice(i, 1);
      }
    }
    if (!bubbles.length) actors.forEach(function (a) { a.wantsBubble = false; });
  }

  /* ---------- 风筝：有一只拉着跑 ---------- */
  function flyKite() {
    var runners = actors.filter(function (a) { return a.mode !== 'held' && a.mode !== 'sleep'; }).sort(function (p, q) { return q.energy - p.energy; });
    if (!runners.length) return;
    var a = runners[0];
    if (!kite) { kite = { el: document.createElement('div'), line: document.createElementNS('http://www.w3.org/2000/svg', 'svg') }; kite.el.className = 'pg-kite'; kite.el.innerHTML = B.ITEM_SVG.kite; kite.line.setAttribute('class', 'pg-kite-line'); fxEl.appendChild(kite.line); fxEl.appendChild(kite.el); }
    kite.a = a; kite.kx = sx(a.x); kite.ky = GT * .4; kite.el.style.display = kite.line.style.display = '';
    a.mode = 'kite'; a.t = 11; a.target = null; a.speed = .05 + a.energy * .12;
    say(a, pick(t('playLines')));
    playLove(a);
  }
  function updateKite(dt) {
    if (!kite || !kite.a) return;
    var a = kite.a, s = scaleAt(a.d), hx = sx(a.x), hy = sy(a.d) - a.z - SIZE * s * .55;
    var tx = hx - a.face * W * .18, ty = Math.max(24, GT * .35 + Math.sin(performance.now() / 700) * 18);
    kite.kx += (tx - kite.kx) * Math.min(1, dt * 1.6); kite.ky += (ty - kite.ky) * Math.min(1, dt * 1.6);
    kite.el.style.transform = 'translate(' + (kite.kx - 22) + 'px,' + (kite.ky - 22) + 'px) rotate(' + (Math.sin(performance.now() / 400) * 12) + 'deg)';
    kite.line.setAttribute('viewBox', '0 0 ' + W + ' ' + H); kite.line.setAttribute('width', W); kite.line.setAttribute('height', H);
    kite.line.innerHTML = '<path d="M' + hx + ' ' + hy + ' Q' + ((hx + kite.kx) / 2) + ' ' + (Math.max(hy, kite.ky) + 30) + ' ' + kite.kx + ' ' + (kite.ky + 18) + '" stroke="#1f2a48" stroke-width="1.4" fill="none" opacity=".55"/>';
    if (a.mode !== 'kite') kiteEnd();
  }
  function kiteEnd() { if (kite) { kite.a = null; kite.el.style.display = kite.line.style.display = 'none'; } }

  /* ---------- 吃的：拖到它身上，或扔在地上 ---------- */
  function feed(a, id, food) {
    if (visitor || !B.state.user) { toast(t('playLogin')); if (food) removeFood(food); return; }
    if (!a.code) return;
    a.mode = 'eat'; a.t = 1.8; a.target = null;
    var it = B.shopList().filter(function (x) { return x.id === id; })[0];
    B.state.api.giveItem(a.code, id).then(function (r) {
      if (food) removeFood(food);
      if (!r || r.status !== 'ok') { a.mode = 'idle'; a.t = .5; toast(r && r.status === 'not_enough' ? t('notEnough') : t('netError')); return; }
      a.card.love = r.love; B.setPoints(r.points, -(it ? it.price : 0)); updatePts();
      say(a, pick(t('eatLines'))); hearts(a, 5);
      if (sel === a) renderSel();
    }, function () { if (food) removeFood(food); a.mode = 'idle'; toast(t('netError')); });
  }
  function dropFood(id, x, d) {
    var el = document.createElement('div'); el.className = 'pg-food'; el.innerHTML = B.ITEM_SVG[id] || '';
    actorsEl.appendChild(el);
    var f = { id: id, x: x, d: d, el: el };
    var s = scaleAt(d), sz = SIZE * .32 * s;
    el.style.width = el.style.height = sz + 'px'; el.style.transform = 'translate(' + (sx(x) - sz / 2) + 'px,' + (sy(d) - sz) + 'px)'; el.style.zIndex = Math.round(10 + d * 1000);
    foods.push(f);
    assignFood(f);
  }
  // 找离吃的最近、有空的那只走过去；路上被打断了，下面的巡查会重新派一只
  function assignFood(f) {
    var best = null, bd = 9;
    actors.forEach(function (a) { if (a.mode !== 'idle' && a.mode !== 'walk' && a.mode !== 'talk') return; var q = Math.abs(a.x - f.x) + Math.abs(a.d - f.d) * .6; if (q < bd) { bd = q; best = a; } });
    f.claimer = best; f.since = performance.now();
    if (!best) return;
    walkTo(best, f.x + (best.x < f.x ? -.03 : .03), f.d, 1.7, function () { best.face = f.x > best.x ? 1 : -1; f.eating = true; feed(best, f.id, f); });
  }
  function patrolFood() {
    foods.forEach(function (f) {
      if (f.eating) return;
      var c = f.claimer;
      if (!c || c.mode !== 'walk' || !c.onArrive || performance.now() - f.since > 15000) assignFood(f);
    });
  }
  function removeFood(f) { var i = foods.indexOf(f); if (i >= 0) foods.splice(i, 1); f.el.remove(); }

  /* ---------- 托盘：拖出来用 ---------- */
  function ownedToys() { var own = (B.state.game && B.state.game.bgs) || []; return own; }
  function renderTray() {
    var pts = B.state.game ? B.state.game.points : null;
    var foodsHtml = B.shopList().filter(function (it) { return it.kind === 'food'; }).map(function (it) {
      return '<button class="tray-item" data-food="' + it.id + '">' + B.ITEM_SVG[it.id] + '<small>' + it.price + '</small></button>';
    }).join('');
    var own = ownedToys();
    var toysHtml = '<button class="tray-item" data-toy="ball"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="15" fill="#ff7aa2"/><path d="M6 18c9 5 19 5 28 0" stroke="#fff" stroke-width="3.6" fill="none"/></svg><small>' + B.esc(t('ballFree')) + '</small></button>' +
      B.shopList().filter(function (it) { return it.kind === 'toy'; }).map(function (it) {
        var has = own.indexOf(it.id) >= 0;
        return '<button class="tray-item' + (has ? '' : ' locked') + '" data-toy="' + it.id + '"' + (has ? '' : ' data-price="' + it.price + '"') + '>' + B.ITEM_SVG[it.id] + '<small>' + (has ? B.esc(t('it_' + it.id)) : it.price) + '</small></button>';
      }).join('');
    trayEl.innerHTML = '<div class="tray-group"><span>' + B.esc(t('shopFood')) + '</span><div>' + foodsHtml + '</div></div>' +
      '<div class="tray-group"><span>' + B.esc(t('shopToy')) + '</span><div>' + toysHtml + '</div></div>' +
      '<div class="tray-group tray-theme"><span>' + B.esc(t('themeBtn')) + '</span><div><button class="tray-item" data-theme><span class="bg-swatch bg-bg_' + theme + '"></span><small>' + B.esc(t('it_bg_' + theme)) + '</small></button></div></div>';
    updatePts();
  }
  function updatePts() {
    var el = $('#play-pts'); if (!el) return;
    el.hidden = visitor || !B.state.game;
    if (B.state.game) el.innerHTML = B.esc(t('walletTitle')) + ' <b>' + B.state.game.points + '</b>';
  }
  function bindTray() {
    var drag = null;
    trayEl.addEventListener('pointerdown', function (e) {
      var it = e.target.closest('.tray-item'); if (!it) return;
      e.preventDefault();
      if (it.hasAttribute('data-theme')) { cycleTheme(); return; }
      var toy = it.getAttribute('data-toy'), food = it.getAttribute('data-food');
      if (toy && it.hasAttribute('data-price')) { askBuyToy(toy, +it.getAttribute('data-price')); return; }
      if (toy === 'bubbles') { var w = { x: rand(.3, .7), d: rand(.4, .8) }; blowBubbles(w.x, w.d); return; }
      if (toy === 'kite') { flyKite(); return; }
      if (food) {
        if (visitor || !B.state.user) { toast(t('playLogin')); return; }
        var fi = B.shopList().filter(function (x) { return x.id === food; })[0];
        if (B.state.game && fi && B.state.game.points < fi.price) { toast(t('notEnough')); it.classList.add('shake'); setTimeout(function () { it.classList.remove('shake'); }, 400); return; }
      }
      var g = document.createElement('div'); g.className = 'tray-ghost'; g.innerHTML = it.querySelector('svg').outerHTML; document.body.appendChild(g);
      drag = { toy: toy, food: food, g: g, pts: [] };
      moveGhost(e);
      try { trayEl.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    });
    function moveGhost(e) {
      if (!drag) return;
      drag.g.style.transform = 'translate(' + (e.clientX - 24) + 'px,' + (e.clientY - 24) + 'px)';
      drag.pts.push({ x: e.clientX, y: e.clientY, t: performance.now() }); if (drag.pts.length > 6) drag.pts.shift();
    }
    trayEl.addEventListener('pointermove', moveGhost);
    function up(e) {
      if (!drag) return;
      var dg = drag; drag = null; dg.g.remove();
      var r = park.getBoundingClientRect(), X = e.clientX - r.left, Y = e.clientY - r.top;
      if (X < 0 || X > W || Y < 0 || Y > H) return;
      if (dg.food) {
        var hit = hitActor(e.clientX, e.clientY);
        if (hit) { hit.face = 1; feed(hit, dg.food); return; }
        var w = toWorld(X, Math.max(Y, GT + 4)); dropFood(dg.food, w.x, w.d); return;
      }
      if (dg.toy) {
        var p0 = dg.pts[0], p1 = dg.pts[dg.pts.length - 1], dtt = Math.max(16, p1.t - p0.t) / 1000;
        var vx = (p1.x - p0.x) / dtt, vy = (p1.y - p0.y) / dtt;
        var w2 = toWorld(X, Math.max(Y, GT + 4));
        spawnBall(dg.toy, w2.x, w2.d, Math.max(30, GT + 4 - Y + 40), clamp(vx / W * .8, -1.6, 1.6), clamp(vy / (GB - GT) * .35, -1.2, 1.2), clamp(260 - vy * .25, 120, 900));
      }
    }
    trayEl.addEventListener('pointerup', up);
    trayEl.addEventListener('pointercancel', function () { if (drag) { drag.g.remove(); drag = null; } });
  }
  function hitActor(cx, cy) {
    var best = null;
    actors.forEach(function (a) {
      var r = a.body.getBoundingClientRect();
      if (cx > r.left && cx < r.right && cy > r.top && cy < r.bottom && (!best || a.d > best.d)) best = a;
    });
    return best;
  }
  function askBuyToy(id, price) {
    if (visitor || !B.state.user) { toast(t('playLogin')); return; }
    msgEl.innerHTML = B.esc(t('buyToyAsk', { name: t('it_' + id), p: price })) + ' <button class="btn btn-buy mini" data-buy-toy="' + id + '">' + B.esc(t('buy')) + '</button>';
    msgEl.classList.remove('on'); void msgEl.offsetWidth; msgEl.classList.add('on');
    clearTimeout(toast._t); toast._t = setTimeout(function () { msgEl.classList.remove('on'); }, 6000);
  }
  function buyToy(id) {
    B.state.api.buyBg(id).then(function (r) {
      if (!r || r.status !== 'ok') { toast(r && r.status === 'not_enough' ? t('notEnough') : t('netError')); return; }
      var it = B.shopList().filter(function (x) { return x.id === id; })[0];
      B.state.game.bgs = (B.state.game.bgs || []).concat(id);
      B.setPoints(r.points, -(it ? it.price : 0));
      renderTray(); toast(t('bought'));
    }, function () { toast(t('netError')); });
  }
  function themes() {
    var own = ((B.state.game && B.state.game.bgs) || []).filter(function (x) { return x.indexOf('bg_') === 0; }).map(function (x) { return x.slice(3); });
    return ['meadow'].concat(own.filter(function (x) { return x !== 'meadow' && THEMES[x]; }));
  }
  function cycleTheme() {
    var list = themes();
    if (list.length < 2) { toast(t('themeMore')); return; }
    theme = list[(list.indexOf(theme) + 1) % list.length];
    try { localStorage.setItem('bdd_park_theme', theme); } catch (e) { /* ignore */ }
    buildScene(); renderTray();
  }

  /* ---------- 开始 / 结束 ---------- */
  function measure() {
    var r = park.getBoundingClientRect();
    W = r.width; H = r.height; GT = H * .42; GB = H * .95;
    SIZE = clamp(Math.min(W * .3, H * .36), 96, 175);
    groundEl.style.top = GT + 'px';
    farEl.style.top = (GT - 40) + 'px';
    layoutProps();
  }
  function populate() {
    actors.forEach(function (a) { a.el.remove(); a.bub.remove(); });
    actors = []; sel = null; selEl.hidden = true;
    var cards = (B.state.cards || []).filter(function (c) { return (c.state || 'active') === 'active' && B.ALL[c.doll_id]; })
      .sort(function (a, b) { return (b.stars || 1) - (a.stars || 1); }).slice(0, 16);
    visitor = !B.state.user || !cards.length;
    if (visitor) {
      var ids = Object.keys(B.DOLLS).sort(function () { return Math.random() - .5; }).slice(0, 5);
      cards = ids.map(function (id) { return { doll_id: id, stars: 1, love: 0 }; });
    }
    $('#play-visitor').hidden = !visitor;
    cards.forEach(function (c, i) { actors.push(makeActor(c, i, cards.length)); });
    if (night) actors.forEach(function (a) { a.mode = 'sleep'; a.x = .3 + (actors.indexOf(a) % 5) * .09; a.d = .55 + Math.floor(actors.indexOf(a) / 5) * .12; });
  }
  function start() {
    B = window.BDD; if (!B) return;
    park = $('#park'); actorsEl = $('#park-actors'); fxEl = $('#park-fx'); trayEl = $('#tray'); msgEl = $('#park-msg'); selEl = $('#play-sel');
    skyEl = $('#park-sky'); farEl = $('#park-far'); groundEl = $('#park-ground'); weatherEl = $('#park-weather');
    if (!park.dataset.bound) {
      park.dataset.bound = '1'; bindTray();
      window.addEventListener('resize', function () { if (running) measure(); });
      selEl.addEventListener('click', function (e) { if (e.target.closest('[data-sel-more]') && sel) B.openSheet(sel.id, sel.code); });
      msgEl.addEventListener('click', function (e) { var b = e.target.closest('[data-buy-toy]'); if (b) { msgEl.classList.remove('on'); buyToy(b.getAttribute('data-buy-toy')); } });
      park.addEventListener('pointerdown', function (e) { if (!e.target.closest('.pa') && sel) { sel.el.classList.remove('sel'); sel = null; selEl.hidden = true; } });
    }
    var h = new Date().getHours();
    night = /[?&]night=1/.test(location.search) || h >= 21 || h < 6;
    try { theme = localStorage.getItem('bdd_park_theme') || 'meadow'; } catch (e) { theme = 'meadow'; }
    if (themes().indexOf(theme) < 0) theme = 'meadow';
    measure(); buildScene(); populate(); renderTray();
    $('#play-sub').textContent = night ? t('playNight') : t('playSub');
    balls.forEach(function (b) { b.el.remove(); }); balls = [];
    if (!running) { running = true; lastT = performance.now(); raf = requestAnimationFrame(step); }
  }
  function stop() { running = false; cancelAnimationFrame(raf); kiteEnd(); }
  window.Playground = { start: start, stop: stop, refresh: function () { if (running) { renderTray(); updatePts(); } }, _actors: function () { return actors; } };
})();
