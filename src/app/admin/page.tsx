'use client';

import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { useRouter } from 'next/navigation';
import { doc } from 'firebase/firestore';
import { Loader2, Shield } from 'lucide-react';
import { PageHeader, PageHeaderTitle, PageHeaderDescription } from '@/components/page-header';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default function AdminPage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const router = useRouter();

  const userProfileRef = useMemoFirebase(() => (user ? doc(firestore, 'users', user.uid) : null), [user, firestore]);
  const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileRef);

  if (isUserLoading || isProfileLoading) {
    return (
      <div className="container mx-auto px-4 py-8 flex justify-center items-center">
        <Loader2 className="animate-spin h-10 w-10" />
      </div>
    );
  }

  if (!user || userProfile?.roleId !== 'admin') {
    return (
      <div className="container mx-auto px-4 py-8">
        <Alert variant="destructive">
          <Shield className="h-4 w-4" />
          <AlertTitle>Access Denied</AlertTitle>
          <AlertDescription>
            You do not have permission to view this page. This area is restricted to administrators.
          </AlertDescription>
        </Alert>
        <Button onClick={() => router.push('/')} className="mt-4">Go to Dashboard</Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <PageHeader>
        <PageHeaderTitle>
          <Shield className="w-8 h-8 mr-2 inline-block" />
          Admin Panel
        </PageHeaderTitle>
        <PageHeaderDescription>Manage users, content, and application settings from this dashboard.</PageHeaderDescription>
      </PageHeader>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card>
            <CardHeader>
                <CardTitle>User Management</CardTitle>
                <CardDescription>View, edit, and manage user roles and profiles.</CardDescription>
            </CardHeader>
            <CardContent>
                <Button className="w-full">Manage Users</Button>
            </CardContent>
        </Card>
        <Card>
            <CardHeader>
                <CardTitle>Community Management</CardTitle>
                <CardDescription>Manage discussion categories, threads, and posts.</CardDescription>
            </CardHeader>
            <CardContent>
                <Button className="w-full">Manage Community</Button>
            </CardContent>
        </Card>
         <Card>
            <CardHeader>
                <CardTitle>Content Library</CardTitle>
                <CardDescription>Add, edit, or remove items from the reference library.</CardDescription>
            </CardHeader>
            <CardContent>
                <Button className="w-full">Manage Content</Button>
            </CardContent>
        </Card>
      </div>
    </div>
  );
}
