'use client';

import React from 'react';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { TermsContent } from "@/components/terms-content";
import { FileText, ShieldCheck, Scale, Clock } from "lucide-react";
import { useUiText, useTranslation } from "@/hooks/use-translation";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function TermsOfUsePage() {
  const ui = useUiText();
  const { t } = useTranslation('terms');
  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl space-y-6">
      <div className="text-center max-w-2xl mx-auto space-y-2 pb-2">
        <Badge className="bg-primary/15 text-primary border-primary/30 text-xs font-semibold px-3 py-1 gap-1.5 mb-1">
          <Scale className="w-3.5 h-3.5" /> {ui("Legal & Governance")}
        </Badge>
        <PageHeaderTitle className="text-3xl sm:text-4xl font-bold tracking-tight">
          {t('title') || 'Terms of Service & Usage'}
        </PageHeaderTitle>
        <PageHeaderDescription className="text-xs text-muted-foreground flex items-center justify-center gap-1.5">
          <Clock className="w-3 h-3 text-primary" /> {t('lastUpdated')}: {new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
        </PageHeaderDescription>
      </div>

      <Card className="glass-card p-6 md:p-8">
        <CardContent className="p-0">
          <TermsContent />
        </CardContent>
      </Card>
    </div>
  );
}
