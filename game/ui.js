/* 布兜兜大作战：游戏画面（电脑版 exe 和手机 App 共用；网站上不放）
 * 打开方式：game/index.html?lang=zh&img=图片目录&p=desk|mobile&mu=已和好的组合（a|b,c|d）&back=返回地址
 */
(function () {
  'use strict';
  var G = window.BDD_GAME, X = window.BDD_GAME_TXT, Q = new URLSearchParams(location.search);
  var lang = Q.get('lang') || (function () { try { return localStorage.getItem('budoudou_lang'); } catch (e) { return null; } })() || 'zh';
  if (!X.T[lang]) lang = 'zh';
  var IMG = Q.get('img') || '../images/illus/', PLAT = Q.get('p') === 'desk' ? 'desk' : 'mobile', BACK = Q.get('back') || '';
  var SAVE = 'bdd_brawl_run_' + PLAT, BEST = 'bdd_brawl_best_' + PLAT;
  // 已经和好了的组合：电脑版从桌宠那边传进来；手机 App 直接读乐园存的分饼干次数
  var madeUp = (Q.get('mu') || '').split(',').filter(Boolean);
  try { var bonds = JSON.parse(localStorage.getItem('budoudou_bonds') || '{}'); Object.keys(bonds).forEach(function (k) { if (bonds[k] >= 3 && madeUp.indexOf(k) < 0) madeUp.push(k); }); } catch (e) { /* ignore */ }

  function t(k, v) { var s = (X.T[lang] || X.T.zh)[k] || X.T.zh[k] || k; Object.keys(v || {}).forEach(function (n) { s = s.split('{' + n + '}').join(v[n]); }); return s; }
  function L(o) { return o ? (o[lang] || o.zh) : ''; }
  function nm(id) { return G.NAMES[id] ? L(G.NAMES[id]) : ''; }
  function esc(v) { return String(v).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function $(s, r) { return (r || document).querySelector(s); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function img(id) { return IMG + id + '.webp'; }
  function itemIcon(it) { if (it.indexOf('helm_') === 0) { var tr = it.slice(5); return '<span class="helm"><i>🎩</i><small>' + esc(L(X.TR[tr])) + '</small></span>'; } return (X.IT[it] || {}).i || '?'; }
  function itemDesc(it) { if (it.indexOf('helm_') === 0) return t('helmUse') + ' · ' + L(X.TR[it.slice(5)]); return L(X.IT[it]); }
  function stars(n) { return n > 1 ? '<i class="st s' + n + '">' + (n === 2 ? '★★' : '★★★') + '</i>' : ''; }
  var FOE_SVG = {
    blob: '<svg viewBox="0 0 60 60"><ellipse cx="30" cy="34" rx="24" ry="21" fill="#5b4a8a"/><ellipse cx="22" cy="31" rx="4" ry="5" fill="#fff"/><ellipse cx="38" cy="31" rx="4" ry="5" fill="#fff"/><circle cx="23" cy="32" r="2" fill="#1b1430"/><circle cx="37" cy="32" r="2" fill="#1b1430"/><path d="M24 42q6 4 12 0" stroke="#1b1430" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
    spike: '<svg viewBox="0 0 60 60"><path d="M30 6l5 10 11-4-3 11 11 5-10 6 5 11-12-2-7 10-7-10-12 2 5-11-10-6 11-5-3-11 11 4z" fill="#7b4fb0"/><circle cx="25" cy="30" r="3" fill="#ffe36b"/><circle cx="35" cy="30" r="3" fill="#ffe36b"/></svg>',
    big: '<svg viewBox="0 0 60 60"><ellipse cx="30" cy="35" rx="27" ry="23" fill="#3d3366"/><ellipse cx="21" cy="30" rx="5" ry="4" fill="#ff8fab"/><ellipse cx="39" cy="30" rx="5" ry="4" fill="#ff8fab"/><path d="M20 44h20" stroke="#1b1430" stroke-width="3" stroke-linecap="round"/></svg>',
    king: '<svg viewBox="0 0 60 60"><path d="M14 16l6 7 10-11 10 11 6-7v12H14z" fill="#ffd84d" stroke="#8a6416" stroke-width="1.5"/><ellipse cx="30" cy="38" rx="25" ry="20" fill="#2c1f52"/><ellipse cx="21" cy="36" rx="5" ry="6" fill="#ff4f6d"/><ellipse cx="39" cy="36" rx="5" ry="6" fill="#ff4f6d"/><path d="M20 48q10-6 20 0" stroke="#ff4f6d" stroke-width="2.5" fill="none"/></svg>'
  };
  var COST_CLS = ['', 'c1', 'c2', 'c3', 'c4', 'c5'];

  var app = el('div', 'app'); document.body.appendChild(app);
  var run = null, phase = 'title', speed = 1;
  try { speed = +localStorage.getItem('bdd_brawl_speed') || 1; } catch (e) { /* ignore */ }

  // ================= 标题 =================
  function title() {
    phase = 'title';
    var saved = null; try { saved = JSON.parse(localStorage.getItem(SAVE) || 'null'); } catch (e) { saved = null; }
    var best = 0; try { best = +localStorage.getItem(BEST) || 0; } catch (e) { /* ignore */ }
    app.innerHTML = '<div class="title"><div class="t-dolls">' + ['secret_sheep', 'panda', 'siamese', 'dog', 'secret_bunny'].map(function (id, i) { return '<img src="' + img(id) + '" style="--i:' + i + '" alt="">'; }).join('') + '</div>' +
      '<h1>' + esc(t('title')) + '</h1><p>' + esc(t('sub')) + '</p>' +
      (saved && !saved.over ? '<button class="big" data-a="cont">' + esc(t('cont')) + ' · ' + esc(t('wave', { n: saved.wave })) + '</button>' : '') +
      '<button class="big ' + (saved && !saved.over ? 'ghost' : '') + '" data-a="new">' + esc(t('start')) + '</button>' +
      (best ? '<p class="t-best">🏆 ' + esc(t('best', { n: best })) + '</p>' : '') +
      '<div class="t-row"><button class="ghost" disabled>' + esc(t('rank')) + ' · ' + esc(t('soon')) + '</button><button class="ghost" disabled>' + esc(t('rooms')) + ' · ' + esc(t('soon')) + '</button></div>' +
      (BACK || PLAT === 'desk' ? '<button class="link" data-a="exit">' + esc(t('back')) + '</button>' : '') + '</div>';
    app.querySelector('[data-a=new]').onclick = function () { start(null); };
    var c = app.querySelector('[data-a=cont]'); if (c) c.onclick = function () { start(saved); };
    var x = app.querySelector('[data-a=exit]'); if (x) x.onclick = exit;
  }
  function exit() { if (BACK) location.href = BACK; else window.close(); }

  // ================= 一局 =================
  function start(saved) {
    run = saved ? G.load(saved) : G.newRun((Math.random() * 4294967296) >>> 0, { madeUp: madeUp });
    if (saved) madeUp.forEach(function (k) { if (run.madeUp.indexOf(k) < 0) run.madeUp.push(k); });
    buildGame(); plan();
  }
  function persist() { try { localStorage.setItem(SAVE, JSON.stringify(G.save(run))); if (run.best > (+localStorage.getItem(BEST) || 0)) localStorage.setItem(BEST, run.best); } catch (e) { /* ignore */ } }

  var ui = {};
  function buildGame() {
    app.innerHTML = '';
    var g = el('div', 'game');
    g.innerHTML =
      '<header class="top"><b class="wave"></b><span class="hp"></span><span class="gold"></span><span class="lvl"><b></b><i><u></u></i></span><span class="sp"><button data-sp>1×</button></span><button class="menu" data-menu>☰</button></header>' +
      '<aside class="traits"></aside>' +
      '<main class="arena"><div class="board"><div class="cells"></div><div class="units"></div><div class="fx"></div><div class="hint"></div></div></main>' +
      '<section class="bench"></section>' +
      '<section class="items"></section>' +
      '<footer class="shopbar"><button class="xp" data-a="xp"></button><div class="cards"></div><div class="side"><button class="rr" data-a="reroll"></button><button class="go" data-a="fight"></button></div><div class="sellzone"></div></footer>' +
      '<div class="info" hidden></div><div class="banner" hidden></div><div class="toast"></div>';
    app.appendChild(g);
    ui = { g: g, board: $('.board', g), cells: $('.cells', g), units: $('.units', g), fx: $('.fx', g), hint: $('.hint', g), bench: $('.bench', g), items: $('.items', g), cards: $('.cards', g), traits: $('.traits', g),
           info: $('.info', g), banner: $('.banner', g), toast: $('.toast', g), shopbar: $('.shopbar', g), sell: $('.sellzone', g) };
    var ch = '';
    for (var r = 0; r < G.ROWS; r++) for (var c = 0; c < G.COLS; c++) ch += '<i class="cell' + (r >= G.MY_ROW0 ? ' mine' : ' foe') + ((r + c) % 2 ? ' alt' : '') + '" data-r="' + r + '" data-c="' + c + '"></i>';
    ui.cells.innerHTML = ch;
    var b = ''; for (var i = 0; i < G.BENCH; i++) b += '<i class="slot" data-b="' + i + '"></i>';
    ui.bench.innerHTML = b;
    g.addEventListener('click', onClick);
    g.addEventListener('pointerdown', onDown);
    $('[data-sp]', g).textContent = speed + '×';
    window.addEventListener('resize', layout);
    layout(); requestAnimationFrame(layout); setTimeout(layout, 300);
  }
  function layout() {
    if (!ui.board) return;
    var a = $('.arena', ui.g).getBoundingClientRect();
    var cell = Math.floor(Math.min(a.width / G.COLS, a.height / G.ROWS));
    cell = Math.max(28, Math.min(cell, 92));
    ui.g.style.setProperty('--cell', cell + 'px');
  }
  function toast(s) { ui.toast.textContent = s; ui.toast.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { ui.toast.classList.remove('on'); }, 1800); }

  // ---------- 摆阵阶段 ----------
  function plan() {
    phase = 'plan';
    ui.g.classList.remove('fighting');
    ui.banner.hidden = true;
    renderAll();
    persist();
  }
  function renderAll() {
    var boss = run.wave % 5 === 0;
    $('.wave', ui.g).innerHTML = esc(t('wave', { n: run.wave })) + (boss ? ' <em>👑 ' + esc(t('boss')) + '</em>' : '');
    $('.hp', ui.g).textContent = '❤ ' + run.hp;
    $('.gold', ui.g).textContent = '🪙 ' + run.gold;
    $('.lvl b', ui.g).textContent = t('lv', { n: run.level });
    $('.lvl u', ui.g).style.width = run.level >= 9 ? '100%' : (run.xp / G.XP_NEED[run.level] * 100) + '%';
    renderUnits(); renderBench(); renderItems(); renderShop(); renderTraits();
    var n = run.board.length, max = G.slots(run);
    ui.hint.textContent = n ? '' : t('hintDrag');
    ui.hint.dataset.slots = t('slots', { a: n, b: max });
    ui.g.classList.toggle('full', n >= max);
  }
  function unitHTML(u, rel) {
    var d = G.UNITS[u.id];
    return '<img src="' + img(u.id) + '" alt="" draggable="false">' + stars(u.star) +
      (u.items.length ? '<span class="its">' + u.items.map(function (it) { return '<i>' + itemIcon(it) + '</i>'; }).join('') + '</span>' : '') +
      (rel && rel.sulk ? '<span class="mk sulk">💢</span>' : rel && rel.friend ? '<span class="mk fr">♥</span>' : '') +
      '<span class="cst ' + COST_CLS[d.cost] + '"></span>';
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
      return '<div class="u mine' + (u.star > 1 ? ' s' + u.star : '') + '" data-uid="' + u.uid + '" style="--r:' + u.r + ';--c:' + u.c + '">' + unitHTML(u, rm[u.id]) + '</div>';
    }).join('');
  }
  function renderBench() {
    var html = '';
    for (var i = 0; i < G.BENCH; i++) { var u = run.bench[i]; html += '<i class="slot" data-b="' + i + '">' + (u ? '<div class="u bn' + (u.star > 1 ? ' s' + u.star : '') + '" data-uid="' + u.uid + '">' + unitHTML(u) + '</div>' : '') + '</i>'; }
    ui.bench.innerHTML = html;
  }
  function renderItems() {
    ui.items.innerHTML = run.items.length ? run.items.map(function (it, i) { return '<button class="it" data-it="' + i + '" title="' + esc(itemDesc(it)) + '">' + itemIcon(it) + '</button>'; }).join('') : '';
    ui.items.hidden = !run.items.length;
  }
  function renderShop() {
    $('[data-a=xp]', ui.g).innerHTML = '<b>' + esc(t('buyxp')) + '</b><small>4🪙</small>';
    $('[data-a=reroll]', ui.g).innerHTML = '<b>' + esc(t('reroll')) + '</b><small>2🪙</small>';
    $('[data-a=fight]', ui.g).innerHTML = '<b>' + esc(t('fight')) + '</b>';
    $('[data-a=xp]', ui.g).disabled = run.gold < 4 || run.level >= 9;
    $('[data-a=reroll]', ui.g).disabled = run.gold < 2;
    // 哪些买了能合成：亮一下
    var have = {}; run.board.concat(run.bench.filter(Boolean)).forEach(function (u) { if (u.star === 1) have[u.id] = (have[u.id] || 0) + 1; });
    ui.cards.innerHTML = run.shop.map(function (id, i) {
      if (!id) return '<i class="card empty"></i>';
      var d = G.UNITS[id];
      return '<button class="card ' + COST_CLS[d.cost] + (run.gold < d.cost ? ' poor' : '') + (have[id] >= 2 ? ' merge' : have[id] ? ' pair' : '') + '" data-buy="' + i + '"><img src="' + img(id) + '" alt=""><b>' + esc(nm(id)) + '</b><small>' + d.tr.map(function (x) { return esc(L(X.TR[x])); }).join(' · ') + '</small><em>' + d.cost + '🪙</em></button>';
    }).join('');
  }
  function renderTraits() {
    var at = G.activeTraits(run.board), keys = Object.keys(at).sort(function (a, b) { return at[b].lv - at[a].lv || at[b].n - at[a].n; });
    var rl = G.relations(run, run.board);
    var html = keys.length ? keys.map(function (k) {
      var x = at[k], ths = G.TRAITS[k].at;
      return '<button class="tr' + (x.lv ? ' on l' + x.lv : '') + '" data-tr="' + k + '"><b>' + esc(L(X.TR[k])) + '</b><span>' + ths.map(function (n, i) { return '<i class="' + (x.n >= n ? 'ok' : '') + '">' + n + '</i>'; }).join('') + '</span><em>' + x.n + '</em></button>';
    }).join('') : '<p class="tr-none">' + esc(t('none')) + '</p>';
    html += rl.friends.map(function (p) { return '<button class="rel fr" data-rel="friend"><img src="' + img(p.a) + '"><i>♥</i><img src="' + img(p.b) + '"></button>'; }).join('');
    html += rl.sulks.map(function (p) { return '<button class="rel sk" data-rel="sulk"><img src="' + img(p.a) + '"><i>💢</i><img src="' + img(p.b) + '"></button>'; }).join('');
    ui.traits.innerHTML = html;
  }

  // ---------- 点击 ----------
  function onClick(e) {
    var b;
    if ((b = e.target.closest('[data-sp]'))) { speed = speed >= 3 ? 1 : speed + 1; b.textContent = speed + '×'; try { localStorage.setItem('bdd_brawl_speed', speed); } catch (er) { /* ignore */ } return; }
    if ((b = e.target.closest('[data-menu]'))) { showMenu(); return; }
    if (phase !== 'plan') { if (e.target.closest('.u')) showInfo(e.target.closest('.u')); return; }
    if (dragJustEnded) return;
    if ((b = e.target.closest('[data-buy]'))) { if (G.act(run, 'buy', +b.dataset.buy)) { pop(b); plan(); } else toast(run.gold < G.UNITS[run.shop[+b.dataset.buy]].cost ? '🪙' : t('hintBench')); return; }
    if ((b = e.target.closest('[data-a]'))) {
      var a = b.dataset.a;
      if (a === 'xp') { if (G.act(run, 'xp')) plan(); return; }
      if (a === 'reroll') { if (G.act(run, 'reroll')) { plan(); ui.cards.classList.remove('roll'); void ui.cards.offsetWidth; ui.cards.classList.add('roll'); } return; }
      if (a === 'fight') { doFight(); return; }
    }
    if ((b = e.target.closest('[data-tr]'))) { tip(L(X.TR[b.dataset.tr].d)); return; }
    if ((b = e.target.closest('[data-rel]'))) { tip(t(b.dataset.rel)); return; }
    if ((b = e.target.closest('[data-it]'))) { tip(itemDesc(run.items[+b.dataset.it])); return; }
    if ((b = e.target.closest('.u'))) { showInfo(b); return; }
    ui.info.hidden = true;
  }
  function pop(b) { b.classList.add('bought'); }
  function tip(s) { ui.info.innerHTML = '<p>' + esc(s) + '</p>'; ui.info.hidden = false; clearTimeout(tip.t); tip.t = setTimeout(function () { ui.info.hidden = true; }, 3500); }
  function showInfo(node) {
    var uid = +node.dataset.uid, u = null, foe = node.dataset.foe;
    if (foe) { tip('😈 ' + ({ zh: '噩梦团子', en: 'Nightmare blob', fr: 'Boule de cauchemar' })[lang]); return; }
    run.board.concat(run.bench.filter(Boolean)).forEach(function (x) { if (x.uid === uid) u = x; });
    if (!u && fighters[uid]) u = { id: fighters[uid].id, star: fighters[uid].star, items: fighters[uid].items || [] };
    if (!u) return;
    var d = G.UNITS[u.id], m = u.star === 1 ? 1 : u.star === 2 ? 1.8 : 3.24;
    ui.info.innerHTML = '<div class="ihead"><img src="' + img(u.id) + '"><div><b>' + esc(nm(u.id)) + '</b> ' + stars(u.star) + '<small>' + esc(t('cost', { n: d.cost })) + ' · ' + G.unitTraits(u).map(function (x) { return esc(L(X.TR[x])); }).join(' · ') + '</small></div></div>' +
      '<p class="ab"><b>' + esc(t('ab')) + '</b> ' + esc(L(X.AB[d.ab])) + '</p>' +
      '<p class="stats">' + esc(t('stats', { hp: Math.round(d.hp * m), atk: Math.round(d.atk * m), as: d.as, rng: d.rng, arm: d.arm })) + '</p>' +
      (u.items.length ? '<p class="iit">' + u.items.map(function (it) { return itemIcon(it) + ' ' + esc(itemDesc(it)); }).join('<br>') + '</p>' : '') +
      (phase === 'plan' && run.board.concat(run.bench).indexOf(u) > -1 ? '<button class="sellbtn" data-sell="' + u.uid + '">' + esc(t('sell', { n: G.sellValue(u) })) + '</button>' : '');
    ui.info.hidden = false; clearTimeout(tip.t);
    var sb = ui.info.querySelector('[data-sell]');
    if (sb) sb.onclick = function (ev) { ev.stopPropagation(); if (G.act(run, 'sell', +sb.dataset.sell)) { ui.info.hidden = true; plan(); } };
  }
  function showMenu() {
    ui.info.innerHTML = '<button class="sellbtn" data-quit>' + esc(t('quit')) + '</button>';
    ui.info.hidden = false;
    ui.info.querySelector('[data-quit]').onclick = function () { persist(); title(); };
  }

  // ---------- 拖动：布兜兜（上场 / 换位置 / 回板凳 / 卖掉）和道具（给布兜兜装上） ----------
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
      var r = drag.src.getBoundingClientRect();
      drag.ghost = drag.src.cloneNode(true); drag.ghost.classList.add('ghost');
      drag.ghost.style.width = r.width + 'px'; drag.ghost.style.height = r.height + 'px';
      document.body.appendChild(drag.ghost); drag.src.classList.add('lifted');
      ui.g.classList.add(drag.uid != null ? 'dragging-u' : 'dragging-it');
      if (drag.uid != null) { var u = findUnit(drag.uid); if (u) ui.sell.textContent = t('sell', { n: G.sellValue(u) }); }
    }
    drag.ghost.style.transform = 'translate(' + (e.clientX - drag.ghost.offsetWidth / 2) + 'px,' + (e.clientY - drag.ghost.offsetHeight / 2) + 'px)';
    var over = hit(e.clientX, e.clientY);
    ui.g.querySelectorAll('.over').forEach(function (n) { n.classList.remove('over'); });
    if (over) over.classList.add('over');
  }
  function findUnit(uid) { var r = null; run.board.concat(run.bench.filter(Boolean)).forEach(function (u) { if (u.uid === uid) r = u; }); return r; }
  function hit(x, y) {
    if (drag.ghost) drag.ghost.style.display = 'none';
    var n = document.elementFromPoint(x, y);
    if (drag.ghost) drag.ghost.style.display = '';
    if (!n) return null;
    if (drag.uid != null) {
      var cell = n.closest('.cell.mine'); if (cell) return cell;
      var unit = n.closest('.u.mine'); if (unit) return ui.cells.querySelector('.cell[data-r="' + unit.style.getPropertyValue('--r') + '"][data-c="' + unit.style.getPropertyValue('--c') + '"]');
      var slot = n.closest('.slot'); if (slot) return slot;
      if (n.closest('.shopbar')) return ui.sell;
      return null;
    }
    return n.closest('.u');
  }
  function onUp(e) {
    window.removeEventListener('pointermove', onMove);
    if (!drag) return;
    var d = drag; drag = null;
    if (!d.moved) return;
    dragJustEnded = true; setTimeout(function () { dragJustEnded = false; }, 50);
    var target = null;
    d.ghost.style.display = 'none'; d.ghost.remove();
    ui.g.classList.remove('dragging-u', 'dragging-it');
    ui.g.querySelectorAll('.over,.lifted').forEach(function (n) { n.classList.remove('over', 'lifted'); });
    var dd = { ghost: null, uid: d.uid }; drag = dd; target = hit(e.clientX, e.clientY); drag = null;
    if (d.uid != null) {
      if (!target) return;
      var ok = false;
      if (target === ui.sell) ok = G.act(run, 'sell', d.uid);
      else if (target.classList.contains('cell')) {
        ok = G.act(run, 'move', d.uid, { r: +target.dataset.r, c: +target.dataset.c });
        if (!ok && run.board.length >= G.slots(run)) toast(t('hintFull'));
      } else if (target.classList.contains('slot')) ok = G.act(run, 'move', d.uid, { bench: +target.dataset.b });
      if (ok) plan();
    } else if (d.it != null) {
      drag = { ghost: null, uid: null }; target = hit(e.clientX, e.clientY); drag = null;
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
    play(res);
  }
  function play(res) {
    fighters = {};
    ui.units.innerHTML = '';
    res.start.forEach(function (f) {
      var foe = f.side === 1, kind = foe ? f.id.slice(4) : null;
      var n = el('div', 'u ' + (foe ? 'foe k-' + kind : 'mine') + (f.star > 1 ? ' s' + f.star : ''));
      n.dataset.uid = f.uid; if (foe) n.dataset.foe = kind;
      n.style.setProperty('--r', f.r); n.style.setProperty('--c', f.c);
      n.innerHTML = (foe ? FOE_SVG[kind] : unitHTML({ id: f.id, star: f.star, items: f.items || [] }, { sulk: f.sulk, friend: f.friend })) + '<b class="bar"><i class="hpb"></i><i class="shb"></i></b>';
      ui.units.appendChild(n);
      fighters[f.uid] = { n: n, hp: f.hp, max: f.hp, shield: f.shield || 0, id: f.id, star: f.star, items: f.items, r: f.r, c: f.c, side: f.side };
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
  function cellXY(r, c) { var s = parseFloat(getComputedStyle(ui.g).getPropertyValue('--cell')) || 50; return { x: (c + .5) * s, y: (r + .5) * s }; }
  function float(f, text, cls) {
    var p = cellXY(f.r, f.c), n = el('span', 'num ' + (cls || ''), text);
    n.style.left = p.x + 'px'; n.style.top = (p.y - 10) + 'px';
    ui.fx.appendChild(n); setTimeout(function () { n.remove(); }, 900);
  }
  function handle(e) {
    var k = e[1], f = fighters[e[2]];
    if (!f) return;
    if (k === 'mv') { f.r = e[3]; f.c = e[4]; f.n.style.setProperty('--r', f.r); f.n.style.setProperty('--c', f.c); }
    else if (k === 'atk') {
      var to = fighters[e[3]]; if (!to) return;
      f.n.classList.remove('hitting'); void f.n.offsetWidth; f.n.classList.add('hitting');
      f.n.style.setProperty('--dx', Math.sign(to.c - f.c)); f.n.style.setProperty('--dy', Math.sign(to.r - f.r));
      if (Math.max(Math.abs(to.r - f.r), Math.abs(to.c - f.c)) > 1) {   // 远程：飞一个小东西过去
        var a = cellXY(f.r, f.c), b = cellXY(to.r, to.c), p = el('i', 'shot ' + (f.side ? 'foe' : 'mine'));
        p.style.left = a.x + 'px'; p.style.top = a.y + 'px'; ui.fx.appendChild(p);
        requestAnimationFrame(function () { p.style.transform = 'translate(' + (b.x - a.x) + 'px,' + (b.y - a.y) + 'px)'; });
        setTimeout(function () { p.remove(); }, 260 / speed);
      }
      if (e[5]) float(to, '!', 'crit');
    }
    else if (k === 'hit') { f.hp -= e[3]; f.shield = e[5] || 0; bar(f); float(f, Math.round(e[3]), f.side ? 'dmg' : 'hurt'); f.n.classList.remove('ouch'); void f.n.offsetWidth; f.n.classList.add('ouch'); }
    else if (k === 'heal') { f.hp = Math.min(f.max, f.hp + e[3]); bar(f); float(f, '+' + Math.round(e[3]), 'heal'); }
    else if (k === 'shield') { f.shield = e[3]; bar(f); }
    else if (k === 'dodge') float(f, 'miss', 'miss');
    else if (k === 'stun') { f.n.classList.add('stunned'); setTimeout(function () { f.n.classList.remove('stunned'); }, e[3] * 1000 / speed); }
    else if (k === 'cast') { f.n.classList.remove('casting'); void f.n.offsetWidth; f.n.classList.add('casting'); if (f.side === 0) float(f, '✨', 'cast'); }
    else if (k === 'buff') float(f, '🔔', 'cast');
    else if (k === 'die') { f.n.classList.add('dead'); }
  }
  function finish(res) {
    var html = '<div class="bn-in ' + (res.win ? 'win' : 'lose') + '"><h2>' + esc(res.win ? t('win') : t('lose', { n: res.lose })) + '</h2>' +
      (res.drops.length ? '<p>' + esc(t('drops')) + res.drops.map(function (d) { return '<span class="drop">' + itemIcon(d) + '</span>'; }).join('') + '</p>' : '') +
      (run.over ? '' : '<p class="inc">' + esc(t('income', { n: res.income })) + '</p>') + '</div>';
    ui.banner.innerHTML = html; ui.banner.hidden = false;
    if (run.over) { setTimeout(gameOver, 1400); return; }
    setTimeout(function () { if (phase === 'battle') plan(); }, 1500);
  }
  function gameOver() {
    phase = 'over';
    try { localStorage.removeItem(SAVE); } catch (e) { /* ignore */ }
    var best = 0; try { best = +localStorage.getItem(BEST) || 0; } catch (e) { /* ignore */ }
    ui.banner.innerHTML = '<div class="bn-in over"><h2>' + esc(t('over')) + '</h2><p>' + esc(t('reached', { n: run.wave })) + '</p>' + (best ? '<p>🏆 ' + esc(t('best', { n: best })) + '</p>' : '') +
      '<div class="bn-row"><button class="big" data-again>' + esc(t('again')) + '</button><button class="ghost" data-home>' + esc(t('home')) + '</button></div></div>';
    ui.banner.hidden = false;
    ui.banner.querySelector('[data-again]').onclick = function () { start(null); };
    ui.banner.querySelector('[data-home]').onclick = title;
  }

  document.documentElement.lang = lang;
  document.title = t('title');
  title();
  window.BDD_BRAWL = { _run: function () { return run; }, _phase: function () { return phase; } };   // 测试用
})();
