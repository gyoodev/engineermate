'use client';

import React, { useState, useMemo } from 'react';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { useUserRole } from '@/hooks/useUserRole';
import {
  Loader2,
  Crown,
  AlertTriangle,
  BrainCircuit,
  Activity,
  GitCommitHorizontal,
  CircleDot,
  Scaling,
  Droplets,
  Barcode,
  Eye,
  RotateCw,
  Thermometer,
  Zap,
  Sparkles,
  Search,
  ArrowRight,
  ShieldCheck,
  Cpu,
  Layers,
  Wrench,
  Gauge
} from 'lucide-react';
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import Link from 'next/link';
import { useTranslation } from "@/hooks/use-translation";

interface ToolItem {
  id: string;
  name: string;
  category: 'ai' | 'mechanical' | 'electrical' | 'fluid';
  title: string;
  description: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  isNew?: boolean;
  tag: string;
}

const PREMIUM_TOOLS: ToolItem[] = [
  {
    id: 'ai-copilot',
    name: 'ai-copilot',
    category: 'ai',
    title: 'AI Engineering Diagnostics Co-Pilot',
    description: 'Multi-parameter machinery failure mode probability, criticality ranking, and automated SOP remediation.',
    href: '/tools/ai-copilot',
    icon: BrainCircuit,
    isNew: true,
    tag: 'AI Diagnostic',
  },
  {
    id: 'hydraulic-simulator',
    name: 'hydraulic-simulator',
    category: 'fluid',
    title: 'Hydraulic & Pipe Flow Dynamics Simulator',
    description: 'Real-time Darcy-Weisbach friction solver, Reynolds regime dynamics, head loss, and pump power sizing.',
    href: '/tools/hydraulic-simulator',
    icon: Droplets,
    isNew: true,
    tag: 'Simulation',
  },
  {
    id: 'predictive-maintenance',
    name: 'predictive-maintenance',
    category: 'ai',
    title: 'Predictive Failure Analysis',
    description: 'Leverage machine learning to analyze runtime sensor telemetry and predict maintenance windows.',
    href: '/predictive-maintenance',
    icon: Cpu,
    tag: 'AI Predictive',
  },
  {
    id: 'part-recognizer',
    name: 'part-recognizer',
    category: 'ai',
    title: 'AI Component & Part Recognizer',
    description: 'Upload visual photos of industrial components to automatically detect part numbers and specs.',
    href: '/tools/part-recognizer',
    icon: Eye,
    tag: 'AI Vision',
  },
  {
    id: 'barcode-scanner',
    name: 'barcode-scanner',
    category: 'ai',
    title: 'Industrial Barcode & QR Scanner',
    description: 'Instant camera-based part identification, datasheet lookup, and inventory linking.',
    href: '/tools/barcode-scanner',
    icon: Barcode,
    tag: 'Scanner',
  },
  {
    id: 'vibration-analysis',
    name: 'vibration-analysis',
    category: 'mechanical',
    title: 'ISO 10816 Vibration Severity Analysis',
    description: 'Evaluate machine health velocity RMS, peak acceleration, and spectral frequency alarms.',
    href: '/tools/vibration-analysis',
    icon: Activity,
    tag: 'Mechanical',
  },
  {
    id: 'shaft-alignment',
    name: 'shaft-alignment',
    category: 'mechanical',
    title: 'Precision Shaft Alignment & Shimming',
    description: 'Calculate front and rear foot shimming corrections for dial indicator and laser alignment.',
    href: '/tools/shaft-alignment',
    icon: GitCommitHorizontal,
    tag: 'Mechanical',
  },
  {
    id: 'bearing-life',
    name: 'bearing-life',
    category: 'mechanical',
    title: 'ISO 281 Bearing Rating Life (L10h)',
    description: 'Calculate basic and modified rating life considering dynamic load and lubrication viscosity ratio.',
    href: '/tools/bearing-life',
    icon: RotateCw,
    tag: 'Mechanical',
  },
  {
    id: 'thermal-expansion',
    name: 'thermal-expansion',
    category: 'mechanical',
    title: 'Thermal Growth & Expansion Solver',
    description: 'Compute thermal elongation for shafts, piping runs, and machine frames under thermal gradients.',
    href: '/tools/thermal-expansion',
    icon: Thermometer,
    tag: 'Thermal',
  },
  {
    id: 'power-factor',
    name: 'power-factor',
    category: 'electrical',
    title: 'Power Factor & Capacitor Bank Sizing',
    description: 'Determine required kVAR compensation to eliminate utility reactive power penalties.',
    href: '/tools/power-factor',
    icon: Scaling,
    tag: 'Electrical',
  },
  {
    id: 'cable-sizing',
    name: 'cable-sizing',
    category: 'electrical',
    title: 'IEC/NEC Voltage Drop & Cable Sizing',
    description: 'Determine optimal conductor cross-section based on ampacity, derating factors, and voltage drop.',
    href: '/tools/cable-sizing',
    icon: Zap,
    tag: 'Electrical',
  },
  {
    id: 'pump-flow',
    name: 'pump-flow',
    category: 'fluid',
    title: 'Centrifugal Pump Performance & Affinity',
    description: 'Calculate pump affinity law scaling for impeller diameter trims and speed changes.',
    href: '/tools/pump-flow',
    icon: Gauge,
    tag: 'Fluid',
  },
];

export default function MatePlusPage() {
  const { isPremium, isLoading: isRoleLoading } = useUserRole();
  const { t, isLoading: isTranslationsLoading } = useTranslation('mateplus');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const filteredTools = useMemo(() => {
    return PREMIUM_TOOLS.filter((tool) => {
      const matchesCategory = selectedCategory === 'all' || tool.category === selectedCategory;
      const matchesSearch =
        searchQuery.trim() === '' ||
        tool.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tool.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tool.tag.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [selectedCategory, searchQuery]);

  if (isRoleLoading || isTranslationsLoading) {
    return (
      <div className="container mx-auto px-4 py-8 flex justify-center items-center h-96">
        <Loader2 className="animate-spin h-10 w-10 text-primary" />
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Badge className="bg-role-mateplus text-white font-semibold text-xs px-2.5 py-0.5 shadow-sm">
              <Crown className="w-3.5 h-3.5 mr-1 inline" /> Mate+ Suite
            </Badge>
            {isPremium && (
              <Badge variant="outline" className="text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-xs">
                <ShieldCheck className="w-3 h-3 mr-1 inline" /> Access Active
              </Badge>
            )}
          </div>
          <PageHeaderTitle className="text-3xl font-bold tracking-tight">
            {t('title') || 'Mate+ Premium Engineering Suite'}
          </PageHeaderTitle>
          <PageHeaderDescription className="text-base text-muted-foreground mt-1">
            {t('description') || 'Professional AI diagnostics, physical simulations, and precision engineering calculators.'}
          </PageHeaderDescription>
        </div>

        {!isPremium && (
          <Button asChild size="lg" className="bg-role-mateplus hover:bg-role-mateplus/90 text-white font-semibold shadow-lg">
            <Link href="/subscription">
              <Crown className="w-4 h-4 mr-2" /> Upgrade to Mate+
            </Link>
          </Button>
        )}
      </div>

      {/* Non-Subscribed Banner */}
      {!isPremium && (
        <Card className="border-role-mateplus/40 bg-role-mateplus/5 mt-6 mb-8">
          <CardContent className="p-6 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="p-3 rounded-full bg-role-mateplus/10 text-role-mateplus flex-shrink-0">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-foreground">Unlock Full Professional Access</h3>
                <p className="text-sm text-muted-foreground mt-0.5">
                  Subscribe to Mate+ to access all 12 precision tools including AI Diagnostics Co-Pilot, Hydraulic Simulator, Vibration Severity, and CAD part recognition.
                </p>
              </div>
            </div>
            <Button asChild className="bg-role-mateplus hover:bg-role-mateplus/90 text-white font-medium whitespace-nowrap">
              <Link href="/subscription">
                View Plans & Pricing <ArrowRight className="w-4 h-4 ml-1.5" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Search and Category Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 mt-6 mb-8">
        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 sm:pb-0">
          {[
            { id: 'all', label: 'All Tools' },
            { id: 'ai', label: 'AI & Diagnostics' },
            { id: 'mechanical', label: 'Mechanical' },
            { id: 'electrical', label: 'Electrical' },
            { id: 'fluid', label: 'Fluid & Thermal' },
          ].map((cat) => (
            <Button
              key={cat.id}
              variant={selectedCategory === cat.id ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory(cat.id)}
              className="rounded-full text-xs font-medium px-4 h-8 whitespace-nowrap"
            >
              {cat.label}
            </Button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative min-w-[240px] sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search premium tools..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-9 text-xs rounded-full bg-card/60"
          />
        </div>
      </div>

      {/* Tools Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredTools.map((tool) => {
          const Icon = tool.icon;
          return (
            <Link href={tool.href} key={tool.id} className="flex group">
              <Card className="glass-card card-top-accent w-full flex flex-col justify-between cursor-pointer border hover:border-primary/60">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between mb-3">
                    <div className="p-3 rounded-2xl bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300 shadow-sm">
                      <Icon className="w-6 h-6" />
                    </div>
                    <div className="flex items-center gap-1.5">
                      {tool.isNew && (
                        <Badge className="bg-primary text-primary-foreground text-[10px] font-bold px-2 py-0.5 uppercase tracking-wider animate-pulse">
                          New
                        </Badge>
                      )}
                      <Badge variant="secondary" className="text-[10px] font-medium">
                        {tool.tag}
                      </Badge>
                    </div>
                  </div>
                  <CardTitle className="text-base font-semibold group-hover:text-primary transition-colors line-clamp-1">
                    {tool.title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex-grow pb-4">
                  <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">
                    {tool.description}
                  </p>
                </CardContent>
                <div className="px-6 pb-4 pt-0 flex items-center text-xs font-semibold text-primary group-hover:translate-x-1 transition-transform">
                  Launch Tool <ArrowRight className="w-3.5 h-3.5 ml-1" />
                </div>
              </Card>
            </Link>
          );
        })}
      </div>

      {filteredTools.length === 0 && (
        <div className="text-center py-16 text-muted-foreground">
          <Search className="w-10 h-10 mx-auto mb-3 opacity-40" />
          <p className="font-semibold text-foreground">No tools found</p>
          <p className="text-xs mt-1">Try adjusting your search query or selected category.</p>
        </div>
      )}
    </div>
  );
}
