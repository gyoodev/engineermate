'use client';

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';

export default function AdminContentPage() {
  return (
    <Card>
        <CardHeader>
            <CardTitle>Content Library Management</CardTitle>
            <CardDescription>Manage the reference library content.</CardDescription>
        </CardHeader>
        <CardContent>
            <p>Content management interface will be here.</p>
        </CardContent>
    </Card>
  );
}
