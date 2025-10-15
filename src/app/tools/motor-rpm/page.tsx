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

const formSchema = z.object({
  frequency: z.coerce.number().positive(),
  poles: z.coerce.number().int().positive().multipleOf(2, 'Poles must be an even number'),
});

export default function MotorRpmPage() {
  const { t } = useTranslation('tools');
  const [synchronousSpeed, setSynchronousSpeed] = useState<number | null>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      frequency: 60,
      poles: 4,
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    const { frequency, poles } = values;
    const speed = (120 * frequency) / poles;
    setSynchronousSpeed(speed);
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <PageHeader>
        <PageHeaderTitle>
          <Zap className="w-8 h-8 mr-2 inline-block" />
          {t('motorRpm.title')}
        </PageHeaderTitle>
        <PageHeaderDescription>{t('motorRpm.description')}</PageHeaderDescription>
      </PageHeader>

      <Card>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <CardHeader>
              <CardTitle>{t('motorRpm.inputParameters')}</CardTitle>
            </CardHeader>
            <CardContent className="grid sm:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="frequency"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('motorRpm.frequency')}</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="e.g., 60" {...field} value={field.value ?? ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="poles"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('motorRpm.poles')}</FormLabel>
                    <FormControl>
                      <Input type="number" step="2" placeholder="e.g., 4" {...field} value={field.value ?? ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
            <CardFooter className="flex-col items-start gap-4">
              <Button type="submit">{t('calculate')}</Button>
              {synchronousSpeed !== null && (
                <Card className="w-full bg-muted/50">
                  <CardHeader>
                    <CardTitle>{t('result')}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold flex items-center">
                      {t('motorRpm.synchronousSpeed')}
                      <ChevronsRight className="w-6 h-6 mx-2" />
                      <span className="text-primary">{synchronousSpeed.toFixed(0)} RPM</span>
                    </p>
                    <p className="text-sm text-muted-foreground mt-2">{t('motorRpm.note')}</p>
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
