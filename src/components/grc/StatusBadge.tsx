// src/components/grc/StatusBadge.tsx
import React from "react";

interface StatusBadgeProps {
  status: string;
  size?: "sm" | "md";
}

const STATUS_STYLES: Record<string, { badge: string; dot: string }> = {
  // Compliance statuses
  "Compliant": { badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/20", dot: "bg-emerald-500" },
  "Completed": { badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/20", dot: "bg-emerald-500" },
  "Partially Compliant": { badge: "bg-amber-50 text-amber-800 ring-amber-600/20", dot: "bg-amber-500" },
  "Non-Compliant": { badge: "bg-rose-50 text-rose-700 ring-rose-600/20", dot: "bg-rose-500" },
  "Overdue": { badge: "bg-rose-50 text-rose-700 ring-rose-600/20", dot: "bg-rose-500" },
  "Not Applicable": { badge: "bg-slate-100 text-slate-600 ring-slate-500/20", dot: "bg-slate-400" },
  "Not Assessed": { badge: "bg-slate-100 text-slate-600 ring-slate-500/20", dot: "bg-slate-400" },
  "Not Started": { badge: "bg-slate-100 text-slate-600 ring-slate-500/20", dot: "bg-slate-400" },
  // Assessment workflow
  "Draft": { badge: "bg-slate-100 text-slate-700 ring-slate-500/20", dot: "bg-slate-400" },
  "Submitted": { badge: "bg-blue-50 text-[#0C2D9C] ring-blue-600/20", dot: "bg-blue-500" },
  "Under Review": { badge: "bg-indigo-50 text-indigo-700 ring-indigo-600/20", dot: "bg-indigo-500" },
  "Approved": { badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/20", dot: "bg-emerald-500" },
  "Rejected": { badge: "bg-rose-50 text-rose-700 ring-rose-600/20", dot: "bg-rose-500" },
  "Reassessment": { badge: "bg-amber-50 text-amber-800 ring-amber-600/20", dot: "bg-amber-500" },
  // Gap statuses
  "Open": { badge: "bg-rose-50 text-rose-700 ring-rose-600/20", dot: "bg-rose-500" },
  "In Progress": { badge: "bg-blue-50 text-[#0C2D9C] ring-blue-600/20", dot: "bg-blue-600" },
  "Closed": { badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/20", dot: "bg-emerald-500" },
  "Resolved": { badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/20", dot: "bg-emerald-500" },
  "Archived": { badge: "bg-slate-100 text-slate-600 ring-slate-500/20", dot: "bg-slate-400" },
  // Risk levels
  "Critical": { badge: "bg-rose-100/80 text-rose-900 ring-rose-600/30", dot: "bg-rose-600" },
  "High": { badge: "bg-orange-50 text-orange-800 ring-orange-600/25", dot: "bg-orange-500" },
  "Medium": { badge: "bg-amber-50 text-amber-800 ring-amber-600/20", dot: "bg-amber-500" },
  "Low": { badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/20", dot: "bg-emerald-500" },
  // CAPA stages
  "Gap Identified": { badge: "bg-rose-50 text-rose-700 ring-rose-600/20", dot: "bg-rose-500" },
  "CAPA Initiated": { badge: "bg-amber-50 text-amber-800 ring-amber-600/20", dot: "bg-amber-500" },
  "Verified": { badge: "bg-teal-50 text-teal-700 ring-teal-600/20", dot: "bg-teal-500" },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = "sm" }) => {
  const style = STATUS_STYLES[status] || {
    badge: "bg-slate-100 text-slate-600 ring-slate-500/20",
    dot: "bg-slate-400",
  };
  const sizeClass = size === "md" ? "px-3 py-1 text-xs" : "px-2.5 py-0.5 text-[11px]";
  return (
    <span
      className={`${style.badge} ${sizeClass} ring-1 ring-inset rounded-full font-semibold inline-flex items-center gap-1.5 whitespace-nowrap`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${style.dot} shrink-0`} />
      {status}
    </span>
  );
};
