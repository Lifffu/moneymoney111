// 布兜兜桌面版：
//   1. 桌宠：一只透明的布兜兜站在任务栏上，走来走去、说话、睡觉、主动找你聊天、偶尔调皮叼走鼠标
//   2. 客户端窗口：磨砂玻璃外壳里打开 budoudou.ca，网站所有功能都能用（登录、图鉴、游戏、商店……）
// 桌宠只在本机运行，不收集任何信息；客户端窗口就是网站本身（隐私政策同网站）
const { app, BrowserWindow, Tray, Menu, ipcMain, screen, shell, nativeImage, powerMonitor, protocol, net } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { spawn } = require('node:child_process');
const { pathToFileURL } = require('node:url');

// 页面和图片走自己的 app:// 地址（同一个来源），这样才能读图片像素来判断「鼠标是不是点在布兜兜身上」
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

const LINES = require('./lines.json');
const REGULAR = ['dog', 'panda', 'siamese', 'husky', 'otter', 'fox', 'penguin', 'teddy', 'redpanda', 'elephant', 'piggy', 'duck', 'bunny', 'monkey'];
const SECRETS = ['secret_sheep', 'secret_cat', 'secret_bunny'];
const SIZES = { s: [220, 270, 150], m: [250, 320, 190], l: [300, 390, 240] };   // 窗口宽、高、布兜兜自己的高度（上面留位置给对话泡泡）
const SITE = (!app.isPackaged && process.env.BDD_SITE) || 'https://budoudou.ca';   // 开发时可以指向本地网站
const SITE_HOSTS = ['budoudou.ca', 'www.budoudou.ca', new URL(SITE).hostname];
const INSIDE_HOSTS = ['checkout.stripe.com', 'billing.stripe.com'];             // 结账页留在客户端里打开，付完能回来

if (!app.requestSingleInstanceLock()) { app.quit(); process.exit(0); }

// 注意：Math.round(-0.3) 是 -0，Electron 不认 -0 当整数会直接报错，所以统一用 int()
const int = (v) => (Number.isFinite(+v) ? Math.round(+v) | 0 : 0);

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
    mischief: s.mischief !== false,
    unlocked: Array.isArray(s.unlocked) ? s.unlocked.filter((x) => SECRETS.includes(x)) : [],
    clientSeen: !!s.clientSeen,
  };
}
let S = null;
function saveSettings() { try { fs.mkdirSync(path.dirname(settingsFile()), { recursive: true }); fs.writeFileSync(settingsFile(), JSON.stringify(S)); } catch { /* ignore */ } }

const T = {
  zh: { change: '换一只', regular: '常规款', secret: '隐藏款', locked: '（在网站拆到后解锁）', size: '大小', small: '小', medium: '中', large: '大', mute: '安静一点（不说话）',
    chatty: '主动找我聊天', mischief: '调皮模式（偶尔叼走鼠标）', lang: '语言', autostart: '开机自动出现', open: '打开布兜兜（登录 / 图鉴 / 游戏）', hide: '先藏起来', show: '叫它出来', quit: '让它回家（退出）', feed: '喂一块饼干', tray: '布兜兜' },
  en: { change: 'Change Budoudou', regular: 'Regular', secret: 'Secret', locked: ' (unlock on the website)', size: 'Size', small: 'Small', medium: 'Medium', large: 'Large', mute: 'Quiet mode (no talking)',
    chatty: 'Start chats with me', mischief: 'Mischief mode (may steal your cursor)', lang: 'Language', autostart: 'Open at login', open: 'Open Budoudou (account / collection / games)', hide: 'Hide for now', show: 'Bring it back', quit: 'Send it home (quit)', feed: 'Give a cookie', tray: 'Budoudou' },
  fr: { change: 'Changer de Budoudou', regular: 'Réguliers', secret: 'Secrets', locked: ' (à débloquer sur le site)', size: 'Taille', small: 'Petit', medium: 'Moyen', large: 'Grand', mute: 'Mode silencieux (ne parle pas)',
    chatty: 'Venir me parler', mischief: 'Mode farceur (peut voler ta souris)', lang: 'Langue', autostart: 'Ouvrir au démarrage', open: 'Ouvrir Budoudou (compte / collection / jeux)', hide: 'Cacher pour l’instant', show: 'Le faire revenir', quit: 'Le renvoyer à la maison (quitter)', feed: 'Donner un biscuit', tray: 'Budoudou' },
};
const tt = (k) => (T[S.lang] || T.fr)[k];
const dollName = (id) => (LINES[id] && LINES[id].name && LINES[id].name[S.lang]) || id;

let win = null, tray = null, hidden = false, client = null;

function workAreaFor(pt) {
  const d = pt ? screen.getDisplayNearestPoint({ x: int(pt.x), y: int(pt.y) }) : screen.getPrimaryDisplay();
  return d.workArea;
}
function createWindow() {
  const [w, h] = SIZES[S.size];
  const wa = workAreaFor();
  win = new BrowserWindow({
    width: w, height: h,
    x: int(wa.x + wa.width * (0.55 + Math.random() * 0.3) - w / 2), y: int(wa.y + wa.height - h),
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
  return { doll: S.doll, lang: S.lang, mute: S.mute, chatty: S.chatty, mischief: S.mischief, size: S.size, petH: SIZES[S.size][2], lines: LINES[S.doll] || null,
           names: Object.fromEntries(Object.keys(LINES).map((k) => [k, LINES[k].name])), area: workAreaFor({ x: b.x + b.width / 2, y: b.y + b.height / 2 }), win: b,
           canSteal: cursor.supported() };
}

// ---------- 托盘 / 右键菜单 ----------
function buildMenu() {
  const radio = (id) => ({ label: dollName(id), type: 'radio', checked: S.doll === id, click: () => setDoll(id) });
  return Menu.buildFromTemplate([
    { label: tt('open'), click: openClient },
    { type: 'separator' },
    { label: tt('feed'), click: () => send('pet:feed') },
    { label: tt('change'), submenu: [
      { label: tt('regular'), enabled: false }, ...REGULAR.map(radio),
      { type: 'separator' }, { label: tt('secret'), enabled: false },
      ...SECRETS.map((id) => (S.unlocked.includes(id) ? radio(id) : { label: '???' + tt('locked'), enabled: false })),
    ] },
    { label: tt('size'), submenu: [['s', 'small'], ['m', 'medium'], ['l', 'large']].map(([k, n]) => ({ label: tt(n), type: 'radio', checked: S.size === k, click: () => setSize(k) })) },
    { label: tt('lang'), submenu: [['zh', '中文'], ['en', 'English'], ['fr', 'Français']].map(([k, n]) => ({ label: n, type: 'radio', checked: S.lang === k, click: () => { S.lang = k; saveSettings(); refresh(); } })) },
    { label: tt('mute'), type: 'checkbox', checked: S.mute, click: (m) => { S.mute = m.checked; saveSettings(); refresh(); } },
    { label: tt('chatty'), type: 'checkbox', checked: S.chatty, click: (m) => { S.chatty = m.checked; saveSettings(); refresh(); } },
    { label: tt('mischief'), type: 'checkbox', checked: S.mischief, click: (m) => { S.mischief = m.checked; saveSettings(); refresh(); } },
    { label: tt('autostart'), type: 'checkbox', checked: app.getLoginItemSettings().openAtLogin, click: (m) => app.setLoginItemSettings({ openAtLogin: m.checked }) },
    { type: 'separator' },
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

// ---------- 鼠标小帮手：叼走鼠标时真的去挪电脑的鼠标；顺便看看前台是不是全屏游戏 / 视频 ----------
// Windows：常驻一个隐藏的 PowerShell（用系统自带的 user32.dll）；Mac：常驻一个 osascript（CoreGraphics）
// 两边都失败的话，布兜兜只是嘴里叼着一个「假鼠标」跑一圈，真鼠标不动
const WIN_HELPER = String.raw`
$src = @"
using System; using System.Runtime.InteropServices; using System.Text;
public class BddW {
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L, T, R, B; }
  [StructLayout(LayoutKind.Sequential)] public struct MI { public int cb; public RECT M; public RECT W; public int F; }
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern IntPtr GetShellWindow();
  [DllImport("user32.dll")] public static extern IntPtr GetDesktopWindow();
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern IntPtr MonitorFromWindow(IntPtr h, uint f);
  [DllImport("user32.dll")] public static extern bool GetMonitorInfo(IntPtr m, ref MI i);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  public static int Full() {
    IntPtr h = GetForegroundWindow();
    if (h == IntPtr.Zero || h == GetShellWindow() || h == GetDesktopWindow()) return 0;
    StringBuilder sb = new StringBuilder(64); GetClassName(h, sb, 64); string c = sb.ToString();
    if (c == "Progman" || c == "WorkerW" || c == "Shell_TrayWnd") return 0;
    RECT r; if (!GetWindowRect(h, out r)) return 0;
    MI mi = new MI(); mi.cb = Marshal.SizeOf(typeof(MI));
    if (!GetMonitorInfo(MonitorFromWindow(h, 2), ref mi)) return 0;
    return (r.L <= mi.M.L && r.T <= mi.M.T && r.R >= mi.M.R && r.B >= mi.M.B) ? 1 : 0;
  }
}
"@
Add-Type -TypeDefinition $src
[BddW]::SetProcessDPIAware() | Out-Null
[Console]::Out.WriteLine("ready"); [Console]::Out.Flush()
while ($true) {
  $l = [Console]::In.ReadLine(); if ($l -eq $null) { break }
  if ($l -eq "f") { [Console]::Out.WriteLine([BddW]::Full()); [Console]::Out.Flush() }
  else { $p = $l.Split(","); if ($p.Length -eq 2) { [BddW]::SetCursorPos([int]$p[0], [int]$p[1]) | Out-Null } }
}
`;
const MAC_HELPER = `
ObjC.import('Foundation'); ObjC.import('CoreGraphics');
var h = $.NSFileHandle.fileHandleWithStandardInput, buf = '';
var out = $.NSFileHandle.fileHandleWithStandardOutput;
function w(s) { out.writeData($(s + '\\n').dataUsingEncoding($.NSUTF8StringEncoding)); }
w('ready');
while (true) {
  var d = h.availableData; if (d.length == 0) break;
  buf += $.NSString.alloc.initWithDataEncoding(d, $.NSUTF8StringEncoding).js;
  var ls = buf.split('\\n'); buf = ls.pop();
  ls.forEach(function (l) {
    if (l == 'f') { w('0'); return; }
    var p = l.split(','); if (p.length == 2) { $.CGWarpMouseCursorPosition({ x: +p[0], y: +p[1] }); $.CGAssociateMouseAndMouseCursorPosition(true); }
  });
}
`;
const cursor = {
  proc: null, ready: false, failed: false, waiters: [],
  supported() { return (process.platform === 'win32' || process.platform === 'darwin') && !this.failed; },
  start() {
    if (this.proc || this.failed || !this.supported()) return;
    try {
      if (process.platform === 'win32') {
        const f = path.join(app.getPath('userData'), 'bdd-helper.ps1');
        fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, WIN_HELPER);
        this.proc = spawn('powershell.exe', ['-NoLogo', '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', f], { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] });
      } else {
        this.proc = spawn('/usr/bin/osascript', ['-l', 'JavaScript', '-e', MAC_HELPER], { stdio: ['pipe', 'pipe', 'ignore'] });
      }
      let buf = '';
      this.proc.stdout.on('data', (d) => {
        buf += d.toString(); const ls = buf.split(/\r?\n/); buf = ls.pop();
        for (const l of ls) { if (l.trim() === 'ready') this.ready = true; else { const w = this.waiters.shift(); if (w) w(l.trim() === '1'); } }
      });
      const dead = () => { this.proc = null; this.ready = false; this.failed = true; this.waiters.splice(0).forEach((w) => w(false)); };
      this.proc.on('error', dead); this.proc.on('exit', dead);
      this.proc.stdin.on('error', () => {});
    } catch { this.failed = true; }
  },
  move(x, y) {
    if (!this.ready || !this.proc) return false;
    let p = { x, y };
    if (process.platform === 'win32' && screen.dipToScreenPoint) p = screen.dipToScreenPoint({ x: int(x), y: int(y) });
    try { this.proc.stdin.write(int(p.x) + ',' + int(p.y) + '\n'); return true; } catch { return false; }
  },
  fullscreen() {   // 前台是不是全屏（游戏 / 视频 / 演示）：是的话布兜兜不打扰
    if (!this.ready || !this.proc || process.platform !== 'win32') return Promise.resolve(false);
    return new Promise((res) => {
      const t = setTimeout(() => { const i = this.waiters.indexOf(done); if (i > -1) this.waiters.splice(i, 1); res(false); }, 800);
      const done = (v) => { clearTimeout(t); res(v); };
      this.waiters.push(done);
      try { this.proc.stdin.write('f\n'); } catch { done(false); }
    });
  },
  stop() { try { if (this.proc) this.proc.kill(); } catch { /* ignore */ } this.proc = null; },
};
let steal = null;   // { ox, oy, last }：正在叼着鼠标，鼠标跟着窗口里「嘴巴」的位置走

// ---------- 窗口和网页之间的消息 ----------
ipcMain.handle('pet:get', () => petState());
ipcMain.on('pet:move', (_e, x, y) => {
  if (!win || win.isDestroyed() || !Number.isFinite(+x) || !Number.isFinite(+y)) return;
  try { win.setPosition(int(x), int(y)); } catch { return; }
  if (steal) {
    const c = screen.getCursorScreenPoint();
    if (steal.last && Math.hypot(c.x - steal.last.x, c.y - steal.last.y) > 45) { steal = null; send('pet:stealEnd', { lost: true }); return; }   // 用户把鼠标抢回去了
    const t = { x: int(x) + steal.ox, y: int(y) + steal.oy };
    if (cursor.move(t.x, t.y)) steal.last = t;
  }
});
ipcMain.on('pet:solid', (_e, solid) => { if (win) win.setIgnoreMouseEvents(!solid, { forward: true }); });
ipcMain.on('pet:menu', () => { if (win) buildMenu().popup({ window: win }); });
ipcMain.handle('pet:area', (_e, x, y) => workAreaFor({ x, y }));
ipcMain.handle('pet:busy', async () => {   // 现在适不适合打扰：电脑没人 / 全屏游戏、视频 → 不适合
  if (powerMonitor.getSystemIdleTime() > 120) return true;
  try { return await cursor.fullscreen(); } catch { return false; }
});
ipcMain.handle('pet:steal', (_e, on, ox, oy) => {
  if (!on) { steal = null; return false; }
  if (!S.mischief || !cursor.ready) return false;
  const b = win.getBounds();
  steal = { ox: int(ox), oy: int(oy), last: null };
  cursor.move(b.x + steal.ox, b.y + steal.oy); steal.last = { x: b.x + steal.ox, y: b.y + steal.oy };
  return true;
});
ipcMain.on('pet:open', () => openClient());

// ---------- 客户端窗口：磨砂玻璃 + 网站 ----------
function glassSupported() {
  if (process.platform === 'darwin') return true;
  if (process.platform === 'win32') { const b = +String(os.release()).split('.')[2]; return b >= 22621; }   // Windows 11 22H2 以上才有亚克力效果
  return false;
}
const allowedInside = (u) => { try { const h = new URL(u).hostname; return (u.startsWith('https://') || u.startsWith(SITE + '/')) && (SITE_HOSTS.includes(h) || INSIDE_HOSTS.includes(h) || h.endsWith('.supabase.co')); } catch { return false; } };
function openClient(hash) {
  if (client && !client.isDestroyed()) { if (client.isMinimized()) client.restore(); client.show(); client.focus(); if (hash) client.webContents.executeJavaScript('location.hash=' + JSON.stringify(hash)).catch(() => {}); return; }
  const glass = glassSupported(), mac = process.platform === 'darwin';
  const wa = workAreaFor();
  const w = Math.min(1240, wa.width - 80), h = Math.min(820, wa.height - 60);
  client = new BrowserWindow({
    width: w, height: h, minWidth: 380, minHeight: 560, show: false, title: 'Budoudou',
    icon: path.join(__dirname, 'assets', 'icon.png'),
    backgroundColor: glass ? '#00000000' : '#f6f1ff',
    ...(mac ? { titleBarStyle: 'hiddenInset', vibrancy: 'under-window', visualEffectState: 'active', trafficLightPosition: { x: 16, y: 18 } }
            : { titleBarStyle: 'hidden', titleBarOverlay: { color: '#00000000', symbolColor: '#3b2f63', height: 44 } }),
    ...(process.platform === 'win32' && glass ? { backgroundMaterial: 'acrylic' } : {}),
    webPreferences: {
      preload: path.join(__dirname, 'client-preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true,
      additionalArguments: ['--bdd-glass=' + (glass ? 1 : 0), '--bdd-os=' + (mac ? 'mac' : process.platform === 'win32' ? 'win' : 'linux'), '--bdd-version=' + app.getVersion()],
    },
  });
  client.webContents.setWindowOpenHandler(({ url }) => {
    if (allowedInside(url)) { client.loadURL(url); return { action: 'deny' }; }
    if (/^https?:|^mailto:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  client.webContents.on('will-navigate', (e, url) => {
    if (url.startsWith('app://pet/offline.html')) return;
    if (!allowedInside(url)) { e.preventDefault(); if (/^https?:|^mailto:/.test(url)) shell.openExternal(url); }
  });
  client.webContents.on('did-fail-load', (_e, code, _d, url, isMain) => {
    if (isMain && code !== -3 && !String(url).startsWith('app://')) client.loadURL('app://pet/offline.html?glass=' + (glass ? 1 : 0) + '&lang=' + S.lang);
  });
  client.once('ready-to-show', () => client.show());
  if (mac && app.dock) app.dock.show();
  client.on('closed', () => { client = null; if (mac && app.dock) app.dock.hide(); });
  client.loadURL(SITE + '/' + (hash || ''));
  if (!S.clientSeen) { S.clientSeen = true; saveSettings(); }
}
// 网站告诉桌宠：你拥有哪些布兜兜（隐藏款在网站上拆到才解锁）
ipcMain.on('client:owned', (e, ids) => {
  if (!client || e.sender !== client.webContents || !Array.isArray(ids)) return;
  const got = SECRETS.filter((id) => ids.includes(id));
  const fresh = got.filter((id) => !S.unlocked.includes(id));
  if (!fresh.length) return;
  S.unlocked = Array.from(new Set(S.unlocked.concat(got))); saveSettings(); refresh();
  send('pet:unlock', fresh.map((id) => dollName(id)));
});
ipcMain.on('client:pet', (e, id) => {   // 在网站上点「让它到桌面上来」
  if (!client || e.sender !== client.webContents) return;
  if (REGULAR.includes(id) || S.unlocked.includes(id)) { setDoll(id); if (hidden) toggleHidden(); send('pet:wave'); }
});
ipcMain.on('client:retry', (e) => { if (client && e.sender === client.webContents) client.loadURL(SITE + '/'); });

app.whenReady().then(() => {
  protocol.handle('app', (req) => {
    const rel = decodeURIComponent(new URL(req.url).pathname).replace(/^\/+/, '');
    const file = path.normalize(path.join(__dirname, rel));
    if (!file.startsWith(__dirname)) return new Response('no', { status: 404 });   // 只能读程序自己的文件
    return net.fetch(pathToFileURL(file).toString());
  });
  S = loadSettings();
  if (process.platform === 'darwin' && app.dock) app.dock.hide();     // Mac：桌宠不在程序坞里占位置（打开客户端时再显示）
  createWindow();
  const icon = nativeImage.createFromPath(path.join(__dirname, 'assets', process.platform === 'darwin' ? 'tray16.png' : 'tray.png'));
  tray = new Tray(icon);
  tray.on('click', () => { if (hidden) toggleHidden(); else send('pet:wave'); });
  tray.on('double-click', () => openClient());
  refresh();
  if (S.mischief) setTimeout(() => cursor.start(), 4000);
  screen.on('display-metrics-changed', () => send('pet:state', petState()));
  // 电脑很久没人动：布兜兜去睡觉；有人回来：打招呼
  let away = false;
  setInterval(() => {
    const idle = powerMonitor.getSystemIdleTime();
    if (!away && idle > 300) { away = true; send('pet:away', true); }
    else if (away && idle < 5) { away = false; send('pet:away', false); }
  }, 3000);
  // 鼠标在哪：布兜兜会看着它、跟着它，或者（生气的时候）躲开它
  setInterval(() => { if (win && !hidden) { const c = screen.getCursorScreenPoint(); send('pet:cursor', c); } }, 120);
  if (!S.clientSeen) setTimeout(() => openClient(), 2500);   // 第一次打开：顺便打开客户端，告诉用户可以登录
});
app.on('second-instance', () => { if (hidden) toggleHidden(); else send('pet:wave'); openClient(); });
app.on('window-all-closed', () => app.quit());
app.on('will-quit', () => cursor.stop());
