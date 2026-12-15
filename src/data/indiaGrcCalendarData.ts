// src/data/indiaGrcCalendarData.ts
// India GRC FY 2026-27 Compliance Calendar & Implementation Tiers (Parts A, B, C)

export const STANDARD_COMPLIANCE_CYCLE = [
  { step: 1, label: "Identify Obligation", desc: "Map statutory rule to entity, industry & location" },
  { step: 2, label: "Assign Owner (RACI)", desc: "Assign Responsible owner & Reviewer" },
  { step: 3, label: "Execute", desc: "Complete filing, payment, inspection or control" },
  { step: 4, label: "Capture Evidence", desc: "Attach challan, ARN, SRN, or signed minutes" },
  { step: 5, label: "Report / Escalate", desc: "Trigger T-30/T-7/T-1 reminders & overdue escalation" },
  { step: 6, label: "Archive", desc: "Retain immutable audit-ready record" },
];

export type PriorityTierCode = "Priority 1" | "Priority 2" | "Priority 3";

export const PRIORITY_TIER_META: Record<
  PriorityTierCode,
  { title: string; subtitle: string; badgeCls: string }
> = {
  "Priority 1": {
    title: "Priority 1 — Highest Penalty / Interest Exposure",
    subtitle: "GST, TDS, PF/ESI, CTO / Factory / Drug License renewals",
    badgeCls: "bg-rose-100 text-rose-800 border-rose-300",
  },
  "Priority 2": {
    title: "Priority 2 — Criminal / Cancellation Risk",
    subtitle: "PCPNDT, AERB, Biomedical / Hazardous Waste, POSH, PMLA STRs",
    badgeCls: "bg-amber-100 text-amber-900 border-amber-300",
  },
  "Priority 3": {
    title: "Priority 3 — Governance & Readiness",
    subtitle: "MCA filings, SEBI LODR, BRSR, DPDP readiness & internal controls",
    badgeCls: "bg-blue-50 text-[#0C2D9C] border-blue-200",
  },
};

export interface CalendarMonthlyRow {
  compliance: string;
  formActivity: string;
  dueDate: string;
  owner: string;
  priorityTier: PriorityTierCode;
}

export const INDIA_FY2627_MONTHLY: CalendarMonthlyRow[] = [
  { compliance: "GST GSTR-1 (monthly filers)", formActivity: "Invoice-wise outward supplies", dueDate: "11th of next month", owner: "Tax / Finance", priorityTier: "Priority 1" },
  { compliance: "GST GSTR-3B", formActivity: "Summary return + payment", dueDate: "20th of next month", owner: "Tax / Finance", priorityTier: "Priority 1" },
  { compliance: "PF ECR Challan", formActivity: "ECR + payment", dueDate: "15th of next month", owner: "HR / Payroll", priorityTier: "Priority 1" },
  { compliance: "ESI Contribution", formActivity: "Payment", dueDate: "15th of next month", owner: "HR / Payroll", priorityTier: "Priority 1" },
  { compliance: "PT Remittance (most states)", formActivity: "Payment", dueDate: "Varies (often 15th)", owner: "HR / Finance", priorityTier: "Priority 1" },
  { compliance: "TDS Deposit", formActivity: "Challan ITNS-281", dueDate: "7th of next month", owner: "Finance", priorityTier: "Priority 1" },
  { compliance: "TCS Deposit", formActivity: "Challan", dueDate: "7th of next month", owner: "Finance", priorityTier: "Priority 1" },
  { compliance: "STR / CTR to FIU-IND", formActivity: "finnet.gov.in filing", dueDate: "15th of next month", owner: "Compliance", priorityTier: "Priority 2" },
  { compliance: "ECB-2 (if ECB outstanding)", formActivity: "RBI reporting", dueDate: "7th of next month", owner: "Treasury", priorityTier: "Priority 3" },
  { compliance: "Effluent / Emission Monitoring Report", formActivity: "SPCB monthly return", dueDate: "Monthly", owner: "EHS", priorityTier: "Priority 1" },
];

export interface CalendarQuarterlyRow {
  compliance: string;
  formActivity: string;
  q1: string;
  q2: string;
  q3: string;
  q4: string;
  priorityTier: PriorityTierCode;
}

export const INDIA_FY2627_QUARTERLY: CalendarQuarterlyRow[] = [
  { compliance: "TDS Returns", formActivity: "24Q / 26Q / 27Q / 27EQ", q1: "Jul 31", q2: "Oct 31", q3: "Jan 31", q4: "May 31", priorityTier: "Priority 1" },
  { compliance: "Advance Tax", formActivity: "Challan 280 Instalments", q1: "Jun 15", q2: "Sep 15", q3: "Dec 15", q4: "Mar 15", priorityTier: "Priority 1" },
  { compliance: "EPR Quarterly Filings", formActivity: "E-waste / Plastic / Battery", q1: "+1m post Q1", q2: "+1m post Q2", q3: "+1m post Q3", q4: "+1m post Q4", priorityTier: "Priority 2" },
  { compliance: "LODR (listed companies)", formActivity: "Shareholding, results, CG report", q1: "45-60d post Q1", q2: "45-60d post Q2", q3: "45-60d post Q3", q4: "60d post FY", priorityTier: "Priority 3" },
  { compliance: "Reconciliation of Share Capital Audit", formActivity: "Reg 40(9) / PAS-6", q1: "30d post Q1", q2: "30d post Q2", q3: "30d post Q3", q4: "30d post Q4", priorityTier: "Priority 3" },
  { compliance: "Contractor CLRA Principal Employer", formActivity: "Forms XXIV / XXV", q1: "Half-yearly / Qtr", q2: "Half-yearly", q3: "Half-yearly / Qtr", q4: "Half-yearly", priorityTier: "Priority 2" },
];

export interface CalendarAnnualRow {
  compliance: string;
  formActivity: string;
  dueDate: string;
  owner: string;
  priorityTier: PriorityTierCode;
}

export const INDIA_FY2627_ANNUAL: CalendarAnnualRow[] = [
  { compliance: "AOC-4 (Financial Statements)", formActivity: "MCA", dueDate: "Within 30 days of AGM (AGM by Sep 30)", owner: "CS", priorityTier: "Priority 3" },
  { compliance: "MGT-7 / MGT-7A (Annual Return)", formActivity: "MCA", dueDate: "Within 60 days of AGM (by Nov 29)", owner: "CS", priorityTier: "Priority 3" },
  { compliance: "DPT-3 (Deposits Return)", formActivity: "MCA", dueDate: "Jun 30", owner: "CS", priorityTier: "Priority 3" },
  { compliance: "DIR-3 KYC", formActivity: "MCA", dueDate: "Sep 30 (KYC window)", owner: "CS", priorityTier: "Priority 3" },
  { compliance: "LLP Form 11", formActivity: "MCA", dueDate: "May 30", owner: "CS", priorityTier: "Priority 3" },
  { compliance: "GSTR-9 / GSTR-9C", formActivity: "GST annual return & recon", dueDate: "Dec 31", owner: "Tax", priorityTier: "Priority 1" },
  { compliance: "ITR (Companies)", formActivity: "Income tax return", dueDate: "Oct 31 (audit cases)", owner: "Tax", priorityTier: "Priority 1" },
  { compliance: "Tax Audit Report (3CA/3CB-3CD)", formActivity: "Income Tax Sec 44AB", dueDate: "Sep 30", owner: "Auditor", priorityTier: "Priority 1" },
  { compliance: "Environmental Statement (Form V)", formActivity: "SPCB", dueDate: "Sep 30", owner: "EHS", priorityTier: "Priority 2" },
  { compliance: "Hazardous Waste Annual Return", formActivity: "Form 4", dueDate: "Jun 30", owner: "EHS", priorityTier: "Priority 2" },
  { compliance: "Factories Act Annual Return", formActivity: "Forms 20 / 21", dueDate: "Dec 31 (state-specific)", owner: "EHS / HR", priorityTier: "Priority 1" },
  { compliance: "BRSR & BRSR Core", formActivity: "SEBI LODR", dueDate: "With annual report", owner: "ESG / CS", priorityTier: "Priority 3" },
  { compliance: "FLA Return (FDI)", formActivity: "RBI", dueDate: "Jul 15", owner: "Finance", priorityTier: "Priority 3" },
  { compliance: "POSH Annual Report", formActivity: "To District Officer", dueDate: "Jan 31 / per state", owner: "HR", priorityTier: "Priority 2" },
  { compliance: "CTE/CTO, Factory, Drug, Fire NOC, AERB Renewals", formActivity: "Track licence expiry", dueDate: "As per licence cycle (60d prior)", owner: "EHS / Ops", priorityTier: "Priority 1" },
];

export interface CalendarEventRow {
  compliance: string;
  trigger: string;
  statutoryWindow: string;
  priorityTier: PriorityTierCode;
}

export const INDIA_EVENT_BASED: CalendarEventRow[] = [
  { compliance: "FC-GPR (FDI)", trigger: "Allotment to non-resident", statutoryWindow: "30 days", priorityTier: "Priority 3" },
  { compliance: "FC-TRS", trigger: "Transfer of shares (Res <-> Non-Res)", statutoryWindow: "60 days", priorityTier: "Priority 3" },
  { compliance: "Charge Creation (CHG-1)", trigger: "Secured borrowing / charge", statutoryWindow: "30 days", priorityTier: "Priority 3" },
  { compliance: "DIR-12", trigger: "Director appointment / cessation", statutoryWindow: "30 days", priorityTier: "Priority 3" },
  { compliance: "Data Breach (DPDP Act)", trigger: "Personal data breach occurrence", statutoryWindow: "Immediate per rules", priorityTier: "Priority 2" },
  { compliance: "CERT-In Cyber Incident", trigger: "Cyber security incident detection", statutoryWindow: "6 hours", priorityTier: "Priority 2" },
  { compliance: "Reg 30 Disclosure (Listed)", trigger: "Material event occurrence", statutoryWindow: "24 hours", priorityTier: "Priority 3" },
  { compliance: "STR (PMLA)", trigger: "Suspicious transaction detection", statutoryWindow: "As soon as formed", priorityTier: "Priority 2" },
  { compliance: "SH-7 / PAS-3 / MGT-14", trigger: "Capital / Board / Special resolutions", statutoryWindow: "15-30 days", priorityTier: "Priority 3" },
];
