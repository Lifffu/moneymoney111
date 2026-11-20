// 网店结账：核对购物车 → 建「待付款」订单 → 生成 Stripe 结账页 → 把网址还给网站
// 部署：Supabase → Edge Functions → 新建函数，名字一定要叫 shop-checkout，把这个文件整个粘进去
// 需要的 Secrets：STRIPE_SECRET_KEY（sk_live_... 或测试用 sk_test_...）
// 可选：SITE_URL（默认 https://budoudou.ca/）、STRIPE_AUTOMATIC_TAX=1（注册了 GST/QST 以后让 Stripe 自动算税）
import { createClient } from "npm:@supabase/supabase-js@2";

const SITE = (Deno.env.get("SITE_URL") || "https://budoudou.ca/").replace(/\/?$/, "/");
const STRIPE_API = Deno.env.get("STRIPE_API_BASE") || "https://api.stripe.com";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-api-version, x-region",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

const STRIPE_LOCALE: Record<string, string> = { fr: "fr-CA", en: "en", zh: "zh" };
const NOTE_LABEL: Record<string, string> = {
  fr: "Ton résultat au test (facultatif)",
  en: "Your quiz result (optional)",
  zh: "你测出来是哪只（可不填）",
};

// 把嵌套对象拍平成 Stripe 要的 form 格式：line_items[0][price_data][currency]=cad
function form(obj: Record<string, unknown>, prefix = "", out = new URLSearchParams()) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (typeof v === "object") form(v as Record<string, unknown>, key, out);
    else out.append(key, String(v));
  }
  return out;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: { ...CORS, "Access-Control-Allow-Headers": req.headers.get("Access-Control-Request-Headers") || CORS["Access-Control-Allow-Headers"] } });
  }
  if (req.method !== "POST") return json({ status: "bad_method" }, 405);
  const key = Deno.env.get("STRIPE_SECRET_KEY");
  if (!key) return json({ status: "off" });

  let body: { items?: unknown; shipping?: string; lang?: string };
  try { body = await req.json(); } catch { return json({ status: "bad_request" }, 400); }

  // 登录了就把订单记到账号下（「我的订单」能看到）；没登录也能买
  let uid: string | null = null, email: string | null = null;
  const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (jwt && jwt.split(".").length === 3) {
    const { data } = await admin.auth.getUser(jwt);
    if (data?.user) { uid = data.user.id; email = data.user.email ?? null; }
  }

  const { data: prep, error } = await admin.rpc("shop_prepare_order", {
    p_items: body.items, p_shipping: body.shipping || "standard", p_lang: body.lang || "fr", p_user: uid, p_email: email,
  });
  if (error) return json({ status: "error", detail: error.message }, 500);
  if (!prep || prep.status !== "ok") return json(prep || { status: "error" }, 400);

  const lang = prep.lang as string;
  const ship = prep.shipping;
  const estimate = ship.min_days && ship.max_days
    ? { minimum: { unit: "business_day", value: ship.min_days }, maximum: { unit: "business_day", value: ship.max_days } }
    : undefined;
  const params: Record<string, unknown> = {
    mode: "payment",
    locale: STRIPE_LOCALE[lang] || "auto",
    client_reference_id: prep.order_id,
    customer_email: email || undefined,
    success_url: `${SITE}?paid={CHECKOUT_SESSION_ID}#shop`,
    cancel_url: `${SITE}#shop`,
    expires_at: Math.floor(Date.now() / 1000) + 60 * 60,           // 结账页 1 小时内有效
    phone_number_collection: { enabled: true },
    billing_address_collection: "auto",
    metadata: { order_id: prep.order_id, order_no: prep.order_no },
    payment_intent_data: { description: `Budoudou ${prep.order_no}`, metadata: { order_no: prep.order_no } },
    line_items: Object.fromEntries((prep.lines as Array<{ name: string; qty: number; unit_cents: number; image?: string }>).map((l, i) => [i, {
      quantity: l.qty,
      price_data: {
        currency: "cad",
        unit_amount: l.unit_cents,
        product_data: { name: l.name, images: l.image ? { 0: SITE + l.image } : undefined },
      },
    }])),
    shipping_options: { 0: { shipping_rate_data: {
      type: "fixed_amount",
      display_name: ship.name,
      fixed_amount: { amount: ship.amount_cents, currency: "cad" },
      delivery_estimate: estimate,
    } } },
    custom_fields: { 0: { key: "quiz", type: "text", optional: true, label: { type: "custom", custom: NOTE_LABEL[lang] || NOTE_LABEL.fr }, text: { maximum_length: 80 } } },
  };
  if (!ship.pickup) params.shipping_address_collection = { allowed_countries: { 0: "CA" } };
  if (Deno.env.get("STRIPE_AUTOMATIC_TAX") === "1") params.automatic_tax = { enabled: true };

  const r = await fetch(`${STRIPE_API}/v1/checkout/sessions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/x-www-form-urlencoded", "Idempotency-Key": prep.order_id },
    body: form(params),
  });
  const s = await r.json().catch(() => null);
  if (!r.ok || !s?.url) {
    console.error("stripe", r.status, JSON.stringify(s));
    return json({ status: "stripe_error", detail: s?.error?.message || `HTTP ${r.status}` }, 502);
  }
  await admin.rpc("shop_attach_session", { p_order: prep.order_id, p_session: s.id });
  return json({ status: "ok", url: s.url, order_no: prep.order_no });
});
