/* ============================================================
 *  店铺配置 —— 你只需要改这个文件！
 *  改完保存，刷新网页就生效。
 * ============================================================ */
window.SHOP_CONFIG = {
  // 品牌名（三种语言可以不同）
  brandName: { zh: '布兜兜', en: 'Budoudou', fr: 'Budoudou' },

  // 默认语言：'auto' = 跟随访客浏览器语言（法语浏览器→法语，中文→中文，其他→英语）
  // 也可以固定成 'fr' / 'en' / 'zh'
  defaultLang: 'auto',

  // 价格（加币）。originalPrice 会显示成划线原价，不想要划线就填 null
  currency: 'CAD',
  blindBoxPrice: 19.99,
  originalPrice: 21.99,

  // 盲盒说明（显示在购买按钮上方）
  blindBoxNote: {
    zh: '一共 17 只，其中 3 只是隐藏款。拆到哪只，看运气。',
    en: '17 in total, 3 of them secret. Which one you get is down to luck.',
    fr: '17 en tout, dont 3 secrètes. Laquelle tu reçois ? Question de chance.'
  },

  // ---------- 隐藏款概率 ----------
  // 每一款各自的概率。显示在图鉴里；不想公开就把 showOdds 改成 false
  showOdds: true,
  secretOdds: { secret_sheep: '1/68', secret_cat: '1/34', secret_bunny: '1/34' },

  // 正式网址：App 里发确认邮件、分享证书时用它（App 内部地址别人打不开）
  siteUrl: 'https://budoudou.ca/',

  // ---------- 账户 + NFC 激活（Supabase） ----------
  // 没填 = 演示模式（数据只存在访客自己的浏览器里，用来体验流程）
  // 填法见 README「NFC 激活怎么上线」
  supabaseUrl: 'https://rvlpbqztocvsgnhhvmah.supabase.co',
  supabaseAnonKey: 'sb_publishable_4rmutES4RD89eu_2WeHi3w_ML4CP6Ss',

  // 推送通知（布兜兜主动找你）用的 VAPID「公钥」。生成方法见 README「推送通知」。
  // 只填公钥（public key）。私钥（private key）只能放进 Supabase 的 Secrets，绝对不要写在这里。
  // 没填 = 网站上不显示「开启通知」
  vapidPublicKey: 'BIwUNv9grrcx8c7xMqEeDh7HuZOOYKT6-bRHHUuIG1iGL8XzDdKYVu11wWFx0J_c02rG-tZJD5zvJrOxgXzXRZ4',

  // ---------- 购买方式（至少填一种） ----------

  // 1) 盲盒购买链接：Shopify / Etsy / Instagram 商店 / 任何网店链接
  //    填了之后，点「购买盲盒」会直接跳转
  blindBoxUrl: '',

  // 2) 指定款购买链接（可选）：填了才会出现「直接带走我的本命款」按钮
  dollUrls: {
    dog: '', panda: '', siamese: '', husky: '', otter: '', fox: '', penguin: '',
    teddy: '', redpanda: '', elephant: '', piggy: '', duck: '', bunny: '', monkey: ''
  },

  // 3) Instagram 账号（不带 @），例如 'budoudou.mtl' —— 用户点了会打开你的 IG 私信下单
  instagram: '',

  // 4) 邮箱下单
  email: 'contact@budoudou.ca',

  // 5) 微信号（华人顾客）
  wechatId: '',

  // 6) 二维码图片路径，例如 'images/qrcode.jpg'
  qrcodeImage: '',

  // 下单小提示（显示在购买弹窗里）
  // 下载页（网站「下载」）：安装包放在 Cloudflare R2（download.budoudou.ca），文件太大不能放在网站里
  // 空着 '' 的显示「即将上线」。文件名固定不带版本号；发新版：R2 上传同名文件覆盖，再把下面的 v= 换个新值（防 Cloudflare 缓存旧文件）
  downloads: {
    win: 'https://download.budoudou.ca/Budoudou-Setup.exe?v=151', winSize: 110,
    winStore: 'https://apps.microsoft.com/detail/9N67T9RF5MFC', winStoreLive: false,   // 商店审核通过、页面能打开以后，把 winStoreLive 改成 true
    macArm: 'https://download.budoudou.ca/Budoudou-Mac-Apple.zip?v=151', macArmSize: 122,
    macIntel: 'https://download.budoudou.ca/Budoudou-Mac-Intel.zip?v=151', macIntelSize: 126,
    ios: '',       // 上架 App Store 以后填 App Store 链接
    android: ''    // 上架 Google Play 以后填 Google Play 链接
  },
  orderTip: {
    zh: '下单时写一下你测出来是哪只（比如「白松露」），会有个小惊喜。',
    en: 'Put your quiz result in the order note (like “White Truffle”) and we’ll add a little surprise.',
    fr: 'Indique ton résultat dans la commande (genre « Truffe Blanche ») et on ajoutera une petite surprise.'
  }
};
