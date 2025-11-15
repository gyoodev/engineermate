
'use client';

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PlusCircle, FileText, Book } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { referenceLibrary } from '@/lib/placeholder-data';
import { useTranslation } from '@/hooks/use-translation';

export default function AdminContentPage() {
  const { electrical, plc, safety } = referenceLibrary;
  const { t } = useTranslation('admin');
  
  return (
    <Card>
        <CardHeader className="flex-row items-center justify-between">
            <div>
                <CardTitle>{t('content.title')}</CardTitle>
                <CardDescription>{t('content.description')}</CardDescription>
            </div>
            <Button size="sm"><PlusCircle className="mr-2"/> {t('content.addArticle')}</Button>
        </CardHeader>
        <CardContent>
            <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="electrical">
                    <AccordionTrigger>
                        <h3 className="text-lg font-semibold flex items-center"><FileText className="mr-2"/> {electrical.title}</h3>
                    </AccordionTrigger>
                    <AccordionContent className="pl-6">
                        <p className="text-muted-foreground mb-4">{electrical.content}</p>
                        <ul className="list-disc pl-5 space-y-2">
                            {electrical.items.map(item => <li key={item.title}>{item.title}</li>)}
                        </ul>
                         <div className="mt-4">
                            <Button variant="outline" size="sm">{t('content.editSection')}</Button>
                        </div>
                    </AccordionContent>
                </AccordionItem>
                 <AccordionItem value="plc">
                    <AccordionTrigger>
                        <h3 className="text-lg font-semibold flex items-center"><Book className="mr-2"/> {plc.title}</h3>
                    </AccordionTrigger>
                    <AccordionContent className="pl-6">
                        <p className="text-muted-foreground mb-4">{plc.content}</p>
                        <ul className="list-disc pl-5 space-y-2">
                            {plc.items.map(item => <li key={item.title}>{item.title}</li>)}
                        </ul>
                        <div className="mt-4">
                            <Button variant="outline" size="sm">{t('content.editSection')}</Button>
                        </div>
                    </AccordionContent>
                </AccordionItem>
                 <AccordionItem value="safety">
                    <AccordionTrigger>
                        <h3 className="text-lg font-semibold flex items-center"><FileText className="mr-2"/> {safety.title}</h3>
                    </AccordionTrigger>
                    <AccordionContent className="pl-6">
                        <p className="text-muted-foreground mb-4">{safety.content}</p>
                        <ul className="list-disc pl-5 space-y-2">
                            {safety.items.map(item => <li key={item.title}>{item.title}</li>)}
                        </ul>
                         <div className="mt-4">
                            <Button variant="outline" size="sm">{t('content.editSection')}</Button>
                        </div>
                    </AccordionContent>
                </AccordionItem>
            </Accordion>
        </CardContent>
    </Card>
  );
}
