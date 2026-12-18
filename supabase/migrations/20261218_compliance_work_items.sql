-- 20261218_compliance_work_items.sql
-- Canonical Worklist Management Engine Schema
-- Logically separates Compliance Obligation, Period, Work Item, Dependencies, Approvals & Exceptions.
-- Tenant isolated via company_id TEXT NOT NULL + Supabase RLS.

-- 1. Canonical Compliance Work Items
CREATE TABLE IF NOT EXISTS public.compliance_work_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  work_item_code TEXT NOT NULL,
  company_id TEXT NOT NULL,
  organization_name TEXT DEFAULT '',
  legal_entity TEXT DEFAULT '',
  compliance_id TEXT NOT NULL,
  compliance_name TEXT NOT NULL,
  compliance_function TEXT NOT NULL,
  compliance_period TEXT NOT NULL DEFAULT '',
  department TEXT NOT NULL DEFAULT '',
  subdepartment TEXT DEFAULT '',
  facility_location TEXT DEFAULT '',
  ward_or_branch TEXT DEFAULT '',
  responsible_role TEXT NOT NULL DEFAULT '',
  assigned_employee TEXT NOT NULL DEFAULT '',
  assigned_email TEXT DEFAULT '',
  accountable_owner TEXT DEFAULT '',
  reviewer_approver TEXT DEFAULT '',
  backup_owner TEXT DEFAULT '',
  regulatory_authority TEXT DEFAULT '',
  jurisdiction TEXT DEFAULT 'India',
  start_date DATE,
  due_date DATE,
  recurrence_frequency TEXT DEFAULT 'Monthly',
  priority TEXT NOT NULL DEFAULT 'Medium' CHECK (priority IN ('Critical', 'High', 'Medium', 'Low')),
  risk_classification TEXT NOT NULL DEFAULT 'Medium' CHECK (risk_classification IN ('Critical', 'High', 'Medium', 'Low')),
  execution_status TEXT NOT NULL DEFAULT 'To Do' CHECK (
    execution_status IN (
      'To Do',
      'In Progress',
      'Blocked',
      'In Review',
      'Rework Required',
      'Completed',
      'Cancelled'
    )
  ),
  approval_status TEXT NOT NULL DEFAULT 'Pending' CHECK (
    approval_status IN ('Not Required', 'Pending', 'Under Review', 'Approved', 'Rejected', 'Rework Required')
  ),
  evidence_refs JSONB NOT NULL DEFAULT '[]'::jsonb,
  jira_issue_key TEXT DEFAULT '',
  jira_sync_status TEXT NOT NULL DEFAULT 'Not Synced' CHECK (
    jira_sync_status IN ('Not Synced', 'Linked', 'Synced', 'Demo Isolated', 'Error')
  ),
  is_demo BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (company_id, work_item_code)
);

CREATE INDEX IF NOT EXISTS idx_cwi_company ON public.compliance_work_items(company_id);
CREATE INDEX IF NOT EXISTS idx_cwi_dept ON public.compliance_work_items(company_id, department);
CREATE INDEX IF NOT EXISTS idx_cwi_status ON public.compliance_work_items(company_id, execution_status);
CREATE INDEX IF NOT EXISTS idx_cwi_due ON public.compliance_work_items(company_id, due_date);
CREATE INDEX IF NOT EXISTS idx_cwi_assigned ON public.compliance_work_items(company_id, assigned_email);

-- 2. Work Item Dependencies (Predecessor -> Successor)
CREATE TABLE IF NOT EXISTS public.compliance_work_item_dependencies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  work_item_id UUID NOT NULL REFERENCES public.compliance_work_items(id) ON DELETE CASCADE,
  depends_on_work_item_id UUID NOT NULL REFERENCES public.compliance_work_items(id) ON DELETE CASCADE,
  dependency_type TEXT NOT NULL DEFAULT 'Finish-to-Start' CHECK (
    dependency_type IN ('Finish-to-Start', 'Approval-Gate', 'Evidence-Prerequisite')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (work_item_id, depends_on_work_item_id)
);
CREATE INDEX IF NOT EXISTS idx_cwi_dep_company ON public.compliance_work_item_dependencies(company_id);

-- 3. Separate Approval Records
CREATE TABLE IF NOT EXISTS public.compliance_work_item_approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  work_item_id UUID NOT NULL REFERENCES public.compliance_work_items(id) ON DELETE CASCADE,
  approver_role TEXT NOT NULL,
  approver_name TEXT NOT NULL,
  decision TEXT NOT NULL DEFAULT 'Pending' CHECK (
    decision IN ('Pending', 'Approved', 'Rejected', 'Rework Required')
  ),
  remarks TEXT DEFAULT '',
  decided_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_cwi_app_company ON public.compliance_work_item_approvals(company_id);

-- 4. Separate Exception Records
CREATE TABLE IF NOT EXISTS public.compliance_work_item_exceptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  work_item_id UUID NOT NULL REFERENCES public.compliance_work_items(id) ON DELETE CASCADE,
  exception_type TEXT NOT NULL CHECK (
    exception_type IN ('Overdue', 'Missing Evidence', 'Rejected Submission', 'Blocked', 'Ownership Gap', 'Escalated')
  ),
  severity TEXT NOT NULL DEFAULT 'High' CHECK (severity IN ('Critical', 'High', 'Medium', 'Low')),
  description TEXT NOT NULL,
  escalation_level INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'In Remediation', 'Resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_cwi_exc_company ON public.compliance_work_item_exceptions(company_id);

-- 5. Work Item Comments & Activity History
CREATE TABLE IF NOT EXISTS public.compliance_work_item_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  work_item_id UUID NOT NULL REFERENCES public.compliance_work_items(id) ON DELETE CASCADE,
  author_name TEXT NOT NULL,
  author_role TEXT DEFAULT '',
  comment_text TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_cwi_cmt_company ON public.compliance_work_item_comments(company_id);

-- Enable Row Level Security & Strict Tenant Isolation
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'compliance_work_items',
    'compliance_work_item_dependencies',
    'compliance_work_item_approvals',
    'compliance_work_item_exceptions',
    'compliance_work_item_comments'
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
