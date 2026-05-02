'use client'

import { useState, Suspense } from "react";
import dynamic from 'next/dynamic';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { User, Loader2, KeyRound, Star, ShieldCheck, Crown, MessageSquare, ExternalLink, BrainCircuit, Copy, CreditCard, Cog } from "lucide-react";
import { useUser, useFirestore, useAuth, useMemoFirebase, useCollection } from "@/firebase";
import { collection, query, where, orderBy, Timestamp } from "firebase/firestore";
import { sendPasswordResetEmail } from "firebase/auth";
import { useToast } from "@/hooks/use-toast";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { useTranslation, useLanguage } from "@/hooks/use-translation";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { useUserRole } from "@/hooks/useUserRole";
import { Separator } from "@/components/ui/separator";


const EditProfileDialog = dynamic(() => import('@/components/profile/edit-profile-dialog').then(mod => mod.EditProfileDialog), {
    loading: () => <Loader2 className="animate-spin" />,
});


const roleIconMap: { [key: string]: React.ElementType } = {
  user: Star,
  'mate+': Crown,
  moderator: ShieldCheck,
  admin: ShieldCheck,
};

const roleNameMap: { [key: string]: string } = {
  user: 'User',
  'mate+': 'Mate+',
  moderator: 'Moderator',
  admin: 'Admin',
};

const roleColorMap: { [key: string]: string } = {
  'mate+': 'text-role-mateplus',
  moderator: 'text-primary',
  admin: 'text-destructive',
};

const getInitials = (name: string) => {
    if (!name) return "";
    const names = name.split(' ');
    const initials = names.map(n => n[0]).join('');
    return initials.toUpperCase();
}

function ProfilePageContent() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const auth = useAuth();
  const { toast } = useToast();
  const { lang, setLanguage, isInitialLoading: isLangLoading } = useLanguage();
  const { t, isLoading: isTranslationsLoading } = useTranslation('profile');
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const { isPremium, userProfile, isLoading: isRoleLoading } = useUserRole();

  // ✅ Correctly memoized using useMemoFirebase to satisfy hook requirements
  const userThreadsQuery = useMemoFirebase(() => 
    (user && firestore) ? query(collection(firestore, 'community_threads'), where('authorId', '==', user.uid), orderBy('createdDate', 'desc')) : null
  , [user?.uid, firestore]);
  const { data: userThreads, isLoading: threadsLoading } = useCollection(userThreadsQuery);

  const userPaymentsQuery = useMemoFirebase(() => 
    (user && firestore) ? query(collection(firestore, 'payments'), where('userId', '==', user.uid), orderBy('createdDate', 'desc')) : null
  , [user?.uid, firestore]);
  const { data: userPayments, isLoading: paymentsLoading } = useCollection(userPaymentsQuery);

  const userSubscriptionsQuery = useMemoFirebase(() => 
    (user && firestore) ? query(collection(firestore, 'subscriptions'), where('userId', '==', user.uid), orderBy('endDate', 'desc')) : null
  , [user?.uid, firestore]);
  const { data: userSubscriptions, isLoading: subscriptionsLoading } = useCollection(userSubscriptionsQuery);

  const handleCopyUid = () => {
    if (user?.uid) {
      navigator.clipboard.writeText(user.uid);
      toast({
        title: t('uidCopied.title') || "UID Copied",
        description: t('uidCopied.description') || "Your unique identifier has been copied to the clipboard.",
      });
    }
  };

  const handlePasswordReset = async () => {
    if (user?.email && auth) {
      try {
        await sendPasswordResetEmail(auth, user.email);
        toast({
          title: t('passwordReset.successTitle') || "Email Sent",
          description: t('passwordReset.successDescription') || "A password reset link has been sent to your email address.",
        });
      } catch (error: any) {
        toast({
          variant: "destructive",
          title: t('passwordReset.errorTitle') || "Error",
          description: error.message,
        });
      }
    }
  };
  
  // ✅ HARD GUARD — prevents crashes during initialization
  if (isUserLoading || isRoleLoading || isTranslationsLoading || isLangLoading) {
    return (
      <div className="container mx-auto px-4 py-8 flex justify-center items-center h-[60vh]">
        <Loader2 className="animate-spin h-10 w-10 text-primary" />
      </div>
    );
  }

  if (!user || !userProfile) {
    return (
       <div className="container mx-auto px-4 py-8 text-center flex flex-col items-center justify-center h-[60vh]">
        <User className="h-16 w-16 text-muted-foreground mb-4 opacity-20" />
        <p className="mb-4 text-xl font-medium">{t('notLoggedIn') || 'You are not logged in.'}</p>
        <Link href="/login">
            <Button size="lg">{t('login') || 'Log In'}</Button>
        </Link>
      </div>
    );
  }
  
  const RoleIcon = roleIconMap[userProfile.roleId] || Star;
  const roleColorClass = roleColorMap[userProfile.roleId] || '';

  const getRemainingDays = () => {
    if (!userProfile?.subscriptionEndDate) return null;
    const end = userProfile.subscriptionEndDate instanceof Timestamp 
        ? userProfile.subscriptionEndDate.toDate() 
        : new Date(userProfile.subscriptionEndDate.seconds * 1000);
    const now = new Date();
    const diffTime = end.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 0;
  };

  const remainingDays = getRemainingDays();
  
  // Check if there's an active subscription in the subscriptions collection
  const activeSubscription = userSubscriptions?.find(s => s.status === 'active' && (s.endDate instanceof Timestamp ? s.endDate.toDate() > new Date() : new Date(s.endDate.seconds * 1000) > new Date()));
  const hasActiveSubscription = !!activeSubscription || isPremium;

  const totalDays = 30; // Assuming monthly plan
  const progressValue = remainingDays !== null ? (remainingDays / totalDays) * 100 : 0;

  return (
    <div className="container mx-auto pb-8">
      {/* Premium Header Banner */}
      <div className={cn(
        "h-48 w-full rounded-b-3xl relative overflow-hidden mb-[-4rem]",
        isPremium ? "bg-gradient-to-r from-role-mateplus/20 via-role-mateplus/40 to-role-mateplus/20" : "bg-muted"
      )}>
        <div className="absolute inset-0 opacity-10 pointer-events-none">
            <BrainCircuit className="w-64 h-64 absolute -top-10 -left-10 rotate-12" />
            <Crown className="w-48 h-48 absolute top-10 right-10 -rotate-12" />
        </div>
      </div>

      <div className="px-4">
        <div className="grid lg:grid-cols-3 gap-8 items-start">
          {/* Sidebar Info */}
          <div className="space-y-6 lg:col-span-1">
            <Card className="overflow-hidden border-none shadow-xl bg-card/50 backdrop-blur-sm">
              <CardContent className="pt-8 flex flex-col items-center text-center">
                <div className="relative mb-4 group">
                    <div className={cn(
                        "absolute inset-0 rounded-full blur-md opacity-50 group-hover:opacity-80 transition-opacity",
                        isPremium ? "bg-role-mateplus" : "bg-primary"
                    )} />
                    <Avatar className="h-28 w-28 border-4 border-background relative">
                        {user.photoURL && <AvatarImage src={user.photoURL} alt={userProfile.name} />}
                        <AvatarFallback className="text-4xl bg-muted">
                        {userProfile.name ? getInitials(userProfile.name) : <User className="h-14 w-14" />}
                        </AvatarFallback>
                    </Avatar>
                </div>
                
                <h2 className={cn("text-3xl font-bold font-headline tracking-tight", roleColorClass)}>
                    {userProfile.name}
                </h2>
                <p className="text-muted-foreground font-medium">{userProfile.email}</p>
                
                <div className="flex items-center gap-1 mt-2 mb-4 bg-muted/50 px-3 py-1 rounded-full border">
                    <p className="text-[10px] text-muted-foreground font-mono">UID: {user.uid.slice(0, 12)}...</p>
                    <Button variant="ghost" size="icon" className="h-5 w-5 hover:bg-transparent" onClick={handleCopyUid}>
                      <Copy className="h-3 w-3" />
                    </Button>
                </div>

                <Badge variant={userProfile.roleId === 'admin' ? 'destructive' : 'default'} className={cn(
                    "px-4 py-1 text-sm shadow-sm",
                    userProfile.roleId === 'mate+' && 'bg-role-mateplus text-white hover:bg-role-mateplus/90',
                    userProfile.roleId === 'moderator' && 'bg-primary text-primary-foreground hover:bg-primary/90'
                )}>
                  <RoleIcon className="w-4 h-4 mr-1.5" />
                  {roleNameMap[userProfile.roleId] || 'User'}
                </Badge>
              </CardContent>

              <Separator className="mt-6 mx-6 w-auto opacity-50" />

              <CardContent className="pt-6">
                <div className="grid grid-cols-2 gap-4 text-xs">
                    <div className="space-y-1">
                        <p className="text-muted-foreground uppercase tracking-wider font-bold">{t('workplace') || 'Workplace'}</p>
                        <p className="font-medium text-sm">{userProfile.workplace || 'N/A'}</p>
                    </div>
                    <div className="space-y-1">
                        <p className="text-muted-foreground uppercase tracking-wider font-bold">{t('jobType') || 'Job Type'}</p>
                        <p className="font-medium text-sm">{userProfile.jobType || 'N/A'}</p>
                    </div>
                    <div className="space-y-1">
                        <p className="text-muted-foreground uppercase tracking-wider font-bold">{t('areaOfExpertise') || 'Expertise'}</p>
                        <p className="font-medium text-sm">{userProfile.area || 'N/A'}</p>
                    </div>
                    <div className="space-y-1">
                        <p className="text-muted-foreground uppercase tracking-wider font-bold">{t('country') || 'Country'}</p>
                        <p className="font-medium text-sm">{userProfile.country || 'N/A'}</p>
                    </div>
                </div>
              </CardContent>
            </Card>

            {/* Subscription Card */}
            <Card className={cn(
                "border-none shadow-xl relative overflow-hidden",
                hasActiveSubscription ? "bg-gradient-to-br from-role-mateplus/10 to-card" : "bg-card"
            )}>
                {hasActiveSubscription && <div className="absolute top-0 right-0 p-4 opacity-10"><Crown className="w-16 h-16" /></div>}
                <CardHeader>
                    <CardTitle className="text-xl flex items-center gap-2">
                        <Crown className={cn("h-5 w-5", hasActiveSubscription ? "text-role-mateplus" : "text-muted-foreground")} />
                        {t('subscription.title') || 'Subscription'}
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <div className="flex justify-between items-end">
                            <Badge variant={hasActiveSubscription ? "default" : "secondary"} className={cn(
                                "px-3",
                                hasActiveSubscription && "bg-role-mateplus text-white hover:bg-role-mateplus/90"
                            )}>
                                {hasActiveSubscription ? (roleNameMap['mate+'] || 'Mate+') : (roleNameMap['user'] || 'User')}
                            </Badge>
                            {isPremium && remainingDays !== null && (
                                <span className="text-sm font-medium">
                                    {remainingDays} {remainingDays === 1 ? (t('subscription.day') || 'day') : (t('subscription.days') || 'days')} {t('subscription.remaining') || 'remaining'}
                                </span>
                            )}
                        </div>
                        {isPremium && remainingDays !== null && (
                            <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                                <div 
                                    className="h-full bg-role-mateplus transition-all duration-1000 ease-out" 
                                    style={{ width: `${progressValue}%` }}
                                />
                            </div>
                        )}
                    </div>
                    
                    <p className="text-muted-foreground text-sm leading-relaxed">
                        {isPremium 
                            ? "Your Mate+ subscription is active. You have full access to all premium tools and features." 
                            : "Upgrade to Mate+ to unlock advanced engineering tools, AI analysis, and an ad-free experience."}
                    </p>

                    {!isPremium && userProfile.roleId !== 'admin' && (
                        <Button className="w-full bg-role-mateplus hover:bg-role-mateplus/90 text-white shadow-lg shadow-role-mateplus/20" asChild>
                            <Link href="/subscription">
                                <Crown className="mr-2 h-4 w-4"/>
                                {t('subscription.upgrade') || 'Upgrade to Mate+'}
                            </Link>
                        </Button>
                    )}
                    {isPremium && userProfile.roleId !== 'admin' && (
                        <Button variant="outline" className="w-full border-role-mateplus/30 hover:bg-role-mateplus/5" asChild>
                            <Link href="/subscription">{t('subscription.manage') || 'Manage Subscription'}</Link>
                        </Button>
                    )}
                </CardContent>
            </Card>
          </div>

          {/* Main Content Area */}
          <div className="lg:col-span-2 space-y-6">
            {/* Posts & Payments Row */}
            <div className="grid md:grid-cols-2 gap-6">
                {/* My Posts */}
                <Card className="border-none shadow-lg">
                    <CardHeader className="pb-3">
                        <CardTitle className="text-lg flex items-center">
                            <MessageSquare className="mr-2 h-5 w-5 text-primary"/>
                            {t('myPosts') || 'My Posts'}
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {threadsLoading ? (
                            <div className="flex items-center justify-center py-8"><Loader2 className="animate-spin text-primary"/></div>
                        ) : userThreads && userThreads.length > 0 ? (
                            <ScrollArea className="h-[15.5rem] pr-4">
                                <div className="space-y-3">
                                    {userThreads.map(thread => (
                                        <Link 
                                            href={`/community/${thread.numericId}`} 
                                            key={thread.id}
                                            className="flex flex-col p-3 rounded-xl border bg-muted/30 hover:bg-muted/60 transition-colors group"
                                        >
                                            <div className="flex justify-between items-start gap-2">
                                                <p className="font-semibold text-sm line-clamp-1 group-hover:text-primary transition-colors">{thread.title}</p>
                                                <ExternalLink className="h-3 w-3 shrink-0 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                                            </div>
                                            <p className="text-[10px] text-muted-foreground mt-1">
                                                {thread.createdDate?.seconds ? new Date(thread.createdDate.seconds * 1000).toLocaleDateString() : ''}
                                            </p>
                                        </Link>
                                    ))}
                                </div>
                            </ScrollArea>
                        ) : (
                            <div className="text-center py-12 space-y-2">
                                <MessageSquare className="h-8 w-8 text-muted-foreground/30 mx-auto" />
                                <p className="text-sm text-muted-foreground">{t('noPosts') || 'No posts yet.'}</p>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Payment History */}
                <Card className="border-none shadow-lg">
                    <CardHeader className="pb-3">
                        <CardTitle className="text-lg flex items-center">
                            <CreditCard className="mr-2 h-5 w-5 text-role-mateplus"/>
                            {t('payments.title') || 'Payment History'}
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {paymentsLoading ? (
                            <div className="flex items-center justify-center py-8"><Loader2 className="animate-spin text-role-mateplus"/></div>
                        ) : userPayments && userPayments.length > 0 ? (
                            <ScrollArea className="h-[15.5rem] pr-4">
                                <div className="space-y-3">
                                    {userPayments.map(payment => (
                                        <div key={payment.id} className="flex items-center justify-between p-3 rounded-xl border bg-muted/30">
                                            <div className="space-y-0.5">
                                                <p className="text-sm font-bold">
                                                    {payment.amount ? (payment.amount / 100).toFixed(2) : '0.00'} {(payment.currency || 'EUR').toUpperCase()}
                                                </p>
                                                <p className="text-[10px] text-muted-foreground">
                                                    {payment.createdDate ? new Date(payment.createdDate.seconds * 1000).toLocaleDateString() : ''}
                                                </p>
                                            </div>
                                            <Badge variant={payment.status === 'succeeded' ? 'default' : 'secondary'} className="text-[9px] uppercase font-bold tracking-tight">
                                                {payment.status || 'unknown'}
                                            </Badge>
                                        </div>
                                    ))}
                                </div>
                            </ScrollArea>
                        ) : (
                            <div className="text-center py-12 space-y-2">
                                <CreditCard className="h-8 w-8 text-muted-foreground/30 mx-auto" />
                                <p className="text-sm text-muted-foreground">{t('payments.noPayments') || 'No payments found.'}</p>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Settings & Security */}
            <Card className="border-none shadow-lg">
                <CardHeader>
                    <CardTitle className="text-lg flex items-center">
                        <Cog className="mr-2 h-5 w-5 text-muted-foreground"/>
                        {t('settings.title') || 'Settings'}
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="grid md:grid-cols-2 gap-8">
                        {/* Profile Settings */}
                        <div className="space-y-4">
                            <h4 className="text-sm font-bold uppercase tracking-widest text-muted-foreground/70">{t('settings.editProfile') || 'Edit Profile'}</h4>
                            <div className="space-y-3">
                                <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
                                    <DialogTrigger asChild>
                                        <Button variant="outline" className="w-full justify-start">
                                            <User className="mr-2 h-4 w-4" />
                                            {t('settings.editProfile') || 'Edit Profile Details'}
                                        </Button>
                                    </DialogTrigger>
                                    {userProfile && <EditProfileDialog userProfile={userProfile} onOpenChange={setIsEditDialogOpen} />}
                                </Dialog>
                                <p className="text-xs text-muted-foreground px-1 leading-relaxed">
                                    {t('settings.editProfileDescription') || 'Update your personal information, workplace, and expertise.'}
                                </p>
                            </div>

                            <Separator className="my-4 opacity-50" />

                            <div className="space-y-3">
                                <Label htmlFor="language-select" className="text-xs font-bold uppercase tracking-widest text-muted-foreground/70">{t('settings.language') || 'Language'}</Label>
                                <Select value={lang} onValueChange={setLanguage}>
                                    <SelectTrigger id="language-select" className="w-full bg-muted/30 border-none">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="en">English</SelectItem>
                                        <SelectItem value="bg">Български</SelectItem>
                                    </SelectContent>
                                </Select>
                                <p className="text-xs text-muted-foreground px-1">
                                    {t('settings.languageDescription') || 'Choose your preferred language for the interface.'}
                                </p>
                            </div>
                        </div>

                        {/* Security Settings */}
                        <div className="space-y-4">
                            <h4 className="text-sm font-bold uppercase tracking-widest text-muted-foreground/70">{t('security.title') || 'Security'}</h4>
                            <div className="space-y-3">
                                <Button variant="outline" className="w-full justify-start border-destructive/20 hover:bg-destructive/5 hover:text-destructive transition-colors" onClick={handlePasswordReset}>
                                    <KeyRound className="mr-2 h-4 w-4"/>
                                    {t('security.requestPasswordReset') || 'Change Password'}
                                </Button>
                                <p className="text-xs text-muted-foreground px-1 leading-relaxed">
                                    {t('security.requestPasswordResetDescription') || 'Send a password reset link to your email address.'}
                                </p>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ProfilePage() {
    return (
        <Suspense fallback={
            <div className="container mx-auto px-4 py-8 flex justify-center items-center h-96">
                <Loader2 className="animate-spin h-10 w-10 text-primary" />
            </div>
        }>
            <ProfilePageContent />
        </Suspense>
    )
}