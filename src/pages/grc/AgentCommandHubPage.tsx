// src/pages/grc/AgentCommandHubPage.tsx
// GOVENICS 32-Agent Autonomous GRC Command Hub
// Displays live 32-agent architecture (16 Vercel Non-LLM + 16 Supabase LLM),
// automatic workflow triggers, and live interactive execution console.

import { useEffect, useMemo, useState } from "react";
import { Layout } from "@/components/layout/Layout";
import { useAuth } from "@/context/AuthContext";
import {
  Bot,
  Cpu,
  Play,
  RefreshCw,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Layers,
  Zap,
  ShieldCheck,
} from "lucide-react";

interface AgentMeta {
  id: string;
  group: number;
  groupName: string;
  name: string;
  load: string;
  agentType: string;
  classification: string;
  runtime: "vercel" | "supabase";
}

const AUTO_WORKFLOWS = [
  {
    id: "regulatory-intelligence",
    label: "Regulatory Intelligence, Due-Date & Penalty Check",
    agents: 13,
    autoHook: "POST /api/regulatory/extract & /api/agents/extract",
    samplePayload: {
      actShortTitle: "Bio-Medical Waste Management Rules, 2016",
      sectionNumber: "Rule 4 & Rule 10",
      provisionText:
        "Every hospital occupier shall segregate biomedical waste into colour-coded bins, obtain SPCB authorization, and submit Annual Report Form IV by June 30. Non-compliance attracts penalty under Section 15 of EPA 1986 up to Rs 1,00,000 or 5 years imprisonment.",
      offeringCategory: "ehs",
    },
  },
  {
    id: "applicability",
    label: "Applicability & Statutory Exemption Assessment",
    agents: 3,
    autoHook: "POST /api/regulatory/applicability",
    samplePayload: {
      industry: "Healthcare",
      state: "Tamil Nadu",
      employeeCount: 350,
      processes: ["Clinical Laboratory", "Pharmacy", "Biomedical Waste"],
    },
  },
  {
    id: "periodicity-rule",
    label: "Periodicity, Due-Date & Jira Work-Item Analysis",
    agents: 5,
    autoHook: "POST /api/compliance/periodicity (create_rule)",
    samplePayload: {
      complianceName: "TNPCB Annual Biomedical Waste Return (Form IV)",
      description: "Annual submission to Tamil Nadu Pollution Control Board before June 30",
      periodicityType: "Annually",
      dueDate: "2027-06-30",
      complianceCategory: "EHS & Facilities",
    },
  },
  {
    id: "evidence-validation",
    label: "Evidence Metadata Extraction, Matching & Validation",
    agents: 3,
    autoHook: "POST /api/grc/evidence-repo",
    samplePayload: {
      title: "TNPCB Bio-Medical Waste Authorization Certificate",
      fileName: "tnpcb_bmw_auth_2026.pdf",
      regulation: "Bio-Medical Waste Management Rules 2016",
      issuingAuthority: "Tamil Nadu Pollution Control Board",
      registrationNumber: "TNPCB/BMW/2026/0482",
      expiryDate: "2027-03-31",
    },
  },
  {
    id: "risk-penalty",
    label: "Risk Scoring & Statutory Penalty Impact Analysis",
    agents: 4,
    autoHook: "POST /api/grc/risk-items",
    samplePayload: {
      title: "Delayed Fire NOC Renewal for Multi-Specialty Hospital Block",
      description: "Fire Safety NOC expires in 15 days; pending mock drill and hydrant inspection.",
      regulation: "State Fire Safety Act & NBC Part 4",
      department: "EHS & Facilities",
      licenseRevocation: true,
      financialPenaltyInr: 500000,
    },
  },
  {
    id: "audit-management",
    label: "Audit Scope, Checklist & Finding Drafting",
    agents: 3,
    autoHook: "POST /api/compliance/audits",
    samplePayload: {
      auditTitle: "Q4 Statutory EHS & Clinical Compliance Audit",
      auditType: "Internal Statutory Audit",
      department: "EHS & Facilities",
      observations: "Segregation logs updated; Form IV draft pending CCO sign-off.",
    },
  },
  {
    id: "capa-validation",
    label: "CAPA Root-Cause, Validation & Effectiveness Criteria",
    agents: 3,
    autoHook: "POST /api/grc/remediation",
    samplePayload: {
      title: "Automate Pre-Expiry License Renewal Alerts",
      regulation: "Bio-Medical Waste Management Rules 2016",
      rootCause: "Manual spreadsheet tracking caused missed T-30 renewal notice.",
      correctiveActions: ["Enable automated T-30, T-15, and T-7 escalation alerts in GOVENICS"],
      owner: "Chief Compliance Officer",
      targetCompletionDate: "2027-01-31",
    },
  },
  {
    id: "executive-intelligence",
    label: "Executive Prioritization, Synthesis & Comms",
    agents: 4,
    autoHook: "POST /api/compliance/generate",
    samplePayload: {
      companyName: "Enterprise Organization",
      items: [
        { id: "OBL-1", title: "Fire Safety NOC Renewal", priority: "Critical", dueDate: "2027-01-10", downstreamDependents: 3 },
        { id: "OBL-2", title: "EPF Monthly Challan", priority: "High", dueDate: "2027-01-15", downstreamDependents: 1 },
      ],
    },
  },
];

export default function AgentCommandHubPage() {
  const { user, company } = useAuth();
  const [agents, setAgents] = useState<AgentMeta[]>([]);
  const [arch, setArch] = useState<{ vercelNonLlmCount: number; supabaseLlmCount: number; activeLlmProvider: string } | null>(null);
  const [groupFilter, setGroupFilter] = useState<number | "all">("all");
  const [loading, setLoading] = useState(true);
  const [runningId, setRunningId] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const loadCatalogue = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/agents/catalogue");
      const json = await res.json();
      if (json?.success) {
        setAgents(json.allAgents || []);
        setArch(json.architecture || null);
      }
    } catch (e: any) {
      setError(e?.message || "Failed to load 32-agent catalogue.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    document.title = "32-Agent AI Hub | GOVENICS GRC";
    loadCatalogue();
  }, []);

  const runWorkflow = async (wf: (typeof AUTO_WORKFLOWS)[number]) => {
    setRunningId(wf.id);
    setError(null);
    try {
      const res = await fetch("/api/agents/auto-workflow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workflow: wf.id,
          payload: wf.samplePayload,
          companyId: company?.companyId || user?.companyId || "system",
          userId: user?.userId || null,
        }),
      });
      const json = await res.json();
      setLastResult({ kind: "workflow", title: wf.label, data: json });
    } catch (e: any) {
      setError(e?.message || "Workflow execution failed.");
    } finally {
      setRunningId(null);
    }
  };

  const runSingleAgent = async (agent: AgentMeta) => {
    setRunningId(agent.id);
    setError(null);
    try {
      const res = await fetch("/api/agents/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agentId: agent.id,
          input: {
            regulationName: "Bio-Medical Waste Management Rules 2016",
            title: "Bio-Medical Waste Management Rules 2016",
            clauseRef: "Rule 4",
            text: "Every hospital occupier shall segregate biomedical waste into colour-coded bins and submit Form IV annually by June 30.",
            obligation: "Submit Form IV annually by June 30",
            organizationProfile: {
              industry: company?.industrySector || "Healthcare",
              state: company?.state || "Tamil Nadu",
              headcount: Number(company?.employeeCount || 250),
            },
          },
          companyId: company?.companyId || user?.companyId || "system",
          userId: user?.userId || null,
        }),
      });
      const json = await res.json();
      setLastResult({ kind: "agent", title: `${agent.id} — ${agent.name}`, data: json });
    } catch (e: any) {
      setError(e?.message || "Agent execution failed.");
    } finally {
      setRunningId(null);
    }
  };

  const groups = useMemo(() => {
    const map = new Map<number, string>();
    agents.forEach((a) => map.set(a.group, a.groupName));
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [agents]);

  const visibleAgents = useMemo(
    () => (groupFilter === "all" ? agents : agents.filter((a) => a.group === groupFilter)),
    [agents, groupFilter]
  );

  return (
    <Layout>
      <div className="space-y-6 text-left">
        {/* Executive Navy-to-Royal-Blue Hero */}
        <div className="rounded-2xl bg-gradient-to-r from-[#0C1B3A] via-[#102D78] to-[#2457D6] text-white p-6 shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-[10px] font-extrabold uppercase tracking-wider">
              <Bot className="w-3.5 h-3.5" />
              <span>Autonomous 32-Agent GRC Engine</span>
              <span>·</span>
              <span>Auto-Triggered Across All Modules</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              GOVENICS 32-Agent AI Command Hub
            </h1>
            <p className="text-xs sm:text-sm text-blue-100 max-w-2xl">
              16 deterministic Vercel Node.js agents + 16 Supabase Edge Function LLM agents automatically performing regulatory intelligence, penalty checking, due-date identification, evidence validation, risk scoring, and CAPA verification.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="px-4 py-2.5 rounded-2xl bg-white/15 border border-white/20 text-right">
              <div className="text-[10px] font-bold uppercase text-blue-200">Active Agents</div>
              <div className="text-2xl font-black tabular-nums">{agents.length || 32}</div>
            </div>
            <button
              type="button"
              onClick={loadCatalogue}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-[#0C1B3A] hover:bg-blue-50 text-xs font-extrabold"
            >
              <RefreshCw className={`w-4 h-4 text-[#2457D6] ${loading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Architecture Stat Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500 flex items-center gap-1.5"><Bot className="w-3.5 h-3.5 text-[#2457D6]" /> Total GRC Agents</div>
            <div className="text-2xl font-black text-[#0C1B3A] mt-1 tabular-nums">{agents.length || 32}</div>
            <div className="text-[11px] text-slate-400">Across 6 GRC domains</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500 flex items-center gap-1.5"><Cpu className="w-3.5 h-3.5 text-[#102D78]" /> Vercel Non-LLM Agents</div>
            <div className="text-2xl font-black text-[#102D78] mt-1 tabular-nums">{arch?.vercelNonLlmCount ?? 16}</div>
            <div className="text-[11px] text-slate-400">Deterministic rule &amp; tool engines</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500 flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5 text-[#2457D6]" /> Supabase LLM Agents</div>
            <div className="text-2xl font-black text-[#2457D6] mt-1 tabular-nums">{arch?.supabaseLlmCount ?? 16}</div>
            <div className="text-[11px] text-slate-400">Edge Function (Vaaya AI)</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500 flex items-center gap-1.5"><Zap className="w-3.5 h-3.5 text-[#0EA5E9]" /> Auto-Triggered Workflows</div>
            <div className="text-2xl font-black text-[#0C1B3A] mt-1 tabular-nums">{AUTO_WORKFLOWS.length}</div>
            <div className="text-[11px] text-slate-400">100% live backend coverage</div>
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* 8 Automated Multi-Agent Workflows */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-black text-[#0C1B3A] flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#2457D6]" /> Automated Multi-Agent GRC Workflows
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                These pipelines fire automatically on compliance API actions—click <strong>Run Live Test</strong> to execute any workflow immediately.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {AUTO_WORKFLOWS.map((wf) => (
              <div key={wf.id} className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="px-2 py-0.5 rounded-full bg-[#EAF1FF] text-[#102D78] text-[10px] font-extrabold">
                      {wf.agents} Agents
                    </span>
                    <span className="text-[10px] font-bold text-[#2457D6]">Auto-Wired</span>
                  </div>
                  <div className="text-xs font-extrabold text-[#0C1B3A]">{wf.label}</div>
                  <div className="text-[10px] font-mono text-slate-500 mt-1 truncate" title={wf.autoHook}>
                    {wf.autoHook}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={runningId !== null}
                  onClick={() => runWorkflow(wf)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#102D78] hover:bg-[#2457D6] disabled:opacity-50 text-white text-[11px] font-bold transition-colors"
                >
                  <Play className="w-3 h-3" />
                  <span>{runningId === wf.id ? "Executing Agents..." : "Run Live Test"}</span>
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Live Output Inspector */}
        {lastResult && (
          <div className="bg-[#0C1B3A] text-white rounded-2xl border border-blue-900 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold text-sky-300">
                <CheckCircle2 className="w-4 h-4" />
                <span>Live Execution Output: {lastResult.title}</span>
              </div>
              <button
                type="button"
                onClick={() => setLastResult(null)}
                className="text-[11px] text-blue-200 hover:text-white font-semibold"
              >
                Close
              </button>
            </div>
            <pre className="text-[11px] leading-relaxed text-blue-100 bg-black/30 rounded-xl p-4 overflow-x-auto max-h-96 overflow-y-auto">
              {JSON.stringify(lastResult.data, null, 2)}
            </pre>
          </div>
        )}

        {/* 32-Agent Live Catalogue & Individual Executor */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-black text-[#0C1B3A] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#2457D6]" /> All 32 GOVENICS Agents Registry
              </h2>
              <p className="text-xs text-slate-500">Filter by GRC group or trigger any individual agent directly</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setGroupFilter("all")}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                  groupFilter === "all" ? "bg-[#102D78] text-white" : "bg-slate-100 text-slate-600 hover:bg-blue-50"
                }`}
              >
                All (32)
              </button>
              {groups.map(([gNum, gName]) => (
                <button
                  key={gNum}
                  type="button"
                  onClick={() => setGroupFilter(gNum)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                    groupFilter === gNum ? "bg-[#102D78] text-white" : "bg-slate-100 text-slate-600 hover:bg-blue-50"
                  }`}
                >
                  G{gNum}: {gName.split(" ")[0]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {visibleAgents.map((a) => (
              <div key={a.id} className="rounded-xl border border-slate-200 p-3.5 hover:border-[#2457D6] transition-colors flex flex-col justify-between gap-2.5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-extrabold text-[#2457D6]">{a.id}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        a.runtime === "supabase"
                          ? "bg-[#EAF1FF] text-[#102D78] border border-blue-200"
                          : "bg-slate-100 text-slate-700 border border-slate-200"
                      }`}
                    >
                      {a.runtime === "supabase" ? "Supabase LLM" : "Vercel Node.js"}
                    </span>
                  </div>
                  <div className="text-xs font-extrabold text-[#0C1B3A] mt-1">{a.name}</div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    {a.groupName} · {a.classification}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={runningId !== null}
                  onClick={() => runSingleAgent(a)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50/50 hover:bg-[#102D78] hover:text-white text-[#102D78] text-[11px] font-bold transition-colors disabled:opacity-50"
                >
                  <Play className="w-3 h-3" />
                  <span>{runningId === a.id ? "Running..." : "Test Agent"}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}
