import { useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import {
  LayoutDashboard,
  CheckSquare,
  ShieldCheck,
  ClipboardCheck,
  GitCompare,
  ShieldAlert,
  Wrench,
  FolderLock,
  Radar,
  History,
  Activity,
  Building2,
  Briefcase,
  BarChart3,
  FileSearch,
  BookOpen,
  ExternalLink,
  LogOut,
  Menu,
  X,
  Clock,
  MessageSquarePlus,
  CalendarClock,
  BellRing,
  AlertOctagon,
  Landmark,
  Cpu,
} from "lucide-react";

interface LayoutProps {
  children: ReactNode;
  hideHeaderFooter?: boolean;
  noPadding?: boolean;
}

const PUBLIC_SITE_URL =
  import.meta.env.VITE_PUBLIC_SITE_URL || "https://govnics-murex.vercel.app";

const PRIMARY_ITEMS = [
  { to: "/grc/overview", label: "Compliance Overview", icon: ShieldCheck },
  { to: "/grc/cco", label: "Chief Compliance Officer", icon: Briefcase },
  { to: "/grc/fco", label: "Financial Compliance Officer", icon: Landmark },
  { to: "/grc/industry-classification", label: "Industry Classification", icon: Building2 },
  { to: "/grc/regulatory-monitoring", label: "Regulatory Intelligence", icon: Radar },
  { to: "/grc/schedules", label: "Compliance Calendar", icon: CalendarClock },
  { to: "/grc/risk-register", label: "Compliance Risk Register", icon: ShieldAlert },
  { to: "/grc/assessments", label: "Audit & Assurance", icon: ClipboardCheck },
  { to: "/grc/reports", label: "Compliance Reports", icon: BarChart3 },
  { to: "/grc/hsl-core", label: "HSL Core", icon: Cpu },
];

const HLS_CORE_ITEMS = [
  { to: "/grc/hsl-core", label: "HLS Overview", icon: Cpu },
  { to: "/grc/hsl-core/clause-04", label: "Clause 04 – Context", icon: Building2 },
  { to: "/grc/hsl-core/clause-05", label: "Clause 05 – Leadership", icon: Briefcase },
  { to: "/grc/hsl-core/clause-06", label: "Clause 06 – Planning", icon: ShieldAlert },
  { to: "/grc/hsl-core/clause-07", label: "Clause 07 – Support", icon: FolderLock },
  { to: "/grc/hsl-core/clause-08", label: "Clause 08 – Operation", icon: CheckSquare },
  { to: "/grc/hsl-core/clause-09", label: "Clause 09 – Performance", icon: BarChart3 },
  { to: "/grc/hsl-core/clause-10", label: "Clause 10 – Improvement", icon: Wrench },
  { to: "/grc/hsl-core/documents", label: "HLS Document Repository", icon: FileSearch },
  { to: "/grc/hsl-core/audits", label: "HLS Audit Management", icon: ClipboardCheck },
  { to: "/grc/hsl-core/reports", label: "HLS Compliance Reports", icon: History },
];

const COMPLIANCE_MANAGEMENT_ITEMS = [
  { to: "/dashboard", label: "Compliance Dashboard", icon: LayoutDashboard },
  { to: "/compliance-assessment", label: "Compliance Checklist", icon: CheckSquare },
  { to: "/grc/analytics", label: "Compliance Analytics", icon: BarChart3 },
  { to: "/grc/notices", label: "Compliance Notices", icon: BellRing },
  { to: "/grc/penalties", label: "Penalty Monitor", icon: AlertOctagon },
  { to: "/grc/gap-analysis", label: "Gap Analysis", icon: GitCompare },
  { to: "/grc/remediation", label: "Remediation & CAPA", icon: Wrench },
  { to: "/grc/evidence", label: "Evidence Repository", icon: FolderLock },
  { to: "/grc/version-intelligence", label: "Version Intelligence", icon: History },
  { to: "/grc/automation-monitoring", label: "Automation Monitor", icon: Activity },
  { to: "/grc/department-scorecards", label: "Department Scorecards", icon: Building2 },
  { to: "/grc/company-scorecards", label: "Company Scorecards", icon: Briefcase },
  { to: "/grc/audit-trail", label: "Audit Trail", icon: FileSearch },
  { to: "/grc/enquiries", label: "Expert Assistance", icon: MessageSquarePlus },
];

export function Layout({ children, hideHeaderFooter = false, noPadding = false }: LayoutProps) {
  const { user, company, remainingMinutes, logout } = useAuth();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (hideHeaderFooter) {
    return <div className="min-h-screen bg-[#F8FAFC] text-[#111827]">{children}</div>;
  }

  const handleLogout = async () => {
    try {
      sessionStorage.setItem("gov_logging_out", "1");
    } catch { /* ignore */ }
    await logout();
    window.location.replace(`${PUBLIC_SITE_URL}/`);
  };

  const renderNavLink = (item: { to: string; label: string; icon: any }) => {
    const Icon = item.icon;
    const active = location.pathname === item.to;
    return (
      <Link
        key={item.to}
        to={item.to}
        onClick={() => setSidebarOpen(false)}
        className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
          active
            ? "bg-gradient-to-r from-[#0C2D9C] to-[#2563EB] text-white shadow-sm"
            : "text-slate-700 hover:bg-blue-50/70 hover:text-[#0C2D9C]"
        }`}
      >
        <Icon className={`w-4 h-4 shrink-0 ${active ? "text-white" : "text-[#2563EB]"}`} />
        <span className="truncate">{item.label}</span>
      </Link>
    );
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-[#E2E8F0]">
      {/* Brand Header */}
      <div className="px-4 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
        <Link to="/grc/overview" className="flex items-center gap-2.5">
          <img src="/logo.png" alt="GOVENICS GRC" className="h-8 w-auto" />
          <div>
            <div className="text-xs font-extrabold tracking-tight text-[#0C2D9C]">GOVENICS</div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Compliance Portal
            </div>
          </div>
        </Link>
        <button
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
          aria-label="Close sidebar"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Active GRC Session Card */}
      {user && (
        <div className="mx-3 mt-3 p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#2563EB]">
            <span>Active GRC Session</span>
            {remainingMinutes !== null && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-50 text-[#0C2D9C] border border-blue-100">
                <Clock className="w-2.5 h-2.5" />
                JWT: {remainingMinutes}m
              </span>
            )}
          </div>
          <div className="mt-1.5 text-xs font-bold text-[#111827] truncate">{user.fullName}</div>
          <div className="text-[11px] text-slate-600 truncate">
            {company?.companyName || user.companyName || "Enterprise Workspace"}
          </div>
          <div className="text-[10px] text-slate-400 truncate">{user.email}</div>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
        <div className="space-y-1">{PRIMARY_ITEMS.map(renderNavLink)}</div>

        <div>
          <div className="px-3 pb-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            HLS Core (ISO Framework)
          </div>
          <div className="space-y-1">{HLS_CORE_ITEMS.map(renderNavLink)}</div>
        </div>

        <div>
          <div className="px-3 pb-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            Compliance Management
          </div>
          <div className="space-y-1">{COMPLIANCE_MANAGEMENT_ITEMS.map(renderNavLink)}</div>
        </div>

        <div className="pt-2 border-t border-[#E2E8F0] space-y-1">
          <div className="px-3 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            Knowledge &amp; Resources
          </div>
          {renderNavLink({ to: "/sgrc/e-library", label: "My e-Library Portal", icon: BookOpen })}
          <a
            href={PUBLIC_SITE_URL}
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50 hover:text-[#0C2D9C] transition-colors"
          >
            <ExternalLink className="w-4 h-4 text-slate-400" />
            <span>Back to Govenics Site</span>
          </a>
        </div>
      </nav>

      {/* Logout Footer */}
      <div className="p-3 border-t border-[#E2E8F0]">
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-rose-700 bg-rose-50/70 hover:bg-rose-100 border border-rose-200/70 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Log Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#111827] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] h-full z-10">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#E2E8F0] px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[#E2E8F0] text-slate-600 hover:bg-slate-50"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="font-bold text-[#0C2D9C]">GOVENICS Compliance</span>
              <span>•</span>
              <span className="truncate max-w-[200px] sm:max-w-none">
                {company?.industrySector || "Enterprise GRC"} ({company?.country || "India"})
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {user && (
              <div className="hidden sm:flex items-center gap-2 text-xs">
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#0C2D9C] to-[#4F46E5] text-white font-bold flex items-center justify-center text-[11px]">
                  {user.fullName?.slice(0, 2).toUpperCase() || "GR"}
                </div>
                <div className="leading-tight">
                  <div className="font-bold text-[#111827]">{user.fullName}</div>
                  <div className="text-[10px] text-slate-500">{user.designation || "Enterprise Lead"}</div>
                </div>
              </div>
            )}
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Log Out</span>
            </button>
          </div>
        </header>

        <main className={`flex-1 ${noPadding ? "" : "p-4 sm:p-6"} max-w-[1440px] w-full mx-auto`}>{children}</main>
      </div>
    </div>
  );
}
export default Layout;
