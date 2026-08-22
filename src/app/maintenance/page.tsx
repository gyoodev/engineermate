'use client';

import React, { useEffect, useRef, useState, useMemo } from 'react';
import { gsap } from 'gsap';
import {
  Wrench,
  Cog,
  Droplets,
  CircleDot,
  RotateCw,
  Ruler,
  Thermometer,
  BellRing,
  ClipboardList,
  Zap,
  Search,
  ArrowRight,
  Sparkles,
  Database,
  Gauge
} from 'lucide-react';
import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { PageHeaderTitle, PageHeaderDescription } from '@/components/page-header';
import { useTranslation } from '@/hooks/use-translation';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface MaintenanceItem {
  id: string;
  category: 'mechanical' | 'fluids' | 'assets';
  name: string;
  description: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  tag: string;
}

const UTILITIES: MaintenanceItem[] = [
  { id: 'reliabilityCalculator', name: 'RAMS Reliability, MTBF & MTTR Solver', category: 'assets', description: 'Calculate MTBF, MTTR, failure rate λ, availability, and mission survival probability per ISO 14224.', href: '/tools/reliability-mtbf-mttr', icon: Gauge, tag: 'RAMS / Mate+' },
  { id: 'beltAndPulley', name: 'Belt & Pulley Speed Ratio', category: 'mechanical', description: 'Calculate driven RPM, speed ratios, center distance, and torque transfer.', href: '/tools/belt-pulley-speed', icon: Cog, tag: 'Transmission' },
  { id: 'pumpFlowAndEfficiency', name: 'Centrifugal Pump Performance', category: 'fluids', description: 'Analyze pump head, flow rate, hydraulic efficiency, and power curves.', href: '/tools/pump-flow', icon: Droplets, tag: 'Hydraulics' },
  { id: 'bearingLife', name: 'ISO 281 Bearing Rating Life', category: 'mechanical', description: 'Estimate nominal L10h bearing lifespan based on dynamic load and RPM.', href: '/tools/bearing-life', icon: CircleDot, tag: 'Bearings' },
  { id: 'motorRPMCalculator', name: 'Motor Synchronous Speed (RPM)', category: 'mechanical', description: 'Determine synchronous speed and operating slip percentage from frequency & poles.', href: '/tools/motor-rpm', icon: Zap, tag: 'Motors' },
  { id: 'torqueConverter', name: 'Torque & Power Converter', category: 'mechanical', description: 'Convert between Nm, ft-lb, in-lb, and solve mechanical power output (kW/HP).', href: '/tools/torque-converter', icon: RotateCw, tag: 'Torque' },
  { id: 'beltLengthCalculator', name: 'V-Belt & Timing Belt Length', category: 'mechanical', description: 'Calculate pitch length, wrap angles, and center distance for two-pulley drives.', href: '/tools/belt-length-calculator', icon: Ruler, tag: 'Belts' },
  { id: 'thermalExpansion', name: 'Thermal Expansion & Clearance', category: 'mechanical', description: 'Compute linear elongation of shafts and piping runs under operating heat.', href: '/tools/thermal-expansion', icon: Thermometer, tag: 'Thermal' },
  { id: 'equipmentDatabase', name: 'Plant Asset & Equipment Database', category: 'assets', description: 'Search, log, and manage factory machinery nameplate records and manuals.', href: '/equipment', icon: Database, tag: 'Asset DB' },
];

export default function MaintenancePage() {
  const { t } = useTranslation('maintenance');
  const mainContainerRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const filteredUtilities = useMemo(() => {
    return UTILITIES.filter((item) => {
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
              <Wrench className="w-3.5 h-3.5 mr-1 inline" /> Reliability &amp; Maintenance
            </Badge>
          </div>
          <PageHeaderTitle className="text-xl sm:text-3xl font-bold tracking-tight">
            {t('title') || 'Maintenance Utilities & Sizing'}
          </PageHeaderTitle>
          <PageHeaderDescription className="text-xs text-muted-foreground">
            {t('description') || 'Essential utilities for mechanical transmission, bearing lifespan, pump flow, and thermal expansion.'}
          </PageHeaderDescription>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t('searchPlaceholder') || 'Search maintenance utilities...'}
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
            { id: 'all', labelKey: 'categories.all', defaultLabel: 'All Utilities' },
            { id: 'mechanical', labelKey: 'categories.mechanical', defaultLabel: '⚙️ Mechanical & Drives' },
            { id: 'fluids', labelKey: 'categories.fluids', defaultLabel: '💧 Hydraulics & Pumps' },
            { id: 'assets', labelKey: 'categories.assets', defaultLabel: '📦 Asset Database' },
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
        {filteredUtilities.map((util) => {
          const Icon = util.icon;
          return (
            <Link href={util.href} key={util.id} className="flex group">
              <Card className="glass-card card-top-accent w-full flex flex-col justify-between cursor-pointer border hover:border-primary/60 transition-all duration-300">
                <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-3">
                  <div className="flex items-start justify-between mb-2 sm:mb-3">
                    <div className="p-2.5 sm:p-3 rounded-2xl bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300 shadow-sm">
                      <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
                    </div>
                    <Badge variant="secondary" className="text-[10px] font-medium font-mono">
                      {util.tag}
                    </Badge>
                  </div>
                  <CardTitle className="text-sm sm:text-base font-semibold group-hover:text-primary transition-colors line-clamp-1">
                    {t(util.id) || util.name}
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex-grow p-4 sm:p-6 pt-0 pb-3 sm:pb-4">
                  <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed line-clamp-3">
                    {t(util.id + 'Desc') || util.description}
                  </p>
                </CardContent>
                <div className="px-4 sm:px-6 pb-3 sm:pb-4 pt-0 flex items-center text-xs font-semibold text-primary group-hover:translate-x-1 transition-transform">
                  {t('launchTool') || 'Launch Utility'} <ArrowRight className="w-3.5 h-3.5 ml-1" />
                </div>
              </Card>
            </Link>
          );
        })}
      </div>

      {filteredUtilities.length === 0 && (
        <div className="text-center py-12 text-muted-foreground glass-panel rounded-2xl">
          <Search className="w-8 h-8 mx-auto mb-2 opacity-40 text-primary" />
          <p className="font-semibold text-sm text-foreground">{t('noToolsFound') || 'No utilities found'}</p>
          <p className="text-xs mt-1">Try adjusting your search query or selected category.</p>
        </div>
      )}
    </div>
  );
}
