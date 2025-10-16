
'use client';

import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { Shield } from "lucide-react";
import { useTranslation } from "@/hooks/use-translation";

export function PrivacyContent() {
    const { t } = useTranslation('privacy');
    return (
        <div className="space-y-6 text-muted-foreground">
            <section>
                <h2 className="text-2xl font-semibold text-foreground mb-2">{t('section1_title')}</h2>
                <p>
                    {t('section1_content')}
                </p>
            </section>
            <section>
                <h2 className="text-2xl font-semibold text-foreground mb-2">{t('section2_title')}</h2>
                <p>
                    {t('section2_content')}
                </p>
            </section>
            <section>
                <h2 className="text-2xl font-semibold text-foreground mb-2">{t('section3_title')}</h2>
                <p>
                    {t('section3_content')}
                </p>
            </section>
            <section>
                <h2 className="text-2xl font-semibold text-foreground mb-2">{t('section4_title')}</h2>
                <p>
                   {t('section4_content')}
                </p>
            </section>
                <section>
                <h2 className="text-2xl font-semibold text-foreground mb-2">{t('section5_title')}</h2>
                <p>
                    {t('section5_content')}
                </p>
            </section>
                <section>
                <h2 className="text-2xl font-semibold text-foreground mb-2">{t('section6_title')}</h2>
                <p>
                    {t('section6_content')}
                </p>
            </section>
        </div>
    );
}
