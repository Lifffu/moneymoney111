# 布兜兜桌宠（Windows / Mac）

一只布兜兜站在任务栏上：走路、说话（用网站上同一套台词）、睡觉、被拖、被戳、吃饼干。不联网、不收集信息。

## 打包（在 Linux 上）

```bash
cd desktop
npm install
sudo apt install nsis          # Windows 安装包用
npm run dist:win               # → dist/Budoudou-Pet-Setup-1.0.0.exe
npm run dist:mac               # → dist/Budoudou-Pet-mac-apple-silicon-1.0.0.zip / ...-intel-1.0.0.zip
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
