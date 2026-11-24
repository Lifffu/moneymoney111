/* 布兜兜卡通版：17 只都用矢量画（有手有脚，会走路、眨眼、睡觉）
 * 乐园里用这个代替照片抠图。BDD_TOON.svg(id) 返回一段 <svg>，四肢、头、眼睛都是单独的组，
 * 用 CSS 变量控制：--al/--ar 左右手、--ll/--lr 左右脚、--hd 头歪、--bo 身体上下、--blink 眨眼
 * 表情：在 <svg> 上加 class：e-closed（闭眼睡觉）、e-happy（笑眯眼）、e-dizzy（晕）
 * ★ 想改某只的样子：改下面 T 里它那一行（颜色、耳朵、脸、鼻子、衣服花纹、尾巴）
 */
(function (root) {
  'use strict';
  var INK = '#2a2440';
  // fur 身体毛色，limb 手脚颜色，ear 耳朵：pointy 尖 / round 圆 / long 长垂 / side 两边 / big 大象 / small 小猪 / none / sheep
  // face 脸：none / muzzle 浅色嘴巴 / lower 下半张脸白 / patch 熊猫眼圈 / mask 暹罗深色脸 / heart 猴子企鹅的浅色脸 / calico 三花
  // nose：dot 小粉鼻 / big 大黑鼻 / bear 熊鼻 / snout 猪鼻 / beak 鸭嘴 / trunk 象鼻
  // dress 衣服：[花纹, 底色, 花纹色1, 花纹色2]  花纹：stars 星星 / gingham 格子 / floral 小花 / dots 圆点 / patch 拼布
  var T = {
    dog:          { fur: '#ffffff', limb: '#ffffff', ear: 'pointy', earIn: '#ffb7c5', face: 'none', nose: 'big', dress: ['gingham', '#fdf6e8', '#5b8fe0', '#e0484f'] },
    panda:        { fur: '#ffffff', limb: '#2b2b33', ear: 'round', earC: '#2b2b33', earIn: '#2b2b33', face: 'patch', faceC: '#2b2b33', nose: 'bear', dress: ['stars', '#ffffff', '#ff6f9a', '#5b8fe0'] },
    siamese:      { fur: '#f4e8de', limb: '#6b4630', ear: 'pointy', earC: '#6b4630', earIn: '#a87b5e', face: 'mask', faceC: '#6b4630', nose: 'dot', eye: '#3fb5c9', tail: 'thin', tailC: '#6b4630', dress: ['floral', '#eef4fb', '#f2b8c6', '#9cc7e8'] },
    husky:        { fur: '#9aa0b5', limb: '#9aa0b5', ear: 'pointy', earIn: '#f3f3f6', face: 'lower', faceC: '#ffffff', nose: 'bear', tail: 'fluffy', tailC: '#9aa0b5', dress: ['dots', '#e8eef8', '#9aa9c8', '#c45a6a'] },
    otter:        { fur: '#a8723f', limb: '#a8723f', ear: 'round', earIn: '#7a4f2a', face: 'muzzle', faceC: '#f1dcc4', nose: 'bear', tail: 'thick', tailC: '#8f5f33', dress: ['floral', '#fff6f1', '#e36d8a', '#8cc49a'] },
    fox:          { fur: '#e2692b', limb: '#e2692b', ear: 'pointy', earIn: '#ffffff', face: 'lower', faceC: '#ffffff', nose: 'bear', tail: 'fox', tailC: '#e2692b', dress: ['floral', '#fff7ea', '#f0a35e', '#b9cf8d'] },
    penguin:      { fur: '#23262f', limb: '#23262f', ear: 'none', face: 'heart', faceC: '#ffffff', nose: 'beak', dress: ['patch', '#f6f0fb', '#cfe3f7', '#fbd6e2'] },
    teddy:        { fur: '#b58e6c', limb: '#b58e6c', ear: 'round', earIn: '#e9d2bd', face: 'muzzle', faceC: '#e4c9ae', nose: 'bear', dress: ['floral', '#f2fbf5', '#f4a6b8', '#9ed4b8'] },
    redpanda:     { fur: '#cc5a20', limb: '#5a2e1a', ear: 'round', earIn: '#ffffff', face: 'lower', faceC: '#ffffff', nose: 'bear', tail: 'striped', tailC: '#cc5a20', dress: ['floral', '#fff8f0', '#e98c6a', '#9cc0d8'] },
    elephant:     { fur: '#9ca1ba', limb: '#9ca1ba', ear: 'big', earIn: '#f4c6d4', face: 'none', nose: 'trunk', dress: ['gingham', '#fdf6e8', '#5b8fe0', '#e0484f'] },
    piggy:        { fur: '#f7b6be', limb: '#f7b6be', ear: 'small', earIn: '#f08b9a', face: 'none', nose: 'snout', tail: 'curly', tailC: '#f08b9a', dress: ['floral', '#fff8f6', '#e7607d', '#9cc89c'] },
    duck:         { fur: '#ffd95c', limb: '#f39a2c', ear: 'none', face: 'none', nose: 'beak', tuft: true, dress: ['stars', '#ffffff', '#ffc64d', '#ff8fab'] },
    bunny:        { fur: '#f7cbc5', limb: '#f7cbc5', ear: 'long', earIn: '#fff3e6', earPat: true, face: 'none', nose: 'dot', dress: ['floral', '#fffaf4', '#f2a0ae', '#b6d39c'] },
    monkey:       { fur: '#c4925f', limb: '#c4925f', ear: 'side', earIn: '#fbe6d6', face: 'heart', faceC: '#fbe6d6', nose: 'dot', tail: 'curly', tailC: '#a87445', dress: ['stars', '#ffffff', '#ffc64d', '#ff8fab'] },
    secret_sheep: { fur: '#fffdf8', limb: '#f6ece0', ear: 'sheep', earIn: '#ffd3c4', face: 'sheepface', faceC: '#ffe9de', nose: 'dot', fluffy: true, dress: ['patch', '#fbf7ee', '#cfe1f7', '#f9e4b6'] },
    secret_cat:   { fur: '#ffffff', limb: '#ffffff', ear: 'pointy', earIn: '#ffc9d3', face: 'calico', nose: 'dot', eye: '#3fb5c9', tail: 'thin', tailC: '#6b4630', dress: ['stars', '#ffffff', '#ffc64d', '#8fb8ff'] },
    secret_bunny: { fur: '#fffdfb', limb: '#fffdfb', ear: 'long', earIn: '#fff6d8', earPat: true, face: 'none', nose: 'dot', tag: true, dress: ['floral', '#fbfff2', '#f7d46a', '#a9d69a'] }
  };
  function shade(hex, k) {
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255;
    function f(v) { return Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))); }
    return '#' + ((1 << 24) | (f(r) << 16) | (f(g) << 8) | f(b)).toString(16).slice(1);
  }
  var S = 'stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"';
  function pattern(id, d) {
    var kind = d[0], bg = d[1], c1 = d[2], c2 = d[3], p = '<pattern id="' + id + '" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="' + bg + '"/>';
    if (kind === 'stars') p += '<path d="M4 2l1 2.4 2.4.3-1.8 1.6.5 2.4L4 7.5 1.9 8.7l.5-2.4L.6 4.7 3 4.4z" fill="' + c1 + '"/><path d="M12 9l.8 1.8 1.9.2-1.4 1.2.4 1.9-1.7-1-1.7 1 .4-1.9-1.4-1.2 1.9-.2z" fill="' + c2 + '"/>';
    else if (kind === 'gingham') p += '<rect x="0" y="0" width="5" height="16" fill="' + c1 + '" opacity=".55"/><rect x="0" y="0" width="16" height="5" fill="' + c1 + '" opacity=".55"/><path d="M11 0v16M0 11h16" stroke="' + c2 + '" stroke-width=".9"/>';
    else if (kind === 'floral') p += '<g fill="' + c1 + '"><circle cx="4" cy="4" r="1.3"/><circle cx="6.2" cy="4" r="1.3"/><circle cx="5.1" cy="2.3" r="1.3"/><circle cx="5.1" cy="5.6" r="1.3"/></g><circle cx="5.1" cy="4" r=".8" fill="#ffe08a"/><path d="M11 11q2-2 4 0" stroke="' + c2 + '" stroke-width="1.1" fill="none"/><circle cx="12" cy="13" r="1" fill="' + c2 + '"/>';
    else if (kind === 'dots') p += '<circle cx="4" cy="4" r="1.2" fill="' + c1 + '"/><circle cx="12" cy="12" r="1.2" fill="' + c1 + '"/><circle cx="12" cy="4" r=".7" fill="' + c2 + '"/>';
    else if (kind === 'patch') p += '<rect width="8" height="8" fill="' + c1 + '"/><rect x="8" y="8" width="8" height="8" fill="' + c2 + '"/><path d="M0 8h16M8 0v16" stroke="#ffffff" stroke-width=".8" stroke-dasharray="1.4 1.2"/>';
    return p + '</pattern>';
  }
  function ears(t) {
    var c = t.earC || t.fur, ci = t.earIn || shade(c, .4), o = '';
    if (t.ear === 'pointy') o = '<path d="M31 40 L33 6 L56 24 Z" fill="' + c + '" ' + S + '/><path d="M36 33 L37.5 14 L50 25 Z" fill="' + ci + '"/>' +
                              '<path d="M89 40 L87 6 L64 24 Z" fill="' + c + '" ' + S + '/><path d="M84 33 L82.5 14 L70 25 Z" fill="' + ci + '"/>';
    else if (t.ear === 'round') o = '<circle cx="35" cy="20" r="11" fill="' + c + '" ' + S + '/><circle cx="35" cy="20" r="5.5" fill="' + ci + '"/><circle cx="85" cy="20" r="11" fill="' + c + '" ' + S + '/><circle cx="85" cy="20" r="5.5" fill="' + ci + '"/>';
    else if (t.ear === 'long') o = '<g transform="rotate(-18 44 22)"><ellipse cx="44" cy="-2" rx="9.5" ry="26" fill="' + c + '" ' + S + '/><ellipse cx="44" cy="0" rx="5" ry="19" fill="' + (t.earPat ? 'url(#tnear-' + t.k + ')' : ci) + '"/></g>' +
                              '<g transform="rotate(32 78 22)"><ellipse cx="78" cy="-2" rx="9.5" ry="26" fill="' + c + '" ' + S + '/><ellipse cx="78" cy="0" rx="5" ry="19" fill="' + (t.earPat ? 'url(#tnear-' + t.k + ')' : ci) + '"/></g>';
    else if (t.ear === 'side') o = '<circle cx="28" cy="46" r="11" fill="' + c + '" ' + S + '/><circle cx="28" cy="46" r="6" fill="' + ci + '"/><circle cx="92" cy="46" r="11" fill="' + c + '" ' + S + '/><circle cx="92" cy="46" r="6" fill="' + ci + '"/>';
    else if (t.ear === 'big') o = '<ellipse cx="24" cy="44" rx="17" ry="21" fill="' + c + '" ' + S + '/><ellipse cx="26" cy="44" rx="10" ry="14" fill="' + ci + '"/><ellipse cx="96" cy="44" rx="17" ry="21" fill="' + c + '" ' + S + '/><ellipse cx="94" cy="44" rx="10" ry="14" fill="' + ci + '"/>';
    else if (t.ear === 'small') o = '<path d="M33 30 L36 12 L50 22 Z" fill="' + c + '" ' + S + '/><path d="M87 30 L84 12 L70 22 Z" fill="' + c + '" ' + S + '/><path d="M37.5 25 L38.5 17 L45 22 Z" fill="' + ci + '"/><path d="M82.5 25 L81.5 17 L75 22 Z" fill="' + ci + '"/>';
    else if (t.ear === 'sheep') o = '<ellipse cx="25" cy="44" rx="11" ry="6" transform="rotate(-20 25 44)" fill="' + c + '" ' + S + '/><ellipse cx="25" cy="44" rx="6" ry="3" transform="rotate(-20 25 44)" fill="' + ci + '"/>' +
                                '<ellipse cx="95" cy="44" rx="11" ry="6" transform="rotate(20 95 44)" fill="' + c + '" ' + S + '/><ellipse cx="95" cy="44" rx="6" ry="3" transform="rotate(20 95 44)" fill="' + ci + '"/>';
    return o;
  }
  function head(t) {
    var o = '';
    if (t.fluffy) {   // 羊：一圈棉花一样的头
      var ring = '', fill = '';
      for (var i = 0; i < 13; i++) { var a = i / 13 * Math.PI * 2 - Math.PI / 2, x = (60 + Math.cos(a) * 27).toFixed(1), y = (46 + Math.sin(a) * 25).toFixed(1);
        ring += '<circle cx="' + x + '" cy="' + y + '" r="9.8" fill="' + INK + '"/>'; fill += '<circle cx="' + x + '" cy="' + y + '" r="7.6" fill="' + t.fur + '"/>'; }
      ring += '<circle cx="54" cy="16" r="7.2" fill="' + INK + '"/><circle cx="64" cy="14" r="8" fill="' + INK + '"/>'; fill += '<circle cx="54" cy="16" r="5" fill="' + t.fur + '"/><circle cx="64" cy="14" r="5.8" fill="' + t.fur + '"/>';
      o += ring + '<circle cx="60" cy="46" r="29" fill="' + INK + '"/>' + fill + '<circle cx="60" cy="46" r="27" fill="' + t.fur + '"/>';
      o += '<circle cx="49" cy="27" r="4" fill="#ffffff" opacity=".9"/><circle cx="70" cy="24" r="3" fill="#ffffff" opacity=".8"/>';
    } else o += '<ellipse cx="60" cy="44" rx="31" ry="29" fill="' + t.fur + '" ' + S + '/>';
    if (t.horns) o += '<path d="M40 22 q-10-8-4-16 q6-2 8 6" fill="#c9a27a" ' + S + '/><path d="M80 22 q10-8 4-16 q-6-2-8 6" fill="#c9a27a" ' + S + '/>';
    if (t.face === 'muzzle') o += '<ellipse cx="60" cy="56" rx="15" ry="11" fill="' + t.faceC + '"/>';
    else if (t.face === 'sheepface') o += '<path d="M60 32 C 74 32 82 40 82 52 C 82 64 72 70 60 70 C 48 70 38 64 38 52 C 38 40 46 32 60 32 Z" fill="' + t.faceC + '"/>';
    else if (t.face === 'lower') o += '<path d="M31 50 Q36 40 48 46 Q60 52 72 46 Q84 40 89 50 Q86 72 60 73 Q34 72 31 50 Z" fill="' + t.faceC + '"/>';
    else if (t.face === 'patch') o += '<ellipse cx="47" cy="47" rx="8.5" ry="10.5" transform="rotate(28 47 47)" fill="' + t.faceC + '"/><ellipse cx="73" cy="47" rx="8.5" ry="10.5" transform="rotate(-28 73 47)" fill="' + t.faceC + '"/>';
    else if (t.face === 'mask') o += '<ellipse cx="60" cy="49" rx="21" ry="17" fill="' + t.faceC + '"/>';
    else if (t.face === 'heart') o += '<path d="M60 40 C52 26 32 30 34 48 C35 62 48 70 60 70 C72 70 85 62 86 48 C88 30 68 26 60 40 Z" fill="' + t.faceC + '"/>';
    else if (t.face === 'calico') o += '<path d="M30 40 Q30 18 52 16 Q44 30 46 44 Q36 46 30 40 Z" fill="#7a4b2f"/><path d="M72 15 Q90 18 90 38 Q80 30 70 30 Z" fill="#f6d27a"/>';
    // 眼睛（睁 / 闭 / 笑 / 晕）
    var ec = t.eye || null, eyes = '<g class="tn-open">';
    [[47, 50], [73, 50]].forEach(function (p) {
      if (ec) eyes += '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="6.2" ry="7" fill="' + INK + '"/><ellipse cx="' + p[0] + '" cy="' + (p[1] + .7) + '" rx="4.6" ry="5.5" fill="' + ec + '"/><ellipse cx="' + p[0] + '" cy="' + (p[1] + 1) + '" rx="2.4" ry="3.3" fill="' + INK + '"/>';
      else eyes += '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="5.5" ry="6.4" fill="' + (t.face === 'patch' ? '#ffffff' : INK) + '"/>';
      var hc = t.face === 'patch' ? INK : '#fff';
      eyes += '<circle cx="' + (p[0] + 1.8) + '" cy="' + (p[1] - 2.3) + '" r="2.3" fill="' + hc + '"/><circle cx="' + (p[0] - 1.6) + '" cy="' + (p[1] + 2.2) + '" r=".95" fill="' + hc + '" opacity=".85"/>';
    });
    eyes += '</g>';
    var lc = t.face === 'patch' ? '#ffffff' : INK;
    eyes += '<g class="tn-closed"><path d="M42 51 q5 4 10 0 M68 51 q5 4 10 0" stroke="' + lc + '" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>';
    eyes += '<g class="tn-happy"><path d="M42 52 q5 -6 10 0 M68 52 q5 -6 10 0" stroke="' + lc + '" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>';
    eyes += '<g class="tn-dizzy"><path d="M43 47l8 7M51 47l-8 7M69 47l8 7M77 47l-8 7" stroke="' + lc + '" stroke-width="2.2" stroke-linecap="round"/></g>';
    o += '<g class="tn-eyes">' + eyes + '</g>';
    o += '<ellipse cx="37" cy="60" rx="6.5" ry="3.8" fill="#ff8fab" opacity=".5"/><ellipse cx="83" cy="60" rx="6.5" ry="3.8" fill="#ff8fab" opacity=".5"/>';
    // 鼻子 / 嘴
    if (t.nose === 'big') o += '<ellipse cx="60" cy="58" rx="9" ry="7" fill="' + INK + '"/><ellipse cx="57" cy="55.5" rx="2.6" ry="1.6" fill="#fff" opacity=".7"/>';
    else if (t.nose === 'bear') o += '<ellipse cx="60" cy="56" rx="3.6" ry="2.7" fill="' + INK + '"/><path d="M60 58.5v3 M56.5 62 q3.5 2.5 7 0" stroke="' + INK + '" stroke-width="1.7" fill="none" stroke-linecap="round"/>';
    else if (t.nose === 'dot') o += '<path d="M57.8 57 h4.4 l-2.2 2.6 z" fill="#f07a8e" stroke="' + INK + '" stroke-width="1" stroke-linejoin="round"/><path d="M56 61.5 q2 2 4 0 q2 2 4 0" stroke="' + INK + '" stroke-width="1.5" fill="none" stroke-linecap="round"/>';
    else if (t.nose === 'snout') o += '<ellipse cx="60" cy="58" rx="10" ry="7" fill="#f8a0ad" ' + S + '/><ellipse cx="56.5" cy="58" rx="1.8" ry="2.6" fill="' + INK + '"/><ellipse cx="63.5" cy="58" rx="1.8" ry="2.6" fill="' + INK + '"/>';
    else if (t.nose === 'beak') o += '<path d="M51 56 Q60 51 69 56 Q60 64 51 56 Z" fill="#ff9f2e" ' + S + '/>';
    else if (t.nose === 'trunk') o += '<path d="M55 52 Q54 66 58 74 Q61 78 64 75 Q60 66 65 52 Z" fill="' + t.fur + '" ' + S + '/><path d="M57 63h5M58 68h4" stroke="' + INK + '" stroke-width="1.1" opacity=".5"/>';
    if (t.tuft) o += '<path d="M56 16 q2-10 6-8 q-1 5 3 7 q3-4 6-1 q-6 2-15 2z" fill="' + t.fur + '" ' + S + '/>';
    if (t.tag) o += '<path d="M60 16 v-14 a5 5 0 0 1 10 0 v14" fill="none" stroke="#ff8a2a" stroke-width="5" stroke-linecap="round"/>';
    return o;
  }
  function tail(t) {
    var c = t.tailC || t.fur;
    if (t.tail === 'fox') return '<path d="M84 104 Q112 102 112 78 Q100 84 94 80 Q92 96 82 98 Z" fill="' + c + '" ' + S + '/><path d="M112 78 Q106 74 100 80 Q106 84 112 78 Z" fill="#fff"/>';
    if (t.tail === 'striped') return '<path d="M84 106 Q114 104 112 76 Q100 82 92 80 Q92 96 82 98 Z" fill="' + c + '" ' + S + '/><path d="M96 98 Q104 92 104 84 M104 96 Q110 90 110 82" stroke="#5a2e1a" stroke-width="4" fill="none"/>';
    if (t.tail === 'thin') return '<path d="M84 104 Q106 106 104 84 Q102 76 108 74" fill="none" stroke="' + INK + '" stroke-width="7.4" stroke-linecap="round"/><path d="M84 104 Q106 106 104 84 Q102 76 108 74" fill="none" stroke="' + c + '" stroke-width="3.8" stroke-linecap="round"/>';
    if (t.tail === 'curly') return '<path d="M86 104 Q100 104 100 94 Q100 86 93 88 Q88 91 94 95" fill="none" stroke="' + INK + '" stroke-width="7" stroke-linecap="round"/><path d="M86 104 Q100 104 100 94 Q100 86 93 88 Q88 91 94 95" fill="none" stroke="' + c + '" stroke-width="3.4" stroke-linecap="round"/>';
    if (t.tail === 'fluffy') return '<path d="M84 104 Q110 100 106 80 Q98 86 90 84 Q92 96 82 98 Z" fill="' + c + '" ' + S + '/><path d="M106 80 Q100 78 97 84 Q102 86 106 80Z" fill="#fff"/>';
    if (t.tail === 'thick') return '<path d="M82 104 Q108 108 108 92 Q100 96 90 94 Z" fill="' + c + '" ' + S + '/>';
    return '';
  }
  var cache = {};
  function svg(id) {
    if (cache[id]) return cache[id];
    var t = T[id] || T.teddy; t.k = id;
    var limb = t.limb, pad = shade(limb === '#ffffff' || limb === '#fffdfb' ? '#ffd9e0' : limb, .35);
    var defs = '<defs>' + pattern('tnp-' + id, t.dress) + (t.earPat ? pattern('tnear-' + id, ['floral', t.earIn, t.dress[2], t.dress[3]]) : '') + '</defs>';
    var o = '<svg class="tn" viewBox="0 -46 120 176" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' + defs;
    o += '<g class="tn-all">';
    o += '<g class="tn-tail">' + tail(t) + '</g>';
    // 脚
    o += '<g class="tn-legL"><rect x="41" y="98" width="15" height="29" rx="7.5" fill="' + limb + '" ' + S + '/><ellipse cx="48.5" cy="122" rx="4.5" ry="3" fill="' + pad + '"/></g>';
    o += '<g class="tn-legR"><rect x="64" y="98" width="15" height="29" rx="7.5" fill="' + limb + '" ' + S + '/><ellipse cx="71.5" cy="122" rx="4.5" ry="3" fill="' + pad + '"/></g>';
    // 身体（小被子做的裙子）
    o += '<g class="tn-body"><path d="M40 68 Q60 62 80 68 L94 106 Q86 114 74 108 Q60 116 46 108 Q34 114 26 106 Z" fill="url(#tnp-' + id + ')" ' + S + '/>' +
         '<path d="M40 68 Q60 62 80 68 L81 73 Q60 67 39 73 Z" fill="' + t.fur + '" ' + S + '/></g>';
    // 手
    o += '<g class="tn-armL"><rect x="31" y="66" width="14" height="30" rx="7" fill="' + limb + '" ' + S + '/><ellipse cx="38" cy="91" rx="4" ry="3" fill="' + pad + '"/></g>';
    o += '<g class="tn-armR"><rect x="75" y="66" width="14" height="30" rx="7" fill="' + limb + '" ' + S + '/><ellipse cx="82" cy="91" rx="4" ry="3" fill="' + pad + '"/></g>';
    // 头
    o += '<g class="tn-head"><g transform="translate(60 74) scale(1.14) translate(-60 -74)">' + ears(t) + head(t) + '</g></g>';
    o += '</g></svg>';
    cache[id] = o;
    return o;
  }
  root.BDD_TOON = { svg: svg, has: function (id) { return !!T[id]; } };
})(window);
