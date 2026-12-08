-- supabase/migrations/20261208_icp_compliance_engine.sql
-- GOVENICS ICP-Specific Intelligent Compliance Engine Schema
-- Extends existing GOVENICS auth & GRC tables with relational ICP mappings, obligations, and enquiries.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Organizations
CREATE TABLE IF NOT EXISTS organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  external_company_id TEXT UNIQUE NOT NULL,
  company_name TEXT NOT NULL,
  official_website TEXT,
  country TEXT NOT NULL DEFAULT 'India',
  state TEXT,
  city TEXT,
  industry_sector TEXT,
  sub_industry TEXT,
  employee_count INTEGER,
  organization_size TEXT,
  business_type TEXT,
  business_operations JSONB NOT NULL DEFAULT '[]'::jsonb,
  owner_user_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. User Profiles (linked to GOVENICS auth userId)
CREATE TABLE IF NOT EXISTS user_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT UNIQUE NOT NULL,
  preferred_user_id TEXT,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  mobile_number TEXT,
  designation TEXT,
  account_status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Organization Users (1 Org -> Many Users)
CREATE TABLE IF NOT EXISTS organization_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES user_profiles(user_id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'Enterprise Lead',
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (organization_id, user_id)
);

-- 4. Industries & Subcategories
CREATE TABLE IF NOT EXISTS industries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS industry_subcategories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  industry_id UUID NOT NULL REFERENCES industries(id) ON DELETE CASCADE,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Compliance Categories (20 Domains)
CREATE TABLE IF NOT EXISTS compliance_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Regulatory Sources & Frameworks
CREATE TABLE IF NOT EXISTS regulatory_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  authority_name TEXT NOT NULL,
  jurisdiction TEXT NOT NULL,
  source_url TEXT NOT NULL,
  last_verified_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS regulatory_frameworks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID REFERENCES compliance_categories(id) ON DELETE SET NULL,
  source_id UUID REFERENCES regulatory_sources(id) ON DELETE SET NULL,
  act_name TEXT NOT NULL,
  short_code TEXT UNIQUE NOT NULL,
  jurisdiction TEXT NOT NULL DEFAULT 'India (Central)',
  effective_date DATE,
  version_reference TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Compliance Obligations
CREATE TABLE IF NOT EXISTS compliance_obligations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rule_id TEXT UNIQUE NOT NULL,
  framework_id UUID REFERENCES regulatory_frameworks(id) ON DELETE SET NULL,
  category_name TEXT NOT NULL,
  title TEXT NOT NULL,
  legislation TEXT NOT NULL,
  authority TEXT NOT NULL,
  jurisdiction TEXT NOT NULL,
  deadline TEXT NOT NULL,
  frequency TEXT NOT NULL,
  priority TEXT NOT NULL CHECK (priority IN ('Critical', 'High', 'Medium', 'Low')),
  requirement_type TEXT NOT NULL DEFAULT 'Statutory Requirement',
  description TEXT NOT NULL,
  documentation TEXT NOT NULL,
  recommended_action TEXT NOT NULL,
  source_url TEXT,
  regulatory_reference TEXT,
  effective_date TEXT,
  last_verified_date TEXT,
  version_reference TEXT,
  applicability_conditions JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. ICP Compliance Mappings (Role x Industry x Category)
CREATE TABLE IF NOT EXISTS icp_compliance_mappings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  icp_key TEXT UNIQUE NOT NULL,
  designation_pattern TEXT,
  industry_pattern TEXT,
  sub_industry_pattern TEXT,
  recommended_categories JSONB NOT NULL DEFAULT '[]'::jsonb,
  priority_boost_rules JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Compliance Assessments & Generated Obligations
CREATE TABLE IF NOT EXISTS compliance_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  company_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  icp_label TEXT NOT NULL,
  assessment_scope TEXT NOT NULL DEFAULT 'Complete Compliance Assessment',
  selected_categories JSONB NOT NULL DEFAULT '[]'::jsonb,
  profile_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  summary JSONB NOT NULL DEFAULT '{}'::jsonb,
  generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS assessment_obligations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID NOT NULL REFERENCES compliance_assessments(id) ON DELETE CASCADE,
  rule_id TEXT NOT NULL,
  category_name TEXT NOT NULL,
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Not Started' CHECK (status IN ('Not Started', 'In Progress', 'Completed', 'Overdue', 'Not Applicable', 'Under Review')),
  priority TEXT NOT NULL DEFAULT 'Medium',
  why_applies TEXT,
  notes TEXT,
  internal_deadline TEXT,
  updated_by TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (assessment_id, rule_id)
);

-- 10. Compliance Evidence
CREATE TABLE IF NOT EXISTS compliance_evidence (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  assessment_obligation_id UUID REFERENCES assessment_obligations(id) ON DELETE SET NULL,
  company_id TEXT NOT NULL,
  uploaded_by TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_url TEXT,
  sha256_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Compliance Enquiries & Assignments
CREATE TABLE IF NOT EXISTS compliance_enquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_id TEXT UNIQUE NOT NULL,
  organization_id UUID REFERENCES organizations(id) ON DELETE SET NULL,
  company_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  full_name TEXT NOT NULL,
  designation TEXT,
  organization_name TEXT,
  industry TEXT,
  location TEXT,
  email TEXT NOT NULL,
  contact_number TEXT NOT NULL,
  compliance_categories JSONB NOT NULL DEFAULT '[]'::jsonb,
  nature_of_enquiry TEXT NOT NULL,
  description TEXT NOT NULL,
  preferred_consultation_date DATE,
  status TEXT NOT NULL DEFAULT 'Submitted' CHECK (status IN ('Submitted', 'Under Review', 'Assigned', 'In Progress', 'Resolved', 'Closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS enquiry_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enquiry_id UUID NOT NULL REFERENCES compliance_enquiries(id) ON DELETE CASCADE,
  assigned_expert_name TEXT NOT NULL,
  assigned_expert_email TEXT,
  assigned_by TEXT,
  notes TEXT,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_org_users_user_id ON organization_users(user_id);
CREATE INDEX IF NOT EXISTS idx_assessments_company_id ON compliance_assessments(company_id);
CREATE INDEX IF NOT EXISTS idx_assessment_obligations_assessment_id ON assessment_obligations(assessment_id);
CREATE INDEX IF NOT EXISTS idx_enquiries_company_id ON compliance_enquiries(company_id);
CREATE INDEX IF NOT EXISTS idx_enquiries_status ON compliance_enquiries(status);

-- Row Level Security (RLS)
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE organization_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE compliance_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE assessment_obligations ENABLE ROW LEVEL SECURITY;
ALTER TABLE compliance_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE compliance_enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE enquiry_assignments ENABLE ROW LEVEL SECURITY;

-- Service role / backend API full access + authenticated tenant isolation
CREATE POLICY "org_tenant_isolation" ON organizations
  FOR ALL USING (owner_user_id = current_setting('request.jwt.claim.sub', true) OR current_setting('role', true) = 'service_role');

CREATE POLICY "assessments_tenant_isolation" ON compliance_assessments
  FOR ALL USING (user_id = current_setting('request.jwt.claim.sub', true) OR current_setting('role', true) = 'service_role');

CREATE POLICY "enquiries_tenant_isolation" ON compliance_enquiries
  FOR ALL USING (user_id = current_setting('request.jwt.claim.sub', true) OR current_setting('role', true) = 'service_role');
