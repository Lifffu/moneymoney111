// 右键菜单面板：只能读菜单状态、点按钮
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('menu', {
  on: (fn) => ipcRenderer.on('menu:state', (_e, s) => fn(s)),
  act: (cmd, arg) => ipcRenderer.send('menu:act', String(cmd), arg == null ? null : (typeof arg === 'boolean' ? arg : String(arg))),
  size: (w, h) => ipcRenderer.send('menu:size', +w || 300, +h || 400),
});
