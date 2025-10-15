import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { Shield } from "lucide-react";

export default function PrivacyPolicyPage() {
    return (
        <div className="container mx-auto px-4 py-8 max-w-4xl">
            <PageHeader>
                <PageHeaderTitle>
                    <Shield className="w-8 h-8 mr-2 inline-block" />
                    Privacy Policy
                </PageHeaderTitle>
                <PageHeaderDescription>
                    Last updated: {new Date().toLocaleDateString()}
                </PageHeaderDescription>
            </PageHeader>

            <div className="space-y-6 text-muted-foreground">
                <section>
                    <h2 className="text-2xl font-semibold text-foreground mb-2">1. Introduction</h2>
                    <p>
                        Welcome to EngineerMate. We are committed to protecting your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our application.
                    </p>
                </section>
                <section>
                    <h2 className="text-2xl font-semibold text-foreground mb-2">2. Information We Collect</h2>
                    <p>
                        We may collect personal information such as your name, email address, job type, area of expertise, and country when you register for an account. We also collect data you provide in the community forums and usage data to improve our services.
                    </p>
                </section>
                <section>
                    <h2 className="text-2xl font-semibold text-foreground mb-2">3. How We Use Your Information</h2>
                    <p>
                        We use the information we collect to: provide, operate, and maintain our application; improve, personalize, and expand our services; understand and analyze how you use our application; and communicate with you for customer service and promotional purposes.
                    </p>
                </section>
                <section>
                    <h2 className="text-2xl font-semibold text-foreground mb-2">4. Sharing Your Information</h2>
                    <p>
                        We do not sell, trade, or otherwise transfer to outside parties your Personally Identifiable Information unless we provide users with advance notice. This does not include website hosting partners and other parties who assist us in operating our website, so long as those parties agree to keep this information confidential.
                    </p>
                </section>
                 <section>
                    <h2 className="text-2xl font-semibold text-foreground mb-2">5. Data Security</h2>
                    <p>
                       We use administrative, technical, and physical security measures to help protect your personal information. While we have taken reasonable steps to secure the personal information you provide to us, please be aware that despite our efforts, no security measures are perfect or impenetrable.
                    </p>
                </section>
                 <section>
                    <h2 className="text-2xl font-semibold text-foreground mb-2">6. Contact Us</h2>
                    <p>
                        If you have any questions about this Privacy Policy, please contact us at privacy@engineermate.com.
                    </p>
                </section>
            </div>
        </div>
    );
}
