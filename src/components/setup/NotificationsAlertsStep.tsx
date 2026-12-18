// src/components/setup/NotificationsAlertsStep.tsx
// Module 6: Notifications, Communication & Alerts — Channels, Reminder Cadence & L1-L3 Escalations.

import type { NotificationRulesData } from "@/hooks/useOrganizationSetup";
import { BellRing, Mail, Webhook, ShieldAlert } from "lucide-react";

interface Props {
  data: NotificationRulesData;
  onChange: (next: NotificationRulesData) => void;
}

const REMINDER_PRESETS = [60, 30, 15, 7, 3, 1];

export function NotificationsAlertsStep({ data, onChange }: Props) {
  const toggleDay = (d: number) => {
    const exists = data.reminderDays.includes(d);
    const next = exists
      ? data.reminderDays.filter((x) => x !== d)
      : [...data.reminderDays, d].sort((a, b) => b - a);
    onChange({ ...data, reminderDays: next });
  };

  return (
    <div className="space-y-6 text-left">
      <div>
        <h2 className="text-lg font-black text-[#0C1B3A]">6. Notifications, Communication &amp; Alerts</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Configure automated deadline reminder cadences, notification delivery channels, and multi-tier overdue escalation rules.
        </p>
      </div>

      {/* Delivery Channels */}
      <div className="bg-slate-50/70 border border-slate-200/90 rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#102D78]">
          <Mail className="w-4 h-4 text-[#2457D6]" />
          <span>Alert Delivery Channels</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <label className="flex items-center justify-between p-3.5 rounded-xl bg-white border border-slate-200 cursor-pointer">
            <div>
              <div className="font-extrabold text-[#0C1B3A]">Email Notifications</div>
              <div className="text-[10px] text-slate-500">Deadline reminders &amp; overdue alerts</div>
            </div>
            <input
              type="checkbox"
              checked={data.emailEnabled}
              onChange={(e) => onChange({ ...data, emailEnabled: e.target.checked })}
              className="w-4 h-4 accent-[#2457D6]"
            />
          </label>
          <label className="flex items-center justify-between p-3.5 rounded-xl bg-white border border-slate-200 cursor-pointer">
            <div>
              <div className="font-extrabold text-[#0C1B3A]">In-App GRC Alerts</div>
              <div className="text-[10px] text-slate-500">Banner &amp; Compliance Notices feed</div>
            </div>
            <input
              type="checkbox"
              checked={data.inAppEnabled}
              onChange={(e) => onChange({ ...data, inAppEnabled: e.target.checked })}
              className="w-4 h-4 accent-[#2457D6]"
            />
          </label>
          <label className="flex items-center justify-between p-3.5 rounded-xl bg-white border border-slate-200 cursor-pointer">
            <div>
              <div className="font-extrabold text-[#0C1B3A]">Slack / Teams Webhook</div>
              <div className="text-[10px] text-slate-500">Real-time escalation webhook</div>
            </div>
            <input
              type="checkbox"
              checked={data.webhookEnabled}
              onChange={(e) => onChange({ ...data, webhookEnabled: e.target.checked })}
              className="w-4 h-4 accent-[#2457D6]"
            />
          </label>
        </div>
        {data.webhookEnabled && (
          <div className="flex items-center gap-2 text-xs">
            <Webhook className="w-4 h-4 text-[#2457D6]" />
            <input
              type="url"
              placeholder="https://hooks.slack.com/services/... or Teams webhook URL"
              value={data.webhookUrl}
              onChange={(e) => onChange({ ...data, webhookUrl: e.target.value })}
              className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#2457D6]"
            />
          </div>
        )}
      </div>

      {/* Reminder Cadence */}
      <div className="bg-slate-50/70 border border-slate-200/90 rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#102D78]">
          <BellRing className="w-4 h-4 text-[#2457D6]" />
          <span>Pre-Deadline Reminder Cadence &amp; Executive Digest</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {REMINDER_PRESETS.map((d) => {
            const active = data.reminderDays.includes(d);
            return (
              <button
                key={d}
                type="button"
                onClick={() => toggleDay(d)}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border transition-all ${
                  active
                    ? "bg-[#102D78] text-white border-[#102D78] shadow-xs"
                    : "bg-white text-slate-600 border-slate-200 hover:border-[#2457D6]"
                }`}
              >
                T-{d} Days
              </button>
            );
          })}
        </div>
        <div className="max-w-xs text-xs space-y-1">
          <span className="font-bold text-slate-700">Executive Summary Digest Frequency</span>
          <select
            value={data.digestFrequency}
            onChange={(e) => onChange({ ...data, digestFrequency: e.target.value as any })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
          >
            <option value="Daily">Daily Digest</option>
            <option value="Weekly">Weekly Digest (Recommended)</option>
            <option value="Fortnightly">Fortnightly Digest</option>
            <option value="Monthly">Monthly Board Summary</option>
          </select>
        </div>
      </div>

      {/* Escalation Matrix */}
      <div className="bg-slate-50/70 border border-slate-200/90 rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#102D78]">
          <ShieldAlert className="w-4 h-4 text-[#2457D6]" />
          <span>Overdue Escalation Hierarchy (L1 → L2 → L3)</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-1.5">
            <span className="text-[10px] font-extrabold uppercase text-[#2457D6]">Level 1 (On Due Date)</span>
            <input
              type="text"
              value={data.escalationL1Role}
              onChange={(e) => onChange({ ...data, escalationL1Role: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-bold text-[#0C1B3A]"
            />
          </div>
          <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase text-[#102D78]">Level 2 Escalation</span>
              <span className="text-[10px] font-bold text-slate-500">+{data.escalationAfterDaysL2}d overdue</span>
            </div>
            <input
              type="text"
              value={data.escalationL2Role}
              onChange={(e) => onChange({ ...data, escalationL2Role: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-bold text-[#0C1B3A]"
            />
          </div>
          <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase text-rose-600">Level 3 Executive</span>
              <span className="text-[10px] font-bold text-slate-500">+{data.escalationAfterDaysL3}d overdue</span>
            </div>
            <input
              type="text"
              value={data.escalationL3Role}
              onChange={(e) => onChange({ ...data, escalationL3Role: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-bold text-[#0C1B3A]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
