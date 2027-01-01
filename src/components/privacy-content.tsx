
'use client';

import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { Shield } from "lucide-react";
import { useTranslation, useUiText } from "@/hooks/use-translation";
import Link from "next/link";

export function PrivacyContent() {
    const { t } = useTranslation('privacy');
    const { t: payments } = useTranslation('paymentSecurity');
    const ui = useUiText();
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
                 <ul className="list-disc pl-5 mt-2 space-y-1">
                    <li>{t('section2_list_item1')}</li>
                    <li>{t('section2_list_item2')}</li>
                    <li>{t('section2_list_item3')}</li>
                </ul>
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
                    {t('section5_content_p1')}
                </p>
                <p className="mt-2">
                    {t('section5_content_p2')} <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Google Play</a> · <a href="https://www.paypal.com/privacy" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">PayPal</a>
                </p>
            </section>
            <section>
                <h2 className="text-2xl font-semibold text-foreground mb-2">{t('section6_title')}</h2>
                <p>
                    {t('section6_content')}
                </p>
                <p className="mt-2">{payments('notice')}</p>
            </section>
            <section>
                <h2 className="text-2xl font-semibold text-foreground mb-2">{t('section7_title')}</h2>
                <p>
                    {t('section7_content')}
                </p>
            </section>
            <section>
                <h2 className="text-2xl font-semibold text-foreground mb-2">{t('section8_title')}</h2>
                <p>
                    {t('section8_content')}
                </p>
            </section>
            <section>
                <h2 className="text-2xl font-semibold text-foreground mb-2">{t('section9_title')}</h2>
                <p>
                    {t('section9_content')}
                </p>
                <Link href="/contact?delete=1" className="underline">{ui("Request account deletion")}</Link>
            </section>
        </div>
    );
}
