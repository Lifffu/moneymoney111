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
    var c = { blob: ['#6b55c9', '#3a2a7c', '#b9a8ff'], spike: ['#9a5ad8', '#4b2384', '#ffd36b'], big: ['#4a3f95', '#221a52', '#ff8fb3'], king: ['#3a2470', '#150b33', '#ff4f7a'], chief: ['#6a2f9a', '#25104a', '#ffb347'] }[kind] || ['#6b55c9', '#3a2a7c', '#fff'];
    var id = 'fg' + kind;
    var body = kind === 'spike'
      ? '<path d="M50 8l8 16 17-7-4 18 18 7-16 10 8 17-19-3-12 15-12-15-19 3 8-17-16-10 18-7-4-18 17 7z" fill="url(#' + id + ')"/>'
      : '<path d="M50 ' + (kind === 'big' || kind === 'chief' ? 14 : 20) + 'c' + (kind === 'big' || kind === 'chief' ? '30 0 44 22 44 44 0 18-15 26-44 26S6 82 6 64C6 40 20 14 50 14z' : '24 0 38 20 38 40 0 16-14 26-38 26S12 76 12 60c0-20 14-40 38-40z') + '" fill="url(#' + id + ')"/>';
    var horns = kind === 'chief' ? '<path d="M26 30C18 22 16 12 20 4c4 8 10 12 16 14zM74 30c8-8 10-18 6-26-4 8-10 12-16 14z" fill="#ffb347" stroke="#7a3a04" stroke-width="2" stroke-linejoin="round"/>' : '';
    var brow = kind === 'chief' ? '<path d="M33 45l11 5M67 45l-11 5" stroke="#ffb347" stroke-width="3" stroke-linecap="round"/>' : '';
    var crown = kind === 'king' ? '<path d="M28 22l8 9 14-17 14 17 8-9 2 16H26z" fill="#ffd45e" stroke="#a5701c" stroke-width="2" stroke-linejoin="round"/><circle cx="50" cy="16" r="3" fill="#ff4f7a"/>' : '';
    return '<svg class="foe-svg" viewBox="0 0 100 100"><defs><radialGradient id="' + id + '" cx="38%" cy="30%" r="75%"><stop offset="0" stop-color="' + c[0] + '"/><stop offset="1" stop-color="' + c[1] + '"/></radialGradient>' +
      '<filter id="gl' + kind + '"><feGaussianBlur stdDeviation="2.2"/></filter></defs>' + horns + body + crown + brow +
      '<ellipse cx="38" cy="38" rx="12" ry="7" fill="#fff" opacity=".22" transform="rotate(-25 38 38)"/>' +
      '<g filter="url(#gl' + kind + ')"><ellipse cx="40" cy="56" rx="5.5" ry="6.5" fill="' + c[2] + '"/><ellipse cx="60" cy="56" rx="5.5" ry="6.5" fill="' + c[2] + '"/></g>' +
      '<ellipse cx="40" cy="56" rx="3.6" ry="4.6" fill="' + c[2] + '"/><ellipse cx="60" cy="56" rx="3.6" ry="4.6" fill="' + c[2] + '"/><circle cx="41" cy="54.5" r="1.2" fill="#fff"/><circle cx="61" cy="54.5" r="1.2" fill="#fff"/>' +
      '<path d="M42 68q8 5 16 0" stroke="' + c[2] + '" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".9"/></svg>';
  }
  var ICON = {
    token: '<svg viewBox="0 0 24 24"><defs><linearGradient id="tkn" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f1e6ff"/><stop offset=".45" stop-color="#a77bff"/><stop offset="1" stop-color="#4a1f9a"/></linearGradient></defs><polygon points="12,1.5 21.5,7 21.5,17 12,22.5 2.5,17 2.5,7" fill="url(#tkn)" stroke="#2a0f5a" stroke-width="1.4"/><polygon points="12,6 16.8,8.8 16.8,15.2 12,18 7.2,15.2 7.2,8.8" fill="#2a1060" stroke="#ffe3a0" stroke-width="1"/><path d="M12 8.5l1.1 2.4 2.4 1.1-2.4 1.1L12 15.5l-1.1-2.4L8.5 12l2.4-1.1z" fill="#ffe3a0"/></svg>',
    coin: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5" fill="#ffcf4a" stroke="#b07a12" stroke-width="1.6"/><circle cx="12" cy="12" r="6" fill="none" stroke="#e0a21c" stroke-width="1.4"/><path d="M9.5 9.5l2.5-1.5 2.5 1.5" stroke="#fff6c9" stroke-width="1.4" fill="none" stroke-linecap="round"/></svg>',
    heart: '<svg viewBox="0 0 24 24"><path d="M12 20.5s-8-4.8-8-11A4.6 4.6 0 0 1 12 6.6 4.6 4.6 0 0 1 20 9.5c0 6.2-8 11-8 11z" fill="#ff6f91" stroke="#c23a5c" stroke-width="1.4"/><ellipse cx="8.6" cy="9.3" rx="1.6" ry="1.1" fill="#fff" opacity=".7"/></svg>',
    reroll: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 0 0-14.5-4.5M4 13a8 8 0 0 0 14.5 4.5"/><path d="M5 3v4h4M19 21v-4h-4"/></svg>',
    up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V6M6 11l6-6 6 6"/></svg>',
    sword: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 4H20v5.5L10 19.5 4.5 14z"/><path d="M7 17l-3 3M8.5 13l2.5 2.5"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 7h14M5 12h14M5 17h14"/></svg>'
  };
  // ---------- 海克斯：金属六边形宝石（银 / 金 / 棱彩），中间是发光的纹章 ----------
  // 7 档：银 绿 蓝 橙 红 彩 金
  var TIER_GRAD = {
    1: ['#ffffff', '#c9d1e8', '#8a95b8', '#eef1fb', '#7b86a8'],
    2: ['#e9fff2', '#74e8ac', '#1f8a55', '#bdf6d6', '#0f5c38'],
    3: ['#eaf6ff', '#72c3ff', '#1f5fb8', '#c2e4ff', '#0f3a7a'],
    4: ['#fff2da', '#ffb54f', '#c2620c', '#ffdba6', '#7a3a04'],
    5: ['#ffe3e8', '#ff6f84', '#b81f3a', '#ffb7c2', '#6e0a1e'],
    6: ['#ffe1f4', '#a8f0ff', '#c4b0ff', '#fff3b0', '#ff9fd6'],
    7: ['#fffdf0', '#ffe066', '#d99a00', '#fff6b8', '#8a5a00']
  };
  var TIER_IN = { 1: '#3a3f78', 2: '#1d5a4a', 3: '#1f3f86', 4: '#6a3410', 5: '#6a1426', 6: '#5b3fa8', 7: '#6e4a06' };
  var TIER_INK = { 1: '#eef2ff', 2: '#c8ffe0', 3: '#d4ecff', 4: '#ffe1b0', 5: '#ffd0d8', 6: '#ffffff', 7: '#fff6c8' };
  var GLYPH = {
    rune: 'M12 3.5l7.4 4.25v8.5L12 20.5l-7.4-4.25v-8.5zM12 7.5v9M8.1 9.75l7.8 4.5M15.9 9.75l-7.8 4.5',
    claws: 'M6.5 4c2.2 4.5 2.2 10.5 0 16M12 3c2.4 5 2.4 13 0 18M17.5 4c2.2 4.5 2.2 10.5 0 16',
    stuffing: 'M7 18h10a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 7 9.2 4.4 4.4 0 0 0 7 18z',
    jingle: 'M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 20.5a2 2 0 0 0 4 0',
    bubble: 'M12 4.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 1 0 0-15zM8.2 10a4 4 0 0 1 3-2.8',
    pocket: 'M5 7.5c0-1.7 3.1-3 7-3s7 1.3 7 3-3.1 3-7 3-7-1.3-7-3zM5 7.5v4.5c0 1.7 3.1 3 7 3s7-1.3 7-3V7.5M5 12v4.5c0 1.7 3.1 3 7 3s7-1.3 7-3V12',
    giftbag: 'M4.5 10.5h15V20h-15zM3.5 7.5h17v3h-17zM12 7.5V20M12 7.5c-1.5-3.8-6-3.4-5 0M12 7.5c1.5-3.8 6-3.4 5 0',
    thread: 'M19 3.5L6 20.5M16.6 3.6a1.8 1.8 0 1 1 2.8 2.3M4 9.5c4.5.5 8.5 5.5 6.5 10',
    spark: 'M12 3l2.1 6.9L21 12l-6.9 2.1L12 21l-2.1-6.9L3 12l6.9-2.1z',
    moonblade: 'M15.5 3.5a8.5 8.5 0 1 0 5 12.6 7 7 0 0 1-5-12.6zM3.5 20.5l6.5-6.5',
    castle: 'M4 20.5V9h3v3h3V9h4v3h3V9h3v11.5zM10 20.5v-4.5a2 2 0 0 1 4 0v4.5M12 4v5M12 4l3 1.2-3 1.2',
    piggy: 'M5.2 13a6.8 5.8 0 0 1 12.6-3h2.2v4h-1.8a6.8 5.8 0 0 1-3.2 3.7V20h-3v-1.6h-2V20H7v-2.6A5.8 5.8 0 0 1 5.2 13zM10.5 6.8h3.5',
    hands: 'M12 20s-7.5-4.4-7.5-10A4 4 0 0 1 12 7.6 4 4 0 0 1 19.5 10C19.5 15.6 12 20 12 20zM8.5 12.5l2.5 2 4.5-4.5',
    makeup: 'M4 20c6.5 0 12.5-5 15.5-15M9.2 15.2c-2.3-.8-3.4-3-2.6-5.3 2.2.2 3.8 2.3 3.6 4.5M13.6 10.6c-1-2.3.2-4.5 2.4-5.3 1 2.1-.1 4.4-2.4 5.3',
    jobbox: 'M4 15.5a8 8 0 0 1 16 0zM3 15.5h18v3.2H3zM12 7.5V4M9.5 4h5',
    feather: 'M20 4C10.5 4 5 10 5 20M5 20L15 10M8.6 16.4h5.2M11.4 13.6h5.2',
    sweets: 'M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0M8 12L3.5 8.8v6.4zM16 12l4.5-3.2v6.4zM10.5 10l3 4',
    frenzy: 'M12 21a6 6 0 0 0 6-6c0-4.2-3-6.3-4.2-10.5-1 3-3 4.2-3 6.3-1-.9-1.8-2.1-1.8-4C7 8.9 6 11.8 6 15a6 6 0 0 0 6 6z',
    immortal: 'M12 3l8 3v6c0 5-3.6 8-8 9-4.4-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5',
    vault: 'M4 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0M12 12h9M17.5 12v3.2M20.5 12v2.4',
    meteor: 'M20.5 3.5L10 14M16.5 3.5L9 11M20.5 7.5L13 15M9.6 14.4a3.4 3.4 0 1 1-4.8 4.8 3.4 3.4 0 0 1 4.8-4.8z',
    growup: 'M12 21V11M12 11C12 6.5 8.5 4 4 4c0 4.5 3.5 7 8 7zM12 13.5c0-4 3-6.5 8-6.5 0 4-3 6.5-8 6.5z',
    lullaby: 'M14.5 3.8a8 8 0 1 0 5.7 11.4 6.5 6.5 0 0 1-5.7-11.4zM17.5 4.5l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z',
    starfall: 'M12 2.5l1.7 4.8 4.8 1.7-4.8 1.7L12 15.5l-1.7-4.8L5.5 9l4.8-1.7zM5.5 15l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8zM18.5 14l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z'
  };
  function hex(tier, glyph) {
    var g = TIER_GRAD[tier] || TIER_GRAD[1], id = 'hx' + tier, ink = TIER_INK[tier] || '#fff';
    return '<svg class="hexgem t' + tier + '" viewBox="0 0 100 100"><defs>' +
      '<linearGradient id="' + id + 'o" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + g[0] + '"/><stop offset=".3" stop-color="' + g[1] + '"/><stop offset=".55" stop-color="' + g[2] + '"/><stop offset=".78" stop-color="' + g[3] + '"/><stop offset="1" stop-color="' + g[4] + '"/></linearGradient>' +
      '<radialGradient id="' + id + 'i" cx="50%" cy="38%" r="70%"><stop offset="0" stop-color="' + (TIER_IN[tier] || TIER_IN[1]) + '"/><stop offset="1" stop-color="#0e0822"/></radialGradient></defs>' +
      '<polygon points="50,3 91,26.5 91,73.5 50,97 9,73.5 9,26.5" fill="url(#' + id + 'o)"/>' +
      '<polygon points="50,3 91,26.5 50,50 9,26.5" fill="#fff" opacity=".22"/>' +
      '<polygon points="50,13 82,31.5 82,68.5 50,87 18,68.5 18,31.5" fill="url(#' + id + 'i)" stroke="rgba(0,0,0,.45)" stroke-width="1.5"/>' +
      '<polygon points="50,13 82,31.5 50,40 18,31.5" fill="#fff" opacity=".08"/>' +
      '<g transform="translate(26 26) scale(2)" fill="none" stroke="' + ink + '" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" class="gl">' +
      '<path d="' + (GLYPH[glyph] || GLYPH.rune) + '"/></g></svg>';
  }
  var SYM = {
    candy: '<svg viewBox="0 0 100 100"><defs><radialGradient id="cd" cx="38%" cy="32%" r="70%"><stop offset="0" stop-color="#fff0f7"/><stop offset=".45" stop-color="#ff8fc4"/><stop offset="1" stop-color="#b8306e"/></radialGradient></defs>' +
      '<path d="M30 50L8 34v32zM70 50l22-16v32z" fill="#ffb3d6" stroke="#8a1f50" stroke-width="2.5" stroke-linejoin="round"/><circle cx="50" cy="50" r="23" fill="url(#cd)" stroke="#8a1f50" stroke-width="2.5"/>' +
      '<path d="M36 40c8 2 18 12 22 24M44 31c8 4 14 14 15 24" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".75"/><ellipse cx="42" cy="38" rx="6" ry="3.5" fill="#fff" opacity=".8"/></svg>',
    heart: '<svg viewBox="0 0 100 100"><defs><linearGradient id="ht" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd0dc"/><stop offset=".4" stop-color="#ff4f7a"/><stop offset="1" stop-color="#8a0a2e"/></linearGradient></defs>' +
      '<path d="M50 86S12 64 12 37a19 19 0 0 1 38-6 19 19 0 0 1 38 6c0 27-38 49-38 49z" fill="url(#ht)" stroke="#5a0620" stroke-width="3"/>' +
      '<path d="M50 31L36 46l14 36 14-36zM12 37h76" stroke="#fff" stroke-width="1.5" fill="none" opacity=".35"/><ellipse cx="30" cy="34" rx="8" ry="5" fill="#fff" opacity=".7" transform="rotate(-30 30 34)"/></svg>',
    moon: '<svg viewBox="0 0 100 100"><defs><radialGradient id="mn" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#fffbe6"/><stop offset=".5" stop-color="#ffe08a"/><stop offset="1" stop-color="#c98a12"/></radialGradient><radialGradient id="mg"><stop offset="0" stop-color="#fff3b0" stop-opacity=".6"/><stop offset="1" stop-color="#fff3b0" stop-opacity="0"/></radialGradient></defs>' +
      '<circle cx="50" cy="50" r="46" fill="url(#mg)"/><path d="M62 12a38 38 0 1 0 26 52 30 30 0 0 1-26-52z" fill="url(#mn)" stroke="#8a5a08" stroke-width="2.5"/>' +
      '<circle cx="36" cy="44" r="4" fill="#e0a21c" opacity=".5"/><circle cx="46" cy="66" r="6" fill="#e0a21c" opacity=".45"/><path d="M78 20l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#fff"/></svg>',
    coin: '<svg viewBox="0 0 100 100"><defs><radialGradient id="cn" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#fff6c8"/><stop offset=".45" stop-color="#ffcf4a"/><stop offset="1" stop-color="#a8700e"/></radialGradient></defs>' +
      '<circle cx="50" cy="50" r="40" fill="url(#cn)" stroke="#6b4206" stroke-width="3"/><circle cx="50" cy="50" r="31" fill="none" stroke="#fff3c0" stroke-width="2" stroke-dasharray="2 5" opacity=".8"/>' +
      '<circle cx="50" cy="50" r="25" fill="#e8a91f" stroke="#8a5a08" stroke-width="2"/><path d="M50 33l5 10.5 11.5 1.5-8.4 8 2.1 11.4L50 58.8 39.8 64.4 41.9 53l-8.4-8L45 43.5z" fill="#fff3c0" stroke="#8a5a08" stroke-width="1.5" stroke-linejoin="round"/>' +
      '<path d="M24 36a30 30 0 0 1 22-18" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/></svg>',
    gift: '<svg viewBox="0 0 100 100"><defs><linearGradient id="gb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a4fd6"/><stop offset="1" stop-color="#3d1f78"/></linearGradient><linearGradient id="gr" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c98a12"/><stop offset=".5" stop-color="#fff0a8"/><stop offset="1" stop-color="#c98a12"/></linearGradient></defs>' +
      '<rect x="17" y="42" width="66" height="44" rx="5" fill="url(#gb)" stroke="#1d0f40" stroke-width="2.5"/><rect x="12" y="30" width="76" height="16" rx="4" fill="#9d63e8" stroke="#1d0f40" stroke-width="2.5"/>' +
      '<rect x="44" y="30" width="12" height="56" fill="url(#gr)"/><path d="M50 30c-6-14-24-14-20-3 3 5 13 4 20 3zM50 30c6-14 24-14 20-3-3 5-13 4-20 3z" fill="url(#gr)" stroke="#8a5a08" stroke-width="2"/>' +
      '<rect x="20" y="33" width="20" height="4" rx="2" fill="#fff" opacity=".35"/></svg>',
    star: '<svg viewBox="0 0 100 100"><defs><linearGradient id="wl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".35" stop-color="#ffb3dd"/><stop offset=".7" stop-color="#a8f0ff"/><stop offset="1" stop-color="#c4b0ff"/></linearGradient><radialGradient id="wg2"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>' +
      '<circle cx="50" cy="50" r="40" fill="url(#wg2)" opacity=".5"/><path d="M50 6l9 33 33 11-33 11-9 33-9-33L8 50l33-11z" fill="url(#wl)" stroke="#5b3fa8" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M50 22l4.5 23.5L78 50l-23.5 4.5L50 78l-4.5-23.5L22 50l23.5-4.5z" fill="#fff" opacity=".55"/><circle cx="50" cy="50" r="6" fill="#fff"/></svg>'
  };
  var AUG_ICON = {};
  function augIcon(id, tier) { return hex(tier, id); }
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
  root.BDD_GAME_ART = { traitSvg: traitSvg, foe: foe, ICON: ICON, SYM: SYM, AUG_ICON: AUG_ICON, hex: hex, augIcon: augIcon, scene: scene, PORTAL: PORTAL, CREST: CREST };
})(typeof window !== 'undefined' ? window : globalThis);
