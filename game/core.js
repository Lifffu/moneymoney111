/* 布兜兜自走棋：游戏核心（规则 + 战斗模拟）
 * 前端（电脑版 exe、手机 App）和游戏服务器用的是同一份文件，保证两边算出来一模一样：
 *   - 只用加减乘除、取整、开方（各种 JS 引擎结果完全相同），不用 sin/pow 之类
 *   - 随机数用固定种子（mulberry32），同样的种子 + 同样的操作 = 同样的一局
 * 一局 = 种子 + 玩家操作列表（买、卖、摆、刷新、升级、装备、开打……），服务器重放一遍就能验证成绩。
 */
(function (root) {
  'use strict';

  // ---------- 随机数（可重放） ----------
  function rng(seed) {
    var s = seed >>> 0;
    var f = function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    f.state = function () { return s; };
    return f;
  }
  function powi(b, n) { var r = 1; for (var i = 0; i < n; i++) r *= b; return r; }   // 整数次方，不用 Math.pow
  function r2(x) { return Math.round(x * 100) / 100; }

  // ---------- 布兜兜（17 只） ----------
  // cost 费用 · hp 血 · atk 攻击 · as 每秒攻击次数 · rng 射程（格） · arm 护甲 · mana 放技能要的能量 · ab 技能
  var UNITS = {
    duck:         { cost: 1, tr: ['splash', 'snack'], hp: 500, atk: 40, as: .75, rng: 3, arm: 15, mana: 60, ab: 'heal' },
    piggy:        { cost: 1, tr: ['farm', 'snack'],   hp: 650, atk: 45, as: .6,  rng: 1, arm: 30, mana: 70, ab: 'shield' },
    bunny:        { cost: 1, tr: ['forest', 'snack'], hp: 550, atk: 48, as: .7,  rng: 1, arm: 20, mana: 60, ab: 'heal' },
    dog:          { cost: 1, tr: ['woof', 'sing'],    hp: 600, atk: 52, as: .7,  rng: 1, arm: 25, mana: 50, ab: 'rally' },
    otter:        { cost: 1, tr: ['splash', 'sing'],  hp: 480, atk: 50, as: .7,  rng: 2, arm: 15, mana: 60, ab: 'smash' },
    teddy:        { cost: 2, tr: ['bear', 'guard'],   hp: 800, atk: 50, as: .6,  rng: 1, arm: 40, mana: 80, ab: 'shield' },
    monkey:       { cost: 2, tr: ['forest', 'prank'], hp: 620, atk: 60, as: .8,  rng: 1, arm: 20, mana: 60, ab: 'smash' },
    siamese:      { cost: 2, tr: ['meow', 'prank'],   hp: 580, atk: 64, as: .8,  rng: 1, arm: 20, mana: 50, ab: 'pounce' },
    penguin:      { cost: 2, tr: ['splash', 'sing'],  hp: 560, atk: 55, as: .7,  rng: 3, arm: 15, mana: 70, ab: 'burst' },
    fox:          { cost: 3, tr: ['forest', 'prank'], hp: 760, atk: 78, as: .85, rng: 1, arm: 25, mana: 60, ab: 'pounce' },
    husky:        { cost: 3, tr: ['woof', 'guard'],   hp: 950, atk: 66, as: .7,  rng: 1, arm: 40, mana: 80, ab: 'stun' },
    redpanda:     { cost: 3, tr: ['bear', 'sing'],    hp: 700, atk: 62, as: .75, rng: 2, arm: 25, mana: 70, ab: 'burst' },
    panda:        { cost: 4, tr: ['bear', 'guard'],   hp: 1200, atk: 72, as: .65, rng: 1, arm: 50, mana: 90, ab: 'quake' },
    elephant:     { cost: 4, tr: ['farm', 'guard'],   hp: 1250, atk: 68, as: .6,  rng: 1, arm: 55, mana: 100, ab: 'blanket' },
    secret_sheep: { cost: 5, tr: ['farm', 'dream'],   hp: 950, atk: 70, as: .75, rng: 3, arm: 30, mana: 100, ab: 'lullaby' },
    secret_cat:   { cost: 5, tr: ['meow', 'dream'],   hp: 900, atk: 85, as: .8,  rng: 3, arm: 30, mana: 90, ab: 'storm' },
    secret_bunny: { cost: 5, tr: ['forest', 'dream'], hp: 920, atk: 75, as: .8,  rng: 3, arm: 30, mana: 90, ab: 'bloom' }
  };
  var IDS = Object.keys(UNITS);
  var NAMES = {"dog":{"zh":"白松露","en":"White Truffle","fr":"Truffe Blanche"},"panda":{"zh":"芝麻","en":"Sesame","fr":"Sésame"},"siamese":{"zh":"摩卡","en":"Mocha","fr":"Moka"},"husky":{"zh":"伯爵灰","en":"Earl Grey","fr":"Earl Grey"},"otter":{"zh":"拿铁","en":"Latte","fr":"Latté"},"fox":{"zh":"枫糖","en":"Maple","fr":"Érable"},"penguin":{"zh":"浓缩","en":"Espresso","fr":"Espresso"},"teddy":{"zh":"可可","en":"Cocoa","fr":"Cacao"},"redpanda":{"zh":"肉桂","en":"Cinnamon","fr":"Cannelle"},"elephant":{"zh":"蓝莓","en":"Blueberry","fr":"Bleuet"},"piggy":{"zh":"草莓","en":"Strawberry","fr":"Fraise"},"duck":{"zh":"柠檬","en":"Lemon","fr":"Citron"},"bunny":{"zh":"蜜桃","en":"Peach","fr":"Pêche"},"monkey":{"zh":"焦糖","en":"Caramel","fr":"Caramel"},"secret_sheep":{"zh":"棉花糖","en":"Marshmallow","fr":"Guimauve"},"secret_cat":{"zh":"提拉米苏","en":"Tiramisu","fr":"Tiramisu"},"secret_bunny":{"zh":"玫瑰","en":"Rose","fr":"Rose"}};

  // ---------- 羁绊 ----------
  // 种族：喵喵 / 汪汪 / 熊熊 / 水边 / 森林 / 田园；性格：守护 / 贪吃 / 调皮 / 元气 / 梦幻（隐藏款）
  var TRAITS = {
    meow:   { at: [2],    kind: 'race' },
    woof:   { at: [2],    kind: 'race' },
    bear:   { at: [2, 3], kind: 'race' },
    splash: { at: [2, 3], kind: 'race' },
    forest: { at: [2, 4], kind: 'race' },
    farm:   { at: [2, 3], kind: 'race' },
    guard:  { at: [2, 4], kind: 'role' },
    snack:  { at: [2, 3], kind: 'role' },
    prank:  { at: [2, 3], kind: 'role' },
    sing:   { at: [2, 4], kind: 'role' },
    dream:  { at: [1, 3], kind: 'role' }
  };
  var HELMETS = ['meow', 'woof', 'bear', 'splash', 'forest', 'farm', 'guard', 'snack', 'prank', 'sing'];   // 转职头盔：戴上多一个羁绊（梦幻没有头盔）

  // ---------- 物品 ----------
  var ITEMS = {
    cotton: { atk: 15 },              // 棉花棒：攻击
    pillow: { hp: 220 },              // 软软枕头：血
    bell:   { as: .2 },               // 小铃铛：攻速 +20%
    star:   { mana0: 25, ap: .25 },   // 魔法星星：开场能量 + 技能更强
    blanket:{ arm: 25 },              // 小毛毯：护甲
    peace:  { use: 'peace' }          // 和好饼干：给闹别扭的那只吃，这一局不再闹别扭
  };
  HELMETS.forEach(function (t) { ITEMS['helm_' + t] = { trait: t }; });
  var BASIC = ['cotton', 'pillow', 'bell', 'star', 'blanket'];

  // ---------- 经济 / 等级 / 商店 ----------
  var XP_NEED = [0, 2, 2, 6, 10, 20, 36, 56, 80];   // XP_NEED[lv] = 从 lv 升到 lv+1 要的经验（lv 1..8）
  var ODDS = [null, [100, 0, 0, 0, 0], [100, 0, 0, 0, 0], [75, 25, 0, 0, 0], [55, 30, 15, 0, 0], [45, 33, 20, 2, 0], [30, 40, 25, 5, 0], [19, 30, 35, 15, 1], [18, 25, 32, 22, 3], [10, 20, 25, 35, 10]];
  var BY_COST = [null, [], [], [], [], []];
  IDS.forEach(function (id) { BY_COST[UNITS[id].cost].push(id); });
  var ROWS = 4, COLS = 8, MY_COLS = 4;   // 横版战场：4 条纵深 × 8 列；左边 4 列是自己（第 3 列最靠前），右边 4 列是敌人
  var BENCH = 9, SHOP = 5, MAX_ITEMS = 3, START_HP = 100;

  // ---------- 海克斯转转机：3×3，8 条线。连出银 / 金 / 彩色海克斯，就从那一档里挑一个整局生效的海克斯强化 ----------
  var SYMS = ['coin', 'gift', 'silver', 'gold', 'prism', 'wild'], SYM_W = [30, 24, 18, 10, 4, 8];
  var LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  // t = 档位（1 银 2 金 3 彩）；其余是效果：战斗里全队生效的加成，now 是选了立刻到手的东西
  var HEX = {
    claws:    { t: 1, atk: .1 },
    stuffing: { t: 1, hp: .15 },
    jingle:   { t: 1, as: .1 },
    bubble:   { t: 1, shield: 120 },
    pocket:   { t: 1, now: { gold: 10 } },
    giftbag:  { t: 1, now: { item: 1 } },
    thread:   { t: 1, arm: 20 },
    spark:    { t: 1, mana0: 20 },
    moonblade:{ t: 2, atk: .18, crit: .1 },
    castle:   { t: 2, hp: .3 },
    piggy:    { t: 2, income: 3 },
    hands:    { t: 2, friend: true },
    makeup:   { t: 2, nosulk: true, as: .06 },
    jobbox:   { t: 2, now: { helm: 1, item: 1 } },
    feather:  { t: 2, dodge: .15 },
    sweets:   { t: 2, regen: .02 },
    frenzy:   { t: 3, atk: .3, as: .2 },
    immortal: { t: 3, hp: .45, shield: 250 },
    vault:    { t: 3, income: 4, now: { gold: 20 } },
    meteor:   { t: 3, crit: .25, exec: .25 },
    growup:   { t: 3, now: { xp: 24 } },
    lullaby:  { t: 3, onKill: .3, regen: .03 },
    starfall: { t: 3, mana0: 50, as: .15 }
  };
  var HEX_IDS = Object.keys(HEX);
  function spinCost(run) { return 5 + run.spins * 3; }   // 5、8、11……每波重新算
  function pickSym(R, noWild) {
    var tot = 0, i; for (i = 0; i < SYMS.length; i++) if (!(noWild && SYMS[i] === 'wild')) tot += SYM_W[i];
    var x = R() * tot;
    for (i = 0; i < SYMS.length; i++) { if (noWild && SYMS[i] === 'wild') continue; if (x < SYM_W[i]) return SYMS[i]; x -= SYM_W[i]; }
    return SYMS[0];
  }
  function lineSym(g, L) {   // 这条线连成了什么（没连成返回 null）
    var a = g[L[0]], b = g[L[1]], c = g[L[2]], k = null;
    [a, b, c].forEach(function (x) { if (x !== 'wild') k = k || x; });
    if (!k) return 'wild';
    return [a, b, c].every(function (x) { return x === 'wild' || x === k; }) ? k : null;
  }
  var TIER_OF = { silver: 1, gold: 2, prism: 3, wild: 2 };
  function hexOffer(run, tier) {
    var pool = HEX_IDS.filter(function (a) { return HEX[a].t === tier && run.augs.indexOf(a) < 0; }), offer = [];
    if (pool.length < 3) pool = pool.concat(HEX_IDS.filter(function (a) { return HEX[a].t !== tier && run.augs.indexOf(a) < 0 && pool.indexOf(a) < 0; }));
    while (pool.length && offer.length < 3) offer.push(pool.splice(Math.floor(run.R() * pool.length), 1)[0]);
    if (!offer.length) return false;
    run.augOffer = offer; run.augTier = tier; run.augRr = 1; return true;
  }
  function spin(run) {
    if (run.augOffer) return false;   // 先挑完上一次的海克斯
    var cost = spinCost(run); if (run.gold < cost) return false;
    run.gold -= cost; run.spins++;
    var R = run.R, g = [];
    for (var i = 0; i < 9; i++) g.push(pickSym(R));
    var hits = [];
    LINES.forEach(function (L, li) { var k = lineSym(g, L); if (k) hits.push({ line: li, sym: k }); });
    if (!hits.length && run.pity >= 2) {   // 连着 3 次没出线：保底出一条
      var li = Math.floor(R() * LINES.length), k = pickSym(R, true);
      LINES[li].forEach(function (x) { g[x] = k; });
      hits = []; LINES.forEach(function (L, j) { var kk = lineSym(g, L); if (kk) hits.push({ line: j, sym: kk }); });
    }
    run.pity = hits.length ? 0 : run.pity + 1;
    var got = [], best = 0;
    hits.forEach(function (h) { if (TIER_OF[h.sym] > best) best = TIER_OF[h.sym]; });
    var used = false;
    hits.forEach(function (h) {
      if (h.sym === 'coin') { run.gold += 6; got.push(['coin', 6]); }
      else if (h.sym === 'gift') { var it = R() < .3 ? 'helm_' + HELMETS[Math.floor(R() * HELMETS.length)] : BASIC[Math.floor(R() * BASIC.length)]; run.items.push(it); got.push(['item', it]); }
      else if (!used && TIER_OF[h.sym] === best) { used = true; if (hexOffer(run, best)) got.push(['hex', best]); else { run.gold += 8; got.push(['coin', 8]); } }
      else { run.gold += 4; got.push(['coin', 4]); }   // 同一转里多出来的海克斯线换成金币
    });
    run.slot = { g: g, hits: hits, got: got };
    return true;
  }
  function augSum(run, key) { var n = 0; (run.augs || []).forEach(function (a) { var x = HEX[a] && HEX[a][key]; if (typeof x === 'number') n += x; }); return n; }
  function hasAug(run, flag) { return (run.augs || []).some(function (a) { return HEX[a] && HEX[a][flag]; }); }

  // ---------- 关系（好朋友 / 合不来），由外面传进来，默认用 pet-traits.js ----------
  var relBase = function (a, b) { var T = root.BDD_TRAITS; return T && T.rel ? T.rel(a, b) : 0; };

  // ================= 一局（无限闯关） =================
  function newRun(seed, opts) {
    opts = opts || {};
    var R = rng(seed);
    var run = { v: 1, seed: seed >>> 0, wave: 1, hp: START_HP, gold: 3, level: 1, xp: 0, streak: 0, best: 0, over: false,
                bench: [], board: [], items: [], shop: [], uid: 1, peace: {}, madeUp: (opts.madeUp || []).slice(), log: [], R: R, lastResult: null,
                spins: 0, slot: null, pity: 0, augs: [], augOffer: null, augTier: 0, augRr: 0 };
    for (var i = 0; i < BENCH; i++) run.bench.push(null);
    // 开局送一只 1 费的，直接放在场上
    var first = mk(run, BY_COST[1][Math.floor(R() * BY_COST[1].length)], 1);
    first.r = 1; first.c = 2; run.board.push(first);
    rollShop(run);
    return run;
  }
  function mk(run, id, star) { return { uid: run.uid++, id: id, star: star || 1, items: [] }; }
  function slots(run) { return run.level; }
  function rollShop(run) {
    var o = ODDS[run.level], R = run.R; run.shop = [];
    for (var i = 0; i < SHOP; i++) {
      var x = R() * 100, acc = 0, cost = 1;
      for (var c = 1; c <= 5; c++) { acc += o[c - 1]; if (x < acc) { cost = c; break; } }
      var list = BY_COST[cost]; run.shop.push(list[Math.floor(R() * list.length)]);
    }
  }
  function sellValue(u) { var c = UNITS[u.id].cost; return u.star === 1 ? c : u.star === 2 ? c * 3 - 1 : c * 9 - 1; }
  function allUnits(run) { return run.board.concat(run.bench.filter(Boolean)); }
  function findUnit(run, uid) {
    for (var i = 0; i < run.board.length; i++) if (run.board[i].uid === uid) return { where: 'board', i: i, u: run.board[i] };
    for (var j = 0; j < run.bench.length; j++) if (run.bench[j] && run.bench[j].uid === uid) return { where: 'bench', i: j, u: run.bench[j] };
    return null;
  }
  // 三只一样的合成高一星（场上那只的位置优先）
  function merge(run) {
    var changed = true;
    while (changed) {
      changed = false;
      for (var s = 1; s <= 2 && !changed; s++) for (var k = 0; k < IDS.length && !changed; k++) {
        var id = IDS[k], same = allUnits(run).filter(function (u) { return u.id === id && u.star === s; });
        if (same.length < 3) continue;
        same.sort(function (a, b) { var ab = findUnit(run, a.uid).where === 'board' ? 0 : 1, bb = findUnit(run, b.uid).where === 'board' ? 0 : 1; return ab - bb || a.uid - b.uid; });
        var keep = same[0], items = [];
        same.slice(0, 3).forEach(function (u) { items = items.concat(u.items); });
        same.slice(1, 3).forEach(function (u) { removeUnit(run, u.uid); });
        keep.star = s + 1; keep.items = items.slice(0, MAX_ITEMS);
        items.slice(MAX_ITEMS).forEach(function (it) { run.items.push(it); });
        changed = true;
      }
    }
  }
  function removeUnit(run, uid) {
    var f = findUnit(run, uid); if (!f) return null;
    if (f.where === 'board') run.board.splice(f.i, 1); else run.bench[f.i] = null;
    return f.u;
  }
  function cellFree(run, r, c, except) { return !run.board.some(function (u) { return u.r === r && u.c === c && u.uid !== except; }); }

  // ---------- 玩家操作（每一步都记进 log，服务器按 log 重放） ----------
  var ACT = {
    buy: function (run, i) {
      var id = run.shop[i]; if (!id) return false;
      var cost = UNITS[id].cost; if (run.gold < cost) return false;
      var slot = run.bench.indexOf(null);
      // 板凳满了：只有买了能直接合成才行
      if (slot < 0) { var n = allUnits(run).filter(function (u) { return u.id === id && u.star === 1; }).length; if (n < 2) return false; }
      run.gold -= cost; run.shop[i] = null;
      var u = mk(run, id, 1);
      if (slot >= 0) { run.bench[slot] = u; merge(run); }
      else { run.bench.push(u); merge(run); run.bench = run.bench.slice(0, BENCH); }   // 临时多一格，新买的会被合成掉
      return true;
    },
    sell: function (run, uid) {
      var u = removeUnit(run, uid); if (!u) return false;
      run.gold += sellValue(u); u.items.forEach(function (it) { run.items.push(it); });
      return true;
    },
    // 摆位置：to = { r, c } 放到场上（自己那半边），或 { bench: i } 放回板凳；目标格有人就互换
    move: function (run, uid, to) {
      var f = findUnit(run, uid); if (!f) return false;
      if (to.bench != null) {
        var bi = to.bench | 0; if (bi < 0 || bi >= BENCH) return false;
        var other = run.bench[bi];
        if (f.where === 'bench') { run.bench[f.i] = other; run.bench[bi] = f.u; return true; }
        // 场上 → 板凳
        run.board.splice(f.i, 1); var r0 = f.u.r, c0 = f.u.c; delete f.u.r; delete f.u.c; run.bench[bi] = f.u;
        if (other) { other.r = r0; other.c = c0; run.board.push(other); }
        return true;
      }
      var r = to.r | 0, c = to.c | 0;
      if (r < 0 || r >= ROWS || c < 0 || c >= MY_COLS) return false;
      var occ = run.board.filter(function (u) { return u.r === r && u.c === c && u.uid !== uid; })[0];
      if (f.where === 'board') {
        if (occ) { occ.r = f.u.r; occ.c = f.u.c; }
        f.u.r = r; f.u.c = c; return true;
      }
      // 板凳 → 场上
      if (occ) { run.board.splice(run.board.indexOf(occ), 1); delete occ.r; delete occ.c; run.bench[f.i] = occ; }
      else { if (run.board.length >= slots(run)) return false; run.bench[f.i] = null; }
      f.u.r = r; f.u.c = c; run.board.push(f.u); return true;
    },
    spin: function (run) { return spin(run); },
    aug: function (run, i) {
      if (!run.augOffer || !run.augOffer[i]) return false;
      var id = run.augOffer[i], h = HEX[id], now = h.now || {}, R = run.R;
      run.augs.push(id); run.augOffer = null; run.augTier = 0; run.augRr = 0;
      if (now.gold) run.gold += now.gold;
      if (now.xp) addXp(run, now.xp);
      for (var k = 0; k < (now.item || 0); k++) run.items.push(BASIC[Math.floor(R() * BASIC.length)]);
      for (k = 0; k < (now.helm || 0); k++) run.items.push('helm_' + HELMETS[Math.floor(R() * HELMETS.length)]);
      return true;
    },
    augrr: function (run) { if (!run.augOffer || !run.augRr) return false; var tier = run.augTier || 1, old = run.augOffer; run.augOffer = null; run.augs = run.augs.concat(old); var ok = hexOffer(run, tier); run.augs = run.augs.slice(0, run.augs.length - old.length); if (!ok) run.augOffer = old; run.augRr = 0; return true; },
    reroll: function (run) { if (run.gold < 2) return false; run.gold -= 2; rollShop(run); return true; },
    xp: function (run) { if (run.gold < 4 || run.level >= 9) return false; run.gold -= 4; addXp(run, 4); return true; },
    equip: function (run, itemIdx, uid) {
      var it = run.items[itemIdx], f = findUnit(run, uid); if (!it || !f) return false;
      if (it === 'peace') {   // 和好饼干：这只和场上所有合不来的，这一局都和好
        var any = false;
        run.board.forEach(function (o) { if (o.uid !== uid && relBase(f.u.id, o.id) < 0) { run.peace[pairKey(f.u.id, o.id)] = 1; any = true; } });
        if (!any) return false;
        run.items.splice(itemIdx, 1); return true;
      }
      if (f.u.items.length >= MAX_ITEMS) return false;
      if (ITEMS[it].trait && (unitTraits(f.u).indexOf(ITEMS[it].trait) > -1 || f.u.items.some(function (x) { return ITEMS[x].trait; }))) return false;   // 一只最多戴一个头盔，已经有的羁绊不能再戴
      run.items.splice(itemIdx, 1); f.u.items.push(it); return true;
    }
  };
  function addXp(run, n) {
    run.xp += n;
    while (run.level < 9 && run.xp >= XP_NEED[run.level]) { run.xp -= XP_NEED[run.level]; run.level++; }
    if (run.level >= 9) run.xp = 0;
  }
  // 对外：执行一个操作并记下来
  function act(run, name, a, b) {
    if (run.over || !ACT[name]) return false;
    var ok = ACT[name](run, a, b);
    if (ok) run.log.push([run.wave, name, a === undefined ? null : a, b === undefined ? null : b]);
    return ok;
  }
  function pairKey(a, b) { return a < b ? a + '|' + b : b + '|' + a; }
  function unitTraits(u) {
    var t = UNITS[u.id].tr.slice();
    u.items.forEach(function (it) { var x = ITEMS[it] && ITEMS[it].trait; if (x && t.indexOf(x) < 0) t.push(x); });
    return t;
  }
  // 场上激活了哪些羁绊（同一种布兜兜只算一次）
  function activeTraits(units) {
    var cnt = {}, seen = {};
    units.forEach(function (u) {
      unitTraits(u).forEach(function (t) { var k = t + ':' + u.id; if (seen[k]) return; seen[k] = 1; cnt[t] = (cnt[t] || 0) + 1; });
    });
    var out = {};
    Object.keys(cnt).forEach(function (t) { var lv = 0; TRAITS[t].at.forEach(function (n, i) { if (cnt[t] >= n) lv = i + 1; }); out[t] = { n: cnt[t], lv: lv, next: TRAITS[t].at[Math.min(lv, TRAITS[t].at.length - 1)] }; });
    return out;
  }
  // 好朋友 / 闹别扭（合不来，又没和好）
  function relations(run, units) {
    var friends = [], sulks = [];
    for (var i = 0; i < units.length; i++) for (var j = i + 1; j < units.length; j++) {
      var a = units[i].id, b = units[j].id; if (a === b) continue;
      var k = pairKey(a, b), r = relBase(a, b);
      if (r > 0 && !friends.some(function (p) { return p.k === k; })) friends.push({ k: k, a: a, b: b });
      if (r < 0 && !run.peace[k] && run.madeUp.indexOf(k) < 0 && !hasAug(run, 'nosulk') && !sulks.some(function (p) { return p.k === k; })) sulks.push({ k: k, a: a, b: b });
      if (r < 0 && (run.peace[k] || run.madeUp.indexOf(k) > -1) && !friends.some(function (p) { return p.k === k; })) friends.push({ k: k, a: a, b: b, madeUp: true });   // 和好了的也算好朋友
    }
    return { friends: friends, sulks: sulks };
  }

  // ================= 战斗模拟 =================
  var DT = .05, MAX_T = 600;   // 每步 0.05 秒，最多 30 秒
  function starMul(s) { return s === 1 ? 1 : s === 2 ? 1.8 : 3.24; }
  function buildFighter(u, side, r, c, bonus) {
    var d = UNITS[u.id], m = starMul(u.star);
    var f = { uid: u.uid, id: u.id, star: u.star, side: side, r: r, c: c, hpMax: d.hp * m, atk: d.atk * m, as: d.as, rng: d.rng, arm: d.arm, manaMax: d.mana, mana: 0,
              ab: d.ab, ap: 1, crit: .1, dodge: 0, shield: 0, splash: 0, regen: 0, burn: 0, exec: 0, manaGain: 1, onKillHeal: 0, stun: 0, atkT: 0, movT: 0, tgt: null, alive: true, sulk: false, friend: false, traits: unitTraits(u), items: u.items.slice() };
    u.items.forEach(function (it) { var x = ITEMS[it]; if (!x) return; if (x.atk) f.atk += x.atk * m; if (x.hp) f.hpMax += x.hp; if (x.as) f.as *= 1 + x.as; if (x.arm) f.arm += x.arm; if (x.mana0) f.mana += x.mana0; if (x.ap) f.ap += x.ap; });
    return f;
  }
  function applyTraits(fs, act) {
    var lv = function (t) { return act[t] ? act[t].lv : 0; };
    fs.forEach(function (f) {
      var has = function (t) { return f.traits.indexOf(t) > -1; };
      if (lv('meow') && has('meow')) f.crit += .3;
      if (lv('woof') && has('woof')) { f.as *= 1.3; f.onKillHeal = .2; }
      if (lv('bear') && has('bear')) f.shield += lv('bear') === 1 ? 200 : 450;
      if (lv('splash') && has('splash')) f.splash = lv('splash') === 1 ? .3 : .6;
      if (lv('forest') && has('forest')) f.dodge += lv('forest') === 1 ? .15 : .3;
      if (lv('farm')) f.hpMax += lv('farm') === 1 ? 80 : 200;
      if (lv('guard')) { if (has('guard')) f.arm += lv('guard') === 1 ? 30 : 70; else if (lv('guard') === 2) f.arm += 25; }
      if (lv('snack') && has('snack')) f.regen = lv('snack') === 1 ? .02 : .04;
      if (lv('prank') && has('prank')) { f.burn = lv('prank') === 1 ? 10 : 20; f.exec = lv('prank') === 1 ? .15 : .3; }
      if (lv('sing')) f.manaGain += lv('sing') === 1 ? .2 : .45;
      if (lv('dream')) { if (has('dream')) f.ap += .3; if (lv('dream') === 2) { f.ap += .25; f.hpMax += 200; } }
    });
  }
  // 噩梦团子：第 n 波
  var FOES = {
    blob:  { hp: 380, atk: 30, as: .7, rng: 1, arm: 10, mana: 0 },
    spike: { hp: 260, atk: 36, as: .7, rng: 3, arm: 5,  mana: 0 },
    big:   { hp: 850, atk: 44, as: .55, rng: 1, arm: 35, mana: 0 },
    king:  { hp: 2600, atk: 80, as: .6, rng: 1, arm: 40, mana: 100, ab: 'kingSlam' }
  };
  function waveFoes(wave) {
    var R = rng(9973 * wave + 17), list = [], boss = wave % 5 === 0;
    var n = Math.min(10, 2 + Math.floor(wave / 2)) - (boss ? 2 : 0);
    for (var i = 0; i < n; i++) { var x = R(); list.push(wave >= 6 && x < .25 ? 'big' : x < .6 ? 'blob' : 'spike'); }
    if (boss) list.push('king');
    var sc = powi(1.13, wave - 1), cells = [], out = [];
    for (var r = 0; r < ROWS; r++) for (var c = MY_COLS; c < COLS; c++) cells.push([r, c]);
    list.forEach(function (k, j) {
      var cols = k === 'spike' ? [6, 7] : k === 'king' ? [6, 7] : [4, 5], pick = null, tries = 0;   // 远程的在后排
      while (!pick && tries++ < 40) { var cc = cols[Math.floor(R() * 2)], rr = Math.floor(R() * ROWS); if (!out.some(function (o) { return o.r === rr && o.c === cc; })) pick = [rr, cc]; }
      if (!pick) pick = cells.filter(function (p) { return !out.some(function (o) { return o.r === p[0] && o.c === p[1]; }); })[0];
      var d = FOES[k];
      out.push({ uid: 900000 + j, id: 'foe_' + k, kind: k, star: 1, side: 1, r: pick[0], c: pick[1], hpMax: d.hp * sc, atk: d.atk * sc, as: d.as, rng: d.rng, arm: d.arm, manaMax: d.mana || 0, mana: 0, ab: d.ab || null, ap: 1 + (wave - 1) * .04,
                 crit: .05, dodge: 0, shield: 0, splash: 0, regen: 0, burn: 0, exec: 0, manaGain: 1, onKillHeal: 0, stun: 0, atkT: 0, movT: 0, tgt: null, alive: true, traits: [], items: [] });
    });
    return out;
  }
  function dist(a, b) { var dr = a.r - b.r, dc = a.c - b.c; dr = dr < 0 ? -dr : dr; dc = dc < 0 ? -dc : dc; return dr > dc ? dr : dc; }
  function d2(a, b) { var dr = a.r - b.r, dc = a.c - b.c; return dr * dr + dc * dc; }
  // 打一场：mine = 自己场上的布兜兜，foes = 敌人（已经算好属性）。返回结果和完整的事件表（前端照着播动画）
  function battle(run, mine, foes, seed) {
    var R = rng(seed), act = activeTraits(mine), rel = relations(run, mine);
    var fs = mine.map(function (u) { return buildFighter(u, 0, u.r, u.c); });
    applyTraits(fs, act);
    var aSum = function (k) { return augSum(run, k); };
    fs.forEach(function (f) {
      f.atk *= 1 + aSum('atk'); f.hpMax *= 1 + aSum('hp'); f.as *= 1 + aSum('as'); f.shield += aSum('shield'); f.crit += aSum('crit'); f.mana += aSum('mana0');
      f.arm += aSum('arm'); f.dodge += aSum('dodge'); f.regen += aSum('regen'); f.exec += aSum('exec'); f.onKillHeal += aSum('onKill');
    });
    var fb = hasAug(run, 'friend') ? 1.24 : 1.12;
    rel.friends.forEach(function (p) { fs.forEach(function (f) { if (f.id === p.a || f.id === p.b) { if (!f.friend) f.atk *= fb; f.friend = true; } }); });
    rel.sulks.forEach(function (p) { fs.forEach(function (f) { if (f.id === p.a || f.id === p.b) { if (!f.sulk) f.as *= .75; f.sulk = true; } }); });
    fs.forEach(function (f) { f.hp = f.hpMax; });
    foes.forEach(function (f) { f.hp = f.hpMax; });
    var all = fs.concat(foes).sort(function (a, b) { return a.uid - b.uid; });
    var ev = [], tick = 0;
    var start = all.map(function (f) { return { uid: f.uid, id: f.id, side: f.side, r: f.r, c: f.c, hp: r2(f.hpMax), star: f.star, shield: f.shield, sulk: !!f.sulk, friend: !!f.friend, items: f.items }; });
    function occupied(r, c) { for (var i = 0; i < all.length; i++) if (all[i].alive && all[i].r === r && all[i].c === c) return true; return false; }
    function enemies(f) { return all.filter(function (o) { return o.alive && o.side !== f.side; }); }
    function allies(f) { return all.filter(function (o) { return o.alive && o.side === f.side; }); }
    function nearest(f, list) { var best = null, bd = 1e9; list.forEach(function (o) { var d = d2(f, o); if (d < bd) { bd = d; best = o; } }); return best; }
    function hurt(src, dst, amount, isAb) {
      if (!dst.alive) return 0;
      if (!isAb && dst.dodge && R() < dst.dodge) { ev.push([tick, 'dodge', dst.uid]); return 0; }
      var dmg = amount * 100 / (100 + (dst.arm > 0 ? dst.arm : 0));
      if (src.exec && dst.hp < dst.hpMax * .5) dmg *= 1 + src.exec;
      dmg = r2(dmg);
      if (dst.shield > 0) { var s = dst.shield < dmg ? dst.shield : dmg; dst.shield = r2(dst.shield - s); dmg = r2(dmg - s); }
      dst.hp = r2(dst.hp - dmg);
      ev.push([tick, 'hit', dst.uid, dmg, src.uid, dst.shield]);   // 每一下伤害（前端照着扣血条、飘数字）
      if (dst.manaMax) dst.mana += 3;
      if (dst.hp <= 0) { dst.alive = false; ev.push([tick, 'die', dst.uid]); if (src.onKillHeal) heal(src, src.hpMax * src.onKillHeal); }
      return dmg;
    }
    function heal(f, amt) { if (!f.alive) return; var before = f.hp; f.hp = r2(Math.min(f.hpMax, f.hp + amt)); if (f.hp > before) ev.push([tick, 'heal', f.uid, r2(f.hp - before)]); }
    function cast(f) {
      var t = f.tgt && f.tgt.alive ? f.tgt : nearest(f, enemies(f)), ap = f.ap * starMul(f.star), list;
      ev.push([tick, 'cast', f.uid, f.ab, t ? t.uid : 0]);
      switch (f.ab) {
        case 'heal': list = allies(f).sort(function (a, b) { return a.hp / a.hpMax - b.hp / b.hpMax || a.uid - b.uid; }); if (list[0]) heal(list[0], 180 * ap); break;
        case 'shield': f.shield = r2(f.shield + 220 * ap); ev.push([tick, 'shield', f.uid, f.shield]); break;
        case 'rally': allies(f).forEach(function (o) { if (dist(o, f) <= 2) { o.as *= 1.15; } }); ev.push([tick, 'buff', f.uid]); break;
        case 'smash': if (t) hurt(f, t, 200 * ap, true); break;
        case 'pounce': list = enemies(f).sort(function (a, b) { return a.hp - b.hp || a.uid - b.uid; }); if (list[0]) { f.tgt = list[0]; hurt(f, list[0], 230 * ap, true); } break;
        case 'burst': if (t) enemies(f).forEach(function (o) { if (dist(o, t) <= 1) hurt(f, o, 130 * ap, true); }); break;
        case 'stun': if (t) { hurt(f, t, 120 * ap, true); t.stun = 1.5; ev.push([tick, 'stun', t.uid, 1.5]); } break;
        case 'quake': enemies(f).forEach(function (o) { if (dist(o, f) <= 2) { hurt(f, o, 110 * ap, true); o.stun = 1; ev.push([tick, 'stun', o.uid, 1]); } }); break;
        case 'blanket': allies(f).forEach(function (o) { o.shield = r2(o.shield + 120 * ap); ev.push([tick, 'shield', o.uid, o.shield]); }); break;
        case 'lullaby': enemies(f).forEach(function (o) { o.stun = 1.5; ev.push([tick, 'stun', o.uid, 1.5]); }); allies(f).forEach(function (o) { heal(o, 80 * ap); }); break;
        case 'storm': enemies(f).forEach(function (o) { hurt(f, o, 110 * ap, true); }); break;
        case 'bloom': allies(f).forEach(function (o) { heal(o, 120 * ap); }); if (t) hurt(f, t, 180 * ap, true); break;
        case 'kingSlam': enemies(f).forEach(function (o) { if (dist(o, f) <= 2) hurt(f, o, 90 * ap, true); }); break;
      }
    }
    var regenT = 0;
    for (tick = 0; tick < MAX_T; tick++) {
      if (!enemies({ side: 1 }).length || !enemies({ side: 0 }).length) break;
      regenT += DT; var doRegen = regenT >= 1; if (doRegen) regenT -= 1;
      for (var i = 0; i < all.length; i++) {
        var f = all[i]; if (!f.alive) continue;
        if (doRegen && f.regen) heal(f, f.hpMax * f.regen);
        if (f.stun > 0) { f.stun -= DT; continue; }
        if (!f.tgt || !f.tgt.alive || tick % 20 === 0) f.tgt = nearest(f, enemies(f));
        var t = f.tgt; if (!t) continue;
        if (f.manaMax && f.mana >= f.manaMax && f.ab) { f.mana = 0; cast(f); continue; }
        if (dist(f, t) <= f.rng) {
          f.atkT -= DT;
          if (f.atkT <= 0) {
            f.atkT += 1 / f.as;
            var crit = R() < f.crit, dmg = f.atk * (crit ? 1.6 : 1);
            ev.push([tick, 'atk', f.uid, t.uid, 0, crit ? 1 : 0]);   // 出手动画（伤害在后面的 hit 里）
            hurt(f, t, dmg, false);
            if (f.burn && t.alive && t.manaMax) t.mana = t.mana > f.burn ? t.mana - f.burn : 0;
            if (f.splash) enemies(f).forEach(function (o) { if (o !== t && dist(o, t) <= 1) hurt(f, o, f.atk * f.splash, true); });
            if (f.manaMax) f.mana += 10 * f.manaGain;
          }
        } else {
          f.movT -= DT;
          if (f.movT <= 0) {
            f.movT = .45;
            var best = null, bd = d2(f, t);
            for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) {
              if (!dr && !dc) continue;
              var nr = f.r + dr, nc = f.c + dc;
              if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || occupied(nr, nc)) continue;
              var dd = (nr - t.r) * (nr - t.r) + (nc - t.c) * (nc - t.c);
              if (dd < bd) { bd = dd; best = [nr, nc]; }
            }
            if (best) { f.r = best[0]; f.c = best[1]; ev.push([tick, 'mv', f.uid, f.r, f.c]); }
          }
        }
      }
    }
    var mineAlive = all.filter(function (f) { return f.alive && f.side === 0; }), foesAlive = all.filter(function (f) { return f.alive && f.side === 1; });
    return { win: foesAlive.length === 0 && mineAlive.length > 0, timeout: tick >= MAX_T, ticks: tick, start: start, ev: ev, left: foesAlive.length, traits: act, rel: rel };
  }

  // ---------- 开打：打完结算（扣血、金币、经验、掉落、下一波） ----------
  function fight(run) {
    if (run.over) return null;
    if (!run.board.length) return null;
    run.log.push([run.wave, 'fight', null, null]);
    var foes = waveFoes(run.wave), res = battle(run, run.board, foes, (run.seed ^ Math.imul(run.wave, 2654435761)) >>> 0);
    var drops = [];
    if (res.win) {
      run.streak = run.streak > 0 ? run.streak + 1 : 1;
      var R = run.R;
      if (run.wave % 5 === 0) { drops.push('helm_' + HELMETS[Math.floor(R() * HELMETS.length)]); drops.push(BASIC[Math.floor(R() * BASIC.length)]); }
      else if (R() < .35) drops.push(BASIC[Math.floor(R() * BASIC.length)]);
      if (relations(run, run.board).sulks.length && R() < .3) drops.push('peace');
    } else {
      run.streak = run.streak < 0 ? run.streak - 1 : -1;
      var lose = 2 + Math.floor(run.wave / 3) + res.left * 2;
      run.hp -= lose; res.lose = lose;
    }
    drops.forEach(function (d) { run.items.push(d); });
    res.drops = drops;
    var st = run.streak > 0 ? run.streak : -run.streak;
    var income = 5 + Math.min(5, Math.floor(run.gold / 10)) + (res.win ? 1 : 0) + (st >= 5 ? 2 : st >= 3 ? 1 : 0) + augSum(run, 'income');
    res.income = income;
    if (res.win) run.best = run.wave;
    if (run.hp <= 0) { run.hp = 0; run.over = true; }
    else {
      run.gold += income; addXp(run, 2); run.wave++; rollShop(run); run.spins = 0; run.slot = null;
      // 固定节奏的海克斯：第 3 波银、第 7 波金、第 12 波彩，之后每 6 波金彩轮流（转转机也能抽）
      var w = run.wave, tier = w === 3 ? 1 : w === 7 ? 2 : w === 12 ? 3 : (w > 12 && (w - 12) % 6 === 0) ? ((w - 12) / 6 % 2 ? 2 : 3) : 0;
      if (!run.augOffer && tier) hexOffer(run, tier);
    }
    run.lastResult = { win: res.win, wave: run.wave, lose: res.lose || 0, drops: drops, income: income };
    return res;
  }
  // ---------- 服务器验证：拿种子 + 操作表从头重放，算出真正到了第几波 ----------
  function replay(seed, log, opts) {
    var run = newRun(seed, opts);
    for (var i = 0; i < log.length && !run.over; i++) {
      var L = log[i];
      if (L[0] !== run.wave) return { ok: false, why: 'wave mismatch at ' + i };
      if (L[1] === 'fight') { if (!fight(run)) return { ok: false, why: 'empty fight at ' + i }; continue; }
      if (!act(run, L[1], L[2] === null ? undefined : L[2], L[3] === null ? undefined : L[3])) return { ok: false, why: 'bad action at ' + i };
    }
    return { ok: true, best: run.best, wave: run.wave, over: run.over, hp: run.hp };
  }
  // 存档 / 读档（不存随机数函数，只存它的状态）
  function save(run) { var o = {}; Object.keys(run).forEach(function (k) { if (k !== 'R') o[k] = run[k]; }); o.rs = run.R.state(); return JSON.parse(JSON.stringify(o)); }
  function load(o) {
    var run = JSON.parse(JSON.stringify(o)); run.R = rng(o.rs >>> 0); delete run.rs;
    // 老存档里的旧强化 / 旧符号换掉
    run.augs = (run.augs || []).filter(function (a) { return HEX[a]; });
    if (run.augOffer) { run.augOffer = run.augOffer.filter(function (a) { return HEX[a]; }); if (!run.augOffer.length) run.augOffer = null; }
    if (run.slot && run.slot.g.some(function (k) { return SYMS.indexOf(k) < 0; })) run.slot = null;
    return run;
  }

  var API = { UNITS: UNITS, IDS: IDS, NAMES: NAMES, TRAITS: TRAITS, ITEMS: ITEMS, HELMETS: HELMETS, XP_NEED: XP_NEED, ODDS: ODDS, ROWS: ROWS, COLS: COLS, MY_COLS: MY_COLS, BENCH: BENCH, SYMS: SYMS, LINES: LINES, HEX: HEX, AUGS: HEX, spinCost: spinCost, START_HP: START_HP, DT: DT,
    newRun: newRun, act: act, fight: fight, battle: battle, waveFoes: waveFoes, replay: replay, save: save, load: load, activeTraits: activeTraits, relations: relations, unitTraits: unitTraits, sellValue: sellValue, slots: slots, pairKey: pairKey,
    setRel: function (fn) { relBase = fn; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.BDD_GAME = API;
})(typeof window !== 'undefined' ? window : globalThis);
