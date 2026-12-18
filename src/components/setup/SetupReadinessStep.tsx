// src/components/setup/SetupReadinessStep.tsx
// Module 7: Setup Readiness Review — Automated completeness validation & governance sign-off.

import type { ReadinessCheckItem, SetupStepKey } from "@/hooks/useOrganizationSetup";
import { CheckCircle2, AlertTriangle, ArrowRight, ShieldCheck } from "lucide-react";

interface Props {
  checks: ReadinessCheckItem[];
  readinessScore: number;
  signedOffAt?: string;
  signedOffBy?: string;
  onJumpToStep: (step: SetupStepKey) => void;
  onSignOff: () => void;
  saving: boolean;
}

export function SetupReadinessStep({
  checks,
  readinessScore,
  signedOffAt,
  signedOffBy,
  onJumpToStep,
  onSignOff,
  saving,
}: Props) {
  const passedCount = checks.filter((c) => c.passed).length;

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-[#0C1B3A]">7. Setup Readiness Review</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Verify configuration completeness across Modules 1–6 before executing automated Compliance Discovery.
          </p>
        </div>
        <div className="px-4 py-2 rounded-2xl bg-gradient-to-r from-[#0C1B3A] via-[#102D78] to-[#2457D6] text-white text-right shrink-0">
          <div className="text-[10px] font-bold uppercase text-blue-200">Overall Readiness</div>
          <div className="text-2xl font-black tabular-nums">{readinessScore}%</div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-bold text-slate-600">
          <span>{passedCount} of {checks.length} setup modules fully validated</span>
          <span className="text-[#102D78]">{readinessScore}/100 pts</span>
        </div>
        <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#102D78] to-[#2457D6] transition-all duration-500"
            style={{ width: `${readinessScore}%` }}
          />
        </div>
      </div>

      {/* Module Check Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {checks.map((chk) => (
          <div
            key={chk.stepKey}
            className={`p-4 rounded-2xl border space-y-2 ${
              chk.passed ? "bg-white border-slate-200" : "bg-amber-50/40 border-amber-200"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                {chk.passed ? (
                  <CheckCircle2 className="w-4 h-4 text-[#2457D6] shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                )}
                <h3 className="text-xs font-black text-[#0C1B3A]">{chk.stepTitle}</h3>
              </div>
              <span className="text-[11px] font-extrabold text-[#102D78] tabular-nums">
                {chk.score}/{chk.maxScore}
              </span>
            </div>
            <p className="text-[11px] text-slate-600">{chk.summary}</p>
            {chk.missingItems.length > 0 && (
              <ul className="text-[11px] text-amber-800 space-y-0.5 pl-4 list-disc">
                {chk.missingItems.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            )}
            <div className="pt-1">
              <button
                type="button"
                onClick={() => onJumpToStep(chk.stepKey)}
                className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#2457D6] hover:underline"
              >
                {chk.passed ? "Review Module" : "Fix Missing Items"}
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Sign-Off Banner */}
      <div className="p-4 rounded-2xl bg-[#F8FAFD] border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5 text-xs">
          <div className="font-black text-[#0C1B3A] flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#2457D6]" />
            <span>Governance Setup Sign-Off</span>
          </div>
          {signedOffAt ? (
            <p className="text-[11px] text-slate-600">
              Signed off by <strong>{signedOffBy}</strong> on {new Date(signedOffAt).toLocaleString("en-IN")}. Proceed to Module 8 (Compliance Discovery).
            </p>
          ) : (
            <p className="text-[11px] text-slate-600">
              Confirm your organization baseline to record an auditable setup sign-off timestamp and unlock Compliance Discovery activation.
            </p>
          )}
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={onSignOff}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#0C1B3A] via-[#102D78] to-[#2457D6] text-white text-xs font-extrabold hover:opacity-95 disabled:opacity-50 shrink-0"
        >
          <ShieldCheck className="w-4 h-4" />
          <span>{signedOffAt ? "Re-Confirm Sign-Off" : "Approve & Sign Off"}</span>
        </button>
      </div>
    </div>
  );
}
