// Windows 版：在 Linux 上做出安装包，不需要 Wine
//   1. electron-builder 先打出 dist/win-unpacked（程序本体）
//   2. resedit 给 Budoudou.exe 换上布兜兜图标、写上版本信息
//   3. makensis（Linux 版 NSIS）编译安装包：装到「用户目录\AppData\Local\Programs\Budoudou」，不需要管理员权限
// 用法：npm run dist:win（需要先 apt install nsis）
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import * as ResEdit from 'resedit';

const here = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const pkg = JSON.parse(fs.readFileSync(path.join(here, 'package.json'), 'utf8'));
const V = pkg.version;
const unpacked = path.join(here, 'dist', 'win-unpacked');

execFileSync(path.join(here, 'node_modules', '.bin', 'electron-builder'), ['--win', 'dir', '--x64'], { cwd: here, stdio: 'inherit' });

// ---- 图标 + 版本信息 ----
const exePath = path.join(unpacked, 'Budoudou.exe');
const exe = ResEdit.NtExecutable.from(fs.readFileSync(exePath), { ignoreCert: true });
const res = ResEdit.NtExecutableResource.from(exe);
const ico = ResEdit.Data.IconFile.from(fs.readFileSync(path.join(here, 'build', 'icon.ico')));
const groups = ResEdit.Resource.IconGroupEntry.fromEntries(res.entries);
const gid = groups.length ? groups[0].id : 1, glang = groups.length ? groups[0].lang : 1033;
ResEdit.Resource.IconGroupEntry.replaceIconsForResource(res.entries, gid, glang, ico.icons.map((i) => i.data));
const vi = ResEdit.Resource.VersionInfo.fromEntries(res.entries)[0] || ResEdit.Resource.VersionInfo.createEmpty();
const [a, b, c] = V.split('.').map(Number);
vi.setFileVersion(a, b, c, 0, 1033); vi.setProductVersion(a, b, c, 0, 1033);
vi.setStringValues({ lang: 1033, codepage: 1200 }, {
  ProductName: 'Budoudou', FileDescription: 'Budoudou', CompanyName: 'Peluches Budoudou',
  LegalCopyright: '© 2026 Peluches Budoudou', OriginalFilename: 'Budoudou.exe', InternalName: 'Budoudou',
  FileVersion: V, ProductVersion: V,
});
vi.outputToResourceEntries(res.entries);
res.outputResource(exe);
fs.writeFileSync(exePath, Buffer.from(exe.generate()));
console.log('icon + version info set on Budoudou.exe');

// ---- 安装包 ----
const out = path.join(here, 'dist', 'Budoudou-Setup.exe');   // 固定文件名（不带版本号）：发新版就在 R2 覆盖同名文件
const icon = path.join(here, 'build', 'icon.ico');
const brawlIcon = path.join(here, 'build', 'brawl.ico');
const nsi = `Unicode true
SetCompressor /SOLID lzma
!include "MUI2.nsh"
Name "Budoudou"
OutFile "${out}"
InstallDir "$LOCALAPPDATA\\Programs\\Budoudou"
RequestExecutionLevel user
BrandingText "Peluches Budoudou"
VIProductVersion "${a}.${b}.${c}.0"
VIAddVersionKey /LANG=1033 "ProductName" "Budoudou"
VIAddVersionKey /LANG=1033 "CompanyName" "Peluches Budoudou"
VIAddVersionKey /LANG=1033 "FileDescription" "Budoudou desktop pet installer"
VIAddVersionKey /LANG=1033 "FileVersion" "${V}"
VIAddVersionKey /LANG=1033 "LegalCopyright" "© 2026 Peluches Budoudou"
!define MUI_ICON "${icon}"
!define MUI_UNICON "${icon}"
!define MUI_FINISHPAGE_RUN "$INSTDIR\\Budoudou.exe"
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "French"
!insertmacro MUI_LANGUAGE "English"
!insertmacro MUI_LANGUAGE "SimpChinese"

Section "Budoudou"
  nsExec::Exec 'taskkill /IM Budoudou.exe /F'
  Sleep 1200
  SetOutPath "$INSTDIR"
  File /r "${unpacked}/*.*"
  File "${icon}"
  File "${brawlIcon}"
  CreateShortcut "$SMPROGRAMS\\Budoudou.lnk" "$INSTDIR\\Budoudou.exe" "" "$INSTDIR\\icon.ico" 0
  CreateShortcut "$DESKTOP\\Budoudou.lnk" "$INSTDIR\\Budoudou.exe" "" "$INSTDIR\\icon.ico" 0
  ; 布兜兜大作战：单独的入口（同一个程序，带 --game 直接开游戏）
  CreateShortcut "$SMPROGRAMS\\Budoudou Brawl.lnk" "$INSTDIR\\Budoudou.exe" "--game" "$INSTDIR\\brawl.ico" 0
  CreateShortcut "$DESKTOP\\Budoudou Brawl.lnk" "$INSTDIR\\Budoudou.exe" "--game" "$INSTDIR\\brawl.ico" 0
  WriteUninstaller "$INSTDIR\\Uninstall Budoudou.exe"
  WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Budoudou" "DisplayName" "Budoudou"
  WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Budoudou" "DisplayIcon" "$INSTDIR\\icon.ico"
  WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Budoudou" "DisplayVersion" "${V}"
  WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Budoudou" "Publisher" "Peluches Budoudou"
  WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Budoudou" "URLInfoAbout" "https://budoudou.ca"
  WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Budoudou" "UninstallString" '"$INSTDIR\\Uninstall Budoudou.exe"'
  WriteRegDWORD HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Budoudou" "NoModify" 1
  WriteRegDWORD HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Budoudou" "NoRepair" 1
SectionEnd

Section "Uninstall"
  nsExec::Exec 'taskkill /IM Budoudou.exe /F'
  Sleep 1200
  Delete "$SMPROGRAMS\\Budoudou.lnk"
  Delete "$DESKTOP\\Budoudou.lnk"
  Delete "$SMPROGRAMS\\Budoudou Brawl.lnk"
  Delete "$DESKTOP\\Budoudou Brawl.lnk"
  DeleteRegValue HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Run" "Budoudou"
  DeleteRegValue HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Run" "electron.app.Budoudou"
  DeleteRegKey HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Budoudou"
  RMDir /r "$INSTDIR"
SectionEnd
`;
const nsiPath = path.join(here, 'dist', 'installer.nsi');
fs.writeFileSync(nsiPath, nsi);
execFileSync('makensis', ['-V2', nsiPath], { stdio: 'inherit' });
console.log('ok', path.basename(out), (fs.statSync(out).size / 1e6).toFixed(1) + ' MB');
