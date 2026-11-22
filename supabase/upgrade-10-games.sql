-- ============================================================
--  升级 10：乐园小游戏（叠叠乐、接零食）+ 排行榜 + 每日事件奖励
--  用法：Supabase → SQL Editor → 粘贴整个文件 → Run（可以重复运行）
--
--  防刷：分数是手机上算的，所以
--    · 每个游戏有分数上限（超了直接不收）
--    · 玩游戏得的积分每天最多 30 分（打很多局也一样）
--    · 每日事件奖励每天只能领一次，日期以服务器为准
-- ============================================================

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
