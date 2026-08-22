
'use client';

import { useState, useMemo, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Repeat, ChevronsRight, ArrowRightLeft } from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';
import { Label } from '@/components/ui/label';
import { ToolHelpBanner } from '@/components/tool-help-banner';

// Base units: length(m), pressure(Pa), area(m^2), volume(m^3), speed(m/s), mass(kg), power(W), flow(m^3/s)
const factors = {
    length: { m: 1, ft: 3.28084, in: 39.3701, km: 0.001, mi: 0.000621371, yd: 1.09361, cm: 100, mm: 1000 },
    pressure: { Pa: 1, psi: 0.000145038, bar: 0.00001, atm: 0.00000986923, kPa: 0.001, MPa: 0.000001 },
    area: { 'm²': 1, 'ft²': 10.7639, 'in²': 1550, acre: 0.000247105 },
    volume: { 'm³': 1, L: 1000, 'gal (US)': 264.172 },
    speed: { 'm/s': 1, 'km/h': 3.6, mph: 2.23694, 'ft/s': 3.28084 },
    mass: { kg: 1, g: 1000, lb: 2.20462, oz: 35.274, tonne: 0.001 },
    power: { W: 1, kW: 0.001, 'hp (mech)': 0.00134102, 'BTU/min': 0.056869 },
    flow: { 'm³/s': 1, 'L/s': 1000, 'gpm (US)': 15850.3, cfm: 2118.88 },
    temperature: {}, // Handled separately
};


const categories = ['length', 'area', 'volume', 'mass', 'speed', 'pressure', 'temperature', 'power', 'flow'];
const units: {[key: string]: string[]} = {
    length: ['m', 'ft', 'in', 'km', 'mi', 'yd', 'cm', 'mm'],
    pressure: ['Pa', 'kPa', 'MPa', 'psi', 'bar', 'atm'],
    area: ['m²', 'ft²', 'in²', 'acre'],
    volume: ['m³', 'L', 'gal (US)'],
    speed: ['m/s', 'km/h', 'mph', 'ft/s'],
    mass: ['kg', 'g', 'lb', 'oz', 'tonne'],
    power: ['W', 'kW', 'hp (mech)', 'BTU/min'],
    flow: ['m³/s', 'L/s', 'gpm (US)', 'cfm'],
    temperature: ['°C', '°F', 'K'],
};

const formSchema = z.object({
  category: z.string(),
  inputValue: z.coerce.number(),
  fromUnit: z.string(),
  toUnit: z.string(),
});

export default function UnitConverterPage() {
  const { t } = useTranslation('tools');
  const [result, setResult] = useState<number | null>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      category: 'length',
      inputValue: 1,
      fromUnit: 'm',
      toUnit: 'ft',
    },
  });

  const { watch, setValue, trigger } = form;
  const category = watch('category');
  const fromUnit = watch('fromUnit');
  const toUnit = watch('toUnit');
  const inputValue = watch('inputValue');

  const availableUnits = useMemo(() => {
    return units[category] || [];
  }, [category]);

  useEffect(() => {
    setValue('fromUnit', availableUnits[0]);
    setValue('toUnit', availableUnits[1] || availableUnits[0]);
    setResult(null);
  }, [category, availableUnits, setValue]);

  const calculateConversion = (values: z.infer<typeof formSchema>) => {
    const { inputValue, fromUnit, toUnit, category } = values;
    if (fromUnit === toUnit) {
      setResult(inputValue);
      return;
    }

    let convertedValue;
    if (category === 'temperature') {
      if (fromUnit === '°C' && toUnit === '°F') convertedValue = (inputValue * 9/5) + 32;
      else if (fromUnit === '°F' && toUnit === '°C') convertedValue = (inputValue - 32) * 5/9;
      else if (fromUnit === '°C' && toUnit === 'K') convertedValue = inputValue + 273.15;
      else if (fromUnit === 'K' && toUnit === '°C') convertedValue = inputValue - 273.15;
      else if (fromUnit === '°F' && toUnit === 'K') convertedValue = (inputValue - 32) * 5/9 + 273.15;
      else if (fromUnit === 'K' && toUnit === '°F') convertedValue = (inputValue - 273.15) * 9/5 + 32;
      else convertedValue = inputValue; // F->F, K->K etc
    } else {
      const categoryFactors = factors[category as keyof typeof factors];
      // @ts-ignore
      const baseValue = inputValue / categoryFactors[fromUnit];
      // @ts-ignore
      convertedValue = baseValue * categoryFactors[toUnit];
    }
    setResult(convertedValue || null);
  }

  useEffect(() => {
    calculateConversion(form.getValues());
  }, [inputValue, fromUnit, toUnit, category]);

  function onSubmit(values: z.infer<typeof formSchema>) {
    calculateConversion(values);
  }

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
          <Repeat className="w-8 h-8 mr-2 inline-block" />
          {t('unitConverter.title')}
        </PageHeaderTitle>
        <PageHeaderDescription>{t('unitConverter.description')}</PageHeaderDescription>
      </PageHeader>

      <ToolHelpBanner
        toolKey="unitConverter"
        badge="SI &amp; Imperial Scaling"
        standards={["NIST SP 811", "ISO 80000"]}
        howItWorks="Engineering analysis requires exact scaling between Metric SI and US Customary units. This tool computes conversions for Length, Pressure, Area, Volume, Velocity, Mass, Power, Volumetric Flow, and Thermodynamic Temperature."
        howToUse={[
          "Select the physical Dimension Category (e.g. Pressure, Flow, Power).",
          "Type the numerical value in the Input field.",
          "Select the source ('From') and target ('To') units.",
          "Use the Swap button (⇄) to invert conversion direction at any time."
        ]}
        formula="V_target = (V_source / Factor_source) × Factor_target  |  °F = (°C × 9/5) + 32  |  K = °C + 273.15"
        tips={[
          "1 bar = 100 kPa = 14.504 psi | 1 kW = 1.341 hp | 1 m³/h = 4.403 GPM.",
          "Verify whether gauge pressure (psig) or absolute pressure (psia) is needed in thermodynamic calculations."
        ]}
      />

      <Card>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <CardHeader>
               <FormField
                control={form.control}
                name="category"
                render={({ field }) => (
                  <FormItem className="max-w-xs">
                    <FormLabel>{t('unitConverter.category')}</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {categories.map(cat => <SelectItem key={cat} value={cat}>{t(`unitConverter.categories.${cat}`)}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
            </CardHeader>
            <CardContent className="flex flex-col sm:flex-row items-center gap-4">
               <FormField
                control={form.control}
                name="inputValue"
                render={({ field }) => (
                  <FormItem className="flex-1 w-full"><FormLabel>{t('unitConverter.from')}</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? ''} /></FormControl></FormItem>
                )}
              />
               <FormField
                control={form.control}
                name="fromUnit"
                render={({ field }) => (
                  <FormItem className="w-full sm:w-auto"><FormLabel>&nbsp;</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl><SelectTrigger className="w-full sm:w-[120px]"><SelectValue /></SelectTrigger></FormControl>
                      <SelectContent>{availableUnits.map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}</SelectContent>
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
                <Label>{t('unitConverter.to')}</Label>
                <div className="mt-2 text-3xl font-bold text-primary break-all">
                  {result !== null ? result.toLocaleString(undefined, { maximumFractionDigits: 4}) : '-'}
                </div>
              </div>

              <FormField
                control={form.control}
                name="toUnit"
                render={({ field }) => (
                   <FormItem className="w-full sm:w-auto"><FormLabel>&nbsp;</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                       <FormControl><SelectTrigger className="w-full sm:w-[120px]"><SelectValue /></SelectTrigger></FormControl>
                       <SelectContent>{availableUnits.map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}</SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
            </CardContent>
            <CardFooter>
                 {result !== null && (
                     <p className="text-sm text-muted-foreground">
                        {form.getValues('inputValue')} {form.getValues('fromUnit')} = {result.toLocaleString(undefined, { maximumFractionDigits: 6})} {form.getValues('toUnit')}
                    </p>
                 )}
            </CardFooter>
          </form>
        </Form>
      </Card>
    </div>
  );
}
