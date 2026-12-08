// api/_handlers/compliance/enquiries.js
// GET, POST & PATCH /api/compliance/enquiries — Expert Compliance Enquiry & Admin Assignment

import crypto from "crypto";
import { getAuthenticatedUser, auditLog } from "../../_lib/auth.js";
import { redis } from "../../_lib/redis.js";
import { writeDualRecord } from "../../_lib/dualStorageService.js";
import { setCorsHeaders, handleOptions, successResponse, errorResponse } from "../../_lib/cors.js";

const VALID_ENQUIRY_STATUSES = [
  "Submitted",
  "Under Review",
  "Assigned",
  "In Progress",
  "Resolved",
  "Closed",
];

const ENQUIRIES_ORG_KEY = (companyId) => `govenics:enquiries:org:${companyId}`;
const ENQUIRIES_ALL_KEY = "govenics:enquiries:all";
const ENQUIRY_ITEM_KEY = (refId) => `govenics:enquiry:item:${refId}`;

export default async function handler(req, res) {
  setCorsHeaders(res, req.headers.origin);
  if (handleOptions(req, res)) return;

  try {
    const user = await getAuthenticatedUser(req);
    if (!user) return errorResponse(res, 401, "Not authenticated.");

    const companyId = user.companyId || user.userId;

    if (req.method === "GET") {
      const isAdmin =
        req.query?.scope === "all" &&
        /admin|super/i.test(String(user.role || user.designation || ""));

      const ids = isAdmin
        ? await redis.smembers(ENQUIRIES_ALL_KEY)
        : await redis.smembers(ENQUIRIES_ORG_KEY(companyId));

      const enquiries = [];
      for (const id of ids || []) {
        const raw = await redis.get(ENQUIRY_ITEM_KEY(id));
        if (raw) {
          enquiries.push(typeof raw === "string" ? JSON.parse(raw) : raw);
        }
      }
      enquiries.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      return successResponse(res, { enquiries, total: enquiries.length });
    }

    if (req.method === "POST") {
      const body = req.body || {};
      const fullName = (body.fullName || user.fullName || "").trim();
      const email = (body.email || user.email || "").trim();
      const contactNumber = (body.contactNumber || user.mobileNumber || "").trim();
      const natureOfEnquiry = (body.natureOfEnquiry || "").trim();
      const description = (body.description || "").trim();

      if (!fullName || !email || !contactNumber || !natureOfEnquiry || !description) {
        return errorResponse(
          res,
          400,
          "Please fill in all required fields: Full Name, Email, Contact Number, Nature of Enquiry, and Description."
        );
      }

      const now = new Date().toISOString();
      const referenceId = `ENQ-${new Date().getFullYear()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

      const record = {
        referenceId,
        companyId,
        userId: user.userId,
        fullName,
        designation: (body.designation || user.designation || "").trim(),
        organizationName: (body.organizationName || user.companyName || "").trim(),
        industry: (body.industry || user.industry || "").trim(),
        location: (body.location || "").trim(),
        email,
        contactNumber,
        complianceCategories: Array.isArray(body.complianceCategories)
          ? body.complianceCategories
          : body.complianceCategory
          ? [body.complianceCategory]
          : [],
        natureOfEnquiry,
        description,
        preferredConsultationDate: body.preferredConsultationDate || null,
        status: "Submitted",
        assignedExpert: null,
        createdAt: now,
        updatedAt: now,
      };

      await redis.set(ENQUIRY_ITEM_KEY(referenceId), JSON.stringify(record));
      if (redis.sadd) {
        await redis.sadd(ENQUIRIES_ORG_KEY(companyId), referenceId);
        await redis.sadd(ENQUIRIES_ALL_KEY, referenceId);
      }

      // Dual-write to Supabase & Google Sheets so Admin App sees the enquiry immediately
      writeDualRecord({
        target: "Consultation_Enquiries",
        supabaseRow: {
          source_record_id: referenceId,
          reference_id: referenceId,
          full_name: record.fullName,
          email: record.email,
          phone: record.contactNumber,
          company: record.organizationName,
          designation: record.designation,
          industry: record.industry,
          location: record.location,
          enquiry_type: record.natureOfEnquiry,
          message: record.description,
          preferred_date: record.preferredConsultationDate,
          status: "Submitted",
          source_timestamp: now,
          updated_at: now,
          raw_payload: record,
        },
        rawBody: record,
      }).catch((err) => {
        console.warn("[enquiries] Dual storage sync warning (non-fatal):", err.message);
      });

      await auditLog(user.userId, "COMPLIANCE_ENQUIRY_SUBMITTED", {
        referenceId,
        companyId,
        natureOfEnquiry,
      });

      return successResponse(res, {
        enquiry: record,
        referenceId,
        message: `Compliance enquiry ${referenceId} submitted successfully.`,
      });
    }

    if (req.method === "PATCH") {
      const { referenceId, status, assignedExpert, assignedExpertEmail, notes } = req.body || {};
      if (!referenceId) return errorResponse(res, 400, "referenceId is required.");

      const raw = await redis.get(ENQUIRY_ITEM_KEY(referenceId));
      if (!raw) return errorResponse(res, 404, `Enquiry '${referenceId}' not found.`);

      const existing = typeof raw === "string" ? JSON.parse(raw) : raw;
      const isAdmin = /admin|super/i.test(String(user.role || user.designation || ""));
      if (existing.companyId !== companyId && !isAdmin) {
        return errorResponse(res, 403, "Not authorised to update this enquiry.");
      }

      if (status && !VALID_ENQUIRY_STATUSES.includes(status)) {
        return errorResponse(res, 400, `Invalid status. Allowed: ${VALID_ENQUIRY_STATUSES.join(", ")}`);
      }

      const now = new Date().toISOString();
      const updated = {
        ...existing,
        status: status || (assignedExpert ? "Assigned" : existing.status),
        assignedExpert: assignedExpert
          ? {
              name: assignedExpert,
              email: assignedExpertEmail || "",
              assignedBy: user.userId,
              notes: notes || "",
              assignedAt: now,
            }
          : existing.assignedExpert,
        updatedAt: now,
      };

      await redis.set(ENQUIRY_ITEM_KEY(referenceId), JSON.stringify(updated));
      return successResponse(res, { enquiry: updated, message: "Enquiry updated." });
    }

    return errorResponse(res, 405, "Method Not Allowed");
  } catch (err) {
    console.error("[compliance/enquiries] Error:", err);
    return errorResponse(res, 500, "Error processing compliance enquiry.");
  }
}
