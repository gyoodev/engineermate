
'use client';

import { useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, query, where, limit, getDocs, DocumentData } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2, MoreHorizontal, AlertCircle, Search } from 'lucide-react';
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
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';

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

const searchSchema = z.object({
    email: z.string().email('Please enter a valid email address to search.'),
});

export default function AdminUsersPage() {
    const firestore = useFirestore();
    const { isAdmin } = useAdmin();
    const { t } = useTranslation('admin.users');
    const { toast } = useToast();
    
    const [searchResults, setSearchResults] = useState<DocumentData[]>([]);
    const [isSearching, setIsSearching] = useState(false);

    const searchForm = useForm<z.infer<typeof searchSchema>>({
        resolver: zodResolver(searchSchema),
        defaultValues: { email: '' },
    });

    const handleSearch = async (values: z.infer<typeof searchSchema>) => {
        if (!firestore || !isAdmin) return;
        setIsSearching(true);
        setSearchResults([]);
        try {
            const usersRef = collection(firestore, 'users');
            const q = query(usersRef, where('email', '==', values.email), limit(1));
            const querySnapshot = await getDocs(q);
            const results: DocumentData[] = [];
            querySnapshot.forEach((doc) => {
                results.push({ id: doc.id, ...doc.data() });
            });

            if (results.length === 0) {
              toast({ variant: 'destructive', title: 'User not found', description: 'No user found with that email address.'});
            }
            setSearchResults(results);

        } catch (error: any) {
            toast({ variant: 'destructive', title: 'Search Error', description: error.message || 'An error occurred while searching.' });
        } finally {
            setIsSearching(false);
        }
    }


  return (
    <Card>
        <CardHeader>
            <CardTitle>{t('title')}</CardTitle>
            <CardDescription>{t('description')}</CardDescription>
        </CardHeader>
        <CardContent>
             <Form {...searchForm}>
                <form onSubmit={searchForm.handleSubmit(handleSearch)} className="flex items-end gap-4 mb-6">
                    <FormField
                        control={searchForm.control}
                        name="email"
                        render={({ field }) => (
                            <FormItem className="flex-grow">
                                <FormLabel>Search by Email</FormLabel>
                                <FormControl>
                                    <Input placeholder="user@example.com" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <Button type="submit" disabled={isSearching}>
                        {isSearching ? <Loader2 className="animate-spin" /> : <Search />}
                    </Button>
                </form>
            </Form>
           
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
                    {isSearching ? (
                        <TableRow>
                            <TableCell colSpan={5} className="h-24 text-center">
                                <Loader2 className="h-8 w-8 animate-spin mx-auto" />
                            </TableCell>
                        </TableRow>
                    ) : searchResults.length > 0 ? (
                        searchResults.map(user => (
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
                                {t('searchForUser')}
                            </TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>
        </CardContent>
    </Card>
  );
}

