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
