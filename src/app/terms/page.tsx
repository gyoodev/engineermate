'use client';

import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { TermsContent } from "@/components/terms-content";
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
            <TermsContent />
        </div>
    );
}
