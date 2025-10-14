'use client';

import {
  Calculator,
  Bolt,
  Cable,
  Scaling,
  Gauge,
  Cpu,
  Repeat,
  Zap,
} from 'lucide-react';
import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { PageHeader, PageHeaderTitle, PageHeaderDescription } from '@/components/page-header';
import { useTranslation } from '@/hooks/use-translation';


const calculators = [
  { name: "ohmsLaw", icon: Bolt, description: 'voltageCurrentResistance', href: '/tools/ohms-law' },
  { name: 'cableSizing', icon: Cable, description: 'calculateRequiredCableGauge', href: '/tools/cable-sizing' },
  { name: 'powerFactor', icon: Scaling, description: 'improveSystemEfficiency', href: '/tools/power-factor' },
  { name: 'threePhasePower', icon: Zap, description: 'kwKvaAndPowerCalculations', href: '/tools/three-phase-power' },
  { name: 'motorCurrent', icon: Gauge, description: 'fullLoadCurrentEstimations', href: '/tools/motor-current' },
  { name: 'plcIoAddressing', icon: Cpu, description: 'convertAddressesFormats', href: '/tools/plc-io' },
  { name: 'unitConverter', icon: Repeat, description: 'pressureLengthTempMore', href: '/tools/unit-converter' },
];

export default function HomePage() {
  const { t } = useTranslation('calculators');

  return (
    <div className="container mx-auto px-4 py-8">
      <PageHeader>
        <PageHeaderTitle>
          <Calculator className="w-8 h-8 mr-2 inline-block" />
          {t('title')}
        </PageHeaderTitle>
        <PageHeaderDescription>{t('description')}</PageHeaderDescription>
      </PageHeader>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {calculators.map((calculator) => (
          <Link href={calculator.href} key={calculator.name}>
            <Card className="hover:border-primary/80 hover:shadow-lg transition-all duration-300 cursor-pointer group">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-lg font-medium">{t(calculator.name)}</CardTitle>
                <calculator.icon className="w-6 h-6 text-muted-foreground group-hover:text-primary transition-colors" />
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{t(calculator.description)}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
