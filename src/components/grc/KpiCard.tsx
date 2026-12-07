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
  blue: { bg: "bg-blue-50", icon: "bg-blue-100 text-blue-700", value: "text-blue-700", border: "border-blue-200" },
  green: { bg: "bg-emerald-50", icon: "bg-emerald-100 text-emerald-700", value: "text-emerald-700", border: "border-emerald-200" },
  red: { bg: "bg-red-50", icon: "bg-red-100 text-red-700", value: "text-red-700", border: "border-red-200" },
  orange: { bg: "bg-orange-50", icon: "bg-orange-100 text-orange-700", value: "text-orange-700", border: "border-orange-200" },
  yellow: { bg: "bg-yellow-50", icon: "bg-yellow-100 text-yellow-700", value: "text-yellow-700", border: "border-yellow-200" },
  purple: { bg: "bg-purple-50", icon: "bg-purple-100 text-purple-700", value: "text-purple-700", border: "border-purple-200" },
  gray: { bg: "bg-gray-50", icon: "bg-gray-100 text-gray-700", value: "text-gray-700", border: "border-gray-200" },
};

export const KpiCard: React.FC<KpiCardProps> = ({ title, value, subtitle, icon: Icon, color = "blue", trend, onClick }) => {
  const c = colorMap[color];
  return (
    <div
      className={`${c.bg} border ${c.border} rounded-xl p-5 flex flex-col gap-3 shadow-sm transition-all duration-200 ${onClick ? "cursor-pointer hover:shadow-md hover:-translate-y-0.5" : ""}`}
      onClick={onClick}
    >
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-gray-500 uppercase tracking-wider">{title}</span>
        <div className={`${c.icon} w-9 h-9 rounded-lg flex items-center justify-center`}>
          <Icon size={18} />
        </div>
      </div>
      <div className={`text-3xl font-bold ${c.value}`}>{value}</div>
      {subtitle && <div className="text-xs text-gray-500">{subtitle}</div>}
      {trend && (
        <div className={`text-xs font-medium flex items-center gap-1 ${trend.direction === "up" ? "text-green-600" : trend.direction === "down" ? "text-red-600" : "text-gray-500"}`}>
          <span>{trend.direction === "up" ? "↑" : trend.direction === "down" ? "↓" : "→"}</span>
          <span>{trend.label}</span>
        </div>
      )}
    </div>
  );
};

