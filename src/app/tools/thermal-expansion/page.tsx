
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
import { Thermometer } from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { PremiumFeatureGuard } from '@/components/premium-feature-guard';
import { ToolHelpBanner } from '@/components/tool-help-banner';

const materialCoefficients: Record<string, number> = {
  steel: 12e-6,
  aluminum: 23e-6,
  copper: 17e-6,
};

const formSchema = z.object({
  initialLength: z.coerce.number().positive(),
  tempChange: z.coerce.number(),
  material: z.string(),
  customCoefficient: z.coerce.number().optional(),
});

export default function ThermalExpansionPage() {
  const { t } = useTranslation('tools');
  const [result, setResult] = useState<number | null>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      material: 'steel',
      initialLength: '' as any,
      tempChange: '' as any,
    },
  });

  const { watch } = form;
  const selectedMaterial = watch('material');

  function onSubmit(values: z.infer<typeof formSchema>) {
    const { initialLength, tempChange, customCoefficient } = values;
    const coefficient = customCoefficient || materialCoefficients[values.material];
    
    if (!coefficient) {
        form.setError('material', { message: 'Please select a material or provide a custom coefficient.'});
        return;
    }

    const changeInLength = coefficient * initialLength * tempChange;
    setResult(changeInLength);
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <PageHeader>
        <PageHeaderTitle>
          <Thermometer className="w-8 h-8 mr-2 inline-block" />
          {t('thermalExpansion.title')}
        </PageHeaderTitle>
        <PageHeaderDescription>{t('thermalExpansion.description')}</PageHeaderDescription>
      </PageHeader>

      <ToolHelpBanner
        toolKey="thermalExpansion"
        badge="Linear Thermal Strain"
        standards={["ASTM E228", "ISO 11359"]}
        howItWorks="Solids expand as temperature rises due to atomic lattice vibrations. Dimensional growth (ΔL) is directly proportional to initial length (L₀), thermal differential (ΔT), and the material's specific Coefficient of Linear Thermal Expansion (α)."
        howToUse={[
          "Select the Alloy / Material (Carbon Steel, Aluminum, Copper, or Custom α).",
          "Enter Initial Component / Pipe Length L0.",
          "Enter Temperature Delta ΔT (T_operating - T_ambient).",
          "Click Calculate to derive total elongation ΔL in same length units."
        ]}
        formula="ΔL = α × L₀ × ΔT  |  L_final = L₀ + ΔL"
        tips={[
          "Long steam and boiler lines require expansion joints or omega loops to prevent destructive nozzle loads on connected equipment.",
          "Structural steel expands ~1.2 mm per 10 meters for every 10°C temperature rise."
        ]}
      />

      <PremiumFeatureGuard>
        <Card>
            <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
                <CardHeader>
                <CardTitle>{t('inputParameters')}</CardTitle>
                </CardHeader>
                <CardContent className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <FormField
                    control={form.control}
                    name="initialLength"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>{t('thermalExpansion.initialLength')}</FormLabel>
                        <FormControl><Input type="number" {...field} /></FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="tempChange"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>{t('thermalExpansion.tempChange')}</FormLabel>
                        <FormControl><Input type="number" {...field} /></FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="material"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>{t('thermalExpansion.material')}</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                            <SelectContent>
                                <SelectItem value="steel">{t('thermalExpansion.materials.steel')}</SelectItem>
                                <SelectItem value="aluminum">{t('thermalExpansion.materials.aluminum')}</SelectItem>
                                <SelectItem value="copper">{t('thermalExpansion.materials.copper')}</SelectItem>
                                <SelectItem value="custom">Custom</SelectItem>
                            </SelectContent>
                        </Select>
                    </FormItem>
                    )}
                />
                {selectedMaterial === 'custom' && (
                    <FormField
                    control={form.control}
                    name="customCoefficient"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>{t('thermalExpansion.customCoefficient')}</FormLabel>
                        <FormControl><Input type="number" step="any" placeholder="e.g., 1.2e-5" {...field} /></FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                )}
                </CardContent>
                <CardFooter className="flex-col items-start gap-4">
                <Button type="submit">{t('calculate')}</Button>
                {result !== null && (
                    <Card className="w-full bg-muted/50">
                    <CardHeader>
                        <CardTitle>{t('thermalExpansion.changeInLength')}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-2xl font-bold text-primary">{result.toExponential(4)}</p>
                    </CardContent>
                    </Card>
                )}
                </CardFooter>
            </form>
            </Form>
        </Card>
      </PremiumFeatureGuard>
    </div>
  );
}
