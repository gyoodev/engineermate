'use client';

import { useUiText } from '@/hooks/use-translation';
import { useMemo, useState } from 'react';
import { Activity, Droplets, Gauge, Settings2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MatePlusToolFrame } from '@/components/mateplus-tool-frame';

export default function PumpSystemOptimizerPage() {
  const ui = useUiText();
  const [flow, setFlow] = useState(80);
  const [staticHead, setStaticHead] = useState(22);
  const [diameter, setDiameter] = useState(150);
  const [length, setLength] = useState(120);
  const [efficiency, setEfficiency] = useState(72);
  const [pumpHead, setPumpHead] = useState(55);
  const result = useMemo(() => {
    const q = Math.max(0, flow) / 3600;
    const area = Math.PI * (Math.max(1, diameter) / 1000) ** 2 / 4;
    const velocity = q / area;
    const friction = 0.022 * (Math.max(0, length) / Math.max(1, diameter / 1000)) * (velocity ** 2 / (2 * 9.81));
    const systemHead = staticHead + friction;
    const power = (1000 * 9.81 * q * systemHead) / (Math.max(1, efficiency) / 100) / 1000;
    return { velocity, friction, systemHead, power, margin: pumpHead - systemHead };
  }, [diameter, efficiency, flow, length, pumpHead, staticHead]);

  return <MatePlusToolFrame title={ui("Pump System Curve Optimizer")} description={ui("Compare system head demand with pump head and find the operating point for a piping system.")} icon={Droplets}>
    <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
      <Card className="glass-card"><CardHeader><CardTitle>{ui("System and pump inputs")}</CardTitle></CardHeader><CardContent className="space-y-4">
        {[[ 'Design flow (m³/h)', flow, setFlow ], [ 'Static head (m)', staticHead, setStaticHead ], [ 'Pipe diameter (mm)', diameter, setDiameter ], [ 'Pipe length (m)', length, setLength ], [ 'Pump efficiency (%)', efficiency, setEfficiency ], [ 'Pump head at design flow (m)', pumpHead, setPumpHead ]].map(([label, value, setter]) => <div key={String(label)} className="space-y-2"><Label>{ui(String(label))}</Label><Input type="number" step="0.1" value={value as number} onChange={(e) => (setter as (value: number) => void)(Number(e.target.value))} /></div>)}
      </CardContent></Card>
      <Card className="glass-card"><CardHeader><CardTitle>{ui("Operating point estimate")}</CardTitle></CardHeader><CardContent className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2"><div className="rounded-2xl bg-muted/40 p-5"><Gauge className="mb-3 h-5 w-5 text-role-mateplus" /><p className="text-xs text-muted-foreground">{ui("System head required")}</p><p className="text-3xl font-bold">{result.systemHead.toFixed(1)} m</p></div><div className="rounded-2xl bg-muted/40 p-5"><Activity className="mb-3 h-5 w-5 text-role-mateplus" /><p className="text-xs text-muted-foreground">{ui("Hydraulic input power")}</p><p className="text-3xl font-bold">{result.power.toFixed(2)} kW</p></div></div>
        <div className="rounded-xl border bg-muted/30 p-4"><div className="mb-2 flex justify-between text-sm"><span>{ui("Pump head margin")}</span><strong className={result.margin >= 0 ? 'text-emerald-500' : 'text-red-500'}>{result.margin.toFixed(1)} m</strong></div><div className="h-3 overflow-hidden rounded-full bg-muted"><div className={`h-full ${result.margin >= 0 ? 'bg-emerald-500' : 'bg-red-500'}`} style={{ width: `${Math.min(100, Math.max(4, result.systemHead / Math.max(result.systemHead, pumpHead) * 100))}%` }} /></div></div>
        <div className="grid grid-cols-2 gap-3 text-sm"><div className="rounded-xl bg-muted/40 p-4"><p className="text-xs text-muted-foreground">{ui("Pipe velocity")}</p><p className="font-semibold">{result.velocity.toFixed(2)} m/s</p></div><div className="rounded-xl bg-muted/40 p-4"><p className="text-xs text-muted-foreground">{ui("Friction loss")}</p><p className="font-semibold">{result.friction.toFixed(1)} m</p></div></div>
        <p className="text-xs text-muted-foreground">{ui("Use the result with the manufacturer pump curve and NPSH data before selecting a final operating point.")}</p>
      </CardContent></Card>
    </div>
  </MatePlusToolFrame>;
}
