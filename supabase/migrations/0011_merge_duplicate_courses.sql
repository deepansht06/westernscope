-- WesternScope: one listing per course ("COMPSCI 1027A" + "COMPSCI 1027A/B")
-- Run this in Supabase Dashboard → SQL Editor → New query → paste → Run.
--
-- DEPLOY ORDER: deploy the matching code first (it redirects old "1027A"
-- links to "1027A/B"), then run this.
--
-- Why: the first calendar scrape stored COMPSCI courses as "1027A/B". The
-- registrar export calls the same courses "1027A", so the import added them a
-- second time. This keeps the registrar's row (it has antirequisites, hours
-- and campuses), gives it the calendar's "A/B" code, and moves any reviews
-- over before removing the other row. Safe to run more than once.

begin;

create temp table dup on commit drop as
select s.id as old_id, k.id as keep_id, s.code as code
from public.courses s
join public.courses k
  on k.code = regexp_replace(s.code, '(\d[A-Z])/[A-Z]$', '\1')
where s.code ~ '\d[A-Z]/[A-Z]$';

-- Someone who reviewed both listings keeps their most recent review.
delete from public.reviews r
using dup d, public.reviews other
where other.user_id = r.user_id
  and (
    (r.course_id = d.old_id and other.course_id = d.keep_id
      and other.updated_at >= r.updated_at)
    or
    (r.course_id = d.keep_id and other.course_id = d.old_id
      and other.updated_at > r.updated_at)
  );

-- Moving a review shouldn't mark it as edited.
alter table public.reviews disable trigger reviews_set_updated_at;
update public.reviews r set course_id = d.keep_id
from dup d where r.course_id = d.old_id;
alter table public.reviews enable trigger reviews_set_updated_at;

insert into public.course_professors (course_id, professor_id)
select d.keep_id, cp.professor_id
from public.course_professors cp join dup d on cp.course_id = d.old_id
on conflict do nothing;

delete from public.courses c using dup d where c.id = d.old_id;
update public.courses c set code = d.code from dup d where c.id = d.keep_id;

-- "1027A" and "1027A/B" can never both exist again.
create unique index if not exists courses_one_listing_idx
  on public.courses (regexp_replace(code, '(\d[A-Z])/[A-Z]$', '\1'));

commit;
