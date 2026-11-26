// 客户端窗口（打开的是 budoudou.ca）：网站只能用这几个功能 —— 告诉桌宠拥有哪些布兜兜、把某一只放到桌面上
const { contextBridge, ipcRenderer } = require('electron');
const arg = (k) => { const a = process.argv.find((x) => x.startsWith('--bdd-' + k + '=')); return a ? a.split('=')[1] : ''; };
contextBridge.exposeInMainWorld('budoudouDesktop', {
  glass: arg('glass') === '1',
  os: arg('os'),
  version: arg('version'),
  lang: arg('lang'),                                                         // 和桌宠同一种语言
  onLang: (fn) => ipcRenderer.on('client:lang', (_e, l) => fn(l)),
  setLang: (l) => ipcRenderer.send('client:setlang', String(l || '')),
  setOwned: (ids) => ipcRenderer.send('client:owned', Array.isArray(ids) ? ids.filter((x) => typeof x === 'string').slice(0, 50) : []),
  petOnDesktop: (id) => ipcRenderer.send('client:pet', String(id || '')),
  retry: () => ipcRenderer.send('client:retry'),
  // 布兜兜之间分过几次饼干（和好进度）：网站乐园和桌面共用一份
  getBonds: () => ipcRenderer.invoke('client:getBonds'),
  setBonds: (m) => ipcRenderer.send('client:bonds', m && typeof m === 'object' ? m : {}),
});
