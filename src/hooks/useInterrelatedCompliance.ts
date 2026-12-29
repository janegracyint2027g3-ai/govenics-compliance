// src/hooks/useInterrelatedCompliance.ts
// Single source of truth connecting Schedules & Monitoring, Compliance Calendar,
// Risk/Audit/Vault, Intelligence & Reports, and Master Compliance.

import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  FUNCTION_CATEGORIES,
  FUNCTION_COMPLIANCE_CATALOGUE,
  evaluateTemplateApplicability,
  type WorklistStatus,
} from "@/data/functionComplianceCatalogue";
import {
  detectIndustryMode,
  getFunctionsForFacility,
  getObligationsForFacility,
  normalizeFacilityKey,
  type HealthcareFacilityKey,
  type HealthcareWorkflowTemplate,
} from "@/data/healthcareComplianceCatalogue";
import {
  getLocationSpecificTemplates,
  resolveJurisdictionProfile,
  type LocationComplianceTemplate,
} from "@/data/locationComplianceEngine";
import { resolveOfficialStatutoryCode } from "@/utils/officialStatutoryCodes";

export interface InterrelatedObligation {
  id: string;
  statutoryCode: string;
  complianceName: string;
  functionKey: string;
  functionName: string;
  functionShortName: string;
  department: string;
  actAndRule: string;
  sectionRef: string;
  authority: string;
  jurisdictionScope: "State-Specific" | "Country-Specific" | "Central / National";
  jurisdictionLabel: string;
  formRef: string;
  description: string;
  frequency: string;
  dueRule: string;
  dueDate: string; // YYYY-MM-DD
  daysUntilDue: number;
  reminderSchedule: string;
  criticality: "Critical" | "High" | "Medium" | "Low";
  priorityTier: string;
  isoStandard: string;
  isoClause: string;
  status: WorklistStatus;
  overdue: boolean;
  owner: string;
  accountableRole: string;
  reviewerRole: string;
  evidenceRequirement: string;
  evidenceStatus: "Verified" | "Under Review" | "Pending Upload";
  penaltyForDelay: string;
  capaGuidance: string;
  capaStatus: "Closed" | "In Progress" | "Open" | "Not Required";
  likelihood: number;
  impact: number;
  riskScore: number;
  implementationSteps: string[];
  jiraKey?: string;
}

export function resolveIsoStandard(
  functionKey: string,
  complianceName: string,
  actAndRule: string,
  facilityKey?: HealthcareFacilityKey
): { isoStandard: string; isoClause: string } {
  const text = `${functionKey} ${complianceName} ${actAndRule}`.toLowerCase();
  if (
    facilityKey === "diagnostic-labs" ||
    /nabl|pathology|laboratory|diagnostic|iqc|eqc|sample|biosafety/.test(text)
  ) {
    return { isoStandard: "ISO 15189:2022", isoClause: "Clause 6.4 / 7.3" };
  }
  if (
    /cyber|dpdp|data privacy|information security|cert-in|medical record|ehr|abdm|telemedicine|it act/.test(
      text
    )
  ) {
    return { isoStandard: "ISO/IEC 27001:2022", isoClause: "Annex A.5 / A.8" };
  }
  if (
    /biomedical waste|bmw|environment|pollution|emission|effluent|stp|etp|hazardous waste|e-waste|plastic|esg|carbon/.test(
      text
    )
  ) {
    return { isoStandard: "ISO 14001:2015", isoClause: "Clause 6.1.3 / 8.1" };
  }
  if (
    /fire|electrical|safety|boiler|factory|occupational|osha|lift|oxygen|manifold|needle|immunization|radiation|aerb|ehs|ppe/.test(
      text
    )
  ) {
    return { isoStandard: "ISO 45001:2018", isoClause: "Clause 6.1.3 / 8.1" };
  }
  if (
    /medical equipment|medical device|calibration|biomedical eng|blood bank|pharmacy|drug|ndps|pvpi|cold-chain/.test(
      text
    )
  ) {
    return { isoStandard: "ISO 13485:2016", isoClause: "Clause 7.5 / 7.6" };
  }
  if (/disaster|emergency|code blue|code red|continuity|bcp/.test(text)) {
    return { isoStandard: "ISO 22301:2019", isoClause: "Clause 8.4" };
  }
  if (
    /quality|nabh|accreditation|infection|hai|clinical|patient|ot |icu |steril|hygiene|audit|capa/.test(
      text
    )
  ) {
    return { isoStandard: "ISO 9001:2015", isoClause: "Clause 8.5 / 9.1" };
  }
  if (/supply chain|procurement|vendor|customs|export|import|logistics/.test(text)) {
    return { isoStandard: "ISO 28000:2022", isoClause: "Clause 8.1" };
  }
  if (/labour|hr|epf|esic|wage|bonus|gratuity|posh|contract labour|maternity|shops/.test(text)) {
    return { isoStandard: "ISO 45001:2018", isoClause: "Clause 5.4 / 7.2" };
  }
  if (/risk|enterprise risk|insurance/.test(text)) {
    return { isoStandard: "ISO 31000:2018", isoClause: "Clause 6.4" };
  }
  return { isoStandard: "ISO 37301:2021", isoClause: "Clause 4.5 / 8.1" };
}

function toWorklistStatus(raw?: string): WorklistStatus {
  const s = String(raw || "").toLowerCase().trim();
  if (s === "completed" || s === "compliant" || s === "done" || s === "filed") return "Completed";
  if (s === "in review" || s === "review" || s === "awaiting verification") return "In Review";
  if (s === "in progress" || s === "in_progress" || s === "active" || s === "partial") return "In Progress";
  return "To Do";
}

function formatDateIso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function useInterrelatedCompliance() {
  const { company, user } = useAuth();
  const industryMode = detectIndustryMode(company, user);
  const facilityKey = normalizeFacilityKey(company);

  const [worklistMap, setWorklistMap] = useState<Record<string, any>>({});
  const [checklistItems, setChecklistItems] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [localOverrides, setLocalOverrides] = useState<Record<string, WorklistStatus>>({});

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [wlRes, clRes] = await Promise.all([
        fetch("/api/compliance/worklist", { credentials: "include" }).catch(() => null),
        fetch("/api/compliance/checklist", { credentials: "include" }).catch(() => null),
      ]);
      if (wlRes?.ok) {
        const wlJson = await wlRes.json().catch(() => null);
        if (wlJson?.success && wlJson.records) setWorklistMap(wlJson.records);
      }
      if (clRes?.ok) {
        const clJson = await clRes.json().catch(() => null);
        if (clJson?.success && clJson.checklist?.items) setChecklistItems(clJson.checklist.items);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const updateObligationStatus = useCallback(
    async (obligationId: string, nextStatus: WorklistStatus) => {
      setLocalOverrides((prev) => ({ ...prev, [obligationId]: nextStatus }));
      try {
        await fetch("/api/compliance/worklist", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            templateId: obligationId,
            status: nextStatus,
            updatedAt: new Date().toISOString(),
          }),
        });
      } catch {
        // Local state already updated optimistically
      }
    },
    []
  );

  const activeCategories = useMemo(
    () => (industryMode === "healthcare" ? getFunctionsForFacility(facilityKey) : FUNCTION_CATEGORIES),
    [industryMode, facilityKey]
  );

  const jurisdictionProfile = useMemo(() => resolveJurisdictionProfile(company), [company]);

  const obligations: InterrelatedObligation[] = useMemo(() => {
    const catMap = new Map(activeCategories.map((c) => [c.key, c]));
    const baseCatalogue =
      industryMode === "healthcare"
        ? getObligationsForFacility(facilityKey)
        : FUNCTION_COMPLIANCE_CATALOGUE;
    const locationTemplates = getLocationSpecificTemplates(company, industryMode);
    const activeCatalogue = [...locationTemplates, ...baseCatalogue];

    const hasLiveWorklist = Object.values(worklistMap || {}).some(
      (r: any) => r?.status && toWorklistStatus(r.status) !== "To Do"
    );
    const hasLiveChecklist = (checklistItems || []).some(
      (it: any) => it?.status && toWorklistStatus(it.status) !== "To Do"
    );
    const useSamplePreview = !hasLiveWorklist && !hasLiveChecklist;

    const hcOwners = [
      user?.fullName || "Dr. Sheth",
      "Nursing Superintendent",
      "Chief Pharmacist",
      "IPC Officer",
      "Biomedical Lead",
      "MRD & IT Lead",
      "Finance Controller",
    ];
    const mfgOwners = [
      user?.fullName || "Plant Compliance Head",
      "EHS & Safety Manager",
      "HR & IR Manager",
      "Finance Controller",
      "Factory Operations Lead",
      "Quality Assurance Lead",
    ];
    const owners = industryMode === "healthcare" ? hcOwners : mfgOwners;

    const sampleStatuses: WorklistStatus[] = [
      "Completed",
      "Completed",
      "Completed",
      "In Review",
      "In Progress",
      "In Progress",
      "Completed",
      "To Do",
      "In Review",
      "Completed",
    ];
    // Spread due dates across the current month, previous week (overdue), and next 2 months
    const sampleDayOffsets = [-9, -3, 2, 5, 8, 12, 15, 19, 24, 28, 35, 44, -6, 10, 17, 22, 31, 48];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const rows: InterrelatedObligation[] = [];
    let idx = 0;

    for (const tpl of activeCatalogue) {
      const locTpl = tpl as Partial<LocationComplianceTemplate>;
      const isLocTpl = Boolean(locTpl.jurisdictionScope);
      const ev = evaluateTemplateApplicability(tpl, company, checklistItems);
      const applicable = isLocTpl || industryMode === "healthcare" ? true : ev.applicable;
      if (!applicable) continue;

      const hcTpl = tpl as Partial<HealthcareWorkflowTemplate>;
      const fnMeta = catMap.get(tpl.functionKey);
      const saved = worklistMap[tpl.templateId] || {};
      const matched = ev.matchedChecklistItem;

      const rawLive = saved.status ? toWorklistStatus(saved.status) : toWorklistStatus(matched?.status);
      const baseStatus: WorklistStatus = useSamplePreview
        ? sampleStatuses[idx % sampleStatuses.length]
        : rawLive;
      const status: WorklistStatus = localOverrides[tpl.templateId] || baseStatus;

      const offset = sampleDayOffsets[idx % sampleDayOffsets.length];
      const fallbackDate = new Date(today.getTime() + offset * 86400000);
      const dueDate =
        saved.dueDate ||
        matched?.internalDeadline ||
        (/^\d{4}-\d{2}-\d{2}/.test(matched?.deadline || "") ? matched.deadline.slice(0, 10) : "") ||
        formatDateIso(fallbackDate);

      const dueTime = new Date(`${dueDate}T00:00:00`).getTime();
      const daysUntilDue = Number.isFinite(dueTime)
        ? Math.round((dueTime - today.getTime()) / 86400000)
        : offset;
      const overdue = status !== "Completed" && daysUntilDue < 0;

      const iso = resolveIsoStandard(
        tpl.functionKey,
        tpl.complianceName,
        tpl.actAndRule,
        industryMode === "healthcare" ? facilityKey : undefined
      );

      const crit = tpl.riskClassification;
      const likelihood = overdue ? 5 : crit === "Critical" ? 4 : crit === "High" ? 4 : crit === "Medium" ? 3 : 2;
      const impact = crit === "Critical" ? 5 : crit === "High" ? 4 : crit === "Medium" ? 3 : 2;
      const riskScore = likelihood * impact;

      const evidenceStatus: InterrelatedObligation["evidenceStatus"] =
        status === "Completed" ? "Verified" : status === "In Review" ? "Under Review" : "Pending Upload";

      const capaStatus: InterrelatedObligation["capaStatus"] =
        overdue
          ? "Open"
          : status === "In Review" && (crit === "Critical" || crit === "High")
            ? "In Progress"
            : status === "Completed"
              ? "Closed"
              : "Not Required";

      rows.push({
        id: tpl.templateId,
        statutoryCode: resolveOfficialStatutoryCode({
          templateId: tpl.templateId,
          actAndRule: tpl.actAndRule,
          sectionRef: tpl.sectionRef,
          complianceName: tpl.complianceName,
          isoStandard: iso.isoStandard,
        }),
        complianceName: tpl.complianceName,
        functionKey: tpl.functionKey,
        functionName: fnMeta?.name || tpl.department || tpl.functionKey,
        functionShortName: fnMeta?.shortName || tpl.department || tpl.functionKey,
        department: tpl.department,
        actAndRule: tpl.actAndRule,
        sectionRef: tpl.sectionRef,
        authority: locTpl.regulatoryAuthority || hcTpl.authority || tpl.actAndRule.split(",")[0]?.trim() || "Statutory Authority",
        jurisdictionScope: locTpl.jurisdictionScope || "Central / National",
        jurisdictionLabel: locTpl.jurisdictionLabel || (jurisdictionProfile.isIndia ? "Central (India)" : jurisdictionProfile.countryLabel),
        formRef: tpl.formRef || "Statutory Filing",
        description: tpl.description,
        frequency: tpl.defaultPeriodicity,
        dueRule: tpl.defaultDueRule,
        dueDate,
        daysUntilDue,
        reminderSchedule: tpl.reminderSchedule,
        criticality: crit,
        priorityTier: tpl.priorityTier,
        isoStandard: iso.isoStandard,
        isoClause: iso.isoClause,
        status,
        overdue,
        owner: saved.owner || matched?.owner || owners[idx % owners.length],
        accountableRole: hcTpl.raciAssignment?.accountable || tpl.accountableRole,
        reviewerRole: tpl.reviewerRole,
        evidenceRequirement: tpl.evidenceRequirement,
        evidenceStatus,
        penaltyForDelay: hcTpl.penaltyNote || tpl.penaltyForDelay,
        capaGuidance:
          hcTpl.capaGuidance ||
          `Verify statutory submission under ${tpl.actAndRule}, remediate control gaps, and upload verified evidence.`,
        capaStatus,
        likelihood,
        impact,
        riskScore,
        implementationSteps:
          hcTpl.implementationSteps || [
            `Review statutory requirement under ${tpl.actAndRule} (${tpl.sectionRef}).`,
            `Compile ${tpl.formRef || "required records"} ahead of ${tpl.defaultDueRule}.`,
            `Complete internal verification (${tpl.reviewerRole}) and executive sign-off (${tpl.accountableRole}).`,
            `Archive verified proof (${tpl.evidenceRequirement}) in Certifications Repository.`,
          ],
        jiraKey: saved.jiraIssueKey || `GV-${101 + idx}`,
      });
      idx += 1;
    }

    return rows;
  }, [activeCategories, industryMode, facilityKey, worklistMap, checklistItems, company, user, localOverrides, jurisdictionProfile]);

  const summary = useMemo(() => {
    const total = obligations.length;
    const completed = obligations.filter((o) => o.status === "Completed").length;
    const inProgress = obligations.filter((o) => o.status === "In Progress").length;
    const inReview = obligations.filter((o) => o.status === "In Review").length;
    const toDo = obligations.filter((o) => o.status === "To Do").length;
    const overdue = obligations.filter((o) => o.overdue).length;
    const upcoming30d = obligations.filter(
      (o) => o.status !== "Completed" && o.daysUntilDue >= 0 && o.daysUntilDue <= 30
    ).length;
    const criticalRisks = obligations.filter((o) => o.criticality === "Critical").length;
    const highRisks = obligations.filter((o) => o.criticality === "High").length;
    const openGaps = obligations.filter((o) => o.overdue || o.status === "To Do").length;
    const openCapas = obligations.filter((o) => o.capaStatus === "Open" || o.capaStatus === "In Progress").length;
    const verifiedEvidence = obligations.filter((o) => o.evidenceStatus === "Verified").length;
    const readinessPct = total > 0 ? Math.round((completed / total) * 100) : 0;

    // Function-wise scorecards
    const fnMap = new Map<
      string,
      { key: string; name: string; total: number; completed: number; overdue: number; critical: number }
    >();
    obligations.forEach((o) => {
      const cur = fnMap.get(o.functionKey) || {
        key: o.functionKey,
        name: o.functionShortName,
        total: 0,
        completed: 0,
        overdue: 0,
        critical: 0,
      };
      cur.total += 1;
      if (o.status === "Completed") cur.completed += 1;
      if (o.overdue) cur.overdue += 1;
      if (o.criticality === "Critical") cur.critical += 1;
      fnMap.set(o.functionKey, cur);
    });
    const functionScores = Array.from(fnMap.values()).map((f) => ({
      ...f,
      score: f.total > 0 ? Math.round((f.completed / f.total) * 100) : 0,
    }));

    // ISO-wise scorecards
    const isoMap = new Map<string, { standard: string; total: number; completed: number; overdue: number }>();
    obligations.forEach((o) => {
      const cur = isoMap.get(o.isoStandard) || {
        standard: o.isoStandard,
        total: 0,
        completed: 0,
        overdue: 0,
      };
      cur.total += 1;
      if (o.status === "Completed") cur.completed += 1;
      if (o.overdue) cur.overdue += 1;
      isoMap.set(o.isoStandard, cur);
    });
    const isoScores = Array.from(isoMap.values()).map((i) => ({
      ...i,
      score: i.total > 0 ? Math.round((i.completed / i.total) * 100) : 0,
    }));

    return {
      total,
      completed,
      inProgress,
      inReview,
      toDo,
      overdue,
      upcoming30d,
      criticalRisks,
      highRisks,
      openGaps,
      openCapas,
      verifiedEvidence,
      readinessPct,
      functionScores,
      isoScores,
    };
  }, [obligations]);

  return {
    company,
    user,
    industryMode,
    facilityKey,
    jurisdictionProfile,
    activeCategories,
    obligations,
    summary,
    loading,
    refresh,
    updateObligationStatus,
  };
}
