'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Scaling, ChevronsRight, Crown, Loader2, AlertTriangle } from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useUserRole } from '@/hooks/useUserRole';
import Link from 'next/link';
import { ToolHelpBanner } from '@/components/tool-help-banner';

const formSchema = z.object({
  realPower: z.coerce.number().positive(),
  currentPowerFactor: z.coerce.number().min(0).max(1),
  targetPowerFactor: z.coerce.number().min(0).max(1),
}).refine(data => data.targetPowerFactor > data.currentPowerFactor, {
  message: "Target PF must be higher than current PF",
  path: ["targetPowerFactor"],
});

export default function PowerFactorPage() {
  const { t } = useTranslation('tools');
  const [result, setResult] = useState<number | null>(null);
  const { isPremium, isLoading } = useUserRole();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      currentPowerFactor: 0.7,
      targetPowerFactor: 0.95,
      realPower: '' as any,
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    const { realPower, currentPowerFactor, targetPowerFactor } = values;
    
    const initialAngle = Math.acos(currentPowerFactor);
    const targetAngle = Math.acos(targetPowerFactor);

    const initialKVAR = realPower * Math.tan(initialAngle);
    const targetKVAR = realPower * Math.tan(targetAngle);

    const requiredKVAR = initialKVAR - targetKVAR;

    setResult(requiredKVAR);
  }

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8 flex justify-center items-center h-96">
        <Loader2 className="animate-spin h-10 w-10" />
      </div>
    );
  }

  if (!isPremium) {
    return (
       <div className="container mx-auto px-4 py-8">
        <PageHeader>
          <PageHeaderTitle><Scaling className="w-8 h-8 mr-2 inline-block" /> {t('powerFactor.title')}</PageHeaderTitle>
          <PageHeaderDescription>{t('powerFactor.description')}</PageHeaderDescription>
        </PageHeader>
        <Alert variant="destructive">
          <Crown className="h-4 w-4" />
          <AlertTitle>This is a Mate+ Premium Feature</AlertTitle>
          <AlertDescription>
            This tool is exclusive to Mate+ subscribers. Your current plan does not include access.
            <Button asChild className="mt-4">
              <Link href="/subscription">Upgrade to Mate+</Link>
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <PageHeader>
        <PageHeaderTitle>
          <Scaling className="w-8 h-8 mr-2 inline-block" />
          {t('powerFactor.title')}
        </PageHeaderTitle>
        <PageHeaderDescription>{t('powerFactor.description')}</PageHeaderDescription>
      </PageHeader>

      <ToolHelpBanner
        toolKey="powerFactor"
        badge="PFC Capacitor Sizing"
        standards={["IEEE 1459", "IEC 61921"]}
        howItWorks="Inductive loads (motors and transformers) demand reactive magnetizing power (kVAR) that lags voltage. Power Factor Correction (PFC) calculates the exact capacitance rating (kVAR) needed to supply this reactive flux locally, eliminating utility penalty surcharges and reducing distribution conductor I²R heating."
        howToUse={[
          "Enter total plant or feeder Real Active Power in kW.",
          "Enter the measured Current Power Factor (e.g., 0.70 to 0.85).",
          "Specify the desired Target Power Factor (typically 0.95 to 0.98).",
          "Click Calculate to derive the exact capacitor bank size in kVAR."
        ]}
        formula="Q_comp (kVAR) = P_kW × [tan(arccos(PF_current)) - tan(arccos(PF_target))]"
        tips={[
          "Targeting 0.95–0.98 PF is ideal; never overcompensate past 1.0 (leading PF), which causes grid overvoltage resonance.",
          "If harmonics (THD-V > 5%) or VFDs exist, install detuned harmonic blocking reactors with capacitor banks."
        ]}
      />

      <Card>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <CardHeader>
              <CardTitle>{t('inputParameters')}</CardTitle>
            </CardHeader>
            <CardContent className="grid sm:grid-cols-3 gap-6">
              <FormField
                control={form.control}
                name="realPower"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('powerFactor.realPower')}</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="e.g., 100" {...field} value={field.value ?? ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
               <FormField
                control={form.control}
                name="currentPowerFactor"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('powerFactor.currentPf')}</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" placeholder="e.g., 0.70" {...field} value={field.value ?? ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="targetPowerFactor"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('powerFactor.targetPf')}</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" placeholder="e.g., 0.95" {...field} value={field.value ?? ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
            <CardFooter className="flex-col items-start gap-4">
              <Button type="submit">{t('calculate')}</Button>
              {result !== null && (
                <Card className="w-full bg-muted/50">
                  <CardHeader>
                    <CardTitle>{t('result')}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <p className="text-2xl font-bold flex items-center">
                      {t('powerFactor.requiredKvar')}
                      <ChevronsRight className="w-6 h-6 mx-2" />
                      <span className="text-primary">{result.toFixed(2)} kVAR</span>
                    </p>
                  </CardContent>
                </Card>
              )}
               <Alert>
                  <AlertTriangle className="h-4 w-4" />
                  <AlertTitle>{t('disclaimer')}</AlertTitle>
                  <AlertDescription>{t('powerFactor.disclaimer')}</AlertDescription>
                </Alert>
            </CardFooter>
          </form>
        </Form>
      </Card>
    </div>
  );
}
