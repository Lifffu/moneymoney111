/* 布兜兜大作战：游戏画面（电脑版 exe 和手机 App 共用；网站上不放）
 * 横屏：整个游戏按 1280×720 排版，等比缩放到屏幕上（手机竖着拿会提示横过来）
 *   左边：幸运转转机（老虎机抽强化）+ 道具格 + 羁绊
 *   中间：梦境森林战场（我方在左、噩梦团子在右）+ 下面一排候场的板凳
 *   底部：商店卡牌（金铲铲那样买棋子）  右边：竖着的按钮（开打 / 速度 / 菜单）
 * 打开方式：game/index.html?lang=zh&img=图片目录&p=desk|mobile&mu=已和好的组合（a|b,c|d）&back=返回地址
 */
(function () {
  'use strict';
  var G = window.BDD_GAME, X = window.BDD_GAME_TXT, A = window.BDD_GAME_ART, Q = new URLSearchParams(location.search);
  var lang = Q.get('lang') || (function () { try { return localStorage.getItem('budoudou_lang'); } catch (e) { return null; } })() || 'zh';
  if (!X.T[lang]) lang = 'zh';
  var IMG = Q.get('img') || '../images/illus/', PLAT = Q.get('p') === 'desk' ? 'desk' : 'mobile', BACK = Q.get('back') || '';
  var SAVE = 'bdd_brawl_run_' + PLAT, BEST = 'bdd_brawl_best_' + PLAT;
  var madeUp = (Q.get('mu') || '').split(',').filter(Boolean);
  try { var bonds = JSON.parse(localStorage.getItem('budoudou_bonds') || '{}'); Object.keys(bonds).forEach(function (k) { if (bonds[k] >= 3 && madeUp.indexOf(k) < 0) madeUp.push(k); }); } catch (e) { /* ignore */ }

  function t(k, v) { var s = (X.T[lang] || X.T.zh)[k] || X.T.zh[k] || k; Object.keys(v || {}).forEach(function (n) { s = s.split('{' + n + '}').join(v[n]); }); return s; }
  function L(o) { return o ? (o[lang] || o.zh) : ''; }
  function nm(id) { return G.NAMES[id] ? L(G.NAMES[id]) : ''; }
  function esc(v) { return String(v).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function $(s, r) { return (r || document).querySelector(s); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function img(id) { return IMG + id + '.webp'; }
  function itemIcon(it) { if (it.indexOf('helm_') === 0) { var tr = it.slice(5); return '<span class="helm tr-' + tr + '">' + A.traitSvg(tr) + '</span>'; } return '<span class="emo">' + ((X.IT[it] || {}).i || '?') + '</span>'; }
  function dropIcon(d) {   // 掉落：道具 / 金币袋 / 海克斯币 / 经验书 / 回血 / 刷新券 / 布兜兜
    if (typeof d === 'string') return itemIcon(d);
    var k = d[0], v = d[1];
    if (k === 'item') return itemIcon(v);
    if (k === 'unit') return '<span class="dunit"><img src="' + img(v) + '" alt=""></span>';
    var ic = { gold: A.ICON.coin, tok: A.ICON.token, xp: A.ICON.up, hp: A.ICON.heart, rr: A.ICON.reroll }[k] || '';
    return '<span class="dval d-' + k + '">' + ic + '<b>' + (k === 'rr' ? '×' : '+') + v + '</b></span>';
  }
  function dropName(d) { if (typeof d === 'string' || d[0] === 'item') return itemDesc(typeof d === 'string' ? d : d[1]); return d[0] === 'unit' ? t('lt_unit') + ' · ' + nm(d[1]) : t('lt_' + d[0]) + ' ' + (d[0] === 'rr' ? '×' : '+') + d[1]; }
  function itemDesc(it) { if (it.indexOf('helm_') === 0) return t('helmUse') + ' · ' + L(X.TR[it.slice(5)]); return L(X.IT[it]); }
  function stars(n) { return '<i class="st s' + n + '">' + (n === 3 ? '★★★' : n === 2 ? '★★' : '★') + '</i>'; }
  var COST = ['', 'c1', 'c2', 'c3', 'c4', 'c5'];
  var SW = 1280, SH = 720;

  // ---------- 舞台：1280×720 等比缩放 ----------
  var view = el('div', 'view'); document.body.appendChild(view);
  var stage = el('div', 'stage'); view.appendChild(stage);
  var rotate = el('div', 'rotate', '<div><i>📱</i><b></b></div>'); document.body.appendChild(rotate);
  var scale = 1;
  function fit() {
    var w = window.innerWidth, h = window.innerHeight;
    scale = Math.min(w / SW, h / SH);
    stage.style.transform = 'scale(' + scale + ')';
    stage.style.left = ((w - SW * scale) / 2) + 'px'; stage.style.top = ((h - SH * scale) / 2) + 'px';
    var portrait = h > w * 1.05 && w < 900;
    rotate.hidden = !portrait;
    $('b', rotate).textContent = ({ zh: '把手机横过来玩', en: 'Turn your phone sideways', fr: 'Tourne ton téléphone' })[lang];
  }
  window.addEventListener('resize', fit); fit();
  function toStage(x, y) { var r = stage.getBoundingClientRect(); return { x: (x - r.left) / scale, y: (y - r.top) / scale }; }

  var run = null, phase = 'title', speed = 1, ui = {};
  try { speed = +localStorage.getItem('bdd_brawl_speed') || 1; } catch (e) { /* ignore */ }

  // ================= 标题 =================
  function title() {
    phase = 'title';
    var saved = null; try { saved = JSON.parse(localStorage.getItem(SAVE) || 'null'); } catch (e) { saved = null; }
    var best = 0; try { best = +localStorage.getItem(BEST) || 0; } catch (e) { /* ignore */ }
    var cast = ['bunny', 'panda', 'secret_sheep', 'siamese', 'dog'];
    stage.innerHTML = '<div class="title">' + A.scene() +
      '<div class="t-cast">' + cast.map(function (id, i) { return '<img src="' + img(id) + '" style="--i:' + i + '" alt="">'; }).join('') + '</div>' +
      '<div class="t-foes">' + A.foe('blob') + A.foe('spike') + A.foe('big') + A.foe('chief') + A.foe('king') + '</div>' +
      '<div class="t-panel panel"><div class="logo"><span class="l1">' + esc(t('title')) + '</span><span class="l2">' + esc(t('sub')) + '</span></div>' +
      (saved && !saved.over ? '<button class="btn-gold" data-a="cont"><b>' + esc(t('cont')) + '</b><small>' + esc(t('wave', { n: saved.wave })) + '</small></button>' : '') +
      '<button class="' + (saved && !saved.over ? 'btn-plum' : 'btn-gold') + '" data-a="new"><b>' + esc(t('start')) + '</b></button>' +
      '<div class="row"><button class="btn-plum sm" disabled>' + esc(t('rank')) + '<small>' + esc(t('soon')) + '</small></button><button class="btn-plum sm" disabled>' + esc(t('rooms')) + '<small>' + esc(t('soon')) + '</small></button></div>' +
      (best ? '<p class="best">🏆 ' + esc(t('best', { n: best })) + '</p>' : '') +
      (BACK || PLAT === 'desk' ? '<button class="link" data-a="exit">' + esc(t('back')) + '</button>' : '') + '</div></div>';
    stage.querySelector('[data-a=new]').onclick = function () { start(null); };
    var c = stage.querySelector('[data-a=cont]'); if (c) c.onclick = function () { start(saved); };
    var x = stage.querySelector('[data-a=exit]'); if (x) x.onclick = exit;
  }
  function exit() { if (BACK) location.href = BACK; else window.close(); }

  // ================= 一局 =================
  function start(saved) {
    run = saved ? G.load(saved) : G.newRun((Math.random() * 4294967296) >>> 0, { madeUp: madeUp });
    if (saved) madeUp.forEach(function (k) { if (run.madeUp.indexOf(k) < 0) run.madeUp.push(k); });
    build(); plan(true);
  }
  function persist() { try { localStorage.setItem(SAVE, JSON.stringify(G.save(run))); if (run.best > (+localStorage.getItem(BEST) || 0)) localStorage.setItem(BEST, run.best); } catch (e) { /* ignore */ } }

  function build() {
    stage.innerHTML =
      '<div class="game">' +
      // 顶栏
      '<header class="topbar panel"><div class="tb-wave"><small></small><b></b></div><div class="tb-stat gold">' + A.ICON.coin + '<b></b></div><button class="tb-stat tok" data-tok="1">' + A.ICON.token + '<b></b></button><div class="tb-stat hp">' + A.ICON.heart + '<b></b></div>' +
        '<div class="tb-stat pop"><i>🧸</i><b></b></div><div class="tb-lv"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" class="tr"/><circle cx="20" cy="20" r="16" class="pr"/></svg><b></b><small></small></div><div class="tb-augs"></div></header>' +
      // 左：转转机 + 道具 + 羁绊
      '<aside class="left panel"><div class="crest">' + A.CREST + '</div><div class="machine"><div class="mc-marq"><i class="bulbs"></i><b>' + esc(t('slotTitle')) + '</b><span class="mc-luck"></span></div>' +
        '<button class="mc-odds" data-help="1">' + [1, 2, 3, 4, 5, 6, 7].map(function (k) { return '<span class="pay t' + k + '">' + A.hex(k, 'rune') + '<i>' + (k + 2) + '</i></span>'; }).join('') + '</button>' +
        '<div class="reels"></div><div class="mc-flash"></div><button class="lever" data-a="spin"><i class="stick"></i><i class="knob"></i></button></div>' +
        '<button class="spin" data-a="spin"></button><div class="got"></div>' +
        '<div class="lab">' + esc(t('items')) + '</div><div class="items"></div>' +
        '<div class="lab">' + esc(t('traits')) + '</div><div class="traits"></div></aside>' +
      // 中：战场
      '<main class="bf"><div class="bf-scene">' + A.scene() + '</div><i class="portal dream">' + A.PORTAL.dream + '</i><i class="portal nm">' + A.PORTAL.nightmare + '</i>' +
        '<div class="power"><span class="pw-l"><b></b></span><i class="pw-mid">🌙</i><span class="pw-r"><b></b></span></div>' +
        '<div class="cells"></div><i class="divider"></i><div class="units"></div><div class="fx"></div><div class="cap"></div></main>' +
      // 板凳（候场）
      '<section class="bench panel"><span class="lab">' + esc(t('bench')) + '</span><div class="slots"></div></section>' +
      // 商店
      '<footer class="shop panel"><div class="sbtn"><button class="sb rr" data-a="reroll"></button><button class="sb xp" data-a="xp"></button></div><div class="cards"></div><div class="sellzone"></div></footer>' +
      // 右：竖着的按钮
      '<nav class="right"><button class="go" data-a="fight"></button><button class="rbtn" data-sp></button><button class="rbtn" data-menu>' + A.ICON.menu + '</button></nav>' +
      '<div class="info" hidden></div><div class="banner" hidden></div><div class="intro"></div><div class="toast"></div></div>';
    var g = $('.game', stage);
    ui = { g: g, bf: $('.bf', g), cells: $('.cells', g), units: $('.units', g), fx: $('.fx', g), cap: $('.cap', g), slots: $('.bench .slots', g), items: $('.items', g), cards: $('.cards', g), traits: $('.traits', g),
           reels: $('.reels', g), spinBtn: $('.spin', g), lever: $('.lever', g), got: $('.got', g), info: $('.info', g), banner: $('.banner', g), intro: $('.intro', g), toast: $('.toast', g), shop: $('.shop', g), sell: $('.sellzone', g), power: $('.power', g) };
    var ch = '';
    for (var r = 0; r < G.ROWS; r++) for (var c = 0; c < G.COLS; c++) {
      var R = cellRect(r, c);
      ch += '<i class="cell ' + (c < G.MY_COLS ? 'mine' : 'foe') + ((r + c) % 2 ? ' alt' : '') + '" data-r="' + r + '" data-c="' + c + '" style="left:' + (R.x - R.w * .46).toFixed(1) + 'px;top:' + (R.bottom - R.lh * .82).toFixed(1) + 'px;width:' + (R.w * .92).toFixed(1) + 'px;height:' + (R.lh * .74).toFixed(1) + 'px"></i>';
    }
    ui.cells.innerHTML = ch;
    var rl = ''; for (var k = 0; k < 9; k++) rl += '<i class="reel" data-k="' + k + '"></i>';
    ui.reels.innerHTML = rl;
    var sl = ''; for (var b = 0; b < G.BENCH; b++) sl += '<i class="slot" data-b="' + b + '"></i>';
    ui.slots.innerHTML = sl;
    g.addEventListener('click', onClick);
    g.addEventListener('pointerdown', onDown);
    $('[data-sp]', g).textContent = speed + '×';
  }
  // 战场里：4 条纵深（后排在上、小一点），8 列；左边 4 列是自己
  var BF = { w: 900, h: 448, cx: 450, top: 262, lh: 50, cw: 102 };
  function cellRect(r, c) {
    var k = .8 + r * .067, w = BF.cw * k, x = BF.cx + (c - 3.5) * w + (c < 4 ? -8 : 8), bottom = BF.top + r * BF.lh;
    return { x: x, bottom: bottom, w: w, lh: BF.lh, k: k };
  }
  function place(n, r, c, instant) {
    var R = cellRect(r, c), w = R.w * 1.08;
    if (instant) n.style.transition = 'none';
    n.style.width = w + 'px'; n.style.height = w + 'px';
    n.style.left = (R.x - w / 2) + 'px'; n.style.top = (R.bottom - w * .96) + 'px';
    n.style.zIndex = 10 + r * 10;
    n.dataset.r = r; n.dataset.c = c;
    if (instant) { void n.offsetWidth; n.style.transition = ''; }
  }
  function toast(s) { ui.toast.textContent = s; ui.toast.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { ui.toast.classList.remove('on'); }, 1800); }

  // ---------- 摆阵阶段 ----------
  function plan(intro) {
    phase = 'plan';
    ui.g.classList.remove('fighting');
    ui.banner.hidden = true;
    renderAll();
    persist();
    if (intro) waveIntro();
  }
  function waveIntro() {
    var boss = G.bossOf(run.wave);
    ui.intro.className = 'intro on' + (boss ? ' boss' : '');
    ui.intro.innerHTML = '<div><small>' + esc(boss ? t(boss === 'king' ? 'bigBoss' : 'miniBoss') : t('title')) + '</small><b>' + esc(t('wave', { n: run.wave })) + '</b></div>';
    clearTimeout(waveIntro.t); waveIntro.t = setTimeout(function () { ui.intro.className = 'intro'; }, 1500);
  }
  function renderAll() {
    var boss = G.bossOf(run.wave), toBoss = 5 - (run.wave % 5);
    $('.tb-wave small', ui.g).textContent = boss ? '👑 ' + t(boss === 'king' ? 'bigBoss' : 'miniBoss') : t('bossIn', { n: toBoss });
    $('.tb-wave b', ui.g).textContent = t('wave', { n: run.wave });
    $('.gold b', ui.g).textContent = run.gold;
    $('.tok b', ui.g).textContent = run.tokens || 0;
    $('.hp b', ui.g).textContent = run.hp;
    $('.pop b', ui.g).textContent = run.board.length + '/' + G.slots(run);
    $('.tb-lv b', ui.g).textContent = run.level;
    $('.tb-lv small', ui.g).textContent = run.level >= 9 ? 'MAX' : run.xp + '/' + G.XP_NEED[run.level];
    var p = run.level >= 9 ? 1 : run.xp / G.XP_NEED[run.level], C = 2 * Math.PI * 16, pr = $('.tb-lv .pr', ui.g);
    pr.style.strokeDasharray = C; pr.style.strokeDashoffset = C * (1 - p);
    $('.tb-augs', ui.g).innerHTML = (run.augs || []).map(G.augParse).filter(function (p) { return p && G.HEX[p.id]; }).map(function (p) { return '<button class="augchip t' + p.t + '" data-augi="' + p.id + ':' + p.t + '" title="' + esc(hexName(p.id) + ' · ' + hexDesc(p.id, p.t)) + '">' + A.augIcon(p.id, p.t) + '</button>'; }).join('');
    renderUnits(); renderBench(); renderItems(); renderShop(); renderTraits(); renderSlot(); renderAugPick(); renderPower();
    var n = run.board.length, max = G.slots(run);
    ui.cap.innerHTML = n ? '' : '<span>' + esc(t('hintDrag')) + '</span>';
    $('.go', ui.g).innerHTML = A.ICON.sword + '<b>' + esc(t('fight')) + '</b>';
    ui.g.classList.toggle('full', n >= max);
  }
  // 战场上方：我方 vs 噩梦 的总血量对比
  function renderPower(mine, foes) {
    if (mine == null) {
      mine = 0; run.board.forEach(function (u) { var d = G.UNITS[u.id], m = u.star === 1 ? 1 : u.star === 2 ? 1.8 : 3.24; mine += d.hp * m; });
      foes = 0; G.waveFoes(run.wave).forEach(function (f) { foes += f.hpMax; });
    }
    var tot = Math.max(1, mine + foes);
    $('.pw-l', ui.power).style.width = (mine / tot * 100) + '%';
    $('.pw-r', ui.power).style.width = (foes / tot * 100) + '%';
    $('.pw-l b', ui.power).textContent = Math.round(mine);
    $('.pw-r b', ui.power).textContent = Math.round(foes);
  }
  function sprite(u, rel) {
    var d = G.UNITS[u.id];
    return '<div class="spr"><i class="sh"></i><img src="' + img(u.id) + '" alt="" draggable="false">' +
      '<div class="tag ' + COST[d.cost] + '">' + stars(u.star) + '</div>' +
      (u.items.length ? '<span class="its">' + u.items.map(function (it) { return itemIcon(it); }).join('') + '</span>' : '') +
      (rel && rel.sulk ? '<span class="mk sulk">💢</span>' : rel && rel.friend ? '<span class="mk fr">♥</span>' : '') + '</div>';
  }
  function relMap() {
    var rl = G.relations(run, run.board), m = {};
    rl.friends.forEach(function (p) { m[p.a] = m[p.a] || {}; m[p.b] = m[p.b] || {}; m[p.a].friend = m[p.b].friend = true; });
    rl.sulks.forEach(function (p) { m[p.a] = m[p.a] || {}; m[p.b] = m[p.b] || {}; m[p.a].sulk = m[p.b].sulk = true; });
    return m;
  }
  function renderUnits() {
    var rm = relMap();
    ui.units.innerHTML = run.board.map(function (u) { return '<div class="u mine s' + u.star + '" data-uid="' + u.uid + '">' + sprite(u, rm[u.id]) + '</div>'; }).join('');
    run.board.forEach(function (u) { place(ui.units.querySelector('[data-uid="' + u.uid + '"]'), u.r, u.c, true); });
    // 准备阶段就把这一波的噩梦团子摆在右边，看得到要打谁
    G.waveFoes(run.wave).forEach(function (f) {
      var n = el('div', 'u foe preview k-' + f.kind, '<div class="spr"><i class="sh"></i>' + A.foe(f.kind) + '</div>');
      n.dataset.foe = f.kind; ui.units.appendChild(n); place(n, f.r, f.c, true);
    });
  }
  function renderBench() {
    ui.slots.querySelectorAll('.slot').forEach(function (s, i) { var u = run.bench[i]; s.innerHTML = u ? '<div class="u bn s' + u.star + '" data-uid="' + u.uid + '">' + sprite(u) + '</div>' : ''; });
  }
  function renderItems() {
    var h = ''; for (var i = 0; i < 8; i++) { var it = run.items[i]; h += it ? '<button class="it" data-it="' + i + '" title="' + esc(itemDesc(it)) + '">' + itemIcon(it) + '</button>' : '<i class="it empty"></i>'; }
    if (run.items.length > 8) h += '<span class="more">+' + (run.items.length - 8) + '</span>';
    ui.items.innerHTML = h;
  }
  function renderShop() {
    var xp = $('[data-a=xp]', ui.g), rr = $('[data-a=reroll]', ui.g);
    xp.innerHTML = A.ICON.up + '<b>' + esc(t('buyxp')) + '</b><small>' + A.ICON.coin + '4</small>';
    rr.innerHTML = A.ICON.reroll + '<b>' + esc(t('reroll')) + '</b><small>' + (run.freeRr > 0 ? '<em class="free">' + esc(t('freeRr', { n: run.freeRr })) + '</em>' : A.ICON.coin + '2') + '</small>';
    xp.disabled = run.gold < 4 || run.level >= 9; rr.disabled = run.gold < 2 && !(run.freeRr > 0);
    var have = {}; run.board.concat(run.bench.filter(Boolean)).forEach(function (u) { if (u.star === 1) have[u.id] = (have[u.id] || 0) + 1; });
    ui.cards.innerHTML = run.shop.map(function (id, i) {
      if (!id) return '<i class="card empty"></i>';
      var d = G.UNITS[id];
      return '<button class="card ' + COST[d.cost] + (run.gold < d.cost ? ' poor' : '') + (have[id] >= 2 ? ' merge' : have[id] ? ' pair' : '') + '" data-buy="' + i + '">' +
        '<span class="art"><img src="' + img(id) + '" alt=""></span>' +
        '<span class="tr-row">' + d.tr.map(function (x) { return '<i class="tr-' + x + '" title="' + esc(L(X.TR[x])) + '">' + A.traitSvg(x) + '<s>' + esc(L(X.TR[x])) + '</s></i>'; }).join('') + '</span>' +
        '<span class="nm"><b>' + esc(nm(id)) + '</b><em>' + A.ICON.coin + d.cost + '</em></span>' + (have[id] >= 2 ? '<span class="up">★★</span>' : '') + '</button>';
    }).join('');
  }
  function renderTraits() {
    var at = G.activeTraits(run.board), keys = Object.keys(at).sort(function (a, b) { return at[b].lv - at[a].lv || at[b].n - at[a].n; });
    var rl = G.relations(run, run.board);
    var html = keys.map(function (k) {
      var x = at[k], ths = G.TRAITS[k].at, tier = x.lv === 0 ? 'off' : x.lv === ths.length ? 'gold' : x.lv === 1 && ths.length > 1 ? 'bronze' : 'silver';
      return '<button class="trc ' + tier + '" data-tr="' + k + '"><span class="hex">' + A.traitSvg(k) + '</span><b>' + esc(L(X.TR[k])) + '</b><span class="pips">' + ths.map(function (n) { return '<i class="' + (x.n >= n ? 'ok' : '') + '">' + n + '</i>'; }).join('') + '</span><em>' + x.n + '</em></button>';
    }).join('');
    html += rl.friends.map(function (p) { return '<button class="relc fr" data-rel="friend"><img src="' + img(p.a) + '"><i>♥</i><img src="' + img(p.b) + '"></button>'; }).join('');
    html += rl.sulks.map(function (p) { return '<button class="relc sk" data-rel="sulk"><img src="' + img(p.a) + '"><i>💢</i><img src="' + img(p.b) + '"></button>'; }).join('');
    ui.traits.innerHTML = html || '<p class="none">' + esc(t('none')) + '</p>';
  }

  // ---------- 幸运转转机 ----------
  function renderSlot(spinning) {
    var cost = G.spinCost(run), last = run.slot, off = !!run.augOffer || (run.tokens || 0) < cost || phase !== 'plan';
    ui.spinBtn.innerHTML = '<span class="sp-gem">' + A.hex(7, 'rune') + '</span><b>' + esc(t('spin')) + '</b><small>' + A.ICON.token + cost + '</small>';
    ui.spinBtn.disabled = off; ui.lever.disabled = off;
    ui.spinBtn.classList.toggle('free', !cost);
    var lk = run.luck || 0; $('.mc-luck', ui.g).innerHTML = [0, 1, 2, 3].map(function (i) { return '<i class="' + (i < lk ? 'on' : '') + '"></i>'; }).join(''); $('.mc-luck', ui.g).title = t('luck');
    if (spinning) return;
    var g = last ? last.g : ['candy', 'coin', 'heart', 'gift', 'star', 'candy', 'moon', 'heart', 'candy'];
    ui.reels.querySelectorAll('.reel').forEach(function (n, i) { n.innerHTML = A.SYM[g[i]]; n.dataset.sym = g[i]; n.classList.toggle('dim', !last); });
    markWin(last);
  }
  function markWin(res) {
    var cells = ui.reels.querySelectorAll('.reel');
    cells.forEach(function (n) { n.className = n.className.replace(/\s?(win|t\d)/g, ''); });
    if (!res || !res.tier) return;
    cells.forEach(function (n, i) { if (res.g[i] === res.sym) n.classList.add('win', 't' + res.tier); });
  }
  function doSpin() {
    if (phase !== 'plan') return;
    if (!G.act(run, 'spin')) { if ((run.tokens || 0) < G.spinCost(run)) tip(t('tokNeed')); return; }
    persist();
    var res = run.slot, reels = ui.reels.children, keys = G.SYMS;
    phase = 'spinning'; renderSlot(true); markWin(null); ui.got.innerHTML = '';
    ui.lever.classList.remove('pull'); void ui.lever.offsetWidth; ui.lever.classList.add('pull');
    for (var i = 0; i < 9; i++) reels[i].classList.add('rolling');
    var iv = setInterval(function () { for (var i = 0; i < 9; i++) if (reels[i].classList.contains('rolling')) reels[i].innerHTML = A.SYM[keys[Math.floor(Math.random() * keys.length)]]; }, 70);
    [0, 1, 2].forEach(function (col) {
      setTimeout(function () {
        for (var row = 0; row < 3; row++) { var k = row * 3 + col; reels[k].classList.remove('rolling', 'dim'); reels[k].innerHTML = A.SYM[res.g[k]]; reels[k].classList.add('stop'); }
        if (col === 2) {
          clearInterval(iv);
          setTimeout(function () {
            ui.reels.querySelectorAll('.stop').forEach(function (n) { n.classList.remove('stop'); });
            markWin(res);
            if (res.tier >= 4) { var fl = $('.mc-flash', ui.g); fl.className = 'mc-flash t' + res.tier; void fl.offsetWidth; fl.classList.add('on'); }
            ui.got.innerHTML = res.got.map(function (x) { return '<span class="gotx">' + gotLabel(x) + '</span>'; }).join('') || '<span class="miss">…</span>';
            holdPick = !!run.augOffer; phase = 'plan'; renderAll();
            if (holdPick) setTimeout(function () { holdPick = false; renderAugPick(); }, res.tier >= 4 ? 1500 : 1000);
          }, 180);
        }
      }, 480 + col * 240);
    });
  }
  function gotLabel(x) {
    if (x[0] === 'coin') return A.ICON.coin + '+' + x[1];
    if (x[0] === 'xp') return '⬆ +' + x[1];
    if (x[0] === 'heart') return A.ICON.heart + '+' + x[1];
    if (x[0] === 'item') return itemIcon(x[1]);
    if (x[0] === 'hex') return '<span class="gx">' + A.hex(x[1], 'rune') + '</span><span class="gt t' + x[1] + '">' + x[2] + '× · ' + esc(t('tier' + x[1])) + '</span>';
    return '';
  }
  function hexName(id) { var h = X.HX[id]; return h ? (h[lang] || h.zh)[0] : id; }
  function hexDesc(id, tier) {
    var v = G.hexVals(id, tier || 1), out = [], pct = { atk: 1, hp: 1, as: 1, crit: 1, dodge: 1, exec: 1, onKill: 1, regen: 1 };
    var put = function (k, x) { if (x === true) out.push(t('d_' + k)); else if (typeof x === 'number') out.push(t('d_' + k, { v: pct[k] ? +(x * 100).toFixed(1) : x })); };
    Object.keys(v).forEach(function (k) { if (k === 'now') Object.keys(v.now).forEach(function (n) { put(n, v.now[n]); }); else put(k, v[k]); });
    return out.join(lang === 'zh' ? '，' : ' · ');
  }
  var holdPick = false;   // 刚转完先让人看清中了几个，再弹出三选一
  function renderAugPick() {
    var ov = $('.augpick', ui.g);
    if (holdPick && !ov) return;
    if (!run.augOffer) { if (ov) ov.remove(); return; }
    var key = run.augOffer.join(',');
    if (ov && ov.dataset.k === key) return;
    if (ov) ov.remove();
    var tier = run.augTier || 1;
    ov = el('div', 'augpick t' + tier, '<i class="ap-rays"></i><div class="ap-in"><div class="ap-head"><small>' + esc(t('tier' + tier)) + '</small><h2>' + esc(t('augTitle')) + '</h2><p>' + esc(t('augSub')) + '</p></div><div class="ap-cards">' +
      run.augOffer.map(function (a, i) {
        var tt = tier, up = (run.augs || []).some(function (x) { var p = G.augParse(x); return p && p.id === a; });
        return '<button class="apc t' + tt + '" data-aug="' + i + '" style="--i:' + i + '"><i class="apc-glow"></i><span class="ai">' + A.augIcon(a, tt) + '</span><em>' + esc(t('tier' + tt)) + (up ? ' · ' + esc(t('upHex')) : '') + '</em><b>' + esc(hexName(a)) + '</b><p>' + esc(hexDesc(a, tt)) + '</p></button>';
      }).join('') + '</div>' +
      (run.augRr ? '<button class="ap-rr" data-augrr="1">' + A.ICON.reroll + '<span>' + esc(t('rrHex')) + '</span></button>' : '<i class="ap-rr gone"></i>') + '</div>');
    ov.dataset.k = key;
    ui.g.appendChild(ov);
  }

  // ---------- 点击 ----------
  function onClick(e) {
    var b;
    if ((b = e.target.closest('[data-sp]'))) { speed = speed >= 3 ? 1 : speed + 1; b.textContent = speed + '×'; try { localStorage.setItem('bdd_brawl_speed', speed); } catch (er) { /* ignore */ } return; }
    if ((b = e.target.closest('[data-menu]'))) { showMenu(); return; }
    if ((b = e.target.closest('[data-augi]'))) { var pp = G.augParse(b.dataset.augi); tip(t('tier' + pp.t) + ' · ' + hexName(pp.id) + ' · ' + hexDesc(pp.id, pp.t)); return; }
    if ((b = e.target.closest('[data-help]'))) { tip(t('slotHelp')); return; }
    if ((b = e.target.closest('[data-tok]'))) { tip(t('tokHelp')); return; }
    if (phase !== 'plan') { if (e.target.closest('.u')) showInfo(e.target.closest('.u')); return; }
    if (dragJustEnded) return;
    if ((b = e.target.closest('[data-augrr]'))) { if (G.act(run, 'augrr')) { persist(); renderAugPick(); } return; }
    if ((b = e.target.closest('[data-aug]'))) { if (G.act(run, 'aug', +b.dataset.aug)) { persist(); plan(); } return; }
    if ((b = e.target.closest('[data-buy]'))) { var id0 = run.shop[+b.dataset.buy]; if (G.act(run, 'buy', +b.dataset.buy)) { b.classList.add('bought'); setTimeout(function () { plan(); }, 150); } else toast(run.gold < G.UNITS[id0].cost ? '🪙 ×' : t('hintBench')); return; }
    if ((b = e.target.closest('[data-a]'))) {
      var a = b.dataset.a;
      if (a === 'xp') { if (G.act(run, 'xp')) { plan(); var lv = $('.tb-lv', ui.g); lv.classList.remove('pulse'); void lv.offsetWidth; lv.classList.add('pulse'); } return; }
      if (a === 'reroll') { if (G.act(run, 'reroll')) { plan(); ui.cards.classList.remove('roll'); void ui.cards.offsetWidth; ui.cards.classList.add('roll'); } return; }
      if (a === 'spin') { doSpin(); return; }
      if (a === 'fight') { if (run.augOffer) { renderAugPick(); return; } doFight(); return; }
    }
    if ((b = e.target.closest('.reel'))) { tip(t('sym_' + b.dataset.sym)); return; }
    if ((b = e.target.closest('[data-tr]'))) { tip(L(X.TR[b.dataset.tr].d)); return; }
    if ((b = e.target.closest('[data-rel]'))) { tip(t(b.dataset.rel)); return; }
    if ((b = e.target.closest('[data-it]'))) { tip(itemDesc(run.items[+b.dataset.it])); return; }
    if ((b = e.target.closest('.u'))) { showInfo(b); return; }
    ui.info.hidden = true;
  }
  function tip(s) { ui.info.innerHTML = '<p>' + esc(s) + '</p>'; ui.info.hidden = false; clearTimeout(tip.t); tip.t = setTimeout(function () { ui.info.hidden = true; }, 3500); }
  function showInfo(node) {
    var uid = +node.dataset.uid, u = null;
    if (node.dataset.foe) { tip('😈 ' + ({ zh: '噩梦团子', en: 'Nightmare blob', fr: 'Boule de cauchemar' })[lang]); return; }
    run.board.concat(run.bench.filter(Boolean)).forEach(function (x) { if (x.uid === uid) u = x; });
    if (!u && fighters[uid]) u = { id: fighters[uid].id, star: fighters[uid].star, items: fighters[uid].items || [] };
    if (!u) return;
    var d = G.UNITS[u.id], m = u.star === 1 ? 1 : u.star === 2 ? 1.8 : 3.24;
    ui.info.innerHTML = '<div class="ihead ' + COST[d.cost] + '"><span class="iart"><img src="' + img(u.id) + '"></span><div><b>' + esc(nm(u.id)) + '</b>' + stars(u.star) +
      '<span class="itr">' + G.unitTraits(u).map(function (x) { return '<i>' + A.traitSvg(x) + esc(L(X.TR[x])) + '</i>'; }).join('') + '</span></div><em>' + A.ICON.coin + d.cost + '</em></div>' +
      '<p class="ab"><b>' + esc(t('ab')) + '</b>' + esc(L(X.AB[d.ab])) + '</p>' +
      '<div class="stats">' + [['❤', Math.round(d.hp * m)], ['⚔', Math.round(d.atk * m)], ['⚡', d.as], ['🎯', d.rng], ['🛡', d.arm]].map(function (s) { return '<span><i>' + s[0] + '</i>' + s[1] + '</span>'; }).join('') + '</div>' +
      (u.items.length ? '<p class="iit">' + u.items.map(function (it) { return itemIcon(it) + ' ' + esc(itemDesc(it)); }).join('<br>') + '</p>' : '') +
      (phase === 'plan' && run.board.concat(run.bench).indexOf(u) > -1 ? '<button class="sellbtn" data-sell="' + u.uid + '">' + A.ICON.coin + esc(t('sell', { n: G.sellValue(u) })) + '</button>' : '');
    ui.info.hidden = false; clearTimeout(tip.t);
    var sb = ui.info.querySelector('[data-sell]');
    if (sb) sb.onclick = function (ev) { ev.stopPropagation(); if (G.act(run, 'sell', +sb.dataset.sell)) { ui.info.hidden = true; plan(); } };
  }
  function showMenu() {
    ui.info.innerHTML = '<button class="sellbtn" data-quit>' + esc(t('quit')) + '</button>';
    ui.info.hidden = false;
    ui.info.querySelector('[data-quit]').onclick = function () { persist(); title(); };
  }

  // ---------- 拖动（坐标换算到 1280×720 舞台里） ----------
  var drag = null, dragJustEnded = false;
  function onDown(e) {
    if (phase !== 'plan' || e.button > 0) return;
    var u = e.target.closest('.u'), it = e.target.closest('[data-it]');
    if (!u && !it) return;
    drag = { x0: e.clientX, y0: e.clientY, uid: u ? +u.dataset.uid : null, it: it ? +it.dataset.it : null, src: u || it, ghost: null, moved: false };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp, { once: true });
  }
  function onMove(e) {
    if (!drag) return;
    if (!drag.moved && Math.abs(e.clientX - drag.x0) + Math.abs(e.clientY - drag.y0) < 8) return;
    if (!drag.moved) {
      drag.moved = true;
      drag.ghost = el('div', 'ghost', drag.uid != null ? '<img src="' + drag.src.querySelector('img').getAttribute('src') + '">' : drag.src.innerHTML);
      ui.g.appendChild(drag.ghost); drag.src.classList.add('lifted');
      ui.g.classList.add(drag.uid != null ? 'dragging-u' : 'dragging-it');
      if (drag.uid != null) { var u = findUnit(drag.uid); if (u) ui.sell.innerHTML = A.ICON.coin + esc(t('sell', { n: G.sellValue(u) })); }
    }
    var p = toStage(e.clientX, e.clientY);
    drag.ghost.style.transform = 'translate(' + (p.x - 45) + 'px,' + (p.y - 70) + 'px)';
    var over = hit(e.clientX, e.clientY);
    ui.g.querySelectorAll('.over').forEach(function (n) { n.classList.remove('over'); });
    if (over) over.classList.add('over');
  }
  function findUnit(uid) { var r = null; run.board.concat(run.bench.filter(Boolean)).forEach(function (u) { if (u.uid === uid) r = u; }); return r; }
  function hit(x, y) {
    var gh = drag && drag.ghost; if (gh) gh.style.display = 'none';
    var n = document.elementFromPoint(x, y);
    if (gh) gh.style.display = '';
    if (!n) return null;
    if (drag.uid != null) {
      var cell = n.closest('.cell.mine'); if (cell) return cell;
      var unit = n.closest('.units .u.mine'); if (unit) return ui.cells.querySelector('.cell[data-r="' + unit.dataset.r + '"][data-c="' + unit.dataset.c + '"]');
      var slot = n.closest('.slot'); if (slot) return slot;
      if (n.closest('.shop')) return ui.sell;
      return null;
    }
    var t2 = n.closest('.u'); return t2 && !t2.dataset.foe ? t2 : null;
  }
  function onUp(e) {
    window.removeEventListener('pointermove', onMove);
    if (!drag) return;
    var d = drag;
    if (!d.moved) { drag = null; return; }
    dragJustEnded = true; setTimeout(function () { dragJustEnded = false; }, 50);
    var target = hit(e.clientX, e.clientY);
    drag = null; d.ghost.remove();
    ui.g.classList.remove('dragging-u', 'dragging-it');
    ui.g.querySelectorAll('.over,.lifted').forEach(function (n) { n.classList.remove('over', 'lifted'); });
    if (d.uid != null) {
      if (!target) return;
      var ok = false;
      if (target === ui.sell) ok = G.act(run, 'sell', d.uid);
      else if (target.classList.contains('cell')) { ok = G.act(run, 'move', d.uid, { r: +target.dataset.r, c: +target.dataset.c }); if (!ok && run.board.length >= G.slots(run)) toast(t('hintFull')); }
      else if (target.classList.contains('slot')) ok = G.act(run, 'move', d.uid, { bench: +target.dataset.b });
      if (ok) plan();
    } else if (d.it != null) {
      if (target && target.dataset.uid) { if (G.act(run, 'equip', d.it, +target.dataset.uid)) plan(); else toast(run.items[d.it] === 'peace' ? t('peaceUse') : '✋'); }
    }
  }

  // ================= 战斗播放 =================
  var fighters = {};
  function doFight() {
    if (!run.board.length) { toast(t('hintEmpty')); return; }
    var res = G.fight(run);
    if (!res) return;
    persist();
    phase = 'battle';
    ui.info.hidden = true;
    ui.g.classList.add('fighting');
    renderSlot();
    play(res);
  }
  var curLoot = {};
  function play(res) {
    fighters = {}; curLoot = res.loot || {};
    ui.units.innerHTML = '';
    var tm = 0, tf = 0;
    res.start.forEach(function (f) {
      var foe = f.side === 1, kind = foe ? f.id.slice(4) : null;
      var n = el('div', 'u ' + (foe ? 'foe k-' + kind : 'mine s' + f.star));
      n.dataset.uid = f.uid; if (foe) n.dataset.foe = kind;
      n.innerHTML = (foe ? '<div class="spr"><i class="sh"></i>' + A.foe(kind) + '</div>' : sprite({ id: f.id, star: f.star, items: f.items || [] }, { sulk: f.sulk, friend: f.friend }));
      n.querySelector('.spr').insertAdjacentHTML('beforeend', '<b class="bar"><i class="hpb"></i><i class="shb"></i></b>');
      ui.units.appendChild(n); place(n, f.r, f.c, true);
      fighters[f.uid] = { n: n, s: n.querySelector('.spr'), hp: f.hp, max: f.hp, shield: f.shield || 0, id: f.id, star: f.star, items: f.items, r: f.r, c: f.c, side: f.side };
      if (foe) tf += f.hp; else tm += f.hp;
      bar(fighters[f.uid]);
    });
    renderPower(tm, tf);
    var i = 0, ev = res.ev, tk = 0, last = performance.now(), endAt = null, step;
    step = function (now) {
      var dt = Math.min(.1, (now - last) / 1000); last = now;
      tk += dt * 20 * speed;
      while (i < ev.length && ev[i][0] <= tk) handle(ev[i++]);
      if (i >= ev.length && endAt === null) endAt = now + 900;
      if (endAt !== null && now >= endAt) { finish(res); return; }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  function livePower() { var m = 0, f = 0; Object.keys(fighters).forEach(function (k) { var x = fighters[k]; if (x.hp > 0) { if (x.side) f += x.hp; else m += x.hp; } }); renderPower(m, f); }
  function bar(f) {
    var hp = Math.max(0, f.hp), tot = Math.max(f.max, hp + f.shield);
    f.n.querySelector('.hpb').style.width = (hp / tot * 100) + '%';
    var sh = f.n.querySelector('.shb'); sh.style.left = (hp / tot * 100) + '%'; sh.style.width = (f.shield / tot * 100) + '%';
  }
  function cellXY(r, c) { var R = cellRect(r, c); return { x: R.x, y: R.bottom - R.w * .55 }; }
  function float(f, text, cls) { var n = el('span', 'num ' + (cls || ''), text); n.style.setProperty('--jx', (Math.random() * 30 - 15).toFixed(0) + '%'); f.s.appendChild(n); setTimeout(function () { n.remove(); }, 900); }
  function loot(f) {   // 打倒的怪：金币（Boss 还有海克斯币）从它身上蹦出来
    var kind = f.id.slice(4), g = G.KILL_GOLD[kind] || 1, p = cellXY(f.r, f.c), extra = (curLoot[f.uid] || []).map(function (d) { return '<span class="lx">' + dropIcon(d) + '</span>'; }).join('');
    var n = el('span', 'loot k-' + kind, '<span class="lg">' + A.ICON.coin + '+' + g + '</span>' + (extra ? '<span class="lxs">' + extra + '</span>' : ''));
    n.style.left = p.x + 'px'; n.style.top = p.y + 'px'; ui.fx.appendChild(n); setTimeout(function () { n.remove(); }, 1300);
  }
  function burst(f, cls) { var n = el('i', 'burst ' + (cls || '')); f.s.appendChild(n); setTimeout(function () { n.remove(); }, 500); }
  function handle(e) {
    var k = e[1], f = fighters[e[2]];
    if (!f) return;
    if (k === 'mv') { f.r = e[3]; f.c = e[4]; place(f.n, f.r, f.c); }
    else if (k === 'atk') {
      var to = fighters[e[3]]; if (!to) return;
      f.n.style.setProperty('--dx', Math.sign(to.c - f.c)); f.n.style.setProperty('--dy', Math.sign(to.r - f.r));
      f.n.classList.remove('hitting'); void f.n.offsetWidth; f.n.classList.add('hitting');
      if (Math.max(Math.abs(to.r - f.r), Math.abs(to.c - f.c)) > 1) {
        var a = cellXY(f.r, f.c), b = cellXY(to.r, to.c), p = el('i', 'shot ' + (f.side ? 'foe' : 'mine'));
        p.style.left = a.x + 'px'; p.style.top = a.y + 'px'; ui.fx.appendChild(p);
        requestAnimationFrame(function () { p.style.transform = 'translate(' + (b.x - a.x) + 'px,' + (b.y - a.y) + 'px) scale(.7)'; });
        setTimeout(function () { p.remove(); }, 260 / speed);
      }
      if (e[5]) float(to, '!', 'crit');
    }
    else if (k === 'hit') { f.hp -= e[3]; f.shield = e[5] || 0; bar(f); float(f, Math.round(e[3]), f.side ? 'dmg' : 'hurt'); burst(f, f.side ? 'p' : 'v'); livePower(); }
    else if (k === 'heal') { f.hp = Math.min(f.max, f.hp + e[3]); bar(f); float(f, '+' + Math.round(e[3]), 'heal'); livePower(); }
    else if (k === 'shield') { f.shield = e[3]; bar(f); }
    else if (k === 'dodge') float(f, 'miss', 'miss');
    else if (k === 'stun') { f.n.classList.add('stunned'); setTimeout(function () { f.n.classList.remove('stunned'); }, e[3] * 1000 / speed); }
    else if (k === 'cast' || k === 'buff') { f.n.classList.remove('casting'); void f.n.offsetWidth; f.n.classList.add('casting'); }
    else if (k === 'die') { f.n.classList.add('dead'); f.hp = 0; livePower(); if (f.side === 1) loot(f); }
  }
  function finish(res) {
    ui.banner.innerHTML = '<div class="bn-in ' + (res.win ? 'win' : 'lose') + '"><div class="rib">' + esc(res.win ? t('win') : t('lose', { n: res.lose })) + '</div>' +
      (res.drops.length ? '<p class="drops">' + esc(t('drops')) + res.drops.map(function (d) { return '<span class="drop" title="' + esc(dropName(d)) + '">' + dropIcon(d) + '</span>'; }).join('') + '</p>' : '') +
      (run.over ? '' : '<p class="inc">' + A.ICON.coin + '+' + res.income + (res.tokens ? '<span class="tk">' + A.ICON.token + '+' + res.tokens + '</span>' : '') + '</p>') +
      (run.over ? '' : '<p class="kl">' + esc(t('killLine', { a: res.kills.blob + res.kills.spike, b: res.kills.big, c: res.kills.chief + res.kills.king })) + '</p>') + '</div>';
    ui.banner.hidden = false;
    if (res.win) confetti();
    if (run.over) { setTimeout(gameOver, 1400); return; }
    setTimeout(function () { if (phase === 'battle') plan(true); }, 1600);
  }
  function confetti() {
    for (var i = 0; i < 30; i++) {
      var c = el('i', 'conf'); c.style.left = (20 + Math.random() * 60) + '%'; c.style.setProperty('--d', (Math.random() * .4) + 's'); c.style.setProperty('--x', (Math.random() * 240 - 120) + 'px');
      c.style.background = ['#ffd45e', '#ff8fb3', '#b9a8ff', '#8ee6ff', '#fff'][i % 5];
      ui.banner.appendChild(c);
    }
  }
  function gameOver() {
    phase = 'over';
    try { localStorage.removeItem(SAVE); } catch (e) { /* ignore */ }
    var best = 0; try { best = +localStorage.getItem(BEST) || 0; } catch (e) { /* ignore */ }
    ui.banner.innerHTML = '<div class="bn-in over panel"><div class="rib dark">' + esc(t('over')) + '</div><p class="big-n">' + run.wave + '</p><p>' + esc(t('reached', { n: run.wave })) + '</p>' + (best ? '<p class="best">🏆 ' + esc(t('best', { n: best })) + '</p>' : '') +
      '<div class="bn-row"><button class="btn-gold" data-again><b>' + esc(t('again')) + '</b></button><button class="btn-plum" data-home><b>' + esc(t('home')) + '</b></button></div></div>';
    ui.banner.hidden = false;
    ui.banner.querySelector('[data-again]').onclick = function () { start(null); };
    ui.banner.querySelector('[data-home]').onclick = title;
  }

  document.documentElement.lang = lang;
  document.title = t('title');
  title();
  window.BDD_BRAWL = { _run: function () { return run; }, _phase: function () { return phase; } };   // 测试用
})();
