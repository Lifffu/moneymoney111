// 打包前准备：从网站复制布兜兜的抠图，从后台的人设文件里拿名字和台词
import fs from 'node:fs';
import path from 'node:path';
const here = path.dirname(new URL(import.meta.url).pathname);
const root = path.resolve(here, '..', '..');          // 仓库根目录
const out = path.resolve(here, '..');
fs.mkdirSync(path.join(out, 'assets', 'dolls'), { recursive: true });
const src = path.join(root, 'images', 'cutouts-realistic');
for (const f of fs.readdirSync(src)) if (f.endsWith('.webp')) fs.copyFileSync(path.join(src, f), path.join(out, 'assets', 'dolls', f));
// 有修过图的插画版就用插画版（和网站乐园一样，手脚能动）
const illus = path.join(root, 'images', 'illus');
for (const f of fs.readdirSync(illus)) if (f.endsWith('.webp')) fs.copyFileSync(path.join(illus, f), path.join(out, 'assets', 'dolls', f));
fs.copyFileSync(path.join(illus, 'limbs.js'), path.join(out, 'limbs.js'));
fs.copyFileSync(path.join(root, 'warp.js'), path.join(out, 'warp.js'));
// 布兜兜大作战（自走棋）：游戏文件跟着 exe 走，不放在网站上
fs.rmSync(path.join(out, 'game'), { recursive: true, force: true });
fs.cpSync(path.join(root, 'game'), path.join(out, 'game'), { recursive: true });
// personas.ts 是自动生成的：export const PERSONAS = {...};
const ts = fs.readFileSync(path.join(root, 'supabase', 'functions', '_shared', 'personas.ts'), 'utf8');
const json = ts.slice(ts.indexOf('{'), ts.lastIndexOf('}') + 1);
const P = JSON.parse(json);
const lines = {};
for (const [id, p] of Object.entries(P)) {
  const clean = (arr) => (arr || []).filter((l) => !/^[（(]/.test(l.trim()));   // 去掉「（舔了舔爪子）」这种动作描写
  lines[id] = { secret: !!p.secret, name: p.name, lines: { zh: clean(p.lines?.zh), en: clean(p.lines?.en), fr: clean(p.lines?.fr) } };
}
fs.writeFileSync(path.join(out, 'lines.json'), JSON.stringify(lines));
fs.copyFileSync(path.join(root, 'pet-traits.js'), path.join(out, 'pet-traits.js'));   // 布兜兜的脾气：和网站共用一份
console.log('dolls', Object.keys(lines).length, 'images', fs.readdirSync(path.join(out, 'assets', 'dolls')).length);
