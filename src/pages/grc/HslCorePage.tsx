// src/pages/grc/HslCorePage.tsx
// Phase 7 — HSL Core Modular Integration Placeholder
import { useState, useEffect } from "react";
import { Layout } from "@/components/layout/Layout";
import { Cpu, AlertCircle } from "lucide-react";

export default function HslCorePage() {
  const [statusData, setStatusData] = useState<any>(null);

  useEffect(() => {
    document.title = "HSL Core Integration | GOVENICS";
    fetch("/api/grc/hsl-core", { credentials: "include" })
      .then((r) => r.json())
      .then((j) => {
        if (j.success) setStatusData(j.hslCore);
      })
      .catch(() => {});
  }, []);

  return (
    <Layout>
      <div className="min-h-screen bg-slate-50/70 py-6 px-4 sm:px-6 lg:px-8 text-left">
        <div className="max-w-5xl mx-auto space-y-6">
          <div className="bg-gradient-to-r from-[#0C1B3A] via-[#0C2D9C] to-[#1D4ED8] text-white rounded-2xl p-6">
            <div className="text-[10px] font-bold uppercase tracking-wider text-blue-200 flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5" />
              <span>Modular Integration Endpoint</span>
            </div>
            <h1 className="text-2xl font-black font-heading mt-1">HSL Core</h1>
            <p className="text-xs text-blue-100 mt-0.5">
              Integration status and modular CCO / FCO workspace connectors
            </p>
          </div>

          <div className="bg-white border border-amber-200 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h2 className="text-sm font-black text-[#0C1B3A]">
                  Integration Placeholder — Pending Specification
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {statusData?.message ||
                    "HSL Core was not found in the existing GOVENICS codebase. Per architecture policy, no capabilities or legal definitions have been fabricated. Modular hooks are prepared below for future integration."}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {(statusData?.workspaceHooks || [
                { workspace: "Chief Compliance Officer", endpoint: "/api/grc/cco", connectionStatus: "Pending Specification" },
                { workspace: "Financial Compliance Officer", endpoint: "/api/grc/fco", connectionStatus: "Pending Specification" },
              ]).map((hook: any) => (
                <div key={hook.workspace} className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                  <div className="text-xs font-bold text-slate-900">{hook.workspace}</div>
                  <div className="text-[11px] font-mono text-slate-500 mt-0.5">{hook.endpoint}</div>
                  <span className="inline-block mt-2 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold">
                    {hook.connectionStatus}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
