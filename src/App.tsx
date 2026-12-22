import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, useParams } from "react-router-dom";
import { AuthProvider } from "@/context/AuthContext";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import AuthCallbackPage from "@/pages/AuthCallbackPage";
import DashboardPage from "@/pages/DashboardPage";
import ComplianceAssessmentPage from "@/pages/ComplianceAssessmentPage";
import ComplianceAssessmentsPage from "@/pages/grc/ComplianceAssessmentsPage";
import GapAnalysisPage from "@/pages/grc/GapAnalysisPage";
import RiskAssessmentPage from "@/pages/grc/RiskAssessmentPage";
import RemediationCapaPage from "@/pages/grc/RemediationCapaPage";
import EvidenceRepositoryPage from "@/pages/grc/EvidenceRepositoryPage";
import RegulatoryMonitoringPage from "@/pages/grc/RegulatoryMonitoringPage";
import RegulatoryVersionIntelligencePage from "@/pages/grc/RegulatoryVersionIntelligencePage";
import AutomationMonitoringPage from "@/pages/grc/AutomationMonitoringPage";
import DepartmentScorecardsPage from "@/pages/grc/DepartmentScorecardsPage";
import CompanyScorecardsPage from "@/pages/grc/CompanyScorecardsPage";
import ReportsAnalyticsPage from "@/pages/grc/ReportsAnalyticsPage";
import AuditTrailPage from "@/pages/grc/AuditTrailPage";
import ComplianceEnquiryPage from "@/pages/ComplianceEnquiryPage";
import ComplianceAnalyticsPage from "@/pages/grc/ComplianceAnalyticsPage";
import ComplianceSchedulesPage from "@/pages/grc/ComplianceSchedulesPage";
import ComplianceNoticesPage from "@/pages/grc/ComplianceNoticesPage";
import PenaltyMonitorPage from "@/pages/grc/PenaltyMonitorPage";
import CcoWorkspacePage from "@/pages/grc/CcoWorkspacePage";
import FcoWorkspacePage from "@/pages/grc/FcoWorkspacePage";
import IndustryClassificationPage from "@/pages/grc/IndustryClassificationPage";
import HealthcareLandingPage from "@/pages/grc/HealthcareLandingPage";
import HealthcareFacilityWorkspacePage from "@/pages/grc/HealthcareFacilityWorkspacePage";
import HslCorePage from "@/pages/grc/HslCorePage";
import HslClausePage from "@/pages/grc/HslClausePage";
import FunctionComplianceWorkspacePage from "@/pages/grc/FunctionComplianceWorkspacePage";
import ComplianceWorkflowsPage from "@/pages/grc/ComplianceWorkflowsPage";
import MasterCompliancePage from "@/pages/grc/MasterCompliancePage";
import CompliancePeriodicityPage from "@/pages/grc/CompliancePeriodicityPage";
import DomainCompliancePage from "@/pages/grc/DomainCompliancePage";
import { navigateToSetupCentre } from "@/utils/setupPortalHandoff";

const PUBLIC_SITE_URL = (
  import.meta.env.VITE_PUBLIC_SITE_URL || "https://govnics-murex.vercel.app"
).replace(/\/$/, "");

const ELIBRARY_PORTAL_URL = (
  import.meta.env.VITE_ELIBRARY_URL || "https://govenics-elibrary.vercel.app"
).replace(/\/$/, "");

function ExternalLoginRedirect() {
  useEffect(() => {
    window.location.replace(`${PUBLIC_SITE_URL}/login`);
  }, []);
  return null;
}

function ExternalElibraryRedirect() {
  useEffect(() => {
    window.location.replace(ELIBRARY_PORTAL_URL);
  }, []);
  return null;
}

function ExternalSetupRedirect() {
  const { stepKey } = useParams<{ stepKey?: string }>();
  useEffect(() => {
    navigateToSetupCentre(stepKey);
  }, [stepKey]);

  return (
    <div className="min-h-screen bg-[#F3F6FB] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-md p-8 max-w-md w-full text-center space-y-4">
        <div className="w-8 h-8 border-4 border-blue-200 border-t-[#0C2D9C] rounded-full animate-spin mx-auto" />
        <h1 className="text-base font-bold text-[#0C1B3A]">
          Opening Organization Setup Centre...
        </h1>
        <p className="text-xs text-slate-500">
          Transferring your GOVENICS session securely to the standalone Setup Centre app.
        </p>
      </div>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<ExternalLoginRedirect />} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />

          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Navigate to="/dashboard" replace />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/grc/master-compliance"
            element={
              <ProtectedRoute>
                <MasterCompliancePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/grc/setup"
            element={
              <ProtectedRoute>
                <ExternalSetupRedirect />
              </ProtectedRoute>
            }
          />
          <Route
            path="/grc/setup/:stepKey"
            element={
              <ProtectedRoute>
                <ExternalSetupRedirect />
              </ProtectedRoute>
            }
          />
          <Route
            path="/compliance-assessment"
            element={
              <ProtectedRoute>
                <ComplianceAssessmentPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/grc/overview"
            element={
              <ProtectedRoute>
                <Navigate to="/dashboard" replace />
              </ProtectedRoute>
            }
          />
          <Route
            path="/grc/assessments"
            element={
              <ProtectedRoute>
                <ComplianceAssessmentsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/grc/gap-analysis"
            element={
              <ProtectedRoute>
                <GapAnalysisPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/grc/risk-register"
            element={
              <ProtectedRoute>
                <RiskAssessmentPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/grc/remediation"
            element={
              <ProtectedRoute>
                <RemediationCapaPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/grc/evidence"
            element={
              <ProtectedRoute>
                <EvidenceRepositoryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/grc/regulatory-monitoring"
            element={
              <ProtectedRoute>
                <RegulatoryMonitoringPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/grc/version-intelligence"
            element={
              <ProtectedRoute>
                <RegulatoryVersionIntelligencePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/grc/automation-monitoring"
            element={
              <ProtectedRoute>
                <AutomationMonitoringPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/grc/department-scorecards"
            element={
              <ProtectedRoute>
                <DepartmentScorecardsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/grc/company-scorecards"
            element={
              <ProtectedRoute>
                <CompanyScorecardsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/grc/reports"
            element={
              <ProtectedRoute>
                <ReportsAnalyticsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/grc/audit-trail"
            element={
              <ProtectedRoute>
                <AuditTrailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/grc/enquiries"
            element={
              <ProtectedRoute>
                <ComplianceEnquiryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/grc/analytics"
            element={
              <ProtectedRoute>
                <ComplianceAnalyticsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/grc/schedules"
            element={
              <ProtectedRoute>
                <ComplianceSchedulesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/grc/notices"
            element={
              <ProtectedRoute>
                <ComplianceNoticesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/grc/penalties"
            element={
              <ProtectedRoute>
                <PenaltyMonitorPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/grc/cco"
            element={
              <ProtectedRoute>
                <CcoWorkspacePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/grc/fco"
            element={
              <ProtectedRoute>
                <FcoWorkspacePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/grc/domain/:domainKey"
            element={
              <ProtectedRoute>
                <DomainCompliancePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/grc/industry-classification"
            element={
              <ProtectedRoute>
                <IndustryClassificationPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/grc/healthcare"
            element={
              <ProtectedRoute>
                <HealthcareLandingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/grc/healthcare/:facilityKey"
            element={
              <ProtectedRoute>
                <HealthcareFacilityWorkspacePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/grc/hsl-core"
            element={
              <ProtectedRoute>
                <HslCorePage />
              </ProtectedRoute>
            }
          />
          <Route path="/grc/hsl-core/clause-04" element={<ProtectedRoute><HslClausePage section="clause-04" /></ProtectedRoute>} />
          <Route path="/grc/hsl-core/clause-05" element={<ProtectedRoute><HslClausePage section="clause-05" /></ProtectedRoute>} />
          <Route path="/grc/hsl-core/clause-06" element={<ProtectedRoute><HslClausePage section="clause-06" /></ProtectedRoute>} />
          <Route path="/grc/hsl-core/clause-07" element={<ProtectedRoute><HslClausePage section="clause-07" /></ProtectedRoute>} />
          <Route path="/grc/hsl-core/clause-08" element={<ProtectedRoute><HslClausePage section="clause-08" /></ProtectedRoute>} />
          <Route path="/grc/hsl-core/clause-09" element={<ProtectedRoute><HslClausePage section="clause-09" /></ProtectedRoute>} />
          <Route path="/grc/hsl-core/clause-10" element={<ProtectedRoute><HslClausePage section="clause-10" /></ProtectedRoute>} />
          <Route path="/grc/hsl-core/documents" element={<ProtectedRoute><HslClausePage section="documents" /></ProtectedRoute>} />
          <Route path="/grc/hsl-core/audits" element={<ProtectedRoute><HslClausePage section="audits" /></ProtectedRoute>} />
          <Route path="/grc/hsl-core/reports" element={<ProtectedRoute><HslClausePage section="reports" /></ProtectedRoute>} />
          <Route path="/grc/workflows" element={<ProtectedRoute><ComplianceWorkflowsPage /></ProtectedRoute>} />
          <Route path="/grc/functions/:functionKey" element={<ProtectedRoute><FunctionComplianceWorkspacePage /></ProtectedRoute>} />
          <Route path="/grc/periodicity" element={<ProtectedRoute><CompliancePeriodicityPage initialTab="overview" /></ProtectedRoute>} />
          <Route path="/grc/periodicity/register" element={<ProtectedRoute><CompliancePeriodicityPage initialTab="register" /></ProtectedRoute>} />
          <Route path="/grc/periodicity/calendar" element={<ProtectedRoute><CompliancePeriodicityPage initialTab="calendar" /></ProtectedRoute>} />
          <Route path="/grc/periodicity/upcoming" element={<ProtectedRoute><CompliancePeriodicityPage initialTab="upcoming" /></ProtectedRoute>} />
          <Route path="/grc/periodicity/overdue" element={<ProtectedRoute><CompliancePeriodicityPage initialTab="overdue" /></ProtectedRoute>} />
          <Route path="/grc/periodicity/history" element={<ProtectedRoute><CompliancePeriodicityPage initialTab="history" /></ProtectedRoute>} />
          <Route
            path="/sgrc/e-library"
            element={
              <ProtectedRoute>
                <ExternalElibraryRedirect />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
