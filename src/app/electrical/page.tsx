'use client';

import React, { useEffect, useRef, useState, useMemo } from 'react';
import { gsap } from 'gsap';
import {
  CircuitBoard,
  Bolt,
  Cable,
  Zap,
  Cpu,
  Timer,
  Palette,
  Combine,
  Repeat,
  Search,
  ArrowRight,
  Sparkles,
  Layers,
  Radio,
  SlidersHorizontal,
  Hash
} from 'lucide-react';
import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { PageHeaderTitle, PageHeaderDescription } from '@/components/page-header';
import { useTranslation } from '@/hooks/use-translation';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface CalculatorItem {
  id: string;
  category: 'power' | 'motors' | 'plc' | 'components' | 'general';
  name: string;
  description: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  tag: string;
}

const CALCULATORS: CalculatorItem[] = [
  { id: 'ohmsLaw', name: 'Ohm\'s Law & DC Power', category: 'power', description: 'Compute voltage, current, resistance, and electrical wattage with graphical formula wheel.', href: '/tools/ohms-law', icon: Bolt, tag: 'DC Circuits' },
  { id: 'cableSizing', name: 'Cable Sizing & Voltage Drop', category: 'power', description: 'Determine conductor cross-section based on ampacity, derating factors, and IEC/NEC limits.', href: '/tools/cable-sizing', icon: Cable, tag: 'Wiring' },
  { id: 'threePhasePower', name: '3-Phase AC Power (kW/kVA)', category: 'power', description: 'Solve true, reactive, and apparent power, power factor, and line-to-line current.', href: '/tools/three-phase-power', icon: Zap, tag: 'AC Power' },
  { id: 'motorCurrent', name: 'Motor Full Load Amps (FLA)', category: 'motors', description: 'Estimate nominal and startup inrush currents for single and 3-phase induction motors.', href: '/tools/motor-current', icon: Cpu, tag: 'Motors' },
  { id: 'modbusCalculator', name: 'Modbus RTU/TCP & CRC-16 Inspector', category: 'plc', description: 'Compute CRC-16 checksums, build frames, map PLC registers, and decode 32-bit float words.', href: '/tools/modbus-calculator', icon: Radio, tag: 'Fieldbus' },
  { id: 'analogSignalScaling', name: 'PLC Analog Signal & Sensor Scaling', category: 'plc', description: 'Scale 4-20mA, 0-10V, and ADC counts to engineering units, test NAMUR NE43, and generate SCL code.', href: '/tools/analog-signal-scaling', icon: SlidersHorizontal, tag: 'Scaling' },
  { id: 'plcIoAddressing', name: 'PLC I/O Addressing Converter', category: 'plc', description: 'Convert Siemens, Rockwell, and Modbus rack/slot/bit registers and memory words.', href: '/tools/plc-io', icon: Cpu, tag: 'PLC' },
  { id: 'plcTimerConverter', name: 'PLC Timer & Timebase Converter', category: 'plc', description: 'Convert timer presets (ms, s, time base words) into readable runtime durations.', href: '/tools/plc-timer-converter', icon: Timer, tag: 'Automation' },
  { id: 'pcbTraceWidth', name: 'PCB Trace Width & Current (IPC-2152)', category: 'components', description: 'Calculate required track width, copper cross-section, resistance, voltage drop, and high-voltage clearance.', href: '/tools/pcb-trace-width', icon: CircuitBoard, tag: 'PCB' },
  { id: 'smdDecoder', name: 'SMD Component Code & EIA-96 Decoder', category: 'components', description: 'Decode 3/4-digit SMD resistors, EIA-96 precision markings, and 3-digit capacitor values.', href: '/tools/smd-code-calculator', icon: Hash, tag: 'SMD / SMT' },
  { id: 'resistorColorCode', name: 'Resistor 4/5/6 Band Color Code', category: 'components', description: 'Decode through-hole resistor color bands, multiplier values, and tolerance ratings.', href: '/tools/resistor-color-code', icon: Palette, tag: 'Passive' },
  { id: 'seriesParallelCalculator', name: 'Series & Parallel Combinations', category: 'components', description: 'Calculate equivalent impedance for resistor, capacitor, and inductor networks.', href: '/tools/series-parallel-calculator', icon: Combine, tag: 'Circuits' },
  { id: 'unitConverter', name: 'Engineering Unit Converter', category: 'general', description: 'Convert pressure, torque, length, power, energy, and temperature with high precision.', href: '/tools/unit-converter', icon: Repeat, tag: 'Units' },
];

export default function ElectricalPage() {
  const { t } = useTranslation('calculators');
  const mainContainerRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const filteredCalculators = useMemo(() => {
    return CALCULATORS.filter((item) => {
      const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
      const q = searchQuery.toLowerCase().trim();
      const localizedName = (t(item.id) || item.name).toLowerCase();
      const localizedDesc = (t(item.id + 'Desc') || item.description).toLowerCase();
      const matchesSearch =
        q === '' ||
        localizedName.includes(q) ||
        localizedDesc.includes(q) ||
        item.tag.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [selectedCategory, searchQuery, t]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      if (mainContainerRef.current) {
        gsap.to(mainContainerRef.current, { autoAlpha: 1, duration: 0.4 });
      }
      if (headerRef.current) {
        gsap.from(headerRef.current, {
          duration: 0.6,
          y: 20,
          autoAlpha: 0,
          ease: 'power3.out',
        });
      }
    }, mainContainerRef);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={mainContainerRef} className="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8 opacity-0 space-y-6 sm:space-y-8">
      <div ref={headerRef} className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Badge className="bg-primary/15 text-primary border-primary/30 text-xs font-semibold px-2.5 py-0.5">
              <CircuitBoard className="w-3.5 h-3.5 mr-1 inline" /> Electrical Engineering
            </Badge>
          </div>
          <PageHeaderTitle className="text-xl sm:text-3xl font-bold tracking-tight">
            {t('title') || 'Electrical Calculators & Tools'}
          </PageHeaderTitle>
          <PageHeaderDescription className="text-xs text-muted-foreground">
            {t('description') || 'Comprehensive suite of precision calculators for electrical engineers and technicians.'}
          </PageHeaderDescription>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t('searchPlaceholder') || 'Search electrical calculators...'}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-9 text-xs rounded-full bg-card/60 w-full"
          />
        </div>
      </div>

      {/* Category Pills */}
      <div className="w-full overflow-x-auto pb-1 -mx-1 px-1">
        <div className="flex items-center gap-1.5 min-w-max">
          {[
            { id: 'all', labelKey: 'categories.all', defaultLabel: 'All Calculators' },
            { id: 'power', labelKey: 'categories.power', defaultLabel: '⚡ Power & Current' },
            { id: 'motors', labelKey: 'categories.motors', defaultLabel: '🔄 Motors & Sizing' },
            { id: 'plc', labelKey: 'categories.plc', defaultLabel: '💻 PLC & Automation' },
            { id: 'components', labelKey: 'categories.components', defaultLabel: '🎛️ Circuit Components' },
            { id: 'general', labelKey: 'categories.general', defaultLabel: '📐 Unit Conversion' },
          ].map((cat) => (
            <Button
              key={cat.id}
              variant={selectedCategory === cat.id ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory(cat.id)}
              className="rounded-full text-xs font-medium px-3.5 h-7 sm:h-8 whitespace-nowrap"
            >
              {t(cat.labelKey) || cat.defaultLabel}
            </Button>
          ))}
        </div>
      </div>

      {/* Grid */}
      <div ref={gridRef} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-6">
        {filteredCalculators.map((calc) => {
          const Icon = calc.icon;
          return (
            <Link href={calc.href} key={calc.id} className="flex group">
              <Card className="glass-card card-top-accent w-full flex flex-col justify-between cursor-pointer border hover:border-primary/60 transition-all duration-300">
                <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-3">
                  <div className="flex items-start justify-between mb-2 sm:mb-3">
                    <div className="p-2.5 sm:p-3 rounded-2xl bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300 shadow-sm">
                      <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
                    </div>
                    <Badge variant="secondary" className="text-[10px] font-medium font-mono">
                      {calc.tag}
                    </Badge>
                  </div>
                  <CardTitle className="text-sm sm:text-base font-semibold group-hover:text-primary transition-colors line-clamp-1">
                    {t(calc.id) || calc.name}
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex-grow p-4 sm:p-6 pt-0 pb-3 sm:pb-4">
                  <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed line-clamp-3">
                    {t(calc.id + 'Desc') || calc.description}
                  </p>
                </CardContent>
                <div className="px-4 sm:px-6 pb-3 sm:pb-4 pt-0 flex items-center text-xs font-semibold text-primary group-hover:translate-x-1 transition-transform">
                  {t('launchCalculator') || 'Launch Calculator'} <ArrowRight className="w-3.5 h-3.5 ml-1" />
                </div>
              </Card>
            </Link>
          );
        })}
      </div>

      {filteredCalculators.length === 0 && (
        <div className="text-center py-12 text-muted-foreground glass-panel rounded-2xl">
          <Search className="w-8 h-8 mx-auto mb-2 opacity-40 text-primary" />
          <p className="font-semibold text-sm text-foreground">{t('noCalculatorsFound') || 'No calculators found'}</p>
          <p className="text-xs mt-1">Try adjusting your search query or selected category.</p>
        </div>
      )}
    </div>
  );
}
