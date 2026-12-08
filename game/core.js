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
  // ---------- 装备（像金铲铲）：6 种小零件，两个零件放在同一只身上自动合成一件成品 ----------
  var ITEMS = {
    cotton:  { comp: 1, atk: 15 },              // 棉花棒：攻击
    pillow:  { comp: 1, hp: 200 },              // 软软枕头：血
    bell:    { comp: 1, as: .15 },              // 小铃铛：攻速
    star:    { comp: 1, mana0: 20, ap: .2 },    // 魔法星星：开场能量、技能更强
    blanket: { comp: 1, arm: 20 },              // 小毛毯：护甲
    glasses: { comp: 1, crit: .15 },            // 圆眼镜：暴击
    peace:   { use: 'peace' },                  // 和好饼干：给闹别扭的那只吃，这一局不再闹别扭
    crown:   { atk: 25, hp: 250, as: .15 }      // 小王冠（传说，只有大 Boss 掉）
  };
  HELMETS.forEach(function (t) { ITEMS['helm_' + t] = { trait: t }; });
  var COMPS = ['cotton', 'pillow', 'bell', 'star', 'blanket', 'glasses'];
  // 合成表：[零件, 零件, 成品, 效果]
  var RECIPES = [
    ['cotton', 'cotton', 'bigbat', { atk: 40, amp: .15 }],                       // 大棒槌：伤害 +15%
    ['cotton', 'pillow', 'jamroll', { atk: 15, hp: 200, ls: .25 }],              // 果酱卷：吸血 25%
    ['cotton', 'bell', 'windmill', { atk: 15, as: .15, ramp: .06 }],             // 小风车：每打一下攻速再 +6%
    ['cotton', 'star', 'wand', { atk: 15, ap: .6 }],                             // 魔法棒：技能 +60%
    ['cotton', 'blanket', 'angel', { atk: 15, arm: 20, revive: .4 }],            // 守护天使：倒下后复活一次（40% 血）
    ['cotton', 'glasses', 'cleaver', { atk: 15, crit: .15, critDmg: .5 }],       // 星星刀：暴击伤害 +50%
    ['pillow', 'pillow', 'quilt', { hp: 600, regen: .03 }],                      // 大棉被：每秒回 3% 血
    ['pillow', 'bell', 'drum', { hp: 200, as: .15, mg: .4 }],                    // 小鼓：攒能量快 40%
    ['pillow', 'star', 'teapot', { hp: 200, mana0: 20, castHeal: .2 }],          // 暖暖茶壶：放技能时回 20% 血
    ['pillow', 'blanket', 'cactus', { hp: 200, arm: 20, thorns: .3 }],           // 仙人掌抱枕：被普攻时反弹 30%
    ['pillow', 'glasses', 'lolly', { hp: 200, crit: .15, regen: .02, exec: .15 }],   // 棒棒糖：回血 + 补刀
    ['bell', 'bell', 'twinbell', { as: .5 }],                                    // 双响铃：攻速 +50%
    ['bell', 'star', 'musicbox', { as: .15, mana0: 20, mg: .6 }],                // 八音盒：攒能量快 60%
    ['bell', 'blanket', 'feather', { as: .15, arm: 20, dodge: .2 }],             // 羽毛：闪避 20%
    ['bell', 'glasses', 'slingshot', { as: .15, crit: .15, rng: 1 }],            // 弹弓：射程 +1
    ['star', 'star', 'moonlamp', { mana0: 40, ap: 1 }],                          // 月亮灯：技能 +100%
    ['star', 'blanket', 'bubblewand', { mana0: 20, arm: 20, shield: 300 }],      // 泡泡棒：开场护盾 300
    ['star', 'glasses', 'magnifier', { ap: .3, crit: .15, exec: .3 }],           // 放大镜：对半血敌人伤害 +30%
    ['blanket', 'blanket', 'teddyarmor', { arm: 70, shield: 150 }],              // 熊熊铠甲：超厚
    ['blanket', 'glasses', 'goggles', { arm: 20, crit: .15, stunHit: .15 }],     // 护目镜：普攻 15% 让对面晕 1 秒
    ['glasses', 'glasses', 'telescope', { crit: .45, critDmg: .3 }]              // 望远镜：暴击拉满
  ];
  var COMBOS = [];
  RECIPES.forEach(function (r) { ITEMS[r[2]] = r[3]; ITEMS[r[2]].from = [r[0], r[1]]; COMBOS.push(r[2]); });
  function combine(a, b) { for (var i = 0; i < RECIPES.length; i++) { var r = RECIPES[i]; if ((r[0] === a && r[1] === b) || (r[0] === b && r[1] === a)) return r[2]; } return null; }
  var ADV = COMBOS;
  var BASIC = COMPS;

  // ---------- 经济 / 等级 / 商店 ----------
  var XP_NEED = [0, 2, 2, 6, 10, 20, 36, 56, 80];   // XP_NEED[lv] = 从 lv 升到 lv+1 要的经验（lv 1..8）
  var ODDS = [null, [100, 0, 0, 0, 0], [100, 0, 0, 0, 0], [75, 25, 0, 0, 0], [55, 30, 15, 0, 0], [45, 33, 20, 2, 0], [30, 40, 25, 5, 0], [19, 30, 35, 15, 1], [18, 25, 32, 22, 3], [10, 20, 25, 35, 10]];
  var BY_COST = [null, [], [], [], [], []];
  IDS.forEach(function (id) { BY_COST[UNITS[id].cost].push(id); });
  var ROWS = 4, COLS = 8, MY_COLS = 4;   // 横版战场：4 条纵深 × 8 列；左边 4 列是自己（第 3 列最靠前），右边 4 列是敌人
  var BENCH = 9, SHOP = 5, MAX_ITEMS = 3, START_HP = 100;

  // ---------- 海克斯转转机：3×3 九格，数一样的有几个：3 个银、4 个绿、5 个蓝、6 个橙、7 个红、8 个彩、9 个金 ----------
  // 转盘上是 6 只布兜兜（每波换一批，按等级的概率挑，越贵的越少见）。一条线 3 只一样 = 召唤它
  var SYM_W = [4, 3, 2, 2, 1, 1], LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  function pickByOdds(run) {
    var o = ODDS[run.level], R = run.R, x = R() * 100, acc = 0, cost = 1;
    for (var c = 1; c <= 5; c++) { acc += o[c - 1]; if (x < acc) { cost = c; break; } }
    var list = BY_COST[cost]; return list[Math.floor(R() * list.length)];
  }
  function rollReel(run) {
    var out = [], tries = 0;
    while (out.length < 6 && tries++ < 60) { var id = pickByOdds(run); if (out.indexOf(id) < 0) out.push(id); }
    while (out.length < 6) { var k = IDS[Math.floor(run.R() * IDS.length)]; if (out.indexOf(k) < 0) out.push(k); }
    out.sort(function (a, b) { return UNITS[a].cost - UNITS[b].cost || (a < b ? -1 : 1); });   // 便宜的放前面 = 更常见
    run.reel = out;
  }
  var TIERS = 7, TIER_MUL = [1, 1.6, 2.4, 3.4, 4.8, 6.5, 9];   // 档位越高，同一个海克斯的数值越大
  // 每个海克斯在白银档的数值；高档按 TIER_MUL 放大。now = 选了立刻到手
  var HEX = {
    claws:    { atk: .06 },
    stuffing: { hp: .08 },
    jingle:   { as: .06 },
    bubble:   { shield: 60 },
    pocket:   { now: { gold: 4 } },
    giftbag:  { now: { item: 1 } },
    thread:   { arm: 10 },
    spark:    { mana0: 10 },
    moonblade:{ atk: .04, crit: .04 },
    castle:   { hp: .06, shield: 30 },
    piggy:    { income: 1 },
    hands:    { friend: true, atk: .03 },
    makeup:   { nosulk: true, as: .03 },
    jobbox:   { now: { helm: 1 } },
    feather:  { dodge: .04 },
    sweets:   { regen: .006 },
    frenzy:   { atk: .05, as: .04 },
    immortal: { hp: .06, shield: 40 },
    vault:    { income: 1, now: { gold: 3 } },
    meteor:   { crit: .04, exec: .05 },
    growup:   { now: { xp: 4 } },
    lullaby:  { onKill: .06, regen: .004 },
    starfall: { mana0: 8, as: .03 }
  };
  var HEX_IDS = Object.keys(HEX);
  function scaleVal(k, v, t) {
    var m = TIER_MUL[t - 1] || 1;
    if (k === 'item' || k === 'helm') return Math.max(1, Math.round(v * m / 2));
    if (k === 'regen') return Math.round(v * m * 1000) / 1000;
    if (v < 1) return Math.round(v * m * 100) / 100;
    return Math.round(v * m);
  }
  function hexVals(id, t) {   // 某个海克斯在 t 档的实际数值
    var h = HEX[id], o = {}; if (!h) return o;
    Object.keys(h).forEach(function (k) {
      if (k === 'now') { o.now = {}; Object.keys(h.now).forEach(function (n) { o.now[n] = scaleVal(n, h.now[n], t); }); }
      else o[k] = typeof h[k] === 'number' ? scaleVal(k, h[k], t) : h[k];
    });
    return o;
  }
  function augParse(a) { var i = a.indexOf(':'); return i < 0 ? null : { id: a.slice(0, i), t: +a.slice(i + 1) }; }
  // 每波免费转一次（只召唤）；再转要海克斯币，用币转的才会按“几个一样”给海克斯
  function spinCost(run) { return run && run.freeSpin > 0 ? 0 : 1; }
  function pickSym(run) {
    var tot = 0, i, R = run.R; for (i = 0; i < SYM_W.length; i++) tot += SYM_W[i];
    var x = R() * tot;
    for (i = 0; i < SYM_W.length; i++) { if (x < SYM_W[i]) return run.reel[i]; x -= SYM_W[i]; }
    return run.reel[0];
  }
  function countBest(run, g) {   // 最多的那只和个数（一样多时算更稀有的）
    var best = null, n = 0;
    run.reel.forEach(function (k) { var c = g.filter(function (x) { return x === k; }).length; if (c >= n && c > 0) { best = k; n = c; } });
    return { sym: best, n: n };
  }
  function lineHits(g) { var h = []; LINES.forEach(function (L, li) { if (g[L[0]] === g[L[1]] && g[L[1]] === g[L[2]]) h.push({ line: li, id: g[L[0]] }); }); return h; }
  function giveUnit(run, id) {   // 召唤：放板凳（能合成就合成）；板凳满了又合不了就换成金币
    var slot = run.bench.indexOf(null);
    if (slot >= 0) { run.bench[slot] = mk(run, id, 1); merge(run); return 'bench'; }
    var n = allUnits(run).filter(function (u) { return u.id === id && u.star === 1; }).length;
    if (n >= 2) { run.bench.push(mk(run, id, 1)); merge(run); run.bench = run.bench.slice(0, BENCH); return 'merge'; }
    run.gold += UNITS[id].cost; return 'gold';
  }
  function owned(run, id) { for (var i = 0; i < run.augs.length; i++) { var p = augParse(run.augs[i]); if (p && p.id === id) return p.t; } return 0; }
  function hexOffer(run, tier, exclude) {
    exclude = exclude || [];
    var pool = HEX_IDS.filter(function (a) { return !owned(run, a) && exclude.indexOf(a) < 0; }), offer = [];
    if (pool.length < 3) pool = pool.concat(HEX_IDS.filter(function (a) { var o = owned(run, a); return o && o < tier && exclude.indexOf(a) < 0; }));   // 都拿过了：可以升档
    while (pool.length && offer.length < 3) offer.push(pool.splice(Math.floor(run.R() * pool.length), 1)[0]);
    if (!offer.length) return false;
    run.augOffer = offer; run.augTier = tier; run.augRr = 1; return true;
  }
  function spin(run) {
    if (run.augOffer) return false;   // 先挑完上一次的海克斯
    if (!run.reel) rollReel(run);
    var paid = !(run.freeSpin > 0);
    if (paid) { if ((run.tokens || 0) < 1) return false; run.tokens -= 1; } else run.freeSpin--;
    run.spins++;
    var R = run.R, g = [], i, k, cells;
    for (i = 0; i < 9; i++) g.push(pickSym(run));
    if (paid && (run.luck || 0) >= 4) {   // 幸运值满了：这一转至少 5 个一样（蓝色海克斯起步）
      k = pickSym(run); cells = [0, 1, 2, 3, 4, 5, 6, 7, 8];
      for (i = 0; i < 5; i++) g[cells.splice(Math.floor(R() * cells.length), 1)[0]] = k;
    }
    var hits = lineHits(g);
    if (!hits.length && (run.spity || 0) >= 2) {   // 连着两转没召唤到：这一转保底连一条线
      var li = Math.floor(R() * LINES.length); k = pickSym(run); LINES[li].forEach(function (x) { g[x] = k; }); hits = lineHits(g);
    }
    run.spity = hits.length ? 0 : (run.spity || 0) + 1;
    var got = [], summoned = [];
    hits.forEach(function (h) { var w = giveUnit(run, h.id); summoned.push({ id: h.id, line: h.line, to: w }); got.push(['unit', h.id]); });
    var b = countBest(run, g), tier = paid && b.n >= 3 ? b.n - 2 : 0;
    if (paid) run.luck = tier >= 3 ? 0 : Math.min(4, (run.luck || 0) + 1);
    if (tier) { if (hexOffer(run, tier)) got.push(['hex', tier, b.n]); else { run.gold += 2 + tier * 2; got.push(['coin', 2 + tier * 2]); } }
    run.slot = { g: g, sym: b.sym, n: b.n, tier: tier, got: got, hits: hits, summoned: summoned, paid: paid };
    return true;
  }
  function augSum(run, key) {
    var n = 0;
    (run.augs || []).forEach(function (a) { var p = augParse(a); if (!p) return; var v = hexVals(p.id, p.t)[key]; if (typeof v === 'number') n += v; });
    return n;
  }
  function hasAug(run, flag) { return (run.augs || []).some(function (a) { var p = augParse(a); return p && HEX[p.id] && HEX[p.id][flag]; }); }

  // ---------- 关系（好朋友 / 合不来），由外面传进来，默认用 pet-traits.js ----------
  var relBase = function (a, b) { var T = root.BDD_TRAITS; return T && T.rel ? T.rel(a, b) : 0; };

  // ================= 一局（无限闯关） =================
  function newRun(seed, opts) {
    opts = opts || {};
    var R = rng(seed);
    var run = { v: 1, seed: seed >>> 0, wave: 1, hp: START_HP, gold: 0, tokens: 0, freeRr: 0, level: 1, xp: 0, streak: 0, best: 0, over: false,
                bench: [], board: [], items: [], shop: [], uid: 1, peace: {}, madeUp: (opts.madeUp || []).slice(), log: [], R: R, lastResult: null,
                spins: 0, slot: null, pity: 0, augs: [], augOffer: null, augTier: 0, augRr: 0, luck: 0, freeSpin: 2, spity: 0, reel: null };
    for (var i = 0; i < BENCH; i++) run.bench.push(null);
    // 开局送一只 1 费的，直接放在场上
    var first = mk(run, BY_COST[1][Math.floor(R() * BY_COST[1].length)], 1);
    first.r = 1; first.c = 2; run.board.push(first);
    rollShop(run); rollReel(run);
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
      var id = run.augOffer[i], t = run.augTier || 1, v = hexVals(id, t), now = v.now || {}, R = run.R, k;
      run.augs = run.augs.filter(function (a) { var p = augParse(a); return !p || p.id !== id; });   // 升档：换掉低档的
      run.augs.push(id + ':' + t); run.augOffer = null; run.augTier = 0; run.augRr = 0;
      if (now.gold) run.gold += now.gold;
      if (now.xp) addXp(run, now.xp);
      for (k = 0; k < (now.item || 0); k++) run.items.push(BASIC[Math.floor(R() * BASIC.length)]);
      for (k = 0; k < (now.helm || 0); k++) run.items.push('helm_' + HELMETS[Math.floor(R() * HELMETS.length)]);
      return true;
    },
    augrr: function (run) { if (!run.augOffer || !run.augRr) return false; var old = run.augOffer, t = run.augTier; if (!hexOffer(run, t, old)) { run.augOffer = old; run.augTier = t; } run.augRr = 0; return true; },
    reroll: function (run) { if (run.freeRr > 0) run.freeRr--; else { if (run.gold < 2) return false; run.gold -= 2; } run.shopLock = false; rollShop(run); return true; },
    lock: function (run) { run.shopLock = !run.shopLock; return true; },   // 锁住商店：下一波不换（像金铲铲）
    xp: function (run) { if (run.gold < 4 || run.level >= 9) return false; run.gold -= 4; addXp(run, 4); return true; },
    equip: function (run, itemIdx, uid) {
      var it = run.items[itemIdx], f = findUnit(run, uid); if (!it || !f) return false;
      if (it === 'peace') {   // 和好饼干：这只和场上所有合不来的，这一局都和好
        var any = false;
        run.board.forEach(function (o) { if (o.uid !== uid && relBase(f.u.id, o.id) < 0) { run.peace[pairKey(f.u.id, o.id)] = 1; any = true; } });
        if (!any) return false;
        run.items.splice(itemIdx, 1); return true;
      }
      if (ITEMS[it].comp) {   // 零件碰上身上的零件：合成成品（不占新格子）
        for (var q = 0; q < f.u.items.length; q++) if (ITEMS[f.u.items[q]] && ITEMS[f.u.items[q]].comp) {
          var made = combine(f.u.items[q], it); if (!made) continue;
          run.items.splice(itemIdx, 1); f.u.items[q] = made; return true;
        }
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
              ab: d.ab, ap: 1, crit: .1, dodge: 0, shield: 0, splash: 0, regen: 0, burn: 0, exec: 0, manaGain: 1, onKillHeal: 0, stun: 0, atkT: 0, movT: 0, tgt: null, alive: true, sulk: false, friend: false,
              amp: 0, ls: 0, ramp: 0, rampN: 0, revive: 0, revived: false, critDmg: 0, castHeal: 0, thorns: 0, stunHit: 0, traits: unitTraits(u), items: u.items.slice() };
    u.items.forEach(function (it) { var x = ITEMS[it]; if (!x) return; if (x.atk) f.atk += x.atk * m; if (x.hp) f.hpMax += x.hp; if (x.as) f.as *= 1 + x.as; if (x.arm) f.arm += x.arm; if (x.mana0) f.mana += x.mana0; if (x.ap) f.ap += x.ap; if (x.crit) f.crit += x.crit; if (x.dodge) f.dodge += x.dodge; if (x.regen) f.regen += x.regen; if (x.mg) f.manaGain *= 1 + x.mg;
      if (x.amp) f.amp += x.amp; if (x.ls) f.ls += x.ls; if (x.ramp) f.ramp += x.ramp; if (x.revive) f.revive = Math.max(f.revive, x.revive); if (x.critDmg) f.critDmg += x.critDmg;
      if (x.castHeal) f.castHeal += x.castHeal; if (x.thorns) f.thorns += x.thorns; if (x.rng) f.rng += x.rng; if (x.shield) f.shield += x.shield; if (x.exec) f.exec += x.exec; if (x.stunHit) f.stunHit += x.stunHit; });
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
    blob:  { hp: 300, atk: 27, as: .7, rng: 1, arm: 10, mana: 0 },    // 小怪
    spike: { hp: 210, atk: 32, as: .7, rng: 3, arm: 5,  mana: 0 },    // 小怪（远程）
    big:   { hp: 850, atk: 44, as: .55, rng: 1, arm: 35, mana: 0 },   // 精英
    chief: { hp: 1500, atk: 62, as: .6, rng: 1, arm: 30, mana: 90, ab: 'kingSlam' },   // 小 Boss
    king:  { hp: 1600, atk: 60, as: .6, rng: 1, arm: 30, mana: 120, ab: 'kingSlam' }
  };
  // ---------- 掉落：多种多样 ----------
  // 每一项 [类型, 数值]：item 道具 / gold 金币袋 / tok 海克斯币 / xp 经验书 / hp 回血 / rr 免费刷新券 / unit 送一只布兜兜
  var LOOT = {
    minion: [[40, 'gold', 2], [35, 'rr', 1], [25, 'basic']],
    elite:  [[22, 'basic'], [14, 'adv'], [14, 'helm'], [12, 'gold', 4], [10, 'xp', 4], [10, 'rr', 2], [7, 'hp', 4], [6, 'tok', 1], [5, 'unit', 2]],
    boss:   [[18, 'helm'], [18, 'adv'], [12, 'basic'], [12, 'gold', 8], [12, 'unit', 4], [9, 'xp', 8], [8, 'rr', 3], [6, 'hp', 8], [3, 'tok', 1]],
    king:   [[18, 'helm'], [18, 'adv'], [10, 'basic'], [12, 'gold', 10], [12, 'unit', 4], [9, 'xp', 10], [8, 'rr', 3], [6, 'hp', 10], [4, 'tok', 1], [6, 'crown']]
  };
  function rollLoot(run, table) {
    var T = LOOT[table], R = run.R, tot = 0, i; for (i = 0; i < T.length; i++) tot += T[i][0];
    var x = R() * tot, e = T[T.length - 1]; for (i = 0; i < T.length; i++) { if (x < T[i][0]) { e = T[i]; break; } x -= T[i][0]; }
    if (e[1] === 'basic') return ['item', BASIC[Math.floor(R() * BASIC.length)]];
    if (e[1] === 'adv') return ['item', ADV[Math.floor(R() * ADV.length)]];
    if (e[1] === 'helm') return ['item', 'helm_' + HELMETS[Math.floor(R() * HELMETS.length)]];
    if (e[1] === 'crown') return ['item', 'crown'];
    if (e[1] === 'unit') { var lo = e[2] <= 2 ? 1 : 3, c = lo + Math.floor(R() * 2), pool = BY_COST[c]; return ['unit', pool[Math.floor(R() * pool.length)]]; }
    return [e[1], e[2]];
  }
  function giveLoot(run, d) {
    if (d[0] === 'item') run.items.push(d[1]);
    else if (d[0] === 'gold') run.gold += d[1];
    else if (d[0] === 'tok') run.tokens = (run.tokens || 0) + d[1];
    else if (d[0] === 'xp') addXp(run, d[1]);
    else if (d[0] === 'hp') run.hp = Math.min(START_HP, run.hp + d[1]);
    else if (d[0] === 'rr') run.freeRr = (run.freeRr || 0) + d[1];
    else if (d[0] === 'unit') {
      var slot = run.bench.indexOf(null);
      if (slot < 0) { run.gold += UNITS[d[1]].cost; d[0] = 'gold'; d[1] = UNITS[d[1]].cost; }   // 板凳满了：换成金币
      else { run.bench[slot] = mk(run, d[1], 1); merge(run); }
    }
  }
  // 打倒一个给多少金币：小怪 1、精英 2、小 Boss 3、大 Boss 4（金币只从这里来）
  var KILL_GOLD = { blob: 1, spike: 1, big: 2, chief: 3, king: 4 };
  function bossOf(wave) { return wave % 10 === 0 ? 'king' : wave % 5 === 0 ? 'chief' : null; }   // 每 5 波小 Boss，每 10 波大 Boss
  function waveFoes(wave) {
    var R = rng(9973 * wave + 17), list = [], boss = bossOf(wave);
    // 前几波是热身：第 1 波只有 2 个软软的近战小怪，之后慢慢加
    var n = wave === 1 ? 2 : wave === 2 ? 3 : Math.min(10, 3 + Math.floor(wave / 2)) - (boss ? 2 : 0), eliteP = wave >= 4 ? Math.min(.35, .08 + wave * .015) : 0;
    for (var i = 0; i < n; i++) { var x = R(); list.push(wave === 1 ? 'blob' : x < eliteP ? 'big' : x < .62 ? 'blob' : 'spike'); }
    if (boss) list.push(boss);
    var EARLY = [0, .5, .65, .8, .9, .95], sc = powi(1.13, wave - 1) * (EARLY[wave] || 1), cells = [], out = [];
    for (var r = 0; r < ROWS; r++) for (var c = MY_COLS; c < COLS; c++) cells.push([r, c]);
    list.forEach(function (k, j) {
      var cols = k === 'spike' || k === 'king' || k === 'chief' ? [6, 7] : [4, 5], pick = null, tries = 0;   // 远程的在后排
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
      f.arm += aSum('arm'); f.dodge = Math.min(.6, f.dodge + aSum('dodge')); f.regen += aSum('regen'); f.exec += aSum('exec'); f.onKillHeal += aSum('onKill');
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
      if (src.amp) dmg *= 1 + src.amp;
      dmg = r2(dmg);
      if (dst.shield > 0) { var s = dst.shield < dmg ? dst.shield : dmg; dst.shield = r2(dst.shield - s); dmg = r2(dmg - s); }
      dst.hp = r2(dst.hp - dmg);
      ev.push([tick, 'hit', dst.uid, dmg, src.uid, dst.shield]);   // 每一下伤害（前端照着扣血条、飘数字）
      if (dst.manaMax) dst.mana += 3;
      if (src.ls && dmg > 0 && src.alive) heal(src, dmg * src.ls);
      if (dst.hp <= 0 && dst.revive && !dst.revived) { dst.revived = true; dst.hp = r2(dst.hpMax * dst.revive); ev.push([tick, 'revive', dst.uid, dst.hp]); return dmg; }   // 守护天使
      if (dst.hp <= 0) { dst.alive = false; ev.push([tick, 'die', dst.uid]); if (src.onKillHeal) heal(src, src.hpMax * src.onKillHeal); }
      else if (!isAb && dst.thorns && src.alive && src !== dst) hurt(dst, src, dmg * dst.thorns, true);   // 仙人掌：反弹普攻
      return dmg;
    }
    function heal(f, amt) { if (!f.alive) return; var before = f.hp; f.hp = r2(Math.min(f.hpMax, f.hp + amt)); if (f.hp > before) ev.push([tick, 'heal', f.uid, r2(f.hp - before)]); }
    function cast(f) {
      var t = f.tgt && f.tgt.alive ? f.tgt : nearest(f, enemies(f)), ap = f.ap * starMul(f.star), list;
      ev.push([tick, 'cast', f.uid, f.ab, t ? t.uid : 0]);
      if (f.castHeal) heal(f, f.hpMax * f.castHeal);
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
            var crit = R() < f.crit, dmg = f.atk * (crit ? 1.6 + (f.critDmg || 0) : 1);
            ev.push([tick, 'atk', f.uid, t.uid, 0, crit ? 1 : 0]);   // 出手动画（伤害在后面的 hit 里）
            hurt(f, t, dmg, false);
            if (f.burn && t.alive && t.manaMax) t.mana = t.mana > f.burn ? t.mana - f.burn : 0;
            if (f.splash) enemies(f).forEach(function (o) { if (o !== t && dist(o, t) <= 1) hurt(f, o, f.atk * f.splash, true); });
            if (f.manaMax) f.mana += 10 * f.manaGain;
            if (f.ramp && f.rampN < 10) { if (!f.asBase) f.asBase = f.as; f.rampN++; f.as = f.asBase * (1 + f.ramp * f.rampN); }
            if (f.stunHit && t.alive && R() < f.stunHit) { t.stun = Math.max(t.stun, 1); ev.push([tick, 'stun', t.uid, 1]); }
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
    var drops = [], R = run.R, killGold = 0, tokens = 0, kills = { blob: 0, spike: 0, big: 0, chief: 0, king: 0 }, loot = {};
    // 打倒的怪：给金币；小怪偶尔掉点小东西，精英必掉一样，Boss 掉海克斯币再加好几样
    foes.forEach(function (f) {
      if (f.alive) return;
      kills[f.kind]++; killGold += KILL_GOLD[f.kind] || 1;
      var got = [];
      if (f.kind === 'blob' || f.kind === 'spike') { if (R() < .08) got.push(rollLoot(run, 'minion')); }
      else if (f.kind === 'big') got.push(rollLoot(run, 'elite'));
      else if (f.kind === 'chief') { got.push(['tok', 2]); got.push(rollLoot(run, 'boss')); got.push(rollLoot(run, 'boss')); }
      else if (f.kind === 'king') { got.push(['tok', 3]); got.push(rollLoot(run, 'king')); got.push(rollLoot(run, 'king')); got.push(rollLoot(run, 'king')); }
      got.forEach(function (d) { if (d[0] === 'tok') tokens += d[1]; giveLoot(run, d); drops.push(d); });
      if (got.length) loot[f.uid] = got;
    });
    res.loot = loot;
    if (res.win) {
      run.streak = run.streak > 0 ? run.streak + 1 : 1;
      if (relations(run, run.board).sulks.length && R() < .3) { drops.push(['item', 'peace']); run.items.push('peace'); }
    } else {
      run.streak = run.streak < 0 ? run.streak - 1 : -1;
      var lose = 2 + Math.floor(run.wave / 3) + res.left * 2;
      run.hp -= lose; res.lose = lose;
    }

    res.drops = drops;
    var income = killGold + augSum(run, 'income');   // 存钱罐之类的海克斯每波额外给
    res.income = income; res.killGold = killGold; res.tokens = tokens; res.kills = kills;
    if (res.win) run.best = run.wave;
    if (run.hp <= 0) { run.hp = 0; run.over = true; }
    else {
      run.gold += income; addXp(run, 2); run.wave++; if (!run.shopLock) rollShop(run); run.spins = 0; run.slot = null; run.freeSpin = 2; rollReel(run);
      // 固定节奏的海克斯：第 3 波绿、第 7 波蓝、第 12 波橙，之后每 6 波橙红轮流（主要还是靠转转机抽）
      var w = run.wave, tier = w === 3 ? 2 : w === 7 ? 3 : w === 12 ? 4 : (w > 12 && (w - 12) % 6 === 0) ? ((w - 12) / 6 % 2 ? 4 : 5) : 0;
      if (!run.augOffer && tier) hexOffer(run, tier);
    }
    run.lastResult = { win: res.win, wave: run.wave, lose: res.lose || 0, drops: drops, income: income, tokens: tokens };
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
    if (typeof run.tokens !== 'number') run.tokens = 0;
    if (!run.reel) { rollReel(run); run.freeSpin = 2; }
    // 老存档里的旧强化 / 旧符号换掉
    run.augs = (run.augs || []).map(function (a) { if (augParse(a)) return a; return HEX[a] ? a + ':2' : null; })   // 1.4.4 存档里没有档位：按绿色算.filter(function (a) { var p = a && augParse(a); return p && HEX[p.id]; });
    if (run.augOffer) { run.augOffer = run.augOffer.filter(function (a) { return HEX[a]; }); if (!run.augOffer.length) run.augOffer = null; else if (!run.augTier || run.augTier > TIERS) run.augTier = 1; }
    if (run.slot && (!run.slot.g || run.slot.g.some(function (k) { return !UNITS[k]; }))) run.slot = null;
    return run;
  }

  var API = { UNITS: UNITS, IDS: IDS, NAMES: NAMES, TRAITS: TRAITS, ITEMS: ITEMS, HELMETS: HELMETS, XP_NEED: XP_NEED, ODDS: ODDS, ROWS: ROWS, COLS: COLS, MY_COLS: MY_COLS, BENCH: BENCH, LINES: LINES, TIERS: TIERS, HEX: HEX, hexVals: hexVals, augParse: augParse, spinCost: spinCost, KILL_GOLD: KILL_GOLD, ADV: ADV, COMPS: COMPS, COMBOS: COMBOS, RECIPES: RECIPES, combine: combine, bossOf: bossOf, START_HP: START_HP, DT: DT,
    newRun: newRun, act: act, fight: fight, battle: battle, waveFoes: waveFoes, replay: replay, save: save, load: load, activeTraits: activeTraits, relations: relations, unitTraits: unitTraits, sellValue: sellValue, slots: slots, pairKey: pairKey,
    setRel: function (fn) { relBase = fn; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.BDD_GAME = API;
})(typeof window !== 'undefined' ? window : globalThis);
