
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
import { Cable, ChevronsRight, AlertTriangle } from 'lucide-react';
import { useUiText, useTranslation } from '@/hooks/use-translation';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useToolAvailability } from '@/components/tool-availability';
import { ToolHelpBanner } from '@/components/tool-help-banner';


import {selectAWG} from '@/engineering/cable';

const formSchema = z.object({
  voltage: z.coerce.number().positive(),
  current: z.coerce.number().positive(),
  distance: z.coerce.number().positive(),
  voltageDropPercentage: z.coerce.number().positive().lt(100),
  phase: z.enum(['single', 'three']),
});

export default function CableSizingPage() {
  const ui = useUiText();
  const { enabled } = useToolAvailability();
  const { t } = useTranslation('tools');
  const [result, setResult] = useState<ReturnType<typeof selectAWG>>();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      voltage: 240,
      current: 20,
      distance: 100,
      voltageDropPercentage: 3,
      phase: 'single',
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    setResult(selectAWG(values));
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <PageHeader>
        <PageHeaderTitle>
          <Cable className="w-8 h-8 mr-2 inline-block" />
          {t('cableSizing.title')}
        </PageHeaderTitle>
        <PageHeaderDescription>{t('cableSizing.description')}</PageHeaderDescription>
      </PageHeader>

      <ToolHelpBanner
        toolKey="cableSizing"
        badge="Voltage drop only"
        standards={["Cu · 75°C · resistive model"]}
        howItWorks="Estimates resistive drop. Verify ampacity, installation conditions, fault protection and applicable code independently."
        howToUse={[
          "Select phase configuration (Single-Phase 1Φ or Three-Phase 3Φ).",
          "Enter nominal Voltage (V) and full-load Current (A).",
          "Enter one-way run Distance (feet) from the panel to the equipment.",
          "Specify the maximum permissible Voltage Drop percentage (e.g. 3%).",
          "Click Calculate to get the minimum required AWG wire gauge."
        ]}
        formula="1Φ: V_drop = 2 × I × R × L  |  3Φ: V_drop = √3 × I × R × L  |  % Drop = (V_drop / V_nominal) × 100"
        tips={[
          "NEC recommends a maximum 3% voltage drop on branch circuits and 5% total (feeder + branch).",
          "Long runs (>100 ft) often require conductor upsizing beyond thermal ampacity to avoid motor under-voltage trips."
        ]}
      />

        <Card>
            <Form {...form}>
            <form onChange={()=>setResult(undefined)} onSubmit={form.handleSubmit(onSubmit)}>
                <CardHeader>
                <CardTitle>{t('inputParameters')}</CardTitle>
                </CardHeader>
                <CardContent className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                <FormField
                    control={form.control}
                    name="voltage"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>{t('cableSizing.voltage')}</FormLabel>
                        <FormControl>
                        <Input type="number" placeholder="e.g., 240" {...field} value={field.value ?? ''} />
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
                        <FormLabel>{t('cableSizing.current')}</FormLabel>
                        <FormControl>
                        <Input type="number" placeholder="e.g., 20" {...field} value={field.value ?? ''} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="distance"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>{t('cableSizing.distance')}</FormLabel>
                        <FormControl>
                        <Input type="number" placeholder="e.g., 100" {...field} value={field.value ?? ''} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="voltageDropPercentage"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>{t('cableSizing.voltageDrop')}</FormLabel>
                        <FormControl>
                        <Input type="number" placeholder="e.g., 3" {...field} value={field.value ?? ''} />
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
                        <FormLabel>{t('cableSizing.phase')}</FormLabel>
                        <Select onValueChange={v=>{field.onChange(v);setResult(undefined)}} defaultValue={field.value}>
                        <FormControl>
                            <SelectTrigger>
                            <SelectValue placeholder={ui("Select phase")} />
                            </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                            <SelectItem value="single">{t('cableSizing.singlePhase')}</SelectItem>
                            <SelectItem value="three">{t('cableSizing.threePhase')}</SelectItem>
                        </SelectContent>
                        </Select>
                    </FormItem>
                    )}
                />
                </CardContent>
                <CardFooter className="flex-col items-start gap-4">
                <Button type="submit">{t('calculate')}</Button>
                {enabled('/workbench#metric') && <a className="underline" href="/workbench#metric">{ui("Metric Cu/Al • mm²")}</a>}
                {result===null && <p role="alert">{ui("No listed size meets the drop limit.")}</p>}
                {result && (
                    <Card className="w-full bg-muted/50">
                    <CardHeader>
                        <CardTitle>{t('result')}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                        <p className="text-2xl font-bold flex items-center">
                        {t('cableSizing.requiredSize')}
                        <ChevronsRight className="w-6 h-6 mx-2" />
                        <span className="text-primary">{result.awg} AWG</span>
                        </p>
                        <p className="text-sm text-muted-foreground">
                            {t('cableSizing.actualVoltageDrop')}: {result.actualVoltageDrop.toFixed(2)}V ({((result.actualVoltageDrop / result.voltage) * 100).toFixed(2)}%)
                        </p>
                    </CardContent>
                    </Card>
                )}
                <Alert>
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>{t('disclaimer')}</AlertTitle>
                    <AlertDescription>{t('cableSizing.disclaimer')}</AlertDescription>
                    </Alert>
                </CardFooter>
            </form>
            </Form>
        </Card>
    </div>
  );
}
