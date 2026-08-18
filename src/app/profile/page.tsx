'use client';

import React, { useState, useMemo, Suspense } from 'react';
import dynamic from 'next/dynamic';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  User,
  Loader2,
  KeyRound,
  Star,
  ShieldCheck,
  Crown,
  MessageSquare,
  ExternalLink,
  BrainCircuit,
  Copy,
  CreditCard,
  Cog,
  ChevronRight,
  Settings,
  LogOut,
  Mail,
  MapPin,
  Briefcase,
  GraduationCap,
  Shield,
  Calendar,
  Sparkles,
  CheckCircle2,
  Activity,
  ArrowRight,
  Clock
} from 'lucide-react';
import { useUser, useFirestore, useAuth, useMemoFirebase, useCollection, useDoc } from '@/firebase';
import { collection, query, where, doc, updateDoc, Timestamp } from 'firebase/firestore';
import { sendPasswordResetEmail, signOut } from 'firebase/auth';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { useTranslation, useLanguage } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';
import { Dialog, DialogTrigger } from '@/components/ui/dialog';
import { useUserRole } from '@/hooks/useUserRole';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const EditProfileDialog = dynamic(
  () => import('@/components/profile/edit-profile-dialog').then((mod) => mod.EditProfileDialog),
  {
    loading: () => <Loader2 className="animate-spin h-5 w-5 mx-auto" />,
    ssr: false,
  }
);

const roleConfig: Record<string, { icon: any; color: string; bg: string; label: string }> = {
  user: { icon: Star, color: 'text-muted-foreground', bg: 'bg-muted/50', label: 'User' },
  'mate+': { icon: Crown, color: 'text-role-mateplus', bg: 'bg-role-mateplus/15 border-role-mateplus/30', label: 'Mate+ Pro' },
  moderator: { icon: ShieldCheck, color: 'text-primary', bg: 'bg-primary/15 border-primary/30', label: 'Moderator' },
  admin: { icon: Shield, color: 'text-destructive', bg: 'bg-destructive/15 border-destructive/30', label: 'Admin' },
};

const getInitials = (name: string) => {
  if (!name) return '';
  const names = name.split(' ');
  const initials = names.map((n) => n[0]).join('');
  return initials.toUpperCase().slice(0, 2);
};

function ProfilePageContent() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const auth = useAuth();
  const { toast } = useToast();
  const { lang, setLanguage } = useLanguage();
  const { t } = useTranslation('profile');
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const { isPremium, userProfile, isLoading: isRoleLoading } = useUserRole();

  const settingsRef = useMemoFirebase(() => (firestore ? doc(firestore, 'app_settings', 'general') : null), [firestore]);
  const { data: settings } = useDoc(settingsRef);

  const price = (settings?.matePlusDiscountPrice && settings.matePlusDiscountPrice > 0)
    ? settings.matePlusDiscountPrice
    : (settings?.matePlusPrice || 9.99);

  // Fetch threads without composite index requirement, sorted client side
  const userThreadsQuery = useMemoFirebase(
    () => (user && firestore ? query(collection(firestore, 'community_threads'), where('authorId', '==', user.uid)) : null),
    [user?.uid, firestore]
  );
  const { data: rawThreads, isLoading: threadsLoading } = useCollection(userThreadsQuery);
  const userThreads = useMemo(() => {
    if (!rawThreads) return [];
    return [...rawThreads].sort((a, b) => (b.createdDate?.seconds || 0) - (a.createdDate?.seconds || 0));
  }, [rawThreads]);

  // Fetch payments without composite index requirement
  const userPaymentsQuery = useMemoFirebase(
    () => (user && firestore ? query(collection(firestore, 'payments'), where('userId', '==', user.uid)) : null),
    [user?.uid, firestore]
  );
  const { data: rawPayments, isLoading: paymentsLoading } = useCollection(userPaymentsQuery);
  const userPayments = useMemo(() => {
    if (!rawPayments) return [];
    return [...rawPayments].sort((a, b) => (b.createdDate?.seconds || 0) - (a.createdDate?.seconds || 0));
  }, [rawPayments]);

  const handleCopyUid = () => {
    if (user?.uid) {
      navigator.clipboard.writeText(user.uid);
      toast({ title: t('uidCopied.title') || 'User ID Copied to Clipboard' });
    }
  };

  const handlePasswordReset = async () => {
    if (user?.email && auth) {
      try {
        await sendPasswordResetEmail(auth, user.email);
        toast({
          title: t('passwordReset.successTitle') || 'Password Reset Sent',
          description: t('passwordReset.successDescription') || `Sent password reset email to ${user.email}.`,
        });
      } catch (error: any) {
        toast({ variant: 'destructive', title: 'Error', description: error.message });
      }
    }
  };

  const handleSignOut = async () => {
    if (auth) {
      await signOut(auth);
      window.location.href = '/';
    }
  };

  if (isUserLoading) {
    return (
      <div className="container mx-auto px-4 py-16 flex justify-center items-center min-h-[50vh]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="animate-spin h-10 w-10 text-primary" />
          <p className="text-sm text-muted-foreground">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-16 text-center flex flex-col items-center justify-center min-h-[50vh]">
        <div className="bg-muted/40 p-6 rounded-full mb-4">
          <User className="h-12 w-12 text-muted-foreground opacity-50" />
        </div>
        <h1 className="text-2xl font-bold mb-2">Access Restricted</h1>
        <p className="text-sm text-muted-foreground mb-6 max-w-sm">
          Please sign in to access your EngineerMate profile, account settings, and subscriptions.
        </p>
        <Button asChild size="lg" className="rounded-full px-8 shadow-lg font-semibold">
          <Link href="/login">Sign In</Link>
        </Button>
      </div>
    );
  }

  // Safe fallback for user data
  const profileData = {
    name: userProfile?.name || user.displayName || 'Engineer',
    email: user.email || userProfile?.email || '',
    photoURL: userProfile?.photoURL || user.photoURL || '',
    roleId: userProfile?.roleId || 'user',
    country: userProfile?.country || 'Not Specified',
    jobType: userProfile?.jobType || 'Engineer / Specialist',
    area: userProfile?.area || 'General Engineering',
    workplace: userProfile?.workplace || 'Not Specified',
    subscriptionEndDate: userProfile?.subscriptionEndDate,
  };

  const role = roleConfig[profileData.roleId] || roleConfig.user;
  const RoleIcon = role.icon;

  const getRemainingDays = () => {
    if (!profileData.subscriptionEndDate) return null;
    const end =
      profileData.subscriptionEndDate instanceof Timestamp
        ? profileData.subscriptionEndDate.toDate()
        : new Date(
            profileData.subscriptionEndDate.seconds
              ? profileData.subscriptionEndDate.seconds * 1000
              : profileData.subscriptionEndDate
          );
    const now = new Date();
    const diffTime = end.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 0;
  };

  const remainingDays = getRemainingDays();

  return (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-4 sm:space-y-6">
      {/* Profile Header Hero Card */}
      <Card className="glass-card overflow-hidden border-border/80 relative">
        {/* Cover Glow Background */}
        <div className="h-28 sm:h-44 w-full bg-gradient-to-r from-primary/15 via-role-mateplus/15 to-card relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/20 via-transparent to-transparent pointer-events-none" />
        </div>

        <div className="p-3.5 sm:p-6 -mt-14 sm:-mt-20 relative z-10">
          <div className="flex flex-col sm:flex-row items-center sm:items-end justify-between gap-4 text-center sm:text-left">
            {/* Avatar & Main Info */}
            <div className="flex flex-col sm:flex-row items-center sm:items-end gap-4">
              <Avatar className="h-24 w-24 sm:h-28 sm:w-28 border-4 border-background shadow-xl rounded-full bg-card">
                {profileData.photoURL && <AvatarImage src={profileData.photoURL} alt={profileData.name} />}
                <AvatarFallback className="text-2xl sm:text-3xl font-bold bg-muted text-primary">
                  {getInitials(profileData.name)}
                </AvatarFallback>
              </Avatar>

              <div className="space-y-1">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <h1 className="text-2xl sm:text-3xl font-bold font-headline tracking-tight text-foreground">
                    {profileData.name}
                  </h1>
                  <Badge variant="outline" className={cn("text-xs font-semibold px-2.5 py-0.5 gap-1", role.bg, role.color)}>
                    <RoleIcon className="w-3.5 h-3.5" />
                    {role.label}
                  </Badge>
                </div>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5" /> {profileData.email}</span>
                  <span>·</span>
                  <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {profileData.country}</span>
                </div>
              </div>
            </div>

            {/* Header Action Buttons (Fully visible on all screen sizes) */}
            <div className="flex flex-wrap items-center justify-center gap-2 w-full sm:w-auto pt-2 sm:pt-0">
              <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" className="rounded-full text-xs h-9 px-4 gap-1.5 shadow-sm">
                    <Settings className="w-3.5 h-3.5" /> Edit Profile
                  </Button>
                </DialogTrigger>
                {userProfile && <EditProfileDialog userProfile={userProfile} onOpenChange={setIsEditDialogOpen} />}
              </Dialog>

              <Button
                variant="outline"
                size="sm"
                onClick={handleSignOut}
                className="rounded-full text-xs h-9 px-4 text-destructive border-destructive/30 hover:bg-destructive/10 gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" /> Sign Out
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* Main Responsive Tabs */}
      <Tabs defaultValue="overview" className="w-full space-y-6">
        <div className="overflow-x-auto pb-1">
          <TabsList className="grid grid-cols-3 w-full sm:w-auto sm:inline-flex h-10 p-1 bg-muted/60 rounded-xl">
            <TabsTrigger value="overview" className="text-xs font-medium px-4">Overview</TabsTrigger>
            <TabsTrigger value="activity" className="text-xs font-medium px-4">Activity ({userThreads.length})</TabsTrigger>
            <TabsTrigger value="subscription" className="text-xs font-medium px-4">Plan &amp; Billing</TabsTrigger>
          </TabsList>
        </div>

        {/* Tab 1: Overview */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Quick Details Card */}
            <Card className="glass-card">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-primary" /> Professional Info
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-xs">
                <div className="flex items-center justify-between p-2.5 rounded-lg bg-card/60 border">
                  <span className="text-muted-foreground">Job Title</span>
                  <span className="font-semibold text-foreground">{profileData.jobType}</span>
                </div>
                <div className="flex items-center justify-between p-2.5 rounded-lg bg-card/60 border">
                  <span className="text-muted-foreground">Expertise Domain</span>
                  <span className="font-semibold text-foreground">{profileData.area}</span>
                </div>
                <div className="flex items-center justify-between p-2.5 rounded-lg bg-card/60 border">
                  <span className="text-muted-foreground">Workplace / Organization</span>
                  <span className="font-semibold text-foreground">{profileData.workplace}</span>
                </div>
              </CardContent>
            </Card>

            {/* Subscription Snapshot Card */}
            <Card className={cn(
              "glass-card",
              isPremium ? "border-role-mateplus/40 bg-role-mateplus/5" : "border-border"
            )}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-bold uppercase tracking-wider flex items-center gap-2">
                    <Crown className={cn("w-4 h-4", isPremium ? "text-role-mateplus" : "text-muted-foreground")} />
                    Membership Tier
                  </CardTitle>
                  <Badge className={isPremium ? "bg-role-mateplus text-white text-[10px]" : "text-[10px]"}>
                    {isPremium ? "Mate+ Pro Active" : "Free Plan"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 text-xs">
                {isPremium ? (
                  <div className="space-y-2">
                    <p className="text-muted-foreground">
                      You have full unlocked access to all 12 AI diagnostic solvers, physical simulations, and export tools.
                    </p>
                    {remainingDays !== null && (
                      <div className="flex items-center gap-2 p-2 rounded-lg bg-card/80 border text-foreground font-medium">
                        <Clock className="w-4 h-4 text-role-mateplus" />
                        <span>{remainingDays} days remaining on current billing period.</span>
                      </div>
                    )}
                    <Button asChild size="sm" className="w-full mt-2 bg-role-mateplus hover:bg-role-mateplus/90 text-white font-semibold">
                      <Link href="/mateplus">Open Mate+ Tools Hub <ArrowRight className="w-3.5 h-3.5 ml-1" /></Link>
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-muted-foreground">
                      Upgrade to Mate+ to access real-time AI machinery failure diagnosis, hydraulic pipeline simulations, and priority peer Q&amp;A.
                    </p>
                    <Button asChild size="sm" className="w-full bg-role-mateplus hover:bg-role-mateplus/90 text-white font-semibold shadow-md">
                      <Link href="/subscription">Upgrade for €{price}/mo <ArrowRight className="w-3.5 h-3.5 ml-1" /></Link>
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Account Security & UID Utility Card */}
          <Card className="glass-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-primary" /> Security &amp; Credentials
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-lg bg-card/60 border">
                <div>
                  <span className="font-semibold text-foreground block">Firebase User ID (UID)</span>
                  <span className="font-mono text-[11px] text-muted-foreground break-all">{user.uid}</span>
                </div>
                <Button variant="outline" size="sm" onClick={handleCopyUid} className="text-xs h-8 gap-1 self-start sm:self-auto">
                  <Copy className="w-3 h-3" /> Copy UID
                </Button>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-lg bg-card/60 border">
                <div>
                  <span className="font-semibold text-foreground block">Account Password</span>
                  <span className="text-[11px] text-muted-foreground">Send a password reset link to your registered email.</span>
                </div>
                <Button variant="outline" size="sm" onClick={handlePasswordReset} className="text-xs h-8 self-start sm:self-auto">
                  Reset Password
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 2: Activity & Posts */}
        <TabsContent value="activity">
          <Card className="glass-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-primary" /> My Discussion Threads ({userThreads.length})
              </CardTitle>
              <CardDescription className="text-xs">
                Questions and engineering topics you started in the Community Forum.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              {threadsLoading ? (
                <div className="py-8 flex justify-center"><Loader2 className="animate-spin h-6 w-6 text-primary" /></div>
              ) : userThreads.length > 0 ? (
                <div className="space-y-3">
                  {userThreads.map((th: any) => (
                    <Link href={`/community/${th.numericId}`} key={th.id} className="block group">
                      <div className="p-3 rounded-xl bg-card/60 border hover:border-primary/50 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            {th.isSolved && (
                              <Badge className="bg-emerald-500/15 text-emerald-600 text-[10px] px-1.5 py-0">
                                Solved
                              </Badge>
                            )}
                            <span className="font-semibold text-xs group-hover:text-primary transition-colors">
                              {th.title}
                            </span>
                          </div>
                          <span className="text-[10px] text-muted-foreground">
                            {th.createdDate ? new Date(th.createdDate.seconds * 1000).toLocaleDateString() : 'Recent'}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-xs text-muted-foreground self-end sm:self-auto">
                          <span>{th.commentCount || 0} replies</span>
                          <span>{th.likeCount || 0} likes</span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground text-center py-8">
                  You haven&apos;t started any community discussions yet.
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 3: Subscriptions & Payment History */}
        <TabsContent value="subscription">
          <Card className="glass-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-primary" /> Payment History &amp; Receipts
              </CardTitle>
              <CardDescription className="text-xs">
                Transactions processed via PayPal and automated Mate+ renewals.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              {paymentsLoading ? (
                <div className="py-8 flex justify-center"><Loader2 className="animate-spin h-6 w-6 text-primary" /></div>
              ) : userPayments.length > 0 ? (
                <div className="space-y-2">
                  {userPayments.map((p: any) => (
                    <div key={p.id} className="p-3 rounded-xl bg-card/60 border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-foreground">
                            ${(typeof p.amount === 'number' && p.amount > 100 ? p.amount / 100 : Number(p.amount || 0)).toFixed(2)} {p.currency?.toUpperCase() || 'EUR'}
                          </span>
                          <Badge variant="outline" className="bg-emerald-500/15 text-emerald-600 text-[10px] uppercase">
                            {p.status || 'succeeded'}
                          </Badge>
                        </div>
                        <span className="font-mono text-[10px] text-muted-foreground">ID: {p.id}</span>
                      </div>
                      <span className="text-[11px] text-muted-foreground">
                        {p.createdDate ? new Date(p.createdDate.seconds * 1000).toLocaleDateString() : 'Just now'}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground text-center py-8">
                  No payment records found on this account.
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="container mx-auto px-4 py-16 flex justify-center items-center min-h-[50vh]">
          <Loader2 className="animate-spin h-10 w-10 text-primary" />
        </div>
      }
    >
      <ProfilePageContent />
    </Suspense>
  );
}