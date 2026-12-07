// api/_handlers/compliance/audit-trail-manager.js
// Retrieve audit log for a company across all GRC modules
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

export async function handleAuditTrailManager(req, res) {
  const user = await getUser(req);
  if (!user) return res.status(401).json({ success: false, error: "Unauthorized" });

  const companyId = user.companyId || user.userId;
  const method = req.method;

  if (method === "GET") {
    try {
      const events = [];

      // Collect from assessments
      const aIds = await redis.smembers(`grc:assessment:list:${companyId}`);
      for (const id of aIds) {
        const raw = await redis.get(`grc:assessment:${companyId}:${id}`);
        if (!raw) continue;
        const a = typeof raw === "string" ? JSON.parse(raw) : raw;
        for (const trail of (a.auditTrail || [])) {
          events.push({ module: "Assessment", entityId: id, entityName: `Assessment: ${a.regulation || a.department || id.slice(0, 8)}`, ...trail });
        }
      }

      // Collect from gaps
      const gIds = await redis.smembers(`grc:gap:list:${companyId}`);
      for (const id of gIds) {
        const raw = await redis.get(`grc:gap:${companyId}:${id}`);
        if (!raw) continue;
        const g = typeof raw === "string" ? JSON.parse(raw) : raw;
        for (const trail of (g.auditTrail || [])) {
          events.push({ module: "Gap Analysis", entityId: id, entityName: `Gap: ${g.regulation || g.gapType || id.slice(0, 8)}`, ...trail });
        }
      }

      // Collect from risks
      const rIds = await redis.smembers(`grc:risk:list:${companyId}`);
      for (const id of rIds) {
        const raw = await redis.get(`grc:risk:${companyId}:${id}`);
        if (!raw) continue;
        const r = typeof raw === "string" ? JSON.parse(raw) : raw;
        for (const trail of (r.auditTrail || [])) {
          events.push({ module: "Risk Register", entityId: id, entityName: `Risk: ${r.title || id.slice(0, 8)}`, ...trail });
        }
      }

      // Collect from CAPA
      const cIds = await redis.smembers(`grc:capa:list:${companyId}`);
      for (const id of cIds) {
        const raw = await redis.get(`grc:capa:${companyId}:${id}`);
        if (!raw) continue;
        const c = typeof raw === "string" ? JSON.parse(raw) : raw;
        for (const trail of (c.auditTrail || [])) {
          events.push({ module: "CAPA", entityId: id, entityName: `CAPA: ${c.title || id.slice(0, 8)}`, ...trail });
        }
      }

      // Sort by timestamp descending
      events.sort((a, b) => new Date(b.at) - new Date(a.at));

      return res.json({ success: true, events, total: events.length });
    } catch (e) {
      return res.status(500).json({ success: false, error: e.message });
    }
  }

  // POST: add manual audit log entry
  if (method === "POST") {
    const body = req.body || {};
    const eventId = uuid();
    const event = {
      eventId, companyId,
      module: body.module || "Manual",
      entityId: body.entityId || "manual",
      entityName: body.entityName || "Manual Entry",
      action: body.action || "note",
      by: user.fullName || user.email,
      at: new Date().toISOString(),
      note: body.note || ""
    };
    await redis.lpush(`grc:audit:log:${companyId}`, JSON.stringify(event));
    await redis.ltrim(`grc:audit:log:${companyId}`, 0, 999); // keep last 1000 entries
    return res.status(201).json({ success: true, event });
  }

  return res.status(405).json({ success: false, error: "Method not allowed" });
}

