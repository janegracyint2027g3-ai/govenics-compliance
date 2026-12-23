-- supabase/migrations/20261223_hls_core_v2.sql
-- Non-destructive enhancement of existing GOVENICS HLS Core schema
-- Adds standard-edition requirement implementation records, structured Clause 04–10 registers,
-- enhanced Document Repository versioning/expiry, and Audit Findings linked to CAPA.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Organization Implementation Records per ISO Standard & Requirement
CREATE TABLE IF NOT EXISTS hls_implementation_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  standard_code TEXT NOT NULL,
  standard_edition TEXT NOT NULL,
  clause_number TEXT NOT NULL,
  requirement_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Not Started'
    CHECK (status IN ('Not Started', 'In Progress', 'Implemented', 'Under Review', 'Nonconforming', 'Not Applicable')),
  department TEXT,
  responsible_person TEXT,
  target_date DATE,
  implementation_notes TEXT,
  na_justification TEXT,
  na_approval_status TEXT DEFAULT 'Not Required',
  reviewed_by TEXT,
  review_status TEXT DEFAULT 'Pending Review',
  reviewed_at TIMESTAMPTZ,
  evidence_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (company_id, requirement_id)
);

-- 2. Structured Clause Registers (Context Issues, Interested Parties, Processes, Policies,
--    Competencies, Operational Controls, KPIs, Audit Findings)
CREATE TABLE IF NOT EXISTS hls_clause_registers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  clause_number TEXT NOT NULL,
  register_type TEXT NOT NULL,
  standard_code TEXT,
  title TEXT NOT NULL,
  owner TEXT,
  department TEXT,
  status TEXT NOT NULL DEFAULT 'Active',
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  linked_risk_id TEXT,
  linked_capa_id TEXT,
  linked_audit_id TEXT,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Extend existing hls_documents with ISO standard, requirement link, classification, owner, review/expiry
ALTER TABLE hls_documents ADD COLUMN IF NOT EXISTS standard_code TEXT;
ALTER TABLE hls_documents ADD COLUMN IF NOT EXISTS requirement_id TEXT;
ALTER TABLE hls_documents ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'Policy / SOP';
ALTER TABLE hls_documents ADD COLUMN IF NOT EXISTS classification TEXT DEFAULT 'Internal';
ALTER TABLE hls_documents ADD COLUMN IF NOT EXISTS owner TEXT;
ALTER TABLE hls_documents ADD COLUMN IF NOT EXISTS review_date DATE;
ALTER TABLE hls_documents ADD COLUMN IF NOT EXISTS expiry_date DATE;
ALTER TABLE hls_documents ADD COLUMN IF NOT EXISTS access_permissions TEXT DEFAULT 'All Compliance Users';
ALTER TABLE hls_documents ADD COLUMN IF NOT EXISTS version_history JSONB DEFAULT '[]'::jsonb;

-- 4. Extend existing hls_audit_records with ISO standard, scope, criteria, programme year, checklist
ALTER TABLE hls_audit_records ADD COLUMN IF NOT EXISTS standard_code TEXT;
ALTER TABLE hls_audit_records ADD COLUMN IF NOT EXISTS programme_year TEXT;
ALTER TABLE hls_audit_records ADD COLUMN IF NOT EXISTS scope TEXT;
ALTER TABLE hls_audit_records ADD COLUMN IF NOT EXISTS criteria TEXT;
ALTER TABLE hls_audit_records ADD COLUMN IF NOT EXISTS checklist JSONB DEFAULT '[]'::jsonb;
ALTER TABLE hls_audit_records ADD COLUMN IF NOT EXISTS observations JSONB DEFAULT '[]'::jsonb;

-- 5. Indexes
CREATE INDEX IF NOT EXISTS idx_hls_impl_company ON hls_implementation_records(company_id);
CREATE INDEX IF NOT EXISTS idx_hls_impl_standard ON hls_implementation_records(company_id, standard_code);
CREATE INDEX IF NOT EXISTS idx_hls_registers_company ON hls_clause_registers(company_id, clause_number, register_type);

-- 6. Organization-Level Row Level Security
ALTER TABLE hls_implementation_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE hls_clause_registers ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'hls_implementation_records' AND policyname = 'hls_impl_org_isolation') THEN
    CREATE POLICY "hls_impl_org_isolation" ON hls_implementation_records FOR ALL
      USING (company_id = current_setting('request.jwt.claim.companyId', true) OR current_setting('role', true) = 'service_role');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'hls_clause_registers' AND policyname = 'hls_registers_org_isolation') THEN
    CREATE POLICY "hls_registers_org_isolation" ON hls_clause_registers FOR ALL
      USING (company_id = current_setting('request.jwt.claim.companyId', true) OR current_setting('role', true) = 'service_role');
  END IF;
END $$;
