-- Permanent archive of completed experience-research runs.
-- Written by the server only (secret / service-role key). RLS is on with no
-- policies, so the public (anon) key cannot read or write this table.
create table if not exists public.research_runs (
  id               uuid primary key,              -- ResearchResult.researchId
  destination      text        not null,          -- canonical pilot name, e.g. 'Cherrapunji'
  state            text        not null,
  config_version   text        not null,          -- RESEARCH_CONFIG.version
  researched_at    timestamptz not null,
  expires_at       timestamptz not null,
  model            text        not null,
  search_calls     integer     not null,
  experience_count integer     not null,
  pulse_count      integer     not null,
  source_count     integer     not null,
  result           jsonb       not null,          -- the validated ResearchResult
  created_at       timestamptz not null default now()
);

create index if not exists research_runs_lookup
  on public.research_runs (destination, config_version, researched_at desc);

alter table public.research_runs enable row level security;
