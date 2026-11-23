-- ============================================================
--  升级 15：昵称（注册时取名、随时改名）
--  用法：Supabase → SQL Editor → 粘贴整个文件 → Run（可以重复运行；要先跑过 upgrade-10）
--
--  · 昵称会显示给其他玩家（排行榜、甜品铺），所以：
--      - 1~16 个字；不能是网址、邮箱、5 位以上连续数字（防止留电话）
--      - 不能冒充官方（budoudou、布兜兜、admin、官方、staff……）
--      - 过滤常见脏话（法 / 英 / 中）
--      - 不能和别人重名（不分大小写）
--  · 没取名的人，别人看到的还是「Budoudou #1A2B」
-- ============================================================

create or replace function public.nickname_check(p text)
returns text language plpgsql immutable as $$
declare v text := lower(coalesce(p, ''));
begin
  if char_length(btrim(v)) < 1 or char_length(v) > 16 then return 'bad_length'; end if;
  if v ~ '(https?|www\.|\.(com|ca|net|org|cn|io)\b|@)' or v ~ '[0-9]{5,}' then return 'bad_name'; end if;
  if v ~ '(budoudou|布兜兜|admin|管理员|官方|客服|staff|support|moderat|officiel|official)' then return 'reserved'; end if;
  if v ~ '(fuck|shit|bitch|cunt|dick|porn|sexy|nazi|hitler|nigg|fag|pute|putain|salope|connard|encul|merde|chienne|bordel|操你|傻逼|妈的|鸡巴|婊|屌|日你|滚蛋|去死)' then return 'bad_name'; end if;
  return 'ok';
end;
$$;

-- 不分大小写不能重名（如果库里已经有重名的，这一步会跳过，不影响其他）
do $$
begin
  create unique index if not exists wallets_nickname_lower_idx on public.wallets (lower(nickname)) where nickname is not null;
exception when unique_violation then
  raise notice '已经有重名的昵称，暂时不加「不能重名」的限制';
end $$;

-- 改名 / 第一次取名
create or replace function public.set_nickname(p_name text)
returns json language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_name text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g')); v_ok text;
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  v_ok := nickname_check(v_name);
  if v_ok <> 'ok' then return json_build_object('status', v_ok); end if;
  if exists (select 1 from wallets where lower(nickname) = lower(v_name) and user_id <> v_uid) then return json_build_object('status', 'taken'); end if;
  insert into wallets (user_id) values (v_uid) on conflict do nothing;
  begin
    update wallets set nickname = v_name where user_id = v_uid;
  exception when unique_violation then return json_build_object('status', 'taken');
  end;
  return json_build_object('status', 'ok', 'nickname', v_name);
end;
$$;
revoke all on function public.set_nickname(text) from public, anon;
grant execute on function public.set_nickname(text) to authenticated;

-- 注册时填的名字：登录后自动用上（只在还没有昵称的时候；重名就在后面加数字）
create or replace function public.claim_nickname(p_name text)
returns json language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_cur text; v_base text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g')); v_try text; r json;
begin
  if v_uid is null then return json_build_object('status', 'not_signed_in'); end if;
  select nickname into v_cur from wallets where user_id = v_uid;
  if v_cur is not null then return json_build_object('status', 'ok', 'nickname', v_cur); end if;
  for i in 1..9 loop
    v_try := case when i = 1 then v_base else left(v_base, 14) || ' ' || i end;
    r := set_nickname(v_try);
    if r->>'status' <> 'taken' then return r; end if;
  end loop;
  return json_build_object('status', 'taken');
end;
$$;
revoke all on function public.claim_nickname(text) from public, anon;
grant execute on function public.claim_nickname(text) to authenticated;

create or replace function public.my_nickname()
returns json language sql stable security definer set search_path = public as $$
  select json_build_object('nickname', (select nickname from wallets where user_id = auth.uid()),
                           'fallback', 'Budoudou #' || upper(substr(md5(auth.uid()::text), 1, 4)));
$$;
revoke all on function public.my_nickname() from public, anon;
grant execute on function public.my_nickname() to authenticated;
