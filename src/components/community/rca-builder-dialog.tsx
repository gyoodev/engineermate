'use client';

import { useUiText } from '@/hooks/use-translation';
import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  GitBranch,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Layers,
  HelpCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

export interface RcaData {
  assetTag: string;
  incidentDate?: string;
  failureMode: string;
  operatingCondition?: string;
  whySteps: string[];
  rootCause: string;
  correctiveAction: string;
  preventiveAction: string;
}

export function RcaBuilderDialog({
  open,
  onOpenChange,
  initialData,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData?: RcaData | null;
  onSave: (data: RcaData) => void;
}) {
  const ui = useUiText();
  const [assetTag, setAssetTag] = useState(initialData?.assetTag || '');
  const [incidentDate, setIncidentDate] = useState(
    initialData?.incidentDate || new Date().toISOString().split('T')[0]
  );
  const [failureMode, setFailureMode] = useState(initialData?.failureMode || '');
  const [operatingCondition, setOperatingCondition] = useState(
    initialData?.operatingCondition || ''
  );
  const [whySteps, setWhySteps] = useState<string[]>(
    initialData?.whySteps && initialData.whySteps.length > 0
      ? initialData.whySteps
      : [
          'Direct event occurred',
          'Immediate physical symptom',
          'Underlying mechanism',
          'Organizational / PM factor',
          'Systemic root cause',
        ]
  );
  const [rootCause, setRootCause] = useState(initialData?.rootCause || '');
  const [correctiveAction, setCorrectiveAction] = useState(
    initialData?.correctiveAction || ''
  );
  const [preventiveAction, setPreventiveAction] = useState(
    initialData?.preventiveAction || ''
  );

  const handleWhyChange = (index: number, val: string) => {
    const next = [...whySteps];
    next[index] = val;
    setWhySteps(next);
  };

  const handleAddWhy = () => {
    if (whySteps.length < 8) {
      setWhySteps([...whySteps, '']);
    }
  };

  const handleRemoveWhy = (index: number) => {
    if (whySteps.length > 2) {
      setWhySteps(whySteps.filter((_, i) => i !== index));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assetTag.trim() || !failureMode.trim() || !rootCause.trim()) {
      return;
    }

    onSave({
      assetTag: assetTag.trim(),
      incidentDate,
      failureMode: failureMode.trim(),
      operatingCondition: operatingCondition.trim(),
      whySteps: whySteps.filter((w) => w.trim().length > 0),
      rootCause: rootCause.trim(),
      correctiveAction: correctiveAction.trim(),
      preventiveAction: preventiveAction.trim(),
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto p-4 sm:p-6 glass-card border border-primary/30">
        <DialogHeader className="pb-2 border-b">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <GitBranch className="w-5 h-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold">
                {ui("Root Cause Analysis (RCA) & 5-Why Builder")}
              </DialogTitle>
              <DialogDescription className="text-xs">
                {ui("Structure equipment breakdown investigations, cause-and-effect chains, and CAPA remediation.")}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2 text-xs">
          {/* Section 1: Equipment & Incident Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="rca-asset" className="font-semibold text-xs flex items-center gap-1">
                {ui("Equipment / Asset Tag")} <span className="text-destructive">*</span>
              </Label>
              <Input
                id="rca-asset"
                placeholder={ui("e.g. P-101A Boiler Feedwater Pump")}
                value={assetTag}
                onChange={(e) => setAssetTag(e.target.value)}
                required
                className="h-8 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="rca-date" className="font-semibold text-xs">
                {ui("Incident Date")}
              </Label>
              <Input
                id="rca-date"
                type="date"
                value={incidentDate}
                onChange={(e) => setIncidentDate(e.target.value)}
                className="h-8 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="rca-mode" className="font-semibold text-xs flex items-center gap-1">
                {ui("Observed Failure Mode")} <span className="text-destructive">*</span>
              </Label>
              <Input
                id="rca-mode"
                placeholder={ui("e.g. Inboard bearing thermal seizure at 98°C")}
                value={failureMode}
                onChange={(e) => setFailureMode(e.target.value)}
                required
                className="h-8 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="rca-condition" className="font-semibold text-xs">
                {ui("Operating Conditions at Trip")}
              </Label>
              <Input
                id="rca-condition"
                placeholder={ui("e.g. 100% full capacity, 45°C ambient")}
                value={operatingCondition}
                onChange={(e) => setOperatingCondition(e.target.value)}
                className="h-8 text-xs"
              />
            </div>
          </div>

          {/* Section 2: 5-Why Cause Chain */}
          <div className="space-y-2 p-3 rounded-xl bg-muted/40 border border-border">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-bold text-foreground">
                <Layers className="w-4 h-4 text-primary" />
                <span>{ui("5-Why Sequential Cause Tree")}</span>
              </div>
              <Badge variant="outline" className="text-[10px]">
                {whySteps.length} {ui("Steps")}
              </Badge>
            </div>

            <div className="space-y-2 pt-1">
              {whySteps.map((step, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center flex-shrink-0">
                    W{idx + 1}
                  </div>
                  <Input
                    placeholder={`${idx + 1}: ${
                      idx === 0
                        ? ui('Why did the machine fail?')
                        : idx === 1
                        ? ui('Why did that happen?')
                        : ui('Why was that condition present?')
                    }`}
                    value={step}
                    onChange={(e) => handleWhyChange(idx, e.target.value)}
                    className="h-8 text-xs flex-1"
                  />
                  {whySteps.length > 2 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveWhy(idx)}
                      className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>
              ))}
            </div>

            {whySteps.length < 8 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddWhy}
                className="mt-2 text-xs h-7 gap-1"
              >
                <Plus className="w-3 h-3" /> {ui("Add Another Why Step")}
              </Button>
            )}
          </div>

          {/* Section 3: Root Cause & CAPA */}
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="rca-root" className="font-semibold text-xs flex items-center gap-1 text-primary">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                {ui("Verified Root Cause")} <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="rca-root"
                placeholder={ui("State the confirmed fundamental root cause that produced this failure chain...")}
                value={rootCause}
                onChange={(e) => setRootCause(e.target.value)}
                required
                rows={2}
                className="text-xs resize-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="rca-corrective" className="font-semibold text-xs text-blue-600 dark:text-blue-400">
                  {ui("Immediate Corrective Action")}
                </Label>
                <Textarea
                  id="rca-corrective"
                  placeholder={ui("Immediate repair or restoration step taken...")}
                  value={correctiveAction}
                  onChange={(e) => setCorrectiveAction(e.target.value)}
                  rows={2}
                  className="text-xs resize-none"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="rca-preventive" className="font-semibold text-xs text-emerald-600 dark:text-emerald-400">
                  {ui("Permanent Preventive Action (CAPA)")}
                </Label>
                <Textarea
                  id="rca-preventive"
                  placeholder={ui("Permanent engineering redesign, sensor addition, or SOP revision...")}
                  value={preventiveAction}
                  onChange={(e) => setPreventiveAction(e.target.value)}
                  rows={2}
                  className="text-xs resize-none"
                />
              </div>
            </div>
          </div>

          <DialogFooter className="pt-3 border-t flex flex-row items-center justify-between gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onOpenChange(false)}
            >
              {ui("Cancel")}
            </Button>
            <Button
              type="submit"
              size="sm"
              className="bg-primary text-primary-foreground gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" /> {ui("Save RCA Report")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
