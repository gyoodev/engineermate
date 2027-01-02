'use client';

import React, { useState, useMemo } from 'react';
import { useMatePlusPricing } from '@/hooks/use-mate-plus-pricing';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useUiText, useTranslation } from "@/hooks/use-translation";
import { HelpCircle, Search, Sparkles, MessageSquare, ArrowRight, ShieldCheck, Crown } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Link from 'next/link';

export default function FaqPage() {
  const ui = useUiText();
  const { t } = useTranslation('faq');
  const { summary } = useMatePlusPricing();
  const [searchQuery, setSearchQuery] = useState('');

  const faqItems = useMemo(() => {
    return [
      { id: 'q1', question: t('q1_question'), answer: t('q1_answer'), tag: 'General' },
      { id: 'q2', question: t('q2_question'), answer: t('q2_answer'), tag: 'Pricing' },
      { id: 'q3', question: t('q3_question'), answer: [t('q3_answer'), summary].filter(Boolean).join(' '), tag: 'Mate+' },
      { id: 'q4', question: t('q4_question'), answer: t('q4_answer'), tag: 'Payments' },
      { id: 'q5', question: t('q5_question'), answer: t('q5_answer'), tag: 'AI Diagnostics' },
      { id: 'q6', question: t('q6_question'), answer: t('q6_answer'), tag: 'Engineering Standards' },
      { id: 'q7', question: t('q7_question'), answer: t('q7_answer'), tag: 'Billing' },
      { id: 'q8', question: t('q8_question'), answer: t('q8_answer'), tag: 'Community' },
      { id: 'q9', question: t('q9_question'), answer: t('q9_answer'), tag: 'Security' },
    ];
  }, [t, summary]);

  const filteredFaqs = useMemo(() => {
    if (!searchQuery.trim()) return faqItems;
    const q = searchQuery.toLowerCase().trim();
    return faqItems.filter(
      (item) =>
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.tag.toLowerCase().includes(q)
    );
  }, [faqItems, searchQuery]);

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl space-y-8">
      {/* Header Banner */}
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <Badge className="bg-primary/15 text-primary border-primary/30 text-xs font-semibold px-3 py-1 gap-1.5 mb-1">
          <HelpCircle className="w-3.5 h-3.5" /> {ui("Knowledge & Support Center")}
        </Badge>
        <PageHeaderTitle className="text-3xl sm:text-4xl font-bold tracking-tight">
          {t('title') || 'Frequently Asked Questions'}
        </PageHeaderTitle>
        <PageHeaderDescription className="text-xs sm:text-sm text-muted-foreground">
          {t('description') || 'Find answers to common questions about TechMate, Mate+ subscriptions, physical simulation tools, and payments.'}
        </PageHeaderDescription>
      </div>

      {/* Search Input */}
      <div className="relative max-w-lg mx-auto">
        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder={ui("Search questions by keyword (e.g., PayPal, Mate+, AI, standards)...")}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10 h-11 text-xs rounded-full bg-card/60 glass-panel shadow-sm"
        />
      </div>

      {/* Accordion FAQ List */}
      <Accordion type="single" collapsible className="w-full space-y-3">
        {filteredFaqs.map((item, index) => (
          <AccordionItem
            value={`item-${item.id}`}
            key={item.id}
            className="glass-card px-5 py-1 rounded-2xl border transition-all"
          >
            <AccordionTrigger className="text-sm sm:text-base font-semibold text-left hover:no-underline py-4">
              <div className="flex items-center gap-3 pr-4">
                <span className="text-primary font-mono text-xs font-bold">0{index + 1}.</span>
                <span>{item.question}</span>
              </div>
            </AccordionTrigger>
            <AccordionContent className="pb-4 pt-1">
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed pl-7">
                {item.answer}
              </p>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>

      {filteredFaqs.length === 0 && (
        <Card className="glass-panel text-center py-12 text-muted-foreground">
          <HelpCircle className="w-10 h-10 mx-auto mb-2 opacity-30 text-primary" />
          <p className="text-sm font-semibold text-foreground">{ui("No questions found")}</p>
          <p className="text-xs mt-1">{ui("Try a different search query or reach out to our community.")}</p>
        </Card>
      )}

      {/* Support / Community Prompt Card */}
      <Card className="border-role-mateplus/30 bg-role-mateplus/5 glass-card mt-8">
        <CardContent className="p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-role-mateplus/10 text-role-mateplus">
              <MessageSquare className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-foreground">{ui("Still have questions?")}</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                {ui("Join our peer engineering forum or explore the Mate+ subscription options.")}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button asChild variant="outline" size="sm" className="text-xs">
              <Link href="/community">{ui("Community Forum")}</Link>
            </Button>
            <Button asChild size="sm" className="bg-role-mateplus hover:bg-role-mateplus/90 text-white text-xs font-semibold">
              <Link href="/subscription">{ui("Mate+ Plans")}</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
