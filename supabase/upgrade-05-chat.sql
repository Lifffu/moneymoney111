-- ============================================================
--  升级 5：AI 聊天、每月来信、推送通知、贵人效应、宫殿背景
--  用法：Supabase 后台 → SQL Editor → 粘贴整个文件 → Run（需要先跑过 upgrade-04）
--  可以重复运行
--
--  星级规则（想改数字就改 chat_limit 这个函数，改完重新 Run）：
--    · 隐藏款 1★：每天能聊 15 句；收藏证书；乐园宝座；贵人效应
--    · 隐藏款 2★：每天 100 句（upgrade-12 改的，原来 200），用更好的模型；每月 1 号给主人写一封信
--    · 隐藏款 3★：进首页名人堂；解锁「宫殿」背景；现实特权（即将公布）
--    · 普通款 2★：每天能聊 15 句；3★：每天 30 句
--    · 当天聊完了：花 20 积分再聊 5 句，每只每天最多续 3 次（积分不能用钱买，所以费用有上限）
--    · 贵人效应：你有隐藏款时，在乐园里陪其他布兜兜玩，每次亲密度 +3（平时 +2）
--
--  聊天本身由 Edge Function「chat」处理（supabase/functions/chat），它用 service_role 调这里的函数。
--  网站（浏览器）只能读自己的聊天记录和信，不能自己往里写。
-- ============================================================

-- ---------- 每天能聊几句 ----------
create or replace function public.chat_limit(p_doll text, p_stars int)
returns int language sql immutable as $$
  select case
    when p_doll like 'secret%' then case when p_stars >= 2 then 200 else 15 end
    when p_stars >= 3 then 30
    when p_stars >= 2 then 15
    else 0 end;
$$;
-- 用更好的模型（文笔更好）：隐藏款 2★ 以上
create or replace function public.chat_premium(p_doll text, p_stars int)
returns boolean language sql immutable as $$ select p_doll like 'secret%' and p_stars >= 2; $$;

-- ---------- 聊天记录 ----------
create table if not exists public.chat_messages (
  id         bigserial primary key,
  code       text not null references public.cards(code),
  user_id    uuid not null,
  role       text not null check (role in ('user', 'assistant')),
  content    text not null check (char_length(content) <= 2000),
  created_at timestamptz not null default now()
);
create index if not exists chat_messages_code_idx on public.chat_messages (code, id desc);

create table if not exists public.chat_days (
  code text not null references public.cards(code),
  day  date not null,
  n    int  not null default 0,
  primary key (code, day)
);
-- 用积分续聊：bonus = 今天多给的句数，topups = 今天续了几次
alter table public.chat_days add column if not exists bonus  int not null default 0;
alter table public.chat_days add column if not exists topups int not null default 0;

-- ---------- 每月来信 ----------
create table if not exists public.letters (
  id         bigserial primary key,
  code       text not null references public.cards(code),
  user_id    uuid not null,
  month      text not null,              -- 'YYYY-MM'
  lang       text not null default 'fr',
  content    text not null,
  created_at timestamptz not null default now(),
  read_at    timestamptz,
  unique (code, month)
);

-- ---------- 推送订阅（每台手机一条） ----------
create table if not exists public.push_subs (
  endpoint   text primary key,
  user_id    uuid not null,
  p256dh     text not null,
  auth       text not null,
  lang       text not null default 'fr',
  created_at timestamptz not null default now(),
  last_push  date
);

-- 聊天、来信要用到「主人用什么语言」：记在钱包上（网站每次登录会更新）
alter table public.wallets add column if not exists lang text not null default 'fr';

alter table public.chat_messages enable row level security;
alter table public.chat_days     enable row level security;
alter table public.letters       enable row level security;
alter table public.push_subs     enable row level security;
revoke all on public.chat_messages, public.chat_days, public.letters, public.push_subs from anon, authenticated;
grant select on public.chat_messages, public.letters to authenticated;

drop policy if exists "own chat" on public.chat_messages;
create policy "own chat" on public.chat_messages for select to authenticated using (user_id = auth.uid());
drop policy if exists "own letters" on public.letters;
create policy "own letters" on public.letters for select to authenticated using (user_id = auth.uid());

-- ---------- 网站调用：这一只今天还能聊几句 ----------
create or replace function public.chat_status(p_code text)
returns json language plpgsql stable security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); c cards%rowtype; v_lim int; d chat_days%rowtype;
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  select * into c from cards where code = norm_code(p_code) and activated_by = v_uid and state = 'active';
  if not found then return json_build_object('status', 'not_yours'); end if;
  v_lim := chat_limit(c.doll_id, c.stars);
  if v_lim = 0 then return json_build_object('status', 'locked'); end if;
  select * into d from chat_days where code = c.code and day = game_today();
  return json_build_object('status', 'ok', 'left', greatest(0, v_lim + coalesce(d.bonus, 0) - coalesce(d.n, 0)),
    'unlimited', chat_premium(c.doll_id, c.stars), 'topups_left', 3 - coalesce(d.topups, 0));
end;
$$;
revoke all on function public.chat_status(text) from public, anon;
grant execute on function public.chat_status(text) to authenticated;

-- ---------- Edge Function 调用：扣一句额度，返回聊天要用的资料 ----------
create or replace function public.chat_take(p_uid uuid, p_code text)
returns json language plpgsql security definer set search_path = public as $$
declare c cards%rowtype; v_lim int; v_n int; v_lang text;
begin
  select * into c from cards where code = norm_code(p_code) and activated_by = p_uid and state = 'active' for update;
  if not found then return json_build_object('status', 'not_yours'); end if;
  v_lim := chat_limit(c.doll_id, c.stars);
  if v_lim = 0 then return json_build_object('status', 'locked'); end if;
  insert into chat_days (code, day, n) values (c.code, game_today(), 1)
    on conflict (code, day) do update set n = chat_days.n + 1
    where chat_days.n < v_lim + chat_days.bonus
  returning n, v_lim + bonus into v_n, v_lim;
  if v_n is null then return json_build_object('status', 'limit', 'left', 0); end if;
  select lang into v_lang from wallets where user_id = p_uid;
  return json_build_object('status', 'ok', 'code', c.code, 'doll', c.doll_id, 'stars', c.stars, 'love', c.love,
    'pet', c.pet_name, 'me', c.owner_name, 'since', c.activated_at, 'left', v_lim - v_n,
    'premium', chat_premium(c.doll_id, c.stars), 'unlimited', chat_premium(c.doll_id, c.stars));
end;
$$;
-- ---------- 网站调用：花 20 积分，今天再聊 5 句（每只每天最多 3 次） ----------
create or replace function public.chat_topup(p_code text)
returns json language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); c cards%rowtype; v_lim int; d chat_days%rowtype; v_pts int;
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  select * into c from cards where code = norm_code(p_code) and activated_by = v_uid and state = 'active' for update;
  if not found then return json_build_object('status', 'not_yours'); end if;
  v_lim := chat_limit(c.doll_id, c.stars);
  if v_lim = 0 then return json_build_object('status', 'locked'); end if;
  insert into chat_days (code, day) values (c.code, game_today()) on conflict (code, day) do nothing;
  select * into d from chat_days where code = c.code and day = game_today() for update;
  if d.topups >= 3 then return json_build_object('status', 'max'); end if;
  v_pts := add_points(v_uid, -20, 'chat', c.code);
  if v_pts is null then return json_build_object('status', 'not_enough'); end if;
  update chat_days set bonus = bonus + 5, topups = topups + 1 where code = c.code and day = game_today() returning * into d;
  return json_build_object('status', 'ok', 'points', v_pts, 'left', greatest(0, v_lim + d.bonus - d.n), 'topups_left', 3 - d.topups);
end;
$$;
revoke all on function public.chat_topup(text) from public, anon;
grant execute on function public.chat_topup(text) to authenticated;

-- 聊天出错（AI 没回）时把这一句还回去
create or replace function public.chat_refund(p_code text)
returns void language sql security definer set search_path = public as $$
  update chat_days set n = greatest(0, n - 1) where code = norm_code(p_code) and day = game_today();
$$;
revoke all on function public.chat_take(uuid, text) from public, anon, authenticated;
revoke all on function public.chat_refund(text) from public, anon, authenticated;
grant execute on function public.chat_take(uuid, text) to service_role;
grant execute on function public.chat_refund(text) to service_role;
grant select, insert on public.chat_messages, public.letters, public.push_subs to service_role;
grant update, delete on public.letters, public.push_subs to service_role;
grant usage on sequence public.chat_messages_id_seq, public.letters_id_seq to service_role;
grant select on public.cards, public.wallets to service_role;

-- ---------- 网站调用：记住主人的语言 ----------
create or replace function public.set_lang(p_lang text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or p_lang not in ('zh', 'en', 'fr') then return; end if;
  insert into wallets (user_id, lang) values (auth.uid(), p_lang)
    on conflict (user_id) do update set lang = excluded.lang;
  update push_subs set lang = p_lang where user_id = auth.uid();
end;
$$;
revoke all on function public.set_lang(text) from public, anon;
grant execute on function public.set_lang(text) to authenticated;

-- ---------- 网站调用：信已读 ----------
create or replace function public.read_letter(p_id bigint)
returns void language sql security definer set search_path = public as $$
  update letters set read_at = coalesce(read_at, now()) where id = p_id and user_id = auth.uid();
$$;
revoke all on function public.read_letter(bigint) from public, anon;
grant execute on function public.read_letter(bigint) to authenticated;

-- ---------- 网站调用：保存 / 删除推送订阅 ----------
create or replace function public.save_push(p_endpoint text, p_p256dh text, p_auth text, p_lang text)
returns json language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return json_build_object('status', 'not_signed_in'); end if;
  if p_endpoint !~ '^https://' or char_length(p_endpoint) > 1000 then return json_build_object('status', 'bad'); end if;
  insert into push_subs (endpoint, user_id, p256dh, auth, lang)
    values (p_endpoint, auth.uid(), left(p_p256dh, 200), left(p_auth, 100), case when p_lang in ('zh', 'en', 'fr') then p_lang else 'fr' end)
  on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, lang = excluded.lang;
  return json_build_object('status', 'ok');
end;
$$;
create or replace function public.drop_push(p_endpoint text)
returns void language sql security definer set search_path = public as $$
  delete from push_subs where endpoint = p_endpoint and user_id = auth.uid();
$$;
revoke all on function public.save_push(text, text, text, text) from public, anon;
revoke all on function public.drop_push(text) from public, anon;
grant execute on function public.save_push(text, text, text, text) to authenticated;
grant execute on function public.drop_push(text) to authenticated;

-- ---------- 宫殿背景：有 3★ 隐藏款的人自动拥有 ----------
create or replace function public.has_palace(p_uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from cards where activated_by = p_uid and state = 'active' and doll_id like 'secret%' and stars >= 3);
$$;
revoke all on function public.has_palace(uuid) from public, anon, authenticated;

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
    'bgs', coalesce((select json_agg(item) from (
              select item from owned_bgs where user_id = v_uid
              union all select 'bg_palace' where has_palace(v_uid)) b), '[]'::json),
    'patron', exists (select 1 from cards where activated_by = v_uid and state = 'active' and doll_id like 'secret%'),
    'letters', (select count(*) from letters where user_id = v_uid and read_at is null)
  );
end;
$$;
revoke all on function public.game_state() from public, anon;
grant execute on function public.game_state() to authenticated;

create or replace function public.set_bg(p_code text, p_item text)
returns json language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  if p_item is not null and not exists (select 1 from owned_bgs where user_id = v_uid and item = p_item)
     and not (p_item = 'bg_palace' and has_palace(v_uid)) then
    return json_build_object('status', 'not_owned');
  end if;
  update cards set bg = p_item where code = norm_code(p_code) and activated_by = v_uid and state = 'active';
  if not found then return json_build_object('status', 'not_yours'); end if;
  return json_build_object('status', 'ok', 'bg', p_item);
end;
$$;
revoke all on function public.set_bg(text, text) from public, anon;
grant execute on function public.set_bg(text, text) to authenticated;

-- ---------- 贵人效应：有隐藏款在乐园里，陪别的布兜兜玩每次 +3 ----------
create or replace function public.play_with(p_code text)
returns json language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_code text := norm_code(p_code); c cards%rowtype; v_today date := game_today(); v_gain int := 2;
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  select * into c from cards where code = v_code and activated_by = v_uid and state = 'active' for update;
  if not found then return json_build_object('status', 'not_yours'); end if;
  if c.play_day = v_today and c.play_count >= 6 then return json_build_object('status', 'tired', 'love', c.love); end if;
  if c.doll_id not like 'secret%' and exists (select 1 from cards where activated_by = v_uid and state = 'active' and doll_id like 'secret%') then
    v_gain := 3;
  end if;
  update cards set
      love = love + v_gain,
      play_count = case when play_day = v_today then play_count + 1 else 1 end,
      play_day = v_today
   where code = v_code returning * into c;
  return json_build_object('status', 'ok', 'love', c.love, 'left', 6 - c.play_count, 'gained', v_gain);
end;
$$;
revoke all on function public.play_with(text) from public, anon;
grant execute on function public.play_with(text) to authenticated;

-- ---------- 每月来信 / 每日推送要找的人（给 Edge Function「notify」用） ----------
create or replace function public.letter_targets(p_month text)
returns table (code text, user_id uuid, doll_id text, stars int, pet_name text, owner_name text, love int, since timestamptz, lang text)
language sql stable security definer set search_path = public as $$
  select c.code, c.activated_by, c.doll_id, c.stars, c.pet_name, c.owner_name, c.love, c.activated_at, coalesce(w.lang, 'fr')
    from cards c left join wallets w on w.user_id = c.activated_by
   where c.state = 'active' and chat_premium(c.doll_id, c.stars)
     and not exists (select 1 from letters l where l.code = c.code and l.month = p_month);
$$;
create or replace function public.push_targets()
returns table (endpoint text, p256dh text, auth text, lang text, user_id uuid, doll_id text, pet_name text, stars int)
language sql stable security definer set search_path = public as $$
  -- 每个订阅挑这个人最「高级」的一只（隐藏款优先，然后星级、亲密度）
  select s.endpoint, s.p256dh, s.auth, s.lang, s.user_id, t.doll_id, t.pet_name, t.stars
    from push_subs s
    join lateral (
      select c.doll_id, c.pet_name, c.stars from cards c
       where c.activated_by = s.user_id and c.state = 'active'
       order by (c.doll_id like 'secret%') desc, c.stars desc, c.love desc limit 1) t on true
   where s.last_push is distinct from game_today();
$$;
revoke all on function public.letter_targets(text) from public, anon, authenticated;
revoke all on function public.push_targets() from public, anon, authenticated;
grant execute on function public.letter_targets(text), public.push_targets() to service_role;

-- ---------- 激活：新卡一律从 1★、正常状态开始（修复：测试时合成过又重置的卡，重新激活后不显示） ----------
create or replace function public.activate_card(p_code text)
returns json language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_code text := norm_code(p_code);
  v_doll text; v_owner uuid; v_at timestamptz; v_rank json; v_pts int;
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  -- 新激活的卡从头开始：之前测试时留下的星级、合成、亲密度等一律清空
  update cards set activated_by = v_uid, activated_at = now(),
         stars = 1, state = 'active', merged_into = null, love = 0, bg = null, last_fed = null,
         play_day = null, play_count = 0, pet_name = null, owner_name = null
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
-- 已经出问题的卡（没合成在别的卡里、却标着 merged 之类）：恢复成正常
update public.cards c set state = 'active', merged_into = null
 where c.state = 'merged' and (c.merged_into is null or not exists (
   select 1 from public.cards t where t.code = c.merged_into and t.activated_by = c.activated_by));
