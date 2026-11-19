-- ============================================================
--  升级 7：长期记忆（它会记住关于你的事）
--  用法：Supabase 后台 → SQL Editor → 粘贴整个文件 → Run（需要先跑过 upgrade-05）。可以重复运行
--
--  · 每聊 10 句，聊天函数会在后台让 AI 把重要的事整理成「它记得的事」：
--    你的昵称、生日、喜欢什么、最近在烦什么、发生过什么、约定过什么……
--  · 不记敏感信息（地址、学校、电话、密码、全名等），AI 会自动跳过
--  · 主人在聊天窗口里能看到它记得什么，也可以让它「全部忘掉」（同时删掉聊天记录）
--  · 每月来信也会用到这些记忆
-- ============================================================
create table if not exists public.chat_memory (
  code       text primary key references public.cards(code),
  user_id    uuid not null,
  memory     text not null default '' check (char_length(memory) <= 3000),
  pending    int  not null default 0,          -- 上次整理之后又聊了几句
  updated_at timestamptz not null default now()
);
alter table public.chat_memory enable row level security;
revoke all on public.chat_memory from anon, authenticated;
grant select on public.chat_memory to authenticated;
grant select, insert, update, delete on public.chat_memory to service_role;
drop policy if exists "own memory" on public.chat_memory;
create policy "own memory" on public.chat_memory for select to authenticated using (user_id = auth.uid());

-- 聊天函数调用：记一下又聊了几句，返回累计数（到 10 就整理一次）
create or replace function public.memory_bump(p_code text, p_uid uuid, p_n int)
returns int language sql security definer set search_path = public as $$
  insert into chat_memory (code, user_id, pending) values (norm_code(p_code), p_uid, p_n)
  on conflict (code) do update set
    pending = case when chat_memory.user_id = excluded.user_id then chat_memory.pending + excluded.pending else excluded.pending end,
    memory  = case when chat_memory.user_id = excluded.user_id then chat_memory.memory else '' end,
    user_id = excluded.user_id
  returning pending;
$$;
revoke all on function public.memory_bump(text, uuid, int) from public, anon, authenticated;
grant execute on function public.memory_bump(text, uuid, int) to service_role;

-- 网站调用：让它全部忘掉（记忆 + 聊天记录）
create or replace function public.forget_chat(p_code text)
returns json language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return json_build_object('status', 'not_signed_in'); end if;
  delete from chat_memory   where code = norm_code(p_code) and user_id = auth.uid();
  delete from chat_messages where code = norm_code(p_code) and user_id = auth.uid();
  return json_build_object('status', 'ok');
end;
$$;
revoke all on function public.forget_chat(text) from public, anon;
grant execute on function public.forget_chat(text) to authenticated;
