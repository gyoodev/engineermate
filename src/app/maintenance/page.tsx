'use client';

import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Wrench, Cog, Droplets, CircleDot, Zap, BellRing, ClipboardList, Activity, GitCommitHorizontal } from "lucide-react";
import Link from "next/link";
import { useTranslation } from "@/hooks/use-translation";

const utilities = [
  { name: 'beltAndPulley', icon: Cog, description: 'calculateSpeedAndRatios', href: '/tools/belt-pulley-speed' },
  { name: 'pumpFlowAndEfficiency', icon: Droplets, description: 'analyzePumpPerformance', href: '/tools/pump-flow' },
  { name: 'bearingLife', icon: CircleDot, description: 'estimateBearingLifespan', href: '/tools/bearing-life' },
  { name: 'motorRPMCalculator', icon: Zap, description: 'determineMotorSpeed', href: '/tools/motor-rpm' },
  { name: 'vibrationAnalysis', icon: Activity, description: 'identifyPotentialIssues', href: '/tools/vibration-analysis' },
  { name: 'shaftAlignment', icon: GitCommitHorizontal, description: 'calculateAndCorrectMisalignment', href: '/tools/shaft-alignment' },
  { name: 'lubricationReminders', icon: BellRing, description: 'setAndManageSchedules', href: '#' },
  { name: 'inspectionChecklists', icon: ClipboardList, description: 'standardizeInspections', href: '#' },
];

export default function MaintenancePage() {
  const { t } = useTranslation('maintenance');

  return (
    <div className="container mx-auto px-4 py-8">
      <PageHeader>
        <PageHeaderTitle>
          <Wrench className="w-8 h-8 mr-2 inline-block" />
          {t('title')}
        </PageHeaderTitle>
        <PageHeaderDescription>{t('description')}</PageHeaderDescription>
      </PageHeader>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {utilities.map((util) => (
          <Link href={util.href} key={util.name} className="flex">
            <Card className="hover:border-primary/80 hover:shadow-lg transition-all duration-300 cursor-pointer group w-full flex flex-col">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-lg font-medium">{t(util.name)}</CardTitle>
                <util.icon className="w-6 h-6 text-muted-foreground group-hover:text-primary transition-colors" />
              </CardHeader>
              <CardContent className="flex-grow">
                <p className="text-sm text-muted-foreground">{t(util.description)}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
