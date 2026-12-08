// src/components/dashboard/QuickActionsAndReports.tsx
import React, { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  PlusCircle,
  ClipboardCheck,
  Upload,
  FileSearch,
  Wrench,
  CheckSquare,
  FileSpreadsheet,
  MessageSquarePlus,
  Download,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import type { DashboardDataBundle } from "./types";

interface QuickActionsAndReportsProps {
  data: DashboardDataBundle;
}

const REPORT_TYPES = [
  "Executive Compliance Report",
  "Monthly Compliance Report",
  "Regulatory Compliance Report",
  "Department-wise Compliance Report",
  "Risk Exposure Report",
  "Audit Readiness Report",
  "Evidence Status Report",
];

export const QuickActionsAndReports: React.FC<QuickActionsAndReportsProps> = ({ data }) => {
  const { company } = useAuth();
  const [selectedReport, setSelectedReport] = useState(REPORT_TYPES[0]);
  const [departmentFilter, setDepartmentFilter] = useState("All");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const departments = useMemo(() => {
    const set = new Set<string>();
    data.checklistItems.forEach((i) => {
      if (i.category) set.add(i.category);
    });
    return ["All", ...Array.from(set)];
  }, [data.checklistItems]);

  const handleDownloadReport = () => {
    const filtered = data.checklistItems.filter((item) => {
      if (departmentFilter !== "All" && item.category !== departmentFilter) return false;
      if (dateFrom && item.updatedAt && new Date(item.updatedAt) < new Date(dateFrom)) return false;
      if (dateTo && item.updatedAt && new Date(item.updatedAt) > new Date(dateTo)) return false;
      return true;
    });

    const headers = [
      "Report Type",
      "Organization",
      "Rule ID",
      "Category / Department",
      "Obligation",
      "Legislation",
      "Authority",
      "Priority",
      "Status",
      "Deadline",
    ];
    const escape = (v: any) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = filtered.map((it) =>
      [
        selectedReport,
        company?.companyName || "Organisation",
        it.ruleId,
        it.category,
        it.title,
        it.legislation,
        it.authority,
        it.priority,
        it.status,
        it.internalDeadline || it.deadline,
      ]
        .map(escape)
        .join(",")
    );

    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${selectedReport.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const quickActions = [
    { label: "Add Compliance Obligation", to: "/compliance-assessment", icon: PlusCircle },
    { label: "Start Assessment", to: "/grc/assessments", icon: ClipboardCheck },
    { label: "Upload Evidence", to: "/grc/evidence", icon: Upload },
    { label: "Create Audit", to: "/grc/assessments", icon: FileSearch },
    { label: "Create CAPA", to: "/grc/remediation", icon: Wrench },
    { label: "Assign Compliance Task", to: "/compliance-assessment", icon: CheckSquare },
    { label: "Generate Compliance Report", to: "/grc/reports", icon: FileSpreadsheet },
    { label: "Contact Compliance Expert", to: "/grc/enquiries", icon: MessageSquarePlus },
  ];

  return (
    <div className="space-y-6 text-left">
      {/* Section 12: Quick Actions */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
        <h2 className="text-sm font-black text-[#0C1B3A] font-heading">Compliance Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {quickActions.map((act) => {
            const Icon = act.icon;
            return (
              <Link
                key={act.label}
                to={act.to}
                className="flex items-center gap-2 p-3 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-blue-50 hover:border-[#2563EB] text-xs font-bold text-[#0C1B3A] transition-colors"
              >
                <Icon className="w-4 h-4 text-[#2563EB] shrink-0" />
                <span className="truncate">{act.label}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Section 13: Reporting Centre */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-sm font-black text-[#0C1B3A] font-heading">Reporting Centre</h2>
            <p className="text-xs text-slate-500">
              Download live compliance reports filtered by date range and department
            </p>
          </div>
          <Link to="/grc/reports" className="text-xs font-bold text-[#0C2D9C] hover:underline">
            Open Full Reports &amp; Analytics →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Report Type</label>
            <select
              value={selectedReport}
              onChange={(e) => setSelectedReport(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
            >
              {REPORT_TYPES.map((rt) => (
                <option key={rt} value={rt}>
                  {rt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Department / Domain</label>
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
            >
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">From Date</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">To Date</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleDownloadReport}
            disabled={data.checklistItems.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0C2D9C] hover:bg-blue-700 disabled:bg-slate-300 text-white text-xs font-bold transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download {selectedReport} (CSV)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
