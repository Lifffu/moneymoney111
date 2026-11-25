/* 每只布兜兜的「脾气」：网站的游乐场和桌宠共用这一份
 * energy  活泼程度 0~1：走得多不多、快不快
 * walk    走路方式：walk 普通 / hop 蹦蹦跳跳 / waddle 左右摇摆
 * patience 能忍多少下连续戳（戳多了会生气，鼠标靠近就躲开）
 * cheeky  调皮程度 0~1：会不会叼走鼠标（0 = 从来不会）
 * clingy  黏人程度 0~1：会不会跟着鼠标走、主动来聊天
 * sleepy  爱睡觉 0~1
 * special 招牌小动作（见 pet.js / playground.js 里的 SPECIAL）
 * talk    主动聊天的话题（见下面 TALKS）
 * bed     作息 [几点睡, 几点起]；null = 夜猫子，晚上不睡觉
 * ★ 改脾气就改这里。网站和桌宠都会读这个文件（桌宠打包时会复制一份）。
 */
(function (root) {
  var T = {
    dog:          { energy: .8, walk: 'walk',   patience: 7, cheeky: .5, clingy: .9, sleepy: .2, special: 'zoomies',  talk: ['play', 'day', 'walk'], bed: [22, 7] },
    panda:        { energy: .3, walk: 'waddle', patience: 8, cheeky: 0,  clingy: .6, sleepy: .8, special: 'nap',      talk: ['day', 'food', 'sleep'], bed: [21, 9] },
    siamese:      { energy: .4, walk: 'walk',   patience: 3, cheeky: .2, clingy: .2, sleepy: .5, special: 'stare',    talk: ['stare', 'day'], bed: [1, 10] },
    husky:        { energy: 1,  walk: 'walk',   patience: 5, cheeky: .8, clingy: .5, sleepy: .1, special: 'zoomies',  talk: ['play', 'howl', 'day'], bed: [0, 7] },
    otter:        { energy: .5, walk: 'walk',   patience: 7, cheeky: 0,  clingy: .9, sleepy: .3, special: 'spin',     talk: ['water', 'day', 'hand'], bed: [22, 7] },
    fox:          { energy: .6, walk: 'walk',   patience: 4, cheeky: .4, clingy: .3, sleepy: .2, special: 'peek',     talk: ['plan', 'day'], bed: null },
    penguin:      { energy: .4, walk: 'waddle', patience: 6, cheeky: 0,  clingy: .5, sleepy: .3, special: 'clock',    talk: ['plan', 'water', 'day'], bed: [22, 6] },
    teddy:        { energy: .3, walk: 'walk',   patience: 9, cheeky: 0,  clingy: 1,  sleepy: .5, special: 'hug',      talk: ['day', 'sleep', 'water'], bed: [23, 7] },
    redpanda:     { energy: .5, walk: 'walk',   patience: 4, cheeky: .2, clingy: .4, sleepy: .4, special: 'standup',  talk: ['idea', 'day'], bed: null },
    elephant:     { energy: .4, walk: 'walk',   patience: 7, cheeky: 0,  clingy: .6, sleepy: .3, special: 'spray',    talk: ['plan', 'water', 'day'], bed: [22, 6] },
    piggy:        { energy: .5, walk: 'waddle', patience: 8, cheeky: .3, clingy: .7, sleepy: .6, special: 'hungry',   talk: ['food', 'day'], bed: [21, 8] },
    duck:         { energy: .5, walk: 'waddle', patience: 4, cheeky: 0,  clingy: .8, sleepy: .4, special: 'follow',   talk: ['dream', 'water', 'day'], bed: [22, 8] },
    bunny:        { energy: .6, walk: 'hop',    patience: 3, cheeky: 0,  clingy: .5, sleepy: .4, special: 'hop',      talk: ['pretty', 'day'], bed: [23, 8] },
    monkey:       { energy: 1,  walk: 'hop',    patience: 5, cheeky: 1,  clingy: .6, sleepy: .1, special: 'zoomies',  talk: ['play', 'day'], bed: [23, 7] },
    secret_sheep: { energy: .3, walk: 'walk',   patience: 9, cheeky: 0,  clingy: .7, sleepy: .7, special: 'float',    talk: ['dream', 'sleep', 'day'], bed: [20, 9] },
    secret_cat:   { energy: .5, walk: 'walk',   patience: 5, cheeky: .3, clingy: .5, sleepy: .4, special: 'lucky',    talk: ['luck', 'day'], bed: null },
    secret_bunny: { energy: .5, walk: 'hop',    patience: 6, cheeky: 0,  clingy: .8, sleepy: .3, special: 'petals',   talk: ['pretty', 'love', 'day'], bed: [23, 8] }
  };
  var DEF = { energy: .5, walk: 'walk', patience: 5, cheeky: 0, clingy: .5, sleepy: .4, special: '', talk: ['day'], bed: [22, 7] };

  // 主动聊天：一个问题 + 2~3 个回答，每个回答布兜兜有一句回应和一个反应（happy 开心 / calm 安静 / sad 委屈 / play 要玩）
  function L(zh, en, fr) { return { zh: zh, en: en, fr: fr }; }
  var TALKS = {
    day: [
      { q: L('今天过得怎么样？', 'How’s your day going?', 'Ta journée se passe bien ?'), a: [
        { t: L('挺好的！', 'Pretty good!', 'Plutôt bien !'), r: L('那我也开心！', 'Then I’m happy too!', 'Alors je suis content·e aussi !'), m: 'happy' },
        { t: L('有点累', 'A bit tired', 'Un peu fatigué·e'), r: L('那歇一会儿吧，我陪着你', 'Take a little break, I’m here', 'Fais une petite pause, je suis là'), m: 'calm' },
        { t: L('别问啦', 'Not now', 'Pas maintenant'), r: L('好……我安静待着', 'Okay… I’ll stay quiet', 'D’accord… je reste tranquille'), m: 'sad' } ] },
      { q: L('你在忙什么呀？', 'What are you up to?', 'Tu fais quoi ?'), a: [
        { t: L('工作/学习', 'Work / study', 'Travail / études'), r: L('加油！我给你打气', 'You got this! Go go go', 'Tu vas y arriver ! Allez !'), m: 'happy' },
        { t: L('随便看看', 'Just browsing', 'Je traîne un peu'), r: L('那带我一起看', 'Show me too', 'Montre-moi aussi'), m: 'happy' } ] }
    ],
    water: [
      { q: L('你今天喝水了吗？', 'Have you had water today?', 'Tu as bu de l’eau aujourd’hui ?'), a: [
        { t: L('喝了', 'Yes', 'Oui'), r: L('真乖！', 'Good job!', 'Bravo !'), m: 'happy' },
        { t: L('还没', 'Not yet', 'Pas encore'), r: L('快去喝一口，我等你', 'Go take a sip, I’ll wait', 'Va boire une gorgée, je t’attends'), m: 'calm' } ] }
    ],
    food: [
      { q: L('你今天吃了什么好吃的？', 'Eaten anything yummy today?', 'Tu as mangé un bon truc aujourd’hui ?'), a: [
        { t: L('吃了好多！', 'Lots!', 'Plein !'), r: L('下次带我一份！', 'Save me some next time!', 'Garde-m’en la prochaine fois !'), m: 'happy' },
        { t: L('还没吃饭', 'Haven’t eaten', 'Pas encore mangé'), r: L('不行！快去吃饭', 'No way! Go eat', 'Non ! Va manger'), m: 'sad' } ] }
    ],
    sleep: [
      { q: L('困不困？我有点困了……', 'Sleepy? I kinda am…', 'Tu as sommeil ? Moi un peu…'), a: [
        { t: L('一起睡吧', 'Let’s nap', 'On fait la sieste'), r: L('晚安……zzz', 'Night night… zzz', 'Bonne nuit… zzz'), m: 'sleep' },
        { t: L('还要忙', 'Still busy', 'Encore occupé·e'), r: L('那我撑着眼睛陪你', 'Then I’ll keep my eyes open for you', 'Alors je garde les yeux ouverts pour toi'), m: 'calm' } ] }
    ],
    play: [
      { q: L('陪我玩一下嘛！', 'Play with me!', 'Joue avec moi !'), a: [
        { t: L('好呀！', 'Okay!', 'D’accord !'), r: L('来抓我呀～', 'Catch me if you can~', 'Attrape-moi si tu peux~'), m: 'play' },
        { t: L('等会儿', 'Later', 'Plus tard'), r: L('那我自己玩……', 'I’ll play by myself then…', 'Je joue tout·e seul·e alors…'), m: 'sad' } ] }
    ],
    walk: [
      { q: L('坐太久啦，站起来伸个懒腰？', 'Been sitting a while. Stretch?', 'Assis·e depuis longtemps. On s’étire ?'), a: [
        { t: L('伸了！', 'Stretched!', 'C’est fait !'), r: L('我也伸～', 'Me too~', 'Moi aussi~'), m: 'happy' },
        { t: L('不想动', 'Nah', 'Pas envie'), r: L('那就动动脖子也行', 'Just roll your neck then', 'Tourne juste un peu la tête alors'), m: 'calm' } ] }
    ],
    stare: [
      { q: L('……你一直盯着屏幕干嘛？', '…Why are you staring at the screen?', '…Pourquoi tu fixes l’écran ?'), a: [
        { t: L('在看你', 'Looking at you', 'Je te regarde'), r: L('哼。（其实有点开心）', 'Hmph. (secretly pleased)', 'Hmph. (secrètement content·e)'), m: 'happy' },
        { t: L('没什么', 'Nothing', 'Rien'), r: L('嗯。', 'Mm.', 'Mm.'), m: 'calm' } ] }
    ],
    howl: [
      { q: L('嗷呜——你听到了吗？', 'Awoo— did you hear that?', 'Aouuu— tu as entendu ?'), a: [
        { t: L('嗷呜！', 'Awoo!', 'Aouuu !'), r: L('哈哈你学得真像！', 'Haha, nailed it!', 'Haha, parfait !'), m: 'happy' },
        { t: L('小声点', 'Shh', 'Chut'), r: L('好的……嗷（小声）', 'Okay… awoo (quietly)', 'D’accord… aou (tout bas)'), m: 'calm' } ] }
    ],
    hand: [
      { q: L('可以牵一下手吗？', 'Can we hold hands?', 'On se tient la main ?'), a: [
        { t: L('当然', 'Of course', 'Bien sûr'), r: L('（握紧）这样就不会走散了', '(holds tight) Now we won’t drift apart', '(serre fort) Comme ça on ne se perd pas'), m: 'happy' },
        { t: L('害羞', 'Too shy', 'Trop timide'), r: L('那我先伸着手，等你', 'I’ll keep my paw out for you', 'Je laisse ma patte tendue pour toi'), m: 'calm' } ] }
    ],
    plan: [
      { q: L('今天的计划完成多少了？', 'How’s today’s plan going?', 'Ton plan du jour avance ?'), a: [
        { t: L('按计划进行', 'On track', 'Dans les temps'), r: L('漂亮！保持节奏', 'Nice! Keep the pace', 'Bien ! Garde le rythme'), m: 'happy' },
        { t: L('有点落后', 'A bit behind', 'Un peu en retard'), r: L('一件一件来，先做最小的那件', 'One thing at a time, start with the smallest', 'Une chose à la fois, commence par la plus petite'), m: 'calm' } ] }
    ],
    idea: [
      { q: L('我刚想到一个问题：云是什么味道的？', 'I just wondered: what do clouds taste like?', 'Je me demandais : les nuages ont quel goût ?'), a: [
        { t: L('棉花糖味', 'Cotton candy', 'Barbe à papa'), r: L('我也这么觉得！', 'I thought so too!', 'C’est ce que je pensais !'), m: 'happy' },
        { t: L('没味道吧', 'Nothing?', 'Rien ?'), r: L('那太可惜了……', 'That’d be a shame…', 'Ce serait dommage…'), m: 'calm' } ] }
    ],
    dream: [
      { q: L('如果能飞，你想去哪里？', 'If you could fly, where would you go?', 'Si tu pouvais voler, tu irais où ?'), a: [
        { t: L('海边', 'The sea', 'À la mer'), r: L('带上我，我想看浪花', 'Take me, I want to see the waves', 'Emmène-moi, je veux voir les vagues'), m: 'happy' },
        { t: L('哪都不去', 'Nowhere', 'Nulle part'), r: L('待在这里也很好', 'Staying here is nice too', 'Rester ici, c’est bien aussi'), m: 'calm' } ] }
    ],
    pretty: [
      { q: L('我今天的毛顺不顺？', 'Is my fur nice today?', 'Mon pelage est joli aujourd’hui ?'), a: [
        { t: L('超好看', 'Gorgeous', 'Magnifique'), r: L('嘿嘿，特意梳过的', 'Hehe, I brushed it', 'Hihi, je me suis brossé·e'), m: 'happy' },
        { t: L('有点乱', 'A bit messy', 'Un peu en bataille'), r: L('啊！别看我！', 'Ah! Don’t look!', 'Ah ! Regarde pas !'), m: 'sad' } ] }
    ],
    luck: [
      { q: L('要不要我把今天的好运分你一半？', 'Want half of my luck today?', 'Je te donne la moitié de ma chance ?'), a: [
        { t: L('要！', 'Yes!', 'Oui !'), r: L('给你～今天会顺顺利利的', 'Here~ today will go smoothly', 'Tiens~ tout ira bien aujourd’hui'), m: 'happy' },
        { t: L('你留着', 'Keep it', 'Garde-la'), r: L('那我替你保管', 'I’ll keep it safe for you', 'Je la garde pour toi'), m: 'calm' } ] }
    ],
    love: [
      { q: L('你知道吗，你今天也很可爱', 'You know what? You’re lovely today', 'Tu sais quoi ? Tu es adorable aujourd’hui'), a: [
        { t: L('你也是', 'You too', 'Toi aussi'), r: L('（脸红）', '(blushes)', '(rougit)'), m: 'happy' },
        { t: L('哪有', 'Nah', 'Mais non'), r: L('有的有的！', 'Yes you are!', 'Mais si !'), m: 'happy' } ] }
    ]
  };

  // 被戳太多 / 叼走鼠标 / 招牌动作时说的话
  // 谁和谁合得来（1）、合不来（-1）：猫狗不对付、狐狸老想追兔子和鸭子……
  var REL = {'panda|redpanda': 1, 'bunny|secret_bunny': 1, 'otter|penguin': 1, 'duck|otter': 1, 'piggy|teddy': 1, 'elephant|monkey': 1, 'dog|husky': 1, 'fox|redpanda': 1, 'bunny|secret_sheep': 1, 'secret_cat|siamese': 1, 'duck|penguin': 1, 'panda|teddy': 1, 'elephant|piggy': 1, 'monkey|redpanda': 1, 'dog|siamese': -1, 'husky|siamese': -1, 'dog|secret_cat': -1, 'husky|secret_cat': -1, 'bunny|fox': -1, 'duck|fox': -1, 'fox|secret_bunny': -1, 'penguin|secret_cat': -1, 'monkey|panda': -1};
  var SAY = {
    // 好几只一起在桌面上（桌宠）/ 乐园：碰到好朋友、碰到合不来的、分饼干和好
    rival:   L(['哼，离我远点', '又是你……', '我才不跟你玩', '你别过来！'], ['Hmph, stay away', 'You again…', 'Not playing with you', 'Don’t come closer!'], ['Hmph, reste loin', 'Encore toi…', 'Je joue pas avec toi', 'Approche pas !']),
    friend:  L(['{name}！一起玩吧～', '找到你啦 {name}', '{name} 你今天好可爱', '跟 {name} 待着最开心'], ['{name}! Let’s play~', 'Found you, {name}', '{name}, you look cute today', 'Best spot: next to {name}'], ['{name} ! On joue~', 'Trouvé·e, {name}', '{name}, t’es trop mignon·ne', 'Je suis bien à côté de {name}']),
    share:   L(['给你一半～', '这块饼干……一起吃？', '好吧，分你'], ['Half for you~', 'This cookie… share?', 'Fine, have some'], ['La moitié pour toi~', 'Ce biscuit… on partage ?', 'Bon, prends-en']),
    bondUp:  L(['{name} 好像……没那么讨厌了', '饼干还挺好吃的', '下次再一起吃？'], ['{name} is… not so bad', 'That cookie was nice', 'Share again sometime?'], ['{name} est… pas si terrible', 'Il était bon, ce biscuit', 'On repartage un jour ?']),
    madeUp:  L(['我们和好啦！', '以后就是好朋友了', '原来 {name} 这么好'], ['We made up!', 'Friends from now on', '{name} is actually great'], ['On s’est réconciliés !', 'Amis pour de bon', '{name} est vraiment chouette']),
    annoyed: L(['别戳啦！', '哼，不理你了', '我要生气了哦'], ['Stop poking!', 'Hmph, not talking to you', 'I’m getting grumpy'], ['Arrête de me piquer !', 'Hmph, je boude', 'Je vais me fâcher']),
    flee:    L(['别过来～', '我躲一下', '追不到～'], ['Stay back~', 'Hiding!', 'Can’t catch me~'], ['Reste là~', 'Je me cache !', 'Tu m’attraperas pas~']),
    forgive: L(['好啦，原谅你了', '那……抱一下？'], ['Okay, I forgive you', 'Hug… maybe?'], ['Bon, je te pardonne', 'Un câlin… peut-être ?']),
    steal:   L(['嘿嘿，鼠标是我的了！', '叼走咯～', '借我玩一下！'], ['Hehe, your mouse is mine!', 'Got it~', 'Lemme borrow this!'], ['Hihi, ta souris est à moi !', 'Attrapée~', 'Je te l’emprunte !']),
    drop:    L(['还给你～', '玩够啦'], ['Here you go~', 'Done playing'], ['Tiens, je te la rends~', 'J’ai fini de jouer']),
    lost:    L(['哎呀被抢回去了', '好吧好吧'], ['Aw, you got it back', 'Fine, fine'], ['Oh, tu l’as récupérée', 'Bon, d’accord']),
    caught:  L(['被你抓到了！', '你好快！'], ['You caught me!', 'You’re fast!'], ['Attrapé·e !', 'T’es rapide !']),
    escaped: L(['哈哈你没抓到～'], ['Haha, missed me~'], ['Haha, raté~']),
    pet:     L(['好舒服～', '再摸摸～', '呼噜噜……'], ['So nice~', 'More pats~', 'Purrr…'], ['Trop bien~', 'Encore~', 'Rrrr…']),
    hungry:  L(['肚子咕咕叫了……双击喂我块饼干？'], ['My tummy’s rumbling… double-click for a cookie?'], ['Mon ventre gargouille… double-clic pour un biscuit ?']),
    clock:   L(['现在 {h} 点整啦', '{h} 点了，休息一下眼睛？'], ['It’s {h} o’clock', '{h} o’clock. Rest your eyes?'], ['Il est {h} h', '{h} h. Repose tes yeux ?']),
    hug:     L(['抱抱！', '给你一个熊抱'], ['Hug!', 'Bear hug for you'], ['Câlin !', 'Un gros câlin d’ours']),
    peek:    L(['嘿！', '找到我了吗？'], ['Boo!', 'Found me?'], ['Coucou !', 'Tu m’as trouvé·e ?']),
    lucky:   L(['✦ 今天的幸运是你的', '✦ 好事要发生啦'], ['✦ Today’s luck is yours', '✦ Something good is coming'], ['✦ La chance est à toi aujourd’hui', '✦ Il va t’arriver un truc bien']),
    spray:   L(['噗——给你降降温', '洗个澡！'], ['Pfff— cooling you down', 'Bath time!'], ['Pfff— je te rafraîchis', 'C’est l’heure du bain !']),
    standup: L(['（站起来变大！）', '吓唬你！'], ['(stands up tall!)', 'Rawr!'], ['(se dresse !)', 'Grrr !']),
    night:   L(['好困……我先睡啦', '晚安～明天见', '到我睡觉的时间了'], ['So sleepy… night night', 'Good night~ see you tomorrow', 'It’s my bedtime'], ['Trop sommeil… bonne nuit', 'Bonne nuit~ à demain', 'C’est l’heure de dodo']),
    morning: L(['早安！我睡醒啦', '睡得好香～'], ['Morning! I’m up', 'Slept so well~'], ['Bon matin ! Je suis réveillé·e', 'J’ai trop bien dormi~']),
    groggy:  L(['嗯……？我还要睡……', '好困……别闹', '（揉眼睛）几点了……'], ['Hm…? Five more minutes…', 'So sleepy… stop it', '(rubs eyes) What time is it…'], ['Hein… ? Encore cinq minutes…', 'Trop sommeil… arrête', '(se frotte les yeux) Il est quelle heure…']),
    owl:     L(['夜猫子出动！', '晚上才是我的时间', '你也还没睡？那我陪你'], ['Night owl mode on!', 'Nights are my thing', 'You’re up too? I’ll keep you company'], ['Mode oiseau de nuit !', 'La nuit, c’est mon moment', 'Toi aussi tu veilles ? Je te tiens compagnie']),
    visit:   L(['我来串个门，只能待 30 秒哦', '借住 30 秒！'], ['Just visiting, I can only stay 30 seconds', 'Here for 30 seconds!'], ['Je passe juste, 30 secondes seulement', 'Là pour 30 secondes !']),
    visit10: L(['还有 10 秒就要走啦……'], ['10 seconds left…'], ['Plus que 10 secondes…']),
    bye:     L(['我要回家啦～拆到我就能一直陪你', '下次见！带我回家好不好？'], ['Time to go home~ get me in a box and I’ll stay', 'See you! Take me home someday?'], ['Je rentre~ trouve-moi dans une boîte et je reste', 'À bientôt ! Tu me ramènes un jour ?']),
    zoom:    L(['冲呀——', '停不下来！'], ['Zoom zoom—', 'Can’t stop!'], ['Vrouuum—', 'Je peux pas m’arrêter !'])
  };

  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  root.BDD_TRAITS = {
    of: function (id) { var t = T[id] || {}; var o = {}; for (var k in DEF) o[k] = k in t ? t[k] : DEF[k]; return o; },
    // 现在是不是它的睡觉时间（夜猫子永远不是）
    asleep: function (id, d) {
      var b = this.of(id).bed; if (!b) return false;
      var h = (d || new Date()).getHours() + (d || new Date()).getMinutes() / 60;
      return b[0] > b[1] ? (h >= b[0] || h < b[1]) : (h >= b[0] && h < b[1]);
    },
    nightOwl: function (id) { return !this.of(id).bed; },
    talk: function (id, lang) {           // 随机挑一个这只布兜兜会聊的话题
      var t = this.of(id), list = [];
      t.talk.forEach(function (k) { (TALKS[k] || []).forEach(function (x) { list.push(x); }); });
      var x = pick(list.length ? list : TALKS.day), l = lang || 'fr';
      return { q: x.q[l] || x.q.fr, a: x.a.map(function (a) { return { t: a.t[l] || a.t.fr, r: a.r[l] || a.r.fr, m: a.m }; }) };
    },
    // 天生合得来 / 合不来（1 / -1 / 0）。合不来的一起分饼干几次就能和好（桌宠里记次数）
    rel: function (a, b) {
      if (a === b) return 1;
      var k = a < b ? a + '|' + b : b + '|' + a;
      return REL[k] || 0;
    },
    say: function (k, lang, vars) {
      var s = SAY[k]; if (!s) return '';
      var v = pick(s[lang] || s.fr);
      if (vars) for (var n in vars) v = v.replace('{' + n + '}', vars[n]);
      return v;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
