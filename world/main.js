/* 布兜兜世界：外壳（舞台缩放、输入、主循环、存档、语言、探索/闯关切换） */
(function () {
  var BW = window.BW;
  var W = 1280, H = 720;
  BW.W = W; BW.H = H;

  // ---------- 存档：两边共用（星星、伙伴、队伍）----------
  var KEY = 'bdd_world_v1';
  function fresh() {
    return { v: 1, lang: guessLang(), stars: 100, own: { teddy: { star: 1, copies: 0 }, penguin: { star: 1, copies: 0 }, fox: { star: 1, copies: 0 }, duck: { star: 1, copies: 0 } },
      team: ['teddy', 'fox', 'penguin', 'duck'], prog: { forest: 0, snow: 0 }, rate: {}, ex: { got: {}, lit: {}, burned: false, quest: 0, questKills: 0, wp: 'town', pos: null }, mode: 'explore', pulls: 0, tut: {} };
  }
  function guessLang() { var l = (navigator.language || 'zh').toLowerCase(); return l.indexOf('zh') === 0 ? 'zh' : l.indexOf('fr') === 0 ? 'fr' : 'en'; }
  var S;
  try { S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { S = null; }
  if (!S || S.v !== 1) S = fresh();
  var q = location.search.match(/[?&]lang=(zh|en|fr)/); if (q) S.lang = q[1];
  BW.S = S;
  BW.save = function () { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  BW.reset = function () { S = BW.S = fresh(); BW.save(); location.reload(); };

  BW.t = function (k, v) { var s = (BW.T[S.lang] || BW.T.zh)[k]; if (s == null) s = BW.T.zh[k] != null ? BW.T.zh[k] : k; if (v) for (var n in v) s = s.split('{' + n + '}').join(v[n]); return s; };
  BW.tx = function (o) { return o ? (o[S.lang] || o.zh) : ''; };
  BW.name = function (id) { return BW.tx(BW.NAMES[id]) || BW.tx(BW.FOES[id] && BW.FOES[id].name); };
  BW.addStars = function (n) { S.stars += n; BW.save(); BW.ui.refreshTop(); };

  // ---------- 舞台 ----------
  var stage = document.getElementById('stage'), cv = document.getElementById('cv'), g = cv.getContext('2d');
  var K = 1, DPR = 1;
  function fit() {
    var vw = window.innerWidth, vh = window.innerHeight; K = Math.min(vw / W, vh / H); DPR = Math.min(2.5, window.devicePixelRatio || 1);
    stage.style.transform = 'translate(' + ((vw - W * K) / 2) + 'px,' + ((vh - H * K) / 2) + 'px) scale(' + K + ')';
    cv.width = Math.round(W * K * DPR); cv.height = Math.round(H * K * DPR);
    BW.pixelK = K * DPR;
  }
  window.addEventListener('resize', fit); fit();
  BW.g = g;

  // ---------- 场景 ----------
  var scene = null; BW.scenes = {};
  BW.go = function (name, arg) { if (scene && scene.exit) scene.exit(); scene = BW.scenes[name]; BW.sceneName = name; if (scene.enter) scene.enter(arg); BW.ui.onScene(name); };

  // ---------- 输入 ----------
  BW.keys = {}; BW.codes = {}; BW.mouse = { x: W / 2, y: H / 2, down: false, t: 0 };
  function pos(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; }
  cv.addEventListener('pointerdown', function (e) { var p = pos(e); BW.mouse.x = p.x; BW.mouse.y = p.y; BW.mouse.down = true; BW.mouse.t = performance.now(); BW.lastPointer = e.pointerType; if (scene && scene.down) scene.down(p.x, p.y, e); try { cv.setPointerCapture(e.pointerId); } catch (er) {} e.preventDefault(); });
  cv.addEventListener('pointermove', function (e) { var p = pos(e); BW.mouse.x = p.x; BW.mouse.y = p.y; BW.mouse.t = performance.now(); if (scene && scene.move) scene.move(p.x, p.y, e); });
  cv.addEventListener('pointerup', function (e) { var p = pos(e); BW.mouse.down = false; if (scene && scene.up) scene.up(p.x, p.y, e); });
  cv.addEventListener('pointercancel', function (e) { BW.mouse.down = false; if (scene && scene.up) scene.up(-1, -1, e); });
  cv.addEventListener('wheel', function (e) { if (scene && scene.wheel) scene.wheel(e.deltaY); e.preventDefault(); }, { passive: false });
  cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  window.addEventListener('keydown', function (e) {
    if (BW.ui.modal()) { if (e.key === 'Escape') BW.ui.closeModal(); return; }
    var k = e.key.toLowerCase(); BW.keys[k] = true; BW.codes[e.code] = true; if (scene && scene.key) scene.key(k, true, e);
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].indexOf(k) >= 0) e.preventDefault();
  });
  window.addEventListener('keyup', function (e) { var k = e.key.toLowerCase(); BW.keys[k] = false; BW.codes[e.code] = false; if (scene && scene.key) scene.key(k, false, e); });
  window.addEventListener('blur', function () { BW.keys = {}; BW.codes = {}; });

  // ---------- 主循环 ----------
  var last = performance.now(); BW.time = 0;
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now; BW.time += dt;
    if (scene) {
      if (scene.update && !BW.ui.modal()) scene.update(dt);
      g.setTransform(BW.pixelK, 0, 0, BW.pixelK, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      scene.draw(g);
    }
    requestAnimationFrame(frame);
  }

  // ---------- 启动 ----------
  var need = BW.PLUSH_IDS.concat(['piggy']);
  BW.boot = function () {
    if (BW.booted) return; BW.booted = true;
    BW.ui.init();
    var done = function () {
      document.getElementById('loading').style.display = 'none';
      BW.go(S.mode === 'stage' ? 'map' : 'explore');
      requestAnimationFrame(function (n) { last = n; frame(n); });
    };
    var fontsReady = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('700 20px Fredoka'), document.fonts.load('600 20px Fredoka')]).catch(function () {}) : Promise.resolve();
    BW.draw.loadPlush(need, (window.BW_IMG_BASE || '../images/illus/'), function () { fontsReady.then(done, done); });
  };
})();
