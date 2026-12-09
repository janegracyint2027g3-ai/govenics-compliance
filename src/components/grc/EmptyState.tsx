// src/components/grc/EmptyState.tsx
import React from "react";
import type { LucideIcon } from "lucide-react";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: { label: string; onClick: () => void };
}

export const EmptyState: React.FC<EmptyStateProps> = ({ icon: Icon, title, description, action }) => (
  <div className="bg-white border border-slate-200/80 rounded-2xl flex flex-col items-center justify-center py-16 px-6 text-center shadow-xs">
    <div className="relative mb-5">
      <div className="w-16 h-16 bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 rounded-2xl flex items-center justify-center shadow-xs">
        <Icon size={28} className="text-[#0C2D9C]" />
      </div>
      <div className="absolute -inset-2 rounded-3xl border border-blue-200/40 pointer-events-none" />
    </div>
    <h3 className="text-lg font-extrabold text-[#0C1B3A] mb-1.5 font-heading">{title}</h3>
    <p className="text-slate-500 text-sm max-w-md mb-6 leading-relaxed">{description}</p>
    {action && (
      <button
        onClick={action.onClick}
        className="px-5 py-2.5 bg-gradient-to-r from-[#0C2D9C] to-[#2563EB] text-white text-xs font-bold rounded-xl hover:shadow-lg hover:shadow-blue-600/20 transition-all"
      >
        {action.label}
      </button>
    )}
  </div>
);
