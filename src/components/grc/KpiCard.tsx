// src/components/grc/KpiCard.tsx
import React from "react";
import type { LucideIcon } from "lucide-react";

interface KpiCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  color?: "blue" | "green" | "red" | "orange" | "yellow" | "purple" | "gray";
  trend?: { direction: "up" | "down" | "neutral"; label: string };
  onClick?: () => void;
}

const colorMap = {
  blue: {
    bar: "from-[#0C2D9C] to-[#2563EB]",
    icon: "bg-blue-50 text-[#0C2D9C] ring-1 ring-blue-200/80",
    value: "text-[#0C1B3A]",
  },
  green: {
    bar: "from-emerald-600 to-teal-500",
    icon: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80",
    value: "text-emerald-700",
  },
  red: {
    bar: "from-rose-600 to-red-500",
    icon: "bg-rose-50 text-rose-700 ring-1 ring-rose-200/80",
    value: "text-rose-700",
  },
  orange: {
    bar: "from-amber-600 to-orange-500",
    icon: "bg-amber-50 text-amber-700 ring-1 ring-amber-200/80",
    value: "text-amber-700",
  },
  yellow: {
    bar: "from-yellow-500 to-amber-500",
    icon: "bg-yellow-50 text-yellow-700 ring-1 ring-yellow-200/80",
    value: "text-yellow-700",
  },
  purple: {
    bar: "from-indigo-600 to-blue-600",
    icon: "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200/80",
    value: "text-indigo-700",
  },
  gray: {
    bar: "from-slate-500 to-slate-400",
    icon: "bg-slate-100 text-slate-700 ring-1 ring-slate-200/80",
    value: "text-slate-800",
  },
};

export const KpiCard: React.FC<KpiCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  color = "blue",
  trend,
  onClick,
}) => {
  const c = colorMap[color];
  return (
    <div
      className={`relative overflow-hidden bg-white border border-slate-200/80 rounded-2xl p-5 flex flex-col gap-3 transition-all duration-200 ${
        onClick
          ? "cursor-pointer hover:-translate-y-0.5 hover:border-blue-300/80 hover:shadow-lg"
          : ""
      }`}
      onClick={onClick}
    >
      <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${c.bar}`} />
      <div className="flex items-start justify-between gap-3 pt-0.5">
        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider leading-snug">
          {title}
        </span>
        <div className={`${c.icon} w-9 h-9 rounded-xl flex items-center justify-center shrink-0`}>
          <Icon size={17} />
        </div>
      </div>
      <div className={`text-3xl font-extrabold tracking-tight tabular-nums font-heading ${c.value}`}>
        {value}
      </div>
      {subtitle && <div className="text-xs text-slate-500 leading-relaxed">{subtitle}</div>}
      {trend && (
        <div
          className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-full w-fit ${
            trend.direction === "up"
              ? "bg-emerald-50 text-emerald-700"
              : trend.direction === "down"
              ? "bg-rose-50 text-rose-700"
              : "bg-slate-100 text-slate-600"
          }`}
        >
          <span>{trend.direction === "up" ? "↑" : trend.direction === "down" ? "↓" : "→"}</span>
          <span>{trend.label}</span>
        </div>
      )}
    </div>
  );
};
