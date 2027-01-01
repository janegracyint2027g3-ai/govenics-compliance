// api/_lib/jiraHierarchyService.js
// Direct Jira Cloud REST API v3 3-level Compliance Hierarchy Sync Engine:
//   Level 1: Epic      -> Compliance Function / Domain (e.g., "Taxation & GST", "Licensing", "Biomedical Waste")
//   Level 2: Task      -> Compliance Obligation (role-annotated & role-assigned, parent = Epic)
//   Level 3: Sub-tasks -> Frequency-based Period Sub-tasks (Jan, Feb, ... / Q1-Q4 / H1-H2 / FY Annual, parent = Task)
// Strictly idempotent via deterministic labels + JQL lookup (never creates duplicates).

function getJiraConfig() {
  const baseUrl = (process.env.JIRA_BASE_URL || "").trim().replace(/\/$/, "");
  const projectKey = (process.env.JIRA_PROJECT_KEY || "GV").trim().toUpperCase();
  const email = (process.env.JIRA_EMAIL || "").trim();
  const apiToken = (process.env.JIRA_API_TOKEN || "").trim();
  const enabled = String(process.env.JIRA_SYNC_ENABLED ?? "true").toLowerCase() !== "false";

  if (!baseUrl || !email || !apiToken || !enabled) {
    return null;
  }

  const authHeader = `Basic ${Buffer.from(`${email}:${apiToken}`).toString("base64")}`;
  return { baseUrl, projectKey, email, authHeader };
}

function slugify(str = "", maxLen = 36) {
  return String(str || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, maxLen) || "item";
}

function toAdf(lines = []) {
  return {
    type: "doc",
    version: 1,
    content: lines
      .filter(Boolean)
      .map((line) => ({
        type: "paragraph",
        content: [{ type: "text", text: String(line) }],
      })),
  };
}

function mapPriorityToJira(risk = "Medium") {
  const r = String(risk || "").toLowerCase();
  if (r.includes("critical")) return "Highest";
  if (r.includes("high")) return "High";
  if (r.includes("low")) return "Low";
  return "Medium";
}

/**
 * Generate frequency-based period sub-tasks for a given compliance periodicity.
 * Mirrors Jira tree: Epic (Function) -> Task (Compliance) -> Sub-tasks (Jan, Feb, ... / Q1-Q4 / H1-H2 / FY).
 */
export function buildFrequencyPeriods(periodicity = "Monthly", year = new Date().getFullYear()) {
  const p = String(periodicity || "Monthly").toLowerCase();

  if (p.includes("quarter")) {
    return [
      { key: "q1", label: `Q1 (Apr–Jun ${year})`, dueDate: `${year}-06-25` },
      { key: "q2", label: `Q2 (Jul–Sep ${year})`, dueDate: `${year}-09-25` },
      { key: "q3", label: `Q3 (Oct–Dec ${year})`, dueDate: `${year}-12-25` },
      { key: "q4", label: `Q4 (Jan–Mar ${year + 1})`, dueDate: `${year + 1}-03-25` },
    ];
  }

  if (p.includes("half") || p.includes("semi") || p.includes("6 month")) {
    return [
      { key: "h1", label: `H1 (Apr–Sep ${year})`, dueDate: `${year}-09-25` },
      { key: "h2", label: `H2 (Oct–Mar ${year + 1})`, dueDate: `${year + 1}-03-25` },
    ];
  }

  if (p.includes("annual") || p.includes("year")) {
    return [
      { key: `fy-${year}`, label: `FY ${year}–${String(year + 1).slice(-2)} Annual`, dueDate: `${year + 1}-03-20` },
    ];
  }

  if (p.includes("event") || p.includes("one-time") || p.includes("renewal") || p.includes("once")) {
    return [
      { key: `renewal-${year}`, label: `Renewal / Event Check (${year})`, dueDate: `${year}-12-15` },
    ];
  }

  // Monthly / Weekly / Daily / Ongoing -> Monthly period sub-tasks (Jan .. Dec)
  const months = [
    { key: "jan", label: "Jan", m: "01" },
    { key: "feb", label: "Feb", m: "02" },
    { key: "mar", label: "Mar", m: "03" },
    { key: "apr", label: "Apr", m: "04" },
    { key: "may", label: "May", m: "05" },
    { key: "jun", label: "Jun", m: "06" },
    { key: "jul", label: "Jul", m: "07" },
    { key: "aug", label: "Aug", m: "08" },
    { key: "sep", label: "Sep", m: "09" },
    { key: "oct", label: "Oct", m: "10" },
    { key: "nov", label: "Nov", m: "11" },
    { key: "dec", label: "Dec", m: "12" },
  ];
  return months.map((mo) => ({
    key: `${mo.key}-${year}`,
    label: mo.label,
    dueDate: `${year}-${mo.m}-20`,
  }));
}

async function jiraFetch(cfg, path, options = {}) {
  const res = await fetch(`${cfg.baseUrl}${path}`, {
    ...options,
    headers: {
      Authorization: cfg.authHeader,
      Accept: "application/json",
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

async function resolveProjectIssueTypes(cfg) {
  try {
    const projRes = await jiraFetch(cfg, `/rest/api/3/project/${encodeURIComponent(cfg.projectKey)}`);
    const types = Array.isArray(projRes.data?.issueTypes) ? projRes.data.issueTypes : [];
    const epicType = types.find((t) => /epic/i.test(t.name))?.name || "Epic";
    const taskType = types.find((t) => /^task$/i.test(t.name))?.name || types.find((t) => !t.subtask && !/epic/i.test(t.name))?.name || "Task";
    const subtaskType = types.find((t) => t.subtask)?.name || "Subtask";
    return { epicType, taskType, subtaskType };
  } catch {
    return { epicType: "Epic", taskType: "Task", subtaskType: "Subtask" };
  }
}

async function findIssueByLabel(cfg, label) {
  const jql = `project = "${cfg.projectKey}" AND labels = "${label}" ORDER BY created ASC`;
  const res = await jiraFetch(cfg, `/rest/api/3/search/jql`, {
    method: "POST",
    body: JSON.stringify({ jql, maxResults: 1, fields: ["summary", "status", "issuetype"] }),
  });
  if (res.ok && Array.isArray(res.data?.issues) && res.data.issues.length > 0) {
    return res.data.issues[0];
  }
  return null;
}

async function resolveAccountIdByEmail(cfg, email, cache) {
  const clean = String(email || "").trim().toLowerCase();
  if (!clean) return null;
  if (cache.has(clean)) return cache.get(clean);
  const res = await jiraFetch(cfg, `/rest/api/3/user/search?query=${encodeURIComponent(clean)}&maxResults=1`);
  const accountId = res.ok && Array.isArray(res.data) && res.data[0]?.accountId ? res.data[0].accountId : null;
  cache.set(clean, accountId);
  return accountId;
}

async function createJiraIssue(cfg, fields) {
  const res = await jiraFetch(cfg, `/rest/api/3/issue`, {
    method: "POST",
    body: JSON.stringify({ fields }),
  });
  if (!res.ok) {
    // Retry without priority/assignee if project screen restricts those fields
    if (fields.assignee || fields.priority) {
      const { assignee, priority, ...minimalFields } = fields;
      const retry = await jiraFetch(cfg, `/rest/api/3/issue`, {
        method: "POST",
        body: JSON.stringify({ fields: minimalFields }),
      });
      if (retry.ok) return { ok: true, key: retry.data.key, id: retry.data.id };
      return { ok: false, error: retry.data?.errorMessages?.[0] || JSON.stringify(retry.data?.errors || retry.data) };
    }
    return { ok: false, error: res.data?.errorMessages?.[0] || JSON.stringify(res.data?.errors || res.data) };
  }
  return { ok: true, key: res.data.key, id: res.data.id };
}

/**
 * Sync an array of obligations into Jira as:
 *   Epic (Function/Category) -> Task (Compliance Obligation, role-based) -> Sub-tasks (Frequency periods: Jan, Feb / Q1-Q4 / H1-H2 / FY)
 */
export async function syncComplianceHierarchyToJira({
  companyId,
  companyName,
  industryMode = "other",
  obligations = [],
  year = new Date().getFullYear(),
  maxPeriodsPerTask = 12,
}) {
  const cfg = getJiraConfig();
  if (!cfg) {
    return {
      success: false,
      error: "Jira is not configured on this server (missing JIRA_BASE_URL, JIRA_EMAIL, or JIRA_API_TOKEN).",
    };
  }

  const companyTag = slugify(companyId || companyName || "org", 12);
  const { epicType, taskType, subtaskType } = await resolveProjectIssueTypes(cfg);
  const emailAccountCache = new Map();

  // Group obligations by Compliance Function (Level 1 = Epic)
  const byFunction = new Map();
  for (const ob of obligations) {
    const fnName = String(ob.functionShortName || ob.functionName || ob.department || ob.category || "Compliance").trim();
    if (!byFunction.has(fnName)) byFunction.set(fnName, []);
    byFunction.get(fnName).push(ob);
  }

  const tree = [];
  let createdEpics = 0;
  let reusedEpics = 0;
  let createdTasks = 0;
  let reusedTasks = 0;
  let createdSubtasks = 0;
  let reusedSubtasks = 0;
  const errors = [];

  for (const [fnName, fnObligations] of byFunction.entries()) {
    const fnSlug = slugify(fnName, 24);
    const epicLabel = `gov-epic-${companyTag}-${fnSlug}`;

    // ── Level 1: Epic (Compliance Function) ─────────────────────────────────
    let epicKey = null;
    const existingEpic = await findIssueByLabel(cfg, epicLabel);
    if (existingEpic?.key) {
      epicKey = existingEpic.key;
      reusedEpics += 1;
    } else {
      const epicRes = await createJiraIssue(cfg, {
        project: { key: cfg.projectKey },
        issuetype: { name: epicType },
        summary: fnName,
        description: toAdf([
          `GOVENICS Compliance Function Epic — ${companyName || "Organization"}`,
          `Industry Profile: ${industryMode}`,
          `Total Mapped Obligations: ${fnObligations.length}`,
        ]),
        labels: [epicLabel, "govenics-compliance", `industry-${slugify(industryMode, 16)}`],
      });
      if (!epicRes.ok) {
        errors.push(`Epic "${fnName}": ${epicRes.error}`);
        continue;
      }
      epicKey = epicRes.key;
      createdEpics += 1;
    }

    const epicNode = {
      key: epicKey,
      summary: fnName,
      url: `${cfg.baseUrl}/browse/${epicKey}`,
      tasks: [],
    };

    // ── Level 2: Task (Compliance Obligation under Epic) ────────────────────
    for (const ob of fnObligations) {
      const obId = String(ob.id || ob.templateId || ob.obligationId || ob.complianceName || "ob");
      const obSlug = slugify(obId, 24);
      const taskLabel = `gov-task-${companyTag}-${obSlug}`;
      const rRole = String(ob.responsibleRole || "FO").trim();
      const aRole = String(ob.accountableRole || "CCO").trim();
      const periodicity = String(ob.periodicity || ob.frequency || "Monthly").trim();
      const freqTag = `freq-${slugify(periodicity, 18)}`;
      const roleTagR = `role-R-${slugify(rRole, 18)}`;
      const roleTagA = `role-A-${slugify(aRole, 18)}`;

      const cleanTitle = String(ob.complianceName || ob.title || obId).replace(/^\[R:[^\]]+\]\s*/i, "").trim();
      const taskSummary = `${cleanTitle} [R: ${rRole} · ${periodicity}]`.slice(0, 240);

      let assigneeAccountId = ob.jiraAccountId || null;
      if (!assigneeAccountId && ob.assigneeEmail) {
        assigneeAccountId = await resolveAccountIdByEmail(cfg, ob.assigneeEmail, emailAccountCache);
      }

      let taskKey = null;
      const existingTask = await findIssueByLabel(cfg, taskLabel);
      if (existingTask?.key) {
        taskKey = existingTask.key;
        reusedTasks += 1;
      } else {
        const taskFields = {
          project: { key: cfg.projectKey },
          issuetype: { name: taskType },
          parent: { key: epicKey },
          summary: taskSummary,
          priority: { name: mapPriorityToJira(ob.riskClassification || ob.criticality || ob.priority) },
          description: toAdf([
            `Compliance ID: ${obId}`,
            `Compliance Obligation: ${cleanTitle}`,
            `Statutory Act & Rule: ${ob.actAndRule || ob.legislation || "Applicable Regulation"}`,
            `Frequency / Periodicity: ${periodicity} (${ob.dueRule || "As scheduled"})`,
            `ISO Standard: ${ob.isoStandard || "ISO 37301:2021"}`,
            `Roles (RACI): Responsible = ${rRole} | Accountable = ${aRole}${ob.reviewerRole ? ` | Reviewer = ${ob.reviewerRole}` : ""}`,
            ob.assigneeName ? `Assigned Member: ${ob.assigneeName}${ob.assigneeEmail ? ` (${ob.assigneeEmail})` : ""}` : "",
            ob.evidenceRequirement ? `Required Evidence: ${ob.evidenceRequirement}` : "",
          ]),
          labels: [taskLabel, "govenics-compliance", roleTagR, roleTagA, freqTag, `fn-${fnSlug}`],
          ...(assigneeAccountId ? { assignee: { accountId: assigneeAccountId } } : {}),
        };

        const taskRes = await createJiraIssue(cfg, taskFields);
        if (!taskRes.ok) {
          errors.push(`Task "${cleanTitle}": ${taskRes.error}`);
          continue;
        }
        taskKey = taskRes.key;
        createdTasks += 1;
      }

      const taskNode = {
        key: taskKey,
        summary: taskSummary,
        periodicity,
        responsibleRole: rRole,
        accountableRole: aRole,
        url: `${cfg.baseUrl}/browse/${taskKey}`,
        subtasks: [],
      };

      // ── Level 3: Frequency-Based Period Sub-tasks under Task ──────────────
      const periods = buildFrequencyPeriods(periodicity, year).slice(0, maxPeriodsPerTask);
      for (const per of periods) {
        const subLabel = `gov-sub-${companyTag}-${obSlug}-${slugify(per.key, 14)}`;
        const subSummary = `${per.label} — ${cleanTitle} (R: ${rRole})`.slice(0, 240);

        let subKey = null;
        const existingSub = await findIssueByLabel(cfg, subLabel);
        if (existingSub?.key) {
          subKey = existingSub.key;
          reusedSubtasks += 1;
        } else {
          const subFields = {
            project: { key: cfg.projectKey },
            issuetype: { name: subtaskType },
            parent: { key: taskKey },
            summary: subSummary,
            duedate: per.dueDate,
            priority: { name: mapPriorityToJira(ob.riskClassification || ob.criticality || ob.priority) },
            description: toAdf([
              `Period: ${per.label}`,
              `Parent Compliance: ${cleanTitle} (${obId})`,
              `Frequency: ${periodicity}`,
              `Responsible Role: ${rRole} | Accountable Role: ${aRole}`,
              `Due Date: ${per.dueDate}`,
              ob.evidenceRequirement ? `Evidence to Attach: ${ob.evidenceRequirement}` : "",
            ]),
            labels: [subLabel, "govenics-compliance", roleTagR, freqTag],
            ...(assigneeAccountId ? { assignee: { accountId: assigneeAccountId } } : {}),
          };

          const subRes = await createJiraIssue(cfg, subFields);
          if (!subRes.ok) {
            errors.push(`Subtask "${per.label}" (${cleanTitle}): ${subRes.error}`);
            continue;
          }
          subKey = subRes.key;
          createdSubtasks += 1;
        }

        taskNode.subtasks.push({
          key: subKey,
          label: per.label,
          dueDate: per.dueDate,
          url: `${cfg.baseUrl}/browse/${subKey}`,
        });
      }

      epicNode.tasks.push(taskNode);
    }

    tree.push(epicNode);
  }

  return {
    success: true,
    projectKey: cfg.projectKey,
    jiraBaseUrl: cfg.baseUrl,
    stats: {
      createdEpics,
      reusedEpics,
      createdTasks,
      reusedTasks,
      createdSubtasks,
      reusedSubtasks,
    },
    tree,
    errors,
  };
}
