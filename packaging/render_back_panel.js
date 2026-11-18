// 把 back_panel.html 导出成印刷用 PDF（146 × 186 mm，含 3 mm 出血）和预览 PNG
// 用法：node packaging/render_back_panel.js
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const dir = __dirname, b = await chromium.launch(), p = await b.newPage({ deviceScaleFactor: 4 });
  await p.goto('file://' + path.join(dir, 'back_panel.html')); await p.waitForTimeout(500);
  await p.pdf({ path: path.join(dir, 'Budoudou-Back-Panel-140x180-FR-EN.pdf'), width: '146mm', height: '186mm', printBackground: true });
  await p.setViewportSize({ width: 552, height: 703 }); // 146×186 mm @ 96dpi
  await p.screenshot({ path: path.join(dir, 'Budoudou-Back-Panel-preview.png'), scale: 'device' });
  await b.close();
})();
