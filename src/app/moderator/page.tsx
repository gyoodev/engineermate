'use client';

import { useMemo } from 'react';
import { useUser, useFirestore, useMemoFirebase, useCollection } from '@/firebase';
import { collection, query, where, Timestamp, collectionGroup } from 'firebase/firestore';
import { Loader2, Flag, FileWarning } from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';

export default function ModeratorDashboardPage() {
    const firestore = useFirestore();
    const { t } = useTranslation('moderator');

    // Query for pending reports
    const pendingReportsQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'reports'), where('status', '==', 'pending'));
    }, [firestore]);
    const { data: pendingReports, isLoading: reportsLoading } = useCollection(pendingReportsQuery);
    const pendingReportsCount = pendingReports ? pendingReports.length : 0;

    // Query for recent warnings (last 7 days)
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const recentWarningsQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collectionGroup(firestore, 'warnings'), where('createdDate', '>', Timestamp.fromDate(sevenDaysAgo)));
    }, [firestore]);
    const { data: recentWarnings, isLoading: warningsLoading } = useCollection(recentWarningsQuery);
    const recentWarningsCount = recentWarnings ? recentWarnings.length : 0;
    
    const isLoading = reportsLoading || warningsLoading;

    return (
        <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            {t('dashboard.pendingReports')}
                        </CardTitle>
                        <Flag className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            {isLoading ? <Loader2 className="animate-spin" /> : pendingReportsCount}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {t('dashboard.pendingReportsDesc')}
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            {t('dashboard.recentWarnings')}
                        </CardTitle>
                        <FileWarning className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            {isLoading ? <Loader2 className="animate-spin" /> : recentWarningsCount}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {t('dashboard.recentWarningsDesc')}
                        </p>
                    </CardContent>
                </Card>
            </div>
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
