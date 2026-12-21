'use client';

import { useUiText } from '@/hooks/use-translation';
import React, { useState, useMemo } from 'react';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from '@/components/page-header';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Activity, Copy, Check, Cpu, Code2, Sliders, AlertTriangle, CheckCircle2, Zap } from 'lucide-react';
import { ToolHelpBanner } from '@/components/tool-help-banner';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface PresetHardware {
  name: string;
  rawMin: number;
  rawMax: number;
  defaultSignal: string;
}

const HARDWARE_PRESETS: Record<string, PresetHardware> = {
  siemens_unipolar: {
    name: 'Siemens S7-1200 / S7-1500 (0..27648)',
    rawMin: 0,
    rawMax: 27648,
    defaultSignal: '4-20mA',
  },
  siemens_bipolar: {
    name: 'Siemens S7-1200 / S7-1500 Bipolar (-27648..+27648)',
    rawMin: -27648,
    rawMax: 27648,
    defaultSignal: '-10V..+10V',
  },
  rockwell_12bit: {
    name: 'Rockwell / Allen-Bradley 12-Bit (0..4095)',
    rawMin: 0,
    rawMax: 4095,
    defaultSignal: '4-20mA',
  },
  rockwell_16bit: {
    name: 'Rockwell ControlLogix (0..32767)',
    rawMin: 0,
    rawMax: 32767,
    defaultSignal: '4-20mA',
  },
  rockwell_eng_units: {
    name: 'Rockwell Direct Engineering Units (4000..20000)',
    rawMin: 4000,
    rawMax: 20000,
    defaultSignal: '4-20mA',
  },
  generic_16bit: {
    name: 'Generic 16-Bit Unsigned (0..65535)',
    rawMin: 0,
    rawMax: 65535,
    defaultSignal: '0-10V',
  },
  custom: {
    name: 'Custom Hardware Range',
    rawMin: 0,
    rawMax: 27648,
    defaultSignal: '4-20mA',
  },
};

const SIGNAL_PRESETS: Record<string, { sigMin: number; sigMax: number; unit: string }> = {
  '4-20mA': { sigMin: 4, sigMax: 20, unit: 'mA' },
  '0-20mA': { sigMin: 0, sigMax: 20, unit: 'mA' },
  '0-10V': { sigMin: 0, sigMax: 10, unit: 'V' },
  '-10V..+10V': { sigMin: -10, sigMax: 10, unit: 'V' },
  '1-5V': { sigMin: 1, sigMax: 5, unit: 'V' },
  '0-5V': { sigMin: 0, sigMax: 5, unit: 'V' },
};

export default function AnalogSignalScalingPage() {
  const ui = useUiText();
  const { toast } = useToast();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Hardware Selection
  const [hardwareKey, setHardwareKey] = useState<string>('siemens_unipolar');
  const [rawMinInput, setRawMinInput] = useState<number>(0);
  const [rawMaxInput, setRawMaxInput] = useState<number>(27648);

  // Signal Selection
  const [signalKey, setSignalKey] = useState<string>('4-20mA');

  // Process Engineering Units
  const [engMinInput, setEngMinInput] = useState<number>(0);
  const [engMaxInput, setEngMaxInput] = useState<number>(100);
  const [engUnit, setEngUnit] = useState<string>('bar');

  // Live simulation value (driven by signal mA/V or raw value)
  const [simSignal, setSimSignal] = useState<number>(12); // mid-point 12mA

  const handleHardwareChange = (key: string) => {
    setHardwareKey(key);
    const preset = HARDWARE_PRESETS[key];
    if (preset) {
      setRawMinInput(preset.rawMin);
      setRawMaxInput(preset.rawMax);
      if (key !== 'custom') {
        setSignalKey(preset.defaultSignal);
      }
    }
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    toast({ title: ui("Copied to Clipboard"), description: ui("PLC code snippet copied.") });
    setTimeout(() => setCopiedKey(null), 2000);
  };

  // Active signal limits
  const { sigMin, sigMax, unit: signalUnit } = SIGNAL_PRESETS[signalKey] || { sigMin: 4, sigMax: 20, unit: 'mA' };

  // Calculations
  const calculations = useMemo(() => {
    const rawSpan = rawMaxInput - rawMinInput;
    const sigSpan = sigMax - sigMin;
    const engSpan = engMaxInput - engMinInput;

    // Clamp simulation signal for calculation
    const clampedSig = Math.max(sigMin * 0.5, Math.min(sigMax * 1.2, simSignal));
    const signalFraction = sigSpan !== 0 ? (clampedSig - sigMin) / sigSpan : 0;

    const currentRaw = rawMinInput + signalFraction * rawSpan;
    const currentEng = engMinInput + signalFraction * engSpan;

    // Linear formula: EU = m * Raw + c
    const slopeM = rawSpan !== 0 ? engSpan / rawSpan : 0;
    const offsetC = engMinInput - slopeM * rawMinInput;

    // Resolution per bit/count
    const euPerCount = rawSpan !== 0 ? Math.abs(engSpan / rawSpan) : 0;

    // NAMUR NE43 Status Check (for 4-20mA loops)
    let namurStatus = 'Normal Operating Range';
    let namurSeverity: 'normal' | 'warning' | 'critical' = 'normal';

    if (signalKey === '4-20mA') {
      if (clampedSig < 3.6) {
        namurStatus = 'CRITICAL: Wire Break / Open Circuit Fault (<3.6 mA)';
        namurSeverity = 'critical';
      } else if (clampedSig < 3.8) {
        namurStatus = 'WARNING: Under-Range Measured (<3.8 mA)';
        namurSeverity = 'warning';
      } else if (clampedSig > 20.5) {
        namurStatus = 'CRITICAL: Over-Range / Short-Circuit Fault (>20.5 mA)';
        namurSeverity = 'critical';
      } else if (clampedSig > 20.0) {
        namurStatus = 'WARNING: Upper Margin (20.0 - 20.5 mA)';
        namurSeverity = 'warning';
      }
    }

    return {
      currentRaw: Math.round(currentRaw),
      currentEng: Number(currentEng.toFixed(3)),
      currentPercent: Number((signalFraction * 100).toFixed(1)),
      slopeM,
      offsetC,
      euPerCount,
      namurStatus,
      namurSeverity,
    };
  }, [rawMinInput, rawMaxInput, sigMin, sigMax, engMinInput, engMaxInput, simSignal, signalKey]);

  // Code Generation
  const siemensSclCode = useMemo(() => {
    return `// Siemens TIA Portal SCL (IEC 61131-3)
// Normalize integer ADC count to 0.0..1.0
#NormalizedVal := NORM_X(
    MIN := ${rawMinInput},
    VALUE := #Raw_ADC_Input,
    MAX := ${rawMaxInput}
);

// Scale normalized real to Engineering Units (${engUnit})
#Scaled_${engUnit.replace(/[^a-zA-Z0-9]/g, '')} := SCALE_X(
    MIN := ${engMinInput}.0,
    VALUE := #NormalizedVal,
    MAX := ${engMaxInput}.0
);`;
  }, [rawMinInput, rawMaxInput, engMinInput, engMaxInput, engUnit]);

  const rockwellStCode = useMemo(() => {
    return `// Rockwell Studio 5000 / ControlLogix Structured Text
// Linear Math Scaling: EU = ((Raw - RawMin) / (RawMax - RawMin)) * (EUMax - EUMin) + EUMin
#Scaled_${engUnit.replace(/[^a-zA-Z0-9]/g, '')} := 
    ((TO_REAL(#Raw_ADC_Input) - ${rawMinInput}.0) / (${rawMaxInput - rawMinInput}.0)) 
    * (${engMaxInput - engMinInput}.0) + ${engMinInput}.0;`;
  }, [rawMinInput, rawMaxInput, engMinInput, engMaxInput, engUnit]);

  return (
    <div className="container mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-6 sm:space-y-8 max-w-7xl">
      <PageHeader>
        <div className="flex items-center gap-2 mb-1">
          <Badge className="bg-primary/15 text-primary border-primary/30 text-xs font-semibold px-2.5 py-0.5">
            <Cpu className="w-3.5 h-3.5 mr-1 inline" /> {ui("Industrial Automation")}
          </Badge>
        </div>
        <PageHeaderTitle className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-2">
          <Activity className="w-7 h-7 text-primary" /> {ui("PLC Analog Signal & Sensor Scaling Solver")}
        </PageHeaderTitle>
        <PageHeaderDescription className="text-xs sm:text-sm text-muted-foreground">
          {ui("Convert 4-20mA, 0-10V, and ADC raw counts into real engineering units (temperature, pressure, level), verify NAMUR NE43 loop limits, and generate Siemens & Rockwell SCL code.")}
        </PageHeaderDescription>
      </PageHeader>

      <ToolHelpBanner
        toolKey="analogScaling"
        badge="PLC Analog I/O &amp; Transmitters"
        standards={["IEC 61131-3", "NAMUR NE43", "ISA-50.1"]}
        howItWorks="Industrial analog input modules sample electrical transmitter signals (4-20mA, 0-10V) and digitize them into raw integer ADC counts (e.g. 0..27648 in Siemens, 0..32767 in Rockwell). This calculator establishes the linear scaling slope m and intercept c to map raw integer values to calibrated engineering units."
        howToUse={[
          "Select your PLC hardware family (Siemens S7-1200/1500, Rockwell ControlLogix, or Custom ADC).",
          "Choose the transmitter electrical signal type (4-20mA current loop, 0-10V voltage).",
          "Define the Process Engineering Unit range (e.g. 0 to 100 bar, -50 to +150 °C).",
          "Use the interactive slider to simulate live sensor values, test NAMUR NE43 fault thresholds, and copy the auto-generated SCL / Structured Text logic."
        ]}
        formula="Linear Equation: EU = ((Raw - RawMin) / (RawMax - RawMin)) × (EUMax - EUMin) + EUMin"
        tips={[
          "NAMUR NE43 standard defines currents below 3.6mA as wire-break faults and above 20.5mA as short-circuit/over-range faults.",
          "Use shielded twisted-pair cabling with single-ended ground termination to prevent 50/60 Hz noise on analog signal lines."
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Configuration Parameters */}
        <Card className="lg:col-span-5 glass-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Sliders className="w-4 h-4 text-primary" /> {ui("Transmitter & PLC Setup")}
            </CardTitle>
            <CardDescription className="text-xs">
              {ui("Select controller hardware resolution and sensor range.")}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* PLC Hardware Preset */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">{ui("PLC Hardware Module")}</Label>
              <Select value={hardwareKey} onValueChange={handleHardwareChange}>
                <SelectTrigger className="text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="text-xs">
                  {Object.entries(HARDWARE_PRESETS).map(([key, item]) => (
                    <SelectItem key={key} value={key}>
                      {ui(item.name)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Raw ADC Counts */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">{ui("Raw ADC Min")}</Label>
                <Input
                  type="number"
                  value={rawMinInput}
                  onChange={(e) => setRawMinInput(Number(e.target.value))}
                  className="font-mono text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">{ui("Raw ADC Max")}</Label>
                <Input
                  type="number"
                  value={rawMaxInput}
                  onChange={(e) => setRawMaxInput(Number(e.target.value))}
                  className="font-mono text-xs"
                />
              </div>
            </div>

            {/* Electrical Signal Standard */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">{ui("Electrical Loop Signal")}</Label>
              <Select value={signalKey} onValueChange={setSignalKey}>
                <SelectTrigger className="text-xs font-mono">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="text-xs font-mono">
                  <SelectItem value="4-20mA">{ui("4 - 20 mA (Current Loop / 2-Wire)")}</SelectItem>
                  <SelectItem value="0-20mA">{ui("0 - 20 mA (Current)")}</SelectItem>
                  <SelectItem value="0-10V">{ui("0 - 10 V (Voltage)")}</SelectItem>
                  <SelectItem value="-10V..+10V">{ui("-10V .. +10V (Bipolar Voltage)")}</SelectItem>
                  <SelectItem value="1-5V">{ui("1 - 5 V (Voltage)")}</SelectItem>
                  <SelectItem value="0-5V">{ui("0 - 5 V (Voltage)")}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Process Engineering Range */}
            <div className="space-y-2 pt-2 border-t">
              <Label className="text-xs font-semibold">{ui("Process Engineering Units (EU)")}</Label>
              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <span className="text-[10px] text-muted-foreground">{ui("Min Value")}</span>
                  <Input
                    type="number"
                    value={engMinInput}
                    onChange={(e) => setEngMinInput(Number(e.target.value))}
                    className="font-mono text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-muted-foreground">{ui("Max Value")}</span>
                  <Input
                    type="number"
                    value={engMaxInput}
                    onChange={(e) => setEngMaxInput(Number(e.target.value))}
                    className="font-mono text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-muted-foreground">{ui("Unit Symbol")}</span>
                  <Input
                    value={engUnit}
                    onChange={(e) => setEngUnit(e.target.value)}
                    placeholder={ui("e.g. bar, °C, %")}
                    className="font-mono text-xs"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Right Column: Live Interactive Simulation & Diagnostic Output */}
        <div className="lg:col-span-7 space-y-6">
          <Card className="glass-card card-top-accent">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-primary" /> {ui("Live Calibration & Simulation")}
                </span>
                <Badge variant="outline" className="font-mono text-xs">
                  {calculations.currentPercent}{ui("% Span")}
                </Badge>
              </CardTitle>
              <CardDescription className="text-xs">
                {ui("Drag the signal slider to test live PLC conversion and NAMUR alarm limits.")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {/* Slider */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-muted-foreground">{ui("Test Signal Level:")}</span>
                  <strong className="font-mono text-primary text-sm">
                    {simSignal.toFixed(2)} {signalUnit}
                  </strong>
                </div>
                <Slider
                  value={[simSignal]}
                  min={sigMin === 4 ? 2.5 : sigMin}
                  max={sigMax === 20 ? 22 : sigMax}
                  step={0.05}
                  onValueChange={(val) => setSimSignal(val[0])}
                  className="py-2"
                />
                <div className="flex justify-between text-[10px] font-mono text-muted-foreground">
                  <span>{ui("Min (")}{sigMin} {signalUnit})</span>
                  <span>50% ({(sigMin + (sigMax - sigMin) / 2).toFixed(1)} {signalUnit})</span>
                  <span>{ui("Max (")}{sigMax} {signalUnit})</span>
                </div>
              </div>

              {/* 3-Part Live Result Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="p-3 rounded-xl border bg-muted/30 space-y-1">
                  <span className="text-[10px] text-muted-foreground">{ui("Loop Current / Voltage")}</span>
                  <p className="font-mono font-bold text-base text-foreground">
                    {simSignal.toFixed(2)} {signalUnit}
                  </p>
                  <span className="text-[10px] text-muted-foreground block">{calculations.currentPercent}{ui("% Range")}</span>
                </div>

                <div className="p-3 rounded-xl border bg-muted/30 space-y-1">
                  <span className="text-[10px] text-muted-foreground">{ui("Raw Integer ADC Count")}</span>
                  <p className="font-mono font-bold text-base text-primary">
                    {calculations.currentRaw}
                  </p>
                  <span className="text-[10px] text-muted-foreground block">
                    0x{calculations.currentRaw >= 0 ? calculations.currentRaw.toString(16).toUpperCase() : ''}
                  </span>
                </div>

                <div className="p-3 rounded-xl border bg-primary/10 border-primary/20 space-y-1">
                  <span className="text-[10px] text-primary font-semibold">{ui("Scaled Engineering Value")}</span>
                  <p className="font-mono font-bold text-lg text-primary">
                    {calculations.currentEng} <span className="text-xs font-normal text-foreground">{engUnit}</span>
                  </p>
                  <span className="text-[10px] text-muted-foreground block">{ui("Real / Float32")}</span>
                </div>
              </div>

              {/* NAMUR NE43 Status Banner */}
              {signalKey === '4-20mA' && (
                <div
                  className={cn(
                    'p-3 rounded-xl border text-xs flex items-center gap-2.5',
                    calculations.namurSeverity === 'normal' && 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300',
                    calculations.namurSeverity === 'warning' && 'bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-300',
                    calculations.namurSeverity === 'critical' && 'bg-destructive/10 border-destructive/30 text-destructive dark:text-red-400'
                  )}
                >
                  {calculations.namurSeverity === 'normal' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  )}
                  <div>
                    <p className="font-semibold">{ui(calculations.namurStatus)}</p>
                    <p className="text-[10px] opacity-85">
                      {ui("NAMUR NE43 loop health monitoring standard.")}
                    </p>
                  </div>
                </div>
              )}

              {/* Linear Equation & Resolution metrics */}
              <div className="p-3 rounded-xl border bg-muted/20 space-y-1.5 text-xs font-mono">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{ui("Linear Slope (m):")}</span>
                  <span>{calculations.slopeM.toExponential(4)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{ui("Intercept Offset (c):")}</span>
                  <span>{calculations.offsetC.toFixed(4)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{ui("Resolution per ADC Count:")}</span>
                  <span>{calculations.euPerCount.toFixed(5)} {engUnit}{ui("/count")}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Auto-Generated Code Snippets */}
          <Card className="glass-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Code2 className="w-4 h-4 text-primary" /> {ui("Auto-Generated PLC Code Blocks")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Siemens SCL */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <Badge className="bg-primary/10 text-primary text-[10px]">{ui("Siemens TIA Portal (SCL)")}</Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => copyToClipboard(siemensSclCode, 'siemens')}
                    className="h-6 text-xs gap-1 px-2"
                  >
                    {copiedKey === 'siemens' ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                    <span className="text-[10px]">{ui("Copy SCL")}</span>
                  </Button>
                </div>
                <pre className="font-mono text-xs bg-muted/40 p-2.5 rounded-lg overflow-x-auto text-primary">
                  {siemensSclCode}
                </pre>
              </div>

              {/* Rockwell Structured Text */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <Badge className="bg-teal-500/10 text-teal-600 dark:text-teal-400 text-[10px]">{ui("Rockwell Studio 5000 (Structured Text)")}</Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => copyToClipboard(rockwellStCode, 'rockwell')}
                    className="h-6 text-xs gap-1 px-2"
                  >
                    {copiedKey === 'rockwell' ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                    <span className="text-[10px]">{ui("Copy ST")}</span>
                  </Button>
                </div>
                <pre className="font-mono text-xs bg-muted/40 p-2.5 rounded-lg overflow-x-auto text-teal-600 dark:text-teal-400">
                  {rockwellStCode}
                </pre>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
