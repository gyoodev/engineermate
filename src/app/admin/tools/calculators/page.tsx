
'use client';

import { useState, useEffect } from 'react';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, doc, setDoc } from 'firebase/firestore';
import { PageHeader, PageHeaderTitle, PageHeaderDescription } from '@/components/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from '@/hooks/use-translation';
import { electricalCalculators as calcList, maintenanceUtilities } from '@/lib/app-data';
import Link from 'next/link';
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb';

const allTools = [...calcList, ...maintenanceUtilities].filter(tool => tool.href !== '#');


export default function AdminCalculatorsPage() {
    const firestore = useFirestore();
    const { toast } = useToast();
    const { t } = useTranslation('admin');

    const settingsQuery = useMemoFirebase(() => firestore ? collection(firestore, 'calculator_settings') : null, [firestore]);
    const { data: settings, isLoading } = useCollection(settingsQuery);

    const [toolSettings, setToolSettings] = useState<{ [key: string]: boolean }>({});

    useEffect(() => {
        if (settings) {
            const initialSettings = allTools.reduce((acc, tool) => {
                const setting = settings.find(s => s.id === tool.name);
                acc[tool.name] = setting ? setting.enabled : true; // Default to enabled
                return acc;
            }, {} as { [key: string]: boolean });
            setToolSettings(initialSettings);
        } else if (!isLoading) {
            // If no settings found after loading, initialize all to true
            const initialSettings = allTools.reduce((acc, tool) => {
                acc[tool.name] = true;
                return acc;
            }, {} as { [key: string]: boolean });
            setToolSettings(initialSettings);
        }
    }, [settings, isLoading]);

    const handleToggle = async (toolName: string, enabled: boolean) => {
        if (!firestore) return;
        
        const newSettings = { ...toolSettings, [toolName]: enabled };
        setToolSettings(newSettings);

        try {
            const settingRef = doc(firestore, 'calculator_settings', toolName);
            await setDoc(settingRef, { id: toolName, enabled: enabled, name: toolName });
            toast({
                title: t('calculators.toast.successTitle'),
                description: t('calculators.toast.successDescription', { toolName: t(`calculators.calculatorNames.${toolName}`), status: enabled ? t('calculators.toast.enabled') : t('calculators.toast.disabled') }),
            });
        } catch (error: any) {
            toast({
                variant: 'destructive',
                title: t('calculators.toast.errorTitle'),
                description: error.message || t('calculators.toast.errorDescription'),
            });
            // Revert optimistic update on error
            setToolSettings(toolSettings);
        }
    };
    
    return (
        <div>
            <Breadcrumb className="mb-4">
                <BreadcrumbList>
                    <BreadcrumbItem>
                        <BreadcrumbLink asChild>
                            <Link href="/admin">Admin</Link>
                        </BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                        <BreadcrumbLink asChild>
                            <Link href="/admin/tools">Tools</Link>
                        </BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                        <BreadcrumbPage>Calculators</BreadcrumbPage>
                    </BreadcrumbItem>
                </BreadcrumbList>
            </Breadcrumb>
            <PageHeader className="pt-0 mt-0">
                <PageHeaderTitle>{t('calculators.title')}</PageHeaderTitle>
                <PageHeaderDescription>{t('calculators.description')}</PageHeaderDescription>
            </PageHeader>
            <Card>
                <CardContent className="pt-6">
                    {isLoading ? (
                        <div className="flex justify-center items-center h-40"><Loader2 className="animate-spin h-8 w-8" /></div>
                    ) : (
                        <div className="space-y-6">
                            {allTools.map((tool) => (
                                <div key={tool.name} className="flex items-center justify-between p-4 border rounded-lg">
                                    <div>
                                        <h3 className="font-semibold text-base">{t(`calculators.calculatorNames.${tool.name}`)}</h3>
                                        <p className="text-sm text-muted-foreground">{t(`calculators.calculatorDescriptions.${tool.description}`)}</p>
                                    </div>
                                    <Switch
                                        id={tool.name}
                                        checked={toolSettings[tool.name] ?? true}
                                        onCheckedChange={(checked) => handleToggle(tool.name, checked)}
                                        aria-label={`Toggle ${t(`calculators.calculatorNames.${tool.name}`)}`}
                                    />
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
