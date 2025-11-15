
'use client';

import { useState, useEffect } from 'react';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { Loader2, AlertCircle } from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

export default function AdminPage() {
    const firestore = useFirestore();
    const { user, isUserLoading } = useUser();
    const {t} = useTranslation('admin');
    const [currentTime, setCurrentTime] = useState(new Date());

    const userProfileRef = useMemoFirebase(() => (user ? doc(firestore, 'users', user.uid) : null), [user, firestore]);
    const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileRef);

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
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>
            Welcome, {userProfile?.name || 'Admin'}! 
            <span className="block text-sm font-normal text-muted-foreground mt-1">
                {currentTime.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} | {currentTime.toLocaleTimeString()}
            </span>
        </AlertTitle>
        <AlertDescription>
            <p className="mb-2 mt-4">This is your central hub for managing the EngineerMate application. Use the navigation on the left to access different sections:</p>
            <ul className="list-disc pl-5 space-y-1">
                <li><strong>Users:</strong> Search for and manage user accounts and roles.</li>
                <li><strong>Community:</strong> Manage discussion categories, moderate threads, and review user reports.</li>
                <li><strong>Content:</strong> Add or edit articles in the Reference Library.</li>
                <li><strong>Settings:</strong> Configure global site settings, such as the site name and maintenance mode.</li>
                <li><strong>Tools:</strong> Access administrative tools like enabling/disabling calculators.</li>
                <li><strong>Payments & Subscriptions:</strong> View and manage all payment transactions and user subscriptions.</li>
            </ul>
        </AlertDescription>
      </Alert>
    </div>
  );
}
