-- Product Polish schema. All objects prefixed pp_ (shared database).
-- No auth in this MVP: RLS is enabled with permissive anon policies —
-- a deliberate, documented decision for a single-user tool.

create table if not exists public.pp_audits (
  id uuid primary key default gen_random_uuid(),
  url text not null,
  final_url text,
  page_title text,
  status text not null default 'pending' check (status in ('pending','running','completed','failed')),
  current_step text,
  progress int not null default 0 check (progress between 0 and 100),
  error text,
  overall_score int check (overall_score between 0 and 100),
  category_scores jsonb,
  verdict text,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  duration_ms int,
  created_at timestamptz not null default now()
);

create table if not exists public.pp_reports (
  id uuid primary key default gen_random_uuid(),
  audit_id uuid not null references public.pp_audits(id) on delete cascade,
  results jsonb not null,
  metadata jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.pp_screenshots (
  id uuid primary key default gen_random_uuid(),
  audit_id uuid not null references public.pp_audits(id) on delete cascade,
  device text not null check (device in ('desktop','tablet','mobile')),
  storage_path text not null,
  public_url text not null,
  width int not null,
  height int not null,
  created_at timestamptz not null default now()
);

create table if not exists public.pp_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create index if not exists pp_audits_created_at_idx on public.pp_audits (created_at desc);
create index if not exists pp_reports_audit_id_idx on public.pp_reports (audit_id);
create index if not exists pp_screenshots_audit_id_idx on public.pp_screenshots (audit_id);
create index if not exists pp_screenshots_created_at_idx on public.pp_screenshots (created_at);

alter table public.pp_audits enable row level security;
alter table public.pp_reports enable row level security;
alter table public.pp_screenshots enable row level security;
alter table public.pp_settings enable row level security;

create policy "pp_audits_anon_all" on public.pp_audits for all to anon using (true) with check (true);
create policy "pp_reports_anon_all" on public.pp_reports for all to anon using (true) with check (true);
create policy "pp_screenshots_anon_all" on public.pp_screenshots for all to anon using (true) with check (true);
create policy "pp_settings_anon_all" on public.pp_settings for all to anon using (true) with check (true);

-- Public storage bucket for screenshots
insert into storage.buckets (id, name, public)
values ('pp_screenshots', 'pp_screenshots', true)
on conflict (id) do nothing;

create policy "pp_screenshots_bucket_select" on storage.objects
  for select to anon using (bucket_id = 'pp_screenshots');
create policy "pp_screenshots_bucket_insert" on storage.objects
  for insert to anon with check (bucket_id = 'pp_screenshots');
create policy "pp_screenshots_bucket_delete" on storage.objects
  for delete to anon using (bucket_id = 'pp_screenshots');
