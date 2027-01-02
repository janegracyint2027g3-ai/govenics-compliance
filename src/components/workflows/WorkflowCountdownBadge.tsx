// src/components/workflows/WorkflowCountdownBadge.tsx
// Live ticking GRC Workflow Countdown Timer & SLA Health Badge (compact row badge + drawer clock panel).

import { useEffect, useState } from "react";
import type { ComplianceWorkItem } from "@/types/workItem";
import {
  buildWorkflowStepSlas,
  computeCountdown,
  type StepSlaStatus,
} from "@/utils/workflowSlaEngine";
import { Timer, CheckCircle2, AlertTriangle, Flame } from "lucide-react";

const STATUS_BADGE_CLS: Record<StepSlaStatus, string> = {
  Met: "bg-emerald-50 text-emerald-700 border-emerald-200",
  "On Track": "bg-blue-50 text-[#102D78] border-blue-200",
  "At Risk": "bg-amber-50 text-amber-800 border-amber-200",
  Breached: "bg-rose-50 text-rose-700 border-rose-200",
  Pending: "bg-slate-100 text-slate-600 border-slate-200",
};

/**
 * Shared 1-second ticker hook for live countdown rendering.
 */
export function useLiveSecondTicker(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

export function WorkflowCountdownBadge({
  item,
  nowMs,
}: {
  item: ComplianceWorkItem;
  nowMs: number;
}) {
  const sla = buildWorkflowStepSlas(item, nowMs);
  const countdown = computeCountdown(sla.dueMs, nowMs);
  const currentStep = sla.steps[sla.activeStepIndex];

  if (item.executionStatus === "Completed") {
    return (
      <div className="space-y-1">
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold border bg-emerald-50 text-emerald-700 border-emerald-200">
          <CheckCircle2 className="w-3 h-3" />
          SLA Met
        </span>
        <div className="text-[10px] text-slate-400 font-medium tabular-nums">
          5/5 Steps · {sla.totalSlaHours}h SLA
        </div>
      </div>
    );
  }

  const badgeCls = STATUS_BADGE_CLS[sla.overallStatus];

  return (
    <div className="space-y-1">
      <div
        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg border font-mono text-[10.5px] font-extrabold tabular-nums whitespace-nowrap ${badgeCls}`}
      >
        {sla.overallStatus === "Breached" ? (
          <Flame className="w-3 h-3 text-rose-600 animate-pulse shrink-0" />
        ) : sla.overallStatus === "At Risk" ? (
          <AlertTriangle className="w-3 h-3 text-amber-600 shrink-0" />
        ) : (
          <Timer className="w-3 h-3 text-[#2457D6] shrink-0" />
        )}
        <span>{countdown.compact}</span>
      </div>
      <div className="text-[10px] text-slate-500 font-semibold tabular-nums whitespace-nowrap">
        Step {currentStep?.stepNumber || 1}/5 ({currentStep?.slaHours || 0}h) · Total {sla.totalSlaHours}h SLA
      </div>
    </div>
  );
}

export function WorkflowCountdownClockPanel({
  item,
  nowMs,
  totalSlaHours,
  overallStatus,
  activeStepLabel,
  dueMs,
}: {
  item: ComplianceWorkItem;
  nowMs: number;
  totalSlaHours: number;
  overallStatus: StepSlaStatus;
  activeStepLabel: string;
  dueMs: number;
}) {
  const c = computeCountdown(dueMs, nowMs);
  const pad = (n: number) => String(n).padStart(2, "0");

  const isCompleted = item.executionStatus === "Completed";
  const isBreached = !isCompleted && c.isBreached;

  return (
    <div
      className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
        isCompleted
          ? "bg-emerald-50/70 border-emerald-200"
          : isBreached
            ? "bg-rose-50/80 border-rose-200"
            : overallStatus === "At Risk"
              ? "bg-amber-50/80 border-amber-200"
              : "bg-gradient-to-r from-[#0C1B3A] via-[#102D78] to-[#2457D6] text-white border-[#102D78]"
      }`}
    >
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Timer
            className={`w-4 h-4 ${
              isCompleted
                ? "text-emerald-600"
                : isBreached
                  ? "text-rose-600 animate-pulse"
                  : overallStatus === "At Risk"
                    ? "text-amber-700"
                    : "text-sky-300"
            }`}
          />
          <span
            className={`text-[10px] font-extrabold uppercase tracking-wider ${
              isCompleted
                ? "text-emerald-700"
                : isBreached
                  ? "text-rose-700"
                  : overallStatus === "At Risk"
                    ? "text-amber-800"
                    : "text-blue-200"
            }`}
          >
            {isCompleted
              ? "Workflow Completed · SLA Met"
              : isBreached
                ? "SLA Breached · Overdue Timer"
                : "Live Workflow Countdown Timer"}
          </span>
        </div>
        <div
          className={`text-xs font-bold ${
            isCompleted || isBreached || overallStatus === "At Risk"
              ? "text-slate-700"
              : "text-blue-100"
          }`}
        >
          Active Stage: <strong>{activeStepLabel}</strong> · Total SLA Budget:{" "}
          <strong className="tabular-nums">{totalSlaHours}h</strong>
        </div>
      </div>

      {isCompleted ? (
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-extrabold shrink-0">
          <CheckCircle2 className="w-4 h-4" /> Completed On Time
        </span>
      ) : (
        <div className="flex items-center gap-1.5 shrink-0 font-mono tabular-nums">
          {[
            { val: `${isBreached ? "-" : ""}${pad(c.days)}`, unit: "DAYS" },
            { val: pad(c.hours), unit: "HRS" },
            { val: pad(c.minutes), unit: "MIN" },
            { val: pad(c.seconds), unit: "SEC" },
          ].map((b) => (
            <div
              key={b.unit}
              className={`min-w-[46px] px-2 py-1.5 rounded-xl text-center border ${
                isBreached
                  ? "bg-white border-rose-200 text-rose-700"
                  : overallStatus === "At Risk"
                    ? "bg-white border-amber-200 text-amber-800"
                    : "bg-white/15 border-white/20 text-white backdrop-blur-xs"
              }`}
            >
              <div className="text-sm font-black leading-none">{b.val}</div>
              <div className="text-[8px] font-bold tracking-wider opacity-75 mt-0.5">{b.unit}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
