
'use client';

import { useState, useEffect } from 'react';
import { useUser, useFirestore, useDoc, useMemoFirebase, useCollection } from '@/firebase';
import { doc, collection, query, where, Timestamp } from 'firebase/firestore';
import { Loader2, AlertCircle, Users } from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function AdminPage() {
    const firestore = useFirestore();
    const { user, isUserLoading } = useUser();
    const {t} = useTranslation('admin');
    const [currentTime, setCurrentTime] = useState(new Date());

    const userProfileRef = useMemoFirebase(() => (user ? doc(firestore, 'users', user.uid) : null), [user, firestore]);
    const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileRef);
    
    // Query for active sessions in the last 5 minutes
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    const activeSessionsQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'sessions'), where('lastActivityDate', '>', Timestamp.fromDate(fiveMinutesAgo)));
    }, [firestore]);

    const { data: activeSessions, isLoading: sessionsLoading } = useCollection(activeSessionsQuery);
    const activeSessionCount = activeSessions ? activeSessions.length : 0;

    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentTime(new Date());
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    const isAdmin = userProfile?.roleId === 'admin';
    const isLoadingPermissions = isUserLoading || isProfileLoading;

    if (isLoadingPermissions) {
        return <div className="flex items-center justify-center h-64"><Loader2 className="animate-spin h-8 w-8" /></div>
    }

    if (!isAdmin) {
        return (
            <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>{t('overview.permissionDenied')}</AlertTitle>
                <AlertDescription>
                    {t('overview.permissionDeniedDescription')}
                </AlertDescription>
            </Alert>
        );
    }

  return (
    <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
             <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                        {t('overview.activeUsers')}
                    </CardTitle>
                    <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">
                         {sessionsLoading ? <Loader2 className="animate-spin" /> : `+${activeSessionCount}`}
                    </div>
                    <p className="text-xs text-muted-foreground">
                        {t('overview.activeUsersDescription')}
                    </p>
                </CardContent>
            </Card>
        </div>
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>
            {t('overview.welcome', { name: userProfile?.name || 'Admin' })}
            <span className="block text-sm font-normal text-muted-foreground mt-1">
                {currentTime.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} | {currentTime.toLocaleTimeString()}
            </span>
        </AlertTitle>
        <AlertDescription>
            <p className="mb-2 mt-4">{t('overview.hubDescription')}</p>
            <ul className="list-disc pl-5 space-y-1">
                <li><strong>{t('layout.nav.users')}:</strong> {t('overview.hubNav.users')}</li>
                <li><strong>{t('layout.nav.community')}:</strong> {t('overview.hubNav.community')}</li>
                <li><strong>{t('layout.nav.content')}:</strong> {t('overview.hubNav.content')}</li>
                <li><strong>{t('layout.nav.settings')}:</strong> {t('overview.hubNav.settings')}</li>
                <li><strong>{t('layout.nav.tools')}:</strong> {t('overview.hubNav.tools')}</li>
                <li><strong>{t('layout.nav.payments')} & {t('layout.nav.subscriptions')}:</strong> {t('overview.hubNav.payments')}</li>
            </ul>
        </AlertDescription>
      </Alert>
    </div>
  );
}
