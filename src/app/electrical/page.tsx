
'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import {
  CircuitBoard,
} from 'lucide-react';
import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { PageHeader, PageHeaderTitle, PageHeaderDescription } from '@/components/page-header';
import { useTranslation } from '@/hooks/use-translation';
import { electricalCalculators } from '@/lib/app-data';


export default function ElectricalPage() {
  const { t } = useTranslation('calculators');
  const mainContainerRef = useRef(null);
  const headerRef = useRef(null);
  const gridRef = useRef(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.to(mainContainerRef.current, { autoAlpha: 1, duration: 0.5 });
      gsap.from(headerRef.current, {
        duration: 0.8,
        y: 30,
        autoAlpha: 0,
        ease: 'power3.out',
        delay: 0.2
      });

      if (gridRef.current) {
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
  }, []);

  return (
    <div ref={mainContainerRef} className="container mx-auto px-4 py-8 opacity-0">
      <div ref={headerRef}>
        <PageHeader>
          <PageHeaderTitle>
            <CircuitBoard className="w-8 h-8 mr-2 inline-block" />
            {t('title')}
          </PageHeaderTitle>
          <PageHeaderDescription>{t('description')}</PageHeaderDescription>
        </PageHeader>
      </div>

      <div ref={gridRef} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {electricalCalculators.map((calculator, index) => (
          <Link href={calculator.href} key={calculator.name}>
            <Card 
              className="hover:border-primary/80 hover:shadow-lg transition-all duration-300 cursor-pointer group"
            >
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
