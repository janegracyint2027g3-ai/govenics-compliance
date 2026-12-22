// src/utils/setupPortalHandoff.ts
// Direct same-tab navigation from GOVENICS Compliance Portal to the standalone Organization Setup Centre app.
// Passes the already-signed-in session context via URL hash (#sso=...) so the Setup app opens directly with zero sign-in screen.

import { getStoredToken, type UserProfile, type CompanyProfile } from "@/context/AuthContext";

export const SETUP_CENTRE_URL = (
  import.meta.env.VITE_SETUP_CENTRE_URL ||
  (import.meta.env.DEV ? "http://localhost:8082" : "https://govenics-setup.vercel.app")
).replace(/\/$/, "");

export function navigateToSetupCentre(
  stepKey?: string,
  session?: { user?: UserProfile | null; company?: CompanyProfile | null }
): void {
  const targetPath = stepKey ? `/${stepKey.replace(/^\/+/, "")}` : "";
  let hashFragment = "";

  try {
    const token = getStoredToken();
    const expiresAt = localStorage.getItem("govenics_jwt_expires_at") || undefined;
    if (token || session?.user || session?.company) {
      const payload = JSON.stringify({
        token: token || undefined,
        expiresAt,
        user: session?.user || null,
        company: session?.company || null,
      });
      const encoded = btoa(unescape(encodeURIComponent(payload)))
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");
      hashFragment = `#sso=${encodeURIComponent(encoded)}`;
    }
  } catch {
    /* fallback to plain direct URL */
  }

  window.location.href = `${SETUP_CENTRE_URL}${targetPath}${hashFragment}`;
}
