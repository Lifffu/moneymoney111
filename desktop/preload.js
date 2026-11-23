// 网页只能用下面这几个功能，碰不到电脑上的其他东西
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('pet', {
  get: () => ipcRenderer.invoke('pet:get'),
  area: (x, y) => ipcRenderer.invoke('pet:area', x, y),
  move: (x, y) => ipcRenderer.send('pet:move', x, y),
  solid: (on) => ipcRenderer.send('pet:solid', !!on),
  menu: () => ipcRenderer.send('pet:menu'),
  on: (ch, fn) => {
    const ok = ['pet:state', 'pet:feed', 'pet:wave', 'pet:away'];
    if (ok.includes(ch)) ipcRenderer.on(ch, (_e, data) => fn(data));
  },
});
