import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

const PUBLIC_SITE_URL = (
  import.meta.env.VITE_PUBLIC_SITE_URL || "https://govnics-murex.vercel.app"
).replace(/\/$/, "");

export default function AuthCallbackPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { establishSession, refreshUser } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const calledRef = useRef(false);

  useEffect(() => {
    if (calledRef.current) return;
    calledRef.current = true;
    const code = params.get("code");
    const state = params.get("state");
    const nextParam = params.get("next");

    if (!code) {
      setError("Missing authorization code.");
      return;
    }

    (async () => {
      try {
        const resp = await fetch("/api/auth/exchange-code", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code, state }),
        });
        const data = await resp.json().catch(() => ({}));
        if (!resp.ok || data.success === false) {
          setError(data.error || "Cross-origin authentication failed.");
          return;
        }
        if (data.token && data.user) {
          const exp = data.expiresAt || new Date(Date.now() + 1800 * 1000).toISOString();
          establishSession(data.token, exp, data.user, data.company || null);
        } else {
          await refreshUser();
        }
        const target =
          nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")
            ? nextParam
            : data.next || "/compliance-assessment";
        navigate(target, { replace: true });
      } catch (err: any) {
        setError(err?.message || "Failed to verify authentication handoff.");
      }
    })();
  }, [params, navigate, establishSession, refreshUser]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-md p-8 max-w-md w-full text-center space-y-4">
        <img src="/logo.png" alt="GOVENICS GRC" className="h-10 mx-auto" />
        {error ? (
          <>
            <h1 className="text-lg font-bold text-rose-700">Compliance Handoff Failed</h1>
            <p className="text-xs text-slate-600">{error}</p>
            <a
              href={`${PUBLIC_SITE_URL}/login`}
              className="inline-block px-4 py-2 rounded-xl bg-gradient-to-r from-[#0C2D9C] to-[#4F46E5] text-white text-xs font-semibold"
            >
              Return to GOVENICS Sign In
            </a>
          </>
        ) : (
          <>
            <div className="w-8 h-8 border-4 border-blue-200 border-t-[#0C2D9C] rounded-full animate-spin mx-auto" />
            <h1 className="text-base font-bold text-[#111827]">
              Establishing GOVENICS Compliance Session...
            </h1>
            <p className="text-xs text-slate-500">
              Exchanging single-use authorization code securely.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
