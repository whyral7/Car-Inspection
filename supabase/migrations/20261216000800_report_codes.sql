-- Report IDs in the brand book's format: TM-2611-04821 is the 4,821st report published in November 2026
-- (India time). The number starts again each month, so an ID says when the report was published without
-- showing how many reports exist in all. Shown in mono on the report and the PDF; easier to read out on a
-- call than the link code. The slug stays the report's address: links already shared keep working.

-- ===== Counter =====
-- One row per month. Only publish_report touches it (service role), so no policies.
create table public.report_code_counters (
  period text primary key check (period ~ '^[0-9]{4}$'),
  last_number int not null check (last_number > 0)
);
alter table public.report_code_counters enable row level security;
revoke all on public.report_code_counters from anon, authenticated;

-- ===== Column =====
-- Nullable only until the first publish. Users can't write it: their update grant on reports is
-- hidden_sections alone (init migration).
alter table public.reports
  add column code text,
  add constraint reports_code_key unique (code),
  add constraint reports_code_format check (code ~ '^TM-[0-9]{4}-[0-9]{5,}$');

-- The next ID for a report published at p_at. Locks that month's counter row until the publish
-- transaction ends, so two publishes can't get the same number. Past 99,999 in a month the number
-- simply grows a digit.
create function private.next_report_code(p_at timestamptz) returns text
language plpgsql set search_path = '' as $$
declare
  v_period text := to_char(p_at at time zone 'Asia/Kolkata', 'YYMM');
  v_number int;
begin
  insert into public.report_code_counters as c (period, last_number) values (v_period, 1)
  on conflict (period) do update set last_number = c.last_number + 1
  returning c.last_number into v_number;
  return 'TM-' || v_period || '-' || case when v_number < 100000 then lpad(v_number::text, 5, '0') else v_number::text end;
end $$;
revoke execute on function private.next_report_code(timestamptz) from public, anon, authenticated;

-- ===== Reports already published =====
-- Numbered in the order they were published, month by month; the counters carry on from there.
with numbered as (
  select id,
         to_char(published_at at time zone 'Asia/Kolkata', 'YYMM') as period,
         row_number() over (partition by to_char(published_at at time zone 'Asia/Kolkata', 'YYMM') order by published_at, id) as n
    from public.reports
   where published_at is not null and code is null
)
update public.reports r
   set code = 'TM-' || numbered.period || '-' || lpad(numbered.n::text, 5, '0')
  from numbered
 where r.id = numbered.id;

insert into public.report_code_counters (period, last_number)
select split_part(code, '-', 2), max(split_part(code, '-', 3)::int)
  from public.reports
 where code is not null
 group by 1
on conflict (period) do update set last_number = greatest(public.report_code_counters.last_number, excluded.last_number);

-- ===== Publish =====
-- As before (20261019000600_profiles.sql), and the first publish also takes the next report ID, in the
-- same transaction as the credit. Publishing again keeps the ID. Returns it as 'code'.
-- Lock order: car, then profile, then the month's counter.
create or replace function public.publish_report(
  p_dealer_id uuid,
  p_car_id uuid,
  p_slug text,
  p_score numeric,
  p_hidden_sections text[]
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_status text;
  v_credits int;
  v_slug text;
  v_code text;
begin
  -- Lock order everywhere: car, then profile. The car lock makes a double tap wait and then see the
  -- report already published; the profile lock stops two cars spending the same last credit.
  select status into v_status from public.cars where id = p_car_id and dealer_id = p_dealer_id for update;
  if not found then
    raise exception 'car_not_found';
  end if;
  if v_status = 'draft' then
    raise exception 'not_ready';
  end if;

  select credits into v_credits from public.profiles where id = p_dealer_id for update;

  select slug, code into v_slug, v_code from public.reports where car_id = p_car_id and published_at is not null;
  if found then
    update public.reports
       set score = p_score,
           hidden_sections = coalesce(p_hidden_sections, '{}'),
           -- Every published report got an ID above; this only covers a gap, never renumbers.
           code = coalesce(code, private.next_report_code(published_at))
     where car_id = p_car_id
    returning code into v_code;
    return jsonb_build_object('slug', v_slug, 'code', v_code, 'charged', false, 'credits', v_credits);
  end if;

  if v_credits < 1 then
    raise exception 'no_credits';
  end if;

  update public.profiles set credits = credits - 1 where id = p_dealer_id;

  v_code := private.next_report_code(now());
  insert into public.reports (car_id, slug, code, score, hidden_sections, published_at)
  values (p_car_id, p_slug, v_code, p_score, coalesce(p_hidden_sections, '{}'), now())
  on conflict (car_id) do update
    set slug = excluded.slug, code = excluded.code, score = excluded.score, hidden_sections = excluded.hidden_sections, published_at = excluded.published_at;

  update public.cars set status = 'published' where id = p_car_id;

  return jsonb_build_object('slug', p_slug, 'code', v_code, 'charged', true, 'credits', v_credits - 1);
end $$;
revoke execute on function public.publish_report(uuid, uuid, text, numeric, text[]) from public, anon, authenticated;
grant execute on function public.publish_report(uuid, uuid, text, numeric, text[]) to service_role;
