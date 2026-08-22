import {
  Wrench,
  CheckCircle2,
  Award,
  GitBranch,
  Flame,
  MessageSquare,
  BookOpen,
  ThumbsUp,
  Crown,
  Eye,
  PenTool,
  Code2,
  BarChart3,
  Zap,
  Sparkles,
  LucideIcon,
} from 'lucide-react';

export interface UserActivityStats {
  threadsCount: number;
  solvedCount: number;
  upvotesCount: number;
  rcaCount: number;
  schematicCount: number;
  codeSnippetCount: number;
  pollCount: number;
  totalViews: number;
  maxRepliesInThread: number;
  isMatePlus: boolean;
  memberDays?: number;
}

export interface ActivityBadge {
  id: string;
  name: string;
  description: string;
  criteria: string;
  category: 'troubleshooting' | 'analysis' | 'community' | 'reputation' | 'technical';
  tier: 'bronze' | 'silver' | 'gold' | 'platinum';
  icon: LucideIcon;
  colorClass: string;
  badgeClass: string;
  target: number;
  getCurrent: (stats: UserActivityStats) => number;
  checkEarned: (stats: UserActivityStats) => boolean;
}

export const ACTIVITY_BADGES: ActivityBadge[] = [
  // 1. Troubleshooting & Solutions
  {
    id: 'first_fix',
    name: 'First Fix',
    description: 'Provided your first verified accepted solution in a technical discussion.',
    criteria: 'Provide 1 verified solution',
    category: 'troubleshooting',
    tier: 'bronze',
    icon: CheckCircle2,
    colorClass: 'text-emerald-500',
    badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
    target: 1,
    getCurrent: (s) => s.solvedCount,
    checkEarned: (s) => s.solvedCount >= 1,
  },
  {
    id: 'troubleshooter',
    name: 'Field Troubleshooter',
    description: 'Resolved 5 industrial engineering problems with community-accepted answers.',
    criteria: 'Provide 5 verified solutions',
    category: 'troubleshooting',
    tier: 'silver',
    icon: Wrench,
    colorClass: 'text-blue-500',
    badgeClass: 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30',
    target: 5,
    getCurrent: (s) => s.solvedCount,
    checkEarned: (s) => s.solvedCount >= 5,
  },
  {
    id: 'master_solver',
    name: 'Master Diagnostic Solver',
    description: 'Resolved 15+ verified plant troubleshooting cases, earning elite solver status.',
    criteria: 'Provide 15 verified solutions',
    category: 'troubleshooting',
    tier: 'gold',
    icon: Award,
    colorClass: 'text-amber-500',
    badgeClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
    target: 15,
    getCurrent: (s) => s.solvedCount,
    checkEarned: (s) => s.solvedCount >= 15,
  },

  // 2. Root Cause Analysis
  {
    id: 'rca_specialist',
    name: 'RCA 5-Why Specialist',
    description: 'Authored 3 or more structured Root Cause Analysis reports with CAPA remediation.',
    criteria: 'Author 3 RCA 5-Why reports',
    category: 'analysis',
    tier: 'silver',
    icon: GitBranch,
    colorClass: 'text-orange-500',
    badgeClass: 'bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500/30',
    target: 3,
    getCurrent: (s) => s.rcaCount,
    checkEarned: (s) => s.rcaCount >= 3,
  },

  // 3. Community Engagement & Discussions
  {
    id: 'spark_igniter',
    name: 'Discussion Igniter',
    description: 'Initiated your first engineering topic or troubleshooting scenario.',
    criteria: 'Create 1 technical discussion thread',
    category: 'community',
    tier: 'bronze',
    icon: Flame,
    colorClass: 'text-rose-500',
    badgeClass: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30',
    target: 1,
    getCurrent: (s) => s.threadsCount,
    checkEarned: (s) => s.threadsCount >= 1,
  },
  {
    id: 'prolific_author',
    name: 'Knowledge Pillar',
    description: 'Created 10 or more technical discussion topics across maintenance domains.',
    criteria: 'Create 10 technical discussion threads',
    category: 'community',
    tier: 'silver',
    icon: BookOpen,
    colorClass: 'text-indigo-500',
    badgeClass: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/30',
    target: 10,
    getCurrent: (s) => s.threadsCount,
    checkEarned: (s) => s.threadsCount >= 10,
  },
  {
    id: 'discussion_catalyst',
    name: 'Discussion Catalyst',
    description: 'Sparked a high-engagement topic that received 10+ replies from engineers.',
    criteria: 'Have 1 thread with 10+ replies',
    category: 'community',
    tier: 'silver',
    icon: MessageSquare,
    colorClass: 'text-teal-500',
    badgeClass: 'bg-teal-500/15 text-teal-600 dark:text-teal-400 border-teal-500/30',
    target: 10,
    getCurrent: (s) => s.maxRepliesInThread,
    checkEarned: (s) => s.maxRepliesInThread >= 10,
  },

  // 4. Reputation & Peer Respect
  {
    id: 'peer_respected',
    name: 'Peer Respected',
    description: 'Accumulated 25+ helpful upvotes from fellow plant engineers.',
    criteria: 'Receive 25 helpful upvotes',
    category: 'reputation',
    tier: 'silver',
    icon: ThumbsUp,
    colorClass: 'text-purple-500',
    badgeClass: 'bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/30',
    target: 25,
    getCurrent: (s) => s.upvotesCount,
    checkEarned: (s) => s.upvotesCount >= 25,
  },
  {
    id: 'top_mentor',
    name: 'Top Community Mentor',
    description: 'Accumulated 100+ helpful upvotes across technical insights and diagnostic answers.',
    criteria: 'Receive 100 helpful upvotes',
    category: 'reputation',
    tier: 'gold',
    icon: Sparkles,
    colorClass: 'text-amber-500',
    badgeClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
    target: 100,
    getCurrent: (s) => s.upvotesCount,
    checkEarned: (s) => s.upvotesCount >= 100,
  },
  {
    id: 'trending_author',
    name: 'Viral Diagnostic',
    description: 'Authored discussions that generated over 500 cumulative page views.',
    criteria: 'Accumulate 500+ discussion views',
    category: 'reputation',
    tier: 'silver',
    icon: Eye,
    colorClass: 'text-cyan-500',
    badgeClass: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border-cyan-500/30',
    target: 500,
    getCurrent: (s) => s.totalViews,
    checkEarned: (s) => s.totalViews >= 500,
  },

  // 5. Technical Depth & Tools
  {
    id: 'schematic_artist',
    name: 'Schematic Annotator',
    description: 'Attached annotated wiring diagrams or P&ID schematics to technical discussions.',
    criteria: 'Attach 1+ annotated schematic markups',
    category: 'technical',
    tier: 'bronze',
    icon: PenTool,
    colorClass: 'text-red-500',
    badgeClass: 'bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30',
    target: 1,
    getCurrent: (s) => s.schematicCount,
    checkEarned: (s) => s.schematicCount >= 1,
  },
  {
    id: 'plc_contributor',
    name: 'Logic Contributor',
    description: 'Shared PLC logic routines (Siemens SCL, Rockwell ST, or Modbus scripts).',
    criteria: 'Include code snippets in discussions',
    category: 'technical',
    tier: 'bronze',
    icon: Code2,
    colorClass: 'text-emerald-500',
    badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
    target: 1,
    getCurrent: (s) => s.codeSnippetCount,
    checkEarned: (s) => s.codeSnippetCount >= 1,
  },
  {
    id: 'survey_lead',
    name: 'Industry Pollster',
    description: 'Conducted interactive polls to gather engineering consensus on best practices.',
    criteria: 'Create 1+ community technical polls',
    category: 'technical',
    tier: 'bronze',
    icon: BarChart3,
    colorClass: 'text-purple-500',
    badgeClass: 'bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/30',
    target: 1,
    getCurrent: (s) => s.pollCount,
    checkEarned: (s) => s.pollCount >= 1,
  },
  {
    id: 'mate_pro',
    name: 'Mate+ Pro Engineer',
    description: 'Active Mate+ subscriber with access to advanced predictive analytics & tools.',
    criteria: 'Subscribe to Mate+ Pro',
    category: 'technical',
    tier: 'platinum',
    icon: Crown,
    colorClass: 'text-amber-500',
    badgeClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
    target: 1,
    getCurrent: (s) => (s.isMatePlus ? 1 : 0),
    checkEarned: (s) => s.isMatePlus,
  },
];

export interface EvaluatedBadge {
  badge: ActivityBadge;
  isEarned: boolean;
  current: number;
  target: number;
  progressPercent: number;
}

export function evaluateActivityBadges(
  stats: UserActivityStats,
  manualBadges: string[] = []
): {
  earnedBadges: EvaluatedBadge[];
  inProgressBadges: EvaluatedBadge[];
  allEvaluated: EvaluatedBadge[];
  totalCount: number;
  earnedCount: number;
} {
  const allEvaluated: EvaluatedBadge[] = ACTIVITY_BADGES.map((badge) => {
    const isManuallyGranted = manualBadges.includes(badge.id);
    const calculatedCurrent = badge.getCurrent(stats);
    const isEarned = isManuallyGranted || badge.checkEarned(stats);
    const current = isEarned ? Math.max(calculatedCurrent, badge.target) : Math.min(badge.target, calculatedCurrent);
    const progressPercent = isEarned ? 100 : (badge.target > 0 ? Math.min(100, Math.round((current / badge.target) * 100)) : 0);

    return {
      badge,
      isEarned,
      current,
      target: badge.target,
      progressPercent,
    };
  });

  const earnedBadges = allEvaluated.filter((b) => b.isEarned);
  const inProgressBadges = allEvaluated.filter((b) => !b.isEarned);

  return {
    earnedBadges,
    inProgressBadges,
    allEvaluated,
    totalCount: ACTIVITY_BADGES.length,
    earnedCount: earnedBadges.length,
  };
}
