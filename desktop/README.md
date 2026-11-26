# 布兜兜电脑版（Windows / Mac）

两部分：
1. **桌宠**：一只布兜兜住在桌面上。每只脾气不同（`../pet-traits.js`，和网站乐园共用）：走路方式、活泼程度、能忍几下戳、会不会叼鼠标、黏不黏人、招牌小动作、会主动聊的话题。
   - 主动聊天：隔 12~25 分钟问你一个小问题，点按钮回答（托盘里可以关）
   - 戳太多会生气，鼠标靠近就躲开（不会跑太快）；来回摸摸它或者双击喂饼干就和好
   - 调皮的（猴子、哈士奇、小狗……）鼠标在它身上停一秒，可能把鼠标叼走一两秒；你用力一甩鼠标就抢回来
     - Windows 用系统自带的 PowerShell + user32.dll 挪鼠标（隐藏窗口），Mac 用 osascript + CoreGraphics；都不行就只叼一个「假鼠标」
     - 前台是全屏游戏 / 视频 / 演示、或者电脑 2 分钟没人动：不聊天、不叼鼠标（托盘里「调皮模式」可以关）
   - 不联网、不收集信息
2. **客户端窗口**（托盘 / 右键 →「打开布兜兜」，第一次打开会自动出现）：磨砂玻璃外壳里就是 budoudou.ca，所有功能都能用。
   - Windows 11 用亚克力效果，Mac 用 vibrancy；Windows 10 没有透明效果，用浅色背景
   - 网站检测到 `window.budoudouDesktop` 会加上 `html.bdd-app`（样式在 theme.css 最后），换页和弹窗有动画
   - 在网站拆到隐藏款 → 桌宠的「换一只」里自动解锁；图鉴里多一个「放到桌面上」按钮
   - 结账（Stripe）在窗口里打开，别的外部链接用系统浏览器打开；断网显示 offline.html

本地调试：`BDD_SITE=http://localhost:8765 npm start`（客户端窗口指向本地网站），`app://pet/pet.html?fast=1`（聊天、叼鼠标不用等）。

## 打包（在 Linux 上）

```bash
cd desktop
npm install
sudo apt install nsis          # Windows 安装包用
npm run dist:win               # → dist/Budoudou-Setup.exe（文件名固定，不带版本号）
npm run dist:mac               # → dist/Budoudou-Mac-Apple.zip / Budoudou-Mac-Intel.zip
```

- Windows：electron-builder 先打出程序，resedit 换图标，Linux 版 NSIS 做安装包（不需要 Wine）。装在用户目录，不需要管理员权限，带卸载。
- Mac：@electron/packager 打出 .app 压成 zip，**没有签名**。用户第一次打开要在「系统设置 → 隐私与安全性」里点「仍要打开」。
- 想让用户打开时没有任何警告：
  - Mac：Apple Developer Program（99 美元 / 年）→ 签名 + 公证，要在 Mac 上打包。
  - Windows：代码签名证书（或 Azure Trusted Signing，约 10 美元 / 月），去掉「Windows 已保护你的电脑」。

## 发布

安装包都超过 100 MB，Cloudflare Pages 放不下（单个文件最多 25 MB），放在 Cloudflare R2：
1. Cloudflare → R2 → 新建桶 `budoudou-downloads`
2. 桶的 Settings → Custom Domains → 连接 `download.budoudou.ca`
3. 把 `dist/` 里的 3 个文件传上去（文件名不要改）
4. 网站 `config.js` 的 `downloads` 里已经填好这 3 个地址；以后出新版本改文件名和 `version`

## 本地试运行

```bash
npm start
```


## 发新版本（三步）

1. `desktop/package.json` 里把 `version` 加一（比如 1.3.3 → 1.3.4），然后 `npm run dist:win` 和 `npm run dist:mac`。
2. 把 `dist/` 里的 `Budoudou-Setup.exe`、`Budoudou-Mac-Apple.zip`、`Budoudou-Mac-Intel.zip` 传到 R2，同名覆盖。
3. 网站这边改两处再部署：
   - `desktop-latest.json`：`version` 改成新版本号，三个链接后面的 `?v=` 换个新值；
   - `config.js` 的 `downloads` 里三个链接的 `?v=` 换成同一个新值。

装着旧版的人：桌宠会自己冒泡问「有新版本啦～要更新吗？」（同一个版本一天最多问一次），右键菜单顶上也会出现「有新版本啦」。
