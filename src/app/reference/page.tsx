import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { Book, CircuitBoard, Shield, Key, Wrench } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { referenceLibrary } from "@/lib/placeholder-data";

export default function ReferencePage() {
  const { electrical, plc, safety, mechanical } = referenceLibrary;
  return (
    <div className="container mx-auto px-4 py-8">
      <PageHeader>
        <PageHeaderTitle>
          <Book className="w-8 h-8 mr-2 inline-block" />
          Reference Library
        </PageHeaderTitle>
        <PageHeaderDescription>Your offline-ready knowledge base for essential engineering data.</PageHeaderDescription>
      </PageHeader>
      
      <Tabs defaultValue="electrical" className="w-full">
        <TabsList className="grid w-full grid-cols-2 md:grid-cols-4">
          <TabsTrigger value="electrical"><CircuitBoard className="mr-2" /> Electrical</TabsTrigger>
          <TabsTrigger value="plc"><Key className="mr-2" /> PLC</TabsTrigger>
          <TabsTrigger value="safety"><Shield className="mr-2" /> Safety</TabsTrigger>
          <TabsTrigger value="mechanical"><Wrench className="mr-2" /> Mechanical</TabsTrigger>
        </TabsList>
        <TabsContent value="electrical" className="mt-6">
          <h2 className="text-2xl font-headline mb-2">{electrical.title}</h2>
          <p className="text-muted-foreground mb-4">{electrical.content}</p>
          <Accordion type="single" collapsible className="w-full">
            {electrical.items.map((item, index) => (
              <AccordionItem value={`item-${index}`} key={index}>
                <AccordionTrigger>{item.title}</AccordionTrigger>
                <AccordionContent><p className="whitespace-pre-wrap">{item.content}</p></AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </TabsContent>
        <TabsContent value="plc" className="mt-6">
          <h2 className="text-2xl font-headline mb-2">{plc.title}</h2>
          <p className="text-muted-foreground mb-4">{plc.content}</p>
          <Accordion type="single" collapsible className="w-full">
            {plc.items.map((item, index) => (
              <AccordionItem value={`item-${index}`} key={index}>
                <AccordionTrigger>{item.title}</AccordionTrigger>
                <AccordionContent><p className="whitespace-pre-wrap">{item.content}</p></AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </TabsContent>
        <TabsContent value="safety" className="mt-6">
          <h2 className="text-2xl font-headline mb-2">{safety.title}</h2>
          <p className="text-muted-foreground mb-4">{safety.content}</p>
          <Accordion type="single" collapsible className="w-full">
            {safety.items.map((item, index) => (
              <AccordionItem value={`item-${index}`} key={index}>
                <AccordionTrigger>{item.title}</AccordionTrigger>
                <AccordionContent><p className="whitespace-pre-wrap">{item.content}</p></AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </TabsContent>
        <TabsContent value="mechanical" className="mt-6">
          <h2 className="text-2xl font-headline mb-2">{mechanical.title}</h2>
          <p className="text-muted-foreground mb-4">{mechanical.content}</p>
          <Accordion type="single" collapsible className="w-full">
            {mechanical.items.map((item, index) => (
              <AccordionItem value={`item-${index}`} key={index}>
                <AccordionTrigger>{item.title}</AccordionTrigger>
                <AccordionContent><p className="whitespace-pre-wrap">{item.content}</p></AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </TabsContent>
      </Tabs>
    </div>
  );
}
