// src/components/grc/StatusBadge.tsx
import React from "react";

interface StatusBadgeProps {
  status: string;
  size?: "sm" | "md";
}

const STATUS_STYLES: Record<string, string> = {
  // Compliance statuses
  "Compliant": "bg-emerald-100 text-emerald-800 border-emerald-200",
  "Partially Compliant": "bg-yellow-100 text-yellow-800 border-yellow-200",
  "Non-Compliant": "bg-red-100 text-red-800 border-red-200",
  "Not Applicable": "bg-gray-100 text-gray-700 border-gray-200",
  "Not Assessed": "bg-slate-100 text-slate-600 border-slate-200",
  // Assessment workflow
  "Draft": "bg-gray-100 text-gray-700 border-gray-200",
  "Submitted": "bg-blue-100 text-blue-800 border-blue-200",
  "Under Review": "bg-purple-100 text-purple-800 border-purple-200",
  "Approved": "bg-emerald-100 text-emerald-800 border-emerald-200",
  "Rejected": "bg-red-100 text-red-800 border-red-200",
  "Reassessment": "bg-orange-100 text-orange-800 border-orange-200",
  // Gap statuses
  "Open": "bg-red-100 text-red-800 border-red-200",
  "In Progress": "bg-blue-100 text-blue-800 border-blue-200",
  "Closed": "bg-emerald-100 text-emerald-800 border-emerald-200",
  "Resolved": "bg-emerald-100 text-emerald-800 border-emerald-200",
  "Archived": "bg-gray-100 text-gray-600 border-gray-200",
  // Risk levels
  "Critical": "bg-red-100 text-red-900 border-red-200",
  "High": "bg-orange-100 text-orange-800 border-orange-200",
  "Medium": "bg-yellow-100 text-yellow-800 border-yellow-200",
  "Low": "bg-green-100 text-green-800 border-green-200",
  // CAPA stages
  "Gap Identified": "bg-red-100 text-red-800 border-red-200",
  "CAPA Initiated": "bg-orange-100 text-orange-800 border-orange-200",
  "Verified": "bg-teal-100 text-teal-800 border-teal-200",
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = "sm" }) => {
  const style = STATUS_STYLES[status] || "bg-gray-100 text-gray-600 border-gray-200";
  const sizeClass = size === "md" ? "px-3 py-1 text-sm" : "px-2 py-0.5 text-xs";
  return (
    <span className={`${style} ${sizeClass} border rounded-full font-medium inline-flex items-center`}>
      {status}
    </span>
  );
};

