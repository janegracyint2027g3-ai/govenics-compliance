// src/utils/penaltyCalculator.ts
// Deterministic Indian Statutory Penalty Classifier & Running-Basis Accrual Calculator
// Parses real statutory penalty clauses (per-day late fees, interest %, fixed fines, prosecution/closure)
// and classifies Penalty-Bearing vs Without-Penalty (Governance/Internal) compliances.

import type { InterrelatedObligation } from "@/hooks/useInterrelatedCompliance";

export type PenaltyCategory =
  | "Per-Day Running Fee"
  | "Interest & Damages"
  | "Fixed / Statutory Fine"
  | "Prosecution / License Closure"
  | "Without Statutory Penalty";

export type PenaltyType =
  | "Criminal Penalty"
  | "Financial Penalty"
  | "Regulatory & Licensing Penalty"
  | "Operational & Closure Penalty"
  | "Civil & Administrative Penalty"
  | "Director & Officer Liability"
  | "Without Statutory Penalty";

export interface PenaltyTypeMeta {
  type: PenaltyType;
  shortLabel: string;
  description: string;
  examples: string;
  accentHex: string;
}

export const PENALTY_TYPE_METADATA: PenaltyTypeMeta[] = [
  {
    type: "Criminal Penalty",
    shortLabel: "Criminal",
    description: "Imprisonment, criminal prosecution & court cognizance",
    examples: "Jail term, PC-PNDT / Factories / EPA / EPF prosecution",
    accentHex: "#08142E",
  },
  {
    type: "Financial Penalty",
    shortLabel: "Financial",
    description: "Statutory fines, per-day late fees & monetary penalties",
    examples: "₹50–₹5,000/day late fees, fixed fines, crore-level caps",
    accentHex: "#102D78",
  },
  {
    type: "Regulatory & Licensing Penalty",
    shortLabel: "Licensing",
    description: "License revocation, suspension or accreditation withdrawal",
    examples: "CEA / AERB / SPCB / FSSAI / NABH license suspension",
    accentHex: "#1E40AF",
  },
  {
    type: "Operational & Closure Penalty",
    shortLabel: "Closure / Sealing",
    description: "Premises closure, equipment sealing or stop-work orders",
    examples: "USG machine sealing, unit closure, power disconnection",
    accentHex: "#1D4ED8",
  },
  {
    type: "Civil & Administrative Penalty",
    shortLabel: "Civil / Admin",
    description: "Interest, statutory damages, adjudication & ITC disallowance",
    examples: "12%–18% p.a. interest, EPF damages, show-cause notices",
    accentHex: "#2457D6",
  },
  {
    type: "Director & Officer Liability",
    shortLabel: "Officer Liability",
    description: "Personal liability on Occupier, Director or Officer-in-Default",
    examples: "MCA Sec 454, Factories Occupier, Hospital Medical Director",
    accentHex: "#0284C7",
  },
  {
    type: "Without Statutory Penalty",
    shortLabel: "No Penalty (SOP)",
    description: "Internal governance controls, ISO standards & best practices",
    examples: "Zero statutory monetary fine or criminal prosecution",
    accentHex: "#0EA5E9",
  },
];

export interface PenaltyCalculation {
  obligation: InterrelatedObligation;
  hasStatutoryPenalty: boolean;
  penaltyCategory: PenaltyCategory;
  primaryPenaltyType: PenaltyType;
  penaltyTypes: PenaltyType[];
  hasPerDayAccrual: boolean;
  hasProsecutionRisk: boolean;
  hasLicenseSuspensionRisk: boolean;
  dailyRateInr: number;
  baseLateFeeInr: number;
  maxStatutoryFineInr: number;
  overdueDays: number;
  effectiveDelayDays: number; // overdueDays + simulatedExtraDays (when open)
  accruedRunningPenaltyInr: number;
  projected30dPenaltyInr: number;
  calculationBasis: string;
}

const NON_PENALTY_PATTERNS =
  /internal|sop|best practice|advisory|voluntary|sla|customer complaint|conflict of interest|circularity|accreditation non-conformity|clinical misdiagnosis|pre-analytical|invalidation of test/i;

const STATUTORY_PENALTY_PATTERNS =
  /rs\.?|₹|inr|fine|penalty|late fee|u\/s|sec\s*\d+|section\s*\d+|imprisonment|prosecution|closure|sealing|revocation|suspension|interest|damages|compounding|crore|lakh|\/day/i;

function parseIndianAmountToInr(text: string): number {
  // Match patterns like "₹250 Crore", "Rs. 1,00,000", "₹1 Lakh", "Rs. 50,000"
  const croreMatch = text.match(/(?:rs\.?|₹)\s*([\d,.]+)\s*(?:crore|cr)\b/i);
  if (croreMatch) {
    const n = parseFloat(croreMatch[1].replace(/,/g, ""));
    if (!Number.isNaN(n)) return Math.round(n * 10000000);
  }
  const lakhMatch = text.match(/(?:rs\.?|₹)\s*([\d,.]+)\s*(?:lakh|lac)s?\b/i);
  if (lakhMatch) {
    const n = parseFloat(lakhMatch[1].replace(/,/g, ""));
    if (!Number.isNaN(n)) return Math.round(n * 100000);
  }
  const plainMatch = text.match(/(?:rs\.?|₹)\s*([\d,]+)(?!\s*\/\s*day)/i);
  if (plainMatch) {
    const n = parseFloat(plainMatch[1].replace(/,/g, ""));
    if (!Number.isNaN(n) && n >= 500) return Math.round(n);
  }
  return 0;
}

function parsePerDayRateInr(text: string, actAndRule: string): { dailyRateInr: number; basis: string } {
  // Explicit "Rs. 200/day" or "₹100/day"
  const perDayMatch = text.match(/(?:rs\.?|₹)\s*([\d,]+)\s*(?:\/\s*day|per\s*day)/i);
  if (perDayMatch) {
    const rate = parseFloat(perDayMatch[1].replace(/,/g, ""));
    if (!Number.isNaN(rate) && rate > 0) {
      return { dailyRateInr: rate, basis: `₹${rate.toLocaleString("en-IN")}/day statutory late fee` };
    }
  }

  // Known Indian statutory per-day schedules when clause cites the section
  const hay = `${text} ${actAndRule}`.toLowerCase();
  if (/u\/s\s*47|cgst|gstr-?1|gstr-?3b|gstr-?9/.test(hay)) {
    return { dailyRateInr: 50, basis: "₹50/day u/s 47 CGST Act (₹25 CGST + ₹25 SGST)" };
  }
  if (/234e|tds|24q|26q/.test(hay)) {
    return { dailyRateInr: 200, basis: "₹200/day late fee u/s 234E Income Tax Act" };
  }
  if (/mca|roc|aoc-4|mgt-7|u\/s\s*454|companies act/.test(hay)) {
    return { dailyRateInr: 100, basis: "₹100/day additional filing fee (MCA / Companies Act)" };
  }
  if (/epf|esic|provident fund|employees' state insurance/.test(hay)) {
    return { dailyRateInr: 250, basis: "12% p.a. interest + 5%–25% statutory damages (running accrual)" };
  }
  if (/sec\s*15|epa\s*1986|biomedical|bmw|pollution|spcb/.test(hay)) {
    return { dailyRateInr: 5000, basis: "Sec 15 EPA 1986: ₹5,000/day continuing contravention fine" };
  }
  return { dailyRateInr: 0, basis: "" };
}

export function evaluateObligationPenalty(
  o: InterrelatedObligation,
  simulatedExtraDays = 0
): PenaltyCalculation {
  const penaltyText = String(o.penaltyForDelay || "").trim();
  const actText = `${o.actAndRule || ""} ${o.sectionRef || ""}`.trim();
  const combined = `${penaltyText} ${actText}`;

  const isGovernanceOnly =
    (!penaltyText || NON_PENALTY_PATTERNS.test(penaltyText)) &&
    !/(?:rs\.?|₹|u\/s\s*\d+|sec\s*\d+|imprisonment|prosecution|criminal|closure|sealing|suspension|revocation|cancellation|fine|late fee|damages|interest)/i.test(penaltyText);

  const hasStatutoryPenalty = !isGovernanceOnly && STATUTORY_PENALTY_PATTERNS.test(penaltyText);

  const hasProsecutionRisk = /imprisonment|prosecution|criminal|jail|sealing|rigorous|convict/i.test(penaltyText);
  const hasLicenseSuspensionRisk = /closure|revocation|suspension|sealing|cancel|deregistr/i.test(penaltyText);

  const { dailyRateInr, basis: perDayBasis } = hasStatutoryPenalty
    ? parsePerDayRateInr(penaltyText, actText)
    : { dailyRateInr: 0, basis: "" };

  const parsedFine = hasStatutoryPenalty ? parseIndianAmountToInr(penaltyText) : 0;

  // Multi-label statutory penalty type detection
  const penaltyTypes: PenaltyType[] = [];
  if (!hasStatutoryPenalty) {
    penaltyTypes.push("Without Statutory Penalty");
  } else {
    if (/imprisonment|prosecution|criminal|jail|rigorous|convict|cognizance/i.test(penaltyText)) {
      penaltyTypes.push("Criminal Penalty");
    }
    if (
      dailyRateInr > 0 ||
      parsedFine > 0 ||
      /(?:rs\.?|₹|inr|fine|penalty|late fee|crore|lakh|\/day|per day|compounding)/i.test(penaltyText)
    ) {
      penaltyTypes.push("Financial Penalty");
    }
    if (/revocation|suspension|cancel|deregistr|withdraw|licence|license|permit|registration/i.test(penaltyText)) {
      penaltyTypes.push("Regulatory & Licensing Penalty");
    }
    if (/closure|sealing|seal|stop[- ]?work|disconnect|shutdown|prohibit/i.test(penaltyText)) {
      penaltyTypes.push("Operational & Closure Penalty");
    }
    if (/interest|damages|adjudicat|show[- ]?cause|compensation|disallowance|notice|compounding|civil/i.test(penaltyText)) {
      penaltyTypes.push("Civil & Administrative Penalty");
    }
    if (
      /director|occupier|officer|manager|personal|in default|kmp|principal officer|trustee|partner/i.test(combined) ||
      (/u\/s\s*454|companies act|factories act|pc-?pndt|epa\s*1986/i.test(combined) && hasProsecutionRisk)
    ) {
      penaltyTypes.push("Director & Officer Liability");
    }
    // Fallback if statutory penalty matched general legal wording
    if (penaltyTypes.length === 0) {
      penaltyTypes.push("Civil & Administrative Penalty");
    }
  }

  // Primary penalty type by legal severity hierarchy
  const severityOrder: PenaltyType[] = [
    "Criminal Penalty",
    "Operational & Closure Penalty",
    "Regulatory & Licensing Penalty",
    "Director & Officer Liability",
    "Financial Penalty",
    "Civil & Administrative Penalty",
    "Without Statutory Penalty",
  ];
  const primaryPenaltyType: PenaltyType =
    severityOrder.find((t) => penaltyTypes.includes(t)) || "Without Statutory Penalty";

  let penaltyCategory: PenaltyCategory = "Without Statutory Penalty";
  if (hasStatutoryPenalty) {
    if (dailyRateInr > 0) {
      penaltyCategory = /interest|damages/i.test(penaltyText) && !/\/day|per day/i.test(penaltyText)
        ? "Interest & Damages"
        : "Per-Day Running Fee";
    } else if (hasProsecutionRisk || hasLicenseSuspensionRisk) {
      penaltyCategory = "Prosecution / License Closure";
    } else {
      penaltyCategory = "Fixed / Statutory Fine";
    }
  }

  const overdueDays = o.overdue ? Math.max(1, Math.abs(o.daysUntilDue || 0)) : 0;
  const isCompleted = o.status === "Completed";
  const effectiveDelayDays = isCompleted
    ? 0
    : overdueDays + (simulatedExtraDays > 0 ? simulatedExtraDays : 0);

  // Base late fee applies once overdue/delayed on fixed-fine items without a per-day rate
  const baseLateFeeInr =
    hasStatutoryPenalty && dailyRateInr === 0 && parsedFine > 0
      ? Math.min(parsedFine, 250000) // Conservative initial statutory notice estimate capped for running view
      : 0;

  let accruedRunningPenaltyInr = 0;
  if (hasStatutoryPenalty && !isCompleted && effectiveDelayDays > 0) {
    if (dailyRateInr > 0) {
      accruedRunningPenaltyInr = dailyRateInr * effectiveDelayDays;
      if (parsedFine > 0 && accruedRunningPenaltyInr > parsedFine) {
        accruedRunningPenaltyInr = parsedFine;
      }
    } else if (baseLateFeeInr > 0) {
      accruedRunningPenaltyInr = baseLateFeeInr;
    }
  }

  let projected30dPenaltyInr = 0;
  if (hasStatutoryPenalty && !isCompleted) {
    if (dailyRateInr > 0) {
      projected30dPenaltyInr = dailyRateInr * (effectiveDelayDays + 30);
      if (parsedFine > 0 && projected30dPenaltyInr > parsedFine) {
        projected30dPenaltyInr = parsedFine;
      }
    } else if (baseLateFeeInr > 0) {
      projected30dPenaltyInr = baseLateFeeInr;
    }
  }

  let calculationBasis = "No statutory monetary penalty (Governance / Internal SOP)";
  if (hasStatutoryPenalty) {
    if (perDayBasis) {
      calculationBasis = perDayBasis;
    } else if (parsedFine > 0) {
      calculationBasis = `Up to ₹${parsedFine.toLocaleString("en-IN")} statutory penalty`;
    } else if (hasProsecutionRisk || hasLicenseSuspensionRisk) {
      calculationBasis = "Prosecution / Closure / License Suspension exposure";
    } else if (combined) {
      calculationBasis = "Statutory non-compliance penalty clause";
    }
  }

  return {
    obligation: o,
    hasStatutoryPenalty,
    penaltyCategory,
    primaryPenaltyType,
    penaltyTypes,
    hasPerDayAccrual: dailyRateInr > 0,
    hasProsecutionRisk,
    hasLicenseSuspensionRisk,
    dailyRateInr,
    baseLateFeeInr,
    maxStatutoryFineInr: parsedFine,
    overdueDays,
    effectiveDelayDays,
    accruedRunningPenaltyInr,
    projected30dPenaltyInr,
    calculationBasis,
  };
}

export function formatInrCompact(amount: number): string {
  if (!amount || amount <= 0) return "₹0";
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(2)} Cr`;
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(2)} L`;
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}
