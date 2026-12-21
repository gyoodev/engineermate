'use client';
import { authFetch } from '@/lib/auth-fetch';

import React, { useState, useMemo, useEffect } from 'react';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { collection, doc, addDoc, serverTimestamp, updateDoc, setDoc, query, where, getDocs, Timestamp } from 'firebase/firestore';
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
  PlusCircle,
  UserCog,
  Edit,
  Building,
  Briefcase,
  Phone,
  Ban,
  FileText,
  Save,
  Check,
  Award,
  Trophy,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { useUiText, useTranslation } from '@/hooks/use-translation';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from '@/components/ui/form';
import * as z from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { getAllIndustryBadges } from '@/lib/industry-badges';
import { ACTIVITY_BADGES } from '@/lib/activity-badges';
import { cn } from '@/lib/utils';

const warningSchema = z.object({
  reason: z.string().min(10, 'Reason must be at least 10 characters long.'),
});

const editUserSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters.'),
  email: z.string().email('Please enter a valid email address.').or(z.literal('')),
  roleId: z.enum(['user', 'mate+', 'moderator', 'admin']),
  subscriptionStatus: z.enum(['active', 'deactivated', 'lifetime', 'trial']),
  planDurationAction: z.enum(['keep', 'reset_free', '1m', '3m', '6m', '12m', 'lifetime']),
  company: z.string().optional(),
  jobTitle: z.string().optional(),
  phone: z.string().optional(),
  isSuspended: z.boolean().default(false),
  adminNotes: z.string().optional(),
});

type EditUserFormValues = z.infer<typeof editUserSchema>;

const getInitials = (name: string) => {
  if (!name) return 'U';
  const names = name.trim().split(' ');
  const initials = names.map((n) => n[0]).join('');
  return initials.toUpperCase().slice(0, 2);
};

const ADMIN_CUSTOM_DISTINCTIONS = [
  {
    id: 'community_mvp',
    name: '🌟 Community MVP',
    description: 'Awarded for extraordinary technical contributions and diagnostic leadership.',
    colorClass: 'text-amber-500',
    badgeClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
  },
  {
    id: 'safety_champion',
    name: '🛡️ Safety & Compliance Champion',
    description: 'Recognized excellence in LOTO protocols, arc flash, and workplace electrical safety.',
    colorClass: 'text-emerald-500',
    badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
  },
  {
    id: 'founding_engineer',
    name: '🚀 Founding Engineering Contributor',
    description: 'Pioneer community engineer shaping early knowledge sharing and plant standards.',
    colorClass: 'text-purple-500',
    badgeClass: 'bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/30',
  },
  {
    id: 'master_innovator',
    name: '💡 Logic & Automation Innovator',
    description: 'Recognized for advanced PLC algorithms, custom math solvers, and simulation models.',
    colorClass: 'text-blue-500',
    badgeClass: 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30',
  },
  {
    id: 'top_instructor',
    name: '🏆 Top Diagnostic Instructor',
    description: 'Master mentor providing step-by-step guidance to junior and field technicians.',
    colorClass: 'text-rose-500',
    badgeClass: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30',
  },
];

function ManageUserBadgesModal({
  user,
  isOpen,
  onClose,
}: {
  user: any;
  isOpen: boolean;
  onClose: () => void;
}) {
  const ui = useUiText();
  const { toast } = useToast();
  const firestore = useFirestore();
  const [isSaving, setIsSaving] = useState(false);
  const [selectedIndustryBadges, setSelectedIndustryBadges] = useState<string[]>([]);
  const [selectedCustomBadges, setSelectedCustomBadges] = useState<string[]>([]);
  const [selectedActivityBadges, setSelectedActivityBadges] = useState<string[]>([]);
  const [reputationScore, setReputationScore] = useState<number>(0);

  useEffect(() => {
    if (user) {
      setSelectedIndustryBadges(user.industryBadges || user.specializations || []);
      setSelectedCustomBadges(user.customBadges || []);
      setSelectedActivityBadges(user.activityBadges || []);
      setReputationScore(user.reputationScore || 0);
    }
  }, [user, isOpen]);

  const toggleIndustryBadge = (badgeId: string) => {
    setSelectedIndustryBadges((prev) =>
      prev.includes(badgeId) ? prev.filter((id) => id !== badgeId) : [...prev, badgeId]
    );
  };

  const toggleCustomBadge = (badgeId: string) => {
    setSelectedCustomBadges((prev) =>
      prev.includes(badgeId) ? prev.filter((id) => id !== badgeId) : [...prev, badgeId]
    );
  };

  const toggleActivityBadge = (badgeId: string) => {
    setSelectedActivityBadges((prev) =>
      prev.includes(badgeId) ? prev.filter((id) => id !== badgeId) : [...prev, badgeId]
    );
  };

  const handleAddReputation = (points: number) => {
    setReputationScore((prev) => Math.max(0, prev + points));
  };

  const handleSave = async () => {
    const targetUserId = user?.id || user?.uid;
    if (!firestore || !targetUserId) {
      toast({
        variant: 'destructive',
        title: ui("Error"),
        description: ui("Target user ID not found."),
      });
      return;
    }

    setIsSaving(true);
    try {
      const userRef = doc(firestore, 'users', targetUserId);
      await setDoc(
        userRef,
        {
          industryBadges: selectedIndustryBadges,
          specializations: selectedIndustryBadges,
          customBadges: selectedCustomBadges,
          activityBadges: selectedActivityBadges,
          reputationScore: Number(reputationScore),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      // Mutate local target user object so badges counter updates immediately in admin UI
      if (user) {
        user.industryBadges = selectedIndustryBadges;
        user.specializations = selectedIndustryBadges;
        user.customBadges = selectedCustomBadges;
        user.activityBadges = selectedActivityBadges;
        user.reputationScore = Number(reputationScore);
      }

      toast({
        title: ui("Community Badges Saved"),
        description: user?.name || user?.email || ui('User'),
      });
      onClose();
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: ui("Update Failed"),
        description: err.message || ui("Could not save badge changes."),
      });
    } finally {
      setIsSaving(false);
    }
  };

  const allIndustryBadges = getAllIndustryBadges();

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-3xl w-[95vw] max-h-[90vh] overflow-y-auto">
        <DialogHeader className="space-y-1 pb-2 border-b">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <DialogTitle className="text-base sm:text-lg font-bold">
                {ui("Manage Community Badges & Accreditations")}
              </DialogTitle>
              <DialogDescription className="text-xs">
                {ui("Configure verified industry credentials, grant special honors, and adjust reputation points for")}{' '}
                <strong className="text-foreground">{user?.name || user?.email || 'User'}</strong>.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-6 pt-3 text-xs">
          {/* Section 1: Verified Industry Specializations */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="font-bold text-foreground flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-primary" />
                <span>{ui("Verified Industry Specializations")}</span>
              </div>
              <Badge variant="outline" className="text-[10px]">
                {selectedIndustryBadges.length} {ui("Active")}
              </Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {allIndustryBadges.map((badge) => {
                const isSelected = selectedIndustryBadges.includes(badge.id);
                return (
                  <div
                    key={badge.id}
                    onClick={() => toggleIndustryBadge(badge.id)}
                    className={cn(
                      'p-2.5 rounded-xl border cursor-pointer select-none transition-all flex items-start gap-2.5',
                      isSelected
                        ? 'bg-primary/10 border-primary/40 shadow-2xs'
                        : 'bg-card hover:bg-muted/40 border-border/70 text-muted-foreground'
                    )}
                  >
                    <Checkbox
                      checked={isSelected}
                      className="mt-0.5 pointer-events-none"
                    />
                    <div className="space-y-0.5 min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-xs text-foreground">{badge.code}</span>
                        <Badge variant="outline" className="text-[9px] uppercase py-0 h-4">
                          {badge.category}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-muted-foreground truncate">{ui(badge.name)}</p>
                      <span className="text-[9px] font-mono text-primary block truncate">
                        {badge.authority}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 2: Custom Admin Distinctions */}
          <div className="space-y-2.5 pt-3 border-t">
            <div className="flex items-center justify-between">
              <div className="font-bold text-foreground flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-amber-500" />
                <span>{ui("Custom Administrator Honors & Distinctions")}</span>
              </div>
              <Badge variant="outline" className="text-[10px]">
                {selectedCustomBadges.length} {ui("Awarded")}
              </Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {ADMIN_CUSTOM_DISTINCTIONS.map((dist) => {
                const isSelected = selectedCustomBadges.includes(dist.id);
                return (
                  <div
                    key={dist.id}
                    onClick={() => toggleCustomBadge(dist.id)}
                    className={cn(
                      'p-2.5 rounded-xl border cursor-pointer select-none transition-all flex items-start gap-2.5',
                      isSelected
                        ? 'bg-amber-500/10 border-amber-500/40 shadow-2xs'
                        : 'bg-card hover:bg-muted/40 border-border/70 text-muted-foreground'
                    )}
                  >
                    <Checkbox
                      checked={isSelected}
                      className="mt-0.5 pointer-events-none"
                    />
                    <div className="space-y-0.5 min-w-0 flex-1">
                      <span className="font-bold text-xs text-foreground block">{ui(dist.name)}</span>
                      <p className="text-[11px] text-muted-foreground line-clamp-2 leading-tight">
                        {ui(dist.description)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 3: Community Activity Badges (Manual Overrides) */}
          <div className="space-y-2.5 pt-3 border-t">
            <div className="flex items-center justify-between">
              <div className="font-bold text-foreground flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-emerald-500" />
                <span>{ui("Community Activity Badges (Manual Override / Grant)")}</span>
              </div>
              <Badge variant="outline" className="text-[10px]">
                {selectedActivityBadges.length} {ui("Manually Granted")}
              </Badge>
            </div>
            <p className="text-[11px] text-muted-foreground">
              {ui("Optionally grant activity-based achievements directly to this user regardless of automatic metric thresholds.")}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              {ACTIVITY_BADGES.map((act) => {
                const isSelected = selectedActivityBadges.includes(act.id);
                const Icon = act.icon;
                return (
                  <div
                    key={act.id}
                    onClick={() => toggleActivityBadge(act.id)}
                    className={cn(
                      'p-2 rounded-xl border cursor-pointer select-none transition-all flex items-start gap-2',
                      isSelected
                        ? 'bg-emerald-500/10 border-emerald-500/40 shadow-2xs'
                        : 'bg-card hover:bg-muted/40 border-border/70 text-muted-foreground'
                    )}
                  >
                    <Checkbox
                      checked={isSelected}
                      className="mt-0.5 pointer-events-none"
                    />
                    <div className="space-y-0.5 min-w-0 flex-1">
                      <div className="flex items-center gap-1">
                        <Icon className={cn('w-3.5 h-3.5', act.colorClass)} />
                        <span className="font-semibold text-xs text-foreground truncate">
                          {ui(act.name)}
                        </span>
                      </div>
                      <p className="text-[10px] text-muted-foreground line-clamp-1">
                        {ui(act.criteria)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 4: Reputation Score & Bonus Grant */}
          <div className="space-y-2.5 pt-3 border-t">
            <div className="flex items-center justify-between">
              <div className="font-bold text-foreground flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-purple-500" />
                <span>{ui("Reputation Score Adjustment")}</span>
              </div>
              <span className="font-mono font-bold text-primary text-xs">
                {ui("Current:")} {reputationScore} {ui("Points")}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3">
              <div className="flex-1 w-full">
                <Input
                  type="number"
                  value={reputationScore}
                  onChange={(e) => setReputationScore(Number(e.target.value) || 0)}
                  className="h-8 text-xs font-mono"
                  placeholder={ui("Enter custom reputation score...")}
                />
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleAddReputation(25)}
                  className="h-8 text-xs gap-1"
                >
                  <PlusCircle className="w-3.5 h-3.5 text-emerald-500" /> {ui("+25 Pts")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleAddReputation(50)}
                  className="h-8 text-xs gap-1"
                >
                  <PlusCircle className="w-3.5 h-3.5 text-emerald-500" /> {ui("+50 Pts")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleAddReputation(100)}
                  className="h-8 text-xs gap-1"
                >
                  <PlusCircle className="w-3.5 h-3.5 text-amber-500" /> {ui("+100 Pts")}
                </Button>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="pt-4 border-t flex flex-row items-center justify-between">
          <Button type="button" variant="ghost" size="sm" onClick={onClose} className="text-xs">
            {ui("Cancel")}
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleSave}
            disabled={isSaving}
            className="text-xs font-semibold gap-1.5 shadow-md bg-primary text-primary-foreground"
          >
            {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            {ui("Save Badges & Reputation")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function EditUserModal({
  user,
  isOpen,
  onClose,
}: {
  user: any;
  isOpen: boolean;
  onClose: () => void;
}) {
  const ui = useUiText();
  const { toast } = useToast();
  const firestore = useFirestore();
  const { t } = useTranslation('admin');
  const [isSaving, setIsSaving] = useState(false);

  const form = useForm<EditUserFormValues>({
    resolver: zodResolver(editUserSchema),
    defaultValues: {
      name: '',
      email: '',
      roleId: 'user',
      subscriptionStatus: 'deactivated',
      planDurationAction: 'keep',
      company: '',
      jobTitle: '',
      phone: '',
      isSuspended: false,
      adminNotes: '',
    },
  });

  useEffect(() => {
    if (user) {
      form.reset({
        name: user.name || '',
        email: user.email || '',
        roleId: user.roleId || 'user',
        subscriptionStatus: user.roleId === 'mate+' || user.isMatePlus ? 'active' : 'deactivated',
        planDurationAction: 'keep',
        company: user.company || '',
        jobTitle: user.jobTitle || user.specialty || '',
        phone: user.phone || '',
        isSuspended: !!user.isSuspended,
        adminNotes: user.adminNotes || '',
      });
    }
  }, [user, form]);

  const onEditSubmit = async (values: EditUserFormValues) => {
    if (!firestore || !user) return;
    setIsSaving(true);

    try {
      const userRef = doc(firestore, 'users', user.id);
      const isGrantingMatePlus = values.roleId === 'mate+' || values.subscriptionStatus === 'active' || values.subscriptionStatus === 'lifetime';

      let newExpiry = user.subscriptionEndDate || null;
      let newIsMatePlus = isGrantingMatePlus;

      if (values.planDurationAction === 'reset_free') {
        newExpiry = null;
        newIsMatePlus = false;
        // Cancel active subscriptions in collection
        const subsRef = collection(firestore, 'subscriptions');
        const q = query(subsRef, where('userId', '==', user.id), where('status', '==', 'active'));
        const activeSubs = await getDocs(q);
        activeSubs.forEach(async (subDoc) => {
          await updateDoc(doc(firestore, 'subscriptions', subDoc.id), {
            status: 'canceled',
            updatedDate: serverTimestamp(),
          });
        });
      } else if (values.planDurationAction === 'lifetime') {
        newExpiry = null;
        newIsMatePlus = true;
      } else if (values.planDurationAction !== 'keep') {
        const months = parseInt(values.planDurationAction, 10) || 1;
        const expiryDate = new Date();
        expiryDate.setMonth(expiryDate.getMonth() + months);
        newExpiry = Timestamp.fromDate(expiryDate);
        newIsMatePlus = true;

        await addDoc(collection(firestore, 'subscriptions'), {
          userId: user.id,
          status: 'active',
          planId: `mate_plus_${months}m_admin_edit`,
          startDate: serverTimestamp(),
          endDate: expiryDate,
          createdDate: serverTimestamp(),
        });
      }

      await setDoc(
        userRef,
        {
          name: values.name.trim(),
          email: values.email.trim().toLowerCase(),
          roleId: values.roleId,
          isMatePlus: newIsMatePlus,
          subscriptionStatus: newIsMatePlus ? 'active' : 'deactivated',
          subscriptionEndDate: newExpiry,
          company: values.company?.trim() || '',
          jobTitle: values.jobTitle?.trim() || '',
          phone: values.phone?.trim() || '',
          isSuspended: values.isSuspended,
          adminNotes: values.adminNotes?.trim() || '',
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      if (!(await authFetch('/api/admin/sync-role',{method:'POST',body:JSON.stringify({uid:user.id})})).ok) throw Error('Role sync failed');
      toast({
        title: t('userEdit.savedTitle') || 'User Profile Updated',
        description: t('userEdit.savedDesc') || `Details for ${values.name} were updated successfully.`,
      });

      onClose();
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: ui("Update Failed"),
        description: err.message || ui("Could not save user changes."),
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-xl w-[95vw] max-h-[90vh] overflow-y-auto">
        <DialogHeader className="space-y-1 pb-2 border-b">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <UserCog className="w-5 h-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold text-foreground">
                {t('userEdit.title') || 'Edit User Account Details'}
              </DialogTitle>
              <DialogDescription className="text-xs">
                {t('userEdit.subtitle') || 'Modify profile credentials, system roles, subscription state, and suspension.'}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onEditSubmit)} className="space-y-4 pt-2 text-xs">
            {/* Basic Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-semibold">{t('userEdit.fullName') || 'Full Name'} *</FormLabel>
                    <FormControl>
                      <Input placeholder={ui("John Doe")} className="h-9 text-xs bg-card/60" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-semibold">{t('userEdit.email') || 'Email Address'}</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="john@example.com" className="h-9 text-xs bg-card/60 font-mono" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Role & Subscription Selection */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="roleId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-semibold">{t('userEdit.systemRole') || 'System Role'} *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="h-9 text-xs bg-card/60 font-semibold">
                          <SelectValue placeholder={ui("Select Role")} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="user" className="text-xs">{ui("Standard User")}</SelectItem>
                        <SelectItem value="mate+" className="text-xs text-role-mateplus font-semibold">{ui("👑 Mate+ Pro Member")}</SelectItem>
                        <SelectItem value="moderator" className="text-xs text-blue-600 font-semibold">{ui("🛡️ Moderator")}</SelectItem>
                        <SelectItem value="admin" className="text-xs text-destructive font-semibold">{ui("🔑 Administrator")}</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="planDurationAction"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-semibold">{t('userEdit.planAction') || 'Mate+ Subscription Action'}</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="h-9 text-xs bg-card/60">
                          <SelectValue placeholder={ui("Subscription action")} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="keep" className="text-xs">{ui("Keep Current Plan State")}</SelectItem>
                        <SelectItem value="1m" className="text-xs">{ui("Grant / Extend 1 Month")}</SelectItem>
                        <SelectItem value="3m" className="text-xs">{ui("Grant / Extend 3 Months")}</SelectItem>
                        <SelectItem value="6m" className="text-xs">{ui("Grant / Extend 6 Months")}</SelectItem>
                        <SelectItem value="12m" className="text-xs">{ui("Grant / Extend 1 Year")}</SelectItem>
                        <SelectItem value="lifetime" className="text-xs text-role-mateplus font-semibold">{ui("Grant Lifetime Access")}</SelectItem>
                        <SelectItem value="reset_free" className="text-xs text-destructive font-semibold">{ui("Revoke & Revert to Free")}</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Organization / Work Info */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <FormField
                control={form.control}
                name="company"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs">{t('userEdit.company') || 'Company / Plant'}</FormLabel>
                    <FormControl>
                      <Input placeholder={ui("e.g. Siemens Energy")} className="h-9 text-xs bg-card/60" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="jobTitle"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs">{t('userEdit.jobTitle') || 'Job Title / Specialization'}</FormLabel>
                    <FormControl>
                      <Input placeholder={ui("e.g. Lead Vibration Engineer")} className="h-9 text-xs bg-card/60" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs">{t('userEdit.phone') || 'Phone Number'}</FormLabel>
                    <FormControl>
                      <Input placeholder="+1 234 567 890" className="h-9 text-xs bg-card/60 font-mono" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Suspension / Account Security */}
            <FormField
              control={form.control}
              name="isSuspended"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-xl border p-3 glass-panel">
                  <div className="space-y-0.5 pr-2">
                    <FormLabel className="text-xs font-semibold flex items-center gap-1.5 text-foreground cursor-pointer">
                      <Ban className="w-3.5 h-3.5 text-destructive" />
                      {t('userEdit.suspendAccount') || 'Suspend Account Access'}
                    </FormLabel>
                    <p className="text-[11px] text-muted-foreground">
                      {t('userEdit.suspendAccountDesc') || 'Temporarily disable user login and block access to calculators.'}
                    </p>
                  </div>
                  <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                </FormItem>
              )}
            />

            {/* Admin Notes */}
            <FormField
              control={form.control}
              name="adminNotes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs">{t('userEdit.adminNotes') || 'Internal Administrative Notes'}</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={ui("Private notes visible only to Administrators...")}
                      rows={2}
                      className="text-xs bg-card/60"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter className="pt-3 border-t">
              <Button type="button" variant="outline" size="sm" onClick={onClose} className="text-xs">
                {t('userEdit.cancel') || 'Cancel'}
              </Button>
              <Button type="submit" size="sm" disabled={isSaving} className="text-xs font-semibold gap-1.5 shadow-md">
                {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                {t('userEdit.saveButton') || 'Save User Details'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function UserActions({
  targetUser,
  onActivateModalOpen,
  onEditModalOpen,
  onManageBadgesModalOpen,
}: {
  targetUser: any;
  onActivateModalOpen: (user: any) => void;
  onEditModalOpen: (user: any) => void;
  onManageBadgesModalOpen: (user: any) => void;
}) {
  const ui = useUiText();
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
      if (!(await authFetch('/api/admin/sync-role',{method:'POST',body:JSON.stringify({uid:targetUser.id})})).ok) throw Error('Role sync failed');
      toast({
        title: ui("Role Updated"),
        description: `${targetUser.name || ui('User')} · ${newRole}`,
      });
    } catch (e: any) {
      toast({ variant: 'destructive', title: ui("Role Update Failed"), description: e.message });
    }
  };

  const handleDeactivateMatePlus = async () => {
    if (!firestore) return;
    try {
      await updateDoc(doc(firestore, 'users', targetUser.id), {
        roleId: 'user',
        isMatePlus: false,
        subscriptionStatus: 'deactivated',
        subscriptionEndDate: null,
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
        title: ui("Mate+ Deactivated"),
        description: `${targetUser.name || ui('User')} · ${ui('Free')}`,
      });
    } catch (e: any) {
      toast({ variant: 'destructive', title: ui("Deactivation Failed"), description: e.message });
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
        title: ui("Warning Issued"),
        description: targetUser.name || ui('User'),
      });
      form.reset();
      setOpenWarning(false);
    } catch (error: any) {
      toast({ variant: 'destructive', title: ui("Error"), description: error.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-foreground">
            <MoreHorizontal className="w-4 h-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56 text-xs">
          <DropdownMenuItem
            onClick={() => onEditModalOpen(targetUser)}
            className="font-semibold text-primary cursor-pointer"
          >
            <UserCog className="w-3.5 h-3.5 mr-2 text-primary" /> {ui("Edit User Details")}
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => onManageBadgesModalOpen(targetUser)}
            className="font-medium text-amber-600 dark:text-amber-400 cursor-pointer"
          >
            <Award className="w-3.5 h-3.5 mr-2 text-amber-500" /> {ui("Manage Community Badges")}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuLabel className="text-xs">{ui("Subscription Controls")}</DropdownMenuLabel>
          {!isMatePlus ? (
            <DropdownMenuItem
              onClick={() => onActivateModalOpen(targetUser)}
              className="text-role-mateplus font-medium cursor-pointer"
            >
              <Crown className="w-3.5 h-3.5 mr-2 text-role-mateplus" /> {ui("Activate Mate+ Plan")}
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem
              onClick={handleDeactivateMatePlus}
              className="text-destructive font-medium cursor-pointer"
            >
              <XCircle className="w-3.5 h-3.5 mr-2" /> {ui("Deactivate Mate+ Plan")}
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuLabel className="text-xs">{ui("System Roles")}</DropdownMenuLabel>
          <DropdownMenuItem onClick={() => handleRoleChange('user')}>
            <UserCheck className="w-3.5 h-3.5 mr-2" /> {ui("Set Role: Standard User")}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => handleRoleChange('moderator')}>
            <Shield className="w-3.5 h-3.5 mr-2" /> {ui("Set Role: Moderator")}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => handleRoleChange('admin')} className="text-destructive">
            <KeyRound className="w-3.5 h-3.5 mr-2" /> {ui("Set Role: Admin")}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setOpenWarning(true)} className="text-destructive">
            <UserX className="w-3.5 h-3.5 mr-2" /> {ui("Issue Warning")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={openWarning} onOpenChange={setOpenWarning}>
        <DialogContent className="max-w-lg w-[95vw] max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{ui("Issue Warning to")} {targetUser.name || 'User'}</DialogTitle>
            <DialogDescription>{ui("Document the violation or reason for issuing this warning.")}</DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onWarningSubmit)} className="space-y-4 pt-2">
              <FormField
                control={form.control}
                name="reason"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs">{ui("Warning Reason / Notes")}</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder={ui("Explain the policy breach or guideline infraction...")}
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
                {loading ? <Loader2 className="animate-spin w-4 h-4 mr-2" /> : ui("Confirm & Issue Warning")}
              </Button>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default function AdminUsersPage() {
  const ui = useUiText();
  const { t } = useTranslation('admin');
  const firestore = useFirestore();
  const { toast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRole, setSelectedRole] = useState('all');
  const [activateTargetUser, setActivateTargetUser] = useState<any | null>(null);
  const [editTargetUser, setEditTargetUser] = useState<any | null>(null);
  const [badgeTargetUser, setBadgeTargetUser] = useState<any | null>(null);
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
        u.id?.toLowerCase().includes(q) ||
        u.company?.toLowerCase().includes(q);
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
        title: ui("Mate+ Activated"),
        description: `${activateTargetUser.name || ui('User')} · ${
          selectedDuration === 'lifetime' ? ui('Lifetime Plan') : `${t('subscriptions.form.duration')}: ${selectedDuration}`
        }`,
      });
      setActivateTargetUser(null);
    } catch (e: any) {
      toast({ variant: 'destructive', title: ui("Activation Failed"), description: e.message });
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
        subscriptionEndDate: null,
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
        title: ui("Mate+ Deactivated"),
        description: `${targetUser.name || ui('User')} · ${ui('Free')}`,
      });
    } catch (e: any) {
      toast({ variant: 'destructive', title: ui("Deactivation Failed"), description: e.message });
    }
  };

  return (
    <Card className="glass-card card-top-accent">
      <CardHeader className="pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <CardTitle className="text-xl flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" /> {t('users.title') || 'User Accounts & Access Governance'}
            </CardTitle>
            <CardDescription className="text-xs">
              {t('users.subtitle') || 'Edit user profile data, configure system roles, manage Mate+ subscriptions, and monitor account health.'}
            </CardDescription>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-60">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder={t('users.searchPlaceholder') || 'Search user, email, company, ID...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-9 text-xs rounded-full bg-card/60 w-full"
              />
            </div>

            <Select value={selectedRole} onValueChange={setSelectedRole}>
              <SelectTrigger className="h-9 text-xs w-full sm:w-32 rounded-full">
                <SelectValue placeholder={ui("All Roles")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{ui("All Roles")}</SelectItem>
                <SelectItem value="user">{ui("Standard Users")}</SelectItem>
                <SelectItem value="mate+">{ui("Mate+ Pro")}</SelectItem>
                <SelectItem value="moderator">{ui("Moderators")}</SelectItem>
                <SelectItem value="admin">{ui("Admins")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        {/* Mobile Cards View (sm:hidden) */}
        <div className="block sm:hidden space-y-3">
          {isLoading ? (
            <div className="flex justify-center items-center py-12">
              <Loader2 className="animate-spin h-8 w-8 text-primary" />
            </div>
          ) : filteredUsers.length > 0 ? (
            filteredUsers.map((targetUser) => {
              const isMatePlus = targetUser.roleId === 'mate+';
              const isAdmin = targetUser.roleId === 'admin';
              const isSuspended = !!targetUser.isSuspended;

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
                        <div className="flex items-center gap-1.5">
                          <p className="font-semibold text-xs text-foreground truncate">
                            {targetUser.name || 'Anonymous User'}
                          </p>
                          {isSuspended && (
                            <Badge variant="destructive" className="text-[9px] px-1 py-0">
                              {ui("Suspended")}
                            </Badge>
                          )}
                        </div>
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
                      <span className="text-[10px] text-muted-foreground block">{ui("Plan Status:")}</span>
                      {targetUser.subscriptionEndDate ? (
                        <span className="text-[11px] font-medium text-role-mateplus flex items-center gap-1">
                          <Calendar className="w-3 h-3" /> {ui("Until")}{' '}
                          {new Date(targetUser.subscriptionEndDate.seconds * 1000).toLocaleDateString()}
                        </span>
                      ) : isMatePlus ? (
                        <span className="text-[11px] font-semibold text-role-mateplus">{ui("Lifetime Plan")}</span>
                      ) : (
                        <span className="text-[11px] text-muted-foreground">{ui("Free Tier")}</span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setEditTargetUser(targetUser)}
                        className="h-7 text-[11px] px-2 font-medium gap-1"
                      >
                        <Edit className="w-3 h-3" /> {ui("Edit")}
                      </Button>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setBadgeTargetUser(targetUser)}
                        className="h-7 text-[11px] px-2 font-medium gap-1 text-amber-600 dark:text-amber-400 border-amber-500/30 hover:bg-amber-500/10"
                      >
                        <Award className="w-3 h-3 text-amber-500" /> {ui("Badges (")}{targetUser.industryBadges?.length || targetUser.specializations?.length || 0})
                      </Button>

                      {!isMatePlus ? (
                        <Button
                          size="sm"
                          onClick={() => setActivateTargetUser(targetUser)}
                          className="h-7 text-[11px] bg-role-mateplus hover:bg-role-mateplus/90 text-white font-medium px-2.5 rounded-lg shadow-sm"
                        >
                          <Crown className="w-3 h-3 mr-1" /> Mate+
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDeactivateDirect(targetUser)}
                          className="h-7 text-[11px] font-medium px-2.5 rounded-lg"
                        >
                          <MinusCircle className="w-3 h-3 mr-1" /> {ui("Deactivate")}
                        </Button>
                      )}
                      <UserActions
                        targetUser={targetUser}
                        onActivateModalOpen={setActivateTargetUser}
                        onEditModalOpen={setEditTargetUser}
                        onManageBadgesModalOpen={setBadgeTargetUser}
                      />
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <p className="text-center py-8 text-xs text-muted-foreground">{ui("No users found.")}</p>
          )}
        </div>

        {/* Desktop & Tablet Table View */}
        <div className="hidden sm:block overflow-x-auto w-full">
          <Table className="w-full min-w-[760px]">
            <TableHeader>
              <TableRow className="text-xs">
                <TableHead className="w-[240px]">{ui("User Account")}</TableHead>
                <TableHead className="w-[200px]">{ui("Email & Organization")}</TableHead>
                <TableHead className="w-[110px]">{ui("Role")}</TableHead>
                <TableHead className="w-[180px]">{ui("Subscription Status")}</TableHead>
                <TableHead className="text-right">{ui("Actions")}</TableHead>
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
                  const isSuspended = !!targetUser.isSuspended;

                  return (
                    <TableRow key={targetUser.id} className="hover:bg-muted/40 transition-colors">
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2.5">
                          <Avatar className="h-7 w-7 flex-shrink-0">
                            {targetUser.photoURL && <AvatarImage src={targetUser.photoURL} />}
                            <AvatarFallback className="text-[10px]">
                              {getInitials(targetUser.name)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="font-semibold text-xs truncate max-w-[170px]">
                                {targetUser.name || 'Anonymous User'}
                              </p>
                              {isSuspended && (
                                <Badge variant="destructive" className="text-[8px] px-1 py-0">
                                  {ui("Suspended")}
                                </Badge>
                              )}
                            </div>
                            <span className="text-[10px] text-muted-foreground font-mono truncate max-w-[150px] block">
                              {targetUser.id}
                            </span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        <div className="space-y-0.5">
                          <span className="truncate max-w-[190px] block font-mono text-xs text-foreground">
                            {targetUser.email || 'No email'}
                          </span>
                          {targetUser.company && (
                            <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                              <Building className="w-2.5 h-2.5" /> {targetUser.company}
                            </span>
                          )}
                        </div>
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
                              {ui("Until")} {new Date(targetUser.subscriptionEndDate.seconds * 1000).toLocaleDateString()}
                            </span>
                          </div>
                        ) : isMatePlus ? (
                          <span className="text-role-mateplus font-medium text-xs">{ui("Lifetime / Managed")}</span>
                        ) : (
                          <span className="text-muted-foreground text-xs">{ui("Free Tier")}</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setEditTargetUser(targetUser)}
                            className="h-7 text-xs font-semibold gap-1 px-2.5 hover:bg-primary hover:text-primary-foreground transition-all"
                          >
                            <Edit className="w-3 h-3" /> {ui("Edit")}
                          </Button>

                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setBadgeTargetUser(targetUser)}
                            className="h-7 text-xs font-semibold gap-1 px-2 text-amber-600 dark:text-amber-400 border-amber-500/30 hover:bg-amber-500/10 transition-all"
                          >
                            <Award className="w-3.5 h-3.5 text-amber-500" /> {ui("Badges (")}{targetUser.industryBadges?.length || targetUser.specializations?.length || 0})
                          </Button>

                          {!isMatePlus ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setActivateTargetUser(targetUser)}
                              className="h-7 text-xs border-role-mateplus/40 text-role-mateplus hover:bg-role-mateplus/10 font-medium px-2"
                            >
                              <Crown className="w-3 h-3 mr-1" /> {ui("Activate")}
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDeactivateDirect(targetUser)}
                              className="h-7 text-xs text-destructive hover:bg-destructive/10 font-medium px-2"
                            >
                              <MinusCircle className="w-3 h-3 mr-1" /> {ui("Deactivate")}
                            </Button>
                          )}
                          <UserActions
                            targetUser={targetUser}
                            onActivateModalOpen={setActivateTargetUser}
                            onEditModalOpen={setEditTargetUser}
                            onManageBadgesModalOpen={setBadgeTargetUser}
                          />
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-10 text-muted-foreground">
                    {ui("No users found matching your search criteria.")}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {/* Edit User Modal */}
        {editTargetUser && (
          <EditUserModal
            user={editTargetUser}
            isOpen={!!editTargetUser}
            onClose={() => setEditTargetUser(null)}
          />
        )}

        {/* Manage User Badges Modal */}
        {badgeTargetUser && (
          <ManageUserBadgesModal
            user={badgeTargetUser}
            isOpen={!!badgeTargetUser}
            onClose={() => setBadgeTargetUser(null)}
          />
        )}

        {/* Activate Mate+ Modal with Duration Selection */}
        {activateTargetUser && (
          <Dialog open={!!activateTargetUser} onOpenChange={() => setActivateTargetUser(null)}>
            <DialogContent className="max-w-md w-[95vw] max-h-[85vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Crown className="w-5 h-5 text-role-mateplus" /> {ui("Activate Mate+ Plan")}
                </DialogTitle>
                <DialogDescription className="text-xs">
                  {ui("Grant Mate+ diagnostic tools and simulation features to")} {activateTargetUser.name || 'this user'}.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 pt-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">{ui("Select Duration")}</label>
                  <Select value={selectedDuration} onValueChange={setSelectedDuration}>
                    <SelectTrigger className="w-full text-xs h-9">
                      <SelectValue placeholder={ui("Choose duration")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">{ui("1 Month Plan")}</SelectItem>
                      <SelectItem value="3">{ui("3 Months Plan")}</SelectItem>
                      <SelectItem value="6">{ui("6 Months Plan")}</SelectItem>
                      <SelectItem value="12">{ui("1 Year (12 Months) Plan")}</SelectItem>
                      <SelectItem value="lifetime">{ui("Lifetime / Permanent Access")}</SelectItem>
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
                    {ui("Cancel")}
                  </Button>
                  <Button
                    size="sm"
                    disabled={isActivating}
                    onClick={handleConfirmActivate}
                    className="text-xs font-semibold bg-role-mateplus hover:bg-role-mateplus/90 text-white gap-1.5"
                  >
                    {isActivating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                    {ui("Confirm Activation")}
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
