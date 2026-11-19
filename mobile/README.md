# 布兜兜 App（iOS + Android）

App 本身就是把网站（上一层文件夹）装进一个原生外壳里（Capacitor 8）。网站改了，App 跟着重新打包就行，不用写两套。

## 已经做好的

| 功能 | 说明 |
|---|---|
| iOS 工程 `ios/`、Android 工程 `android/` | 包名 / Bundle ID：`ca.budoudou.app`，名字 Budoudou（安卓中文系统显示「布兜兜」） |
| 图标、启动画面 | 源图在 `assets/`，换图后跑 `npm run assets` |
| 碰 NFC 卡直接打开 App | iOS Universal Links + Android App Links（还差网站上两个验证文件，见下面「上线前要补的」） |
| App 里的小桥 `../native.js` | 接住卡片链接、安卓返回键、刘海屏留白；网页里加载也不受影响 |
| 删除账号 | 两家商店都要求 App 里能删账号。图鉴页「退出登录」旁边。要先在 Supabase 跑 `supabase/upgrade-08-delete-account.sql` |
| supabase-js 打包进 App | 不依赖外部 CDN |

## 日常用法

```bash
cd mobile
npm install          # 第一次
npm run sync         # 网站改了以后：把网站拷进 App 并同步到 iOS / Android
npm run android      # 打开 Android Studio
npm run ios          # 打开 Xcode（只能在 Mac 上）
```

## 你需要准备的

1. **Apple 开发者账号**：每年 99 美元。独资企业按「个人」身份注册，商店里卖家名显示你的名字。
2. **Google Play 开发者账号**：一次性 25 美元。
   - 个人账号的新 App：正式上架前要先做「封闭测试」，至少 12 个测试人员、连续 14 天。提前找好 12 个朋友（要有安卓手机和 Gmail）。
3. **Mac + Xcode**：打包 iOS 必须用 Mac。没有 Mac 可以借，或用云端打包服务（Codemagic、Ionic Appflow 等）。
4. **Android Studio**：Windows / Mac 都能装，用来打包安卓。

## 打包上传

### Android
1. `npm run android` 打开 Android Studio，等 Gradle 同步完。
2. 先插手机或开模拟器点 ▶ 试跑一遍。
3. 菜单 Build → Generate Signed App Bundle → 新建上传密钥（keystore）。
   **密钥文件和密码一定要备份好**，丢了以后就没法更新 App。
4. 把生成的 `.aab` 上传到 Play Console → 封闭测试 → 邀请 12 个测试人员 → 14 天后申请正式发布。
5. Play Console → 应用完整性（App integrity）→ 应用签名，复制 **SHA-256 证书指纹** 发给我，我填进 `assetlinks.json`。

### iOS
1. Mac 上 `npm run ios` 打开 Xcode。
2. 点左边 App → Signing & Capabilities → Team 选你的开发者账号。
   Associated Domains 已经写好了（`applinks:budoudou.ca`）。
3. 选真机试跑。
4. 菜单 Product → Archive → Distribute App → 上传到 App Store Connect → TestFlight 自己先测 → 提交审核。
5. developer.apple.com → Membership 里的 **Team ID**（10 位）发给我，我填进 `apple-app-site-association`。

## 上线前要补的

- [ ] **网站上的两个验证文件**（让碰卡直接打开 App）：`site-files/` 里的 `.well-known/` 文件夹和 `_headers`，填好 Team ID / SHA-256 以后，跟网站一起上传到根目录。没填好之前不要上传。
- [ ] **隐私政策页面**：两家商店都必须提供网址。要写清楚收集了什么（邮箱、聊天内容会发给 AI 服务商处理、推送订阅），以及怎么删除账号。
- [ ] **给审核员的测试账号**：审核员没有实体卡，要提前准备一个已经激活了几只（最好包括一只隐藏款）的账号，账号密码写在审核备注里。
- [ ] **商店资料**：截图（iPhone 6.9 寸、安卓手机）、简介（法 / 英）、支持网址、年龄分级问卷（有 AI 聊天，要如实填，不要选儿童类目）、Google 的数据安全表。
- [ ] **App 里的推送**：网站用的 Web Push 在 App 外壳里不能用。要让布兜兜在 App 里主动找你，下一步接 Firebase（安卓）和 APNs（苹果）的原生推送。

## 审核风险提醒

- 苹果 4.2「功能太少 / 只是套网站」：我们有碰卡开 App、收藏、游乐场、AI 聊天，算有自己的功能。之后加原生推送会更稳。
- 积分是玩出来的，不是花钱买的，所以不涉及苹果内购。以后如果要卖积分或卖聊天次数，必须走苹果 / 谷歌的内购。
- 实体盲盒在 App 外面卖，App 里的购买链接跳到网站或 Instagram，这是允许的（实体商品不用内购）。
