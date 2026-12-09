// src/pages/grc/IndustryClassificationPage.tsx
// Phase 5 & 6 — MCA Industry Classification & NIC 2025/2008 Mapping Engine
import React, { useState, useEffect, useCallback } from "react";
import { Layout } from "@/components/layout/Layout";
import { useAuth } from "@/context/AuthContext";
import { Building2, Sparkles, CheckCircle2, ExternalLink, Layers } from "lucide-react";

export default function IndustryClassificationPage() {
  const { user, company } = useAuth();
  const [catalog, setCatalog] = useState<any[]>([]);
  const [result, setResult] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [form, setForm] = useState({
    companyName: "",
    cinOrLlpin: "",
    entityType: "Private Limited",
    registeredLocation: "",
    operatingStates: "Tamil Nadu",
    primaryIndustry: "Manufacturing",
    secondaryIndustries: [] as string[],
    subIndustry: "",
    businessActivities: "",
    nicCode: "",
    mcaClassification: "",
    employeeCount: "250",
    turnoverRange: "10 Cr - 50 Cr",
    operatingLocationsCount: "1",
    gstRegistrations: "",
    licencesAndPermits: "",
    isManufacturing: true,
    syncToChecklist: true,
  });

  useEffect(() => {
    document.title = "Industry Classification Engine | GOVENICS";
  }, []);

  const loadClassification = useCallback(async () => {
    const res = await fetch("/api/grc/industry-classification", { credentials: "include" });
    if (res.ok) {
      const j = await res.json();
      if (j.success) {
        setCatalog(j.catalog || []);
        if (j.saved) setResult(j.saved);
      }
    }
  }, []);

  useEffect(() => {
    loadClassification();
  }, [loadClassification]);

  useEffect(() => {
    setForm((prev) => ({
      ...prev,
      companyName: prev.companyName || company?.companyName || user?.companyName || "",
      registeredLocation:
        prev.registeredLocation ||
        [company?.city, company?.state, company?.country].filter(Boolean).join(", "),
      operatingStates: prev.operatingStates || company?.state || "Tamil Nadu",
      primaryIndustry: company?.industrySector || prev.primaryIndustry,
      subIndustry: company?.subIndustry || prev.subIndustry,
      businessActivities: (company?.businessOperations || []).join(", ") || prev.businessActivities,
      entityType: company?.businessRegistrationType || prev.entityType,
    }));
  }, [user, company]);

  const toggleSecondary = (ind: string) => {
    setForm((prev) => ({
      ...prev,
      secondaryIndustries: prev.secondaryIndustries.includes(ind)
        ? prev.secondaryIndustries.filter((s) => s !== ind)
        : [...prev.secondaryIndustries, ind],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setToast(null);
    try {
      const res = await fetch("/api/grc/industry-classification", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          operatingStates: form.operatingStates.split(",").map((s) => s.trim()).filter(Boolean),
          businessActivities: form.businessActivities.split(",").map((s) => s.trim()).filter(Boolean),
          gstRegistrations: form.gstRegistrations.split(",").map((s) => s.trim()).filter(Boolean),
          employeeCount: Number(form.employeeCount) || 50,
          operatingLocationsCount: Number(form.operatingLocationsCount) || 1,
        }),
      });
      const j = await res.json();
      if (res.ok && j.success) {
        setResult(j);
        setToast("MCA & NIC classification mapped and obligations generated.");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Layout>
      <div className="min-h-screen bg-slate-50/70 py-6 px-4 sm:px-6 lg:px-8 text-left">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="bg-gradient-to-r from-[#0C1B3A] via-[#0C2D9C] to-[#1D4ED8] text-white rounded-2xl p-6">
            <div className="text-[10px] font-bold uppercase tracking-wider text-blue-200 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5" />
              <span>MCA Company Industrial Classification &amp; NIC 2025 / 2008</span>
            </div>
            <h1 className="text-2xl font-black font-heading mt-1">
              Industry Classification &amp; Applicability Engine
            </h1>
            <p className="text-xs text-blue-100 mt-0.5">
              Separate MCA &amp; NIC 2025/2008 mapping for diversified organisations to generate verified statutory obligations
            </p>
          </div>

          {toast && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{toast}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
            <h2 className="text-sm font-black text-[#0C1B3A]">Classification Registration Form</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Company Name</label>
                <input type="text" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">CIN / LLPIN</label>
                <input type="text" placeholder="e.g., U24292TN2020PTC..." value={form.cinOrLlpin} onChange={(e) => setForm({ ...form, cinOrLlpin: e.target.value })} className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Entity Type</label>
                <select value={form.entityType} onChange={(e) => setForm({ ...form, entityType: e.target.value })} className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white">
                  <option value="Private Limited">Private Limited</option>
                  <option value="Public Limited">Public Limited</option>
                  <option value="One Person Company (OPC)">One Person Company (OPC)</option>
                  <option value="Small Company">Small Company</option>
                  <option value="LLP">LLP</option>
                  <option value="Partnership / Proprietorship">Partnership / Proprietorship</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Registered Location</label>
                <input type="text" value={form.registeredLocation} onChange={(e) => setForm({ ...form, registeredLocation: e.target.value })} className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Operating States (comma-separated)</label>
                <input type="text" value={form.operatingStates} onChange={(e) => setForm({ ...form, operatingStates: e.target.value })} className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Primary Industry</label>
                <select value={form.primaryIndustry} onChange={(e) => setForm({ ...form, primaryIndustry: e.target.value })} className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white">
                  {catalog.map((c) => (
                    <option key={c.industry} value={c.industry}>{c.industry}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Sub-industry</label>
                <input type="text" value={form.subIndustry} onChange={(e) => setForm({ ...form, subIndustry: e.target.value })} placeholder="e.g., Fireworks & Explosives" className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Business Activities</label>
                <input type="text" value={form.businessActivities} onChange={(e) => setForm({ ...form, businessActivities: e.target.value })} placeholder="Manufacturing, Export..." className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">NIC 2025 Code (Optional override)</label>
                <input type="text" value={form.nicCode} onChange={(e) => setForm({ ...form, nicCode: e.target.value })} placeholder="Auto-mapped if blank" className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">MCA Industrial Classification (Optional)</label>
                <input type="text" value={form.mcaClassification} onChange={(e) => setForm({ ...form, mcaClassification: e.target.value })} placeholder="Auto-mapped if blank" className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Number of Employees</label>
                <input type="number" value={form.employeeCount} onChange={(e) => setForm({ ...form, employeeCount: e.target.value })} className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Annual Turnover Range</label>
                <select value={form.turnoverRange} onChange={(e) => setForm({ ...form, turnoverRange: e.target.value })} className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white">
                  <option value="Below 2 Cr">Below ₹2 Cr</option>
                  <option value="2 Cr - 5 Cr">₹2 Cr - ₹5 Cr</option>
                  <option value="5 Cr - 10 Cr">₹5 Cr - ₹10 Cr</option>
                  <option value="10 Cr - 50 Cr">₹10 Cr - ₹50 Cr</option>
                  <option value="50 Cr - 100 Cr">₹50 Cr - ₹100 Cr</option>
                  <option value="Above 100 Cr">Above ₹100 Cr</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Operating Locations Count</label>
                <input type="number" value={form.operatingLocationsCount} onChange={(e) => setForm({ ...form, operatingLocationsCount: e.target.value })} className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">GST Registrations (GSTINs)</label>
                <input type="text" value={form.gstRegistrations} onChange={(e) => setForm({ ...form, gstRegistrations: e.target.value })} placeholder="33AABCU9603R1ZM" className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Licences &amp; Permits</label>
                <input type="text" value={form.licencesAndPermits} onChange={(e) => setForm({ ...form, licencesAndPermits: e.target.value })} placeholder="Factory Licence, PESO..." className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl" />
              </div>
              <div className="flex items-end gap-4 pb-1">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input type="checkbox" checked={form.isManufacturing} onChange={(e) => setForm({ ...form, isManufacturing: e.target.checked })} />
                  <span>Manufacturing Operations</span>
                </label>
              </div>
            </div>

            {/* Secondary Industries for Diversified Organizations */}
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1.5">
                Secondary Industries (Diversified Organisations)
              </label>
              <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-2.5 rounded-xl border border-slate-200 bg-slate-50/50">
                {catalog.map((c) => {
                  const active = form.secondaryIndustries.includes(c.industry);
                  return (
                    <button
                      key={c.industry}
                      type="button"
                      onClick={() => toggleSecondary(c.industry)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                        active ? "bg-[#0C2D9C] text-white border-[#0C2D9C]" : "bg-white text-slate-700 border-slate-200"
                      }`}
                    >
                      {c.industry}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input type="checkbox" checked={form.syncToChecklist} onChange={(e) => setForm({ ...form, syncToChecklist: e.target.checked })} />
                <span>Sync generated obligations to Compliance Register &amp; CCO Workspace</span>
              </label>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0C2D9C] hover:bg-blue-700 text-white text-xs font-bold"
              >
                <Sparkles className="w-4 h-4" />
                <span>{saving ? "Classifying & Generating..." : "Classify & Generate Obligations"}</span>
              </button>
            </div>
          </form>

          {/* Classification Output */}
          {result && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
                <h3 className="text-sm font-black text-[#0C1B3A] flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#2563EB]" />
                  <span>MCA &amp; NIC Classification Hierarchy</span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-[10px] font-bold uppercase text-slate-400">MCA Industrial Category</div>
                    <div className="font-bold text-slate-900 mt-0.5">
                      {result.classification.primaryMapping.mcaCategoryCode} — {result.classification.primaryMapping.mcaCategoryName}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-[10px] font-bold uppercase text-slate-400">NIC 2025 / NIC 2008 Legacy</div>
                    <div className="font-bold text-slate-900 mt-0.5">
                      NIC 2025: {result.classification.primaryMapping.nic2025Code} · NIC 2008: {result.classification.primaryMapping.nic2008LegacyCode}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-[10px] font-bold uppercase text-slate-400">NIC Hierarchy</div>
                    <div className="font-bold text-slate-900 mt-0.5">
                      Sec {result.classification.primaryMapping.hierarchy.nicSection} → Div {result.classification.primaryMapping.hierarchy.division} → Grp {result.classification.primaryMapping.hierarchy.group} → Cls {result.classification.primaryMapping.hierarchy.class} → Sub {result.classification.primaryMapping.hierarchy.subclass}
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
                <h3 className="text-sm font-black text-[#0C1B3A]">
                  Generated Industry-Specific Obligations ({result.obligations?.length || 0})
                </h3>
                <div className="space-y-2.5">
                  {(result.obligations || []).map((ob: any) => (
                    <div key={ob.ruleId} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/40 space-y-1 text-xs">
                      <div className="flex justify-between items-start gap-2">
                        <span className="font-bold text-slate-900">{ob.title}</span>
                        <span className="px-2 py-0.5 rounded bg-blue-50 text-[#0C2D9C] font-bold text-[10px] shrink-0">
                          {ob.priority}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-600">{ob.whyApplies}</div>
                      {ob.sourceUrl && (
                        <a href={ob.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2563EB] hover:underline">
                          <span>{ob.legislation}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
