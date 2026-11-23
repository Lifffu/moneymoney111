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
