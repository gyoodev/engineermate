
'use client';

import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { PrivacyContent } from "@/components/privacy-content";
import { policyDate } from '@/lib/policy-date';
import { Shield } from "lucide-react";
import { useTranslation } from "@/hooks/use-translation";

export default function PrivacyPolicyPage() {
    const { t, lang } = useTranslation('privacy');
    return (
        <div className="container mx-auto px-4 py-8 max-w-4xl">
            <PageHeader>
                <PageHeaderTitle>
                    <Shield className="w-8 h-8 mr-2 inline-block" />
                    {t('title')}
                </PageHeaderTitle>
                <PageHeaderDescription>
                    {t('lastUpdated')}: {policyDate(lang)}
                </PageHeaderDescription>
            </PageHeader>
            <PrivacyContent />
        </div>
    );
}
