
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
import { Timer, ChevronsRight } from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';
import { ToolHelpBanner } from '@/components/tool-help-banner';

const formSchema = z.object({
  preset: z.coerce.number().int().positive('Preset must be a positive integer'),
  timebase: z.coerce.number().positive('Timebase must be a positive number'),
});

export default function PlcTimerConverterPage() {
  const { t } = useTranslation('tools');
  const [result, setResult] = useState<number | null>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      timebase: 0.1,
      preset: '' as any,
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    const { preset, timebase } = values;
    const duration = preset * timebase;
    setResult(duration);
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <PageHeader>
        <PageHeaderTitle>
          <Timer className="w-8 h-8 mr-2 inline-block" />
          {t('plcTimerConverter.title')}
        </PageHeaderTitle>
        <PageHeaderDescription>{t('plcTimerConverter.description')}</PageHeaderDescription>
      </PageHeader>

      <ToolHelpBanner
        toolKey="plcTimerConverter"
        badge="PLC Timer Preset &amp; Base"
        standards={["IEC 61131-3 (TON/TOF)", "Allen-Bradley & Siemens S7"]}
        howItWorks="PLCs calculate elapsed delay in timer instructions (TON, TOF, RTO) by counting accumulator ticks where each tick equals the configured Timebase. Total delay is the integer Preset multiplied by the Timebase resolution."
        howToUse={[
          "Enter the integer Preset value from the PLC ladder logic.",
          "Select the timer Timebase (1.0s, 0.1s, 0.01s, or 0.001s / 1ms).",
          "Click Calculate to derive total actual delay time in seconds and milliseconds."
        ]}
        formula="Delay Duration (Seconds) = Preset (Integer) × Timebase (Seconds)"
        tips={[
          "Example: A Preset of 50 on a 0.1s timebase yields exactly 5.0 seconds delay.",
          "Modern IEC 61131-3 controllers express time constants using TIME literals like T#5s200ms."
        ]}
      />

      <Card>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <CardHeader>
              <CardTitle>{t('inputParameters')}</CardTitle>
            </CardHeader>
            <CardContent className="grid sm:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="preset"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('plcTimerConverter.presetValue')}</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="e.g., 150" {...field} value={field.value ?? ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="timebase"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('plcTimerConverter.timebase')}</FormLabel>
                    <Select onValueChange={(val) => field.onChange(parseFloat(val))} defaultValue={String(field.value)}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="1.0">1.0s</SelectItem>
                        <SelectItem value="0.1">0.1s</SelectItem>
                        <SelectItem value="0.01">0.01s</SelectItem>
                        <SelectItem value="0.001">0.001s (1ms)</SelectItem>
                      </SelectContent>
                    </Select>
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
                  <CardContent>
                    <p className="text-2xl font-bold flex items-center">
                      {t('plcTimerConverter.calculatedDuration')}
                      <ChevronsRight className="w-6 h-6 mx-2" />
                      <span className="text-primary">{result.toFixed(3)} {t('seconds')}</span>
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
