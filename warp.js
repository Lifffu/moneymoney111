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
