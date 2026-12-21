'use client';

import { useMemo, useState } from 'react';
import { CircuitBoard, Gauge, ShieldAlert, Zap } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MatePlusToolFrame } from '@/components/mateplus-tool-frame';

export default function ElectricalFaultAnalyzerPage() {
  const [kva, setKva] = useState(1000);
  const [voltage, setVoltage] = useState(400);
  const [impedance, setImpedance] = useState(6);
  const [breaker, setBreaker] = useState(25);
  const result = useMemo(() => {
    const transformerCurrent = kva * 1000 / (Math.sqrt(3) * Math.max(1, voltage));
    const fault = transformerCurrent / Math.max(0.1, impedance / 100);
    const margin = breaker - fault / 1000;
    return { transformerCurrent, fault, margin };
  }, [breaker, impedance, kva, voltage]);

  return <MatePlusToolFrame title="Electrical Fault & Short-Circuit Analyzer" description="Estimate three-phase prospective fault current and check breaker interrupting capacity." icon={CircuitBoard}>
    <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
      <Card className="glass-card"><CardHeader><CardTitle>System inputs</CardTitle></CardHeader><CardContent className="space-y-4">
        {[[ 'Transformer rating (kVA)', kva, setKva ], [ 'Line voltage (V)', voltage, setVoltage ], [ 'Transformer impedance (%)', impedance, setImpedance ], [ 'Breaker interrupting rating (kA)', breaker, setBreaker ]].map(([label, value, setter]) => <div key={String(label)} className="space-y-2"><Label>{String(label)}</Label><Input type="number" step="0.1" value={value as number} onChange={(e) => (setter as (value: number) => void)(Number(e.target.value))} /></div>)}
      </CardContent></Card>
      <Card className="glass-card"><CardHeader><CardTitle>Fault study result</CardTitle></CardHeader><CardContent className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2"><div className="rounded-2xl bg-muted/40 p-5"><Zap className="mb-3 h-5 w-5 text-role-mateplus" /><p className="text-xs text-muted-foreground">Prospective fault current</p><p className="text-3xl font-bold">{(result.fault / 1000).toFixed(2)} kA</p></div><div className="rounded-2xl bg-muted/40 p-5"><Gauge className="mb-3 h-5 w-5 text-role-mateplus" /><p className="text-xs text-muted-foreground">Transformer full-load current</p><p className="text-3xl font-bold">{result.transformerCurrent.toFixed(0)} A</p></div></div>
        <div className={`flex items-start gap-3 rounded-xl border p-4 ${result.margin >= 0 ? 'border-emerald-500/30 bg-emerald-500/10' : 'border-red-500/30 bg-red-500/10'}`}><ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" /><div><p className="font-semibold">{result.margin >= 0 ? 'Breaker rating appears adequate' : 'Breaker rating may be inadequate'}</p><p className="mt-1 text-xs text-muted-foreground">Verify the manufacturer interrupting rating, cable impedance and protection coordination before energizing.</p></div></div>
        <p className="text-xs text-muted-foreground">Model: I_FL = kVA / (√3 × V), I_SC ≈ I_FL / (Z%). This is a preliminary study, not a protection approval.</p>
      </CardContent></Card>
    </div>
  </MatePlusToolFrame>;
}
