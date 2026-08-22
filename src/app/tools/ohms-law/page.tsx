
'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Bolt, ChevronsRight } from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';
import { ToolHelpBanner } from '@/components/tool-help-banner';


const formSchema = z.object({
  calculation: z.enum(['voltage', 'current', 'resistance', 'power']),
  voltage: z.coerce.number().optional(),
  current: z.coerce.number().optional(),
  resistance: z.coerce.number().optional(),
  power: z.coerce.number().optional(),
});

export default function OhmsLawPage() {
  const { t } = useTranslation('tools');

  const [result, setResult] = useState<{ value: number; unit: string } | null>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      calculation: 'voltage',
      voltage: '' as any,
      current: '' as any,
      resistance: '' as any,
      power: '' as any,
    },
  });

  const { watch, reset, setValue } = form;
  const watchedCalculation = watch('calculation');

  useEffect(() => {
    reset({
      calculation: watchedCalculation,
      voltage: '' as any,
      current: '' as any,
      resistance: '' as any,
      power: '' as any,
    });
    setResult(null);
  }, [watchedCalculation, reset]);

  function onSubmit(values: z.infer<typeof formSchema>) {
    const { voltage, current, resistance, power } = values;
    let calcResult = 0;
    let unit = '';

    try {
      switch (values.calculation) {
        case 'voltage':
          if (current && resistance) { calcResult = current * resistance; unit = 'V'; }
          else if (power && current) { calcResult = power / current; unit = 'V'; }
          else if (power && resistance) { calcResult = Math.sqrt(power * resistance); unit = 'V'; }
          else throw new Error(t('ohmsLaw.insufficientInputs'));
          break;
        case 'current':
          if (voltage && resistance) { calcResult = voltage / resistance; unit = 'A'; }
          else if (power && voltage) { calcResult = power / voltage; unit = 'A'; }
          else if (power && resistance) { calcResult = Math.sqrt(power / resistance); unit = 'A'; }
          else throw new Error(t('ohmsLaw.insufficientInputs'));
          break;
        case 'resistance':
          if (voltage && current) { calcResult = voltage / current; unit = 'Ω'; }
          else if (voltage && power) { calcResult = Math.pow(voltage, 2) / power; unit = 'Ω'; }
          else if (power && current) { calcResult = power / Math.pow(current, 2); unit = 'Ω'; }
          else throw new Error(t('ohmsLaw.insufficientInputs'));
          break;
        case 'power':
          if (voltage && current) { calcResult = voltage * current; unit = 'W'; }
          else if (current && resistance) { calcResult = Math.pow(current, 2) * resistance; unit = 'W'; }
          else if (voltage && resistance) { calcResult = Math.pow(voltage, 2) / resistance; unit = 'W'; }
          else throw new Error(t('ohmsLaw.insufficientInputs'));
          break;
      }
      setResult({ value: calcResult, unit });
    } catch (e: any) {
        form.setError("root", { message: e.message });
        setResult(null);
    }
  }

  const showVoltage = watchedCalculation !== 'voltage';
  const showCurrent = watchedCalculation !== 'current';
  const showResistance = watchedCalculation !== 'resistance';
  const showPower = watchedCalculation !== 'power';

  return (
    <div className="container mx-auto px-4 py-8">
      <PageHeader>
        <PageHeaderTitle>
          <Bolt className="w-8 h-8 mr-2 inline-block" />
          {t('ohmsLaw.title')}
        </PageHeaderTitle>
        <PageHeaderDescription>{t('ohmsLaw.description')}</PageHeaderDescription>
      </PageHeader>

      <ToolHelpBanner
        toolKey="ohmsLaw"
        badge="DC Circuits & Power"
        standards={["Ohm's Law", "Joule's Law"]}
        howItWorks="Ohm's Law defines the fundamental linear relationship between Voltage (V), Current (I), and Resistance (R): V = I × R. Combined with Joule's Law of electrical power (P = V × I), providing any two known parameters completely resolves all circuit characteristics."
        howToUse={[
          "Select the parameter you wish to solve for (Voltage, Current, Resistance, or Power).",
          "Enter the two known operating values in the displayed fields.",
          "Click Calculate to derive the exact result with proper electrical engineering units."
        ]}
        formula="V = I × R  |  P = V × I  |  P = I² × R  |  P = V² / R"
        tips={[
          "Ensure inputs use standard base units (Volts, Amps, Ohms, Watts).",
          "For complex AC inductive or capacitive loads, account for power factor and impedance (Z)."
        ]}
      />

      <Card>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <CardHeader>
              <CardTitle>{t('ohmsLaw.calculator')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <FormField
                control={form.control}
                name="calculation"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('ohmsLaw.calculateFor')}</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="voltage">{t('ohmsLaw.voltage')}</SelectItem>
                        <SelectItem value="current">{t('ohmsLaw.current')}</SelectItem>
                        <SelectItem value="resistance">{t('ohmsLaw.resistance')}</SelectItem>
                        <SelectItem value="power">{t('ohmsLaw.power')}</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />

              <div className="grid sm:grid-cols-2 gap-6">
                {showVoltage && <FormField control={form.control} name="voltage" render={({ field }) => (
                    <FormItem><FormLabel>{t('ohmsLaw.voltage')} (V)</FormLabel><FormControl><Input type="number" placeholder="e.g., 120" {...field} value={field.value ?? ''} /></FormControl></FormItem>
                )} />}
                {showCurrent && <FormField control={form.control} name="current" render={({ field }) => (
                    <FormItem><FormLabel>{t('ohmsLaw.current')} (A)</FormLabel><FormControl><Input type="number" placeholder="e.g., 1.5" {...field} value={field.value ?? ''} /></FormControl></FormItem>
                )} />}
                {showResistance && <FormField control={form.control} name="resistance" render={({ field }) => (
                    <FormItem><FormLabel>{t('ohmsLaw.resistance')} (Ω)</FormLabel><FormControl><Input type="number" placeholder="e.g., 80" {...field} value={field.value ?? ''} /></FormControl></FormItem>
                )} />}
                 {showPower && <FormField control={form.control} name="power" render={({ field }) => (
                    <FormItem><FormLabel>{t('ohmsLaw.power')} (W)</FormLabel><FormControl><Input type="number" placeholder="e.g., 180" {...field} value={field.value ?? ''} /></FormControl></FormItem>
                )} />}
              </div>
               {form.formState.errors.root && <FormMessage>{form.formState.errors.root.message}</FormMessage>}
            </CardContent>
            <CardFooter className="flex-col items-start gap-4">
              <Button type="submit">{t('calculate')}</Button>
              {result !== null && (
                <Card className="w-full bg-muted/50">
                  <CardHeader>
                    <CardTitle>{t('result')}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold flex items-center">
                      {t('ohmsLaw.calculatedValue')}
                      <ChevronsRight className="w-6 h-6 mx-2" />
                      <span className="text-primary">{result.value.toFixed(3)} {result.unit}</span>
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
