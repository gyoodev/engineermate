import { cn } from '@/lib/utils';
import type { HTMLAttributes } from 'react';

function PageHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <section
      className={cn(
        'flex flex-col gap-2 pb-6 md:pb-10 w-full min-w-0',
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
        'page-title text-2xl sm:text-3xl md:text-4xl lg:text-[42px] font-bold tracking-tight font-headline flex flex-wrap items-center gap-2 break-words text-foreground',
        className
      )}
      {...props}
    />
  );
}

function PageHeaderDescription({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <div
      className={cn('max-w-[750px] text-sm md:text-base text-muted-foreground leading-relaxed break-words', className)}
      {...props}
    />
  );
}

export { PageHeader, PageHeaderTitle, PageHeaderDescription };
