
'use client';

import { useCollection, useFirestore, useMemoFirebase, useUser, useDoc } from '@/firebase';
import { collection, doc, query, where, Timestamp } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { MessageSquare, Users, BookOpen, Loader2, AlertCircle, Crown } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useTranslation } from '@/hooks/use-translation';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useMemo } from 'react';


export default function AdminPage() {
    const firestore = useFirestore();
    const { user, isUserLoading } = useUser();
    const { t } = useTranslation('admin.overview');

    const userProfileRef = useMemoFirebase(() => (user ? doc(firestore, 'users', user.uid) : null), [user, firestore]);
    const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileRef);

    const isAdmin = userProfile?.roleId === 'admin';
    const isLoadingPermissions = isUserLoading || isProfileLoading;

    const usersQuery = useMemoFirebase(() => {
        if (!firestore || !isAdmin) return null;
        return collection(firestore, 'users');
    }, [firestore, isAdmin]);
    
    const subscriptionsQuery = useMemoFirebase(() => {
        if (!firestore || !isAdmin) return null;
        return collection(firestore, 'subscriptions');
    }, [firestore, isAdmin]);

    const { data: users, isLoading: usersLoading } = useCollection(usersQuery);
    const { data: subscriptions, isLoading: subsLoading } = useCollection(subscriptionsQuery);

    const { chartData, totalUsers, activeSubscriptions } = useMemo(() => {
        const months = Array.from({ length: 6 }, (_, i) => {
            const d = new Date();
            d.setMonth(d.getMonth() - i);
            return { month: d.getMonth(), year: d.getFullYear(), name: d.toLocaleString('default', { month: 'short' }) };
        }).reverse();

        const data = months.map(m => ({ name: m.name, newUsers: 0, subscriptions: 0 }));
        let totalUsersCount = 0;
        let activeSubsCount = 0;

        if (users) {
            totalUsersCount = users.length;
            users.forEach(u => {
                if (u.createdDate) { // Assuming users have a creation date
                    const userDate = u.createdDate.toDate();
                    const month = userDate.getMonth();
                    const year = userDate.getFullYear();
                    const dataPoint = data.find(d => {
                        const monthInfo = months.find(mInfo => mInfo.name === d.name);
                        if (!monthInfo) return false;
                        const monthDate = new Date(monthInfo.year, monthInfo.month);
                        return monthDate.getMonth() === month && monthDate.getFullYear() === year;
                    });
                     if (dataPoint) dataPoint.newUsers++;
                }
            });
        }
        
        if (subscriptions) {
            subscriptions.forEach(s => {
                if (s.status === 'active') {
                    activeSubsCount++;
                }
                if (s.startDate) {
                    const startDate = s.startDate.toDate();
                    const month = startDate.getMonth();
                    const year = startDate.getFullYear();
                    const dataPoint = data.find(d => {
                         const monthInfo = months.find(mInfo => mInfo.name === d.name);
                        if (!monthInfo) return false;
                        const monthDate = new Date(monthInfo.year, monthInfo.month);
                        return monthDate.getMonth() === month && monthDate.getFullYear() === year;
                    });
                     if (dataPoint) dataPoint.subscriptions++;
                }
            });
        }

        return { chartData: data, totalUsers: totalUsersCount, activeSubscriptions: activeSubsCount };
    }, [users, subscriptions]);


    if (isLoadingPermissions) {
        return <div className="flex items-center justify-center h-64"><Loader2 className="animate-spin h-8 w-8" /></div>
    }

    if (!isAdmin) {
        return (
            <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Permission Denied</AlertTitle>
                <AlertDescription>
                    You do not have the required permissions to view this page.
                </AlertDescription>
            </Alert>
        );
    }


  return (
    <div className="space-y-6">
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Welcome, Admin!</AlertTitle>
        <AlertDescription>
          Use the navigation on the left to manage users, content, and site settings.
        </AlertDescription>
      </Alert>
    </div>
  );
}
