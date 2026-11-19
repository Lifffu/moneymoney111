// 导出 6 只装展示盒：刀版 PDF、外面 / 里面印刷稿 PDF（各有带刀线和不带刀线两版）、预览 PNG、合上 / 展开效果图
// 用法：node packaging/render_display6.js
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
(async () => {
  const dir = __dirname, b = await chromium.launch(), p = await b.newPage();
  const size = /size: (\d+)mm (\d+)mm/.exec(fs.readFileSync(path.join(dir, 'display6_outside.html'), 'utf8'));
  const PW = +size[1], PH = +size[2];
  const svg = fs.readFileSync(path.join(dir, 'Budoudou-Display6-Dieline-v1.svg'), 'utf8');
  await p.setContent('<html><body style="margin:0">' + svg + '</body></html>');
  await p.pdf({ path: path.join(dir, 'Budoudou-Display6-Dieline-v1.pdf'), width: PW + 'mm', height: PH + 'mm', printBackground: true, pageRanges: '1' });
  for (const [src, out] of [['display6_outside', 'Budoudou-Display6-Outside-v1'], ['display6_inside', 'Budoudou-Display6-Inside-Header-v1']]) {
    for (const [suf, tag] of [['', ''], ['_dieline', '-with-Dieline']]) {
      await p.goto('file://' + path.join(dir, src + suf + '.html')); await p.waitForTimeout(700);
      await p.pdf({ path: path.join(dir, out + tag + '.pdf'), width: PW + 'mm', height: PH + 'mm', printBackground: true, pageRanges: '1' });
    }
  }
  const k = 1.9;
  await p.setViewportSize({ width: Math.round(PW * 3.7795 / k), height: Math.round(PH * 3.7795 / k) });
  for (const [src, out] of [['display6_outside_dieline', 'Budoudou-Display6-Outside-preview.png'], ['display6_inside_dieline', 'Budoudou-Display6-Inside-preview.png']]) {
    await p.goto('file://' + path.join(dir, src + '.html')); await p.waitForTimeout(700);
    await p.evaluate(k => { document.body.style.zoom = 1 / k; }, k);
    await p.screenshot({ path: path.join(dir, out) });
  }
  const m = await b.newPage({ viewport: { width: 1600, height: 1300 }, deviceScaleFactor: 2 });
  for (const [src, out] of [['display6_mock_closed', 'Budoudou-Display6-Mockup-Closed.png'], ['display6_mock_open', 'Budoudou-Display6-Mockup-Open.png']]) {
    await m.goto('file://' + path.join(dir, src + '.html')); await m.waitForTimeout(800);
    await m.screenshot({ path: path.join(dir, out) });
  }
  await b.close();
})();
