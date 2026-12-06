-- Removes only the objects added by schema_roles.sql.
-- Assessment rows, roles, follow-up answers, add-ons, payments, and sessions stay.
-- Dropping profiles deletes the role rows. Dropping the review columns deletes those values.

drop trigger if exists profiles_for_new_user on auth.users;
drop trigger if exists assessments_protect_review on public.assessments;

drop policy if exists "profiles_select_own" on public.profiles;
drop policy if exists "consultants_read_submitted_assessments" on public.assessments;
drop policy if exists "consultants_read_submitted_roles" on public.roles;
drop policy if exists "consultants_read_submitted_followups" on public.followup_answers;
drop policy if exists "consultants_read_submitted_assessment_addons" on public.assessment_addons;
drop policy if exists "consultants_read_submitted_payments" on public.payments;
drop policy if exists "consultants_read_submitted_scheduled_sessions" on public.scheduled_sessions;

drop function if exists public.review_assessment(uuid, text, text);
drop function if exists public.protect_assessment_review();
drop function if exists public.is_consultant();
drop function if exists public.handle_new_user();

alter table public.assessments drop constraint if exists assessments_status_check;

alter table public.assessments drop column if exists review_note;
alter table public.assessments drop column if exists reviewed_at;
alter table public.assessments drop column if exists reviewed_by;

drop table if exists public.profiles;
