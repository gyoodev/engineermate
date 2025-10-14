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
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { PageHeader, PageHeaderTitle, PageHeaderDescription } from '@/components/page-header';

const calculators = [
  { name: "Ohm's Law", icon: Bolt, description: 'Voltage, current & resistance' },
  { name: 'Cable Sizing', icon: Cable, description: 'Calculate required cable gauge' },
  { name: 'Power Factor', icon: Scaling, description: 'Improve system efficiency' },
  { name: 'Three-Phase Power', icon: Zap, description: 'KW, KVA, and power calculations' },
  { name: 'Motor Current', icon: Gauge, description: 'Full load current estimations' },
  { name: 'PLC I/O Addressing', icon: Cpu, description: 'Convert addresses formats' },
  { name: 'Unit Converter', icon: Repeat, description: 'Pressure, length, temp & more' },
];

export default function HomePage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <PageHeader>
        <PageHeaderTitle>
          <Calculator className="w-8 h-8 mr-2 inline-block" />
          Engineering Calculators
        </PageHeaderTitle>
        <PageHeaderDescription>Quick and accurate tools for your daily engineering tasks.</PageHeaderDescription>
      </PageHeader>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {calculators.map((calculator) => (
          <Card key={calculator.name} className="hover:border-primary/80 hover:shadow-lg transition-all duration-300 cursor-pointer group">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-lg font-medium">{calculator.name}</CardTitle>
              <calculator.icon className="w-6 h-6 text-muted-foreground group-hover:text-primary transition-colors" />
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{calculator.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
