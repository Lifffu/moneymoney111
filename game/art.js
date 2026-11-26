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
  root.BDD_GAME_ART = { traitSvg: traitSvg, foe: foe, ICON: ICON };
})(typeof window !== 'undefined' ? window : globalThis);
