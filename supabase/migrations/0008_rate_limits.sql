-- WesternScope: rate limiting for login, signup, password reset, 2FA and
-- reviews.
-- Run this in Supabase Dashboard → SQL Editor → New query → paste → Run.
--
-- Deploy order doesn't matter: the app lets requests through (and logs an
-- error) if this function doesn't exist yet.
--
-- Why: the app's server talks to Supabase Auth from Vercel's machines, so
-- Supabase's own per-IP limits see Vercel's IPs, not visitors. The app now
-- counts attempts itself, per real visitor IP / email / account, in fixed time
-- windows. Buckets are HMAC hashes (no raw IPs or emails are stored).

create table if not exists public.rate_limits (
  bucket        text        not null,  -- e.g. "login-ip:<hmac>"
  window_start  timestamptz not null,
  hits          integer     not null default 0,
  primary key (bucket, window_start)
);

create index if not exists rate_limits_window_idx
  on public.rate_limits (window_start);

alter table public.rate_limits enable row level security;
-- No policies, no privileges: only the server (service role) touches it.
revoke all on public.rate_limits from anon, authenticated;

-- Count one attempt (or, with p_increment = false, just check) and return how
-- many seconds the caller must wait: 0 means allowed.
create or replace function public.rate_limit_hit(
  p_bucket    text,
  p_window_s  integer,
  p_max       integer,
  p_increment boolean default true
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_start timestamptz :=
    to_timestamp(floor(extract(epoch from now()) / p_window_s) * p_window_s);
  v_hits integer;
begin
  if p_increment then
    insert into rate_limits (bucket, window_start, hits)
    values (p_bucket, v_start, 1)
    on conflict (bucket, window_start)
      do update set hits = rate_limits.hits + 1
    returning hits into v_hits;
  else
    select hits into v_hits
    from rate_limits
    where bucket = p_bucket and window_start = v_start;
    -- The count this attempt WOULD make.
    v_hits := coalesce(v_hits, 0) + 1;
  end if;

  -- Housekeeping: now and then, drop windows older than a day.
  if random() < 0.01 then
    delete from rate_limits where window_start < now() - interval '1 day';
  end if;

  if v_hits > p_max then
    return greatest(
      1,
      ceil(extract(epoch from (v_start + make_interval(secs => p_window_s) - now())))
    )::integer;
  end if;
  return 0;
end;
$$;

revoke execute on function public.rate_limit_hit(text, integer, integer, boolean)
  from public, anon, authenticated;
grant execute on function public.rate_limit_hit(text, integer, integer, boolean)
  to service_role;
