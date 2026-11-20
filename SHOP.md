# 布兜兜网店（自己的独立站）上线步骤

网店就在 budoudou.ca 上，菜单里的「Get a box / Boutique / 商店」。顾客选商品 → 购物车 → 点「去付款」→ 跳到 Stripe 的付款页（信用卡、Apple Pay、Google Pay）→ 付完回到网站，显示订单号。

- **费用**：没有月费。Stripe 每笔大约收 2.9% + 0.30 加元（加拿大的卡），以 Stripe 官网为准。
- **价格、库存、运费**：都在 Supabase 的表里，随时改，不用重新部署网站。
- **订单**：在 Supabase 的 `shop_orders` 表里，Stripe 后台也能看到。
- **顾客的卡号**：我们完全碰不到，全在 Stripe 那边。

---

## 一、开 Stripe 账号（大约 20 分钟）

1. 打开 stripe.com/en-ca 注册。
2. 业务类型选 **Individual / Sole proprietorship（个人 / 独资）**，填：
   - 企业名 Peluches Budoudou；
   - NEQ 2282789629；
   - 网址 budoudou.ca；
   - 收款的银行账户。
3. **Settings → Public details**：
   - 客服邮箱填 contact@budoudou.ca；
   - Statement descriptor（顾客信用卡账单上显示的名字）填 `BUDOUDOU`。
4. **Settings → Customer emails**：打开 **Successful payments**，顾客付款后会自动收到收据。
5. **Settings → Branding**：上传 logo，颜色选黄色或粉色，付款页就是布兜兜的样子。
6. 先**别开正式模式**。右上角保持 **Test mode（测试模式）**，下面全部用测试模式做一遍。

## 二、Supabase 里装网店（大约 15 分钟）

1. **SQL Editor** 依次运行：
   - `upgrade-08-delete-account.sql`（之前没跑的话）；
   - `upgrade-09-shop.sql`。
2. **Edge Functions → 新建函数**：
   - 名字填 `shop-checkout`，把 `functions/shop-checkout/index.ts` 整个粘进去，部署；
   - 再建一个，名字填 `stripe-webhook`，粘 `functions/stripe-webhook/index.ts`，部署。
     进这个函数的设置，把 **Verify JWT（强制验证 JWT）关掉**，不然 Stripe 的通知进不来。
3. **Stripe 后台 → Developers → API keys**：复制 **Secret key**（测试模式是 `sk_test_` 开头）。
   到 **Supabase → Edge Functions → Secrets** 新建 `STRIPE_SECRET_KEY`，值就粘这个。
   ⚠ 这个钥匙只能放在 Supabase Secrets 里，不要发给任何人，也不要贴到聊天里。
4. **Stripe 后台 → Developers → Webhooks → Add endpoint**：
   - 网址填 `https://rvlpbqztocvsgnhhvmah.supabase.co/functions/v1/stripe-webhook`；
   - 事件勾选这 4 个：`checkout.session.completed`、`checkout.session.expired`、`checkout.session.async_payment_succeeded`、`checkout.session.async_payment_failed`；
   - 保存后，复制 **Signing secret**（`whsec_` 开头），到 Supabase Secrets 新建 `STRIPE_WEBHOOK_SECRET`。
5. 部署网站 v8.8。

## 三、试买一次（测试模式，不花钱）

1. 打开 budoudou.ca → 商店 → 加一盒 → 去付款。
2. 卡号填 `4242 4242 4242 4242`，有效期随便填一个以后的日期，CVC 随便填 3 位，地址随便填一个加拿大的。
3. 付完应该：
   - 回到网站，显示「谢谢！订单 BDD-1001 已经付款成功」；
   - Supabase → `shop_orders` 多了一行，状态是 `paid`，有地址；
   - `shop_pools` 的库存少了 1。
4. 都对的话，Stripe 切到正式模式（Live），把 `STRIPE_SECRET_KEY` 换成 `sk_live_...`。
   再在正式模式里**重新建一次 webhook**，把新的 `whsec_...` 换进 `STRIPE_WEBHOOK_SECRET`。

## 四、平时怎么用

`supabase/tools/shop-admin.sql` 里都写好了，复制那一段运行就行：

| 要做的事 | 用哪段 |
|---|---|
| 看哪些订单要寄 | ① 待发货（地址、商品、顾客测出来是哪只） |
| 寄出以后填追踪号 | ②（顾客在「我的订单」里能看到） |
| 自取的交给顾客了 | ③ |
| 退款 | 在 Stripe 后台点退款，再跑 ④ 标记 |
| 补货、改价格、看这个月卖了多少 | ⑤ ⑥ ⑦ |

运费在 `shop_shipping` 表里改：
- 现在是寄加拿大 12 元，满 75 元免运费；
- 蒙特利尔自取免费。
- 不想要自取，就把那一行的 `active` 改成 false。

## 五、要你拍板的（我先填了默认值）

- [ ] **价格**：单盒 19.99（原价 21.99 划线），6 只装 109.99（划线 119.94）。
- [ ] **6 只装会不会重复**：现在写的是「可能重复，但抽到隐藏款机会更大」。如果你打算保证一盒 6 只不重复，告诉我，我改文案。
- [ ] **运费**：寄一盒 16 cm 的小盒子，Canada Post 大概 10～15 元，请按你实际寄的价格改。
- [ ] **自取地点**：付款后顾客会收到「我们会联系你约时间地点」，自取是否要保留由你决定。
- [ ] **退换政策**：Stripe 要求网站上写清楚。比如「没拆封 30 天内可退，拆了的盲盒不退换（随机商品）」，你定好我加到网站上。
- [ ] **税**：一年营业额不到 3 万加元，可以不注册 GST/QST，也就不用收税。超过以后要注册，到时候在 Supabase Secrets 加 `STRIPE_AUTOMATIC_TAX=1`，让 Stripe 自动算税（Stripe Tax 另收少量费用）。具体问一下会计。
- [ ] **商品照片**：现在两张是我用抠图和效果图拼的。有真实的包装照片以后换掉 `images/shop-blind-box.jpg` 和 `images/shop-box-6.jpg`（正方形，1200×1200 左右）。
