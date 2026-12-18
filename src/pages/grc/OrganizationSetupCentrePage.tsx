// src/pages/grc/OrganizationSetupCentrePage.tsx
// GOVENICS Organization Setup Centre — Guided 8-module enterprise onboarding & compliance configuration hub.

import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import {
  useOrganizationSetup,
  type SetupStepKey,
} from "@/hooks/useOrganizationSetup";
import { OrgConfigurationStep } from "@/components/setup/OrgConfigurationStep";
import { MasterDataStep } from "@/components/setup/MasterDataStep";
import { BusinessProcessStep } from "@/components/setup/BusinessProcessStep";
import { RolesResponsibilitiesStep } from "@/components/setup/RolesResponsibilitiesStep";
import { KeyPersonsStep } from "@/components/setup/KeyPersonsStep";
import { NotificationsAlertsStep } from "@/components/setup/NotificationsAlertsStep";
import { SetupReadinessStep } from "@/components/setup/SetupReadinessStep";
import { ComplianceDiscoveryStep } from "@/components/setup/ComplianceDiscoveryStep";
import {
  Building2,
  Database,
  Sliders,
  Users,
  UserCheck,
  BellRing,
  ShieldCheck,
  Sparkles,
  Save,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Settings2,
} from "lucide-react";

const SETUP_STEPS: Array<{ key: SetupStepKey; num: string; label: string; icon: any }> = [
  { key: "organization", num: "01", label: "Organization Configuration", icon: Building2 },
  { key: "master-data", num: "02", label: "Master Data Collection", icon: Database },
  { key: "processes", num: "03", label: "Business Process Setup", icon: Sliders },
  { key: "roles", num: "04", label: "Roles & Responsibilities", icon: Users },
  { key: "key-persons", num: "05", label: "Key Persons & Ownership", icon: UserCheck },
  { key: "notifications", num: "06", label: "Notifications & Alerts", icon: BellRing },
  { key: "readiness", num: "07", label: "Setup Readiness Review", icon: ShieldCheck },
  { key: "discovery", num: "08", label: "Compliance Discovery", icon: Sparkles },
];

export default function OrganizationSetupCentrePage() {
  const { stepKey } = useParams<{ stepKey?: string }>();
  const navigate = useNavigate();

  const {
    state,
    setState,
    industryMode,
    activeFunctions,
    readinessChecks,
    readinessScore,
    discoveredPreview,
    loading,
    saving,
    lastSavedMsg,
    saveSetupState,
    activateDiscovery,
    user,
  } = useOrganizationSetup();

  const activeStepKey: SetupStepKey =
    SETUP_STEPS.find((s) => s.key === stepKey)?.key || "organization";
  const activeIndex = SETUP_STEPS.findIndex((s) => s.key === activeStepKey);

  useEffect(() => {
    document.title = "Organization Setup Centre | GOVENICS GRC";
  }, []);

  const goToStep = (key: SetupStepKey) => {
    navigate(`/grc/setup/${key}`);
  };

  const handleSaveAndContinue = async () => {
    await saveSetupState(state, "Configuration saved successfully.");
    if (activeIndex < SETUP_STEPS.length - 1) {
      goToStep(SETUP_STEPS[activeIndex + 1].key);
    }
  };

  const handleSignOff = async () => {
    const next = {
      ...state,
      signedOffAt: new Date().toISOString(),
      signedOffBy: user?.fullName || user?.email || "Compliance Administrator",
    };
    await saveSetupState(next, "Setup Readiness signed off.");
  };

  return (
    <Layout>
      <div className="space-y-6 text-left">
        {/* Executive Navy-to-Royal-Blue Hero Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0C1B3A] via-[#102D78] to-[#2457D6] text-white p-6 shadow-md">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-[10px] font-extrabold tracking-wider uppercase">
                <Settings2 className="w-3.5 h-3.5" />
                <span>Organization Setup Centre</span>
                <span>·</span>
                <span>{industryMode === "healthcare" ? "Healthcare Mode" : "Manufacturing & Enterprise Mode"}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
                Organization Setup Centre
              </h1>
              <p className="text-xs sm:text-sm text-blue-100 max-w-2xl">
                Guided 8-module governance setup to configure legal structure, facilities, operational processes, RACI ownership, escalation alerts, and automated Compliance Discovery.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="px-4 py-2.5 rounded-2xl bg-white/15 border border-white/20 text-right">
                <div className="text-[10px] font-bold uppercase text-blue-200">Setup Readiness</div>
                <div className="text-2xl font-black tabular-nums">{readinessScore}%</div>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => saveSetupState(state, "All setup changes saved.")}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-[#0C1B3A] hover:bg-blue-50 text-xs font-extrabold shadow-xs transition-colors disabled:opacity-50"
              >
                <Save className="w-4 h-4 text-[#2457D6]" />
                <span>{saving ? "Saving..." : "Save Progress"}</span>
              </button>
            </div>
          </div>
        </div>

        {lastSavedMsg && (
          <div className="px-4 py-2.5 rounded-xl bg-[#EAF1FF] border border-blue-200 text-[#102D78] text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#2457D6]" />
            <span>{lastSavedMsg}</span>
          </div>
        )}

        {/* Main 2-Column Guided Workspace */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Left 8-Step Progress Rail */}
          <aside className="xl:col-span-3 bg-white border border-slate-200/90 rounded-2xl p-3 shadow-xs h-fit space-y-1">
            <div className="px-2.5 py-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              Setup Modules (8 Steps)
            </div>
            {SETUP_STEPS.map((s) => {
              const Icon = s.icon;
              const isActive = s.key === activeStepKey;
              const check = readinessChecks.find((c) => c.stepKey === s.key);
              const isDone =
                s.key === "readiness"
                  ? Boolean(state.signedOffAt)
                  : s.key === "discovery"
                    ? Boolean(state.discoveryActivatedAt)
                    : Boolean(check?.passed);

              return (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => goToStep(s.key)}
                  className={`w-full text-left flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                    isActive
                      ? "bg-gradient-to-r from-[#0C1B3A] via-[#102D78] to-[#2457D6] text-white shadow-xs"
                      : "text-slate-700 hover:bg-blue-50/60 hover:text-[#102D78]"
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? "text-white" : "text-[#2457D6]"}`} />
                    <span className="truncate">
                      <span className="opacity-70 mr-1 font-mono text-[10px]">{s.num}</span>
                      {s.label}
                    </span>
                  </span>
                  {isDone && (
                    <CheckCircle2
                      className={`w-3.5 h-3.5 shrink-0 ${isActive ? "text-sky-200" : "text-[#2457D6]"}`}
                    />
                  )}
                </button>
              );
            })}
          </aside>

          {/* Right Active Step Panel */}
          <div className="xl:col-span-9 bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs flex flex-col justify-between gap-6">
            {loading ? (
              <div className="py-16 text-center text-xs font-bold text-slate-500">
                Loading Organization Setup Centre...
              </div>
            ) : (
              <div>
                {activeStepKey === "organization" && (
                  <OrgConfigurationStep
                    data={state.orgConfig}
                    onChange={(orgConfig) => setState((prev) => ({ ...prev, orgConfig }))}
                  />
                )}
                {activeStepKey === "master-data" && (
                  <MasterDataStep
                    industryMode={industryMode}
                    activeFunctions={activeFunctions}
                    facilities={state.facilities}
                    departments={state.departments}
                    registrations={state.registrations}
                    onChangeFacilities={(facilities) => setState((prev) => ({ ...prev, facilities }))}
                    onChangeDepartments={(departments) => setState((prev) => ({ ...prev, departments }))}
                    onChangeRegistrations={(registrations) => setState((prev) => ({ ...prev, registrations }))}
                  />
                )}
                {activeStepKey === "processes" && (
                  <BusinessProcessStep
                    processes={state.processes}
                    onChange={(processes) => setState((prev) => ({ ...prev, processes }))}
                  />
                )}
                {activeStepKey === "roles" && (
                  <RolesResponsibilitiesStep
                    rolesRaci={state.rolesRaci}
                    onChange={(rolesRaci) => setState((prev) => ({ ...prev, rolesRaci }))}
                  />
                )}
                {activeStepKey === "key-persons" && (
                  <KeyPersonsStep
                    industryMode={industryMode}
                    keyPersons={state.keyPersons}
                    onChange={(keyPersons) => setState((prev) => ({ ...prev, keyPersons }))}
                  />
                )}
                {activeStepKey === "notifications" && (
                  <NotificationsAlertsStep
                    data={state.notifications}
                    onChange={(notifications) => setState((prev) => ({ ...prev, notifications }))}
                  />
                )}
                {activeStepKey === "readiness" && (
                  <SetupReadinessStep
                    checks={readinessChecks}
                    readinessScore={readinessScore}
                    signedOffAt={state.signedOffAt}
                    signedOffBy={state.signedOffBy}
                    onJumpToStep={goToStep}
                    onSignOff={handleSignOff}
                    saving={saving}
                  />
                )}
                {activeStepKey === "discovery" && (
                  <ComplianceDiscoveryStep
                    discovered={discoveredPreview}
                    activatedAt={state.discoveryActivatedAt}
                    saving={saving}
                    onActivate={activateDiscovery}
                  />
                )}
              </div>
            )}

            {/* Step Footer Navigation */}
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={activeIndex <= 0}
                onClick={() => activeIndex > 0 && goToStep(SETUP_STEPS[activeIndex - 1].key)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:border-[#2457D6] disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous Step</span>
              </button>

              {activeIndex < SETUP_STEPS.length - 1 && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveAndContinue}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#0C1B3A] via-[#102D78] to-[#2457D6] text-white text-xs font-extrabold hover:opacity-95 disabled:opacity-50"
                >
                  <span>{saving ? "Saving..." : "Save & Continue"}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
