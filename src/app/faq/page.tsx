'use client';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { HelpCircle } from "lucide-react";

const faqItems = [
    {
        question: "What is EngineerMate?",
        answer: "EngineerMate is an all-in-one web application designed for electrical and maintenance engineers. It provides a suite of calculators, a reference library, maintenance utilities, and a community forum to help with daily engineering tasks."
    },
    {
        question: "Is EngineerMate free to use?",
        answer: "The basic features of EngineerMate, including most calculators and community access, are free. We offer a 'Mate+' premium subscription that unlocks advanced features, such as predictive maintenance AI and other specialized tools."
    },
    {
        question: "What kind of calculators are available?",
        answer: "We offer a wide range of calculators for electrical engineering (Ohm's Law, cable sizing, motor current), maintenance (belt & pulley speed, bearing life), and general conversions."
    },
    {
        question: "How does the Predictive Failure Analysis work?",
        answer: "Our AI-powered predictive maintenance tool analyzes runtime data you provide (like temperature, vibration, hours of operation) to identify which equipment is most likely to fail. This is a feature of our Mate+ subscription."
    },
    {
        question: "Can I use the app offline?",
        answer: "Yes, many of our features, including the calculators and the reference library, are designed to be accessible even when you don't have an internet connection, making it a reliable tool in the field."
    }
]

export default function FaqPage() {
    return (
        <div className="container mx-auto px-4 py-8 max-w-4xl">
            <PageHeader>
                <PageHeaderTitle>
                    <HelpCircle className="w-8 h-8 mr-2 inline-block" />
                    Frequently Asked Questions
                </PageHeaderTitle>
                <PageHeaderDescription>
                    Find answers to common questions about EngineerMate.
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
