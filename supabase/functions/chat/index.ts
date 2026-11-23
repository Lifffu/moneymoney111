// Edge Function「chat」：和布兜兜聊天
// 部署：Supabase 后台 → Edge Functions → Deploy new function → 名字填 chat → 把这个文件和 _shared 里的文件放进去
// 需要的 Secrets（Edge Functions → Secrets）：ANTHROPIC_API_KEY
// 可选：CHAT_MODEL（默认 claude-haiku-5-5）、PREMIUM_MODEL（默认 claude-sonnet-5-5，隐藏款 2★ 以上用）
import Anthropic from "npm:@anthropic-ai/sdk";
import { createClient } from "npm:@supabase/supabase-js@2";
import { asLang, memoryPrompt, systemPrompt } from "../_shared/prompt.ts";
import { PERSONAS } from "../_shared/personas.ts";

const CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-api-version, x-region",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const CHAT_MODEL = Deno.env.get("CHAT_MODEL") || "claude-haiku-5-5";
const PREMIUM_MODEL = Deno.env.get("PREMIUM_MODEL") || "claude-sonnet-5-5";
// 每次带上最近多少句对话（一问一答算 2 句）：普通款 12 句，隐藏款 20 句，隐藏款 2★ 以上 24 句
// 更早的事靠「长期记忆」：每聊 10 句，自动把重要的事整理进 chat_memory
// （带的句数越多，每句的费用越高；记忆已经记住了重要的事，24 句够用）
const HISTORY = { regular: 12, secret: 20, premium: 24 };
const MEMORY_EVERY = 10;

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
}

type Msg = { role: "user" | "assistant"; content: string };

// API 要求：第一句是用户说的，用户 / 布兜兜轮流说
function buildMessages(history: Msg[], text: string): Msg[] {
  const out: Msg[] = [];
  for (const m of [...history, { role: "user" as const, content: text }]) {
    if (!out.length && m.role !== "user") continue;
    const last = out[out.length - 1];
    if (last && last.role === m.role) last.content += "\n" + m.content;
    else out.push({ ...m });
  }
  return out;
}

// AI 拒绝回答时，用它自己的一句台词圆过去
function softLine(doll: string, lang: "zh" | "en" | "fr"): string {
  const lines: string[] = PERSONAS[doll]?.lines?.[lang] ?? [];
  return lines[Math.floor(Math.random() * lines.length)] ?? "…";
}

// Supabase 上用 EdgeRuntime.waitUntil：先回复用户，函数在后台把活干完
function background(p: Promise<unknown>) {
  // deno-lint-ignore no-explicit-any
  const rt = (globalThis as any).EdgeRuntime;
  if (rt?.waitUntil) rt.waitUntil(p); else p.catch(() => {});
}

// 长期记忆：把最近 20 句对话 + 旧的记忆，交给 Haiku 整理成新的记忆
async function updateMemory(code: string, uid: string, card: Parameters<typeof systemPrompt>[0], lang: "zh" | "en" | "fr", old: string) {
  try {
    const { data: rows } = await admin.from("chat_messages").select("role, content")
      .eq("code", code).eq("user_id", uid).order("id", { ascending: false }).limit(20);
    const convo = ((rows ?? []) as Msg[]).reverse().map((m) => (m.role === "user" ? "Keeper: " : "Plush: ") + m.content).join("\n");
    const client = new Anthropic();
    const resp = await client.messages.create({
      model: CHAT_MODEL,
      max_tokens: 1500,
      ...(CHAT_MODEL.includes("haiku") ? { thinking: { type: "disabled" as const } } : {}),
      output_config: { effort: "low" as const },
      system: memoryPrompt(card, lang),
      messages: [{ role: "user", content: `Current notes:\n${old || "(none yet)"}\n\nLatest conversation:\n${convo}` }],
    // deno-lint-ignore no-explicit-any
    } as any);
    if (resp.stop_reason === "refusal") return;
    let notes = "";
    for (const b of resp.content) if (b.type === "text") notes += b.text;
    notes = notes.trim().split("\n").filter((l) => l.trim().startsWith("-")).slice(0, 25).join("\n").slice(0, 3000);
    if (!notes && old) return;
    await admin.from("chat_memory").update({ memory: notes, pending: 0, updated_at: new Date().toISOString() }).eq("code", code).eq("user_id", uid);
  } catch (e) {
    console.error("memory update failed", e instanceof Anthropic.APIError ? `${e.status} ${e.message}` : e);
  }
}

Deno.serve(async (req) => {
  // 浏览器先问「能不能带这些请求头」：问什么就答应什么，免得 supabase-js 升级加了新请求头就被拦
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: { ...CORS, "Access-Control-Allow-Headers": req.headers.get("Access-Control-Request-Headers") || CORS["Access-Control-Allow-Headers"] } });
  }
  if (req.method !== "POST") return json({ status: "bad_method" }, 405);
  if (!Deno.env.get("ANTHROPIC_API_KEY")) return json({ status: "off" });

  const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: auth } = await admin.auth.getUser(jwt);
  const user = auth?.user;
  if (!user) return json({ status: "not_signed_in" }, 401);

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ status: "bad_request" }, 400); }
  const lang = asLang(body.lang);
  const text = String(body.message ?? "").replace(/[\u0000-\u0008\u000b-\u001f]/g, "").trim().slice(0, 300);
  if (!text) return json({ status: "empty" }, 400);

  // 扣一句额度（数据库里检查：是不是你的、星级够不够、今天还剩几句）
  const { data: take, error } = await admin.rpc("chat_take", { p_uid: user.id, p_code: String(body.code ?? "") });
  if (error || !take) {
    console.error("chat_take", error);
    // detail 只给主人自己看，方便排查（比如：数据库还没跑 upgrade-05）
    return json({ status: "error", detail: "db: " + String(error?.message ?? "no data").slice(0, 160) }, 500);
  }
  if (!take.status) return json({ status: "error", detail: "db: chat_take returned " + JSON.stringify(take).slice(0, 80) }, 500);
  if (take.status !== "ok") return json(take);

  const { data: rows } = await admin.from("chat_messages").select("role, content")
    .eq("code", take.code).eq("user_id", user.id).order("id", { ascending: false })
    .limit(take.premium ? HISTORY.premium : String(take.doll).startsWith("secret") ? HISTORY.secret : HISTORY.regular);
  const messages = buildMessages(((rows ?? []) as Msg[]).reverse(), text);
  const premium = !!take.premium;
  const { data: mem } = await admin.from("chat_memory").select("memory").eq("code", take.code).eq("user_id", user.id).maybeSingle();
  const card = { doll: take.doll, stars: take.stars, love: take.love, pet: take.pet, me: take.me, since: take.since };

  try {
    const client = new Anthropic(); // 从 ANTHROPIC_API_KEY 读 key
    const model = premium ? PREMIUM_MODEL : CHAT_MODEL;
    const params = {
      model,
      max_tokens: 1024,
      cache_control: { type: "ephemeral" as const },
      output_config: { effort: "low" as const },
      // 省钱：Haiku 聊天不需要「先想再说」，关掉思考，少花输出 token、回得更快（Sonnet 5.5 不能这样关，保持默认）
      ...(model.includes("haiku") ? { thinking: { type: "disabled" as const } } : {}),
      system: systemPrompt(card, lang, "chat", mem?.memory ?? ""),
      messages,
    };
    // 隐藏款 2★ 用 Sonnet：被安全规则误拦时，服务器自动换一个模型重答
    // deno-lint-ignore no-explicit-any
    const resp: any = premium
      // deno-lint-ignore no-explicit-any
      ? await client.beta.messages.create({ ...params, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" } as any)
      // deno-lint-ignore no-explicit-any
      : await client.messages.create(params as any);

    let reply = "";
    if (resp.stop_reason === "refusal") reply = softLine(take.doll, lang);
    else for (const b of resp.content ?? []) if (b.type === "text") reply += b.text;
    reply = reply.trim().slice(0, 1500);
    if (!reply) throw new Error("empty reply (" + resp.stop_reason + ")");

    await admin.from("chat_messages").insert([
      { code: take.code, user_id: user.id, role: "user", content: text },
      { code: take.code, user_id: user.id, role: "assistant", content: reply },
    ]);
    // 每聊满 10 句，在后台整理一次长期记忆（不耽误这次回复）
    const { data: pending } = await admin.rpc("memory_bump", { p_code: take.code, p_uid: user.id, p_n: 2 });
    if (typeof pending === "number" && pending >= MEMORY_EVERY) background(updateMemory(take.code, user.id, card, lang, mem?.memory ?? ""));
    return json({ status: "ok", reply, left: take.left, unlimited: !!take.unlimited });
  } catch (e) {
    const detail = e instanceof Anthropic.APIError ? `ai ${e.status}: ${e.message}` : "ai: " + String(e);
    console.error("chat failed", detail);
    await admin.rpc("chat_refund", { p_code: take.code });
    return json({ status: "error", detail: detail.slice(0, 200) }, 502);
  }
});
