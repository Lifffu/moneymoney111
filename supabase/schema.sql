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
