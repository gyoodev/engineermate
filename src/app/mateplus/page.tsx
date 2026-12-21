'use client';

import React, { useState, useMemo } from 'react';
import { useToolAvailability } from '@/components/tool-availability';
import { managedTools } from '@/lib/calculator-settings';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { useUserRole } from '@/hooks/useUserRole';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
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
  Gauge,
  CheckCircle2,
  Lock,
  Download,
  Calendar,
  FileCheck,
  Star,
  Flame,
  Clock,
  Timer,
  BarChart3,
  TrendingUp
} from 'lucide-react';
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import Link from 'next/link';
import { useUiText, useTranslation } from "@/hooks/use-translation";

interface ToolItem {
  id: string;
  name: string;
  category: 'kpi' | 'ai' | 'mechanical' | 'electrical' | 'fluid' | 'workbench';
  title: string;
  description: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  isNew?: boolean;
  tag: string;
  statsHighlight?: string;
}

const PREMIUM_TOOLS: ToolItem[] = [
  {
    id: 'mttr-calculator',
    name: 'mttr-calculator',
    category: 'kpi',
    title: 'MTTR (Mean Time To Repair) Calculator',
    description: 'Calculate average corrective maintenance and recovery duration per incident to evaluate maintainability and technician efficiency.',
    href: '/tools/reliability-mtbf-mttr?tab=aggregate&focus=mttr',
    icon: Clock,
    isNew: true,
    tag: 'Maintenance KPI',
    statsHighlight: 'ISO 14224',
  },
  {
    id: 'mtbf-calculator',
    name: 'mtbf-calculator',
    category: 'kpi',
    title: 'MTBF (Mean Time Between Failures) Calculator',
    description: 'Evaluate mean operating uptime hours between breakdowns to benchmark machine reliability and availability.',
    href: '/tools/reliability-mtbf-mttr?tab=aggregate&focus=mtbf',
    icon: Timer,
    isNew: true,
    tag: 'Reliability KPI',
    statsHighlight: 'IEEE 493',
  },
  {
    id: 'malfunction-rate-calculator',
    name: 'malfunction-rate-calculator',
    category: 'kpi',
    title: 'Malfunction & Failure Rate (λ) Calculator',
    description: 'Determine failure frequency (λ), FIT rates per billion hours, and annualized failure percentage (AFR %).',
    href: '/tools/reliability-mtbf-mttr?tab=mission&focus=lambda',
    icon: Activity,
    isNew: true,
    tag: 'Failure Rate KPI',
    statsHighlight: 'MIL-HDBK-217',
  },
  {
    id: 'reliability-mtbf-mttr',
    name: 'reliability-mtbf-mttr',
    category: 'kpi',
    title: 'Industrial RAMS & MTBF/MTTR Solver',
    description: 'Unified reliability suite for MTBF, MTTR, MTTF, failure rate λ, inherent availability Ao, and exponential mission reliability curves R(t).',
    href: '/tools/reliability-mtbf-mttr',
    icon: Gauge,
    isNew: true,
    tag: 'RAMS Suite',
    statsHighlight: 'ISO 14224 & IEEE',
  },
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
    statsHighlight: '99.2% Accuracy',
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
    statsHighlight: 'Real-Time Physics',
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
    statsHighlight: 'ISO 13374 Compliant',
  },
  {
    id: 'part-recognizer',
    name: 'part-recognizer',
    category: 'ai',
    title: 'AI Component & Part Recognizer',
    description: 'Upload photographs of machinery parts to automatically classify manufacturer specs and material types.',
    href: '/tools/part-recognizer',
    icon: Eye,
    tag: 'Computer Vision',
    statsHighlight: 'Instant Vision ML',
  },
  {
    id: 'vibration-analysis',
    name: 'vibration-analysis',
    category: 'mechanical',
    title: 'ISO 10816 Vibration Severity Analyzer',
    description: 'Classify mechanical vibration velocity (RMS mm/s) into ISO alarm boundaries for motors, pumps, and fans.',
    href: '/tools/vibration-analysis',
    icon: Activity,
    tag: 'Vibration',
    statsHighlight: 'ISO 10816-3',
  },
  {
    id: 'shaft-alignment',
    name: 'shaft-alignment',
    category: 'mechanical',
    title: 'Precision Shaft Alignment Solver',
    description: 'Calculate rim-and-face dial indicator shim corrections for coupled shafts to prevent premature bearing wear.',
    href: '/tools/shaft-alignment',
    icon: GitCommitHorizontal,
    tag: 'Alignment',
    statsHighlight: 'Dial & Laser Math',
  },
  {
    id: 'harmonic-distortion',
    name: 'harmonic-distortion',
    category: 'electrical',
    title: 'IEEE 519 Total Harmonic Distortion (THD)',
    description: 'Compute voltage and current harmonic distortion (THD-V / THD-I) from individual harmonic spectra.',
    href: '/tools/harmonic-distortion',
    icon: Zap,
    tag: 'Power Quality',
    statsHighlight: 'IEEE 519 Standards',
  },
  {
    id: 'cable-thermal-derating',
    name: 'cable-thermal-derating',
    category: 'electrical',
    title: 'IEC 60364 Thermal Derating Matrix',
    description: 'Simulate cable ampacity derating based on ambient heat, raceway bundling, and soil thermal resistivity.',
    href: '/tools/cable-thermal-derating',
    icon: Flame,
    tag: 'Ampacity',
    statsHighlight: 'IEC 60364-5-52',
  },
  {
    id: 'bearing-life',
    name: 'bearing-life',
    category: 'mechanical',
    title: 'ISO 281 Bearing Rating Life (L10h)',
    description: 'Estimate nominal and modified fatigue life for ball and roller bearings based on dynamic load and speed.',
    href: '/tools/bearing-life',
    icon: CircleDot,
    tag: 'Bearings',
    statsHighlight: 'L10h Calculator',
  },
  {
    id: 'belt-pulley-speed',
    name: 'belt-pulley-speed',
    category: 'mechanical',
    title: 'Pulley & Belt Transmission Speed',
    description: 'Solve driven RPM, center-to-center distance, pitch line velocity, and torque multiplication ratio.',
    href: '/tools/belt-pulley-speed',
    icon: RotateCw,
    tag: 'Transmission',
    statsHighlight: 'Dynamic Ratios',
  },
  {
    id: 'pump-flow',
    name: 'pump-flow',
    category: 'fluid',
    title: 'Centrifugal Pump Operating Curves',
    description: 'Analyze pump performance curves, hydraulic power output (kW/HP), and total dynamic head (TDH).',
    href: '/tools/pump-flow',
    icon: Droplets,
    tag: 'Hydraulics',
    statsHighlight: 'TDH & Power',
  },
  {
    id: 'thermal-expansion',
    name: 'thermal-expansion',
    category: 'mechanical',
    title: 'Thermal Linear Elongation & Clearance',
    description: 'Calculate shaft growth and expansion loop requirements across varying industrial temperature gradients.',
    href: '/tools/thermal-expansion',
    icon: Thermometer,
    tag: 'Thermal',
    statsHighlight: 'Multi-Alloy DB',
  },
  {
    id: 'ai-maintenance-report',
    name: 'ai-maintenance-report',
    category: 'ai',
    title: 'AI Maintenance Report Generator',
    description: 'Create professional maintenance reports from field symptoms, measurements and equipment photos.',
    href: '/tools/ai-maintenance-report',
    icon: FileCheck,
    isNew: true,
    tag: 'Report Automation',
    statsHighlight: 'PDF Export',
  },
  {
    id: 'machine-health-score',
    name: 'machine-health-score',
    category: 'kpi',
    title: 'Machine Health Score Dashboard',
    description: 'Combine vibration, temperature, runtime and failure history into a transparent asset health score.',
    href: '/tools/machine-health-score',
    icon: Gauge,
    isNew: true,
    tag: 'Asset Health',
    statsHighlight: 'Weighted Risk',
  },
  {
    id: 'sensor-anomaly-detector',
    name: 'sensor-anomaly-detector',
    category: 'ai',
    title: 'Sensor Trend & Anomaly Detector',
    description: 'Upload CSV telemetry to surface spikes, trends and abnormal sensor readings.',
    href: '/tools/sensor-anomaly-detector',
    icon: TrendingUp,
    isNew: true,
    tag: 'Time Series',
    statsHighlight: '2σ Detection',
  },
  {
    id: 'spare-parts-optimizer',
    name: 'spare-parts-optimizer',
    category: 'kpi',
    title: 'Spare Parts Optimization Tool',
    description: 'Calculate safety stock, reorder points, criticality buffers and inventory value.',
    href: '/tools/spare-parts-optimizer',
    icon: Layers,
    isNew: true,
    tag: 'Inventory',
    statsHighlight: 'Stock Policy',
  },
  {
    id: 'plc-modbus-diagnostics',
    name: 'plc-modbus-diagnostics',
    category: 'electrical',
    title: 'PLC / Modbus Diagnostic Assistant',
    description: 'Analyze alarm codes, register snapshots and I/O states with a guided troubleshooting sequence.',
    href: '/tools/plc-modbus-diagnostics',
    icon: Cpu,
    isNew: true,
    tag: 'Controls',
    statsHighlight: 'Protocol Guide',
  },
  {
    id: 'electrical-fault-analyzer',
    name: 'electrical-fault-analyzer',
    category: 'electrical',
    title: 'Electrical Fault & Short-Circuit Analyzer',
    description: 'Estimate three-phase prospective fault current and check breaker interrupting capacity.',
    href: '/tools/electrical-fault-analyzer',
    icon: Zap,
    isNew: true,
    tag: 'Protection',
    statsHighlight: 'IEC Study',
  },
  {
    id: 'pump-system-optimizer',
    name: 'pump-system-optimizer',
    category: 'fluid',
    title: 'Pump System Curve Optimizer',
    description: 'Compare system head demand with pump head and estimate the operating point.',
    href: '/tools/pump-system-optimizer',
    icon: Droplets,
    isNew: true,
    tag: 'Pump Curves',
    statsHighlight: 'TDH & Power',
  },
  {
    id: 'maintenance-sop-builder',
    name: 'maintenance-sop-builder',
    category: 'kpi',
    title: 'Digital Maintenance SOP Builder',
    description: 'Create structured maintenance procedures with safety controls, steps and print-ready export.',
    href: '/tools/maintenance-sop-builder',
    icon: FileCheck,
    isNew: true,
    tag: 'Work Instructions',
    statsHighlight: 'PDF Export',
  },
];

const additionalTools: ToolItem[] = managedTools
  .filter(tool => !PREMIUM_TOOLS.some(item => item.href === tool.href))
  .map(tool => ({
    id: tool.id, name: tool.id, title: tool.title, href: tool.href,
    category: tool.category === 'workbench' ? 'workbench' : tool.category === 'maintenance' ? 'mechanical' : 'electrical',
    description: tool.detail || tool.title, tag: tool.detail || 'Engineering',
    icon: tool.category === 'workbench' ? Layers : Gauge,
  }));

export default function MatePlusPage() {
  const ui = useUiText();
  const { isPremium, isLoading: isRoleLoading } = useUserRole();
  const { user } = useUser();
  const firestore = useFirestore();
  const { t, isLoading: isTranslationsLoading } = useTranslation('mateplus');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const userProfileRef = useMemoFirebase(
    () => (user && firestore ? doc(firestore, 'users', user.uid) : null),
    [user, firestore]
  );
  const { data: userProfile } = useDoc(userProfileRef);

  const { enabled, planFor } = useToolAvailability();
  const activeTools = useMemo(() => [...PREMIUM_TOOLS, ...additionalTools]
    .filter(tool => enabled(tool.href) && planFor(tool.href) === 'mate+'), [enabled, planFor]);
  const count = activeTools.filter(tool => !tool.href.includes('?')).length;
  const filteredTools = useMemo(() => {
    return activeTools.filter((tool) => {
      const matchesCategory = selectedCategory === 'all' || tool.category === selectedCategory;
      const matchesSearch =
        searchQuery.trim() === '' ||
        `${t('tools.' + tool.name + '.title') || ui(tool.title)} ${t('tools.' + tool.name + '.description') || ui(tool.description)} ${tool.title}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tool.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tool.tag.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [activeTools, selectedCategory, searchQuery, t, ui]);
  const kpiTools = filteredTools.filter(tool => tool.category === 'kpi' && tool.id !== 'reliability-mtbf-mttr');

  if (isRoleLoading || isTranslationsLoading) {
    return (
      <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 py-8 flex justify-center items-center h-[60vh]">
        <Loader2 className="animate-spin h-10 w-10 text-primary" />
      </div>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-6 sm:space-y-10">
      {/* Hero Header Section */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-role-mateplus/30 bg-gradient-to-br from-role-mateplus/15 via-card/80 to-card p-4 sm:p-8 md:p-12 glass-panel">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 sm:w-80 h-64 sm:h-80 bg-role-mateplus/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-16 w-48 sm:w-60 h-48 sm:h-60 bg-primary/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl space-y-3 sm:space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="bg-role-mateplus text-white font-semibold text-xs px-2.5 sm:px-3 py-1 shadow-md gap-1.5">
              <Crown className="w-3.5 h-3.5 fill-current" /> {ui("Mate+ Professional Suite")}
            </Badge>
            {isPremium ? (
              <Badge variant="outline" className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-xs px-2.5 sm:px-3 py-1 font-medium gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> {ui("Plan Active")}
              </Badge>
            ) : (
              <Badge variant="outline" className="text-xs px-2.5 py-0.5 border-role-mateplus/30 text-role-mateplus">
                {count} {ui("Pro Tools")}
              </Badge>
            )}
          </div>

          <h1 className="text-xl sm:text-3xl md:text-5xl font-bold font-headline tracking-tight text-foreground leading-tight">
            {ui("Next-Gen AI Diagnostics & Physical Simulation")}
          </h1>

          <p className="text-xs sm:text-sm md:text-base text-muted-foreground leading-relaxed">
            {ui("Engineered for maintenance superintendents, electrical contractors, and plant engineers who require verified precision modeling, ISO standards compliance, and real-time failure prediction.")}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {!isPremium ? (
              <Button asChild size="lg" className="w-full sm:w-auto bg-role-mateplus hover:bg-role-mateplus/90 text-white font-semibold shadow-lg shadow-role-mateplus/25 gap-2 h-10 sm:h-11 text-xs sm:text-sm">
                <Link href="/subscription">
                  <Crown className="w-4 h-4" /> {t('upgradeButton')} <ArrowRight className="w-4 h-4" />
                </Link>
              </Button>
            ) : (
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-3.5 py-2 rounded-xl border border-emerald-500/20 w-full sm:w-auto">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                 <span>{ui("Available Mate+ tools:")} {count}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Value Pillars Ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
        {[
          {
            title: ui("Real-Time Physics Solvers"),
            description: ui("Darcy-Weisbach flow mechanics, Reynolds transition regime, and ISO 281 L10h bearing life."),
            icon: Gauge,
          },
          {
            title: ui("AI Failure Prediction"),
            description: ui("Automated vibration spectra, thermal aging curves, and instant step-by-step SOP remediation."),
            icon: BrainCircuit,
          },
          {
            title: ui("Audit-Ready Reports"),
            description: ui("One-click formatted PDF engineering reports with formula proofs and equipment telemetry."),
            icon: FileCheck,
          },
        ].map((pillar, i) => {
          const Icon = pillar.icon;
          return (
            <div key={i} className="glass-card p-3.5 sm:p-5 rounded-2xl border flex items-start gap-3">
              <div className="p-2 sm:p-2.5 rounded-xl bg-role-mateplus/10 text-role-mateplus flex-shrink-0 mt-0.5">
                <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="space-y-0.5">
                <h2 className="font-semibold text-xs sm:text-sm text-foreground">{pillar.title}</h2>
                <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed">{pillar.description}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Search and Category Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4 pt-1">
        {/* Category Pills */}
        <div className="w-full sm:w-auto overflow-x-auto pb-1 -mx-1 px-1">
          <div className="flex items-center gap-1.5 min-w-max">
            {[
              { id: 'all', labelKey: 'categories.all', defaultLabel: 'All Tools' },
              { id: 'kpi', labelKey: 'categories.kpi', defaultLabel: '📊 KPI Metrics' },
              { id: 'ai', labelKey: 'categories.ai', defaultLabel: 'AI Diagnostics' },
              { id: 'mechanical', labelKey: 'categories.mechanical', defaultLabel: 'Mechanical' },
              { id: 'electrical', labelKey: 'categories.electrical', defaultLabel: 'Electrical' },
              { id: 'fluid', labelKey: 'categories.fluid', defaultLabel: 'Hydraulics & Fluid' },
              ...(activeTools.some(tool => tool.category === 'workbench') ? [{ id: 'workbench', labelKey: 'categories.workbench', defaultLabel: 'Workbench' }] : []),
            ].map((cat) => (
              <Button
                key={cat.id}
                variant={selectedCategory === cat.id ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory(cat.id)}
                className="rounded-full text-xs font-medium px-3 h-7 sm:h-8 whitespace-nowrap"
              >
                {cat.id === 'all' ? `${(t(cat.labelKey) || cat.defaultLabel).replace(/\s*\(\d+\)$/, '')} (${count})` : t(cat.labelKey) || cat.defaultLabel}
              </Button>
            ))}
          </div>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t('searchPlaceholder') || 'Search tools & solvers...'}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 h-8 sm:h-9 text-xs rounded-full bg-card/60 w-full"
          />
        </div>
      </div>

      {/* Dedicated KPI Section (Shown when viewing All or KPI Category) */}
      {kpiTools.length > 0 && searchQuery === '' && (
        <div className="space-y-4 pt-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-xs px-2.5 py-0.5 font-semibold">
                  <BarChart3 className="w-3.5 h-3.5 mr-1 inline" /> {ui("Key Performance Indicators (KPI)")}
                </Badge>
                <Badge variant="outline" className="text-[10px] border-role-mateplus/30 text-role-mateplus">
                  {ui("ISO 14224 & IEEE 493")}
                </Badge>
              </div>
              <h2 className="text-lg sm:text-xl font-bold tracking-tight text-foreground font-headline">
                {ui("Reliability & Maintainability KPI Calculators")}
              </h2>
              <p className="text-xs text-muted-foreground">
                {ui("Core industrial maintenance metrics for measuring recovery speed, mean uptime between failures, and failure intensity.")}
              </p>
            </div>
            {activeTools.some(tool => tool.id === 'reliability-mtbf-mttr') && <Button asChild variant="outline" size="sm" className="self-start sm:self-auto text-xs h-8 rounded-full gap-1.5 border-role-mateplus/40 text-role-mateplus hover:bg-role-mateplus/10">
              <Link href="/tools/reliability-mtbf-mttr">
                <Gauge className="w-3.5 h-3.5" /> {ui("Full RAMS Suite")} <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </Button>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-6">
            {kpiTools.map((tool) => {
              const Icon = tool.icon;
              return (
                <Link href={tool.href} key={tool.id} className="flex group">
                  <Card className="glass-card card-top-accent w-full flex flex-col justify-between cursor-pointer border hover:border-role-mateplus/60 transition-all duration-300 shadow-sm bg-gradient-to-b from-card/80 to-card">
                    <CardHeader className="p-4 sm:p-5 pb-2">
                      <div className="flex items-start justify-between mb-2">
                        <div className="p-2.5 rounded-2xl bg-role-mateplus/15 text-role-mateplus group-hover:bg-role-mateplus group-hover:text-white transition-all duration-300 shadow-sm">
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Badge className="bg-primary text-primary-foreground text-[9px] font-bold px-1.5 py-0.5 uppercase tracking-wider">
                            KPI
                          </Badge>
                          {tool.statsHighlight && (
                            <Badge variant="secondary" className="text-[9px] font-mono font-medium">
                              {ui(tool.statsHighlight)}
                            </Badge>
                          )}
                        </div>
                      </div>
                      <CardTitle className="text-sm sm:text-base font-semibold group-hover:text-role-mateplus transition-colors line-clamp-1">
                        {t('tools.' + tool.name + '.title') || ui(tool.title)}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="flex-grow p-4 sm:p-5 pt-0 pb-3">
                      <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed line-clamp-3">
                        {t('tools.' + tool.name + '.description') || ui(tool.description)}
                      </p>
                    </CardContent>
                    <div className="px-4 sm:p-5 pb-3 sm:pb-4 pt-0 flex items-center justify-between text-xs font-semibold text-role-mateplus group-hover:translate-x-0.5 transition-transform">
                      <span className="flex items-center text-xs">
                        {isPremium ? (t('launchTool') || 'Launch Calculator') : (t('upgradeToUnlock') || 'Upgrade to Unlock')} <ArrowRight className="w-3.5 h-3.5 ml-1" />
                      </span>
                      {!isPremium && <Lock className="w-3.5 h-3.5 text-muted-foreground/60" />}
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* Engineering Solvers & Simulators Section */}
      <div className="space-y-4 pt-2">
        {selectedCategory === 'all' && searchQuery === '' && (
          <div className="border-b pb-2">
            <h2 className="text-base sm:text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
              <Layers className="w-4 h-4 text-primary" /> {ui("Physical Simulators & Diagnostic Solvers")}
            </h2>
          </div>
        )}

        {/* Tools Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-6">
          {(searchQuery === ''
            ? filteredTools.filter((t) => t.category !== 'kpi' || t.id === 'reliability-mtbf-mttr')
            : filteredTools
          ).map((tool) => {
            const Icon = tool.icon;
            return (
              <Link href={tool.href} key={tool.id} className="flex group">
                <Card className="glass-card card-top-accent w-full flex flex-col justify-between cursor-pointer border hover:border-role-mateplus/60 transition-all duration-300">
                  <CardHeader className="p-3.5 sm:p-5 pb-2">
                    <div className="flex items-start justify-between mb-2">
                      <div className="p-2 sm:p-2.5 rounded-2xl bg-role-mateplus/10 text-role-mateplus group-hover:bg-role-mateplus group-hover:text-white transition-all duration-300 shadow-sm">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="flex items-center gap-1.5">
                        {tool.isNew && (
                          <Badge className="bg-primary text-primary-foreground text-[9px] font-bold px-1.5 py-0.5 uppercase tracking-wider animate-pulse">
                            {ui("New")}
                          </Badge>
                        )}
                        {tool.statsHighlight && (
                          <Badge variant="secondary" className="text-[9px] font-mono font-medium">
                            {ui(tool.statsHighlight)}
                          </Badge>
                        )}
                      </div>
                    </div>
                    <CardTitle className="text-sm sm:text-base font-semibold group-hover:text-role-mateplus transition-colors line-clamp-1">
                      {t('tools.' + tool.name + '.title') || ui(tool.title)}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="flex-grow p-3.5 sm:p-5 pt-0 pb-3">
                    <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed line-clamp-3">
                      {t('tools.' + tool.name + '.description') || ui(tool.description)}
                    </p>
                  </CardContent>
                  <div className="px-3.5 sm:p-5 pb-3 sm:pb-4 pt-0 flex items-center justify-between text-xs font-semibold text-role-mateplus group-hover:translate-x-0.5 transition-transform">
                    <span className="flex items-center text-xs">
                      {isPremium ? (t('launchTool') || 'Launch Solver') : (t('upgradeToUnlock') || 'Upgrade to Unlock')} <ArrowRight className="w-3.5 h-3.5 ml-1" />
                    </span>
                    {!isPremium && <Lock className="w-3.5 h-3.5 text-muted-foreground/60" />}
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>

      {filteredTools.length === 0 && (
        <div className="text-center py-12 text-muted-foreground glass-panel rounded-2xl">
          <Search className="w-8 h-8 mx-auto mb-2 opacity-40 text-role-mateplus" />
          <p className="font-semibold text-sm text-foreground">Няма намерени инструменти</p>
          <p className="text-xs mt-1">Опитайте с друга ключова дума или изчистете категорията.</p>
        </div>
      )}
    </div>
  );
}
