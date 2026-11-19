// 导出 6 只装整盒：印刷稿 PDF（只有设计 / 设计 + 刀线）、预览 PNG、成盒效果图 PNG
// 用法：node packaging/render_6pack.js
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
(async () => {
  const dir = __dirname, b = await chromium.launch(), p = await b.newPage();
  const size = /size: (\d+)mm (\d+)mm/.exec(fs.readFileSync(path.join(dir, '6pack_art.html'), 'utf8'));
  const PW = +size[1], PH = +size[2];
  for (const [src, out] of [['6pack_art.html', 'Budoudou-6Pack-Art-v1.pdf'], ['6pack_art_dieline.html', 'Budoudou-6Pack-Art-with-Dieline-v1.pdf']]) {
    await p.goto('file://' + path.join(dir, src)); await p.waitForTimeout(800);
    await p.pdf({ path: path.join(dir, out), width: PW + 'mm', height: PH + 'mm', printBackground: true, pageRanges: '1' });
  }
  // 预览图（带刀线）
  const k = 1.9;
  await p.setViewportSize({ width: Math.round(PW * 3.7795 / k * 1.0), height: Math.round(PH * 3.7795 / k) });
  await p.goto('file://' + path.join(dir, '6pack_art_dieline.html')); await p.waitForTimeout(800);
  await p.evaluate(k => { document.body.style.zoom = 1 / k; }, k);
  await p.screenshot({ path: path.join(dir, 'Budoudou-6Pack-Art-preview.png') });
  // 成盒效果图
  const m = await b.newPage({ viewport: { width: 1600, height: 1100 }, deviceScaleFactor: 2 });
  await m.goto('file://' + path.join(dir, '6pack_mockup.html')); await m.waitForTimeout(800);
  await m.screenshot({ path: path.join(dir, 'Budoudou-6Pack-Mockup.png') });
  await b.close();
})();
