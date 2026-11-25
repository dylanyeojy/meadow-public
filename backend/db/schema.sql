-- Meadow database schema, run in the Supabase SQL editor one section at a time.
-- Record isolation (NF002, REQ_F002): every table has RLS on, owner-only
-- policies for the authenticated role, and explicit least-privilege grants.
-- New tables are not exposed to the Data API automatically, so the grants
-- are what let the backend (using the user's own token) reach them at all.
-- anon gets nothing: a signed-out request can read or write no table.

-- ============================================================
-- profiles: one row per user, keyed on the Supabase Auth uid.
-- Created by the backend on the first PATCH /profile at onboarding
-- step 2, with the user's own token (OPEN-10).
-- ============================================================
create table public.profiles (
  user_id           uuid primary key references auth.users (id) on delete cascade,
  name              text        not null,
  university        text,
  course            text,
  year_of_study     text,
  encrypted_api_key text,                       -- never plaintext, never returned (NF002)
  reminder_config   jsonb       not null
    default '{"enabled": false, "times": [], "days": [0, 0, 0, 0, 0, 0, 0]}'::jsonb,
  created_at        timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy profiles_select on public.profiles
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy profiles_insert on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy profiles_update on public.profiles
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- No delete policy or grant: account deletion is DELETE /account, where the
-- backend removes the auth.users row with the service role and the
-- cascade does the rest.
revoke all on public.profiles from anon, authenticated;
grant select, insert, update on public.profiles to authenticated;

-- ============================================================
-- check_ins: one row per check-in, saved whatever the outcome
-- (REQ_F309). Past entries can be deleted (§3.3.8) but never edited;
-- the backend updates only the pipeline columns.
-- ============================================================
create table public.check_ins (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null references public.profiles (user_id) on delete cascade,
  created_at           timestamptz not null default now(),

  -- The four ratings, stored as the user entered them, 5 best on all four
  -- (anxiety runs tense 1 to calm 5, CP-52). Reverse coding happens at
  -- routing time and is never stored.
  mood                 smallint not null check (mood between 1 and 5),
  sleep_quality        smallint not null check (sleep_quality between 1 and 5),
  anxiety              smallint not null check (anxiety between 1 and 5),
  social_connectedness smallint not null check (social_connectedness between 1 and 5),

  journal_text         text not null,
  template_used        text,                    -- null when free-form (the default)

  -- Pipeline output. All null when classification failed (REQ_F311).
  -- Never returned to the app.
  classification_label text check (classification_label in
                         ('Normal', 'Anxiety', 'Depression', 'Suicidal')),
  class_probabilities  jsonb,                   -- full distribution, all four classes
  distress_score       real,
  route                text check (route in ('standard', 'heightened', 'crisis')),

  llm_response         text                     -- null means retryable (REQ_F312)
);

create index check_ins_user_created_idx
  on public.check_ins (user_id, created_at desc);

alter table public.check_ins enable row level security;

create policy check_ins_select on public.check_ins
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy check_ins_insert on public.check_ins
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy check_ins_update on public.check_ins
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy check_ins_delete on public.check_ins
  for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.check_ins from anon, authenticated;
grant select, insert, update, delete on public.check_ins to authenticated;

-- ============================================================
-- memories: one atomic fact per row, insert and archive only.
-- The LLM never rewrites stored text; the user may edit it.
-- ============================================================
create table public.memories (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (user_id) on delete cascade,
  fact_text  text not null,
  category   text not null check (category in ('durable', 'temporary')),
  status     text not null default 'active' check (status in ('active', 'historical')),
  created_at timestamptz not null default now(),
  -- Moves on insert, reaffirm, user edit and restore, never on archive (CP-48).
  updated_at timestamptz not null default now(),
  -- Dated temporary facts only (CP-48).
  expires_on date check (expires_on is null or category = 'temporary')
);

-- Serves both tabs (active and historical) and the active-fact fetch on
-- every check-in, and indexes the foreign key for the cascade.
create index memories_user_status_updated_idx
  on public.memories (user_id, status, updated_at desc);

alter table public.memories enable row level security;

create policy memories_select on public.memories
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy memories_insert on public.memories
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy memories_update on public.memories
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Only historical facts can be deleted (CP-53): an active fact is archived first.
create policy memories_delete on public.memories
  for delete to authenticated
  using ((select auth.uid()) = user_id and status = 'historical');

revoke all on public.memories from anon, authenticated;
grant select, insert, update, delete on public.memories to authenticated;

-- ============================================================
-- dass21_results: structurally separate from the MentalBERT
-- pipeline. Scores are the raw subscale sums, 0 to 21; doubling
-- and the band are derived on read, never stored.
-- ============================================================
create table public.dass21_results (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references public.profiles (user_id) on delete cascade,
  created_at       timestamptz not null default now(),
  depression_score smallint not null check (depression_score between 0 and 21),
  anxiety_score    smallint not null check (anxiety_score between 0 and 21),
  stress_score     smallint not null check (stress_score between 0 and 21),
  ai_response      text                       -- null means retryable (DASS-6)
);

create index dass21_results_user_created_idx
  on public.dass21_results (user_id, created_at desc);

alter table public.dass21_results enable row level security;

create policy dass21_results_select on public.dass21_results
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy dass21_results_insert on public.dass21_results
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

-- Only to fill in ai_response, on first generation or retry.
create policy dass21_results_update on public.dass21_results
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- No delete: the app offers no way to delete a result.
revoke all on public.dass21_results from anon, authenticated;
grant select, insert, update on public.dass21_results to authenticated;

-- ============================================================
-- quotes: every quote belongs to a user. The starter set is copied
-- into the user's own rows when the backend creates the profile
-- (OPEN-3), so every quote can be edited and removed as drawn.
-- ============================================================
create table public.quotes (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (user_id) on delete cascade,
  quote_text text not null,
  created_at timestamptz not null default now()
);

create index quotes_user_created_idx
  on public.quotes (user_id, created_at);

alter table public.quotes enable row level security;

create policy quotes_select on public.quotes
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy quotes_insert on public.quotes
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy quotes_update on public.quotes
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy quotes_delete on public.quotes
  for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.quotes from anon, authenticated;
grant select, insert, update, delete on public.quotes to authenticated;

-- ============================================================
-- Supabase's "automatic RLS" project setting adds the event trigger
-- function public.rls_auto_enable() as SECURITY DEFINER, executable by
-- everyone. The event trigger keeps firing without these grants, so
-- nobody needs to call it directly.
-- ============================================================
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
