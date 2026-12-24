-- The OBD2 scan on the report: what the car's own computer said (check engine light, trouble codes,
-- self-tests, how far it has driven since codes were cleared). One scan per car, the latest one the
-- owner chose to add. The scan is made in the browser, so like the checklist it is the user's own entry.

create table public.obd_scans (
  car_id uuid primary key references public.cars(id) on delete cascade,
  -- ScanResult (lib/obd/scan.ts), checked with zod when it is saved and again when it is read.
  -- It can hold the VIN, which the report never shows.
  scan jsonb not null
    check (jsonb_typeof(scan) = 'object' and scan->'demo' is not distinct from 'false'::jsonb and pg_column_size(scan) < 65536),
  scanned_at timestamptz not null,
  created_at timestamptz not null default now()
);

alter table public.obd_scans enable row level security;

create policy obd_scans_select_own on public.obd_scans for select to authenticated using (private.owns_car(car_id));
create policy obd_scans_insert_own on public.obd_scans for insert to authenticated with check (private.owns_car(car_id));
create policy obd_scans_update_own on public.obd_scans for update to authenticated using (private.owns_car(car_id)) with check (private.owns_car(car_id));
create policy obd_scans_delete_own on public.obd_scans for delete to authenticated using (private.owns_car(car_id));
revoke all on public.obd_scans from anon;

-- The scan is a report section the owner can hide, like the price.
alter table public.reports drop constraint reports_hidden_sections_known;
alter table public.reports
  add constraint reports_hidden_sections_known
  check (hidden_sections <@ array['photos','findings','checklist','documents','price','specs','scan']::text[]);
