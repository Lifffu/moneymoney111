/* 布兜兜大作战：美术素材（全部是矢量，跟着程序走，不用联网） */
(function (root) {
  // 羁绊徽章的图案（24×24 线条图标）
  var TRAIT = {
    meow: '<path d="M5 9l1-5 4 3h4l4-3 1 5v4a7 7 0 0 1-14 0z"/><circle cx="9.5" cy="12.5" r="1"/><circle cx="14.5" cy="12.5" r="1"/>',
    woof: '<ellipse cx="12" cy="15" rx="4.5" ry="3.8"/><circle cx="6.5" cy="9.5" r="1.9"/><circle cx="10" cy="6.5" r="1.9"/><circle cx="14" cy="6.5" r="1.9"/><circle cx="17.5" cy="9.5" r="1.9"/>',
    bear: '<circle cx="6.5" cy="7" r="2.6"/><circle cx="17.5" cy="7" r="2.6"/><circle cx="12" cy="13" r="7"/><ellipse cx="12" cy="15.5" rx="2.6" ry="2"/>',
    splash: '<path d="M12 3c3.5 4.6 6 8 6 11a6 6 0 0 1-12 0c0-3 2.5-6.4 6-11z"/><path d="M9.5 14.5a2.6 2.6 0 0 0 2.6 2.6" stroke-linecap="round"/>',
    forest: '<path d="M12 3c5 3 7 8 4.5 13S7 19 7 19s-3-6 0-10 5-6 5-6z"/><path d="M8 19l7-10" stroke-linecap="round"/>',
    farm: '<circle cx="12" cy="9" r="3"/><path d="M12 12v9M12 16c-2.5 0-4.5-1.6-5-4M12 18c2.5 0 4.5-1.6 5-4" stroke-linecap="round"/><path d="M9 6.5L7 4M15 6.5l2-2.5" stroke-linecap="round"/>',
    guard: '<path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4" stroke-linecap="round" stroke-linejoin="round"/>',
    snack: '<circle cx="12" cy="12" r="8"/><circle cx="9" cy="10" r="1.2"/><circle cx="14.5" cy="9.5" r="1.2"/><circle cx="13.5" cy="14.5" r="1.2"/><circle cx="8.8" cy="14.6" r="1"/>',
    prank: '<path d="M13 3L5 13.5h6l-1 7.5 8-10.5h-6z" stroke-linejoin="round"/>',
    sing: '<path d="M9 17V6l10-2v11" stroke-linecap="round" stroke-linejoin="round"/><circle cx="7" cy="17.5" r="2.4"/><circle cx="17" cy="15.5" r="2.4"/>',
    dream: '<path d="M15.5 4a8 8 0 1 0 4.5 13A7 7 0 0 1 15.5 4z"/><path d="M18.5 3.5l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7z"/>'
  };
  function traitSvg(k) { return '<svg class="ti" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">' + (TRAIT[k] || '') + '</svg>'; }
  // 噩梦团子：带光泽的果冻，眼睛会发光
  function foe(kind) {
    var c = { blob: ['#6b55c9', '#3a2a7c', '#b9a8ff'], spike: ['#9a5ad8', '#4b2384', '#ffd36b'], big: ['#4a3f95', '#221a52', '#ff8fb3'], king: ['#3a2470', '#150b33', '#ff4f7a'] }[kind] || ['#6b55c9', '#3a2a7c', '#fff'];
    var id = 'fg' + kind;
    var body = kind === 'spike'
      ? '<path d="M50 8l8 16 17-7-4 18 18 7-16 10 8 17-19-3-12 15-12-15-19 3 8-17-16-10 18-7-4-18 17 7z" fill="url(#' + id + ')"/>'
      : '<path d="M50 ' + (kind === 'big' ? 14 : 20) + 'c' + (kind === 'big' ? '30 0 44 22 44 44 0 18-15 26-44 26S6 82 6 64C6 40 20 14 50 14z' : '24 0 38 20 38 40 0 16-14 26-38 26S12 76 12 60c0-20 14-40 38-40z') + '" fill="url(#' + id + ')"/>';
    var crown = kind === 'king' ? '<path d="M28 22l8 9 14-17 14 17 8-9 2 16H26z" fill="#ffd45e" stroke="#a5701c" stroke-width="2" stroke-linejoin="round"/><circle cx="50" cy="16" r="3" fill="#ff4f7a"/>' : '';
    return '<svg class="foe-svg" viewBox="0 0 100 100"><defs><radialGradient id="' + id + '" cx="38%" cy="30%" r="75%"><stop offset="0" stop-color="' + c[0] + '"/><stop offset="1" stop-color="' + c[1] + '"/></radialGradient>' +
      '<filter id="gl' + kind + '"><feGaussianBlur stdDeviation="2.2"/></filter></defs>' + body + crown +
      '<ellipse cx="38" cy="38" rx="12" ry="7" fill="#fff" opacity=".22" transform="rotate(-25 38 38)"/>' +
      '<g filter="url(#gl' + kind + ')"><ellipse cx="40" cy="56" rx="5.5" ry="6.5" fill="' + c[2] + '"/><ellipse cx="60" cy="56" rx="5.5" ry="6.5" fill="' + c[2] + '"/></g>' +
      '<ellipse cx="40" cy="56" rx="3.6" ry="4.6" fill="' + c[2] + '"/><ellipse cx="60" cy="56" rx="3.6" ry="4.6" fill="' + c[2] + '"/><circle cx="41" cy="54.5" r="1.2" fill="#fff"/><circle cx="61" cy="54.5" r="1.2" fill="#fff"/>' +
      '<path d="M42 68q8 5 16 0" stroke="' + c[2] + '" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".9"/></svg>';
  }
  var ICON = {
    coin: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5" fill="#ffcf4a" stroke="#b07a12" stroke-width="1.6"/><circle cx="12" cy="12" r="6" fill="none" stroke="#e0a21c" stroke-width="1.4"/><path d="M9.5 9.5l2.5-1.5 2.5 1.5" stroke="#fff6c9" stroke-width="1.4" fill="none" stroke-linecap="round"/></svg>',
    heart: '<svg viewBox="0 0 24 24"><path d="M12 20.5s-8-4.8-8-11A4.6 4.6 0 0 1 12 6.6 4.6 4.6 0 0 1 20 9.5c0 6.2-8 11-8 11z" fill="#ff6f91" stroke="#c23a5c" stroke-width="1.4"/><ellipse cx="8.6" cy="9.3" rx="1.6" ry="1.1" fill="#fff" opacity=".7"/></svg>',
    reroll: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 0 0-14.5-4.5M4 13a8 8 0 0 0 14.5 4.5"/><path d="M5 3v4h4M19 21v-4h-4"/></svg>',
    up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V6M6 11l6-6 6 6"/></svg>',
    sword: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 4H20v5.5L10 19.5 4.5 14z"/><path d="M7 17l-3 3M8.5 13l2.5 2.5"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 7h14M5 12h14M5 17h14"/></svg>'
  };
  // 老虎机上的图案
  var SYM = {
    coin: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="17" fill="#ffcf4a" stroke="#a8700e" stroke-width="2.5"/><circle cx="24" cy="24" r="11" fill="none" stroke="#e0a21c" stroke-width="2.5"/><path d="M19 20l5-3 5 3" stroke="#fff6c9" stroke-width="2.5" fill="none" stroke-linecap="round"/><ellipse cx="17" cy="15" rx="4" ry="2.5" fill="#fff" opacity=".6" transform="rotate(-30 17 15)"/></svg>',
    xp: '<svg viewBox="0 0 48 48"><path d="M24 5l5.5 11.5 12.5 1.8-9 8.8 2.1 12.5L24 33.7 12.9 39.6 15 27.1 6 18.3l12.5-1.8z" fill="#7fd3ff" stroke="#2a78b8" stroke-width="2.5" stroke-linejoin="round"/><path d="M24 30V17M19 22l5-5 5 5" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    gift: '<svg viewBox="0 0 48 48"><rect x="8" y="19" width="32" height="22" rx="4" fill="#ff8fb3" stroke="#b83a64" stroke-width="2.5"/><rect x="6" y="13" width="36" height="9" rx="3" fill="#ffb3cb" stroke="#b83a64" stroke-width="2.5"/><path d="M24 13v28" stroke="#ffd45e" stroke-width="5"/><path d="M24 13c-4-7-12-6-10-1 2 4 10 1 10 1zM24 13c4-7 12-6 10-1-2 4-10 1-10 1z" fill="#ffd45e" stroke="#a8700e" stroke-width="2"/></svg>',
    helm: '<svg viewBox="0 0 48 48"><path d="M8 30c0-11 7-19 16-19s16 8 16 19z" fill="#ffd45e" stroke="#a8700e" stroke-width="2.5"/><rect x="6" y="29" width="36" height="7" rx="3.5" fill="#f5a623" stroke="#a8700e" stroke-width="2.5"/><path d="M24 11V6" stroke="#a8700e" stroke-width="2.5"/><circle cx="24" cy="5" r="3" fill="#ff6f91"/><ellipse cx="17" cy="20" rx="3.5" ry="2" fill="#fff" opacity=".6" transform="rotate(-35 17 20)"/></svg>',
    heart: '<svg viewBox="0 0 48 48"><path d="M24 41S7 31 7 18.5A9 9 0 0 1 24 13a9 9 0 0 1 17 5.5C41 31 24 41 24 41z" fill="#ff6f91" stroke="#b8304f" stroke-width="2.5"/><ellipse cx="16" cy="18" rx="3.5" ry="2.2" fill="#fff" opacity=".7"/></svg>',
    wild: '<svg viewBox="0 0 48 48"><defs><linearGradient id="wg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe58a"/><stop offset=".5" stop-color="#ff8fb3"/><stop offset="1" stop-color="#9b84ff"/></linearGradient></defs><path d="M24 3l4.5 16.5L45 24l-16.5 4.5L24 45l-4.5-16.5L3 24l16.5-4.5z" fill="url(#wg)" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><circle cx="37" cy="10" r="3" fill="#fff"/><circle cx="10" cy="37" r="2" fill="#fff"/></svg>'
  };
  var AUG_ICON = { atk: '⚔️', hp: '🧸', as: '🔔', shield: '🛡️', crit: '💥', mana: '🔮', gold: '🪙', friend: '💞', nosulk: '🕊️' };
  // 战场背景：夜晚的梦境森林（远山、棒棒糖树、发光蘑菇、萤火虫），900×448
  function scene() {
    var trees = '', i, x, h, c = ['#3d2f7c', '#523f96', '#2f2568'];
    for (i = 0; i < 9; i++) { x = 20 + i * 108 + (i % 2) * 30; h = 90 + (i * 37) % 60; trees += '<g transform="translate(' + x + ' ' + (238 - h) + ')"><rect x="-4" y="' + (h * .55) + '" width="8" height="' + (h * .5) + '" rx="3" fill="#2d2456"/><circle cx="0" cy="' + (h * .4) + '" r="' + (h * .34) + '" fill="' + c[i % 3] + '"/><circle cx="' + (-h * .12) + '" cy="' + (h * .3) + '" r="' + (h * .12) + '" fill="#fff" opacity=".07"/></g>'; }
    var shrooms = '';
    [[60, 420, 1], [180, 436, .8], [760, 428, 1.1], [850, 412, .9], [470, 440, .7]].forEach(function (m) { shrooms += '<g transform="translate(' + m[0] + ' ' + m[1] + ') scale(' + m[2] + ')"><rect x="-3" y="-10" width="6" height="12" rx="3" fill="#f3e6ff"/><path d="M-14 -9a14 11 0 0 1 28 0z" fill="#ff8fb3"/><circle cx="-5" cy="-14" r="2.4" fill="#fff"/><circle cx="5" cy="-12" r="1.8" fill="#fff"/><ellipse cx="0" cy="-10" rx="22" ry="14" fill="#ff8fb3" opacity=".18"/></g>'; });
    var flies = '';
    for (i = 0; i < 18; i++) flies += '<circle class="fly" style="--d:' + (i * .37 % 3).toFixed(2) + 's" cx="' + ((i * 97) % 880 + 10) + '" cy="' + (60 + (i * 53) % 330) + '" r="' + (1.4 + (i % 3) * .6) + '" fill="#fff3b0"/>';
    var grass = '';
    for (i = 0; i < 40; i++) { x = (i * 23.3) % 900; grass += '<path d="M' + x + ' ' + (448) + 'q2 -10 4 0q2 -14 4 0" fill="#7a63c9" opacity=".5"/>'; }
    return '<svg class="scene" viewBox="0 0 900 448" preserveAspectRatio="xMidYMid slice"><defs>' +
      '<linearGradient id="scSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#140f36"/><stop offset=".5" stop-color="#3a2a78"/><stop offset=".8" stop-color="#8a4f9e"/><stop offset="1" stop-color="#d77aa6"/></linearGradient>' +
      '<radialGradient id="scMoon" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff6d8"/><stop offset=".5" stop-color="#ffe7a3" stop-opacity=".55"/><stop offset="1" stop-color="#ffe7a3" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="scGround" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5d4bb0"/><stop offset=".4" stop-color="#3f3290"/><stop offset="1" stop-color="#22195a"/></linearGradient>' +
      '<radialGradient id="scPath" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#b9a2ff" stop-opacity=".35"/><stop offset=".7" stop-color="#8f78d8" stop-opacity=".12"/><stop offset="1" stop-color="#8f78d8" stop-opacity="0"/></radialGradient><radialGradient id="scGlowL" cx="0" cy="50%" r="60%"><stop offset="0" stop-color="#ffd2ea" stop-opacity=".55"/><stop offset="1" stop-color="#ffd2ea" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="scGlowR" cx="100%" cy="50%" r="60%"><stop offset="0" stop-color="#ff4f7a" stop-opacity=".35"/><stop offset="1" stop-color="#ff4f7a" stop-opacity="0"/></radialGradient></defs>' +
      '<rect width="900" height="448" fill="url(#scSky)"/><circle cx="700" cy="70" r="90" fill="url(#scMoon)"/><circle cx="700" cy="70" r="26" fill="#fff3cf"/>' +
      '<path d="M0 210 Q120 150 240 196 T480 186 T720 176 T900 196 V448 H0z" fill="#2c2358"/>' +
      '<path d="M0 236 Q160 196 320 228 T640 218 T900 230 V448 H0z" fill="#352b69"/>' + trees +
      '<path d="M0 262 Q225 236 450 250 T900 258 V448 H0z" fill="url(#scGround)"/>' +
      '<ellipse cx="450" cy="335" rx="440" ry="100" fill="url(#scPath)"/><ellipse cx="450" cy="262" rx="460" ry="10" fill="#ffd6f0" opacity=".25"/>' + grass + shrooms +
      '<rect width="900" height="448" fill="url(#scGlowL)"/><rect width="900" height="448" fill="url(#scGlowR)"/>' + flies + '</svg>';
  }
  // 左边的梦之门、右边的噩梦漩涡
  var PORTAL = {
    dream: '<svg viewBox="0 0 80 120"><path d="M8 118V44a32 32 0 0 1 64 0v74z" fill="#3a2a6e" stroke="#ffd45e" stroke-width="4"/><path d="M18 118V48a22 22 0 0 1 44 0v70z" fill="url(#pdg)"/><defs><radialGradient id="pdg" cx="50%" cy="60%" r="60%"><stop offset="0" stop-color="#fff6d8"/><stop offset=".6" stop-color="#ffb3d1"/><stop offset="1" stop-color="#9b84ff"/></radialGradient></defs><circle cx="40" cy="22" r="6" fill="#ffd45e"/></svg>',
    nightmare: '<svg viewBox="0 0 100 100"><defs><radialGradient id="pnm" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#0d0620"/><stop offset=".55" stop-color="#3a1460"/><stop offset=".8" stop-color="#ff4f7a" stop-opacity=".6"/><stop offset="1" stop-color="#ff4f7a" stop-opacity="0"/></radialGradient></defs><circle cx="50" cy="50" r="48" fill="url(#pnm)"/><path class="swirl" d="M50 22a28 28 0 1 1-26 18M50 34a16 16 0 1 1-14 10" stroke="#c78bff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/></svg>'
  };
  // 老虎机顶上的月亮徽章
  var CREST = '<svg viewBox="0 0 160 60"><path d="M10 50 Q80 -6 150 50" stroke="#a8700e" stroke-width="5" fill="none"/><path d="M14 50 Q80 0 146 50" stroke="#ffd45e" stroke-width="3" fill="none"/><circle cx="80" cy="26" r="22" fill="#2b1d55" stroke="#ffd45e" stroke-width="3"/><path d="M88 12a15 15 0 1 0 6 26 12 12 0 0 1-6-26z" fill="#ffe9a8"/><circle cx="70" cy="18" r="2" fill="#fff"/><circle cx="62" cy="30" r="1.4" fill="#fff"/><path d="M40 40l4-8 4 8-4 4zM112 40l4-8 4 8-4 4z" fill="#ff8fb3"/></svg>';
  root.BDD_GAME_ART = { traitSvg: traitSvg, foe: foe, ICON: ICON, SYM: SYM, AUG_ICON: AUG_ICON, scene: scene, PORTAL: PORTAL, CREST: CREST };
})(typeof window !== 'undefined' ? window : globalThis);
