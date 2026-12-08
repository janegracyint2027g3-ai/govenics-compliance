// src/components/compliance/ComplianceEnquirySection.tsx
import React, { useState, useEffect, useCallback } from "react";
import { MessageSquarePlus, CheckCircle2, Clock, Send, AlertCircle } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export const COMPLIANCE_DOMAIN_OPTIONS = [
  "Corporate & Business Compliance",
  "Tax & Financial Compliance",
  "Labour & Employment Compliance",
  "Factory & Industrial Compliance",
  "Environmental Compliance",
  "Health & Safety Compliance (EHS)",
  "Fire & Emergency Safety Compliance",
  "Licensing, Registration & Certifications",
  "Industry-Specific Regulatory Compliance",
  "Explosives & Hazardous Materials Compliance",
  "Import, Export & International Trade Compliance",
  "Supply Chain Compliance",
  "Cybersecurity & Data Privacy Compliance",
  "ESG & Sustainability Compliance",
  "Corporate Governance & Board Compliance",
  "Risk Management & Internal Controls",
  "Intellectual Property Compliance",
  "Product Quality & Standards Compliance",
  "Local Authority & Municipal Compliance",
  "Sector-Specific Regulatory Reporting",
];

const NATURE_OF_ENQUIRY_OPTIONS = [
  "Regulatory Clarification",
  "Compliance Gap Assessment",
  "Compliance Audit",
  "Licensing Assistance",
  "Statutory Filing Assistance",
  "Legal and Regulatory Advisory",
  "Risk Assessment",
  "Other",
];

interface EnquiryRecord {
  referenceId: string;
  natureOfEnquiry: string;
  complianceCategories: string[];
  status: string;
  createdAt: string;
  preferredConsultationDate?: string | null;
  assignedExpert?: { name: string } | null;
}

export const ComplianceEnquirySection: React.FC = () => {
  const { user, company } = useAuth();

  const [fullName, setFullName] = useState("");
  const [designation, setDesignation] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [industry, setIndustry] = useState("");
  const [location, setLocation] = useState("");
  const [email, setEmail] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [natureOfEnquiry, setNatureOfEnquiry] = useState(NATURE_OF_ENQUIRY_OPTIONS[0]);
  const [description, setDescription] = useState("");
  const [preferredDate, setPreferredDate] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);

  useEffect(() => {
    setFullName(user?.fullName || "");
    setDesignation(user?.designation || "");
    setOrganizationName(company?.companyName || user?.companyName || "");
    setIndustry(company?.industrySector || user?.industry || "");
    setLocation([company?.city, company?.state, company?.country].filter(Boolean).join(", "));
    setEmail(user?.email || "");
    setContactNumber(user?.mobileNumber || "");
  }, [user, company]);

  const fetchEnquiries = useCallback(async () => {
    try {
      const res = await fetch("/api/compliance/enquiries", { credentials: "include" });
      const json = await res.json();
      if (res.ok && json.success) {
        setEnquiries(json.enquiries || []);
      }
    } catch {
      // non-fatal
    }
  }, []);

  useEffect(() => {
    fetchEnquiries();
  }, [fetchEnquiries]);

  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitSuccess(null);
    setSubmitError(null);

    try {
      const res = await fetch("/api/compliance/enquiries", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          designation,
          organizationName,
          industry,
          location,
          email,
          contactNumber,
          complianceCategories: selectedCategories,
          natureOfEnquiry,
          description,
          preferredConsultationDate: preferredDate || null,
        }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setSubmitSuccess(
          `Enquiry submitted successfully! Reference ID: ${json.referenceId}. Our compliance advisory team will review and assign an expert shortly.`
        );
        setDescription("");
        setSelectedCategories([]);
        setPreferredDate("");
        await fetchEnquiries();
      } else {
        setSubmitError(json.error || "Failed to submit compliance enquiry.");
      }
    } catch (err: any) {
      setSubmitError(err?.message || "Network error submitting enquiry.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div id="compliance-enquiry" className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs text-left space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 text-[#0C2D9C] flex items-center justify-center shrink-0">
            <MessageSquarePlus className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-black text-slate-900 font-heading">
              Need Expert Compliance Assistance?
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Get professional guidance on statutory obligations, regulatory requirements, compliance gaps and audit preparation.
            </p>
          </div>
        </div>
      </div>

      {submitSuccess && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{submitSuccess}</span>
        </div>
      )}

      {submitError && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{submitError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-500 bg-slate-50/40"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Designation</label>
            <input
              type="text"
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
              placeholder="e.g., Compliance Officer"
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-500 bg-slate-50/40"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Organization Name</label>
            <input
              type="text"
              value={organizationName}
              onChange={(e) => setOrganizationName(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-500 bg-slate-50/40"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Industry</label>
            <input
              type="text"
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-500 bg-slate-50/40"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Location</label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="City, State, Country"
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-500 bg-slate-50/40"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Email Address *</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-500 bg-slate-50/40"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Contact Number *</label>
            <input
              type="tel"
              required
              value={contactNumber}
              onChange={(e) => setContactNumber(e.target.value)}
              placeholder="+91 98XXXXXXXX"
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Nature of Enquiry *</label>
            <select
              value={natureOfEnquiry}
              onChange={(e) => setNatureOfEnquiry(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-500 bg-white"
            >
              {NATURE_OF_ENQUIRY_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Preferred Consultation Date (Optional)</label>
            <input
              type="date"
              value={preferredDate}
              onChange={(e) => setPreferredDate(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-600 mb-1.5">
            Compliance Categories (Select one or more)
          </label>
          <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-2.5 rounded-xl border border-slate-200 bg-slate-50/40">
            {COMPLIANCE_DOMAIN_OPTIONS.map((cat) => {
              const active = selectedCategories.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleCategory(cat)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                    active
                      ? "bg-[#0C2D9C] text-white border-[#0C2D9C]"
                      : "bg-white text-slate-700 border-slate-200 hover:border-blue-300"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-600 mb-1">Description of Requirement *</label>
          <textarea
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the statutory obligation, licensing question, audit scope, or regulatory clarification you need..."
            className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-500"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0C2D9C] hover:bg-blue-700 disabled:bg-blue-400 text-white text-xs font-bold shadow-sm transition-colors"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{isSubmitting ? "Submitting Enquiry..." : "Submit Compliance Enquiry"}</span>
          </button>
        </div>
      </form>

      {/* Submitted Enquiries Status Tracker */}
      {enquiries.length > 0 && (
        <div className="pt-4 border-t border-slate-100 space-y-2.5">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-500">
            Your Submitted Compliance Enquiries ({enquiries.length})
          </h4>
          <div className="space-y-2">
            {enquiries.map((enq) => (
              <div
                key={enq.referenceId}
                className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-bold text-[#0C2D9C]">{enq.referenceId}</span>
                    <span className="text-xs font-bold text-slate-900">{enq.natureOfEnquiry}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-2">
                    <Clock className="w-3 h-3" />
                    <span>Submitted {new Date(enq.createdAt).toLocaleDateString()}</span>
                    {enq.assignedExpert?.name && (
                      <span>· Assigned Expert: {enq.assignedExpert.name}</span>
                    )}
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-blue-50 text-[#0C2D9C] border border-blue-200 self-start sm:self-auto">
                  {enq.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
