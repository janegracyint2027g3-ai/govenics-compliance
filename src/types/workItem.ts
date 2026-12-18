// src/types/workItem.ts
// Canonical Work Item Model — Single record visible across Overview, My Work, Group Work,
// Time-Based, Dependencies, Approvals, Exceptions & All Work without duplication.

export type WorkItemExecutionStatus =
  | "To Do"
  | "In Progress"
  | "Blocked"
  | "In Review"
  | "Rework Required"
  | "Completed"
  | "Cancelled";

export type WorkItemApprovalStatus =
  | "Not Required"
  | "Pending"
  | "Under Review"
  | "Approved"
  | "Rejected"
  | "Rework Required";

export type WorkItemPriority = "Critical" | "High" | "Medium" | "Low";

export interface WorkItemDependency {
  dependsOnId: string;
  dependsOnTitle: string;
  dependencyType: "Finish-to-Start" | "Approval-Gate" | "Evidence-Prerequisite";
  prerequisiteStatus: WorkItemExecutionStatus;
}

export interface WorkItemEvidenceRef {
  id: string;
  fileName: string;
  docType: string;
  uploadedAt: string;
  uploadedBy: string;
  verified: boolean;
}

export interface WorkItemComment {
  id: string;
  authorName: string;
  authorRole: string;
  text: string;
  createdAt: string;
}

export interface WorkItemException {
  id: string;
  type: "Overdue" | "Missing Evidence" | "Rejected Submission" | "Blocked" | "Ownership Gap" | "Escalated";
  severity: WorkItemPriority;
  description: string;
  escalationLevel: number;
  status: "Open" | "In Remediation" | "Resolved";
}

export interface ComplianceWorkItem {
  workItemId: string;
  complianceId: string;
  complianceName: string;
  taskTitle: string;
  complianceFunction: string;
  compliancePeriod: string;
  department: string;
  subdepartment: string;
  organization: string;
  legalEntity: string;
  facilityLocation: string;
  wardOrBranch: string;
  responsibleRole: string;
  assignedEmployee: string;
  assignedEmail: string;
  accountableOwner: string;
  reviewerApprover: string;
  backupOwner: string;
  regulatoryAuthority: string;
  jurisdiction: string;
  startDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  recurrenceFrequency: "Daily" | "Weekly" | "Monthly" | "Quarterly" | "Half-Yearly" | "Annual" | "Event-Based";
  priority: WorkItemPriority;
  riskClassification: WorkItemPriority;
  dependencies: WorkItemDependency[];
  executionStatus: WorkItemExecutionStatus;
  approvalStatus: WorkItemApprovalStatus;
  evidenceRefs: WorkItemEvidenceRef[];
  comments: WorkItemComment[];
  exceptions: WorkItemException[];
  jiraIssueKey?: string;
  jiraSyncStatus: "Not Synced" | "Linked" | "Synced" | "Demo Isolated";
  isDemo: boolean;
}

export function getWorkItemIndicators(item: ComplianceWorkItem): {
  isOverdue: boolean;
  isAtRisk: boolean;
  isEscalated: boolean;
  daysUntilDue: number;
} {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(`${item.dueDate}T00:00:00`);
  const daysUntilDue = Number.isNaN(due.getTime())
    ? 0
    : Math.round((due.getTime() - today.getTime()) / 86400000);

  const isClosed = item.executionStatus === "Completed" || item.executionStatus === "Cancelled";
  const isOverdue = !isClosed && daysUntilDue < 0;
  const isAtRisk =
    !isClosed &&
    !isOverdue &&
    (daysUntilDue <= 3 || item.executionStatus === "Blocked" || item.executionStatus === "Rework Required");
  const isEscalated =
    isOverdue ||
    item.exceptions.some((e) => e.status === "Open" && (e.escalationLevel >= 2 || e.type === "Escalated"));

  return { isOverdue, isAtRisk, isEscalated, daysUntilDue };
}
