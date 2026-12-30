-- Courses the superadmin adds from the portal. The built-in ones stay in data/courses.ts; lib/courses.ts
-- joins the two lists. Other tables keep referring to a course by its slug, which never changes.
create table courses (
  slug text primary key,
  abbr text not null,
  name_en text not null,
  name_hi text not null default '',
  category text not null check (category in ('it', 'vocational', 'teacher', 'allied')),
  years smallint not null check (years between 1 and 3),
  eligibility_en text not null,
  eligibility_hi text not null default '',
  summary_en text not null default '',
  summary_hi text not null default '',
  created_at timestamptz not null default now()
);
create unique index courses_name_years_key on courses (lower(name_en), years);

alter table courses enable row level security;
revoke all on courses from anon, authenticated;
grant select, insert, update, delete on courses to service_role;
