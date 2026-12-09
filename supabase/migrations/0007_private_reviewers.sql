-- WesternScope: keep reviewers private and route all review writes through
-- the server.
-- Run this in Supabase Dashboard → SQL Editor → New query → paste → Run.
--
-- DEPLOY ORDER: deploy the matching code FIRST (it no longer reads user_id
-- with the public key and writes reviews with the server-side key), THEN run
-- this. The new code works before and after this migration; the old code
-- breaks after it.
--
-- Why:
--   1. With the public (publishable) key anyone could read reviews.user_id and
--      group every review by its author. Public roles now get every column
--      EXCEPT user_id. The server reads "my reviews" with the service-role key.
--   2. Write policies let any signed-in user insert/update/delete their own
--      reviews straight through Supabase's API, which skipped the emailed 2FA
--      step (that's checked by the app, not the database). Public roles now
--      have no write access at all; the app's server actions check the session
--      and 2FA, then write with the service-role key.

-- ============================================================================
-- reviews: column-limited read, no writes for public roles
-- ============================================================================
revoke all on public.reviews from anon, authenticated;

grant select (
  id, course_id, professor_id, liked, useful, difficulty, text, tags,
  created_at, updated_at
) on public.reviews to anon, authenticated;

drop policy if exists "reviews_insert_own" on public.reviews;
drop policy if exists "reviews_insert_own_uwo" on public.reviews;
drop policy if exists "reviews_update_own" on public.reviews;
drop policy if exists "reviews_delete_own" on public.reviews;
-- "reviews_select_public" stays: rows are public, the author column is not.

-- Same limit as the review form (2000 characters), enforced in the database.
-- NOT VALID: applies to new and edited rows without rechecking old ones.
alter table public.reviews
  drop constraint if exists reviews_text_length;
alter table public.reviews
  add constraint reviews_text_length
  check (text is null or char_length(text) <= 2000) not valid;

-- ============================================================================
-- 2FA tables: belt and braces. RLS with no policies already blocks the
-- public roles; this removes their table privileges too.
-- ============================================================================
revoke all on public.email_otp from anon, authenticated;
revoke all on public.trusted_devices from anon, authenticated;

-- ============================================================================
-- profiles: the app never edits a profile, so drop the self-update policy
-- (it let users rewrite the stored email copy through the API).
-- ============================================================================
drop policy if exists "profiles_update_own" on public.profiles;
revoke insert, update, delete, truncate on public.profiles from anon, authenticated;
