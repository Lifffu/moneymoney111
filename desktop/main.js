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

// 出错时写到用户目录的 budoudou.log 里（方便排查），不再弹那种吓人的错误框
function log(msg) { try { fs.appendFileSync(path.join(app.getPath('userData'), 'budoudou.log'), new Date().toISOString() + ' ' + msg + '\n'); } catch { /* ignore */ } }
process.on('uncaughtException', (e) => log('uncaught ' + (e && e.stack || e)));
process.on('unhandledRejection', (e) => log('rejection ' + (e && e.stack || e)));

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
    owned: Array.isArray(s.owned) ? s.owned.filter((x) => REGULAR.includes(x) || SECRETS.includes(x)) : [],   // 网站告诉我们：你拥有（拆到过）哪些
    clientSeen: !!s.clientSeen,
  };
}
let S = null;
function saveSettings() { try { fs.mkdirSync(path.dirname(settingsFile()), { recursive: true }); fs.writeFileSync(settingsFile(), JSON.stringify(S)); } catch { /* ignore */ } }

const dollName = (id) => (LINES[id] && LINES[id].name && LINES[id].name[S.lang]) || id;
const owns = (id) => S.owned.includes(id);

let win = null, tray = null, hidden = false, client = null, menuWin = null;
// 没拥有的布兜兜：只能来「串门」30 秒，然后回家；拥有的才能一直留在桌面上
let visit = null, gone = false;           // gone = 一只都没有，串门结束后桌面上就空了
const VISIT_MS = 30000;
const shown = () => (visit ? visit.id : S.doll);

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
  return { doll: shown(), lang: S.lang, visitUntil: visit ? visit.until : 0, mute: S.mute, chatty: S.chatty, mischief: S.mischief, size: S.size, petH: SIZES[S.size][2], lines: LINES[S.doll] || null,
           names: Object.fromEntries(Object.keys(LINES).map((k) => [k, LINES[k].name])), area: workAreaFor({ x: b.x + b.width / 2, y: b.y + b.height / 2 }), win: b,
           canSteal: cursor.supported() };
}

// ---------- 串门 30 秒 ----------
function startVisit(id) {
  if (!REGULAR.includes(id) && !owns(id)) return;          // 隐藏款没拆到不能来串门（不剧透）
  clearVisit();
  visit = { id, until: Date.now() + VISIT_MS, timers: [] };
  visit.timers.push(setTimeout(() => send('pet:visitWarn'), VISIT_MS - 10000));
  visit.timers.push(setTimeout(endVisit, VISIT_MS));
  if (gone || hidden) { gone = false; hidden = false; if (win) win.showInactive(); }
  refresh();
}
function clearVisit() { if (visit) visit.timers.forEach(clearTimeout); visit = null; }
function endVisit() {
  if (!visit) return;
  const v = visit; v.timers.forEach(clearTimeout);
  send('pet:leave');                                       // 布兜兜说再见，走出屏幕
  setTimeout(() => {
    if (visit !== v) return;
    visit = null;
    if (!owns(S.doll) && S.owned.length) { const mine = S.owned.filter((x) => REGULAR.includes(x) || S.unlocked.includes(x)); S.doll = mine[Math.floor(Math.random() * mine.length)] || S.owned[0]; saveSettings(); }
    if (owns(S.doll)) { send('pet:arrive'); refresh(); }
    else { gone = true; if (win) win.hide(); refresh(); }   // 一只都没有：桌面上先空着，点托盘可以再叫一只来串门
  }, 3600);
}
function setDoll(id) {
  if (owns(id)) { clearVisit(); S.doll = id; saveSettings(); if (gone || hidden) { gone = false; hidden = false; if (win) win.showInactive(); } refresh(); }
  else startVisit(id);
}
function refresh() {
  if (tray) tray.setToolTip(dollName(shown()));
  send('pet:state', petState());
  sendMenu();
}
function setLang(k) {
  if (!['zh', 'en', 'fr'].includes(k) || k === S.lang) return;
  S.lang = k; saveSettings(); refresh();
  if (client && !client.isDestroyed()) client.webContents.send('client:lang', k);   // 客户端窗口跟着一起换
}

// ---------- 右键菜单：自己画的面板（不用系统那种像 Word 的菜单） ----------
function menuState() {
  return {
    lang: S.lang, doll: shown(), home: S.doll, visitUntil: visit ? visit.until : 0, size: S.size, mute: S.mute, chatty: S.chatty, mischief: S.mischief,
    autostart: app.getLoginItemSettings().openAtLogin, hidden: hidden || gone, haveAny: S.owned.length > 0,
    dolls: REGULAR.concat(SECRETS).map((id) => ({ id, name: dollName(id), owned: owns(id), secret: SECRETS.includes(id) })),
  };
}
function sendMenu() { if (menuWin && !menuWin.isDestroyed() && menuWin.isVisible()) menuWin.webContents.send('menu:state', menuState()); }
let menuAt = null, menuShownAt = 0, menuWait = null;
function openMenu(pt) {
  menuAt = pt || screen.getCursorScreenPoint();
  // 万一面板没出来（显卡 / 系统原因），1.5 秒后弹一个系统菜单兜底，保证右键永远有反应
  clearTimeout(menuWait);
  ensureMenu();
  menuWin.webContents.send('menu:state', menuState());
  // 先按上次的大小直接弹出来（不等页面回报大小），页面算好以后再微调
  if (menuSize) placeMenu(menuSize[0], menuSize[1]);
  menuWait = setTimeout(() => {
    if (!menuWin || menuWin.isDestroyed()) { log('menu fallback (no window)'); fallbackMenu(); return; }
    if (!menuWin.isVisible()) { log('menu forced show'); placeMenu(320, 660); }
  }, 700);
}
let menuSize = null;
function ensureMenu() {
  if (!menuWin || menuWin.isDestroyed()) {
    menuWin = new BrowserWindow({
      width: 300, height: 520, show: false, frame: false, transparent: true, resizable: false, movable: false, minimizable: false, maximizable: false, fullscreenable: false,
      skipTaskbar: true, alwaysOnTop: true, hasShadow: false, backgroundColor: '#00000000',
      webPreferences: { preload: path.join(__dirname, 'menu-preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false },
    });
    menuWin.setAlwaysOnTop(true, 'pop-up-menu');
    // 刚弹出来的一瞬间系统可能把焦点还给桌宠：0.4 秒内的失焦不算
    menuWin.on('blur', () => { if (menuWin && !menuWin.isDestroyed() && Date.now() - menuShownAt > 400) { menuAt = null; menuWin.hide(); } });
    menuWin.on('closed', () => { menuWin = null; });
    menuWin.webContents.on('render-process-gone', (_e, d) => { log('menu gone ' + JSON.stringify(d)); menuWin = null; });
    menuWin.loadURL('app://pet/menu.html');
    menuWin.webContents.on('did-finish-load', () => { if (menuAt) menuWin.webContents.send('menu:state', menuState()); });
  }
}
function fallbackMenu() {
  const radio = (id) => ({ label: dollName(id) + (owns(id) ? '' : ' · 30s'), type: 'radio', checked: shown() === id, click: () => setDoll(id) });
  const L = { zh: ['打开布兜兜', '喂一块饼干', '换一只', '语言', '先藏起来', '叫它出来', '让它回家（退出）'], en: ['Open Budoudou', 'Give a cookie', 'Change Budoudou', 'Language', 'Hide', 'Bring back', 'Quit'], fr: ['Ouvrir Budoudou', 'Donner un biscuit', 'Changer de Budoudou', 'Langue', 'Cacher', 'Faire revenir', 'Quitter'] }[S.lang] || [];
  Menu.buildFromTemplate([
    { label: L[0], click: openClient }, { label: L[1], click: () => send('pet:feed') },
    { label: L[2], submenu: REGULAR.map(radio).concat(SECRETS.filter(owns).map(radio)) },
    { label: L[3], submenu: [['zh', '中文'], ['en', 'English'], ['fr', 'Français']].map(([k, n]) => ({ label: n, type: 'radio', checked: S.lang === k, click: () => setLang(k) })) },
    { type: 'separator' }, { label: hidden || gone ? L[5] : L[4], click: () => { if (gone) startVisit(REGULAR[0]); else toggleHidden(); } }, { label: L[6], click: () => app.quit() },
  ]).popup(win && !win.isDestroyed() ? { window: win } : {});
}
function placeMenu(w, h) {
  if (!menuWin || menuWin.isDestroyed() || !menuAt) return;
  const wa = workAreaFor(menuAt);
  w = Math.min(int(w), wa.width); h = Math.min(int(h), wa.height);
  let x = menuAt.x + 4, y = menuAt.y + 4;
  if (x + w > wa.x + wa.width) x = menuAt.x - w - 4;
  if (y + h > wa.y + wa.height) y = wa.y + wa.height - h - 4;
  x = Math.max(wa.x + 4, x); y = Math.max(wa.y + 4, y);
  menuWin.setBounds({ x: int(x), y: int(y), width: w, height: h });
  if (!menuWin.isVisible()) { menuShownAt = Date.now(); clearTimeout(menuWait); menuWin.show(); menuWin.focus(); menuWin.moveTop(); }
}
ipcMain.on('menu:size', (e, w, h) => { if (menuWin && e.sender === menuWin.webContents) { menuSize = [w, h]; if (menuAt) placeMenu(w, h); } });
ipcMain.on('menu:act', (e, cmd, arg) => {
  if (!menuWin || e.sender !== menuWin.webContents) return;
  const close = () => { menuAt = null; menuWin.hide(); };
  if (cmd === 'open') { close(); openClient(); }
  else if (cmd === 'feed') { close(); send('pet:feed'); }
  else if (cmd === 'doll') { close(); setDoll(String(arg)); }
  else if (cmd === 'size' && SIZES[arg]) setSize(arg);
  else if (cmd === 'lang') setLang(String(arg));
  else if (cmd === 'mute' || cmd === 'chatty' || cmd === 'mischief') { S[cmd] = !!arg; saveSettings(); refresh(); if (cmd === 'mischief' && arg) cursor.start(); }
  else if (cmd === 'autostart') { app.setLoginItemSettings({ openAtLogin: !!arg }); sendMenu(); }
  else if (cmd === 'hide') { close(); if (gone) startVisit(REGULAR[Math.floor(Math.random() * REGULAR.length)]); else toggleHidden(); }
  else if (cmd === 'quit') app.quit();
  else if (cmd === 'close') close();
});
function setSize(k) {
  S.size = k; saveSettings();
  if (!win) return;
  const [w, h] = SIZES[k], b = win.getBounds(), wa = workAreaFor({ x: b.x, y: b.y });
  win.setBounds({ x: int(Math.min(b.x, wa.x + wa.width - w)), y: int(wa.y + wa.height - h), width: w, height: h });
  refresh();
}
function toggleHidden() {
  if (gone) return;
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
ipcMain.on('pet:menu', () => openMenu());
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
ipcMain.on('pet:log', (_e, m) => { let extra = ''; try { const b = win.getBounds(), d = screen.getDisplayMatching(b); extra = ' bounds=' + JSON.stringify(b) + ' work=' + JSON.stringify(d.workArea) + ' scale=' + d.scaleFactor; } catch { /* ignore */ } log('[pet] ' + m + extra); });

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
      additionalArguments: ['--bdd-glass=' + (glass ? 1 : 0), '--bdd-os=' + (mac ? 'mac' : process.platform === 'win32' ? 'win' : 'linux'), '--bdd-version=' + app.getVersion(), '--bdd-lang=' + S.lang],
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
  ids = ids.filter((x) => REGULAR.includes(x) || SECRETS.includes(x));
  const fresh = SECRETS.filter((id) => ids.includes(id) && !S.unlocked.includes(id));
  S.owned = Array.from(new Set(S.owned.concat(ids)));
  S.unlocked = Array.from(new Set(S.unlocked.concat(SECRETS.filter((id) => ids.includes(id)))));
  if (visit && owns(visit.id)) { S.doll = visit.id; clearVisit(); send('pet:kept'); }   // 正在串门的那只刚好拆到了：留下来
  if (!owns(S.doll) && !visit && S.owned.length) S.doll = S.owned.filter((x) => REGULAR.includes(x))[0] || S.owned[0];
  if (gone && S.owned.length) { gone = false; if (win) win.showInactive(); send('pet:arrive'); }
  saveSettings(); refresh();
  if (fresh.length) send('pet:unlock', fresh.map((id) => dollName(id)));
});
ipcMain.on('client:setlang', (e, k) => { if (client && e.sender === client.webContents) setLang(String(k)); });
ipcMain.on('client:pet', (e, id) => {   // 在网站上点「放到桌面上」
  if (!client || e.sender !== client.webContents) return;
  if (REGULAR.includes(id) || owns(id)) { setDoll(id); if (hidden) toggleHidden(); send('pet:wave'); }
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
  const trayMenu = () => openMenu(screen.getCursorScreenPoint());
  if (process.platform === 'darwin') tray.on('click', trayMenu);   // Mac 菜单栏：点一下就出菜单
  else {
    tray.on('click', () => { if (gone) startVisit(REGULAR[Math.floor(Math.random() * REGULAR.length)]); else if (hidden) toggleHidden(); else send('pet:wave'); });
    tray.on('double-click', () => openClient());
  }
  tray.on('right-click', trayMenu);
  // 开机：桌面上那只要是没拥有的，就只是来串门 30 秒
  if (!owns(S.doll)) { if (S.owned.length) { S.doll = S.owned.filter((x) => REGULAR.includes(x))[0] || S.owned[0]; saveSettings(); } else setTimeout(() => startVisit(S.doll), 1200); }
  refresh();
  if (S.mischief) setTimeout(() => cursor.start(), 4000);
  setTimeout(() => { try { ensureMenu(); } catch (e) { log('menu pre ' + e); } }, 2500);   // 菜单先准备好，右键时马上出来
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
app.on('second-instance', () => { if (gone) startVisit(REGULAR[Math.floor(Math.random() * REGULAR.length)]); else if (hidden) toggleHidden(); else send('pet:wave'); openClient(); });
app.on('window-all-closed', () => app.quit());
app.on('will-quit', () => cursor.stop());
