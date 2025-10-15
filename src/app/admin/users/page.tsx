'use client';

import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2, MoreHorizontal, AlertCircle } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useTranslation } from '@/hooks/use-translation';
import { useAdmin } from '@/context/admin-context';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

const roleVariantMap: { [key: string]: 'default' | 'secondary' | 'destructive' } = {
  user: 'secondary',
  'mate+': 'default',
  admin: 'destructive',
};

const roleNameMap: { [key: string]: string } = {
    user: 'User',
    'mate+': 'Mate+',
    admin: 'Admin',
  };

export default function AdminUsersPage() {
    const firestore = useFirestore();
    const { isAdmin } = useAdmin();
    const { t } = useTranslation('admin.users');
    
    // NOTE: Direct collection listing is disabled due to Firestore's security rule limitations
    // on checking roles during a 'list' operation. An alternative approach, like a
    // separate 'users_public' collection or using custom claims, would be needed to
    // securely list all users. For now, this feature is disabled.
    const usersLoading = false;
    const users: any[] = [];


  return (
    <Card>
        <CardHeader>
            <CardTitle>{t('title')}</CardTitle>
            <CardDescription>{t('description')}</CardDescription>
        </CardHeader>
        <CardContent>
             <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Feature Currently Disabled</AlertTitle>
                <AlertDescription>
                    Listing all users is currently disabled due to Firestore security rule complexities.
                    To implement this securely, a backend function to fetch users or the use of custom claims is required.
                </AlertDescription>
            </Alert>
            {false && usersLoading ? ( // Temporarily disabled
                <div className="flex justify-center items-center h-64">
                    <Loader2 className="h-8 w-8 animate-spin" />
                </div>
            ) : (
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>{t('user')}</TableHead>
                            <TableHead>{t('email')}</TableHead>
                            <TableHead>{t('role')}</TableHead>
                            <TableHead>{t('jobType')}</TableHead>
                            <TableHead><span className="sr-only">{t('actions')}</span></TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {users && users.length > 0 ? (
                            users.map(user => (
                                <TableRow key={user.id}>
                                    <TableCell>
                                        <div className="flex items-center gap-3">
                                            <Avatar>
                                                <AvatarImage src={`https://picsum.photos/seed/${user.id}/40/40`} />
                                                <AvatarFallback>{user.name?.charAt(0) || 'U'}</AvatarFallback>
                                            </Avatar>
                                            <div className="font-medium">{user.name}</div>
                                        </div>
                                    </TableCell>
                                    <TableCell>{user.email}</TableCell>
                                    <TableCell>
                                        <Badge variant={roleVariantMap[user.roleId] || 'secondary'}>
                                            {roleNameMap[user.roleId] || 'User'}
                                        </Badge>
                                    </TableCell>
                                    <TableCell>{user.jobType}</TableCell>
                                    <TableCell>
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button aria-haspopup="true" size="icon" variant="ghost">
                                                    <MoreHorizontal className="h-4 w-4" />
                                                    <span className="sr-only">Toggle menu</span>
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuLabel>{t('actions')}</DropdownMenuLabel>
                                                <DropdownMenuItem>{t('viewProfile')}</DropdownMenuItem>
                                                <DropdownMenuItem>{t('editRole')}</DropdownMenuItem>
                                                <DropdownMenuItem className="text-destructive">{t('deleteUser')}</DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={5} className="h-24 text-center">
                                    {t('noUsersFound')}
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            )}
        </CardContent>
    </Card>
  );
}
