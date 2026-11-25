/* ============================================================
 *  布兜兜甜品铺：每只布兜兜做自己名字的甜点；烤好要等；去邻居家偷吃、帮忙撒糖
 *  规则都在服务器（supabase/upgrade-13-bakery.sql），这里只负责画出来
 *  配方表 BAKERY_RECIPES 要和 SQL 里的 bakery_recipe 一致（演示模式也用这张表）
 * ============================================================ */
(function () {
  'use strict';
  function S(fr, en, zh) { return { fr: fr, en: en, zh: zh }; }
  // kind = 画哪种甜点；c1 / c2 = 颜色
  var RECIPES = {
    cookie:   { doll: null,           minutes: 5,   pieces: 6,  value: 2,  kind: 'cookie',  c1: '#e9b26b', c2: '#b9783a', name: S('Biscuits au beurre', 'Butter cookies', '黄油饼干') },
    earlgrey: { doll: 'husky',        minutes: 10,  pieces: 6,  value: 3,  kind: 'cookie',  c1: '#b9c3cf', c2: '#6f7f93', name: S('Biscuits Earl Grey', 'Earl Grey cookies', '伯爵茶曲奇') },
    truffle:  { doll: 'dog',          minutes: 30,  pieces: 8,  value: 6,  kind: 'truffle', c1: '#fbf6ea', c2: '#d9c9a8', name: S('Truffes au chocolat blanc', 'White chocolate truffles', '白巧克力松露') },
    mochi:    { doll: 'panda',        minutes: 30,  pieces: 6,  value: 6,  kind: 'mochi',   c1: '#ffffff', c2: '#2b2b33', name: S('Mochis au sésame', 'Sesame mochi', '芝麻麻薯') },
    muffin:   { doll: 'elephant',     minutes: 30,  pieces: 6,  value: 6,  kind: 'muffin',  c1: '#f1d3a1', c2: '#5b6fd0', name: S('Muffins aux bleuets', 'Blueberry muffins', '蓝莓玛芬') },
    flan:     { doll: 'monkey',       minutes: 30,  pieces: 6,  value: 6,  kind: 'flan',    c1: '#f8d77a', c2: '#a9581f', name: S('Crème caramel', 'Crème caramel', '焦糖布丁') },
    latte:    { doll: 'otter',        minutes: 60,  pieces: 6,  value: 10, kind: 'cup',     c1: '#d9b38c', c2: '#ffffff', name: S('Pouding au latté', 'Latte pudding', '拿铁布丁') },
    pancake:  { doll: 'fox',          minutes: 60,  pieces: 6,  value: 10, kind: 'pancake', c1: '#e8b56a', c2: '#c2702a', name: S('Crêpes à l’érable', 'Maple pancakes', '枫糖松饼') },
    brownie:  { doll: 'teddy',        minutes: 60,  pieces: 8,  value: 10, kind: 'brownie', c1: '#7a4a2b', c2: '#4b2a16', name: S('Brownies au cacao', 'Cocoa brownies', '可可布朗尼') },
    lemon:    { doll: 'duck',         minutes: 60,  pieces: 8,  value: 10, kind: 'slice',   c1: '#ffe680', c2: '#fff6c7', name: S('Gâteau au citron', 'Lemon cake', '柠檬蛋糕') },
    moka:     { doll: 'siamese',      minutes: 120, pieces: 8,  value: 16, kind: 'slice',   c1: '#a87652', c2: '#ead2b8', name: S('Gâteau moka', 'Mocha cake', '摩卡蛋糕') },
    eclair:   { doll: 'penguin',      minutes: 120, pieces: 8,  value: 16, kind: 'eclair',  c1: '#e6b877', c2: '#5a3622', name: S('Éclairs au café', 'Coffee éclairs', '咖啡闪电泡芙') },
    roll:     { doll: 'redpanda',     minutes: 120, pieces: 6,  value: 16, kind: 'roll',    c1: '#e3a66a', c2: '#9b5426', name: S('Roulés à la cannelle', 'Cinnamon rolls', '肉桂卷') },
    tart:     { doll: 'piggy',        minutes: 240, pieces: 8,  value: 26, kind: 'tart',    c1: '#f0c58a', c2: '#e8455d', name: S('Tarte aux fraises', 'Strawberry tart', '草莓塔') },
    macaron:  { doll: 'bunny',        minutes: 240, pieces: 10, value: 26, kind: 'macaron', c1: '#ffc9a8', c2: '#fff1e6', name: S('Macarons à la pêche', 'Peach macarons', '蜜桃马卡龙') },
    rose:     { doll: 'secret_bunny', minutes: 480, pieces: 12, value: 40, kind: 'slice',   c1: '#f7b6c8', c2: '#fff0f4', name: S('Gâteau rose-litchi', 'Rose lychee cake', '玫瑰荔枝蛋糕'), secret: true },
    tiramisu: { doll: 'secret_cat',   minutes: 480, pieces: 10, value: 40, kind: 'tiramisu', c1: '#7b5236', c2: '#f3e6cf', name: S('Tiramisu', 'Tiramisu', '提拉米苏'), secret: true },
    cloud:    { doll: 'secret_sheep', minutes: 480, pieces: 12, value: 45, kind: 'cloud',   c1: '#ffffff', c2: '#e6dcff', name: S('Guimauves nuage', 'Cloud marshmallows', '云朵棉花糖'), secret: true }
  };
  window.BAKERY_RECIPES = RECIPES;
  var ORDER = Object.keys(RECIPES);

  var T = {
    title: S('La pâtisserie de {name}', '{name}’s bakery', '{name} 的甜品铺'),
    nav: S('Pâtisserie', 'Bakery', '甜品铺'),
    mine: S('Ma boutique', 'My shop', '我的店'), visit: S('Visiter', 'Visit', '串门'),
    today: S('Aujourd’hui : {n} / {cap} points', 'Today: {n} / {cap} points', '今天：{n} / {cap} 积分'),
    guard: S('Gardien·ne : {name} · attrape les voleurs {p} %', 'On guard: {name} · catches thieves {p}%', '看家：{name} · 抓小偷 {p}%'),
    noGuard: S('Personne ne garde la boutique. Active un Budoudou pour qu’il surveille !', 'Nobody’s guarding the shop. Activate a Budoudou to keep watch!', '还没有布兜兜看店。激活一只，它会帮你抓小偷！'),
    empty: S('Four libre', 'Oven free', '烤箱空着'), bake: S('Faire cuire', 'Bake something', '烤点什么'),
    left: S('Encore {t}', '{t} left', '还要 {t}'), ready: S('C’est prêt !', 'Ready!', '烤好啦！'),
    collect: S('Ramasser +{n}', 'Collect +{n}', '收 +{n}'), stolenN: S('{n} morceau(x) mangé(s) en douce', '{n} piece(s) sneakily eaten', '被偷吃了 {n} 块'),
    helpedN: S('{n} ami·e(s) ont aidé', '{n} friend(s) helped', '{n} 位邻居帮过忙'),
    lock5: S('Collectionne 5 modèles différents', 'Collect 5 different designs', '集齐 5 种布兜兜解锁'), lockS: S('Trouve une édition secrète', 'Find a secret edition', '拆到隐藏款解锁'),
    pick: S('Qu’est-ce qu’on fait cuire ?', 'What shall we bake?', '烤点什么？'), pickSub: S('Chaque Budoudou sait faire sa propre recette. Plus c’est long, plus ça rapporte… mais plus ça attire les gourmands.', 'Each Budoudou knows its own recipe. The longer it bakes, the more it’s worth… and the more it tempts hungry neighbours.', '每只布兜兜会做自己名字的甜点。烤得越久越值钱……也越容易被嘴馋的邻居盯上。'),
    needs: S('Il faut {name}', 'Needs {name}', '需要 {name}'), pieces: S('{n} morceaux', '{n} pieces', '{n} 块'),
    log: S('Ce qui s’est passé', 'What happened', '店里发生的事'), logEmpty: S('Rien pour l’instant. Les voisins passent quand tes desserts sont prêts.', 'Nothing yet. Neighbours drop by when your desserts are ready.', '还没有动静。甜点烤好了，邻居就会来串门。'),
    lgSteal: S('{who} a mangé un morceau de {r} en douce', '{who} sneaked a piece of {r}', '{who} 偷吃了一块{r}'),
    lgCaught: S('Ton gardien a attrapé {who} qui voulait du {r} !', 'Your guard caught {who} going for the {r}!', '看店的布兜兜抓到了想偷{r}的 {who}！'),
    lgHelp: S('{who} a saupoudré du sucre sur ton {r} (plus rapide)', '{who} sprinkled sugar on your {r} (faster)', '{who} 帮你的{r}撒了糖粉（烤得更快）'),
    code: S('Mon code ami', 'My friend code', '我的好友码'), share: S('Inviter', 'Invite', '邀请'),
    add: S('Ajouter', 'Add', '添加'), addPh: S('Code d’un·e ami·e', 'A friend’s code', '朋友的好友码'),
    added: S('{name} est maintenant ton ami·e !', '{name} is now your friend!', '{name} 和你成了好友！'),
    notFound: S('Ce code n’existe pas', 'That code doesn’t exist', '没有这个好友码'), selfCode: S('C’est ton propre code 😄', 'That’s your own code 😄', '这是你自己的码 😄'),
    shareText: S('Viens visiter ma pâtisserie Budoudou ! Mon code ami : {code}', 'Come visit my Budoudou bakery! My friend code: {code}', '来我的布兜兜甜品铺串门吧！我的好友码：{code}'),
    copied: S('Copié !', 'Copied!', '已复制'),
    friends: S('Ami·e·s', 'Friends', '好友'), neighbours: S('Voisin·e·s', 'Neighbours', '邻居'), shops: S('Petites boutiques', 'Little shops', '街上的小店'),
    noFriends: S('Pas encore d’ami·e·s. Partage ton code ou entre le leur dans « Ma boutique ».', 'No friends yet. Share your code or enter theirs under “My shop”.', '还没有好友。在「我的店」里分享你的好友码，或者输入朋友的码。'),
    noNeigh: S('Pas encore de voisin·e·s actifs.', 'No active neighbours yet.', '暂时还没有活跃的邻居。'),
    canSteal: S('{n} prêt(s)', '{n} ready', '{n} 盘烤好了'), canHelp: S('{n} au four', '{n} baking', '{n} 盘在烤'),
    npcDone: S('Déjà passé aujourd’hui', 'Visited today', '今天来过了'),
    back: S('← Retour', '← Back', '← 返回'),
    steal: S('Goûter un morceau', 'Sneak a bite', '偷吃一块'), stole: S('Déjà goûté', 'Already tasted', '吃过了'), emptyPlate: S('Plus rien à prendre', 'Nothing left to take', '偷不了了'),
    help: S('Saupoudrer du sucre', 'Sprinkle sugar', '帮忙撒糖'), helped: S('Déjà aidé', 'Already helped', '帮过了'), helpFull: S('Assez d’aide', 'Enough help', '人够了'),
    baking: S('Au four', 'Baking', '在烤'),
    yum: S('Miam ! +{n}', 'Yum! +{n}', '好吃！+{n}'), caught: S('Attrapé·e par {name} !', 'Caught by {name}!', '被 {name} 抓到啦！'),
    caughtSub: S('Tu repars les mains vides. Réessaie ailleurs !', 'You leave empty-handed. Try somewhere else!', '空手而归，换一家试试！'),
    thanks: S('Merci pour le coup de main ! +{n}', 'Thanks for helping! +{n}', '谢谢帮忙！+{n}'),
    tiredSteal: S('Assez de gourmandises pour aujourd’hui (12 max).', 'That’s enough sneaking for today (12 max).', '今天偷吃够多啦（每天最多 12 次）。'),
    tiredHelp: S('Tu as assez aidé pour aujourd’hui (10 max).', 'You’ve helped enough for today (10 max).', '今天帮得够多啦（每天最多 10 次）。'),
    capped: S('La pâtisserie a déjà rapporté 60 points aujourd’hui. Les desserts sont ramassés, mais sans points en plus.', 'The bakery already earned 60 points today. Desserts are collected, but no extra points.', '甜品铺今天已经赚满 60 积分了。甜点照样收，但不再加积分。'),
    gotN: S('+{n} points', '+{n} points', '+{n} 积分'),
    login: S('Connecte-toi pour ouvrir ta pâtisserie', 'Sign in to open your bakery', '登录就能开一家自己的甜品铺'),
    loginGo: S('Se connecter', 'Sign in', '去登录'),
    err: S('Oups, réessaie.', 'Oops, try again.', '出了点问题，再试一次。'),
    friendTag: S('ami·e', 'friend', '好友'), npcTag: S('boutique', 'shop', '小店'),
    boardToday: S('Points du jour', 'Today’s points', '今日积分'), boardYou: S('Mes gourmandises', 'My bites today', '我今天偷吃'),
    rules: S('Chaque jour : 60 points max à la pâtisserie, 12 gourmandises, 10 coups de main.', 'Each day: up to 60 bakery points, 12 sneaky bites, 10 helping hands.', '每天：甜品铺最多 60 积分，最多偷吃 12 次、帮忙 10 次。')
  };

  var B = null, ov = null, st = null, off = 0, tick = 0, view = 'mine', visiting = null, neigh = null;
  function L(o, v) { var s = B.L(o); if (v) Object.keys(v).forEach(function (k) { s = s.split('{' + k + '}').join(v[k]); }); return s; }
  function esc(s) { return B.esc(s); }
  function $(s) { return ov && ov.querySelector(s); }
  function api() { return B.state.api; }
  function now() { return Date.now() + off; }
  function dollName(id) { return id && B.ALL[id] ? B.L(B.ALL[id].name) : ''; }
  function recName(id) { return RECIPES[id] ? B.L(RECIPES[id].name) : id; }
  // 和乐园一样用修过图的插画版；没有的退回抠图
  function face(id, cls) { return id ? '<img class="' + (cls || 'bk-face') + '" src="images/illus/' + id + '.webp" onerror="this.onerror=null;this.src=\'images/cutouts-realistic/' + id + '.webp\'" alt="">' : ''; }
  function dur(ms) {
    var s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
    return h ? h + ':' + ('0' + m).slice(-2) + ':' + ('0' + x).slice(-2) : m + ':' + ('0' + x).slice(-2);
  }
  function mins(n) { return n >= 60 ? (n / 60) + ' h' : n + ' min'; }

  /* ---------- 甜点小图 ---------- */
  var O = 'stroke="#1f2a48" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
  function dessert(id) {
    var r = RECIPES[id] || RECIPES.cookie, a = r.c1, b = r.c2, s = '';
    switch (r.kind) {
      case 'cookie': s = '<circle cx="24" cy="26" r="15" fill="' + a + '" ' + O + '/><circle cx="18" cy="22" r="2" fill="' + b + '"/><circle cx="28" cy="20" r="2" fill="' + b + '"/><circle cx="26" cy="31" r="2" fill="' + b + '"/><circle cx="17" cy="31" r="1.6" fill="' + b + '"/>'; break;
      case 'truffle': s = [[16, 30], [32, 30], [24, 20]].map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="8" fill="' + a + '" ' + O + '/><path d="M' + (p[0] - 4) + ' ' + (p[1] - 3) + 'q4 -3 8 0" fill="none" stroke="' + b + '" stroke-width="2"/>'; }).join(''); break;
      case 'mochi': s = '<ellipse cx="24" cy="29" rx="15" ry="11" fill="' + a + '" ' + O + '/><g fill="' + b + '"><circle cx="18" cy="26" r="1.3"/><circle cx="24" cy="24" r="1.3"/><circle cx="29" cy="27" r="1.3"/><circle cx="21" cy="31" r="1.3"/><circle cx="27" cy="32" r="1.3"/></g>'; break;
      case 'muffin': s = '<path d="M13 26h22l-3 14H16z" fill="' + a + '" ' + O + '/><path d="M11 27c0-9 6-14 13-14s13 5 13 14z" fill="#f6dcae" ' + O + '/><g fill="' + b + '"><circle cx="18" cy="21" r="2.3"/><circle cx="26" cy="18" r="2.3"/><circle cx="30" cy="23" r="2.3"/><circle cx="21" cy="25" r="2"/></g>'; break;
      case 'flan': s = '<path d="M13 38l4-20h14l4 20z" fill="' + a + '" ' + O + '/><path d="M16 22c3 3 13 3 16 0l1-4H15z" fill="' + b + '" ' + O + '/><ellipse cx="24" cy="38" rx="15" ry="3" fill="#fff" ' + O + '/>'; break;
      case 'cup': s = '<path d="M14 18h20l-2 20H16z" fill="' + a + '" ' + O + '/><ellipse cx="24" cy="18" rx="10" ry="3" fill="' + b + '" ' + O + '/><path d="M20 17c2-2 6-2 8 0" fill="none" stroke="#a87652" stroke-width="2"/>'; break;
      case 'pancake': s = '<ellipse cx="24" cy="36" rx="16" ry="4" fill="#fff" ' + O + '/>' + [32, 27, 22].map(function (y) { return '<ellipse cx="24" cy="' + y + '" rx="13" ry="4" fill="' + a + '" ' + O + '/>'; }).join('') + '<path d="M17 21c2 5 5 6 7 6s5-3 6-6" fill="' + b + '" opacity=".85"/><rect x="21" y="15" width="6" height="4" rx="1" fill="#fff3b0" ' + O + '/>'; break;
      case 'brownie': s = '<path d="M10 22l14-6 14 6v12l-14 6-14-6z" fill="' + b + '" ' + O + '/><path d="M10 22l14 6 14-6" fill="none" ' + O + '/><path d="M24 28v12" ' + O + '/><path d="M12 22l12-5 12 5-12 5z" fill="' + a + '"/>'; break;
      case 'slice': s = '<path d="M8 32l28-14v14z" fill="' + b + '" ' + O + '/><path d="M8 32l28-14 4 3v13H8z" fill="' + a + '" ' + O + '/><path d="M8 32h32" ' + O + '/><path d="M10 27l26-12" stroke="' + b + '" stroke-width="3"/>' + (id === 'rose' ? '<circle cx="34" cy="16" r="4" fill="#ec4f7c" ' + O + '/>' : '<circle cx="34" cy="16" r="3" fill="' + (id === 'lemon' ? '#ffd84d' : '#fff') + '" ' + O + '/>'); break;
      case 'eclair': s = '<rect x="8" y="22" width="32" height="12" rx="6" fill="' + a + '" ' + O + '/><path d="M10 25c0-2 2-3 4-3h20c2 0 4 1 4 3v2H10z" fill="' + b + '"/><path d="M14 24h4M22 24h4M30 24h4" stroke="#fff" stroke-width="1.4" opacity=".6"/>'; break;
      case 'roll': s = '<circle cx="24" cy="26" r="14" fill="' + a + '" ' + O + '/><path d="M24 26m-2 0a2 2 0 1 1 4 0a5 5 0 1 1-10 0a8 8 0 1 1 16 0a11 11 0 1 1-22 0" fill="none" stroke="' + b + '" stroke-width="2.4"/><path d="M14 18c4-3 8 1 12-2s8 1 8 4" fill="none" stroke="#fff" stroke-width="2.4"/>'; break;
      case 'tart': s = '<path d="M8 28h32l-3 10H11z" fill="' + a + '" ' + O + '/><ellipse cx="24" cy="28" rx="16" ry="5" fill="#fff4d6" ' + O + '/>' + [[16, 25], [24, 23], [32, 25], [20, 28], [28, 28]].map(function (p) { return '<path d="M' + p[0] + ' ' + (p[1] - 4) + 'c3 0 4 2 3 4s-3 3-3 3-2-1-3-3 0-4 3-4z" fill="' + b + '" ' + O + '/>'; }).join(''); break;
      case 'macaron': s = '<ellipse cx="24" cy="33" rx="15" ry="6" fill="' + a + '" ' + O + '/><rect x="10" y="26" width="28" height="5" rx="2.5" fill="' + b + '" ' + O + '/><ellipse cx="24" cy="23" rx="15" ry="7" fill="' + a + '" ' + O + '/><path d="M15 21c3-2 6-3 9-3" stroke="#fff" stroke-width="2" opacity=".7"/>'; break;
      case 'tiramisu': s = '<rect x="9" y="16" width="30" height="22" rx="3" fill="' + b + '" ' + O + '/><rect x="9" y="22" width="30" height="5" fill="' + a + '"/><rect x="9" y="31" width="30" height="4" fill="' + a + '"/><rect x="9" y="16" width="30" height="4" rx="2" fill="#6b4226"/><rect x="9" y="16" width="30" height="22" rx="3" fill="none" ' + O + '/>'; break;
      case 'cloud': s = '<path d="M13 34c-5 0-6-7-1-8 0-6 7-8 10-4 2-5 10-5 11 1 5-1 7 6 3 8 2 4-2 6-5 4-2 3-8 3-10 0-2 2-7 2-8-1z" fill="' + a + '" ' + O + '/><circle cx="19" cy="28" r="1.4" fill="#1f2a48"/><circle cx="28" cy="28" r="1.4" fill="#1f2a48"/><path d="M22 31q1.5 1.5 3 0" fill="none" stroke="#1f2a48" stroke-width="1.4"/><circle cx="16" cy="31" r="2" fill="' + b + '"/><circle cx="31" cy="31" r="2" fill="' + b + '"/>'; break;
    }
    return '<svg class="bk-dess" viewBox="0 0 48 48" aria-hidden="true">' + s + '</svg>';
  }

  /* ---------- 外壳 ---------- */
  function open(opts) {
    B = window.BDD; if (!B) return;
    close();
    ov = document.createElement('div'); ov.className = 'gm bk';
    ov.innerHTML = '<div class="gm-box bk-box"><header class="gm-head"><b class="gm-title bk-title"></b><span class="bk-day"></span>' +
      '<button class="bk-bell" type="button" data-bk="bell" hidden>🔔</button><button class="gm-x" type="button" data-bk="close" aria-label="×">×</button></header>' +
      '<nav class="bk-tabs"><button type="button" data-bk="tab-mine"></button><button type="button" data-bk="tab-visit"></button></nav>' +
      '<div class="gm-body bk-body"></div><div class="bk-toast"></div></div>';
    document.body.appendChild(ov); document.body.classList.add('gm-open');
    if (window.Playground && window.Playground.stop) window.Playground.stop();
    ov.addEventListener('click', onClick);
    ov.addEventListener('submit', onSubmit);
    requestAnimationFrame(function () { ov && ov.classList.add('on'); });
    $('[data-bk=tab-mine]').textContent = L(T.mine); $('[data-bk=tab-visit]').textContent = L(T.visit);
    $('.bk-title').textContent = L(T.nav);
    if (!B.state.user || !api() || !api().bakeryState) {
      $('.bk-tabs').hidden = true;
      $('.bk-day').hidden = true;
      $('.bk-body').innerHTML = '<div class="bk-login">' + dessert('tart') + dessert('macaron') + dessert('cloud') + '<p>' + esc(L(T.login)) + '</p><button class="btn btn-buy" type="button" data-bk="login">' + esc(L(T.loginGo)) + '</button></div>';
      return;
    }
    view = 'mine'; visiting = null;
    if (B.appNeedsSetup) B.appNeedsSetup().then(function (need) { var bl = $('.bk-bell'); if (bl) { bl.hidden = !need; bl.title = B.t('hgaBell'); bl.innerHTML = '🔔 <span>' + esc(B.t('hgaBell')) + '</span>'; } });
    load().then(function () {
      if (opts && opts.friend) addFriend(opts.friend);
    });
    tick = setInterval(onTick, 1000);
  }
  function close() {
    clearInterval(tick); tick = 0;
    if (ov) { ov.remove(); ov = null; }
    document.body.classList.remove('gm-open');
  }
  function closeAll() { close(); if (window.Playground && B.state.page === 'play') window.Playground.start(); }
  function toast(html, cls) {
    var t = $('.bk-toast'); if (!t) return;
    t.innerHTML = html; t.className = 'bk-toast on ' + (cls || '');
    clearTimeout(t._t); t._t = setTimeout(function () { t.className = 'bk-toast'; }, 2600);
  }
  function fail() { toast(esc(L(T.err)), 'bad'); }

  function load() {
    return api().bakeryState().then(function (s) {
      if (!ov || !s || s.status !== 'ok') { if (ov) fail(); return; }
      st = s; off = Date.parse(s.now) - Date.now();
      $('.bk-title').textContent = L(T.nav);
      renderDay();
      if (view === 'mine') renderMine();
    }, fail);
  }
  function renderDay() { var d = st.day; $('.bk-day').textContent = L(T.today, { n: d.pts, cap: d.cap }); }
  function setTab(v) {
    view = v; visiting = null;
    ov.querySelectorAll('.bk-tabs button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-bk') === 'tab-' + v); });
  }

  /* ---------- 我的店 ---------- */
  /* ---------- 店面（实景）：招牌、小黑板、架子、墙上的烤箱、柜台后面的布兜兜 ---------- */
  var HAT = '<svg class="bk-hat" viewBox="0 0 40 30" aria-hidden="true"><path d="M8 22c-6-1-7-10 0-11 1-6 9-8 12-4 4-5 12-3 12 3 7 0 7 10 0 12z" fill="#fff" stroke="#1f2a48" stroke-width="2" stroke-linejoin="round"/><rect x="9" y="21" width="22" height="7" rx="2" fill="#fff" stroke="#1f2a48" stroke-width="2"/></svg>';
  var JARS = '<svg class="bk-jars" viewBox="0 0 120 40" aria-hidden="true"><g stroke="#1f2a48" stroke-width="2" stroke-linejoin="round">' +
    '<rect x="6" y="10" width="24" height="28" rx="6" fill="#fff8ec"/><rect x="9" y="5" width="18" height="7" rx="2" fill="#ff9db5"/><path d="M10 26h16" stroke="#e9b26b" stroke-width="5"/>' +
    '<rect x="40" y="14" width="22" height="24" rx="5" fill="#eaf4ff"/><rect x="43" y="9" width="16" height="7" rx="2" fill="#8fc3e8"/><g fill="#ff7aa2" stroke="none"><circle cx="47" cy="28" r="2"/><circle cx="54" cy="31" r="2"/><circle cx="51" cy="24" r="2"/><circle cx="56" cy="25" r="1.6" fill="#ffd84d"/><circle cx="46" cy="33" r="1.6" fill="#8fe3a8"/></g>' +
    '<path d="M74 38V20q0-6 6-6h10q6 0 6 6v18z" fill="#fff"/><rect x="77" y="8" width="16" height="7" rx="2" fill="#ffd84d"/><path d="M78 30h14" stroke="#f3e6cf" stroke-width="6"/>' +
    '<path d="M104 38l2-22h10l2 22z" fill="#ffe2ea"/><path d="M106 16l5-8 5 8" fill="#a8e0b0"/></g></svg>';
  function bakers(ids, guard) {
    var list = [];
    if (guard) list.push(guard);
    (ids || []).forEach(function (d) { if (list.length < 3 && list.indexOf(d) < 0) list.push(d); });
    return '<div class="bk-bakers">' + list.map(function (d, i) {
      return '<span class="bk-baker b' + i + '"' + (i ? '' : ' title="guard"') + '>' + (i === 0 ? HAT : '') + face(d, 'bk-bimg') + '</span>';
    }).join('') + '</div>';
  }
  function guardNote(g) {
    if (!g || !g.doll) return '<p class="bk-gnote none">' + esc(L(T.noGuard)) + '</p>';
    return '<p class="bk-gnote">' + esc(L(T.guard, { name: g.name || dollName(g.doll), p: g.chance })) + '</p>';
  }
  // 一个烤箱。mode：mine / visit；s = 这一格的数据（null = 空），lockText = 锁着
  function oven(i, s, mode, lockText, extra) {
    if (lockText) return '<div class="bk-ov locked"><div class="bk-ov-top"><i></i><i></i><span class="bk-lcd">--:--</span></div><div class="bk-ov-door"><div class="bk-glass"></div></div><div class="bk-cloth"><svg class="ico"><use href="#i-lock"/></svg><small>' + esc(lockText) + '</small></div></div>';
    if (!s) {
      if (mode !== 'mine') return '<div class="bk-ov off"><div class="bk-ov-top"><i></i><i></i><span class="bk-lcd">--:--</span></div><div class="bk-ov-door"><div class="bk-glass"></div><span class="bk-handle"></span></div></div>';
      return '<button class="bk-ov free" type="button" data-bk="pick" data-slot="' + i + '"><div class="bk-ov-top"><i></i><i></i><span class="bk-lcd">00:00</span></div>' +
        '<div class="bk-ov-door"><div class="bk-glass"><b>+</b></div><span class="bk-handle"></span></div><span class="bk-hint">' + esc(L(T.bake)) + '</span></button>';
    }
    var r = RECIPES[s.recipe] || {}, ready = s.ready != null ? s.ready : Date.parse(s.ready_at) <= now();
    var act = '', hint = '', dis = false;
    if (mode === 'mine') { if (ready) { act = 'collect'; hint = L(T.collect, { n: Math.round(s.value * (s.pieces - s.stolen) / s.pieces) }); } }
    else if (ready) { act = 'steal'; dis = extra && extra.npcDone || s.stole || s.stolen >= s.steal_max; hint = dis ? (extra && extra.npcDone ? L(T.npcDone) : s.stole ? L(T.stole) : L(T.emptyPlate)) : L(T.steal); }
    else { act = 'help'; dis = s.helped || s.helps >= 3; hint = dis ? (s.helped ? L(T.helped) : L(T.helpFull)) : L(T.help); }
    var tag = act ? 'button type="button" data-bk="' + act + '" data-slot="' + s.slot + '"' + (dis ? ' disabled' : '') : 'div';
    var crumbs = s.stolen ? '<span class="bk-note">' + esc(L(T.stolenN, { n: s.stolen })) + '</span>' : '';
    return '<' + tag + ' class="bk-ov ' + (ready ? 'ready' : 'baking') + (r.secret ? ' sec' : '') + (dis ? ' dis' : '') + '"' + (ready ? '' : ' data-ready="' + s.ready_at + '" data-start="' + (s.started_at || '') + '"') + '>' +
      (ready ? '<span class="bk-steam"><i></i><i></i><i></i></span>' : '') +
      '<div class="bk-ov-top"><i></i><i></i><span class="bk-lcd">' + (ready ? 'OK' : dur(Date.parse(s.ready_at) - now())) + '</span></div>' +
      '<div class="bk-ov-door"><div class="bk-glass">' + dessert(s.recipe) + '</div><span class="bk-handle"></span>' + face(r.doll, 'bk-chef') + '</div>' +
      '<span class="bk-rn">' + esc(recName(s.recipe)) + '</span>' + (s.helps ? '<span class="bk-sparkle">✦</span>' : '') + crumbs +
      (hint ? '<span class="bk-hint' + (ready && !dis ? ' go' : '') + '">' + esc(hint) + '</span>' : '') +
      '</' + (act ? 'button' : 'div') + '>';
  }
  function scene(o) {
    return '<div class="bk-scene' + (o.visit ? ' visiting' : '') + '">' +
      '<div class="bk-wall">' +
        '<div class="bk-plank"><i></i><i></i><b>' + esc(o.name) + '</b></div>' +
        (o.board ? '<div class="bk-chalk">' + o.board + '</div>' : '') +
        '<div class="bk-shelf">' + JARS + '</div>' +
        '<div class="bk-ovens2">' + o.ovens + '</div>' +
      '</div>' +
      '<div class="bk-front2">' + bakers(o.ids, o.guard && o.guard.doll) +
        '<div class="bk-counter"><div class="bk-ctop"></div><div class="bk-cfront">' + (o.counter || '') + '</div></div>' +
      '</div>' + guardNote(o.guard) + '</div>';
  }
  function renderMine() {
    setTab('mine');
    var slots = {}; st.slots.forEach(function (s) { slots[s.slot] = s; });
    var ovs = '';
    for (var i = 0; i < 4; i++) ovs += i >= st.ovens ? oven(i, null, 'mine', L(i === 2 ? T.lock5 : T.lockS)) : oven(i, slots[i] || null, 'mine');
    var unread = st.log.length;
    var counter = '<button class="bk-item bk-ticket" type="button" data-bk="logsheet">' + '<svg viewBox="0 0 30 34" aria-hidden="true"><path d="M4 2h22v28l-4-3-3 3-4-3-4 3-3-3-4 3z" fill="#fff" stroke="#1f2a48" stroke-width="2" stroke-linejoin="round"/><path d="M9 10h12M9 15h12M9 20h8" stroke="#1f2a48" stroke-width="1.6" stroke-linecap="round"/></svg>' +
      (unread ? '<b>' + unread + '</b>' : '') + '<small>' + esc(L(T.log)) + '</small></button>' +
      '<button class="bk-item bk-card2" type="button" data-bk="codesheet"><svg viewBox="0 0 40 28" aria-hidden="true"><rect x="2" y="3" width="36" height="22" rx="4" fill="#fff3c4" stroke="#1f2a48" stroke-width="2"/><circle cx="12" cy="13" r="4" fill="#ff9db5"/><path d="M20 11h12M20 16h9" stroke="#1f2a48" stroke-width="1.6" stroke-linecap="round"/></svg><small>' + esc(L(T.code)) + '</small></button>';
    $('.bk-body').innerHTML = scene({ name: L(T.title, { name: st.name }), ovens: ovs, ids: st.owned, guard: st.guard, counter: counter,
      board: '<small>' + esc(L(T.boardToday)) + '</small><b>' + st.day.pts + '<i>/' + st.day.cap + '</i></b>' }) +
      '<p class="bk-rules">' + esc(L(T.rules)) + '</p>';
    onTick();
  }
  function logSheet() {
    sheet('<h3>' + esc(L(T.log)) + '</h3>' + (st.log.length ? '<ul class="bk-log">' + st.log.map(function (l) {
      var k = l.kind === 'steal' ? T.lgSteal : l.kind === 'caught' ? T.lgCaught : T.lgHelp;
      return '<li class="' + l.kind + '">' + dessert(l.recipe) + '<span>' + esc(L(k, { who: l.who || '?', r: recName(l.recipe) })) + '</span></li>';
    }).join('') + '</ul>' : '<p class="bk-muted">' + esc(L(T.logEmpty)) + '</p>'));
  }
  function codeSheet() {
    sheet('<h3>' + esc(L(T.code)) + '</h3><div class="bk-coderow"><b>' + esc(st.code) + '</b><button class="btn mini" type="button" data-bk="share">' + esc(L(T.share)) + '</button></div>' +
      '<form class="bk-add"><input class="field" maxlength="12" placeholder="' + esc(L(T.addPh)) + '" autocomplete="off"><button class="btn btn-primary mini" type="submit">' + esc(L(T.add)) + '</button></form>');
  }
  function onTick() {
    if (!ov) return;
    var flip = false;
    ov.querySelectorAll('.bk-ov.baking[data-ready]').forEach(function (el) {
      var end = Date.parse(el.getAttribute('data-ready')), left = end - now();
      if (left <= 0) { flip = true; return; }
      var l = el.querySelector('.bk-lcd'); if (l) l.textContent = dur(left);
    });
    if (flip) { if (view === 'mine') renderMine(); else if (visiting) visit(visiting); }
  }
  function pick(slot) {
    var owned = {}; (st.owned || []).forEach(function (d) { owned[d] = 1; });
    var list = ORDER.map(function (id) {
      var r = RECIPES[id], ok = !r.doll || owned[r.doll];
      if (!ok && r.secret) return '<li class="bk-rec lock sec"><span class="bk-q">?</span><span class="bk-rt"><b>???</b><small>' + esc(L(T.needs, { name: '???' })) + '</small></span></li>';
      return '<li><button class="bk-rec' + (ok ? '' : ' lock') + (r.secret ? ' sec' : '') + '" type="button" ' + (ok ? 'data-bk="bake" data-slot="' + slot + '" data-r="' + id + '"' : 'disabled') + '>' +
        dessert(id) + '<span class="bk-rt"><b>' + esc(recName(id)) + '</b><small>' + (r.doll ? face(r.doll, 'bk-mini') + esc(dollName(r.doll)) + ' · ' : '') + mins(r.minutes) + ' · ' + esc(L(T.pieces, { n: r.pieces })) + '</small>' +
        (ok ? '' : '<small class="bk-need">' + esc(L(T.needs, { name: dollName(r.doll) })) + '</small>') + '</span><b class="bk-val">+' + r.value + '</b></button></li>';
    }).join('');
    sheet('<h3>' + esc(L(T.pick)) + '</h3><p class="bk-muted">' + esc(L(T.pickSub)) + '</p><ul class="bk-recs">' + list + '</ul>');
  }
  function sheet(html) {
    var sh = $('.bk-sheet');
    if (!sh) { sh = document.createElement('div'); sh.className = 'bk-sheet'; $('.bk-box').appendChild(sh); }
    sh.innerHTML = '<div class="bk-sheet-in"><button class="gm-x bk-sx" type="button" data-bk="unsheet">×</button>' + html + '</div>';
    requestAnimationFrame(function () { sh.classList.add('on'); });
  }
  function unsheet() { var sh = $('.bk-sheet'); if (sh) sh.remove(); }
  function bake(slot, r) {
    unsheet();
    api().bakeryBake(slot, r).then(function (x) {
      if (x && x.status === 'ok') { B.toast && 0; if (window.Playground) window.Playground.sfx('pop'); load(); }
      else fail();
    }, fail);
  }
  function collect(slot, btn) {
    btn.disabled = true;
    api().bakeryCollect(slot).then(function (x) {
      if (!x || x.status !== 'ok') { fail(); load(); return; }
      if (window.Playground) window.Playground.sfx('chime');
      var oven = btn.closest('.bk-ov'); if (oven) { oven.classList.add('pop'); burst(oven, x.recipe); }
      toast(dessert(x.recipe) + '<b>' + esc(L(T.gotN, { n: x.gained })) + '</b>' + (x.gained < x.full ? '<small>' + esc(L(T.capped)) + '</small>' : ''), 'good');
      if (x.points != null && B.setPoints) B.setPoints(x.points, x.gained);
      setTimeout(load, 500);
    }, fail);
  }
  function burst(el, rec) {
    for (var i = 0; i < 6; i++) {
      var p = document.createElement('i'); p.className = 'bk-crumb'; p.innerHTML = dessert(rec);
      p.style.setProperty('--dx', (Math.random() * 160 - 80) + 'px'); p.style.setProperty('--dy', (-40 - Math.random() * 90) + 'px'); p.style.animationDelay = (i * 40) + 'ms';
      el.appendChild(p); setTimeout(function (q) { return function () { q.remove(); }; }(p), 1200);
    }
  }

  /* ---------- 串门：一条街，一排小店面 ---------- */
  var AWN = ['#ff9db5', '#8fc3e8', '#ffd84d', '#a8e0b0', '#c9b6ff', '#ffb36b'];
  function hashOf(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
  function house(x, kind, done) {
    var c = AWN[hashOf(x.id) % AWN.length], deco = ORDER.slice(3)[hashOf(x.id + 'd') % (ORDER.length - 3)];
    var ready = kind === 'npc' ? (done ? 0 : 3) : x.ready, baking = kind === 'npc' ? 0 : x.baking;
    return '<button class="bk-house ' + kind + (ready ? ' hot' : '') + '" type="button" data-bk="go" data-id="' + esc(x.id) + '" style="--aw:' + c + '">' +
      (ready ? '<span class="bk-aroma"><i></i><i></i><i></i></span>' : '') +
      (baking ? '<span class="bk-smoke"><i></i><i></i></span>' : '') +
      '<span class="bk-roof"></span><span class="bk-awn"></span>' +
      '<span class="bk-hsign">' + (kind === 'friend' ? '♥ ' : '') + esc(x.name) + '</span>' +
      '<span class="bk-hwin">' + (ready ? dessert(deco) : '') + '</span><span class="bk-hdoor"></span>' +
      '<span class="bk-hbadge">' + (ready ? '<i class="r">' + esc(L(T.canSteal, { n: ready })) + '</i>' : '') + (baking ? '<i class="h">' + esc(L(T.canHelp, { n: baking })) + '</i>' : '') +
      (kind === 'npc' && done ? '<i>' + esc(L(T.npcDone)) + '</i>' : '') + '</span></button>';
  }
  function street(title, items, empty) {
    return '<section class="bk-st"><h4>' + esc(title) + '</h4>' + (items ? '<div class="bk-row">' + items + '</div><div class="bk-walk"></div>' : '<p class="bk-muted bk-stempty">' + esc(empty) + '</p>') + '</section>';
  }
  function renderNeigh() {
    setTab('visit');
    $('.bk-body').innerHTML = '<p class="gm-loading">…</p>';
    api().bakeryNeighbors().then(function (n) {
      if (!ov || !n || n.status !== 'ok') { fail(); return; }
      neigh = n;
      var NPCN = { 'npc:lulu': 'Lulu', 'npc:xiaoman': '小满', 'npc:theo': 'Théo' };
      var fr = n.list.filter(function (x) { return x.kind === 'friend'; }), rn = n.list.filter(function (x) { return x.kind !== 'friend'; });
      $('.bk-body').innerHTML = '<div class="bk-town">' +
        street(L(T.friends), fr.map(function (x) { return house(x, 'friend'); }).join(''), L(T.noFriends)) +
        street(L(T.neighbours), rn.map(function (x) { return house(x, 'random'); }).join(''), L(T.noNeigh)) +
        street(L(T.shops), n.npcs.map(function (id) { return house({ id: id, name: NPCN[id] || id }, 'npc', (n.npc_done || []).indexOf(id) > -1); }).join('')) +
        '</div><p class="bk-rules">' + esc(L(T.rules)) + '</p>';
    }, fail);
  }
  function visit(id) {
    visiting = id;
    api().bakeryVisit(id).then(function (v) {
      if (!ov || !v || v.status !== 'ok') { fail(); return; }
      if (v.now) off = Date.parse(v.now) - Date.now();
      var by = {}; v.slots.forEach(function (s) { by[s.slot] = s; });
      var n = Math.max(2, v.slots.length ? Math.max.apply(null, v.slots.map(function (s) { return s.slot; })) + 1 : 2), ovs = '';
      for (var i = 0; i < Math.min(4, Math.max(n, 2)); i++) ovs += oven(i, by[i] || null, 'visit', null, { npcDone: v.npc && v.done });
      $('.bk-body').innerHTML = '<button class="link-btn bk-back" type="button" data-bk="tab-visit">' + esc(L(T.back)) + '</button>' +
        scene({ name: L(T.title, { name: v.name }), ovens: ovs, ids: [], guard: v.guard, visit: true,
          board: '<small>' + esc(L(T.boardYou)) + '</small><b>' + (st ? st.day.steals : 0) + '<i>/12</i></b>' });
    }, fail);
  }
  function steal(slot, btn) {
    btn.disabled = true;
    api().bakerySteal(visiting, slot).then(function (x) {
      if (!x) { fail(); return; }
      if (x.status === 'ok') {
        if (window.Playground) window.Playground.sfx('nom');
        var oven = btn.closest('.bk-ov'); if (oven) burst(oven, x.recipe);
        toast(dessert(x.recipe) + '<b>' + esc(L(T.yum, { n: x.gained })) + '</b>' + (x.gained === 0 ? '<small>' + esc(L(T.capped)) + '</small>' : ''), 'good');
      } else if (x.status === 'caught') {
        if (window.Playground) window.Playground.sfx('squeak');
        if (navigator.vibrate) try { navigator.vibrate([40, 40, 40]); } catch (e) { /* ignore */ }
        var g = x.guard || {};
        caughtScene(g.doll, g.name || dollName(g.doll));
      } else if (x.status === 'tired') toast(esc(L(T.tiredSteal)), 'bad');
      setTimeout(function () { visit(visiting); refreshDay(); }, 700);
    }, fail);
  }
  function help(slot, btn) {
    btn.disabled = true;
    api().bakeryHelp(visiting, slot).then(function (x) {
      if (!x) { fail(); return; }
      if (x.status === 'ok') {
        if (window.Playground) window.Playground.sfx('chime');
        var oven = btn.closest('.bk-ov'); if (oven) sugar(oven);
        toast('<b>' + esc(L(T.thanks, { n: x.gained })) + '</b>', 'good');
      } else if (x.status === 'tired') toast(esc(L(T.tiredHelp)), 'bad');
      setTimeout(function () { visit(visiting); refreshDay(); }, 900);
    }, fail);
  }
  function sugar(el) {
    for (var i = 0; i < 18; i++) {
      var p = document.createElement('i'); p.className = 'bk-sugar';
      p.style.left = (10 + Math.random() * 80) + '%'; p.style.animationDelay = (Math.random() * .4) + 's';
      el.appendChild(p); setTimeout(function (q) { return function () { q.remove(); }; }(p), 1400);
    }
  }
  function caughtScene(doll, name) {
    var c = document.createElement('div'); c.className = 'bk-caught';
    c.innerHTML = '<div>' + (doll ? face(doll, 'bk-cface') : '') + '<b>' + esc(L(T.caught, { name: name || '?' })) + '</b><small>' + esc(L(T.caughtSub)) + '</small></div>';
    $('.bk-box').appendChild(c);
    setTimeout(function () { c.classList.add('out'); setTimeout(function () { c.remove(); }, 400); }, 1800);
  }
  function refreshDay() { api().bakeryState().then(function (s) { if (ov && s && s.status === 'ok') { st = s; renderDay(); } }); }

  /* ---------- 好友 ---------- */
  function addFriend(code) {
    api().bakeryAddFriend(code).then(function (x) {
      if (!x) return fail();
      if (x.status === 'ok') { toast('<b>' + esc(L(T.added, { name: x.name })) + '</b>', 'good'); var inp = ov && ov.querySelector('.bk-add input'); if (inp) inp.value = ''; }
      else toast(esc(L(x.status === 'self' ? T.selfCode : T.notFound)), 'bad');
    }, fail);
  }
  function share() {
    var url = (B.siteBase ? B.siteBase() : location.origin + '/') + '#bakery=' + st.code, text = L(T.shareText, { code: st.code });
    if (navigator.share) { navigator.share({ text: text, url: url }).catch(function () { /* 取消了 */ }); return; }
    (navigator.clipboard ? navigator.clipboard.writeText(text + ' ' + url) : Promise.reject()).then(function () { toast(esc(L(T.copied)), 'good'); }, function () { window.prompt('', text + ' ' + url); });
  }

  function onClick(e) {
    if (e.target === ov) { closeAll(); return; }
    var b = e.target.closest('[data-bk]'); if (!b) return;
    var k = b.getAttribute('data-bk'), slot = Number(b.getAttribute('data-slot'));
    if (k === 'close') closeAll();
    else if (k === 'login') { close(); if (B.openCollection) B.openCollection(); }
    else if (k === 'tab-mine') { unsheet(); renderMine(); load(); }
    else if (k === 'tab-visit') { unsheet(); renderNeigh(); }
    else if (k === 'pick') pick(slot);
    else if (k === 'unsheet') unsheet();
    else if (k === 'bake') bake(slot, b.getAttribute('data-r'));
    else if (k === 'collect') collect(slot, b);
    else if (k === 'go') visit(b.getAttribute('data-id'));
    else if (k === 'steal') steal(slot, b);
    else if (k === 'help') help(slot, b);
    else if (k === 'share') share();
    else if (k === 'bell') { if (B.appGuide) B.appGuide(); }
    else if (k === 'logsheet') logSheet();
    else if (k === 'codesheet') codeSheet();
  }
  function onSubmit(e) {
    if (!e.target.closest('.bk-add')) return;
    e.preventDefault();
    var v = e.target.querySelector('input').value.trim(); if (v) addFriend(v);
  }

  window.Bakery = { open: open, close: close, RECIPES: RECIPES, L: T, dessert: dessert };
  // 首页卡片上的甜点小图
  var art = document.getElementById('hg-bk-art'); if (art) art.innerHTML = ['tart', 'macaron', 'cloud', 'roll'].map(dessert).join('');
})();
