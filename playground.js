/* ============================================================
 *  乐园 v2：粉彩影棚 + 展台，有高有低
 *  - 每一款有自己的喜好（玩具、吃的、高处、被甩）；每一张卡还有自己的小怪癖（按卡号定）
 *  - 点它：反应    连点：挠痒    按住：摸摸    拖起来：有重量地晃
 *  - 来回甩：会晕    从高处摔下来：会疼    用力甩出去：会飞、翻滚、撞到别的
 *  - 托盘：吃的拖到它身上；玩具甩出去
 *  需要 app.js 先准备好 window.BDD
 * ============================================================ */
(function () {
  'use strict';
  var B, park, actorsEl, fxEl, trayEl, msgEl, selEl, skyEl, farEl, groundEl, weatherEl, lightEl;
  var W = 0, H = 0, GT = 0, GB = 0, SIZE = 100;
  var actors = [], balls = [], foods = [], bubbles = [], kite = null, pods = [], decor = [];
  var running = false, patronTold = false, lastT = 0, raf = 0, sel = null, night = false, theme = 'studio', visitor = false, pointerX = null;
  var parX = 0, parY = 0, tgtX = 0, tgtY = 0;
  var pointerY = null, stealing = null, lastStealT = 0, askA = null, nextAsk = 0;
  // 访客：只有一只来串门，待一会儿就回家；空台子上是还没拥有的剪影
  var visit = null, ghosts = [], VISIT_SECONDS = 45;
  var G = 1700;

  /* ---------- 每一款的性格：精力 / 玩具喜好（-1 讨厌 ~ 1 最爱）/ 最爱和不吃的 / 社交 / 爬高 / 抗甩 / 会不会照顾别人 ---------- */
  var TRAITS = {
    dog:          { e: .9,  toy: { ball: 1, yarn: .6, bubbles: .8, kite: .7 },   fav: 'cookie', no: null,     social: .9, climb: .5, shake: .3, care: 0 },
    panda:        { e: .5,  toy: { ball: .3, yarn: .2, bubbles: .5, kite: .5 },  fav: 'milk',   no: null,     social: .9, climb: .3, shake: .4, care: 1 },
    siamese:      { e: .32, toy: { ball: -.2, yarn: 1, bubbles: .2, kite: -.3 }, fav: 'milk',   no: 'cake',   social: .2, climb: 1,  shake: .2, care: 0 },
    husky:        { e: 1,   toy: { ball: .9, yarn: .4, bubbles: .6, kite: 1 },   fav: 'cake',   no: null,     social: .6, climb: .8, shake: 1,  care: 0, brave: 1 },
    otter:        { e: .85, toy: { ball: .7, yarn: .3, bubbles: 1, kite: .6 },   fav: 'milk',   no: null,     social: 1,  climb: .5, shake: .5, care: .5 },
    fox:          { e: .6,  toy: { ball: .5, yarn: .3, bubbles: .1, kite: .4 },  fav: 'cake',   no: 'cookie', social: .4, climb: .7, shake: .15, care: 0, grumpy: 1 },
    penguin:      { e: .5,  toy: { ball: .4, yarn: .2, bubbles: .3, kite: .2 },  fav: 'cookie', no: 'cake',   social: .5, climb: 0,  shake: .1, care: 0, grumpy: 1 },
    teddy:        { e: .55, toy: { ball: .4, yarn: .3, bubbles: .5, kite: .4 },  fav: 'cookie', no: null,     social: .9, climb: .3, shake: .4, care: 1 },
    redpanda:     { e: .38, toy: { ball: .2, yarn: .6, bubbles: .8, kite: .5 },  fav: 'cookie', no: 'milk',   social: .3, climb: .6, shake: .3, care: 0 },
    elephant:     { e: .45, toy: { ball: .6, yarn: .2, bubbles: .5, kite: .3 },  fav: 'cake',   no: null,     social: .7, climb: 0,  shake: .6, care: .5, heavy: 1 },
    piggy:        { e: .75, toy: { ball: .5, yarn: .3, bubbles: .9, kite: .5 },  fav: 'cake',   no: null,     social: .8, climb: .3, shake: .4, care: 0, foodie: 1 },
    duck:         { e: .3,  toy: { ball: .1, yarn: .1, bubbles: 1, kite: .9 },   fav: 'milk',   no: 'cake',   social: .4, climb: .4, shake: .2, care: .3 },
    bunny:        { e: .35, toy: { ball: -.6, yarn: .2, bubbles: .7, kite: .4 }, fav: 'cookie', no: null,     social: .2, climb: .3, shake: .15, care: 0, shy: 1 },
    monkey:       { e: .95, toy: { ball: .9, yarn: .5, bubbles: .7, kite: .8 },  fav: 'cake',   no: null,     social: .7, climb: 1,  shake: .9, care: 0, brave: 1 },
    secret_sheep: { e: .25, toy: { ball: -.1, yarn: .1, bubbles: .6, kite: .6 }, fav: 'milk',   no: null,     social: .5, climb: .9, shake: .3, care: .5 },
    secret_cat:   { e: .25, toy: { ball: 0, yarn: 1, bubbles: .3, kite: -.2 },   fav: 'milk',   no: 'cookie', social: .3, climb: .8, shake: .3, care: 0, sleepy: 1 },
    secret_bunny: { e: .35, toy: { ball: .1, yarn: .2, bubbles: 1, kite: .6 },   fav: 'cake',   no: null,     social: .6, climb: .3, shake: .2, care: .3 }
  };
  // 每一张卡按卡号带一个小怪癖：同一款的两只，也不一样
  var QUIRKS = ['nightowl', 'foodie', 'climber', 'scaredy', 'clingy', 'loner', 'sleepy', 'brave'];

  /* ---------- 声音：很轻的软音效（合成的，不用加载文件），可以静音 ---------- */
  var AC = null, soundOn = true;
  try { soundOn = localStorage.getItem('bdd_sound') !== '0'; } catch (e) { /* ignore */ }
  function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } } if (AC && AC.state === 'suspended') AC.resume(); return AC; }
  function tone(f0, f1, dur, type, gain, delay) {
    if (!soundOn) return; var c = ac(); if (!c) return;
    var t0 = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + dur);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(gain || .05, t0 + .012); g.gain.exponentialRampToValueAtTime(.0005, t0 + dur);
    o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + dur + .02);
  }
  function noise(dur, freq, gain) {
    if (!soundOn) return; var c = ac(); if (!c) return;
    var n = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate), d = n.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    var src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = .8; g.gain.value = gain;
    src.buffer = n; src.connect(f); f.connect(g); g.connect(c.destination); src.start();
  }
  var SFX = {
    poke: function () { tone(520, 700, .1, 'sine', .045); },
    squeak: function () { tone(900, 1350, .09, 'triangle', .03); tone(1300, 1000, .08, 'triangle', .025, .08); },
    land: function (k) { tone(150, 60, .14, 'sine', .04 + .06 * k); noise(.06, 400, .02 + .04 * k); },
    whoosh: function () { noise(.22, 900, .05); },
    pop: function () { tone(1400, 700, .05, 'sine', .035); },
    nom: function () { tone(330, 260, .06, 'sine', .04); tone(360, 280, .06, 'sine', .04, .12); },
    merge: function (k) { var f = 392 * Math.pow(1.1225, k || 0); tone(f, f * 1.5, .11, 'sine', .05); tone(f * 1.5, f * 2, .12, 'triangle', .022, .05); },
    chime: function () { [784, 988, 1175, 1568].forEach(function (f, i) { tone(f, f, .5, 'sine', .022, i * .11); }); },
    // 升星仪式用
    rise: function () { tone(220, 880, 1.1, 'sine', .028); tone(330, 1320, 1.1, 'triangle', .012, .05); },
    bloom: function () { noise(.5, 2400, .03); [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone(f, f * 1.002, 1.4, 'sine', .02, i * .03); }); },
    star: function (k) { var f = [1047, 1319, 1568][k || 0] || 1568; tone(f, f, .6, 'sine', .03); tone(f * 2, f * 2, .3, 'sine', .01, .01); }
  };

  function $(s, r) { return (r || document).querySelector(s); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function t(k, v) { return B.t(k, v); }
  function L(v) { return B.L(v); }
  function hash(s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  /* ---------- 坐标：x 左右 0~1，d 前后 0（最远）~1（最近），z 离地高度（未缩放的像素）。远处往中间收，有透视 ---------- */
  function persp(d) { return .8 + .2 * d; }
  function scaleAt(d) { return .58 + .52 * d; }
  function sx(x, d) { return W * (.5 + (x - .5) * persp(d)); }
  function fy(d) { return GT + (GB - GT) * d; }
  function dFromY(Y) { return clamp((Y - GT) / (GB - GT), 0, 1); }
  function xFrom(X, d) { return clamp(.5 + (X / W - .5) / persp(d), .03, .97); }
  function parkXY(e) { var r = park.getBoundingClientRect(); return { X: e.clientX - r.left, Y: e.clientY - r.top }; }

  /* ---------- 场景：影棚配色（商店里买的背景决定配色） ---------- */
  var THEMES = {
    studio: { wall: ['#fbf3ea', '#f2e2d3'], floor: ['#efdcc9', '#e2c8af'], pods: ['#ffd3dc', '#fff0b8', '#d4e8ff', '#f7e3d0'], arch: '#f8d3dc', sphere: '#ffe7a3' },
    meadow: { wall: ['#eef6ea', '#d9ead2'], floor: ['#d6e9cc', '#bfdcb1'], pods: ['#fff3c4', '#ffd6e0', '#e8f5df', '#d9ecff'], arch: '#c9e4bd', sphere: '#ffd6e0' },
    beach:  { wall: ['#e5f5fb', '#cbeaf5'], floor: ['#f6e7c9', '#ead1a5'], pods: ['#bfe6f2', '#ffe0b8', '#ffffff', '#ffd3dc'], arch: '#a8dbee', sphere: '#ffe7a3' },
    snow:   { wall: ['#f5f9ff', '#e2edfa'], floor: ['#f8fbff', '#e3ecf7'], pods: ['#ffffff', '#dbe9fb', '#efe7ff', '#e6f3ff'], arch: '#d6e5f7', sphere: '#ffffff', weather: 'snow' },
    sakura: { wall: ['#fff2f6', '#fcdfe8'], floor: ['#fbe4eb', '#f3cfdb'], pods: ['#ffffff', '#ffc9d8', '#fff0b8', '#f1dcf5'], arch: '#ffc3d4', sphere: '#ffffff', weather: 'petal' },
    // 宫殿：只有 3★ 隐藏款的主人能用（大理石地面、金色）
    palace: { wall: ['#f8f0e1', '#eadbbd'], floor: ['#f3ebdd', '#ddcdb2'], pods: ['#fff8e6', '#f2dca6', '#ffffff', '#eadcf3'], arch: '#e3c47a', sphere: '#f2c94c' },
    stars:  { wall: ['#2b3566', '#1b2348'], floor: ['#2c3662', '#212a51'], pods: ['#3e4b88', '#4d4080', '#2f5b7c', '#5b4b8c'], arch: '#35417c', sphere: '#ffd84d', dark: 1 }
  };
  // 展台：圆台 cyl / 方台 box。r、rd 是占地的半宽、半深，h 是高度
  var POD_LAYOUT = [
    { t: 'cyl', x: .24, d: .26, r: .1, rd: .075, h: 104, c: 0 },
    { t: 'box', x: .76, d: .36, r: .11, rd: .08, h: 64, c: 2 },
    { t: 'cyl', x: .44, d: .64, r: .085, rd: .06, h: 38, c: 1 },
    { t: 'box', x: .86, d: .8, r: .065, rd: .055, h: 24, c: 3 }
  ];
  function onPod(p, x, d) {
    if (p.t === 'cyl') { var a = (x - p.x) / p.r, b = (d - p.d) / p.rd; return a * a + b * b <= 1; }
    return Math.abs(x - p.x) <= p.r && Math.abs(d - p.d) <= p.rd;
  }
  function podAt(x, d) { var best = null; pods.forEach(function (p) { if (onPod(p, x, d) && (!best || p.h > best.h)) best = p; }); return best; }
  function surfaceAt(x, d) { var p = podAt(x, d); return p ? p.h : 0; }

  function shade(hex, k) {
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    var f = function (c) { return Math.round(clamp(k < 0 ? c * (1 + k) : c + (255 - c) * k, 0, 255)); };
    return '#' + ((1 << 24) + (f(r) << 16) + (f(g) << 8) + f(b)).toString(16).slice(1);
  }
  function podSvg(p, col) {
    var s = scaleAt(p.d), rx = p.r * W * persp(p.d), ry = p.rd * (GB - GT), hs = p.h * s, id = 'pg' + Math.round(p.x * 1000) + Math.round(p.d * 1000);
    var light = shade(col, .35), mid = col, dark = shade(col, -.14), top = shade(col, .5);
    if (p.t === 'cyl') {
      var w = rx * 2, h = hs + ry * 2;
      return { w: w, h: h, left: sx(p.x, p.d) - rx, top: fy(p.d) - hs - ry,
        svg: '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '"><defs><linearGradient id="' + id + 'b" x1="0" x2="1"><stop offset="0" stop-color="' + light + '"/><stop offset=".45" stop-color="' + mid + '"/><stop offset="1" stop-color="' + dark + '"/></linearGradient>' +
          '<radialGradient id="' + id + 't" cx=".35" cy=".35" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="' + top + '"/></radialGradient></defs>' +
          '<path d="M0 ' + ry + 'V' + (ry + hs) + 'A' + rx + ' ' + ry + ' 0 0 0 ' + w + ' ' + (ry + hs) + 'V' + ry + 'z" fill="url(#' + id + 'b)"/>' +
          '<ellipse cx="' + rx + '" cy="' + ry + '" rx="' + rx + '" ry="' + ry + '" fill="url(#' + id + 't)"/>' +
          '<ellipse cx="' + rx + '" cy="' + ry + '" rx="' + Math.max(1, rx - 1) + '" ry="' + Math.max(1, ry - 1) + '" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.5"/></svg>' };
    }
    var w2 = rx * 2, topH = ry * 2, h2 = hs + topH, rr = Math.min(10, rx * .15);
    return { w: w2, h: h2, left: sx(p.x, p.d) - rx, top: fy(p.d + p.rd) - hs - topH,
      svg: '<svg width="' + w2 + '" height="' + h2 + '" viewBox="0 0 ' + w2 + ' ' + h2 + '"><defs><linearGradient id="' + id + 'f" x1="0" x2="1"><stop offset="0" stop-color="' + light + '"/><stop offset=".5" stop-color="' + mid + '"/><stop offset="1" stop-color="' + dark + '"/></linearGradient>' +
        '<linearGradient id="' + id + 'u" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="' + top + '"/></linearGradient></defs>' +
        '<rect x="0" y="' + (topH - rr) + '" width="' + w2 + '" height="' + (hs + rr) + '" rx="' + rr + '" fill="url(#' + id + 'f)"/>' +
        '<rect x="0" y="0" width="' + w2 + '" height="' + topH + '" rx="' + rr + '" fill="url(#' + id + 'u)"/>' +
        '<rect x="1" y="1" width="' + (w2 - 2) + '" height="' + (topH - 2) + '" rx="' + rr + '" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.5"/></svg>' };
  }
  function buildScene() {
    var th = THEMES[theme] || THEMES.studio, dim = night && !th.dark;
    park.className = 'park theme-' + theme + (night || th.dark ? ' is-night' : '');
    var wall = dim ? ['#3a3f63', '#2a2f52'] : th.wall, floor = dim ? ['#3c3f5e', '#2f3352'] : th.floor;
    skyEl.style.background = 'radial-gradient(ellipse 70% 55% at 28% 18%, rgba(255,255,255,' + (th.dark || dim ? .08 : .75) + '), transparent 70%), linear-gradient(' + wall[0] + ', ' + wall[1] + ')';
    // 影棚背景布：墙和地面之间是一道柔和的弧
    farEl.style.background = 'linear-gradient(rgba(0,0,0,0), ' + floor[0] + ')';
    groundEl.style.background = 'radial-gradient(ellipse 55% 42% at 46% 62%, rgba(255,255,255,' + (th.dark || dim ? .05 : .32) + '), rgba(255,255,255,0) 100%), linear-gradient(' + floor[0] + ', ' + floor[1] + ')';
    lightEl.className = 'park-light' + (dim || th.dark ? ' dark' : '');
    decor.forEach(function (d) { d.remove(); }); decor = [];
    var arch = document.createElement('div'); arch.className = 'pg-arch'; arch.style.background = dim ? '#353a5c' : th.arch; actorsEl.appendChild(arch); decor.push(arch);
    var sph = document.createElement('div'); sph.className = 'pg-sphere'; sph.style.setProperty('--c', dim ? '#5a5f86' : th.sphere); actorsEl.appendChild(sph); decor.push(sph);
    pods.forEach(function (p) { if (p.el) p.el.remove(); });
    pods = POD_LAYOUT.map(function (l) { var p = Object.assign({}, l); p.col = dim ? shade(th.pods[l.c], -.45) : th.pods[l.c]; p.el = document.createElement('div'); p.el.className = 'pg-pod'; actorsEl.appendChild(p.el); return p; });
    weatherEl.innerHTML = '';
    if (th.weather) for (var i = 0; i < 24; i++) {
      var f = document.createElement('i');
      f.className = 'wx wx-' + th.weather; f.style.left = rand(0, 100) + '%';
      f.style.animationDuration = rand(7, 13) + 's'; f.style.animationDelay = -rand(0, 13) + 's'; f.style.setProperty('--sw', rand(-40, 40) + 'px');
      weatherEl.appendChild(f);
    }
    if (!night && !th.dark) for (var m = 0; m < 14; m++) {
      var mo = document.createElement('i'); mo.className = 'mote';
      mo.style.left = rand(4, 48) + '%'; mo.style.top = rand(4, 46) + '%';
      mo.style.animationDuration = rand(10, 20) + 's'; mo.style.animationDelay = -rand(0, 20) + 's';
      mo.style.setProperty('--mx', rand(-30, 30) + 'px'); mo.style.setProperty('--my', rand(-24, 24) + 'px');
      weatherEl.appendChild(mo);
    }
    if (night || th.dark) for (var j = 0; j < 26; j++) {
      var s = document.createElement('b'); s.className = 'star-dot'; s.style.left = rand(0, 100) + '%'; s.style.top = rand(0, 34) + '%'; s.style.animationDelay = -rand(0, 4) + 's';
      weatherEl.appendChild(s);
    }
    layoutScene();
  }
  function layoutScene() {
    farEl.style.top = (GT - H * .16) + 'px'; farEl.style.height = (H * .16 + 2) + 'px';
    groundEl.style.top = GT + 'px';
    var th = throne();
    pods.forEach(function (p) {
      var g = podSvg(p, p.col);
      var svg = g.svg;
      if (p === th && p.t === 'cyl') {
        var rx = p.r * W * persp(p.d), ry = p.rd * (GB - GT);
        svg = svg.replace(/<\/svg>$/, '<ellipse cx="' + rx + '" cy="' + ry + '" rx="' + (rx - 1.5) + '" ry="' + (ry - 1.5) + '" fill="none" stroke="#e3bd5f" stroke-width="2.6"/><ellipse cx="' + rx + '" cy="' + ry + '" rx="' + (rx - 3) + '" ry="' + (ry - 3) + '" fill="none" stroke="#fff3cf" stroke-width="1"/></svg>');
      }
      p.el.innerHTML = svg;
      p.el.classList.toggle('is-throne', p === th);
      p.el.style.cssText = 'width:' + g.w + 'px;height:' + g.h + 'px;transform:translate(' + g.left + 'px,' + g.top + 'px);z-index:' + Math.round(10 + (p.d + p.rd) * 1000) + ';filter:' + dof(p.d) + ' drop-shadow(' + (W * .012) + 'px ' + (W * .008) + 'px ' + (W * .014) + 'px rgba(80,60,50,.22))';
    });
    layoutGhosts();
    if (decor[0]) { var aw = W * .3; decor[0].style.width = aw + 'px'; decor[0].style.height = (GT * .72) + 'px'; decor[0].style.left = (W * .58) + 'px'; decor[0].style.top = (GT * .3) + 'px'; }
    if (decor[1]) { var sw = W * .085; decor[1].style.width = decor[1].style.height = sw + 'px'; decor[1].style.transform = 'translate(' + (sx(.58, .03) - sw / 2) + 'px,' + (fy(.03) - sw) + 'px)'; decor[1].style.zIndex = 12; }
  }
  // 景深：越远越虚
  function dof(d) { var b = d < .32 ? (.32 - d) * 4.5 : 0; return b > .2 ? 'blur(' + b.toFixed(1) + 'px)' : ''; }

  /* ---------- 布兜兜 ---------- */
  function makeActor(card, i, n) {
    var id = card.doll_id, P = B.persona(id), d = B.ALL[id], tr = TRAITS[id] || TRAITS.dog;
    var seed = hash(card.code || id + ':' + i), quirk = QUIRKS[seed % QUIRKS.length];
    var a = {
      id: id, code: card.code || null, card: card, move: P.move, heart: P.heart, tr: tr, quirk: quirk,
      energy: clamp(tr.e + ((seed >> 8) % 25 - 12) / 100, .15, 1),
      x: n > 1 ? .12 + .76 * (i / (n - 1)) : .5, d: rand(.5, .95), z: 0, vz: 0, vx: 0, vd: 0, peak: 0,
      face: Math.random() < .5 ? -1 : 1, mode: 'idle', t: rand(.3, 2), phase: rand(0, 6), sq: 0, sqV: 0, angT: 0, flopT: 0, crouchT: 0, pendingHop: 0, press: 0,
      ang: 0, angV: 0, spin: 0, dizzy: 0, act: null, actT: 0, target: null, onArrive: null, bubbleT: 0, lastPlay: 0, bags: {}, taps: []
    };
    if (podAt(a.x, a.d)) a.d = .92;
    var el = document.createElement('div');
    el.className = 'pa' + (card.stars > 1 ? ' st-' + card.stars : '');
    // 乐园用修过图的「插画版」（images/illus，像包装上那样柔和），没有就退回抠图
    var sec = B.SECRETS[id], src = 'images/illus/' + id + '.webp', fb = 'this.onerror=null;this.src=\'images/cutouts-realistic/' + id + '.webp\'';
    if (sec) el.className += ' is-secret sec-' + sec.tier;
    el.innerHTML = '<div class="pa-refl"><img src="' + src + '" alt="" draggable="false" onerror="' + fb + '"></div><div class="pa-shadow"></div><div class="pa-ring"></div>' +
      '<div class="pa-body">' + (sec ? '<div class="pa-aura"><i></i><i></i><i></i><i></i><i></i></div>' : '') + '<canvas class="pa-cv"></canvas><img class="pa-src" src="' + src + '" alt="" draggable="false" onerror="' + fb + '"><div class="pa-dizzy"><i></i><i></i><i></i></div></div>' +
      (sec ? '<div class="pa-plate">' + B.esc(B.t(sec.tier === 'big' ? 'secretBig' : 'secretSmall')) + '</div>' : '');
    actorsEl.appendChild(el);
    var bub = document.createElement('div'); bub.className = 'pa-bubble'; fxEl.appendChild(bub);
    a.el = el; a.body = el.querySelector('.pa-body'); a.shadow = el.querySelector('.pa-shadow'); a.refl = el.querySelector('.pa-refl'); a.bub = bub;
    a.cv = el.querySelector('.pa-cv'); a.src = el.querySelector('.pa-src'); a.ctx = a.cv.getContext('2d');
    // 软体：上半身的「惯性偏移」（弹簧），转身动画，呼吸
    a.lean = 0; a.leanV = 0; a.fs = a.face; a.pX = null; a.pvx = 0; a.dustT = 0; a.breath = rand(0, 6); a.yaw3 = a.face * .38;
    // 卡通版（有手有脚）：乐园里用它代替照片
    if (window.BDD_TOON && window.BDD_TOON.has(id) && /[?&]toon=1/.test(location.search)) {   // 矢量卡通版：现在不用了（?toon=1 还能看）
      var tw = document.createElement('div'); tw.className = 'pa-toon'; tw.innerHTML = window.BDD_TOON.svg(id);
      a.body.appendChild(tw); a.toonWrap = tw; a.toon = tw.firstChild; el.classList.add('toon');
      a.blinkT = rand(1, 4);
    } else if (window.BDD_WARP && window.BDD_WARP.has(id)) {
      // 手脚会动的插画版：不切图，整张图铺在网格上，手那一块绕肩膀弯过去（warp.js），手一直连着身体
      a.rig = { LM: window.BDD_WARP.limbs(id) };
    }   // 3D 拉伸版不用了：照片拉成立体会变形、躺着像漂浮，看着吓人
    if (sec) { a.spot = document.createElement('div'); a.spot.className = 'pg-spot sec-' + sec.tier; a.spot.innerHTML = '<i class="beam"></i><i class="pool"></i>'; actorsEl.appendChild(a.spot); }
    bindActor(a);
    return a;
  }
  // 睡觉时间：每只按自己的作息（pet-traits.js）；夜猫子（脾气里的，或者这一只的小怪癖）不睡
  function bedtime(a) {
    if (a.quirk === 'nightowl') return false;
    if (/[?&]day=1/.test(location.search)) return false;
    if (window.BDD_TRAITS) return /[?&]night=1/.test(location.search) ? !window.BDD_TRAITS.nightOwl(a.id) : window.BDD_TRAITS.asleep(a.id);
    return night;
  }
  function likes(a, toy) { if (toy === 'food') return a.tr.foodie || a.quirk === 'foodie' ? 1 : .4; return a.tr.toy[toy] || 0; }
  function isSecret(a) { return !!B.SECRETS[a.id]; }
  function throne() { return visitor || actors.some(isSecret) ? pods[0] : null; }
  function climbs(a) { if (isSecret(a)) return 1; if (a.tr.heavy) return 0; var c = a.tr.climb; if (a.quirk === 'climber') c += .5; if (a.quirk === 'scaredy') c -= .6; return clamp(c, 0, 1); }
  function fearsHeight(a) { return !a.tr.heavy && (a.tr.climb <= .1 || a.quirk === 'scaredy'); }
  function brave(a) { return !!(a.tr.brave || a.quirk === 'brave'); }
  function line(a, cat) {
    var arr = B.persona(a.id).say[cat] || [];
    if (typeof arr === 'string') arr = [arr];
    if (!arr.length) return '';
    var bag = a.bags[cat];
    if (!bag || !bag.length) { bag = arr.map(function (_, k) { return k; }).sort(function () { return Math.random() - .5; }); a.bags[cat] = bag; }
    return arr[bag.pop()] || arr[0];
  }
  // 有自己台词的（隐藏款）先用自己的，没有就用通用的
  function lineOr(a, cat, key) { var arr = B.persona(a.id).say[cat]; return arr && arr.length ? line(a, cat) : pick(t(key)); }
  function say(a, text, ms, force) {
    if (!text) return;
    if (theater && !force) return;          // 小剧场演出的时候，别的闲话都先憋着
    if (askA === a && !force) return;       // 正在问你问题：别把按钮盖掉
    if (askA === a) { askA = null; a.bub.classList.remove('ask'); }
    a.bub.textContent = text;
    a.bubbleT = (ms || 2600) / 1000;
    placeBubble(a);
    a.bub.classList.remove('on'); void a.bub.offsetWidth; a.bub.classList.add('on');
  }
  function placeBubble(a) {
    var s = scaleAt(a.d), X = sx(a.x, a.d), sz = SIZE * s;
    var bw = a.bub.offsetWidth || 120, bx = clamp(X, bw / 2 + 12, W - bw / 2 - 12), by = Math.max(a.bub.offsetHeight + 8, fy(a.d) - a.z * s - sz * .95);
    a.bub.style.transform = 'translate(-50%,-100%) translate(' + bx.toFixed(1) + 'px,' + by.toFixed(1) + 'px)';
  }
  function headXY(a) { var s = scaleAt(a.d); return { X: sx(a.x, a.d), Y: fy(a.d) - a.z * s - SIZE * s * .75 }; }
  function hearts(a, n, icon) { var h = headXY(a); B.floatUp(fxEl, h.X, h.Y, Math.max(1, Math.round(n * .6)), { icon: icon || 'i-heart', color: icon ? ['#ffffff', '#fff3c4'] : ['#ff8fab', '#ffb3c6'], h: 70, slow: 1.3, gap: .12 }); }
  function onGround(a) { return Math.abs(a.z - surfaceAt(a.x, a.d)) < 1.5 && a.vz === 0; }
  // 跳之前先蹲一下（蓄力），再弹起来
  function hop(a, power) { if (onGround(a) && !a.crouchT) { a.pendingHop = power || 300; a.crouchT = .09 + Math.min(.08, (power || 300) / 6000); a.sqV += 4; } }
  function launch(a, vz) { a.vz = vz; a.peak = a.z; a.sqV -= 7; }
  function busy(a) { return a.mode === 'held' || a.mode === 'fly' || a.mode === 'hurt' || a.mode === 'eat'; }
  function vibrate(ms) { if (navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) { /* ignore */ } } }

  function randomSpot(a, high) {
    if (high) {
      var th = throne();
      if (isSecret(a) && th && !actors.some(function (o) { return o !== a && isSecret(o) && podAt(o.x, o.d) === th; })) return { x: th.x + rand(-.3, .3) * th.r, d: th.d + rand(-.25, .25) * th.rd, pod: th };
      var ok = pods.filter(function (p) { return p.h <= 30 + climbs(a) * 90 && p !== th; });
      if (ok.length) { var p = pick(ok); return { x: p.x + rand(-.45, .45) * p.r, d: p.d + rand(-.35, .35) * p.rd, pod: p }; }
    }
    for (var k = 0; k < 20; k++) { var x = rand(.06, .94), d = rand(.05, .98); if (!podAt(x, d)) return { x: x, d: d, pod: null }; }
    return { x: .5, d: .95, pod: null };
  }
  function walkTo(a, spot, speedK, then) {
    a.target = { x: clamp(spot.x, .04, .96), d: clamp(spot.d, 0, 1), pod: spot.pod || null };
    a.speed = (.05 + a.energy * .12) * (speedK || 1);
    a.mode = 'walk'; a.onArrive = then || null;
  }
  function decide(a) {
    if (bedtime(a)) { goSleep(a); return; }
    if ((a.tr.sleepy || a.quirk === 'sleepy') && Math.random() < .12) { a.mode = 'sleep'; a.t = rand(6, 12); a.nap = true; return; }
    var r = Math.random(), e = a.energy;
    if (surfaceAt(a.x, a.d) > 0 && fearsHeight(a)) { say(a, pick(t('scaredLines'))); jumpDown(a); return; }
    // 黏人的：跟着你的手指
    if (a.quirk === 'clingy' && pointerX != null && r < .5) { walkTo(a, { x: xFrom(pointerX, .85), d: .85 }, 1.3); return; }
    var partner = B.DOLLS[a.id] && B.DOLLS[a.id].partner, mate = null;
    if (partner) actors.forEach(function (b) { if (b !== a && b.id === partner && !busy(b)) mate = b; });
    var social = a.quirk === 'loner' ? .05 : a.tr.social;
    // 好朋友（天生合得来，或者分饼干和好了的）：走过去找它
    if (!visitor && FR && r < .14) {
      var pal = null;
      actors.forEach(function (b) { if (b !== a && !busy(b) && b.mode !== 'sleep' && FR.rel(a.id, b.id) > 0 && dist(a, b) > .2 && (!pal || Math.random() < .5)) pal = b; });
      if (pal) { walkTo(a, { x: pal.x + (a.x < pal.x ? -.08 : .08), d: pal.d }, 1, function () { palHi(a, pal); }); return; }
    }
    if (mate && r < .1 + social * .12 && dist(a, mate) > .18) { walkTo(a, { x: mate.x + (a.x < mate.x ? -.09 : .09), d: mate.d }, 1, function () { chat(a, mate); }); return; }
    if (r < climbs(a) * (isSecret(a) ? .45 : .3)) { walkTo(a, randomSpot(a, true), isSecret(a) ? .8 : 1); return; }
    // 隐藏款在宝座上：多待一会儿
    if (isSecret(a) && throne() && podAt(a.x, a.d) === throne() && r < .7) { a.mode = 'idle'; a.t = rand(3, 6); if (Math.random() < .3) a.act = 'look', a.actT = .8; if (Math.random() < .3) say(a, line(a, 'throne'), 2600); return; }
    if (r < .25 + e * .5) { if (surfaceAt(a.x, a.d) > 0 && Math.random() < .5) jumpDown(a); else walkTo(a, randomSpot(a, false)); return; }
    a.mode = 'idle'; a.t = rand(1.2, 3.6) * (1.4 - e * .6);
    if (Math.random() < .5) {
      a.act = pick(['look', 'look', 'hop', 'wiggle', 'stretch', 'shake']); a.actT = a.act === 'stretch' ? 1.3 : a.act === 'shake' ? .7 : .8;
      if (a.act === 'hop') hop(a, 150 + e * 130);
      if (a.act === 'shake') a.sqV += 2;
    }
    if (Math.random() < .12 && !(visitor && visit && visit.t > VISIT_SECONDS - 7)) say(a, line(a, 'idle'));
    if (a.tr.shy && Math.random() < .35 && actors.filter(function (b) { return b !== a && dist(a, b) < .12; }).length >= 2) walkTo(a, randomSpot(a, false), 1.2);
  }
  // 从台子上下来：往最近的边走，走出去就掉下去
  function jumpDown(a) {
    var p = podAt(a.x, a.d); if (!p) return;
    var dir = a.x < p.x ? -1 : 1;
    walkTo(a, { x: p.x + dir * (p.r + .05), d: a.d }, .8);
  }
  function dist(a, b) { var dx = a.x - b.x, dd = (a.d - b.d) * .6; return Math.sqrt(dx * dx + dd * dd); }
  /* ---------- 谁和谁合得来（friends.js）：好朋友凑一起，合不来的（猫和狗）躲开，分饼干能和好 ---------- */
  var FR = window.BDD_BONDS;
  function nm(id) { return B.ALL[id] ? B.L(B.ALL[id].name) : id; }
  function palHi(a, b) {
    if (busy(a) || busy(b) || b.mode === 'sleep' || dist(a, b) > .16) return;
    a.face = b.x > a.x ? 1 : -1; b.face = a.x > b.x ? 1 : -1;
    hearts(a, 4); hop(a, 150); say(a, window.BDD_TRAITS.say('friend', B.state.lang || 'fr', { name: nm(b.id) }), 2400);
    setTimeout(function () { if (!busy(b) && b.mode !== 'sleep') { hearts(b, 3); hop(b, 140); } }, 700);
  }
  function rivalTick(a, dt) {
    if (!FR || visitor || theater || a.sharing || (a.rivalT = (a.rivalT || 0) - dt) > 0) return;
    a.rivalT = .4;
    if (busy(a) || !(a.mode === 'idle' || a.mode === 'walk') || !onGround(a) || a.mode === 'sleep') return;
    var near = null;
    actors.forEach(function (b) { if (b !== a && !b.sharing && b.mode !== 'held' && FR.rel(a.id, b.id) < 0 && dist(a, b) < .11 && (!near || dist(a, b) < dist(a, near))) near = b; });
    if (!near) return;
    a.rivalT = rand(5, 8);   // 哼一声走开，过一会儿才会再在意
    var dir = a.x < near.x ? -1 : 1;
    a.face = -dir; a.sqV += 2;
    say(a, ptSay('rival'), 1800);
    setTimeout(function () { if (!busy(a) && a.mode !== 'sleep') walkTo(a, { x: clamp(a.x + dir * rand(.18, .28), .05, .95), d: clamp(a.d + rand(-.1, .1), .05, .98) }, 1.4); }, 350);
  }
  // 分一块饼干：挑一对（先挑合不来的），走到一起面对面吃；合不来的分 3 次就和好
  function shareCookie() {
    if (!FR) return;
    if (visitor || !B.state.user) { toast(t('playLogin')); return; }
    var free = actors.filter(function (a) { return a.code && !busy(a) && a.mode !== 'sleep' && !a.sharing; });
    if (free.length < 2) { toast(L(SH_UI.need)); return; }
    var best = null;
    for (var i = 0; i < free.length; i++) for (var j = i + 1; j < free.length; j++) {
      var r = FR.rel(free[i].id, free[j].id), score = (r < 0 ? 0 : r === 0 ? 1 : 2) + Math.random() * .5;
      if (!best || score < best.score) best = { a: free[i], b: free[j], score: score };
    }
    var a = best.a, b = best.b, mx = clamp((a.x + b.x) / 2, .12, .88), md = clamp((a.d + b.d) / 2, .3, .95), arrived = 0;
    var left = a.x <= b.x ? a : b, right = left === a ? b : a;
    a.sharing = b.sharing = true;
    toast(shL(SH_UI.go, { a: nm(a.id), b: nm(b.id) }));
    var meet = function () {
      if (++arrived < 2) return;
      left.face = 1; right.face = -1;
      [left, right].forEach(function (x) { x.mode = 'eat'; x.t = 2.4; x.target = null; crumbs(x); });
      say(left, ptSay('share'), 2000); SFX.nom();
      setTimeout(function () {
        var res = FR.share(a.id, b.id);
        a.sharing = b.sharing = false;
        if (res.madeUp) { [a, b].forEach(function (x) { hearts(x, 10, 'i-star'); hop(x, 260); }); say(right, window.BDD_TRAITS.say('madeUp', B.state.lang || 'fr', { name: nm(left.id) }), 3200); toast(shL(SH_UI.made, { a: nm(a.id), b: nm(b.id) }), 3600); }
        else if (res.rival) { hearts(right, 2); say(right, window.BDD_TRAITS.say('bondUp', B.state.lang || 'fr', { name: nm(left.id) }) + ' ' + res.n + '/' + res.need, 3000); }
        else { [a, b].forEach(function (x) { hearts(x, 5); }); say(right, window.BDD_TRAITS.say('friend', B.state.lang || 'fr', { name: nm(left.id) }), 2600); }
      }, 2600);
    };
    walkTo(left, { x: mx - .05, d: md }, 1.3, meet);
    walkTo(right, { x: mx + .05, d: md }, 1.3, meet);
    setTimeout(function () { if (a.sharing && arrived < 2) { a.sharing = b.sharing = false; } }, 15000);   // 走不到一起（被拎走了之类）：算了
  }
  function shL(o, v) { var x = L(o); Object.keys(v || {}).forEach(function (k) { x = x.split('{' + k + '}').join(v[k]); }); return x; }
  var SH_UI = {
    btn: { zh: '分饼干', en: 'Share a cookie', fr: 'Partager un biscuit' },
    go: { zh: '{a} 和 {b}，来分一块饼干吧', en: '{a} and {b}, share a cookie', fr: '{a} et {b}, partagez un biscuit' },
    made: { zh: '{a} 和 {b} 和好啦！', en: '{a} and {b} made up!', fr: '{a} et {b} se sont réconciliés !' },
    need: { zh: '乐园里至少要有两只醒着的布兜兜', en: 'You need at least two awake Budoudou here', fr: 'Il faut au moins deux Budoudou réveillés' }
  };
  function chat(a, b) {
    if (!b || busy(a) || busy(b) || b.mode === 'sleep' || (b.mode === 'walk' && b.onArrive)) return;
    if ((a.quirk === 'loner' || b.quirk === 'loner') && Math.random() < .7) return;
    a.face = b.x > a.x ? 1 : -1; b.face = a.x > b.x ? 1 : -1;
    a.mode = 'talk'; a.t = 3.2; b.mode = 'talk'; b.t = 3.2; b.target = null; a.talkTo = b; b.talkTo = a;
    say(a, line(a, Math.random() < .5 ? 'pokes' : 'idle'), 2200);
    setTimeout(function () { if (b.mode === 'talk') { say(b, line(b, 'pokes'), 2200); hop(b, 160); } }, 1300);
  }
  function goSleep(a) {
    var k = actors.indexOf(a);
    walkTo(a, { x: .32 + (k % 5) * .08 + rand(-.02, .02), d: .74 + Math.floor(k / 5) * .1 }, .6, function () { a.mode = 'sleep'; a.t = 999; a.nap = false; });
  }
  // 有谁摔疼了：会照顾别人的跑过去安慰
  function comfort(victim) {
    actors.forEach(function (o) {
      var care = o.tr.care || (o.quirk === 'clingy' ? .5 : 0);
      if (o === victim || busy(o) || o.mode === 'sleep' || !care || Math.random() > care) return;
      walkTo(o, { x: victim.x + (o.x < victim.x ? -.07 : .07), d: victim.d }, 1.6, function () { o.face = victim.x > o.x ? 1 : -1; say(o, pick(t('comfortLines'))); hearts(victim, 3); });
    });
  }

  /* ---------- 物理 + 行为（每一帧） ---------- */
  function step(now) {
    if (!running) return;
    var dt = Math.min(.04, (now - lastT) / 1000 || .016); lastT = now;
    // 视差：背景跟着手指 / 手机倾斜轻轻错位
    parX += (tgtX - parX) * Math.min(1, dt * 4); parY += (tgtY - parY) * Math.min(1, dt * 4);
    park.style.setProperty('--px', parX.toFixed(3)); park.style.setProperty('--py', parY.toFixed(3));
    actors.forEach(function (a) { updateActor(a, dt); });
    balls.forEach(function (b) { updateBall(b, dt); });
    updateBubbles(dt); updateKite(dt); updateVisit(dt);
    if ((step.pt = (step.pt || 0) + dt) > 1.5) { step.pt = 0; patrolFood(); evTick(); }
    moodTick(now, dt);
    if (!night && Math.random() < dt * .3) {
      var idle = actors.filter(function (a) { return a.mode === 'idle'; });
      for (var i = 0; i < idle.length; i++) for (var j = i + 1; j < idle.length; j++) if (dist(idle[i], idle[j]) < .13 && Math.abs(idle[i].z - idle[j].z) < 10) { chat(idle[i], idle[j]); i = idle.length; break; }
    }
    // 别的布兜兜路过隐藏款：转头看，偶尔小声感叹
    if (Math.random() < dt * .25) {
      actors.forEach(function (o) {
        if (isSecret(o) || o.mode !== 'idle' || (o.aweT && now - o.aweT < 20000)) return;
        var s0 = null; actors.forEach(function (q) { if (isSecret(q) && dist(o, q) < .24) s0 = q; });
        if (!s0) return;
        o.aweT = now; o.face = s0.x > o.x ? 1 : -1; o.sqV += 3;
        if (Math.random() < .5) say(o, pick(t('aweLines')), 2200);
      });
    }
    actors.forEach(render);
    balls.forEach(renderBall);
    raf = requestAnimationFrame(step);
  }
  function updateActor(a, dt) {
    if (a.mode === 'intro') {
      if ((a.t -= dt) <= 0) {
        a.mode = 'fly'; a.vx = a.vd = 0; a.vz = 0; a.peak = a.z; a.introDrop = true; a.el.classList.remove('waiting');
        if (isSecret(a)) { SFX.chime(); park.classList.add('spotlit'); setTimeout(function () { park.classList.remove('spotlit'); }, 1800); }
      }
      return;
    }
    if (a.bubbleT > 0) { a.bubbleT -= dt; if (a.bubbleT <= 0) { a.bub.classList.remove('on'); if (askA === a) { askA = null; a.bub.classList.remove('ask'); if (a.mode === 'idle') a.t = rand(.5, 1.5); } } }
    if (a.grudge) grudgeTick(a);
    rivalTick(a, dt);
    if (a.actT > 0) { a.actT -= dt; if (a.actT <= 0) a.act = null; }
    if (a.dizzy > 0) { a.dizzy -= dt; }
    a.el.classList.toggle('dizzy', a.dizzy > 0);
    a.press *= Math.pow(.002, dt);
    // 软软的形变：弹簧（会过冲、回弹，像果冻）
    a.sqV += (-260 * a.sq - 13 * a.sqV) * dt; a.sq = clamp(a.sq + a.sqV * dt, -.35, .5);
    if (a.crouchT > 0) { a.crouchT -= dt; a.sqV += 30 * dt; if (a.crouchT <= 0) { a.crouchT = 0; if (onGround(a)) launch(a, a.pendingHop); } }
    // 身子的倾斜：飞的时候朝前歪，趴倒的时候躺平，其余时间慢慢回正
    if (a.flopT > 0) { a.flopT -= dt; if (a.flopT <= 0) { a.angT = 0; a.sqV -= 3; } }
    if (a.mode === 'fly') a.angT = clamp(a.vx * 34, -32, 32) * a.face * a.face;
    else if (a.mode === 'sleep' && onGround(a)) a.angT = 9 * (a.sleepSide || (a.sleepSide = Math.random() < .5 ? -1 : 1));   // 睡觉：坐着歪头打盹，不躺平
    else if (a.flopT <= 0) { a.angT = 0; a.sleepSide = 0; }
    if (a.mode !== 'held') { a.angV += (-70 * (a.ang - a.angT) - 10 * a.angV) * dt; a.ang += a.angV * dt; }
    // 软软的上半身：目标偏移 + 弹簧（会晃、会过冲，像真的毛绒）
    var lt = 0, walking = (a.mode === 'walk' || a.mode === 'chase' || a.mode === 'kite') && onGround(a);
    if (walking) lt = a.face * (a.mode === 'walk' ? .06 : .11) + Math.sin(a.phase) * .025;
    if (a.act === 'look') lt = Math.sin(a.actT * 5.5) * .13;
    if (a.act === 'wiggle') lt = Math.sin(a.actT * 17) * .1;
    if (a.act === 'shake') lt = Math.sin(a.actT * 42) * .14 * Math.min(1, a.actT * 2);
    if (a.mode === 'sleep') lt = .04 + .02 * Math.sin(performance.now() / 1700);
    if (a.mode === 'pet') lt = Math.sin(performance.now() / 300) * .05;
    if (a.mode === 'talk' && a.talkTo) lt = (a.talkTo.x > a.x ? 1 : -1) * .09 + Math.sin(performance.now() / 180) * .015;
    if (a.mode === 'idle' && !a.act && pointerX != null && onGround(a)) {
      var pdx = pointerX - sx(a.x, a.d);
      if (Math.abs(pdx) < SIZE * 1.6) { lt = clamp(pdx / (SIZE * 1.6), -1, 1) * .07; if (Math.abs(pdx) > 12 && !a.tr.shy) a.face = pdx > 0 ? 1 : -1; }
    }
    a.leanV += (-150 * (a.lean - lt) - 7.5 * a.leanV) * dt; a.lean = clamp(a.lean + a.leanV * dt, -.5, .5);
    // 转身：不是一下子翻过来，而是转半圈（中间会变窄）
    a.fs += (a.face - a.fs) * Math.min(1, dt * 13);
    var surf = surfaceAt(a.x, a.d);
    if (a.mode !== 'held') {
      if (a.z > surf + .01 || a.vz > 0) {
        a.vz -= G * dt; a.z += a.vz * dt; if (a.z > a.peak) a.peak = a.z;
        if (a.mode === 'fly') { moveH(a, a.vx * dt, a.vd * dt, true); a.vx *= Math.pow(.6, dt); bump(a); }
        surf = surfaceAt(a.x, a.d);
        if (a.z <= surf) land(a, surf);
      } else if (a.vz < 0) land(a, surf);
      else { a.z = surf; a.peak = a.z; }
    }
    if (a.mode === 'fly' && onGround(a) && Math.abs(a.vx) + Math.abs(a.vd) < .05) { a.mode = 'idle'; a.t = rand(.5, 1); }
    switch (a.mode) {
      case 'idle':
        if (!(theater && theater.cast.indexOf(a) > -1)) { a.t -= dt; if (a.t <= 0) decide(a); }
        if (a.dizzy > 0 && onGround(a) && Math.random() < dt * 2.5) { moveH(a, rand(-.02, .02), rand(-.02, .02)); a.face = -a.face; }
        break;
      case 'walk': case 'chase': case 'kite': walk(a, dt); break;
      case 'eat': case 'talk': case 'pet': case 'react': case 'giggle': case 'hurt':
        a.t -= dt;
        if (a.mode === 'pet' && (a.petTick = (a.petTick || 0) - dt) <= 0) { a.petTick = .3; hearts(a, 1); }
        if (a.mode === 'eat' && (a.eatTick = (a.eatTick || 0) - dt) <= 0) { a.eatTick = .25; crumbs(a); }
        if (a.mode === 'giggle' && (a.gT = (a.gT || 0) - dt) <= 0) { a.gT = .35; hearts(a, 1); }
        if (a.t <= 0 && a.mode !== 'pet') { a.mode = 'idle'; a.t = rand(.5, 1.6); }
        break;
      case 'sleep':
        if ((a.zzT = (a.zzT || 0) - dt) <= 0) { a.zzT = 1.6; zzz(a); }
        if (a.nap && (a.t -= dt) <= 0) { a.mode = 'idle'; a.t = 1; }
        break;
    }
  }
  // 横向移动：撞到比自己高的台子侧面就停（飞着的会弹回来）
  function moveH(a, dx, dd, bounce) {
    var nx = clamp(a.x + dx, .03, .97), nd = clamp(a.d + dd, 0, 1);
    if (surfaceAt(nx, nd) > a.z + 2) { if (bounce) { a.vx *= -.4; a.vd *= -.4; } return false; }
    if (bounce && (nx <= .03 || nx >= .97)) a.vx *= -.5;
    if (bounce && (nd <= 0 || nd >= 1)) a.vd *= -.5;
    a.x = nx; a.d = nd; return true;
  }
  function walk(a, dt) {
    var tg = a.mode === 'chase' ? a.chaseBall : a.target;
    if (a.mode === 'kite') {
      if ((a.t -= dt) <= 0) { a.mode = 'idle'; a.t = 1; kiteEnd(); return; }
      if (!a.target || Math.abs(a.target.x - a.x) < .03) a.target = randomSpot(a, false);
      tg = a.target;
    }
    if (a.mode === 'chase' && (!tg || (a.t -= dt) <= 0)) { a.mode = 'idle'; a.t = rand(.5, 1.5); return; }
    if (!tg) { a.mode = 'idle'; a.t = 1; return; }
    var dx = tg.x - a.x, dd = tg.d - a.d, L = Math.sqrt(dx * dx + dd * dd * .36);
    var v = a.speed * dt * (a.mode === 'chase' ? 2.2 : a.mode === 'kite' ? 1.8 : 1) * (a.dizzy > 0 ? .5 : 1);
    // 朝向按屏幕上的左右来定：往里 / 往外走的时候，透视会让它在屏幕上横着漂，朝向不跟着就像倒着走
    var sdx = sx(tg.x, tg.d) - sx(a.x, a.d);
    if (Math.abs(sdx) > 3) a.face = sdx > 0 ? 1 : -1;
    a.phase += dt * (4.5 + a.energy * 6) * (a.mode === 'walk' ? 1 : 1.6);   // 步子慢一点、大一点
    if (a.mode === 'chase' && L < .05 && tg.z < a.z + 30) { kick(a, tg); return; }
    if (L <= v) {
      if (a.mode === 'walk' && onGround(a)) {
        a.x = tg.x; a.d = tg.d; a.mode = 'idle'; a.t = rand(.8, 2.6);
        var f = a.onArrive; a.onArrive = null; if (f) f();
        if (surfaceAt(a.x, a.d) > 0 && fearsHeight(a)) say(a, pick(t('scaredLines')));
      }
      return;
    }
    var mx = dx / L * v, md = dd / L * v * .6;
    if (a.dizzy > 0) mx += Math.sin(a.phase * 1.3) * v * .8;
    var nx = a.x + mx, nd = a.d + md, s2 = surfaceAt(nx, nd);
    if (s2 > a.z + 2) {
      // 前面是台子：是要去的那个、而且跳得上去，就跳；不然换个地方
      var want = a.target && a.target.pod && podAt(nx, nd) === a.target.pod;
      if (want && onGround(a) && s2 - a.z <= 30 + climbs(a) * 100) { launch(a, Math.sqrt(2 * G * (s2 - a.z + 24))); a.x = nx; a.d = nd; }
      else if (onGround(a) && a.mode === 'walk') { a.mode = 'idle'; a.t = .3; }
      return;
    }
    a.x = nx; a.d = nd;
  }
  function land(a, surf) {
    var fall = a.peak - surf, impact = -a.vz;
    a.z = surf; a.vz = 0;
    var wasFly = a.mode === 'fly', side = a.vx ? (a.vx > 0 ? 1 : -1) : (Math.random() < .5 ? -1 : 1);
    if (wasFly) { a.mode = 'idle'; a.t = rand(.6, 1.2); a.vx = a.vd = 0; }
    a.sqV += clamp(impact / 120, 1.5, 9);
    a.leanV += side * clamp(impact / 260, .4, 4) * (Math.random() < .5 ? 1 : -1);
    if (impact > 380 && !a.introDrop) dust(a, clamp(Math.round(impact / 220), 3, 8), true);
    if (impact > 250) SFX.land(clamp(impact / 1400, 0, 1) * (a.introDrop ? .4 : 1));
    // 入场落下：软着陆，不算摔
    if (a.introDrop) { a.introDrop = false; a.peak = a.z; if (isSecret(a)) hearts(a, 3, 'i-star'); return; }
    // 摔得重：整个趴倒（朝飞的方向），过一会儿自己爬起来
    if (fall > 120 || (wasFly && impact > 650)) { a.flopT = fall > 200 ? 1.5 : 1; a.angT = side * 78; a.angV += side * 160; if (a.mode === 'idle') a.t = a.flopT + .4; }
    if (fall > 130) {
      if (brave(a)) { say(a, pick(t('braveLines'))); hearts(a, 2, 'i-star'); }
      else { a.mode = 'hurt'; a.t = (a.flopT || 0) + 1.2; a.target = null; say(a, lineOr(a, 'hurt', 'hurtLines')); bumpStar(a); vibrate(30); comfort(a); }
    } else if (fall > 60 && Math.random() < .5) say(a, pick(t('dropLines')));
    if (surf > 0 && fearsHeight(a) && a.mode !== 'hurt') { say(a, pick(t('scaredLines'))); a.mode = 'idle'; a.t = .8; }
    a.peak = a.z;
  }
  // 飞出去撞到别的布兜兜
  function bump(a) {
    if (Math.abs(a.vx) + Math.abs(a.vd) < .4) return;
    actors.forEach(function (o) {
      if (o === a || o.mode === 'held' || o.mode === 'fly' || dist(a, o) > .07 || Math.abs(a.z - o.z) > 70) return;
      o.mode = 'fly'; o.vx = a.vx * .6; o.vd = a.vd * .6; o.vz = 300; o.peak = o.z; o.target = null; o.sqV += 4;
      a.vx *= -.3; a.vd *= -.3;
      say(o, pick(t('bumpLines'))); vibrate(15);
    });
  }

  function render(a) {
    var s = scaleAt(a.d), X = sx(a.x, a.d), Yf = fy(a.d), sz = SIZE * s, now = performance.now();
    var surf = surfaceAt(a.x, a.d), moving = (a.mode === 'walk' || a.mode === 'chase' || a.mode === 'kite') && onGround(a) && !a.crouchT;
    var bob = 0, rot = a.ang, sq = a.sq + a.press * .05;
    if (moving) {
      // 走路：小幅度的颠和左右摆，各自的走法不一样
      var k = { hop: [7, 2], zoom: [4, 3], bounce: [6, 2.5], spin: [6, 3], waddle: [1.5, 7], stomp: [2.5, 2], float: [0, 1.5], wiggle: [3, 5], shy: [2, 2] }[a.move] || [3, 3];
      var ph = a.phase;
      bob = Math.abs(Math.sin(ph)) * (k[0] + 3) * 1.5 * s; rot += Math.sin(ph) * (k[1] + 1.5) * 1.4;   // 步子大：颠得高一点、左右晃得明显一点
      sq += (1 - Math.abs(Math.sin(ph))) * .035;
      if (a.move === 'float') bob = 6 + Math.sin(ph * .5) * 4;
    } else if (a.mode === 'sleep') { rot += 6; var br = Math.sin(now / 900); sq += .02 + .02 * br; }
    else if (a.mode === 'eat') sq += .04 * Math.abs(Math.sin(now / 110));
    else if (a.mode === 'pet') { rot += Math.sin(now / 260) * 4; sq += .05; }
    else if (a.mode === 'giggle') rot += Math.sin(now / 55) * 4;
    else if (a.mode === 'hurt' && a.flopT <= 0) rot += Math.sin(now / 90) * 2;
    else if (a.act === 'stretch') sq -= .11 * Math.sin(Math.PI * clamp(1 - a.actT / 1.3, 0, 1));
    else if (a.mode !== 'fly' && a.mode !== 'held') { sq += Math.sin(now / 1100 + a.phase) * .012; }
    if (a.dizzy > 0 && a.flopT <= 0) rot += Math.sin(now / 260) * 7;
    var held = a.mode === 'held';
    // 形变保持体积：压扁就变宽，拉长就变窄
    var sqy = 1 - sq, sqx = 1 + sq * .7;
    if (held) { sqy = 1.06; sqx = .97; }
    a.el.style.width = a.el.style.height = sz + 'px';
    a.el.style.transform = 'translate(' + (X - sz / 2).toFixed(1) + 'px,' + (Yf - sz).toFixed(1) + 'px)';
    var p = surf > 0 && a.z >= surf - 2 ? podAt(a.x, a.d) : null;
    a.el.style.zIndex = held || a.mode === 'fly' ? 3000 : p ? Math.round(10 + (p.d + p.rd) * 1000 + 1 + a.d * 10) : Math.round(10 + a.d * 1000);
    // 趴倒的时候以脚边为轴；拎着的时候以头顶为轴
    a.body.style.transformOrigin = held ? '50% 8%' : a.flopT > 0 || Math.abs(a.ang) > 25 ? (a.ang > 0 ? '78% 96%' : '22% 96%') : '50% 100%';
    // 甩、拖：身子跟不上手 —— 用屏幕上的加速度推一下上半身
    var Xs = X, nowS = now / 1000;
    if (a.pX != null && a.pT) {
      var ddt = Math.max(.008, nowS - a.pT), vxs = (Xs - a.pX) / ddt;
      a.leanV += clamp(-(vxs - a.pvx) / sz * .9, -6, 6); a.pvx = vxs;
    }
    a.pX = Xs; a.pT = nowS;
    // 走路踩地：小灰尘
    if (moving && (a.dustT -= .016) <= 0 && Math.abs(Math.sin(a.phase)) < .25 && a.move !== 'float') { a.dustT = .28; dust(a, 1, false); }
    // 转身：最窄只收到一半宽，过了中间直接换边（快速一扭，不会变成一条竖线）
    var is3d = false;
    if (is3d !== !!a._is3d) { a._is3d = is3d; a.el.classList.toggle('is3d', is3d); }
    var fsx = is3d ? 1 : Math.abs(a.fs) < .5 ? (a.face < 0 ? -.5 : .5) : a.fs;
    if (is3d) {
      // 3D：转身是真的转（经过正面），走路侧过身子，发呆时轻轻左右看，靠近手指时转头看
      var yt = a.mode === 'sleep' ? 0 : a.fs * (moving ? .78 : .36) + clamp(a.lean * 2.2, -.45, .45)
        + (a.mode === 'idle' && !a.act ? Math.sin(now / 1900 + a.phase) * .14 : 0)
        + (a.act === 'look' ? Math.sin(a.actT * 5.5) * .5 : 0)
        + (a.dizzy > 0 ? Math.sin(now / 140) * .55 : 0);
      a.yaw3 += (yt - a.yaw3) * .14;
    }
    if (Math.abs(a.fs) < .5 && !a._turning) { a._turning = true; a.sqV += 2.5; } else if (Math.abs(a.fs) >= .5) a._turning = false;
    a.body.style.transform = 'translateY(' + (-(a.z * s + bob)).toFixed(1) + 'px) rotate(' + rot.toFixed(1) + 'deg) scale(' + fsx.toFixed(3) + ',1)';
    if (a.rig) drawRig(a, sz, sq, sqx, sqy, held, moving, now); else if (a.toon) drawToon(a, sq, sqx, sqy, held, moving, now); else drawBody(a, sz, sq, sqx, sqy, held, now);
    var f = held || sel === a ? '' : dof(a.d);
    if (a._f !== f) { a._f = f; a.body.style.filter = f; }
    var gap = Math.max(0, a.z - surf), sh = clamp(1 - gap / 300, .3, 1);
    if ((gap > 18) !== !!a._air) { a._air = gap > 18; a.el.classList.toggle('airborne', a._air); }
    a.shadow.style.transform = 'translateY(' + (-surf * s).toFixed(1) + 'px) scale(' + (sh * (1 + Math.max(0, sq) * .3)).toFixed(2) + ',' + sh.toFixed(2) + ')';
    a.shadow.style.opacity = sh.toFixed(2);
    // 地板倒影：只在地面上才有，离地越高越淡
    if (a.refl) {
      var ro = surf > 0 || a.mode === 'intro' ? 0 : clamp(1 - a.z / 160, 0, 1) * (night ? .06 : .16);
      a.refl.style.opacity = ro.toFixed(2);
      if (ro > 0) a.refl.style.transform = 'translateY(' + (a.z * s + bob).toFixed(1) + 'px) scale(' + (a.face * sqx).toFixed(3) + ',' + (-sqy).toFixed(3) + ')';
    }
    // 隐藏款的顶光：光斑落在脚下的表面上
    if (a.spot) {
      var pw = sz * 1.5;
      a.spot.style.width = pw + 'px'; a.spot.style.height = (Yf - surf * s) + 'px';
      a.spot.style.transform = 'translate(' + (X - pw / 2).toFixed(1) + 'px,0)';
      a.spot.style.zIndex = Math.max(2, parseInt(a.el.style.zIndex, 10) - 1);
      a.spot.style.opacity = a.mode === 'intro' ? '0' : held ? '.5' : '1';
    }
    if (a.bubbleT > 0) placeBubble(a);
  }

  /* ---------- 插画版的手脚：走路摆手迈步、被拎起来乱蹬、开心挥手、睡觉收手 ---------- */
  // 手只在自己那一边转（照片里手是举着的，比如小羊，也不会甩到脸上）
  function armAng(L, r, left) {
    var rest = L && L[6]; if (rest == null) return r;
    if (left && rest < 0) rest += 360;
    // 照片里手本来就举着（小羊的左手）：再往上举就缩进脑袋里看不见了，所以反过来往外、往下摆
    var raised = left ? rest > 215 : rest < -35;
    if (raised) r = -r;
    var th = rest + clamp(r, -60, 60);
    th = left ? clamp(th, 100, raised ? rest + 6 : 290) : clamp(th, raised ? rest - 6 : -110, 80);
    return th - rest;
  }
  function drawRig(a, sz, sq, sqx, sqy, held, moving, now) {
    var t = now / 1000, ph = a.phase, sw = Math.sin(ph), aL = 0, aR = 0, fL = 0, fR = 0, yL = 0, yR = 0, k = sz / 100;
    var br = a.mode === 'sleep' ? .025 * Math.sin(now / 1400 + a.breath) : .012 * Math.sin(now / 950 + a.breath);
    if (moving) { var amp = a.mode === 'walk' ? 1 : 1.3; aL = 10 + sw * 50 * amp; aR = -10 + sw * 50 * amp; yL = -Math.max(0, sw) * 12 * k * amp; yR = -Math.max(0, -sw) * 12 * k * amp; fL = -sw * 20; fR = -sw * 20; }
    else if (held) { aL = 95 + Math.sin(t * 9) * 25; aR = -95 - Math.sin(t * 9) * 25; fL = Math.sin(t * 11) * 16; fR = -Math.sin(t * 11) * 16; yL = Math.sin(t * 11) * 2 * k; yR = -yL; }
    else if (a.mode === 'fly') { aL = 85; aR = -85; fL = 16; fR = -16; }
    else if (a.mode === 'sleep') { aL = -10; aR = 10; }
    else if (a.mode === 'pet') { aL = 40 + Math.sin(t * 6) * 15; aR = -40 - Math.sin(t * 6) * 15; }
    else if (a.mode === 'giggle') { aL = 50 + Math.sin(t * 14 + 1) * 20; aR = -120 + Math.sin(t * 14) * 40; }
    else if (a.mode === 'eat') { aL = 45 + Math.sin(t * 12) * 12; aR = -45 - Math.sin(t * 12) * 12; }
    else if (a.mode === 'talk') { aR = -35 - Math.abs(Math.sin(t * 5)) * 55; aL = 12 + Math.sin(t * 3) * 8; }
    else if (a.mode === 'react') { aL = 90; aR = -90; yL = yR = -4 * k; }
    else if (a.mode === 'hurt' || a.flopT > 0) { aL = 60; aR = -60; }
    else if (a.act === 'stretch') { var s2 = Math.sin(Math.PI * clamp(1 - a.actT / 1.3, 0, 1)); aL = 130 * s2; aR = -130 * s2; }
    else if (a.act === 'wiggle') { aL = Math.sin(t * 20) * 40; aR = Math.sin(t * 20) * 40; }
    else if (a.act === 'hop' || a.crouchT > 0) { aL = 55; aR = -55; }
    else {
      // 闲着也不呆站：轻轻晃手，每隔几秒随机来个小动作（挥手 / 欢呼 / 拍手 / 招手）
      aL = 6 + Math.sin(t * 1.8 + a.breath) * 14; aR = -6 - Math.sin(t * 1.8 + a.breath + .6) * 14;
      if (!a.gest && a.mode === 'idle' && Math.random() < .012) a.gest = { k: pick(['wave', 'wave', 'cheer', 'clap', 'beckon']), t0: t, side: Math.random() < .5 ? 1 : -1 };
      if (a.gest) {
        var g = a.gest, e = t - g.t0, dur = g.k === 'clap' ? 1.2 : 1.6, env = Math.sin(Math.PI * clamp(e / dur, 0, 1));
        if (g.k === 'wave') { var w = -125 + Math.sin(e * 13) * 35; if (g.side > 0) aR = aR + (w - aR) * env; else aL = aL + (-w - aL) * env; }
        else if (g.k === 'cheer') { aL = aL + (120 + Math.sin(e * 16) * 12 - aL) * env; aR = aR + (-120 - Math.sin(e * 16) * 12 - aR) * env; yL = yR = -5 * k * env; }
        else if (g.k === 'clap') { var c = Math.abs(Math.sin(e * 14)); aL = aL + (-25 + 55 * c - aL) * env; aR = aR + (25 - 55 * c - aR) * env; }
        else if (g.k === 'beckon') { var bw = 70 + Math.sin(e * 10) * 30; if (g.side > 0) aR = aR + (-bw - aR) * env; else aL = aL + (bw - aL) * env; }
        if (e > dur) a.gest = null;
      }
    }
    if (!onGround(a) && !held && a.mode !== 'fly' && a.mode !== 'sleep') { aL = Math.max(aL, 70); aR = Math.min(aR, -70); fL = 14; fR = -14; }   // 跳起来：手张开、脚收一下
    if (a.dizzy > 0 && !held) { aL = Math.sin(now / 90) * 55; aR = Math.sin(now / 90 + 1.5) * 55; }
    if (a.grudge && a.mode === 'idle') { aL = -14; aR = 14; }
    var L = a.rig.LM, out = window.BDD_WARP.render(a.id, [armAng(L.aL, aL, true), armAng(L.aR, aR, false), fL, fR], [yL / sz, yR / sz]);
    a.warpImg = out; drawBody(a, sz, sq, sqx, sqy, held, now);
  }

  /* ---------- 卡通版：摆手、迈腿、眨眼、表情 ---------- */
  function drawToon(a, sq, sqx, sqy, held, moving, now) {
    var t = now / 1000, ph = a.phase, sw = Math.sin(ph), al = 12, ar = -12, ll = 0, lr = 0, hd = clamp(a.lean * 40, -12, 12), hb = 0, tl = Math.sin(t * 2 + a.breath) * 6, eye = '';
    var br = a.mode === 'sleep' ? .025 * Math.sin(now / 1400 + a.breath) : .012 * Math.sin(now / 950 + a.breath);
    if (moving) { var amp = a.mode === 'walk' ? 1 : 1.4; ll = sw * 24 * amp; lr = -sw * 24 * amp; al = 14 - sw * 30 * amp; ar = -14 - sw * 30 * amp; hb = -Math.abs(sw) * 1.5; tl = sw * 14; }
    else if (held) { al = 150 + Math.sin(t * 9) * 10; ar = -150 - Math.sin(t * 9) * 10; ll = Math.sin(t * 5) * 18 + a.ang * .3; lr = -Math.sin(t * 5) * 18 + a.ang * .3; eye = a.dizzy > 0 ? 'e-dizzy' : ''; }
    else if (a.mode === 'fly') { al = 120; ar = -120; ll = 18; lr = -18; }
    else if (a.mode === 'sleep') { al = 4; ar = -4; ll = 6; lr = -6; hd = 10 * (a.sleepSide || 1); eye = 'e-closed'; tl = 0; }
    else if (a.mode === 'pet') { al = 30 + Math.sin(t * 6) * 8; ar = -30 - Math.sin(t * 6) * 8; eye = 'e-happy'; hd = Math.sin(t * 4) * 6; }
    else if (a.mode === 'giggle') { al = 140 + Math.sin(t * 16) * 18; ar = -140 - Math.sin(t * 16) * 18; eye = 'e-happy'; }
    else if (a.mode === 'eat') { ar = 150 + Math.sin(t * 14) * 8; al = 20; eye = 'e-happy'; }
    else if (a.mode === 'talk') { ar = -40 - Math.abs(Math.sin(t * 5)) * 50; al = 16; }
    else if (a.mode === 'react') { al = 70; ar = -70; eye = 'e-happy'; }
    else if (a.mode === 'hurt' || a.flopT > 0) { al = 50; ar = -50; eye = 'e-closed'; }
    else if (a.act === 'stretch') { var k = Math.sin(Math.PI * clamp(1 - a.actT / 1.3, 0, 1)); al = 12 + 150 * k; ar = -12 - 150 * k; }
    else if (a.act === 'wiggle') { al = 40 + Math.sin(t * 20) * 25; ar = -40 + Math.sin(t * 20) * 25; }
    else { al = 12 + Math.sin(t * 1.6 + a.breath) * 4; ar = -12 - Math.sin(t * 1.6 + a.breath) * 4; }
    if (a.dizzy > 0 && !held) { eye = 'e-dizzy'; hd = Math.sin(now / 160) * 14; }
    if (a.grudge && !eye) { hd = -8; al = 40; ar = -40; }
    // 眨眼
    if (!eye && (a.blinkT -= .016) <= 0) { if (a.blinkT < -.12) a.blinkT = rand(2, 5); else eye = 'e-closed'; }
    if (a._eye !== eye) { if (a._eye) a.toon.classList.remove(a._eye); if (eye) a.toon.classList.add(eye); a._eye = eye; }
    a.toon.setAttribute('style', '--al:' + al.toFixed(1) + 'deg;--ar:' + ar.toFixed(1) + 'deg;--ll:' + ll.toFixed(1) + 'deg;--lr:' + lr.toFixed(1) + 'deg;--hd:' + hd.toFixed(1) + 'deg;--hb:' + hb.toFixed(1) + 'px;--tl:' + tl.toFixed(1) + 'deg');
    a.toonWrap.style.transform = 'scale(' + (sqx * (1 + br * .6)).toFixed(3) + ',' + (sqy * (1 + br)).toFixed(3) + ')';
  }

  /* ---------- 软体身体：把照片切成横条，每一条按弹簧偏移、按压扁鼓起来 ---------- */
  var STRIPS = 26;
  function drawBody(a, sz, sq, sqx, sqy, held, now) {
    var img = a.warpImg || a.src, cv = a.cv, c = a.ctx, wm = a.warpImg ? window.BDD_WARP.M : 0;
    if (!wm && (!img.complete || !img.naturalWidth)) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var cw = Math.round(sz * 1.5 * dpr), ch = Math.round(sz * 1.15 * dpr);
    if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
    c.clearRect(0, 0, cw, ch);
    var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, k = Math.min(sz / iw, sz / ih) * dpr * (1 + 2 * wm);
    var dw = iw * k, dh = ih * k, cx = cw / 2, bottom = ch + dh * wm / (1 + 2 * wm) * sqy;   // 网格版四周多留了边（手伸出去的地方）
    var Hh = dh * sqy;
    // 呼吸：胸口那一段一起一伏（睡觉的时候慢、深）
    var br = (a.mode === 'sleep' ? .03 : .012) * Math.sin(now / (a.mode === 'sleep' ? 1400 : 950) + a.breath);
    var lean = a.lean * a.fs, bulge = Math.max(0, sq) * .28 - Math.max(0, -sq) * .1;
    function off(v) { return lean * dh * (held ? -Math.pow(1 - v, 1.5) : Math.pow(v, 1.7)); }
    if (a._is3d) {
      window.Play3D.draw(a.id, c, cw, ch, { yaw: a.yaw3, tilt: -.17, sqx: sqx * (1 + br * .6), sqy: sqy * (1 + br), lean: a.lean, held: held, night: night });
      return;
    }
    var hs = Hh / STRIPS;
    for (var i = 0; i < STRIPS; i++) {
      var vT = 1 - i / STRIPS, vB = 1 - (i + 1) / STRIPS, v = (vT + vB) / 2;   // 0 = 脚，1 = 头顶
      var wk = sqx * (1 + bulge * Math.sin(Math.PI * v) + br * Math.sin(Math.PI * clamp((v - .2) / .6, 0, 1)));
      var w = dw * wk, yT = bottom - Hh + hs * i, oT = off(vT), oB = off(vB), k2 = (oB - oT) / hs;
      // 每一条斜切一下，上下边正好接上相邻的条，轮廓是连续的，不会有台阶
      c.setTransform(1, 0, k2, 1, oT - k2 * yT, 0);
      c.drawImage(img, 0, ih * i / STRIPS, iw, ih / STRIPS, cx - w / 2, yT, w, hs + .9);
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
  }
  function dust(a, n, big) {
    var s = scaleAt(a.d), X = sx(a.x, a.d), Y = fy(a.d) - surfaceAt(a.x, a.d) * s;
    for (var i = 0; i < n; i++) {
      var p = document.createElement('i');
      p.className = 'pg-dust' + (big ? ' big' : '');
      var r = (big ? rand(10, 18) : rand(5, 9)) * s, dx = (big ? rand(-1, 1) * SIZE * .5 : -a.face * rand(4, 14)) * s;
      p.style.cssText = 'left:' + (X - r / 2).toFixed(1) + 'px;top:' + (Y - r / 2).toFixed(1) + 'px;width:' + r.toFixed(1) + 'px;height:' + r.toFixed(1) + 'px;--dx:' + dx.toFixed(1) + 'px;--dy:' + (-rand(4, big ? 22 : 10) * s).toFixed(1) + 'px';
      fxEl.appendChild(p);
      setTimeout(function (q) { return function () { q.remove(); }; }(p), 700);
    }
  }

  /* ---------- 小特效 ---------- */
  function crumbs(a) {
    var h = headXY(a), c = document.createElement('i');
    c.className = 'crumb'; c.style.left = (h.X + rand(-10, 10)) + 'px'; c.style.top = (h.Y + SIZE * scaleAt(a.d) * .35) + 'px';
    c.style.setProperty('--dx', rand(-26, 26) + 'px'); fxEl.appendChild(c); setTimeout(function () { c.remove(); }, 700);
  }
  function zzz(a) {
    var h = headXY(a), z = document.createElement('b');
    z.className = 'zz'; z.textContent = 'z'; z.style.left = (h.X + SIZE * scaleAt(a.d) * .25) + 'px'; z.style.top = h.Y + 'px';
    fxEl.appendChild(z); setTimeout(function () { z.remove(); }, 2200);
  }
  function bumpStar(a) {
    var h = headXY(a), s = document.createElement('i');
    s.className = 'ouch'; s.style.left = (h.X + SIZE * scaleAt(a.d) * .12) + 'px'; s.style.top = (h.Y - 4) + 'px';
    fxEl.appendChild(s); setTimeout(function () { s.remove(); }, 1400);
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
      if (r && r.status === 'ok') {
        a.card.love = r.love; hearts(a, r.gained > 2 ? 6 : 4); if (sel === a) renderSel();
        // 贵人效应：第一次触发时提示一下，同时让隐藏款「看过来」
        if (r.gained > 2 && !patronTold) { patronTold = true; toast(t('patronOn'), 3200); actors.filter(isSecret).forEach(function (s) { s.face = s.x < a.x ? 1 : -1; hearts(s, 3, 'i-star'); }); }
      }
      else if (r && r.status === 'tired' && !a.toldTired) { a.toldTired = true; say(a, t('playTired')); }
    }, function () { /* ignore */ });
  }

  /* ---------- 手指：点 / 连点 / 按住 / 拖 / 甩 / 扔 ---------- */
  function bindActor(a) {
    var st = null;
    a.el.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') a.hoverT = performance.now(); });
    a.el.addEventListener('pointerleave', function () { a.hoverT = 0; });
    a.el.addEventListener('pointerdown', function (e) {
      e.preventDefault(); e.stopPropagation();
      try { a.el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      var p = parkXY(e);
      a.press = 1; SFX.poke();
      st = { X: p.X, Y: p.Y, drag: false, pts: [{ X: p.X, Y: p.Y, t: performance.now() }], flips: [], lastSign: 0, lastVx: 0, shake: 0 };
      st.timer = setTimeout(function () { if (st && !st.drag) { st.pet = true; a.mode = 'pet'; a.t = 99; a.target = null; say(a, line(a, 'pet')); SFX.squeak(); } }, 420);
    });
    a.el.addEventListener('pointermove', function (e) {
      if (!st) return;
      var p = parkXY(e), now = performance.now();
      st.pts.push({ X: p.X, Y: p.Y, t: now }); if (st.pts.length > 8) st.pts.shift();
      if (!st.drag && !st.pet && Math.abs(p.X - st.X) + Math.abs(p.Y - st.Y) > 10) {
        st.drag = true; clearTimeout(st.timer);
        a.mode = 'held'; a.target = null; a.vz = 0; a.chaseBall = null; a.peak = a.z;
        a.el.classList.add('held'); vibrate(8);
      }
      if (!st.drag) return;
      // 拎着：先看手指下面是不是哪个台子的台面（拎到台子上方，松手就落在台子上）；不是的话，脚下 40px 是地板上的影子
      var bodyH = SIZE * scaleAt(a.d), footY = p.Y + bodyH * .92, over = null;
      pods.forEach(function (pp) {
        for (var k = 0; k <= 10; k++) {
          var dd = pp.d + pp.rd - k * pp.rd / 5, xx = xFrom(p.X, dd);
          if (!onPod(pp, xx, dd)) continue;
          var yTop = fy(dd) - pp.h * scaleAt(dd);
          if (footY <= yTop + 12 && footY >= yTop - 110) { var err = Math.abs(yTop - (footY + 34)); if (!over || err < over.err) over = { d: dd, x: xx, h: pp.h, err: err }; }
        }
      });
      if (over) { a.d = over.d; a.x = over.x; a.z = Math.min(over.h + 330, Math.max(over.h + 6, (fy(over.d) - footY) / scaleAt(over.d))); }
      else {
        var d = dFromY(footY + 40); a.d = d; a.x = xFrom(p.X, d);
        a.z = Math.min(330, Math.max(surfaceAt(a.x, a.d) + 6, (fy(d) - footY) / scaleAt(d)));
      }
      a.peak = Math.max(a.peak, a.z);
      // 钟摆：手快速往哪边走，身子就往反方向荡
      var q = st.pts[st.pts.length - 2] || st.pts[0], dtt = Math.max(8, now - q.t) / 1000, vx = (p.X - q.X) / dtt;
      var ax = (vx - st.lastVx) / dtt; st.lastVx = vx;
      a.angV += ((-120 * a.ang - 7 * a.angV) - clamp(ax, -40000, 40000) * .0016) * dtt;
      a.ang = clamp(a.ang + a.angV * dtt, -70, 70);
      // 来回甩：快速换方向几次就开始晕
      var sign = vx > 700 ? 1 : vx < -700 ? -1 : 0;
      if (sign && sign !== st.lastSign) { if (st.lastSign) st.flips.push(now); st.lastSign = sign; }
      st.flips = st.flips.filter(function (f) { return now - f < 1600; });
      if (st.flips.length >= 3) {
        st.shake += dtt;
        if (!st.shook) { st.shook = true; say(a, isSecret(a) ? lineOr(a, 'shake', 'shakeLines') : pick(t(a.tr.grumpy ? 'grumpyLines' : brave(a) ? 'braveLines' : 'shakeLines')), 1800); }
      }
    });
    function end() {
      if (!st) return;
      clearTimeout(st.timer);
      var s0 = st; st = null;
      a.el.classList.remove('held');
      if (s0.drag) {
        // 只看松手前 0.1 秒内的移动：停住再松手就是放下，不是扔
        var nowT = performance.now(), recent = s0.pts.filter(function (q) { return nowT - q.t < 110; });
        var vxp = 0, vyp = 0, speed = 0;
        if (recent.length >= 2) {
          var p0 = recent[0], p1 = recent[recent.length - 1], dtt = Math.max(16, p1.t - p0.t) / 1000;
          vxp = (p1.X - p0.X) / dtt; vyp = (p1.Y - p0.Y) / dtt; speed = Math.sqrt(vxp * vxp + vyp * vyp);
        }
        a.mode = 'fly'; a.target = null;
        var thrown = speed > 500; if (thrown) SFX.whoosh();
        a.vx = thrown ? clamp(vxp / W * .9, -1.8, 1.8) : 0;
        a.vd = thrown ? clamp(vyp / (GB - GT) * .3, -.9, .9) : 0;
        a.vz = thrown ? clamp(-vyp * .5, -200, 900) : 0;
        if (a.vx) a.face = a.vx > 0 ? 1 : -1;
        if (s0.shake > .2) {
          var tol = a.tr.shake + (brave(a) ? .4 : 0);
          a.dizzy = clamp(1.5 + s0.shake * 5 * (1.3 - tol), 1.2, 6);
          setTimeout(function () { say(a, isSecret(a) ? lineOr(a, 'dizzy', 'dizzyLines') : pick(t(brave(a) && a.dizzy < 2.5 ? 'braveLines' : 'dizzyLines')), 2200); }, 550);
        }
        return;
      }
      if (s0.pet) { a.mode = 'idle'; a.t = rand(.6, 1.2); playLove(a); if (a.grudge) forgive(a); return; }
      tapActor(a);
    }
    a.el.addEventListener('pointerup', end);
    a.el.addEventListener('pointercancel', end);
  }
  /* ---------- 脾气（pet-traits.js，和桌宠共用）：戳多了生气躲开 / 调皮的叼走鼠标 / 主动找你聊天 ---------- */
  function ptOf(a) { return a.pt || (a.pt = window.BDD_TRAITS ? window.BDD_TRAITS.of(a.id) : { patience: 6, cheeky: 0, clingy: .5 }); }
  function ptSay(k) { return window.BDD_TRAITS ? window.BDD_TRAITS.say(k, B.state.lang || 'fr') : ''; }
  function annoyed(a) {
    var n = performance.now(), pt = ptOf(a);
    a.annoy = Math.max(0, (a.annoy || 0) - (n - (a.annoyT || n)) / 6000) + 1; a.annoyT = n;
    if (a.grudge > n) { say(a, ptSay('annoyed'), 1800, true); fleeFrom(a, pointerX, true); return true; }
    if (a.annoy >= pt.patience + 2) {                       // 忍不住了：生气 30 秒，鼠标靠近就躲开；长按摸摸、喂吃的可以哄好
      a.grudge = n + 30000; a.annoy = pt.patience * .5;
      a.mode = 'react'; a.t = 1.2; a.target = null; a.act = 'shake'; a.actT = .7; a.sqV += 4;
      a.el.classList.add('sulk'); say(a, ptSay('annoyed'), 2600, true);
      return true;
    }
    return false;
  }
  function forgive(a) { a.grudge = 0; a.annoy = 0; a.el.classList.remove('sulk'); say(a, ptSay('forgive'), 2400, true); hearts(a, 4); }
  function fleeFrom(a, px, force) {
    var n = performance.now(); if (!force && a.fleeT && n - a.fleeT < 1500) return;
    if (busy(a) || (theater && theater.cast.indexOf(a) > -1)) return;
    a.fleeT = n;
    var dir = px != null && px > sx(a.x, a.d) ? -1 : 1;
    walkTo(a, { x: clamp(a.x + dir * rand(.18, .3), .05, .95), d: clamp(a.d + rand(-.12, .12), .05, .98) }, 1.6);   // 不会跑太快
    a.face = dir;
    if (Math.random() < .35) say(a, ptSay('flee'), 1600, true);
  }
  function grudgeTick(a) {
    if (performance.now() > a.grudge) { a.grudge = 0; a.el.classList.remove('sulk'); return; }
    if (pointerX == null || !(a.mode === 'idle' || a.mode === 'walk') || !onGround(a)) return;
    var s0 = scaleAt(a.d), X = sx(a.x, a.d), Y = fy(a.d) - a.z * s0 - SIZE * s0 * .5;
    if (Math.abs(pointerX - X) < SIZE * s0 * .9 && (pointerY == null || Math.abs(pointerY - Y) < SIZE * s0 * 1.1)) fleeFrom(a, pointerX);
  }
  var FINE = window.matchMedia ? window.matchMedia('(pointer: fine)').matches : false;
  var PGFAST = /[?&]pgfast=1/.test(location.search);   // 测试用：主动聊天、叼鼠标不用等
  if (/[?&]pgdebug=1/.test(location.search)) window.__pg = function () { return actors; };   // 测试用
  function moodTick(now, dt) {
    if (visitor || theater) return;
    // 叼鼠标：只在电脑上（有鼠标），鼠标在它身上停 1 秒以上，冷却 2~3 分钟
    if (!stealing && FINE) actors.forEach(function (a) {
      var c = ptOf(a).cheeky;
      if (!c || stealing || !a.hoverT || now - a.hoverT < 1000 || a.grudge || busy(a) || askA === a || a.mode === 'sleep') return;
      if (now - lastStealT < (PGFAST ? 4000 : 120000 * (1.6 - c))) return;
      if (Math.random() < c * dt * 1.5) startSteal(a);
    });
    if (stealing) {
      var h = headXY(stealing.a);
      stealing.el.style.transform = 'translate(' + (h.X + stealing.a.face * 6).toFixed(1) + 'px,' + (h.Y + SIZE * scaleAt(stealing.a.d) * .35).toFixed(1) + 'px) rotate(' + (-20 * stealing.a.face) + 'deg)';
      if ((stealing.t -= dt) <= 0) endSteal('drop');
    }
    // 主动聊天：隔一两分钟，挑一只（越黏人越容易被挑中）问你一个问题
    if (!nextAsk) nextAsk = now + (PGFAST ? 2500 : rand(40, 80) * 1000);
    if (!askA && now > nextAsk && window.BDD_TRAITS && !document.hidden) {
      nextAsk = now + rand(100, 200) * 1000;
      var pool = actors.filter(function (a) { return a.mode === 'idle' && onGround(a) && !a.grudge; });
      var tot = 0; pool.forEach(function (a) { tot += .2 + ptOf(a).clingy; });
      var r = Math.random() * tot, pickA = null;
      pool.forEach(function (a) { if (pickA) return; r -= .2 + ptOf(a).clingy; if (r <= 0) pickA = a; });
      if (pickA) startAsk(pickA); else nextAsk = now + 6000;   // 现在都在忙：过一会儿再问
    }
  }
  function startSteal(a) {
    lastStealT = performance.now(); a.hoverT = 0;
    var el = document.createElement('i'); el.className = 'pg-fakecur'; fxEl.appendChild(el);
    stealing = { a: a, el: el, t: rand(1.5, 2), fight: 0 };
    park.classList.add('pg-steal');
    walkTo(a, { x: a.x < .5 ? rand(.62, .9) : rand(.1, .38), d: clamp(a.d + rand(-.15, .15), .1, .98) }, 2.2);
    a.sqV += 4; say(a, ptSay('steal'), 1800, true);
  }
  function endSteal(how) {
    var s0 = stealing; if (!s0) return; stealing = null;
    park.classList.remove('pg-steal');
    s0.el.classList.add('drop'); setTimeout(function () { s0.el.remove(); }, 600);
    var a = s0.a;
    if (how === 'caught') { say(a, ptSay('caught'), 2000, true); hop(a, 280); hearts(a, 5); playLove(a); }
    else if (how === 'lost') { say(a, ptSay('lost'), 1800, true); a.act = 'shake'; a.actT = .6; }
    else { say(a, ptSay('drop'), 1800, true); hop(a, 220); hearts(a, 3); }
  }
  function startAsk(a) {
    var q = window.BDD_TRAITS.talk(a.id, B.state.lang || 'fr');
    askA = a; a.ask = q; a.mode = 'idle'; a.t = 22; a.target = null; a.sqV += 3; hop(a, 200);
    if (pointerX != null) a.face = pointerX > sx(a.x, a.d) ? 1 : -1;
    a.bub.innerHTML = B.esc(q.q) + '<span class="pa-opts">' + q.a.map(function (x, i) { return '<button type="button" data-pa-a="' + i + '">' + B.esc(x.t) + '</button>'; }).join('') + '</span>';
    a.bub.classList.add('ask'); a.bubbleT = 22;
    a.bub.classList.remove('on'); void a.bub.offsetWidth; a.bub.classList.add('on');
    placeBubble(a);
  }
  function answerAsk(i) {
    var a = askA; if (!a || !a.ask) return;
    var x = a.ask.a[i]; if (!x) return;
    askA = null; a.bub.classList.remove('ask');
    say(a, x.r, 3600, true); a.t = rand(1, 2);
    if (x.m === 'happy') { hop(a, 280); hearts(a, 5); playLove(a); }
    else if (x.m === 'calm') { a.act = 'stretch'; a.actT = 1.3; a.t = rand(3, 5); }
    else if (x.m === 'sad') { a.face = -a.face; a.act = 'shake'; a.actT = .5; }
    else if (x.m === 'sleep') { a.mode = 'sleep'; a.t = rand(8, 14); a.nap = true; }
    else if (x.m === 'play') { walkTo(a, randomSpot(a, false), 2.2); }
  }
  function tapActor(a) {
    select(a);
    if (evOnTap(a)) return;
    if (stealing && stealing.a === a) { endSteal('caught'); return; }
    if (askA === a) return;
    if (annoyed(a)) return;
    var now = Date.now();
    a.taps = a.taps.filter(function (x) { return now - x < 1000; }).concat(now);
    if (a.mode === 'sleep') { a.mode = 'react'; a.t = 2.4; hop(a, 260); say(a, line(a, 'wake')); setTimeout(function () { if (bedtime(a) && !busy(a)) goSleep(a); }, 6000); return; }
    if (a.taps.length >= 3) { a.taps = []; a.mode = 'giggle'; a.t = 1.6; a.target = null; say(a, line(a, 'spam')); playLove(a); return; }
    if (busy(a)) return;
    a.mode = 'react'; a.t = .9; a.target = null;
    var e = a.energy;
    a.sqV += 5; a.leanV += (Math.random() < .5 ? -1 : 1) * 3.2;
    if (a.move === 'spin' || a.move === 'hop' || a.move === 'zoom' || a.move === 'bounce') hop(a, 240 + e * 100);
    else if (a.tr.shy) { a.face *= -1; a.sqV += 3; }
    else if (a.move === 'stomp') { hop(a, 160); }
    else { a.act = a.move === 'wiggle' ? 'wiggle' : 'look'; a.actT = .8; }
    say(a, line(a, 'pokes'));
    hearts(a, 2);
  }

  /* ---------- 选中：名字、喜好、这一只的小怪癖 ---------- */
  function select(a) { if (sel) sel.el.classList.remove('sel'); sel = a; a.el.classList.add('sel'); renderSel(); }
  function toyName(k) { return k === 'ball' ? t('ballFree') : t('it_' + k); }
  function renderSel() {
    if (!sel) { selEl.hidden = true; return; }
    var c = sel.card, d = B.ALL[sel.id], li = B.loveInfo(c.love || 0), tr = sel.tr, sep = B.state.lang === 'zh' ? '、' : ', ';
    var toys = Object.keys(tr.toy), fav = toys.filter(function (k) { return tr.toy[k] >= .8; }), bad = toys.filter(function (k) { return tr.toy[k] < 0; });
    if (tr.climb >= .9) fav.push('high'); if (tr.climb <= .1 && !tr.heavy) bad.push('high');
    var nm = function (k) { return k === 'high' ? t('highPlaces') : toyName(k); };
    var likesTxt = [t('it_' + tr.fav)].concat(fav.map(nm)).join(sep), noTxt = (tr.no ? [t('it_' + tr.no)] : []).concat(bad.map(nm)).join(sep);
    selEl.hidden = false;
    selEl.innerHTML = '<div class="sel-main"><b>' + B.esc(c.pet_name || B.L(d.name)) + '</b> ' + B.starTag(c.stars || 1) +
      (visitor ? '' : '<span class="sel-love">' + B.esc(t('loveLv', { lv: li.lv })) + '</span>') +
      (visitor || !sel.code ? '' : (B.canChat(sel.id, c.stars || 1) ? '<button class="link-btn sel-chat" data-sel-chat>' + B.esc(t('actChat')) + '</button>' : '') + '<button class="link-btn" data-sel-more>' + B.esc(t('morePanel')) + '</button>') + '</div>' +
      '<div class="sel-traits"><span>' + B.esc(t('likesLabel')) + ' ' + B.esc(likesTxt) + '</span>' + (noTxt ? '<span>' + B.esc(t('dislikesLabel')) + ' ' + B.esc(noTxt) + '</span>' : '') +
      '<span class="quirk">' + B.esc(t('quirkLabel')) + ' ' + B.esc(visitor ? t('quirkHidden') : t('q_' + sel.quirk)) + '</span></div>' +
      (visitor ? '<button class="btn btn-buy mini sel-take" data-cta="buy">' + B.esc(t('takeHome')) + '</button>' : '');
  }

  /* ---------- 球 / 毛线球：喜欢的追，讨厌的躲 ---------- */
  function spawnBall(kind, x, d, z, vx, vd, vz) {
    var b = balls.filter(function (q) { return q.kind === kind; })[0];
    if (!b) {
      b = { kind: kind, el: document.createElement('div'), spin: 0 };
      b.el.className = 'pg-ball ball-' + kind;
      b.el.innerHTML = kind === 'yarn' ? '<span class="ball-in">' + B.ITEM_SVG.yarn + '</span>' : '<span class="ball-in"></span>';
      actorsEl.appendChild(b.el); balls.push(b);
    }
    b.x = x; b.d = d; b.z = z; b.vx = vx; b.vd = vd; b.vz = vz;
    actors.forEach(function (a) {
      if (busy(a) || a.mode === 'sleep') return;
      var like = likes(a, kind);
      if (like >= .5 || (like > .1 && Math.random() < like + .2)) setTimeout(function () { if (busy(a)) return; a.mode = 'chase'; a.chaseBall = b; a.speed = .05 + a.energy * .12; a.t = 9; }, rand(80, 500) * (1.3 - a.energy));
      else if (like < 0) { say(a, pick(t('hateToyLines'))); walkTo(a, { x: clamp(a.x + (a.x < b.x ? -.25 : .25), .05, .95), d: a.d }, 1.6); }
      else { a.face = b.x > a.x ? 1 : -1; if (Math.random() < .35) say(a, '……'); }
    });
  }
  function updateBall(b, dt) {
    var nx = b.x + b.vx * dt, nd = b.d + b.vd * dt;
    if (surfaceAt(nx, nd) > b.z + 2) { b.vx *= -.6; b.vd *= -.6; } else { b.x = nx; b.d = nd; }
    if (b.x < .03 || b.x > .97) { b.vx *= -.7; b.x = clamp(b.x, .03, .97); }
    if (b.d < 0 || b.d > 1) { b.vd *= -.7; b.d = clamp(b.d, 0, 1); }
    var surf = surfaceAt(b.x, b.d);
    if (b.z > surf || b.vz) {
      b.vz -= G * dt; b.z += b.vz * dt;
      if (b.z <= surf) { b.z = surf; b.vz = Math.abs(b.vz) > 120 ? -b.vz * (b.kind === 'yarn' ? .25 : .6) : 0; }
    }
    if (b.z <= surf + .5) { var f = Math.pow(b.kind === 'yarn' ? .12 : .32, dt); b.vx *= f; b.vd *= f; }
    b.spin += b.vx * dt * 900;
  }
  function renderBall(b) {
    var s = scaleAt(b.d), sz = SIZE * .3 * s, surf = surfaceAt(b.x, b.d), gap = Math.max(0, (b.z - surf) * s);
    b.el.style.width = b.el.style.height = sz + 'px';
    b.el.style.transform = 'translate(' + (sx(b.x, b.d) - sz / 2) + 'px,' + (fy(b.d) - sz - surf * s) + 'px)';
    b.el.style.setProperty('--lift', (-gap).toFixed(0) + 'px');
    b.el.style.setProperty('--rot', (b.spin % 360).toFixed(0) + 'deg');
    b.el.style.setProperty('--sh', clamp(1 - gap / 200, .3, 1).toFixed(2));
    var p = surf > 0 ? podAt(b.x, b.d) : null;
    b.el.style.zIndex = p ? Math.round(10 + (p.d + p.rd) * 1000 + 2) : Math.round(10 + b.d * 1000 + 1);
  }
  function kick(a, b) {
    b.vx = a.face * rand(.25, .55); b.vd = rand(-.3, .3); b.vz = rand(260, 480);
    hop(a, 260 + a.energy * 150);
    a.mode = 'react'; a.t = rand(.4, .9);
    if (Math.random() < .5) say(a, pick(t('playLines')), 1600);
    playLove(a);
    actors.forEach(function (o) { if (o !== a && o.mode === 'chase') o.t = Math.max(o.t, 3); });
  }

  /* ---------- 泡泡：喜欢泡泡的跳起来戳 ---------- */
  function blowBubbles(x, d) {
    for (var i = 0; i < 7; i++) {
      var el = document.createElement('i'); el.className = 'pg-bubble'; fxEl.appendChild(el);
      bubbles.push({ x: clamp(x + rand(-.14, .14), .05, .95), d: clamp(d + rand(-.1, .1), .3, .98), h: rand(30, 90), vh: rand(18, 34), ph: rand(0, 6), el: el, life: rand(7, 11) });
    }
    actors.forEach(function (a) {
      if (busy(a) || a.mode === 'sleep') return;
      var like = likes(a, 'bubbles');
      if (Math.random() < like + .1) { a.mode = 'idle'; a.t = rand(.2, 1); a.wantsBubble = true; }
      else if (like < .25 && Math.random() < .3) say(a, '……');
    });
  }
  function updateBubbles(dt) {
    for (var i = bubbles.length - 1; i >= 0; i--) {
      var q = bubbles[i]; q.h += q.vh * dt; q.ph += dt * 2; q.life -= dt;
      var s = scaleAt(q.d), X = sx(q.x + Math.sin(q.ph) * .01, q.d), Y = fy(q.d) - q.h * s;
      q.el.style.transform = 'translate(' + X + 'px,' + Y + 'px) scale(' + s.toFixed(2) + ')';
      var popped = false;
      actors.forEach(function (a) {
        if (popped || !a.wantsBubble || busy(a) || a.mode === 'sleep') return;
        if (a.mode === 'idle' && !a.target && Math.abs(a.x - q.x) > .03) walkTo(a, { x: q.x, d: q.d }, 1.6);
        if (Math.abs(a.x - q.x) < .05 && Math.abs(a.d - q.d) < .08) {
          if (onGround(a)) hop(a, Math.min(760, 300 + q.h * 3.2));
          if (a.z + SIZE * .8 > q.h) { popped = true; a.wantsBubble = Math.random() < .6; playLove(a); }
        }
      });
      if (popped) SFX.pop();
      if (popped || q.life <= 0 || Y < -30) { q.el.classList.add('pop'); (function (el) { setTimeout(function () { el.remove(); }, 260); })(q.el); bubbles.splice(i, 1); }
    }
    if (!bubbles.length) actors.forEach(function (a) { a.wantsBubble = false; });
  }

  /* ---------- 风筝：最喜欢风筝的那只拉着跑 ---------- */
  function flyKite() {
    var runners = actors.filter(function (a) { return !busy(a) && a.mode !== 'sleep' && likes(a, 'kite') > 0; }).sort(function (p, q) { return likes(q, 'kite') + q.energy - likes(p, 'kite') - p.energy; });
    if (!runners.length) { toast(t('nobodyKite')); return; }
    var a = runners[0];
    if (!kite) { kite = { el: document.createElement('div'), line: document.createElementNS('http://www.w3.org/2000/svg', 'svg') }; kite.el.className = 'pg-kite'; kite.el.innerHTML = B.ITEM_SVG.kite; kite.line.setAttribute('class', 'pg-kite-line'); fxEl.appendChild(kite.line); fxEl.appendChild(kite.el); }
    kite.a = a; kite.kx = sx(a.x, a.d); kite.ky = GT * .4; kite.el.style.display = kite.line.style.display = '';
    a.mode = 'kite'; a.t = 11; a.target = null; a.speed = .05 + a.energy * .12;
    say(a, pick(t('playLines'))); playLove(a);
  }
  function updateKite(dt) {
    if (!kite || !kite.a) return;
    var a = kite.a, h = headXY(a), hx = h.X, hy = h.Y + 10;
    var tx = hx - a.face * W * .18, ty = Math.max(24, GT * .35 + Math.sin(performance.now() / 700) * 18);
    kite.kx += (tx - kite.kx) * Math.min(1, dt * 1.6); kite.ky += (ty - kite.ky) * Math.min(1, dt * 1.6);
    kite.el.style.transform = 'translate(' + (kite.kx - 22) + 'px,' + (kite.ky - 22) + 'px) rotate(' + (Math.sin(performance.now() / 400) * 12) + 'deg)';
    kite.line.setAttribute('viewBox', '0 0 ' + W + ' ' + H); kite.line.setAttribute('width', W); kite.line.setAttribute('height', H);
    kite.line.innerHTML = '<path d="M' + hx + ' ' + hy + ' Q' + ((hx + kite.kx) / 2) + ' ' + (Math.max(hy, kite.ky) + 30) + ' ' + kite.kx + ' ' + (kite.ky + 18) + '" stroke="#1f2a48" stroke-width="1.2" fill="none" opacity=".45"/>';
    if (a.mode !== 'kite') kiteEnd();
  }
  function kiteEnd() { if (kite) { kite.a = null; kite.el.style.display = kite.line.style.display = 'none'; } }

  /* ---------- 吃的：最爱的特别开心；不吃的会拒绝（不扣积分） ---------- */
  function feed(a, id, food) {
    if (visitor || !B.state.user) { toast(t('playLogin')); if (food) removeFood(food); return; }
    if (!a.code) return;
    if (a.tr.no === id) {
      a.mode = 'react'; a.t = 1; a.face = -a.face; say(a, lineOr(a, 'refuse', 'refuseLines'));
      if (food) { food.eating = false; food.refused = (food.refused || []).concat(a); setTimeout(function () { assignFood(food); }, 600); }
      return;
    }
    a.mode = 'eat'; a.t = 1.8; a.target = null;
    var it = B.shopList().filter(function (x) { return x.id === id; })[0];
    B.state.api.giveItem(a.code, id).then(function (r) {
      if (food) removeFood(food);
      if (!r || r.status !== 'ok') { a.mode = 'idle'; a.t = .5; toast(r && r.status === 'not_enough' ? t('notEnough') : t('netError')); return; }
      a.card.love = r.love; B.setPoints(r.points, -(it ? it.price : 0)); updatePts();
      SFX.nom();
      if (a.tr.fav === id) { say(a, lineOr(a, 'fav', 'favLines')); hearts(a, 8); a.vz = 0; setTimeout(function () { hop(a, 260); }, 1900); }
      else { say(a, pick(t('eatLines'))); hearts(a, 4); }
      if (sel === a) renderSel();
    }, function () { if (food) removeFood(food); a.mode = 'idle'; toast(t('netError')); });
  }
  function dropFood(id, x, d) {
    var el = document.createElement('div'); el.className = 'pg-food'; el.innerHTML = B.ITEM_SVG[id] || '';
    actorsEl.appendChild(el);
    var z = surfaceAt(x, d), s = scaleAt(d), sz = SIZE * .3 * s;
    el.style.width = el.style.height = sz + 'px'; el.style.transform = 'translate(' + (sx(x, d) - sz / 2) + 'px,' + (fy(d) - sz - z * s) + 'px)';
    var p = z ? podAt(x, d) : null; el.style.zIndex = p ? Math.round(10 + (p.d + p.rd) * 1000 + 2) : Math.round(10 + d * 1000);
    var f = { id: id, x: x, d: d, el: el };
    foods.push(f); assignFood(f);
  }
  function assignFood(f) {
    if (foods.indexOf(f) < 0) return;
    var best = null, bd = 9;
    actors.forEach(function (a) {
      if ((a.mode !== 'idle' && a.mode !== 'walk' && a.mode !== 'talk') || (f.refused || []).indexOf(a) >= 0 || a.tr.no === f.id) return;
      if (surfaceAt(f.x, f.d) > 30 + climbs(a) * 100) return;
      var q = Math.abs(a.x - f.x) + Math.abs(a.d - f.d) * .6 - (likes(a, 'food') > .8 ? .3 : 0) - (a.tr.fav === f.id ? .2 : 0);
      if (q < bd) { bd = q; best = a; }
    });
    f.claimer = best; f.since = performance.now();
    if (!best) return;
    walkTo(best, { x: f.x + (best.x < f.x ? -.03 : .03), d: f.d, pod: podAt(f.x, f.d) }, likes(best, 'food') > .8 ? 2.2 : 1.6, function () { best.face = f.x > best.x ? 1 : -1; f.eating = true; feed(best, f.id, f); });
  }
  function patrolFood() {
    foods.forEach(function (f) { if (f.eating) return; var c = f.claimer; if (!c || c.mode !== 'walk' || !c.onArrive || performance.now() - f.since > 15000) assignFood(f); });
  }
  function removeFood(f) { var i = foods.indexOf(f); if (i >= 0) foods.splice(i, 1); f.el.remove(); }

  /* ---------- 托盘 ---------- */
  function ownedToys() { return (B.state.game && B.state.game.bgs) || []; }
  function themeName(k) { return k === 'studio' ? t('themeStudio') : t('it_bg_' + k); }
  function renderTray() {
    var foodsHtml = B.shopList().filter(function (it) { return it.kind === 'food'; }).map(function (it) {
      return '<button class="tray-item' + (visitor ? ' locked' : '') + '" data-food="' + it.id + '">' + B.ITEM_SVG[it.id] + '<small>' + it.price + '</small></button>';
    }).join('');
    var own = ownedToys(), th = THEMES[theme] || THEMES.studio;
    var toysHtml = '<button class="tray-item" data-toy="ball"><span class="mini-ball"></span><small>' + B.esc(t('ballFree')) + '</small></button>' +
      B.shopList().filter(function (it) { return it.kind === 'toy'; }).map(function (it) {
        var has = !visitor && own.indexOf(it.id) >= 0;
        return '<button class="tray-item' + (has ? '' : ' locked') + '" data-toy="' + it.id + '"' + (has ? '' : ' data-price="' + it.price + '"') + '>' + B.ITEM_SVG[it.id] + '<small>' + (has ? B.esc(t('it_' + it.id)) : it.price) + '</small></button>';
      }).join('');
    trayEl.innerHTML = '<div class="tray-group"><span>' + B.esc(t('shopFood')) + '</span><div>' + foodsHtml + '</div></div>' +
      '<div class="tray-group"><span>' + B.esc(t('shopToy')) + '</span><div>' + toysHtml + '</div></div>' +
      '<div class="tray-group"><span>' + B.esc(t('themeBtn')) + '</span><div><button class="tray-item" data-theme><span class="theme-dot" style="background:linear-gradient(135deg,' + th.wall[0] + ' 0 50%,' + th.pods[0] + ' 50%)"></span><small>' + B.esc(themeName(theme)) + '</small></button></div></div>';
    updatePts();
  }
  function updatePts() {
    var el = $('#play-pts'); if (!el) return;
    if (visitor) return;
    el.hidden = !B.state.game;
    if (B.state.game) el.innerHTML = B.esc(t('walletTitle')) + ' <b>' + B.state.game.points + '</b>';
  }
  function bindTray() {
    var drag = null;
    trayEl.addEventListener('pointerdown', function (e) {
      var it = e.target.closest('.tray-item'); if (!it) return;
      e.preventDefault();
      if (it.hasAttribute('data-theme')) { if (visitor) { nudge('ownerTheme'); return; } cycleTheme(); return; }
      var toy = it.getAttribute('data-toy'), food = it.getAttribute('data-food');
      if (toy && it.hasAttribute('data-price')) { if (visitor) { nudge('ownerOnly'); return; } askBuyToy(toy, +it.getAttribute('data-price')); return; }
      if (toy === 'bubbles') { blowBubbles(rand(.3, .7), rand(.6, .9)); return; }
      if (toy === 'kite') { flyKite(); return; }
      if (food) {
        if (visitor || !B.state.user) { nudge('ownerOnly'); return; }
        var fi = B.shopList().filter(function (x) { return x.id === food; })[0];
        if (B.state.game && fi && B.state.game.points < fi.price) { toast(t('notEnough')); it.classList.add('shake'); setTimeout(function () { it.classList.remove('shake'); }, 400); return; }
      }
      var src = it.querySelector('svg, .mini-ball');
      var g = document.createElement('div'); g.className = 'tray-ghost'; g.innerHTML = src ? src.outerHTML : ''; document.body.appendChild(g);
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
    trayEl.addEventListener('pointerup', function (e) {
      if (!drag) return;
      var dg = drag; drag = null; dg.g.remove();
      var r = park.getBoundingClientRect(), X = e.clientX - r.left, Y = e.clientY - r.top;
      if (X < 0 || X > W || Y < 0 || Y > H) return;
      var d = dFromY(Math.max(Y, GT + 4)), x = xFrom(X, d);
      if (dg.food) {
        var hit = hitActor(e.clientX, e.clientY);
        if (hit) { feed(hit, dg.food); return; }
        dropFood(dg.food, x, d); return;
      }
      if (dg.toy) {
        var p0 = dg.pts[0], p1 = dg.pts[dg.pts.length - 1], dtt = Math.max(16, p1.t - p0.t) / 1000, vx = (p1.x - p0.x) / dtt, vy = (p1.y - p0.y) / dtt;
        spawnBall(dg.toy, x, d, Math.max(30, (fy(d) - Y) / scaleAt(d)), clamp(vx / W * .8, -1.6, 1.6), clamp(vy / (GB - GT) * .35, -1.2, 1.2), clamp(260 - vy * .25, 120, 900));
      }
    });
    trayEl.addEventListener('pointercancel', function () { if (drag) { drag.g.remove(); drag = null; } });
  }
  function hitActor(cx, cy) {
    var best = null;
    actors.forEach(function (a) { var r = a.body.getBoundingClientRect(); if (cx > r.left && cx < r.right && cy > r.top && cy < r.bottom && (!best || a.d > best.d)) best = a; });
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
    var own = ownedToys().filter(function (x) { return x.indexOf('bg_') === 0; }).map(function (x) { return x.slice(3); });
    return ['studio'].concat(own.filter(function (x) { return THEMES[x]; }));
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
    W = r.width; H = r.height; GT = H * .42;
    // 地面到托盘上方为止（托盘浮在场景底部）
    GB = H - ((trayEl && trayEl.offsetHeight) || 76) - 22;
    SIZE = clamp(Math.min(W * .26, H * .32), 92, 170);
  }
  // 空台子上的剪影：还没拥有的布兜兜；宝座上是一只打问号的隐藏款
  function makeGhosts(guest) {
    var others = Object.keys(B.DOLLS).filter(function (id) { return id !== guest; }).sort(function () { return Math.random() - .5; });
    var secs = Object.keys(B.SECRETS);
    [[0, pick(secs), true], [1, others[0]], [2, others[1]], [3, others[2]]].forEach(function (g) {
      var el = document.createElement('div');
      el.className = 'pg-ghost' + (g[2] ? ' is-secret' : '');
      el.innerHTML = '<img src="images/cutouts-realistic/' + g[1] + '.webp" alt="" draggable="false">' + (g[2] ? '<b>?</b>' : '');
      actorsEl.appendChild(el);
      ghosts.push({ pod: g[0], el: el });
    });
    layoutGhosts();
  }
  function layoutGhosts() {
    ghosts.forEach(function (g) {
      var p = pods[g.pod]; if (!p) return;
      var s = scaleAt(p.d), sz = SIZE * s * (g.el.classList.contains('is-secret') ? 1 : .9);
      g.el.style.width = g.el.style.height = sz + 'px';
      g.el.style.transform = 'translate(' + (sx(p.x, p.d) - sz / 2).toFixed(1) + 'px,' + (fy(p.d) - p.h * s - sz).toFixed(1) + 'px)';
      g.el.style.zIndex = Math.round(10 + (p.d + p.rd) * 1000 + 1);
    });
  }
  function nudge(key) {
    msgEl.innerHTML = B.esc(t(key || 'ownerOnly')) + ' <button class="btn btn-buy mini" data-cta="buy">' + B.esc(t('visitBuy')) + '</button>';
    msgEl.classList.remove('on'); void msgEl.offsetWidth; msgEl.classList.add('on');
    clearTimeout(toast._t); toast._t = setTimeout(function () { msgEl.classList.remove('on'); }, 5000);
  }
  function updateVisit(dt) {
    if (!visitor || !visit || visit.ended) return;
    var g = actors[0]; if (!g) return;
    if (!visit.greeted && g.mode !== 'intro' && g.mode !== 'fly') { visit.greeted = true; say(g, t(visit.fromQuiz ? 'visitIntroQuiz' : 'visitIntro', { name: B.L(B.ALL[g.id].name) }), 3200); }
    visit.t -= dt;
    if ((visit.tick -= dt) <= 0) { visit.tick = .25; var el = $('#play-pts'); el.hidden = false; el.innerHTML = B.esc(t('visitGuest')) + ' <b>' + Math.max(0, Math.ceil(visit.t)) + '</b><small>s</small>'; }
    if (!visit.warned && visit.t < 12) { visit.warned = true; say(g, pick(t('visitByeLines')), 3000); }
    if (visit.t <= 0) endVisit(g);
  }
  function endVisit(g) {
    visit.ended = true; $('#play-pts').hidden = true;
    if (g.mode === 'held') g.el.dispatchEvent(new Event('pointercancel'));
    g.mode = 'idle'; g.t = 99; g.dizzy = 0;
    say(g, pick(t('visitByeLines')), 2000);
    var dir = g.x < .5 ? -1 : 1;
    setTimeout(function () { walkTo(g, { x: dir < 0 ? .04 : .96, d: .9 }, 1.4); g.onArrive = null; }, 900);
    setTimeout(function () {
      g.el.classList.add('leaving'); if (g.spot) g.spot.style.opacity = 0;
      setTimeout(function () {
        var cta = $('#park-cta'), name = B.L(B.ALL[g.id].name);
        cta.innerHTML = '<b class="cta-title">' + B.esc(t('visitEndTitle', { name: name })) + '</b><p>' + B.esc(t('visitEndText')) + '</p>' +
          '<div class="cta-row"><button class="btn btn-buy" data-cta="buy">' + B.esc(t('visitBuy')) + '</button><button class="btn btn-ghost" data-cta="again">' + B.esc(t('visitAgain')) + '</button></div>';
        cta.hidden = false; cta.classList.remove('on'); void cta.offsetWidth; cta.classList.add('on');
      }, 700);
    }, 3200);
  }

  function populate() {
    actors.forEach(function (a) { a.el.remove(); a.bub.remove(); if (a.spot) a.spot.remove(); });
    actors = []; sel = null; selEl.hidden = true;
    var cards = (B.state.cards || []).filter(function (c) { return (c.state || 'active') === 'active' && B.ALL[c.doll_id]; })
      .sort(function (a, b) { return (b.stars || 1) - (a.stars || 1); }).slice(0, 14);
    visitor = !B.state.user || !cards.length;
    ghosts.forEach(function (g) { g.el.remove(); }); ghosts = [];
    $('#park-cta').hidden = true;
    if (visitor) {
      // 来串门的：测过的话就是测出来的那只
      var last = B.loadLast && B.loadLast(), prev = visit && visit.guest;
      var pool = Object.keys(B.DOLLS).filter(function (id) { return id !== prev; });
      var guest = last && last.doll && last.doll !== prev && B.DOLLS[last.doll] ? last.doll : pick(pool);
      visit = { guest: guest, fromQuiz: !!(last && last.doll === guest), t: VISIT_SECONDS, warned: false, ended: false, tick: 0 };
      cards = [{ doll_id: guest, stars: 1, love: 0 }];
      makeGhosts(guest);
    } else visit = null;
    $('#play-visitor').hidden = !visitor;
    cards.forEach(function (c, i) { actors.push(makeActor(c, i, cards.length)); });
    // 入场：一只接一只轻轻落下来，隐藏款最后出场
    var order = actors.filter(function (a) { return !isSecret(a); }).concat(actors.filter(isSecret));
    order.forEach(function (a, k) {
      if (isSecret(a) && throne() && !order.slice(0, k).some(isSecret)) { var th = throne(); a.x = th.x; a.d = th.d; }
      a.mode = 'intro'; a.t = .35 + k * .16 + (isSecret(a) ? .6 : 0); a.z = 340; a.el.classList.add('waiting');
    });
    actors.forEach(function (a, k) { if (!bedtime(a)) return; a.mode = 'sleep'; a.t = 999; a.z = 0; a.el.classList.remove('waiting'); a.x = .32 + (k % 5) * .08; a.d = .74 + Math.floor(k / 5) * .1; });
  }
  function start() {
    B = window.BDD; if (!B) return;
    park = $('#park'); actorsEl = $('#park-actors'); fxEl = $('#park-fx'); trayEl = $('#tray'); msgEl = $('#park-msg'); selEl = $('#play-sel');
    skyEl = $('#park-sky'); farEl = $('#park-far'); groundEl = $('#park-ground'); weatherEl = $('#park-weather'); lightEl = $('#park-light');
    if (!park.dataset.bound) {
      park.dataset.bound = '1'; bindTray();
      window.addEventListener('resize', function () { if (running) { measure(); layoutScene(); placeTreasure(); placeBlanket(); } });
      selEl.addEventListener('click', function (e) {
        if (e.target.closest('[data-sel-more]') && sel) B.openSheet(sel.id, sel.code);
        if (e.target.closest('[data-sel-chat]') && sel) {
          var who = sel, ov = B.openChat(who.card);
          // 聊天时它在乐园里「竖起耳朵」：不乱跑
          who.mode = 'idle'; who.t = 999; ov.onClose = function () { who.t = rand(.5, 1.5); };
        }
      });
      msgEl.addEventListener('click', function (e) { var b = e.target.closest('[data-buy-toy]'); if (b) { msgEl.classList.remove('on'); buyToy(b.getAttribute('data-buy-toy')); } });
      park.addEventListener('click', function (e) {
        var c = e.target.closest('[data-cta]'); if (!c) return;
        if (c.getAttribute('data-cta') === 'buy') { if (B.openBuy) B.openBuy('box'); }
        else if (c.getAttribute('data-cta') === 'again') { $('#park-cta').hidden = true; populate(); layoutScene(); renderTray(); }
      });
      park.addEventListener('pointerdown', function (e) { if (!e.target.closest('.pa') && !selEl.contains(e.target) && sel) { sel.el.classList.remove('sel'); sel = null; selEl.hidden = true; } });
      park.addEventListener('pointermove', function (e) {
        var q = parkXY(e);
        if (stealing) { stealing.fight += Math.abs(q.X - (pointerX == null ? q.X : pointerX)) + Math.abs(q.Y - (pointerY == null ? q.Y : pointerY)); if (stealing.fight > 260) endSteal('lost'); }
        pointerY = q.Y;
      });
      fxEl.addEventListener('click', function (e) { var b = e.target.closest('[data-pa-a]'); if (b) { e.stopPropagation(); answerAsk(+b.getAttribute('data-pa-a')); } });
      park.addEventListener('pointermove', function (e) { var q = parkXY(e); pointerX = q.X; tgtX = clamp(q.X / W * 2 - 1, -1, 1); tgtY = clamp(q.Y / H * 2 - 1, -1, 1); });
      park.addEventListener('pointerdown', function () { ac(); }, true);
      window.addEventListener('deviceorientation', function (e) { if (!running || e.gamma == null) return; tgtX = clamp(e.gamma / 25, -1, 1); tgtY = clamp((e.beta - 45) / 30, -1, 1); });
      $('#park-sound').addEventListener('click', function () { soundOn = !soundOn; try { localStorage.setItem('bdd_sound', soundOn ? '1' : '0'); } catch (e) { /* ignore */ } renderSound(); if (soundOn) SFX.poke(); });
      park.addEventListener('pointerleave', function () { pointerX = null; pointerY = null; if (stealing) endSteal('drop'); });
    }
    var h = new Date().getHours();
    night = /[?&]night=1/.test(location.search) || (!/[?&]day=1/.test(location.search) && (h >= 21 || h < 6));
    try { theme = localStorage.getItem('bdd_park_theme') || 'studio'; } catch (e) { theme = 'studio'; }
    if (themes().indexOf(theme) < 0) theme = 'studio';
    renderTray(); renderSound(); measure(); buildScene(); populate(); layoutScene(); setupEvent(); renderActs();
    park.classList.remove('intro'); void park.offsetWidth; park.classList.add('intro');
    $('#play-sub').textContent = night ? t('playNight') : t('playSub');
    balls.forEach(function (b) { b.el.remove(); }); balls = [];
    foods.forEach(function (f) { f.el.remove(); }); foods = [];
    if (!running) { running = true; lastT = performance.now(); raf = requestAnimationFrame(step); }
  }
  /* ============================================================
   *  今日事件：按日期定，大家同一天碰到同一件事；做完领 10 积分（每天一次）
   * ============================================================ */
  var EVENTS = ['rain', 'party', 'treasure', 'dance', 'picnic'];
  var EV_TXT = {
    rain: { t: { fr: 'Il pleut !', en: 'It’s raining!', zh: '下雨啦！' },
      d: { fr: 'Tout le monde court se mettre à l’abri. Touche-en {n} pour leur prêter un parapluie.', en: 'Everyone’s running for cover. Tap {n} of them to lend an umbrella.', zh: '大家都跑去躲雨了。点 {n} 只，给它们递把伞。' } },
    party: { t: { fr: 'Anniversaire !', en: 'Birthday!', zh: '过生日！' },
      d: { fr: 'C’est l’anniversaire de {name}. Touche-le·la 5 fois pour lui chanter la chanson.', en: 'It’s {name}’s birthday. Tap them 5 times to sing the song.', zh: '今天是{name}的生日。点它 5 下，给它唱生日歌。' } },
    treasure: { t: { fr: 'Chasse au trésor', en: 'Treasure hunt', zh: '寻宝' },
      d: { fr: 'Une étoile dorée est cachée quelque part dans le parc. Trouve-la !', en: 'A golden star is hidden somewhere in the park. Find it!', zh: '乐园里藏着一颗金星星，找到它！' } },
    dance: { t: { fr: 'Soirée dansante', en: 'Dance party', zh: '舞会' },
      d: { fr: 'Touche « Musique » et regarde-les danser.', en: 'Tap “Music” and watch them dance.', zh: '点「放音乐」，看它们跳舞。' } },
    picnic: { t: { fr: 'Pique-nique', en: 'Picnic', zh: '野餐' },
      d: { fr: 'Une nappe est posée au milieu. Amènes-en {n} dessus (glisse-les).', en: 'A blanket is out in the middle. Bring {n} of them onto it (drag them).', zh: '中间铺了一块野餐布，把 {n} 只拖到布上。' } }
  };
  var EV_UI = {
    claim: { fr: 'Récupérer +10', en: 'Claim +10', zh: '领 +10 积分' }, done: { fr: 'Fait !', en: 'Done!', zh: '完成！' },
    claimed: { fr: 'Déjà récupéré aujourd’hui', en: 'Already claimed today', zh: '今天已经领过了' }, login: { fr: 'Connecte-toi pour récupérer la récompense', en: 'Sign in to claim the reward', zh: '登录后才能领奖励' },
    music: { fr: 'Musique', en: 'Music', zh: '放音乐' }, found: { fr: 'Trouvée !', en: 'Found it!', zh: '找到了！' }, today: { fr: 'Aujourd’hui', en: 'Today', zh: '今日' },
    umbrella: { fr: 'Merci pour le parapluie !', en: 'Thanks for the umbrella!', zh: '谢谢你的伞！' }, hbd: { fr: 'Joyeux anniversaire !', en: 'Happy birthday!', zh: '生日快乐！' }
  };
  var EV_ICON = { rain: '☔', party: '🎂', treasure: '⭐', dance: '🎵', picnic: '🧺' };
  var ev = null;
  function dayKey() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function todayEvent() { var q = /[?&]event=([a-z]+)/.exec(location.search); if (q && EVENTS.indexOf(q[1]) > -1) return q[1]; return EVENTS[hash('bdd-ev-' + dayKey()) % EVENTS.length]; }
  // 等它落地、没在忙再叫它干活（入场掉落的时候改它的状态会卡在半空）
  function whenFree(a, ms, fn, n) { setTimeout(function () { if (!running) return; if (a.mode === 'intro' || busy(a) || a.z > 2) { if ((n || 0) < 20) whenFree(a, 400, fn, (n || 0) + 1); return; } fn(); }, ms); }
  function evNode(cls, html, host) { var n = document.createElement('div'); n.className = cls; n.innerHTML = html || ''; (host || actorsEl).appendChild(n); if (ev) ev.nodes.push(n); return n; }
  function teardownEvent() {
    if (!ev) return;
    ev.nodes.forEach(function (n) { n.remove(); });
    park.classList.remove('ev-rain', 'ev-party', 'ev-dance');
    if (ev.danceT) clearInterval(ev.danceT);
    ev = null;
  }
  function setupEvent() {
    teardownEvent();
    if (!actors.length) return;
    var id = todayEvent(), n = actors.length;
    ev = { id: id, got: 0, need: 1, done: false, claimed: false, nodes: [], tapped: [] };
    if (id === 'rain') {
      ev.need = Math.min(3, n); park.classList.add('ev-rain');
      for (var i = 0; i < 40; i++) { var r = evNode('wx wx-rain', '', weatherEl); r.style.left = rand(0, 100) + '%'; r.style.animationDuration = rand(.5, .9) + 's'; r.style.animationDelay = -rand(0, 1) + 's'; }
      actors.forEach(function (a, k) { whenFree(a, 600 + k * 150, function () { if (ev && ev.id === 'rain' && !ev.done) walkTo(a, { x: n < 2 ? .5 : .12 + k * .76 / (n - 1), d: .1 + (k % 2) * .1 }, 1.6, function () { a.mode = 'idle'; a.t = 6; }); }); });
    } else if (id === 'party') {
      ev.need = 5; ev.star = actors[hash(dayKey()) % n]; park.classList.add('ev-party');
      var hat = document.createElement('div'); hat.className = 'pg-hat';
      hat.innerHTML = '<svg viewBox="0 0 40 46"><path d="M20 2 34 40H6z" fill="#ff7aa2" stroke="#1f2a48" stroke-width="2" stroke-linejoin="round"/><path d="M12 26l16-4M10 33l20-5M15 18l10-3" stroke="#ffd84d" stroke-width="3" stroke-linecap="round"/><circle cx="20" cy="3" r="4" fill="#ffd84d" stroke="#1f2a48" stroke-width="2"/></svg>';
      ev.star.body.appendChild(hat); ev.nodes.push(hat);
      confetti(30);
    } else if (id === 'treasure') {
      var pods2 = pods.filter(function (p) { return p.h >= 30; }), p = pods2[hash(dayKey()) % pods2.length] || pods[0];
      ev.spot = { x: p.x + (hash('x' + dayKey()) % 2 ? .6 : -.6) * p.r, d: Math.max(0, p.d - p.rd * .6) };
      var st = evNode('pg-treasure', '<svg viewBox="0 0 24 24"><path d="M12 2l3 6.5 7 .8-5.2 4.8 1.5 7L12 17.6 5.7 21.1l1.5-7L2 9.3l7-.8z" fill="#ffd84d" stroke="#d99a1e" stroke-width="1.4" stroke-linejoin="round"/></svg>');
      st.addEventListener('pointerdown', function (e) { e.stopPropagation(); if (!ev || ev.done) return; st.classList.add('found'); SFX.chime(); B.floatUp(fxEl, sx(ev.spot.x, ev.spot.d), fy(ev.spot.d) - 20, 6, { icon: 'i-star', color: ['#ffd84d', '#fff3c4'], h: 90 }); evToast(L(EV_UI.found)); progress(1); });
      ev.treasure = st; placeTreasure();
    } else if (id === 'dance') {
      ev.need = 1;
    } else if (id === 'picnic') {
      ev.need = Math.min(3, n);
      ev.blanket = evNode('pg-blanket'); placeBlanket();
    }
    if (B.state.user && B.state.api.eventStatus) B.state.api.eventStatus().then(function (s) { if (ev && s && s.claimed) { ev.claimed = true; renderActs(); } });
    renderActs();
  }
  function placeTreasure() { if (!ev || !ev.treasure) return; var s = scaleAt(ev.spot.d), z = surfaceAt(ev.spot.x, ev.spot.d), sz = 26 * s + 6; ev.treasure.style.cssText = 'width:' + sz + 'px;height:' + sz + 'px;transform:translate(' + (sx(ev.spot.x, ev.spot.d) - sz / 2) + 'px,' + (fy(ev.spot.d) - z * s - sz) + 'px);z-index:' + Math.round(10 + ev.spot.d * 1000 - 2); }
  function placeBlanket() { if (!ev || !ev.blanket) return; var w = .36 * W * persp(.8), h = .16 * (GB - GT); ev.blanket.style.cssText = 'width:' + w + 'px;height:' + h + 'px;transform:translate(' + (sx(.5, .8) - w / 2) + 'px,' + (fy(.8) - h / 2) + 'px);z-index:9'; }
  function onBlanket(a) { return Math.abs(a.x - .5) < .18 && Math.abs(a.d - .8) < .08 && a.z < 3; }
  function evToast(s) { toast(s, 2200); }
  function progress(k) {
    if (!ev || ev.done) return;
    ev.got = Math.min(ev.need, ev.got + k);
    if (ev.got >= ev.need) {
      ev.done = true; SFX.chime(); confetti(40);
      actors.forEach(function (a) { if (!busy(a)) { hop(a, 260); hearts(a, 2); } });
      if (ev.id === 'rain') { park.classList.remove('ev-rain'); ev.nodes.filter(function (n) { return n.classList.contains('wx-rain'); }).forEach(function (n) { n.remove(); }); }
      if (ev.claimed) evToast(L(EV_UI.done)); else setTimeout(eventTap, 900);
    }
    renderActs();
  }
  // 事件里点布兜兜
  function evOnTap(a) {
    if (!ev || ev.done) return false;
    if (ev.id === 'rain' && ev.tapped.indexOf(a) < 0) {
      ev.tapped.push(a);
      var u = document.createElement('div'); u.className = 'pg-umb';
      u.innerHTML = '<svg viewBox="0 0 40 40"><path d="M4 20a16 14 0 0 1 32 0z" fill="#8fc3e8" stroke="#1f2a48" stroke-width="2" stroke-linejoin="round"/><path d="M12 20a4 3 0 0 1 8 0 4 3 0 0 1 8 0" fill="none" stroke="#1f2a48" stroke-width="2"/><path d="M20 20v12a3 3 0 0 1-6 0" fill="none" stroke="#1f2a48" stroke-width="2" stroke-linecap="round"/></svg>';
      a.body.appendChild(u); ev.nodes.push(u);
      say(a, L(EV_UI.umbrella), 1800); progress(1); return true;
    }
    if (ev.id === 'party' && a === ev.star) {
      var notes = [392, 392, 440, 392, 523, 494];
      var f = notes[Math.min(notes.length - 1, ev.got)]; tone(f, f, .35, 'sine', .04);
      floatNote(a); progress(1);
      if (ev.done) say(a, L(EV_UI.hbd), 2600);
      return false;
    }
    return false;
  }
  function eventChip() {
    if (!ev) return '';
    var title = L(EV_TXT[ev.id].t), right = ev.claimed ? '✓' : ev.done ? '+10' : ev.need > 1 ? ev.got + '/' + ev.need : '';
    return '<button class="play-act ev" type="button" data-act="event"><span class="ev-ic">' + EV_ICON[ev.id] + '</span>' + B.esc(title) + (right ? ' <b class="ev-r">' + right + '</b>' : '') + (ev.done && !ev.claimed ? '<i class="dot"></i>' : '') + '</button>';
  }
  function eventTap() {
    if (!ev) return;
    var d = L(EV_TXT[ev.id].d).replace('{n}', ev.need).replace('{name}', ev.star ? L(B.ALL[ev.star.id].name) : '');
    var btn = '';
    if (ev.id === 'dance' && !ev.done && !ev.dancing) btn = '<button class="btn btn-buy" type="button" data-ev-music>🎵 ' + B.esc(L(EV_UI.music)) + '</button>';
    if (ev.claimed) btn += '<p class="pp-note">' + B.esc(L(EV_UI.claimed)) + '</p>';
    else if (ev.done) btn = B.state.user ? '<button class="btn btn-buy" type="button" data-ev-claim>' + B.esc(L(EV_UI.claim)) + '</button>' : '<p class="pp-note">' + B.esc(L(EV_UI.login)) + '</p>';
    panel('<p class="pp-kicker">' + B.esc(L(EV_UI.today)) + '</p><h3>' + EV_ICON[ev.id] + ' ' + B.esc(L(EV_TXT[ev.id].t)) + '</h3><p>' + B.esc(d) + '</p>' +
      (ev.need > 1 ? '<div class="pp-bar"><i style="width:' + Math.round(ev.got / ev.need * 100) + '%"></i></div>' : '') + btn);
  }
  function claimEvent(b) {
    if (!ev || !ev.done || ev.claimed || !B.state.api.eventClaim) return;
    b.disabled = true;
    B.state.api.eventClaim(ev.id).then(function (r) {
      if (r && (r.status === 'ok' || r.status === 'already')) { ev.claimed = true; if (r.status === 'ok' && B.setPoints) B.setPoints(r.points, r.gained); SFX.chime(); }
      closePanel(); renderActs();
    }, function () { b.disabled = false; });
  }
  function startDance() {
    if (!ev || ev.dancing) return;
    ev.dancing = true; closePanel(); park.classList.add('ev-dance');
    var beat = 0, mel = [523, 659, 784, 659, 587, 698, 880, 698];
    ev.danceT = setInterval(function () {
      if (!ev) return;
      var f = mel[beat % mel.length]; tone(f, f, .22, 'triangle', .03); tone(f / 2, f / 2, .3, 'sine', .03);
      actors.forEach(function (a, k) { if (!busy(a) && (beat + k) % 2 === 0) { hop(a, 220 + (k % 3) * 40); a.leanV += (beat % 2 ? 2 : -2); } if (beat % 4 === 0) floatNote(a); });
      if (++beat >= 24) { clearInterval(ev.danceT); ev.danceT = 0; park.classList.remove('ev-dance'); ev.dancing = false; progress(1); }
    }, 360);
  }
  function floatNote(a) {
    var h = headXY(a), n = document.createElement('i'); n.className = 'pg-note'; n.textContent = pick(['♪', '♫', '♩']);
    n.style.left = h.X + 'px'; n.style.top = h.Y + 'px'; n.style.setProperty('--dx', rand(-30, 30) + 'px'); fxEl.appendChild(n);
    setTimeout(function () { n.remove(); }, 1400);
  }
  function confetti(n) {
    var cols = ['#ff7aa2', '#ffd84d', '#8fc3e8', '#a8e0b0', '#c9b6ff'];
    for (var i = 0; i < n; i++) {
      var c = document.createElement('i'); c.className = 'pg-conf';
      c.style.left = rand(5, 95) + '%'; c.style.background = pick(cols); c.style.animationDuration = rand(1.6, 2.8) + 's'; c.style.animationDelay = rand(0, .5) + 's';
      c.style.setProperty('--dx', rand(-60, 60) + 'px'); c.style.setProperty('--r', rand(-540, 540) + 'deg');
      fxEl.appendChild(c); setTimeout(function (q) { return function () { q.remove(); }; }(c), 3600);
    }
  }
  // 野餐：每秒数一下布上有几只
  function evTick() {
    if (!ev || ev.done) return;
    if (ev.id === 'picnic') { var k = actors.filter(onBlanket).length; if (k > ev.got) progress(k - ev.got); }
  }

  /* ---------- 面板（事件说明 / 小剧场列表） ---------- */
  var panelEl = null;
  function panel(html) {
    if (!panelEl) {
      panelEl = document.createElement('div'); panelEl.className = 'pg-panel glass'; park.appendChild(panelEl);
      panelEl.addEventListener('click', function (e) {
        if (e.target.closest('[data-pp-close]')) { closePanel(); return; }
        var c = e.target.closest('[data-ev-claim]'); if (c) { claimEvent(c); return; }
        if (e.target.closest('[data-ev-music]')) { startDance(); return; }
        var th = e.target.closest('[data-th-play]'); if (th) { playTheater(th.getAttribute('data-th-play')); return; }
        if (e.target.closest('[data-cta="buy"]')) { closePanel(); if (B.openBuy) B.openBuy('box'); }
      });
    }
    panelEl.innerHTML = '<button class="pp-x" type="button" data-pp-close aria-label="×">×</button>' + html;
    panelEl.classList.add('on');
  }
  function closePanel() { if (panelEl) panelEl.classList.remove('on'); }

  /* ============================================================
   *  小剧场：凑齐特定几只，解锁它们的专属小戏
   * ============================================================ */
  function S(fr, en, zh) { return { fr: fr, en: en, zh: zh }; }
  var COMBOS = [
    { id: 'trio', dolls: ['fox', 'dog', 'piggy'], title: S('Les trois inséparables', 'The inseparable three', '三个好朋友'), steps: [
      ['say', 1, S('On fait une photo ? Tout le monde serré !', 'Group photo? Squeeze in!', '来拍张合照！挤一挤！')],
      ['say', 2, S('Attends, j’ai du gâteau sur le nez.', 'Wait, I’ve got cake on my nose.', '等等，我鼻子上有蛋糕。')],
      ['say', 0, S('… Bon. Une seule. Et je ne souris pas.', '… Fine. Just one. And I’m not smiling.', '……行吧，就一张。我不笑。')],
      ['fx', 'flash'], ['hop', 'all', 260],
      ['say', 0, S('(petit sourire en coin)', '(a tiny smile)', '（偷偷笑了）')], ['fx', 'hearts']] },
    { id: 'pandas', dolls: ['panda', 'redpanda'], title: S('Deux pandas pas pareils', 'Two very different pandas', '两只不一样的熊猫'), steps: [
      ['say', 0, S('On est cousins, tu crois ?', 'Are we cousins, you think?', '你说我们是亲戚吗？')],
      ['say', 1, S('Moi je suis roux. Toi t’es… noir et blanc.', 'I’m red. You’re… black and white.', '我是红的，你是……黑白的。')],
      ['wait', .6], ['say', 0, S('Donc oui.', 'So, yes.', '所以是。')], ['hop', 'all', 240], ['fx', 'hearts']] },
    { id: 'cats', dolls: ['siamese', 'secret_cat'], title: S('La réunion des chats', 'The cat meeting', '猫猫会议'), steps: [
      ['say', 1, S('Ordre du jour : qui a mangé le dernier biscuit ?', 'Agenda: who ate the last cookie?', '本次会议议题：最后一块饼干是谁吃的？')],
      ['say', 0, S('Pas moi. Je dormais. Toute la journée.', 'Not me. I was asleep. All day.', '不是我。我睡了一整天。')],
      ['say', 1, S('Tu as des miettes sur les moustaches.', 'You have crumbs on your whiskers.', '你胡子上有渣。')],
      ['spin', 0], ['say', 0, S('… Séance levée !', '… Meeting adjourned!', '……散会！')], ['fx', 'stars']] },
    { id: 'snow', dolls: ['penguin', 'husky'], title: S('Bataille de neige', 'Snowball fight', '打雪仗'), steps: [
      ['fx', 'snow'], ['say', 1, S('Bataille de boules de neige ! Toi contre moi !', 'Snowball fight! You versus me!', '打雪仗！你和我！')],
      ['say', 0, S('Je suis né pour ça.', 'I was born for this.', '我生来就是干这个的。')], ['hop', 0, 300], ['spin', 1],
      ['say', 1, S('Pas juste, t’as un congélateur à la place du cœur !', 'Not fair, you’ve got a freezer for a heart!', '不公平，你心里装的是冰箱！')], ['fx', 'hearts']] },
    { id: 'circus', dolls: ['teddy', 'elephant', 'monkey'], title: S('Le petit cirque', 'The little circus', '小马戏团'), steps: [
      ['say', 0, S('Mesdames et messieurs… le petit cirque Budoudou !', 'Ladies and gentlemen… the Budoudou little circus!', '女士们先生们……布兜兜小马戏团！')],
      ['hop', 2, 420], ['spin', 2],
      ['say', 1, S('Et maintenant… je vais tenir sur une patte.', 'And now… I will stand on one foot.', '接下来……我要单脚站立。')], ['wobble', 1],
      ['say', 0, S('Applaudissez !', 'Applause!', '鼓掌！')], ['fx', 'confetti'], ['hop', 'all', 260]] },
    { id: 'water', dolls: ['duck', 'otter'], title: S('Au bord de l’eau', 'By the water', '水边的朋友'), steps: [
      ['say', 1, S('Je t’apprends à faire la planche ?', 'Want me to teach you to float?', '我教你仰泳好不好？')],
      ['say', 0, S('Je suis un canard.', 'I’m a duck.', '我是鸭子。')], ['wait', .5],
      ['say', 1, S('… Tu m’apprends, alors ?', '… Will you teach me, then?', '……那你教我？')], ['hop', 'all', 220], ['fx', 'hearts']] },
    { id: 'clouds', dolls: ['secret_sheep', 'secret_cat', 'secret_bunny'], title: S('Le banquet des nuages', 'The cloud banquet', '云上的晚宴'), secret: true, steps: [
      ['fx', 'stars'], ['say', 0, S('Ce soir, le dîner est servi sur les nuages.', 'Tonight, dinner is served on the clouds.', '今晚的晚宴，在云上。')],
      ['say', 1, S('J’ai réservé la meilleure place. Évidemment.', 'I booked the best seat. Naturally.', '我订了最好的位子。当然。')],
      ['say', 2, S('Et j’ai apporté des fleurs pour tout le monde.', 'And I brought flowers for everyone.', '我给大家带了花。')],
      ['hop', 'all', 240], ['say', 0, S('À toi, qui nous as réunies.', 'To you, who brought us together.', '敬把我们聚在一起的你。')], ['fx', 'stars'], ['fx', 'hearts']] }
  ];
  var TH_UI = { title: S('Petits théâtres', 'Mini theaters', '小剧场'), sub: S('Réunis ces Budoudou pour débloquer leur petite scène.', 'Bring these Budoudous together to unlock their little scene.', '凑齐这几只，就能解锁它们的专属小戏。'),
    play: S('Voir', 'Watch', '看'), miss: S('Il manque : {n}', 'Missing: {n}', '还差：{n}'), unlocked: S('{n} débloqué(s)', '{n} unlocked', '已解锁 {n} 个'), shop: S('Trouver la suite', 'Find the rest', '去凑齐') };
  var theater = null;
  function owned() { var o = {}; if (!visitor) actors.forEach(function (a) { if (!a.guest) o[a.id] = o[a.id] || a; }); return o; }
  function theaterButton() {
    var o = owned(), n = COMBOS.filter(function (c) { return c.dolls.every(function (d) { return o[d]; }); }).length;
    return '<button class="play-act" type="button" data-act="theater">' + ACT_ICON.theater + B.esc(L(TH_UI.title)) + (n ? ' <b class="ev-r">' + n + '</b>' : '') + '</button>';
  }
  function openTheaters() {
    var o = owned(), unl = 0;
    var rows = COMBOS.map(function (c) {
      var ok = c.dolls.every(function (d) { return o[d]; }); if (ok) unl++;
      var miss = c.dolls.filter(function (d) { return !o[d]; }).map(function (d) { return B.SECRETS[d] ? '?' : L(B.ALL[d].name); });
      return '<li class="th-row' + (ok ? ' ok' : '') + (c.secret ? ' sec' : '') + '"><span class="th-faces">' + c.dolls.map(function (d) {
          return '<img src="images/cutouts-realistic/' + d + '.webp" alt="" class="' + (o[d] ? '' : 'miss') + (B.SECRETS[d] && !o[d] ? ' secret' : '') + '">';
        }).join('') + '</span><span class="th-t"><b>' + B.esc(L(c.title)) + '</b>' + (ok ? '' : '<small>' + B.esc(L(TH_UI.miss).replace('{n}', miss.join(', '))) + '</small>') + '</span>' +
        (ok ? '<button class="btn btn-buy mini" type="button" data-th-play="' + c.id + '">▶ ' + B.esc(L(TH_UI.play)) + '</button>' : '<span class="th-lock"><svg class="ico"><use href="#i-lock"/></svg></span>') + '</li>';
    }).join('');
    panel('<h3>' + ACT_ICON.theater + ' ' + B.esc(L(TH_UI.title)) + '</h3><p class="pp-note">' + B.esc(L(TH_UI.sub)) + ' · ' + B.esc(L(TH_UI.unlocked).replace('{n}', unl)) + '</p><ul class="th-list">' + rows + '</ul>' +
      (unl < COMBOS.length ? '<button class="btn mini" type="button" data-cta="buy">' + B.esc(L(TH_UI.shop)) + '</button>' : ''));
  }
  function playTheater(cid) {
    var c = COMBOS.filter(function (x) { return x.id === cid; })[0], o = owned(); if (!c || theater) return;
    var cast = c.dolls.map(function (d) { return o[d]; }); if (cast.some(function (a) { return !a; })) return;
    closePanel();
    theater = { c: c, cast: cast };
    var cur = evNode('pg-curtain', '<i class="l"></i><i class="r"></i><b>' + B.esc(L(c.title)) + '</b>', park);
    if (!ev) cur.dataset.own = '1';
    park.classList.add('spotlit', 'theater-on');
    // 不演的：退到后面、变暗（被台子挡住走不过去也没关系，暗着就不抢戏）
    var extras = actors.filter(function (a) { return cast.indexOf(a) < 0; });
    extras.forEach(function (a, k) {
      a.el.classList.add('th-extra');
      whenFree(a, 0, function () { if (!theater) return; walkTo(a, { x: k % 2 ? .9 - Math.floor(k / 2) * .1 : .1 + Math.floor(k / 2) * .1, d: .12 + (k % 3) * .06 }, 1.8, function () { a.mode = 'idle'; a.t = 999; a.face = a.x < .5 ? 1 : -1; }); });
    });
    var spots = stageSpots(cast.length);
    cast.forEach(function (a, k) { whenFree(a, 0, function () { if (!theater) return; a.target = null; goStage(a, spots[k], k, cast.length, 0); }); });
    SFX.chime();
    setTimeout(function () { cur.classList.add('open'); }, 600);
    var i = 0;
    function next() {
      if (!theater || !running) return endTheater(cur);
      if (i >= c.steps.length) { setTimeout(function () { endTheater(cur); }, 1400); return; }
      var s = c.steps[i++], w = .9;
      var who = function (k) { return k === 'all' ? cast : [cast[k]]; };
      if (s[0] === 'say') { var a = cast[s[1]]; cast.forEach(function (b2) { if (b2 !== a) { b2.face = a.x > b2.x ? 1 : -1; b2.bubbleT = 0; b2.bub.classList.remove('on'); } }); say(a, L(s[2]), 2300, true); hop(a, 120); w = 2.3; }
      else if (s[0] === 'hop') { who(s[1]).forEach(function (a2, k2) { setTimeout(function () { hop(a2, s[2]); }, k2 * 90); }); w = .9; }
      else if (s[0] === 'spin') { var a3 = cast[s[1]]; a3.angV += 900 * (Math.random() < .5 ? -1 : 1); hop(a3, 320); w = 1.1; }
      else if (s[0] === 'wobble') { var a4 = cast[s[1]]; a4.act = 'shake'; a4.actT = 1.2; a4.leanV += 3; w = 1.3; }
      else if (s[0] === 'wait') w = s[1];
      else if (s[0] === 'fx') {
        if (s[1] === 'hearts') cast.forEach(function (a5) { hearts(a5, 4); });
        if (s[1] === 'stars') cast.forEach(function (a5) { hearts(a5, 4, 'i-star'); });
        if (s[1] === 'confetti') confetti(50);
        if (s[1] === 'flash') { park.classList.remove('th-flash'); void park.offsetWidth; park.classList.add('th-flash'); SFX.pop(); }
        if (s[1] === 'snow') for (var q = 0; q < 30; q++) { var f = evNode('wx wx-snow th-tmp', '', weatherEl); f.style.left = rand(0, 100) + '%'; f.style.animationDuration = rand(5, 9) + 's'; f.style.animationDelay = -rand(0, 5) + 's'; f.style.setProperty('--sw', rand(-40, 40) + 'px'); }
        w = .8;
      }
      setTimeout(next, w * 1000);
    }
    setTimeout(next, 2600);
  }
  // 舞台位置：前排找一排没有台子的地方，演员之间隔开，对话泡泡不会叠在一起
  function stageSpots(n) {
    var gap = n > 2 ? .22 : .26, best = null;
    for (var d = .86; d >= .5; d -= .04) for (var c = .5; c <= .62; c += .04) for (var sg = -1; sg <= 1; sg += 2) {
      var cx = .5 + (c - .5) * sg, row = [];
      for (var k = 0; k < n; k++) row.push({ x: cx + (k - (n - 1) / 2) * gap, d: d });
      if (row.every(function (p) { return p.x > .08 && p.x < .92 && !surfaceAt(p.x, p.d) && !surfaceAt(p.x - .05, p.d) && !surfaceAt(p.x + .05, p.d); })) return row;
      if (!best) best = row;
    }
    return best;
  }
  // 走到台上；路上被台子挡住就跳过去
  function goStage(a, p, k, n, tries) {
    walkTo(a, p, 2, function () { a.mode = 'idle'; a.t = 999; a.face = k < (n - 1) / 2 ? 1 : k > (n - 1) / 2 ? -1 : a.face; });
    setTimeout(function () {
      if (!theater || theater.cast.indexOf(a) < 0 || a.mode === 'walk' || busy(a)) return;
      if (Math.abs(a.x - p.x) > .03 || Math.abs(a.d - p.d) > .03) { if (tries < 3) { a.x = a.x + (p.x - a.x) * .5; a.d = a.d + (p.d - a.d) * .5; hop(a, 260); goStage(a, p, k, n, tries + 1); } else { a.x = p.x; a.d = p.d; } }
    }, 2200);
  }
  function endTheater(cur) {
    if (!theater) return;
    var cast = theater.cast; theater = null;
    cast.forEach(function (a) { hop(a, 200); hearts(a, 2); });
    if (cur) { cur.classList.remove('open'); setTimeout(function () { cur.remove(); }, 900); }
    weatherEl.querySelectorAll('.th-tmp').forEach(function (n) { n.remove(); });
    park.classList.remove('spotlit', 'theater-on');
    actors.forEach(function (a) { a.el.classList.remove('th-extra'); });
    actors.forEach(function (a) { if (a.mode === 'idle' && a.t > 100) a.t = rand(.5, 1.5); });
  }

  /* ---------- 顶上的按钮：小游戏 / 小剧场 / 今日事件 ---------- */
  var ACT_ICON = {
    games: '<svg viewBox="0 0 24 24"><rect x="2.5" y="7" width="19" height="11" rx="5.5" fill="#ffd84d" stroke="#1f2a48" stroke-width="1.6"/><path d="M7 10.5v4M5 12.5h4" stroke="#1f2a48" stroke-width="1.6" stroke-linecap="round"/><circle cx="15.5" cy="11.5" r="1.2" fill="#ec4f7c"/><circle cx="17.8" cy="13.8" r="1.2" fill="#ec4f7c"/></svg>',
    theater: '<svg viewBox="0 0 24 24"><path d="M3 4h18v3c-3 1-5 4-6 8H9C8 11 6 8 3 7z" fill="#ff7aa2" stroke="#1f2a48" stroke-width="1.5" stroke-linejoin="round"/><path d="M12 4v11" stroke="#1f2a48" stroke-width="1.5"/><path d="M5 20h14" stroke="#1f2a48" stroke-width="1.6" stroke-linecap="round"/></svg>'
  };
  function renderActs() {
    var host = $('#play-acts'); if (!host) return;
    var html = '<button class="play-act hot" type="button" data-act="merge">' + ACT_ICON.games + B.esc(t('gmMerge')) + '</button>' +
      '<button class="play-act" type="button" data-act="bakery">🧁 ' + B.esc(t('actBakery')) + '</button>' +
      '<button class="play-act" type="button" data-act="games">' + B.esc(t('actMore')) + '</button>' +
      (!visitor && actors.length >= 2 ? '<button class="play-act" type="button" data-act="share">🍪 ' + B.esc(L(SH_UI.btn)) + '</button>' : '');
    if (typeof theaterButton === 'function') html += theaterButton();
    if (typeof eventChip === 'function') html += eventChip();
    host.innerHTML = html;
    if (!host.dataset.bound) {
      host.dataset.bound = '1';
      host.addEventListener('click', function (e) {
        var b = e.target.closest('[data-act]'); if (!b) return;
        var k = b.getAttribute('data-act');
        if (k === 'merge' && window.Games) window.Games.open('merge');
        if (k === 'bakery' && window.Bakery) window.Bakery.open();
        if (k === 'games' && window.Games) window.Games.open();
        if (k === 'theater' && typeof openTheaters === 'function') openTheaters();
        if (k === 'share') shareCookie();
        if (k === 'event' && typeof eventTap === 'function') eventTap();
      });
    }
  }
  function renderSound() {
    var b = $('#park-sound'); if (!b) return;
    b.classList.toggle('off', !soundOn); b.setAttribute('aria-pressed', soundOn ? 'true' : 'false'); b.title = t(soundOn ? 'soundOn' : 'soundOff');
  }
  function stop() { if (stealing) endSteal('drop'); askA = null; running = false; cancelAnimationFrame(raf); kiteEnd(); theater = null; teardownEvent(); closePanel(); }
  window.Playground = { start: start, stop: stop, sfx: function (n, k) { if (SFX[n]) SFX[n](k); }, refresh: function () { if (running) { renderTray(); updatePts(); } }, _actors: function () { return actors; }, _pods: function () { return pods; } };
})();
