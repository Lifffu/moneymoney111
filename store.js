/* 布兜兜网店：商品、购物车、结账（Stripe）、付款完成、我的订单
 * 价格和库存以 Supabase 里的 shop_products / shop_pools 为准；后台还没装好时用下面的 DEFAULT，结账按钮会改成「联系我们下单」
 */
(function () {
  var B = window.BDD, CFG = window.SHOP_CONFIG || {};
  if (!B) return;
  var t = B.t, L = B.L, esc = B.esc, state = B.state;
  var CART_KEY = 'budoudou_cart', SHIP_KEY = 'budoudou_ship';
  function $(s, r) { return (r || document).querySelector(s); }

  var DEFAULT = {
    products: [
      { id: 'blind-box', name: { fr: 'Boîte surprise Budoudou', en: 'Budoudou blind box', zh: '布兜兜盲盒' },
        description: { fr: '1 marionnette en peluche au hasard parmi 17, dont 3 secrètes.', en: '1 random plush hand puppet out of 17, including 3 secrets.', zh: '17 只里随机 1 只，其中 3 只是隐藏款。' },
        price_cents: Math.round((CFG.blindBoxPrice || 19.99) * 100), compare_cents: CFG.originalPrice ? Math.round(CFG.originalPrice * 100) : null,
        units: 1, image: 'images/shop-blind-box.jpg', max_per_order: 10, in_stock: true },
      { id: 'box-6', name: { fr: 'Coffret de 6 boîtes surprises', en: 'Box of 6 blind boxes', zh: '6 只装盲盒（整盒）' },
        description: { fr: '6 boîtes dans leur présentoir.', en: '6 boxes in their display case.', zh: '6 盒装在展示盒里。' },
        price_cents: 10999, compare_cents: 11994, units: 6, image: 'images/shop-box-6.jpg', max_per_order: 5, in_stock: true }
    ],
    shipping: [
      { id: 'standard', name: { fr: 'Livraison au Canada', en: 'Shipping in Canada', zh: '寄到加拿大境内' }, amount_cents: 1200, free_over_cents: 7500, min_days: 3, max_days: 8, pickup: false },
      { id: 'pickup', name: { fr: 'Cueillette à Montréal', en: 'Pickup in Montréal', zh: '蒙特利尔自取' }, amount_cents: 0, free_over_cents: null, pickup: true }
    ]
  };

  var S = { catalog: null, live: false, loading: null, busy: false, paid: null, orders: null };

  function money(c) { return B.money(c / 100); }
  function cart() {
    try { var c = JSON.parse(localStorage.getItem(CART_KEY)); return Array.isArray(c) ? c.filter(function (x) { return x && x.id && x.qty > 0; }) : []; } catch (e) { return []; }
  }
  function saveCart(c) { try { localStorage.setItem(CART_KEY, JSON.stringify(c)); } catch (e) { /* ignore */ } renderBadge(); }
  function shipId() { try { return localStorage.getItem(SHIP_KEY) || 'standard'; } catch (e) { return 'standard'; } }
  function product(id) { return (S.catalog ? S.catalog.products : []).filter(function (p) { return p.id === id; })[0]; }
  function count() { return cart().reduce(function (n, x) { return n + x.qty; }, 0); }

  function load() {
    if (S.catalog) return Promise.resolve(S.catalog);
    if (S.loading) return S.loading;
    var api = state.api;
    S.loading = (api && api.shopCatalog ? api.shopCatalog() : Promise.resolve(null)).then(function (c) {
      S.live = !!(c && c.products && c.products.length) || !!(api && api.demo);
      S.catalog = (c && c.products && c.products.length) ? c : DEFAULT;
      return S.catalog;
    }, function () { S.catalog = DEFAULT; S.live = false; return DEFAULT; });
    return S.loading;
  }

  /* ---------- 页面 ---------- */
  function open(opts) {
    B.show('store');
    B.setActiveNav('buy');
    renderAll();
    load().then(function () { renderAll(); if (opts && opts.cart) scrollCart(); });
  }
  function scrollCart() { var c = $('#store-cart'); if (c) setTimeout(function () { c.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60); }

  function renderAll() { renderBanner(); renderGrid(); renderCart(); renderBadge(); }

  function renderBanner() {
    var box = $('#store-banner'); if (!box) return;
    var p = S.paid;
    if (!p) { box.hidden = true; return; }
    box.hidden = false;
    var pickup = p.shipping_id === 'pickup';
    box.innerHTML = '<b>' + esc(t('stThanks', { no: p.order_no || '' })) + '</b><p>' + esc(t(pickup ? 'stThanksPickup' : 'stThanksSub')) + '</p>';
  }

  function renderGrid() {
    var box = $('#store-grid'); if (!box) return;
    if (!S.catalog) { box.innerHTML = '<p class="store-loading">' + esc(t('stLoading')) + '</p>'; return; }
    box.innerHTML = S.catalog.products.map(function (p) {
      var old = p.compare_cents && p.compare_cents > p.price_cents ? '<s>' + esc(money(p.compare_cents)) + '</s>' : '';
      var badge = !p.in_stock ? '<span class="st-badge out">' + esc(t('stSoldOut')) + '</span>'
        : p.low_stock ? '<span class="st-badge">' + esc(t('stLow')) + '</span>' : '';
      return '<article class="st-card card">' +
        '<div class="st-img"><img src="' + esc(p.image || 'images/icon-512.png') + '" alt="" loading="lazy" onerror="this.src=\'images/icon-512.png\'">' + badge + '</div>' +
        '<div class="st-body"><h3>' + esc(L(p.name)) + '</h3>' +
        (p.units > 1 ? '<p class="st-units">' + esc(t('stUnits', { n: p.units })) + '</p>' : '') +
        '<p class="st-desc">' + esc(L(p.description)) + '</p>' +
        '<p class="st-price">' + old + '<b>' + esc(money(p.price_cents)) + '</b></p>' +
        '<button class="btn btn-buy" type="button" data-st-add="' + esc(p.id) + '"' + (p.in_stock ? '' : ' disabled') + '>' +
        esc(p.in_stock ? t('stAdd') : t('stSoldOut')) + '</button></div></article>';
    }).join('');
  }

  function totals(c, ship) {
    var sub = c.reduce(function (n, x) { var p = product(x.id); return n + (p ? p.price_cents * x.qty : 0); }, 0);
    var fee = ship ? (ship.free_over_cents != null && sub >= ship.free_over_cents ? 0 : ship.amount_cents) : 0;
    return { sub: sub, ship: fee, total: sub + fee };
  }

  function renderCart() {
    var box = $('#store-cart'); if (!box) return;
    var c = cart().filter(function (x) { return !S.catalog || product(x.id); });
    if (!c.length) { box.innerHTML = '<h3 class="card-title">' + esc(t('stCart')) + '</h3><p class="st-empty">' + esc(t('stEmpty')) + '</p>'; return; }
    var ships = S.catalog ? S.catalog.shipping : [];
    var sid = shipId(); if (!ships.some(function (s) { return s.id === sid; }) && ships[0]) sid = ships[0].id;
    var ship = ships.filter(function (s) { return s.id === sid; })[0];
    var tt = totals(c, ship);
    var lines = c.map(function (x) {
      var p = product(x.id) || { name: x.id, price_cents: 0, max_per_order: 10 };
      return '<li class="st-line"><span class="st-lname">' + esc(L(p.name)) + '</span>' +
        '<span class="st-qty"><button type="button" data-st-q="' + esc(x.id) + '" data-d="-1" aria-label="−">−</button><b>' + x.qty + '</b>' +
        '<button type="button" data-st-q="' + esc(x.id) + '" data-d="1" aria-label="+"' + (x.qty >= (p.max_per_order || 10) ? ' disabled' : '') + '>+</button></span>' +
        '<span class="st-lprice">' + esc(money(p.price_cents * x.qty)) + '</span></li>';
    }).join('');
    var opts = ships.map(function (s) {
      var fee = s.free_over_cents != null && tt.sub >= s.free_over_cents ? 0 : s.amount_cents;
      var days = s.min_days && s.max_days ? ' · ' + t('stDays', { min: s.min_days, max: s.max_days }) : '';
      return '<label class="st-ship"><input type="radio" name="st-ship" value="' + esc(s.id) + '"' + (s.id === sid ? ' checked' : '') + '>' +
        '<span>' + esc(L(s.name)) + '<small>' + esc(fee ? money(fee) : t('stFree')) + esc(days) + '</small></span></label>';
    }).join('');
    var nudge = ship && ship.free_over_cents != null && tt.sub < ship.free_over_cents
      ? '<p class="st-nudge">' + esc(t('stFreeOver', { amt: money(ship.free_over_cents - tt.sub) })) + '</p>' : '';
    box.innerHTML = '<h3 class="card-title">' + esc(t('stCart')) + '</h3><ul class="st-lines">' + lines + '</ul>' +
      '<div class="st-ships">' + opts + '</div>' + nudge +
      '<dl class="st-sum"><dt>' + esc(t('stSubtotal')) + '</dt><dd>' + esc(money(tt.sub)) + '</dd>' +
      '<dt>' + esc(t('stShipping')) + '</dt><dd>' + esc(tt.ship ? money(tt.ship) : t('stFree')) + '</dd>' +
      '<dt class="st-total">' + esc(t('stTotal')) + '</dt><dd class="st-total">' + esc(money(tt.total)) + '</dd></dl>' +
      '<button class="btn btn-primary st-pay" type="button" data-st-pay' + (S.busy ? ' disabled' : '') + '>' + esc(S.busy ? t('stPaying') : t('stCheckout')) + '</button>' +
      '<p class="st-msg" id="st-msg" aria-live="polite"></p>' +
      '<p class="st-secure">' + esc(state.api && state.api.demo ? t('stDemo') : t('stSecure')) + '</p>';
  }

  function renderBadge() {
    var n = count(), b = $('#cart-btn');
    if (!b) return;
    b.hidden = n === 0;
    $('#cart-count').textContent = n > 99 ? '99+' : String(n);
  }

  /* ---------- 操作 ---------- */
  function add(id) {
    var p = product(id); if (!p || !p.in_stock) return;
    var c = cart(), x = c.filter(function (y) { return y.id === id; })[0];
    if (x) x.qty = Math.min(x.qty + 1, p.max_per_order || 10); else c.push({ id: id, qty: 1 });
    saveCart(c); S.paid = null; renderAll(); B.toast(t('stAdded'));
  }
  function setQty(id, d) {
    var p = product(id), c = cart(), x = c.filter(function (y) { return y.id === id; })[0];
    if (!x) return;
    x.qty = Math.max(0, Math.min(x.qty + d, (p && p.max_per_order) || 10));
    saveCart(c.filter(function (y) { return y.qty > 0; })); renderCart();
  }
  function msg(s) { var m = $('#st-msg'); if (m) m.textContent = s || ''; }

  function checkout() {
    var c = cart(); if (!c.length || S.busy) return;
    if (!S.live || !state.api || !state.api.shopCheckout) { B.openBuy('box', true); return; }
    S.busy = true; renderCart();
    state.api.shopCheckout({ items: c.map(function (x) { return { id: x.id, qty: x.qty }; }), shipping: shipId(), lang: state.lang }).then(function (r) {
      if (r && r.status === 'ok' && r.url) { location.href = r.url; return; }
      if (r && r.status === 'demo') { location.href = location.pathname + '?paid=' + r.session + '#shop'; return; }
      S.busy = false; renderCart();
      if (r && r.status === 'off') { B.openBuy('box', true); return; }
      if (r && r.status === 'out_of_stock') { S.catalog = null; S.loading = null; load().then(renderAll); msg(t('stOut')); return; }
      var why = r && (r.detail || r.message || r.msg || r.error || r.code || r.status);
      msg(t('stErr') + (why ? ' (' + (typeof why === 'string' ? why : JSON.stringify(why)) + ')' : ''));
    }, function (e) { S.busy = false; renderCart(); msg(t('stErr') + (e && e.message ? ' (' + e.message + ')' : '')); });
  }

  // 从 Stripe 付完款回来：?paid=cs_...
  function handlePaid(session) {
    saveCart([]);
    S.paid = { order_no: '' };
    open();
    if (state.api && state.api.shopOrder) state.api.shopOrder(session).then(function (o) { if (o) { S.paid = o; renderBanner(); } }, function () { /* ignore */ });
  }

  /* ---------- 我的订单（「我的」页面里） ---------- */
  function loadOrders(sel) {
    var box = $(sel || '#pf-orders'); if (!box) return;
    if (!state.user || !state.api || !state.api.myOrders) { box.innerHTML = ''; return; }
    state.api.myOrders().then(function (list) {
      S.orders = list || [];
      if (!S.orders.length) { box.innerHTML = '<p class="pf-muted">' + esc(t('stOrdersEmpty')) + '</p><button class="btn btn-buy mini" type="button" data-st-shop>' + esc(t('navBuy')) + '</button>'; return; }
      box.innerHTML = '<ul class="st-orders">' + S.orders.map(function (o) {
        var items = (o.items || []).map(function (i) { return i.qty + ' × ' + i.name; }).join(', ');
        var when = o.paid_at || o.created_at; try { when = new Date(when).toLocaleDateString(); } catch (e) { /* ignore */ }
        return '<li><b>' + esc(o.order_no) + '</b> <span class="st-status st-' + esc(o.status) + '">' + esc(t('stStatus_' + o.status) || o.status) + '</span>' +
          '<small>' + esc(when) + ' · ' + esc(items) + (o.total_cents != null ? ' · ' + esc(money(o.total_cents)) : '') + '</small>' +
          (o.tracking ? '<small>' + esc(t('stTrack')) + ' : <a href="https://www.canadapost-postescanada.ca/track-reperage/fr#/search?searchFor=' + encodeURIComponent(o.tracking) + '" rel="noopener">' + esc(o.tracking) + '</a></small>' : '') +
          '</li>';
      }).join('') + '</ul>';
    }, function () { box.innerHTML = ''; });
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-st-add]'); if (a) { add(a.getAttribute('data-st-add')); return; }
    var q = e.target.closest('[data-st-q]'); if (q) { setQty(q.getAttribute('data-st-q'), Number(q.getAttribute('data-d'))); return; }
    if (e.target.closest('[data-st-pay]')) { checkout(); return; }
    if (e.target.closest('#cart-btn')) { open({ cart: true }); }
    if (e.target.closest('[data-st-shop]')) { open(); }
  });
  document.addEventListener('change', function (e) {
    if (e.target && e.target.name === 'st-ship') { try { localStorage.setItem(SHIP_KEY, e.target.value); } catch (err) { /* ignore */ } renderCart(); }
  });

  window.Store = { open: open, handlePaid: handlePaid, loadOrders: loadOrders, render: renderAll, badge: renderBadge, _s: S };
  renderBadge();
})();
