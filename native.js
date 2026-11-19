/* 布兜兜 App（Capacitor）专用的小桥。网页里也会加载，但在浏览器里什么都不做。
 * - 标记 window.BDD_NATIVE，让 app.js 知道自己在 App 里（不注册 service worker、不显示「加到主屏幕」卡片、
 *   确认邮件 / 分享用 https://budoudou.ca 而不是 App 内部地址）
 * - 碰 NFC 卡 / 点 budoudou.ca 链接 → 系统直接打开 App（Universal Links / App Links）→ 这里接住网址，带着 ?c=卡号 打开对应页面
 * - Android 返回键：先关弹窗，再后退，最后退出
 */
(function () {
  var Cap = window.Capacitor;
  var native = !!(Cap && Cap.isNativePlatform && Cap.isNativePlatform());
  window.BDD_NATIVE = native;
  if (!native) return;

  var P = Cap.Plugins || {};
  var platform = Cap.getPlatform ? Cap.getPlatform() : '';
  document.documentElement.classList.add('native', 'native-' + platform);

  // 从 budoudou.ca 的链接打开 App：只保留 ?参数 和 #页面，在 App 自己的页面里打开
  function openSiteUrl(raw) {
    var u;
    try { u = new URL(raw); } catch (e) { return; }
    if (!/(^|\.)budoudou\.ca$/i.test(u.hostname)) return;
    var target = (u.search || '') + (u.hash || '');
    if (!target) return;
    var here = location.search + location.hash;
    if (here === target) return;
    location.replace(location.origin + '/' + target);
  }

  if (P.App) {
    P.App.addListener('appUrlOpen', function (ev) { if (ev && ev.url) openSiteUrl(ev.url); });
    // App 是被链接冷启动的：拿启动网址
    if (P.App.getLaunchUrl) P.App.getLaunchUrl().then(function (r) { if (r && r.url) openSiteUrl(r.url); }, function () { /* ignore */ });

    if (platform === 'android') {
      P.App.addListener('backButton', function (ev) {
        var ov = document.querySelector('.ov.on');
        if (ov && ov.close) { ov.close(); return; }
        var modal = document.querySelector('.modal:not([hidden]) [data-close]');
        if (modal) { modal.click(); return; }
        if (location.hash && location.hash !== '#home') { history.back(); return; }
        if (ev && ev.canGoBack) { history.back(); return; }
        P.App.exitApp();
      });
    }
  }

  if (P.StatusBar && P.StatusBar.setStyle) {
    P.StatusBar.setStyle({ style: 'LIGHT' }).catch(function () { /* ignore */ });   // 白底深色字
  }
  window.addEventListener('load', function () {
    if (P.SplashScreen && P.SplashScreen.hide) setTimeout(function () { P.SplashScreen.hide().catch(function () { /* ignore */ }); }, 300);
  });
})();
