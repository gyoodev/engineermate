'use client';

import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useUser, useFirestore, useMemoFirebase, useDoc } from '@/firebase';
import { collection, addDoc, serverTimestamp, doc } from 'firebase/firestore';
import {
  Mail,
  Send,
  Loader2,
  CheckCircle2,
  Clock,
  HelpCircle,
  MessageSquare,
  ShieldCheck,
  Building,
  Sparkles,
  LifeBuoy,
  FileText,
  AlertCircle
} from 'lucide-react';
import { PageHeaderDescription, PageHeaderTitle } from '@/components/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from '@/hooks/use-translation';
import Link from 'next/link';

const contactFormSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters.'),
  email: z.string().email('Please enter a valid email address.'),
  category: z.string().min(1, 'Please select an inquiry category.'),
  subject: z.string().min(3, 'Subject must be at least 3 characters.'),
  message: z.string().min(10, 'Message must be at least 10 characters.'),
});

type ContactFormValues = z.infer<typeof contactFormSchema>;

export default function ContactUsPage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const { t } = useTranslation('common');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedRefId, setSubmittedRefId] = useState<string | null>(null);

  const userProfileRef = useMemoFirebase(
    () => (user && firestore ? doc(firestore, 'users', user.uid) : null),
    [user, firestore]
  );
  const { data: userProfile } = useDoc(userProfileRef);

  const form = useForm<ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: {
      name: '',
      email: '',
      category: 'technical',
      subject: '',
      message: '',
    },
  });

  useEffect(() => {
    if (user) {
      if (user.displayName || userProfile?.name) {
        form.setValue('name', userProfile?.name || user.displayName || '');
      }
      if (user.email) {
        form.setValue('email', user.email);
      }
    }
  }, [user, userProfile, form]);

  const onSubmit = async (values: ContactFormValues) => {
    if (!firestore) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Database service is currently unavailable.',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const docRef = await addDoc(collection(firestore, 'contact_submissions'), {
        name: values.name.trim(),
        email: values.email.trim().toLowerCase(),
        category: values.category,
        subject: values.subject.trim(),
        message: values.message.trim(),
        userId: user ? user.uid : null,
        userRole: userProfile?.roleId || 'guest',
        status: 'new',
        priority: values.category === 'mateplus' || values.category === 'technical' ? 'high' : 'normal',
        createdDate: serverTimestamp(),
        replies: [],
      });

      const refId = docRef.id.slice(0, 8).toUpperCase();
      setSubmittedRefId(refId);

      toast({
        title: t('contact.successTitle') || 'Message Sent Successfully',
        description: t('contact.successDesc') || 'Our engineering team will get back to you shortly.',
      });
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: t('contact.errorTitle') || 'Submission Failed',
        description: error.message || 'Could not submit your message. Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setSubmittedRefId(null);
    form.reset({
      name: userProfile?.name || user?.displayName || '',
      email: user?.email || '',
      category: 'technical',
      subject: '',
      message: '',
    });
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl space-y-8">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto space-y-2 pb-2">
        <Badge className="bg-primary/15 text-primary border-primary/30 text-xs font-semibold px-3 py-1 gap-1.5 mb-1">
          <Mail className="w-3.5 h-3.5" /> {t('contact.badge') || 'Support & Inquiries'}
        </Badge>
        <PageHeaderTitle className="text-3xl sm:text-4xl font-bold tracking-tight">
          {t('contact.title') || 'Contact EngineerMate'}
        </PageHeaderTitle>
        <PageHeaderDescription className="text-xs sm:text-sm text-muted-foreground">
          {t('contact.subtitle') ||
            'Have questions about machinery solvers, Mate+ subscriptions, or custom tool requirements? Reach out to our engineering support desk.'}
        </PageHeaderDescription>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Direct Support Channels & Info */}
        <div className="lg:col-span-5 space-y-4">
          <Card className="glass-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <LifeBuoy className="w-4 h-4 text-primary" />
                {t('contact.directSupport') || 'Direct Channels'}
              </CardTitle>
              <CardDescription className="text-xs">
                {t('contact.directSupportDesc') || 'Dedicated engineering support for professionals and enterprises.'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="flex items-start gap-3 p-3 rounded-xl bg-card/60 border">
                <Mail className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <span className="font-semibold text-foreground block">{t('contact.emailLabel') || 'Support Desk Email'}</span>
                  <a href="mailto:support@engineermate.com" className="text-primary hover:underline font-mono">
                    support@engineermate.com
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-xl bg-card/60 border">
                <Clock className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <span className="font-semibold text-foreground block">{t('contact.slaLabel') || 'Response Time'}</span>
                  <span className="text-muted-foreground">
                    {t('contact.slaDesc') || 'Typical response within 24 hours on business days.'}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-xl bg-card/60 border">
                <ShieldCheck className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <span className="font-semibold text-foreground block">{t('contact.privacyLabel') || 'Confidentiality'}</span>
                  <span className="text-muted-foreground">
                    {t('contact.privacyDesc') || 'Your diagnostic schematics, calculations, and inquiry data are strictly protected.'}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Quick Links Card */}
          <Card className="glass-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground font-mono">
                {t('contact.quickHelp') || 'Self-Service Resources'}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs">
              <Link
                href="/faq"
                className="flex items-center justify-between p-2.5 rounded-lg bg-card/40 hover:bg-muted/60 border transition-colors group"
              >
                <span className="flex items-center gap-2 text-foreground font-medium">
                  <HelpCircle className="w-4 h-4 text-primary" />
                  {t('contact.faqLink') || 'Frequently Asked Questions (FAQ)'}
                </span>
                <span className="text-muted-foreground group-hover:text-primary transition-colors">→</span>
              </Link>

              <Link
                href="/community"
                className="flex items-center justify-between p-2.5 rounded-lg bg-card/40 hover:bg-muted/60 border transition-colors group"
              >
                <span className="flex items-center gap-2 text-foreground font-medium">
                  <MessageSquare className="w-4 h-4 text-primary" />
                  {t('contact.communityLink') || 'Community Engineering Forum'}
                </span>
                <span className="text-muted-foreground group-hover:text-primary transition-colors">→</span>
              </Link>

              <Link
                href="/cookie-policy"
                className="flex items-center justify-between p-2.5 rounded-lg bg-card/40 hover:bg-muted/60 border transition-colors group"
              >
                <span className="flex items-center gap-2 text-foreground font-medium">
                  <FileText className="w-4 h-4 text-primary" />
                  {t('contact.cookiePolicyLink') || 'Cookie Policy & Storage'}
                </span>
                <span className="text-muted-foreground group-hover:text-primary transition-colors">→</span>
              </Link>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Contact Form or Success State */}
        <div className="lg:col-span-7">
          {submittedRefId ? (
            <Card className="glass-card border-emerald-500/40 p-6 sm:p-8 text-center space-y-5">
              <div className="w-16 h-16 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto border border-emerald-500/30">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-bold text-foreground">
                  {t('contact.receivedTitle') || 'Thank You! Message Received'}
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto">
                  {t('contact.receivedDesc') ||
                    'Your inquiry has been registered in our support queue. A copy and resolution response will be dispatched to your provided email address.'}
                </p>
                <div className="pt-2">
                  <Badge variant="outline" className="font-mono text-xs px-3 py-1 bg-muted">
                    Reference ID: #{submittedRefId}
                  </Badge>
                </div>
              </div>

              <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
                <Button onClick={handleReset} variant="outline" className="w-full sm:w-auto text-xs">
                  {t('contact.sendAnother') || 'Send Another Message'}
                </Button>
                <Button asChild className="w-full sm:w-auto text-xs font-semibold">
                  <Link href="/">{t('contact.backHome') || 'Return to Home'}</Link>
                </Button>
              </div>
            </Card>
          ) : (
            <Card className="glass-card card-top-accent">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg font-bold flex items-center gap-2">
                  <Send className="w-4 h-4 text-primary" />
                  {t('contact.formTitle') || 'Send an Engineering Message'}
                </CardTitle>
                <CardDescription className="text-xs">
                  {t('contact.formDesc') || 'Fill out the form below with your inquiry details. All fields marked with * are required.'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Name */}
                      <FormField
                        control={form.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs font-semibold">{t('contact.formName') || 'Your Name'} *</FormLabel>
                            <FormControl>
                              <Input placeholder="e.g., Alexander Petrov" className="text-xs bg-card/60 h-10" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      {/* Email */}
                      <FormField
                        control={form.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs font-semibold">{t('contact.formEmail') || 'Email Address'} *</FormLabel>
                            <FormControl>
                              <Input
                                type="email"
                                placeholder="engineer@example.com"
                                className="text-xs bg-card/60 h-10"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    {/* Category */}
                    <FormField
                      control={form.control}
                      name="category"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs font-semibold">{t('contact.formCategory') || 'Inquiry Category'} *</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value}>
                            <FormControl>
                              <SelectTrigger className="text-xs bg-card/60 h-10">
                                <SelectValue placeholder="Select Category" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="technical" className="text-xs">
                                ⚙️ {t('contact.catTechnical') || 'Technical Support & Machinery Diagnostic Solver'}
                              </SelectItem>
                              <SelectItem value="mateplus" className="text-xs">
                                👑 {t('contact.catMatePlus') || 'Mate+ Subscription, Billing & Invoicing'}
                              </SelectItem>
                              <SelectItem value="feature" className="text-xs">
                                💡 {t('contact.catFeature') || 'Feature Request & Custom Engineering Tool'}
                              </SelectItem>
                              <SelectItem value="bug" className="text-xs">
                                🐛 {t('contact.catBug') || 'Bug Report or Calculation Discrepancy'}
                              </SelectItem>
                              <SelectItem value="partnership" className="text-xs">
                                🏢 {t('contact.catPartnership') || 'OEM / Enterprise Partnerships'}
                              </SelectItem>
                              <SelectItem value="general" className="text-xs">
                                💬 {t('contact.catGeneral') || 'General Inquiries'}
                              </SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Subject */}
                    <FormField
                      control={form.control}
                      name="subject"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs font-semibold">{t('contact.formSubject') || 'Subject'} *</FormLabel>
                          <FormControl>
                            <Input
                              placeholder={t('contact.subjectPlaceholder') || 'e.g., Question about vibration diagnostics solver'}
                              className="text-xs bg-card/60 h-10"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Message */}
                    <FormField
                      control={form.control}
                      name="message"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs font-semibold">{t('contact.formMessage') || 'Your Message'} *</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder={
                                t('contact.messagePlaceholder') ||
                                'Please describe your request in detail. Include machine model, error codes, or calculation parameters if applicable...'
                              }
                              rows={5}
                              className="text-xs bg-card/60"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <Button type="submit" disabled={isSubmitting} className="w-full h-10 font-semibold text-xs gap-2 shadow-md">
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          {t('contact.submitting') || 'Dispatching Message...'}
                        </>
                      ) : (
                        <>
                          <Send className="w-4 h-4" />
                          {t('contact.submitButton') || 'Send Message'}
                        </>
                      )}
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
