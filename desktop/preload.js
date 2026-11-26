// 桌宠网页只能用下面这几个功能，碰不到电脑上的其他东西
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('pet', {
  get: () => ipcRenderer.invoke('pet:get'),
  area: (x, y) => ipcRenderer.invoke('pet:area', x, y),
  busy: () => ipcRenderer.invoke('pet:busy'),
  steal: (on, ox, oy) => ipcRenderer.invoke('pet:steal', !!on, +ox || 0, +oy || 0),
  move: (x, y) => ipcRenderer.send('pet:move', x, y),
  solid: (on) => ipcRenderer.send('pet:solid', !!on),
  menu: () => ipcRenderer.send('pet:menu'),
  open: () => ipcRenderer.send('pet:open'),
  update: () => ipcRenderer.send('pet:updateGo'),
  log: (m) => ipcRenderer.send('pet:log', String(m).slice(0, 600)),   // 写进 budoudou.log，查问题用
  on: (ch, fn) => {
    const ok = ['pet:state', 'pet:feed', 'pet:wave', 'pet:away', 'pet:cursor', 'pet:stealEnd', 'pet:unlock', 'pet:visitWarn', 'pet:leave', 'pet:arrive', 'pet:kept', 'pet:others', 'pet:meet', 'pet:bond', 'pet:update'];
    if (ok.includes(ch)) ipcRenderer.on(ch, (_e, data) => fn(data));
  },
});
