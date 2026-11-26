/* 布兜兜 app 外壳：离线也能打开，接收「它想你了」的通知
 * 改了网站文件不用改这里：网页和脚本每次都先上网拿最新的，拿不到才用缓存 */
var CACHE = 'budoudou-v22';   // 换了图片就改这个版本号（图片是先用缓存的，不改的话老用户看不到新图）
var SHELL = ['./', 'index.html', 'style.css', 'theme.css', 'config.js', 'i18n.js', 'data.js', 'persona.js', 'backend.js', 'app.js', 'playground.js', 'images/icon-192.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).catch(function () { /* 离线安装失败也没关系 */ }));
  self.skipWaiting();
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return; // Supabase、字体之类不管
  var isImg = /\.(webp|png|jpg|jpeg|svg|gif)$/i.test(url.pathname);
  if (isImg) {
    // 图片：先用缓存，没有再下载
    e.respondWith(caches.match(req).then(function (hit) {
      return hit || fetch(req).then(function (res) {
        if (res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
        return res;
      });
    }));
    return;
  }
  // 网页、脚本、样式：先上网拿最新的，失败了用缓存
  e.respondWith(fetch(req).then(function (res) {
    if (res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
    return res;
  }).catch(function () {
    return caches.match(req, { ignoreSearch: req.mode === 'navigate' }).then(function (hit) { return hit || caches.match('index.html'); });
  }));
});

// 通知：{ title, body, url, tag, icon }
self.addEventListener('push', function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Budoudou', {
    body: d.body || '', tag: d.tag || 'budoudou', icon: d.icon || 'images/icon-192.png', badge: 'images/favicon-64.png',
    data: { url: d.url || './' }
  }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) { if ('focus' in list[i]) { list[i].navigate(url); return list[i].focus(); } }
    return self.clients.openWindow(url);
  }));
});
