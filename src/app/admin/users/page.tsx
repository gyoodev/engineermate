'use client';

import React, { useState, useMemo } from 'react';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { collection, doc, addDoc, serverTimestamp, updateDoc, query, where, getDocs } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Loader2,
  MoreHorizontal,
  UserX,
  UserCheck,
  Shield,
  Search,
  Crown,
  Users,
  Sparkles,
  Calendar,
  KeyRound,
  CheckCircle2,
  XCircle,
  Clock,
  ShieldAlert,
  Flame,
  MinusCircle,
  PlusCircle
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
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import * as z from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const warningSchema = z.object({
  reason: z.string().min(10, 'Reason must be at least 10 characters long.'),
});

const getInitials = (name: string) => {
  if (!name) return 'U';
  const names = name.split(' ');
  const initials = names.map((n) => n[0]).join('');
  return initials.toUpperCase();
};

function UserActions({
  targetUser,
  onActivateModalOpen,
}: {
  targetUser: any;
  onActivateModalOpen: (user: any) => void;
}) {
  const { toast } = useToast();
  const { user: currentUser } = useUser();
  const firestore = useFirestore();

  const [openWarning, setOpenWarning] = useState(false);
  const [loading, setLoading] = useState(false);

  const isMatePlus = targetUser.roleId === 'mate+';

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

  const handleDeactivateMatePlus = async () => {
    if (!firestore) return;
    try {
      await updateDoc(doc(firestore, 'users', targetUser.id), {
        roleId: 'user',
        isMatePlus: false,
        subscriptionStatus: 'deactivated',
      });

      // Also update any active subscriptions for this user
      const subsRef = collection(firestore, 'subscriptions');
      const q = query(subsRef, where('userId', '==', targetUser.id), where('status', '==', 'active'));
      const activeSubs = await getDocs(q);
      activeSubs.forEach(async (subDoc) => {
        await updateDoc(doc(firestore, 'subscriptions', subDoc.id), {
          status: 'canceled',
          updatedDate: serverTimestamp(),
        });
      });

      toast({
        title: 'Mate+ Deactivated',
        description: `Reverted ${targetUser.name || 'user'} to standard Free plan.`,
      });
    } catch (e: any) {
      toast({ variant: 'destructive', title: 'Deactivation Failed', description: e.message });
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
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <MoreHorizontal className="w-4 h-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuLabel className="text-xs">Subscription Controls</DropdownMenuLabel>
          {!isMatePlus ? (
            <DropdownMenuItem
              onClick={() => onActivateModalOpen(targetUser)}
              className="text-role-mateplus font-medium cursor-pointer"
            >
              <Crown className="w-3.5 h-3.5 mr-2 text-role-mateplus" /> Activate Mate+ Plan
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem
              onClick={handleDeactivateMatePlus}
              className="text-destructive font-medium cursor-pointer"
            >
              <XCircle className="w-3.5 h-3.5 mr-2" /> Deactivate Mate+ Plan
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuLabel className="text-xs">System Roles</DropdownMenuLabel>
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
          <DropdownMenuItem onClick={() => setOpenWarning(true)} className="text-destructive">
            <UserX className="w-3.5 h-3.5 mr-2" /> Issue Warning
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={openWarning} onOpenChange={setOpenWarning}>
        <DialogContent className="max-w-lg w-[95vw] max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Issue Warning to {targetUser.name || 'User'}</DialogTitle>
            <DialogDescription>Document the violation or reason for issuing this warning.</DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onWarningSubmit)} className="space-y-4 pt-2">
              <FormField
                control={form.control}
                name="reason"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs">Warning Reason / Notes</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Explain the policy breach or guideline infraction..."
                        rows={4}
                        className="text-xs"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" disabled={loading} variant="destructive" className="w-full text-xs font-semibold">
                {loading ? <Loader2 className="animate-spin w-4 h-4 mr-2" /> : 'Confirm & Issue Warning'}
              </Button>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default function AdminUsersPage() {
  const { t } = useTranslation('admin');
  const firestore = useFirestore();
  const { toast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRole, setSelectedRole] = useState('all');
  const [activateTargetUser, setActivateTargetUser] = useState<any | null>(null);
  const [selectedDuration, setSelectedDuration] = useState('1');
  const [isActivating, setIsActivating] = useState(false);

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

  const handleConfirmActivate = async () => {
    if (!firestore || !activateTargetUser) return;
    setIsActivating(true);
    try {
      let expiry: Date | null = new Date();

      if (selectedDuration === 'lifetime') {
        expiry = null;
      } else {
        const months = parseInt(selectedDuration, 10) || 1;
        expiry.setMonth(expiry.getMonth() + months);
      }

      await updateDoc(doc(firestore, 'users', activateTargetUser.id), {
        roleId: 'mate+',
        isMatePlus: true,
        subscriptionStatus: 'active',
        subscriptionEndDate: expiry,
      });

      await addDoc(collection(firestore, 'subscriptions'), {
        userId: activateTargetUser.id,
        status: 'active',
        planId: selectedDuration === 'lifetime' ? 'mate_plus_lifetime_admin' : `mate_plus_${selectedDuration}m_admin`,
        startDate: serverTimestamp(),
        endDate: expiry,
        createdDate: serverTimestamp(),
      });

      toast({
        title: 'Mate+ Activated',
        description: `Successfully granted Mate+ to ${activateTargetUser.name || 'user'}${
          selectedDuration === 'lifetime' ? ' (Lifetime)' : ` for ${selectedDuration} month(s).`
        }`,
      });
      setActivateTargetUser(null);
    } catch (e: any) {
      toast({ variant: 'destructive', title: 'Activation Failed', description: e.message });
    } finally {
      setIsActivating(false);
    }
  };

  const handleDeactivateDirect = async (targetUser: any) => {
    if (!firestore) return;
    try {
      await updateDoc(doc(firestore, 'users', targetUser.id), {
        roleId: 'user',
        isMatePlus: false,
        subscriptionStatus: 'deactivated',
      });

      const subsRef = collection(firestore, 'subscriptions');
      const q = query(subsRef, where('userId', '==', targetUser.id), where('status', '==', 'active'));
      const activeSubs = await getDocs(q);
      activeSubs.forEach(async (subDoc) => {
        await updateDoc(doc(firestore, 'subscriptions', subDoc.id), {
          status: 'canceled',
          updatedDate: serverTimestamp(),
        });
      });

      toast({
        title: 'Mate+ Deactivated',
        description: `Reverted ${targetUser.name || 'user'} to standard Free plan.`,
      });
    } catch (e: any) {
      toast({ variant: 'destructive', title: 'Deactivation Failed', description: e.message });
    }
  };

  return (
    <Card className="glass-card card-top-accent">
      <CardHeader className="pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <CardTitle className="text-xl flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" /> User Accounts &amp; Mate+ Access
            </CardTitle>
            <CardDescription className="text-xs">
              Manage roles, grant or revoke Mate+ subscriptions, and issue account warnings.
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
        {/* Mobile Cards View (sm:hidden) to prevent narrow screen cutting */}
        <div className="block sm:hidden space-y-3">
          {isLoading ? (
            <div className="flex justify-center items-center py-12">
              <Loader2 className="animate-spin h-8 w-8 text-primary" />
            </div>
          ) : filteredUsers.length > 0 ? (
            filteredUsers.map((targetUser) => {
              const isMatePlus = targetUser.roleId === 'mate+';
              const isAdmin = targetUser.roleId === 'admin';
              const isMod = targetUser.roleId === 'moderator';

              return (
                <div
                  key={targetUser.id}
                  className="glass-panel p-3.5 rounded-xl border space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar className="h-8 w-8 flex-shrink-0">
                        {targetUser.photoURL && <AvatarImage src={targetUser.photoURL} />}
                        <AvatarFallback className="text-[10px]">
                          {getInitials(targetUser.name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="font-semibold text-xs text-foreground truncate">
                          {targetUser.name || 'Anonymous User'}
                        </p>
                        <p className="text-[11px] text-muted-foreground truncate">{targetUser.email || 'No email'}</p>
                      </div>
                    </div>
                    <Badge
                      variant={isAdmin ? 'destructive' : isMatePlus ? 'default' : 'secondary'}
                      className={isMatePlus ? 'bg-role-mateplus text-white text-[10px] flex-shrink-0' : 'text-[10px] capitalize flex-shrink-0'}
                    >
                      {targetUser.roleId || 'user'}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1 border-t border-border/50">
                    <div>
                      <span className="text-[10px] text-muted-foreground block">Plan Status:</span>
                      {targetUser.subscriptionEndDate ? (
                        <span className="text-[11px] font-medium text-role-mateplus flex items-center gap-1">
                          <Calendar className="w-3 h-3" /> Until{' '}
                          {new Date(targetUser.subscriptionEndDate.seconds * 1000).toLocaleDateString()}
                        </span>
                      ) : isMatePlus ? (
                        <span className="text-[11px] font-semibold text-role-mateplus">Lifetime Plan</span>
                      ) : (
                        <span className="text-[11px] text-muted-foreground">Free Tier</span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {!isMatePlus ? (
                        <Button
                          size="sm"
                          onClick={() => setActivateTargetUser(targetUser)}
                          className="h-7 text-[11px] bg-role-mateplus hover:bg-role-mateplus/90 text-white font-medium px-2.5 rounded-lg shadow-sm"
                        >
                          <Crown className="w-3 h-3 mr-1" /> Activate Mate+
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDeactivateDirect(targetUser)}
                          className="h-7 text-[11px] font-medium px-2.5 rounded-lg"
                        >
                          <MinusCircle className="w-3 h-3 mr-1" /> Deactivate
                        </Button>
                      )}
                      <UserActions
                        targetUser={targetUser}
                        onActivateModalOpen={setActivateTargetUser}
                      />
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <p className="text-center py-8 text-xs text-muted-foreground">No users found.</p>
          )}
        </div>

        {/* Desktop & Tablet Table View (hidden sm:block) with min-w to prevent squishing */}
        <div className="hidden sm:block overflow-x-auto w-full">
          <Table className="w-full min-w-[720px]">
            <TableHeader>
              <TableRow className="text-xs">
                <TableHead className="w-[240px]">User Account</TableHead>
                <TableHead className="w-[200px]">Email</TableHead>
                <TableHead className="w-[100px]">Role</TableHead>
                <TableHead className="w-[180px]">Subscription Status</TableHead>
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

                  return (
                    <TableRow key={targetUser.id} className="hover:bg-muted/40">
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2.5">
                          <Avatar className="h-7 w-7 flex-shrink-0">
                            {targetUser.photoURL && <AvatarImage src={targetUser.photoURL} />}
                            <AvatarFallback className="text-[10px]">
                              {getInitials(targetUser.name)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="font-semibold text-xs truncate max-w-[180px]">
                              {targetUser.name || 'Anonymous User'}
                            </p>
                            <span className="text-[10px] text-muted-foreground font-mono truncate max-w-[150px] block">
                              {targetUser.id}
                            </span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground truncate max-w-[190px]">
                        {targetUser.email || 'No email'}
                      </TableCell>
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
                          <span className="text-role-mateplus font-medium text-xs">Lifetime / Managed</span>
                        ) : (
                          <span className="text-muted-foreground text-xs">Free Tier</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {!isMatePlus ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setActivateTargetUser(targetUser)}
                              className="h-7 text-xs border-role-mateplus/40 text-role-mateplus hover:bg-role-mateplus/10 font-medium px-2"
                            >
                              <Crown className="w-3 h-3 mr-1" /> Activate
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDeactivateDirect(targetUser)}
                              className="h-7 text-xs text-destructive hover:bg-destructive/10 font-medium px-2"
                            >
                              <MinusCircle className="w-3 h-3 mr-1" /> Deactivate
                            </Button>
                          )}
                          <UserActions
                            targetUser={targetUser}
                            onActivateModalOpen={setActivateTargetUser}
                          />
                        </div>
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

        {/* Activate Mate+ Modal with Duration Selection */}
        {activateTargetUser && (
          <Dialog open={!!activateTargetUser} onOpenChange={() => setActivateTargetUser(null)}>
            <DialogContent className="max-w-md w-[95vw] max-h-[85vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Crown className="w-5 h-5 text-role-mateplus" /> Activate Mate+ Plan
                </DialogTitle>
                <DialogDescription className="text-xs">
                  Grant Mate+ diagnostic tools and simulation features to {activateTargetUser.name || 'this user'}.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 pt-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Select Duration</label>
                  <Select value={selectedDuration} onValueChange={setSelectedDuration}>
                    <SelectTrigger className="w-full text-xs h-9">
                      <SelectValue placeholder="Choose duration" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1 Month Plan</SelectItem>
                      <SelectItem value="3">3 Months Plan</SelectItem>
                      <SelectItem value="6">6 Months Plan</SelectItem>
                      <SelectItem value="12">1 Year (12 Months) Plan</SelectItem>
                      <SelectItem value="lifetime">Lifetime / Permanent Access</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setActivateTargetUser(null)}
                    className="text-xs"
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    disabled={isActivating}
                    onClick={handleConfirmActivate}
                    className="text-xs font-semibold bg-role-mateplus hover:bg-role-mateplus/90 text-white gap-1.5"
                  >
                    {isActivating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                    Confirm Activation
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </CardContent>
    </Card>
  );
}
