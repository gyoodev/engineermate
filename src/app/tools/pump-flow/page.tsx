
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
import { Droplets, ChevronsRight, Crown, Loader2, AlertTriangle } from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { PremiumFeatureGuard } from '@/components/premium-feature-guard';

const formSchema = z.object({
  flowRate: z.coerce.number().positive(),
  head: z.coerce.number().positive(),
  fluidDensity: z.coerce.number().positive(),
  pumpEfficiency: z.coerce.number().min(0).max(100),
});

export default function PumpFlowPage() {
  const { t } = useTranslation('tools');
  const [result, setResult] = useState<{ waterHP: number; brakeHP: number } | null>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      fluidDensity: 1000, // kg/m^3 for water
      pumpEfficiency: 75,
      flowRate: '' as any,
      head: '' as any,
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    const { flowRate, head, fluidDensity, pumpEfficiency } = values;
    const g = 9.81; // m/s^2
    const waterHP = (flowRate * head * fluidDensity * g) / 3.6e6;
    const brakeHP = waterHP / (pumpEfficiency / 100);
    setResult({ waterHP, brakeHP });
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <PageHeader>
        <PageHeaderTitle>
          <Droplets className="w-8 h-8 mr-2 inline-block" />
          {t('pumpFlow.title')}
        </PageHeaderTitle>
        <PageHeaderDescription>{t('pumpFlow.description')}</PageHeaderDescription>
      </PageHeader>

      <PremiumFeatureGuard>
        <Card>
            <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
                <CardHeader>
                <CardTitle>{t('inputParameters')}</CardTitle>
                </CardHeader>
                <CardContent className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <FormField
                    control={form.control}
                    name="flowRate"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>{t('pumpFlow.flowRate')}</FormLabel>
                        <FormControl>
                        <Input type="number" placeholder="e.g., 100" {...field} value={field.value ?? ''} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="head"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>{t('pumpFlow.head')}</FormLabel>
                        <FormControl>
                        <Input type="number" placeholder="e.g., 50" {...field} value={field.value ?? ''} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="fluidDensity"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>{t('pumpFlow.fluidDensity')}</FormLabel>
                        <FormControl>
                        <Input type="number" placeholder="e.g., 1000" {...field} value={field.value ?? ''} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="pumpEfficiency"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>{t('pumpFlow.pumpEfficiency')}</FormLabel>
                        <FormControl>
                        <Input type="number" placeholder="e.g., 75" {...field} value={field.value ?? ''} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                </CardContent>
                <CardFooter className="flex-col items-start gap-4">
                <Button type="submit">{t('calculate')}</Button>
                {result && (
                    <Card className="w-full bg-muted/50">
                    <CardHeader>
                        <CardTitle>{t('result')}</CardTitle>
                    </CardHeader>
                    <CardContent className="grid sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <h3 className="font-semibold">{t('pumpFlow.waterHorsepower')}</h3>
                            <p className="text-2xl font-bold text-primary">{result.waterHP.toFixed(2)} kW</p>
                        </div>
                        <div className="space-y-2">
                            <h3 className="font-semibold">{t('pumpFlow.brakeHorsepower')}</h3>
                            <p className="text-2xl font-bold text-primary">{result.brakeHP.toFixed(2)} kW</p>
                        </div>
                    </CardContent>
                    </Card>
                )}
                <Alert>
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>{t('disclaimer')}</AlertTitle>
                    <AlertDescription>{t('pumpFlow.disclaimer')}</AlertDescription>
                    </Alert>
                </CardFooter>
            </form>
            </Form>
        </Card>
      </PremiumFeatureGuard>
    </div>
  );
}
