// src/components/dashboard/PeriodicityOverviewSection.tsx
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarClock, ArrowRight } from "lucide-react";

interface PeriodicityCard {
  periodicity: string;
  ruleCount: number;
  total: number;
  completed: number;
  upcoming: number;
  overdue: number;
  completionPct: number;
}

export const PeriodicityOverviewSection: React.FC = () => {
  const [cards, setCards] = useState<PeriodicityCard[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/compliance/periodicity", { credentials: "include" })
      .then((r) => r.json())
      .then((json) => {
        if (active && json?.success && json.analytics?.cards) {
          setCards(json.analytics.cards);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 text-[#0C2D9C] flex items-center justify-center">
            <CalendarClock className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-[#0C1B3A]">Periodicity Overview</h3>
            <p className="text-[11px] text-slate-500">
              Click any statutory frequency to filter your Compliance Register by periodicity
            </p>
          </div>
        </div>
        <Link
          to="/grc/periodicity"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0C2D9C] hover:underline self-start sm:self-auto"
        >
          <span>Open Periodicity Hub</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {loading ? (
        <div className="text-xs text-slate-400 py-4">Loading periodicity summary...</div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {cards.map((c) => (
            <Link
              key={c.periodicity}
              to={`/grc/periodicity/register?periodicity=${encodeURIComponent(c.periodicity)}`}
              className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50 hover:bg-white hover:border-blue-300 transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#0C1B3A]">{c.periodicity}</span>
                <span className="text-[10px] font-bold text-[#0C2D9C] bg-blue-50 px-1.5 py-0.5 rounded-full tabular-nums">
                  {c.completionPct}%
                </span>
              </div>
              <div className="text-lg font-black text-[#0C1B3A] mt-1.5 tabular-nums">{c.total}</div>
              <div className="flex items-center gap-2 text-[10px] mt-1 tabular-nums">
                <span className="text-emerald-700 font-semibold">{c.completed} done</span>
                <span className="text-blue-700 font-semibold">{c.upcoming} due</span>
                {c.overdue > 0 && <span className="text-rose-700 font-bold">{c.overdue} overdue</span>}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};
