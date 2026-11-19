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
