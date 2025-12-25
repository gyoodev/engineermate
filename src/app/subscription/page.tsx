
'use client';

import React, { Suspense } from 'react';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { Loader2, Crown, Wrench } from 'lucide-react';
import { useTranslation } from "@/hooks/use-translation";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";


function SubscriptionPageContent() {
  const { t } = useTranslation('subscription');

  return (
    <div className="container mx-auto px-4 py-8">
        <PageHeader>
            <PageHeaderTitle>
                <Crown className="w-8 h-8 mr-2 inline-block text-role-mateplus" />
                {t('title')}
            </PageHeaderTitle>
            <PageHeaderDescription>{t('description')}</PageHeaderDescription>
        </PageHeader>
        
        <Card className="max-w-xl mx-auto mt-8 text-center">
            <CardHeader>
                <div className="mx-auto bg-muted p-4 rounded-full w-fit">
                    <Wrench className="h-12 w-12 text-muted-foreground" />
                </div>
                <CardTitle className="pt-4">Feature Under Construction</CardTitle>
            </CardHeader>
            <CardContent>
                <p className="text-muted-foreground">
                    We are currently working on the subscriptions and payments system. Please check back later.
                </p>
            </CardContent>
        </Card>
    </div>
  );
}


export default function SubscriptionPage() {
    return (
        <Suspense fallback={
            <div className="container mx-auto px-4 py-8 flex justify-center items-center h-96">
                <Loader2 className="animate-spin h-10 w-10" />
            </div>
        }>
            <SubscriptionPageContent />
        </Suspense>
    )
}
