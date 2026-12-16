-- Migration: 20261216_healthcare_compliance.sql
-- Healthcare Industry Compliance Implementation Engine (Facility-Scoped & RLS Isolated)

CREATE TABLE IF NOT EXISTS public.healthcare_facility_implementations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  industry_profile_id TEXT NOT NULL,
  classification_id TEXT NOT NULL CHECK (
    classification_id IN ('diagnostic-labs', 'small-hospitals', 'private-hospitals', 'large-hospitals')
  ),
  compliance_id TEXT NOT NULL,
  function_key TEXT NOT NULL,
  compliance_name TEXT NOT NULL,
  authority TEXT,
  act_and_rule TEXT,
  periodicity TEXT,
  next_due_date DATE,
  risk_classification TEXT DEFAULT 'Medium',
  status TEXT NOT NULL DEFAULT 'Not Started' CHECK (
    status IN ('Not Started', 'To Do', 'In Progress', 'In Review', 'Completed', 'Overdue')
  ),
  responsible_department TEXT,
  responsible_person TEXT,
  reviewer_approver TEXT,
  raci_json JSONB DEFAULT '{}'::jsonb,
  subtasks_json JSONB DEFAULT '[]'::jsonb,
  evidence_refs_json JSONB DEFAULT '[]'::jsonb,
  capa_triggered BOOLEAN DEFAULT FALSE,
  capa_notes TEXT,
  overdue_alert BOOLEAN DEFAULT FALSE,
  jira_issue_key TEXT,
  legal_verification_status TEXT DEFAULT 'Verified',
  activated_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (organization_id, classification_id, compliance_id)
);

CREATE INDEX IF NOT EXISTS idx_hc_impl_org_cls
  ON public.healthcare_facility_implementations (organization_id, classification_id);

CREATE INDEX IF NOT EXISTS idx_hc_impl_user
  ON public.healthcare_facility_implementations (user_id);

ALTER TABLE public.healthcare_facility_implementations ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'healthcare_facility_implementations'
      AND policyname = 'hc_impl_org_isolation_select'
  ) THEN
    CREATE POLICY hc_impl_org_isolation_select
      ON public.healthcare_facility_implementations
      FOR SELECT
      USING (
        auth.uid()::text = user_id
        OR organization_id = COALESCE(current_setting('request.jwt.claims', true)::jsonb->>'organization_id', '')
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'healthcare_facility_implementations'
      AND policyname = 'hc_impl_org_isolation_modify'
  ) THEN
    CREATE POLICY hc_impl_org_isolation_modify
      ON public.healthcare_facility_implementations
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
END $$;
