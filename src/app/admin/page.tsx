'use client';

import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Users, MessageSquare, BookOpen, Loader2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useTranslation } from '@/hooks/use-translation';
import { useAdmin } from '@/context/admin-context';

const data = [
  { name: 'Jan', users: 400, threads: 240 },
  { name: 'Feb', users: 300, threads: 139 },
  { name: 'Mar', users: 200, threads: 980 },
  { name: 'Apr', users: 278, threads: 390 },
  { name: 'May', users: 189, threads: 480 },
  { name: 'Jun', users: 239, threads: 380 },
];


export default function AdminPage() {
    const firestore = useFirestore();
    const { isAdmin } = useAdmin();
    const { t } = useTranslation('admin.overview');

    // NOTE: Listing all users is disabled due to security rule constraints.
    // We can re-enable this with more advanced security, like custom claims.
    // const usersQuery = useMemoFirebase(() => (firestore && isAdmin) ? collection(firestore, 'users') : null, [firestore, isAdmin]);
    // const { data: users, isLoading: usersLoading } = useCollection(usersQuery);

    const threadsQuery = useMemoFirebase(() => (firestore && isAdmin) ? collection(firestore, 'community_threads') : null, [firestore, isAdmin]);
    const { data: threads, isLoading: threadsLoading } = useCollection(threadsQuery);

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
                        N/A
                    </div>
                    <p className="text-xs text-muted-foreground">{t('totalUsersDesc')}</p>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">{t('communityThreads')}</CardTitle>
                    <MessageSquare className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">
                        {threadsLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : threads?.length || 0}
                    </div>
                    <p className="text-xs text-muted-foreground">{t('communityThreadsDesc')}</p>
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
                    <BarChart data={data}>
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
                        <Bar dataKey="users" fill="hsl(var(--primary))" name={t('newUsers')} radius={[4, 4, 0, 0]} />
                        <Bar dataKey="threads" fill="hsl(var(--secondary))" name={t('newThreads')} radius={[4, 4, 0, 0]} />
                    </BarChart>
                </ResponsiveContainer>
            </CardContent>
        </Card>
    </div>
  );
}
