'use client';

import type { ComponentType, ReactNode } from 'react';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from '@/components/page-header';

export function MatePlusToolFrame({
  title,
  description,
  icon: Icon,
  children,
}: {
  title: string;
  description: string;
  icon: ComponentType<{ className?: string }>;
  children: ReactNode;
}) {
  return (
    <div className="container mx-auto max-w-6xl px-4 py-8">
      <PageHeader>
        <PageHeaderTitle>
          <Icon className="mr-2 inline-block h-8 w-8 text-role-mateplus" />
          {title}
        </PageHeaderTitle>
        <PageHeaderDescription>{description}</PageHeaderDescription>
      </PageHeader>
      {children}
    </div>
  );
}
