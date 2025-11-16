
'use client';

import { useMemo, useState } from 'react';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { collection, query, orderBy, where } from 'firebase/firestore';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { Book, CircuitBoard, Shield, Key, Wrench, Library, FileText, Search, Download, AlertTriangle } from "lucide-react";
import * as LucideIcons from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useTranslation } from "@/hooks/use-translation";
import { Input } from "@/components/ui/input";
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Alert, AlertDescription } from '@/components/ui/alert';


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
        <PageHeaderTitle>
          <Book className="w-8 h-8 mr-2 inline-block" />
          {t('title')}
        </PageHeaderTitle>
        <PageHeaderDescription>{t('description')}</PageHeaderDescription>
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
