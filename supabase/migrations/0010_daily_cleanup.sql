-- WesternScope: nightly cleanup of data we no longer need.
-- Run this in Supabase Dashboard → SQL Editor → New query → paste → Run.
-- Safe to run more than once (it updates the same scheduled job).
--
-- Every night this deletes:
--   * sign-in / reset codes that were used or have expired (email_otp)
--   * "remember this device" entries that have expired (trusted_devices)
--   * rate-limit counters older than a day (rate_limits)
-- Accounts, profiles and reviews are never touched.

create or replace function public.cleanup_expired()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  n_codes   int;
  n_devices int;
  n_limits  int;
begin
  delete from email_otp
    where consumed_at is not null or expires_at < now();
  get diagnostics n_codes = row_count;

  delete from trusted_devices
    where expires_at < now();
  get diagnostics n_devices = row_count;

  delete from rate_limits
    where window_start < now() - interval '1 day';
  get diagnostics n_limits = row_count;

  return jsonb_build_object(
    'codes', n_codes,
    'devices', n_devices,
    'rate_limits', n_limits
  );
end;
$$;

revoke execute on function public.cleanup_expired() from public, anon, authenticated;
grant execute on function public.cleanup_expired() to service_role;

-- Supabase's built-in scheduler.
create extension if not exists pg_cron with schema pg_catalog;

-- Every day at 09:17 UTC (about 4 or 5 a.m. in London, Ontario).
-- Scheduling the same job name again just updates it.
select cron.schedule(
  'westernscope-cleanup',
  '17 9 * * *',
  $$select public.cleanup_expired()$$
);

-- Clean up once right now too; the result shows how many rows were removed.
select public.cleanup_expired() as removed_now;
