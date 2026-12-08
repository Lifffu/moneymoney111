(function () {
  'use strict';

  var CFG = window.SHOP_CONFIG || {};
  var DOLLS = window.DOLLS;
  var QUESTIONS = window.QUESTIONS;
  var DIMS = window.DIMENSIONS;
  var I18N = window.I18N;
  var STORAGE_KEY = 'budoudou_last_result';
  var LANG_KEY = 'budoudou_lang';
  var LANGS = ['fr', 'en', 'zh'];
  var LOCALES = { fr: 'fr-CA', en: 'en-CA', zh: 'zh-CN' };

  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  var SECRETS = window.SECRETS || {};
  // 桌面版（布兜兜客户端）：磨砂玻璃外壳 + 和桌宠互通
  var DESK = window.budoudouDesktop || null;
  if (DESK) {
    var hc = document.documentElement.classList;
    hc.add('bdd-app', 'bdd-' + (DESK.os || 'win')); if (DESK.glass) hc.add('bdd-glass');
    // 液态玻璃：导航栏、弹窗背后的东西经过「透镜」轻微弯曲（theme.css 里 backdrop-filter: url(#bdd-liquid)）
    var lq = document.createElement('div');
    lq.innerHTML = '<div class="bdd-drag"></div><svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="bdd-liquid" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">' +
      '<feTurbulence type="fractalNoise" baseFrequency="0.006 0.011" numOctaves="2" seed="11" result="n"/><feGaussianBlur in="n" stdDeviation="2.5" result="nb"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="nb" scale="26" xChannelSelector="R" yChannelSelector="G"/></filter></svg>';
    while (lq.firstChild) document.body.appendChild(lq.firstChild);
    if (location.hash === '#download') { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ignore */ } }
  }
  var PENDING_KEY = 'budoudou_pending_code';
  // 所有可收集的小崽（常规 + 隐藏）
  var ALL = {};
  Object.keys(DOLLS).forEach(function (id) { ALL[id] = DOLLS[id]; });
  Object.keys(SECRETS).forEach(function (id) { ALL[id] = SECRETS[id]; });

  var state = {
    lang: 'fr', page: 'home', index: 0, answers: [], currentDoll: null, scores: null,
    api: null, tap: null, lastVec: null, user: null, authMode: 'signin', owned: {}, stats: {}, confirmEmail: null, resendLeft: 0
  };

  /* ---------------- 语言 ---------------- */
  function detectLang() {
    if (DESK && LANGS.indexOf(DESK.lang) > -1) return DESK.lang;   // 电脑版：和桌宠同一种语言
    var m = /[?&]lang=(fr|en|zh)/.exec(location.search);
    if (m) return m[1];
    try { var saved = localStorage.getItem(LANG_KEY); if (LANGS.indexOf(saved) > -1) return saved; } catch (e) { /* ignore */ }
    if (LANGS.indexOf(CFG.defaultLang) > -1) return CFG.defaultLang;
    var nav = (navigator.languages && navigator.languages[0]) || navigator.language || 'fr';
    nav = nav.toLowerCase();
    if (nav.indexOf('zh') === 0) return 'zh';
    if (nav.indexOf('en') === 0) return 'en';
    return 'fr'; // 魁北克默认法语
  }

  // 取某个多语言字段：{zh, en, fr} 或者普通字符串
  function L(v) {
    if (v == null) return '';
    if (typeof v === 'object' && !Array.isArray(v)) return v[state.lang] != null ? v[state.lang] : (v.en || v.zh || '');
    return v;
  }
  function t(key, vars) {
    var s = I18N[state.lang][key];
    if (s == null) s = I18N.en[key];
    if (typeof s === 'string' && vars) {
      s = s.replace(/\{(\w+)\}/g, function (_, k) { return vars[k] != null ? vars[k] : ''; });
    }
    return s;
  }
  function brand() { return L(CFG.brandName) || 'Budoudou'; }

  function money(n) {
    try {
      return new Intl.NumberFormat(LOCALES[state.lang], { style: 'currency', currency: CFG.currency || 'CAD' }).format(n);
    } catch (e) { return 'CA$' + Number(n).toFixed(2); }
  }
  function onSale() { return CFG.originalPrice && CFG.blindBoxPrice && CFG.originalPrice > CFG.blindBoxPrice; }
  function priceHtml() {
    if (!CFG.blindBoxPrice) return '';
    var old = onSale() ? '<s class="price-old">' + money(CFG.originalPrice) + '</s>' : '';
    return old + '<span class="price-now">' + money(CFG.blindBoxPrice) + '</span>';
  }

  function setLang(lang, fromDesk) {
    if (DESK && !fromDesk && lang !== state.lang && DESK.setLang) try { DESK.setLang(lang); } catch (e) { /* ignore */ }   // 网站里换语言：桌宠也跟着换
    state.lang = lang;
    try { localStorage.setItem(LANG_KEY, lang); } catch (e) { /* ignore */ }
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang + '-CA';
    $$('.lang-btn').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-lang') === lang); });
    applyStatic();
    if (state.page === 'quiz') renderQuestion(true);
    if (state.page === 'result' && state.currentDoll) renderResult(state.currentDoll, state.scores, true);
    if (state.page === 'collection') renderCollection();
    if (window.Store) window.Store.render();
    if (state.page === 'legal' && state.legal) openLegal(state.legal, true);
    renderTapTexts();
    if (state.user && state.api && state.api.setLang) state.api.setLang(lang);
    if (typeof renderNick === 'function') renderNick();
    if (state.page === 'profile' && typeof renderProfile === 'function') renderProfile();
    if (state.page === 'download' && window.Download) window.Download.render();
    // 用 JS 画出来的块也要跟着换语言（比如首页「把布兜兜装进手机」）
    if (typeof renderHomeApp === 'function') renderHomeApp();
    if (typeof renderBrawlPromo === 'function') renderBrawlPromo();
    if (typeof renderAppCard === 'function') renderAppCard();
  }

  // 刷新所有固定文字
  function applyStatic() {
    var b = brand();
    document.title = t('docTitle', { brand: b });
    $$('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    $$('.brand-name').forEach(function (el) { el.textContent = b; });
    $('#hero-title').innerHTML = esc(t('heroLine1')) + '<br><span class="brand-name">' + esc(b) + '</span>' + esc(t('heroLine2'));
    $('#gallery-title').textContent = t('galleryTitle', { n: Object.keys(DOLLS).length });
    var mq = t('marquee').map(function (x) { return '<span>' + esc(x) + '</span><i>✦</i>'; }).join('');
    $('#marquee-track').innerHTML = mq + mq + mq;
    $('#btn-back').setAttribute('aria-label', t('back'));
    $$('.price').forEach(function (el) { el.innerHTML = priceHtml(); el.hidden = !CFG.blindBoxPrice; });
    $('#buy-save').hidden = !onSale();
    if (onSale()) $('#buy-save').textContent = t('save', { amt: money(CFG.originalPrice - CFG.blindBoxPrice) });
    $('#buy-note').textContent = L(CFG.blindBoxNote);
    $('#loading-text').textContent = t('loading')[0];
    $('#share-download').setAttribute('download', b + '.png');
    renderGallery();
    renderSecretGallery();
    renderAuthTexts();
    if (state.api) renderConfirm();
  }

  /* ---------------- 通用 ---------------- */
  function setActiveNav(to) {
    $$('.nav-link').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-nav') === to); });
  }
  function show(page) {
    state.page = page;
    setActiveNav({ home: 'home', quiz: 'quiz', result: 'quiz', loading: 'quiz', collection: 'collection', play: 'play', store: 'buy', profile: 'profile', download: 'download' }[page]);
    if (page !== 'play' && window.Playground) window.Playground.stop();
    $$('.page').forEach(function (p) { p.classList.remove('active'); });
    $('#page-' + page).classList.add('active');
    window.scrollTo(0, 0);
  }

  function toast(msg) {
    var el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove('show'); }, 1800);
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function copyText(text) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); toast(t('copied')); } catch (e) { toast(t('copyFail')); }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { toast(t('copied')); }, fallback);
    } else {
      fallback();
    }
  }

  function dollImg(d, cls) {
    return '<div class="doll-img ' + (cls || '') + '" style="--doll-bg:' + d.color + '"><img src="' + d.img + '" alt="' + esc(L(d.name)) + '" loading="lazy"></div>';
  }

  /* ---------------- 首页 ---------------- */
  function renderGallery() {
    $('#gallery').innerHTML = Object.keys(DOLLS).map(function (id) {
      var d = DOLLS[id];
      return '<div class="g-item">' + dollImg(d) + '<b>' + esc(L(d.name)) + '</b><small>' + esc(L(d.title)) + '</small></div>';
    }).join('');
  }

  function initHome() {
    var ids = Object.keys(DOLLS);
    var heroIds = ['duck', 'dog', 'bunny'];
    $('#hero-stack').innerHTML = heroIds.map(function (id) { return dollImg(DOLLS[id], 'hero-card'); }).join('');
    setInterval(function () {
      var cards = $$('#hero-stack .doll-img');
      var slot = Math.floor(Math.random() * cards.length);
      var d = DOLLS[ids[Math.floor(Math.random() * ids.length)]];
      cards[slot].style.setProperty('--doll-bg', d.color);
      var img = cards[slot].querySelector('img');
      img.src = d.img;
      img.alt = L(d.name);
    }, 2200);
    if (loadLast()) $('#btn-last').hidden = false;
  }

  /* ---------------- 答题 ---------------- */
  function startQuiz() {
    state.index = 0;
    state.answers = [];
    show('quiz');
    renderQuestion();
  }

  function renderQuestion(noAnim) {
    var i = state.index;
    var q = QUESTIONS[i];
    var total = QUESTIONS.length;
    $('#progress-bar').style.width = (i / total * 100) + '%';
    $('#progress-text').textContent = (i + 1) + '/' + total;
    $('#quiz-num').textContent = 'Q' + (i + 1);
    $('#quiz-q').textContent = L(q.q);
    $('#btn-back').disabled = i === 0;
    $('#quiz-prev').textContent = '← ' + t('back');
    $('#quiz-prev').style.visibility = i === 0 ? 'hidden' : 'visible';
    updateQuizNext();

    // 选项顺序交替，避免规律。A 在上（电脑上在左），B 在下（右）
    var aFirst = i % 2 === 0;
    var top = aFirst ? q.a : q.b, bottom = aFirst ? q.b : q.a;
    // 已选的档位 → 第几个圆点（0 = 完全是 A … 4 = 完全是 B）
    var sel = state.answers[i];
    var selK = sel == null ? -1 : 2 - (aFirst ? sel : -sel);
    var caps = t('likCaps');
    $('#quiz-options').innerHTML =
      '<button class="opt lik-opt' + (selK === 0 ? ' selected' : '') + '" data-k="0"><span class="opt-key">A</span><span>' + esc(L(top)) + '</span></button>' +
      '<div class="lik"><div class="lik-dots">' + [0, 1, 2, 3, 4].map(function (k) {
        return '<button class="dot d' + k + (selK === k ? ' selected' : '') + '" data-k="' + k + '" aria-label="' + esc(caps[k]) + '"></button>';
      }).join('') + '</div><div class="lik-caps"><span>' + esc(caps[0]) + '</span><span>' + esc(caps[2]) + '</span><span>' + esc(caps[4]) + '</span></div></div>' +
      '<button class="opt lik-opt' + (selK === 4 ? ' selected' : '') + '" data-k="4"><span class="opt-key">B</span><span>' + esc(L(bottom)) + '</span></button>';

    var ids = Object.keys(DOLLS);
    $('#quiz-peek').innerHTML = dollImg(DOLLS[ids[i % ids.length]], 'peek');

    if (!noAnim) {
      var card = $('#quiz-card');
      card.classList.remove('swap');
      void card.offsetWidth;
      card.classList.add('swap');
    }
  }

  var answering = false;
  // k = 第几档（0 完全是 A … 4 完全是 B）。存成「偏向 q.a 多少」：+2 … -2
  // 已经答过的题（退回来看的时候）显示「下一题」；最后一题答完显示「看结果」，不自动跳
  function updateQuizNext() {
    var i = state.index, last = i === QUESTIONS.length - 1, nb = $('#quiz-next');
    nb.hidden = state.answers[i] == null;
    nb.textContent = last ? t('seeResult') : t('next') + ' →';
  }
  function quizNext() {
    if (state.answers[state.index] == null) return;
    if (state.index < QUESTIONS.length - 1) { state.index++; renderQuestion(); }
    else { $('#progress-bar').style.width = '100%'; finish(); }
  }
  function answer(k) {
    if (answering) return;
    answering = true;
    $$('#quiz-options .selected').forEach(function (b) { b.classList.remove('selected'); });
    $$('#quiz-options [data-k="' + k + '"]').forEach(function (b) { b.classList.add('selected'); });
    var towardTop = 2 - k;
    state.answers[state.index] = state.index % 2 === 0 ? towardTop : -towardTop;
    if (state.index === QUESTIONS.length - 1) {
      // 最后一题：不自动出结果，让人还能改
      answering = false;
      $('#progress-bar').style.width = '100%';
      updateQuizNext();
      return;
    }
    setTimeout(function () {
      answering = false;
      state.index++;
      renderQuestion();
    }, 260);
  }

  // 算出用户在每个维度上的位置（-1 ~ 1），再找 profile 最接近的小崽
  // 每题 5 档：完全是 A 给 A 那边 2 分，比较像 A 给 1 分，都有点 0 分……
  function computeResult(answers) {
    var count = {}, perDim = {};
    DIMS.forEach(function (d) { count[d.left] = 0; count[d.right] = 0; perDim[d.left] = 0; });
    var dimOf = {};
    DIMS.forEach(function (d) { dimOf[d.left] = d.left; dimOf[d.right] = d.left; });
    answers.forEach(function (sv, i) {
      var q = QUESTIONS[i];
      perDim[dimOf[q.a.v]]++;
      if (sv > 0) count[q.a.v] += sv;
      if (sv < 0) count[q.b.v] += -sv;
    });
    // 除以「这个维度最多能拿几分」，所以选「都有点」会让位置靠近中间
    var vec = DIMS.map(function (d) {
      var max = 2 * (perDim[d.left] || 1);
      return (count[d.left] - count[d.right]) / max;
    });
    state.lastVec = vec;
    // 每个维度先定边（偏 A 还是偏 B），再找最接近的小崽。
    // 打平时：看哪边被选的题数多；还平，就看这个维度里第一道不是「都有点」的题。
    var side = DIMS.map(function (d, di) {
      if (vec[di] > 0) return 1;
      if (vec[di] < 0) return -1;
      var pos = 0, neg = 0, first = 0;
      answers.forEach(function (sv, i) {
        if (dimOf[QUESTIONS[i].a.v] !== d.left || !sv) return;
        var toLeft = QUESTIONS[i].a.v === d.left ? sv : -sv;
        if (toLeft > 0) pos++; else neg++;
        if (!first) first = toLeft > 0 ? 1 : -1;
      });
      return pos > neg ? 1 : neg > pos ? -1 : (first || 1);
    });
    var best = null, bestDist = Infinity;
    Object.keys(DOLLS).forEach(function (id) {
      var p = DOLLS[id].profile;
      var dist = 0;
      for (var i = 0; i < side.length; i++) dist += (side[i] - p[i]) * (side[i] - p[i]);
      if (dist < bestDist) { bestDist = dist; best = id; }
    });
    return { doll: best, count: count };
  }

  function finish() {
    var r = computeResult(state.answers);
    saveLast(r);
    show('loading');
    var k = 0;
    $('#loading-text').textContent = t('loading')[0];
    var timer = setInterval(function () {
      var texts = t('loading');
      k = (k + 1) % texts.length;
      $('#loading-text').textContent = texts[k];
    }, 700);
    setTimeout(function () {
      clearInterval(timer);
      renderResult(r.doll, r.count);
    }, 2100);
  }

  /* ---------------- 结果 ---------------- */
  function renderResult(id, count, keepScroll) {
    var d = DOLLS[id];
    state.currentDoll = id;
    state.scores = count;
    var name = L(d.name);

    document.documentElement.style.setProperty('--accent', d.color);
    $('#result-img').src = d.img;
    $('#result-img').alt = name;
    $('#result-type').textContent = L(d.title);
    $('#result-name').textContent = name;
    $('#result-tagline').textContent = L(d.tagline);
    $('#result-keywords').innerHTML = L(d.keywords).map(function (k) { return '<span class="tag">#' + esc(k) + '</span>'; }).join('');
    $('#result-desc').textContent = L(d.desc);
    $('#result-pros').innerHTML = L(d.pros).map(function (k) { return '<li>' + esc(k) + '</li>'; }).join('');
    $('#result-cons').innerHTML = L(d.cons).map(function (k) { return '<li>' + esc(k) + '</li>'; }).join('');
    $('#sticky-img').src = d.img;
    $('#sticky-text').innerHTML = t('sticky', { name: esc(name) });
    $('#btn-buy-doll').hidden = !(CFG.dollUrls && CFG.dollUrls[id]);
    $('#btn-buy-doll').textContent = t('buyDoll', { name: name });

    $('#result-dims').innerHTML = DIMS.map(function (dm, idx) {
      // 预览模式没有答题数据时，用小崽自己的 profile 展示
      var l = count ? count[dm.left] : 1 + d.profile[idx];
      var r = count ? count[dm.right] : 1 - d.profile[idx];
      var pl = (l + r) ? Math.round(l / (l + r) * 100) : 50;
      // 正好 50% 时，跟着结果小崽那一边（和计算结果的打平规则一致）
      var leftWin = pl > 50 || (pl === 50 && d.profile[idx] >= 0);
      var pct = leftWin ? pl : 100 - pl;
      var fill = leftWin ? 'left:0;width:' + pct + '%' : 'right:0;width:' + pct + '%';
      return '<div class="dim"><div class="dim-labels">' +
        '<span class="' + (leftWin ? 'on' : '') + '">' + esc(L(dm.leftName)) + (leftWin ? ' ' + pct + '%' : '') + '</span>' +
        '<span class="dim-name">' + esc(L(dm.name)) + '</span>' +
        '<span class="' + (!leftWin ? 'on' : '') + '">' + (!leftWin ? pct + '% ' : '') + esc(L(dm.rightName)) + '</span>' +
        '</div><div class="dim-bar"><div class="dim-fill" style="' + fill + '"></div></div></div>';
    }).join('');

    // 反馈：只在真正答完题的结果上出现（预览 ?doll= 不显示）
    var fbKey = count ? id + ':' + JSON.stringify(count) : null;
    $('#fb').hidden = !count;
    var sent = fbKey && state.fbSent === fbKey;
    $('#fb-btns').hidden = !!sent;
    $('#fb-thanks').hidden = !sent;
    state.fbKey = fbKey;

    var p = DOLLS[d.partner];
    $('#result-partner').innerHTML = dollImg(p, 'partner-img') +
      '<div><h3>' + esc(t('partner', { name: L(p.name) })) + '</h3>' +
      '<p>' + t('partnerText', { title: esc(L(p.title)), me: esc(name), p: esc(L(p.name)) }) + '</p></div>';

    if (keepScroll) return;
    show('result');
  }

  function saveLast(r) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(r)); } catch (e) { /* ignore */ }
  }
  function loadLast() {
    try {
      var r = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return r && DOLLS[r.doll] ? r : null;
    } catch (e) { return null; }
  }

  /* ---------------- 购买 ---------------- */
  function copyRow(title, value) {
    return '<div class="buy-row"><b>' + esc(title) + '</b><div class="copy-line"><code>' + esc(value) +
      '</code><button class="btn btn-primary" data-copy="' + esc(value) + '">' + esc(t('copy')) + '</button></div></div>';
  }

  // legacy = true：不进网店，直接显示「怎么联系我们下单」（网店还没开通在线付款时用）
  function openBuy(kind, legacy) {
    if (kind !== 'doll' && !legacy && window.Store) { window.Store.open(); return; }
    var id = state.currentDoll;
    var dollUrl = id && CFG.dollUrls ? CFG.dollUrls[id] : '';
    var url = kind === 'doll' ? dollUrl : CFG.blindBoxUrl;
    var hasOther = CFG.instagram || CFG.email || CFG.wechatId || CFG.qrcodeImage;

    // 只有网店链接：直接跳（用 location.href，App 内置浏览器不会拦）
    if (url && !hasOther) {
      location.href = url;
      return;
    }

    var html = legacy ? '<p class="modal-tip">' + esc(t('stOff')) + '</p>' : '';
    if (kind !== 'doll' && CFG.blindBoxPrice) html += '<p class="modal-price">' + priceHtml() + '</p>';
    var channels = '';
    if (url) {
      channels += '<div class="buy-row"><b>' + esc(t('shopLink')) + '</b><a class="btn btn-buy" href="' + esc(url) + '" rel="noopener">' + esc(t('shopLinkBtn')) + '</a></div>';
    }
    if (CFG.instagram) {
      var ig = String(CFG.instagram).replace(/^@/, '');
      channels += '<div class="buy-row"><b>' + esc(t('igTitle')) + '</b><a class="btn btn-buy" href="https://ig.me/m/' + encodeURIComponent(ig) + '" rel="noopener">' + esc(t('igBtn')) + ' @' + esc(ig) + '</a></div>';
    }
    if (CFG.email) channels += copyRow(t('emailTitle'), CFG.email);
    if (CFG.wechatId) channels += copyRow(t('wechatTitle'), CFG.wechatId);
    if (CFG.qrcodeImage) {
      channels += '<div class="buy-row" style="text-align:center"><b>' + esc(t('qrTitle')) + '</b><img class="buy-qr" src="' + esc(CFG.qrcodeImage) + '" alt="QR"></div>';
    }
    if (!channels) {
      html += '<p class="buy-empty">' + esc(t('empty')) + '</p><p class="modal-tip">' + esc(t('emptyOwner')) + '</p>';
    } else {
      html += channels;
      if (L(CFG.orderTip)) html += '<p class="modal-tip">' + esc(L(CFG.orderTip)) + '</p>';
    }

    $('#buy-title').textContent = kind === 'doll' && id ? t('buyTitleDoll', { name: L(DOLLS[id].name) }) : t('buyBox');
    $('#buy-body').innerHTML = html;
    $('#modal-buy').hidden = false;
  }

  /* ---------------- 分享卡片 ---------------- */
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // 中文按字换行；英法文按单词换行
  function wrapText(ctx, text, x, y, maxW, lh, maxLines) {
    var cjk = /[㐀-鿿]/.test(text);
    var tokens = cjk ? text.split('') : text.split(/(\s+)/);
    var lines = [], line = '';
    var noStart = '，。！？、；：”）…,.!?;:';
    tokens.forEach(function (tk) {
      var test = line + tk;
      if (ctx.measureText(test).width > maxW && line.trim() && noStart.indexOf(tk) === -1) {
        lines.push(line.trim());
        line = tk.trim() ? tk : '';
      } else {
        line = test;
      }
    });
    if (line.trim()) lines.push(line.trim());
    if (maxLines && lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      lines[maxLines - 1] = lines[maxLines - 1].replace(/.$/, '') + '…';
    }
    lines.forEach(function (l, i) { ctx.fillText(l, x, y + i * lh); });
  }

  function fitFont(ctx, text, weight, size, maxW, font) {
    ctx.font = weight + ' ' + size + 'px ' + font;
    while (size > 18 && ctx.measureText(text).width > maxW) {
      size -= 2;
      ctx.font = weight + ' ' + size + 'px ' + font;
    }
  }

  function makeShareCard() {
    var d = DOLLS[state.currentDoll];
    var b = brand();
    var W = 750, H = 1200;
    var c = document.createElement('canvas');
    c.width = W; c.height = H;
    var ctx = c.getContext('2d');
    var font = '"PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans CJK SC","Helvetica Neue",Arial,sans-serif';

    var img = new Image();
    img.onload = function () {
      // 背景：格子布
      ctx.fillStyle = '#fdf6ea';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(247,215,116,.22)';
      for (var gx = 0; gx < W; gx += 40) ctx.fillRect(gx, 0, 20, H);
      for (var gy = 0; gy < H; gy += 40) ctx.fillRect(0, gy, W, 20);

      // 卡片
      ctx.fillStyle = '#fff';
      roundRect(ctx, 40, 40, W - 80, H - 80, 40);
      ctx.fill();
      var grd = ctx.createLinearGradient(0, 40, 0, 600);
      grd.addColorStop(0, d.color);
      grd.addColorStop(1, '#ffffff');
      ctx.fillStyle = grd;
      roundRect(ctx, 40, 40, W - 80, 560, 40);
      ctx.fill();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#4a3b32';
      ctx.font = '600 30px ' + font;
      ctx.fillText(t('cardPre'), W / 2, 110);

      // 小崽（透明抠图 + 阴影）
      ctx.save();
      ctx.shadowColor = 'rgba(80,50,30,.25)';
      ctx.shadowBlur = 30;
      ctx.shadowOffsetY = 14;
      ctx.drawImage(img, W / 2 - 220, 130, 440, 440);
      ctx.restore();

      // 称号
      var title = L(d.title);
      fitFont(ctx, title, '800', 30, W - 200, font);
      var pillW = ctx.measureText(title).width + 64;
      ctx.fillStyle = '#4a3b32';
      roundRect(ctx, W / 2 - pillW / 2, 570, pillW, 56, 28);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillText(title, W / 2, 609);

      ctx.fillStyle = '#4a3b32';
      fitFont(ctx, L(d.name), '900', 70, W - 160, font);
      ctx.fillText(L(d.name), W / 2, 720);
      ctx.fillStyle = '#ec7c86';
      fitFont(ctx, L(d.tagline), '600', 30, W - 160, font);
      ctx.fillText(L(d.tagline), W / 2, 790);

      // 关键词
      ctx.font = '24px ' + font;
      var tags = L(d.keywords).map(function (k) { return '#' + k; });
      var widths = tags.map(function (tg) { return ctx.measureText(tg).width + 32; });
      var totalW = widths.reduce(function (a, x) { return a + x; }, 0) + (tags.length - 1) * 12;
      if (totalW > W - 120) { tags = tags.slice(0, 3); widths = widths.slice(0, 3); totalW = widths.reduce(function (a, x) { return a + x; }, 0) + 24; }
      var tx = W / 2 - totalW / 2;
      tags.forEach(function (tg, i) {
        ctx.fillStyle = '#fdf0e6';
        roundRect(ctx, tx, 846, widths[i], 44, 22);
        ctx.fill();
        ctx.fillStyle = '#4a3b32';
        ctx.fillText(tg, tx + widths[i] / 2, 877);
        tx += widths[i] + 12;
      });

      // 描述
      ctx.textAlign = 'left';
      ctx.fillStyle = '#5c4b40';
      ctx.font = '25px ' + font;
      wrapText(ctx, L(d.desc), 90, 950, W - 180, 40, 3);

      // 底部
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ec7c86';
      ctx.font = '700 28px ' + font;
      ctx.fillText(t('cardCta', { brand: b }), W / 2, 1100);
      ctx.fillStyle = '#b3a291';
      ctx.font = '20px ' + font;
      ctx.fillText(location.host ? location.host + location.pathname : b, W / 2, 1136);

      try {
        var url = c.toDataURL('image/png');
        $('#share-img').src = url;
        $('#share-download').href = url;
        $('#modal-share').hidden = false;
      } catch (e) {
        toast(t('shareFail'));
      }
    };
    img.onerror = function () { toast(t('imgFail')); };
    img.src = d.img;
  }


  /* ---------------- 隐藏款 ---------------- */
  function secretTierLabel(sec) { return sec.tier === 'big' ? t('secretBig') : t('secretSmall'); }
  function secretMeta(id) {
    var parts = [];
    if (CFG.showOdds && CFG.secretOdds && CFG.secretOdds[id]) parts.push(t('odds', { o: CFG.secretOdds[id] }));
    if (state.stats[id]) parts.push(t('unlockedBy', { n: state.stats[id] }));
    return parts.join(' · ');
  }
  // 还没解锁：黑色剪影 + 问号
  function lockedSecretTile(id) {
    var sec = SECRETS[id];
    return '<div class="g-item secret-item ' + (sec.tier === 'big' ? 'is-big' : '') + '" data-secret="' + id + '">' +
      '<div class="doll-img silhouette"><img src="' + sec.img + '" alt="?" loading="lazy"><span class="q">?</span></div>' +
      '<b>' + esc(secretTierLabel(sec)) + '</b><small>' + esc(secretMeta(id)) + '</small></div>';
  }
  function renderSecretGallery() {
    $('#secret-gallery').innerHTML = Object.keys(SECRETS).map(lockedSecretTile).join('');
  }

  /* ---------------- 账户 ---------------- */
  function renderAuthTexts() {
    var up = state.authMode === 'signup';
    $('#auth-email').placeholder = t('email');
    $('#auth-password').placeholder = t('password');
    $('#auth-password').autocomplete = up ? 'new-password' : 'current-password';
    $('#auth-submit').textContent = up ? t('signUp') : t('signIn');
    $('#auth-toggle').textContent = up ? t('toSignIn') : t('toSignUp');
    $('#auth-forgot').hidden = up;
    $('#auth-nick').hidden = !up; $('#auth-nick').required = up; $('#auth-nick').placeholder = t('nickPh');
    $('#auth-nick-hint').hidden = !up; $('#auth-nick-hint').textContent = t('nickHint');
    $('#forgot-email').placeholder = t('email');
    $('#reset-pw').placeholder = t('newPw');
    $('#reset-pw2').placeholder = t('newPw2');
    $('#code-input').placeholder = t('codePh');
  }
  function authMsg(text, ok) {
    var el = $('#auth-msg');
    el.hidden = !text;
    el.textContent = text || '';
    el.classList.toggle('ok', !!ok);
  }
  function errText(err) {
    var c = (err && (err.code || err.message || '')).toString().toLowerCase();
    if (c.indexOf('exist') > -1 || c.indexOf('already registered') > -1) return t('userExists');
    if (c.indexOf('weak') > -1 || c.indexOf('password should') > -1) return t('weakPassword');
    if (c.indexOf('not_confirmed') > -1 || c.indexOf('not confirmed') > -1) return t('notConfirmed');
    if (c.indexOf('sending') > -1 && c.indexOf('email') > -1) return t('emailSendFail');
    if (c.indexOf('rate limit') > -1 || c.indexOf('security purposes') > -1) return t('forgotWait');
    if (c.indexOf('invalid') > -1 || c.indexOf('credential') > -1) return t('authError');
    // 不认识的错误：把原文也带上，方便排查
    var raw = err && (err.message || err.code);
    return t('netError') + (raw ? '（' + String(raw).slice(0, 120) + '）' : '');
  }
  // 确认邮件里的链接：回到网站，并带上待激活的卡号（在别的手机/浏览器打开也能激活）
  // 网站自己的地址；在 App 里用正式网址（App 内部地址 capacitor://localhost 别人打不开）
  // ---------- 布兜兜大作战宣传区：轮播截图（跟着语言换）、Windows 按钮（商店上线后跳商店） ----------
  var bpIdx = 0, bpTimer = null;
  function renderBrawlPromo() {
    var img = $('#bp-shot'); if (!img) return;
    var lg = state.lang === 'en' || state.lang === 'fr' ? state.lang : 'zh', n = 5;
    var show = function (i) {
      bpIdx = (i + n) % n;
      img.classList.remove('in'); void img.offsetWidth;
      img.src = 'images/brawl/' + lg + '_' + (bpIdx + 1) + '.webp'; img.classList.add('in');
      $('#bp-cap').textContent = t('bpS' + (bpIdx + 1));
      $$('#bp-dots button').forEach(function (d, k) { d.classList.toggle('on', k === bpIdx); });
    };
    $('#bp-dots').innerHTML = [0, 1, 2, 3, 4].map(function (k) { return '<button type="button" aria-label="' + (k + 1) + '"></button>'; }).join('');
    $$('#bp-dots button').forEach(function (d, k) { d.onclick = function () { show(k); clearInterval(bpTimer); bpTimer = setInterval(function () { show(bpIdx + 1); }, 4500); }; });
    show(bpIdx);
    clearInterval(bpTimer); bpTimer = setInterval(function () { show(bpIdx + 1); }, 4500);
    // Windows：Microsoft Store 上线后直接去商店（不会被“智能应用控制”拦）；之前先去下载页
    var w = $('#bp-win'), D = CFG.downloads || {};
    if (w) {
      if (D.winStore && D.winStoreLive) { w.href = D.winStore; w.target = '_blank'; w.rel = 'noopener'; w.onclick = null; }
      else { w.href = '#download'; w.onclick = function (e) { e.preventDefault(); if (window.Download) window.Download.open(); }; }
    }
    if (window.BDD_NATIVE) { w && (w.hidden = true); var g = $('.bp-ctas .ghost'); if (g) g.hidden = true; var nt = $('.bp-note'); if (nt) nt.hidden = true; }
  }
  function siteBase() { return window.BDD_NATIVE ? (CFG.siteUrl || 'https://budoudou.ca/') : location.origin + location.pathname; }
  function confirmRedirect() {
    var pending = getPending();
    return siteBase() + (pending ? '?c=' + pending : '');
  }
  function submitAuth(e) {
    e.preventDefault();
    var email = $('#auth-email').value.trim();
    var pw = $('#auth-password').value;
    var btn = $('#auth-submit');
    btn.disabled = true;
    authMsg('');
    var nick = '';
    if (state.authMode === 'signup') {
      nick = $('#auth-nick').value.replace(/\s+/g, ' ').trim();
      var chk = window.BDD_NICK_CHECK ? window.BDD_NICK_CHECK(nick) : 'ok';
      if (chk !== 'ok') { authMsg(t('nickErr_' + chk)); btn.disabled = false; $('#auth-nick').focus(); return; }
      try { localStorage.setItem(NICK_PENDING, nick); } catch (err) { /* ignore */ }
    }
    var p = state.authMode === 'signup' ? state.api.signUp(email, pw, confirmRedirect(), nick) : state.api.signIn(email, pw);
    p.then(function (r) {
      if (r && r.needConfirm) showConfirm(email, true);
    }, function (err) {
      if (err && err.code === 'email_not_confirmed') { showConfirm(email, false); authMsg(''); return; }
      authMsg(errText(err));
    }).then(function () { btn.disabled = false; });
  }

  /* ---- 注册后的「去邮箱确认」 ---- */
  var resendTimer = null;
  function showConfirm(email, justSent) {
    state.confirmEmail = email;
    $('#auth-card').hidden = true;
    $('#confirm-card').hidden = false;
    renderConfirm();
    if (justSent) startResendCooldown(60);
  }
  function hideConfirm() {
    state.confirmEmail = null;
    $('#confirm-card').hidden = true;
  }
  function renderConfirm() {
    if (!state.confirmEmail) return;
    $('#confirm-text').textContent = t(getPending() ? 'confirmTextCard' : 'confirmText', { email: state.confirmEmail });
    $('#btn-demo-confirm').hidden = !state.api.demo;
    renderResendBtn();
  }
  function renderResendBtn() {
    var b = $('#btn-resend');
    b.disabled = state.resendLeft > 0;
    b.textContent = state.resendLeft > 0 ? t('resendIn', { s: state.resendLeft }) : t('resend');
  }
  function startResendCooldown(sec) {
    state.resendLeft = sec;
    clearInterval(resendTimer);
    renderResendBtn();
    resendTimer = setInterval(function () {
      state.resendLeft--;
      renderResendBtn();
      if (state.resendLeft <= 0) clearInterval(resendTimer);
    }, 1000);
  }
  /* ============================================================
   *  个人资料：头像、名字、统计、外观（主题 / 语言 / 声音 / 少动画）、通知、账号
   *  没登录时，登录 / 注册表单直接搬到这一页
   * ============================================================ */
  var THEMES = [
    { id: '', c: ['#ffd84d', '#ff7aa2', '#73c2ff'] },          // 糖果（默认）
    { id: 'strawberry', c: ['#ffb3c8', '#ff6f9a', '#ffd6e2'] },
    { id: 'matcha', c: ['#b8e0a0', '#f0a7b5', '#9fd8c8'] },
    { id: 'blueberry', c: ['#a9c8ff', '#9d88f0', '#cfe0ff'] },
    { id: 'caramel', c: ['#f2c28b', '#e8a07a', '#f7dcc0'] },
    // 隐藏款主题：拆到这只隐藏款才解锁
    { id: 'scloud', c: ['#ffffff', '#d9ccff', '#a48cf0'], secret: 'secret_sheep' },
    { id: 'stiramisu', c: ['#f3e6cf', '#a87652', '#4b2e1f'], secret: 'secret_cat' },
    { id: 'srose', c: ['#ffd0dc', '#ec4f7c', '#f6d27a'], secret: 'secret_bunny' }
  ];
  // 每套主题飘的小东西：数量、方向（fall 往下飘 / up 往上浮）、大小、速度（秒）
  var THEME_FX = {
    strawberry: { n: 7, dir: 'fall', size: [14, 20], dur: [14, 22] },
    matcha: { n: 8, dir: 'fall', size: [16, 22], dur: [12, 20] },
    blueberry: { n: 7, dir: 'fall', size: [10, 14], dur: [13, 20] },
    caramel: { n: 6, dir: 'fall', size: [18, 24], dur: [15, 24] },
    scloud: { n: 6, dir: 'up', size: [36, 62], dur: [22, 34] },
    stiramisu: { n: 10, dir: 'fall', size: [8, 12], dur: [10, 18] },
    srose: { n: 12, dir: 'fall', size: [14, 20], dur: [9, 16] }
  };
  function themeFx(id) {
    var old = document.getElementById('theme-fx'); if (old) old.parentNode.removeChild(old);
    var oldM = document.getElementById('lux-mascot'); if (oldM) oldM.parentNode.removeChild(oldM);
    var cfg = THEME_FX[id]; if (!cfg) return;
    var box = document.createElement('div'); box.id = 'theme-fx'; box.className = 't-' + id; box.setAttribute('aria-hidden', 'true');
    function r(lo, hi) { return lo + Math.random() * (hi - lo); }
    for (var i = 0; i < cfg.n; i++) {
      var el = document.createElement('i'), sz = r(cfg.size[0], cfg.size[1]);
      if (cfg.dir === 'up') el.className = 'up';
      el.style.cssText = 'left:' + r(2, 96).toFixed(1) + '%;width:' + sz.toFixed(0) + 'px;height:' + sz.toFixed(0) + 'px;animation-duration:' + r(cfg.dur[0], cfg.dur[1]).toFixed(1) + 's;animation-delay:-' + r(0, cfg.dur[1]).toFixed(1) + 's;--sway:' + r(-60, 60).toFixed(0) + 'px;--rot:' + r(-360, 360).toFixed(0) + 'deg';
      box.appendChild(el);
    }
    var sec = THEMES.filter(function (x) { return x.id === id && x.secret; })[0];
    if (sec) {   // 隐藏款主题：再加一层闪闪的金粉，角落里站着它本人
      for (var k = 0; k < 18; k++) { var tw = document.createElement('b'); tw.className = 'tw'; tw.style.cssText = 'left:' + r(1, 99).toFixed(1) + '%;top:' + r(2, 98).toFixed(1) + '%;animation-delay:-' + r(0, 4).toFixed(2) + 's;animation-duration:' + r(2.6, 4.6).toFixed(2) + 's;--s:' + r(.5, 1.2).toFixed(2); box.appendChild(tw); }
      var m = document.createElement('div'); m.id = 'lux-mascot'; m.className = 'lm-' + id;
      m.innerHTML = '<span class="lm-halo"></span><img src="images/cutouts-realistic/' + sec.secret + '.webp" alt=""><span class="lm-plate">' + esc(t('pfTheme_' + id)) + '</span>';
      document.body.appendChild(m);
    }
    document.body.appendChild(box);
    var lm = document.getElementById('lux-mascot');
    if (lm) lm.addEventListener('click', function () { lm.classList.remove('hop'); void lm.offsetWidth; lm.classList.add('hop'); });
  }
  function themeOk(th) { if (!th.secret) return true; var dex = state.dex || state.owned || {}; return !!dex[th.secret]; }
  // 拆过隐藏款才能用它的主题：登录后检查一次，用着但没资格就换回默认
  function checkTheme() {
    var cur = document.documentElement.getAttribute('data-theme') || '';
    var th = THEMES.filter(function (x) { return x.id === cur; })[0];
    if (th && th.secret && state.user && state.dex && !themeOk(th)) applyTheme('');
  }
  var AVATAR_KEY = 'bdd_avatar';
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* ignore */ } }
  // 头像：服务器上的设置优先（换手机也在）；'upload' = 自己的照片，'doll:x' = 选的布兜兜，没设 = 自动
  function avatarId() {
    var a = state.avatar && state.avatar.indexOf('doll:') === 0 ? state.avatar.slice(5) : (state.avatar ? null : lsGet(AVATAR_KEY));
    return a && (DOLLS[a] || SECRETS[a]) ? a : null;
  }
  function loadAvatarPhoto() {
    if (state.avatar !== 'upload' || !state.api.downloadAvatar) return;
    state.api.downloadAvatar().then(function (blob) {
      if (!blob) return;
      if (state.avatarUrl) URL.revokeObjectURL(state.avatarUrl);
      state.avatarUrl = URL.createObjectURL(blob); renderHeadAvatar(); if (state.page === 'profile') renderProfile();
    }, function () { /* ignore */ });
  }
  function saveAvatar(v) {
    var prev = state.avatar; state.avatar = v;
    if (v && v.indexOf('doll:') === 0) lsSet(AVATAR_KEY, v.slice(5)); else lsSet(AVATAR_KEY, null);
    renderHeadAvatar(); if (state.page === 'profile') renderProfile();
    if (!state.api.setAvatar) return Promise.resolve();
    return state.api.setAvatar(v).then(function (r) { if (!r || r.status !== 'ok') { state.avatar = prev; renderHeadAvatar(); } }, function () { /* 没跑 upgrade-16：只记在这台设备 */ });
  }
  // 默认头像：手画的布兜兜小脸（还没收集到任何一只的时候用）
  var AVA_DEFAULT = '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="17" cy="17" r="9" fill="#f6d9b8" stroke="#7a4b2a" stroke-width="2.5"/><circle cx="47" cy="17" r="9" fill="#f6d9b8" stroke="#7a4b2a" stroke-width="2.5"/>' +
    '<circle cx="17" cy="17" r="4" fill="#ffc2d4"/><circle cx="47" cy="17" r="4" fill="#ffc2d4"/><ellipse cx="32" cy="36" rx="22" ry="20" fill="#f6d9b8" stroke="#7a4b2a" stroke-width="2.5"/>' +
    '<ellipse cx="32" cy="42" rx="9" ry="6.5" fill="#fff4e6"/><circle cx="24" cy="33" r="2.6" fill="#3b2a20"/><circle cx="40" cy="33" r="2.6" fill="#3b2a20"/><circle cx="25" cy="32" r=".9" fill="#fff"/><circle cx="41" cy="32" r=".9" fill="#fff"/>' +
    '<ellipse cx="32" cy="39.5" rx="2.6" ry="1.9" fill="#3b2a20"/><path d="M29 43.5q3 2.4 6 0" fill="none" stroke="#3b2a20" stroke-width="1.8" stroke-linecap="round"/><ellipse cx="19" cy="40" rx="3.6" ry="2.2" fill="#ffb3c6" opacity=".7"/><ellipse cx="45" cy="40" rx="3.6" ry="2.2" fill="#ffb3c6" opacity=".7"/></svg>';
  function firstOwned() {
    var dex = state.owned || {}, ids = Object.keys(SECRETS).concat(Object.keys(DOLLS));
    for (var i = 0; i < ids.length; i++) if (dex[ids[i]]) return ids[i];
    return null;
  }
  function avatarImg(cls) {
    if (state.avatar === 'upload' && state.avatarUrl) return '<img class="' + cls + ' pf-photo" src="' + state.avatarUrl + '" alt="">';
    var a = avatarId() || firstOwned();
    if (a) return '<img class="' + cls + '" src="images/cutouts-realistic/' + a + '.webp" alt="">';
    return '<span class="' + cls + ' pf-def">' + AVA_DEFAULT + '</span>';
  }
  function renderHeadAvatar() {
    var b = $('#pf-head'); if (!b) return;
    b.hidden = !state.user;
    if (state.user) b.innerHTML = avatarImg('pf-head-img');
  }
  function applyTheme(id, byUser) {
    if (id) document.documentElement.setAttribute('data-theme', id); else document.documentElement.removeAttribute('data-theme');
    var th = THEMES.filter(function (x) { return x.id === (id || ''); })[0];
    document.documentElement.classList.toggle('lux', !!(th && th.secret));
    lsSet('bdd_theme', id || 'candy');
    themeFx(id || '');
    if (byUser && th && th.secret) luxIntro(th);
  }
  // 换上隐藏款主题的那一刻：像拆开礼盒一样，金粉 + 它本人出场 + 主题名
  function luxIntro(th) {
    if (document.documentElement.classList.contains('calm')) return;
    var old = $('#lux-intro'); if (old) old.remove();
    var o = document.createElement('div'); o.id = 'lux-intro'; o.className = 'li-' + th.id; o.setAttribute('aria-hidden', 'true');
    var dust = ''; for (var i = 0; i < 36; i++) dust += '<i style="--a:' + (i * 10) + 'deg;--d:' + (120 + Math.random() * 220).toFixed(0) + 'px;--s:' + (.5 + Math.random()).toFixed(2) + ';animation-delay:' + (Math.random() * .25).toFixed(2) + 's"></i>';
    o.innerHTML = '<div class="li-ring"></div><div class="li-dust">' + dust + '</div><img src="images/cutouts-realistic/' + th.secret + '.webp" alt=""><b>' + esc(t('pfTheme_' + th.id)) + '</b><small>' + esc(t('luxUnlocked')) + '</small>';
    document.body.appendChild(o);
    setTimeout(function () { o.classList.add('out'); }, 2300);
    setTimeout(function () { o.remove(); }, 2900);
    o.addEventListener('click', function () { o.remove(); });
  }
  function mountAuth(where) {
    var slot = $(where === 'profile' ? '#pf-auth-slot' : '#col-auth-slot'); if (!slot) return;
    var before = where === 'profile' ? $('#pf-after') : slot.nextSibling;
    ['#auth-card', '#forgot-card', '#confirm-card'].forEach(function (s) { var el = $(s); if (el && el.parentNode !== slot.parentNode) slot.parentNode.insertBefore(el, before); });
  }
  function openProfile() {
    show('profile'); setActiveNav('profile');
    renderProfile();
    if (state.user) Promise.all([loadOwned(), loadGame()]).then(function () { if (state.page === 'profile') renderProfile(); }, function () { /* ignore */ });
  }
  function pfStat(n, label, cls) { return '<div class="pf-stat ' + (cls || '') + '"><b>' + n + '</b><small>' + esc(label) + '</small></div>'; }
  function renderProfile() {
    var body = $('#pf-body'); if (!body) return;
    if (!state.user) {
      mountAuth('profile');
      body.innerHTML = '<div class="pf-guest card"><div class="pf-guest-art">' +
        ['dog', 'fox', 'secret_sheep'].map(function (d) { return '<img src="images/cutouts-realistic/' + d + '.webp" alt="">'; }).join('') + '</div>' +
        '<h1>' + esc(t('pfGuestTitle')) + '</h1><p>' + esc(t('pfGuestText')) + '</p></div>';
      $('#demo-banner').hidden = !state.api.demo;
      $('#auth-card').hidden = !!state.confirmEmail || !!state.forgot;
      $('#forgot-card').hidden = !state.forgot;
      $('#auth-pending').hidden = !getPending();
      renderAuthTexts();
      $('#pf-after').innerHTML = appearanceHTML();
      return;
    }
    mountAuth('collection');
    $('#pf-after').innerHTML = '';
    var dex = state.dex || state.owned || {}, total = Object.keys(DOLLS).length + Object.keys(SECRETS).length;
    var have = Object.keys(dex).length, secrets = Object.keys(dex).filter(function (d) { return SECRETS[d]; }).length;
    var pts = state.game ? state.game.points : '–', best = Number(lsGet('bdd_best_merge')) || 0;
    var since = state.user.created_at ? new Date(state.user.created_at).toLocaleDateString(state.lang === 'zh' ? 'zh-CN' : state.lang === 'en' ? 'en-CA' : 'fr-CA', { year: 'numeric', month: 'long', day: 'numeric' }) : '';
    var html = '<div class="pf-hero card">' +
      '<button class="pf-ava" type="button" data-pf="avatar" aria-label="' + esc(t('pfAvatar')) + '">' + avatarImg('pf-ava-img') + '<i>✎</i></button>' +
      '<div class="pf-who"><div class="nick-slot" id="pf-nick"></div>' +
      '<p class="pf-mail">' + esc(state.user.email || '') + (since ? ' · ' + esc(t('pfSince', { d: since })) : '') + '</p>' +
      '<p class="pf-code" id="pf-code" hidden></p></div></div>' +
      '<div class="pf-stats">' + pfStat(have + '<i>/' + total + '</i>', t('pfCollected')) + pfStat(secrets, t('pfSecrets'), 'sec') + pfStat(pts, t('pfPoints')) + pfStat(best || '–', t('pfBestMerge')) + '</div>' +
      '<div class="pf-links">' +
        '<button type="button" data-pf="go-collection"><span>📖</span>' + esc(t('navCollection')) + '</button>' +
        '<button type="button" data-pf="go-bakery"><span>🧁</span>' + esc(t('navBakery')) + '</button>' +
        '<button type="button" data-pf="go-games"><span>🎮</span>' + esc(t('navGames')) + '</button>' +
        '<button type="button" data-pf="go-play"><span>🌳</span>' + esc(t('navPlay')) + '</button>' +
      '</div>' +
      appearanceHTML() +
      '<section class="pf-sec card"><h3>📦 ' + esc(t('pfOrders')) + '</h3><div id="pf-orders"><p class="pf-muted">…</p></div></section>' +
      '<section class="pf-sec card"><h3>🔔 ' + esc(t('pfNotif')) + '</h3><div id="pf-notif"><p class="pf-muted">…</p></div></section>' +
      '<section class="pf-sec card"><h3>👤 ' + esc(t('pfAccount')) + '</h3><div class="pf-rows">' +
        '<button type="button" class="pf-row" data-pf="password"><span>🔑 ' + esc(t('pfPassword')) + '</span><i>›</i></button>' +
        '<button type="button" class="pf-row" data-pf="privacy"><span>🔒 ' + esc(t('lgPrivacy')) + '</span><i>›</i></button>' +
        '<button type="button" class="pf-row" data-pf="terms"><span>📄 ' + esc(t('lgTerms')) + '</span><i>›</i></button>' +
        '<a class="pf-row" href="mailto:' + esc(CFG.email || 'contact@budoudou.ca') + '"><span>✉️ ' + esc(t('pfContact')) + '</span><i>›</i></a>' +
        '<button type="button" class="pf-row" data-pf="signout"><span>🚪 ' + esc(t('signOut')) + '</span><i>›</i></button>' +
        '<button type="button" class="pf-row danger" data-pf="delete"><span>🗑️ ' + esc(t('delAcct')) + '</span><i>›</i></button>' +
      '</div></section>';
    body.innerHTML = html;
    renderNick();
    renderPfNotif();
    whenStore(function (S) { S.loadOrders('#pf-orders'); });
    if (state.api.bakeryState) state.api.bakeryState().then(function (s) {
      var el = $('#pf-code'); if (!el || !s || s.status !== 'ok') return;
      el.innerHTML = esc(t('pfFriendCode')) + ' <b>' + esc(s.code) + '</b> <button class="link-btn" type="button" data-pf="copycode" data-code="' + esc(s.code) + '">' + esc(t('pfCopy')) + '</button>';
      el.hidden = false;
    }, function () { /* 甜品铺没开：不显示好友码 */ });
  }
  function themeBtn(th) {
    var cur = document.documentElement.getAttribute('data-theme') || '', ok = themeOk(th);
    var name = !ok && th.secret ? '???' : t('pfTheme_' + (th.id || 'candy'));
    return '<button type="button" class="pf-theme' + (th.id === cur ? ' on' : '') + (th.secret ? ' sec' : '') + (ok ? '' : ' lock') + '" ' + (ok ? 'data-pf="theme" data-theme="' + th.id + '"' : 'data-pf="themelock" data-secret="' + th.secret + '"') + '>' +
      (th.secret ? '<img class="pf-tface" src="images/cutouts-realistic/' + th.secret + '.webp" alt="">' : '') +
      '<span class="pf-sw">' + th.c.map(function (c) { return '<i style="background:' + c + '"></i>'; }).join('') + '</span><b>' + esc(name) + '</b>' +
      (th.secret && !ok ? '<small>' + esc(t('pfThemeLock')) + '</small>' : '') + '</button>';
  }
  function appearanceHTML() {
    var cur = document.documentElement.getAttribute('data-theme') || '', sound = lsGet('bdd_sound') !== '0', calm = document.documentElement.classList.contains('calm');
    return '<section class="pf-sec card"><h3>🎨 ' + esc(t('pfLook')) + '</h3>' +
      '<p class="pf-label">' + esc(t('pfTheme')) + '</p><div class="pf-themes">' + THEMES.filter(function (th) { return !th.secret; }).map(themeBtn).join('') + '</div>' +
      '<p class="pf-label sec">✦ ' + esc(t('pfThemeSecret')) + '</p><div class="pf-themes">' + THEMES.filter(function (th) { return th.secret; }).map(themeBtn).join('') + '</div>' +
      '<p class="pf-label">' + esc(t('pfLang')) + '</p><div class="pf-seg">' + ['fr', 'en', 'zh'].map(function (l) {
        return '<button type="button" data-pf="lang" data-lang2="' + l + '" class="' + (state.lang === l ? 'on' : '') + '">' + { fr: 'Français', en: 'English', zh: '中文' }[l] + '</button>';
      }).join('') + '</div>' +
      '<div class="pf-toggles">' +
        '<label class="pf-tog"><span>🔊 ' + esc(t('pfSound')) + '</span><input type="checkbox" data-pf="sound"' + (sound ? ' checked' : '') + '><i></i></label>' +
        '<label class="pf-tog"><span>🍃 ' + esc(t('pfCalm')) + '<small>' + esc(t('pfCalmHint')) + '</small></span><input type="checkbox" data-pf="calm"' + (calm ? ' checked' : '') + '><i></i></label>' +
      '</div></section>';
  }
  function renderPfNotif() {
    var box = $('#pf-notif'); if (!box) return;
    if (window.BDD_NATIVE) { box.innerHTML = '<p class="pf-muted">' + esc(t('pfNotifApp')) + '</p>'; return; }
    if (DESK) { box.innerHTML = '<p class="pf-muted">' + esc(t('pfNotifDesk')) + '</p>'; return; }
    pushState().then(function (ps) {
      if (!$('#pf-notif')) return;
      var st = ps === 'on' ? 'on' : ps === 'denied' ? 'denied' : !pushCapable() ? 'na' : 'off';
      box.innerHTML = '<p class="pf-nst ' + st + '">' + esc(t('pfNotif_' + st)) + '</p>' +
        (st === 'off' || (st === 'na' && isIOS() && !isStandalone()) ? '<button class="btn btn-buy mini" type="button" data-pf="notif">' + esc(t('hgaBell')) + '</button>' : '');
    });
  }
  function onProfileClick(e) {
    var b = e.target.closest('[data-pf]'); if (!b || !$('#page-profile').contains(b)) return;
    var k = b.getAttribute('data-pf');
    if (k === 'theme') { applyTheme(b.getAttribute('data-theme'), true); $$('.pf-theme').forEach(function (x) { x.classList.toggle('on', x === b); }); }
    else if (k === 'themelock') toast(t('pfThemeLockToast'));
    else if (k === 'lang') { setLang(b.getAttribute('data-lang2')); renderProfile(); }
    else if (k === 'avatar') pickAvatar();
    else if (k === 'go-collection') openCollection();
    else if (k === 'go-bakery') { if (window.Bakery) window.Bakery.open(); }
    else if (k === 'go-games') { if (window.Games) window.Games.open(); }
    else if (k === 'go-play') openPlay();
    else if (k === 'notif') { if (appGuide) appGuide(); }
    else if (k === 'password') {
      b.disabled = true;
      state.api.resetPassword(state.user.email, siteBase()).then(function () { toast(t('pfPwSent', { email: state.user.email })); }, function (err) { toast(errText(err)); }).then(function () { b.disabled = false; });
    }
    else if (k === 'privacy' || k === 'terms') openLegal(k);
    else if (k === 'signout') { state.api.signOut(); }
    else if (k === 'delete') openDeleteAccount();
    else if (k === 'copycode') { var c = b.getAttribute('data-code'); (navigator.clipboard ? navigator.clipboard.writeText(c) : Promise.reject()).then(function () { toast(t('pfCopied')); }, function () { window.prompt('', c); }); }
  }
  function onProfileChange(e) {
    var k = e.target.getAttribute && e.target.getAttribute('data-pf'); if (!k) return;
    if (k === 'sound') { lsSet('bdd_sound', e.target.checked ? '1' : '0'); }
    if (k === 'calm') { document.documentElement.classList.toggle('calm', e.target.checked); lsSet('bdd_calm', e.target.checked ? '1' : null); }
  }
  function pickAvatar() {
    var dex = state.dex || state.owned || {}, ids = Object.keys(DOLLS).concat(Object.keys(SECRETS));
    var cur = avatarId();
    var html = '<h3 class="pf-pick-t">' + esc(t('pfAvatar')) + '</h3>' +
      '<label class="pf-up"><input type="file" accept="image/*" id="pf-file" hidden><span class="btn btn-buy">📷 ' + esc(t('pfUpload')) + '</span></label>' +
      '<p class="pf-muted pf-upnote">🔒 ' + esc(t('pfUploadNote')) + '</p>' +
      (state.avatar === 'upload' && state.avatarUrl ? '<div class="pf-avas"><button type="button" class="pf-avc on" data-ava="upload"><img class="pf-photo" src="' + state.avatarUrl + '" alt=""></button></div>' : '') +
      '<p class="pf-muted">' + esc(t('pfAvatarHint')) + '</p><div class="pf-avas">' +
      '<button type="button" class="pf-avc' + (cur ? '' : ' on') + '" data-ava="" title="auto"><span class="pf-def">' + AVA_DEFAULT + '</span></button>' +
      ids.map(function (id) {
        var ok = !!dex[id];
        if (!ok && SECRETS[id]) return '<span class="pf-avc lock sec">?</span>';
        return ok ? '<button type="button" class="pf-avc' + (cur === id ? ' on' : '') + '" data-ava="' + id + '"><img src="images/cutouts-realistic/' + id + '.webp" alt=""></button>'
                  : '<span class="pf-avc lock"><img src="images/cutouts-realistic/' + id + '.webp" alt=""></span>';
      }).join('') + '</div>';
    var ov = overlay('pf-ava-ov', html);
    ov.addEventListener('click', function (e) {
      var b = e.target.closest('[data-ava]'); if (!b) return;
      var v = b.getAttribute('data-ava');
      ov.remove();
      saveAvatar(v === 'upload' ? 'upload' : v ? 'doll:' + v : null);
    });
    ov.querySelector('#pf-file').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0]; if (!f) return;
      ov.remove(); cropAvatar(f);
    });
  }
  // 裁剪：拖动挪位置，滑块放大，存成 256×256 的 jpg（大约 20~40 KB）
  function cropAvatar(file) {
    var url = URL.createObjectURL(file), im = new Image();
    im.onerror = function () { URL.revokeObjectURL(url); toast(t('pfUploadBad')); };
    im.onload = function () {
      var V = 260, zoom = 1, ox = 0, oy = 0, base = V / Math.min(im.naturalWidth, im.naturalHeight);
      var ov = overlay('pf-crop-ov', '<h3 class="pf-pick-t">' + esc(t('pfCropTitle')) + '</h3><p class="pf-muted">' + esc(t('pfCropHint')) + '</p>' +
        '<div class="pf-crop"><canvas width="' + V * 2 + '" height="' + V * 2 + '"></canvas><i class="pf-ring"></i></div>' +
        '<input class="pf-zoom" type="range" min="1" max="3" step="0.01" value="1" aria-label="zoom">' +
        '<p class="pf-crop-msg" aria-live="polite"></p><div class="pf-crop-btns"><button class="btn" type="button" data-ov-close>' + esc(t('nickCancel')) + '</button><button class="btn btn-buy" type="button" data-crop="save">' + esc(t('nickSave')) + '</button></div>');
      var cv = ov.querySelector('canvas'), c = cv.getContext('2d');
      function clampOff() {
        var s = base * zoom, w = im.naturalWidth * s, h = im.naturalHeight * s;
        ox = Math.min((w - V) / 2, Math.max(-(w - V) / 2, ox)); oy = Math.min((h - V) / 2, Math.max(-(h - V) / 2, oy));
      }
      function draw(ctx, size) {
        var k = size / V, s = base * zoom * k, w = im.naturalWidth * s, h = im.naturalHeight * s;
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, size, size);
        ctx.drawImage(im, (size - w) / 2 + ox * k, (size - h) / 2 + oy * k, w, h);
      }
      function redraw() { clampOff(); draw(c, V * 2); }
      redraw();
      var drag = null;
      cv.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY, ox: ox, oy: oy }; cv.setPointerCapture(e.pointerId); });
      cv.addEventListener('pointermove', function (e) { if (!drag) return; var r = cv.getBoundingClientRect(), k = V / r.width; ox = drag.ox + (e.clientX - drag.x) * k; oy = drag.oy + (e.clientY - drag.y) * k; redraw(); });
      cv.addEventListener('pointerup', function () { drag = null; });
      ov.querySelector('.pf-zoom').addEventListener('input', function (e) { zoom = Number(e.target.value); redraw(); });
      ov.onClose = function () { URL.revokeObjectURL(url); };
      ov.querySelector('[data-crop=save]').addEventListener('click', function (e) {
        var btn = e.target; btn.disabled = true;
        var out = document.createElement('canvas'); out.width = out.height = 256; draw(out.getContext('2d'), 256);
        out.toBlob(function (blob) {
          if (!blob || !state.api.uploadAvatar) { btn.disabled = false; return; }
          state.api.uploadAvatar(blob).then(function () {
            if (state.avatarUrl) URL.revokeObjectURL(state.avatarUrl);
            state.avatarUrl = URL.createObjectURL(blob);
            ov.remove(); URL.revokeObjectURL(url);
            saveAvatar('upload'); toast(t('pfUploadDone'));
          }, function (err) {
            btn.disabled = false;
            var m = ov.querySelector('.pf-crop-msg'); m.textContent = t('pfUploadFail') + (err && err.message ? '（' + String(err.message).slice(0, 80) + '）' : '');
          });
        }, 'image/jpeg', .85);
      });
    };
    im.src = url;
  }
  /* ---------- 昵称：注册时取的名字登录后自动用上；图鉴页可以改名 ---------- */
  var NICK_PENDING = 'bdd_pending_nick';
  function loadNick(u) {
    state.nick = null; state.nickFallback = null; state.nickReady = false; state.avatar = null; if (state.avatarUrl) { URL.revokeObjectURL(state.avatarUrl); state.avatarUrl = null; } renderNick();
    if (!u || !state.api || !state.api.myNickname) return;
    var want = (u.user_metadata && u.user_metadata.nickname) || null;
    try { want = want || localStorage.getItem(NICK_PENDING); } catch (e) { /* ignore */ }
    var first = want && state.api.claimNickname ? state.api.claimNickname(want).then(function () { try { localStorage.removeItem(NICK_PENDING); } catch (e) { /* ignore */ } }, function () { /* 没跑 upgrade-15：先不管 */ }) : Promise.resolve();
    first.then(function () { return state.api.myNickname(); }).then(function (r) {
      if (state.user !== u) return;
      state.nick = (r && r.nickname) || null; state.nickFallback = (r && r.fallback) || ''; state.nickReady = true;
      state.avatar = (r && r.avatar) || null;
      // 以前只记在这台设备上的布兜兜头像：搬到服务器上
      if (!state.avatar && lsGet(AVATAR_KEY) && r && 'avatar' in r) saveAvatar('doll:' + lsGet(AVATAR_KEY));
      loadAvatarPhoto(); renderNick();
    }, function () { if (state.user === u) { state.nickReady = true; renderNick(); } });
  }
  function renderNick(editing, slot) {
    ['#col-nick', '#pf-nick'].forEach(function (sel) { var el = $(sel); if (el) renderNickInto(el, editing && (!slot || slot === el)); });
    renderHeadAvatar();
  }
  function renderNickInto(box, editing) {
    if (!state.user || !state.nickReady) { box.innerHTML = ''; return; }
    if (editing) {
      box.innerHTML = '<form class="nick-form" id="nick-form"><input class="field" maxlength="16" value="' + esc(state.nick || '') + '" placeholder="' + esc(t('nickPh')) + '" autocomplete="nickname">' +
        '<button class="btn btn-primary mini" type="submit">' + esc(t('nickSave')) + '</button><button class="link-btn" type="button" data-nick="cancel">' + esc(t('nickCancel')) + '</button>' +
        '<p class="nick-msg" id="nick-msg">' + esc(t('nickHint')) + '</p></form>';
      var inp = box.querySelector('input'); inp.focus(); inp.select();
      return;
    }
    box.innerHTML = state.nick
      ? '<p>' + esc(t('nickMine')) + '<b>' + esc(state.nick) + '</b> <button class="link-btn" type="button" data-nick="edit">' + esc(t('nickEdit')) + '</button></p>'
      : '<p class="nick-none">' + esc(state.nickFallback ? t('nickNone', { fb: state.nickFallback }) : t('nickNone2')) + ' <button class="btn btn-buy mini" type="button" data-nick="edit">' + esc(t('nickSet')) + '</button></p>';
  }
  function onNickClick(e) {
    var b = e.target.closest('[data-nick]'); if (!b) return;
    var slot = b.closest('#col-nick, #pf-nick');
    renderNick(b.getAttribute('data-nick') === 'edit', slot);
  }
  function onNickSubmit(e) {
    if (e.target.id !== 'nick-form') return;
    e.preventDefault();
    var f = e.target, v = f.querySelector('input').value.replace(/\s+/g, ' ').trim(), msg = f.querySelector('#nick-msg');
    var chk = window.BDD_NICK_CHECK ? window.BDD_NICK_CHECK(v) : 'ok';
    if (chk !== 'ok') { msg.textContent = t('nickErr_' + chk); msg.className = 'nick-msg err'; return; }
    f.querySelector('button[type=submit]').disabled = true;
    state.api.setNickname(v).then(function (r) {
      if (r && r.status === 'ok') { state.nick = r.nickname; renderNick(); toast(t('nickDone', { n: r.nickname })); return; }
      msg.textContent = t('nickErr_' + ((r && r.status) || 'bad_name')); msg.className = 'nick-msg err';
      f.querySelector('button[type=submit]').disabled = false;
    }, function () { msg.textContent = t('netError'); msg.className = 'nick-msg err'; f.querySelector('button[type=submit]').disabled = false; });
  }
  function setUser(u, ev) {
    var was = state.user;
    state.user = u;
    if (ev === 'PASSWORD_RECOVERY' && u) { state.recovery = true; state.forgot = false; if (state.page !== 'collection') openCollection(); }
    if (!u) { state.owned = {}; state.dex = {}; state.cards = []; state.game = null; updateNavCount(); }
    if (state.page === 'collection') refreshCollection();
    renderHomeApp();
    if ((u && u.email) !== (was && was.email)) loadNick(u);
    renderHeadAvatar();
    if (state.page === 'profile') { renderProfile(); if (u) Promise.all([loadOwned(), loadGame()]).then(function () { if (state.page === 'profile') renderProfile(); }, function () { /* ignore */ }); }
    // 刚登录且有待激活的卡：自动激活
    if (u && !was && getPending()) activateCode(getPending());
    if (u && !was && state.api.setLang) state.api.setLang(state.lang);
  }

  /* ---------------- 图鉴 ---------------- */
  function getPending() { try { return localStorage.getItem(PENDING_KEY); } catch (e) { return null; } }
  function setPending(c) { try { if (c) localStorage.setItem(PENDING_KEY, c); else localStorage.removeItem(PENDING_KEY); } catch (e) { /* ignore */ } }

  function updateNavCount() {
    var n = Object.keys(state.owned).length;
    $('#nav-count').hidden = !n;
    $('#nav-count').textContent = n;
  }
  // 收藏载入后，头像（没选的时候用第一只）也要跟着更新
  function loadOwned() { return loadOwned0().then(function (r) { renderHeadAvatar(); checkTheme(); return r; }); }
  function loadOwned0() {
    if (!state.user) return Promise.resolve();
    return state.api.collection().then(function (rows) {
      var owned = {}, codes = {}, dex = {};
      state.cards = rows;
      state.gameCols = !rows.length || rows[0].stars !== undefined;
      rows.forEach(function (r) {
        if (!ALL[r.doll_id]) return;
        dex[r.doll_id] = true;
        if ((r.state || 'active') !== 'active') return;
        owned[r.doll_id] = (owned[r.doll_id] || 0) + 1;
      });
      Object.keys(owned).forEach(function (id) { var best = myCards(id)[0]; if (best) codes[id] = best.code; });
      state.owned = owned;
      state.dex = dex;
      state.ownedCodes = codes;
      updateNavCount();
      if (DESK) try { DESK.setOwned(Object.keys(dex)); } catch (e) { /* ignore */ }   // 告诉桌宠：隐藏款解锁了
    }, function () { /* ignore */ });
  }
  function loadStats() {
    return state.api.hiddenStats().then(function (s) { state.stats = s || {}; renderSecretGallery(); });
  }
  function openCollection() {
    mountAuth('collection');
    show('collection');
    refreshCollection();
  }
  function refreshCollection() {
    $('#demo-banner').hidden = !state.api.demo;
    var signedIn = !!state.user;
    if (signedIn) hideConfirm();
    $('#auth-card').hidden = signedIn || !!state.confirmEmail || !!state.forgot;
    $('#forgot-card').hidden = signedIn || !state.forgot;
    $('#btn-demo-reset').hidden = !(state.api.demo && state.forgotSent);
    $('#reset-card').hidden = !(signedIn && state.recovery);
    $('#col-body').hidden = !signedIn;
    $('#auth-pending').hidden = !getPending();
    renderAuthTexts();
    if (!signedIn) return;
    Promise.all([loadOwned(), loadStats()]).then(function () { renderCollection(); return loadGame(); });
    renderCollection();
  }
  function renderCollection() {
    if (!state.user) return;
    var ids = Object.keys(DOLLS), sids = Object.keys(SECRETS);
    var total = ids.length + sids.length;
    var dex = state.dex || state.owned;
    var have = Object.keys(dex).length;
    $('#col-progress').textContent = t('progress', { n: have, total: total });
    $('#col-progress-bar').style.width = (have / total * 100) + '%';
    $('#col-user').textContent = t('signedInAs', { email: state.user.email || '' });
    $('#col-grid').innerHTML = ids.map(function (id) {
      var d = DOLLS[id], n = state.owned[id], seen = dex[id], best = n ? myCards(id)[0] : null;
      var cls = n ? 'owned' : seen ? 'owned gone' : 'missing';
      return '<div class="g-item ' + cls + '"' + (seen ? ' data-sheet="' + id + '"' : '') + '>' + dollImg(d) +
        (n > 1 ? '<span class="own-count">×' + n + '</span>' : '') + (best ? starTag(best.stars || 1) : '') +
        '<b>' + esc((best && best.pet_name) || L(d.name)) + '</b><small>' + esc(n ? L(d.title) : seen ? t('goneTile') : t('missing')) + '</small></div>';
    }).join('');
    $('#col-secret-grid').innerHTML = sids.map(function (id) {
      var sec = SECRETS[id], n = state.owned[id];
      if (!n) return lockedSecretTile(id);
      var bs = myCards(id)[0];
      return '<div class="g-item owned secret-found ' + (sec.tier === 'big' ? 'is-big' : '') + '" data-sheet="' + id + '">' + dollImg(sec) + (bs ? starTag(bs.stars || 1) : '') +
        '<span class="secret-tag">' + esc(secretTierLabel(sec)) + '</span>' +
        (n > 1 ? '<span class="own-count">×' + n + '</span>' : '') +
        '<b>' + esc(L(sec.name)) + '</b><small>' + esc(L(sec.title)) + '</small></div>';
    }).join('');
    renderBonds();
  }
  /* ---- 布兜兜的友谊：合不来的几对分饼干和好了没有（乐园和桌宠里分的都算） ---- */
  var BT = {
    title: { zh: '布兜兜的友谊', en: 'Budoudou friendships', fr: 'Les amitiés Budoudou' },
    sub: { zh: '有的布兜兜天生合不来（比如猫和狗），见面就躲开。在乐园或桌面上让它们分饼干，分 3 次就和好。', en: 'Some Budoudou don’t get along (like cats and dogs) and avoid each other. Have them share cookies in the playground or on your desktop: three times and they make up.', fr: 'Certains Budoudou ne s’entendent pas (comme chats et chiens) et s’évitent. Fais-leur partager des biscuits au parc ou sur ton bureau : trois fois et ils se réconcilient.' },
    made: { zh: '已和好 {n} / {t} 对', en: '{n} / {t} pairs made up', fr: '{n} / {t} paires réconciliées' },
    none: { zh: '你的布兜兜里还没有合不来的，大家相处得很好。', en: 'None of your Budoudou are rivals: everyone gets along.', fr: 'Aucun de tes Budoudou n’est rival : tout le monde s’entend bien.' },
    friends: { zh: '好朋友 {n} 对', en: '{n} friendships', fr: '{n} amitiés' },
    done: { zh: '和好了', en: 'Made up', fr: 'Réconciliés' },
    go: { zh: '去乐园分饼干', en: 'Share cookies in the playground', fr: 'Partager des biscuits au parc' },
    badge: { zh: '和平小使者', en: 'Little peacemaker', fr: 'Petit·e pacificateur·rice' },
    badgeSub: { zh: '让所有合不来的布兜兜都和好了', en: 'Every rival pair made up', fr: 'Toutes les paires rivales réconciliées' },
    lockedSub: { zh: '让所有合不来的都和好，就能拿到这个徽章', en: 'Make every rival pair friends to earn this badge', fr: 'Réconcilie toutes les paires rivales pour gagner ce badge' }
  };
  function bt(k, v) { var s = L(BT[k]); Object.keys(v || {}).forEach(function (n) { s = s.split('{' + n + '}').join(v[n]); }); return s; }
  function face(id) { return '<img src="images/illus/' + id + '.webp" onerror="this.onerror=null;this.src=\'images/cutouts-realistic/' + id + '.webp\'" alt="">'; }
  function renderBonds() {
    var host = $('#col-bonds'), FR = window.BDD_BONDS; if (!host || !FR) return;
    if (!renderBonds.sub) { renderBonds.sub = true; FR.onChange(function () { if (state.user) renderBonds(); }); }   // friends.js 在 app.js 后面才加载：第一次画的时候再订阅
    var ids = Object.keys(state.owned || {}).filter(function (id) { return state.owned[id] > 0; });
    var sm = FR.summary(ids), all = sm.total > 0 && sm.made === sm.total;
    var h = '<section class="bond-card' + (all ? ' all' : '') + '"><div class="bond-head"><div><h3>' + esc(bt('title')) + '</h3><p>' + esc(bt('sub')) + '</p></div>' +
      '<div class="bond-badge' + (all ? ' on' : '') + '" title="' + esc(all ? bt('badgeSub') : bt('lockedSub')) + '"><span>🕊️</span><b>' + esc(bt('badge')) + '</b><small>' + esc(all ? bt('badgeSub') : bt('lockedSub')) + '</small></div></div>';
    if (!sm.total) h += '<p class="bond-none">' + esc(bt('none')) + (sm.friends ? ' · ' + esc(bt('friends', { n: sm.friends })) : '') + '</p>';
    else {
      h += '<div class="bond-prog"><b>' + esc(bt('made', { n: sm.made, t: sm.total })) + '</b>' + (sm.friends ? '<span>' + esc(bt('friends', { n: sm.friends })) + '</span>' : '') +
        '<div class="dim-bar"><div class="dim-fill" style="left:0;width:' + (sm.made / sm.total * 100) + '%"></div></div></div>';
      h += '<ul class="bond-list">' + sm.rivals.map(function (r) {
        var pips = ''; for (var i = 0; i < r.need; i++) pips += '<i class="' + (i < r.n ? 'on' : '') + '">🍪</i>';
        return '<li class="' + (r.made ? 'made' : '') + '"><span class="bf">' + face(r.a) + '</span><span class="bmid">' + (r.made ? '♥' : '✕') + '</span><span class="bf">' + face(r.b) + '</span>' +
          '<span class="bname">' + esc(L((DOLLS[r.a] || SECRETS[r.a]).name)) + ' · ' + esc(L((DOLLS[r.b] || SECRETS[r.b]).name)) + '</span>' +
          (r.made ? '<em>' + esc(bt('done')) + '</em>' : '<span class="pips">' + pips + '</span>') + '</li>';
      }).join('') + '</ul>';
      if (!all) h += '<button class="btn btn-primary bond-go" type="button" data-bond-go>' + esc(bt('go')) + '</button>';
    }
    host.innerHTML = h + '</section>';
    // 第一次集齐：庆祝一下（每台设备一次）
    if (all) { try { if (localStorage.getItem('budoudou_peace') !== '1') { localStorage.setItem('budoudou_peace', '1'); var b = host.querySelector('.bond-badge'), r2 = b.getBoundingClientRect(); floatUp(document.body, r2.left + r2.width / 2, r2.top + 20, 14, { icon: 'i-heart', mix: true, color: ['#ff8fab', '#ffd84d', '#9be3c3'] }); } } catch (e) { /* ignore */ } }
  }
  document.addEventListener('click', function (e) { if (e.target.closest('[data-bond-go]')) openPlay(); });

  /* ---------------- NFC 激活 ---------------- */
  function revealBox() {
    return '<div class="box small-box"><div class="box-lid"></div><div class="box-body"><span>?</span></div></div>';
  }
  function showReveal() {
    clearFx();
    $('#reveal-hint').hidden = true;
    $('#reveal-preview').hidden = true;
    $('#reveal-box').className = 'modal-box reveal-box';
    $('#reveal-title').classList.remove('slam');
    $('#reveal-stage').innerHTML = revealBox();
    $('#reveal-title').textContent = t('activating');
    $('#reveal-name').textContent = '';
    $('#reveal-sub').textContent = '';
    $('#reveal-go').hidden = true;
    $('#modal-activate').hidden = false;
  }
  /* ---- 揭晓动画：常规 / 小隐藏 / 大隐藏 三种等级 ---- */
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function rand(a, b) { return a + Math.random() * (b - a); }
  // 小爱心/星星：从某个点往上飘，左右轻轻晃，不是从正中心炸开
  function floatUp(host, x, y, n, opt) {
    if (reduceMotion) return;
    opt = opt || {};
    var icon = opt.icon || 'i-heart', color = opt.color || '#ff7aa2';
    for (var i = 0; i < n; i++) {
      var el = document.createElement('span');
      el.className = 'fx-up';
      el.innerHTML = '<svg aria-hidden="true"><use href="#' + (opt.mix && i % 3 === 2 ? 'i-star' : icon) + '"/></svg>';
      el.style.left = (x + rand(-14, 14)) + 'px';
      el.style.top = (y + rand(-8, 8)) + 'px';
      el.style.color = Array.isArray(color) ? color[i % color.length] : color;
      el.style.setProperty('--dx', rand(-60, 60) + 'px');
      el.style.setProperty('--dy', -rand(opt.h || 110, (opt.h || 110) + 90) + 'px');
      el.style.setProperty('--s', rand(.6, 1.15));
      el.style.setProperty('--r', rand(-25, 25) + 'deg');
      el.style.animationDuration = rand(1.1, 1.8) * (opt.slow || 1) + 's';
      el.style.animationDelay = (i * (opt.gap || .07)) + 's';
      host.appendChild(el);
      setTimeout(function (x) { return function () { x.remove(); }; }(el), 4200 * (opt.slow || 1));
    }
  }
  // 慢慢飘落的金粉（只给隐藏款）
  function glitter(host, n, colors) {
    if (reduceMotion) return;
    for (var i = 0; i < n; i++) {
      var el = document.createElement('span');
      el.className = 'fx-glitter';
      el.style.left = rand(0, 100) + '%';
      el.style.background = colors[i % colors.length];
      el.style.setProperty('--sway', rand(-50, 50) + 'px');
      el.style.setProperty('--sz', rand(3, 7) + 'px');
      el.style.animationDuration = rand(3.5, 6) + 's';
      el.style.animationDelay = rand(0, 2.5) + 's';
      host.appendChild(el);
      setTimeout(function (x) { return function () { x.remove(); }; }(el), 9000);
    }
  }
  function clearFx() { $$('#reveal-box .fx-up, #reveal-box .fx-glitter').forEach(function (e) { e.remove(); }); }
  function stagePoint(stage) { return { x: stage.clientWidth / 2, y: stage.clientHeight * 0.62 }; }

  function finishReveal(res) {
    var box = $('#reveal-box');
    var go = $('#reveal-go');
    var d = res.doll && ALL[res.doll];
    if (!((res.status === 'ok' || res.status === 'already_mine') && d)) {
      go.hidden = false;
      box.classList.add('is-fail');
      $('#reveal-stage').innerHTML = '<div class="reveal-fail"><svg class="ico" aria-hidden="true"><use href="#i-cloud"/></svg></div>';
      $('#reveal-title').textContent = res.status === 'already_used' ? t('actUsed') : (res.status === 'invalid' ? t('actInvalid') : t('netError'));
      go.textContent = t('close');
      go.onclick = function () { $('#modal-activate').hidden = true; };
      return;
    }
    var sec = SECRETS[res.doll];
    var tier = sec ? sec.tier : 'regular';
    var fresh = res.status === 'ok';
    // 先制造悬念：小隐藏盒子变黑猛摇；大隐藏全屏变暗、盒子透出金光
    var suspense = !fresh || reduceMotion ? 0 : (tier === 'big' ? 2200 : tier === 'small' ? 1100 : 0);
    if (suspense) {
      box.classList.add(tier === 'big' ? 'suspense-big' : 'suspense-small');
      $('#reveal-title').textContent = tier === 'big' ? '……！？' : '…？';
    }
    setTimeout(function () {
      box.classList.remove('suspense-big', 'suspense-small');
      if (suspense) {
        box.classList.add('flash');
        setTimeout(function () { box.classList.remove('flash'); }, 500);
      }
      box.classList.add(sec ? 'is-secret' : 'is-ok');
      if (tier === 'big') box.classList.add('is-big');
      var stage = $('#reveal-stage');
      stage.innerHTML = (sec ? '<div class="halo halo-' + tier + '"></div>' : '') + dollImg(d, 'reveal-img');
      var title = $('#reveal-title');
      title.textContent = !fresh ? t('actMine') : tier === 'big' ? t('actOkBig') : tier === 'small' ? t('actOkSmall') : t('actOk');
      title.classList.remove('slam'); void title.offsetWidth; if (fresh && sec) title.classList.add('slam');
      $('#reveal-name').innerHTML = (sec ? '<span class="tier-badge tier-' + tier + '">' + esc(secretTierLabel(sec)) + '</span>' : '') + esc(L(d.name) + ' · ' + L(d.title));
      var odds = sec && CFG.secretOdds && CFG.secretOdds[res.doll];
      $('#reveal-sub').textContent = (sec && res.no && res.of ? t('serialLine', { no: res.no, of: res.of }) : fresh ? (odds ? t('rarityLine', { o: odds }) : t('actAdded')) : '') +
        (fresh && res.bonus ? ' · ' + t('bonusLine', { n: res.bonus }) : '');
      go.hidden = false;
      go.textContent = t('toCollection');
      go.onclick = function () { clearFx(); $('#modal-activate').hidden = true; openCollection(); };
      $('#reveal-hint').hidden = false;
      $('#reveal-hint').textContent = t('stickHint');
      var pv = $('#reveal-preview');
      pv.hidden = false;
      pv.onclick = function () { clearFx(); $('#modal-activate').hidden = true; showTap(res.doll, 'preview', { code: res.code, no: res.no, of: res.of }); };
      if (!fresh) return;
      var p = stagePoint(stage);
      if (tier === 'big') {
        floatUp(stage, p.x, p.y, 14, { icon: 'i-star', color: ['#ffc83d', '#fff1b8', '#ffffff'], gap: .12, slow: 1.4, h: 150 });
        glitter(box, 46, ['#ffd84d', '#fff1b8', '#ffffff', '#ffc83d']);
      } else if (tier === 'small') {
        floatUp(stage, p.x, p.y, 10, { icon: 'i-star', color: ['#d9cff0', '#ffffff', '#ffd84d'], gap: .12, slow: 1.2, h: 130 });
        glitter(box, 22, ['#e7dcff', '#ffffff']);
      } else {
        floatUp(stage, p.x, p.y, 8, { color: ['#ff7aa2', '#ffd84d'], mix: true, gap: .1 });
      }
    }, suspense);
  }
  var activatingCode = null;
  function activateCode(code) {
    code = window.normCode(code);
    if (!code || activatingCode === code) return; // 防止同一张卡被重复提交
    if (!state.user) { setPending(code); openCollection(); return; }
    activatingCode = code;
    showReveal();
    var started = Date.now();
    state.api.activate(code).then(function (r) { return r; }, function () { return { status: 'error' }; }).then(function (res) {
      activatingCode = null;
      if (res.status !== 'not_signed_in') setPending(null);
      if (res.status === 'not_signed_in') { setPending(code); $('#modal-activate').hidden = true; state.user = null; openCollection(); return; }
      // 让盒子至少摇 1.4 秒，更有拆盒感
      setTimeout(function () {
        res.code = code;
        finishReveal(res);
        if (res.status === 'ok') { loadOwned().then(function () { if (state.page === 'collection') renderCollection(); }); loadStats(); if (res.points != null && state.game) setPoints(res.points); }
      }, Math.max(0, 1400 - (Date.now() - started)));
    });
  }

  // 卡片网址：https://你的域名/?c=激活码
  // 卡片网址：https://你的域名/?c=激活码 （NFC 贴纸里写的就是这个）
  // 也支持 #c-激活码（方便在预览里测试）
  function readCodeFromUrl() {
    // 正常是 ?c=卡号；手打网址漏了「=」（?c卡号）也认
    var m = /[?&]c=([A-Za-z0-9_-]+)/.exec(location.search) || /[?&]c([A-Za-z0-9]{6,16})(?:&|$)/.exec(location.search);
    var h = /^#c-([A-Za-z0-9_-]+)$/.exec(location.hash);
    if (!m && !h) return null;
    try {
      var url = location.pathname + location.search.replace(/([?&])c=?[A-Za-z0-9_-]*&?/, '$1').replace(/[?&]$/, '') + (h ? '' : location.hash);
      history.replaceState(null, '', url);
    } catch (e) { /* ignore */ }
    return (m || h)[1];
  }

  /* ---------------- 碰一碰 ---------------- */
  // 有人碰了贴纸：先查状态。没激活 → 激活流程；已激活 → 播放展示动画
  function handleCardTap(code) {
    var fallback = function () {
      if (state.user) { openCollection(); activateCode(code); }
      else { setPending(window.normCode(code)); openCollection(); }
    };
    if (!state.api.cardStatus) { fallback(); return; }
    state.api.cardStatus(code).then(function (st) {
      if (st && st.status === 'activated' && ALL[st.doll]) { showTap(st.doll, st.mine ? 'mine' : 'friend', Object.assign({}, st, { code: st.final_code || window.normCode(code) })); return; }
      if (st && st.status === 'invalid') { openCollection(); showReveal(); finishReveal({ status: 'invalid' }); return; }
      fallback(); // new，或者查询出错：走激活流程
    }, fallback);
  }

  // mode: friend（朋友碰到）/ mine（主人自己碰）/ preview（主人在图鉴里预览）
  // 每只的台词和动作在 persona.js
  var tapT = {};
  function persona(id) {
    var P = window.PERSONAS || {};
    var p = P[id] || P.dog;
    return { move: p.move, heart: p.heart, sparkle: p.sparkle, say: p[state.lang] || p.en };
  }
  // 从某一类台词里随机挑一句：一轮说完之前不重复，也不会连着两次同一句
  function line(cat) {
    var st = state.tap; if (!st) return '';
    var arr = persona(st.id).say[cat] || [];
    if (typeof arr === 'string') arr = [arr];
    if (!arr.length) return '';
    var key = state.lang + ':' + cat;
    var bag = st.bags[key];
    if (!bag || !bag.length) {
      bag = arr.map(function (_, i) { return i; });
      for (var i = bag.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var tmp = bag[i]; bag[i] = bag[j]; bag[j] = tmp; }
      if (bag.length > 1 && bag[bag.length - 1] === st.last[key]) { var t0 = bag[0]; bag[0] = bag[bag.length - 1]; bag[bag.length - 1] = t0; }
      st.bags[key] = bag;
    }
    var idx = bag.pop();
    st.last[key] = idx;
    return arr[idx];
  }
  // 见面第一句：主人 / 这台设备以前见过 / 深夜 / 早上 / 普通
  /* ---- 隐藏款专属：记得你、每日一句、编号、名字 ---- */
  function dayKey(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function dayStart(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); }
  function hashStr(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function secretX(id) { var X = (window.SECRET_EXTRAS || {})[id]; return X ? (X[state.lang] || X.en) : null; }
  function capFirst(str) { return str.charAt(0).toUpperCase() + str.slice(1); }
  function pickOne(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function dailyText(id) {
    var x = secretX(id); if (!x || !x.daily) return null;
    var key = dayKey(new Date()), out = x.daily.fmt;
    x.daily.parts.forEach(function (arr, i) { out = out.replace('{' + i + '}', arr[hashStr(key + '|' + id + '|' + i) % arr.length]); });
    return { head: x.daily.head, text: out };
  }
  function namedLine(id, pet) {
    var x = secretX(id); if (!x) { var G = window.MEMORY_GENERIC || {}; x = G[state.lang] || G.en; }
    return x && pet ? pickOne(x.named).replace('{pet}', pet) : '';
  }
  // 主人碰自己的隐藏款：记得认识几天、几天没来、今天来过几次
  function memoryLine(id) {
    var st = state.tap, info = st.info || {}, x = secretX(id);
    if (!x && (info.stars || 1) >= 2) { var G = window.MEMORY_GENERIC || {}; x = G[state.lang] || G.en; }
    if (!x || !info.code) return null;
    var now = new Date(), today = dayKey(now), last = null;
    try { last = localStorage.getItem('bdd_visit_' + info.code); localStorage.setItem('bdd_visit_' + info.code, today); } catch (e) { /* ignore */ }
    var days = info.since ? Math.floor((dayStart(now) - dayStart(new Date(info.since))) / 864e5) + 1 : 0;
    var gap = last ? Math.round((dayStart(now) - new Date(last + 'T00:00:00').getTime()) / 864e5) : 0;
    var pool = !last ? (days > 1 ? x.days : x.first) : last === today ? x.again : gap >= 2 ? x.missed : x.days;
    var hey = info.me ? info.me + (state.lang === 'zh' ? '，' : ', ') : '';
    return capFirst(pickOne(pool).replace('{hey}', hey).replace(/\{days\}/g, days || 1).replace(/\{gap\}/g, gap));
  }
  function greeting(id, mode) {
    var info = (state.tap && state.tap.info) || {};
    if (info.card_state === 'shredded') return pickOne(t('goneLines'));
    if (canName(id, info.stars) && mode === 'mine') { var m = memoryLine(id); if (m) return m; }
    if (canName(id, info.stars) && info.pet && Math.random() < .5) return namedLine(id, info.pet);
    if (mode !== 'friend') return line('mine');
    var seen = 0;
    try { seen = Number(localStorage.getItem('bdd_seen_' + id)) || 0; localStorage.setItem('bdd_seen_' + id, String(seen + 1)); } catch (e) { /* ignore */ }
    var h = new Date().getHours();
    var opts = ['hi'];
    if (seen > 0) opts.push('back', 'back');
    if (h >= 22 || h < 5) opts.push('night');
    if (h >= 5 && h < 10) opts.push('morning');
    return line(opts[Math.floor(Math.random() * opts.length)]) || line('hi');
  }
  function tapClearTimers() { Object.keys(tapT).forEach(function (k) { clearTimeout(tapT[k]); }); tapT = {}; }
  function say(text, hold) {
    var b = $('#tap-bubble');
    b.textContent = text;
    b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop', 'shown');
    clearTimeout(tapT.bubble);
    if (hold !== true) tapT.bubble = setTimeout(function () { b.classList.remove('shown', 'pop'); }, 4200);
  }
  function act(name) {
    var a = $('#tap-act');
    a.className = 'tap-act';
    void a.offsetWidth;
    a.classList.add('do-' + name);
  }
  function tapHearts(x, y, n, slow) {
    var st = state.tap; if (!st) return;
    var p = persona(st.id);
    floatUp($('#tap-stage'), x, y, n, p.sparkle
      ? { icon: 'i-star', color: [p.heart, '#ffd84d', '#ffffff'], mix: false, slow: slow }
      : { color: [p.heart, p.heart, '#ffd84d'], mix: true, slow: slow });
  }
  // 没人理它：隔几秒自己做点小动作，偶尔自言自语；太久没人理就睡着
  function tapScheduleIdle() {
    clearTimeout(tapT.idle); clearTimeout(tapT.sleep);
    var st = state.tap; if (!st || st.asleep) return;
    tapT.idle = setTimeout(function () {
      if (!state.tap || state.tap.asleep) return;
      var p = persona(state.tap.id);
      var look = ['l', 'r', 'up'][Math.floor(Math.random() * 3)];
      if (Math.random() < .5) act('look-' + look); else act('idle');
      if (Math.random() < .45) say(line('idle'));
      tapScheduleIdle();
    }, rand(4200, 7500));
    tapT.sleep = setTimeout(tapSleep, 16000 - (Date.now() - st.lastTouch) );
  }
  function tapSleep() {
    var st = state.tap; if (!st) return;
    if (Date.now() - st.lastTouch < 15000) { tapScheduleIdle(); return; }
    st.asleep = true;
    clearTimeout(tapT.idle);
    $('#tap-page').classList.add('asleep');
    $('#tap-act').className = 'tap-act';
    say(line('sleep'), true);
  }
  function tapWake() {
    var st = state.tap;
    st.asleep = false;
    $('#tap-page').classList.remove('asleep');
    act('startle');
    say(line('wake'));
  }
  // 星级光环、背景、告别
  function applyTapLook() {
    var st = state.tap; if (!st) return;
    var info = st.info || {}, page = $('#tap-page');
    page.className = page.className.replace(/\s(st-\d|bg-\S+|is-gone)/g, '');
    if ((info.stars || 1) > 1) page.classList.add('st-' + info.stars);
    if (info.bg) page.classList.add('bg-' + info.bg);
    if (info.card_state === 'shredded') page.classList.add('is-gone');
  }
  function showTap(id, mode, info) {
    var d = ALL[id];
    var sec = SECRETS[id];
    tapClearTimers();
    var p0 = (window.PERSONAS || {})[id] || {};
    info = info || {};
    state.tap = { id: id, mode: mode, info: info, pokes: 0, taps: [], lastTouch: Date.now(), asleep: false, rub: 0, bags: {}, last: {} };
    $('#tap-name-form').hidden = true;
    // 有卡号但还不知道星级 / 编号 / 名字：用卡号去查一次
    if (info.code && (info.stars == null || (sec && info.no == null)) && state.api && state.api.cardStatus) {
      var tapRef = state.tap;
      state.api.cardStatus(info.code).then(function (r) {
        if (state.tap !== tapRef || !r || r.status !== 'activated') return;
        ['no', 'of', 'since', 'pet', 'me', 'stars', 'love', 'bg', 'fed_today'].forEach(function (k) { if (r[k] != null) info[k] = r[k]; });
        applyTapLook(); renderTapTexts();
      }, function () { /* ignore */ });
    }
    var page = $('#tap-page');
    page.style.setProperty('--doll-bg', d.color);
    page.className = 'tap-page mv-' + (p0.move || 'hop') + (sec ? ' is-secret' + (sec.tier === 'big' ? ' is-big' : '') : '');
    $('#tap-act').className = 'tap-act';
    $('#tap-look').style.cssText = '';
    $('#tap-bubble').classList.remove('shown', 'pop');
    $$('#tap-stage .fx-up, #tap-page .fx-glitter').forEach(function (e) { e.remove(); });
    applyTapLook();
    renderTapTexts();
    $('#tap-img').src = d.img;
    $('#tap-img').alt = L(d.name);
    page.hidden = false;
    document.body.classList.add('tap-open');
    // 重新播放入场动画
    page.classList.remove('play'); void page.offsetWidth; page.classList.add('play');
    tapT.hello = setTimeout(function () {
      if (!state.tap) return;
      say(greeting(id, mode));
      var stg = $('#tap-stage'), pt = stagePoint(stg);
      tapHearts(pt.x, pt.y - 40, sec ? 8 : 5, 1.3);
      if (sec) glitter(page, sec.tier === 'big' ? 40 : 20, sec.tier === 'big' ? ['#ffd84d', '#fff1b8', '#ffffff'] : ['#e7dcff', '#ffffff']);
      tapScheduleIdle();
    }, 1000);
  }
  function renderTapTexts() {
    if (!state.tap) return;
    var d = ALL[state.tap.id], sec = SECRETS[state.tap.id], mode = state.tap.mode;
    var info = state.tap.info || {};
    $('#tap-pre').textContent = info.card_state === 'shredded' ? t('tapGone') : info.card_state === 'merged' ? t('tapMerged', { s: info.stars || 2 }) :
      mode === 'friend' ? t('tapPre') : (mode === 'mine' ? t('tapMine') : t('tapPreviewNote'));
    var pet = canName(state.tap.id, info.stars) && info.pet;
    $('#tap-name').innerHTML = esc(pet || L(d.name)) + ((info.stars || 1) > 1 ? ' ' + starTag(info.stars) : '');
    var lv = $('#tap-love');
    lv.hidden = !(info.love > 0) || info.card_state === 'shredded';
    if (!lv.hidden) lv.textContent = t('loveLv', { lv: loveInfo(info.love).lv });
    $('#tap-title').textContent = pet ? L(d.name) + ' · ' + L(d.title) : L(d.title) + ' · ' + L(d.tagline);
    var ex = $('#tap-extra');
    ex.hidden = !sec;
    var hasNo = sec && info.no && info.of;
    if (sec) {
      var odds = CFG.showOdds && CFG.secretOdds && CFG.secretOdds[state.tap.id];
      ex.className = 'tap-extra tier-badge tier-' + sec.tier;
      ex.textContent = secretTierLabel(sec) + (hasNo ? ' · ' + t('serialBadge', { no: info.no, of: info.of }) : odds ? ' · ' + odds : '');
    }
    var rare = $('#tap-rare');
    rare.hidden = true; // 不写总数：以后还会继续生产
    if (!rare.hidden) rare.textContent = t('rareNote', { no: info.no, of: info.of });
    var daily = sec && dailyText(state.tap.id);
    $('#tap-daily').hidden = !daily;
    if (daily) { $('#tap-daily-h').textContent = daily.head; $('#tap-daily-t').textContent = daily.text; }
    var nameOk = !!(canName(state.tap.id, info.stars) && mode !== 'friend' && info.code && state.user && state.api && state.api.nameCard && info.card_state !== 'shredded');
    $('#tap-naming').hidden = !nameOk;
    if (nameOk) {
      $('#tap-name-btn').textContent = info.pet ? t('nameEdit') : t('nameBtn');
      $('#tap-pet').placeholder = t('petLabel');
      $('#tap-me').placeholder = t('mePh');
      $('#tap-name-save').textContent = t('nameSave');
      $('#tap-name-note').textContent = t('nameNote');
    }
    $('#tap-lock').hidden = !!sec || (info.stars || 1) >= 2 || info.card_state === 'shredded';
    $('#tap-poke').textContent = t('tapPoke');
    if ($('#tap-bubble').classList.contains('shown')) $('#tap-bubble').textContent = line(mode === 'friend' ? 'hi' : 'mine');
  }
  function hideTap() {
    tapClearTimers();
    $('#tap-name-form').hidden = true;
    $('#tap-page').hidden = true;
    $('#tap-page').classList.remove('asleep');
    document.body.classList.remove('tap-open');
    $$('#tap-page .fx-glitter, #tap-stage .fx-up').forEach(function (e) { e.remove(); });
    state.tap = null;
  }
  // 戳一戳：每只有自己的反应和台词；狂戳会晕；摸（按住来回蹭）会害羞
  function pokeDoll(x, y) {
    var st = state.tap; if (!st) return;
    var p = persona(st.id);
    var now = Date.now();
    st.lastTouch = now;
    st.taps = st.taps.filter(function (t0) { return now - t0 < 1800; }).concat(now);
    if (navigator.vibrate) { try { navigator.vibrate(12); } catch (e) { /* ignore */ } }
    if (st.asleep) { tapWake(); tapScheduleIdle(); return; }
    if (st.taps.length >= 6) {
      st.taps = [];
      act('dizzy'); say(line('spam'));
      tapScheduleIdle(); return;
    }
    act('poke');
    if (st.info && st.info.card_state === 'shredded') { say(pickOne(t('goneLines'))); tapScheduleIdle(); return; }
    tapHearts(x, y, 3);
    st.pokes++;
    say(st.pokes === 20 ? (line('many') || line('pokes')) : line('pokes'));
    tapScheduleIdle();
  }
  function petDoll(x, y) {
    var st = state.tap; if (!st) return;
    st.lastTouch = Date.now();
    if (st.asleep) { tapWake(); }
    act('pet');
    tapHearts(x, y, 5, 1.5);
    say(line('pet'));
    if (navigator.vibrate) { try { navigator.vibrate([8, 40, 8]); } catch (e) { /* ignore */ } }
    tapScheduleIdle();
  }
  // 手指 / 鼠标在页面上移动时，小崽会稍微朝那边看
  function tapLook(e) {
    var st = state.tap; if (!st || st.asleep || reduceMotion) return;
    var r = $('#tap-doll').getBoundingClientRect();
    var dx = (e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2);
    var dy = (e.clientY - (r.top + r.height / 2)) / (window.innerHeight / 2);
    dx = Math.max(-1, Math.min(1, dx)); dy = Math.max(-1, Math.min(1, dy));
    $('#tap-look').style.transform = 'translate(' + (dx * 10).toFixed(1) + 'px,' + (dy * 6).toFixed(1) + 'px) rotate(' + (dx * 7).toFixed(1) + 'deg)';
  }
  function bindTapDoll() {
    var doll = $('#tap-doll'), down = null;
    function local(e) { var r = $('#tap-stage').getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    doll.addEventListener('pointerdown', function (e) {
      down = { x: e.clientX, y: e.clientY, dist: 0, petted: false, t: Date.now() };
      try { doll.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    });
    doll.addEventListener('pointermove', function (e) {
      if (!down) return;
      down.dist += Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y);
      down.x = e.clientX; down.y = e.clientY;
      if (state.tap) state.tap.lastTouch = Date.now();
      if (down.dist > 220 && !down.petted) { down.petted = true; var q = local(e); petDoll(q.x, q.y); }
      else if (down.petted && down.dist > 220 + 260) { down.dist = 220; var q2 = local(e); tapHearts(q2.x, q2.y, 2, 1.5); }
    });
    function up(e) {
      if (!down) return;
      var wasPet = down.petted || down.dist > 40;
      down = null;
      if (!wasPet) { var q = local(e); pokeDoll(q.x, q.y); }
    }
    doll.addEventListener('pointerup', up);
    doll.addEventListener('pointercancel', function () { down = null; });
    // 键盘：回车 / 空格 也能戳
    doll.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); var p = stagePoint($('#tap-stage')); pokeDoll(p.x, p.y - 40); }
    });
    doll.addEventListener('click', function (e) { e.preventDefault(); });
    $('#tap-page').addEventListener('pointermove', tapLook);
    // 隐藏款取名字
    $('#tap-name-btn').addEventListener('click', function () {
      var f = $('#tap-name-form'), info = (state.tap && state.tap.info) || {};
      f.hidden = !f.hidden;
      if (!f.hidden) { $('#tap-pet').value = info.pet || ''; $('#tap-me').value = info.me || ''; $('#tap-name-note').textContent = t('nameNote'); $('#tap-pet').focus(); }
    });
    $('#tap-name-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var st = state.tap; if (!st || !st.info.code) return;
      var btn = $('#tap-name-save'); btn.disabled = true;
      var fail = function () { btn.disabled = false; $('#tap-name-note').textContent = t('nameFail'); };
      state.api.nameCard(st.info.code, $('#tap-pet').value, $('#tap-me').value).then(function (r) {
        btn.disabled = false;
        if (!r || r.status !== 'ok') { fail(); return; }
        st.info.pet = r.pet; st.info.me = r.me;
        $('#tap-name-form').hidden = true;
        renderTapTexts();
        say(r.pet ? namedLine(st.id, r.pet) : t('nameSaved'));
        var pt = stagePoint($('#tap-stage')); tapHearts(pt.x, pt.y - 40, 6, 1.3);
      }, fail);
    });
  }

  /* ================= 合成 / 分解 / 积分 / 养成 =================
   *  规则在数据库（upgrade-03-game.sql）里判断，这里只负责显示和动画
   * ============================================================ */
  var LOVE_STEPS = [0, 15, 40, 80, 140, 220, 320, 450, 600, 800];
  function loveInfo(love) {
    love = love || 0;
    var lv = 1;
    for (var i = 0; i < LOVE_STEPS.length; i++) if (love >= LOVE_STEPS[i]) lv = i + 1;
    var lo = LOVE_STEPS[lv - 1], hi = LOVE_STEPS[lv];
    return { lv: lv, pct: hi ? Math.round((love - lo) / (hi - lo) * 100) : 100 };
  }
  function stars(n) { return new Array((n || 1) + 1).join('★'); }
  function starTag(n) { return n > 1 ? '<span class="star-tag s' + n + '">' + stars(n) + '</span>' : ''; }
  function gameOn() { return !!(state.api && state.api.gameState && state.game && state.gameCols); }
  function canName(id, st) { return !!SECRETS[id] || (st || 1) >= 2; }
  function canChat(id, st) { return SECRETS[id] ? true : (st || 1) >= 2; }
  function rowState(r) { return r.state || 'active'; }
  function myCards(id) {
    return (state.cards || []).filter(function (r) { return r.doll_id === id && rowState(r) === 'active'; })
      .sort(function (a, b) { return (b.stars || 1) - (a.stars || 1) || (b.love || 0) - (a.love || 0) || (a.activated_at < b.activated_at ? -1 : 1); });
  }
  var ITEM_SVG = {
    cookie: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="15" fill="#e9b26b"/><circle cx="20" cy="20" r="15" fill="none" stroke="#c98a44" stroke-width="2"/><circle cx="14" cy="15" r="2.4" fill="#6b3f22"/><circle cx="24" cy="13" r="2" fill="#6b3f22"/><circle cx="25" cy="24" r="2.6" fill="#6b3f22"/><circle cx="15" cy="25" r="2" fill="#6b3f22"/></svg>',
    milk: '<svg viewBox="0 0 40 40"><path d="M14 9h12v5l3 5v15a3 3 0 0 1-3 3H14a3 3 0 0 1-3-3V19l3-5z" fill="#fff" stroke="#1f2a48" stroke-width="2" stroke-linejoin="round"/><path d="M11 23h18v11a3 3 0 0 1-3 3H14a3 3 0 0 1-3-3z" fill="#ff9fbd"/><rect x="14" y="5" width="12" height="5" rx="1.5" fill="#ff7aa2"/></svg>',
    cake: '<svg viewBox="0 0 40 40"><path d="M7 22 33 15v16H7z" fill="#ffe9c7" stroke="#1f2a48" stroke-width="2" stroke-linejoin="round"/><path d="M7 22 33 15v5L7 27z" fill="#fff"/><path d="M7 27h26" stroke="#ff7aa2" stroke-width="3"/><circle cx="27" cy="11" r="3.5" fill="#ec4f7c"/></svg>',
    yarn: '<svg viewBox="0 0 40 40"><circle cx="19" cy="20" r="13" fill="#9fc5ff" stroke="#1f2a48" stroke-width="2"/><path d="M9 14c6 2 13 9 15 18M12 28c4-6 11-12 19-12M17 7c-2 7 0 16 7 24" fill="none" stroke="#5b8def" stroke-width="2"/><path d="M31 27c4 2 4 6 2 9" fill="none" stroke="#1f2a48" stroke-width="2" stroke-linecap="round"/></svg>',
    bubbles: '<svg viewBox="0 0 40 40"><circle cx="15" cy="22" r="9" fill="#e1f1ff" stroke="#7fb6ff" stroke-width="2"/><circle cx="28" cy="13" r="6" fill="#ffe2eb" stroke="#ff9fbd" stroke-width="2"/><circle cx="29" cy="29" r="4" fill="#fff6c9" stroke="#ffd84d" stroke-width="2"/><circle cx="12" cy="19" r="2" fill="#fff"/></svg>',
    kite: '<svg viewBox="0 0 40 40"><path d="M20 4 32 16 20 28 8 16z" fill="#ffd84d" stroke="#1f2a48" stroke-width="2" stroke-linejoin="round"/><path d="M20 4v24M8 16h24" stroke="#ec4f7c" stroke-width="1.6"/><path d="M20 28c-2 3 2 4 0 7s2 3 1 4" fill="none" stroke="#1f2a48" stroke-width="1.6" stroke-linecap="round"/></svg>'
  };
  function itemIcon(it) { return it.kind === 'bg' ? '<span class="bg-swatch bg-' + it.id + '"></span>' : ITEM_SVG[it.id] || ''; }
  function shopList() { return state.shop || window.GAME_RULES.shop; }

  function loadGame() {
    if (!state.user || !state.api || !state.api.gameState) { state.game = null; renderWallet(); return Promise.resolve(); }
    var p1 = state.api.gameState().then(function (g) { state.game = g && g.status === 'ok' ? g : null; }, function () { state.game = null; });
    var p2 = state.shop ? Promise.resolve() : state.api.shopItems().then(function (l) { state.shop = l; }, function () { /* ignore */ });
    return Promise.all([p1, p2]).then(renderWallet);
  }
  function renderWallet() {
    var g = gameOn() ? state.game : null;
    $('#wallet-card').hidden = !g;
    if (!g) return;
    $('#wallet-points').textContent = g.points;
    var cb = $('#btn-checkin');
    cb.disabled = !g.can_checkin;
    cb.textContent = g.can_checkin ? t('checkin', { n: window.GAME_RULES.checkin }) : t('checkedIn');
    renderLetterBtn();
    renderAppCard(); renderHomeApp();
  }
  function setPoints(n, delta) {
    if (!state.game || n == null) return;
    state.game.points = n;
    renderWallet();
    if (delta) {
      var pop = $('#wallet-pop');
      pop.textContent = (delta > 0 ? '+' : '') + delta;
      pop.className = 'wallet-pop ' + (delta > 0 ? 'up' : 'down');
      void pop.offsetWidth; pop.classList.add('show');
    }
  }
  function reloadCards() { return loadOwned().then(function () { if (state.page === 'collection') renderCollection(); }); }

  /* ---------- 某一只的面板 ---------- */
  function openSheet(id, sel) {
    state.sheet = { id: id, sel: sel || null, picker: null };
    renderSheet();
    $('#modal-sheet').hidden = false;
  }
  function sheetCur() {
    var s = state.sheet, list = myCards(s.id);
    return list.filter(function (c) { return c.code === s.sel; })[0] || list[0] || null;
  }
  function renderSheet() {
    var s = state.sheet; if (!s) return;
    var id = s.id, d = ALL[id], sec = SECRETS[id], list = myCards(id), cur = sheetCur();
    var close = '<button class="modal-close" data-close aria-label="Close"><svg class="ico" aria-hidden="true"><use href="#i-close"/></svg></button>';
    if (!cur) {
      $('#sheet-box').innerHTML = close + '<div class="sheet-stage gone" id="sheet-stage" style="--doll-soft:' + d.color + '">' + dollImg(d, 'sheet-img') + '</div><h3>' + esc(L(d.name)) + '</h3><p class="sheet-sub">' + esc(t('goneTile')) + '</p><div class="sheet-picker" id="sheet-picker"></div>';
      return;
    }
    s.sel = cur.code;
    var st = cur.stars || 1, li = loveInfo(cur.love), game = gameOn();
    var html = close +
      '<div class="sheet-stage st-' + st + (cur.bg ? ' bg-' + cur.bg : '') + '" id="sheet-stage" style="--doll-soft:' + d.color + '">' + dollImg(d, 'sheet-img') +
      '<div class="sheet-bubble" id="sheet-bubble"></div></div>' +
      '<h3 class="sheet-name">' + esc(cur.pet_name || L(d.name)) + ' ' + starTag(st) + '</h3>' +
      '<p class="sheet-sub">' + esc((cur.pet_name ? L(d.name) + ' · ' : '') + L(d.title)) + '</p>';
    if (game) html += '<div class="love"><span>' + esc(t('loveLv', { lv: li.lv })) + '</span><div class="love-bar"><i style="width:' + li.pct + '%"></i></div></div>';
    if (list.length > 1) {
      html += '<p class="sheet-copies-h">' + esc(t('copiesN', { n: list.length })) + '</p><div class="copies">' + list.map(function (c) {
        return '<button class="copy' + (c.code === cur.code ? ' on' : '') + '" data-copy="' + esc(c.code) + '">' + stars(c.stars) +
          (game ? '<small>Lv' + loveInfo(c.love).lv + '</small>' : '') + '</button>';
      }).join('') + '</div>';
    }
    html += '<div class="sheet-actions">';
    if (game) {
      html += '<button class="act" data-act="play">' + ITEM_SVG.yarn + '<span>' + esc(t('toPlay')) + '</span></button>' +
        '<button class="act" data-act="bg"><span class="bg-swatch bg-' + (cur.bg || 'bg_meadow') + '"></span><span>' + esc(t('actBg')) + '</span></button>';
    }
    if (canName(id, st) && state.api.nameCard) html += '<button class="act" data-act="name"><svg class="ico" aria-hidden="true"><use href="#i-heart"/></svg><span>' + esc(t('actName')) + '</span></button>';
    if (game) html += '<button class="act' + (canChat(id, st) ? '' : ' locked') + '" data-act="chat"><svg class="ico" aria-hidden="true"><use href="#' + (canChat(id, st) ? 'i-cloud' : 'i-lock') + '"/></svg><span>' + esc(t('actChat')) + '</span></button>';
    if (sec) html += '<button class="act act-gold" data-act="cert"><svg class="ico" aria-hidden="true"><use href="#i-star"/></svg><span>' + esc(t('actCert')) + '</span></button>';
    html += '<button class="act" data-act="preview"><svg class="ico" aria-hidden="true"><use href="#i-star"/></svg><span>' + esc(t('actPreview')) + '</span></button>';
    if (DESK) html += '<button class="act" data-act="desk"><svg class="ico" aria-hidden="true"><use href="#i-heart"/></svg><span>' + esc(t('actDesk')) + '</span></button>';
    if (game && !sec) html += '<button class="act act-danger" data-act="shred"><svg class="ico" aria-hidden="true"><use href="#i-close"/></svg><span>' + esc(t('actShred')) + '</span></button>';
    html += '</div><div class="sheet-picker" id="sheet-picker"></div>';
    if (game) {
      var by = { 1: 0, 2: 0, 3: 0 };
      list.forEach(function (c) { by[c.stars || 1]++; });
      var merge = '';
      [1, 2].forEach(function (k) {
        if (by[k] >= 3) merge += '<button class="btn btn-buy merge-btn" data-merge="' + k + '">' + esc(t('mergeCan', { s: k, t: k + 1 })) + '</button>';
        else if (by[k] > 0) merge += '<p class="merge-need">' + esc(t('mergeNeed', { n: 3 - by[k], s: k, t: k + 1 })) + '</p>';
      });
      if (!merge && by[3]) merge = '<p class="merge-need">' + esc(t('mergeMax')) + '</p>';
      html += '<div class="merge-box">' + merge + '</div>';
      var ladder = sec ? [['unlockS1', 1], ['unlockS2', 2], ['unlockS3', 3]] : [['unlock2', 2], ['unlock3', 3]];
      html += '<div class="ladder"><b>' + esc(t('unlockTitle')) + '</b>' + ladder.map(function (x) {
        return '<p class="' + (st >= x[1] ? 'on' : '') + '">' + esc(t(x[0])) + '</p>';
      }).join('') + '</div>';
    }
    $('#sheet-box').innerHTML = html;
    if (s.picker) renderPicker(s.picker);
  }
  function sheetSay(text) {
    var b = $('#sheet-bubble'); if (!b) return;
    b.textContent = text;
    b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
  }
  function sheetHearts(n, icon) {
    var stg = $('#sheet-stage'); if (!stg) return;
    var cur = sheetCur(), p = persona(cur ? cur.doll_id : 'dog');
    floatUp(stg, stg.clientWidth / 2, stg.clientHeight * .55, n, { icon: icon || 'i-heart', color: [p.heart, '#ffd84d', '#ff7aa2'], mix: true });
  }
  function renderPicker(kind) {
    var s = state.sheet, cur = sheetCur(), box = $('#sheet-picker'); if (!box) return;
    if (kind && kind.indexOf('msg:') === 0) { box.innerHTML = '<p class="picker-note">' + esc(kind.slice(4)) + '</p>'; return; }
    if (!cur) return;
    s.picker = kind;
    var d = ALL[cur.doll_id], h = '';
    if (kind === 'food' || kind === 'toy') {
      h = '<div class="items">' + shopList().filter(function (it) { return it.kind === kind; }).map(function (it) {
        var poor = state.game && state.game.points < it.price;
        return '<button class="item' + (poor ? ' poor' : '') + '" data-give="' + it.id + '">' + itemIcon(it) + '<b>' + esc(t('it_' + it.id)) + '</b><small>' + it.price + ' · ' + esc(t('loveGain', { n: it.love })) + '</small></button>';
      }).join('') + '</div>';
    } else if (kind === 'bg') {
      var own = (state.game && state.game.bgs) || [];
      h = '<div class="items">' + '<button class="item' + (!cur.bg ? ' on' : '') + '" data-setbg=""><span class="bg-swatch"></span><b>' + esc(t('noBg')) + '</b></button>' +
        own.map(function (bid) {
          return '<button class="item' + (cur.bg === bid ? ' on' : '') + '" data-setbg="' + bid + '"><span class="bg-swatch bg-' + bid + '"></span><b>' + esc(t('it_' + bid)) + '</b></button>';
        }).join('') + '</div><button class="link-btn" data-open-shop>' + esc(t('moreBg')) + '</button>';
    } else if (kind === 'name') {
      h = '<form class="tap-name-form" id="sheet-name-form"><input id="sheet-pet" maxlength="20" placeholder="' + esc(t('petLabel')) + '" value="' + esc(cur.pet_name || '') + '" />' +
        '<input id="sheet-me" maxlength="20" placeholder="' + esc(t('mePh')) + '" value="' + esc(cur.owner_name || '') + '" />' +
        '<button class="btn btn-primary" type="submit">' + esc(t('nameSave')) + '</button><p class="tap-name-note">' + esc(t('nameNote')) + '</p></form>';
    } else if (kind === 'chat') {
      var st = cur.stars || 1;
      h = '<p class="picker-note">' + esc(t('chatLocked', { need: '2★' })) + '</p>';
    } else if (kind === 'shred') {
      var gain = window.GAME_RULES.shred[cur.stars || 1];
      h = '<p class="picker-note">' + esc(t('shredConfirm', { s: cur.stars || 1, name: L(d.name), p: gain })) + '</p>' +
        '<div class="confirm-row"><button class="btn btn-ghost" data-cancel>' + esc(t('cancel')) + '</button><button class="btn btn-danger" data-shred-yes>' + esc(t('shredYes')) + '</button></div>';
    } else if (kind && kind.indexOf('merge') === 0) {
      var k = Number(kind.slice(5));
      h = '<p class="picker-note">' + esc(t('mergeConfirm', { s: k, t: k + 1, name: L(d.name) })) + '</p>' +
        '<div class="confirm-row"><button class="btn btn-ghost" data-cancel>' + esc(t('cancel')) + '</button><button class="btn btn-buy" data-merge-yes="' + k + '">' + esc(t('mergeYes')) + '</button></div>';
    } else if (kind && kind.indexOf('msg:') === 0) {
      h = '<p class="picker-note">' + esc(kind.slice(4)) + '</p>';
    }
    box.innerHTML = h;
    $$('#sheet-box .act').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-act') === kind); });
  }
  function pickerMsg(text) { renderPicker('msg:' + text); }
  function failMsg(r) {
    var st = r && r.status;
    return st === 'not_enough' ? t('notEnough') : st === 'secret' ? t('shredSecret') : st === 'monthly_limit' ? t('couponMonthly') : t('netError');
  }
  function onSheetClick(e) {
    var s = state.sheet; if (!s) return;
    var el = e.target.closest('[data-copy],[data-act],[data-give],[data-setbg],[data-merge],[data-merge-yes],[data-shred-yes],[data-cancel],[data-open-shop]');
    if (!el) return;
    var cur = sheetCur(); if (!cur) return;
    if (el.hasAttribute('data-copy')) { s.sel = el.getAttribute('data-copy'); s.picker = null; renderSheet(); return; }
    if (el.hasAttribute('data-cancel')) { s.picker = null; $('#sheet-picker').innerHTML = ''; $$('#sheet-box .act').forEach(function (b) { b.classList.remove('on'); }); return; }
    if (el.hasAttribute('data-open-shop')) { $('#modal-sheet').hidden = true; openShop('bg'); return; }
    if (el.hasAttribute('data-act')) {
      var a = el.getAttribute('data-act');
      if (a === 'preview') { $('#modal-sheet').hidden = true; showTap(cur.doll_id, 'preview', { code: cur.code }); return; }
      if (a === 'play') { $('#modal-sheet').hidden = true; openPlay(); return; }
      if (a === 'chat' && canChat(cur.doll_id, cur.stars || 1)) { openChat(cur); return; }
      if (a === 'cert') { openCert(cur); return; }
      if (a === 'desk' && DESK) { DESK.petOnDesktop(cur.doll_id); toast(t('deskSent')); return; }
      if (s.picker === a) { s.picker = null; $('#sheet-picker').innerHTML = ''; el.classList.remove('on'); return; }
      renderPicker(a); return;
    }
    if (el.hasAttribute('data-merge')) { renderPicker('merge' + el.getAttribute('data-merge')); return; }
    if (el.hasAttribute('data-give')) {
      var id = el.getAttribute('data-give'), it = shopList().filter(function (x) { return x.id === id; })[0];
      if (state.game && it && state.game.points < it.price) { el.classList.add('shake'); setTimeout(function () { el.classList.remove('shake'); }, 400); pickerMsgKeep(t('notEnough')); return; }
      el.disabled = true;
      state.api.giveItem(cur.code, id).then(function (r) {
        el.disabled = false;
        if (!r || r.status !== 'ok') { pickerMsgKeep(failMsg(r)); return; }
        cur.love = r.love; setPoints(r.points, -(it ? it.price : 0));
        var kind = it ? it.kind : 'food';
        renderSheet();
        sheetSay(pickOne(t(kind === 'food' ? 'eatLines' : 'playLines')));
        sheetHearts(6);
        renderPicker(kind);
      }, function () { el.disabled = false; pickerMsgKeep(t('netError')); });
      return;
    }
    if (el.hasAttribute('data-setbg')) {
      var bid = el.getAttribute('data-setbg') || null;
      state.api.setBg(cur.code, bid).then(function (r) {
        if (!r || r.status !== 'ok') { pickerMsgKeep(failMsg(r)); return; }
        cur.bg = bid; renderSheet(); renderPicker('bg'); sheetHearts(3, 'i-star');
      }, function () { pickerMsgKeep(t('netError')); });
      return;
    }
    if (el.hasAttribute('data-shred-yes')) {
      el.disabled = true;
      var stage = $('#sheet-stage'); stage.classList.add('shredding');
      var gain = window.GAME_RULES.shred[cur.stars || 1];
      setTimeout(function () {
        state.api.shred(cur.code).then(function (r) {
          if (!r || r.status !== 'ok') { stage.classList.remove('shredding'); pickerMsgKeep(failMsg(r)); return; }
          setPoints(r.points, r.gained || gain);
          cur.state = 'shredded';
          s.sel = null; s.picker = null;
          reloadCards().then(function () { renderSheet(); pickerMsg(t('shredDone', { p: r.gained || gain })); });
        }, function () { stage.classList.remove('shredding'); pickerMsgKeep(t('netError')); });
      }, 900);
      return;
    }
    if (el.hasAttribute('data-merge-yes')) {
      var k = Number(el.getAttribute('data-merge-yes'));
      var three = myCards(cur.doll_id).filter(function (c) { return (c.stars || 1) === k; }).slice(0, 3);
      if (three.length < 3) return;
      el.disabled = true;
      var stg = $('#sheet-stage'); stg.classList.add('merging');
      var dd = ALL[cur.doll_id];
      stg.insertAdjacentHTML('beforeend', [0, 1, 2].map(function (i) { return '<img class="merge-ghost g' + i + '" src="' + esc(dd.img) + '" alt="">'; }).join(''));
      state.api.merge(three.map(function (c) { return c.code; })).then(function (r) {
        setTimeout(function () {
          if (!r || r.status !== 'ok') { renderSheet(); pickerMsgKeep(failMsg(r)); return; }
          s.sel = r.code; s.picker = null;
          reloadCards().then(function () {
            renderSheet();
            mergeCeremony(cur.doll_id, r.stars, function () {
              var st2 = $('#sheet-stage'); if (st2) st2.classList.add('merged-flash');
              sheetSay(t('mergeDone', { name: L(dd.name), s: r.stars }));
              sheetHearts(10, 'i-star');
            });
          });
        }, 650);
      }, function () { renderSheet(); pickerMsgKeep(t('netError')); });
    }
  }
  /* ---------- 升星仪式：三只绕圈靠拢 → 一道光 → 新的一只弹出来 → 星星一颗颗亮 ---------- */
  function cerSfx(n, k) { if (window.Playground && window.Playground.sfx) window.Playground.sfx(n, k); }
  function mergeCeremony(id, toStars, done) {
    var d = ALL[id]; if (!d) { if (done) done(); return; }
    var sec = !!SECRETS[id], gold = toStars >= 3 || sec;
    var src = 'images/cutouts-realistic/' + id + '.webp', fb = 'this.onerror=null;this.src=\'' + d.img + '\'';
    var ladderKey = (sec ? 'unlockS' : 'unlock') + toStars;
    var unlock = I18N[state.lang] && I18N[state.lang][ladderKey] ? t(ladderKey) : '';
    var said = persona(id).say.rise;
    var rise = said && said.length ? said[Math.floor(Math.random() * said.length)] : (function (a) { return a[Math.floor(Math.random() * a.length)]; })(t('riseLines'));
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var ov = document.createElement('div');
    ov.className = 'cer ' + (gold ? 'cer-gold' : 'cer-silver') + (sec ? ' cer-secret' : '');
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    ov.innerHTML =
      '<div class="cer-bg"></div><div class="cer-rays"></div>' +
      '<div class="cer-stage">' +
        [0, 1, 2].map(function (i) { return '<img class="cer-g" data-i="' + i + '" src="' + src + '" onerror="' + fb + '" alt="" draggable="false">'; }).join('') +
        '<div class="cer-core"></div><div class="cer-ring"></div><div class="cer-ring r2"></div>' +
        '<div class="cer-halo"></div>' +
        '<img class="cer-new" src="' + src + '" onerror="' + fb + '" alt="" draggable="false">' +
        '<div class="cer-sparks"></div>' +
      '</div>' +
      '<div class="cer-stars">' + Array.apply(null, Array(toStars)).map(function () { return '<i>★</i>'; }).join('') + '</div>' +
      '<div class="cer-text">' +
        '<p class="cer-sub">' + esc(t('cerSub')) + '</p>' +
        '<h2>' + esc(L(d.name)) + ' <span>' + toStars + '★</span></h2>' +
        '<p class="cer-say">“' + esc(rise) + '”</p>' +
        (unlock ? '<p class="cer-unlock">' + esc(unlock) + '</p>' : '') +
        '<button class="btn btn-buy cer-ok" type="button">' + esc(t('cerOk')) + '</button>' +
      '</div>';
    document.body.appendChild(ov);
    var stage = ov.querySelector('.cer-stage'), gs = ov.querySelectorAll('.cer-g'), timers = [], raf = 0, closed = false;
    function later(fn, ms) { timers.push(setTimeout(fn, reduce ? Math.min(ms, 200) : ms)); }
    requestAnimationFrame(function () { ov.classList.add('on'); });

    // 三只：先落下来，再一边绕圈一边往中间靠，越来越亮
    var T0 = null, DROP = 700, ORBIT = 1500;
    function frame(now) {
      if (closed) return;
      if (T0 == null) T0 = now;
      var el = now - T0, R = Math.min(stage.clientWidth, 340) * .36;
      for (var i = 0; i < 3; i++) {
        var g = gs[i], base = -Math.PI / 2 + i * Math.PI * 2 / 3, x, y, sc, op = 1, br = 1;
        var di = Math.min(1, Math.max(0, (el - i * 120) / 520));
        if (el < DROP + 240) {
          var e = 1 - Math.pow(1 - di, 3);
          x = Math.cos(base) * R; y = Math.sin(base) * R - (1 - e) * 160; sc = .62; op = di;
        } else {
          var p = Math.min(1, (el - DROP - 240) / ORBIT), ease = p * p * (3 - 2 * p), acc = p * p;
          var ang = base + acc * Math.PI * 1.6, rr = R * (1 - ease);
          x = Math.cos(ang) * rr; y = Math.sin(ang) * rr; sc = .62 - ease * .3; br = 1 + ease * 2.2;
          op = p > .92 ? (1 - p) / .08 : 1;
        }
        g.style.opacity = op.toFixed(3);
        g.style.filter = 'brightness(' + br.toFixed(2) + ') drop-shadow(0 0 ' + (br * 8).toFixed(0) + 'px rgba(255,255,255,' + Math.min(.9, (br - 1) / 2).toFixed(2) + '))';
        g.style.transform = 'translate(-50%,-50%) translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + sc.toFixed(3) + ')';
      }
      if (el < DROP + 240 + ORBIT) raf = requestAnimationFrame(frame);
    }
    if (reduce) Array.prototype.forEach.call(gs, function (g) { g.style.display = 'none'; }); else raf = requestAnimationFrame(frame);
    later(function () { ov.classList.add('converge'); cerSfx('rise'); }, DROP + 240);
    later(function () {
      ov.classList.add('bloom'); cerSfx('bloom'); if (navigator.vibrate) { try { navigator.vibrate([20, 40, 30]); } catch (e) { /* ignore */ } }
      var sp = ov.querySelector('.cer-sparks'), html = '';
      for (var k = 0; k < 22; k++) {
        var a = Math.random() * Math.PI * 2, r = 90 + Math.random() * 110;
        html += '<i style="--x:' + (Math.cos(a) * r).toFixed(0) + 'px;--y:' + (Math.sin(a) * r).toFixed(0) + 'px;--d:' + (Math.random() * .25).toFixed(2) + 's;--s:' + (.5 + Math.random() * .9).toFixed(2) + '"></i>';
      }
      sp.innerHTML = html;
    }, DROP + 240 + ORBIT - 80);
    var starAt = DROP + 240 + ORBIT + 450;
    Array.prototype.forEach.call(ov.querySelectorAll('.cer-stars i'), function (s, k) { later(function () { s.classList.add('lit'); cerSfx('star', k); }, starAt + k * 260); });
    later(function () { ov.classList.add('done'); var b = ov.querySelector('.cer-ok'); if (b) b.focus({ preventScroll: true }); }, starAt + toStars * 260 + 250);

    function close() {
      if (closed) return; closed = true;
      document.removeEventListener('keydown', onKey);
      cancelAnimationFrame(raf); timers.forEach(clearTimeout);
      ov.classList.add('out');
      setTimeout(function () { ov.remove(); }, 380);
      if (done) done();
      if (state.page === 'play' && window.Playground) { try { window.Playground.stop(); window.Playground.start(); } catch (e) { /* ignore */ } }
    }
    ov.querySelector('.cer-ok').addEventListener('click', close);
    function onKey(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);
    // 动画没放完之前点背景：直接跳到结尾
    ov.addEventListener('click', function (e) {
      if (e.target.closest('.cer-ok') || ov.classList.contains('done')) return;
      timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(raf);
      ov.classList.add('converge', 'bloom', 'done', 'skip');
      Array.prototype.forEach.call(ov.querySelectorAll('.cer-stars i'), function (s) { s.classList.add('lit'); });
      ov.querySelector('.cer-ok').focus({ preventScroll: true });
    });
    return ov;
  }
  function pickerMsgKeep(text) {
    var box = $('#sheet-picker'); if (!box) return;
    var p = box.querySelector('.picker-err');
    if (!p) { p = document.createElement('p'); p.className = 'picker-err'; box.insertBefore(p, box.firstChild); }
    p.textContent = text;
  }
  function onSheetSubmit(e) {
    if (e.target.id !== 'sheet-name-form') return;
    e.preventDefault();
    var cur = sheetCur(); if (!cur) return;
    state.api.nameCard(cur.code, $('#sheet-pet').value, $('#sheet-me').value).then(function (r) {
      if (!r || r.status !== 'ok') { pickerMsgKeep(t('nameFail')); return; }
      cur.pet_name = r.pet; cur.owner_name = r.me;
      state.sheet.picker = null; renderSheet();
      sheetSay(r.pet ? t('nameSaved') + ' · ' + r.pet : t('nameSaved')); sheetHearts(6);
    }, function () { pickerMsgKeep(t('nameFail')); });
  }

  /* ---------- 商店 ---------- */
  function openShop(tab) { state.shopTab = tab || 'bg'; renderShop(); $('#modal-shop').hidden = false; }
  function renderShop() {
    var tab = state.shopTab, own = (state.game && state.game.bgs) || [];
    var tabs = ['food', 'toy', 'bg'].map(function (k) {
      return '<button class="tab' + (k === tab ? ' on' : '') + '" data-tab="' + k + '">' + esc(t(k === 'food' ? 'shopFood' : k === 'toy' ? 'shopToy' : 'shopBg')) + '</button>';
    }).join('');
    var items = shopList().filter(function (it) { return it.kind === tab; }).map(function (it) {
      var has = own.indexOf(it.id) >= 0;
      var btn = tab === 'bg' ? (has ? '<span class="owned">' + esc(t('owned')) + '</span>' : '<button class="btn btn-buy mini" data-buy="' + it.id + '">' + esc(t('buy')) + ' · ' + it.price + '</button>')
        : '<span class="price-pts">' + it.price + '</span>';
      return '<div class="shop-item">' + itemIcon(it) + '<b>' + esc(t('it_' + it.id)) + '</b>' +
        (it.love ? '<small>' + esc(t('loveGain', { n: it.love })) + '</small>' : '') + btn + '</div>';
    }).join('');
    $('#shop-box').innerHTML = '<button class="modal-close" data-close aria-label="Close"><svg class="ico" aria-hidden="true"><use href="#i-close"/></svg></button>' +
      '<h3>' + esc(t('shopTitle')) + '</h3><p class="shop-points">' + esc(t('walletTitle')) + ' <b>' + (state.game ? state.game.points : 0) + '</b></p>' +
      '<div class="tabs">' + tabs + '</div><div class="shop-grid">' + items + '</div><p class="picker-err" id="shop-msg"></p>' +
      (tab !== 'bg' ? '<p class="modal-tip">' + esc(t('shopNote')) + '</p>' : '');
  }
  function onShopClick(e) {
    var tb = e.target.closest('[data-tab]');
    if (tb) { state.shopTab = tb.getAttribute('data-tab'); renderShop(); return; }
    var b = e.target.closest('[data-buy]'); if (!b) return;
    var id = b.getAttribute('data-buy'), it = shopList().filter(function (x) { return x.id === id; })[0];
    b.disabled = true;
    state.api.buyBg(id).then(function (r) {
      if (!r || r.status !== 'ok') { b.disabled = false; $('#shop-msg').textContent = failMsg(r); return; }
      state.game.bgs = (state.game.bgs || []).concat(id);
      setPoints(r.points, -(it ? it.price : 0));
      renderShop();
      $('#shop-msg').textContent = t('bought');
    }, function () { b.disabled = false; $('#shop-msg').textContent = t('netError'); });
  }

  /* ---------- 优惠券 ---------- */
  function openCoupon() { renderCoupon([]); $('#modal-coupon').hidden = false; state.api.coupons().then(renderCoupon, function () { /* ignore */ }); }
  function renderCoupon(list) {
    var R = window.GAME_RULES.coupon, g = state.game || { points: 0, coupon_ok: true };
    var pct = Math.min(100, Math.round(g.points / R.cost * 100));
    var can = g.coupon_ok && g.points >= R.cost;
    $('#coupon-box').innerHTML = '<button class="modal-close" data-close aria-label="Close"><svg class="ico" aria-hidden="true"><use href="#i-close"/></svg></button>' +
      '<h3>' + esc(t('couponTitle')) + '</h3><p class="modal-tip">' + esc(t('couponText', { cost: R.cost, amt: money(R.amount) })) + '</p>' +
      '<div class="love coupon-prog"><span>' + g.points + ' / ' + R.cost + '</span><div class="love-bar"><i style="width:' + pct + '%"></i></div></div>' +
      '<button class="btn btn-buy" id="btn-redeem"' + (can ? '' : ' disabled') + '>' + esc(t('couponRedeem')) + '</button>' +
      (!g.coupon_ok ? '<p class="picker-note">' + esc(t('couponMonthly')) + '</p>' : '') +
      '<p class="picker-err" id="coupon-msg"></p>' +
      '<h4 class="coupon-h">' + esc(t('couponMine')) + '</h4>' +
      (list && list.length ? '<ul class="coupon-list">' + list.map(function (c) {
        return '<li><code>' + esc(c.code) + '</code><span>' + money(c.amount) + '</span>' + (c.redeemed_at ? '<small>' + esc(t('couponUsed')) + '</small>' : '<button class="link-btn" data-copy-code="' + esc(c.code) + '">' + esc(t('copy')) + '</button>') + '</li>';
      }).join('') + '</ul>' : '<p class="modal-tip">' + esc(t('couponNone')) + '</p>');
  }
  function onCouponClick(e) {
    var cc = e.target.closest('[data-copy-code]');
    if (cc) { var code = cc.getAttribute('data-copy-code'); try { navigator.clipboard.writeText(code); cc.textContent = t('copied'); } catch (err) { /* ignore */ } return; }
    if (!e.target.closest('#btn-redeem')) return;
    var b = $('#btn-redeem'); b.disabled = true;
    state.api.redeemCoupon().then(function (r) {
      if (!r || r.status !== 'ok') { $('#coupon-msg').textContent = failMsg(r); if (r && r.status === 'monthly_limit') state.game.coupon_ok = false; return; }
      state.game.coupon_ok = false;
      setPoints(r.points, -window.GAME_RULES.coupon.cost);
      state.api.coupons().then(function (l) { renderCoupon(l); $('#coupon-msg').textContent = t('couponGot', { code: r.code }); });
    }, function () { b.disabled = false; $('#coupon-msg').textContent = t('netError'); });
  }

  /* ---------- 首页名人堂 ---------- */
  function loadFame() {
    if (!state.api || !state.api.hallOfFame) return;
    state.api.hallOfFame().then(function (list) {
      list = (list || []).filter(function (r) { return ALL[r.doll_id]; });
      $('#fame').hidden = !list.length;
      $('#fame-list').innerHTML = list.map(function (r) {
        var d = ALL[r.doll_id];
        return '<div class="fame-item">' + dollImg(d) + '<b>' + esc(r.pet_name || L(d.name)) + ' ' + starTag(r.stars) + '</b><small>' + esc(L(d.name)) + (r.no ? ' · ' + esc(t('fameNo', { no: r.no })) : '') + '</small></div>';
      }).join('');
    });
  }

  /* ---------- 乐园（playground.js） ---------- */

  /* ---------- 做成 app：添加到桌面 + 通知 ---------- */
  var installEvt = null, swReg = null;
  var APP_HIDE = 'bdd_app_card_hide';
  function isStandalone() { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; }
  function isIOS() { return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  function pushCapable() { return !!(CFG.vapidPublicKey && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window); }
  function b64ToBytes(b64) {
    var s = (b64 + '===='.slice((b64.length + 3) % 4 + 1)).replace(/-/g, '+').replace(/_/g, '/'), raw = atob(s), out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }
  function registerSW() {
    if (window.BDD_NATIVE) return;   // App 里不用 service worker（离线和推送交给 App 本身）
    if (!('serviceWorker' in navigator) || !(location.protocol === 'https:' || location.hostname === 'localhost')) return;
    navigator.serviceWorker.register('sw.js').then(function (r) { swReg = r; renderAppCard(); renderHomeApp(); }, function () { /* ignore */ });
  }
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); installEvt = e; renderAppCard(); renderHomeApp(); });
  window.addEventListener('appinstalled', function () { installEvt = null; renderAppCard(); });
  function pushState() {
    if (!pushCapable() || !swReg) return Promise.resolve(null);
    if (Notification.permission === 'denied') return Promise.resolve('denied');
    return swReg.pushManager.getSubscription().then(function (sub) { return sub ? 'on' : 'off'; }, function () { return 'off'; });
  }
  /* ---------- 首页：引导把网站装成 App，再开启提醒（布兜兜主动找你、甜点烤好、被偷吃） ---------- */
  var HOME_APP_HIDE = 'bdd_home_app_hide';
  function iosSafari() { var u = navigator.userAgent; return isIOS() && /Safari/i.test(u) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA|MicroMessenger|Instagram|FBAN|FBAV|Line\//i.test(u); }
  function guideSteps(list) { return '<ol class="hga-steps">' + list.map(function (k, i) { return '<li><b>' + (i + 1) + '</b><span>' + esc(t(k)) + '</span></li>'; }).join('') + '</ol>'; }
  var SHARE_ICO = '<svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  // 返回 null = 什么都不用做了（已经装好、提醒也开了）
  function appGuideHTML(ps) {
    var standalone = isStandalone(), ios = isIOS(), canPushHere = pushCapable() && !!swReg && (!ios || standalone);
    var head = '<div class="hga-head"><b class="hga-title">' + esc(t(standalone ? 'hgaPushTitle' : 'hgaTitle')) + '</b>' +
      '<ul class="hga-perks"><li><i>💌</i>' + esc(t('hgaB1')) + '</li><li><i>🧁</i>' + esc(t('hgaB2')) + '</li><li><i>🚨</i>' + esc(t('hgaB3')) + '</li></ul></div>';
    var body = '';
    // 已经装成 App，或者电脑上（不用装也能收通知）：直接开提醒
    var desktop = !ios && !/Mobi|Android/i.test(navigator.userAgent);
    if (standalone || (desktop && canPushHere && !installEvt)) {
      if (ps === 'on') return null;
      if (ps === 'denied') body = '<p class="hga-note">' + esc(t('pushDenied')) + '</p>';
      else if (!state.user) body = '<p class="hga-note">' + esc(t('hgaLoginFirst')) + '</p><button class="btn btn-buy" type="button" data-hga="login">' + esc(t('hgaLogin')) + '</button>';
      else if (canPushHere) body = '<button class="btn btn-buy" type="button" data-hga="push">🔔 ' + esc(t('pushOn')) + '</button>';
      else return null;
    } else if (ios) {
      body = iosSafari()
        ? '<div class="hga-phone">' + SHARE_ICO + '</div>' + guideSteps(['hgaIOS1', 'hgaIOS2', 'hgaIOS3'])
        : '<p class="hga-note">' + esc(t('hgaSafari')) + '</p><div class="hga-url"><code>' + esc(siteBase()) + '</code><button class="btn mini" type="button" data-hga="copy">' + esc(t('hgaCopy')) + '</button></div>';
    } else {
      body = installEvt ? '<button class="btn btn-buy" type="button" data-hga="install">📲 ' + esc(t('hgaInstall')) + '</button><p class="hga-note">' + esc(t('hgaThen')) + '</p>'
                        : guideSteps(['hgaAnd1', 'hgaAnd2', 'hgaAnd3']);
      if (state.user && canPushHere && ps === 'off') body += '<button class="link-btn hga-alt" type="button" data-hga="push">' + esc(t('hgaPushNow')) + '</button>';
    }
    return head + body;
  }
  function renderHomeApp() {
    var box = $('#home-app'); if (!box) return;
    var hide = 0; try { hide = Number(localStorage.getItem(HOME_APP_HIDE)) || 0; } catch (e) { /* ignore */ }
    if (window.BDD_NATIVE || DESK || Date.now() < hide) { box.hidden = true; return; }
    pushState().then(function (ps) {
      var html = appGuideHTML(ps);
      if (!html) { box.hidden = true; return; }
      box.innerHTML = '<div class="hga card">' + html + '<button class="link-btn hga-later" type="button" data-hga="later">' + esc(t('installLater')) + '</button></div>';
      box.hidden = false;
    });
  }
  // 别的地方（比如甜品铺）点「开启提醒」：弹出同样的引导
  function appGuide() {
    pushState().then(function (ps) {
      var html = appGuideHTML(ps); if (!html) return;
      var old = $('#appguide-ov'); if (old) old.remove();
      var o = document.createElement('div'); o.id = 'appguide-ov'; o.className = 'hga-ov';
      o.innerHTML = '<div class="hga card"><button class="hga-x" type="button" data-hga="close" aria-label="×">×</button>' + html + '</div>';
      document.body.appendChild(o);
      o.addEventListener('click', function (e) { if (e.target === o) o.remove(); });
    });
  }
  function appNeedsSetup() { return pushState().then(function (ps) { return !window.BDD_NATIVE && !DESK && ps !== 'on' && ps !== 'denied' && !!appGuideHTML(ps); }); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-hga]'); if (!b) return;
    var a = b.getAttribute('data-hga'), card = b.closest('.hga');
    if (a === 'install' && installEvt) { installEvt.prompt(); installEvt.userChoice.then(function () { installEvt = null; renderHomeApp(); }); }
    if (a === 'push') enablePush(card);
    if (a === 'login') { var ov = $('#appguide-ov'); if (ov) ov.remove(); openCollection(); }
    if (a === 'copy') { var u = siteBase(); (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () { toast(t('hgaCopied')); }, function () { window.prompt('', u); }); }
    if (a === 'later') { try { localStorage.setItem(HOME_APP_HIDE, String(Date.now() + 7 * 86400000)); } catch (err) { /* ignore */ } $('#home-app').hidden = true; }
    if (a === 'close') { var o2 = $('#appguide-ov'); if (o2) o2.remove(); }
  });
  function renderAppCard() {
    var box = $('#app-card'); if (!box) return;
    var hide = 0; try { hide = Number(localStorage.getItem(APP_HIDE)) || 0; } catch (e) { /* ignore */ }
    var has = state.user && (state.cards || []).some(function (c) { return rowState(c) === 'active'; });
    if (window.BDD_NATIVE || !has || Date.now() < hide) { box.hidden = true; return; }
    var standalone = isStandalone(), ios = isIOS();
    pushState().then(function (ps) {
      var html = '', canInstall = !standalone && (installEvt || ios);
      var canPush = ps === 'off' && (!ios || standalone);
      if (canInstall) {
        html += '<b class="app-title">' + esc(t('installTitle')) + '</b><p>' + esc(t('installText')) + '</p>';
        html += ios ? '<p class="app-ios"><svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' + esc(t('installIOS')) + '</p>'
          : '<button class="btn btn-buy mini" data-app="install">' + esc(t('installBtn')) + '</button>';
        if (ios && pushCapable()) html += '<p class="app-note">' + esc(t('pushIOS')) + '</p>';
      } else if (canPush) {
        html += '<b class="app-title">' + esc(t('pushAsk')) + '</b><button class="btn btn-buy mini" data-app="push">' + esc(t('pushOn')) + '</button>';
      } else { box.hidden = true; return; }
      html += '<button class="link-btn app-later" data-app="later">' + esc(t('installLater')) + '</button>';
      box.innerHTML = html; box.hidden = false;
    });
  }
  function enablePush(target) {
    var box = target || $('#app-card');
    Notification.requestPermission().then(function (perm) {
      if (perm !== 'granted') { box.innerHTML = '<p>' + esc(t('pushDenied')) + '</p>'; return; }
      return swReg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(CFG.vapidPublicKey) }).then(function (sub) {
        return state.api.savePush(sub, state.lang);
      }).then(function () { box.innerHTML = '<p class="app-done">' + esc(t('pushDone')) + '</p>'; setTimeout(function () { box.hidden = true; renderHomeApp(); var o = $('#appguide-ov'); if (o) o.remove(); }, 3000); });
    }).catch(function () { box.innerHTML = '<p>' + esc(t('netError')) + '</p>'; });
  }
  function onAppCard(e) {
    var b = e.target.closest('[data-app]'); if (!b) return;
    var a = b.getAttribute('data-app');
    if (a === 'install' && installEvt) { installEvt.prompt(); installEvt.userChoice.then(function () { installEvt = null; renderAppCard(); }); }
    if (a === 'push') enablePush();
    if (a === 'later') { try { localStorage.setItem(APP_HIDE, String(Date.now() + 14 * 86400000)); } catch (err) { /* ignore */ } $('#app-card').hidden = true; }
  }

  /* ---------- 隐私政策 / 退换政策 / 条款（内容在 legal.js） ---------- */
  var LEGAL_PAGES = ['privacy', 'returns', 'terms'];
  function openLegal(kind, keepScroll) {
    var LG = window.LEGAL; if (!LG || !LG[kind]) return;
    state.legal = kind;
    if (!keepScroll) show('legal'); else { $$('.page').forEach(function (p) { p.classList.remove('active'); }); $('#page-legal').classList.add('active'); state.page = 'legal'; }
    $('#legal-body').innerHTML = L(LG[kind]) + '<p class="legal-date">' + esc(t('lgUpdated', { d: L(LG.updated) })) + '</p>';
    setActiveNav(null);
  }
  function legalFromHash() { var h = location.hash.replace('#', ''); return LEGAL_PAGES.indexOf(h) > -1 ? h : null; }

  /* ---------- 删除账号（商店要求 App 里能自己删） ---------- */
  function openDeleteAccount() {
    var ov = overlay('del-ov',
      '<h3 class="del-title">' + esc(t('delTitle')) + '</h3><p class="del-body">' + esc(t('delBody')) + '</p>' +
      '<p class="del-msg" aria-live="polite"></p>' +
      '<div class="del-actions"><button class="btn" type="button" data-ov-close>' + esc(t('delNo')) + '</button>' +
      '<button class="btn btn-danger" type="button" data-del-yes>' + esc(t('delYes')) + '</button></div>');
    var yes = ov.querySelector('[data-del-yes]');
    yes.addEventListener('click', function () {
      yes.disabled = true;
      (state.api.removeAvatarFile ? state.api.removeAvatarFile().catch(function () { /* ignore */ }) : Promise.resolve()).then(function () { return state.api.deleteAccount(); }).then(function () {
        ov.close(); toast(t('delDone'));
        try { localStorage.removeItem(PENDING_KEY); } catch (e) { /* ignore */ }
        location.hash = '#home';
      }, function (err) {
        yes.disabled = false;
        ov.querySelector('.del-msg').textContent = t('delFail') + (err && err.message ? ' (' + err.message + ')' : '');
      });
    });
  }

  /* ---------- AI 聊天 ---------- */
  function overlay(cls, html) {
    var ov = document.createElement('div');
    ov.className = 'ov ' + cls; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    ov.innerHTML = '<div class="ov-mask" data-ov-close></div><div class="ov-box">' + html + '</div>';
    document.body.appendChild(ov);
    requestAnimationFrame(function () { ov.classList.add('on'); });
    function close() {
      if (!ov.parentNode) return;
      document.removeEventListener('keydown', onKey);
      ov.classList.remove('on'); setTimeout(function () { ov.remove(); }, 250);
      if (ov.onClose) ov.onClose();
    }
    function onKey(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);
    ov.addEventListener('click', function (e) { if (e.target.closest('[data-ov-close]')) close(); });
    ov.close = close;
    return ov;
  }
  function chatName(card) { return card.pet_name || L(ALL[card.doll_id].name); }
  function openChat(card) {
    var d = ALL[card.doll_id], st = card.stars || 1, name = chatName(card);
    var ov = overlay('chat-ov' + (SECRETS[card.doll_id] ? ' chat-secret' : ''),
      '<header class="chat-head"><button class="chat-x" data-ov-close aria-label="' + esc(t('chatClose')) + '"><svg class="ico" aria-hidden="true"><use href="#i-close"/></svg></button>' +
        '<span class="chat-ava" style="--doll-soft:' + d.color + '">' + dollImg(d, 'chat-ava-img') + '</span>' +
        '<div class="chat-who"><b>' + esc(name) + ' ' + starTag(st) + '</b><small id="chat-left"></small></div>' +
        '<button class="chat-mem-btn" type="button" data-mem aria-expanded="false"><svg class="ico" aria-hidden="true"><use href="#i-heart"/></svg><span>' + esc(t('memBtn')) + '</span></button></header>' +
      '<div class="chat-mem" id="chat-mem" hidden></div>' +
      '<div class="chat-list" id="chat-list" aria-live="polite"></div>' +
      '<form class="chat-form" id="chat-form" autocomplete="off"><input id="chat-input" maxlength="300" placeholder="' + esc(t('chatPh')) + '" enterkeyhint="send" />' +
        '<button class="chat-send" type="submit" aria-label="' + esc(t('chatSend')) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12 20 4l-4 16-4-7z" fill="currentColor"/></svg></button></form>' +
      '<p class="chat-note">' + esc(t('chatNote')) + '</p>');
    var list = ov.querySelector('#chat-list'), form = ov.querySelector('#chat-form'), input = ov.querySelector('#chat-input'), leftEl = ov.querySelector('#chat-left');
    var busy = false;
    function bubble(role, text, extra) {
      var b = document.createElement('div');
      b.className = 'cb ' + (role === 'user' ? 'cb-me' : 'cb-it') + (extra ? ' ' + extra : '');
      b.textContent = text;
      list.appendChild(b); list.scrollTop = list.scrollHeight;
      return b;
    }
    var T = window.GAME_RULES.chatTopup, topBar = null;
    function setLeft(r) {
      if (!r || r.left == null) return;
      leftEl.textContent = t('chatLeft', { n: r.left });      // 一律显示真实剩余句数，不写「不限量」
      var out = r.left <= 0;
      input.disabled = out; input.placeholder = out ? t('chatLimit') : t('chatPh');
      if (out) showTopup(); else if (topBar) { topBar.remove(); topBar = null; }
    }
    // 当天聊完了：花积分续聊
    function showTopup(msg) {
      if (!state.api.chatTopup) return;
      if (!topBar) { topBar = document.createElement('div'); topBar.className = 'chat-topup'; form.parentNode.insertBefore(topBar, form); }
      var pts = state.game ? state.game.points : null;
      topBar.innerHTML = '<p>' + esc(msg || t('topupText', { cost: T.cost, n: T.n })) + '</p>' +
        (msg ? '' : '<button class="btn btn-buy mini" type="button" data-topup>' + esc(t('topupBtn', { cost: T.cost })) + '</button>' + (pts != null ? '<small>' + esc(t('walletTitle')) + ' ' + pts + '</small>' : ''));
    }
    ov.addEventListener('click', function (e) {
      var b = e.target.closest('[data-topup]'); if (!b) return;
      b.disabled = true;
      state.api.chatTopup(card.code).then(function (r) {
        var st = r && r.status;
        if (st === 'ok') {
          setPoints(r.points, -T.cost);
          if (topBar) { topBar.remove(); topBar = null; }
          bubble('assistant', t('topupDone', { n: T.n }));
          setLeft({ left: r.left }); input.focus();
        } else showTopup(st === 'max' ? t('topupMax') : st === 'not_enough' ? t('topupPoor') : t('netError'));
      }, function () { showTopup(t('netError')); });
    });
    state.api.chatStatus(card.code).then(setLeft, function () { /* ignore */ });
    // 它记得的事（长期记忆）：可以看，也可以让它全部忘掉
    var memBox = ov.querySelector('#chat-mem'), memBtn = ov.querySelector('[data-mem]');
    function showMem() {
      memBox.innerHTML = '<p class="chat-mem-t">' + esc(t('memTitle', { name: name })) + '</p><div class="chat-mem-list">…</div>';
      state.api.chatMemory(card.code).then(function (m) {
        var lines = String(m || '').split('\n').map(function (l) { return l.replace(/^\s*-\s*/, '').trim(); }).filter(Boolean);
        memBox.querySelector('.chat-mem-list').innerHTML = lines.length ? '<ul>' + lines.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul>' : '<p>' + esc(t('memEmpty')) + '</p>';
        memBox.insertAdjacentHTML('beforeend', '<p class="chat-mem-note">' + esc(t('memNote')) + '</p><button class="link-btn chat-forget" type="button" data-forget>' + esc(t('memForget')) + '</button>');
      });
    }
    memBtn.addEventListener('click', function () {
      var open = memBox.hidden; memBox.hidden = !open; memBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) showMem();
    });
    memBox.addEventListener('click', function (e) {
      if (e.target.closest('[data-forget]')) {
        memBox.querySelector('[data-forget]').outerHTML = '<p class="chat-mem-note">' + esc(t('memForgetAsk')) + '</p><div class="confirm-row"><button class="btn btn-ghost mini" type="button" data-forget-no>' + esc(t('cancel')) + '</button><button class="btn btn-danger mini" type="button" data-forget-yes>' + esc(t('memForgetYes')) + '</button></div>';
      } else if (e.target.closest('[data-forget-no]')) { showMem(); }
      else if (e.target.closest('[data-forget-yes]')) {
        state.api.forgetChat(card.code).then(function () {
          list.innerHTML = ''; memBox.hidden = true; memBtn.setAttribute('aria-expanded', 'false');
          bubble('assistant', t('memForgot'));
        }, function () { bubble('assistant', t('netError'), 'cb-sys'); });
      }
    });
    state.api.chatHistory(card.code).then(function (rows) {
      if (!rows.length) {
        var P = persona(card.doll_id).say, hi = P.mine || P.hi || [];
        if (typeof hi === 'string') hi = [hi];
        bubble('assistant', hi[Math.floor(Math.random() * hi.length)] || '…');
      }
      rows.forEach(function (m) { bubble(m.role, m.content); });
    }, function () { /* ignore */ });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var text = input.value.trim(); if (!text || busy) return;
      busy = true; input.value = ''; bubble('user', text);
      var typing = bubble('assistant', '', 'cb-typing'); typing.innerHTML = '<i></i><i></i><i></i>';
      state.api.chat(card.code, text, state.lang).then(function (r) {
        typing.remove(); busy = false;
        var st = r && r.status;
        if (st === 'ok') { bubble('assistant', r.reply); setLeft(r); return; }
        if (st === 'limit') { bubble('assistant', t('chatLimit')); setLeft({ left: 0 }); return; }
        if (st === 'slow' || st === 'day_cap' || st === 'busy') { bubble('assistant', t(st === 'slow' ? 'chatSlow' : st === 'day_cap' ? 'chatDayCap' : 'chatBusy'), 'cb-sys'); if (st === 'slow') input.value = text; return; }
        var sys = bubble('assistant', st === 'off' ? t('chatOff') : t('chatErr'), 'cb-sys');
        // 出错原因（小字）：方便店主截图排查
        if (r && r.detail) { var dt = document.createElement('small'); dt.className = 'cb-detail'; dt.textContent = r.detail; sys.appendChild(dt); }
        if (st !== 'off') input.value = text;
      }, function () { typing.remove(); busy = false; input.value = text; bubble('assistant', t('chatErr'), 'cb-sys'); });
    });
    setTimeout(function () { if (!('ontouchstart' in window)) input.focus(); }, 300);
    return ov;
  }

  /* ---------- 来信 ---------- */
  function renderLetterBtn() {
    var g = state.game, b = $('#btn-letters'); if (!b) return;
    b.hidden = !g || !(state.cards || []).some(function (c) { return rowState(c) === 'active' && SECRETS[c.doll_id] && (c.stars || 1) >= 2; }) && !g.letters;
    b.classList.toggle('has-new', !!(g && g.letters));
    b.setAttribute('data-n', g && g.letters ? g.letters : '');
  }
  function openLetters() {
    var ov = overlay('letters-ov', '<button class="chat-x" data-ov-close aria-label="' + esc(t('chatClose')) + '"><svg class="ico" aria-hidden="true"><use href="#i-close"/></svg></button><div class="letters" id="letters-list"><p class="letters-empty">…</p></div>');
    state.api.letters().then(function (rows) {
      var box = ov.querySelector('#letters-list');
      if (!rows.length) { box.innerHTML = '<p class="letters-empty">' + esc(t('letterNone')) + '</p>'; return; }
      box.innerHTML = rows.map(function (l) {
        var c = (state.cards || []).filter(function (x) { return x.code === l.code; })[0] || {}, d = ALL[c.doll_id] || ALL.secret_sheep;
        var name = c.pet_name || L(d.name);
        return '<article class="letter' + (l.read_at ? '' : ' unread') + '" data-letter="' + l.id + '">' +
          '<header><span class="chat-ava" style="--doll-soft:' + d.color + '">' + dollImg(d, 'chat-ava-img') + '</span><div><b>' + esc(t('letterTitle', { name: name })) + '</b><small>' + esc(l.month) + '</small></div></header>' +
          String(l.content).split(/\n+/).map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</article>';
      }).join('');
      rows.forEach(function (l) { if (!l.read_at) state.api.readLetter(l.id); });
      if (state.game) { state.game.letters = 0; renderLetterBtn(); }
    });
  }

  /* ---------- 收藏证书（隐藏款） ---------- */
  function loadImage(src) {
    return new Promise(function (res) { var im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { res(null); }; im.src = src; });
  }
  function drawCert(card, no) {
    var d = ALL[card.doll_id], W = 1080, H = 1440, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var g = cv.getContext('2d');
    var bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#fbf6ec'); bg.addColorStop(1, '#f1e6d2'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#c9a24a'; g.lineWidth = 6; g.strokeRect(46, 46, W - 92, H - 92);
    g.lineWidth = 2; g.strokeRect(66, 66, W - 132, H - 132);
    var font = function (w, sz) { return w + ' ' + sz + 'px "Nunito","PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif'; };
    g.textAlign = 'center'; g.fillStyle = '#9c7a2e';
    g.font = font(800, 30); g.fillText('BUDOUDOU™ · ' + t('certSeason').toUpperCase(), W / 2, 150);
    g.fillStyle = '#1f2a48'; g.font = font(800, 64); g.fillText(t('certTitle'), W / 2, 240);
    return Promise.all([loadImage('images/cutouts-realistic/' + card.doll_id + '.webp'), loadImage(d.img)]).then(function (ims) {
      var im = ims[0] || ims[1];
      var halo = g.createRadialGradient(W / 2, 620, 20, W / 2, 620, 330); halo.addColorStop(0, 'rgba(255,225,150,.75)'); halo.addColorStop(1, 'rgba(255,225,150,0)');
      g.fillStyle = halo; g.beginPath(); g.arc(W / 2, 620, 340, 0, Math.PI * 2); g.fill();
      if (im) { var sz = 520, r = Math.min(sz / im.width, sz / im.height); g.drawImage(im, W / 2 - im.width * r / 2, 620 - im.height * r / 2, im.width * r, im.height * r); }
      g.fillStyle = '#9c7a2e'; g.font = font(800, 30); g.fillText('★ ' + t('certSecret').toUpperCase() + ' ★', W / 2, 955);
      g.fillStyle = '#1f2a48'; g.font = font(800, 76); g.fillText(card.pet_name || L(d.name), W / 2, 1045);
      g.fillStyle = '#5b6380'; g.font = font(700, 34); g.fillText((card.pet_name ? L(d.name) + ' · ' : '') + L(d.title), W / 2, 1100);
      g.strokeStyle = 'rgba(156,122,46,.45)'; g.lineWidth = 2; g.beginPath(); g.moveTo(200, 1150); g.lineTo(W - 200, 1150); g.stroke();
      var date = card.activated_at ? new Date(card.activated_at) : new Date();
      var ds; try { ds = new Intl.DateTimeFormat(LOCALES[state.lang], { year: 'numeric', month: 'long', day: 'numeric' }).format(date); } catch (e) { ds = date.toISOString().slice(0, 10); }
      var rows = [[t('serialBadge', { no: no || '—' }), ''], [t('certFound'), ds]];
      if (card.owner_name) rows.push([t('certOwner'), card.owner_name]);
      g.font = font(700, 36); g.fillStyle = '#1f2a48';
      rows.forEach(function (r, i) { g.fillText(r[1] ? r[0] + ' · ' + r[1] : r[0], W / 2, 1215 + i * 54); });
      g.fillStyle = '#9c7a2e'; g.font = font(800, 26); g.fillText('budoudou.ca', W / 2, H - 100);
      return cv;
    });
  }
  function openCert(card) {
    var ov = overlay('cert-ov', '<button class="chat-x" data-ov-close aria-label="' + esc(t('chatClose')) + '"><svg class="ico" aria-hidden="true"><use href="#i-close"/></svg></button>' +
      '<div class="cert-wrap" id="cert-wrap"><div class="cert-loading"></div></div>' +
      '<div class="cert-actions"><a class="btn btn-buy" id="cert-save" download="budoudou-certificate.png">' + esc(t('certSave')) + '</a>' +
      (navigator.share ? '<button class="btn btn-ghost" id="cert-share" type="button">' + esc(t('certShare')) + '</button>' : '') + '</div>' +
      '<p class="cert-note">' + esc(t('certNote')) + '</p>');
    var noP = state.api.cardStatus ? state.api.cardStatus(card.code).then(function (r) { return r && r.no; }, function () { return null; }) : Promise.resolve(null);
    noP.then(function (no) { return drawCert(card, no); }).then(function (cv) {
      var url = cv.toDataURL('image/png'), img = new Image();
      img.src = url; img.alt = t('certTitle'); img.className = 'cert-img';
      var wrap = ov.querySelector('#cert-wrap'); wrap.innerHTML = ''; wrap.appendChild(img);
      ov.querySelector('#cert-save').href = url;
      var sh = ov.querySelector('#cert-share');
      if (sh) sh.addEventListener('click', function () {
        cv.toBlob(function (blob) {
          var f = new File([blob], 'budoudou-certificate.png', { type: 'image/png' });
          var data = { files: [f], title: t('certTitle') };
          if (navigator.canShare && !navigator.canShare(data)) data = { title: t('certTitle'), url: window.BDD_NATIVE ? (CFG.siteUrl || 'https://budoudou.ca/') : location.origin };
          navigator.share(data).catch(function () { /* 用户取消 */ });
        });
      });
    });
  }

  function openPlay() {
    show('play');
    var go = function () { if (state.page === 'play' && window.Playground) window.Playground.start(); };
    if (state.user && state.api) Promise.all([loadOwned(), loadGame()]).then(go, go); else go();
  }
  window.BDD = {
    t: t, L: L, esc: esc, state: state, persona: persona, mergeCeremony: mergeCeremony, ALL: ALL, DOLLS: DOLLS, SECRETS: SECRETS,
    floatUp: floatUp, setPoints: setPoints, openSheet: openSheet, loveInfo: loveInfo, starTag: starTag,
    shopList: shopList, ITEM_SVG: ITEM_SVG, openBuy: openBuy, loadLast: loadLast,
    show: show, setActiveNav: setActiveNav, money: money, toast: toast, openCollection: openCollection,
    openChat: openChat, canChat: canChat, myCards: myCards, siteBase: siteBase, appGuide: appGuide, appNeedsSetup: appNeedsSetup, openProfile: openProfile
  };

  /* ---------------- 事件绑定 ---------------- */
  function bind() {
    $('#btn-start').addEventListener('click', startQuiz);
    $('#btn-retry').addEventListener('click', startQuiz);
    $('#btn-home').addEventListener('click', function () { show('home'); });
    $('#btn-last').addEventListener('click', function () {
      var r = loadLast();
      if (r) renderResult(r.doll, r.count);
    });
    $('#quiz-next').addEventListener('click', quizNext);
    $('#quiz-prev').addEventListener('click', function () {
      if (state.index > 0) { state.index--; renderQuestion(); }
    });
    $('#btn-back').addEventListener('click', function () {
      if (state.index > 0) { state.index--; renderQuestion(); }
    });
    $('#quiz-options').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-k]');
      if (btn) answer(Number(btn.getAttribute('data-k')));
    });
    $('#btn-share').addEventListener('click', makeShareCard);
    // 顶部导航
    function closeMenu() { $('#topbar').classList.remove('menu-open'); $('#menu-toggle').setAttribute('aria-expanded', 'false'); }
    $('#menu-toggle').addEventListener('click', function () {
      var open = !$('#topbar').classList.contains('menu-open');
      $('#topbar').classList.toggle('menu-open', open);
      this.setAttribute('aria-expanded', String(open));
    });
    $$('[data-nav]').forEach(function (el) {
      el.addEventListener('click', function () {
        var to = el.getAttribute('data-nav');
        closeMenu();
        hideTap();
        $$('.modal').forEach(function (m) { m.hidden = true; });
        if (to === 'home') { show('home'); }
        else if (to === 'quiz') { startQuiz(); }
        else if (to === 'series') { show('home'); setTimeout(function () { $('#series').scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 30); }
        else if (to === 'collection') { openCollection(); }
        else if (to === 'play') { openPlay(); }
        else if (to === 'buy') { openBuy('box'); }
        else if (to === 'games') { if (window.Games) window.Games.open('merge'); return; }
        else if (to === 'bakery') { if (window.Bakery) window.Bakery.open(); return; }
        else if (to === 'brawl') { show('home'); setTimeout(function () { var b = $('#brawl'); if (b) b.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 30); }
        else if (to === 'profile') { openProfile(); return; }
        else if (to === 'download') { if (window.Download) window.Download.open(); return; }
        setActiveNav(to);
      });
    });
    // 一点就开玩：顶栏的游戏手柄、首页的游戏卡片
    document.addEventListener('click', function (e) { if (e.target.closest('[data-play-merge]') && window.Games) { closeMenu(); window.Games.open('merge'); } });
    document.addEventListener('click', function (e) { if (e.target.closest('[data-open-bakery]') && window.Bakery) { closeMenu(); window.Bakery.open(); } });
    // 布兜兜大作战：只在手机 App 里有（游戏文件打包在 App 里，网站上没有）
    if (window.BDD_NATIVE) $$('[data-open-brawl]').forEach(function (b) { b.hidden = false; });
    renderBrawlPromo();
    document.addEventListener('click', function (e) {
      if (!e.target.closest('[data-open-brawl]') || !window.BDD_NATIVE) return;
      location.href = 'game/index.html?p=mobile&img=' + encodeURIComponent('../images/illus/') + '&lang=' + state.lang + '&back=' + encodeURIComponent('../index.html');
    });
    $('#tap-close').addEventListener('click', hideTap);
    bindTapDoll();
    $('#sheet-box').addEventListener('click', onSheetClick);
    $('#sheet-box').addEventListener('submit', onSheetSubmit);
    $('#shop-box').addEventListener('click', onShopClick);
    $('#coupon-box').addEventListener('click', onCouponClick);
    $('#btn-shop').addEventListener('click', function () { openShop('bg'); });
    $('#btn-coupon').addEventListener('click', openCoupon);
    $('#btn-checkin').addEventListener('click', function () {
      var b = $('#btn-checkin'); b.disabled = true;
      state.api.checkin().then(function (r) {
        if (r && r.status === 'ok') { state.game.can_checkin = false; setPoints(r.points, r.gained); }
        else { if (state.game) state.game.can_checkin = false; renderWallet(); }
      }, function () { b.disabled = false; });
    });
    $('#tap-quiz').addEventListener('click', function () { hideTap(); startQuiz(); });
    $('#tap-buy').addEventListener('click', function () { openBuy('box'); });
    $('#tap-all').addEventListener('click', function () { hideTap(); show('home'); setTimeout(function () { $('#gallery').scrollIntoView({ behavior: 'smooth' }); }, 50); });
    document.addEventListener('click', function (e) {
      var sh = e.target.closest('[data-sheet]');
      if (sh && !e.target.closest('.modal')) { openSheet(sh.getAttribute('data-sheet')); return; }
      var pv = e.target.closest('[data-tap-preview]');
      if (pv) { var pid = pv.getAttribute('data-tap-preview'); showTap(pid, 'preview', { code: (state.ownedCodes || {})[pid] }); }
    });
    $('#fb-btns').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-fb]');
      if (!btn || !state.fbKey || state.fbSent === state.fbKey) return;
      state.fbSent = state.fbKey;
      if (state.api) state.api.feedback({
        doll_id: state.currentDoll,
        accurate: btn.getAttribute('data-fb') === '1',
        lang: state.lang,
        scores: state.lastVec ? state.lastVec.map(function (x) { return Math.round(x * 100) / 100; }) : null
      });
      $('#fb-btns').hidden = true;
      $('#fb-thanks').hidden = false;
    });
    $('#auth-form').addEventListener('submit', submitAuth);
    document.addEventListener('click', onNickClick);
    document.addEventListener('submit', onNickSubmit);
    document.addEventListener('click', onProfileClick);
    document.addEventListener('change', onProfileChange);
    // 忘记密码
    function fmsg(id, text, ok) { var m = $(id); m.hidden = !text; m.textContent = text || ''; m.classList.toggle('ok', !!ok); }
    $('#auth-forgot').addEventListener('click', function () {
      state.forgot = true; state.forgotSent = false; $('#forgot-email').value = $('#auth-email').value.trim(); fmsg('#forgot-msg', ''); refreshCollection();
    });
    $('#forgot-back').addEventListener('click', function () { state.forgot = false; refreshCollection(); });
    $('#forgot-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var email = $('#forgot-email').value.trim(), b = $('#forgot-submit'); b.disabled = true;
      state.api.resetPassword(email, siteBase()).then(function () {
        state.forgotSent = true; fmsg('#forgot-msg', t('forgotSent'), true); refreshCollection();
      }, function (err) { fmsg('#forgot-msg', errText(err)); }).then(function () { b.disabled = false; });
    });
    $('#btn-demo-reset').addEventListener('click', function () { state.api.demoReset($('#forgot-email').value.trim()).catch(function () { fmsg('#forgot-msg', t('authError')); }); });
    $('#reset-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var a = $('#reset-pw').value, b2 = $('#reset-pw2').value;
      if (a.length < 6) { fmsg('#reset-msg', t('weakPassword')); return; }
      if (a !== b2) { fmsg('#reset-msg', t('resetMismatch')); return; }
      var b = $('#reset-submit'); b.disabled = true;
      state.api.updatePassword(a).then(function () {
        fmsg('#reset-msg', t('resetDone'), true); $('#reset-pw').value = $('#reset-pw2').value = '';
        setTimeout(function () { state.recovery = false; fmsg('#reset-msg', ''); refreshCollection(); }, 1800);
      }, function (err) { fmsg('#reset-msg', errText(err)); }).then(function () { b.disabled = false; });
    });
    $('#auth-toggle').addEventListener('click', function () {
      state.authMode = state.authMode === 'signup' ? 'signin' : 'signup';
      authMsg('');
      renderAuthTexts();
    });
    $('#btn-signout').addEventListener('click', function () { state.api.signOut(); });
    $('#btn-delacct').addEventListener('click', openDeleteAccount);
    $('#code-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = $('#code-input').value;
      if (window.normCode(v)) { activateCode(v); $('#code-input').value = ''; }
    });
    document.addEventListener('click', function (e) {
      var sec = e.target.closest('.secret-item');
      if (sec) toast(t('secretLocked'));
    });
    $('#btn-resend').addEventListener('click', function () {
      if (!state.confirmEmail || state.resendLeft > 0) return;
      state.api.resend(state.confirmEmail, confirmRedirect()).then(function () {
        toast(t('resent'));
        startResendCooldown(60);
      }, function () { toast(t('netError')); });
    });
    $('#btn-confirmed').addEventListener('click', function () {
      var email = state.confirmEmail;
      hideConfirm();
      state.authMode = 'signin';
      refreshCollection();
      if (email) $('#auth-email').value = email;
    });
    $('#btn-demo-confirm').addEventListener('click', function () {
      if (state.api.demoConfirm) state.api.demoConfirm(state.confirmEmail);
    });
    $$('.lang-btn').forEach(function (btn) {
      btn.addEventListener('click', function () { setLang(btn.getAttribute('data-lang')); });
    });
    $('#btn-letters').addEventListener('click', openLetters);
    $('#app-card').addEventListener('click', onAppCard);

    document.addEventListener('click', function (e) {
      var lg = e.target.closest('[data-legal]');
      if (lg) { e.preventDefault(); closeMenu(); openLegal(lg.getAttribute('data-legal')); try { history.replaceState(null, '', '#' + lg.getAttribute('data-legal')); } catch (err) { /* ignore */ } return; }
      var buy = e.target.closest('[data-buy]');
      if (buy) { openBuy(buy.getAttribute('data-buy')); return; }
      var cp = e.target.closest('[data-copy]');
      if (cp) { copyText(cp.getAttribute('data-copy')); return; }
      if (e.target.closest('[data-close]')) {
        $$('.modal').forEach(function (m) { m.hidden = true; });
      }
    });
  }

  initHome();
  bind();
  registerSW();
  setLang(detectLang(), true);
  if (DESK && DESK.onLang) DESK.onLang(function (l) { if (LANGS.indexOf(l) > -1 && l !== state.lang) setLang(l, true); });   // 桌宠右键换语言：网站跟着换

  // 账户 / 激活：后台准备好之后再处理卡片网址
  function whenStore(fn) {
    if (window.Store) { fn(window.Store); return; }
    var go = function () { if (window.Store) fn(window.Store); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else setTimeout(go, 0);
  }
  var urlCode = readCodeFromUrl();
  if (legalFromHash()) {
    var goLegal = function () { if (window.LEGAL && legalFromHash()) openLegal(legalFromHash()); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', goLegal); else setTimeout(goLegal, 0);
  }
  // 从 Stripe 付完款回来：?paid=cs_...#shop
  var paidM = /[?&]paid=((?:cs|demo)_[A-Za-z0-9_]+)/.exec(location.search), paidSession = paidM ? paidM[1] : null;
  if (paidSession) { try { history.replaceState(null, '', location.pathname + '#shop'); } catch (e) { /* ignore */ } }
  var linkError = /error_description=|error_code=/.test(location.hash);
  var recoveryLink = /type=recovery/.test(location.hash);
  if (linkError) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ignore */ } }
  window.createBackend(CFG, Object.keys(ALL)).then(function (api) {
    state.api = api;
    api.onAuthChange(setUser);
    return api.getUser().then(function (u) {
      state.user = u;
      loadStats();
      loadOwned();
      loadFame();
      if (linkError && !u) { openCollection(); authMsg(t('linkExpired')); }
      if (recoveryLink && u) { state.recovery = true; openCollection(); }
      // 从通知点进来：#play 去乐园，#letters 打开来信
      if (u && location.hash === '#play') openPlay();
      // 朋友分享的挑战链接：直接打开那个小游戏（没登录也能玩，结果页会提示登录记分）
      var openGameHash = function () { var gm = /^#game=(merge|stack|catch)$/.exec(location.hash); if (gm && window.Games) window.Games.open(gm[1]); };
      // 朋友发来的甜品铺邀请：#bakery=好友码（登录了就直接加好友）
      var openBakeryHash = function () { var bk = /^#bakery(?:=([A-Za-z0-9]{4,12}))?$/.exec(location.hash); if (bk && window.Bakery) window.Bakery.open(bk[1] ? { friend: bk[1] } : null); };
      setTimeout(openBakeryHash, 0); window.addEventListener('hashchange', openBakeryHash);
      window.addEventListener('hashchange', function () { if (location.hash === '#profile') openProfile(); });
      setTimeout(openGameHash, 0); window.addEventListener('hashchange', openGameHash);
      renderHomeApp(); loadNick(u);
      renderHeadAvatar(); if (u) loadOwned().catch(function () { /* ignore */ });
      themeFx(document.documentElement.getAttribute('data-theme') || '');
      (function () { var cur = document.documentElement.getAttribute('data-theme') || ''; document.documentElement.classList.toggle('lux', THEMES.some(function (x) { return x.id === cur && x.secret; })); })();
      if (location.hash === '#profile') openProfile();
      if (u && location.hash === '#letters') { openCollection(); loadGame().then(openLetters); }
      // store.js 在 app.js 后面加载：等它准备好再打开网店
      if (paidSession || location.hash === '#shop') whenStore(function (S) { if (paidSession) S.handlePaid(paidSession); else S.open(); });
      if (urlCode) {
        handleCardTap(urlCode);
      } else if (u && getPending()) {
        activateCode(getPending());
      }
    });
  });

  // 在预览里测试：把网址末尾改成 #c-激活码 也能模拟碰一碰
  window.addEventListener('hashchange', function () {
    var c = readCodeFromUrl();
    if (c && state.api) handleCardTap(c);
    else if (location.hash === '#shop' && window.Store && state.page !== 'store') window.Store.open();
    else if (legalFromHash() && !(state.page === 'legal' && state.legal === legalFromHash())) openLegal(legalFromHash());
  });

  // 预览某只小崽的结果页：index.html?doll=fox
  var m = /[?&]doll=([a-z]+)/i.exec(location.search);
  if (m && DOLLS[m[1].toLowerCase()]) renderResult(m[1].toLowerCase(), null);
  // 预览碰一碰画面：index.html?tap=fox （隐藏款：?tap=secret_sheep）
  var tp = /[?&]tap=([a-z_]+)/i.exec(location.search);
  if (tp && ALL[tp[1].toLowerCase()]) showTap(tp[1].toLowerCase(), 'friend');
})();
