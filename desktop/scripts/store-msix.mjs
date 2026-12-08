// Microsoft Store 版：把 dist/win-unpacked 打成 .msix（在 Linux 上直接打，不需要 Windows）
//   用法：npm run dist:store   → dist/Budoudou-Store.msix
//   这个包不用自己签名：上传到 Partner Center 以后由微软签名，装好的程序不会被「智能应用控制」拦。
//   需要先在 Partner Center 预留应用名，把「产品标识」里的三项填进 store-identity.json：
//     Package/Identity/Name、Package/Identity/Publisher、Package/Properties/PublisherDisplayName
//
// .msix 就是一个特殊的 zip（格式是公开的）：
//   - 正文文件按 64KB 一块压缩，块和块之间互不依赖
//   - AppxBlockMap.xml：每个文件每 64KB 一块的 SHA-256
//   - [Content_Types].xml：各种扩展名的类型
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';

const here = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const pkg = JSON.parse(fs.readFileSync(path.join(here, 'package.json'), 'utf8'));
const idFile = path.join(here, 'store-identity.json');
const ID = JSON.parse(fs.readFileSync(idFile, 'utf8'));
const TEST = process.argv.includes('--test');
if (!TEST && (!ID.name || /TODO/.test(ID.name + ID.publisher + ID.publisherDisplayName))) {
  console.error('store-identity.json 还没填：先在 Partner Center 预留应用名，把产品标识里的 Name / Publisher / PublisherDisplayName 填进去（或者加 --test 打一个测试包）');
  process.exit(1);
}
const unpacked = path.join(here, 'dist', 'win-unpacked');
if (!fs.existsSync(path.join(unpacked, 'Budoudou.exe'))) { console.error('先 npm run dist:win 打出 dist/win-unpacked'); process.exit(1); }
const [va, vb, vc] = pkg.version.split('.').map(Number);
const VERSION = va + '.' + vb + '.' + vc + '.0';   // 商店要求第四位是 0

// ---------- 文件清单 ----------
const files = [];   // { zip: 'a/b.dll', abs }
function walk(dir, rel) {
  fs.readdirSync(dir, { withFileTypes: true }).sort((x, y) => (x.name < y.name ? -1 : 1)).forEach((d) => {
    const abs = path.join(dir, d.name), r = rel ? rel + '/' + d.name : d.name;
    if (d.isDirectory()) walk(abs, r); else files.push({ zip: r, abs });
  });
}
walk(unpacked, '');
fs.readdirSync(path.join(here, 'build', 'store')).filter((f) => f.endsWith('.png')).sort().forEach((f) => files.push({ zip: 'storeassets/' + f, abs: path.join(here, 'build', 'store', f) }));

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const manifest = `<?xml version="1.0" encoding="utf-8"?>
<Package xmlns="http://schemas.microsoft.com/appx/manifest/foundation/windows10"
  xmlns:uap="http://schemas.microsoft.com/appx/manifest/uap/windows10"
  xmlns:desktop="http://schemas.microsoft.com/appx/manifest/desktop/windows10"
  xmlns:rescap="http://schemas.microsoft.com/appx/manifest/foundation/windows10/restrictedcapabilities"
  xmlns:uap10="http://schemas.microsoft.com/appx/manifest/uap/windows10/10"
  IgnorableNamespaces="uap desktop rescap uap10">
  <Identity Name="${esc(ID.name || 'Budoudou.Test')}" Publisher="${esc(ID.publisher || 'CN=Budoudou Test')}" Version="${VERSION}" ProcessorArchitecture="x64" />
  <Properties>
    <DisplayName>Budoudou</DisplayName>
    <PublisherDisplayName>${esc(ID.publisherDisplayName || 'Peluches Budoudou')}</PublisherDisplayName>
    <Logo>storeassets\\StoreLogo.png</Logo>
  </Properties>
  <Dependencies>
    <TargetDeviceFamily Name="Windows.Desktop" MinVersion="10.0.19041.0" MaxVersionTested="10.0.26100.0" />
  </Dependencies>
  <Resources>
    <Resource Language="zh-CN" />
    <Resource Language="en-US" />
    <Resource Language="fr-CA" />
  </Resources>
  <Applications>
    <Application Id="Budoudou" Executable="Budoudou.exe" EntryPoint="Windows.FullTrustApplication">
      <uap:VisualElements DisplayName="Budoudou" Description="Budoudou desktop pets and Budoudou Brawl" BackgroundColor="transparent"
        Square150x150Logo="storeassets\\Square150x150Logo.png" Square44x44Logo="storeassets\\Square44x44Logo.png">
        <uap:DefaultTile Wide310x150Logo="storeassets\\Wide310x150Logo.png" Square71x71Logo="storeassets\\Square71x71Logo.png" ShortName="Budoudou" />
      </uap:VisualElements>
      <Extensions>
        <desktop:Extension Category="windows.startupTask" Executable="Budoudou.exe" EntryPoint="Windows.FullTrustApplication">
          <desktop:StartupTask TaskId="BudoudouAtLogin" Enabled="true" DisplayName="Budoudou" />
        </desktop:Extension>
      </Extensions>
    </Application>
    <Application Id="Brawl" Executable="Budoudou.exe" EntryPoint="Windows.FullTrustApplication" uap10:Parameters="--game">
      <uap:VisualElements DisplayName="Budoudou Brawl" Description="Budoudou Brawl: an endless auto battler with your plushies" BackgroundColor="transparent"
        Square150x150Logo="storeassets\\BrawlSquare150x150Logo.png" Square44x44Logo="storeassets\\BrawlSquare44x44Logo.png">
        <uap:DefaultTile Wide310x150Logo="storeassets\\BrawlWide310x150Logo.png" Square71x71Logo="storeassets\\BrawlSquare71x71Logo.png" ShortName="Brawl" />
      </uap:VisualElements>
    </Application>
  </Applications>
  <Capabilities>
    <Capability Name="internetClient" />
    <rescap:Capability Name="runFullTrust" />
  </Capabilities>
</Package>
`;

// ---------- 写 zip ----------
const out = path.join(here, 'dist', TEST ? 'Budoudou-Store-test.msix' : 'Budoudou-Store.msix');
const fd = fs.openSync(out, 'w');
let offset = 0;
const central = [];
const blockmap = [];
const BLOCK = 65536;
function partName(zipName) {   // zip 里的名字按 OPC 规则转义
  return zipName.split('/').map((seg) => encodeURIComponent(seg).replace(/[!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase())).join('/');
}
function addEntry(zipName, data, inBlockmap) {
  const name = Buffer.from(zipName === '[Content_Types].xml' ? zipName : partName(zipName), 'utf8');   // 这个文件名按规定原样写
  const crc = zlib.crc32(data) >>> 0;
  // 正文文件按 64KB 一块压缩：每块之间 full flush（互不依赖），块图里记下每块压缩后的大小
  const deflate = inBlockmap && data.length > 0;
  const blocks = [], parts = [];
  for (let i = 0; i < data.length; i += BLOCK) {
    const chunk = data.subarray(i, Math.min(data.length, i + BLOCK)), last = i + BLOCK >= data.length;
    const hash = crypto.createHash('sha256').update(chunk).digest('base64');
    if (deflate) { const z = zlib.deflateRawSync(chunk, { level: 9, finishFlush: last ? zlib.constants.Z_FINISH : zlib.constants.Z_FULL_FLUSH }); parts.push(z); blocks.push({ hash, size: z.length }); }
    else blocks.push({ hash });
  }
  const body = deflate ? Buffer.concat(parts) : data;
  const lfh = Buffer.alloc(30);
  lfh.writeUInt32LE(0x04034b50, 0); lfh.writeUInt16LE(20, 4); lfh.writeUInt16LE(0, 6); lfh.writeUInt16LE(deflate ? 8 : 0, 8);
  lfh.writeUInt16LE(0, 10); lfh.writeUInt16LE(0x21, 12);   // 1980-01-01 00:00
  lfh.writeUInt32LE(crc, 14); lfh.writeUInt32LE(body.length, 18); lfh.writeUInt32LE(data.length, 22);
  lfh.writeUInt16LE(name.length, 26); lfh.writeUInt16LE(0, 28);
  fs.writeSync(fd, lfh); fs.writeSync(fd, name); if (body.length) fs.writeSync(fd, body);
  central.push({ name, crc, csize: body.length, size: data.length, offset, method: deflate ? 8 : 0 });
  if (inBlockmap) blockmap.push({ name: zipName.replace(/\//g, '\\'), size: data.length, lfh: 30 + name.length, blocks });
  offset += 30 + name.length + body.length;
  if (offset > 0xfffffff0) throw new Error('包太大了，需要 zip64');
}
const exts = {};
files.forEach((f) => {
  addEntry(f.zip, fs.readFileSync(f.abs), true);
  const m = /\.([^./]+)$/.exec(f.zip); exts[m ? m[1].toLowerCase() : ''] = 1;
});
addEntry('AppxManifest.xml', Buffer.from(manifest, 'utf8'), true);
const bm = '<?xml version="1.0" encoding="UTF-8" standalone="no"?>\r\n<BlockMap xmlns="http://schemas.microsoft.com/appx/2010/blockmap" HashMethod="http://www.w3.org/2001/04/xmlenc#sha256">' +
  blockmap.map((f) => '<File Name="' + esc(f.name) + '" Size="' + f.size + '" LfhSize="' + f.lfh + '">' + f.blocks.map((b) => '<Block Hash="' + b.hash + '"' + (b.size != null ? ' Size="' + b.size + '"' : '') + '/>').join('') + '</File>').join('') + '</BlockMap>';
addEntry('AppxBlockMap.xml', Buffer.from(bm, 'utf8'), false);
const TYPES = { png: 'image/png', jpg: 'image/jpeg', dll: 'application/x-msdownload', exe: 'application/x-msdownload', json: 'application/json', html: 'text/html', xml: 'application/xml', txt: 'text/plain', pak: 'application/octet-stream', dat: 'application/octet-stream', bin: 'application/octet-stream', asar: 'application/octet-stream' };
const noExt = files.filter((f) => !/\.[^./]+$/.test(f.zip));
const ct = '<?xml version="1.0" encoding="UTF-8"?>\r\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
  Object.keys(exts).filter(Boolean).sort().map((e) => '<Default Extension="' + e + '" ContentType="' + (TYPES[e] || 'application/octet-stream') + '"/>').join('') +
  noExt.map((f) => '<Override PartName="/' + partName(f.zip) + '" ContentType="application/octet-stream"/>').join('') +
  '<Override PartName="/AppxManifest.xml" ContentType="application/vnd.ms-appx.manifest+xml"/><Override PartName="/AppxBlockMap.xml" ContentType="application/vnd.ms-appx.blockmap+xml"/></Types>';
addEntry('[Content_Types].xml', Buffer.from(ct, 'utf8'), false);
// 中央目录
const cdStart = offset;
central.forEach((c) => {
  const h = Buffer.alloc(46);
  h.writeUInt32LE(0x02014b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(20, 6); h.writeUInt16LE(0, 8); h.writeUInt16LE(c.method, 10); h.writeUInt16LE(0, 12);
  h.writeUInt16LE(0x21, 14); h.writeUInt32LE(c.crc, 16); h.writeUInt32LE(c.csize, 20); h.writeUInt32LE(c.size, 24);
  h.writeUInt16LE(c.name.length, 28); h.writeUInt16LE(0, 30); h.writeUInt16LE(0, 32); h.writeUInt16LE(0, 34); h.writeUInt16LE(0, 36);
  h.writeUInt32LE(0, 38); h.writeUInt32LE(c.offset, 42);
  fs.writeSync(fd, h); fs.writeSync(fd, c.name); offset += 46 + c.name.length;
});
const eocd = Buffer.alloc(22);
eocd.writeUInt32LE(0x06054b50, 0); eocd.writeUInt16LE(0, 4); eocd.writeUInt16LE(0, 6); eocd.writeUInt16LE(central.length, 8); eocd.writeUInt16LE(central.length, 10);
eocd.writeUInt32LE(offset - cdStart, 12); eocd.writeUInt32LE(cdStart, 16); eocd.writeUInt16LE(0, 20);
fs.writeSync(fd, eocd); fs.closeSync(fd);
console.log('ok', path.basename(out), (fs.statSync(out).size / 1048576).toFixed(1) + ' MB', files.length + ' files', 'version ' + VERSION);
