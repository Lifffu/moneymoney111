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
    zh: '全系列 14 款随机发货 · 你会抽到哪一只？',
    en: '1 of 14 designs, picked at random — which one will you get?',
    fr: '1 des 14 modèles, choisi au hasard — lequel vas-tu recevoir ?'
  },

  // ---------- 购买方式（至少填一种） ----------

  // 1) 盲盒购买链接：Shopify / Etsy / Instagram 商店 / 任何网店链接
  //    填了之后，点「购买盲盒」会直接跳转
  blindBoxUrl: '',

  // 2) 指定款购买链接（可选）：填了才会出现「直接带走我的本命款」按钮
  dollUrls: {
    dog: '', lamb: '', bunny: '', panda: '', siamese: '', husky: '', otter: '',
    fox: '', penguin: '', teddy: '', redpanda: '', elephant: '', piggy: '', calico: ''
  },

  // 3) Instagram 账号（不带 @），例如 'budoudou.mtl' —— 用户点了会打开你的 IG 私信下单
  instagram: '',

  // 4) 邮箱下单
  email: '',

  // 5) 微信号（华人顾客）
  wechatId: '',

  // 6) 二维码图片路径，例如 'images/qrcode.jpg'
  qrcodeImage: '',

  // 下单小提示（显示在购买弹窗里）
  orderTip: {
    zh: '下单时备注你的测试结果（例如「糯米狗」），有小惊喜哦～',
    en: 'Mention your quiz result (e.g. “Mochi Pup”) in your order for a little surprise!',
    fr: 'Indique ton résultat (ex. « Chiot Mochi ») dans ta commande pour une petite surprise !'
  }
};
