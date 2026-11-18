/* ============================================================
 *  账户 + NFC 卡片激活
 *  - 填了 config.js 的 supabaseUrl / supabaseAnonKey：用真实数据库（Supabase）
 *  - 没填：演示模式，数据只存在当前浏览器，方便体验流程
 *  两种模式对外接口完全一样。
 * ============================================================ */
(function () {
  'use strict';

  // 合成 / 粉碎 / 积分的规则（真实数字以 Supabase 里 upgrade-03-game.sql 为准，这里给演示模式和界面显示用）
  var RULES = window.GAME_RULES = {
    activateBonus: 20, checkin: 5, playLove: 2, playPerDay: 6,
    shred: { 1: 50, 2: 180, 3: 600 },
    coupon: { cost: 600, amount: 3 },
    shop: [
      { id: 'cookie', kind: 'food', price: 10, love: 3 }, { id: 'milk', kind: 'food', price: 20, love: 7 },
      { id: 'cake', kind: 'food', price: 50, love: 20 }, { id: 'yarn', kind: 'toy', price: 80, love: 0 },
      { id: 'bubbles', kind: 'toy', price: 80, love: 0 }, { id: 'kite', kind: 'toy', price: 150, love: 0 },
      { id: 'bg_meadow', kind: 'bg', price: 150, love: 0 }, { id: 'bg_stars', kind: 'bg', price: 200, love: 0 },
      { id: 'bg_beach', kind: 'bg', price: 200, love: 0 }, { id: 'bg_sakura', kind: 'bg', price: 250, love: 0 },
      { id: 'bg_snow', kind: 'bg', price: 250, love: 0 }
    ]
  };
  function rpcData(r) { if (r.error) throw r.error; return r.data; }

  // 激活码统一格式：去掉空格和横线，转大写
  function normCode(c) { return String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }

  /* ---------------- 真实后台：Supabase ---------------- */
  function supabaseBackend(cfg) {
    var client = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
    return {
      demo: false,
      getUser: function () {
        return client.auth.getSession().then(function (r) { return r.data.session ? r.data.session.user : null; });
      },
      onAuthChange: function (cb) {
        client.auth.onAuthStateChange(function (ev, session) { cb(session ? session.user : null, ev); });
      },
      // redirectTo：确认邮件里的链接点开后回到哪里（带上待激活的卡号，换手机/浏览器打开也能激活）
      signUp: function (email, password, redirectTo) {
        return client.auth.signUp({
          email: email, password: password,
          options: { emailRedirectTo: redirectTo }
        }).then(function (r) {
          if (r.error) throw r.error;
          return { needConfirm: !r.data.session };
        });
      },
      resend: function (email, redirectTo) {
        return client.auth.resend({ type: 'signup', email: email, options: { emailRedirectTo: redirectTo } }).then(function (r) {
          if (r.error) throw r.error;
        });
      },
      signIn: function (email, password) {
        return client.auth.signInWithPassword({ email: email, password: password }).then(function (r) {
          if (r.error) {
            if (/not confirmed/i.test(r.error.message || '')) r.error.code = 'email_not_confirmed';
            throw r.error;
          }
          return r.data.user;
        });
      },
      signOut: function () { return client.auth.signOut(); },
      // 忘记密码：发重设邮件；点邮件里的链接回到网站后，会收到 PASSWORD_RECOVERY 事件
      resetPassword: function (email, redirectTo) {
        return client.auth.resetPasswordForEmail(email, { redirectTo: redirectTo }).then(function (r) { if (r.error) throw r.error; });
      },
      updatePassword: function (pw) {
        return client.auth.updateUser({ password: pw }).then(function (r) { if (r.error) throw r.error; return r.data.user; });
      },
      activate: function (code) {
        return client.rpc('activate_card', { p_code: normCode(code) }).then(function (r) {
          if (r.error) throw r.error;
          return r.data; // {status, doll}
        });
      },
      // 每张卡一行。先按「合成 / 养成」升级后的字段查，数据库还没升级就退回旧字段
      collection: function () {
        return client.from('cards').select('code, doll_id, activated_at, stars, state, love, bg, pet_name, owner_name, last_fed').then(function (r) {
          if (!r.error) return r.data || [];
          return client.from('cards').select('code, doll_id, activated_at').then(function (r2) {
            if (r2.error) throw r2.error;
            return r2.data || [];
          });
        });
      },
      // ---- 合成 / 粉碎 / 积分 / 养成（需要 upgrade-03-game.sql） ----
      gameState: function () { return client.rpc('game_state').then(rpcData); },
      checkin: function () { return client.rpc('daily_checkin').then(rpcData); },
      merge: function (codes) { return client.rpc('merge_cards', { p_codes: codes.map(normCode) }).then(rpcData); },
      shred: function (code) { return client.rpc('shred_card', { p_code: normCode(code) }).then(rpcData); },
      giveItem: function (code, item) { return client.rpc('give_item', { p_code: normCode(code), p_item: item }).then(rpcData); },
      buyBg: function (item) { return client.rpc('buy_bg', { p_item: item }).then(rpcData); },
      setBg: function (code, item) { return client.rpc('set_bg', { p_code: normCode(code), p_item: item }).then(rpcData); },
      redeemCoupon: function () { return client.rpc('redeem_coupon').then(rpcData); },
      play: function (code) { return client.rpc('play_with', { p_code: normCode(code) }).then(rpcData); },
      coupons: function () {
        return client.from('coupons').select('code, amount, created_at, redeemed_at').order('created_at', { ascending: false }).then(rpcData);
      },
      shopItems: function () {
        return client.from('shop_items').select('id, kind, price, love').order('sort').then(function (r) {
          return r.error || !r.data || !r.data.length ? RULES.shop : r.data;
        }, function () { return RULES.shop; });
      },
      hallOfFame: function () { return client.rpc('hall_of_fame').then(function (r) { return r.data || []; }, function () { return []; }); },
      // 碰一碰：查卡片状态（不用登录）。new = 没激活（不透露是哪只），activated = 已激活
      cardStatus: function (code) {
        return client.rpc('card_status', { p_code: normCode(code) }).then(function (r) {
          if (r.error) throw r.error;
          return r.data;
        });
      },
      // 隐藏款取名字（需要先在 Supabase 跑 upgrade-02-secret-extras.sql）
      nameCard: function (code, pet, me) {
        return client.rpc('name_card', { p_code: normCode(code), p_pet: pet, p_me: me }).then(function (r) {
          if (r.error) throw r.error;
          return r.data;
        });
      },
      // 「像不像你」反馈：只能写入，不能读取（店主在 Supabase 后台看）
      feedback: function (row) {
        return client.from('quiz_feedback').insert(row).then(function () {}, function () {});
      },
      hiddenStats: function () {
        return client.rpc('hidden_stats').then(function (r) {
          var out = {};
          (r.data || []).forEach(function (row) { out[row.doll_id] = Number(row.unlocked); });
          return out;
        }, function () { return {}; });
      }
    };
  }

  /* ---------------- 演示模式：localStorage ---------------- */
  // 演示激活码：DEMO-<小崽英文名>-1/2/3，例如 DEMO-FOX-1、DEMO-SECRET_SHEEP-1
  function demoBackend(allIds) {
    var KEY = 'budoudou_demo';
    function load() {
      try { return JSON.parse(localStorage.getItem(KEY)) || { users: {}, session: null, cards: {} }; }
      catch (e) { return { users: {}, session: null, cards: {} }; }
    }
    function save(db) { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* ignore */ } }
    // 隐藏款编号：同一款按激活时间排第几（演示模式每款只有 3 张卡）
    function demoRank(db, c) {
      var doll = demoCards[c];
      if (!/^secret/.test(doll)) return {};
      var me = db.cards[c];
      var no = Object.keys(db.cards).filter(function (k) { var x = db.cards[k]; return x.doll === doll && (x.at < me.at || (x.at === me.at && k <= c)); }).length;
      var of = Object.keys(demoCards).filter(function (k) { return demoCards[k] === doll; }).length;
      return { no: no, of: of };
    }
    var demoCards = {};
    allIds.forEach(function (id) {
      for (var i = 1; i <= 9; i++) demoCards[normCode('DEMO-' + id + '-' + i)] = id;
    });
    var listeners = [];
    function emit(u, ev) { listeners.forEach(function (cb) { cb(u, ev); }); }
    function user(db) { return db.session ? { email: db.session } : null; }
    function fail(msg) { var e = new Error(msg); e.code = msg; return Promise.reject(e); }
    function ok(v) { return Promise.resolve(v); }
    function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
    function wallet(db) {
      db.wallets = db.wallets || {};
      return db.wallets[db.session] = db.wallets[db.session] || { points: 0, last_checkin: null, last_coupon_month: null, bgs: [] };
    }
    function card(c) { c.stars = c.stars || 1; c.state = c.state || 'active'; c.love = c.love || 0; return c; }
    function finalOf(db, code) {
      var f = card(db.cards[code]), k = code, hops = 0;
      while (f.state === 'merged' && f.merged_into && hops < 6) { k = f.merged_into; f = card(db.cards[k]); hops++; }
      return { code: k, c: f };
    }
    function myActive(db, code) { var c = db.cards[normCode(code)]; return c && c.by === db.session && card(c).state === 'active' ? c : null; }
    function item(id) { return RULES.shop.filter(function (x) { return x.id === id; })[0]; }

    return {
      demo: true,
      getUser: function () { return Promise.resolve(user(load())); },
      onAuthChange: function (cb) { listeners.push(cb); },
      // 演示模式也走「先确认邮箱」的流程，只是不会真的发邮件
      signUp: function (email, password) {
        var db = load();
        email = String(email).trim().toLowerCase();
        if (db.users[email]) return fail('user_exists');
        if (String(password).length < 6) return fail('weak_password');
        db.users[email] = { pw: password, confirmed: false };
        save(db);
        return Promise.resolve({ needConfirm: true });
      },
      resend: function () { return Promise.resolve(); },
      // 演示专用：模拟「点击确认邮件里的链接」
      demoConfirm: function (email) {
        var db = load();
        email = String(email).trim().toLowerCase();
        if (!db.users[email]) return fail('invalid_credentials');
        db.users[email].confirmed = true;
        db.session = email;
        save(db); emit(user(db));
        return Promise.resolve(user(db));
      },
      signIn: function (email, password) {
        var db = load();
        email = String(email).trim().toLowerCase();
        if (!db.users[email] || db.users[email].pw !== password) return fail('invalid_credentials');
        if (db.users[email].confirmed === false) return fail('email_not_confirmed');
        db.session = email;
        save(db); emit(user(db));
        return Promise.resolve(user(db));
      },
      signOut: function () { var db = load(); db.session = null; save(db); emit(null); return Promise.resolve(); },
      resetPassword: function (email) {
        var db = load(); db.resetFor = String(email).trim().toLowerCase(); save(db); return Promise.resolve();
      },
      // 演示专用：模拟「点击重设邮件里的链接」
      demoReset: function (email) {
        var db = load(); email = String(email || db.resetFor || '').trim().toLowerCase();
        if (!db.users[email]) return fail('invalid_credentials');
        db.users[email].confirmed = true; db.session = email; save(db); emit(user(db), 'PASSWORD_RECOVERY');
        return Promise.resolve(user(db));
      },
      updatePassword: function (pw) {
        var db = load(); if (!db.session) return fail('invalid_credentials');
        if (String(pw).length < 6) return fail('weak_password');
        db.users[db.session].pw = pw; save(db); return Promise.resolve(user(db));
      },
      activate: function (code) {
        var db = load();
        if (!db.session) return Promise.resolve({ status: 'not_signed_in' });
        var c = normCode(code);
        var doll = demoCards[c];
        if (!doll) return Promise.resolve({ status: 'invalid' });
        var used = db.cards[c];
        if (used) return Promise.resolve(used.by === db.session ? Object.assign({ status: 'already_mine', doll: doll }, demoRank(db, c)) : { status: 'already_used' });
        db.cards[c] = { by: db.session, doll: doll, at: new Date().toISOString(), stars: 1, state: 'active', love: 0 };
        var w = wallet(db); w.points += RULES.activateBonus;
        save(db);
        return Promise.resolve(Object.assign({ status: 'ok', doll: doll, bonus: RULES.activateBonus, points: w.points }, demoRank(db, c)));
      },
      collection: function () {
        var db = load();
        return Promise.resolve(Object.keys(db.cards).filter(function (c) { return db.cards[c].by === db.session; })
          .map(function (c) { var x = card(db.cards[c]); return { code: c, doll_id: x.doll, activated_at: x.at, stars: x.stars, state: x.state, love: x.love, bg: x.bg || null, pet_name: x.pet || null, owner_name: x.me || null, last_fed: x.last_fed || null }; }));
      },
      cardStatus: function (code) {
        var db = load();
        var c = normCode(code);
        var doll = demoCards[c];
        if (!doll) return Promise.resolve({ status: 'invalid' });
        var used = db.cards[c];
        if (!used) return Promise.resolve({ status: 'new' });
        var mine = !!db.session && used.by === db.session;
        var fin = finalOf(db, c), f = fin.c, sec = /^secret/.test(f.doll), mem = sec || f.stars >= 2;
        var out = { status: 'activated', doll: f.doll, mine: mine, card_state: card(used).state, final_code: mine ? fin.code : null,
          stars: f.stars, love: f.love, bg: f.bg || null, fed_today: f.last_fed === today() };
        if (sec) Object.assign(out, demoRank(db, fin.code));
        if (mem) Object.assign(out, { since: f.at, pet: f.pet || null, me: mine ? (f.me || null) : null });
        return Promise.resolve(out);
      },
      nameCard: function (code, pet, me) {
        var db = load(); var c = normCode(code); var used = db.cards[c];
        if (!db.session) return Promise.resolve({ status: 'not_signed_in' });
        if (!used || used.by !== db.session || card(used).state !== 'active' || !(/^secret/.test(used.doll) || used.stars >= 2)) return Promise.resolve({ status: 'denied' });
        var clean = function (v) { v = String(v || '').replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, 20); return v || null; };
        used.pet = clean(pet); used.me = clean(me); save(db);
        return Promise.resolve({ status: 'ok', pet: used.pet, me: used.me });
      },
      // ---- 合成 / 粉碎 / 积分 / 养成（演示版，规则和数据库一样） ----
      gameState: function () {
        var db = load(); if (!db.session) return ok({ status: 'not_signed_in' });
        var w = wallet(db); save(db);
        return ok({ status: 'ok', points: w.points, can_checkin: w.last_checkin !== today(), coupon_ok: w.last_coupon_month !== today().slice(0, 7), bgs: w.bgs.slice() });
      },
      checkin: function () {
        var db = load(); if (!db.session) return ok({ status: 'not_signed_in' });
        var w = wallet(db); if (w.last_checkin === today()) return ok({ status: 'already' });
        w.last_checkin = today(); w.points += RULES.checkin; save(db);
        return ok({ status: 'ok', gained: RULES.checkin, points: w.points });
      },
      merge: function (codes) {
        var db = load(); if (!db.session) return ok({ status: 'not_signed_in' });
        var list = codes.map(normCode).filter(function (c, i, a) { return a.indexOf(c) === i; });
        if (list.length !== 3) return ok({ status: 'need_three' });
        var cs = list.map(function (c) { return myActive(db, c); });
        if (cs.some(function (c) { return !c; })) return ok({ status: 'not_yours' });
        if (cs.some(function (c) { return c.doll !== cs[0].doll; })) return ok({ status: 'different_dolls' });
        if (cs.some(function (c) { return c.stars !== cs[0].stars; })) return ok({ status: 'different_stars' });
        if (cs[0].stars >= 3) return ok({ status: 'max_stars' });
        var order = list.slice().sort(function (a, b) { var x = db.cards[a].at, y = db.cards[b].at; return x < y ? -1 : x > y ? 1 : a < b ? -1 : 1; });
        var keep = db.cards[order[0]];
        keep.stars += 1;
        keep.love = cs.reduce(function (n, c) { return n + c.love; }, 0);
        cs.forEach(function (c) { keep.bg = keep.bg || c.bg; keep.pet = keep.pet || c.pet; keep.me = keep.me || c.me; });
        order.slice(1).forEach(function (k) { db.cards[k].state = 'merged'; db.cards[k].merged_into = order[0]; });
        save(db);
        return ok({ status: 'ok', code: order[0], doll: keep.doll, stars: keep.stars });
      },
      shred: function (code) {
        var db = load(); if (!db.session) return ok({ status: 'not_signed_in' });
        var c = myActive(db, code); if (!c) return ok({ status: 'not_yours' });
        if (/^secret/.test(c.doll)) return ok({ status: 'secret' });
        var gain = RULES.shred[c.stars] || 50, w = wallet(db);
        c.state = 'shredded'; w.points += gain; save(db);
        return ok({ status: 'ok', gained: gain, points: w.points });
      },
      giveItem: function (code, id) {
        var db = load(); if (!db.session) return ok({ status: 'not_signed_in' });
        var it = item(id); if (!it || it.kind !== 'food') return ok({ status: 'no_item' });
        var c = myActive(db, code); if (!c) return ok({ status: 'not_yours' });
        var w = wallet(db); if (w.points < it.price) return ok({ status: 'not_enough' });
        w.points -= it.price; c.love += it.love; if (it.kind === 'food') c.last_fed = today(); save(db);
        return ok({ status: 'ok', love: c.love, points: w.points, gained_love: it.love });
      },
      buyBg: function (id) {
        var db = load(); if (!db.session) return ok({ status: 'not_signed_in' });
        var it = item(id); if (!it || (it.kind !== 'bg' && it.kind !== 'toy')) return ok({ status: 'no_item' });
        var w = wallet(db); if (w.bgs.indexOf(id) >= 0) return ok({ status: 'owned' });
        if (w.points < it.price) return ok({ status: 'not_enough' });
        w.points -= it.price; w.bgs.push(id); save(db);
        return ok({ status: 'ok', points: w.points });
      },
      setBg: function (code, id) {
        var db = load(); if (!db.session) return ok({ status: 'not_signed_in' });
        var w = wallet(db); if (id && w.bgs.indexOf(id) < 0) return ok({ status: 'not_owned' });
        var c = myActive(db, code); if (!c) return ok({ status: 'not_yours' });
        c.bg = id || null; save(db);
        return ok({ status: 'ok', bg: c.bg });
      },
      play: function (code) {
        var db = load(); if (!db.session) return ok({ status: 'not_signed_in' });
        var c = myActive(db, code); if (!c) return ok({ status: 'not_yours' });
        if (c.play_day !== today()) { c.play_day = today(); c.play_count = 0; }
        if (c.play_count >= RULES.playPerDay) return ok({ status: 'tired', love: c.love });
        c.play_count++; c.love += RULES.playLove; save(db);
        return ok({ status: 'ok', love: c.love, left: RULES.playPerDay - c.play_count });
      },
      redeemCoupon: function () {
        var db = load(); if (!db.session) return ok({ status: 'not_signed_in' });
        var w = wallet(db), m = today().slice(0, 7);
        if (w.last_coupon_month === m) return ok({ status: 'monthly_limit' });
        if (w.points < RULES.coupon.cost) return ok({ status: 'not_enough' });
        var code = 'DEMO-' + Math.random().toString(36).slice(2, 6).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
        w.points -= RULES.coupon.cost; w.last_coupon_month = m;
        db.coupons = db.coupons || []; db.coupons.unshift({ code: code, by: db.session, amount: RULES.coupon.amount, created_at: new Date().toISOString() });
        save(db);
        return ok({ status: 'ok', code: code, amount: RULES.coupon.amount, points: w.points });
      },
      coupons: function () {
        var db = load();
        return ok((db.coupons || []).filter(function (c) { return c.by === db.session; }).map(function (c) { return { code: c.code, amount: c.amount, created_at: c.created_at, redeemed_at: null }; }));
      },
      shopItems: function () { return ok(RULES.shop); },
      hallOfFame: function () {
        var db = load();
        return ok(Object.keys(db.cards).filter(function (k) { var c = card(db.cards[k]); return c.state === 'active' && /^secret/.test(c.doll) && c.stars >= 3; })
          .map(function (k) { var c = db.cards[k]; return { doll_id: c.doll, stars: c.stars, pet_name: c.pet || null, no: demoRank(db, k).no }; }));
      },
      feedback: function (row) {
        try {
          var list = JSON.parse(localStorage.getItem('budoudou_demo_feedback') || '[]');
          list.push(row); localStorage.setItem('budoudou_demo_feedback', JSON.stringify(list));
        } catch (e) { /* ignore */ }
        return Promise.resolve();
      },
      hiddenStats: function () {
        var db = load(), out = {};
        Object.keys(db.cards).forEach(function (c) {
          var d = db.cards[c].doll;
          if (d.indexOf('secret') === 0) out[d] = (out[d] || 0) + 1;
        });
        return Promise.resolve(out);
      }
    };
  }

  // 返回 Promise<backend>
  window.createBackend = function (cfg, allIds) {
    if (!cfg.supabaseUrl || !cfg.supabaseAnonKey) return Promise.resolve(demoBackend(allIds));
    return new Promise(function (resolve) {
      var s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
      s.onload = function () { resolve(supabaseBackend(cfg)); };
      s.onerror = function () { console.error('Supabase SDK failed to load, falling back to demo mode'); resolve(demoBackend(allIds)); };
      document.head.appendChild(s);
    });
  };
  window.normCode = normCode;
})();
