/* 布兜兜世界：实时战斗（开放世界和闯关共用；不碰 DOM，node 里也能跑来调数值）
 * 坐标：x 向右，y 向下是「往前」（3/4 俯视）；z 是离地高度。范围判定用椭圆（上下压扁 0.7），和画出来的圈一致 */
(function (root) {
  var BW = root.BW = root.BW || {};
  var SQ = 0.7;

  function dist(ax, ay, bx, by) { var dx = ax - bx, dy = (ay - by) / SQ; return Math.sqrt(dx * dx + dy * dy); }
  function norm(dx, dy) { var l = Math.sqrt(dx * dx + dy * dy) || 1; return { dx: dx / l, dy: dy / l }; }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  BW.makeCombat = function (opts) {
    opts = opts || {};
    var C = { ents: [], projs: [], zones: [], fxs: [], texts: [], timers: [], time: 0, shakeV: 0, mode: opts.mode || 'arena', lang: opts.lang || 'zh', stats: { dmg: {} } };
    var T = function (k) { return ((BW.T[C.lang] || BW.T.zh)[k]) || k; };
    var walk = opts.walkable || function (x, y, r) { var b = opts.bounds || { x0: 60, x1: 1220, y0: 330, y1: 690 }; return x - r > b.x0 && x + r < b.x1 && y > b.y0 && y < b.y1; };
    C.onEvent = opts.onEvent || function () {};

    // ---------- 造单位 ----------
    var uidN = 0;
    C.makePlush = function (id, star, x, y, side) {
      var d = BW.PLUSH[id], s = star || 1;
      var u = { uid: ++uidN, id: id, kind: 'plush', side: side || 'ally', d: d, star: s, x: x, y: y, z: 0, vz: 0, r: 30, h: d.size,
        maxHp: Math.round(d.hp * (1 + 0.25 * (s - 1))), atk: d.atk, arm: d.arm, spd: d.spd, range: d.range, rate: d.rate, el: d.el,
        mana: 20, aCd: rnd(0, 0.5), face: 1, st: {}, kbx: 0, kby: 0, anim: null, plan: null, cdSkill: 0, alive: true };
      u.hp = u.maxHp; return u;
    };
    C.makeFoe = function (k, x, y, o) {
      o = o || {}; var d = BW.FOES[k], hpK = (o.hpK || 1) * (o.bossHpK || 1);
      var u = { uid: ++uidN, id: k, kind: 'foe', side: 'foe', d: d, star: 1, x: x, y: y, z: 0, vz: 0, r: d.r, h: d.size, boss: !!d.boss, phase2: !!o.phase2,
        maxHp: Math.round(d.hp * hpK), atk: d.atk * (o.atkK || 1), arm: d.arm, spd: d.spd, range: d.range, rate: d.rate, el: d.el,
        aCd: rnd(0.3, 1.2), sCd: rnd(1.5, 3), face: -1, st: {}, kbx: 0, kby: 0, anim: null, alive: true, home: o.home || null, aggro: o.aggro || 0, grow: 0, phase: 1 };
      u.hp = u.maxHp; return u;
    };
    C.add = function (u) { C.ents.push(u); return u; };
    C.enemiesOf = function (side) { return C.ents.filter(function (e) { return e.alive && e.side !== side && !e.hidden; }); };
    C.friendsOf = function (side) { return C.ents.filter(function (e) { return e.alive && e.side === side && !e.hidden; }); };

    // ---------- 给技能用的接口 ----------
    C.fx = function (u) { return BW.fxMul(u.star); };
    C.foesIn = function (x, y, r, side) { return C.enemiesOf(side).filter(function (e) { return dist(x, y, e.x, e.y) <= r + e.r * 0.6; }); };
    C.alliesIn = function (x, y, r, side) { var a = C.friendsOf(side).filter(function (e) { return dist(x, y, e.x, e.y) <= r + e.r; }); if (C.offField && side === 'ally') a = a.concat(C.offField()); return a; };
    C.nearest = function (u, list, max) { var b = null, bd = max || 1e9; list.forEach(function (e) { var d = dist(u.x, u.y, e.x, e.y); if (d < bd) { bd = d; b = e; } }); return b; };
    C.target = function (u, range) { if (u.st.taunt && u.st.taunt.src && u.st.taunt.src.alive) return u.st.taunt.src; return C.nearest(u, C.enemiesOf(u.side), range || 1e9); };
    C.aim = function (u, range) { var t = C.target(u, range * 1.3); if (t) return norm(t.x - u.x, t.y - u.y); if (u.dir) return norm(u.dir.dx, u.dir.dy); return { dx: u.face, dy: 0 }; };
    C.aimPoint = function (u, range, def) { var t = C.target(u, range * 1.2); if (t) return { x: t.x, y: t.y }; var a = C.aim(u, range); return { x: u.x + a.dx * def, y: u.y + a.dy * def }; };
    C.after = function (s, fn) { C.timers.push({ t: s, fn: fn }); };
    C.shake = function (v) { C.shakeV = Math.max(C.shakeV, v); };
    C.allyCenter = function (u) { var a = C.friendsOf(u.side); if (!a.length) return { x: u.x, y: u.y }; var x = 0, y = 0; a.forEach(function (e) { x += e.x; y += e.y; }); return { x: x / a.length, y: y / a.length }; };
    C.lowestAllies = function (u, n) { var a = C.friendsOf(u.side); if (C.offField && u.side === 'ally') a = a.concat(C.offField()); return a.filter(function (e) { return e.alive; }).sort(function (p, q) { return p.hp / p.maxHp - q.hp / q.maxHp; }).slice(0, n); };
    C.shield = function (a, v, dur) { a.st.shield = { v: Math.max(v, a.st.shield ? a.st.shield.v : 0), t: dur }; };
    C.shieldAll = function (u, pct, dur) { C.alliesIn(u.x, u.y, 400, u.side).forEach(function (a) { C.shield(a, a.maxHp * pct * C.fx(u), dur); }); };
    C.heal = function (src, a, v, quiet) { if (!a.alive) return; var h = Math.min(a.maxHp - a.hp, v * (1 + 0.2 * ((src.star || 1) - 1))); a.hp += h; if (h > 1 && !quiet && !a.hidden) C.text(a.x, a.y - a.h, '+' + Math.round(h), 'heal'); if (h > 1 && quiet && Math.random() < 0.35 && !a.hidden) C.text(a.x + rnd(-20, 20), a.y - a.h, '+' + Math.round(h), 'heal'); };
    C.slow = function (f, v, t) { if (!f.st.slow || f.st.slow.v <= v) f.st.slow = { v: v, t: t }; else f.st.slow.t = Math.max(f.st.slow.t, t); };
    C.pull = function (f, x, y, amt) { if (f.boss) amt *= 0.3; var n = norm(x - f.x, y - f.y); C.move(f, n.dx * amt * 0.3, n.dy * amt * 0.3); };

    // 伤害
    C.hit = function (src, tgt, mult, o) {
      o = o || {}; if (!tgt.alive || tgt.st.invuln > 0) return 0;
      if (tgt.d.dodge && Math.random() < tgt.d.dodge && !o.sure) { C.text(tgt.x, tgt.y - tgt.h, T('dodge'), 'miss'); return 0; }
      var dmg = src.atk * mult * BW.starMul(src.star) * rnd(0.9, 1.1), tag = null;
      if (o.el && BW.WEAK[tgt.el] && BW.WEAK[tgt.el].indexOf(o.el) >= 0) { dmg *= 1.5; tag = 'weak'; }
      else if (o.el && BW.RESIST[tgt.el] && BW.RESIST[tgt.el].indexOf(o.el) >= 0) { dmg *= 0.6; tag = 'resist'; }
      if (src.st && src.st.haste) dmg *= 1.05;
      var crit = Math.random() < 0.12; if (crit) dmg *= 1.6;
      dmg *= 100 / (100 + tgt.arm);
      if (tgt.st.guard > 0) dmg *= 0.3;
      if (tgt.st.shield && tgt.st.shield.v > 0) { var ab = Math.min(tgt.st.shield.v, dmg); tgt.st.shield.v -= ab; dmg -= ab; if (tgt.st.shield.v <= 0) tgt.st.shield = null; }
      dmg = Math.max(1, Math.round(dmg));
      tgt.hp -= dmg; tgt.flash = 0.12; tgt.lastHit = C.time;
      C.stats.dmg[src.uid] = (C.stats.dmg[src.uid] || 0) + dmg;
      if (src.kind === 'plush' && !o.noMana) src.mana = Math.min(100, src.mana + (o.mana || 2));
      if (tgt.kind === 'plush') tgt.mana = Math.min(100, tgt.mana + 3);
      if (!o.silent || crit) C.text(tgt.x + rnd(-14, 14), tgt.y - tgt.h * 0.9 - tgt.z, String(dmg), crit ? 'crit' : (tgt.kind === 'plush' ? 'hurt' : 'dmg'), o.el);
      if (tag && Math.random() < 0.22) C.text(tgt.x, tgt.y - tgt.h * 1.15, T(tag), tag);
      if (o.kb) { var n = o.side ? norm(-(src.dir ? src.dir.dy : 0) || rnd(-1, 1), src.dir ? src.dir.dx : 1) : norm(tgt.x - src.x, tgt.y - src.y); var k = tgt.boss ? 0.15 : 1; tgt.kbx += n.dx * o.kb * 4 * k; tgt.kby += n.dy * o.kb * 4 * k; }
      if (o.up && !tgt.boss) tgt.vz = o.up * 6;
      if (o.stun && !(tgt.boss && Math.random() < 0.5)) tgt.st.stun = Math.max(tgt.st.stun || 0, tgt.boss ? o.stun * 0.4 : o.stun);
      if (o.freeze) { tgt.st.freeze = Math.max(tgt.st.freeze || 0, tgt.boss ? o.freeze * 0.35 : o.freeze); C.text(tgt.x, tgt.y - tgt.h * 1.2, T('frozen'), 'frozen'); }
      if (o.slow) C.slow(tgt, o.slow[0], o.slow[1]);
      if (o.burn) tgt.st.burn = { t: o.burn[0], k: o.burn[1], src: src, tick: 0.5 };
      if (o.chill) { tgt.st.chill = (tgt.st.chill || 0) + 1; tgt.st.chillT = 3; C.slow(tgt, 0.15 * tgt.st.chill, 3); if (tgt.st.chill >= 3) { tgt.st.chill = 0; tgt.st.freeze = 1.2; C.text(tgt.x, tgt.y - tgt.h * 1.2, T('frozen'), 'frozen'); } }
      C.spark(tgt.x, tgt.y - tgt.h * 0.45 - tgt.z, o.el ? BW.ELEM_COLOR[o.el] : '#fff', crit ? 10 : 5);
      if (tgt.hp <= 0) C.kill(tgt, src);
      return dmg;
    };
    C.kill = function (u, src) {
      if (!u.alive) return; u.alive = false; u.hp = 0; u.deadT = 0;
      if (u.kind === 'foe') { C.burst(u.x, u.y - u.h * 0.4, ['#c9a4ff', '#ffffff', '#ff9ec4', BW.ELEM_COLOR[u.el]], u.boss ? 40 : 16); C.onEvent('foeDie', u, src); }
      else { C.onEvent('allyDown', u); }
    };

    // ---------- 动作 ----------
    C.move = function (u, dx, dy) {
      if (!dx && !dy) return;
      var nx = u.x + dx, ny = u.y + dy;
      if (walk(nx, u.y, u.r, u)) u.x = nx; else if (walk(u.x + dx * 0.3, u.y, u.r, u)) u.x += dx * 0.3;
      if (walk(u.x, ny, u.r, u)) u.y = ny; else if (walk(u.x, u.y + dy * 0.3, u.r, u)) u.y += dy * 0.3;
    };
    C.dashTo = function (u, x, y, speed) { var d = dist(u.x, u.y, x, y); if (d < 5) return; var dur = Math.min(0.4, d / speed); C.slideTo(u, x, y, dur); };
    C.slideTo = function (u, x, y, dur) { u.slide = { x0: u.x, y0: u.y, x1: x, y1: y, t: 0, d: dur, hit: null, hitSet: {} }; };
    C.slide = function (u, dx, dy, d, dur, onHit) { var tx = u.x + dx * d, ty = u.y + dy * d; u.dir = { dx: dx, dy: dy }; if (dx) u.face = dx > 0 ? 1 : -1; u.slide = { x0: u.x, y0: u.y, x1: tx, y1: ty, t: 0, d: dur, hit: onHit, hitSet: {}, dx: dx, dy: dy }; };
    C.hop = function (u, x, y, dur) { u.slide = { x0: u.x, y0: u.y, x1: x, y1: y, t: 0, d: dur, hop: 70, hitSet: {} }; if (x !== u.x) u.face = x > u.x ? 1 : -1; };
    C.trail = function (u, type, dur) { u.trail = { type: type, dur: dur, last: null, until: C.time + 1 }; };

    C.shoot = function (u, o) {
      var p = { owner: u, side: u.side, x: u.x + Math.cos(o.ang) * 30, y: u.y + Math.sin(o.ang) * 20, z: u.h * 0.45, vx: Math.cos(o.ang) * o.speed, vy: Math.sin(o.ang) * o.speed * SQ, type: o.type, mult: o.mult, el: o.el,
        pierce: o.pierce || 0, bounce: o.bounce || 0, slow: o.slow, burn: o.burn, chill: o.chill, freeze: o.freeze, size: o.size || 1, life: o.life || 1.2, t: 0, hitSet: {}, lights: o.lights, back: o.back, kb: o.kb, rot: 0, stun: o.stun };
      if (u.star >= 2) p.size *= 1 + 0.15 * (u.star - 1);
      C.projs.push(p); return p;
    };
    C.warn = function (x, y, r, dur, color) { C.fxs.push({ type: 'warn', x: x, y: y, r: r, t: 0, d: dur, c: color || '#ff6a6a' }); };
    C.drop = function (u, x, y, type, dur, size, onLand, cosmetic) { C.projs.push({ owner: u, side: u.side, x: x, y: y, type: type, drop: true, t: 0, d: dur, size: size || 1, onLand: onLand, cosmetic: cosmetic, z: 500, life: dur + 0.1, hitSet: {} }); };
    C.zone = function (z) { z.t = 0; z.tickT = 0; if (z.follow) { z.x = z.follow.x; z.y = z.follow.y; } C.zones.push(z); return z; };
    C.freezeWater = function (x, y, r, dur) { if (opts.freezeWater) opts.freezeWater(x, y, r, dur); };
    C.foesInCone = function (u, a, R, half) { var ang = Math.atan2(a.dy, a.dx); return C.enemiesOf(u.side).filter(function (e) { var d = dist(u.x, u.y, e.x, e.y); if (d > R + e.r) return false; var b = Math.atan2((e.y - u.y) / SQ, e.x - u.x), df = Math.abs(((b - ang + Math.PI * 3) % (Math.PI * 2)) - Math.PI); return df <= half; }); };

    // 特效（画在 draw.js）
    C.spawnFx = function (type, x, y, o) { var f = { type: type, x: x, y: y, t: 0, d: (o && o.d) || 0.6 }; for (var k in o) f[k] = o[k]; C.fxs.push(f); return f; };
    C.ring = function (x, y, r, c, d, u, w) { C.spawnFx('ring', x, y, { r: r, c: c, d: d || 0.4, w: w || 6, star: u ? u.star : 1 }); };
    C.spark = function (x, y, c, n) { for (var i = 0; i < n; i++) { var a = rnd(0, 6.283), s = rnd(120, 320); C.fxs.push({ type: 'spark', x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 80, t: 0, d: rnd(0.25, 0.45), c: c, s: rnd(4, 8) }); } };
    C.burst = function (x, y, cols, n) { for (var i = 0; i < n; i++) { var a = rnd(0, 6.283), s = rnd(150, 420); C.fxs.push({ type: 'blob', x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 150, g: 600, t: 0, d: rnd(0.5, 0.9), c: cols[i % cols.length], s: rnd(5, 12) }); } };
    C.dust = function (x, y, n, u) { var k = u ? C.fx(u) : 1; for (var i = 0; i < n; i++) { var a = rnd(0, 6.283), s = rnd(60, 200) * k; C.fxs.push({ type: 'dust', x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s * SQ, t: 0, d: rnd(0.4, 0.8), s: rnd(10, 22) * k }); } };
    C.snowBurst = function (x, y, R, u) { C.ring(x, y, R, '#bfe8ff', 0.5, u, 12); for (var i = 0; i < 30 * C.fx(u); i++) { var a = rnd(0, 6.283), s = rnd(100, 360); C.fxs.push({ type: 'snow', x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s * SQ - 120, g: 400, t: 0, d: rnd(0.6, 1.1), s: rnd(5, 12) }); } C.spawnFx('icefloor', x, y, { r: R, d: 2.2 }); };
    C.bubbles = function (x, y, n, u) { for (var i = 0; i < n; i++) C.fxs.push({ type: 'bubble', x: x + rnd(-40, 40), y: y, z: rnd(0, 60), vz: rnd(40, 110), t: 0, d: rnd(0.7, 1.3), s: rnd(6, 14) * C.fx(u) }); };
    C.notes = function (x, y, n, u) { for (var i = 0; i < n; i++) C.fxs.push({ type: 'note', x: x + rnd(-30, 30), y: y, z: 60 + rnd(0, 40), vz: rnd(50, 90), t: -i * 0.1, d: 1.0, c: ['#ff7ab0', '#ffd24a', '#7ad0ff', '#9be07a'][i % 4] }); };
    C.comic = function (x, y, s, k) { C.fxs.push({ type: 'comic', x: x, y: y, s: s, t: 0, d: 0.9, k: k || 1 }); };
    C.cone = function (u, a, R, half, c) { C.spawnFx('cone', u.x, u.y, { ang: Math.atan2(a.dy, a.dx), r: R, half: half, c: c, d: 0.45 }); };
    C.ghosts = function (u, sx, sy, n) { for (var i = 0; i < n; i++) C.fxs.push({ type: 'ghost', id: u.id, x: sx + (u.x - sx) * i / n, y: sy + (u.y - sy) * i / n, face: u.face, h: u.h, t: -i * 0.03, d: 0.5, star: u.star }); C.ghostFollow = u; };
    C.slash = function (u, x, y, R) { C.spawnFx('slash', x, y, { r: R, ang: rnd(-0.6, 0.6), d: 0.25, c: BW.ELEM_COLOR[u.el] }); };
    C.text = function (x, y, s, kind, el) { C.texts.push({ x: x, y: y, s: s, kind: kind, el: el, t: 0, d: kind === 'crit' ? 0.9 : 0.75, vx: rnd(-20, 20) }); };
    C.skillName = function (u, sk) { C.fxs.push({ type: 'skname', x: u.x, y: u.y - u.h - 40, s: sk.name[C.lang] || sk.name.zh, t: 0, d: 1.1, follow: u, star: u.star }); };

    // ---------- 普攻和放技能 ----------
    C.basic = function (u, t) {
      var b = u.d.basic, ang;
      u.anim = { n: b.anim, t: 0, d: 0.35 }; u.aCd = u.rate / (1 + (u.st.haste ? u.st.haste.v : 0));
      if (t) { ang = Math.atan2((t.y - u.y) / SQ, t.x - u.x); u.face = t.x >= u.x ? 1 : -1; u.dir = norm(t.x - u.x, t.y - u.y); }
      else { var a = u.dir || { dx: u.face, dy: 0 }; ang = Math.atan2(a.dy, a.dx); }
      var gain = u.d.role === 'support' ? 16 : 13;
      if (b.proj) {
        C.after(0.12, function () {
          if (!u.alive) return;
          var p = C.shoot(u, { type: b.proj, ang: ang, speed: b.proj === 'frisbee' ? 520 : 600, mult: b.proj === 'frisbee' ? 0.65 : 1.0, el: u.el, slow: b.proj === 'snowball' ? [0.15, 0.6] : null, life: (u.range + 80) / 520, back: b.proj === 'frisbee' });
          p.manaGain = gain;
        });
      } else {
        C.after(0.13, function () {
          if (!u.alive) return;
          var dir = u.dir || { dx: u.face, dy: 0 }, cx = u.x + dir.dx * u.range * 0.55, cy = u.y + dir.dy * u.range * 0.55, hitAny = false;
          var list = t ? [t] : []; C.foesIn(cx, cy, u.range * 0.75, u.side).forEach(function (e) { if (list.indexOf(e) < 0) list.push(e); });
          list.slice(0, u.d.role === 'tank' ? 3 : 2).forEach(function (e, i) { if (dist(u.x, u.y, e.x, e.y) > u.range + e.r + 25) return; var n = b.hits || 1; for (var k = 0; k < n; k++) (function (k) { C.after(k * 0.12, function () { C.hit(u, e, (i ? 0.5 : 1) * (n > 1 ? 0.6 : 1), { el: u.el, kb: u.d.role === 'tank' ? 25 : 12, noMana: true }); }); })(k); hitAny = true; });
          C.spawnFx('swing', u.x + dir.dx * 40, u.y + dir.dy * 30, { ang: Math.atan2(dir.dy, dir.dx), r: u.range * 0.8, d: 0.2, c: BW.ELEM_COLOR[u.el], prop: b.prop });
          if (hitAny) u.mana = Math.min(100, u.mana + gain);
        });
      }
    };
    C.canAct = function (u) { return u.alive && !(u.st.stun > 0) && !(u.st.freeze > 0) && !u.casting; };
    C.cast = function (u, i) {
      var sk = u.d.skills[i]; if (!sk || !C.canAct(u) || u.mana < sk.cost || u.cdSkill > 0) return false;
      u.mana -= sk.cost; u.cdSkill = 0.5; u.anim = { n: sk.anim, t: 0, d: sk.anim === 'raise' ? 0.6 : sk.anim === 'slam' || sk.anim === 'flip' ? 0.75 : 0.5 };
      C.skillName(u, sk); C.onEvent('cast', u, sk);
      if (u.star >= 2) C.spawnFx('aura', u.x, u.y, { d: 0.6, star: u.star, c: BW.ELEM_COLOR[u.el] });
      sk.cast(u, C); return true;
    };

    // ---------- 自动战斗（闯关里的布兜兜；开放世界里不在场的不参与）----------
    function pickPlan(u) {
      var sk = u.d.skills, w = [0.42, 0.33, 0.25], r = Math.random(), i = r < w[0] ? 0 : r < w[0] + w[1] ? 1 : 2;
      if (u.id === 'duck' && i === 0 && !C.lowestAllies(u, 1).some(function (a) { return a.hp / a.maxHp < 0.75; })) i = 2;
      u.plan = i; return sk[i];
    }
    function aiAlly(u, dt) {
      var t = C.target(u); if (!t) { u.moving = false; return; }
      if (u.plan == null) pickPlan(u);
      if (!C.manual && u.mana >= u.d.skills[u.plan].cost && C.canAct(u) && dist(u.x, u.y, t.x, t.y) < Math.max(u.range, 260) + 60) { if (C.cast(u, u.plan)) { u.plan = null; return; } }
      var d = dist(u.x, u.y, t.x, t.y), want = u.range + t.r * 0.8;
      if (u.d.role === 'support') { var c = C.allyCenter(u); want = Math.max(200, want); if (d < 150) { flee(u, t, dt); return; } }
      if (d > want) { go(u, t.x, t.y, dt); }
      else if (u.d.role === 'ranged' && d < 130) { flee(u, t, dt); }
      else { u.moving = false; if (u.aCd <= 0 && C.canAct(u)) C.basic(u, t); }
    }
    function go(u, x, y, dt) { var n = norm(x - u.x, y - u.y), sp = speedOf(u) * dt; u.dir = n; if (Math.abs(n.dx) > 0.15) u.face = n.dx > 0 ? 1 : -1; C.move(u, n.dx * sp, n.dy * sp * SQ); u.moving = true; }
    function flee(u, t, dt) { var n = norm(u.x - t.x, u.y - t.y), sp = speedOf(u) * dt * 0.9; C.move(u, n.dx * sp, n.dy * sp * SQ); u.moving = true; u.face = t.x > u.x ? 1 : -1; }
    function speedOf(u) { var s = u.spd; if (u.st.slow) s *= 1 - u.st.slow.v; if (u.sprint) s *= 1.55; if (u.zoneSlow) s *= 1 - u.zoneSlow; return s; }
    C.speedOf = speedOf;

    // ---------- 噩梦团子的 AI：每种招式不一样 ----------
    function aiFoe(u, dt) {
      var enemies = C.enemiesOf('foe'); var t = C.target(u);
      if (u.home) {   // 开放世界：只在附近巡逻，被惹到才追，跑太远就回家
        var dh = dist(u.x, u.y, u.home.x, u.home.y);
        if (u.returning) { go(u, u.home.x, u.home.y, dt); u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.3 * dt); if (dh < 20) u.returning = false; return; }
        if (!t || (dist(u.x, u.y, t.x, t.y) > (u.aggro || 360) && C.time - (u.lastHit || -99) > 4)) { wander(u, dt); return; }
        if (dh > 650) { u.returning = true; return; }
      }
      if (!t) { u.moving = false; return; }
      var d = dist(u.x, u.y, t.x, t.y), D = u.d;
      u.sCd -= dt;
      if (u.boss && u.phase2 && u.phase === 1 && u.hp < u.maxHp * 0.5) { u.phase = 2; u.sCd = 1; C.comic(u.x, u.y - u.h - 20, '!!', 1.4); C.shake(10); C.onEvent('phase2', u); }
      if (u.st.fear) { var f = u.st.fear; var n = norm(u.x - f.x, u.y - f.y); C.move(u, n.dx * u.spd * dt, n.dy * u.spd * dt * SQ); u.moving = true; return; }
      if (u.sCd <= 0 && C.canAct(u) && special(u, t, d)) return;
      var want = u.range + t.r * 0.6;
      if (D.ai === 'lobber' || D.ai === 'icer' || D.ai === 'aurora') { if (d > want) go(u, t.x, t.y, dt); else if (d < 150 && D.ai !== 'aurora') flee(u, t, dt); else u.moving = false; }
      else if (d > want) go(u, t.x, t.y, dt); else u.moving = false;
      if (d <= want + 20 && u.aCd <= 0 && C.canAct(u)) foeAttack(u, t);
    }
    function wander(u, dt) { u.wT = (u.wT || 0) - dt; if (u.wT <= 0) { u.wT = rnd(1.5, 3.5); var a = rnd(0, 6.283), r = rnd(0, 120); u.wGoal = { x: u.home.x + Math.cos(a) * r, y: u.home.y + Math.sin(a) * r * SQ }; u.wIdle = Math.random() < 0.4; } if (!u.wIdle && dist(u.x, u.y, u.wGoal.x, u.wGoal.y) > 10) { var n = norm(u.wGoal.x - u.x, u.wGoal.y - u.y); C.move(u, n.dx * u.spd * 0.4 * dt, n.dy * u.spd * 0.4 * dt * SQ); u.face = n.dx > 0 ? 1 : -1; u.moving = true; } else u.moving = false; }
    function foeAttack(u, t) {
      var D = u.d; u.aCd = u.rate; u.anim = { n: 'bump', t: 0, d: 0.35 }; u.face = t.x > u.x ? 1 : -1;
      if (D.ai === 'lobber') { var x = t.x, y = t.y; C.warn(x, y, 50, 0.9, '#c9884a'); C.drop(u, x, y, 'pinecone', 0.9, 1, function () { C.enemiesOf('foe').forEach(function (e) { if (dist(x, y, e.x, e.y) < 55 + e.r * 0.5) C.hit(u, e, 1.0, { el: 'leaf' }); }); C.dust(x, y, 5); }); return; }
      if (D.ai === 'icer') { C.shoot(u, { type: 'iceshard', ang: Math.atan2((t.y - u.y) / SQ, t.x - u.x), speed: 480, mult: 1.0, el: 'ice', chill: true, life: 1 }); return; }
      if (D.ai === 'aurora') { for (var i = -1; i <= 1; i++) C.shoot(u, { type: 'iceshard', ang: Math.atan2((t.y - u.y) / SQ, t.x - u.x) + i * 0.18, speed: 500, mult: 0.8, el: 'ice', chill: true, life: 1.2, size: 1.3 }); return; }
      if (D.ai === 'gust') { C.shoot(u, { type: 'wind', ang: Math.atan2((t.y - u.y) / SQ, t.x - u.x), speed: 420, mult: 0.9, el: 'ice', life: 0.8 }); return; }
      C.after(0.15, function () { if (u.alive && t.alive && dist(u.x, u.y, t.x, t.y) < u.range + t.r + 30) C.hit(u, t, 1.0, { el: D.el, kb: u.boss ? 60 : 0 }); });
    }
    function special(u, t, d) {
      var D = u.d, ai = D.ai;
      if (ai === 'leafspin' && d < 260) { u.sCd = 4; u.anim = { n: 'spin', t: 0, d: 0.5 }; var n = norm(t.x - u.x, t.y - u.y); C.slide(u, n.dx, n.dy, Math.min(220, d + 30), 0.4, function (e) { C.hit(u, e, 1.2, { el: 'leaf', kb: 40 }); }); u.slideFoe = true; C.spawnFx('leaves', u.x, u.y, { follow: u, d: 0.5 }); return true; }
      if (ai === 'spores' && d < 200) { u.sCd = 5.5; u.anim = { n: 'puff', t: 0, d: 0.5 }; C.zone({ x: u.x, y: u.y, r: 120, dur: 4, tick: 0.5, type: 'spores', side: 'foe', owner: u, onTick: function (z) { C.enemiesOf('foe').forEach(function (e) { if (dist(z.x, z.y, e.x, e.y) < z.r) { C.hit(u, e, 0.3, { el: 'leaf', silent: true }); C.slow(e, 0.3, 0.6); } }); } }); return true; }
      if (ai === 'roller' && d < 340 && d > 80) { u.sCd = 5; u.anim = { n: 'roll', t: 0, d: 0.6 }; u.grow = 1; var n2 = norm(t.x - u.x, t.y - u.y); C.slide(u, n2.dx, n2.dy, d + 40, 0.6, function (e) { C.hit(u, e, 1.6, { el: 'ice', kb: 120 }); }); u.slideFoe = true; C.after(0.8, function () { u.grow = 0; }); return true; }
      if (ai === 'gust' && d < 260) { u.sCd = 4.5; u.anim = { n: 'puff', t: 0, d: 0.5 }; var a = norm(t.x - u.x, t.y - u.y); C.cone(u, a, 240, 0.7, '#d8f6ff'); C.enemiesOf('foe').forEach(function (e) { var dd = dist(u.x, u.y, e.x, e.y); if (dd < 250) { var n3 = norm(e.x - u.x, e.y - u.y); if (n3.dx * a.dx + n3.dy * a.dy > 0.6) { C.hit(u, e, 0.8, { el: 'ice' }); e.kbx += n3.dx * 650; e.kby += n3.dy * 650; } } }); return true; }
      if (ai === 'syrupking') {
        if (u.phase === 2 && Math.random() < 0.45) { u.sCd = 6; u.anim = { n: 'roll', t: 0, d: 1.0 }; var n4 = norm(t.x - u.x, t.y - u.y); C.warn(u.x + n4.dx * 300, u.y + n4.dy * 300, 90, 0.5, '#ffb347'); C.after(0.5, function () { C.slide(u, n4.dx, n4.dy, 600, 1.0, function (e) { C.hit(u, e, 1.8, { el: 'leaf', kb: 160 }); }); u.slideFoe = true; }); return true; }
        if (!u.sumT || C.time - u.sumT > 12) { u.sumT = C.time; u.sCd = 2; C.comic(u.x, u.y - u.h, '♪', 1); for (var i = 0; i < 2; i++) C.onEvent('summon', u, 'pinecone'); return true; }
        u.sCd = u.phase === 2 ? 4 : 5; var x = t.x, y = t.y; C.warn(x, y, 140, 1.0, '#ffb347'); u.anim = { n: 'jump', t: 0, d: 1.0 }; C.hop(u, x, y, 1.0);
        C.after(1.0, function () { C.shake(12); C.ring(x, y, 140, '#ffb347', 0.5, null, 12); C.dust(x, y, 18); C.enemiesOf('foe').forEach(function (e) { if (dist(x, y, e.x, e.y) < 145) C.hit(u, e, 2.0, { el: 'leaf', kb: 100 }); }); C.zone({ x: x, y: y, r: 130, dur: 6, tick: 0.25, type: 'syrup', side: 'foe', owner: u, onTick: function (z) { C.enemiesOf('foe').forEach(function (e) { if (dist(z.x, z.y, e.x, e.y) < z.r) C.slow(e, 0.5, 0.4); }); } }); });
        return true;
      }
      if (ai === 'aurora') {
        if (u.phase === 2 && (!u.beamT || C.time - u.beamT > 8)) { u.beamT = C.time; u.sCd = 3; var a0 = Math.atan2((t.y - u.y) / SQ, t.x - u.x) - 0.8; C.zone({ follow: u, r: 0, dur: 2.2, tick: 0.2, type: 'beam', side: 'foe', owner: u, ang: a0, len: 700, onTick: function (z) { z.ang += 0.08; var dx = Math.cos(z.ang), dy = Math.sin(z.ang) * SQ; C.enemiesOf('foe').forEach(function (e) { var px = e.x - u.x, py = e.y - u.y, along = px * dx + py * dy; if (along < 0 || along > z.len) return; var perp = Math.abs(px * dy - py * dx); if (perp < 34 + e.r * 0.5) C.hit(u, e, 0.4, { el: 'ice', silent: true }); }); } }); return true; }
        u.sCd = 6; u.anim = { n: 'puff', t: 0, d: 0.6 }; var pts = C.enemiesOf('foe').map(function (e) { return { x: e.x, y: e.y }; }); for (var k = 0; k < 3; k++) pts.push({ x: t.x + rnd(-220, 220), y: t.y + rnd(-90, 90) });
        pts.forEach(function (p) { C.warn(p.x, p.y, 62, 1.0, '#9fdcff'); C.drop(u, p.x, p.y, 'bigicicle', 1.0, 1, function () { C.enemiesOf('foe').forEach(function (e) { if (dist(p.x, p.y, e.x, e.y) < 66) C.hit(u, e, 1.5, { el: 'ice', freeze: 1 }); }); C.spark(p.x, p.y, '#bfe8ff', 6); }); });
        if (!u.sum1 && u.hp < u.maxHp * 0.7) { u.sum1 = 1; C.onEvent('summon', u, 'snowball'); C.onEvent('summon', u, 'snowball'); }
        if (!u.sum2 && u.hp < u.maxHp * 0.4) { u.sum2 = 1; C.onEvent('summon', u, 'icicle'); C.onEvent('summon', u, 'snowball'); }
        return true;
      }
      return false;
    }

    // ---------- 每一帧 ----------
    C.update = function (dt) {
      C.time += dt; C.shakeV *= Math.pow(0.02, dt);
      for (var i = C.timers.length - 1; i >= 0; i--) { var tm = C.timers[i]; tm.t -= dt; if (tm.t <= 0) { C.timers.splice(i, 1); tm.fn(); } }
      C.ents.forEach(function (u) {
        if (!u.alive) { u.deadT += dt; return; }
        var st = u.st;
        ['stun', 'freeze', 'root', 'guard', 'invuln', 'chillT'].forEach(function (k) { if (st[k] > 0) st[k] -= dt; });
        if (st.chillT <= 0) st.chill = 0;
        ['slow', 'haste', 'shield', 'taunt', 'fear'].forEach(function (k) { if (st[k]) { st[k].t -= dt; if (st[k].t <= 0) st[k] = null; } });
        if (st.burn) { st.burn.t -= dt; st.burn.tick -= dt; if (st.burn.tick <= 0) { st.burn.tick = 0.5; C.hit(st.burn.src, u, st.burn.k, { el: 'fire', silent: true, noMana: true, sure: true }); } if (st.burn && st.burn.t <= 0) st.burn = null; }
        if (u.prop) { u.prop.t -= dt; if (u.prop.t <= 0) u.prop = null; }
        if (u.flash > 0) u.flash -= dt;
        u.aCd -= dt; if (u.cdSkill > 0) u.cdSkill -= dt;
        if (u.kind === 'plush') u.mana = Math.min(100, u.mana + dt * 3);
        if (u.anim) { u.anim.t += dt; if (u.anim.t >= u.anim.d) u.anim = null; }
        // 击退、跳起
        if (u.kbx || u.kby) { C.move(u, u.kbx * dt, u.kby * dt * SQ); var dmp = Math.pow(0.0005, dt); u.kbx *= dmp; u.kby *= dmp; if (Math.abs(u.kbx) + Math.abs(u.kby) < 5) u.kbx = u.kby = 0; }
        if (u.z > 0 || u.vz) { u.vz -= 1400 * dt; u.z = Math.max(0, u.z + u.vz * dt); if (u.z === 0) u.vz = 0; }
        // 冲刺 / 滑行 / 跳
        if (u.slide) {
          var s = u.slide; s.t += dt; var k = Math.min(1, s.t / s.d), px = u.x, py = u.y, tx = s.x0 + (s.x1 - s.x0) * k, ty = s.y0 + (s.y1 - s.y0) * k;
          C.move(u, tx - px, ty - py); if (s.hop) u.z = Math.sin(k * Math.PI) * s.hop;
          if (s.hit) C.enemiesOf(u.side).forEach(function (e) { if (!s.hitSet[e.uid] && dist(u.x, u.y, e.x, e.y) < u.r + e.r + 20) { s.hitSet[e.uid] = 1; s.hit(e); } });
          if (u.trail && C.time < u.trail.until && (!u.trail.last || dist(u.x, u.y, u.trail.last.x, u.trail.last.y) > 36)) { u.trail.last = { x: u.x, y: u.y }; C.zone({ x: u.x, y: u.y, r: 46, dur: u.trail.dur, tick: 0.3, type: 'icetrail', side: u.side, owner: u, onTick: function (z) { C.foesIn(z.x, z.y, z.r, u.side).forEach(function (f) { C.slow(f, 0.4, 0.5); }); } }); }
          if (k >= 1) { u.slide = null; if (u.slideFoe) u.slideFoe = false; }
          return;
        }
        if (!C.canAct(u)) { u.moving = false; return; }
        if (u.ctl) return;               // 玩家操作的，由 explore.js 移动
        if (st.root > 0) { if (u.kind === 'foe') { var tt = C.target(u); if (tt && u.aCd <= 0 && dist(u.x, u.y, tt.x, tt.y) < u.range + tt.r + 20) foeAttack(u, tt); } u.moving = false; return; }
        if (u.kind === 'foe') aiFoe(u, dt); else aiAlly(u, dt);
      });
      // 互相推开一点，不叠在一起
      var L = C.ents.filter(function (e) { return e.alive && !e.hidden; });
      for (var a = 0; a < L.length; a++) for (var b = a + 1; b < L.length; b++) { var p = L[a], q = L[b], dx = q.x - p.x, dy = (q.y - p.y) / SQ, d = Math.sqrt(dx * dx + dy * dy), m = (p.r + q.r) * 0.75; if (d < m && d > 0.01) { var push = (m - d) * 0.5 * Math.min(1, dt * 10), nx = dx / d, ny = dy / d; if (!p.boss && !p.slide) C.move(p, -nx * push, -ny * push * SQ); if (!q.boss && !q.slide) C.move(q, nx * push, ny * push * SQ); } }
      // 子弹
      for (var j = C.projs.length - 1; j >= 0; j--) {
        var pr = C.projs[j]; pr.t += dt; pr.rot += dt * 14;
        if (pr.drop) { pr.z = 500 * (1 - Math.min(1, pr.t / pr.d)); if (pr.t >= pr.d) { C.projs.splice(j, 1); if (pr.onLand) pr.onLand(); } continue; }
        if (pr.back && pr.t > pr.life * 0.5 && !pr.returning) { pr.returning = true; pr.hitSet = {}; }
        if (pr.returning) { var o = pr.owner, n = norm(o.x - pr.x, o.y - pr.y), sp = Math.sqrt(pr.vx * pr.vx + pr.vy * pr.vy); pr.vx = n.dx * sp; pr.vy = n.dy * sp; if (dist(pr.x, pr.y, o.x, o.y) < 30 || !o.alive) { C.projs.splice(j, 1); continue; } }
        pr.x += pr.vx * dt; pr.y += pr.vy * dt;
        if (opts.projHit && opts.projHit(pr)) { C.projs.splice(j, 1); continue; }
        var hitOne = null;
        C.enemiesOf(pr.side).some(function (e) { if (!pr.hitSet[e.uid] && dist(pr.x, pr.y, e.x, e.y) < e.r + 14 * pr.size) { hitOne = e; return true; } });
        if (hitOne) {
          pr.hitSet[hitOne.uid] = 1;
          C.hit(pr.owner, hitOne, pr.mult, { el: pr.el, slow: pr.slow, burn: pr.burn, chill: pr.chill, freeze: pr.freeze, kb: pr.kb || (pr.type === 'wind' ? 120 : 0), stun: pr.stun, noMana: true });
          if (pr.manaGain && pr.owner.alive) pr.owner.mana = Math.min(100, pr.owner.mana + pr.manaGain);
          if (pr.bounce > 0) { pr.bounce--; var nx2 = C.nearest(hitOne, C.enemiesOf(pr.side).filter(function (e) { return !pr.hitSet[e.uid]; }), 300); if (nx2) { var nn = norm(nx2.x - pr.x, nx2.y - pr.y), sp2 = Math.sqrt(pr.vx * pr.vx + pr.vy * pr.vy); pr.vx = nn.dx * sp2; pr.vy = nn.dy * sp2; pr.t = 0; continue; } }
          if (pr.back) continue;
          if (pr.pierce > 0) { pr.pierce--; continue; }
          C.projs.splice(j, 1); continue;
        }
        if (pr.t > pr.life) C.projs.splice(j, 1);
      }
      // 区域
      for (var z = C.zones.length - 1; z >= 0; z--) { var zo = C.zones[z]; zo.t += dt; if (zo.follow) { zo.x = zo.follow.x; zo.y = zo.follow.y; if (!zo.follow.alive) zo.t = zo.dur; } zo.tickT -= dt; if (zo.tickT <= 0) { zo.tickT = zo.tick; if (zo.onTick) zo.onTick(zo); } if (zo.t >= zo.dur) C.zones.splice(z, 1); }
      // 特效、飘字
      for (var f = C.fxs.length - 1; f >= 0; f--) { var e = C.fxs[f]; e.t += dt; if (e.vx != null) { e.x += e.vx * dt; e.y += e.vy * dt; if (e.g) e.vy += e.g * dt; } if (e.vz) e.z += e.vz * dt; if (e.follow) { e.x = e.follow.x; e.y = e.follow.y - (e.type === 'skname' ? e.follow.h + 40 : 0); } if (e.t >= e.d) C.fxs.splice(f, 1); }
      for (var x = C.texts.length - 1; x >= 0; x--) { var tx2 = C.texts[x]; tx2.t += dt; tx2.x += tx2.vx * dt; if (tx2.t >= tx2.d) C.texts.splice(x, 1); }
    };
    return C;
  };
  BW.dist = dist; BW.norm = norm;
})(typeof window !== 'undefined' ? window : global);
