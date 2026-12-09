-- Feedback from testers (Nastavení → Zpětná vazba, or the sidebar on desktop).
-- Any signed-in user can send feedback and see their own; admins see everyone's. Nobody can edit it afterwards,
-- only the author or an admin can delete it.

create table public.feedback (
  id            bigint generated always as identity primary key,
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  do_differently text check (do_differently is null or length(do_differently) between 1 and 4000),
  change_request text check (change_request is null or length(change_request) between 1 and 4000),
  rating        smallint check (rating is null or rating between 1 and 5),
  page          text check (page is null or length(page) between 1 and 60),
  app_version   text check (app_version is null or length(app_version) between 1 and 20),
  user_agent    text check (user_agent is null or length(user_agent) <= 400),
  created_at    timestamptz not null default now(),
  constraint feedback_not_empty check (do_differently is not null or change_request is not null)
);

create index feedback_created_at on public.feedback (created_at desc);

alter table public.feedback enable row level security;

revoke all on public.feedback from anon, authenticated;
grant select, insert, delete on public.feedback to authenticated;

create policy feedback_insert_own on public.feedback
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy feedback_select on public.feedback
  for select to authenticated
  using ((select auth.uid()) = user_id or (select public.is_admin()));

create policy feedback_delete on public.feedback
  for delete to authenticated
  using ((select auth.uid()) = user_id or (select public.is_admin()));
