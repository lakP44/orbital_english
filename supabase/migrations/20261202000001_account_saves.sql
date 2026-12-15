begin;

create table if not exists public.orbital_saves (
  user_id uuid not null references auth.users (id) on delete cascade,
  slot smallint not null check (slot between 1 and 4),
  version integer not null check (version > 0),
  snapshot text not null check (octet_length(snapshot) between 1 and 2097152),
  saved_at timestamptz not null default now(),
  primary key (user_id, slot)
);

alter table public.orbital_saves enable row level security;
revoke all on table public.orbital_saves from public, anon, authenticated;
grant select on table public.orbital_saves to authenticated;

do $$
begin
  if not exists (
    select 1 from pg_catalog.pg_policies
    where schemaname = 'public' and tablename = 'orbital_saves'
      and policyname = 'Read own ORBITAL saves'
  ) then
    create policy "Read own ORBITAL saves" on public.orbital_saves
      for select to authenticated
      using (user_id = (select auth.uid()));
  end if;
end;
$$;

create or replace function public.save_orbital_slot(
  save_owner uuid,
  save_slot integer,
  expected_version integer,
  save_snapshot text
)
returns table (version integer, saved_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  payload jsonb;
begin
  -- Delayed writes from a tab must belong to the session that sends them.
  if caller is null or caller is distinct from save_owner then
    raise exception 'Account does not match the current session' using errcode = '42501';
  end if;

  if save_slot is null or save_slot not between 1 and 4
    or expected_version is null or expected_version < 0
    or save_snapshot is null or octet_length(save_snapshot) not between 1 and 2097152 then
    raise exception 'Invalid save slot, version or size' using errcode = '22023';
  end if;

  payload := save_snapshot::jsonb;
  if payload->'version' is distinct from '1'::jsonb
    or payload->'challenge' is distinct from '"orbital-01"'::jsonb
    or jsonb_typeof(payload->'game') is distinct from 'object'
    or jsonb_typeof(payload->'revision') is distinct from 'number'
    or payload->'question' is distinct from 'null'::jsonb
    or payload->'timer' is distinct from 'null'::jsonb
    or payload @? '$.**."answer"'
    or payload @? '$.**."draft"'
    or coalesce(payload#>'{game,run,pending}', 'null'::jsonb) <> 'null'::jsonb then
    raise exception 'Invalid ORBITAL checkpoint' using errcode = '22023';
  end if;

  -- An empty result signals a competing write without overwriting it.
  if expected_version = 0 then
    return query
      insert into public.orbital_saves as row (user_id, slot, version, snapshot)
      values (caller, save_slot, 1, save_snapshot)
      on conflict (user_id, slot) do nothing
      returning row.version, row.saved_at;
  else
    return query
      update public.orbital_saves as row
      set version = row.version + 1, snapshot = save_snapshot, saved_at = now()
      where row.user_id = caller and row.slot = save_slot and row.version = expected_version
      returning row.version, row.saved_at;
  end if;
end;
$$;

revoke all on function public.save_orbital_slot(uuid, integer, integer, text) from public, anon, authenticated;
grant execute on function public.save_orbital_slot(uuid, integer, integer, text) to authenticated;

commit;
