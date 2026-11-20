// 导出 v4：刀版 PDF/预览、头卡印刷 PDF、陈列正面效果图
// 用法：node packaging/render_display6_v4.js
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
(async () => {
  const dir = __dirname, b = await chromium.launch(), p = await b.newPage();
  const svg = fs.readFileSync(path.join(dir, 'Budoudou-Display6-Dieline-v4.svg'), 'utf8');
  const m = /width="(\d+)mm" height="(\d+)mm"/.exec(svg);
  await p.setContent('<html><body style="margin:0">' + svg + '</body></html>');
  await p.pdf({ path: path.join(dir, 'Budoudou-Display6-Dieline-v4.pdf'), width: m[1] + 'mm', height: m[2] + 'mm', printBackground: true, pageRanges: '1' });
  const W = Math.round(m[1] * 1.6), H = Math.round(m[2] * 1.6);
  await p.setViewportSize({ width: W, height: H });
  await p.setContent('<html><body style="margin:0">' + svg.replace(/width="\d+mm" height="\d+mm"/, `width="${W}" height="${H}"`) + '</body></html>');
  await p.screenshot({ path: path.join(dir, 'Budoudou-Display6-Dieline-v4-preview.png') });
  const h = fs.readFileSync(path.join(dir, 'display6_v4_header.html'), 'utf8'); const hm = /width:([\d.]+)mm;height:([\d.]+)mm/.exec(h);
  await p.goto('file://' + path.join(dir, 'display6_v4_header.html')); await p.waitForTimeout(800);
  await p.pdf({ path: path.join(dir, 'Budoudou-Display6-v4-Header-Inside-Print.pdf'), width: hm[1] + 'mm', height: hm[2] + 'mm', printBackground: true, pageRanges: '1' });
  const q = await b.newPage({ viewport: { width: 1800, height: 1560 }, deviceScaleFactor: 1 });
  await q.goto('file://' + path.join(dir, 'display6_v4_front.html')); await q.waitForTimeout(900);
  await q.locator('.v4scene').screenshot({ path: path.join(dir, 'Budoudou-Display6-v4-Front.png') });
  await b.close();
})();
