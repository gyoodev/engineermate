import { cn } from '@/lib/utils';
import type { HTMLAttributes } from 'react';

function PageHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <section
      className={cn(
        'flex flex-col gap-2 pb-8 md:pb-12',
        className
      )}
      {...props}
    />
  );
}

function PageHeaderTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h1
      className={cn(
        'text-3xl font-bold tracking-tighter md:text-4xl lg:text-5xl font-headline flex items-center',
        className
      )}
      {...props}
    />
  );
}

function PageHeaderDescription({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <div
      className={cn('max-w-[750px] text-lg text-muted-foreground sm:text-xl', className)}
      {...props}
    />
  );
}

export { PageHeader, PageHeaderTitle, PageHeaderDescription };
