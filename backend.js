/* ============================================================
 *  账户 + NFC 卡片激活
 *  - 填了 config.js 的 supabaseUrl / supabaseAnonKey：用真实数据库（Supabase）
 *  - 没填：演示模式，数据只存在当前浏览器，方便体验流程
 *  两种模式对外接口完全一样。
 * ============================================================ */
(function () {
  'use strict';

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
        client.auth.onAuthStateChange(function (_e, session) { cb(session ? session.user : null); });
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
      activate: function (code) {
        return client.rpc('activate_card', { p_code: normCode(code) }).then(function (r) {
          if (r.error) throw r.error;
          return r.data; // {status, doll}
        });
      },
      collection: function () {
        return client.from('cards').select('code, doll_id, activated_at').then(function (r) {
          if (r.error) throw r.error;
          return r.data || [];
        });
      },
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
      for (var i = 1; i <= 3; i++) demoCards[normCode('DEMO-' + id + '-' + i)] = id;
    });
    var listeners = [];
    function emit(u) { listeners.forEach(function (cb) { cb(u); }); }
    function user(db) { return db.session ? { email: db.session } : null; }
    function fail(msg) { var e = new Error(msg); e.code = msg; return Promise.reject(e); }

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
      activate: function (code) {
        var db = load();
        if (!db.session) return Promise.resolve({ status: 'not_signed_in' });
        var c = normCode(code);
        var doll = demoCards[c];
        if (!doll) return Promise.resolve({ status: 'invalid' });
        var used = db.cards[c];
        if (used) return Promise.resolve(used.by === db.session ? Object.assign({ status: 'already_mine', doll: doll }, demoRank(db, c)) : { status: 'already_used' });
        db.cards[c] = { by: db.session, doll: doll, at: new Date().toISOString() };
        save(db);
        return Promise.resolve(Object.assign({ status: 'ok', doll: doll }, demoRank(db, c)));
      },
      collection: function () {
        var db = load();
        return Promise.resolve(Object.keys(db.cards).filter(function (c) { return db.cards[c].by === db.session; })
          .map(function (c) { return { code: c, doll_id: db.cards[c].doll, activated_at: db.cards[c].at }; }));
      },
      cardStatus: function (code) {
        var db = load();
        var c = normCode(code);
        var doll = demoCards[c];
        if (!doll) return Promise.resolve({ status: 'invalid' });
        var used = db.cards[c];
        if (!used) return Promise.resolve({ status: 'new' });
        var mine = !!db.session && used.by === db.session;
        var out = { status: 'activated', doll: doll, mine: mine };
        if (/^secret/.test(doll)) Object.assign(out, demoRank(db, c), { since: used.at, pet: used.pet || null, me: mine ? (used.me || null) : null });
        return Promise.resolve(out);
      },
      nameCard: function (code, pet, me) {
        var db = load(); var c = normCode(code); var used = db.cards[c];
        if (!db.session) return Promise.resolve({ status: 'not_signed_in' });
        if (!used || used.by !== db.session || !/^secret/.test(used.doll)) return Promise.resolve({ status: 'denied' });
        var clean = function (v) { v = String(v || '').replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, 20); return v || null; };
        used.pet = clean(pet); used.me = clean(me); save(db);
        return Promise.resolve({ status: 'ok', pet: used.pet, me: used.me });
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
