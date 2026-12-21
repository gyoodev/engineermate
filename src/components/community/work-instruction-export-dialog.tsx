'use client';

import { useUiText } from '@/hooks/use-translation';
import React, { useRef } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Printer,
  FileText,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Wrench,
  Tag,
  Calendar,
  User,
  Building,
  Download,
} from 'lucide-react';
import { RcaData } from './rca-builder-dialog';

export interface WorkInstructionData {
  docNumber?: string;
  title: string;
  category?: string;
  authorName: string;
  createdDate?: string;
  content: string;
  isSolved?: boolean;
  solutionText?: string;
  solutionAuthorName?: string;
  rcaData?: RcaData;
}

export function WorkInstructionExportDialog({
  open,
  onOpenChange,
  data,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: WorkInstructionData;
}) {
  const ui = useUiText();
  const printRef = useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    window.print();
  };

  const docId = data.docNumber || `SOP-${Math.floor(100000 + Math.random() * 900000)}`;
  const dateStr = data.createdDate || new Date().toISOString().split('T')[0];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[92vh] overflow-y-auto p-4 sm:p-6 glass-card border border-primary/30">
        <DialogHeader className="pb-2 border-b flex flex-row items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold">
                {ui("Standard Work Instruction & SOP Export")}
              </DialogTitle>
              <DialogDescription className="text-xs">
                {ui("Industrial maintenance procedure format ready for PDF export or shift handover printing.")}
              </DialogDescription>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={handlePrint}
              className="bg-primary text-primary-foreground gap-1.5 shadow-sm"
            >
              <Printer className="w-4 h-4" /> {ui("Print / Save as PDF")}
            </Button>
          </div>
        </DialogHeader>

        {/* Printable Document Container */}
        <div
          ref={printRef}
          className="bg-card text-foreground border rounded-xl p-6 sm:p-8 space-y-6 text-xs shadow-xs print:p-0 print:border-none print:shadow-none print:bg-white print:text-black"
        >
          {/* Header Bar */}
          <div className="border-b-2 border-primary pb-4 flex flex-col sm:flex-row justify-between gap-4 items-start">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg text-primary tracking-tight uppercase">
                  ENGINEERMATE
                </span>
                <span className="text-muted-foreground text-xs font-semibold">
                  {ui("| STANDARD OPERATING PROCEDURE")}
                </span>
              </div>
              <h1 className="text-base sm:text-lg font-bold text-foreground leading-tight">
                {data.title}
              </h1>
            </div>

            <div className="text-right space-y-1 text-[11px] font-mono">
              <div className="font-bold text-foreground">{ui("DOC ID:")} {docId}</div>
              <div className="text-muted-foreground">{ui("Date")}: {dateStr}</div>
              <div>
                <Badge variant="outline" className="text-[10px] font-bold">
                  {data.category || ui('General Maintenance')}
                </Badge>
              </div>
            </div>
          </div>

          {/* Metadata Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 rounded-lg bg-muted/40 border text-[11px]">
            <div>
              <span className="text-[10px] font-bold text-muted-foreground uppercase block">
                {ui("Originator / Tech")}
              </span>
              <span className="font-semibold">{data.authorName}</span>
            </div>
            <div>
              <span className="text-[10px] font-bold text-muted-foreground uppercase block">
                {ui("Equipment Tag")}
              </span>
              <span className="font-semibold font-mono">
                {data.rcaData?.assetTag || 'PLANT-EQUIP-01'}
              </span>
            </div>
            <div>
              <span className="text-[10px] font-bold text-muted-foreground uppercase block">
                {ui("Safety Severity")}
              </span>
              <span className="font-semibold text-amber-600 dark:text-amber-400">
                {ui("CLASS II - CAUTION")}
              </span>
            </div>
            <div>
              <span className="text-[10px] font-bold text-muted-foreground uppercase block">
                {ui("Verification Status")}
              </span>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> {ui("VERIFIED SOLUTION")}
              </span>
            </div>
          </div>

          {/* Mandatory Safety / PPE Callout */}
          <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-amber-700 dark:text-amber-400">
              <AlertTriangle className="w-4 h-4" />
              <span>{ui("MANDATORY SAFETY & PPE PROTOCOL")}</span>
            </div>
            <p className="text-muted-foreground leading-relaxed">
              {ui("Verify Zero Energy State (LOTO - Lockout/Tagout) before commencing electrical or mechanical intervention. Wear required PPE: Safety Glasses with side shields, Hard Hat, Steel-Toe EH Boots, and Class 00 / Class 0 Voltage Rated Insulating Gloves as required.")}
            </p>
          </div>

          {/* Section 1: Problem Description */}
          <div className="space-y-1.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5 border-b pb-1">
              <FileText className="w-3.5 h-3.5" /> {ui("1. Problem Statement & Symptoms")}
            </h2>
            <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">
              {data.content}
            </p>
          </div>

          {/* Section 2: Root Cause / 5-Why Breakdown (if present) */}
          {data.rcaData && (
            <div className="space-y-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5 border-b pb-1">
                <ShieldCheck className="w-3.5 h-3.5" /> {ui("2. Root Cause Analysis (RCA Breakdown)")}
              </h2>
              <div className="p-3 rounded-lg bg-card border space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <span className="font-bold text-muted-foreground">{ui("Failure Mode:")}</span>{' '}
                    <span>{data.rcaData.failureMode}</span>
                  </div>
                  <div>
                    <span className="font-bold text-muted-foreground">{ui("Operating Conditions:")}</span>{' '}
                    <span>{data.rcaData.operatingCondition || ui('Standard Operation')}</span>
                  </div>
                </div>

                {data.rcaData.whySteps && data.rcaData.whySteps.length > 0 && (
                  <div className="space-y-1 pt-1">
                    <span className="font-bold text-[10px] uppercase text-muted-foreground block">
                      {ui("5-Why Investigation Steps:")}
                    </span>
                    <ol className="list-decimal pl-4 space-y-0.5 text-[11px] text-muted-foreground">
                      {data.rcaData.whySteps.map((step, idx) => (
                        <li key={idx}>
                          <span className="font-medium text-foreground">{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                <div className="pt-2 border-t text-[11px]">
                  <span className="font-bold text-amber-600 dark:text-amber-400 mr-1.5">
                    {ui("Confirmed Root Cause:")}
                  </span>
                  <span className="font-semibold text-foreground">
                    {data.rcaData.rootCause}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Section 3: Verified Corrective Solution / SOP Steps */}
          <div className="space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 border-b pb-1">
              <Wrench className="w-3.5 h-3.5" /> {ui("3. Verified Corrective Action & Remediation SOP")}
            </h2>
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[11px] leading-relaxed space-y-2">
              {data.solutionAuthorName && (
                <div className="text-[10px] text-muted-foreground font-semibold">
                  {ui("Verified by:")} {data.solutionAuthorName} {ui("(Community Solution Provider)")}
                </div>
              )}
              <div className="text-foreground whitespace-pre-wrap font-medium">
                {data.solutionText || data.rcaData?.correctiveAction || 'Execute standard overhaul procedure according to OEM maintenance manual specifications.'}
              </div>

              {data.rcaData?.preventiveAction && (
                <div className="pt-2 border-t border-emerald-500/20">
                  <span className="font-bold text-emerald-700 dark:text-emerald-400 block mb-0.5">
                    {ui("Permanent Preventive Action (CAPA):")}
                  </span>
                  <p className="text-muted-foreground">
                    {data.rcaData.preventiveAction}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Section 4: Sign-off & Handover Authorization */}
          <div className="pt-4 border-t-2 border-border space-y-3">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              {ui("4. Verification & Shift Handover Sign-Off")}
            </h2>

            <div className="grid grid-cols-3 gap-4 text-[10px]">
              <div className="border-b pb-8 pt-1">
                <span className="text-muted-foreground block mb-4">{ui("Executed By (Lead Technician):")}</span>
                <span className="font-mono text-muted-foreground/60">{ui("[ Sign Here ]")}</span>
              </div>
              <div className="border-b pb-8 pt-1">
                <span className="text-muted-foreground block mb-4">{ui("Verified By (Maintenance Supervisor):")}</span>
                <span className="font-mono text-muted-foreground/60">{ui("[ Sign Here ]")}</span>
              </div>
              <div className="border-b pb-8 pt-1">
                <span className="text-muted-foreground block mb-4">{ui("Operations Handover Date & Time:")}</span>
                <span className="font-mono text-muted-foreground/60">___/___/2026 __:__</span>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="pt-3 border-t flex flex-row items-center justify-between">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onOpenChange(false)}
          >
            {ui("Close")}
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={handlePrint}
            className="bg-primary text-primary-foreground gap-1.5 shadow-sm"
          >
            <Printer className="w-4 h-4" /> {ui("Print / Export PDF")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
