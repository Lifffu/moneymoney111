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
  var PXS = window.BDD_PX || { on: false }, PX = !!PXS.on;   // 像素皮肤（默认开；主题里选「经典」就是原来的高清画风）
  var lang = Q.get('lang') || (function () { try { return localStorage.getItem('budoudou_lang'); } catch (e) { return null; } })() || 'zh';
  if (!X.T[lang]) lang = 'zh';
  var IMG = Q.get('img') || '../images/illus/', PLAT = Q.get('p') === 'desk' ? 'desk' : 'mobile', BACK = Q.get('back') || '';
  var SAVE = 'bdd_brawl_run_' + PLAT, BEST = 'bdd_brawl_best_' + PLAT;
  var madeUp = (Q.get('mu') || '').split(',').filter(Boolean);
  try { var bonds = JSON.parse(localStorage.getItem('budoudou_bonds') || '{}'); Object.keys(bonds).forEach(function (k) { if (bonds[k] >= 3 && madeUp.indexOf(k) < 0) madeUp.push(k); }); } catch (e) { /* ignore */ }

  function t(k, v) { var s = (X.T[lang] || X.T.zh)[k] || X.T.zh[k] || k; Object.keys(v || {}).forEach(function (n) { s = s.split('{' + n + '}').join(v[n]); }); return apo(s); }
  function L(o) { return o ? apo(o[lang] || o.zh) : ''; }
  function apo(s) { return PX && typeof s === 'string' ? s.replace(/\u2019/g, "'") : s; }   // 像素字体里 ’ 是全角的，法语看着像多了空格
  function nm(id) { return G.NAMES[id] ? L(G.NAMES[id]) : ''; }
  function esc(v) { return String(v).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function $(s, r) { return (r || document).querySelector(s); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function img(id) { return PX ? PXS.url(id) : IMG + id + '.webp'; }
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
  var PCT = { as: 1, ap: 1, crit: 1, dodge: 1, regen: 1, mg: 1, amp: 1, ls: 1, ramp: 1, revive: 1, critDmg: 1, castHeal: 1, thorns: 1, exec: 1, stunHit: 1 };
  function itemName(it) { if (it.indexOf('helm_') === 0) return t('helmUse') + ' · ' + L(X.TR[it.slice(5)]); return L(X.IT[it]) || it; }
  function itemStats(it) {
    var x = G.ITEMS[it]; if (!x) return '';
    if (x.use === 'peace') return t('i_peace');
    return Object.keys(x).filter(function (k) { return k !== 'comp' && k !== 'from' && k !== 'trait' && typeof x[k] === 'number'; })
      .map(function (k) { var v = x[k]; return t('i_' + k, { v: PCT[k] ? +(v * 100).toFixed(1) : v }); }).join(lang === 'zh' ? '，' : ' · ');
  }
  function itemDesc(it) {
    if (it.indexOf('helm_') === 0) return itemName(it);
    var x = G.ITEMS[it] || {}, tag = x.comp ? t('compTag') : x.from ? t('comboTag') : it === 'crown' ? t('legendTag') : '';
    return itemName(it) + (tag ? '（' + tag + '）' : '') + '：' + itemStats(it);
  }
  function recipeHtml(it) {   // 零件：能合成什么
    var x = G.ITEMS[it] || {};
    if (x.from) return '<p class="rcp-from">' + esc(t('makesFrom', { a: itemName(x.from[0]), b: itemName(x.from[1]) })) + ' ' + itemIcon(x.from[0]) + '+' + itemIcon(x.from[1]) + '</p>';
    if (!x.comp) return '';
    return '<p class="rcp-h">' + esc(t('recipeHead')) + '</p><div class="rcp">' + G.COMPS.map(function (c) {
      var m = G.combine(it, c); return '<span class="rc">' + itemIcon(c) + '<i>→</i>' + itemIcon(m) + '<b>' + esc(itemName(m)) + '</b><small>' + esc(itemStats(m)) + '</small></span>';
    }).join('') + '</div>';
  }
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
  window.BDD_PX_SPEED = speed;

  // ================= 标题 =================
  function title() {
    phase = 'title';
    var saved = null; try { saved = JSON.parse(localStorage.getItem(SAVE) || 'null'); } catch (e) { saved = null; }
    var best = 0; try { best = +localStorage.getItem(BEST) || 0; } catch (e) { /* ignore */ }
    var heroes = ['panda', 'teddy', 'bunny'], heroes2 = ['siamese', 'dog'];
    var cont = saved && !saved.over;
    stage.innerHTML = '<div class="title">' + A.scene() +
      '<i class="t-vig"></i>' +
      '<div class="t-army mine">' + heroes.concat(heroes2).map(function (id, i) { return '<img src="' + img(id) + '" style="--i:' + i + '" alt="">'; }).join('') + '</div>' +
      '<div class="t-army foes">' + ['king', 'chief', 'big', 'spike', 'blob'].map(function (k, i) { return '<span class="tf k-' + k + '" style="--i:' + i + '">' + A.foe(k) + '</span>'; }).join('') + '</div>' +
      '<div class="t-center">' +
        '<div class="t-logo"><span class="t-crest">' + A.CREST + '</span><h1>' + esc(t('title')) + '</h1><p>' + esc(t('sub')) + '</p></div>' +
        '<div class="t-menu">' +
          (cont ? '<button class="tm-btn gold" data-a="cont"><span class="tm-ic">' + A.ICON.sword + '</span><b>' + esc(t('cont')) + '</b><small>' + esc(t('wave', { n: saved.wave })) + ' · ' + A.ICON.coin + saved.gold + ' · ❤ ' + saved.hp + '</small></button>' : '') +
          '<button class="tm-btn ' + (cont ? 'plum' : 'gold') + '" data-a="new"><span class="tm-ic">' + A.hex(7, 'rune') + '</span><b>' + esc(cont ? t('newRun') : t('start')) + '</b><small>' + esc(t('newRunS')) + '</small></button>' +
          '<div class="tm-row"><button class="tm-btn plum sm" data-a="codex"><span class="tm-ic">📖</span><b>' + esc(t('codex')) + '</b></button><button class="tm-btn plum sm" data-a="howto"><span class="tm-ic">💡</span><b>' + esc(t('howto')) + '</b></button></div>' +
          '<div class="tm-row"><button class="tm-btn plum sm" disabled><span class="tm-ic">🏆</span><b>' + esc(t('rank')) + '</b><small>' + esc(t('soon')) + '</small></button><button class="tm-btn plum sm" disabled><span class="tm-ic">🤝</span><b>' + esc(t('rooms')) + '</b><small>' + esc(t('soon')) + '</small></button></div>' +
        '</div>' +
        (best ? '<p class="t-best">🏆 ' + esc(t('best', { n: best })) + '</p>' : '') +
      '</div>' +
      '<button class="t-theme" data-a="themes">' + THEME_ICON + '<b>' + esc(t('theme')) + '</b></button>' +
      (BACK || PLAT === 'desk' ? '<button class="t-exit" data-a="exit" title="' + esc(t('back')) + '">✕</button>' : '') +
      '<div class="t-over" hidden></div></div>';
    stage.querySelector('[data-a=new]').onclick = function () { if (cont) { try { localStorage.removeItem(SAVE); } catch (e) { /* ignore */ } } start(null); };
    var c = stage.querySelector('[data-a=cont]'); if (c) c.onclick = function () { start(saved); };
    var x = stage.querySelector('[data-a=exit]'); if (x) x.onclick = exit;
    stage.querySelector('[data-a=codex]').onclick = function () { codex('units'); };
    stage.querySelector('[data-a=howto]').onclick = howto;
    stage.querySelector('[data-a=themes]').onclick = function () { overlay('<h2 class="ov-h">' + esc(t('theme')) + '</h2>' + themeList()).querySelector('.thl').onclick = function (e) { var b = e.target.closest('[data-theme]'); if (b) PXS.set(b.dataset.theme); }; };
  }
  // ---------- 图鉴：布兜兜 / 装备 / 海克斯 / 羁绊 / 怪物 ----------
  function overlay(html) {
    var o = stage.querySelector('.t-over'); o.innerHTML = '<div class="ov-box panel"><button class="ov-x" data-ov="x">✕</button>' + html + '</div>'; o.hidden = false;
    o.onclick = function (e) { if (e.target === o || e.target.closest('[data-ov=x]')) o.hidden = true; };
    return o;
  }
  function codex(tab) {
    var tabs = ['units', 'items', 'hex', 'traits', 'foes'];
    var head = '<div class="cx-tabs">' + tabs.map(function (k) { return '<button class="cx-tab' + (k === tab ? ' on' : '') + '" data-cx="' + k + '">' + esc(t('cx_' + k)) + '</button>'; }).join('') + '</div>';
    var body = '';
    if (tab === 'units') {
      var ids = G.IDS.slice().sort(function (a, b) { return G.UNITS[a].cost - G.UNITS[b].cost || (nm(a) < nm(b) ? -1 : 1); });
      body = '<div class="cx-units"><div class="cx-grid">' + ids.map(function (id) { var d = G.UNITS[id]; return '<button class="cx-u ' + COST[d.cost] + '" data-cu="' + id + '"><img src="' + img(id) + '" alt=""><b>' + esc(nm(id)) + '</b><em>' + A.ICON.coin + d.cost + '</em><span class="cx-tr">' + d.tr.map(function (x) { return A.traitSvg(x); }).join('') + '</span></button>'; }).join('') + '</div><div class="cx-detail"></div></div>';
    } else if (tab === 'items') {
      var C = G.COMPS;
      body = '<p class="cx-note">' + esc(t('recipeHead')) + '</p><div class="cx-matrix" style="--n:' + C.length + '"><i></i>' + C.map(function (c) { return '<span class="cm-h" data-ci="' + c + '">' + itemIcon(c) + '</span>'; }).join('') +
        C.map(function (a) { return '<span class="cm-h" data-ci="' + a + '">' + itemIcon(a) + '</span>' + C.map(function (b) { var m = G.combine(a, b); return '<button class="cm-c" data-ci="' + m + '">' + itemIcon(m) + '</button>'; }).join(''); }).join('') +
        '</div><div class="cx-idetail">' + esc(t('cxPick')) + '</div><p class="cx-note">' + itemIcon('crown') + ' ' + esc(itemDesc('crown')) + '</p>';
    } else if (tab === 'hex') {
      body = '<div class="cx-ladder">' + [1, 2, 3, 4, 5, 6, 7].map(function (k) { return '<span class="cl t' + k + '">' + A.hex(k, 'rune') + '<b>' + (k + 2) + '×</b><small>' + esc(t('tier' + k)) + '</small></span>'; }).join('') + '</div><p class="cx-note">' + esc(t('cxHexNote')) + '</p>' +
        '<div class="cx-hex">' + Object.keys(G.HEX).map(function (id) { return '<div class="cx-h">' + A.augIcon(id, 1) + '<div><b>' + esc(hexName(id)) + '</b><small>' + esc(hexDesc(id, 1)) + '</small></div></div>'; }).join('') + '</div>';
    } else if (tab === 'traits') {
      body = '<div class="cx-traits">' + Object.keys(X.TR).filter(function (k) { return G.TRAITS[k]; }).map(function (k) {
        var who = G.IDS.filter(function (id) { return G.UNITS[id].tr.indexOf(k) > -1; });
        return '<div class="cx-t">' + (PX ? PXS.badge(k, 'gold') : '<span class="hex">' + A.traitSvg(k) + '</span>') + '<div><b>' + esc(L(X.TR[k])) + ' <i>' + G.TRAITS[k].at.join(' / ') + '</i></b><small>' + esc(L(X.TR[k].d)) + '</small><span class="cx-who">' + who.map(function (id) { return '<img src="' + img(id) + '" title="' + esc(nm(id)) + '" alt="">'; }).join('') + '</span></div></div>';
      }).join('') + '</div>';
    } else {
      var nmF = { blob: t('foeMinion'), spike: t('foeMinionR'), big: t('foeElite'), chief: t('miniBoss'), king: t('bigBoss') };
      body = '<div class="cx-foes">' + ['blob', 'spike', 'big', 'chief', 'king'].map(function (k) { return '<div class="cx-f"><span class="cf-art">' + A.foe(k) + '</span><b>' + esc(nmF[k]) + '</b><em>' + A.ICON.coin + '+' + G.KILL_GOLD[k] + '</em><small>' + esc(t('foeInfo_' + k)) + '</small></div>'; }).join('') + '</div>';
    }
    var o = overlay('<h2 class="ov-h">📖 ' + esc(t('codex')) + '</h2>' + head + '<div class="cx-body">' + body + '</div>');
    o.querySelectorAll('[data-cx]').forEach(function (b) { b.onclick = function () { codex(b.dataset.cx); }; });
    o.querySelectorAll('[data-cu]').forEach(function (b) { b.onclick = function () { o.querySelectorAll('.cx-u.on').forEach(function (n) { n.classList.remove('on'); }); b.classList.add('on'); cxUnit(o.querySelector('.cx-detail'), b.dataset.cu); }; });
    o.querySelectorAll('[data-ci]').forEach(function (b) { b.onclick = function () { var it = b.dataset.ci, x = G.ITEMS[it] || {}; o.querySelector('.cx-idetail').innerHTML = itemIcon(it) + '<b>' + esc(itemName(it)) + '</b><span>' + esc(itemStats(it)) + '</span>' + (x.from ? '<small>' + esc(t('makesFrom', { a: itemName(x.from[0]), b: itemName(x.from[1]) })) + '</small>' : ''); }; });
    var first = o.querySelector('[data-cu]'); if (first) first.click();
  }
  function cxUnit(box, id) {
    var d = G.UNITS[id], ab = X.AB[d.ab] ? L(X.AB[d.ab]) : '', parts = ab.split(/[:：]/), melee = d.rng <= 1;
    box.innerHTML = '<div class="cd-head ' + COST[d.cost] + '"><img src="' + img(id) + '" alt=""><div><b>' + esc(nm(id)) + '</b><span class="role ' + (melee ? 'm' : 'r') + '">' + esc(melee ? t('roleMelee') : t('roleRanged', { n: d.rng })) + '</span><em>' + A.ICON.coin + d.cost + '</em></div></div>' +
      '<h4>' + esc(t('ab')) + ' · ' + esc(parts[0]) + ' <small>' + esc(t('manaN', { n: d.mana })) + '</small></h4><p>' + esc(parts.slice(1).join('：')) + '</p>' +
      '<h4>' + esc(t('traits')) + '</h4>' + d.tr.map(function (x) { return '<p class="cd-tr">' + A.traitSvg(x) + '<span><b>' + esc(L(X.TR[x])) + '</b> ' + esc(L(X.TR[x].d)) + '</span></p>'; }).join('') +
      '<div class="cd-stats">' + [['❤', d.hp], ['⚔', d.atk], ['⚡', d.as], ['🎯', d.rng], ['🛡', d.arm]].map(function (s) { return '<span><i>' + s[0] + '</i>' + s[1] + '</span>'; }).join('') + '</div>' +
      '<p class="hint2">' + esc(melee ? t('posTipMelee') : t('posTipRanged')) + '</p>';
  }
  // ---------- 玩法说明 ----------
  function howto() {
    var steps = [['🎰', 1], ['🛒', 2], ['🧩', 3], ['⚔️', 4], ['🪙', 5], ['✨', 6]];
    overlay('<h2 class="ov-h">💡 ' + esc(t('howto')) + '</h2><div class="how">' + steps.map(function (s) { return '<div class="how-c"><span class="how-n">' + s[1] + '</span><span class="how-i">' + s[0] + '</span><b>' + esc(t('how' + s[1] + 't')) + '</b><p>' + esc(t('how' + s[1] + 'd')) + '</p></div>'; }).join('') + '</div>' +
      '<button class="tm-btn gold how-go" data-ov="x"><b>' + esc(t('howGo')) + '</b></button>');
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
      '<header class="topbar panel"><div class="tb-wave"><small></small><b></b></div>' + (PX ? '<div class="tb-track"></div>' : '<div class="tb-traits"></div>') + '<button class="tb-stat tok" data-tok="1">' + A.ICON.token + '<b></b></button><div class="tb-stat hp">' + A.ICON.heart + '<b></b></div><div class="tb-augs"></div></header>' +
      // 左：转转机 + 道具 + 羁绊
      '<aside class="left panel"><div class="crest">' + A.CREST + '</div><div class="machine"><div class="mc-marq"><i class="bulbs"></i><b>' + esc(t(PX ? 'slotTitleS' : 'slotTitle')) + '</b><span class="mc-luck"></span></div>' +
        '<div class="mc-roster" data-help="1"></div><button class="mc-odds" data-help="1">' + [1, 2, 3, 4, 5, 6, 7].map(function (k) { return '<span class="pay t' + k + '">' + A.hex(k, 'rune') + '<i>' + (k + 2) + '</i></span>'; }).join('') + '</button>' +
        '<div class="reels"></div><div class="mc-flash"></div><button class="lever" data-a="spin"><i class="stick"></i><i class="knob"></i></button></div>' +
        '<button class="spin" data-a="spin"></button><div class="got"></div>' +
        '<div class="lab">' + esc(t('items')) + '</div><div class="items"></div>' +
        '<div class="lab">' + esc(t('relTitle')) + '</div><div class="traits rels"></div></aside>' +
      // 中：战场
      '<main class="bf"><div class="bf-scene">' + A.scene() + '</div><i class="portal dream">' + A.PORTAL.dream + '</i><i class="portal nm">' + A.PORTAL.nightmare + '</i>' +
        '<div class="power"><span class="pw-l"><b></b></span><i class="pw-mid">🌙</i><span class="pw-r"><b></b></span></div>' +
        '<div class="cells"></div><i class="divider"></i><div class="units"></div><div class="fx"></div><div class="cap"></div>' + (PX ? '<div class="trcol"></div><div class="trtip" hidden></div>' : '') + '</main>' +
      // 板凳（候场）
      '<section class="bench panel"><span class="lab">' + esc(t('bench')) + '</span><div class="slots"></div></section>' +
      // 商店
      '<footer class="shop panel"><div class="sh-head"><div class="sh-lv"><b class="lvn"></b><span class="xpbar"><i></i></span><small class="xpt"></small></div>' +
        '<div class="sh-gold gold">' + A.ICON.coin + '<b></b></div><div class="sh-pop pop"><i>🧸</i><b></b></div><div class="sh-odds"></div>' +
        '<button class="sh-lock" data-a="lock"></button></div>' +
        '<div class="sh-body"><div class="sbtn"><button class="sb xp" data-a="xp"></button><button class="sb rr" data-a="reroll"></button></div><div class="cards"></div></div><div class="sellzone"></div></footer>' +
      // 右：竖着的按钮
      '<nav class="right"><button class="go" data-a="fight"></button><button class="rbtn" data-sp></button><button class="rbtn skip" data-skip hidden>⏭</button><button class="rbtn" data-menu>' + A.ICON.menu + '</button><button class="rbtn" data-themes title="' + esc(t('theme')) + '">' + THEME_ICON + '</button><button class="rbtn keys" data-keys>⌨</button></nav>' +
      '<div class="info" hidden></div><div class="banner" hidden></div><div class="intro"></div><div class="toast"></div></div>';
    var g = $('.game', stage);
    ui = { g: g, bf: $('.bf', g), cells: $('.cells', g), units: $('.units', g), fx: $('.fx', g), cap: $('.cap', g), slots: $('.bench .slots', g), items: $('.items', g), cards: $('.cards', g), traits: $('.traits', g),
           reels: $('.reels', g), spinBtn: $('.spin', g), lever: $('.lever', g), got: $('.got', g), info: $('.info', g), banner: $('.banner', g), intro: $('.intro', g), toast: $('.toast', g), shop: $('.shop', g), sell: $('.sellzone', g), power: $('.power', g) };
    var ch = '';
    for (var r = 0; r < G.ROWS; r++) for (var c = 0; c < G.COLS; c++) {
      var R = cellRect(r, c);
      if (PX) { ch += '<i class="cell ' + (c < G.MY_COLS ? 'mine' : 'foe') + '" data-r="' + r + '" data-c="' + c + '" style="left:' + (R.x - 36) + 'px;top:' + (R.bottom - 24) + 'px;width:72px;height:30px"></i>'; continue; }
      ch += '<i class="cell ' + (c < G.MY_COLS ? 'mine' : 'foe') + ((r + c) % 2 ? ' alt' : '') + '" data-r="' + r + '" data-c="' + c + '" style="left:' + (R.x - R.w * .46).toFixed(1) + 'px;top:' + (R.bottom - R.lh * .82).toFixed(1) + 'px;width:' + (R.w * .92).toFixed(1) + 'px;height:' + (R.lh * .74).toFixed(1) + 'px"></i>';
    }
    ui.cells.innerHTML = ch;
    var rl = ''; for (var k = 0; k < 9; k++) rl += '<i class="reel" data-k="' + k + '"></i>';
    ui.reels.innerHTML = rl;
    var sl = ''; for (var b = 0; b < G.BENCH; b++) sl += '<i class="slot" data-b="' + b + '"></i>';
    ui.slots.innerHTML = sl;
    g.addEventListener('click', onClick);
    g.addEventListener('pointerdown', onDown); g.addEventListener('contextmenu', onContext);
    g.addEventListener('dblclick', onDbl);
    g.addEventListener('mouseover', function (e) {
      var u = e.target.closest('.u.mine, .u.bn'); hoverUid = u ? +u.dataset.uid : null;
      var tr = e.target.closest('[data-tr]'); if (tr !== hoverTr) { hoverTr = tr; if (phase === 'plan') hiTrait(tr ? tr.dataset.tr : null); if (PX && run) trTip(tr && tr.classList.contains('trr') ? tr.dataset.tr : null, tr); }
    });
    $('[data-sp]', g).textContent = speed + '×';
  }
  // 战场里：4 条纵深（后排在上、小一点），8 列；左边 4 列是自己
  var BF = { w: 900, h: 448, cx: 450, top: 262, lh: 50, cw: 102 };
  function cellRect(r, c) {
    // 像素版：格子一样大（3 倍像素），只往左错一点做出纵深；左边留给羁绊栏
    if (PX) return { x: (88 + c * 26 + (c >= 4 ? 6 : 0) - r * 2) * 3, bottom: (96 + r * 14) * 3, w: 78, lh: 42, k: 1 };
    var k = .8 + r * .067, w = BF.cw * k, x = BF.cx + (c - 3.5) * w + (c < 4 ? -8 : 8), bottom = BF.top + r * BF.lh;
    return { x: x, bottom: bottom, w: w, lh: BF.lh, k: k };
  }
  function place(n, r, c, instant) {
    var R = cellRect(r, c), w = PX ? 96 : R.w * 1.08;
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
    $('.sh-gold b', ui.g).textContent = run.gold;
    $('.tok b', ui.g).textContent = run.tokens || 0;
    $('.hp b', ui.g).textContent = run.hp;
    $('.pop b', ui.g).textContent = run.board.length + '/' + G.slots(run);
    $('.lvn', ui.g).textContent = t('lv', { n: run.level });
    $('.xpt', ui.g).textContent = run.level >= 9 ? 'MAX' : run.xp + '/' + G.XP_NEED[run.level];
    $('.xpbar i', ui.g).style.width = (run.level >= 9 ? 100 : run.xp / G.XP_NEED[run.level] * 100) + '%';
    var od = G.ODDS[run.level] || [];
    $('.sh-odds', ui.g).innerHTML = od.map(function (v, i) { return v ? '<span class="od ' + COST[i + 1] + '" title="' + esc(t('oddsTip', { c: i + 1 })) + '">' + v + '%</span>' : ''; }).join('');
    var lk = $('.sh-lock', ui.g); lk.innerHTML = run.shopLock ? '🔒' : '🔓'; lk.classList.toggle('on', !!run.shopLock); lk.title = t(run.shopLock ? 'unlockShop' : 'lockShop');
    $('.tb-augs', ui.g).innerHTML = (run.augs || []).map(G.augParse).filter(function (p) { return p && G.HEX[p.id]; }).map(function (p) { return '<button class="augchip t' + p.t + '" data-augi="' + p.id + ':' + p.t + '" title="' + esc(hexName(p.id) + ' · ' + hexDesc(p.id, p.t)) + '">' + A.augIcon(p.id, p.t) + '</button>'; }).join('');
    renderUnits(); renderBench(); renderItems(); renderShop(); renderTraits(); renderSlot(); renderAugPick(); renderPower();
    var n = run.board.length, max = G.slots(run);
    ui.cap.innerHTML = n ? '' : '<span>' + esc(t('hintDrag')) + '</span>';
    $('.go', ui.g).innerHTML = A.ICON.sword + '<b>' + esc(t('fight')) + '</b><kbd>␣</kbd>';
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
  // ================= 手脚动画：用桌宠那套网格变形，按动作画出一帧帧（缓存起来），战斗里每只按自己的动作播放 =================
  var RIG = PX ? PXS.rig : (function () {
    var W = window.BDD_WARP2D, PIX = !!window.BDD_PIXEL, FR = PIX ? 52 : 128, cache = {}, budget = 0;
    var POSES = {   // [帧数, 一轮多少毫秒, 是否循环, 每帧的 [左手, 右手, 左脚, 右脚] 角度 + [左脚抬, 右脚抬]]
      idle:  [6, 1800, true, function (p) { var s = Math.sin(p * 6.283); return [[6 * s, -6 * s, 0, 0], [0, 0]]; }],
      walk:  [8, 520, true, function (p) { var s = Math.sin(p * 6.283); return [[26 * s, 26 * s, 12 * s, 12 * s], [-.045 * Math.max(0, s), -.045 * Math.max(0, -s)]]; }],
      atk:   [7, 360, false, function (p) { var a = p < .45 ? -75 * (p / .45) : p < .62 ? -75 + 140 * ((p - .45) / .17) : 65 * (1 - (p - .62) / .38); return [[10 * Math.sin(p * 3.14), a, 0, 0], [0, 0]]; }],
      throw: [7, 360, false, function (p) { var a = p < .5 ? -110 * (p / .5) : -110 + 150 * ((p - .5) / .5); return [[25 * Math.sin(p * 3.14), a, 0, 0], [0, 0]]; }],
      cast:  [7, 520, false, function (p) { var u = Math.sin(Math.min(1, p * 1.6) * 1.571) * (p > .8 ? (1 - p) / .2 : 1); return [[120 * u, -120 * u, 0, 0], [-.03 * u, -.03 * u]]; }],
      hurt:  [4, 240, false, function (p) { var u = Math.sin(p * 3.14); return [[35 * u, -35 * u, 8 * u, -8 * u], [0, 0]]; }],
      cheer: [8, 700, true, function (p) { var u = (Math.sin(p * 6.283) + 1) / 2; return [[70 + 60 * u, -70 - 60 * u, 0, 0], [-.04 * u, -.04 * u]]; }]
    };
    function has(id) { return !!(W && W.limbs(id)); }
    function frame(id, pose, i) {
      var key = id + '|' + pose + '|' + i; if (cache[key]) return cache[key];
      if (budget <= 0) return null;   // 这一帧画够了，下一帧再画（不卡）
      var P = POSES[pose], c = document.createElement('canvas'); c.width = c.height = FR;
      var v = P[3](i / P[0]); if (!W.draw(id, c.getContext('2d'), FR, v[0], v[1])) return null;
      if (PIX && window.BDD_PIXEL_OUTLINE) { var cx = c.getContext('2d'); cx.setTransform(1, 0, 0, 1, 0, 0); window.BDD_PIXEL_OUTLINE(cx, FR, FR); }
      budget--; return (cache[key] = c);
    }
    var last = 0;
    function tick(now) {
      requestAnimationFrame(tick);
      if (now - last < 33) return; last = now; budget = 6;
      var list = document.querySelectorAll('canvas.rig');
      for (var i = 0; i < list.length; i++) {
        var cv = list[i], id = cv.dataset.rig, st = cv.__a || { pose: 'idle', t0: cv.__t0 || (cv.__t0 = now - Math.random() * 2000) };
        var P = POSES[st.pose] || POSES.idle, el = now - st.t0, p = el / (P[1] / speed);
        if (!P[2] && p >= 1) { cv.__a = null; st = { pose: cv.__walk ? 'walk' : 'idle', t0: now }; P = POSES[st.pose]; p = 0; }
        var fi = Math.floor((p % 1) * P[0]) % P[0], f = frame(id, st.pose, fi) || cv.__last;
        if (!f) continue;
        var im = cv.previousElementSibling; if (!im || im.tagName !== 'IMG') continue;
        var w = im.offsetWidth, h = im.offsetHeight; if (!w) continue;
        var M = W.M, cw = w * (1 + 2 * M), px = Math.round(cw * scale * (window.devicePixelRatio || 1));
        if (cv.width !== px) { cv.width = cv.height = px; }
        if (cv.__w !== w || cv.__l !== im.offsetLeft) { cv.__w = w; cv.__l = im.offsetLeft; cv.style.width = cv.style.height = cw + 'px'; cv.style.left = (im.offsetLeft - w * M) + 'px'; cv.style.top = (im.offsetTop - h * M) + 'px'; }
        if (cv.__last !== f || cv.__drawn !== px) { var x = cv.getContext('2d'); x.imageSmoothingEnabled = !PIX; x.clearRect(0, 0, px, px); x.drawImage(f, 0, 0, px, px); cv.__last = f; cv.__drawn = px; }
        if (!cv.__on) { cv.__on = true; cv.classList.add('on'); im.classList.add('rigged'); }
      }
    }
    if (W) requestAnimationFrame(tick);
    function play(node, pose) { var cv = node && node.querySelector('canvas.rig'); if (cv) cv.__a = { pose: pose, t0: performance.now() }; }
    function walking(node, on) { var cv = node && node.querySelector('canvas.rig'); if (!cv) return; cv.__walk = on; if (!cv.__a || cv.__a.pose === 'walk' || cv.__a.pose === 'idle') cv.__a = on ? { pose: 'walk', t0: cv.__a && cv.__a.pose === 'walk' ? cv.__a.t0 : performance.now() } : null; }
    function loopPose(node, pose) { var cv = node && node.querySelector('canvas.rig'); if (cv) cv.__a = { pose: pose, t0: performance.now(), loop: true }; }
    return { has: has, play: play, walking: walking, loopPose: loopPose };
  })();
  function sprite(u, rel) {
    var d = G.UNITS[u.id];
    return '<div class="spr"><i class="sh"></i>' + (PX ? PXS.unitHTML(u.id) : '<img src="' + img(u.id) + '" alt="" draggable="false">' + (RIG.has(u.id) ? '<canvas class="rig" data-rig="' + u.id + '"></canvas>' : '')) +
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
    xp.innerHTML = A.ICON.up + '<b>' + esc(t('buyxp')) + '</b><small>' + A.ICON.coin + '4</small><kbd>F</kbd>';
    rr.innerHTML = A.ICON.reroll + '<b>' + esc(t('reroll')) + '</b><small>' + (run.freeRr > 0 ? '<em class="free">' + esc(t('freeRr', { n: run.freeRr })) + '</em>' : A.ICON.coin + '2') + '</small><kbd>D</kbd>';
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
  function trTier(x, ths) { return x.lv === 0 ? 'off' : x.lv === ths.length ? 'gold' : x.lv === 1 && ths.length > 1 ? 'bronze' : 'silver'; }
  function renderTrack() {   // 像素版顶栏：接下来 5 波（精英、小 Boss、大 Boss 一眼看到）
    var h = '';
    for (var w = run.wave; w < run.wave + 5; w++) { var b = G.bossOf(w), fs = b ? null : G.waveFoes(w), k = b || (fs.some(function (f) { return f.kind === 'big'; }) ? 'big' : 'blob'); h += (w > run.wave ? '<i class="tk-dot"></i>' : '') + '<span class="tk-w' + (w === run.wave ? ' now' : '') + (b ? ' boss k-' + b : k === 'big' ? ' elite' : '') + '" title="' + esc(t('wave', { n: w })) + '"><img src="' + PXS.foeURL(k) + '" alt=""><s>' + w + '</s></span>'; }
    $('.tb-track', ui.g).innerHTML = h;
  }
  function renderTrCol(at, keys) {   // 像素版：羁绊竖着放在战场左边（像金铲铲）
    var col = $('.trcol', ui.g); if (!col) return;
    col.innerHTML = keys.map(function (k) {
      var x = at[k], ths = G.TRAITS[k].at, tier = trTier(x, ths);
      var bp = x.lv ? ths.map(function (n, i) { return '<s class="' + (i < x.lv ? 'on' : '') + '">' + n + '</s>'; }).join('<s>&gt;</s>') : x.n + '/' + ths[0];
      return '<button class="trr ' + tier + '" data-tr="' + k + '">' + PXS.badge(k, tier) + '<b>' + esc(L(X.TR[k])) + '</b><em>' + bp + '</em></button>';
    }).join('');
  }
  function trTip(k, anchor) {   // 鼠标放在羁绊上：效果 + 这个羁绊的所有成员（有的亮、没有的灰）
    var tp = $('.trtip', ui.g); if (!tp) return;
    if (!k) { tp.hidden = true; return; }
    var at = G.activeTraits(run.board), x = at[k] || { n: 0, lv: 0 }, ths = G.TRAITS[k].at, tier = trTier(x, ths);
    var own = {}; run.board.concat(run.bench.filter(Boolean)).forEach(function (u) { own[u.id] = 1; });
    var mem = G.IDS.filter(function (id) { return G.UNITS[id].tr.indexOf(k) > -1; });
    tp.innerHTML = '<div class="tt-h">' + PXS.badge(k, tier) + '<b>' + esc(L(X.TR[k])) + '</b><em>' + x.n + '</em></div><p>' + esc(L(X.TR[k].d)) + '</p>' +
      '<div class="tt-m">' + mem.map(function (id) { return '<span class="' + (own[id] ? 'on' : '') + '"><img src="' + img(id) + '" alt=""></span>'; }).join('') + '</div>';
    tp.hidden = false;
    var r = anchor.getBoundingClientRect(), b = ui.bf.getBoundingClientRect(); tp.style.top = Math.max(6, Math.min((r.top - b.top) / scale, 448 - tp.offsetHeight - 6)) + 'px';
  }
  function renderTraits() {   // 羁绊放在顶栏正中间（一眼能看到）；好朋友 / 闹别扭放左边
    var at = G.activeTraits(run.board), keys = Object.keys(at).sort(function (a, b) { return at[b].lv - at[a].lv || at[b].n - at[a].n; });
    var rl = G.relations(run, run.board);
    if (PX) { renderTrCol(at, keys); renderTrack(); }
    else $('.tb-traits', ui.g).innerHTML = keys.map(function (k) {
      var x = at[k], ths = G.TRAITS[k].at, tier = x.lv === 0 ? 'off' : x.lv === ths.length ? 'gold' : x.lv === 1 && ths.length > 1 ? 'bronze' : 'silver';
      var next = ths.filter(function (n) { return n > x.n; })[0];
      return '<button class="tch ' + tier + '" data-tr="' + k + '"><span class="hex">' + A.traitSvg(k) + '</span><span class="tn"><b>' + esc(L(X.TR[k])) + '</b><small>' + x.n + (next ? ' / ' + next : ' ✓') + '</small></span></button>';
    }).join('') || '<span class="tch-none">' + esc(t('none')) + '</span>';
    var html = rl.friends.map(function (p) { return '<button class="relc fr" data-rel="friend"><img src="' + img(p.a) + '"><i>♥</i><img src="' + img(p.b) + '"></button>'; }).join('');
    html += rl.sulks.map(function (p) { return '<button class="relc sk" data-rel="sulk"><img src="' + img(p.a) + '"><i>💢</i><img src="' + img(p.b) + '"></button>'; }).join('');
    ui.traits.innerHTML = html || '<p class="none">' + esc(t('relNone')) + '</p>';
  }
  // 鼠标放在羁绊上：场上、板凳、商店里有这个羁绊的都亮起来
  function hiTrait(k) {
    ui.g.querySelectorAll('.hl').forEach(function (n) { n.classList.remove('hl'); });
    if (!k) return;
    var has = function (id) { return G.UNITS[id] && G.UNITS[id].tr.indexOf(k) > -1; };
    run.board.concat(run.bench.filter(Boolean)).forEach(function (u) { if (G.unitTraits(u).indexOf(k) > -1) { var n = ui.g.querySelector('.u[data-uid="' + u.uid + '"]'); if (n) n.classList.add('hl'); } });
    ui.cards.querySelectorAll('[data-buy]').forEach(function (c) { if (has(run.shop[+c.dataset.buy])) c.classList.add('hl'); });
  }

  // ---------- 幸运转转机 ----------
  function reelFace(id) { var d = G.UNITS[id]; return '<span class="rf ' + COST[d ? d.cost : 1] + '"><img src="' + img(id) + '" alt="" draggable="false"></span>'; }
  function renderSlot(spinning) {
    var free = run.freeSpin > 0, last = run.slot, off = !!run.augOffer || (!free && (run.tokens || 0) < 1) || phase !== 'plan';
    ui.spinBtn.innerHTML = '<span class="sp-gem">' + A.hex(7, 'rune') + '</span><b>' + esc(t('spin')) + '</b><kbd>Q</kbd><small>' + (free ? esc(t('freeN', { n: run.freeSpin })) : A.ICON.token + '1') + '</small>';
    ui.spinBtn.disabled = off; ui.lever.disabled = off;
    ui.spinBtn.classList.toggle('free', free);
    var lk = run.luck || 0; $('.mc-luck', ui.g).innerHTML = [0, 1, 2, 3].map(function (i) { return '<i class="' + (i < lk ? 'on' : '') + '"></i>'; }).join(''); $('.mc-luck', ui.g).title = t('luck');
    $('.mc-roster', ui.g).innerHTML = (run.reel || []).map(function (id) { return '<span class="ro" title="' + esc(nm(id)) + '">' + reelFace(id) + '</span>'; }).join('');
    if (spinning) return;
    var reel = run.reel || [], g = last ? last.g : [0, 2, 1, 3, 5, 0, 4, 1, 0].map(function (k) { return reel[k] || reel[0]; });
    ui.reels.querySelectorAll('.reel').forEach(function (n, i) { n.innerHTML = reelFace(g[i]); n.dataset.sym = g[i]; n.classList.toggle('dim', !last); });
    markWin(last);
  }
  function markWin(res) {
    var cells = ui.reels.querySelectorAll('.reel');
    cells.forEach(function (n) { n.className = n.className.replace(/\s?(win|line|t\d)/g, ''); });
    if (!res) return;
    if (res.tier) cells.forEach(function (n, i) { if (res.g[i] === res.sym) n.classList.add('win', 't' + res.tier); });
    (res.hits || []).forEach(function (h) { G.LINES[h.line].forEach(function (i) { cells[i].classList.add('line'); }); });
  }
  function flyUnit(id, fromEl, idx) {   // 召唤：头像从转盘那条线飞到板凳上
    var a = fromEl.getBoundingClientRect(), A0 = toStage(a.left + a.width / 2, a.top + a.height / 2);
    var slots = ui.slots.querySelectorAll('.slot'), tgt = null;
    for (var k = slots.length - 1; k >= 0; k--) { var u = slots[k].querySelector('.u'); if (u && run.bench[k] && run.bench[k].id === id) { tgt = slots[k]; break; } }
    var b = (tgt || ui.slots).getBoundingClientRect(), B = toStage(b.left + b.width / 2, b.top + b.height / 2);
    var n = el('i', 'flyunit', '<img src="' + img(id) + '" alt="">'); n.style.left = A0.x + 'px'; n.style.top = A0.y + 'px'; ui.g.appendChild(n);
    var dx = B.x - A0.x, dy = B.y - A0.y;
    var an = n.animate([{ transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.5)', opacity: 1, offset: .2 },
      { transform: 'translate(calc(-50% + ' + dx * .5 + 'px), calc(-50% + ' + (dy * .5 - 120) + 'px)) scale(1.3) rotate(-12deg)', offset: .6 },
      { transform: 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px)) scale(.8)' }], { duration: 900, delay: idx * 220, easing: 'cubic-bezier(.4,0,.5,1)', fill: 'forwards' });
    an.onfinish = function () { n.remove(); if (tgt) { var u = tgt.querySelector('.u'); if (u) u.animate([{ transform: 'scale(1.4)', filter: 'brightness(2)' }, { transform: 'scale(1)', filter: 'none' }], 350); } var r = tgt ? tgt.getBoundingClientRect() : b, P = toStage(r.left + r.width / 2, r.top + r.height / 2); burstAt(P.x, P.y); };
  }
  function burstAt(x, y) { for (var i = 0; i < 10; i++) { var s = el('i', 'vfx spark'); s.style.left = x + 'px'; s.style.top = y + 'px'; s.style.background = ['#ffe08a', '#fff', '#ff8fb3'][i % 3]; ui.g.appendChild(s); var a = Math.random() * 6.3, d = 30 + Math.random() * 30; s.animate([{ transform: 'translate(-50%,-50%)', opacity: 1 }, { transform: 'translate(calc(-50% + ' + Math.cos(a) * d + 'px), calc(-50% + ' + Math.sin(a) * d + 'px)) scale(.3)', opacity: 0 }], { duration: 500, fill: 'forwards' }); setTimeout(function (s) { s.remove(); }.bind(null, s), 520); } }
  function doSpin() {
    if (phase !== 'plan') return;
    if (!G.act(run, 'spin')) { if (!(run.freeSpin > 0) && (run.tokens || 0) < 1) tip(t('tokNeed')); return; }
    persist();
    var res = run.slot, reels = ui.reels.children, keys = run.reel;
    phase = 'spinning'; renderSlot(true); markWin(null); ui.got.innerHTML = '';
    ui.lever.classList.remove('pull'); void ui.lever.offsetWidth; ui.lever.classList.add('pull');
    for (var i = 0; i < 9; i++) reels[i].classList.add('rolling');
    var iv = setInterval(function () { for (var i = 0; i < 9; i++) if (reels[i].classList.contains('rolling')) reels[i].innerHTML = reelFace(keys[Math.floor(Math.random() * keys.length)]); }, 80);
    [0, 1, 2].forEach(function (col) {
      setTimeout(function () {
        for (var row = 0; row < 3; row++) { var k = row * 3 + col; reels[k].classList.remove('rolling', 'dim'); reels[k].innerHTML = reelFace(res.g[k]); reels[k].classList.add('stop'); }
        if (col === 2) {
          clearInterval(iv);
          setTimeout(function () {
            ui.reels.querySelectorAll('.stop').forEach(function (n) { n.classList.remove('stop'); });
            markWin(res);
            if (res.tier >= 4) { var fl = $('.mc-flash', ui.g); fl.className = 'mc-flash t' + res.tier; void fl.offsetWidth; fl.classList.add('on'); }
            ui.got.innerHTML = res.got.map(function (x) { return '<span class="gotx">' + gotLabel(x) + '</span>'; }).join('') || '<span class="miss">…</span>';
            var sum = res.summoned || [], wait = sum.length ? 700 + sum.length * 220 : 0;
            if (sum.length) { renderBench(); sum.forEach(function (s, k) { flyUnit(s.id, reels[G.LINES[s.line][1]], k); }); }
            setTimeout(function () {
              holdPick = !!run.augOffer; phase = 'plan'; renderAll();
              if (holdPick) setTimeout(function () { holdPick = false; renderAugPick(); }, res.tier >= 4 ? 1300 : 800);
            }, wait);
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
    if (x[0] === 'unit') return '<span class="gu"><img src="' + img(x[1]) + '" alt=""></span>' + esc(nm(x[1]));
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
    if ((b = e.target.closest('[data-sp]'))) { speed = speed >= 3 ? 1 : speed + 1; window.BDD_PX_SPEED = speed; b.textContent = speed + '×'; try { localStorage.setItem('bdd_brawl_speed', speed); } catch (er) { /* ignore */ } return; }
    if ((b = e.target.closest('[data-menu]'))) { showMenu(); return; }
    if ((b = e.target.closest('[data-themes]'))) { showThemes(ui.info); return; }
    if ((b = e.target.closest('[data-theme]'))) { if (run) persist(); PXS.set(b.dataset.theme); return; }
    if ((b = e.target.closest('[data-keys]'))) { showKeys(); return; }
    if ((b = e.target.closest('[data-skip]'))) { skipBattle(); return; }
    if ((b = e.target.closest('[data-augi]'))) { var pp = G.augParse(b.dataset.augi); tip(t('tier' + pp.t) + ' · ' + hexName(pp.id) + ' · ' + hexDesc(pp.id, pp.t)); return; }
    if ((b = e.target.closest('[data-help]'))) { tip(t('slotHelp')); return; }
    if ((b = e.target.closest('[data-tok]'))) { tip(t('tokHelp')); return; }
    if (phase !== 'plan') { if (lastPtr === 'touch' && e.target.closest('.u')) showInfo(e.target.closest('.u')); return; }
    if (dragJustEnded) return;
    if ((b = e.target.closest('[data-augrr]'))) { if (G.act(run, 'augrr')) { persist(); renderAugPick(); } return; }
    if ((b = e.target.closest('[data-aug]'))) { if (G.act(run, 'aug', +b.dataset.aug)) { persist(); plan(); } return; }
    if ((b = e.target.closest('[data-buy]'))) { var id0 = run.shop[+b.dataset.buy]; if (G.act(run, 'buy', +b.dataset.buy)) { b.classList.add('bought'); setTimeout(function () { plan(); }, 150); } else toast(run.gold < G.UNITS[id0].cost ? '🪙 ×' : t('hintBench')); return; }
    if ((b = e.target.closest('[data-a]'))) {
      var a = b.dataset.a;
      if (a === 'xp') { if (G.act(run, 'xp')) { plan(); var lv = $('.sh-lv', ui.g); lv.classList.remove('pulse'); void lv.offsetWidth; lv.classList.add('pulse'); } return; }
      if (a === 'lock') { G.act(run, 'lock'); persist(); renderAll(); return; }
      if (a === 'reroll') { if (G.act(run, 'reroll')) { plan(); ui.cards.classList.remove('roll'); void ui.cards.offsetWidth; ui.cards.classList.add('roll'); } return; }
      if (a === 'spin') { doSpin(); return; }
      if (a === 'fight') { if (run.augOffer) { renderAugPick(); return; } doFight(); return; }
    }
    if ((b = e.target.closest('.reel'))) { tip(nm(b.dataset.sym) + ' · ' + t('slotHelp')); return; }
    if ((b = e.target.closest('[data-tr]'))) { tip(L(X.TR[b.dataset.tr].d)); return; }
    if ((b = e.target.closest('[data-rel]'))) { tip(t(b.dataset.rel)); return; }
    if ((b = e.target.closest('[data-it]'))) { showItem(run.items[+b.dataset.it]); return; }
    if ((b = e.target.closest('.u'))) { if (lastPtr === 'touch') showInfo(b); return; }   // 电脑上：右键看详情、双击上下场
    ui.info.hidden = true;
  }
  function tip(s) { ui.info.innerHTML = '<p>' + esc(s) + '</p>'; ui.info.hidden = false; clearTimeout(tip.t); tip.t = setTimeout(function () { ui.info.hidden = true; }, 3500); }
  // ---------- 详情（右键 / 长按）：技能、站位、羁绊、装备 ----------
  function showInfo(node) {
    var uid = +node.dataset.uid, u = null;
    if (node.dataset.foe) { showFoe(node.dataset.foe); return; }
    run.board.concat(run.bench.filter(Boolean)).forEach(function (x) { if (x.uid === uid) u = x; });
    if (!u && fighters[uid]) u = { id: fighters[uid].id, star: fighters[uid].star, items: fighters[uid].items || [], r: fighters[uid].r, c: fighters[uid].c };
    if (!u) return;
    showUnit(u, run.board.indexOf(u) > -1 ? 'board' : run.bench.indexOf(u) > -1 ? 'bench' : 'battle');
  }
  function showUnit(u, where) {
    var d = G.UNITS[u.id], m = u.star === 1 ? 1 : u.star === 2 ? 1.8 : 3.24, ab = X.AB[d.ab], abTxt = ab ? L(ab) : '', abName = abTxt.split(/[:：]/)[0], abDesc = abTxt.split(/[:：]/).slice(1).join('：');
    var melee = d.rng <= 1, role = melee ? t('roleMelee') : t('roleRanged', { n: d.rng });
    var pos = where === 'board' || where === 'battle' ? t('posCell', { r: u.r + 1, c: u.c + 1 }) + (u.c === G.MY_COLS - 1 ? ' · ' + t('posFront') : u.c === 0 ? ' · ' + t('posBack') : '') : where === 'bench' ? t('posBench') : t('posShop');
    var at = G.activeTraits(run.board);
    var tr = G.unitTraits(u).map(function (x) {
      var a = at[x] || { n: 0, lv: 0 }, ths = G.TRAITS[x].at;
      return '<div class="itr2 ' + (a.lv ? 'on' : '') + '">' + (PX ? PXS.badge(x, a.lv ? 'gold' : 'off') : '<span class="hex">' + A.traitSvg(x) + '</span>') + '<div><b>' + esc(L(X.TR[x])) + '</b><span class="pips">' + ths.map(function (n) { return '<i class="' + (a.n >= n ? 'ok' : '') + '">' + n + '</i>'; }).join('') + '</span><small>' + esc(L(X.TR[x].d)) + '</small></div></div>';
    }).join('');
    ui.info.innerHTML = '<button class="ix" data-close>×</button><div class="ihead ' + COST[d.cost] + '"><span class="iart"><img src="' + img(u.id) + '"></span><div><b>' + esc(nm(u.id)) + '</b>' + stars(u.star) + '<span class="role ' + (melee ? 'm' : 'r') + '">' + esc(role) + '</span></div><em>' + A.ICON.coin + d.cost + '</em></div>' +
      '<div class="isec"><h4>' + esc(t('ab')) + ' · ' + esc(abName) + '<span class="mana">' + esc(t('manaN', { n: d.mana })) + '</span></h4><p>' + esc(abDesc) + '</p></div>' +
      '<div class="isec"><h4>' + esc(t('posH')) + '</h4><p>' + esc(pos) + '</p><p class="hint2">' + esc(melee ? t('posTipMelee') : t('posTipRanged')) + '</p></div>' +
      '<div class="isec"><h4>' + esc(t('traits')) + '</h4>' + tr + '</div>' +
      '<div class="stats">' + [['❤', Math.round(d.hp * m)], ['⚔', Math.round(d.atk * m)], ['⚡', d.as], ['🎯', d.rng], ['🛡', d.arm]].map(function (s) { return '<span><i>' + s[0] + '</i>' + s[1] + '</span>'; }).join('') + '</div>' +
      (u.items.length ? '<div class="isec"><h4>' + esc(t('gear')) + '</h4>' + u.items.map(function (it) { return '<p class="iit">' + itemIcon(it) + '<span>' + esc(itemDesc(it)) + '</span></p>'; }).join('') + '</div>' : '') +
      (phase === 'plan' && (where === 'board' || where === 'bench') ? '<button class="sellbtn" data-sell="' + u.uid + '">' + A.ICON.coin + esc(t('sell', { n: G.sellValue(u) })) + '</button>' : '');
    openInfo();
    var sb = ui.info.querySelector('[data-sell]');
    if (sb) sb.onclick = function (ev) { ev.stopPropagation(); if (G.act(run, 'sell', +sb.dataset.sell)) { ui.info.hidden = true; plan(); } };
  }
  function showFoe(kind) {
    var nmF = { blob: t('foeMinion'), spike: t('foeMinionR'), big: t('foeElite'), chief: t('miniBoss'), king: t('bigBoss') }[kind] || kind;
    ui.info.innerHTML = '<button class="ix" data-close>×</button><div class="ihead"><span class="iart foe">' + A.foe(kind) + '</span><div><b>' + esc(nmF) + '</b></div><em>' + A.ICON.coin + (G.KILL_GOLD[kind] || 1) + '</em></div>' +
      '<div class="isec"><p>' + esc(t('foeInfo_' + kind)) + '</p></div>';
    openInfo();
  }
  function showItem(it) {
    ui.info.innerHTML = '<button class="ix" data-close>×</button><div class="ihead"><span class="iart">' + itemIcon(it) + '</span><div><b>' + esc(itemName(it)) + '</b><p class="ist">' + esc(itemStats(it)) + '</p></div></div>' + recipeHtml(it);
    openInfo();
  }
  function openInfo() {
    ui.info.hidden = false; clearTimeout(tip.t);
    var x = ui.info.querySelector('[data-close]'); if (x) x.onclick = function (ev) { ev.stopPropagation(); ui.info.hidden = true; };
  }
  function onContext(e) {   // 右键：看详情
    var n = e.target.closest('.u, [data-buy], [data-it], [data-tr]');
    if (!n) return;
    e.preventDefault();
    if (n.classList.contains('u')) showInfo(n);
    else if (n.dataset.buy != null) { var id = run.shop[+n.dataset.buy]; if (id) showUnit({ id: id, star: 1, items: [] }, 'shop'); }
    else if (n.dataset.it != null) showItem(run.items[+n.dataset.it]);
    else if (n.dataset.tr) tip(L(X.TR[n.dataset.tr].d));
  }
  var THEME_ICON = '<svg viewBox="0 0 8 8" shape-rendering="crispEdges"><path fill="currentColor" d="M2 0h4v1h1v1h1v3h-1v1h-2v1h-1v1h-2v-1h-1v-1h-1v-4h1v-1h1z"/><rect x="2" y="2" width="1" height="1" fill="#ff6f9e"/><rect x="4" y="1" width="1" height="1" fill="#ffd24a"/><rect x="6" y="3" width="1" height="1" fill="#6cb4ff"/><rect x="2" y="4" width="1" height="1" fill="#5fd69a"/></svg>';
  function themeList() {
    return '<div class="thl">' + PXS.ORDER.map(function (k) {
      var T = PXS.THEMES[k], sw = T ? '<i style="background:' + T.panel[0] + ';box-shadow:inset 0 0 0 3px ' + T.panel[1] + '"></i><i style="background:' + T.a[1] + '"></i><i style="background:' + T.go[1] + '"></i><i style="background:' + T.b[1] + '"></i>' : '<i class="hd">HD</i>';
      return '<button class="thb' + (PXS.theme === k ? ' on' : '') + '" data-theme="' + k + '"><span class="sw">' + sw + '</span><b>' + esc(PXS.name(k, lang)) + '</b></button>';
    }).join('') + '</div>';
  }
  function showThemes(box) { box.innerHTML = '<button class="ix" data-close>×</button><h3 class="thh">' + esc(t('theme')) + '</h3>' + themeList(); box.hidden = false; var x = box.querySelector('[data-close]'); if (x) x.onclick = function () { box.hidden = true; }; }
  function showMenu() {
    ui.info.innerHTML = '<button class="sellbtn" data-quit>' + esc(t('quit')) + '</button>';
    ui.info.hidden = false;
    ui.info.querySelector('[data-quit]').onclick = function () { persist(); title(); };
  }

  // ---------- 快捷操作：双击上场 / 下场，键盘快捷键 ----------
  var hoverUid = null, hoverTr = null;
  function quickPlace(uid) {   // 板凳上的 → 场上空位（近战放前排，远程放后排）；场上的 → 板凳
    var onBoard = run.board.some(function (u) { return u.uid === uid; });
    if (onBoard) { var b = run.bench.indexOf(null); if (b < 0) { toast(t('benchFull')); return false; } return G.act(run, 'move', uid, { bench: b }); }
    var u = run.bench.filter(Boolean).filter(function (x) { return x.uid === uid; })[0]; if (!u) return false;
    if (run.board.length >= G.slots(run)) { toast(t('hintFull')); return false; }
    var melee = G.UNITS[u.id].rng <= 1, cols = melee ? [3, 2, 1, 0] : [0, 1, 2, 3], rows = [1, 2, 0, 3];
    for (var ci = 0; ci < 4; ci++) for (var ri = 0; ri < 4; ri++) { var r = rows[ri], c = cols[ci]; if (!run.board.some(function (x) { return x.r === r && x.c === c; })) return G.act(run, 'move', uid, { r: r, c: c }); }
    return false;
  }
  function onDbl(e) { if (phase !== 'plan') return; var u = e.target.closest('.u.mine, .u.bn'); if (!u) return; if (quickPlace(+u.dataset.uid)) { persist(); plan(); } }
  document.addEventListener('keydown', function (e) {
    if (!ui.g || !document.body.contains(ui.g) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    var k = e.key.toLowerCase();
    if (k === 'escape') { ui.info.hidden = true; return; }
    if (phase === 'battle' && (k === ' ' || k === 's')) { e.preventDefault(); skipBattle(); return; }
    if (phase !== 'plan' || run.augOffer) return;
    var btn = function (sel) { var b = $(sel, ui.g); if (b && !b.disabled) b.click(); };
    if (k === 'd') btn('[data-a=reroll]');
    else if (k === 'f') btn('[data-a=xp]');
    else if (k === 'q') btn('.spin');
    else if (k === ' ') { e.preventDefault(); btn('[data-a=fight]'); }
    else if (k === 'e' && hoverUid != null) { if (G.act(run, 'sell', hoverUid)) { hoverUid = null; persist(); plan(); } }
    else if (k === 'w' && hoverUid != null) { if (quickPlace(hoverUid)) { persist(); plan(); } }
    else if (/^[1-5]$/.test(k)) { var c = ui.cards.querySelector('[data-buy="' + (+k - 1) + '"]'); if (c) c.click(); }
  });
  function showKeys() { tip(t('keysHelp')); }

  // ---------- 拖动（坐标换算到 1280×720 舞台里） ----------
  var drag = null, dragJustEnded = false;
  var lastPtr = 'mouse';
  function onDown(e) {
    lastPtr = e.pointerType || 'mouse';
    if (phase !== 'plan' || e.button > 0) return;
    var u = e.target.closest('.u'), it = e.target.closest('[data-it]');
    if (!u && !it) return;
    drag = { x0: e.clientX, y0: e.clientY, uid: u ? +u.dataset.uid : null, it: it ? +it.dataset.it : null, src: u || it, ghost: null, moved: false };
    if (e.pointerType === 'touch') {   // 手机：长按看详情
      var tgt = e.target;
      drag.lp = setTimeout(function () { if (drag && !drag.moved) { window.removeEventListener('pointermove', onMove); drag = null; dragJustEnded = true; setTimeout(function () { dragJustEnded = false; }, 400); onContext({ target: tgt, preventDefault: function () {} }); } }, 550);
    }
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp, { once: true });
  }
  function onMove(e) {
    if (!drag) return;
    if (!drag.moved && Math.abs(e.clientX - drag.x0) + Math.abs(e.clientY - drag.y0) < 8) return;
    if (!drag.moved) {
      drag.moved = true; clearTimeout(drag.lp);
      drag.ghost = el('div', 'ghost', drag.uid != null ? '<img src="' + img(findUnit(drag.uid).id) + '">' : drag.src.innerHTML);
      ui.g.appendChild(drag.ghost); drag.src.classList.add('lifted');
      ui.g.classList.add(drag.uid != null ? 'dragging-u' : 'dragging-it');
      if (drag.uid != null) { var u = findUnit(drag.uid); if (u) ui.sell.innerHTML = A.ICON.coin + esc(t('sell', { n: G.sellValue(u) })); }
    }
    var p = toStage(e.clientX, e.clientY);
    drag.ghost.style.transform = 'translate(' + (p.x - 45) + 'px,' + (p.y - 70) + 'px)';
    var over = hit(e.clientX, e.clientY);
    ui.g.querySelectorAll('.over').forEach(function (n) { n.classList.remove('over'); });
    if (over) over.classList.add('over');
    // 拖零件到一只身上：提前告诉你会合成什么
    if (drag.it != null) {
      var it = run.items[drag.it], made = null, tu = over && over.dataset.uid ? findUnit(+over.dataset.uid) : null;
      if (tu && G.ITEMS[it] && G.ITEMS[it].comp) tu.items.forEach(function (x) { if (!made && G.ITEMS[x] && G.ITEMS[x].comp) made = G.combine(x, it); });
      var pv = drag.pv || (drag.pv = el('div', 'combo-pv')); if (!pv.parentNode) ui.g.appendChild(pv);
      pv.hidden = !made; if (made) { pv.innerHTML = '→ ' + itemIcon(made) + '<b>' + esc(itemName(made)) + '</b><small>' + esc(itemStats(made)) + '</small>'; pv.style.transform = 'translate(' + (p.x + 26) + 'px,' + (p.y - 10) + 'px)'; }
    }
  }
  function findUnit(uid) { var r = null; run.board.concat(run.bench.filter(Boolean)).forEach(function (u) { if (u.uid === uid) r = u; }); return r; }
  // 放下的目标：板凳 / 卖掉区看手指下面是什么；场上的格子按“离手指最近的格子中心”算，不会被前排的模型挡住
  function boardPoint(x, y) { var b = ui.bf.getBoundingClientRect(); return { x: (x - b.left) / scale, y: (y - b.top) / scale, inside: x >= b.left && x <= b.right && y >= b.top && y <= b.bottom }; }
  function nearestCell(x, y) {
    var P = boardPoint(x, y); if (!P.inside) return null;
    var best = null, bd = 1e9;
    for (var r = 0; r < G.ROWS; r++) for (var c = 0; c < G.MY_COLS; c++) {
      var R = cellRect(r, c), cx = R.x, cy = R.bottom - R.lh * .45, dx = (P.x - cx) / R.w, dy = (P.y - cy) / R.lh, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = [r, c]; }
    }
    return best && bd < 1.6 ? ui.cells.querySelector('.cell[data-r="' + best[0] + '"][data-c="' + best[1] + '"]') : null;
  }
  function hit(x, y) {
    var gh = drag && drag.ghost; if (gh) gh.style.display = 'none';
    var n = document.elementFromPoint(x, y);
    if (gh) gh.style.display = '';
    if (drag.uid != null) {
      if (n) { var slot = n.closest('.slot'); if (slot) return slot; if (n.closest('.shop')) return ui.sell; }
      return nearestCell(x, y);
    }
    if (n) { var bu = n.closest('.slot .u'); if (bu) return bu; }
    var cell = nearestCell(x, y); if (!cell) return null;
    var u = ui.units.querySelector('.u.mine[data-r="' + cell.dataset.r + '"][data-c="' + cell.dataset.c + '"]');
    return u || null;
  }
  function onUp(e) {
    window.removeEventListener('pointermove', onMove);
    if (!drag) return;
    var d = drag; clearTimeout(d.lp);
    if (!d.moved) { drag = null; return; }
    dragJustEnded = true; setTimeout(function () { dragJustEnded = false; }, 50);
    var target = hit(e.clientX, e.clientY);
    drag = null; d.ghost.remove(); if (d.pv) d.pv.remove();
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
  // ================= 战斗动画 =================
  // 规则（谁打谁、掉多少血）全在 core.js 里算好了；这里只负责把它演得好看：
  // 从传送门登场、蹦蹦跳跳走路、蓄力挥砍、抛物线子弹、受击闪白击退、技能特效、倒下爆开、金币飞进钱包
  var curLoot = {}, hold = {}, coinShown = 0, skipNow = false, curRes = null;
  function skipBattle() { if (phase === 'battle') skipNow = true; }
  var PORTAL_L = { x: 38, y: 250 }, PORTAL_R = { x: 852, y: 250 }, BF_X = 292, BF_Y = 56;
  function ms(x) { return x / speed; }
  function anim(n, frames, dur, opt) { if (!n || !n.animate) return null; var o = { duration: ms(dur), easing: 'ease-out' }; if (opt) Object.keys(opt).forEach(function (k) { o[k] = opt[k]; }); return n.animate(frames, o); }
  function center(f) { return cellXY(f.r, f.c); }
  function fxAt(cls, x, y, html) { var n = el('i', 'vfx ' + cls, html || null); n.style.left = x + 'px'; n.style.top = y + 'px'; ui.fx.appendChild(n); return n; }
  function gone(n, t) { setTimeout(function () { if (n && n.parentNode) n.remove(); }, ms(t)); }
  function shake(power) {
    var p = power || 6;
    anim(ui.bf, [{ transform: 'translate(0,0)' }, { transform: 'translate(' + -p + 'px,' + p * .5 + 'px)' }, { transform: 'translate(' + p * .8 + 'px,' + -p * .4 + 'px)' }, { transform: 'translate(' + -p * .4 + 'px,' + p * .3 + 'px)' }, { transform: 'translate(0,0)' }], 260, { easing: 'linear' });
  }
  function sparks(x, y, color, n, spread, size) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, d = (spread || 40) * (.5 + Math.random() * .7), s = fxAt('spark', x, y);
      s.style.background = color; var z = (size || 7) * (.6 + Math.random() * .7); s.style.width = s.style.height = z + 'px';
      anim(s, [{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: 'translate(calc(-50% + ' + Math.cos(a) * d + 'px), calc(-50% + ' + (Math.sin(a) * d - 10) + 'px)) scale(.2)', opacity: 0 }], 420 + Math.random() * 200, { easing: 'cubic-bezier(.2,.8,.4,1)', fill: 'forwards' });
      gone(s, 650);
    }
  }
  function ring(x, y, cls, size, dur) {
    var r = fxAt('ring ' + (cls || ''), x, y); r.style.width = r.style.height = size + 'px';
    anim(r, [{ transform: 'translate(-50%,-50%) scale(.15)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 0 }], dur || 500, { fill: 'forwards' });
    gone(r, (dur || 500) + 50);
  }
  function face(f, dir) { if (!dir) return; f.dir = dir; f.face.style.transform = 'scaleX(' + (f.side ? -dir : dir) + ')'; }
  function wrapBody(n) {   // spr > face > body > 图（走路、挥砍、受击都动 body；转身动 face）
    var spr = n.querySelector('.spr'), pic = spr.querySelector('canvas.pxs, img, .foe-svg'), rig = spr.querySelector('canvas.rig');
    var fc = el('i', 'face'), body = el('i', 'body'); fc.appendChild(body); spr.insertBefore(fc, pic); body.appendChild(pic); if (rig) body.appendChild(rig);
    return { face: fc, body: body };
  }
  function hopTo(f, r, c, dur) {   // 走路：平滑地滑过去，身体左右摇摆（不再蹦）
    var dc = c - f.c; if (dc) face(f, Math.sign(dc));
    f.r = r; f.c = c;
    f.n.style.transition = 'left ' + ms(dur) + 'ms linear, top ' + ms(dur) + 'ms linear, width ' + ms(dur) + 'ms linear, height ' + ms(dur) + 'ms linear';
    place(f.n, r, c);
    f.n.style.zIndex = 10 + r * 10;
    if (!f.walking) { f.walking = true; f.n.classList.add('walking'); f.n.style.setProperty('--wd', ms(420) + 'ms'); RIG.walking(f.n, true); }
    clearTimeout(f.walkT); f.walkT = setTimeout(function () { f.walking = false; f.n.classList.remove('walking'); RIG.walking(f.n, false); }, ms(dur + 120));
  }
  function delayFor(uid) { var t = hold[uid] || 0, now = performance.now(); return t > now ? t - now : 0; }
  function later(uid, fn) { var d = delayFor(uid); if (d) setTimeout(fn, d); else fn(); }
  function play(res) {
    fighters = {}; curLoot = res.loot || {}; hold = {};
    ui.units.innerHTML = ''; ui.fx.innerHTML = '';
    var tm = 0, tf = 0, mine = 0, foes = 0;
    coinShown = run.gold - res.income - (res.drops || []).reduce(function (a, d) { return a + (d[0] === 'gold' ? d[1] : 0); }, 0);
    $('.sh-gold b', ui.g).textContent = coinShown;
    res.start.forEach(function (f) {
      var foe = f.side === 1, kind = foe ? f.id.slice(4) : null;
      var n = el('div', 'u ' + (foe ? 'foe k-' + kind : 'mine s' + f.star));
      n.dataset.uid = f.uid; if (foe) n.dataset.foe = kind;
      n.innerHTML = (foe ? '<div class="spr"><i class="sh"></i>' + A.foe(kind) + '</div>' : sprite({ id: f.id, star: f.star, items: f.items || [] }, { sulk: f.sulk, friend: f.friend }));
      n.querySelector('.spr').insertAdjacentHTML('beforeend', '<b class="bar"><i class="lag"></i><i class="hpb"></i><i class="shb"></i></b>');
      var w = wrapBody(n);
      ui.units.appendChild(n); place(n, f.r, f.c, true);
      var F = fighters[f.uid] = { n: n, s: n.querySelector('.spr'), face: w.face, body: w.body, hp: f.hp, max: f.hp, shield: f.shield || 0, id: f.id, kind: kind, star: f.star, items: f.items, r: f.r, c: f.c, side: f.side, rng: f.rng || 1, dir: foe ? -1 : 1 };
      if (foe) tf += f.hp; else tm += f.hp;
      bar(F); shieldFx(F);
      // 登场：我方从左边的梦之门跳出来，噩梦团子从右边的漩涡里冒出来
      var P = foe ? PORTAL_R : PORTAL_L, R = cellXY(f.r, f.c), k = foe ? foes++ : mine++, delay = 80 + k * 90;
      var dx = P.x - R.x, dy = P.y - R.y;
      n.style.opacity = '0';
      setTimeout(function () {
        n.style.opacity = '';
        n.classList.add('walking'); n.style.setProperty('--wd', ms(420) + 'ms'); RIG.walking(n, true);
        anim(n, [{ transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.35)', opacity: 0 }, { transform: 'translate(' + dx * .85 + 'px,' + dy * .85 + 'px) scale(.8)', opacity: 1, offset: .15 }, { transform: 'none' }], 900, { easing: 'cubic-bezier(.25,.6,.4,1)' });
        setTimeout(function () { n.classList.remove('walking'); RIG.walking(n, false); }, ms(900));
        sparks(P.x, P.y, foe ? '#c58cff' : '#fff0b0', 6, 30, 6);
      }, ms(delay));
    });
    renderPower(tm, tf);
    var intro = 80 + Math.max(mine, foes) * 90 + 700;
    var i = 0, ev = res.ev, tk = -intro / 1000 * 20, last = performance.now(), endAt = null, step;
    skipNow = false; curRes = res; $('[data-skip]', ui.g).hidden = false;
    step = function (now) {
      if (skipNow) { ui.fx.innerHTML = ''; finish(res); return; }
      var dt = Math.min(.1, (now - last) / 1000); last = now;
      tk += dt * 20 * speed;
      while (i < ev.length && ev[i][0] <= tk) handle(ev[i++]);
      if (i >= ev.length && endAt === null) { endAt = now + ms(1100); setTimeout(function () { cheer(res); }, ms(350)); }
      if (endAt !== null && now >= endAt) { finish(res); return; }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  function cheer(res) {   // 打完：赢的一方蹦起来
    Object.keys(fighters).forEach(function (k, j) {
      var f = fighters[k]; if (f.hp <= 0 || (f.side === 0) !== !!res.win) return;
      setTimeout(function () { RIG.loopPose(f.n, 'cheer'); anim(f.body, [{ transform: 'none' }, { transform: 'translateY(-10%)', offset: .45 }, { transform: 'none' }], 520); }, j * 70);
    });
  }
  function livePower() { var m = 0, f = 0; Object.keys(fighters).forEach(function (k) { var x = fighters[k]; if (x.hp > 0) { if (x.side) f += x.hp; else m += x.hp; } }); renderPower(m, f); }
  function bar(f) {
    var hp = Math.max(0, f.hp), tot = Math.max(f.max, hp + f.shield), p = hp / tot * 100;
    f.n.querySelector('.hpb').style.width = p + '%'; f.n.querySelector('.lag').style.width = p + '%';
    var sh = f.n.querySelector('.shb'); sh.style.left = p + '%'; sh.style.width = (f.shield / tot * 100) + '%';
  }
  function shieldFx(f) {
    var b = f.s.querySelector('.bubble');
    if (f.shield > 0 && !b) { b = el('i', 'bubble'); f.s.appendChild(b); anim(b, [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.1)', opacity: 1, offset: .7 }, { transform: 'scale(1)' }], 300); }
    else if (f.shield <= 0 && b) { var c = center(f); ring(c.x, c.y - 10, 'pop', 90, 300); b.remove(); }
  }
  function cellXY(r, c) { var R = cellRect(r, c); return { x: R.x, y: R.bottom - R.w * .55 }; }
  function float(f, text, cls) { var n = el('span', 'num ' + (cls || ''), text); n.style.setProperty('--jx', (Math.random() * 40 - 20).toFixed(0) + '%'); n.style.animationDuration = ms(900) + 'ms'; f.s.appendChild(n); setTimeout(function () { n.remove(); }, ms(900)); }
  function skillName(f, ab) { var a = X.AB[ab]; if (!a) return; var s = L(a).split(/[:：]/)[0]; var n = el('span', 'skname', esc(s)); f.s.appendChild(n); setTimeout(function () { n.remove(); }, ms(1100)); n.style.animationDuration = ms(1100) + 'ms'; }
  function coinFly(x, y, n) {   // 金币从怪身上蹦出来，再飞进顶上的钱包
    var tgt = $('.sh-gold', ui.g).getBoundingClientRect(), T = toStage(tgt.left + 16, tgt.top + tgt.height / 2), sx = x + BF_X, sy = y + BF_Y;
    for (var i = 0; i < n; i++) (function (i) {
      var c = el('i', 'flycoin', A.ICON.coin); c.style.left = sx + 'px'; c.style.top = sy + 'px'; ui.g.appendChild(c);
      var ux = (Math.random() * 70 - 35), uy = -50 - Math.random() * 40;
      anim(c, [{ transform: 'translate(-50%,-50%) scale(.4)' }, { transform: 'translate(calc(-50% + ' + ux + 'px), calc(-50% + ' + uy + 'px)) scale(1.15)', offset: .3 },
        { transform: 'translate(calc(-50% + ' + ux * 1.1 + 'px), calc(-50% + ' + (uy + 22) + 'px)) scale(1)', offset: .45 },
        { transform: 'translate(calc(-50% + ' + (T.x - sx) + 'px), calc(-50% + ' + (T.y - sy) + 'px)) scale(.7)' }], 950 + i * 90, { easing: 'cubic-bezier(.5,0,.6,1)', fill: 'forwards' });
      setTimeout(function () { c.remove(); coinShown++; var g = $('.sh-gold', ui.g); $('b', g).textContent = coinShown; anim(g, [{ transform: 'scale(1.25)' }, { transform: 'scale(1)' }], 200); }, ms(950 + i * 90));
    })(i);
  }
  function loot(f) {
    var kind = f.kind, g = G.KILL_GOLD[kind] || 1, p = center(f), extra = (curLoot[f.n.dataset.uid] || []).map(function (d) { return '<span class="lx">' + dropIcon(d) + '</span>'; }).join('');
    coinFly(p.x, p.y, g);
    if (extra) { var n = el('span', 'loot k-' + kind, '<span class="lxs">' + extra + '</span>'); n.style.left = p.x + 'px'; n.style.top = (p.y - 30) + 'px'; n.style.animationDuration = ms(1500) + 'ms'; ui.fx.appendChild(n); setTimeout(function () { n.remove(); }, ms(1500)); }
  }
  function shoot(f, to, crit) {   // 远程：抛物线飞过去
    var a = center(f), b = center(to), dist = Math.hypot(b.x - a.x, b.y - a.y), dur = Math.min(460, 180 + dist * .55), h = Math.min(90, 20 + dist * .25);
    var p = fxAt('shot ' + (f.side ? 'foe' : 'mine') + (crit ? ' crit' : ''), a.x, a.y - 14);
    var fr = []; for (var k = 0; k <= 6; k++) { var t = k / 6, x = (b.x - a.x) * t, y = (b.y - a.y) * t - 4 * h * t * (1 - t); fr.push({ transform: 'translate(calc(-50% + ' + x + 'px), calc(-50% + ' + y + 'px)) rotate(' + t * 540 + 'deg)' }); }
    anim(p, fr, dur, { easing: 'linear', fill: 'forwards' }); gone(p, dur);
    // 拖尾
    for (var j = 1; j <= 3; j++) (function (j) { setTimeout(function () { var tr = fxAt('trail ' + (f.side ? 'foe' : 'mine'), a.x, a.y - 14); anim(tr, fr, dur, { easing: 'linear', fill: 'forwards' }); anim(tr, [{ opacity: .5 }, { opacity: 0 }], dur, { fill: 'forwards' }); gone(tr, dur); }, ms(j * 28)); })(j);
    return dur;
  }
  function slash(f, to, crit) {
    var b = center(to), s = fxAt('slash' + (f.side ? ' foe' : '') + (crit ? ' crit' : ''), b.x, b.y, '<svg viewBox="0 0 100 100"><path d="M12 78C30 30 64 14 92 18C66 26 40 44 24 84z"/></svg>');
    var rot = (Math.random() * 40 - 20) + (f.dir < 0 ? 180 : 0);
    anim(s, [{ transform: 'translate(-50%,-50%) rotate(' + (rot - 30) + 'deg) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,-50%) rotate(' + rot + 'deg) scale(1.1)', opacity: 1, offset: .35 }, { transform: 'translate(-50%,-50%) rotate(' + (rot + 25) + 'deg) scale(1.25)', opacity: 0 }], 260, { fill: 'forwards' });
    gone(s, 280);
  }
  function handle(e) {
    var k = e[1], f = fighters[e[2]];
    if (!f) return;
    if (k === 'mv') { if (f.hp > 0) hopTo(f, e[3], e[4], 450); }
    else if (k === 'atk') {
      var to = fighters[e[3]]; if (!to) return;
      var dir = Math.sign(to.c - f.c) || f.dir; face(f, dir);
      var mx = f.side ? -1 : 1;   // body 里的“向前”（face 已经转过身了）
      var ranged = Math.max(Math.abs(to.r - f.r), Math.abs(to.c - f.c)) > 1, wait;
      RIG.play(f.n, ranged ? 'throw' : 'atk');
      if (ranged) {
        anim(f.body, [{ transform: 'none' }, { transform: 'translateX(' + -6 + '%) scale(.94,1.06)', offset: .4 }, { transform: 'translateX(6%) scale(1.06,.95)', offset: .6 }, { transform: 'none' }], 260);
        wait = 110 + shoot(f, to, e[5]);
      } else {
        anim(f.body, [{ transform: 'none' }, { transform: 'translateX(' + -8 * mx + '%) rotate(' + -10 * mx + 'deg)', offset: .4 }, { transform: 'translateX(' + 20 * mx + '%) rotate(' + 12 * mx + 'deg)', offset: .62 }, { transform: 'translateX(' + 6 * mx + '%) rotate(' + 4 * mx + 'deg)', offset: .8 }, { transform: 'none' }], 360, { easing: 'cubic-bezier(.3,0,.3,1)' });
        wait = 190; setTimeout(function () { slash(f, to, e[5]); }, ms(170));
      }
      to.lastFrom = f; hold[e[3]] = Math.max(hold[e[3]] || 0, performance.now() + ms(wait));
    }
    else if (k === 'hit') later(e[2], function () {
      f.hp -= e[3]; f.shield = e[5] || 0; bar(f); shieldFx(f);
      var big = e[3] > f.max * .25, src = f.lastFrom, kb = src ? Math.sign(f.c - src.c) || (f.side ? 1 : -1) : (f.side ? 1 : -1), mx = kb * (f.side ? -f.dir : f.dir);   // 往远离打它的方向退
      float(f, Math.round(e[3]), (f.side ? 'dmg' : 'hurt') + (big ? ' crit' : ''));
      if (f.hp > 0 && (big || Math.random() < .5)) RIG.play(f.n, 'hurt');
      anim(f.body, [{ transform: 'none', filter: 'brightness(2.6) saturate(0)' }, { transform: 'translateX(' + 6 * mx + '%) rotate(' + 3 * mx + 'deg)', filter: 'brightness(1.4)', offset: .35 }, { transform: 'none', filter: 'none' }], 240);
      var c = center(f); sparks(c.x, c.y - 6, f.side ? '#ffe7a0' : '#d9c2ff', big ? 10 : 5, big ? 55 : 32, big ? 9 : 6);
      if (big) shake(5);
      livePower();
    });
    else if (k === 'heal') { f.hp = Math.min(f.max, f.hp + e[3]); bar(f); float(f, '+' + Math.round(e[3]), 'heal'); var c1 = center(f); ring(c1.x, c1.y, 'heal', 110, 520); for (var q = 0; q < 5; q++) (function (q) { var p = fxAt('plus', c1.x + (Math.random() * 50 - 25), c1.y + 10, '+'); anim(p, [{ transform: 'translate(-50%,0)', opacity: 1 }, { transform: 'translate(-50%,-60px)', opacity: 0 }], 700 + q * 60, { fill: 'forwards' }); gone(p, 800); })(q); livePower(); }
    else if (k === 'shield') { f.shield = e[3]; bar(f); shieldFx(f); }
    else if (k === 'revive') later(e[2], function () { f.hp = e[3]; bar(f); var c3 = center(f); ring(c3.x, c3.y, 'heal', 180, 700); sparks(c3.x, c3.y - 20, '#fff6c8', 14, 60, 8); float(f, '👼', 'heal'); anim(f.body, [{ filter: 'brightness(3)', transform: 'scale(1.2)' }, { filter: 'none', transform: 'none' }], 500); livePower(); });
    else if (k === 'dodge') later(e[2], function () { float(f, 'miss', 'miss'); anim(f.body, [{ transform: 'none' }, { transform: 'translate(-22%,-6%) rotate(-10deg)', offset: .4 }, { transform: 'none' }], 300); });
    else if (k === 'stun') { f.n.classList.add('stunned'); var c2 = center(f); sparks(c2.x, c2.y - 30, '#fff36b', 6, 30, 6); setTimeout(function () { f.n.classList.remove('stunned'); }, e[3] * 1000 / speed); }
    else if (k === 'cast' || k === 'buff') castFx(f, e[3], fighters[e[4]]);
    else if (k === 'die') later(e[2], function () {
      f.hp = 0; livePower(); var c = center(f);
      anim(f.body, [{ transform: 'none' }, { transform: 'scale(1.25,.7)', offset: .25 }, { transform: 'translateY(-30%) scale(.8,1.2) rotate(' + (f.side ? 20 : -20) + 'deg)', opacity: 1, offset: .55 }, { transform: 'translateY(-10%) scale(0) rotate(' + (f.side ? 60 : -60) + 'deg)', opacity: 0 }], 520, { fill: 'forwards' });
      setTimeout(function () { f.n.classList.add('dead'); }, ms(480));
      setTimeout(function () { for (var q = 0; q < 7; q++) { var p = fxAt('puff', c.x + (Math.random() * 40 - 20), c.y + (Math.random() * 20 - 10)); var z = 18 + Math.random() * 22; p.style.width = p.style.height = z + 'px'; anim(p, [{ transform: 'translate(-50%,-50%) scale(.3)', opacity: .9 }, { transform: 'translate(-50%,-80%) scale(1.4)', opacity: 0 }], 600 + Math.random() * 300, { fill: 'forwards' }); gone(p, 950); } sparks(c.x, c.y, f.side ? '#c58cff' : '#ffd1e0', 10, 60, 8); }, ms(300));
      if (f.side === 1) setTimeout(function () { loot(f); }, ms(380));
      if (f.kind === 'king' || f.kind === 'chief') shake(10);
    });
  }
  function castFx(f, ab, to) {
    var c = center(f), t = to ? center(to) : c;
    if (ab) skillName(f, ab);
    RIG.play(f.n, 'cast');
    anim(f.body, [{ transform: 'none', filter: 'none' }, { transform: 'scale(1.1)', filter: 'brightness(1.5) drop-shadow(0 0 12px #ffe08a)', offset: .4 }, { transform: 'none', filter: 'none' }], 460);
    ring(c.x, c.y + 10, f.side ? 'foe' : 'cast', 120, 520);
    if (ab === 'smash' || ab === 'pounce') { setTimeout(function () { ring(t.x, t.y, 'impact', 150, 420); sparks(t.x, t.y, '#ffe08a', 12, 70, 9); shake(8); }, ms(200)); }
    else if (ab === 'burst') { for (var q = 0; q < 8; q++) (function (q) { setTimeout(function () { var b = fxAt('bub', t.x + (Math.random() * 90 - 45), t.y + (Math.random() * 50 - 25)); var z = 14 + Math.random() * 20; b.style.width = b.style.height = z + 'px'; anim(b, [{ transform: 'translate(-50%,-50%) scale(.2)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(1.4)', opacity: 0 }], 420, { fill: 'forwards' }); gone(b, 450); }, ms(q * 40)); })(q); ring(t.x, t.y, 'water', 190, 520); }
    else if (ab === 'stun') { var bolt = fxAt('bolt', t.x, t.y - 60, '<svg viewBox="0 0 40 100"><path d="M24 0L6 52h14L10 100l26-60H22z"/></svg>'); anim(bolt, [{ opacity: 0, transform: 'translate(-50%,-50%) scaleY(.2)' }, { opacity: 1, transform: 'translate(-50%,-50%) scaleY(1)', offset: .3 }, { opacity: 0, transform: 'translate(-50%,-50%) scaleY(1)' }], 380, { fill: 'forwards' }); gone(bolt, 400); shake(4); }
    else if (ab === 'quake' || ab === 'kingSlam') { setTimeout(function () { ring(c.x, c.y + 20, 'quake', ab === 'kingSlam' ? 420 : 300, 650); ring(c.x, c.y + 20, 'quake', ab === 'kingSlam' ? 260 : 180, 500); shake(ab === 'kingSlam' ? 14 : 10); sparks(c.x, c.y + 20, '#c9a46a', 14, 110, 10); }, ms(220)); }
    else if (ab === 'rally') { ring(c.x, c.y, 'gold', 260, 700); for (var m = 0; m < 4; m++) (function (m) { var nt = fxAt('note', c.x + (m - 1.5) * 22, c.y - 10, '♪'); anim(nt, [{ transform: 'translate(-50%,0)', opacity: 1 }, { transform: 'translate(-50%,-70px) rotate(20deg)', opacity: 0 }], 800, { fill: 'forwards', delay: ms(m * 80) }); gone(nt, 1000); })(m); }
    else if (ab === 'heal') { ring(c.x, c.y, 'heal', 150, 600); }
    else if (ab === 'shield') { ring(c.x, c.y, 'shield', 150, 600); }
  }
  function dmgChart(res) {   // 这一场谁输出最多
    var by = {}, names = {};
    res.start.forEach(function (f) { if (f.side === 0) names[f.uid] = f.id; });
    res.ev.forEach(function (e) { if (e[1] === 'hit' && names[e[4]] !== undefined) by[e[4]] = (by[e[4]] || 0) + e[3]; });
    var rows = Object.keys(by).map(function (k) { return [k, by[k]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 5);
    if (!rows.length) return '';
    var top = rows[0][1];
    return '<div class="dmg"><small>' + esc(t('dmgTitle')) + '</small>' + rows.map(function (r) { return '<p><img src="' + img(names[r[0]]) + '" alt=""><i><s style="width:' + (r[1] / top * 100).toFixed(0) + '%"></s></i><b>' + Math.round(r[1]) + '</b></p>'; }).join('') + '</div>';
  }
  function finish(res) {
    var sk = $('[data-skip]', ui.g); if (sk) sk.hidden = true;
    ui.banner.innerHTML = '<div class="bn-in ' + (res.win ? 'win' : 'lose') + '"><div class="rib">' + esc(res.win ? t('win') : t('lose', { n: res.lose })) + '</div>' +
      (res.drops.length ? '<p class="drops">' + esc(t('drops')) + res.drops.map(function (d) { return '<span class="drop" title="' + esc(dropName(d)) + '">' + dropIcon(d) + '</span>'; }).join('') + '</p>' : '') +
      (run.over ? '' : '<p class="inc">' + A.ICON.coin + '+' + res.income + (res.tokens ? '<span class="tk">' + A.ICON.token + '+' + res.tokens + '</span>' : '') + '</p>') +
      (run.over ? '' : '<p class="kl">' + esc(t('killLine', { a: res.kills.blob + res.kills.spike, b: res.kills.big, c: res.kills.chief + res.kills.king })) + '</p>') + dmgChart(res) + '</div>';
    ui.banner.hidden = false;
    if (res.win) confetti();
    if (run.over) { setTimeout(gameOver, 1400); return; }
    setTimeout(function () { if (phase === 'battle') plan(true); }, 2600);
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
  window.BDD_BRAWL = { _rig: function () { return RIG; }, _run: function () { return run; }, _phase: function () { return phase; } };   // 测试用
})();
