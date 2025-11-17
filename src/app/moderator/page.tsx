'use client';

import { useTranslation } from '@/hooks/use-translation';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import Link from 'next/link';

export default function ModeratorDashboardPage() {
    const { t } = useTranslation('moderator');

    return (
        <div className="space-y-6">
            <Alert>
                <AlertTitle>{t('dashboard.welcome.title')}</AlertTitle>
                <AlertDescription>
                    <p className="mb-2 mt-4">{t('dashboard.welcome.description')}</p>
                     <ul className="list-disc pl-5 space-y-1">
                        <li><Link href="/moderator/reports" className="font-semibold hover:underline">{t('layout.nav.reports')}</Link>: {t('dashboard.welcome.reportsLink')}</li>
                        <li><Link href="/moderator/warnings" className="font-semibold hover:underline">{t('layout.nav.warnings')}</Link>: {t('dashboard.welcome.warningsLink')}</li>
                    </ul>
                </AlertDescription>
            </Alert>
        </div>
    );
}
