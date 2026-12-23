-- Brochure specs on the report: engine, gearbox, size, safety and features for the car's model,
-- variant and year, researched by Claude from published spec pages with live web search, with the
-- pages it used. Specs are the same for every car of one variant, so they are stored once per
-- variant (spec_key) and shared: the second Swift VXI 2019 costs nothing. A car finds its specs by
-- the key of its current details (specKey in lib/specs/schema.ts), so editing the details never shows another
-- variant's specs.

create table public.car_specs (
  spec_key text primary key check (length(spec_key) between 3 and 300),
  make text not null,
  model text not null,
  variant text,
  year int not null check (year between 1950 and 2100),
  fuel text,
  transmission text,
  -- The variant the sources describe ("VXI AMT"); can be more precise than what the user typed.
  matched_variant text,
  -- Typed specs and feature lists (lib/specs/schema.ts), re-validated every time they're read.
  specs jsonb not null,
  -- [{title, url}], only links that appeared in the search or fetch results.
  sources jsonb not null default '[]',
  model_id text not null,
  researched_at timestamptz not null default now()
);

alter table public.car_specs enable row level security;

-- Published brochure facts, not personal data: any signed-in user may read them. Only the server
-- (service role) writes, after checking the user owns a car with these details.
create policy car_specs_select_signed_in on public.car_specs for select to authenticated using (true);
revoke insert, update, delete, truncate on public.car_specs from anon, authenticated;

-- The specs are a report section the owner can hide, like the price.
alter table public.reports drop constraint reports_hidden_sections_known;
alter table public.reports
  add constraint reports_hidden_sections_known
  check (hidden_sections <@ array['photos','findings','checklist','documents','price','specs']::text[]);

-- Usage log: count spec lookups apart from photo checks and price estimates.
alter table public.ai_usage drop constraint ai_usage_purpose_check;
alter table public.ai_usage
  add constraint ai_usage_purpose_check check (purpose in ('photo_analysis', 'price_estimate', 'specs_lookup'));
