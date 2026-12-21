'use client';

import { useUiText } from '@/hooks/use-translation';
import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { ACTIVITY_BADGES, ActivityBadge } from '@/lib/activity-badges';
import { cn } from '@/lib/utils';
import { Sparkles, Trophy } from 'lucide-react';

export function ActivityBadgeChip({
  badgeId,
  size = 'sm',
  className,
}: {
  badgeId: string;
  size?: 'xs' | 'sm' | 'md';
  className?: string;
}) {
  const ui = useUiText();
  const badge = ACTIVITY_BADGES.find((b) => b.id === badgeId);
  if (!badge) return null;

  const Icon = badge.icon;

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
              'font-semibold cursor-help tracking-tight transition-all hover:scale-105 select-none inline-flex items-center',
              badge.badgeClass,
              sizeClasses[size],
              className
            )}
          >
            <Icon className={cn('w-2.5 h-2.5', badge.colorClass)} />
            <span>{ui(badge.name)}</span>
          </Badge>
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-xs text-xs p-3 space-y-1.5 shadow-xl border border-border">
          <div className="flex items-center gap-1.5 font-bold text-foreground">
            <Icon className={cn('w-4 h-4', badge.colorClass)} />
            <span>{ui(badge.name)}</span>
            <Badge variant="outline" className="text-[9px] uppercase ml-auto">
              {badge.tier}
            </Badge>
          </div>
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            {ui(badge.description)}
          </p>
          <div className="text-[10px] font-mono text-primary pt-1 border-t border-border/50">
            {ui("Criteria:")} {ui(badge.criteria)}
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

export function ActivityBadgeList({
  badgeIds,
  size = 'sm',
  max = 3,
  className,
}: {
  badgeIds?: string[];
  size?: 'xs' | 'sm' | 'md';
  max?: number;
  className?: string;
}) {
  if (!badgeIds || badgeIds.length === 0) return null;

  const visibleBadges = badgeIds.slice(0, max);
  const remaining = badgeIds.length - max;

  return (
    <div className={cn('inline-flex flex-wrap items-center gap-1', className)}>
      {visibleBadges.map((id) => (
        <ActivityBadgeChip key={id} badgeId={id} size={size} />
      ))}
      {remaining > 0 && (
        <Badge variant="secondary" className="text-[9px] px-1 py-0 h-4">
          +{remaining}
        </Badge>
      )}
    </div>
  );
}
