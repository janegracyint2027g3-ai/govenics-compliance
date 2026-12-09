-- supabase/migrations/20261209_advanced_grc_cco_fco.sql
-- GOVENICS GRC — Advanced Compliance Intelligence Platform Schema (CCO, FCO, MCA/NIC, GST, Audits, Controls)
-- Extends existing GOVENICS auth & compliance tables without duplicating existing tables.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Organisations & Multi-Industry Mapping
CREATE TABLE IF NOT EXISTS organisations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT UNIQUE NOT NULL,
  company_name TEXT NOT NULL,
  cin_llpin TEXT,
  entity_type TEXT,
  registered_location TEXT,
  operating_states JSONB NOT NULL DEFAULT '[]'::jsonb,
  employee_count INTEGER,
  turnover_range TEXT,
  operating_locations_count INTEGER DEFAULT 1,
  is_manufacturing BOOLEAN DEFAULT FALSE,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS mca_industry_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mca_code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT
);

CREATE TABLE IF NOT EXISTS nic_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nic_2025_code TEXT UNIQUE NOT NULL,
  nic_2008_code TEXT,
  section_code TEXT NOT NULL,
  division_code TEXT NOT NULL,
  group_code TEXT NOT NULL,
  class_code TEXT NOT NULL,
  subclass_code TEXT NOT NULL,
  description TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS industry_classifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  industry_name TEXT NOT NULL,
  sub_industry TEXT NOT NULL,
  business_activity TEXT NOT NULL,
  mca_category_id UUID REFERENCES mca_industry_categories(id),
  nic_code_id UUID REFERENCES nic_codes(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS organisation_industries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  classification_id UUID REFERENCES industry_classifications(id),
  primary_industry TEXT NOT NULL,
  sub_industry TEXT,
  mca_code TEXT,
  nic_2025_code TEXT,
  nic_2008_code TEXT,
  is_primary BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Regulations, Versions & Rules
CREATE TABLE IF NOT EXISTS regulatory_authorities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  jurisdiction TEXT NOT NULL,
  official_url TEXT
);

CREATE TABLE IF NOT EXISTS regulations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  authority_id UUID REFERENCES regulatory_authorities(id),
  act_name TEXT NOT NULL,
  short_code TEXT UNIQUE NOT NULL,
  jurisdiction TEXT NOT NULL DEFAULT 'India (Central)',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS regulatory_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  regulation_id UUID NOT NULL REFERENCES regulations(id) ON DELETE CASCADE,
  version_label TEXT NOT NULL,
  effective_date DATE NOT NULL,
  last_verified_date DATE NOT NULL,
  source_url TEXT,
  is_current BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS compliance_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rule_code TEXT UNIQUE NOT NULL,
  regulation_id UUID REFERENCES regulations(id),
  version_id UUID REFERENCES regulatory_versions(id),
  title TEXT NOT NULL,
  section_reference TEXT,
  applicability_conditions JSONB NOT NULL DEFAULT '{}'::jsonb,
  frequency TEXT NOT NULL,
  responsible_role TEXT NOT NULL,
  risk_level TEXT NOT NULL CHECK (risk_level IN ('Critical', 'High', 'Medium', 'Low')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Obligations, Assignments, Calendar & Notifications
CREATE TABLE IF NOT EXISTS compliance_obligations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  compliance_id TEXT NOT NULL,
  rule_code TEXT,
  regulatory_name TEXT NOT NULL,
  legislation TEXT NOT NULL,
  section_reference TEXT,
  industry TEXT,
  applicability_condition TEXT,
  frequency TEXT NOT NULL,
  due_date TEXT,
  responsible_officer TEXT,
  required_documents TEXT,
  risk_level TEXT NOT NULL DEFAULT 'Medium',
  status TEXT NOT NULL DEFAULT 'Not Started',
  last_verified_date TEXT,
  source_url TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS compliance_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  obligation_id UUID NOT NULL REFERENCES compliance_obligations(id) ON DELETE CASCADE,
  assigned_to TEXT NOT NULL,
  assigned_role TEXT NOT NULL,
  assigned_by TEXT,
  due_date DATE,
  status TEXT NOT NULL DEFAULT 'Assigned',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS compliance_calendar (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  obligation_id UUID REFERENCES compliance_obligations(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  due_date DATE NOT NULL,
  frequency TEXT,
  status TEXT NOT NULL DEFAULT 'Upcoming',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS compliance_risk_register (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  risk_code TEXT NOT NULL,
  risk_category TEXT NOT NULL,
  description TEXT NOT NULL,
  associated_regulation TEXT,
  likelihood INTEGER NOT NULL CHECK (likelihood BETWEEN 1 AND 5),
  impact INTEGER NOT NULL CHECK (impact BETWEEN 1 AND 5),
  inherent_score INTEGER NOT NULL,
  residual_score INTEGER NOT NULL,
  risk_owner TEXT,
  mitigation_strategy TEXT,
  review_date DATE,
  status TEXT NOT NULL DEFAULT 'Open',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS compliance_incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  incident_code TEXT NOT NULL,
  violation_category TEXT NOT NULL,
  severity TEXT NOT NULL,
  root_cause TEXT,
  financial_impact TEXT,
  operational_impact TEXT,
  responsible_department TEXT,
  corrective_action TEXT,
  preventive_action TEXT,
  status TEXT NOT NULL DEFAULT 'Open',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS capa_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  capa_code TEXT NOT NULL,
  issue_title TEXT NOT NULL,
  owner TEXT,
  root_cause TEXT,
  corrective_action TEXT,
  preventive_action TEXT,
  stage TEXT NOT NULL DEFAULT 'Identified',
  target_date DATE,
  verified_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. FCO Modules: GST, Income Tax, MCA/ROC, Audits & Financial Controls
CREATE TABLE IF NOT EXISTS gst_registrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  gstin TEXT NOT NULL,
  state_name TEXT NOT NULL,
  registration_type TEXT NOT NULL DEFAULT 'Regular',
  effective_date DATE,
  status TEXT NOT NULL DEFAULT 'Active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS gst_returns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  gstin TEXT NOT NULL,
  return_type TEXT NOT NULL,
  tax_period TEXT NOT NULL,
  is_applicable BOOLEAN NOT NULL DEFAULT TRUE,
  applicability_reason TEXT,
  due_date DATE,
  filing_status TEXT NOT NULL DEFAULT 'Pending',
  tax_liability NUMERIC(14,2) DEFAULT 0,
  itc_claimed NUMERIC(14,2) DEFAULT 0,
  arn TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS gst_reconciliations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  gstin TEXT NOT NULL,
  tax_period TEXT NOT NULL,
  reconciliation_type TEXT NOT NULL,
  reported_amount NUMERIC(14,2) DEFAULT 0,
  matched_amount NUMERIC(14,2) DEFAULT 0,
  mismatch_amount NUMERIC(14,2) DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Pending Review',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tax_compliance_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  financial_year TEXT NOT NULL,
  tax_type TEXT NOT NULL,
  section_or_form TEXT NOT NULL,
  due_date DATE,
  amount_paid NUMERIC(14,2) DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Pending',
  acknowledgement_no TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS mca_filings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  cin_llpin TEXT,
  form_name TEXT NOT NULL,
  financial_year TEXT NOT NULL,
  is_applicable BOOLEAN NOT NULL DEFAULT TRUE,
  applicability_basis TEXT,
  due_date DATE,
  srn TEXT,
  status TEXT NOT NULL DEFAULT 'Pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS statutory_audits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  financial_year TEXT NOT NULL,
  auditor_name TEXT NOT NULL,
  firm_reg_no TEXT,
  engagement_status TEXT NOT NULL DEFAULT 'Planned',
  report_status TEXT NOT NULL DEFAULT 'Pending',
  findings_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS internal_audits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  audit_area TEXT NOT NULL,
  department TEXT,
  schedule_quarter TEXT,
  risk_rating TEXT DEFAULT 'Medium',
  status TEXT NOT NULL DEFAULT 'Scheduled',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_findings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  audit_id UUID,
  finding_title TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'Medium',
  management_response TEXT,
  status TEXT NOT NULL DEFAULT 'Open',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS financial_controls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  control_domain TEXT NOT NULL,
  control_name TEXT NOT NULL,
  maker_role TEXT,
  checker_role TEXT,
  sod_enforced BOOLEAN DEFAULT TRUE,
  last_tested_at TIMESTAMPTZ,
  effectiveness TEXT DEFAULT 'Effective',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS compliance_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  target_role TEXT,
  category TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS regulatory_change_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  regulation_code TEXT NOT NULL,
  summary TEXT NOT NULL,
  effective_date DATE,
  source_url TEXT,
  verified_status TEXT DEFAULT 'Verified',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS compliance_approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  requested_by TEXT NOT NULL,
  approved_by TEXT,
  decision TEXT NOT NULL DEFAULT 'Pending',
  notes TEXT,
  decided_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_org_company_id ON organisations(company_id);
CREATE INDEX IF NOT EXISTS idx_obligations_company ON compliance_obligations(company_id);
CREATE INDEX IF NOT EXISTS idx_gst_returns_company ON gst_returns(company_id);
CREATE INDEX IF NOT EXISTS idx_mca_filings_company ON mca_filings(company_id);
CREATE INDEX IF NOT EXISTS idx_risk_reg_company ON compliance_risk_register(company_id);

-- RLS Policies (Organisation isolation + Role-based access)
ALTER TABLE organisations ENABLE ROW LEVEL SECURITY;
ALTER TABLE compliance_obligations ENABLE ROW LEVEL SECURITY;
ALTER TABLE compliance_risk_register ENABLE ROW LEVEL SECURITY;
ALTER TABLE gst_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE gst_returns ENABLE ROW LEVEL SECURITY;
ALTER TABLE mca_filings ENABLE ROW LEVEL SECURITY;
ALTER TABLE statutory_audits ENABLE ROW LEVEL SECURITY;
ALTER TABLE financial_controls ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation_orgs" ON organisations
  FOR ALL USING (company_id = current_setting('request.jwt.claim.companyId', true) OR current_setting('role', true) = 'service_role');

CREATE POLICY "tenant_isolation_obligations" ON compliance_obligations
  FOR ALL USING (company_id = current_setting('request.jwt.claim.companyId', true) OR current_setting('role', true) = 'service_role');

CREATE POLICY "tenant_isolation_gst_returns" ON gst_returns
  FOR ALL USING (company_id = current_setting('request.jwt.claim.companyId', true) OR current_setting('role', true) = 'service_role');

CREATE POLICY "tenant_isolation_mca_filings" ON mca_filings
  FOR ALL USING (company_id = current_setting('request.jwt.claim.companyId', true) OR current_setting('role', true) = 'service_role');
