-- ============================================================
--  升级 6：定时任务（布兜兜每天傍晚找你、每月 1 号写信）
--  需要先：跑过 upgrade-05，部署好 Edge Function「notify」，并在 Edge Functions → Secrets 里填好 CRON_SECRET
--  用法：
--    1. 把下面第一句里的「把这里换成你的 CRON_SECRET」换成你在 Secrets 里填的那串（两边要一模一样），
--       只在 SQL Editor 里跑，不要发给任何人
--    2. 整个文件 Run。可以重复运行（同名任务会被更新）
--  想停掉：select cron.unschedule('budoudou-daily'); select cron.unschedule('budoudou-letters');
-- ============================================================
create extension if not exists pg_cron;
create extension if not exists pg_net;

-- 密码存进 Vault（加密保存），定时任务从这里读。已经存过的话这句会报「已存在」，可以跳过
select vault.create_secret('把这里换成你的 CRON_SECRET', 'cron_secret');

-- 每天 23:30 UTC（蒙特利尔冬天 18:30、夏天 19:30）：开了通知的人收到一句它的话
select cron.schedule('budoudou-daily', '30 23 * * *', $job$
  select net.http_post(
    url := 'https://rvlpbqztocvsgnhhvmah.supabase.co/functions/v1/notify',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')),
    body := '{"mode":"daily"}'::jsonb,
    timeout_milliseconds := 60000);
$job$);

-- 每月 1、2、3 号 15:00 UTC：隐藏款 2★ 以上写信（1 号没写完的，2、3 号接着写）
select cron.schedule('budoudou-letters', '0 15 1-3 * *', $job$
  select net.http_post(
    url := 'https://rvlpbqztocvsgnhhvmah.supabase.co/functions/v1/notify',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')),
    body := '{"mode":"letters"}'::jsonb,
    timeout_milliseconds := 150000);
$job$);
