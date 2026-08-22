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
import { GitCommitHorizontal, Loader2, Crown, AlertTriangle } from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { useUserRole } from '@/hooks/useUserRole';
import Link from 'next/link';
import { ToolHelpBanner } from '@/components/tool-help-banner';

const formSchema = z.object({
  dialA: z.coerce.number(),
  dialB: z.coerce.number(),
  dimC: z.coerce.number().positive(),
  dimD: z.coerce.number().positive(),
  dimE: z.coerce.number().positive(),
});

type Result = {
  frontFoot: number;
  backFoot: number;
}

export default function ShaftAlignmentPage() {
  const { t } = useTranslation('tools');
  const [result, setResult] = useState<Result | null>(null);
  const { isPremium, isLoading } = useUserRole();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      dialA: '' as any,
      dialB: '' as any,
      dimC: '' as any,
      dimD: '' as any,
      dimE: '' as any,
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    const { dialA, dialB, dimC, dimD, dimE } = values;

    // Rim and Face Method Calculations
    const verticalAngular = (dialA - dialB) / (2 * dimC);
    const verticalParallel = (dialB / 2) - (verticalAngular * (dimC + dimE));

    const frontFoot = -verticalParallel + (verticalAngular * dimD);
    const backFoot = -verticalParallel - (verticalAngular * (dimD + (2 * dimE)));

    setResult({ frontFoot, backFoot });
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
          <PageHeaderTitle><GitCommitHorizontal className="w-8 h-8 mr-2 inline-block" /> {t('shaftAlignment.title')}</PageHeaderTitle>
          <PageHeaderDescription>{t('shaftAlignment.description')}</PageHeaderDescription>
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
          <GitCommitHorizontal className="w-8 h-8 mr-2 inline-block" />
          {t('shaftAlignment.title')}
        </PageHeaderTitle>
        <PageHeaderDescription>{t('shaftAlignment.description')}</PageHeaderDescription>
      </PageHeader>

      <ToolHelpBanner
        toolKey="shaftAlignment"
        badge="Rim &amp; Face Method"
        standards={["ISO 10816", "ANSI/ASA S2.75"]}
        howItWorks="Coupling misalignment causes high 1× and 2× vibration frequencies and extreme bearing radial loading. The Rim-and-Face dial indicator method uses geometric trigonometry to solve the exact shim thickness needed under the front and rear feet of the moveable machine."
        howToUse={[
          "Mount Dial A on Face (axial angularity) and Dial B on Rim (radial parallel offset).",
          "Zero the dials at 12:00, sweep 180° to 6:00, and record Total Indicator Readings (TIR).",
          "Measure distances: C (dial sweep diameter), D (coupling center to front foot), and E (front to back foot spacing).",
          "Click Calculate to derive required shim adjustments (+ to add shims, - to remove shims)."
        ]}
        formula="θ = (Dial_A - Dial_B) / (2·C)  |  Front Foot = -Parallel + (θ · D)  |  Back Foot = -Parallel - (θ · (D + 2E))"
        tips={[
          "Inspect and correct Soft Foot (< 0.05 mm / 0.002 in) before making final shim corrections.",
          "Target tolerances: Angular < 0.05 mm/100mm, Parallel < 0.05 mm for standard 1500/1800 RPM drives."
        ]}
      />

      <Card>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <CardHeader>
              <CardTitle>{t('inputParameters')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                <div>
                    <h3 className="font-semibold mb-2">{t('shaftAlignment.dialReadings')}</h3>
                    <div className="grid sm:grid-cols-2 gap-4">
                        <FormField control={form.control} name="dialA" render={({ field }) => (
                            <FormItem><FormLabel>{t('shaftAlignment.dialA')}</FormLabel><FormControl><Input type="number" step="0.01" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>
                        )} />
                        <FormField control={form.control} name="dialB" render={({ field }) => (
                            <FormItem><FormLabel>{t('shaftAlignment.dialB')}</FormLabel><FormControl><Input type="number" step="0.01" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>
                        )} />
                    </div>
                </div>
                 <Separator />
                <div>
                    <h3 className="font-semibold mb-2">{t('shaftAlignment.dimensions')}</h3>
                    <div className="grid sm:grid-cols-3 gap-4">
                         <FormField control={form.control} name="dimC" render={({ field }) => (
                            <FormItem><FormLabel>{t('shaftAlignment.dimC')}</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>
                        )} />
                         <FormField control={form.control} name="dimD" render={({ field }) => (
                            <FormItem><FormLabel>{t('shaftAlignment.dimD')}</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>
                        )} />
                         <FormField control={form.control} name="dimE" render={({ field }) => (
                            <FormItem><FormLabel>{t('shaftAlignment.dimE')}</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>
                        )} />
                    </div>
                </div>
            </CardContent>
            <CardFooter className="flex-col items-start gap-4">
              <Button type="submit">{t('calculate')}</Button>
              {result && (
                <Card className="w-full bg-muted/50">
                  <CardHeader>
                    <CardTitle>{t('shaftAlignment.verticalMoves')}</CardTitle>
                  </CardHeader>
                  <CardContent className="grid sm:grid-cols-2 gap-4">
                     <div className="space-y-1">
                        <h3 className="font-semibold">{t('shaftAlignment.frontFeet')}</h3>
                        <p className="text-2xl font-bold text-primary">{result.frontFoot.toFixed(3)}</p>
                        <p className="text-sm text-muted-foreground">{result.frontFoot > 0 ? t('shaftAlignment.addShims') : t('shaftAlignment.removeShims')}</p>
                     </div>
                      <div className="space-y-1">
                        <h3 className="font-semibold">{t('shaftAlignment.backFeet')}</h3>
                        <p className="text-2xl font-bold text-primary">{result.backFoot.toFixed(3)}</p>
                        <p className="text-sm text-muted-foreground">{result.backFoot > 0 ? t('shaftAlignment.addShims') : t('shaftAlignment.removeShims')}</p>
                     </div>
                  </CardContent>
                </Card>
              )}
               <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>{t('disclaimer')}</AlertTitle>
                <AlertDescription>{t('shaftAlignment.disclaimer')}</AlertDescription>
              </Alert>
            </CardFooter>
          </form>
        </Form>
      </Card>
    </div>
  );
}
