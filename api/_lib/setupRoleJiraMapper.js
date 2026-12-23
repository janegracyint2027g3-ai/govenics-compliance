// api/_lib/setupRoleJiraMapper.js
// Resolves Organization Setup Centre Roles & Responsibilities (RACI) + Key Persons (Jira Account ID / Email)
// and maps them onto generated compliance obligations and Jira issue payloads.

import { redis } from "./redis.js";

const SETUP_KEY = (companyId) => `gov:setup:centre:${companyId}`;

const FUNCTION_KEYWORDS = [
  { key: "ehs", pattern: /ehs|environment|pollution|spcb|tnpcb|kspcb|mpcb|waste|bmw|biomedical|fire|safety|boiler|hazard/i },
  { key: "labour-hr", pattern: /labour|labor|hr|employment|epf|esic|wage|bonus|gratuity|posh|shops|welfare|holiday|workforce|staff/i },
  { key: "taxation-gst", pattern: /tax|gst|tds|tcs|income tax|profession.*tax|ptrc|ptec|customs|vat|irs|hmrc|fta/i },
  { key: "finance-accounting", pattern: /finance|account|audit|balance sheet|statutory audit|financial/i },
  { key: "corporate-governance", pattern: /corporate|governance|secretarial|mca|roc|board|director|aoc|mgt|companies act|acra|companies house/i },
  { key: "licensing-permits", pattern: /licen|permit|registration|clinical|hospital|cea|kpme|nursing home|fssai|drug|pharmacy|cqc|dha|hcsa|trade/i },
  { key: "data-privacy", pattern: /privacy|dpdp|gdpr|hipaa|pdpa|pdpl|ccpa|medical record|ehr|data protection|confidential/i },
  { key: "it-cybersecurity", pattern: /cyber|cert-in|infosec|it act|iso 27001|information security|network|cloud/i },
  { key: "operations-production", pattern: /factory|factories|dish|production|operation|manufacturing|machinery|ot |icu |clinical care/i },
  { key: "quality-management", pattern: /quality|nabh|nabl|iso 9001|iso 15189|calibration|equipment|bis|isi|metrology/i },
  { key: "supply-chain", pattern: /supply chain|export|import|iec|dgft|logistics|vendor|procurement/i },
  { key: "esg-sustainability", pattern: /esg|sustainab|brsr|carbon|plastic|e-waste/i },
  { key: "legal-regulatory", pattern: /legal|contract|litigation|regulatory|ip |trademark/i },
];

function normalizeKey(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function inferFunctionKey(obligation = {}) {
  if (obligation.functionKey) return String(obligation.functionKey).trim();
  const hay = `${obligation.category || ""} ${obligation.department || ""} ${obligation.title || obligation.complianceName || ""} ${obligation.legislation || obligation.actAndRule || ""}`;
  for (const entry of FUNCTION_KEYWORDS) {
    if (entry.pattern.test(hay)) return entry.key;
  }
  return "legal-regulatory";
}

function roleMatchesPerson(roleCode, person) {
  const role = String(roleCode || "").toLowerCase();
  const statutory = String(person?.statutoryRole || "").toLowerCase();
  const dept = String(person?.departmentName || "").toLowerCase();
  if (!role || (!statutory && !dept)) return false;

  if (role.includes("cco") && (statutory.includes("cco") || statutory.includes("compliance") || statutory.includes("medical superintendent"))) return true;
  if (role.includes("ceo") && (statutory.includes("ceo") || statutory.includes("director") || statutory.includes("occupier"))) return true;
  if (role.includes("ehs") && (statutory.includes("ehs") || statutory.includes("safety") || dept.includes("ehs"))) return true;
  if (role.includes("hr") && (statutory.includes("hr") || statutory.includes("labour") || dept.includes("hr"))) return true;
  if (role.includes("finance") && (statutory.includes("finance") || statutory.includes("tax") || statutory.includes("fco") || dept.includes("finance"))) return true;
  if (role.includes("it") && (statutory.includes("dpo") || statutory.includes("it") || statutory.includes("mrd") || dept.includes("it"))) return true;
  if (role.includes("clinical") && (statutory.includes("nursing") || statutory.includes("clinical") || statutory.includes("ipc") || statutory.includes("pharmacist"))) return true;
  if (role.includes("ia") && statutory.includes("audit")) return true;
  return statutory.includes(role) || dept.includes(role);
}

/**
 * Load the organization's saved Organization Setup Centre state from Redis.
 */
export async function loadOrganizationSetupState(companyId) {
  if (!companyId) return null;
  try {
    const raw = await redis.get(SETUP_KEY(companyId));
    if (!raw) return null;
    return typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch {
    return null;
  }
}

/**
 * Resolve RACI roles + Key Person + Jira Account ID / Email / Labels for a single obligation.
 */
export function resolveRoleJiraMappingForObligation(setupState, obligation = {}, fallbackUser = null) {
  const inferredFnKey = inferFunctionKey(obligation);
  const rolesRaci = Array.isArray(setupState?.rolesRaci) ? setupState.rolesRaci : [];
  const keyPersons = Array.isArray(setupState?.keyPersons) ? setupState.keyPersons : [];
  const departments = Array.isArray(setupState?.departments) ? setupState.departments : [];

  // 1. Match RACI row from Organization Setup Centre
  const normFn = normalizeKey(inferredFnKey);
  const normCat = normalizeKey(obligation.category || obligation.department || "");
  let raciRow =
    rolesRaci.find((r) => normalizeKey(r.functionKey) === normFn) ||
    rolesRaci.find((r) => normCat && (normalizeKey(r.functionName).includes(normCat) || normCat.includes(normalizeKey(r.functionKey)))) ||
    rolesRaci.find((r) => {
      const fnWords = String(r.functionName || "").toLowerCase().split(/\s+/).filter((w) => w.length > 3);
      const hay = `${obligation.category || ""} ${obligation.title || obligation.complianceName || ""}`.toLowerCase();
      return fnWords.some((w) => hay.includes(w));
    }) ||
    null;

  const responsibleRole = raciRow?.responsibleRole || obligation.responsibleRole || obligation.owner || "FO";
  const accountableRole = raciRow?.accountableRole || obligation.accountableRole || "CCO";
  const consultedRole = raciRow?.consultedRole || "LEG";
  const informedRole = raciRow?.informedRole || "CEO";
  const approvalRequired = raciRow ? Boolean(raciRow.approvalRequired) : true;
  const matchedFnKey = raciRow?.functionKey || inferredFnKey;
  const matchedFnName = raciRow?.functionName || obligation.category || obligation.department || "Compliance";

  // 2. Match Responsible Key Person (by functionKeys -> role match -> department head -> primary owner)
  const responsiblePerson =
    keyPersons.find((kp) => Array.isArray(kp.functionKeys) && kp.functionKeys.includes(matchedFnKey)) ||
    keyPersons.find((kp) => roleMatchesPerson(responsibleRole, kp)) ||
    keyPersons.find((kp) => kp.isPrimary) ||
    keyPersons[0] ||
    null;

  const matchedDept =
    departments.find((d) => normalizeKey(d.functionKey) === normalizeKey(matchedFnKey)) ||
    departments.find((d) => normCat && normalizeKey(d.departmentName).includes(normCat)) ||
    null;

  // 3. Match Accountable / Reporter Key Person
  const accountablePerson =
    keyPersons.find((kp) => roleMatchesPerson(accountableRole, kp)) ||
    keyPersons.find((kp) => kp.isPrimary) ||
    null;

  const assigneeName =
    responsiblePerson?.fullName ||
    matchedDept?.headName ||
    fallbackUser?.fullName ||
    responsibleRole;

  const assigneeEmail =
    responsiblePerson?.email ||
    matchedDept?.headEmail ||
    fallbackUser?.email ||
    "";

  const jiraAccountId = String(responsiblePerson?.jiraAccountId || "").trim();

  const reporterName =
    accountablePerson?.fullName ||
    fallbackUser?.fullName ||
    accountableRole;

  const reporterEmail =
    accountablePerson?.email ||
    fallbackUser?.email ||
    "";

  const cleanTag = (v) =>
    String(v || "")
      .replace(/[^a-zA-Z0-9_-]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40);

  const labels = Array.from(
    new Set(
      [
        "govenics-compliance",
        `role-R-${cleanTag(responsibleRole)}`,
        `role-A-${cleanTag(accountableRole)}`,
        `fn-${cleanTag(matchedFnKey)}`,
        approvalRequired ? "approval-gate-required" : null,
      ].filter(Boolean)
    )
  );

  const raciSummary = `R: ${responsibleRole} (${assigneeName}${assigneeEmail ? `, ${assigneeEmail}` : ""}) | A: ${accountableRole} (${reporterName}) | C: ${consultedRole} | I: ${informedRole}${approvalRequired ? " | Approval Gate: Required" : ""}`;

  return {
    mappedFromSetupCentre: Boolean(raciRow || responsiblePerson || matchedDept),
    functionKey: matchedFnKey,
    functionName: matchedFnName,
    department: matchedDept?.departmentName || obligation.department || matchedFnName,
    raciAssignment: {
      responsibleRole,
      accountableRole,
      consultedRole,
      informedRole,
      approvalRequired,
    },
    jiraMapping: {
      assigneeName,
      assigneeEmail,
      jiraAccountId: jiraAccountId || null,
      reporterName,
      reporterEmail,
      responsibleRole,
      accountableRole,
      consultedRole,
      informedRole,
      approvalRequired,
      labels,
      raciSummary,
    },
  };
}
