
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
import { Scaling, ChevronsRight, Crown, Loader2, AlertTriangle } from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import Link from 'next/link';

const formSchema = z.object({
  realPower: z.coerce.number().positive(),
  currentPowerFactor: z.coerce.number().min(0).max(1),
  targetPowerFactor: z.coerce.number().min(0).max(1),
}).refine(data => data.targetPowerFactor > data.currentPowerFactor, {
  message: "Target PF must be higher than current PF",
  path: ["targetPowerFactor"],
});

export default function PowerFactorPage() {
  const { t } = useTranslation('tools');
  const [result, setResult] = useState<number | null>(null);
   const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const userProfileRef = useMemoFirebase(() => (user ? doc(firestore, 'users', user.uid) : null), [user, firestore]);
  const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileRef);


  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      currentPowerFactor: 0.7,
      targetPowerFactor: 0.95,
      realPower: '' as any,
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    const { realPower, currentPowerFactor, targetPowerFactor } = values;
    
    const initialAngle = Math.acos(currentPowerFactor);
    const targetAngle = Math.acos(targetPowerFactor);

    const initialKVAR = realPower * Math.tan(initialAngle);
    const targetKVAR = realPower * Math.tan(targetAngle);

    const requiredKVAR = initialKVAR - targetKVAR;

    setResult(requiredKVAR);
  }

  if (isUserLoading || isProfileLoading) {
    return (
      <div className="container mx-auto px-4 py-8 flex justify-center items-center h-96">
        <Loader2 className="animate-spin h-10 w-10" />
      </div>
    );
  }

  const isPremiumUser = userProfile?.roleId === 'admin' || userProfile?.roleId === 'mate+';

  if (!isPremiumUser) {
    return (
       <div className="container mx-auto px-4 py-8">
        <PageHeader>
          <PageHeaderTitle><Scaling className="w-8 h-8 mr-2 inline-block" /> {t('powerFactor.title')}</PageHeaderTitle>
          <PageHeaderDescription>{t('powerFactor.description')}</PageHeaderDescription>
        </PageHeader>
        <Alert variant="destructive">
          <Crown className="h-4 w-4" />
          <AlertTitle>This is a Mate+ Premium Feature</AlertTitle>
          <AlertDescription>
            This tool is exclusive to Mate+ subscribers. Your current plan does not include access.
            <Button asChild className="mt-4">
              <Link href="/profile">Upgrade to Mate+</Link>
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
          <Scaling className="w-8 h-8 mr-2 inline-block" />
          {t('powerFactor.title')}
        </PageHeaderTitle>
        <PageHeaderDescription>{t('powerFactor.description')}</PageHeaderDescription>
      </PageHeader>

      <Card>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <CardHeader>
              <CardTitle>{t('inputParameters')}</CardTitle>
            </CardHeader>
            <CardContent className="grid sm:grid-cols-3 gap-6">
              <FormField
                control={form.control}
                name="realPower"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('powerFactor.realPower')}</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="e.g., 100" {...field} value={field.value ?? ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
               <FormField
                control={form.control}
                name="currentPowerFactor"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('powerFactor.currentPf')}</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" placeholder="e.g., 0.70" {...field} value={field.value ?? ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="targetPowerFactor"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('powerFactor.targetPf')}</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" placeholder="e.g., 0.95" {...field} value={field.value ?? ''} />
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
                      {t('powerFactor.requiredKvar')}
                      <ChevronsRight className="w-6 h-6 mx-2" />
                      <span className="text-primary">{result.toFixed(2)} kVAR</span>
                    </p>
                  </CardContent>
                </Card>
              )}
               <Alert>
                  <AlertTriangle className="h-4 w-4" />
                  <AlertTitle>{t('disclaimer')}</AlertTitle>
                  <AlertDescription>{t('powerFactor.disclaimer')}</AlertDescription>
                </Alert>
            </CardFooter>
          </form>
        </Form>
      </Card>
    </div>
  );
}
