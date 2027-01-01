// src/components/compliance/JiraHierarchySyncModal.tsx
// Interactive Jira 3-Level Hierarchy Sync Modal:
//   Epic (Compliance Function) -> Task (Role-based Compliance Obligation) -> Sub-tasks (Frequency periods: Jan, Feb / Q1-Q4 / H1-H2 / FY)

import { useState } from "react";
import { createPortal } from "react-dom";
import { getStoredToken } from "@/context/AuthContext";
import {
  X,
  RefreshCw,
  CheckCircle2,
  ExternalLink,
  AlertCircle,
  Zap,
  CheckSquare,
  GitMerge,
  ChevronDown,
  ChevronRight,
} from "lucide-react";

export interface JiraSyncObligationInput {
  id: string;
  complianceName: string;
  functionKey: string;
  functionName: string;
  functionShortName: string;
  department: string;
  actAndRule: string;
  periodicity: string;
  dueRule: string;
  isoStandard: string;
  riskClassification: string;
  responsibleRole: string;
  accountableRole: string;
  reviewerRole?: string;
  evidenceRequirement?: string;
}

interface JiraSubtaskNode {
  key: string;
  label: string;
  dueDate: string;
  url: string;
}

interface JiraTaskNode {
  key: string;
  summary: string;
  periodicity: string;
  responsibleRole: string;
  accountableRole: string;
  url: string;
  subtasks: JiraSubtaskNode[];
}

interface JiraEpicNode {
  key: string;
  summary: string;
  url: string;
  tasks: JiraTaskNode[];
}

interface Props {
  open: boolean;
  onClose: () => void;
  companyId?: string;
  companyName?: string;
  industryMode: "healthcare" | "factory" | "other";
  obligations: JiraSyncObligationInput[];
}

export function JiraHierarchySyncModal({
  open,
  onClose,
  companyId,
  companyName,
  industryMode,
  obligations,
}: Props) {
  const [syncing, setSyncing] = useState(false);
  const [progressText, setProgressText] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [tree, setTree] = useState<JiraEpicNode[]>([]);
  const [stats, setStats] = useState<{
    createdEpics: number;
    reusedEpics: number;
    createdTasks: number;
    reusedTasks: number;
    createdSubtasks: number;
    reusedSubtasks: number;
  } | null>(null);
  const [jiraBaseUrl, setJiraBaseUrl] = useState<string>("");
  const [collapsedEpics, setCollapsedEpics] = useState<Record<string, boolean>>({});
  const [collapsedTasks, setCollapsedTasks] = useState<Record<string, boolean>>({});

  if (!open || typeof document === "undefined") return null;

  const handleRunSync = async () => {
    if (obligations.length === 0) return;
    setSyncing(true);
    setErrorMsg(null);
    setTree([]);
    setStats(null);

    const token = getStoredToken();
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const BATCH_SIZE = 4;
    const epicMap = new Map<string, JiraEpicNode>();
    const totals = {
      createdEpics: 0,
      reusedEpics: 0,
      createdTasks: 0,
      reusedTasks: 0,
      createdSubtasks: 0,
      reusedSubtasks: 0,
    };
    const seenEpics = new Set<string>();
    const allErrors: string[] = [];

    try {
      for (let i = 0; i < obligations.length; i += BATCH_SIZE) {
        const chunk = obligations.slice(i, i + BATCH_SIZE);
        setProgressText(
          `Syncing ${Math.min(i + chunk.length, obligations.length)} of ${obligations.length} compliances to Jira...`
        );

        const res = await fetch("/api/compliance/jira-hierarchy-sync", {
          method: "POST",
          credentials: "include",
          headers,
          body: JSON.stringify({
            companyId,
            companyName,
            industryMode,
            obligations: chunk,
            year: new Date().getFullYear(),
          }),
        });

        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.success) {
          allErrors.push(json?.error || `Batch ${Math.floor(i / BATCH_SIZE) + 1} failed (HTTP ${res.status})`);
          break;
        }

        if (json.jiraBaseUrl) setJiraBaseUrl(json.jiraBaseUrl);
        if (json.stats) {
          totals.createdTasks += json.stats.createdTasks || 0;
          totals.reusedTasks += json.stats.reusedTasks || 0;
          totals.createdSubtasks += json.stats.createdSubtasks || 0;
          totals.reusedSubtasks += json.stats.reusedSubtasks || 0;
          totals.createdEpics += json.stats.createdEpics || 0;
        }
        if (Array.isArray(json.errors) && json.errors.length > 0) {
          allErrors.push(...json.errors);
        }

        for (const ep of (json.tree || []) as JiraEpicNode[]) {
          if (!seenEpics.has(ep.key)) {
            seenEpics.add(ep.key);
            epicMap.set(ep.key, { ...ep, tasks: [...ep.tasks] });
          } else {
            const existing = epicMap.get(ep.key)!;
            existing.tasks.push(...ep.tasks);
          }
        }

        setTree(Array.from(epicMap.values()));
        setStats({ ...totals, reusedEpics: Math.max(0, epicMap.size - totals.createdEpics) });
      }

      if (allErrors.length > 0) {
        setErrorMsg(allErrors.slice(0, 3).join(" · "));
      }
      setProgressText("");
    } catch (err: any) {
      setErrorMsg(err?.message || "Network error during Jira hierarchy sync.");
      setProgressText("");
    } finally {
      setSyncing(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-3xl max-h-[86vh] flex flex-col overflow-hidden text-left">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-[#0C1B3A] via-[#102D78] to-[#2457D6] text-white flex items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-black tracking-tight">
              Jira Compliance Hierarchy Sync
            </h3>
            <p className="text-[11px] text-blue-100 mt-0.5">
              Syncs each compliance as <strong className="text-white">Epic (Function)</strong> →{" "}
              <strong className="text-white">Task (Role-Based Obligation)</strong> →{" "}
              <strong className="text-white">Sub-tasks (Frequency: Jan–Dec / Q1–Q4 / H1–H2 / FY)</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1">
          {/* Action Strip */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs">
              <div className="font-bold text-[#0F172A]">
                Ready to sync <span className="text-[#1D4ED8]">{obligations.length}</span> compliances for{" "}
                <span className="text-[#102D78]">{companyName || "your organization"}</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Idempotent sync — existing Epics, Tasks, and Period Sub-tasks in Jira are reused with zero duplicates.
              </div>
            </div>

            <button
              type="button"
              disabled={syncing || obligations.length === 0}
              onClick={handleRunSync}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#0C1B3A] via-[#102D78] to-[#2457D6] text-white text-xs font-extrabold shadow-xs hover:opacity-95 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} />
              <span>{syncing ? "Syncing to Jira..." : "Sync Hierarchy to Jira"}</span>
            </button>
          </div>

          {progressText && (
            <div className="px-4 py-2.5 rounded-xl bg-blue-50 border border-blue-200 text-[#102D78] text-xs font-bold flex items-center gap-2">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#2457D6]" />
              <span>{progressText}</span>
            </div>
          )}

          {errorMsg && (
            <div className="px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Sync Stats Summary */}
          {stats && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs">
              <div className="flex items-center gap-2 text-emerald-800 font-bold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>
                  Synced: {stats.createdEpics + stats.reusedEpics} Epics ·{" "}
                  {stats.createdTasks + stats.reusedTasks} Tasks ·{" "}
                  {stats.createdSubtasks + stats.reusedSubtasks} Period Sub-tasks
                </span>
              </div>
              {jiraBaseUrl && (
                <a
                  href={jiraBaseUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#1D4ED8] font-bold hover:underline"
                >
                  <span>Open Jira Board</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          )}

          {/* Jira-Style 3-Level Tree View */}
          {tree.length > 0 && (
            <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 text-xs">
              <div className="px-4 py-2 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Jira Work Hierarchy Preview (Epic → Task → Frequency Sub-tasks)
              </div>
              {tree.map((epic) => {
                const epCollapsed = Boolean(collapsedEpics[epic.key]);
                return (
                  <div key={epic.key} className="bg-white">
                    {/* Level 1: Epic */}
                    <div className="px-4 py-2.5 flex items-center justify-between gap-2 hover:bg-slate-50">
                      <div className="flex items-center gap-2 min-w-0">
                        <button
                          type="button"
                          onClick={() =>
                            setCollapsedEpics((prev) => ({ ...prev, [epic.key]: !prev[epic.key] }))
                          }
                          className="text-slate-400 hover:text-slate-700"
                        >
                          {epCollapsed ? (
                            <ChevronRight className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </button>
                        <Zap className="w-4 h-4 text-purple-600 shrink-0" />
                        <a
                          href={epic.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono font-bold text-[#1D4ED8] hover:underline shrink-0"
                        >
                          {epic.key}
                        </a>
                        <span className="font-bold text-[#0F172A] truncate">{epic.summary}</span>
                      </div>
                      <span className="text-[10px] font-semibold text-slate-500 shrink-0">
                        {epic.tasks.length} {epic.tasks.length === 1 ? "Task" : "Tasks"}
                      </span>
                    </div>

                    {/* Level 2: Tasks */}
                    {!epCollapsed &&
                      epic.tasks.map((task) => {
                        const tCollapsed = Boolean(collapsedTasks[task.key]);
                        return (
                          <div key={task.key} className="border-t border-slate-100">
                            <div className="pl-10 pr-4 py-2 flex items-center justify-between gap-2 bg-slate-50/40 hover:bg-blue-50/40">
                              <div className="flex items-center gap-2 min-w-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCollapsedTasks((prev) => ({
                                      ...prev,
                                      [task.key]: !prev[task.key],
                                    }))
                                  }
                                  className="text-slate-400 hover:text-slate-700"
                                >
                                  {tCollapsed ? (
                                    <ChevronRight className="w-3.5 h-3.5" />
                                  ) : (
                                    <ChevronDown className="w-3.5 h-3.5" />
                                  )}
                                </button>
                                <CheckSquare className="w-3.5 h-3.5 text-[#2457D6] shrink-0" />
                                <a
                                  href={task.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-mono font-bold text-[#1D4ED8] hover:underline shrink-0"
                                >
                                  {task.key}
                                </a>
                                <span className="font-semibold text-slate-800 truncate">
                                  {task.summary}
                                </span>
                              </div>
                              <span className="px-2 py-0.5 rounded bg-blue-50 text-[#102D78] border border-blue-100 text-[10px] font-bold shrink-0">
                                {task.subtasks.length} {task.periodicity}
                              </span>
                            </div>

                            {/* Level 3: Period Sub-tasks */}
                            {!tCollapsed &&
                              task.subtasks.map((sub) => (
                                <div
                                  key={sub.key}
                                  className="pl-20 pr-4 py-1.5 border-t border-slate-100/80 flex items-center justify-between gap-2 hover:bg-slate-50"
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <GitMerge className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                                    <a
                                      href={sub.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="font-mono font-bold text-[#1D4ED8] hover:underline shrink-0"
                                    >
                                      {sub.key}
                                    </a>
                                    <span className="font-medium text-slate-700 truncate">
                                      {sub.label}
                                    </span>
                                  </div>
                                  <span className="text-[10px] font-mono text-slate-400 shrink-0">
                                    Due {sub.dueDate}
                                  </span>
                                </div>
                              ))}
                          </div>
                        );
                      })}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
