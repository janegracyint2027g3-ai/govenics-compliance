// src/pages/grc/ComplianceSchedulesPage.tsx
// Flagship Enterprise Compliance Calendar — Interactive Monthly Grid, Chronological Agenda,
// Statutory Frequency Matrix, Live Status Updates, ICS/CSV Export & Full Cross-Module Interrelation.

import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { createPortal } from "react-dom";
import { Layout } from "@/components/layout/Layout";
import { InterrelatedGrcHeader } from "@/components/grc/InterrelatedGrcHeader";
import {
  useInterrelatedCompliance,
  type InterrelatedObligation,
} from "@/hooks/useInterrelatedCompliance";
import type { WorklistStatus } from "@/data/functionComplianceCatalogue";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Search,
  RotateCcw,
  ShieldAlert,
  Wrench,
  FolderLock,
  AlertOctagon,
  GitCompare,
  BookMarked,
  Award,
  CheckCircle2,
  X,
  BellRing,
  List,
  LayoutGrid,
  Layers,
  Scale,
  ArrowUpRight,
} from "lucide-react";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const STATUS_PILL: Record<string, string> = {
  Completed: "bg-blue-50 text-[#102D78] border-blue-200",
  "In Review": "bg-indigo-50 text-indigo-800 border-indigo-200",
  "In Progress": "bg-sky-50 text-sky-800 border-sky-200",
  "To Do": "bg-slate-100 text-slate-700 border-slate-200",
  Overdue: "bg-rose-50 text-rose-700 border-rose-200",
};

const CRITICALITY_BADGE: Record<string, string> = {
  Critical: "bg-[#0C1B3A] text-white border-[#0C1B3A]",
  High: "bg-[#102D78] text-white border-[#102D78]",
  Medium: "bg-[#EAF1FF] text-[#102D78] border-blue-200",
  Low: "bg-slate-100 text-slate-700 border-slate-200",
};

function formatDateKey(y: number, m: number, d: number): string {
  return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export default function ComplianceSchedulesPage() {
  const [searchParams] = useSearchParams();
  const {
    industryMode,
    activeCategories,
    obligations,
    summary,
    updateObligationStatus,
  } = useInterrelatedCompliance();

  const [viewMode, setViewMode] = useState<"calendar" | "agenda" | "frequency">("calendar");
  const [currentMonth, setCurrentMonth] = useState<Date>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() => {
    const now = new Date();
    return formatDateKey(now.getFullYear(), now.getMonth(), now.getDate());
  });
  const [selectedObligation, setSelectedObligation] = useState<InterrelatedObligation | null>(null);

  // Filters
  const [functionFilter, setFunctionFilter] = useState<string>("all");
  const [frequencyFilter, setFrequencyFilter] = useState<string>("all");
  const [criticalityFilter, setCriticalityFilter] = useState<string>("all");
  const [isoFilter, setIsoFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  useEffect(() => {
    document.title = "Compliance Calendar | GOVENICS GRC";
  }, []);

  // Support deep-linking from other modules via ?obligation=ID
  useEffect(() => {
    const obId = searchParams.get("obligation");
    if (obId && obligations.length > 0) {
      const found = obligations.find((o) => o.id === obId);
      if (found) {
        setSelectedObligation(found);
        if (found.dueDate) {
          setSelectedDateKey(found.dueDate);
          const dt = new Date(`${found.dueDate}T00:00:00`);
          if (!Number.isNaN(dt.getTime())) {
            setCurrentMonth(new Date(dt.getFullYear(), dt.getMonth(), 1));
          }
        }
      }
    }
  }, [searchParams, obligations]);

  const frequencyOptions = useMemo(
    () => Array.from(new Set(obligations.map((o) => o.frequency))).sort(),
    [obligations]
  );
  const isoOptions = useMemo(
    () => Array.from(new Set(obligations.map((o) => o.isoStandard))).sort(),
    [obligations]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return obligations.filter((o) => {
      if (functionFilter !== "all" && o.functionKey !== functionFilter) return false;
      if (frequencyFilter !== "all" && o.frequency !== frequencyFilter) return false;
      if (criticalityFilter !== "all" && o.criticality !== criticalityFilter) return false;
      if (isoFilter !== "all" && o.isoStandard !== isoFilter) return false;
      if (statusFilter === "Overdue" && !o.overdue) return false;
      if (statusFilter !== "all" && statusFilter !== "Overdue" && o.status !== statusFilter) return false;
      if (q) {
        const hay = `${o.id} ${o.complianceName} ${o.actAndRule} ${o.authority} ${o.isoStandard} ${o.owner} ${o.functionName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [obligations, functionFilter, frequencyFilter, criticalityFilter, isoFilter, statusFilter, searchQuery]);

  // Group filtered obligations by YYYY-MM-DD for the Monthly Calendar Grid
  const byDateMap = useMemo(() => {
    const map = new Map<string, InterrelatedObligation[]>();
    filtered.forEach((o) => {
      const list = map.get(o.dueDate) || [];
      list.push(o);
      map.set(o.dueDate, list);
    });
    return map;
  }, [filtered]);

  // Build 42-day Monday-start calendar matrix for currentMonth
  const calendarDays = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const startWeekday = (firstDay.getDay() + 6) % 7; // Mon = 0, Sun = 6
    const startDate = new Date(year, month, 1 - startWeekday);

    const cells: Array<{ dateKey: string; day: number; inMonth: boolean; isToday: boolean }> = [];
    const todayKey = formatDateKey(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());

    for (let i = 0; i < 42; i++) {
      const d = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + i);
      const key = formatDateKey(d.getFullYear(), d.getMonth(), d.getDate());
      cells.push({
        dateKey: key,
        day: d.getDate(),
        inMonth: d.getMonth() === month,
        isToday: key === todayKey,
      });
    }
    return cells;
  }, [currentMonth]);

  const selectedDayItems = useMemo(() => {
    return byDateMap.get(selectedDateKey) || [];
  }, [byDateMap, selectedDateKey]);

  const agendaBuckets = useMemo(() => {
    const sorted = [...filtered].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    return {
      overdue: sorted.filter((o) => o.overdue),
      due30: sorted.filter((o) => !o.overdue && o.status !== "Completed" && o.daysUntilDue <= 30),
      upcoming: sorted.filter((o) => !o.overdue && o.status !== "Completed" && o.daysUntilDue > 30),
      completed: sorted.filter((o) => o.status === "Completed"),
    };
  }, [filtered]);

  const hasFilters =
    functionFilter !== "all" ||
    frequencyFilter !== "all" ||
    criticalityFilter !== "all" ||
    isoFilter !== "all" ||
    statusFilter !== "all" ||
    searchQuery.trim() !== "";

  const resetFilters = () => {
    setFunctionFilter("all");
    setFrequencyFilter("all");
    setCriticalityFilter("all");
    setIsoFilter("all");
    setStatusFilter("all");
    setSearchQuery("");
  };

  // Export .ics calendar file for Outlook / Google Calendar
  const handleExportIcs = () => {
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//GOVENICS GRC//Compliance Calendar//EN",
    ];
    filtered.forEach((o) => {
      const dt = o.dueDate.replace(/-/g, "");
      lines.push(
        "BEGIN:VEVENT",
        `UID:${o.id}@govenics.com`,
        `DTSTART;VALUE=DATE:${dt}`,
        `DTEND;VALUE=DATE:${dt}`,
        `SUMMARY:[${o.criticality}] ${o.complianceName} (${o.id})`,
        `DESCRIPTION:Act: ${o.actAndRule} | ISO: ${o.isoStandard} | Frequency: ${o.frequency} | Owner: ${o.owner}`,
        "END:VEVENT"
      );
    });
    lines.push("END:VCALENDAR");
    const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `govenics-compliance-calendar-${new Date().toISOString().slice(0, 10)}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const monthLabel = currentMonth.toLocaleString("en-IN", { month: "long", year: "numeric" });

  return (
    <Layout>
      <div className="space-y-6 text-left">
        <InterrelatedGrcHeader
          group="monitoring"
          title="Enterprise Compliance Calendar"
          subtitle="Interactive statutory filing calendar synchronized with Master Compliance, Risk Register, CAPA, Penalty Monitor, and Certifications Vault."
          badgeText={industryMode === "healthcare" ? "Healthcare Statutory Schedule" : "Manufacturing Statutory Schedule"}
          summary={summary}
          actions={
            <>
              <button
                type="button"
                onClick={handleExportIcs}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-[#0C1B3A] hover:bg-blue-50 text-xs font-extrabold shadow-xs transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-[#2457D6]" />
                <span>Export .ICS Calendar</span>
              </button>
            </>
          }
        />

        {/* Reminder Cadence & View Switcher Bar */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs space-y-3.5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200/80 text-xs self-start">
              {[
                { id: "calendar" as const, label: "Monthly Calendar", icon: LayoutGrid },
                { id: "agenda" as const, label: "Statutory Agenda", icon: List },
                { id: "frequency" as const, label: "Frequency Matrix", icon: Layers },
              ].map((v) => {
                const Icon = v.icon;
                const active = viewMode === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setViewMode(v.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-extrabold transition-all ${
                      active
                        ? "bg-gradient-to-r from-[#0C1B3A] via-[#102D78] to-[#2457D6] text-white shadow-xs"
                        : "text-slate-600 hover:bg-white hover:text-[#102D78]"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{v.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EAF1FF] text-[#102D78] font-bold">
                <BellRing className="w-3.5 h-3.5 text-[#2457D6]" />
                Escalation Cadence: T-30 · T-7 · T-1 Days
              </span>
              {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#0C1B3A] text-white font-bold hover:bg-[#2457D6] transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset Filters</span>
                </button>
              )}
            </div>
          </div>

          {/* Horizontal Function Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
            <button
              type="button"
              onClick={() => setFunctionFilter("all")}
              className={`shrink-0 px-3 py-1.5 rounded-xl text-[11px] font-extrabold border transition-all ${
                functionFilter === "all"
                  ? "bg-[#102D78] text-white border-[#102D78]"
                  : "bg-slate-50 text-slate-700 border-slate-200 hover:border-[#2457D6]"
              }`}
            >
              All Functions ({obligations.length})
            </button>
            {activeCategories.map((fn) => {
              const cnt = obligations.filter((o) => o.functionKey === fn.key).length;
              if (cnt === 0) return null;
              const active = functionFilter === fn.key;
              return (
                <button
                  key={fn.key}
                  type="button"
                  onClick={() => setFunctionFilter(active ? "all" : fn.key)}
                  className={`shrink-0 px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-all ${
                    active
                      ? "bg-[#2457D6] text-white border-[#2457D6]"
                      : "bg-white text-slate-700 border-slate-200 hover:border-[#2457D6] hover:text-[#102D78]"
                  }`}
                >
                  {fn.shortName} ({cnt})
                </button>
              );
            })}
          </div>

          {/* 5-Column Compact Filter Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 text-xs pt-2 border-t border-slate-100">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search obligation, Act, ISO..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:outline-none focus:border-[#2457D6]"
              />
            </div>

            <select
              value={frequencyFilter}
              onChange={(e) => setFrequencyFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 font-semibold text-slate-700 focus:outline-none focus:border-[#2457D6]"
            >
              <option value="all">Frequency: All Cycles</option>
              {frequencyOptions.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>

            <select
              value={criticalityFilter}
              onChange={(e) => setCriticalityFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 font-semibold text-slate-700 focus:outline-none focus:border-[#2457D6]"
            >
              <option value="all">Criticality: All</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>

            <select
              value={isoFilter}
              onChange={(e) => setIsoFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 font-semibold text-slate-700 focus:outline-none focus:border-[#2457D6]"
            >
              <option value="all">ISO: All Standards</option>
              {isoOptions.map((iso) => (
                <option key={iso} value={iso}>{iso}</option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 font-semibold text-slate-700 focus:outline-none focus:border-[#2457D6]"
            >
              <option value="all">Status: All</option>
              <option value="Overdue">Overdue Only</option>
              <option value="To Do">To Do</option>
              <option value="In Progress">In Progress</option>
              <option value="In Review">In Review</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════════
            VIEW 1: INTERACTIVE MONTHLY CALENDAR GRID + SELECTED DAY PANEL
           ══════════════════════════════════════════════════════════════════ */}
        {viewMode === "calendar" && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            {/* Monthly Calendar Grid */}
            <div className="xl:col-span-8 bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
              {/* Calendar Toolbar */}
              <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <CalendarIcon className="w-4 h-4 text-[#2457D6]" />
                  <h2 className="text-base font-black text-[#0C1B3A]">{monthLabel}</h2>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))
                    }
                    className="p-1.5 rounded-lg border border-slate-200 bg-white hover:border-[#2457D6] text-slate-700"
                    aria-label="Previous Month"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const now = new Date();
                      setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1));
                      setSelectedDateKey(formatDateKey(now.getFullYear(), now.getMonth(), now.getDate()));
                    }}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:border-[#2457D6] text-xs font-bold text-[#102D78]"
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))
                    }
                    className="p-1.5 rounded-lg border border-slate-200 bg-white hover:border-[#2457D6] text-slate-700"
                    aria-label="Next Month"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Weekday Headers */}
              <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                {WEEKDAYS.map((w) => (
                  <div key={w} className="py-2 text-center">
                    {w}
                  </div>
                ))}
              </div>

              {/* Date Cells */}
              <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
                {calendarDays.map((cell) => {
                  const dayItems = byDateMap.get(cell.dateKey) || [];
                  const isSelected = cell.dateKey === selectedDateKey;
                  return (
                    <div
                      key={cell.dateKey}
                      onClick={() => setSelectedDateKey(cell.dateKey)}
                      className={`min-h-[96px] p-1.5 cursor-pointer transition-colors ${
                        !cell.inMonth
                          ? "bg-slate-50/70 text-slate-400"
                          : isSelected
                            ? "bg-[#EAF1FF]/60 ring-2 ring-inset ring-[#2457D6]"
                            : "bg-white hover:bg-blue-50/30"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-extrabold tabular-nums ${
                            cell.isToday
                              ? "bg-[#2457D6] text-white"
                              : isSelected
                                ? "bg-[#0C1B3A] text-white"
                                : "text-slate-700"
                          }`}
                        >
                          {cell.day}
                        </span>
                        {dayItems.length > 0 && (
                          <span className="text-[9px] font-extrabold px-1.5 py-0.2 rounded-full bg-slate-100 text-[#102D78] tabular-nums">
                            {dayItems.length}
                          </span>
                        )}
                      </div>

                      <div className="space-y-1">
                        {dayItems.slice(0, 2).map((item) => {
                          const pillKey = item.overdue ? "Overdue" : item.status;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedDateKey(cell.dateKey);
                                setSelectedObligation(item);
                              }}
                              className={`w-full text-left px-1.5 py-0.5 rounded-md border text-[9px] font-bold truncate transition-transform hover:scale-[1.02] ${
                                STATUS_PILL[pillKey] || STATUS_PILL["To Do"]
                              }`}
                              title={`${item.complianceName} (${item.criticality} · ${item.isoStandard})`}
                            >
                              {item.complianceName}
                            </button>
                          );
                        })}
                        {dayItems.length > 2 && (
                          <div className="text-[9px] font-extrabold text-[#2457D6] px-1">
                            +{dayItems.length - 2} more
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Legend Footer */}
              <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50/60 flex flex-wrap items-center gap-3 text-[10px] font-bold text-slate-600">
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Overdue</span>
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-sky-500" /> In Progress</span>
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-indigo-500" /> In Review</span>
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-[#102D78]" /> Completed</span>
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-slate-400" /> To Do</span>
              </div>
            </div>

            {/* Right Panel: Selected Date Filings + Next Urgent Deadlines */}
            <div className="xl:col-span-4 space-y-4">
              <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <div>
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#2457D6]">
                      Selected Date Schedule
                    </div>
                    <h3 className="text-sm font-black text-[#0C1B3A]">{selectedDateKey}</h3>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#EAF1FF] text-[#102D78] text-[11px] font-extrabold tabular-nums">
                    {selectedDayItems.length} Due
                  </span>
                </div>

                {selectedDayItems.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-500">
                    No statutory filings scheduled on this date. Click any highlighted date on the calendar to inspect its obligations.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {selectedDayItems.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => setSelectedObligation(item)}
                        className="p-3 rounded-xl border border-slate-200 hover:border-[#2457D6] hover:bg-blue-50/30 cursor-pointer transition-all space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[10px] font-extrabold text-[#2457D6]">{item.statutoryCode}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full border text-[9px] font-extrabold ${
                              CRITICALITY_BADGE[item.criticality]
                            }`}
                          >
                            {item.criticality}
                          </span>
                        </div>
                        <div className="text-xs font-extrabold text-[#0C1B3A]">{item.complianceName}</div>
                        <div className="text-[11px] text-slate-500 line-clamp-1">{item.actAndRule}</div>
                        <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[10px]">
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold">
                            {item.frequency}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-[#EAF1FF] text-[#102D78] font-bold">
                            {item.isoStandard}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded border font-bold ${
                              STATUS_PILL[item.overdue ? "Overdue" : item.status]
                            }`}
                          >
                            {item.overdue ? "Overdue" : item.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Priority Overdue & Next 30 Days Watchlist */}
              <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black uppercase tracking-wider text-[#0C1B3A]">
                    Immediate Escalation Watchlist
                  </h3>
                  <span className="text-[10px] font-extrabold text-rose-600">
                    {agendaBuckets.overdue.length} Overdue
                  </span>
                </div>
                <div className="space-y-2 max-h-[290px] overflow-y-auto pr-1">
                  {[...agendaBuckets.overdue, ...agendaBuckets.due30].slice(0, 7).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedObligation(item);
                        setSelectedDateKey(item.dueDate);
                      }}
                      className="w-full text-left p-2.5 rounded-xl border border-slate-200 hover:border-[#2457D6] hover:bg-blue-50/30 transition-all flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-[#0C1B3A] truncate">{item.complianceName}</div>
                        <div className="text-[10px] text-slate-500 truncate">
                          {item.functionShortName} · {item.isoStandard} · {item.owner}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 px-2 py-0.5 rounded-lg text-[10px] font-extrabold tabular-nums ${
                          item.overdue ? "bg-rose-50 text-rose-700" : "bg-[#EAF1FF] text-[#102D78]"
                        }`}
                      >
                        {item.overdue ? `${Math.abs(item.daysUntilDue)}d late` : `T-${item.daysUntilDue}d`}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════
            VIEW 2: CHRONOLOGICAL STATUTORY AGENDA
           ══════════════════════════════════════════════════════════════════ */}
        {viewMode === "agenda" && (
          <div className="space-y-4">
            {[
              { title: "Overdue Statutory Escalations", items: agendaBuckets.overdue, accent: "text-rose-700 bg-rose-50 border-rose-200" },
              { title: "Due Within Next 30 Days", items: agendaBuckets.due30, accent: "text-[#102D78] bg-[#EAF1FF] border-blue-200" },
              { title: "Upcoming Scheduled Filings", items: agendaBuckets.upcoming, accent: "text-slate-700 bg-slate-100 border-slate-200" },
              { title: "Verified & Completed Filings", items: agendaBuckets.completed, accent: "text-[#2457D6] bg-blue-50 border-blue-200" },
            ].map((group) => (
              <div key={group.title} className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
                <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
                  <h3 className="text-sm font-black text-[#0C1B3A]">{group.title}</h3>
                  <span className={`px-2.5 py-0.5 rounded-full border text-[11px] font-extrabold tabular-nums ${group.accent}`}>
                    {group.items.length}
                  </span>
                </div>
                {group.items.length === 0 ? (
                  <div className="p-6 text-xs text-slate-500 text-center">No obligations in this schedule bucket.</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-extrabold uppercase text-slate-500">
                          <th className="py-2.5 px-4">Due Date</th>
                          <th className="py-2.5 px-3">Obligation &amp; Act</th>
                          <th className="py-2.5 px-3">Frequency</th>
                          <th className="py-2.5 px-3">Criticality</th>
                          <th className="py-2.5 px-3">ISO Standard</th>
                          <th className="py-2.5 px-3">Owner</th>
                          <th className="py-2.5 px-3">Status</th>
                          <th className="py-2.5 px-4 text-right">Interrelated</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {group.items.map((o) => (
                          <tr
                            key={o.id}
                            onClick={() => setSelectedObligation(o)}
                            className="hover:bg-blue-50/40 cursor-pointer"
                          >
                            <td className="py-3 px-4 font-mono font-extrabold text-[#0C1B3A] whitespace-nowrap">
                              {o.dueDate}
                            </td>
                            <td className="py-3 px-3">
                              <div className="font-extrabold text-[#0C1B3A]">{o.complianceName}</div>
                              <div className="text-[10px] text-slate-500 line-clamp-1">{o.actAndRule}</div>
                            </td>
                            <td className="py-3 px-3 whitespace-nowrap font-bold text-[#102D78]">{o.frequency}</td>
                            <td className="py-3 px-3 whitespace-nowrap">
                              <span className={`px-2 py-0.5 rounded-full border text-[10px] font-extrabold ${CRITICALITY_BADGE[o.criticality]}`}>
                                {o.criticality}
                              </span>
                            </td>
                            <td className="py-3 px-3 whitespace-nowrap">
                              <span className="px-2 py-0.5 rounded bg-[#EAF1FF] text-[#102D78] text-[10px] font-extrabold">
                                {o.isoStandard}
                              </span>
                            </td>
                            <td className="py-3 px-3 whitespace-nowrap text-slate-700 font-semibold">{o.owner}</td>
                            <td className="py-3 px-3 whitespace-nowrap">
                              <span className={`px-2 py-0.5 rounded-full border text-[10px] font-extrabold ${STATUS_PILL[o.overdue ? "Overdue" : o.status]}`}>
                                {o.overdue ? "Overdue" : o.status}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedObligation(o);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EAF1FF] text-[#102D78] hover:bg-[#2457D6] hover:text-white text-[10px] font-extrabold"
                              >
                                Inspect <ArrowUpRight className="w-3 h-3" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════
            VIEW 3: STATUTORY FREQUENCY MATRIX
           ══════════════════════════════════════════════════════════════════ */}
        {viewMode === "frequency" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {frequencyOptions.map((freq) => {
              const items = filtered.filter((o) => o.frequency === freq);
              if (items.length === 0) return null;
              return (
                <div key={freq} className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#2457D6]" />
                      <h3 className="text-sm font-black text-[#0C1B3A]">{freq} Filings</h3>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#EAF1FF] text-[#102D78] text-[11px] font-extrabold">
                      {items.length}
                    </span>
                  </div>
                  <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                    {items.map((o) => (
                      <div
                        key={o.id}
                        onClick={() => setSelectedObligation(o)}
                        className="p-2.5 rounded-xl border border-slate-200 hover:border-[#2457D6] hover:bg-blue-50/30 cursor-pointer flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-[#0C1B3A] truncate">{o.complianceName}</div>
                          <div className="text-[10px] text-slate-500 truncate">
                            {o.dueRule} · {o.isoStandard}
                          </div>
                        </div>
                        <span className={`shrink-0 px-2 py-0.5 rounded-full border text-[10px] font-extrabold ${STATUS_PILL[o.overdue ? "Overdue" : o.status]}`}>
                          {o.dueDate}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ══════════════════════════════════════════════════════════════════
          INTERRELATED OBLIGATION ACTION DRAWER / MODAL
         ══════════════════════════════════════════════════════════════════ */}
      {selectedObligation &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] bg-[#0C1B3A]/60 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setSelectedObligation(null)}
          >
            <div
              className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="bg-gradient-to-r from-[#0C1B3A] via-[#102D78] to-[#2457D6] text-white px-6 py-4 flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-[10px] font-extrabold uppercase tracking-wider">
                    <span className="px-2 py-0.5 rounded bg-white/20 font-mono">{selectedObligation.id}</span>
                    <span className="px-2 py-0.5 rounded bg-white/15">{selectedObligation.frequency}</span>
                    <span className="px-2 py-0.5 rounded bg-white/15">Criticality: {selectedObligation.criticality}</span>
                    <span className="px-2 py-0.5 rounded bg-white/15">{selectedObligation.isoStandard}</span>
                  </div>
                  <h3 className="text-lg font-black leading-snug">{selectedObligation.complianceName}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedObligation(null)}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-5 text-xs">
                {/* Live Workflow Status Control (Syncs across Calendar, Dashboard, Risk, CAPA & Vault) */}
                <div className="p-4 rounded-xl bg-[#F8FAFD] border border-blue-200/80 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#102D78]">
                      Update Compliance Execution Status
                    </span>
                    <span className="text-[11px] font-bold text-slate-500">
                      Due: <strong className="text-[#0C1B3A]">{selectedObligation.dueDate}</strong>
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(["To Do", "In Progress", "In Review", "Completed"] as WorklistStatus[]).map((st) => {
                      const active = selectedObligation.status === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => {
                            updateObligationStatus(selectedObligation.id, st);
                            setSelectedObligation({ ...selectedObligation, status: st, overdue: st !== "Completed" && selectedObligation.daysUntilDue < 0 });
                          }}
                          className={`px-3 py-2 rounded-xl text-xs font-extrabold border transition-all ${
                            active
                              ? "bg-[#102D78] text-white border-[#102D78] shadow-xs"
                              : "bg-white text-slate-700 border-slate-200 hover:border-[#2457D6]"
                          }`}
                        >
                          {active && <CheckCircle2 className="w-3.5 h-3.5 inline mr-1" />}
                          {st}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Statutory Reference Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                    <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase text-slate-400">
                      <Scale className="w-3.5 h-3.5 text-[#2457D6]" /> Governing Act &amp; Section
                    </div>
                    <div className="font-extrabold text-[#0C1B3A]">{selectedObligation.actAndRule}</div>
                    <div className="text-[11px] text-slate-600">{selectedObligation.sectionRef} · {selectedObligation.authority}</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                    <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase text-slate-400">
                      <Award className="w-3.5 h-3.5 text-[#2457D6]" /> ISO Mapping &amp; Owner
                    </div>
                    <div className="font-extrabold text-[#0C1B3A]">
                      {selectedObligation.isoStandard} ({selectedObligation.isoClause})
                    </div>
                    <div className="text-[11px] text-slate-600">
                      Owner: {selectedObligation.owner} · Dept: {selectedObligation.department}
                    </div>
                  </div>
                </div>

                {/* Evidence & Penalty */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-blue-50/50 border border-blue-200/70 space-y-1">
                    <div className="text-[10px] font-extrabold uppercase text-[#102D78]">
                      Required Evidence ({selectedObligation.evidenceStatus})
                    </div>
                    <p className="text-slate-700 leading-relaxed">{selectedObligation.evidenceRequirement}</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-rose-50/50 border border-rose-200/70 space-y-1">
                    <div className="text-[10px] font-extrabold uppercase text-rose-800">
                      Statutory Penalty Exposure
                    </div>
                    <p className="text-slate-700 leading-relaxed">{selectedObligation.penaltyForDelay}</p>
                  </div>
                </div>

                {/* Cross-Module Interrelation Links */}
                <div className="space-y-2">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#102D78]">
                    Interrelated Compliance Modules (Direct Drill-Down)
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <Link
                      to={`/grc/risk-register?obligation=${selectedObligation.id}`}
                      className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 hover:border-[#2457D6] hover:bg-blue-50/40 font-bold text-[#0C1B3A]"
                    >
                      <ShieldAlert className="w-4 h-4 text-[#2457D6]" />
                      <span>Risk Register (Score {selectedObligation.riskScore})</span>
                    </Link>
                    <Link
                      to={`/grc/gap-analysis?obligation=${selectedObligation.id}`}
                      className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 hover:border-[#2457D6] hover:bg-blue-50/40 font-bold text-[#0C1B3A]"
                    >
                      <GitCompare className="w-4 h-4 text-[#2457D6]" />
                      <span>Gap Analysis</span>
                    </Link>
                    <Link
                      to={`/grc/remediation?obligation=${selectedObligation.id}`}
                      className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 hover:border-[#2457D6] hover:bg-blue-50/40 font-bold text-[#0C1B3A]"
                    >
                      <Wrench className="w-4 h-4 text-[#2457D6]" />
                      <span>CAPA ({selectedObligation.capaStatus})</span>
                    </Link>
                    <Link
                      to={`/grc/evidence?obligation=${selectedObligation.id}`}
                      className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 hover:border-[#2457D6] hover:bg-blue-50/40 font-bold text-[#0C1B3A]"
                    >
                      <FolderLock className="w-4 h-4 text-[#2457D6]" />
                      <span>Certifications Vault</span>
                    </Link>
                    <Link
                      to={`/grc/penalties?obligation=${selectedObligation.id}`}
                      className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 hover:border-[#2457D6] hover:bg-blue-50/40 font-bold text-[#0C1B3A]"
                    >
                      <AlertOctagon className="w-4 h-4 text-[#2457D6]" />
                      <span>Penalty Monitor</span>
                    </Link>
                    <Link
                      to="/grc/master-compliance"
                      className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 hover:border-[#2457D6] hover:bg-blue-50/40 font-bold text-[#0C1B3A]"
                    >
                      <BookMarked className="w-4 h-4 text-[#2457D6]" />
                      <span>Master Compliance</span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </Layout>
  );
}
