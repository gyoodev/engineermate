'use client';

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from '@/components/page-header';

export default function AdminUsersPage() {
  return (
    <Card>
        <CardHeader>
            <CardTitle>User Management</CardTitle>
            <CardDescription>A list of all users in the system.</CardDescription>
        </CardHeader>
        <CardContent>
            <p>User management interface will be here.</p>
        </CardContent>
    </Card>
  );
}
