-- 20261218_organization_setup_centre.sql
-- Organization Setup Centre schema (8 modules) keyed on canonical company_id TEXT
-- with strict tenant isolation RLS policies.

-- 1. Organization Setup Profile & Readiness State
CREATE TABLE IF NOT EXISTS public.org_setup_profiles (
  company_id TEXT PRIMARY KEY,
  legal_name TEXT NOT NULL DEFAULT '',
  trade_name TEXT DEFAULT '',
  registration_type TEXT DEFAULT '',
  cin_or_reg_no TEXT DEFAULT '',
  pan_number TEXT DEFAULT '',
  gstin_primary TEXT DEFAULT '',
  official_website TEXT DEFAULT '',
  country TEXT DEFAULT 'India',
  state TEXT DEFAULT '',
  city TEXT DEFAULT '',
  industry_mode TEXT DEFAULT 'other',
  industry_sector TEXT DEFAULT '',
  sub_industry TEXT DEFAULT '',
  facility_classification TEXT DEFAULT '',
  employee_count INTEGER DEFAULT 0,
  annual_turnover_band TEXT DEFAULT '',
  financial_year_start_month INTEGER DEFAULT 4,
  currency TEXT DEFAULT 'INR',
  step_statuses JSONB NOT NULL DEFAULT '{}'::jsonb,
  readiness_score INTEGER NOT NULL DEFAULT 0,
  signed_off_at TIMESTAMPTZ,
  signed_off_by TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Master Data: Facilities / Plants / Hospitals / Branches
CREATE TABLE IF NOT EXISTS public.org_facilities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  facility_name TEXT NOT NULL,
  facility_code TEXT DEFAULT '',
  facility_type TEXT NOT NULL DEFAULT 'Main Facility',
  state TEXT DEFAULT '',
  city TEXT DEFAULT '',
  address TEXT DEFAULT '',
  headcount INTEGER DEFAULT 0,
  bed_capacity INTEGER DEFAULT 0,
  is_primary BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_org_facilities_company ON public.org_facilities(company_id);

-- 3. Master Data: Departments
CREATE TABLE IF NOT EXISTS public.org_departments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  facility_id UUID REFERENCES public.org_facilities(id) ON DELETE SET NULL,
  department_name TEXT NOT NULL,
  function_key TEXT DEFAULT '',
  head_name TEXT DEFAULT '',
  head_email TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_org_departments_company ON public.org_departments(company_id);

-- 4. Master Data: Statutory Registrations & Licenses
CREATE TABLE IF NOT EXISTS public.org_statutory_registrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  facility_id UUID REFERENCES public.org_facilities(id) ON DELETE SET NULL,
  registration_type TEXT NOT NULL,
  registration_number TEXT NOT NULL,
  issuing_authority TEXT DEFAULT '',
  valid_from DATE,
  valid_until DATE,
  status TEXT NOT NULL DEFAULT 'Active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_org_stat_reg_company ON public.org_statutory_registrations(company_id);

-- 5. Business Process Setup (Operational Applicability Triggers)
CREATE TABLE IF NOT EXISTS public.org_business_processes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  facility_id UUID REFERENCES public.org_facilities(id) ON DELETE SET NULL,
  process_code TEXT NOT NULL,
  process_name TEXT NOT NULL,
  category TEXT DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT false,
  attributes JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (company_id, process_code)
);
CREATE INDEX IF NOT EXISTS idx_org_processes_company ON public.org_business_processes(company_id);

-- 6. Roles & Responsibilities (Function-Level RACI & Approval Matrix)
CREATE TABLE IF NOT EXISTS public.org_roles_raci (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  function_key TEXT NOT NULL,
  function_name TEXT NOT NULL,
  responsible_role TEXT NOT NULL DEFAULT 'FO',
  accountable_role TEXT NOT NULL DEFAULT 'DH',
  consulted_role TEXT DEFAULT 'LEG',
  informed_role TEXT DEFAULT 'CCO',
  approval_required BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (company_id, function_key)
);
CREATE INDEX IF NOT EXISTS idx_org_roles_raci_company ON public.org_roles_raci(company_id);

-- 7. Key Persons & Statutory Ownership Directory
CREATE TABLE IF NOT EXISTS public.org_key_persons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  facility_id UUID REFERENCES public.org_facilities(id) ON DELETE SET NULL,
  department_name TEXT DEFAULT '',
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT DEFAULT '',
  statutory_role TEXT NOT NULL,
  function_keys TEXT[] NOT NULL DEFAULT '{}',
  jira_account_id TEXT DEFAULT '',
  is_primary BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_org_key_persons_company ON public.org_key_persons(company_id);

-- 8. Notifications, Communication & Escalation Rules
CREATE TABLE IF NOT EXISTS public.org_notification_rules (
  company_id TEXT PRIMARY KEY,
  email_enabled BOOLEAN NOT NULL DEFAULT true,
  in_app_enabled BOOLEAN NOT NULL DEFAULT true,
  webhook_enabled BOOLEAN NOT NULL DEFAULT false,
  webhook_url TEXT DEFAULT '',
  reminder_days INTEGER[] NOT NULL DEFAULT '{30,15,7,1}',
  escalation_l1_role TEXT NOT NULL DEFAULT 'Responsible Owner',
  escalation_l2_role TEXT NOT NULL DEFAULT 'Department Head',
  escalation_l3_role TEXT NOT NULL DEFAULT 'CCO / Medical Superintendent',
  escalation_after_days_l2 INTEGER NOT NULL DEFAULT 3,
  escalation_after_days_l3 INTEGER NOT NULL DEFAULT 7,
  digest_frequency TEXT NOT NULL DEFAULT 'Weekly',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. Compliance Discovery & Activation Ledger
CREATE TABLE IF NOT EXISTS public.org_discovered_obligations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  template_id TEXT NOT NULL,
  compliance_name TEXT NOT NULL,
  function_key TEXT NOT NULL,
  applicability_status TEXT NOT NULL DEFAULT 'Applicable',
  applicability_reason TEXT DEFAULT '',
  owner_email TEXT DEFAULT '',
  activated_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (company_id, template_id)
);
CREATE INDEX IF NOT EXISTS idx_org_discovered_company ON public.org_discovered_obligations(company_id);

-- Enable Row Level Security & Tenant Isolation Policies
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'org_setup_profiles',
    'org_facilities',
    'org_departments',
    'org_statutory_registrations',
    'org_business_processes',
    'org_roles_raci',
    'org_key_persons',
    'org_notification_rules',
    'org_discovered_obligations'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('DROP POLICY IF EXISTS tenant_isolation_%I ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE POLICY tenant_isolation_%I ON public.%I FOR ALL USING (company_id = current_setting(''app.current_company_id'', true) OR current_setting(''role'', true) = ''service_role'');',
      tbl,
      tbl
    );
  END LOOP;
END $$;
