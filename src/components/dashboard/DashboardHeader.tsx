// src/components/dashboard/DashboardHeader.tsx
import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  ShieldCheck,
  Bell,
  User,
  MapPin,
  Building2,
  Briefcase,
  Users,
  Edit3,
  MessageSquarePlus,
  ChevronDown,
  AlertTriangle,
  Clock,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import type { DashboardDataBundle } from "./types";

interface DashboardHeaderProps {
  data: DashboardDataBundle;
  onEditProfile: () => void;
  onJumpToSection: (section: "operations" | "regulatory", subTab?: "register" | "evidence") => void;
}

function getIcpFocusGuidance(designation: string): { roleLabel: string; focusSummary: string } {
  const d = (designation || "").toLowerCase();
  if (/ceo|founder|managing director|president/.test(d)) {
    return {
      roleLabel: "Executive / CEO View",
      focusSummary: "Prioritizing enterprise compliance exposure, critical risks, and board-level statutory health.",
    };
  }
  if (/cfo|finance|tax|accounts/.test(d)) {
    return {
      roleLabel: "Financial / CFO View",
      focusSummary: "Prioritizing taxation, GST/TDS filings, statutory payments, and financial penalty exposure.",
    };
  }
  if (/hr|human|people/.test(d)) {
    return {
      roleLabel: "Workforce / HR View",
      focusSummary: "Prioritizing labour laws (EPF, ESIC, POSH), employee records, and statutory HR filings.",
    };
  }
  if (/factory|plant|operations|ehs|safety/.test(d)) {
    return {
      roleLabel: "Operations / Plant View",
      focusSummary: "Prioritizing operational licences, DISH/PESO safety inspections, and environmental controls.",
    };
  }
  return {
    roleLabel: designation ? `${designation} View` : "Compliance Officer View",
    focusSummary: "Prioritizing statutory obligation register, assessments, regulatory changes, and audit readiness.",
  };
}

export const DashboardHeader: React.FC<DashboardHeaderProps> = ({
  data,
  onEditProfile,
  onJumpToSection,
}) => {
  const { user, company } = useAuth();
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const overdueCount = data.checklistItems.filter((i) => i.status === "Overdue").length;
  const missingEvidenceCount = data.checklistItems.filter(
    (i) => i.status !== "Not Applicable" && (!i.uploadedDocuments || i.uploadedDocuments.length === 0)
  ).length;
  const pendingUpdatesCount = data.regUpdates.length;

  const notifications = [
    ...(overdueCount > 0
      ? [
          {
            id: "overdue",
            title: `${overdueCount} Overdue Statutory Obligation${overdueCount > 1 ? "s" : ""}`,
            detail: "Immediate remediation required to mitigate statutory penalty risk.",
            tone: "rose",
            action: () => onJumpToSection("operations", "register"),
          },
        ]
      : []),
    ...(missingEvidenceCount > 0
      ? [
          {
            id: "evidence",
            title: `${missingEvidenceCount} Obligations Missing Evidence`,
            detail: "Upload supporting compliance records in the Operations Centre.",
            tone: "amber",
            action: () => onJumpToSection("operations", "evidence"),
          },
        ]
      : []),
    ...(pendingUpdatesCount > 0
      ? [
          {
            id: "reg",
            title: `${pendingUpdatesCount} Regulatory Update${pendingUpdatesCount > 1 ? "s" : ""} Available`,
            detail: "Review gazette notifications and run an impact assessment.",
            tone: "blue",
            action: () => onJumpToSection("regulatory"),
          },
        ]
      : []),
  ];

  const icp = getIcpFocusGuidance(user?.designation || "");
  const locationText =
    [company?.city, company?.state, company?.country].filter(Boolean).join(", ") || "Not specified";

  return (
    <div className="bg-gradient-to-r from-[#0C1B3A] via-[#0C2D9C] to-[#1D4ED8] text-white rounded-2xl p-5 sm:p-7 shadow-sm border border-blue-900/40 text-left">
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
        {/* Left: Branding, Welcome & Organization Details */}
        <div className="space-y-3 flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/20 text-[10px] font-bold uppercase tracking-wider text-blue-100">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-300" />
              <span>GOVENICS GRC Intelligence</span>
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-500/30 border border-blue-300/30 text-[10px] font-bold text-blue-100">
              <Sparkles className="w-3 h-3" />
              <span>{icp.roleLabel}</span>
            </span>
          </div>

          <div>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-black font-heading tracking-tight text-white">
              Welcome back, {user?.fullName || "Compliance Leader"}
            </h1>
            <p className="text-xs sm:text-sm text-blue-100/90 mt-1">{icp.focusSummary}</p>
          </div>

          {/* Registered Organization Metadata Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
            <div className="bg-white/10 backdrop-blur-xs border border-white/15 rounded-xl px-3 py-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-blue-200 flex items-center gap-1">
                <Building2 className="w-3 h-3" />
                <span>Organization</span>
              </div>
              <div className="text-xs font-bold text-white truncate mt-0.5">
                {company?.companyName || user?.companyName || "Not specified"}
              </div>
              <div className="text-[10px] text-blue-200 truncate">
                {user?.designation || "Registered User"}
              </div>
            </div>

            <div className="bg-white/10 backdrop-blur-xs border border-white/15 rounded-xl px-3 py-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-blue-200 flex items-center gap-1">
                <Briefcase className="w-3 h-3" />
                <span>Industry</span>
              </div>
              <div className="text-xs font-bold text-white truncate mt-0.5">
                {company?.industrySector || user?.industry || "Not specified"}
              </div>
              <div className="text-[10px] text-blue-200 truncate">
                {company?.subIndustry || "Primary Sector"}
              </div>
            </div>

            <div className="bg-white/10 backdrop-blur-xs border border-white/15 rounded-xl px-3 py-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-blue-200 flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                <span>Location</span>
              </div>
              <div className="text-xs font-bold text-white truncate mt-0.5">{locationText}</div>
              <div className="text-[10px] text-blue-200 truncate">
                {company?.businessRegistrationType || "Registered Entity"}
              </div>
            </div>

            <div className="bg-white/10 backdrop-blur-xs border border-white/15 rounded-xl px-3 py-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-blue-200 flex items-center gap-1">
                <Users className="w-3 h-3" />
                <span>Workforce &amp; Size</span>
              </div>
              <div className="text-xs font-bold text-white truncate mt-0.5">
                {company?.employeeCount != null
                  ? `${company.employeeCount} Employees`
                  : company?.companySize
                  ? `${company.companySize} Employees`
                  : "Not specified"}
              </div>
              <div className="text-[10px] text-blue-200 truncate">
                {company?.companySize || "Enterprise Scale"}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Notification Centre & User Profile Menu */}
        <div className="flex items-center gap-2.5 shrink-0 self-start">
          {/* Notification Centre */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((o) => !o);
                setProfileOpen(false);
              }}
              className="relative p-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white transition-colors"
              aria-label="Notification Centre"
            >
              <Bell className="w-4 h-4" />
              {notifications.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-[10px] font-black flex items-center justify-center">
                  {notifications.length}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 bg-white text-slate-900 rounded-2xl shadow-xl border border-slate-200 z-40 overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-black text-[#0C1B3A] uppercase tracking-wider">
                    Notification Centre
                  </span>
                  <span className="text-[10px] font-bold text-slate-400">Live Alerts</span>
                </div>
                <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="p-4 text-xs text-slate-500 text-center">
                      No urgent compliance alerts right now.
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          n.action();
                        }}
                        className="w-full text-left p-3.5 hover:bg-slate-50 transition-colors flex items-start gap-2.5"
                      >
                        {n.tone === "rose" ? (
                          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                        ) : (
                          <Clock className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                        )}
                        <div>
                          <div className="text-xs font-bold text-slate-900">{n.title}</div>
                          <div className="text-[11px] text-slate-500 mt-0.5">{n.detail}</div>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* User Profile Menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setProfileOpen((o) => !o);
                setNotifOpen(false);
              }}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-white transition-colors"
            >
              <User className="w-4 h-4" />
              <span className="hidden sm:inline max-w-[120px] truncate">{user?.fullName || "Profile"}</span>
              <ChevronDown className="w-3.5 h-3.5 opacity-80" />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-white text-slate-900 rounded-2xl shadow-xl border border-slate-200 z-40 py-1.5">
                <div className="px-4 py-2 border-b border-slate-100">
                  <div className="text-xs font-bold text-slate-900 truncate">{user?.fullName}</div>
                  <div className="text-[11px] text-slate-500 truncate">{user?.email}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    onEditProfile();
                  }}
                  className="w-full text-left px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-[#0C2D9C] flex items-center gap-2"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Organization Profile</span>
                </button>
                <Link
                  to="/grc/enquiries"
                  onClick={() => setProfileOpen(false)}
                  className="w-full text-left px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-[#0C2D9C] flex items-center gap-2"
                >
                  <MessageSquarePlus className="w-3.5 h-3.5" />
                  <span>Contact Compliance Expert</span>
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
