/* 乐园：布兜兜的手脚动画（网格变形）
 * 不把手脚切下来（切下来会露出断口、身体上补出一双「假手」），
 * 而是把整张图铺在一张细网格上：手那一块绕肩膀转，肩膀附近一圈跟着软软地拉伸，手始终连着身体。
 * 手脚的位置来自 images/illus/limbs.js（BDD_LIMBS）。
 * BDD_WARP.render(id, [aL, aR, fL, fR] 角度(度，顺时针为正), [tyL, tyR] 脚的上下位移(图高的比例))
 *   → 返回画好的 canvas（比原图四周多留 M 的边），没准备好返回 null
 */
(function () {
  var LIMBS = window.BDD_LIMBS || {};
  var M = .25, N = 56, SIZE = window.BDD_WARP_SIZE || 768, TEX = 1024, BASE = window.BDD_WARP_BASE || 'images/illus/';   // 桌宠用自己的路径
  var cv, gl, prog, loc, posBuf, ok = false, docs = {};

  function init() {
    if (ok || gl === null) return ok;
    cv = document.createElement('canvas'); cv.width = cv.height = SIZE;
    try { gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: true }) || null; } catch (e) { gl = null; }
    if (!gl) return false;
    // 显卡把画布收回去了：之后都退回原图
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); ok = false; gl = null; docs = {}; });
    var vs = 'attribute vec2 p;attribute vec4 w;uniform vec3 L[4];uniform vec2 T[4];uniform float m;varying vec2 uv;' +
      'void main(){vec2 q=p;for(int i=0;i<4;i++){float a=L[i].z*w[i];float c=cos(a),s=sin(a);vec2 d=p-L[i].xy;q+=vec2(c*d.x-s*d.y,s*d.x+c*d.y)-d+T[i]*w[i];}' +
      'vec2 n=(q+m)/(1.+2.*m);gl_Position=vec4(n.x*2.-1.,1.-n.y*2.,0.,1.);uv=p;}';
    var fs = 'precision mediump float;uniform sampler2D t;varying vec2 uv;' +
      'void main(){if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)gl_FragColor=vec4(0.);else gl_FragColor=texture2D(t,uv);}';
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; }
    var v = sh(gl.VERTEX_SHADER, vs), f = sh(gl.FRAGMENT_SHADER, fs);
    if (!v || !f) { gl = null; return false; }
    prog = gl.createProgram(); gl.attachShader(prog, v); gl.attachShader(prog, f); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { gl = null; return false; }
    gl.useProgram(prog);
    loc = { p: gl.getAttribLocation(prog, 'p'), w: gl.getAttribLocation(prog, 'w'), L: gl.getUniformLocation(prog, 'L'), T: gl.getUniformLocation(prog, 'T'), m: gl.getUniformLocation(prog, 'm') };
    gl.uniform1f(loc.m, M);
    // 网格：盖住原图外加四周 M 的边（手举起来会伸到图外面）
    var P = new Float32Array((N + 1) * (N + 1) * 2), j = 0;
    for (var y = 0; y <= N; y++) for (var x = 0; x <= N; x++) { P[j++] = -M + (1 + 2 * M) * x / N; P[j++] = -M + (1 + 2 * M) * y / N; }
    posBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, posBuf); gl.bufferData(gl.ARRAY_BUFFER, P, gl.STATIC_DRAW);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    ok = true; return true;
  }
  function smooth(a, b, x) { var t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  // 每个网格点受哪只手 / 脚带动多少：椭圆里面 = 1，往外慢慢减到 0（肩膀那一圈就会被拉伸，而不是断开）
  function build(id) {
    var L = LIMBS[id], K = ['aL', 'aR', 'fL', 'fR'], W = new Float32Array((N + 1) * (N + 1) * 4), j = 0, x, y, i;
    for (y = 0; y <= N; y++) for (x = 0; x <= N; x++) {
      var px = -M + (1 + 2 * M) * x / N, py = -M + (1 + 2 * M) * y / N, sum = 0, ws = [0, 0, 0, 0];
      for (i = 0; i < 4; i++) {
        var e = L[K[i]]; if (!e) continue;
        var r = Math.sqrt(Math.pow((px - e[0]) / e[2], 2) + Math.pow((py - e[1]) / e[3], 2));
        ws[i] = 1 - smooth(i < 2 ? .65 : .5, i < 2 ? 1.2 : 1.15, r); sum += ws[i];
      }
      if (sum > 1) for (i = 0; i < 4; i++) ws[i] /= sum;
      W[j++] = ws[0]; W[j++] = ws[1]; W[j++] = ws[2]; W[j++] = ws[3];
    }
    // 三角形的先后：脚在身体后面，手在身体前面
    var tris = [];
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
      var a = y * (N + 1) + x, b = a + 1, c = a + N + 1, d = c + 1;
      var arm = Math.max(W[a * 4], W[a * 4 + 1], W[d * 4], W[d * 4 + 1]), foot = Math.max(W[a * 4 + 2], W[a * 4 + 3], W[d * 4 + 2], W[d * 4 + 3]);
      var key = arm - foot * .5;
      tris.push([key, a, b, c], [key, b, d, c]);
    }
    tris.sort(function (p, q) { return p[0] - q[0]; });
    var I = new Uint16Array(tris.length * 3); j = 0;
    tris.forEach(function (t) { I[j++] = t[1]; I[j++] = t[2]; I[j++] = t[3]; });
    var o = { wb: gl.createBuffer(), ib: gl.createBuffer(), n: I.length, tex: null, L: L };
    gl.bindBuffer(gl.ARRAY_BUFFER, o.wb); gl.bufferData(gl.ARRAY_BUFFER, W, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, o.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW);
    var img = new Image();
    img.onload = function () {
      var c2 = document.createElement('canvas'); c2.width = c2.height = TEX; c2.getContext('2d').drawImage(img, 0, 0, TEX, TEX);
      var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c2);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D);
      o.tex = t;
    };
    img.src = BASE + id + '.webp';
    return o;
  }
  var rad = Math.PI / 180, Lv = new Float32Array(12), Tv = new Float32Array(8), K4 = ['aL', 'aR', 'fL', 'fR'];
  function render(id, ang, ty) {
    if (!LIMBS[id] || !init()) return null;
    var o = docs[id] || (docs[id] = build(id));
    if (!o.tex) return null;
    for (var i = 0; i < 4; i++) {
      var e = o.L[K4[i]] || [0, 0, 1, 1, 0, 0];
      Lv[i * 3] = e[4]; Lv[i * 3 + 1] = e[5]; Lv[i * 3 + 2] = (ang[i] || 0) * rad;
      Tv[i * 2] = 0; Tv[i * 2 + 1] = i >= 2 ? (ty[i - 2] || 0) : 0;
    }
    gl.viewport(0, 0, SIZE, SIZE); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform3fv(loc.L, Lv); gl.uniform2fv(loc.T, Tv);
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf); gl.enableVertexAttribArray(loc.p); gl.vertexAttribPointer(loc.p, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, o.wb); gl.enableVertexAttribArray(loc.w); gl.vertexAttribPointer(loc.w, 4, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, o.ib); gl.bindTexture(gl.TEXTURE_2D, o.tex);
    gl.drawElements(gl.TRIANGLES, o.n, gl.UNSIGNED_SHORT, 0);
    return cv;
  }
  window.BDD_WARP = { M: M, canvas: function () { return cv; }, has: function (id) { return !!LIMBS[id] && init(); }, render: render, limbs: function (id) { return LIMBS[id]; } };
})();
/* 不用 WebGL 的版本（桌宠用：有的 Windows 显卡在透明窗口里画 WebGL 会错位或者画不出来）
 * 一样的网格变形，用 2D 画布一个个三角形贴图；不动的部分合成一块一次画完，只有手脚附近的小三角单独画
 * BDD_WARP2D.draw(id, ctx, size, [aL, aR, fL, fR], [tyL, tyR]) → 画好返回 true，图还没加载好返回 false */
(function () {
  var LIMBS = window.BDD_LIMBS || {}, BASE = window.BDD_WARP_BASE || 'images/illus/';
  var M = .25, N = 22, docs = {};
  function smooth(a, b, x) { var t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function build(id) {
    var L = LIMBS[id], K = ['aL', 'aR', 'fL', 'fR'], o = { L: L, img: new Image(), ready: false };
    var P = [], W = [], x, y, i;
    for (y = 0; y <= N; y++) for (x = 0; x <= N; x++) {
      var px = -M + (1 + 2 * M) * x / N, py = -M + (1 + 2 * M) * y / N, sum = 0, ws = [0, 0, 0, 0];
      for (i = 0; i < 4; i++) {
        var e = L[K[i]]; if (!e) continue;
        var r = Math.sqrt(Math.pow((px - e[0]) / e[2], 2) + Math.pow((py - e[1]) / e[3], 2));
        ws[i] = 1 - smooth(i < 2 ? .65 : .5, i < 2 ? 1.2 : 1.15, r); sum += ws[i];
      }
      if (sum > 1) for (i = 0; i < 4; i++) ws[i] /= sum;
      P.push([px, py]); W.push(ws);
    }
    o.P = P; o.W = W;
    o.img.onload = function () {
      // 哪些格子里有图（透明的格子不画）
      var c = document.createElement('canvas'), g = 64; c.width = c.height = g; var cx = c.getContext('2d'); cx.drawImage(o.img, 0, 0, g, g);
      var A = cx.getImageData(0, 0, g, g).data, cells = [], stat = [];
      for (var cy = 0; cy < N; cy++) for (var cx2 = 0; cx2 < N; cx2++) {
        var a = cy * (N + 1) + cx2, b = a + 1, c2 = a + N + 1, d = c2 + 1, p0 = P[a], p3 = P[d], has = false;
        var x0 = Math.max(0, Math.floor(p0[0] * g) - 1), x1 = Math.min(g - 1, Math.ceil(p3[0] * g) + 1), y0 = Math.max(0, Math.floor(p0[1] * g) - 1), y1 = Math.min(g - 1, Math.ceil(p3[1] * g) + 1);
        for (var yy = y0; yy <= y1 && !has; yy++) for (var xx = x0; xx <= x1; xx++) if (A[(yy * g + xx) * 4 + 3] > 6) { has = true; break; }
        if (!has || x1 < x0 || y1 < y0) continue;
        var arm = Math.max(W[a][0], W[a][1], W[d][0], W[d][1], W[b][0], W[b][1], W[c2][0], W[c2][1]);
        var foot = Math.max(W[a][2], W[a][3], W[d][2], W[d][3], W[b][2], W[b][3], W[c2][2], W[c2][3]);
        if (arm === 0 && foot === 0) stat.push([p0[0], p0[1], p3[0] - p0[0], p3[1] - p0[1]]);
        else { var key = arm - foot * .5; cells.push([key, a, b, c2], [key, b, d, c2]); }
      }
      cells.sort(function (p, q) { return p[0] - q[0]; });
      o.cells = cells; o.stat = stat; o.ready = true;
    };
    o.img.src = BASE + id + '.webp';
    return o;
  }
  var rad = Math.PI / 180, K4 = ['aL', 'aR', 'fL', 'fR'];
  // org = 原图左上角在画布上的位置（像素），unit = 原图在画布上多宽（像素）；不给就按 S 见方、四周留 M
  function draw(id, ctx, S, ang, ty, org, unit) {
    if (!LIMBS[id]) return false;
    var o = docs[id] || (docs[id] = build(id));
    if (!o.ready) return false;
    var L = o.L, P = o.P, W = o.W, img = o.img, iw = img.naturalWidth, ih = img.naturalHeight, k = unit || S / (1 + 2 * M);
    var ox = org ? org[0] : M * k, oy = org ? org[1] : M * k;
    var piv = [], cs = [], sn = [];
    for (var i = 0; i < 4; i++) { var e = L[K4[i]] || [0, 0, 1, 1, 0, 0]; piv.push([e[4], e[5]]); cs.push(0); sn.push(0); }
    // 每个网格点变形后的位置（屏幕像素）
    var Q = new Array(P.length);
    for (var j = 0; j < P.length; j++) {
      var p = P[j], w = W[j], qx = p[0], qy = p[1];
      for (i = 0; i < 4; i++) {
        if (!w[i]) continue;
        var a = (ang[i] || 0) * rad * w[i], c = Math.cos(a), s = Math.sin(a), dx = p[0] - piv[i][0], dy = p[1] - piv[i][1];
        qx += c * dx - s * dy - dx; qy += s * dx + c * dy - dy + (i >= 2 ? (ty[i - 2] || 0) * w[i] : 0);
      }
      Q[j] = [ox + qx * k, oy + qy * k];
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    function tri(t) {
      var A = P[t[1]], B = P[t[2]], C = P[t[3]], a2 = Q[t[1]], b2 = Q[t[2]], c2 = Q[t[3]];
      var u0 = A[0] * iw, v0 = A[1] * ih, u1 = B[0] * iw, v1 = B[1] * ih, u2 = C[0] * iw, v2 = C[1] * ih;
      var det = (u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0); if (!det) return;
      var x0 = a2[0], y0 = a2[1], x1 = b2[0], y1 = b2[1], x2 = c2[0], y2 = c2[1];
      var ma = ((x1 - x0) * (v2 - v0) - (x2 - x0) * (v1 - v0)) / det, mc = ((x2 - x0) * (u1 - u0) - (x1 - x0) * (u2 - u0)) / det;
      var mb = ((y1 - y0) * (v2 - v0) - (y2 - y0) * (v1 - v0)) / det, md = ((y2 - y0) * (u1 - u0) - (y1 - y0) * (u2 - u0)) / det;
      var me = x0 - ma * u0 - mc * v0, mf = y0 - mb * u0 - md * v0;
      // 三角形往外扩一点点，接缝处不会露出细线
      var gx = (x0 + x1 + x2) / 3, gy = (y0 + y1 + y2) / 3, ex = function (x, g) { return x + (x - g) * .08 + (x > g ? 1 : -1); };
      ctx.save(); ctx.beginPath(); ctx.moveTo(ex(x0, gx), ex(y0, gy)); ctx.lineTo(ex(x1, gx), ex(y1, gy)); ctx.lineTo(ex(x2, gx), ex(y2, gy)); ctx.closePath(); ctx.clip();
      ctx.setTransform(ma, mb, mc, md, me, mf); ctx.drawImage(img, 0, 0); ctx.restore();
    }
    var cells = o.cells, n = 0;
    while (n < cells.length && cells[n][0] < 0) tri(cells[n++]);           // 脚（在身体后面）
    // 不动的部分：一块画完
    ctx.save(); ctx.beginPath();
    o.stat.forEach(function (r) { ctx.rect(ox + r[0] * k - .5, oy + r[1] * k - .5, r[2] * k + 1, r[3] * k + 1); });
    ctx.clip(); ctx.drawImage(img, ox, oy, k, k); ctx.restore();
    while (n < cells.length) tri(cells[n++]);                                // 手（在身体前面）
    return true;
  }
  window.BDD_WARP2D = { M: M, draw: draw, limbs: function (id) { return LIMBS[id]; } };
})();
