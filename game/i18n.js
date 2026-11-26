/* 布兜兜大作战：界面文字（中 / 英 / 法） */
(function (root) {
  var T = {
    zh: {
      spin: '转一下', free: '免费', slotTitle: '幸运转转机', augTitle: '挑一个强化', augSub: '整局都有效', augs: '强化', pity: '连着 3 次没中，下次保底',
      sym_coin: '金币 +5', sym_xp: '经验 +6', sym_gift: '随机道具', sym_helm: '转职头盔', sym_heart: '回血 +10', sym_wild: '万能 ✨ · 三个连线挑大强化',
      aug_atk: '全队攻击 +15%', aug_hp: '全队血量 +20%', aug_as: '全队攻速 +15%', aug_shield: '开场每只护盾 160', aug_crit: '暴击率 +15%', aug_mana: '开场能量 +25', aug_gold: '每波多 2 金币', aug_friend: '好朋友加成翻倍', aug_nosulk: '再也不闹别扭',
      title: '布兜兜大作战', sub: '无限闯关 · 把噩梦团子赶出梦乡', start: '开始闯关', cont: '继续上一局', best: '最好成绩：第 {n} 波', rank: '排行榜', rooms: '好友房间', soon: '即将开放', back: '返回',
      wave: '第 {n} 波', boss: 'Boss 波', fight: '开打！', reroll: '刷新', buyxp: '升级', lv: '{n} 级', sell: '卖掉 +{n}', bench: '板凳', items: '道具', shop: '商店', slots: '{a}/{b} 只上场',
      win: '赢啦！', lose: '输了 -{n} ❤', drops: '捡到：', income: '+{n} 金币', over: '游戏结束', reached: '撑到了第 {n} 波', again: '再来一局', home: '回到标题',
      hintDrag: '把布兜兜拖到下面的格子里上场', hintEmpty: '场上至少要有一只布兜兜', hintFull: '上场人数满了，升级可以多放一只', hintBench: '板凳满了',
      friend: '好朋友：攻击 +12%', sulk: '闹别扭：攻速 -25%（给它吃和好饼干，或者平时在乐园里分饼干和好）', peaceUse: '拖到闹别扭的布兜兜身上', helmUse: '拖到布兜兜身上：多一个羁绊',
      quit: '退出（会自动存档）', speed: '速度', traits: '羁绊', none: '还没有羁绊',
      stats: '血 {hp} · 攻击 {atk} · 攻速 {as} · 射程 {rng} · 护甲 {arm}', ab: '技能', cost: '{n} 费'
    },
    en: {
      spin: 'Spin', free: 'Free', slotTitle: 'Lucky machine', augTitle: 'Pick a boost', augSub: 'Lasts the whole run', augs: 'Boosts', pity: 'Three misses in a row: next spin is a sure hit',
      sym_coin: 'Gold +5', sym_xp: 'XP +6', sym_gift: 'Random item', sym_helm: 'Trait helmet', sym_heart: 'Heal +10', sym_wild: 'Wild ✨ · three in a line: pick a big boost',
      aug_atk: 'Team attack +15%', aug_hp: 'Team HP +20%', aug_as: 'Team attack speed +15%', aug_shield: '160 shield each at start', aug_crit: 'Crit chance +15%', aug_mana: 'Start with +25 mana', aug_gold: '+2 gold every wave', aug_friend: 'Friend bonus doubled', aug_nosulk: 'No more sulking',
      title: 'Budoudou Brawl', sub: 'Endless waves · chase the nightmare blobs out of dreamland', start: 'Start', cont: 'Continue', best: 'Best: wave {n}', rank: 'Leaderboard', rooms: 'Friend rooms', soon: 'Coming soon', back: 'Back',
      wave: 'Wave {n}', boss: 'Boss wave', fight: 'Fight!', reroll: 'Reroll', buyxp: 'Level up', lv: 'Lv {n}', sell: 'Sell +{n}', bench: 'Bench', items: 'Items', shop: 'Shop', slots: '{a}/{b} on board',
      win: 'You win!', lose: 'Lost -{n} ❤', drops: 'Found: ', income: '+{n} gold', over: 'Game over', reached: 'You made it to wave {n}', again: 'Play again', home: 'Title screen',
      hintDrag: 'Drag a Budoudou onto the lower squares', hintEmpty: 'Put at least one Budoudou on the board', hintFull: 'Board is full, level up to place one more', hintBench: 'Bench is full',
      friend: 'Friends: +12% attack', sulk: 'Sulking: -25% attack speed (give a peace cookie, or make them share cookies in the playground)', peaceUse: 'Drop it on a sulking Budoudou', helmUse: 'Drop it on a Budoudou: one more trait',
      quit: 'Quit (auto-saved)', speed: 'Speed', traits: 'Traits', none: 'No traits yet',
      stats: 'HP {hp} · ATK {atk} · AS {as} · Range {rng} · Armor {arm}', ab: 'Skill', cost: '{n} gold'
    },
    fr: {
      spin: 'Tourner', free: 'Gratuit', slotTitle: 'Machine porte-bonheur', augTitle: 'Choisis un bonus', augSub: 'Pour toute la partie', augs: 'Bonus', pity: 'Trois ratés de suite : le prochain est garanti',
      sym_coin: 'Or +5', sym_xp: 'XP +6', sym_gift: 'Objet au hasard', sym_helm: 'Casque de trait', sym_heart: 'Soin +10', sym_wild: 'Joker ✨ · trois alignés : un gros bonus',
      aug_atk: 'Attaque d’équipe +15 %', aug_hp: 'PV d’équipe +20 %', aug_as: 'Vitesse d’équipe +15 %', aug_shield: 'Bouclier de 160 au départ', aug_crit: 'Critique +15 %', aug_mana: '+25 mana au départ', aug_gold: '+2 or à chaque vague', aug_friend: 'Bonus d’amitié doublé', aug_nosulk: 'Plus jamais de bouderie',
      title: 'Budoudou Bagarre', sub: 'Vagues sans fin · chasse les boules de cauchemar du pays des rêves', start: 'Commencer', cont: 'Continuer', best: 'Record : vague {n}', rank: 'Classement', rooms: 'Salons entre amis', soon: 'Bientôt', back: 'Retour',
      wave: 'Vague {n}', boss: 'Vague boss', fight: 'Combat !', reroll: 'Relancer', buyxp: 'Niveau +', lv: 'Niv. {n}', sell: 'Vendre +{n}', bench: 'Banc', items: 'Objets', shop: 'Boutique', slots: '{a}/{b} sur le plateau',
      win: 'Gagné !', lose: 'Perdu -{n} ❤', drops: 'Trouvé : ', income: '+{n} or', over: 'Fin de partie', reached: 'Tu as tenu jusqu’à la vague {n}', again: 'Rejouer', home: 'Écran titre',
      hintDrag: 'Glisse un Budoudou sur les cases du bas', hintEmpty: 'Mets au moins un Budoudou sur le plateau', hintFull: 'Plateau plein, monte de niveau pour en placer un de plus', hintBench: 'Banc plein',
      friend: 'Amis : attaque +12 %', sulk: 'Boude : vitesse d’attaque -25 % (donne un biscuit de paix, ou fais-les partager des biscuits au parc)', peaceUse: 'Dépose-le sur un Budoudou qui boude', helmUse: 'Dépose-le sur un Budoudou : un trait de plus',
      quit: 'Quitter (sauvegarde auto)', speed: 'Vitesse', traits: 'Traits', none: 'Pas encore de trait',
      stats: 'PV {hp} · ATQ {atk} · VA {as} · Portée {rng} · Armure {arm}', ab: 'Compétence', cost: '{n} or'
    }
  };
  var TR = {
    meow:   { zh: '喵喵', en: 'Meow', fr: 'Miaou', d: { zh: '喵喵：暴击率 +30%', en: 'Meow: +30% crit chance', fr: 'Miaou : +30 % de critique' } },
    woof:   { zh: '汪汪', en: 'Woof', fr: 'Ouaf', d: { zh: '汪汪：攻速 +30%，打倒敌人回 20% 血', en: 'Woof: +30% attack speed, heal 20% on kill', fr: 'Ouaf : +30 % vitesse, soigne 20 % à chaque K.O.' } },
    bear:   { zh: '熊熊', en: 'Bear', fr: 'Ours', d: { zh: '熊熊：开场护盾 200 / 450', en: 'Bear: start with a 200 / 450 shield', fr: 'Ours : bouclier de 200 / 450 au départ' } },
    splash: { zh: '水边', en: 'Splash', fr: 'Plouf', d: { zh: '水边：攻击溅射旁边的敌人 30% / 60%', en: 'Splash: attacks splash nearby foes for 30% / 60%', fr: 'Plouf : éclabousse les voisins à 30 % / 60 %' } },
    forest: { zh: '森林', en: 'Forest', fr: 'Forêt', d: { zh: '森林：闪避 15% / 30%', en: 'Forest: 15% / 30% dodge', fr: 'Forêt : 15 % / 30 % d’esquive' } },
    farm:   { zh: '田园', en: 'Farm', fr: 'Ferme', d: { zh: '田园：全队血量 +80 / +200', en: 'Farm: whole team +80 / +200 HP', fr: 'Ferme : +80 / +200 PV pour l’équipe' } },
    guard:  { zh: '守护', en: 'Guard', fr: 'Gardien', d: { zh: '守护：护甲 +30 / +70（4 个时全队 +25）', en: 'Guard: +30 / +70 armor (team +25 at 4)', fr: 'Gardien : +30 / +70 armure (équipe +25 à 4)' } },
    snack:  { zh: '贪吃', en: 'Snacky', fr: 'Gourmand', d: { zh: '贪吃：每秒回 2% / 4% 血', en: 'Snacky: regen 2% / 4% HP per second', fr: 'Gourmand : régénère 2 % / 4 % PV par seconde' } },
    prank:  { zh: '调皮', en: 'Prankster', fr: 'Farceur', d: { zh: '调皮：偷对面能量，对半血以下的敌人伤害 +15% / +30%', en: 'Prankster: steal mana, +15% / +30% damage to foes under half HP', fr: 'Farceur : vole du mana, +15 % / +30 % sur les ennemis à moins de la moitié' } },
    sing:   { zh: '元气', en: 'Cheer', fr: 'Pep', d: { zh: '元气：全队攒能量快 20% / 45%', en: 'Cheer: team gains mana 20% / 45% faster', fr: 'Pep : l’équipe gagne du mana 20 % / 45 % plus vite' } },
    dream:  { zh: '梦幻', en: 'Dream', fr: 'Rêve', d: { zh: '梦幻（隐藏款）：技能 +30%；3 个时全队技能 +25%、血 +200', en: 'Dream (secrets): +30% skill power; at 3 the team gets +25% and +200 HP', fr: 'Rêve (secrets) : +30 % de puissance ; à 3, l’équipe gagne +25 % et +200 PV' } }
  };
  var AB = {
    heal: { zh: '小点心：给血最少的队友回血', en: 'Snack time: heals the most hurt ally', fr: 'Goûter : soigne l’allié le plus blessé' },
    shield: { zh: '抱紧：给自己一个护盾', en: 'Hug tight: shields itself', fr: 'Câlin : se protège avec un bouclier' },
    rally: { zh: '加油：附近队友攻速变快', en: 'Go team: nearby allies attack faster', fr: 'Allez ! : les alliés proches attaquent plus vite' },
    smash: { zh: '用力拍：对目标造成大伤害', en: 'Big bop: heavy hit on the target', fr: 'Gros coup : frappe fort la cible' },
    pounce: { zh: '扑上去：扑向血最少的敌人', en: 'Pounce: jumps on the weakest foe', fr: 'Bond : saute sur l’ennemi le plus faible' },
    burst: { zh: '泡泡炸：目标周围一圈都受伤', en: 'Bubble pop: hurts everything around the target', fr: 'Bulles : blesse tout autour de la cible' },
    stun: { zh: '吓一跳：伤害并让目标发呆 1.5 秒', en: 'Boo!: damages and stuns the target 1.5s', fr: 'Bouh ! : blesse et étourdit 1,5 s' },
    quake: { zh: '跺跺脚：身边的敌人都晕 1 秒', en: 'Stomp: stuns nearby foes for 1s', fr: 'Piétinement : étourdit les ennemis proches 1 s' },
    blanket: { zh: '盖被子：全队加护盾', en: 'Blanket: shields the whole team', fr: 'Couverture : bouclier pour toute l’équipe' },
    lullaby: { zh: '摇篮曲：所有敌人睡 1.5 秒，全队回血', en: 'Lullaby: all foes sleep 1.5s, team heals', fr: 'Berceuse : tous les ennemis dorment 1,5 s, l’équipe se soigne' },
    storm: { zh: '奶油风暴：打所有敌人', en: 'Cream storm: hits every foe', fr: 'Tempête de crème : touche tous les ennemis' },
    bloom: { zh: '开花啦：全队回血，再打目标', en: 'Bloom: heals the team, then hits the target', fr: 'Floraison : soigne l’équipe puis frappe la cible' }
  };
  var IT = {
    cotton: { i: '🍬', zh: '棉花棒：攻击 +15', en: 'Cotton stick: +15 attack', fr: 'Bâton de coton : +15 attaque' },
    pillow: { i: '🛏️', zh: '软软枕头：血 +220', en: 'Soft pillow: +220 HP', fr: 'Oreiller doux : +220 PV' },
    bell: { i: '🔔', zh: '小铃铛：攻速 +20%', en: 'Little bell: +20% attack speed', fr: 'Clochette : +20 % vitesse' },
    star: { i: '⭐', zh: '魔法星星：开场能量 +25，技能 +25%', en: 'Magic star: +25 starting mana, +25% skill', fr: 'Étoile magique : +25 mana au départ, +25 % compétence' },
    blanket: { i: '🧣', zh: '小毛毯：护甲 +25', en: 'Little blanket: +25 armor', fr: 'Petite couverture : +25 armure' },
    peace: { i: '🍪', zh: '和好饼干：这一局不再闹别扭', en: 'Peace cookie: no more sulking this run', fr: 'Biscuit de paix : plus de bouderie pour cette partie' }
  };
  root.BDD_GAME_TXT = { T: T, TR: TR, AB: AB, IT: IT };
})(typeof window !== 'undefined' ? window : globalThis);
