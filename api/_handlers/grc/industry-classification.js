// api/_handlers/grc/industry-classification.js
// GET & POST /api/grc/industry-classification

import { getAuthenticatedUser, auditLog } from "../../_lib/auth.js";
import { redis, KEYS } from "../../_lib/redis.js";
import {
  INDUSTRY_CATALOG,
  classifyOrganizationAndGenerateObligations,
} from "../../_lib/mcaNicClassificationEngine.js";
import { buildChecklistSummary } from "../compliance/generate.js";
import { setCorsHeaders, handleOptions, successResponse, errorResponse } from "../../_lib/cors.js";

const CLASSIFICATION_KEY = (companyId) => `govenics:classification:${companyId}`;

export default async function handler(req, res) {
  setCorsHeaders(res, req.headers.origin);
  if (handleOptions(req, res)) return;

  try {
    const user = await getAuthenticatedUser(req);
    if (!user) return errorResponse(res, 401, "Not authenticated.");

    const companyId = user.companyId || user.userId;

    if (req.method === "GET") {
      const savedRaw = await redis.get(CLASSIFICATION_KEY(companyId));
      const saved = savedRaw
        ? typeof savedRaw === "string"
          ? JSON.parse(savedRaw)
          : savedRaw
        : null;
      return successResponse(res, {
        catalog: INDUSTRY_CATALOG,
        saved,
      });
    }

    if (req.method === "POST") {
      const body = req.body || {};
      if (!body.primaryIndustry) {
        return errorResponse(res, 400, "Primary industry is required.");
      }

      const rawMode = String(body.industryMode || "").toLowerCase();
      const industryMode =
        rawMode === "healthcare" ||
        rawMode === "factory" ||
        rawMode === "other"
          ? rawMode
          : String(body.primaryIndustry || "").toLowerCase().includes("health") ||
              String(body.primaryIndustry || "").toLowerCase().includes("hospital") ||
              String(body.primaryIndustry || "").toLowerCase().includes("diagnostic")
            ? "healthcare"
            : body.isManufacturing ||
                String(body.primaryIndustry || "").toLowerCase().includes("manufactur") ||
                String(body.primaryIndustry || "").toLowerCase().includes("factory")
              ? "factory"
              : "other";

      const facilityClassification =
        industryMode === "healthcare"
          ? body.facilityClassification || body.subIndustry || "private-hospitals"
          : body.facilityClassification || body.subIndustry || "";

      const result = {
        ...classifyOrganizationAndGenerateObligations({
          ...body,
          designation: body.designation || user.designation || "Chief Compliance Officer",
        }),
        industryMode,
        facilityClassification,
      };

      await redis.set(CLASSIFICATION_KEY(companyId), JSON.stringify(result));

      // Sync industryMode & facilityClassification onto company profile in Redis
      try {
        const compRaw = await redis.get(KEYS.company(companyId));
        if (compRaw) {
          const compObj = typeof compRaw === "string" ? JSON.parse(compRaw) : compRaw;
          compObj.industryMode = industryMode;
          compObj.facilityClassification = facilityClassification;
          compObj.industrySector = body.primaryIndustry || compObj.industrySector;
          if (facilityClassification && industryMode === "healthcare") {
            compObj.subIndustry = facilityClassification;
          }
          compObj.updatedAt = new Date().toISOString();
          await redis.set(KEYS.company(companyId), JSON.stringify(compObj));
        }
      } catch (compSyncErr) {
        console.warn("[grc/industry-classification] Company sync warning:", compSyncErr?.message);
      }

      // Optionally sync generated obligations into checklist if requested
      if (body.syncToChecklist) {
        const now = new Date().toISOString();
        const checklist = {
          companyId,
          generatedAt: now,
          generatedBy: user.userId,
          icpProfile: {
            icpKey: result.icp.icpKey,
            icpLabel: result.icp.icpLabel,
            designation: result.icp.designation,
            industrySector: result.classification.primaryMapping.industry,
            subIndustry: result.classification.primaryMapping.subIndustry,
          },
          items: result.obligations,
          totalItems: result.obligations.length,
          summary: buildChecklistSummary(result.obligations, now),
        };
        await redis.set(KEYS.checklist(companyId), JSON.stringify(checklist));
      }

      await auditLog(user.userId, "INDUSTRY_CLASSIFICATION_SAVED", {
        companyId,
        primaryIndustry: result.classification.primaryMapping.industry,
        nic2025Code: result.classification.primaryMapping.nic2025Code,
        mcaCode: result.classification.primaryMapping.mcaCategoryCode,
        obligationsCount: result.obligations.length,
      });

      return successResponse(res, {
        ...result,
        message: "MCA & NIC classification saved and applicable obligations generated.",
      });
    }

    return errorResponse(res, 405, "Method Not Allowed");
  } catch (err) {
    console.error("[grc/industry-classification] Error:", err);
    return errorResponse(res, 500, "Error processing industry classification.");
  }
}
