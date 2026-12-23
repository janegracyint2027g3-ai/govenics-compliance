// src/components/hls/HlsClauseRegisters.tsx
// Structured enterprise CRUD registers for ISO Harmonized Structure Clauses 04–10
import { useState } from "react";
import { Link } from "react-router-dom";
import { PlusCircle, CheckCircle2, ShieldCheck, ExternalLink } from "lucide-react";

interface Props {
  section: "clause-04" | "clause-05" | "clause-06" | "clause-07" | "clause-08" | "clause-09" | "clause-10";
  selectedStandard: string;
  data: any;
  submitAction: (action: string, payload: any, msg: string) => Promise<void>;
}

export function HlsClauseRegisters({ section, selectedStandard, data, submitAction }: Props) {
  const hlsState = data?.hlsState || {};
  const cross = data?.crossLinks || {};
  const company = cross.company || {};
  const standardsRegistry: any[] = data?.standardsRegistry || [];
  const currentStdMeta = standardsRegistry.find((s) => s.code === selectedStandard);
  const riskTypes: string[] = currentStdMeta?.riskTypes || ["Management System Risk", "Compliance Risk", "Operational Risk"];

  // Clause 04 states
  const [c04Tab, setC04Tab] = useState<"issues" | "parties" | "scope" | "processes">("issues");
  const [issueForm, setIssueForm] = useState({ type: "Internal", category: "Operational", title: "", impact: "Medium", owner: "" });
  const [partyForm, setPartyForm] = useState({ party: "", category: "Regulatory", requirements: "", isComplianceObligation: true, owner: "" });
  const [procForm, setProcForm] = useState({ processName: "", department: "", owner: "", inputs: "", outputs: "", kpiRef: "" });
  const [scopeForm, setScopeForm] = useState({
    scopeStatement: hlsState.context?.scopeStatement || "",
    climateChangeRelevant: Boolean(hlsState.context?.climateChangeRelevant),
    climateChangeNotes: hlsState.context?.climateChangeNotes || "",
  });

  // Clause 05 states
  const [c05Tab, setC05Tab] = useState<"policies" | "authority" | "commitment" | "reviews">("policies");
  const [polForm, setPolForm] = useState({ policyName: "", version: "v1.0", owner: "", reviewCycle: "Annual" });
  const [authForm, setAuthForm] = useState({ roleName: "", personName: "", department: "", responsibilities: "", authorityLevel: "Approve" });
  const [leadRevForm, setLeadRevForm] = useState({ reviewDate: "", chairperson: "", summary: "" });
  const [commitment, setCommitment] = useState(hlsState.leadership?.commitmentStatement || "");

  // Clause 06 states
  const [c06Tab, setC06Tab] = useState<"risks" | "objectives">("risks");
  const [riskForm, setRiskForm] = useState({ title: "", riskType: riskTypes[0] || "Compliance Risk", department: "", likelihood: 3, impact: 3, treatmentStrategy: "Mitigate", treatmentPlan: "", owner: "", targetDate: "", syncToRiskRegister: true });
  const [objForm, setObjForm] = useState({ title: "", targetMetric: "", department: "", owner: "", deadline: "" });

  // Clause 07 states
  const [c07Tab, setC07Tab] = useState<"competency" | "training" | "resources" | "awareness" | "comms">("competency");
  const [compForm, setCompForm] = useState({ employeeName: "", role: "", department: "", requiredCompetency: "", currentLevel: "Competent", certificateRef: "", expiryDate: "" });
  const [trainForm, setTrainForm] = useState({ programme: "", department: "All", trainer: "", scheduledDate: "", completionRate: "0%" });
  const [resForm, setResForm] = useState({ resourceType: "Infrastructure", name: "", department: "", owner: "", status: "Adequate" });
  const [awareForm, setAwareForm] = useState({ topic: "", audience: "All Employees", conductedDate: "", attendanceCount: 0 });
  const [commForm, setCommForm] = useState({ channelType: "Internal", topic: "", audience: "", frequency: "Quarterly", owner: "" });

  // Clause 08 states
  const [c08Tab, setC08Tab] = useState<"controls" | "inspections" | "suppliers" | "emergency" | "statutory">("controls");
  const [ctrlForm, setCtrlForm] = useState({ controlType: "SOP", title: "", department: "", owner: "", frequency: "Ongoing", evidenceRef: "" });
  const [inspForm, setInspForm] = useState({ title: "", department: "", inspector: "", inspectionDate: "", result: "Conforming", remarks: "" });
  const [supForm, setSupForm] = useState({ supplierName: "", outsourcedProcess: "", riskRating: "Medium", lastEvaluated: "", status: "Approved" });
  const [emgForm, setEmgForm] = useState({ scenario: "", owner: "", lastDrillDate: "", nextDrillDate: "" });

  // Clause 09 states
  const [c09Tab, setC09Tab] = useState<"kpis" | "mrm">("kpis");
  const [kpiForm, setKpiForm] = useState({ name: "", department: "", target: "", actual: "", frequency: "Monthly", owner: "", status: "On Track" });
  const [mrmForm, setMrmForm] = useState({ reviewPeriod: "Q4 2026", chairperson: "Top Management / CEO", attendees: "", decisionsSummary: "", actionItems: "" });

  // Clause 10 states
  const [c10Tab, setC10Tab] = useState<"nc" | "capa_links" | "continual">("nc");
  const [ncForm, setNcForm] = useState({ severity: "Minor", findingTitle: "", correction: "", rootCause: "", correctiveAction: "", preventiveAction: "", department: "", owner: "", targetDate: "", syncToCapa: true });
  const [ciForm, setCiForm] = useState({ title: "", department: "", expectedBenefit: "", owner: "" });

  const tabBtn = (active: boolean) =>
    `px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${active ? "bg-[#0C2D9C] text-white" : "bg-slate-100 text-slate-700 hover:bg-blue-50"}`;

  // ── CLAUSE 04: CONTEXT ───────────────────────────────────────────────────
  if (section === "clause-04") {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-black text-[#0C1B3A]">Clause 04 Registers — Context of {company.companyName || "Organization"}</h3>
          <div className="flex flex-wrap gap-1.5">
            <button type="button" onClick={() => setC04Tab("issues")} className={tabBtn(c04Tab === "issues")}>Internal &amp; External Issues ({(hlsState.context?.issuesRegister || []).length})</button>
            <button type="button" onClick={() => setC04Tab("parties")} className={tabBtn(c04Tab === "parties")}>Interested Parties ({(hlsState.context?.interestedPartiesRegister || []).length})</button>
            <button type="button" onClick={() => setC04Tab("scope")} className={tabBtn(c04Tab === "scope")}>Management System Scope</button>
            <button type="button" onClick={() => setC04Tab("processes")} className={tabBtn(c04Tab === "processes")}>Process Register ({(hlsState.context?.processRegister || []).length})</button>
          </div>
        </div>

        {c04Tab === "issues" && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
              <select value={issueForm.type} onChange={(e) => setIssueForm({ ...issueForm, type: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl bg-white">
                <option value="Internal">Internal Issue</option>
                <option value="External">External Issue</option>
              </select>
              <input type="text" placeholder="Issue description..." value={issueForm.title} onChange={(e) => setIssueForm({ ...issueForm, title: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl sm:col-span-2" />
              <select value={issueForm.impact} onChange={(e) => setIssueForm({ ...issueForm, impact: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl bg-white">
                <option value="High">High Impact</option>
                <option value="Medium">Medium Impact</option>
                <option value="Low">Low Impact</option>
              </select>
              <button type="button" onClick={() => { if (!issueForm.title.trim()) return; submitAction("addContextIssue", { ...issueForm, standardCode: selectedStandard }, "Context issue added."); setIssueForm({ ...issueForm, title: "" }); }} className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold">
                <PlusCircle className="w-3.5 h-3.5" /> Add Issue
              </button>
            </div>
            <div className="space-y-1.5">
              {(hlsState.context?.issuesRegister || []).map((i: any) => (
                <div key={i.id} className="p-3 rounded-xl border border-slate-200 flex justify-between items-center text-xs">
                  <div><span className="px-2 py-0.5 rounded bg-blue-50 text-[#0C2D9C] font-bold mr-2">{i.type}</span><strong>{i.title}</strong> <span className="text-slate-500">({i.standardCode})</span></div>
                  <span className="font-bold text-slate-600">{i.impact} Impact</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {c04Tab === "parties" && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <input type="text" placeholder="Interested party (e.g., Regulators, Patients, Clients)..." value={partyForm.party} onChange={(e) => setPartyForm({ ...partyForm, party: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <input type="text" placeholder="Requirements / expectations..." value={partyForm.requirements} onChange={(e) => setPartyForm({ ...partyForm, requirements: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl sm:col-span-2" />
              <button type="button" onClick={() => { if (!partyForm.party.trim()) return; submitAction("addInterestedParty", { ...partyForm, standardCode: selectedStandard }, "Interested party added."); setPartyForm({ ...partyForm, party: "", requirements: "" }); }} className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold">
                <PlusCircle className="w-3.5 h-3.5" /> Add Party
              </button>
            </div>
            <div className="space-y-1.5">
              {(hlsState.context?.interestedPartiesRegister || []).map((p: any) => (
                <div key={p.id} className="p-3 rounded-xl border border-slate-200 flex justify-between text-xs">
                  <div><strong>{p.party}</strong> — {p.requirements}</div>
                  <span className="text-slate-500">{p.standardCode}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {c04Tab === "scope" && (
          <div className="space-y-3">
            <textarea rows={3} placeholder="Documented Management System Scope (boundaries, locations, facilities, products/services)..." value={scopeForm.scopeStatement} onChange={(e) => setScopeForm({ ...scopeForm, scopeStatement: e.target.value })} className="w-full p-2.5 text-xs border border-slate-200 rounded-xl" />
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
              <input type="checkbox" checked={scopeForm.climateChangeRelevant} onChange={(e) => setScopeForm({ ...scopeForm, climateChangeRelevant: e.target.checked })} />
              <span>Climate change is relevant to our Management System context (ISO Amd 1:2024)</span>
            </label>
            {scopeForm.climateChangeRelevant && (
              <input type="text" placeholder="Climate change relevance & interested party expectations..." value={scopeForm.climateChangeNotes} onChange={(e) => setScopeForm({ ...scopeForm, climateChangeNotes: e.target.value })} className="w-full p-2.5 text-xs border border-slate-200 rounded-xl" />
            )}
            <button type="button" onClick={() => submitAction("saveContext", scopeForm, "Management System Scope saved.")} className="px-4 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold">
              Save Scope &amp; Climate Assessment
            </button>
          </div>
        )}

        {c04Tab === "processes" && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
              <input type="text" placeholder="Process name..." value={procForm.processName} onChange={(e) => setProcForm({ ...procForm, processName: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <input type="text" placeholder="Department..." value={procForm.department} onChange={(e) => setProcForm({ ...procForm, department: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <input type="text" placeholder="Process Owner..." value={procForm.owner} onChange={(e) => setProcForm({ ...procForm, owner: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <input type="text" placeholder="Key Inputs / Outputs..." value={procForm.outputs} onChange={(e) => setProcForm({ ...procForm, outputs: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <button type="button" onClick={() => { if (!procForm.processName.trim()) return; submitAction("addProcess", { ...procForm, standardCode: selectedStandard }, "Process added."); setProcForm({ processName: "", department: "", owner: "", inputs: "", outputs: "", kpiRef: "" }); }} className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold">
                <PlusCircle className="w-3.5 h-3.5" /> Add Process
              </button>
            </div>
            <div className="space-y-1.5">
              {(hlsState.context?.processRegister || []).map((pr: any) => (
                <div key={pr.id} className="p-3 rounded-xl border border-slate-200 flex justify-between text-xs">
                  <div><strong>{pr.processName}</strong> ({pr.department || "General"}) — {pr.outputs}</div>
                  <span className="text-slate-500">Owner: {pr.owner}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── CLAUSE 05: LEADERSHIP ────────────────────────────────────────────────
  if (section === "clause-05") {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-black text-[#0C1B3A]">Clause 05 Registers — Leadership, Policies &amp; Authority</h3>
          <div className="flex flex-wrap gap-1.5">
            <button type="button" onClick={() => setC05Tab("policies")} className={tabBtn(c05Tab === "policies")}>ISO Policies ({(hlsState.leadership?.policiesRegister || []).length})</button>
            <button type="button" onClick={() => setC05Tab("authority")} className={tabBtn(c05Tab === "authority")}>Roles &amp; Authority Matrix ({(hlsState.leadership?.authorityRoles || []).length})</button>
            <button type="button" onClick={() => setC05Tab("commitment")} className={tabBtn(c05Tab === "commitment")}>Leadership Commitment</button>
            <button type="button" onClick={() => setC05Tab("reviews")} className={tabBtn(c05Tab === "reviews")}>Leadership Reviews ({(hlsState.leadership?.leadershipReviews || []).length})</button>
          </div>
        </div>

        {c05Tab === "policies" && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <input type="text" placeholder="ISO Policy name (e.g., Quality Policy, InfoSec Policy)..." value={polForm.policyName} onChange={(e) => setPolForm({ ...polForm, policyName: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl sm:col-span-2" />
              <input type="text" placeholder="Policy Owner..." value={polForm.owner} onChange={(e) => setPolForm({ ...polForm, owner: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <button type="button" onClick={() => { if (!polForm.policyName.trim()) return; submitAction("addPolicy", { ...polForm, standardCode: selectedStandard }, "ISO Policy registered."); setPolForm({ ...polForm, policyName: "" }); }} className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold">
                <PlusCircle className="w-3.5 h-3.5" /> Add Policy
              </button>
            </div>
            <div className="space-y-1.5">
              {(hlsState.leadership?.policiesRegister || []).map((p: any) => (
                <div key={p.id} className="p-3 rounded-xl border border-slate-200 flex flex-wrap justify-between items-center gap-2 text-xs">
                  <div><strong>{p.policyName}</strong> ({p.standardCode} · {p.version}) · Owner: {p.owner}</div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${p.approvalStatus === "Approved" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>{p.approvalStatus}</span>
                    {p.approvalStatus !== "Approved" && (
                      <button type="button" onClick={() => submitAction("approvePolicy", { policyId: p.id, policyName: p.policyName, decision: "Approved" }, `${p.policyName} approved.`)} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold">
                        Approve
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {c05Tab === "authority" && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
              <input type="text" placeholder="Role (e.g., QMS Lead, CISO)..." value={authForm.roleName} onChange={(e) => setAuthForm({ ...authForm, roleName: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <input type="text" placeholder="Assigned Person..." value={authForm.personName} onChange={(e) => setAuthForm({ ...authForm, personName: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <input type="text" placeholder="Department..." value={authForm.department} onChange={(e) => setAuthForm({ ...authForm, department: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <input type="text" placeholder="Key Responsibilities..." value={authForm.responsibilities} onChange={(e) => setAuthForm({ ...authForm, responsibilities: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <button type="button" onClick={() => { if (!authForm.roleName.trim()) return; submitAction("addAuthorityRole", { ...authForm, standardCode: selectedStandard }, "Authority role saved."); setAuthForm({ roleName: "", personName: "", department: "", responsibilities: "", authorityLevel: "Approve" }); }} className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold">
                <PlusCircle className="w-3.5 h-3.5" /> Add Role
              </button>
            </div>
            <div className="space-y-1.5">
              {(hlsState.leadership?.authorityRoles || []).map((a: any) => (
                <div key={a.id} className="p-3 rounded-xl border border-slate-200 flex justify-between text-xs">
                  <div><strong>{a.roleName}</strong> — {a.personName || "Unassigned"} ({a.department}) · {a.responsibilities}</div>
                  <span className="text-[#0C2D9C] font-bold">{a.standardCode}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {c05Tab === "commitment" && (
          <div className="space-y-3">
            <textarea rows={3} placeholder="Top management commitment statement demonstrating accountability for management system effectiveness..." value={commitment} onChange={(e) => setCommitment(e.target.value)} className="w-full p-2.5 text-xs border border-slate-200 rounded-xl" />
            <button type="button" onClick={() => submitAction("saveLeadership", { commitmentStatement: commitment }, "Leadership commitment saved.")} className="px-4 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold">
              Save Commitment Statement
            </button>
          </div>
        )}

        {c05Tab === "reviews" && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <input type="date" value={leadRevForm.reviewDate} onChange={(e) => setLeadRevForm({ ...leadRevForm, reviewDate: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <input type="text" placeholder="Chairperson..." value={leadRevForm.chairperson} onChange={(e) => setLeadRevForm({ ...leadRevForm, chairperson: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <input type="text" placeholder="Review outcomes & decisions..." value={leadRevForm.summary} onChange={(e) => setLeadRevForm({ ...leadRevForm, summary: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <button type="button" onClick={() => { if (!leadRevForm.summary.trim()) return; submitAction("addLeadershipReview", { ...leadRevForm, standardCode: selectedStandard }, "Leadership review logged."); setLeadRevForm({ reviewDate: "", chairperson: "", summary: "" }); }} className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold">
                <PlusCircle className="w-3.5 h-3.5" /> Log Review
              </button>
            </div>
            <div className="space-y-1.5">
              {(hlsState.leadership?.leadershipReviews || []).map((r: any) => (
                <div key={r.id} className="p-3 rounded-xl border border-slate-200 flex justify-between text-xs">
                  <div><strong>{r.reviewDate}</strong> ({r.chairperson}) — {r.summary}</div>
                  <span className="text-emerald-700 font-bold">{r.status}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── CLAUSE 06: PLANNING (RISK REGISTER INTEGRATION + ISO OBJECTIVES) ─────
  if (section === "clause-06") {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-black text-[#0C1B3A]">Clause 06 Registers — Risk &amp; Opportunity ({selectedStandard}) &amp; ISO Objectives</h3>
          <div className="flex gap-1.5">
            <button type="button" onClick={() => setC06Tab("risks")} className={tabBtn(c06Tab === "risks")}>Risk &amp; Opportunity ({(hlsState.planning?.riskOpportunities || []).length})</button>
            <button type="button" onClick={() => setC06Tab("objectives")} className={tabBtn(c06Tab === "objectives")}>ISO Objectives &amp; Action Plans ({(hlsState.planning?.objectives || []).length})</button>
          </div>
        </div>

        {c06Tab === "risks" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input type="text" placeholder={`Risk / Opportunity title for ${selectedStandard}...`} value={riskForm.title} onChange={(e) => setRiskForm({ ...riskForm, title: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <select value={riskForm.riskType} onChange={(e) => setRiskForm({ ...riskForm, riskType: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl bg-white">
                {riskTypes.map((rt) => <option key={rt} value={rt}>{rt}</option>)}
              </select>
              <input type="text" placeholder="Department & Owner..." value={riskForm.department} onChange={(e) => setRiskForm({ ...riskForm, department: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <select value={riskForm.likelihood} onChange={(e) => setRiskForm({ ...riskForm, likelihood: Number(e.target.value) })} className="p-2 text-xs border border-slate-200 rounded-xl bg-white">
                {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>Likelihood: {n}</option>)}
              </select>
              <select value={riskForm.impact} onChange={(e) => setRiskForm({ ...riskForm, impact: Number(e.target.value) })} className="p-2 text-xs border border-slate-200 rounded-xl bg-white">
                {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>Impact: {n}</option>)}
              </select>
              <input type="text" placeholder="Risk treatment plan..." value={riskForm.treatmentPlan} onChange={(e) => setRiskForm({ ...riskForm, treatmentPlan: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input type="checkbox" checked={riskForm.syncToRiskRegister} onChange={(e) => setRiskForm({ ...riskForm, syncToRiskRegister: e.target.checked })} />
                <span>Also register in Enterprise Risk Register (prevents siloed risk tracking)</span>
              </label>
              <button type="button" onClick={() => { if (!riskForm.title.trim()) return; submitAction("addRiskOpportunity", { ...riskForm, standardCode: selectedStandard }, "Risk/Opportunity added & synced to Risk Register."); setRiskForm({ ...riskForm, title: "", treatmentPlan: "" }); }} className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold">
                <PlusCircle className="w-3.5 h-3.5" /> Add Risk / Opportunity
              </button>
            </div>
            <div className="space-y-1.5">
              {(hlsState.planning?.riskOpportunities || []).map((r: any) => (
                <div key={r.id} className="p-3 rounded-xl border border-slate-200 flex flex-wrap justify-between gap-2 text-xs">
                  <div>
                    <span className="px-2 py-0.5 rounded bg-blue-50 text-[#0C2D9C] font-bold mr-2">{r.standardCode}</span>
                    <strong>{r.title}</strong> · <span className="text-slate-600">{r.riskType}</span>
                    {r.treatmentPlan && <div className="text-[11px] text-slate-500 mt-0.5">Treatment: {r.treatmentPlan}</div>}
                  </div>
                  <div className="text-right">
                    <span className="font-black text-rose-700">Score {r.score} ({r.level})</span>
                    {r.linkedRiskId && <div className="text-[10px] text-emerald-700 font-bold">Synced to Risk Register</div>}
                  </div>
                </div>
              ))}
            </div>
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="font-bold text-slate-700">Connected Enterprise Risk Register: {(cross.risks || []).length} total risks</span>
              <Link to="/risk-register" className="inline-flex items-center gap-1 font-bold text-[#0C2D9C] hover:underline">Open Enterprise Risk Register <ExternalLink className="w-3 h-3" /></Link>
            </div>
          </div>
        )}

        {c06Tab === "objectives" && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
              <input type="text" placeholder="Measurable ISO Objective..." value={objForm.title} onChange={(e) => setObjForm({ ...objForm, title: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl sm:col-span-2" />
              <input type="text" placeholder="Target metric..." value={objForm.targetMetric} onChange={(e) => setObjForm({ ...objForm, targetMetric: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <input type="date" value={objForm.deadline} onChange={(e) => setObjForm({ ...objForm, deadline: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <button type="button" onClick={() => { if (!objForm.title.trim()) return; submitAction("addObjective", { ...objForm, standardCode: selectedStandard }, "ISO Objective added."); setObjForm({ title: "", targetMetric: "", department: "", owner: "", deadline: "" }); }} className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold">
                <PlusCircle className="w-3.5 h-3.5" /> Add Objective
              </button>
            </div>
            <div className="space-y-1.5">
              {(hlsState.planning?.objectives || []).map((o: any) => (
                <div key={o.id} className="p-3 rounded-xl border border-slate-200 flex justify-between text-xs">
                  <div><strong>{o.title}</strong> {o.targetMetric ? `· Target: ${o.targetMetric}` : ""}</div>
                  <span className="text-slate-500">{o.standardCode || "ISO"} · Due: {o.deadline || "Ongoing"}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── CLAUSE 07: SUPPORT ───────────────────────────────────────────────────
  if (section === "clause-07") {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-black text-[#0C1B3A]">Clause 07 Registers — Resources, Competency, Training, Awareness &amp; Communication</h3>
          <div className="flex flex-wrap gap-1.5">
            <button type="button" onClick={() => setC07Tab("competency")} className={tabBtn(c07Tab === "competency")}>Competency Matrix ({(hlsState.support?.competencies || []).length})</button>
            <button type="button" onClick={() => setC07Tab("training")} className={tabBtn(c07Tab === "training")}>Training ({(hlsState.support?.trainings || []).length})</button>
            <button type="button" onClick={() => setC07Tab("resources")} className={tabBtn(c07Tab === "resources")}>Resources ({(hlsState.support?.resources || []).length})</button>
            <button type="button" onClick={() => setC07Tab("awareness")} className={tabBtn(c07Tab === "awareness")}>Awareness ({(hlsState.support?.awarenessLogs || []).length})</button>
            <button type="button" onClick={() => setC07Tab("comms")} className={tabBtn(c07Tab === "comms")}>Communication ({(hlsState.support?.communications || []).length})</button>
          </div>
        </div>

        {c07Tab === "competency" && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
              <input type="text" placeholder="Employee name..." value={compForm.employeeName} onChange={(e) => setCompForm({ ...compForm, employeeName: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <input type="text" placeholder="Role / Dept..." value={compForm.role} onChange={(e) => setCompForm({ ...compForm, role: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <input type="text" placeholder="Required competency / cert..." value={compForm.requiredCompetency} onChange={(e) => setCompForm({ ...compForm, requiredCompetency: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <input type="text" placeholder="Certificate ref..." value={compForm.certificateRef} onChange={(e) => setCompForm({ ...compForm, certificateRef: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <button type="button" onClick={() => { if (!compForm.employeeName.trim()) return; submitAction("addCompetency", { ...compForm, standardCode: selectedStandard }, "Competency record saved."); setCompForm({ employeeName: "", role: "", department: "", requiredCompetency: "", currentLevel: "Competent", certificateRef: "", expiryDate: "" }); }} className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold">
                <PlusCircle className="w-3.5 h-3.5" /> Add Competency
              </button>
            </div>
            {(hlsState.support?.competencies || []).map((c: any) => (
              <div key={c.id} className="p-3 rounded-xl border border-slate-200 flex justify-between text-xs">
                <div><strong>{c.employeeName}</strong> ({c.role}) — {c.requiredCompetency} {c.certificateRef ? `· Cert: ${c.certificateRef}` : ""}</div>
                <span className="font-bold text-emerald-700">{c.currentLevel}</span>
              </div>
            ))}
          </div>
        )}

        {c07Tab === "training" && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <input type="text" placeholder="Training programme..." value={trainForm.programme} onChange={(e) => setTrainForm({ ...trainForm, programme: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <input type="text" placeholder="Department..." value={trainForm.department} onChange={(e) => setTrainForm({ ...trainForm, department: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <input type="date" value={trainForm.scheduledDate} onChange={(e) => setTrainForm({ ...trainForm, scheduledDate: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <button type="button" onClick={() => { if (!trainForm.programme.trim()) return; submitAction("addTraining", { ...trainForm, standardCode: selectedStandard }, "Training scheduled."); setTrainForm({ programme: "", department: "All", trainer: "", scheduledDate: "", completionRate: "0%" }); }} className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold">
                <PlusCircle className="w-3.5 h-3.5" /> Schedule Training
              </button>
            </div>
            {(hlsState.support?.trainings || []).map((t: any) => (
              <div key={t.id} className="p-3 rounded-xl border border-slate-200 flex justify-between text-xs">
                <div><strong>{t.programme}</strong> ({t.department}) · {t.scheduledDate || "Scheduled"}</div>
                <span className="font-bold text-[#0C2D9C]">{t.completionRate}</span>
              </div>
            ))}
          </div>
        )}

        {c07Tab === "resources" && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <select value={resForm.resourceType} onChange={(e) => setResForm({ ...resForm, resourceType: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl bg-white">
                <option value="Infrastructure">Infrastructure</option>
                <option value="Human Resource">Human Resource</option>
                <option value="Monitoring Equipment">Monitoring / Calibration Equipment</option>
                <option value="Budget / IT">Budget / IT Systems</option>
              </select>
              <input type="text" placeholder="Resource description..." value={resForm.name} onChange={(e) => setResForm({ ...resForm, name: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl sm:col-span-2" />
              <button type="button" onClick={() => { if (!resForm.name.trim()) return; submitAction("addResource", { ...resForm, standardCode: selectedStandard }, "Resource added."); setResForm({ ...resForm, name: "" }); }} className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold">
                <PlusCircle className="w-3.5 h-3.5" /> Add Resource
              </button>
            </div>
            {(hlsState.support?.resources || []).map((r: any) => (
              <div key={r.id} className="p-3 rounded-xl border border-slate-200 flex justify-between text-xs">
                <div><strong>{r.resourceType}</strong>: {r.name}</div>
                <span className="font-bold text-emerald-700">{r.status}</span>
              </div>
            ))}
          </div>
        )}

        {c07Tab === "awareness" && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <input type="text" placeholder="Awareness topic..." value={awareForm.topic} onChange={(e) => setAwareForm({ ...awareForm, topic: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl sm:col-span-2" />
              <input type="date" value={awareForm.conductedDate} onChange={(e) => setAwareForm({ ...awareForm, conductedDate: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <button type="button" onClick={() => { if (!awareForm.topic.trim()) return; submitAction("addAwareness", { ...awareForm, standardCode: selectedStandard }, "Awareness activity logged."); setAwareForm({ ...awareForm, topic: "" }); }} className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold">
                <PlusCircle className="w-3.5 h-3.5" /> Log Awareness
              </button>
            </div>
            {(hlsState.support?.awarenessLogs || []).map((a: any) => (
              <div key={a.id} className="p-3 rounded-xl border border-slate-200 flex justify-between text-xs">
                <div><strong>{a.topic}</strong> ({a.audience})</div>
                <span className="text-slate-500">{a.conductedDate}</span>
              </div>
            ))}
          </div>
        )}

        {c07Tab === "comms" && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <select value={commForm.channelType} onChange={(e) => setCommForm({ ...commForm, channelType: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl bg-white">
                <option value="Internal">Internal Communication</option>
                <option value="External">External / Regulatory Communication</option>
              </select>
              <input type="text" placeholder="What is communicated..." value={commForm.topic} onChange={(e) => setCommForm({ ...commForm, topic: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <input type="text" placeholder="Target audience..." value={commForm.audience} onChange={(e) => setCommForm({ ...commForm, audience: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <button type="button" onClick={() => { if (!commForm.topic.trim()) return; submitAction("addCommunication", { ...commForm, standardCode: selectedStandard }, "Communication entry saved."); setCommForm({ ...commForm, topic: "", audience: "" }); }} className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold">
                <PlusCircle className="w-3.5 h-3.5" /> Add Entry
              </button>
            </div>
            {(hlsState.support?.communications || []).map((cm: any) => (
              <div key={cm.id} className="p-3 rounded-xl border border-slate-200 flex justify-between text-xs">
                <div><span className="font-bold text-[#0C2D9C] mr-2">[{cm.channelType}]</span><strong>{cm.topic}</strong> → {cm.audience}</div>
                <span className="text-slate-500">{cm.frequency}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // ── CLAUSE 08: OPERATION ─────────────────────────────────────────────────
  if (section === "clause-08") {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-black text-[#0C1B3A]">Clause 08 Registers — Operational Controls, SOPs, Inspections, Suppliers &amp; Emergency</h3>
          <div className="flex flex-wrap gap-1.5">
            <button type="button" onClick={() => setC08Tab("controls")} className={tabBtn(c08Tab === "controls")}>SOPs &amp; Controls ({(hlsState.operation?.controls || []).length})</button>
            <button type="button" onClick={() => setC08Tab("inspections")} className={tabBtn(c08Tab === "inspections")}>Inspections ({(hlsState.operation?.inspections || []).length})</button>
            <button type="button" onClick={() => setC08Tab("suppliers")} className={tabBtn(c08Tab === "suppliers")}>Suppliers / Outsourcing ({(hlsState.operation?.suppliers || []).length})</button>
            <button type="button" onClick={() => setC08Tab("emergency")} className={tabBtn(c08Tab === "emergency")}>Emergency Preparedness ({(hlsState.operation?.emergencyPlans || []).length})</button>
            <button type="button" onClick={() => setC08Tab("statutory")} className={tabBtn(c08Tab === "statutory")}>Statutory Execution ({(cross.obligations || []).length})</button>
          </div>
        </div>

        {c08Tab === "controls" && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
              <select value={ctrlForm.controlType} onChange={(e) => setCtrlForm({ ...ctrlForm, controlType: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl bg-white">
                <option value="SOP">SOP</option>
                <option value="Work Instruction">Work Instruction</option>
                <option value="Process Control">Process Control</option>
              </select>
              <input type="text" placeholder="Procedure / control title..." value={ctrlForm.title} onChange={(e) => setCtrlForm({ ...ctrlForm, title: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl sm:col-span-2" />
              <input type="text" placeholder="Owner / Dept..." value={ctrlForm.owner} onChange={(e) => setCtrlForm({ ...ctrlForm, owner: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <button type="button" onClick={() => { if (!ctrlForm.title.trim()) return; submitAction("addOperationalControl", { ...ctrlForm, standardCode: selectedStandard }, "Operational control saved."); setCtrlForm({ ...ctrlForm, title: "" }); }} className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold">
                <PlusCircle className="w-3.5 h-3.5" /> Add Control
              </button>
            </div>
            {(hlsState.operation?.controls || []).map((c: any) => (
              <div key={c.id} className="p-3 rounded-xl border border-slate-200 flex justify-between text-xs">
                <div><span className="px-2 py-0.5 rounded bg-blue-50 text-[#0C2D9C] font-bold mr-2">{c.controlType}</span><strong>{c.title}</strong> ({c.standardCode})</div>
                <span className="text-slate-500">Owner: {c.owner}</span>
              </div>
            ))}
          </div>
        )}

        {c08Tab === "inspections" && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <input type="text" placeholder="Inspection title..." value={inspForm.title} onChange={(e) => setInspForm({ ...inspForm, title: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <input type="date" value={inspForm.inspectionDate} onChange={(e) => setInspForm({ ...inspForm, inspectionDate: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <select value={inspForm.result} onChange={(e) => setInspForm({ ...inspForm, result: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl bg-white">
                <option value="Conforming">Conforming</option>
                <option value="Minor Observation">Minor Observation</option>
                <option value="Nonconforming">Nonconforming</option>
              </select>
              <button type="button" onClick={() => { if (!inspForm.title.trim()) return; submitAction("addInspection", { ...inspForm, standardCode: selectedStandard }, "Inspection logged."); setInspForm({ ...inspForm, title: "" }); }} className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold">
                <PlusCircle className="w-3.5 h-3.5" /> Log Inspection
              </button>
            </div>
            {(hlsState.operation?.inspections || []).map((i: any) => (
              <div key={i.id} className="p-3 rounded-xl border border-slate-200 flex justify-between text-xs">
                <div><strong>{i.title}</strong> ({i.inspectionDate})</div>
                <span className="font-bold text-[#0C2D9C]">{i.result}</span>
              </div>
            ))}
          </div>
        )}

        {c08Tab === "suppliers" && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <input type="text" placeholder="Supplier / external provider..." value={supForm.supplierName} onChange={(e) => setSupForm({ ...supForm, supplierName: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <input type="text" placeholder="Outsourced process / material..." value={supForm.outsourcedProcess} onChange={(e) => setSupForm({ ...supForm, outsourcedProcess: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <select value={supForm.riskRating} onChange={(e) => setSupForm({ ...supForm, riskRating: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl bg-white">
                <option value="High">High Risk</option>
                <option value="Medium">Medium Risk</option>
                <option value="Low">Low Risk</option>
              </select>
              <button type="button" onClick={() => { if (!supForm.supplierName.trim()) return; submitAction("addSupplierControl", { ...supForm, standardCode: selectedStandard }, "Supplier control added."); setSupForm({ ...supForm, supplierName: "", outsourcedProcess: "" }); }} className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold">
                <PlusCircle className="w-3.5 h-3.5" /> Add Supplier
              </button>
            </div>
            {(hlsState.operation?.suppliers || []).map((s: any) => (
              <div key={s.id} className="p-3 rounded-xl border border-slate-200 flex justify-between text-xs">
                <div><strong>{s.supplierName}</strong> — {s.outsourcedProcess}</div>
                <span className="font-bold text-slate-700">{s.riskRating} Risk · {s.status}</span>
              </div>
            ))}
          </div>
        )}

        {c08Tab === "emergency" && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <input type="text" placeholder="Emergency scenario (Fire, Spill, Cyber Breach, Recall)..." value={emgForm.scenario} onChange={(e) => setEmgForm({ ...emgForm, scenario: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl sm:col-span-2" />
              <input type="date" value={emgForm.nextDrillDate} onChange={(e) => setEmgForm({ ...emgForm, nextDrillDate: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <button type="button" onClick={() => { if (!emgForm.scenario.trim()) return; submitAction("addEmergencyPlan", { ...emgForm, standardCode: selectedStandard }, "Emergency plan added."); setEmgForm({ ...emgForm, scenario: "" }); }} className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold">
                <PlusCircle className="w-3.5 h-3.5" /> Add Plan
              </button>
            </div>
            {(hlsState.operation?.emergencyPlans || []).map((e: any) => (
              <div key={e.id} className="p-3 rounded-xl border border-slate-200 flex justify-between text-xs">
                <div><strong>{e.scenario}</strong> ({e.standardCode})</div>
                <span className="text-slate-500">Next Drill: {e.nextDrillDate || "TBD"}</span>
              </div>
            ))}
          </div>
        )}

        {c08Tab === "statutory" && (
          <div className="overflow-x-auto max-h-80 border border-slate-200 rounded-xl">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
                <tr><th className="p-3">Obligation</th><th className="p-3">Legislation</th><th className="p-3">Deadline</th><th className="p-3">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(cross.obligations || []).slice(0, 30).map((o: any) => (
                  <tr key={o.ruleId}>
                    <td className="p-3 font-bold text-slate-900">{o.title}</td>
                    <td className="p-3 text-slate-600">{o.legislation}</td>
                    <td className="p-3 text-slate-700">{o.deadline}</td>
                    <td className="p-3 font-bold text-[#0C2D9C]">{o.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  // ── CLAUSE 09: PERFORMANCE EVALUATION ────────────────────────────────────
  if (section === "clause-09") {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-black text-[#0C1B3A]">Clause 09 Registers — KPI Monitoring &amp; Management Review</h3>
          <div className="flex flex-wrap items-center gap-1.5">
            <button type="button" onClick={() => setC09Tab("kpis")} className={tabBtn(c09Tab === "kpis")}>KPI Register ({(hlsState.performance?.kpis || []).length})</button>
            <button type="button" onClick={() => setC09Tab("mrm")} className={tabBtn(c09Tab === "mrm")}>Management Reviews ({(hlsState.managementReviews || []).length})</button>
            <Link to="/grc/hsl-core/audits" className="px-3 py-1.5 rounded-xl text-xs font-bold bg-blue-50 text-[#0C2D9C] hover:bg-blue-100">
              Internal Audit Programme →
            </Link>
          </div>
        </div>

        {c09Tab === "kpis" && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
              <input type="text" placeholder="KPI / Metric name..." value={kpiForm.name} onChange={(e) => setKpiForm({ ...kpiForm, name: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl sm:col-span-2" />
              <input type="text" placeholder="Target (e.g., ≥ 98%)..." value={kpiForm.target} onChange={(e) => setKpiForm({ ...kpiForm, target: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <input type="text" placeholder="Actual..." value={kpiForm.actual} onChange={(e) => setKpiForm({ ...kpiForm, actual: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <button type="button" onClick={() => { if (!kpiForm.name.trim()) return; submitAction("addKpi", { ...kpiForm, standardCode: selectedStandard }, "KPI registered."); setKpiForm({ ...kpiForm, name: "", target: "", actual: "" }); }} className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold">
                <PlusCircle className="w-3.5 h-3.5" /> Add KPI
              </button>
            </div>
            {(hlsState.performance?.kpis || []).map((k: any) => (
              <div key={k.id} className="p-3 rounded-xl border border-slate-200 flex justify-between text-xs">
                <div><strong>{k.name}</strong> ({k.standardCode}) · Target: {k.target} · Actual: <strong>{k.actual || "Pending"}</strong></div>
                <span className="font-bold text-emerald-700">{k.status}</span>
              </div>
            ))}
          </div>
        )}

        {c09Tab === "mrm" && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <input type="text" placeholder="Review Period (e.g., Q4 2026)" value={mrmForm.reviewPeriod} onChange={(e) => setMrmForm({ ...mrmForm, reviewPeriod: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <input type="text" placeholder="Chairperson..." value={mrmForm.chairperson} onChange={(e) => setMrmForm({ ...mrmForm, chairperson: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <input type="text" placeholder="Decisions & action items..." value={mrmForm.decisionsSummary} onChange={(e) => setMrmForm({ ...mrmForm, decisionsSummary: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
              <button type="button" onClick={() => { if (!mrmForm.decisionsSummary.trim()) return; submitAction("addManagementReview", { ...mrmForm, standardCode: selectedStandard }, "Management Review logged."); setMrmForm({ ...mrmForm, decisionsSummary: "" }); }} className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold">
                <PlusCircle className="w-3.5 h-3.5" /> Log MRM
              </button>
            </div>
            {(hlsState.managementReviews || []).map((m: any) => (
              <div key={m.id} className="p-3 rounded-xl border border-slate-200 flex justify-between text-xs">
                <div><strong>{m.reviewPeriod}</strong> ({m.chairperson}) — {m.decisionsSummary}</div>
                <span className="font-bold text-emerald-700">{m.status}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // ── CLAUSE 10: IMPROVEMENT (NONCONFORMITY, RCA, CAPA & EFFECTIVENESS) ────
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-black text-[#0C1B3A]">Clause 10 Registers — Nonconformity, RCA, CAPA &amp; Continual Improvement</h3>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" onClick={() => setC10Tab("nc")} className={tabBtn(c10Tab === "nc")}>Nonconformities &amp; CAPA ({(hlsState.improvements || []).length})</button>
          <button type="button" onClick={() => setC10Tab("capa_links")} className={tabBtn(c10Tab === "capa_links")}>Connected Remediation CAPAs ({(cross.capas || []).length})</button>
          <button type="button" onClick={() => setC10Tab("continual")} className={tabBtn(c10Tab === "continual")}>Continual Improvement ({(hlsState.continualImprovements || []).length})</button>
        </div>
      </div>

      {c10Tab === "nc" && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <select value={ncForm.severity} onChange={(e) => setNcForm({ ...ncForm, severity: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl bg-white">
              <option value="Major">Major Nonconformity</option>
              <option value="Minor">Minor Nonconformity</option>
              <option value="Observation">Observation / OFI</option>
            </select>
            <input type="text" placeholder="Nonconformity / finding title..." value={ncForm.findingTitle} onChange={(e) => setNcForm({ ...ncForm, findingTitle: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl sm:col-span-2" />
            <input type="text" placeholder="Immediate correction..." value={ncForm.correction} onChange={(e) => setNcForm({ ...ncForm, correction: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
            <input type="text" placeholder="Root Cause Analysis (RCA)..." value={ncForm.rootCause} onChange={(e) => setNcForm({ ...ncForm, rootCause: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
            <input type="text" placeholder="Corrective Action..." value={ncForm.correctiveAction} onChange={(e) => setNcForm({ ...ncForm, correctiveAction: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input type="checkbox" checked={ncForm.syncToCapa} onChange={(e) => setNcForm({ ...ncForm, syncToCapa: e.target.checked })} />
              <span>Automatically create linked CAPA in Enterprise Remediation &amp; CAPA module</span>
            </label>
            <button type="button" onClick={() => { if (!ncForm.findingTitle.trim()) return; submitAction("addNonconformity", { ...ncForm, standardCode: selectedStandard }, "Nonconformity & CAPA recorded."); setNcForm({ ...ncForm, findingTitle: "", correction: "", rootCause: "", correctiveAction: "" }); }} className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold">
              <PlusCircle className="w-3.5 h-3.5" /> Log Nonconformity &amp; CAPA
            </button>
          </div>
          <div className="space-y-2">
            {(hlsState.improvements || []).map((im: any) => (
              <div key={im.id} className="p-3 rounded-xl border border-slate-200 flex flex-wrap justify-between items-center gap-2 text-xs">
                <div>
                  <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 font-bold mr-2">{im.severity || "NC"}</span>
                  <strong>{im.findingTitle}</strong> ({im.standardCode || "ISO"})
                  <div className="text-[11px] text-slate-600 mt-0.5">RCA: {im.rootCause || "Pending"} · Corrective Action: {im.correctiveAction || "Pending"}</div>
                </div>
                <div className="flex items-center gap-2">
                  {im.effectivenessVerified ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px]">
                      <CheckCircle2 className="w-3 h-3" /> Verified &amp; Closed
                    </span>
                  ) : (
                    <button type="button" onClick={() => submitAction("verifyCapaEffectiveness", { improvementId: im.id, verificationNotes: "Effectiveness verified by Compliance Reviewer." }, "CAPA effectiveness verified & closed.")} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-[10px] font-bold">
                      <ShieldCheck className="w-3 h-3" /> Verify Effectiveness &amp; Close
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {c10Tab === "capa_links" && (
        <div className="space-y-2">
          {(cross.capas || []).length === 0 ? (
            <p className="text-xs text-slate-500">No linked Enterprise CAPA records yet.</p>
          ) : (
            (cross.capas || []).map((c: any) => (
              <div key={c.capaId || c.id} className="p-3 rounded-xl border border-slate-200 flex justify-between text-xs">
                <div><strong>{c.title}</strong> ({c.regulation || c.department})</div>
                <span className="font-bold text-[#0C2D9C]">{c.stage || c.status}</span>
              </div>
            ))
          )}
        </div>
      )}

      {c10Tab === "continual" && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input type="text" placeholder="Continual improvement initiative..." value={ciForm.title} onChange={(e) => setCiForm({ ...ciForm, title: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl sm:col-span-2" />
            <input type="text" placeholder="Expected benefit..." value={ciForm.expectedBenefit} onChange={(e) => setCiForm({ ...ciForm, expectedBenefit: e.target.value })} className="p-2 text-xs border border-slate-200 rounded-xl" />
            <button type="button" onClick={() => { if (!ciForm.title.trim()) return; submitAction("addContinualImprovement", { ...ciForm, standardCode: selectedStandard }, "Continual improvement added."); setCiForm({ title: "", department: "", expectedBenefit: "", owner: "" }); }} className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold">
              <PlusCircle className="w-3.5 h-3.5" /> Add Initiative
            </button>
          </div>
          {(hlsState.continualImprovements || []).map((ci: any) => (
            <div key={ci.id} className="p-3 rounded-xl border border-slate-200 flex justify-between text-xs">
              <div><strong>{ci.title}</strong> — {ci.expectedBenefit}</div>
              <span className="font-bold text-[#0C2D9C]">{ci.status}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
