-- ============================================================
--  升级 09：网店（自己的独立站，用 Stripe 收款）
--  用法：Supabase → SQL Editor → 粘贴整个文件 → Run（可以重复运行，不会覆盖你改过的价格和库存）
--
--  以后改价格 / 库存 / 运费：Supabase → Table Editor → shop_products / shop_pools / shop_shipping 直接改
--  看订单：Table Editor → shop_orders（或者 Stripe 后台）；发货用 supabase/tools/shop-admin.sql
-- ============================================================

-- 库存池：盲盒是同一批货，单盒和 6 只装都从这里扣
create table if not exists public.shop_pools (
  pool   text primary key,
  stock  int  not null default 0 check (stock >= 0),
  note   text
);

-- 商品
create table if not exists public.shop_products (
  id            text primary key,                         -- 网址和购物车里用的 id，例如 'blind-box'
  name          jsonb not null,                           -- {"fr": "...", "en": "...", "zh": "..."}
  description   jsonb,
  price_cents   int  not null check (price_cents > 0),    -- 加币「分」：19.99 → 1999
  compare_cents int,                                      -- 划线原价，不要就留空
  pool          text not null references public.shop_pools(pool),
  units         int  not null default 1 check (units > 0),-- 卖一件扣几只库存（6 只装 = 6）
  image         text,                                     -- 网站里的图片路径
  active        boolean not null default true,
  sort          int not null default 0,
  max_per_order int not null default 10
);

-- 运费
create table if not exists public.shop_shipping (
  id              text primary key,
  name            jsonb not null,
  amount_cents    int  not null default 0 check (amount_cents >= 0),
  free_over_cents int,                                    -- 商品满这个金额就免运费，不要就留空
  min_days        int,
  max_days        int,
  pickup          boolean not null default false,         -- 自取（不用填地址）
  active          boolean not null default true,
  sort            int not null default 0
);

-- 订单
create sequence if not exists public.shop_order_no start 1001;
create table if not exists public.shop_orders (
  id                uuid primary key default gen_random_uuid(),
  order_no          text unique not null default ('BDD-' || nextval('public.shop_order_no')),
  status            text not null default 'pending' check (status in ('pending', 'paid', 'shipped', 'picked_up', 'cancelled', 'refunded', 'expired')),
  user_id           uuid references auth.users(id) on delete set null,
  lang              text,
  items             jsonb not null,          -- [{id, name, qty, unit_cents, units}]
  subtotal_cents    int not null,
  shipping_id       text,
  shipping_cents    int not null default 0,
  tax_cents         int not null default 0,
  total_cents       int,
  currency          text not null default 'cad',
  stripe_session_id text unique,
  stripe_payment_intent text,
  email             text,
  name              text,
  phone             text,
  address           jsonb,
  note              text,                    -- 顾客的测试结果之类（小惊喜用）
  tracking          text,
  created_at        timestamptz not null default now(),
  paid_at           timestamptz,
  shipped_at        timestamptz
);
create index if not exists shop_orders_status_idx on public.shop_orders (status, created_at desc);
create index if not exists shop_orders_user_idx on public.shop_orders (user_id, created_at desc);

alter table public.shop_pools    enable row level security;
alter table public.shop_products enable row level security;
alter table public.shop_shipping enable row level security;
alter table public.shop_orders   enable row level security;
revoke all on public.shop_pools, public.shop_products, public.shop_shipping, public.shop_orders from anon, authenticated;
grant select, insert, update, delete on public.shop_pools, public.shop_products, public.shop_shipping, public.shop_orders to service_role;
grant usage, select on sequence public.shop_order_no to service_role;
-- 顾客只能通过下面的函数看商品、看自己的订单

-- ---------- 第一次的默认数据（已经有了就不动） ----------
insert into public.shop_pools (pool, stock, note) values ('S1', 997, 'Série 1 — 第一批盲盒') on conflict do nothing;
insert into public.shop_products (id, name, description, price_cents, compare_cents, pool, units, image, sort, max_per_order) values
  ('blind-box',
   '{"fr": "Boîte surprise Budoudou", "en": "Budoudou blind box", "zh": "布兜兜盲盒"}',
   '{"fr": "1 marionnette en peluche au hasard parmi 17, dont 3 secrètes.", "en": "1 random plush hand puppet out of 17, including 3 secrets.", "zh": "17 只里随机 1 只，其中 3 只是隐藏款。"}',
   1999, 2199, 'S1', 1, 'images/shop-blind-box.jpg', 1, 10),
  ('box-6',
   '{"fr": "Coffret de 6 boîtes surprises", "en": "Box of 6 blind boxes", "zh": "6 只装盲盒（整盒）"}',
   '{"fr": "6 boîtes dans leur présentoir. Des doublons sont possibles, mais tes chances de trouver une secrète augmentent.", "en": "6 boxes in their display case. Duplicates are possible, but your odds of a secret go up.", "zh": "6 盒装在展示盒里。不保证不重复，但抽到隐藏款的机会更大。"}',
   10999, 11994, 'S1', 6, 'images/shop-box-6.jpg', 2, 5)
on conflict do nothing;
insert into public.shop_shipping (id, name, amount_cents, free_over_cents, min_days, max_days, pickup, sort) values
  ('standard', '{"fr": "Livraison au Canada", "en": "Shipping in Canada", "zh": "寄到加拿大境内"}', 1200, 7500, 3, 8, false, 1),
  ('pickup',   '{"fr": "Cueillette à Montréal", "en": "Pickup in Montréal", "zh": "蒙特利尔自取"}',     0,    null, null, null, true, 2)
on conflict do nothing;

-- ---------- 网站读商品和运费（谁都能看） ----------
create or replace function public.shop_catalog()
returns json
language sql
stable
security definer
set search_path = public
as $$
  select json_build_object(
    'products', coalesce((
      select json_agg(json_build_object(
        'id', p.id, 'name', p.name, 'description', p.description, 'price_cents', p.price_cents,
        'compare_cents', p.compare_cents, 'units', p.units, 'image', p.image, 'max_per_order', p.max_per_order,
        'in_stock', coalesce(s.stock, 0) >= p.units,
        'low_stock', coalesce(s.stock, 0) < p.units * 10
      ) order by p.sort, p.id)
      from shop_products p left join shop_pools s on s.pool = p.pool
      where p.active), '[]'::json),
    'shipping', coalesce((
      select json_agg(json_build_object(
        'id', id, 'name', name, 'amount_cents', amount_cents, 'free_over_cents', free_over_cents,
        'min_days', min_days, 'max_days', max_days, 'pickup', pickup
      ) order by sort, id)
      from shop_shipping where active), '[]'::json)
  );
$$;
revoke all on function public.shop_catalog() from public;
grant execute on function public.shop_catalog() to anon, authenticated;

-- ---------- 顾客看自己的订单（登录了才有） ----------
create or replace function public.my_orders()
returns json
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(json_agg(json_build_object(
    'order_no', order_no, 'status', status, 'items', items, 'total_cents', total_cents,
    'shipping_id', shipping_id, 'tracking', tracking, 'created_at', created_at, 'paid_at', paid_at, 'shipped_at', shipped_at
  ) order by created_at desc), '[]'::json)
  from shop_orders
  where user_id = auth.uid() and status <> 'pending' and status <> 'expired';
$$;
revoke all on function public.my_orders() from public, anon;
grant execute on function public.my_orders() to authenticated;

-- ---------- 付款成功：标记订单 + 扣库存（只给 Stripe webhook 用，service_role） ----------
create or replace function public.shop_mark_paid(
  p_session text, p_payment_intent text, p_total int, p_tax int, p_shipping int,
  p_email text, p_name text, p_phone text, p_address jsonb
)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  o shop_orders;
  it jsonb;
  v_units int;
  v_pool text;
begin
  select * into o from shop_orders where stripe_session_id = p_session for update;
  if not found then return json_build_object('status', 'not_found'); end if;
  if o.status <> 'pending' and o.status <> 'expired' then
    return json_build_object('status', 'already', 'order_no', o.order_no);   -- Stripe 可能重复通知，只处理一次
  end if;
  for it in select * from jsonb_array_elements(o.items) loop
    select pool into v_pool from shop_products where id = it->>'id';
    v_units := coalesce((it->>'units')::int, 1) * coalesce((it->>'qty')::int, 1);
    if v_pool is not null then
      update shop_pools set stock = greatest(stock - v_units, 0) where pool = v_pool;
    end if;
  end loop;
  update shop_orders
     set status = 'paid', paid_at = now(), stripe_payment_intent = p_payment_intent,
         total_cents = p_total, tax_cents = coalesce(p_tax, 0), shipping_cents = coalesce(p_shipping, shipping_cents),
         email = p_email, name = p_name, phone = p_phone, address = p_address
   where id = o.id;
  return json_build_object('status', 'paid', 'order_no', o.order_no);
end;
$$;
revoke all on function public.shop_mark_paid(text, text, int, int, int, text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.shop_mark_paid(text, text, int, int, int, text, text, text, jsonb) to service_role;

-- 删账号时：订单留着（要记账、售后），但和账号脱钩（外键 on delete set null 已经处理）

-- ---------- 下单前：核对商品、价格、库存，算运费，建一张「待付款」订单（只给结账函数用，service_role） ----------
-- p_items: [{"id": "blind-box", "qty": 2}, ...]   价格一律以数据库为准，不信网页传来的价格
create or replace function public.shop_prepare_order(p_items jsonb, p_shipping text, p_lang text, p_user uuid, p_email text)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  it      jsonb;
  p       shop_products;
  sh      shop_shipping;
  v_qty   int;
  v_lang  text := case when p_lang in ('fr', 'en', 'zh') then p_lang else 'fr' end;
  v_lines jsonb := '[]'::jsonb;
  v_sub   int := 0;
  v_ship  int;
  v_need  jsonb := '{}'::jsonb;   -- 每个库存池要扣多少
  v_pool  text;
  v_order shop_orders;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 20 then
    return json_build_object('status', 'empty');
  end if;
  for it in select * from jsonb_array_elements(p_items) loop
    select * into p from shop_products where id = it->>'id' and active;
    if not found then return json_build_object('status', 'unknown_product', 'id', it->>'id'); end if;
    v_qty := case when (it->>'qty') ~ '^[0-9]{1,3}$' then (it->>'qty')::int else 0 end;
    if v_qty < 1 or v_qty > p.max_per_order then return json_build_object('status', 'bad_qty', 'id', p.id, 'max', p.max_per_order); end if;
    v_need := jsonb_set(v_need, array[p.pool], to_jsonb(coalesce((v_need->>p.pool)::int, 0) + p.units * v_qty));
    v_sub := v_sub + p.price_cents * v_qty;
    v_lines := v_lines || jsonb_build_object('id', p.id, 'qty', v_qty, 'unit_cents', p.price_cents, 'units', p.units,
      'name', coalesce(p.name->>v_lang, p.name->>'fr'), 'image', p.image);
  end loop;
  for v_pool in select jsonb_object_keys(v_need) loop
    if coalesce((select stock from shop_pools where pool = v_pool), 0) < (v_need->>v_pool)::int then
      return json_build_object('status', 'out_of_stock', 'pool', v_pool);
    end if;
  end loop;

  select * into sh from shop_shipping where id = p_shipping and active;
  if not found then return json_build_object('status', 'bad_shipping'); end if;
  v_ship := case when sh.free_over_cents is not null and v_sub >= sh.free_over_cents then 0 else sh.amount_cents end;

  insert into shop_orders (user_id, lang, items, subtotal_cents, shipping_id, shipping_cents, total_cents, email)
  values (p_user, v_lang, v_lines, v_sub, sh.id, v_ship, v_sub + v_ship, p_email)
  returning * into v_order;

  return json_build_object('status', 'ok', 'order_id', v_order.id, 'order_no', v_order.order_no, 'lang', v_lang,
    'lines', v_lines, 'subtotal_cents', v_sub,
    'shipping', json_build_object('id', sh.id, 'name', coalesce(sh.name->>v_lang, sh.name->>'fr'), 'amount_cents', v_ship,
                                  'min_days', sh.min_days, 'max_days', sh.max_days, 'pickup', sh.pickup));
end;
$$;
revoke all on function public.shop_prepare_order(jsonb, text, text, uuid, text) from public, anon, authenticated;
grant execute on function public.shop_prepare_order(jsonb, text, text, uuid, text) to service_role;

-- 结账页建好以后记下 Stripe 的 session id
create or replace function public.shop_attach_session(p_order uuid, p_session text)
returns void language sql security definer set search_path = public as $$
  update shop_orders set stripe_session_id = p_session where id = p_order and status = 'pending';
$$;
revoke all on function public.shop_attach_session(uuid, text) from public, anon, authenticated;
grant execute on function public.shop_attach_session(uuid, text) to service_role;

-- 结账页过期没付钱
create or replace function public.shop_mark_expired(p_session text)
returns void language sql security definer set search_path = public as $$
  update shop_orders set status = 'expired' where stripe_session_id = p_session and status = 'pending';
$$;
revoke all on function public.shop_mark_expired(text) from public, anon, authenticated;
grant execute on function public.shop_mark_expired(text) to service_role;

-- 顾客在结账页填的备注（测试结果）
create or replace function public.shop_set_note(p_session text, p_note text)
returns void language sql security definer set search_path = public as $$
  update shop_orders set note = left(p_note, 200) where stripe_session_id = p_session;
$$;
revoke all on function public.shop_set_note(text, text) from public, anon, authenticated;
grant execute on function public.shop_set_note(text, text) to service_role;

-- 付款完成后网站显示「订单号」用：只给 session id 对得上的人看最基本的信息
create or replace function public.shop_order_by_session(p_session text)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object('order_no', order_no, 'status', status, 'items', items, 'total_cents', total_cents, 'shipping_id', shipping_id)
  from shop_orders where stripe_session_id = p_session and p_session like 'cs_%';
$$;
revoke all on function public.shop_order_by_session(text) from public;
grant execute on function public.shop_order_by_session(text) to anon, authenticated;
