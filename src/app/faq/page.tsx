
'use client';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useTranslation } from "@/hooks/use-translation";
import { HelpCircle } from "lucide-react";

export default function FaqPage() {
    const { t } = useTranslation('faq');

    const faqItems = [
        {
            question: t('q1_question'),
            answer: t('q1_answer')
        },
        {
            question: t('q2_question'),
            answer: t('q2_answer')
        },
        {
            question: t('q3_question'),
            answer: t('q3_answer')
        },
        {
            question: t('q4_question'),
            answer: t('q4_answer')
        },
        {
            question: t('q5_question'),
            answer: t('q5_answer')
        },
        {
            question: t('q6_question'),
            answer: t('q6_answer')
        }
    ]

    return (
        <div className="container mx-auto px-4 py-8 max-w-4xl">
            <PageHeader>
                <PageHeaderTitle>
                    <HelpCircle className="w-8 h-8 mr-2 inline-block" />
                    {t('title')}
                </PageHeaderTitle>
                <PageHeaderDescription>
                    {t('description')}
                </PageHeaderDescription>
            </PageHeader>
            <Accordion type="single" collapsible className="w-full">
                {faqItems.map((item, index) => (
                    <AccordionItem value={`item-${index}`} key={index}>
                        <AccordionTrigger className="text-lg text-left">{item.question}</AccordionTrigger>
                        <AccordionContent>
                            <p className="text-muted-foreground">{item.answer}</p>
                        </AccordionContent>
                    </AccordionItem>
                ))}
          </Accordion>
        </div>
    );
}
