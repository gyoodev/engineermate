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

// Conversion factors relative to a base unit for each category
const factors = {
    length: { m: 1, ft: 3.28084, in: 39.3701 },
    pressure: { Pa: 1, psi: 0.000145038, bar: 0.00001 },
    temperature: {}, // Handled separately
};

const categories = ['length', 'pressure', 'temperature'];
const units: {[key: string]: string[]} = {
    length: ['m', 'ft', 'in'],
    pressure: ['Pa', 'psi', 'bar'],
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

  const { watch, setValue } = form;
  const category = watch('category');

  const availableUnits = useMemo(() => {
    return units[category] || [];
  }, [category]);

  useEffect(() => {
    setValue('fromUnit', availableUnits[0]);
    setValue('toUnit', availableUnits[1] || availableUnits[0]);
    setResult(null);
  }, [category, availableUnits, setValue]);

  function onSubmit(values: z.infer<typeof formSchema>) {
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
    } else {
      const categoryFactors = factors[category as keyof typeof factors];
      const baseValue = inputValue / categoryFactors[fromUnit as keyof typeof categoryFactors];
      convertedValue = baseValue * categoryFactors[toUnit as keyof typeof categoryFactors];
    }
    setResult(convertedValue || null);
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
                  <FormItem className="flex-1 w-full"><FormLabel>{t('unitConverter.value')}</FormLabel><FormControl><Input type="number" {...field} /></FormControl></FormItem>
                )}
              />
               <FormField
                control={form.control}
                name="fromUnit"
                render={({ field }) => (
                  <FormItem className="w-full sm:w-auto"><FormLabel>{t('unitConverter.from')}</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl><SelectTrigger className="w-full sm:w-[120px]"><SelectValue /></SelectTrigger></FormControl>
                      <SelectContent>{availableUnits.map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}</SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
              <div className="pt-6">
                <ArrowRightLeft className="w-6 h-6 text-muted-foreground"/>
              </div>
              <FormField
                control={form.control}
                name="toUnit"
                render={({ field }) => (
                   <FormItem className="w-full sm:w-auto"><FormLabel>{t('unitConverter.to')}</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                       <FormControl><SelectTrigger className="w-full sm:w-[120px]"><SelectValue /></SelectTrigger></FormControl>
                       <SelectContent>{availableUnits.map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}</SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
            </CardContent>
            <CardFooter className="flex-col items-start gap-4">
              <Button type="submit">{t('unitConverter.convert')}</Button>
              {result !== null && (
                <Card className="w-full bg-muted/50">
                  <CardHeader>
                    <CardTitle>{t('result')}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold flex items-center flex-wrap">
                      {form.getValues('inputValue')} {form.getValues('fromUnit')}
                      <ChevronsRight className="w-6 h-6 mx-2" />
                      <span className="text-primary">{result.toFixed(4)} {form.getValues('toUnit')}</span>
                    </p>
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
