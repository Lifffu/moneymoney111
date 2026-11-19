// 导出 V07 背面信息块：PDF（104×80 mm，透明底）、透明 PNG、放在 V07 图上的预览 PNG
// 用法：node packaging/render_v07_back_info.js
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
(async () => {
  const dir = __dirname, b = await chromium.launch(), p = await b.newPage({ deviceScaleFactor: 4 });
  await p.goto('file://' + path.join(dir, 'v07_back_info.html')); await p.waitForTimeout(600);
  await p.pdf({ path: path.join(dir, 'Budoudou-V07-Back-Info-104x80.pdf'), width: '104mm', height: '80mm', printBackground: true, pageRanges: '1' });
  const el = await p.$('.blk'); await el.screenshot({ path: path.join(dir, 'Budoudou-V07-Back-Info-104x80.png'), omitBackground: true });
  if (fs.existsSync(path.join(dir, 'v07_back_preview.html'))) {
    const q = await b.newPage({ viewport: { width: 2000, height: 1840 } });
    await q.goto('file://' + path.join(dir, 'v07_back_preview.html')); await q.waitForTimeout(600);
    await q.screenshot({ path: path.join(dir, 'Budoudou-V07-Back-Preview.png') });
    await q.screenshot({ path: path.join(dir, 'Budoudou-V07-Back-Preview-zoom.png'), clip: { x: 1335, y: 580, width: 590, height: 740 } });
  }
  await b.close();
})();
