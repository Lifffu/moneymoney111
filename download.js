/* ============================================================
 *  下载页：iPhone / 安卓 / Windows 电脑版 / Mac 电脑版（桌宠 + 客户端窗口）
 *  下载地址在 config.js 的 downloads 里改；空着的显示「即将上线」
 *  安装包太大（100 MB 以上），不能放在 Cloudflare Pages（单个文件最多 25 MB），放在 R2：download.budoudou.ca
 * ============================================================ */
(function () {
  'use strict';
  var B = window.BDD, CFG = window.SHOP_CONFIG || {};
  if (!B) return;
  var D = CFG.downloads || {};
  function S(fr, en, zh) { return { fr: fr, en: en, zh: zh }; }
  var T = {
    title: S('Télécharger Budoudou', 'Download Budoudou', '下载布兜兜'),
    sub: S('Ton Budoudou partout : sur ton téléphone, et même sur ton ordi.', 'Your Budoudou everywhere: on your phone, and even on your computer.', '把布兜兜带在身边：手机上有，电脑桌面上也有。'),
    rec: S('Pour cet appareil', 'For this device', '适合这台设备'),
    petTitle: S('Budoudou pour ordinateur', 'Budoudou for your computer', '布兜兜电脑版'),
    petText: S('Un Budoudou qui vit sur ton bureau, chacun avec son caractère : il se promène, vient te poser des questions, boude si tu le piques trop (une caresse ou un biscuit et c’est oublié), et les plus farceurs te volent la souris une seconde. Clic droit → « Ouvrir Budoudou » : tout le site (compte, collection, jeux, boutique) dans une fenêtre en verre dépoli.',
      'A Budoudou that lives on your desktop, each with its own personality: it wanders around, comes to ask you things, sulks if you poke it too much (a pat or a cookie fixes it), and the cheeky ones steal your cursor for a second. Right-click → “Open Budoudou”: the whole site (account, collection, games, shop) in a frosted-glass window.',
      '一只住在你桌面上的布兜兜，每只脾气都不一样：走来走去、主动来找你聊天，戳太多会生气躲开（摸摸它或者喂块饼干就好了），调皮的还会把你的鼠标叼走一下。右键 →「打开布兜兜」：网站所有功能（登录、图鉴、游戏、商店）都在一个磨砂玻璃窗口里。'),
    petPriv: S('Le Budoudou de bureau fonctionne hors ligne et ne collecte aucune donnée. La fenêtre Budoudou, c’est le site (même politique de confidentialité).', 'The desktop Budoudou works offline and collects no data. The Budoudou window is the website (same privacy policy).', '桌面上的布兜兜不用联网、不收集任何信息；「打开布兜兜」的窗口就是网站本身（隐私政策同网站）。'),
    win: S('Windows', 'Windows', 'Windows'), winReq: S('Windows 10 ou 11', 'Windows 10 or 11', 'Windows 10 / 11'),
    mac: S('Mac', 'Mac', 'Mac'), macArm: S('Puce Apple (M1, M2…)', 'Apple chip (M1, M2…)', 'Apple 芯片（M1、M2……）'), macIntel: S('Intel', 'Intel', 'Intel'),
    which: S('Quel Mac ai-je ? Menu  → À propos de ce Mac. « Puce Apple M… » = puce Apple; « Processeur Intel » = Intel.', 'Which Mac do I have?  menu → About This Mac. “Chip Apple M…” = Apple chip; “Processor Intel” = Intel.', '不知道是哪种 Mac？点左上角  → 关于本机：写「芯片 Apple M…」就是 Apple 芯片，写「处理器 Intel」就是 Intel。'),
    dl: S('Télécharger', 'Download', '下载'),
    soon: S('Bientôt disponible', 'Coming soon', '即将上线'),
    ios: S('iPhone et iPad', 'iPhone & iPad', 'iPhone 和 iPad'), iosText: S('L’app arrive bientôt sur l’App Store. En attendant, ajoute le site à ton écran d’accueil : ça marche comme une app, avec les notifications.', 'The app is coming to the App Store soon. Meanwhile, add the site to your home screen: it works like an app, with notifications.', 'App 即将在 App Store 上线。现在可以先把网站添加到主屏幕，用起来和 App 一样，也能收通知。'),
    android: S('Android', 'Android', '安卓'), androidText: S('L’app arrive bientôt sur Google Play. En attendant, installe le site comme une app.', 'The app is coming to Google Play soon. Meanwhile, install the site as an app.', 'App 即将在 Google Play 上线。现在可以先把网站装成 App。'),
    addHome: S('Mettre sur l’écran d’accueil', 'Add to home screen', '添加到主屏幕'),
    store: S('App Store', 'App Store', 'App Store'), play: S('Google Play', 'Google Play', 'Google Play'),
    helpWin: S('Windows affiche « Windows a protégé votre ordinateur » ? Clique « Informations complémentaires » → « Exécuter quand même ». (L’app n’est pas encore signée numériquement; c’est normal pour une petite entreprise.)',
      'Windows says “Windows protected your PC”? Click “More info” → “Run anyway”. (The app isn’t digitally signed yet; that’s normal for a small business.)',
      'Windows 弹出「Windows 已保护你的电脑」？点「更多信息」→「仍要运行」。（程序还没有做数字签名，小公司刚开始都这样。）'),
    helpMac: S('Décompresse, glisse Budoudou dans Applications. Au premier lancement, si macOS refuse : Réglages Système → Confidentialité et sécurité → « Ouvrir quand même ». Toujours bloqué ? Ouvre Terminal et colle :\nxattr -cr /Applications/Budoudou.app && codesign --force --deep -s - /Applications/Budoudou.app',
      'Unzip, drag Budoudou into Applications. On first launch, if macOS refuses: System Settings → Privacy & Security → “Open Anyway”. Still blocked? Open Terminal and paste:\nxattr -cr /Applications/Budoudou.app && codesign --force --deep -s - /Applications/Budoudou.app',
      '解压，把 Budoudou 拖进「应用程序」。第一次打开如果被拦：系统设置 → 隐私与安全性 → 点「仍要打开」。还是打不开？打开「终端」粘贴这一行：\nxattr -cr /Applications/Budoudou.app && codesign --force --deep -s - /Applications/Budoudou.app'),
    helpTitle: S('Ça ne s’ouvre pas ?', 'Won’t open?', '打不开？'),
    size: S('{n} Mo', '{n} MB', '{n} MB'),
    ver: S('Version {v}', 'Version {v}', '版本 {v}')
  };
  function L(o, v) { var s = B.L(o); if (v) Object.keys(v).forEach(function (k) { s = s.split('{' + k + '}').join(v[k]); }); return s; }
  function esc(s) { return B.esc(s); }
  function os() {
    var u = navigator.userAgent;
    if (/iPhone|iPad|iPod/.test(u) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
    if (/Android/.test(u)) return 'android';
    if (/Windows/.test(u)) return 'win';
    if (/Macintosh|Mac OS X/.test(u)) return 'mac';
    return '';
  }
  function btn(url, label, extra) {
    return url ? '<a class="btn btn-buy dl-btn" href="' + esc(url) + '" rel="noopener" download>⬇ ' + esc(label) + (extra ? ' <small>' + esc(extra) + '</small>' : '') + '</a>'
               : '<span class="btn dl-btn dl-soon">' + esc(label) + ' · ' + esc(L(T.soon)) + '</span>';
  }
  var ICON = {
    win: '<svg viewBox="0 0 24 24"><path d="M3 5.5l7.5-1v7H3zM11.5 4.3L21 3v8.5h-9.5zM3 12.5h7.5v7L3 18.5zM11.5 12.5H21V21l-9.5-1.3z" fill="#2f7bf6"/></svg>',
    mac: '<svg viewBox="0 0 24 24"><path d="M16.4 12.6c0-2.4 2-3.5 2-3.6-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.9-3.5.9s-1.8-.9-3-.8c-1.5 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7c1.3 0 2.1-1.1 2.8-2.3.9-1.3 1.3-2.6 1.3-2.7-.1 0-2.5-1-2.5-3.6zM14.1 5.6c.6-.8 1.1-1.8 1-2.9-.9 0-2.1.6-2.7 1.4-.6.7-1.1 1.8-1 2.8 1 .1 2-.5 2.7-1.3z" fill="#1f2a48"/></svg>',
    ios: '<svg viewBox="0 0 24 24"><rect x="6" y="2" width="12" height="20" rx="3" fill="#fff" stroke="#1f2a48" stroke-width="2"/><circle cx="12" cy="18.5" r="1.2" fill="#1f2a48"/></svg>',
    android: '<svg viewBox="0 0 24 24"><path d="M6 10h12v7a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z" fill="#3ddc84"/><path d="M6.5 9a5.5 5 0 0 1 11 0z" fill="#3ddc84"/><circle cx="9.5" cy="7" r=".9" fill="#fff"/><circle cx="14.5" cy="7" r=".9" fill="#fff"/><path d="M8 3.5l1.2 2M16 3.5l-1.2 2" stroke="#3ddc84" stroke-width="1.4" stroke-linecap="round"/></svg>'
  };
  function render() {
    var box = document.getElementById('dl-body'); if (!box) return;
    var me = os(), v = D.version || '1.0.0';
    function card(id, inner) { return '<section class="dl-card card' + (id === me ? ' me' : '') + '" data-os="' + id + '">' + (id === me ? '<span class="dl-me">' + esc(L(T.rec)) + '</span>' : '') + inner + '</section>'; }
    var pet = '<div class="dl-pet"><div class="dl-desk"><div class="dl-bar"></div><img src="images/cutouts-realistic/fox.webp" alt="" class="dl-walker"><span class="dl-say">♥</span></div>' +
      '<div><h2>' + esc(L(T.petTitle)) + '</h2><p>' + esc(L(T.petText)) + '</p><p class="dl-priv">🔒 ' + esc(L(T.petPriv)) + '</p></div></div>';
    var cards = {
      win: card('win', '<h3><span class="dl-ico">' + ICON.win + '</span>' + esc(L(T.win)) + ' <small>' + esc(L(T.winReq)) + '</small></h3>' +
        btn(D.win, L(T.dl), D.winSize ? L(T.size, { n: D.winSize }) : '') +
        '<details class="dl-help"><summary>' + esc(L(T.helpTitle)) + '</summary><p>' + esc(L(T.helpWin)) + '</p></details>'),
      mac: card('mac', '<h3><span class="dl-ico">' + ICON.mac + '</span>' + esc(L(T.mac)) + ' <small>macOS 11+</small></h3>' +
        '<div class="dl-two">' + btn(D.macArm, L(T.macArm), D.macArmSize ? L(T.size, { n: D.macArmSize }) : '') + btn(D.macIntel, L(T.macIntel), D.macIntelSize ? L(T.size, { n: D.macIntelSize }) : '') + '</div>' +
        '<p class="dl-note">' + esc(L(T.which)) + '</p>' +
        '<details class="dl-help"><summary>' + esc(L(T.helpTitle)) + '</summary><p>' + esc(L(T.helpMac)) + '</p></details>'),
      ios: card('ios', '<h3><span class="dl-ico">' + ICON.ios + '</span>' + esc(L(T.ios)) + '</h3><p>' + esc(L(T.iosText)) + '</p>' +
        '<div class="dl-two">' + btn(D.ios, L(T.store)) + '<button class="btn dl-btn" type="button" data-dl-home>📲 ' + esc(L(T.addHome)) + '</button></div>'),
      android: card('android', '<h3><span class="dl-ico">' + ICON.android + '</span>' + esc(L(T.android)) + '</h3><p>' + esc(L(T.androidText)) + '</p>' +
        '<div class="dl-two">' + btn(D.android, L(T.play)) + '<button class="btn dl-btn" type="button" data-dl-home>📲 ' + esc(L(T.addHome)) + '</button></div>')
    };
    // 当前设备排第一个
    var order = ['win', 'mac', 'ios', 'android'].sort(function (a, b) { return (b === me) - (a === me); });
    var desk = order.filter(function (k) { return k === 'win' || k === 'mac'; }), mobile = order.filter(function (k) { return k === 'ios' || k === 'android'; });
    var first = me === 'ios' || me === 'android' ? mobile.map(function (k) { return cards[k]; }).join('') + pet + desk.map(function (k) { return cards[k]; }).join('')
                                                 : pet + desk.map(function (k) { return cards[k]; }).join('') + mobile.map(function (k) { return cards[k]; }).join('');
    box.innerHTML = '<div class="dl-head"><h1>' + esc(L(T.title)) + '</h1><p>' + esc(L(T.sub)) + '</p></div>' + first + '<p class="dl-ver">' + esc(L(T.ver, { v: v })) + '</p>';
  }
  function open() {
    if (B.show) B.show('download');
    if (B.setActiveNav) B.setActiveNav('download');
    render();
  }
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-dl-home]') && B.appGuide) { B.appGuide(); }
  });
  window.Download = { open: open, render: render };
  function fromHash() { if (location.hash === '#download') open(); }
  window.addEventListener('hashchange', fromHash);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(fromHash, 0); }); else setTimeout(fromHash, 0);
})();
