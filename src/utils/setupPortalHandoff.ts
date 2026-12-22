// src/utils/setupPortalHandoff.ts
// Seamless SSO handoff from GOVENICS Compliance Portal to the standalone Organization Setup Centre app.

import { getStoredToken } from "@/context/AuthContext";

export const SETUP_CENTRE_URL = (
  import.meta.env.VITE_SETUP_CENTRE_URL ||
  (import.meta.env.DEV ? "http://localhost:8082" : "https://govenics-setup.vercel.app")
).replace(/\/$/, "");

export async function navigateToSetupCentre(stepKey?: string): Promise<void> {
  const targetPath = stepKey ? `/${stepKey.replace(/^\/+/, "")}` : "/";

  try {
    const token = getStoredToken();
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const resp = await fetch("/api/auth/handoff", {
      method: "POST",
      credentials: "include",
      headers,
      body: JSON.stringify({ targetPath }),
    });
    const data = await resp.json().catch(() => null);
    if (resp.ok && data?.success && data.code) {
      const params = new URLSearchParams({
        code: data.code,
        state: data.state || "",
        next: targetPath,
      });
      window.location.href = `${SETUP_CENTRE_URL}/auth/callback?${params.toString()}`;
      return;
    }
  } catch {
    /* fallback to direct URL below */
  }

  window.location.href = `${SETUP_CENTRE_URL}${targetPath === "/" ? "" : targetPath}`;
}
