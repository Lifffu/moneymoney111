-- ============================================================
--  升级 2：隐藏款专属功能（编号、取名字）
--  用法：Supabase 后台 → SQL Editor → 粘贴整个文件 → Run
--  可以重复运行，不会影响已经激活的卡
--  （schema.sql 末尾也包含了同样的内容，新项目只跑 schema.sql 就够了）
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
