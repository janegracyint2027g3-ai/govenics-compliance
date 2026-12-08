import { useEffect } from "react";
import { Layout } from "@/components/layout/Layout";
import { OrganizationProfileBanner } from "@/components/compliance/OrganizationProfileBanner";
import { ComplianceEnquirySection } from "@/components/compliance/ComplianceEnquirySection";

export default function ComplianceEnquiryPage() {
  useEffect(() => {
    document.title = "Expert Compliance Enquiry | GOVENICS";
  }, []);

  return (
    <Layout>
      <div className="min-h-screen bg-slate-50/70 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto space-y-6">
          <OrganizationProfileBanner />
          <ComplianceEnquirySection />
        </div>
      </div>
    </Layout>
  );
}
