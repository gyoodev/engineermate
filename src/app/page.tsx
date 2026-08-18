'use client';

import React, { Suspense, useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import {
  Calculator,
  Wrench,
  Users,
  Book,
  Loader2,
  Crown,
  BrainCircuit,
  Sparkles,
  Zap,
  ArrowRight,
  ShieldCheck,
  Cpu,
  Activity,
  Droplets,
  CheckCircle2,
  Layers,
  Gauge,
  Flame
} from 'lucide-react';
import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { useTranslation } from '@/hooks/use-translation';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useUser } from '@/firebase';
import { useUserRole } from '@/hooks/useUserRole';

function HomeContent() {
  const { t, isLoading: isTranslationsLoading } = useTranslation('home');
  const { user } = useUser();
  const { isPremium } = useUserRole();
  const mainContainerRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const statsRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const features = [
    {
      name: t('features.calculators.name') || 'Electrical & Calculators',
      description: t('features.calculators.description') || 'Comprehensive electrical formulas, motor sizing, Ohm\'s law, and three-phase power.',
      icon: Calculator,
      href: '/electrical',
      tag: t('features.calculators.tag') || 'Calculators',
      accent: 'text-primary bg-primary/10 group-hover:bg-primary group-hover:text-primary-foreground',
    },
    {
      name: t('features.maintenance.name') || 'Maintenance Utilities',
      description: t('features.maintenance.description') || 'Asset equipment registers, vibration severity thresholds, and alignment utilities.',
      icon: Wrench,
      href: '/maintenance',
      tag: t('features.maintenance.tag') || 'Operations',
      accent: 'text-sky-500 bg-sky-500/10 group-hover:bg-sky-500 group-hover:text-white',
    },
    {
      name: t('features.mateplus.name') || 'Mate+ AI Diagnostics',
      description: t('features.mateplus.description') || 'Predictive failure analysis, AI part recognizer, and hydraulic flow dynamics simulator.',
      icon: Crown,
      href: '/mateplus',
      tag: t('features.mateplus.tag') || 'Mate+ Suite',
      isPremium: true,
      accent: 'text-role-mateplus bg-role-mateplus/10 group-hover:bg-role-mateplus group-hover:text-white',
    },
    {
      name: t('features.community.name') || 'Engineer Community',
      description: t('features.community.description') || 'Collaborate with peer electrical and mechanical engineers on real-world industrial challenges.',
      icon: Users,
      href: '/community',
      tag: t('features.community.tag') || 'Forum & Q&A',
      accent: 'text-emerald-500 bg-emerald-500/10 group-hover:bg-emerald-500 group-hover:text-white',
    },
    {
      name: t('features.reference.name') || 'Reference Library',
      description: t('features.reference.description') || 'Standard wiring diagrams, IP rating charts, bolt torque tables, and technical datasheets.',
      icon: Book,
      href: '/reference',
      tag: t('features.reference.tag') || 'Standards & Docs',
      accent: 'text-violet-500 bg-violet-500/10 group-hover:bg-violet-500 group-hover:text-white',
    },
  ];

  useEffect(() => {
    if (isTranslationsLoading) return;
    const ctx = gsap.context(() => {
      if (mainContainerRef.current) {
        gsap.to(mainContainerRef.current, { autoAlpha: 1, duration: 0.5 });
      }
      if (headerRef.current) {
        gsap.from(headerRef.current, {
          duration: 0.8,
          y: 25,
          autoAlpha: 0,
          ease: 'power3.out',
          delay: 0.1,
        });
      }

      if (statsRef.current) {
        gsap.from((statsRef.current as HTMLElement).children, {
          duration: 0.7,
          y: 20,
          autoAlpha: 0,
          stagger: 0.08,
          ease: 'power3.out',
          delay: 0.25,
        });
      }

      if (gridRef.current) {
        gsap.from((gridRef.current as HTMLElement).children, {
          duration: 0.8,
          y: 25,
          autoAlpha: 0,
          stagger: 0.1,
          ease: 'power3.out',
          delay: 0.35,
        });
      }
    }, mainContainerRef);
    return () => ctx.revert();
  }, [isTranslationsLoading]);

  if (isTranslationsLoading) {
    return (
      <div className="h-[70vh] w-full flex justify-center items-center">
        <Loader2 className="animate-spin h-8 w-8 text-primary" />
      </div>
    );
  }

  return (
    <div ref={mainContainerRef} className="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-10 opacity-0 space-y-10 sm:space-y-14">
      {/* Ambient background glows */}
      <div className="relative">
        <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-96 sm:w-[600px] h-64 sm:h-96 bg-primary/10 rounded-full blur-3xl pointer-events-none -z-10" />
        <div className="absolute top-1/3 right-10 w-72 h-72 bg-role-mateplus/10 rounded-full blur-3xl pointer-events-none -z-10" />

        {/* Hero Header Section */}
        <div ref={headerRef} className="text-center max-w-3xl mx-auto space-y-4 pt-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-xs font-semibold text-primary shadow-sm">
            <Sparkles className="w-3.5 h-3.5" /> {t('suiteSubtitle') || 'Next-Generation Industrial Engineering Suite'}
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold font-headline tracking-tight text-foreground leading-[1.15]">
            {t('welcome') || 'Master Your Field with'}{' '}
            <span className="gradient-text-primary block sm:inline">EngineerMate</span>
          </h1>

          <p className="text-xs sm:text-base md:text-lg text-muted-foreground leading-relaxed max-w-2xl mx-auto">
            {t('description') || 'A unified engineering workbench integrating precision physical calculators, AI diagnostics, and industrial community intelligence.'}
          </p>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button asChild size="lg" className="w-full sm:w-auto font-semibold shadow-lg shadow-primary/25 gap-2 h-11 text-xs sm:text-sm">
              <Link href="/electrical">
                {t('exploreCalculators') || 'Explore Calculators'} <ArrowRight className="w-4 h-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="w-full sm:w-auto font-semibold glass-panel gap-2 h-11 text-xs sm:text-sm border-role-mateplus/40 hover:bg-role-mateplus/10">
              <Link href="/mateplus">
                <Crown className="w-4 h-4 text-role-mateplus" /> {t('matePlusSuite') || 'Mate+ Suite'}
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {/* Quick Metrics & Stats Ribbon */}
      <div ref={statsRef} className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 max-w-5xl mx-auto">
        {[
          { label: t('precisionCalculators') || 'Precision Calculators', value: '21+', icon: Calculator, desc: t('electricalAndMechanical') || 'Electrical & Mechanical' },
          { label: t('matePlusAiSolvers') || 'Mate+ AI Solvers', value: '12', icon: BrainCircuit, desc: t('failurePredictionAndVision') || 'Failure Prediction & Vision' },
          { label: t('communityTopics') || 'Community Topics', value: 'Live', icon: Users, desc: t('peerTroubleshooting') || 'Peer Troubleshooting' },
          { label: t('isoStandards') || 'ISO Standards', value: '100%', icon: ShieldCheck, desc: t('isoStandardsDesc') || 'ISO 10816, 281 & IEC' },
        ].map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div key={i} className="glass-card p-3 sm:p-4 rounded-2xl border flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-primary/10 text-primary flex-shrink-0">
                <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0">
                <span className="text-lg sm:text-xl font-bold font-headline tracking-tight text-foreground block">{stat.value}</span>
                <p className="text-[11px] sm:text-xs font-semibold text-foreground/90 truncate">{stat.label}</p>
                <span className="text-[10px] text-muted-foreground hidden sm:block truncate">{stat.desc}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Feature Cards Grid */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold font-headline">{t('engineeringModules') || 'Engineering Modules'}</h2>
            <p className="text-xs text-muted-foreground">{t('engineeringModulesDesc') || 'Select a discipline to access calculators, formulas, and tools.'}</p>
          </div>
          <Button asChild variant="ghost" size="sm" className="text-primary text-xs self-start sm:self-auto p-0 sm:px-3">
            <Link href="/mateplus">{t('viewMatePlusFeatures') || 'View Mate+ Features'} <ArrowRight className="w-3 h-3 ml-1" /></Link>
          </Button>
        </div>

        <div ref={gridRef} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <Link href={feature.href} key={feature.name} className="flex group">
                <Card className="glass-card card-top-accent w-full flex flex-col justify-between cursor-pointer border hover:border-primary/60 transition-all duration-300">
                  <CardHeader className="p-4 sm:p-6 pb-3">
                    <div className="flex items-start justify-between mb-2">
                      <div className={`p-2.5 sm:p-3 rounded-2xl transition-all duration-300 shadow-sm ${feature.accent}`}>
                        <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
                      </div>
                      <div className="flex items-center gap-1">
                        {feature.isPremium && (
                          <Badge className="bg-role-mateplus text-white text-[10px] font-semibold px-2 py-0.5 shadow-sm">
                            <Crown className="w-3 h-3 mr-1 inline" /> Pro
                          </Badge>
                        )}
                        <Badge variant="secondary" className="text-[10px] font-medium font-mono">
                          {feature.tag}
                        </Badge>
                      </div>
                    </div>
                    <CardTitle className="text-base sm:text-lg font-semibold group-hover:text-primary transition-colors">
                      {feature.name}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="flex-grow p-4 sm:p-6 pt-0 pb-3 sm:pb-4">
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {feature.description}
                    </p>
                  </CardContent>
                  <div className="px-4 sm:px-6 pb-4 pt-0 flex items-center text-xs font-semibold text-primary group-hover:translate-x-1 transition-transform">
                    {t('launchModule') || 'Launch Module'} <ArrowRight className="w-3.5 h-3.5 ml-1" />
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Mate+ Spotlight Promotional Banner */}
      {!isPremium && (
        <Card className="border-role-mateplus/30 bg-gradient-to-r from-role-mateplus/15 via-card/80 to-card relative overflow-hidden glass-card rounded-2xl sm:rounded-3xl">
          <CardContent className="p-5 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
            <div className="space-y-2 max-w-xl">
              <div className="flex items-center gap-2">
                <Badge className="bg-role-mateplus text-white text-xs font-semibold px-2.5 py-0.5">
                  <Crown className="w-3.5 h-3.5 mr-1 inline" /> {t('matePlusSubscription') || 'Mate+ Subscription'}
                </Badge>
              </div>
              <h3 className="text-lg sm:text-2xl font-bold font-headline text-foreground">
                {t('unlockAiDiagnostics') || 'Unlock AI Diagnostics & Physical Simulation'}
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                {t('unlockAiDiagnosticsDesc') || 'Gain instant access to the AI Diagnostics Co-Pilot, Hydraulic Flow Simulator, ISO Vibration Severity Analysis, and CAD part recognition.'}
              </p>
            </div>
            <Button asChild size="lg" className="w-full sm:w-auto bg-role-mateplus hover:bg-role-mateplus/90 text-white font-semibold flex-shrink-0 shadow-lg shadow-role-mateplus/25 h-10 sm:h-11 text-xs sm:text-sm">
              <Link href="/subscription">
                {t('upgradeToMatePlus') || 'Upgrade to Mate+'} <ArrowRight className="w-4 h-4 ml-2" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="h-[70vh] w-full flex justify-center items-center">
          <Loader2 className="animate-spin h-8 w-8 text-primary" />
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
