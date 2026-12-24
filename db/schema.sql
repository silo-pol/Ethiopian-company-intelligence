-- Ethiopian Company Intelligence — PostgreSQL Schema
-- Run via `npm run db:init` or automatically on first server connection.

CREATE TABLE IF NOT EXISTS companies (
  slug TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  amharic_name TEXT NOT NULL DEFAULT '',
  aliases TEXT[] NOT NULL DEFAULT '{}',
  sector TEXT NOT NULL DEFAULT 'Uncategorised',
  status TEXT NOT NULL DEFAULT 'seed' CHECK (status IN ('seed', 'built', 'partial')),
  built_at TIMESTAMPTZ,
  notes TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS facts (
  id BIGSERIAL PRIMARY KEY,
  company_slug TEXT NOT NULL REFERENCES companies(slug) ON DELETE CASCADE,
  field TEXT NOT NULL,
  value TEXT NOT NULL,
  source_url TEXT NOT NULL,
  source_date TEXT NOT NULL DEFAULT 'unknown',
  quote TEXT NOT NULL,
  confidence TEXT NOT NULL CHECK (confidence IN ('high', 'medium', 'low')),
  position INT NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_facts_company_field ON facts (company_slug, field, position);

CREATE TABLE IF NOT EXISTS relationships (
  id BIGSERIAL PRIMARY KEY,
  company_slug TEXT NOT NULL REFERENCES companies(slug) ON DELETE CASCADE,
  related_name TEXT NOT NULL,
  relation_type TEXT NOT NULL CHECK (
    relation_type IN ('parent-group', 'subsidiary', 'owner', 'partner', 'shared-owner', 'other')
  ),
  value TEXT NOT NULL,
  source_url TEXT NOT NULL,
  source_date TEXT NOT NULL DEFAULT 'unknown',
  quote TEXT NOT NULL,
  confidence TEXT NOT NULL CHECK (confidence IN ('high', 'medium', 'low')),
  position INT NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_relationships_company ON relationships (company_slug, position);

CREATE TABLE IF NOT EXISTS conflicts (
  id BIGSERIAL PRIMARY KEY,
  company_slug TEXT NOT NULL REFERENCES companies(slug) ON DELETE CASCADE,
  field TEXT NOT NULL,
  values TEXT[] NOT NULL DEFAULT '{}',
  position INT NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_conflicts_company ON conflicts (company_slug, position);

CREATE TABLE IF NOT EXISTS sources_used (
  id BIGSERIAL PRIMARY KEY,
  company_slug TEXT NOT NULL REFERENCES companies(slug) ON DELETE CASCADE,
  url TEXT NOT NULL,
  title TEXT NOT NULL,
  source_date TEXT NOT NULL DEFAULT 'unknown',
  position INT NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_sources_used_company ON sources_used (company_slug, position);

CREATE TABLE IF NOT EXISTS build_logs (
  id BIGSERIAL PRIMARY KEY,
  company_name TEXT NOT NULL,
  company_slug TEXT REFERENCES companies(slug) ON DELETE SET NULL,
  status TEXT NOT NULL CHECK (status IN ('running', 'completed', 'failed')),
  facts_added INT NOT NULL DEFAULT 0,
  rejected_count INT NOT NULL DEFAULT 0,
  conflicts_count INT NOT NULL DEFAULT 0,
  sources_count INT NOT NULL DEFAULT 0,
  validation_summary JSONB NOT NULL DEFAULT '[]'::jsonb,
  error_message TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_build_logs_started ON build_logs (started_at DESC);
