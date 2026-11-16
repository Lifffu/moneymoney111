(function () {
  'use strict';

  var CFG = window.SHOP_CONFIG || {};
  var DOLLS = window.DOLLS;
  var QUESTIONS = window.QUESTIONS;
  var DIMS = window.DIMENSIONS;
  var STORAGE_KEY = 'budoudou_last_result';

  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  var state = { index: 0, answers: [], currentDoll: null, scores: null };

  function money(n) { return (CFG.currency || 'CA$') + Number(n).toFixed(2); }
  // 价格 HTML：划线原价 + 现价
  function priceHtml() {
    if (!CFG.blindBoxPrice) return '';
    var old = CFG.originalPrice && CFG.originalPrice > CFG.blindBoxPrice
      ? '<s class="price-old">' + money(CFG.originalPrice) + '</s>' : '';
    return old + '<span class="price-now">' + money(CFG.blindBoxPrice) + '</span>';
  }

  /* ---------------- 通用 ---------------- */
  function show(page) {
    $$('.page').forEach(function (p) { p.classList.remove('active'); });
    $('#page-' + page).classList.add('active');
    window.scrollTo(0, 0);
  }

  function toast(msg) {
    var t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('show'); }, 1800);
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
      try { document.execCommand('copy'); toast('已复制 ✅'); } catch (e) { toast('复制失败，请手动长按复制'); }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { toast('已复制 ✅'); }, fallback);
    } else {
      fallback();
    }
  }

  /* ---------------- 首页 ---------------- */
  function initHome() {
    var brand = CFG.brandName || '布兜兜';
    $$('.brand-name').forEach(function (el) { el.textContent = brand; });
    document.title = '测测你是哪只' + brand + ' · 小崽人格测试';
    $$('.price').forEach(function (el) {
      if (CFG.blindBoxPrice) el.innerHTML = priceHtml(); else el.remove();
    });
    if (CFG.originalPrice && CFG.originalPrice > CFG.blindBoxPrice) {
      $('#buy-save').textContent = '🔥 限时立省 ' + money(CFG.originalPrice - CFG.blindBoxPrice);
      $('#buy-save').hidden = false;
    }
    $('#share-download').setAttribute('download', '我的' + brand + '人格.png');

    var ids = Object.keys(DOLLS);
    $('#doll-count').textContent = ids.length;

    // 首页三只轮播小崽
    var heroIds = ['bunny', 'dog', 'panda'];
    $('#hero-stack').innerHTML = heroIds.map(function (id) {
      return '<img src="' + DOLLS[id].img + '" alt="' + esc(DOLLS[id].name) + '">';
    }).join('');
    var pool = ids.slice();
    setInterval(function () {
      var imgs = $$('#hero-stack img');
      var slot = Math.floor(Math.random() * imgs.length);
      var id = pool[Math.floor(Math.random() * pool.length)];
      imgs[slot].src = DOLLS[id].img;
      imgs[slot].alt = DOLLS[id].name;
    }, 2200);

    $('#gallery').innerHTML = ids.map(function (id) {
      var d = DOLLS[id];
      return '<div class="g-item"><img loading="lazy" src="' + d.img + '" alt="' + esc(d.name) + '">' +
        '<b>' + esc(d.name) + '</b><small>' + esc(d.title) + '</small></div>';
    }).join('');

    if (loadLast()) $('#btn-last').hidden = false;
  }

  /* ---------------- 答题 ---------------- */
  function startQuiz() {
    state.index = 0;
    state.answers = [];
    show('quiz');
    renderQuestion();
  }

  function renderQuestion() {
    var i = state.index;
    var q = QUESTIONS[i];
    var total = QUESTIONS.length;
    $('#progress-bar').style.width = (i / total * 100) + '%';
    $('#progress-text').textContent = (i + 1) + '/' + total;
    $('#quiz-num').textContent = 'Q' + (i + 1);
    $('#quiz-q').textContent = q.q;
    $('#btn-back').disabled = i === 0;

    // 选项顺序打乱，避免规律
    var opts = (i * 7 + 3) % 2 ? [q.a, q.b] : [q.b, q.a];
    var selected = state.answers[i];
    $('#quiz-options').innerHTML = opts.map(function (o, k) {
      return '<button class="opt' + (selected === o.v ? ' selected' : '') + '" data-v="' + o.v + '">' +
        '<span class="opt-key">' + (k ? 'B' : 'A') + '</span><span>' + esc(o.text) + '</span></button>';
    }).join('');

    var ids = Object.keys(DOLLS);
    var peek = DOLLS[ids[i % ids.length]];
    $('#quiz-peek').innerHTML = '<img src="' + peek.img + '" alt="">';

    var card = $('#quiz-card');
    card.classList.remove('swap');
    void card.offsetWidth;
    card.classList.add('swap');
  }

  var answering = false;
  function answer(v, btn) {
    if (answering) return;
    answering = true;
    $$('.opt').forEach(function (b) { b.classList.remove('selected'); });
    btn.classList.add('selected');
    state.answers[state.index] = v;
    setTimeout(function () {
      answering = false;
      if (state.index < QUESTIONS.length - 1) {
        state.index++;
        renderQuestion();
      } else {
        $('#progress-bar').style.width = '100%';
        finish();
      }
    }, 260);
  }

  // 算出用户在每个维度上的位置（-1 ~ 1），再找 profile 最接近的小崽
  function computeResult(answers) {
    var count = {};
    DIMS.forEach(function (d) { count[d.left] = 0; count[d.right] = 0; });
    answers.forEach(function (v) { count[v]++; });
    var vec = DIMS.map(function (d) {
      var tot = count[d.left] + count[d.right];
      return tot ? (count[d.left] - count[d.right]) / tot : 0;
    });
    var best = null, bestDist = Infinity;
    Object.keys(DOLLS).forEach(function (id) {
      var p = DOLLS[id].profile;
      var dist = 0;
      for (var i = 0; i < vec.length; i++) dist += (vec[i] - p[i]) * (vec[i] - p[i]);
      if (dist < bestDist) { bestDist = dist; best = id; }
    });
    return { doll: best, count: count };
  }

  function finish() {
    var r = computeResult(state.answers);
    saveLast(r);
    show('loading');
    var texts = ['正在为你拆盲盒…', '摇一摇，听听是谁…', '小崽正在探出脑袋…'];
    var k = 0;
    var timer = setInterval(function () {
      k = (k + 1) % texts.length;
      $('#loading-text').textContent = texts[k];
    }, 700);
    setTimeout(function () {
      clearInterval(timer);
      $('#loading-text').textContent = texts[0];
      renderResult(r.doll, r.count);
    }, 2100);
  }

  /* ---------------- 结果 ---------------- */
  function renderResult(id, count) {
    var d = DOLLS[id];
    state.currentDoll = id;
    state.scores = count;

    document.documentElement.style.setProperty('--accent', d.color);
    $('#result-img').src = d.img;
    $('#result-img').alt = d.name;
    $('#result-type').textContent = d.title;
    $('#result-name').textContent = d.name;
    $('#result-tagline').textContent = d.tagline;
    $('#result-keywords').innerHTML = d.keywords.map(function (k) { return '<span class="tag">#' + esc(k) + '</span>'; }).join('');
    $('#result-desc').textContent = d.desc;
    $('#result-pros').innerHTML = d.pros.map(function (k) { return '<li>' + esc(k) + '</li>'; }).join('');
    $('#result-cons').innerHTML = d.cons.map(function (k) { return '<li>' + esc(k) + '</li>'; }).join('');
    $('#buy-note').textContent = CFG.blindBoxNote || '';
    $('#sticky-img').src = d.img;
    $('#sticky-name').textContent = d.name;
    $('#btn-buy-doll').hidden = !(CFG.dollUrls && CFG.dollUrls[id]);
    $('#btn-buy-doll').textContent = '直接带走我的本命款 · ' + d.name;

    $('#result-dims').innerHTML = DIMS.map(function (dm) {
      // 预览模式没有答题数据时，用小崽自己的 profile 展示
      var dimIdx = DIMS.indexOf(dm);
      var l = count ? count[dm.left] : 1 + d.profile[dimIdx];
      var r = count ? count[dm.right] : 1 - d.profile[dimIdx];
      var pl = (l + r) ? Math.round(l / (l + r) * 100) : 50;
      var leftWin = pl >= 50;
      var pct = leftWin ? pl : 100 - pl;
      var fill = leftWin
        ? 'left:0;width:' + pct + '%'
        : 'right:0;width:' + pct + '%';
      return '<div class="dim"><div class="dim-labels">' +
        '<span class="' + (leftWin ? 'on' : '') + '">' + dm.leftName + (leftWin ? ' ' + pct + '%' : '') + '</span>' +
        '<span class="dim-name">' + dm.name + '</span>' +
        '<span class="' + (!leftWin ? 'on' : '') + '">' + (!leftWin ? pct + '% ' : '') + dm.rightName + '</span>' +
        '</div><div class="dim-bar"><div class="dim-fill" style="' + fill + '"></div></div></div>';
    }).join('');

    var p = DOLLS[d.partner];
    $('#result-partner').innerHTML =
      '<img src="' + p.img + '" alt="' + esc(p.name) + '">' +
      '<div><h3>💞 最佳拍档：' + esc(p.name) + '</h3>' +
      '<p>「' + esc(p.title) + '」和你超合拍！把 <b>' + esc(d.name) + '</b> 和 <b>' + esc(p.name) + '</b> 凑成一对，送给最懂你的人吧～</p></div>';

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
  function openBuy(kind) {
    var id = state.currentDoll;
    var dollUrl = id && CFG.dollUrls ? CFG.dollUrls[id] : '';
    var url = kind === 'doll' ? dollUrl : CFG.blindBoxUrl;

    // 有链接且不在微信里：直接跳
    var inWechat = /MicroMessenger/i.test(navigator.userAgent);
    var hasOther = CFG.taobaoCode || CFG.wechatId || CFG.qrcodeImage;
    if (url && !(inWechat && hasOther)) {
      // 用 location.href 而不是 window.open：微信 / 小红书等 App 内置浏览器常会拦截弹窗
      location.href = url;
      return;
    }

    var html = '';
    var d = id ? DOLLS[id] : null;
    if (url) {
      html += '<div class="buy-row"><b>🛒 去店铺下单</b><a class="btn btn-buy" href="' + esc(url) + '" target="_blank" rel="noopener">打开购买链接</a></div>';
    }
    if (CFG.taobaoCode) {
      html += '<div class="buy-row"><b>📋 复制淘口令，打开淘宝即可</b><div class="copy-line"><code>' + esc(CFG.taobaoCode) +
        '</code><button class="btn btn-primary" data-copy="' + esc(CFG.taobaoCode) + '">复制</button></div></div>';
    }
    if (CFG.wechatId) {
      html += '<div class="buy-row"><b>💬 加微信下单</b><div class="copy-line"><code>' + esc(CFG.wechatId) +
        '</code><button class="btn btn-primary" data-copy="' + esc(CFG.wechatId) + '">复制</button></div></div>';
    }
    if (CFG.qrcodeImage) {
      html += '<div class="buy-row" style="text-align:center"><b>📷 长按识别二维码</b><img class="buy-qr" src="' + esc(CFG.qrcodeImage) + '" alt="二维码"></div>';
    }
    if (!html) {
      html = '<p class="buy-empty">🚧 店铺正在准备上新，敬请期待！</p>' +
        '<p class="modal-tip">（店主请在 config.js 里填写购买链接 / 微信号）</p>';
    } else if (CFG.orderTip) {
      html += '<p class="modal-tip">' + esc(CFG.orderTip) + '</p>';
    }

    $('#buy-title').textContent = kind === 'doll' && d ? '带走本命款 · ' + d.name
      : '购买盲盒';
    if (kind !== 'doll' && CFG.blindBoxPrice) html = '<p class="modal-price">' + priceHtml() + '</p>' + html;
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

  function wrapText(ctx, text, x, y, maxW, lh, maxLines) {
    var line = '';
    var lines = 0;
    for (var i = 0; i < text.length; i++) {
      var test = line + text[i];
      // 标点不放到行首
      if (ctx.measureText(test).width > maxW && line && '，。！？、；：”）…'.indexOf(text[i]) === -1) {
        lines++;
        if (maxLines && lines === maxLines) { ctx.fillText(line.slice(0, -1) + '…', x, y); return y + lh; }
        ctx.fillText(line, x, y);
        line = text[i];
        y += lh;
      } else {
        line = test;
      }
    }
    ctx.fillText(line, x, y);
    return y + lh;
  }

  function makeShareCard() {
    var d = DOLLS[state.currentDoll];
    var brand = CFG.brandName || '布兜兜';
    var W = 750, H = 1200;
    var c = document.createElement('canvas');
    c.width = W; c.height = H;
    var ctx = c.getContext('2d');
    var font = '"PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans CJK SC",sans-serif';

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
      ctx.fillText('我的本命小崽是', W / 2, 110);

      // 图片
      ctx.save();
      roundRect(ctx, W / 2 - 200, 140, 400, 400, 48);
      ctx.clip();
      ctx.drawImage(img, W / 2 - 200, 140, 400, 400);
      ctx.restore();
      ctx.lineWidth = 10;
      ctx.strokeStyle = '#fff';
      roundRect(ctx, W / 2 - 200, 140, 400, 400, 48);
      ctx.stroke();

      // 类型
      ctx.font = '800 30px ' + font;
      var pillW = ctx.measureText(d.title).width + 64;
      ctx.fillStyle = '#4a3b32';
      roundRect(ctx, W / 2 - pillW / 2, 570, pillW, 56, 28);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillText(d.title, W / 2, 609);

      ctx.fillStyle = '#4a3b32';
      ctx.font = '900 70px ' + font;
      ctx.fillText(d.name, W / 2, 720);
      ctx.fillStyle = '#ec7c86';
      ctx.font = '600 30px ' + font;
      ctx.fillText(d.tagline, W / 2, 790);

      // 关键词
      ctx.font = '24px ' + font;
      var tags = d.keywords.map(function (k) { return '#' + k; });
      var widths = tags.map(function (t) { return ctx.measureText(t).width + 32; });
      var totalW = widths.reduce(function (a, b) { return a + b; }, 0) + (tags.length - 1) * 12;
      var tx = W / 2 - totalW / 2;
      tags.forEach(function (t, i) {
        ctx.fillStyle = '#fdf0e6';
        roundRect(ctx, tx, 846, widths[i], 44, 22);
        ctx.fill();
        ctx.fillStyle = '#4a3b32';
        ctx.fillText(t, tx + widths[i] / 2, 877);
        tx += widths[i] + 12;
      });

      // 描述
      ctx.textAlign = 'left';
      ctx.fillStyle = '#5c4b40';
      ctx.font = '25px ' + font;
      wrapText(ctx, d.desc, 90, 950, W - 180, 40, 3);

      // 底部
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ec7c86';
      ctx.font = '700 28px ' + font;
      ctx.fillText('快来测测你是哪只' + brand + '！', W / 2, 1100);
      ctx.fillStyle = '#b3a291';
      ctx.font = '20px ' + font;
      ctx.fillText(location.host ? location.host + location.pathname : brand + ' · 小崽人格测试', W / 2, 1136);

      try {
        var url = c.toDataURL('image/png');
        $('#share-img').src = url;
        $('#share-download').href = url;
        $('#modal-share').hidden = false;
      } catch (e) {
        toast('生成失败：请把网站部署到服务器上再试（本地文件无法导出图片）');
      }
    };
    img.onerror = function () { toast('图片加载失败'); };
    img.src = d.img;
  }

  /* ---------------- 事件绑定 ---------------- */
  function bind() {
    $('#btn-start').addEventListener('click', startQuiz);
    $('#btn-retry').addEventListener('click', startQuiz);
    $('#btn-home').addEventListener('click', function () { show('home'); });
    $('#btn-last').addEventListener('click', function () {
      var r = loadLast();
      if (r) renderResult(r.doll, r.count);
    });
    $('#btn-back').addEventListener('click', function () {
      if (state.index > 0) { state.index--; renderQuestion(); }
    });
    $('#quiz-options').addEventListener('click', function (e) {
      var btn = e.target.closest('.opt');
      if (btn) answer(btn.getAttribute('data-v'), btn);
    });
    $('#btn-share').addEventListener('click', makeShareCard);

    document.addEventListener('click', function (e) {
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

  // 预览某个结果：index.html?doll=fox （方便店主检查每一只的结果页）
  var m = /[?&]doll=([a-z]+)/i.exec(location.search);
  if (m && DOLLS[m[1].toLowerCase()]) renderResult(m[1].toLowerCase(), null);
})();
