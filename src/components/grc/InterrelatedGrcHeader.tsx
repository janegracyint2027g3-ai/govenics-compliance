// src/components/grc/InterrelatedGrcHeader.tsx
// Shared executive header & cross-module interrelation bar connecting
// Schedules & Monitoring, Risk/Audit/Vault, Intelligence & Reports, and Master Compliance.

import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  CalendarClock,
  Clock,
  BellRing,
  AlertOctagon,
  ClipboardCheck,
  GitCompare,
  ShieldAlert,
  Wrench,
  FolderLock,
  Radar,
  History,
  Briefcase,
  BarChart3,
  FileSearch,
  BookMarked,
  Link2,
} from "lucide-react";

export type GrcModuleGroup = "monitoring" | "risk-vault" | "intelligence";

interface InterrelatedSummary {
  total: number;
  completed: number;
  overdue: number;
  upcoming30d: number;
  criticalRisks: number;
  openGaps: number;
  openCapas: number;
  verifiedEvidence: number;
  readinessPct: number;
}

interface InterrelatedGrcHeaderProps {
  group: GrcModuleGroup;
  title: string;
  subtitle?: string;
  badgeText?: string;
  summary: InterrelatedSummary;
  actions?: ReactNode;
}

const GROUP_META: Record<
  GrcModuleGroup,
  {
    label: string;
    tabs: Array<{ to: string; label: string; icon: any }>;
  }
> = {
  monitoring: {
    label: "Schedules & Monitoring",
    tabs: [
      { to: "/grc/schedules", label: "Compliance Calendar", icon: Clock },
      { to: "/grc/periodicity", label: "Periodicity Overview", icon: CalendarClock },
      { to: "/grc/notices", label: "Compliance Notices", icon: BellRing },
      { to: "/grc/penalties", label: "Penalty Monitor", icon: AlertOctagon },
    ],
  },
  "risk-vault": {
    label: "Risk, Audit & Vault",
    tabs: [
      { to: "/grc/assessments", label: "Audit & Assurance", icon: ClipboardCheck },
      { to: "/grc/gap-analysis", label: "Gap Analysis", icon: GitCompare },
      { to: "/grc/risk-register", label: "Risk Register", icon: ShieldAlert },
      { to: "/grc/remediation", label: "Remediation & CAPA", icon: Wrench },
      { to: "/grc/evidence", label: "Certifications Vault", icon: FolderLock },
    ],
  },
  intelligence: {
    label: "Intelligence & Reports",
    tabs: [
      { to: "/grc/regulatory-monitoring", label: "Regulatory Intelligence", icon: Radar },
      { to: "/grc/version-intelligence", label: "Version Intelligence", icon: History },
      { to: "/grc/company-scorecards", label: "Company Scorecards", icon: Briefcase },
      { to: "/grc/reports", label: "Compliance Reports", icon: BarChart3 },
      { to: "/grc/audit-trail", label: "Audit Trail", icon: FileSearch },
    ],
  },
};

export function InterrelatedGrcHeader({
  group,
  title,
  subtitle,
  badgeText,
  summary,
  actions,
}: InterrelatedGrcHeaderProps) {
  const location = useLocation();
  const meta = GROUP_META[group];

  return (
    <div className="space-y-4 text-left">
      {/* Executive Navy-to-Royal-Blue Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0C1B3A] via-[#102D78] to-[#2457D6] text-white p-5 sm:p-6 shadow-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex flex-wrap items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-[10px] font-extrabold tracking-wider uppercase">
              <Link2 className="w-3 h-3" />
              <span>{meta.label}</span>
              {badgeText && (
                <>
                  <span>·</span>
                  <span>{badgeText}</span>
                </>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">{title}</h1>
            {subtitle && <p className="text-xs sm:text-sm text-blue-100 max-w-2xl">{subtitle}</p>}
          </div>

          {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
        </div>

        {/* Interrelated Live Telemetry Ribbon (Consistent across all modules) */}
        <div className="mt-4 pt-3.5 border-t border-white/15 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
          <Link
            to="/grc/company-scorecards"
            className="rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 px-3 py-2 transition-colors"
          >
            <div className="text-[10px] font-bold text-blue-200 uppercase">Readiness</div>
            <div className="text-base font-black tabular-nums">{summary.readinessPct}%</div>
          </Link>
          <Link
            to="/grc/schedules"
            className="rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 px-3 py-2 transition-colors"
          >
            <div className="text-[10px] font-bold text-blue-200 uppercase">Upcoming (30d)</div>
            <div className="text-base font-black tabular-nums">{summary.upcoming30d}</div>
          </Link>
          <Link
            to="/grc/penalties"
            className="rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 px-3 py-2 transition-colors"
          >
            <div className="text-[10px] font-bold text-rose-200 uppercase">Overdue</div>
            <div className="text-base font-black tabular-nums">{summary.overdue}</div>
          </Link>
          <Link
            to="/grc/risk-register"
            className="rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 px-3 py-2 transition-colors"
          >
            <div className="text-[10px] font-bold text-blue-200 uppercase">Critical Risks</div>
            <div className="text-base font-black tabular-nums">{summary.criticalRisks}</div>
          </Link>
          <Link
            to="/grc/remediation"
            className="rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 px-3 py-2 transition-colors"
          >
            <div className="text-[10px] font-bold text-blue-200 uppercase">Open CAPAs</div>
            <div className="text-base font-black tabular-nums">{summary.openCapas}</div>
          </Link>
          <Link
            to="/grc/evidence"
            className="rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 px-3 py-2 transition-colors"
          >
            <div className="text-[10px] font-bold text-sky-200 uppercase">Verified Vault</div>
            <div className="text-base font-black tabular-nums">
              {summary.verifiedEvidence}/{summary.total}
            </div>
          </Link>
        </div>
      </div>

      {/* Group Module Switcher + Quick Cross-Pillar Links */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-2 shadow-2xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          {meta.tabs.map((t) => {
            const Icon = t.icon;
            const active = location.pathname === t.to;
            return (
              <Link
                key={t.to}
                to={t.to}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  active
                    ? "bg-gradient-to-r from-[#0C1B3A] via-[#102D78] to-[#2457D6] text-white shadow-xs"
                    : "text-slate-600 hover:bg-blue-50/70 hover:text-[#102D78]"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </Link>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
          <Link
            to="/grc/master-compliance"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-[#EAF1FF] text-[#102D78] transition-colors"
          >
            <BookMarked className="w-3 h-3 text-[#2457D6]" />
            <span>Master List</span>
          </Link>
          {group !== "monitoring" && (
            <Link
              to="/grc/schedules"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-[#EAF1FF] text-[#102D78] transition-colors"
            >
              <Clock className="w-3 h-3 text-[#2457D6]" />
              <span>Calendar</span>
            </Link>
          )}
          {group !== "risk-vault" && (
            <Link
              to="/grc/risk-register"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-[#EAF1FF] text-[#102D78] transition-colors"
            >
              <ShieldAlert className="w-3 h-3 text-[#2457D6]" />
              <span>Risk &amp; CAPA</span>
            </Link>
          )}
          {group !== "intelligence" && (
            <Link
              to="/grc/reports"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-[#EAF1FF] text-[#102D78] transition-colors"
            >
              <BarChart3 className="w-3 h-3 text-[#2457D6]" />
              <span>Reports</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
