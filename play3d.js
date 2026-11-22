/* ============================================================
 *  乐园 3D：每只布兜兜是一个真的 3D 模型（three.js）
 *  - 模型从抠图自动生成：按轮廓「充气」成一个鼓鼓的毛绒外形，照片当表皮，前后两面
 *    （以后有了真实样品，可以换成 3D 扫描 / 建模的 GLB，接口不变）
 *  - 只用一个 WebGL 画布：每一帧给每只单独渲染，再贴到它自己的小画布上，
 *    所以前后遮挡、点击、拖拽都还走原来乐园的逻辑
 *  - 浏览器不支持 WebGL 就自动退回 2D
 * ============================================================ */
(function () {
  'use strict';
  var T = null, renderer = null, scene = null, cam = null, lights = null;
  var models = {}, pending = {}, failed = false, loading = null;
  var RT = 512;                       // 共享渲染画布边长（像素）
  var GRID = 96;                      // 网格密度（长边多少格）
  var THICK = .15;                    // 鼓起来的厚度（相对模型长边，单面）
  var uniforms = { uLean: { value: 0 }, uH: { value: 1 }, uHeld: { value: 0 } };

  function init() {
    if (loading) return loading;
    loading = new Promise(function (resolve) {
      try {
        var test = document.createElement('canvas');
        if (!(test.getContext('webgl2') || test.getContext('webgl'))) { failed = true; resolve(false); return; }
      } catch (e) { failed = true; resolve(false); return; }
      import('./vendor/three-mini.js').then(function (m) {
        T = m;
        renderer = new T.WebGLRenderer({ alpha: true, antialias: true, premultipliedAlpha: true });
        renderer.setPixelRatio(1);
        renderer.setSize(RT, RT, false);
        renderer.setClearColor(0x000000, 0);
        renderer.outputColorSpace = T.SRGBColorSpace;
        scene = new T.Scene();
        cam = new T.OrthographicCamera(-.75, .75, 1.15, 0, -10, 10);
        cam.position.set(0, 0, 5);
        var hemi = new T.HemisphereLight(0xfff8f0, 0xd8c3ad, 1.25);
        var key = new T.DirectionalLight(0xffffff, 1.9); key.position.set(-.7, 1.1, 1.3);
        var fill = new T.DirectionalLight(0xffe4ee, .55); fill.position.set(1, .2, .9);
        var rim = new T.DirectionalLight(0xffffff, .7); rim.position.set(.3, .8, -1.2);
        scene.add(hemi, key, fill, rim);
        lights = { hemi: hemi, key: key, fill: fill, rim: rim };
        resolve(true);
      }, function () { failed = true; resolve(false); });
    });
    return loading;
  }

  // 照片边上透明的地方，用旁边的毛色填满再变成不透明：网格边上采样到的都是毛色，不会出现黑边白边
  function bleed(img) {
    var w = img.naturalWidth, h = img.naturalHeight, sc = Math.min(1, 1024 / Math.max(w, h));
    w = Math.round(w * sc); h = Math.round(h * sc);
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    var c = cv.getContext('2d'); c.drawImage(img, 0, 0, w, h);
    var im = c.getImageData(0, 0, w, h), d = im.data, n = w * h, ok = new Uint8Array(n), nxt = new Uint8Array(n);
    for (var i = 0; i < n; i++) ok[i] = d[i * 4 + 3] > 200 ? 1 : 0;
    for (var pass = 0; pass < 10; pass++) {
      nxt.set(ok);
      for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
        var k = y * w + x; if (ok[k]) continue;
        var r = 0, g = 0, b = 0, m = 0;
        if (x > 0 && ok[k - 1]) { r += d[k * 4 - 4]; g += d[k * 4 - 3]; b += d[k * 4 - 2]; m++; }
        if (x < w - 1 && ok[k + 1]) { r += d[k * 4 + 4]; g += d[k * 4 + 5]; b += d[k * 4 + 6]; m++; }
        if (y > 0 && ok[k - w]) { var j = (k - w) * 4; r += d[j]; g += d[j + 1]; b += d[j + 2]; m++; }
        if (y < h - 1 && ok[k + w]) { j = (k + w) * 4; r += d[j]; g += d[j + 1]; b += d[j + 2]; m++; }
        if (m) { d[k * 4] = r / m; d[k * 4 + 1] = g / m; d[k * 4 + 2] = b / m; nxt[k] = 1; }
      }
      ok.set(nxt);
    }
    for (i = 0; i < n; i++) d[i * 4 + 3] = 255;
    c.putImageData(im, 0, 0);
    return cv;
  }

  // 抠图的透明通道 → 距离场 → 鼓起来的高度；前后两片网格，边上在 z = 0 合拢
  function build(id, img) {
    var iw = img.naturalWidth, ih = img.naturalHeight, mx = Math.max(iw, ih);
    var gw = Math.max(8, Math.round(GRID * iw / mx)), gh = Math.max(8, Math.round(GRID * ih / mx));
    var vw = gw + 1, vh = gh + 1;
    var cv = document.createElement('canvas'); cv.width = vw; cv.height = vh;
    var c = cv.getContext('2d'); c.drawImage(img, 0, 0, vw, vh);
    var px = c.getImageData(0, 0, vw, vh).data;
    var A = new Float32Array(vw * vh), D = new Float32Array(vw * vh);
    var BIG = 1e6;
    for (var i = 0; i < vw * vh; i++) { A[i] = px[i * 4 + 3] / 255; D[i] = A[i] > .45 ? BIG : 0; }
    // 两遍倒角距离（3-4），算每个点离边多远
    function at(x, y) { return x < 0 || y < 0 || x >= vw || y >= vh ? 0 : D[y * vw + x]; }
    for (var y = 0; y < vh; y++) for (var x = 0; x < vw; x++) {
      var k = y * vw + x; if (!D[k]) continue;
      D[k] = Math.min(D[k], at(x - 1, y) + 3, at(x, y - 1) + 3, at(x - 1, y - 1) + 4, at(x + 1, y - 1) + 4);
    }
    for (y = vh - 1; y >= 0; y--) for (x = vw - 1; x >= 0; x--) {
      k = y * vw + x; if (!D[k]) continue;
      D[k] = Math.min(D[k], at(x + 1, y) + 3, at(x, y + 1) + 3, at(x + 1, y + 1) + 4, at(x - 1, y + 1) + 4);
    }
    var maxD = 1; for (i = 0; i < D.length; i++) if (D[i] < BIG && D[i] > maxD) maxD = D[i];
    var W1 = iw / mx, H1 = ih / mx;
    // 高度场：先按距离算，再模糊两遍 —— 边上是一圈缓坡，不是陡崖（转身的时候边缘不会出现锯齿条纹）
    var HT = new Float32Array(vw * vh);
    for (i = 0; i < HT.length; i++) { var dd = Math.min(1, D[i] / (maxD * .75)); HT[i] = D[i] ? THICK * Math.pow(dd, .42) : 0; }
    for (var pass = 0; pass < 2; pass++) {
      var tmp = new Float32Array(HT.length);
      for (y = 0; y < vh; y++) for (x = 0; x < vw; x++) {
        var sum = 0, n = 0;
        for (var oy = -1; oy <= 1; oy++) for (var ox = -1; ox <= 1; ox++) {
          var xx = x + ox, yy = y + oy; if (xx < 0 || yy < 0 || xx >= vw || yy >= vh) continue;
          sum += HT[yy * vw + xx]; n++;
        }
        tmp[y * vw + x] = sum / n;
      }
      HT = tmp;
    }
    // 轮廓：只要格子有一个角在里面（透明度 ≥ .5）就要；外面的角挪到正好透明度 .5 的位置上
    // —— 网格的边就是照片的边，不再靠 alphaTest 抠，转身的时候边上不会留下一圈毛毛的残影
    var IN = function (k) { return A[k] >= .5; };
    var PX = new Float32Array(vw * vh), PY = new Float32Array(vw * vh);
    for (y = 0; y < vh; y++) for (x = 0; x < vw; x++) {
      k = y * vw + x; PX[k] = x; PY[k] = y;
      if (IN(k)) continue;
      var sx = 0, sy = 0, sn = 0;
      for (var pass2 = 0; pass2 < 2 && !sn; pass2++) {
        var nb = pass2 ? [[-1, -1], [1, -1], [-1, 1], [1, 1]] : [[-1, 0], [1, 0], [0, -1], [0, 1]];
        for (var q = 0; q < 4; q++) {
          var nx = x + nb[q][0], ny = y + nb[q][1]; if (nx < 0 || ny < 0 || nx >= vw || ny >= vh) continue;
          var kn = ny * vw + nx; if (!IN(kn)) continue;
          var f = (.5 - A[k]) / Math.max(1e-3, A[kn] - A[k]);
          sx += x + nb[q][0] * f; sy += y + nb[q][1] * f; sn++;
        }
      }
      if (sn) { PX[k] = sx / sn; PY[k] = sy / sn; HT[k] = 0; }
    }
    function geo(back) {
      var pos = new Float32Array(vw * vh * 3), uv = new Float32Array(vw * vh * 2), idx = [];
      for (var y = 0; y < vh; y++) for (var x = 0; x < vw; x++) {
        var k = y * vw + x, h = IN(k) ? HT[k] : 0;                 // 圆鼓鼓：中间满，边上收到 0，前后两片在这里合上
        pos[k * 3] = (PX[k] / gw - .5) * W1;
        pos[k * 3 + 1] = (1 - PY[k] / gh) * H1;
        pos[k * 3 + 2] = back ? -h * .85 : h;
        uv[k * 2] = PX[k] / gw; uv[k * 2 + 1] = 1 - PY[k] / gh;
      }
      for (y = 0; y < gh; y++) for (x = 0; x < gw; x++) {
        var a = y * vw + x, b = a + 1, c2 = a + vw, d2 = c2 + 1;
        if (!(IN(a) || IN(b) || IN(c2) || IN(d2))) continue;
        // 只有对角两个角在里面的格子：顺着里面那条对角线切，别把外面连进来
        var t1 = IN(a) || IN(b) || IN(c2), t2 = IN(b) || IN(d2) || IN(c2);
        if (back) { if (t1) idx.push(a, b, c2); if (t2) idx.push(b, d2, c2); }
        else { if (t1) idx.push(a, c2, b); if (t2) idx.push(b, c2, d2); }
      }
      var g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(pos, 3));
      g.setAttribute('uv', new T.BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    }
    var tex = new T.Texture(bleed(img));
    tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4; tex.needsUpdate = true;
    function mat(back) {
      var m = new T.MeshStandardMaterial({ map: tex, roughness: .92, metalness: 0, color: back ? 0xd9d0c6 : 0xffffff });
      // 弯腰：在屏幕空间里，越往上偏得越多（和 2D 版的「上半身惯性」一样）
      m.onBeforeCompile = function (sh) {
        sh.uniforms.uLean = uniforms.uLean; sh.uniforms.uH = uniforms.uH; sh.uniforms.uHeld = uniforms.uHeld;
        sh.vertexShader = 'uniform float uLean; uniform float uH; uniform float uHeld;\n' + sh.vertexShader.replace('#include <project_vertex>',
          '#include <project_vertex>\n' +
          'float hf = clamp(position.y / uH, 0.0, 1.0);\n' +
          'float bend = uHeld > 0.5 ? -pow(1.0 - hf, 1.5) : pow(hf, 1.7);\n' +
          'mvPosition.x += uLean * bend * uH;\n' +
          'gl_Position = projectionMatrix * mvPosition;');
      };
      return m;
    }
    var grp = new T.Group();
    grp.add(new T.Mesh(geo(false), mat(false)), new T.Mesh(geo(true), mat(true)));
    grp.visible = false;
    grp.userData.H = H1;
    scene.add(grp);
    models[id] = grp;
  }

  function prepare(id, img) {
    if (failed || models[id] || pending[id]) return;
    pending[id] = true;
    init().then(function (ok) {
      if (!ok) return;
      var go = function () { try { build(id, img); } catch (e) { failed = true; } };
      if (img.complete && img.naturalWidth) go(); else img.addEventListener('load', go, { once: true });
    });
  }

  // p：yaw（转身/看人）、tilt（俯视角）、sqx/sqy（压扁拉长）、lean（上半身偏移）、held、night
  function draw(id, ctx, cw, ch, p) {
    var g = models[id]; if (!g || !renderer) return false;
    var w = Math.min(RT, cw), h = Math.min(RT, ch);
    g.visible = true;
    g.rotation.set(p.tilt, Math.max(-.95, Math.min(.95, p.yaw)), 0);   // 最多转到 3/4 侧面，不会转成一条边
    g.scale.set(p.sqx, p.sqy, 1);
    uniforms.uLean.value = p.lean; uniforms.uH.value = g.userData.H; uniforms.uHeld.value = p.held ? 1 : 0;
    var n = p.night ? .55 : 1;
    lights.hemi.intensity = 1.25 * n; lights.key.intensity = 1.9 * n; lights.fill.intensity = .55 * n;
    renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, w, h); renderer.setScissorTest(true);
    renderer.clear();
    renderer.render(scene, cam);
    g.visible = false;
    ctx.clearRect(0, 0, cw, ch);
    ctx.drawImage(renderer.domElement, 0, RT - h, w, h, 0, 0, cw, ch);
    return true;
  }

  window.Play3D = {
    init: init, prepare: prepare, draw: draw,
    ready: function (id) { return !!models[id]; },
    get failed() { return failed; }
  };
})();
