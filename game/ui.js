/* 布兜兜大作战：游戏画面（电脑版 exe 和手机 App 共用；网站上不放）
 * 风格：梦境夜空 —— 星空里漂着一座云朵岛（带透视的棋盘），布兜兜立在上面；界面是液态玻璃 + 金色点缀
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
  function itemDesc(it) { if (it.indexOf('helm_') === 0) return t('helmUse') + ' · ' + L(X.TR[it.slice(5)]); return L(X.IT[it]); }
  function stars(n) { return '<i class="st s' + n + '">' + (n === 3 ? '★★★' : n === 2 ? '★★' : '★') + '</i>'; }
  var COST = ['', 'c1', 'c2', 'c3', 'c4', 'c5'];

  var app = el('div', 'app'); document.body.appendChild(app);
  // 背景：星空 + 月亮 + 慢慢飘的云（标题和对局共用）
  var sky = el('div', 'sky', '<i class="moon"></i><i class="stars s1"></i><i class="stars s2"></i><i class="cloud c1"></i><i class="cloud c2"></i><i class="cloud c3"></i><i class="glow"></i>');
  document.body.insertBefore(sky, app);
  var run = null, phase = 'title', speed = 1;
  try { speed = +localStorage.getItem('bdd_brawl_speed') || 1; } catch (e) { /* ignore */ }

  // ================= 标题 =================
  function title() {
    phase = 'title'; document.body.classList.remove('ingame');
    var saved = null; try { saved = JSON.parse(localStorage.getItem(SAVE) || 'null'); } catch (e) { saved = null; }
    var best = 0; try { best = +localStorage.getItem(BEST) || 0; } catch (e) { /* ignore */ }
    var cast = ['bunny', 'panda', 'secret_sheep', 'siamese', 'dog'];
    app.innerHTML = '<div class="title">' +
      '<div class="logo"><span class="l1">' + esc(t('title')) + '</span><span class="l2">' + esc(t('sub')) + '</span></div>' +
      '<div class="island"><div class="isle"></div><div class="cast">' + cast.map(function (id, i) { return '<img src="' + img(id) + '" style="--i:' + i + '" alt="">'; }).join('') + '</div>' +
      '<div class="raid">' + A.foe('blob') + A.foe('spike') + A.foe('big') + '</div></div>' +
      '<div class="menu-col">' +
      (saved && !saved.over ? '<button class="btn-main" data-a="cont"><b>' + esc(t('cont')) + '</b><small>' + esc(t('wave', { n: saved.wave })) + '</small></button>' : '') +
      '<button class="' + (saved && !saved.over ? 'btn-glass' : 'btn-main') + '" data-a="new"><b>' + esc(t('start')) + '</b></button>' +
      '<div class="row"><button class="btn-glass sm" disabled>' + esc(t('rank')) + '<small>' + esc(t('soon')) + '</small></button><button class="btn-glass sm" disabled>' + esc(t('rooms')) + '<small>' + esc(t('soon')) + '</small></button></div>' +
      (best ? '<p class="best"><span>' + esc(t('best', { n: best })) + '</span></p>' : '') +
      (BACK || PLAT === 'desk' ? '<button class="link" data-a="exit">' + esc(t('back')) + '</button>' : '') + '</div></div>';
    app.querySelector('[data-a=new]').onclick = function () { start(null); };
    var c = app.querySelector('[data-a=cont]'); if (c) c.onclick = function () { start(saved); };
    var x = app.querySelector('[data-a=exit]'); if (x) x.onclick = exit;
  }
  function exit() { if (BACK) location.href = BACK; else window.close(); }

  // ================= 一局 =================
  function start(saved) {
    run = saved ? G.load(saved) : G.newRun((Math.random() * 4294967296) >>> 0, { madeUp: madeUp });
    if (saved) madeUp.forEach(function (k) { if (run.madeUp.indexOf(k) < 0) run.madeUp.push(k); });
    buildGame(); plan(true);
  }
  function persist() { try { localStorage.setItem(SAVE, JSON.stringify(G.save(run))); if (run.best > (+localStorage.getItem(BEST) || 0)) localStorage.setItem(BEST, run.best); } catch (e) { /* ignore */ } }

  var ui = {};
  function buildGame() {
    app.innerHTML = ''; document.body.classList.add('ingame');
    var g = el('div', 'game');
    g.innerHTML =
      '<header class="hud">' +
        '<div class="h-wave"><small></small><b></b></div>' +
        '<div class="h-stat hp">' + A.ICON.heart + '<b></b></div>' +
        '<div class="h-stat gold">' + A.ICON.coin + '<b></b></div>' +
        '<div class="h-lv"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" class="tr"/><circle cx="20" cy="20" r="16" class="pr"/></svg><b></b></div>' +
        '<button class="h-btn sp" data-sp></button><button class="h-btn" data-menu>' + A.ICON.menu + '</button>' +
      '</header>' +
      '<aside class="traits"></aside>' +
      '<main class="arena"><div class="field"><i class="ground"></i><i class="divider"></i><div class="cells"></div><div class="units"></div><div class="fx"></div></div><div class="hint"></div><div class="augbar"></div></main>' +
      '<section class="slotm"><div class="sm-frame"><div class="sm-top"><b>' + esc(t('slotTitle')) + '</b><span class="sm-pity"></span></div><div class="reels"></div><svg class="sm-lines" viewBox="0 0 300 300" preserveAspectRatio="none"></svg></div>' +
        '<button class="sm-go" data-a="spin"></button><div class="sm-got"></div></section>' +
      '<section class="tray"><div class="bench"></div><div class="items"></div></section>' +
      '<footer class="shopbar"><button class="sb xp" data-a="xp"></button><div class="cards"></div><button class="sb rr" data-a="reroll"></button><button class="sb go" data-a="fight"></button><div class="sellzone"></div></footer>' +
      '<div class="info" hidden></div><div class="banner" hidden></div><div class="intro"></div><div class="toast"></div>';
    app.appendChild(g);
    ui = { g: g, board: $('.field', g), cells: $('.cells', g), reels: $('.reels', g), smLines: $('.sm-lines', g), smGo: $('.sm-go', g), smGot: $('.sm-got', g), augbar: $('.augbar', g), units: $('.units', g), fx: $('.fx', g), hint: $('.hint', g), bench: $('.bench', g), items: $('.items', g), cards: $('.cards', g), traits: $('.traits', g),
           info: $('.info', g), banner: $('.banner', g), intro: $('.intro', g), toast: $('.toast', g), shopbar: $('.shopbar', g), sell: $('.sellzone', g) };
    var ch = '';
    for (var r = 0; r < G.ROWS; r++) for (var c = 0; c < G.COLS; c++) ch += '<i class="cell' + (c < G.MY_COLS ? ' mine' : ' foe') + ((r + c) % 2 ? ' alt' : '') + '" data-r="' + r + '" data-c="' + c + '"></i>';
    var rl = ''; for (var k = 0; k < 9; k++) rl += '<i class="reel" data-k="' + k + '"></i>';
    ui.cells.innerHTML = ch; ui.reels.innerHTML = rl;
    g.addEventListener('click', onClick);
    g.addEventListener('pointerdown', onDown);
    $('[data-sp]', g).textContent = speed + '×';
    window.addEventListener('resize', layout);
    layout(); requestAnimationFrame(layout); setTimeout(layout, 300);
  }
  var GEO = null;
  function layout() {
    if (!ui.board) return;
    var f = ui.board.getBoundingClientRect(), W = f.width, H = f.height;
    // 每一条纵深越靠后越小（透视）：缩放 .8 → 1；格子宽 cw，行距 lh
    var cw = Math.min(W / 8.4, H / (4 * .9 + 1.6)), lh = cw * .9;
    lh = Math.max(lh, Math.min(cw * 1.2, (H - cw * 1.6) / 4.2));          // 竖着的空间多：纵深拉开一点，别挤在一起
    var total = lh * 4 + cw * 1.25, top = Math.max(cw * 1.05, (H - total) / 2 + cw * 1.05);
    GEO = { W: W, H: H, cw: cw, lh: lh, top: top };
    ui.g.style.setProperty('--cell', Math.round(cw) + 'px');
    ui.cells.querySelectorAll('.cell').forEach(function (n) {
      var R = cellRect(+n.dataset.r, +n.dataset.c);
      n.style.left = (R.x - R.w * .46) + 'px'; n.style.top = (R.bottom - lh * .86) + 'px'; n.style.width = (R.w * .92) + 'px'; n.style.height = (lh * .8) + 'px';
    });
    var d = ui.board.querySelector('.divider'); d.style.left = (W / 2) + 'px'; d.style.top = (top - lh * .9) + 'px'; d.style.height = (lh * 4 + lh * .4) + 'px';
    var gr = ui.board.querySelector('.ground'); gr.style.top = (top - lh * 1.15) + 'px'; gr.style.height = (lh * 4.5) + 'px';
    placeAll(true);
  }
  function laneScale(r) { return .8 + r * .067; }
  function cellRect(r, c) {
    if (!GEO) return null;
    var k = laneScale(r), w = GEO.cw * k, x = GEO.W / 2 + (c - 3.5) * w, bottom = GEO.top + r * GEO.lh + GEO.lh * .2;
    return { x: x, y: bottom - GEO.lh * .45, bottom: bottom, w: w };
  }
  function place(n, r, c, instant) {
    var R = cellRect(r, c); if (!R) return;
    var w = R.w * 1.06;
    if (instant) n.style.transition = 'none';
    n.style.width = w + 'px'; n.style.height = w + 'px';
    n.style.left = (R.x - w / 2) + 'px'; n.style.top = (R.bottom - w * .95) + 'px';
    n.style.zIndex = 10 + r * 10;
    n.dataset.r = r; n.dataset.c = c;
    if (instant) { void n.offsetWidth; n.style.transition = ''; }
  }
  function placeAll(instant) {
    if (!ui.units) return;
    ui.units.querySelectorAll('.u').forEach(function (n) { if (n.dataset.r != null) place(n, +n.dataset.r, +n.dataset.c, instant); });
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
    var boss = run.wave % 5 === 0;
    ui.intro.className = 'intro on' + (boss ? ' boss' : '');
    ui.intro.innerHTML = '<div><small>' + esc(boss ? t('boss') : t('title')) + '</small><b>' + esc(t('wave', { n: run.wave })) + '</b></div>';
    clearTimeout(waveIntro.t); waveIntro.t = setTimeout(function () { ui.intro.className = 'intro'; }, 1500);
  }
  function renderAll() {
    var boss = run.wave % 5 === 0;
    $('.h-wave small', ui.g).textContent = boss ? '👑 ' + t('boss') : t('title');
    $('.h-wave b', ui.g).textContent = t('wave', { n: run.wave });
    $('.hp b', ui.g).textContent = run.hp;
    $('.gold b', ui.g).textContent = run.gold;
    $('.h-lv b', ui.g).textContent = run.level;
    var p = run.level >= 9 ? 1 : run.xp / G.XP_NEED[run.level], C = 2 * Math.PI * 16;
    var pr = $('.h-lv .pr', ui.g); pr.style.strokeDasharray = C; pr.style.strokeDashoffset = C * (1 - p);
    renderUnits(); renderBench(); renderItems(); renderShop(); renderTraits(); renderSlot(); renderAugs();
    var n = run.board.length, max = G.slots(run);
    ui.hint.innerHTML = '<span class="cap' + (n >= max ? ' full' : '') + '">' + n + ' / ' + max + '</span>' + (n ? '' : '<span class="tip">' + esc(t('hintDrag')) + '</span>');
  }
  // ---------- 幸运转转机（老虎机抽强化） ----------
  function renderSlot(spinning) {
    var cost = G.spinCost(run), last = run.slot;
    ui.smGo.innerHTML = '<b>' + esc(t('spin')) + '</b><small>' + (cost ? A.ICON.coin + cost : esc(t('free'))) + '</small>';
    ui.smGo.disabled = !!run.augOffer || run.gold < cost || phase !== 'plan';
    ui.smGo.classList.toggle('free', !cost);
    $('.sm-pity', ui.g).textContent = run.pity >= 2 ? '✨ ' + t('pity') : '';
    if (spinning) return;
    var g = last ? last.g : ['coin', 'xp', 'gift', 'heart', 'wild', 'helm', 'xp', 'coin', 'gift'];
    ui.reels.querySelectorAll('.reel').forEach(function (n, i) { n.innerHTML = A.SYM[g[i]]; n.dataset.sym = g[i]; n.classList.toggle('dim', !last); });
    drawLines(last ? last.hits : []);
  }
  function drawLines(hits) {
    var P = [[50, 50], [150, 50], [250, 50], [50, 150], [150, 150], [250, 150], [50, 250], [150, 250], [250, 250]];
    ui.smLines.innerHTML = hits.map(function (h) { var L = G.LINES[h.line]; return '<polyline points="' + L.map(function (i) { return P[i].join(','); }).join(' ') + '"/>'; }).join('');
    ui.reels.querySelectorAll('.reel').forEach(function (n) { n.classList.remove('win'); });
    hits.forEach(function (h) { G.LINES[h.line].forEach(function (i) { ui.reels.children[i].classList.add('win'); }); });
  }
  function doSpin() {
    if (!G.act(run, 'spin')) { if (run.gold < G.spinCost(run)) toast('🪙 ×'); return; }
    persist();
    var res = run.slot, reels = ui.reels.children, keys = G.SYMS, spinning = true;
    phase = 'spinning'; renderSlot(true); ui.smGo.disabled = true; drawLines([]); ui.smGot.innerHTML = '';
    for (var i = 0; i < 9; i++) reels[i].classList.add('rolling');
    var iv = setInterval(function () { for (var i = 0; i < 9; i++) if (reels[i].classList.contains('rolling')) reels[i].innerHTML = A.SYM[keys[Math.floor(Math.random() * keys.length)]]; }, 70);
    [0, 1, 2].forEach(function (col) {
      setTimeout(function () {
        for (var row = 0; row < 3; row++) { var k = row * 3 + col; reels[k].classList.remove('rolling', 'dim'); reels[k].innerHTML = A.SYM[res.g[k]]; reels[k].classList.add('stop'); }
        if (col === 2) {
          clearInterval(iv); spinning = false;
          setTimeout(function () {
            ui.reels.querySelectorAll('.stop').forEach(function (n) { n.classList.remove('stop'); });
            drawLines(res.hits);
            ui.smGot.innerHTML = res.got.map(function (x) { return '<span class="gotx">' + gotLabel(x) + '</span>'; }).join('');
            phase = 'plan'; renderAll();
          }, 180);
        }
      }, 520 + col * 260);
    });
  }
  function gotLabel(x) {
    if (x[0] === 'coin') return A.ICON.coin + '+' + x[1];
    if (x[0] === 'xp') return '⬆ +' + x[1] + ' XP';
    if (x[0] === 'heart') return A.ICON.heart + '+' + x[1];
    if (x[0] === 'item') return itemIcon(x[1]);
    if (x[0] === 'aug') return '✨';
    return '';
  }
  // ---------- 大强化 ----------
  function renderAugs() {
    ui.augbar.innerHTML = (run.augs || []).map(function (a) { return '<button class="augchip" data-augi="' + a + '" title="' + esc(t('aug_' + a)) + '">' + A.AUG_ICON[a] + '</button>'; }).join('');
    var ov = $('.augpick', ui.g);
    if (!run.augOffer) { if (ov) ov.remove(); return; }
    if (ov) return;
    ov = el('div', 'augpick', '<div class="ap-in"><div class="rib">' + esc(t('augTitle')) + '</div><p>' + esc(t('augSub')) + '</p><div class="ap-cards">' +
      run.augOffer.map(function (a, i) { return '<button class="apc" data-aug="' + i + '"><span class="ai">' + A.AUG_ICON[a] + '</span><b>' + esc(t('aug_' + a)) + '</b></button>'; }).join('') + '</div></div>');
    ui.g.appendChild(ov);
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
    ui.units.innerHTML = run.board.map(function (u) {
      return '<div class="u mine s' + u.star + '" data-uid="' + u.uid + '" data-r="' + u.r + '" data-c="' + u.c + '">' + sprite(u, rm[u.id]) + '</div>';
    }).join('');
    placeAll(true);
  }
  function renderBench() {
    var html = '';
    for (var i = 0; i < G.BENCH; i++) { var u = run.bench[i]; html += '<i class="slot" data-b="' + i + '">' + (u ? '<div class="u bn s' + u.star + '" data-uid="' + u.uid + '">' + sprite(u) + '</div>' : '') + '</i>'; }
    ui.bench.innerHTML = html;
  }
  function renderItems() {
    ui.items.innerHTML = run.items.map(function (it, i) { return '<button class="it" data-it="' + i + '" title="' + esc(itemDesc(it)) + '">' + itemIcon(it) + '</button>'; }).join('');
    ui.items.classList.toggle('empty', !run.items.length);
  }
  function renderShop() {
    var xp = $('[data-a=xp]', ui.g), rr = $('[data-a=reroll]', ui.g), go = $('[data-a=fight]', ui.g);
    xp.innerHTML = A.ICON.up + '<b>' + esc(t('buyxp')) + '</b><small>' + A.ICON.coin + '4</small>';
    rr.innerHTML = A.ICON.reroll + '<b>' + esc(t('reroll')) + '</b><small>' + A.ICON.coin + '2</small>';
    go.innerHTML = A.ICON.sword + '<b>' + esc(t('fight')) + '</b>';
    xp.disabled = run.gold < 4 || run.level >= 9; rr.disabled = run.gold < 2;
    var have = {}; run.board.concat(run.bench.filter(Boolean)).forEach(function (u) { if (u.star === 1) have[u.id] = (have[u.id] || 0) + 1; });
    ui.cards.innerHTML = run.shop.map(function (id, i) {
      if (!id) return '<i class="card empty"></i>';
      var d = G.UNITS[id];
      return '<button class="card ' + COST[d.cost] + (run.gold < d.cost ? ' poor' : '') + (have[id] >= 2 ? ' merge' : have[id] ? ' pair' : '') + '" data-buy="' + i + '">' +
        '<span class="art"><img src="' + img(id) + '" alt=""></span>' +
        '<span class="tr-row">' + d.tr.map(function (x) { return '<i class="tr-' + x + '" title="' + esc(L(X.TR[x])) + '">' + A.traitSvg(x) + '</i>'; }).join('') + '</span>' +
        '<span class="nm"><b>' + esc(nm(id)) + '</b><em>' + A.ICON.coin + d.cost + '</em></span>' +
        (have[id] >= 2 ? '<span class="up">★★</span>' : '') + '</button>';
    }).join('');
  }
  function renderTraits() {
    var at = G.activeTraits(run.board), keys = Object.keys(at).sort(function (a, b) { return at[b].lv - at[a].lv || at[b].n - at[a].n; });
    var rl = G.relations(run, run.board);
    var html = keys.map(function (k) {
      var x = at[k], ths = G.TRAITS[k].at, tier = x.lv === 0 ? 'off' : x.lv === ths.length ? 'gold' : x.lv === 1 && ths.length > 1 ? 'bronze' : 'silver';
      return '<button class="trc ' + tier + ' tr-' + k + '" data-tr="' + k + '"><span class="hex">' + A.traitSvg(k) + '</span><span class="txt"><b>' + esc(L(X.TR[k])) + '</b><span class="pips">' + ths.map(function (n) { return '<i class="' + (x.n >= n ? 'ok' : '') + '">' + n + '</i>'; }).join('<s>›</s>') + '</span></span><em>' + x.n + '</em></button>';
    }).join('');
    html += rl.friends.map(function (p) { return '<button class="relc fr" data-rel="friend"><img src="' + img(p.a) + '"><i>♥</i><img src="' + img(p.b) + '"></button>'; }).join('');
    html += rl.sulks.map(function (p) { return '<button class="relc sk" data-rel="sulk"><img src="' + img(p.a) + '"><i>💢</i><img src="' + img(p.b) + '"></button>'; }).join('');
    ui.traits.innerHTML = html || '<p class="tr-none">' + esc(t('none')) + '</p>';
  }

  // ---------- 点击 ----------
  function onClick(e) {
    var b;
    if ((b = e.target.closest('[data-sp]'))) { speed = speed >= 3 ? 1 : speed + 1; b.textContent = speed + '×'; try { localStorage.setItem('bdd_brawl_speed', speed); } catch (er) { /* ignore */ } return; }
    if ((b = e.target.closest('[data-menu]'))) { showMenu(); return; }
    if ((b = e.target.closest('[data-aug]'))) { if (G.act(run, 'aug', +b.dataset.aug)) { persist(); plan(); } return; }
    if ((b = e.target.closest('[data-augi]'))) { tip(t('aug_' + b.dataset.augi)); return; }
    if (phase !== 'plan') { if (e.target.closest('.u')) showInfo(e.target.closest('.u')); return; }
    if (dragJustEnded) return;
    if ((b = e.target.closest('[data-buy]'))) { var id0 = run.shop[+b.dataset.buy]; if (G.act(run, 'buy', +b.dataset.buy)) { b.classList.add('bought'); setTimeout(function () { plan(); }, 160); } else toast(run.gold < G.UNITS[id0].cost ? '🪙 ×' : t('hintBench')); return; }
    if ((b = e.target.closest('[data-a]'))) {
      var a = b.dataset.a;
      if (a === 'xp') { if (G.act(run, 'xp')) { plan(); $('.h-lv', ui.g).classList.remove('pulse'); void ui.g.offsetWidth; $('.h-lv', ui.g).classList.add('pulse'); } return; }
      if (a === 'reroll') { if (G.act(run, 'reroll')) { plan(); ui.cards.classList.remove('roll'); void ui.cards.offsetWidth; ui.cards.classList.add('roll'); } return; }
      if (a === 'fight') { if (run.augOffer) { renderAugs(); return; } doFight(); return; }
      if (a === 'spin') { doSpin(); return; }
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
      '<span class="itr">' + G.unitTraits(u).map(function (x) { return '<i class="tr-' + x + '">' + A.traitSvg(x) + esc(L(X.TR[x])) + '</i>'; }).join('') + '</span></div><em>' + A.ICON.coin + d.cost + '</em></div>' +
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

  // ---------- 拖动 ----------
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
      var src = drag.uid != null ? drag.src.querySelector('img') : drag.src, r = src.getBoundingClientRect();
      drag.ghost = el('div', 'ghost', drag.uid != null ? '<img src="' + drag.src.querySelector('img').getAttribute('src') + '">' : drag.src.innerHTML);
      drag.ghost.style.width = Math.max(56, r.width) + 'px'; drag.ghost.style.height = Math.max(56, r.height) + 'px';
      document.body.appendChild(drag.ghost); drag.src.classList.add('lifted');
      ui.g.classList.add(drag.uid != null ? 'dragging-u' : 'dragging-it');
      if (drag.uid != null) { var u = findUnit(drag.uid); if (u) ui.sell.innerHTML = A.ICON.coin + esc(t('sell', { n: G.sellValue(u) })); }
    }
    drag.ghost.style.transform = 'translate(' + (e.clientX - drag.ghost.offsetWidth / 2) + 'px,' + (e.clientY - drag.ghost.offsetHeight * .7) + 'px)';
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
      if (n.closest('.shopbar')) return ui.sell;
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
    drag = null;
    d.ghost.remove();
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
  var fighters = {}, playing = null;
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
  function play(res) {
    fighters = {};
    ui.units.innerHTML = '';
    res.start.forEach(function (f) {
      var foe = f.side === 1, kind = foe ? f.id.slice(4) : null;
      var n = el('div', 'u ' + (foe ? 'foe k-' + kind : 'mine s' + f.star));
      n.dataset.uid = f.uid; if (foe) n.dataset.foe = kind;
      n.dataset.r = f.r; n.dataset.c = f.c;
      n.innerHTML = (foe ? '<div class="spr"><i class="sh"></i>' + A.foe(kind) + '</div>' : sprite({ id: f.id, star: f.star, items: f.items || [] }, { sulk: f.sulk, friend: f.friend }));
      n.querySelector('.spr').insertAdjacentHTML('beforeend', '<b class="bar"><i class="hpb"></i><i class="shb"></i></b>');
      ui.units.appendChild(n); place(n, f.r, f.c, true);
      fighters[f.uid] = { n: n, s: n.querySelector('.spr'), hp: f.hp, max: f.hp, shield: f.shield || 0, id: f.id, star: f.star, items: f.items, r: f.r, c: f.c, side: f.side };
      bar(fighters[f.uid]);
    });
    var i = 0, ev = res.ev, tk = 0, last = performance.now(), endAt = null;
    playing = function (now) {
      var dt = Math.min(.1, (now - last) / 1000); last = now;
      tk += dt * 20 * speed;
      while (i < ev.length && ev[i][0] <= tk) handle(ev[i++]);
      if (i >= ev.length && endAt === null) endAt = now + 900;
      if (endAt !== null && now >= endAt) { playing = null; finish(res); return; }
      requestAnimationFrame(playing);
    };
    requestAnimationFrame(playing);
  }
  function bar(f) {
    var hp = Math.max(0, f.hp), tot = Math.max(f.max, hp + f.shield);
    f.n.querySelector('.hpb').style.width = (hp / tot * 100) + '%';
    var sh = f.n.querySelector('.shb'); sh.style.left = (hp / tot * 100) + '%'; sh.style.width = (f.shield / tot * 100) + '%';
  }
  function cellXY(r, c) { var R = cellRect(r, c) || { x: 0, y: 0, w: 40 }; return { x: R.x, y: R.bottom - R.w * .55 }; }
  function float(f, text, cls) {   // 数字飘在布兜兜身上（跟着立起来的那层，不会被透视压扁）
    var n = el('span', 'num ' + (cls || ''), text);
    n.style.setProperty('--jx', (Math.random() * 30 - 15).toFixed(0) + '%');
    f.s.appendChild(n); setTimeout(function () { n.remove(); }, 900);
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
    else if (k === 'hit') { f.hp -= e[3]; f.shield = e[5] || 0; bar(f); float(f, Math.round(e[3]), f.side ? 'dmg' : 'hurt'); burst(f, f.side ? 'p' : 'v'); }
    else if (k === 'heal') { f.hp = Math.min(f.max, f.hp + e[3]); bar(f); float(f, '+' + Math.round(e[3]), 'heal'); }
    else if (k === 'shield') { f.shield = e[3]; bar(f); f.n.classList.add('shielded'); }
    else if (k === 'dodge') float(f, 'miss', 'miss');
    else if (k === 'stun') { f.n.classList.add('stunned'); setTimeout(function () { f.n.classList.remove('stunned'); }, e[3] * 1000 / speed); }
    else if (k === 'cast') { f.n.classList.remove('casting'); void f.n.offsetWidth; f.n.classList.add('casting'); }
    else if (k === 'buff') { f.n.classList.remove('casting'); void f.n.offsetWidth; f.n.classList.add('casting'); }
    else if (k === 'die') { f.n.classList.add('dead'); }
  }
  function finish(res) {
    ui.banner.innerHTML = '<div class="bn-in ' + (res.win ? 'win' : 'lose') + '"><div class="rib">' + esc(res.win ? t('win') : t('lose', { n: res.lose })) + '</div>' +
      (res.drops.length ? '<p class="drops">' + esc(t('drops')) + res.drops.map(function (d) { return '<span class="drop">' + itemIcon(d) + '</span>'; }).join('') + '</p>' : '') +
      (run.over ? '' : '<p class="inc">' + A.ICON.coin + '+' + res.income + '</p>') + '</div>';
    ui.banner.hidden = false;
    if (res.win) confetti();
    if (run.over) { setTimeout(gameOver, 1400); return; }
    setTimeout(function () { if (phase === 'battle') plan(true); }, 1600);
  }
  function confetti() {
    for (var i = 0; i < 26; i++) {
      var c = el('i', 'conf'); c.style.left = (10 + Math.random() * 80) + '%'; c.style.setProperty('--d', (Math.random() * .4) + 's'); c.style.setProperty('--x', (Math.random() * 160 - 80) + 'px');
      c.style.background = ['#ffd45e', '#ff8fb3', '#b9a8ff', '#8ee6ff', '#fff'][i % 5];
      ui.banner.appendChild(c);
    }
  }
  function gameOver() {
    phase = 'over';
    try { localStorage.removeItem(SAVE); } catch (e) { /* ignore */ }
    var best = 0; try { best = +localStorage.getItem(BEST) || 0; } catch (e) { /* ignore */ }
    ui.banner.innerHTML = '<div class="bn-in over"><div class="rib dark">' + esc(t('over')) + '</div><p class="big-n">' + run.wave + '</p><p>' + esc(t('reached', { n: run.wave })) + '</p>' + (best ? '<p class="best"><span>' + esc(t('best', { n: best })) + '</span></p>' : '') +
      '<div class="bn-row"><button class="btn-main" data-again><b>' + esc(t('again')) + '</b></button><button class="btn-glass" data-home><b>' + esc(t('home')) + '</b></button></div></div>';
    ui.banner.hidden = false;
    ui.banner.querySelector('[data-again]').onclick = function () { start(null); };
    ui.banner.querySelector('[data-home]').onclick = title;
  }

  document.documentElement.lang = lang;
  document.title = t('title');
  title();
  window.BDD_BRAWL = { _run: function () { return run; }, _phase: function () { return phase; } };   // 测试用
})();
