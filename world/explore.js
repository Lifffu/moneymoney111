/* 布兜兜世界：开放世界（小镇、河、湖心岛、枫叶森林营地、灯笼高台、雪原） */
(function () {
  var BW = window.BW, D = BW.draw, W = BW.W, H = BW.H, t = function (k, v) { return BW.t(k, v); };
  var OUT = '#3b2a4a', SQ = 0.7;
  var X = {
    zh: { talkTo: '去广场找草莓聊聊', rest: '休息', rested: '大家都恢复精神了！', elite: '精英', a_town: '布兜兜小镇', a_forest: '枫叶森林', a_camp: '噩梦营地', a_lake: '镜子湖', a_plateau: '灯笼高台', a_snow: '极光雪原', a_bridge: '彩虹桥',
      needFire: '要用火：带上枫糖（狐狸）', needIce: '要把水冻住：浓缩（企鹅）的大招', chestDone: '宝箱：+{n} 星星', eliteDown: '打倒了精英团子！+{n} 星星', cam3d: '右键拖动：转镜头 · 滚轮：远近', camTouch: '右半屏拖动：转镜头', act: '互动', atk: '攻击', dodge: '闪避', sw: '换人', lowMana: '能量不够', down: '{n} 累倒了' },
    en: { talkTo: 'Talk to Strawberry in the square', rest: 'Rest', rested: 'Everyone feels refreshed!', elite: 'Elite', a_town: 'Budoudou Town', a_forest: 'Maple Forest', a_camp: 'Nightmare Camp', a_lake: 'Mirror Lake', a_plateau: 'Lantern Plateau', a_snow: 'Aurora Snowfield', a_bridge: 'Rainbow Bridge',
      needFire: 'Needs fire: bring Maple (the fox)', needIce: 'Freeze the water: Espresso (penguin) ultimate', chestDone: 'Chest: +{n} stars', eliteDown: 'Elite blob defeated! +{n} stars', cam3d: 'Right-drag: turn camera · Wheel: zoom', camTouch: 'Drag right side: turn camera', act: 'Use', atk: 'Attack', dodge: 'Dodge', sw: 'Switch', lowMana: 'Not enough energy', down: '{n} is worn out' },
    fr: { talkTo: 'Parle à Fraise sur la place', rest: 'Se reposer', rested: 'Tout le monde est en forme !', elite: 'Élite', a_town: 'Village Budoudou', a_forest: 'Forêt d\'érables', a_camp: 'Camp des cauchemars', a_lake: 'Lac miroir', a_plateau: 'Plateau des lanternes', a_snow: 'Plaine aurore', a_bridge: 'Pont arc-en-ciel',
      needFire: 'Il faut du feu : prends Érable (le renard)', needIce: 'Gèle l\'eau : ultime d\'Espresso (pingouin)', chestDone: 'Coffre : +{n} étoiles', eliteDown: 'Boule d\'élite vaincue ! +{n} étoiles', cam3d: 'Clic droit glissé : caméra · Molette : zoom', camTouch: 'Glisse à droite : caméra', act: 'Agir', atk: 'Attaque', dodge: 'Esquive', sw: 'Changer', lowMana: 'Pas assez d\'énergie', down: '{n} est épuisé' }
  };
  ['zh', 'en', 'fr'].forEach(function (l) { for (var k in X[l]) BW.T[l][k] = X[l][k]; });

  // ---------- 地图格子 ----------
  var TS = 40, GW = 80, GH = 60, MW = GW * TS, MH = GH * TS;
  var GRASS = 0, PATH = 1, WATER = 2, SAND = 3, SNOW = 4, BRIDGE = 5, PLAZA = 6, PLAT = 7, EDGE = 8, WALL = 9, RAMP = 10, BORDER = 11;
  var TY = new Uint8Array(GW * GH);
  var rs = 777; function rr() { rs = (rs * 16807) % 2147483647; return rs / 2147483647; }
  function hash(x, y) { var h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); }
  function noise(x, y) { var ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); var a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; }
  function riverX(y) { return 1560 + Math.sin(y / 320) * 70; }
  var PATHS = [[[1080, 1490], [1480, 1480]], [[1640, 1480], [1900, 1470], [2150, 1450]], [[1900, 1470], [2050, 1150], [2300, 900], [2550, 700]], [[900, 1320], [900, 1080], [900, 880]], [[760, 1620], [700, 1700]], [[720, 1480], [420, 1400], [300, 900], [300, 450]], [[960, 1690], [1150, 1850], [1250, 1900]], [[2150, 1450], [2350, 1450]]];
  function segD(px, py, a, b) { var vx = b[0] - a[0], vy = b[1] - a[1], l = vx * vx + vy * vy, k = Math.max(0, Math.min(1, ((px - a[0]) * vx + (py - a[1]) * vy) / l)); return Math.hypot(px - a[0] - vx * k, py - a[1] - vy * k); }
  function pathD(x, y) { var m = 1e9; PATHS.forEach(function (p) { for (var i = 1; i < p.length; i++) m = Math.min(m, segD(x, y, p[i - 1], p[i])); }); return m; }
  var LAKE = { x: 620, y: 1980, r: 250, isle: 88 }, PLATC = { x: 900, y: 540, rx: 440, ry: 300 }, TOWN = { x: 900, y: 1500 }, CAMP = { x: 2350, y: 1440 }, ELITE = { x: 2760, y: 1060 };
  function inPlat(x, y) { var a = (x - PLATC.x) / PLATC.rx, b = (y - PLATC.y) / PLATC.ry; return a * a + b * b < 1; }
  (function gen() {
    for (var gy = 0; gy < GH; gy++) for (var gx = 0; gx < GW; gx++) {
      var cx = gx * TS + 20, cy = gy * TS + 20, ty = GRASS, n = noise(cx / 260, cy / 260);
      if (cx > 2120 + n * 120 && cy < 820 + n * 100) ty = SNOW;
      var rx = riverX(cy), dr = Math.abs(cx - rx);
      if (dr < 100) ty = SAND;
      if (pathD(cx, cy) < 30) ty = PATH;
      if (dr < 70) ty = (cy > 1430 && cy < 1530) ? BRIDGE : WATER;
      var dl = Math.hypot(cx - LAKE.x, (cy - LAKE.y) / 0.8);
      if (dl < LAKE.r + 40) ty = SAND; if (dl < LAKE.r) ty = WATER; if (dl < LAKE.isle) ty = GRASS;
      if (Math.hypot(cx - TOWN.x, (cy - TOWN.y) / 0.8) < 210) ty = PLAZA;
      if (inPlat(cx, cy)) ty = PLAT;
      if (gx < 2 || gy < 2 || gx >= GW - 2 || gy >= GH - 2) ty = BORDER;
      TY[gy * GW + gx] = ty;
    }
    // 高台边缘（不能走）和下面的崖壁；南边中间留一个台阶口
    var edge = [];
    for (var y = 1; y < GH - 1; y++) for (var x = 1; x < GW - 1; x++) { if (TY[y * GW + x] !== PLAT) continue; var nb = [TY[y * GW + x - 1], TY[y * GW + x + 1], TY[(y - 1) * GW + x], TY[(y + 1) * GW + x]]; if (nb.some(function (v) { return v !== PLAT && v !== EDGE && v !== RAMP; })) edge.push([x, y]); }
    edge.forEach(function (e) { var cx = e[0] * TS + 20, cy = e[1] * TS + 20, gap = Math.abs(cx - 900) < 50 && cy > 700; TY[e[1] * GW + e[0]] = gap ? RAMP : EDGE; if (!gap) { for (var k = 1; k <= 1; k++) { var yy = e[1] + k; if (yy < GH && TY[yy * GW + e[0]] !== PLAT && TY[yy * GW + e[0]] !== EDGE && TY[yy * GW + e[0]] !== RAMP) TY[yy * GW + e[0]] = WALL; } } else { var y2 = e[1] + 1; if (TY[y2 * GW + e[0]] !== PLAT) TY[y2 * GW + e[0]] = RAMP; } });
  })();
  function cell(x, y) { var gx = Math.floor(x / TS), gy = Math.floor(y / TS); if (gx < 0 || gy < 0 || gx >= GW || gy >= GH) return BORDER; return TY[gy * GW + gx]; }

  // ---------- 物件 ----------
  var PROPS = [], BUCK = {}, BS = 200;
  function addProp(p) { PROPS.push(p); var k = Math.floor(p.x / BS) + ',' + Math.floor(p.y / BS); (BUCK[k] = BUCK[k] || []).push(p); return p; }
  var HOUSES = [{ x: 690, y: 1340, roof: '#ff8a8a' }, { x: 1110, y: 1330, roof: '#7ab8ff' }, { x: 1130, y: 1730, roof: '#9be07a' }];
  var KEYPTS = [];
  var CHESTS = [{ id: 'c1', x: 1250, y: 1910, n: 10 }, { id: 'c2', x: 2820, y: 1960, n: 10 }, { id: 'c3', x: 2920, y: 300, n: 15 }, { id: 'c4', x: 300, y: 400, n: 10 }, { id: 'isle', x: 620, y: 1990, n: 20, big: true }, { id: 'dream', x: 900, y: 600, n: 30, big: true, hidden: true }];
  var FRUITS = [[1300, 1150], [1180, 2150], [420, 1150], [260, 1900], [1900, 1900], [2100, 1100], [2650, 1700], [3000, 1500], [2950, 850], [2300, 600], [1950, 350], [1350, 300], [600, 300], [1000, 2250], [2000, 2250], [620, 1950]].map(function (p, i) { return { id: 'f' + i, x: p[0], y: p[1] }; });
  var LANTERNS = [{ i: 0, x: 680, y: 520 }, { i: 1, x: 1120, y: 520 }, { i: 2, x: 900, y: 390 }];
  var WPS = [{ id: 'town', x: 760, y: 1600 }, { id: 'forest', x: 1800, y: 1560 }, { id: 'snow', x: 2420, y: 840 }];
  var NPC = { x: 1010, y: 1430 }, BRAMBLE = { x: 900, y: 850 }, SIGN = { x: 740, y: 1720 }, TENTS = [[2260, 1320], [2460, 1350]], FIRE = { x: 2360, y: 1470 };
  (function place() {
    CHESTS.concat(FRUITS, LANTERNS, WPS, [NPC, BRAMBLE, SIGN, FIRE]).forEach(function (p) { KEYPTS.push(p); });
    HOUSES.forEach(function (h) { KEYPTS.push(h); });
    for (var y = 40; y < MH; y += 58) for (var x = 40; x < MW; x += 58) {
      var px = x + (rr() - 0.5) * 40, py = y + (rr() - 0.5) * 40, ty = cell(px, py), border = ty === BORDER;
      if (!(ty === GRASS || ty === SNOW || border)) continue;
      if (!border && pathD(px, py) < 60) continue;
      if (Math.hypot(px - TOWN.x, py - TOWN.y) < 340 || Math.hypot(px - CAMP.x, py - CAMP.y) < 270 || Math.hypot(px - ELITE.x, py - ELITE.y) < 230 || Math.hypot(px - LAKE.x, (py - LAKE.y) / 0.8) < LAKE.r + 70) continue;
      if (KEYPTS.some(function (k) { return Math.hypot(px - k.x, py - k.y) < 90; })) continue;
      var forest = px > 1700 && py > 880 && py < 2250, snow = ty === SNOW, p = border ? 0.9 : forest ? 0.36 : snow ? 0.17 : 0.1;
      var r = rr(); if (r > p) { if (!border && rr() < 0.05) addProp({ k: 'rock', x: px, y: py, s: 0.7 + rr() * 0.5, cr: 22 }); else if (!border && !snow && rr() < 0.06) addProp({ k: 'bush', x: px, y: py, s: 0.8 + rr() * 0.4, cr: 20 }); continue; }
      var kind = snow || (border && py < 820 && px > 2100) ? 'pine' : forest ? (rr() < 0.8 ? 'maple' : 'oak') : (rr() < 0.15 ? 'sakura' : 'oak');
      addProp({ k: 'tree', kind: kind, x: px, y: py, s: 0.8 + rr() * 0.45, cr: 20 });
    }
  })();

  // ---------- 场景状态 ----------
  var E = BW.scenes.explore = {}, C, party = [], act = 0, cam = { x: 900, y: 1500 }, hist = [], stamina = 100, swCd = 0, dodgeCd = 0, frozen = {}, burnT = 0, deadT = 0, lastArea = '', idleT = 0, foes = [], picks = [], respawnQ = [], joy = null, holdAtk = false, savedT = 0, ready = false;
  var terrainChunks = {}, CH = 800, mini = null, banner = null;
  function S() { return BW.S.ex; }
  E.world = { T: { GRASS: GRASS, PATH: PATH, WATER: WATER, SAND: SAND, SNOW: SNOW, BRIDGE: BRIDGE, PLAZA: PLAZA, PLAT: PLAT, EDGE: EDGE, WALL: WALL, RAMP: RAMP, BORDER: BORDER }, cell: cell, TY: TY, GW: GW, GH: GH, TS: TS, MW: MW, MH: MH, PROPS: PROPS, HOUSES: HOUSES, TOWN: TOWN, TENTS: TENTS, FIRE: FIRE, CHESTS: CHESTS, LANTERNS: LANTERNS, WPS: WPS, BRAMBLE: BRAMBLE, SIGN: SIGN, FRUITS: FRUITS, riverX: riverX };
  // 3D 画面（three3d.js 加载成功、WebGL 能用的时候）；不行就还是 2D
  function R3() { return BW.R3 && BW.R3.ok ? BW.R3 : null; }
  var rot = null, npcU = { uid: 9999, id: 'piggy', kind: 'npc', h: 84, face: -1, x: NPC.x, y: NPC.y, alive: true, st: {}, star: 1, moving: false, dir: { dx: 0, dy: 1 } };

  function walkable(x, y, r, u) {
    if (x < 80 || y < 80 || x > MW - 80 || y > MH - 80) return false;
    var ty = cell(x, y);
    if (ty === EDGE || ty === WALL || ty === BORDER) return false;
    if (ty === WATER) { var k = Math.floor(x / TS) + ',' + Math.floor(y / TS); if (!(frozen[k] > C.time)) return false; }
    if (!S().burned && Math.abs(x - BRAMBLE.x) < 60 && y > BRAMBLE.y - 50 && y < BRAMBLE.y + 30) return false;
    for (var i = 0; i < HOUSES.length; i++) { var h = HOUSES[i]; if (Math.abs(x - h.x) < 92 && y > h.y - 110 && y < h.y + 10) return false; }
    if (R3() ? Math.hypot(x - TOWN.x, (y - TOWN.y) / SQ) < 112 + (r || 20) * 0.4 : Math.hypot(x - TOWN.x, (y - TOWN.y + 8) / 0.32) < 100) return false;
    var bx = Math.floor(x / BS), by = Math.floor(y / BS);
    for (var a = bx - 1; a <= bx + 1; a++) for (var b = by - 1; b <= by + 1; b++) { var L = BUCK[a + ',' + b]; if (!L) continue; for (var j = 0; j < L.length; j++) { var p = L[j]; if (Math.hypot(x - p.x, (y - p.y) / SQ) < p.cr + (r || 20) * 0.45) return false; } }
    return true;
  }
  function freezeWater(x, y, r, dur) {
    var n = 0; for (var gy = Math.floor((y - r) / TS); gy <= Math.floor((y + r) / TS); gy++) for (var gx = Math.floor((x - r) / TS); gx <= Math.floor((x + r) / TS); gx++) { if (gx < 0 || gy < 0 || gx >= GW || gy >= GH) continue; if (TY[gy * GW + gx] !== WATER) continue; var cx = gx * TS + 20, cy = gy * TS + 20; if (BW.dist(cx, cy, x, y) < r) { frozen[gx + ',' + gy] = C.time + dur + Math.random() * 0.8; n++; } }
    if (n) BW.ui.toast('❄ ' + t('frozen'));
  }
  function light(x, y, r) {
    LANTERNS.forEach(function (L) { if (!S().lit[L.i] && Math.hypot(x - L.x, y - L.y) < r + 40) { S().lit[L.i] = 1; C.ring(L.x, L.y - 80, 60, '#ffb347', 0.5, null, 8); C.spark(L.x, L.y - 86, '#ffd24a', 12); BW.save(); if (LANTERNS.every(function (q) { return S().lit[q.i]; })) { BW.ui.banner(t('puzzle'), t('chestBig'), 'gold'); C.burst(900, 560, ['#ffd24a', '#c9a4ff', '#fff'], 40); } } });
    if (!S().burned && !burnT && Math.hypot(x - BRAMBLE.x, y - (BRAMBLE.y - 40)) < r + 70) { burnT = 0.001; C.shake(5); }
  }
  function projHit(p) { if (p.lights || p.el === 'fire') { light(p.x, p.y, 10); if (!S().burned && Math.hypot(p.x - BRAMBLE.x, p.y - (BRAMBLE.y - 40)) < 70) return true; } return false; }

  function onEvent(ev, u, k) {
    if (ev === 'foeDie') {
      if (u.camp) { S().campDead = S().campDead || {}; S().campDead[u.campId] = 1; S().questKills = Object.keys(S().campDead).length; if (S().quest === 1 && S().questKills >= campTotal) { S().quest = 2; BW.ui.toast(t('q1done'), 'gold'); } BW.save(); }
      else if (u.elite) { S().eliteDone = 1; BW.save(); BW.addStars(25); BW.ui.banner(t('eliteDown', { n: 25 }), '', 'gold'); }
      else respawnQ.push({ f: u, t: 45 });
      if (!u.elite && Math.random() < 0.45) picks.push({ x: u.x, y: u.y, kind: 'drop', vz: 300, z: 10 });
    }
    if (ev === 'allyDown') { BW.ui.toast(t('down', { n: BW.name(u.id) }), 'warn'); }
    if (ev === 'summon') { var f = C.add(C.makeFoe(k, u.x + (Math.random() - 0.5) * 240, u.y + (Math.random() - 0.5) * 160, { hpK: 0.8, atkK: 1.0, home: { x: u.x, y: u.y }, aggro: 500 })); f.minion = true; }
  }
  var campTotal = 0;

  function makeWorld() {
    C = BW.makeCombat({ mode: 'explore', lang: BW.S.lang, walkable: walkable, onEvent: onEvent, freezeWater: freezeWater, projHit: projHit });
    C.offField = function () { return party.filter(function (p) { return p.hidden && p.alive; }); };
    var origAimPoint = C.aimPoint;
    C.aimPoint = function (u, range, def) {
      if (!u.ctl) return origAimPoint(u, range, def);
      var tg = C.target(u, range * 1.2); if (tg) return { x: tg.x, y: tg.y };
      if (BW.lastPointer === 'mouse' && performance.now() - BW.mouse.t < 4000) { var m = toWorld(BW.mouse.x, BW.mouse.y), d = BW.dist(u.x, u.y, m.x, m.y); if (d > 420) { var n = BW.norm(m.x - u.x, m.y - u.y); return { x: u.x + n.dx * 420, y: u.y + n.dy * 420 * SQ }; } return m; }
      var a = u.dir || { dx: u.face, dy: 0 }; return { x: u.x + a.dx * 170, y: u.y + a.dy * 170 };
    };
    // 敌人
    foes = []; campTotal = 0;
    var camp = [['pinecone', -120, -70], ['pinecone', 130, -60], ['pinecone', 20, 120], ['maple', -60, 40], ['maple', 90, 50], ['shroom', -160, 90], ['shroom', 170, 110]];
    camp.forEach(function (c, i) { campTotal++; if (S().campDead && S().campDead[i]) return; var x = CAMP.x + c[1], y = CAMP.y + c[2]; var f = C.add(C.makeFoe(c[0], x, y, { hpK: 1.2, atkK: 1.3, home: { x: x, y: y }, aggro: 330 })); f.camp = true; f.campId = i; });
    [['maple', 1900, 1100], ['pinecone', 2000, 1150], ['shroom', 2600, 1600], ['maple', 2700, 1650], ['pinecone', 2050, 1950], ['maple', 2200, 2050], ['maple', 1200, 600], ['pinecone', 1300, 700]].forEach(function (c) { C.add(C.makeFoe(c[0], c[1], c[2], { hpK: 1.2, atkK: 1.3, home: { x: c[1], y: c[2] }, aggro: 320 })); });
    [['snowball', 2600, 520], ['icicle', 2780, 640], ['gust', 2950, 470], ['snowball', 2520, 360], ['icicle', 2850, 250], ['gust', 2700, 300]].forEach(function (c) { C.add(C.makeFoe(c[0], c[1], c[2], { hpK: 1.6, atkK: 1.6, home: { x: c[1], y: c[2] }, aggro: 320 })); });
    if (!S().eliteDone) { var el = C.add(C.makeFoe('syrupking', ELITE.x, ELITE.y, { hpK: 0.4, atkK: 1.1, home: { x: ELITE.x, y: ELITE.y }, aggro: 300 })); el.elite = true; }
    buildParty();
  }
  function buildParty() {
    var old = party[act], px = old ? old.x : (S().pos ? S().pos.x : 900), py = old ? old.y : (S().pos ? S().pos.y : 1650);
    party.forEach(function (p) { var i = C.ents.indexOf(p); if (i >= 0) C.ents.splice(i, 1); });
    party = BW.S.team.filter(function (id) { return BW.S.own[id]; }).map(function (id) { var o = BW.S.own[id], u = C.add(C.makePlush(id, o.star, px, py, 'ally')); u.ctl = true; u.hidden = true; u.mana = 40; return u; });
    act = 0; party[0].hidden = false; hist = [];
  }
  E.teamChanged = function () { if (C) buildParty(); };
  E._dbg = function () { return { C: C, party: party, me: me(), cam: cam }; };

  E.enter = function () {
    if (!C) makeWorld(); else { C.lang = BW.S.lang; buildParty(); }
    if (BW.R3 && !BW.R3.ok && !BW.R3.failed && BW.R3.init) BW.R3.init(E.world);
    if (BW.R3 && BW.R3.show) BW.R3.show(!!R3());
    ready = true; var p = party[act]; cam.x = p.x; cam.y = p.y; lastArea = '';
    if (!BW.S.tut.explore) { BW.S.tut.explore = 1; BW.save(); setTimeout(function () { BW.ui.toast(t('keys')); }, 600); }
  };
  E.lang = function () { if (C) C.lang = BW.S.lang; mini = null; };
  E.exit = function () { if (BW.R3 && BW.R3.show) BW.R3.show(false); rot = null; var p = party[act]; if (p) { S().pos = { x: p.x, y: p.y }; BW.save(); } };

  function toWorld(sx, sy) { var r = R3(); if (r) { var w = r.pick(sx, sy); if (w) return w; var q = me(); return { x: q.x, y: q.y }; } return { x: sx + cam.x - W / 2, y: sy + cam.y - H / 2 }; }
  function me() { return party[act]; }
  function switchTo(i) {
    if (i === act || !party[i] || !party[i].alive || swCd > 0) return;
    var a = me(), b = party[i]; b.x = a.x; b.y = a.y; b.face = a.face; b.dir = a.dir; a.hidden = true; b.hidden = false; b.anim = { n: 'raise', t: 0, d: 0.35 }; act = i; swCd = 0.8;
    C.ring(b.x, b.y, 70, BW.ELEM_COLOR[b.el], 0.4, b, 8); C.spark(b.x, b.y - 50, BW.ELEM_COLOR[b.el], 8);
  }
  function area(x, y) { if (cell(x, y) === SNOW || (x > 2150 && y < 850)) return 'a_snow'; if (inPlat(x, y)) return 'a_plateau'; if (Math.hypot(x - TOWN.x, y - TOWN.y) < 420) return 'a_town'; if (Math.hypot(x - CAMP.x, y - CAMP.y) < 360) return 'a_camp'; if (Math.hypot(x - LAKE.x, y - LAKE.y) < 380) return 'a_lake'; if (Math.abs(x - riverX(y)) < 130 && Math.abs(y - 1480) < 140) return 'a_bridge'; if (x > 1700) return 'a_forest'; return ''; }

  // ---------- 互动 ----------
  function interactables() {
    var L = [{ k: 'npc', x: NPC.x, y: NPC.y, lab: t('talk') }, { k: 'sign', x: SIGN.x, y: SIGN.y, lab: t('interact') }];
    CHESTS.forEach(function (c) { if (S().got[c.id]) return; if (c.hidden && !LANTERNS.every(function (q) { return S().lit[q.i]; })) return; L.push({ k: 'chest', c: c, x: c.x, y: c.y, lab: t('open') }); });
    WPS.forEach(function (w) { L.push({ k: 'wp', w: w, x: w.x, y: w.y, lab: S().wps && S().wps[w.id] ? t('rest') : t('waypoint') }); });
    LANTERNS.forEach(function (q) { if (!S().lit[q.i]) L.push({ k: 'lantern', x: q.x, y: q.y, lab: t('interact') }); });
    if (!S().burned) L.push({ k: 'bramble', x: BRAMBLE.x, y: BRAMBLE.y + 30, lab: t('interact') });
    return L;
  }
  function nearInteract() { var p = me(), best = null, bd = 95; interactables().forEach(function (o) { var d = BW.dist(p.x, p.y, o.x, o.y); if (d < bd) { bd = d; best = o; } }); return best; }
  function doInteract() {
    var o = nearInteract(); if (!o) return;
    if (o.k === 'npc') {
      var q = S().quest || 0;
      if (q === 0) BW.ui.say('piggy', [t('npc1'), t('npc1b')], function () { S().quest = (S().questKills || 0) >= campTotal ? 2 : 1; BW.save(); });
      else if (q === 1) BW.ui.say('piggy', [t('q1', { a: S().questKills || 0, b: campTotal }), t('npc1b')]);
      else if (q === 2) BW.ui.say('piggy', [t('q1end')], function () { S().quest = 3; BW.save(); BW.addStars(20); BW.ui.bump(); BW.ui.toast('★ +20', 'gold'); });
      else BW.ui.say('piggy', [t('npc1b')]);
    }
    if (o.k === 'sign') BW.ui.toast(t('ice') + ' · ' + t('needIce'));
    if (o.k === 'lantern') BW.ui.toast(t('lantern') + ' · ' + t('needFire'));
    if (o.k === 'bramble') BW.ui.toast(t('bramble') + ' · ' + t('needFire'));
    if (o.k === 'chest') { S().got[o.c.id] = 1; BW.save(); BW.addStars(o.c.n); BW.ui.bump(); BW.ui.toast(t('chestDone', { n: o.c.n }), 'gold'); C.burst(o.x, o.y - 30, ['#ffd24a', '#fff', '#c9a4ff'], 24); C.comic(o.x, o.y - 100, '★ +' + o.c.n, 1); }
    if (o.k === 'wp') {
      S().wps = S().wps || { town: 1 }; var first = !S().wps[o.w.id]; S().wps[o.w.id] = 1; S().wp = o.w.id; BW.save();
      party.forEach(function (p) { if (!p.alive) { p.alive = true; p.deadT = 0; } p.hp = p.maxHp; p.mana = Math.max(p.mana, 60); });
      C.ring(o.x, o.y, 120, '#8fdcff', 0.6, null, 10); BW.ui.toast(first ? t('wpOn') : t('rested'), 'gold');
    }
  }

  // ---------- 输入 ----------
  function btns() {
    var p = me(), b = [{ id: 'atk', x: W - 100, y: H - 100, r: 56 }, { id: 's0', x: W - 232, y: H - 62, r: 38 }, { id: 's1', x: W - 218, y: H - 166, r: 38 }, { id: 's2', x: W - 96, y: H - 214, r: 40 }, { id: 'dodge', x: W - 340, y: H - 52, r: 30 }];
    var o = nearInteract(); if (o) b.push({ id: 'act', x: W - 345, y: H - 150, r: 34, lab: o.lab });
    return b;
  }
  function hitBtn(x, y) { var r = null; btns().forEach(function (b) { if (Math.hypot(x - b.x, y - b.y) < b.r + 6) r = b; }); return r; }
  function partyHit(x, y) { for (var i = 0; i < party.length; i++) { var py = 270 + i * 56; if (x > W - 210 && x < W - 16 && y > py - 24 && y < py + 24) return i; } return -1; }
  function press(id) {
    var p = me(); if (!p || !p.alive) return;
    if (id === 'atk') { holdAtk = true; attack(); }
    if (id[0] === 's') { var i = +id[1], sk = p.d.skills[i]; if (p.mana < sk.cost) { C.text(p.x, p.y - p.h - 10, t('lowMana'), 'miss'); return; } C.cast(p, i); }
    if (id === 'dodge') dodge();
    if (id === 'act') doInteract();
  }
  function attack() {
    var p = me(); if (!p || !C.canAct(p) || p.aCd > 0) return;
    var useMouse = BW.lastPointer === 'mouse' && performance.now() - BW.mouse.t < 3000, m = useMouse ? toWorld(BW.mouse.x, BW.mouse.y) : null;
    var tg = C.target(p, p.range + 160);
    if (m && !tg) { var n = BW.norm(m.x - p.x, m.y - p.y); p.dir = n; p.face = n.dx >= 0 ? 1 : -1; }
    if (tg && !p.d.basic.proj) { var d = BW.dist(p.x, p.y, tg.x, tg.y); if (d > p.range + tg.r * 0.6) { var n2 = BW.norm(tg.x - p.x, tg.y - p.y), go = Math.min(160, d - p.range * 0.8); C.slideTo(p, p.x + n2.dx * go, p.y + n2.dy * go, 0.12); } }
    C.basic(p, tg);
  }
  function dodge() {
    var p = me(); if (!p || dodgeCd > 0 || stamina < 22 || !C.canAct(p)) return;
    stamina -= 22; dodgeCd = 0.45; var d = inputDir(); if (!d.dx && !d.dy) d = { dx: -(p.dir ? p.dir.dx : p.face), dy: -(p.dir ? p.dir.dy : 0) };
    var sx = p.x, sy = p.y; C.slide(p, d.dx, d.dy, 170, 0.22); p.st.invuln = 0.32; p.anim = { n: 'dash', t: 0, d: 0.22 }; C.after(0.05, function () { C.ghosts(p, sx, sy, 4); }); C.dust(sx, sy, 4);
  }
  function inputDir() {
    var k = BW.keys, c = BW.codes, dx = (c.KeyD || k.arrowright ? 1 : 0) - (c.KeyA || k.arrowleft ? 1 : 0), dy = (c.KeyS || k.arrowdown ? 1 : 0) - (c.KeyW || k.arrowup ? 1 : 0);
    if (joy && joy.on) { dx = joy.dx; dy = joy.dy; }
    var l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
    var r = R3(); if (r && (dx || dy)) { var R = r.camRight(), F = r.camFwd(), mx = R.x * dx - F.x * dy, mz = R.z * dx - F.z * dy; return { dx: mx, dy: mz }; }
    return { dx: dx, dy: dy };
  }
  E.key = function (k, down, e) {
    var c = e && e.code || '';
    if (!down) { if (c === 'KeyJ') holdAtk = false; return; }
    if (BW.ui.sayOpen) { if (c === 'KeyF' || c === 'Space' || c === 'Enter') BW.ui.sayOpen.click(); return; }
    if (c === 'KeyJ') { holdAtk = true; attack(); }
    if (c === 'KeyE') press('s0'); if (c === 'KeyR') press('s1'); if (c === 'KeyQ') press('s2');
    if (c === 'Space') dodge(); if (c === 'KeyF') doInteract();
    var i = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(c); if (i >= 0) switchTo(i);
  };
  E.down = function (x, y, e) {
    if (BW.ui.sayOpen) return;
    if (y < 64) return;
    var pi = partyHit(x, y); if (pi >= 0) { switchTo(pi); return; }
    var b = hitBtn(x, y); if (b) { press(b.id); return; }
    if (e.pointerType !== 'mouse' && x < W * 0.5) { joy = { on: true, ox: x, oy: y, x: x, y: y, dx: 0, dy: 0, id: e.pointerId }; return; }
    if (R3() && (e.pointerType !== 'mouse' || e.button === 2)) { rot = { x: x, y: y, sx: x, sy: y, id: e.pointerId, moved: false, mouse: e.pointerType === 'mouse' }; return; }
    if (e.pointerType === 'mouse') { if (e.button === 2) { dodge(); return; } holdAtk = true; attack(); }
  };
  E.move = function (x, y, e) { if (rot && rot.id === e.pointerId) { R3() && R3().rotate(x - rot.x, y - rot.y); rot.x = x; rot.y = y; if (Math.hypot(x - rot.sx, y - rot.sy) > 6) rot.moved = true; } if (joy && joy.id === e.pointerId) { var dx = x - joy.ox, dy = y - joy.oy, l = Math.hypot(dx, dy), m = 60; if (l > m) { dx *= m / l; dy *= m / l; } joy.x = joy.ox + dx; joy.y = joy.oy + dy; joy.dx = dx / m; joy.dy = dy / m; } };
  E.up = function (x, y, e) { if (rot && rot.id === e.pointerId) { if (!rot.moved && rot.mouse) dodge(); rot = null; } if (joy && joy.id === e.pointerId) joy = null; holdAtk = false; };

  E.wheel = function (d) { var r = R3(); if (r) r.zoom(d); };
  // ---------- 每帧 ----------
  E.update = function (dt) {
    if (!ready) return;
    var p = me();
    if (BW.ui.sayOpen) { C.update(dt * 0.0); return; }
    swCd -= dt; dodgeCd -= dt;
    // 移动
    if (p.alive && C.canAct(p) && !p.slide) {
      var d = inputDir(), sprint = BW.keys.shift && stamina > 1 && (d.dx || d.dy);
      p.sprint = !!sprint; if (sprint) stamina = Math.max(0, stamina - 24 * dt);
      if (d.dx || d.dy) { var sp = C.speedOf(p) * dt; C.move(p, d.dx * sp, d.dy * sp * SQ); p.dir = BW.norm(d.dx, d.dy); if (Math.abs(d.dx) > 0.1) p.face = d.dx > 0 ? 1 : -1; p.moving = true; }
      else p.moving = false;
    } else p.moving = false;
    if (!p.sprint) stamina = Math.min(100, stamina + 22 * dt);
    if (holdAtk && (BW.mouse.down || BW.codes.KeyJ)) attack();
    // 鼠标在哪就看哪（不动的时候）
    // 战斗
    C.update(dt);
    // 跟班：沿着走过的路跟着
    if (!hist.length || BW.dist(p.x, p.y, hist[0].x, hist[0].y) > 6) { hist.unshift({ x: p.x, y: p.y, f: p.face }); if (hist.length > 120) hist.pop(); }
    var fi = 0, r3 = R3(), RR = r3 && r3.camRight(), FF = r3 && r3.camFwd(), OFF = [[-70, 30], [70, 30], [0, 80]];
    party.forEach(function (q) {
      if (q === p) return; fi++; var h = hist[Math.min(hist.length - 1, fi * 12)] || { x: p.x, y: p.y, f: p.face }, tx = h.x, ty = h.y;
      // 3D：跟班站在两边，不挡住自己
      if (r3) { var o = OFF[(fi - 1) % 3]; tx += RR.x * o[0] + FF.x * o[1]; ty += (RR.z * o[0] + FF.z * o[1]) * SQ; }
      var mv = BW.dist(q.x, q.y, tx, ty) > 3; q.x += (tx - q.x) * Math.min(1, dt * 6); q.y += (ty - q.y) * Math.min(1, dt * 6); q.moving = mv; q.face = h.f; q.dir = BW.norm(tx - q.x || 0.001, ty - q.y);
    });
    // 不在战斗时慢慢回血回能量
    var fighting = C.ents.some(function (e) { return e.side === 'foe' && e.alive && BW.dist(e.x, e.y, p.x, p.y) < 520 && C.time - (e.lastHit || -99) < 6; }) || C.ents.some(function (e) { return e.side === 'foe' && e.alive && BW.dist(e.x, e.y, p.x, p.y) < 300; });
    idleT = fighting ? 0 : idleT + dt;
    party.forEach(function (q) { if (!q.alive) return; q.mana = Math.min(100, q.mana + dt * (idleT > 2 ? 9 : 1.5)); if (idleT > 3) q.hp = Math.min(q.maxHp, q.hp + q.maxHp * 0.05 * dt); });
    // 倒下就换人；全倒回传送石
    if (!p.alive) {
      deadT += dt;
      if (deadT > 0.7) { var nx = party.findIndex(function (q) { return q.alive; }); if (nx >= 0) { var b = party[nx]; b.x = p.x; b.y = p.y; p.hidden = true; b.hidden = false; act = nx; deadT = 0; } else if (deadT > 1.5) respawn(); }
    } else deadT = 0;
    // 火：狐狸普攻 / 火旋风 也能点灯烧荆棘
    C.fxs.forEach(function (f) { if (f.type === 'swing' && f.c === BW.ELEM_COLOR.fire) light(f.x, f.y, 60); });
    C.zones.forEach(function (z) { if (z.type === 'firewhirl') light(z.x, z.y, z.r); });
    if (burnT) { burnT += dt; if (burnT > 1.3) { burnT = 0; S().burned = true; BW.save(); C.dust(BRAMBLE.x, BRAMBLE.y, 14); BW.ui.toast('🔥 ' + t('a_plateau'), 'gold'); } }
    // 冰化了的时候，站在上面的布兜兜不会掉进水里
    var pk = Math.floor(p.x / TS) + ',' + Math.floor(p.y / TS); if (frozen[pk] && frozen[pk] < C.time + 0.5) frozen[pk] = C.time + 0.5;
    // 捡星星
    FRUITS.forEach(function (f) { if (!S().got[f.id] && BW.dist(p.x, p.y, f.x, f.y) < 55) { S().got[f.id] = 1; BW.save(); BW.addStars(1); BW.ui.bump(); C.spark(f.x, f.y - 22, '#ffe14a', 10); C.text(f.x, f.y - 40, '★ +1', 'heal'); } });
    for (var i = picks.length - 1; i >= 0; i--) { var k = picks[i]; k.z = Math.max(0, k.z + k.vz * dt); k.vz -= 900 * dt; if (k.z === 0) k.vz = Math.abs(k.vz) > 120 ? -k.vz * 0.4 : 0; var dd = BW.dist(p.x, p.y, k.x, k.y); if (dd < 160) { var n = BW.norm(p.x - k.x, p.y - k.y); k.x += n.dx * 380 * dt; k.y += n.dy * 380 * dt; } if (dd < 40) { picks.splice(i, 1); BW.addStars(1); BW.ui.bump(); C.text(p.x, p.y - p.h - 20, '★ +1', 'heal'); } }
    // 小怪过一会儿回来
    for (var j = respawnQ.length - 1; j >= 0; j--) { var r = respawnQ[j]; r.t -= dt; if (r.t <= 0 && BW.dist(p.x, p.y, r.f.home.x, r.f.home.y) > 700) { respawnQ.splice(j, 1); var ix = C.ents.indexOf(r.f); if (ix >= 0) C.ents.splice(ix, 1); if (!r.f.minion) C.add(C.makeFoe(r.f.id, r.f.home.x, r.f.home.y, { hpK: r.f.maxHp / BW.FOES[r.f.id].hp, atkK: r.f.atk / BW.FOES[r.f.id].atk, home: r.f.home, aggro: r.f.aggro })); } }
    C.ents = C.ents.filter(function (e) { return e.alive || e.kind === 'plush' || (e.deadT || 0) < 1; });
    respawnQ = respawnQ.filter(function (r) { return true; });
    // 镜头
    cam.x += (p.x - cam.x) * Math.min(1, dt * 6); cam.y += (p.y - 20 - cam.y) * Math.min(1, dt * 6);
    cam.x = Math.max(W / 2, Math.min(MW - W / 2, cam.x)); cam.y = Math.max(H / 2, Math.min(MH - H / 2, cam.y));
    // 地区名
    var a = area(p.x, p.y); if (a && a !== lastArea) { banner = { s: t(a), t: 0 }; } lastArea = a || lastArea;
    if (banner) { banner.t += dt; if (banner.t > 3) banner = null; }
    savedT += dt; if (savedT > 4) { savedT = 0; S().pos = { x: p.x, y: p.y }; BW.save(); }
  };
  function respawn() {
    var w = WPS.filter(function (x) { return x.id === (S().wp || 'town'); })[0] || WPS[0];
    party.forEach(function (q) { q.alive = true; q.deadT = 0; q.hp = q.maxHp; q.st = {}; q.x = w.x + 40; q.y = w.y + 40; q.hidden = true; });
    act = 0; party[0].hidden = false; hist = []; deadT = 0; BW.ui.toast(t('allDown'), 'warn');
    C.ents.forEach(function (e) { if (e.side === 'foe' && e.home) { e.returning = true; } });
  }

  // ---------- 地形预画（分块）----------
  var TK = 1;
  function chunk(cx, cy) {
    var key = cx + ',' + cy; if (terrainChunks[key]) return terrainChunks[key];
    TK = Math.min(1.5, BW.pixelK);
    var c = document.createElement('canvas'); c.width = Math.ceil(CH * TK); c.height = Math.ceil(CH * TK); var g = c.getContext('2d'); g.scale(TK, TK); g.translate(-cx * CH, -cy * CH);
    var x0 = cx * CH - 80, y0 = cy * CH - 80, x1 = x0 + CH + 160, y1 = y0 + CH + 160;
    g.fillStyle = '#9fd67a'; g.fillRect(x0, y0, CH + 160, CH + 160);
    // 草地明暗
    for (var y = y0; y < y1; y += 40) for (var x = x0; x < x1; x += 40) { var n = noise(x / 300, y / 300); g.fillStyle = n > 0.6 ? 'rgba(130,200,100,.5)' : n < 0.35 ? 'rgba(180,230,130,.45)' : 'rgba(0,0,0,0)'; g.beginPath(); g.arc(x + 20, y + 20, 34, 0, 7); g.fill(); }
    function each(types, fn) { for (var gy = Math.max(0, Math.floor(y0 / TS)); gy < Math.min(GH, Math.ceil(y1 / TS)); gy++) for (var gx = Math.max(0, Math.floor(x0 / TS)); gx < Math.min(GW, Math.ceil(x1 / TS)); gx++) { var ty = TY[gy * GW + gx]; if (types.indexOf(ty) >= 0) fn(gx * TS + 20, gy * TS + 20, gx, gy, ty); } }
    function blob(types, r, col) { g.fillStyle = col; g.beginPath(); each(types, function (x, y) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); }); g.fill(); }
    // 边界外：深色树林地面
    blob([BORDER], 34, '#5f9a5a');
    // 雪地
    blob([SNOW], 36, '#c8dcf0'); blob([SNOW], 30, '#f2f8ff');
    each([SNOW], function (x, y, gx, gy) { if (hash(gx, gy) > 0.8) { g.fillStyle = 'rgba(170,200,235,.45)'; g.beginPath(); g.ellipse(x, y, 18, 6, 0, 0, 7); g.fill(); } });
    // 沙滩
    blob([SAND, WATER, BRIDGE], 38, '#e8cf98'); blob([SAND, WATER, BRIDGE], 32, '#f6e2b0');
    // 水
    blob([WATER, BRIDGE], 33, '#3a8ac8'); blob([WATER, BRIDGE], 29, '#6cc4ee');
    each([WATER, BRIDGE], function (x, y, gx, gy) { var h = hash(gx * 3, gy * 7); if (h > 0.75) { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, 9, Math.PI * 1.15, Math.PI * 1.85); g.arc(x + 16, y, 9, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); } });
    // 小路
    blob([PATH, RAMP], 32, '#d8b47a'); blob([PATH, RAMP], 27, '#f2d8a2');
    each([PATH], function (x, y, gx, gy) { if (hash(gx, gy * 3) > 0.7) { g.fillStyle = 'rgba(200,160,110,.5)'; g.beginPath(); g.ellipse(x + 6, y - 4, 6, 3.5, 0, 0, 7); g.fill(); } });
    // 广场石板
    blob([PLAZA], 34, '#c8b8a8'); blob([PLAZA], 29, '#ece0d0');
    each([PLAZA], function (x, y, gx, gy) { g.strokeStyle = 'rgba(160,140,130,.55)'; g.lineWidth = 2; D.rr(g, x - 17 + (gy % 2) * 10, y - 12, 30, 22, 6); g.stroke(); });
    // 高台：先画崖壁，再画台面
    each([WALL], function (x, y) { var gr = g.createLinearGradient(0, y - 30, 0, y + 22); gr.addColorStop(0, '#c89a6a'); gr.addColorStop(1, '#9a6a4a'); g.fillStyle = gr; g.fillRect(x - 21, y - 40, 42, 62); g.strokeStyle = 'rgba(90,60,40,.45)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 10, y - 30); g.lineTo(x - 6, y + 10); g.moveTo(x + 9, y - 20); g.lineTo(x + 12, y + 16); g.stroke(); });
    each([WALL], function (x, y) { g.strokeStyle = OUT; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 21, y + 22); g.lineTo(x + 21, y + 22); g.stroke(); });
    blob([PLAT, EDGE, RAMP], 30, '#6aa856');
    blob([PLAT, EDGE], 26, '#b8e68a');
    each([EDGE], function (x, y, gx, gy) { var below = TY[(gy + 1) * GW + gx]; if (below === WALL) { g.strokeStyle = OUT; g.lineWidth = 4; g.beginPath(); g.moveTo(x - 22, y + 20); g.lineTo(x + 22, y + 20); g.stroke(); } });
    // 台阶
    each([RAMP], function (x, y) { g.fillStyle = '#e8cfa0'; g.fillRect(x - 21, y - 20, 42, 40); g.strokeStyle = 'rgba(140,100,70,.6)'; g.lineWidth = 3; for (var s = -14; s <= 14; s += 10) { g.beginPath(); g.moveTo(x - 21, y + s); g.lineTo(x + 21, y + s); g.stroke(); } });
    // 桥
    var bx0 = 1e9, bx1 = -1e9; each([BRIDGE], function (x) { bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); });
    if (bx1 > 0) { var by0 = 1440, by1 = 1520; g.fillStyle = '#c8905a'; g.strokeStyle = OUT; g.lineWidth = 4; D.rr(g, bx0 - 40, by0, bx1 - bx0 + 80, by1 - by0, 10); g.fill(); g.stroke(); g.strokeStyle = 'rgba(90,50,30,.5)'; g.lineWidth = 2.5; for (var bx = bx0 - 30; bx < bx1 + 40; bx += 22) { g.beginPath(); g.moveTo(bx, by0 + 4); g.lineTo(bx, by1 - 4); g.stroke(); }
      var rb = ['#ff8a8a', '#ffc46a', '#fff07a', '#8ee08a', '#7ac0ff', '#b08aff']; rb.forEach(function (c, i) { g.strokeStyle = c; g.lineWidth = 4; g.beginPath(); g.moveTo(bx0 - 40, by0 - 4 - i * 4); g.quadraticCurveTo((bx0 + bx1) / 2, by0 - 60 - i * 4, bx1 + 40, by0 - 4 - i * 4); g.stroke(); }); }
    // 花和草
    each([GRASS, PLAT], function (x, y, gx, gy) { var h = hash(gx * 1.3, gy * 2.1); if (h > 0.86) D.flower(g, x + (h - 0.9) * 200, y + 8, ['#ff9ab0', '#fff', '#ffd24a', '#c8a0ff'][Math.floor(h * 1000) % 4]); else if (h < 0.18) { g.strokeStyle = 'rgba(70,140,60,.7)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x - 6, y + 6); g.lineTo(x - 8, y - 4); g.moveTo(x, y + 6); g.lineTo(x, y - 7); g.moveTo(x + 6, y + 6); g.lineTo(x + 8, y - 3); g.stroke(); } });
    terrainChunks[key] = c; return c;
  }
  function buildMini() {
    var c = document.createElement('canvas'); c.width = GW * 3; c.height = GH * 3; var g = c.getContext('2d');
    var col = ['#9fd67a', '#f2d8a2', '#6cc4ee', '#f6e2b0', '#f2f8ff', '#c8905a', '#ece0d0', '#b8e68a', '#6aa856', '#9a6a4a', '#f2d8a2', '#5f9a5a'];
    for (var y = 0; y < GH; y++) for (var x = 0; x < GW; x++) { g.fillStyle = col[TY[y * GW + x]]; g.fillRect(x * 3, y * 3, 3, 3); }
    g.fillStyle = 'rgba(60,120,60,.45)'; PROPS.forEach(function (p) { if (p.k === 'tree') { g.beginPath(); g.arc(p.x / TS * 3, p.y / TS * 3, 2.2, 0, 7); g.fill(); } });
    return c;
  }

  // ---------- 画 ----------
  E.draw = function (g) {
    if (!ready) return; if (R3()) { draw3d(g); return; } var time = BW.time, p = me();
    var sh = C.shakeV > 0.5 ? C.shakeV : 0, ox = Math.round(cam.x - W / 2 + (Math.random() - 0.5) * sh), oy = Math.round(cam.y - H / 2 + (Math.random() - 0.5) * sh);
    g.save(); g.translate(-ox, -oy);
    for (var cy = Math.floor(oy / CH); cy <= Math.floor((oy + H) / CH); cy++) for (var cx = Math.floor(ox / CH); cx <= Math.floor((ox + W) / CH); cx++) { if (cx < 0 || cy < 0 || cx * CH >= MW || cy * CH >= MH) continue; g.drawImage(chunk(cx, cy), cx * CH, cy * CH, CH, CH); }
    // 冻住的水
    for (var k in frozen) { if (frozen[k] < C.time) { delete frozen[k]; continue; } var pr = k.split(','), fx = +pr[0] * TS + 20, fy = +pr[1] * TS + 20; if (fx < ox - 50 || fx > ox + W + 50 || fy < oy - 50 || fy > oy + H + 50) continue; var left = frozen[k] - C.time; g.globalAlpha = Math.min(1, left / 1.5); g.fillStyle = '#e4f6ff'; g.beginPath(); g.arc(fx, fy, 27, 0, 7); g.fill(); g.strokeStyle = 'rgba(150,210,245,.9)'; g.lineWidth = 2; g.beginPath(); g.moveTo(fx - 12, fy - 5); g.lineTo(fx + 8, fy + 6); g.stroke(); g.globalAlpha = 1; }
    // 收集可见的物件
    var ex = [];
    function vis(x, y, m) { return x > ox - (m || 160) && x < ox + W + (m || 160) && y > oy - 60 && y < oy + H + (m || 260); }
    for (var by = Math.floor((oy - 100) / BS); by <= Math.floor((oy + H + 300) / BS); by++) for (var bx = Math.floor((ox - 200) / BS); bx <= Math.floor((ox + W + 200) / BS); bx++) { var L = BUCK[bx + ',' + by]; if (!L) continue; L.forEach(function (q) { if (!vis(q.x, q.y)) return; ex.push({ y: q.y, draw: function (g) { if (q.k === 'tree') { var hide = p && p.y < q.y - 4 && p.y > q.y - 170 * q.s && Math.abs(p.x - q.x) < 60 * q.s; D.tree(g, q.x, q.y, q.s, q.kind, hide ? 0.45 : 1); } else if (q.k === 'rock') D.rock(g, q.x, q.y, q.s); else D.bush(g, q.x, q.y, q.s, false); } }); }); }
    HOUSES.forEach(function (h) { if (vis(h.x, h.y, 260)) ex.push({ y: h.y, draw: function (g) { D.house(g, h.x, h.y, 0.9, h.roof); } }); });
    if (vis(TOWN.x, TOWN.y)) ex.push({ y: TOWN.y, draw: function (g) { D.fountain(g, TOWN.x, TOWN.y, time); } });
    TENTS.forEach(function (tp) { if (vis(tp[0], tp[1])) ex.push({ y: tp[1], draw: function (g) { tent(g, tp[0], tp[1]); } }); });
    if (vis(FIRE.x, FIRE.y)) ex.push({ y: FIRE.y, draw: function (g) { campfire(g, FIRE.x, FIRE.y, time); } });
    if (vis(SIGN.x, SIGN.y)) ex.push({ y: SIGN.y, draw: function (g) { sign(g, SIGN.x, SIGN.y); } });
    CHESTS.forEach(function (c) { if (c.hidden && !LANTERNS.every(function (q) { return S().lit[q.i]; })) return; if (vis(c.x, c.y)) ex.push({ y: c.y, draw: function (g) { D.chest(g, c.x, c.y, c.big, !!S().got[c.id], time); } }); });
    FRUITS.forEach(function (f) { if (!S().got[f.id] && vis(f.x, f.y)) ex.push({ y: f.y, draw: function (g) { D.starPick(g, f.x, f.y, time); } }); });
    picks.forEach(function (k) { ex.push({ y: k.y, draw: function (g) { D.star5(g, k.x, k.y - 14 - k.z, 10, '#ffe14a'); } }); });
    LANTERNS.forEach(function (q) { if (vis(q.x, q.y)) ex.push({ y: q.y, draw: function (g) { D.lantern(g, q.x, q.y, !!S().lit[q.i], time); } }); });
    WPS.forEach(function (w) { if (vis(w.x, w.y)) ex.push({ y: w.y, draw: function (g) { D.waystone(g, w.x, w.y, !!(S().wps || { town: 1 })[w.id] || w.id === 'town', time); } }); });
    if (!S().burned && vis(BRAMBLE.x, BRAMBLE.y)) ex.push({ y: BRAMBLE.y + 20, draw: function (g) { D.bramble(g, BRAMBLE.x - 10, BRAMBLE.y + 20, burnT ? burnT / 1.3 : 0, time); D.bramble(g, BRAMBLE.x + 40, BRAMBLE.y + 24, burnT ? burnT / 1.3 : 0, time); } });
    if (vis(NPC.x, NPC.y)) ex.push({ y: NPC.y, draw: function (g) { var u = { id: 'piggy', h: 84, face: -1, uid: 99, alive: true, st: {}, star: 1, moving: false }; D.plush(g, u, NPC.x, NPC.y, 1, time); var q = S().quest || 0; if (q === 0 || q === 2) { var b = Math.sin(time * 4) * 4; D.outlined(g, q === 0 ? '!' : '★', NPC.x, NPC.y - 110 + b, 34, '#ffd24a', OUT); } } });
    // 跟班
    party.forEach(function (q) { if (q === p || !q.hidden) return; ex.push({ y: q.y - 1, draw: function (g) { g.globalAlpha = q.alive ? 0.92 : 0.4; D.plush(g, q, q.x, q.y, 0.82, time); g.globalAlpha = 1; } }); });
    BW.drawCombat(g, C, ex, 1, time);
    // 互动提示
    var o = nearInteract(); if (o && p.alive) { var bb = Math.sin(time * 5) * 3; g.font = '700 16px ' + D.FONT; var lw = g.measureText(o.lab).width + 50; g.fillStyle = 'rgba(255,243,223,.95)'; D.rr(g, o.x - lw / 2, o.y - 150 + bb, lw, 32, 16); g.fill(); g.strokeStyle = OUT; g.lineWidth = 3; g.stroke(); g.fillStyle = '#ffd24a'; D.rr(g, o.x - lw / 2 + 6, o.y - 145 + bb, 24, 22, 6); g.fill(); g.stroke(); g.fillStyle = OUT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('F', o.x - lw / 2 + 18, o.y - 134 + bb); g.fillText(o.lab, o.x + 12, o.y - 134 + bb); }
    // 体力圈
    if (stamina < 99 && p.alive) { g.lineWidth = 6; g.strokeStyle = 'rgba(40,20,60,.35)'; g.beginPath(); g.arc(p.x + 46, p.y - p.h * 0.6, 14, 0, 7); g.stroke(); g.strokeStyle = stamina < 25 ? '#ff6a6a' : '#ffd24a'; g.beginPath(); g.arc(p.x + 46, p.y - p.h * 0.6, 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * stamina / 100); g.stroke(); }
    g.restore();
    // 天气：雪原下雪、森林飘叶子
    var ar = area(p.x, p.y);
    if (ar === 'a_snow') { for (var i = 0; i < 60; i++) { var sx = (i * 197 + time * (20 + i % 5 * 10)) % W, sy = (i * 131 + time * (50 + i % 7 * 10)) % H; g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(sx, sy, 2 + i % 3, 0, 7); g.fill(); } }
    else if (ar === 'a_forest' || ar === 'a_camp') { for (var j = 0; j < 14; j++) { var lx = (j * 263 + time * 40) % (W + 40) - 20, ly = (j * 151 + time * (45 + j % 5 * 7)) % (H + 40) - 20; g.save(); g.translate(lx, ly); g.rotate(time * 2 + j); D.mapleLeaf(g, 7, ['#ff8a3a', '#e8402a', '#ffc24a'][j % 3]); g.restore(); } }
    // 云影
    for (var c2 = 0; c2 < 3; c2++) { var cxp = ((c2 * 900 + time * 25) % (MW + 800)) - 400 - ox, cyp = c2 * 700 + 300 - oy; g.fillStyle = 'rgba(40,40,90,.07)'; g.beginPath(); g.ellipse(cxp, cyp, 260, 110, 0, 0, 7); g.fill(); }
    hud(g, time);
  };

  // ---------- 3D 画面 + 上面一层的特效 ----------
  // 特效、子弹、飘字还是用 draw.js 画；只是把它们按 3D 位置投到屏幕上
  // hp：锚点离地多高（像素）；限制缩放时，锚点还是对准 3D 里那个位置
  function upright(g, r, ax, ay, lo, hi, hp) { hp = hp || 0; var P = r.proj(ax, ay, hp); if (!P) return false; var s = P.s; if (lo) s = Math.max(lo, Math.min(hi, s)); g.save(); g.transform(s, 0, 0, s, P.x - s * ax, P.y - s * (ay - hp)); return true; }
  function ground(g, r, ax, ay, lift) {
    var h = r.standH(ax, ay) + 0.04, P0 = r.proj(ax, ay, 0, h), P1 = r.proj(ax + 40, ay, 0, h), P2 = r.proj(ax, ay + 40, 0, h); if (!P0 || !P1 || !P2) return false;
    var a = (P1.x - P0.x) / 40, b = (P1.y - P0.y) / 40, c = (P2.x - P0.x) / 40, d = (P2.y - P0.y) / 40, lf = (lift || 0) * P0.s;
    g.save(); g.translate(0, -lf); g.transform(a, b, c, d, P0.x - a * ax - c * ay, P0.y - b * ax - d * ay); if (lift) g.translate(0, lift); return true;
  }
  // 飘字、火花这些是在“头顶上”生成的；第一次看到时找它属于谁，记住离地多高
  function anchorY(o) {
    if (o.gyOff == null) { var best = null, bd = 90; C.ents.concat([npcU]).forEach(function (e) { if (e.hidden) return; var dx = Math.abs(o.x - e.x); if (dx < bd && o.y < e.y + 30 && o.y > e.y - e.h * 1.4 - 160) { bd = dx; best = e; } }); o.gyOff = best ? Math.max(0, best.y - o.y) : 0; }
    return o.y + o.gyOff;
  }
  function draw3d(g) {
    var r = R3(), time = BW.time, p = me(), lit = LANTERNS.every(function (q) { return S().lit[q.i]; });
    for (var k in frozen) if (frozen[k] < C.time) delete frozen[k];
    g.clearRect(0, 0, W, H);
    var shown = party.filter(function (q) { return q === p || q.hidden; });
    r.frame({ me: p, C: C, S: S(), party: shown, npc: npcU, picks: picks, frozen: frozen, burnT: burnT, lanternsDone: lit, area: area(p.x, p.y) });
    // 地上的圈（技能范围、警告、糖浆……）
    C.zones.forEach(function (z) { if (z.type === 'beam') return; if (ground(g, r, z.x, z.y)) { D.zone(g, z, time, 'ground'); g.restore(); } });
    C.fxs.forEach(function (f) { if (f.t < 0) return; if (ground(g, r, f.x, f.y)) { D.fx(g, f, time, 'ground'); g.restore(); } });
    C.projs.forEach(function (q) { if (q.drop && !q.cosmetic && q.type !== 'bigBoneUp' && ground(g, r, q.x, q.y)) { g.fillStyle = 'rgba(40,20,60,.25)'; g.beginPath(); g.ellipse(q.x, q.y, 26 * (q.size || 1) * (1 - q.z / 600), 18 * (q.size || 1) * 0.7, 0, 0, 7); g.fill(); g.restore(); } });
    // 立起来的：竹子、火旋风、雨云
    C.zones.forEach(function (z) {
      if (z.type === 'beam') { if (z.follow && ground(g, r, z.follow.x, z.follow.y, 60)) { D.zone(g, z, time, 'top'); g.restore(); } return; }
      if (upright(g, r, z.x, z.y)) { D.zone(g, z, time, 'top'); g.restore(); }
    });
    // 子弹：方向按屏幕重新算
    C.projs.forEach(function (q) {
      if (!upright(g, r, q.x, q.y)) return; var vx = q.vx, vy = q.vy;
      if (vx != null) { var A = r.proj(q.x, q.y, 0), B = r.proj(q.x + vx * 0.05, q.y + vy * 0.05, 0); if (A && B) { q.vx = (B.x - A.x) * 20; q.vy = (B.y - A.y) * 20; } }
      D.proj(g, q, time); q.vx = vx; q.vy = vy; g.restore();
    });
    C.fxs.forEach(function (f) {
      if (f.t < 0) return;
      if (f.type === 'swing') { if (ground(g, r, f.x, f.y, 40)) { D.fx(g, f, time, 'top'); g.restore(); } return; }
      var ay = anchorY(f), lab = f.type === 'skname' || f.type === 'comic'; if (upright(g, r, f.x, ay, lab ? 0.7 : 0, lab ? 1.3 : 99, lab ? ay - f.y : 0)) { D.fx(g, f, time, 'top'); g.restore(); }
    });
    // 状态（护盾、晕、烧）+ 血条
    C.ents.forEach(function (u) {
      if (u.hidden || !u.alive) return; var foe = u.kind === 'foe', hh = u.h * (foe ? 0.82 : 1) * (u.grow ? 1.35 : 1);
      if (upright(g, r, u.x, u.y)) { D.statusFx(g, u, u.x, u.y - (u.z || 0), foe ? u.h : u.h * 0.8, hh, time); g.restore(); }
      var bh = hh + 22 + (u.z || 0); if (!u.boss && upright(g, r, u.x, u.y, 0.7, 1.15, bh)) { D.bar(g, u, u.x, u.y - bh, foe ? 52 : 64); g.restore(); }
    });
    C.texts.forEach(function (x) { var ay = anchorY(x); if (upright(g, r, x.x, ay, 0.8, 1.3, ay - x.y)) { D.text(g, x); g.restore(); } });
    // 草莓头上的 ! / ★
    var q = S().quest || 0; if ((q === 0 || q === 2) && upright(g, r, NPC.x, NPC.y, 0.6, 1.3, 120)) { D.outlined(g, q === 0 ? '!' : '★', NPC.x, NPC.y - 120 + Math.sin(time * 4) * 4, 34, '#ffd24a', OUT); g.restore(); }
    // 互动提示
    var o = nearInteract(); if (o && p.alive && upright(g, r, o.x, o.y, 0.85, 1.2, 134)) { var bb = Math.sin(time * 5) * 3; g.font = '700 16px ' + D.FONT; var lw = g.measureText(o.lab).width + 50; g.fillStyle = 'rgba(255,243,223,.95)'; D.rr(g, o.x - lw / 2, o.y - 150 + bb, lw, 32, 16); g.fill(); g.strokeStyle = OUT; g.lineWidth = 3; g.stroke(); g.fillStyle = '#ffd24a'; D.rr(g, o.x - lw / 2 + 6, o.y - 145 + bb, 24, 22, 6); g.fill(); g.stroke(); g.fillStyle = OUT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('F', o.x - lw / 2 + 18, o.y - 134 + bb); g.fillText(o.lab, o.x + 12, o.y - 134 + bb); g.restore(); }
    // 体力圈
    if (stamina < 99 && p.alive && upright(g, r, p.x, p.y, 0.8, 1.2, p.h * 0.6)) { g.lineWidth = 6; g.strokeStyle = 'rgba(40,20,60,.35)'; g.beginPath(); g.arc(p.x + 50, p.y - p.h * 0.6, 14, 0, 7); g.stroke(); g.strokeStyle = stamina < 25 ? '#ff6a6a' : '#ffd24a'; g.beginPath(); g.arc(p.x + 50, p.y - p.h * 0.6, 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * stamina / 100); g.stroke(); g.restore(); }
    // 天气
    var ar = area(p.x, p.y);
    if (ar === 'a_snow') { for (var i = 0; i < 70; i++) { var sx = (i * 197 + time * (20 + i % 5 * 10)) % W, sy = (i * 131 + time * (50 + i % 7 * 10)) % H; g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(sx, sy, 2 + i % 3, 0, 7); g.fill(); } }
    else if (ar === 'a_forest' || ar === 'a_camp') { for (var j = 0; j < 14; j++) { var lx = (j * 263 + time * 40) % (W + 40) - 20, ly = (j * 151 + time * (45 + j % 5 * 7)) % (H + 40) - 20; g.save(); g.translate(lx, ly); g.rotate(time * 2 + j); D.mapleLeaf(g, 7, ['#ff8a3a', '#e8402a', '#ffc24a'][j % 3]); g.restore(); } }
    if (C.shakeV > 0.5) { var el = document.getElementById('gl'); if (el) el.style.transform = 'translate(' + ((Math.random() - 0.5) * C.shakeV * 0.6) + 'px,' + ((Math.random() - 0.5) * C.shakeV * 0.6) + 'px)'; } else { var el2 = document.getElementById('gl'); if (el2 && el2.style.transform) el2.style.transform = ''; }
    hud(g, time);
    if (!joy && BW.lastPointer !== 'touch') { g.font = '600 13px ' + D.FONT; g.textAlign = 'left'; g.fillStyle = 'rgba(255,255,255,.95)'; g.strokeStyle = 'rgba(40,20,60,.7)'; g.lineWidth = 4; g.strokeText(t('cam3d'), 18, H - 38); g.fillText(t('cam3d'), 18, H - 38); }
    else if (!joy && !BW.S.tut.cam) { g.font = '600 14px ' + D.FONT; g.textAlign = 'center'; g.fillStyle = 'rgba(255,255,255,.95)'; g.strokeStyle = 'rgba(40,20,60,.7)'; g.lineWidth = 4; g.strokeText(t('camTouch'), W * 0.72, H - 290); g.fillText(t('camTouch'), W * 0.72, H - 290); if (rot && rot.moved) { BW.S.tut.cam = 1; BW.save(); } }
  }
  function tent(g, x, y) { g.save(); g.translate(x, y); g.fillStyle = 'rgba(40,30,60,.18)'; g.beginPath(); g.ellipse(0, 4, 80, 16, 0, 0, 7); g.fill(); g.strokeStyle = OUT; g.lineWidth = 4; g.fillStyle = '#9a7ac8'; g.beginPath(); g.moveTo(-74, 0); g.lineTo(0, -100); g.lineTo(74, 0); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#5a3a7a'; g.beginPath(); g.moveTo(-20, 0); g.lineTo(0, -60); g.lineTo(20, 0); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#ff6a8a'; g.beginPath(); g.moveTo(0, -100); g.lineTo(0, -130); g.lineTo(24, -120); g.lineTo(0, -112); g.fill(); g.stroke(); g.restore(); }
  function campfire(g, x, y, time) { g.fillStyle = 'rgba(40,30,60,.2)'; g.beginPath(); g.ellipse(x, y, 40, 12, 0, 0, 7); g.fill(); g.strokeStyle = OUT; g.lineWidth = 3; g.fillStyle = '#8a5a3a'; for (var i = -1; i <= 1; i += 2) { g.save(); g.translate(x, y - 6); g.rotate(i * 0.4); D.rr(g, -30, -6, 60, 12, 5); g.fill(); g.stroke(); g.restore(); } var gg = g.createRadialGradient(x, y - 30, 4, x, y - 30, 90); gg.addColorStop(0, 'rgba(255,190,90,.45)'); gg.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = gg; g.beginPath(); g.arc(x, y - 30, 90, 0, 7); g.fill(); for (var j = 0; j < 3; j++) D.flame(g, x - 10 + j * 10, y - 18 - Math.sin(time * 9 + j) * 4, 16 - j * 2); }
  function sign(g, x, y) { g.strokeStyle = OUT; g.lineWidth = 3; g.fillStyle = '#c8905a'; D.rr(g, x - 4, y - 60, 8, 60, 3); g.fill(); g.stroke(); D.rr(g, x - 34, y - 78, 68, 34, 6); g.fill(); g.stroke(); D.outlined(g, '❄?', x, y - 61, 18, '#bfe8ff', OUT); }

  // ---------- HUD ----------
  function hud(g, time) {
    var p = me();
    // 地区名横幅
    if (banner) { var a = banner.t < 0.4 ? banner.t / 0.4 : banner.t > 2.4 ? Math.max(0, (3 - banner.t) / 0.6) : 1; g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(40,20,60,.35)'; g.fillRect(W / 2 - 260, 150, 520, 2); g.fillRect(W / 2 - 260, 206, 520, 2); D.outlined(g, banner.s, W / 2, 180, 34, '#fff', OUT); g.restore(); }
    // 委托
    var q = S().quest || 0, qs = q === 0 ? t('talkTo') : q === 1 ? t('q1', { a: S().questKills || 0, b: campTotal }) : q === 2 ? t('q1done') : '';
    if (qs) { g.font = '600 15px ' + D.FONT; var qw = Math.max(200, g.measureText(qs).width + 30); g.fillStyle = 'rgba(40,20,60,.55)'; D.rr(g, 16, 78, qw, 58, 14); g.fill(); g.fillStyle = '#ffd24a'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = '700 14px ' + D.FONT; g.fillText('◆ ' + t('questHead'), 30, 96); g.fillStyle = '#fff'; g.font = '600 15px ' + D.FONT; g.fillText(qs, 30, 118); }
    // 小地图
    if (!mini) mini = buildMini();
    var mw = 210, mh = 158, mx = W - mw - 16, my = 76; g.save(); D.rr(g, mx, my, mw, mh, 16); g.clip(); var sc = mw / (MW * 0.45); g.fillStyle = '#5f9a5a'; g.fillRect(mx, my, mw, mh);
    var vx = p.x - mw / sc / 2, vy = p.y - mh / sc / 2; g.drawImage(mini, vx / TS * 3, vy / TS * 3, mw / sc / TS * 3, mh / sc / TS * 3, mx, my, mw, mh);
    function dot(x, y, c, r, s) { var px = mx + (x - vx) * sc, py = my + (y - vy) * sc; if (s) D.star5(g, px, py, r, c); else { g.fillStyle = c; g.beginPath(); g.arc(px, py, r, 0, 7); g.fill(); g.strokeStyle = OUT; g.lineWidth = 1.5; g.stroke(); } }
    CHESTS.forEach(function (c) { if (!S().got[c.id] && !(c.hidden && !LANTERNS.every(function (l) { return S().lit[l.i]; }))) dot(c.x, c.y, '#ffb347', 5); });
    WPS.forEach(function (w) { dot(w.x, w.y, '#8fdcff', 4.5); });
    dot(NPC.x, NPC.y, '#ff9ab0', 5); if (q === 1) dot(CAMP.x, CAMP.y, '#ff4a6a', 7, true);
    C.ents.forEach(function (e) { if (e.side === 'foe' && e.alive) dot(e.x, e.y, e.elite ? '#ff4a6a' : '#c87aff', e.elite ? 4 : 2.5); });
    g.restore(); g.strokeStyle = OUT; g.lineWidth = 3; D.rr(g, mx, my, mw, mh, 16); g.stroke();
    g.save(); g.translate(mx + mw / 2, my + mh / 2); var ang = p.dir ? Math.atan2(p.dir.dy, p.dir.dx) : 0; g.rotate(ang); g.fillStyle = '#fff'; g.strokeStyle = OUT; g.lineWidth = 2; g.beginPath(); g.moveTo(9, 0); g.lineTo(-6, -6); g.lineTo(-3, 0); g.lineTo(-6, 6); g.closePath(); g.fill(); g.stroke(); g.restore();
    // 队伍（右侧）
    party.forEach(function (u, i) {
      var py = 270 + i * 56, on = u === p, x = W - 210;
      g.fillStyle = on ? 'rgba(255,243,223,.95)' : 'rgba(40,20,60,.45)'; D.rr(g, x, py - 24, 194, 48, 24); g.fill(); if (on) { g.strokeStyle = '#ffb020'; g.lineWidth = 3; g.stroke(); }
      BW.portrait(g, u.id, x + 26, py, 20, '#fff', !u.alive);
      g.font = '700 14px ' + D.FONT; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = on ? OUT : '#fff'; var nmW = g.measureText(BW.name(u.id)).width; g.fillText(BW.name(u.id), x + 52, py - 9);
      g.fillStyle = 'rgba(40,20,60,.6)'; D.rr(g, x + 52, py + 5, 104, 8, 4); g.fill(); g.fillStyle = '#6ee08a'; D.rr(g, x + 52, py + 5, 104 * Math.max(0, u.hp / u.maxHp), 8, 4); g.fill();
      g.fillStyle = u.mana >= 100 ? '#ffd24a' : '#7ab8ff'; D.rr(g, x + 52, py + 15, 104 * u.mana / 100, 4, 2); g.fill();
      g.fillStyle = '#ffd24a'; D.rr(g, x + 164, py - 13, 24, 26, 7); g.fill(); g.strokeStyle = OUT; g.lineWidth = 2.5; g.stroke(); g.fillStyle = OUT; g.textAlign = 'center'; g.fillText(String(i + 1), x + 176, py);
      for (var s = 0; s < u.star; s++) D.star5(g, x + 60 + nmW + s * 12, py - 10, 5.5, '#ffd24a');
    });
    // 底部：当前布兜兜的血和能量
    var bw = 380, bx = W / 2 - bw / 2, byy = H - 64;
    g.font = '700 16px ' + D.FONT; g.textAlign = 'center'; D.outlined(g, BW.name(p.id) + '  ' + Math.ceil(p.hp) + '/' + p.maxHp, W / 2, byy - 14, 16, '#fff', OUT);
    g.fillStyle = 'rgba(40,20,60,.7)'; D.rr(g, bx - 3, byy - 3, bw + 6, 20, 10); g.fill(); g.fillStyle = '#6ee08a'; D.rr(g, bx, byy, bw * Math.max(0, p.hp / p.maxHp), 14, 7); g.fill();
    if (p.st.shield && p.st.shield.v > 0) { g.fillStyle = 'rgba(210,240,255,.9)'; D.rr(g, bx, byy, Math.min(bw, bw * p.st.shield.v / p.maxHp), 6, 3); g.fill(); }
    g.fillStyle = 'rgba(40,20,60,.7)'; D.rr(g, bx - 3, byy + 20, bw + 6, 14, 7); g.fill(); g.fillStyle = p.mana >= 100 ? '#ffd24a' : '#7ab8ff'; D.rr(g, bx, byy + 22, bw * p.mana / 100, 10, 5); g.fill();
    p.d.skills.forEach(function (sk) { var x = bx + bw * sk.cost / 100; g.fillStyle = p.mana >= sk.cost ? '#fff' : 'rgba(255,255,255,.45)'; g.fillRect(x - 1.5, byy + 19, 3, 16); });
    // 精英 Boss 血条
    var el = C.ents.filter(function (e) { return e.elite && e.alive && BW.dist(e.x, e.y, p.x, p.y) < 600; })[0];
    if (el) { var ew = 460, exx = W / 2 - ew / 2; g.fillStyle = 'rgba(40,20,60,.85)'; D.rr(g, exx - 5, 92, ew + 10, 30, 15); g.fill(); g.fillStyle = '#ff7a5a'; D.rr(g, exx, 97, ew * el.hp / el.maxHp, 20, 10); g.fill(); D.outlined(g, t('elite') + ' · ' + BW.name(el.id), W / 2, 107, 15, '#fff', OUT); }
    // 按钮
    btns().forEach(function (b) {
      var label = '', key = '', ready = true, frac = 1, col = '#fff3df';
      if (b.id === 'atk') { label = BW.tx(p.d.basic.name); key = 'J'; col = '#ffe08a'; }
      else if (b.id[0] === 's') { var sk = p.d.skills[+b.id[1]]; label = BW.tx(sk.name); key = 'ERQ'[+b.id[1]]; ready = p.mana >= sk.cost; frac = Math.min(1, p.mana / sk.cost); col = ready ? BW.ELEM_COLOR[p.el] : '#c8c0d4'; }
      else if (b.id === 'dodge') { label = t('dodge'); key = '␣'; ready = stamina >= 22; frac = stamina / 100; col = '#bfe8ff'; }
      else if (b.id === 'act') { label = b.lab; key = 'F'; col = '#ffd24a'; }
      g.save(); if (ready && b.id[0] === 's') { g.fillStyle = 'rgba(255,240,160,' + (0.25 + 0.2 * Math.sin(time * 6)) + ')'; g.beginPath(); g.arc(b.x, b.y, b.r + 10, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(40,20,60,.55)'; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill();
      g.fillStyle = col; g.beginPath(); g.moveTo(b.x, b.y); g.arc(b.x, b.y, b.r - 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac); g.closePath(); g.fill();
      g.lineWidth = 3.5; g.strokeStyle = OUT; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.stroke(); g.restore();
      var fs = b.r > 50 ? 15 : 12, maxW = b.r * 2 - 12, ly = b.y + (b.id[0] === 's' ? -4 : 0); g.font = '700 ' + fs + 'px ' + D.FONT;
      if (g.measureText(label).width > maxW) { var ws = label.split(/[\s-]+/); if (ws.length > 1) { var half = Math.ceil(ws.length / 2), l1 = ws.slice(0, half).join(' '), l2 = ws.slice(half).join(' '), fs2 = fs - 1; g.font = '700 ' + fs2 + 'px ' + D.FONT; while (fs2 > 8 && Math.max(g.measureText(l1).width, g.measureText(l2).width) > maxW) { fs2--; g.font = '700 ' + fs2 + 'px ' + D.FONT; } D.outlined(g, l1, b.x, ly - fs2 * 0.55, fs2, '#fff', OUT); D.outlined(g, l2, b.x, ly + fs2 * 0.55, fs2, '#fff', OUT); } else { var fs3 = fs; while (fs3 > 8 && g.measureText(label).width > maxW) { fs3--; g.font = '700 ' + fs3 + 'px ' + D.FONT; } D.outlined(g, label, b.x, ly, fs3, '#fff', OUT); } }
      else D.outlined(g, label, b.x, ly, fs, '#fff', OUT);
      if (b.id[0] === 's') D.outlined(g, p.d.skills[+b.id[1]].cost + '', b.x, b.y + 22, 12, '#7ab8ff', OUT);
      g.fillStyle = '#fff'; g.strokeStyle = OUT; g.lineWidth = 2.5; D.rr(g, b.x + b.r * 0.55, b.y - b.r - 2, 22, 20, 6); g.fill(); g.stroke(); g.fillStyle = OUT; g.font = '700 13px ' + D.FONT; g.textAlign = 'center'; g.fillText(key, b.x + b.r * 0.55 + 11, b.y - b.r + 8);
    });
    // 摇杆
    if (joy) { g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.arc(joy.ox, joy.oy, 64, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 3; g.stroke(); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(joy.x, joy.y, 28, 0, 7); g.fill(); }
    else if (BW.lastPointer !== 'touch') { g.font = '600 13px ' + D.FONT; g.fillStyle = 'rgba(255,255,255,.95)'; g.textAlign = 'left'; g.strokeStyle = 'rgba(40,20,60,.7)'; g.lineWidth = 4; g.strokeText(t('keys'), 18, H - 18); g.fillText(t('keys'), 18, H - 18); }
  }
  function S_lang() { return BW.S.lang; }
})();
