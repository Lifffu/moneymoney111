-- ============================================================
--  升级 16：头像（自己上传的照片 / 选一只布兜兜），换手机也在
--  用法：Supabase → SQL Editor → 粘贴整个文件 → Run（可以重复运行；要先跑过 upgrade-15）
--
--  · 上传的照片存在 Storage 的「avatars」桶里，是私有的：只有本人能看、能改、能删
--    （照片不会给其他玩家看，所以不需要人工审核；其他玩家看到的还是昵称）
--  · 每人一张：<用户编号>/avatar.jpg，最大 500 KB，只收 jpg / png / webp（网站会先缩到 256×256）
--  · wallets.avatar：null = 自动（第一只布兜兜）；'doll:fox' = 选的布兜兜；'upload' = 自己的照片
-- ============================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 524288, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "avatar read own"   on storage.objects;
drop policy if exists "avatar insert own" on storage.objects;
drop policy if exists "avatar update own" on storage.objects;
drop policy if exists "avatar delete own" on storage.objects;
create policy "avatar read own"   on storage.objects for select to authenticated using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatar insert own" on storage.objects for insert to authenticated with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatar update own" on storage.objects for update to authenticated using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatar delete own" on storage.objects for delete to authenticated using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

alter table public.wallets add column if not exists avatar text check (avatar is null or avatar = 'upload' or avatar ~ '^doll:[a-z_]{2,20}$');

create or replace function public.set_avatar(p_avatar text)
returns json language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  if p_avatar is not null and p_avatar <> 'upload' then
    if p_avatar !~ '^doll:[a-z_]{2,20}$' then return json_build_object('status', 'bad'); end if;
    -- 只能选自己收集到的布兜兜
    if not exists (select 1 from cards where activated_by = v_uid and doll_id = substr(p_avatar, 6)) then
      return json_build_object('status', 'not_owned');
    end if;
  end if;
  insert into wallets (user_id) values (v_uid) on conflict do nothing;
  update wallets set avatar = p_avatar where user_id = v_uid;
  return json_build_object('status', 'ok', 'avatar', p_avatar);
end;
$$;
revoke all on function public.set_avatar(text) from public, anon;
grant execute on function public.set_avatar(text) to authenticated;

-- my_nickname 顺便带上头像设置
create or replace function public.my_nickname()
returns json language sql stable security definer set search_path = public as $$
  select json_build_object('nickname', (select nickname from wallets where user_id = auth.uid()),
                           'avatar',   (select avatar   from wallets where user_id = auth.uid()),
                           'fallback', 'Budoudou #' || upper(substr(md5(auth.uid()::text), 1, 4)));
$$;
revoke all on function public.my_nickname() from public, anon;
grant execute on function public.my_nickname() to authenticated;
