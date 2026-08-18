'use client';

import React, { useState, useMemo } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Bolt, Cable, Droplets } from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';

interface InlineCalculatorProps {
  type: 'ohms-law' | 'cable-sizing' | 'hydraulic';
  initialParams?: Record<string, number>;
  className?: string;
}

export function InlineCalculatorEmbed({
  type,
  initialParams = {},
  className,
}: InlineCalculatorProps) {
  const { t } = useTranslation('community');

  // Ohm's Law state
  const [voltage, setVoltage] = useState(initialParams.v || initialParams.voltage || 24);
  const [current, setCurrent] = useState(initialParams.i || initialParams.current || 2.5);

  // Cable Sizing state
  const [cableCurrent, setCableCurrent] = useState(initialParams.i || 32);
  const [cableLength, setCableLength] = useState(initialParams.l || 45);
  const [cableSection, setCableSection] = useState(initialParams.s || 6); // mm2
  const [systemVoltage, setSystemVoltage] = useState(initialParams.v || 400);

  // Hydraulic state
  const [flowRate, setFlowRate] = useState(initialParams.q || 50); // L/min
  const [diameter, setDiameter] = useState(initialParams.d || 25); // mm
  const [pipeLength, setPipeLength] = useState(initialParams.l || 15); // m

  // Ohm's Law computations
  const ohmsResults = useMemo(() => {
    const r = current > 0 ? voltage / current : 0;
    const p = voltage * current;
    return { resistance: r, power: p };
  }, [voltage, current]);

  // Cable drop computations (Copper: rho = 0.0175 ohm*mm2/m)
  const cableResults = useMemo(() => {
    const rhoCopper = 0.0175;
    const rLine = (2 * rhoCopper * cableLength) / Math.max(cableSection, 0.5);
    const vDrop = cableCurrent * rLine;
    const pctDrop = (vDrop / Math.max(systemVoltage, 1)) * 100;
    const isAcceptable = pctDrop <= 3.0; // IEC standard max 3% for lighting/power
    return { vDrop, pctDrop, rLine, isAcceptable };
  }, [cableCurrent, cableLength, cableSection, systemVoltage]);

  // Hydraulic computations (oil VG46: rho ~ 875, nu ~ 46 cSt)
  const hydResults = useMemo(() => {
    const dM = diameter / 1000;
    const area = (Math.PI * Math.pow(dM, 2)) / 4;
    const qM3s = flowRate / 60000;
    const velocity = area > 0 ? qM3s / area : 0;
    const nu = 46e-6; // m2/s
    const reynolds = (velocity * dM) / nu;
    const f = reynolds < 2000 ? 64 / Math.max(reynolds, 1) : 0.035;
    const rho = 875;
    const deltaPPa = f * (pipeLength / dM) * (rho * Math.pow(velocity, 2)) / 2;
    const deltaPBar = deltaPPa / 1e5;
    return { velocity, reynolds: Math.round(reynolds), deltaPBar };
  }, [flowRate, diameter, pipeLength]);

  return (
    <Card className={cn("glass-card card-top-accent border border-primary/30 shadow-md my-3 max-w-xl", className)}>
      <CardHeader className="p-3.5 pb-2 border-b bg-card/60">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {type === 'ohms-law' && <Bolt className="w-4 h-4 text-primary" />}
            {type === 'cable-sizing' && <Cable className="w-4 h-4 text-primary" />}
            {type === 'hydraulic' && <Droplets className="w-4 h-4 text-primary" />}
            <CardTitle className="text-xs font-semibold">
              {type === 'ohms-law' && (t('calc.ohmsTitle') || "Interactive Ohm's Law & DC Power Solver")}
              {type === 'cable-sizing' && (t('calc.cableTitle') || 'Interactive Cable Voltage Drop Solver')}
              {type === 'hydraulic' && (t('calc.hydTitle') || 'Interactive Hydraulic Flow & ΔP Solver')}
            </CardTitle>
          </div>
          <Badge variant="outline" className="text-[10px] font-mono border-primary/30 text-primary">
            {t('calc.inlineSolver') || 'Inline Solver'}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="p-3.5 space-y-3 text-xs">
        {/* Ohm's Law View */}
        {type === 'ohms-law' && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-[11px] text-muted-foreground">{t('calc.voltage') || 'Voltage (V)'}</Label>
                <Input
                  type="number"
                  value={voltage}
                  onChange={(e) => setVoltage(Number(e.target.value))}
                  className="h-8 text-xs font-mono"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px] text-muted-foreground">{t('calc.current') || 'Current (A)'}</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={current}
                  onChange={(e) => setCurrent(Number(e.target.value))}
                  className="h-8 text-xs font-mono"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 p-2.5 rounded-lg bg-primary/5 border border-primary/20">
              <div>
                <span className="text-[10px] text-muted-foreground uppercase font-medium">{t('calc.resistance') || 'Resistance (R)'}</span>
                <p className="text-sm font-bold font-mono text-foreground">{ohmsResults.resistance.toFixed(2)} Ω</p>
              </div>
              <div>
                <span className="text-[10px] text-muted-foreground uppercase font-medium">{t('calc.wattage') || 'Wattage (P)'}</span>
                <p className="text-sm font-bold font-mono text-primary">{ohmsResults.power.toFixed(2)} W</p>
              </div>
            </div>
          </>
        )}

        {/* Cable Sizing View */}
        {type === 'cable-sizing' && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="space-y-1">
                <Label className="text-[10px] text-muted-foreground">{t('calc.current') || 'Current (A)'}</Label>
                <Input
                  type="number"
                  value={cableCurrent}
                  onChange={(e) => setCableCurrent(Number(e.target.value))}
                  className="h-7 text-xs font-mono"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[10px] text-muted-foreground">{t('calc.length') || 'Length (m)'}</Label>
                <Input
                  type="number"
                  value={cableLength}
                  onChange={(e) => setCableLength(Number(e.target.value))}
                  className="h-7 text-xs font-mono"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[10px] text-muted-foreground">{t('calc.gauge') || 'Gauge (mm²)'}</Label>
                <Input
                  type="number"
                  step="0.5"
                  value={cableSection}
                  onChange={(e) => setCableSection(Number(e.target.value))}
                  className="h-7 text-xs font-mono"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[10px] text-muted-foreground">{t('calc.nominal') || 'Nominal (V)'}</Label>
                <Input
                  type="number"
                  value={systemVoltage}
                  onChange={(e) => setSystemVoltage(Number(e.target.value))}
                  className="h-7 text-xs font-mono"
                />
              </div>
            </div>
            <div className="flex items-center justify-between p-2 rounded-lg bg-primary/5 border border-primary/20">
              <div>
                <span className="text-[10px] text-muted-foreground">{t('calc.voltageDrop') || 'Voltage Drop (ΔV)'}</span>
                <p className="text-xs font-bold font-mono">{cableResults.vDrop.toFixed(2)} V ({cableResults.pctDrop.toFixed(2)}%)</p>
              </div>
              <Badge variant={cableResults.isAcceptable ? 'default' : 'destructive'} className="text-[10px] font-mono">
                {cableResults.isAcceptable ? (t('calc.pass') || '✓ Pass (≤3%)') : (t('calc.highDrop') || '⚠ High Drop (>3%)')}
              </Badge>
            </div>
          </>
        )}

        {/* Hydraulic View */}
        {type === 'hydraulic' && (
          <>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <Label className="text-[10px] text-muted-foreground">{t('calc.flow') || 'Flow (L/min)'}</Label>
                <Input
                  type="number"
                  value={flowRate}
                  onChange={(e) => setFlowRate(Number(e.target.value))}
                  className="h-7 text-xs font-mono"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[10px] text-muted-foreground">{t('calc.id') || 'ID (mm)'}</Label>
                <Input
                  type="number"
                  value={diameter}
                  onChange={(e) => setDiameter(Number(e.target.value))}
                  className="h-7 text-xs font-mono"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[10px] text-muted-foreground">{t('calc.length') || 'Length (m)'}</Label>
                <Input
                  type="number"
                  value={pipeLength}
                  onChange={(e) => setPipeLength(Number(e.target.value))}
                  className="h-7 text-xs font-mono"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 p-2 rounded-lg bg-primary/5 border border-primary/20 text-center">
              <div>
                <span className="text-[9px] text-muted-foreground">{t('calc.velocity') || 'Velocity'}</span>
                <p className="text-xs font-bold font-mono">{hydResults.velocity.toFixed(2)} m/s</p>
              </div>
              <div>
                <span className="text-[9px] text-muted-foreground">{t('calc.reynolds') || 'Reynolds'}</span>
                <p className="text-xs font-bold font-mono">{hydResults.reynolds}</p>
              </div>
              <div>
                <span className="text-[9px] text-muted-foreground">{t('calc.pressureDrop') || 'Pressure Drop'}</span>
                <p className="text-xs font-bold font-mono text-primary">{hydResults.deltaPBar.toFixed(3)} bar</p>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
