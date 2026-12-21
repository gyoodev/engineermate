'use client';

import React, { useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useDoc, useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { doc, collection, query, where } from 'firebase/firestore';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import {
  User,
  ShieldCheck,
  Award,
  Crown,
  Star,
  MapPin,
  Briefcase,
  Building,
  Calendar,
  MessageSquare,
  CheckCircle2,
  ThumbsUp,
  Eye,
  ArrowLeft,
  Sparkles,
  Zap,
  Tag,
  Loader2,
  ExternalLink,
  HelpCircle,
  Clock,
  Shield,
  Trophy,
  Lock,
  Target,
  Flame,
  Wrench,
  BookOpen,
  PenTool,
  Code2,
  BarChart3,
  Check,
} from 'lucide-react';
import Link from 'next/link';
import { useUiText, useTranslation } from '@/hooks/use-translation';
import {
  REPUTATION_TIERS,
  calculateReputationPoints,
  getReputationTier,
  ReputationBadge,
} from '@/components/community/reputation-badge';
import { IndustryBadgeChip, IndustryBadgeList } from '@/components/community/industry-badge-chip';
import { getAllIndustryBadges, getIndustryBadge } from '@/lib/industry-badges';
import { evaluateActivityBadges, EvaluatedBadge } from '@/lib/activity-badges';
import { ActivityBadgeChip } from '@/components/community/activity-badge-chip';
import { cn } from '@/lib/utils';

const ADMIN_CUSTOM_DISTINCTIONS_MAP: Record<string, { name: string; description: string; badgeClass: string }> = {
  community_mvp: {
    name: '🌟 Community MVP',
    description: 'Awarded for extraordinary technical contributions and diagnostic leadership.',
    badgeClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
  },
  safety_champion: {
    name: '🛡️ Safety & Compliance Champion',
    description: 'Recognized excellence in LOTO protocols, arc flash, and workplace electrical safety.',
    badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
  },
  founding_engineer: {
    name: '🚀 Founding Engineering Contributor',
    description: 'Pioneer community engineer shaping early knowledge sharing and plant standards.',
    badgeClass: 'bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/30',
  },
  master_innovator: {
    name: '💡 Logic & Automation Innovator',
    description: 'Recognized for advanced PLC algorithms, custom math solvers, and simulation models.',
    badgeClass: 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30',
  },
  top_instructor: {
    name: '🏆 Top Diagnostic Instructor',
    description: 'Master mentor providing step-by-step guidance to junior and field technicians.',
    badgeClass: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30',
  },
};

const getInitials = (name?: string) => {
  if (!name) return 'U';
  const parts = name.trim().split(' ');
  return parts.map((n) => n[0]).join('').toUpperCase().slice(0, 2);
};

export default function UserPublicProfilePage() {
  const ui = useUiText();
  const params = useParams();
  const router = useRouter();
  const userId = params?.userId as string;
  const firestore = useFirestore();
  const { t } = useTranslation('community');

  // Fetch target user's public profile
  const userDocRef = useMemoFirebase(
    () => (firestore && userId ? doc(firestore, 'public_profiles', userId) : null),
    [firestore, userId]
  );
  const { data: userProfile, isLoading: isUserLoading } = useDoc(userDocRef);

  // Fetch all threads created by this user
  const userThreadsQuery = useMemoFirebase(
    () =>
      firestore && userId
        ? query(collection(firestore, 'community_threads'), where('authorId', '==', userId))
        : null,
    [firestore, userId]
  );
  const { data: rawThreads, isLoading: isThreadsLoading } = useCollection(userThreadsQuery);

  const threads = useMemo(() => {
    if (!rawThreads) return [];
    return [...rawThreads].sort(
      (a, b) => (b.createdDate?.seconds || 0) - (a.createdDate?.seconds || 0)
    );
  }, [rawThreads]);

  const solvedThreads = useMemo(() => {
    return threads.filter((th: any) => th.isSolved);
  }, [threads]);

  const totalViews = useMemo(() => {
    return threads.reduce((sum: number, th: any) => sum + (th.views || 0), 0);
  }, [threads]);

  const totalRepliesReceived = useMemo(() => {
    return threads.reduce((sum: number, th: any) => sum + (th.replyCount || 0), 0);
  }, [threads]);

  const joinDateStr = useMemo(() => {
    if (!userProfile?.createdAt) return '2025';
    if (userProfile.createdAt.toDate) {
      return userProfile.createdAt.toDate().toLocaleDateString(undefined, {
        month: 'short',
        year: 'numeric',
      });
    }
    return String(userProfile.createdAt);
  }, [userProfile?.createdAt]);

  const userRole = userProfile?.roleId || userProfile?.role || 'user';
  const badgesList: string[] = userProfile?.industryBadges || userProfile?.specializations || [];
  const customBadgesList: string[] = userProfile?.customBadges || [];
  const manualActivityBadges: string[] = userProfile?.activityBadges || [];

  const activityStats = useMemo(() => {
    return {
      threadsCount: threads.length,
      solvedCount: solvedThreads.length,
      upvotesCount: userProfile?.upvotesReceived || 0,
      rcaCount: threads.filter((th: any) => th.rcaData).length,
      schematicCount: threads.filter((th: any) => th.markupImage).length,
      codeSnippetCount: threads.filter((th: any) => th.content?.includes('```')).length,
      pollCount: threads.filter((th: any) => th.poll).length,
      totalViews: totalViews,
      maxRepliesInThread: threads.length > 0 ? Math.max(...threads.map((th: any) => th.replyCount || 0)) : 0,
      isMatePlus: userRole === 'mate+',
    };
  }, [threads, solvedThreads.length, userProfile?.upvotesReceived, totalViews, userRole]);

  const { earnedBadges, inProgressBadges, allEvaluated, totalCount, earnedCount } = useMemo(() => {
    return evaluateActivityBadges(activityStats, manualActivityBadges);
  }, [activityStats, manualActivityBadges]);

  const reputationPoints = useMemo(() => {
    const base = calculateReputationPoints({
      ...userProfile,
      discussionCount: threads.length,
      solvedQuestionsCount: solvedThreads.length,
    });
    return base + (userProfile?.reputationScore || 0);
  }, [userProfile, threads.length, solvedThreads.length]);

  const currentTier = useMemo(() => getReputationTier(reputationPoints), [reputationPoints]);

  // Find next tier for milestone progress
  const nextTierIndex = REPUTATION_TIERS.findIndex((tier) => tier.level === currentTier.level) + 1;
  const nextTier = nextTierIndex < REPUTATION_TIERS.length ? REPUTATION_TIERS[nextTierIndex] : null;
  const progressToNext = nextTier
    ? Math.min(
        100,
        Math.max(
          0,
          ((reputationPoints - currentTier.minPoints) / (nextTier.minPoints - currentTier.minPoints)) *
            100
        )
      )
    : 100;

  if (isUserLoading) {
    return (
      <div className="container mx-auto px-4 py-16 flex flex-col items-center justify-center min-h-[60vh]">
        <Loader2 className="w-10 h-10 animate-spin text-primary mb-3" />
        <p className="text-sm text-muted-foreground">{ui("Loading engineer profile...")}</p>
      </div>
    );
  }

  const displayName = userProfile?.displayName || userProfile?.name || 'Engineer';

  return (
    <div className="container max-w-6xl mx-auto px-3 sm:px-6 py-6 space-y-6">
      {/* Back to Community Link */}
      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.back()}
          className="text-xs text-muted-foreground hover:text-foreground gap-1.5 -ml-2"
        >
          <ArrowLeft className="w-4 h-4" /> {ui("Back")}
        </Button>

        <Button asChild variant="outline" size="sm" className="text-xs gap-1.5">
          <Link href="/community">
            <MessageSquare className="w-3.5 h-3.5 text-primary" /> {ui("Community Home")}
          </Link>
        </Button>
      </div>

      {/* Hero Profile Banner Card */}
      <Card className="glass-card border border-primary/25 overflow-hidden shadow-md relative">
        {/* Ambient background glow */}
        <div className="h-32 sm:h-44 w-full bg-gradient-to-r from-primary/20 via-primary/10 to-card relative">
          <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-primary/15 rounded-full blur-3xl pointer-events-none" />
        </div>

        <CardContent className="p-4 sm:p-6 -mt-16 sm:-mt-20 relative z-10 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            {/* Avatar & Identifiers */}
            <div className="flex flex-col sm:flex-row items-center sm:items-end gap-4 text-center sm:text-left">
              <Avatar className="w-24 h-24 sm:w-28 sm:h-28 border-4 border-card shadow-xl rounded-2xl">
                <AvatarImage src={userProfile?.photoURL} alt={displayName} />
                <AvatarFallback className="text-2xl font-bold bg-primary/20 text-primary">
                  {getInitials(displayName)}
                </AvatarFallback>
              </Avatar>

              <div className="space-y-1">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                    {displayName}
                  </h1>

                  {userRole === 'mate+' && (
                    <Badge className="bg-role-mateplus text-white text-[10px] font-semibold px-2 py-0.5 shadow-sm gap-1">
                      <Crown className="w-3 h-3 fill-current" /> {ui("Mate+ Pro")}
                    </Badge>
                  )}
                  {userRole === 'admin' && (
                    <Badge variant="destructive" className="text-[10px] font-semibold px-2 py-0.5 gap-1">
                      <Shield className="w-3 h-3" /> {ui("Admin")}
                    </Badge>
                  )}
                  {userRole === 'moderator' && (
                    <Badge className="bg-primary text-primary-foreground text-[10px] font-semibold px-2 py-0.5 gap-1">
                      <ShieldCheck className="w-3 h-3" /> {ui("Moderator")}
                    </Badge>
                  )}
                </div>

                <div className="text-xs sm:text-sm text-muted-foreground flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1">
                  {userProfile?.title && (
                    <span className="flex items-center gap-1 font-medium text-foreground">
                      <Briefcase className="w-3.5 h-3.5 text-primary" />
                      {userProfile.title}
                    </span>
                  )}
                  {userProfile?.company && (
                    <span className="flex items-center gap-1">
                      <Building className="w-3.5 h-3.5 text-muted-foreground" />
                      {userProfile.company}
                    </span>
                  )}
                  {userProfile?.location && (
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-muted-foreground" />
                      {userProfile.location}
                    </span>
                  )}
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                    {ui("Member since")} {joinDateStr}
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Reputation Badge & Stats */}
            <div className="flex flex-col items-center sm:items-end gap-2">
              <div className="flex items-center gap-2">
                <ReputationBadge points={reputationPoints} size="md" />
                <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 text-xs px-2.5 py-1 gap-1.5 font-bold shadow-xs">
                  <Trophy className="w-3.5 h-3.5 text-amber-500" />
                  {earnedCount} / {totalCount} {ui("Badges")}
                </Badge>
              </div>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">{threads.length}</span> {ui("Discussions")}
                <span>•</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  {solvedThreads.length}
                </span>{' '}
                {ui("Solved")}
              </div>
            </div>
          </div>

          {/* User Bio */}
          {userProfile?.bio && (
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed pt-2 border-t max-w-3xl">
              {userProfile.bio}
            </p>
          )}

          {/* Verified Credentials & Honors Bar */}
          {(badgesList.length > 0 || customBadgesList.length > 0) && (
            <div className="pt-3 border-t flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mr-1 flex items-center gap-1">
                <Award className="w-3.5 h-3.5 text-primary" /> {ui("Verified Credentials & Honors:")}
              </span>
              {badgesList.map((bId) => (
                <IndustryBadgeChip key={bId} badgeId={bId} size="sm" />
              ))}
              {customBadgesList.map((cId) => {
                const dist = ADMIN_CUSTOM_DISTINCTIONS_MAP[cId];
                if (!dist) return null;
                return (
                  <Badge
                    key={cId}
                    className={cn('text-xs font-semibold px-2 py-0.5 border shadow-2xs', dist.badgeClass)}
                  >
                    {ui(dist.name)}
                  </Badge>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Grid: Reputation Milestone Progress & Activity Stats */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Left: Reputation Card */}
        <div className="md:col-span-6 space-y-4">
          <Card className="glass-card">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Star className="w-4 h-4 text-amber-500" />
                  {ui("Engineering Reputation & Rank")}
                </CardTitle>
                <Badge variant="outline" className="text-xs font-mono font-bold text-primary">
                  {reputationPoints} {ui("Points")}
                </Badge>
              </div>
              <CardDescription className="text-xs">
                {ui("Earn points by providing verified solutions (+25), initiating technical threads (+10), and receiving peer upvotes (+5).")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="flex justify-between items-center text-xs">
                <div className="flex items-center gap-1.5 font-bold">
                  <currentTier.icon className={cn('w-4 h-4', currentTier.colorClass)} />
                  <span>{t(currentTier.titleKey) || currentTier.defaultTitle}</span>
                </div>
                {nextTier ? (
                  <span className="text-[11px] text-muted-foreground">
                    {ui("Next:")} <strong className="text-foreground">{t(nextTier.titleKey) || nextTier.defaultTitle}</strong> (
                    {nextTier.minPoints} {ui("pts)")}
                  </span>
                ) : (
                  <Badge className="bg-amber-500/15 text-amber-600 text-[10px]">
                    {ui("Top Rank Milestone")}
                  </Badge>
                )}
              </div>

              <Progress value={progressToNext} className="h-2" />

              <div className="grid grid-cols-3 gap-2 pt-2 text-center text-[11px]">
                <div className="p-2 rounded-lg bg-muted/40 border">
                  <div className="font-bold text-sm text-foreground">{threads.length}</div>
                  <div className="text-[10px] text-muted-foreground">{ui("Threads (+")}{threads.length * 10})</div>
                </div>
                <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                  <div className="font-bold text-sm text-emerald-600 dark:text-emerald-400">
                    {solvedThreads.length}
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    {ui("Solutions (+")}{solvedThreads.length * 25})
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-muted/40 border">
                  <div className="font-bold text-sm text-foreground">
                    {userProfile?.upvotesReceived || 0}
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    {ui("Upvotes (+")}{(userProfile?.upvotesReceived || 0) * 5})
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right: Activity Telemetry */}
        <div className="md:col-span-6 space-y-4">
          <Card className="glass-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <Zap className="w-4 h-4 text-primary" />
                {ui("Community Impact & Reach")}
              </CardTitle>
              <CardDescription className="text-xs">
                {ui("Aggregate contributions across plant troubleshooting and technical forums.")}
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-card border space-y-1">
                <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                  {ui("Total Cumulative Views")}
                </span>
                <div className="text-lg font-bold text-foreground flex items-center gap-1.5">
                  <Eye className="w-4 h-4 text-primary" />
                  {totalViews.toLocaleString()}
                </div>
                <span className="text-[10px] text-muted-foreground">{ui("across all technical threads")}</span>
              </div>

              <div className="p-3 rounded-xl bg-card border space-y-1">
                <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                  {ui("Peer Responses Received")}
                </span>
                <div className="text-lg font-bold text-foreground flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4 text-blue-500" />
                  {totalRepliesReceived.toLocaleString()}
                </div>
                <span className="text-[10px] text-muted-foreground">{ui("collaborative comments")}</span>
              </div>

              <div className="p-3 rounded-xl bg-card border space-y-1">
                <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                  {ui("Solution Rate")}
                </span>
                <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  {threads.length > 0
                    ? Math.round((solvedThreads.length / threads.length) * 100)
                    : 0}
                  %
                </div>
                <span className="text-[10px] text-muted-foreground">{ui("resolved discussion cases")}</span>
              </div>

              <div className="p-3 rounded-xl bg-card border space-y-1">
                <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                  {ui("Community Standing")}
                </span>
                <div className="text-lg font-bold text-amber-500 flex items-center gap-1.5">
                  <Award className="w-4 h-4" />
                  {ui("Tier")} {currentTier.level}
                </div>
                <span className="text-[10px] text-muted-foreground">{t(currentTier.titleKey) || currentTier.defaultTitle}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Tabs: Discussions, Solved Solutions & Badges */}
      <Tabs defaultValue="discussions" className="w-full space-y-4">
        <TabsList className="grid w-full grid-cols-3 max-w-md">
          <TabsTrigger value="discussions" className="text-xs">
            {ui("Discussions (")}{threads.length})
          </TabsTrigger>
          <TabsTrigger value="solutions" className="text-xs">
            {ui("Solutions (")}{solvedThreads.length})
          </TabsTrigger>
          <TabsTrigger value="credentials" className="text-xs">
            {ui("Credentials")}
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Discussions */}
        <TabsContent value="discussions" className="space-y-3">
          {isThreadsLoading ? (
            <div className="p-8 text-center text-muted-foreground text-xs">
              <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
              {ui("Loading discussions...")}
            </div>
          ) : threads.length === 0 ? (
            <Card className="glass-card p-8 text-center text-muted-foreground text-xs">
              <MessageSquare className="w-8 h-8 mx-auto mb-2 text-muted-foreground/50" />
              {ui("This engineer hasn't authored any community discussions yet.")}
            </Card>
          ) : (
            threads.map((thread: any) => (
              <Card
                key={thread.id}
                className="glass-card hover:border-primary/40 transition-all cursor-pointer"
                onClick={() => router.push(`/community/${thread.numericId || thread.id}`)}
              >
                <CardContent className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="secondary" className="text-[10px] font-medium">
                        {thread.category || 'General'}
                      </Badge>
                      {thread.isSolved && (
                        <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[10px] border border-emerald-500/30 gap-1">
                          <CheckCircle2 className="w-3 h-3" /> {ui("Solved")}
                        </Badge>
                      )}
                      {thread.rcaData && (
                        <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[10px] border border-amber-500/30">
                          {ui("RCA 5-Why")}
                        </Badge>
                      )}
                    </div>

                    <h3 className="font-bold text-sm text-foreground hover:text-primary transition-colors">
                      {thread.title}
                    </h3>

                    <p className="text-muted-foreground line-clamp-2 text-[11px] leading-relaxed">
                      {thread.content}
                    </p>
                  </div>

                  <div className="flex items-center gap-4 text-muted-foreground text-[11px] sm:flex-col sm:items-end sm:gap-1 flex-shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0">
                    <div className="flex items-center gap-1">
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>{thread.replyCount || 0} {ui("replies")}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Eye className="w-3.5 h-3.5" />
                      <span>{thread.views || 0} {ui("views")}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        {/* Tab 2: Solved Solutions */}
        <TabsContent value="solutions" className="space-y-3">
          {solvedThreads.length === 0 ? (
            <Card className="glass-card p-8 text-center text-muted-foreground text-xs">
              <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-emerald-500/40" />
              {ui("No verified solutions authored yet.")}
            </Card>
          ) : (
            solvedThreads.map((thread: any) => (
              <Card
                key={thread.id}
                className="glass-card border-emerald-500/30 bg-emerald-500/5 hover:border-emerald-500/50 transition-all cursor-pointer"
                onClick={() => router.push(`/community/${thread.numericId || thread.id}`)}
              >
                <CardContent className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center gap-2">
                      <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[10px] border border-emerald-500/30 gap-1">
                        <CheckCircle2 className="w-3 h-3" /> {ui("Solved Problem")}
                      </Badge>
                      <span className="text-muted-foreground text-[11px]">
                        {thread.category || 'General'}
                      </span>
                    </div>

                    <h3 className="font-bold text-sm text-foreground">
                      {thread.title}
                    </h3>

                    <p className="text-muted-foreground line-clamp-2 text-[11px]">
                      {thread.content}
                    </p>
                  </div>

                  <Button size="sm" variant="outline" className="text-xs self-start sm:self-center gap-1">
                    {ui("View Solution")} <ExternalLink className="w-3 h-3" />
                  </Button>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        {/* Tab 3: Credentials & Badges */}
        <TabsContent value="credentials" className="space-y-6">
          {/* Subsection 1: Automated Activity Achievements */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-2">
              <div>
                <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-500" />
                  <span>{ui("Community Activity Achievements")}</span>
                  <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[10px] font-mono">
                    {earnedCount} / {totalCount} {ui("Unlocked")}
                  </Badge>
                </h3>
                <p className="text-xs text-muted-foreground">
                  {ui("Earned automatically based on your real engineering solutions, discussions, upvotes, and technical contributions.")}
                </p>
              </div>
            </div>

            {/* Unlocked Badges */}
            {earnedBadges.length > 0 && (
              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> {ui("Unlocked Achievements (")}{earnedBadges.length})
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {earnedBadges.map(({ badge, current, target }) => {
                    const Icon = badge.icon;
                    return (
                      <Card
                        key={badge.id}
                        className={cn(
                          'glass-card p-3.5 space-y-2 border-emerald-500/40 bg-emerald-500/5 shadow-xs transition-all'
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <div className={cn('p-2 rounded-xl border shadow-xs', badge.badgeClass)}>
                              <Icon className={cn('w-4 h-4', badge.colorClass)} />
                            </div>
                            <div>
                              <h4 className="font-bold text-xs text-foreground flex items-center gap-1.5">
                                <span>{ui(badge.name)}</span>
                              </h4>
                              <Badge variant="outline" className="text-[9px] uppercase font-mono mt-0.5">
                                {badge.tier}
                              </Badge>
                            </div>
                          </div>
                          <Badge className="bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold border border-emerald-500/30">
                            {ui("✓ Unlocked")}
                          </Badge>
                        </div>

                        <p className="text-[11px] text-muted-foreground leading-relaxed">
                          {ui(badge.description)}
                        </p>

                        <div className="text-[10px] font-mono text-muted-foreground pt-1 border-t border-border/40 flex items-center justify-between">
                          <span>{ui("Requirement:")} {ui(badge.criteria)}</span>
                          <span className="font-bold text-emerald-600 dark:text-emerald-400">
                            {ui("Completed (")}{current}/{target})
                          </span>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              </div>
            )}

            {/* In-Progress Badges */}
            {inProgressBadges.length > 0 && (
              <div className="space-y-2 pt-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                  <Target className="w-3.5 h-3.5 text-primary" /> {ui("In-Progress Badges (")}{inProgressBadges.length})
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {inProgressBadges.map(({ badge, current, target, progressPercent }) => {
                    const Icon = badge.icon;
                    return (
                      <Card
                        key={badge.id}
                        className="glass-card p-3.5 space-y-2 border-border/60 bg-muted/20 opacity-80 hover:opacity-100 transition-opacity"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <div className="p-2 rounded-xl bg-muted/60 text-muted-foreground border">
                              <Icon className="w-4 h-4" />
                            </div>
                            <div>
                              <h4 className="font-bold text-xs text-foreground flex items-center gap-1.5">
                                <span>{ui(badge.name)}</span>
                              </h4>
                              <Badge variant="secondary" className="text-[9px] uppercase font-mono mt-0.5">
                                {badge.tier}
                              </Badge>
                            </div>
                          </div>
                          <span className="text-[11px] font-mono font-semibold text-muted-foreground">
                            {current} / {target} ({progressPercent}%)
                          </span>
                        </div>

                        <p className="text-[11px] text-muted-foreground leading-relaxed">
                          {ui(badge.description)}
                        </p>

                        <div className="space-y-1 pt-1">
                          <Progress value={progressPercent} className="h-1.5" />
                          <div className="text-[10px] font-mono text-muted-foreground flex items-center justify-between">
                            <span>{ui("Goal:")} {ui(badge.criteria)}</span>
                            <span>{target - current} {ui("left to unlock")}</span>
                          </div>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Subsection 2: Custom Administrator Honors & Distinctions */}
          {customBadgesList.length > 0 && (
            <div className="space-y-3 pt-4 border-t">
              <div>
                <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-500" />
                  <span>{ui("Custom Administrator Honors & Distinctions")}</span>
                </h3>
                <p className="text-xs text-muted-foreground">
                  {ui("Special recognition honors awarded by the administration for outstanding leadership and plant safety.")}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {customBadgesList.map((cId) => {
                  const dist = ADMIN_CUSTOM_DISTINCTIONS_MAP[cId];
                  if (!dist) return null;
                  return (
                    <Card
                      key={cId}
                      className="glass-card p-4 space-y-2 border-amber-500/40 bg-amber-500/5 shadow-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div className={cn('p-2 rounded-xl border', dist.badgeClass)}>
                            <Trophy className="w-4 h-4" />
                          </div>
                          <div>
                            <h4 className="font-bold text-xs text-foreground">
                              {ui(dist.name)}
                            </h4>
                            <Badge className="bg-amber-500/20 text-amber-600 dark:text-amber-400 text-[9px] font-bold mt-0.5">
                              {ui("Admin Awarded")}
                            </Badge>
                          </div>
                        </div>
                      </div>
                      <p className="text-[11px] text-muted-foreground leading-relaxed">
                        {ui(dist.description)}
                      </p>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}

          {/* Subsection 3: Verified Industry Specializations */}
          <div className="space-y-4 pt-4 border-t">
            <div>
              <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                <Award className="w-4 h-4 text-primary" />
                <span>{ui("Verified Industry Specializations & Credentials")}</span>
              </h3>
              <p className="text-xs text-muted-foreground">
                {ui("Professional engineering licenses, standards certifications, and industrial accreditations.")}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {getAllIndustryBadges().map((badge) => {
                const hasBadge = badgesList.includes(badge.id);

                return (
                  <Card
                    key={badge.id}
                    className={cn(
                      'glass-card transition-all p-4 space-y-2',
                      hasBadge ? 'border-primary/40 bg-primary/5' : 'opacity-50 grayscale'
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div
                          className={cn(
                            'p-2 rounded-xl border',
                            hasBadge ? badge.badgeClass : 'bg-muted text-muted-foreground'
                          )}
                        >
                          <Award className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="font-bold text-xs text-foreground flex items-center gap-1.5">
                            <span>{ui(badge.name)}</span>
                          </h4>
                          <Badge variant="outline" className="text-[9px] font-mono mt-0.5">
                            {badge.code}
                          </Badge>
                        </div>
                      </div>

                      {hasBadge ? (
                        <Badge className="bg-emerald-500/15 text-emerald-600 text-[10px] font-bold">
                          {ui("Verified Active")}
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="text-[10px]">
                          {ui("Not Claimed")}
                        </Badge>
                      )}
                    </div>

                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                      {ui(badge.description)}
                    </p>

                    <div className="text-[10px] font-mono text-primary pt-1 border-t border-border/50">
                      {ui("Certifying Authority:")} {badge.authority}
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
