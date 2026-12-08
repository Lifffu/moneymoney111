/* 像素皮肤：布兜兜大作战默认的画风
 * - 5 套主题（草莓奶糖 / 薄荷汽水 / 星空夜 / 奶油可可 / 海盐苏打）+「经典」（原来的高清画风）
 * - 主题存在 localStorage 的 bdd_brawl_theme 里；换主题会重新载入
 * - 角色、怪物、背景都用 pixelart.js 画；动作是一帧帧的像素画（走路、攻击、投掷、施法、受伤、欢呼）
 * - 把 art.js 的图标、怪物、背景换成像素版，ui.js 不用知道细节
 */
(function () {
  'use strict';
  var P = window.BDD_PIXELART, A = window.BDD_GAME_ART;
  var KEY = 'bdd_brawl_theme';
  // 框的颜色：[里面, 边, 亮边, 暗边, 最外描边]
  var THEMES = {
    pink:  { nm: { zh: '草莓奶糖', en: 'Strawberry Milk', fr: 'Fraise au lait' }, bg: '#fde3ee', bg2: '#fbd8e7', ink: '#6b3f8a', soft: '#b9a0cc', scene: 'dream',
             panel: ['#fff5fa', '#d9b2ef', '#ffffff', '#f3dcec', '#6b3f8a'], inset: ['#f6e7f4', '#e6cdef', '#ead4ec', '#fffafd', '#c9a4e0'],
             a: ['#ffc4da', '#ff8fb8', '#ffe6f0', '#f6a3c4', '#8a3a64'], b: ['#dbeaff', '#93b8f4', '#f3f8ff', '#bcd3fa', '#3b5a96'], go: ['#cdf6e0', '#72d2a2', '#efFff6', '#a8e8c6', '#2f6b55'], hp: ['#5fd69a', '#ff7fae'] },
    mint:  { nm: { zh: '薄荷汽水', en: 'Mint Soda', fr: 'Soda menthe' }, bg: '#dcf5ec', bg2: '#cfefe3', ink: '#2f6158', soft: '#9cc4b8', scene: 'day',
             panel: ['#f5fffb', '#9fe0c8', '#ffffff', '#dcf3ea', '#2f6158'], inset: ['#e6f6f0', '#c4e8da', '#d4eee4', '#f8fffc', '#8fcbb6'],
             a: ['#ffd0c0', '#ff9c80', '#ffe8e0', '#f6b4a0', '#8a3f2a'], b: ['#d6f0ff', '#7cc4ec', '#f0faff', '#b0dcf4', '#2a5f80'], go: ['#fff1a8', '#f2c94a', '#fffbe0', '#f6dc80', '#7a5a10'], hp: ['#4cc98a', '#ff7f6a'] },
    night: { nm: { zh: '星空夜', en: 'Starry Night', fr: 'Nuit étoilée' }, bg: '#1a1433', bg2: '#211a40', ink: '#f2ecff', soft: '#8a80b8', scene: 'night', dark: true,
             panel: ['#2a2352', '#5a4aa8', '#3a3170', '#1f1a40', '#0e0a20'], inset: ['#1d173c', '#3a3078', '#17122e', '#2a2352', '#0e0a20'],
             a: ['#5a3a8a', '#c86ad8', '#7a52b0', '#43306a', '#0e0a20'], b: ['#24406a', '#5a9ae0', '#36588a', '#1a3050', '#0e0a20'], go: ['#ffcf4a', '#ff9a2a', '#fff0a0', '#e0a020', '#3a2004'], hp: ['#4be38f', '#ff4f7a'] },
    cocoa: { nm: { zh: '奶油可可', en: 'Cream Cocoa', fr: 'Cacao crème' }, bg: '#f6eadb', bg2: '#efdfcc', ink: '#6b4a2a', soft: '#b89a78', scene: 'sunset',
             panel: ['#fffaf2', '#e0c09a', '#ffffff', '#f2e4d0', '#6b4a2a'], inset: ['#f4e8d8', '#e4d0b6', '#eadcc8', '#fffaf2', '#c8a882'],
             a: ['#f8c8b0', '#e0906a', '#fde0d0', '#ecaa8c', '#7a3a1a'], b: ['#eadfcc', '#b08a60', '#f6efe4', '#d0b894', '#5a3a1a'], go: ['#d8ecb0', '#9cc46a', '#eef8d8', '#bcd890', '#3f5a1a'], hp: ['#7cc46a', '#e86a5a'] },
    sea:   { nm: { zh: '海盐苏打', en: 'Sea Salt Soda', fr: 'Soda sel marin' }, bg: '#e3efff', bg2: '#d6e7fc', ink: '#2f4a7a', soft: '#8fa6cc', scene: 'day',
             panel: ['#f7fbff', '#a8c8f0', '#ffffff', '#e0ecfa', '#2f4a7a'], inset: ['#eaf2fc', '#cadcf4', '#d8e6f8', '#f8fbff', '#98b4dc'],
             a: ['#c8d8ff', '#7f9cf0', '#e6eeff', '#a8bcf6', '#2a3a8a'], b: ['#d0f4f0', '#6ccfc4', '#eefffc', '#a8e6de', '#1f5f58'], go: ['#ffd6e0', '#ff8fae', '#ffeef3', '#f6b0c4', '#8a2a4a'], hp: ['#4cc9a0', '#ff7f9e'] }
  };
  var ORDER = ['pink', 'mint', 'night', 'cocoa', 'sea', 'classic'];
  var CLASSIC_NM = { zh: '经典高清', en: 'Classic HD', fr: 'Classique HD' };
  var q = location.search.match(/[?&]theme=([a-z]+)/), cur = q ? q[1] : null;
  if (!cur) { try { cur = localStorage.getItem(KEY); } catch (e) { cur = null; } }
  if (!cur || (cur !== 'classic' && !THEMES[cur])) cur = 'pink';
  var ON = cur !== 'classic' && !!P;
  var T = THEMES[cur] || THEMES.pink;

  function setTheme(k) { try { localStorage.setItem(KEY, k); } catch (e) { /* ignore */ } location.reload(); }
  var API = { on: ON, theme: cur, THEMES: THEMES, ORDER: ORDER, set: setTheme, name: function (k, lang) { return (k === 'classic' ? CLASSIC_NM : THEMES[k].nm)[lang] || (k === 'classic' ? CLASSIC_NM : THEMES[k].nm).zh; } };
  window.BDD_PX = API;
  if (!ON) return;

  // ---------- 9 宫格像素框（12×12，切 4，放大 3 倍） ----------
  function frame(c) {
    var cv = document.createElement('canvas'); cv.width = cv.height = 12; var x = cv.getContext('2d');
    x.fillStyle = c[4]; x.fillRect(1, 0, 10, 12); x.fillRect(0, 1, 12, 10);
    x.fillStyle = c[1]; x.fillRect(2, 1, 8, 10); x.fillRect(1, 2, 10, 8);
    x.fillStyle = c[0]; x.fillRect(3, 3, 6, 6); x.fillRect(2, 3, 8, 6); x.fillRect(3, 2, 6, 8);
    x.fillStyle = c[2]; x.fillRect(3, 2, 6, 1); x.fillRect(2, 3, 1, 6);
    x.fillStyle = c[3]; x.fillRect(3, 9, 6, 1); x.fillRect(9, 3, 1, 6);
    return 'url(' + cv.toDataURL() + ')';
  }
  var GOLD = ['#ffe28a', '#f2a93a', '#fff7cc', '#f6c650', '#8a5a1a'];
  var COSTC = { c1: '#b9bfd4', c2: '#72d2a2', c3: '#7fb0f4', c4: '#c07bff', c5: '#ffc23a' };
  var root = document.documentElement, rs = root.style;
  root.classList.add('px', 'th-' + cur); if (T.dark) root.classList.add('px-dark');
  rs.setProperty('--px-panel', frame(T.panel)); rs.setProperty('--px-inset', frame(T.inset)); rs.setProperty('--px-a', frame(T.a)); rs.setProperty('--px-b', frame(T.b));
  rs.setProperty('--px-go', frame(T.go)); rs.setProperty('--px-gold', frame(GOLD));
  rs.setProperty('--px-sel', frame([T.panel[0], '#ffd24a', '#fff3b0', T.panel[3], T.panel[4]]));
  Object.keys(COSTC).forEach(function (k) { rs.setProperty('--px-' + k, frame([T.panel[0], COSTC[k], T.panel[2], T.panel[3], T.panel[4]])); });
  [['ink', T.ink], ['soft', T.soft], ['bg', T.bg], ['bg2', T.bg2], ['hp1', T.hp[0]], ['hp2', T.hp[1]], ['pfill', T.panel[0]], ['pedge', T.panel[1]], ['pout', T.panel[4]], ['ifill', T.inset[0]], ['iedge', T.inset[1]],
    ['afill', T.a[0]], ['aedge', T.a[1]], ['aout', T.a[4]], ['bfill', T.b[0]], ['bedge', T.b[1]], ['bout', T.b[4]], ['gofill', T.go[0]], ['goedge', T.go[1]], ['goout', T.go[4]]].forEach(function (v) { rs.setProperty('--px-' + v[0], v[1]); });

  // ---------- 像素图标 → 小 SVG（crispEdges，现有 CSS 给 svg 定的大小照样能用） ----------
  function svgPix(rows, pal, cls) {
    var w = rows[0].length, h = rows.length, s = '';
    rows.forEach(function (r, y) { var x = 0; while (x < w) { var ch = r[x]; if (!pal[ch]) { x++; continue; } var x2 = x; while (x2 + 1 < w && r[x2 + 1] === ch) x2++; s += '<rect x="' + x + '" y="' + y + '" width="' + (x2 - x + 1) + '" height="1" fill="' + pal[ch] + '"/>'; x = x2 + 1; } });
    return '<svg' + (cls ? ' class="' + cls + '"' : '') + ' viewBox="0 0 ' + w + ' ' + h + '" shape-rendering="crispEdges">' + s + '</svg>';
  }
  var CC = 'currentColor';
  var ICONS = {
    coin: svgPix(['..oooo..', '.oyyyyo.', 'oywyyyyo', 'oywyyyyo', 'oyyyyyyo', 'oyyyyddo', '.oyyddo.', '..oooo..'], { o: '#9a5a12', y: '#ffd24a', w: '#fff8d0', d: '#f0a830' }),
    heart: svgPix(['.oo.oo.', 'oppopwo', 'oppppwo', 'opppppo', '.opppo.', '..opo..', '...o...'], { o: '#8a2a54', p: '#ff6f9e', w: '#ffd6e6' }),
    token: svgPix(['..ooo..', '.ohhho.', 'ohhwhho', 'ohwhhho', 'ohhhhho', 'ohhhhho', '.ohhho.', '..ooo..'], { o: '#4a2280', h: '#b98cff', w: '#ffffff' }),
    sword: svgPix(['......oo', '.....owo', '....owo.', '.o.owo..', '..owo...', '.gbo....', 'gbg.....', '.g......'], { o: CC, w: '#ffffff', g: '#ffd24a', b: '#8a5a1a' }),
    up: svgPix(['...oo...', '..oooo..', '.oooooo.', 'oooooooo', '..oooo..', '..oooo..', '..oooo..', '..oooo..'], { o: CC }),
    reroll: svgPix(['..oooo.o', '.o....oo', 'o....ooo', 'o.......', '.......o', 'ooo....o', 'oo....o.', 'o.oooo..'], { o: CC }),
    menu: svgPix(['........', 'oooooooo', 'oooooooo', '........', 'oooooooo', 'oooooooo', '........', 'oooooooo', 'oooooooo'], { o: CC })
  };
  Object.keys(ICONS).forEach(function (k) { if (A.ICON[k] != null) A.ICON[k] = ICONS[k]; });
  // 羁绊图标（6×6）
  var EMB = {
    meow: ['x....x', 'xx..xx', 'xxxxxx', 'x.xx.x', 'xxxxxx', '.xxxx.'], woof: ['.x..x.', 'x.xx.x', '......', '..xx..', '.xxxx.', '.xxxx.'],
    bear: ['xx..xx', 'xxxxxx', 'x.xx.x', 'xx..xx', '.xxxx.', '......'], splash: ['..x...', '..xx..', '.xxxx.', 'xxx.xx', 'xxxx.x', '.xxxx.'],
    forest: ['...xxx', '.xxxxx', 'xxxx.x', 'xx.xxx', 'x.xxx.', 'x.....'], farm: ['xx..xx', '.xxxx.', '..xx..', '..xx..', '.xxxx.', 'xxxxxx'],
    guard: ['xxxxxx', 'x.xx.x', 'xxxxxx', 'xxxxxx', '.xxxx.', '..xx..'], snack: ['.xxxx.', 'xx.xxx', 'xxxx.x', 'x.xxxx', 'xxx.xx', '.xxxx.'],
    prank: ['..xxx.', '.xxx..', 'xxxxx.', '..xxx.', '..xx..', '.x....'], sing: ['..xxxx', '..x..x', '..x..x', '.xx.xx', 'xxx.xx', '.x....'],
    dream: ['..xxx.', '.xx...', 'xx....', 'xx....', '.xx..x', '..xxx.']
  };
  A.traitSvg = function (k) { return EMB[k] ? svgPix(EMB[k], { x: CC }, 'ti') : ''; };
  var TIERC = { gold: ['#ffd24a', '#9a5a12', '#fff3b0'], silver: ['#dfe6f2', '#5a6a8a', '#ffffff'], bronze: ['#eaa874', '#7a4220', '#ffd8b8'], off: T.dark ? ['#3a3170', '#8a80b8', '#4a3f88'] : ['#e2d8ea', '#a898bc', '#f2ecf6'] };
  // 羁绊徽章：六边形 + 图标
  function badge(k, tier) {
    var C = TIERC[tier] || TIERC.off, rows = ['...oooo...', '..obbbbo..', '.obbbbbbo.', 'obbbbbbbbo', 'obbbbbbbbo', 'obbbbbbbbo', 'obbbbbbbbo', 'obbbbbbbbo', '.obbbbbbo.', '..obbbbo..', '...oooo...'];
    rows = rows.map(function (r, y) { var a = r.split(''); if (y === 1) { a[3] = a[4] = a[5] = a[6] = 'l'; } if (y >= 3 && y <= 5) a[1] = 'l'; var e = EMB[k] && EMB[k][y - 2]; if (e) for (var i = 0; i < 6; i++) if (e[i] === 'x') a[2 + i] = 'e'; return a.join(''); });
    return svgPix(rows, { o: C[1], b: C[0], l: C[2], e: C[1] }, 'pxbadge');
  }
  API.badge = badge;
  // 传送门、徽记
  var arch = ['#ff8fb8', '#ffd24a', '#8fe0b0', '#93b8f4', '#c9a4e8'];
  A.PORTAL = {
    dream: (function () { var c = document.createElement('canvas'); c.width = 22; c.height = 30; var g = c.getContext('2d'); arch.forEach(function (col, i) { g.fillStyle = col; for (var a = 0; a <= 40; a++) { var t = Math.PI * a / 40; g.fillRect(11 + Math.round(Math.cos(t) * (10 - i)), 14 - Math.round(Math.sin(t) * (10 - i)), 1, 1); } g.fillRect(1 + i, 14, 1, 16); g.fillRect(20 - i, 14, 1, 16); }); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(6, 10, 10, 20); g.fillRect(8, 7, 6, 3); return '<img class="pxi" src="' + c.toDataURL() + '" alt="">'; })(),
    nightmare: (function () { var c = document.createElement('canvas'); c.width = 22; c.height = 30; var g = c.getContext('2d'); for (var r = 12; r > 0; r -= 2) { g.fillStyle = ['#c86ad8', '#ff8fb8', '#8a5ad8', '#f2c4ff'][(r / 2) % 4]; for (var a = 0; a < 48; a++) { var t = a / 48 * 6.283 + r * .3; g.fillRect(11 + Math.round(Math.cos(t) * r * .75), 15 + Math.round(Math.sin(t) * r), 1, 1); } } return '<img class="pxi" src="' + c.toDataURL() + '" alt="">'; })()
  };
  A.CREST = svgPix([
    '......oooo......', '....oo.ww.oo....', '...o.wyyyyw.o...', '..o.wyyyyyyw.o..', '..owyyyooyyyyo..', '.o.yyyo..oyyy.o.', '.owyyyo...oyyyo.', '.o.yyyo..oyyy.o.',
    '..owyyyooyyyyo..', '..o.wyyyyyyw.o..', '...o.wyyyyw.o...', '....oo.ww.oo....', '......oooo......'], { o: T.panel[4], w: '#ffffff', y: '#ffd24a' }, 'pxcrest');

  // ---------- 角色 / 怪物 / 背景 ----------
  var cache = {};
  function spr(id, pose, f) { var k = id + '|' + pose + '|' + f; return cache[k] || (cache[k] = P.sprite(id, pose, f)); }
  function foeF(kind, f) { var k = 'f|' + kind + '|' + f; return cache[k] || (cache[k] = P.foe(kind, f)); }
  var urls = {};
  API.url = function (id) { return urls[id] || (urls[id] = spr(id, 'idle', 0).toDataURL()); };
  API.foeURL = function (k) { return urls['f' + k] || (urls['f' + k] = foeF(k, 0).toDataURL()); };
  var scenes = {};
  API.sceneURL = function (w, h) { var k = w + 'x' + h; return scenes[k] || (scenes[k] = P.scene(w, h, T.scene).toDataURL()); };
  A.scene = function () { return '<img class="scene pxscene" src="' + API.sceneURL(300, 150) + '" alt="" draggable="false">'; };
  A.foe = function (kind) { var s = foeF(kind, 0); return '<canvas class="pxf foe-svg" data-k="' + kind + '" width="' + s.width + '" height="' + s.height + '"></canvas>'; };
  API.unitHTML = function (id) { return '<canvas class="pxs" data-px="' + id + '" width="' + P.W + '" height="' + P.H + '"></canvas>'; };

  // ---------- 逐帧动画 ----------
  // [帧序列, 每帧毫秒, 是否循环]
  var POSES = {
    idle:  [[0, 1], 520, true], walk: [[0, 1, 2, 3], 120, true], atk: [[0, 1, 2, 2], 80, false], throw: [[0, 1, 2, 2], 80, false],
    cast:  [[0, 1, 0, 1], 120, false], hurt: [[0, 0, 0], 80, false], cheer: [[0, 1], 220, true]
  };
  var speedOf = function () { return window.BDD_PX_SPEED || 1; };
  function tick(now) {
    requestAnimationFrame(tick);
    if (now - (tick.last || 0) < 40) return; tick.last = now;
    var sp = speedOf(), list = document.querySelectorAll('canvas.pxs, canvas.pxf'), i, cv;
    for (i = 0; i < list.length; i++) {
      cv = list[i];
      var key, src;
      if (cv.classList.contains('pxf')) { var kd = cv.dataset.k; if (!cv.__t0) cv.__t0 = now - Math.random() * 900; var fi = Math.floor((now - cv.__t0) / 450) % 2; key = kd + fi; if (cv.__k === key) continue; src = foeF(kd, fi); }
      else {
        var id = cv.dataset.px, st = cv.__a;
        if (!cv.__t0) cv.__t0 = now - Math.random() * 1000;
        if (!st) st = { pose: cv.__walk ? 'walk' : 'idle', t0: cv.__t0 };
        var Pz = POSES[st.pose] || POSES.idle, n = Math.floor((now - st.t0) * (st.pose === 'idle' ? 1 : sp) / Pz[1]);
        if (!Pz[2] && n >= Pz[0].length) { cv.__a = null; st = { pose: cv.__walk ? 'walk' : 'idle', t0: now }; Pz = POSES[st.pose]; n = 0; }
        var f = Pz[0][n % Pz[0].length]; key = id + st.pose + f; if (cv.__k === key) continue; src = spr(id, st.pose, f);
      }
      var x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height); x.drawImage(src, 0, 0); cv.__k = key;
    }
  }
  requestAnimationFrame(tick);
  function cvOf(node) { return node && node.querySelector('canvas.pxs'); }
  API.rig = {
    has: function () { return true; },
    play: function (node, pose) { var c = cvOf(node); if (c) { c.__a = { pose: pose, t0: performance.now() }; c.__k = null; } },
    walking: function (node, on) { var c = cvOf(node); if (!c) return; c.__walk = on; if (!c.__a || c.__a.pose === 'walk' || c.__a.pose === 'idle') { c.__a = null; c.__k = null; } },
    loopPose: function (node, pose) { var c = cvOf(node); if (c) { c.__a = { pose: pose, t0: performance.now() }; c.__k = null; } }
  };
})();
