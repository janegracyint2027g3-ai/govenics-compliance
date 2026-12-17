// src/components/compliance/OrganizationProfileBanner.tsx
import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { Building2, Edit3, MapPin, Users, Briefcase, UserCheck, X, CheckCircle2 } from "lucide-react";
import { useAuth, getStoredToken } from "@/context/AuthContext";

interface OrganizationProfileBannerProps {
  onProfileUpdated?: () => void;
}

export const OrganizationProfileBanner: React.FC<OrganizationProfileBannerProps> = ({ onProfileUpdated }) => {
  const { user, company, refreshUser } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [form, setForm] = useState({
    fullName: "",
    designation: "",
    companyName: "",
    industrySector: "",
    subIndustry: "",
    country: "India",
    state: "",
    city: "",
    employeeCount: "",
    companySize: "",
    businessRegistrationType: "",
    officialWebsite: "",
  });

  useEffect(() => {
    setForm({
      fullName: user?.fullName || "",
      designation: user?.designation || "",
      companyName: company?.companyName || user?.companyName || "",
      industrySector: company?.industrySector || user?.industry || "",
      subIndustry: company?.subIndustry || "",
      country: company?.country || "India",
      state: company?.state || "",
      city: company?.city || "",
      employeeCount: company?.employeeCount != null ? String(company.employeeCount) : "",
      companySize: company?.companySize || "",
      businessRegistrationType: company?.businessRegistrationType || "",
      officialWebsite: company?.officialWebsite || "",
    });
  }, [user, company]);

  const locationStr = [company?.city, company?.state, company?.country].filter(Boolean).join(", ");

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setErrorMsg(null);
    setSaveMsg(null);
    try {
      const token = getStoredToken();
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const res = await fetch("/api/company/profile", {
        method: "PUT",
        credentials: "include",
        headers,
        body: JSON.stringify({
          ...form,
          employeeCount: form.employeeCount ? Number(form.employeeCount) : null,
        }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        await refreshUser();
        setSaveMsg("Organization profile updated.");
        onProfileUpdated?.();
        setTimeout(() => {
          setIsEditing(false);
          setSaveMsg(null);
        }, 900);
      } else {
        setErrorMsg(json.error || "Failed to update organization profile.");
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "Network error updating profile.");
    } finally {
      setIsSaving(false);
    }
  };

  const missingBadge = <span className="text-slate-400 font-medium">—</span>;

  return (
    <>
      <div className="relative overflow-hidden bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-xs text-left">
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0C1B3A] via-[#0C2D9C] to-[#2563EB]" />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 pt-0.5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0C2D9C] to-[#2563EB] text-white flex items-center justify-center shrink-0 shadow-xs">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-extrabold text-[#0C1B3A] font-heading">Organization Profile</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-[#0C2D9C] border border-blue-100">
                  Verified ICP Context
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Registered organization &amp; statutory profile calibrated from your account
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsEditing(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-blue-50 text-[#0C2D9C] border border-slate-200 hover:border-blue-200 text-xs font-bold transition-all self-start sm:self-auto"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Edit Profile</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-3.5">
          <div className="bg-gradient-to-b from-slate-50/90 to-white rounded-xl p-3 border border-slate-200/70 hover:border-blue-200 transition-colors">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <UserCheck className="w-3 h-3 text-[#2563EB]" />
              <span>Contact Person</span>
            </div>
            <div className="text-xs font-bold text-[#0C1B3A] mt-1.5 truncate">
              {user?.fullName || missingBadge}
            </div>
            <div className="text-[11px] text-slate-500 truncate mt-0.5">
              {user?.designation || missingBadge}
            </div>
          </div>

          <div className="bg-gradient-to-b from-slate-50/90 to-white rounded-xl p-3 border border-slate-200/70 hover:border-blue-200 transition-colors">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Building2 className="w-3 h-3 text-[#2563EB]" />
              <span>Organization</span>
            </div>
            <div className="text-xs font-bold text-[#0C1B3A] mt-1.5 truncate">
              {company?.companyName || user?.companyName || missingBadge}
            </div>
            <div className="text-[11px] text-slate-500 truncate mt-0.5">
              {company?.businessRegistrationType || "—"}
            </div>
          </div>

          <div className="bg-gradient-to-b from-slate-50/90 to-white rounded-xl p-3 border border-slate-200/70 hover:border-blue-200 transition-colors">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Briefcase className="w-3 h-3 text-[#2563EB]" />
              <span>Industry &amp; Sub-Industry</span>
            </div>
            <div className="text-xs font-bold text-[#0C1B3A] mt-1.5 truncate">
              {company?.industrySector || user?.industry || missingBadge}
            </div>
            <div className="text-[11px] text-slate-500 truncate mt-0.5">
              {company?.subIndustry || missingBadge}
            </div>
          </div>

          <div className="bg-gradient-to-b from-slate-50/90 to-white rounded-xl p-3 border border-slate-200/70 hover:border-blue-200 transition-colors">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <MapPin className="w-3 h-3 text-[#2563EB]" />
              <span>Location</span>
            </div>
            <div className="text-xs font-bold text-[#0C1B3A] mt-1.5 truncate">
              {locationStr || missingBadge}
            </div>
            <div className="text-[11px] text-slate-500 truncate mt-0.5">
              {company?.country || "India"}
            </div>
          </div>

          <div className="bg-gradient-to-b from-slate-50/90 to-white rounded-xl p-3 border border-slate-200/70 hover:border-blue-200 transition-colors col-span-2 sm:col-span-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Users className="w-3 h-3 text-[#2563EB]" />
              <span>Employees &amp; Size</span>
            </div>
            <div className="text-xs font-bold text-[#0C1B3A] mt-1.5 truncate tabular-nums">
              {company?.employeeCount != null
                ? `${company.employeeCount} Employees`
                : company?.companySize
                ? `${company.companySize} Employees`
                : missingBadge}
            </div>
            <div className="text-[11px] text-slate-500 truncate mt-0.5">
              {company?.companySize || missingBadge}
            </div>
          </div>
        </div>
      </div>

      {/* Edit Profile Modal (rendered via Portal to document.body so parent transforms never clip it) */}
      {isEditing &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 text-left max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-base font-black text-slate-900 font-heading">Edit Organization &amp; Role Profile</h3>
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSave} className="space-y-3.5 mt-4">
                {saveMsg && (
                  <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{saveMsg}</span>
                  </div>
                )}
                {errorMsg && (
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold">
                    {errorMsg}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Contact Person Name</label>
                    <input
                      type="text"
                      value={form.fullName}
                      onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                      placeholder="e.g., Dr. Sheth"
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Designation / Role</label>
                    <input
                      type="text"
                      value={form.designation}
                      onChange={(e) => setForm({ ...form, designation: e.target.value })}
                      placeholder="e.g., CEO, CFO, Compliance Officer"
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Organization Name</label>
                    <input
                      type="text"
                      value={form.companyName}
                      onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Business Type</label>
                    <input
                      type="text"
                      value={form.businessRegistrationType}
                      onChange={(e) => setForm({ ...form, businessRegistrationType: e.target.value })}
                      placeholder="e.g., Private Limited, LLP, Public Ltd"
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Industry</label>
                    <input
                      type="text"
                      value={form.industrySector}
                      onChange={(e) => setForm({ ...form, industrySector: e.target.value })}
                      placeholder="e.g., Manufacturing, Healthcare, IT"
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Sub-industry</label>
                    <input
                      type="text"
                      value={form.subIndustry}
                      onChange={(e) => setForm({ ...form, subIndustry: e.target.value })}
                      placeholder="e.g., Fireworks & Explosives, Private Hospitals"
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Country</label>
                    <input
                      type="text"
                      value={form.country}
                      onChange={(e) => setForm({ ...form, country: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">State</label>
                    <input
                      type="text"
                      value={form.state}
                      onChange={(e) => setForm({ ...form, state: e.target.value })}
                      placeholder="e.g., Tamil Nadu, Maharashtra"
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">City</label>
                    <input
                      type="text"
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      placeholder="e.g., Sivakasi, Chennai, Vellore"
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Number of Employees</label>
                    <input
                      type="number"
                      min={1}
                      value={form.employeeCount}
                      onChange={(e) => setForm({ ...form, employeeCount: e.target.value })}
                      placeholder="e.g., 250"
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Organization Size</label>
                    <select
                      value={form.companySize}
                      onChange={(e) => setForm({ ...form, companySize: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-500 bg-white"
                    >
                      <option value="">Select size...</option>
                      <option value="Micro (1-9)">Micro (1-9)</option>
                      <option value="Small (10-49)">Small (10-49)</option>
                      <option value="Medium Enterprise (50-249)">Medium Enterprise (50-249)</option>
                      <option value="Large Enterprise (250-999)">Large Enterprise (250-999)</option>
                      <option value="Enterprise (1000+)">Enterprise (1000+)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Official Website</label>
                    <input
                      type="text"
                      value={form.officialWebsite}
                      onChange={(e) => setForm({ ...form, officialWebsite: e.target.value })}
                      placeholder="https://company.com"
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-xs font-bold"
                  >
                    {isSaving ? "Saving..." : "Save Profile"}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
