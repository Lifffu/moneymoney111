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
