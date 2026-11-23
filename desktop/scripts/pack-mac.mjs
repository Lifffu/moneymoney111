// Mac 版：在 Linux 上用 @electron/packager 打出 .app（Apple 芯片 + Intel 各一个），再压成 zip
// 没有苹果开发者证书，所以只做「临时签名」（rcodesign），用户第一次打开要在「隐私与安全」里点「仍要打开」
import { packager } from '@electron/packager';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const here = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const pkg = JSON.parse(fs.readFileSync(path.join(here, 'package.json'), 'utf8'));
const out = path.join(here, 'dist');
fs.mkdirSync(out, { recursive: true });
for (const arch of ['arm64', 'x64']) {
  const [dir] = await packager({
    dir: here, out: path.join(out, 'mac-build'), platform: 'darwin', arch, overwrite: true,
    name: 'Budoudou', executableName: 'Budoudou', appBundleId: 'ca.budoudou.pet', appCategoryType: 'public.app-category.entertainment',
    icon: path.join(here, 'build', 'icon.icns'), appVersion: pkg.version, buildVersion: pkg.version,
    extendInfo: { LSUIElement: true },
    ignore: [/^\/dist/, /^\/build/, /^\/scripts/, /^\/node_modules/, /README/],
    prune: true, asar: true,
  });
  const app = path.join(dir, 'Budoudou.app');
  if (process.env.RCODESIGN) execFileSync(process.env.RCODESIGN, ['sign', app], { stdio: 'inherit' });
  const zip = path.join(out, `Budoudou-Pet-mac-${arch === 'arm64' ? 'apple-silicon' : 'intel'}-${pkg.version}.zip`);
  if (fs.existsSync(zip)) fs.unlinkSync(zip);
  execFileSync('zip', ['-qry', zip, 'Budoudou.app'], { cwd: dir });
  console.log('ok', path.basename(zip), (fs.statSync(zip).size / 1e6).toFixed(1) + ' MB');
}
