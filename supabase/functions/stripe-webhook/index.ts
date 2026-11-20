// Stripe 付款通知：付款成功 → 订单改成「已付款」并扣库存；结账页过期 → 订单改成「过期」
// 部署：Supabase → Edge Functions → 新建函数，名字叫 stripe-webhook，把这个文件整个粘进去，
//       ⚠ 函数设置里把「Verify JWT / 强制验证 JWT」关掉（Stripe 不会带 Supabase 的登录凭证，靠下面的签名验证防伪造）
// 需要的 Secrets：STRIPE_WEBHOOK_SECRET（Stripe 后台建 webhook 时给的 whsec_...）
import { createClient } from "npm:@supabase/supabase-js@2";

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const TOLERANCE = 300; // 秒：通知里的时间戳和现在差太多就不认（防重放）

const enc = new TextEncoder();
function hex(buf: ArrayBuffer) { return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join(""); }
function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
// Stripe-Signature: t=时间戳,v1=签名[,v1=...]；签名 = HMAC-SHA256(secret, "时间戳.原始内容")
async function verify(payload: string, header: string, secret: string) {
  const parts = header.split(",").map((x) => x.trim().split("="));
  const t = parts.find((p) => p[0] === "t")?.[1];
  const sigs = parts.filter((p) => p[0] === "v1").map((p) => p[1]);
  if (!t || !sigs.length) return false;
  if (Math.abs(Date.now() / 1000 - Number(t)) > TOLERANCE) return false;
  const k = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mine = hex(await crypto.subtle.sign("HMAC", k, enc.encode(`${t}.${payload}`)));
  return sigs.some((s) => safeEqual(s, mine));
}

// deno-lint-ignore no-explicit-any
async function paid(s: any) {
  const ship = s.collected_information?.shipping_details || s.shipping_details || null;   // 新旧两种 API 版本都认
  const cust = s.customer_details || {};
  const r = await admin.rpc("shop_mark_paid", {
    p_session: s.id,
    p_payment_intent: typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id ?? null,
    p_total: s.amount_total ?? null,
    p_tax: s.total_details?.amount_tax ?? 0,
    p_shipping: s.shipping_cost?.amount_total ?? s.total_details?.amount_shipping ?? null,
    p_email: cust.email ?? null,
    p_name: ship?.name || cust.name || null,
    p_phone: cust.phone ?? null,
    p_address: ship?.address || cust.address || null,
  });
  if (r.error) throw new Error(r.error.message);
  // deno-lint-ignore no-explicit-any
  const note = (s.custom_fields || []).find((f: any) => f.key === "quiz")?.text?.value;
  if (note) await admin.rpc("shop_set_note", { p_session: s.id, p_note: note });
  return r.data;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("method", { status: 405 });
  const secret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
  if (!secret) return new Response("webhook secret not set", { status: 500 });
  const payload = await req.text();
  if (!(await verify(payload, req.headers.get("stripe-signature") || "", secret))) {
    return new Response("bad signature", { status: 400 });
  }
  const ev = JSON.parse(payload);
  const s = ev.data?.object;
  try {
    if ((ev.type === "checkout.session.completed" && s?.payment_status === "paid") || ev.type === "checkout.session.async_payment_succeeded") {
      const r = await paid(s);
      console.log("paid", s.id, JSON.stringify(r));
    } else if (ev.type === "checkout.session.expired" || ev.type === "checkout.session.async_payment_failed") {
      await admin.rpc("shop_mark_expired", { p_session: s.id });
    }
  } catch (e) {
    console.error("webhook", ev.type, String(e));
    return new Response("retry later", { status: 500 });   // 返回 500，Stripe 会自动重试
  }
  return new Response(JSON.stringify({ received: true }), { headers: { "Content-Type": "application/json" } });
});
