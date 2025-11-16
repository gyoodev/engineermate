
'use client';

import { useState, useEffect } from 'react';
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
import { Loader2, UserPlus, Check, ChevronsUpDown, Eye, EyeOff } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth, useFirestore } from '@/firebase';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { setDoc, doc } from 'firebase/firestore';
import Link from 'next/link';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { cn } from '@/lib/utils';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { TermsContent } from '@/components/terms-content';
import { PrivacyContent } from '@/components/privacy-content';
import { useTranslation } from '@/hooks/use-translation';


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
  const { t } = useTranslation('register');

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
    setLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        values.email,
        values.password
      );
      const user = userCredential.user;

      await setDoc(doc(firestore, 'users', user.uid), {
        id: user.uid,
        name: values.name,
        email: values.email,
        workplace: values.workplace,
        jobType: values.jobType,
        area: values.area,
        country: values.country,
        yearsOfExperience: values.yearsOfExperience,
        roleId: 'user', // Default role
      });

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

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">{t('title')}</CardTitle>
          <CardDescription>
            {t('description')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('fullName')}</FormLabel>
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
                    <FormLabel>{t('email')}</FormLabel>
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
                    <FormLabel>{t('password')}</FormLabel>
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
                    <FormLabel>{t('confirmPassword')}</FormLabel>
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
                    <FormLabel>{t('workplace')}</FormLabel>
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
                    <FormLabel>{t('jobType')}</FormLabel>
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
                    <FormLabel>{t('areaOfExpertise')}</FormLabel>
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
                    <FormLabel>{t('yearsOfExperience')}</FormLabel>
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
                    <FormLabel>{t('country')}</FormLabel>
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
                      <FormLabel>
                        {t('iAgreeToThe')}{' '}
                        <Dialog>
                            <DialogTrigger asChild>
                                <span className="underline hover:text-primary cursor-pointer">{t('termsOfUse')}</span>
                            </DialogTrigger>
                            <DialogContent className="max-w-3xl">
                                <DialogHeader>
                                <DialogTitle>{t('termsOfUse')}</DialogTitle>
                                </DialogHeader>
                                <ScrollArea className="h-96">
                                    <TermsContent />
                                </ScrollArea>
                            </DialogContent>
                        </Dialog>
                        {' '}{t('and')}{' '}
                        <Dialog>
                            <DialogTrigger asChild>
                                <span className="underline hover:text-primary cursor-pointer">{t('privacyPolicy')}</span>
                            </DialogTrigger>
                            <DialogContent className="max-w-3xl">
                                <DialogHeader>
                                <DialogTitle>{t('privacyPolicy')}</DialogTitle>
                                </DialogHeader>
                                <ScrollArea className="h-96">
                                    <PrivacyContent />
                                </ScrollArea>
                            </DialogContent>
                        </Dialog>
                        .
                      </FormLabel>
                       <FormMessage />
                    </div>
                  </FormItem>
                )}
              />

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? (
                  <Loader2 className="animate-spin" />
                ) : (
                  <UserPlus className="mr-2 h-4 w-4" />
                )}
                {t('createAccount')}
              </Button>
            </form>
          </Form>
           <div className="mt-4 text-center text-sm">
            {t('alreadyHaveAccount')}{' '}
            <Link href="/login" className="underline">
              {t('signIn')}
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );

    
