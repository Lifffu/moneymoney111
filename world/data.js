/* 布兜兜世界：数据（文字、布兜兜和技能、噩梦团子、地区、关卡）
 * 技能的 cast(u, C) 里的 C 是 combat.js 给的战斗接口；开放世界和闯关用的是同一套 */
(function () {
  var BW = window.BW = window.BW || {};

  // ---------- 文字 ----------
  BW.T = {
    zh: {
      title: '布兜兜世界', explore: '探索', stage: '闯关', gacha: '抽卡', bag: '仓库', team: '队伍', back: '返回', start: '出发！', close: '关闭',
      stars: '星星', starUp: '升星！', copies: '{n}/3 只', maxStar: '已满星', tapStar: '集齐 3 只同星级，自动升一星',
      lv: '第 {n} 关', boss: 'Boss', bossBig: '大 Boss', soon: '即将开放', levels: '{n} 关', locked: '先通关前一关',
      win: '过关啦！', lose: '被噩梦团子赶跑了…', retry: '再试一次', next: '下一关', toMap: '回地图', gotStars: '获得 {n} 颗星星',
      wave: '第 {a}/{b} 波', pickTeam: '选 4 只上场', teamFull: '最多 4 只',
      draw1: '抽 1 次', draw10: '抽 10 次', cost: '{n} 星星', notEnough: '星星不够，去探索或闯关赚一点吧', newOne: '新伙伴！', dup: '+1 只',
      interact: '查看', open: '打开', pick: '采摘', talk: '对话', chest: '宝箱', chestBig: '梦境宝箱', waypoint: '传送石', wpOn: '传送石亮了：倒下会回到这里',
      questHead: '委托', q1: '草莓的委托：赶走森林营地的噩梦团子 ({a}/{b})', q1done: '委托完成！回去找草莓吧', q1end: '谢谢你们！这些星星送给你们～',
      npc1: '森林营地被噩梦团子占了，帮帮我们好吗？', npc1b: '森林里有一条被荆棘挡住的小路，用火也许能烧开。', puzzle: '三盏灯笼都点亮了！',
      lantern: '用火点亮灯笼', bramble: '荆棘：用火烧掉', ice: '湖心小岛：把水冻住就能走过去', allDown: '大家都累倒了，回传送石休息一下',
      keys: 'WASD 移动 · 左键/J 普攻 · E/R/Q 技能 · 1-4 换人 · Shift 跑 · 空格 闪避 · F 互动',
      region_forest: '枫叶森林', region_snow: '极光雪原', region_sakura: '樱花岛', region_bamboo: '熊猫竹林', region_desert: '金字塔沙漠',
      region_coral: '珊瑚海岛', region_rain: '雨林秘境', region_windmill: '风车花田', region_savanna: '草原大地', region_glacier: '冰川极地',
      weak: '克制', resist: '抵抗', dodge: '闪避', frozen: '冻住了', stun: '晕', fear: '怕', guard: '格挡',
      lang: '语言', hint_switch: '点这里在「探索」和「闯关」之间切换', mana: '能量', elem_fire: '火', elem_ice: '冰', elem_leaf: '草', elem_earth: '岩', elem_sound: '音', elem_water: '水'
    },
    en: {
      title: 'Budoudou World', explore: 'Explore', stage: 'Adventure', gacha: 'Summon', bag: 'Storage', team: 'Team', back: 'Back', start: 'Go!', close: 'Close',
      stars: 'Stars', starUp: 'Star up!', copies: '{n}/3', maxStar: 'Max stars', tapStar: 'Collect 3 of the same star level to star up',
      lv: 'Stage {n}', boss: 'Boss', bossBig: 'Big boss', soon: 'Coming soon', levels: '{n} stages', locked: 'Clear the previous stage first',
      win: 'Stage clear!', lose: 'The nightmare blobs won this time…', retry: 'Retry', next: 'Next', toMap: 'Map', gotStars: '+{n} stars',
      wave: 'Wave {a}/{b}', pickTeam: 'Pick 4 plushies', teamFull: '4 at most',
      draw1: 'Summon ×1', draw10: 'Summon ×10', cost: '{n} stars', notEnough: 'Not enough stars. Explore or clear stages to earn more', newOne: 'New friend!', dup: '+1 copy',
      interact: 'Look', open: 'Open', pick: 'Pick', talk: 'Talk', chest: 'Chest', chestBig: 'Dream chest', waypoint: 'Waystone', wpOn: 'Waystone lit: you will rest here if everyone falls',
      questHead: 'Request', q1: 'Strawberry asks: clear the forest camp ({a}/{b})', q1done: 'Done! Go back to Strawberry', q1end: 'Thank you! These stars are for you~',
      npc1: 'Nightmare blobs took over the forest camp. Can you help us?', npc1b: 'A forest path is blocked by brambles. Fire might clear it.', puzzle: 'All three lanterns are lit!',
      lantern: 'Light the lantern with fire', bramble: 'Brambles: burn them', ice: 'Lake island: freeze the water to walk over', allDown: 'Everyone is worn out. Resting at the waystone',
      keys: 'WASD move · Click/J attack · E/R/Q skills · 1-4 switch · Shift run · Space dodge · F interact',
      region_forest: 'Maple Forest', region_snow: 'Aurora Snowfield', region_sakura: 'Sakura Isle', region_bamboo: 'Panda Bamboo Grove', region_desert: 'Pyramid Desert',
      region_coral: 'Coral Islands', region_rain: 'Rainforest Hideaway', region_windmill: 'Windmill Fields', region_savanna: 'Savanna Plains', region_glacier: 'Glacier Pole',
      weak: 'Weak!', resist: 'Resist', dodge: 'Dodge', frozen: 'Frozen', stun: 'Dizzy', fear: 'Scared', guard: 'Block',
      lang: 'Language', hint_switch: 'Switch between Explore and Adventure here', mana: 'Energy', elem_fire: 'Fire', elem_ice: 'Ice', elem_leaf: 'Leaf', elem_earth: 'Rock', elem_sound: 'Sound', elem_water: 'Water'
    },
    fr: {
      title: 'Monde Budoudou', explore: 'Explorer', stage: 'Aventure', gacha: 'Invocation', bag: 'Réserve', team: 'Équipe', back: 'Retour', start: 'Go !', close: 'Fermer',
      stars: 'Étoiles', starUp: 'Étoile + !', copies: '{n}/3', maxStar: 'Étoiles max', tapStar: '3 du même rang d\'étoiles = une étoile de plus',
      lv: 'Niveau {n}', boss: 'Boss', bossBig: 'Grand boss', soon: 'Bientôt', levels: '{n} niveaux', locked: 'Termine d\'abord le niveau précédent',
      win: 'Niveau réussi !', lose: 'Les boules de cauchemar ont gagné…', retry: 'Rejouer', next: 'Suivant', toMap: 'Carte', gotStars: '+{n} étoiles',
      wave: 'Vague {a}/{b}', pickTeam: 'Choisis 4 peluches', teamFull: '4 au maximum',
      draw1: 'Invoquer ×1', draw10: 'Invoquer ×10', cost: '{n} étoiles', notEnough: 'Pas assez d\'étoiles. Explore ou joue des niveaux', newOne: 'Nouvel ami !', dup: '+1 copie',
      interact: 'Voir', open: 'Ouvrir', pick: 'Cueillir', talk: 'Parler', chest: 'Coffre', chestBig: 'Coffre des rêves', waypoint: 'Pierre de passage', wpOn: 'Pierre activée : tu te reposeras ici',
      questHead: 'Demande', q1: 'Fraise demande : libère le camp de la forêt ({a}/{b})', q1done: 'C\'est fait ! Retourne voir Fraise', q1end: 'Merci ! Voici des étoiles pour vous~',
      npc1: 'Les boules de cauchemar ont pris le camp de la forêt. Tu nous aides ?', npc1b: 'Un sentier de la forêt est bloqué par des ronces. Le feu pourrait les brûler.', puzzle: 'Les trois lanternes sont allumées !',
      lantern: 'Allume la lanterne avec du feu', bramble: 'Ronces : brûle-les', ice: 'Île du lac : gèle l\'eau pour traverser', allDown: 'Tout le monde est épuisé. Repos à la pierre',
      keys: 'ZQSD bouger · Clic/J attaque · E/R/Q compétences · 1-4 changer · Maj courir · Espace esquive · F interagir',
      region_forest: 'Forêt d\'érables', region_snow: 'Plaine aurore', region_sakura: 'Île des cerisiers', region_bamboo: 'Bambouseraie', region_desert: 'Désert des pyramides',
      region_coral: 'Îles de corail', region_rain: 'Forêt tropicale', region_windmill: 'Champs de moulins', region_savanna: 'Savane', region_glacier: 'Pôle glacé',
      weak: 'Efficace !', resist: 'Résiste', dodge: 'Esquive', frozen: 'Gelé', stun: 'Étourdi', fear: 'Effrayé', guard: 'Bloque',
      lang: 'Langue', hint_switch: 'Passe d\'Explorer à Aventure ici', mana: 'Énergie', elem_fire: 'Feu', elem_ice: 'Glace', elem_leaf: 'Feuille', elem_earth: 'Roche', elem_sound: 'Son', elem_water: 'Eau'
    }
  };

  // ---------- 元素克制：噩梦团子按地区有不同属性 ----------
  BW.WEAK = { leaf: ['fire'], ice: ['fire', 'earth'], sound: [] };
  BW.RESIST = { leaf: ['water', 'leaf'], ice: ['ice', 'water'] };
  BW.ELEM_COLOR = { fire: '#ff7a3a', ice: '#7fd0ff', leaf: '#6cc04a', earth: '#c08a4a', sound: '#ffd24a', water: '#4aa8ff', none: '#ffffff' };

  // ---------- 布兜兜：每只一套普攻 + 3 个技能（能量消耗不同）----------
  // 星级加成：伤害 ×(1 + 0.45×(星-1))；特效 ×(1 + 0.3×(星-1))；3 星起技能多出一截（见每个技能里的 star 判断）
  BW.starMul = function (s) { return 1 + 0.45 * ((s || 1) - 1); };
  BW.fxMul = function (s) { return 1 + 0.3 * ((s || 1) - 1); };

  var N = function (zh, en, fr) { return { zh: zh, en: en, fr: fr }; };

  BW.PLUSH = {
    teddy: {
      role: 'tank', el: 'earth', hp: 1150, atk: 52, arm: 40, spd: 150, range: 70, rate: 1.0, size: 96, tint: '#c99a6a',
      basic: { anim: 'swipe', name: N('熊掌拍', 'Bear Pat', 'Tape d\'ours') },
      skills: [
        { id: 'shield', cost: 30, anim: 'raise', name: N('举锅盖', 'Pot-Lid Shield', 'Couvercle bouclier'),
          desc: N('举起锅盖 3 秒，受到的伤害减少 70%，附近的团子只会打它', 'Raises a pot lid for 3s: takes 70% less damage and taunts nearby blobs', 'Lève un couvercle 3 s : -70 % de dégâts et attire les boules'),
          cast: function (u, C) { var d = 3 + (u.star - 1) * 0.6; u.st.guard = d; u.prop = { k: 'lid', t: d }; C.foesIn(u.x, u.y, 260 * C.fx(u), u.side).forEach(function (f) { f.st.taunt = { t: d, src: u }; }); C.ring(u.x, u.y, 90, '#ffe08a', 0.5, u); if (u.star >= 3) C.shieldAll(u, 0.12, d); } },
        { id: 'grab', cost: 60, anim: 'grab', name: N('熊抱过肩摔', 'Bear-Hug Toss', 'Câlin-projection'),
          desc: N('抱住最近的团子转一圈摔出去：大伤害 + 晕 1.5 秒，落地砸到旁边的', 'Hugs the nearest blob, spins and slams it: big damage, 1.5s stun, splash', 'Attrape la boule la plus proche et la projette : gros dégâts, étourdit 1,5 s'),
          cast: function (u, C) { var t = C.target(u, 320); if (!t) return; C.dashTo(u, t.x - u.face * 40, t.y, 900); C.after(0.45, function () { if (t.dead) return; C.hit(u, t, 2.6, { el: 'earth', stun: 1.5 }); t.z = 0; C.ring(t.x, t.y, 70, '#c08a4a', 0.4, u); C.dust(t.x, t.y, 12, u); C.foesIn(t.x, t.y, 95 * C.fx(u), u.side).forEach(function (f) { if (f !== t) C.hit(u, f, 1.0, { el: 'earth', kb: 80 }); }); C.shake(6); }); } },
        { id: 'quake', cost: 100, anim: 'slam', name: N('冬眠震地', 'Hibernate Quake', 'Séisme d\'hiver'),
          desc: N('跳得老高，肚子砸地：三圈震波击飞团子，附近队友得到护盾', 'Leaps high and belly-flops: three shockwaves knock blobs back, allies get shields', 'Saute et retombe sur le ventre : trois ondes repoussent les boules, boucliers pour l\'équipe'),
          cast: function (u, C) { C.after(0.62, function () { C.shake(12); C.shieldAll(u, 0.22, 5); [0, 0.22, 0.44].forEach(function (d, i) { C.after(d, function () { var R = (110 + i * 80) * C.fx(u); C.ring(u.x, u.y, R, '#e0a060', 0.45, u, 10); C.dust(u.x, u.y, 10 + i * 6, u); C.foesIn(u.x, u.y, R, u.side).forEach(function (f) { if (!f._q || f._q < i + 1) { f._q = i + 1; C.hit(u, f, 1.25, { el: 'earth', kb: 140 }); } }); }); }); C.after(0.7, function () { C.foesIn(u.x, u.y, 999, u.side).forEach(function (f) { f._q = 0; }); }); }); } }
      ]
    },
    penguin: {
      role: 'ranged', el: 'ice', hp: 720, atk: 60, arm: 15, spd: 160, range: 340, rate: 0.9, size: 88, tint: '#3a3a4a',
      basic: { anim: 'throw', proj: 'snowball', name: N('小雪球', 'Snowball', 'Boule de neige') },
      skills: [
        { id: 'slide', cost: 25, anim: 'belly', name: N('肚皮滑行', 'Belly Slide', 'Glissade'),
          desc: N('趴下往前滑一大段，撞开路上的团子，留下一条会减速的冰道', 'Slides forward on its belly, bumping blobs aside and leaving a slowing ice trail', 'Glisse sur le ventre, bouscule les boules et laisse une piste de glace'),
          cast: function (u, C) { var a = C.aim(u, 300); C.slide(u, a.dx, a.dy, 280 * C.fx(u), 0.38, function (f) { C.hit(u, f, 1.2, { el: 'ice', kb: 90, slow: [0.4, 2] }); }); C.trail(u, 'ice', 3 + u.star); } },
        { id: 'icicle', cost: 55, anim: 'throw', name: N('冰锥三连', 'Icicle Fan', 'Éventail de glace'),
          desc: N('扇形扔出 3 根冰锥（3 星 5 根），每根能穿过一只团子', 'Throws 3 icicles in a fan (5 at 3 stars), each pierces one blob', 'Lance 3 stalactites en éventail (5 à 3 étoiles), chacune transperce une boule'),
          cast: function (u, C) { var a = C.aim(u, 400), n = u.star >= 3 ? 5 : 3; for (var i = 0; i < n; i++) { var ang = Math.atan2(a.dy, a.dx) + (i - (n - 1) / 2) * 0.22; C.shoot(u, { type: 'icicle', ang: ang, speed: 640, mult: 1.4, el: 'ice', pierce: 1, slow: [0.3, 1.5], size: C.fx(u) }); } } },
        { id: 'bigball', cost: 100, anim: 'flip', name: N('天降大雪球', 'Giant Snowball', 'Boule géante'),
          desc: N('后空翻，叫来一颗巨大雪球砸下：范围大伤害并冻住 2 秒；能把水面冻成冰', 'Backflips and calls down a giant snowball: big area damage, freezes 2s, freezes water', 'Salto arrière, une boule géante tombe : gros dégâts, gèle 2 s, gèle l\'eau'),
          cast: function (u, C) { var p = C.aimPoint(u, 420, 260), R = 130 * C.fx(u); C.warn(p.x, p.y, R, 0.7, '#9fdcff'); C.drop(u, p.x, p.y, 'giantSnow', 0.7, C.fx(u), function () { C.shake(10); C.snowBurst(p.x, p.y, R, u); C.foesIn(p.x, p.y, R, u.side).forEach(function (f) { C.hit(u, f, 3.0, { el: 'ice', freeze: 2 + (u.star - 1) * 0.5 }); }); C.freezeWater(p.x, p.y, R * 1.3, 14); }); } }
      ]
    },
    fox: {
      role: 'assassin', el: 'fire', hp: 820, atk: 68, arm: 20, spd: 195, range: 75, rate: 0.7, size: 90, tint: '#ff8a3a',
      basic: { anim: 'tail', name: N('尾巴扫', 'Tail Swish', 'Coup de queue'), hits: 2 },
      skills: [
        { id: 'foxfire', cost: 30, anim: 'throw', name: N('狐火', 'Fox Fire', 'Feu follet'),
          desc: N('甩出一团狐火，在团子之间弹 3 次（3 星 5 次）并点燃它们；能点灯笼、烧荆棘', 'A fox fire bounces between 3 blobs (5 at 3 stars) and burns them; lights lanterns, burns brambles', 'Un feu follet rebondit sur 3 boules (5 à 3 étoiles) et les brûle ; allume les lanternes'),
          cast: function (u, C) { var a = C.aim(u, 380); C.shoot(u, { type: 'foxfire', ang: Math.atan2(a.dy, a.dx), speed: 560, mult: 1.3, el: 'fire', burn: [3, 0.25], bounce: u.star >= 3 ? 5 : 3, size: C.fx(u), lights: true }); } },
        { id: 'blink', cost: 50, anim: 'dash', name: N('残影闪', 'Afterimage Dash', 'Ruée fantôme'),
          desc: N('一闪穿过团子群（闪的时候不会受伤），留下两道残影再砍一次', 'Dashes through blobs (untouchable meanwhile), two afterimages slash again', 'Traverse les boules (intouchable), deux images rémanentes frappent encore'),
          cast: function (u, C) { var a = C.aim(u, 320); u.st.invuln = 0.45; var sx = u.x, sy = u.y; C.slide(u, a.dx, a.dy, 300 * C.fx(u), 0.22, function (f) { C.hit(u, f, 1.6, { el: 'fire' }); }); C.ghosts(u, sx, sy, 3); [0.25, 0.45].forEach(function (d) { C.after(d, function () { C.slash(u, u.x - a.dx * 150, u.y - a.dy * 150, 120 * C.fx(u)); C.foesIn(u.x - a.dx * 150, u.y - a.dy * 150, 120 * C.fx(u), u.side).forEach(function (f) { C.hit(u, f, 0.8, { el: 'fire' }); }); }); }); } },
        { id: 'tornado', cost: 100, anim: 'spin', name: N('火狐旋风', 'Fire Fox Whirl', 'Tourbillon de feu'),
          desc: N('转成一团火旋风 3 秒，把附近的团子吸过来一直烧', 'Becomes a fire whirlwind for 3s, pulling nearby blobs in and burning them', 'Devient un tourbillon de feu 3 s qui aspire et brûle les boules'),
          cast: function (u, C) { var d = 3 + (u.star - 1) * 0.5; u.anim = { n: 'spin', t: 0, d: d }; C.zone({ follow: u, r: 150 * C.fx(u), dur: d, tick: 0.3, type: 'firewhirl', side: u.side, owner: u, onTick: function (z) { C.foesIn(z.x, z.y, z.r, u.side).forEach(function (f) { C.hit(u, f, 0.5, { el: 'fire', silent: true }); C.pull(f, z.x, z.y, 40); }); } }); } }
      ]
    },
    duck: {
      role: 'support', el: 'water', hp: 760, atk: 40, arm: 15, spd: 160, range: 300, rate: 1.0, size: 84, tint: '#ffd84a',
      basic: { anim: 'quack', proj: 'soundring', name: N('嘎嘎音波', 'Quack Wave', 'Onde coin-coin') },
      skills: [
        { id: 'bubble', cost: 30, anim: 'sing', name: N('泡泡护盾', 'Bubble Shield', 'Bulle bouclier'),
          desc: N('给血最少的队友套一个大泡泡护盾并回一点血（3 星给两只）', 'Wraps the most hurt ally in a bubble shield and heals a little (two allies at 3 stars)', 'Une bulle protège l\'allié le plus blessé et le soigne un peu (deux à 3 étoiles)'),
          cast: function (u, C) { C.lowestAllies(u, u.star >= 3 ? 2 : 1).forEach(function (a) { C.shield(a, a.maxHp * 0.3 * C.fx(u), 6); C.heal(u, a, a.maxHp * 0.1); C.bubbles(a.x, a.y, 10, u); }); } },
        { id: 'raincloud', cost: 60, anim: 'raise', name: N('彩虹雨云', 'Rainbow Cloud', 'Nuage arc-en-ciel'),
          desc: N('叫来一朵雨云下 5 秒彩虹雨：队友持续回血，团子被淋湿变慢', 'Calls a rain cloud for 5s: heals allies over time, slows soaked blobs', 'Un nuage de pluie 5 s : soigne l\'équipe et ralentit les boules'),
          cast: function (u, C) { var c = C.allyCenter(u); C.zone({ x: c.x, y: c.y, r: 170 * C.fx(u), dur: 5, tick: 0.5, type: 'rain', side: u.side, owner: u, onTick: function (z) { C.alliesIn(z.x, z.y, z.r, u.side).forEach(function (a) { C.heal(u, a, a.maxHp * 0.04, true); }); C.foesIn(z.x, z.y, z.r, u.side).forEach(function (f) { C.slow(f, 0.3, 0.6); }); } }); } },
        { id: 'chorus', cost: 100, anim: 'bark', name: N('嘎嘎大合唱', 'Quack Chorus', 'Grand coin-coin'),
          desc: N('全力大叫：全队回 35% 血、攻速 +40%，身边的团子被吓晕', 'A huge QUACK: heals the team 35%, +40% attack speed, stuns nearby blobs', 'Un énorme COIN : soigne 35 %, +40 % de vitesse d\'attaque, étourdit les boules proches'),
          cast: function (u, C) { C.comic(u.x, u.y - 120, 'QUACK!', C.fx(u)); C.ring(u.x, u.y, 260 * C.fx(u), '#ffe14a', 0.6, u, 14); C.alliesIn(u.x, u.y, 99999, u.side).forEach(function (a) { C.heal(u, a, a.maxHp * 0.35); a.st.haste = { t: 6, v: 0.4 }; C.notes(a.x, a.y, 4, u); }); C.foesIn(u.x, u.y, 260 * C.fx(u), u.side).forEach(function (f) { f.st.stun = Math.max(f.st.stun || 0, 1.2); }); } }
      ]
    },
    panda: {
      role: 'bruiser', el: 'earth', hp: 1050, atk: 64, arm: 30, spd: 140, range: 95, rate: 1.1, size: 98, tint: '#2a2a2a',
      basic: { anim: 'poke', name: N('竹棍戳', 'Bamboo Poke', 'Coup de bambou'), prop: 'bamboo' },
      skills: [
        { id: 'shoots', cost: 35, anim: 'stomp', name: N('竹笋弹射', 'Bamboo Spring', 'Pousses-ressorts'),
          desc: N('跺一脚，一排竹笋从地下弹出来，把团子顶飞', 'Stomps: a row of bamboo shoots springs up, launching blobs', 'Tape du pied : une rangée de bambous jaillit et projette les boules'),
          cast: function (u, C) { var a = C.aim(u, 300), n = u.star >= 3 ? 5 : 3; for (var i = 0; i < n; i++) (function (i) { C.after(0.1 + i * 0.12, function () { var x = u.x + a.dx * (70 + i * 80), y = u.y + a.dy * (70 + i * 80); C.spawnFx('bamboo', x, y, { s: C.fx(u) }); C.foesIn(x, y, 60 * C.fx(u), u.side).forEach(function (f) { C.hit(u, f, 1.2, { el: 'earth', stun: 0.6, up: 60 }); }); }); })(i); } },
        { id: 'roll', cost: 65, anim: 'curl', name: N('滚滚', 'Roly-Poly', 'Roulade'),
          desc: N('缩成一个球往前滚，撞飞一路的团子', 'Curls into a ball and rolls forward, bowling blobs over', 'Se met en boule et roule, renversant les boules'),
          cast: function (u, C) { var a = C.aim(u, 400); u.anim = { n: 'curl', t: 0, d: 0.85 }; C.slide(u, a.dx, a.dy, 440 * C.fx(u), 0.85, function (f) { C.hit(u, f, 2.0, { el: 'earth', kb: 160, side: true }); C.dust(f.x, f.y, 6, u); }); } },
        { id: 'grove', cost: 100, anim: 'flip', name: N('竹林阵', 'Bamboo Ring', 'Cercle de bambous'),
          desc: N('竹子围成一圈，圈里的团子动不了；芝麻在圈里跳来跳去一个个敲', 'Bamboo rings an area, rooting blobs inside; Sesame hops between them bonking each', 'Des bambous encerclent la zone et immobilisent les boules ; Sésame saute de l\'une à l\'autre'),
          cast: function (u, C) { var p = C.aimPoint(u, 380, 200), R = 200 * C.fx(u); C.zone({ x: p.x, y: p.y, r: R, dur: 4, tick: 0.25, type: 'grove', side: u.side, owner: u, onTick: function (z) { C.foesIn(z.x, z.y, z.r, u.side).forEach(function (f) { f.st.root = 0.3; }); } }); var list = C.foesIn(p.x, p.y, R, u.side).slice(0, u.star >= 3 ? 8 : 5); list.forEach(function (f, i) { C.after(0.35 + i * 0.32, function () { if (f.dead) return; C.hop(u, f.x - 30, f.y, 0.25); C.after(0.24, function () { C.hit(u, f, 1.4, { el: 'earth', stun: 0.4 }); C.ring(f.x, f.y, 50, '#6cc04a', 0.3, u); }); }); }); } }
      ]
    },
    dog: {
      role: 'ranged', el: 'sound', hp: 740, atk: 58, arm: 15, spd: 175, range: 320, rate: 0.8, size: 86, tint: '#ffffff',
      basic: { anim: 'throw', proj: 'frisbee', name: N('飞盘', 'Frisbee', 'Frisbee') },
      skills: [
        { id: 'bark', cost: 30, anim: 'bark', name: N('汪汪警告', 'Warning Woof', 'Ouaf d\'alerte'),
          desc: N('朝前面大叫一声，团子吓得转身逃跑 1.5 秒', 'A loud bark sends blobs in front running away for 1.5s', 'Un aboiement fait fuir les boules devant 1,5 s'),
          cast: function (u, C) { var a = C.aim(u, 260); C.comic(u.x + a.dx * 60, u.y - 90, 'WOOF!', C.fx(u)); C.cone(u, a, 260 * C.fx(u), 1.1, '#ffe9a8'); C.foesInCone(u, a, 260 * C.fx(u), 1.1).forEach(function (f) { C.hit(u, f, 0.8, { el: 'sound' }); f.st.fear = { t: 1.5 + (u.star - 1) * 0.3, x: u.x, y: u.y }; }); } },
        { id: 'multi', cost: 60, anim: 'throw', name: N('飞盘连弹', 'Ricochet Frisbee', 'Frisbee ricochet'),
          desc: N('扔出一个会在团子之间弹 5 次的飞盘（3 星 8 次）', 'A frisbee that ricochets between 5 blobs (8 at 3 stars)', 'Un frisbee qui rebondit sur 5 boules (8 à 3 étoiles)'),
          cast: function (u, C) { var a = C.aim(u, 380); C.shoot(u, { type: 'frisbee', ang: Math.atan2(a.dy, a.dx), speed: 620, mult: 1.2, el: 'sound', bounce: u.star >= 3 ? 8 : 5, size: 1.3 * C.fx(u) }); } },
        { id: 'bones', cost: 100, anim: 'flip', name: N('骨头雨', 'Bone Shower', 'Pluie d\'os'),
          desc: N('把一根大骨头抛上天，然后下起骨头雨，砸晕下面的团子', 'Tosses a giant bone skyward, then bones rain down, bonking blobs', 'Lance un os géant au ciel, puis une pluie d\'os assomme les boules'),
          cast: function (u, C) { var p = C.aimPoint(u, 420, 240), R = 220 * C.fx(u), n = u.star >= 3 ? 20 : 12; C.drop(u, u.x, u.y - 300, 'bigBoneUp', 0.5, 1, null, true); C.warn(p.x, p.y, R, 1.0, '#fff1c8'); for (var i = 0; i < n; i++) (function (i) { C.after(0.8 + i * 0.1, function () { var ang = Math.random() * 6.283, rr = Math.sqrt(Math.random()) * R, x = p.x + Math.cos(ang) * rr, y = p.y + Math.sin(ang) * rr * 0.7; C.drop(u, x, y, 'bone', 0.35, C.fx(u), function () { C.foesIn(x, y, 55, u.side).forEach(function (f) { C.hit(u, f, 0.9, { el: 'sound', stun: 0.3 }); }); C.dust(x, y, 4, u); }); }); })(i); } }
      ]
    }
  };
  BW.PLUSH_IDS = Object.keys(BW.PLUSH);
  BW.NAMES = {
    teddy: N('可可', 'Cocoa', 'Cacao'), penguin: N('浓缩', 'Espresso', 'Espresso'), fox: N('枫糖', 'Maple', 'Érable'),
    duck: N('柠檬', 'Lemon', 'Citron'), panda: N('芝麻', 'Sesame', 'Sésame'), dog: N('白松露', 'White Truffle', 'Truffe Blanche'), piggy: N('草莓', 'Strawberry', 'Fraise')
  };
  BW.ROLE = { tank: N('坦克', 'Tank', 'Tank'), ranged: N('远程', 'Ranged', 'Distance'), assassin: N('刺客', 'Assassin', 'Assassin'), support: N('辅助', 'Support', 'Soutien'), bruiser: N('战士', 'Fighter', 'Combattant') };

  // ---------- 噩梦团子：每个地区属性、招式都不一样 ----------
  BW.FOES = {
    pinecone: { region: 'forest', el: 'leaf', hp: 240, atk: 30, arm: 5, spd: 70, range: 300, rate: 2.4, r: 26, size: 64, ai: 'lobber', name: N('松果团子', 'Pinecone Blob', 'Boule pomme de pin') },
    maple: { region: 'forest', el: 'leaf', hp: 280, atk: 26, arm: 10, spd: 125, range: 55, rate: 1.1, r: 26, size: 66, ai: 'leafspin', dodge: 0.25, name: N('枫叶团子', 'Maple Blob', 'Boule érable') },
    shroom: { region: 'forest', el: 'leaf', hp: 560, atk: 34, arm: 25, spd: 55, range: 60, rate: 1.5, r: 34, size: 84, ai: 'spores', name: N('蘑菇团子', 'Mushroom Blob', 'Boule champignon') },
    syrupking: { region: 'forest', el: 'leaf', hp: 5200, atk: 48, arm: 30, spd: 55, range: 90, rate: 1.6, r: 70, size: 190, ai: 'syrupking', boss: true, name: N('枫糖巨团', 'Syrup King', 'Roi Sirop') },
    snowball: { region: 'snow', el: 'ice', hp: 320, atk: 30, arm: 10, spd: 90, range: 55, rate: 1.2, r: 28, size: 68, ai: 'roller', name: N('雪团团子', 'Snowball Blob', 'Boule de neige') },
    icicle: { region: 'snow', el: 'ice', hp: 240, atk: 32, arm: 5, spd: 70, range: 300, rate: 1.8, r: 26, size: 64, ai: 'icer', name: N('冰锥团子', 'Icicle Blob', 'Boule glaçon') },
    gust: { region: 'snow', el: 'ice', hp: 380, atk: 26, arm: 15, spd: 80, range: 220, rate: 1.6, r: 30, size: 72, ai: 'gust', name: N('暴风团子', 'Gust Blob', 'Boule bourrasque') },
    auroraqueen: { region: 'snow', el: 'ice', hp: 4300, atk: 38, arm: 30, spd: 60, range: 260, rate: 1.4, r: 70, size: 200, ai: 'aurora', boss: true, name: N('极光冰后', 'Aurora Queen', 'Reine Aurore') }
  };
  BW.FOE_MOVES = {
    lobber: N('抛松果：落点会先出现圆圈', 'Lobs pinecones: watch the circle', 'Lance des pommes de pin : surveille le cercle'),
    leafspin: N('旋叶冲刺，还会闪避', 'Leaf-spin dash, dodges sometimes', 'Ruée tourbillon, esquive parfois'),
    spores: N('喷孢子：圈里减速掉血', 'Spore cloud: slows and hurts', 'Nuage de spores : ralentit et blesse'),
    syrupking: N('跳砸留下糖浆、叫小松果；半血后满场滚', 'Slams leaving syrup, calls pinecones; rolls around at half HP', 'Saute en laissant du sirop ; roule partout à mi-vie'),
    roller: N('越滚越大地撞过来', 'Rolls in, growing bigger', 'Roule en grossissant'),
    icer: N('冰锥：叠 3 层冻住', 'Icicles: 3 stacks freeze you', 'Glaçons : 3 cumuls = gelé'),
    gust: N('吹风把你推开', 'Wind gust pushes you away', 'Bourrasque qui repousse'),
    aurora: N('冰锥雨、半血后极光扫射', 'Icicle rain; aurora sweep at half HP', 'Pluie de glaçons ; balayage aurore à mi-vie')
  };

  // ---------- 布兜兜世界地图：按地区（不按国界）----------
  // x,y 是地图上的位置（0..1）；n = 关卡数（地区越大关越多）
  BW.REGIONS = [
    { id: 'forest', x: 0.2, y: 0.3, n: 20, open: true, pool: ['pinecone', 'maple', 'shroom'], boss: 'syrupking', bg: 'forest' },
    { id: 'snow', x: 0.42, y: 0.12, n: 20, open: true, pool: ['snowball', 'icicle', 'gust'], boss: 'auroraqueen', bg: 'snow', need: 'forest' },
    { id: 'windmill', x: 0.5, y: 0.27, n: 25 }, { id: 'desert', x: 0.52, y: 0.45, n: 30 }, { id: 'savanna', x: 0.58, y: 0.68, n: 25 },
    { id: 'bamboo', x: 0.72, y: 0.36, n: 30 }, { id: 'sakura', x: 0.86, y: 0.32, n: 20 }, { id: 'rain', x: 0.3, y: 0.66, n: 30 },
    { id: 'coral', x: 0.85, y: 0.7, n: 20 }, { id: 'glacier', x: 0.55, y: 0.92, n: 15 }
  ];
  BW.region = function (id) { return BW.REGIONS.filter(function (r) { return r.id === id; })[0]; };
  BW.isBoss = function (L) { return L % 10 === 0; };   // 每 10 关一个 Boss；地区最后一关是大 Boss

  // 关卡内容：L = 第几关（1 起）
  BW.levelPlan = function (rid, L) {
    var R = BW.region(rid), hpK = (1.5 + 0.17 * (L - 1)) * (rid === 'snow' ? 1.35 : 1), atkK = (2.3 + 0.11 * (L - 1)) * (rid === 'snow' ? 1.15 : 1);
    if (BW.isBoss(L)) {
      var big = L === R.n;
      return { boss: true, big: big, hpK: hpK, atkK: atkK, waves: [[{ k: R.boss, phase2: big, hpK: big ? 1.15 : 0.7 }].concat(L >= 10 ? [{ k: R.pool[0] }, { k: R.pool[1] }] : [])] };
    }
    var waves = [], nW = L % 5 === 0 ? 3 : 2, seed = L * 9301 + rid.length * 49297;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (var w = 0; w < nW; w++) {
      var cnt = 3 + Math.floor(L / 4) + w, list = [];
      for (var i = 0; i < cnt; i++) { var pool = L < 4 ? R.pool.slice(0, 2) : R.pool; list.push({ k: pool[Math.floor(rnd() * pool.length)] }); }
      waves.push(list);
    }
    return { boss: false, hpK: hpK, atkK: atkK, waves: waves };
  };

  // 抽卡：概率（星星 = 两边共用的货币）
  BW.GACHA = { cost1: 10, cost10: 90, pool: ['teddy', 'penguin', 'fox', 'duck', 'panda', 'dog'], weight: { teddy: 18, penguin: 18, fox: 16, duck: 18, panda: 14, dog: 16 } };
})();
