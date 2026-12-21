'use client';

import { useMemo, useState } from 'react';
import { AlertTriangle, Camera, CheckCircle2, Download, FileText, Loader2, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { MatePlusToolFrame } from '@/components/mateplus-tool-frame';

export default function AiMaintenanceReportPage() {
  const [equipment, setEquipment] = useState('Centrifugal pump P-101');
  const [symptoms, setSymptoms] = useState('Elevated vibration and intermittent seal leakage');
  const [measurements, setMeasurements] = useState('Vibration: 6.2 mm/s RMS\nTemperature: 78 °C\nFlow: 82 m³/h');
  const [image, setImage] = useState<string | null>(null);
  const [generated, setGenerated] = useState(false);

  const severity = useMemo(() => {
    const text = `${symptoms} ${measurements}`.toLowerCase();
    return /critical|overheat|smoke|leak|severe|high/.test(text) ? 'High priority' : 'Routine priority';
  }, [measurements, symptoms]);

  return (
    <MatePlusToolFrame
      title="AI Maintenance Report Generator"
      description="Turn field symptoms, measurements and equipment photos into an audit-ready maintenance report."
      icon={FileText}
    >
      <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <Card className="glass-card">
          <CardHeader><CardTitle>Field observations</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2"><Label htmlFor="report-equipment">Equipment / asset</Label><Input id="report-equipment" value={equipment} onChange={(e) => setEquipment(e.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="report-symptoms">Symptoms</Label><Textarea id="report-symptoms" rows={4} value={symptoms} onChange={(e) => setSymptoms(e.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="report-measurements">Measurements</Label><Textarea id="report-measurements" rows={5} value={measurements} onChange={(e) => setMeasurements(e.target.value)} /></div>
            <div className="space-y-2">
              <Label htmlFor="report-photo">Equipment photo</Label>
              <Input id="report-photo" type="file" accept="image/*" onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => setImage(String(reader.result));
                reader.readAsDataURL(file);
              }} />
            </div>
            {image && <img src={image} alt="Selected equipment" className="max-h-44 w-full rounded-xl object-cover" />}
            <Button className="w-full gap-2 bg-role-mateplus text-white" onClick={() => setGenerated(true)}>
              <FileText className="h-4 w-4" /> Generate report
            </Button>
          </CardContent>
        </Card>

        <Card className="glass-card print:border-0">
          <CardHeader className="flex-row items-start justify-between gap-4">
            <div><CardTitle>Maintenance report</CardTitle><p className="mt-1 text-xs text-muted-foreground">Generated from the current field observations</p></div>
            <Button variant="outline" size="sm" className="gap-2" onClick={() => window.print()}><Download className="h-4 w-4" /> PDF / Print</Button>
          </CardHeader>
          <CardContent className="space-y-5">
            {!generated ? (
              <div className="rounded-2xl border border-dashed p-10 text-center text-sm text-muted-foreground"><Camera className="mx-auto mb-3 h-8 w-8 text-role-mateplus" />Complete the observations and generate the report.</div>
            ) : (
              <>
                <div className="flex items-center justify-between rounded-xl bg-muted/40 p-4"><div><p className="text-xs text-muted-foreground">Asset</p><p className="font-semibold">{equipment || 'Unnamed asset'}</p></div><span className={`rounded-full px-3 py-1 text-xs font-semibold ${severity === 'High priority' ? 'bg-red-500/15 text-red-500' : 'bg-emerald-500/15 text-emerald-500'}`}>{severity}</span></div>
                <section><h3 className="mb-2 flex items-center gap-2 font-semibold"><AlertTriangle className="h-4 w-4 text-role-mateplus" /> Observed condition</h3><p className="whitespace-pre-wrap text-sm text-muted-foreground">{symptoms || 'No symptoms entered.'}</p><pre className="mt-3 whitespace-pre-wrap rounded-xl bg-muted/40 p-3 text-xs">{measurements || 'No measurements entered.'}</pre></section>
                <section><h3 className="mb-2 flex items-center gap-2 font-semibold"><CheckCircle2 className="h-4 w-4 text-emerald-500" /> Recommended actions</h3><ol className="list-decimal space-y-2 pl-5 text-sm text-muted-foreground"><li>Apply LOTO and confirm the equipment is safe to inspect.</li><li>Repeat vibration and temperature readings at the drive and non-drive ends.</li><li>Inspect alignment, lubrication condition and seal/guard integrity.</li><li>Attach the completed report to the asset maintenance history.</li></ol></section>
                <div className="flex items-center gap-2 border-t pt-4 text-xs text-muted-foreground"><ShieldCheck className="h-4 w-4 text-emerald-500" /> Human verification is required before work is authorized.</div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </MatePlusToolFrame>
  );
}
