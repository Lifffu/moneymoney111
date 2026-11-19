// 从网站的 data.js + persona.js 生成 AI 聊天用的角色资料（_shared/personas.ts）
// 改了网站上的台词 / 介绍以后，在项目根目录跑：node supabase/functions/build-personas.mjs
import fs from 'node:fs';
import vm from 'node:vm';
const root = new URL('../../', import.meta.url);
const ctx = { window: {} };
vm.createContext(ctx);
for (const f of ['data.js', 'persona.js']) vm.runInContext(fs.readFileSync(new URL(f, root), 'utf8'), ctx);
const W = ctx.window;

// 隐藏款的说话方式（网站台词之外再补一句「人设」）
const VOICE = {
  secret_sheep: 'A cloud aristocrat. Speaks rarely, softly and with quiet grandeur; every sentence sounds considered. Gracious, a little aloof, deeply loyal to its keeper. Never rushes.',
  secret_cat: 'A noble calico lucky cat who calls itself "本猫" in Chinese ("this cat" / "Sa Majesté" tone in other languages). Regal, playful, slightly vain, treats good luck as its profession and its keeper as its favourite subject.',
  secret_bunny: 'A romantic, elegant lady rabbit with flowers in her ears. Speaks like someone who loves waltzes, moonlight and handwritten letters. Tender, poised, a touch shy, never vulgar.'
};
const out = {};
const pick = (o, ks) => Object.fromEntries(ks.filter(k => o && o[k] != null).map(k => [k, o[k]]));
const all = Object.assign({}, W.DOLLS, W.SECRETS);
for (const [id, d] of Object.entries(all)) {
  const p = W.PERSONAS[id] || {};
  const lines = {};
  for (const l of ['zh', 'en', 'fr']) {
    const s = p[l] || {};
    lines[l] = [].concat((s.pokes || []).slice(0, 8), (s.idle || []).slice(0, 3)).filter(x => typeof x === 'string');
  }
  out[id] = {
    secret: !!W.SECRETS[id],
    name: d.name, title: d.title, tagline: d.tagline,
    keywords: d.keywords || null,
    desc: pick(d.desc, ['zh', 'en', 'fr']),
    voice: VOICE[id] || null,
    lines
  };
}
const ts = '// 自动生成，不要手改：node supabase/functions/build-personas.mjs\n' +
  '// deno-lint-ignore-file\nexport const PERSONAS: Record<string, any> = ' + JSON.stringify(out, null, 1) + ';\n';
fs.writeFileSync(new URL('supabase/functions/_shared/personas.ts', root), ts);
console.log('wrote', Object.keys(out).length, 'personas');

// ---- 打包：每个函数合成一个文件（方便在 Supabase 后台网页里直接粘贴部署） ----
// 输出到 supabase/functions/dist/<名字>/index.ts
const fnDir = new URL('supabase/functions/', root);
const strip = (src) => src.split('\n').filter((l) => !/^import .* from "\.\.?\/.*";$/.test(l)).join('\n').replace(/^export /gm, '');
const shared = strip(fs.readFileSync(new URL('_shared/personas.ts', fnDir), 'utf8')) + '\n' + strip(fs.readFileSync(new URL('_shared/prompt.ts', fnDir), 'utf8'));
for (const name of ['chat', 'notify']) {
  const src = fs.readFileSync(new URL(name + '/index.ts', fnDir), 'utf8').split('\n');
  const head = [], body = [];
  let inHeader = true;
  for (const l of src) {
    if (inHeader && (l.startsWith('//') || l.startsWith('import '))) { if (!/from "\.\.?\//.test(l)) head.push(l); continue; }
    inHeader = false; body.push(l);
  }
  const out = '// ⚠️ 自动生成的单文件版本（node supabase/functions/build-personas.mjs），直接整段粘贴到 Supabase 部署\n' +
    head.join('\n') + '\n\n// ---------- 角色资料和提示词（来自 _shared） ----------\n' + shared + '\n// ---------- 函数本体 ----------\n' + body.join('\n');
  fs.mkdirSync(new URL('dist/' + name + '/', fnDir), { recursive: true });
  fs.writeFileSync(new URL('dist/' + name + '/index.ts', fnDir), out);
  console.log('bundled', name, out.length, 'chars');
}
