// api/_handlers/compliance/remediation-manager.js
// CAPA / Remediation management with company-level isolation
import { redis } from "../../_lib/redis.js";
import { runCapaValidationWorkflow } from "../../_lib/agents/autoAgentOrchestrator.js";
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

const CAPA_STAGES = ["Gap Identified", "CAPA Initiated", "In Progress", "Under Review", "Closed", "Verified"];

export async function handleRemediationManager(req, res) {
  const user = await getUser(req);
  if (!user) return res.status(401).json({ success: false, error: "Unauthorized" });

  const companyId = user.companyId || user.userId;
  const method = req.method;
  const url = req.url || "";

  // GET /api/grc/remediation
  if (method === "GET" && !url.match(/remediation\/[^/?]+$/)) {
    const ids = await redis.smembers(`grc:capa:list:${companyId}`);
    const capas = [];
    for (const id of ids) {
      const c = await redis.get(`grc:capa:${companyId}:${id}`);
      if (c) capas.push(typeof c === "string" ? JSON.parse(c) : c);
    }
    // Check overdue
    const now = new Date();
    for (const c of capas) {
      if (c.targetCompletionDate && !["Closed", "Verified"].includes(c.stage)) {
        c.isOverdue = new Date(c.targetCompletionDate) < now;
        c.daysUntilDue = Math.ceil((new Date(c.targetCompletionDate) - now) / (1000 * 60 * 60 * 24));
      }
    }
    capas.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return res.json({ success: true, capas, total: capas.length });
  }

  // POST /api/grc/remediation
  if (method === "POST") {
    const body = req.body || {};
    const capaId = uuid();
    const now = new Date().toISOString();
    const capa = {
      capaId, companyId,
      title: body.title || "Untitled CAPA",
      description: body.description || "",
      gapId: body.gapId || null,
      riskId: body.riskId || null,
      regulation: body.regulation || "",
      department: body.department || "",
      stage: "Gap Identified",
      priority: body.priority || "High",
      owner: body.owner || user.fullName || "",
      assignedTo: body.assignedTo || user.fullName || "",
      targetCompletionDate: body.targetCompletionDate || "",
      actualCompletionDate: null,
      rootCause: body.rootCause || "",
      correctiveActions: body.correctiveActions || [],
      preventiveActions: body.preventiveActions || [],
      evidenceRequired: body.evidenceRequired || [],
      evidenceProvided: [],
      verificationNotes: "",
      createdBy: user.userId,
      createdByName: user.fullName || user.email,
      createdAt: now, updatedAt: now,
      auditTrail: [{ action: "capa_created", by: user.fullName || user.email, at: now, stage: "Gap Identified" }]
    };
    // Automatically invoke CAPA Root-Cause, Corrective Action Validation & Effectiveness Agents
    const agentCapaReview = await runCapaValidationWorkflow(capa, {
      companyId,
      userId: user.userId,
    }).catch(() => null);
    if (agentCapaReview) {
      capa.agentCapaReview = agentCapaReview;
    }
    await redis.set(`grc:capa:${companyId}:${capaId}`, JSON.stringify(capa));
    await redis.sadd(`grc:capa:list:${companyId}`, capaId);
    return res.status(201).json({ success: true, capa, agentCapaReview });
  }

  const idMatch = url.match(/remediation\/([^/?]+)/);

  // PUT /api/grc/remediation/:id
  if (method === "PUT" && idMatch) {
    const capaId = idMatch[1];
    const raw = await redis.get(`grc:capa:${companyId}:${capaId}`);
    if (!raw) return res.status(404).json({ success: false, error: "CAPA not found" });
    const existing = typeof raw === "string" ? JSON.parse(raw) : raw;
    const body = req.body || {};
    const now = new Date().toISOString();

    // Advance stage
    const newStage = body.stage || existing.stage;
    const stageIndex = CAPA_STAGES.indexOf(newStage);
    const prevIndex = CAPA_STAGES.indexOf(existing.stage);
    if (stageIndex < prevIndex && newStage !== "Gap Identified") {
      return res.status(400).json({ success: false, error: "Cannot move CAPA backwards in workflow" });
    }
    // Cannot close without verification
    if (body.stage === "Closed" && existing.stage !== "Verified" && !body.skipVerification) {
      return res.status(400).json({ success: false, error: "CAPA must be verified before closing" });
    }

    const updated = {
      ...existing, ...body, capaId, companyId, updatedAt: now,
      stage: newStage,
      auditTrail: [...(existing.auditTrail || []), {
        action: body.stage ? `stage_advanced` : "updated",
        by: user.fullName || user.email, at: now,
        note: body.note || "",
        previousStage: existing.stage, newStage
      }]
    };
    if (newStage === "Closed" || newStage === "Verified") updated.actualCompletionDate = now;
    await redis.set(`grc:capa:${companyId}:${capaId}`, JSON.stringify(updated));
    return res.json({ success: true, capa: updated });
  }

  // DELETE /api/grc/remediation/:id
  if (method === "DELETE" && idMatch) {
    const capaId = idMatch[1];
    await redis.del(`grc:capa:${companyId}:${capaId}`);
    await redis.srem(`grc:capa:list:${companyId}`, capaId);
    return res.json({ success: true });
  }

  return res.status(405).json({ success: false, error: "Method not allowed" });
}

