
'use client';

import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { Book, CircuitBoard, Shield, Key, Wrench, Library, FileText, Search } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useTranslation } from "@/hooks/use-translation";
import { Input } from "@/components/ui/input";

export default function ReferencePage() {
  const { t } = useTranslation('reference');

  const sections = ['electrical', 'plc', 'safety', 'mechanical', 'manuals', 'technicals'];
  const icons: { [key: string]: React.ElementType } = {
    electrical: CircuitBoard,
    plc: Key,
    safety: Shield,
    mechanical: Wrench,
    manuals: Library,
    technicals: FileText,
  };

  const getSectionItems = (section: string) => {
    // This assumes items are named item1_title, item1_content, etc. in the JSON
    const items = [];
    let i = 1;
    while (true) {
      const titleKey = `items.${section}.item${i}_title`;
      const contentKey = `items.${section}.item${i}_content`;
      const title = t(titleKey);
      const content = t(contentKey);
      
      // If the key is returned, it means the translation was not found.
      if (title === `reference.${titleKey}` || content === `reference.${contentKey}`) {
        break;
      }
      items.push({ title, content });
      i++;
    }
    return items;
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <PageHeader>
        <PageHeaderTitle>
          <Book className="w-8 h-8 mr-2 inline-block" />
          {t('title')}
        </PageHeaderTitle>
        <PageHeaderDescription>{t('description')}</PageHeaderDescription>
      </PageHeader>
      
      <Tabs defaultValue="electrical" className="w-full">
        <TabsList className="grid w-full grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
          {sections.map(section => {
            const Icon = icons[section];
            return (
              <TabsTrigger key={section} value={section}>
                <Icon className="mr-2" /> {t(`tabs.${section}`)}
              </TabsTrigger>
            );
          })}
        </TabsList>
        {sections.map(section => (
          <TabsContent key={section} value={section} className="mt-6">
            <h2 className="text-2xl font-headline mb-2">{t(`items.${section}.title`)}</h2>
            <p className="text-muted-foreground mb-4">{t(`items.${section}.content`)}</p>
            {section === 'manuals' || section === 'technicals' ? (
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input placeholder={t(`items.${section}.searchPlaceholder`)} className="pl-10" />
              </div>
            ) : (
              <Accordion type="single" collapsible className="w-full">
                {getSectionItems(section).map((item, index) => (
                  <AccordionItem value={`item-${index}`} key={index}>
                    <AccordionTrigger>{item.title}</AccordionTrigger>
                    <AccordionContent><p className="whitespace-pre-wrap">{item.content}</p></AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
