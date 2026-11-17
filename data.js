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
    name: { zh: '糯米狗', en: 'Mochi Pup', fr: 'Chiot Mochi' },
    title: { zh: '快乐小太阳', en: 'Little Ray of Sunshine', fr: 'Petit rayon de soleil' },
    tagline: { zh: '走到哪里，哪里就有欢呼声', en: 'Wherever you go, the party follows', fr: 'Partout où tu vas, la fête suit' },
    keywords: { zh: ['热情', '好奇心爆棚', '点子王', '社交小达人'], en: ['Warm', 'Super curious', 'Idea machine', 'Social butterfly'], fr: ['Chaleureux', 'Super curieux', 'Plein d’idées', 'Papillon social'] },
    desc: {
      zh: '你就像那颗圆滚滚的黑鼻头，永远在嗅新鲜事。脑子里每天都有一百个点子在开派对，看到喜欢的人和事眼睛会发光。你的热情很有感染力，朋友们难过的时候总想来找你“充个电”。',
      en: 'Like that round little black nose, you’re always sniffing out something new. A hundred ideas throw a party in your head every day, and your eyes light up around the people and things you love. Your energy is contagious — friends come to you when they need a recharge.',
      fr: 'Comme ce petit nez noir tout rond, tu flaires toujours la nouveauté. Cent idées font la fête dans ta tête chaque jour, et tes yeux brillent devant ce que tu aimes. Ton enthousiasme est contagieux : tes amis viennent te voir quand ils ont besoin de recharger leurs batteries.'
    },
    pros: { zh: ['超强感染力', '创意无限', '真诚待人'], en: ['Contagious joy', 'Endless creativity', 'Genuine'], fr: ['Joie contagieuse', 'Créativité sans fin', 'Sincère'] },
    cons: { zh: ['三分钟热度', '计划总在变'], en: ['Short attention span', 'Plans always change'], fr: ['Vite lassé', 'Plans qui changent sans cesse'] }
  },
  panda: {
    img: 'images/panda.webp', profile: [1, -1, -1, 1], color: '#e0dcf6', partner: 'duck',
    name: { zh: '星星熊猫', en: 'Starry Panda', fr: 'Panda Étoilé' },
    title: { zh: '人见人爱主人公', en: 'Everyone’s Favourite Hero', fr: 'Le héros que tout le monde adore' },
    tagline: { zh: '天生自带聚光灯，也愿意为你点亮一盏', en: 'Born in the spotlight — and happy to share it', fr: 'Né sous les projecteurs, et heureux de les partager' },
    keywords: { zh: ['领导力', '暖心', '号召力', '大家的开心果'], en: ['Leader', 'Warm-hearted', 'Inspiring', 'Everyone’s sunshine'], fr: ['Leader', 'Cœur chaleureux', 'Inspirant', 'Le rayon de soleil du groupe'] },
    desc: {
      zh: '你是朋友圈里的国宝级人物，走到哪都被围着。你很会照顾大家的情绪，也乐于带着大家一起变好。肚子上的满天星，就是你想送给每个人的鼓励。',
      en: 'You’re a national treasure in your friend group — people gather wherever you go. You’re great at reading the room and love helping everyone grow. The stars on your tummy are the encouragement you want to give to everyone.',
      fr: 'Tu es un vrai trésor national dans ton groupe d’amis : tout le monde se rassemble autour de toi. Tu sens l’ambiance et tu aimes aider chacun à grandir. Les étoiles sur ton ventre, ce sont les encouragements que tu offres à tous.'
    },
    pros: { zh: ['超会鼓励人', '有号召力', '真心为别人好'], en: ['Great motivator', 'Natural leader', 'Truly cares'], fr: ['Super motivateur', 'Leader né', 'Se soucie vraiment des autres'] },
    cons: { zh: ['总把别人放第一', '不太会说“不”'], en: ['Always puts others first', 'Can’t say “no”'], fr: ['Pense aux autres avant soi', 'N’arrive pas à dire « non »'] }
  },
  siamese: {
    img: 'images/siamese.webp', profile: [-1, -1, -1, 1], color: '#e8dccf', partner: 'dog',
    name: { zh: '可可暹罗', en: 'Cocoa Siamese', fr: 'Siamois Cacao' },
    title: { zh: '神秘守望者', en: 'Mysterious Guardian', fr: 'Gardien mystérieux' },
    tagline: { zh: '一眼看穿，却温柔地不说破', en: 'Sees right through you — and kindly keeps it quiet', fr: 'Voit tout, mais le garde gentiment pour soi' },
    keywords: { zh: ['洞察力', '神秘感', '有原则', '深度思考'], en: ['Insightful', 'Mysterious', 'Principled', 'Deep thinker'], fr: ['Perspicace', 'Mystérieux', 'A des principes', 'Penseur profond'] },
    desc: {
      zh: '那双清澈的蓝眼睛，好像能看透人心。你话不多，但每一句都说到点子上。你有自己坚定的信念，愿意默默为在乎的人付出，是朋友眼中最靠谱的“树洞”。',
      en: 'Those clear blue eyes seem to read people’s hearts. You don’t talk much, but every word hits the mark. You hold strong beliefs, quietly give your all for the people you care about, and you’re the friend everyone trusts with their secrets.',
      fr: 'Ces yeux bleus limpides semblent lire dans les cœurs. Tu parles peu, mais chaque mot vise juste. Tu as des convictions solides, tu te donnes en silence pour ceux que tu aimes, et tu es l’ami à qui l’on confie tous ses secrets.'
    },
    pros: { zh: ['洞察人心', '有远见', '值得信赖'], en: ['Reads people well', 'Visionary', 'Trustworthy'], fr: ['Lit dans les cœurs', 'Visionnaire', 'Digne de confiance'] },
    cons: { zh: ['想太多', '不轻易敞开心扉'], en: ['Overthinks', 'Slow to open up'], fr: ['Réfléchit trop', 'Lent à s’ouvrir'] }
  },
  husky: {
    img: 'images/husky.webp', profile: [1, -1, 1, -1], color: '#dfe5ee', partner: 'fox',
    name: { zh: '二哈哈', en: 'Zoomie Husky', fr: 'Husky Zinzin' },
    title: { zh: '拆家冒险王', en: 'Chaos Adventurer', fr: 'Aventurier du chaos' },
    tagline: { zh: '规则？那是用来挑战的', en: 'Rules? Those are just suggestions', fr: 'Des règles ? Ce sont juste des suggestions' },
    keywords: { zh: ['脑洞大', '行动派', '爱辩论', '精力满格'], en: ['Wild ideas', 'Doer', 'Loves a debate', 'Fully charged'], fr: ['Idées folles', 'Fonceur', 'Aime débattre', 'Batterie pleine'] },
    desc: {
      zh: '你精力旺盛、反应超快，永远在找下一件好玩的事。别人还在犹豫，你已经冲出去了。你爱抬杠但不记仇，喜欢挑战一切“本来就该这样”的事——拆家，只是你探索世界的方式。',
      en: 'Full of energy and lightning-fast, you’re always hunting for the next fun thing. While others hesitate, you’re already out the door. You love a good argument but never hold a grudge, and you challenge every “that’s just how it is” — wrecking the house is simply how you explore the world.',
      fr: 'Plein d’énergie et vif comme l’éclair, tu cherches toujours la prochaine aventure. Pendant que les autres hésitent, tu es déjà parti. Tu adores argumenter mais tu ne gardes jamais rancune, et tu remets en question chaque « c’est comme ça » : mettre la maison sens dessus dessous, c’est ta façon d’explorer le monde.'
    },
    pros: { zh: ['反应快', '胆子大', '超有梗'], en: ['Quick thinker', 'Fearless', 'Hilarious'], fr: ['Esprit vif', 'Intrépide', 'Hilarant'] },
    cons: { zh: ['坐不住', '偶尔嘴比脑子快'], en: ['Can’t sit still', 'Mouth sometimes beats brain'], fr: ['Ne tient pas en place', 'Parle parfois avant de réfléchir'] }
  },
  otter: {
    img: 'images/otter.webp', profile: [1, 1, -1, 1], color: '#f1dfc9', partner: 'bunny',
    name: { zh: '奶盖獭', en: 'Latte Otter', fr: 'Loutre Latte' },
    title: { zh: '暖心小管家', en: 'Caring Organizer', fr: 'Organisateur au grand cœur' },
    tagline: { zh: '你的生日，我比你还先记住', en: 'I remember your birthday before you do', fr: 'Je me souviens de ton anniversaire avant toi' },
    keywords: { zh: ['贴心', '爱热闹', '组织者', '情绪稳定器'], en: ['Thoughtful', 'Loves company', 'Organizer', 'Calm anchor'], fr: ['Attentionné', 'Aime le monde', 'Organisateur', 'Pilier rassurant'] },
    desc: {
      zh: '你像会牵着手睡觉的小水獭，最怕身边的人落单。聚会是你张罗的，群消息是你回的，大家的口味你都记得。有你在的地方，总是热热闹闹、暖暖和和的。',
      en: 'Like an otter that holds hands while sleeping, you never want anyone left out. You plan the get-togethers, answer the group chat, and remember everyone’s favourite snacks. Wherever you are, it’s lively and cozy.',
      fr: 'Comme une loutre qui dort en se tenant la main, tu ne veux jamais laisser personne de côté. C’est toi qui organises les soirées, réponds dans le groupe et te souviens des goûts de chacun. Là où tu es, c’est toujours animé et chaleureux.'
    },
    pros: { zh: ['超级贴心', '人缘好', '靠谱又周到'], en: ['Super thoughtful', 'Well-liked', 'Reliable'], fr: ['Super attentionné', 'Apprécié de tous', 'Fiable'] },
    cons: { zh: ['太在意别人评价', '容易累到自己'], en: ['Cares too much what others think', 'Wears yourself out'], fr: ['Trop sensible au regard des autres', 'S’épuise facilement'] }
  },
  fox: {
    img: 'images/fox.webp', profile: [-1, -1, 1, 1], color: '#f6d8bf', partner: 'husky',
    name: { zh: '狐小橘', en: 'Clementine Fox', fr: 'Renard Clémentine' },
    title: { zh: '冷静谋略家', en: 'Cool Strategist', fr: 'Stratège calme' },
    tagline: { zh: '下一步怎么走，我早就想好了', en: 'I already know my next move', fr: 'Je sais déjà quel sera mon prochain coup' },
    keywords: { zh: ['聪明', '独立', '有野心', '高标准'], en: ['Clever', 'Independent', 'Ambitious', 'High standards'], fr: ['Futé', 'Indépendant', 'Ambitieux', 'Exigeant'] },
    desc: {
      zh: '你是那只看起来乖巧、其实心里早有一盘大棋的小狐狸。你喜欢独立思考，讨厌低效和废话。别人觉得你高冷，其实你只是把温柔留给了少数真正懂你的人。',
      en: 'You’re the little fox who looks sweet but already has a master plan. You think for yourself and can’t stand wasted time or small talk. People may think you’re aloof, but you simply save your softness for the few who truly get you.',
      fr: 'Tu es le petit renard à l’air sage qui a déjà un grand plan en tête. Tu penses par toi-même et tu détestes perdre ton temps. On te croit distant, mais tu réserves simplement ta douceur à ceux qui te comprennent vraiment.'
    },
    pros: { zh: ['逻辑超强', '目标清晰', '执行力高'], en: ['Sharp logic', 'Clear goals', 'Gets things done'], fr: ['Logique implacable', 'Objectifs clairs', 'Efficace'] },
    cons: { zh: ['有点毒舌', '对自己太严格'], en: ['A bit sharp-tongued', 'Too hard on yourself'], fr: ['Langue un peu acérée', 'Trop dur avec toi-même'] }
  },
  penguin: {
    img: 'images/penguin.webp', profile: [-1, 1, 1, 0], color: '#dde5f0', partner: 'piggy',
    name: { zh: '企鹅绅士', en: 'Sir Penguin', fr: 'Monsieur Pingouin' },
    title: { zh: '靠谱小绅士', en: 'Dependable Gentleman', fr: 'Gentleman fiable' },
    tagline: { zh: '说到做到，是我的燕尾服', en: 'Keeping my word is my tuxedo', fr: 'Tenir parole, c’est mon smoking' },
    keywords: { zh: ['稳重', '守时', '有责任心', '细节控'], en: ['Steady', 'Punctual', 'Responsible', 'Detail-lover'], fr: ['Posé', 'Ponctuel', 'Responsable', 'Souci du détail'] },
    desc: {
      zh: '你永远穿着整整齐齐的“燕尾服”，做事一板一眼、有条有理。答应别人的事一定办到，是团队里最让人放心的那一位。别看你一本正经，其实偷偷藏着很冷的笑话。',
      en: 'Always in a neat little tuxedo, you do things properly and in order. When you promise something, it gets done — you’re the one the team relies on. You look serious, but you secretly keep a stash of very dry jokes.',
      fr: 'Toujours en smoking impeccable, tu fais les choses dans les règles et avec méthode. Quand tu promets, c’est fait : tu es celui sur qui l’équipe compte. Tu as l’air sérieux, mais tu caches une réserve de blagues pince-sans-rire.'
    },
    pros: { zh: ['超级靠谱', '认真负责', '做事有条理'], en: ['Super reliable', 'Conscientious', 'Well organized'], fr: ['Super fiable', 'Consciencieux', 'Bien organisé'] },
    cons: { zh: ['有点固执', '不爱突然的变化'], en: ['A bit stubborn', 'Dislikes sudden changes'], fr: ['Un peu têtu', 'N’aime pas les imprévus'] }
  },
  teddy: {
    img: 'images/teddy.webp', profile: [-1, 1, -1, 1], color: '#efe0d0', partner: 'monkey',
    name: { zh: '奶茶熊', en: 'Milk Tea Bear', fr: 'Ourson Thé au lait' },
    title: { zh: '默默守护者', en: 'Quiet Protector', fr: 'Protecteur discret' },
    tagline: { zh: '不说爱你，但一直都在', en: 'Never says it, but always there', fr: 'Ne le dit jamais, mais toujours là' },
    keywords: { zh: ['温暖', '细心', '忠诚', '安全感'], en: ['Warm', 'Attentive', 'Loyal', 'Comforting'], fr: ['Chaleureux', 'Attentif', 'Loyal', 'Rassurant'] },
    desc: {
      zh: '你就像一杯温温的奶茶，不张扬却让人安心。你会记住朋友随口说的小事，在对方需要的时候默默出现。你不擅长表达，但你的爱藏在每一个细节里。',
      en: 'You’re like a warm cup of milk tea — not flashy, but so comforting. You remember the little things friends mention in passing and quietly show up when they need you. Words aren’t your thing, but your love is in every detail.',
      fr: 'Tu es comme un thé au lait bien chaud : pas tape-à-l’œil, mais tellement réconfortant. Tu retiens les petits détails que tes amis mentionnent et tu es là quand ils en ont besoin. Les mots, ce n’est pas ton fort, mais ton amour est dans chaque détail.'
    },
    pros: { zh: ['细心体贴', '忠诚可靠', '很有耐心'], en: ['Considerate', 'Loyal', 'Very patient'], fr: ['Prévenant', 'Loyal', 'Très patient'] },
    cons: { zh: ['委屈自己', '不好意思拒绝'], en: ['Puts yourself last', 'Too shy to say no'], fr: ['S’oublie soi-même', 'Trop gêné pour refuser'] }
  },
  redpanda: {
    img: 'images/redpanda.webp', profile: [-1, -1, 1, -1], color: '#f6d6c2', partner: 'elephant',
    name: { zh: '团子小熊猫', en: 'Dumpling Red Panda', fr: 'Panda roux Boulette' },
    title: { zh: '奇思研究员', en: 'Curious Researcher', fr: 'Chercheur curieux' },
    tagline: { zh: '等等，这个问题好有意思！', en: 'Wait — that’s such an interesting question!', fr: 'Attends, c’est une question passionnante !' },
    keywords: { zh: ['好奇', '爱思考', '独特', '脑回路清奇'], en: ['Curious', 'Thinker', 'One of a kind', 'Unusual mind'], fr: ['Curieux', 'Penseur', 'Unique', 'Esprit original'] },
    desc: {
      zh: '你对世界充满了“为什么”，可以为了一个冷知识研究到半夜。你的脑回路常常让人惊讶，却总能想到别人想不到的答案。只要给你一点安静的空间，你就能创造奇迹。',
      en: 'Your world is full of “why?” — you’ll stay up past midnight chasing a fun fact. Your mind often surprises people, and you find answers nobody else thought of. Give you a little quiet space and you’ll work wonders.',
      fr: 'Ton monde est rempli de « pourquoi ? » : tu peux veiller jusqu’à minuit pour une anecdote. Ta façon de penser surprend souvent, et tu trouves des réponses auxquelles personne n’avait pensé. Donne-toi un peu de calme et tu feras des merveilles.'
    },
    pros: { zh: ['思维独特', '求知欲强', '客观冷静'], en: ['Original thinker', 'Thirsty for knowledge', 'Calm and objective'], fr: ['Pensée originale', 'Soif de savoir', 'Calme et objectif'] },
    cons: { zh: ['生活有点迷糊', '容易拖延'], en: ['A bit scatterbrained', 'Procrastinates'], fr: ['Un peu tête en l’air', 'Procrastine'] }
  },
  elephant: {
    img: 'images/elephant.webp', profile: [1, 0, 1, 1], color: '#dbe2ef', partner: 'redpanda',
    name: { zh: '樱桃象', en: 'Cherry Elephant', fr: 'Éléphant Cerise' },
    title: { zh: '靠谱大队长', en: 'Trusty Captain', fr: 'Capitaine de confiance' },
    tagline: { zh: '跟着我，不会迷路', en: 'Follow me — we won’t get lost', fr: 'Suis-moi, on ne se perdra pas' },
    keywords: { zh: ['领导力', '果断', '记忆力超群', '执行力'], en: ['Leader', 'Decisive', 'Amazing memory', 'Gets it done'], fr: ['Leader', 'Décidé', 'Mémoire d’éléphant', 'Passe à l’action'] },
    desc: {
      zh: '大象是象群的领袖，你也是朋友里天生的带头人。遇到问题你最先站出来，定方向、做分工、推进度，一气呵成。你看起来很强大，其实对自己人特别护短。',
      en: 'Elephants lead the herd, and you’re the natural leader among your friends. When problems come up, you step forward first — setting the direction, splitting the work and keeping things moving. You look tough, but you’re fiercely protective of your people.',
      fr: 'L’éléphant guide le troupeau, et tu es le leader naturel de ta bande. Face à un problème, tu es le premier à agir : tu fixes le cap, tu répartis les tâches et tu fais avancer les choses. Tu as l’air fort, mais tu protèges les tiens avec ardeur.'
    },
    pros: { zh: ['果断高效', '有担当', '组织力强'], en: ['Decisive & efficient', 'Takes responsibility', 'Great organizer'], fr: ['Décidé et efficace', 'Responsable', 'Grand organisateur'] },
    cons: { zh: ['有时太强势', '急性子'], en: ['Can be bossy', 'Impatient'], fr: ['Parfois autoritaire', 'Impatient'] }
  },
  piggy: {
    img: 'images/piggy.webp', profile: [1, 1, -1, -1], color: '#f9dada', partner: 'penguin',
    name: { zh: '花花猪', en: 'Rosie Piggy', fr: 'Cochon Rosie' },
    title: { zh: '快乐表演家', en: 'Happy Performer', fr: 'Artiste du bonheur' },
    tagline: { zh: '人生苦短，先快乐再说！', en: 'Life’s short — fun comes first!', fr: 'La vie est courte : le plaisir d’abord !' },
    keywords: { zh: ['开朗', '爱美食', '活在当下', '气氛组组长'], en: ['Cheerful', 'Foodie', 'Lives for today', 'Life of the party'], fr: ['Joyeux', 'Gourmand', 'Vit l’instant', 'L’âme de la fête'] },
    desc: {
      zh: '你是行走的快乐源泉，有你的地方就有笑声。你热爱美食、热爱打扮、热爱一切让人开心的事。烦恼？睡一觉、吃一顿就忘啦，这种乐观是你最大的超能力。',
      en: 'You’re a walking source of joy — wherever you are, there’s laughter. You love good food, cute outfits and anything that makes people smile. Worries? A nap and a snack and they’re gone. That optimism is your superpower.',
      fr: 'Tu es une source de joie ambulante : là où tu es, on rit. Tu adores la bonne bouffe, les jolies tenues et tout ce qui rend heureux. Des soucis ? Une sieste et une collation, et c’est oublié. Cet optimisme, c’est ton super-pouvoir.'
    },
    pros: { zh: ['乐观开朗', '超会活跃气氛', '享受生活'], en: ['Optimistic', 'Brightens any room', 'Enjoys life'], fr: ['Optimiste', 'Met l’ambiance', 'Profite de la vie'] },
    cons: { zh: ['存不住钱', '不爱想太远'], en: ['Money slips away', 'Doesn’t plan ahead'], fr: ['L’argent file vite', 'Ne pense pas à demain'] }
  },
  duck: {
    img: 'images/duck.webp', profile: [-1, -1, -1, -1], color: '#fbf0c2', partner: 'panda',
    name: { zh: '奶黄鸭', en: 'Custard Duckling', fr: 'Caneton Crème' },
    title: { zh: '小小梦想家', en: 'Little Dreamer', fr: 'Petit rêveur' },
    tagline: { zh: '心里装着一整片晴天', en: 'Carrying a whole sunny sky inside', fr: 'Un grand ciel bleu dans le cœur' },
    keywords: { zh: ['温柔', '理想主义', '天马行空', '治愈系'], en: ['Gentle', 'Idealist', 'Imaginative', 'Comforting'], fr: ['Doux', 'Idéaliste', 'Imaginatif', 'Réconfortant'] },
    desc: {
      zh: '你像一只刚破壳的小黄鸭，对世界充满好奇和善意。一首歌、一片晚霞就能让你感动好久，心里还藏着很多没说出口的小梦想。你不爱吵闹，却总能用温柔的方式治愈身边的人。',
      en: 'Like a freshly hatched duckling, you meet the world with curiosity and kindness. A song or a sunset can move you for days, and you keep a pocketful of quiet little dreams. You’re not one for noise, but your gentleness heals the people around you.',
      fr: 'Comme un caneton tout juste éclos, tu accueilles le monde avec curiosité et bienveillance. Une chanson ou un coucher de soleil peut te toucher longtemps, et tu gardes plein de petits rêves secrets. Tu n’aimes pas le bruit, mais ta douceur réconforte tout le monde.'
    },
    pros: { zh: ['温柔善良', '想象力丰富', '忠于自我'], en: ['Kind-hearted', 'Rich imagination', 'True to yourself'], fr: ['Bon cœur', 'Imagination débordante', 'Fidèle à toi-même'] },
    cons: { zh: ['容易内耗', '有点玻璃心'], en: ['Overthinks', 'A little fragile'], fr: ['Rumine beaucoup', 'Un peu fragile'] }
  },
  bunny: {
    img: 'images/bunny.webp', profile: [-1, 1, -1, -1], color: '#f8dcd6', partner: 'otter',
    name: { zh: '碎花兔', en: 'Blossom Bunny', fr: 'Lapin Fleuri' },
    title: { zh: '温柔艺术家', en: 'Gentle Artist', fr: 'Artiste tout en douceur' },
    tagline: { zh: '慢慢来，生活本身就是一幅画', en: 'Slow down — life itself is a painting', fr: 'Prends ton temps : la vie est un tableau' },
    keywords: { zh: ['审美在线', '随和', '活在当下', '小清新'], en: ['Great taste', 'Easygoing', 'Lives in the moment', 'Fresh & sweet'], fr: ['Bon goût', 'Facile à vivre', 'Vit le moment présent', 'Frais et mignon'] },
    desc: {
      zh: '你像那对藏着小碎花的长耳朵，安静又好看。你对颜色、气味、手感都很敏感，喜欢把日子过得有仪式感。你不喜欢被催、被管，按自己的节奏生活才最舒服。',
      en: 'Like those long ears hiding little flowers, you’re quiet and lovely. You notice colours, scents and textures, and you love turning everyday life into little rituals. You don’t like being rushed or bossed around — your own pace feels best.',
      fr: 'Comme ces longues oreilles qui cachent de petites fleurs, tu es discret et charmant. Tu remarques les couleurs, les odeurs et les textures, et tu aimes transformer le quotidien en petits rituels. Tu détestes être pressé : ton propre rythme te va à merveille.'
    },
    pros: { zh: ['审美满分', '温和包容', '懂得享受生活'], en: ['Perfect taste', 'Kind and accepting', 'Knows how to enjoy life'], fr: ['Goût impeccable', 'Doux et ouvert', 'Sait profiter de la vie'] },
    cons: { zh: ['不爱做计划', '遇到冲突就想躲'], en: ['Avoids planning', 'Runs from conflict'], fr: ['Évite de planifier', 'Fuit les conflits'] }
  },
  monkey: {
    img: 'images/monkey.webp', profile: [1, 1, 1, -1], color: '#f0e0cc', partner: 'teddy',
    name: { zh: '焦糖猴', en: 'Caramel Monkey', fr: 'Singe Caramel' },
    title: { zh: '机灵行动派', en: 'Quick-Witted Go-Getter', fr: 'Fonceur futé' },
    tagline: { zh: '想到就去做，边跑边想', en: 'Think it, do it — figure it out on the way', fr: 'Je fonce, et je verrai en chemin' },
    keywords: { zh: ['机灵', '行动派', '爱冒险', '人来疯'], en: ['Clever', 'Doer', 'Adventurous', 'Life of the room'], fr: ['Futé', 'Fonceur', 'Aventurier', 'Boute-en-train'] },
    desc: {
      zh: '你像一只停不下来的小猴子，脑子转得快，手脚更快。新鲜事你总是第一个去试，遇到状况也能随机应变。有你在，再无聊的日子也会变得热闹又好玩。',
      en: 'Like a little monkey that never sits still, your mind is quick and your hands are quicker. You’re always first to try something new, and you think on your feet when things go sideways. With you around, even a dull day turns into an adventure.',
      fr: 'Comme un petit singe qui ne tient pas en place, ton esprit est vif et tes mains encore plus. Tu es toujours le premier à essayer du nouveau et tu sais improviser quand ça tourne mal. Avec toi, même une journée ennuyeuse devient une aventure.'
    },
    pros: { zh: ['反应超快', '随机应变', '超会玩'], en: ['Lightning reflexes', 'Great improviser', 'So much fun'], fr: ['Réflexes éclair', 'Sait improviser', 'Super amusant'] },
    cons: { zh: ['三分钟热度', '偶尔太冒险'], en: ['Gets bored fast', 'Sometimes too daring'], fr: ['Se lasse vite', 'Parfois trop téméraire'] }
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
//  图片是效果图：实物做好后，把真实照片抠图换掉 images/secret_*.webp 即可
// ============================================================
window.SECRETS = {
  secret_sheep: {
    tier: 'big', img: 'images/secret_sheep.webp', color: '#d9d2ec', base: 'lamb',
    name: { zh: '墨绵绵', en: 'Black Sheep', fr: 'Mouton Noir' },
    title: { zh: '独一无二的那一个', en: 'The One and Only', fr: 'L’unique en son genre' },
    tagline: { zh: '不合群？不，是太稀有了', en: 'Not the odd one out — the rare one', fr: 'Pas le mouton noir… le trésor rare' },
    desc: {
      zh: '在一群白绵羊里，总有一只与众不同。英语叫它 black sheep，法语叫它 mouton noir——可在布兜兜的世界里，它是最难遇见的大隐藏。抽到它，说明你本来就不是普通人。',
      en: 'In every flock there’s one who stands out. People call it the black sheep — but in the Budoudou world it’s the rarest secret of all. If it found you, you were never ordinary.',
      fr: 'Dans chaque troupeau, il y en a un qui se démarque. On l’appelle le mouton noir — mais dans l’univers Budoudou, c’est le secret le plus rare. S’il t’a trouvé, c’est que tu n’as jamais été ordinaire.'
    }
  },
  secret_cat: {
    tier: 'small', img: 'images/secret_cat.webp', color: '#d6dcef', base: 'calico',
    name: { zh: '午夜喵', en: 'Midnight Kitty', fr: 'Chaton Minuit' },
    title: { zh: '幸运黑猫', en: 'Lucky Black Cat', fr: 'Chat noir porte-bonheur' },
    tagline: { zh: '在暗处，偷偷给你好运', en: 'Sneaking luck your way from the shadows', fr: 'Il t’envoie de la chance en cachette' },
    desc: {
      zh: '午夜十二点，一只小猫悄悄换上了一身黑。传说遇见黑猫的人会走运——现在它决定跟你回家，把好运全部留给你。',
      en: 'At the stroke of midnight, a little cat slipped into an all-black coat. They say meeting a black cat brings luck — and this one has decided to come home with you.',
      fr: 'Sur le coup de minuit, un petit chat a enfilé un manteau tout noir. On dit que croiser un chat noir porte chance — et celui-ci a décidé de rentrer avec toi.'
    }
  },
  secret_bunny: {
    tier: 'small', img: 'images/secret_bunny.webp', color: '#e6dcef', base: 'bunny',
    name: { zh: '黑糖兔', en: 'Black Sugar Bunny', fr: 'Lapin Sucre Noir' },
    title: { zh: '甜酷反差萌', en: 'Sweet & Edgy', fr: 'Douce rebelle' },
    tagline: { zh: '外表酷酷，内心碎花', en: 'Cool on the outside, floral on the inside', fr: 'Cool dehors, fleurie dedans' },
    desc: {
      zh: '这只小兔偷偷染了一身黑，耳朵里却还藏着小碎花。看起来酷酷的，其实比谁都甜——就像黑糖一样。',
      en: 'This bunny secretly dyed its fur black, but kept little flowers hidden inside its ears. It looks tough, but it’s sweeter than anyone — just like black sugar.',
      fr: 'Cette lapine s’est teinte en noir en cachette, mais a gardé de petites fleurs dans ses oreilles. L’air dur, mais plus douce que tout — comme le sucre noir.'
    }
  }
};
