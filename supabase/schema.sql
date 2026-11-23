-- ============================================================
--  布兜兜 NFC 卡片激活 · Supabase 数据库
--  用法：Supabase 后台 → SQL Editor → 粘贴整个文件 → Run（只需运行一次）
-- ============================================================

-- 每张 NFC 卡一行。code 写进卡里的网址：https://你的域名/?c=CODE
create table if not exists public.cards (
  code          text primary key,              -- 随机码，例如 7KQ2-M9XA-3TRD
  doll_id       text not null,                 -- 盒子里是哪只：dog / fox / secret_big ...
  batch         text,                          -- 批次，例如 B1
  serial        int,                           -- 卡片序号（印在卡上，方便装盒对应）
  activated_by  uuid references auth.users(id) on delete set null,
  activated_at  timestamptz,                   -- 激活时间；不为空 = 已经用过，永远不能再激活
  created_at    timestamptz not null default now()
);

alter table public.cards enable row level security;

-- 明确授权（项目创建时取消了 "Automatically expose new tables"，所以要手动写）：
-- 登录用户只能 select，且受下面的 RLS 规则限制（只能看到自己激活的卡）；匿名访客对这张表没有任何权限
grant usage on schema public to anon, authenticated;
revoke all on public.cards from anon, authenticated;
grant select on public.cards to authenticated;

-- 用户只能看到自己激活过的卡（也就是自己的收藏）
drop policy if exists "read own cards" on public.cards;
create policy "read own cards" on public.cards
  for select to authenticated
  using (activated_by = auth.uid());
-- 不建 insert / update / delete 策略：普通用户无法改卡，只能通过下面的函数激活

-- 激活卡片：原子操作，同一张卡并发激活也只会成功一次
create or replace function public.activate_card(p_code text)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid   uuid := auth.uid();
  v_code  text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  v_doll  text;
  v_owner uuid;
  v_at    timestamptz;
begin
  if v_uid is null then
    return json_build_object('status', 'not_signed_in');
  end if;

  update cards
     set activated_by = v_uid, activated_at = now()
   where code = v_code and activated_at is null
  returning doll_id into v_doll;

  if found then
    return json_build_object('status', 'ok', 'doll', v_doll);
  end if;

  select doll_id, activated_by, activated_at into v_doll, v_owner, v_at
    from cards where code = v_code;

  if not found then
    return json_build_object('status', 'invalid');
  end if;
  if v_owner = v_uid then
    return json_build_object('status', 'already_mine', 'doll', v_doll);
  end if;
  return json_build_object('status', 'already_used');
end;
$$;

revoke all on function public.activate_card(text) from public, anon;
grant execute on function public.activate_card(text) to authenticated;

-- 隐藏款被解锁了多少次（首页显示「已有 N 位幸运儿」，不暴露其它信息）
create or replace function public.hidden_stats()
returns table (doll_id text, unlocked bigint)
language sql
security definer
set search_path = public
as $$
  select c.doll_id, count(*)::bigint
    from cards c
   where c.activated_at is not null and c.doll_id like 'secret%'
   group by c.doll_id;
$$;

revoke all on function public.hidden_stats() from public;
grant execute on function public.hidden_stats() to anon, authenticated;

-- ============================================================
--  「这个结果像你吗？」反馈
--  任何访客都能提交，但谁都不能通过网站读取；店主在 Supabase 后台查看：
--    select doll_id, count(*) as votes, round(100.0 * avg(accurate::int)) as pct_yes
--      from quiz_feedback group by 1 order by pct_yes;
-- ============================================================
create table if not exists public.quiz_feedback (
  id          bigint generated always as identity primary key,
  doll_id     text not null check (char_length(doll_id) <= 40),
  accurate    boolean not null,
  lang        text check (lang in ('zh', 'en', 'fr')),
  scores      jsonb check (scores is null or pg_column_size(scores) < 400),  -- 四个维度的得分
  created_at  timestamptz not null default now()
);

alter table public.quiz_feedback enable row level security;

drop policy if exists "anyone can send feedback" on public.quiz_feedback;
create policy "anyone can send feedback" on public.quiz_feedback
  for insert to anon, authenticated
  with check (true);
-- 没有 select 策略：网站上的人看不到任何反馈

revoke all on public.quiz_feedback from anon, authenticated;
grant insert on public.quiz_feedback to anon, authenticated;

-- ============================================================
--  「碰一碰」：查询卡片状态（不需要登录）
--  - 没激活的卡：只返回 new，不透露里面是哪只（保持神秘）
--  - 已激活的卡：返回是哪只，网站据此播放展示动画
--  - mine：当前登录的人是不是这张卡的主人
-- ============================================================
create or replace function public.card_status(p_code text)
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_code  text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  v_doll  text;
  v_owner uuid;
  v_at    timestamptz;
begin
  select doll_id, activated_by, activated_at into v_doll, v_owner, v_at
    from cards where code = v_code;
  if not found then
    return json_build_object('status', 'invalid');
  end if;
  if v_at is null then
    return json_build_object('status', 'new');
  end if;
  return json_build_object(
    'status', 'activated',
    'doll', v_doll,
    'mine', (auth.uid() is not null and v_owner = auth.uid())
  );
end;
$$;

revoke all on function public.card_status(text) from public;
grant execute on function public.card_status(text) to anon, authenticated;

-- ============================================================
--  隐藏款专属：编号、取名字（= upgrade-02-secret-extras.sql）
-- ============================================================
-- 主人给隐藏款取的名字、它怎么称呼主人（只有隐藏款能取）
alter table public.cards add column if not exists pet_name   text check (pet_name   is null or char_length(pet_name)   <= 20);
alter table public.cards add column if not exists owner_name text check (owner_name is null or char_length(owner_name) <= 20);

-- 隐藏款是全世界第几只被激活的：同一款按激活时间排序
create or replace function public.secret_rank(p_doll text, p_at timestamptz, p_code text)
returns json
language sql
stable
security definer
set search_path = public
as $$
  select json_build_object(
    'no', (select count(*) from cards c
            where c.doll_id = p_doll and c.activated_at is not null
              and (c.activated_at < p_at or (c.activated_at = p_at and c.code <= p_code))),
    'of', (select count(*) from cards c where c.doll_id = p_doll)
  );
$$;
revoke all on function public.secret_rank(text, timestamptz, text) from public, anon, authenticated;

-- 激活：隐藏款额外返回编号
create or replace function public.activate_card(p_code text)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid   uuid := auth.uid();
  v_code  text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  v_doll  text;
  v_owner uuid;
  v_at    timestamptz;
  v_rank  json;
begin
  if v_uid is null then
    return json_build_object('status', 'not_signed_in');
  end if;

  update cards
     set activated_by = v_uid, activated_at = now()
   where code = v_code and activated_at is null
  returning doll_id, activated_at into v_doll, v_at;

  if found then
    if v_doll like 'secret%' then
      v_rank := secret_rank(v_doll, v_at, v_code);
      return json_build_object('status', 'ok', 'doll', v_doll, 'no', v_rank->'no', 'of', v_rank->'of');
    end if;
    return json_build_object('status', 'ok', 'doll', v_doll);
  end if;

  select doll_id, activated_by, activated_at into v_doll, v_owner, v_at
    from cards where code = v_code;

  if not found then
    return json_build_object('status', 'invalid');
  end if;
  if v_owner = v_uid then
    if v_doll like 'secret%' then
      v_rank := secret_rank(v_doll, v_at, v_code);
      return json_build_object('status', 'already_mine', 'doll', v_doll, 'no', v_rank->'no', 'of', v_rank->'of');
    end if;
    return json_build_object('status', 'already_mine', 'doll', v_doll);
  end if;
  return json_build_object('status', 'already_used');
end;
$$;
revoke all on function public.activate_card(text) from public, anon;
grant execute on function public.activate_card(text) to authenticated;

-- 碰一碰：隐藏款额外返回 编号 / 总数 / 激活日期 / 它的名字；
-- 它怎么称呼主人（owner_name）只返回给主人自己，朋友看不到
create or replace function public.card_status(p_code text)
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_code  text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  v_doll  text;
  v_owner uuid;
  v_at    timestamptz;
  v_pet   text;
  v_me    text;
  v_mine  boolean;
  v_rank  json;
begin
  select doll_id, activated_by, activated_at, pet_name, owner_name
    into v_doll, v_owner, v_at, v_pet, v_me
    from cards where code = v_code;
  if not found then
    return json_build_object('status', 'invalid');
  end if;
  if v_at is null then
    return json_build_object('status', 'new');
  end if;
  v_mine := auth.uid() is not null and v_owner = auth.uid();
  if v_doll like 'secret%' then
    v_rank := secret_rank(v_doll, v_at, v_code);
    return json_build_object(
      'status', 'activated', 'doll', v_doll, 'mine', v_mine,
      'no', v_rank->'no', 'of', v_rank->'of', 'since', v_at,
      'pet', v_pet, 'me', case when v_mine then v_me end
    );
  end if;
  return json_build_object('status', 'activated', 'doll', v_doll, 'mine', v_mine);
end;
$$;
revoke all on function public.card_status(text) from public;
grant execute on function public.card_status(text) to anon, authenticated;

-- 主人给隐藏款取名字（普通款、别人的卡都改不了）
create or replace function public.name_card(p_code text, p_pet text, p_me text)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  v_pet  text := nullif(left(btrim(regexp_replace(coalesce(p_pet, ''), '[[:cntrl:]<>]', '', 'g')), 20), '');
  v_me   text := nullif(left(btrim(regexp_replace(coalesce(p_me,  ''), '[[:cntrl:]<>]', '', 'g')), 20), '');
begin
  if auth.uid() is null then
    return json_build_object('status', 'not_signed_in');
  end if;
  update cards set pet_name = v_pet, owner_name = v_me
   where code = v_code and activated_by = auth.uid() and doll_id like 'secret%';
  if found then
    return json_build_object('status', 'ok', 'pet', v_pet, 'me', v_me);
  end if;
  return json_build_object('status', 'denied');
end;
$$;
revoke all on function public.name_card(text, text, text) from public, anon;
grant execute on function public.name_card(text, text, text) to authenticated;

-- ============================================================
--  合成 / 粉碎 / 积分 / 养成（= upgrade-03-game.sql）
-- ============================================================
-- ---------- 卡片：星级、状态、亲密度、背景 ----------
alter table public.cards add column if not exists stars       int  not null default 1 check (stars between 1 and 3);
alter table public.cards add column if not exists state       text not null default 'active' check (state in ('active', 'merged', 'shredded'));
alter table public.cards add column if not exists merged_into text references public.cards(code);
alter table public.cards add column if not exists love        int  not null default 0 check (love >= 0);
alter table public.cards add column if not exists bg          text;
alter table public.cards add column if not exists last_fed    date;

-- ---------- 钱包、背景收藏、积分流水、优惠券、商店 ----------
create table if not exists public.wallets (
  user_id            uuid primary key references auth.users(id) on delete cascade,
  points             int  not null default 0 check (points >= 0),
  last_checkin       date,
  last_coupon_month  text,
  created_at         timestamptz not null default now()
);
create table if not exists public.owned_bgs (
  user_id  uuid not null references auth.users(id) on delete cascade,
  item     text not null,
  bought_at timestamptz not null default now(),
  primary key (user_id, item)
);
create table if not exists public.point_log (
  id        bigint generated always as identity primary key,
  user_id   uuid not null references auth.users(id) on delete cascade,
  delta     int  not null,
  reason    text not null,              -- activate / checkin / shred / item / bg / coupon
  ref       text,                       -- 卡号 / 商品 / 优惠券码
  created_at timestamptz not null default now()
);
create table if not exists public.coupons (
  code        text primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  amount      numeric(6,2) not null,
  points      int not null,
  created_at  timestamptz not null default now(),
  redeemed_at timestamptz                -- 店主核销时在后台填上
);
create table if not exists public.shop_items (
  id     text primary key,
  kind   text not null check (kind in ('food', 'toy', 'bg')),
  price  int  not null check (price > 0),
  love   int  not null default 0,
  sort   int  not null default 0,
  active boolean not null default true
);
insert into public.shop_items (id, kind, price, love, sort) values
  ('cookie',    'food', 10,  3, 10),
  ('milk',      'food', 20,  7, 20),
  ('cake',      'food', 50, 20, 30),
  ('yarn',      'toy',  30, 10, 40),
  ('bubbles',   'toy',  30, 10, 50),
  ('kite',      'toy',  60, 22, 60),
  ('bg_meadow', 'bg',  150,  0, 70),
  ('bg_stars',  'bg',  200,  0, 80),
  ('bg_beach',  'bg',  200,  0, 90),
  ('bg_sakura', 'bg',  250,  0, 100),
  ('bg_snow',   'bg',  250,  0, 110)
on conflict (id) do update set kind = excluded.kind, price = excluded.price, love = excluded.love, sort = excluded.sort;

alter table public.wallets    enable row level security;
alter table public.owned_bgs  enable row level security;
alter table public.point_log  enable row level security;
alter table public.coupons    enable row level security;
alter table public.shop_items enable row level security;

revoke all on public.wallets, public.owned_bgs, public.point_log, public.coupons, public.shop_items from anon, authenticated;
grant select on public.wallets, public.owned_bgs, public.point_log, public.coupons to authenticated;
grant select on public.shop_items to anon, authenticated;

drop policy if exists "own wallet" on public.wallets;
create policy "own wallet" on public.wallets for select to authenticated using (user_id = auth.uid());
drop policy if exists "own bgs" on public.owned_bgs;
create policy "own bgs" on public.owned_bgs for select to authenticated using (user_id = auth.uid());
drop policy if exists "own log" on public.point_log;
create policy "own log" on public.point_log for select to authenticated using (user_id = auth.uid());
drop policy if exists "own coupons" on public.coupons;
create policy "own coupons" on public.coupons for select to authenticated using (user_id = auth.uid());
drop policy if exists "shop is public" on public.shop_items;
create policy "shop is public" on public.shop_items for select to anon, authenticated using (active);

-- ---------- 内部小工具（网站不能直接调用） ----------
create or replace function public.game_today() returns date language sql stable as $$
  select (now() at time zone 'America/Toronto')::date;
$$;

create or replace function public.add_points(p_uid uuid, p_delta int, p_reason text, p_ref text)
returns int language plpgsql security definer set search_path = public as $$
declare v_points int;
begin
  insert into wallets (user_id) values (p_uid) on conflict do nothing;
  update wallets set points = points + p_delta
   where user_id = p_uid and points + p_delta >= 0
  returning points into v_points;
  if not found then return null; end if;          -- 积分不够
  insert into point_log (user_id, delta, reason, ref) values (p_uid, p_delta, p_reason, p_ref);
  return v_points;
end;
$$;
revoke all on function public.add_points(uuid, int, text, text) from public, anon, authenticated;

create or replace function public.norm_code(p text) returns text language sql immutable as $$
  select upper(regexp_replace(coalesce(p, ''), '[^A-Za-z0-9]', '', 'g'));
$$;

-- ---------- 激活：在 upgrade-02 的基础上，新激活 +20 积分 ----------
create or replace function public.activate_card(p_code text)
returns json language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_code text := norm_code(p_code);
  v_doll text; v_owner uuid; v_at timestamptz; v_rank json; v_pts int;
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  update cards set activated_by = v_uid, activated_at = now()
   where code = v_code and activated_at is null
  returning doll_id, activated_at into v_doll, v_at;
  if found then
    v_pts := add_points(v_uid, 20, 'activate', v_code);
    if v_doll like 'secret%' then
      v_rank := secret_rank(v_doll, v_at, v_code);
      return json_build_object('status', 'ok', 'doll', v_doll, 'no', v_rank->'no', 'of', v_rank->'of', 'bonus', 20, 'points', v_pts);
    end if;
    return json_build_object('status', 'ok', 'doll', v_doll, 'bonus', 20, 'points', v_pts);
  end if;
  select doll_id, activated_by, activated_at into v_doll, v_owner, v_at from cards where code = v_code;
  if not found then return json_build_object('status', 'invalid'); end if;
  if v_owner = v_uid then
    if v_doll like 'secret%' then
      v_rank := secret_rank(v_doll, v_at, v_code);
      return json_build_object('status', 'already_mine', 'doll', v_doll, 'no', v_rank->'no', 'of', v_rank->'of');
    end if;
    return json_build_object('status', 'already_mine', 'doll', v_doll);
  end if;
  return json_build_object('status', 'already_used');
end;
$$;
revoke all on function public.activate_card(text) from public, anon;
grant execute on function public.activate_card(text) to authenticated;

-- ---------- 碰一碰：合成过的卡跟着走到最后那只；粉碎过的卡说再见 ----------
create or replace function public.card_status(p_code text)
returns json language plpgsql stable security definer set search_path = public as $$
declare
  v_code text := norm_code(p_code);
  c cards%rowtype; f cards%rowtype;
  v_mine boolean; v_rank json; hops int := 0;
begin
  select * into c from cards where code = v_code;
  if not found then return json_build_object('status', 'invalid'); end if;
  if c.activated_at is null then return json_build_object('status', 'new'); end if;
  f := c;
  while f.state = 'merged' and f.merged_into is not null and hops < 6 loop
    select * into f from cards where code = f.merged_into;
    hops := hops + 1;
  end loop;
  v_mine := auth.uid() is not null and c.activated_by = auth.uid();
  if f.doll_id like 'secret%' then v_rank := secret_rank(f.doll_id, f.activated_at, f.code); end if;
  return json_build_object(
    'status', 'activated', 'doll', f.doll_id, 'mine', v_mine,
    'card_state', c.state, 'final_code', case when v_mine then f.code end,
    'stars', f.stars, 'love', f.love, 'bg', f.bg, 'fed_today', f.last_fed = game_today(),
    'no', v_rank->'no', 'of', v_rank->'of',
    -- 「记得你、取名字」：隐藏款一开始就有，普通款 2 星解锁
    'since', case when f.doll_id like 'secret%' or f.stars >= 2 then f.activated_at end,
    'pet', case when f.doll_id like 'secret%' or f.stars >= 2 then f.pet_name end,
    'me', case when v_mine and (f.doll_id like 'secret%' or f.stars >= 2) then f.owner_name end
  );
end;
$$;
revoke all on function public.card_status(text) from public;
grant execute on function public.card_status(text) to anon, authenticated;

-- ---------- 钱包状态 ----------
create or replace function public.game_state()
returns json language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); w wallets%rowtype;
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  insert into wallets (user_id) values (v_uid) on conflict do nothing;
  select * into w from wallets where user_id = v_uid;
  return json_build_object(
    'status', 'ok', 'points', w.points,
    'can_checkin', w.last_checkin is distinct from game_today(),
    'coupon_ok', w.last_coupon_month is distinct from to_char(game_today(), 'YYYY-MM'),
    'bgs', coalesce((select json_agg(item) from owned_bgs where user_id = v_uid), '[]'::json)
  );
end;
$$;
revoke all on function public.game_state() from public, anon;
grant execute on function public.game_state() to authenticated;

create or replace function public.daily_checkin()
returns json language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_pts int;
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  insert into wallets (user_id) values (v_uid) on conflict do nothing;
  update wallets set last_checkin = game_today()
   where user_id = v_uid and last_checkin is distinct from game_today();
  if not found then return json_build_object('status', 'already'); end if;
  v_pts := add_points(v_uid, 5, 'checkin', null);
  return json_build_object('status', 'ok', 'gained', 5, 'points', v_pts);
end;
$$;
revoke all on function public.daily_checkin() from public, anon;
grant execute on function public.daily_checkin() to authenticated;

-- ---------- 合成：同一款、同星级 3 只 → 高一星 ----------
create or replace function public.merge_cards(p_codes text[])
returns json language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_codes text[];
  v_n int; v_dolls int; v_stars int; v_min int;
  s cards%rowtype;
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  select array_agg(distinct norm_code(x)) into v_codes from unnest(p_codes) x;
  if coalesce(array_length(v_codes, 1), 0) <> 3 then return json_build_object('status', 'need_three'); end if;
  perform 1 from cards where code = any(v_codes) for update;
  select count(*), count(distinct doll_id), max(stars), min(stars) into v_n, v_dolls, v_stars, v_min
    from cards where code = any(v_codes) and activated_by = v_uid and state = 'active';
  if v_n <> 3 then return json_build_object('status', 'not_yours'); end if;
  if v_dolls <> 1 then return json_build_object('status', 'different_dolls'); end if;
  if v_stars <> v_min then return json_build_object('status', 'different_stars'); end if;
  if v_stars >= 3 then return json_build_object('status', 'max_stars'); end if;
  -- 留下最早激活的那张，另外两张并进来
  select * into s from cards where code = any(v_codes) order by activated_at, code limit 1;
  update cards set
      stars = s.stars + 1,
      love = (select sum(love) from cards where code = any(v_codes)),
      bg = coalesce(s.bg, (select bg from cards where code = any(v_codes) and bg is not null limit 1)),
      pet_name = coalesce(s.pet_name, (select pet_name from cards where code = any(v_codes) and pet_name is not null limit 1)),
      owner_name = coalesce(s.owner_name, (select owner_name from cards where code = any(v_codes) and owner_name is not null limit 1))
   where code = s.code;
  update cards set state = 'merged', merged_into = s.code
   where code = any(v_codes) and code <> s.code;
  return json_build_object('status', 'ok', 'code', s.code, 'doll', s.doll_id, 'stars', s.stars + 1);
end;
$$;
revoke all on function public.merge_cards(text[]) from public, anon;
grant execute on function public.merge_cards(text[]) to authenticated;

-- ---------- 粉碎：只限普通款，换积分 ----------
create or replace function public.shred_card(p_code text)
returns json language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_code text := norm_code(p_code); c cards%rowtype; v_gain int; v_pts int;
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  select * into c from cards where code = v_code and activated_by = v_uid and state = 'active' for update;
  if not found then return json_build_object('status', 'not_yours'); end if;
  if c.doll_id like 'secret%' then return json_build_object('status', 'secret'); end if;
  v_gain := case c.stars when 1 then 50 when 2 then 180 else 600 end;
  update cards set state = 'shredded' where code = v_code;
  v_pts := add_points(v_uid, v_gain, 'shred', v_code);
  return json_build_object('status', 'ok', 'gained', v_gain, 'points', v_pts);
end;
$$;
revoke all on function public.shred_card(text) from public, anon;
grant execute on function public.shred_card(text) to authenticated;

-- ---------- 喂食 / 陪玩：扣积分，加亲密度 ----------
create or replace function public.give_item(p_code text, p_item text)
returns json language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_code text := norm_code(p_code); i shop_items%rowtype; v_pts int; v_love int;
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  select * into i from shop_items where id = p_item and active and kind in ('food', 'toy');
  if not found then return json_build_object('status', 'no_item'); end if;
  perform 1 from cards where code = v_code and activated_by = v_uid and state = 'active' for update;
  if not found then return json_build_object('status', 'not_yours'); end if;
  v_pts := add_points(v_uid, -i.price, 'item', i.id || ':' || v_code);
  if v_pts is null then return json_build_object('status', 'not_enough'); end if;
  update cards set love = love + i.love, last_fed = case when i.kind = 'food' then game_today() else last_fed end
   where code = v_code returning love into v_love;
  return json_build_object('status', 'ok', 'love', v_love, 'points', v_pts, 'gained_love', i.love);
end;
$$;
revoke all on function public.give_item(text, text) from public, anon;
grant execute on function public.give_item(text, text) to authenticated;

-- ---------- 背景：买一次，可以给任何一只换上 ----------
create or replace function public.buy_bg(p_item text)
returns json language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); i shop_items%rowtype; v_pts int;
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  select * into i from shop_items where id = p_item and active and kind = 'bg';
  if not found then return json_build_object('status', 'no_item'); end if;
  if exists (select 1 from owned_bgs where user_id = v_uid and item = i.id) then return json_build_object('status', 'owned'); end if;
  v_pts := add_points(v_uid, -i.price, 'bg', i.id);
  if v_pts is null then return json_build_object('status', 'not_enough'); end if;
  insert into owned_bgs (user_id, item) values (v_uid, i.id);
  return json_build_object('status', 'ok', 'points', v_pts);
end;
$$;
revoke all on function public.buy_bg(text) from public, anon;
grant execute on function public.buy_bg(text) to authenticated;

create or replace function public.set_bg(p_code text, p_item text)
returns json language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  if p_item is not null and not exists (select 1 from owned_bgs where user_id = v_uid and item = p_item) then
    return json_build_object('status', 'not_owned');
  end if;
  update cards set bg = p_item where code = norm_code(p_code) and activated_by = v_uid and state = 'active';
  if not found then return json_build_object('status', 'not_yours'); end if;
  return json_build_object('status', 'ok', 'bg', p_item);
end;
$$;
revoke all on function public.set_bg(text, text) from public, anon;
grant execute on function public.set_bg(text, text) to authenticated;

-- ---------- 优惠券：600 积分换 3 加元，每月 1 张 ----------
create or replace function public.redeem_coupon()
returns json language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid(); v_month text := to_char(game_today(), 'YYYY-MM');
  v_cost int := 600; v_amount numeric := 3.00; v_code text; v_pts int;
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  insert into wallets (user_id) values (v_uid) on conflict do nothing;
  update wallets set last_coupon_month = v_month
   where user_id = v_uid and last_coupon_month is distinct from v_month and points >= v_cost;
  if not found then
    if exists (select 1 from wallets where user_id = v_uid and last_coupon_month = v_month) then
      return json_build_object('status', 'monthly_limit');
    end if;
    return json_build_object('status', 'not_enough');
  end if;
  v_code := 'BDD-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 4)) || '-' ||
                      upper(substr(md5(random()::text || v_uid::text), 1, 4));
  v_pts := add_points(v_uid, -v_cost, 'coupon', v_code);
  insert into coupons (code, user_id, amount, points) values (v_code, v_uid, v_amount, v_cost);
  return json_build_object('status', 'ok', 'code', v_code, 'amount', v_amount, 'points', v_pts);
end;
$$;
revoke all on function public.redeem_coupon() from public, anon;
grant execute on function public.redeem_coupon() to authenticated;

-- ---------- 取名字：隐藏款，或者 2 星以上的普通款 ----------
create or replace function public.name_card(p_code text, p_pet text, p_me text)
returns json language plpgsql security definer set search_path = public as $$
declare
  v_code text := norm_code(p_code);
  v_pet text := nullif(left(btrim(regexp_replace(coalesce(p_pet, ''), '[[:cntrl:]<>]', '', 'g')), 20), '');
  v_me  text := nullif(left(btrim(regexp_replace(coalesce(p_me,  ''), '[[:cntrl:]<>]', '', 'g')), 20), '');
begin
  if auth.uid() is null then return json_build_object('status', 'not_signed_in'); end if;
  update cards set pet_name = v_pet, owner_name = v_me
   where code = v_code and activated_by = auth.uid() and state = 'active'
     and (doll_id like 'secret%' or stars >= 2);
  if found then return json_build_object('status', 'ok', 'pet', v_pet, 'me', v_me); end if;
  return json_build_object('status', 'denied');
end;
$$;
revoke all on function public.name_card(text, text, text) from public, anon;
grant execute on function public.name_card(text, text, text) to authenticated;

-- ---------- 名人堂：3 星隐藏款（首页公开展示，只露出款式、编号和它的名字） ----------
create or replace function public.hall_of_fame()
returns table (doll_id text, stars int, pet_name text, no int)
language sql stable security definer set search_path = public as $$
  select c.doll_id, c.stars, c.pet_name, (secret_rank(c.doll_id, c.activated_at, c.code)->>'no')::int
    from cards c
   where c.state = 'active' and c.doll_id like 'secret%' and c.stars >= 3
   order by c.activated_at
   limit 30;
$$;
revoke all on function public.hall_of_fame() from public;
grant execute on function public.hall_of_fame() to anon, authenticated;

-- ============================================================
--  乐园（= upgrade-04-playground.sql）
-- ============================================================
alter table public.cards add column if not exists play_day   date;
alter table public.cards add column if not exists play_count int not null default 0;

update public.shop_items set price = 80,  love = 0 where id = 'yarn';
update public.shop_items set price = 80,  love = 0 where id = 'bubbles';
update public.shop_items set price = 150, love = 0 where id = 'kite';

-- 喂食：只剩吃的（玩具不再一次性消耗）
create or replace function public.give_item(p_code text, p_item text)
returns json language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_code text := norm_code(p_code); i shop_items%rowtype; v_pts int; v_love int;
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  select * into i from shop_items where id = p_item and active and kind = 'food';
  if not found then return json_build_object('status', 'no_item'); end if;
  perform 1 from cards where code = v_code and activated_by = v_uid and state = 'active' for update;
  if not found then return json_build_object('status', 'not_yours'); end if;
  v_pts := add_points(v_uid, -i.price, 'item', i.id || ':' || v_code);
  if v_pts is null then return json_build_object('status', 'not_enough'); end if;
  update cards set love = love + i.love, last_fed = game_today()
   where code = v_code returning love into v_love;
  return json_build_object('status', 'ok', 'love', v_love, 'points', v_pts, 'gained_love', i.love);
end;
$$;
revoke all on function public.give_item(text, text) from public, anon;
grant execute on function public.give_item(text, text) to authenticated;

-- 买东西：背景和玩具都是买一次永久拥有（沿用 buy_bg 这个名字，网站不用改调用）
create or replace function public.buy_bg(p_item text)
returns json language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); i shop_items%rowtype; v_pts int;
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  select * into i from shop_items where id = p_item and active and kind in ('bg', 'toy');
  if not found then return json_build_object('status', 'no_item'); end if;
  if exists (select 1 from owned_bgs where user_id = v_uid and item = i.id) then return json_build_object('status', 'owned'); end if;
  v_pts := add_points(v_uid, -i.price, i.kind, i.id);
  if v_pts is null then return json_build_object('status', 'not_enough'); end if;
  insert into owned_bgs (user_id, item) values (v_uid, i.id);
  return json_build_object('status', 'ok', 'points', v_pts);
end;
$$;
revoke all on function public.buy_bg(text) from public, anon;
grant execute on function public.buy_bg(text) to authenticated;

-- 摸它 / 陪它玩：免费，+2 亲密度，每只每天最多 6 次
create or replace function public.play_with(p_code text)
returns json language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_code text := norm_code(p_code); c cards%rowtype; v_today date := game_today();
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  select * into c from cards where code = v_code and activated_by = v_uid and state = 'active' for update;
  if not found then return json_build_object('status', 'not_yours'); end if;
  if c.play_day = v_today and c.play_count >= 6 then return json_build_object('status', 'tired', 'love', c.love); end if;
  update cards set
      love = love + 2,
      play_count = case when play_day = v_today then play_count + 1 else 1 end,
      play_day = v_today
   where code = v_code returning * into c;
  return json_build_object('status', 'ok', 'love', c.love, 'left', 6 - c.play_count);
end;
$$;
revoke all on function public.play_with(text) from public, anon;
grant execute on function public.play_with(text) to authenticated;


-- ============================================================
--  AI 聊天、来信、推送、贵人效应、宫殿（= upgrade-05-chat.sql）
-- ============================================================
-- ---------- 每天能聊几句 ----------
create or replace function public.chat_limit(p_doll text, p_stars int)
returns int language sql immutable as $$
  select case
    when p_doll like 'secret%' then case when p_stars >= 2 then 200 else 15 end
    when p_stars >= 3 then 30
    when p_stars >= 2 then 15
    else 0 end;
$$;
-- 用更好的模型（文笔更好）：隐藏款 2★ 以上
create or replace function public.chat_premium(p_doll text, p_stars int)
returns boolean language sql immutable as $$ select p_doll like 'secret%' and p_stars >= 2; $$;

-- ---------- 聊天记录 ----------
create table if not exists public.chat_messages (
  id         bigserial primary key,
  code       text not null references public.cards(code),
  user_id    uuid not null,
  role       text not null check (role in ('user', 'assistant')),
  content    text not null check (char_length(content) <= 2000),
  created_at timestamptz not null default now()
);
create index if not exists chat_messages_code_idx on public.chat_messages (code, id desc);

create table if not exists public.chat_days (
  code text not null references public.cards(code),
  day  date not null,
  n    int  not null default 0,
  primary key (code, day)
);
-- 用积分续聊：bonus = 今天多给的句数，topups = 今天续了几次
alter table public.chat_days add column if not exists bonus  int not null default 0;
alter table public.chat_days add column if not exists topups int not null default 0;

-- ---------- 每月来信 ----------
create table if not exists public.letters (
  id         bigserial primary key,
  code       text not null references public.cards(code),
  user_id    uuid not null,
  month      text not null,              -- 'YYYY-MM'
  lang       text not null default 'fr',
  content    text not null,
  created_at timestamptz not null default now(),
  read_at    timestamptz,
  unique (code, month)
);

-- ---------- 推送订阅（每台手机一条） ----------
create table if not exists public.push_subs (
  endpoint   text primary key,
  user_id    uuid not null,
  p256dh     text not null,
  auth       text not null,
  lang       text not null default 'fr',
  created_at timestamptz not null default now(),
  last_push  date
);

-- 聊天、来信要用到「主人用什么语言」：记在钱包上（网站每次登录会更新）
alter table public.wallets add column if not exists lang text not null default 'fr';

alter table public.chat_messages enable row level security;
alter table public.chat_days     enable row level security;
alter table public.letters       enable row level security;
alter table public.push_subs     enable row level security;
revoke all on public.chat_messages, public.chat_days, public.letters, public.push_subs from anon, authenticated;
grant select on public.chat_messages, public.letters to authenticated;

drop policy if exists "own chat" on public.chat_messages;
create policy "own chat" on public.chat_messages for select to authenticated using (user_id = auth.uid());
drop policy if exists "own letters" on public.letters;
create policy "own letters" on public.letters for select to authenticated using (user_id = auth.uid());

-- ---------- 网站调用：这一只今天还能聊几句 ----------
create or replace function public.chat_status(p_code text)
returns json language plpgsql stable security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); c cards%rowtype; v_lim int; d chat_days%rowtype;
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  select * into c from cards where code = norm_code(p_code) and activated_by = v_uid and state = 'active';
  if not found then return json_build_object('status', 'not_yours'); end if;
  v_lim := chat_limit(c.doll_id, c.stars);
  if v_lim = 0 then return json_build_object('status', 'locked'); end if;
  select * into d from chat_days where code = c.code and day = game_today();
  return json_build_object('status', 'ok', 'left', greatest(0, v_lim + coalesce(d.bonus, 0) - coalesce(d.n, 0)),
    'unlimited', chat_premium(c.doll_id, c.stars), 'topups_left', 3 - coalesce(d.topups, 0));
end;
$$;
revoke all on function public.chat_status(text) from public, anon;
grant execute on function public.chat_status(text) to authenticated;

-- ---------- Edge Function 调用：扣一句额度，返回聊天要用的资料 ----------
create or replace function public.chat_take(p_uid uuid, p_code text)
returns json language plpgsql security definer set search_path = public as $$
declare c cards%rowtype; v_lim int; v_n int; v_lang text;
begin
  select * into c from cards where code = norm_code(p_code) and activated_by = p_uid and state = 'active' for update;
  if not found then return json_build_object('status', 'not_yours'); end if;
  v_lim := chat_limit(c.doll_id, c.stars);
  if v_lim = 0 then return json_build_object('status', 'locked'); end if;
  insert into chat_days (code, day, n) values (c.code, game_today(), 1)
    on conflict (code, day) do update set n = chat_days.n + 1
    where chat_days.n < v_lim + chat_days.bonus
  returning n, v_lim + bonus into v_n, v_lim;
  if v_n is null then return json_build_object('status', 'limit', 'left', 0); end if;
  select lang into v_lang from wallets where user_id = p_uid;
  return json_build_object('status', 'ok', 'code', c.code, 'doll', c.doll_id, 'stars', c.stars, 'love', c.love,
    'pet', c.pet_name, 'me', c.owner_name, 'since', c.activated_at, 'left', v_lim - v_n,
    'premium', chat_premium(c.doll_id, c.stars), 'unlimited', chat_premium(c.doll_id, c.stars));
end;
$$;
-- ---------- 网站调用：花 20 积分，今天再聊 5 句（每只每天最多 3 次） ----------
create or replace function public.chat_topup(p_code text)
returns json language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); c cards%rowtype; v_lim int; d chat_days%rowtype; v_pts int;
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  select * into c from cards where code = norm_code(p_code) and activated_by = v_uid and state = 'active' for update;
  if not found then return json_build_object('status', 'not_yours'); end if;
  v_lim := chat_limit(c.doll_id, c.stars);
  if v_lim = 0 then return json_build_object('status', 'locked'); end if;
  insert into chat_days (code, day) values (c.code, game_today()) on conflict (code, day) do nothing;
  select * into d from chat_days where code = c.code and day = game_today() for update;
  if d.topups >= 3 then return json_build_object('status', 'max'); end if;
  v_pts := add_points(v_uid, -20, 'chat', c.code);
  if v_pts is null then return json_build_object('status', 'not_enough'); end if;
  update chat_days set bonus = bonus + 5, topups = topups + 1 where code = c.code and day = game_today() returning * into d;
  return json_build_object('status', 'ok', 'points', v_pts, 'left', greatest(0, v_lim + d.bonus - d.n), 'topups_left', 3 - d.topups);
end;
$$;
revoke all on function public.chat_topup(text) from public, anon;
grant execute on function public.chat_topup(text) to authenticated;

-- 聊天出错（AI 没回）时把这一句还回去
create or replace function public.chat_refund(p_code text)
returns void language sql security definer set search_path = public as $$
  update chat_days set n = greatest(0, n - 1) where code = norm_code(p_code) and day = game_today();
$$;
revoke all on function public.chat_take(uuid, text) from public, anon, authenticated;
revoke all on function public.chat_refund(text) from public, anon, authenticated;
grant execute on function public.chat_take(uuid, text) to service_role;
grant execute on function public.chat_refund(text) to service_role;
grant select, insert on public.chat_messages, public.letters, public.push_subs to service_role;
grant update, delete on public.letters, public.push_subs to service_role;
grant usage on sequence public.chat_messages_id_seq, public.letters_id_seq to service_role;
grant select on public.cards, public.wallets to service_role;

-- ---------- 网站调用：记住主人的语言 ----------
create or replace function public.set_lang(p_lang text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or p_lang not in ('zh', 'en', 'fr') then return; end if;
  insert into wallets (user_id, lang) values (auth.uid(), p_lang)
    on conflict (user_id) do update set lang = excluded.lang;
  update push_subs set lang = p_lang where user_id = auth.uid();
end;
$$;
revoke all on function public.set_lang(text) from public, anon;
grant execute on function public.set_lang(text) to authenticated;

-- ---------- 网站调用：信已读 ----------
create or replace function public.read_letter(p_id bigint)
returns void language sql security definer set search_path = public as $$
  update letters set read_at = coalesce(read_at, now()) where id = p_id and user_id = auth.uid();
$$;
revoke all on function public.read_letter(bigint) from public, anon;
grant execute on function public.read_letter(bigint) to authenticated;

-- ---------- 网站调用：保存 / 删除推送订阅 ----------
create or replace function public.save_push(p_endpoint text, p_p256dh text, p_auth text, p_lang text)
returns json language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return json_build_object('status', 'not_signed_in'); end if;
  if p_endpoint !~ '^https://' or char_length(p_endpoint) > 1000 then return json_build_object('status', 'bad'); end if;
  insert into push_subs (endpoint, user_id, p256dh, auth, lang)
    values (p_endpoint, auth.uid(), left(p_p256dh, 200), left(p_auth, 100), case when p_lang in ('zh', 'en', 'fr') then p_lang else 'fr' end)
  on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, lang = excluded.lang;
  return json_build_object('status', 'ok');
end;
$$;
create or replace function public.drop_push(p_endpoint text)
returns void language sql security definer set search_path = public as $$
  delete from push_subs where endpoint = p_endpoint and user_id = auth.uid();
$$;
revoke all on function public.save_push(text, text, text, text) from public, anon;
revoke all on function public.drop_push(text) from public, anon;
grant execute on function public.save_push(text, text, text, text) to authenticated;
grant execute on function public.drop_push(text) to authenticated;

-- ---------- 宫殿背景：有 3★ 隐藏款的人自动拥有 ----------
create or replace function public.has_palace(p_uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from cards where activated_by = p_uid and state = 'active' and doll_id like 'secret%' and stars >= 3);
$$;
revoke all on function public.has_palace(uuid) from public, anon, authenticated;

create or replace function public.game_state()
returns json language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); w wallets%rowtype;
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  insert into wallets (user_id) values (v_uid) on conflict do nothing;
  select * into w from wallets where user_id = v_uid;
  return json_build_object(
    'status', 'ok', 'points', w.points,
    'can_checkin', w.last_checkin is distinct from game_today(),
    'coupon_ok', w.last_coupon_month is distinct from to_char(game_today(), 'YYYY-MM'),
    'bgs', coalesce((select json_agg(item) from (
              select item from owned_bgs where user_id = v_uid
              union all select 'bg_palace' where has_palace(v_uid)) b), '[]'::json),
    'patron', exists (select 1 from cards where activated_by = v_uid and state = 'active' and doll_id like 'secret%'),
    'letters', (select count(*) from letters where user_id = v_uid and read_at is null)
  );
end;
$$;
revoke all on function public.game_state() from public, anon;
grant execute on function public.game_state() to authenticated;

create or replace function public.set_bg(p_code text, p_item text)
returns json language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  if p_item is not null and not exists (select 1 from owned_bgs where user_id = v_uid and item = p_item)
     and not (p_item = 'bg_palace' and has_palace(v_uid)) then
    return json_build_object('status', 'not_owned');
  end if;
  update cards set bg = p_item where code = norm_code(p_code) and activated_by = v_uid and state = 'active';
  if not found then return json_build_object('status', 'not_yours'); end if;
  return json_build_object('status', 'ok', 'bg', p_item);
end;
$$;
revoke all on function public.set_bg(text, text) from public, anon;
grant execute on function public.set_bg(text, text) to authenticated;

-- ---------- 贵人效应：有隐藏款在乐园里，陪别的布兜兜玩每次 +3 ----------
create or replace function public.play_with(p_code text)
returns json language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_code text := norm_code(p_code); c cards%rowtype; v_today date := game_today(); v_gain int := 2;
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  select * into c from cards where code = v_code and activated_by = v_uid and state = 'active' for update;
  if not found then return json_build_object('status', 'not_yours'); end if;
  if c.play_day = v_today and c.play_count >= 6 then return json_build_object('status', 'tired', 'love', c.love); end if;
  if c.doll_id not like 'secret%' and exists (select 1 from cards where activated_by = v_uid and state = 'active' and doll_id like 'secret%') then
    v_gain := 3;
  end if;
  update cards set
      love = love + v_gain,
      play_count = case when play_day = v_today then play_count + 1 else 1 end,
      play_day = v_today
   where code = v_code returning * into c;
  return json_build_object('status', 'ok', 'love', c.love, 'left', 6 - c.play_count, 'gained', v_gain);
end;
$$;
revoke all on function public.play_with(text) from public, anon;
grant execute on function public.play_with(text) to authenticated;

-- ---------- 每月来信 / 每日推送要找的人（给 Edge Function「notify」用） ----------
create or replace function public.letter_targets(p_month text)
returns table (code text, user_id uuid, doll_id text, stars int, pet_name text, owner_name text, love int, since timestamptz, lang text)
language sql stable security definer set search_path = public as $$
  select c.code, c.activated_by, c.doll_id, c.stars, c.pet_name, c.owner_name, c.love, c.activated_at, coalesce(w.lang, 'fr')
    from cards c left join wallets w on w.user_id = c.activated_by
   where c.state = 'active' and chat_premium(c.doll_id, c.stars)
     and not exists (select 1 from letters l where l.code = c.code and l.month = p_month);
$$;
create or replace function public.push_targets()
returns table (endpoint text, p256dh text, auth text, lang text, user_id uuid, doll_id text, pet_name text, stars int)
language sql stable security definer set search_path = public as $$
  -- 每个订阅挑这个人最「高级」的一只（隐藏款优先，然后星级、亲密度）
  select s.endpoint, s.p256dh, s.auth, s.lang, s.user_id, t.doll_id, t.pet_name, t.stars
    from push_subs s
    join lateral (
      select c.doll_id, c.pet_name, c.stars from cards c
       where c.activated_by = s.user_id and c.state = 'active'
       order by (c.doll_id like 'secret%') desc, c.stars desc, c.love desc limit 1) t on true
   where s.last_push is distinct from game_today();
$$;
revoke all on function public.letter_targets(text) from public, anon, authenticated;
revoke all on function public.push_targets() from public, anon, authenticated;
grant execute on function public.letter_targets(text), public.push_targets() to service_role;

-- ---------- 激活：新卡一律从 1★、正常状态开始（修复：测试时合成过又重置的卡，重新激活后不显示） ----------
create or replace function public.activate_card(p_code text)
returns json language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_code text := norm_code(p_code);
  v_doll text; v_owner uuid; v_at timestamptz; v_rank json; v_pts int;
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  -- 新激活的卡从头开始：之前测试时留下的星级、合成、亲密度等一律清空
  update cards set activated_by = v_uid, activated_at = now(),
         stars = 1, state = 'active', merged_into = null, love = 0, bg = null, last_fed = null,
         play_day = null, play_count = 0, pet_name = null, owner_name = null
   where code = v_code and activated_at is null
  returning doll_id, activated_at into v_doll, v_at;
  if found then
    v_pts := add_points(v_uid, 20, 'activate', v_code);
    if v_doll like 'secret%' then
      v_rank := secret_rank(v_doll, v_at, v_code);
      return json_build_object('status', 'ok', 'doll', v_doll, 'no', v_rank->'no', 'of', v_rank->'of', 'bonus', 20, 'points', v_pts);
    end if;
    return json_build_object('status', 'ok', 'doll', v_doll, 'bonus', 20, 'points', v_pts);
  end if;
  select doll_id, activated_by, activated_at into v_doll, v_owner, v_at from cards where code = v_code;
  if not found then return json_build_object('status', 'invalid'); end if;
  if v_owner = v_uid then
    if v_doll like 'secret%' then
      v_rank := secret_rank(v_doll, v_at, v_code);
      return json_build_object('status', 'already_mine', 'doll', v_doll, 'no', v_rank->'no', 'of', v_rank->'of');
    end if;
    return json_build_object('status', 'already_mine', 'doll', v_doll);
  end if;
  return json_build_object('status', 'already_used');
end;
$$;
revoke all on function public.activate_card(text) from public, anon;
grant execute on function public.activate_card(text) to authenticated;
-- 已经出问题的卡（没合成在别的卡里、却标着 merged 之类）：恢复成正常
update public.cards c set state = 'active', merged_into = null
 where c.state = 'merged' and (c.merged_into is null or not exists (
   select 1 from public.cards t where t.code = c.merged_into and t.activated_by = c.activated_by));

-- ============================================================
--  长期记忆（= upgrade-07-memory.sql）
-- ============================================================
create table if not exists public.chat_memory (
  code       text primary key references public.cards(code),
  user_id    uuid not null,
  memory     text not null default '' check (char_length(memory) <= 3000),
  pending    int  not null default 0,          -- 上次整理之后又聊了几句
  updated_at timestamptz not null default now()
);
alter table public.chat_memory enable row level security;
revoke all on public.chat_memory from anon, authenticated;
grant select on public.chat_memory to authenticated;
grant select, insert, update, delete on public.chat_memory to service_role;
drop policy if exists "own memory" on public.chat_memory;
create policy "own memory" on public.chat_memory for select to authenticated using (user_id = auth.uid());

-- 聊天函数调用：记一下又聊了几句，返回累计数（到 10 就整理一次）
create or replace function public.memory_bump(p_code text, p_uid uuid, p_n int)
returns int language sql security definer set search_path = public as $$
  insert into chat_memory (code, user_id, pending) values (norm_code(p_code), p_uid, p_n)
  on conflict (code) do update set
    pending = case when chat_memory.user_id = excluded.user_id then chat_memory.pending + excluded.pending else excluded.pending end,
    memory  = case when chat_memory.user_id = excluded.user_id then chat_memory.memory else '' end,
    user_id = excluded.user_id
  returning pending;
$$;
revoke all on function public.memory_bump(text, uuid, int) from public, anon, authenticated;
grant execute on function public.memory_bump(text, uuid, int) to service_role;

-- 网站调用：让它全部忘掉（记忆 + 聊天记录）
create or replace function public.forget_chat(p_code text)
returns json language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return json_build_object('status', 'not_signed_in'); end if;
  delete from chat_memory   where code = norm_code(p_code) and user_id = auth.uid();
  delete from chat_messages where code = norm_code(p_code) and user_id = auth.uid();
  return json_build_object('status', 'ok');
end;
$$;
revoke all on function public.forget_chat(text) from public, anon;
grant execute on function public.forget_chat(text) to authenticated;

-- ============================================================
--  删除账号（= upgrade-08-delete-account.sql）
create or replace function public.delete_my_account()
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid   uuid := auth.uid();
  v_codes text[];
begin
  if v_uid is null then
    return json_build_object('status', 'not_signed_in');
  end if;

  select coalesce(array_agg(code), '{}') into v_codes from cards where activated_by = v_uid;

  delete from chat_messages where user_id = v_uid or code = any (v_codes);
  delete from chat_days     where code = any (v_codes);
  delete from letters       where user_id = v_uid or code = any (v_codes);
  if to_regclass('public.chat_memory') is not null then
    execute 'delete from public.chat_memory where user_id = $1 or code = any ($2)' using v_uid, v_codes;
  end if;
  delete from push_subs where user_id = v_uid;

  update cards set merged_into = null where merged_into = any (v_codes);
  update cards
     set activated_by = null, activated_at = null, pet_name = null, owner_name = null,
         stars = 1, state = 'active', merged_into = null, love = 0, bg = null,
         last_fed = null, play_day = null, play_count = 0
   where code = any (v_codes);

  delete from auth.users where id = v_uid;

  return json_build_object('status', 'deleted', 'cards', coalesce(array_length(v_codes, 1), 0));
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- ============================================================
--  网店（= upgrade-09-shop.sql）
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
   '{"fr": "6 boîtes dans leur présentoir.", "en": "6 boxes in their display case.", "zh": "6 盒装在展示盒里。"}',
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

-- ============================================================
--  小游戏 + 排行榜 + 每日事件（= upgrade-10-games.sql）
alter table public.wallets add column if not exists nickname text check (nickname is null or char_length(nickname) between 1 and 16);

create table if not exists public.game_scores (
  id         bigserial primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,
  game       text not null check (game in ('stack', 'catch')),
  score      int  not null check (score >= 0),
  day        date not null default public.game_today(),
  created_at timestamptz not null default now()
);
create index if not exists game_scores_board_idx on public.game_scores (game, day, score desc);
create index if not exists game_scores_user_idx on public.game_scores (user_id, game);

create table if not exists public.game_days (
  user_id     uuid not null references auth.users(id) on delete cascade,
  day         date not null,
  game_points int  not null default 0,          -- 今天玩游戏已经得了多少分
  event       text,                             -- 今天领过的每日事件
  primary key (user_id, day)
);

alter table public.game_scores enable row level security;
alter table public.game_days   enable row level security;
revoke all on public.game_scores, public.game_days from anon, authenticated;
grant select, insert, update, delete on public.game_scores, public.game_days to service_role;
grant usage, select on sequence public.game_scores_id_seq to service_role;

-- ---------- 起昵称（排行榜上显示） ----------
create or replace function public.set_nickname(p_name text)
returns json language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_name text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  if char_length(v_name) < 1 or char_length(v_name) > 16 then return json_build_object('status', 'bad_name'); end if;
  insert into wallets (user_id) values (v_uid) on conflict do nothing;
  update wallets set nickname = v_name where user_id = v_uid;
  return json_build_object('status', 'ok', 'nickname', v_name);
end;
$$;
revoke all on function public.set_nickname(text) from public, anon;
grant execute on function public.set_nickname(text) to authenticated;

-- ---------- 交一局分数：记录 + 换积分（每天封顶 30）+ 返回名次 ----------
create or replace function public.game_submit(p_game text, p_score int)
returns json language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid(); v_day date := game_today();
  v_max int := case p_game when 'stack' then 200 when 'catch' then 2000 else 0 end;
  v_per int := case p_game when 'stack' then 1 when 'catch' then 10 else 1 end;   -- 叠叠乐 1 只 = 1 分；接零食 10 分 = 1 积分
  v_want int; v_got int := 0; v_used int; v_pts int; v_best int; v_rank int; v_wbest int;
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  if v_max = 0 then return json_build_object('status', 'bad_game'); end if;
  if p_score is null or p_score < 0 or p_score > v_max then return json_build_object('status', 'bad_score'); end if;
  -- 一分钟最多交 6 局
  if (select count(*) from game_scores where user_id = v_uid and created_at > now() - interval '1 minute') >= 6 then
    return json_build_object('status', 'too_fast');
  end if;
  insert into game_scores (user_id, game, score, day) values (v_uid, p_game, p_score, v_day);
  insert into game_days (user_id, day) values (v_uid, v_day) on conflict do nothing;
  select game_points into v_used from game_days where user_id = v_uid and day = v_day for update;
  v_want := least(p_score / v_per, 10);                       -- 一局最多 10 积分
  v_got := greatest(0, least(v_want, 30 - v_used));
  if v_got > 0 then
    update game_days set game_points = game_points + v_got where user_id = v_uid and day = v_day;
    v_pts := add_points(v_uid, v_got, 'game_' || p_game, null);
  else
    select points into v_pts from wallets where user_id = v_uid;
  end if;
  select max(score) into v_best from game_scores where user_id = v_uid and game = p_game;
  select max(score) into v_wbest from game_scores where user_id = v_uid and game = p_game and day > v_day - 7;
  select 1 + count(*) into v_rank from (
    select user_id, max(score) s from game_scores where game = p_game and day > v_day - 7 group by user_id
  ) t where t.s > v_wbest;
  return json_build_object('status', 'ok', 'gained', v_got, 'points', v_pts, 'best', v_best, 'week_best', v_wbest,
                           'week_rank', v_rank, 'left_today', 30 - v_used - v_got);
end;
$$;
revoke all on function public.game_submit(text, int) from public, anon;
grant execute on function public.game_submit(text, int) to authenticated;

-- ---------- 排行榜：本周（最近 7 天）前 20 + 我自己 ----------
create or replace function public.game_board(p_game text)
returns json language sql stable security definer set search_path = public as $$
  with best as (
    select s.user_id, max(s.score) as score from game_scores s
    where s.game = p_game and s.day > game_today() - 7 group by s.user_id
  ), ranked as (
    select b.user_id, b.score, rank() over (order by b.score desc) as rk,
           coalesce(w.nickname, 'Budoudou #' || upper(substr(md5(b.user_id::text), 1, 4))) as name
    from best b left join wallets w on w.user_id = b.user_id
  )
  select json_build_object(
    'top', coalesce((select json_agg(json_build_object('rank', rk, 'name', name, 'score', score, 'me', user_id = auth.uid()) order by rk, name)
                     from (select * from ranked order by rk limit 20) t), '[]'::json),
    'me', (select json_build_object('rank', rk, 'name', name, 'score', score) from ranked where user_id = auth.uid()),
    'nickname', (select nickname from wallets where user_id = auth.uid())
  );
$$;
revoke all on function public.game_board(text) from public;
grant execute on function public.game_board(text) to anon, authenticated;

-- ---------- 每日事件：完成后领奖（每天一次，10 积分） ----------
create or replace function public.event_claim(p_event text)
returns json language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_day date := game_today(); v_prev text; v_pts int;
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  if p_event is null or char_length(p_event) > 24 then return json_build_object('status', 'bad_event'); end if;
  insert into game_days (user_id, day) values (v_uid, v_day) on conflict do nothing;
  select event into v_prev from game_days where user_id = v_uid and day = v_day for update;
  if v_prev is not null then return json_build_object('status', 'already'); end if;
  update game_days set event = p_event where user_id = v_uid and day = v_day;
  v_pts := add_points(v_uid, 10, 'event', p_event);
  return json_build_object('status', 'ok', 'gained', 10, 'points', v_pts);
end;
$$;
revoke all on function public.event_claim(text) from public, anon;
grant execute on function public.event_claim(text) to authenticated;

-- 网站要知道「今天的事件领过没有」：放进 game_state 太麻烦，单独一个
create or replace function public.event_status()
returns json language sql stable security definer set search_path = public as $$
  select json_build_object('day', game_today(), 'claimed', (select event from game_days where user_id = auth.uid() and day = game_today()));
$$;
revoke all on function public.event_status() from public, anon;
grant execute on function public.event_status() to authenticated;

-- ============================================================
--  升级 11：新小游戏「合成大布兜兜」（merge）
--  用法：Supabase → SQL Editor → 粘贴整个文件 → Run（可以重复运行）
--  要先跑过 upgrade-10-games.sql
--  合成游戏：分数上限 50000；100 分 = 1 积分（一局最多 10，每天游戏积分总共最多 30，跟原来一样）
-- ============================================================

alter table public.game_scores drop constraint if exists game_scores_game_check;
alter table public.game_scores add constraint game_scores_game_check check (game in ('stack', 'catch', 'merge'));

create or replace function public.game_submit(p_game text, p_score int)
returns json language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid(); v_day date := game_today();
  v_max int := case p_game when 'stack' then 200 when 'catch' then 2000 when 'merge' then 50000 else 0 end;
  v_per int := case p_game when 'stack' then 1 when 'catch' then 10 when 'merge' then 100 else 1 end;
  v_want int; v_got int := 0; v_used int; v_pts int; v_best int; v_rank int; v_wbest int;
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  if v_max = 0 then return json_build_object('status', 'bad_game'); end if;
  if p_score is null or p_score < 0 or p_score > v_max then return json_build_object('status', 'bad_score'); end if;
  if (select count(*) from game_scores where user_id = v_uid and created_at > now() - interval '1 minute') >= 6 then
    return json_build_object('status', 'too_fast');
  end if;
  insert into game_scores (user_id, game, score, day) values (v_uid, p_game, p_score, v_day);
  insert into game_days (user_id, day) values (v_uid, v_day) on conflict do nothing;
  select game_points into v_used from game_days where user_id = v_uid and day = v_day for update;
  v_want := least(p_score / v_per, 10);
  v_got := greatest(0, least(v_want, 30 - v_used));
  if v_got > 0 then
    update game_days set game_points = game_points + v_got where user_id = v_uid and day = v_day;
    v_pts := add_points(v_uid, v_got, 'game_' || p_game, null);
  else
    select points into v_pts from wallets where user_id = v_uid;
  end if;
  select max(score) into v_best from game_scores where user_id = v_uid and game = p_game;
  select max(score) into v_wbest from game_scores where user_id = v_uid and game = p_game and day > v_day - 7;
  select 1 + count(*) into v_rank from (
    select user_id, max(score) s from game_scores where game = p_game and day > v_day - 7 group by user_id
  ) t where t.s > v_wbest;
  return json_build_object('status', 'ok', 'gained', v_got, 'points', v_pts, 'best', v_best, 'week_best', v_wbest,
                           'week_rank', v_rank, 'left_today', 30 - v_used - v_got);
end;
$$;
revoke all on function public.game_submit(text, int) from public, anon;
grant execute on function public.game_submit(text, int) to authenticated;

-- ============================================================
--  升级 12：聊天防刷（防止有人用程序一直聊，把 AI 费用刷爆）
--  用法：Supabase → SQL Editor → 粘贴整个文件 → Run（可以重复运行；要先跑过 upgrade-05）
--
--  几道闸（数字都在 chat_guard 这张表里，想改直接在 Table Editor 里改，不用重新部署）：
--    · 每个人每分钟最多 6 句、每小时最多 60 句（真人打字到不了，程序会被挡住）
--    · 每个人每天所有布兜兜加起来最多 150 句
--    · 隐藏款 2★「不限量」的隐形上限从 200 降到 100 句 / 天 / 只
--    · 全站每天总共最多 3000 句；其中用高级模型的最多 1500 句，超了自动换普通模型继续聊（不会停）
--    · 紧急开关：把 paused 改成 true，所有聊天马上暂停
-- ============================================================

create table if not exists public.chat_guard (
  id                 int primary key default 1 check (id = 1),
  per_minute         int not null default 6,
  per_hour           int not null default 60,
  per_user_day       int not null default 150,
  global_day         int not null default 3000,
  premium_global_day int not null default 1500,
  paused             boolean not null default false
);
insert into public.chat_guard (id) values (1) on conflict do nothing;
alter table public.chat_guard enable row level security;
revoke all on public.chat_guard from anon, authenticated;
grant select on public.chat_guard to service_role;

-- 每次请求记一笔（在调用 AI 之前就记，同时发很多个请求也绕不过去）
create table if not exists public.chat_hits (
  id      bigserial primary key,
  user_id uuid not null,
  at      timestamptz not null default now(),
  premium boolean not null default false
);
create index if not exists chat_hits_user_idx on public.chat_hits (user_id, at desc);
create index if not exists chat_hits_at_idx on public.chat_hits (at);
alter table public.chat_hits enable row level security;
revoke all on public.chat_hits from anon, authenticated;
grant select, insert, delete on public.chat_hits to service_role;
grant usage on sequence public.chat_hits_id_seq to service_role;

-- 隐藏款 2★ 的隐形上限：200 → 100
create or replace function public.chat_limit(p_doll text, p_stars int)
returns int language sql immutable as $$
  select case
    when p_doll like 'secret%' then case when p_stars >= 2 then 100 else 15 end
    when p_stars >= 3 then 30
    when p_stars >= 2 then 15
    else 0 end;
$$;

create or replace function public.chat_take(p_uid uuid, p_code text)
returns json language plpgsql security definer set search_path = public as $$
declare c cards%rowtype; v_lim int; v_n int; v_lang text; g chat_guard%rowtype; v_day0 timestamptz; v_prem boolean;
begin
  select * into g from chat_guard where id = 1;
  if g.paused then return json_build_object('status', 'busy'); end if;
  -- 同一个人的请求排队处理：同时发 100 个也是一个一个数
  perform pg_advisory_xact_lock(hashtext('chat:' || p_uid::text));
  if (select count(*) from chat_hits where user_id = p_uid and at > now() - interval '1 minute') >= g.per_minute
     or (select count(*) from chat_hits where user_id = p_uid and at > now() - interval '1 hour') >= g.per_hour then
    return json_build_object('status', 'slow');
  end if;
  v_day0 := (game_today()::timestamp) at time zone 'America/Toronto';
  if (select count(*) from chat_hits where user_id = p_uid and at >= v_day0) >= g.per_user_day then
    return json_build_object('status', 'day_cap');
  end if;
  if (select count(*) from chat_hits where at >= v_day0) >= g.global_day then
    return json_build_object('status', 'busy');
  end if;

  select * into c from cards where code = norm_code(p_code) and activated_by = p_uid and state = 'active' for update;
  if not found then return json_build_object('status', 'not_yours'); end if;
  v_lim := chat_limit(c.doll_id, c.stars);
  if v_lim = 0 then return json_build_object('status', 'locked'); end if;
  insert into chat_days (code, day, n) values (c.code, game_today(), 1)
    on conflict (code, day) do update set n = chat_days.n + 1
    where chat_days.n < v_lim + chat_days.bonus
  returning n, v_lim + bonus into v_n, v_lim;
  if v_n is null then return json_build_object('status', 'limit', 'left', 0); end if;

  -- 高级模型今天全站用量超了：这一句换普通模型（照样能聊）
  v_prem := chat_premium(c.doll_id, c.stars)
            and (select count(*) from chat_hits where at >= v_day0 and premium) < g.premium_global_day;
  insert into chat_hits (user_id, premium) values (p_uid, v_prem);
  delete from chat_hits where user_id = p_uid and at < now() - interval '3 days';

  select lang into v_lang from wallets where user_id = p_uid;
  return json_build_object('status', 'ok', 'code', c.code, 'doll', c.doll_id, 'stars', c.stars, 'love', c.love,
    'pet', c.pet_name, 'me', c.owner_name, 'since', c.activated_at, 'left', v_lim - v_n,
    'premium', v_prem, 'unlimited', chat_premium(c.doll_id, c.stars));
end;
$$;
revoke all on function public.chat_take(uuid, text) from public, anon, authenticated;
grant execute on function public.chat_take(uuid, text) to service_role;

-- 看看今天的用量（在 SQL Editor 里跑：select * from chat_usage_today();）
create or replace function public.chat_usage_today()
returns table (total bigint, premium bigint, people bigint, top_user uuid, top_user_n bigint)
language sql stable security definer set search_path = public as $$
  with d as (select * from chat_hits where at >= (game_today()::timestamp) at time zone 'America/Toronto'),
       t as (select user_id, count(*) n from d group by user_id order by n desc limit 1)
  select (select count(*) from d), (select count(*) from d where premium), (select count(distinct user_id) from d),
         (select user_id from t), (select n from t);
$$;
revoke all on function public.chat_usage_today() from public, anon, authenticated;

-- ============================================================
--  升级 13：布兜兜甜品铺（像 QQ 农场那样各玩各的、互相串门）
--  用法：Supabase → SQL Editor → 粘贴整个文件 → Run（可以重复运行；要先跑过 upgrade-10）
--
--  玩法：
--    · 每个人有一家小甜品铺，2 个烤箱；集齐 5 种布兜兜多 1 个，有隐藏款再多 1 个（最多 4 个）
--    · 每只布兜兜会做自己名字的甜点（Fraise 草莓塔、Citron 柠檬蛋糕……），没有布兜兜也能烤黄油饼干
--    · 烤好要等（5 分钟到 8 小时）；越久的越值钱，但放着也越容易被偷吃
--    · 串门：朋友（好友码）+ 随机邻居 + 3 家 NPC 小店
--        - 偷吃：别人烤好还没收的，每盘最多被偷 30%；店里的布兜兜看家，有机率抓到小偷（隐藏款最厉害）
--        - 帮忙撒糖：别人正在烤的，帮一下快 15%，你 +2 积分（每盘最多 3 人帮）
--    · 防刷：甜品铺每天最多拿 60 积分（收甜点、偷吃、帮忙、抓小偷都算）；每天最多偷 12 次、帮 10 次
--    · 全部在服务器上算，手机上改不了时间
--  配方表（bakery_recipe）要和网站 bakery.js 里的 RECIPES 一致
-- ============================================================

alter table public.wallets add column if not exists friend_code text unique;

create table if not exists public.bakery_slots (
  user_id    uuid not null references auth.users(id) on delete cascade,
  slot       int  not null check (slot between 0 and 3),
  recipe     text not null,
  started_at timestamptz not null default now(),
  ready_at   timestamptz not null,
  pieces     int  not null,
  value      int  not null,
  stolen     int  not null default 0,
  helps      int  not null default 0,
  primary key (user_id, slot)
);
create index if not exists bakery_slots_started_idx on public.bakery_slots (started_at desc);

-- 谁偷过 / 帮过哪一盘（一盘 = 主人 + 烤箱 + 开始时间），每人每盘只能一次
create table if not exists public.bakery_touch (
  owner      uuid not null references auth.users(id) on delete cascade,
  slot       int  not null,
  started_at timestamptz not null,
  actor      uuid not null references auth.users(id) on delete cascade,
  kind       text not null check (kind in ('steal', 'help')),
  primary key (owner, slot, started_at, actor, kind)
);

create table if not exists public.bakery_days (
  user_id uuid not null references auth.users(id) on delete cascade,
  day     date not null,
  pts     int  not null default 0,
  steals  int  not null default 0,
  helps   int  not null default 0,
  npc     text[] not null default '{}',
  primary key (user_id, day)
);

create table if not exists public.bakery_friends (
  a          uuid not null references auth.users(id) on delete cascade,
  b          uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (a, b)
);

create table if not exists public.bakery_log (
  id     bigserial primary key,
  owner  uuid not null references auth.users(id) on delete cascade,
  actor  uuid references auth.users(id) on delete set null,
  kind   text not null,                -- steal / caught / help
  recipe text,
  at     timestamptz not null default now()
);
create index if not exists bakery_log_owner_idx on public.bakery_log (owner, id desc);

alter table public.bakery_slots   enable row level security;
alter table public.bakery_touch   enable row level security;
alter table public.bakery_days    enable row level security;
alter table public.bakery_friends enable row level security;
alter table public.bakery_log     enable row level security;
revoke all on public.bakery_slots, public.bakery_touch, public.bakery_days, public.bakery_friends, public.bakery_log from anon, authenticated;

-- ---------- 配方：甜点 id → 哪只布兜兜会做、几分钟、几块、一盘值多少积分 ----------
create or replace function public.bakery_recipe(p_id text)
returns table (doll text, minutes int, pieces int, value int) language sql immutable as $$
  select r.doll, r.minutes, r.pieces, r.value from (values
    ('cookie',     null::text,      5,  6,  2),
    ('earlgrey',   'husky',        10,  6,  3),
    ('truffle',    'dog',          30,  8,  6),
    ('mochi',      'panda',        30,  6,  6),
    ('muffin',     'elephant',     30,  6,  6),
    ('flan',       'monkey',       30,  6,  6),
    ('latte',      'otter',        60,  6, 10),
    ('pancake',    'fox',          60,  6, 10),
    ('brownie',    'teddy',        60,  8, 10),
    ('lemon',      'duck',         60,  8, 10),
    ('moka',       'siamese',     120,  8, 16),
    ('eclair',     'penguin',     120,  8, 16),
    ('roll',       'redpanda',    120,  6, 16),
    ('tart',       'piggy',       240,  8, 26),
    ('macaron',    'bunny',       240, 10, 26),
    ('rose',       'secret_bunny', 480, 12, 40),
    ('tiramisu',   'secret_cat',   480, 10, 40),
    ('cloud',      'secret_sheep', 480, 12, 45)
  ) as r(id, doll, minutes, pieces, value) where r.id = p_id;
$$;

create or replace function public.bakery_name(p_uid uuid)
returns text language sql stable security definer set search_path = public as $$
  select coalesce((select nickname from wallets where user_id = p_uid), 'Budoudou #' || upper(substr(md5(p_uid::text), 1, 4)));
$$;

create or replace function public.bakery_ovens(p_uid uuid)
returns int language sql stable security definer set search_path = public as $$
  select 2
    + case when (select count(distinct doll_id) from cards where activated_by = p_uid and state = 'active') >= 5 then 1 else 0 end
    + case when exists (select 1 from cards where activated_by = p_uid and state = 'active' and doll_id like 'secret%') then 1 else 0 end;
$$;

-- 看家的布兜兜：挑最厉害的一只。抓小偷的机率（%）：隐藏款 25 / 35 / 45，普通款 8 / 15 / 20（按星级）
create or replace function public.bakery_guard(p_uid uuid)
returns json language sql stable security definer set search_path = public as $$
  select coalesce((
    select json_build_object('doll', doll_id, 'name', pet_name, 'chance', ch) from (
      select doll_id, pet_name,
             case when doll_id like 'secret%' then 15 + 10 * least(stars, 3)
                  else case least(stars, 3) when 3 then 20 when 2 then 15 else 8 end end as ch
        from cards where activated_by = p_uid and state = 'active'
       order by 3 desc, stars desc limit 1) g),
    json_build_object('doll', null, 'name', null, 'chance', 0));
$$;

-- 甜品铺收入：每天最多 60 积分，超了就不给了；返回实际给了多少
create or replace function public.bakery_earn(p_uid uuid, p_n int)
returns int language plpgsql security definer set search_path = public as $$
declare v_used int; v_got int;
begin
  if p_n <= 0 then return 0; end if;
  insert into bakery_days (user_id, day) values (p_uid, game_today()) on conflict do nothing;
  select pts into v_used from bakery_days where user_id = p_uid and day = game_today() for update;
  v_got := greatest(0, least(p_n, 60 - v_used));
  if v_got > 0 then
    update bakery_days set pts = pts + v_got where user_id = p_uid and day = game_today();
    perform add_points(p_uid, v_got, 'bakery', null);
  end if;
  return v_got;
end;
$$;

create or replace function public.bakery_steal_max(p_pieces int)
returns int language sql immutable as $$ select greatest(1, floor(p_pieces * 0.3)::int); $$;

-- NPC 小店：每天固定 3 盘（按日期算），谁都能去偷吃一次
create or replace function public.bakery_npc(p_id text)
returns json language sql stable as $$
  with n as (
    select * from (values ('npc:lulu', 'Lulu', 'piggy', 15), ('npc:xiaoman', '小满', 'fox', 20), ('npc:theo', 'Théo', 'teddy', 30)) v(id, name, guard, chance)
    where v.id = p_id
  ), pool as (
    select array['tart', 'macaron', 'pancake', 'brownie', 'lemon', 'moka', 'eclair', 'roll', 'mochi', 'muffin', 'flan', 'latte'] as a
  )
  select json_build_object('id', n.id, 'name', n.name, 'npc', true,
           'guard', json_build_object('doll', n.guard, 'chance', n.chance),
           'slots', (select json_agg(json_build_object('slot', s, 'recipe', p.a[1 + abs(hashtext(n.id || game_today()::text || s)) % array_length(p.a, 1)],
                                                    'ready', true, 'stolen', 0, 'steal_max', 1)) from generate_series(0, 2) s))
    from n, pool p;
$$;

-- ---------- 我的店 ----------
create or replace function public.bakery_state()
returns json language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_code text; d bakery_days%rowtype;
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  insert into wallets (user_id) values (v_uid) on conflict do nothing;
  select friend_code into v_code from wallets where user_id = v_uid;
  while v_code is null loop
    v_code := upper(substr(md5(random()::text || clock_timestamp()::text || v_uid::text), 1, 6));
    begin
      update wallets set friend_code = v_code where user_id = v_uid;
    exception when unique_violation then v_code := null;
    end;
  end loop;
  select * into d from bakery_days where user_id = v_uid and day = game_today();
  return json_build_object('status', 'ok', 'now', now(), 'name', bakery_name(v_uid), 'code', v_code,
    'ovens', bakery_ovens(v_uid), 'guard', bakery_guard(v_uid),
    'owned', coalesce((select json_agg(distinct doll_id) from cards where activated_by = v_uid and state = 'active'), '[]'::json),
    'slots', coalesce((select json_agg(json_build_object('slot', slot, 'recipe', recipe, 'started_at', started_at, 'ready_at', ready_at,
                         'pieces', pieces, 'value', value, 'stolen', stolen, 'helps', helps) order by slot)
                       from bakery_slots where user_id = v_uid), '[]'::json),
    'day', json_build_object('pts', coalesce(d.pts, 0), 'cap', 60, 'steals', coalesce(d.steals, 0), 'steal_max', 12, 'helps', coalesce(d.helps, 0), 'help_max', 10),
    'log', coalesce((select json_agg(x order by x.id desc) from (
              select l.id, l.kind, l.recipe, l.at, case when l.actor is null then null else bakery_name(l.actor) end as who
                from bakery_log l where l.owner = v_uid order by l.id desc limit 15) x), '[]'::json));
end;
$$;

create or replace function public.bakery_bake(p_slot int, p_recipe text)
returns json language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); r record;
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  if p_slot is null or p_slot < 0 or p_slot >= bakery_ovens(v_uid) then return json_build_object('status', 'no_oven'); end if;
  select * into r from bakery_recipe(p_recipe);
  if not found then return json_build_object('status', 'bad_recipe'); end if;
  if r.doll is not null and not exists (select 1 from cards where activated_by = v_uid and state = 'active' and doll_id = r.doll) then
    return json_build_object('status', 'locked');
  end if;
  insert into bakery_slots (user_id, slot, recipe, ready_at, pieces, value)
    values (v_uid, p_slot, p_recipe, now() + make_interval(mins => r.minutes), r.pieces, r.value)
    on conflict (user_id, slot) do nothing;
  if not found then return json_build_object('status', 'busy'); end if;
  return json_build_object('status', 'ok', 'ready_at', now() + make_interval(mins => r.minutes));
end;
$$;

create or replace function public.bakery_collect(p_slot int)
returns json language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); s bakery_slots%rowtype; v_gain int; v_got int;
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  select * into s from bakery_slots where user_id = v_uid and slot = p_slot for update;
  if not found then return json_build_object('status', 'empty'); end if;
  if s.ready_at > now() then return json_build_object('status', 'not_ready', 'ready_at', s.ready_at); end if;
  v_gain := round(s.value * (s.pieces - s.stolen)::numeric / s.pieces);
  v_got := bakery_earn(v_uid, v_gain);
  delete from bakery_slots where user_id = v_uid and slot = p_slot;
  return json_build_object('status', 'ok', 'gained', v_got, 'full', v_gain, 'stolen', s.stolen, 'recipe', s.recipe,
                           'points', (select points from wallets where user_id = v_uid));
end;
$$;

-- ---------- 串门 ----------
create or replace function public.bakery_neighbors()
returns json language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  return json_build_object('status', 'ok', 'list', coalesce((select json_agg(x) from (
    select u.id::text as id, bakery_name(u.id) as name, u.kind,
           (select count(*) from bakery_slots s where s.user_id = u.id and s.ready_at <= now() and s.stolen < bakery_steal_max(s.pieces)
               and not exists (select 1 from bakery_touch t where t.owner = s.user_id and t.slot = s.slot and t.started_at = s.started_at and t.actor = v_uid and t.kind = 'steal')) as ready,
           (select count(*) from bakery_slots s where s.user_id = u.id and s.ready_at > now() and s.helps < 3
               and not exists (select 1 from bakery_touch t where t.owner = s.user_id and t.slot = s.slot and t.started_at = s.started_at and t.actor = v_uid and t.kind = 'help')) as baking
      from (
        select f.b as id, 'friend' as kind, 0 as ord from bakery_friends f where f.a = v_uid
        union all
        select r.user_id, 'random', 1 from (
          select distinct s.user_id from bakery_slots s
           where s.user_id <> v_uid and s.started_at > now() - interval '3 days'
             and not exists (select 1 from bakery_friends f where f.a = v_uid and f.b = s.user_id)
           limit 200) r
      ) u
     order by u.ord, random() limit 30) x), '[]'::json),
    'npcs', json_build_array('npc:lulu', 'npc:xiaoman', 'npc:theo'),
    'npc_done', coalesce((select to_json(npc) from bakery_days where user_id = v_uid and day = game_today()), '[]'::json));
end;
$$;

create or replace function public.bakery_visit(p_target text)
returns json language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_t uuid;
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  if p_target like 'npc:%' then
    return (select bakery_npc(p_target)::jsonb || jsonb_build_object('status', 'ok',
      'done', coalesce((select p_target = any(npc) from bakery_days where user_id = v_uid and day = game_today()), false)))::json;
  end if;
  begin v_t := p_target::uuid; exception when others then return json_build_object('status', 'bad_target'); end;
  if v_t = v_uid then return json_build_object('status', 'self'); end if;
  return json_build_object('status', 'ok', 'id', v_t, 'name', bakery_name(v_t), 'guard', bakery_guard(v_t),
    'friend', exists (select 1 from bakery_friends where a = v_uid and b = v_t), 'now', now(),
    'slots', coalesce((select json_agg(json_build_object('slot', s.slot, 'recipe', s.recipe, 'ready_at', s.ready_at, 'ready', s.ready_at <= now(),
                 'pieces', s.pieces, 'stolen', s.stolen, 'steal_max', bakery_steal_max(s.pieces), 'helps', s.helps,
                 'stole', exists (select 1 from bakery_touch t where t.owner = s.user_id and t.slot = s.slot and t.started_at = s.started_at and t.actor = v_uid and t.kind = 'steal'),
                 'helped', exists (select 1 from bakery_touch t where t.owner = s.user_id and t.slot = s.slot and t.started_at = s.started_at and t.actor = v_uid and t.kind = 'help'))
                 order by s.slot) from bakery_slots s where s.user_id = v_t), '[]'::json));
end;
$$;

create or replace function public.bakery_steal(p_target text, p_slot int)
returns json language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_t uuid; d bakery_days%rowtype; s bakery_slots%rowtype; g json; v_got int; v_npc json; v_rec text;
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  insert into bakery_days (user_id, day) values (v_uid, game_today()) on conflict do nothing;
  select * into d from bakery_days where user_id = v_uid and day = game_today() for update;
  if d.steals >= 12 then return json_build_object('status', 'tired'); end if;

  if p_target like 'npc:%' then
    v_npc := bakery_npc(p_target);
    if v_npc is null then return json_build_object('status', 'bad_target'); end if;
    if p_target = any(d.npc) then return json_build_object('status', 'already'); end if;
    v_rec := v_npc->'slots'->(least(greatest(coalesce(p_slot, 0), 0), 2))->>'recipe';
    update bakery_days set steals = steals + 1, npc = array_append(npc, p_target) where user_id = v_uid and day = game_today();
    if random() * 100 < (v_npc->'guard'->>'chance')::int then
      return json_build_object('status', 'caught', 'guard', v_npc->'guard', 'recipe', v_rec);
    end if;
    v_got := bakery_earn(v_uid, 2);
    return json_build_object('status', 'ok', 'gained', v_got, 'recipe', v_rec);
  end if;

  begin v_t := p_target::uuid; exception when others then return json_build_object('status', 'bad_target'); end;
  if v_t = v_uid then return json_build_object('status', 'self'); end if;
  select * into s from bakery_slots where user_id = v_t and slot = p_slot for update;
  if not found or s.ready_at > now() then return json_build_object('status', 'not_ready'); end if;
  if s.stolen >= bakery_steal_max(s.pieces) then return json_build_object('status', 'empty'); end if;
  insert into bakery_touch (owner, slot, started_at, actor, kind) values (v_t, s.slot, s.started_at, v_uid, 'steal') on conflict do nothing;
  if not found then return json_build_object('status', 'already'); end if;
  update bakery_days set steals = steals + 1 where user_id = v_uid and day = game_today();
  g := bakery_guard(v_t);
  if random() * 100 < (g->>'chance')::int then
    insert into bakery_log (owner, actor, kind, recipe) values (v_t, v_uid, 'caught', s.recipe);
    perform bakery_earn(v_t, 2);                        -- 抓到小偷：主人 +2
    return json_build_object('status', 'caught', 'guard', g, 'recipe', s.recipe);
  end if;
  update bakery_slots set stolen = stolen + 1 where user_id = v_t and slot = p_slot;
  insert into bakery_log (owner, actor, kind, recipe) values (v_t, v_uid, 'steal', s.recipe);
  v_got := bakery_earn(v_uid, ceil(s.value::numeric / s.pieces)::int);
  return json_build_object('status', 'ok', 'gained', v_got, 'recipe', s.recipe);
end;
$$;

create or replace function public.bakery_help(p_target text, p_slot int)
returns json language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_t uuid; d bakery_days%rowtype; s bakery_slots%rowtype; v_got int; v_new timestamptz;
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  begin v_t := p_target::uuid; exception when others then return json_build_object('status', 'bad_target'); end;
  if v_t = v_uid then return json_build_object('status', 'self'); end if;
  insert into bakery_days (user_id, day) values (v_uid, game_today()) on conflict do nothing;
  select * into d from bakery_days where user_id = v_uid and day = game_today() for update;
  if d.helps >= 10 then return json_build_object('status', 'tired'); end if;
  select * into s from bakery_slots where user_id = v_t and slot = p_slot for update;
  if not found or s.ready_at <= now() then return json_build_object('status', 'not_baking'); end if;
  if s.helps >= 3 then return json_build_object('status', 'full'); end if;
  insert into bakery_touch (owner, slot, started_at, actor, kind) values (v_t, s.slot, s.started_at, v_uid, 'help') on conflict do nothing;
  if not found then return json_build_object('status', 'already'); end if;
  v_new := now() + (s.ready_at - now()) * 0.85;
  update bakery_slots set helps = helps + 1, ready_at = v_new where user_id = v_t and slot = p_slot;
  update bakery_days set helps = helps + 1 where user_id = v_uid and day = game_today();
  insert into bakery_log (owner, actor, kind, recipe) values (v_t, v_uid, 'help', s.recipe);
  v_got := bakery_earn(v_uid, 2);
  return json_build_object('status', 'ok', 'gained', v_got, 'ready_at', v_new);
end;
$$;

create or replace function public.bakery_add_friend(p_code text)
returns json language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_t uuid;
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  select user_id into v_t from wallets where friend_code = upper(btrim(coalesce(p_code, '')));
  if v_t is null then return json_build_object('status', 'not_found'); end if;
  if v_t = v_uid then return json_build_object('status', 'self'); end if;
  if (select count(*) from bakery_friends where a = v_uid) >= 50 then return json_build_object('status', 'too_many'); end if;
  insert into bakery_friends (a, b) values (v_uid, v_t), (v_t, v_uid) on conflict do nothing;
  return json_build_object('status', 'ok', 'id', v_t, 'name', bakery_name(v_t));
end;
$$;

create or replace function public.bakery_remove_friend(p_target text)
returns json language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_t uuid;
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  begin v_t := p_target::uuid; exception when others then return json_build_object('status', 'bad_target'); end;
  delete from bakery_friends where (a = v_uid and b = v_t) or (a = v_t and b = v_uid);
  return json_build_object('status', 'ok');
end;
$$;

-- 内部用的函数不给网站直接调
revoke all on function public.bakery_name(uuid), public.bakery_ovens(uuid), public.bakery_guard(uuid), public.bakery_earn(uuid, int) from public, anon, authenticated;
revoke all on function public.bakery_state(), public.bakery_bake(int, text), public.bakery_collect(int), public.bakery_neighbors(),
  public.bakery_visit(text), public.bakery_steal(text, int), public.bakery_help(text, int), public.bakery_add_friend(text), public.bakery_remove_friend(text) from public, anon;
grant execute on function public.bakery_state(), public.bakery_bake(int, text), public.bakery_collect(int), public.bakery_neighbors(),
  public.bakery_visit(text), public.bakery_steal(text, int), public.bakery_help(text, int), public.bakery_add_friend(text), public.bakery_remove_friend(text) to authenticated;

-- ============================================================
--  升级 14：甜品铺推送提醒（甜点烤好了 / 有人偷吃 / 布兜兜抓到小偷）
--  需要先：跑过 upgrade-06（定时任务 + CRON_SECRET）和 upgrade-13（甜品铺）；
--          Edge Function「notify」换成新版本（supabase/functions/dist/notify/index.ts）
--  用法：SQL Editor → 粘贴整个文件 → Run（可以重复运行）
--  每 5 分钟检查一次。只提醒开了通知的人。
--  防打扰：被偷吃 / 抓小偷的提醒，每个人 30 分钟最多一条（这段时间里的合并成一条）；晚上 22:00 到早上 8:00（蒙特利尔时间）不发，攒到早上
--  想停掉：select cron.unschedule('budoudou-bakery');
-- ============================================================

alter table public.bakery_slots add column if not exists notified boolean not null default false;
alter table public.bakery_log   add column if not exists pushed   boolean not null default false;
-- 升级以前的旧记录不再补发
update public.bakery_log set pushed = true where not pushed and at < now() - interval '10 minutes';

create table if not exists public.bakery_push_state (
  user_id         uuid primary key references auth.users(id) on delete cascade,
  last_steal_push timestamptz
);
alter table public.bakery_push_state enable row level security;
revoke all on public.bakery_push_state from anon, authenticated;

-- 给 notify 用：一次领走要发的提醒（领走的同时标记好，不会重复发）
create or replace function public.bakery_push_claim()
returns json language plpgsql security definer set search_path = public as $$
declare v_ready json; v_steal json; v_hour int := extract(hour from now() at time zone 'America/Toronto');
begin
  if v_hour >= 22 or v_hour < 8 then return json_build_object('ready', '[]'::json, 'steal', '[]'::json, 'quiet', true); end if;

  -- 甜点烤好了：每个人一条，列出烤好的甜点
  with done as (
    update bakery_slots s set notified = true
     where not s.notified and s.ready_at <= now()
       and exists (select 1 from push_subs p where p.user_id = s.user_id)
    returning s.user_id, s.recipe)
  select coalesce(json_agg(json_build_object('user_id', user_id, 'recipes', recipes)), '[]'::json) into v_ready
    from (select user_id, json_agg(recipe) as recipes from done group by user_id) x;

  -- 被偷吃 / 抓到小偷：30 分钟内最多一条
  with who as (
    select distinct l.owner from bakery_log l
     where not l.pushed and l.kind in ('steal', 'caught')
       and exists (select 1 from push_subs p where p.user_id = l.owner)
       and coalesce((select last_steal_push from bakery_push_state b where b.user_id = l.owner), 'epoch') < now() - interval '30 minutes'
  ), took as (
    update bakery_log l set pushed = true from who
     where l.owner = who.owner and not l.pushed and l.kind in ('steal', 'caught')
    returning l.owner, l.kind, l.recipe, l.actor
  ), mark as (
    insert into bakery_push_state (user_id, last_steal_push) select owner, now() from who
    on conflict (user_id) do update set last_steal_push = excluded.last_steal_push
    returning user_id
  )
  select coalesce(json_agg(json_build_object('user_id', owner, 'events', ev)), '[]'::json) into v_steal
    from (select owner, json_agg(json_build_object('kind', kind, 'recipe', recipe, 'who', case when actor is null then null else bakery_name(actor) end)) as ev
            from took group by owner) x;

  -- 没开通知的人，日志直接标记掉（以后开了通知也不补发旧的）
  update bakery_log l set pushed = true where not l.pushed and l.at < now() - interval '1 day';

  return json_build_object('ready', v_ready, 'steal', v_steal, 'guards',
    (select coalesce(json_object_agg(u, bakery_guard(u::uuid)), '{}'::json)
       from (select distinct (e->>'user_id') as u from json_array_elements(v_steal) e) g));
end;
$$;
revoke all on function public.bakery_push_claim() from public, anon, authenticated;
grant execute on function public.bakery_push_claim() to service_role;
grant select on public.push_subs to service_role;

-- 每 5 分钟叫一次 notify（mode = bakery）。项目地址和 upgrade-06 里的一样
select cron.schedule('budoudou-bakery', '*/5 * * * *', $job$
  select net.http_post(
    url := 'https://rvlpbqztocvsgnhhvmah.supabase.co/functions/v1/notify',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')),
    body := '{"mode":"bakery"}'::jsonb,
    timeout_milliseconds := 30000);
$job$);

-- ============================================================
--  升级 15：昵称（注册时取名、随时改名）
--  用法：Supabase → SQL Editor → 粘贴整个文件 → Run（可以重复运行；要先跑过 upgrade-10）
--
--  · 昵称会显示给其他玩家（排行榜、甜品铺），所以：
--      - 1~16 个字；不能是网址、邮箱、5 位以上连续数字（防止留电话）
--      - 不能冒充官方（budoudou、布兜兜、admin、官方、staff……）
--      - 过滤常见脏话（法 / 英 / 中）
--      - 不能和别人重名（不分大小写）
--  · 没取名的人，别人看到的还是「Budoudou #1A2B」
-- ============================================================

create or replace function public.nickname_check(p text)
returns text language plpgsql immutable as $$
declare v text := lower(coalesce(p, ''));
begin
  if char_length(btrim(v)) < 1 or char_length(v) > 16 then return 'bad_length'; end if;
  if v ~ '(https?|www\.|\.(com|ca|net|org|cn|io)\b|@)' or v ~ '[0-9]{5,}' then return 'bad_name'; end if;
  if v ~ '(budoudou|布兜兜|admin|管理员|官方|客服|staff|support|moderat|officiel|official)' then return 'reserved'; end if;
  if v ~ '(fuck|shit|bitch|cunt|dick|porn|sexy|nazi|hitler|nigg|fag|pute|putain|salope|connard|encul|merde|chienne|bordel|操你|傻逼|妈的|鸡巴|婊|屌|日你|滚蛋|去死)' then return 'bad_name'; end if;
  return 'ok';
end;
$$;

-- 不分大小写不能重名（如果库里已经有重名的，这一步会跳过，不影响其他）
do $$
begin
  create unique index if not exists wallets_nickname_lower_idx on public.wallets (lower(nickname)) where nickname is not null;
exception when unique_violation then
  raise notice '已经有重名的昵称，暂时不加「不能重名」的限制';
end $$;

-- 改名 / 第一次取名
create or replace function public.set_nickname(p_name text)
returns json language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_name text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g')); v_ok text;
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  v_ok := nickname_check(v_name);
  if v_ok <> 'ok' then return json_build_object('status', v_ok); end if;
  if exists (select 1 from wallets where lower(nickname) = lower(v_name) and user_id <> v_uid) then return json_build_object('status', 'taken'); end if;
  insert into wallets (user_id) values (v_uid) on conflict do nothing;
  begin
    update wallets set nickname = v_name where user_id = v_uid;
  exception when unique_violation then return json_build_object('status', 'taken');
  end;
  return json_build_object('status', 'ok', 'nickname', v_name);
end;
$$;
revoke all on function public.set_nickname(text) from public, anon;
grant execute on function public.set_nickname(text) to authenticated;

-- 注册时填的名字：登录后自动用上（只在还没有昵称的时候；重名就在后面加数字）
create or replace function public.claim_nickname(p_name text)
returns json language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_cur text; v_base text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g')); v_try text; r json;
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  select nickname into v_cur from wallets where user_id = v_uid;
  if v_cur is not null then return json_build_object('status', 'ok', 'nickname', v_cur); end if;
  for i in 1..9 loop
    v_try := case when i = 1 then v_base else left(v_base, 14) || ' ' || i end;
    r := set_nickname(v_try);
    if r->>'status' <> 'taken' then return r; end if;
  end loop;
  return json_build_object('status', 'taken');
end;
$$;
revoke all on function public.claim_nickname(text) from public, anon;
grant execute on function public.claim_nickname(text) to authenticated;

create or replace function public.my_nickname()
returns json language sql stable security definer set search_path = public as $$
  select json_build_object('nickname', (select nickname from wallets where user_id = auth.uid()),
                           'fallback', 'Budoudou #' || upper(substr(md5(auth.uid()::text), 1, 4)));
$$;
revoke all on function public.my_nickname() from public, anon;
grant execute on function public.my_nickname() to authenticated;

-- ============================================================
--  升级 16：头像（自己上传的照片 / 选一只布兜兜），换手机也在
--  用法：Supabase → SQL Editor → 粘贴整个文件 → Run（可以重复运行；要先跑过 upgrade-15）
--
--  · 上传的照片存在 Storage 的「avatars」桶里，是私有的：只有本人能看、能改、能删
--    （照片不会给其他玩家看，所以不需要人工审核；其他玩家看到的还是昵称）
--  · 每人一张：<用户编号>/avatar.jpg，最大 500 KB，只收 jpg / png / webp（网站会先缩到 256×256）
--  · wallets.avatar：null = 自动（第一只布兜兜）；'doll:fox' = 选的布兜兜；'upload' = 自己的照片
-- ============================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 524288, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "avatar read own"   on storage.objects;
drop policy if exists "avatar insert own" on storage.objects;
drop policy if exists "avatar update own" on storage.objects;
drop policy if exists "avatar delete own" on storage.objects;
create policy "avatar read own"   on storage.objects for select to authenticated using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatar insert own" on storage.objects for insert to authenticated with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatar update own" on storage.objects for update to authenticated using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatar delete own" on storage.objects for delete to authenticated using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

alter table public.wallets add column if not exists avatar text check (avatar is null or avatar = 'upload' or avatar ~ '^doll:[a-z_]{2,20}$');

create or replace function public.set_avatar(p_avatar text)
returns json language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  if p_avatar is not null and p_avatar <> 'upload' then
    if p_avatar !~ '^doll:[a-z_]{2,20}$' then return json_build_object('status', 'bad'); end if;
    -- 只能选自己收集到的布兜兜
    if not exists (select 1 from cards where activated_by = v_uid and doll_id = substr(p_avatar, 6)) then
      return json_build_object('status', 'not_owned');
    end if;
  end if;
  insert into wallets (user_id) values (v_uid) on conflict do nothing;
  update wallets set avatar = p_avatar where user_id = v_uid;
  return json_build_object('status', 'ok', 'avatar', p_avatar);
end;
$$;
revoke all on function public.set_avatar(text) from public, anon;
grant execute on function public.set_avatar(text) to authenticated;

-- my_nickname 顺便带上头像设置
create or replace function public.my_nickname()
returns json language sql stable security definer set search_path = public as $$
  select json_build_object('nickname', (select nickname from wallets where user_id = auth.uid()),
                           'avatar',   (select avatar   from wallets where user_id = auth.uid()),
                           'fallback', 'Budoudou #' || upper(substr(md5(auth.uid()::text), 1, 4)));
$$;
revoke all on function public.my_nickname() from public, anon;
grant execute on function public.my_nickname() to authenticated;
