'use client';

import { useUiText } from '@/hooks/use-translation';
import { useMemo, useState } from 'react';
import { CheckCircle2, Cpu, Radio, Wrench } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { MatePlusToolFrame } from '@/components/mateplus-tool-frame';

export default function PlcModbusDiagnosticsPage() {
  const ui = useUiText();
  const [protocol, setProtocol] = useState('Modbus RTU');
  const [alarm, setAlarm] = useState('E01');
  const [registers, setRegisters] = useState('40001=1, 40002=0, 40003=255');
  const [io, setIo] = useState('RUN=0, ESTOP=1, READY=0');
  const result = useMemo(() => {
    const code = alarm.toUpperCase().replace(/\s/g, '');
    const known: Record<string, string> = { E01: 'Communication timeout or no response from the device.', E02: 'Invalid address or unsupported function code.', E03: 'Register data out of range.', F001: 'Drive over-current / acceleration fault.' };
    const issue = known[code] || 'Unknown alarm. Compare the code with the PLC and device manual.';
    const ioMap = Object.fromEntries(io.split(',').map((part) => part.trim().split('=')));
    const steps = [protocol.includes('Modbus') ? 'Check A/B polarity, baud rate, parity and slave address.' : 'Verify the network topology and controller diagnostics buffer.', 'Confirm the PLC scan is running and the device heartbeat changes.', `${ui("Inspect I/O state:")} ${Object.entries(ioMap).map(([key, value]) => `${key}=${value}`).join(', ') || ui("Not parsed")}.`, 'Capture a read/write trace before replacing hardware.'];
    return { issue, steps };
  }, [alarm, io, protocol, ui]);

  return <MatePlusToolFrame title={ui("PLC / Modbus Diagnostic Assistant")} description={ui("Decode common alarms, inspect register snapshots and build a guided troubleshooting sequence.")} icon={Cpu}>
    <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
      <Card className="glass-card"><CardHeader><CardTitle>{ui("Diagnostic input")}</CardTitle></CardHeader><CardContent className="space-y-4">
        <div className="space-y-2"><Label>{ui("Protocol")}</Label><select value={protocol} onChange={(e) => setProtocol(e.target.value)} className="h-10 w-full rounded-md border bg-background px-3 text-sm"><option>Modbus RTU</option><option>Modbus TCP</option><option>EtherNet/IP</option><option>PROFINET</option></select></div>
        <div className="space-y-2"><Label htmlFor="plc-alarm">{ui("Alarm / fault code")}</Label><Input id="plc-alarm" value={alarm} onChange={(e) => setAlarm(e.target.value)} /></div>
        <div className="space-y-2"><Label htmlFor="plc-registers">{ui("Register snapshot")}</Label><Textarea id="plc-registers" rows={3} value={registers} onChange={(e) => setRegisters(e.target.value)} /></div>
        <div className="space-y-2"><Label htmlFor="plc-io">{ui("I/O state")}</Label><Textarea id="plc-io" rows={3} value={io} onChange={(e) => setIo(e.target.value)} /></div>
      </CardContent></Card>
      <Card className="glass-card"><CardHeader><CardTitle className="flex items-center gap-2"><Radio className="h-5 w-5 text-role-mateplus" /> {ui("Guided diagnosis")}</CardTitle></CardHeader><CardContent className="space-y-5">
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4"><p className="text-xs font-semibold text-amber-500">{alarm.toUpperCase() || ui("No code")}</p><p className="mt-1 text-sm">{ui(result.issue)}</p></div>
        <div><h3 className="mb-3 font-semibold">{ui("Recommended sequence")}</h3><ol className="space-y-3">{result.steps.map((step, index) => <li key={step} className="flex gap-3 text-sm text-muted-foreground"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-role-mateplus/15 text-xs font-bold text-role-mateplus">{index + 1}</span>{ui(step)}</li>)}</ol></div>
        <div className="rounded-xl bg-muted/40 p-4 text-xs text-muted-foreground"><div className="mb-2 flex items-center gap-2 font-semibold text-foreground"><Wrench className="h-4 w-4" /> {ui("Snapshot received")}</div>{registers || 'No register data provided.'}</div>
        <div className="flex items-center gap-2 text-xs text-emerald-500"><CheckCircle2 className="h-4 w-4" /> {ui("Diagnosis is a decision aid; verify isolation and manufacturer limits.")}</div>
      </CardContent></Card>
    </div>
  </MatePlusToolFrame>;
}
