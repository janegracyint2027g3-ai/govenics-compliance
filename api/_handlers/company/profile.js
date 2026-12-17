// api/company/profile.js
// GET & PUT /api/company/profile — Company profile management

import { getAuthenticatedUser, auditLog } from "../../_lib/auth.js";
import { redis, KEYS } from "../../_lib/redis.js";
import { getSupabaseAdmin } from "../../_lib/supabase.js";
import { setCorsHeaders, handleOptions, successResponse, errorResponse } from "../../_lib/cors.js";

export default async function handler(req, res) {
  setCorsHeaders(res, req.headers.origin);
  if (handleOptions(req, res)) return;

  if (!["GET", "PUT"].includes(req.method)) {
    return errorResponse(res, 405, "Method Not Allowed");
  }

  try {
    const user = await getAuthenticatedUser(req);
    if (!user) return errorResponse(res, 401, "Not authenticated.");

    const effectiveCompanyId = user.companyId || user.userId;

    if (req.method === "GET") {
      const companyRaw = await redis.get(KEYS.company(effectiveCompanyId));
      if (!companyRaw) {
        return errorResponse(res, 404, "Company profile not found.");
      }
      const company = typeof companyRaw === "string" ? JSON.parse(companyRaw) : companyRaw;
      return successResponse(res, { company });
    }

    if (req.method === "PUT") {
      const companyRaw = await redis.get(KEYS.company(effectiveCompanyId));
      const existing = companyRaw
        ? typeof companyRaw === "string"
          ? JSON.parse(companyRaw)
          : companyRaw
        : {
            companyId: effectiveCompanyId,
            ownerId: user.userId,
            companyName: user.companyName || `${user.fullName || "Enterprise"} Organisation`,
            country: "India",
            createdAt: new Date().toISOString(),
          };

      // Validate ownership — company must belong to authenticated user
      if (existing.ownerId && existing.ownerId !== user.userId) {
        return errorResponse(res, 403, "Not authorised to update this company profile.");
      }

      const {
        companyName,
        officialWebsite,
        country,
        state,
        city,
        industrySector,
        subIndustry,
        employeeCount,
        companySize,
        businessOperations,
        businessRegistrationType,
        designation,
        fullName,
      } = req.body || {};

      // Validation
      if (companyName && companyName.trim().length < 2) {
        return errorResponse(res, 400, "Company name must be at least 2 characters.");
      }

      const updated = {
        ...existing,
        companyName: companyName?.trim() || existing.companyName,
        officialWebsite: officialWebsite?.trim() ?? existing.officialWebsite ?? "",
        country: country?.trim() || existing.country || "India",
        state: state?.trim() ?? existing.state ?? "",
        city: city?.trim() ?? existing.city ?? "",
        industrySector: industrySector ?? existing.industrySector ?? "",
        subIndustry: subIndustry ?? existing.subIndustry ?? "",
        employeeCount:
          employeeCount !== undefined && employeeCount !== ""
            ? Number(employeeCount) || employeeCount
            : existing.employeeCount ?? null,
        companySize: companySize ?? existing.companySize ?? "",
        businessOperations: Array.isArray(businessOperations)
          ? businessOperations
          : existing.businessOperations || [],
        businessRegistrationType:
          businessRegistrationType ?? existing.businessRegistrationType ?? "",
        updatedAt: new Date().toISOString(),
      };

      await redis.set(KEYS.company(effectiveCompanyId), JSON.stringify(updated));

      const userRaw = await redis.get(KEYS.user(user.userId));
      if (userRaw) {
        const storedUser = typeof userRaw === "string" ? JSON.parse(userRaw) : userRaw;
        if (fullName !== undefined && String(fullName).trim()) {
          storedUser.fullName = String(fullName).trim();
        }
        if (designation !== undefined) storedUser.designation = String(designation).trim();
        if (updated.companyName) storedUser.companyName = updated.companyName;
        if (updated.industrySector) storedUser.industry = updated.industrySector;
        if (!storedUser.companyId) storedUser.companyId = effectiveCompanyId;
        await redis.set(KEYS.user(user.userId), JSON.stringify(storedUser));
      }

      // Best-effort sync back to Supabase registrations table so future hydrations keep edits
      try {
        const sb = getSupabaseAdmin();
        if (sb && user.email) {
          await sb
            .from("registrations")
            .update({
              company_name: updated.companyName,
              industry_sector: updated.industrySector,
              sub_industry: updated.subIndustry,
              country: updated.country,
              state_region: updated.state,
              city: updated.city,
              company_size: updated.companySize,
              registration_type: updated.businessRegistrationType,
              ...(fullName !== undefined && String(fullName).trim()
                ? { full_name: String(fullName).trim() }
                : {}),
              ...(designation !== undefined ? { designation: String(designation).trim() } : {}),
            })
            .ilike("business_email", user.email.trim());
        }
      } catch {
        // Non-blocking best-effort sync
      }

      await auditLog({
        action: "COMPANY_PROFILE_UPDATED",
        userId: user.userId,
        companyId: effectiveCompanyId,
        details: { companyName: updated.companyName },
      });

      return successResponse(res, { company: updated, message: "Company profile updated." });
    }
  } catch (err) {
    console.error("[company/profile] Error:", err);
    return errorResponse(res, 500, "Error processing company profile request.");
  }
}
