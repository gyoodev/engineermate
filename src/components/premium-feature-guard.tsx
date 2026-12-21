'use client';

import { useUserRole } from '@/hooks/useUserRole';
import { Loader2, Crown, AlertTriangle } from 'lucide-react';
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import Link from 'next/link';
import { useTranslation } from "@/hooks/use-translation";

interface PremiumFeatureGuardProps {
  children: React.ReactNode;
  title?: string;
}

export function PremiumFeatureGuard({ children, title }: PremiumFeatureGuardProps) {
  const { isPremium, isLoading } = useUserRole();
  const { t } = useTranslation('mateplus');

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="animate-spin h-8 w-8 text-primary" />
      </div>
    );
  }

  if (!isPremium) {
    return (
      <Card className="mx-auto my-10 max-w-xl border-role-mateplus/20 bg-role-mateplus/5">
        <CardContent className="pt-6">
          <div className="flex flex-col items-center text-center space-y-4">
            <div className="p-3 bg-role-mateplus/10 rounded-full">
              <Crown className="w-12 h-12 text-role-mateplus" />
            </div>
            <div className="space-y-2">
              <h1 className="text-xl font-bold font-headline">{title || t('notSubscribedTitle') || 'Mate+'}</h1>
              <p className="text-muted-foreground max-w-md mx-auto">
                {t('notSubscribedDescription') || 'This tool requires Mate+.'}
              </p>
            </div>
            <Button asChild className="bg-role-mateplus hover:bg-role-mateplus/90 text-white">
              <Link href="/subscription">
                <Crown className="w-4 h-4 mr-2" />
                {t('upgradeButton') || 'Upgrade to Mate+'}
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return <>{children}</>;
}

import { Card, CardContent } from "@/components/ui/card";
