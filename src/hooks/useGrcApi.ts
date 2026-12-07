// src/hooks/useGrcApi.ts
// Shared fetch hook for GRC API endpoints
import { useState, useCallback } from "react";

export function useGrcApi() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const call = useCallback(async <T>(url: string, options?: RequestInit): Promise<T | null> => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(url, { credentials: "include", headers: { "Content-Type": "application/json" }, ...options });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || `Request failed (${res.status})`);
        return null;
      }
      return json as T;
    } catch (e: any) {
      setError(e.message || "Network error");
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  return { call, loading, error, clearError: () => setError(null) };
}

