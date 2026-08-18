
'use client';

import { Suspense, useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import {
  Calculator,
  Wrench,
  Users,
  Book,
  Loader2
} from 'lucide-react';
import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { PageHeader, PageHeaderTitle, PageHeaderDescription } from '@/components/page-header';
import { useTranslation } from '@/hooks/use-translation';
import { Button } from '@/components/ui/button';
import { useUser } from '@/firebase';

function HomeContent() {
  const { t, isLoading: isTranslationsLoading } = useTranslation('home');
  const { user } = useUser();
  const mainContainerRef = useRef(null);
  const headerRef = useRef(null);
  const gridRef = useRef(null);

  const features = [
      {
          name: t('features.calculators.name'),
          description: t('features.calculators.description'),
          icon: Calculator,
          href: '/electrical',
      },
      {
          name: t('features.maintenance.name'),
          description: t('features.maintenance.description'),
          icon: Wrench,
          href: '/maintenance',
      },
      {
          name: t('features.community.name'),
          description: t('features.community.description'),
          icon: Users,
          href: '/community',
      },
      {
          name: t('features.reference.name'),
          description: t('features.reference.description'),
          icon: Book,
          href: '/reference',
      }
  ]

  useEffect(() => {
    if (isTranslationsLoading) return;
    const ctx = gsap.context(() => {
      gsap.to(mainContainerRef.current, { autoAlpha: 1, duration: 0.5 });
      gsap.from(headerRef.current, {
        duration: 0.8,
        y: 30,
        autoAlpha: 0,
        ease: 'power3.out',
        delay: 0.2
      });

      if(gridRef.current) {
        gsap.from((gridRef.current as HTMLElement).children, {
          duration: 0.8,
          y: 30,
          autoAlpha: 0,
          stagger: 0.1,
          ease: 'power3.out',
          delay: 0.4,
        });
      }
    }, mainContainerRef);
    return () => ctx.revert();
  }, [isTranslationsLoading]);

  if (isTranslationsLoading) {
    return <div className="h-screen w-full flex justify-center items-center"><Loader2 className="animate-spin h-8 w-8" /></div>
  }

  return (
    <div ref={mainContainerRef} className="container mx-auto px-4 py-8 opacity-0">
      <div ref={headerRef}>
        <PageHeader className="items-center text-center">
          <PageHeaderTitle className="flex-col">
            {t('welcome')}
            <span className="text-primary animate-glow">
              {t('appName')}
            </span>
          </PageHeaderTitle>
          <PageHeaderDescription>{t('description')}</PageHeaderDescription>
            {!user && (
                <div className="flex gap-4 mt-4">
                    <Button asChild>
                        <Link href="/login">{t('login')}</Link>
                    </Button>
                    <Button variant="outline" asChild>
                        <Link href="/register">{t('register')}</Link>
                    </Button>
                </div>
            )}
        </PageHeader>
      </div>

      <div ref={gridRef} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {features.map((feature) => (
          <Link href={feature.href} key={feature.name}>
            <Card 
              className="hover:border-primary/80 hover:shadow-lg transition-all duration-300 cursor-pointer group h-full flex flex-col"
            >
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-lg font-medium">{feature.name}</CardTitle>
                <feature.icon className="w-6 h-6 text-muted-foreground group-hover:text-primary transition-colors" />
              </CardHeader>
              <CardContent className="flex-grow">
                <p className="text-sm text-muted-foreground">{feature.description}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="h-screen w-full flex justify-center items-center"><Loader2 className="animate-spin h-8 w-8" /></div>}>
      <HomeContent />
    </Suspense>
  );
}
