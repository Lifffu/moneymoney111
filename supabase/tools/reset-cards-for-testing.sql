-- ============================================================
--  测试用：把卡片恢复成「没激活」
--  ⚠ 正式开卖后千万不要跑「全部重置」，会清空所有顾客的图鉴
--  用法：Supabase → SQL Editor → 只选中要跑的那一段 → Run（选中后只运行选中的部分）
-- ============================================================

-- ① 看看现在有哪些卡被激活了
select code, doll_id, serial, activated_at
from public.cards
where activated_at is not null
order by activated_at;

-- ② 只重置一张卡（把 GPZRGYKN05BG 换成你要重置的卡号；三行里的卡号都要换）
delete from public.chat_messages where code = 'GPZRGYKN05BG';
delete from public.chat_days     where code = 'GPZRGYKN05BG';
delete from public.letters       where code = 'GPZRGYKN05BG';
do $$ begin if to_regclass('public.chat_memory') is not null then delete from public.chat_memory where code = 'GPZRGYKN05BG'; end if; end $$;
update public.cards set merged_into = null where merged_into = 'GPZRGYKN05BG';
update public.cards
   set activated_by = null, activated_at = null, pet_name = null, owner_name = null,
       stars = 1, state = 'active', merged_into = null, love = 0, bg = null, last_fed = null, play_day = null, play_count = 0
 where code = 'GPZRGYKN05BG';

-- ③ 全部重置（只在测试阶段用！会同时清掉聊天记录、来信）
delete from public.chat_messages;
delete from public.chat_days;
delete from public.letters;
do $$ begin if to_regclass('public.chat_memory') is not null then delete from public.chat_memory; end if; end $$;
update public.cards
   set activated_by = null, activated_at = null, pet_name = null, owner_name = null,
       stars = 1, state = 'active', merged_into = null, love = 0, bg = null, last_fed = null, play_day = null, play_count = 0
 where activated_at is not null or state <> 'active' or stars <> 1;

-- ④ 确认：结果是 0 就是全部清空了
select count(*) as activated from public.cards where activated_at is not null;

-- ⑤ 找某一款的卡号来测试（比如找一张没激活的大隐藏）
select code, serial from public.cards
where doll_id = 'secret_sheep' and activated_at is null
limit 3;
