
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
import { Ruler } from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';
import { ToolHelpBanner } from '@/components/tool-help-banner';

const formSchema = z.object({
  d1: z.coerce.number().positive(),
  d2: z.coerce.number().positive(),
  c: z.coerce.number().positive(),
});

export default function BeltLengthCalculatorPage() {
  const { t } = useTranslation('tools');
  const [result, setResult] = useState<number | null>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
        d1: '' as any,
        d2: '' as any,
        c: '' as any,
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    const { d1, d2, c } = values;
    const length = 2 * c + 1.57 * (d1 + d2) + (Math.pow(d2 - d1, 2)) / (4 * c);
    setResult(length);
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <PageHeader>
        <PageHeaderTitle>
          <Ruler className="w-8 h-8 mr-2 inline-block" />
          {t('beltLengthCalculator.title')}
        </PageHeaderTitle>
        <PageHeaderDescription>{t('beltLengthCalculator.description')}</PageHeaderDescription>
      </PageHeader>

      <ToolHelpBanner
        toolKey="beltLength"
        badge="V-Belt &amp; Timing Belt Sizing"
        standards={["ISO 4184", "RMA / MPTA Standards"]}
        howItWorks="A continuous power transmission belt spans two rotating sheaves. Total pitch length (L) comprises both straight tangent spans plus the arc-of-contact wrap angles around the driver (D₁) and driven (D₂) pitch diameters."
        howToUse={[
          "Enter Driver Sheave Pitch Diameter D1 (mm or inches).",
          "Enter Driven Sheave Pitch Diameter D2 (mm or inches).",
          "Enter Center-to-Center shaft distance C (same units).",
          "Click Calculate to derive total pitch belt length."
        ]}
        formula="L ≈ 2·C + (π/2)·(D₁ + D₂) + (D₂ - D₁)² / (4·C)"
        tips={[
          "Ensure all dimensions (D1, D2, C) use the same units (all mm or all inches).",
          "Use the pitch datum diameter, not the outer physical sheave flange diameter."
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
                name="d1"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('beltLengthCalculator.pulley1Diameter')}</FormLabel>
                    <FormControl><Input type="number" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="d2"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('beltLengthCalculator.pulley2Diameter')}</FormLabel>
                    <FormControl><Input type="number" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="c"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('beltLengthCalculator.centerDistance')}</FormLabel>
                    <FormControl><Input type="number" {...field} /></FormControl>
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
                    <CardTitle>{t('beltLengthCalculator.beltLength')}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold text-primary">{result.toFixed(3)}</p>
                  </CardContent>
                </Card>
              )}
            </CardFooter>
          </form>
        </Form>
      </Card>
    </div>
  );
}
