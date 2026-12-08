// api/_handlers/compliance/dashboard-stats-manager.js
// Executive Dashboard KPIs aggregated from all GRC data
import { redis, KEYS } from "../../_lib/redis.js";
import { getAuthenticatedUser } from "../../_lib/auth.js";

export async function handleDashboardStats(req, res) {
  const user = await getAuthenticatedUser(req);
  if (!user) return res.status(401).json({ success: false, error: "Unauthorized" });

  const companyId = user.companyId || user.userId;

  try {
    // Load all assessments
    const assessmentIds = await redis.smembers(`grc:assessment:list:${companyId}`);
    const assessments = [];
    for (const id of assessmentIds) {
      const a = await redis.get(`grc:assessment:${companyId}:${id}`);
      if (a) assessments.push(typeof a === "string" ? JSON.parse(a) : a);
    }

    // Load all gaps
    const gapIds = await redis.smembers(`grc:gap:list:${companyId}`);
    const gaps = [];
    for (const id of gapIds) {
      const g = await redis.get(`grc:gap:${companyId}:${id}`);
      if (g) gaps.push(typeof g === "string" ? JSON.parse(g) : g);
    }

    // Load all risk items
    const riskIds = await redis.smembers(`grc:risk:list:${companyId}`);
    const risks = [];
    for (const id of riskIds) {
      const r = await redis.get(`grc:risk:${companyId}:${id}`);
      if (r) risks.push(typeof r === "string" ? JSON.parse(r) : r);
    }

    // Load CAPA items (both remediation-manager and legacy keys)
    const capaIds = new Set([
      ...(await redis.smembers(`grc:capa:list:${companyId}`)),
      ...(await redis.smembers(`govenics:capa:${companyId}`)),
    ]);
    const capas = [];
    for (const id of capaIds) {
      const c =
        (await redis.get(`grc:capa:${companyId}:${id}`)) ||
        (await redis.get(`govenics:capa:item:${id}`));
      if (c) capas.push(typeof c === "string" ? JSON.parse(c) : c);
    }

    // Fallback to generated compliance checklist if no assessments exist yet
    if (assessments.length === 0) {
      const checklistRaw = await redis.get(KEYS.checklist(companyId));
      if (checklistRaw) {
        const checklist = typeof checklistRaw === "string" ? JSON.parse(checklistRaw) : checklistRaw;
        if (Array.isArray(checklist.items) && checklist.items.length > 0) {
          assessments.push({
            assessmentId: "checklist-sync",
            department: "Compliance & Legal",
            regulation: checklist.profileSnapshot?.country || "India",
            status: "In Progress",
            items: checklist.items.map((it) => ({
              ruleId: it.ruleId,
              requirement: it.title,
              department: it.category || "Compliance & Legal",
              regulation: it.legislation || "Applicable Regulation",
              complianceStatus:
                (it.status || it.completionStatus) === "Completed"
                  ? "Compliant"
                  : (it.status || it.completionStatus) === "In Progress"
                  ? "In Progress"
                  : (it.status || it.completionStatus) === "Not Applicable"
                  ? "Not Applicable"
                  : "Not Assessed",
            })),
          });
        }
      }
    }

    // Compute KPIs
    const allItems = assessments.flatMap((a) => a.items || []);
    const applicableItems = allItems.filter((i) => i.complianceStatus !== "Not Applicable");
    const totalItems = applicableItems.length;
    const compliantItems = applicableItems.filter((i) => i.complianceStatus === "Compliant").length;
    const inProgressItems = applicableItems.filter((i) => i.complianceStatus === "In Progress").length;
    const weightedScore = compliantItems + inProgressItems * 0.5;
    const complianceRate = totalItems > 0 ? Math.round((weightedScore / totalItems) * 100) : 0;

    const openGaps = gaps.filter(g => g.status === "Open").length;
    const highRiskGaps = gaps.filter(g => g.riskLevel === "High").length;
    const criticalRisks = risks.filter(r => r.riskLevel === "Critical").length;
    const highRisks = risks.filter(r => r.riskLevel === "High").length;
    const openCapas = capas.filter(c => c.status !== "Closed" && c.status !== "Verified").length;
    const overdueCapas = capas.filter(c => {
      if (!c.targetCompletionDate || c.status === "Closed") return false;
      return new Date(c.targetCompletionDate) < new Date();
    }).length;

    // Department breakdown
    const deptMap = {};
    for (const a of assessments) {
      for (const item of (a.items || [])) {
        if (item.complianceStatus === "Not Applicable") continue;
        const dept = item.department || a.department || "General";
        if (!deptMap[dept]) deptMap[dept] = { total: 0, compliant: 0, score: 0 };
        deptMap[dept].total++;
        if (item.complianceStatus === "Compliant") {
          deptMap[dept].compliant++;
          deptMap[dept].score += 1;
        } else if (item.complianceStatus === "In Progress") {
          deptMap[dept].score += 0.5;
        }
      }
    }
    const departmentScores = Object.entries(deptMap).map(([dept, d]) => ({
      department: dept,
      complianceRate: d.total > 0 ? Math.round((d.score / d.total) * 100) : 0,
      total: d.total, compliant: d.compliant
    }));

    // Regulation breakdown
    const regMap = {};
    for (const a of assessments) {
      for (const item of (a.items || [])) {
        if (item.complianceStatus === "Not Applicable") continue;
        const reg = item.regulation || a.regulation || "General";
        if (!regMap[reg]) regMap[reg] = { total: 0, compliant: 0, score: 0 };
        regMap[reg].total++;
        if (item.complianceStatus === "Compliant") {
          regMap[reg].compliant++;
          regMap[reg].score += 1;
        } else if (item.complianceStatus === "In Progress") {
          regMap[reg].score += 0.5;
        }
      }
    }
    const regulationScores = Object.entries(regMap).map(([reg, r]) => ({
      regulation: reg,
      complianceRate: r.total > 0 ? Math.round((r.score / r.total) * 100) : 0,
      total: r.total, compliant: r.compliant
    }));

    // Assessment status breakdown
    const assessmentStatusCount = { Draft: 0, Submitted: 0, "Under Review": 0, Approved: 0, Rejected: 0, Reassessment: 0 };
    for (const a of assessments) assessmentStatusCount[a.status] = (assessmentStatusCount[a.status] || 0) + 1;

    // Risk heatmap summary
    const riskSummary = { Critical: criticalRisks, High: highRisks, Medium: risks.filter(r => r.riskLevel === "Medium").length, Low: risks.filter(r => r.riskLevel === "Low").length };

    return res.json({
      success: true,
      stats: {
        complianceRate,
        totalAssessments: assessments.length,
        totalRequirements: totalItems,
        compliantRequirements: compliantItems,
        openGaps,
        totalGaps: gaps.length,
        highRiskGaps,
        criticalRisks,
        totalRisks: risks.length,
        openCapas,
        overdueCapas,
        totalCapas: capas.length,
        assessmentStatusBreakdown: assessmentStatusCount,
        departmentScores,
        regulationScores,
        riskSummary,
        generatedAt: new Date().toISOString()
      }
    });
  } catch (e) {
    return res.status(500).json({ success: false, error: e.message });
  }
}

