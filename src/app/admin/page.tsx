'use client';

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export default function AdminPage() {
  // This page content is now the "Overview" for the admin panel.
  // The access control is handled by the layout.
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <Card>
        <CardHeader>
          <CardTitle>User Management</CardTitle>
          <CardDescription>View, edit, and manage user roles and profiles.</CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/admin/users">
            <Button className="w-full">Manage Users</Button>
          </Link>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Community Management</CardTitle>
          <CardDescription>Manage discussion categories, threads, and posts.</CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/admin/community">
            <Button className="w-full">Manage Community</Button>
          </Link>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Content Library</CardTitle>
          <CardDescription>Add, edit, or remove items from the reference library.</CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/admin/content">
            <Button className="w-full">Manage Content</Button>
          </Link>
        </CardContent>
      </Card>
       <Card>
        <CardHeader>
          <CardTitle>Site Tools</CardTitle>
          <CardDescription>Access and configure various site-wide tools.</CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/admin/tools">
            <Button className="w-full">Access Tools</Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
