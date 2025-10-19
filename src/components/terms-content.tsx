
'use client';
import { useTranslation } from "@/hooks/use-translation";

export function TermsContent() {
    const { t } = useTranslation('terms');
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
                    {t('section2_content_p1')}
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
                    {t('section3_content_p1')}
                </p>
                 <p className="mt-2">
                    {t('section3_content_p2')}
                </p>
                 <p className="mt-2">
                    {t('section3_content_p3')}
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
            </section>
        </div>
    );
}
