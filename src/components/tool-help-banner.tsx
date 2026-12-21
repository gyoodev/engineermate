'use client';

import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  HelpCircle,
  Lightbulb,
  ListOrdered,
  ChevronDown,
  ChevronUp,
  Sparkles
} from 'lucide-react';
import { useUiText, useTranslation } from '@/hooks/use-translation';

export interface ToolHelpBannerProps {
  toolKey?: string;
  title?: string;
  badge?: string;
  standards?: string[];
  howItWorks?: string | React.ReactNode;
  howToUse?: (string | React.ReactNode)[];
  formula?: string | React.ReactNode;
  tips?: string[];
  defaultOpen?: boolean;
}

export function ToolHelpBanner({
  toolKey,
  title,
  badge,
  standards,
  howItWorks,
  howToUse,
  formula,
  tips,
  defaultOpen = true,
}: ToolHelpBannerProps) {
  const ui = useUiText();
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const { t } = useTranslation('tools');

  // Localized UI Chrome Labels
  const headerTitle = (toolKey && t(`toolHelp.tools.${toolKey}.title`)) || title || t('toolHelp.headerTitle') || 'How It Works & How to Use';
  const defaultBadgeText = (toolKey && t(`toolHelp.tools.${toolKey}.badge`)) || badge || t('toolHelp.defaultBadge') || 'Engineering Guide';
  const howItWorksTitle = t('toolHelp.howItWorksTitle') || 'How It Works (Principles & Physics)';
  const howToUseTitle = t('toolHelp.howToUseTitle') || 'How to Use (Step-by-Step)';
  const formulaTitle = t('toolHelp.formulaTitle') || 'Governing Formula / Rule:';
  const tipsTitle = t('toolHelp.tipsTitle') || 'Field & Engineering Tips:';

  // Resolved Content (Translation > Direct Props > Defaults)
  const resolvedStandards: string[] | undefined = (toolKey && Array.isArray(t(`toolHelp.tools.${toolKey}.standards`)) ? t(`toolHelp.tools.${toolKey}.standards`) : undefined) || standards;
  const resolvedHowItWorks: string | React.ReactNode = (toolKey && t(`toolHelp.tools.${toolKey}.howItWorks`)) || howItWorks || '';
  
  const rawHowToUse = toolKey ? t(`toolHelp.tools.${toolKey}.howToUse`) : undefined;
  const resolvedHowToUse: (string | React.ReactNode)[] = Array.isArray(rawHowToUse) ? rawHowToUse : (howToUse || []);

  const resolvedFormula: string | React.ReactNode = (toolKey && t(`toolHelp.tools.${toolKey}.formula`)) || formula;

  const rawTips = toolKey ? t(`toolHelp.tools.${toolKey}.tips`) : undefined;
  const resolvedTips: string[] = Array.isArray(rawTips) ? rawTips : (tips || []);

  return (
    <Card className="glass-card border border-primary/20 bg-primary/5 overflow-hidden shadow-sm transition-all mb-6">
      <CardHeader
        className="p-3.5 sm:p-4 cursor-pointer select-none flex flex-row items-center justify-between gap-2 hover:bg-primary/10 transition-colors"
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="flex flex-wrap items-center gap-2">
          <div className="p-1.5 rounded-lg bg-primary/15 text-primary flex-shrink-0">
            <HelpCircle className="w-4 h-4" />
          </div>
          <CardTitle className="text-xs sm:text-sm font-bold tracking-tight text-foreground flex items-center gap-2">
            <span>{headerTitle}</span>
          </CardTitle>
          <Badge variant="outline" className="text-[10px] bg-primary/10 text-primary border-primary/30 py-0 h-5">
            <Sparkles className="w-2.5 h-2.5 mr-1 inline" />
            {defaultBadgeText}
          </Badge>
          {resolvedStandards && resolvedStandards.map((std, i) => (
            <Badge key={i} variant="secondary" className="text-[9px] font-mono py-0 h-5">
              {std}
            </Badge>
          ))}
        </div>

        <Button
          variant="ghost"
          size="sm"
          className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
          onClick={(e) => {
            e.stopPropagation();
            setIsOpen(!isOpen);
          }}
          aria-label={isOpen ? ui("Collapse guide") : ui("Expand guide")}
        >
          {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </Button>
      </CardHeader>

      {isOpen && (
        <CardContent className="p-4 sm:p-5 pt-1 sm:pt-2 border-t border-primary/10 space-y-4 text-xs animate-in fade-in-50 duration-200">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Left: How It Works & Theory */}
            <div className="space-y-2.5 p-3 sm:p-3.5 rounded-xl bg-card/60 border">
              <div className="flex items-center gap-1.5 font-bold text-foreground text-xs text-primary">
                <Lightbulb className="w-4 h-4 text-primary flex-shrink-0" />
                <span>{howItWorksTitle}</span>
              </div>
              <div className="text-muted-foreground leading-relaxed text-[11px] sm:text-xs">
                {typeof resolvedHowItWorks === 'string' ? <p>{resolvedHowItWorks}</p> : resolvedHowItWorks}
              </div>

              {resolvedFormula && (
                <div className="pt-2 border-t border-muted">
                  <span className="text-[10px] font-semibold text-foreground uppercase tracking-wider block mb-1">
                    {formulaTitle}
                  </span>
                  <div className="font-mono text-[11px] bg-muted/60 p-2 rounded-lg text-primary border border-primary/15 overflow-x-auto">
                    {resolvedFormula}
                  </div>
                </div>
              )}
            </div>

            {/* Right: How to Use & Steps */}
            <div className="space-y-2.5 p-3 sm:p-3.5 rounded-xl bg-card/60 border">
              <div className="flex items-center gap-1.5 font-bold text-foreground text-xs text-emerald-600 dark:text-emerald-400">
                <ListOrdered className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                <span>{howToUseTitle}</span>
              </div>
              <ol className="space-y-1.5 text-muted-foreground text-[11px] sm:text-xs list-none pl-0">
                {resolvedHowToUse.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="flex items-center justify-center w-4 h-4 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold flex-shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span className="leading-snug">{step}</span>
                  </li>
                ))}
              </ol>

              {resolvedTips && resolvedTips.length > 0 && (
                <div className="pt-2 border-t border-muted space-y-1">
                  <span className="text-[10px] font-semibold text-foreground uppercase tracking-wider block">
                    💡 {tipsTitle}
                  </span>
                  <ul className="space-y-1 text-[11px] text-muted-foreground">
                    {resolvedTips.map((tip, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <span className="text-primary">•</span>
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      )}
    </Card>
  );
}
