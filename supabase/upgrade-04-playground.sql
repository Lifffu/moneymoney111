-- ============================================================
--  升级 4：乐园
--  用法：Supabase 后台 → SQL Editor → 粘贴整个文件 → Run（需要先跑过 upgrade-03）
--  可以重复运行
--
--  改动：
--    · 玩具改成「买一次，永久放在乐园里」（毛线球 80、泡泡 80、风筝 150）
--    · 在乐园里摸它 / 陪它玩：每次 +2 亲密度，每只每天最多 6 次（不花积分）
--    · 吃的还是一次性的：喂一次花一次积分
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
