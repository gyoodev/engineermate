'use client';

import React from 'react';
import { Badge } from '@/components/ui/badge';
import { ShieldCheck, Award, Wrench, Zap } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { useUiText, useTranslation } from '@/hooks/use-translation';

export interface ReputationTier {
  level: number;
  titleKey: string;
  defaultTitle: string;
  minPoints: number;
  icon: React.ComponentType<{ className?: string }>;
  colorClass: string;
  badgeClass: string;
}

export const REPUTATION_TIERS: ReputationTier[] = [
  {
    level: 1,
    titleKey: 'reputation.apprentice',
    defaultTitle: 'Apprentice Tech',
    minPoints: 0,
    icon: Wrench,
    colorClass: 'text-muted-foreground',
    badgeClass: 'bg-muted/80 text-muted-foreground border-border',
  },
  {
    level: 2,
    titleKey: 'reputation.specialist',
    defaultTitle: 'Field Specialist',
    minPoints: 50,
    icon: Zap,
    colorClass: 'text-blue-500 dark:text-blue-400',
    badgeClass: 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30',
  },
  {
    level: 3,
    titleKey: 'reputation.senior',
    defaultTitle: 'Senior Systems Engineer',
    minPoints: 200,
    icon: Award,
    colorClass: 'text-purple-500 dark:text-purple-400',
    badgeClass: 'bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/30',
  },
  {
    level: 4,
    titleKey: 'reputation.master',
    defaultTitle: 'Master Diagnostic Engineer',
    minPoints: 500,
    icon: ShieldCheck,
    colorClass: 'text-amber-500 dark:text-amber-400',
    badgeClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
  },
];

export function calculateReputationPoints(userProfile: any): number {
  if (!userProfile) return 0;
  const discussions = userProfile.discussionCount || userProfile.threadsCount || 0;
  const solutions = userProfile.solvedQuestionsCount || userProfile.solutionsCount || 0;
  const upvotes = userProfile.upvotesReceived || userProfile.reputationPoints || 0;
  return upvotes * 5 + discussions * 10 + solutions * 25;
}

export function getReputationTier(points: number): ReputationTier {
  for (let i = REPUTATION_TIERS.length - 1; i >= 0; i--) {
    if (points >= REPUTATION_TIERS[i].minPoints) {
      return REPUTATION_TIERS[i];
    }
  }
  return REPUTATION_TIERS[0];
}

export function ReputationBadge({
  userProfile,
  points: explicitPoints,
  showPoints = true,
  size = 'sm',
  className,
}: {
  userProfile?: any;
  points?: number;
  showPoints?: boolean;
  size?: 'xs' | 'sm' | 'md';
  className?: string;
}) {
  const ui = useUiText();
  const { t } = useTranslation('community');
  const points = explicitPoints !== undefined ? explicitPoints : calculateReputationPoints(userProfile);
  const tier = getReputationTier(points);
  const Icon = tier.icon;
  const title = t(tier.titleKey) || tier.defaultTitle;
  const tierLabel = t('reputation.tier') || 'Tier';
  const scoreLabel = t('reputation.scoreLabel') || 'Reputation Score:';
  const scoreExpl = t('reputation.scoreExpl') || 'Points are earned through verified accepted solutions (+25), authored topics (+10), and peer upvotes (+5).';

  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <Badge
            variant="outline"
            className={cn(
              tier.badgeClass,
              size === 'xs' && 'text-[9px] px-1.5 py-0 h-4 gap-0.5',
              size === 'sm' && 'text-[10px] px-2 py-0.5 h-5 gap-1 font-medium',
              size === 'md' && 'text-xs px-2.5 py-1 h-6 gap-1.5 font-semibold',
              'inline-flex items-center cursor-default transition-all shadow-xs',
              className
            )}
          >
            <Icon className={cn(size === 'xs' ? 'w-2.5 h-2.5' : size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5', tier.colorClass)} />
            <span className="truncate max-w-[120px]">{title}</span>
            {showPoints && <span className="font-mono opacity-75 text-[9px]">({points} {ui("pts)")}</span>}
          </Badge>
        </TooltipTrigger>
        <TooltipContent side="top" className="text-xs max-w-xs space-y-1">
          <p className="font-semibold text-foreground">{title} ({tierLabel} {tier.level})</p>
          <p className="text-muted-foreground text-[11px]">
            {scoreLabel} <strong className="text-foreground">{points} {ui("pts")}</strong>. {scoreExpl}
          </p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
