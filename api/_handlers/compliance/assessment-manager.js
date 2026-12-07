// api/_handlers/compliance/assessment-manager.js
// Company-wise Compliance Assessment CRUD with full audit trail
import { redis, KEYS } from "../../_lib/redis.js";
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

export async function handleAssessmentManager(req, res) {
  const user = await getUser(req);
  if (!user) return res.status(401).json({ success: false, error: "Unauthorized" });

  const companyId = user.companyId || user.userId;
  const method = req.method;
  const url = req.url || "";

  // GET /api/grc/assessments
  if (method === "GET" && !url.includes("/items")) {
    try {
      const ids = await redis.smembers(`grc:assessment:list:${companyId}`);
      const assessments = [];
      for (const id of ids) {
        const a = await redis.get(`grc:assessment:${companyId}:${id}`);
        if (a) assessments.push(typeof a === "string" ? JSON.parse(a) : a);
      }
      assessments.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      return res.json({ success: true, assessments });
    } catch (e) {
      return res.status(500).json({ success: false, error: e.message });
    }
  }

  // POST /api/grc/assessments
  if (method === "POST") {
    try {
      const body = req.body || {};
      const assessmentId = uuid();
      const now = new Date().toISOString();
      const assessment = {
        assessmentId,
        companyId,
        company: body.company || user.companyName || "",
        businessUnit: body.businessUnit || "",
        department: body.department || "",
        complianceCategory: body.complianceCategory || "",
        regulation: body.regulation || "",
        assessmentPeriod: body.assessmentPeriod || "",
        status: "Draft",
        items: (body.items || []).map(item => ({
          ruleId: item.ruleId || uuid(),
          requirement: item.requirement || "",
          complianceStatus: item.complianceStatus || "Not Assessed",
          assessmentDate: item.assessmentDate || now,
          responsiblePerson: item.responsiblePerson || "",
          assessorName: item.assessorName || user.fullName || "",
          evidenceRefs: item.evidenceRefs || [],
          riskRating: item.riskRating || "Medium",
          comments: item.comments || "",
          correctiveActionRequired: item.correctiveActionRequired || false,
          targetCompletionDate: item.targetCompletionDate || "",
          naJustification: item.naJustification || "",
          naApproved: false,
        })),
        createdBy: user.userId,
        createdByName: user.fullName || user.email,
        createdAt: now,
        updatedAt: now,
        submittedAt: null,
        approvedBy: null,
        approvedAt: null,
        rejectedReason: null,
        auditTrail: [{
          action: "created",
          by: user.fullName || user.email,
          at: now,
          note: "Assessment created as Draft"
        }]
      };

      await redis.set(`grc:assessment:${companyId}:${assessmentId}`, JSON.stringify(assessment));
      await redis.sadd(`grc:assessment:list:${companyId}`, assessmentId);
      return res.status(201).json({ success: true, assessment });
    } catch (e) {
      return res.status(500).json({ success: false, error: e.message });
    }
  }

  // GET /api/grc/assessments/:id
  const idMatch = url.match(/assessments\/([^/?]+)/);
  if (method === "GET" && idMatch) {
    const assessmentId = idMatch[1];
    const raw = await redis.get(`grc:assessment:${companyId}:${assessmentId}`);
    if (!raw) return res.status(404).json({ success: false, error: "Not found" });
    return res.json({ success: true, assessment: typeof raw === "string" ? JSON.parse(raw) : raw });
  }

  // PUT /api/grc/assessments/:id
  if (method === "PUT" && idMatch) {
    const assessmentId = idMatch[1];
    const raw = await redis.get(`grc:assessment:${companyId}:${assessmentId}`);
    if (!raw) return res.status(404).json({ success: false, error: "Not found" });
    const existing = typeof raw === "string" ? JSON.parse(raw) : raw;
    const body = req.body || {};
    const now = new Date().toISOString();

    const statusTransitions = {
      Draft: ["Submitted"],
      Submitted: ["Under Review", "Rejected"],
      "Under Review": ["Approved", "Rejected", "Reassessment"],
      Approved: [],
      Rejected: ["Draft"],
      Reassessment: ["Submitted"],
    };
    const newStatus = body.status || existing.status;
    const allowed = statusTransitions[existing.status] || [];
    if (body.status && body.status !== existing.status && !allowed.includes(newStatus)) {
      return res.status(400).json({ success: false, error: `Cannot transition from ${existing.status} to ${newStatus}` });
    }

    // Merge updates
    const updated = {
      ...existing,
      ...body,
      companyId,
      assessmentId,
      updatedAt: now,
      auditTrail: [
        ...(existing.auditTrail || []),
        {
          action: body.status ? `status_changed_to_${body.status}` : "updated",
          by: user.fullName || user.email,
          at: now,
          note: body.note || "",
          previousStatus: existing.status,
          newStatus: newStatus
        }
      ]
    };

    if (body.status === "Submitted") updated.submittedAt = now;
    if (body.status === "Approved") { updated.approvedBy = user.fullName || user.email; updated.approvedAt = now; }
    if (body.status === "Rejected") updated.rejectedReason = body.rejectedReason || body.note || "";

    await redis.set(`grc:assessment:${companyId}:${assessmentId}`, JSON.stringify(updated));
    return res.json({ success: true, assessment: updated });
  }

  // DELETE /api/grc/assessments/:id
  if (method === "DELETE" && idMatch) {
    const assessmentId = idMatch[1];
    await redis.del(`grc:assessment:${companyId}:${assessmentId}`);
    await redis.srem(`grc:assessment:list:${companyId}`, assessmentId);
    return res.json({ success: true });
  }

  return res.status(405).json({ success: false, error: "Method not allowed" });
}

