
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
import { Cog, ChevronsRight } from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';
import { ToolHelpBanner } from '@/components/tool-help-banner';

const formSchema = z.object({
  driverRpm: z.coerce.number().min(0, "RPM must be positive"),
  driverDiameter: z.coerce.number().min(0, "Diameter must be positive"),
  drivenDiameter: z.coerce.number().min(0, "Diameter must be positive"),
});

export default function BeltPulleySpeedPage() {
  const { t } = useTranslation('tools');
  const [drivenRpm, setDrivenRpm] = useState<number | null>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      driverRpm: 1750,
      driverDiameter: 3,
      drivenDiameter: 6,
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    const { driverRpm, driverDiameter, drivenDiameter } = values;
    if (drivenDiameter > 0) {
      const result = (driverRpm * driverDiameter) / drivenDiameter;
      setDrivenRpm(result);
    }
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <PageHeader>
        <PageHeaderTitle>
          <Cog className="w-8 h-8 mr-2 inline-block" />
          {t('beltAndPulley.title')}
        </PageHeaderTitle>
        <PageHeaderDescription>{t('beltAndPulley.description')}</PageHeaderDescription>
      </PageHeader>

      <ToolHelpBanner
        toolKey="beltPulleySpeed"
        badge="Transmission Speed Ratio"
        standards={["ISO 10816", "Machinery's Handbook"]}
        howItWorks="In mechanical belt transmissions, pitch line linear surface velocity is conserved across both sheaves (v = π·D₁·N₁ = π·D₂·N₂). Rotational output velocity is strictly inversely proportional to pulley pitch diameters."
        howToUse={[
          "Enter Driver Shaft Speed N1 (e.g. motor RPM).",
          "Enter Driver Pulley Pitch Diameter D1.",
          "Enter Driven Pulley Pitch Diameter D2.",
          "Click Calculate to derive Driven Shaft Speed N2 (RPM)."
        ]}
        formula="N₂ = (N₁ × D₁) / D₂  |  Transmission Ratio i = D₂ / D₁  |  Output Torque T₂ ≈ T₁ × i"
        tips={[
          "Larger driven pulley (D2 > D1) reduces output speed while multiplying mechanical output torque.",
          "Maintain belt linear pitch velocity under 30 m/s (~6,000 ft/min) for standard cast iron sheaves."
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
                name="driverRpm"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('beltAndPulley.driverRpm')}</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="e.g., 1750" {...field} value={field.value ?? ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="driverDiameter"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('beltAndPulley.driverDiameter')}</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="e.g., 3" {...field} value={field.value ?? ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="drivenDiameter"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('beltAndPulley.drivenDiameter')}</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="e.g., 6" {...field} value={field.value ?? ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
            <CardFooter className="flex-col items-start gap-4">
              <Button type="submit">{t('calculate')}</Button>
              {drivenRpm !== null && (
                <Card className="w-full bg-muted/50">
                  <CardHeader>
                    <CardTitle>{t('result')}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold flex items-center">
                      {t('beltAndPulley.drivenRpmResult')}:
                      <ChevronsRight className="w-6 h-6 mx-2" />
                      <span className="text-primary">{drivenRpm.toFixed(2)} RPM</span>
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
