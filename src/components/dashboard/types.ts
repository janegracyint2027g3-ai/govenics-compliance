// src/components/dashboard/types.ts
export interface ChecklistSummary {
  totalItems: number;
  completedItems: number;
  inProgressItems: number;
  overdueItems?: number;
  underReviewItems?: number;
  notStartedItems: number;
  criticalPriorityTotal?: number;
  highPriorityTotal: number;
  highPriorityCompleted: number;
  completionPercentage: number;
  generatedAt: string;
}

export interface DashboardDataBundle {
  checklistItems: any[];
  checklistSummary: ChecklistSummary | null;
  hasChecklist: boolean;
  stats: any | null;
  assessments: any[];
  gaps: any[];
  risks: any[];
  capas: any[];
  evidence: any[];
  audits: any[];
  tasks: any[];
  escalations: any[];
  regUpdates: any[];
}

export type DashboardSection =
  | "overview"
  | "roles"
  | "analytics"
  | "intelligence"
  | "operations"
  | "regulatory"
  | "risk-reports";

export type OperationsSubTab = "register" | "calendar" | "tasks" | "evidence" | "capa";
