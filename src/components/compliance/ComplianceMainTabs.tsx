// src/components/compliance/ComplianceMainTabs.tsx
import React from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  BarChart3,
  CalendarClock,
  BellRing,
  AlertOctagon,
} from "lucide-react";

export const MAIN_COMPLIANCE_TABS = [
  { to: "/dashboard", label: "Compliance Dashboard", icon: LayoutDashboard },
  { to: "/grc/analytics", label: "Compliance Analytics", icon: BarChart3 },
  { to: "/grc/schedules", label: "Compliance Schedules", icon: CalendarClock },
  { to: "/grc/notices", label: "Compliance Related Notices", icon: BellRing },
  { to: "/grc/penalties", label: "Penalty Monitor", icon: AlertOctagon },
];

export const ComplianceMainTabs: React.FC = () => {
  const location = useLocation();

  return (
    <div className="bg-white/95 backdrop-blur border border-slate-200/80 rounded-2xl p-1.5 shadow-xs overflow-x-auto">
      <div className="flex items-center gap-1 min-w-max">
        {MAIN_COMPLIANCE_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = location.pathname === tab.to;
          return (
            <Link
              key={tab.to}
              to={tab.to}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                active
                  ? "bg-gradient-to-r from-[#0C1B3A] via-[#0C2D9C] to-[#2563EB] text-white shadow-[0_4px_14px_-4px_rgba(12,45,156,0.55)]"
                  : "text-slate-600 hover:text-[#0C2D9C] hover:bg-blue-50/70"
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? "text-blue-200" : "text-[#2563EB]"}`} />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
};
