-- Migration: 20261217_multi_sector_workflow_engine.sql
-- GOVENICS Enterprise Multi-Sector Compliance Workflow Management Engine
-- Normalized, industry-agnostic schema with organization/entity isolation, versioning & RLS.

CREATE TABLE IF NOT EXISTS public.industry_master (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  industry_code TEXT NOT NULL UNIQUE,
  industry_name TEXT NOT NULL,
  sub_industries JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.compliance_functions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  function_key TEXT NOT NULL UNIQUE,
  function_name TEXT NOT NULL,
  description TEXT,
  default_department TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.workflow_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_code TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  state TEXT NOT NULL DEFAULT 'Published' CHECK (
    state IN ('Draft', 'Review', 'Approved', 'Published', 'Retired')
  ),
  organization_id TEXT, -- NULL = global platform template; non-null = org-specific override
  workflow_name TEXT NOT NULL,
  obligation_id TEXT NOT NULL,
  industry_code TEXT NOT NULL,
  sub_industry TEXT,
  function_key TEXT NOT NULL,
  applicability_conditions JSONB NOT NULL DEFAULT '{}'::jsonb,
  stages_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  activities_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  approval_matrix_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  sla_days INTEGER NOT NULL DEFAULT 15,
  escalation_matrix_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  regulatory_refs_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  verification_status TEXT NOT NULL DEFAULT 'Verified',
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (template_code, version)
);

CREATE TABLE IF NOT EXISTS public.worklist_instances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  instance_key TEXT NOT NULL UNIQUE, -- Idempotency key: orgId::entityId::obligationId::activityId::period
  organization_id TEXT NOT NULL,
  legal_entity_id TEXT,
  facility_id TEXT,
  user_id TEXT NOT NULL,
  industry_code TEXT NOT NULL,
  sub_industry TEXT,
  function_key TEXT NOT NULL,
  obligation_id TEXT NOT NULL,
  obligation_title TEXT NOT NULL,
  template_code TEXT NOT NULL,
  template_version INTEGER NOT NULL DEFAULT 1,
  activity_id TEXT NOT NULL,
  activity_title TEXT NOT NULL,
  workflow_stage TEXT NOT NULL DEFAULT 'Task Execution',
  status TEXT NOT NULL DEFAULT 'To Do' CHECK (
    status IN (
      'Draft', 'Scheduled', 'Ready', 'To Do', 'In Progress', 'Blocked',
      'Submitted', 'In Review', 'Revision Required', 'Approved', 'Completed', 'Cancelled'
    )
  ),
  is_overdue BOOLEAN NOT NULL DEFAULT FALSE,
  has_exception BOOLEAN NOT NULL DEFAULT FALSE,
  is_critical BOOLEAN NOT NULL DEFAULT FALSE,
  is_escalated BOOLEAN NOT NULL DEFAULT FALSE,
  risk_classification TEXT NOT NULL DEFAULT 'Medium',
  priority TEXT NOT NULL DEFAULT 'Medium',
  frequency TEXT NOT NULL DEFAULT 'Monthly',
  reporting_period TEXT NOT NULL,
  department TEXT,
  assigned_group TEXT,
  group_lead TEXT,
  responsible_role TEXT,
  responsible_user TEXT,
  accountable_role TEXT,
  reviewer_role TEXT,
  approver_role TEXT,
  escalation_owner TEXT,
  escalation_level INTEGER NOT NULL DEFAULT 0,
  predecessor_keys JSONB NOT NULL DEFAULT '[]'::jsonb,
  sla_start TIMESTAMPTZ DEFAULT NOW(),
  sla_target TIMESTAMPTZ,
  due_date DATE,
  actual_start TIMESTAMPTZ,
  actual_completion TIMESTAMPTZ,
  evidence_requirements TEXT,
  evidence_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  approval_history_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  exception_json JSONB,
  jira_parent_key TEXT,
  jira_issue_key TEXT,
  audit_trail_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wl_inst_org ON public.worklist_instances (organization_id);
CREATE INDEX IF NOT EXISTS idx_wl_inst_ind ON public.worklist_instances (organization_id, industry_code, function_key);
CREATE INDEX IF NOT EXISTS idx_wl_inst_status ON public.worklist_instances (organization_id, status);
CREATE INDEX IF NOT EXISTS idx_wl_inst_due ON public.worklist_instances (organization_id, due_date);

CREATE TABLE IF NOT EXISTS public.workflow_automation_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id TEXT NOT NULL,
  rule_code TEXT NOT NULL,
  trigger_event TEXT NOT NULL,
  conditions_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  actions_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  responsible_owner TEXT,
  is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  last_executed_at TIMESTAMPTZ,
  execution_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (organization_id, rule_code)
);

ALTER TABLE public.worklist_instances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_automation_rules ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'worklist_instances' AND policyname = 'wl_inst_org_isolation'
  ) THEN
    CREATE POLICY wl_inst_org_isolation
      ON public.worklist_instances
      FOR ALL
      USING (
        auth.uid()::text = user_id
        OR organization_id = COALESCE(current_setting('request.jwt.claims', true)::jsonb->>'organization_id', '')
      )
      WITH CHECK (
        auth.uid()::text = user_id
        OR organization_id = COALESCE(current_setting('request.jwt.claims', true)::jsonb->>'organization_id', '')
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'workflow_automation_rules' AND policyname = 'wf_auto_org_isolation'
  ) THEN
    CREATE POLICY wf_auto_org_isolation
      ON public.workflow_automation_rules
      FOR ALL
      USING (
        organization_id = COALESCE(current_setting('request.jwt.claims', true)::jsonb->>'organization_id', '')
      )
      WITH CHECK (
        organization_id = COALESCE(current_setting('request.jwt.claims', true)::jsonb->>'organization_id', '')
      );
  END IF;
END $$;
