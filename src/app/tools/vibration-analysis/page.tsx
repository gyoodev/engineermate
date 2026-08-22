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
import { Activity, ChevronsRight, Crown, Loader2, AlertTriangle } from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useUserRole } from '@/hooks/useUserRole';
import Link from 'next/link';
import { ToolHelpBanner } from '@/components/tool-help-banner';

const formSchema = z.object({
  frequency: z.coerce.number().positive('Frequency must be positive'),
  amplitude: z.coerce.number().positive('Amplitude must be positive'),
  unit: z.enum(['g', 'mm/s']),
  machineType: z.enum(['pump', 'motor', 'fan', 'compressor']),
});

const vibrationSeverityChart: { [key: string]: { [key: string]: { good: number, satisfactory: number, unsatisfactory: number } } } = {
  'mm/s': {
    'pump': { good: 2.3, satisfactory: 4.5, unsatisfactory: 7.1 },
    'motor': { good: 1.8, satisfactory: 3.5, unsatisfactory: 5.6 },
    'fan': { good: 2.8, satisfactory: 5.6, unsatisfactory: 9.0 },
    'compressor': { good: 3.5, satisfactory: 7.1, unsatisfactory: 11.2 },
  }
};

export default function VibrationAnalysisPage() {
  const { t } = useTranslation('tools');
  const [result, setResult] = useState<{ severity: string; message: string } | null>(null);
  const { isPremium, isLoading } = useUserRole();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      unit: 'mm/s',
      machineType: 'motor',
      frequency: '' as any,
      amplitude: '' as any,
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    const { amplitude, unit, machineType } = values;
    
    if (unit !== 'mm/s') {
      setResult({ severity: 'info', message: t('vibrationAnalysis.unsupportedUnit') });
      return;
    }

    const limits = vibrationSeverityChart[unit][machineType];
    let severity = '';
    let message = '';

    if (amplitude <= limits.good) {
      severity = 'Good';
      message = t('vibrationAnalysis.good');
    } else if (amplitude <= limits.satisfactory) {
      severity = 'Satisfactory';
      message = t('vibrationAnalysis.satisfactory');
    } else if (amplitude <= limits.unsatisfactory) {
      severity = 'Unsatisfactory';
      message = t('vibrationAnalysis.unsatisfactory');
    } else {
      severity = 'Unacceptable';
      message = t('vibrationAnalysis.unacceptable');
    }

    setResult({ severity, message });
  }

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8 flex justify-center items-center h-96">
        <Loader2 className="animate-spin h-10 w-10" />
      </div>
    );
  }

  if (!isPremium) {
    return (
       <div className="container mx-auto px-4 py-8">
        <PageHeader>
          <PageHeaderTitle><Activity className="w-8 h-8 mr-2 inline-block" /> {t('vibrationAnalysis.title')}</PageHeaderTitle>
          <PageHeaderDescription>{t('vibrationAnalysis.description')}</PageHeaderDescription>
        </PageHeader>
        <Alert variant="destructive">
          <Crown className="h-4 w-4" />
          <AlertTitle>This is a Mate+ Premium Feature</AlertTitle>
          <AlertDescription>
            This tool is exclusive to Mate+ subscribers. Your current plan does not include access.
            <Button asChild className="mt-4">
              <Link href="/subscription">Upgrade to Mate+</Link>
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <PageHeader>
        <PageHeaderTitle>
          <Activity className="w-8 h-8 mr-2 inline-block" />
          {t('vibrationAnalysis.title')}
        </PageHeaderTitle>
        <PageHeaderDescription>{t('vibrationAnalysis.description')}</PageHeaderDescription>
      </PageHeader>

      <ToolHelpBanner
        toolKey="vibrationAnalysis"
        badge="ISO 10816-3 Severity"
        standards={["ISO 10816-3", "ISO 20816-1"]}
        howItWorks="Overall mechanical vibration velocity (RMS mm/s over 10 Hz – 1,000 Hz) directly reflects destructive dynamic forces on bearings and foundations. ISO 10816-3 categorizes severity into 4 operational health zones: Good (Zone A), Satisfactory (Zone B), Unsatisfactory / Warning (Zone C), and Unacceptable / Critical (Zone D)."
        howToUse={[
          "Select the Machine Class (Motor, Pump, Fan, or Compressor).",
          "Enter measured Dominant Frequency (Hz) and overall Vibration Velocity Amplitude (RMS mm/s).",
          "Click Analyze to evaluate ISO severity level and recommended corrective actions."
        ]}
        formula="v_RMS = √[ (1/T) ∫ v(t)² dt ]  |  Alarm Zones: A (Good) < B (OK) < C (Warning) < D (Danger)"
        tips={[
          "1× Running Speed vibration primarily signifies mechanical mass unbalance.",
          "2× Running Speed vibration indicates coupling angular or parallel offset misalignment.",
          "Vibration > 7.1 mm/s RMS on standard motors warrants immediate shutdown and inspection."
        ]}
      />

      <Card>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <CardHeader>
              <CardTitle>{t('inputParameters')}</CardTitle>
            </CardHeader>
            <CardContent className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <FormField
                control={form.control}
                name="frequency"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('vibrationAnalysis.frequency')}</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="e.g., 29.5" {...field} value={field.value ?? ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="amplitude"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('vibrationAnalysis.amplitude')}</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="e.g., 2.5" {...field} value={field.value ?? ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="unit"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('vibrationAnalysis.unit')}</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                      <SelectContent>
                        <SelectItem value="mm/s">mm/s</SelectItem>
                        <SelectItem value="g">g</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
               <FormField
                control={form.control}
                name="machineType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('vibrationAnalysis.machineType')}</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                      <SelectContent>
                        <SelectItem value="pump">{t('vibrationAnalysis.pump')}</SelectItem>
                        <SelectItem value="motor">{t('vibrationAnalysis.motor')}</SelectItem>
                        <SelectItem value="fan">{t('vibrationAnalysis.fan')}</SelectItem>
                        <SelectItem value="compressor">{t('vibrationAnalysis.compressor')}</SelectItem>
                      </SelectContent>
                    </Select>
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
                  <CardContent className="space-y-2">
                    <p className="text-2xl font-bold flex items-center">
                      {t('vibrationAnalysis.severity')}
                      <ChevronsRight className="w-6 h-6 mx-2" />
                      <span className="text-primary">{result.severity}</span>
                    </p>
                    <p className="text-sm text-muted-foreground">{result.message}</p>
                  </CardContent>
                </Card>
              )}
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>{t('disclaimer')}</AlertTitle>
                <AlertDescription>{t('vibrationAnalysis.disclaimer')}</AlertDescription>
              </Alert>
            </CardFooter>
          </form>
        </Form>
      </Card>
    </div>
  );
}
