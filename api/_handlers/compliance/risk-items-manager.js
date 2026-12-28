// api/_handlers/compliance/risk-items-manager.js
// Persistent Risk Register with 5×5 matrix scoring
import { redis } from "../../_lib/redis.js";
import { runRiskPenaltyWorkflow } from "../../_lib/agents/autoAgentOrchestrator.js";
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

function calculateRisk(likelihood, impact) {
  const score = likelihood * impact;
  let level, color;
  if (score <= 4) { level = "Low"; color = "green"; }
  else if (score <= 9) { level = "Medium"; color = "yellow"; }
  else if (score <= 16) { level = "High"; color = "orange"; }
  else { level = "Critical"; color = "red"; }
  return { score, level, color };
}

export async function handleRiskItemsManager(req, res) {
  const user = await getUser(req);
  if (!user) return res.status(401).json({ success: false, error: "Unauthorized" });

  const companyId = user.companyId || user.userId;
  const method = req.method;
  const url = req.url || "";

  // GET /api/grc/risk-items
  if (method === "GET" && !url.match(/risk-items\/[^/?]+$/)) {
    const ids = await redis.smembers(`grc:risk:list:${companyId}`);
    const items = [];
    for (const id of ids) {
      const r = await redis.get(`grc:risk:${companyId}:${id}`);
      if (r) items.push(typeof r === "string" ? JSON.parse(r) : r);
    }
    // Build heatmap data
    const heatmap = Array.from({ length: 5 }, (_, i) =>
      Array.from({ length: 5 }, (_, j) => ({
        likelihood: i + 1, impact: j + 1, ...calculateRisk(i + 1, j + 1),
        risks: items.filter(r => r.likelihood === i + 1 && r.impact === j + 1).length
      }))
    );
    items.sort((a, b) => (b.riskScore || 0) - (a.riskScore || 0));
    return res.json({ success: true, risks: items, heatmap, total: items.length });
  }

  // POST /api/grc/risk-items
  if (method === "POST") {
    const body = req.body || {};
    const riskId = uuid();
    const now = new Date().toISOString();
    const likelihood = parseInt(body.likelihood) || 3;
    const impact = parseInt(body.impact) || 3;
    const { score, level, color } = calculateRisk(likelihood, impact);
    const risk = {
      riskId, companyId,
      title: body.title || "Untitled Risk",
      description: body.description || "",
      category: body.category || "Compliance",
      department: body.department || "",
      regulation: body.regulation || "",
      gapId: body.gapId || null,
      likelihood, impact,
      riskScore: score, riskLevel: level, riskColor: color,
      residualLikelihood: parseInt(body.residualLikelihood) || likelihood,
      residualImpact: parseInt(body.residualImpact) || impact,
      residualScore: (parseInt(body.residualLikelihood) || likelihood) * (parseInt(body.residualImpact) || impact),
      owner: body.owner || user.fullName || "",
      status: body.status || "Open",
      treatmentStrategy: body.treatmentStrategy || "Mitigate",
      treatmentNotes: body.treatmentNotes || "",
      reviewDate: body.reviewDate || "",
      createdBy: user.userId,
      createdByName: user.fullName || user.email,
      createdAt: now, updatedAt: now,
      auditTrail: [{ action: "created", by: user.fullName || user.email, at: now }]
    };
    // Automatically invoke Risk Identification, Likelihood & Statutory Penalty Agents
    const agentRiskAnalysis = await runRiskPenaltyWorkflow(risk, {
      companyId,
      userId: user.userId,
    }).catch(() => null);
    if (agentRiskAnalysis) {
      risk.agentRiskAnalysis = agentRiskAnalysis;
    }
    await redis.set(`grc:risk:${companyId}:${riskId}`, JSON.stringify(risk));
    await redis.sadd(`grc:risk:list:${companyId}`, riskId);
    return res.status(201).json({ success: true, risk, agentRiskAnalysis });
  }

  const idMatch = url.match(/risk-items\/([^/?]+)/);

  // PUT /api/grc/risk-items/:id
  if (method === "PUT" && idMatch) {
    const riskId = idMatch[1];
    const raw = await redis.get(`grc:risk:${companyId}:${riskId}`);
    if (!raw) return res.status(404).json({ success: false, error: "Risk not found" });
    const existing = typeof raw === "string" ? JSON.parse(raw) : raw;
    const body = req.body || {};
    const now = new Date().toISOString();
    const likelihood = parseInt(body.likelihood) || existing.likelihood;
    const impact = parseInt(body.impact) || existing.impact;
    const { score, level, color } = calculateRisk(likelihood, impact);
    const updated = {
      ...existing, ...body,
      riskId, companyId, likelihood, impact,
      riskScore: score, riskLevel: level, riskColor: color,
      updatedAt: now,
      auditTrail: [...(existing.auditTrail || []), {
        action: "updated", by: user.fullName || user.email, at: now,
        note: body.note || "",
        previousLevel: existing.riskLevel, newLevel: level
      }]
    };
    await redis.set(`grc:risk:${companyId}:${riskId}`, JSON.stringify(updated));
    return res.json({ success: true, risk: updated });
  }

  // DELETE /api/grc/risk-items/:id
  if (method === "DELETE" && idMatch) {
    const riskId = idMatch[1];
    await redis.del(`grc:risk:${companyId}:${riskId}`);
    await redis.srem(`grc:risk:list:${companyId}`, riskId);
    return res.json({ success: true });
  }

  return res.status(405).json({ success: false, error: "Method not allowed" });
}

