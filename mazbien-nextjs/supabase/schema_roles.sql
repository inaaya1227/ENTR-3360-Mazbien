-- Client and consultant profiles, plus consultant review.
-- Additive and safe to re-run. Uses IF NOT EXISTS and skips objects that are
-- already there. Drops nothing. Does not change the existing client policies.

-- One profile row per account. New accounts are clients.
-- Nobody gets insert or update permission here, so the API cannot change a role.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'client' check (role in ('client', 'consultant')),
  created_at timestamptz default now()
);

alter table public.profiles enable row level security;

revoke all on table public.profiles from public, anon, authenticated;
grant select on table public.profiles to authenticated;

do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'profiles'
      and policyname = 'profiles_select_own'
  ) then
    create policy "profiles_select_own"
      on public.profiles
      for select
      to authenticated
      using (id = auth.uid());
  end if;
end $$;

-- After a sign-up, add a client profile. A failure here is logged and ignored
-- so it cannot block the sign-up. Sign-in does not insert a user, so it does not fire this.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  begin
    insert into public.profiles (id, role)
    values (new.id, 'client')
    on conflict (id) do nothing;
  exception
    when others then
      raise warning 'Could not create a profile for %: %', new.id, sqlerrm;
  end;
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon;

do $$
begin
  if not exists (
    select 1
    from pg_trigger
    where tgname = 'profiles_for_new_user'
      and tgrelid = 'auth.users'::regclass
      and not tgisinternal
  ) then
    create trigger profiles_for_new_user
      after insert on auth.users
      for each row
      execute function public.handle_new_user();
  end if;
end $$;

-- Existing accounts get a client profile too. Rows already present are left as they are.
insert into public.profiles (id, role)
select users.id, 'client'
from auth.users as users
where not exists (
  select 1
  from public.profiles as profiles
  where profiles.id = users.id
);

-- True only when the signed-in user's profile says consultant.
-- Security definer lets this read the profile even from inside other policies.
create or replace function public.is_consultant()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'consultant'
  );
$$;

revoke all on function public.is_consultant() from public, anon;
grant execute on function public.is_consultant() to authenticated;

-- Review bookkeeping. These columns are new and nullable.
alter table public.assessments
  add column if not exists reviewed_by uuid;

alter table public.assessments
  add column if not exists reviewed_at timestamptz;

alter table public.assessments
  add column if not exists review_note text;

-- The status column currently accepts any text. If it has no check yet, limit it
-- to the values already used plus approved and changes_requested.
do $$
begin
  if not exists (
    select 1
    from pg_constraint as constraints
    join pg_attribute as attributes
      on attributes.attrelid = constraints.conrelid
     and attributes.attnum = any (constraints.conkey)
    where constraints.conrelid = 'public.assessments'::regclass
      and constraints.contype = 'c'
      and attributes.attname = 'status'
  ) then
    alter table public.assessments
      add constraint assessments_status_check
      check (
        status is null
        or status in (
          'draft',
          'in_review',
          'sent_for_review',
          'approved',
          'changes_requested'
        )
      );
  end if;
end $$;

-- A consultant may read submitted assessments. Drafts stay private to the owner.
-- These are new select policies. The existing owner policies are not replaced.
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'assessments' and policyname = 'consultants_read_submitted_assessments'
  ) then
    create policy "consultants_read_submitted_assessments"
      on public.assessments
      for select
      to authenticated
      using (public.is_consultant() and status is distinct from 'draft');
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'roles' and policyname = 'consultants_read_submitted_roles'
  ) then
    create policy "consultants_read_submitted_roles"
      on public.roles
      for select
      to authenticated
      using (
        public.is_consultant()
        and exists (
          select 1
          from public.assessments as assessments
          where assessments.id = roles.assessment_id
            and assessments.status is distinct from 'draft'
        )
      );
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'followup_answers' and policyname = 'consultants_read_submitted_followups'
  ) then
    create policy "consultants_read_submitted_followups"
      on public.followup_answers
      for select
      to authenticated
      using (
        public.is_consultant()
        and exists (
          select 1
          from public.assessments as assessments
          where assessments.id = followup_answers.assessment_id
            and assessments.status is distinct from 'draft'
        )
      );
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'assessment_addons' and policyname = 'consultants_read_submitted_assessment_addons'
  ) then
    create policy "consultants_read_submitted_assessment_addons"
      on public.assessment_addons
      for select
      to authenticated
      using (
        public.is_consultant()
        and exists (
          select 1
          from public.assessments as assessments
          where assessments.id = assessment_addons.assessment_id
            and assessments.status is distinct from 'draft'
        )
      );
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'payments' and policyname = 'consultants_read_submitted_payments'
  ) then
    create policy "consultants_read_submitted_payments"
      on public.payments
      for select
      to authenticated
      using (
        public.is_consultant()
        and exists (
          select 1
          from public.assessments as assessments
          where assessments.id = payments.assessment_id
            and assessments.status is distinct from 'draft'
        )
      );
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'scheduled_sessions' and policyname = 'consultants_read_submitted_scheduled_sessions'
  ) then
    create policy "consultants_read_submitted_scheduled_sessions"
      on public.scheduled_sessions
      for select
      to authenticated
      using (
        public.is_consultant()
        and exists (
          select 1
          from public.assessments as assessments
          where assessments.id = scheduled_sessions.assessment_id
            and assessments.status is distinct from 'draft'
        )
      );
  end if;
end $$;

-- Block a client from approving an assessment or editing the review columns.
-- A consultant is allowed through. Existing updates that do not touch those fields still work.
create or replace function public.protect_assessment_review()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or public.is_consultant() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.status in ('approved', 'changes_requested') then
      raise exception 'Only a consultant can set that status';
    end if;
    if new.reviewed_by is not null or new.reviewed_at is not null or new.review_note is not null then
      raise exception 'Only a consultant can set the review fields';
    end if;
    return new;
  end if;

  if new.status in ('approved', 'changes_requested') and new.status is distinct from old.status then
    raise exception 'Only a consultant can set that status';
  end if;

  if new.reviewed_by is distinct from old.reviewed_by
     or new.reviewed_at is distinct from old.reviewed_at
     or new.review_note is distinct from old.review_note then
    raise exception 'Only a consultant can change the review fields';
  end if;

  return new;
end;
$$;

revoke all on function public.protect_assessment_review() from public, anon;

do $$
begin
  if not exists (
    select 1
    from pg_trigger
    where tgname = 'assessments_protect_review'
      and tgrelid = 'public.assessments'::regclass
      and not tgisinternal
  ) then
    create trigger assessments_protect_review
      before insert or update on public.assessments
      for each row
      execute function public.protect_assessment_review();
  end if;
end $$;

-- The only supported way to record a review. The assessment must be sent_for_review.
-- The decision must be approved or changes_requested.
create or replace function public.review_assessment(
  assessment_id uuid,
  decision text,
  note text
)
returns public.assessments
language plpgsql
security definer
set search_path = public
as $$
declare
  updated public.assessments;
begin
  if not public.is_consultant() then
    raise exception 'Only a consultant can review an assessment';
  end if;

  if decision is null or decision not in ('approved', 'changes_requested') then
    raise exception 'Decision must be approved or changes_requested';
  end if;

  if decision = 'changes_requested' and nullif(btrim(note), '') is null then
    raise exception 'A note is required when requesting changes';
  end if;

  update public.assessments
  set
    status = decision,
    reviewed_by = auth.uid(),
    reviewed_at = now(),
    review_note = note
  where id = assessment_id
    and status = 'sent_for_review'
  returning * into updated;

  if updated.id is null then
    raise exception 'That assessment is not waiting for review';
  end if;

  return updated;
end;
$$;

revoke all on function public.review_assessment(uuid, text, text) from public, anon;
grant execute on function public.review_assessment(uuid, text, text) to authenticated;
