// api/_handlers/auth/me.js
// GET /api/auth/me — Return current authenticated user & registered company profile

import { getAuthenticatedUser } from "../../_lib/auth.js";
import { redis, KEYS } from "../../_lib/redis.js";
import { getSupabaseAdmin } from "../../_lib/supabase.js";
import { setCorsHeaders, handleOptions, successResponse, errorResponse } from "../../_lib/cors.js";

export async function hydrateCompanyFromSupabase(user) {
  try {
    const supabase = getSupabaseAdmin();
    if (!supabase) return null;

    let row = null;
    if (user?.email) {
      const { data } = await supabase
        .from("registrations")
        .select("*")
        .ilike("business_email", user.email.trim())
        .order("source_timestamp", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (data) row = data;
    }
    if (!row && user?.preferredUserId) {
      const uid = user.preferredUserId.startsWith("@")
        ? user.preferredUserId
        : `@${user.preferredUserId}`;
      const { data } = await supabase
        .from("registrations")
        .select("*")
        .eq("user_id", uid)
        .order("source_timestamp", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (data) row = data;
    }

    if (!row) return null;

    const clean = (v) => (v && v !== "—" ? v : "");
    const ops = clean(row.business_operations)
      ? String(row.business_operations)
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    const effectiveCompanyId = user.companyId || user.userId;
    const company = {
      companyId: effectiveCompanyId,
      ownerId: user.userId,
      companyName: clean(row.company_name),
      officialWebsite: clean(row.official_website),
      country: clean(row.country) || "India",
      state: clean(row.state_region),
      city: clean(row.city),
      industrySector: clean(row.industry_sector),
      subIndustry: clean(row.sub_industry),
      companySize: clean(row.company_size),
      businessOperations: ops,
      businessRegistrationType: clean(row.registration_type),
      mobileNumber: clean(row.mobile_number),
      createdAt: row.source_timestamp || new Date().toISOString(),
    };

    // Cache in Redis for fast subsequent requests
    await redis.set(KEYS.company(effectiveCompanyId), JSON.stringify(company)).catch(() => {});
    return company;
  } catch (err) {
    console.warn("[me] Supabase registration hydration warning:", err.message);
    return null;
  }
}

export default async function handler(req, res) {
  setCorsHeaders(res, req.headers.origin);
  if (handleOptions(req, res)) return;

  if (req.method !== "GET") {
    return errorResponse(res, 405, "Method Not Allowed");
  }

  try {
    const user = await getAuthenticatedUser(req);

    if (!user) {
      return errorResponse(res, 401, "Not authenticated.");
    }

    // Fetch company info from Redis, falling back to Supabase registrations table
    let company = null;
    const lookupCompanyId = user.companyId || user.userId;
    if (lookupCompanyId) {
      const companyRaw = await redis.get(KEYS.company(lookupCompanyId));
      if (companyRaw) {
        company = typeof companyRaw === "string" ? JSON.parse(companyRaw) : companyRaw;
      }
    }

    if (!company || !company.companyName) {
      const hydrated = await hydrateCompanyFromSupabase(user);
      if (hydrated) {
        company = hydrated;
      }
    }

    return successResponse(res, {
      user: {
        userId: user.userId,
        preferredUserId: user.preferredUserId,
        fullName: user.fullName,
        email: user.email,
        mobileNumber: user.mobileNumber || company?.mobileNumber || "",
        companyId: company?.companyId || user.companyId || user.userId,
        designation: user.designation || user.role || "",
        emailVerified: user.emailVerified,
        accountStatus: user.accountStatus,
        createdAt: user.createdAt,
      },
      company: company
        ? {
            companyId: company.companyId,
            companyName: company.companyName,
            officialWebsite: company.officialWebsite,
            country: company.country,
            state: company.state,
            city: company.city,
            industrySector: company.industrySector,
            subIndustry: company.subIndustry,
            industryMode: company.industryMode || null,
            facilityClassification: company.facilityClassification || null,
            employeeCount: company.employeeCount ?? null,
            companySize: company.companySize,
            businessOperations: company.businessOperations,
            businessRegistrationType: company.businessRegistrationType,
          }
        : null,
    });
  } catch (err) {
    console.error("[me] Error:", err);
    return errorResponse(res, 500, "Error fetching user profile.");
  }
}
