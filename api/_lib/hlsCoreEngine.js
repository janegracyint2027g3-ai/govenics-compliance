// api/_lib/hlsCoreEngine.js
// GOVENICS HLS Core (ISO Harmonized Structure Management System) Engine
// Supports ISO 9001:2015, ISO 14001:2015, ISO 45001:2018, ISO/IEC 27001:2022,
// ISO 22301:2019, ISO 22000:2018, ISO 37301:2021, and ISO 31000:2018
// with distinct per-standard, per-edition clause/subclause requirements (Clauses 04–10).

export const IMPLEMENTATION_STATUSES = [
  "Not Started",
  "In Progress",
  "Implemented",
  "Under Review",
  "Nonconforming",
  "Not Applicable",
];

export const ISO_STANDARDS_REGISTRY = [
  {
    code: "ISO 9001",
    title: "Quality Management Systems",
    edition: "2015",
    amendment: "Amd 1:2024 (Climate Action)",
    version: "2015 (Amd 1:2024)",
    domain: "Quality & Process Governance",
    certificationType: "Certifiable Management System (Type A)",
    clauseFocus: ["04", "05", "06", "07", "08", "09", "10"],
    riskTypes: ["Quality Risk", "Process & Product Conformity Risk", "Customer Satisfaction Opportunity"],
  },
  {
    code: "ISO 14001",
    title: "Environmental Management Systems",
    edition: "2015",
    amendment: "Amd 1:2024 (Climate Action)",
    version: "2015 (Amd 1:2024)",
    domain: "Environmental & SPCB/CPCB Compliance",
    certificationType: "Certifiable Management System (Type A)",
    clauseFocus: ["04", "05", "06", "07", "08", "09", "10"],
    riskTypes: ["Environmental Aspect & Impact", "Compliance Obligation Risk", "Emergency Environmental Risk"],
  },
  {
    code: "ISO 45001",
    title: "Occupational Health and Safety Management Systems",
    edition: "2018",
    amendment: "Amd 1:2024 (Climate Action)",
    version: "2018 (Amd 1:2024)",
    domain: "EHS, Factory & Workplace Safety",
    certificationType: "Certifiable Management System (Type A)",
    clauseFocus: ["04", "05", "06", "07", "08", "09", "10"],
    riskTypes: ["OH&S Hazard & Risk", "Workplace Safety Opportunity", "Legal & Other Requirements Risk"],
  },
  {
    code: "ISO/IEC 27001",
    title: "Information Security, Cybersecurity & Privacy Protection",
    edition: "2022",
    amendment: "Amd 1:2024 (Climate Action)",
    version: "2022 (Amd 1:2024)",
    domain: "Cybersecurity & Data Privacy",
    certificationType: "Certifiable Management System + Annex A Controls",
    clauseFocus: ["04", "05", "06", "07", "08", "09", "10"],
    riskTypes: ["Information Security Risk", "Cybersecurity & Data Privacy Threat", "Annex A Control Gap"],
  },
  {
    code: "ISO 22301",
    title: "Security and Resilience — Business Continuity Management Systems",
    edition: "2019",
    amendment: "Amd 1:2024 (Climate Action)",
    version: "2019 (Amd 1:2024)",
    domain: "Business Continuity & Operational Resilience",
    certificationType: "Certifiable Management System (Type A)",
    clauseFocus: ["04", "05", "06", "07", "08", "09", "10"],
    riskTypes: ["Disruption & Continuity Risk", "Single Point of Failure Risk", "Recovery Time Objective Gap"],
  },
  {
    code: "ISO 22000",
    title: "Food Safety Management Systems",
    edition: "2018",
    amendment: "Amd 1:2024 (Climate Action)",
    version: "2018 (Amd 1:2024)",
    domain: "Food Safety & HACCP Governance",
    certificationType: "Certifiable Management System (Type A)",
    clauseFocus: ["04", "05", "06", "07", "08", "09", "10"],
    riskTypes: ["Food Safety Hazard (Biological/Chemical/Physical)", "Allergen & Contamination Risk", "Chain Traceability Risk"],
  },
  {
    code: "ISO 37301",
    title: "Compliance Management Systems",
    edition: "2021",
    amendment: "Amd 1:2024 (Climate Action)",
    version: "2021 (Amd 1:2024)",
    domain: "Enterprise & Regulatory Compliance",
    certificationType: "Certifiable Management System (Type A)",
    clauseFocus: ["04", "05", "06", "07", "08", "09", "10"],
    riskTypes: ["Compliance Obligation Risk", "Regulatory & Statutory Breach Risk", "Governance & Integrity Risk"],
  },
  {
    code: "ISO 31000",
    title: "Risk Management — Guidelines",
    edition: "2018",
    amendment: "Current Edition",
    version: "2018",
    domain: "Enterprise Risk Framework",
    certificationType: "Guidance Standard (Non-certifiable)",
    clauseFocus: ["04", "05", "06", "09", "10"],
    riskTypes: ["Strategic Risk", "Operational Risk", "Financial Risk", "Compliance Risk"],
  },
];

export const HLS_CLAUSES = [
  { clauseNumber: "04", title: "Context of the Organization", ownerRole: "CCO / Executive" },
  { clauseNumber: "05", title: "Leadership", ownerRole: "Board / Top Management" },
  { clauseNumber: "06", title: "Planning", ownerRole: "CCO / Risk Owner" },
  { clauseNumber: "07", title: "Support", ownerRole: "HR / Compliance Ops" },
  { clauseNumber: "08", title: "Operation", ownerRole: "Operations / Process Owners" },
  { clauseNumber: "09", title: "Performance Evaluation", ownerRole: "Internal Audit / Management" },
  { clauseNumber: "10", title: "Improvement", ownerRole: "CCO / CAPA Owner" },
];

// Helper to build standard-specific requirement entries without mixing requirements across standards
function req(standardCode, edition, clause, subclause, title, summary, evidenceHint) {
  return {
    requirementId: `${standardCode.replace(/[^A-Z0-9]/gi, "").toUpperCase()}-${subclause.replace(/\./g, "_")}`,
    standardCode,
    edition,
    clauseNumber: clause,
    subclause,
    title,
    summary,
    evidenceHint,
    sourceRef: `${standardCode}:${edition} Clause ${subclause}`,
  };
}

// Verified Harmonized Structure subclause requirements mapped separately per ISO standard & edition
export const STANDARD_REQUIREMENTS_CATALOG = {
  "ISO 9001": [
    req("ISO 9001", "2015", "04", "4.1", "Understanding the organization and its context", "Determine external and internal issues relevant to QMS purpose and strategic direction, including climate change relevance (Amd 1:2024).", "Internal/External Issues Register"),
    req("ISO 9001", "2015", "04", "4.2", "Understanding the needs and expectations of interested parties", "Determine relevant interested parties and their requirements relevant to the QMS.", "Interested Parties Register"),
    req("ISO 9001", "2015", "04", "4.3", "Determining the scope of the quality management system", "Establish boundaries, applicability, and justification for any non-applicable requirement.", "Documented QMS Scope Statement"),
    req("ISO 9001", "2015", "04", "4.4", "Quality management system and its processes", "Determine QMS processes, inputs/outputs, sequence, interactions, criteria, resources, and owners.", "Process Interaction Map & Register"),
    req("ISO 9001", "2015", "05", "5.1", "Leadership and commitment (including customer focus)", "Demonstrate top management accountability for QMS effectiveness and customer focus.", "Leadership Commitment & Review Records"),
    req("ISO 9001", "2015", "05", "5.2", "Quality policy", "Establish, implement, maintain, and communicate an approved Quality Policy.", "Approved Quality Policy Document"),
    req("ISO 9001", "2015", "05", "5.3", "Organizational roles, responsibilities and authorities", "Assign, communicate, and ensure understanding of QMS roles and authorities.", "RACI & Authority Matrix"),
    req("ISO 9001", "2015", "06", "6.1", "Actions to address risks and opportunities", "Plan actions to address quality risks and opportunities and evaluate their effectiveness.", "Quality Risk & Opportunity Register"),
    req("ISO 9001", "2015", "06", "6.2", "Quality objectives and planning to achieve them", "Establish measurable quality objectives at relevant functions with action plans.", "Quality Objectives & Action Plan"),
    req("ISO 9001", "2015", "06", "6.3", "Planning of changes", "Carry out changes to the QMS in a planned manner considering integrity and resources.", "Change Management Log"),
    req("ISO 9001", "2015", "07", "7.1", "Resources (people, infrastructure, environment, monitoring, knowledge)", "Provide resources, calibrated monitoring equipment, and organizational knowledge.", "Resource & Calibration Register"),
    req("ISO 9001", "2015", "07", "7.2", "Competence", "Determine necessary competence, train personnel, and retain documented evidence.", "Competency Matrix & Training Certificates"),
    req("ISO 9001", "2015", "07", "7.3", "Awareness", "Ensure personnel are aware of the quality policy, objectives, and contribution.", "Awareness Briefing Logs"),
    req("ISO 9001", "2015", "07", "7.4", "Communication", "Determine internal and external QMS communications (what, when, with whom, how, who).", "Communication Matrix"),
    req("ISO 9001", "2015", "07", "7.5", "Documented information", "Control creation, updating, versioning, access, retention, and disposition of documents.", "Controlled Document Register"),
    req("ISO 9001", "2015", "08", "8.1", "Operational planning and control", "Plan, implement, and control processes needed to meet product/service requirements.", "Operational Control & SOP Register"),
    req("ISO 9001", "2015", "08", "8.2", "Requirements for products and services", "Manage customer communication, determination, and review of product/service requirements.", "Contract & Requirement Review Records"),
    req("ISO 9001", "2015", "08", "8.4", "Control of externally provided processes, products and services", "Evaluate, select, monitor, and re-evaluate external providers and outsourced processes.", "Supplier Evaluation & Control Register"),
    req("ISO 9001", "2015", "08", "8.5", "Production and service provision", "Execute controlled production/service delivery, identification, traceability, and preservation.", "Work Instructions & Inspection Logs"),
    req("ISO 9001", "2015", "08", "8.7", "Control of nonconforming outputs", "Identify and control nonconforming outputs to prevent unintended use or delivery.", "Nonconforming Output Log"),
    req("ISO 9001", "2015", "09", "9.1", "Monitoring, measurement, analysis and evaluation (incl. customer satisfaction)", "Determine what needs monitoring, measure customer satisfaction, and analyze QMS performance.", "KPI Register & Customer Satisfaction Data"),
    req("ISO 9001", "2015", "09", "9.2", "Internal audit", "Conduct planned internal audits to verify QMS conformity and effective implementation.", "Annual Audit Programme & Reports"),
    req("ISO 9001", "2015", "09", "9.3", "Management review", "Review the QMS at planned intervals for continuing suitability, adequacy, and effectiveness.", "Management Review Minutes & Actions"),
    req("ISO 9001", "2015", "10", "10.2", "Nonconformity and corrective action", "React to nonconformities, perform root cause analysis, implement corrective actions, and verify effectiveness.", "Nonconformity & CAPA Register"),
    req("ISO 9001", "2015", "10", "10.3", "Continual improvement", "Continually improve the suitability, adequacy, and effectiveness of the QMS.", "Continual Improvement Register"),
  ],

  "ISO 14001": [
    req("ISO 14001", "2015", "04", "4.1", "Understanding the organization and its context", "Determine internal/external environmental conditions affected by or affecting the organization, including climate change (Amd 1:2024).", "Environmental Context Register"),
    req("ISO 14001", "2015", "04", "4.2", "Needs and expectations of interested parties", "Determine interested parties and which needs become environmental compliance obligations.", "Stakeholder & Compliance Obligations Register"),
    req("ISO 14001", "2015", "04", "4.3", "Scope of the environmental management system", "Define physical and organizational boundaries of the EMS.", "Documented EMS Scope"),
    req("ISO 14001", "2015", "04", "4.4", "Environmental management system", "Establish, implement, maintain, and continually improve the EMS and its processes.", "EMS Process Register"),
    req("ISO 14001", "2015", "05", "5.1", "Leadership and commitment", "Top management accountability for EMS effectiveness and integration into business processes.", "Leadership Commitment Record"),
    req("ISO 14001", "2015", "05", "5.2", "Environmental policy", "Establish policy including commitments to protect the environment, prevent pollution, and fulfil compliance obligations.", "Approved Environmental Policy"),
    req("ISO 14001", "2015", "05", "5.3", "Organizational roles, responsibilities and authorities", "Assign and communicate EMS roles and authorities.", "EMS Authority Matrix"),
    req("ISO 14001", "2015", "06", "6.1.2", "Environmental aspects", "Identify environmental aspects and significant impacts considering a life-cycle perspective.", "Environmental Aspects & Impacts Register"),
    req("ISO 14001", "2015", "06", "6.1.3", "Compliance obligations", "Determine and maintain access to environmental legal and other compliance obligations.", "Environmental Legal Register"),
    req("ISO 14001", "2015", "06", "6.2", "Environmental objectives and planning to achieve them", "Establish measurable environmental objectives taking into account significant aspects and obligations.", "Environmental Objectives & Targets"),
    req("ISO 14001", "2015", "07", "7.1", "Resources", "Determine and provide resources needed for the EMS.", "EMS Resource Allocation"),
    req("ISO 14001", "2015", "07", "7.2", "Competence", "Ensure personnel affecting environmental performance are competent.", "EHS Competency Matrix & Certificates"),
    req("ISO 14001", "2015", "07", "7.3", "Awareness", "Ensure awareness of environmental policy, significant aspects, and implications of non-conformity.", "Environmental Awareness Records"),
    req("ISO 14001", "2015", "07", "7.4", "Communication (internal and external)", "Establish internal and external environmental communication processes, including regulatory reporting.", "EMS Communication Matrix"),
    req("ISO 14001", "2015", "07", "7.5", "Documented information", "Control EMS documented information and regulatory records.", "EMS Document Register"),
    req("ISO 14001", "2015", "08", "8.1", "Operational planning and control", "Control operational processes, waste/effluent handling, and outsourced environmental controls.", "Environmental SOPs & Operational Controls"),
    req("ISO 14001", "2015", "08", "8.2", "Emergency preparedness and response", "Plan, test, and review responses to potential environmental emergencies (spills, emissions, fires).", "Emergency Preparedness & Mock Drill Logs"),
    req("ISO 14001", "2015", "09", "9.1.1", "Monitoring, measurement, analysis and evaluation", "Monitor environmental performance indicators and calibrated monitoring equipment.", "Environmental KPI & Lab Monitoring Logs"),
    req("ISO 14001", "2015", "09", "9.1.2", "Evaluation of compliance", "Periodically evaluate fulfilment of environmental compliance obligations.", "Compliance Evaluation Report"),
    req("ISO 14001", "2015", "09", "9.2", "Internal audit", "Conduct planned EMS internal audits.", "EMS Audit Programme & Reports"),
    req("ISO 14001", "2015", "09", "9.3", "Management review", "Review EMS suitability, adequacy, and effectiveness at planned intervals.", "EMS Management Review Minutes"),
    req("ISO 14001", "2015", "10", "10.2", "Nonconformity and corrective action", "Investigate environmental nonconformities, determine root causes, and verify corrective action effectiveness.", "Environmental NC & CAPA Register"),
    req("ISO 14001", "2015", "10", "10.3", "Continual improvement", "Continually improve the EMS to enhance environmental performance.", "Environmental Improvement Register"),
  ],

  "ISO 45001": [
    req("ISO 45001", "2018", "04", "4.1", "Understanding the organization and its context", "Determine internal/external issues affecting OH&S outcomes, including climate change (Amd 1:2024).", "OH&S Context Register"),
    req("ISO 45001", "2018", "04", "4.2", "Needs and expectations of workers and other interested parties", "Determine needs of workers and interested parties and which become legal requirements.", "Worker & Stakeholder Register"),
    req("ISO 45001", "2018", "04", "4.3", "Scope of the OH&S management system", "Define boundaries and applicability of the OH&S management system.", "OH&S Scope Document"),
    req("ISO 45001", "2018", "04", "4.4", "OH&S management system", "Establish, implement, maintain, and continually improve OH&S processes.", "OH&S Process Register"),
    req("ISO 45001", "2018", "05", "5.1", "Leadership and commitment", "Top management takes overall responsibility for prevention of work-related injury and ill health.", "Safety Leadership Charter"),
    req("ISO 45001", "2018", "05", "5.2", "OH&S policy", "Establish policy committing to safe/healthy working conditions, hazard elimination, and worker consultation.", "Approved OH&S Policy"),
    req("ISO 45001", "2018", "05", "5.3", "Organizational roles, responsibilities and authorities", "Assign and communicate OH&S responsibilities across all levels.", "OH&S Authority Matrix"),
    req("ISO 45001", "2018", "05", "5.4", "Consultation and participation of workers", "Establish mechanisms for non-managerial worker consultation and participation in OH&S decisions.", "Safety Committee Minutes & Participation Log"),
    req("ISO 45001", "2018", "06", "6.1.2", "Hazard identification and assessment of risks and opportunities", "Proactively identify workplace hazards and assess OH&S risks and opportunities.", "HIRA / Hazard & Risk Register"),
    req("ISO 45001", "2018", "06", "6.1.3", "Determination of legal requirements and other requirements", "Maintain up-to-date access to applicable OH&S legal requirements.", "OH&S Legal Register"),
    req("ISO 45001", "2018", "06", "6.2", "OH&S objectives and planning to achieve them", "Establish measurable OH&S objectives and action plans.", "OH&S Objectives Register"),
    req("ISO 45001", "2018", "07", "7.1", "Resources", "Provide financial, human, and safety infrastructure resources for OH&S.", "OH&S Resource Register"),
    req("ISO 45001", "2018", "07", "7.2", "Competence", "Ensure worker competence to identify hazards and perform tasks safely.", "Safety Competency Matrix & Training"),
    req("ISO 45001", "2018", "07", "7.3", "Awareness", "Ensure workers know OH&S policy, hazards, incidents, and right to remove themselves from imminent danger.", "Safety Induction & Toolbox Talk Logs"),
    req("ISO 45001", "2018", "07", "7.4", "Communication", "Manage internal and external OH&S communications considering diversity aspects.", "OH&S Communication Plan"),
    req("ISO 45001", "2018", "07", "7.5", "Documented information", "Control OH&S procedures, permits, and statutory records.", "OH&S Document Register"),
    req("ISO 45001", "2018", "08", "8.1.2", "Eliminating hazards and reducing OH&S risks (Hierarchy of Controls)", "Apply hierarchy of controls (elimination, substitution, engineering, administrative, PPE).", "Operational Safety Controls & PTW Logs"),
    req("ISO 45001", "2018", "08", "8.1.4", "Procurement, contractors and outsourcing", "Control OH&S risks from procured goods, contractors, and outsourced functions.", "Contractor Safety Control Register"),
    req("ISO 45001", "2018", "08", "8.2", "Emergency preparedness and response", "Plan, train, and periodically test emergency response procedures (fire, medical, chemical).", "Emergency Response Plan & Drill Reports"),
    req("ISO 45001", "2018", "09", "9.1", "Monitoring, measurement, analysis and performance evaluation", "Monitor OH&S performance, incident rates, and evaluate legal compliance.", "OH&S KPI & Compliance Evaluation Logs"),
    req("ISO 45001", "2018", "09", "9.2", "Internal audit", "Conduct planned OH&S internal audits.", "OH&S Internal Audit Reports"),
    req("ISO 45001", "2018", "09", "9.3", "Management review", "Review OH&S performance, incidents, worker consultation, and adequacy at planned intervals.", "OH&S Management Review Minutes"),
    req("ISO 45001", "2018", "10", "10.2", "Incident, nonconformity and corrective action", "Report, investigate incidents and nonconformities with worker participation, and verify corrective actions.", "Incident, NC & CAPA Register"),
    req("ISO 45001", "2018", "10", "10.3", "Continual improvement", "Promote safety culture and continually improve OH&S performance.", "Safety Improvement Register"),
  ],

  "ISO/IEC 27001": [
    req("ISO/IEC 27001", "2022", "04", "4.1", "Understanding the organization and its context", "Determine external and internal issues relevant to ISMS purpose, including climate change (Amd 1:2024).", "ISMS Context Register"),
    req("ISO/IEC 27001", "2022", "04", "4.2", "Needs and expectations of interested parties", "Determine interested parties and information security/privacy requirements (e.g., DPDP, contracts).", "ISMS Interested Parties Register"),
    req("ISO/IEC 27001", "2022", "04", "4.3", "Determining the scope of the ISMS", "Define ISMS organizational, technical, and physical boundaries and interfaces.", "Documented ISMS Scope"),
    req("ISO/IEC 27001", "2022", "04", "4.4", "Information security management system", "Establish, implement, maintain, and continually improve ISMS processes and interactions.", "ISMS Process Register"),
    req("ISO/IEC 27001", "2022", "05", "5.1", "Leadership and commitment", "Demonstrate leadership commitment to information security policy, objectives, and resources.", "Executive ISMS Commitment"),
    req("ISO/IEC 27001", "2022", "05", "5.2", "Information security policy", "Establish, approve, communicate, and make available the Information Security Policy.", "Approved InfoSec Policy"),
    req("ISO/IEC 27001", "2022", "05", "5.3", "Organizational roles, responsibilities and authorities", "Assign ISMS roles (CISO, DPO, Asset Owners) and reporting responsibilities.", "ISMS RACI & Authority Matrix"),
    req("ISO/IEC 27001", "2022", "06", "6.1.2", "Information security risk assessment", "Establish risk criteria and identify/analyze/evaluate confidentiality, integrity, and availability risks.", "InfoSec Risk Assessment Register"),
    req("ISO/IEC 27001", "2022", "06", "6.1.3", "Information security risk treatment & Statement of Applicability", "Select treatment options, compare against Annex A (93 controls), and produce Statement of Applicability (SoA).", "Risk Treatment Plan & SoA"),
    req("ISO/IEC 27001", "2022", "06", "6.2", "Information security objectives and planning", "Establish measurable InfoSec objectives and action plans.", "InfoSec Objectives Register"),
    req("ISO/IEC 27001", "2022", "06", "6.3", "Planning of changes", "Plan ISMS changes systematically.", "ISMS Change Control Log"),
    req("ISO/IEC 27001", "2022", "07", "7.1", "Resources", "Provide resources required for the ISMS.", "ISMS Resource Register"),
    req("ISO/IEC 27001", "2022", "07", "7.2", "Competence", "Ensure personnel affecting InfoSec performance are competent.", "Security Competency & Certification Matrix"),
    req("ISO/IEC 27001", "2022", "07", "7.3", "Awareness", "Conduct ongoing information security awareness training.", "Security Awareness Campaign Logs"),
    req("ISO/IEC 27001", "2022", "07", "7.4", "Communication", "Determine internal and external InfoSec communications (including breach notifications).", "InfoSec Communication Matrix"),
    req("ISO/IEC 27001", "2022", "07", "7.5", "Documented information", "Control ISMS policies, procedures, and security records.", "ISMS Controlled Document Register"),
    req("ISO/IEC 27001", "2022", "08", "8.1", "Operational planning and control", "Operate ISMS processes and control externally provided IT/cloud services.", "InfoSec Operational Controls & Vendor Reviews"),
    req("ISO/IEC 27001", "2022", "08", "8.2", "Information security risk assessment execution", "Perform InfoSec risk assessments at planned intervals or upon significant changes.", "Periodic Risk Assessment Records"),
    req("ISO/IEC 27001", "2022", "08", "8.3", "Information security risk treatment execution", "Implement the InfoSec Risk Treatment Plan and retain evidence.", "Risk Treatment Evidence & SoA Logs"),
    req("ISO/IEC 27001", "2022", "09", "9.1", "Monitoring, measurement, analysis and evaluation", "Evaluate InfoSec performance and control effectiveness.", "InfoSec KPIs & SIEM/Vulnerability Metrics"),
    req("ISO/IEC 27001", "2022", "09", "9.2", "Internal audit", "Conduct planned ISMS internal audits.", "ISMS Internal Audit Programme & Reports"),
    req("ISO/IEC 27001", "2022", "09", "9.3", "Management review", "Review ISMS performance, nonconformities, risk assessment results, and opportunities.", "ISMS Management Review Minutes"),
    req("ISO/IEC 27001", "2022", "10", "10.1", "Continual improvement", "Continually improve ISMS suitability, adequacy, and effectiveness.", "ISMS Improvement Register"),
    req("ISO/IEC 27001", "2022", "10", "10.2", "Nonconformity and corrective action", "Address ISMS nonconformities and security incidents via RCA and verified corrective actions.", "ISMS Nonconformity & CAPA Register"),
  ],

  "ISO 22301": [
    req("ISO 22301", "2019", "04", "4.1", "Understanding the organization and its context", "Determine internal/external issues affecting business continuity capability, including climate change (Amd 1:2024).", "BCMS Context Register"),
    req("ISO 22301", "2019", "04", "4.2", "Interested parties & legal/regulatory requirements", "Identify stakeholder continuity expectations and statutory resilience requirements.", "BCMS Stakeholder Register"),
    req("ISO 22301", "2019", "04", "4.3", "Scope of the BCMS", "Define products, services, locations, and processes covered by the BCMS.", "BCMS Scope Statement"),
    req("ISO 22301", "2019", "04", "4.4", "Business continuity management system", "Establish, implement, maintain, and improve BCMS processes.", "BCMS Process Register"),
    req("ISO 22301", "2019", "05", "5.1", "Leadership and commitment", "Top management accountability for BCMS effectiveness and resilience culture.", "BCMS Leadership Charter"),
    req("ISO 22301", "2019", "05", "5.2", "Business continuity policy", "Establish and communicate an approved Business Continuity Policy.", "Approved BC Policy"),
    req("ISO 22301", "2019", "05", "5.3", "Roles, responsibilities and authorities", "Assign Crisis Management, BCM Coordinator, and Recovery Team roles.", "BCMS Authority & Crisis Matrix"),
    req("ISO 22301", "2019", "06", "6.1", "Actions to address risks and opportunities", "Address BCMS strategic/operational risks and opportunities.", "BCMS Risk Register"),
    req("ISO 22301", "2019", "06", "6.2", "Business continuity objectives and planning", "Establish measurable continuity objectives (RTO/RPO alignment).", "BC Objectives Register"),
    req("ISO 22301", "2019", "06", "6.3", "Planning changes to the BCMS", "Manage BCMS changes in a controlled manner.", "BCMS Change Log"),
    req("ISO 22301", "2019", "07", "7.1", "Resources", "Determine and provide resources for continuity readiness.", "BCMS Resource Register"),
    req("ISO 22301", "2019", "07", "7.2", "Competence", "Ensure crisis and recovery teams possess required competencies.", "BCMS Competency & Training Matrix"),
    req("ISO 22301", "2019", "07", "7.3", "Awareness", "Ensure staff understand BC policy and their roles during disruptions.", "BC Awareness Logs"),
    req("ISO 22301", "2019", "07", "7.4", "Communication", "Establish normal and crisis communication procedures.", "Crisis Communication Plan"),
    req("ISO 22301", "2019", "07", "7.5", "Documented information", "Control BC plans, BIA records, and exercise reports.", "BCMS Document Register"),
    req("ISO 22301", "2019", "08", "8.2", "Business impact analysis (BIA) and risk assessment", "Determine prioritized activities, MTPD, RTO, RPO, and disruption risks.", "BIA & Disruption Risk Assessment"),
    req("ISO 22301", "2019", "08", "8.3", "Business continuity strategies and solutions", "Identify and select continuity strategies before, during, and after disruption.", "BC Strategy Register"),
    req("ISO 22301", "2019", "08", "8.4", "Business continuity plans and procedures", "Maintain documented incident response and business continuity plans.", "BCP / DRP SOP Register"),
    req("ISO 22301", "2019", "08", "8.5", "Exercise programme", "Conduct planned tabletop, functional, and full-scale BC exercises.", "BC Exercise & Drill Logs"),
    req("ISO 22301", "2019", "09", "9.1", "Monitoring, measurement, analysis and evaluation", "Evaluate BCMS performance and exercise outcomes.", "BCMS KPI & Exercise Metrics"),
    req("ISO 22301", "2019", "09", "9.2", "Internal audit", "Conduct planned BCMS internal audits.", "BCMS Audit Reports"),
    req("ISO 22301", "2019", "09", "9.3", "Management review", "Conduct management review of BCMS readiness and exercise lessons.", "BCMS Management Review Minutes"),
    req("ISO 22301", "2019", "10", "10.1", "Nonconformity and corrective action", "Resolve BCMS nonconformities and exercise gaps via CAPA.", "BCMS NC & CAPA Register"),
    req("ISO 22301", "2019", "10", "10.2", "Continual improvement", "Continually improve BCMS resilience and recovery capability.", "BCMS Improvement Register"),
  ],

  "ISO 22000": [
    req("ISO 22000", "2018", "04", "4.1", "Understanding the organization and its context", "Determine internal/external food safety issues (supply chain, fraud, defence, climate change Amd 1:2024).", "FSMS Context Register"),
    req("ISO 22000", "2018", "04", "4.2", "Needs and expectations of interested parties", "Determine food safety regulatory (FSSAI/Codex) and customer requirements.", "Food Safety Stakeholder Register"),
    req("ISO 22000", "2018", "04", "4.3", "Scope of the food safety management system", "Specify products, processes, and production sites in FSMS scope.", "FSMS Scope Statement"),
    req("ISO 22000", "2018", "04", "4.4", "Food safety management system", "Establish, implement, maintain, and update FSMS processes.", "FSMS Process Register"),
    req("ISO 22000", "2018", "05", "5.1", "Leadership and commitment", "Top management accountability for food safety culture and FSMS effectiveness.", "Food Safety Leadership Charter"),
    req("ISO 22000", "2018", "05", "5.2", "Food safety policy", "Establish and communicate an approved Food Safety Policy.", "Approved Food Safety Policy"),
    req("ISO 22000", "2018", "05", "5.3", "Roles, responsibilities and authorities (incl. Food Safety Team Leader)", "Appoint Food Safety Team Leader and define FSMS responsibilities.", "FSMS Authority Matrix"),
    req("ISO 22000", "2018", "06", "6.1", "Actions to address risks and opportunities", "Address organizational food safety risks and opportunities.", "FSMS Risk & Opportunity Register"),
    req("ISO 22000", "2018", "06", "6.2", "Objectives of the FSMS and planning", "Establish measurable food safety objectives.", "Food Safety Objectives Register"),
    req("ISO 22000", "2018", "06", "6.3", "Planning of changes", "Plan changes affecting food safety in a controlled way.", "FSMS Change Log"),
    req("ISO 22000", "2018", "07", "7.1", "Resources (people, infrastructure, work environment, external FSMS)", "Provide hygienic infrastructure, utilities, and resources.", "FSMS Resource & Hygiene Infrastructure Register"),
    req("ISO 22000", "2018", "07", "7.2", "Competence", "Ensure food safety team and food handlers are competent.", "Food Safety Competency & Hygiene Training Matrix"),
    req("ISO 22000", "2018", "07", "7.3", "Awareness", "Ensure staff awareness of food safety policy and obligations.", "Food Safety Awareness Logs"),
    req("ISO 22000", "2018", "07", "7.4", "Communication (external food chain & internal)", "Maintain effective communication across the food chain and internally.", "Food Chain Communication Matrix"),
    req("ISO 22000", "2018", "07", "7.5", "Documented information", "Control HACCP plans, PRP SOPs, and monitoring records.", "FSMS Document Register"),
    req("ISO 22000", "2018", "08", "8.2", "Prerequisite programmes (PRPs)", "Establish sanitation, pest control, allergen, and hygiene PRPs.", "PRP Operational Controls & Sanitation Logs"),
    req("ISO 22000", "2018", "08", "8.3", "Traceability system", "Maintain one-step-back and one-step-forward lot traceability.", "Traceability & Mock Recall Records"),
    req("ISO 22000", "2018", "08", "8.4", "Emergency preparedness and response", "Manage food safety incidents, contamination, and recall emergencies.", "Recall & Emergency Response Plan"),
    req("ISO 22000", "2018", "08", "8.5", "Hazard control (HACCP / OPRP / CCP monitoring)", "Conduct hazard analysis, validate control measures, and monitor CCPs/OPRPs.", "HACCP Plan & CCP Monitoring Logs"),
    req("ISO 22000", "2018", "09", "9.1", "Monitoring, measurement, analysis and evaluation", "Verify PRP/HACCP performance and analyze verification results.", "FSMS KPI & Verification Reports"),
    req("ISO 22000", "2018", "09", "9.2", "Internal audit", "Conduct planned FSMS internal audits.", "FSMS Internal Audit Reports"),
    req("ISO 22000", "2018", "09", "9.3", "Management review", "Review FSMS performance, recalls, verification, and external feedback.", "FSMS Management Review Minutes"),
    req("ISO 22000", "2018", "10", "10.1", "Nonconformity and corrective action", "Investigate food safety nonconformities and verify corrective actions.", "FSMS NC & CAPA Register"),
    req("ISO 22000", "2018", "10", "10.2", "Continual improvement & updating the FSMS", "Continually improve and update the FSMS.", "FSMS Continual Improvement Register"),
  ],

  "ISO 37301": [
    req("ISO 37301", "2021", "04", "4.1", "Understanding the organization and its context", "Determine internal/external compliance issues including climate change (Amd 1:2024).", "Compliance Context Register"),
    req("ISO 37301", "2021", "04", "4.2", "Needs and expectations of interested parties", "Determine regulators and stakeholders relevant to the CMS.", "Regulator & Stakeholder Register"),
    req("ISO 37301", "2021", "04", "4.3", "Scope of the compliance management system", "Define CMS scope and applicability.", "CMS Scope Statement"),
    req("ISO 37301", "2021", "04", "4.5", "Compliance obligations", "Systematically identify, record, and update statutory and voluntary compliance obligations.", "Statutory Compliance Obligations Register"),
    req("ISO 37301", "2021", "04", "4.6", "Compliance risk assessment", "Identify, analyze, and evaluate compliance risks.", "Compliance Risk Assessment"),
    req("ISO 37301", "2021", "05", "5.1", "Leadership, governing body & compliance culture", "Demonstrate governing body oversight and promote compliance culture.", "Board Charter & Culture Records"),
    req("ISO 37301", "2021", "05", "5.2", "Compliance policy", "Establish and communicate the Compliance Policy.", "Approved Compliance Policy"),
    req("ISO 37301", "2021", "05", "5.3", "Roles, responsibilities and authorities (Compliance Function)", "Ensure independent Compliance Function authority and access to governing body.", "CCO/FCO Authority Matrix"),
    req("ISO 37301", "2021", "06", "6.1", "Actions to address risks and opportunities", "Plan compliance risk treatments and controls.", "Compliance Risk Treatment Plan"),
    req("ISO 37301", "2021", "06", "6.2", "Compliance objectives and planning", "Establish measurable compliance objectives.", "Compliance Objectives Register"),
    req("ISO 37301", "2021", "07", "7.2", "Competence & employment process", "Ensure compliance competence and due diligence.", "Compliance Training & Competency Matrix"),
    req("ISO 37301", "2021", "07", "7.3", "Awareness", "Ensure staff awareness of compliance policy and reporting channels.", "Compliance Awareness Logs"),
    req("ISO 37301", "2021", "07", "7.5", "Documented information", "Maintain controlled compliance policies and evidence records.", "Compliance Document Repository"),
    req("ISO 37301", "2021", "08", "8.1", "Operational planning and control", "Implement operational compliance controls across statutory filings and processes.", "Operational Compliance Register"),
    req("ISO 37301", "2021", "08", "8.3", "Raising concerns (whistleblowing)", "Maintain confidential mechanisms to raise compliance concerns without retaliation.", "Whistleblower / Concern Channel SOP"),
    req("ISO 37301", "2021", "08", "8.4", "Investigation processes", "Assess and investigate reported or detected non-compliance independently.", "Compliance Investigation Logs"),
    req("ISO 37301", "2021", "09", "9.1", "Monitoring, measurement, analysis and evaluation", "Monitor compliance KPIs, indicators, and reporting.", "Compliance KPI Register"),
    req("ISO 37301", "2021", "09", "9.2", "Internal audit", "Conduct independent CMS internal audits.", "CMS Internal Audit Reports"),
    req("ISO 37301", "2021", "09", "9.3", "Management review", "Conduct governing body and top management CMS reviews.", "Board / Management Review Minutes"),
    req("ISO 37301", "2021", "10", "10.2", "Nonconformity and corrective action", "Manage compliance breaches via RCA, corrective action, and effectiveness verification.", "Nonconformity & CAPA Register"),
    req("ISO 37301", "2021", "10", "10.1", "Continual improvement", "Continually improve CMS suitability, adequacy, and effectiveness.", "CMS Improvement Register"),
  ],

  "ISO 31000": [
    req("ISO 31000", "2018", "04", "5.2", "Leadership and commitment (Risk Framework)", "Integrate enterprise risk management into governance and decision-making.", "ERM Governance Charter"),
    req("ISO 31000", "2018", "05", "5.4", "Designing the risk framework", "Understand context, articulate risk commitment, and assign risk accountabilities.", "ERM Policy & Authority Matrix"),
    req("ISO 31000", "2018", "06", "6.4", "Risk assessment (identification, analysis, evaluation)", "Identify, analyze, and evaluate enterprise risks against risk criteria.", "Enterprise Risk Register"),
    req("ISO 31000", "2018", "06", "6.5", "Risk treatment", "Select and implement risk treatment options and monitor residual risk.", "Risk Treatment Plans"),
    req("ISO 31000", "2018", "09", "6.6", "Monitoring and review", "Continuously monitor and review risk management process and outcomes.", "Risk Monitoring KPIs & Reviews"),
    req("ISO 31000", "2018", "10", "5.7", "Continual improvement of risk framework", "Adapt and continually improve the ERM framework.", "ERM Improvement Log"),
  ],
};

export function getRequirementsForStandards(activeStandards = []) {
  const list = [];
  for (const code of activeStandards) {
    const reqs = STANDARD_REQUIREMENTS_CATALOG[code] || [];
    for (const r of reqs) list.push(r);
  }
  return list;
}

export function buildDefaultMappings(obligations = []) {
  const topObligation = obligations[0];
  return [
    {
      mappingId: "MAP-HLS-04",
      clauseNumber: "04",
      standardCode: "ISO 9001",
      requirementRef: "4.1–4.4 Organizational Context, Interested Parties & Scope",
      controlName: "Organizational Context & Legal Applicability Scoping",
      regulatoryObligation: topObligation?.title || "Applicable Central & State Statutory Register",
      responsibleOfficer: "Chief Compliance Officer",
      evidenceRef: "Context & Scope Register",
      auditFindingRef: "None",
      capaRef: "None",
    },
    {
      mappingId: "MAP-HLS-05",
      clauseNumber: "05",
      standardCode: "ISO 9001",
      requirementRef: "5.1–5.3 Leadership, Policy & Authority Matrix",
      controlName: "Approved Management System Policies & Authority Matrix",
      regulatoryObligation: "Board & Management Governance Charter",
      responsibleOfficer: "Chief Compliance Officer / Management",
      evidenceRef: "Signed Policies & Authority Matrix",
      auditFindingRef: "None",
      capaRef: "None",
    },
    {
      mappingId: "MAP-HLS-06",
      clauseNumber: "06",
      standardCode: "ISO 14001 / ISO 45001 / ISO/IEC 27001",
      requirementRef: "6.1–6.3 Risk Assessment, Objectives & Change Planning",
      controlName: "Integrated Risk Register & ISO Objectives Tracking",
      regulatoryObligation: topObligation?.legislation || "Statutory Risk & Safety Controls",
      responsibleOfficer: "Risk & Compliance Owner",
      evidenceRef: "Risk & Opportunity Register",
      auditFindingRef: "Linked to Risk Heatmap",
      capaRef: "Risk Treatment Plan",
    },
    {
      mappingId: "MAP-HLS-07",
      clauseNumber: "07",
      standardCode: "ISO 9001 / ISO/IEC 27001",
      requirementRef: "7.1–7.5 Resources, Competence, Awareness & Documented Info",
      controlName: "Competency Matrix, Training & Controlled Document Repository",
      regulatoryObligation: "Employee Competency & Record Retention",
      responsibleOfficer: "HR / Compliance Ops",
      evidenceRef: "Training Certificates & Document Repository",
      auditFindingRef: "None",
      capaRef: "None",
    },
    {
      mappingId: "MAP-HLS-08",
      clauseNumber: "08",
      standardCode: "ISO 9001 / ISO 14001 / ISO 45001",
      requirementRef: "8.1–8.7 Operational Planning, SOPs, Suppliers & Emergency Controls",
      controlName: "SOPs, Operational Inspections & Statutory Execution",
      regulatoryObligation: "Operational & Statutory Filing Controls",
      responsibleOfficer: "Operations / Process Owners",
      evidenceRef: "SOPs, Inspection & Filing Evidence",
      auditFindingRef: "Audit Observation Linkage",
      capaRef: "Linked CAPA",
    },
    {
      mappingId: "MAP-HLS-09",
      clauseNumber: "09",
      standardCode: "ISO 9001 / ISO 37301",
      requirementRef: "9.1–9.3 KPI Monitoring, Internal Audit & Management Review",
      controlName: "KPI Register, Annual Internal Audit Programme & MRM",
      regulatoryObligation: "Internal Audit & Management Review Governance",
      responsibleOfficer: "Internal Audit / Top Management",
      evidenceRef: "Audit Reports & MRM Minutes",
      auditFindingRef: "Open Audit Findings",
      capaRef: "Audit Follow-up CAPA",
    },
    {
      mappingId: "MAP-HLS-10",
      clauseNumber: "10",
      standardCode: "ISO 9001 / ISO 45001",
      requirementRef: "10.1–10.3 Nonconformity, RCA, CAPA & Continual Improvement",
      controlName: "Nonconformity Register, RCA & Verified CAPA Closure",
      regulatoryObligation: "Incident Remediation & Effectiveness Verification",
      responsibleOfficer: "Chief Compliance Officer / CAPA Owner",
      evidenceRef: "RCA & Effectiveness Verification Proof",
      auditFindingRef: "Linked Non-Conformity",
      capaRef: "CAPA Closure Record",
    },
  ];
}

export function computeHlsAnalytics(hlsState, crossLinks) {
  const activeStandards = hlsState.activeStandards || [];
  const allReqs = getRequirementsForStandards(activeStandards);
  const implMap = hlsState.implementationRecords || {};
  const docs = hlsState.documents || [];
  const audits = [
    ...(hlsState.audits || []),
    ...(crossLinks.fcoStore?.statutoryAudits || []),
    ...(crossLinks.fcoStore?.internalAudits || []),
  ];
  const nonconformities = [
    ...(hlsState.improvements || []),
    ...(hlsState.nonconformities || []),
  ];
  const allCapas = [
    ...(crossLinks.capas || []),
    ...(crossLinks.ccoStore?.capas || []),
    ...nonconformities,
  ];
  const now = new Date();

  let implemented = 0;
  let partiallyImplemented = 0;
  let pending = 0;
  let nonconforming = 0;
  let notApplicable = 0;
  let withEvidence = 0;
  let overdueReqs = 0;

  const byClause = {};
  for (const c of HLS_CLAUSES) {
    byClause[c.clauseNumber] = {
      clause: c.clauseNumber,
      title: c.title,
      total: 0,
      applicable: 0,
      implemented: 0,
      inProgress: 0,
      underReview: 0,
      nonconforming: 0,
      notStarted: 0,
      notApplicable: 0,
      progress: 0,
      status: "Not Started",
    };
  }

  const byStandard = {};
  for (const code of activeStandards) {
    const meta = ISO_STANDARDS_REGISTRY.find((s) => s.code === code) || { code, title: code, edition: "" };
    byStandard[code] = {
      code,
      title: meta.title,
      edition: meta.edition || "",
      version: meta.version || "",
      total: 0,
      applicable: 0,
      implemented: 0,
      partiallyImplemented: 0,
      pending: 0,
      nonconforming: 0,
      notApplicable: 0,
      progress: 0,
      certificationStatus: hlsState.certificationStatus?.[code] || "Internal Implementation Only (Not Externally Certified)",
    };
  }

  const byDepartment = {};

  for (const r of allReqs) {
    const rec = implMap[r.requirementId] || {};
    const status = IMPLEMENTATION_STATUSES.includes(rec.status) ? rec.status : "Not Started";
    const dept = (rec.department || "Unassigned").trim() || "Unassigned";

    const cBucket = byClause[r.clauseNumber];
    const sBucket = byStandard[r.standardCode];

    if (cBucket) cBucket.total += 1;
    if (sBucket) sBucket.total += 1;

    if (!byDepartment[dept]) {
      byDepartment[dept] = { department: dept, total: 0, applicable: 0, implemented: 0, inProgress: 0, nonconforming: 0, pending: 0, progress: 0 };
    }
    byDepartment[dept].total += 1;

    if (status === "Not Applicable" && rec.naApprovalStatus === "Approved") {
      notApplicable += 1;
      if (cBucket) cBucket.notApplicable += 1;
      if (sBucket) sBucket.notApplicable += 1;
    } else {
      if (cBucket) cBucket.applicable += 1;
      if (sBucket) sBucket.applicable += 1;
      byDepartment[dept].applicable += 1;

      if (status === "Implemented") {
        implemented += 1;
        if (cBucket) cBucket.implemented += 1;
        if (sBucket) sBucket.implemented += 1;
        byDepartment[dept].implemented += 1;
      } else if (status === "In Progress" || status === "Under Review") {
        partiallyImplemented += 1;
        if (cBucket) {
          if (status === "In Progress") cBucket.inProgress += 1;
          else cBucket.underReview += 1;
        }
        if (sBucket) sBucket.partiallyImplemented += 1;
        byDepartment[dept].inProgress += 1;
      } else if (status === "Nonconforming") {
        nonconforming += 1;
        if (cBucket) cBucket.nonconforming += 1;
        if (sBucket) sBucket.nonconforming += 1;
        byDepartment[dept].nonconforming += 1;
      } else {
        pending += 1;
        if (cBucket) cBucket.notStarted += 1;
        if (sBucket) sBucket.pending += 1;
        byDepartment[dept].pending += 1;
      }

      const linkedDocs = docs.filter(
        (d) => d.requirementId === r.requirementId || (d.standardCode === r.standardCode && d.clauseNumber === r.clauseNumber)
      );
      if ((rec.evidenceIds && rec.evidenceIds.length > 0) || linkedDocs.length > 0) {
        withEvidence += 1;
      }

      if (rec.targetDate && status !== "Implemented" && new Date(rec.targetDate) < now) {
        overdueReqs += 1;
      }
    }
  }

  const clauseProgress = Object.values(byClause).map((c) => {
    const pct = c.applicable > 0 ? Math.round(((c.implemented + c.inProgress * 0.4 + c.underReview * 0.7) / c.applicable) * 100) : 0;
    let status = "Not Started";
    if (c.applicable === 0) status = "No Active Standards";
    else if (c.implemented === c.applicable) status = "Implemented";
    else if (c.nonconforming > 0) status = "Nonconforming";
    else if (c.implemented > 0 || c.inProgress > 0 || c.underReview > 0) status = "In Progress";
    return { ...c, progress: pct, status };
  });

  const standardProgress = Object.values(byStandard).map((s) => {
    const pct = s.applicable > 0 ? Math.round((s.implemented / s.applicable) * 100) : 0;
    return { ...s, progress: pct };
  });

  const departmentProgress = Object.values(byDepartment)
    .map((d) => ({
      ...d,
      progress: d.applicable > 0 ? Math.round((d.implemented / d.applicable) * 100) : 0,
    }))
    .sort((a, b) => b.applicable - a.applicable);

  const totalApplicable = allReqs.length - notApplicable;
  const overallProgress = totalApplicable > 0 ? Math.round((implemented / totalApplicable) * 100) : 0;

  const openCapas = allCapas.filter(
    (c) => !["Closed", "Verified"].includes(c.stage || c.status || "")
  ).length;
  const closedCapas = allCapas.length - openCapas;
  const capaCompletionPct = allCapas.length > 0 ? Math.round((closedCapas / allCapas.length) * 100) : 0;

  const openAuditFindings = (hlsState.auditFindings || []).filter((f) => f.status !== "Closed").length;
  const totalNonconformities = nonconforming + nonconformities.filter((n) => n.stage !== "Closed").length + openAuditFindings;

  // Audit Readiness is strictly computed from real implementation, evidence coverage, and absence of open NCs
  const evidenceCoveragePct = totalApplicable > 0 ? Math.round((withEvidence / totalApplicable) * 100) : 0;
  const ncPenalty = totalApplicable > 0 ? Math.min(30, Math.round((totalNonconformities / Math.max(1, totalApplicable)) * 100)) : 0;
  const auditReadinessPct = totalApplicable > 0 ? Math.max(0, Math.round(overallProgress * 0.7 + evidenceCoveragePct * 0.3 - ncPenalty)) : 0;

  // Fallback legacy hlsProgress so existing test assertions still reflect real saved context/leadership/objectives if no requirement rows are marked yet
  const legacySignals = [
    hlsState.context?.scopeStatement ? 1 : 0,
    hlsState.leadership?.compliancePolicyStatus === "Approved" ? 1 : 0,
    (hlsState.planning?.objectives || []).length > 0 ? 1 : 0,
    (hlsState.documents || []).length > 0 ? 1 : 0,
    audits.length > 0 ? 1 : 0,
  ].reduce((a, b) => a + b, 0);
  const hlsProgress = overallProgress > 0 ? overallProgress : Math.round((legacySignals / 5) * 100);

  return {
    kpis: {
      // Prompt-required HLS Overview KPIs (all derived from actual application data)
      selectedStandardsCount: activeStandards.length,
      totalApplicableRequirements: totalApplicable,
      implementedRequirements: implemented,
      partiallyImplementedRequirements: partiallyImplemented,
      pendingRequirements: pending,
      nonconformitiesCount: totalNonconformities,
      openCorrectiveActions: openCapas,
      auditReadinessPct,
      evidenceCoveragePct,
      overdueActivitiesCount: overdueReqs,
      notApplicableCount: notApplicable,
      // Backward-compatible keys
      hlsProgress,
      systemHealth: auditReadinessPct || hlsProgress,
      applicableStandardsCount: activeStandards.length,
      openGaps: pending + partiallyImplemented + nonconforming,
      highRiskFindings: (crossLinks.risks || []).filter((r) => (r.riskScore || r.inherentScore || 0) >= 12).length + nonconforming,
      pendingClauseReqs: clauseProgress.filter((c) => c.progress < 100).length,
      internalAuditStatus:
        audits.length > 0
          ? `${audits.filter((a) => a.status === "Completed").length}/${audits.length} Completed`
          : "None Scheduled",
      capaCompletionPct,
      managementReviewStatus:
        (hlsState.managementReviews || []).length > 0
          ? hlsState.managementReviews[0].status || "Completed"
          : "Not Yet Conducted",
    },
    clauseProgress,
    standardProgress,
    departmentProgress,
    allRequirementsCount: allReqs.length,
  };
}

// Keep legacy export name for backward compatibility
export function computeClauseProgress(hlsState, crossLinks) {
  return computeHlsAnalytics(hlsState, crossLinks).clauseProgress;
}
