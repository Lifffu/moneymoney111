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
