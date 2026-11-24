// 布兜兜桌宠：一只透明的布兜兜站在任务栏上，走来走去、说话、睡觉，可以拖、可以戳
// 只在本机运行，不联网、不收集任何信息（打开网站除外）
const { app, BrowserWindow, Tray, Menu, ipcMain, screen, shell, nativeImage, powerMonitor, protocol, net } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');

// 页面和图片走自己的 app:// 地址（同一个来源），这样才能读图片像素来判断「鼠标是不是点在布兜兜身上」
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

const LINES = require('./lines.json');
const REGULAR = ['dog', 'panda', 'siamese', 'husky', 'otter', 'fox', 'penguin', 'teddy', 'redpanda', 'elephant', 'piggy', 'duck', 'bunny', 'monkey'];
const SECRETS = ['secret_sheep', 'secret_cat', 'secret_bunny'];
const SIZES = { s: [150, 190], m: [190, 240], l: [240, 300] };   // 窗口宽高（上面留位置给对话泡泡）
const SITE = 'https://budoudou.ca';

if (!app.requestSingleInstanceLock()) { app.quit(); process.exit(0); }

// ---------- 设置（存在用户目录里的一个小 JSON） ----------
const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');
function loadSettings() {
  let s = {};
  try { s = JSON.parse(fs.readFileSync(settingsFile(), 'utf8')); } catch { /* 第一次打开 */ }
  const sys = (app.getLocale() || 'fr').slice(0, 2);
  return {
    doll: REGULAR.includes(s.doll) || SECRETS.includes(s.doll) ? s.doll : REGULAR[Math.floor(Math.random() * REGULAR.length)],
    size: SIZES[s.size] ? s.size : 'm',
    lang: ['zh', 'en', 'fr'].includes(s.lang) ? s.lang : (['zh', 'en', 'fr'].includes(sys) ? sys : 'fr'),
    mute: !!s.mute,
    chatty: s.chatty !== false,
    unlocked: Array.isArray(s.unlocked) ? s.unlocked.filter((x) => SECRETS.includes(x)) : [],
  };
}
let S = null;
function saveSettings() { try { fs.mkdirSync(path.dirname(settingsFile()), { recursive: true }); fs.writeFileSync(settingsFile(), JSON.stringify(S)); } catch { /* ignore */ } }

const T = {
  zh: { change: '换一只', regular: '常规款', secret: '隐藏款', locked: '（在网站拆到后解锁）', size: '大小', small: '小', medium: '中', large: '大', mute: '安静一点（不说话）',
    lang: '语言', autostart: '开机自动出现', site: '打开 budoudou.ca', hide: '先藏起来', show: '叫它出来', quit: '让它回家（退出）', feed: '喂一块饼干', tray: '布兜兜' },
  en: { change: 'Change Budoudou', regular: 'Regular', secret: 'Secret', locked: ' (unlock on the website)', size: 'Size', small: 'Small', medium: 'Medium', large: 'Large', mute: 'Quiet mode (no talking)',
    lang: 'Language', autostart: 'Open at login', site: 'Open budoudou.ca', hide: 'Hide for now', show: 'Bring it back', quit: 'Send it home (quit)', feed: 'Give a cookie', tray: 'Budoudou' },
  fr: { change: 'Changer de Budoudou', regular: 'Réguliers', secret: 'Secrets', locked: ' (à débloquer sur le site)', size: 'Taille', small: 'Petit', medium: 'Moyen', large: 'Grand', mute: 'Mode silencieux (ne parle pas)',
    lang: 'Langue', autostart: 'Ouvrir au démarrage', site: 'Ouvrir budoudou.ca', hide: 'Cacher pour l’instant', show: 'Le faire revenir', quit: 'Le renvoyer à la maison (quitter)', feed: 'Donner un biscuit', tray: 'Budoudou' },
};
const tt = (k) => (T[S.lang] || T.fr)[k];
const dollName = (id) => (LINES[id] && LINES[id].name && LINES[id].name[S.lang]) || id;

let win = null, tray = null, hidden = false;

function workAreaFor(pt) {
  const d = pt ? screen.getDisplayNearestPoint(pt) : screen.getPrimaryDisplay();
  return d.workArea;
}
function createWindow() {
  const [w, h] = SIZES[S.size];
  const wa = workAreaFor();
  win = new BrowserWindow({
    width: w, height: h,
    x: Math.round(wa.x + wa.width * (0.55 + Math.random() * 0.3) - w / 2), y: wa.y + wa.height - h,
    transparent: true, frame: false, resizable: false, movable: false, minimizable: false, maximizable: false, fullscreenable: false,
    hasShadow: false, skipTaskbar: true, alwaysOnTop: true, show: false, backgroundColor: '#00000000',
    icon: path.join(__dirname, 'assets', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.setAlwaysOnTop(true, 'floating');
  if (process.platform === 'darwin') win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  win.setIgnoreMouseEvents(true, { forward: true });
  win.loadURL('app://pet/pet.html');
  win.once('ready-to-show', () => { win.showInactive(); });
  win.on('closed', () => { win = null; });
}
function send(ch, data) { if (win && !win.isDestroyed()) win.webContents.send(ch, data); }
function petState() {
  const b = win.getBounds();
  return { doll: S.doll, lang: S.lang, mute: S.mute, chatty: S.chatty, size: S.size, lines: LINES[S.doll] || null,
           names: Object.fromEntries(Object.keys(LINES).map((k) => [k, LINES[k].name])), area: workAreaFor({ x: b.x + b.width / 2, y: b.y + b.height / 2 }), win: b };
}

// ---------- 托盘 / 右键菜单 ----------
function buildMenu() {
  const radio = (id) => ({ label: dollName(id), type: 'radio', checked: S.doll === id, click: () => setDoll(id) });
  return Menu.buildFromTemplate([
    { label: tt('feed'), click: () => send('pet:feed') },
    { type: 'separator' },
    { label: tt('change'), submenu: [
      { label: tt('regular'), enabled: false }, ...REGULAR.map(radio),
      { type: 'separator' }, { label: tt('secret'), enabled: false },
      ...SECRETS.map((id) => (S.unlocked.includes(id) ? radio(id) : { label: '???' + tt('locked'), enabled: false })),
    ] },
    { label: tt('size'), submenu: [['s', 'small'], ['m', 'medium'], ['l', 'large']].map(([k, n]) => ({ label: tt(n), type: 'radio', checked: S.size === k, click: () => setSize(k) })) },
    { label: tt('lang'), submenu: [['zh', '中文'], ['en', 'English'], ['fr', 'Français']].map(([k, n]) => ({ label: n, type: 'radio', checked: S.lang === k, click: () => { S.lang = k; saveSettings(); refresh(); } })) },
    { label: tt('mute'), type: 'checkbox', checked: S.mute, click: (m) => { S.mute = m.checked; saveSettings(); refresh(); } },
    { label: tt('autostart'), type: 'checkbox', checked: app.getLoginItemSettings().openAtLogin, click: (m) => app.setLoginItemSettings({ openAtLogin: m.checked }) },
    { type: 'separator' },
    { label: tt('site'), click: () => shell.openExternal(SITE) },
    { label: hidden ? tt('show') : tt('hide'), click: toggleHidden },
    { label: tt('quit'), click: () => app.quit() },
  ]);
}
function refresh() {
  if (tray) { tray.setContextMenu(buildMenu()); tray.setToolTip(dollName(S.doll)); }
  send('pet:state', petState());
}
function setDoll(id) { S.doll = id; saveSettings(); refresh(); }
function setSize(k) {
  S.size = k; saveSettings();
  if (!win) return;
  const [w, h] = SIZES[k], b = win.getBounds(), wa = workAreaFor({ x: b.x, y: b.y });
  win.setBounds({ x: int(Math.min(b.x, wa.x + wa.width - w)), y: int(wa.y + wa.height - h), width: w, height: h });
  refresh();
}
function toggleHidden() {
  hidden = !hidden;
  if (win) { if (hidden) win.hide(); else win.showInactive(); }
  refresh();
}

// ---------- 窗口和网页之间的消息 ----------
ipcMain.handle('pet:get', () => petState());
// 注意：Math.round(-0.3) 是 -0，Electron 不认 -0 当整数会直接报错，所以用 int() 统一成真正的整数
const int = (v) => (Number.isFinite(+v) ? Math.round(+v) | 0 : 0);
ipcMain.on('pet:move', (_e, x, y) => { if (win && !win.isDestroyed() && Number.isFinite(+x) && Number.isFinite(+y)) { try { win.setPosition(int(x), int(y)); } catch { /* ignore */ } } });
ipcMain.on('pet:solid', (_e, solid) => { if (win) win.setIgnoreMouseEvents(!solid, { forward: true }); });
ipcMain.on('pet:menu', () => { if (win) buildMenu().popup({ window: win }); });
ipcMain.handle('pet:area', (_e, x, y) => workAreaFor({ x: int(x), y: int(y) }));

app.whenReady().then(() => {
  protocol.handle('app', (req) => {
    const rel = decodeURIComponent(new URL(req.url).pathname).replace(/^\/+/, '');
    const file = path.normalize(path.join(__dirname, rel));
    if (!file.startsWith(__dirname)) return new Response('no', { status: 404 });   // 只能读程序自己的文件
    return net.fetch(pathToFileURL(file).toString());
  });
  S = loadSettings();
  if (process.platform === 'darwin' && app.dock) app.dock.hide();     // Mac：不在程序坞里占位置
  createWindow();
  const icon = nativeImage.createFromPath(path.join(__dirname, 'assets', process.platform === 'darwin' ? 'tray16.png' : 'tray.png'));
  tray = new Tray(icon);
  tray.on('click', () => { if (hidden) toggleHidden(); else send('pet:wave'); });
  refresh();
  screen.on('display-metrics-changed', () => send('pet:state', petState()));
  // 电脑很久没人动：布兜兜去睡觉；有人回来：打招呼
  let away = false;
  setInterval(() => {
    const idle = powerMonitor.getSystemIdleTime();
    if (!away && idle > 300) { away = true; send('pet:away', true); }
    else if (away && idle < 5) { away = false; send('pet:away', false); }
  }, 3000);
});
app.on('second-instance', () => { if (hidden) toggleHidden(); else send('pet:wave'); });
app.on('window-all-closed', () => app.quit());
