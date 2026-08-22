
'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RotateCw, ArrowRightLeft } from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';
import { Button } from '@/components/ui/button';
import { ToolHelpBanner } from '@/components/tool-help-banner';

const factors: Record<string, number> = {
  'Nm': 1,
  'lbf·ft': 0.73756,
  'kgf·m': 0.10197,
};

const units = Object.keys(factors);

const formSchema = z.object({
  value: z.coerce.number(),
  fromUnit: z.string(),
  toUnit: z.string(),
});

export default function TorqueConverterPage() {
  const { t } = useTranslation('tools');
  const [result, setResult] = useState<number | null>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      value: 1,
      fromUnit: 'Nm',
      toUnit: 'lbf·ft',
    },
  });

  const { watch, setValue } = form;
  const fromUnit = watch('fromUnit');
  const toUnit = watch('toUnit');
  const inputValue = watch('value');

  useEffect(() => {
    const { value, fromUnit, toUnit } = form.getValues();
    if (isNaN(value)) return;
    
    const baseValue = value / factors[fromUnit];
    const convertedValue = baseValue * factors[toUnit];
    setResult(convertedValue);
  }, [inputValue, fromUnit, toUnit, form]);
  
  function handleSwap() {
    const currentFrom = fromUnit;
    const currentTo = toUnit;
    setValue('fromUnit', currentTo);
    setValue('toUnit', currentFrom);
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <PageHeader>
        <PageHeaderTitle>
          <RotateCw className="w-8 h-8 mr-2 inline-block" />
          {t('torqueConverter.title')}
        </PageHeaderTitle>
        <PageHeaderDescription>{t('torqueConverter.description')}</PageHeaderDescription>
      </PageHeader>

      <ToolHelpBanner
        toolKey="torqueConverter"
        badge="Rotational Moment &amp; Torque"
        standards={["ISO 80000-4", "ASME B107"]}
        howItWorks="Torque (moment of force, τ = F × r) measures rotational force acting at a radial distance from a shaft axis. This converter scales between SI Newton-meters (Nm), US Pound-force feet (lbf·ft), and Kilogram-force meters (kgf·m)."
        howToUse={[
          "Enter the torque value in the input field.",
          "Select the source unit (Nm, lbf·ft, or kgf·m).",
          "Select the destination unit to view converted torque.",
          "Use the Swap button (⇄) to reverse conversion directions."
        ]}
        formula="1 Nm = 0.73756 lbf·ft = 0.10197 kgf·m  |  1 lbf·ft = 1.35582 Nm"
        tips={[
          "Always confirm torque wrench calibration units before tightening critical flanges and motor mount bolts.",
          "Electric motor shaft torque is related to power by: Torque (Nm) = (9550 × Power_kW) / RPM."
        ]}
      />

      <Card>
        <CardHeader>
          <CardTitle>{t('unitConverter.category')}</CardTitle>
        </CardHeader>
        <CardContent>
        <Form {...form}>
            <form className="flex flex-col sm:flex-row items-center gap-4">
              <FormField
                  control={form.control}
                  name="value"
                  render={({ field }) => (
                  <FormItem className="flex-1 w-full"><FormLabel>{t('torqueConverter.value')}</FormLabel><FormControl><Input type="number" {...field} /></FormControl></FormItem>
                  )}
              />
              <FormField
                  control={form.control}
                  name="fromUnit"
                  render={({ field }) => (
                  <FormItem className="w-full sm:w-auto"><FormLabel>{t('torqueConverter.fromUnit')}</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl><SelectTrigger className="w-full sm:w-[120px]"><SelectValue /></SelectTrigger></FormControl>
                      <SelectContent>{units.map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}</SelectContent>
                      </Select>
                  </FormItem>
                  )}
              />
              <div className="pt-6">
                  <Button type="button" variant="ghost" size="icon" onClick={handleSwap}>
                    <ArrowRightLeft className="w-6 h-6 text-muted-foreground"/>
                  </Button>
              </div>
              <div className="flex-1 w-full">
                <FormLabel>{t('torqueConverter.result')}</FormLabel>
                <div className="mt-2 text-3xl font-bold text-primary break-all">
                  {result !== null ? result.toLocaleString(undefined, { maximumFractionDigits: 4}) : '-'}
                </div>
              </div>

              <FormField
                control={form.control}
                name="toUnit"
                render={({ field }) => (
                   <FormItem className="w-full sm:w-auto"><FormLabel>{t('torqueConverter.toUnit')}</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                       <FormControl><SelectTrigger className="w-full sm:w-[120px]"><SelectValue /></SelectTrigger></FormControl>
                       <SelectContent>{units.map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}</SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
            </form>
        </Form>
        </CardContent>
      </Card>
    </div>
  );
}
