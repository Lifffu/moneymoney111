/* 布兜兜之间的关系：谁和谁合得来、合不来，以及「一起分过几次饼干」（和好进度）
 * 天生的关系在 pet-traits.js（BDD_TRAITS.rel）；分饼干的次数存在这台设备上（localStorage），
 * 在电脑版客户端里还会和桌宠那边同步（两边都算数，取次数多的那个）。
 * 规则和桌宠一样：合不来的分 3 次就和好，还不熟的分 1 次就成朋友。 */
(function () {
  'use strict';
  var KEY = 'budoudou_bonds', NEED_RIVAL = 3;
  var TR = window.BDD_TRAITS, DESK = window.budoudouDesktop;
  var bonds = {};
  try { bonds = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { bonds = {}; }
  var subs = [];
  function key(a, b) { return a < b ? a + '|' + b : b + '|' + a; }
  function base(a, b) { return TR && TR.rel ? TR.rel(a, b) : 0; }
  function count(a, b) { return bonds[key(a, b)] || 0; }
  function rel(a, b) {
    var b0 = base(a, b), n = count(a, b);
    if (b0 < 0) return n >= NEED_RIVAL ? 1 : -1;
    return b0 > 0 || n >= 1 ? 1 : 0;
  }
  function persist(toDesk) {
    try { localStorage.setItem(KEY, JSON.stringify(bonds)); } catch (e) { /* 存不了就算了 */ }
    if (toDesk && DESK && DESK.setBonds) DESK.setBonds(bonds);
    subs.forEach(function (f) { try { f(); } catch (e) { /* ignore */ } });
  }
  // 分一次饼干：返回这一对现在的情况
  function share(a, b) {
    var before = rel(a, b), k = key(a, b);
    bonds[k] = Math.min(99, (bonds[k] || 0) + 1);
    persist(true);
    var after = rel(a, b), b0 = base(a, b);
    return { n: bonds[k], need: b0 < 0 ? NEED_RIVAL : 1, madeUp: before < 1 && after === 1, rival: after < 0 };
  }
  function merge(m) {
    if (!m || typeof m !== 'object') return;
    var changed = false;
    Object.keys(m).forEach(function (k) { var n = +m[k] | 0; if (n > (bonds[k] || 0)) { bonds[k] = Math.min(99, n); changed = true; } });
    if (changed) persist(false);
  }
  // 在拥有的这些布兜兜里：合不来的有几对、和好了几对，还有已经是好朋友的有几对
  function summary(ids) {
    ids = (ids || []).filter(function (x, i, arr) { return arr.indexOf(x) === i; });
    var rivals = [], friends = 0;
    for (var i = 0; i < ids.length; i++) for (var j = i + 1; j < ids.length; j++) {
      var a = ids[i], b = ids[j];
      if (base(a, b) < 0) rivals.push({ a: a, b: b, n: Math.min(NEED_RIVAL, count(a, b)), need: NEED_RIVAL, made: rel(a, b) > 0 });
      if (rel(a, b) > 0) friends++;
    }
    return { rivals: rivals, made: rivals.filter(function (r) { return r.made; }).length, total: rivals.length, friends: friends };
  }
  // 电脑版：先把桌宠那边的次数拿过来，再把这边的推过去
  if (DESK && DESK.getBonds) DESK.getBonds().then(function (m) { merge(m); if (DESK.setBonds) DESK.setBonds(bonds); }).catch(function () {});
  window.BDD_BONDS = { rel: rel, base: base, count: count, share: share, summary: summary, need: NEED_RIVAL, onChange: function (f) { subs.push(f); } };
})();
