'use client'

import { useState, Suspense } from "react";
import dynamic from 'next/dynamic';
import { motion, AnimatePresence } from "framer-motion";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  User, Loader2, KeyRound, Star, ShieldCheck, Crown, 
  MessageSquare, ExternalLink, BrainCircuit, Copy, 
  CreditCard, Cog, ChevronRight, Settings, LogOut,
  Mail, MapPin, Briefcase, GraduationCap, Shield
} from "lucide-react";
import { useUser, useFirestore, useAuth, useMemoFirebase, useCollection } from "@/firebase";
import { collection, query, where, orderBy, Timestamp } from "firebase/firestore";
import { sendPasswordResetEmail, signOut } from "firebase/auth";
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

const roleConfig: Record<string, { icon: any, color: string, label: string }> = {
  user: { icon: Star, color: 'text-muted-foreground', label: 'User' },
  'mate+': { icon: Crown, color: 'text-role-mateplus', label: 'Mate+' },
  moderator: { icon: ShieldCheck, color: 'text-primary', label: 'Moderator' },
  admin: { icon: Shield, color: 'text-destructive', label: 'Admin' },
};

const getInitials = (name: string) => {
    if (!name) return "";
    const names = name.split(' ');
    const initials = names.map(n => n[0]).join('');
    return initials.toUpperCase().slice(0, 2);
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: { y: 0, opacity: 1 }
};

function ProfilePageContent() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const auth = useAuth();
  const { toast } = useToast();
  const { lang, setLanguage, isInitialLoading: isLangLoading } = useLanguage();
  const { t, isLoading: isTranslationsLoading } = useTranslation('profile');
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const { isPremium, userProfile, isLoading: isRoleLoading } = useUserRole();

  // ✅ Properly memoized using useMemoFirebase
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
      toast({ title: t('uidCopied.title') || "UID Copied" });
    }
  };

  const handlePasswordReset = async () => {
    if (user?.email && auth) {
      try {
        await sendPasswordResetEmail(auth, user.email);
        toast({
          title: t('passwordReset.successTitle') || "Email Sent",
          description: t('passwordReset.successDescription') || "Password reset link sent.",
        });
      } catch (error: any) {
        toast({ variant: "destructive", title: "Error", description: error.message });
      }
    }
  };

  const handleSignOut = async () => {
    if (auth) {
        await signOut(auth);
        window.location.href = '/';
    }
  };
  
  if (isUserLoading || isRoleLoading || isTranslationsLoading || isLangLoading) {
    return (
      <div className="container mx-auto px-4 py-8 flex justify-center items-center h-[60vh]">
        <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center gap-4"
        >
            <Loader2 className="animate-spin h-12 w-12 text-primary" />
            <p className="text-muted-foreground animate-pulse font-medium">Initializing profile...</p>
        </motion.div>
      </div>
    );
  }

  if (!user || !userProfile) {
    return (
       <div className="container mx-auto px-4 py-8 text-center flex flex-col items-center justify-center h-[60vh]">
        <div className="bg-muted/30 p-8 rounded-full mb-6">
            <User className="h-16 w-16 text-muted-foreground opacity-40" />
        </div>
        <h1 className="text-2xl font-bold mb-2">{t('notLoggedIn') || 'Access Restricted'}</h1>
        <p className="text-muted-foreground mb-6 max-w-sm">Please log in to your account to view and manage your engineering profile.</p>
        <Link href="/login">
            <Button size="lg" className="rounded-full px-8 shadow-xl hover:scale-105 transition-transform">
                {t('login') || 'Sign In Now'}
            </Button>
        </Link>
      </div>
    );
  }
  
  const role = roleConfig[userProfile.roleId] || roleConfig.user;
  const RoleIcon = role.icon;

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
  const activeSubscription = userSubscriptions?.find(s => s.status === 'active' && (s.endDate instanceof Timestamp ? s.endDate.toDate() > new Date() : new Date(s.endDate.seconds * 1000) > new Date()));
  const hasActiveSubscription = !!activeSubscription || isPremium;
  const progressValue = remainingDays !== null ? (Math.min(remainingDays, 30) / 30) * 100 : 0;

  return (
    <motion.div 
        className="container mx-auto pb-12 px-4 md:px-6"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
    >
      {/* Header Section */}
      <div className="relative mb-12">
        <div className={cn(
            "h-64 w-full rounded-3xl relative overflow-hidden shadow-2xl",
            isPremium ? "bg-gradient-to-br from-role-mateplus/30 via-background to-role-mateplus/10" : "bg-gradient-to-br from-muted/50 via-background to-muted/20"
        )}>
            {/* Background elements */}
            <div className="absolute inset-0 opacity-10 pointer-events-none">
                <BrainCircuit className="w-80 h-80 absolute -top-10 -left-10 rotate-12 text-primary" />
                <Crown className="w-64 h-64 absolute bottom-0 right-10 -rotate-12 text-role-mateplus" />
            </div>
            
            {/* Glass Overlays */}
            <div className="absolute inset-0 backdrop-blur-[2px]" />
            <div className="absolute bottom-0 left-0 w-full h-1/2 bg-gradient-to-t from-background to-transparent" />
        </div>

        {/* Profile Info Overlay */}
        <div className="absolute -bottom-8 left-8 right-8 flex flex-col md:flex-row items-end gap-6">
            <motion.div 
                whileHover={{ scale: 1.05 }}
                className="relative group shrink-0"
            >
                <div className={cn(
                    "absolute inset-0 rounded-full blur-xl opacity-40 group-hover:opacity-70 transition-opacity",
                    isPremium ? "bg-role-mateplus" : "bg-primary"
                )} />
                <Avatar className="h-32 w-32 md:h-40 md:h-40 border-8 border-background shadow-2xl relative z-10">
                    {user.photoURL && <AvatarImage src={user.photoURL} alt={userProfile.name} />}
                    <AvatarFallback className="text-5xl font-bold bg-muted text-muted-foreground">
                        {userProfile.name ? getInitials(userProfile.name) : <User className="h-20 w-20" />}
                    </AvatarFallback>
                </Avatar>
            </motion.div>

            <div className="flex-1 pb-4 text-center md:text-left">
                <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4 mb-2">
                    <h1 className="text-4xl md:text-5xl font-black tracking-tighter drop-shadow-sm">
                        {userProfile.name}
                    </h1>
                    <Badge variant="outline" className={cn(
                        "w-fit mx-auto md:mx-0 px-4 py-1 text-sm font-bold uppercase tracking-widest border-2",
                        role.color,
                        isPremium && "border-role-mateplus/30 bg-role-mateplus/10 shadow-lg shadow-role-mateplus/10"
                    )}>
                        <RoleIcon className="w-4 h-4 mr-2" />
                        {role.label}
                    </Badge>
                </div>
                <div className="flex flex-wrap justify-center md:justify-start gap-4 text-muted-foreground font-medium">
                    <span className="flex items-center gap-1.5"><Mail className="w-4 h-4" /> {user.email}</span>
                    <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4" /> {userProfile.country || 'No Location'}</span>
                </div>
            </div>

            <div className="pb-4 hidden md:flex gap-3">
                <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
                    <DialogTrigger asChild>
                        <Button className="rounded-full px-6 shadow-lg shadow-primary/20">
                            <Settings className="w-4 h-4 mr-2" />
                            {t('settings.editProfile') || 'Edit Profile'}
                        </Button>
                    </DialogTrigger>
                    {userProfile && <EditProfileDialog userProfile={userProfile} onOpenChange={setIsEditDialogOpen} />}
                </Dialog>
                <Button variant="outline" className="rounded-full border-destructive/20 text-destructive hover:bg-destructive/5" onClick={handleSignOut}>
                    <LogOut className="w-4 h-4" />
                </Button>
            </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 mt-16 md:mt-20">
        {/* Left Column: Details & Subscription */}
        <div className="lg:col-span-4 space-y-8">
            {/* Quick Details */}
            <motion.div variants={itemVariants}>
                <Card className="border-none bg-card/40 backdrop-blur-md shadow-xl">
                    <CardHeader>
                        <CardTitle className="text-sm uppercase tracking-widest text-muted-foreground font-bold">Profile Details</CardTitle>
                    </CardHeader>
                    <CardContent className="grid gap-6">
                        {[
                            { icon: Briefcase, label: 'Job Title', value: userProfile.jobType },
                            { icon: GraduationCap, label: 'Expertise', value: userProfile.area },
                            { icon: Shield, label: 'Workplace', value: userProfile.workplace },
                        ].map((item, idx) => (
                            <div key={idx} className="flex items-center gap-4 group">
                                <div className="p-2.5 rounded-xl bg-muted/50 text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                                    <item.icon className="w-5 h-5" />
                                </div>
                                <div className="flex-1">
                                    <p className="text-[10px] uppercase tracking-tighter text-muted-foreground font-bold">{item.label}</p>
                                    <p className="font-semibold text-sm">{item.value || 'Not Specified'}</p>
                                </div>
                            </div>
                        ))}
                    </CardContent>
                </Card>
            </motion.div>

            {/* Subscription Status */}
            <motion.div variants={itemVariants}>
                <Card className={cn(
                    "border-none relative overflow-hidden transition-all duration-500",
                    hasActiveSubscription ? "bg-gradient-to-br from-role-mateplus/20 to-card shadow-role-mateplus/10 shadow-2xl" : "bg-card shadow-xl"
                )}>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Crown className={cn("w-5 h-5", hasActiveSubscription ? "text-role-mateplus" : "text-muted-foreground")} />
                            {t('subscription.title') || 'Plan Status'}
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="space-y-4">
                            <div className="flex justify-between items-end">
                                <div className="space-y-1">
                                    <p className="text-xs text-muted-foreground font-bold uppercase">Current Tier</p>
                                    <h4 className={cn("text-2xl font-black tracking-tight", hasActiveSubscription ? "text-role-mateplus" : "text-muted-foreground")}>
                                        {hasActiveSubscription ? "Mate+" : "Standard"}
                                    </h4>
                                </div>
                                {isPremium && remainingDays !== null && (
                                    <div className="text-right">
                                        <p className="text-3xl font-black tracking-tighter">{remainingDays}</p>
                                        <p className="text-[10px] uppercase font-bold text-muted-foreground">Days Left</p>
                                    </div>
                                )}
                            </div>
                            
                            {isPremium && (
                                <div className="h-3 w-full bg-muted/50 rounded-full overflow-hidden border border-background/50">
                                    <motion.div 
                                        initial={{ width: 0 }}
                                        animate={{ width: `${progressValue}%` }}
                                        transition={{ duration: 1.5, ease: "circOut" }}
                                        className="h-full bg-gradient-to-r from-role-mateplus/80 to-role-mateplus shadow-[0_0_15px_rgba(234,179,8,0.4)]" 
                                    />
                                </div>
                            )}
                        </div>

                        <p className="text-xs text-muted-foreground leading-relaxed">
                            {isPremium 
                                ? "Full access to premium tools, AI calculators, and advanced engineering modules is active." 
                                : "Unlock advanced features, priority support, and remove advertisements with Mate+."}
                        </p>

                        {!isPremium && userProfile.roleId !== 'admin' && (
                            <Button className="w-full bg-role-mateplus hover:bg-role-mateplus/90 text-white rounded-xl py-6 shadow-lg shadow-role-mateplus/20 font-bold group" asChild>
                                <Link href="/subscription">
                                    Upgrade to Mate+
                                    <ChevronRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                </Link>
                            </Button>
                        )}
                    </CardContent>
                </Card>
            </motion.div>
        </div>

        {/* Right Column: Activity & History */}
        <div className="lg:col-span-8 space-y-8">
            <div className="grid md:grid-cols-2 gap-8">
                {/* Posts */}
                <motion.div variants={itemVariants}>
                    <Card className="border-none shadow-xl bg-card/60 backdrop-blur-sm h-full">
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-lg font-bold flex items-center gap-2">
                                <MessageSquare className="w-5 h-5 text-primary" />
                                {t('myPosts') || 'Community'}
                            </CardTitle>
                            {userThreads && <Badge variant="secondary" className="font-mono">{userThreads.length}</Badge>}
                        </CardHeader>
                        <CardContent>
                            {threadsLoading ? (
                                <div className="flex flex-col items-center justify-center py-20 gap-4">
                                    <Loader2 className="animate-spin text-primary" />
                                    <p className="text-xs text-muted-foreground">Fetching threads...</p>
                                </div>
                            ) : userThreads && userThreads.length > 0 ? (
                                <ScrollArea className="h-80 pr-4">
                                    <div className="space-y-4">
                                        {userThreads.map(thread => (
                                            <Link 
                                                href={`/community/${thread.numericId}`} 
                                                key={thread.id}
                                                className="block p-4 rounded-2xl border border-transparent bg-muted/20 hover:bg-muted/40 hover:border-primary/20 transition-all group"
                                            >
                                                <div className="flex justify-between items-start gap-4">
                                                    <h4 className="font-bold text-sm leading-tight group-hover:text-primary transition-colors line-clamp-2">{thread.title}</h4>
                                                    <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                                                </div>
                                                <div className="flex items-center gap-2 mt-3">
                                                    <Badge variant="outline" className="text-[9px] py-0 px-2 uppercase font-bold text-muted-foreground">Thread</Badge>
                                                    <p className="text-[10px] text-muted-foreground font-medium">
                                                        {thread.createdDate?.seconds ? new Date(thread.createdDate.seconds * 1000).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : ''}
                                                    </p>
                                                </div>
                                            </Link>
                                        ))}
                                    </div>
                                </ScrollArea>
                            ) : (
                                <div className="flex flex-col items-center justify-center py-20 text-center space-y-3 opacity-50">
                                    <MessageSquare className="h-10 w-10 text-muted-foreground" />
                                    <p className="text-sm font-medium">{t('noPosts') || 'No community activity yet'}</p>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </motion.div>

                {/* Payments */}
                <motion.div variants={itemVariants}>
                    <Card className="border-none shadow-xl bg-card/60 backdrop-blur-sm h-full">
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-lg font-bold flex items-center gap-2">
                                <CreditCard className="w-5 h-5 text-role-mateplus" />
                                {t('payments.title') || 'Ledger'}
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            {paymentsLoading ? (
                                <div className="flex flex-col items-center justify-center py-20 gap-4">
                                    <Loader2 className="animate-spin text-role-mateplus" />
                                    <p className="text-xs text-muted-foreground">Loading history...</p>
                                </div>
                            ) : userPayments && userPayments.length > 0 ? (
                                <ScrollArea className="h-80 pr-4">
                                    <div className="space-y-4">
                                        {userPayments.map(payment => (
                                            <div key={payment.id} className="flex items-center justify-between p-4 rounded-2xl bg-muted/20 border border-transparent hover:border-role-mateplus/20 transition-all">
                                                <div className="space-y-1">
                                                    <p className="text-lg font-black tracking-tight leading-none">
                                                        {payment.amount ? (payment.amount / 100).toFixed(2) : '0.00'} <span className="text-[10px] text-muted-foreground">{(payment.currency || 'EUR').toUpperCase()}</span>
                                                    </p>
                                                    <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">
                                                        {payment.createdDate ? new Date(payment.createdDate.seconds * 1000).toLocaleDateString() : ''}
                                                    </p>
                                                </div>
                                                <Badge className={cn(
                                                    "text-[9px] uppercase font-black px-3 rounded-full",
                                                    payment.status === 'succeeded' ? "bg-green-500/10 text-green-500" : "bg-muted text-muted-foreground"
                                                )}>
                                                    {payment.status || 'pending'}
                                                </Badge>
                                            </div>
                                        ))}
                                    </div>
                                </ScrollArea>
                            ) : (
                                <div className="flex flex-col items-center justify-center py-20 text-center space-y-3 opacity-50">
                                    <CreditCard className="h-10 w-10 text-muted-foreground" />
                                    <p className="text-sm font-medium">{t('payments.noPayments') || 'No transactions found'}</p>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </motion.div>
            </div>

            {/* Account Settings Center */}
            <motion.div variants={itemVariants}>
                <Card className="border-none shadow-2xl bg-gradient-to-br from-card/80 to-card/40 backdrop-blur-xl overflow-hidden group">
                    <CardHeader className="relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity">
                            <Settings className="w-32 h-32 rotate-12" />
                        </div>
                        <CardTitle className="text-2xl font-black tracking-tighter">Command Center</CardTitle>
                        <CardDescription>Manage your security, language, and system preferences.</CardDescription>
                    </CardHeader>
                    <CardContent className="grid md:grid-cols-2 gap-12 pt-4">
                        <div className="space-y-8">
                            <div className="space-y-4">
                                <h4 className="text-xs font-black uppercase tracking-[0.2em] text-primary/70 flex items-center gap-2">
                                    <Cog className="w-3 h-3" /> System Preferences
                                </h4>
                                <div className="space-y-6">
                                    <div className="space-y-3">
                                        <Label htmlFor="language-select" className="text-sm font-bold">{t('settings.language') || 'Interface Language'}</Label>
                                        <Select value={lang} onValueChange={setLanguage}>
                                            <SelectTrigger id="language-select" className="w-full h-12 bg-muted/40 border-none rounded-xl focus:ring-2 focus:ring-primary/20">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="en">English (US)</SelectItem>
                                                <SelectItem value="bg">Български (BG)</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="flex items-center gap-1 mt-4 p-4 rounded-2xl bg-muted/20 border border-dashed border-muted">
                                        <div className="flex-1">
                                            <p className="text-[10px] text-muted-foreground font-mono uppercase font-bold tracking-widest">Account UID</p>
                                            <p className="font-mono text-xs opacity-60 truncate">{user.uid}</p>
                                        </div>
                                        <Button variant="ghost" size="icon" onClick={handleCopyUid} className="hover:bg-primary/10 hover:text-primary">
                                            <Copy className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-8">
                            <div className="space-y-4">
                                <h4 className="text-xs font-black uppercase tracking-[0.2em] text-destructive/70 flex items-center gap-2">
                                    <KeyRound className="w-3 h-3" /> Security & Identity
                                </h4>
                                <div className="space-y-4">
                                    <Button 
                                        variant="outline" 
                                        className="w-full h-14 justify-start rounded-2xl border-destructive/10 hover:bg-destructive/5 hover:text-destructive hover:border-destructive/30 transition-all font-bold" 
                                        onClick={handlePasswordReset}
                                    >
                                        <KeyRound className="mr-3 h-5 w-5 opacity-60"/>
                                        Change Access Credentials
                                    </Button>
                                    <Button 
                                        variant="ghost" 
                                        className="w-full h-14 justify-start rounded-2xl text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-all font-bold md:hidden" 
                                        onClick={handleSignOut}
                                    >
                                        <LogOut className="mr-3 h-5 w-5 opacity-60"/>
                                        Terminate Session
                                    </Button>
                                    <p className="text-[10px] text-muted-foreground px-4 leading-relaxed font-medium">
                                        Your session is secured with end-to-end encryption. Changing credentials will invalidate all active sessions across other devices.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </motion.div>
        </div>
      </div>
    </motion.div>
  );
}

export default function ProfilePage() {
    return (
        <Suspense fallback={
            <div className="container mx-auto px-4 py-8 flex justify-center items-center h-[80vh]">
                <div className="flex flex-col items-center gap-6">
                    <div className="relative">
                        <div className="absolute inset-0 bg-primary blur-3xl opacity-20 animate-pulse" />
                        <Loader2 className="animate-spin h-16 w-16 text-primary relative z-10" />
                    </div>
                    <div className="space-y-2 text-center">
                        <h2 className="text-xl font-bold tracking-tighter">Synchronizing Engineermate</h2>
                        <p className="text-xs text-muted-foreground font-mono animate-pulse uppercase tracking-widest">Encrypting profile data...</p>
                    </div>
                </div>
            </div>
        }>
            <ProfilePageContent />
        </Suspense>
    )
}