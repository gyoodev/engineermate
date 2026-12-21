'use client';

import { useUiText } from '@/hooks/use-translation';
import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  GitBranch,
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  Layers,
  ArrowDown,
  Wrench,
  Sparkles,
  Calendar,
  Tag,
} from 'lucide-react';
import { RcaData } from './rca-builder-dialog';

export function RcaViewCard({
  rcaData,
  className,
}: {
  rcaData: RcaData;
  className?: string;
}) {
  const ui = useUiText();
  if (!rcaData) return null;

  return (
    <Card className="glass-card border border-amber-500/30 bg-amber-500/5 my-4 overflow-hidden shadow-sm">
      <CardHeader className="p-3.5 sm:p-4 bg-amber-500/10 border-b border-amber-500/20">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-600 dark:text-amber-400">
              <GitBranch className="w-4 h-4" />
            </div>
            <CardTitle className="text-xs sm:text-sm font-bold text-foreground flex items-center gap-2">
              <span>{ui("Root Cause Analysis (5-Why Report)")}</span>
            </CardTitle>
            <Badge variant="outline" className="text-[10px] bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30">
              {ui("CAPA Investigation")}
            </Badge>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
            {rcaData.assetTag && (
              <Badge variant="secondary" className="text-[10px] font-mono">
                <Tag className="w-2.5 h-2.5 mr-1 inline" />
                {rcaData.assetTag}
              </Badge>
            )}
            {rcaData.incidentDate && (
              <span className="text-[10px] flex items-center gap-1">
                <Calendar className="w-2.5 h-2.5" />
                {rcaData.incidentDate}
              </span>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4 sm:p-5 space-y-4 text-xs">
        {/* Incident Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-2.5 rounded-lg bg-card/60 border border-border">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-0.5">
              {ui("Observed Failure Mode")}
            </span>
            <p className="font-semibold text-foreground">{rcaData.failureMode}</p>
          </div>
          {rcaData.operatingCondition && (
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-0.5">
                {ui("Operating Conditions")}
              </span>
              <p className="text-muted-foreground">{rcaData.operatingCondition}</p>
            </div>
          )}
        </div>

        {/* 5-Why Cause Chain */}
        {rcaData.whySteps && rcaData.whySteps.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 font-bold text-foreground text-xs">
              <Layers className="w-3.5 h-3.5 text-primary" />
              <span>{ui("5-Why Sequential Cause Breakdown")}</span>
            </div>

            <div className="space-y-1.5 pl-2 relative before:absolute before:left-5 before:top-3 before:bottom-3 before:w-0.5 before:bg-primary/20">
              {rcaData.whySteps.map((why, index) => (
                <div key={index} className="flex items-start gap-2.5 relative z-10">
                  <div className="w-6 h-6 rounded-full bg-card border border-primary/40 text-primary font-bold text-[10px] flex items-center justify-center flex-shrink-0 shadow-xs">
                    W{index + 1}
                  </div>
                  <div className="p-2 rounded-lg bg-card/80 border border-border/80 flex-1 text-[11px] leading-snug">
                    <span className="font-semibold text-primary mr-1.5">{ui("Why?")}</span>
                    <span className="text-foreground">{why}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Root Cause Callout */}
        <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/30 space-y-1">
          <div className="flex items-center gap-1.5 font-bold text-amber-700 dark:text-amber-400 text-xs">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span>{ui("Identified Root Cause")}</span>
          </div>
          <p className="text-foreground text-[11px] font-medium leading-relaxed">
            {rcaData.rootCause}
          </p>
        </div>

        {/* Actions (Corrective & Preventive) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          {rcaData.correctiveAction && (
            <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-blue-600 dark:text-blue-400 text-xs">
                <Wrench className="w-3.5 h-3.5" />
                <span>{ui("Immediate Corrective Action")}</span>
              </div>
              <p className="text-foreground text-[11px] leading-relaxed">
                {rcaData.correctiveAction}
              </p>
            </div>
          )}

          {rcaData.preventiveAction && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-emerald-600 dark:text-emerald-400 text-xs">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{ui("Permanent Preventive Action (CAPA)")}</span>
              </div>
              <p className="text-foreground text-[11px] leading-relaxed">
                {rcaData.preventiveAction}
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
