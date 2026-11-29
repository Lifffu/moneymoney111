/* 布兜兜大作战：界面文字（中 / 英 / 法） */
(function (root) {
  var T = {
    zh: {
      spin: '转一下', free: '免费', slotTitle: '召唤转转机', augTitle: '选择海克斯强化', augSub: '整局生效', augs: '海克斯', pity: '保底', rrHex: '换一批', tier1: '白银', tier2: '翠绿', tier3: '湛蓝', tier4: '琥珀橙', tier5: '赤红', tier6: '棱彩', tier7: '黄金', luck: '幸运', payN: '{n} 个一样',
      sym_candy: '糖果', sym_heart: '爱心', sym_coin: '金币', sym_gift: '礼物', sym_moon: '月亮（稀有）', sym_star: '星星（稀有）', freeN: '免费 ×{n}', slotHelp: '一条线上 3 只一样，就召唤那只布兜兜到板凳上（每波免费转 2 次）。用海克斯币转的话，九格里一样的越多还送海克斯：3 银 · 4 绿 · 5 蓝 · 6 橙 · 7 红 · 8 彩 · 9 金。',
      d_atk: '全队攻击 +{v}%', d_hp: '全队血量 +{v}%', d_as: '全队攻速 +{v}%', d_shield: '开场护盾 {v}', d_crit: '暴击 +{v}%', d_mana0: '开场能量 +{v}', d_arm: '全队护甲 +{v}', d_dodge: '闪避 +{v}%', d_regen: '每秒回 {v}% 血', d_exec: '对半血敌人伤害 +{v}%', d_onKill: '打倒敌人回 {v}% 血', d_income: '每波多 {v} 金币', d_gold: '马上拿 {v} 金币', d_item: '马上拿 {v} 个道具', d_helm: '马上拿 {v} 个转职头盔', d_xp: '马上 +{v} 经验', d_friend: '好朋友加成翻倍', d_nosulk: '再也不闹别扭', upHex: '升档',
      title: '布兜兜大作战', sub: '无限闯关 · 把噩梦团子赶出梦乡', start: '开始闯关', cont: '继续上一局', best: '最好成绩：第 {n} 波', rank: '排行榜', rooms: '好友房间', soon: '即将开放', back: '返回',
      wave: '第 {n} 波', boss: 'Boss 波', fight: '开打！', reroll: '刷新', buyxp: '升级', lv: '{n} 级', sell: '卖掉 +{n}', bench: '板凳', items: '道具', shop: '商店', slots: '{a}/{b} 只上场',
      bigBoss: '大 Boss 波', miniBoss: '小 Boss 波', bossIn: '再过 {n} 波 Boss', tokNeed: '这波的免费次数用完了，再转要海克斯币（小 Boss 掉 2 枚，大 Boss 掉 3 枚）', tokHelp: '海克斯币：打倒小 Boss 掉 2 枚，大 Boss 掉 3 枚，转一次海克斯转转机用 1 枚', killLine: '小怪 ×{a} · 精英 ×{b} · Boss ×{c}', freeRr: '免费 ×{n}', lt_gold: '金币袋', lt_tok: '海克斯币', lt_xp: '经验书', lt_hp: '回血', lt_rr: '免费刷新券', lt_unit: '送你一只', i_atk: '攻击 +{v}', i_hp: '血 +{v}', i_as: '攻速 +{v}%', i_mana0: '开场能量 +{v}', i_ap: '技能 +{v}%', i_arm: '护甲 +{v}', i_crit: '暴击 +{v}%', i_dodge: '闪避 +{v}%', i_regen: '每秒回 {v}% 血', i_mg: '攒能量快 {v}%', i_amp: '伤害 +{v}%', i_ls: '吸血 {v}%', i_ramp: '每打一下攻速 +{v}%（最多 10 层）', i_revive: '倒下后复活一次（{v}% 血）', i_critDmg: '暴击伤害 +{v}%', i_castHeal: '放技能回 {v}% 血', i_thorns: '被普攻反弹 {v}%', i_rng: '射程 +{v}', i_shield: '开场护盾 {v}', i_exec: '对半血敌人伤害 +{v}%', i_stunHit: '普攻 {v}% 让对面晕 1 秒', i_peace: '给闹别扭的那只吃，这一局不再闹别扭', compTag: '零件', comboTag: '成品', legendTag: '传说', recipeHead: '两个零件放在同一只布兜兜身上会合成：', makesFrom: '由 {a} + {b} 合成', roleMelee: '近战', roleRanged: '远程 · 射程 {n}', posH: '站位', posCell: '第 {r} 行 · 第 {c} 列', posFront: '最前排', posBack: '最后排', posBench: '在板凳上（不上场）', posShop: '商店里', posTipMelee: '近战：放在右边的前排（第 3、4 列），帮后面的挡怪', posTipRanged: '远程：放在左边的后排（第 1、2 列），躲在近战后面输出', manaN: '能量 {n}', gear: '装备', foeMinion: '小怪', foeMinionR: '小怪（远程）', foeElite: '精英', foeInfo_blob: '软软的近战小怪。打倒给 1 金币，偶尔掉东西。', foeInfo_spike: '会从后面射刺的远程小怪。打倒给 1 金币，偶尔掉东西。', foeInfo_big: '又大又硬的精英。打倒给 2 金币，必掉一样东西（零件、装备、经验书……）。', foeInfo_chief: '长角的小 Boss，会砸地震晕附近的。打倒给 3 金币、2 枚海克斯币和两样好东西。', foeInfo_king: '戴王冠的大 Boss，地震范围更大。打倒给 4 金币、3 枚海克斯币和三样好东西，可能掉小王冠。', win: '赢啦！', lose: '输了 -{n} ❤', drops: '捡到：', income: '+{n} 金币', over: '游戏结束', reached: '撑到了第 {n} 波', again: '再来一局', home: '回到标题',
      hintDrag: '把布兜兜拖到下面的格子里上场', hintEmpty: '场上至少要有一只布兜兜', hintFull: '上场人数满了，升级可以多放一只', hintBench: '板凳满了',
      friend: '好朋友：攻击 +12%', sulk: '闹别扭：攻速 -25%（给它吃和好饼干，或者平时在乐园里分饼干和好）', peaceUse: '拖到闹别扭的布兜兜身上', helmUse: '拖到布兜兜身上：多一个羁绊',
      quit: '退出（会自动存档）', speed: '速度', traits: '羁绊', none: '还没有羁绊',
      stats: '血 {hp} · 攻击 {atk} · 攻速 {as} · 射程 {rng} · 护甲 {arm}', ab: '技能', cost: '{n} 费'
    },
    en: {
      spin: 'Spin', free: 'Free', slotTitle: 'Summon Machine', augTitle: 'Choose a Hextech Augment', augSub: 'Lasts the whole run', augs: 'Augments', pity: 'Sure hit', rrHex: 'Reroll', tier1: 'Silver', tier2: 'Jade', tier3: 'Azure', tier4: 'Amber', tier5: 'Crimson', tier6: 'Prismatic', tier7: 'Golden', luck: 'Luck', payN: '{n} of a kind',
      sym_candy: 'Candy', sym_heart: 'Heart', sym_coin: 'Coin', sym_gift: 'Gift', sym_moon: 'Moon (rare)', sym_star: 'Star (rare)', freeN: 'Free ×{n}', slotHelp: 'Three of the same plush in a line summons it to your bench (2 free spins every wave). Spins paid with a hex token also give an augment by how many match: 3 silver · 4 jade · 5 azure · 6 amber · 7 crimson · 8 prismatic · 9 golden.',
      d_atk: 'Team attack +{v}%', d_hp: 'Team HP +{v}%', d_as: 'Team attack speed +{v}%', d_shield: '{v} shield at start', d_crit: 'Crit +{v}%', d_mana0: '+{v} starting mana', d_arm: 'Team armor +{v}', d_dodge: 'Dodge +{v}%', d_regen: 'Regen {v}% HP per second', d_exec: '+{v}% damage to foes under half HP', d_onKill: 'Heal {v}% on kill', d_income: '+{v} gold every wave', d_gold: 'Get {v} gold now', d_item: 'Get {v} items now', d_helm: 'Get {v} class helmets now', d_xp: '+{v} XP now', d_friend: 'Friend bonus doubled', d_nosulk: 'No more sulking', upHex: 'Upgrade',
      title: 'Budoudou Brawl', sub: 'Endless waves · chase the nightmare blobs out of dreamland', start: 'Start', cont: 'Continue', best: 'Best: wave {n}', rank: 'Leaderboard', rooms: 'Friend rooms', soon: 'Coming soon', back: 'Back',
      wave: 'Wave {n}', boss: 'Boss wave', fight: 'Fight!', reroll: 'Reroll', buyxp: 'Level up', lv: 'Lv {n}', sell: 'Sell +{n}', bench: 'Bench', items: 'Items', shop: 'Shop', slots: '{a}/{b} on board',
      bigBoss: 'Big boss wave', miniBoss: 'Mini boss wave', bossIn: 'Boss in {n}', tokNeed: 'No free spins left this wave. More spins cost a hex token (mini bosses drop 2, big bosses 3)', tokHelp: 'Hex tokens: mini bosses drop 2, big bosses drop 3. One spin of the Hextech Machine costs 1', killLine: 'Minions ×{a} · Elites ×{b} · Bosses ×{c}', freeRr: 'Free ×{n}', lt_gold: 'Gold pouch', lt_tok: 'Hex token', lt_xp: 'XP book', lt_hp: 'Heal', lt_rr: 'Free reroll', lt_unit: 'New friend', i_atk: '+{v} attack', i_hp: '+{v} HP', i_as: '+{v}% attack speed', i_mana0: '+{v} starting mana', i_ap: '+{v}% skill power', i_arm: '+{v} armor', i_crit: '+{v}% crit', i_dodge: '+{v}% dodge', i_regen: 'Regen {v}% HP per second', i_mg: 'Mana {v}% faster', i_amp: '+{v}% damage', i_ls: '{v}% lifesteal', i_ramp: '+{v}% attack speed per hit (10 stacks)', i_revive: 'Revives once ({v}% HP)', i_critDmg: '+{v}% crit damage', i_castHeal: 'Heals {v}% when casting', i_thorns: 'Reflects {v}% of basic attacks', i_rng: '+{v} range', i_shield: '{v} shield at start', i_exec: '+{v}% damage to foes under half HP', i_stunHit: '{v}% chance to stun for 1s', i_peace: 'Feed it to a sulking plush: no more sulking this run', compTag: 'Component', comboTag: 'Completed', legendTag: 'Legendary', recipeHead: 'Two components on the same plush combine into:', makesFrom: 'Made from {a} + {b}', roleMelee: 'Melee', roleRanged: 'Ranged · range {n}', posH: 'Position', posCell: 'Row {r} · Column {c}', posFront: 'front line', posBack: 'back line', posBench: 'On the bench (not fighting)', posShop: 'In the shop', posTipMelee: 'Melee: put it in front on the right (columns 3–4) to shield the others', posTipRanged: 'Ranged: keep it at the back on the left (columns 1–2), behind your melee', manaN: '{n} mana', gear: 'Gear', foeMinion: 'Minion', foeMinionR: 'Minion (ranged)', foeElite: 'Elite', foeInfo_blob: 'A squishy melee minion. 1 gold, sometimes drops something.', foeInfo_spike: 'A ranged minion that shoots spikes from the back. 1 gold, sometimes drops something.', foeInfo_big: 'A big, tough elite. 2 gold and always drops something (component, gear, XP book…).', foeInfo_chief: 'The horned mini boss slams the ground and stuns nearby plushies. 3 gold, 2 hex tokens and two good drops.', foeInfo_king: 'The crowned big boss with a wider slam. 4 gold, 3 hex tokens and three good drops, maybe the Little Crown.', win: 'You win!', lose: 'Lost -{n} ❤', drops: 'Found: ', income: '+{n} gold', over: 'Game over', reached: 'You made it to wave {n}', again: 'Play again', home: 'Title screen',
      hintDrag: 'Drag a Budoudou onto the lower squares', hintEmpty: 'Put at least one Budoudou on the board', hintFull: 'Board is full, level up to place one more', hintBench: 'Bench is full',
      friend: 'Friends: +12% attack', sulk: 'Sulking: -25% attack speed (give a peace cookie, or make them share cookies in the playground)', peaceUse: 'Drop it on a sulking Budoudou', helmUse: 'Drop it on a Budoudou: one more trait',
      quit: 'Quit (auto-saved)', speed: 'Speed', traits: 'Traits', none: 'No traits yet',
      stats: 'HP {hp} · ATK {atk} · AS {as} · Range {rng} · Armor {arm}', ab: 'Skill', cost: '{n} gold'
    },
    fr: {
      spin: 'Tourner', free: 'Gratuit', slotTitle: 'Machine d’invocation', augTitle: 'Choisis une amélioration Hextech', augSub: 'Pour toute la partie', augs: 'Améliorations', pity: 'Garanti', rrHex: 'Relancer', tier1: 'Argent', tier2: 'Jade', tier3: 'Azur', tier4: 'Ambre', tier5: 'Pourpre', tier6: 'Prismatique', tier7: 'Doré', luck: 'Chance', payN: '{n} identiques',
      sym_candy: 'Bonbon', sym_heart: 'Cœur', sym_coin: 'Pièce', sym_gift: 'Cadeau', sym_moon: 'Lune (rare)', sym_star: 'Étoile (rare)', freeN: 'Gratuit ×{n}', slotHelp: 'Trois peluches identiques alignées : elle rejoint ton banc (2 tirages gratuits par vague). Avec un jeton hex, tu gagnes aussi une amélioration selon le nombre d’identiques : 3 argent · 4 jade · 5 azur · 6 ambre · 7 pourpre · 8 prismatique · 9 doré.',
      d_atk: 'Attaque d’équipe +{v} %', d_hp: 'PV d’équipe +{v} %', d_as: 'Vitesse d’attaque +{v} %', d_shield: 'Bouclier de {v} au départ', d_crit: 'Critique +{v} %', d_mana0: '+{v} mana au départ', d_arm: 'Armure d’équipe +{v}', d_dodge: 'Esquive +{v} %', d_regen: 'Régénère {v} % PV par seconde', d_exec: '+{v} % de dégâts sous 50 % PV', d_onKill: 'Soigne {v} % par victime', d_income: '+{v} or par vague', d_gold: 'Gagne {v} or tout de suite', d_item: 'Gagne {v} objets', d_helm: 'Gagne {v} casques de classe', d_xp: '+{v} XP tout de suite', d_friend: 'Bonus d’amitié doublé', d_nosulk: 'Plus de bouderie', upHex: 'Amélioration',
      title: 'Budoudou Bagarre', sub: 'Vagues sans fin · chasse les boules de cauchemar du pays des rêves', start: 'Commencer', cont: 'Continuer', best: 'Record : vague {n}', rank: 'Classement', rooms: 'Salons entre amis', soon: 'Bientôt', back: 'Retour',
      wave: 'Vague {n}', boss: 'Vague boss', fight: 'Combat !', reroll: 'Relancer', buyxp: 'Niveau +', lv: 'Niv. {n}', sell: 'Vendre +{n}', bench: 'Banc', items: 'Objets', shop: 'Boutique', slots: '{a}/{b} sur le plateau',
      bigBoss: 'Vague du grand boss', miniBoss: 'Vague du petit boss', bossIn: 'Boss dans {n}', tokNeed: 'Plus de tirage gratuit cette vague. Il faut un jeton hex (2 par petit boss, 3 par grand boss)', tokHelp: 'Jetons hex : 2 par petit boss, 3 par grand boss. Un tirage de la machine coûte 1 jeton', killLine: 'Sbires ×{a} · Élites ×{b} · Boss ×{c}', freeRr: 'Gratuit ×{n}', lt_gold: 'Bourse', lt_tok: 'Jeton hex', lt_xp: 'Livre d’XP', lt_hp: 'Soin', lt_rr: 'Relance gratuite', lt_unit: 'Nouvel ami', i_atk: '+{v} attaque', i_hp: '+{v} PV', i_as: '+{v} % vitesse', i_mana0: '+{v} mana au départ', i_ap: '+{v} % puissance', i_arm: '+{v} armure', i_crit: '+{v} % critique', i_dodge: '+{v} % esquive', i_regen: 'Régénère {v} % PV/s', i_mg: 'Mana {v} % plus vite', i_amp: '+{v} % dégâts', i_ls: 'Vol de vie {v} %', i_ramp: '+{v} % vitesse par coup (10 cumuls)', i_revive: 'Revient une fois ({v} % PV)', i_critDmg: '+{v} % dégâts critiques', i_castHeal: 'Soigne {v} % en lançant', i_thorns: 'Renvoie {v} % des attaques', i_rng: '+{v} portée', i_shield: 'Bouclier de {v} au départ', i_exec: '+{v} % de dégâts sous 50 % PV', i_stunHit: '{v} % de chances d’étourdir 1 s', i_peace: 'À donner à une peluche qui boude : plus de bouderie', compTag: 'Composant', comboTag: 'Objet complet', legendTag: 'Légendaire', recipeHead: 'Deux composants sur la même peluche se combinent en :', makesFrom: 'Fait de {a} + {b}', roleMelee: 'Mêlée', roleRanged: 'Distance · portée {n}', posH: 'Position', posCell: 'Ligne {r} · Colonne {c}', posFront: 'première ligne', posBack: 'dernière ligne', posBench: 'Sur le banc (ne combat pas)', posShop: 'Dans la boutique', posTipMelee: 'Mêlée : devant, à droite (colonnes 3–4), pour protéger les autres', posTipRanged: 'Distance : derrière, à gauche (colonnes 1–2), à l’abri', manaN: '{n} mana', gear: 'Équipement', foeMinion: 'Sbire', foeMinionR: 'Sbire (distance)', foeElite: 'Élite', foeInfo_blob: 'Un sbire mou au corps à corps. 1 or, laisse parfois un objet.', foeInfo_spike: 'Un sbire qui tire des pointes depuis l’arrière. 1 or, laisse parfois un objet.', foeInfo_big: 'Une grosse élite coriace. 2 or et laisse toujours un objet.', foeInfo_chief: 'Le petit boss à cornes frappe le sol et étourdit. 3 or, 2 jetons hex et deux bons objets.', foeInfo_king: 'Le grand boss couronné, frappe plus large. 4 or, 3 jetons hex et trois bons objets, peut-être la Petite couronne.', win: 'Gagné !', lose: 'Perdu -{n} ❤', drops: 'Trouvé : ', income: '+{n} or', over: 'Fin de partie', reached: 'Tu as tenu jusqu’à la vague {n}', again: 'Rejouer', home: 'Écran titre',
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
    cotton: { i: '🍬', zh: '棉花棒', en: 'Cotton Stick', fr: 'Bâton de coton' },
    pillow: { i: '🛏️', zh: '软软枕头', en: 'Soft Pillow', fr: 'Oreiller doux' },
    bell: { i: '🔔', zh: '小铃铛', en: 'Little Bell', fr: 'Clochette' },
    star: { i: '⭐', zh: '魔法星星', en: 'Magic Star', fr: 'Étoile magique' },
    blanket: { i: '🧣', zh: '小毛毯', en: 'Little Blanket', fr: 'Petite couverture' },
    glasses: { i: '👓', zh: '圆眼镜', en: 'Round Glasses', fr: 'Lunettes rondes' },
    peace: { i: '🍪', zh: '和好饼干', en: 'Peace Cookie', fr: 'Biscuit de paix' },
    crown: { i: '👑', zh: '小王冠', en: 'Little Crown', fr: 'Petite couronne' },
    bigbat: { i: '🔨', zh: '大棒槌', en: 'Big Mallet', fr: 'Gros maillet' },
    jamroll: { i: '🍓', zh: '果酱卷', en: 'Jam Roll', fr: 'Roulé à la confiture' },
    windmill: { i: '🎐', zh: '小风车', en: 'Pinwheel', fr: 'Moulinet' },
    wand: { i: '🪄', zh: '魔法棒', en: 'Magic Wand', fr: 'Baguette magique' },
    angel: { i: '👼', zh: '守护天使', en: 'Guardian Angel', fr: 'Ange gardien' },
    cleaver: { i: '🗡️', zh: '星星刀', en: 'Star Blade', fr: 'Lame étoilée' },
    quilt: { i: '🛌', zh: '大棉被', en: 'Big Quilt', fr: 'Gros édredon' },
    drum: { i: '🥁', zh: '小鼓', en: 'Little Drum', fr: 'Petit tambour' },
    teapot: { i: '🫖', zh: '暖暖茶壶', en: 'Cozy Teapot', fr: 'Théière douillette' },
    cactus: { i: '🌵', zh: '仙人掌抱枕', en: 'Cactus Cushion', fr: 'Coussin cactus' },
    lolly: { i: '🍭', zh: '棒棒糖', en: 'Lollipop', fr: 'Sucette' },
    twinbell: { i: '🎶', zh: '双响铃', en: 'Twin Bells', fr: 'Clochettes jumelles' },
    musicbox: { i: '🎼', zh: '八音盒', en: 'Music Box', fr: 'Boîte à musique' },
    feather: { i: '🪶', zh: '羽毛', en: 'Feather', fr: 'Plume' },
    slingshot: { i: '🏹', zh: '弹弓', en: 'Slingshot', fr: 'Lance-pierre' },
    moonlamp: { i: '🌙', zh: '月亮灯', en: 'Moon Lamp', fr: 'Lampe lune' },
    bubblewand: { i: '🫧', zh: '泡泡棒', en: 'Bubble Wand', fr: 'Baguette à bulles' },
    magnifier: { i: '🔍', zh: '放大镜', en: 'Magnifier', fr: 'Loupe' },
    teddyarmor: { i: '🛡️', zh: '熊熊铠甲', en: 'Teddy Armor', fr: 'Armure nounours' },
    goggles: { i: '🥽', zh: '护目镜', en: 'Goggles', fr: 'Lunettes de plongée' },
    telescope: { i: '🔭', zh: '望远镜', en: 'Telescope', fr: 'Télescope' }
  };

  var HX = {
    claws: { zh: ['小利爪', '全队攻击 +10%'], en: ['Little Claws', 'Team attack +10%'], fr: ['Petites griffes', 'Attaque d’équipe +10 %'] },
    stuffing: { zh: ['加厚棉花', '全队血量 +15%'], en: ['Extra Stuffing', 'Team HP +15%'], fr: ['Rembourrage', 'PV d’équipe +15 %'] },
    jingle: { zh: ['叮当铃', '全队攻速 +10%'], en: ['Jingle Bell', 'Team attack speed +10%'], fr: ['Clochette', 'Vitesse d’attaque +10 %'] },
    bubble: { zh: ['泡泡罩', '开场每只护盾 120'], en: ['Bubble Guard', '120 shield each at start'], fr: ['Bulle protectrice', 'Bouclier de 120 au départ'] },
    pocket: { zh: ['零花钱', '马上拿 10 金币'], en: ['Pocket Money', 'Get 10 gold now'], fr: ['Argent de poche', 'Gagne 10 or tout de suite'] },
    giftbag: { zh: ['礼物袋', '马上拿 1 个道具'], en: ['Gift Bag', 'Get 1 item now'], fr: ['Sac cadeau', 'Gagne 1 objet tout de suite'] },
    thread: { zh: ['金丝缝线', '全队护甲 +20'], en: ['Golden Thread', 'Team armor +20'], fr: ['Fil d’or', 'Armure d’équipe +20'] },
    spark: { zh: ['小火花', '开场能量 +20'], en: ['Little Spark', 'Start with +20 mana'], fr: ['Petite étincelle', '+20 mana au départ'] },
    moonblade: { zh: ['月光刃', '攻击 +18%，暴击 +10%'], en: ['Moon Blade', 'Attack +18%, crit +10%'], fr: ['Lame de lune', 'Attaque +18 %, critique +10 %'] },
    castle: { zh: ['棉花城堡', '全队血量 +30%'], en: ['Cotton Castle', 'Team HP +30%'], fr: ['Château de coton', 'PV d’équipe +30 %'] },
    piggy: { zh: ['存钱罐', '每波多 3 金币'], en: ['Piggy Bank', '+3 gold every wave'], fr: ['Tirelire', '+3 or à chaque vague'] },
    hands: { zh: ['手拉手', '好朋友加成翻倍'], en: ['Hand in Hand', 'Friend bonus doubled'], fr: ['Main dans la main', 'Bonus d’amitié doublé'] },
    makeup: { zh: ['和好如初', '再也不闹别扭，攻速 +6%'], en: ['Best Friends Again', 'No more sulking, attack speed +6%'], fr: ['Réconciliés', 'Plus de bouderie, vitesse +6 %'] },
    jobbox: { zh: ['转职礼盒', '马上拿 1 个头盔和 1 个道具'], en: ['Class Box', 'Get a helmet and an item now'], fr: ['Coffret de classe', 'Gagne un casque et un objet'] },
    feather: { zh: ['轻飘飘', '全队闪避 +15%'], en: ['Featherlight', 'Team dodge +15%'], fr: ['Légère comme une plume', 'Esquive d’équipe +15 %'] },
    sweets: { zh: ['糖果罐', '每秒回 2% 血'], en: ['Candy Jar', 'Regen 2% HP per second'], fr: ['Bocal de bonbons', 'Régénère 2 % PV par seconde'] },
    frenzy: { zh: ['梦境狂潮', '攻击 +30%，攻速 +20%'], en: ['Dream Frenzy', 'Attack +30%, attack speed +20%'], fr: ['Frénésie du rêve', 'Attaque +30 %, vitesse +20 %'] },
    immortal: { zh: ['不倒绒绒', '血量 +45%，开场护盾 250'], en: ['Unbreakable Fluff', 'HP +45%, 250 shield at start'], fr: ['Peluche invincible', 'PV +45 %, bouclier de 250'] },
    vault: { zh: ['金库钥匙', '马上拿 20 金币，每波多 4 金币'], en: ['Vault Key', '20 gold now, +4 gold every wave'], fr: ['Clé du coffre', '20 or maintenant, +4 or par vague'] },
    meteor: { zh: ['流星雨', '暴击 +25%，对半血敌人伤害 +25%'], en: ['Meteor Shower', 'Crit +25%, +25% damage to foes under half HP'], fr: ['Pluie d’étoiles filantes', 'Critique +25 %, +25 % de dégâts sous 50 % PV'] },
    growup: { zh: ['一夜长大', '马上拿 24 经验'], en: ['Overnight Growth', 'Get 24 XP now'], fr: ['Grandir d’un coup', 'Gagne 24 XP tout de suite'] },
    lullaby: { zh: ['甜梦摇篮曲', '打倒敌人回 30% 血，每秒回 3%'], en: ['Sweet Lullaby', 'Heal 30% on kill, regen 3% per second'], fr: ['Douce berceuse', 'Soigne 30 % par victime, régénère 3 %/s'] },
    starfall: { zh: ['星落', '开场能量 +50，攻速 +15%'], en: ['Starfall', 'Start with +50 mana, attack speed +15%'], fr: ['Chute d’étoiles', '+50 mana au départ, vitesse +15 %'] }
  };
  root.BDD_GAME_TXT = { T: T, TR: TR, AB: AB, IT: IT, HX: HX };
})(typeof window !== 'undefined' ? window : globalThis);
