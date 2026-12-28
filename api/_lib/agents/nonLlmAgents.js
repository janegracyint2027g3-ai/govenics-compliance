// api/_lib/agents/nonLlmAgents.js
// GOVENICS 16 Non-LLM Agents — Hosted on Vercel Serverless (Node.js)
// Deterministic, rule-based, goal-based, and tool-using agents requiring zero LLM calls.

import { resolveRoleJiraMappingForObligation } from "../setupRoleJiraMapper.js";
import { getAllSourcesWithExtended } from "../regulatory/sourceRegistry.js";

const GRC_TAXONOMY_RULES = [
  { id: "CAT-LABOUR", name: "Labour & Employment", pattern: /epf|esic|wage|bonus|gratuity|factory|factories|posh|maternity|contract labour|shops|employment/i },
  { id: "CAT-EHS", name: "Environment, Health & Safety (EHS)", pattern: /biomedical|bmw|pollution|spcb|cpcb|environment|fire|effluent|stp|etp|hazardous|waste|safety|aerb|radiation/i },
  { id: "CAT-TAX", name: "Taxation & Trade", pattern: /gst|tds|income tax|customs|excise|stamp|professional tax|import|export|dgft/i },
  { id: "CAT-CORP", name: "Corporate Governance & Secretarial", pattern: /companies act|mca|roc|sebi|rbi|fema|director|board|aoc-4|mgt-7|shareholder/i },
  { id: "CAT-HEALTH", name: "Clinical & Healthcare Regulatory", pattern: /clinical establishment|nabh|nabl|pcpndt|mtp|blood bank|pharmacy|drug|ndps|transplant|hospital|patient/i },
  { id: "CAT-CYBER", name: "Cybersecurity & Data Privacy", pattern: /dpdp|data protection|cert-in|it act|privacy|cyber|information security|iso 27001/i },
  { id: "CAT-LICENSE", name: "Licensing & Permits", pattern: /license|licence|permit|noc|consent to operate|cto|cte|registration|renewal/i },
];

const ACTION_TAXONOMY_RULES = [
  { id: "ACT-FILING", category: "Statutory Return / Filing", pattern: /file|return|submit|challan|gstr|24q|26q|aoc-4|mgt-7|annual return/i },
  { id: "ACT-LICENSE", category: "Registration / Licensing / Renewal", pattern: /register|license|licence|renew|noc|consent|authorization|permit/i },
  { id: "ACT-AUDIT", category: "Audit / Inspection", pattern: /audit|inspect|assessment|review|verification|nabh|nabl/i },
  { id: "ACT-MONITOR", category: "Monitoring / Testing / Calibration", pattern: /monitor|test|calibrat|sample|measure|dosimetry|mock drill/i },
  { id: "ACT-RECORD", category: "Register / Recordkeeping", pattern: /register|log|record|maintain|retain|manifest|archive/i },
  { id: "ACT-TRAIN", category: "Training / Awareness / Committee", pattern: /train|awareness|committee|ic |posh|briefing|induction/i },
  { id: "ACT-REPORT", category: "Incident / Regulatory Reporting", pattern: /report|notify|intimate|disclose|breach|incident/i },
];

const VERIFIED_AUTHORITIES = [
  { key: "EPFO", name: "Employees' Provident Fund Organisation (EPFO)", url: "https://www.epfindia.gov.in", jurisdiction: "Central (India)" },
  { key: "ESIC", name: "Employees' State Insurance Corporation (ESIC)", url: "https://www.esic.gov.in", jurisdiction: "Central (India)" },
  { key: "GSTN", name: "Goods and Services Tax Network (GSTN)", url: "https://www.gst.gov.in", jurisdiction: "Central (India)" },
  { key: "MCA", name: "Ministry of Corporate Affairs (MCA)", url: "https://www.mca.gov.in", jurisdiction: "Central (India)" },
  { key: "TNPCB", name: "Tamil Nadu Pollution Control Board (TNPCB)", url: "https://tnpcb.gov.in", jurisdiction: "Tamil Nadu" },
  { key: "CPCB", name: "Central Pollution Control Board (CPCB)", url: "https://cpcb.nic.in", jurisdiction: "Central (India)" },
  { key: "AERB", name: "Atomic Energy Regulatory Board (AERB)", url: "https://www.aerb.gov.in", jurisdiction: "Central (India)" },
  { key: "CERT-IN", name: "Indian Computer Emergency Response Team (CERT-In)", url: "https://www.cert-in.org.in", jurisdiction: "Central (India)" },
  { key: "CDSCO", name: "Central Drugs Standard Control Organisation (CDSCO)", url: "https://cdsco.gov.in", jurisdiction: "Central (India)" },
  { key: "FSSAI", name: "Food Safety and Standards Authority of India (FSSAI)", url: "https://www.fssai.gov.in", jurisdiction: "Central (India)" },
  { key: "TNFRS", name: "Tamil Nadu Fire and Rescue Services (TNFRS)", url: "https://www.tnfrs.tn.gov.in", jurisdiction: "Tamil Nadu" },
];

const DEPARTMENT_RULES = [
  { deptId: "DEPT-EHS", department: "EHS & Facilities", pattern: /biomedical|bmw|pollution|fire|safety|waste|aerb|stp|etp|environment|factory/i },
  { deptId: "DEPT-HR", department: "HR & Labour", pattern: /epf|esic|wage|bonus|gratuity|posh|maternity|labour|employee|training|competency/i },
  { deptId: "DEPT-FIN", department: "Finance & Tax", pattern: /gst|tds|income tax|audit|financial|invoice|customs|professional tax/i },
  { deptId: "DEPT-CLIN", department: "Clinical Governance", pattern: /clinical|patient|nabh|nabl|pcpndt|blood bank|pharmacy|drug|infection|medical/i },
  { deptId: "DEPT-IT", department: "IT & Cybersecurity", pattern: /dpdp|cyber|cert-in|privacy|data|it act|security|ehr|abdm/i },
  { deptId: "DEPT-CORP", department: "Corporate & Secretarial", pattern: /mca|roc|board|director|companies act|secretarial|governance/i },
];

export async function executeNonLlmAgent(agentId, input = {}, context = {}) {
  switch (agentId) {
    // ── GROUP 1: REGULATORY INTELLIGENCE ────────────────────────────────────
    case "GOV_REG_01": {
      // Regulation Source Retrieval Agent (Tool-Based — backed by full Central/State/UT sourceRegistry)
      const regName = String(input.regulationName || input.name || "").trim();
      const jurisdiction = String(input.jurisdiction || "India").trim();
      const registrySources = (() => {
        try {
          return getAllSourcesWithExtended().map((s) => ({
            key: s.sourceId || s.shortCode || s.authorityName || "",
            name: s.authorityName || s.sourceName || "",
            url: s.officialUrl || s.portalUrl || "https://www.indiacode.nic.in",
            jurisdiction: s.jurisdiction || s.jurisdictionLevel || "India",
          }));
        } catch {
          return [];
        }
      })();
      const approvedSources =
        Array.isArray(input.approvedSources) && input.approvedSources.length > 0
          ? input.approvedSources
          : [...VERIFIED_AUTHORITIES, ...registrySources];
      const hay = `${regName} ${jurisdiction}`.toLowerCase();
      const firstToken = regName.toLowerCase().split(/\s+/).find((w) => w.length > 2) || "";
      const matched = approvedSources.find(
        (s) =>
          (s.key && hay.includes(String(s.key).toLowerCase())) ||
          (firstToken && String(s.name || "").toLowerCase().includes(firstToken))
      );
      return {
        regulationName: regName,
        jurisdiction,
        found: Boolean(matched),
        sourceDocument: matched ? `${matched.name} Official Gazette / Portal` : "India Code / Official Gazette Lookup Required",
        officialUrl: matched?.url || "https://www.indiacode.nic.in",
        registryPoolSize: approvedSources.length,
        retrievalMetadata: {
          retrievedAt: new Date().toISOString(),
          method: "unified-regulatory-source-registry",
          verifiedSource: Boolean(matched),
        },
      };
    }

    case "GOV_REG_02": {
      // Regulation Classification Agent (Rule-Based)
      const text = `${input.title || ""} ${input.text || ""}`;
      for (const rule of GRC_TAXONOMY_RULES) {
        const matches = text.match(new RegExp(rule.pattern.source, "gi")) || [];
        if (matches.length > 0) {
          return {
            categoryId: rule.id,
            categoryName: rule.name,
            confidence: Math.min(0.98, Number((0.72 + matches.length * 0.08).toFixed(2))),
            matchedSignals: Array.from(new Set(matches.map((m) => m.toLowerCase()))),
          };
        }
      }
      return {
        categoryId: "CAT-GENERAL",
        categoryName: "General Regulatory Compliance",
        confidence: 0.55,
        matchedSignals: [],
      };
    }

    case "GOV_REG_03": {
      // Regulatory Authority Verification Agent (Tool-Based + Full Indian Source Registry)
      const candidate = String(input.authorityCandidate || input.authority || "").trim();
      const regName = String(input.regulationName || "").trim();
      const hay = `${candidate} ${regName}`.toLowerCase();
      const registrySources = (() => {
        try {
          return getAllSourcesWithExtended().map((s) => ({
            key: s.sourceId || s.shortCode || "",
            name: s.authorityName || s.sourceName || "",
            url: s.officialUrl || s.portalUrl || "https://www.indiacode.nic.in",
            jurisdiction: s.jurisdiction || s.jurisdictionLevel || "India",
          }));
        } catch {
          return [];
        }
      })();
      const combined = [...VERIFIED_AUTHORITIES, ...registrySources];
      const matched = combined.find(
        (a) =>
          (a.key && hay.includes(String(a.key).toLowerCase())) ||
          (a.name && a.name.length >= 6 && hay.includes(a.name.toLowerCase().slice(0, 12)))
      );
      return {
        verified: Boolean(matched),
        verifiedAuthority: matched ? matched.name : candidate || "Unverified Authority",
        authorityCode: matched?.key || null,
        jurisdiction: matched?.jurisdiction || input.jurisdiction || "India",
        sourceReferences: matched ? [matched.url] : [],
      };
    }

    // ── GROUP 2: OBLIGATION IDENTIFICATION & INTERPRETATION ─────────────────
    case "GOV_CMP_01": {
      // Regulatory Clause Segmentation Agent (Rule-Based)
      const docText = String(input.documentText || input.text || "").trim();
      const docPrefix = String(input.documentId || "DOC").toUpperCase();
      if (!docText) return { totalClauses: 0, clauses: [] };
      const rawParts = docText
        .split(/(?=(?:Section|Rule|Clause|Regulation|Article)\s+\d+(?:\.\d+)*|\n\s*\d+\.\d+|\n{2,})/i)
        .map((s) => s.trim())
        .filter((s) => s.length > 10);
      const clauses = rawParts.map((text, idx) => {
        const refMatch = text.match(/^((?:Section|Rule|Clause|Regulation|Article)\s+\d+(?:\.\d+)*(?:\([a-z0-9]+\))?)/i);
        return {
          clauseId: `${docPrefix}-CL-${String(idx + 1).padStart(3, "0")}`,
          clauseRef: refMatch ? refMatch[1] : `Clause ${idx + 1}`,
          text,
          wordCount: text.split(/\s+/).length,
        };
      });
      return { totalClauses: clauses.length, clauses };
    }

    case "GOV_CMP_03": {
      // Action Requirement Classification Agent (Rule-Based)
      const obligationText = String(input.obligation || input.obligationStatement || "").trim();
      for (const r of ACTION_TAXONOMY_RULES) {
        if (r.pattern.test(obligationText)) {
          return { actionCategoryId: r.id, actionCategory: r.category, matched: true };
        }
      }
      return { actionCategoryId: "ACT-GENERAL", actionCategory: "Operational Compliance Control", matched: false };
    }

    // ── GROUP 3: APPLICABILITY & ORGANIZATIONAL MAPPING ─────────────────────
    case "GOV_APP_01": {
      // Organizational Applicability Assessment Agent (Goal-Based + Rule-Based)
      const scope = input.obligationScope || {};
      const profile = input.organizationProfile || {};
      const reasons = [];
      let applicable = true;
      let undetermined = false;

      if (scope.industry && profile.industry) {
        if (!String(profile.industry).toLowerCase().includes(String(scope.industry).toLowerCase())) {
          applicable = false;
          reasons.push(`Industry mismatch: obligation targets ${scope.industry}, organization is ${profile.industry}.`);
        } else {
          reasons.push(`Industry match confirmed (${profile.industry}).`);
        }
      }
      if (scope.state && profile.state) {
        if (String(scope.state).toLowerCase() !== String(profile.state).toLowerCase()) {
          applicable = false;
          reasons.push(`State mismatch: obligation applies to ${scope.state}, organization operates in ${profile.state}.`);
        } else {
          reasons.push(`State jurisdiction match confirmed (${profile.state}).`);
        }
      }
      if (typeof scope.minEmployees === "number") {
        if (profile.headcount == null) {
          undetermined = true;
          reasons.push(`Headcount threshold (>= ${scope.minEmployees}) cannot be verified without organization employee count.`);
        } else if (Number(profile.headcount) < scope.minEmployees) {
          applicable = false;
          reasons.push(`Below employee threshold: ${profile.headcount} < ${scope.minEmployees}.`);
        } else {
          reasons.push(`Employee threshold met (${profile.headcount} >= ${scope.minEmployees}).`);
        }
      }

      return {
        decision: !applicable ? "Not Applicable" : undetermined ? "Undetermined" : "Applicable",
        reasons: reasons.length > 0 ? reasons : ["Default statutory applicability based on registered jurisdiction."],
      };
    }

    case "GOV_APP_02": {
      // Process Applicability Evaluation Agent (Goal-Based + Rule-Based)
      const obligationText = String(input.obligation || "").toLowerCase();
      const processes = Array.isArray(input.processes) ? input.processes : [];
      const matchedProcesses = processes.filter((p) => {
        const name = String(typeof p === "string" ? p : p.name || p.processName || "").toLowerCase();
        return name && (obligationText.includes(name) || name.split(/\s+/).some((w) => w.length > 3 && obligationText.includes(w)));
      });
      return {
        processApplicable: matchedProcesses.length > 0,
        matchedProcesses,
        rationale:
          matchedProcesses.length > 0
            ? `Matched ${matchedProcesses.length} active organizational process(es) within obligation scope.`
            : "No organizational process directly matched obligation scope keywords.",
      };
    }

    case "GOV_MAP_001": {
      // Department Mapping Agent (Tool-Based + Rule-Based)
      const text = `${input.obligation || ""} ${input.category || ""} ${input.actAndRule || ""}`;
      for (const d of DEPARTMENT_RULES) {
        if (d.pattern.test(text)) {
          return { departmentId: d.deptId, departmentName: d.department, matchedBy: "rule-taxonomy" };
        }
      }
      return { departmentId: "DEPT-COMP", departmentName: "Compliance & Governance", matchedBy: "default-fallback" };
    }

    case "GOV_MAP_002": {
      // Responsible Role Assignment Agent (Tool-Based + Rule-Based)
      const resolved = resolveRoleJiraMappingForObligation(
        input.setupState || {},
        {
          category: input.department || input.category || "Compliance",
          title: input.obligation || "",
        },
        context.user || null
      );
      return {
        roleId: resolved.responsibleRole || "CO",
        responsibilityType: "Responsible (R)",
        accountableRole: resolved.accountableRole || "CCO",
        reviewerRole: resolved.reviewerRole || "CCO",
        assigneeName: resolved.assigneeName || "Compliance Officer",
        assigneeEmail: resolved.assigneeEmail || "",
      };
    }

    // ── GROUP 4: RISK & EVIDENCE MANAGEMENT ─────────────────────────────────
    case "GOV_RSK_02": {
      // Compliance Risk Likelihood Assessment Agent (Rule-Based)
      const priorIncidents = Number(input.priorIncidents || 0);
      const controlMaturity = String(input.controlStatus || "Partial").toLowerCase();
      const overdueDays = Number(input.overdueDays || 0);
      let score = 2;
      const factors = [];
      if (controlMaturity.includes("none") || controlMaturity.includes("missing")) { score += 2; factors.push("No preventive control (+2)"); }
      else if (controlMaturity.includes("partial") || controlMaturity.includes("manual")) { score += 1; factors.push("Manual/partial control (+1)"); }
      else if (controlMaturity.includes("effective") || controlMaturity.includes("automated")) { score -= 1; factors.push("Effective automated control (-1)"); }
      if (priorIncidents >= 2) { score += 1; factors.push(`${priorIncidents} prior incidents (+1)`); }
      if (overdueDays > 0) { score += 1; factors.push(`Currently overdue by ${overdueDays}d (+1)`); }
      const clamped = Math.max(1, Math.min(5, score));
      return {
        likelihoodScore: clamped,
        scale: "1-5",
        level: clamped >= 5 ? "Almost Certain" : clamped === 4 ? "Likely" : clamped === 3 ? "Possible" : clamped === 2 ? "Unlikely" : "Rare",
        factorBreakdown: factors,
      };
    }

    case "GOV_RSK_03": {
      // Compliance Risk Impact Assessment Agent (Rule-Based)
      const criminalPenalty = Boolean(input.criminalPenalty);
      const licenseRevocation = Boolean(input.licenseRevocation);
      const financialPenaltyInr = Number(input.financialPenaltyInr || 0);
      let score = 2;
      const factors = [];
      if (criminalPenalty || licenseRevocation) {
        score = 5;
        factors.push("Criminal liability or license suspension/stoppage risk (Severity 5)");
      } else if (financialPenaltyInr >= 1000000) {
        score = 4;
        factors.push(`Severe financial penalty exposure >= ₹10L (Severity 4)`);
      } else if (financialPenaltyInr >= 100000) {
        score = 3;
        factors.push(`Moderate financial penalty exposure >= ₹1L (Severity 3)`);
      } else {
        factors.push("Standard administrative/late-fee exposure (Severity 2)");
      }
      return {
        impactScore: score,
        scale: "1-5",
        level: score === 5 ? "Catastrophic" : score === 4 ? "Major" : score === 3 ? "Moderate" : score === 2 ? "Minor" : "Insignificant",
        factorBreakdown: factors,
      };
    }

    case "GOV_EVD_02": {
      // Evidence Matching Agent (Tool-Based + Rule-Based)
      const meta = input.evidenceMetadata || {};
      const mismatches = [];
      if (input.organizationId && meta.organizationId && String(input.organizationId) !== String(meta.organizationId)) {
        mismatches.push("Organization ID mismatch");
      }
      if (input.obligationId && meta.obligationId && String(input.obligationId) !== String(meta.obligationId)) {
        mismatches.push("Obligation ID mismatch");
      }
      if (input.compliancePeriod && meta.compliancePeriod && String(input.compliancePeriod) !== String(meta.compliancePeriod)) {
        mismatches.push(`Compliance period mismatch (expected ${input.compliancePeriod}, got ${meta.compliancePeriod})`);
      }
      return {
        matched: mismatches.length === 0,
        status: mismatches.length === 0 ? "Matched" : "Mismatch",
        mismatches,
        obligationId: input.obligationId || null,
        compliancePeriod: input.compliancePeriod || null,
      };
    }

    // ── GROUP 5: AUDIT & CORRECTIVE ACTION MANAGEMENT ───────────────────────
    case "GOV_AUD_01": {
      // Audit Scope Selection Agent (Goal-Based + Rule-Based)
      const reqScope = input.auditRequest || {};
      const obligations = Array.isArray(input.applicableObligations) ? input.applicableObligations : [];
      const selected = obligations.filter((o) => {
        if (reqScope.department && o.department && String(o.department).toLowerCase() !== String(reqScope.department).toLowerCase()) return false;
        if (reqScope.standard && o.isoStandard && !String(o.isoStandard).toLowerCase().includes(String(reqScope.standard).toLowerCase())) return false;
        if (reqScope.criticality && o.criticality && String(o.criticality).toLowerCase() !== String(reqScope.criticality).toLowerCase()) return false;
        return true;
      });
      return {
        approvedAuditScope: reqScope.title || "Targeted Internal Compliance Audit",
        totalSelected: selected.length,
        obligationIds: selected.map((o) => o.id || o.ruleId || o.templateId).filter(Boolean),
      };
    }

    case "GOV_CAP_02": {
      // Corrective Action Validation Agent (Goal-Based + Rule-Based)
      const rootCause = String(input.rootCause || "").trim();
      const actions = Array.isArray(input.correctiveActions) ? input.correctiveActions : input.correctiveAction ? [input.correctiveAction] : [];
      const gaps = [];
      if (!rootCause || rootCause.length < 10) gaps.push("Validated root cause statement is missing or too brief.");
      if (actions.length === 0) gaps.push("At least one concrete corrective action must be specified.");
      if (!input.owner) gaps.push("Corrective action owner is not assigned.");
      if (!input.targetDate) gaps.push("Target completion date is missing.");
      return {
        adequate: gaps.length === 0,
        validationResult: gaps.length === 0 ? "Adequate" : "Gaps Identified",
        identifiedGaps: gaps,
      };
    }

    // ── GROUP 6: WORKFLOW, COMMUNICATION & MANAGEMENT INTELLIGENCE ──────────
    case "GOV_WKL_01": {
      // Jira Compliance Work Item Agent (Tool-Based)
      const workItem = input.workItem || input;
      const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
      const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
      if (!workItem.complianceName && !workItem.title) {
        return { created: false, error: "workItem.complianceName is required." };
      }
      if (!supabaseUrl || !supabaseKey || context.dryRun) {
        return {
          created: false,
          mode: "dry-run-or-unconfigured",
          previewPayload: {
            projectKey: workItem.projectKey || "GV",
            summary: workItem.complianceName || workItem.title,
            assigneeEmail: workItem.assigneeEmail || "janegracy.int2027g3@gmail.com",
            dueDate: workItem.dueDate || null,
          },
        };
      }
      const res = await fetch(`${supabaseUrl}/functions/v1/jira-compliance-engine`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${supabaseKey}` },
        body: JSON.stringify({
          action: "sync_compliance_schedule",
          companyId: context.companyId || workItem.companyId || "system",
          companyName: workItem.companyName || "Organization",
          defaultAssigneeEmail: workItem.assigneeEmail || "janegracy.int2027g3@gmail.com",
          obligations: [workItem],
        }),
      });
      const j = await res.json().catch(() => ({}));
      const first = Array.isArray(j?.created) ? j.created[0] : null;
      return {
        created: Boolean(res.ok && first?.jiraIssueKey),
        jiraIssueKey: first?.jiraIssueKey || null,
        jiraUrl: first?.jiraIssueKey ? `https://isiwebadmin26.atlassian.net/browse/${first.jiraIssueKey}` : null,
        status: res.ok ? "Synced" : "Failed",
      };
    }

    case "GOV_MGT_002": {
      // Executive Action Prioritization Agent (Goal-Based + Rule-Based)
      const items = Array.isArray(input.items) ? input.items : [];
      const sevWeight = { Critical: 40, High: 30, Medium: 20, Low: 10 };
      const now = Date.now();
      const ranked = items
        .map((it) => {
          const base = sevWeight[it.severity || it.priority] || 15;
          const daysUntil = it.dueDate ? Math.ceil((new Date(it.dueDate).getTime() - now) / (1000 * 60 * 60 * 24)) : 30;
          const urgency = daysUntil < 0 ? 35 : daysUntil <= 7 ? 25 : daysUntil <= 30 ? 15 : 5;
          const depBonus = Number(it.downstreamDependents || 0) * 5;
          const priorityScore = base + urgency + depBonus;
          return {
            id: it.id || it.workItemId || it.title,
            title: it.title || it.complianceName || "Compliance Action",
            priorityScore,
            rationale: `Severity (${base}) + Urgency (${urgency}, ${daysUntil < 0 ? `${Math.abs(daysUntil)}d overdue` : `due in ${daysUntil}d`}) + Dependency impact (${depBonus})`,
          };
        })
        .sort((a, b) => b.priorityScore - a.priorityScore);
      return { totalRanked: ranked.length, rankedActions: ranked };
    }

    default:
      throw new Error(`Agent '${agentId}' is not a Vercel Non-LLM agent.`);
  }
}
