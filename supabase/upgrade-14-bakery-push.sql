-- ============================================================
--  升级 14：甜品铺推送提醒（甜点烤好了 / 有人偷吃 / 布兜兜抓到小偷）
--  需要先：跑过 upgrade-06（定时任务 + CRON_SECRET）和 upgrade-13（甜品铺）；
--          Edge Function「notify」换成新版本（supabase/functions/dist/notify/index.ts）
--  用法：SQL Editor → 粘贴整个文件 → Run（可以重复运行）
--  每 5 分钟检查一次。只提醒开了通知的人。
--  防打扰：被偷吃 / 抓小偷的提醒，每个人 30 分钟最多一条（这段时间里的合并成一条）；晚上 22:00 到早上 8:00（蒙特利尔时间）不发，攒到早上
--  想停掉：select cron.unschedule('budoudou-bakery');
-- ============================================================

alter table public.bakery_slots add column if not exists notified boolean not null default false;
alter table public.bakery_log   add column if not exists pushed   boolean not null default false;
-- 升级以前的旧记录不再补发
update public.bakery_log set pushed = true where not pushed and at < now() - interval '10 minutes';

create table if not exists public.bakery_push_state (
  user_id         uuid primary key references auth.users(id) on delete cascade,
  last_steal_push timestamptz
);
alter table public.bakery_push_state enable row level security;
revoke all on public.bakery_push_state from anon, authenticated;

-- 给 notify 用：一次领走要发的提醒（领走的同时标记好，不会重复发）
create or replace function public.bakery_push_claim()
returns json language plpgsql security definer set search_path = public as $$
declare v_ready json; v_steal json; v_hour int := extract(hour from now() at time zone 'America/Toronto');
begin
  if v_hour >= 22 or v_hour < 8 then return json_build_object('ready', '[]'::json, 'steal', '[]'::json, 'quiet', true); end if;

  -- 甜点烤好了：每个人一条，列出烤好的甜点
  with done as (
    update bakery_slots s set notified = true
     where not s.notified and s.ready_at <= now()
       and exists (select 1 from push_subs p where p.user_id = s.user_id)
    returning s.user_id, s.recipe)
  select coalesce(json_agg(json_build_object('user_id', user_id, 'recipes', recipes)), '[]'::json) into v_ready
    from (select user_id, json_agg(recipe) as recipes from done group by user_id) x;

  -- 被偷吃 / 抓到小偷：30 分钟内最多一条
  with who as (
    select distinct l.owner from bakery_log l
     where not l.pushed and l.kind in ('steal', 'caught')
       and exists (select 1 from push_subs p where p.user_id = l.owner)
       and coalesce((select last_steal_push from bakery_push_state b where b.user_id = l.owner), 'epoch') < now() - interval '30 minutes'
  ), took as (
    update bakery_log l set pushed = true from who
     where l.owner = who.owner and not l.pushed and l.kind in ('steal', 'caught')
    returning l.owner, l.kind, l.recipe, l.actor
  ), mark as (
    insert into bakery_push_state (user_id, last_steal_push) select owner, now() from who
    on conflict (user_id) do update set last_steal_push = excluded.last_steal_push
    returning user_id
  )
  select coalesce(json_agg(json_build_object('user_id', owner, 'events', ev)), '[]'::json) into v_steal
    from (select owner, json_agg(json_build_object('kind', kind, 'recipe', recipe, 'who', case when actor is null then null else bakery_name(actor) end)) as ev
            from took group by owner) x;

  -- 没开通知的人，日志直接标记掉（以后开了通知也不补发旧的）
  update bakery_log l set pushed = true where not l.pushed and l.at < now() - interval '1 day';

  return json_build_object('ready', v_ready, 'steal', v_steal, 'guards',
    (select coalesce(json_object_agg(u, bakery_guard(u::uuid)), '{}'::json)
       from (select distinct (e->>'user_id') as u from json_array_elements(v_steal) e) g));
end;
$$;
revoke all on function public.bakery_push_claim() from public, anon, authenticated;
grant execute on function public.bakery_push_claim() to service_role;
grant select on public.push_subs to service_role;

-- 每 5 分钟叫一次 notify（mode = bakery）。项目地址和 upgrade-06 里的一样
select cron.schedule('budoudou-bakery', '*/5 * * * *', $job$
  select net.http_post(
    url := 'https://rvlpbqztocvsgnhhvmah.supabase.co/functions/v1/notify',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')),
    body := '{"mode":"bakery"}'::jsonb,
    timeout_milliseconds := 30000);
$job$);
