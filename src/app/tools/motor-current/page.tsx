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
import { Gauge, ChevronsRight, AlertTriangle } from 'lucide-react';
import { useUiText, useTranslation } from '@/hooks/use-translation';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ToolHelpBanner } from '@/components/tool-help-banner';

const formSchema = z.object({
  power: z.coerce.number().positive(),
  powerUnit: z.enum(['hp', 'kw']),
  voltage: z.coerce.number().positive(),
  phase: z.enum(['single', 'three']),
  efficiency: z.coerce.number().positive().max(100),
  powerFactor: z.coerce.number().positive().max(1),
});

export default function MotorCurrentPage() {
  const ui = useUiText();
  const { t } = useTranslation('tools');
  const [result, setResult] = useState<number | null>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      powerUnit: 'hp',
      phase: 'three',
      efficiency: 85,
      powerFactor: 0.8,
      power: '' as any,
      voltage: '' as any,
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    let { power, powerUnit, voltage, phase, efficiency, powerFactor } = values;
    
    // Convert power to watts
    const powerInWatts = powerUnit === 'hp' ? power * 746 : power * 1000;
    
    let current = 0;
    if (phase === 'single') {
      current = powerInWatts / (voltage * (efficiency / 100) * powerFactor);
    } else { // three-phase
      current = powerInWatts / (voltage * Math.sqrt(3) * (efficiency / 100) * powerFactor);
    }
    setResult(current);
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <PageHeader>
        <PageHeaderTitle>
          <Gauge className="w-8 h-8 mr-2 inline-block" />
          {t('motorCurrent.title')}
        </PageHeaderTitle>
        <PageHeaderDescription>{t('motorCurrent.description')}</PageHeaderDescription>
      </PageHeader>

      <ToolHelpBanner
        toolKey="motorCurrent"
        badge="Full-Load Amperage (FLA)"
        standards={["NEMA MG-1", "IEC 60034-1"]}
        howItWorks="AC electric motors convert electrical energy into mechanical shaft power with intrinsic copper, iron, and windage losses. Full-Load Amperage (FLA) is the current drawn at 100% rated shaft load, incorporating motor efficiency (η) and power factor (cos φ)."
        howToUse={[
          "Enter rated mechanical output Power and choose units (HP or kW, where 1 HP = 746 W).",
          "Select phase type (1Φ or 3Φ) and line Voltage (V).",
          "Input nameplate Efficiency % (e.g. 88–95% for IE2/IE3/IE4 induction motors).",
          "Input nameplate Power Factor (cos φ, typically 0.80–0.88).",
          "Click Calculate to derive the full-load operating current (A)."
        ]}
        formula="1Φ: I = P_watts / (V × η × cos φ)  |  3Φ: I = P_watts / (√3 × V × η × cos φ)"
        tips={[
          "Motor locked rotor inrush current (LRA) is typically 6× to 8× the steady-state FLA.",
          "Size thermal overload protection (OLR) and branch circuit conductors according to calculated FLA."
        ]}
      />

      <Card>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <CardHeader>
              <CardTitle>{t('inputParameters')}</CardTitle>
            </CardHeader>
            <CardContent className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="flex gap-2">
                <FormField
                  control={form.control}
                  name="power"
                  render={({ field }) => (
                    <FormItem className="flex-grow">
                      <FormLabel>{t('motorCurrent.power')}</FormLabel>
                      <FormControl>
                        <Input type="number" placeholder="e.g., 10" {...field} value={field.value ?? ''} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="powerUnit"
                  render={({ field }) => (
                    <FormItem className="w-[80px] self-end">
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="hp">HP</SelectItem>
                          <SelectItem value="kw">kW</SelectItem>
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />
              </div>
               <FormField
                control={form.control}
                name="voltage"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('motorCurrent.voltage')}</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="e.g., 480" {...field} value={field.value ?? ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="phase"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('motorCurrent.phase')}</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={ui("Select phase")} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="single">{t('motorCurrent.singlePhase')}</SelectItem>
                        <SelectItem value="three">{t('motorCurrent.threePhase')}</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="efficiency"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('motorCurrent.efficiency')}</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="e.g., 85" {...field} value={field.value ?? ''} />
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
                    <FormLabel>{t('motorCurrent.powerFactor')}</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" placeholder="e.g., 0.8" {...field} value={field.value ?? ''} />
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
                    <CardTitle>{t('result')}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <p className="text-2xl font-bold flex items-center">
                      {t('motorCurrent.fullLoadCurrent')}
                      <ChevronsRight className="w-6 h-6 mx-2" />
                      <span className="text-primary">{result.toFixed(2)} A</span>
                    </p>
                  </CardContent>
                </Card>
              )}
               <Alert>
                  <AlertTriangle className="h-4 w-4" />
                  <AlertTitle>{t('disclaimer')}</AlertTitle>
                  <AlertDescription>{t('motorCurrent.disclaimer')}</AlertDescription>
                </Alert>
            </CardFooter>
          </form>
        </Form>
      </Card>
    </div>
  );
}
