// api/_handlers/compliance/evidence-repo-manager.js
// Evidence & Statutory Certification Repository with metadata, Govt Code, and Redis persistence
import { redis } from "../../_lib/redis.js";
import { getAuthenticatedUser } from "../../_lib/auth.js";
import { runEvidenceValidationWorkflow } from "../../_lib/agents/autoAgentOrchestrator.js";
import { v4 as uuid } from "uuid";

export async function handleEvidenceRepoManager(req, res) {
  const user = await getAuthenticatedUser(req);
  if (!user) return res.status(401).json({ success: false, error: "Unauthorized" });

  const companyId = user.companyId || user.userId;
  const method = req.method;
  const url = req.url || "";

  if (method === "GET") {
    try {
      const ids = await redis.smembers(`grc:evidence:list:${companyId}`);
      const items = [];
      for (const id of ids) {
        const raw = await redis.get(`grc:evidence:${companyId}:${id}`);
        if (raw) items.push(typeof raw === "string" ? JSON.parse(raw) : raw);
      }
      items.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
      return res.json({ success: true, evidence: items, total: items.length });
    } catch (e) {
      return res.status(500).json({ success: false, error: e.message });
    }
  }

  if (method === "POST") {
    try {
      const body = req.body || {};
      const evidenceId = uuid();
      const now = new Date().toISOString();
      const item = {
        evidenceId,
        companyId,
        title: body.title || "Untitled Certificate / Evidence",
        certificationCategory: body.certificationCategory || "Central & State Government registrations, licences and certificates",
        govtCode: body.govtCode || "GOV-CMP-001",
        registrationNumber: body.registrationNumber || "",
        issuingAuthority: body.issuingAuthority || "",
        linkedRuleId: body.linkedRuleId || "",
        fileName: body.fileName || "document.pdf",
        fileType: body.fileType || "PDF",
        fileSize: body.fileSize || "—",
        fileDataUrl: body.fileDataUrl || "",
        regulation: body.regulation || "",
        department: body.department || "",
        assessmentId: body.assessmentId || null,
        gapId: body.gapId || null,
        expiryDate: body.expiryDate || "",
        status: body.status || "Pending Review",
        notes: body.notes || "",
        uploadedBy: user.fullName || user.email,
        uploadedAt: now,
      };
      // Automatically invoke Evidence Metadata, Matching & Validation Agents
      const agentValidation = await runEvidenceValidationWorkflow(item, {
        companyId,
        userId: user.userId,
      }).catch(() => null);
      if (agentValidation) {
        item.agentValidation = agentValidation;
      }
      await redis.set(`grc:evidence:${companyId}:${evidenceId}`, JSON.stringify(item));
      await redis.sadd(`grc:evidence:list:${companyId}`, evidenceId);
      return res.status(201).json({ success: true, evidence: item, agentValidation });
    } catch (e) {
      return res.status(500).json({ success: false, error: e.message });
    }
  }

  const idMatch = url.match(/evidence-repo\/([^/?]+)/);
  if (method === "PUT" && idMatch) {
    const evidenceId = idMatch[1];
    const raw = await redis.get(`grc:evidence:${companyId}:${evidenceId}`);
    if (!raw) return res.status(404).json({ success: false, error: "Evidence not found" });
    const existing = typeof raw === "string" ? JSON.parse(raw) : raw;
    const body = req.body || {};
    const updated = {
      ...existing,
      ...body,
      evidenceId,
      companyId,
      reviewedBy: body.status ? (user.fullName || user.email) : existing.reviewedBy,
      reviewedAt: body.status ? new Date().toISOString() : existing.reviewedAt,
    };
    await redis.set(`grc:evidence:${companyId}:${evidenceId}`, JSON.stringify(updated));
    return res.json({ success: true, evidence: updated });
  }

  if (method === "DELETE" && idMatch) {
    const evidenceId = idMatch[1];
    await redis.del(`grc:evidence:${companyId}:${evidenceId}`);
    await redis.srem(`grc:evidence:list:${companyId}`, evidenceId);
    return res.json({ success: true });
  }

  return res.status(405).json({ success: false, error: "Method not allowed" });
}
