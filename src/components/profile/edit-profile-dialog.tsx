'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useUser, useFirestore } from '@/firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { useUiText, useTranslation } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Loader2, ChevronsUpDown, Check, Award } from 'lucide-react';
import { getAllIndustryBadges } from '@/lib/industry-badges';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';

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
  bio: z.string().max(500).optional(),
  workplace: z.string().optional(),
  jobType: z.string({ required_error: "Job type is required." }),
  area: z.string({ required_error: "Area of expertise is required." }),
  country: z.string({ required_error: "Country is required." }),
  yearsOfExperience: z.coerce.number().min(0, { message: "Experience must be a positive number." }).optional(),
  industryBadges: z.array(z.string()).optional(),
});

export function EditProfileDialog({ userProfile, onOpenChange }: { userProfile: any, onOpenChange: (open: boolean) => void }) {
  const ui = useUiText();
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const { t } = useTranslation('register');
  const { t: tProfile } = useTranslation('profile');

  const allBadges = getAllIndustryBadges();

  const form = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: userProfile.name || userProfile.displayName || "",
      bio: userProfile.bio || "",
      workplace: userProfile.workplace || userProfile.company || "",
      jobType: userProfile.jobType || userProfile.title || undefined,
      area: userProfile.area || undefined,
      country: userProfile.country || userProfile.location || undefined,
      yearsOfExperience: userProfile.yearsOfExperience ?? '',
      industryBadges: userProfile.industryBadges || userProfile.specializations || [],
    },
  });

  const selectedBadges = form.watch('industryBadges') || [];

  const toggleBadge = (badgeId: string) => {
    const current = form.getValues('industryBadges') || [];
    if (current.includes(badgeId)) {
      form.setValue('industryBadges', current.filter(id => id !== badgeId));
    } else {
      form.setValue('industryBadges', [...current, badgeId]);
    }
  };

  async function onSubmit(values: z.infer<typeof profileSchema>) {
    if (!user || !firestore) return;
    setLoading(true);

    try {
      const userDocRef = doc(firestore, "users", user.uid);
      await updateDoc(userDocRef, {
        ...values,
        displayName: values.name,
        company: values.workplace,
        location: values.country,
        title: values.jobType,
      });
      toast({
        title: tProfile('editDialog.toast.successTitle') || "Profile Updated",
        description: tProfile('editDialog.toast.successDescription') || "Your changes have been saved successfully.",
      });
      onOpenChange(false);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: tProfile('editDialog.toast.errorTitle') || "Update Failed",
        description: error.message || tProfile('editDialog.toast.errorDescription'),
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>{tProfile('editDialog.title') || "Edit Engineer Profile"}</DialogTitle>
        <DialogDescription>
          {tProfile('editDialog.description') || "Update your public profile, industry credentials, and professional bio."}
        </DialogDescription>
      </DialogHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 text-xs">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('fullName') || "Full Name"}</FormLabel>
                <FormControl><Input className="h-8 text-xs" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="bio"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{ui("Professional Bio / Summary")}</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder={ui("Briefly describe your plant, engineering focus, and background...")}
                    rows={2}
                    className="text-xs resize-none"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField
              control={form.control}
              name="workplace"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('workplace') || "Workplace / Plant / Company"}</FormLabel>
                  <FormControl><Input className="h-8 text-xs" placeholder={t('workplacePlaceholder')} {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="jobType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('jobType') || "Job Role / Title"}</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger className="h-8 text-xs"><SelectValue placeholder={t('jobTypePlaceholder')} /></SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {jobTypes.map(job => <SelectItem key={job} value={job}>{t(`jobTypes.${job.replace(/ /g, '').replace('&','And')}`) || job}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField
              control={form.control}
              name="area"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('areaOfExpertise') || "Area of Expertise"}</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger className="h-8 text-xs"><SelectValue placeholder={t('areaOfExpertisePlaceholder')} /></SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {areasOfExpertise.map(area => <SelectItem key={area} value={area}>{t(`areas.${area.replace(/ /g, '').replace('&','And')}`) || area}</SelectItem>)}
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
                  <FormLabel>{t('yearsOfExperience') || "Years of Experience"}</FormLabel>
                  <FormControl><Input type="number" className="h-8 text-xs" placeholder="e.g., 5" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="country"
            render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel>{t('country') || "Country / Location"}</FormLabel>
                <Popover>
                  <PopoverTrigger asChild>
                    <FormControl>
                      <Button
                        variant="outline"
                        role="combobox"
                        className={cn("w-full justify-between h-8 text-xs", !field.value && "text-muted-foreground")}
                      >
                        {field.value ? ui(countries.find(c => c.value === field.value)?.label || '') : (t('countryPlaceholder') || "Select country")}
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
                              value={ui(c.label)}
                              key={c.value}
                              onSelect={() => form.setValue("country", c.value)}
                            >
                              <Check className={cn("mr-2 h-4 w-4", c.value === field.value ? "opacity-100" : "opacity-0")} />
                              {ui(c.label)}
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

          {/* Industry Specialization Badges Selection */}
          <div className="space-y-2 pt-2 border-t">
            <div className="flex items-center gap-1.5 font-semibold text-xs text-foreground">
              <Award className="w-4 h-4 text-primary" />
              <span>{ui("Industry Specializations & Credentials")}</span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              {ui("Select verified certifications to display on your public forum author chip and profile.")}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              {allBadges.map((badge) => {
                const isSelected = selectedBadges.includes(badge.id);

                return (
                  <div
                    key={badge.id}
                    onClick={() => toggleBadge(badge.id)}
                    className={cn(
                      "p-2 rounded-lg border cursor-pointer select-none transition-all flex items-start gap-2 text-xs",
                      isSelected
                        ? "bg-primary/10 border-primary/40 text-foreground"
                        : "bg-card hover:bg-muted/40 border-border text-muted-foreground"
                    )}
                  >
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => toggleBadge(badge.id)}
                      className="mt-0.5"
                    />
                    <div className="space-y-0.5 flex-1">
                      <div className="font-bold flex items-center justify-between">
                        <span>{badge.code}</span>
                        <Badge variant="outline" className="text-[9px] py-0 h-4">
                          {badge.category}
                        </Badge>
                      </div>
                      <div className="text-[10px] line-clamp-1">{ui(badge.name)}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <Button type="submit" disabled={loading} className="w-full mt-4">
            {loading ? <Loader2 className="animate-spin" /> : (tProfile('editDialog.saveButton') || "Save Profile Changes")}
          </Button>
        </form>
      </Form>
    </DialogContent>
  );
}
