// 布兜兜桌面版：
//   1. 桌宠：一只透明的布兜兜站在任务栏上，走来走去、说话、睡觉、主动找你聊天、偶尔调皮叼走鼠标
//   2. 客户端窗口：磨砂玻璃外壳里打开 budoudou.ca，网站所有功能都能用（登录、图鉴、游戏、商店……）
// 桌宠只在本机运行，不收集任何信息；客户端窗口就是网站本身（隐私政策同网站）
const { app, BrowserWindow, Tray, Menu, ipcMain, screen, shell, nativeImage, powerMonitor, protocol, net } = require('electron');
const STORE = !!process.windowsStore;
const WANT_GAME = process.argv.includes('--game');   // 从「Budoudou Brawl」入口打开：直接进游戏   // 从 Microsoft Store 装的：商店自己会更新、开机自启由系统的“启动应用”管
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { spawn } = require('node:child_process');
const { pathToFileURL } = require('node:url');

// 页面和图片走自己的 app:// 地址（同一个来源），这样才能读图片像素来判断「鼠标是不是点在布兜兜身上」
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

const LINES = require('./lines.json');
require('./pet-traits.js'); const TR = globalThis.BDD_TRAITS;   // 和网站共用的脾气表（谁和谁合得来）
const REGULAR = ['dog', 'panda', 'siamese', 'husky', 'otter', 'fox', 'penguin', 'teddy', 'redpanda', 'elephant', 'piggy', 'duck', 'bunny', 'monkey'];
const SECRETS = ['secret_sheep', 'secret_cat', 'secret_bunny'];
const MAX_FRIENDS = 3;   // 除了主角，最多再放 3 只（桌面上一共 4 只）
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
// Windows 会把被别的窗口完全盖住的窗口当成看不见、停掉它的动画（几只桌宠叠在一起时会卡住）：关掉这个判断
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');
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
    updateAsked: typeof s.updateAsked === 'string' ? s.updateAsked : '',
    together: Array.isArray(s.together) ? s.together.filter((x) => REGULAR.includes(x) || SECRETS.includes(x)).slice(0, MAX_FRIENDS) : [],   // 一起放在桌面上的其他布兜兜
    bonds: s.bonds && typeof s.bonds === 'object' ? s.bonds : {},          // 两只一起分过几次饼干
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
function createWindow() { win = makePetWindow(); win.on('closed', () => { win = null; }); }
function makePetWindow(spread) {
  const [w, h] = SIZES[S.size];
  const wa = workAreaFor();
  const fx = spread ? 0.12 + Math.random() * 0.76 : 0.55 + Math.random() * 0.3;   // 朋友们散开出生，别挤在一起
  const pw = new BrowserWindow({
    width: w, height: h,
    x: int(wa.x + wa.width * fx - w / 2), y: int(wa.y + wa.height - h),
    transparent: true, frame: false, resizable: false, movable: false, minimizable: false, maximizable: false, fullscreenable: false,
    hasShadow: false, skipTaskbar: true, alwaysOnTop: true, show: false, backgroundColor: '#00000000',
    icon: path.join(__dirname, 'assets', 'icon.png'),
    // 几只叠在一起时，被盖住的那只不能被当成「看不见」暂停动画
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false },
  });
  pw.setAlwaysOnTop(true, 'floating');
  if (process.platform === 'darwin') pw.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  pw.setIgnoreMouseEvents(true, { forward: true });
  pw.loadURL('app://pet/pet.html');
  pw.once('ready-to-show', () => { if (!hidden && !(pw === win && gone)) pw.showInactive(); });
  return pw;
}
function send(ch, data) { if (win && !win.isDestroyed()) win.webContents.send(ch, data); }
function sendAll(ch, data) { send(ch, data); comps.forEach((c) => { if (!c.win.isDestroyed()) c.win.webContents.send(ch, data); }); }
// ---------- 好几只一起：主角（win，会串门、会叼鼠标）+ 最多 3 只朋友（comps） ----------
let comps = [];   // [{ id, win }]
function recOf(wc) {
  if (win && !win.isDestroyed() && wc === win.webContents) return { main: true, win, id: shown() };
  const c = comps.find((x) => !x.win.isDestroyed() && x.win.webContents === wc);
  return c ? { main: false, win: c.win, id: c.id } : null;
}
function petState(rec) {
  rec = rec || { main: true, win, id: shown() };
  const b = rec.win.getBounds(), id = rec.id;
  return { doll: id, companion: !rec.main, lang: S.lang, visitUntil: rec.main && visit ? visit.until : 0, mute: S.mute, chatty: S.chatty, mischief: S.mischief && rec.main, size: S.size, petH: SIZES[S.size][2], lines: LINES[id] || null,
           names: Object.fromEntries(Object.keys(LINES).map((k) => [k, LINES[k].name])), area: workAreaFor({ x: b.x + b.width / 2, y: b.y + b.height / 2 }), win: b,
           canSteal: rec.main && cursor.supported() };
}
const pairKey = (a, b) => (a < b ? a + '|' + b : b + '|' + a);
function relOf(a, b) {   // 1 好朋友 / -1 合不来 / 0 一般；一起分过饼干的会变好
  const base = TR.rel(a, b), n = S.bonds[pairKey(a, b)] || 0;
  if (base < 0) return n >= 3 ? 1 : -1;
  return base > 0 || n >= 1 ? 1 : 0;
}
function syncComps() {
  const want = S.together.filter((id) => owns(id) && id !== shown()).slice(0, MAX_FRIENDS);
  comps.filter((c) => !want.includes(c.id)).forEach((c) => { if (!c.win.isDestroyed()) c.win.webContents.send('pet:leave'); setTimeout(() => { if (!c.win.isDestroyed()) c.win.destroy(); }, 3400); });
  comps = comps.filter((c) => want.includes(c.id));
  want.forEach((id) => { if (!comps.find((c) => c.id === id)) { const pw = makePetWindow(true); const c = { id, win: pw }; pw.on('closed', () => { comps = comps.filter((x) => x !== c); }); comps.push(c); } });
}
function toggleFriend(id) {
  if (!owns(id) || id === S.doll) return;
  if (S.together.includes(id)) S.together = S.together.filter((x) => x !== id);
  else { if (S.together.length >= MAX_FRIENDS) S.together.shift(); S.together.push(id); }
  saveSettings(); syncComps(); refresh();
}
// 大家的位置：每只都知道别的布兜兜在哪、和自己关系怎么样
function broadcastOthers() {
  const all = [];
  if (win && !win.isDestroyed() && win.isVisible()) { const b = win.getBounds(); all.push({ id: shown(), w: win, x: b.x + b.width / 2, y: b.y + b.height }); }
  comps.forEach((c) => { if (!c.win.isDestroyed() && c.win.isVisible()) { const b = c.win.getBounds(); all.push({ id: c.id, w: c.win, x: b.x + b.width / 2, y: b.y + b.height }); } });
  if (all.length < 2 && !broadcastOthers.had) return;
  broadcastOthers.had = all.length >= 2;
  all.forEach((me) => {
    const others = all.filter((o) => o !== me).map((o) => ({ id: o.id, name: dollName(o.id), x: o.x, y: o.y, rel: relOf(me.id, o.id) }));
    me.w.webContents.send('pet:others', others);
  });
}
// 分一块饼干：挑一对（先挑合不来的），两只走到中间一起吃；分够次数就和好
function shareCookie() {
  const all = [];
  if (win && !win.isDestroyed() && win.isVisible() && !visit) all.push({ id: shown(), w: win });
  comps.forEach((c) => { if (!c.win.isDestroyed() && c.win.isVisible()) all.push({ id: c.id, w: c.win }); });
  if (all.length < 2) return;
  let best = null;
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const r = relOf(all[i].id, all[j].id), score = r < 0 ? 0 : r === 0 ? 1 : 2;
    if (!best || score < best.score) best = { a: all[i], b: all[j], score };
  }
  const { a, b } = best, ba = a.w.getBounds(), bb = b.w.getBounds();
  const mid = ((ba.x + ba.width / 2) + (bb.x + bb.width / 2)) / 2, gap = SIZES[S.size][2] * .42;
  const left = (ba.x <= bb.x ? a : b), right = left === a ? b : a;
  left.w.webContents.send('pet:meet', { x: mid - gap, face: 1, partner: dollName(right.id) });
  right.w.webContents.send('pet:meet', { x: mid + gap, face: -1, partner: dollName(left.id) });
  setTimeout(() => {
    const k = pairKey(a.id, b.id), before = relOf(a.id, b.id);
    S.bonds[k] = (S.bonds[k] || 0) + 1; saveSettings();
    const after = relOf(a.id, b.id), base = TR.rel(a.id, b.id);
    [[a, b], [b, a]].forEach(([me, o]) => { if (!me.w.isDestroyed()) me.w.webContents.send('pet:bond', { partner: dollName(o.id), madeUp: before < 1 && after === 1, rival: after < 0, n: S.bonds[k], need: base < 0 ? 3 : 1 }); });
    refresh();
  }, 7000);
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
  if (owns(id)) { clearVisit(); S.doll = id; S.together = S.together.filter((x) => x !== id); saveSettings(); syncComps(); if (gone || hidden) { gone = false; hidden = false; if (win) win.showInactive(); comps.forEach((c) => c.win.showInactive()); } refresh(); }
  else startVisit(id);
}
function refresh() {
  if (tray) tray.setToolTip(dollName(shown()));
  if (win && !win.isDestroyed()) send('pet:state', petState());
  comps.forEach((c) => { if (!c.win.isDestroyed()) c.win.webContents.send('pet:state', petState({ main: false, win: c.win, id: c.id })); });
  sendMenu();
}
function setLang(k) {
  if (!['zh', 'en', 'fr'].includes(k) || k === S.lang) return;
  S.lang = k; saveSettings(); refresh();
  if (client && !client.isDestroyed()) client.webContents.send('client:lang', k);   // 客户端窗口跟着一起换
}

// ---------- 右键菜单：自己画的面板（不用系统那种像 Word 的菜单） ----------
let menuFor = null;   // 右键的是哪一只（朋友那几只也能单独喂、单独让它回家）
function menuState() {
  const t = menuFor && !menuFor.main && comps.find((c) => c.win === menuFor.win) ? menuFor.id : null;
  const onDesk = 1 + comps.length;
  return {
    update: !!update,
    target: t, targetName: t ? dollName(t) : '', together: S.together.slice(), maxFriends: MAX_FRIENDS, canShare: onDesk >= 2 && !hidden && !gone,
    pairs: comps.map((c) => ({ id: c.id, rel: relOf(shown(), c.id), n: S.bonds[pairKey(shown(), c.id)] || 0 })),
    lang: S.lang, doll: shown(), home: S.doll, visitUntil: visit ? visit.until : 0, size: S.size, mute: S.mute, chatty: S.chatty, mischief: S.mischief,
    autostart: STORE ? false : app.getLoginItemSettings().openAtLogin, store: STORE, hidden: hidden || gone, haveAny: S.owned.length > 0,
    dolls: REGULAR.concat(SECRETS).map((id) => ({ id, name: dollName(id), owned: owns(id), secret: SECRETS.includes(id) })),
  };
}
function sendMenu() { if (menuWin && !menuWin.isDestroyed() && menuWin.isVisible()) menuWin.webContents.send('menu:state', menuState()); }
let menuAt = null, menuShownAt = 0, menuWait = null;
function openMenu(pt, rec) {
  menuFor = rec || null;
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
  else if (cmd === 'feed') { close(); const t = menuFor && !menuFor.main && !menuFor.win.isDestroyed() ? menuFor.win : null; if (t) t.webContents.send('pet:feed'); else send('pet:feed'); }
  else if (cmd === 'friend') toggleFriend(String(arg));
  else if (cmd === 'update') { close(); goUpdate(); }
  else if (cmd === 'game') { close(); openGame(); }
  else if (cmd === 'share') { close(); shareCookie(); }
  else if (cmd === 'sendhome') { close(); if (menuFor && !menuFor.main) toggleFriend(menuFor.id); }
  else if (cmd === 'doll') { close(); setDoll(String(arg)); }
  else if (cmd === 'size' && SIZES[arg]) setSize(arg);
  else if (cmd === 'lang') setLang(String(arg));
  else if (cmd === 'mute' || cmd === 'chatty' || cmd === 'mischief') { S[cmd] = !!arg; saveSettings(); refresh(); if (cmd === 'mischief' && arg) cursor.start(); }
  else if (cmd === 'autostart') { if (!STORE) app.setLoginItemSettings({ openAtLogin: !!arg }); sendMenu(); }
  else if (cmd === 'hide') { close(); if (gone) startVisit(REGULAR[Math.floor(Math.random() * REGULAR.length)]); else toggleHidden(); }
  else if (cmd === 'quit') app.quit();
  else if (cmd === 'close') close();
});
function setSize(k) {
  S.size = k; saveSettings();
  if (!win) return;
  const [w, h] = SIZES[k];
  [win].concat(comps.map((c) => c.win)).forEach((pw) => {
    if (!pw || pw.isDestroyed()) return;
    const b = pw.getBounds(), wa = workAreaFor({ x: b.x, y: b.y });
    pw.setBounds({ x: int(Math.min(b.x, wa.x + wa.width - w)), y: int(wa.y + wa.height - h), width: w, height: h });
  });
  refresh();
}
function toggleHidden() {
  if (gone) return;
  hidden = !hidden;
  [win].concat(comps.map((c) => c.win)).forEach((pw) => { if (pw && !pw.isDestroyed()) { if (hidden) pw.hide(); else pw.showInactive(); } });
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
ipcMain.handle('pet:get', (e) => { const r = recOf(e.sender); return r ? petState(r) : petState(); });
ipcMain.on('pet:move', (e, x, y) => {
  const r = recOf(e.sender);
  if (!r || r.win.isDestroyed() || !Number.isFinite(+x) || !Number.isFinite(+y)) return;
  try { r.win.setPosition(int(x), int(y)); } catch { return; }
  if (steal && r.main) {
    const c = screen.getCursorScreenPoint();
    if (steal.last && Math.hypot(c.x - steal.last.x, c.y - steal.last.y) > 45) { steal = null; send('pet:stealEnd', { lost: true }); return; }   // 用户把鼠标抢回去了
    const t = { x: int(x) + steal.ox, y: int(y) + steal.oy };
    if (cursor.move(t.x, t.y)) steal.last = t;
  }
});
ipcMain.on('pet:solid', (e, solid) => { const r = recOf(e.sender); if (r) r.win.setIgnoreMouseEvents(!solid, { forward: true }); });
ipcMain.on('pet:menu', (e) => openMenu(null, recOf(e.sender)));
ipcMain.handle('pet:area', (_e, x, y) => workAreaFor({ x, y }));
ipcMain.handle('pet:busy', async () => {   // 现在适不适合打扰：电脑没人 / 全屏游戏、视频 → 不适合
  if (powerMonitor.getSystemIdleTime() > 120) return true;
  try { return await cursor.fullscreen(); } catch { return false; }
});
ipcMain.handle('pet:steal', (e, on, ox, oy) => {
  const r = recOf(e.sender); if (!r || !r.main) return false;   // 只有主角会叼鼠标（几只抢一个鼠标太乱）
  if (!on) { steal = null; return false; }
  if (!S.mischief || !cursor.ready) return false;
  const b = win.getBounds();
  steal = { ox: int(ox), oy: int(oy), last: null };
  cursor.move(b.x + steal.ox, b.y + steal.oy); steal.last = { x: b.x + steal.ox, y: b.y + steal.oy };
  return true;
});
ipcMain.on('pet:open', () => openClient());
ipcMain.on('pet:log', (e, m) => { let extra = ''; try { const r = recOf(e.sender) || { win }, b = r.win.getBounds(), d = screen.getDisplayMatching(b); extra = ' bounds=' + JSON.stringify(b) + ' work=' + JSON.stringify(d.workArea) + ' scale=' + d.scaleFactor; } catch { /* ignore */ } log('[pet] ' + m + extra); });

// ---------- 布兜兜大作战（自走棋）：程序自带的游戏窗口 ----------
let gameWin = null;
function openGame() {
  if (gameWin && !gameWin.isDestroyed()) { if (gameWin.isMinimized()) gameWin.restore(); gameWin.show(); gameWin.focus(); return; }
  const wa = workAreaFor();
  const mu = Object.keys(S.bonds).filter((k) => S.bonds[k] >= 3).join(',');   // 平时分饼干已经和好的组合：进游戏不闹别扭
  gameWin = new BrowserWindow({
    // 游戏是横屏 16:9 的舞台，窗口也按横屏开
    width: Math.round(Math.min(1280, wa.width - 60, (wa.height - 60) * 16 / 9)), height: Math.round(Math.min(1280, wa.width - 60, (wa.height - 60) * 16 / 9) * 9 / 16), useContentSize: true,
    minWidth: 800, minHeight: 450, show: false, title: 'Budoudou Brawl',
    icon: path.join(__dirname, 'assets', 'brawl.png'), backgroundColor: '#0d0820', autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  gameWin.setMenuBarVisibility(false);
  // Windows：游戏窗口在任务栏单独一组、用游戏自己的图标（右键还能“固定到任务栏”直接开游戏）
  if (process.platform === 'win32' && app.isPackaged && !STORE) {
    const ico = path.join(path.dirname(process.execPath), 'brawl.ico');
    if (fs.existsSync(ico)) gameWin.setAppDetails({ appId: 'ca.budoudou.brawl', appIconPath: ico, appIconIndex: 0, relaunchCommand: '"' + process.execPath + '" --game', relaunchDisplayName: 'Budoudou Brawl' });
  }
  gameWin.loadURL('app://pet/game/index.html?p=desk&img=' + encodeURIComponent('../assets/dolls/') + '&lang=' + S.lang + '&mu=' + encodeURIComponent(mu));
  gameWin.once('ready-to-show', () => gameWin.show());
  if (process.platform === 'darwin' && app.dock) app.dock.show();
  gameWin.on('closed', () => { gameWin = null; if (process.platform === 'darwin' && app.dock && !(client && !client.isDestroyed())) app.dock.hide(); });
  gameWin.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  gameWin.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://pet/game/')) e.preventDefault(); });
}

// ---------- 有没有新版本：网站上放一个 desktop-latest.json（发新版时改里面的 version） ----------
let update = null;   // { version, url }
const newer = (a, b) => { const p = (v) => String(v).split('.').map((n) => +n || 0); const x = p(a), y = p(b); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };
async function checkUpdate() {
  if (STORE) return;
  try {
    const r = await net.fetch(SITE + '/desktop-latest.json?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) return;
    const j = await r.json();
    const have = (!app.isPackaged && process.env.BDD_VER) || app.getVersion();   // 开发测试时可以假装是旧版本
    if (!j || !newer(j.version, have)) return;
    const url = process.platform === 'darwin' ? (process.arch === 'arm64' ? j.macArm : j.macIntel) : j.win;
    if (!/^https:\/\//.test(String(url || ''))) return;
    const fresh = !update || update.version !== j.version;
    update = { version: String(j.version), url: String(url) };
    sendMenu();
    // 同一个新版本一天最多问一次
    const today = new Date().toDateString();
    if (fresh && S.updateAsked !== j.version + '|' + today) { S.updateAsked = j.version + '|' + today; saveSettings(); setTimeout(() => send('pet:update'), 8000); }
  } catch (e) { log('update check ' + e); }
}
function goUpdate() { if (update) shell.openExternal(update.url); }
ipcMain.on('pet:updateGo', () => goUpdate());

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
  saveSettings(); syncComps(); refresh();
  if (fresh.length) send('pet:unlock', fresh.map((id) => dollName(id)));
});
ipcMain.on('client:setlang', (e, k) => { if (client && e.sender === client.webContents) setLang(String(k)); });
ipcMain.on('client:pet', (e, id) => {   // 在网站上点「放到桌面上」
  if (!client || e.sender !== client.webContents) return;
  if (REGULAR.includes(id) || owns(id)) { setDoll(id); if (hidden) toggleHidden(); send('pet:wave'); }
});
ipcMain.handle('client:getBonds', (e) => (client && e.sender === client.webContents ? S.bonds : {}));
ipcMain.on('client:bonds', (e, m) => {   // 网站那边分了饼干：合进来（每一对取次数多的那个）
  if (!client || e.sender !== client.webContents || !m || typeof m !== 'object') return;
  let changed = false;
  Object.keys(m).slice(0, 400).forEach((k) => {
    const [a, b] = k.split('|'), n = Math.min(99, Math.max(0, +m[k] | 0));
    if (!(REGULAR.includes(a) || SECRETS.includes(a)) || !(REGULAR.includes(b) || SECRETS.includes(b))) return;
    if (n > (S.bonds[k] || 0)) { S.bonds[k] = n; changed = true; }
  });
  if (changed) { saveSettings(); refresh(); }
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
  syncComps();
  setInterval(broadcastOthers, 250);
  screen.on('display-metrics-changed', () => refresh());
  // 电脑很久没人动：布兜兜去睡觉；有人回来：打招呼
  let away = false;
  setInterval(() => {
    const idle = powerMonitor.getSystemIdleTime();
    if (!away && idle > 300) { away = true; sendAll('pet:away', true); }
    else if (away && idle < 5) { away = false; sendAll('pet:away', false); }
  }, 3000);
  // 鼠标在哪：布兜兜会看着它、跟着它，或者（生气的时候）躲开它
  setInterval(() => { if (win && !hidden) { const c = screen.getCursorScreenPoint(); sendAll('pet:cursor', c); } }, 120);
  if (WANT_GAME) setTimeout(openGame, 300);
  else if (!S.clientSeen) setTimeout(() => openClient(), 2500);
  if (process.platform === 'darwin' && app.dock) app.dock.setMenu(Menu.buildFromTemplate([{ label: 'Budoudou Brawl', click: () => openGame() }]));
  setTimeout(checkUpdate, 20000); setInterval(checkUpdate, 6 * 3600 * 1000);   // 开机 20 秒后看一次，之后每 6 小时   // 第一次打开：顺便打开客户端，告诉用户可以登录
});
app.on('second-instance', (e, argv) => { if (argv && argv.includes('--game')) { openGame(); return; } if (gone) startVisit(REGULAR[Math.floor(Math.random() * REGULAR.length)]); else if (hidden) toggleHidden(); else send('pet:wave'); openClient(); });
app.on('window-all-closed', () => app.quit());
app.on('will-quit', () => cursor.stop());
