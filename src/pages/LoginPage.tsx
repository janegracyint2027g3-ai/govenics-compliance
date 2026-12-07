import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { ShieldCheck, Lock, Mail, Eye, EyeOff, ArrowRight, AlertCircle, ExternalLink } from "lucide-react";

const PUBLIC_SITE_URL =
  import.meta.env.VITE_PUBLIC_SITE_URL || "https://govnics-murex.vercel.app";

export default function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    document.title = "Sign In | GOVENICS Compliance Portal";
    if (isAuthenticated) {
      const from = (location.state as any)?.from?.pathname || "/grc/overview";
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, navigate, location]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!identifier.trim() || !password.trim()) {
      setError("Please enter both your email/user ID and password.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await login(identifier.trim(), password);
      if (!result.success) {
        setError(result.error || "Invalid credentials. Please verify your email/User ID and password.");
      } else {
        const from = (location.state as any)?.from?.pathname || "/grc/overview";
        navigate(from, { replace: true });
      }
    } catch (err: any) {
      setError(err?.message || "Unexpected error during sign in.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-[#E2E8F0] shadow-lg p-8 space-y-6">
        <div className="text-center space-y-2">
          <img src="/logo.png" alt="GOVENICS GRC" className="h-10 mx-auto" />
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-[#0C2D9C] text-[11px] font-bold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>GOVENICS Compliance Portal</span>
          </div>
          <h1 className="text-xl font-extrabold text-[#111827]">Sign in to your GRC Workspace</h1>
          <p className="text-xs text-slate-500">
            Access Compliance Overview, Assessments, Gap Analysis, Risk Register, CAPA &amp; e-Library.
          </p>
        </div>

        {error && (
          <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Email or User ID</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="name@company.com or @userid"
                className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-[#E2E8F0] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                autoComplete="username"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full pl-9 pr-10 py-2.5 text-sm rounded-xl border border-[#E2E8F0] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#0C2D9C] to-[#2563EB] hover:from-[#0A247D] hover:to-[#1D4ED8] text-white text-sm font-bold flex items-center justify-center gap-2 transition-all disabled:opacity-60"
          >
            <span>{isSubmitting ? "Signing In..." : "Sign In to Compliance Portal"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="pt-4 border-t border-[#E2E8F0] flex items-center justify-between text-xs text-slate-500">
          <a href={`${PUBLIC_SITE_URL}/register`} className="text-[#2563EB] font-semibold hover:underline">
            Create Enterprise Account
          </a>
          <a href={PUBLIC_SITE_URL} className="inline-flex items-center gap-1 hover:text-[#0C2D9C]">
            <span>Govenics Site</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>
    </div>
  );
}
