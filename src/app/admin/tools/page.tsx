'use client';

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Mail, DatabaseBackup, Trash2 } from 'lucide-react';

export default function AdminToolsPage() {
  return (
    <Card>
        <CardHeader>
            <CardTitle>Site Tools</CardTitle>
            <CardDescription>Access various administrative tools to manage the application.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
            <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                    <h3 className="font-semibold">Bulk Email Tool</h3>
                    <p className="text-sm text-muted-foreground">Send an email to all registered users.</p>
                </div>
                <Button><Mail className="mr-2"/> Send Email</Button>
            </div>
             <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                    <h3 className="font-semibold">Database Backup</h3>
                    <p className="text-sm text-muted-foreground">Create a backup of the Firestore database.</p>
                </div>
                <Button variant="outline"><DatabaseBackup className="mr-2"/> Create Backup</Button>
            </div>
             <div className="flex items-center justify-between p-4 border rounded-lg bg-destructive/10 border-destructive/50">
                <div>
                    <h3 className="font-semibold text-destructive">Clear Community Data</h3>
                    <p className="text-sm text-destructive/80">Permanently delete all community threads and comments. This action cannot be undone.</p>
                </div>
                <Button variant="destructive"><Trash2 className="mr-2"/> Clear Data</Button>
            </div>
        </CardContent>
    </Card>
  );
}
