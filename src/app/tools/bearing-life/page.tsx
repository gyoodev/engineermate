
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CircleDot, ChevronsRight, Crown, Loader2 } from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';
import { PremiumFeatureGuard } from '@/components/premium-feature-guard';

const formSchema = z.object({
  dynamicLoadRating: z.coerce.number().positive(),
  equivalentDynamicLoad: z.coerce.number().positive(),
  speed: z.coerce.number().positive(),
  bearingType: z.enum(['ball', 'roller']),
});

export default function BearingLifePage() {
  const { t } = useTranslation('tools');
  const [l10LifeHours, setL10LifeHours] = useState<number | null>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      bearingType: 'ball',
      dynamicLoadRating: '' as any,
      equivalentDynamicLoad: '' as any,
      speed: '' as any,
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    const { dynamicLoadRating, equivalentDynamicLoad, speed, bearingType } = values;
    const p = bearingType === 'ball' ? 3 : 10 / 3;
    const l10Revolutions = Math.pow((dynamicLoadRating / equivalentDynamicLoad), p) * 1_000_000;
    const l10Hours = l10Revolutions / (speed * 60);
    setL10LifeHours(l10Hours);
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <PageHeader>
        <PageHeaderTitle>
          <CircleDot className="w-8 h-8 mr-2 inline-block" />
          {t('bearingLife.title')}
        </PageHeaderTitle>
        <PageHeaderDescription>{t('bearingLife.description')}</PageHeaderDescription>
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
                    name="dynamicLoadRating"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>{t('bearingLife.dynamicLoadRating')}</FormLabel>
                        <FormControl>
                        <Input type="number" placeholder="e.g., 50000" {...field} value={field.value ?? ''} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="equivalentDynamicLoad"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>{t('bearingLife.equivalentDynamicLoad')}</FormLabel>
                        <FormControl>
                        <Input type="number" placeholder="e.g., 5000" {...field} value={field.value ?? ''} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="speed"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>{t('bearingLife.speed')}</FormLabel>
                        <FormControl>
                        <Input type="number" placeholder="e.g., 1750" {...field} value={field.value ?? ''} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="bearingType"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>{t('bearingLife.bearingType')}</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                            <SelectTrigger>
                            <SelectValue placeholder="Select bearing type" />
                            </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                            <SelectItem value="ball">{t('bearingLife.ballBearing')}</SelectItem>
                            <SelectItem value="roller">{t('bearingLife.rollerBearing')}</SelectItem>
                        </SelectContent>
                        </Select>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                </CardContent>
                <CardFooter className="flex-col items-start gap-4">
                <Button type="submit">{t('calculate')}</Button>
                {l10LifeHours !== null && (
                    <Card className="w-full bg-muted/50">
                    <CardHeader>
                        <CardTitle>{t('result')}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-2xl font-bold flex items-center">
                        {t('bearingLife.l10Life')}
                        <ChevronsRight className="w-6 h-6 mx-2" />
                        <span className="text-primary">{l10LifeHours.toLocaleString(undefined, { maximumFractionDigits: 0 })} {t('hours')}</span>
                        </p>
                    </CardContent>
                    </Card>
                )}
                </CardFooter>
            </form>
            </Form>
        </Card>
      </PremiumFeatureGuard>
    </div>
  );
}
