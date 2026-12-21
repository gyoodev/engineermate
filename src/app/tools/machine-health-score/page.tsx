'use client';

import { useUiText } from '@/hooks/use-translation';
import { useMemo, useState } from 'react';
import { Activity, Gauge, Thermometer, Timer, TriangleAlert, type LucideIcon } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { MatePlusToolFrame } from '@/components/mateplus-tool-frame';

export default function MachineHealthScorePage() {
  const ui = useUiText();
  const [vibration, setVibration] = useState(4.5);
  const [temperature, setTemperature] = useState(68);
  const [runtime, setRuntime] = useState(4200);
  const [failures, setFailures] = useState(1);
  const result = useMemo(() => {
    const vibrationScore = Math.min(100, vibration * 10);
    const temperatureScore = Math.min(100, Math.max(0, (temperature - 35) * 1.55));
    const runtimeScore = Math.min(100, runtime / 100);
    const failureScore = Math.min(100, failures * 18);
    const risk = Math.round(vibrationScore * .35 + temperatureScore * .25 + runtimeScore * .15 + failureScore * .25);
    return { risk, health: Math.max(0, 100 - risk) };
  }, [vibration, temperature, runtime, failures]);
  const tone = result.health >= 75 ? 'text-emerald-500' : result.health >= 50 ? 'text-amber-500' : 'text-red-500';
  const metrics: { icon: LucideIcon; label: string; value: number; setter: (value: number) => void }[] = [
    { icon: Activity, label: ui("Vibration RMS (mm/s)"), value: vibration, setter: setVibration },
    { icon: Thermometer, label: ui("Temperature (°C)"), value: temperature, setter: setTemperature },
    { icon: Timer, label: ui("Runtime (hours)"), value: runtime, setter: setRuntime },
    { icon: TriangleAlert, label: ui("Failures in last 12 months"), value: failures, setter: setFailures },
  ];

  return <MatePlusToolFrame title={ui("Machine Health Score Dashboard")} description={ui("Combine vibration, temperature, runtime and failure history into a transparent asset health score.")} icon={Gauge}>
    <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
      <Card className="glass-card"><CardHeader><CardTitle>{ui("Asset telemetry")}</CardTitle></CardHeader><CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
        {metrics.map(({ icon: Icon, label, value, setter }) => <div key={label} className="space-y-2"><Label className="flex items-center gap-2"><Icon className="h-4 w-4 text-role-mateplus" />{label}</Label><Input type="number" step="0.1" value={value} onChange={(e) => setter(Number(e.target.value))} /></div>)}
      </CardContent></Card>
      <Card className="glass-card"><CardHeader><CardTitle>{ui("Current machine health")}</CardTitle></CardHeader><CardContent className="space-y-8">
        <div className="text-center"><div className={`text-7xl font-bold ${tone}`}>{result.health}</div><p className="text-sm text-muted-foreground">{ui("Health score / 100")}</p></div>
        <Progress value={result.health} className="h-4" />
        <div className="grid grid-cols-2 gap-3 text-center"><div className="rounded-xl bg-muted/40 p-4"><p className="text-xs text-muted-foreground">{ui("Risk index")}</p><p className="text-2xl font-bold">{result.risk}%</p></div><div className="rounded-xl bg-muted/40 p-4"><p className="text-xs text-muted-foreground">{ui("Status")}</p><p className={`text-lg font-bold ${tone}`}>{result.health >= 75 ? ui("Healthy") : result.health >= 50 ? ui("Monitor") : ui("Intervention")}</p></div></div>
        <p className="text-xs leading-5 text-muted-foreground">{ui("Weighted model: vibration 35%, temperature 25%, failure history 25%, runtime age 15%. Use this score for prioritization, not as a replacement for a safety inspection.")}</p>
      </CardContent></Card>
    </div>
  </MatePlusToolFrame>;
}
