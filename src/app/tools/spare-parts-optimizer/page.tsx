'use client';

import { useMemo, useState } from 'react';
import { Boxes, CircleDollarSign, Clock3, ShieldAlert, type LucideIcon } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MatePlusToolFrame } from '@/components/mateplus-tool-frame';

export default function SparePartsOptimizerPage() {
  const [demand, setDemand] = useState(24);
  const [leadTime, setLeadTime] = useState(14);
  const [safetyFactor, setSafetyFactor] = useState(1.65);
  const [unitCost, setUnitCost] = useState(420);
  const [criticality, setCriticality] = useState<'A' | 'B' | 'C'>('A');
  const result = useMemo(() => {
    const daily = Math.max(0, demand) / 365;
    const leadDemand = daily * Math.max(0, leadTime);
    const safety = Math.ceil(safetyFactor * Math.sqrt(Math.max(1, leadDemand)));
    const reorder = Math.ceil(leadDemand + safety);
    const maxStock = Math.ceil(reorder * (criticality === 'A' ? 1.8 : criticality === 'B' ? 1.4 : 1.15));
    return { safety, reorder, maxStock, value: maxStock * Math.max(0, unitCost) };
  }, [demand, leadTime, safetyFactor, unitCost, criticality]);
  const inputs: { label: string; value: number; setter: (value: number) => void }[] = [
    { label: 'Annual demand (units)', value: demand, setter: setDemand },
    { label: 'Supplier lead time (days)', value: leadTime, setter: setLeadTime },
    { label: 'Safety factor (σ)', value: safetyFactor, setter: setSafetyFactor },
    { label: 'Unit cost', value: unitCost, setter: setUnitCost },
  ];
  const outputs: { label: string; value: string | number; icon: LucideIcon }[] = [
    { label: 'Safety stock', value: result.safety, icon: ShieldAlert },
    { label: 'Reorder point', value: result.reorder, icon: Clock3 },
    { label: 'Suggested max stock', value: result.maxStock, icon: Boxes },
    { label: 'Inventory value', value: `${result.value.toLocaleString()} €`, icon: CircleDollarSign },
  ];

  return <MatePlusToolFrame title="Spare Parts Optimization Tool" description="Set safety stock, reorder points and inventory value using demand, lead time and part criticality." icon={Boxes}>
    <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
      <Card className="glass-card"><CardHeader><CardTitle>Part assumptions</CardTitle></CardHeader><CardContent className="space-y-4">
        {inputs.map(({ label, value, setter }) => <div key={label} className="space-y-2"><Label>{label}</Label><Input type="number" step="0.01" value={value} onChange={(e) => setter(Number(e.target.value))} /></div>)}
        <div className="space-y-2"><Label>Criticality class</Label><select value={criticality} onChange={(e) => setCriticality(e.target.value as 'A' | 'B' | 'C')} className="h-10 w-full rounded-md border bg-background px-3 text-sm"><option value="A">A — production critical</option><option value="B">B — important</option><option value="C">C — standard</option></select></div>
      </CardContent></Card>
      <Card className="glass-card"><CardHeader><CardTitle>Recommended inventory policy</CardTitle></CardHeader><CardContent className="grid gap-4 sm:grid-cols-2">
        {outputs.map(({ label, value, icon: Icon }) => <div key={label} className="rounded-2xl bg-muted/40 p-5"><Icon className="mb-4 h-5 w-5 text-role-mateplus" /><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 text-2xl font-bold">{String(value)}</p></div>)}
        <p className="sm:col-span-2 text-xs leading-5 text-muted-foreground">Formula: reorder point = expected demand during lead time + safety stock. Validate the result against supplier minimum order quantities and actual failure criticality.</p>
      </CardContent></Card>
    </div>
  </MatePlusToolFrame>;
}
