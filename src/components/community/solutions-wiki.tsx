'use client';

import React, { useState, useMemo } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  CheckCircle2,
  Search,
  BookOpen,
  ArrowRight,
  ShieldCheck,
  Building2,
  Cpu,
  Layers,
  Sparkles,
  ExternalLink
} from 'lucide-react';
import Link from 'next/link';
import { useUiText, useTranslation } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';

export interface SolvedThreadItem {
  id: string;
  numericId?: number;
  title: string;
  content: string;
  tag?: string;
  createdDate?: any;
  likeCount?: number;
  commentCount?: number;
  isSolved: boolean;
  solvedCommentId?: string;
  brandTag?: string;
}

export function SolvedSolutionsWiki({ threads }: { threads: any[] }) {
  const ui = useUiText();
  const [selectedBrand, setSelectedBrand] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const { t } = useTranslation('community');

  const OEM_BRANDS = useMemo(() => [
    { id: 'all', label: t('wiki.allOems') || 'All OEMs' },
    { id: 'siemens', label: 'Siemens' },
    { id: 'rockwell', label: 'Rockwell / AB' },
    { id: 'schneider', label: 'Schneider' },
    { id: 'abb', label: 'ABB' },
    { id: 'fanuc', label: 'Fanuc' },
    { id: 'danfoss', label: 'Danfoss' },
    { id: 'festo', label: 'Festo' },
    { id: 'skf', label: 'SKF Bearings' },
    { id: 'omron', label: 'Omron / Mitsu' },
  ], [t]);

  // Filter threads that are solved
  const solvedThreads = useMemo(() => {
    return threads.filter((t) => t.isSolved);
  }, [threads]);

  const filteredSolutions = useMemo(() => {
    return solvedThreads.filter((thread) => {
      // Brand filter
      if (selectedBrand !== 'all') {
        const text = `${thread.title} ${thread.content} ${thread.tag || ''}`.toLowerCase();
        const brandKey = selectedBrand.toLowerCase();
        if (brandKey === 'rockwell' && !text.includes('rockwell') && !text.includes('allen-bradley') && !text.includes('allen bradley')) {
          return false;
        } else if (!text.includes(brandKey)) {
          return false;
        }
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = thread.title?.toLowerCase().includes(q);
        const matchesContent = thread.content?.toLowerCase().includes(q);
        const matchesTag = thread.tag?.toLowerCase().includes(q);
        if (!matchesTitle && !matchesContent && !matchesTag) return false;
      }

      return true;
    });
  }, [solvedThreads, selectedBrand, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-4 sm:p-6 rounded-2xl bg-gradient-to-r from-emerald-500/10 via-primary/5 to-card border border-emerald-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <Badge className="bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-emerald-500/40 text-xs font-semibold px-2.5 py-0.5">
              <CheckCircle2 className="w-3.5 h-3.5 mr-1 inline" /> {t('wiki.badge') || 'Verified Knowledge Base'}
            </Badge>
          </div>
          <h3 className="text-lg sm:text-xl font-bold font-headline tracking-tight text-foreground">
            {t('wiki.title') || 'OEM Troubleshooting & Verified Solutions Wiki'}
          </h3>
          <p className="text-xs text-muted-foreground max-w-xl">
            {t('wiki.description') || 'Search peer-verified solutions, alarm code diagnostics, and tested wiring fixes accepted by licensed engineers.'}
          </p>
        </div>

        <div className="text-right sm:text-right shrink-0">
          <div className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
            {solvedThreads.length}
          </div>
          <span className="text-[11px] text-muted-foreground uppercase font-medium">
            {t('wiki.verifiedCount') || 'Verified Fixes'}
          </span>
        </div>
      </div>

      {/* Search and Brand Filter Pills */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t('wiki.searchPlaceholder') || 'Search fault code (e.g. Siemens F0002, Fanuc SV0401, VFD trip)...'}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-10 text-xs rounded-full bg-card/60"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
          {OEM_BRANDS.map((brand) => (
            <Button
              key={brand.id}
              variant={selectedBrand === brand.id ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedBrand(brand.id)}
              className="rounded-full text-xs font-medium px-3 h-7 sm:h-8 whitespace-nowrap"
            >
              {brand.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Solutions Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredSolutions.map((solution) => (
          <Link href={`/community/${solution.numericId}`} key={solution.id} className="block group">
            <Card className="glass-card hover:border-emerald-500/60 transition-all duration-200 cursor-pointer h-full flex flex-col justify-between">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-3">
                  <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-[10px] font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> {t('wiki.acceptedSolution') || 'Accepted Solution'}
                  </Badge>
                  {solution.tag && (
                    <Badge variant="secondary" className="text-[10px] font-mono">
                      #{solution.tag}
                    </Badge>
                  )}
                </div>
                <CardTitle className="text-sm sm:text-base font-semibold group-hover:text-primary transition-colors leading-snug line-clamp-2 pt-1.5">
                  {solution.title}
                </CardTitle>
              </CardHeader>

              <CardContent className="pt-0 pb-3 flex-1">
                <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed">
                  {solution.content}
                </p>
              </CardContent>

              <CardFooter className="pt-2 pb-3 border-t border-border/40 text-xs text-muted-foreground flex justify-between items-center">
                <span className="text-[11px] font-mono">
                  {solution.createdDate ? new Date(solution.createdDate.seconds * 1000).toLocaleDateString() : ui("Verified")}
                </span>
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1 text-xs group-hover:translate-x-0.5 transition-transform">
                  {t('wiki.viewSolution') || 'View Verified Fix'} <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </CardFooter>
            </Card>
          </Link>
        ))}
      </div>

      {filteredSolutions.length === 0 && (
        <Card className="glass-panel text-center py-12 text-muted-foreground">
          <BookOpen className="w-10 h-10 mx-auto mb-2 opacity-30 text-emerald-500" />
          <CardTitle className="text-sm text-foreground">
            {t('wiki.noSolutionsFound') || 'No verified solutions found in this filter'}
          </CardTitle>
          <CardDescription className="text-xs mt-1 max-w-sm mx-auto">
            {searchQuery
              ? ui("Try searching with a generic term or checking the main forum feed.")
              : ui("Be the first to solve an open discussion in this category!")}
          </CardDescription>
        </Card>
      )}
    </div>
  );
}
