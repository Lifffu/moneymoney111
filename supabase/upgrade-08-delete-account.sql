-- ============================================================
--  升级 08：用户自己删除账号（App Store 5.1.1(v)、Google Play 都要求 App 里能删账号）
--  用法：Supabase → SQL Editor → 粘贴整个文件 → Run（可以重复运行）
--
--  删账号会：
--   · 把这个人激活过的卡全部「放回去」（恢复成没激活，名字、星级、背景都清掉），
--     这样玩偶送人或转卖后，新主人可以重新激活
--   · 删掉聊天记录、每日计数、来信、长期记忆、推送订阅
--   · 删掉登录账号本身；钱包、积分记录、背景、优惠券跟着自动删除（外键 on delete cascade）
-- ============================================================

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
