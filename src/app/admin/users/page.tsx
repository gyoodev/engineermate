'use client';

import React, { useState, useMemo } from 'react';
import { useCollection, useFirestore, useMemoFirebase, useUser, useDoc } from '@/firebase';
import { collection, query, doc, addDoc, serverTimestamp, updateDoc, orderBy } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Loader2,
  MoreHorizontal,
  AlertCircle,
  Info,
  UserX,
  UserCheck,
  ShieldQuestion,
  Shield,
  Search,
  Crown,
  Users,
  ShieldAlert,
  Sparkles,
  Calendar,
  Clock,
  KeyRound
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { useTranslation } from '@/hooks/use-translation';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import * as z from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const roleVariantMap: { [key: string]: 'default' | 'secondary' | 'destructive' } = {
  user: 'secondary',
  'mate+': 'default',
  moderator: 'default',
  admin: 'destructive',
};

const warningSchema = z.object({
  reason: z.string().min(10, 'Reason must be at least 10 characters long.'),
});

function UserActions({ targetUser }: { targetUser: any }) {
  const { t } = useTranslation('admin');
  const { toast } = useToast();
  const { user: currentUser } = useUser();
  const firestore = useFirestore();

  const [openWarning, setOpenWarning] = useState(false);
  const [loading, setLoading] = useState(false);

  const form = useForm<z.infer<typeof warningSchema>>({
    resolver: zodResolver(warningSchema),
    defaultValues: { reason: '' },
  });

  const handleRoleChange = async (newRole: string) => {
    if (!firestore) return;
    try {
      await updateDoc(doc(firestore, 'users', targetUser.id), { roleId: newRole });
      toast({
        title: 'Role Updated',
        description: `Updated role for ${targetUser.name || 'user'} to ${newRole}.`,
      });
    } catch (e: any) {
      toast({ variant: 'destructive', title: 'Role Update Failed', description: e.message });
    }
  };

  const handleGrantMatePlus = async (months: number) => {
    if (!firestore) return;
    try {
      const expiry = new Date();
      expiry.setMonth(expiry.getMonth() + months);

      await updateDoc(doc(firestore, 'users', targetUser.id), {
        roleId: 'mate+',
        subscriptionEndDate: expiry,
      });

      await addDoc(collection(firestore, 'subscriptions'), {
        userId: targetUser.id,
        status: 'active',
        planId: 'mate_plus_manual_admin',
        startDate: serverTimestamp(),
        endDate: expiry,
        createdDate: serverTimestamp(),
      });

      toast({
        title: 'Mate+ Activated',
        description: `Granted Mate+ to ${targetUser.name || 'user'} for ${months} month(s).`,
      });
    } catch (e: any) {
      toast({ variant: 'destructive', title: 'Action Failed', description: e.message });
    }
  };

  async function onWarningSubmit(values: z.infer<typeof warningSchema>) {
    if (!firestore || !currentUser) return;
    setLoading(true);
    try {
      const warningsCollection = collection(firestore, `users/${targetUser.id}/warnings`);
      await addDoc(warningsCollection, {
        userId: targetUser.id,
        moderatorId: currentUser.uid,
        reason: values.reason,
        createdDate: serverTimestamp(),
      });
      toast({
        title: 'Warning Issued',
        description: `A formal warning has been issued to ${targetUser.name || 'user'}.`,
      });
      form.reset();
      setOpenWarning(false);
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={openWarning} onOpenChange={setOpenWarning}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <MoreHorizontal className="w-4 h-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuLabel className="text-xs">User Actions</DropdownMenuLabel>
          <DropdownMenuItem onClick={() => handleGrantMatePlus(1)} className="text-role-mateplus font-medium">
            <Crown className="w-3.5 h-3.5 mr-2" /> Grant 1 Month Mate+
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => handleGrantMatePlus(12)} className="text-role-mateplus font-medium">
            <Sparkles className="w-3.5 h-3.5 mr-2" /> Grant 1 Year Mate+
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => handleRoleChange('user')}>
            <UserCheck className="w-3.5 h-3.5 mr-2" /> Set Role: Standard User
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => handleRoleChange('moderator')}>
            <Shield className="w-3.5 h-3.5 mr-2" /> Set Role: Moderator
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => handleRoleChange('admin')} className="text-destructive">
            <KeyRound className="w-3.5 h-3.5 mr-2" /> Set Role: Admin
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DialogTrigger asChild>
            <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-destructive">
              <UserX className="w-3.5 h-3.5 mr-2" /> Issue Warning
            </DropdownMenuItem>
          </DialogTrigger>
        </DropdownMenuContent>
      </DropdownMenu>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>Issue Warning to {targetUser.name || 'User'}</DialogTitle>
          <DialogDescription>Document the violation or reason for issuing this warning.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onWarningSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="reason"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Warning Reason / Notes</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Explain the policy breach or guideline infraction..." rows={4} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" disabled={loading} variant="destructive" className="w-full">
              {loading ? <Loader2 className="animate-spin w-4 h-4 mr-2" /> : 'Confirm & Issue Warning'}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

const getInitials = (name: string) => {
  const names = name.split(' ');
  const initials = names.map((n) => n[0]).join('');
  return initials.toUpperCase();
};

export default function AdminUsersPage() {
  const { t } = useTranslation('admin');
  const firestore = useFirestore();
  const { user } = useUser();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRole, setSelectedRole] = useState('all');

  const usersQuery = useMemoFirebase(() => (firestore ? collection(firestore, 'users') : null), [firestore]);
  const { data: users, isLoading } = useCollection(usersQuery);

  const filteredUsers = useMemo(() => {
    if (!users) return [];
    return users.filter((u) => {
      const matchesRole = selectedRole === 'all' || u.roleId === selectedRole;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        q === '' ||
        u.name?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.id?.toLowerCase().includes(q);
      return matchesRole && matchesSearch;
    });
  }, [users, selectedRole, searchQuery]);

  return (
    <Card className="glass-card">
      <CardHeader className="pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <CardTitle className="text-xl flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" /> User Management
            </CardTitle>
            <CardDescription className="text-xs">
              Manage accounts, roles, subscription privileges, and moderation actions.
            </CardDescription>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-60">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search user, email, ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-9 text-xs rounded-full bg-card/60 w-full"
              />
            </div>

            <Select value={selectedRole} onValueChange={setSelectedRole}>
              <SelectTrigger className="h-9 text-xs w-full sm:w-32 rounded-full">
                <SelectValue placeholder="All Roles" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                <SelectItem value="user">Standard Users</SelectItem>
                <SelectItem value="mate+">Mate+ Pro</SelectItem>
                <SelectItem value="moderator">Moderators</SelectItem>
                <SelectItem value="admin">Admins</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        <div className="overflow-x-auto w-full">
          <Table>
          <TableHeader>
            <TableRow className="text-xs">
              <TableHead>User Account</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Subscription Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="text-xs">
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-10">
                  <Loader2 className="animate-spin h-6 w-6 mx-auto text-primary" />
                </TableCell>
              </TableRow>
            ) : filteredUsers.length > 0 ? (
              filteredUsers.map((targetUser) => {
                const isMatePlus = targetUser.roleId === 'mate+';
                const isAdmin = targetUser.roleId === 'admin';
                const isMod = targetUser.roleId === 'moderator';

                return (
                  <TableRow key={targetUser.id} className="hover:bg-muted/40">
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2.5">
                        <Avatar className="h-7 w-7">
                          {targetUser.photoURL && <AvatarImage src={targetUser.photoURL} />}
                          <AvatarFallback className="text-[10px]">
                            {targetUser.name ? getInitials(targetUser.name) : 'U'}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-semibold">{targetUser.name || 'Anonymous User'}</p>
                          <span className="text-[10px] text-muted-foreground font-mono truncate max-w-[140px] block">
                            {targetUser.id}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{targetUser.email || 'No email'}</TableCell>
                    <TableCell>
                      <Badge
                        variant={isAdmin ? 'destructive' : isMatePlus ? 'default' : 'secondary'}
                        className={isMatePlus ? 'bg-role-mateplus text-white text-[10px]' : 'text-[10px] capitalize'}
                      >
                        {targetUser.roleId || 'user'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {targetUser.subscriptionEndDate ? (
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Calendar className="w-3.5 h-3.5 text-role-mateplus" />
                          <span>
                            Until {new Date(targetUser.subscriptionEndDate.seconds * 1000).toLocaleDateString()}
                          </span>
                        </div>
                      ) : isMatePlus ? (
                        <span className="text-role-mateplus font-medium">Lifetime / Managed</span>
                      ) : (
                        <span className="text-muted-foreground">Free Tier</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <UserActions targetUser={targetUser} />
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-10 text-muted-foreground">
                  No users found matching your search criteria.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        </div>
      </CardContent>
    </Card>
  );
}
