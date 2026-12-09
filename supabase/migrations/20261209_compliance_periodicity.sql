-- supabase/migrations/20261209_compliance_periodicity.sql
-- GOVENICS GRC — Compliance Periodicity Management Module
-- Extends existing compliance_obligations & compliance_calendar without duplicating auth/org tables.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Multi-Entity Hierarchy (Parent Organizations, Subsidiaries, Business Units, Locations)
CREATE TABLE IF NOT EXISTS compliance_entities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  entity_code TEXT NOT NULL,
  entity_name TEXT NOT NULL,
  entity_type TEXT NOT NULL DEFAULT 'Subsidiary', -- Parent Organization | Subsidiary | Business Unit | Branch / Facility
  parent_entity_id UUID REFERENCES compliance_entities(id) ON DELETE SET NULL,
  industry TEXT,
  sub_industry TEXT,
  jurisdiction_country TEXT NOT NULL DEFAULT 'India',
  jurisdiction_state TEXT,
  responsible_person TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(company_id, entity_code)
);

-- 2. Extend existing compliance_obligations with periodicity columns if not present
ALTER TABLE compliance_obligations
  ADD COLUMN IF NOT EXISTS entity_id UUID REFERENCES compliance_entities(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS business_unit TEXT,
  ADD COLUMN IF NOT EXISTS periodicity_type TEXT NOT NULL DEFAULT 'Monthly',
  ADD COLUMN IF NOT EXISTS effective_date DATE,
  ADD COLUMN IF NOT EXISTS grace_period_days INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS reviewer_approver TEXT;

-- 3. Compliance Periodicity Rules (Configurable per obligation & entity)
CREATE TABLE IF NOT EXISTS compliance_periodicity_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  rule_key TEXT NOT NULL,
  obligation_id UUID REFERENCES compliance_obligations(id) ON DELETE CASCADE,
  entity_id UUID REFERENCES compliance_entities(id) ON DELETE SET NULL,
  entity_name TEXT,
  business_unit TEXT,
  compliance_name TEXT NOT NULL,
  compliance_category TEXT NOT NULL,
  industry TEXT,
  jurisdiction_country TEXT NOT NULL DEFAULT 'India',
  jurisdiction_state TEXT,
  description TEXT,
  periodicity_type TEXT NOT NULL CHECK (
    periodicity_type IN (
      'Daily', 'Weekly', 'Monthly', 'Quarterly', 'Half-Yearly',
      'Annually', 'Biennially', 'Event-Based', 'One-Time',
      'Renewal-Based', 'Custom Periodicity'
    )
  ),
  effective_date DATE NOT NULL DEFAULT CURRENT_DATE,
  due_date DATE,
  statutory_deadline_label TEXT,
  grace_period_days INTEGER NOT NULL DEFAULT 0,
  responsible_person TEXT,
  reviewer_approver TEXT,
  evidence_requirements TEXT,
  periodicity_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  reminder_config JSONB NOT NULL DEFAULT '{"offsets":[30,15,7,3,0],"escalations":[]}'::jsonb,
  status TEXT NOT NULL DEFAULT 'Active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(company_id, rule_key)
);

-- 4. Compliance Cycles (Unique per rule + period_key to prevent duplicates)
CREATE TABLE IF NOT EXISTS compliance_cycles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  rule_id UUID NOT NULL REFERENCES compliance_periodicity_rules(id) ON DELETE CASCADE,
  entity_id UUID REFERENCES compliance_entities(id) ON DELETE SET NULL,
  cycle_key TEXT NOT NULL,
  period_label TEXT NOT NULL,
  period_start DATE,
  period_end DATE,
  due_date DATE NOT NULL,
  grace_end_date DATE,
  status TEXT NOT NULL DEFAULT 'Upcoming' CHECK (
    status IN ('Upcoming', 'Due Soon', 'In Progress', 'Completed', 'Overdue', 'Not Applicable')
  ),
  completed_at TIMESTAMPTZ,
  completed_by TEXT,
  evidence_notes TEXT,
  trigger_event_name TEXT,
  trigger_event_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(rule_id, cycle_key)
);

-- 5. Compliance Deadlines (Normalized deadline tracking linked to cycles)
CREATE TABLE IF NOT EXISTS compliance_deadlines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  cycle_id UUID NOT NULL REFERENCES compliance_cycles(id) ON DELETE CASCADE,
  statutory_due_date DATE NOT NULL,
  internal_target_date DATE,
  grace_end_date DATE,
  is_overdue BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(cycle_id)
);

-- 6. Compliance Reminders (Deduplicated per cycle + offset + tier)
CREATE TABLE IF NOT EXISTS compliance_reminders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  cycle_id UUID NOT NULL REFERENCES compliance_cycles(id) ON DELETE CASCADE,
  offset_days INTEGER NOT NULL,
  scheduled_for DATE NOT NULL,
  recipient_role TEXT NOT NULL,
  recipient_name TEXT,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Sent', 'Acknowledged', 'Dismissed')),
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(cycle_id, offset_days, recipient_role)
);

-- 7. Compliance Escalations (4-tier escalation workflow)
CREATE TABLE IF NOT EXISTS compliance_escalations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  cycle_id UUID NOT NULL REFERENCES compliance_cycles(id) ON DELETE CASCADE,
  tier INTEGER NOT NULL CHECK (tier BETWEEN 1 AND 4),
  tier_label TEXT NOT NULL, -- Responsible Person | Compliance Officer | Department Head | Compliance Head / Management
  escalated_to TEXT NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'Acknowledged', 'Resolved')),
  escalated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(cycle_id, tier)
);

-- 8. Compliance Periodicity History (Immutable audit trail)
CREATE TABLE IF NOT EXISTS compliance_periodicity_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  rule_id UUID REFERENCES compliance_periodicity_rules(id) ON DELETE SET NULL,
  cycle_id UUID REFERENCES compliance_cycles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  previous_status TEXT,
  new_status TEXT,
  actor TEXT NOT NULL,
  notes TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_comp_entities_company ON compliance_entities(company_id);
CREATE INDEX IF NOT EXISTS idx_comp_rules_company_periodicity ON compliance_periodicity_rules(company_id, periodicity_type);
CREATE INDEX IF NOT EXISTS idx_comp_cycles_company_due ON compliance_cycles(company_id, due_date, status);
CREATE INDEX IF NOT EXISTS idx_comp_reminders_company_sched ON compliance_reminders(company_id, scheduled_for, status);
CREATE INDEX IF NOT EXISTS idx_comp_history_company ON compliance_periodicity_history(company_id, created_at DESC);

-- Row Level Security (Tenant & Entity Isolation)
ALTER TABLE compliance_entities ENABLE ROW LEVEL SECURITY;
ALTER TABLE compliance_periodicity_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE compliance_cycles ENABLE ROW LEVEL SECURITY;
ALTER TABLE compliance_deadlines ENABLE ROW LEVEL SECURITY;
ALTER TABLE compliance_reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE compliance_escalations ENABLE ROW LEVEL SECURITY;
ALTER TABLE compliance_periodicity_history ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'compliance_entities',
    'compliance_periodicity_rules',
    'compliance_cycles',
    'compliance_deadlines',
    'compliance_reminders',
    'compliance_escalations',
    'compliance_periodicity_history'
  ] LOOP
    EXECUTE format('DROP POLICY IF EXISTS tenant_isolation_%I ON %I', tbl, tbl);
    EXECUTE format(
      'CREATE POLICY tenant_isolation_%I ON %I USING (company_id = current_setting(''app.current_company_id'', true) OR current_setting(''role'', true) = ''service_role'')',
      tbl, tbl
    );
  END LOOP;
END $$;
