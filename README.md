# 布兜兜 · 小崽人格测试

一个类似 MBTI 的趣味人格测试网站：20 道题 → 测出你是 14 只常规小崽中的哪一只 → 结果下面直接「购买盲盒」。
全系列 17 款 = 14 款常规 + 3 款隐藏。买家拆盒后用手机碰一下盒子里的 NFC 卡，就能把小崽收进自己的「图鉴」。
手机和电脑都做了适配。

网页本身是纯静态的（HTML + CSS + JS）。账户和 NFC 激活用免费的 Supabase 做后台；没配置 Supabase 时自动进入「演示模式」。

## 文件说明

| 文件 | 作用 |
| --- | --- |
| `config.js` | **店铺设置**：品牌名、默认语言、价格、购买链接、Instagram、邮箱、微信号、二维码（主要改这个） |
| `i18n.js` | 界面上的固定文字（中文 / English / Français） |
| `data.js` | 14 只常规 + 3 款隐藏款的名字和文案，以及 20 道测试题 |
| `index.html` / `style.css` / `app.js` | 页面、样式、逻辑 |
| `backend.js` | 账户 + NFC 激活（Supabase 或演示模式） |
| `supabase/schema.sql` | 数据库：在 Supabase 里运行一次 |
| `supabase/email/confirm-signup.html` | 三语注册确认邮件模板 |
| `tools/make_cards.py` | 生成 NFC 卡激活码（给供应商写卡 + 导入数据库） |
| `images/` | 网站用的小崽图：抠图 + 轻卡通处理（柔化质感、提亮颜色、贴纸白边），透明背景 WebP |
| `images/cutouts-realistic/` | 同一批抠图的写实版（没加卡通效果），想换回来就把它们复制到 `images/` 覆盖 |

## 怎么接上你的店铺

打开 `config.js`，至少填一种购买方式：

- `blindBoxUrl`：盲盒商品链接（Shopify / Etsy / 任何网店），点按钮直接跳转
- `dollUrls`：每一款单独的购买链接（填了才会出现「直接带走我的本命款」按钮）
- `instagram`：IG 账号（不带 @），用户点了直接打开 IG 私信
- `email`：下单邮箱，用户一键复制
- `wechatId`：微信号（华人顾客）
- `qrcodeImage`：二维码图片，把图片放进 `images/` 再填路径，如 `images/qrcode.jpg`

只填了网店链接时，按钮直接跳转；填了多种方式时，会弹出选择框。

## 语言

页面顶部有固定的 🌐 FR / EN / 中文 切换按钮，所有页面都看得到，用户选过之后会记住。
默认语言由 `config.js` 的 `defaultLang` 决定：`'auto'` = 跟随浏览器（法语→FR，英语→EN，中文→中文，其他→FR）。
也可以用网址直接指定：`index.html?lang=en`。

所有文字都有三种语言：小崽资料和题目在 `data.js`，按钮等界面文字在 `i18n.js`。价格会按语言自动显示成 `19,99 $`（法语）或 `$19.99`（英语）。

## 测试是怎么算的

不是严格的 MBTI，而是我们自己的四个「小崽维度」：

| 维度 | 一边 | 另一边 |
| --- | --- | --- |
| 能量 Energy | 热闹派 Social | 宅宅派 Homebody |
| 脑回路 | 务实派 | 幻想派 |
| 内心 | 理智派 | 心软派 |
| 节奏 | 计划派 | 随缘派 |

每个维度 5 道题，每题 5 档：完全是 A / 比较像 A / 都有点 / 比较像 B / 完全是 B（2 / 1 / 0 / 1 / 2 分）。
答完后先看每个维度偏哪一边（打平时看哪边被选的题数多），再和 `data.js` 里每只小崽的 `profile` 比，选最接近的那只。

> 这是娱乐测试，不是心理测量。网站底部已经写了「仅供娱乐」，宣传时也不要说「科学测出你的人格」。

### 「这个结果像你吗？」反馈

结果页有两个按钮：😍 好像！/ 🤔 不太像。每次结果只能投一次，存到 Supabase 的 `quiz_feedback` 表（访客只能写，不能读）。
上线一段时间后，在 Supabase 的 SQL Editor 运行：

```sql
select doll_id, count(*) as votes, round(100.0 * avg(accurate::int)) as pct_yes
  from quiz_feedback group by 1 order by pct_yes;
```

`pct_yes` 低的那只，说明它的描述不太贴切。去 `data.js` 改它的文案，或者调整相关题目。
想让某只更容易 / 更难被测出来，改它的 `profile` 就行。随便乱答的话：14 只里 12 只各约 6.3%；浓缩（企鹅）和蓝莓（大象）各有一个维度是 0（两边都行），各约 12%。
隐藏款不会出现在测试结果里，只能靠拆盒。

## 价格

`config.js` 里：`currency`（货币代码，默认 `CAD`）、`blindBoxPrice`（现价 19.99）、`originalPrice`（划线原价 21.99，填 `null` 就不显示划线价）。

## 预览某只小崽的结果页

在网址后面加 `?doll=小崽英文名`，例如 `index.html?doll=fox&lang=fr`。英文名就是 `data.js` 里的 key：
dog / panda / siamese / husky / otter / fox / penguin / teddy / redpanda / elephant / piggy / duck / bunny / monkey

## 演示模式

`config.js` 没填 Supabase 时，网站自动进入演示模式：注册、激活、图鉴都能用，但数据只存在当前浏览器里。
演示激活码：`DEMO-小崽英文名-1/2/3`，例如 `DEMO-FOX-1`、`DEMO-SECRET_SHEEP-1`（大隐藏）、`DEMO-SECRET_CAT-2`。
也可以直接打开 `index.html?c=DEMO-FOX-1`，模拟手机碰卡。

## 本地预览

```bash
python3 -m http.server 8000
# 浏览器打开 http://localhost:8000
```

> 直接双击 `index.html` 也能用，但「生成分享卡片」需要通过网址访问才能导出图片。

## 隐藏款

| 款式 | 级别 | 概率（每款） | 原型 |
| --- | --- | --- | --- |
| 棉花糖 Marshmallow / Guimauve | 大隐藏 👑 | 1/68 | 白色小羊（成品原色） |
| 提拉米苏 Tiramisu | 小隐藏 | 1/34 | 三花猫（成品原色） |
| 玫瑰 Rose | 小隐藏 | 1/34 | 第一批照片里的粉色长耳兔（成品原色） |

- 首页和图鉴里，没解锁的隐藏款只显示黑色剪影 + 「?」，刷卡激活后才露出真面目。
- 概率在 `config.js` 的 `secretOdds` 改；不想公开就把 `showOdds` 改成 `false`。
- 名字和文案在 `data.js` 最下面的 `SECRETS`。
- 隐藏款都是现有成品，不改颜色。`images/secret_*.webp` 用的是产品照片抠图。

### 隐藏款专属功能

- **编号**：隐藏款按激活顺序编号，揭晓和碰一碰时显示「第 3 只 / 共 15 只」。
- **取名字**：主人可以给隐藏款取名字，也可以告诉它怎么称呼自己。朋友碰到时只看得到它的名字，它怎么叫你只有主人自己看得到。
- **记得你**：主人碰自己的隐藏款时，它会说认识第几天、几天没来、今天来第二次。
- **每天一句**：三花是今日运势，小羊是今天的云，玫瑰是今日情话。按日期组合，每天换一条。
- **普通款**：碰一碰页面底部有一行带小锁的提示：「隐藏款会记住你的名字，每天跟你说不一样的话」。
- 台词在 `persona.js` 的 `SECRET_EXTRAS` 里。
- **已经上线的 Supabase 要跑一次升级**：Supabase 后台 → SQL Editor → 粘贴 `supabase/upgrade-02-secret-extras.sql` → Run。这个文件可以重复跑，已激活的卡不受影响。不跑的话网站照常能用，只是隐藏款没有编号，也取不了名字。

### 合成 / 粉碎 / 积分 / 养成

**要先在 Supabase 跑 `supabase/upgrade-03-game.sql`**（需要先跑过 upgrade-02）。所有数字都写在这个文件里，想改就改，改完重新 Run。

- **合成**：同一款、同星级的 3 只合成 1 只高一星，最高 3★，隐藏款也能合成。3 张卡的贴纸以后都显示合成后的那只。
- **粉碎**：只限普通款。1★ 50 / 2★ 180 / 3★ 600 积分。粉碎的只是网站上的记录，实物玩偶还在顾客手里；那张卡的贴纸以后显示告别画面。
- **其他积分来源**：激活一张卡 +20，每天签到 +5。
- **养成**：
  - 吃的、玩的：送给某一只，加亲密度，Lv1～10。
  - 背景：买一次，所有布兜兜都能换上，朋友碰贴纸时也看得到。
- **优惠券**：600 积分换 3 加元，每月 1 张。券码在 Supabase → Table Editor → `coupons`。顾客用券后，在 `redeemed_at` 填上日期，算作核销。
- **星级解锁**：

  | | 1★ | 2★ | 3★ |
  |---|---|---|---|
  | 普通款 | 基础功能 | 取名字、记得你、银色光环 | AI 聊天（即将开放）、金色光环、闪光背景 |
  | 隐藏款 | 编号、名字、记得你、每日一句 | AI 聊天（即将开放） | 首页名人堂 |

## NFC 激活怎么上线

### 原理

每张 NFC 卡（NTAG215）里写一个网址：`https://你的域名/?c=激活码`。买家用手机碰一下卡 → 打开网站 → 登录或注册 → 卡片自动激活，小崽进入图鉴。
**每张卡只能激活一次**，由数据库保证；就算同时有两个人刷同一张卡，也只会有一个成功。手机不支持 NFC 的买家，可以在「我的图鉴」里手动输入卡片背面的激活码。

### 第 1 步：买域名（必须最先做）

卡里的网址写进去、加锁之后**永远改不了**。所以先买好正式域名，网站部署到这个域名上，再生成激活码。

### 第 2 步：建 Supabase 数据库（免费）

1. 去 supabase.com 注册，新建一个项目（区域选离加拿大近的，比如 US East）。
2. 左侧 **SQL Editor** → 新建 → 把 `supabase/schema.sql` 全部粘进去 → **Run**。
3. **Authentication → Providers**：确认 Email 已开启。
   - 想让买家注册后马上能激活，可以在 Email 设置里关掉 *Confirm email*；不关的话，买家要先去邮箱点确认链接。
4. **Authentication → URL Configuration**：Site URL 填你的正式域名。
5. **Project Settings → API**：复制 *Project URL* 和 *anon public* key，填进 `config.js` 的 `supabaseUrl`、`supabaseAnonKey`。
   （anon key 本来就是公开的，数据库权限由 `schema.sql` 里的规则控制，普通用户改不了卡片。）

### 第 2.5 步：注册确认邮件

买家注册后要先去邮箱点确认链接，才能激活卡片（防止乱填邮箱）。

1. **Authentication → Emails → Templates → Confirm signup**：
   - Subject 填：`Confirme ton courriel · Confirm your email · 确认你的邮箱 — Budoudou`
   - 内容粘贴 `supabase/email/confirm-signup.html`（中英法三语，品牌配色）。
2. **Authentication → URL Configuration → Redirect URLs** 加一条：`https://你的域名/**`
   确认链接会带上卡号（`?c=...`）跳回网站。所以就算买家在别的手机或浏览器里点开邮件，卡片也会自动激活。
3. **一定要接自己的发信服务（SMTP）**：据我了解，Supabase 自带的发信只适合测试，有很低的发送上限，而且可能只发给团队成员。正式上线前，在 **Authentication → Emails → SMTP Settings** 接一个发信服务（比如 Resend、Brevo，都有免费额度），发件人用你自己域名的邮箱，比如 `hello@你的域名`。这一步也需要先有域名。
4. 网站上已经做好：「去邮箱确认」页面、60 秒后可以「重新发送」、没确认就登录会提示先确认、链接过期会提示。

### 第 3 步：生成激活码

```bash
python3 tools/make_cards.py --site https://你的域名 --batch B1 \
  --plan "dog=18,panda=18,siamese=18,husky=18,otter=18,fox=18,penguin=18,teddy=18,redpanda=18,elephant=18,piggy=18,duck=18,bunny=18,monkey=18,secret_cat=8,secret_bunny=8,secret_sheep=4"
```

`--plan` 写每一款几张卡，要和实际装盒数量一致。第一批实际是 **997 盒**（批次 S1）：大隐藏 15 只（公布概率 1/68）、两款小隐藏各 29 只（约 1/34），14 款常规各 66 只。会在 `tools/output/` 生成两个文件：
- `cards_B1.csv`：序号、款式、激活码、网址。**发给 NFC 卡供应商**，也是你装盒时的对照表。
- `cards_B1.sql`：粘贴到 Supabase SQL Editor 运行，把这批卡导入数据库。

`tools/output/` 不会提交到 git（激活码等于「兑换券」，不要公开）。**请自己备份好这两个文件。**

### 第 4 步：写卡

- **省事的做法**：把 CSV 发给 NFC 卡供应商，请他们「按表写入网址 + 加锁（只读）」，并在卡背面印**序号**和**激活码**。
- **自己写**：手机装 NFC Tools，选写入 → 添加记录 → 网址 → 填 CSV 里的网址 → 写入；确认能打开之后，再用「其他 → 锁定标签」永久锁定。**锁定不可撤销**，一定先测试再锁。

### 碰一碰（贴纸贴在手机壳背面）

同一张 NFC 贴纸有两个用途，网站会根据卡的状态自动切换：

| 情况 | 网站显示 |
|---|---|
| 卡**没激活**（刚拆盒） | 激活流程：登录 → 激活 → 揭晓动画。数据库**不会透露**没激活的卡是哪只 |
| 卡**已激活**，朋友碰一下 | 「碰一碰」展示页：小崽从天上掉下来、弹一弹、冒对话气泡，戳它会冒爱心；隐藏款有光芒，大隐藏还有皇冠和彩纸。下面有「测测我是哪只」「我也想拆一个」按钮 |
| 卡已激活，**主人自己**碰 | 同样的动画，加一句「这是你的小崽」 |

- 激活成功后，弹窗里会提示「把贴纸贴在手机壳背面」，并有按钮可以预览朋友看到的样子；
- 在「我的图鉴」里点已收集的小崽，也能预览；
- 测试：在网址后面加 `#c-激活码`（比如 `#c-DEMO-FOX-1`），效果和碰卡一样；
- 数据库函数是 `schema.sql` 里的 `card_status`。已经运行过 `schema.sql` 的话，**再运行一次**就会加上，不会影响已有数据。

### 第 5 步：装盒

按 CSV 对照：哪张卡（看序号）装进哪只小崽的盒子。卡装错了，买家激活出来的会是另一只。

## 免费上线（GitHub Pages）

1. 把代码合并到仓库的 `main` 分支
2. 仓库 Settings → Pages → Source 选 `main` 分支、`/ (root)` 目录，保存
3. 几分钟后访问 `https://<你的用户名>.github.io/<仓库名>/`

国内访问 GitHub Pages 可能较慢，也可以把这些文件原样上传到 Gitee Pages、腾讯云 / 阿里云对象存储（开启静态网站）等。
