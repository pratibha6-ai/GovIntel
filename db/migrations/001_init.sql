-- ===========================================================================
-- GovIntel — initial schema
-- Target: PostgreSQL 14+ (Supabase or Neon free tier)
-- Apply:  psql "$DATABASE_URL" -f db/migrations/001_init.sql
-- ===========================================================================

create extension if not exists pg_trgm;

-- --------------------------------------------------------------------- NAICS
create table if not exists naics_categories (
  id            serial primary key,
  slug          text unique not null,
  category_name text not null,
  description   text,
  created_at    timestamptz not null default now()
);

create table if not exists naics_codes (
  id                serial primary key,
  naics_code        text not null,
  naics_description text,
  category_id       integer references naics_categories(id) on delete set null,
  -- A code may legitimately map to several categories; the pair must be unique.
  unique (naics_code, category_id)
);
create index if not exists idx_naics_codes_code on naics_codes (naics_code);

-- ------------------------------------------------------------------- Vendors
create table if not exists vendors (
  id                     bigserial primary key,
  vendor_name            text not null,
  -- Punctuation/suffix-stripped form used to collapse spelling variants.
  normalized_vendor_name text not null,
  uei                    text,
  cage                   text,
  business_location      text,
  first_seen             timestamptz not null default now(),
  last_updated           timestamptz not null default now()
);
-- Expression uniqueness needs an index (UNIQUE constraints cannot hold expressions).
create unique index if not exists uq_vendors_norm_uei on vendors (normalized_vendor_name, coalesce(uei, ''));
create index if not exists idx_vendors_normalized on vendors (normalized_vendor_name);
create index if not exists idx_vendors_name_trgm on vendors using gin (vendor_name gin_trgm_ops);
create index if not exists idx_vendors_uei on vendors (uei) where uei is not null;

-- ------------------------------------------------------------------ Agencies
create table if not exists agencies (
  id               bigserial primary key,
  agency_name      text not null,
  agency_code      text,
  -- 'federal' | 'state' — keeps the two universes separable at query time.
  government_level text not null default 'federal',
  state_code       char(2),
  unique (agency_name, government_level)
);
create index if not exists idx_agencies_level on agencies (government_level);

-- -------------------------------------------------------------------- Awards
create table if not exists awards (
  id                   bigserial primary key,
  award_id             text not null,
  vendor_id            bigint references vendors(id) on delete set null,
  agency_id            bigint references agencies(id) on delete set null,
  naics_code           text,
  naics_description    text,
  psc_code             text,
  -- award_amount  = award lifetime obligated total as published by the source
  -- obligated_amount = obligation attributable to the ingested period
  -- They are deliberately separate columns; never add them together.
  award_amount         numeric(18,2),
  obligated_amount     numeric(18,2),
  total_outlays        numeric(18,2),
  start_date           date,
  end_date             date,
  award_date           date,
  contract_description text,
  contract_type        text,
  state                char(2),
  set_aside            text,
  government_level     text not null default 'federal',
  source               text not null,
  source_url           text,
  source_record_id     text,
  fiscal_year          integer,
  retrieved_at         timestamptz not null default now(),
  last_updated         timestamptz not null default now()
);
-- Primary duplicate guard: one row per award per source (expression → index).
create unique index if not exists uq_awards_source_award on awards (source, award_id, coalesce(source_record_id, ''));
create index if not exists idx_awards_naics        on awards (naics_code);
create index if not exists idx_awards_vendor       on awards (vendor_id);
create index if not exists idx_awards_agency       on awards (agency_id);
create index if not exists idx_awards_state        on awards (state);
create index if not exists idx_awards_start_date   on awards (start_date desc);
create index if not exists idx_awards_award_date   on awards (award_date desc);
create index if not exists idx_awards_fiscal_year  on awards (fiscal_year);
create index if not exists idx_awards_level        on awards (government_level);
create index if not exists idx_awards_naics_fy     on awards (naics_code, fiscal_year);
create index if not exists idx_awards_desc_trgm    on awards using gin (contract_description gin_trgm_ops);

-- -------------------------------------------------------- Source directory
create table if not exists procurement_sources (
  id                 serial primary key,
  state              char(2),
  source_name        text not null,
  source_url         text not null,
  api_endpoint       text,
  dataset_id         text,
  -- 'live' | 'manual' — 'manual' sources are never auto-ingested.
  integration_status text not null default 'manual',
  update_frequency   text,
  coverage_note      text,
  last_sync          timestamptz,
  unique (state, source_name)
);

-- ------------------------------------------------------------ Saved filters
create table if not exists users_saved_filters (
  id                   bigserial primary key,
  user_id              text not null default 'anonymous',
  name                 text not null,
  category             text,
  selected_naics_codes text[] not null default '{}',
  selected_states      text[] not null default '{}',
  selected_agencies    text[] not null default '{}',
  created_at           timestamptz not null default now()
);
create index if not exists idx_saved_filters_user on users_saved_filters (user_id, created_at desc);

-- ------------------------------------------------------------- API response cache
create table if not exists api_cache (
  cache_key  text primary key,
  payload    jsonb not null,
  stored_at  timestamptz not null default now(),
  expires_at timestamptz not null
);
create index if not exists idx_api_cache_expires on api_cache (expires_at);

-- ------------------------------------------------------------------ ETL log
-- Requirement: log API failures and incomplete datasets rather than silently
-- producing partial analytics.
create table if not exists etl_runs (
  id              bigserial primary key,
  source          text not null,
  started_at      timestamptz not null default now(),
  finished_at     timestamptz,
  status          text not null default 'running',
  records_fetched integer default 0,
  records_loaded  integer default 0,
  duplicates      integer default 0,
  pages_fetched   integer default 0,
  incomplete      boolean default false,
  error_message   text,
  params          jsonb
);
create index if not exists idx_etl_runs_source on etl_runs (source, started_at desc);
