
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
import { Combine } from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';
import { ToolHelpBanner } from '@/components/tool-help-banner';

const formSchema = z.object({
  componentType: z.enum(['resistor', 'capacitor']),
  configuration: z.enum(['series', 'parallel']),
  values: z.string().min(1, 'Please enter at least one value.'),
});

export default function SeriesParallelCalculatorPage() {
  const { t } = useTranslation('tools');
  const [result, setResult] = useState<number | null>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      componentType: 'resistor',
      configuration: 'series',
      values: '',
    },
  });

  const { watch } = form;
  const componentType = watch('componentType');
  const configuration = watch('configuration');

  function onSubmit(data: z.infer<typeof formSchema>) {
    const values = data.values.split(',').map(v => parseFloat(v.trim())).filter(v => !isNaN(v) && v > 0);

    if (values.length === 0) {
      form.setError('values', { message: 'Please enter valid, positive numbers.' });
      return;
    }

    let total = 0;
    if (data.componentType === 'resistor') {
      if (data.configuration === 'series') {
        total = values.reduce((acc, val) => acc + val, 0);
      } else { // parallel
        total = 1 / values.reduce((acc, val) => acc + (1 / val), 0);
      }
    } else { // capacitor
      if (data.configuration === 'series') {
        total = 1 / values.reduce((acc, val) => acc + (1 / val), 0);
      } else { // parallel
        total = values.reduce((acc, val) => acc + val, 0);
      }
    }
    setResult(total);
  }

  const resultLabel = componentType === 'resistor' 
    ? t('seriesParallelCalculator.totalResistance')
    : t('seriesParallelCalculator.totalCapacitance');

  const resultUnit = componentType === 'resistor' ? 'Ω' : 'F';

  return (
    <div className="container mx-auto px-4 py-8">
      <PageHeader>
        <PageHeaderTitle>
          <Combine className="w-8 h-8 mr-2 inline-block" />
          {t('seriesParallelCalculator.title')}
        </PageHeaderTitle>
        <PageHeaderDescription>{t('seriesParallelCalculator.description')}</PageHeaderDescription>
      </PageHeader>

      <ToolHelpBanner
        toolKey="seriesParallel"
        badge="Circuit Network Analysis"
        standards={["Kirchhoff's Laws"]}
        howItWorks="Equivalent impedance depends on component physics: Resistors in series add directly (R_eq = ΣR_i) while in parallel their conductances add (1/R_eq = Σ(1/R_i)). Capacitors behave conversely: parallel capacitors add surface area directly (C_eq = ΣC_i), while series capacitors add reciprocally (1/C_eq = Σ(1/C_i))."
        howToUse={[
          "Choose the Component Type (Resistors or Capacitors).",
          "Select Circuit Configuration (Series or Parallel).",
          "Enter values separated by commas (e.g., 100, 220, 470).",
          "Click Calculate to derive the exact equivalent network value."
        ]}
        formula="Resistors: R_series = ΣR_i | 1/R_parallel = Σ(1/R_i)  ||  Capacitors: C_parallel = ΣC_i | 1/C_series = Σ(1/C_i)"
        tips={[
          "Ensure all input values use consistent units (e.g. all in Ohms, or all in µF).",
          "The equivalent resistance of any parallel combination is always strictly less than the smallest individual resistor."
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
                name="componentType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('seriesParallelCalculator.componentType')}</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                      <SelectContent>
                        <SelectItem value="resistor">{t('seriesParallelCalculator.resistor')}</SelectItem>
                        <SelectItem value="capacitor">{t('seriesParallelCalculator.capacitor')}</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="configuration"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('seriesParallelCalculator.configuration')}</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                      <SelectContent>
                        <SelectItem value="series">{t('seriesParallelCalculator.series')}</SelectItem>
                        <SelectItem value="parallel">{t('seriesParallelCalculator.parallel')}</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="values"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('seriesParallelCalculator.values')}</FormLabel>
                    <FormControl>
                      <Input placeholder={t('seriesParallelCalculator.valuesPlaceholder')} {...field} />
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
                    <CardTitle>{resultLabel}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold text-primary">{result.toFixed(2)} {resultUnit}</p>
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
