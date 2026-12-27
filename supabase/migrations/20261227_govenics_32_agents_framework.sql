-- supabase/migrations/20261227_govenics_32_agents_framework.sql
-- GOVENICS 32-Agent GRC Framework: Versioned Prompt Library & Agent Execution Telemetry
-- Supports split architecture: 16 LLM Agents on Supabase Edge Functions + 16 Non-LLM Agents on Vercel

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Versioned Prompt Library Table (for all 16 Supabase LLM Agents)
CREATE TABLE IF NOT EXISTS agent_prompt_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prompt_id TEXT UNIQUE NOT NULL,
  agent_id TEXT NOT NULL,
  version TEXT NOT NULL DEFAULT '1.0.0',
  name TEXT NOT NULL,
  runtime TEXT NOT NULL DEFAULT 'supabase' CHECK (runtime IN ('supabase', 'vercel')),
  system_prompt TEXT NOT NULL,
  output_schema JSONB NOT NULL DEFAULT '{}'::jsonb,
  temperature NUMERIC(3,2) NOT NULL DEFAULT 0.10,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Unified Agent Execution Audit & Telemetry Log (Vercel + Supabase)
CREATE TABLE IF NOT EXISTS agent_execution_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT NOT NULL,
  user_id TEXT,
  agent_id TEXT NOT NULL,
  runtime TEXT NOT NULL,
  provider TEXT NOT NULL DEFAULT 'deterministic',
  model TEXT NOT NULL DEFAULT 'rule-engine',
  prompt_version TEXT,
  latency_ms INTEGER NOT NULL DEFAULT 0,
  prompt_tokens INTEGER NOT NULL DEFAULT 0,
  completion_tokens INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'success',
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_agent_logs_company ON agent_execution_logs(company_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_agent_logs_agent ON agent_execution_logs(agent_id, runtime);

-- Row Level Security
ALTER TABLE agent_prompt_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_execution_logs ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'agent_prompt_templates' AND policyname = 'agent_prompts_read_all') THEN
    CREATE POLICY "agent_prompts_read_all" ON agent_prompt_templates FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'agent_execution_logs' AND policyname = 'agent_logs_org_isolation') THEN
    CREATE POLICY "agent_logs_org_isolation" ON agent_execution_logs FOR ALL
      USING (company_id = current_setting('request.jwt.claim.companyId', true) OR current_setting('role', true) = 'service_role');
  END IF;
END $$;
