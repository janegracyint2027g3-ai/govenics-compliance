// src/components/workflows/WorkItemDetailDrawer.tsx
// Slide-over detail drawer displaying all canonical fields of a ComplianceWorkItem
// with 7-state status lifecycle, approval actions, dependency chain, evidence & comments.

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  getWorkItemIndicators,
  type ComplianceWorkItem,
  type WorkItemExecutionStatus,
} from "@/types/workItem";
import {
  buildWorkflowStepSlas,
  computeCountdown,
  loadCustomStepSlas,
  saveCustomStepSlas,
  type StepSlaStatus,
} from "@/utils/workflowSlaEngine";
import {
  WorkflowCountdownClockPanel,
  useLiveSecondTicker,
} from "@/components/workflows/WorkflowCountdownBadge";
import {
  X,
  CheckCircle2,
  GitBranch,
  FileText,
  MessageSquare,
  AlertTriangle,
  Building2,
  Users,
  Calendar,
  Scale,
  ExternalLink,
  Send,
  Timer,
  Clock,
} from "lucide-react";

const EXECUTION_STATUSES: WorkItemExecutionStatus[] = [
  "To Do",
  "In Progress",
  "Blocked",
  "In Review",
  "Rework Required",
  "Completed",
  "Cancelled",
];

interface Props {
  item: ComplianceWorkItem | null;
  onClose: () => void;
  onUpdateStatus: (workItemId: string, nextStatus: WorkItemExecutionStatus) => void;
  onApproveDecision: (workItemId: string, decision: "Approved" | "Rework Required") => void;
  onAddComment: (workItemId: string, text: string) => void;
}

export function WorkItemDetailDrawer({
  item,
  onClose,
  onUpdateStatus,
  onApproveDecision,
  onAddComment,
}: Props) {
  const [commentDraft, setCommentDraft] = useState("");
  const [customSlaHours, setCustomSlaHours] = useState<Record<string, number>>({});
  const nowMs = useLiveSecondTicker();

  useEffect(() => {
    if (item?.workItemId) {
      setCustomSlaHours(loadCustomStepSlas(item.workItemId));
    }
  }, [item?.workItemId]);

  if (!item || typeof document === "undefined") return null;

  const { isOverdue, isAtRisk, isEscalated, daysUntilDue } = getWorkItemIndicators(item);
  const slaSummary = buildWorkflowStepSlas(item, nowMs, customSlaHours);
  const activeStep = slaSummary.steps[slaSummary.activeStepIndex] || slaSummary.steps[0];

  const updateStepSla = (stepKey: string, hours: number) => {
    const cleanHours = Math.max(1, Math.min(720, Math.round(hours) || 1));
    const next = { ...customSlaHours, [stepKey]: cleanHours };
    setCustomSlaHours(next);
    saveCustomStepSlas(item.workItemId, next);
  };

  const stepStatusBadge = (st: StepSlaStatus) => {
    switch (st) {
      case "Met":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "On Track":
        return "bg-blue-50 text-[#102D78] border-blue-200";
      case "At Risk":
        return "bg-amber-50 text-amber-800 border-amber-200";
      case "Breached":
        return "bg-rose-50 text-rose-700 border-rose-200";
      default:
        return "bg-slate-100 text-slate-600 border-slate-200";
    }
  };

  const submitComment = () => {
    if (!commentDraft.trim()) return;
    onAddComment(item.workItemId, commentDraft.trim());
    setCommentDraft("");
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] bg-[#0C1B3A]/60 backdrop-blur-xs flex justify-end"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-2xl h-full shadow-2xl border-l border-slate-200 flex flex-col overflow-hidden text-left"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-[#0C1B3A] via-[#0C2D9C] to-[#2563EB] text-white px-6 py-4 flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider">
              <span className="px-2 py-0.5 rounded bg-white/20 font-mono">{item.workItemId}</span>
              <span className="px-2 py-0.5 rounded bg-white/15">{item.complianceId}</span>
              <span className="px-2 py-0.5 rounded bg-white/15">{item.priority} Priority</span>
              {item.isDemo && (
                <span className="px-2 py-0.5 rounded bg-amber-400/25 text-amber-100 border border-amber-300/40">
                  DEMO DATA
                </span>
              )}
              {isOverdue && (
                <span className="px-2 py-0.5 rounded bg-rose-500/80 text-white">
                  Overdue ({Math.abs(daysUntilDue)}d)
                </span>
              )}
              {isAtRisk && !isOverdue && (
                <span className="px-2 py-0.5 rounded bg-amber-500/80 text-white">At Risk</span>
              )}
              {isEscalated && (
                <span className="px-2 py-0.5 rounded bg-rose-700 text-white">Escalated</span>
              )}
            </div>
            <h3 className="text-base font-black leading-snug">{item.taskTitle}</h3>
            <p className="text-[11px] text-blue-100">{item.complianceName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
            aria-label="Close drawer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
          {/* Live Workflow Countdown Clock Banner */}
          <WorkflowCountdownClockPanel
            item={item}
            nowMs={nowMs}
            totalSlaHours={slaSummary.totalSlaHours}
            overallStatus={slaSummary.overallStatus}
            activeStepLabel={`Step ${activeStep.stepNumber}: ${activeStep.title}`}
            dueMs={slaSummary.dueMs}
          />

          {/* Per-Step SLA Definitions & Live Step Countdowns */}
          <div className="p-4 rounded-xl bg-white border border-slate-200/90 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#0C2D9C]">
                <Timer className="w-3.5 h-3.5 text-[#2563EB]" />
                Workflow Steps &amp; Step-Level SLA Definitions
              </span>
              <span className="text-[10px] font-bold text-slate-500 tabular-nums">
                Total SLA: <strong className="text-[#0C1B3A]">{slaSummary.totalSlaHours} hours</strong> (Editable per step)
              </span>
            </div>

            <div className="space-y-2">
              {slaSummary.steps.map((step) => {
                const stepCountdown = computeCountdown(step.deadlineMs, nowMs);
                return (
                  <div
                    key={step.stepKey}
                    className={`p-3 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                      step.isCurrent
                        ? "bg-blue-50/50 border-blue-300 shadow-2xs"
                        : step.status === "Met"
                          ? "bg-emerald-50/30 border-emerald-200/70"
                          : "bg-slate-50/60 border-slate-200/80"
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-lg text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5 ${
                          step.status === "Met"
                            ? "bg-emerald-600 text-white"
                            : step.isCurrent
                              ? "bg-[#2563EB] text-white"
                              : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {step.stepNumber}
                      </span>
                      <div className="min-w-0">
                        <div className="font-extrabold text-[#0C1B3A] flex flex-wrap items-center gap-1.5">
                          <span>{step.title}</span>
                          {step.isCurrent && (
                            <span className="px-1.5 py-0.5 rounded bg-[#2563EB] text-white text-[9px] font-extrabold uppercase">
                              Active
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5 flex flex-wrap items-center gap-2">
                          <span>Owner Role: <strong className="text-slate-700">{step.roleLabel}</strong></span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-0.5 font-mono tabular-nums">
                            <Clock className="w-2.5 h-2.5" />
                            {step.status === "Met"
                              ? "Completed"
                              : step.isCurrent || step.status === "Breached"
                                ? stepCountdown.compact
                                : `Target ${new Date(step.deadlineMs).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}`}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <label className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-slate-200 text-[10px] font-bold text-slate-600">
                        <span>SLA:</span>
                        <input
                          type="number"
                          min={1}
                          max={720}
                          value={step.slaHours}
                          onChange={(e) => updateStepSla(step.stepKey, Number(e.target.value))}
                          className="w-10 text-center font-black text-[#0C1B3A] tabular-nums focus:outline-none"
                        />
                        <span>h</span>
                      </label>

                      <span
                        className={`px-2 py-0.5 rounded-full border text-[10px] font-extrabold whitespace-nowrap ${stepStatusBadge(step.status)}`}
                      >
                        {step.status}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 7-State Execution Lifecycle */}
          <div className="p-4 rounded-xl bg-[#F8FAFD] border border-blue-200/80 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#0C2D9C]">
                Execution Status Lifecycle
              </span>
              <span className="text-[10px] font-bold text-slate-500">
                Approval: <strong className="text-[#0C1B3A]">{item.approvalStatus}</strong>
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {EXECUTION_STATUSES.map((st) => {
                const active = item.executionStatus === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => onUpdateStatus(item.workItemId, st)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold border transition-all ${
                      active
                        ? "bg-[#0C2D9C] text-white border-[#0C2D9C] shadow-2xs"
                        : "bg-white text-slate-700 border-slate-200 hover:border-[#2563EB]"
                    }`}
                  >
                    {active && <CheckCircle2 className="w-3 h-3 inline mr-1" />}
                    {st}
                  </button>
                );
              })}
            </div>

            {(item.executionStatus === "In Review" || item.approvalStatus === "Under Review") && (
              <div className="pt-2 border-t border-blue-100 flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold text-[#0C1B3A]">Reviewer Decision:</span>
                <button
                  type="button"
                  onClick={() => onApproveDecision(item.workItemId, "Approved")}
                  className="px-3 py-1 rounded-lg bg-[#0C2D9C] hover:bg-[#2563EB] text-white text-[11px] font-extrabold"
                >
                  Approve &amp; Complete
                </button>
                <button
                  type="button"
                  onClick={() => onApproveDecision(item.workItemId, "Rework Required")}
                  className="px-3 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-[11px] font-extrabold"
                >
                  Return for Rework
                </button>
              </div>
            )}
          </div>

          {/* Core Metadata Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
              <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase text-slate-400">
                <Building2 className="w-3.5 h-3.5 text-[#0C2D9C]" /> Organization &amp; Location
              </div>
              <div className="font-extrabold text-[#0C1B3A]">{item.organization}</div>
              <div className="text-[11px] text-slate-600">{item.legalEntity}</div>
              <div className="text-[11px] text-slate-500">
                {item.facilityLocation} · {item.wardOrBranch}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
              <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase text-slate-400">
                <Users className="w-3.5 h-3.5 text-[#0C2D9C]" /> Ownership &amp; Department
              </div>
              <div className="font-extrabold text-[#0C1B3A]">
                {item.department} · {item.subdepartment}
              </div>
              <div className="text-[11px] text-slate-600">Assigned: {item.assignedEmployee}</div>
              <div className="text-[10px] text-slate-500">
                Role: {item.responsibleRole} · Acct: {item.accountableOwner} · Rev: {item.reviewerApprover} · Backup: {item.backupOwner}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
              <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase text-slate-400">
                <Calendar className="w-3.5 h-3.5 text-[#0C2D9C]" /> Schedule &amp; Recurrence
              </div>
              <div className="font-extrabold text-[#0C1B3A]">
                {item.startDate} → {item.dueDate}
              </div>
              <div className="text-[11px] text-slate-600">
                Frequency: {item.recurrenceFrequency} · Period: {item.compliancePeriod}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
              <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase text-slate-400">
                <Scale className="w-3.5 h-3.5 text-[#0C2D9C]" /> Regulatory &amp; Jira Reference
              </div>
              <div className="font-extrabold text-[#0C1B3A]">{item.regulatoryAuthority}</div>
              <div className="text-[11px] text-slate-600">
                Jurisdiction: {item.jurisdiction} · Risk: {item.riskClassification}
              </div>
              <div className="text-[10px] font-mono font-bold text-[#0C2D9C] flex items-center gap-1.5 pt-0.5">
                <ExternalLink className="w-3 h-3" />
                <span>Jira: {item.jiraIssueKey || "Unlinked"} ({item.jiraSyncStatus})</span>
              </div>
            </div>
          </div>

          {/* Dependencies */}
          <div className="space-y-2">
            <h4 className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#0C2D9C]">
              <GitBranch className="w-3.5 h-3.5" /> Prerequisite Dependencies ({item.dependencies.length})
            </h4>
            {item.dependencies.length === 0 ? (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-500 text-[11px]">
                No prerequisite tasks — ready for independent execution.
              </div>
            ) : (
              <div className="space-y-1.5">
                {item.dependencies.map((dep) => (
                  <div
                    key={dep.dependsOnId}
                    className="p-3 rounded-xl bg-blue-50/40 border border-blue-200/70 flex items-center justify-between gap-2"
                  >
                    <div>
                      <span className="font-mono text-[10px] font-extrabold text-[#0C2D9C] mr-1.5">
                        {dep.dependsOnId}
                      </span>
                      <span className="font-bold text-[#0C1B3A]">{dep.dependsOnTitle}</span>
                      <div className="text-[10px] text-slate-500">{dep.dependencyType}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-white border border-blue-200 text-[10px] font-extrabold text-[#0C2D9C] shrink-0">
                      {dep.prerequisiteStatus}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Exceptions */}
          {item.exceptions.length > 0 && (
            <div className="space-y-2">
              <h4 className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-rose-700">
                <AlertTriangle className="w-3.5 h-3.5" /> Active Exceptions ({item.exceptions.length})
              </h4>
              <div className="space-y-1.5">
                {item.exceptions.map((exc) => (
                  <div
                    key={exc.id}
                    className="p-3 rounded-xl bg-rose-50/60 border border-rose-200 space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-rose-800">{exc.type} · {exc.severity}</span>
                      <span className="text-[10px] font-bold text-rose-700">L{exc.escalationLevel} · {exc.status}</span>
                    </div>
                    <p className="text-[11px] text-slate-700">{exc.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Evidence References */}
          <div className="space-y-2">
            <h4 className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#0C2D9C]">
              <FileText className="w-3.5 h-3.5" /> Evidence &amp; Document References ({item.evidenceRefs.length})
            </h4>
            {item.evidenceRefs.length === 0 ? (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-500 text-[11px]">
                No evidence documents uploaded yet.
              </div>
            ) : (
              <div className="space-y-1.5">
                {item.evidenceRefs.map((ev) => (
                  <div
                    key={ev.id}
                    className="p-3 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="font-bold text-[#0C1B3A]">{ev.fileName}</div>
                      <div className="text-[10px] text-slate-500">
                        {ev.docType} · Uploaded by {ev.uploadedBy} on {ev.uploadedAt}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-[#EAF1FF] text-[#0C2D9C] text-[10px] font-extrabold">
                      {ev.verified ? "Verified" : "Pending Review"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Comments & Activity History */}
          <div className="space-y-2">
            <h4 className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#0C2D9C]">
              <MessageSquare className="w-3.5 h-3.5" /> Activity History &amp; Comments ({item.comments.length})
            </h4>
            <div className="space-y-2">
              {item.comments.map((c) => (
                <div key={c.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-extrabold text-[#0C1B3A]">
                      {c.authorName} <span className="text-slate-400 font-semibold">({c.authorRole})</span>
                    </span>
                    <span className="text-slate-400">{c.createdAt}</span>
                  </div>
                  <p className="text-[11px] text-slate-700">{c.text}</p>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2 pt-1">
              <input
                type="text"
                value={commentDraft}
                onChange={(e) => setCommentDraft(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && submitComment()}
                placeholder="Add compliance note or verification remark..."
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#0C2D9C]"
              />
              <button
                type="button"
                onClick={submitComment}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#0C2D9C] hover:bg-[#2563EB] text-white text-xs font-extrabold"
              >
                <Send className="w-3.5 h-3.5" /> Post
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
