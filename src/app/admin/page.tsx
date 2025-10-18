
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
    
    const dailyMetricsQuery = useMemoFirebase(() => {
        if (!firestore || !isAdmin) return null;
        return collection(firestore, 'daily_metrics');
    }, [firestore, isAdmin]);

    const subscriptionsQuery = useMemoFirebase(() => {
        if (!firestore || !isAdmin) return null;
        return collection(firestore, 'subscriptions');
    }, [firestore, isAdmin]);

    const { data: users, isLoading: usersLoading } = useCollection(usersQuery);
    const { data: dailyMetrics, isLoading: metricsLoading } = useCollection(dailyMetricsQuery);
    const { data: subscriptions, isLoading: subsLoading } = useCollection(subscriptionsQuery);

    const { chartData, totalUsers, activeSubscriptions } = useMemo(() => {
        const months = Array.from({ length: 6 }, (_, i) => {
            const d = new Date();
            d.setMonth(d.getMonth() - i);
            return { month: d.getMonth(), year: d.getFullYear(), name: d.toLocaleString('default', { month: 'short' }) };
        }).reverse();

        const data = months.map(m => ({ name: m.name, visits: 0, subscriptions: 0 }));
        let totalUsersCount = 0;
        let activeSubsCount = 0;

        if (dailyMetrics) {
            dailyMetrics.forEach(m => {
                if (m.date) {
                    const metricDate = m.date.toDate();
                    const month = metricDate.getMonth();
                    const year = metricDate.getFullYear();
                    const dataPoint = data.find(d => {
                        const monthInfo = months.find(mInfo => mInfo.name === d.name);
                        if (!monthInfo) return false;
                        const monthDate = new Date(monthInfo.year, monthInfo.month);
                        return monthDate.getMonth() === month && monthDate.getFullYear() === year;
                    });
                     if (dataPoint) dataPoint.visits += m.totalVisits;
                }
            });
        }
        
        if (users) {
            totalUsersCount = users.length;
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
    }, [users, subscriptions, dailyMetrics]);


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
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">{t('totalUsers')}</CardTitle>
                    <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">
                        {usersLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : totalUsers}
                    </div>
                     <p className="text-xs text-muted-foreground">{t('userCountDisabled')}</p>
                </CardContent>
            </Card>
             <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">{t('activeSubscriptions')}</CardTitle>
                    <Crown className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">
                        {subsLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : activeSubscriptions}
                    </div>
                     <p className="text-xs text-muted-foreground">{t('activeSubscriptionsDesc')}</p>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">{t('referenceArticles')}</CardTitle>
                    <BookOpen className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">12</div>
                    <p className="text-xs text-muted-foreground">{t('referenceArticlesDesc')}</p>
                </CardContent>
            </Card>
        </div>
        <Card>
            <CardHeader>
                <CardTitle>{t('growthOverview')}</CardTitle>
            </CardHeader>
            <CardContent className="pl-2">
                <ResponsiveContainer width="100%" height={350}>
                    <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                        <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                        <Tooltip
                            contentStyle={{
                                background: "hsl(var(--background))",
                                border: "1px solid hsl(var(--border))",
                            }}
                        />
                        <Legend />
                        <Bar dataKey="visits" fill="hsl(var(--primary))" name={t('dailyVisits')} radius={[4, 4, 0, 0]} />
                        <Bar dataKey="subscriptions" fill="hsl(var(--secondary))" name={t('newSubscriptions')} radius={[4, 4, 0, 0]} />
                    </BarChart>
                </ResponsiveContainer>
            </CardContent>
        </Card>
    </div>
  );
}
