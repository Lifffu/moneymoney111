/* ============================================================
 *  小崽资料 + 测试题目（中文 / English / Français）
 *  想改文案、改名字，直接改这里。每段文字都有 zh / en / fr 三个版本。
 * ============================================================ */

// 四个「小崽维度」（灵感类似 MBTI，但是我们自己的体系）
// left / right 是题目里用的内部字母，用户看不到
window.DIMENSIONS = [
  { key: 'EI', left: 'E', right: 'I',
    name: { zh: '能量', en: 'Energy', fr: 'Énergie' },
    leftName: { zh: '热闹派', en: 'Social', fr: 'Sociable' },
    rightName: { zh: '宅宅派', en: 'Homebody', fr: 'Casanier' } },
  { key: 'SN', left: 'S', right: 'N',
    name: { zh: '脑回路', en: 'Mind', fr: 'Esprit' },
    leftName: { zh: '务实派', en: 'Practical', fr: 'Pratique' },
    rightName: { zh: '幻想派', en: 'Dreamer', fr: 'Rêveur' } },
  { key: 'TF', left: 'T', right: 'F',
    name: { zh: '内心', en: 'Heart', fr: 'Cœur' },
    leftName: { zh: '理智派', en: 'Logical', fr: 'Logique' },
    rightName: { zh: '心软派', en: 'Softie', fr: 'Sensible' } },
  { key: 'JP', left: 'J', right: 'P',
    name: { zh: '节奏', en: 'Rhythm', fr: 'Rythme' },
    leftName: { zh: '计划派', en: 'Planner', fr: 'Planifié' },
    rightName: { zh: '随缘派', en: 'Go-with-the-flow', fr: 'Spontané' } }
];

// 14 只常规小崽（另有 3 款隐藏款在文件最下面，合计 17 款）
// profile = 这只小崽在四个维度上的位置 [能量, 脑回路, 内心, 节奏]
//   1 = 偏左（热闹 / 务实 / 理智 / 计划），-1 = 偏右（宅 / 幻想 / 心软 / 随缘），0 = 都行
// 测试结束后，会把用户的得分和每只小崽比，选出最接近的那一只。
window.DOLLS = {
  dog: {
    img: 'images/dog.webp', profile: [1, -1, -1, -1], color: '#cfe1f7', partner: 'siamese',
    name: { zh: '白松露', en: 'White Truffle', fr: 'Truffe Blanche' },
    title: { zh: '灵感家', en: 'The Spark', fr: 'L\'Étincelle' },
    tagline: { zh: '群聊里那个永远在线的人', en: 'The one who’s always online in the group chat', fr: 'Toujours en ligne dans le groupe de discussion' },
    keywords: { zh: ['热情', '好奇', '创意', '善于社交'], en: ['Warm', 'Curious', 'Creative', 'Sociable'], fr: ['Chaleureux', 'Curieux', 'Créatif', 'Sociable'] },
    desc: {
      zh: '群聊冷了，是你把它捞起来的。你一天能冒出十个计划，真做完的大概一个半，但谁在乎，好玩就行。你对喜欢的东西会一头扎进去，对喜欢的人也是。朋友心情不好，第一个想找的通常是你。',
      en: 'When the group chat goes quiet, you’re the one who brings it back. You come up with ten plans a day and finish maybe one and a half, but honestly, the fun was in the planning. You dive headfirst into the things you like, and the people too. When a friend has a rough day, you’re usually the first one they text.',
      fr: 'Quand le groupe de discussion meurt, c’est toi qui le ressuscites. T’as dix plans par jour, t’en finis peut-être un et demi, mais bon, le fun était dans le plan. Tu plonges tête première dans ce que t’aimes, et dans les gens aussi. Quand un ami file pas, c’est souvent à toi qu’il écrit en premier.'
    },
    pros: { zh: ['冷场救星', '点子多到用不完', '真心，不装'], en: ['Fixes any awkward silence', 'Never out of ideas', 'Real, no act'], fr: ['Brise n’importe quel malaise', 'Jamais à court d’idées', 'Vrai, pas de façade'] },
    cons: { zh: ['三分钟热度', '计划改得比天气还快'], en: ['Hobbies last about a week', 'Plans change faster than the weather'], fr: ['Passions d’une semaine', 'Plans qui changent plus vite que la météo'] },
  },
  panda: {
    img: 'images/panda.webp', profile: [1, -1, -1, 1], color: '#e0dcf6', partner: 'duck',
    name: { zh: '芝麻', en: 'Sesame', fr: 'Sésame' },
    title: { zh: '领航者', en: 'The Guide', fr: 'Le Guide' },
    tagline: { zh: '朋友圈里那个“家长”', en: 'The friend group’s unofficial parent', fr: 'Le parent officieux de la gang' },
    keywords: { zh: ['领导力', '温暖', '感召力', '乐观'], en: ['Leader', 'Warm', 'Inspiring', 'Optimistic'], fr: ['Leader', 'Chaleureux', 'Inspirant', 'Optimiste'] },
    desc: {
      zh: '聚餐是你订的位，生日是你记的，谁最近不对劲，也是你先发现的。你喜欢看身边的人一点点变好，为此愿意多操一份心。只是你照顾了所有人，常常忘了问自己累不累。',
      en: 'You booked the restaurant, you remembered the birthday, and you were the first to notice someone was off. You like watching the people around you get a little better, and you’ll worry a bit extra to make that happen. You just forget to check whether you’re tired too.',
      fr: 'C’est toi qui as réservé le resto, toi qui as pensé à la fête, toi qui as remarqué que quelqu’un allait pas bien. T’aimes voir les gens autour de toi aller un peu mieux, et t’es prêt à t’inquiéter un peu plus pour ça. Tu oublies juste de vérifier si toi, t’es fatigué.'
    },
    pros: { zh: ['看得出谁不开心', '一句话能让人振作', '说到做到'], en: ['Notices when someone’s down', 'Knows what to say', 'Follows through'], fr: ['Voit quand quelqu’un file pas', 'Trouve les bons mots', 'Tient parole'] },
    cons: { zh: ['总把自己排最后', '“不”字很难说出口'], en: ['Puts themselves last', 'Can’t say no'], fr: ['Se met toujours en dernier', 'Incapable de dire non'] },
  },
  siamese: {
    img: 'images/siamese.webp', profile: [-1, -1, -1, 1], color: '#e8dccf', partner: 'dog',
    name: { zh: '摩卡', en: 'Mocha', fr: 'Moka' },
    title: { zh: '洞察者', en: 'The Seer', fr: 'Le Visionnaire' },
    tagline: { zh: '话不多，但什么都看在眼里', en: 'Doesn’t say much. Notices everything.', fr: 'Parle peu. Remarque tout.' },
    keywords: { zh: ['洞察力', '神秘感', '有原则', '深度思考'], en: ['Insightful', 'Mysterious', 'Principled', 'Deep thinker'], fr: ['Perspicace', 'Mystérieux', 'A des principes', 'Penseur profond'] },
    desc: {
      zh: '你话不多，但别人一开口，你大概就知道他想说什么。你对人挑，熟起来慢，可一旦认定了，就是很多年。你心里有一套很清楚的对错，世界不按这套来的时候，你会有点失望。',
      en: 'You don’t talk much, but you usually know where someone’s going before they finish the sentence. You’re picky about people and slow to warm up, but once you’re in, it’s for years. You carry a clear sense of right and wrong, and when the world ignores it, it gets to you.',
      fr: 'Tu parles peu, mais tu sais souvent où quelqu’un s’en va avant qu’il finisse sa phrase. T’es difficile avec le monde et lent à t’ouvrir, mais une fois que c’est fait, c’est pour des années. T’as un sens très clair du bien et du mal, et quand le monde l’ignore, ça te décourage.'
    },
    pros: { zh: ['直觉准得吓人', '很会听人说话', '对朋友特别长情'], en: ['Scarily good intuition', 'A real listener', 'Loyal for years'], fr: ['Intuition troublante', 'Sait vraiment écouter', 'Fidèle pour des années'] },
    cons: { zh: ['半夜想太多', '很难跟人交心'], en: ['Overthinks at 2 a.m.', 'Hard to open up'], fr: ['Réfléchit trop à 2 h du matin', 'Difficile à approcher'] },
  },
  husky: {
    img: 'images/husky.webp', profile: [1, -1, 1, -1], color: '#dfe5ee', partner: 'fox',
    name: { zh: '伯爵灰', en: 'Earl Grey', fr: 'Earl Grey' },
    title: { zh: '挑战者', en: 'The Maverick', fr: 'L\'Audacieux' },
    tagline: { zh: '“谁规定的？”', en: '“Says who?”', fr: '« Qui a dit ça ? »' },
    keywords: { zh: ['点子多', '行动力', '善辩', '精力充沛'], en: ['Inventive', 'Action-driven', 'Quick debater', 'Energetic'], fr: ['Inventif', 'Passe à l’action', 'Bon débatteur', 'Énergique'] },
    desc: {
      zh: '别人说“一直都是这么做的”，你第一反应是：为什么？你爱抬杠，不是为了赢，是觉得吵着吵着就能吵出新东西。点子来得快，耐心走得也快，重复的事会让你坐立难安。',
      en: 'When someone says “that’s how it’s always been done,” your first thought is: why? You argue for fun, not to win, but because good ideas tend to fall out of a decent argument. Ideas come fast, patience leaves fast, and anything repetitive makes you restless.',
      fr: 'Quand quelqu’un dit « on a toujours fait comme ça », ta première pensée c’est : pourquoi ? T’argumentes pour le plaisir, pas pour gagner, mais parce que les bonnes idées sortent souvent d’un bon débat. Les idées arrivent vite, la patience repart vite, et la routine te rend fou.'
    },
    pros: { zh: ['反应快', '敢试新东西', '嘴上功夫一流'], en: ['Quick on your feet', 'Not afraid to try', 'Wins most debates'], fr: ['Vif d’esprit', 'Ose essayer', 'Gagne presque tous les débats'] },
    cons: { zh: ['坐不住', '嘴比脑子快'], en: ['Can’t sit still', 'Mouth sometimes beats brain'], fr: ['Tient pas en place', 'La bouche va plus vite que la tête'] },
  },
  otter: {
    img: 'images/otter.webp', profile: [1, 1, -1, 1], color: '#f1dfc9', partner: 'bunny',
    name: { zh: '拿铁', en: 'Latte', fr: 'Latté' },
    title: { zh: '联结者', en: 'The Connector', fr: 'Le Rassembleur' },
    tagline: { zh: '你一来，人就齐了', en: 'Once you show up, everyone’s here', fr: 'T’arrives, et tout le monde est là' },
    keywords: { zh: ['贴心', '合群', '有条理', '沉稳'], en: ['Thoughtful', 'Social', 'Organized', 'Steady'], fr: ['Attentionné', 'Sociable', 'Organisé', 'Posé'] },
    desc: {
      zh: '你认识的人多到离谱，而且记得每个人的咖啡加不加糖。谁跟谁还没见过，你都想拉到一桌。你很在意大家处得好不好，有人闹别扭，你比当事人还着急。',
      en: 'You know a ridiculous number of people and remember how each of them takes their coffee. If two people haven’t met yet, you want them at the same table. You care a lot about everyone getting along. When two friends fight, you’re more stressed than they are.',
      fr: 'Tu connais un nombre ridicule de personnes, et tu te souviens comment chacune prend son café. Si deux personnes se connaissent pas encore, tu veux les asseoir à la même table. Tu tiens à ce que tout le monde s’entende. Quand deux amis se chicanent, t’es plus stressé qu’eux.'
    },
    pros: { zh: ['记人特别准', '会张罗', '让人有归属感'], en: ['Never forgets a face', 'Great host', 'Makes everyone feel included'], fr: ['N’oublie jamais un visage', 'Super hôte', 'Inclut tout le monde'] },
    cons: { zh: ['太在意别人的看法', '一个人待着会慌'], en: ['Cares too much what people think', 'Gets antsy alone'], fr: ['Trop soucieux de l’opinion des autres', 'Mal à l’aise seul'] },
  },
  fox: {
    img: 'images/fox.webp', profile: [-1, -1, 1, 1], color: '#f6d8bf', partner: 'husky',
    name: { zh: '枫糖', en: 'Maple', fr: 'Érable' },
    title: { zh: '策略家', en: 'The Strategist', fr: 'Le Stratège' },
    tagline: { zh: '别人还在想，你已经想好三步', en: 'Three moves ahead, quietly', fr: 'Trois coups d’avance, en silence' },
    keywords: { zh: ['聪明', '独立', '有野心', '高标准'], en: ['Clever', 'Independent', 'Ambitious', 'High standards'], fr: ['Futé', 'Indépendant', 'Ambitieux', 'Exigeant'] },
    desc: {
      zh: '做事之前，你会先在脑子里跑一遍，哪里会出问题，你早就看到了。闲聊让你觉得浪费时间，可聊到感兴趣的东西，你能一口气讲一个小时。你看起来冷，其实只是懒得解释。',
      en: 'Before you do anything, you run it in your head first, and you’ve already spotted where it’ll go wrong. Small talk feels like a waste of time, but get you on a topic you care about and you’ll talk for an hour. You come across as cold. Really, you just can’t be bothered explaining.',
      fr: 'Avant de faire quoi que ce soit, tu le simules dans ta tête, et t’as déjà vu où ça va accrocher. Le small talk, pour toi, c’est du temps perdu, mais lance-toi sur un sujet qui t’intéresse et tu parles une heure. T’as l’air froid. En vrai, t’as juste pas envie d’expliquer.'
    },
    pros: { zh: ['看得远', '效率高', '判断靠得住'], en: ['Sees the long game', 'Gets things done', 'Solid judgement'], fr: ['Voit loin', 'Efficace', 'Jugement solide'] },
    cons: { zh: ['看不惯低效率', '不太会说软话'], en: ['No patience for inefficiency', 'Bad at soft words'], fr: ['Peu de patience pour l’inefficacité', 'Pas doué pour les mots doux'] },
  },
  penguin: {
    img: 'images/penguin.webp', profile: [-1, 1, 1, 0], color: '#dde5f0', partner: 'piggy',
    name: { zh: '浓缩', en: 'Espresso', fr: 'Espresso' },
    title: { zh: '规划师', en: 'The Planner', fr: 'Le Planificateur' },
    tagline: { zh: '日历上每一格都有安排', en: 'Every square on the calendar is filled in', fr: 'Chaque case du calendrier est remplie' },
    keywords: { zh: ['稳重', '守时', '有责任心', '细节控'], en: ['Steady', 'Punctual', 'Responsible', 'Detail-lover'], fr: ['Posé', 'Ponctuel', 'Responsable', 'Souci du détail'] },
    desc: {
      zh: '出门前你会检查三遍钥匙，行李提前两天就收好。有人嫌你死板，但真出了事，大家第一个想到的还是你。你不爱说感受，你在乎一个人的方式，是默默帮他把事情办好。',
      en: 'You check your keys three times before leaving and pack two days early. People call you rigid, but when something actually goes wrong, you’re the first one they call. You’re not big on talking about feelings. Your way of caring is quietly getting things done for someone.',
      fr: 'Tu vérifies tes clés trois fois avant de partir et tu fais ta valise deux jours d’avance. On te trouve rigide, mais quand ça va vraiment mal, c’est toi qu’on appelle en premier. T’es pas du genre à parler de tes émotions. Ta façon d’aimer, c’est de régler les choses pour l’autre, sans bruit.'
    },
    pros: { zh: ['靠谱', '准时', '交给你就放心'], en: ['Reliable', 'Always on time', 'Safe pair of hands'], fr: ['Fiable', 'Toujours à l’heure', 'On peut te confier n’importe quoi'] },
    cons: { zh: ['计划被打乱会烦', '不太会表达感情'], en: ['Hates last-minute changes', 'Feelings stay inside'], fr: ['Déteste les changements de dernière minute', 'Garde ses émotions pour soi'] },
  },
  teddy: {
    img: 'images/teddy.webp', profile: [-1, 1, -1, 1], color: '#efe0d0', partner: 'monkey',
    name: { zh: '可可', en: 'Cocoa', fr: 'Cacao' },
    title: { zh: '守护者', en: 'The Protector', fr: 'Le Protecteur' },
    tagline: { zh: '你随口说的小事，它都记得', en: 'Remembers every little thing you said', fr: 'Se souvient de chaque petite chose que tu dis' },
    keywords: { zh: ['温暖', '细心', '忠诚', '安全感'], en: ['Warm', 'Attentive', 'Loyal', 'Comforting'], fr: ['Chaleureux', 'Attentif', 'Loyal', 'Rassurant'] },
    desc: {
      zh: '朋友随口提过一句喜欢什么，下次见面，你就把它带来了。你很少主动讲自己的事，但别人需要的时候，你总是刚好在。你最大的问题是太好说话，受了委屈也不吭声。',
      en: 'A friend mentions once that they like something, and next time you meet, you’ve brought it. You rarely talk about yourself, but somehow you’re always there right when someone needs you. Biggest problem: you’re too easygoing, and you swallow things that hurt.',
      fr: 'Un ami dit une fois qu’il aime quelque chose, et la fois suivante, tu le lui apportes. Tu parles rarement de toi, mais t’es toujours là pile quand quelqu’un en a besoin. Ton plus gros défaut : t’es trop accommodant, et tu ravales ce qui te fait mal.'
    },
    pros: { zh: ['细心', '温柔', '说过的话都记得'], en: ['Thoughtful', 'Gentle', 'Remembers everything'], fr: ['Attentionné', 'Doux', 'Se souvient de tout'] },
    cons: { zh: ['受了委屈不说', '很难拒绝别人'], en: ['Keeps hurt to themselves', 'Struggles to say no'], fr: ['Garde sa peine pour soi', 'A du mal à dire non'] },
  },
  redpanda: {
    img: 'images/redpanda.webp', profile: [-1, -1, 1, -1], color: '#f6d6c2', partner: 'elephant',
    name: { zh: '肉桂', en: 'Cinnamon', fr: 'Cannelle' },
    title: { zh: '思考者', en: 'The Thinker', fr: 'Le Penseur' },
    tagline: { zh: '脑子一直在后台运行', en: 'Brain always running in the background', fr: 'Le cerveau toujours en arrière-plan' },
    keywords: { zh: ['好奇', '善思考', '独特', '创新'], en: ['Curious', 'Thinker', 'One of a kind', 'Innovative'], fr: ['Curieux', 'Penseur', 'Unique', 'Innovant'] },
    desc: {
      zh: '你能为一个奇怪的问题查资料查到凌晨三点，第二天也说不清为什么要查。你想知道事情到底是怎么运作的，“大家都这么说”对你没什么说服力。别人以为你在走神，其实你只是在想别的。',
      en: 'You’ll research a weird question until 3 a.m. and the next day you can’t explain why. You want to know how things actually work, and “everyone says so” doesn’t convince you. People think you’re zoning out. You’re just thinking about something else.',
      fr: 'Tu peux fouiller une question bizarre jusqu’à 3 h du matin, et le lendemain, impossible d’expliquer pourquoi. Tu veux comprendre comment les choses marchent vraiment, et « tout le monde le dit » te convainc pas. On pense que t’es dans la lune. Tu penses juste à autre chose.'
    },
    pros: { zh: ['好奇心无底', '想问题很透', '不随大流'], en: ['Bottomless curiosity', 'Thinks things through', 'Doesn’t follow the crowd'], fr: ['Curiosité sans fond', 'Va au fond des choses', 'Suit pas le troupeau'] },
    cons: { zh: ['消息老忘回', '想得多，做得少'], en: ['Forgets to reply', 'More thinking than doing'], fr: ['Oublie de répondre', 'Pense plus qu’il agit'] },
  },
  elephant: {
    img: 'images/elephant.webp', profile: [1, 0, 1, 1], color: '#dbe2ef', partner: 'redpanda',
    name: { zh: '蓝莓', en: 'Blueberry', fr: 'Bleuet' },
    title: { zh: '掌舵人', en: 'The Captain', fr: 'Le Capitaine' },
    tagline: { zh: '有你在，事情乱不了', en: 'With you around, nothing falls apart', fr: 'Avec toi, rien ne déraille' },
    keywords: { zh: ['领导力', '果断', '记忆力超群', '执行力'], en: ['Leader', 'Decisive', 'Amazing memory', 'Gets it done'], fr: ['Leader', 'Décidé', 'Mémoire d’éléphant', 'Passe à l’action'] },
    desc: {
      zh: '小组作业里，分工表是你做的，最后熬夜收尾的也是你。你说话直，不绕弯子，听起来有时有点凶，但大家知道你只是想把事办好。答应过的事你不会忘，别人答应你的，你也不会忘。',
      en: 'In every group project, you made the task list, and you stayed up to finish it. You’re direct and don’t sugarcoat, which can sound a bit harsh, but everyone knows you just want it done right. You never forget a promise you made, or one someone made to you.',
      fr: 'Dans chaque travail d’équipe, c’est toi qui as fait la liste des tâches, et toi qui as veillé tard pour finir. T’es direct, tu tournes pas autour du pot, ce qui peut sonner un peu sec, mais tout le monde sait que tu veux juste que ce soit bien fait. T’oublies jamais une promesse, ni les tiennes ni celles qu’on t’a faites.'
    },
    pros: { zh: ['执行力强', '说话算数', '关键时候扛得住'], en: ['Gets it done', 'Keeps their word', 'Steps up under pressure'], fr: ['Passe à l’action', 'Tient parole', 'Solide sous pression'] },
    cons: { zh: ['有点急性子', '总觉得自己的办法最好'], en: ['A bit impatient', 'Thinks their way is best'], fr: ['Un peu impatient', 'Pense que sa méthode est la meilleure'] },
  },
  piggy: {
    img: 'images/piggy.webp', profile: [1, 1, -1, -1], color: '#f9dada', partner: 'penguin',
    name: { zh: '草莓', en: 'Strawberry', fr: 'Fraise' },
    title: { zh: '生活家', en: 'The Bon Vivant', fr: 'Le Bon Vivant' },
    tagline: { zh: '今天开心最重要，明天再说', en: 'Fun today. Tomorrow can wait.', fr: 'Le fun d’aujourd’hui d’abord. Demain attendra.' },
    keywords: { zh: ['开朗', '美食家', '活在当下', '有感染力'], en: ['Cheerful', 'Foodie', 'Lives in the moment', 'Magnetic'], fr: ['Joyeux', 'Gourmand', 'Vit l’instant', 'Rayonnant'] },
    desc: {
      zh: '你知道城里哪家甜品店最好吃，哪条街周末有市集。你对生活胃口很好，衣服、音乐、吃的，什么都想试一下。你能把一个普通的周二晚上过成节日，就是钱包常常不太同意。',
      en: 'You know the best dessert spot in town and which street has a market on weekends. You’ve got a big appetite for life: clothes, music, food, you’ll try anything once. You can make a regular Tuesday night feel like a holiday. Your bank account doesn’t always agree.',
      fr: 'Tu connais la meilleure pâtisserie en ville et la rue où il y a un marché la fin de semaine. T’as un gros appétit pour la vie : vêtements, musique, bouffe, tu essaies tout au moins une fois. Tu peux transformer un mardi soir ordinaire en fête. Ton compte de banque est pas toujours d’accord.'
    },
    pros: { zh: ['会生活', '气氛担当', '活在当下'], en: ['Knows how to live', 'Brings the vibe', 'Lives in the moment'], fr: ['Sait vivre', 'Met l’ambiance', 'Vit le moment présent'] },
    cons: { zh: ['存不住钱', '不爱想太远的事'], en: ['Money doesn’t stay long', 'Hates thinking too far ahead'], fr: ['L’argent reste pas longtemps', 'Déteste penser trop loin'] },
  },
  duck: {
    img: 'images/duck.webp', profile: [-1, -1, -1, -1], color: '#fbf0c2', partner: 'panda',
    name: { zh: '柠檬', en: 'Lemon', fr: 'Citron' },
    title: { zh: '理想家', en: 'The Idealist', fr: 'L\'Idéaliste' },
    tagline: { zh: '心里有个只有自己知道的小世界', en: 'A whole little world only you know about', fr: 'Un petit monde que toi seul connais' },
    keywords: { zh: ['温柔', '理想主义', '想象力', '治愈'], en: ['Gentle', 'Idealist', 'Imaginative', 'Comforting'], fr: ['Doux', 'Idéaliste', 'Imaginatif', 'Réconfortant'] },
    desc: {
      zh: '你耳机里的歌，比你说出口的话多得多。一部电影能让你难过好几天，路边一朵花也能让你开心一下午。你心里装了很多东西，只是不常讲，怕讲了别人也不懂。',
      en: 'Your playlists say more than you ever say out loud. A movie can make you sad for days, and a flower on the sidewalk can make your whole afternoon. There’s a lot going on inside. You just don’t share it often, partly because you worry no one will get it.',
      fr: 'Tes listes de lecture en disent plus que tout ce que tu dis à voix haute. Un film peut te rendre triste pendant des jours, et une fleur sur le trottoir peut faire ta journée. Il se passe beaucoup de choses en dedans. Tu les partages pas souvent, un peu par peur qu’on comprenne pas.'
    },
    pros: { zh: ['特别能共情', '有自己的审美', '对喜欢的事很执着'], en: ['Feels deeply with others', 'Has their own taste', 'Loyal to what they love'], fr: ['Grande empathie', 'A ses propres goûts', 'Fidèle à ce qu’il aime'] },
    cons: { zh: ['容易内耗', '现实总让你有点失望'], en: ['Gets stuck in their head', 'Reality often disappoints'], fr: ['Se perd dans sa tête', 'La réalité déçoit souvent'] },
  },
  bunny: {
    img: 'images/bunny.webp', profile: [-1, 1, -1, -1], color: '#f8dcd6', partner: 'otter',
    name: { zh: '蜜桃', en: 'Peach', fr: 'Pêche' },
    title: { zh: '美学家', en: 'The Aesthete', fr: 'L\'Esthète' },
    tagline: { zh: '相册里全是光线很好的照片', en: 'Camera roll full of good lighting', fr: 'Une pellicule pleine de belle lumière' },
    keywords: { zh: ['审美', '随和', '活在当下', '清新'], en: ['Great taste', 'Easygoing', 'Lives in the moment', 'Fresh'], fr: ['Bon goût', 'Facile à vivre', 'Vit le moment présent', 'Frais'] },
    desc: {
      zh: '你的相册里全是天空、影子和咖啡杯。你不爱解释自己，更愿意让做出来的东西说话：一张照片，一身搭配，房间的一个角落。你很温和，但有自己的底线，被踩到了会默默走开。',
      en: 'Your camera roll is all skies, shadows and coffee cups. You don’t like explaining yourself. You’d rather let the things you make do the talking: a photo, an outfit, one corner of your room. You’re gentle, but you have lines, and if someone crosses one you’ll quietly walk away.',
      fr: 'Ta pellicule, c’est juste des ciels, des ombres et des tasses de café. T’aimes pas t’expliquer. Tu préfères laisser parler ce que tu fais : une photo, un kit, un coin de ta chambre. T’es doux, mais t’as tes limites, et si quelqu’un en franchit une, tu t’en vas sans bruit.'
    },
    pros: { zh: ['审美在线', '温柔不强势', '活得很真'], en: ['Great eye', 'Gentle, never pushy', 'True to yourself'], fr: ['L’œil pour le beau', 'Doux, jamais insistant', 'Fidèle à soi-même'] },
    cons: { zh: ['不爱做计划', '有事闷在心里'], en: ['Hates making plans', 'Bottles things up'], fr: ['Déteste planifier', 'Garde tout en dedans'] },
  },
  monkey: {
    img: 'images/monkey.webp', profile: [1, 1, 1, -1], color: '#f0e0cc', partner: 'teddy',
    name: { zh: '焦糖', en: 'Caramel', fr: 'Caramel' },
    title: { zh: '行动派', en: 'The Go-Getter', fr: 'Le Fonceur' },
    tagline: { zh: '想到了，人已经在路上了', en: 'Thought of it? Already on the way.', fr: 'T’y as pensé ? T’es déjà en route.' },
    keywords: { zh: ['机敏', '行动派', '爱冒险', '外向'], en: ['Quick-witted', 'Doer', 'Adventurous', 'Outgoing'], fr: ['Vif', 'Fonceur', 'Aventurier', 'Extraverti'] },
    desc: {
      zh: '大家还在群里讨论去不去，你已经到了。你喜欢动手，不喜欢开会；喜欢试一试，不喜欢想太久。出了状况你反而最冷静，因为随机应变正是你最擅长的。',
      en: 'While everyone’s still debating in the group chat, you’ve already arrived. You’d rather do than discuss, try than overthink. When things go sideways you’re weirdly the calmest one, because improvising is what you do best.',
      fr: 'Pendant que tout le monde débat encore dans le groupe, toi t’es déjà arrivé. Tu préfères faire plutôt que jaser, essayer plutôt que trop réfléchir. Quand ça dérape, t’es bizarrement le plus calme, parce qu’improviser, c’est ta spécialité.'
    },
    pros: { zh: ['行动快', '临场反应好', '胆子大'], en: ['Fast mover', 'Great in a pinch', 'Bold'], fr: ['Agit vite', 'Excellent sous pression', 'Audacieux'] },
    cons: { zh: ['没耐心', '先做再说，常常后悔'], en: ['Zero patience', 'Acts first, regrets later'], fr: ['Zéro patience', 'Agit d’abord, regrette après'] },
  }

};

// 题目：每个维度 5 题。a / b 的 v 表示选中后往哪一边加分
window.QUESTIONS = [
  { q: { zh: '周末终于到了，你的充电方式是？', en: 'The weekend is finally here. How do you recharge?', fr: 'Enfin la fin de semaine ! Comment tu recharges tes batteries ?' },
    a: { v: 'E', zh: '约上朋友出门浪一整天', en: 'Go out with friends all day', fr: 'Sortir avec des amis toute la journée' },
    b: { v: 'I', zh: '窝在被窝里，谁也别来找我', en: 'Stay under the blanket — do not disturb', fr: 'Rester sous la couette, ne pas déranger' } },
  { q: { zh: '拆一个新盲盒之前，你在想什么？', en: 'Before opening a new blind box, what are you thinking?', fr: 'Avant d’ouvrir une boîte mystère, tu penses à quoi ?' },
    a: { v: 'S', zh: '这一款的布料和做工会怎么样', en: 'How the fabric and stitching will look', fr: 'À la qualité du tissu et des coutures' },
    b: { v: 'N', zh: '脑补它会是什么性格、有什么故事', en: 'What its personality and story might be', fr: 'À sa personnalité et à son histoire' } },
  { q: { zh: '朋友哭着跟你说失恋了，你的第一句话是？', en: 'A friend is crying over a breakup. What do you say first?', fr: 'Un ami pleure après une rupture. Tu dis quoi en premier ?' },
    a: { v: 'T', zh: '“怎么回事？我们来分析一下问题出在哪”', en: '“What happened? Let’s figure out what went wrong.”', fr: '« Qu’est-ce qui s’est passé ? Analysons ce qui a cloché. »' },
    b: { v: 'F', zh: '先抱抱：“想哭就哭出来吧”', en: 'A big hug first: “Let it all out.”', fr: 'Un gros câlin d’abord : « Laisse sortir tout ça. »' } },
  { q: { zh: '出去旅行，你的风格是？', en: 'What’s your travel style?', fr: 'Quel est ton style en voyage ?' },
    a: { v: 'J', zh: '提前做好攻略，每天几点去哪都安排好', en: 'A full itinerary, planned hour by hour', fr: 'Un itinéraire complet, planifié heure par heure' },
    b: { v: 'P', zh: '买好票就出发，走到哪算哪', en: 'Book the ticket and see where the day takes me', fr: 'Réserver le billet et voir où la journée me mène' } },

  { q: { zh: '走进一个全是陌生人的派对，你会？', en: 'You walk into a party full of strangers. You…', fr: 'Tu arrives à une fête où tu ne connais personne. Tu…' },
    a: { v: 'E', zh: '主动搭话，十分钟交到新朋友', en: 'Start chatting and make a friend in ten minutes', fr: 'Lances la conversation et te fais un ami en dix minutes' },
    b: { v: 'I', zh: '找个角落先观察，等熟人来救我', en: 'Find a corner and wait for someone I know', fr: 'Trouves un coin et attends quelqu’un que tu connais' } },
  { q: { zh: '让你描述一只小熊玩偶，你会说？', en: 'Describe a teddy bear plushie. You’d say…', fr: 'Décris un ourson en peluche. Tu dirais…' },
    a: { v: 'S', zh: '棕色、圆耳朵、碎花肚兜、巴掌大', en: 'Brown, round ears, floral bib, palm-sized', fr: 'Brun, oreilles rondes, bavoir fleuri, de la taille d’une main' },
    b: { v: 'N', zh: '像一个刚睡醒、还想赖床的小朋友', en: 'Like a kid who just woke up and wants five more minutes', fr: 'Comme un enfant qui vient de se réveiller et veut cinq minutes de plus' } },
  { q: { zh: '做重要决定的时候，你更依赖？', en: 'When making a big decision, you rely on…', fr: 'Pour une grande décision, tu te fies à…' },
    a: { v: 'T', zh: '列利弊清单，理性最重要', en: 'A pros-and-cons list — logic first', fr: 'Une liste de pour et de contre : la logique d’abord' },
    b: { v: 'F', zh: '听内心的感觉，开心最重要', en: 'My gut feeling — happiness first', fr: 'Mon intuition : le bonheur d’abord' } },
  { q: { zh: '你的书桌 / 房间通常是？', en: 'Your desk or room is usually…', fr: 'Ton bureau ou ta chambre est généralement…' },
    a: { v: 'J', zh: '东西各有其位，整整齐齐', en: 'Neat — everything has its place', fr: 'Bien rangé : chaque chose à sa place' },
    b: { v: 'P', zh: '乱中有序，只有我知道东西在哪', en: 'Organized chaos — only I know where things are', fr: 'Un chaos organisé : moi seul sais où sont les choses' } },

  { q: { zh: '手机响了，是一个不太熟的人打来的电话？', en: 'Your phone rings — it’s someone you barely know.', fr: 'Ton téléphone sonne : c’est quelqu’un que tu connais à peine.' },
    a: { v: 'E', zh: '直接接，聊就聊呗', en: 'Pick up — why not?', fr: 'Tu réponds, pourquoi pas ?' },
    b: { v: 'I', zh: '盯着它响完，再发消息问“有什么事吗”', en: 'Let it ring, then text “what’s up?”', fr: 'Tu laisses sonner, puis tu textes « quoi de neuf ? »' } },
  { q: { zh: '发呆的时候，你更常想的是？', en: 'When you daydream, you usually think about…', fr: 'Quand tu rêvasses, tu penses surtout à…' },
    a: { v: 'S', zh: '晚饭吃什么、明天要做的事', en: 'What’s for dinner and tomorrow’s to-do list', fr: 'Au souper et à ta liste de choses à faire demain' },
    b: { v: 'N', zh: '如果玩偶半夜会动，它们会去哪玩', en: 'Where plushies would go if they came alive at night', fr: 'Où iraient les peluches si elles s’animaient la nuit' } },
  { q: { zh: '朋友穿了一件不太好看的新衣服，问你意见？', en: 'A friend asks your opinion on a new outfit that doesn’t suit them.', fr: 'Un ami te demande ton avis sur une tenue qui ne lui va pas.' },
    a: { v: 'T', zh: '实话实说：换一件会更好看', en: 'Be honest: another one would look better', fr: 'Être honnête : une autre lui irait mieux' },
    b: { v: 'F', zh: '找个优点夸夸：“这颜色好衬你！”', en: 'Find something nice: “That colour suits you!”', fr: 'Trouver un compliment : « Cette couleur te va bien ! »' } },
  { q: { zh: '有一个下周五截止的任务，你会？', en: 'You have a task due next Friday. You…', fr: 'Tu as un travail à remettre vendredi prochain. Tu…' },
    a: { v: 'J', zh: '尽早开始，提前搞定才安心', en: 'Start early — finishing ahead feels great', fr: 'Commences tôt : finir en avance, ça rassure' },
    b: { v: 'P', zh: '周四晚上，灵感和肾上腺素一起爆发', en: 'Thursday night, when inspiration and adrenaline kick in', fr: 'Jeudi soir, quand l’inspiration et l’adrénaline arrivent' } },

  { q: { zh: '遇到超开心的事，你的第一反应是？', en: 'Something amazing happens. Your first reaction?', fr: 'Il t’arrive un truc génial. Ta première réaction ?' },
    a: { v: 'E', zh: '马上分享到群里和朋友圈', en: 'Share it in every group chat right away', fr: 'Le partager tout de suite dans tous les groupes' },
    b: { v: 'I', zh: '自己偷偷乐很久，只告诉最亲的人', en: 'Smile about it quietly and tell only my closest people', fr: 'En sourire en silence et le dire seulement à mes proches' } },
  { q: { zh: '学一样新东西，你更喜欢？', en: 'When learning something new, you prefer…', fr: 'Pour apprendre quelque chose de nouveau, tu préfères…' },
    a: { v: 'S', zh: '有具体步骤，一步一步跟着来', en: 'Clear steps to follow one by one', fr: 'Des étapes claires à suivre une par une' },
    b: { v: 'N', zh: '先弄懂原理，再自己摸索', en: 'Understand the big idea, then figure it out myself', fr: 'Comprendre le principe, puis explorer par moi-même' } },
  { q: { zh: '刷到网上的争吵，你更在意？', en: 'You see an argument online. You care more about…', fr: 'Tu tombes sur une dispute en ligne. Ce qui compte pour toi…' },
    a: { v: 'T', zh: '谁说得对，逻辑通不通', en: 'Who’s right and whether the logic holds', fr: 'Qui a raison et si la logique tient' },
    b: { v: 'F', zh: '有没有人被伤害，大家心情怎么样', en: 'Whether anyone got hurt and how people feel', fr: 'Si quelqu’un a été blessé et comment les gens se sentent' } },
  { q: { zh: '周末的计划被临时取消了，你？', en: 'Your weekend plans get cancelled last minute. You feel…', fr: 'Tes plans de fin de semaine sont annulés à la dernière minute. Tu…' },
    a: { v: 'J', zh: '有点烦，计划全被打乱了', en: 'Annoyed — my whole plan is ruined', fr: 'Es agacé : tout ton plan tombe à l’eau' },
    b: { v: 'P', zh: '没事！正好可以干点别的', en: 'Fine! Now I can do something else', fr: 'T’en fais pas : tu feras autre chose !' } },

  { q: { zh: '聚会散场，大家喊“走，下一场！”你？', en: 'The party’s ending and everyone shouts “Next stop!” You…', fr: 'La soirée finit et tout le monde crie « On continue ! » Tu…' },
    a: { v: 'E', zh: '走走走！我还能嗨', en: 'Let’s go! I’m just getting started', fr: 'Go ! Je ne fais que commencer' },
    b: { v: 'I', zh: '笑着说“我先撤啦”，然后飞奔回家', en: 'Smile, say “I’m heading out,” and rush home', fr: 'Souris, dis « j’y vais », et files à la maison' } },
  { q: { zh: '你更相信哪一个？', en: 'Which do you trust more?', fr: 'À quoi fais-tu le plus confiance ?' },
    a: { v: 'S', zh: '眼见为实，经验最靠谱', en: 'Seeing is believing — experience wins', fr: 'Je crois ce que je vois : l’expérience d’abord' },
    b: { v: 'N', zh: '直觉和灵感，第六感超准', en: 'Intuition — my sixth sense is spot on', fr: 'L’intuition : mon sixième sens ne se trompe pas' } },
  { q: { zh: '被别人批评了，你通常会？', en: 'When someone criticizes you, you usually…', fr: 'Quand on te critique, tu…' },
    a: { v: 'T', zh: '想想对方说得对不对，对就改', en: 'Check if they’re right — and fix it if so', fr: 'Vérifies s’ils ont raison, et tu corriges si c’est le cas' },
    b: { v: 'F', zh: '先难过一会儿，小委屈要消化好久', en: 'Feel hurt for a while — it takes time to digest', fr: 'Es triste un moment : il te faut du temps pour digérer' } },
  { q: { zh: '买盲盒这件事，你是哪一派？', en: 'When it comes to blind boxes, you are…', fr: 'Côté boîtes mystères, tu es plutôt…' },
    a: { v: 'J', zh: '先研究全系列，想好想抽哪一款', en: 'The researcher — I study the whole series first', fr: 'Le chercheur : j’étudie toute la collection avant' },
    b: { v: 'P', zh: '看到可爱就拆，惊喜才是灵魂', en: 'The impulse opener — the surprise is the whole point', fr: 'L’impulsif : la surprise, c’est tout l’intérêt' } }
];

// ============================================================
//  隐藏款（不参与测试结果，只能拆盒 + 刷 NFC 卡解锁）
//  tier: 'big' = 大隐藏, 'small' = 小隐藏
//  隐藏款是现有成品，不改颜色。图片用的是你提供的产品照片
// ============================================================
window.SECRETS = {
  secret_sheep: {
    tier: 'big', img: 'images/secret_lamb_white.webp', color: '#ece6f6', base: 'lamb',
    name: { zh: '棉花糖', en: 'Marshmallow', fr: 'Guimauve' },
    title: { zh: '孤品', en: 'The Rare One', fr: 'L’Exception' },
    tagline: { zh: '整个系列里，最难遇见的那一朵云', en: 'The hardest cloud to catch in the whole series', fr: 'Le nuage le plus difficile à attraper de toute la série' },
    desc: {
      zh: '整个系列里最难遇到的一只。它不吵不闹，也不太露面，一年里大半时间都待在云里。你能拆到它，大概是攒了很久的运气，今天一次用掉了。',
      en: 'The hardest one to find in the whole series. Quiet, rarely seen, spends most of the year up in the clouds. If you got this one, you probably saved up a lot of luck and just spent it all at once.',
      fr: 'La plus difficile à trouver de toute la série. Tranquille, rarement vue, elle passe la plupart de l’année dans les nuages. Si tu l’as eue, t’avais sûrement accumulé beaucoup de chance, et tu viens de tout dépenser d’un coup.'
    }
  },
  secret_cat: {
    tier: 'small', img: 'images/secret_calico.webp', color: '#f8ecc4', base: 'calico',
    name: { zh: '提拉米苏', en: 'Tiramisu', fr: 'Tiramisu' },
    title: { zh: '幸运符', en: 'The Lucky Charm', fr: 'Le Porte-bonheur' },
    tagline: { zh: '悄悄把好运留给你', en: 'Quietly leaving good luck with you', fr: 'Il te laisse un peu de chance, en douce' },
    desc: {
      zh: '在很多地方，三花猫都被当成好运的兆头。这只走路慢、睡得多，但该来的时候一定会来。抽到它的人，接下来一阵子运气应该都不会差。',
      en: 'In a lot of places, calico cats are considered good luck. This one walks slow and sleeps a lot, but it always shows up when it counts. Whoever pulls it should be in for a decent run of luck.',
      fr: 'Dans bien des endroits, le chat calico porte chance. Celui-ci marche lentement et dort beaucoup, mais il arrive toujours au bon moment. Celui qui le tire devrait avoir une belle série de chance.'
    }
  },
  secret_bunny: {
    tier: 'small', img: 'images/secret_bunny_pink.webp', color: '#f8dcd6', base: 'bunny',
    name: { zh: '玫瑰', en: 'Rose', fr: 'Rose' },
    title: { zh: '浪漫派', en: 'The Romantic', fr: 'Le Romantique' },
    tagline: { zh: '把日子过成一首小诗', en: 'Turning everyday life into a little poem', fr: 'Faire de chaque jour un petit poème' },
    desc: {
      zh: '耳朵里藏着一小片碎花，不凑近看发现不了。一封手写信能让它高兴好多天。它觉得，日子再普通，也值得认真过。',
      en: 'There’s a little patch of flowers hidden inside its ears. You’d miss it if you didn’t look closely. A handwritten letter can keep it happy for days. It thinks even an ordinary day deserves to be lived properly.',
      fr: 'Il y a un petit motif de fleurs caché dans ses oreilles. Faut regarder de près. Une lettre écrite à la main peut la rendre heureuse pendant des jours. Elle pense que même une journée ordinaire mérite d’être bien vécue.'
    }
  }
};
