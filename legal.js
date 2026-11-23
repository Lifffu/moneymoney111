/* 法律页面：隐私政策、退换政策、使用及销售条款（法 / 英 / 中）
 * 网址：budoudou.ca/#privacy  #returns  #terms
 * ★ 改内容就改这个文件。法语版本为准（魁北克）。
 * ★ SELLER.address：魁北克消费者保护法要求网上卖东西要写商家地址。可以填住址，也可以填一个信箱地址（比如 UPS Store 信箱）。
 */
(function () {
  var SELLER = {
    name: 'Peluches Budoudou',
    owner: 'Lifu Zhang',
    legal: 'ZHANG, LIFU (entreprise individuelle / sole proprietorship)',
    neq: '2282789629',
    address: 'Montréal (Québec) Canada',
    email: 'contact@budoudou.ca',
    site: 'budoudou.ca'
  };
  var UPDATED = { fr: '23 novembre 2026', en: 'November 23, 2026', zh: '2026 年 11 月 23 日' };
  var S = SELLER, mail = '<a href="mailto:' + S.email + '">' + S.email + '</a>';

  var privacy = {
    fr: '<h1>Politique de confidentialité</h1>' +
      '<p>Cette politique explique quels renseignements personnels Budoudou recueille, pourquoi, et ce que tu peux faire. Elle s’applique au site ' + S.site + ' et à l’application Budoudou.</p>' +
      '<h2>Qui sommes-nous</h2><p>' + S.name + ', ' + S.legal + ', NEQ ' + S.neq + ', ' + S.address + '.<br><b>Responsable de la protection des renseignements personnels :</b> ' + S.owner + ', ' + mail + '.</p>' +
      '<h2>Ce que nous recueillons</h2><ul>' +
      '<li><b>Compte :</b> ton adresse courriel et ton mot de passe (chiffré; nous ne le voyons jamais).</li>' +
      '<li><b>Collection et jeu :</b> les cartes NFC que tu actives, les noms que tu donnes à tes Budoudou, tes points, étoiles, fonds d’écran et coupons.</li>' +
      '<li><b>Conversations IA et lettres :</b> les messages que tu écris à tes Budoudou, leurs réponses, un court résumé « mémoire » et les lettres mensuelles.</li>' +
      '<li><b>Commandes :</b> nom, courriel, téléphone, adresse de livraison, produits achetés et la note facultative (ton résultat au test).</li>' +
      '<li><b>Paiement :</b> traité par Stripe. Nous ne voyons jamais ton numéro de carte; nous recevons seulement la confirmation du paiement.</li>' +
      '<li><b>Profil de joueur :</b> ton pseudo (choisi à l’inscription, modifiable), ton avatar (un Budoudou ou une photo que tu téléverses; la photo est privée, toi seul·e la vois), tes scores aux mini-jeux, ta pâtisserie (desserts au four, visites, coups de main et gourmandises), ton code ami et ta liste d’ami·e·s.</li>' +
      '<li><b>Notifications :</b> si tu les actives, un identifiant technique d’abonnement pour ton appareil et ta langue. Elles servent à te dire qu’un Budoudou pense à toi, qu’une lettre est arrivée, qu’un dessert est prêt ou que quelqu’un est passé goûter. Tu peux les couper à tout moment dans les réglages de ton téléphone ou navigateur.</li>' +
      '<li><b>Journal anti-abus :</b> l’heure de chaque message envoyé aux Budoudou, pour limiter les abus; effacé après 3 jours.</li>' +
      '<li><b>Test de personnalité :</b> tes réponses restent dans ton navigateur. Si tu cliques « c’est moi / pas vraiment », nous recevons ce vote de façon anonyme.</li>' +
      '</ul><p>Nous n’utilisons pas de témoins (cookies) publicitaires ni d’outils de pistage. Le site garde quelques réglages dans ton navigateur (langue, panier, dernier résultat).</p>' +
      '<h2>Pourquoi</h2><ul><li>Faire fonctionner ton compte, ta collection et les fonctions de jeu.</li><li>Générer les réponses de tes Budoudou (conversations IA).</li><li>Traiter, expédier et assurer le service après-vente de tes commandes.</li><li>Respecter nos obligations légales et fiscales.</li></ul>' +
      '<p>Nous ne vendons pas tes renseignements et ne les utilisons pas pour de la publicité.</p>' +
      '<h2>Ce que les autres joueurs voient</h2><p>Ton pseudo, ton meilleur score de la semaine (classement) et ta pâtisserie : les desserts au four, le Budoudou qui garde la boutique et, dans son journal, qui est passé goûter ou aider. Les autres ne voient jamais ton courriel, ta photo d’avatar, tes conversations, tes commandes ni ta collection. Il n’y a pas de messagerie entre joueurs. Choisis un pseudo qui ne révèle pas ton nom complet ni ton adresse.</p>' +
      '<h2>Avec qui nous les partageons</h2><p>Seulement avec les fournisseurs nécessaires au service :</p><ul>' +
      '<li><b>Supabase</b> : base de données et comptes.</li><li><b>Cloudflare</b> : hébergement du site.</li><li><b>Stripe</b> : paiements.</li>' +
      '<li><b>Anthropic</b> : génère les réponses des conversations IA. Seuls les messages de la conversation et le court résumé « mémoire » lui sont envoyés, sans ton courriel. Selon ses conditions, ces données ne servent pas à entraîner ses modèles.</li>' +
      '<li><b>Postes Canada</b> ou un autre transporteur : livraison (nom, adresse, téléphone).</li><li><b>Google Fonts</b> : polices de caractères (ton navigateur contacte Google).</li>' +
      '<li><b>Service de notification de ton appareil</b> (Apple, Google ou Mozilla) : achemine les notifications; leur contenu est chiffré.</li></ul>' +
      '<p>Certains de ces fournisseurs conservent les données hors du Québec, notamment aux États-Unis. Avant de leur communiquer des renseignements, nous avons fait une évaluation des facteurs relatifs à la vie privée, comme l’exige la loi. Nous les choisissons pour leurs protections de sécurité et ne leur transmettons que le nécessaire.</p>' +
      '<h2>Combien de temps</h2><ul><li>Compte, collection, pseudo, jeux, pâtisserie, conversations et lettres : tant que ton compte existe.</li><li>Abonnements aux notifications : jusqu’à ce que tu les désactives.</li><li>Journal anti-abus : 3 jours.</li><li>Commandes : 6 ans, comme l’exigent les lois fiscales.</li></ul>' +
      '<h2>Tes droits</h2><p>Tu peux demander l’accès à tes renseignements, leur correction, leur suppression ou une copie, et retirer ton consentement. <b>Tu peux supprimer ton compte toi-même</b> : « Ma collection » → « Supprimer mon compte ». Pour toute autre demande : ' + mail + '. Nous répondons dans les 30 jours.</p>' +
      '<p>Tu peux aussi porter plainte auprès de la Commission d’accès à l’information du Québec.</p>' +
      '<h2>Enfants</h2><p>Les moins de 14 ans ont besoin du consentement d’un parent pour créer un compte et utiliser les conversations IA.</p>' +
      '<h2>Sécurité</h2><p>Connexions chiffrées (HTTPS), accès limité aux données et mots de passe jamais stockés en clair. En cas d’incident de confidentialité présentant un risque sérieux, nous t’aviserons, ainsi que la Commission.</p>' +
      '<h2>Changements</h2><p>Si cette politique change, la date ci-dessous sera mise à jour; les changements importants seront annoncés sur le site.</p>',
    en: '<h1>Privacy policy</h1>' +
      '<p>This policy explains what personal information Budoudou collects, why, and what you can do about it. It covers ' + S.site + ' and the Budoudou app. The French version prevails.</p>' +
      '<h2>Who we are</h2><p>' + S.name + ', ' + S.legal + ', NEQ ' + S.neq + ', ' + S.address + '.<br><b>Person in charge of personal information:</b> ' + S.owner + ', ' + mail + '.</p>' +
      '<h2>What we collect</h2><ul>' +
      '<li><b>Account:</b> your email and password (encrypted; we never see it).</li>' +
      '<li><b>Collection and game:</b> the NFC cards you activate, the names you give your Budoudous, your points, stars, backgrounds and coupons.</li>' +
      '<li><b>AI chats and letters:</b> the messages you write to your Budoudous, their replies, a short “memory” summary and the monthly letters.</li>' +
      '<li><b>Orders:</b> name, email, phone, shipping address, items bought and the optional note (your quiz result).</li>' +
      '<li><b>Payment:</b> handled by Stripe. We never see your card number; we only receive confirmation of payment.</li>' +
      '<li><b>Player profile:</b> your nickname (chosen at sign-up, can be changed), your avatar (a Budoudou or a photo you upload; the photo is private, only you can see it), your mini-game scores, your bakery (desserts in the oven, visits, helping hands and sneaky bites), your friend code and your friends list.</li>' +
      '<li><b>Notifications:</b> if you turn them on, a technical subscription ID for your device and your language. They tell you a Budoudou is thinking of you, a letter arrived, a dessert is ready or someone came by for a bite. You can turn them off anytime in your phone or browser settings.</li>' +
      '<li><b>Anti-abuse log:</b> the time of each message sent to your Budoudous, to limit abuse; deleted after 3 days.</li>' +
      '<li><b>Personality quiz:</b> your answers stay in your browser. If you vote “that’s me / not really”, we receive that vote anonymously.</li>' +
      '</ul><p>We don’t use advertising cookies or trackers. The site keeps a few settings in your browser (language, cart, last result).</p>' +
      '<h2>Why</h2><ul><li>To run your account, collection and game features.</li><li>To generate your Budoudous’ replies (AI chat).</li><li>To process, ship and support your orders.</li><li>To meet our legal and tax obligations.</li></ul>' +
      '<p>We don’t sell your information or use it for advertising.</p>' +
      '<h2>What other players see</h2><p>Your nickname, your best score of the week (leaderboard) and your bakery: the desserts in the oven, the Budoudou guarding the shop and, in its log, who came by for a bite or to help. Others never see your email, avatar photo, chats, orders or collection. There is no messaging between players. Pick a nickname that doesn’t reveal your full name or address.</p>' +
      '<h2>Who we share it with</h2><p>Only the providers needed to run the service:</p><ul>' +
      '<li><b>Supabase</b>: database and accounts.</li><li><b>Cloudflare</b>: website hosting.</li><li><b>Stripe</b>: payments.</li>' +
      '<li><b>Anthropic</b>: generates AI chat replies. Only the conversation messages and the short “memory” summary are sent, not your email. Under its terms, this data isn’t used to train its models.</li>' +
      '<li><b>Canada Post</b> or another carrier: delivery (name, address, phone).</li><li><b>Google Fonts</b>: fonts (your browser contacts Google).</li>' +
      '<li><b>Your device’s notification service</b> (Apple, Google or Mozilla): delivers notifications; their content is encrypted.</li></ul>' +
      '<p>Some of these providers store data outside Québec, including in the United States. Before sharing information with them, we carried out a privacy impact assessment, as the law requires. We pick them for their security safeguards and only share what’s needed.</p>' +
      '<h2>How long</h2><ul><li>Account, collection, nickname, games, bakery, chats and letters: as long as your account exists.</li><li>Notification subscriptions: until you turn them off.</li><li>Anti-abuse log: 3 days.</li><li>Orders: 6 years, as tax laws require.</li></ul>' +
      '<h2>Your rights</h2><p>You can ask to access, correct, delete or get a copy of your information, and withdraw your consent. <b>You can delete your account yourself</b>: “My collection” → “Delete account”. For anything else: ' + mail + '. We reply within 30 days.</p>' +
      '<p>You can also file a complaint with the Commission d’accès à l’information du Québec.</p>' +
      '<h2>Children</h2><p>Children under 14 need a parent’s consent to create an account and use AI chat.</p>' +
      '<h2>Security</h2><p>Encrypted connections (HTTPS), limited access to data, and passwords never stored in plain text. If a privacy incident poses a serious risk, we’ll notify you and the Commission.</p>' +
      '<h2>Changes</h2><p>If this policy changes, the date below will be updated; important changes will be announced on the site.</p>',
    zh: '<h1>隐私政策</h1>' +
      '<p>这份政策说明布兜兜收集哪些个人信息、为什么收集、你可以怎么做。适用于 ' + S.site + ' 网站和布兜兜 App。以法语版本为准。</p>' +
      '<h2>我们是谁</h2><p>' + S.name + '，' + S.legal + '，NEQ ' + S.neq + '，' + S.address + '。<br><b>个人信息保护负责人：</b>' + S.owner + '，' + mail + '。</p>' +
      '<h2>我们收集什么</h2><ul>' +
      '<li><b>账号：</b>你的邮箱和密码（加密保存，我们看不到）。</li>' +
      '<li><b>图鉴和游戏：</b>你激活的 NFC 卡、你给布兜兜起的名字、积分、星级、背景和优惠券。</li>' +
      '<li><b>AI 聊天和来信：</b>你写给布兜兜的话、它们的回复、一段简短的“记忆”摘要，以及每月来信。</li>' +
      '<li><b>订单：</b>姓名、邮箱、电话、收货地址、买了什么，以及你选填的备注（测试结果）。</li>' +
      '<li><b>付款：</b>由 Stripe 处理。我们看不到你的卡号，只会收到“已付款”的确认。</li>' +
      '<li><b>玩家资料：</b>你的昵称（注册时取，可以改）、头像（一只布兜兜，或你上传的照片；照片是私有的，只有你自己看得到）、小游戏分数、你的甜品铺（在烤的甜点、串门、帮忙和偷吃记录）、好友码和好友列表。</li>' +
      '<li><b>通知：</b>如果你打开通知，会保存你这台设备的订阅编号和你用的语言。通知用来告诉你：布兜兜想你了、来信了、甜点烤好了、有人来偷吃了。随时可以在手机或浏览器设置里关掉。</li>' +
      '<li><b>防滥用记录：</b>你给布兜兜发每句话的时间，用来防止有人刷聊天；3 天后自动删除。</li>' +
      '<li><b>性格测试：</b>你的答案只存在你自己的浏览器里。如果你点了“准 / 不太准”，我们只匿名收到这一票。</li>' +
      '</ul><p>我们不用广告 Cookie，也不用追踪工具。网站只在你的浏览器里记几样设置（语言、购物车、上次的测试结果）。</p>' +
      '<h2>为什么收集</h2><ul><li>让你的账号、图鉴和游戏功能正常运行。</li><li>生成布兜兜的回复（AI 聊天）。</li><li>处理、寄送你的订单，提供售后。</li><li>履行法律和税务上的义务。</li></ul>' +
      '<p>我们不卖你的信息，也不拿它做广告。</p>' +
      '<h2>其他玩家能看到什么</h2><p>你的昵称、你本周的最高分（排行榜），还有你的甜品铺：在烤的甜点、看店的布兜兜，以及店里的记录（谁来偷吃、谁来帮忙）。其他人看不到你的邮箱、头像照片、聊天、订单和图鉴。玩家之间不能互发消息。昵称请不要用全名或住址。</p>' +
      '<h2>和谁分享</h2><p>只和提供服务必需的服务商：</p><ul>' +
      '<li><b>Supabase</b>：数据库和账号。</li><li><b>Cloudflare</b>：网站托管。</li><li><b>Stripe</b>：付款。</li>' +
      '<li><b>Anthropic</b>：生成 AI 聊天的回复。只会发送聊天内容和简短的“记忆”摘要，不会发送你的邮箱。按照它的条款，这些数据不会用来训练模型。</li>' +
      '<li><b>加拿大邮政</b>或其他快递：寄货（姓名、地址、电话）。</li><li><b>Google Fonts</b>：网页字体（你的浏览器会连接 Google）。</li>' +
      '<li><b>你设备的通知服务</b>（Apple、Google 或 Mozilla）：负责把通知送到你手机上，通知内容是加密的。</li></ul>' +
      '<p>部分服务商会把数据存在魁北克以外，包括美国。按照法律要求，我们在把信息交给它们之前做过隐私影响评估。我们按安全保障来挑选服务商，只给它们必需的信息。</p>' +
      '<h2>保存多久</h2><ul><li>账号、图鉴、昵称、游戏、甜品铺、聊天和来信：账号还在就一直保存。</li><li>通知订阅：直到你关掉通知。</li><li>防滥用记录：3 天。</li><li>订单：按税法要求保存 6 年。</li></ul>' +
      '<h2>你的权利</h2><p>你可以要求查看、更正、删除或导出你的信息，也可以撤回同意。<b>你可以自己删除账号</b>：“我的图鉴”→“删除账号”。其他要求请写信到 ' + mail + '，我们会在 30 天内回复。</p>' +
      '<p>你也可以向魁北克信息查阅委员会（Commission d’accès à l’information du Québec）投诉。</p>' +
      '<h2>儿童</h2><p>14 岁以下需要家长同意才能注册账号和使用 AI 聊天。</p>' +
      '<h2>安全</h2><p>连接全程加密（HTTPS），严格限制谁能看数据，密码从不以明文保存。如果发生有严重风险的隐私事故，我们会通知你和委员会。</p>' +
      '<h2>变更</h2><p>政策有变化时会更新下面的日期；重要变化会在网站上公告。</p>'
  };

  var returns = {
    fr: '<h1>Retours et échanges</h1>' +
      '<h2>14 jours, retour gratuit</h2><p>Tu as <b>14 jours après la réception</b> de ta commande pour nous retourner une <b>boîte non ouverte</b>, dans son emballage d’origine. Le retour est <b>gratuit</b> : écris-nous et on t’envoie une étiquette de retour prépayée (ou, si tu es à Montréal, on peut fixer un rendez-vous). Tu choisis : remboursement ou échange contre une autre boîte.</p>' +
      '<h2>Boîtes ouvertes</h2><p>Chaque boîte surprise contient un modèle au hasard. Une fois la boîte ouverte, on ne peut pas la reprendre ni l’échanger pour un modèle précis (sinon ce ne serait plus une surprise pour personne).</p>' +
      '<h2>Produit abîmé, défectueux ou erreur de commande</h2><p>Si ta peluche arrive abîmée, défectueuse, ou si on s’est trompé, écris-nous avec une photo. On te l’échange ou on te rembourse, sans frais, même si la boîte est ouverte.</p>' +
      '<h2>Remboursement</h2><p>On rembourse sur le moyen de paiement utilisé, au plus tard 15 jours après avoir reçu le retour. Les frais de livraison initiaux sont remboursés si toute la commande est retournée.</p>' +
      '<h2>Coffret de 6</h2><p>Le coffret peut être retourné en entier si toutes les boîtes sont fermées. Si certaines sont ouvertes, seules les boîtes fermées sont remboursées.</p>' +
      '<h2>Comment faire</h2><p>Écris à ' + mail + ' avec ton numéro de commande (BDD-…).</p>' +
      '<p>Cette politique s’ajoute à tes droits prévus par la Loi sur la protection du consommateur du Québec, notamment la garantie légale; elle ne les limite pas.</p>',
    en: '<h1>Returns and exchanges</h1>' +
      '<h2>14 days, free returns</h2><p>You have <b>14 days after delivery</b> to send back an <b>unopened box</b> in its original packaging. Returns are <b>free</b>: email us and we’ll send you a prepaid return label (or, if you’re in Montréal, we can meet up). You choose: a refund or an exchange for another box.</p>' +
      '<h2>Opened boxes</h2><p>Each blind box holds a random design. Once a box is opened, we can’t take it back or swap it for a specific design (otherwise it wouldn’t be a surprise for anyone).</p>' +
      '<h2>Damaged, defective or wrong item</h2><p>If your plush arrives damaged or defective, or we made a mistake, email us a photo. We’ll exchange it or refund you at no cost, even if the box is opened.</p>' +
      '<h2>Refunds</h2><p>Refunds go back to your original payment method within 15 days of receiving the return. The original shipping fee is refunded if the whole order is returned.</p>' +
      '<h2>Box of 6</h2><p>The display box can be returned in full if every box is still sealed. If some are opened, only the sealed boxes are refunded.</p>' +
      '<h2>How to</h2><p>Email ' + mail + ' with your order number (BDD-…).</p>' +
      '<p>This policy is in addition to your rights under Québec’s Consumer Protection Act, including the legal warranty, and doesn’t limit them. The French version prevails.</p>',
    zh: '<h1>退换政策</h1>' +
      '<h2>14 天免费退换</h2><p>收到货后 <b>14 天内</b>，<b>没拆封</b>、包装完好的盲盒可以退回，<b>退货免运费</b>：写信给我们，我们会发给你一张预付运费的退货标签（在蒙特利尔的话也可以约当面交还）。可以选择退款，或者换一盒新的。</p>' +
      '<h2>已经拆开的盲盒</h2><p>每个盲盒里是随机的一只。拆开以后就不能退，也不能换成指定款式（不然对谁都不算惊喜了）。</p>' +
      '<h2>破损、有瑕疵或发错货</h2><p>收到时玩偶破损、有瑕疵，或者我们发错了，拍张照片发给我们。拆开了也没关系，免费给你换或退款。</p>' +
      '<h2>退款</h2><p>收到退货后 15 天内原路退回。整单退货的话，当初付的运费也会退。</p>' +
      '<h2>6 只装</h2><p>6 盒都没拆的话可以整盒退。拆了几盒的话，只退没拆的那几盒。</p>' +
      '<h2>怎么申请</h2><p>写信到 ' + mail + '，附上订单号（BDD-……）。</p>' +
      '<p>这份政策是在魁北克《消费者保护法》赋予你的权利（包括法定保证）之外额外提供的，不会限制这些权利。以法语版本为准。</p>'
  };

  var terms = {
    fr: '<h1>Conditions d’utilisation et de vente</h1>' +
      '<h2>Le commerçant</h2><p>' + S.name + ' — ' + S.legal + ', NEQ ' + S.neq + '. Adresse : ' + S.address + '. Courriel : ' + mail + '.</p>' +
      '<h2>Les produits</h2><p>Les boîtes surprises contiennent une marionnette en peluche choisie au hasard parmi 17 modèles, dont 3 secrets (probabilités approximatives indiquées sur le site et la boîte). Le modèle ne peut pas être choisi. Les photos sont représentatives; de petites variations sont possibles.</p>' +
      '<h2>Prix, taxes et paiement</h2><p>Les prix sont en dollars canadiens. Les frais de livraison sont affichés avant le paiement. Les taxes applicables, le cas échéant, sont indiquées au paiement. Le paiement est traité par Stripe; la commande est confirmée une fois le paiement accepté et tu reçois un reçu par courriel.</p>' +
      '<h2>Livraison</h2><p>Livraison au Canada seulement, ou cueillette à Montréal sur rendez-vous. Les délais affichés sont des estimations. Si ta commande n’est pas livrée dans les 30 jours suivant la date prévue, tu peux l’annuler et être remboursé, comme le prévoit la Loi sur la protection du consommateur.</p>' +
      '<h2>Retours</h2><p>Voir notre politique de retours : 14 jours, retour gratuit pour les boîtes non ouvertes.</p>' +
      '<h2>Compte, cartes NFC et jeu</h2><ul><li>Chaque carte NFC s’active une seule fois et lie la peluche à ton compte. Garde ton code pour toi.</li><li>Les points, étoiles, fonds et coupons n’ont aucune valeur monétaire et ne sont pas remboursables.</li><li>Les fonctions numériques (collection, parc, conversations, lettres) peuvent évoluer.</li></ul>' +
      '<h2>Conversations IA</h2><p>Les réponses des Budoudou sont générées par une intelligence artificielle. Elles peuvent être inexactes et ne remplacent pas un avis professionnel. En cas de détresse, appelle le 988 (Canada) ou Jeunesse, J’écoute au 1-800-668-6868. N’utilise pas les conversations pour du contenu illégal, haineux ou pour harceler qui que ce soit; nous pouvons suspendre un compte en cas d’abus.</p>' +
      '<h2>Limites des conversations</h2><p>Le nombre de messages par jour dépend du modèle et de ses étoiles; il est affiché dans la fenêtre de conversation (par exemple, une édition secrète 2★ : 100 messages par jour). Pour éviter les abus, il y a aussi des limites de rythme (6 messages par minute, 60 par heure) et un maximum de 150 messages par jour par compte, tous modèles confondus. Aux heures très chargées, la conversation peut être temporairement indisponible ou utiliser un modèle d’IA plus simple. L’utilisation de programmes automatisés est interdite. Si nous réduisons ces limites, nous l’indiquerons sur le site au moins 30 jours à l’avance.</p>' +
      '<h2>Propriété intellectuelle</h2><p>Budoudou™, les personnages, textes et images appartiennent à ' + S.name + '.</p>' +
      '<h2>Responsabilité</h2><p>Rien dans ces conditions ne limite tes droits de consommateur prévus par la loi.</p>' +
      '<h2>Droit applicable</h2><p>Ces conditions sont régies par les lois du Québec et du Canada. Questions : ' + mail + '.</p>',
    en: '<h1>Terms of use and sale</h1>' +
      '<h2>The merchant</h2><p>' + S.name + ' — ' + S.legal + ', NEQ ' + S.neq + '. Address: ' + S.address + '. Email: ' + mail + '.</p>' +
      '<h2>Products</h2><p>Each blind box holds one plush hand puppet chosen at random from 17 designs, including 3 secrets (approximate odds are shown on the site and the box). Designs can’t be chosen. Photos are representative; small variations are possible.</p>' +
      '<h2>Prices, taxes and payment</h2><p>Prices are in Canadian dollars. Shipping fees are shown before payment. Applicable taxes, if any, are shown at checkout. Payment is processed by Stripe; your order is confirmed once payment is accepted and you’ll get an email receipt.</p>' +
      '<h2>Delivery</h2><p>Shipping within Canada only, or pickup in Montréal by appointment. Delivery times shown are estimates. If your order isn’t delivered within 30 days of the expected date, you can cancel it and get a refund, as provided by the Consumer Protection Act.</p>' +
      '<h2>Returns</h2><p>See our returns policy: 14 days, free returns for unopened boxes.</p>' +
      '<h2>Account, NFC cards and game</h2><ul><li>Each NFC card activates once and links the plush to your account. Keep your code private.</li><li>Points, stars, backgrounds and coupons have no cash value and aren’t refundable.</li><li>Digital features (collection, playground, chats, letters) may change over time.</li></ul>' +
      '<h2>AI chat</h2><p>Budoudou replies are generated by artificial intelligence. They may be inaccurate and aren’t professional advice. If you’re in distress, call 988 (Canada) or Kids Help Phone at 1-800-668-6868. Don’t use chats for illegal or hateful content or to harass anyone; we may suspend accounts that abuse the service.</p>' +
      '<h2>Chat limits</h2><p>How many messages you can send each day depends on the plush and its stars, and is shown in the chat window (for example, a 2★ secret edition: 100 messages a day). To prevent abuse there are also pace limits (6 messages a minute, 60 an hour) and a maximum of 150 messages a day per account across all plushies. At very busy times, chat may be briefly unavailable or use a simpler AI model. Automated programs are not allowed. If we lower these limits, we will post it on the site at least 30 days ahead.</p>' +
      '<h2>Intellectual property</h2><p>Budoudou™, the characters, texts and images belong to ' + S.name + '.</p>' +
      '<h2>Liability</h2><p>Nothing in these terms limits your consumer rights under the law.</p>' +
      '<h2>Governing law</h2><p>These terms are governed by the laws of Québec and Canada. The French version prevails. Questions: ' + mail + '.</p>',
    zh: '<h1>使用及销售条款</h1>' +
      '<h2>商家</h2><p>' + S.name + ' — ' + S.legal + '，NEQ ' + S.neq + '。地址：' + S.address + '。邮箱：' + mail + '。</p>' +
      '<h2>商品</h2><p>每个盲盒里是从 17 款中随机的一只毛绒手偶，其中 3 款是隐藏款（大概的概率写在网站和盒子上）。不能指定款式。图片仅供参考，实物可能有细微差别。</p>' +
      '<h2>价格、税和付款</h2><p>价格为加币。运费在付款前显示。如有适用的税，会在结账时列出。付款由 Stripe 处理；付款成功即订单成立，你会收到邮件收据。</p>' +
      '<h2>寄送</h2><p>只寄加拿大境内，或在蒙特利尔约时间自取。显示的寄送时间为预估。如果超过预计日期 30 天还没送到，你可以取消订单并获得退款（依据魁北克《消费者保护法》）。</p>' +
      '<h2>退换</h2><p>见退换政策：14 天内没拆封的盲盒免费退换。</p>' +
      '<h2>账号、NFC 卡和游戏</h2><ul><li>每张 NFC 卡只能激活一次，激活后玩偶绑定到你的账号。卡号别给别人。</li><li>积分、星级、背景和优惠券没有现金价值，不能退款。</li><li>图鉴、乐园、聊天、来信等数字功能可能会调整。</li></ul>' +
      '<h2>AI 聊天</h2><p>布兜兜的回复由人工智能生成，可能不准确，也不能代替专业意见。如果你很难受，请拨打 988（加拿大）或 Kids Help Phone 1-800-668-6868。不要用聊天发违法、仇恨内容或骚扰他人；滥用的账号可能会被停用。</p>' +
      '<h2>聊天次数</h2><p>每天能聊几句取决于是哪一只、几颗星，聊天窗口里会显示（例如隐藏款 2★：每天 100 句）。为了防止滥用，另有速度限制（每分钟 6 句、每小时 60 句），每个账号所有布兜兜加起来每天最多 150 句。特别忙的时候，聊天可能暂时用不了，或者改用比较简单的 AI 模型。禁止用程序自动聊天。如果我们调低这些限制，会至少提前 30 天在网站上公布。</p>' +
      '<h2>知识产权</h2><p>Budoudou™ / 布兜兜、角色、文字和图片归 ' + S.name + ' 所有。</p>' +
      '<h2>责任</h2><p>本条款不限制法律赋予你的任何消费者权利。</p>' +
      '<h2>适用法律</h2><p>本条款适用魁北克省和加拿大法律。以法语版本为准。有问题请写信到 ' + mail + '。</p>'
  };

  window.LEGAL = { privacy: privacy, returns: returns, terms: terms, updated: UPDATED, seller: SELLER };
})();
