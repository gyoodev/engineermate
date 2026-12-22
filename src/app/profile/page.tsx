'use client';

import React, { useState, useMemo, Suspense } from 'react';
import dynamic from 'next/dynamic';
import { SocialDrawing } from '@/components/social-drawing';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  User,
  Loader2,
  KeyRound,
  Star,
  ShieldCheck,
  Crown,
  MessageSquare,
  Copy,
  CreditCard,
  Settings,
  LogOut,
  Mail,
  MapPin,
  Briefcase,
  Shield,
  Calendar,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  Clock,
  Globe,
  Award,
  Layers,
  Lock,
  Trophy,
  Target,
  ExternalLink,
  Eye,
  Check
} from 'lucide-react';
import { useUser, useFirestore, useAuth, useMemoFirebase, useCollection, useDoc } from '@/firebase';
import { collection, query, where, doc, Timestamp } from 'firebase/firestore';
import { sendPasswordResetEmail, signOut } from 'firebase/auth';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useUiText, useTranslation, useLanguage, SUPPORTED_LANGUAGES } from '@/hooks/use-translation';
import { usePlayApp } from '@/hooks/use-mobile-app';
import { cn } from '@/lib/utils';
import { Dialog, DialogTrigger } from '@/components/ui/dialog';
import { useUserRole } from '@/hooks/useUserRole';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { evaluateActivityBadges } from '@/lib/activity-badges';
import { formatPaymentAmount } from '@/lib/payment-format';

const EditProfileDialog = dynamic(
  () => import('@/components/profile/edit-profile-dialog').then((mod) => mod.EditProfileDialog),
  {
    loading: () => <Loader2 className="animate-spin h-5 w-5 mx-auto" />,
    ssr: false,
  }
);

const roleConfig: Record<string, { icon: any; color: string; bg: string; labelKey: string; defaultLabel: string }> = {
  user: { icon: Star, color: 'text-muted-foreground', bg: 'bg-muted/50 border-border', labelKey: 'freeTier', defaultLabel: 'User' },
  'mate+': { icon: Crown, color: 'text-role-mateplus', bg: 'bg-role-mateplus/15 border-role-mateplus/30 text-role-mateplus', labelKey: 'matePlusActive', defaultLabel: 'Mate+ Pro' },
  moderator: { icon: ShieldCheck, color: 'text-primary', bg: 'bg-primary/15 border-primary/30 text-primary', labelKey: 'moderator', defaultLabel: 'Moderator' },
  admin: { icon: Shield, color: 'text-destructive', bg: 'bg-destructive/15 border-destructive/30 text-destructive', labelKey: 'admin', defaultLabel: 'Admin' },
};

const getInitials = (name: string) => {
  if (!name) return 'U';
  const names = name.split(' ');
  const initials = names.map((n) => n[0]).join('');
  return initials.toUpperCase().slice(0, 2);
};

function ProfilePageContent() {
  const ui = useUiText();
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const auth = useAuth();
  const { toast } = useToast();
  const { lang, setLanguage } = useLanguage();
  const { t } = useTranslation('profile');
  const { t: register } = useTranslation('register');
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [languageOpen,setLanguageOpen] = useState(false);
  const [section,setSection] = useState('overview');
  const play = usePlayApp();
  const jumpTo = (value:string) => {
    setSection(value);
    document.getElementById('profile-sections')?.scrollIntoView();
  };
  const { isPremium, userProfile, isLoading: isRoleLoading } = useUserRole();

  const settingsRef = useMemoFirebase(() => (firestore ? doc(firestore, 'public_settings', 'general') : null), [firestore]);
  const { data: settings } = useDoc(settingsRef);

  const regularPrice = typeof settings?.matePlusPrice === 'number' && settings.matePlusPrice > 0
    ? settings.matePlusPrice
    : 9.99;

  const isDiscountActive = Boolean(
    settings?.matePlusDiscountEnabled &&
    typeof settings?.matePlusDiscountPrice === 'number' &&
    settings.matePlusDiscountPrice > 0 &&
    settings.matePlusDiscountPrice < regularPrice
  );

  const price = isDiscountActive ? settings.matePlusDiscountPrice! : regularPrice;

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

  const solvedThreadsCount = useMemo(() => {
    return userThreads.filter((th: any) => th.isSolved).length;
  }, [userThreads]);

  const activityStats = useMemo(() => {
    return {
      threadsCount: userThreads.length,
      solvedCount: solvedThreadsCount,
      upvotesCount: userProfile?.upvotesReceived || 0,
      rcaCount: userThreads.filter((th: any) => th.rcaData).length,
      schematicCount: userThreads.filter((th: any) => th.markupImage).length,
      codeSnippetCount: userThreads.filter((th: any) => th.content?.includes('```')).length,
      pollCount: userThreads.filter((th: any) => th.poll).length,
      totalViews: userThreads.reduce((sum: number, th: any) => sum + (th.viewCount || th.views || 0), 0),
      maxRepliesInThread: userThreads.length > 0 ? Math.max(...userThreads.map((th: any) => th.commentCount || th.replyCount || 0)) : 0,
      isMatePlus: isPremium,
    };
  }, [userThreads, solvedThreadsCount, userProfile?.upvotesReceived, isPremium]);

  const { earnedBadges, inProgressBadges, allEvaluated, totalCount, earnedCount } = useMemo(() => {
    return evaluateActivityBadges(activityStats, userProfile?.activityBadges || []);
  }, [activityStats, userProfile?.activityBadges]);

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

  const userUploadsQuery = useMemoFirebase(
    () => (user && firestore
      ? query(collection(firestore, "user_uploads"), where("userId", "==", user.uid))
      : null),
    [user?.uid, firestore],
  );
  const { data: userUploads, isLoading: uploadsLoading } =
    useCollection(userUploadsQuery);
  const uploadedFiles = useMemo(() => {
    if (!userUploads) return [];
    return [...userUploads].sort(
      (a, b) => (b.createdDate?.seconds || 0) - (a.createdDate?.seconds || 0),
    );
  }, [userUploads]);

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
        toast({ variant: 'destructive', title: ui("Error"), description: error.message });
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
      <div className="w-full max-w-6xl mx-auto px-4 py-16 flex justify-center items-center min-h-[50vh]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="animate-spin h-10 w-10 text-primary" />
          <p className="text-sm text-muted-foreground font-medium">{ui("Loading profile...")}</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="social landing-width">
        <section className="social-hero blueprint">
          <SocialDrawing profile/>
          <div className="social-copy">
            <div className="draft-label"><Lock size={15}/> TechMate</div>
            <h1>{t('title') || 'My Profile'}<span>.</span></h1>
            <p>{t('description')}</p>
            <div className="social-actions">
              <Button asChild><Link href="/login">{t('login') || 'Sign in'} <ArrowRight/></Link></Button>
              <Button asChild variant="outline"><Link href="/register">{t('createAccount') || 'Create account'}</Link></Button>
            </div>
          </div>
        </section>
        <div className="profile-shortcuts">
          <Link href="/community"><MessageSquare/><strong>{t('discussions')}</strong>{t('discussionsDesc')}<ArrowRight/></Link>
          <Link href="/subscription"><Crown/><strong>{t('planAndBilling')}</strong>{ui("Mate+ Pro")}<ArrowRight/></Link>
          <Link href="/workbench"><Layers/><strong>{ui("Workbench")}</strong>{t('standardCalculators')}<ArrowRight/></Link>
        </div>
      </div>
    );
  }

  // Safe fallback for user data
  const profileData = {
    name: userProfile?.name || user.displayName || user.email?.split('@')[0] || 'User',
    email: user.email || userProfile?.email || '',
    photoURL: userProfile?.photoURL || user.photoURL || '',
    roleId: userProfile?.roleId || 'user',
    country: ui(userProfile?.country || 'Not specified'),
    jobType: userProfile?.jobType || ui('Not specified'),
    area: userProfile?.area || ui('Not specified'),
    workplace: userProfile?.workplace || ui('Not specified'),
    subscriptionEndDate: userProfile?.subscriptionEndDate,
    createdAt: userProfile?.createdDate || userProfile?.createdAt,
  };

  const role = roleConfig[profileData.roleId] || roleConfig.user;
  const RoleIcon = role.icon;
  const roleLabel = t(role.labelKey) || role.defaultLabel;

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
    <div className="social profile landing-width">
      {/* Profile Header Hero Card */}
      <Card className="glass-card overflow-hidden border-border/80 relative shadow-lg">
        {/* Cover Glow Background */}
        <div className="profile-cover blueprint">
          <div className="draft-label"><i/>{t('title')}</div>
          <SocialDrawing profile/>
          <div className="absolute top-3 right-3 flex items-center gap-2 bg-card/60 backdrop-blur-md px-3 py-1.5 rounded-full border text-xs text-muted-foreground font-mono">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>{t('activeSession') || 'Active Session'}</span>
          </div>
        </div>

        <div className="p-4 sm:p-6 -mt-16 relative z-10">
          <div className="flex flex-wrap items-end justify-center sm:justify-between gap-5 text-center sm:text-left">
            {/* Avatar & Main Info */}
            <div className="flex flex-col sm:flex-row items-center sm:items-end gap-4 max-w-full [overflow-wrap:anywhere]">
              <div className="relative">
                <Avatar className="h-28 w-28 sm:h-32 sm:w-32 border-4 border-background shadow-2xl rounded-full bg-card">
                  {profileData.photoURL && <AvatarImage src={profileData.photoURL} alt={profileData.name} />}
                  <AvatarFallback className="text-3xl sm:text-4xl font-bold bg-muted text-primary">
                    {getInitials(profileData.name)}
                  </AvatarFallback>
                </Avatar>
                {isPremium && (
                  <div className="absolute bottom-1 right-1 p-1.5 rounded-full bg-role-mateplus text-white shadow-md border-2 border-background">
                    <Crown className="w-4 h-4 fill-current" />
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <h1 className="text-2xl sm:text-3xl font-bold font-headline tracking-tight text-foreground">
                    {profileData.name}
                  </h1>
                  <Badge variant="outline" className={cn("text-xs font-semibold px-3 py-0.5 gap-1.5 shadow-sm", role.bg, role.color)}>
                    <RoleIcon className="w-3.5 h-3.5" />
                    {roleLabel}
                  </Badge>
                </div>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5" /> {profileData.email}</span>
                  <span>·</span>
                  <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {profileData.country}</span>
                </div>
              </div>
            </div>

            {/* Header Action Buttons with Language Selector */}
            <div className="flex flex-wrap items-center justify-center gap-2.5 w-full sm:w-auto pt-2 sm:pt-0">
              {/* Quick Language Selector */}
              <Select open={languageOpen} onOpenChange={setLanguageOpen} value={lang} onValueChange={setLanguage}>
                <SelectTrigger className="h-9 text-xs rounded-full px-3.5 bg-card border shadow-sm gap-1.5 w-fit">
                  <Globe className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align="end" className="max-h-72">
                  {SUPPORTED_LANGUAGES.map((l) => (
                    <SelectItem key={l.code} value={l.code} className="text-xs">
                      {l.flag} {l.nativeName} ({l.code.toUpperCase()})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Public Profile View Button */}
              <Button asChild variant="outline" size="sm" className="rounded-full text-xs h-9 px-4 gap-1.5 shadow-xs font-semibold">
                <Link href={`/community/user/${user.uid}`}>
                  <User className="w-3.5 h-3.5 text-primary" /> {ui("View Public Profile")}
                </Link>
              </Button>

              <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" className="rounded-full text-xs h-9 px-4 gap-1.5 shadow-sm font-semibold">
                    <Settings className="w-3.5 h-3.5" /> {t('editProfile') || 'Edit Profile'}
                  </Button>
                </DialogTrigger>
                {userProfile && <EditProfileDialog userProfile={userProfile} onOpenChange={setIsEditDialogOpen} />}
              </Dialog>

              <Button
                variant="outline"
                size="sm"
                onClick={handleSignOut}
                className="rounded-full text-xs h-9 px-4 text-destructive border-destructive/30 hover:bg-destructive/10 gap-1.5 font-semibold"
              >
                <LogOut className="w-3.5 h-3.5" /> {t('signOut') || 'Sign Out'}
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* Real-Time User Metrics Ribbon */}
      <div className="profile-stats grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        {/* Metric 1: Forum Discussions */}
        <button onClick={()=>jumpTo('activity')}>
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-semibold uppercase tracking-wider">{t('discussions') || 'Discussions'}</span>
            <MessageSquare className="w-4 h-4 text-primary" />
          </div>
          <div className="text-xl sm:text-2xl font-bold font-headline">
            {threadsLoading ? <Loader2 className="animate-spin w-4 h-4" /> : userThreads.length}
          </div>
          <p className="text-[10px] text-muted-foreground">{t('discussionsDesc') || 'Topics initiated in Community'}</p>
        </button>

        {/* Metric 2: Solutions Verified */}
        <button onClick={()=>jumpTo('activity')}>
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-semibold uppercase tracking-wider">{t('solvedQA') || 'Solved Q&A'}</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-xl sm:text-2xl font-bold font-headline text-emerald-500">
            {threadsLoading ? <Loader2 className="animate-spin w-4 h-4" /> : solvedThreadsCount}
          </div>
          <p className="text-[10px] text-muted-foreground">{t('solvedQADesc') || 'Peer-verified technical answers'}</p>
        </button>

        {/* Metric 3: Plan Status */}
        <button onClick={()=>jumpTo('subscription')}>
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-semibold uppercase tracking-wider">{t('planStatus') || 'Plan Status'}</span>
            <Crown className="w-4 h-4 text-role-mateplus" />
          </div>
          <div className="text-xl sm:text-2xl font-bold font-headline text-role-mateplus truncate">
            {isPremium ? (t('matePlusActive') || 'Mate+ Pro') : (t('freeTier') || 'Free Tier')}
          </div>
          <p className="text-[10px] text-muted-foreground">{isPremium ? (t('solversUnlocked') || '12 AI Solvers Unlocked') : (t('standardCalculators') || 'Standard Calculators')}</p>
        </button>

        {/* Metric 4: Language Active */}
        <button onClick={()=>setLanguageOpen(true)}>
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-semibold uppercase tracking-wider">{t('language') || 'Language'}</span>
            <Globe className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-xl sm:text-2xl font-bold font-headline truncate">
            {SUPPORTED_LANGUAGES.find(l=>l.code===lang)?.nativeName || lang}
          </div>
          <p className="text-[10px] text-muted-foreground">{t('activeSiteLocale') || 'Active site localization'}</p>
        </button>
      </div>

      {/* Main Responsive Tabs */}
      <Tabs id="profile-sections" value={section} onValueChange={setSection} className="w-full space-y-6 scroll-mt-24">
        <div className="overflow-x-auto pb-1">
          <TabsList className="grid grid-cols-3 w-full sm:w-auto sm:inline-flex h-11 p-1 bg-muted/60 rounded-xl">
            <TabsTrigger value="overview" className="text-xs font-semibold px-5">{t('overviewAndSettings') || 'Overview & Settings'}</TabsTrigger>
            <TabsTrigger value="activity" className="text-xs font-semibold px-5">{t('activity') || 'Activity'} ({userThreads.length})</TabsTrigger>
            <TabsTrigger value="subscription" className="text-xs font-semibold px-5">{t('planAndBilling') || 'Plan & Billing'} ({userPayments.length})</TabsTrigger>
          </TabsList>
        </div>

        {/* Tab 1: Overview & Settings */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Professional Info Card */}
            <Card className="glass-card">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2 font-mono">
                  <Briefcase className="w-4 h-4 text-primary" /> {t('professionalCredentials') || 'Professional Credentials'}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="flex items-center justify-between p-3 rounded-xl bg-card/60 border">
                  <span className="text-muted-foreground">{t('jobTitle') || 'Job Title'}</span>
                  <span className="font-semibold text-foreground">{register(`jobTypes.${profileData.jobType.replaceAll(' ', '').replace('&', 'And')}`) || profileData.jobType}</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-card/60 border">
                  <span className="text-muted-foreground">{t('expertiseDomain') || 'Expertise Domain'}</span>
                  <span className="font-semibold text-foreground">{register(`areas.${profileData.area.replaceAll(' ', '').replace('&', 'And')}`) || profileData.area}</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-card/60 border">
                  <span className="text-muted-foreground">{t('workplacePlant') || 'Workplace / Plant'}</span>
                  <span className="font-semibold text-foreground">{profileData.workplace}</span>
                </div>
              </CardContent>
            </Card>

            {/* Membership Tier Snapshot Card */}
            <Card className={cn(
              "glass-card",
              isPremium ? "border-role-mateplus/40 bg-role-mateplus/5" : "border-border"
            )}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-bold uppercase tracking-wider flex items-center gap-2 font-mono">
                    <Crown className={cn("w-4 h-4", isPremium ? "text-role-mateplus" : "text-muted-foreground")} />
                    {t('membershipStatus') || 'Membership Status'}
                  </CardTitle>
                  <Badge className={isPremium ? "bg-role-mateplus text-white text-xs font-semibold px-2.5" : "text-xs"}>
                    {isPremium ? (t('matePlusProActive') || "Mate+ Pro Active") : (t('freePlan') || "Free Plan")}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 text-xs">
                {isPremium ? (
                  <div className="space-y-3">
                    <p className="text-muted-foreground">
                      {t('unlockedToolsDesc') || 'You have full unlocked access to all 12 AI diagnostic solvers, hydraulic dynamics, and audit reports.'}
                    </p>
                    {remainingDays !== null && (
                      <div className="flex items-center gap-2 p-2.5 rounded-xl bg-card/80 border text-foreground font-medium">
                        <Clock className="w-4 h-4 text-role-mateplus" />
                        <span>{remainingDays} {t('daysRemaining') || 'days remaining on current billing period.'}</span>
                      </div>
                    )}
                    <Button asChild size="sm" className="w-full bg-role-mateplus hover:bg-role-mateplus/90 text-white font-semibold shadow-md">
                      <Link href="/mateplus">{t('openMatePlusHub') || 'Open Mate+ Tools Hub'} <ArrowRight className="w-3.5 h-3.5 ml-1" /></Link>
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-muted-foreground">
                      {t('upgradePrompt') || 'Upgrade to Mate+ to access real-time AI machinery diagnostics, vibration analysis, and priority peer Q&A.'}
                    </p>
                    <Button asChild size="sm" className="w-full bg-role-mateplus hover:bg-role-mateplus/90 text-white font-semibold shadow-md">
                      <Link href="/subscription">{play ? 'Mate+ · Google Play' : t('upgradeFor', { price }) || `Upgrade for €${price}/mo`} <ArrowRight className="w-3.5 h-3.5 ml-1" /></Link>
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Language & Interface Preferences Card */}
            <Card className="glass-card">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2 font-mono">
                  <Globe className="w-4 h-4 text-primary" /> {t('languageAndLocalization') || 'Language & Localization'}
                </CardTitle>
                <CardDescription className="text-xs">
                  {t('languageDescription') || 'Choose your preferred interface language across the entire platform.'}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {SUPPORTED_LANGUAGES.map((l) => (
                    <Button
                      key={l.code}
                      type="button"
                      variant={lang === l.code ? 'default' : 'outline'}
                      onClick={() => {
                        setLanguage(l.code);
                        toast({
                          title: `${l.flag} ${l.nativeName}`,
                          description: ui("Language changed"),
                        });
                      }}
                      className={cn(
                        "h-11 flex items-center justify-start px-3 gap-2 rounded-xl text-xs font-semibold",
                        lang === l.code ? "shadow-sm font-bold" : "bg-card/70 hover:bg-muted"
                      )}
                    >
                      <span className="text-base flex-shrink-0">{l.flag}</span>
                      <span className="truncate">{l.nativeName}</span>
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Account Security & UID Utility Card */}
            <Card className="glass-card">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2 font-mono">
                  <KeyRound className="w-4 h-4 text-primary" /> {t('securityAndCredentials') || 'Security & Credentials'}
                </CardTitle>
                <CardDescription className="text-xs">
                  {t('securityDescription') || 'Unique platform account identifier and authentication password management.'}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-card/60 border">
                  <div>
                    <span className="font-semibold text-foreground block">{t('firebaseUid') || 'Firebase User ID (UID)'}</span>
                    <span className="font-mono text-[11px] text-muted-foreground break-all">{user.uid}</span>
                  </div>
                  <Button variant="outline" size="sm" onClick={handleCopyUid} className="text-xs h-8 gap-1 self-start sm:self-auto rounded-lg">
                    <Copy className="w-3 h-3" /> {t('copyUid') || 'Copy UID'}
                  </Button>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-card/60 border">
                  <div>
                    <Link className="block underline mb-3" href="/contact?delete=1">{ui("Request account deletion")}</Link>
                    <span className="font-semibold text-foreground block">{t('accountPassword') || 'Account Password'}</span>
                    <span className="text-[11px] text-muted-foreground">{t('passwordResetPrompt') || 'Send a password reset link to your registered email.'}</span>
                  </div>
                  <Button variant="outline" size="sm" onClick={handlePasswordReset} className="text-xs h-8 self-start sm:self-auto rounded-lg font-semibold">
                    {t('resetPassword') || 'Reset Password'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tab 2: Activity & Posts */}
        <TabsContent value="activity" className="space-y-6">
          {/* Automated Activity Badges Card */}
          <Card className="glass-card">
            <CardHeader className="pb-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-amber-500" />
                    <span>{t('achievementsTitle') || 'Community Badges & Achievements'}</span>
                    <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[10px] font-mono">
                      {earnedCount} / {totalCount} {ui("Unlocked")}
                    </Badge>
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {t('achievementsDesc') || 'Automatically awarded as you troubleshoot, author technical discussions, and assist peers.'}
                  </CardDescription>
                </div>
                <Button asChild variant="outline" size="sm" className="text-xs h-7 self-start sm:self-auto gap-1">
                  <Link href={`/community/user/${user.uid}`}>
                    <span>{ui("Public View")}</span> <ExternalLink className="w-3 h-3" />
                  </Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 pt-0">
              {/* Unlocked Badges */}
              {earnedBadges.length > 0 && (
                <div className="space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> {ui("Unlocked Badges (")}{earnedBadges.length})
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {earnedBadges.map(({ badge, current, target }) => {
                      const Icon = badge.icon;
                      return (
                        <div
                          key={badge.id}
                          className="p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 space-y-1.5"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <div className={cn('p-1.5 rounded-lg border shadow-2xs', badge.badgeClass)}>
                                <Icon className={cn('w-3.5 h-3.5', badge.colorClass)} />
                              </div>
                              <span className="font-bold text-xs text-foreground">{ui(badge.name)}</span>
                            </div>
                            <Badge className="bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-[9px] px-1 py-0 font-bold">
                              {ui("✓ Earned")}
                            </Badge>
                          </div>
                          <p className="text-[10px] text-muted-foreground line-clamp-2 leading-relaxed">
                            {ui(badge.description)}
                          </p>
                          <div className="text-[9px] font-mono text-muted-foreground pt-1 border-t border-border/40 flex justify-between">
                            <span>{ui("Requirement:")} {ui(badge.criteria)}</span>
                            <span className="font-bold text-emerald-600 dark:text-emerald-400">({current}/{target})</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* In-Progress Badges */}
              {inProgressBadges.length > 0 && (
                <div className="space-y-2 pt-2 border-t">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                    <Target className="w-3.5 h-3.5 text-primary" /> {ui("Next Badges in Progress (")}{inProgressBadges.length})
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {inProgressBadges.map(({ badge, current, target, progressPercent }) => {
                      const Icon = badge.icon;
                      return (
                        <div
                          key={badge.id}
                          className="p-3 rounded-xl border bg-muted/20 space-y-2 opacity-85 hover:opacity-100 transition-opacity"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <div className="p-1.5 rounded-lg bg-muted text-muted-foreground border">
                                <Icon className="w-3.5 h-3.5" />
                              </div>
                              <span className="font-bold text-xs text-foreground">{ui(badge.name)}</span>
                            </div>
                            <span className="text-[10px] font-mono font-semibold text-muted-foreground">
                              {current}/{target} ({progressPercent}%)
                            </span>
                          </div>
                          <p className="text-[10px] text-muted-foreground line-clamp-2 leading-relaxed">
                            {ui(badge.description)}
                          </p>
                          <div className="space-y-1">
                            <Progress value={progressPercent} className="h-1.5" />
                            <div className="text-[9px] font-mono text-muted-foreground flex justify-between">
                              <span>{ui("Goal:")} {ui(badge.criteria)}</span>
                              <span>{target - current} {ui("left")}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="glass-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <ExternalLink className="w-4 h-4 text-primary" />
                {t("uploads.title") || "Uploaded files"}
              </CardTitle>
              <CardDescription className="text-xs">
                {t("uploads.description") ||
                  "Files uploaded by this account. New attachments are hosted on MEGA."}
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              {uploadsLoading ? (
                <div className="py-6 flex justify-center">
                  <Loader2 className="animate-spin h-5 w-5 text-primary" />
                </div>
              ) : uploadedFiles.length > 0 ? (
                <div className="space-y-2">
                  {uploadedFiles.map((upload: any) => (
                    <div
                      key={upload.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border bg-card/60 p-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">
                          {upload.fileName || "Uploaded file"}
                        </p>
                        <p className="text-[10px] text-muted-foreground font-mono">
                          {upload.contentType || "file"} ·{" "}
                          {upload.size ? `${Math.ceil(upload.size / 1024)} KB` : ""}
                        </p>
                      </div>
                      {upload.fileUrl && (
                        <Button asChild size="sm" variant="outline" className="gap-1.5 self-start">
                          <a href={upload.fileUrl} target="_blank" rel="noopener noreferrer">
                            {t("uploads.open") || "Preview / Download"}
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  {t("uploads.empty") || "No files uploaded yet."}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Discussion Threads List */}
          <Card className="glass-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-primary" /> {t('myDiscussionThreads') || 'My Discussion Threads'} ({userThreads.length})
              </CardTitle>
              <CardDescription className="text-xs">
                {t('discussionDescription') || 'Engineering questions and technical topics you started in the Community Forum.'}
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              {threadsLoading ? (
                <div className="py-8 flex justify-center"><Loader2 className="animate-spin h-6 w-6 text-primary" /></div>
              ) : userThreads.length > 0 ? (
                <div className="space-y-3">
                  {userThreads.map((th: any) => (
                    <Link href={`/community/${th.numericId}`} key={th.id} className="block group">
                      <div className="p-3.5 rounded-xl bg-card/60 border hover:border-primary/50 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            {th.isLocked && (
                              <Badge variant="outline" className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30 text-[10px] px-1.5 py-0 flex items-center gap-1">
                                <Lock className="w-2.5 h-2.5" /> {ui("Locked")}
                              </Badge>
                            )}
                            {th.isSolved && (
                              <Badge className="bg-emerald-500/15 text-emerald-600 text-[10px] px-1.5 py-0">
                                {ui("Solved")}
                              </Badge>
                            )}
                            <span className="font-semibold text-xs group-hover:text-primary transition-colors">
                              {th.title}
                            </span>
                          </div>
                          <span className="text-[10px] text-muted-foreground">
                            {th.createdDate ? new Date(th.createdDate.seconds * 1000).toLocaleDateString() : ui("Recent")}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-xs text-muted-foreground self-end sm:self-auto">
                          <span>{th.commentCount || 0} {t('replies') || 'replies'}</span>
                          <span>{th.likeCount || 0} {t('likes') || 'likes'}</span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground text-center py-8">
                  {t('noThreadsYet') || "You haven't started any community discussions yet."}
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
                <CreditCard className="w-4 h-4 text-primary" /> {t('paymentHistory') || 'Payment History & Receipts'}
              </CardTitle>
              <CardDescription className="text-xs">
                {play ? 'Mate+ · Google Play' : t('paymentHistoryDescription') || 'Transactions processed via PayPal and automated Mate+ plan renewals.'}
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              {paymentsLoading ? (
                <div className="py-8 flex justify-center"><Loader2 className="animate-spin h-6 w-6 text-primary" /></div>
              ) : userPayments.length > 0 ? (
                <div className="space-y-2.5">
                  {userPayments.map((p: any) => (
                    <div key={p.id} className="p-3.5 rounded-xl bg-card/60 border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-foreground">
                             {formatPaymentAmount(p)}
                          </span>
                          <Badge variant="outline" className="bg-emerald-500/15 text-emerald-600 text-[10px] uppercase">
                            {p.status || 'succeeded'}
                          </Badge>
                        </div>
                        <span className="font-mono text-[10px] text-muted-foreground">{t('transactionId') || 'Transaction ID'}: {p.id}</span>
                      </div>
                      <span className="text-[11px] text-muted-foreground font-mono">
                        {p.createdDate ? new Date(p.createdDate.seconds * 1000).toLocaleDateString() : ui("Just now")}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground text-center py-8">
                  {t('noPaymentRecords') || 'No payment records found on this account.'}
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
        <div className="w-full max-w-6xl mx-auto px-4 py-16 flex justify-center items-center min-h-[50vh]">
          <Loader2 className="animate-spin h-10 w-10 text-primary" />
        </div>
      }
    >
      <ProfilePageContent />
    </Suspense>
  );
}
