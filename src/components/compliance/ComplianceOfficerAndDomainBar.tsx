// src/components/compliance/ComplianceOfficerAndDomainBar.tsx
import React from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Landmark,
  Users,
  Factory,
  Leaf,
  Receipt,
  Building2,
  ShieldCheck,
  Award,
  Globe,
  BadgeCheck,
} from "lucide-react";

export const OFFICER_AND_DOMAIN_TABS = [
  { to: "/grc/fco", label: "Finance", icon: Landmark, kind: "officer" },
  { to: "/grc/domain/labour", label: "Labour", icon: Users, kind: "domain" },
  { to: "/grc/domain/factory", label: "Factory & Industrial", icon: Factory, kind: "domain" },
  { to: "/grc/domain/environmental", label: "Environmental & EHS", icon: Leaf, kind: "domain" },
  { to: "/grc/domain/tax", label: "Tax & GST", icon: Receipt, kind: "domain" },
  { to: "/grc/domain/corporate", label: "Corporate & MCA", icon: Building2, kind: "domain" },
  { to: "/grc/domain/cyber", label: "Cyber & Data Privacy", icon: ShieldCheck, kind: "domain" },
  { to: "/grc/domain/licensing", label: "Licensing & Regulatory", icon: Award, kind: "domain" },
  { to: "/grc/domain/trade", label: "Trade & Supply Chain", icon: Globe, kind: "domain" },
  { to: "/grc/domain/quality", label: "Quality & IP", icon: BadgeCheck, kind: "domain" },
];

export const ComplianceOfficerAndDomainBar: React.FC = () => {
  const location = useLocation();

  return (
    <div className="bg-white/95 backdrop-blur border-b border-slate-200/80 px-4 sm:px-6 py-2 overflow-x-auto scrollbar-hide">
      <div className="max-w-[1460px] mx-auto flex items-center gap-1.5 min-w-max">
        {OFFICER_AND_DOMAIN_TABS.map((tab, idx) => {
          const Icon = tab.icon;
          const active = location.pathname === tab.to;
          const showDivider = idx === 1;
          return (
            <React.Fragment key={tab.to}>
              {showDivider && <span className="h-5 w-px bg-slate-200 mx-1 shrink-0" />}
              <Link
                to={tab.to}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap ${
                  active
                    ? "bg-gradient-to-r from-[#0C1B3A] via-[#0C2D9C] to-[#2563EB] text-white shadow-xs"
                    : tab.kind === "officer"
                    ? "bg-blue-50/70 text-[#0C2D9C] border border-blue-200/70 hover:bg-blue-100/70"
                    : "text-slate-600 hover:text-[#0C2D9C] hover:bg-slate-100/80"
                }`}
              >
                <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? "text-blue-200" : "text-[#2563EB]"}`} />
                <span>{tab.label}</span>
              </Link>
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
