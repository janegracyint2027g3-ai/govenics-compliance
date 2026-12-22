import { useState, useMemo, useEffect, useRef, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { navigateToSetupCentre } from "@/utils/setupPortalHandoff";
import {
  OFFICER_AND_DOMAIN_TABS,
} from "@/components/compliance/ComplianceOfficerAndDomainBar";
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
  Cpu,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Search,
  Sparkles,
  Layers,
  BookMarked,
  Settings2,
} from "lucide-react";

interface LayoutProps {
  children: ReactNode;
  hideHeaderFooter?: boolean;
  noPadding?: boolean;
}

const PUBLIC_SITE_URL =
  import.meta.env.VITE_PUBLIC_SITE_URL || "https://govnics-murex.vercel.app";

const ELIBRARY_PORTAL_URL = (
  import.meta.env.VITE_ELIBRARY_URL || "https://govenics-elibrary.vercel.app"
).replace(/\/$/, "");

interface NavGroup {
  id: string;
  label: string;
  items: Array<{ to: string; label: string; icon: any; external?: boolean; externalApp?: boolean }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    id: "command",
    label: "Command & Overview",
    items: [
      { to: "/dashboard", label: "Compliance Dashboard", icon: LayoutDashboard },
      { to: "/grc/setup", label: "Organization Setup Centre", icon: Settings2, externalApp: true },
      { to: "/grc/master-compliance", label: "Master Compliance", icon: BookMarked },
      { to: "/grc/workflows", label: "Compliance Workflows", icon: Layers },
      { to: "/compliance-assessment", label: "Compliance Checklist", icon: CheckSquare },
    ],
  },
  {
    id: "monitoring",
    label: "Schedules & Monitoring",
    items: [
      { to: "/grc/periodicity", label: "Periodicity Overview", icon: CalendarClock },
      { to: "/grc/schedules", label: "Compliance Calendar", icon: Clock },
      { to: "/grc/notices", label: "Compliance Notices", icon: BellRing },
      { to: "/grc/penalties", label: "Penalty Monitor", icon: AlertOctagon },
    ],
  },
  {
    id: "risk-vault",
    label: "Risk, Audit & Vault",
    items: [
      { to: "/grc/assessments", label: "Audit & Assurance", icon: ClipboardCheck },
      { to: "/grc/gap-analysis", label: "Gap Analysis", icon: GitCompare },
      { to: "/grc/risk-register", label: "Risk Register", icon: ShieldAlert },
      { to: "/grc/remediation", label: "Remediation & CAPA", icon: Wrench },
      { to: "/grc/evidence", label: "Certifications Repository", icon: FolderLock },
    ],
  },
  {
    id: "intelligence",
    label: "Intelligence & Reports",
    items: [
      { to: "/grc/regulatory-monitoring", label: "Regulatory Intelligence", icon: Radar },
      { to: "/grc/version-intelligence", label: "Version Intelligence", icon: History },
      { to: "/grc/company-scorecards", label: "Company Scorecards", icon: Briefcase },
      { to: "/grc/reports", label: "Compliance Reports", icon: BarChart3 },
      { to: "/grc/audit-trail", label: "Audit Trail", icon: FileSearch },
    ],
  },
  {
    id: "hls",
    label: "HLS Core (ISO Framework)",
    items: [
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
    ],
  },
  {
    id: "support",
    label: "Support & Knowledge",
    items: [
      { to: "/grc/enquiries", label: "Expert Assistance", icon: MessageSquarePlus },
      { to: ELIBRARY_PORTAL_URL, label: "My e-Library Portal", icon: BookOpen, external: true },
    ],
  },
];

const ALL_NAV_ITEMS = [
  ...NAV_GROUPS.flatMap((g) => g.items.map((i) => ({ ...i, group: g.label }))),
  ...OFFICER_AND_DOMAIN_TABS.map((t) => ({
    to: t.to,
    label: t.label,
    icon: t.icon,
    group: t.kind === "officer" ? "Executive Officers" : "Compliance Domains",
  })),
];

export function Layout({ children, hideHeaderFooter = false, noPadding = false }: LayoutProps) {
  const { user, company, remainingMinutes, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem("gov_compliance_sidebar_collapsed") === "1";
    } catch {
      return false;
    }
  });
  const [navFilter, setNavFilter] = useState("");

  // Quick module switcher state
  const [quickOpen, setQuickOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState("");
  const quickRef = useRef<HTMLDivElement>(null);

  const activeGroupId = useMemo(() => {
    if (location.pathname.startsWith("/grc/setup")) return "command";
    if (location.pathname.startsWith("/grc/periodicity")) return "monitoring";
    if (location.pathname.startsWith("/grc/hsl-core")) return "hls";
    const found = NAV_GROUPS.find((g) => g.items.some((i) => i.to === location.pathname));
    return found?.id || "command";
  }, [location.pathname]);

  // Keep only Command & Overview + active group open by default so sidebar stays short and clean
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => ({
    command: true,
    monitoring: activeGroupId === "monitoring",
    "risk-vault": activeGroupId === "risk-vault",
    intelligence: activeGroupId === "intelligence",
    hls: activeGroupId === "hls",
    support: activeGroupId === "support",
  }));

  useEffect(() => {
    setOpenGroups((prev) => ({ ...prev, [activeGroupId]: true }));
  }, [activeGroupId]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (quickRef.current && !quickRef.current.contains(e.target as Node)) {
        setQuickOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const currentModule = useMemo(() => {
    const officerOrDomain = OFFICER_AND_DOMAIN_TABS.find((t) => t.to === location.pathname);
    if (officerOrDomain) {
      return {
        label: officerOrDomain.label,
        group: officerOrDomain.kind === "officer" ? "Executive Officer Workspace" : "Compliance Domain",
        icon: officerOrDomain.icon,
      };
    }
    if (location.pathname.startsWith("/grc/periodicity")) {
      return {
        label: "Periodicity Overview",
        group: "Schedules & Monitoring",
        icon: CalendarClock,
      };
    }
    return (
      ALL_NAV_ITEMS.find((item) => item.to === location.pathname) || {
        label: "Compliance Workspace",
        group: "GOVENICS GRC",
        icon: ShieldCheck,
      }
    );
  }, [location.pathname]);

  const filteredQuickItems = useMemo(() => {
    const q = quickQuery.trim().toLowerCase();
    if (!q) return ALL_NAV_ITEMS.slice(0, 12);
    return ALL_NAV_ITEMS.filter(
      (i) => i.label.toLowerCase().includes(q) || i.group.toLowerCase().includes(q)
    ).slice(0, 14);
  }, [quickQuery]);

  if (hideHeaderFooter) {
    return <div className="min-h-screen bg-[#F3F6FB] text-[#0C1B3A]">{children}</div>;
  }

  const handleLogout = async () => {
    try {
      sessionStorage.setItem("gov_logging_out", "1");
    } catch { /* ignore */ }
    await logout();
    window.location.replace(`${PUBLIC_SITE_URL}/`);
  };

  const toggleGroup = (key: string) => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleCollapse = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("gov_compliance_sidebar_collapsed", next ? "1" : "0");
      } catch { /* ignore */ }
      return next;
    });
  };

  const renderNavLink = (item: { to: string; label: string; icon: any; external?: boolean; externalApp?: boolean }, compact = false) => {
    const Icon = item.icon;
    const active = !item.external && location.pathname === item.to;
    const className = `group relative flex items-center ${
      compact ? "justify-center px-2 py-2.5" : "gap-2.5 px-3 py-1.5"
    } rounded-xl text-[12px] font-medium transition-all duration-150 ${
      active
        ? "bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] text-white font-semibold shadow-[0_6px_16px_-4px_rgba(37,99,235,0.55)]"
        : "text-slate-300/90 hover:bg-white/[0.08] hover:text-white"
    }`;

    if (item.external) {
      return (
        <a
          key={item.to}
          href={item.to}
          title={compact ? item.label : undefined}
          onClick={() => setSidebarOpen(false)}
          className={className}
        >
          <Icon className="w-4 h-4 shrink-0 transition-colors text-blue-300/85 group-hover:text-blue-200" />
          {!compact && <span className="truncate">{item.label}</span>}
          {!compact && <ExternalLink className="ml-auto w-3 h-3 text-blue-300/70 shrink-0" />}
        </a>
      );
    }

    if (item.externalApp) {
      return (
        <button
          key={item.to}
          type="button"
          title={compact ? item.label : undefined}
          onClick={() => {
            setSidebarOpen(false);
            navigateToSetupCentre(undefined, { user, company });
          }}
          className={`w-full text-left ${className}`}
        >
          <Icon className="w-4 h-4 shrink-0 transition-colors text-blue-300/85 group-hover:text-blue-200" />
          {!compact && <span className="truncate">{item.label}</span>}
          {!compact && <ExternalLink className="ml-auto w-3 h-3 text-blue-300/70 shrink-0" />}
        </button>
      );
    }

    return (
      <Link
        key={item.to}
        to={item.to}
        title={compact ? item.label : undefined}
        onClick={() => setSidebarOpen(false)}
        className={className}
      >
        <Icon
          className={`w-4 h-4 shrink-0 transition-colors ${
            active ? "text-white" : "text-blue-300/85 group-hover:text-blue-200"
          }`}
        />
        {!compact && <span className="truncate">{item.label}</span>}
        {!compact && active && (
          <span className="ml-auto w-1.5 h-1.5 rounded-full bg-white/90 shrink-0" />
        )}
      </Link>
    );
  };

  const sidebarContent = (isMobile = false) => {
    const isCollapsed = !isMobile && sidebarCollapsed;
    const q = navFilter.trim().toLowerCase();

    return (
      <div className="grc-sidebar flex flex-col h-full text-white">
        {/* Brand Header */}
        <div className="px-3.5 py-3.5 border-b border-white/10 flex items-center justify-between gap-2">
          <Link to="/dashboard" className="flex items-center gap-2.5 min-w-0 group">
            <div className="w-8 h-8 rounded-xl bg-white/95 p-1 shadow-md ring-1 ring-white/20 flex items-center justify-center shrink-0">
              <img src="/logo.png" alt="GOVENICS GRC" className="h-full w-auto object-contain" />
            </div>
            {!isCollapsed && (
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-extrabold tracking-tight text-white font-heading">
                    GOVENICS
                  </span>
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-blue-500/25 text-blue-200 border border-blue-400/30">
                    GRC
                  </span>
                </div>
                <div className="text-[10px] font-medium tracking-wide text-slate-400 truncate">
                  Compliance Portal
                </div>
              </div>
            )}
          </Link>
          {isMobile ? (
            <button
              onClick={() => setSidebarOpen(false)}
              className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10"
              aria-label="Close sidebar"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={toggleCollapse}
              className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white transition-colors shrink-0"
              title={isCollapsed ? "Expand menu" : "Collapse menu"}
              aria-label="Toggle sidebar width"
            >
              {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          )}
        </div>

        {/* Compact Active Session Pill + Filter */}
        {!isCollapsed && (
          <div className="px-3 pt-3 space-y-2.5">
            {user && (
              <div className="px-3 py-2.5 rounded-xl bg-white/[0.06] border border-white/10">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-blue-300">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Active Session
                  </span>
                  {remainingMinutes !== null && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-100 border border-blue-400/25 tabular-nums">
                      <Clock className="w-2.5 h-2.5" />
                      {remainingMinutes}m
                    </span>
                  )}
                </div>
                <div className="mt-1 text-xs font-bold text-white truncate">{user.fullName}</div>
                <div className="text-[11px] text-slate-300 truncate">
                  {company?.companyName || user.companyName || "Enterprise Workspace"}
                </div>
              </div>
            )}

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
              <input
                type="text"
                value={navFilter}
                onChange={(e) => setNavFilter(e.target.value)}
                placeholder="Filter menu..."
                className="w-full pl-8 pr-7 py-1.5 rounded-lg bg-white/[0.07] border border-white/10 text-[11px] text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-400/60"
              />
              {navFilter && (
                <button
                  type="button"
                  onClick={() => setNavFilter("")}
                  className="absolute right-2 top-1.5 text-slate-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Grouped Accordion Navigation */}
        <nav className="grc-sidebar-scroll flex-1 overflow-y-auto px-2.5 py-3 space-y-2">
          {NAV_GROUPS.map((group) => {
            const visibleItems = q
              ? group.items.filter((i) => i.label.toLowerCase().includes(q))
              : group.items;
            if (visibleItems.length === 0) return null;

            const isOpen = q ? true : openGroups[group.id] ?? false;
            const hasActive = group.items.some((i) => i.to === location.pathname);

            if (isCollapsed) {
              return (
                <div key={group.id} className="space-y-1 pb-2 border-b border-white/[0.06] last:border-b-0">
                  {visibleItems.slice(0, 4).map((item) => renderNavLink(item, true))}
                </div>
              );
            }

            return (
              <div
                key={group.id}
                className={`rounded-xl border transition-colors ${
                  hasActive
                    ? "bg-white/[0.04] border-white/15"
                    : "bg-transparent border-transparent"
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  className="w-full flex items-center justify-between px-2.5 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-300 hover:text-white transition-colors"
                >
                  <span className="truncate">{group.label}</span>
                  <span className="flex items-center gap-1.5 shrink-0">
                    <span className="px-1.5 py-0.5 rounded-full bg-white/10 text-[9px] text-blue-200 tabular-nums">
                      {visibleItems.length}
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-200 ${
                        isOpen ? "rotate-0" : "-rotate-90"
                      }`}
                    />
                  </span>
                </button>

                {isOpen && (
                  <div className="px-1.5 pb-2 space-y-0.5">
                    {visibleItems.map((item) => renderNavLink(item, false))}
                  </div>
                )}
              </div>
            );
          })}

          {!isCollapsed && !q && (
            <a
              href={PUBLIC_SITE_URL}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-[12px] font-medium text-slate-300/90 hover:bg-white/[0.07] hover:text-white transition-colors"
            >
              <ExternalLink className="w-4 h-4 text-slate-400 shrink-0" />
              <span>Back to Govenics Site</span>
            </a>
          )}
        </nav>

        {/* Logout Footer */}
        <div className="p-2.5 border-t border-white/10">
          <button
            onClick={handleLogout}
            title={isCollapsed ? "Log Out" : undefined}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-rose-200 bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/25 transition-all"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!isCollapsed && <span>Log Out</span>}
          </button>
        </div>
      </div>
    );
  };

  const CurrentIcon = currentModule.icon;

  return (
    <div className="min-h-screen bg-[#F3F6FB] text-[#0C1B3A] flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-screen z-40 transition-all duration-200 ${
          sidebarCollapsed ? "w-[74px]" : "w-[264px]"
        }`}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#071229]/60 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10 shadow-2xl">
            {sidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="grc-topbar sticky top-0 z-30 px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 shadow-xs"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2.5 min-w-0">
              <div className="hidden sm:flex w-8 h-8 rounded-xl bg-blue-50 border border-blue-100 text-[#0C2D9C] items-center justify-center shrink-0">
                <CurrentIcon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs sm:text-sm font-extrabold text-[#0C1B3A] truncate font-heading">
                    {currentModule.label}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 truncate flex items-center gap-1.5">
                  <span className="font-semibold text-[#2563EB]">
                    {company?.companyName || "GOVENICS Enterprise"}
                  </span>
                  <span>•</span>
                  <span>
                    {company?.industrySector || "Enterprise GRC"} ({company?.country || "India"})
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            {/* Quick Module Jumper */}
            <div ref={quickRef} className="relative hidden md:block">
              <button
                type="button"
                onClick={() => setQuickOpen((v) => !v)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100/80 hover:bg-slate-100 border border-slate-200/80 text-xs text-slate-500 transition-colors w-52 justify-between"
              >
                <span className="flex items-center gap-2 truncate">
                  <Search className="w-3.5 h-3.5 text-slate-400" />
                  <span>Jump to module...</span>
                </span>
                <Sparkles className="w-3 h-3 text-[#2563EB]" />
              </button>

              {quickOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl border border-slate-200 shadow-2xl p-2 z-50 animate-fade-in">
                  <div className="flex items-center gap-2 px-2.5 py-2 border-b border-slate-100">
                    <Search className="w-3.5 h-3.5 text-slate-400" />
                    <input
                      type="text"
                      value={quickQuery}
                      onChange={(e) => setQuickQuery(e.target.value)}
                      placeholder="Filter GRC modules..."
                      autoFocus
                      className="w-full text-xs text-[#0C1B3A] placeholder:text-slate-400 bg-transparent focus:outline-none"
                    />
                  </div>
                  <div className="max-h-72 overflow-y-auto py-1 space-y-0.5">
                    {filteredQuickItems.map((item) => {
                      const Icon = item.icon;
                      const active = location.pathname === item.to;
                      return (
                        <button
                          key={`${item.group}-${item.to}-${item.label}`}
                          type="button"
                          onClick={() => {
                            if (item.to === "/grc/setup") {
                              navigateToSetupCentre(undefined, { user, company });
                            } else if (item.to.startsWith("http")) {
                              window.location.href = item.to;
                            } else {
                              navigate(item.to);
                            }
                            setQuickOpen(false);
                            setQuickQuery("");
                          }}
                          className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left text-xs transition-colors ${
                            active
                              ? "bg-blue-50 text-[#0C2D9C] font-bold"
                              : "text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="truncate font-semibold">{item.label}</div>
                            <div className="text-[10px] text-slate-400 truncate">{item.group}</div>
                          </div>
                        </button>
                      );
                    })}
                    {filteredQuickItems.length === 0 && (
                      <div className="py-6 text-center text-xs text-slate-400">
                        No matching module found
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {user && (
              <div className="hidden sm:flex items-center gap-2.5 pl-2 border-l border-slate-200/80 text-xs">
                <div className="relative">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#0C2D9C] to-[#2563EB] text-white font-bold flex items-center justify-center text-[11px] shadow-xs">
                    {user.fullName?.slice(0, 2).toUpperCase() || "GR"}
                  </div>
                  <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
                </div>
                <div className="leading-tight">
                  <div className="font-bold text-[#0C1B3A]">{user.fullName}</div>
                  {user.designation ? (
                    <div className="text-[10px] font-medium text-slate-500">
                      {user.designation}
                    </div>
                  ) : null}
                </div>
              </div>
            )}

            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-all shadow-2xs"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Log Out</span>
            </button>
          </div>
        </header>

        <main
          className={`grc-main flex-1 ${noPadding ? "" : "p-4 sm:p-6 lg:p-7"} max-w-[1460px] w-full mx-auto`}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
