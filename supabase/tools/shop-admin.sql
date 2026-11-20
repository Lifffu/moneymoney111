-- ============================================================
--  网店后台常用操作（Supabase → SQL Editor，只选中要跑的那一段 → Run）
-- ============================================================

-- ① 待发货的订单（已付款、还没发）
select order_no, paid_at, name, email, phone, shipping_id,
       address->>'line1' as line1, address->>'line2' as line2, address->>'city' as city,
       address->>'state' as prov, address->>'postal_code' as postal,
       (select string_agg((i->>'qty') || ' × ' || (i->>'name'), ' + ') from jsonb_array_elements(items) i) as items,
       note
from public.shop_orders
where status = 'paid'
order by paid_at;

-- ② 标记已寄出（换成订单号和 Canada Post 追踪号）
update public.shop_orders set status = 'shipped', shipped_at = now(), tracking = 'TRACKING_NUMBER'
where order_no = 'BDD-1001' and status = 'paid';

-- ③ 自取的订单交给顾客了
update public.shop_orders set status = 'picked_up', shipped_at = now()
where order_no = 'BDD-1001' and status = 'paid';

-- ④ 在 Stripe 后台退款以后，这里也标记一下（库存不会自动加回去，需要的话手动改 shop_pools）
update public.shop_orders set status = 'refunded' where order_no = 'BDD-1001';

-- ⑤ 看库存 / 补货
select * from public.shop_pools;
update public.shop_pools set stock = stock + 100 where pool = 'S1';

-- ⑥ 改价格（单位是分：24.99 → 2499）
update public.shop_products set price_cents = 2499 where id = 'blind-box';

-- ⑦ 这个月卖了多少
select count(*) as orders, sum(total_cents) / 100.0 as revenue_cad
from public.shop_orders
where status in ('paid', 'shipped', 'picked_up') and paid_at >= date_trunc('month', now());

-- ⑧ 改商品说明（例：6 只装去掉「可能重复」那句）
update public.shop_products
   set description = '{"fr": "6 boîtes dans leur présentoir.", "en": "6 boxes in their display case.", "zh": "6 盒装在展示盒里。"}'
 where id = 'box-6';

-- ⑨ 测试清零（⚠ 只在测试阶段用！开卖以后千万别跑，会删掉真实订单）
update public.shop_pools set stock = 997 where pool = 'S1';
delete from public.shop_orders;
alter sequence public.shop_order_no restart with 1001;
select (select stock from public.shop_pools where pool = 'S1') as stock,
       (select count(*) from public.shop_orders) as orders;
