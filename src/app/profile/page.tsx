
'use client'

import { useState, useEffect } from "react";
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { User, Loader2, KeyRound, Star, ShieldCheck, Crown, MessageSquare, ExternalLink, ChevronsUpDown, Check } from "lucide-react";
import { useUser, useFirestore, useDoc, useAuth, useMemoFirebase, useCollection } from "@/firebase";
import { doc, collection, query, where, orderBy, updateDoc } from "firebase/firestore";
import { sendPasswordResetEmail } from "firebase/auth";
import { useToast } from "@/hooks/use-toast";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { useTranslation, useLanguage } from "@/hooks/use-translation";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';

// Copied from register page - should be in a shared file
const jobTypes = [
  'Electrical Engineer', 'Maintenance Engineer', 'Automation Engineer', 'Control Systems Engineer', 'Project Engineer', 'Field Service Engineer', 'Maintenance Technician', 'Other'
];
const areasOfExpertise = [
  'Automation', 'Power Systems', 'Control Systems', 'PLC Programming', 'Robotics', 'Maintenance & Repair', 'Industrial Machinery', 'Other'
];
const countries = [
    { label: "Afghanistan", value: "Afghanistan" }, { label: "Albania", value: "Albania" }, { label: "Algeria", value: "Algeria" },
    { label: "Andorra", value: "Andorra" }, { label: "Angola", value: "Angola" }, { label: "Antigua and Barbuda", value: "Antigua and Barbuda" },
    { label: "Argentina", value: "Argentina" }, { label: "Armenia", value: "Armenia" }, { label: "Australia", value: "Australia" },
    { label: "Austria", value: "Austria" }, { label: "Azerbaijan", value: "Azerbaijan" }, { label: "Bahamas", value: "Bahamas" },
    { label: "Bahrain", value: "Bahrain" }, { label: "Bangladesh", value: "Bangladesh" }, { label: "Barbados", value: "Barbados" },
    { label: "Belarus", value: "Belarus" }, { label: "Belgium", value: "Belgium" }, { label: "Belize", value: "Belize" },
    { label: "Benin", value: "Benin" }, { label: "Bhutan", value: "Bhutan" }, { label: "Bolivia", value: "Bolivia" },
    { label: "Bosnia and Herzegovina", value: "Bosnia and Herzegovina" }, { label: "Botswana", value: "Botswana" }, { label: "Brazil", value: "Brazil" },
    { label: "Brunei", value: "Brunei" }, { label: "Bulgaria", value: "Bulgaria" }, { label: "Burkina Faso", value: "Burkina Faso" },
    { label: "Burundi", value: "Burundi" }, { label: "Cabo Verde", value: "Cabo Verde" }, { label: "Cambodia", value: "Cambodia" },
    { label: "Cameroon", value: "Cameroon" }, { label: "Canada", value: "Canada" }, { label: "Central African Republic", value: "Central African Republic" },
    { label: "Chad", value: "Chad" }, { label: "Chile", value: "Chile" }, { label: "China", value: "China" },
    { label: "Colombia", value: "Colombia" }, { label: "Comoros", value: "Comoros" }, { label: "Congo, Democratic Republic of the", value: "Congo, Democratic Republic of the" },
    { label: "Congo, Republic of the", value: "Congo, Republic of the" }, { label: "Costa Rica", value: "Costa Rica" }, { label: "Cote d'Ivoire", value: "Cote d'Ivoire" },
    { label: "Croatia", value: "Croatia" }, { label: "Cuba", value: "Cuba" }, { label: "Cyprus", value: "Cyprus" },
    { label: "Czech Republic", value: "Czech Republic" }, { label: "Denmark", value: "Denmark" }, { label: "Djibouti", value: "Djibouti" },
    { label: "Dominica", value: "Dominica" }, { label: "Dominican Republic", value: "Dominican Republic" }, { label: "Ecuador", value: "Ecuador" },
    { label: "Egypt", value: "Egypt" }, { label: "El Salvador", value: "El Salvador" }, { label: "Equatorial Guinea", value: "Equatorial Guinea" },
    { label: "Eritrea", value: "Eritrea" }, { label: "Estonia", value: "Estonia" }, { label: "Eswatini", value: "Eswatini" },
    { label: "Ethiopia", value: "Ethiopia" }, { label: "Fiji", value: "Fiji" }, { label: "Finland", value: "Finland" },
    { label: "France", value: "France" }, { label: "Gabon", value: "Gabon" }, { label: "Gambia", value: "Gambia" },
    { label: "Georgia", value: "Georgia" }, { label: "Germany", value: "Germany" }, { label: "Ghana", value: "Ghana" },
    { label: "Greece", value: "Greece" }, { label: "Grenada", value: "Grenada" }, { label: "Guatemala", value: "Guatemala" },
    { label: "Guinea", value: "Guinea" }, { label: "Guinea-Bissau", value: "Guinea-Bissau" }, { label: "Guyana", value: "Guyana" },
    { label: "Haiti", value: "Haiti" }, { label: "Honduras", value: "Honduras" }, { label: "Hungary", value: "Hungary" },
    { label: "Iceland", value: "Iceland" }, { label: "India", value: "India" }, { label: "Indonesia", value: "Indonesia" },
    { label: "Iran", value: "Iran" }, { label: "Iraq", value: "Iraq" }, { label: "Ireland", value: "Ireland" },
    { label: "Israel", value: "Israel" }, { label: "Italy", value: "Italy" }, { label: "Jamaica", value: "Jamaica" },
    { label: "Japan", value: "Japan" }, { label: "Jordan", value: "Jordan" }, { label: "Kazakhstan", value: "Kazakhstan" },
    { label: "Kenya", value: "Kenya" }, { label: "Kiribati", value: "Kiribati" }, { label: "Kosovo", value: "Kosovo" },
    { label: "Kuwait", value: "Kuwait" }, { label: "Kyrgyzstan", value: "Kyrgyzstan" }, { label: "Laos", value: "Laos" },
    { label: "Latvia", value: "Latvia" }, { label: "Lebanon", value: "Lebanon" }, { label: "Lesotho", value: "Lesotho" },
    { label: "Liberia", value: "Liberia" }, { label: "Libya", value: "Libya" }, { label: "Liechtenstein", value: "Liechtenstein" },
    { label: "Lithuania", value: "Lithuania" }, { label: "Luxembourg", value: "Luxembourg" }, { label: "Madagascar", value: "Madagascar" },
    { label: "Malawi", value: "Malawi" }, { label: "Malaysia", value: "Malaysia" }, { label: "Maldives", value: "Maldives" },
    { label: "Mali", value: "Mali" }, { label: "Malta", value: "Malta" }, { label: "Marshall Islands", value: "Marshall Islands" },
    { label: "Mauritania", value: "Mauritania" }, { label: "Mauritius", value: "Mauritius" }, { label: "Mexico", value: "Mexico" },
    { label: "Micronesia", value: "Micronesia" }, { label: "Moldova", value: "Moldova" }, { label: "Monaco", value: "Monaco" },
    { label: "Mongolia", value: "Mongolia" }, { label: "Montenegro", value: "Montenegro" }, { label: "Morocco", value: "Morocco" },
    { label: "Mozambique", value: "Mozambique" }, { label: "Myanmar (Burma)", value: "Myanmar (Burma)" }, { label: "Namibia", value: "Namibia" },
    { label: "Nauru", value: "Nauru" }, { label: "Nepal", value: "Nepal" }, { label: "Netherlands", value: "Netherlands" },
    { label: "New Zealand", value: "New Zealand"}, { label: "Nicaragua", value: "Nicaragua" }, { label: "Niger", value: "Niger" },
    { label: "Nigeria", value: "Nigeria" }, { label: "North Korea", value: "North Korea" }, { label: "North Macedonia", value: "North Macedonia" },
    { label: "Norway", value: "Norway" }, { label: "Oman", value: "Oman" }, { label: "Pakistan", value: "Pakistan" },
    { label: "Palau", value: "Palau" }, { label: "Palestine State", value: "Palestine State" }, { label: "Panama", value: "Panama" },
    { label: "Papua New Guinea", value: "Papua New Guinea" }, { label: "Paraguay", value: "Paraguay" }, { label: "Peru", value: "Peru" },
    { label: "Philippines", value: "Philippines" }, { label: "Poland", value: "Poland" }, { label: "Portugal", value: "Portugal" },
    { label: "Qatar", value: "Qatar" }, { label: "Romania", value: "Romania" }, { label: "Russia", value: "Russia" },
    { label: "Rwanda", value: "Rwanda" }, { label: "Saint Kitts and Nevis", value: "Saint Kitts and Nevis" }, { label: "Saint Lucia", value: "Saint Lucia" },
    { label: "Saint Vincent and the Grenadines", value: "Saint Vincent and the Grenadines" }, { label: "Samoa", value: "Samoa" }, { label: "San Marino", value: "San Marino" },
    { label: "Sao Tome and Principe", value: "Sao Tome and Principe" }, { label: "Saudi Arabia", value: "Saudi Arabia" }, { label: "Senegal", value: "Senegal" },
    { label: "Serbia", value: "Serbia" }, { label: "Seychelles", value: "Seychelles" }, { label: "Sierra Leone", value: "Sierra Leone" },
    { label: "Singapore", value: "Singapore" }, { label: "Slovakia", value: "Slovakia" }, { label: "Slovenia", value: "Slovenia" },
    { label: "Solomon Islands", value: "Solomon Islands" }, { label: "Somalia", value: "Somalia" }, { label: "South Africa", value: "South Africa" },
    { label: "South Korea", value: "South Korea" }, { label: "South Sudan", value: "South Sudan" }, { label: "Spain", value: "Spain" },
    { label: "Sri Lanka", value: "Sri Lanka" }, { label: "Sudan", value: "Sudan" }, { label: "Suriname", value: "Suriname" },
    { label: "Sweden", value: "Sweden" }, { label: "Switzerland", value: "Switzerland" }, { label: "Syria", value: "Syria" },
    { label: "Taiwan", value: "Taiwan" }, { label: "Tajikistan", value: "Tajikistan" }, { label: "Tanzania", value: "Tanzania" },
    { label: "Thailand", value: "Thailand" }, { label: "Timor-Leste", value: "Timor-Leste" }, { label: "Togo", value: "Togo" },
    { label: "Tonga", value: "Tonga" }, { label: "Trinidad and Tobago", value: "Trinidad and Tobago" }, { label: "Tunisia", value: "Tunisia" },
    { label: "Turkey", value: "Turkey" }, { label: "Turkmenistan", value: "Turkmenistan" }, { label: "Tuvalu", value: "Tuvalu" },
    { label: "Uganda", value: "Uganda" }, { label: "Ukraine", value: "Ukraine" }, { label: "United Arab Emirates", value: "United Arab Emirates" },
    { label: "United Kingdom", value: "United Kingdom" }, { label: "United States", value: "United States" }, { label: "Uruguay", value: "Uruguay" },
    { label: "Uzbekistan", value: "Uzbekistan" }, { label: "Vanuatu", value: "Vanuatu" }, { label: "Vatican City", value: "Vatican City" },
    { label: "Venezuela", value: "Venezuela" }, { label: "Vietnam", value: "Vietnam" }, { label: "Yemen", value: "Yemen" },
    { label: "Zambia", value: "Zambia" }, { label: "Zimbabwe", value: "Zimbabwe" }, { label: "Other", value: "Other" }
];


const profileSchema = z.object({
  name: z.string().min(1, { message: "Name is required." }),
  workplace: z.string().optional(),
  jobType: z.string({ required_error: "Job type is required." }),
  area: z.string({ required_error: "Area of expertise is required." }),
  country: z.string({ required_error: "Country is required." }),
  yearsOfExperience: z.coerce.number().min(0, { message: "Experience must be a positive number." }).optional(),
});


function EditProfileDialog({ userProfile, onOpenChange }: { userProfile: any, onOpenChange: (open: boolean) => void }) {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const { t } = useTranslation('register');
  const { t: tProfile } = useTranslation('profile');

  const form = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: userProfile.name || "",
      workplace: userProfile.workplace || "",
      jobType: userProfile.jobType || undefined,
      area: userProfile.area || undefined,
      country: userProfile.country || undefined,
      yearsOfExperience: userProfile.yearsOfExperience ?? '',
    },
  });

  async function onSubmit(values: z.infer<typeof profileSchema>) {
    if (!user || !firestore) return;
    setLoading(true);

    try {
      const userDocRef = doc(firestore, "users", user.uid);
      await updateDoc(userDocRef, values);
      toast({
        title: tProfile('editDialog.toast.successTitle'),
        description: tProfile('editDialog.toast.successDescription'),
      });
      onOpenChange(false);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: tProfile('editDialog.toast.errorTitle'),
        description: error.message || tProfile('editDialog.toast.errorDescription'),
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{tProfile('editDialog.title')}</DialogTitle>
        <DialogDescription>
          {tProfile('editDialog.description')}
        </DialogDescription>
      </DialogHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('fullName')}</FormLabel>
                <FormControl><Input {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="workplace"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('workplace')}</FormLabel>
                <FormControl><Input placeholder={t('workplacePlaceholder')} {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="jobType"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('jobType')}</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger><SelectValue placeholder={t('jobTypePlaceholder')} /></SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {jobTypes.map(job => <SelectItem key={job} value={job}>{t(`jobTypes.${job.replace(/ /g, '').replace('&','And')}`)}</SelectItem>)}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="area"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('areaOfExpertise')}</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger><SelectValue placeholder={t('areaOfExpertisePlaceholder')} /></SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {areasOfExpertise.map(area => <SelectItem key={area} value={area}>{t(`areas.${area.replace(/ /g, '').replace('&','And')}`)}</SelectItem>)}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="yearsOfExperience"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('yearsOfExperience')}</FormLabel>
                <FormControl><Input type="number" placeholder="e.g., 5" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="country"
            render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel>{t('country')}</FormLabel>
                <Popover>
                  <PopoverTrigger asChild>
                    <FormControl>
                      <Button
                        variant="outline"
                        role="combobox"
                        className={cn("w-full justify-between", !field.value && "text-muted-foreground")}
                      >
                        {field.value ? countries.find(c => c.value === field.value)?.label : t('countryPlaceholder')}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </FormControl>
                  </PopoverTrigger>
                  <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                    <Command>
                      <CommandInput placeholder={t('countrySearchPlaceholder')} />
                      <CommandList>
                        <CommandEmpty>{t('countryNoResult')}</CommandEmpty>
                        <CommandGroup>
                          {countries.map(c => (
                            <CommandItem
                              value={c.label}
                              key={c.value}
                              onSelect={() => form.setValue("country", c.value)}
                            >
                              <Check className={cn("mr-2 h-4 w-4", c.value === field.value ? "opacity-100" : "opacity-0")} />
                              {c.label}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? <Loader2 className="animate-spin" /> : tProfile('editDialog.saveButton')}
          </Button>
        </form>
      </Form>
    </DialogContent>
  );
}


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

export default function ProfilePage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const auth = useAuth();
  const { toast } = useToast();
  const { t } = useTranslation('profile');
  const { language, setLanguage } = useLanguage();
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  const userProfileRef = useMemoFirebase(() => user ? doc(firestore, "users", user.uid) : null, [user, firestore]);
  const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileRef);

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
  
  if (isUserLoading || isProfileLoading) {
    return (
      <div className="container mx-auto px-4 py-8 flex justify-center items-center">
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
                <p className="text-muted-foreground mb-4 text-sm">{t('subscription.currentPlan', { plan: roleNameMap[userProfile.roleId] || 'User' })}</p>
                {userProfile.roleId !== 'mate+' && userProfile.roleId !== 'admin' && (
                    <Button className="w-full" asChild>
                      <Link href="/subscription">
                        <Crown className="mr-2"/>
                        {t('subscription.upgrade')}
                      </Link>
                    </Button>
                )}
                 {userProfile.roleId === 'mate+' && (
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
                            <p className="text-xs text-muted-foreground">{new Date(thread.createdDate?.seconds * 1000).toLocaleDateString()}</p>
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
