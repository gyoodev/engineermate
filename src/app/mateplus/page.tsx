'use client';

import React, { useState, useMemo } from 'react';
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
  Flame
} from 'lucide-react';
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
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
  statsHighlight?: string;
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
    description: 'Upload visual photos of industrial components to automatically detect part numbers and specs.',
    href: '/tools/part-recognizer',
    icon: Eye,
    tag: 'AI Vision',
    statsHighlight: 'Computer Vision',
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
    statsHighlight: '1D / 2D Codes',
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
    statsHighlight: 'ISO 10816-3',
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
    statsHighlight: 'Laser / Rim-Face',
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
    statsHighlight: 'L10h Calculator',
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
    statsHighlight: 'Multi-Material',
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
    statsHighlight: 'kVAR Optimizer',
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
    statsHighlight: 'IEC 60364 & NEC',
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
    statsHighlight: 'Affinity Laws',
  },
];

export default function MatePlusPage() {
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
    <div className="container mx-auto px-4 py-8 max-w-7xl space-y-10">
      {/* Hero Header Section */}
      <div className="relative overflow-hidden rounded-3xl border border-role-mateplus/30 bg-gradient-to-br from-role-mateplus/15 via-card/80 to-card p-8 md:p-12 glass-panel">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-80 h-80 bg-role-mateplus/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-16 w-60 h-60 bg-primary/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="bg-role-mateplus text-white font-semibold text-xs px-3 py-1 shadow-md gap-1.5">
              <Crown className="w-3.5 h-3.5 fill-current" /> Mate+ Professional Suite
            </Badge>
            {isPremium ? (
              <Badge variant="outline" className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-xs px-3 py-1 font-medium gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> Plan Active
              </Badge>
            ) : (
              <Badge variant="outline" className="text-xs px-2.5 py-0.5 border-role-mateplus/30 text-role-mateplus">
                12 Pro Tools Included
              </Badge>
            )}
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold font-headline tracking-tight text-foreground">
            Next-Gen AI Diagnostics &amp; Physical Simulation
          </h1>

          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
            Engineered for maintenance superintendents, electrical contractors, and plant engineers who require verified precision modeling, ISO standards compliance, and real-time failure prediction.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {!isPremium ? (
              <Button asChild size="lg" className="bg-role-mateplus hover:bg-role-mateplus/90 text-white font-semibold shadow-lg shadow-role-mateplus/25 gap-2">
                <Link href="/subscription">
                  <Crown className="w-4 h-4" /> Activate Mate+ for $9.99/mo <ArrowRight className="w-4 h-4" />
                </Link>
              </Button>
            ) : (
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-4 py-2 rounded-xl border border-emerald-500/20">
                <CheckCircle2 className="w-4 h-4" />
                <span>You have unlimited access to all 12 Mate+ diagnostic simulators and export features.</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Value Pillars Ribbon */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            title: 'Real-Time Physics Solvers',
            description: 'Darcy-Weisbach flow mechanics, Reynolds transition regime, and ISO 281 L10h bearing life.',
            icon: Gauge,
          },
          {
            title: 'AI Failure Prediction',
            description: 'Automated vibration spectra, thermal aging curves, and instant step-by-step SOP remediation.',
            icon: BrainCircuit,
          },
          {
            title: 'Audit-Ready Reports',
            description: 'One-click formatted PDF engineering reports with formula proofs and equipment telemetry.',
            icon: FileCheck,
          },
        ].map((pillar, i) => {
          const Icon = pillar.icon;
          return (
            <div key={i} className="glass-card p-5 rounded-2xl border flex items-start gap-4">
              <div className="p-3 rounded-xl bg-role-mateplus/10 text-role-mateplus flex-shrink-0 mt-0.5">
                <Icon className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h2 className="font-semibold text-sm text-foreground">{pillar.title}</h2>
                <p className="text-xs text-muted-foreground leading-relaxed">{pillar.description}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Search and Category Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 pt-2">
        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 sm:pb-0">
          {[
            { id: 'all', label: 'All Tools (12)' },
            { id: 'ai', label: 'AI & Diagnostics' },
            { id: 'mechanical', label: 'Mechanical & Reliability' },
            { id: 'electrical', label: 'Electrical & Power' },
            { id: 'fluid', label: 'Fluid & Thermal' },
          ].map((cat) => (
            <Button
              key={cat.id}
              variant={selectedCategory === cat.id ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory(cat.id)}
              className="rounded-full text-xs font-medium px-4 h-9 whitespace-nowrap"
            >
              {cat.label}
            </Button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative min-w-[240px] sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search premium tools & solvers..."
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
              <Card className="glass-card card-top-accent w-full flex flex-col justify-between cursor-pointer border hover:border-role-mateplus/60 transition-all duration-300">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between mb-3">
                    <div className="p-3 rounded-2xl bg-role-mateplus/10 text-role-mateplus group-hover:bg-role-mateplus group-hover:text-white transition-all duration-300 shadow-sm">
                      <Icon className="w-6 h-6" />
                    </div>
                    <div className="flex items-center gap-1.5">
                      {tool.isNew && (
                        <Badge className="bg-primary text-primary-foreground text-[10px] font-bold px-2 py-0.5 uppercase tracking-wider animate-pulse">
                          New
                        </Badge>
                      )}
                      {tool.statsHighlight && (
                        <Badge variant="secondary" className="text-[10px] font-mono font-medium">
                          {tool.statsHighlight}
                        </Badge>
                      )}
                    </div>
                  </div>
                  <CardTitle className="text-base font-semibold group-hover:text-role-mateplus transition-colors line-clamp-1">
                    {tool.title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex-grow pb-4">
                  <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">
                    {tool.description}
                  </p>
                </CardContent>
                <div className="px-6 pb-4 pt-0 flex items-center justify-between text-xs font-semibold text-role-mateplus group-hover:translate-x-0.5 transition-transform">
                  <span className="flex items-center">
                    Launch Solver <ArrowRight className="w-3.5 h-3.5 ml-1" />
                  </span>
                  {!isPremium && <Lock className="w-3.5 h-3.5 text-muted-foreground/60" />}
                </div>
              </Card>
            </Link>
          );
        })}
      </div>

      {filteredTools.length === 0 && (
        <div className="text-center py-16 text-muted-foreground glass-panel rounded-2xl">
          <Search className="w-10 h-10 mx-auto mb-3 opacity-40 text-role-mateplus" />
          <p className="font-semibold text-foreground">No tools found</p>
          <p className="text-xs mt-1">Try adjusting your search query or selected category.</p>
        </div>
      )}
    </div>
  );
}
