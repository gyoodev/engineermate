import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { FileText } from "lucide-react";

export default function TermsOfUsePage() {
    return (
        <div className="container mx-auto px-4 py-8 max-w-4xl">
            <PageHeader>
                <PageHeaderTitle>
                    <FileText className="w-8 h-8 mr-2 inline-block" />
                    Terms of Use
                </PageHeaderTitle>
                <PageHeaderDescription>
                    Last updated: {new Date().toLocaleDateString()}
                </PageHeaderDescription>
            </PageHeader>

            <div className="space-y-6 text-muted-foreground">
                <section>
                    <h2 className="text-2xl font-semibold text-foreground mb-2">1. Acceptance of Terms</h2>
                    <p>
                        By accessing and using EngineerMate (the "Service"), you accept and agree to be bound by the terms and provision of this agreement.
                    </p>
                </section>
                <section>
                    <h2 className="text-2xl font-semibold text-foreground mb-2">2. User Conduct</h2>
                    <p>
                        You agree not to use the Service to post any content that is unlawful, harmful, threatening, abusive, harassing, defamatory, vulgar, obscene, or otherwise objectionable. You are responsible for all content you post in the community forums.
                    </p>
                </section>
                <section>
                    <h2 className="text-2xl font-semibold text-foreground mb-2">3. Disclaimer of Warranties</h2>
                    <p>
                        The tools and information provided on EngineerMate are for informational and estimation purposes only. We make no warranties regarding the accuracy, reliability, or completeness of any information provided. You agree that your use of the Service is at your sole risk.
                    </p>
                </section>
                <section>
                    <h2 className="text-2xl font-semibold text-foreground mb-2">4. Limitation of Liability</h2>
                    <p>
                        In no event shall EngineerMate, nor its directors, employees, partners, agents, suppliers, or affiliates, be liable for any indirect, incidental, special, consequential or punitive damages, including without limitation, loss of profits, data, use, goodwill, or other intangible losses, resulting from your access to or use of or inability to access or use the Service.
                    </p>
                </section>
                 <section>
                    <h2 className="text-2xl font-semibold text-foreground mb-2">5. Changes to Terms</h2>
                    <p>
                        We reserve the right, at our sole discretion, to modify or replace these Terms at any time. We will provide notice of any changes by posting the new Terms of Use on this page.
                    </p>
                </section>
            </div>
        </div>
    );
}
