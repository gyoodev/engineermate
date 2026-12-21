'use client';

import { useUiText } from '@/hooks/use-translation';
import { useState } from 'react';
import { ClipboardCheck, Download, GripVertical, Plus, ShieldAlert, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { MatePlusToolFrame } from '@/components/mateplus-tool-frame';

export default function MaintenanceSopBuilderPage() {
  const ui = useUiText();
  const [editedTitle, setTitle] = useState<string | undefined>();
  const [equipment, setEquipment] = useState('Motor M-101');
  const [editedSafety, setSafety] = useState<string | undefined>();
  const [editedSteps, setSteps] = useState<string[] | undefined>();
  const title = editedTitle ?? ui('Preventive maintenance inspection');
  const safety = editedSafety ?? ui('Apply LOTO. Wear eye protection and verify zero energy before opening guards.');
  const steps = editedSteps ?? ['Verify asset identity and operating hours.', 'Inspect coupling, guards and fasteners.', 'Record vibration and temperature readings.'].map(ui);
  return <MatePlusToolFrame title={ui("Digital Maintenance SOP Builder")} description={ui("Create structured maintenance procedures with safety controls, steps and print-ready export.")} icon={ClipboardCheck}>
    <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
      <Card className="glass-card"><CardHeader><CardTitle>{ui("SOP details")}</CardTitle></CardHeader><CardContent className="space-y-4">
        <div className="space-y-2"><Label>{ui("Procedure title")}</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} /></div>
        <div className="space-y-2"><Label>{ui("Equipment / asset")}</Label><Input value={equipment} onChange={(e) => setEquipment(e.target.value)} /></div>
        <div className="space-y-2"><Label className="flex items-center gap-2"><ShieldAlert className="h-4 w-4 text-red-500" /> {ui("Safety controls")}</Label><Textarea rows={4} value={safety} onChange={(e) => setSafety(e.target.value)} /></div>
        <Button className="w-full gap-2" onClick={() => setSteps([...steps, ui('New maintenance step')])}><Plus className="h-4 w-4" /> {ui("Add step")}</Button>
      </CardContent></Card>
      <Card className="glass-card print:border-0"><CardHeader className="flex-row items-start justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-wider text-role-mateplus">EngineerMate SOP</p><CardTitle className="mt-1">{title || ui('Untitled procedure')}</CardTitle></div><Button variant="outline" size="sm" className="gap-2" onClick={() => window.print()}><Download className="h-4 w-4" /> {ui("PDF / Print")}</Button></CardHeader><CardContent className="space-y-5">
        <div className="rounded-xl border border-red-500/25 bg-red-500/10 p-4 text-sm"><p className="mb-1 font-semibold text-red-500">{ui("Safety before work")}</p><p className="text-muted-foreground">{safety || ui('Add the required safety controls.')}</p></div>
        <div><p className="mb-3 text-sm text-muted-foreground">{ui("Asset:")} <strong className="text-foreground">{equipment || ui('Not specified')}</strong></p><ol className="space-y-3">{steps.map((step, index) => <li key={`${step}-${index}`} className="flex items-center gap-3 rounded-xl border bg-muted/20 p-3"><GripVertical className="h-4 w-4 shrink-0 text-muted-foreground" /><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-role-mateplus/15 text-xs font-bold text-role-mateplus">{index + 1}</span><Input value={step} onChange={(e) => setSteps(steps.map((item, itemIndex) => itemIndex === index ? e.target.value : item))} /><Button variant="ghost" size="icon" className="shrink-0 text-muted-foreground hover:text-red-500" onClick={() => setSteps(steps.filter((_, itemIndex) => itemIndex !== index))}><Trash2 className="h-4 w-4" /></Button></li>)}</ol></div>
      </CardContent></Card>
    </div>
  </MatePlusToolFrame>;
}
