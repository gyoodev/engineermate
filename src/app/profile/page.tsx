
'use client'

import { useState, useEffect, Suspense } from "react";
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { User, Loader2, KeyRound, Star, ShieldCheck, Crown, MessageSquare, ExternalLink, ChevronsUpDown, Check, CheckCircle, BrainCircuit, Eye, Barcode, Activity, GitCommitHorizontal, Scaling } from "lucide-react";
import { useUser, useFirestore, useDoc, useAuth, useMemoFirebase, useCollection } from "@/firebase";
import { doc, collection, query, where, orderBy, updateDoc, Timestamp } from "firebase/firestore";
import { sendPasswordResetEmail } from "firebase/auth";
import { useToast } from "@/hooks/use-toast";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { useTranslation, useLanguage } from "@/hooks/use-translation";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { useUserRole } from "@/hooks/useUserRole";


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

const premiumFeaturesList = [
    { name: 'predictive-maintenance', icon: BrainCircuit },
    { name: 'part-recognizer', icon: Eye },
    { name: 'barcode-scanner', icon: Barcode },
    { name: 'vibration-analysis', icon: Activity },
    { name: 'shaft-alignment', icon: GitCommitHorizontal },
    { name: 'power-factor', icon: Scaling },
];


const getInitials = (name: string) => {
    if (!name) return "";
    const names = name.split(' ');
    const initials = names.map(n => n[0]).join('');
    return initials.toUpperCase();
}


function PaymentSuccessCard() {
    const { t } = useTranslation('subscription');
    const { userProfile } = useUserRole();

    const subscriptionEndDate = userProfile?.subscriptionEndDate 
        ? (userProfile.subscriptionEndDate as Timestamp).toDate() 
        : null;

    return (
        <Card className="bg-green-50 dark:bg-green-950/50 border-green-200 dark:border-green-800 mb-8">
            <CardHeader>
                <div className="flex items-center gap-2">
                    <CheckCircle className="h-8 w-8 text-green-500" />
                    <CardTitle className="text-2xl text-green-600 dark:text-green-400">{t('success.title')}</CardTitle>
                </div>
                <CardDescription className="text-green-700 dark:text-green-300">{t('success.description')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                 <div className="flex justify-between items-center text-sm">
                    <span className="text-muted-foreground">{t('manage.currentPlan')}</span>
                    <span className="font-semibold text-primary">{t('manage.planName')}</span>
                </div>
                 {subscriptionEndDate && (
                    <div className="flex justify-between items-center text-sm">
                        <span className="text-muted-foreground">{t('manage.accessExpires')}</span>
                        <span className="font-semibold">{subscriptionEndDate.toLocaleDateString()}</span>
                    </div>
                 )}
                 <div>
                    <h4 className="font-semibold mb-2">{t('success.featuresTitle')}</h4>
                    <ul className="grid grid-cols-2 gap-2 text-sm">
                        {premiumFeaturesList.map(feature => (
                            <li key={feature.name} className="flex items-center gap-2">
                                <feature.icon className="h-4 w-4 text-primary" />
                                <span>{t(`features.${feature.name}`)}</span>
                            </li>
                        ))}
                    </ul>
                 </div>
            </CardContent>
        </Card>
    );
}

function ProfilePageContent() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const auth = useAuth();
  const { toast } = useToast();
  const { t, isLoading: isTranslationsLoading } = useTranslation('profile');
  const { language, setLanguage } = useLanguage();
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const { isPremium, userProfile, isLoading: isRoleLoading } = useUserRole();
  const searchParams = useSearchParams();
  const checkoutSessionId = searchParams.get('session_id');


  const userThreadsQuery = useMemoFirebase(() => 
    (user && firestore) ? query(collection(firestore, 'community_threads'), where('authorId', '==', user.uid), orderBy('createdDate', 'desc')) : null
  , [user, firestore]);
  const { data: userThreads, isLoading: threadsLoading } = useCollection(userThreadsQuery);

  const handlePasswordReset = async () => {
    if (user?.email) {
      try {
        await sendPasswordResetEmail(auth, user.email);
        toast({
          title: t('passwordReset.successTitle'),
          description: t('passwordReset.successDescription'),
        });
      } catch (error: any) {
        toast({
          variant: "destructive",
          title: t('passwordReset.errorTitle'),
          description: error.message,
        });
      }
    }
  };
  
  if (isUserLoading || isRoleLoading || isTranslationsLoading) {
    return (
      <div className="container mx-auto px-4 py-8 flex justify-center items-center h-96">
        <Loader2 className="animate-spin h-10 w-10" />
      </div>
    );
  }

  if (!user || !userProfile) {
    return (
       <div className="container mx-auto px-4 py-8 text-center">
        <p className="mb-4">{t('notLoggedIn')}</p>
        <Link href="/login">
            <Button>{t('login')}</Button>
        </Link>
      </div>
    );
  }
  
  const RoleIcon = roleIconMap[userProfile.roleId] || Star;
  const roleColorClass = roleColorMap[userProfile.roleId] || '';

  return (
    <div className="container mx-auto px-4 py-8">
      <PageHeader>
        <PageHeaderTitle>{t('title')}</PageHeaderTitle>
        <PageHeaderDescription>{t('description')}</PageHeaderDescription>
      </PageHeader>
      
      {checkoutSessionId && <PaymentSuccessCard />}

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 space-y-8">
          <Card>
            <CardContent className="pt-6 flex flex-col items-center text-center">
              <Avatar className="h-24 w-24 mb-4">
                {user.photoURL && <AvatarImage src={user.photoURL} alt={userProfile.name} />}
                <AvatarFallback className="text-3xl">
                  {userProfile.name ? getInitials(userProfile.name) : <User className="h-12 w-12" />}
                </AvatarFallback>
              </Avatar>
              <h2 className={cn("text-2xl font-bold font-headline", roleColorClass)}>{userProfile.name}</h2>
              <p className="text-muted-foreground">{userProfile.email}</p>
              <Badge variant={userProfile.roleId === 'admin' ? 'destructive' : 'default'} className={cn("mt-2", userProfile.roleId === 'mate+' && 'bg-role-mateplus text-white hover:bg-role-mateplus/90', userProfile.roleId === 'moderator' && 'bg-primary text-primary-foreground hover:bg-primary/90')}>
                <RoleIcon className="w-3 h-3 mr-1" />
                {roleNameMap[userProfile.roleId] || 'User'}
              </Badge>
            </CardContent>
             <CardContent>
                <div className="text-sm space-y-2 text-left">
                    <p><strong>{t('workplace')}:</strong> {userProfile.workplace || 'N/A'}</p>
                    <p><strong>{t('jobType')}:</strong> {userProfile.jobType}</p>
                    <p><strong>{t('areaOfExpertise')}:</strong> {userProfile.area}</p>
                    {userProfile.yearsOfExperience !== undefined && <p><strong>{t('yearsOfExperience')}:</strong> {userProfile.yearsOfExperience}</p>}
                    <p><strong>{t('country')}:</strong> {userProfile.country}</p>
                </div>
            </CardContent>
          </Card>
           <Card>
            <CardHeader>
              <CardTitle>{t('subscription.title')}</CardTitle>
            </CardHeader>
            <CardContent>
                <p className="text-muted-foreground mb-4 text-sm">{t('subscription.currentPlan', { plan: isPremium ? roleNameMap['mate+'] : roleNameMap['user'] })}</p>
                {!isPremium && userProfile.roleId !== 'admin' && (
                    <Button className="w-full" asChild>
                      <Link href="/subscription">
                        <Crown className="mr-2"/>
                        {t('subscription.upgrade')}
                      </Link>
                    </Button>
                )}
                 {isPremium && userProfile.roleId !== 'admin' && (
                    <Button variant="outline" className="w-full" asChild>
                      <Link href="/subscription">{t('subscription.manage')}</Link>
                    </Button>
                )}
            </CardContent>
           </Card>
        </div>
        <div className="lg:col-span-2 space-y-8">
          <Card>
            <CardHeader>
              <CardTitle>{t('settings.title')}</CardTitle>
              <CardDescription>{t('settings.description')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
               <div className="space-y-2">
                 <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
                    <DialogTrigger asChild>
                       <Button variant="outline">{t('settings.editProfile')}</Button>
                    </DialogTrigger>
                    {userProfile && <EditProfileDialog userProfile={userProfile} onOpenChange={setIsEditDialogOpen} />}
                </Dialog>
                 <p className="text-sm text-muted-foreground">
                  {t('settings.editProfileDescription')}
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="language">{t('settings.language')}</Label>
                <Select value={language} onValueChange={setLanguage}>
                  <SelectTrigger className="w-[280px]">
                    <SelectValue placeholder="Select a language" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="en">English</SelectItem>
                    <SelectItem value="bg">Български (Bulgarian)</SelectItem>
                  </SelectContent>
                </Select>
                 <p className="text-sm text-muted-foreground">
                  {t('settings.languageDescription')}
                </p>
              </div>
            </CardContent>
          </Card>
           <Card>
            <CardHeader>
              <CardTitle className="flex items-center"><MessageSquare className="mr-2"/>{t('myPosts')}</CardTitle>
            </CardHeader>
            <CardContent>
                {threadsLoading ? (
                  <div className="flex items-center justify-center"><Loader2 className="animate-spin"/></div>
                ) : userThreads && userThreads.length > 0 ? (
                  <ScrollArea className="h-72">
                    <ul className="space-y-2">
                      {userThreads.map(thread => (
                        <li key={thread.id} className="flex items-center justify-between p-2 rounded-md hover:bg-muted">
                          <Link href={`/community/${thread.numericId}`} className="truncate">
                            <p className="font-medium truncate">{thread.title}</p>
                            <p className="text-xs text-muted-foreground">{thread.createdDate?.seconds ? new Date(thread.createdDate.seconds * 1000).toLocaleDateString() : ''}</p>
                          </Link>
                          <Button asChild variant="ghost" size="icon">
                            <Link href={`/community/${thread.numericId}`}><ExternalLink className="w-4 h-4" /></Link>
                          </Button>
                        </li>
                      ))}
                    </ul>
                  </ScrollArea>
                ) : (
                  <p className="text-muted-foreground text-center">{t('noPosts')}</p>
                )}
            </CardContent>
           </Card>
           <Card>
            <CardHeader>
                <CardTitle className="flex items-center"><KeyRound className="mr-2"/> {t('security.title')}</CardTitle>
                <CardDescription>{t('security.description')}</CardDescription>
            </CardHeader>
            <CardContent>
                 <Button variant="outline" onClick={handlePasswordReset}>{t('security.requestPasswordReset')}</Button>
                 <p className="text-sm text-muted-foreground mt-2">
                  {t('security.requestPasswordResetDescription')}
                </p>
            </CardContent>
           </Card>
        </div>
      </div>
    </div>
  );
}


export default function ProfilePage() {
    return (
        <Suspense fallback={
            <div className="container mx-auto px-4 py-8 flex justify-center items-center h-96">
                <Loader2 className="animate-spin h-10 w-10" />
            </div>
        }>
            <ProfilePageContent />
        </Suspense>
    );
}
