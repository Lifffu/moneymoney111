// 把上一层的网站拷进 www/，给 App 用。网站改了以后跑：npm run sync
//  - supabase-js 打包进 App（不依赖 CDN）
//  - viewport 加 viewport-fit=cover（刘海屏）
//  - 不拷 sw.js（App 里不用 service worker）
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const app = join(here, '..');
const site = join(app, '..');
const www = join(app, 'www');

const FILES = ['index.html', 'config.js', 'native.js', 'i18n.js', 'data.js', 'persona.js', 'backend.js', 'app.js', 'store.js', 'legal.js', 'play3d.js', 'pet-traits.js', 'friends.js', 'toons.js', 'warp.js', 'playground.js', 'games.js', 'bakery.js', 'download.js',
  'style.css', 'theme.css', 'manifest.webmanifest'];

rmSync(www, { recursive: true, force: true });
mkdirSync(join(www, 'vendor'), { recursive: true });
for (const f of FILES) {
  if (!existsSync(join(site, f))) throw new Error('缺文件：' + f);
  cpSync(join(site, f), join(www, f));
}
cpSync(join(site, 'images'), join(www, 'images'), { recursive: true });
cpSync(join(site, 'game'), join(www, 'game'), { recursive: true });   // 布兜兜大作战：只打包进 App，不放网站
cpSync(join(site, 'vendor'), join(www, 'vendor'), { recursive: true });
cpSync(join(app, 'node_modules/@supabase/supabase-js/dist/umd/supabase.js'), join(www, 'vendor/supabase.js'));

let html = readFileSync(join(www, 'index.html'), 'utf8');
const vp = /<meta name="viewport" content="([^"]*)"/;
if (!vp.test(html)) throw new Error('index.html 里找不到 viewport');
html = html.replace(vp, (m, c) => `<meta name="viewport" content="${c.includes('viewport-fit') ? c : c + ', viewport-fit=cover'}"`);
const cfgTag = '<script src="config.js"></script>';
if (!html.includes(cfgTag)) throw new Error('index.html 里找不到 config.js');
html = html.replace(cfgTag, `<script>window.BDD_SUPABASE_JS = 'vendor/supabase.js';</script>\n  ${cfgTag}`);
html = html.replace(/\s*<link rel="manifest"[^>]*>/, '');
writeFileSync(join(www, 'index.html'), html);
console.log('www/ ready:', FILES.length, 'files + images + vendor/supabase.js');
