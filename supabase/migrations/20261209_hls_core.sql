-- supabase/migrations/20261209_hls_core.sql
-- GOVENICS HLS Core (Harmonized Structure Compliance Framework) Schema
-- Integrates ISO 37301, 31000, 9001, 27001, 14001, 45001 with existing GOVENICS CCO/FCO/GRC tables.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS hls_frameworks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  version TEXT NOT NULL DEFAULT 'SL/2024',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hls_clauses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  framework_id UUID REFERENCES hls_frameworks(id) ON DELETE CASCADE,
  clause_number TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  UNIQUE (framework_id, clause_number)
);

CREATE TABLE IF NOT EXISTS hls_clause_requirements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clause_id UUID REFERENCES hls_clauses(id) ON DELETE CASCADE,
  requirement_code TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  guidance_summary TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hls_organisations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT UNIQUE NOT NULL,
  context_summary JSONB NOT NULL DEFAULT '{}'::jsonb,
  climate_change_relevant BOOLEAN DEFAULT FALSE,
  climate_change_notes TEXT,
  scope_statement TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hls_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  assessment_code TEXT NOT NULL,
  clause_number TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'In Progress',
  maturity_score INTEGER DEFAULT 0,
  assessed_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hls_assessment_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID REFERENCES hls_assessments(id) ON DELETE CASCADE,
  requirement_code TEXT NOT NULL,
  compliance_status TEXT NOT NULL DEFAULT 'Pending',
  notes TEXT,
  evidence_ref TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hls_standards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  standard_code TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  domain TEXT NOT NULL,
  version_year TEXT NOT NULL,
  is_active BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS hls_standard_requirements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  standard_id UUID REFERENCES hls_standards(id) ON DELETE CASCADE,
  clause_number TEXT NOT NULL,
  reference_code TEXT NOT NULL,
  title TEXT NOT NULL,
  UNIQUE (standard_id, reference_code)
);

CREATE TABLE IF NOT EXISTS hls_controls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  control_code TEXT NOT NULL,
  title TEXT NOT NULL,
  clause_number TEXT NOT NULL,
  owner_role TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hls_requirement_mappings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  clause_number TEXT NOT NULL,
  standard_code TEXT NOT NULL,
  requirement_ref TEXT NOT NULL,
  control_id UUID REFERENCES hls_controls(id) ON DELETE SET NULL,
  regulatory_obligation_id TEXT,
  responsible_officer TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hls_control_tests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  control_id UUID REFERENCES hls_controls(id) ON DELETE CASCADE,
  company_id TEXT NOT NULL,
  tested_by TEXT,
  result TEXT NOT NULL DEFAULT 'Effective',
  notes TEXT,
  tested_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hls_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  clause_number TEXT NOT NULL,
  title TEXT NOT NULL,
  doc_type TEXT NOT NULL,
  version TEXT NOT NULL DEFAULT 'v1.0',
  file_format TEXT,
  approval_status TEXT NOT NULL DEFAULT 'Draft',
  uploaded_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hls_audit_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  clause_number TEXT NOT NULL,
  audit_title TEXT NOT NULL,
  auditor_name TEXT,
  score INTEGER DEFAULT 0,
  findings_count INTEGER DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Scheduled',
  audit_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hls_management_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  review_period TEXT NOT NULL,
  chairperson TEXT,
  decisions_summary TEXT,
  status TEXT NOT NULL DEFAULT 'Planned',
  review_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hls_improvement_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  clause_number TEXT NOT NULL DEFAULT '10',
  finding_title TEXT NOT NULL,
  root_cause TEXT,
  corrective_action TEXT,
  preventive_action TEXT,
  stage TEXT NOT NULL DEFAULT 'Finding Logged',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hls_capa_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  improvement_id UUID REFERENCES hls_improvement_records(id) ON DELETE CASCADE,
  capa_id TEXT NOT NULL,
  company_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hls_approval_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  clause_number TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  approver_role TEXT NOT NULL,
  decision TEXT NOT NULL DEFAULT 'Pending',
  decided_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_hls_assessments_company ON hls_assessments(company_id);
CREATE INDEX IF NOT EXISTS idx_hls_controls_company ON hls_controls(company_id);
CREATE INDEX IF NOT EXISTS idx_hls_mappings_company ON hls_requirement_mappings(company_id);
CREATE INDEX IF NOT EXISTS idx_hls_documents_company ON hls_documents(company_id);
CREATE INDEX IF NOT EXISTS idx_hls_audits_company ON hls_audit_records(company_id);
CREATE INDEX IF NOT EXISTS idx_hls_improvements_company ON hls_improvement_records(company_id);

-- RLS Policies (Organisation-level isolation)
ALTER TABLE hls_organisations ENABLE ROW LEVEL SECURITY;
ALTER TABLE hls_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE hls_controls ENABLE ROW LEVEL SECURITY;
ALTER TABLE hls_requirement_mappings ENABLE ROW LEVEL SECURITY;
ALTER TABLE hls_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE hls_audit_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE hls_management_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE hls_improvement_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE hls_approval_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "hls_org_isolation" ON hls_organisations FOR ALL USING (company_id = current_setting('request.jwt.claim.companyId', true) OR current_setting('role', true) = 'service_role');
CREATE POLICY "hls_assessments_isolation" ON hls_assessments FOR ALL USING (company_id = current_setting('request.jwt.claim.companyId', true) OR current_setting('role', true) = 'service_role');
CREATE POLICY "hls_controls_isolation" ON hls_controls FOR ALL USING (company_id = current_setting('request.jwt.claim.companyId', true) OR current_setting('role', true) = 'service_role');
CREATE POLICY "hls_documents_isolation" ON hls_documents FOR ALL USING (company_id = current_setting('request.jwt.claim.companyId', true) OR current_setting('role', true) = 'service_role');
CREATE POLICY "hls_audits_isolation" ON hls_audit_records FOR ALL USING (company_id = current_setting('request.jwt.claim.companyId', true) OR current_setting('role', true) = 'service_role');
CREATE POLICY "hls_improvements_isolation" ON hls_improvement_records FOR ALL USING (company_id = current_setting('request.jwt.claim.companyId', true) OR current_setting('role', true) = 'service_role');
