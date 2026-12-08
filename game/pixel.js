/* 像素风预览：地址里加 ?pixel=1 才会打开（看效果用，不影响正常版）
 * - 布兜兜：手脚动画的每一帧先画到很小的画布（48 像素高）再加一圈深色描边，放大时不平滑 → 像素小人
 * - 噩梦团子、背景、商店 / 板凳里的头像：都先缩小再放大
 */
(function () {
  if (!/[?&]pixel=1/.test(location.search)) return;
  window.BDD_PIXEL = true;
  document.documentElement.classList.add('pixel');
  var OUT = [26, 16, 48];
  // 一张图 → 小尺寸 + 描边 → dataURL
  function pixelate(src, h, cb) {
    var im = new Image(); im.onload = function () {
      var w = Math.max(1, Math.round(h * im.naturalWidth / im.naturalHeight)), c = document.createElement('canvas'); c.width = w + 2; c.height = h + 2;
      var x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.drawImage(im, 1, 1, w, h);
      outline(x, c.width, c.height); cb(c.toDataURL());
    }; im.src = src;
  }
  function outline(x, W, H) {
    var d = x.getImageData(0, 0, W, H), a = d.data, o = new Uint8ClampedArray(a);
    for (var y = 0; y < H; y++) for (var i = 0; i < W; i++) {
      var k = (y * W + i) * 4;
      if (a[k + 3] > 140) { o[k + 3] = 255; continue; }   // 半透明的边：变实心（像素画没有半透明）
      o[k + 3] = 0;
      var n = 0; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (v) { var xx = i + v[0], yy = y + v[1]; if (xx >= 0 && yy >= 0 && xx < W && yy < H && a[((yy * W + xx) * 4) + 3] > 140) n++; });
      if (n) { o[k] = OUT[0]; o[k + 1] = OUT[1]; o[k + 2] = OUT[2]; o[k + 3] = 255; }
    }
    // 颜色压成少一点的色阶
    for (var j = 0; j < o.length; j += 4) if (o[j + 3]) { o[j] = Math.round(o[j] / 24) * 24; o[j + 1] = Math.round(o[j + 1] / 24) * 24; o[j + 2] = Math.round(o[j + 2] / 24) * 24; }
    d.data.set(o); x.putImageData(d, 0, 0);
  }
  window.BDD_PIXEL_OUTLINE = outline;
  var cache = {};
  function fixImgs(root) {
    (root.querySelectorAll ? root.querySelectorAll('img') : []).forEach(function (im) {
      var s = im.getAttribute('src'); if (!s || /^data:/.test(s) || im.__px) return; im.__px = 1;
      var h = im.closest('.card, .slot, .cx-u, .rf, .t-army, .flyunit, .dmg, .relc, .cx-who') ? 40 : 56;
      var key = s + '|' + h; if (cache[key]) { im.src = cache[key]; return; }
      pixelate(s, h, function (u) { cache[key] = u; im.src = u; });
    });
    // SVG（噩梦团子、背景）：栅格化成小图
    (root.querySelectorAll ? root.querySelectorAll('svg.foe-svg, svg.scene') : []).forEach(function (sv) {
      if (sv.__px) return; sv.__px = 1;
      var big = sv.classList.contains('scene'), W = big ? 300 : 40, H = big ? 150 : 40;
      var xml = new XMLSerializer().serializeToString(sv), url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
      var im = new Image(); im.onload = function () {
        var c = document.createElement('canvas'); c.width = W; c.height = H; var x = c.getContext('2d'); x.drawImage(im, 0, 0, W, H);
        if (!big) outline(x, W, H);
        var out = new Image(); out.src = c.toDataURL(); out.className = (sv.getAttribute('class') || '') + ' pximg'; out.setAttribute('draggable', 'false');
        if (sv.parentNode) sv.parentNode.replaceChild(out, sv);
      }; im.src = url;
    });
  }
  new MutationObserver(function (ms) { ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1) fixImgs(n); }); }); }).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', function () { fixImgs(document); });
})();
