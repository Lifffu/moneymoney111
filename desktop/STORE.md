# 上架 Microsoft Store（Windows 版）

为什么要上商店：Windows 11 的「智能应用控制」会直接拦掉没有签名的程序（连"仍要运行"都没有）。
商店里的应用由微软签名，不会被拦，也不用自己每年花钱买证书。

## 一、注册开发者（一次）

1. 打开 <https://partner.microsoft.com/dashboard/registration>，用你的微软账号登录。
2. 选「个人」开发者（Individual）。按页面填资料、验证身份。
3. 注册好以后进入 Partner Center →「应用和游戏」→「新建产品」→「MSIX 或 PWA 应用」。
4. 预留名称：**Budoudou**（被占了就用「Budoudou 布兜兜」或「Budoudou Plush」）。

## 二、把产品标识发给 Claude

在这个新产品里：「产品管理」→「产品标识」，会看到三行：

- `Package/Identity/Name`（像 `12345PeluchesBudoudou.Budoudou`）
- `Package/Identity/Publisher`（以 `CN=` 开头）
- `Package/Properties/PublisherDisplayName`

把这三行填进 `desktop/store-identity.json`（或者直接发给 Claude）。这些不是密码，可以公开。
然后运行 `npm run dist:store`，得到 `dist/Budoudou-Store.msix`。

## 三、提交（每次发版都一样）

「新建提交」里依次填：

| 项目 | 填什么 |
|---|---|
| 定价和可用性 | 免费；所有市场（或只选加拿大 + 你想卖的地区） |
| 属性 | 类别：**游戏 → 家庭和儿童** 或 **娱乐**；隐私政策网址：`https://budoudou.ca/#privacy`；网站：`https://budoudou.ca`；支持联系方式：`contact@budoudou.ca` |
| 年龄分级 | 做 IARC 问卷：有卡通打斗（毛绒玩偶打怪，没有血腥）；可以和其他玩家互动：否（目前）；应用内购买数字内容：否；会收集账号邮箱：是 |
| 程序包 | 上传 `Budoudou-Store.msix` |
| 商店一览 | 下面三种语言的介绍 + `store-screenshots/` 里的截图（1920×1080） |

提交后审核一般 1～3 天。通过后商店页面的网址发给 Claude，网站的 Windows 下载按钮会改成跳到商店。

以后发新版：`package.json` 版本号加一 → `npm run dist:store` → Partner Center「更新」→ 换掉程序包 → 提交。玩家那边商店会自动更新。

## 四、商店介绍

### 中文（zh-CN）

**简短介绍**：住在桌面上的布兜兜，还能带它们一起闯关。

**描述**：
布兜兜是会住在你电脑桌面上的毛绒小伙伴。它们会在窗口边上走来走去、打瞌睡、跟你说话；好朋友会凑在一起，合不来的（比如猫和狗）会互相躲开，分一块饼干就慢慢和好了。

里面还有「布兜兜大作战」：
• 转召唤转转机，一条线上 3 只一样就召唤它上场
• 商店里买布兜兜，3 只一样自动升星
• 6 种零件合成 21 件装备，凑羁绊，选海克斯强化（3 个一样银色，9 个一样金色）
• 打倒噩梦团子拿金币，打 Boss 爆装备和海克斯币
• 无限闯关，看你能撑到第几波

用你的布兜兜账号登录，就能看到你收集的所有布兜兜。

**功能**：住在桌面上的毛绒宠物；好朋友 / 合不来的互动；自走棋小游戏「布兜兜大作战」；中文、英文、法文。

**关键词**：桌宠, 毛绒, 自走棋, 盲盒, 可爱

### English (en-US)

**Short description**: Plush pals that live on your desktop, and an auto battler to play with them.

**Description**:
Budoudou are plush friends who move onto your desktop. They wander along your windows, nap, and chat with you. Friends stick together, rivals (like cats and dogs) keep their distance, and sharing a cookie slowly makes them friends.

Inside is Budoudou Brawl:
• Spin the Summon Machine: three of the same plush in a line joins your team
• Buy plushies in the shop; three of a kind merge and level up
• Combine 6 components into 21 items, build traits, and pick Hextech augments (3 matching for silver, 9 for gold)
• Defeat nightmare blobs for gold; bosses drop gear and hex tokens
• Endless waves: how far can you go?

Sign in with your Budoudou account to see every plush you have collected.

**Features**: Plush pets that live on your desktop; friend and rival interactions; the auto battler Budoudou Brawl; English, French and Chinese.

**Keywords**: desktop pet, plush, auto battler, cute, blind box

### Français (fr-CA)

**Description courte** : Des peluches qui vivent sur ton bureau, et un auto-battler pour jouer avec elles.

**Description** :
Les Budoudou sont des amis en peluche qui s’installent sur ton bureau. Ils se promènent le long de tes fenêtres, font la sieste et te parlent. Les amis restent ensemble, les rivaux (comme chats et chiens) s’évitent, et un biscuit partagé finit par les réconcilier.

À l’intérieur, il y a Budoudou Bagarre :
• Fais tourner la machine d’invocation : trois peluches identiques alignées rejoignent ton équipe
• Achète des peluches à la boutique ; trois identiques fusionnent et montent en étoiles
• Combine 6 composants en 21 objets, active des traits et choisis des améliorations Hextech (3 identiques pour l’argent, 9 pour l’or)
• Bats les boules de cauchemar pour gagner de l’or ; les boss laissent de l’équipement et des jetons hex
• Vagues sans fin : jusqu’où iras-tu ?

Connecte-toi avec ton compte Budoudou pour retrouver toutes les peluches de ta collection.

**Fonctions** : Peluches qui vivent sur ton bureau ; amis et rivaux ; l’auto-battler Budoudou Bagarre ; français, anglais et chinois.

**Mots-clés** : animal de bureau, peluche, auto-battler, mignon, boîte mystère

## 五、商店版和网站版的区别

- 商店版不会弹「有新版本」（商店自己更新）。
- 商店版的「开机自动出现」由 Windows 管：设置 → 应用 → 启动 里可以开关。菜单里不再显示这个开关。
- 两个版本的账号、收藏是同一套。
