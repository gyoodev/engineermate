
'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Palette } from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';
import { ToolHelpBanner } from '@/components/tool-help-banner';

const colors = {
  black: { value: 0, multiplier: 1, tolerance: 20 },
  brown: { value: 1, multiplier: 10, tolerance: 1 },
  red: { value: 2, multiplier: 100, tolerance: 2 },
  orange: { value: 3, multiplier: 1000, tolerance: null },
  yellow: { value: 4, multiplier: 10000, tolerance: 5 },
  green: { value: 5, multiplier: 100000, tolerance: 0.5 },
  blue: { value: 6, multiplier: 1000000, tolerance: 0.25 },
  violet: { value: 7, multiplier: 10000000, tolerance: 0.1 },
  grey: { value: 8, multiplier: 100000000, tolerance: 0.05 },
  white: { value: 9, multiplier: 1000000000, tolerance: null },
  gold: { value: null, multiplier: 0.1, tolerance: 5 },
  silver: { value: null, multiplier: 0.01, tolerance: 10 },
};

const formSchema = z.object({
  band1: z.string(),
  band2: z.string(),
  band3: z.string(),
  band4: z.string(),
});

type ColorName = keyof typeof colors;

export default function ResistorColorCodePage() {
  const { t } = useTranslation('tools');
  const [result, setResult] = useState<string | null>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      band1: 'brown',
      band2: 'black',
      band3: 'orange',
      band4: 'gold',
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    const band1 = colors[values.band1 as ColorName];
    const band2 = colors[values.band2 as ColorName];
    const multiplier = colors[values.band3 as ColorName];
    const tolerance = colors[values.band4 as ColorName];

    if (band1.value === null || band2.value === null) {
      form.setError('root', { message: 'Invalid color selection for digit bands.' });
      return;
    }

    const resistance = (band1.value * 10 + band2.value) * multiplier.multiplier;
    
    let resistanceString;
    if (resistance >= 1_000_000_000) {
      resistanceString = `${resistance / 1_000_000_000} GΩ`;
    } else if (resistance >= 1_000_000) {
      resistanceString = `${resistance / 1_000_000} MΩ`;
    } else if (resistance >= 1_000) {
      resistanceString = `${resistance / 1_000} kΩ`;
    } else {
      resistanceString = `${resistance} Ω`;
    }

    setResult(`${resistanceString} ±${tolerance.tolerance}%`);
  }

  const renderColorSelect = (name: 'band1' | 'band2' | 'band3' | 'band4', label: string) => {
    let bandColors = Object.keys(colors) as ColorName[];
    if (name === 'band1' || name === 'band2') {
      bandColors = bandColors.filter(c => colors[c].value !== null);
    } else if (name === 'band4') {
      bandColors = bandColors.filter(c => colors[c].tolerance !== null);
    }
    
    return (
      <FormField
        control={form.control}
        name={name}
        render={({ field }) => (
          <FormItem>
            <FormLabel>{label}</FormLabel>
            <Select onValueChange={field.onChange} defaultValue={field.value}>
              <FormControl>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {bandColors.map((color) => (
                  <SelectItem key={color} value={color} style={{ color: color, fontWeight: 'bold' }}>
                    {color.charAt(0).toUpperCase() + color.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormItem>
        )}
      />
    );
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <PageHeader>
        <PageHeaderTitle>
          <Palette className="w-8 h-8 mr-2 inline-block" />
          {t('resistorColorCode.title')}
        </PageHeaderTitle>
        <PageHeaderDescription>{t('resistorColorCode.description')}</PageHeaderDescription>
      </PageHeader>

      <ToolHelpBanner
        toolKey="resistorColorCode"
        badge="IEC 60062 Color Bands"
        standards={["IEC 60062", "EIA-RS-279"]}
        howItWorks="Axial leaded resistors use standardized colored rings to encode resistance and manufacturing tolerance. On a 4-band resistor: Band 1 is 1st significant digit, Band 2 is 2nd digit, Band 3 is the decimal power multiplier (10ⁿ), and Band 4 is tolerance percentage (Gold = ±5%, Silver = ±10%, Brown = ±1%)."
        howToUse={[
          "Orient the resistor so the tolerance band (Gold/Silver, separated by a wider gap) is on the right.",
          "Select the colors for Band 1 (first digit) and Band 2 (second digit).",
          "Select the color for Band 3 (multiplier).",
          "Select the color for Band 4 (tolerance).",
          "Click Calculate to get the nominal resistance value with metric prefix (Ω, kΩ, MΩ)."
        ]}
        formula="R = (Digit₁ × 10 + Digit₂) × 10^Multiplier  ± Tolerance%"
        tips={[
          "Mnemonic for color digits 0-9: Black(0), Brown(1), Red(2), Orange(3), Yellow(4), Green(5), Blue(6), Violet(7), Grey(8), White(9).",
          "Gold on the multiplier band multiplies by 0.1; Silver multiplies by 0.01."
        ]}
      />

      <Card>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <CardHeader>
              <CardTitle>{t('resistorColorCode.bands', { count: 4 })}</CardTitle>
            </CardHeader>
            <CardContent className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {renderColorSelect('band1', t('resistorColorCode.band1'))}
              {renderColorSelect('band2', t('resistorColorCode.band2'))}
              {renderColorSelect('band3', t('resistorColorCode.band3'))}
              {renderColorSelect('band4', t('resistorColorCode.band4'))}
            </CardContent>
            <CardFooter className="flex-col items-start gap-4">
              <Button type="submit">{t('calculate')}</Button>
              {result && (
                <Card className="w-full bg-muted/50">
                  <CardHeader>
                    <CardTitle>{t('resistorColorCode.resistanceValue')}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold text-primary">{result}</p>
                  </CardContent>
                </Card>
              )}
               {form.formState.errors.root && <FormMessage>{form.formState.errors.root.message}</FormMessage>}
            </CardFooter>
          </form>
        </Form>
      </Card>
    </div>
  );
}
