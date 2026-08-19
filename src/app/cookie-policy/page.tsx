'use client';

import React from 'react';
import { PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { CookiesContent } from "@/components/cookies-content";
import { Cookie, Clock, ShieldCheck } from "lucide-react";
import { useTranslation } from "@/hooks/use-translation";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function CookiePolicyPage() {
  const { t } = useTranslation('cookies');

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl space-y-6">
      <div className="text-center max-w-2xl mx-auto space-y-2 pb-2">
        <Badge className="bg-primary/15 text-primary border-primary/30 text-xs font-semibold px-3 py-1 gap-1.5 mb-1">
          <Cookie className="w-3.5 h-3.5" /> {t('policy.badge') || 'Data Governance & Storage'}
        </Badge>
        <PageHeaderTitle className="text-3xl sm:text-4xl font-bold tracking-tight">
          {t('policy.title') || 'Cookie Policy'}
        </PageHeaderTitle>
        <PageHeaderDescription className="text-xs text-muted-foreground flex items-center justify-center gap-1.5">
          <Clock className="w-3 h-3 text-primary" /> {t('policy.lastUpdated') || 'Last Updated'}: {new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
        </PageHeaderDescription>
      </div>

      <Card className="glass-card p-6 md:p-8">
        <CardContent className="p-0">
          <CookiesContent />
        </CardContent>
      </Card>
    </div>
  );
}
