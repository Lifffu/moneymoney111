/* 右键菜单面板（桌宠右键 / 托盘右键） */
(function () {
  'use strict';
  var M = window.menu, panel = document.getElementById('panel'), st = null, tick = 0;
  var TX = {
    zh: { open: '打开布兜兜', openS: '登录 · 图鉴 · 游戏', feed: '喂饼干', hide: '藏起来', show: '叫它出来', call: '叫一只来', change: '换一只', tipTry: '没有的布兜兜只能来串门 30 秒，拆到就能一直留下', tipLock: '隐藏款在网站拆到后解锁',
          size: '大小', s: '小', m: '中', l: '大', lang: '语言', mute: '安静一点', muteS: '不说话', chatty: '主动找我聊天', chattyS: '隔一阵子问你个小问题', mischief: '调皮模式', mischiefS: '偶尔叼走鼠标（全屏时不会）',
          autostart: '开机自动出现', game: '布兜兜大作战', gameS: '自走棋 · 无限闯关', upd: '有新版本啦', updS: '点一下下载，装在原来的上面就行', together: '一起出来玩', togetherTip: '再放最多 {n} 只。合得来的会凑一起，合不来的（比如猫和狗）会躲开对方', share: '分饼干', shareTip: '挑两只（先挑合不来的）走到一起分着吃，分几次就和好了', sendhome: '让它回家', relF: '好朋友', relR: '合不来', relN: '还不熟', quit: '让它回家（退出）', visit: '在串门 · 还剩 {n} 秒', home: '住在你的桌面上', none: '桌面上还没有布兜兜', sleeping: '' },
    en: { open: 'Open Budoudou', openS: 'Account · collection · games', feed: 'Cookie', hide: 'Hide', show: 'Bring back', call: 'Call one', change: 'Change Budoudou', tipTry: 'Ones you don’t own can only visit for 30 seconds. Get them in a box and they stay', tipLock: 'Secrets unlock once you find them',
          size: 'Size', s: 'S', m: 'M', l: 'L', lang: 'Language', mute: 'Quiet mode', muteS: 'No talking', chatty: 'Come chat with me', chattyS: 'Asks you a little question now and then', mischief: 'Mischief mode', mischiefS: 'May steal your cursor (never in fullscreen)',
          autostart: 'Open at login', game: 'Budoudou Brawl', gameS: 'Auto battler · endless waves', upd: 'New version available', updS: 'Click to download, then install over the old one', together: 'Play together', togetherTip: 'Add up to {n} more. Friends stick together; rivals (like cats and dogs) keep their distance', share: 'Share a cookie', shareTip: 'Two of them (rivals first) meet and share it; a few times and they make up', sendhome: 'Send home', relF: 'Friends', relR: 'Rivals', relN: 'Strangers', quit: 'Send it home (quit)', visit: 'Visiting · {n}s left', home: 'Lives on your desktop', none: 'No Budoudou on your desktop yet' },
    fr: { open: 'Ouvrir Budoudou', openS: 'Compte · collection · jeux', feed: 'Biscuit', hide: 'Cacher', show: 'Faire revenir', call: 'En appeler un', change: 'Changer de Budoudou', tipTry: 'Ceux que tu n’as pas ne restent que 30 secondes. Trouve-les dans une boîte et ils restent', tipLock: 'Les secrets se débloquent quand tu les trouves',
          size: 'Taille', s: 'P', m: 'M', l: 'G', lang: 'Langue', mute: 'Mode silencieux', muteS: 'Ne parle pas', chatty: 'Viens me parler', chattyS: 'Te pose une petite question de temps en temps', mischief: 'Mode farceur', mischiefS: 'Peut voler ta souris (jamais en plein écran)',
          autostart: 'Ouvrir au démarrage', game: 'Budoudou Bagarre', gameS: 'Auto-battler · vagues sans fin', upd: 'Nouvelle version disponible', updS: 'Clique pour télécharger, puis installe par-dessus', together: 'Jouer ensemble', togetherTip: 'Jusqu’à {n} de plus. Les amis restent ensemble ; les rivaux (comme chats et chiens) s’évitent', share: 'Partager un biscuit', shareTip: 'Deux d’entre eux (les rivaux d’abord) se retrouvent pour le partager ; quelques fois et ils se réconcilient', sendhome: 'Renvoyer à la maison', relF: 'Amis', relR: 'Rivaux', relN: 'Pas encore amis', quit: 'Le renvoyer à la maison (quitter)', visit: 'En visite · encore {n} s', home: 'Vit sur ton bureau', none: 'Pas encore de Budoudou sur ton bureau' }
  };
  function t(k) { return (TX[st.lang] || TX.fr)[k] || TX.fr[k] || ''; }
  function esc(v) { return String(v).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function img(id) { return 'assets/dolls/' + id + '.webp'; }
  function status() {
    if (st.hidden && !st.visitUntil) return '<small>' + esc(st.haveAny ? t('hide') : t('none')) + '</small>';
    if (st.visitUntil) return '<small class="visit" id="vs">' + esc(t('visit').replace('{n}', Math.max(0, Math.ceil((st.visitUntil - Date.now()) / 1000)))) + '</small>';
    return '<small>' + esc(t('home')) + '</small>';
  }
  function sw(k, on) { return '<div class="sw' + (on ? ' on' : '') + '" data-sw="' + k + '"><span>' + esc(t(k)) + '<small>' + esc(t(k + 'S')) + '</small></span><i class="t"></i></div>'; }
  function render() {
    var cur = null, tid = st.target || st.doll; st.dolls.forEach(function (d) { if (d.id === tid) cur = d; });
    var h = '<div class="head"><span class="ava">' + (cur && !(st.hidden && !st.visitUntil) ? '<img src="' + img(cur.id) + '" alt="">' : '🌙') + '</span><div class="who"><b>' + esc(cur && !(st.hidden && !st.visitUntil) ? cur.name : 'Budoudou') + '</b>' + status() + '</div></div>';
    if (st.update) h += '<button class="wide upd" data-a="update"><span class="i">✨</span>' + esc(t('upd')) + '<small>' + esc(t('updS')) + '</small></button>';
    h += '<button class="wide game" data-a="game"><span class="i">🎮</span>' + esc(t('game')) + '<small>' + esc(t('gameS')) + '</small></button>';
    h += '<div class="acts"><button class="main" data-a="open"><span class="i">🏠</span>' + esc(t('open')) + '</button>' +
         '<button data-a="feed"' + (st.hidden ? ' disabled style="opacity:.45"' : '') + '><span class="i">🍪</span>' + esc(t('feed')) + '</button>' +
         (st.target ? '<button data-a="sendhome"><span class="i">🏡</span>' + esc(t('sendhome')) + '</button></div>'
                    : '<button data-a="hide"><span class="i">' + (st.hidden ? '👋' : '🙈') + '</span>' + esc(st.hidden ? (st.haveAny ? t('show') : t('call')) : t('hide')) + '</button></div>');
    // 一起出来玩：拥有的布兜兜可以再放几只到桌面上；合不来的可以分饼干和好
    var mine = st.dolls.filter(function (d) { return d.owned && d.id !== st.doll; });
    if (mine.length) {
      var relOf = {}; (st.pairs || []).forEach(function (p) { relOf[p.id] = p.rel; });
      h += '<div class="sec"><div class="lab">' + esc(t('together')) + '</div><div class="grid">' + mine.map(function (d) {
        var on = st.together.indexOf(d.id) > -1, r = relOf[d.id];
        var badge = on && r != null ? '<i class="rel ' + (r > 0 ? 'f' : r < 0 ? 'r' : 'n') + '" title="' + esc(t(r > 0 ? 'relF' : r < 0 ? 'relR' : 'relN')) + '">' + (r > 0 ? '♥' : r < 0 ? '✕' : '·') + '</i>' : '';
        return '<button class="d friend' + (on ? ' cur' : '') + '" data-friend="' + d.id + '" title="' + esc(d.name) + '"><img src="' + img(d.id) + '" alt="">' + badge + '</button>';
      }).join('') + '</div><p class="tip">' + esc(t('togetherTip').replace('{n}', st.maxFriends)) + '</p>' +
      (st.canShare ? '<button class="wide" data-a="share"><span class="i">🍪</span>' + esc(t('share')) + '<small>' + esc(t('shareTip')) + '</small></button>' : '') + '</div>';
    }
    h += '<div class="sec"><div class="lab">' + esc(t('change')) + '</div><div class="grid">' + st.dolls.map(function (d) {
      var cls = 'd' + (d.id === st.doll && !st.hidden ? ' cur' : '') + (d.secret && !d.owned ? ' lock' : !d.owned ? ' try' : '');
      return '<button class="' + cls + '" data-doll="' + d.id + '" title="' + esc(d.secret && !d.owned ? '???' : d.name) + '"><img src="' + img(d.id) + '" alt=""></button>';
    }).join('') + '</div><p class="tip">' + esc(t('tipTry')) + ' · ' + esc(t('tipLock')) + '</p></div>';
    h += '<div class="sec two"><div><div class="lab">' + esc(t('size')) + '</div><div class="seg">' + ['s', 'm', 'l'].map(function (k) { return '<button data-size="' + k + '" class="' + (st.size === k ? 'on' : '') + '">' + esc(t(k)) + '</button>'; }).join('') + '</div></div>' +
         '<div><div class="lab">' + esc(t('lang')) + '</div><div class="seg">' + [['zh', '中文'], ['en', 'EN'], ['fr', 'FR']].map(function (p) { return '<button data-lang="' + p[0] + '" class="' + (st.lang === p[0] ? 'on' : '') + '">' + p[1] + '</button>'; }).join('') + '</div></div></div>';
    h += '<div class="sec">' + sw('chatty', st.chatty) + sw('mischief', st.mischief) + sw('mute', st.mute) + (st.store ? '' : '<div class="sw' + (st.autostart ? ' on' : '') + '" data-sw="autostart"><span>' + esc(t('autostart')) + '</span><i class="t"></i></div>') + '</div>';
    h += '<div class="foot"><span></span><button class="quit" data-a="quit">' + esc(t('quit')) + '</button></div>';
    panel.innerHTML = h;
    // 不能用 requestAnimationFrame：窗口还藏着的时候 Windows 不跑它，菜单就永远出不来
    M.size(Math.ceil(document.body.scrollWidth) || 320, Math.ceil(document.body.scrollHeight) || 660);
  }
  M.on(function (s) { var first = !st; st = s; render(); if (first) { panel.style.animation = 'none'; void panel.offsetWidth; panel.style.animation = ''; } });
  document.addEventListener('click', function (e) {
    if (!st) return;
    var b;
    if ((b = e.target.closest('[data-a]'))) { if (!b.disabled) M.act(b.getAttribute('data-a')); return; }
    if ((b = e.target.closest('[data-friend]'))) { M.act('friend', b.getAttribute('data-friend')); return; }
    if ((b = e.target.closest('[data-doll]'))) { if (!b.classList.contains('lock')) M.act('doll', b.getAttribute('data-doll')); return; }
    if ((b = e.target.closest('[data-size]'))) { M.act('size', b.getAttribute('data-size')); return; }
    if ((b = e.target.closest('[data-lang]'))) { M.act('lang', b.getAttribute('data-lang')); return; }
    if ((b = e.target.closest('[data-sw]'))) { var k = b.getAttribute('data-sw'); b.classList.toggle('on'); M.act(k, b.classList.contains('on')); return; }
    if (!e.target.closest('.panel')) M.act('close');
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') M.act('close'); });
  setInterval(function () { var v = document.getElementById('vs'); if (v && st && st.visitUntil) v.textContent = t('visit').replace('{n}', Math.max(0, Math.ceil((st.visitUntil - Date.now()) / 1000))); }, 500);
})();
