'use client';

import { useUiText } from '@/hooks/use-translation';
import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { ShieldCheck, Award, Sparkles } from 'lucide-react';
import { getIndustryBadge, IndustryBadge } from '@/lib/industry-badges';
import { cn } from '@/lib/utils';

export function IndustryBadgeChip({
  badgeId,
  size = 'sm',
  showAuthority = true,
  className,
}: {
  badgeId: string;
  size?: 'xs' | 'sm' | 'md';
  showAuthority?: boolean;
  className?: string;
}) {
  const ui = useUiText();
  const badge = getIndustryBadge(badgeId);
  if (!badge) return null;

  const sizeClasses = {
    xs: 'text-[9px] px-1.5 py-0 h-4 gap-1',
    sm: 'text-[10px] px-2 py-0.5 h-5 gap-1',
    md: 'text-xs px-2.5 py-1 h-6 gap-1.5',
  };

  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <Badge
            variant="outline"
            className={cn(
              'font-semibold cursor-help tracking-tight transition-transform hover:scale-105 select-none inline-flex items-center',
              badge.badgeClass,
              sizeClasses[size],
              className
            )}
          >
            <Award className={cn('w-2.5 h-2.5', badge.colorClass)} />
            <span>{badge.code}</span>
          </Badge>
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-xs text-xs p-3 space-y-1.5 shadow-xl border border-border">
          <div className="flex items-center gap-1.5 font-bold text-foreground">
            <ShieldCheck className={cn('w-4 h-4', badge.colorClass)} />
            <span>{ui(badge.name)}</span>
          </div>
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            {ui(badge.description)}
          </p>
          {showAuthority && (
            <div className="text-[10px] font-mono text-primary pt-1 border-t border-border/50">
              {ui("Authority:")} {badge.authority}
            </div>
          )}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

export function IndustryBadgeList({
  badges,
  size = 'sm',
  max = 3,
  className,
}: {
  badges?: string[];
  size?: 'xs' | 'sm' | 'md';
  max?: number;
  className?: string;
}) {
  if (!badges || badges.length === 0) return null;

  const visibleBadges = badges.slice(0, max);
  const remaining = badges.length - max;

  return (
    <div className={cn('inline-flex flex-wrap items-center gap-1', className)}>
      {visibleBadges.map((id) => (
        <IndustryBadgeChip key={id} badgeId={id} size={size} />
      ))}
      {remaining > 0 && (
        <Badge variant="secondary" className="text-[9px] px-1 py-0 h-4">
          +{remaining}
        </Badge>
      )}
    </div>
  );
}
