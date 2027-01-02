-- WesternScope: likes and dislikes on reviews.
-- Run this in Supabase Dashboard → SQL Editor → New query → paste → Run.
-- Safe to run more than once.
--
-- Deploy order doesn't matter: the site hides the like and dislike buttons
-- until this table exists.
--
-- One vote per account per review. Who voted is private: the public roles get
-- no access at all, and the server hands the browser only the totals and the
-- viewer's own vote.

create table if not exists public.review_votes (
  review_id   uuid        not null references public.reviews(id) on delete cascade,
  user_id     uuid        not null references auth.users(id) on delete cascade,
  value       smallint    not null check (value in (-1, 1)), -- 1 like, -1 dislike
  created_at  timestamptz not null default now(),
  primary key (review_id, user_id)
);

-- Deleting an account looks votes up by user.
create index if not exists review_votes_user_idx on public.review_votes (user_id);

alter table public.review_votes enable row level security;
-- No policies, no privileges: only the server (service role) touches it.
revoke all on public.review_votes from anon, authenticated;
grant select, insert, update, delete on public.review_votes to service_role;

-- Totals per review, counted in the database so a popular review never means
-- fetching thousands of rows.
create or replace view public.review_vote_totals
with (security_invoker = true)
as
select
  review_id,
  count(*) filter (where value = 1)::int  as likes,
  count(*) filter (where value = -1)::int as dislikes
from public.review_votes
group by review_id;

revoke all on public.review_vote_totals from anon, authenticated;
grant select on public.review_vote_totals to service_role;

-- Let Supabase's API see the new table right away.
notify pgrst, 'reload schema';
