'use client';

import { useMemo, useState } from 'react';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { collection, query, orderBy, where, addDoc, serverTimestamp } from 'firebase/firestore';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { Book, CircuitBoard, Shield, Key, Wrench, Library, FileText, Search, Download, AlertTriangle, Upload, HelpCircle, FileUp } from "lucide-react";
import * as LucideIcons from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useTranslation } from "@/hooks/use-translation";
import { Input } from "@/components/ui/input";
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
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


const uploadSchema = z.object({
    title: z.string().min(5, 'Title must be at least 5 characters long.'),
    description: z.string().min(10, 'Please provide a brief description.'),
    categoryId: z.string({ required_error: 'Please select a category.' }),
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
            toast({ variant: "destructive", title: t('requestDialog.toast.authError') });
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
                title: t('requestDialog.toast.successTitle'),
                description: t('requestDialog.toast.successDescription'),
            });
            onOpenChange(false);
            form.reset();
        } catch (error: any) {
             toast({ variant: "destructive", title: t('requestDialog.toast.errorTitle'), description: error.message });
        } finally {
            setLoading(false);
        }
    }

    return (
         <DialogContent>
            <DialogHeader>
                <DialogTitle>{t('requestDialog.title')}</DialogTitle>
                <DialogDescription>{t('requestDialog.description')}</DialogDescription>
            </DialogHeader>
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField control={form.control} name="topic" render={({ field }) => (
                        <FormItem><FormLabel>{t('requestDialog.form.topic')}</FormLabel><FormControl><Input placeholder={t('requestDialog.form.topicPlaceholder')} {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="description" render={({ field }) => (
                        <FormItem><FormLabel>{t('requestDialog.form.description')}</FormLabel><FormControl><Textarea placeholder={t('requestDialog.form.descriptionPlaceholder')} rows={5} {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <Button type="submit" disabled={loading} className="w-full">
                        {loading ? <Loader2 className="animate-spin" /> : t('requestDialog.form.submit')}
                    </Button>
                </form>
            </Form>
        </DialogContent>
    );
}


function UploadDialog({ sections, onOpenChange }: { sections: any[], onOpenChange: (open: boolean) => void }) {
    const { t } = useTranslation('reference');
    const { user } = useUser();
    const { toast } = useToast();
    const [loading, setLoading] = useState(false);
    
    const form = useForm<z.infer<typeof uploadSchema>>({
        resolver: zodResolver(uploadSchema),
        defaultValues: { title: '', description: '' },
    });

    async function onSubmit(values: z.infer<typeof uploadSchema>) {
        if (!user) {
            toast({ variant: "destructive", title: "Authentication required" });
            return;
        }
        setLoading(true);
        // In a real application, you would handle file upload to Firebase Storage here
        // and then save the metadata to a 'pending_uploads' collection in Firestore.
        setTimeout(() => {
            console.log("Simulating upload:", values);
            toast({
                title: t('uploadDialog.toast.successTitle'),
                description: t('uploadDialog.toast.successDescription'),
            });
            setLoading(false);
            onOpenChange(false);
            form.reset();
        }, 1500);
    }
    
    return (
        <DialogContent>
            <DialogHeader>
                <DialogTitle>{t('uploadDialog.title')}</DialogTitle>
                <DialogDescription>{t('uploadDialog.description')}</DialogDescription>
            </DialogHeader>
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField control={form.control} name="title" render={({ field }) => (
                        <FormItem><FormLabel>{t('uploadDialog.form.title')}</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                     <FormField control={form.control} name="categoryId" render={({ field }) => (
                        <FormItem><FormLabel>{t('uploadDialog.form.category')}</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl><SelectTrigger><SelectValue placeholder={t('uploadDialog.form.categoryPlaceholder')} /></SelectTrigger></FormControl>
                                <SelectContent>
                                    {sections.map(section => (
                                        <SelectItem key={section.id} value={section.id}>{section.name.en || section.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        <FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="description" render={({ field }) => (
                        <FormItem><FormLabel>{t('uploadDialog.form.description')}</FormLabel><FormControl><Textarea placeholder={t('uploadDialog.form.descriptionPlaceholder')} {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormItem>
                        <FormLabel>{t('uploadDialog.form.file')}</FormLabel>
                        <FormControl><Input type="file" /></FormControl>
                        <FormMessage />
                    </FormItem>
                    <Button type="submit" disabled={loading} className="w-full">
                        {loading ? <Loader2 className="animate-spin" /> : t('uploadDialog.form.submit')}
                    </Button>
                </form>
            </Form>
        </DialogContent>
    );
}


function ArticleItem({ article }: { article: any }) {
    const { user } = useUser();
    const { lang } = useTranslation('reference');

    return (
        <AccordionItem value={article.id}>
            <AccordionTrigger>{article.title[lang] || article.title['en']}</AccordionTrigger>
            <AccordionContent className="space-y-4">
                <p className="whitespace-pre-wrap">{article.content[lang] || article.content['en']}</p>
                {article.fileId && (
                    user ? (
                        <Button asChild size="sm">
                            <Link href={`/api/download/${article.fileId}`} target="_blank">
                                <Download className="mr-2 h-4 w-4"/> Download Document
                            </Link>
                        </Button>
                    ) : (
                        <Alert variant="destructive">
                            <AlertTriangle className="h-4 w-4" />
                            <AlertDescription>
                                You must be logged in to download documents. <Link href="/login" className="font-bold underline">Login here</Link>.
                            </AlertDescription>
                        </Alert>
                    )
                )}
            </AccordionContent>
        </AccordionItem>
    )
}

function ReferenceSectionContent({ section }: { section: any }) {
    const firestore = useFirestore();
    const { t, lang } = useTranslation('reference');
    const [searchTerm, setSearchTerm] = useState('');

    const articlesQuery = useMemoFirebase(() => 
        firestore ? query(collection(firestore, `reference_sections/${section.id}/articles`), orderBy('order')) : null
    , [firestore, section.id]);
    const { data: articles, isLoading } = useCollection(articlesQuery);

    const filteredArticles = useMemo(() => {
        if (!articles) return [];
        if (!searchTerm) return articles;
        return articles.filter(article => 
            (article.title[lang] || article.title['en']).toLowerCase().includes(searchTerm.toLowerCase()) || 
            (article.content[lang] || article.content['en']).toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [articles, searchTerm, lang]);
    
    if (isLoading) {
        return <div className="flex justify-center p-8"><Loader2 className="animate-spin h-8 w-8"/></div>
    }
    
    const isSearchable = section.id === 'manuals' || section.id === 'technicals';
    
    return (
        <div>
            <h2 className="text-2xl font-headline mb-2">{section.name[lang] || section.name['en']}</h2>
            <p className="text-muted-foreground mb-4">{section.description[lang] || section.description['en']}</p>
            
            {isSearchable ? (
                <div className="relative mb-4">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input 
                        placeholder={t(`items.${section.id}.searchPlaceholder`)}
                        className="pl-10" 
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            ) : null}

            <Accordion type="single" collapsible className="w-full">
                {filteredArticles.map((item: any) => <ArticleItem key={item.id} article={item} />)}
            </Accordion>
        </div>
    );
}

export default function ReferencePage() {
  const { t, lang } = useTranslation('reference');
  const firestore = useFirestore();
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isRequestOpen, setIsRequestOpen] = useState(false);
  
  const sectionsQuery = useMemoFirebase(() => 
    firestore ? query(collection(firestore, 'reference_sections'), orderBy('order')) : null
  , [firestore]);
  const { data: sections, isLoading } = useCollection(sectionsQuery);

  if (isLoading) {
    return <div className="container mx-auto px-4 py-8 flex justify-center items-center"><Loader2 className="animate-spin h-10 w-10"/></div>
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <PageHeader>
        <div className='flex flex-col items-center justify-center gap-4 text-center'>
            <div>
                <PageHeaderTitle>
                <Book className="w-8 h-8 mr-2 inline-block" />
                {t('title')}
                </PageHeaderTitle>
                <PageHeaderDescription>{t('description')}</PageHeaderDescription>
            </div>
             <div className="flex flex-col sm:flex-row items-center justify-center gap-2">
                <Dialog open={isRequestOpen} onOpenChange={setIsRequestOpen}>
                    <DialogTrigger asChild>
                        <Button variant="outline"><HelpCircle className="mr-2 h-4 w-4"/> {t('requestButton')}</Button>
                    </DialogTrigger>
                    <RequestDialog onOpenChange={setIsRequestOpen} />
                </Dialog>
                <Dialog open={isUploadOpen} onOpenChange={setIsUploadOpen}>
                    <DialogTrigger asChild>
                        <Button><FileUp className="mr-2 h-4 w-4"/> {t('uploadButton')}</Button>
                    </DialogTrigger>
                    {sections && <UploadDialog sections={sections} onOpenChange={setIsUploadOpen} />}
                </Dialog>
            </div>
        </div>
      </PageHeader>
      
      {sections && sections.length > 0 ? (
        <Tabs defaultValue={sections[0].id} className="w-full">
            <TabsList className="grid w-full grid-cols-2 md:grid-cols-3 lg:grid-cols-6 h-auto">
            {sections.map(section => {
                const Icon = (LucideIcons as any)[section.icon] || FileText;
                return (
                <TabsTrigger key={section.id} value={section.id} className="flex-col h-16">
                    <Icon className="mb-1" /> 
                    <span className="truncate">{section.name[lang] || section.name['en']}</span>
                </TabsTrigger>
                );
            })}
            </TabsList>
            {sections.map(section => (
            <TabsContent key={section.id} value={section.id} className="mt-6">
                <ReferenceSectionContent section={section}/>
            </TabsContent>
            ))}
        </Tabs>
      ) : (
        <p className="text-center text-muted-foreground">{t('noContent')}</p>
      )}
    </div>
  );
}
