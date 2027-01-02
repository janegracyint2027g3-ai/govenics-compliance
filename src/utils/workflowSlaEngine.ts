// src/utils/workflowSlaEngine.ts
// GRC Workflow SLA Definition & Live Countdown Engine.
// Defines priority-calibrated SLAs for every step of a GRC workflow lifecycle,
// persists custom per-workflow SLA overrides, and computes live ticking countdowns.

import type { ComplianceWorkItem } from "@/types/workItem";

export type StepSlaStatus = "Met" | "On Track" | "At Risk" | "Breached" | "Pending";

export interface WorkflowStepSla {
  stepNumber: number;
  stepKey: string;
  title: string;
  roleLabel: string;
  slaHours: number;
  status: StepSlaStatus;
  isCurrent: boolean;
  deadlineMs: number;
}

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMs: number;
  isBreached: boolean;
  compact: string;
}

const SLA_STORAGE_PREFIX = "govenics_wf_step_sla_v1:";

const BASE_STEPS: Array<{
  stepNumber: number;
  stepKey: string;
  title: string;
  roleSource: "responsible" | "reviewer" | "accountable";
  hoursByPriority: Record<"Critical" | "High" | "Medium" | "Low", number>;
}> = [
  {
    stepNumber: 1,
    stepKey: "intake",
    title: "Applicability & Intake Validation",
    roleSource: "responsible",
    hoursByPriority: { Critical: 4, High: 8, Medium: 16, Low: 24 },
  },
  {
    stepNumber: 2,
    stepKey: "evidence",
    title: "Evidence Collection & Filing Prep",
    roleSource: "responsible",
    hoursByPriority: { Critical: 24, High: 48, Medium: 72, Low: 96 },
  },
  {
    stepNumber: 3,
    stepKey: "review",
    title: "Internal Review & QA Verification",
    roleSource: "reviewer",
    hoursByPriority: { Critical: 12, High: 24, Medium: 36, Low: 48 },
  },
  {
    stepNumber: 4,
    stepKey: "approval",
    title: "Statutory Filing & Approver Sign-off",
    roleSource: "accountable",
    hoursByPriority: { Critical: 8, High: 16, Medium: 24, Low: 36 },
  },
  {
    stepNumber: 5,
    stepKey: "closure",
    title: "Evidence Archival & Audit Closure",
    roleSource: "accountable",
    hoursByPriority: { Critical: 4, High: 8, Medium: 12, Low: 24 },
  },
];

export function loadCustomStepSlas(workItemId: string): Record<string, number> {
  try {
    const raw = localStorage.getItem(`${SLA_STORAGE_PREFIX}${workItemId}`);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveCustomStepSlas(workItemId: string, overrides: Record<string, number>): void {
  try {
    localStorage.setItem(`${SLA_STORAGE_PREFIX}${workItemId}`, JSON.stringify(overrides));
  } catch {
    /* ignore */
  }
}

export function parseDueDateEndOfDayMs(dueDate?: string): number {
  if (!dueDate) return Date.now() + 7 * 86400000;
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(dueDate) ? `${dueDate}T23:59:59` : dueDate;
  const ms = new Date(iso).getTime();
  return Number.isNaN(ms) ? Date.now() + 7 * 86400000 : ms;
}

export function computeCountdown(targetMs: number, nowMs: number): CountdownParts {
  const diff = targetMs - nowMs;
  const isBreached = diff < 0;
  const abs = Math.abs(diff);

  const days = Math.floor(abs / 86400000);
  const hours = Math.floor((abs % 86400000) / 3600000);
  const minutes = Math.floor((abs % 3600000) / 60000);
  const seconds = Math.floor((abs % 60000) / 1000);

  const pad = (n: number) => String(n).padStart(2, "0");
  const prefix = isBreached ? "-" : "";
  const compact =
    days > 0
      ? `${prefix}${days}d ${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`
      : `${prefix}${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`;

  return { days, hours, minutes, seconds, totalMs: diff, isBreached, compact };
}

function activeStepIndexForStatus(status: ComplianceWorkItem["executionStatus"]): number {
  switch (status) {
    case "To Do":
      return 0; // Step 1
    case "In Progress":
    case "Blocked":
    case "Rework Required":
      return 1; // Step 2
    case "In Review":
      return 2; // Step 3
    case "Completed":
    case "Cancelled":
      return 5; // All 5 steps done
    default:
      return 0;
  }
}

export function buildWorkflowStepSlas(
  item: ComplianceWorkItem,
  nowMs: number,
  customOverrides?: Record<string, number>
): {
  steps: WorkflowStepSla[];
  totalSlaHours: number;
  activeStepIndex: number;
  dueMs: number;
  overallStatus: StepSlaStatus;
} {
  const prio = item.priority || "Medium";
  const overrides = customOverrides ?? loadCustomStepSlas(item.workItemId);
  const dueMs = parseDueDateEndOfDayMs(item.dueDate);
  const activeIdx = activeStepIndexForStatus(item.executionStatus);

  const stepHours = BASE_STEPS.map((s) => {
    const custom = overrides[s.stepKey];
    return typeof custom === "number" && custom >= 1
      ? custom
      : s.hoursByPriority[prio] || s.hoursByPriority.Medium;
  });

  const totalSlaHours = stepHours.reduce((acc, h) => acc + h, 0);

  // Allocate step deadlines working backward from the overall statutory due date
  let remainingAfterMs = 0;
  const deadlinesMs: number[] = new Array(BASE_STEPS.length).fill(dueMs);
  for (let i = BASE_STEPS.length - 1; i >= 0; i--) {
    deadlinesMs[i] = dueMs - remainingAfterMs;
    remainingAfterMs += stepHours[i] * 3600000;
  }

  const steps: WorkflowStepSla[] = BASE_STEPS.map((s, idx) => {
    const roleLabel =
      s.roleSource === "responsible"
        ? item.responsibleRole || "FO"
        : s.roleSource === "reviewer"
          ? item.reviewerApprover || "Reviewer"
          : item.accountableOwner || "CCO";

    const deadlineMs = deadlinesMs[idx];
    const isDone = item.executionStatus === "Completed" || idx < activeIdx;
    const isCurrent = item.executionStatus !== "Completed" && item.executionStatus !== "Cancelled" && idx === activeIdx;

    let status: StepSlaStatus = "Pending";
    if (isDone) {
      status = "Met";
    } else if (isCurrent) {
      const diffMs = deadlineMs - nowMs;
      if (diffMs < 0) status = "Breached";
      else if (diffMs <= Math.max(4, stepHours[idx] * 0.25) * 3600000) status = "At Risk";
      else status = "On Track";
    } else if (deadlineMs < nowMs) {
      status = "Breached";
    }

    return {
      stepNumber: s.stepNumber,
      stepKey: s.stepKey,
      title: s.title,
      roleLabel,
      slaHours: stepHours[idx],
      status,
      isCurrent,
      deadlineMs,
    };
  });

  let overallStatus: StepSlaStatus = "On Track";
  if (item.executionStatus === "Completed") {
    overallStatus = "Met";
  } else {
    const diff = dueMs - nowMs;
    if (diff < 0) overallStatus = "Breached";
    else if (diff <= 48 * 3600000) overallStatus = "At Risk";
    else overallStatus = "On Track";
  }

  return {
    steps,
    totalSlaHours,
    activeStepIndex: Math.min(activeIdx, BASE_STEPS.length - 1),
    dueMs,
    overallStatus,
  };
}
