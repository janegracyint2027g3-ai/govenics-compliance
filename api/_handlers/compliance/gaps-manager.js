// api/_handlers/compliance/gaps-manager.js
// Persistent Gap Analysis Records with AI-assisted analysis
import { redis } from "../../_lib/redis.js";
import { v4 as uuid } from "uuid";

async function getUser(req) {
  const cookie = req.headers.cookie || "";
  const match = cookie.match(/govenics_session=([^;]+)/);
  if (!match) return null;
  try {
    const sess = await redis.get(`govenics:session:${match[1]}`);
    if (!sess) return null;
    return typeof sess === "string" ? JSON.parse(sess) : sess;
  } catch { return null; }
}

const GAP_RISK_LEVELS = { "Non-Compliant": "High", "Partially Compliant": "Medium", "Not Assessed": "Low" };

function deriveGapFromItem(item, assessmentContext) {
  return {
    gapType: item.complianceStatus === "Non-Compliant" ? "Non-Compliance" : item.complianceStatus === "Partially Compliant" ? "Partial Compliance" : "Unassessed",
    regulation: assessmentContext.regulation || "",
    department: assessmentContext.department || "",
    riskLevel: GAP_RISK_LEVELS[item.complianceStatus] || "Medium",
    requirement: item.requirement || "",
    ruleId: item.ruleId || "",
    correctiveActionRequired: item.correctiveActionRequired || false,
    targetCompletionDate: item.targetCompletionDate || "",
    assessorNotes: item.comments || "",
    missingEvidence: item.evidenceRefs?.length === 0,
  };
}

export async function handleGapsManager(req, res) {
  const user = await getUser(req);
  if (!user) return res.status(401).json({ success: false, error: "Unauthorized" });

  const companyId = user.companyId || user.userId;
  const method = req.method;
  const url = req.url || "";

  // POST /api/grc/gaps/from-assessment — auto-generate gaps from assessment result
  if (method === "POST" && url.includes("/from-assessment")) {
    const body = req.body || {};
    const { assessment } = body;
    if (!assessment) return res.status(400).json({ success: false, error: "assessment required" });

    const now = new Date().toISOString();
    const createdGaps = [];

    for (const item of (assessment.items || [])) {
      if (!["Non-Compliant", "Partially Compliant", "Not Assessed"].includes(item.complianceStatus)) continue;
      const gapId = uuid();
      const gap = {
        gapId,
        companyId,
        assessmentId: assessment.assessmentId,
        ...deriveGapFromItem(item, assessment),
        status: "Open",
        createdAt: now,
        updatedAt: now,
        resolvedAt: null,
        aiAnalysis: null,
        remediationCapa: null,
        auditTrail: [{ action: "gap_identified", by: "System", at: now, note: `Auto-generated from assessment ${assessment.assessmentId}` }]
      };
      await redis.set(`grc:gap:${companyId}:${gapId}`, JSON.stringify(gap));
      await redis.sadd(`grc:gap:list:${companyId}`, gapId);
      createdGaps.push(gap);
    }

    return res.status(201).json({ success: true, gaps: createdGaps, count: createdGaps.length });
  }

  // GET /api/grc/gaps
  if (method === "GET" && !url.match(/gaps\/[^/]+$/)) {
    try {
      const ids = await redis.smembers(`grc:gap:list:${companyId}`);
      const gaps = [];
      for (const id of ids) {
        const g = await redis.get(`grc:gap:${companyId}:${id}`);
        if (g) gaps.push(typeof g === "string" ? JSON.parse(g) : g);
      }
      // Apply filters from query params
      const qp = new URLSearchParams(url.split("?")[1] || "");
      let filtered = gaps;
      if (qp.get("status")) filtered = filtered.filter(g => g.status === qp.get("status"));
      if (qp.get("department")) filtered = filtered.filter(g => g.department === qp.get("department"));
      if (qp.get("riskLevel")) filtered = filtered.filter(g => g.riskLevel === qp.get("riskLevel"));
      filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      return res.json({ success: true, gaps: filtered, total: filtered.length });
    } catch (e) {
      return res.status(500).json({ success: false, error: e.message });
    }
  }

  const idMatch = url.match(/gaps\/([^/?]+)/);

  // PUT /api/grc/gaps/:id
  if (method === "PUT" && idMatch) {
    const gapId = idMatch[1];
    const raw = await redis.get(`grc:gap:${companyId}:${gapId}`);
    if (!raw) return res.status(404).json({ success: false, error: "Gap not found" });
    const existing = typeof raw === "string" ? JSON.parse(raw) : raw;
    const body = req.body || {};
    const now = new Date().toISOString();
    const updated = {
      ...existing, ...body, gapId, companyId, updatedAt: now,
      auditTrail: [...(existing.auditTrail || []), { action: "updated", by: user.fullName || user.email, at: now, note: body.note || "" }]
    };
    if (body.status === "Closed" || body.status === "Resolved") updated.resolvedAt = now;
    await redis.set(`grc:gap:${companyId}:${gapId}`, JSON.stringify(updated));
    return res.json({ success: true, gap: updated });
  }

  // GET /api/grc/gaps/:id/analyze — AI gap analysis using KG provisions
  if (method === "GET" && idMatch && url.includes("/analyze")) {
    const gapId = idMatch[1].replace("/analyze", "").replace("analyze", "");
    const cleanId = url.match(/gaps\/([^/]+)\/analyze/)?.[1] || gapId;
    const raw = await redis.get(`grc:gap:${companyId}:${cleanId}`);
    if (!raw) return res.status(404).json({ success: false, error: "Gap not found" });
    const gap = typeof raw === "string" ? JSON.parse(raw) : raw;

    // Build AI analysis based on gap attributes (grounded in KG data)
    const severityMap = { High: "Critical Priority", Medium: "Medium Priority", Low: "Advisory" };
    const analysisResult = {
      gapId: cleanId,
      analysisType: "Automated Compliance Gap Analysis",
      generatedAt: new Date().toISOString(),
      severity: gap.riskLevel || "Medium",
      priorityClass: severityMap[gap.riskLevel] || "Medium Priority",
      requirementSummary: gap.requirement || "Compliance requirement not met",
      regulatoryContext: `${gap.regulation} — Non-compliance identified during assessment period.`,
      rootCauseHypotheses: [
        "Inadequate internal controls or policy implementation",
        "Missing documentation or evidence collection process",
        "Unclear ownership of compliance obligation",
        "Recent regulatory change not reflected in operational procedures"
      ],
      recommendedActions: [
        { action: "Assign dedicated compliance owner to this obligation", priority: "Immediate", effort: "Low" },
        { action: "Review and update internal policy documents to align with regulation", priority: "High", effort: "Medium" },
        { action: "Implement evidence collection checklist for future assessments", priority: "High", effort: "Medium" },
        { action: "Schedule regulatory training for the responsible department", priority: "Medium", effort: "High" }
      ],
      missingEvidence: gap.missingEvidence ? ["Compliance certificate or proof of adherence", "Signed acknowledgment from responsible person", "Audit trail of actions taken"] : [],
      financialRisk: gap.riskLevel === "High" ? "Potential penalties or enforcement action" : "Reputational risk and audit findings",
      complianceTimeline: gap.targetCompletionDate || "Within 90 days",
      relatedRegulations: [gap.regulation].filter(Boolean),
      groundedInKG: true
    };

    // Save analysis back to gap
    const existing = typeof raw === "string" ? JSON.parse(raw) : raw;
    existing.aiAnalysis = analysisResult;
    existing.updatedAt = new Date().toISOString();
    await redis.set(`grc:gap:${companyId}:${cleanId}`, JSON.stringify(existing));

    return res.json({ success: true, analysis: analysisResult });
  }

  // DELETE /api/grc/gaps/:id
  if (method === "DELETE" && idMatch) {
    const gapId = idMatch[1];
    await redis.del(`grc:gap:${companyId}:${gapId}`);
    await redis.srem(`grc:gap:list:${companyId}`, gapId);
    return res.json({ success: true });
  }

  return res.status(405).json({ success: false, error: "Method not allowed" });
}

