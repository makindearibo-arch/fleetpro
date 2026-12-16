-- ============================================================================
-- HOUR METER CHANGED (2026-12-16).
-- ============================================================================
-- Okitipupa CR's panel was faulty (staff note, 2 Oct 2026) and now shows
-- 2,357.5 h while the last logged closing is 1,935.81. The Diesel Log opens a
-- reading at the last closing and refuses more than 48 hours a day, so the real
-- meter could never be logged again: nobody could override it.
--
--   meter_changes   one row = "from this day on, this generator's meter reads
--                   from new_reading" (panel repaired / replaced / reset).
--   The first reading on or after that day opens at new_reading instead of the
--   last closing, so the jump is never counted as running hours or diesel.
--   old_reading = the last logged closing, kept for the record.
-- Members read; managers (Super Admin, Fleet Manager) write; every change goes
-- into the change history. No reading is changed by this file. Safe to re-run.
-- ============================================================================

create table if not exists public.meter_changes (
  id            uuid primary key default gen_random_uuid(),
  generator_id  text not null references public.generators(id) on delete cascade,
  date          date not null,
  old_reading   numeric check (old_reading is null or old_reading >= 0),
  new_reading   numeric not null check (new_reading >= 0),
  reason        text not null check (char_length(btrim(reason)) >= 3),
  recorded_by   uuid default auth.uid(),
  created_at    timestamptz not null default now(),
  constraint meter_changes_one_per_generator_per_day unique (generator_id, date)
);

alter table public.meter_changes enable row level security;
drop policy if exists fp_member_read on public.meter_changes;
drop policy if exists fp_manager_insert on public.meter_changes;
drop policy if exists fp_manager_update on public.meter_changes;
drop policy if exists fp_manager_delete on public.meter_changes;
create policy fp_member_read on public.meter_changes for select to authenticated using ((select public.fp_is_member()));
create policy fp_manager_insert on public.meter_changes for insert to authenticated with check ((select public.fp_is_manager()));
create policy fp_manager_update on public.meter_changes for update to authenticated using ((select public.fp_is_manager())) with check ((select public.fp_is_manager()));
create policy fp_manager_delete on public.meter_changes for delete to authenticated using ((select public.fp_is_manager()));
grant select, insert, update, delete on public.meter_changes to authenticated;
grant select, insert, update, delete on public.meter_changes to service_role;   -- scripts (explicit, not left to default privileges)
revoke all on public.meter_changes from anon;

drop trigger if exists fp_audit on public.meter_changes;
create trigger fp_audit after insert or update or delete on public.meter_changes
  for each row execute function public.fp_audit();

-- Proof it took (expect one row: 4 | 1):
select (select count(*) from pg_policies where schemaname = 'public' and tablename = 'meter_changes') as meter_rules,
       (select count(*) from pg_trigger where tgname = 'fp_audit' and tgrelid = 'public.meter_changes'::regclass) as history_trigger;
