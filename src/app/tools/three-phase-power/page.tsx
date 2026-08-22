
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
import { Zap, ChevronsRight } from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';
import { ToolHelpBanner } from '@/components/tool-help-banner';

const formSchema = z.object({
  voltage: z.coerce.number().positive(),
  current: z.coerce.number().positive(),
  powerFactor: z.coerce.number().min(0).max(1),
});

type Result = {
    apparentPower: number;
    realPower: number;
    reactivePower: number;
}

export default function ThreePhasePowerPage() {
  const { t } = useTranslation('tools');
  const [result, setResult] = useState<Result | null>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      powerFactor: 0.85,
      voltage: '' as any,
      current: '' as any,
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    const { voltage, current, powerFactor } = values;
    const sqrt3 = Math.sqrt(3);

    const apparentPower = (voltage * current * sqrt3) / 1000; // in kVA
    const realPower = apparentPower * powerFactor; // in kW
    const reactivePower = Math.sqrt(Math.pow(apparentPower, 2) - Math.pow(realPower, 2)); // in kVAR

    setResult({ apparentPower, realPower, reactivePower });
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <PageHeader>
        <PageHeaderTitle>
          <Zap className="w-8 h-8 mr-2 inline-block" />
          {t('threePhasePower.title')}
        </PageHeaderTitle>
        <PageHeaderDescription>{t('threePhasePower.description')}</PageHeaderDescription>
      </PageHeader>

      <ToolHelpBanner
        toolKey="threePhasePower"
        badge="3-Phase AC Power Triangle"
        standards={["IEC 60038", "IEEE 1459"]}
        howItWorks="In a balanced 3-phase AC system, power is transferred through three AC waveforms displaced by 120°. The Power Triangle links Real Active Power (kW, usable mechanical work), Reactive Power (kVAR, magnetizing flux for inductive loads), and Total Apparent Power (kVA, required generation/cable capacity)."
        howToUse={[
          "Enter the Line-to-Line RMS Voltage (V_LL, e.g., 400V or 480V).",
          "Input the measured Line Current (A) per phase.",
          "Set the load Power Factor (cos φ, typically 0.80 to 0.95 for AC induction motors).",
          "Click Calculate to derive Active Power (kW), Apparent Power (kVA), and Reactive Power (kVAR)."
        ]}
        formula="P (kW) = (√3 × V_LL × I × cos φ) / 1000  |  S (kVA) = (√3 × V_LL × I) / 1000  |  Q (kVAR) = √(S² - P²)"
        tips={[
          "Always input Line-to-Line voltage (V_LL), not phase-to-neutral (V_LN = V_LL / √3).",
          "Low power factor increases conductor heating (I²R loss) without producing extra mechanical output."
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
                name="voltage"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('threePhasePower.lineVoltage')}</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="e.g., 480" {...field} value={field.value ?? ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="current"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('threePhasePower.lineCurrent')}</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="e.g., 10" {...field} value={field.value ?? ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="powerFactor"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('threePhasePower.powerFactor')}</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" placeholder="e.g., 0.85" {...field} value={field.value ?? ''} />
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
                  <CardContent className="grid sm:grid-cols-3 gap-4 text-center">
                    <div>
                      <p className="text-sm text-muted-foreground">{t('threePhasePower.realPower')}</p>
                      <p className="text-2xl font-bold text-primary">{result.realPower.toFixed(2)} kW</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">{t('threePhasePower.apparentPower')}</p>
                      <p className="text-2xl font-bold text-primary">{result.apparentPower.toFixed(2)} kVA</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">{t('threePhasePower.reactivePower')}</p>
                      <p className="text-2xl font-bold text-primary">{result.reactivePower.toFixed(2)} kVAR</p>
                    </div>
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
