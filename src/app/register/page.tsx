
'use client';

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  ArrowRight,
  BriefcaseBusiness,
  Check,
  ChevronsUpDown,
  Eye,
  EyeOff,
  Globe2,
  Layers3,
  Loader2,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth, useFirestore } from '@/firebase';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { setDoc, doc } from 'firebase/firestore';
import Link from 'next/link';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { cn } from '@/lib/utils';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogTrigger } from '@/components/ui/dialog';
import { useTranslation } from '@/hooks/use-translation';

const TermsDialogContent = dynamic(() => import('@/components/register/terms-dialog'));
const PrivacyDialogContent = dynamic(() => import('@/components/register/privacy-dialog'));


const jobTypes = [
  'Electrical Engineer',
  'Maintenance Engineer',
  'Automation Engineer',
  'Control Systems Engineer',
  'Project Engineer',
  'Field Service Engineer',
  'Maintenance Technician',
  'Other'
];

const areasOfExpertise = [
  'Automation',
  'Power Systems',
  'Control Systems',
  'PLC Programming',
  'Robotics',
  'Maintenance & Repair',
  'Industrial Machinery',
  'Other'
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


export default function RegisterPage() {
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState(0);
  const auth = useAuth();
  const firestore = useFirestore();
  const router = useRouter();
  const { toast } = useToast();
  const { t, lang, isLoading: isTranslationsLoading } = useTranslation('register');
  const bg = lang === 'bg';

  const formSchema = z
  .object({
    name: z.string().min(1, { message: t('formErrors.nameRequired') }),
    email: z.string().email({ message: t('formErrors.emailInvalid') }),
    password: z
      .string()
      .min(8, { message: "Password must be at least 8 characters." })
      .refine((password) => /[A-Z]/.test(password), {
        message: "Password must contain at least one uppercase letter.",
      })
      .refine((password) => /[0-9]/.test(password), {
        message: "Password must contain at least one number.",
      })
      .refine((password) => /[^A-Za-z0-9]/.test(password), {
        message: "Password must contain at least one special character.",
      }),
    confirmPassword: z.string(),
    workplace: z.string().optional(),
    jobType: z.string({ required_error: t('formErrors.jobTypeRequired') }),
    area: z.string({ required_error: t('formErrors.areaRequired') }),
    country: z.string({ required_error: t('formErrors.countryRequired') }),
    yearsOfExperience: z.coerce.number().min(0, { message: t('formErrors.experiencePositive') }).optional(),
    acceptTerms: z.boolean().refine((val) => val === true, {
      message: t('formErrors.acceptTermsRequired'),
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: t('formErrors.passwordsMismatch'),
    path: ['confirmPassword'],
  });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
      workplace: '',
      acceptTerms: false,
    },
  });

  const passwordValue = form.watch('password');

  useEffect(() => {
    let score = 0;
    if (!passwordValue) {
      setPasswordStrength(0);
      return;
    }
    if (passwordValue.length >= 8) score++;
    if (/[A-Z]/.test(passwordValue)) score++;
    if (/[0-9]/.test(passwordValue)) score++;
    if (/[^A-Za-z0-9]/.test(passwordValue)) score++;
    
    if (score <= 1) setPasswordStrength(1);
    else if (score <= 3) setPasswordStrength(2);
    else setPasswordStrength(3);

  }, [passwordValue]);

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if(!auth || !firestore){toast({title:'Registration unavailable. Firebase is not configured.',variant:'destructive'});return;}
    setLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        values.email,
        values.password
      );
      const user = userCredential.user;

      const { writeBatch } = await import('firebase/firestore');
      const batch = writeBatch(firestore);
      batch.set(doc(firestore,'public_profiles',user.uid),{name:values.name,roleId:'user'});
      batch.set(doc(firestore, 'users', user.uid), {
        userId: user.uid,
        name: values.name,
        email: values.email,
        workplace: values.workplace,
        jobType: values.jobType,
        area: values.area,
        country: values.country,
        yearsOfExperience: values.yearsOfExperience,
        roleId: 'user', // Default role
      });
      await batch.commit();

      toast({
        title: t('toast.successTitle'),
        description: t('toast.successDescription'),
      });
      router.push('/');
    } catch (error: any) {
      console.error('Registration Error:', error);
      toast({
        variant: 'destructive',
        title: t('toast.errorTitle'),
        description: error.message || t('toast.errorDescription'),
      });
    } finally {
      setLoading(false);
    }
  }

  const strengthColors = ['bg-muted', 'bg-red-500', 'bg-yellow-500', 'bg-green-500'];
  const strengthLabels = ['', t('passwordStrength.weak'), t('passwordStrength.medium'), t('passwordStrength.strong')];
  
  if (isTranslationsLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <Loader2 className="animate-spin h-10 w-10" />
      </div>
    );
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#09111b] text-white">
      <div className="pointer-events-none absolute -right-40 -top-32 h-[30rem] w-[30rem] rounded-full bg-orange-500/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -left-20 h-[28rem] w-[28rem] rounded-full bg-violet-500/10 blur-3xl" />

      <div className="relative mx-auto grid min-h-screen w-full max-w-7xl lg:grid-cols-[0.8fr_1.2fr]">
        <section className="hidden flex-col justify-between px-10 py-10 lg:flex xl:px-16">
          <Link href="/" className="flex w-fit items-center gap-3">
            <img src="/mark.svg" alt="" className="h-10 w-10 rounded-xl shadow-lg shadow-orange-500/20" />
            <span className="text-lg font-bold tracking-tight">Engineer<span className="text-orange-400">Mate</span></span>
          </Link>

          <div className="max-w-md">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-orange-400/25 bg-orange-400/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-orange-200">
              <Sparkles className="h-3.5 w-3.5" />
              {bg ? 'Създайте инженерния си профил' : 'Build your engineering profile'}
            </div>
            <h1 className="text-5xl font-bold leading-[1.05] tracking-tight xl:text-6xl">
              {bg ? 'Инструментите започват с добър профил.' : 'Better tools start with a better profile.'}
            </h1>
            <p className="mt-6 text-base leading-7 text-slate-300">
              {bg
                ? 'Персонализирайте работното си пространство и получавайте по-релевантни инженерни решения.'
                : 'Personalize your workspace and get more relevant engineering workflows from day one.'}
            </p>
            <div className="mt-8 space-y-3">
              {[
                { icon: BriefcaseBusiness, text: bg ? 'Профил за вашата специалност' : 'A profile built around your specialty' },
                { icon: Layers3, text: bg ? 'История на инструменти и проекти' : 'A history of your tools and projects' },
                { icon: Globe2, text: bg ? 'Общност от инженери по света' : 'A global engineering community' },
              ].map(({ icon: Icon, text }) => (
                <div key={text} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3.5 backdrop-blur">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.07] text-orange-300">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="text-sm text-slate-200">{text}</span>
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs text-slate-500">
            {bg ? 'Безплатен старт. Надградете до Mate+, когато сте готови.' : 'Start free. Upgrade to Mate+ when you are ready.'}
          </p>
        </section>

        <section className="flex items-center justify-center px-4 py-8 sm:px-8 lg:px-10">
          <Card className="w-full max-w-3xl border-white/10 bg-white/[0.07] text-white shadow-2xl shadow-black/30 backdrop-blur-xl">
            <CardHeader className="space-y-5 pb-6">
              <div className="flex items-center justify-between lg:hidden">
                <Link href="/" className="flex items-center gap-2">
                  <img src="/mark.svg" alt="" className="h-9 w-9 rounded-lg" />
                  <span className="font-bold">Engineer<span className="text-orange-400">Mate</span></span>
                </Link>
                <span className="rounded-full border border-orange-400/20 bg-orange-400/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-orange-200">
                  Join free
                </span>
              </div>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500/15 text-orange-300">
                    <UserPlus className="h-5 w-5" />
                  </div>
                  <CardTitle className="text-3xl font-bold tracking-tight">{t('title')}</CardTitle>
                  <CardDescription className="mt-2 max-w-xl text-slate-400">{t('description')}</CardDescription>
                </div>
                <div className="hidden items-center gap-2 pb-1 text-xs text-slate-400 sm:flex">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  {bg ? 'Вашите данни са защитени' : 'Your data stays protected'}
                </div>
              </div>
            </CardHeader>
            <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5 [&_input]:border-white/10 [&_input]:bg-black/20 [&_input]:text-white [&_input]:placeholder:text-slate-600 [&_button]:border-white/10">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-slate-200">{t('fullName')}</FormLabel>
                    <FormControl>
                      <Input placeholder="John Doe" {...field} />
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
                    <FormLabel className="text-slate-200">{t('email')}</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="your.email@example.com"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-slate-200">{t('password')}</FormLabel>
                    <div className="relative">
                      <FormControl>
                        <Input type={showPassword ? 'text' : 'password'} placeholder="********" {...field} />
                      </FormControl>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 text-muted-foreground"
                        onClick={() => setShowPassword(prev => !prev)}
                      >
                        {showPassword ? <EyeOff /> : <Eye />}
                      </Button>
                    </div>
                    {passwordValue && (
                      <div className="flex items-center gap-2 mt-2">
                        <div className="flex-1 h-2 rounded-full bg-muted flex gap-1">
                          <div className={cn("h-full rounded-full transition-all", strengthColors[passwordStrength >= 1 ? passwordStrength : 0], passwordStrength >= 1 ? 'w-1/3' : 'w-0')}></div>
                          <div className={cn("h-full rounded-full transition-all", strengthColors[passwordStrength >= 2 ? passwordStrength : 0], passwordStrength >= 2 ? 'w-1/3' : 'w-0')}></div>
                          <div className={cn("h-full rounded-full transition-all", strengthColors[passwordStrength >= 3 ? passwordStrength : 0], passwordStrength >= 3 ? 'w-1/3' : 'w-0')}></div>
                        </div>
                        <span className="text-xs w-16 text-right font-medium text-muted-foreground">{strengthLabels[passwordStrength]}</span>
                      </div>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-slate-200">{t('confirmPassword')}</FormLabel>
                     <div className="relative">
                      <FormControl>
                        <Input type={showConfirmPassword ? 'text' : 'password'} placeholder="********" {...field} />
                      </FormControl>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 text-muted-foreground"
                        onClick={() => setShowConfirmPassword(prev => !prev)}
                      >
                        {showConfirmPassword ? <EyeOff /> : <Eye />}
                      </Button>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="workplace"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-slate-200">{t('workplace')}</FormLabel>
                    <FormControl>
                      <Input placeholder={t('workplacePlaceholder')} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
               <FormField
                control={form.control}
                name="jobType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-slate-200">{t('jobType')}</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                            <SelectTrigger>
                                <SelectValue placeholder={t('jobTypePlaceholder')} />
                            </SelectTrigger>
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
                    <FormLabel className="text-slate-200">{t('areaOfExpertise')}</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                            <SelectTrigger>
                                <SelectValue placeholder={t('areaOfExpertisePlaceholder')} />
                            </SelectTrigger>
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
                    <FormLabel className="text-slate-200">{t('yearsOfExperience')}</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="e.g., 5" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
               <FormField
                control={form.control}
                name="country"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel className="text-slate-200">{t('country')}</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            role="combobox"
                            className={cn(
                              "w-full justify-between",
                              !field.value && "text-muted-foreground"
                            )}
                          >
                            {field.value
                              ? countries.find(
                                  (country) => country.value === field.value
                                )?.label
                              : t('countryPlaceholder')}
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
                              {countries.map((country) => (
                                <CommandItem
                                  value={country.label}
                                  key={country.value}
                                  onSelect={() => {
                                    form.setValue("country", country.value)
                                  }}
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      country.value === field.value
                                        ? "opacity-100"
                                        : "opacity-0"
                                    )}
                                  />
                                  {country.label}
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
               <FormField
                control={form.control}
                name="acceptTerms"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                       <FormLabel className="text-slate-300">
                        {t('iAgreeToThe')}{' '}
                        <Dialog>
                            <DialogTrigger asChild>
                                <span className="underline hover:text-primary cursor-pointer">{t('termsOfUse')}</span>
                            </DialogTrigger>
                           <TermsDialogContent />
                        </Dialog>
                        {' '}{t('and')}{' '}
                        <Dialog>
                            <DialogTrigger asChild>
                                <span className="underline hover:text-primary cursor-pointer">{t('privacyPolicy')}</span>
                            </DialogTrigger>
                            <PrivacyDialogContent />
                        </Dialog>
                        .
                      </FormLabel>
                       <FormMessage />
                    </div>
                  </FormItem>
                )}
              />

              <Button type="submit" className="h-12 w-full rounded-xl bg-orange-500 font-semibold text-white shadow-lg shadow-orange-500/20 hover:bg-orange-400" disabled={loading}>
                {loading ? (
                  <Loader2 className="animate-spin" />
                ) : (
                  <UserPlus className="mr-2 h-4 w-4" />
                )}
                {t('createAccount')}
                {!loading && <ArrowRight className="ml-auto h-4 w-4" />}
              </Button>
            </form>
          </Form>
           <div className="mt-7 border-t border-white/10 pt-5 text-center text-sm text-slate-400">
             {t('alreadyHaveAccount')}{' '}
             <Link href="/login" className="font-semibold text-orange-300 transition-colors hover:text-orange-200">
               {t('signIn')}
             </Link>
           </div>
            </CardContent>
          </Card>
        </section>
      </div>
    </main>
  );
}
