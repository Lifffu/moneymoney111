# 布兜兜 · 小崽人格测试

一个类似 MBTI 的趣味人格测试网站：20 道题 → 测出你是 14 只毛绒小崽中的哪一只 → 结果下面直接「购买盲盒」。

纯静态网页（HTML + CSS + JS），不需要服务器、不需要数据库，手机打开体验最佳。

## 文件说明

| 文件 | 作用 |
| --- | --- |
| `config.js` | **店铺设置**：品牌名、价格、购买链接、淘口令、微信号、二维码（主要改这个） |
| `data.js` | 14 只小崽的名字、人格文案、最佳拍档，以及 20 道测试题 |
| `index.html` / `style.css` / `app.js` | 页面、样式、逻辑 |
| `images/` | 小崽照片（800×800 正方形） |

## 怎么接上你的店铺

打开 `config.js`，至少填一种购买方式：

- `blindBoxUrl`：盲盒商品链接（淘宝 / 微店 / 小红书 / 抖音小店），点按钮直接跳转
- `dollUrls`：每一款单独的购买链接（填了才会出现「直接带走我的本命款」按钮）
- `taobaoCode`：淘口令（微信里打不开淘宝链接，用口令更稳）
- `wechatId`：微信号，用户一键复制加你下单
- `qrcodeImage`：二维码图片，把图片放进 `images/` 再填路径，如 `images/qrcode.jpg`

在微信里打开网页时，如果你同时填了链接和口令 / 微信号，会弹出选择框（因为微信会拦截淘宝链接）。

## 测试是怎么算的

不是严格的 MBTI，而是我们自己的四个「小崽维度」：

| 维度 | 一边 | 另一边 |
| --- | --- | --- |
| 能量 | 热闹派 | 宅宅派 |
| 脑回路 | 务实派 | 幻想派 |
| 内心 | 理智派 | 心软派 |
| 节奏 | 计划派 | 随缘派 |

每个维度 5 道题。答完后算出用户在四个维度上的位置，再和 `data.js` 里每只小崽的 `profile` 比，选最接近的那只。
想让某只更容易 / 更难被测出来，改它的 `profile` 就行。随便乱答的话，每只大约 6% 的概率；二哈哈和樱桃象的「脑回路」是 0（两边都行），所以各约 12%。

## 价格

`config.js` 里：`currency`（货币符号，默认 `CA$`）、`blindBoxPrice`（现价 19.99）、`originalPrice`（划线原价 21.99，填 `null` 就不显示划线价）。

## 预览某只小崽的结果页

在网址后面加 `?doll=小崽英文名`，例如 `index.html?doll=fox`。英文名就是 `data.js` 里的 key：
dog / lamb / bunny / panda / siamese / husky / otter / fox / penguin / teddy / redpanda / elephant / piggy / calico

## 本地预览

```bash
python3 -m http.server 8000
# 浏览器打开 http://localhost:8000
```

> 直接双击 `index.html` 也能用，但「生成分享卡片」需要通过网址访问才能导出图片。

## 免费上线（GitHub Pages）

1. 把代码合并到仓库的 `main` 分支
2. 仓库 Settings → Pages → Source 选 `main` 分支、`/ (root)` 目录，保存
3. 几分钟后访问 `https://<你的用户名>.github.io/<仓库名>/`

国内访问 GitHub Pages 可能较慢，也可以把这些文件原样上传到 Gitee Pages、腾讯云 / 阿里云对象存储（开启静态网站）等。
