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
