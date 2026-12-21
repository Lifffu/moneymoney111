/* 布兜兜世界：界面（顶栏、切换按钮、抽卡、仓库、选队、结算、对话、提示） */
(function () {
  var BW = window.BW;
  var X = {
    zh: { auto: '自动', speed: '加速', skills: '技能', inTeam: '上场中', setTeam: '上场', unset: '下场', teamHint: '队伍在探索和闯关里共用', starNote1: '★1：基础', starNote2: '★2：伤害 ×1.45，技能特效变大', starNote3: '★3：伤害 ×1.9，技能额外加强、特效最华丽',
      hp: '生命', atk: '攻击', role: '定位', elem: '属性', worldMap: '布兜兜世界地图', chooseRegion: '选一个地区去拯救', foesHere: '这里的噩梦团子', weakTo: '怕{e}', bossComing: 'Boss 来了！', phase2: '它生气了！',
      firstClear: '首次通关 ×2', tapToCast: '点头像放技能', notOwned: '还没抽到', starsFromBoth: '星星在探索和闯关里都能赚，用来抽卡', cleared: '已通关', reset: '重置存档', cont: '继续', refund: '已满星，换成 {n} 星星',
      pickOne: '至少要 1 只', newRegion: '新地区开放：{r}', gachaTitle: '梦境召唤', gachaSub: '只用游戏里赚的星星，不花钱', rates: '概率', owned: '已拥有', starLv: '{n} 星', copiesBar: '同星 {n}/3', costMana: '{n} 能量', basicAtk: '普攻',
      stageBtn: '去闯关', region: '地区', resetAsk: '确定要清空存档重新开始吗？', yes: '确定', no: '算了', exploreHint: '一起去探索布兜兜世界', foes: '敌人', clearStars: '评价' },
    en: { auto: 'Auto', speed: 'Speed', skills: 'Skills', inTeam: 'In team', setTeam: 'Add to team', unset: 'Remove', teamHint: 'The same team plays in Explore and Adventure', starNote1: '★1: base', starNote2: '★2: damage ×1.45, bigger skill effects', starNote3: '★3: damage ×1.9, extra-strong skills, fanciest effects',
      hp: 'HP', atk: 'ATK', role: 'Role', elem: 'Element', worldMap: 'Budoudou World Map', chooseRegion: 'Pick a region to rescue', foesHere: 'Nightmare blobs here', weakTo: 'Weak to {e}', bossComing: 'Boss incoming!', phase2: 'It\'s angry now!',
      firstClear: 'First clear ×2', tapToCast: 'Tap a portrait to cast', notOwned: 'Not summoned yet', starsFromBoth: 'Earn stars in Explore and Adventure, spend them to summon', cleared: 'Cleared', reset: 'Reset save', cont: 'Continue', refund: 'Max stars: turned into {n} stars',
      pickOne: 'Pick at least 1', newRegion: 'New region open: {r}', gachaTitle: 'Dream Summon', gachaSub: 'Uses only stars earned in game, never money', rates: 'Rates', owned: 'Owned', starLv: '{n}★', copiesBar: 'Same star {n}/3', costMana: '{n} energy', basicAtk: 'Basic',
      stageBtn: 'Adventure', region: 'Region', resetAsk: 'Erase your save and start over?', yes: 'Yes', no: 'No', exploreHint: 'Explore Budoudou World together', foes: 'Foes', clearStars: 'Rating' },
    fr: { auto: 'Auto', speed: 'Vitesse', skills: 'Compétences', inTeam: 'Dans l\'équipe', setTeam: 'Ajouter', unset: 'Retirer', teamHint: 'La même équipe joue en Exploration et en Aventure', starNote1: '★1 : base', starNote2: '★2 : dégâts ×1,45, effets plus grands', starNote3: '★3 : dégâts ×1,9, compétences renforcées, effets les plus beaux',
      hp: 'PV', atk: 'ATQ', role: 'Rôle', elem: 'Élément', worldMap: 'Carte du Monde Budoudou', chooseRegion: 'Choisis une région à sauver', foesHere: 'Boules de cauchemar ici', weakTo: 'Craint : {e}', bossComing: 'Le boss arrive !', phase2: 'Il est en colère !',
      firstClear: '1re victoire ×2', tapToCast: 'Touche un portrait pour lancer', notOwned: 'Pas encore invoqué', starsFromBoth: 'Gagne des étoiles en Exploration et en Aventure, dépense-les pour invoquer', cleared: 'Réussi', reset: 'Effacer', cont: 'Continuer', refund: 'Étoiles max : converti en {n} étoiles',
      pickOne: 'Choisis-en au moins 1', newRegion: 'Nouvelle région : {r}', gachaTitle: 'Invocation des rêves', gachaSub: 'Seulement avec les étoiles du jeu, jamais d\'argent', rates: 'Taux', owned: 'Possédé', starLv: '{n}★', copiesBar: 'Même rang {n}/3', costMana: '{n} énergie', basicAtk: 'Attaque',
      stageBtn: 'Aventure', region: 'Région', resetAsk: 'Effacer la sauvegarde et recommencer ?', yes: 'Oui', no: 'Non', exploreHint: 'Explorons le Monde Budoudou', foes: 'Ennemis', clearStars: 'Note' }
  };
  ['zh', 'en', 'fr'].forEach(function (l) { for (var k in X[l]) BW.T[l][k] = X[l][k]; });

  var U = BW.ui = {}, t = function (k, v) { return BW.t(k, v); };
  var $ = function (s) { return document.querySelector(s); };
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function img(id) { return (window.BW_IMG_BASE || '../images/illus/') + id + '.webp'; }
  function stars(n, max) { var s = ''; for (var i = 0; i < (max || 3); i++) s += '<i class="st' + (i < n ? ' on' : '') + '">★</i>'; return s; }
  function elemName(e) { return t('elem_' + e); }
  U.stars = stars; U.img = img; U.el = el;

  var ui, top, modalEl = null;
  U.init = function () {
    ui = $('#ui');
    top = el('div', 'topbar');
    top.innerHTML = '<div class="modes"><button data-m="explore"></button><button data-m="stage"></button></div>' +
      '<div class="right"><div class="starcount"><b>★</b><span></span></div><button class="btn gacha"></button><button class="btn bag"></button>' +
      '<select class="lang"><option value="zh">中文</option><option value="en">English</option><option value="fr">Français</option></select></div>';
    ui.appendChild(top);
    top.querySelectorAll('.modes button').forEach(function (b) { b.onclick = function () { U.switchMode(b.dataset.m); }; });
    top.querySelector('.gacha').onclick = U.openGacha;
    top.querySelector('.bag').onclick = function () { U.openBag(); };
    var ls = top.querySelector('.lang'); ls.value = BW.S.lang; ls.onchange = function () { BW.S.lang = ls.value; BW.save(); U.refreshTop(); if (BW.sceneName && BW.scenes[BW.sceneName].lang) BW.scenes[BW.sceneName].lang(); };
    U.refreshTop();
  };
  U.refreshTop = function () {
    if (!top) return;
    document.title = t('title');
    top.querySelector('[data-m=explore]').innerHTML = '<span class="ic">🧭</span>' + t('explore');
    top.querySelector('[data-m=stage]').innerHTML = '<span class="ic">⚔️</span>' + t('stage');
    top.querySelector('.starcount span').textContent = BW.S.stars;
    top.querySelector('.gacha').textContent = t('gacha');
    top.querySelector('.bag').textContent = t('bag');
    var m = BW.S.mode; top.querySelectorAll('.modes button').forEach(function (b) { b.classList.toggle('on', b.dataset.m === m); });
  };
  U.onScene = function (name) { top.classList.toggle('hide', name === 'arena'); U.refreshTop(); };
  U.switchMode = function (m) {
    if (BW.S.mode === m && (m === 'explore' ? BW.sceneName === 'explore' : BW.sceneName !== 'explore')) return;
    BW.S.mode = m; BW.save(); U.closeModal();
    var fade = el('div', 'fade'); ui.appendChild(fade);
    setTimeout(function () { BW.go(m === 'explore' ? 'explore' : 'map'); }, 220);
    setTimeout(function () { fade.classList.add('out'); }, 260); setTimeout(function () { fade.remove(); }, 700);
  };
  U.bump = function () { var s = top.querySelector('.starcount'); s.classList.remove('bump'); void s.offsetWidth; s.classList.add('bump'); };

  // ---------- 弹窗 ----------
  U.modal = function () { return !!modalEl; };
  U.closeModal = function () { if (modalEl) { var m = modalEl; modalEl = null; m.classList.add('out'); setTimeout(function () { m.remove(); }, 180); if (m._onClose) m._onClose(); } };
  function modal(cls, html, onClose) { U.closeModal(); var m = el('div', 'modal ' + (cls || '')); m.innerHTML = '<div class="panel">' + html + '<button class="x">✕</button></div>'; m._onClose = onClose; m.onclick = function (e) { if (e.target === m) U.closeModal(); }; m.querySelector('.x').onclick = U.closeModal; ui.appendChild(m); modalEl = m; return m; }

  U.toast = function (s, kind) { var e = el('div', 'toast ' + (kind || ''), s); ui.appendChild(e); setTimeout(function () { e.classList.add('out'); }, 2200); setTimeout(function () { e.remove(); }, 2600); };
  U.banner = function (big, small, cls) { var e = el('div', 'banner ' + (cls || ''), '<b>' + big + '</b>' + (small ? '<span>' + small + '</span>' : '')); ui.appendChild(e); setTimeout(function () { e.remove(); }, 2400); };

  // ---------- 抽卡 ----------
  function roll() { var G = BW.GACHA, tot = 0, r; G.pool.forEach(function (id) { tot += G.weight[id]; }); r = Math.random() * tot; for (var i = 0; i < G.pool.length; i++) { r -= G.weight[G.pool[i]]; if (r <= 0) return G.pool[i]; } return G.pool[0]; }
  function grant(id) {
    var o = BW.S.own[id];
    if (!o) { BW.S.own[id] = { star: 1, copies: 0 }; if (BW.S.team.length < 4) BW.S.team.push(id); return { id: id, kind: 'new', star: 1 }; }
    if (o.star >= 3) { BW.S.stars += 3; return { id: id, kind: 'max', star: 3 }; }
    o.copies++; if (o.copies >= 3) { o.star++; o.copies = 0; return { id: id, kind: 'up', star: o.star }; }
    return { id: id, kind: 'dup', star: o.star, copies: o.copies };
  }
  U.pull = function (n) { var c = n === 10 ? BW.GACHA.cost10 : BW.GACHA.cost1 * n; if (BW.S.stars < c) return null; BW.S.stars -= c; BW.S.pulls += n; var out = []; for (var i = 0; i < n; i++) out.push(grant(roll())); BW.save(); U.refreshTop(); return out; };
  U.openGacha = function () {
    var G = BW.GACHA, tot = 0; G.pool.forEach(function (id) { tot += G.weight[id]; });
    var m = modal('gachaM', '<div class="gh"><h2>' + t('gachaTitle') + '</h2><p>' + t('gachaSub') + '</p></div>' +
      '<div class="gstage"><div class="orbit">' + G.pool.map(function (id, i) { return '<img style="--i:' + i + '" src="' + img(id) + '">'; }).join('') + '</div><div class="portal"></div><div class="reveal"></div></div>' +
      '<div class="gbtns"><button class="btn big g1">' + t('draw1') + '<small>★ ' + G.cost1 + '</small></button><button class="btn big gold g10">' + t('draw10') + '<small>★ ' + G.cost10 + '</small></button></div>' +
      '<div class="gfoot">' + t('tapStar') + ' · ' + t('rates') + ': ' + G.pool.map(function (id) { return BW.name(id) + ' ' + Math.round(G.weight[id] / tot * 100) + '%'; }).join(' · ') + '</div>');
    function go(n) {
      var res = U.pull(n); if (!res) { U.toast(t('notEnough'), 'warn'); return; }
      var rv = m.querySelector('.reveal'); rv.innerHTML = ''; rv.className = 'reveal show n' + res.length; m.querySelector('.gstage').classList.add('pulling');
      res.forEach(function (r, i) {
        var lab = r.kind === 'new' ? t('newOne') : r.kind === 'up' ? t('starUp') : r.kind === 'max' ? t('refund', { n: 3 }) : t('dup') + ' · ' + t('copiesBar', { n: r.copies });
        var c = el('div', 'card k-' + r.kind, '<div class="back"></div><div class="front"><img src="' + img(r.id) + '"><div class="nm">' + BW.name(r.id) + '</div><div class="sts">' + stars(r.star) + '</div><div class="lab">' + lab + '</div></div>');
        c.style.animationDelay = (0.15 + i * 0.12) + 's'; rv.appendChild(c);
        setTimeout(function () { c.classList.add('flip'); }, 500 + i * 180);
      });
      setTimeout(function () { m.querySelector('.gstage').classList.remove('pulling'); }, 600);
    }
    m.querySelector('.g1').onclick = function () { go(1); };
    m.querySelector('.g10').onclick = function () { go(10); };
  };

  // ---------- 仓库 ----------
  U.openBag = function (onDone) {
    var m = modal('bagM', '<h2>' + t('bag') + '</h2><p class="sub">' + t('teamHint') + '</p><div class="grid"></div><div class="detail"></div>', onDone);
    var grid = m.querySelector('.grid'), det = m.querySelector('.detail'), sel = BW.S.team[0];
    function draw() {
      grid.innerHTML = '';
      BW.PLUSH_IDS.forEach(function (id) {
        var o = BW.S.own[id], d = BW.PLUSH[id], inT = BW.S.team.indexOf(id) >= 0;
        var c = el('div', 'pcard' + (o ? '' : ' none') + (inT ? ' inteam' : '') + (id === sel ? ' sel' : ''),
          '<div class="pimg el-' + d.el + '"><img src="' + img(id) + '"></div><div class="nm">' + BW.name(id) + '</div>' +
          (o ? '<div class="sts">' + stars(o.star) + '</div><div class="cp"><i style="width:' + (o.star >= 3 ? 100 : o.copies / 3 * 100) + '%"></i><span>' + (o.star >= 3 ? t('maxStar') : t('copiesBar', { n: o.copies })) + '</span></div>' : '<div class="cp no">' + t('notOwned') + '</div>') +
          (inT ? '<div class="tag">' + (BW.S.team.indexOf(id) + 1) + '</div>' : ''));
        c.onclick = function () { sel = id; draw(); };
        grid.appendChild(c);
      });
      detail(sel);
    }
    function detail(id) {
      var o = BW.S.own[id], d = BW.PLUSH[id], inT = BW.S.team.indexOf(id) >= 0, s = o ? o.star : 1;
      det.innerHTML = '<div class="dh"><img src="' + img(id) + '"><div><h3>' + BW.name(id) + ' <span class="sts">' + stars(o ? o.star : 0) + '</span></h3>' +
        '<div class="chips"><span>' + t('role') + ': ' + BW.tx(BW.ROLE[d.role]) + '</span><span class="el-' + d.el + '">' + t('elem') + ': ' + elemName(d.el) + '</span><span>' + t('hp') + ' ' + Math.round(d.hp * (1 + 0.25 * (s - 1))) + '</span><span>' + t('atk') + ' ' + Math.round(d.atk * BW.starMul(s)) + '</span></div>' +
        (o ? '<button class="btn ' + (inT ? 'ghost' : 'gold') + ' tb">' + (inT ? t('unset') : t('setTeam')) + '</button>' : '<button class="btn gold gg">' + t('gacha') + '</button>') + '</div></div>' +
        '<div class="sk"><div class="skrow basic"><b>' + t('basicAtk') + '</b><span>' + BW.tx(d.basic.name) + '</span></div>' +
        d.skills.map(function (k, i) { return '<div class="skrow"><kbd>' + 'ERQ'[i] + '</kbd><b>' + BW.tx(k.name) + '</b><em>' + t('costMana', { n: k.cost }) + '</em><p>' + BW.tx(k.desc) + '</p></div>'; }).join('') + '</div>' +
        '<div class="starnotes">' + [1, 2, 3].map(function (n) { return '<div class="' + (s >= n && o ? 'on' : '') + '">' + t('starNote' + n) + '</div>'; }).join('') + '</div>';
      var tb = det.querySelector('.tb'); if (tb) tb.onclick = function () { var T = BW.S.team, i = T.indexOf(id); if (i >= 0) { if (T.length <= 1) { U.toast(t('pickOne'), 'warn'); return; } T.splice(i, 1); } else { if (T.length >= 4) { U.toast(t('teamFull'), 'warn'); return; } T.push(id); } BW.save(); draw(); if (BW.scenes.explore && BW.scenes.explore.teamChanged) BW.scenes.explore.teamChanged(); };
      var gg = det.querySelector('.gg'); if (gg) gg.onclick = U.openGacha;
    }
    draw();
  };

  // ---------- 闯关前选队 ----------
  U.openTeam = function (rid, L, onGo) {
    var plan = BW.levelPlan(rid, L), kinds = {}; plan.waves.forEach(function (w) { w.forEach(function (f) { kinds[f.k] = 1; }); });
    var R = BW.region(rid), boss = plan.boss;
    var foesHtml = Object.keys(kinds).map(function (k) { var F = BW.FOES[k], wk = (BW.WEAK[F.el] || []).map(elemName).join('/'); return '<div class="foe' + (F.boss ? ' boss' : '') + '"><canvas width="96" height="96" data-k="' + k + '"></canvas><b>' + BW.tx(F.name) + '</b><small>' + BW.tx(BW.FOE_MOVES[F.ai]) + '</small>' + (wk ? '<em>' + t('weakTo', { e: wk }) + '</em>' : '') + '</div>'; }).join('');
    var m = modal('teamM', '<h2>' + t('region_' + rid) + ' · ' + t('lv', { n: L }) + (boss ? ' <span class="bosstag">' + (plan.big ? t('bossBig') : t('boss')) + '</span>' : '') + '</h2>' +
      '<div class="foes">' + foesHtml + '</div><h3>' + t('pickTeam') + '</h3><div class="grid small"></div><div class="row"><button class="btn big gold go">' + t('start') + '</button></div>');
    m.querySelectorAll('canvas[data-k]').forEach(function (c) { var g = c.getContext('2d'); var k = c.dataset.k, F = BW.FOES[k]; var sc = 70 / F.size; BW.draw.foe(g, { id: k, h: F.size, face: -1, uid: 1, alive: true, boss: F.boss, st: {} }, 48, 88, sc, 0.3); });
    var grid = m.querySelector('.grid');
    function draw() {
      grid.innerHTML = '';
      BW.PLUSH_IDS.filter(function (id) { return BW.S.own[id]; }).forEach(function (id) {
        var o = BW.S.own[id], d = BW.PLUSH[id], i = BW.S.team.indexOf(id);
        var c = el('div', 'pcard' + (i >= 0 ? ' inteam' : ''), '<div class="pimg el-' + d.el + '"><img src="' + img(id) + '"></div><div class="nm">' + BW.name(id) + '</div><div class="sts">' + stars(o.star) + '</div><div class="mini">' + BW.tx(BW.ROLE[d.role]) + ' · <span class="elt el-' + d.el + '">' + elemName(d.el) + '</span></div>' + (i >= 0 ? '<div class="tag">' + (i + 1) + '</div>' : ''));
        c.onclick = function () { var T = BW.S.team; if (i >= 0) { if (T.length > 1) T.splice(i, 1); } else if (T.length < 4) T.push(id); else U.toast(t('teamFull'), 'warn'); BW.save(); draw(); };
        grid.appendChild(c);
      });
    }
    draw();
    m.querySelector('.go').onclick = function () { U.closeModal(); onGo(); };
  };

  // ---------- 结算 ----------
  U.result = function (win, info, onNext, onRetry, onMap) {
    var m = modal('resM ' + (win ? 'win' : 'lose'), '<div class="rimg">' + BW.S.team.slice(0, 4).map(function (id, i) { return '<img style="--i:' + i + '" src="' + img(id) + '">'; }).join('') + '</div>' +
      '<h2>' + (win ? t('win') : t('lose')) + '</h2>' + (win ? '<div class="rstars">' + stars(info.rating) + '</div><p class="gain">★ ' + t('gotStars', { n: info.stars }) + (info.first ? ' <em>' + t('firstClear') + '</em>' : '') + '</p>' : '<p class="tip">' + t('tapStar') + '</p>') +
      '<div class="row">' + (win && onNext ? '<button class="btn big gold nx">' + t('next') + '</button>' : '') + '<button class="btn big rt">' + t('retry') + '</button><button class="btn big ghost mp">' + t('toMap') + '</button></div>', onMap);
    m.querySelector('.x').style.display = 'none';
    var nx = m.querySelector('.nx'); if (nx) nx.onclick = function () { m._onClose = null; U.closeModal(); onNext(); };
    m.querySelector('.rt').onclick = function () { m._onClose = null; U.closeModal(); onRetry(); };
    m.querySelector('.mp').onclick = function () { U.closeModal(); };
  };

  // ---------- 对话 ----------
  U.say = function (who, lines, done) {
    var i = 0, d = el('div', 'dialog'); ui.appendChild(d);
    function show() { d.innerHTML = '<img src="' + img(who) + '"><div class="txt"><b>' + BW.name(who) + '</b><p>' + lines[i] + '</p><span class="more">▼</span></div>'; }
    d.onclick = function () { i++; if (i >= lines.length) { d.remove(); U.sayOpen = null; if (done) done(); } else show(); };
    U.sayOpen = d; show();
  };
  U.confirm = function (msg, yes) { var m = modal('confM', '<p>' + msg + '</p><div class="row"><button class="btn gold y">' + t('yes') + '</button><button class="btn ghost n">' + t('no') + '</button></div>'); m.querySelector('.y').onclick = function () { U.closeModal(); yes(); }; m.querySelector('.n').onclick = U.closeModal; };
})();
