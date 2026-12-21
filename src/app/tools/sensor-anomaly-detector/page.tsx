'use client';

import { useUiText } from '@/hooks/use-translation';
import { useMemo, useState } from 'react';
import { AlertTriangle, BarChart3, FileUp, LineChart, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { MatePlusToolFrame } from '@/components/mateplus-tool-frame';

type Point = { label: string; value: number };

function parseCsv(value: string): Point[] {
  return value.split(/\r?\n/).map((line, index) => {
    const cells = line.split(',').map((cell) => cell.trim());
    const numeric = cells.find((cell) => Number.isFinite(Number(cell)));
    return { label: cells[0] || String(index + 1), value: Number(numeric) };
  }).filter((point) => Number.isFinite(point.value));
}

export default function SensorAnomalyDetectorPage() {
  const ui = useUiText();
  const [csv, setCsv] = useState('timestamp,temperature\n08:00,62\n09:00,64\n10:00,65\n11:00,66\n12:00,92\n13:00,68');
  const points = useMemo(() => parseCsv(csv), [csv]);
  const analysis = useMemo(() => {
    const values = points.map((point) => point.value);
    const mean = values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
    const deviation = values.length ? Math.sqrt(values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length) : 0;
    const anomalies = points.filter((point) => deviation > 0 && Math.abs(point.value - mean) > deviation * 2);
    const slope = values.length > 1 ? (values[values.length - 1] - values[0]) / (values.length - 1) : 0;
    return { mean, deviation, anomalies, slope };
  }, [points]);
  const max = Math.max(...points.map((point) => point.value), 1);

  return <MatePlusToolFrame title={ui("Sensor Trend & Anomaly Detector")} description={ui("Upload or paste CSV telemetry to surface spikes, trends and abnormal sensor readings.")} icon={LineChart}>
    <div className="grid gap-6 lg:grid-cols-[0.75fr_1.25fr]">
      <Card className="glass-card"><CardHeader><CardTitle>{ui("CSV telemetry")}</CardTitle></CardHeader><CardContent className="space-y-4">
        <p className="text-xs text-muted-foreground">{ui("Use one row per sample. The first numeric column is analyzed.")}</p>
        <Textarea rows={14} value={csv} onChange={(e) => setCsv(e.target.value)} className="font-mono text-xs" />
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed p-3 text-sm text-muted-foreground hover:bg-muted/40"><FileUp className="h-4 w-4" /> {ui("Load CSV file")}<input type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; if (file) file.text().then(setCsv); }} /></label>
      </CardContent></Card>
      <Card className="glass-card"><CardHeader className="flex-row items-center justify-between"><CardTitle>{ui("Trend analysis")}</CardTitle><Button size="sm" variant="outline" onClick={() => setCsv('timestamp,value\nsample-1,10\nsample-2,12\nsample-3,11')}>{ui("Load example")}</Button></CardHeader><CardContent className="space-y-5">
        <div className="grid grid-cols-3 gap-3"><div className="rounded-xl bg-muted/40 p-3"><p className="text-xs text-muted-foreground">{ui("Samples")}</p><p className="text-xl font-bold">{points.length}</p></div><div className="rounded-xl bg-muted/40 p-3"><p className="text-xs text-muted-foreground">{ui("Mean")}</p><p className="text-xl font-bold">{analysis.mean.toFixed(2)}</p></div><div className="rounded-xl bg-muted/40 p-3"><p className="text-xs text-muted-foreground">{ui("Slope/sample")}</p><p className={`text-xl font-bold ${analysis.slope > 0 ? 'text-amber-500' : 'text-emerald-500'}`}>{analysis.slope.toFixed(2)}</p></div></div>
        <div className="space-y-2">{points.map((point, index) => <div key={`${point.label}-${index}`} className="flex items-center gap-3 text-xs"><span className="w-16 truncate text-muted-foreground">{point.label}</span><div className="h-6 flex-1 overflow-hidden rounded bg-muted/40"><div className={`h-full rounded ${analysis.anomalies.includes(point) ? 'bg-red-500' : 'bg-role-mateplus'}`} style={{ width: `${Math.max(4, point.value / max * 100)}%` }} /></div><span className="w-12 text-right font-mono">{point.value.toFixed(2)}</span></div>)}</div>
        <div className={`rounded-xl border p-4 text-sm ${analysis.anomalies.length ? 'border-red-500/30 bg-red-500/10' : 'border-emerald-500/30 bg-emerald-500/10'}`}><div className="flex items-center gap-2 font-semibold">{analysis.anomalies.length ? <AlertTriangle className="h-4 w-4 text-red-500" /> : <TrendingUp className="h-4 w-4 text-emerald-500" />}{analysis.anomalies.length ? `${analysis.anomalies.length} anomaly sample(s) detected` : ui("No 2σ anomalies detected")}</div><p className="mt-1 text-xs text-muted-foreground">{ui("Detection uses a two-standard-deviation threshold against the imported series.")}</p></div>
      </CardContent></Card>
    </div>
  </MatePlusToolFrame>;
}
