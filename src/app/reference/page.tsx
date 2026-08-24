'use client';

import React, { useMemo, useState } from 'react';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { collection, query, orderBy, addDoc, serverTimestamp } from 'firebase/firestore';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import {
  Book,
  CircuitBoard,
  Shield,
  Key,
  Wrench,
  Library,
  FileText,
  Search,
  Download,
  AlertTriangle,
  Upload,
  HelpCircle,
  FileUp,
  Sparkles,
  ArrowRight,
  BadgeAlert,
  CheckCircle2,
  FileCheck,
  Paperclip,
  UploadCloud,
  X,
  ExternalLink,
} from "lucide-react";
import * as LucideIcons from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useTranslation } from "@/hooks/use-translation";
import { Input } from "@/components/ui/input";
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import Link from 'next/link';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useToast } from '@/hooks/use-toast';
import { uploadFileViaApi } from '@/lib/upload-file';

const getI18nText = (val: any, lang: string): string => {
  if (!val) return '';
  if (typeof val === 'string') return val;
  if (typeof val === 'object') {
    return val[lang] || val['en'] || val['bg'] || Object.values(val)[0] || '';
  }
  return String(val);
};

const uploadSchema = z.object({
  title: z.string().min(5, 'Title must be at least 5 characters long.'),
  categoryId: z.string().min(1, 'Please select a category.'),
  description: z.string().min(10, 'Description must be at least 10 characters long.'),
});

const requestSchema = z.object({
  topic: z.string().min(5, 'Topic must be at least 5 characters long.'),
  description: z.string().min(20, 'Description must be at least 20 characters long.'),
});

function RequestDialog({ onOpenChange }: { onOpenChange: (open: boolean) => void }) {
  const { t } = useTranslation('reference');
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  const form = useForm<z.infer<typeof requestSchema>>({
    resolver: zodResolver(requestSchema),
    defaultValues: { topic: '', description: '' },
  });

  async function onSubmit(values: z.infer<typeof requestSchema>) {
    if (!user || !firestore) {
      toast({ variant: "destructive", title: t('requestDialog.toast.authError') || "Sign in required" });
      return;
    }
    setLoading(true);
    try {
      await addDoc(collection(firestore, 'information_requests'), {
        userId: user.uid,
        topic: values.topic,
        description: values.description,
        status: 'pending',
        createdDate: serverTimestamp(),
      });
      toast({
        title: t('requestDialog.toast.successTitle') || "Request Submitted",
        description: t('requestDialog.toast.successDescription') || "Your documentation request has been submitted to the engineering team.",
      });
      onOpenChange(false);
      form.reset();
    } catch (error: any) {
      toast({ variant: "destructive", title: t('requestDialog.toast.errorTitle') || "Error", description: error.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{t('requestDialog.title') || "Request Documentation"}</DialogTitle>
        <DialogDescription>
          {t('requestDialog.description') || "Request standards, wiring guides, or datasheets from our engineering team."}
        </DialogDescription>
      </DialogHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="topic"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('requestDialog.form.topic') || "Subject / Standard"}</FormLabel>
                <FormControl>
                  <Input placeholder={t('requestDialog.form.topicPlaceholder') || "e.g., VFD Modbus RTU Register Mapping"} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('requestDialog.form.description') || "Details"}</FormLabel>
                <FormControl>
                  <Textarea placeholder={t('requestDialog.form.descriptionPlaceholder') || "Describe the required standard or datasheet..."} rows={5} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" disabled={loading} className="w-full font-semibold">
            {loading ? <Loader2 className="animate-spin w-4 h-4 mr-2" /> : t('requestDialog.form.submit') || "Submit Request"}
          </Button>
        </form>
      </Form>
    </DialogContent>
  );
}

function UploadDialog({ sections, onOpenChange }: { sections: any[]; onOpenChange: (open: boolean) => void }) {
  const { t, lang } = useTranslation('reference');
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const form = useForm<z.infer<typeof uploadSchema>>({
    resolver: zodResolver(uploadSchema),
    defaultValues: { title: '', description: '', categoryId: sections[0]?.id || '' },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      if (!form.getValues('title')) {
        form.setValue('title', file.name.replace(/\.[^/.]+$/, ''));
      }
    }
  };

  async function onSubmit(values: z.infer<typeof uploadSchema>) {
    if (!user) {
      toast({ variant: "destructive", title: "Authentication required", description: "Please log in to upload reference documents." });
      return;
    }
    if (!selectedFile) {
      toast({ variant: "destructive", title: "Document required", description: "Please choose a PDF, datasheet, or schematic file to upload." });
      return;
    }

    setLoading(true);
    setUploadProgress(1);
    try {
      const uploadRes = await uploadFileViaApi(selectedFile, (percent) => {
        setUploadProgress(percent);
      });

      if (firestore) {
        await addDoc(collection(firestore, 'reference_contributions'), {
          userId: user.uid,
          userEmail: user.email || null,
          title: values.title,
          categoryId: values.categoryId || sections[0]?.id || 'general',
          description: values.description,
          fileUrl: uploadRes.file?.downloadPage || null,
          fileName: uploadRes.file?.fileName || selectedFile.name,
          fileId: uploadRes.file?.fileId || null,
          directLink: uploadRes.file?.directLink || null,
          status: 'pending',
          createdDate: serverTimestamp(),
        });
      }

      toast({
        title: t('uploadDialog.toast.successTitle') || "Document Uploaded Successfully",
        description: t('uploadDialog.toast.successDescription') || `"${selectedFile.name}" has been uploaded via Gofile.io for engineering review.`,
      });
      onOpenChange(false);
      form.reset();
      setSelectedFile(null);
      setUploadProgress(0);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Upload Failed",
        description: error.message || "Failed to upload document to Gofile.io",
      });
    } finally {
      setLoading(false);
      setUploadProgress(0);
    }
  }

  return (
    <DialogContent className="max-w-md">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <UploadCloud className="w-5 h-5 text-primary" />
          {t('uploadDialog.title') || "Contribute Engineering Document"}
        </DialogTitle>
        <DialogDescription>
          {t('uploadDialog.description') || "Submit peer-reviewed manuals, tables, or datasheets to the community library via Gofile."}
        </DialogDescription>
      </DialogHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3.5">
          <div className="space-y-1.5">
            <FormLabel className="text-xs font-semibold">Attach Technical Document / File</FormLabel>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden"
              accept=".pdf,.png,.jpg,.jpeg,.doc,.docx,.txt,.zip,.dwg,.dxf"
            />
            {selectedFile ? (
              <div className="flex items-center justify-between p-2.5 rounded-lg border border-primary/40 bg-primary/5 text-xs">
                <div className="flex items-center gap-2 overflow-hidden">
                  <FileText className="w-4 h-4 text-primary flex-shrink-0" />
                  <div className="truncate">
                    <p className="font-semibold text-foreground truncate">{selectedFile.name}</p>
                    <p className="text-[10px] text-muted-foreground">{(selectedFile.size / (1024 * 1024)).toFixed(2)} MB</p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={loading}
                  onClick={() => setSelectedFile(null)}
                  className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive flex-shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </Button>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-border/80 hover:border-primary/60 rounded-xl p-4 text-center cursor-pointer transition-colors bg-muted/20 hover:bg-muted/40"
              >
                <UploadCloud className="w-6 h-6 text-muted-foreground mx-auto mb-1.5" />
                <p className="text-xs font-medium text-foreground">Click to select PDF, datasheet, or schematic</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">Supports PDF, DOCX, ZIP, PNG, DWG up to 100MB</p>
              </div>
            )}
          </div>

          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs">{t('uploadDialog.form.title') || "Title"}</FormLabel>
                <FormControl><Input placeholder="e.g. S7-1200 Modbus TCP Wiring Manual" className="text-xs h-9" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="categoryId"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs">{t('uploadDialog.form.category') || "Category"}</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value || sections[0]?.id}>
                  <FormControl>
                    <SelectTrigger className="text-xs h-9">
                      <SelectValue placeholder={t('uploadDialog.form.categoryPlaceholder') || "Select section"} />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent className="text-xs">
                    {sections.map((section) => (
                      <SelectItem key={section.id} value={section.id}>
                        {getI18nText(section.name, lang)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs">{t('uploadDialog.form.description') || "Summary / Notes"}</FormLabel>
                <FormControl><Textarea placeholder="Summary of datasheet or standard..." rows={3} className="text-xs" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {loading && (
            <div className="space-y-1.5 p-3 rounded-lg border border-primary/30 bg-primary/5">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="flex items-center gap-1.5 text-primary font-medium">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Uploading
                </span>
                <span className="font-mono font-bold text-primary">{uploadProgress}%</span>
              </div>
              <div className="w-full bg-muted/60 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-primary h-2 rounded-full transition-all duration-150 ease-out"
                  style={{ width: `${Math.max(5, uploadProgress)}%` }}
                />
              </div>
            </div>
          )}

          <Button type="submit" disabled={loading} className="w-full font-semibold text-xs h-9 gap-1.5">
            {loading ? (
              <>
                <Loader2 className="animate-spin w-3.5 h-3.5" /> Uploading {uploadProgress}%
              </>
            ) : (
              <>
                <UploadCloud className="w-3.5 h-3.5" /> {t('uploadDialog.form.submit') || "Upload Document"}
              </>
            )}
          </Button>
        </form>
      </Form>
    </DialogContent>
  );
}

function ArticleItem({ article }: { article: any }) {
  const { user } = useUser();
  const { lang } = useTranslation('reference');
  const title = getI18nText(article.title, lang);
  const content = getI18nText(article.content, lang);

  return (
    <AccordionItem value={article.id} className="glass-card px-4 rounded-xl border mb-2">
      <AccordionTrigger className="text-sm sm:text-base font-semibold hover:no-underline text-left py-3.5">
        {title}
      </AccordionTrigger>
      <AccordionContent className="space-y-4 pb-4 pt-1 text-xs sm:text-sm text-muted-foreground leading-relaxed">
        <p className="whitespace-pre-wrap font-body text-foreground/90">{content}</p>
        {(article.fileUrl || article.fileId) && (
          user ? (
            <Button asChild size="sm" variant="outline" className="text-xs h-8 gap-1.5 font-medium border-primary/40 hover:bg-primary/10">
              <a href={article.fileUrl || `/api/download/${article.fileId}`} target="_blank" rel="noopener noreferrer">
                <Download className="w-3.5 h-3.5 text-primary" /> {article.fileName ? `Download ${article.fileName}` : 'Download Document'}
              </a>
            </Button>
          ) : (
            <Alert variant="destructive" className="py-2 text-xs">
              <AlertTriangle className="h-3.5 w-3.5" />
              <AlertDescription className="text-xs">
                Log in to download full PDF datasheets. <Link href="/login" className="font-bold underline">Login here</Link>.
              </AlertDescription>
            </Alert>
          )
        )}
      </AccordionContent>
    </AccordionItem>
  );
}

function ReferenceSectionContent({ section }: { section: any }) {
  const firestore = useFirestore();
  const { t, lang } = useTranslation('reference');
  const [searchTerm, setSearchTerm] = useState('');

  const articlesQuery = useMemoFirebase(
    () => (firestore ? query(collection(firestore, `reference_sections/${section.id}/articles`), orderBy('order')) : null),
    [firestore, section.id]
  );
  const { data: rawArticles, isLoading } = useCollection(articlesQuery);

  const filteredArticles = useMemo(() => {
    if (!rawArticles) return [];
    if (!searchTerm.trim()) return rawArticles;
    const q = searchTerm.toLowerCase().trim();
    return rawArticles.filter((article: any) => {
      const title = getI18nText(article.title, lang).toLowerCase();
      const content = getI18nText(article.content, lang).toLowerCase();
      return title.includes(q) || content.includes(q);
    });
  }, [rawArticles, searchTerm, lang]);

  if (isLoading) {
    return (
      <div className="flex justify-center p-12">
        <Loader2 className="animate-spin h-8 w-8 text-primary" />
      </div>
    );
  }

  const sectionName = getI18nText(section.name, lang);
  const sectionDesc = getI18nText(section.description, lang);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold font-headline mb-1 text-foreground">{sectionName}</h2>
        <p className="text-xs sm:text-sm text-muted-foreground">{sectionDesc}</p>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder={`Search ${sectionName}...`}
          className="pl-9 h-10 text-xs rounded-full bg-card/60"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {filteredArticles && filteredArticles.length > 0 ? (
        <Accordion type="single" collapsible className="w-full space-y-2">
          {filteredArticles.map((item: any) => (
            <ArticleItem key={item.id} article={item} />
          ))}
        </Accordion>
      ) : (
        <Card className="glass-panel text-center py-12 text-muted-foreground">
          <Book className="w-10 h-10 mx-auto mb-2 opacity-30 text-primary" />
          <p className="text-sm font-semibold text-foreground">No articles found</p>
          <p className="text-xs mt-1">Try a different search query or request this standard above.</p>
        </Card>
      )}
    </div>
  );
}

export default function ReferencePage() {
  const { t, lang } = useTranslation('reference');
  const firestore = useFirestore();
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isRequestOpen, setIsRequestOpen] = useState(false);

  const sectionsQuery = useMemoFirebase(
    () => (firestore ? query(collection(firestore, 'reference_sections'), orderBy('order')) : null),
    [firestore]
  );
  const { data: sections, isLoading } = useCollection(sectionsQuery);

  if (isLoading) {
    return (
      <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 py-16 flex justify-center items-center">
        <Loader2 className="animate-spin h-10 w-10 text-primary" />
      </div>
    );
  }

  return (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-6 sm:space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Badge className="bg-primary/15 text-primary border-primary/30 text-xs font-semibold px-2.5 py-0.5">
              <Library className="w-3.5 h-3.5 mr-1 inline" /> Standards &amp; Datasheets
            </Badge>
          </div>
          <PageHeaderTitle className="text-xl sm:text-3xl font-bold tracking-tight">
            {t('title') || 'Engineering Reference Library'}
          </PageHeaderTitle>
          <PageHeaderDescription className="text-xs text-muted-foreground">
            {t('description') || 'Standard wiring tables, IP ratings, bolt torque specifications, and technical reference guides.'}
          </PageHeaderDescription>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Dialog open={isRequestOpen} onOpenChange={setIsRequestOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="text-xs h-8 sm:h-9 gap-1.5 rounded-full flex-1 sm:flex-none">
                <HelpCircle className="w-3.5 h-3.5" /> {t('requestButton') || 'Request Standard'}
              </Button>
            </DialogTrigger>
            <RequestDialog onOpenChange={setIsRequestOpen} />
          </Dialog>

          <Dialog open={isUploadOpen} onOpenChange={setIsUploadOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="text-xs h-8 sm:h-9 gap-1.5 rounded-full shadow-sm font-semibold flex-1 sm:flex-none">
                <FileUp className="w-3.5 h-3.5" /> {t('uploadButton') || 'Contribute Doc'}
              </Button>
            </DialogTrigger>
            {sections && <UploadDialog sections={sections} onOpenChange={setIsUploadOpen} />}
          </Dialog>
        </div>
      </div>

      {/* Main Tabs Layout */}
      {sections && sections.length > 0 ? (
        <Tabs defaultValue={sections[0].id} className="w-full space-y-4 sm:space-y-6">
          <div className="w-full overflow-x-auto pb-2 -mx-1 px-1">
            <TabsList className="flex w-max min-w-full sm:w-full h-auto p-1.5 bg-muted/60 rounded-2xl gap-1">
              {sections.map((section: any) => {
                const Icon = (LucideIcons as any)[section.icon] || FileText;
                const name = getI18nText(section.name, lang);
                return (
                  <TabsTrigger
                    key={section.id}
                    value={section.id}
                    className="flex items-center gap-2 py-2 px-3 sm:px-3.5 text-xs font-semibold rounded-xl whitespace-nowrap data-[state=active]:shadow-sm"
                  >
                    <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    <span>{name}</span>
                  </TabsTrigger>
                );
              })}
            </TabsList>
          </div>

          {sections.map((section: any) => (
            <TabsContent key={section.id} value={section.id}>
              <ReferenceSectionContent section={section} />
            </TabsContent>
          ))}
        </Tabs>
      ) : (
        <Card className="glass-panel text-center py-16 text-muted-foreground">
          <Library className="w-12 h-12 mx-auto mb-3 opacity-30 text-primary" />
          <p className="text-base font-semibold text-foreground">{t('noContent') || 'Reference Library is Initializing'}</p>
          <p className="text-xs mt-1">Sections and engineering datasheets are being indexed.</p>
        </Card>
      )}
    </div>
  );
}
