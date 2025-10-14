'use client';

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';

export default function AdminCommunityPage() {
  return (
    <Card>
        <CardHeader>
            <CardTitle>Community Management</CardTitle>
            <CardDescription>Manage categories, threads, and comments.</CardDescription>
        </CardHeader>
        <CardContent>
            <p>Community management interface will be here.</p>
        </CardContent>
    </Card>
  );
}
