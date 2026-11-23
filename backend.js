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
    // 每天能聊几句（和 upgrade-12-chat-guard.sql 里的 chat_limit 一样）。隐藏款 2★：每天 100 句，用更好的模型
    chatLimit: function (doll, stars) {
      if (/^secret/.test(doll)) return stars >= 2 ? 100 : 15;
      return stars >= 3 ? 30 : stars >= 2 ? 15 : 0;
    },
    chatUnlimited: function (doll, stars) { return /^secret/.test(doll) && stars >= 2; },
    // 当天聊完了：花积分续聊（和 upgrade-05 的 chat_topup 一样）
    chatTopup: { cost: 20, n: 5, perDay: 3 },
    patronGain: 3,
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
  // 昵称规则（和 upgrade-15-nickname.sql 的 nickname_check 一样）
  function nicknameCheck(p) {
    var v = String(p || '').toLowerCase();
    if (!v.trim().length || v.length > 16) return 'bad_length';
    if (/(https?|www\.|\.(com|ca|net|org|cn|io)\b|@)/.test(v) || /[0-9]{5,}/.test(v)) return 'bad_name';
    if (/(budoudou|布兜兜|admin|管理员|官方|客服|staff|support|moderat|officiel|official)/.test(v)) return 'reserved';
    if (/(fuck|shit|bitch|cunt|dick|porn|sexy|nazi|hitler|nigg|fag|pute|putain|salope|connard|encul|merde|chienne|bordel|操你|傻逼|妈的|鸡巴|婊|屌|日你|滚蛋|去死)/.test(v)) return 'bad_name';
    return 'ok';
  }
  window.BDD_NICK_CHECK = nicknameCheck;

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
      signUp: function (email, password, redirectTo, nickname) {
        var opts = { emailRedirectTo: redirectTo };
        if (nickname) opts.data = { nickname: nickname };          // 注册时取的名字：登录后由 claim_nickname 用上
        return client.auth.signUp({
          email: email, password: password,
          options: opts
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
      // 删除账号（App Store / Google Play 要求）：服务器上删账号 + 放回所有卡，然后本机退出
      deleteAccount: function () {
        return client.rpc('delete_my_account').then(function (r) {
          if (r.error) throw r.error;
          if (!r.data || r.data.status !== 'deleted') throw new Error((r.data && r.data.status) || 'delete_failed');
          return client.auth.signOut({ scope: 'local' }).then(function () { return r.data; }, function () { return r.data; });
        });
      },
      // ---------- 网店 ----------
      shopCatalog: function () {
        return client.rpc('shop_catalog').then(function (r) { return r.error ? null : r.data; });
      },
      shopCheckout: function (body) {
        return client.functions.invoke('shop-checkout', { body: body }).then(function (r) {
          if (!r.error) return r.data;
          var ctx = r.error.context;
          if (ctx && typeof ctx.json === 'function') return ctx.json().catch(function () { return { status: 'error', detail: r.error.message }; });
          return { status: 'error', detail: r.error.message };
        });
      },
      shopOrder: function (session) {
        return client.rpc('shop_order_by_session', { p_session: session }).then(function (r) { return r.error ? null : r.data; });
      },
      myOrders: function () {
        return client.rpc('my_orders').then(function (r) { return r.error ? [] : (r.data || []); });
      },
      // ---------- 乐园小游戏 / 排行榜 / 每日事件 ----------
      gameSubmit: function (game, score) {
        return client.rpc('game_submit', { p_game: game, p_score: score }).then(function (r) { if (r.error) throw r.error; return r.data; });
      },
      gameBoard: function (game) {
        return client.rpc('game_board', { p_game: game }).then(function (r) { if (r.error) throw r.error; return r.data; });
      },
      setNickname: function (name) {
        return client.rpc('set_nickname', { p_name: name }).then(function (r) { if (r.error) throw r.error; return r.data; });
      },
      claimNickname: function (name) { return client.rpc('claim_nickname', { p_name: name }).then(rpcData); },
      // ---------- 头像：自己的照片存在私有的 avatars 桶里，只有本人能看 ----------
      setAvatar: function (v) { return client.rpc('set_avatar', { p_avatar: v }).then(rpcData); },
      uploadAvatar: function (blob) {
        return client.auth.getUser().then(function (r) {
          var uid = r.data && r.data.user && r.data.user.id; if (!uid) throw new Error('not_signed_in');
          return client.storage.from('avatars').upload(uid + '/avatar.jpg', blob, { upsert: true, contentType: 'image/jpeg', cacheControl: '60' });
        }).then(function (r) { if (r.error) throw r.error; return true; });
      },
      downloadAvatar: function () {
        return client.auth.getUser().then(function (r) {
          var uid = r.data && r.data.user && r.data.user.id; if (!uid) return null;
          return client.storage.from('avatars').download(uid + '/avatar.jpg').then(function (x) { return x.error ? null : x.data; });
        });
      },
      removeAvatarFile: function () {
        return client.auth.getUser().then(function (r) {
          var uid = r.data && r.data.user && r.data.user.id; if (!uid) return;
          return client.storage.from('avatars').remove([uid + '/avatar.jpg']);
        });
      },
      myNickname: function () { return client.rpc('my_nickname').then(function (r) { if (r.error) throw r.error; return r.data; }); },
      eventClaim: function (ev) {
        return client.rpc('event_claim', { p_event: ev }).then(function (r) { if (r.error) throw r.error; return r.data; });
      },
      eventStatus: function () {
        return client.rpc('event_status').then(function (r) { return r.error ? null : r.data; });
      },
      // ---------- 布兜兜甜品铺 ----------
      bakeryState: function () { return client.rpc('bakery_state').then(rpcData); },
      bakeryBake: function (slot, recipe) { return client.rpc('bakery_bake', { p_slot: slot, p_recipe: recipe }).then(rpcData); },
      bakeryCollect: function (slot) { return client.rpc('bakery_collect', { p_slot: slot }).then(rpcData); },
      bakeryNeighbors: function () { return client.rpc('bakery_neighbors').then(rpcData); },
      bakeryVisit: function (id) { return client.rpc('bakery_visit', { p_target: String(id) }).then(rpcData); },
      bakerySteal: function (id, slot) { return client.rpc('bakery_steal', { p_target: String(id), p_slot: slot }).then(rpcData); },
      bakeryHelp: function (id, slot) { return client.rpc('bakery_help', { p_target: String(id), p_slot: slot }).then(rpcData); },
      bakeryAddFriend: function (code) { return client.rpc('bakery_add_friend', { p_code: code }).then(rpcData); },
      bakeryRemoveFriend: function (id) { return client.rpc('bakery_remove_friend', { p_target: String(id) }).then(rpcData); },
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
      // ---- AI 聊天、来信、通知（需要 upgrade-05-chat.sql + Edge Function「chat」） ----
      chatStatus: function (code) { return client.rpc('chat_status', { p_code: normCode(code) }).then(rpcData); },
      chatTopup: function (code) { return client.rpc('chat_topup', { p_code: normCode(code) }).then(rpcData); },
      chatHistory: function (code) {
        return client.from('chat_messages').select('role, content, created_at').eq('code', normCode(code))
          .order('id', { ascending: false }).limit(40).then(function (r) { if (r.error) throw r.error; return (r.data || []).reverse(); });
      },
      chat: function (code, message, lang) {
        return client.functions.invoke('chat', { body: { code: normCode(code), message: message, lang: lang } }).then(function (r) {
          if (!r.error) return r.data && r.data.status ? r.data : { status: 'off' };
          var ctx = r.error.context;
          // 函数还没部署（404）之类：当作「还没开通」
          if (ctx && typeof ctx.json === 'function') {
            var code = ctx.status;
            return ctx.json().then(function (d) { return d && d.status ? d : { status: 'off', detail: 'http ' + code + ' ' + JSON.stringify(d).slice(0, 120) }; }, function () { return { status: 'error', detail: 'http ' + code }; });
          }
          return { status: 'error', detail: 'network: ' + String(r.error.message || r.error).slice(0, 120) };
        }, function (e) { return { status: 'error', detail: 'network: ' + String(e && e.message || e).slice(0, 120) }; });
      },
      chatMemory: function (code) {
        return client.from('chat_memory').select('memory, updated_at').eq('code', normCode(code)).maybeSingle()
          .then(function (r) { return r.error || !r.data ? '' : r.data.memory || ''; }, function () { return ''; });
      },
      forgetChat: function (code) { return client.rpc('forget_chat', { p_code: normCode(code) }).then(rpcData); },
      letters: function () {
        return client.from('letters').select('id, code, month, content, created_at, read_at').order('id', { ascending: false }).limit(24)
          .then(function (r) { return r.error ? [] : r.data || []; }, function () { return []; });
      },
      readLetter: function (id) { return client.rpc('read_letter', { p_id: id }).then(function () {}, function () {}); },
      setLang: function (l) { return client.rpc('set_lang', { p_lang: l }).then(function () {}, function () {}); },
      savePush: function (sub, lang) {
        var j = sub.toJSON();
        return client.rpc('save_push', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_lang: lang }).then(rpcData);
      },
      dropPush: function (endpoint) { return client.rpc('drop_push', { p_endpoint: endpoint }).then(function () {}, function () {}); },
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
    var BOTS = { merge: [['Lulu', 2140], ['小满', 1610], ['Félix', 1190], ['Noor', 760], ['Sam', 420]], stack: [['Lulu', 14], ['Félix', 11], ['小满', 9], ['Noor', 7], ['Sam', 5]], catch: [['Lulu', 620], ['小满', 480], ['Théo', 410], ['Ana', 300], ['Max', 180]] };
    function demoBoard(db, game) {
      var me = db.session, w = me && db.wallets && db.wallets[me];
      var mine = (db.gscores || []).filter(function (x) { return x.by === me && x.game === game; });
      var rows = (BOTS[game] || []).map(function (b) { return { name: b[0], score: b[1], me: false }; });
      if (mine.length) rows.push({ name: (w && w.nickname) || 'Moi', score: Math.max.apply(null, mine.map(function (x) { return x.score; })), me: true });
      rows.sort(function (a, b) { return b.score - a.score; });
      rows.forEach(function (r, i) { r.rank = i + 1; });
      return rows;
    }
    // ---------- 演示：甜品铺（规则和 upgrade-13-bakery.sql 一样；网址加 ?bakefast=1 时一分钟当一秒，方便测试） ----------
    var BK_SPEED = /[?&]bakefast=1/.test(location.search) ? 60 : 1;
    var BK_NPC = { 'npc:lulu': ['Lulu', 'piggy', 15], 'npc:xiaoman': ['小满', 'fox', 20], 'npc:theo': ['Théo', 'teddy', 30] };
    var BK_BOTS = { 'bot:noor': ['Noor', 'panda', 2, 15], 'bot:sam': ['Sam', 'duck', 1, 8], 'bot:ana': ['Ana', 'secret_sheep', 1, 25] };
    var BK_POOL = ['tart', 'macaron', 'pancake', 'brownie', 'lemon', 'moka', 'eclair', 'roll', 'mochi', 'muffin', 'flan', 'latte'];
    function bkHash(str) { var h = 0; for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0; return Math.abs(h); }
    function bkRecipe(id) { var R = window.BAKERY_RECIPES || {}; return R[id] || null; }
    function bkStealMax(p) { return Math.max(1, Math.floor(p * .3)); }
    function bk(db) {
      var me = db.session; db.bakery = db.bakery || {};
      var b = db.bakery[me] = db.bakery[me] || { slots: {}, log: [], days: {}, friends: [], touch: {}, code: ('D' + bkHash(me || 'x').toString(36)).slice(0, 6).toUpperCase() };
      var d = b.days[today()] = b.days[today()] || { pts: 0, steals: 0, helps: 0, npc: [] };
      return { b: b, d: d };
    }
    function bkOwned(db) {
      var me = db.session, o = {};
      Object.keys(db.cards || {}).forEach(function (k) { var c = db.cards[k]; if (c.by === me && (!c.state || c.state === 'active')) o[c.doll] = Math.max(o[c.doll] || 0, c.stars || 1); });
      return o;
    }
    function bkGuardOf(o) {
      var best = { doll: null, name: null, chance: 0 };
      Object.keys(o).forEach(function (d) { var st = Math.min(3, o[d]), ch = /^secret/.test(d) ? 15 + 10 * st : st === 3 ? 20 : st === 2 ? 15 : 8; if (ch > best.chance) best = { doll: d, name: null, chance: ch }; });
      return best;
    }
    function bkOvens(o) { var ids = Object.keys(o); return 2 + (ids.length >= 5 ? 1 : 0) + (ids.some(function (d) { return /^secret/.test(d); }) ? 1 : 0); }
    function bkEarn(db, n) { var x = bk(db); var got = Math.max(0, Math.min(n, 60 - x.d.pts)); x.d.pts += got; wallet(db).points += got; return got; }
    // 假邻居：每天按日期摆几盘，有的烤好了、有的还在烤
    function bkBot(db, id) {
      var info = BK_BOTS[id]; if (!info) return null;
      db.bakeryBots = db.bakeryBots || {};
      var key = id + '|' + today(), bot = db.bakeryBots[key];
      if (!bot) {
        var day0 = new Date(); day0.setHours(0, 0, 0, 0);
        bot = db.bakeryBots[key] = { slots: [0, 1, 2].map(function (s) {
          var r = BK_POOL[bkHash(key + s) % BK_POOL.length], rc = bkRecipe(r) || { pieces: 8, value: 10, minutes: 60 };
          var ready = s === 2 ? Date.now() + (20 + bkHash(key) % 40) * 60000 / BK_SPEED : Date.now() - 60000;
          return { slot: s, recipe: r, ready_at: new Date(ready).toISOString(), started_at: new Date(ready - rc.minutes * 60000).toISOString(), pieces: rc.pieces, value: rc.value, stolen: 0, helps: 0 };
        }) };
      }
      return bot;
    }
    function bkSlotsOut(slots, mine, b) {
      var now = Date.now();
      return slots.map(function (s) {
        var t = (mine && b.touch[mine + '|' + s.slot + '|' + s.started_at]) || {};
        return { slot: s.slot, recipe: s.recipe, started_at: s.started_at, ready_at: s.ready_at, ready: Date.parse(s.ready_at) <= now, pieces: s.pieces, value: s.value,
                 stolen: s.stolen, steal_max: bkStealMax(s.pieces), helps: s.helps, stole: !!t.steal, helped: !!t.help };
      });
    }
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
    function mineActive(db) { return Object.keys(db.cards).filter(function (k) { var c = card(db.cards[k]); return c.by === db.session && c.state === 'active'; }); }
    function isPatron(db) { return mineActive(db).some(function (k) { return /^secret/.test(db.cards[k].doll); }); }
    function hasPalace(db) { return mineActive(db).some(function (k) { var c = db.cards[k]; return /^secret/.test(c.doll) && c.stars >= 3; }); }
    function demoLang() { try { return localStorage.getItem('budoudou_lang') || 'zh'; } catch (e) { return 'zh'; } }
    function demoLine(doll, lang) {
      var P = (window.PERSONAS || {})[doll] || {}, s = P[lang] || P.en || {};
      var arr = [].concat(s.pokes || [], s.idle || []).filter(function (x) { return typeof x === 'string' && !/^[（(]/.test(x); });
      return arr[Math.floor(Math.random() * arr.length)] || '…';
    }
    function threeLines(doll, lang) {
      var out = []; for (var i = 0; i < 12 && out.length < 3; i++) { var l = demoLine(doll, lang); if (out.indexOf(l) < 0) out.push(l); }
      return out.join(' ');
    }
    // 演示模式：隐藏款 2★ 以上，每月自动来一封信（真实网站上是 AI 写的）
    function demoLetters(db) {
      var m = today().slice(0, 7); db.letters = db.letters || [];
      mineActive(db).forEach(function (k) {
        var c = db.cards[k]; if (!RULES.chatUnlimited(c.doll, c.stars)) return;
        if (db.letters.some(function (l) { return l.code === k && l.month === m; })) return;
        var lang = demoLang(), hi = { zh: '亲爱的主人：', en: 'Dear keeper,', fr: 'Cher gardien, chère gardienne,' }[lang] || 'Dear keeper,';
        var demo = { zh: '（演示：真实网站上，这封信由 AI 按它的性格来写。）', en: '(Demo: on the real site, this letter is written by AI in its own voice.)', fr: '(Démo : sur le vrai site, cette lettre est écrite par une IA, avec sa propre voix.)' }[lang];
        db.letters.unshift({ id: Date.now() + Math.floor(Math.random() * 1000), code: k, by: db.session, month: m, created_at: new Date().toISOString(), read_at: null,
          content: hi + '\n\n' + threeLines(c.doll, lang) + '\n\n' + demo });
      });
    }

    return {
      demo: true,
      getUser: function () { return Promise.resolve(user(load())); },
      onAuthChange: function (cb) { listeners.push(cb); },
      // 演示模式也走「先确认邮箱」的流程，只是不会真的发邮件
      signUp: function (email, password, redirectTo, nickname) {
        var db = load();
        email = String(email).trim().toLowerCase();
        if (db.users[email]) return fail('user_exists');
        if (String(password).length < 6) return fail('weak_password');
        db.users[email] = { pw: password, confirmed: false, nick: nickname || null };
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
      deleteAccount: function () {
        var db = load(), me = db.session, n = 0;
        if (!me) return fail('not_signed_in');
        Object.keys(db.cards).forEach(function (k) { if (db.cards[k].by === me) { delete db.cards[k]; n++; } });
        if (db.wallets) delete db.wallets[me];
        if (db.letters) db.letters = db.letters.filter(function (l) { return l.by !== me; });
        delete db.users[me]; db.session = null;
        save(db); emit(null);
        return Promise.resolve({ status: 'deleted', cards: n });
      },
      // 演示网店：不收钱，直接当作付款成功
      shopCatalog: function () { return Promise.resolve(null); },
      shopCheckout: function (body) {
        var db = load(); db.orders = db.orders || [];
        var sess = 'demo_' + Math.random().toString(36).slice(2, 10);
        db.orders.unshift({ session: sess, by: db.session || null, order_no: 'BDD-DEMO-' + (db.orders.length + 1), status: 'paid', shipping_id: body.shipping,
          items: (body.items || []).map(function (i) { return { id: i.id, qty: i.qty, name: i.id }; }), created_at: new Date().toISOString(), paid_at: new Date().toISOString() });
        save(db);
        return Promise.resolve({ status: 'demo', session: sess });
      },
      shopOrder: function (session) {
        var o = (load().orders || []).filter(function (x) { return x.session === session; })[0];
        return Promise.resolve(o || null);
      },
      myOrders: function () {
        var db = load();
        return Promise.resolve((db.orders || []).filter(function (x) { return db.session && x.by === db.session; }));
      },
      // 演示：分数、排行榜、事件都存在本机（排行榜里加几个假对手，看起来热闹一点）
      gameSubmit: function (game, score) {
        var db = load(), me = db.session; if (!me) return fail('not_signed_in');
        var max = game === 'stack' ? 200 : game === 'catch' ? 2000 : game === 'merge' ? 50000 : 0;
        if (!max) return Promise.resolve({ status: 'bad_game' });
        if (score < 0 || score > max) return Promise.resolve({ status: 'bad_score' });
        db.gscores = db.gscores || []; db.gdays = db.gdays || {};
        var day = today(), key = me + '|' + day, gd = db.gdays[key] = db.gdays[key] || { pts: 0, event: null };
        db.gscores.push({ by: me, game: game, score: score, day: day });
        var got = Math.max(0, Math.min(Math.min(Math.floor(score / (game === 'stack' ? 1 : game === 'merge' ? 100 : 10)), 10), 30 - gd.pts));
        gd.pts += got;
        var w = wallet(db); w.points += got; save(db);
        var mine = db.gscores.filter(function (x) { return x.by === me && x.game === game; }).map(function (x) { return x.score; });
        var best = Math.max.apply(null, mine);
        var board = demoBoard(db, game), rank = 1 + board.filter(function (x) { return !x.me && x.score > best; }).length;
        return Promise.resolve({ status: 'ok', gained: got, points: w.points, best: best, week_best: best, week_rank: rank, left_today: 30 - gd.pts });
      },
      gameBoard: function (game) {
        var db = load(), b = demoBoard(db, game);
        var me = b.filter(function (x) { return x.me; })[0] || null;
        return Promise.resolve({ top: b.slice(0, 20), me: me, nickname: (wallet(db) || {}).nickname || null });
      },
      setNickname: function (name) {
        var db = load(); if (!db.session) return fail('not_signed_in');
        name = String(name || '').replace(/\s+/g, ' ').trim();
        var chk = nicknameCheck(name); if (chk !== 'ok') return Promise.resolve({ status: chk });
        var taken = Object.keys(db.wallets || {}).some(function (k) { var w = db.wallets[k]; return k !== db.session && w.nickname && w.nickname.toLowerCase() === name.toLowerCase(); })
          || ['lulu', '小满', 'félix', 'noor', 'sam', 'théo', 'ana', 'max'].indexOf(name.toLowerCase()) > -1;
        if (taken) return Promise.resolve({ status: 'taken' });
        wallet(db).nickname = name; save(db); return Promise.resolve({ status: 'ok', nickname: name });
      },
      claimNickname: function (name) {
        var db = load(); if (!db.session) return fail('not_signed_in');
        var w = wallet(db); if (w.nickname) return Promise.resolve({ status: 'ok', nickname: w.nickname });
        name = name || (db.users[db.session] || {}).nick; if (!name) return Promise.resolve({ status: 'none' });
        var self = this, i = 1;
        function tryOne() { var n = i === 1 ? name : name.slice(0, 14) + ' ' + i; return self.setNickname(n).then(function (r) { if (r.status === 'taken' && ++i <= 9) return tryOne(); return r; }); }
        return tryOne();
      },
      setAvatar: function (v) {
        var db = load(); if (!db.session) return fail('not_signed_in');
        if (v && v !== 'upload') {
          var id = String(v).replace(/^doll:/, ''), mine = Object.keys(db.cards || {}).some(function (k) { return db.cards[k].by === db.session && db.cards[k].doll === id; });
          if (!mine) return Promise.resolve({ status: 'not_owned' });
        }
        wallet(db).avatar = v || null; save(db); return Promise.resolve({ status: 'ok', avatar: v || null });
      },
      uploadAvatar: function (blob) {
        return new Promise(function (res, rej) {
          var fr = new FileReader();
          fr.onload = function () { var db = load(); if (!db.session) return rej(new Error('not_signed_in')); wallet(db).avatar_img = fr.result; save(db); res(true); };
          fr.onerror = rej; fr.readAsDataURL(blob);
        });
      },
      downloadAvatar: function () {
        var db = load(), w = db.session && wallet(db);
        return w && w.avatar_img ? fetch(w.avatar_img).then(function (r) { return r.blob(); }) : Promise.resolve(null);
      },
      removeAvatarFile: function () { var db = load(); if (db.session) { delete wallet(db).avatar_img; save(db); } return Promise.resolve(); },
      myNickname: function () {
        var db = load(); if (!db.session) return Promise.resolve(null);
        var h = 0, e = db.session; for (var i = 0; i < e.length; i++) h = (h * 31 + e.charCodeAt(i)) | 0;
        return Promise.resolve({ nickname: wallet(db).nickname || null, avatar: wallet(db).avatar || null, fallback: 'Budoudou #' + ('000' + Math.abs(h).toString(16).toUpperCase()).slice(-4) });
      },
      eventClaim: function (ev) {
        var db = load(), me = db.session; if (!me) return fail('not_signed_in');
        db.gdays = db.gdays || {}; var key = me + '|' + today(), gd = db.gdays[key] = db.gdays[key] || { pts: 0, event: null };
        if (gd.event) return Promise.resolve({ status: 'already' });
        gd.event = ev; var w = wallet(db); w.points += 10; save(db);
        return Promise.resolve({ status: 'ok', gained: 10, points: w.points });
      },
      bakeryState: function () {
        var db = load(); if (!db.session) return ok({ status: 'not_signed_in' });
        var x = bk(db), o = bkOwned(db), b = x.b, now = Date.now();
        // 演示：烤好放了一会儿没收的，偶尔会被假邻居偷吃一块（让你看到「被偷」是什么样）
        Object.keys(b.slots).forEach(function (k) {
          var s = b.slots[k]; if (Date.parse(s.ready_at) > now - 90000 / BK_SPEED || s.stolen >= bkStealMax(s.pieces) || s.botTried) return;
          s.botTried = true;
          var who = ['Noor', 'Sam', 'Ana'][bkHash(s.started_at) % 3], g = bkGuardOf(o);
          if (Math.random() * 100 < g.chance) { b.log.unshift({ id: now, kind: 'caught', recipe: s.recipe, at: new Date().toISOString(), who: who }); bkEarn(db, 2); }
          else { s.stolen++; b.log.unshift({ id: now, kind: 'steal', recipe: s.recipe, at: new Date().toISOString(), who: who }); }
        });
        b.log = b.log.slice(0, 15); save(db);
        return ok({ status: 'ok', now: new Date().toISOString(), name: wallet(db).nickname || 'Moi', code: b.code, ovens: bkOvens(o), guard: bkGuardOf(o), owned: Object.keys(o),
          slots: Object.keys(b.slots).map(function (k) { return b.slots[k]; }).sort(function (p, q) { return p.slot - q.slot; }),
          day: { pts: x.d.pts, cap: 60, steals: x.d.steals, steal_max: 12, helps: x.d.helps, help_max: 10 }, log: b.log });
      },
      bakeryBake: function (slot, recipe) {
        var db = load(); if (!db.session) return ok({ status: 'not_signed_in' });
        var x = bk(db), o = bkOwned(db), r = bkRecipe(recipe);
        if (!(slot >= 0 && slot < bkOvens(o))) return ok({ status: 'no_oven' });
        if (!r) return ok({ status: 'bad_recipe' });
        if (r.doll && !o[r.doll]) return ok({ status: 'locked' });
        if (x.b.slots[slot]) return ok({ status: 'busy' });
        var now = Date.now(), ready = new Date(now + r.minutes * 60000 / BK_SPEED).toISOString();
        x.b.slots[slot] = { slot: slot, recipe: recipe, started_at: new Date(now).toISOString(), ready_at: ready, pieces: r.pieces, value: r.value, stolen: 0, helps: 0 };
        save(db); return ok({ status: 'ok', ready_at: ready });
      },
      bakeryCollect: function (slot) {
        var db = load(); if (!db.session) return ok({ status: 'not_signed_in' });
        var x = bk(db), s = x.b.slots[slot];
        if (!s) return ok({ status: 'empty' });
        if (Date.parse(s.ready_at) > Date.now()) return ok({ status: 'not_ready', ready_at: s.ready_at });
        var full = Math.round(s.value * (s.pieces - s.stolen) / s.pieces), got = bkEarn(db, full);
        delete x.b.slots[slot]; save(db);
        return ok({ status: 'ok', gained: got, full: full, stolen: s.stolen, recipe: s.recipe, points: wallet(db).points });
      },
      bakeryNeighbors: function () {
        var db = load(); if (!db.session) return ok({ status: 'not_signed_in' });
        var x = bk(db), now = Date.now();
        var list = Object.keys(BK_BOTS).map(function (id) {
          var bot = bkBot(db, id), out = bkSlotsOut(bot.slots, id, x.b);
          return { id: id, name: BK_BOTS[id][0], kind: x.b.friends.indexOf(id) > -1 ? 'friend' : 'random',
                   ready: out.filter(function (s) { return s.ready && !s.stole && s.stolen < s.steal_max; }).length,
                   baking: out.filter(function (s) { return !s.ready && !s.helped && s.helps < 3; }).length };
        }).sort(function (p, q) { return (p.kind === 'friend' ? 0 : 1) - (q.kind === 'friend' ? 0 : 1); });
        save(db);
        return ok({ status: 'ok', list: list, npcs: Object.keys(BK_NPC), npc_done: x.d.npc });
      },
      bakeryVisit: function (id) {
        var db = load(); if (!db.session) return ok({ status: 'not_signed_in' });
        var x = bk(db);
        if (BK_NPC[id]) {
          var n = BK_NPC[id];
          return ok({ status: 'ok', id: id, name: n[0], npc: true, guard: { doll: n[1], chance: n[2] }, done: x.d.npc.indexOf(id) > -1,
            slots: [0, 1, 2].map(function (s) { return { slot: s, recipe: BK_POOL[bkHash(id + today() + s) % BK_POOL.length], ready: true, stolen: 0, steal_max: 1 }; }) });
        }
        var bot = bkBot(db, id); if (!bot) return ok({ status: 'bad_target' });
        var info = BK_BOTS[id]; save(db);
        return ok({ status: 'ok', id: id, name: info[0], guard: { doll: info[1], name: null, chance: info[3] }, friend: x.b.friends.indexOf(id) > -1, now: new Date().toISOString(), slots: bkSlotsOut(bot.slots, id, x.b) });
      },
      bakerySteal: function (id, slot) {
        var db = load(); if (!db.session) return ok({ status: 'not_signed_in' });
        var x = bk(db);
        if (x.d.steals >= 12) return ok({ status: 'tired' });
        if (BK_NPC[id]) {
          if (x.d.npc.indexOf(id) > -1) return ok({ status: 'already' });
          var n = BK_NPC[id], rec = BK_POOL[bkHash(id + today() + (slot || 0)) % BK_POOL.length];
          x.d.steals++; x.d.npc.push(id);
          if (Math.random() * 100 < n[2]) { save(db); return ok({ status: 'caught', guard: { doll: n[1], chance: n[2] }, recipe: rec }); }
          var g2 = bkEarn(db, 2); save(db); return ok({ status: 'ok', gained: g2, recipe: rec });
        }
        var bot = bkBot(db, id); if (!bot) return ok({ status: 'bad_target' });
        var s = bot.slots[slot];
        if (!s || Date.parse(s.ready_at) > Date.now()) return ok({ status: 'not_ready' });
        if (s.stolen >= bkStealMax(s.pieces)) return ok({ status: 'empty' });
        var tk = id + '|' + s.slot + '|' + s.started_at, t = x.b.touch[tk] = x.b.touch[tk] || {};
        if (t.steal) return ok({ status: 'already' });
        t.steal = true; x.d.steals++;
        var info = BK_BOTS[id];
        if (Math.random() * 100 < info[3]) { save(db); return ok({ status: 'caught', guard: { doll: info[1], chance: info[3] }, recipe: s.recipe }); }
        s.stolen++; var got = bkEarn(db, Math.ceil(s.value / s.pieces)); save(db);
        return ok({ status: 'ok', gained: got, recipe: s.recipe });
      },
      bakeryHelp: function (id, slot) {
        var db = load(); if (!db.session) return ok({ status: 'not_signed_in' });
        var x = bk(db), bot = bkBot(db, id); if (!bot) return ok({ status: 'bad_target' });
        if (x.d.helps >= 10) return ok({ status: 'tired' });
        var s = bot.slots[slot], now = Date.now();
        if (!s || Date.parse(s.ready_at) <= now) return ok({ status: 'not_baking' });
        if (s.helps >= 3) return ok({ status: 'full' });
        var tk = id + '|' + s.slot + '|' + s.started_at, t = x.b.touch[tk] = x.b.touch[tk] || {};
        if (t.help) return ok({ status: 'already' });
        t.help = true; s.helps++; x.d.helps++;
        s.ready_at = new Date(now + (Date.parse(s.ready_at) - now) * .85).toISOString();
        var got = bkEarn(db, 2); save(db);
        return ok({ status: 'ok', gained: got, ready_at: s.ready_at });
      },
      bakeryAddFriend: function (code) {
        var db = load(); if (!db.session) return ok({ status: 'not_signed_in' });
        var x = bk(db), c = String(code || '').trim().toUpperCase();
        // 演示：输入 NOOR / SAM / ANA 就能加这几个假邻居为好友
        var id = { NOOR: 'bot:noor', SAM: 'bot:sam', ANA: 'bot:ana' }[c];
        if (c === x.b.code) return ok({ status: 'self' });
        if (!id) return ok({ status: 'not_found' });
        if (x.b.friends.indexOf(id) < 0) x.b.friends.push(id);
        save(db); return ok({ status: 'ok', id: id, name: BK_BOTS[id][0] });
      },
      bakeryRemoveFriend: function (id) {
        var db = load(); if (!db.session) return ok({ status: 'not_signed_in' });
        var x = bk(db); x.b.friends = x.b.friends.filter(function (f) { return f !== id; }); save(db); return ok({ status: 'ok' });
      },
      eventStatus: function () {
        var db = load(), me = db.session, gd = (db.gdays || {})[me + '|' + today()];
        return Promise.resolve({ day: today(), claimed: gd ? gd.event : null });
      },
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
        var bgs = w.bgs.slice(); if (hasPalace(db)) bgs.push('bg_palace');
        demoLetters(db); save(db);
        return ok({ status: 'ok', points: w.points, can_checkin: w.last_checkin !== today(), coupon_ok: w.last_coupon_month !== today().slice(0, 7), bgs: bgs,
          patron: isPatron(db), letters: (db.letters || []).filter(function (l) { return l.by === db.session && !l.read_at; }).length });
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
        var w = wallet(db); if (id && w.bgs.indexOf(id) < 0 && !(id === 'bg_palace' && hasPalace(db))) return ok({ status: 'not_owned' });
        var c = myActive(db, code); if (!c) return ok({ status: 'not_yours' });
        c.bg = id || null; save(db);
        return ok({ status: 'ok', bg: c.bg });
      },
      play: function (code) {
        var db = load(); if (!db.session) return ok({ status: 'not_signed_in' });
        var c = myActive(db, code); if (!c) return ok({ status: 'not_yours' });
        if (c.play_day !== today()) { c.play_day = today(); c.play_count = 0; }
        if (c.play_count >= RULES.playPerDay) return ok({ status: 'tired', love: c.love });
        var gain = !/^secret/.test(c.doll) && isPatron(db) ? RULES.patronGain : RULES.playLove;
        c.play_count++; c.love += gain; save(db);
        return ok({ status: 'ok', love: c.love, left: RULES.playPerDay - c.play_count, gained: gain });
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
      // ---- AI 聊天（演示版：用它自己的台词回答，额度规则和真实的一样） ----
      chatStatus: function (code) {
        var db = load(); if (!db.session) return ok({ status: 'not_signed_in' });
        var c = myActive(db, code); if (!c) return ok({ status: 'not_yours' });
        var lim = RULES.chatLimit(c.doll, c.stars); if (!lim) return ok({ status: 'locked' });
        var d = (db.chatDays || {})[normCode(code)]; if (!d || d.day !== today()) d = { n: 0, bonus: 0, topups: 0 };
        return ok({ status: 'ok', left: Math.max(0, lim + (d.bonus || 0) - d.n), unlimited: RULES.chatUnlimited(c.doll, c.stars), topups_left: RULES.chatTopup.perDay - (d.topups || 0) });
      },
      chatTopup: function (code) {
        var db = load(); if (!db.session) return ok({ status: 'not_signed_in' });
        var k = normCode(code), c = myActive(db, k); if (!c) return ok({ status: 'not_yours' });
        var lim = RULES.chatLimit(c.doll, c.stars); if (!lim) return ok({ status: 'locked' });
        db.chatDays = db.chatDays || {}; var d = db.chatDays[k];
        if (!d || d.day !== today()) d = db.chatDays[k] = { day: today(), n: 0 };
        d.bonus = d.bonus || 0; d.topups = d.topups || 0;
        var T = RULES.chatTopup, w = wallet(db);
        if (d.topups >= T.perDay) return ok({ status: 'max' });
        if (w.points < T.cost) return ok({ status: 'not_enough' });
        w.points -= T.cost; d.bonus += T.n; d.topups++; save(db);
        return ok({ status: 'ok', points: w.points, left: Math.max(0, lim + d.bonus - d.n), topups_left: T.perDay - d.topups });
      },
      chatHistory: function (code) { var db = load(); return ok(((db.chatLog || {})[normCode(code)] || []).slice(-40)); },
      chat: function (code, message, lang) {
        var db = load(); if (!db.session) return ok({ status: 'not_signed_in' });
        var k = normCode(code), c = myActive(db, k); if (!c) return ok({ status: 'not_yours' });
        var lim = RULES.chatLimit(c.doll, c.stars); if (!lim) return ok({ status: 'locked' });
        db.chatDays = db.chatDays || {}; var d = db.chatDays[k];
        if (!d || d.day !== today()) d = db.chatDays[k] = { day: today(), n: 0 };
        if (d.n >= lim + (d.bonus || 0)) return ok({ status: 'limit', left: 0 });
        d.n++;
        var reply = demoLine(c.doll, lang);
        db.chatLog = db.chatLog || {}; var log = db.chatLog[k] = db.chatLog[k] || [];
        log.push({ role: 'user', content: String(message).slice(0, 500) }, { role: 'assistant', content: reply });
        if (log.length > 80) log.splice(0, log.length - 80);
        save(db);
        var out = { status: 'ok', reply: reply, left: lim + (d.bonus || 0) - d.n, unlimited: RULES.chatUnlimited(c.doll, c.stars) };
        return new Promise(function (res) { setTimeout(function () { res(out); }, 700 + Math.random() * 600); });
      },
      // 演示版的「记忆」：记下主人说过的最后几句（真实网站上是 AI 整理的）
      chatMemory: function (code) {
        var db = load(), log = ((db.chatLog || {})[normCode(code)] || []).filter(function (m) { return m.role === 'user'; }).slice(-4);
        return ok(log.map(function (m) { return '- ' + m.content.slice(0, 60); }).join('\n'));
      },
      forgetChat: function (code) { var db = load(); if (db.chatLog) delete db.chatLog[normCode(code)]; save(db); return ok({ status: 'ok' }); },
      letters: function () {
        var db = load(); demoLetters(db); save(db);
        return ok((db.letters || []).filter(function (l) { return l.by === db.session; }).map(function (l) { return { id: l.id, code: l.code, month: l.month, content: l.content, created_at: l.created_at, read_at: l.read_at }; }));
      },
      readLetter: function (id) { var db = load(); (db.letters || []).forEach(function (l) { if (l.id === id && !l.read_at) l.read_at = new Date().toISOString(); }); save(db); return ok(); },
      setLang: function () { return ok(); },
      savePush: function () { return ok({ status: 'ok' }); },
      dropPush: function () { return ok(); },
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
      s.src = window.BDD_SUPABASE_JS || 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';   // App 里用打包好的本地文件
      s.onload = function () { resolve(supabaseBackend(cfg)); };
      s.onerror = function () { console.error('Supabase SDK failed to load, falling back to demo mode'); resolve(demoBackend(allIds)); };
      document.head.appendChild(s);
    });
  };
  window.normCode = normCode;
})();
