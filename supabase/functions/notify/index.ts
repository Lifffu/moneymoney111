// Edge Function「notify」：布兜兜主动找你
//   {"mode":"daily"}   每天傍晚：给开了通知的人发一句它的话（不花 AI 费用，用它自己的台词）
//   {"mode":"letters"} 每月 1~3 号：隐藏款 2★ 以上给主人写一封信（用 AI 写），写好后发通知
// 由数据库定时任务（pg_cron）调用，见 supabase/upgrade-06-cron.sql
// 需要的 Secrets：ANTHROPIC_API_KEY、CRON_SECRET、VAPID_PUBLIC_KEY、VAPID_PRIVATE_KEY、VAPID_SUBJECT（例如 mailto:hello@budoudou.ca）
// 部署时关掉「Verify JWT」（这个函数用 CRON_SECRET 自己检查）
import Anthropic from "npm:@anthropic-ai/sdk";
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
import { asLang, displayName, systemPrompt, type Lang } from "../_shared/prompt.ts";
import { PERSONAS } from "../_shared/personas.ts";

const PREMIUM_MODEL = Deno.env.get("PREMIUM_MODEL") || "claude-sonnet-5-5";
const SITE = Deno.env.get("SITE_URL") || "https://budoudou.ca/";
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

const T: Record<Lang, { letter: (n: string) => string; letterBody: string }> = {
  zh: { letter: (n) => `${n}给你写了一封信`, letterBody: "点开看看它这个月想跟你说什么。" },
  en: { letter: (n) => `${n} wrote you a letter`, letterBody: "Open it to see what it wanted to tell you this month." },
  fr: { letter: (n) => `${n} t’a écrit une lettre`, letterBody: "Ouvre-la pour voir ce qu’elle voulait te dire ce mois-ci." },
};

function today(): string { // 蒙特利尔日期 YYYY-MM-DD
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto" }).format(new Date());
}

function pushReady(): boolean {
  const pub = Deno.env.get("VAPID_PUBLIC_KEY"), priv = Deno.env.get("VAPID_PRIVATE_KEY");
  if (!pub || !priv) return false;
  webpush.setVapidDetails(Deno.env.get("VAPID_SUBJECT") || "mailto:hello@budoudou.ca", pub, priv);
  return true;
}

type Sub = { endpoint: string; p256dh: string; auth: string };
// 发一条推送；手机那边已经取消订阅（404 / 410）就把它删掉
async function send(sub: Sub, payload: Record<string, unknown>): Promise<boolean> {
  try {
    const d = webpush.generateRequestDetails(
      { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
      JSON.stringify(payload),
      { TTL: 60 * 60 * 20, urgency: "normal" },
    );
    const r = await fetch(d.endpoint, { method: d.method, headers: d.headers as Record<string, string>, body: d.body });
    if (r.status === 404 || r.status === 410) { await admin.from("push_subs").delete().eq("endpoint", sub.endpoint); return false; }
    return r.ok;
  } catch (e) {
    console.error("push failed", e);
    return false;
  }
}

async function daily() {
  if (!pushReady()) return { status: "no_vapid" };
  const { data, error } = await admin.rpc("push_targets");
  if (error) throw error;
  let sent = 0;
  for (const t of data ?? []) {
    const lang = asLang(t.lang), p = PERSONAS[t.doll_id];
    const lines: string[] = p?.lines?.[lang] ?? [];
    const line = lines.filter((l) => !/^[（(]/.test(l)); // 不要「（舔了舔爪子）」这种动作描写
    const body = line[Math.floor(Math.random() * line.length)] ?? "…";
    const title = displayName({ doll: t.doll_id, stars: t.stars, love: 0, pet: t.pet_name }, lang);
    if (await send(t, { title, body, url: SITE + "#play", tag: "daily", icon: SITE + "images/icon-192.png" })) sent++;
    await admin.from("push_subs").update({ last_push: today() }).eq("endpoint", t.endpoint);
  }
  return { status: "ok", sent };
}

async function letters() {
  if (!Deno.env.get("ANTHROPIC_API_KEY")) return { status: "off" };
  const month = today().slice(0, 7);
  const { data, error } = await admin.rpc("letter_targets", { p_month: month });
  if (error) throw error;
  const client = new Anthropic();
  const canPush = pushReady();
  const deadline = Date.now() + 110_000; // 函数有时间上限：写不完的，下一次（明天）接着写
  let written = 0;
  for (const c of data ?? []) {
    if (Date.now() > deadline) break;
    const lang = asLang(c.lang);
    const card = { doll: c.doll_id, stars: c.stars, love: c.love, pet: c.pet_name, me: c.owner_name, since: c.since };
    // 信里提到它记得的事（长期记忆），更有温度
    const { data: mem } = await admin.from("chat_memory").select("memory").eq("code", c.code).eq("user_id", c.user_id).maybeSingle();
    try {
      // deno-lint-ignore no-explicit-any
      const resp: any = await client.beta.messages.create({
        model: PREMIUM_MODEL,
        max_tokens: 4000,
        output_config: { effort: "medium" },
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        system: systemPrompt(card, lang, "letter", mem?.memory ?? ""),
        messages: [{ role: "user", content: `Please write this month's letter (${month}).` }],
      // deno-lint-ignore no-explicit-any
      } as any);
      if (resp.stop_reason === "refusal") continue;
      let text = "";
      for (const b of resp.content ?? []) if (b.type === "text") text += b.text;
      text = text.trim().slice(0, 1900);
      if (!text) continue;
      const { error: e2 } = await admin.from("letters").insert({ code: c.code, user_id: c.user_id, month, lang, content: text });
      if (e2) { console.error("letter insert", e2); continue; }
      written++;
      if (canPush) {
        const name = displayName(card, lang);
        const { data: subs } = await admin.from("push_subs").select("endpoint, p256dh, auth").eq("user_id", c.user_id);
        for (const s of subs ?? []) await send(s, { title: T[lang].letter(name), body: T[lang].letterBody, url: SITE + "#letters", tag: "letter-" + c.code });
      }
    } catch (e) {
      console.error("letter failed", c.code, e instanceof Anthropic.APIError ? `${e.status} ${e.message}` : e);
    }
  }
  return { status: "ok", written, remaining: Math.max(0, (data ?? []).length - written) };
}

Deno.serve(async (req) => {
  const secret = Deno.env.get("CRON_SECRET");
  if (!secret || req.headers.get("x-cron-secret") !== secret) return new Response("forbidden", { status: 403 });
  let mode = "daily";
  try { mode = (await req.json()).mode ?? mode; } catch { /* 默认 daily */ }
  try {
    const out = mode === "letters" ? await letters() : await daily();
    return new Response(JSON.stringify(out), { headers: { "Content-Type": "application/json" } });
  } catch (e) {
    console.error(e);
    return new Response(JSON.stringify({ status: "error" }), { status: 500 });
  }
});
