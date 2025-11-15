
'use client';

import { useState, useMemo } from 'react';
import { useCollection, useFirestore, useMemoFirebase, useUser, useDoc } from '@/firebase';
import { collection, query, doc } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2, MoreHorizontal, AlertCircle, Info } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useTranslation } from '@/hooks/use-translation';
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
    const { t } = useTranslation('admin');
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();

    const userProfileRef = useMemoFirebase(() => (user ? doc(firestore, 'users', user.uid) : null), [user, firestore]);
    const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileRef);

    const isAdmin = userProfile?.roleId === 'admin';
    const isLoading = isUserLoading || isProfileLoading;
    const error = null;

  if (isLoading) {
      return <div className="flex justify-center items-center h-64"><Loader2 className="animate-spin h-8 w-8" /></div>;
  }

  if (!isAdmin) {
    return (
        <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>{t('users.permissionDenied')}</AlertTitle>
            <AlertDescription>
                {t('users.permissionDeniedDescription')}
            </AlertDescription>
        </Alert>
    );
  }

  return (
    <Card>
        <CardHeader>
            <CardTitle>{t('users.title')}</CardTitle>
            <CardDescription>{t('users.description')}</CardDescription>
        </CardHeader>
        <CardContent>
             {error && (
                <Alert variant="destructive" className="mb-4">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>{t('users.errorTitle')}</AlertTitle>
                    <AlertDescription>
                        {t('users.errorDescription')}
                    </AlertDescription>
                </Alert>
            )}
             <Alert className="mb-4">
                <Info className="h-4 w-4" />
                <AlertTitle>{t('users.userManagement')}</AlertTitle>
                <AlertDescription>
                    {t('users.searchForUser')}
                </AlertDescription>
            </Alert>
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>{t('users.user')}</TableHead>
                        <TableHead>{t('users.email')}</TableHead>
                        <TableHead>{t('users.role')}</TableHead>
                        <TableHead>{t('users.jobType')}</TableHead>
                        <TableHead><span className="sr-only">{t('users.actions')}</span></TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    <TableRow>
                        <TableCell colSpan={5} className="h-24 text-center">
                            {t('users.userListingDisabled')}
                        </TableCell>
                    </TableRow>
                </TableBody>
            </Table>
        </CardContent>
    </Card>
  );
}
