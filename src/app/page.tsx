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
  Droplets
} from 'lucide-react';
import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { PageHeader, PageHeaderTitle, PageHeaderDescription } from '@/components/page-header';
import { useTranslation } from '@/hooks/use-translation';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useUser } from '@/firebase';
import { useUserRole } from '@/hooks/useUserRole';

function HomeContent() {
  const { t, isLoading: isTranslationsLoading } = useTranslation('home');
  const { user } = useUser();
  const { isPremium } = useUserRole();
  const mainContainerRef = useRef(null);
  const headerRef = useRef(null);
  const statsRef = useRef(null);
  const gridRef = useRef(null);
  const bannerRef = useRef(null);

  const features = [
    {
      name: t('features.calculators.name') || 'Electrical & Calculators',
      description: t('features.calculators.description') || 'Comprehensive electrical formulas, motor sizing, Ohm\'s law, and three-phase power.',
      icon: Calculator,
      href: '/electrical',
      tag: 'Calculators',
      accent: 'from-orange-500/20 to-amber-500/5',
    },
    {
      name: t('features.maintenance.name') || 'Maintenance Utilities',
      description: t('features.maintenance.description') || 'Asset equipment registers, vibration severity thresholds, and alignment utilities.',
      icon: Wrench,
      href: '/maintenance',
      tag: 'Operations',
      accent: 'from-blue-500/20 to-cyan-500/5',
    },
    {
      name: 'Mate+ AI Diagnostics',
      description: 'Predictive failure analysis, AI part recognizer, and hydraulic flow dynamics simulator.',
      icon: Crown,
      href: '/mateplus',
      tag: 'Mate+ Suite',
      isPremium: true,
      accent: 'from-amber-500/20 to-orange-500/5',
    },
    {
      name: t('features.community.name') || 'Engineer Community',
      description: t('features.community.description') || 'Collaborate with peer electrical and mechanical engineers on real-world industrial challenges.',
      icon: Users,
      href: '/community',
      tag: 'Forum & Q&A',
      accent: 'from-emerald-500/20 to-teal-500/5',
    },
    {
      name: t('features.reference.name') || 'Reference Library',
      description: t('features.reference.description') || 'Standard wiring diagrams, IP rating charts, bolt torque tables, and technical datasheets.',
      icon: Book,
      href: '/reference',
      tag: 'Standards & Docs',
      accent: 'from-purple-500/20 to-indigo-500/5',
    },
  ];

  useEffect(() => {
    if (isTranslationsLoading) return;
    const ctx = gsap.context(() => {
      gsap.to(mainContainerRef.current, { autoAlpha: 1, duration: 0.5 });
      gsap.from(headerRef.current, {
        duration: 0.8,
        y: 25,
        autoAlpha: 0,
        ease: 'power3.out',
        delay: 0.1,
      });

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
      <div className="h-screen w-full flex justify-center items-center">
        <Loader2 className="animate-spin h-8 w-8 text-primary" />
      </div>
    );
  }

  return (
    <div ref={mainContainerRef} className="container mx-auto px-4 py-8 max-w-7xl opacity-0 space-y-12">
      {/* Hero Header Section */}
      <div ref={headerRef} className="text-center max-w-3xl mx-auto space-y-4 pt-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-xs font-semibold text-primary mb-2 shadow-sm">
          <Sparkles className="w-3.5 h-3.5" /> Next-Generation Industrial Engineering Suite
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold font-headline tracking-tight gradient-hero-title">
          {t('welcome') || 'Master Your Field with'}{' '}
          <span className="gradient-text-primary block sm:inline">EngineerMate</span>
        </h1>

        <p className="text-base sm:text-lg text-muted-foreground leading-relaxed max-w-2xl mx-auto">
          {t('description') || 'A unified engineering workbench integrating precision physical calculators, AI diagnostics, and industrial community intelligence.'}
        </p>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Button asChild size="lg" className="font-semibold shadow-lg shadow-primary/20 gap-2">
            <Link href="/electrical">
              Explore Tools <ArrowRight className="w-4 h-4" />
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="font-semibold glass-panel gap-2">
            <Link href="/mateplus">
              <Crown className="w-4 h-4 text-role-mateplus" /> Mate+ Suite
            </Link>
          </Button>
        </div>
      </div>

      {/* Quick Metrics & Stats Ribbon */}
      <div ref={statsRef} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 max-w-5xl mx-auto">
        {[
          { label: 'Precision Calculators', value: '21+', icon: Calculator, desc: 'Electrical & Mechanical' },
          { label: 'Mate+ AI Tools', value: '12', icon: BrainCircuit, desc: 'Failure Prediction & Vision' },
          { label: 'Community Topics', value: 'Active', icon: Users, desc: 'Peer Troubleshooting' },
          { label: 'ISO Standards', value: '100%', icon: ShieldCheck, desc: 'ISO 10816, 281 & IEC' },
        ].map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div key={i} className="glass-card p-3.5 sm:p-4 rounded-xl border flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-primary/10 text-primary flex-shrink-0">
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xl font-bold font-headline tracking-tight text-foreground">{stat.value}</span>
                <p className="text-xs font-semibold text-foreground/80 leading-none">{stat.label}</p>
                <span className="text-[10px] text-muted-foreground">{stat.desc}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Feature Cards Grid */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold font-headline">Engineering Modules</h2>
            <p className="text-xs text-muted-foreground">Select a discipline to access calculators and tools.</p>
          </div>
          <Button asChild variant="ghost" size="sm" className="text-primary text-xs self-start sm:self-auto p-0 sm:px-3">
            <Link href="/mateplus">View Mate+ Features <ArrowRight className="w-3 h-3 ml-1" /></Link>
          </Button>
        </div>

        <div ref={gridRef} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <Link href={feature.href} key={feature.name} className="flex group">
                <Card className="glass-card card-top-accent w-full flex flex-col justify-between cursor-pointer border hover:border-primary/60">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between mb-2">
                      <div className="p-3 rounded-2xl bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300 shadow-sm">
                        <Icon className="w-6 h-6" />
                      </div>
                      <div className="flex items-center gap-1">
                        {feature.isPremium && (
                          <Badge className="bg-role-mateplus text-white text-[10px] font-semibold">
                            <Crown className="w-3 h-3 mr-1 inline" /> Pro
                          </Badge>
                        )}
                        <Badge variant="secondary" className="text-[10px] font-medium">
                          {feature.tag}
                        </Badge>
                      </div>
                    </div>
                    <CardTitle className="text-lg font-semibold group-hover:text-primary transition-colors">
                      {feature.name}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="flex-grow pb-4">
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {feature.description}
                    </p>
                  </CardContent>
                  <div className="px-6 pb-4 pt-0 flex items-center text-xs font-semibold text-primary group-hover:translate-x-1 transition-transform">
                    Launch Module <ArrowRight className="w-3.5 h-3.5 ml-1" />
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Mate+ Spotlight Promotional Banner */}
      {!isPremium && (
        <Card className="border-role-mateplus/30 bg-gradient-to-r from-role-mateplus/10 via-card to-card relative overflow-hidden glass-card">
          <CardContent className="p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Badge className="bg-role-mateplus text-white text-xs font-semibold">
                  <Crown className="w-3.5 h-3.5 mr-1 inline" /> Mate+ Subscription
                </Badge>
              </div>
              <h3 className="text-xl md:text-2xl font-bold font-headline text-foreground">
                Unlock AI Diagnostics &amp; Physical Simulation
              </h3>
              <p className="text-xs md:text-sm text-muted-foreground max-w-xl leading-relaxed">
                Gain instant access to the AI Diagnostics Co-Pilot, Hydraulic Flow Simulator, ISO Vibration Severity Analysis, and CAD part recognition.
              </p>
            </div>
            <Button asChild size="lg" className="bg-role-mateplus hover:bg-role-mateplus/90 text-white font-semibold flex-shrink-0 shadow-lg">
              <Link href="/subscription">
                Upgrade to Mate+ <ArrowRight className="w-4 h-4 ml-2" />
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
        <div className="h-screen w-full flex justify-center items-center">
          <Loader2 className="animate-spin h-8 w-8 text-primary" />
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
